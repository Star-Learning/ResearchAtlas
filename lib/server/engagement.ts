import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export type EngagementStorageKind = 'd1' | 'd1-rest' | 'redis' | 'file';
export type DesiredLikeState = 'like' | 'unlike';

export interface D1RestCredentials {
  accountId: string;
  databaseId: string;
  apiToken: string;
  baseUrl?: string;
}

export interface EngagementSnapshot {
  visitors: number;
  visits: number;
  likes: number;
  liked: boolean;
  storage: EngagementStorageKind;
}

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

export interface D1DatabaseLike {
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
const D1_REST_DEFAULT_BASE_URL = 'https://api.cloudflare.com/client/v4';
const D1_REST_TIMEOUT_MS = 10000;
const D1_REST_MAX_ATTEMPTS = 2;

const initializedD1Instances = new WeakSet<D1DatabaseLike>();
const initializingD1Promises = new WeakMap<D1DatabaseLike, Promise<void>>();
let cachedD1RestKey = '';
let cachedD1RestClient: D1DatabaseLike | null = null;
let lastD1RestDiag = '';
let fileLock: Promise<unknown> = Promise.resolve();

export function getLastD1RestDiag(): string {
  return lastD1RestDiag;
}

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
    const mod = (await import(/* webpackIgnore: true */ /* @vite-ignore */ specifier)) as {
      env?: Record<string, unknown>;
    };
    return mod?.env ?? null;
  } catch {
    return null;
  }
}

async function ensureD1Schema(db: D1DatabaseLike): Promise<void> {
  if (initializedD1Instances.has(db)) return;
  let pending = initializingD1Promises.get(db);
  if (!pending) {
    pending = (async () => {
      // Idempotent table bootstrap (covers local workerd dev DB and fresh D1 DBs seamlessly)
      await Promise.all([
        db
          .prepare(
            `CREATE TABLE IF NOT EXISTS atlas_engagement_events (
              kind TEXT NOT NULL,
              visitor_hash TEXT NOT NULL,
              created_at TEXT NOT NULL DEFAULT (datetime('now')),
              PRIMARY KEY (kind, visitor_hash)
            )`,
          )
          .run(),
        db
          .prepare(
            `CREATE TABLE IF NOT EXISTS atlas_engagement_counters (
              kind TEXT PRIMARY KEY,
              total INTEGER NOT NULL DEFAULT 0
            )`,
          )
          .run(),
      ]);
      await Promise.all([
        db
          .prepare(
            `INSERT OR IGNORE INTO atlas_engagement_counters (kind, total) VALUES ('visit', 0)`,
          )
          .run(),
        db
          .prepare(
            `INSERT OR IGNORE INTO atlas_engagement_counters (kind, total) VALUES ('like', 0)`,
          )
          .run(),
      ]);
      await db
        .prepare(
          `INSERT OR IGNORE INTO atlas_engagement_counters (kind, total)
           SELECT 'pageview', COALESCE((SELECT total FROM atlas_engagement_counters WHERE kind = 'visit'), 0)`,
        )
        .run();
      initializedD1Instances.add(db);
    })().finally(() => {
      initializingD1Promises.delete(db);
    });
    initializingD1Promises.set(db, pending);
  }
  await pending;
}

async function getD1(): Promise<D1DatabaseLike | null> {
  const cfEnv = await getCloudflareEnv();
  const binding = cfEnv?.ENGAGEMENT_DB as D1DatabaseLike | undefined;
  if (!binding || typeof binding.prepare !== 'function') return null;

  await ensureD1Schema(binding);
  return binding;
}

/* ---------- Tier 1b: Cloudflare D1 HTTP REST API (External Node / ModelScope) ---------- */

interface D1RestQueryEntry {
  success?: boolean;
  results?: Record<string, unknown>[];
  meta?: { changes?: number };
}

interface D1RestResponse {
  success?: boolean;
  errors?: Array<{ code?: number; message?: string }>;
  result?: D1RestQueryEntry[];
}

function sanitizeToken(raw: string): string {
  return raw
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim();
}

function summarizeCredsForDiag(creds: D1RestCredentials | null): string {
  if (!creds) return 'env=missing';
  const prefix = creds.apiToken.slice(0, 5).replace(/[^a-zA-Z0-9_*]/g, '?');
  return `tok_len=${creds.apiToken.length};tok_prefix=${prefix};acct_len=${creds.accountId.length};db_len=${creds.databaseId.length}`;
}

