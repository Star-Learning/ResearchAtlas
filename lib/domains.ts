export type AtlasDomainSlug =
  | 'remote-sensing-image-segmentation'
  | 'remote-sensing-object-detection'
  | 'remote-sensing-change-detection'
  | 'remote-sensing-vlm-foundation-models'
  | 'hyperspectral-image-analysis'
  | 'remote-sensing-image-restoration-fusion'
  | 'remote-sensing-3d-photogrammetry-lidar'
  | 'sar-polsar-insar-intelligence'
  | 'remote-sensing-geolocalization-scene'
  | 'satellite-image-time-series-agriculture'
  | 'quantitative-remote-sensing-retrieval'
  | 'satellite-video-uav-tracking'
  | 'weather-ocean-disaster-eo'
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
  icon:
    | 'segmentation'
    | 'detection'
    | 'change'
    | 'vlm'
    | 'hyperspectral'
    | 'restoration'
    | 'lidar'
    | 'sar'
    | 'geoloc'
    | 'sits'
    | 'quantitative'
    | 'tracking'
    | 'weather'
    | 'timeseries';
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
  lastUpdated: '2026-12-04',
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
    slug: 'remote-sensing-change-detection',
    id: 'dom-rs-change-detection',
    name: 'Remote Sensing Change Detection',
    nameZh: '遥感变化检测',
    tagline:
      'Bitemporal & semantic change detection, Optical–SAR heterogeneous CD, disaster building damage, SAM/Mamba & zero-shot change localization.',
    taglineZh:
      '双时相与语义变化检测、光学-SAR 异源变化检测、灾损评估、3D 变化检测与 SAM/Mamba 变化大模型全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping remote sensing change detection across IEEE TGRS, ISPRS JPRS, RSE, JAG, CVPR, ICCV, NeurIPS, AAAI, and IEEE TIP.',
    status: 'active',
    category: 'Earth Observation',
    categoryZh: '对地观测与遥感',
    icon: 'change',
    accent: '#fb7185',
    venueHighlightCcfA: 'CVPR · ICCV · NeurIPS · AAAI…',
    venueHighlightCasQ1: 'TGRS · ISPRS · RSE · JAG…',
    searchPlaceholder: 'Search papers, models (BIT, ChangeFormer, ChangeMamba, AnyChange, LEVIR-CD…)…',
    explorerDatasetDesc:
      'Standardized binary, semantic, off-nadir, disaster damage, and multi-temporal Earth observation change detection datasets.',
    explorerBenchmarkDesc:
      'Compare bitemporal building CD, from-to semantic change, disaster damage xBD, and heterogeneous Optical–SAR protocols.',
    datasetUnit: 'image pairs',
    datasetResolutionLabel: 'Spatial resolution',
    datasetCountLabel: 'Pairs / scenes',
    datasetModalityLabel: 'Sensor modality',
    datasetClassesLabel: 'Change categories',
    eras: [
      { start: 2015, end: 2019.2, label: 'Siamese CNNs & Early HCD', color: '#38bdf8' },
      { start: 2019.2, end: 2021.8, label: 'Attention, SCD & Disaster CD', color: '#a78bfa' },
      { start: 2021.8, end: 2023.8, label: 'Transformers & Single-Temporal', color: '#2dd4bf' },
      { start: 2023.8, end: 2027, label: 'Mamba, SAM & Zero-Shot CD', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'Siamese CNN / Diff', legend: 'Siamese CNN', color: '#60a5fa' },
      p2: { name: 'Transformer / Attention', legend: 'Transformer', color: '#a78bfa' },
      p3: { name: 'Heterogeneous / SCD', legend: 'HCD / SCD', color: '#2dd4bf' },
      p4: { name: 'Mamba / SAM / Zero-Shot', legend: 'Mamba / SAM', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'remote-sensing-3d-photogrammetry-lidar',
    id: 'dom-rs-3d-lidar',
    name: '3D Remote Sensing, Photogrammetry & LiDAR',
    nameZh: '三维遥感、摄影测量与 LiDAR 点云',
    tagline:
      'Satellite MVS & DSM height estimation, Sat-NeRF & city-scale 3DGS, airborne LiDAR segmentation, LoD building & 3D forest reconstruction.',
    taglineZh:
      '卫星多视角立体匹配与高程估计、卫星/航拍 NeRF 与 3DGS、机载 LiDAR 点云分割、城市建筑与森林三维重建全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping 3D Earth observation across ISPRS JPRS, IEEE TGRS, RSE, CVPR, ICCV, ECCV, TPAMI, and IEEE TVCG.',
    status: 'active',
    category: 'Earth Observation',
    categoryZh: '对地观测与遥感',
    icon: 'lidar',
    accent: '#34d399',
    venueHighlightCcfA: 'CVPR · ICCV · ECCV · TVCG…',
    venueHighlightCasQ1: 'ISPRS · TGRS · RSE · JAG…',
    searchPlaceholder: 'Search papers, models (Sat-NeRF, CityGaussian, DALES, SensatUrban, Building3D…)…',
    explorerDatasetDesc:
      'Standardized multi-view satellite stereo, airborne/mobile LiDAR point cloud, UAV photogrammetric mesh, and 3D building benchmarks.',
    explorerBenchmarkDesc:
      'Compare Sat-MVS elevation error, urban LiDAR mIoU, LoD2 roof reconstruction, and aerial 3DGS novel-view rendering metrics.',
    datasetUnit: 'scenes / tiles',
    datasetResolutionLabel: 'Point density / GSD',
    datasetCountLabel: 'Tiles / points',
    datasetModalityLabel: '3D sensor modality',
    datasetClassesLabel: '3D semantic classes',
    eras: [
      { start: 2015, end: 2018.8, label: 'PointNet, DSM & Photogrammetry', color: '#38bdf8' },
      { start: 2018.8, end: 2021.4, label: 'Large-Scale ALS & RPC Sat-MVS', color: '#a78bfa' },
      { start: 2021.4, end: 2023.8, label: 'Sat-NeRF, 3D Roofs & Urban Mesh', color: '#2dd4bf' },
      { start: 2023.8, end: 2027, label: 'City-Scale 3DGS & Neural Twins', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'Photogrammetry / MVS', legend: 'MVS / DSM', color: '#60a5fa' },
      p2: { name: 'LiDAR Point Networks', legend: 'LiDAR Point', color: '#a78bfa' },
      p3: { name: '3D Building / Fusion', legend: '3D Building', color: '#2dd4bf' },
      p4: { name: 'NeRF / 3DGS / Twin', legend: 'NeRF / 3DGS', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'sar-polsar-insar-intelligence',
    id: 'dom-rs-sar-insar',
    name: 'SAR, PolSAR & InSAR Intelligence',
    nameZh: 'SAR / PolSAR / InSAR 雷达遥感解译',
    tagline:
      'SAR automatic target recognition (ATR), complex-valued networks, PolSAR decomposition, InSAR phase unwrapping/deformation & SAR foundation models.',
    taglineZh:
      'SAR 自动目标识别、复数神经网络、极化 SAR 分类分解、干涉 SAR 相位解缠与地表形变监测及雷达基础大模型全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping active microwave radar intelligence across IEEE TGRS, IEEE TAES, ISPRS JPRS, RSE, IEEE GRSM, NeurIPS, and IEEE TIP.',
    status: 'active',
    category: 'Earth Observation',
    categoryZh: '对地观测与遥感',
    icon: 'sar',
    accent: '#22d3ee',
    venueHighlightCcfA: 'NeurIPS · AAAI · TIP · CVPR…',
    venueHighlightCasQ1: 'TGRS · TAES · ISPRS · GRSM…',
    searchPlaceholder: 'Search papers, models (A-ConvNets, SARATR-X, CV-CNN, PhaseNet, PolSAR…)…',
    explorerDatasetDesc:
      'Standardized measured & synthetic SAR ATR, maritime SAR-AIS, full-polarimetric terrain, and interferometric geohazard benchmarks.',
    explorerBenchmarkDesc:
      'Compare SOC/EOC SAR ATR accuracy, PolSAR terrain mIoU, InSAR phase-unwrapping RMSE, and sim-to-real transfer protocols.',
    datasetUnit: 'chips / scenes',
    datasetResolutionLabel: 'Radar band & GSD',
    datasetCountLabel: 'Samples / scenes',
    datasetModalityLabel: 'Radar modality',
    datasetClassesLabel: 'Targets / classes',
    eras: [
      { start: 2015, end: 2018.8, label: 'A-ConvNets & Complex-Valued CNNs', color: '#38bdf8' },
      { start: 2018.8, end: 2021.6, label: 'PolSAR GCNs & Deep InSAR Phase', color: '#a78bfa' },
      { start: 2021.6, end: 2023.8, label: 'Scattering Physics & Few-Shot ATR', color: '#2dd4bf' },
      { start: 2023.8, end: 2027, label: 'SAR Foundation Models & JEPA', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'SAR CNN / Imaging', legend: 'SAR CNN', color: '#60a5fa' },
      p2: { name: 'CVNN / PolSAR / Graph', legend: 'CVNN / PolSAR', color: '#a78bfa' },
      p3: { name: 'InSAR / Physics-Guided', legend: 'InSAR / Phys', color: '#2dd4bf' },
      p4: { name: 'SAR-FM / Few-Shot', legend: 'SAR-FM / SSL', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'remote-sensing-geolocalization-scene',
    id: 'dom-rs-geoloc-scene',
    name: 'Cross-View Geo-Localization, Scene & Retrieval',
    nameZh: '跨视角地理定位、场景分类与遥感检索',
    tagline:
      'Ground-to-satellite & drone-to-satellite CVGL, GNSS-denied UAV navigation, aerial scene classification, deep hashing & cross-modal retrieval.',
    taglineZh:
      '街景/无人机-卫星跨视角地理定位、无 GPS 视觉导航、遥感场景分类、少样本/零样本识别与跨模态遥感检索全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping cross-view geo-localization, aerial scene understanding, and geospatial retrieval across CVPR, ICCV, NeurIPS, ACM MM, IEEE TGRS, TCSVT, TMM, and TIP.',
    status: 'active',
    category: 'Earth Observation',
    categoryZh: '对地观测与遥感',
    icon: 'geoloc',
    accent: '#fb923c',
    venueHighlightCcfA: 'CVPR · ICCV · NeurIPS · ACM MM…',
    venueHighlightCasQ1: 'TGRS · TCSVT · TMM · ISPRS…',
    searchPlaceholder: 'Search papers, models (Sample4Geo, TransGeo, FSRA, University-1652, NWPU…)…',
    explorerDatasetDesc:
      'Standardized ground–satellite, drone–satellite, large-scale aerial scene classification, and cross-modal retrieval corpora.',
    explorerBenchmarkDesc:
      'Compare Recall@K geo-localization, fine-grained pose accuracy, few-shot scene recognition, and binary hashing mAP protocols.',
    datasetUnit: 'images / pairs',
    datasetResolutionLabel: 'Viewpoint & scale',
    datasetCountLabel: 'Images / pairs',
    datasetModalityLabel: 'View / modality',
    datasetClassesLabel: 'Locations / classes',
    eras: [
      { start: 2015, end: 2018.8, label: 'Scene Benchmarks & CVM-Net', color: '#38bdf8' },
      { start: 2018.8, end: 2021.5, label: 'Polar CVGL, University-1652 & Hashing', color: '#a78bfa' },
      { start: 2021.5, end: 2023.6, label: 'Transformers, BEV & Part Alignment', color: '#2dd4bf' },
      { start: 2023.6, end: 2027, label: 'Hard-Negative Contrastive & GeoCLIP', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'Scene CNN / Hashing', legend: 'Scene / Hash', color: '#60a5fa' },
      p2: { name: 'Polar / Part / BEV CVGL', legend: 'Geo / BEV', color: '#a78bfa' },
      p3: { name: 'Transformer / Cross-Modal', legend: 'ViT / Cross', color: '#2dd4bf' },
      p4: { name: 'Contrastive / GeoCLIP', legend: 'SSL / CLIP', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'satellite-image-time-series-agriculture',
    id: 'dom-rs-sits-agri',
    name: 'Satellite Image Time Series & Agricultural EO',
    nameZh: '卫星影像时间序列与智慧农业遥感',
    tagline:
      'Multi-temporal Sentinel-1/2 crop mapping (U-TAE/TSViT), field boundary delineation, yield forecasting, phenology & temporal EO foundation models.',
    taglineZh:
      '多光谱/SAR 卫星影像时空立方体作物分类、田块边界提取、产量预测、植被物候与时序遥感基础大模型全景图谱。',
    description:
      'Open-source scientific knowledge atlas bridging Earth observation and temporal modeling across RSE, ISPRS JPRS, IEEE TGRS, COMPAG, CVPR, ICCV, and NeurIPS.',
    status: 'active',
    category: 'Earth System & Dynamic EO',
    categoryZh: '地球系统与动态遥感',
    icon: 'sits',
    accent: '#4ade80',
    venueHighlightCcfA: 'CVPR · ICCV · NeurIPS · AAAI…',
    venueHighlightCasQ1: 'RSE · ISPRS · TGRS · COMPAG…',
    searchPlaceholder: 'Search papers, models (U-TAE, TSViT, Presto, CROMA, PASTIS, CropHarvest…)…',
    explorerDatasetDesc:
      'Standardized multi-temporal Sentinel-1/2 crop parcel, global agricultural field boundary, yield, and phenology datasets.',
    explorerBenchmarkDesc:
      'Compare panoptic parcel segmentation, irregular SITS classification, cross-region transfer, and crop yield forecasting protocols.',
    datasetUnit: 'parcels / patches',
    datasetResolutionLabel: 'Cadence & GSD',
    datasetCountLabel: 'Samples / parcels',
    datasetModalityLabel: 'Time-series modality',
    datasetClassesLabel: 'Crop / land classes',
    eras: [
      { start: 2015, end: 2019.2, label: 'Harmonic CCDC & 1D TempCNN', color: '#38bdf8' },
      { start: 2019.2, end: 2021.8, label: 'Temporal Self-Attention & PASTIS', color: '#a78bfa' },
      { start: 2021.8, end: 2023.8, label: 'TSViT, S1+S2 Fusion & Yield GNNs', color: '#2dd4bf' },
      { start: 2023.8, end: 2027, label: 'Temporal EO Foundation Models', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'TempCNN / RNN / Harmonic', legend: 'CNN / RNN', color: '#60a5fa' },
      p2: { name: 'Temporal Attention / ViT', legend: 'U-TAE / ViT', color: '#a78bfa' },
      p3: { name: 'S1+S2 Fusion / Yield', legend: 'Fusion / Yield', color: '#2dd4bf' },
      p4: { name: 'SITS Foundation Models', legend: 'Presto / FM', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'quantitative-remote-sensing-retrieval',
    id: 'dom-rs-quantitative',
    name: 'Quantitative Remote Sensing & Physical Retrieval',
    nameZh: '遥感定量反演与物理引导建模',
    tagline:
      'Physics-informed radiative transfer (PROSAIL), all-weather LST, SMAP soil moisture, GEDI canopy height & biomass, methane plumes & water quality.',
    taglineZh:
      '物理引导深度学习与辐射传输反演、地表温度/土壤湿度降尺度、GEDI 森林生物量与碳汇、大气甲烷/PM2.5 及水质反演全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping quantitative Earth observation physics and parameter retrieval across RSE, IEEE TGRS, ISPRS JPRS, Nature, Nature Communications, ESSD, and GRL.',
    status: 'active',
    category: 'Earth System & Dynamic EO',
    categoryZh: '地球系统与动态遥感',
    icon: 'quantitative',
    accent: '#eab308',
    venueHighlightCcfA: 'Nature · Science · Nat. Commun.…',
    venueHighlightCasQ1: 'RSE · TGRS · ISPRS · ESSD…',
    searchPlaceholder: 'Search papers, topics (PROSAIL, GEDI, SMAP, LST, PM2.5, Methane, Biomass…)…',
    explorerDatasetDesc:
      'Global spaceborne LiDAR, microwave soil moisture, flux tower, trace gas, thermal LST, and hyperspectral water-quality validation suites.',
    explorerBenchmarkDesc:
      'Compare RMSE/R² biophysical retrieval protocols across canopy height, AGB carbon, soil moisture downscaling, LST, PM2.5, and water quality.',
    datasetUnit: 'stations / granules',
    datasetResolutionLabel: 'Spatial & temporal scale',
    datasetCountLabel: 'Samples / sites',
    datasetModalityLabel: 'Physical sensors',
    datasetClassesLabel: 'Biophysical variables',
    eras: [
      { start: 2015, end: 2018.8, label: 'RTM Lookup & Statistical ML', color: '#38bdf8' },
      { start: 2018.8, end: 2021.5, label: 'Physics-Guided Earth DL & SMAP', color: '#a78bfa' },
      { start: 2021.5, end: 2023.8, label: 'Global GEDI Canopy & All-Weather LST', color: '#2dd4bf' },
      { start: 2023.8, end: 2027, label: 'ViT Global Carbon & Methane AI', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'RTM / Statistical ML', legend: 'RTM / ML', color: '#60a5fa' },
      p2: { name: 'Thermal / Hydro / Atmo', legend: 'LST / SMAP', color: '#a78bfa' },
      p3: { name: 'GEDI / Carbon / Fusion', legend: 'GEDI / AGB', color: '#2dd4bf' },
      p4: { name: 'Physics-Informed / ViT', legend: 'PINN / ViT', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'satellite-video-uav-tracking',
    id: 'dom-rs-video-tracking',
    name: 'Satellite Video & Aerial/UAV Tracking',
    nameZh: '卫星视频分析与低空无人机目标跟踪',
    tagline:
      'Jilin-1 satellite video tiny moving object detection & MOT, real-time onboard UAV Transformers, nighttime RGB-T, Anti-UAV & multi-drone tracking.',
    taglineZh:
      '吉林一号等卫星视频超微弱运动目标检测与多目标跟踪、机载实时无人机跟踪、夜间 RGB-T、反无人机与多机协同感知全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping dynamic aerial and spaceborne video intelligence across IEEE TGRS, TCSVT, TMM, IEEE TIP, TPAMI, CVPR, ICCV, ECCV, and ICML.',
    status: 'active',
    category: 'Earth System & Dynamic EO',
    categoryZh: '地球系统与动态遥感',
    icon: 'tracking',
    accent: '#c084fc',
    venueHighlightCcfA: 'CVPR · ICCV · ECCV · TPAMI…',
    venueHighlightCasQ1: 'TGRS · TCSVT · TMM · TIP…',
    searchPlaceholder: 'Search papers, models (VISO, SatSOT, DSFNet, HiFT, TCTrack, Anti-UAV…)…',
    explorerDatasetDesc:
      'Standardized Jilin-1 satellite video detection/tracking, oblique UAV SOT/MOT, nighttime aerial, and thermal Anti-UAV datasets.',
    explorerBenchmarkDesc:
      'Compare satellite video F1/MOTA, real-time UAV OPE precision/AUC, thermal Anti-UAV tracking, and multi-drone collaborative metrics.',
    datasetUnit: 'videos / sequences',
    datasetResolutionLabel: 'Frame rate & GSD',
    datasetCountLabel: 'Videos / frames',
    datasetModalityLabel: 'Video modality',
    datasetClassesLabel: 'Target types',
    eras: [
      { start: 2015, end: 2018.8, label: 'DCF Filters & UAV123 / UAVDT', color: '#38bdf8' },
      { start: 2018.8, end: 2021.5, label: 'Siamese UAV & Satellite Video SOT', color: '#a78bfa' },
      { start: 2021.5, end: 2023.8, label: 'Aerial Transformers, VISO & Anti-UAV', color: '#2dd4bf' },
      { start: 2023.8, end: 2027, label: 'Adaptive ViTs, Night SAM & Multi-UAV', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'DCF / Siamese / MOVD', legend: 'DCF / Siam', color: '#60a5fa' },
      p2: { name: 'Satellite Video MOT', legend: 'Sat-Video', color: '#a78bfa' },
      p3: { name: 'RGB-T / Anti-UAV / Night', legend: 'Thermal / Night', color: '#2dd4bf' },
      p4: { name: 'Aerial ViT / Adaptive', legend: 'Aerial ViT', color: '#f472b6' },
    },
    lastUpdated: ATLAS_UPDATE_META.lastUpdated,
  },
  {
    slug: 'weather-ocean-disaster-eo',
    id: 'dom-rs-weather-disaster',
    name: 'Weather, Ocean & Disaster EO AI',
    nameZh: '气象、海洋与灾害应急遥感 AI',
    tagline:
      'Global AI weather models (Pangu/GraphCast/Aurora), precipitation nowcasting, polar sea ice, ocean eddies, rapid SAR flood, wildfire & landslide AI.',
    taglineZh:
      'AI 全球气象大模型与卫星资料同化、短临降水外推、极地海冰/海洋涡旋/溢油监测及洪水/野火/滑坡应急遥感全景图谱。',
    description:
      'Open-source scientific knowledge atlas mapping planetary weather, marine remote sensing, and rapid disaster response AI across Nature, Science, NeurIPS, ICML, IEEE TGRS, RSE, JAMES, and GRL.',
    status: 'active',
    category: 'Earth System & Dynamic EO',
    categoryZh: '地球系统与动态遥感',
    icon: 'weather',
    accent: '#38bdf8',
    venueHighlightCcfA: 'Nature · Science · NeurIPS · ICML…',
    venueHighlightCasQ1: 'TGRS · RSE · JAMES · Nat. Commun.…',
    searchPlaceholder: 'Search papers, models (Pangu-Weather, GraphCast, Aurora, DGMR, Sen1Floods11…)…',
    explorerDatasetDesc:
      'Standardized global weather reanalysis, geostationary storm nowcasting, polar sea ice, SAR flood, wildfire spread, and landslide datasets.',
    explorerBenchmarkDesc:
      'Compare WeatherBench 2 RMSE/CRPS, extreme precipitation CSI, SAR flood IoU, Arctic sea-ice accuracy, and wildfire spread AUC.',
    datasetUnit: 'events / tiles',
    datasetResolutionLabel: 'Grid / spatial scale',
    datasetCountLabel: 'Events / scenes',
    datasetModalityLabel: 'Earth-system modality',
    datasetClassesLabel: 'Hazards / variables',
    eras: [
      { start: 2015, end: 2019.8, label: 'ConvLSTM Nowcasting & SAR Hazards', color: '#38bdf8' },
      { start: 2019.8, end: 2022.4, label: 'DGMR, FourCastNet, IceNet & SEVIR', color: '#a78bfa' },
      { start: 2022.4, end: 2024.2, label: 'Pangu, GraphCast, ClimaX & Kuro Siwo', color: '#2dd4bf' },
      { start: 2024.2, end: 2027, label: 'GenCast, NeuralGCM & Aurora EO-FM', color: '#f472b6' },
    ],
    paradigms: {
      p1: { name: 'SAR Flood / Wildfire / Sea', legend: 'Hazard / Ocean', color: '#60a5fa' },
      p2: { name: 'Nowcasting / Storm AI', legend: 'Nowcast', color: '#a78bfa' },
      p3: { name: 'Global Weather AI / GNN', legend: 'Weather AI', color: '#2dd4bf' },
      p4: { name: 'Diffusion / Earth-FM', legend: 'Diff / Earth-FM', color: '#f472b6' },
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
  'remote-sensing-change-detection': 'remote-sensing-change-detection',
  rscd: 'remote-sensing-change-detection',
  'change-detection': 'remote-sensing-change-detection',
  'remote-sensing-3d-photogrammetry-lidar': 'remote-sensing-3d-photogrammetry-lidar',
  rs3d: 'remote-sensing-3d-photogrammetry-lidar',
  lidar: 'remote-sensing-3d-photogrammetry-lidar',
  photogrammetry: 'remote-sensing-3d-photogrammetry-lidar',
  'sar-polsar-insar-intelligence': 'sar-polsar-insar-intelligence',
  rssar: 'sar-polsar-insar-intelligence',
  sar: 'sar-polsar-insar-intelligence',
  insar: 'sar-polsar-insar-intelligence',
  polsar: 'sar-polsar-insar-intelligence',
  'remote-sensing-geolocalization-scene': 'remote-sensing-geolocalization-scene',
  rsgeo: 'remote-sensing-geolocalization-scene',
  geolocalization: 'remote-sensing-geolocalization-scene',
  cvgl: 'remote-sensing-geolocalization-scene',
  'satellite-image-time-series-agriculture': 'satellite-image-time-series-agriculture',
  sits: 'satellite-image-time-series-agriculture',
  agriculture: 'satellite-image-time-series-agriculture',
  'quantitative-remote-sensing-retrieval': 'quantitative-remote-sensing-retrieval',
  qrs: 'quantitative-remote-sensing-retrieval',
  quantitative: 'quantitative-remote-sensing-retrieval',
  'satellite-video-uav-tracking': 'satellite-video-uav-tracking',
  rsvt: 'satellite-video-uav-tracking',
  tracking: 'satellite-video-uav-tracking',
  'weather-ocean-disaster-eo': 'weather-ocean-disaster-eo',
  rswod: 'weather-ocean-disaster-eo',
  weather: 'weather-ocean-disaster-eo',
  disaster: 'weather-ocean-disaster-eo',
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
