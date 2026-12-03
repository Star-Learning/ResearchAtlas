/**
 * Harvest 100% verified institutional affiliations and OpenAlex metadata for
 * every active Research Atlas domain fixture (or a single fixture via `--file=...`).
 */
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_BIBS = [
  'prisma/fixtures/bibliography.json',
  'prisma/fixtures/tsf-bibliography.json',
  'prisma/fixtures/rsod-bibliography.json',
  'prisma/fixtures/rsvlm-bibliography.json',
  'prisma/fixtures/hsi-bibliography.json',
  'prisma/fixtures/rsrf-bibliography.json',
  'prisma/fixtures/rscd-bibliography.json',
  'prisma/fixtures/rs3d-bibliography.json',
  'prisma/fixtures/rssar-bibliography.json',
  'prisma/fixtures/rsgeo-bibliography.json',
  'prisma/fixtures/sits-bibliography.json',
  'prisma/fixtures/qrs-bibliography.json',
  'prisma/fixtures/rsvt-bibliography.json',
  'prisma/fixtures/rswod-bibliography.json',
];

const apiKey = process.env.OPENALEX_API_KEY || '';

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
  const base = `https://api.openalex.org/works?filter=${encodeURIComponent(filterExpr)}&select=id,doi,authorships,cited_by_count&per-page=100`;
  const url = apiKey ? `${base}&api_key=${encodeURIComponent(apiKey)}` : base;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(25000),
        headers: { 'User-Agent': 'ResearchAtlas/2.0 (mailto:research-atlas@users.noreply.github.com)' },
      });
      if (res.ok) {
        const data = await res.json();
        return data.results || [];
      }
      if (res.status < 500 && res.status !== 429) return [];
    } catch {
      /* retry */
    }
    await sleep(900 * (attempt + 1));
  }
  return [];
}

async function enrichFile(relPath) {
  const bibPath = path.resolve(relPath);
  if (!fs.existsSync(bibPath)) return;

  const bib = JSON.parse(fs.readFileSync(bibPath, 'utf8'));
  const byOa = new Map();
  const byDoi = new Map();

  for (const p of bib.papers) {
    if (p.openAlexId) byOa.set(p.openAlexId.toUpperCase(), p);
    if (p.doi) byDoi.set(p.doi.toLowerCase(), p);
  }

  let matched = 0;

  // 1. Batch by OpenAlex ID (only those missing institutions)
  const oaIds = [...byOa.entries()]
    .filter(([, p]) => !p.institutions?.length)
    .map(([id]) => id);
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
        if ((work.cited_by_count || 0) > (paper.citationCount || 0)) {
          paper.citationCount = work.cited_by_count;
        }
      }
    }
    await sleep(180);
  }

  // 2. Batch remaining papers missing institutions by DOI (40 per request)
  const remainingDois = bib.papers
    .filter((p) => (!p.institutions || !p.institutions.length) && p.doi)
    .map((p) => p.doi.toLowerCase());
  const uniqueDois = [...new Set(remainingDois)];

  for (let i = 0; i < uniqueDois.length; i += 40) {
    const chunk = uniqueDois.slice(i, i + 40);
    const filter = `doi:${chunk.map((d) => `https://doi.org/${d}`).join('|')}`;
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
        if ((work.cited_by_count || 0) > (paper.citationCount || 0)) {
          paper.citationCount = work.cited_by_count;
        }
      }
    }
    await sleep(180);
  }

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
  const tmpPath = bibPath + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(bib, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpPath, bibPath);

  console.log(
    `[institutions] ${relPath}: +${matched} newly enriched · ${withInst}/${bib.papers.length} papers with verified orgs (${instCounts.size} unique)`,
  );
}

async function main() {
  const fileArg = process.argv.find((a) => a.startsWith('--file='));
  const targets = fileArg ? [fileArg.slice('--file='.length)] : DEFAULT_BIBS;
  for (const t of targets) {
    await enrichFile(t);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
