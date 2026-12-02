import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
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
