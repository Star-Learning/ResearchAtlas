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

test('engagement file store deduplicates repeated and concurrent visits and persists permanently', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'atlas-engage-'));
  const filePath = path.join(dir, 'stats.json');
  try {
    const h1 = hashVisitorIdentity('visitor-alpha');
    const h2 = hashVisitorIdentity('visitor-beta');

    // Concurrent duplicate visits from same visitor must only count once
    await Promise.all([
      fileEngagementOp('visit', h1, filePath),
      fileEngagementOp('visit', h1, filePath),
      fileEngagementOp('visit', h1, filePath),
    ]);
    let snap = await fileEngagementOp('get', h1, filePath);
    assert.equal(snap.visitors, 1);
    assert.equal(snap.likes, 0);
    assert.equal(snap.liked, false);

    // Second unique visitor increments to 2
    snap = await fileEngagementOp('visit', h2, filePath);
    assert.equal(snap.visitors, 2);

    // Toggle like on -> 1, toggle again -> 0, toggle on -> 1
    snap = await fileEngagementOp('toggle-like', h1, filePath);
    assert.equal(snap.likes, 1);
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
