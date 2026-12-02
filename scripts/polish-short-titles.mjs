/**
 * Cleanly format awkward/lowercase/truncated shortTitles in bibliography.json
 * while updating matching source/target keys in bibliography.relations and
 * preserving any shortTitle referenced by resources.json verbatim.
 */
import fs from 'node:fs';
import path from 'node:path';

const BIB_PATH = path.resolve('prisma/fixtures/bibliography.json');
const RES_PATH = path.resolve('prisma/fixtures/resources.json');

const bib = JSON.parse(fs.readFileSync(BIB_PATH, 'utf8'));
const res = JSON.parse(fs.readFileSync(RES_PATH, 'utf8'));

// Collect every shortTitle referenced in resources.json so we NEVER break dataset/benchmark/tech links
const locked = new Set();
for (const ds of res.datasets || []) {
  for (const pair of ds.papers || []) locked.add(pair[0]);
}
for (const bm of res.benchmarks || []) {
  for (const name of bm.papers || []) locked.add(name);
}
for (const rel of res.relations || []) {
  locked.add(rel.source);
  locked.add(rel.target);
}

const STOP = new Set([
  'a', 'an', 'the', 'of', 'for', 'in', 'on', 'to', 'with', 'by', 'from',
  'and', 'or', 'via', 'using', 'based', 'towards', 'toward', 'into', 'at', 'is',
]);

const UPPER_KEEP = new Set([
  'CNN', 'FCN', 'SAR', 'UAV', 'VHR', 'RGB', 'DSM', 'NIR', 'SAM', 'VLM',
  'CLIP', 'MAE', 'ViT', 'GAN', 'GCN', 'GNN', 'CRF', 'UDA', 'DG', 'RS',
  'RSIs', 'HSI', 'MSI', 'LiDAR', 'OBIA', 'AI', 'DL', 'ML', '3D', '2D',
  'SOTA', 'GPU', 'EO', 'GIS', 'NDVI', 'SCD', 'BCD', 'OVSS', 'RRSIS', 'MLLM', 'LLM',
]);

function titleCaseWord(word) {
  if (word.includes('-')) {
    return word.split('-').map((part) => titleCaseWord(part)).join('-');
  }
  const clean = word.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
  if (!clean) return word;
  if (UPPER_KEEP.has(clean.toUpperCase())) {
    return word.replace(clean, UPPER_KEEP.has(clean) ? clean : clean.toUpperCase());
  }
  if (/[A-Z].*[A-Z]/.test(clean) || /[a-z][A-Z]/.test(clean)) return word;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

function makeCleanShortTitle(paper) {
  const title = (paper.title || '').trim();
  if (!title) return paper.shortTitle;

  // 1. Check explicit colon acronym/name prefix like "SatMAE: ..." or "RS-Mamba: ..." (<= 22 chars)
  const colonIdx = title.indexOf(':');
  if (colonIdx > 1 && colonIdx <= 22) {
    const prefix = title.slice(0, colonIdx).trim();
    if (/^[A-Za-z0-9][A-Za-z0-9\-\s.+–]{1,21}$/.test(prefix) && prefix.split(/\s+/).length <= 3) {
      return prefix
        .split(/\s+/)
        .map((w) => titleCaseWord(w))
        .join(' ');
    }
  }

  // 2. Check parenthesized model acronym in title e.g. "(DSIFN)", "(BANet)", "(RS3Mamba)"
  const parenMatch = title.match(/\(([A-Z][A-Za-z0-9\-+]{2,14})\)/);
  if (parenMatch && !['RGB', 'SAR', 'UAV', 'VHR', 'CNN', 'GIS', 'DEM', 'DSM', 'HSI'].includes(parenMatch[1])) {
    return parenMatch[1];
  }

  // 3. Build crisp 2–3 word Title-Cased scholarly phrase from meaningful leading words
  const words = title
    .replace(/[:;,()[\]]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const picked = [];
  for (const w of words) {
    const low = w.toLowerCase();
    if (STOP.has(low)) continue;
    if (picked.length === 0 && ['use', 'new', 'novel', 'improved', 'effective', 'efficient', 'accurate', 'method', 'approach'].includes(low)) {
      continue;
    }
    picked.push(titleCaseWord(w));
    const joined = picked.join(' ');
    if (picked.length >= 3 || joined.length >= 21) break;
  }

  let out = picked.join(' ').trim();
  if (out.length > 24) {
    out = picked.slice(0, 2).join(' ');
  }
  return out || paper.shortTitle;
}

const used = new Set(bib.papers.map((p) => p.shortTitle));
const renameMap = new Map();
let updated = 0;

for (const p of bib.papers) {
  const cur = p.shortTitle || '';
  if (locked.has(cur)) continue;

  const isAwkward =
    !cur ||
    /^[a-z]/.test(cur) ||
    /\bOf\b|\bWith\b|\bOn\b/.test(cur) ||
    /-[a-z]/.test(cur) ||
    cur.length > 24 ||
    /^(Semantic [Ss]egmentation|Change [Dd]etection|Remote [Ss]ensing)\s*\(\d{4}\)$/.test(cur) ||
    cur === 'Remote Sensing Image' ||
    /-\w{1,3}$/.test(cur) ||
    /^[A-Za-z-]+ [a-z]{1,4}$/.test(cur);

  if (!isAwkward) continue;

  let candidate = makeCleanShortTitle(p);
  if (!candidate || candidate === cur) continue;

  // Ensure uniqueness across corpus
  if (used.has(candidate) && candidate !== cur) {
    const withYr = `${candidate} (${p.publicationYear || ''})`.trim();
    if (!used.has(withYr)) {
      candidate = withYr;
    } else {
      continue;
    }
  }

  used.delete(cur);
  used.add(candidate);
  renameMap.set(cur, candidate);
  p.shortTitle = candidate;
  updated++;
}

// Keep all bibliography relations synced with renamed shortTitles
let relUpdated = 0;
for (const r of bib.relations || []) {
  if (renameMap.has(r.source)) {
    r.source = renameMap.get(r.source);
    relUpdated++;
  }
  if (renameMap.has(r.target)) {
    r.target = renameMap.get(r.target);
    relUpdated++;
  }
}

fs.writeFileSync(BIB_PATH, JSON.stringify(bib, null, 2) + '\n', 'utf8');
console.log(`Polished ${updated} shortTitles, synced ${relUpdated} relation endpoints.`);
console.log('Sample renames:', [...renameMap.entries()].slice(0, 20));
