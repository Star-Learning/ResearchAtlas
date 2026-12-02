export type AtlasDomainSlug =
  | 'remote-sensing-image-segmentation'
  | 'time-series-forecasting';

export const DEFAULT_DOMAIN_SLUG: AtlasDomainSlug = 'remote-sensing-image-segmentation';

export interface DomainEraBand {
  start: number;
  end: number;
  label: string;
  color: string;
}

export interface DomainParadigmSeries {
  p1: { name: string; legend: string; color: string };
  p2: { name: string; legend: string; color: string };
  p3: { name: string; legend: string; color: string };
  p4: { name: string; legend: string; color: string };
}

export interface AtlasDomainEntry {
  slug: AtlasDomainSlug;
  id: string;
  name: string;
  nameZh: string;
  tagline: string;
  taglineZh: string;
  description: string;
  status: 'active' | 'planned';
  category: string;
  categoryZh: string;
  accent: string;
  venueHighlightCcfA: string;
  venueHighlightCasQ1: string;
  searchPlaceholder: string;
  explorerDatasetDesc: string;
  explorerBenchmarkDesc: string;
  datasetUnit: string;
  datasetResolutionLabel: string;
  datasetCountLabel: string;
  datasetModalityLabel: string;
  datasetClassesLabel: string;
  eras: DomainEraBand[];
  paradigms: DomainParadigmSeries;
  lastUpdated?: string;
}

export const ATLAS_REPO_URL = 'https://github.com/Star-Learning/ResearchAtlas';
export const ATLAS_REPO_SLUG = 'Star-Learning/ResearchAtlas';

export const ATLAS_UPDATE_META = {
  lastUpdated: '2026-12-03',
  edition: '2026.12',
  cadence: 'monthly' as const,
  nextScheduledUpdate: '2027-01-01',
  sources: ['OpenAlex', 'Crossref', 'arXiv', 'CVF / NeurIPS / ICML'],
};

/**
 * Extensible multi-domain registry.
 * Add new curated JSON corpora under `prisma/fixtures/` and mark status: 'active'
 * to seamlessly unlock additional research domains in the selector.
 */
export const ATLAS_DOMAINS: AtlasDomainEntry[] = [
  {
    slug: 'remote-sensing-image-segmentation',
    id: 'dom-rs-segmentation',
    name: 'Remote Sensing Image Segmentation',
    nameZh: '遥感影像分割',
    tagline:
      'Semantic segmentation, cross-domain transfer, multimodal fusion, change detection & geospatial foundation models.',
    taglineZh:
      '语义分割、跨域泛化、多模态融合、变化检测与地理空间基础模型全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping remote sensing image segmentation across CCF-A conferences and CAS Q1 journals—unifying taxonomy constellations with multi-lane technical evolution.',
    status: 'active',
    category: 'Earth Observation',
    categoryZh: '对地观测与遥感',
    accent: '#38bdf8',
    venueHighlightCcfA: 'CVPR · ICCV · NeurIPS · AAAI…',
    venueHighlightCasQ1: 'TGRS · ISPRS · RSE · TPAMI…',
    searchPlaceholder: 'Search papers, authors, venues (CVPR, TGRS, ISPRS…) or DOI…',
    explorerDatasetDesc:
      'Standardized Earth and planetary observation segmentation datasets, resolutions, and linked literature.',
    explorerBenchmarkDesc:
      'Compare standardized remote sensing evaluation protocols, metrics, and benchmarked publications.',
    datasetUnit: 'images',
    datasetResolutionLabel: 'Spatial resolution',
    datasetCountLabel: 'Number of images',
    datasetModalityLabel: 'Image modality',
    datasetClassesLabel: 'Classes',
    eras: [
      { start: 2015, end: 2018.4, label: 'CNN Foundation Era', color: '#38bdf8' },
      { start: 2018.4, end: 2021.2, label: 'Multi-scale & Attention', color: '#a78bfa' },
      { start: 2021.2, end: 2023.4, label: 'Transformer Wave', color: '#2dd4bf' },
      { start: 2023.4, end: 2027, label: 'Foundation Models & VLMs', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'CNN / Enc-Dec', legend: 'CNN', color: '#60a5fa' },
      p2: { name: 'Transformer', legend: 'Transformer', color: '#a78bfa' },
      p3: { name: 'Foundation Model', legend: 'Foundation Model', color: '#2dd4bf' },
      p4: { name: 'Open-Vocab / VLM', legend: 'VLM / OV', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'time-series-forecasting',
    id: 'dom-ts-forecasting',
    name: 'Time Series Forecasting',
    nameZh: '时间序列预测',
    tagline:
      'Long-horizon & multivariate forecasting, spatio-temporal GNNs, linear/spectral mixers, diffusion/SSM & time-series foundation models.',
    taglineZh:
      '长短期与多变量预测、时空图网络、线性/频域混合器、扩散/Mamba 状态空间及时序基础大模型全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping time series forecasting across CCF-A conferences (NeurIPS, ICML, AAAI, IJCAI, KDD, VLDB), ICLR, and CAS Q1 journals—unifying methodological paradigms with citation lineage.',
    status: 'active',
    category: 'Temporal AI',
    categoryZh: '时序智能与建模',
    accent: '#a78bfa',
    venueHighlightCcfA: 'NeurIPS · ICML · AAAI · KDD…',
    venueHighlightCasQ1: 'IEEE TITS · TKDE · TNNLS · IJF…',
    searchPlaceholder: 'Search papers, authors, venues (NeurIPS, ICML, ICLR, KDD…) or DOI…',
    explorerDatasetDesc:
      'Standardized multivariate, spatio-temporal, and zero-shot time series corpora, sampling frequencies, and linked literature.',
    explorerBenchmarkDesc:
      'Compare standardized long-horizon, traffic graph, probabilistic, and foundation-model forecasting protocols and metrics.',
    datasetUnit: 'series / channels',
    datasetResolutionLabel: 'Sampling frequency',
    datasetCountLabel: 'Channels / series',
    datasetModalityLabel: 'Data modality',
    datasetClassesLabel: 'Variables / subsets',
    eras: [
      { start: 2015, end: 2019.2, label: 'RNN & Spatio-Temporal GNNs', color: '#38bdf8' },
      { start: 2019.2, end: 2022.2, label: 'Long-Horizon Transformers', color: '#a78bfa' },
      { start: 2022.2, end: 2024.0, label: 'Linear, Patch & Spectral Wave', color: '#2dd4bf' },
      { start: 2024.0, end: 2027, label: 'Foundation Models, LLM & SSMs', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'RNN / GNN / CNN', legend: 'RNN / GNN', color: '#60a5fa' },
      p2: { name: 'Transformer', legend: 'Transformer', color: '#a78bfa' },
      p3: { name: 'Linear / Spectral / SSM', legend: 'Linear / SSM', color: '#2dd4bf' },
      p4: { name: 'Foundation / LLM', legend: 'Foundation / LLM', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
];

export function resolveDomainSlug(raw?: string | null): AtlasDomainSlug {
  if (!raw) return DEFAULT_DOMAIN_SLUG;
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === 'time-series-forecasting' ||
    normalized === 'tsf' ||
    normalized === 'time-series'
  ) {
    return 'time-series-forecasting';
  }
  return DEFAULT_DOMAIN_SLUG;
}

export function getDomainEntry(slug?: string | null): AtlasDomainEntry {
  const resolved = resolveDomainSlug(slug);
  return ATLAS_DOMAINS.find((d) => d.slug === resolved) || ATLAS_DOMAINS[0];
}