export function createD1RestClient(
  creds: D1RestCredentials,
  fetchImpl: typeof fetch = fetch,
): D1DatabaseLike {
  const baseUrl = (creds.baseUrl || D1_REST_DEFAULT_BASE_URL).replace(/\/$/, '');
  const endpoint = `${baseUrl}/accounts/${encodeURIComponent(creds.accountId)}/d1/database/${encodeURIComponent(creds.databaseId)}/query`;

  async function executeOnce(sql: string, params: unknown[]): Promise<D1RestQueryEntry> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), D1_REST_TIMEOUT_MS);
    try {
      const body = params.length > 0 ? { sql, params } : { sql };
      const res = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${creds.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!res.ok) {
        let cfDetail = '';
        try {
          const errJson = (await res.json()) as D1RestResponse;
          const firstErr = errJson?.errors?.[0];
          if (firstErr) {
            cfDetail = ` [code=${firstErr.code ?? '?'} ${firstErr.message ?? ''}]`;
          }
        } catch {
          // ignore non-JSON body
        }
        const err = new Error(`Cloudflare D1 REST HTTP ${res.status}${cfDetail}`);
        (err as Error & { status?: number }).status = res.status;
        throw err;
      }
      const data = (await res.json()) as D1RestResponse;
      if (!data?.success || !Array.isArray(data.result) || data.result.length === 0) {
        const msg =
          data?.errors?.map((e) => e?.message).filter(Boolean).join('; ') ||
          'Cloudflare D1 REST query failed';
        throw new Error(msg);
      }
      const entry = data.result[0];
      if (entry.success === false) {
        throw new Error('Cloudflare D1 REST statement unsuccessful');
      }
      return entry;
    } finally {
      clearTimeout(timer);
    }
  }

  async function execute(sql: string, params: unknown[]): Promise<D1RestQueryEntry> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= D1_REST_MAX_ATTEMPTS; attempt++) {
      try {
        return await executeOnce(sql, params);
      } catch (err) {
        lastError = err;
        const status = (err as { status?: number })?.status;
        const retryable =
          status === undefined || status === 429 || (status >= 500 && status <= 599);
        if (!retryable || attempt >= D1_REST_MAX_ATTEMPTS) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
      }
    }
    throw lastError;
  }

  function makeStatement(sql: string, bound: unknown[] = []): D1PreparedStatementLike {
    return {
      bind(...values: unknown[]) {
        return makeStatement(sql, values);
      },
      async all<T = Record<string, unknown>>() {
        const entry = await execute(sql, bound);
        return { results: (entry.results || []) as T[] };
      },
      async first<T = Record<string, unknown>>() {
        const entry = await execute(sql, bound);
        const firstRow = (entry.results || [])[0];
        return (firstRow as T | undefined) ?? null;
      },
      async run() {
        const entry = await execute(sql, bound);
        return { success: entry.success !== false, meta: entry.meta };
      },
    };
  }

  return {
    prepare(sql: string) {
      return makeStatement(sql);
    },
  };
}

