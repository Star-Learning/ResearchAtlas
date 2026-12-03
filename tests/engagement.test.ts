import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  createD1RestClient,
  d1EngagementOp,
  deriveInitialVisitorToken,
  fileEngagementOp,
  hashVisitorIdentity,
} from '../lib/server/engagement';
import {
  buildShieldsEndpointJson,
  parseBadgeMetric,
  renderEngagementBadgeSvg,
} from '../lib/badge';

test('engagement file store deduplicates repeated and concurrent visits and persists permanently', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'atlas-engage-'));
  const filePath = path.join(dir, 'stats.json');
  try {
    const h1 = hashVisitorIdentity('visitor-alpha');
    const h2 = hashVisitorIdentity('visitor-beta');

    // Concurrent duplicate visits from same visitor count once for unique visitors, 3 times for total visits (人次)
    await Promise.all([
      fileEngagementOp('visit', h1, filePath),
      fileEngagementOp('visit', h1, filePath),
      fileEngagementOp('visit', h1, filePath),
    ]);
    let snap = await fileEngagementOp('get', h1, filePath);
    assert.equal(snap.visitors, 1);
    assert.equal(snap.visits, 3);
    assert.equal(snap.likes, 0);
    assert.equal(snap.liked, false);

    // Second unique visitor increments unique visitors to 2 and total visits to 4
    snap = await fileEngagementOp('visit', h2, filePath);
    assert.equal(snap.visitors, 2);
    assert.equal(snap.visits, 4);

    // Toggle like on -> 1, toggle again -> 0, toggle on -> 1 (does not inflate visits)
    snap = await fileEngagementOp('toggle-like', h1, filePath);
    assert.equal(snap.likes, 1);
    assert.equal(snap.visits, 4);
    assert.equal(snap.liked, true);

    snap = await fileEngagementOp('toggle-like', h1, filePath);
    assert.equal(snap.likes, 0);
    assert.equal(snap.liked, false);

    snap = await fileEngagementOp('toggle-like', h1, filePath);
    assert.equal(snap.likes, 1);
    assert.equal(snap.liked, true);

    // Verify exact persistence on disk independent of process state
    const raw = JSON.parse(await fs.readFile(filePath, 'utf8'));
    assert.equal(raw.visitors.length, 2);
    assert.equal(raw.visits, 4);
    assert.equal(raw.likes.length, 1);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('initial visitor fingerprint derivation is deterministic and privacy-hashed', () => {
  const t1 = deriveInitialVisitorToken('10.0.0.1', 'Mozilla/5.0', 'zh-CN');
  const t2 = deriveInitialVisitorToken('10.0.0.1', 'Mozilla/5.0', 'zh-CN');
  const t3 = deriveInitialVisitorToken('10.0.0.2', 'Mozilla/5.0', 'zh-CN');
  assert.equal(t1, t2);
  assert.notEqual(t1, t3);
  assert.equal(t1.length, 32);
  assert.equal(hashVisitorIdentity(t1).length, 64);
});

test('live README SVG and JSON badges format visitors, visits, and likes cleanly', () => {
  const counts = { visitors: 1234, visits: 5678, likes: 42 };
  assert.equal(parseBadgeMetric('visitors'), 'visitors');
  assert.equal(parseBadgeMetric('visits'), 'visits');
  assert.equal(parseBadgeMetric('likes'), 'likes');
  assert.equal(parseBadgeMetric('unknown'), 'visitors');

  const visitorsSvg = renderEngagementBadgeSvg('visitors', counts);
  assert.match(visitorsSvg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.ok(visitorsSvg.includes('Visitors: 1,234'));

  const visitsSvg = renderEngagementBadgeSvg('visits', counts);
  assert.ok(visitsSvg.includes('Visits: 5,678'));

  const likesSvg = renderEngagementBadgeSvg('likes', counts);
  assert.ok(likesSvg.includes('Likes: 42'));

  assert.deepEqual(buildShieldsEndpointJson('visits', counts), {
    schemaVersion: 1,
    label: 'Visits',
    message: '5,678',
    color: '7c3aed',
  });
});

test('Cloudflare D1 HTTP REST client syncs visitors, visits, and likes cleanly', async () => {
  const events = new Set<string>();
  const counters = new Map<string, number>();
  const requests: Array<{ url: string; auth: string | null; sql: string; params?: unknown[] }> = [];

  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    const body = JSON.parse(String(init?.body || '{}')) as { sql: string; params?: unknown[] };
    requests.push({
      url,
      auth: headers.get('authorization'),
      sql: body.sql,
      params: body.params,
    });

    const sql = body.sql.replace(/\s+/g, ' ').trim();
    const p0 = body.params?.[0] ? String(body.params[0]) : '';
    let results: Record<string, unknown>[] = [];
    let changes = 0;

    if (sql.startsWith('CREATE TABLE')) {
      // no-op bootstrap
    } else if (sql.includes("VALUES ('visit', 0)")) {
      if (!counters.has('visit')) counters.set('visit', 0);
    } else if (sql.includes("VALUES ('like', 0)")) {
      if (!counters.has('like')) counters.set('like', 0);
    } else if (sql.includes("SELECT 'pageview'")) {
      if (!counters.has('pageview')) counters.set('pageview', counters.get('visit') || 0);
    } else if (sql.includes("VALUES ('pageview', 1)")) {
      counters.set('pageview', (counters.get('pageview') || 0) + 1);
      changes = 1;
    } else if (sql.includes("INSERT OR IGNORE INTO atlas_engagement_events") && sql.includes("'visit'")) {
      const key = `visit:${p0}`;
      if (!events.has(key)) {
        events.add(key);
        changes = 1;
      }
    } else if (sql.includes("INSERT OR IGNORE INTO atlas_engagement_events") && sql.includes("'like'")) {
      const key = `like:${p0}`;
      if (!events.has(key)) {
        events.add(key);
        changes = 1;
      }
    } else if (sql.includes("DELETE FROM atlas_engagement_events") && sql.includes("'like'")) {
      const key = `like:${p0}`;
      if (events.delete(key)) changes = 1;
    } else if (sql.includes("SET total = total + 1 WHERE kind = 'visit'")) {
      counters.set('visit', (counters.get('visit') || 0) + 1);
      changes = 1;
    } else if (sql.includes("SET total = total + 1 WHERE kind = 'like'")) {
      counters.set('like', (counters.get('like') || 0) + 1);
      changes = 1;
    } else if (sql.includes("MAX(0, total - 1) WHERE kind = 'like'")) {
      counters.set('like', Math.max(0, (counters.get('like') || 0) - 1));
      changes = 1;
    } else if (sql.includes('SELECT kind, total FROM atlas_engagement_counters')) {
      results = [...counters.entries()].map(([kind, total]) => ({ kind, total }));
    } else if (sql.includes("SELECT 1 AS hit FROM atlas_engagement_events")) {
      results = events.has(`like:${p0}`) ? [{ hit: 1 }] : [];
    }

    return new Response(
      JSON.stringify({
        success: true,
        result: [{ success: true, results, meta: { changes } }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  const client = createD1RestClient(
    {
      accountId: 'acc-123',
      databaseId: 'db-456',
      apiToken: 'tok-secret',
    },
    mockFetch,
  );

  const h1 = hashVisitorIdentity('ms-visitor-1');
  const h2 = hashVisitorIdentity('ms-visitor-2');

  let snap = await d1EngagementOp(client, 'visit', h1, 'd1-rest');
  assert.equal(snap.storage, 'd1-rest');
  assert.equal(snap.visitors, 1);
  assert.equal(snap.visits, 1);
  assert.equal(snap.likes, 0);
  assert.equal(snap.liked, false);

  // Repeat visit from same visitor increments visits (人次) but not unique visitors (人数)
  snap = await d1EngagementOp(client, 'visit', h1, 'd1-rest');
  assert.equal(snap.visitors, 1);
  assert.equal(snap.visits, 2);

  // Like from a new visitor counts visitor + like
  snap = await d1EngagementOp(client, 'toggle-like', h2, 'd1-rest');
  assert.equal(snap.visitors, 2);
  assert.equal(snap.visits, 3);
  assert.equal(snap.likes, 1);
  assert.equal(snap.liked, true);

  // Unlike decrements likes back to 0
  snap = await d1EngagementOp(client, 'toggle-like', h2, 'd1-rest');
  assert.equal(snap.likes, 0);
  assert.equal(snap.liked, false);

  // Fast-path desired='like' is idempotent (calling twice increments once)
  snap = await d1EngagementOp(client, 'toggle-like', h1, 'd1-rest', 'like');
  assert.equal(snap.likes, 1);
  assert.equal(snap.liked, true);
  snap = await d1EngagementOp(client, 'toggle-like', h1, 'd1-rest', 'like');
  assert.equal(snap.likes, 1);
  assert.equal(snap.liked, true);

  // Fast-path desired='unlike' is idempotent (calling twice decrements once)
  snap = await d1EngagementOp(client, 'toggle-like', h1, 'd1-rest', 'unlike');
  assert.equal(snap.likes, 0);
  assert.equal(snap.liked, false);
  snap = await d1EngagementOp(client, 'toggle-like', h1, 'd1-rest', 'unlike');
  assert.equal(snap.likes, 0);
  assert.equal(snap.liked, false);

  // Verify endpoint URL and Bearer auth header
  assert.ok(requests.length > 0);
  assert.equal(
    requests[0].url,
    'https://api.cloudflare.com/client/v4/accounts/acc-123/d1/database/db-456/query',
  );
  assert.equal(requests[0].auth, 'Bearer tok-secret');
});

test('Cloudflare D1 HTTP REST client rejects non-2xx and API errors cleanly', async () => {
  const failingFetch = (async () =>
    new Response(JSON.stringify({ success: false, errors: [{ message: 'Invalid token' }] }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;

  const client = createD1RestClient(
    { accountId: 'acc', databaseId: 'db', apiToken: 'bad' },
    failingFetch,
  );

  await assert.rejects(
    () => client.prepare('SELECT 1').all(),
    /Cloudflare D1 REST HTTP 401/,
  );
});
