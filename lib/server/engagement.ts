import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export type EngagementStorageKind = 'd1' | 'redis' | 'file';

export interface EngagementSnapshot {
  visitors: number;
  visits: number;
  likes: number;
  liked: boolean;
  storage: EngagementStorageKind;
}

interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

interface D1DatabaseLike {
  prepare(sql: string): D1PreparedStatementLike;
}

interface FileStoreShape {
  version: 1;
  updatedAt: string;
  visitors: string[];
  visits: number;
  likes: string[];
}

const REDIS_VISITORS_KEY = 'research_atlas:visitors:v1';
const REDIS_VISITS_KEY = 'research_atlas:visits:v1';
const REDIS_LIKES_KEY = 'research_atlas:likes:v1';

let d1Initialized = false;
let fileLock: Promise<unknown> = Promise.resolve();

export function hashVisitorIdentity(token: string): string {
  return createHash('sha256').update(`ra:v1:${token}`).digest('hex');
}

export function deriveInitialVisitorToken(
  ip: string,
  userAgent: string,
  acceptLang: string,
): string {
  return createHash('sha256')
    .update(`ra:init:${ip}|${userAgent}|${acceptLang}`)
    .digest('hex')
    .slice(0, 32);
}

/* ---------- Runtime Cloudflare Workers Binding Resolver ---------- */

async function getCloudflareEnv(): Promise<Record<string, unknown> | null> {
  try {
    const specifier = 'cloudflare:workers';
    const mod = (await import(/* @vite-ignore */ specifier)) as {
      env?: Record<string, unknown>;
    };
    return mod?.env ?? null;
  } catch {
    return null;
  }
}

async function getD1(): Promise<D1DatabaseLike | null> {
  const cfEnv = await getCloudflareEnv();
  const binding = cfEnv?.ENGAGEMENT_DB as D1DatabaseLike | undefined;
  if (!binding || typeof binding.prepare !== 'function') return null;

  if (!d1Initialized) {
    // Idempotent table bootstrap (covers local workerd dev DB seamlessly)
    await binding
      .prepare(
        `CREATE TABLE IF NOT EXISTS atlas_engagement_events (
          kind TEXT NOT NULL,
          visitor_hash TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (kind, visitor_hash)
        )`,
      )
      .run();
    await binding
      .prepare(
        `CREATE TABLE IF NOT EXISTS atlas_engagement_counters (
          kind TEXT PRIMARY KEY,
          total INTEGER NOT NULL DEFAULT 0
        )`,
      )
      .run();
    await binding
      .prepare(
        `INSERT OR IGNORE INTO atlas_engagement_counters (kind, total) VALUES ('visit', 0)`,
      )
      .run();
    await binding
      .prepare(
        `INSERT OR IGNORE INTO atlas_engagement_counters (kind, total) VALUES ('like', 0)`,
      )
      .run();
    await binding
      .prepare(
        `INSERT OR IGNORE INTO atlas_engagement_counters (kind, total)
         SELECT 'pageview', COALESCE((SELECT total FROM atlas_engagement_counters WHERE kind = 'visit'), 0)`,
      )
      .run();
    d1Initialized = true;
  }

  return binding;
}

/* ---------- Tier 1: Cloudflare D1 (O(1) counters + PK deduplication) ---------- */

async function d1Get(
  db: D1DatabaseLike,
  visitorHash: string,
): Promise<EngagementSnapshot> {
  const [counterRes, likedRow] = await Promise.all([
    db
      .prepare(`SELECT kind, total FROM atlas_engagement_counters`)
      .all<{ kind: string; total: number }>(),
    db
      .prepare(
        `SELECT 1 AS hit FROM atlas_engagement_events WHERE kind = 'like' AND visitor_hash = ? LIMIT 1`,
      )
      .bind(visitorHash)
      .first<{ hit: number }>(),
  ]);

  let visitors = 0;
  let visits = 0;
  let likes = 0;
  for (const row of counterRes.results || []) {
    if (row.kind === 'visit') visitors = Number(row.total) || 0;
    if (row.kind === 'pageview') visits = Number(row.total) || 0;
    if (row.kind === 'like') likes = Number(row.total) || 0;
  }
  return {
    visitors,
    visits: Math.max(visits, visitors),
    likes,
    liked: Boolean(likedRow),
    storage: 'd1',
  };
}

async function d1Visit(
  db: D1DatabaseLike,
  visitorHash: string,
): Promise<EngagementSnapshot> {
  // Always record total visit (person-time / 人次)
  await db
    .prepare(
      `INSERT INTO atlas_engagement_counters (kind, total) VALUES ('pageview', 1)
       ON CONFLICT(kind) DO UPDATE SET total = total + 1`,
    )
    .run();

  // Deduplicated unique visitor count (人数)
  const ins = await db
    .prepare(
      `INSERT OR IGNORE INTO atlas_engagement_events (kind, visitor_hash) VALUES ('visit', ?)`,
    )
    .bind(visitorHash)
    .run();
  if ((ins.meta?.changes ?? 0) > 0) {
    await db
      .prepare(
        `UPDATE atlas_engagement_counters SET total = total + 1 WHERE kind = 'visit'`,
      )
      .run();
  }
  return d1Get(db, visitorHash);
}

