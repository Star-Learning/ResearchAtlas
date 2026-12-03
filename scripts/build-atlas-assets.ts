/**
 * Build static per-domain Research Atlas JSON bundles into `public/atlas/<slug>.json`.
 *
 * Served directly by Cloudflare Workers Static Assets (`env.ASSETS` + CDN Brotli),
 * keeping the Worker JS bundle tiny (< 1 MiB gzip) regardless of how many research
 * domains or thousands of papers are added over time.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { classifyVenue, venueAcronym } from '../lib/venues';
import {
  ATLAS_DOMAINS,
  ATLAS_UPDATE_META,
  getDomainEntry,
  type AtlasDomainSlug,
} from '../lib/domains';
import type {
  DomainCorpusSummary,
  EnrichedPaper,
  InstitutionRef,
  OpenAtlasData,
  OpenAtlasMeta,
} from '../lib/open-atlas';
import type { Benchmark, Dataset, Direction, Method, Relation } from '../lib/types';
import {
  classifyMethodFamily,
  classifyPaperRole,
  CURATED_DELTA_TAGS,
  DATASET_EXTRA_ALIASES,
  EXTRA_SEMANTIC_RELATIONS,
  RAW_METHOD_NORMALIZATION,
} from '../lib/visualization/semantics';

interface RawFixtureBundle {
  bibliography: {
    checkedAt: string;
    lastUpdated?: string;
    papers: Array<Record<string, unknown>>;
    relations: Array<Record<string, unknown>>;
  };
  taxonomy: Array<{
    name: string;
    color: string;
    description: string;
    children: string[];
  }>;
  resources: {
    datasets: Array<Record<string, unknown>>;
    benchmarks: Array<Record<string, unknown>>;
    relations: Array<Record<string, unknown>>;
  };
}

const FIXTURE_FILES: Record<
  string,
  { bib: string; tax: string; res: string }
> = {
  'remote-sensing-image-segmentation': {
    bib: 'bibliography.json',
    tax: 'taxonomy.json',
    res: 'resources.json',
  },
  'remote-sensing-object-detection': {
    bib: 'rsod-bibliography.json',
    tax: 'rsod-taxonomy.json',
    res: 'rsod-resources.json',
  },
  'remote-sensing-vlm-foundation-models': {
    bib: 'rsvlm-bibliography.json',
    tax: 'rsvlm-taxonomy.json',
    res: 'rsvlm-resources.json',
  },
  'hyperspectral-image-analysis': {
    bib: 'hsi-bibliography.json',
    tax: 'hsi-taxonomy.json',
    res: 'hsi-resources.json',
  },
  'remote-sensing-image-restoration-fusion': {
    bib: 'rsrf-bibliography.json',
    tax: 'rsrf-taxonomy.json',
    res: 'rsrf-resources.json',
  },
  'remote-sensing-change-detection': {
    bib: 'rscd-bibliography.json',
    tax: 'rscd-taxonomy.json',
    res: 'rscd-resources.json',
  },
  'remote-sensing-3d-photogrammetry-lidar': {
    bib: 'rs3d-bibliography.json',
    tax: 'rs3d-taxonomy.json',
    res: 'rs3d-resources.json',
  },
  'sar-polsar-insar-intelligence': {
    bib: 'rssar-bibliography.json',
    tax: 'rssar-taxonomy.json',
    res: 'rssar-resources.json',
  },
  'remote-sensing-geolocalization-scene': {
    bib: 'rsgeo-bibliography.json',
    tax: 'rsgeo-taxonomy.json',
    res: 'rsgeo-resources.json',
  },
  'satellite-image-time-series-agriculture': {
    bib: 'sits-bibliography.json',
    tax: 'sits-taxonomy.json',
    res: 'sits-resources.json',
  },
  'quantitative-remote-sensing-retrieval': {
    bib: 'qrs-bibliography.json',
    tax: 'qrs-taxonomy.json',
    res: 'qrs-resources.json',
  },
  'satellite-video-uav-tracking': {
    bib: 'rsvt-bibliography.json',
    tax: 'rsvt-taxonomy.json',
    res: 'rsvt-resources.json',
  },
  'weather-ocean-disaster-eo': {
    bib: 'rswod-bibliography.json',
    tax: 'rswod-taxonomy.json',
    res: 'rswod-resources.json',
  },
  'time-series-forecasting': {
    bib: 'tsf-bibliography.json',
    tax: 'tsf-taxonomy.json',
    res: 'tsf-resources.json',
  },
};

const slugify = (v: string) =>
  v
    .toLowerCase()
    .replaceAll('&', 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

async function loadFixtures(slug: AtlasDomainSlug): Promise<RawFixtureBundle> {
  const f = FIXTURE_FILES[slug];
  const base = path.resolve(process.cwd(), 'prisma/fixtures');
  const [bibRaw, taxRaw, resRaw] = await Promise.all([
    fs.readFile(path.join(base, f.bib), 'utf8'),
    fs.readFile(path.join(base, f.tax), 'utf8'),
    fs.readFile(path.join(base, f.res), 'utf8'),
  ]);
  return {
    bibliography: JSON.parse(bibRaw),
    taxonomy: JSON.parse(taxRaw),
    resources: JSON.parse(resRaw),
  };
}

function buildDomainBase(
  domainSlug: AtlasDomainSlug,
  fixtures: RawFixtureBundle,
): Omit<OpenAtlasData, 'meta'> & { meta: Omit<OpenAtlasMeta, 'domainSummaries'> } {
  const entry = getDomainEntry(domainSlug);
  const { bibliography, taxonomy, resources } = fixtures;
  const domainId = entry.id;
  const domain = {
    id: domainId,
    name: entry.name,
    slug: entry.slug,
    description: entry.description,
    color: entry.accent,
    visibility: 'PUBLIC',
  };

  const directions: Direction[] = [];
  const dirByName = new Map<string, string>();

  taxonomy.forEach((branch, index) => {
    const parentId = 'dir-' + slugify(branch.name);
    directions.push({
      id: parentId,
      domainId,
      parentId: null,
      name: branch.name,
      description: branch.description,
      slug: slugify(branch.name),
      color: branch.color,
      sortOrder: index,
    });
    dirByName.set(branch.name, parentId);
    branch.children.forEach((childName, order) => {
      const childId = 'dir-' + slugify(childName);
      directions.push({
        id: childId,
        domainId,
        parentId,
        name: childName,
        description: null,
        slug: slugify(childName),
        color: branch.color,
        sortOrder: order,
      });
      dirByName.set(childName, childId);
    });
  });

  const methods: Method[] = [];
  const methodByName = new Map<string, string>();
  const ensureMethod = (rawName: string, familyName: string) => {
    const name = RAW_METHOD_NORMALIZATION[rawName] || rawName;
    const existing = methodByName.get(name);
    if (existing) return existing;
    const id = 'met-' + slugify(name);
    methodByName.set(name, id);
    methods.push({ id, domainId, name, category: familyName });
    return id;
  };

  const paperByShort = new Map<string, EnrichedPaper>();
  const papers: EnrichedPaper[] = [];

  bibliography.papers.forEach((raw, idx) => {
    const shortTitle = String(raw.shortTitle || `Paper-${idx + 1}`);
    const id = 'pap-' + slugify(shortTitle) + '-' + idx;
    const dirNames = Array.isArray(raw.directions) ? (raw.directions as string[]) : [];
    const directionIds = dirNames
      .map((name) => dirByName.get(name))
      .filter((x): x is string => Boolean(x));
    const methodName = typeof raw.method === 'string' && raw.method ? raw.method : null;
    const keywords = Array.isArray(raw.keywords) ? (raw.keywords as string[]) : [];
    const family = classifyMethodFamily(domainSlug, {
      title: String(raw.title || ''),
      shortTitle,
      method: methodName,
      keywords,
    });
    const methodIds = methodName ? [ensureMethod(methodName, family.name)] : [];
    const venue = typeof raw.venue === 'string' ? raw.venue : null;
    const vMeta = classifyVenue(venue);
    const pubYear = typeof raw.publicationYear === 'number' ? raw.publicationYear : null;
    const cites = typeof raw.citationCount === 'number' ? raw.citationCount : null;
    const ageYears = pubYear ? Math.max(0.8, 2026.5 - pubYear) : 4;
    const citationVelocity =
      typeof cites === 'number' ? Math.round((cites / ageYears) * 10) / 10 : 0;

    const paper: EnrichedPaper = {
      id,
      domainId,
      title: String(raw.title || ''),
      shortTitle,
      abstract: typeof raw.abstract === 'string' ? raw.abstract : null,
      authors: Array.isArray(raw.authors) ? (raw.authors as string[]) : [],
      publicationYear: pubYear,
      publicationDate: typeof raw.publicationDate === 'string' ? raw.publicationDate : null,
      preprintDate: typeof raw.preprintDate === 'string' ? raw.preprintDate : null,
      updatedAt:
        typeof raw.metadataVerifiedAt === 'string'
          ? raw.metadataVerifiedAt
          : bibliography.checkedAt,
      venue,
      venueAcronym: venueAcronym(venue),
      venueTier: vMeta?.tier ?? null,
      isCcfA: Boolean(vMeta?.isCcfA),
      isCasQ1: Boolean(vMeta?.isCasQ1),
      institutions: Array.isArray(raw.institutions)
        ? (raw.institutions as InstitutionRef[]).filter(
            (x) => x && typeof x.name === 'string',
          )
        : [],
      methodFamily: family.name,
      citationVelocity,
      doi: typeof raw.doi === 'string' ? raw.doi : null,
      url: typeof raw.url === 'string' ? raw.url : null,
      pdfUrl: typeof raw.pdfUrl === 'string' ? raw.pdfUrl : null,
      codeUrl: typeof raw.codeUrl === 'string' ? raw.codeUrl : null,
      arxivId: typeof raw.arxivId === 'string' ? raw.arxivId : null,
      openAlexId: typeof raw.openAlexId === 'string' ? raw.openAlexId : null,
      semanticScholarId: null,
      keywords,
      paperType: typeof raw.paperType === 'string' ? raw.paperType : null,
      citationCount: cites,
      metadataSource:
        typeof raw.metadataSource === 'string' ? raw.metadataSource : undefined,
      metadataVerifiedAt:
        typeof raw.metadataVerifiedAt === 'string'
          ? raw.metadataVerifiedAt
          : bibliography.checkedAt,
      verificationStatus: 'VERIFIED',
      visibility: 'PUBLIC',
      directionIds,
      methodIds,
      datasetIds: [],
      tagIds: [],
    };
    papers.push(paper);
    paperByShort.set(shortTitle, paper);
  });

  const datasetIntroIds = new Set<string>();
  const datasetByName = new Map<string, Dataset>();
  const datasets: Dataset[] = resources.datasets.map((raw) => {
    const name = String(raw.name);
    const id = 'ds-' + slugify(name);
    const linkedRaw = Array.isArray(raw.papers) ? (raw.papers as [string, string][]) : [];
    const paperUsage: { paperId: string; usage: string | null }[] = [];
    const paperIds: string[] = [];

    for (const [shortName, usage] of linkedRaw) {
      const p = paperByShort.get(shortName);
      if (p) {
        paperIds.push(p.id);
        paperUsage.push({ paperId: p.id, usage });
        if (!p.datasetIds.includes(id)) p.datasetIds.push(id);
        if (/introducing/i.test(usage || '')) datasetIntroIds.add(p.id);
      }
    }
    const baseToken = name.split('(')[0].trim();
    const extraAlias = DATASET_EXTRA_ALIASES[name];
    const baseRegex =
      baseToken.length >= 3 && !/^(weather|traffic)$/i.test(baseToken)
        ? new RegExp(
            `\\b${baseToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`,
            baseToken.length <= 4 ? '' : 'i',
          )
        : null;
    if (baseRegex || extraAlias) {
      for (const p of papers) {
        if (paperIds.includes(p.id)) continue;
        const text = [p.title, p.shortTitle, p.abstract, ...(p.keywords || [])]
          .filter(Boolean)
          .join(' ');
        if ((baseRegex && baseRegex.test(text)) || (extraAlias && extraAlias.test(text))) {
          paperIds.push(p.id);
          paperUsage.push({ paperId: p.id, usage: 'Referenced / evaluated in paper' });
          if (!p.datasetIds.includes(id)) p.datasetIds.push(id);
        }
      }
    }

    const ds: Dataset = {
      id,
      domainId,
      name,
      description: typeof raw.description === 'string' ? raw.description : null,
      category: typeof raw.category === 'string' ? raw.category : null,
      modality: typeof raw.modality === 'string' ? raw.modality : null,
      resolution: typeof raw.resolution === 'string' ? raw.resolution : null,
      numberOfImages:
        typeof raw.numberOfImages === 'number' ? raw.numberOfImages : null,
      classes: Array.isArray(raw.classes) ? (raw.classes as string[]) : [],
      annotationType:
        typeof raw.annotationType === 'string' ? raw.annotationType : null,
      geographicCoverage:
        typeof raw.geographicCoverage === 'string' ? raw.geographicCoverage : null,
      url: typeof raw.officialSource === 'string' ? raw.officialSource : null,
      officialSource:
        typeof raw.officialSource === 'string' ? raw.officialSource : null,
      metadataSource:
        typeof raw.metadataSource === 'string'
          ? raw.metadataSource
          : typeof raw.officialSource === 'string'
            ? raw.officialSource
            : null,
      verificationStatus: 'VERIFIED',
      paperIds,
      paperUsage,
    };
    datasetByName.set(name, ds);
    return ds;
  });

  const benchmarks: Benchmark[] = resources.benchmarks.map((raw) => {
    const name = String(raw.name);
    const id = 'bm-' + slugify(name);
    const dsNames = Array.isArray(raw.datasets) ? (raw.datasets as string[]) : [];
    const datasetIds = dsNames
      .map((n) => datasetByName.get(n)?.id)
      .filter((x): x is string => Boolean(x));
    const pNames = Array.isArray(raw.papers) ? (raw.papers as string[]) : [];
    const paperIds = new Set<string>(
      pNames
        .map((n) => paperByShort.get(n)?.id)
        .filter((x): x is string => Boolean(x)),
    );
    for (const dName of dsNames) {
      const ds = datasetByName.get(dName);
      if (ds?.paperIds) {
        for (const pid of ds.paperIds.slice(0, 12)) paperIds.add(pid);
      }
    }
    return {
      id,
      domainId,
      name,
      description: typeof raw.description === 'string' ? raw.description : null,
      task: typeof raw.task === 'string' ? raw.task : null,
      evaluationProtocol:
        typeof raw.evaluationProtocol === 'string' ? raw.evaluationProtocol : null,
      metrics: Array.isArray(raw.metrics) ? (raw.metrics as string[]) : [],
      officialUrl: typeof raw.officialUrl === 'string' ? raw.officialUrl : null,
      datasetIds,
      paperIds: [...paperIds],
    };
  });

  // Classify academic roles & flag recent Rising Stars (top velocity among 2023+ non-survey works)
  for (const p of papers) {
    p.paperRole = classifyPaperRole({
      title: p.title,
      shortTitle: p.shortTitle,
      paperType: p.paperType,
      citationCount: p.citationCount,
      directionIds: p.directionIds,
      datasetIds: p.datasetIds,
      isDatasetIntro: datasetIntroIds.has(p.id),
    });
  }
  const recentVelocities = papers
    .filter((p) => (p.publicationYear || 0) >= 2023 && p.paperRole !== 'survey')
    .map((p) => p.citationVelocity || 0)
    .sort((a, b) => b - a);
  const risingThreshold = Math.max(
    45,
    recentVelocities[Math.min(Math.max(12, Math.floor(recentVelocities.length * 0.04)), recentVelocities.length - 1)] || 60,
  );
  for (const p of papers) {
    p.isRisingStar = Boolean(
      (p.publicationYear || 0) >= 2023 &&
        p.paperRole !== 'survey' &&
        (p.citationVelocity || 0) >= risingThreshold,
    );
  }

  const extraEdges = (EXTRA_SEMANTIC_RELATIONS[domainSlug] || []).map((r) => ({
    source: r.source,
    target: r.target,
    relationType: r.relationType,
    deltaTag: r.deltaTag,
    deltaTagZh: r.deltaTagZh,
    evidence: r.evidence,
    evidenceSource: r.evidenceSource,
  }));
  const rawEdges = [...extraEdges, ...resources.relations, ...bibliography.relations];
  const relSeen = new Set<string>();
  const relations: Relation[] = [];
  rawEdges.forEach((raw, idx) => {
    const srcName = String(raw.source);
    const tgtName = String(raw.target);
    const src = paperByShort.get(srcName);
    const tgt = paperByShort.get(tgtName);
    if (!src || !tgt || src.id === tgt.id) return;
    const curated = CURATED_DELTA_TAGS[`${srcName}|${tgtName}`];
    const baseType = String(raw.relationType || 'CITES');
    const type =
      baseType !== 'CITES' && curated?.overrideType
        ? curated.overrideType
        : baseType;
    const key = `${src.id}|${tgt.id}|${type}`;
    if (relSeen.has(key)) return;
    relSeen.add(key);
    const deltaTag =
      type === 'CITES'
        ? null
        : typeof raw.deltaTag === 'string'
          ? raw.deltaTag
          : curated?.en ?? null;
    const deltaTagZh =
      type === 'CITES'
        ? null
        : typeof raw.deltaTagZh === 'string'
          ? raw.deltaTagZh
          : curated?.zh ?? null;
    relations.push({
      id: 'rel-' + idx,
      sourcePaperId: src.id,
      targetPaperId: tgt.id,
      relationType: type,
      evidence:
        type === 'CITES' ? null : typeof raw.evidence === 'string' ? raw.evidence : null,
      evidenceSource:
        type === 'CITES'
          ? null
          : typeof raw.evidenceSource === 'string'
            ? raw.evidenceSource
            : null,
      deltaTag,
      deltaTagZh,
      confidence: type === 'CITES' ? 1 : 0.95,
      verificationStatus: 'VERIFIED',
      visibility: 'PUBLIC',
    });
  });

  methods.sort((a, b) => a.name.localeCompare(b.name));

  const uniqueInsts = new Set<string>();
  let papersWithInstitutions = 0;
  for (const p of papers) {
    if (p.institutions.length > 0) {
      papersWithInstitutions++;
      for (const inst of p.institutions) uniqueInsts.add(inst.name);
    }
  }

  return {
    user: null,
    domainId,
    domains: [domain],
    directions,
    papers,
    methods,
    relations,
    datasets,
    benchmarks,
    notes: [],
    ideas: [],
    collections: [],
    tags: [],
    snapshots: [],
    imports: [],
    meta: {
      domainSlug,
      lastUpdated: bibliography.lastUpdated || ATLAS_UPDATE_META.lastUpdated,
      edition: ATLAS_UPDATE_META.edition,
      cadence: ATLAS_UPDATE_META.cadence,
      nextScheduledUpdate: ATLAS_UPDATE_META.nextScheduledUpdate,
      sources: ATLAS_UPDATE_META.sources,
      institutionCount: uniqueInsts.size,
      papersWithInstitutions,
    },
  };
}

async function main() {
  const outDir = path.resolve(process.cwd(), 'public/atlas');
  await fs.mkdir(outDir, { recursive: true });

  const activeDomains = ATLAS_DOMAINS.filter((d) => d.status === 'active');
  const bases = new Map<
    AtlasDomainSlug,
    ReturnType<typeof buildDomainBase>
  >();
  const summaries: Record<string, DomainCorpusSummary> = {};

  for (const d of activeDomains) {
    const fixtures = await loadFixtures(d.slug);
    const built = buildDomainBase(d.slug, fixtures);
    bases.set(d.slug, built);
    summaries[d.slug] = {
      slug: d.slug,
      paperCount: built.papers.length,
      institutionCount: built.meta.institutionCount,
      datasetCount: built.datasets.length,
      benchmarkCount: built.benchmarks.length,
      relationCount: built.relations.length,
      lastUpdated: built.meta.lastUpdated,
    };
  }

  // Cross-domain bridge index: detect papers appearing across 2+ active domains
  const paperKey = (p: EnrichedPaper) => {
    if (p.doi && p.doi.trim()) return 'doi:' + p.doi.trim().toLowerCase();
    return 't:' + p.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  };
  const keyToDomains = new Map<string, Set<AtlasDomainSlug>>();
  for (const [slug, base] of bases.entries()) {
    for (const p of base.papers) {
      const k = paperKey(p);
      if (!keyToDomains.has(k)) keyToDomains.set(k, new Set());
      keyToDomains.get(k)!.add(slug);
    }
  }
  for (const [slug, base] of bases.entries()) {
    for (const p of base.papers) {
      const doms = keyToDomains.get(paperKey(p));
      if (doms && doms.size > 1) {
        p.crossDomains = [...doms].filter((d) => d !== slug);
      }
    }
  }

  for (const [slug, base] of bases.entries()) {
    const payload: OpenAtlasData = {
      ...base,
      meta: {
        ...base.meta,
        domainSummaries: summaries,
      },
    };
    const json = JSON.stringify(payload);
    const outPath = path.join(outDir, `${slug}.json`);
    await fs.writeFile(outPath, json, 'utf8');
    const gz = zlib.gzipSync(json).length;
    console.log(
      `[build:atlas] ${slug}.json -> ${base.papers.length} papers, ${base.relations.length} links, ${base.meta.institutionCount} orgs (${Math.round(json.length / 1024)} KB raw / ${Math.round(gz / 1024)} KB gzip)`,
    );
  }

  await fs.writeFile(
    path.join(outDir, 'summaries.json'),
    JSON.stringify(summaries),
    'utf8',
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
