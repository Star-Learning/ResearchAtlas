import rsBibliography from '@/prisma/fixtures/bibliography.json';
import rsTaxonomy from '@/prisma/fixtures/taxonomy.json';
import rsResources from '@/prisma/fixtures/resources.json';
import tsfBibliography from '@/prisma/fixtures/tsf-bibliography.json';
import tsfTaxonomy from '@/prisma/fixtures/tsf-taxonomy.json';
import tsfResources from '@/prisma/fixtures/tsf-resources.json';
import { classifyVenue, venueAcronym } from '@/lib/venues';
import {
  ATLAS_DOMAINS,
  ATLAS_UPDATE_META,
  getDomainEntry,
  resolveDomainSlug,
  type AtlasDomainSlug,
} from '@/lib/domains';
import type { AtlasData, Direction, Paper, Relation, Dataset, Benchmark, Method } from '@/lib/types';

export interface InstitutionRef {
  id: string | null;
  name: string;
  country: string | null;
  type: string | null;
}

export interface EnrichedPaper extends Paper {
  venueAcronym: string;
  venueTier: 'CCF-A & CAS Q1' | 'CCF-A' | 'CAS Q1' | 'Top Venue' | null;
  isCcfA: boolean;
  isCasQ1: boolean;
  institutions: InstitutionRef[];
}

export interface DomainCorpusSummary {
  slug: AtlasDomainSlug;
  paperCount: number;
  institutionCount: number;
  datasetCount: number;
  benchmarkCount: number;
  relationCount: number;
  lastUpdated: string;
}

export interface OpenAtlasMeta {
  domainSlug: AtlasDomainSlug;
  lastUpdated: string;
  edition: string;
  cadence: 'monthly';
  nextScheduledUpdate: string;
  sources: string[];
  institutionCount: number;
  papersWithInstitutions: number;
  domainSummaries: Record<string, DomainCorpusSummary>;
}

export interface OpenAtlasData extends Omit<AtlasData, 'papers'> {
  papers: EnrichedPaper[];
  meta: OpenAtlasMeta;
}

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

const FIXTURES: Record<AtlasDomainSlug, RawFixtureBundle> = {
  'remote-sensing-image-segmentation': {
    bibliography: rsBibliography as unknown as RawFixtureBundle['bibliography'],
    taxonomy: rsTaxonomy as RawFixtureBundle['taxonomy'],
    resources: rsResources as unknown as RawFixtureBundle['resources'],
  },
  'time-series-forecasting': {
    bibliography: tsfBibliography as unknown as RawFixtureBundle['bibliography'],
    taxonomy: tsfTaxonomy as RawFixtureBundle['taxonomy'],
    resources: tsfResources as unknown as RawFixtureBundle['resources'],
  },
};

