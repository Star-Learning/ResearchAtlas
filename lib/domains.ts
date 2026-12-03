export type AtlasDomainSlug =
  | 'remote-sensing-image-segmentation'
  | 'remote-sensing-object-detection'
  | 'remote-sensing-vlm-foundation-models'
  | 'hyperspectral-image-analysis'
  | 'remote-sensing-image-restoration-fusion'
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
  icon: 'segmentation' | 'detection' | 'vlm' | 'hyperspectral' | 'restoration' | 'timeseries';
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
  sources: ['CVF / ECVA', 'NeurIPS / ICML / IJCAI', 'Crossref', 'OpenAlex', 'arXiv'],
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
    icon: 'segmentation',
    accent: '#38bdf8',
    venueHighlightCcfA: 'CVPR · ICCV · ECCV · AAAI…',
    venueHighlightCasQ1: 'TGRS · ISPRS · RSE · JAG…',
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
    slug: 'remote-sensing-object-detection',
    id: 'dom-rs-object-detection',
    name: 'Remote Sensing Object Detection',
    nameZh: '遥感目标检测与旋转框检测',
    tagline:
      'Arbitrary-oriented OBB detection, Gaussian angle losses, tiny/UAV targets, SAR/RGB-IR fusion & open-vocabulary aerial detectors.',
    taglineZh:
      '旋转框目标检测（OBB）、高斯角度损失、微小与无人机目标、SAR/红外多模态及开放词汇遥感检测全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping remote sensing object detection across CVPR, ICCV, ECCV, NeurIPS, ICML, AAAI, IEEE TGRS, ISPRS JPRS, TPAMI, and IEEE TIP.',
    status: 'active',
    category: 'Earth Observation',
    categoryZh: '对地观测与遥感',
    icon: 'detection',
    accent: '#f59e0b',
    venueHighlightCcfA: 'CVPR · ICCV · ECCV · AAAI…',
    venueHighlightCasQ1: 'TGRS · ISPRS · TPAMI · TCSVT…',
    searchPlaceholder: 'Search papers, models (Oriented R-CNN, LSKNet, DOTA, SAR…) or DOI…',
    explorerDatasetDesc:
      'Standardized optical, rotated OBB, fine-grained, UAV, RGB-IR, and SAR object detection datasets and linked papers.',
    explorerBenchmarkDesc:
      'Compare rotated mAP, tiny-object AP, SAR ship detection, weak-supervision, and open-vocabulary aerial protocols.',
    datasetUnit: 'images',
    datasetResolutionLabel: 'Spatial resolution',
    datasetCountLabel: 'Number of images',
    datasetModalityLabel: 'Sensor modality',
    datasetClassesLabel: 'Target classes',
    eras: [
      { start: 2015, end: 2018.8, label: 'Horizontal & Early Rotated CNNs', color: '#38bdf8' },
      { start: 2018.8, end: 2021.4, label: 'RoI Alignment & Angle Losses', color: '#a78bfa' },
      { start: 2021.4, end: 2023.6, label: 'Gaussian OBB, DETR & Tiny Targets', color: '#2dd4bf' },
      { start: 2023.6, end: 2027, label: 'Weak/Point OBB & Open-Vocab', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'Rotated CNN / Anchor', legend: 'Rotated CNN', color: '#60a5fa' },
      p2: { name: 'Gaussian / Angle-Aware', legend: 'Angle / Equiv', color: '#a78bfa' },
      p3: { name: 'DETR / Multimodal SAR', legend: 'DETR / Multi', color: '#2dd4bf' },
      p4: { name: 'Weak / Open-Vocab', legend: 'Weak / OVD', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'remote-sensing-vlm-foundation-models',
    id: 'dom-rs-vlm-foundation',
    name: 'Remote Sensing VLMs & Foundation Models',
    nameZh: '遥感视觉-语言模型与基础大模型',
    tagline:
      'Geospatial foundation models, RS-CLIP alignment, multimodal LLMs (GeoChat/EarthGPT), RSVQA, visual grounding, change captioning & EO diffusion.',
    taglineZh:
      '地理空间基础大模型、遥感 CLIP 对齐、多模态大语言模型、遥感问答/视觉定位/变化描述与扩散生成全景图谱。',
    description:
      'Open-source scientific knowledge atlas tracing Earth observation foundation models, remote sensing vision-language pretraining, geospatial MLLMs, captioning, VQA, visual grounding, and controllable satellite diffusion.',
    status: 'active',
    category: 'Earth Observation',
    categoryZh: '对地观测与遥感',
    icon: 'vlm',
    accent: '#f472b6',
    venueHighlightCcfA: 'CVPR · ICCV · NeurIPS · AAAI…',
    venueHighlightCasQ1: 'TGRS · ISPRS · TPAMI · InfoFusion…',
    searchPlaceholder: 'Search papers, models (SatMAE, RemoteCLIP, GeoChat, SkySense…) or DOI…',
    explorerDatasetDesc:
      'Million-scale EO pretraining archives, RS image-text pairs, RSVQA, visual grounding, and MLLM instruction corpora.',
    explorerBenchmarkDesc:
      'Compare geospatial foundation transfer, zero-shot retrieval, RSVQA, visual grounding, change captioning, and EO diffusion suites.',
    datasetUnit: 'samples / pairs',
    datasetResolutionLabel: 'Resolution / scale',
    datasetCountLabel: 'Images / pairs',
    datasetModalityLabel: 'Data modality',
    datasetClassesLabel: 'Tasks / categories',
    eras: [
      { start: 2015, end: 2020.2, label: 'Early Captioning & RSVQA', color: '#38bdf8' },
      { start: 2020.2, end: 2022.8, label: 'Self-Supervised & MIM Pretraining', color: '#a78bfa' },
      { start: 2022.8, end: 2024.2, label: 'RS-CLIP, Multi-Sensor GFMs & RSVG', color: '#2dd4bf' },
      { start: 2024.2, end: 2027, label: 'Geospatial MLLMs & EO Diffusion', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'Caption / VQA / Retrieval', legend: 'Caption / VQA', color: '#60a5fa' },
      p2: { name: 'SSL / MIM / GFM', legend: 'Geo-FM / MIM', color: '#a78bfa' },
      p3: { name: 'RS-CLIP / Geo-Align', legend: 'RS-CLIP', color: '#2dd4bf' },
      p4: { name: 'RS-MLLM & Diffusion', legend: 'MLLM / Diff', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'hyperspectral-image-analysis',
    id: 'dom-hyperspectral-analysis',
    name: 'Hyperspectral Image Analysis',
    nameZh: '高光谱遥感图像分析与解译',
    tagline:
      'Spectral-spatial classification, SpectralFormer & Mamba, blind unmixing, anomaly detection, HSI-MSI fusion, CASSI reconstruction & spectral foundation models.',
    taglineZh:
      '空谱分类、光谱 Transformer 与 Mamba、盲解混、异常检测、空谱融合/重构与高光谱基础大模型全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping hyperspectral remote sensing across IEEE TGRS, ISPRS JPRS, RSE, IEEE TIP, TPAMI, TNNLS, Information Fusion, CVPR, NeurIPS, and AAAI.',
    status: 'active',
    category: 'Earth Observation',
    categoryZh: '对地观测与遥感',
    icon: 'hyperspectral',
    accent: '#2dd4bf',
    venueHighlightCcfA: 'CVPR · NeurIPS · AAAI · TPAMI…',
    venueHighlightCasQ1: 'TGRS · TIP · ISPRS · InfoFusion…',
    searchPlaceholder: 'Search papers, models (SpectralFormer, SpectralGPT, MambaHSI, MST…) or DOI…',
    explorerDatasetDesc:
      'Standardized airborne, UAV, and spaceborne hyperspectral cubes spanning classification, HSI+LiDAR fusion, unmixing, anomaly detection, and CASSI.',
    explorerBenchmarkDesc:
      'Compare disjoint-split HSI classification, multimodal fusion, blind unmixing, anomaly AUC, and compressive spectral reconstruction protocols.',
    datasetUnit: 'spectral bands / scenes',
    datasetResolutionLabel: 'Spatial GSD / cube size',
    datasetCountLabel: 'Bands / scenes',
    datasetModalityLabel: 'Spectral modality',
    datasetClassesLabel: 'Materials / classes',
    eras: [
      { start: 2015, end: 2019.0, label: '3D CNN & Low-Rank Unmixing', color: '#38bdf8' },
      { start: 2019.0, end: 2021.8, label: 'GNNs, Few-Shot & Deep Autoencoders', color: '#a78bfa' },
      { start: 2021.8, end: 2023.8, label: 'Spectral Transformers & Unfolding', color: '#2dd4bf' },
      { start: 2023.8, end: 2027, label: 'Mamba & Spectral Foundation Models', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: '3D-CNN / Unmixing', legend: '3D-CNN / Unmix', color: '#60a5fa' },
      p2: { name: 'Spectral ViT / GNN', legend: 'ViT / GNN', color: '#a78bfa' },
      p3: { name: 'Mamba / Unfolding / Fusion', legend: 'Mamba / Fusion', color: '#2dd4bf' },
      p4: { name: 'Spectral Foundation', legend: 'Spectral FM', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'remote-sensing-image-restoration-fusion',
    id: 'dom-rs-restoration-fusion',
    name: 'RS Restoration, Super-Resolution & Fusion',
    nameZh: '遥感影像复原、增强与多源融合',
    tagline:
      'Pansharpening, single & multi-frame satellite super-resolution, SAR-guided cloud removal, self-supervised SAR despeckling & Optical–SAR registration.',
    taglineZh:
      '全色锐化、单/多帧遥感超分辨率、光学-SAR 协同去云、自监督 SAR 去斑与多源异构影像配准全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping low-level Earth observation imaging—pansharpening, remote sensing super-resolution, cloud removal, SAR despeckling, SAR-to-optical translation, and multimodal registration.',
    status: 'active',
    category: 'Earth Observation',
    categoryZh: '对地观测与遥感',
    icon: 'restoration',
    accent: '#60a5fa',
    venueHighlightCcfA: 'CVPR · ICCV · NeurIPS · AAAI…',
    venueHighlightCasQ1: 'TGRS · ISPRS · InfoFusion · TIP…',
    searchPlaceholder: 'Search papers, models (PanNet, FusionNet, DSen2-CR, RIFT, EDiffSR…) or DOI…',
    explorerDatasetDesc:
      'Standardized pansharpening, SEN12MS-CR cloud removal, PROBA-V/WorldStrat SR, SAR despeckling, and Optical–SAR registration benchmarks.',
    explorerBenchmarkDesc:
      'Compare Wald & full-resolution pansharpening, SAR-guided cloud reconstruction, multi-frame SR, ENL despeckling, and cross-modal matching metrics.',
    datasetUnit: 'scenes / pairs',
    datasetResolutionLabel: 'Resolution / scale',
    datasetCountLabel: 'Pairs / scenes',
    datasetModalityLabel: 'Sensor modality',
    datasetClassesLabel: 'Sensors / subsets',
    eras: [
      { start: 2015, end: 2018.8, label: 'Residual CNNs & Structural Descriptors', color: '#38bdf8' },
      { start: 2018.8, end: 2021.6, label: 'Detail Injection, GANs & SAR-Optical CR', color: '#a78bfa' },
      { start: 2021.6, end: 2023.8, label: 'Transformers & Self-Supervised Priors', color: '#2dd4bf' },
      { start: 2023.8, end: 2027, label: 'Diffusion, Mamba & All-Weather Fusion', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'CNN / Residual / Match', legend: 'CNN / Match', color: '#60a5fa' },
      p2: { name: 'GAN / Multi-Temporal', legend: 'GAN / Multi', color: '#a78bfa' },
      p3: { name: 'Transformer / Self-Sup', legend: 'ViT / SSL', color: '#2dd4bf' },
      p4: { name: 'Diffusion / Mamba', legend: 'Diff / Mamba', color: '#f472b6' },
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
    icon: 'timeseries',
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

const SLUG_ALIASES: Record<string, AtlasDomainSlug> = {
  'remote-sensing-image-segmentation': 'remote-sensing-image-segmentation',
  'rs-seg': 'remote-sensing-image-segmentation',
  segmentation: 'remote-sensing-image-segmentation',
  'remote-sensing-object-detection': 'remote-sensing-object-detection',
  rsod: 'remote-sensing-object-detection',
  'object-detection': 'remote-sensing-object-detection',
  'remote-sensing-vlm-foundation-models': 'remote-sensing-vlm-foundation-models',
  rsvlm: 'remote-sensing-vlm-foundation-models',
  'rs-vlm': 'remote-sensing-vlm-foundation-models',
  'hyperspectral-image-analysis': 'hyperspectral-image-analysis',
  hsi: 'hyperspectral-image-analysis',
  hyperspectral: 'hyperspectral-image-analysis',
  'remote-sensing-image-restoration-fusion': 'remote-sensing-image-restoration-fusion',
  rsrf: 'remote-sensing-image-restoration-fusion',
  restoration: 'remote-sensing-image-restoration-fusion',
  'time-series-forecasting': 'time-series-forecasting',
  tsf: 'time-series-forecasting',
  'time-series': 'time-series-forecasting',
};

export function resolveDomainSlug(raw?: string | null): AtlasDomainSlug {
  if (!raw) return DEFAULT_DOMAIN_SLUG;
  const normalized = raw.trim().toLowerCase();
  return SLUG_ALIASES[normalized] || DEFAULT_DOMAIN_SLUG;
}

export function getDomainEntry(slug?: string | null): AtlasDomainEntry {
  const resolved = resolveDomainSlug(slug);
  return ATLAS_DOMAINS.find((d) => d.slug === resolved) || ATLAS_DOMAINS[0];
}