async function d1ToggleLike(
  db: D1DatabaseLike,
  visitorHash: string,
): Promise<EngagementSnapshot> {
  // Guarantee visitor is counted first
  const visitIns = await db
    .prepare(
      `INSERT OR IGNORE INTO atlas_engagement_events (kind, visitor_hash) VALUES ('visit', ?)`,
    )
    .bind(visitorHash)
    .run();
  if ((visitIns.meta?.changes ?? 0) > 0) {
    await db
      .prepare(
        `UPDATE atlas_engagement_counters SET total = total + 1 WHERE kind = 'visit'`,
      )
      .run();
    await db
      .prepare(
        `INSERT INTO atlas_engagement_counters (kind, total) VALUES ('pageview', 1)
         ON CONFLICT(kind) DO UPDATE SET total = total + 1`,
      )
      .run();
  }

  const del = await db
    .prepare(
      `DELETE FROM atlas_engagement_events WHERE kind = 'like' AND visitor_hash = ?`,
    )
    .bind(visitorHash)
    .run();
  if ((del.meta?.changes ?? 0) > 0) {
    await db
      .prepare(
        `UPDATE atlas_engagement_counters SET total = MAX(0, total - 1) WHERE kind = 'like'`,
      )
      .run();
  } else {
    const ins = await db
      .prepare(
        `INSERT OR IGNORE INTO atlas_engagement_events (kind, visitor_hash) VALUES ('like', ?)`,
      )
      .bind(visitorHash)
      .run();
    if ((ins.meta?.changes ?? 0) > 0) {
      await db
        .prepare(
          `UPDATE atlas_engagement_counters SET total = total + 1 WHERE kind = 'like'`,
        )
        .run();
    }
  }
  return d1Get(db, visitorHash);
}

/* ---------- Tier 2: Upstash Redis REST (Optional env fallback) ---------- */

async function getRedisCreds(): Promise<{ url: string; token: string } | null> {
  const cfEnv = await getCloudflareEnv();
  const url = String(
    cfEnv?.UPSTASH_REDIS_REST_URL || process.env.UPSTASH_REDIS_REST_URL || '',
  ).replace(/\/$/, '');
  const token = String(
    cfEnv?.UPSTASH_REDIS_REST_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '',
  );
  return url && token ? { url, token } : null;
}