const slugify = (v: string) =>
  v.toLowerCase().replaceAll('&', 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const cachedByDomain = new Map<AtlasDomainSlug, OpenAtlasData>();
let cachedSummaries: Record<string, DomainCorpusSummary> | null = null;

function buildBaseAtlas(domainSlug: AtlasDomainSlug): Omit<OpenAtlasData, 'meta'> & {
  meta: Omit<OpenAtlasMeta, 'domainSummaries'>;
} {
  const entry = getDomainEntry(domainSlug);
  const { bibliography, taxonomy, resources } = FIXTURES[domainSlug];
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
  const ensureMethod = (name: string) => {
    const existing = methodByName.get(name);
    if (existing) return existing;
    const id = 'met-' + slugify(name);
    methodByName.set(name, id);
    methods.push({ id, domainId, name, category: name });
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
    const methodIds = methodName ? [ensureMethod(methodName)] : [];
    const venue = typeof raw.venue === 'string' ? raw.venue : null;
    const vMeta = classifyVenue(venue);

    const paper: EnrichedPaper = {
      id,
      domainId,
      title: String(raw.title || ''),
      shortTitle,
      abstract: typeof raw.abstract === 'string' ? raw.abstract : null,
      authors: Array.isArray(raw.authors) ? (raw.authors as string[]) : [],
      publicationYear: typeof raw.publicationYear === 'number' ? raw.publicationYear : null,
      publicationDate: typeof raw.publicationDate === 'string' ? raw.publicationDate : null,
      preprintDate: typeof raw.preprintDate === 'string' ? raw.preprintDate : null,
      updatedAt: typeof raw.metadataVerifiedAt === 'string' ? raw.metadataVerifiedAt : bibliography.checkedAt,
      venue,
      venueAcronym: venueAcronym(venue),
      venueTier: vMeta?.tier ?? null,
      isCcfA: Boolean(vMeta?.isCcfA),
      isCasQ1: Boolean(vMeta?.isCasQ1),
      institutions: Array.isArray(raw.institutions)
        ? (raw.institutions as InstitutionRef[]).filter((x) => x && typeof x.name === 'string')
        : [],
      doi: typeof raw.doi === 'string' ? raw.doi : null,
      url: typeof raw.url === 'string' ? raw.url : null,
      pdfUrl: typeof raw.pdfUrl === 'string' ? raw.pdfUrl : null,
      codeUrl: typeof raw.codeUrl === 'string' ? raw.codeUrl : null,
      arxivId: typeof raw.arxivId === 'string' ? raw.arxivId : null,
      openAlexId: typeof raw.openAlexId === 'string' ? raw.openAlexId : null,
      semanticScholarId: null,
      keywords: Array.isArray(raw.keywords) ? (raw.keywords as string[]) : [],
      paperType: typeof raw.paperType === 'string' ? raw.paperType : null,
      citationCount: typeof raw.citationCount === 'number' ? raw.citationCount : null,
      metadataSource: typeof raw.metadataSource === 'string' ? raw.metadataSource : undefined,
      metadataVerifiedAt: typeof raw.metadataVerifiedAt === 'string' ? raw.metadataVerifiedAt : bibliography.checkedAt,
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
      }
    }
    // Auto-link papers whose title or abstract mentions the primary dataset token
    const baseToken = name.split('(')[0].trim();
    if (baseToken.length >= 3 && !/^(weather|traffic)$/i.test(baseToken)) {
      const escaped = baseToken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const dsRegex = new RegExp(`\\b${escaped}\\b`, baseToken.length <= 4 ? '' : 'i');
      for (const p of papers) {
        if (paperIds.includes(p.id)) continue;
        const text = p.title + ' ' + (p.abstract || '');
        if (dsRegex.test(text)) {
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
      numberOfImages: typeof raw.numberOfImages === 'number' ? raw.numberOfImages : null,
      classes: Array.isArray(raw.classes) ? (raw.classes as string[]) : [],
      annotationType: typeof raw.annotationType === 'string' ? raw.annotationType : null,
      geographicCoverage: typeof raw.geographicCoverage === 'string' ? raw.geographicCoverage : null,
      url: typeof raw.officialSource === 'string' ? raw.officialSource : null,
      officialSource: typeof raw.officialSource === 'string' ? raw.officialSource : null,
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
    const datasetIds = dsNames.map((n) => datasetByName.get(n)?.id).filter((x): x is string => Boolean(x));
    const pNames = Array.isArray(raw.papers) ? (raw.papers as string[]) : [];
    const paperIds = new Set<string>(
      pNames.map((n) => paperByShort.get(n)?.id).filter((x): x is string => Boolean(x)),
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
      evaluationProtocol: typeof raw.evaluationProtocol === 'string' ? raw.evaluationProtocol : null,
      metrics: Array.isArray(raw.metrics) ? (raw.metrics as string[]) : [],
      officialUrl: typeof raw.officialUrl === 'string' ? raw.officialUrl : null,
      datasetIds,
      paperIds: [...paperIds],
    };
  });

  const rawEdges = [...resources.relations, ...bibliography.relations];
  const relSeen = new Set<string>();
  const relations: Relation[] = [];
  rawEdges.forEach((raw, idx) => {
    const src = paperByShort.get(String(raw.source));
    const tgt = paperByShort.get(String(raw.target));
    if (!src || !tgt || src.id === tgt.id) return;
    const type = String(raw.relationType || 'CITES');
    const key = `${src.id}|${tgt.id}|${type}`;
    if (relSeen.has(key)) return;
    relSeen.add(key);
    relations.push({
      id: 'rel-' + idx,
      sourcePaperId: src.id,
      targetPaperId: tgt.id,
      relationType: type,
      evidence: type === 'CITES' ? null : typeof raw.evidence === 'string' ? raw.evidence : null,
      evidenceSource:
        type === 'CITES' ? null : typeof raw.evidenceSource === 'string' ? raw.evidenceSource : null,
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

export function getDomainSummaries(): Record<string, DomainCorpusSummary> {
  if (cachedSummaries) return cachedSummaries;
  const summaries: Record<string, DomainCorpusSummary> = {};
  for (const d of ATLAS_DOMAINS) {
    if (d.status !== 'active') continue;
    const built = cachedByDomain.get(d.slug) || buildBaseAtlas(d.slug);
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
  cachedSummaries = summaries;
  return summaries;
}

export function getOpenAtlas(domainSlug?: string | null): OpenAtlasData {
  const slug = resolveDomainSlug(domainSlug);
  const existing = cachedByDomain.get(slug);
  if (existing) return existing;

  const base = buildBaseAtlas(slug);
  const full: OpenAtlasData = {
    ...base,
    meta: {
      ...base.meta,
      domainSummaries: getDomainSummaries(),
    },
  };
  cachedByDomain.set(slug, full);
  return full;
}
