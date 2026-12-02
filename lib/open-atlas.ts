import bibliography from '@/prisma/fixtures/bibliography.json';
import taxonomy from '@/prisma/fixtures/taxonomy.json';
import resources from '@/prisma/fixtures/resources.json';
import { classifyVenue, venueAcronym } from '@/lib/venues';
import { ATLAS_UPDATE_META } from '@/lib/domains';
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

export interface OpenAtlasMeta {
  lastUpdated: string;
  edition: string;
  cadence: 'monthly';
  nextScheduledUpdate: string;
  sources: string[];
  institutionCount: number;
  papersWithInstitutions: number;
}

export interface OpenAtlasData extends Omit<AtlasData, 'papers'> {
  papers: EnrichedPaper[];
  meta: OpenAtlasMeta;
}

const slugify = (v: string) =>
  v.toLowerCase().replaceAll('&', 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let cached: OpenAtlasData | null = null;

export function getOpenAtlas(): OpenAtlasData {
  if (cached) return cached;

  const domainId = 'dom-rs-segmentation';
  const domain = {
    id: domainId,
    name: 'Remote Sensing Image Segmentation',
    slug: 'remote-sensing-segmentation',
    description:
      'Open-source scientific knowledge atlas mapping remote sensing image segmentation across CCF-A conferences and CAS Q1 journals—unifying taxonomy constellations with multi-lane technical evolution.',
    color: '#38BDF8',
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

  (bibliography.papers as Array<Record<string, unknown>>).forEach((raw, idx) => {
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
  const datasets: Dataset[] = (resources.datasets as Array<Record<string, unknown>>).map((raw) => {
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
    // Also auto-link papers whose title or abstract explicitly mentions this landmark dataset name
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const dsRegex = new RegExp(`\\b${escaped}\\b`, name.length <= 4 ? '' : 'i');
    for (const p of papers) {
      if (paperIds.includes(p.id)) continue;
      const text = p.title + ' ' + (p.abstract || '');
      if (dsRegex.test(text)) {
        paperIds.push(p.id);
        paperUsage.push({ paperId: p.id, usage: 'Referenced / evaluated in paper' });
        if (!p.datasetIds.includes(id)) p.datasetIds.push(id);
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
      metadataSource: typeof raw.metadataSource === 'string' ? raw.metadataSource : (typeof raw.officialSource === 'string' ? raw.officialSource : null),
      verificationStatus: 'VERIFIED',
      paperIds,
      paperUsage,
    };
    datasetByName.set(name, ds);
    return ds;
  });

  const benchmarks: Benchmark[] = (resources.benchmarks as Array<Record<string, unknown>>).map((raw) => {
    const name = String(raw.name);
    const id = 'bm-' + slugify(name);
    const dsNames = Array.isArray(raw.datasets) ? (raw.datasets as string[]) : [];
    const datasetIds = dsNames.map((n) => datasetByName.get(n)?.id).filter((x): x is string => Boolean(x));
    const pNames = Array.isArray(raw.papers) ? (raw.papers as string[]) : [];
    const paperIds = new Set<string>(
      pNames.map((n) => paperByShort.get(n)?.id).filter((x): x is string => Boolean(x)),
    );
    // Include papers linked to the benchmark's primary datasets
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

  // Merge technical relations (resources.json) + verified OpenAlex/Crossref citation relations (bibliography.json)
  const rawEdges = [
    ...(resources.relations as Array<Record<string, unknown>>),
    ...(bibliography.relations as Array<Record<string, unknown>>),
  ];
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
      evidence:
        type === 'CITES'
          ? null
          : typeof raw.evidence === 'string'
            ? raw.evidence
            : null,
      evidenceSource:
        type === 'CITES'
          ? null
          : typeof raw.evidenceSource === 'string'
            ? raw.evidenceSource
            : null,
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
  const bibMeta = bibliography as { lastUpdated?: string; checkedAt?: string };

  cached = {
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
      lastUpdated: bibMeta.lastUpdated || ATLAS_UPDATE_META.lastUpdated,
      edition: ATLAS_UPDATE_META.edition,
      cadence: ATLAS_UPDATE_META.cadence,
      nextScheduledUpdate: ATLAS_UPDATE_META.nextScheduledUpdate,
      sources: ATLAS_UPDATE_META.sources,
      institutionCount: uniqueInsts.size,
      papersWithInstitutions,
    },
  };

  return cached;
}