function getD1RestCreds(): D1RestCredentials | null {
  const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim().replace(/^['"]+|['"]+$/g, '');
  const databaseId = (process.env.CLOUDFLARE_D1_DATABASE_ID || '').trim().replace(/^['"]+|['"]+$/g, '');
  const apiToken = sanitizeToken(
    process.env.CLOUDFLARE_D1_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN || '',
  );
  if (!accountId || !databaseId || !apiToken) return null;
  const baseUrl = (process.env.CLOUDFLARE_API_BASE_URL || '').trim() || undefined;
  return { accountId, databaseId, apiToken, baseUrl };
}

function getD1RestClientOnly(): { client: D1DatabaseLike; creds: D1RestCredentials } | null {
  const creds = getD1RestCreds();
  if (!creds) {
    lastD1RestDiag = 'env=missing';
    return null;
  }
  const cacheKey = `${creds.baseUrl || ''}|${creds.accountId}|${creds.databaseId}|${creds.apiToken}`;
  if (!cachedD1RestClient || cachedD1RestKey !== cacheKey) {
    cachedD1RestClient = createD1RestClient(creds);
    cachedD1RestKey = cacheKey;
  }
  return { client: cachedD1RestClient, creds };
}

async function runWithD1Rest<T>(
  opName: string,
  fn: (db: D1DatabaseLike) => Promise<T>,
): Promise<T | null> {
  const pair = getD1RestClientOnly();
  if (!pair) return null;
  try {
    const res = await fn(pair.client);
    lastD1RestDiag = '';
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/no such table/i.test(msg)) {
      try {
        await ensureD1Schema(pair.client);
        const res = await fn(pair.client);
        lastD1RestDiag = '';
        return res;
      } catch (retryErr) {
        const retryMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
        lastD1RestDiag = `${opName}:${retryMsg};${summarizeCredsForDiag(pair.creds)}`;
        console.warn(`[engagement] Cloudflare D1 REST ${opName} fallback:`, lastD1RestDiag);
        return null;
      }
    }
    const causeCode = (err as { cause?: { code?: string } })?.cause?.code;
    const detail = causeCode ? `${msg} (${causeCode})` : msg;
    lastD1RestDiag = `${opName}:${detail};${summarizeCredsForDiag(pair.creds)}`;
    console.warn(`[engagement] Cloudflare D1 REST ${opName} fallback:`, lastD1RestDiag);
    return null;
  }
}

/* ---------- Tier 1: Cloudflare D1 (O(1) counters + PK deduplication) ---------- */

function parseCounters(rows: Array<{ kind: string; total: number }> | undefined) {
  let visitors = 0;
  let visits = 0;
  let likes = 0;
  for (const row of rows || []) {
    if (row.kind === 'visit') visitors = Number(row.total) || 0;
    if (row.kind === 'pageview') visits = Number(row.total) || 0;
    if (row.kind === 'like') likes = Number(row.total) || 0;
  }
  return {
    visitors,
    visits: Math.max(visits, visitors),
    likes,
  };
}

async function d1Get(
  db: D1DatabaseLike,
  visitorHash: string,
  storage: 'd1' | 'd1-rest' = 'd1',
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

  const base = parseCounters(counterRes.results);
  return {
    visitors: base.visitors,
    visits: base.visits,
    likes: base.likes,
    liked: Boolean(likedRow),
    storage,
  };
}

async function d1Totals(
  db: D1DatabaseLike,
  storage: 'd1' | 'd1-rest' = 'd1',
): Promise<{
  visitors: number;
  visits: number;
  likes: number;
  storage: 'd1' | 'd1-rest';
}> {
  const counterRes = await db
    .prepare(`SELECT kind, total FROM atlas_engagement_counters`)
    .all<{ kind: string; total: number }>();
  const base = parseCounters(counterRes.results);
  return {
    visitors: base.visitors,
    visits: base.visits,
    likes: base.likes,
    storage,
  };
}

async function d1Visit(
  db: D1DatabaseLike,
  visitorHash: string,
  storage: 'd1' | 'd1-rest' = 'd1',
): Promise<EngagementSnapshot> {
  // Round 1 (parallel): read baseline counters, record unique visitor event, check liked state
  const [counterRes, visitIns, likedRow] = await Promise.all([
    db
      .prepare(`SELECT kind, total FROM atlas_engagement_counters`)
      .all<{ kind: string; total: number }>(),
    db
      .prepare(
        `INSERT OR IGNORE INTO atlas_engagement_events (kind, visitor_hash) VALUES ('visit', ?)`,
      )
      .bind(visitorHash)
      .run(),
    db
      .prepare(
        `SELECT 1 AS hit FROM atlas_engagement_events WHERE kind = 'like' AND visitor_hash = ? LIMIT 1`,
      )
      .bind(visitorHash)
      .first<{ hit: number }>(),
  ]);

  const newVisitor = (visitIns.meta?.changes ?? 0) > 0 ? 1 : 0;

  // Round 2 (parallel): update counters
  const updates: Array<Promise<unknown>> = [
    db
      .prepare(
        `INSERT INTO atlas_engagement_counters (kind, total) VALUES ('pageview', 1)
         ON CONFLICT(kind) DO UPDATE SET total = total + 1`,
      )
      .run(),
  ];
  if (newVisitor > 0) {
    updates.push(
      db
        .prepare(
          `UPDATE atlas_engagement_counters SET total = total + 1 WHERE kind = 'visit'`,
        )
        .run(),
    );
  }
  await Promise.all(updates);

  const base = parseCounters(counterRes.results);
  const visitors = base.visitors + newVisitor;
  return {
    visitors,
    visits: Math.max(base.visits + 1, visitors),
    likes: base.likes,
    liked: Boolean(likedRow),
    storage,
  };
}

async function d1ToggleLike(
  db: D1DatabaseLike,
  visitorHash: string,
  storage: 'd1' | 'd1-rest' = 'd1',
  desired?: DesiredLikeState,
): Promise<EngagementSnapshot> {
  if (desired === 'like') {
    // Fast path (2 parallel round-trips): read baseline + ensure visitor + insert like
    const [counterRes, visitIns, likeIns] = await Promise.all([
      db
        .prepare(`SELECT kind, total FROM atlas_engagement_counters`)
        .all<{ kind: string; total: number }>(),
      db
        .prepare(
          `INSERT OR IGNORE INTO atlas_engagement_events (kind, visitor_hash) VALUES ('visit', ?)`,
        )
        .bind(visitorHash)
        .run(),
      db
        .prepare(
          `INSERT OR IGNORE INTO atlas_engagement_events (kind, visitor_hash) VALUES ('like', ?)`,
        )
        .bind(visitorHash)
        .run(),
    ]);

    const newVisitor = (visitIns.meta?.changes ?? 0) > 0 ? 1 : 0;
    const likeDelta = (likeIns.meta?.changes ?? 0) > 0 ? 1 : 0;
    const updates: Array<Promise<unknown>> = [];
    if (newVisitor > 0) {
      updates.push(
        db
          .prepare(
            `UPDATE atlas_engagement_counters SET total = total + 1 WHERE kind = 'visit'`,
          )
          .run(),
        db
          .prepare(
            `INSERT INTO atlas_engagement_counters (kind, total) VALUES ('pageview', 1)
             ON CONFLICT(kind) DO UPDATE SET total = total + 1`,
          )
          .run(),
      );
    }
    if (likeDelta > 0) {
      updates.push(
        db
          .prepare(
            `UPDATE atlas_engagement_counters SET total = total + 1 WHERE kind = 'like'`,
          )
          .run(),
      );
    }
    if (updates.length > 0) await Promise.all(updates);

    const base = parseCounters(counterRes.results);
    const visitors = base.visitors + newVisitor;
    return {
      visitors,
      visits: Math.max(base.visits + newVisitor, visitors),
      likes: base.likes + likeDelta,
      liked: true,
      storage,
    };
  }

  if (desired === 'unlike') {
    // Fast path (2 parallel round-trips): read baseline + ensure visitor + delete like
    const [counterRes, visitIns, likeDel] = await Promise.all([
      db
        .prepare(`SELECT kind, total FROM atlas_engagement_counters`)
        .all<{ kind: string; total: number }>(),
      db
        .prepare(
          `INSERT OR IGNORE INTO atlas_engagement_events (kind, visitor_hash) VALUES ('visit', ?)`,
        )
        .bind(visitorHash)
        .run(),
      db
        .prepare(
          `DELETE FROM atlas_engagement_events WHERE kind = 'like' AND visitor_hash = ?`,
        )
        .bind(visitorHash)
        .run(),
    ]);

    const newVisitor = (visitIns.meta?.changes ?? 0) > 0 ? 1 : 0;
    const likeRemoved = (likeDel.meta?.changes ?? 0) > 0 ? 1 : 0;
    const updates: Array<Promise<unknown>> = [];
    if (newVisitor > 0) {
      updates.push(
        db
          .prepare(
            `UPDATE atlas_engagement_counters SET total = total + 1 WHERE kind = 'visit'`,
          )
          .run(),
        db
          .prepare(
            `INSERT INTO atlas_engagement_counters (kind, total) VALUES ('pageview', 1)
             ON CONFLICT(kind) DO UPDATE SET total = total + 1`,
          )
          .run(),
      );
    }
    if (likeRemoved > 0) {
      updates.push(
        db
          .prepare(
            `UPDATE atlas_engagement_counters SET total = MAX(0, total - 1) WHERE kind = 'like'`,
          )
          .run(),
      );
    }
    if (updates.length > 0) await Promise.all(updates);

    const base = parseCounters(counterRes.results);
    const visitors = base.visitors + newVisitor;
    return {
      visitors,
      visits: Math.max(base.visits + newVisitor, visitors),
      likes: Math.max(0, base.likes - likeRemoved),
      liked: false,
      storage,
    };
  }

  // Legacy blind toggle (no desired state supplied): 2 round-trips on unlike, 3 on like
  const [counterRes, visitIns, del] = await Promise.all([
    db
      .prepare(`SELECT kind, total FROM atlas_engagement_counters`)
      .all<{ kind: string; total: number }>(),
    db
      .prepare(
        `INSERT OR IGNORE INTO atlas_engagement_events (kind, visitor_hash) VALUES ('visit', ?)`,
      )
      .bind(visitorHash)
      .run(),
    db
      .prepare(
        `DELETE FROM atlas_engagement_events WHERE kind = 'like' AND visitor_hash = ?`,
      )
      .bind(visitorHash)
      .run(),
  ]);

  const newVisitor = (visitIns.meta?.changes ?? 0) > 0 ? 1 : 0;
  const base = parseCounters(counterRes.results);
  const visitors = base.visitors + newVisitor;
  const visits = Math.max(base.visits + newVisitor, visitors);

  const visitUpdates: Array<Promise<unknown>> =
    newVisitor > 0
      ? [
          db
            .prepare(
              `UPDATE atlas_engagement_counters SET total = total + 1 WHERE kind = 'visit'`,
            )
            .run(),
          db
            .prepare(
              `INSERT INTO atlas_engagement_counters (kind, total) VALUES ('pageview', 1)
               ON CONFLICT(kind) DO UPDATE SET total = total + 1`,
            )
            .run(),
        ]
      : [];

  if ((del.meta?.changes ?? 0) > 0) {
    await Promise.all([
      ...visitUpdates,
      db
        .prepare(
          `UPDATE atlas_engagement_counters SET total = MAX(0, total - 1) WHERE kind = 'like'`,
        )
        .run(),
    ]);
    return {
      visitors,
      visits,
      likes: Math.max(0, base.likes - 1),
      liked: false,
      storage,
    };
  }

  const [ins] = await Promise.all([
    db
      .prepare(
        `INSERT OR IGNORE INTO atlas_engagement_events (kind, visitor_hash) VALUES ('like', ?)`,
      )
      .bind(visitorHash)
      .run(),
    ...visitUpdates,
  ]);
  const likeAdded = (ins.meta?.changes ?? 0) > 0 ? 1 : 0;
  if (likeAdded > 0) {
    await db
      .prepare(
        `UPDATE atlas_engagement_counters SET total = total + 1 WHERE kind = 'like'`,
      )
      .run();
  }
  return {
    visitors,
    visits,
    likes: base.likes + likeAdded,
    liked: true,
    storage,
  };
}

export async function d1EngagementOp(
  db: D1DatabaseLike,
  op: 'get' | 'visit' | 'toggle-like',
  visitorHash: string,
  storage: 'd1' | 'd1-rest' = 'd1',
  desired?: DesiredLikeState,
): Promise<EngagementSnapshot> {
  await ensureD1Schema(db);
  if (op === 'visit') return d1Visit(db, visitorHash, storage);
  if (op === 'toggle-like') return d1ToggleLike(db, visitorHash, storage, desired);
  return d1Get(db, visitorHash, storage);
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
  desired?: DesiredLikeState,
): Promise<EngagementSnapshot> {
  const added = await redisCommand<number>(creds, 'SADD', REDIS_VISITORS_KEY, visitorHash);
  if (Number(added) > 0) {
    await redisCommand(creds, 'INCR', REDIS_VISITS_KEY);
  }
  if (desired === 'like') {
    await redisCommand(creds, 'SADD', REDIS_LIKES_KEY, visitorHash);
  } else if (desired === 'unlike') {
    await redisCommand(creds, 'SREM', REDIS_LIKES_KEY, visitorHash);
  } else {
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
  desired?: DesiredLikeState,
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
      if (desired === 'like') {
        if (!likeSet.has(visitorHash)) {
          likeSet.add(visitorHash);
          dirty = true;
        }
      } else if (desired === 'unlike') {
        if (likeSet.delete(visitorHash)) {
          dirty = true;
        }
      } else if (likeSet.has(visitorHash)) {
        likeSet.delete(visitorHash);
        dirty = true;
      } else {
        likeSet.add(visitorHash);
        dirty = true;
      }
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
  if (d1) return d1Get(d1, visitorHash, 'd1');

  const d1Rest = await runWithD1Rest('get', (db) => d1Get(db, visitorHash, 'd1-rest'));
  if (d1Rest) return d1Rest;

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
  if (d1) return d1Totals(d1, 'd1');

  const d1Rest = await runWithD1Rest('totals', (db) => d1Totals(db, 'd1-rest'));
  if (d1Rest) return d1Rest;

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
  if (d1) return d1Visit(d1, visitorHash, 'd1');

  const d1Rest = await runWithD1Rest('visit', (db) => d1Visit(db, visitorHash, 'd1-rest'));
  if (d1Rest) return d1Rest;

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
  desired?: DesiredLikeState,
): Promise<EngagementSnapshot> {
  const d1 = await getD1();
  if (d1) return d1ToggleLike(d1, visitorHash, 'd1', desired);

  const d1Rest = await runWithD1Rest('toggle-like', (db) =>
    d1ToggleLike(db, visitorHash, 'd1-rest', desired),
  );
  if (d1Rest) return d1Rest;

  const redis = await getRedisCreds();
  if (redis) {
    try {
      return await redisToggleLike(redis, visitorHash, desired);
    } catch {
      // fall through
    }
  }
  return fileEngagementOp('toggle-like', visitorHash, defaultFilePath(), desired);
}
