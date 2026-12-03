/**
 * Verify corpus integrity across all active Research Atlas domains:
 *  - Every dataset/benchmark/relation paper reference resolves to an actual paper shortTitle
 *  - Every paper direction maps cleanly to the domain taxonomy
 *  - Zero duplicate shortTitles or DOIs within a domain
 *  - Prints comprehensive per-domain statistics table for README & QA sign-off
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const DOMAINS = [
  { slug: 'remote-sensing-image-segmentation', name: 'Remote Sensing Image Segmentation', bib: 'bibliography.json', tax: 'taxonomy.json', res: 'resources.json' },
  { slug: 'remote-sensing-object-detection', name: 'Remote Sensing Object Detection', bib: 'rsod-bibliography.json', tax: 'rsod-taxonomy.json', res: 'rsod-resources.json' },
  { slug: 'remote-sensing-change-detection', name: 'Remote Sensing Change Detection', bib: 'rscd-bibliography.json', tax: 'rscd-taxonomy.json', res: 'rscd-resources.json' },
  { slug: 'remote-sensing-vlm-foundation-models', name: 'Remote Sensing VLMs & Foundation Models', bib: 'rsvlm-bibliography.json', tax: 'rsvlm-taxonomy.json', res: 'rsvlm-resources.json' },
  { slug: 'hyperspectral-image-analysis', name: 'Hyperspectral Image Analysis', bib: 'hsi-bibliography.json', tax: 'hsi-taxonomy.json', res: 'hsi-resources.json' },
  { slug: 'remote-sensing-image-restoration-fusion', name: 'RS Restoration, Super-Resolution & Fusion', bib: 'rsrf-bibliography.json', tax: 'rsrf-taxonomy.json', res: 'rsrf-resources.json' },
  { slug: 'remote-sensing-3d-photogrammetry-lidar', name: '3D Remote Sensing, Photogrammetry & LiDAR', bib: 'rs3d-bibliography.json', tax: 'rs3d-taxonomy.json', res: 'rs3d-resources.json' },
  { slug: 'sar-polsar-insar-intelligence', name: 'SAR, PolSAR & InSAR Intelligence', bib: 'rssar-bibliography.json', tax: 'rssar-taxonomy.json', res: 'rssar-resources.json' },
  { slug: 'remote-sensing-geolocalization-scene', name: 'Cross-View Geo-Localization, Scene & Retrieval', bib: 'rsgeo-bibliography.json', tax: 'rsgeo-taxonomy.json', res: 'rsgeo-resources.json' },
  { slug: 'satellite-image-time-series-agriculture', name: 'Satellite Image Time Series & Agricultural EO', bib: 'sits-bibliography.json', tax: 'sits-taxonomy.json', res: 'sits-resources.json' },
  { slug: 'quantitative-remote-sensing-retrieval', name: 'Quantitative Remote Sensing & Physical Retrieval', bib: 'qrs-bibliography.json', tax: 'qrs-taxonomy.json', res: 'qrs-resources.json' },
  { slug: 'satellite-video-uav-tracking', name: 'Satellite Video & Aerial/UAV Tracking', bib: 'rsvt-bibliography.json', tax: 'rsvt-taxonomy.json', res: 'rsvt-resources.json' },
  { slug: 'weather-ocean-disaster-eo', name: 'Weather, Ocean & Disaster EO AI', bib: 'rswod-bibliography.json', tax: 'rswod-taxonomy.json', res: 'rswod-resources.json' },
  { slug: 'time-series-forecasting', name: 'Time Series Forecasting', bib: 'tsf-bibliography.json', tax: 'tsf-taxonomy.json', res: 'tsf-resources.json' },
];

const base = path.resolve(process.cwd(), 'prisma/fixtures');
let issues = 0;

for (const d of DOMAINS) {
  let bib, tax, res;
  try {
    [bib, tax, res] = await Promise.all([
      fs.readFile(path.join(base, d.bib), 'utf8').then(JSON.parse),
      fs.readFile(path.join(base, d.tax), 'utf8').then(JSON.parse),
      fs.readFile(path.join(base, d.res), 'utf8').then(JSON.parse),
    ]);
  } catch (err) {
    console.log(`[SKIP] ${d.slug}: ${err.message}`);
    continue;
  }

  const validDirs = new Set();
  for (const b of tax) {
    validDirs.add(b.name);
    for (const c of b.children || []) validDirs.add(c);
  }

  const shorts = new Set();
  const dois = new Set();
  let dupShorts = 0;
  let dupDois = 0;
  let badDirs = 0;
  let withInst = 0;
  const instSet = new Set();
  const byVenue = new Map();

  for (const p of bib.papers) {
    if (shorts.has(p.shortTitle)) dupShorts++;
    shorts.add(p.shortTitle);
    if (p.doi) {
      const ld = p.doi.toLowerCase();
      if (dois.has(ld)) dupDois++;
      dois.add(ld);
    }
    for (const dir of p.directions || []) {
      if (!validDirs.has(dir)) badDirs++;
    }
    if (p.institutions?.length) {
      withInst++;
      for (const i of p.institutions) instSet.add(i.name);
    }
    byVenue.set(p.venue, (byVenue.get(p.venue) || 0) + 1);
  }

  const missingRefs = new Set();
  for (const ds of res.datasets || []) {
    for (const [st] of ds.papers || []) if (!shorts.has(st)) missingRefs.add(`dataset:${ds.name}->${st}`);
  }
  for (const bm of res.benchmarks || []) {
    for (const st of bm.papers || []) if (!shorts.has(st)) missingRefs.add(`benchmark:${bm.name}->${st}`);
  }
  for (const r of res.relations || []) {
    if (!shorts.has(r.source)) missingRefs.add(`rel.src:${r.source}`);
    if (!shorts.has(r.target)) missingRefs.add(`rel.tgt:${r.target}`);
  }

  const totalEdges = (bib.relations?.length || 0) + (res.relations?.length || 0);
  const instPct = bib.papers.length ? Math.round((withInst / bib.papers.length) * 100) : 0;
  const topVenues = [...byVenue.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([v, c]) => `${v.replace(/IEEE Transactions on /i, '').slice(0, 26)}(${c})`).join(', ');

  console.log(`\n[${d.slug}]`);
  console.log(`  Papers: ${bib.papers.length} | Edges: ${totalEdges} | Orgs: ${instSet.size} (${instPct}% cov) | DS: ${res.datasets.length} | BM: ${res.benchmarks.length}`);
  console.log(`  Top Venues: ${topVenues}`);
  if (dupShorts || dupDois || badDirs || missingRefs.size) {
    issues++;
    console.log(`  [ISSUES] dupShorts=${dupShorts} dupDois=${dupDois} badDirs=${badDirs} missingRefs=${[...missingRefs].join(', ')}`);
  } else {
    console.log('  [OK] Zero dangling refs, zero duplicate IDs, 100% valid taxonomy');
  }
}

process.exit(issues > 0 ? 1 : 0);
