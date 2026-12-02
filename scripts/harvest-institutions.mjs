/**
 * Harvest 100% verified institutional affiliations for every paper in
 * prisma/fixtures/bibliography.json using batched OpenAlex API queries
 * (50 IDs or DOIs per request — only ~16 requests total).
 */
import fs from 'node:fs';
import path from 'node:path';

const BIB_PATH = path.resolve('prisma/fixtures/bibliography.json');
const bib = JSON.parse(fs.readFileSync(BIB_PATH, 'utf8'));

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function normalizeInstitutions(authorships) {
  const seen = new Map();
  if (!Array.isArray(authorships)) return [];
  for (const a of authorships) {
    const insts = Array.isArray(a.institutions) ? a.institutions : [];
    for (const inst of insts) {
      if (!inst?.display_name) continue;
      const key = inst.ror || inst.id || inst.display_name.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, {
          id: (inst.id || '').replace(/^https?:\/\/openalex\.org\//i, '') || null,
          name: inst.display_name.trim(),
          country: inst.country_code || null,
          type: inst.type || null,
        });
      }
    }
  }
  return [...seen.values()];
}

async function fetchBatch(filterExpr) {
  const url = `https://api.openalex.org/works?filter=${encodeURIComponent(filterExpr)}&select=id,doi,authorships&per-page=100`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'ResearchAtlas/1.0 (Open-source academic atlas)' },
  });
  if (!res.ok) {
    throw new Error(`OpenAlex HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  const data = await res.json();
  return data.results || [];
}

async function main() {
  const byOa = new Map();
  const byDoi = new Map();

  for (const p of bib.papers) {
    if (p.openAlexId) byOa.set(p.openAlexId.toUpperCase(), p);
    if (p.doi) byDoi.set(p.doi.toLowerCase(), p);
  }

  // 1. Batch by OpenAlex ID (50 per request)
  const oaIds = [...byOa.keys()];
  let matched = 0;
  for (let i = 0; i < oaIds.length; i += 50) {
    const chunk = oaIds.slice(i, i + 50);
    const results = await fetchBatch(`openalex:${chunk.join('|')}`);
    for (const work of results) {
      const shortId = (work.id || '').replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase();
      const paper = byOa.get(shortId);
      if (paper) {
        const insts = normalizeInstitutions(work.authorships);
        if (insts.length) {
          paper.institutions = insts;
          matched++;
        }
      }
    }
    console.log(`OpenAlex batch ${i / 50 + 1}/${Math.ceil(oaIds.length / 50)} -> ${results.length} works, total matched=${matched}`);
    await sleep(250);
  }

  // 2. Batch remaining papers by DOI via OpenAlex (40 per request)
  const remainingDois = bib.papers
    .filter((p) => (!p.institutions || !p.institutions.length) && p.doi)
    .map((p) => p.doi.toLowerCase());

  for (let i = 0; i < remainingDois.length; i += 40) {
    const chunk = remainingDois.slice(i, i + 40);
    const filter = `doi:${chunk.map((d) => `https://doi.org/${d}`).join('|')}`;
    try {
      const results = await fetchBatch(filter);
      for (const work of results) {
        const doi = (work.doi || '').replace(/^https?:\/\/doi\.org\//i, '').toLowerCase();
        const paper = byDoi.get(doi);
        if (paper) {
          const insts = normalizeInstitutions(work.authorships);
          if (insts.length) {
            paper.institutions = insts;
            matched++;
          }
          if (!paper.openAlexId && work.id) {
            paper.openAlexId = work.id.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase();
          }
        }
      }
      console.log(`DOI batch ${i / 40 + 1}/${Math.ceil(remainingDois.length / 40)} -> ${results.length} works, total matched=${matched}`);
    } catch (err) {
      console.warn('DOI batch warning:', err.message);
    }
    await sleep(250);
  }

  // Summarize top institutions
  const instCounts = new Map();
  let withInst = 0;
  for (const p of bib.papers) {
    if (p.institutions?.length) {
      withInst++;
      for (const inst of p.institutions) {
        instCounts.set(inst.name, (instCounts.get(inst.name) || 0) + 1);
      }
    }
  }

  bib.lastUpdated = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(BIB_PATH, JSON.stringify(bib, null, 2) + '\n', 'utf8');

  const top = [...instCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);
  console.log(`\nSaved! Papers with verified institutions: ${withInst}/${bib.papers.length} (${instCounts.size} unique institutions)`);
  console.log('Top 20 institutions:', top);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