async function redisCommand<T = unknown>(
  creds: { url: string; token: string },
  ...args: string[]
): Promise<T> {
  const res = await fetch(creds.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${creds.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Upstash Redis HTTP ${res.status}`);
  const data = (await res.json()) as { result: T };
  return data.result;
}

async function redisGet(
  creds: { url: string; token: string },
  visitorHash: string,
): Promise<EngagementSnapshot> {
  const [visitors, visits, likes, isMember] = await Promise.all([
    redisCommand<number>(creds, 'SCARD', REDIS_VISITORS_KEY),
    redisCommand<string | number | null>(creds, 'GET', REDIS_VISITS_KEY),
    redisCommand<number>(creds, 'SCARD', REDIS_LIKES_KEY),
    redisCommand<number>(creds, 'SISMEMBER', REDIS_LIKES_KEY, visitorHash),
  ]);
  const vCount = Number(visitors) || 0;
  return {
    visitors: vCount,
    visits: Math.max(Number(visits) || 0, vCount),
    likes: Number(likes) || 0,
    liked: Boolean(isMember),
    storage: 'redis',
  };
}

async function redisVisit(
  creds: { url: string; token: string },
  visitorHash: string,
): Promise<EngagementSnapshot> {
  await Promise.all([
    redisCommand(creds, 'SADD', REDIS_VISITORS_KEY, visitorHash),
    redisCommand(creds, 'INCR', REDIS_VISITS_KEY),
  ]);
  return redisGet(creds, visitorHash);
}

async function redisToggleLike(
  creds: { url: string; token: string },
  visitorHash: string,
): Promise<EngagementSnapshot> {
  const added = await redisCommand<number>(creds, 'SADD', REDIS_VISITORS_KEY, visitorHash);
  if (Number(added) > 0) {
    await redisCommand(creds, 'INCR', REDIS_VISITS_KEY);
  }
  const already = await redisCommand<number>(
    creds,
    'SISMEMBER',
    REDIS_LIKES_KEY,
    visitorHash,
  );
  if (already) {
    await redisCommand(creds, 'SREM', REDIS_LIKES_KEY, visitorHash);
  } else {
    await redisCommand(creds, 'SADD', REDIS_LIKES_KEY, visitorHash);
  }
  return redisGet(creds, visitorHash);
}

/* ---------- Tier 3: Crash-safe Persistent File Store (Local Node / Docker) ---------- */

function defaultFilePath() {
  return path.resolve(
    process.cwd(),
    process.env.ATLAS_STATS_PATH || 'data/engagement-stats.json',
  );
}

function withFileLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = fileLock.then(fn, fn);
  fileLock = next.catch(() => undefined);
  return next;
}

async function readFileStore(filePath: string): Promise<FileStoreShape> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<FileStoreShape>;
    const visitors = Array.isArray(parsed.visitors)
      ? parsed.visitors.filter((x): x is string => typeof x === 'string')
      : [];
    const visits =
      typeof parsed.visits === 'number' && Number.isFinite(parsed.visits)
        ? Math.max(parsed.visits, visitors.length)
        : visitors.length;
    return {
      version: 1,
      updatedAt:
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : new Date().toISOString(),
      visitors,
      visits,
      likes: Array.isArray(parsed.likes)
        ? parsed.likes.filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      visitors: [],
      visits: 0,
      likes: [],
    };
  }
}

async function writeFileStoreAtomic(
  filePath: string,
  store: FileStoreShape,
): Promise<void> {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(store, null, 2) + '\n', 'utf8');
  await fs.rename(tmpPath, filePath);
}

export async function fileEngagementOp(
  op: 'get' | 'visit' | 'toggle-like',
  visitorHash: string,
  filePath = defaultFilePath(),
): Promise<EngagementSnapshot> {
  return withFileLock(async () => {
    const store = await readFileStore(filePath);
    const visitorSet = new Set(store.visitors);
    const likeSet = new Set(store.likes);
    let visits = store.visits;
    let dirty = false;

    if (op === 'visit') {
      visits += 1;
      dirty = true;
      if (!visitorSet.has(visitorHash)) {
        visitorSet.add(visitorHash);
      }
    } else if (op === 'toggle-like') {
      if (!visitorSet.has(visitorHash)) {
        visitorSet.add(visitorHash);
        visits = Math.max(visits + 1, visitorSet.size);
        dirty = true;
      }
      if (likeSet.has(visitorHash)) {
        likeSet.delete(visitorHash);
      } else {
        likeSet.add(visitorHash);
      }
      dirty = true;
    }

    if (dirty) {
      await writeFileStoreAtomic(filePath, {
        version: 1,
        updatedAt: new Date().toISOString(),
        visitors: [...visitorSet],
        visits: Math.max(visits, visitorSet.size),
        likes: [...likeSet],
      });
    }

    return {
      visitors: visitorSet.size,
      visits: Math.max(visits, visitorSet.size),
      likes: likeSet.size,
      liked: likeSet.has(visitorHash),
      storage: 'file',
    };
  });
}

/* ---------- Unified Public Facade ---------- */

export async function getEngagement(visitorHash: string): Promise<EngagementSnapshot> {
  const d1 = await getD1();
  if (d1) return d1Get(d1, visitorHash);

  const redis = await getRedisCreds();
  if (redis) {
    try {
      return await redisGet(redis, visitorHash);
    } catch {
      // fall through
    }
  }
  return fileEngagementOp('get', visitorHash);
}

/**
 * Read-only aggregate totals for live badges (never mutates counters).
 */
export async function getEngagementTotals(): Promise<{
  visitors: number;
  visits: number;
  likes: number;
  storage: EngagementStorageKind;
}> {
  const d1 = await getD1();
  if (d1) {
    const counterRes = await d1
      .prepare(`SELECT kind, total FROM atlas_engagement_counters`)
      .all<{ kind: string; total: number }>();
    let visitors = 0;
    let visits = 0;
    let likes = 0;
    for (const row of counterRes.results || []) {
      if (row.kind === 'visit') visitors = Number(row.total) || 0;
      if (row.kind === 'pageview') visits = Number(row.total) || 0;
      if (row.kind === 'like') likes = Number(row.total) || 0;
    }
    return {
      visitors,
      visits: Math.max(visits, visitors),
      likes,
      storage: 'd1',
    };
  }

  const snap = await getEngagement('__badge__');
  return {
    visitors: snap.visitors,
    visits: snap.visits,
    likes: snap.likes,
    storage: snap.storage,
  };
}

export async function recordUniqueVisit(
  visitorHash: string,
): Promise<EngagementSnapshot> {
  const d1 = await getD1();
  if (d1) return d1Visit(d1, visitorHash);

  const redis = await getRedisCreds();
  if (redis) {
    try {
      return await redisVisit(redis, visitorHash);
    } catch {
      // fall through
    }
  }
  return fileEngagementOp('visit', visitorHash);
}

export async function toggleUniqueLike(
  visitorHash: string,
): Promise<EngagementSnapshot> {
  const d1 = await getD1();
  if (d1) return d1ToggleLike(d1, visitorHash);

  const redis = await getRedisCreds();
  if (redis) {
    try {
      return await redisToggleLike(redis, visitorHash);
    } catch {
      // fall through
    }
  }
  return fileEngagementOp('toggle-like', visitorHash);
}
