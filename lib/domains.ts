export interface AtlasDomainEntry {
  slug: string;
  name: string;
  nameZh: string;
  tagline: string;
  taglineZh: string;
  status: 'active' | 'planned';
  category: string;
  categoryZh: string;
  accent: string;
  paperCount?: number;
  datasetCount?: number;
  benchmarkCount?: number;
  lastUpdated?: string;
}

export const ATLAS_REPO_URL = 'https://github.com/Star-Learning/ResearchAtlas';
export const ATLAS_REPO_SLUG = 'Star-Learning/ResearchAtlas';

export const ATLAS_UPDATE_META = {
  lastUpdated: '2026-12-02',
  edition: '2026.12',
  cadence: 'monthly' as const,
  nextScheduledUpdate: '2027-01-01',
  sources: ['OpenAlex', 'Crossref', 'arXiv', 'CVF / NeurIPS'],
};

/**
 * Extensible multi-domain registry.
 * Add new curated JSON corpora under `prisma/fixtures/` and mark status: 'active'
 * to seamlessly unlock additional research domains in the selector.
 */
export const ATLAS_DOMAINS: AtlasDomainEntry[] = [
  {
    slug: 'remote-sensing-image-segmentation',
    name: 'Remote Sensing Image Segmentation',
    nameZh: '遥感影像分割',
    tagline:
      'Semantic segmentation, cross-domain transfer, multimodal fusion, change detection & geospatial foundation models.',
    taglineZh:
      '语义分割、跨域泛化、多模态融合、变化检测与地理空间基础模型全景图谱。',
    status: 'active',
    category: 'Earth Observation',
    categoryZh: '对地观测与遥感',
    accent: '#38bdf8',
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'time-series-forecasting',
    name: 'Time Series Forecasting',
    nameZh: '时序预测',
    tagline:
      'Long-term & multivariate forecasting, spatio-temporal modeling, diffusion/SSM architectures & time-series foundation models.',
    taglineZh:
      '长短期与多变量预测、时空建模、状态空间 / 扩散架构及时序基础大模型演化。',
    status: 'planned',
    category: 'Temporal AI',
    categoryZh: '时序智能与建模',
    accent: '#a78bfa',
  },
];
