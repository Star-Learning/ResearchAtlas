/**
 * Cleanly format awkward/lowercase/truncated shortTitles across all Research Atlas
 * domain fixtures while keeping every bibliography.relations endpoint synced and
 * preserving any shortTitle referenced by each domain's resources.json verbatim.
 */
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_PAIRS = [
  ['prisma/fixtures/bibliography.json', 'prisma/fixtures/resources.json'],
  ['prisma/fixtures/tsf-bibliography.json', 'prisma/fixtures/tsf-resources.json'],
  ['prisma/fixtures/rsod-bibliography.json', 'prisma/fixtures/rsod-resources.json'],
  ['prisma/fixtures/rsvlm-bibliography.json', 'prisma/fixtures/rsvlm-resources.json'],
  ['prisma/fixtures/hsi-bibliography.json', 'prisma/fixtures/hsi-resources.json'],
  ['prisma/fixtures/rsrf-bibliography.json', 'prisma/fixtures/rsrf-resources.json'],
  ['prisma/fixtures/rscd-bibliography.json', 'prisma/fixtures/rscd-resources.json'],
  ['prisma/fixtures/rs3d-bibliography.json', 'prisma/fixtures/rs3d-resources.json'],
  ['prisma/fixtures/rssar-bibliography.json', 'prisma/fixtures/rssar-resources.json'],
  ['prisma/fixtures/rsgeo-bibliography.json', 'prisma/fixtures/rsgeo-resources.json'],
  ['prisma/fixtures/sits-bibliography.json', 'prisma/fixtures/sits-resources.json'],
  ['prisma/fixtures/qrs-bibliography.json', 'prisma/fixtures/qrs-resources.json'],
  ['prisma/fixtures/rsvt-bibliography.json', 'prisma/fixtures/rsvt-resources.json'],
  ['prisma/fixtures/rswod-bibliography.json', 'prisma/fixtures/rswod-resources.json'],
];

const STOP = new Set([
  'a', 'an', 'the', 'of', 'for', 'in', 'on', 'to', 'with', 'by', 'from',
  'and', 'or', 'via', 'using', 'based', 'towards', 'toward', 'into', 'at', 'is',
]);

const UPPER_KEEP = new Set([
  'CNN', 'FCN', 'SAR', 'UAV', 'VHR', 'RGB', 'DSM', 'NIR', 'SAM', 'VLM', 'VLMs',
  'CLIP', 'MAE', 'ViT', 'GAN', 'GCN', 'GNN', 'CRF', 'UDA', 'DG', 'RS', 'RSI',
  'RSIs', 'HSI', 'HSIs', 'MSI', 'MSIs', 'PAN', 'LiDAR', 'OBIA', 'AI', 'DL', 'ML',
  '3D', '2D', 'SOTA', 'GPU', 'EO', 'GIS', 'NDVI', 'SCD', 'BCD', 'OVSS', 'RRSIS',
  'MLLM', 'MLLMs', 'LLM', 'LLMs', 'OBB', 'HBB', 'FPN', 'DETR', 'YOLO', 'R-CNN',
  'VQA', 'RSVQA', 'RSVG', 'OVD', 'SR', 'SSR', 'LMM', 'GSD', 'SSR', 'SSRN', 'GFM',
  'PolSAR', 'InSAR', 'NIR', 'TIR', 'IR', 'RGB-T', 'RGB-IR', 'DOTA', 'DIOR', 'FAIR1M',
]);

function titleCaseWord(word) {
  if (word.includes('-')) {
    return word.split('-').map((part) => titleCaseWord(part)).join('-');
  }
  const clean = word.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
  if (!clean) return word;
  if (UPPER_KEEP.has(clean) || UPPER_KEEP.has(clean.toUpperCase())) {
    return word.replace(clean, UPPER_KEEP.has(clean) ? clean : clean.toUpperCase());
  }
  if (/[A-Z].*[A-Z]/.test(clean) || /[a-z][A-Z]/.test(clean)) return word;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

function makeCleanShortTitle(paper) {
  const title = (paper.title || '').trim();
  if (!title) return paper.shortTitle;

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

  const parenMatch = title.match(/\(([A-Z][A-Za-z0-9\-+]{2,14})\)/);
  if (
    parenMatch &&
    !['RGB', 'SAR', 'UAV', 'VHR', 'CNN', 'GIS', 'DEM', 'DSM', 'HSI', 'MSI', 'OBB', 'VQA', 'VLM', 'LLM'].includes(
      parenMatch[1],
    )
  ) {
    return parenMatch[1];
  }

  const words = title
    .replace(/[:;,()[\]]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const picked = [];
  for (const w of words) {
    const low = w.toLowerCase();
    if (STOP.has(low)) continue;
    if (
      picked.length === 0 &&
      ['use', 'new', 'novel', 'improved', 'effective', 'efficient', 'accurate', 'method', 'approach'].includes(low)
    ) {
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

function polishPair(bibRel, resRel) {
  const bibPath = path.resolve(bibRel);
  const resPath = path.resolve(resRel);
  if (!fs.existsSync(bibPath)) return;

  const bib = JSON.parse(fs.readFileSync(bibPath, 'utf8'));
  const res = fs.existsSync(resPath) ? JSON.parse(fs.readFileSync(resPath, 'utf8')) : {};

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
      /^(Semantic [Ss]egmentation|Change [Dd]etection|Remote [Ss]ensing|Object [Dd]etection|Hyperspectral [Ii]mage)\s*\(\d{4}\)$/.test(
        cur,
      ) ||
      cur === 'Remote Sensing Image' ||
      /-\w{1,3}$/.test(cur) ||
      /^[A-Za-z-]+ [a-z]{1,4}$/.test(cur);

    if (!isAwkward) continue;

    let candidate = makeCleanShortTitle(p);
    if (!candidate || candidate === cur) continue;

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

  const tmpPath = bibPath + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(bib, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpPath, bibPath);
  console.log(`[polish] ${bibRel}: polished ${updated} shortTitles, synced ${relUpdated} relation endpoints.`);
}

const fileArg = process.argv.find((a) => a.startsWith('--file='));
if (fileArg) {
  const bib = fileArg.slice('--file='.length);
  const res = bib.replace('bibliography.json', 'resources.json');
  polishPair(bib, res);
} else {
  for (const [b, r] of DEFAULT_PAIRS) {
    polishPair(b, r);
  }
}
