import { resolveDomainSlug, type AtlasDomainSlug } from '@/lib/domains';
import type { AtlasData, Paper } from '@/lib/types';

export interface InstitutionRef {
  id: string | null;
  name: string;
  country: string | null;
  type: string | null;
}

export type PaperRole = 'foundation' | 'method' | 'dataset' | 'survey';

export interface EnrichedPaper extends Paper {
  venueAcronym: string;
  venueTier: 'CCF-A & CAS Q1' | 'CCF-A' | 'CAS Q1' | 'Top Venue' | null;
  isCcfA: boolean;
  isCasQ1: boolean;
  institutions: InstitutionRef[];
  paperRole?: PaperRole;
  methodFamily?: string;
  citationVelocity?: number;
  isRisingStar?: boolean;
  crossDomains?: AtlasDomainSlug[];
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

interface AssetsBindingLike {
  fetch(input: Request | string): Promise<Response>;
}

const cachedByDomain = new Map<AtlasDomainSlug, OpenAtlasData>();

async function loadFromCloudflareAssets(
  slug: AtlasDomainSlug,
): Promise<OpenAtlasData | null> {
  try {
    const specifier = 'cloudflare:workers';
    const mod = (await import(/* webpackIgnore: true */ /* @vite-ignore */ specifier)) as {
      env?: { ASSETS?: AssetsBindingLike };
    };
    const assets = mod?.env?.ASSETS;
    if (!assets || typeof assets.fetch !== 'function') return null;
    const res = await assets.fetch(
      new Request(`https://assets.local/atlas/${slug}.json`),
    );
    if (!res.ok) return null;
    return (await res.json()) as OpenAtlasData;
  } catch {
    return null;
  }
}

async function loadFromNodeDisk(
  slug: AtlasDomainSlug,
): Promise<OpenAtlasData | null> {
  try {
    const [fs, path] = await Promise.all([
      import('node:fs/promises'),
      import('node:path'),
    ]);
    const filePath = path.resolve(process.cwd(), 'public', 'atlas', `${slug}.json`);
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as OpenAtlasData;
  } catch {
    return null;
  }
}

/**
 * Load a prebuilt domain atlas from Cloudflare Workers Static Assets (`env.ASSETS`)
 * in production or from `public/atlas/<slug>.json` on Node.js.
 * Zero fixture JSON is bundled into the Worker script, keeping the Worker bundle < 1 MiB.
 */
export async function getOpenAtlas(
  domainSlug?: string | null,
): Promise<OpenAtlasData> {
  const slug = resolveDomainSlug(domainSlug);
  const existing = cachedByDomain.get(slug);
  if (existing) return existing;

  const loaded =
    (await loadFromCloudflareAssets(slug)) || (await loadFromNodeDisk(slug));
  if (!loaded) {
    throw new Error(
      `Atlas static asset missing for domain "${slug}". Run \`npm run build:atlas\` first.`,
    );
  }
  cachedByDomain.set(slug, loaded);
  return loaded;
}
