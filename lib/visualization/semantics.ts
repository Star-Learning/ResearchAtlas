import type { AtlasDomainSlug } from '@/lib/domains';
import type { PaperRole } from '@/lib/open-atlas';

export interface MethodFamilySpec {
  id: string;
  name: string;
  nameZh: string;
  color: string;
  pattern: RegExp;
}

export interface ExtraSemanticRelation {
  source: string;
  target: string;
  relationType:
    | 'EXTENDS'
    | 'IMPROVES'
    | 'CHALLENGES'
    | 'ADAPTS_FROM'
    | 'INSPIRED_BY'
    | 'OUTPERFORMS'
    | 'BENCHMARKS'
    | 'COMPARES_WITH'
    | 'SAME_FAMILY';
  deltaTag: string;
  deltaTagZh: string;
  evidence: string;
  evidenceSource: string;
}

export interface DeltaTagPair {
  en: string;
  zh: string;
  /** Optional refined relationType upgrade (e.g. DLinear OUTPERFORMS -> CHALLENGES) */
  overrideType?: ExtraSemanticRelation['relationType'];
}

export type ReadingStage =
  | 'foundation'
  | 'turning-point'
  | 'paradigm-leap'
  | 'frontier'
  | 'benchmark'
  | 'survey';

export interface CuratedReadingStop {
  shortTitle: string;
  stage: ReadingStage;
  whyRead: string;
  whyReadZh: string;
  deltaFromPrev?: string;
  deltaFromPrevZh?: string;
  /** Optional direction keyword hint so direction-specific tracks can match cleanly */
  directionHint?: string;
}

export const GENERIC_METHOD_FAMILIES: MethodFamilySpec[] = [
  {
    id: 'foundation-vlm',
    name: 'Foundation & VLM',
    nameZh: '基础大模型 / 视觉语言',
    color: '#f472b6',
    pattern: /foundation|vlm|llm|clip|\bsam\b|pre[- ]train|masked autoencoder|jepa|zero[- ]shot|open[- ]vocab/i,
  },
  {
    id: 'mamba-diff',
    name: 'Mamba & Diffusion',
    nameZh: 'Mamba / 扩散生成',
    color: '#fb923c',
    pattern: /\bmamba\b|state[- ]space|\bssm\b|diffusion|score[- ]based|generative|gaussian splatting|3dgs|nerf/i,
  },
  {
    id: 'transformer',
    name: 'Transformer / Attention',
    nameZh: 'Transformer 与注意力',
    color: '#a78bfa',
    pattern: /transformer|\bvit\b|swin|attention|detr|former\b/i,
  },
  {
    id: 'multimodal',
    name: 'Multimodal & Cross-Sensor',
    nameZh: '多模态与跨传感器融合',
    color: '#22d3ee',
    pattern: /multimodal|multi[- ]modal|cross[- ]modal|\bsar\b|lidar|thermal|infrared|fusion/i,
  },
  {
    id: 'graph-physics',
    name: 'Graph & Physics-Guided',
    nameZh: '图网络与物理机理引导',
    color: '#2dd4bf',
    pattern: /graph|\bgnn\b|\bgcn\b|physics|radiative|unfolding|bayesian|probabilistic|complex[- ]valued/i,
  },
  {
    id: 'temporal-seq',
    name: 'Spatio-Temporal & Sequence',
    nameZh: '时空序列与变化建模',
    color: '#34d399',
    pattern: /temporal|siamese|tracking|tracker|video|time[- ]series|recurrent|\brnn\b|\blstm\b/i,
  },
  {
    id: 'transfer-weak',
    name: 'Domain Transfer & Weak Sup',
    nameZh: '跨域泛化与弱/自监督',
    color: '#fbbf24',
    pattern: /domain|self[- ]supervised|semi[- ]supervised|weakly|few[- ]shot|contrastive|unsupervised/i,
  },
  {
    id: 'cnn-classical',
    name: 'CNN & Classical ML',
    nameZh: 'CNN 与经典特征方法',
    color: '#60a5fa',
    pattern: /.*/,
  },
];

/**
 * Clean, 8-family canonical method paradigms per domain.
 * Eliminates 1-paper method fragmentation and duplicate raw labels while powering
 * the Multi-Entity Heterogeneous Graph and Direction x Method Gap Matrix.
 */
export const DOMAIN_METHOD_FAMILIES: Partial<Record<AtlasDomainSlug, MethodFamilySpec[]>> = {
  'remote-sensing-image-segmentation': [
    {
      id: 'vlm-ov',
      name: 'VLM & Open-Vocab',
      nameZh: '视觉语言 / 开放词汇',
      color: '#f472b6',
      pattern:
        /open[- ]vocab|open[- ]set|vision[- ]language|referring|zero[- ]shot|\bclip\b|segearth|rmsin|freemix|changeclip|remoteclip|text[- ]guided/i,
    },
    {
      id: 'mamba-ssm',
      name: 'Mamba / SSM',
      nameZh: 'Mamba / 状态空间',
      color: '#fb923c',
      pattern: /\bmamba\b|state[- ]space|\bssm\b|vmamba|changemamba|rs-mamba/i,
    },
    {
      id: 'foundation-sam',
      name: 'Foundation & SAM',
      nameZh: '基础大模型 / SAM',
      color: '#2dd4bf',
      pattern:
        /foundation|\bsam\b|segment anything|promptable|rsprompter|satmae|scale-mae|ringmo|spectralgpt|skysense|crossearth|masked autoencoder|masked image|\bmim\b|pre[- ]train/i,
    },
    {
      id: 'domain-transfer',
      name: 'Domain Adaptation / DG',
      nameZh: '跨域自适应 / 泛化',
      color: '#fbbf24',
      pattern:
        /domain adaptation|domain generalization|cross[- ]domain|cross[- ]city|cross[- ]region|unsupervised adaptation|semi[- ]supervised|weakly[- ]supervised|self[- ]training|few[- ]shot/i,
    },
    {
      id: 'multimodal',
      name: 'Multimodal Fusion',
      nameZh: '多模态融合 (SAR/DSM)',
      color: '#22d3ee',
      pattern:
        /multimodal|multi[- ]modal|cross[- ]modal|\bsar\b|\bdsm\b|\blidar\b|beyond rgb|mcanet|mdl-rs|optical[- ]sar|multispectral|hyperspectral/i,
    },
    {
      id: 'change-siamese',
      name: 'Siamese & Change Modeling',
      nameZh: '孪生与时序变化建模',
      color: '#34d399',
      pattern:
        /siamese|change detection|bi[- ]temporal|bitemporal|dual[- ]temporal|stanet|fc-siam|\bbit\b|bi-srnet|temporal difference/i,
    },
    {
      id: 'transformer',
      name: 'Transformer / ViT',
      nameZh: 'Transformer / ViT',
      color: '#a78bfa',
      pattern:
        /transformer|swin|\bvit\b|segformer|unetformer|mask2former|setr|self[- ]attention|global[- ]local/i,
    },
    {
      id: 'cnn-attn',
      name: 'CNN & Multiscale Attention',
      nameZh: 'CNN 与多尺度注意力',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'remote-sensing-object-detection': [
    {
      id: 'weak-ovd',
      name: 'Weak / Open-Vocab',
      nameZh: '弱监督 / 开放词汇',
      color: '#f472b6',
      pattern:
        /open[- ]vocab|open[- ]world|zero[- ]shot|weakly[- ]supervised|point[- ]supervised|semi[- ]supervised|few[- ]shot|h2rbox|point2rbox|sood\b|castdet|lae-dino|\bclip\b|foundation/i,
    },
    {
      id: 'detr-transformer',
      name: 'DETR & Transformer',
      nameZh: 'DETR / Transformer',
      color: '#a78bfa',
      pattern:
        /detr\b|transformer|mamba|state[- ]space|\bvit\b|swin|query[- ]based|self[- ]attention|c2former/i,
    },
    {
      id: 'multimodal-sar',
      name: 'SAR & RGB-IR Fusion',
      nameZh: 'SAR / 红外多模态',
      color: '#22d3ee',
      pattern:
        /\bsar\b|synthetic aperture|rgb[- ]infrared|rgb[- ]t\b|infrared|multimodal|cross[- ]modal|ship detection|hrsid|ssdd|dronevehicle/i,
    },
    {
      id: 'gaussian-angle',
      name: 'Gaussian & Angle-Aware',
      nameZh: '高斯损失与角度表示',
      color: '#2dd4bf',
      pattern:
        /gaussian|wasserstein|kullback|kfiou|phase[- ]shift|circular smooth|angle|gwd\b|kld\b|csl\b|psc\b|nwd\b|rfla\b|gliding vertex|rotation[- ]equivariant|redet/i,
    },
    {
      id: 'large-kernel',
      name: 'Large-Kernel & Context',
      nameZh: '大核上下文骨干',
      color: '#fb923c',
      pattern: /large[- ]kernel|selective kernel|lsknet|pkinet|inception|context|receptive field/i,
    },
    {
      id: 'tiny-uav',
      name: 'Tiny / Dense & UAV',
      nameZh: '微小 / 密集与无人机',
      color: '#fbbf24',
      pattern:
        /tiny|small object|dense|uav\b|drone|visdrone|soda-a|clusdet|querydet|super[- ]resolution|feature pyramid|yolo/i,
    },
    {
      id: 'anchor-free',
      name: 'Anchor-Free & Point-Set',
      nameZh: '无锚框与点集表示',
      color: '#34d399',
      pattern: /anchor[- ]free|reppoints|point[- ]set|centernet|fcos|keypoint|tracking|tracker/i,
    },
    {
      id: 'rotated-cnn',
      name: 'Oriented R-CNN / RoI Align',
      nameZh: '旋转框 CNN / RoI 对齐',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'remote-sensing-vlm-foundation-models': [
    {
      id: 'mllm-agent',
      name: 'Geospatial MLLMs & Agents',
      nameZh: '遥感多模态大模型 / 智能体',
      color: '#f472b6',
      pattern:
        /multimodal large language|large vision[- ]language|\bmllm\b|\bllm\b|geochat|earthgpt|lhrs-bot|skyeye|earthdial|rsgpt|instruction|dialogue|agent|chat/i,
    },
    {
      id: 'eo-diffusion',
      name: 'EO Diffusion & Synthesis',
      nameZh: '遥感扩散生成与合成',
      color: '#fb923c',
      pattern: /diffusion|generation|synthesis|metaearth|diffusionsat|text[- ]to[- ]image|generative/i,
    },
    {
      id: 'rs-clip',
      name: 'RS-CLIP & Geo-Alignment',
      nameZh: '遥感 CLIP / 地理对齐',
      color: '#2dd4bf',
      pattern:
        /\bclip\b|remoteclip|georsclip|skyclip|satclip|geoclip|rs5m|skyscript|changeclip|open[- ]vocab|zero[- ]shot|retrieval/i,
    },
    {
      id: 'mim-gfm',
      name: 'MIM / JEPA Foundation',
      nameZh: '掩码预训练基础大模型',
      color: '#a78bfa',
      pattern:
        /masked autoencoder|masked image|\bmae\b|\bmim\b|jepa|satmae|scale-mae|croma|skysense|dofa|anysat|ringmo|spectralgpt|rvsa|foundation model/i,
    },
    {
      id: 'ssl-contrastive',
      name: 'Contrastive & Geo-SSL',
      nameZh: '地理对比自监督学习',
      color: '#22d3ee',
      pattern: /contrastive|self[- ]supervised|seco\b|gassl|seasonal|pre[- ]train|satlas/i,
    },
    {
      id: 'grounding-vqa',
      name: 'VQA & Visual Grounding',
      nameZh: '遥感问答与视觉定位',
      color: '#fbbf24',
      pattern: /\bvqa\b|rsvqa|earthvqa|grounding|rsvg|referring|localization|geo[- ]localization|university-1652/i,
    },
    {
      id: 'change-caption',
      name: 'Captioning & Change Desc',
      nameZh: '图像描述与变化描述',
      color: '#34d399',
      pattern: /caption|change description|rsicd|rsicc|chg2cap|summarization/i,
    },
    {
      id: 'general-vlm',
      name: 'Multi-Task Vision Backbones',
      nameZh: '多任务视觉骨干与基准',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'hyperspectral-image-analysis': [
    {
      id: 'spectral-fm',
      name: 'Spectral Foundation Models',
      nameZh: '高光谱基础大模型',
      color: '#f472b6',
      pattern:
        /foundation model|spectralgpt|hypersigma|pre[- ]train|masked autoencoder|self[- ]supervised/i,
    },
    {
      id: 'mamba-ssm',
      name: 'Mamba / State-Space',
      nameZh: 'Mamba / 状态空间',
      color: '#fb923c',
      pattern: /\bmamba\b|state[- ]space|\bssm\b|mambahsi/i,
    },
    {
      id: 'unfolding-diff',
      name: 'Unfolding & Diffusion (CASSI)',
      nameZh: '物理展开 / 扩散重构',
      color: '#22d3ee',
      pattern:
        /unfolding|diffusion|cassi|compressive|reconstruction|denoising|mst\b|dauhst|sert\b|qrnn|super[- ]resolution|fusformer|sspsr/i,
    },
    {
      id: 'multimodal-hsi',
      name: 'HSI + LiDAR / SAR Fusion',
      nameZh: '高光谱 + LiDAR 多源融合',
      color: '#2dd4bf',
      pattern: /lidar|multimodal|multi[- ]modal|cross[- ]modal|exvit|\bmft\b|fusion/i,
    },
    {
      id: 'fewshot-cd',
      name: 'Few-Shot & Cross-Scene',
      nameZh: '小样本与跨场景泛化',
      color: '#fbbf24',
      pattern: /few[- ]shot|cross[- ]scene|cross[- ]domain|domain adaptation|domain generalization|dcfsl|sdenet|meta[- ]learning/i,
    },
    {
      id: 'unmixing-ad',
      name: 'Unmixing & Anomaly Det',
      nameZh: '光谱解混与异常检测',
      color: '#34d399',
      pattern:
        /unmixing|endmember|abundance|anomaly|autoencoder|almm|cycu|pgmsu|deeptrans|auto-ad|gaed|gt-had|lrasr|getnet/i,
    },
    {
      id: 'spectral-vit-gnn',
      name: 'Spectral ViT & GNN',
      nameZh: '光谱 Transformer / 图网络',
      color: '#a78bfa',
      pattern:
        /transformer|spectralformer|ssftt|\bvit\b|attention|graph|\bgcn\b|\bgnn\b|minigcn|superpixel/i,
    },
    {
      id: 'spectral-cnn',
      name: '3D / Hybrid Spectral CNN',
      nameZh: '3D / 空谱卷积网络',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'remote-sensing-image-restoration-fusion': [
    {
      id: 'diff-mamba',
      name: 'Diffusion & Mamba',
      nameZh: '扩散模型与 Mamba',
      color: '#f472b6',
      pattern: /diffusion|score[- ]based|\bmamba\b|state[- ]space|pandiff|ediffsr|stfdiff|frequency-assisted/i,
    },
    {
      id: 'transformer-rest',
      name: 'Transformer & Multi-Scale',
      nameZh: 'Transformer 复原架构',
      color: '#a78bfa',
      pattern: /transformer|swin|\bvit\b|attention|transenet|glf-cr|tr-misr|ttst\b|multiaxis/i,
    },
    {
      id: 'ssl-unfolding',
      name: 'Self-Supervised & Unfolding',
      nameZh: '自监督与物理展开',
      color: '#2dd4bf',
      pattern:
        /self[- ]supervised|unsupervised|noise2noise|unfolding|physics|zero[- ]shot|sar2sar|merlin|blind|deep gradient/i,
    },
    {
      id: 'sar-cloud',
      name: 'SAR-Guided Cloud Removal',
      nameZh: '光学-SAR 协同去云',
      color: '#22d3ee',
      pattern: /cloud|dehazing|haze|dsen2-cr|uncrtaints|sen12ms|sar[- ]to[- ]optical|sar[- ]guided|all[- ]weather/i,
    },
    {
      id: 'registration',
      name: 'Cross-Modal Registration',
      nameZh: '多源异构影像配准',
      color: '#fbbf24',
      pattern: /registration|matching|descriptor|rift\b|cfog\b|os-sift|phase[- ]congruency|keypoint/i,
    },
    {
      id: 'multiframe-sr',
      name: 'Multi-Frame & GAN SR',
      nameZh: '多帧超分与对抗生成',
      color: '#fb923c',
      pattern: /multi[- ]frame|multi[- ]temporal|\bgan\b|adversarial|rams\b|highres-net|worldstrat|pan-gan|dadigan/i,
    },
    {
      id: 'detail-inj',
      name: 'Detail-Injection & Adaptive',
      nameZh: '细节注入与自适应滤波',
      color: '#34d399',
      pattern: /detail[- ]injection|adaptive|lagconv|fusionnet|pannet|pnn\b|pansharpening|lrtcfpan/i,
    },
    {
      id: 'cnn-rest',
      name: 'Residual & Spectral CNN',
      nameZh: '残差卷积与经典复原',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'time-series-forecasting': [
    {
      id: 'ts-foundation',
      name: 'TS Foundation & LLM',
      nameZh: '时序基础大模型 / LLM',
      color: '#f472b6',
      pattern:
        /foundation model|large time[- ]series|large language|\bllm\b|zero[- ]shot|timesfm|moirai|chronos|moment|timer|time-moe|sundial|visionts|units|one fits all|time-llm|gift-eval/i,
    },
    {
      id: 'mamba-ssm',
      name: 'Mamba / State-Space',
      nameZh: 'Mamba / 状态空间',
      color: '#fb923c',
      pattern: /\bmamba\b|state[- ]space|\bssm\b|s-mamba|time-ssm/i,
    },
    {
      id: 'prob-diff',
      name: 'Probabilistic & Diffusion',
      nameZh: '概率预测与扩散生成',
      color: '#22d3ee',
      pattern:
        /diffusion|score[- ]based|probabilistic|uncertainty|quantile|deepar|timegrad|csdi|tsdiff|diffusion-ts|conformal/i,
    },
    {
      id: 'nonstat-norm',
      name: 'Distribution Shift & Norm',
      nameZh: '非平稳归一化 / 漂移适配',
      color: '#fbbf24',
      pattern: /non[- ]stationary|revin|dish-ts|\bsan\b|distribution shift|normalization|stationar/i,
    },
    {
      id: 'spectral-freq',
      name: 'Spectral / Frequency & 2D',
      nameZh: '频域 / 傅里叶与 2D 周期',
      color: '#34d399',
      pattern: /fourier|frequency|spectral|wavelet|koopman|fedformer|timesnet|frets|fits\b|period/i,
    },
    {
      id: 'linear-mlp',
      name: 'Linear, MLP & Mixing',
      nameZh: '线性 / MLP 与多尺度混合',
      color: '#2dd4bf',
      pattern: /linear|dlinear|\bmlp\b|mixer|timemixer|softs|n[- ]beats|n[- ]hits|cyclenet|tsmixer|stid/i,
    },
    {
      id: 'st-gnn',
      name: 'Spatio-Temporal GNN',
      nameZh: '时空图神经网络',
      color: '#60a5fa',
      pattern:
        /graph|\bgnn\b|\bgcn\b|spatio[- ]temporal|traffic|dcrnn|stgcn|wavenet|mtgnn|agcrn|astgcn|stsgcn|gman|t-gcn|pdformer|staeformer|megacrn/i,
    },
    {
      id: 'ts-transformer',
      name: 'Transformer & Patch/Var',
      nameZh: 'Transformer / Patch / 倒置注意力',
      color: '#a78bfa',
      pattern: /transformer|attention|informer|autoformer|patchtst|itransformer|crossformer|tft\b|logtrans|timexer/i,
    },
    {
      id: 'rnn-classical',
      name: 'RNN, TCN & Classical',
      nameZh: 'RNN / TCN 与经典时序',
      color: '#94a3b8',
      pattern: /.*/,
    },
  ],

  'remote-sensing-change-detection': [
    {
      id: 'cd-foundation-vlm',
      name: 'SAM, VLM & Foundation CD',
      nameZh: 'SAM / 视觉语言变化大模型',
      color: '#f472b6',
      pattern: /\bsam\b|clip|vlm|foundation|prompt|changeclip|open[- ]vocab|zero[- ]shot|llm/i,
    },
    {
      id: 'cd-mamba',
      name: 'Mamba / State-Space CD',
      nameZh: 'Mamba 状态空间变化检测',
      color: '#fb923c',
      pattern: /\bmamba\b|state[- ]space|\bssm\b|changemamba|vmamba/i,
    },
    {
      id: 'cd-semantic',
      name: 'Semantic & Multi-Temporal CD',
      nameZh: '语义与多时相转移建模',
      color: '#2dd4bf',
      pattern: /semantic change|bi-srnet|second\b|multi[- ]temporal|from[- ]to|transition|time[- ]series/i,
    },
    {
      id: 'cd-multimodal',
      name: 'Heterogeneous / SAR–Opt CD',
      nameZh: '异构跨模态 (SAR/光学) 变化',
      color: '#22d3ee',
      pattern: /heterogeneous|\bsar\b|multimodal|cross[- ]modal|all[- ]weather|multisensor/i,
    },
    {
      id: 'cd-weak-unsup',
      name: 'Weak / Self-Supervised CD',
      nameZh: '弱监督 / 无监督变化检测',
      color: '#fbbf24',
      pattern: /unsupervised|self[- ]supervised|weakly|semi[- ]supervised|domain adaptation|pseudo/i,
    },
    {
      id: 'cd-transformer',
      name: 'Transformer & Token CD',
      nameZh: 'Transformer 与语义 Token',
      color: '#a78bfa',
      pattern: /transformer|swin|\bvit\b|\bbit\b|changeformer|transunet|swinsunet|self[- ]attention/i,
    },
    {
      id: 'cd-attn-dense',
      name: 'Attention & Nested UNet',
      nameZh: '注意力与密集嵌套 UNet',
      color: '#34d399',
      pattern: /attention|stanet|snunet|dsifn|nested|dense|multiscale/i,
    },
    {
      id: 'cd-siamese-cnn',
      name: 'Siamese & Early CNN CD',
      nameZh: '孪生差分卷积基线',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'remote-sensing-3d-photogrammetry-lidar': [
    {
      id: '3d-gs',
      name: '3D Gaussian Splatting',
      nameZh: '3D 高斯泼溅 (3DGS)',
      color: '#f472b6',
      pattern: /gaussian splatting|3dgs|citygaussian|vastgaussian|splat/i,
    },
    {
      id: '3d-nerf',
      name: 'Satellite & City NeRF',
      nameZh: '卫星与城市级 NeRF',
      color: '#fb923c',
      pattern: /nerf|neural radiance|sat-nerf|s-nerf|mega-nerf|bungeenerf|shadow/i,
    },
    {
      id: '3d-mvs',
      name: 'Stereo / Satellite MVS',
      nameZh: '卫星立体与多视图重建 (MVS)',
      color: '#22d3ee',
      pattern: /\bmvs\b|satmvs|stereo|photogrammetry|rpc\b|dsm\b|elevation|height estimation|bundle/i,
    },
    {
      id: '3d-transformer',
      name: 'Point Transformer & Fusion',
      nameZh: '点云 Transformer 与多源融合',
      color: '#a78bfa',
      pattern: /transformer|transfusion|attention|multimodal|fusion|foundation/i,
    },
    {
      id: '3d-point-seg',
      name: 'Large-Scale Point Cloud Seg',
      nameZh: '大场景点云语义分割',
      color: '#2dd4bf',
      pattern: /randla|pointnet|kpconv|cylindrical|voxel|sparse|octree|semantickitti|semantic segmentation/i,
    },
    {
      id: '3d-uav-tls',
      name: 'UAV & Forest/Urban LiDAR',
      nameZh: '无人机与林地/城市激光雷达',
      color: '#34d399',
      pattern: /lidar|als\b|tls\b|terrestrial|canopy|tree|uav|building reconstruction|mesh/i,
    },
    {
      id: '3d-classical',
      name: 'Geometric & Classical 3D',
      nameZh: '几何建模与经典摄影测量',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'sar-polsar-insar-intelligence': [
    {
      id: 'sar-fm-ssl',
      name: 'SAR Foundation & SSL',
      nameZh: 'SAR 基础大模型 / 自监督',
      color: '#f472b6',
      pattern: /foundation|saratr-x|sar-jepa|self[- ]supervised|contrastive|masked|pre[- ]train|zero[- ]shot|few[- ]shot/i,
    },
    {
      id: 'sar-complex',
      name: 'Complex-Valued & PolSAR',
      nameZh: '复数网络与极化 SAR',
      color: '#a78bfa',
      pattern: /complex[- ]valued|cv-cnn|polsar|polarimetric|coherency|scattering|quaternion/i,
    },
    {
      id: 'sar-insar',
      name: 'InSAR Phase & Deformation',
      nameZh: 'InSAR 相位解缠与形变监测',
      color: '#22d3ee',
      pattern: /insar|interferometric|phase unwrapping|deformation|subsidence|d-insar/i,
    },
    {
      id: 'sar-physics',
      name: 'Physics-Guided & Scattering',
      nameZh: '散射机理与物理引导',
      color: '#2dd4bf',
      pattern: /physics|scattering center|attributed|electromagnetic|domain adaptation|simulation/i,
    },
    {
      id: 'sar-ship-det',
      name: 'SAR Ship & Target Detection',
      nameZh: 'SAR 舰船与目标检测',
      color: '#fb923c',
      pattern: /ship|opensarship|detection|yolo|rotated|oriented|cfar/i,
    },
    {
      id: 'sar-atr',
      name: 'SAR-ATR Recognition',
      nameZh: 'SAR 自动目标识别 (ATR)',
      color: '#fbbf24',
      pattern: /\batr\b|mstar|a-convnet|msfa-sar|hdanet|recognition|target classification/i,
    },
    {
      id: 'sar-cnn',
      name: 'SAR CNN & Time-Series',
      nameZh: 'SAR 卷积与时序分析',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'remote-sensing-geolocalization-scene': [
    {
      id: 'geo-contrastive',
      name: 'Contrastive & Hard-Neg CVGL',
      nameZh: '对比学习与跨视角定位',
      color: '#f472b6',
      pattern: /sample4geo|contrastive|symmetric|infonce|clip|foundation|zero[- ]shot|open[- ]vocab/i,
    },
    {
      id: 'geo-transformer',
      name: 'Geo-Transformer & Attention',
      nameZh: '跨视角 Transformer / 注意力',
      color: '#a78bfa',
      pattern: /transformer|transgeo|l2ltr|attention|safa\b|vit\b|swin/i,
    },
    {
      id: 'geo-uav-drone',
      name: 'Drone–Satellite Matching',
      nameZh: '无人机-卫星跨视角匹配',
      color: '#2dd4bf',
      pattern: /uav|drone|university-1652|cross[- ]view|geo[- ]localization|cvm-net|dsm\b|polar/i,
    },
    {
      id: 'geo-retrieval',
      name: 'Scene Retrieval & Hashing',
      nameZh: '遥感图像检索与哈希',
      color: '#22d3ee',
      pattern: /retrieval|hashing|metric learning|triplet|cross[- ]modal/i,
    },
    {
      id: 'geo-multilabel',
      name: 'Multi-Label & Graph Scene',
      nameZh: '多标签与图场景分类',
      color: '#fbbf24',
      pattern: /multi[- ]label|bigearthnet|graph|\bgcn\b|few[- ]shot|domain/i,
    },
    {
      id: 'geo-cnn',
      name: 'Deep Scene CNN & Benchmarks',
      nameZh: '深度场景分类与基准',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'satellite-image-time-series-agriculture': [
    {
      id: 'sits-foundation',
      name: 'SITS Foundation & SSL',
      nameZh: '时序卫星基础模型 / 自监督',
      color: '#f472b6',
      pattern: /foundation|presto|self[- ]supervised|masked|contrastive|pre[- ]train|zero[- ]shot/i,
    },
    {
      id: 'sits-transformer',
      name: 'Temporal Attention (TAE/TSViT)',
      nameZh: '时序注意力 (U-TAE / TSViT)',
      color: '#a78bfa',
      pattern: /tae\b|u-tae|l-tae|tsvit|transformer|attention|pastis/i,
    },
    {
      id: 'sits-multimodal',
      name: 'Optical + SAR Fusion SITS',
      nameZh: '光学 + SAR 时序融合',
      color: '#22d3ee',
      pattern: /\bsar\b|sentinel-1|polarimetric|pastis-r|multimodal|fusion|cloud/i,
    },
    {
      id: 'sits-yield-pheno',
      name: 'Crop Yield & Phenology',
      nameZh: '作物估产与物候监测',
      color: '#2dd4bf',
      pattern: /yield|phenology|in[- ]season|early crop|growth|agriculture|irrigation|drought/i,
    },
    {
      id: 'sits-temporal-cnn',
      name: 'TempCNN & Recurrent SITS',
      nameZh: '1D 时序卷积与 RNN/LSTM',
      color: '#34d399',
      pattern: /tempcnn|1d[- ]cnn|lstm|rnn|gru|convlstm|recurrent|tcn/i,
    },
    {
      id: 'sits-classical',
      name: 'Random Forest & Classical EO',
      nameZh: '随机森林与经典植被指数',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'quantitative-remote-sensing-retrieval': [
    {
      id: 'qrs-physics-hybrid',
      name: 'Physics-Guided & RTM Hybrid',
      nameZh: '物理辐射传输与混合模型',
      color: '#f472b6',
      pattern: /physics|prosail|rtm|radiative transfer|hybrid|invert|mechanistic|differentiable/i,
    },
    {
      id: 'qrs-canopy-carbon',
      name: 'Canopy Height & Biomass (GEDI)',
      nameZh: '冠层高度与碳储量反演',
      color: '#2dd4bf',
      pattern: /canopy|biomass|agb\b|gedi|carbon|forest|lidar|height/i,
    },
    {
      id: 'qrs-soil-hydro',
      name: 'Soil Moisture & Hydrology',
      nameZh: '土壤水分与水文参量',
      color: '#22d3ee',
      pattern: /soil moisture|smap|evapotranspiration|flux|water|snow|cryosphere|albedo/i,
    },
    {
      id: 'qrs-thermal-atmo',
      name: 'LST, Radiation & Atmosphere',
      nameZh: '地表温度 / 辐射与大气',
      color: '#fb923c',
      pattern: /\blst\b|temperature|thermal|aerosol|pm2\.5|ozone|radiation|emissivity|atmosphere/i,
    },
    {
      id: 'qrs-deep-dl',
      name: 'Deep Learning & Transformer',
      nameZh: '深度网络与基础模型反演',
      color: '#a78bfa',
      pattern: /transformer|foundation|deep learning|cnn|resnet|unet|attention|gnn/i,
    },
    {
      id: 'qrs-ml-classical',
      name: 'Ensemble ML & Empirical',
      nameZh: '集成学习与经验反演',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'satellite-video-uav-tracking': [
    {
      id: 'trk-foundation-da',
      name: 'SAM, Domain Adapt & Night',
      nameZh: '大模型 / 夜间跨域追踪',
      color: '#f472b6',
      pattern: /\bsam\b|sam-da|night|dark|domain adaptation|foundation|vlm|prompt|open[- ]vocab/i,
    },
    {
      id: 'trk-transformer',
      name: 'ViT & Temporal Context Track',
      nameZh: 'Transformer 时序上下文追踪',
      color: '#a78bfa',
      pattern: /transformer|hift|tctrack|avtrack|vit\b|attention|temporal context/i,
    },
    {
      id: 'trk-rgbt',
      name: 'RGB-Thermal / Multimodal Track',
      nameZh: '可见光-红外多模态追踪',
      color: '#22d3ee',
      pattern: /thermal|rgb-t|infrared|multimodal|fusion|cross[- ]modal/i,
    },
    {
      id: 'trk-sat-video',
      name: 'Satellite Video Tiny MOT',
      nameZh: '卫星视频微小多目标追踪',
      color: '#2dd4bf',
      pattern: /satellite video|jilin|moving object|mot\b|multi[- ]object|vehicle tracking|tiny/i,
    },
    {
      id: 'trk-siamese',
      name: 'Siamese & Anchor-Free Track',
      nameZh: '孪生网络单目标追踪',
      color: '#fb923c',
      pattern: /siamese|siam|anchor[- ]free|lightweight|efficient|real[- ]time/i,
    },
    {
      id: 'trk-dcf',
      name: 'Correlation Filters (DCF)',
      nameZh: '相关滤波与经典无人机追踪',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],

  'weather-ocean-disaster-eo': [
    {
      id: 'wod-foundation',
      name: 'Earth/Weather Foundation',
      nameZh: '气象与地球系统基础大模型',
      color: '#f472b6',
      pattern: /aurora|climax|pangu|fourcastnet|foundation|fuxi|fengwu|earth[- ]system/i,
    },
    {
      id: 'wod-prob-diff',
      name: 'Probabilistic & Diffusion',
      nameZh: '概率集合与扩散气象生成',
      color: '#fb923c',
      pattern: /gencast|diffusion|dgmr|probabilistic|ensemble|nowcasting|generative|neuralgcm/i,
    },
    {
      id: 'wod-gnn',
      name: 'Mesh Graph Weather (GraphCast)',
      nameZh: '网格图神经气象预测',
      color: '#a78bfa',
      pattern: /graphcast|graph|\bgnn\b|mesh|icosahedral|spherical/i,
    },
    {
      id: 'wod-disaster',
      name: 'Flood, Wildfire & Disaster',
      nameZh: '洪水 / 野火与灾害应急解译',
      color: '#2dd4bf',
      pattern: /flood|wildfire|fire|burn|landslide|earthquake|disaster|damage|cyclone|hurricane|typhoon/i,
    },
    {
      id: 'wod-ocean',
      name: 'Ocean, Sea-Ice & SST',
      nameZh: '海洋遥感 / 海冰与海表温度',
      color: '#22d3ee',
      pattern: /ocean|sea ice|sst\b|chlorophyll|eddy|wave|coastal|marine|oil spill/i,
    },
    {
      id: 'wod-physics-sat',
      name: 'Satellite Retrieval & Physics',
      nameZh: '卫星观测反演与物理数值',
      color: '#60a5fa',
      pattern: /.*/,
    },
  ],
};

export function getDomainMethodFamilies(domainSlug: AtlasDomainSlug): MethodFamilySpec[] {
  return DOMAIN_METHOD_FAMILIES[domainSlug] || GENERIC_METHOD_FAMILIES;
}

export function classifyMethodFamily(
  domainSlug: AtlasDomainSlug,
  paper: {
    title?: string | null;
    shortTitle?: string | null;
    method?: string | null;
    keywords?: string[] | null;
  },
): MethodFamilySpec {
  const families = getDomainMethodFamilies(domainSlug);
  const hay = [
    paper.method,
    paper.shortTitle,
    paper.title,
    ...(paper.keywords || []),
  ]
    .filter(Boolean)
    .join(' ');
  return families.find((f) => f.pattern.test(hay)) || families[families.length - 1];
}

const KNOWN_FOUNDATION_SHORTS = new Set([
  'U-Net',
  'FCN',
  'DeepLab',
  'DeepLabv3+',
  'PSPNet',
  'SAM',
  'SETR',
  'SegFormer',
  'Mask2Former',
  'SatMAE',
  'Scale-MAE',
  'RingMo',
  'SpectralGPT',
  'RemoteCLIP',
  'SkySense',
  'DOFA',
  'AnySat',
  'CROMA',
  'GASSL',
  'SeCo',
  'RVSA',
  'HyperSIGMA',
  'Informer',
  'Autoformer',
  'DLinear',
  'PatchTST',
  'iTransformer',
  'TimesNet',
  'TimesFM',
  'Moirai',
  'Chronos',
  'MOMENT',
  'Timer',
  'Time-MoE',
  'One Fits All',
  'DCRNN',
  'STGCN',
  'DeepAR',
  'N-BEATS',
  'RevIN',
  'RoI Transformer',
  'Oriented R-CNN',
  'LSKNet',
  'SSRN',
  'SpectralFormer',
  'PNN',
  'PanNet',
  'DSen2-CR',
  'Sat-NeRF',
  'CityGaussian',
  'RandLA-Net',
  'PointNet++',
  'A-ConvNets',
  'SARATR-X',
  'CV-CNN (PolSAR)',
  'PhaseNet 2.0',
  'BIT',
  'ChangeFormer',
  'ChangeMamba',
  'AnyChange',
  'Sample4Geo',
  'TransGeo',
  'SAFA',
  'U-TAE / PASTIS',
  'TSViT',
  'Physics-Aware Earth DL',
  'Global Canopy Height',
  'Pangu-Weather',
  'GraphCast',
  'GenCast',
  'Aurora',
  'FourCastNet',
  'DGMR',
  'HiFT',
  'TCTrack',
  'AutoTrack',
]);

export function classifyPaperRole(paper: {
  title?: string | null;
  shortTitle?: string | null;
  paperType?: string | null;
  citationCount?: number | null;
  directionIds?: string[] | null;
  datasetIds?: string[] | null;
  isDatasetIntro?: boolean;
}): PaperRole {
  const pt = (paper.paperType || '').toLowerCase();
  const title = (paper.title || '').toLowerCase();
  const shortT = (paper.shortTitle || '').trim();

  if (
    pt === 'survey' ||
    pt === 'review' ||
    /\b(survey|review|overview|progress and prospects|comprehensive study)\b/i.test(title)
  ) {
    return 'survey';
  }
  if (
    pt.includes('benchmark') ||
    pt.includes('dataset') ||
    paper.isDatasetIntro ||
    /\b(benchmark|dataset|corpus|archive|leaderboard|evaluation suite)\b/i.test(title)
  ) {
    return 'dataset';
  }
  if (
    KNOWN_FOUNDATION_SHORTS.has(shortT) ||
    (paper.citationCount || 0) >= 4000 ||
    /\bfoundation model\b/i.test(title)
  ) {
    return 'foundation';
  }
  return 'method';
}

/**
 * Curated concise breakthrough Delta Tags ("what pain point was solved?")
 * keyed by `source|target` shortTitle pairs.
 */
export const CURATED_DELTA_TAGS: Record<string, DeltaTagPair> = {
  // RS Image Segmentation
  'DeepLabv3+|DeepLab': { en: 'Encoder–Decoder + ASPP', zh: '编解码锐化边界' },
  'DeepLab|FCN': { en: 'Atrous Conv + CRF', zh: '空洞卷积控分辨率' },
  'U-Net|FCN': { en: 'Symmetric Skip Paths', zh: '对称跳连恢复细节' },
  'PSPNet|FCN': { en: 'Pyramid Global Pooling', zh: '金字塔全局上下文' },
  'FC-Siam|U-Net': { en: 'Siamese Bi-Temporal Diff', zh: '孪生双时相差分' },
  'SegFormer|SETR': { en: 'Hierarchical MiT + MLP', zh: '分层无位置编码MLP' },
  'UNetFormer|U-Net': { en: 'CNN Enc + Global-Local ViT', zh: '轻量CNN+全局局部ViT' },
  'UNetFormer|SegFormer': { en: 'Real-Time RS Urban Parsing', zh: '实时遥感城市场景' },
  'Mask2Former|SegFormer': { en: 'Masked Cross-Attention', zh: '掩码交叉注意力统一分割' },
  'BIT|FC-Siam': { en: 'Compact Semantic Tokens', zh: '语义Token时空交互' },
  'BIT|STANet': { en: 'Token Attention Efficiency', zh: '低开销高效变化检测' },
  'Scale-MAE|SatMAE': { en: 'GSD Scale-Aware Encoding', zh: '分辨率感知多尺度MAE' },
  'RingMo|SatMAE': { en: 'RS Patch-Incomplete MIM', zh: '遥感小目标保留掩码' },
  'SpectralGPT|SatMAE': { en: '3D Spectral-Spatial MAE', zh: '3D空谱渐进基础模型' },
  'RSPrompter|SAM': {
    en: 'Auto Semantic Prompting',
    zh: 'SAM遥感自动提示适配',
    overrideType: 'ADAPTS_FROM',
  },
  'CrossEarth|RingMo': { en: '28-Setting RS Domain Gen', zh: '跨区域/传感器泛化' },
  'CrossEarth|Scale-MAE': { en: 'Earth-Style Augmentation', zh: '地球风格增强跨域泛化' },
  'OpenEarthMap-SAR|OpenEarthMap': { en: 'Optical → X-Band SAR', zh: '跨传感器SAR扩展' },
  'OpenEarthMap|LoveDA': { en: 'Global 97-Region Scale', zh: '全球97区跨域基准' },
  'SegEarth-OV|OpenEarthMap': { en: 'Training-Free Open-Vocab', zh: '免训练开放词汇分割' },
  'FreeMix|SegEarth-OV': { en: 'Open-Vocab Domain Gen', zh: '开放词汇跨域泛化' },
  'RMSIN|SegEarth-OV': { en: 'Rotated Referring Masks', zh: '文本指代旋转掩码' },
  'MCANet|Beyond RGB': { en: 'Joint Optical–SAR Fusion', zh: '光学-SAR联合土地利用' },
  'Bi-SRNet|FC-Siam': { en: 'Binary → Semantic Change', zh: '双时相语义转移建模' },

  // Time Series Forecasting
  'Autoformer|Informer': { en: 'Series Decomposition + AutoCorr', zh: '序列分解替代点注意力' },
  'FEDformer|Autoformer': { en: 'O(L) Fourier/Wavelet Attn', zh: 'O(L)频域增强分解' },
  'DLinear|Informer': {
    en: 'Challenges Transformer Efficacy',
    zh: '质疑复杂Transformer有效性',
    overrideType: 'CHALLENGES',
  },
  'DLinear|Autoformer': {
    en: 'Simple Linear Beats Complex ViT',
    zh: '极简线性挑战分解注意力',
    overrideType: 'CHALLENGES',
  },
  'PatchTST|DLinear': { en: 'Patching + Channel-Indep', zh: '子序列Patch重振ViT' },
  'PatchTST|FEDformer': { en: 'Patched Token Efficiency', zh: 'Patch化大幅降MSE' },
  'Crossformer|PatchTST': { en: 'Two-Stage Cross-Variate', zh: '跨变量二维注意力' },
  'iTransformer|PatchTST': { en: 'Inverted Variate Tokens', zh: '倒置变量Token建模' },
  'iTransformer|Crossformer': { en: 'Vanilla Attn on Variates', zh: '原生注意力高效跨变量' },
  'TimesNet|Autoformer': { en: '1D → 2D Multi-Period', zh: '1D转2D多周期卷积' },
  'TimeMixer|TimesNet': { en: 'Multi-Scale Past/Future Mix', zh: '多尺度解耦MLP混合' },
  'TimeMixer|PatchTST': { en: 'Pure MLP Multi-Scale Mixing', zh: '纯MLP超越PatchTST' },
  'SOFTS|iTransformer': { en: 'O(N) Centralized STAR', zh: 'O(N)星型中心融合' },
  'N-HiTS|N-BEATS': { en: 'Multi-Rate Hierarchical Interp', zh: '多速率分层插值' },
  'Non-stationary Transformers|RevIN': { en: 'De-Stationary Attention', zh: '去平稳注意力恢复动态' },
  'Dish-TS|RevIN': { en: 'Intra/Inter Space Shift', zh: '分离回看与预测偏移' },
  'SAN|RevIN': { en: 'Slice-Level Dynamic Norm', zh: '切片级动态归一化' },
  'Graph WaveNet|DCRNN': { en: 'Self-Adaptive Adjacency', zh: '自适应邻接矩阵学习' },
  'Graph WaveNet|STGCN': { en: 'Latent Graph Discovery', zh: '摆脱固定先验图结构' },
  'MTGNN|Graph WaveNet': { en: 'General Multivariate GNN', zh: '通用多变量图学习' },
  'AGCRN|DCRNN': { en: 'Node-Adaptive Parameters', zh: '节点自适应参数学习' },
  'PDFormer|GMAN': { en: 'Propagation-Delay Aware', zh: '显式交通传播时延建模' },
  'STAEformer|STID': { en: 'Adaptive ST Embeddings', zh: '自适应时空嵌入' },
  'CSDI|TimeGrad': { en: 'Non-Autoregressive Diffusion', zh: '非自回归条件扩散' },
  'Diffusion-TS|CSDI': { en: 'Interpretable Fourier Diff', zh: '可解释趋势频域扩散' },
  'Time-LLM|One Fits All': { en: 'Text-Prototype Reprogramming', zh: '文本原型重编程冻结LLM' },
  'TimesFM|PatchTST': { en: '100B-Pt Zero-Shot Decoder', zh: '千亿点零样本基础模型' },
  'Moirai|PatchTST': { en: 'Any-Variate Multi-Patch', zh: '任意变量通用基础模型' },
  'Chronos|DeepAR': { en: 'Discrete Bin Language Model', zh: '离散词表语言模型预测' },
  'Timer|TimesFM': { en: 'Unified Generative Pretrain', zh: '统一生成式时序底座' },
  'Time-MoE|TimesFM': { en: '2.4B Sparse MoE Scaling', zh: '24亿稀疏MoE扩展' },
  'GIFT-Eval|Monash Archive': { en: 'Leakage-Free Zero-Shot Eval', zh: '无泄漏零样本统一评测' },
  'TFB|Informer': { en: 'Audits Drop-Last Leakage', zh: '纠偏LTSF评测泄漏' },

  // RS Object Detection
  'DOTA-v2.0|DOTA': { en: '1.79M Oriented Instances', zh: '百万级微小旋转框基准' },
  'RoI Transformer|DOTA': { en: 'RRoI Learner & Warping', zh: '水平转旋转RoI对齐' },
  'Oriented R-CNN|RoI Transformer': { en: 'Fast 6-Param Oriented RPN', zh: '极简高效旋转RPN' },
  'ReDet|RoI Transformer': { en: 'Rotation-Equivariant Conv', zh: '旋转等变特征提取' },
  'S2A-Net|R3Det': { en: 'AlignConv + Active Filters', zh: '对齐卷积解特征错位' },
  'R3Det|SCRDet': { en: 'Feature Refinement Module', zh: '特征精炼单阶段旋转' },
  'Gliding Vertex|DOTA': { en: '4-Vertex Gliding Offsets', zh: '顶点滑动避角度突变' },
  'CSL|SCRDet': { en: 'Circular Smooth Angle Cls', zh: '环形标签分类解周期性' },
  'GWD|CSL': { en: '2D Gaussian Wasserstein', zh: '2D高斯分布统一边界损失' },
  'KLD|GWD': { en: 'Scale-Invariant KL Loss', zh: '尺度不变KL散度损失' },
  'KFIoU|KLD': { en: 'Kalman SkewIoU Approx', zh: '卡尔曼滤波近似SkewIoU' },
  'PSC|CSL': { en: 'Continuous Phase-Shift Code', zh: '连续相移编码消量化误差' },
  'Oriented RepPoints|S2A-Net': { en: 'Adaptive Point-Set Rep', zh: '自适应点集取代锚框' },
  'LSKNet|Oriented R-CNN': { en: 'Dynamic Large Selective Kernel', zh: '动态大核场景上下文' },
  'PKINet|LSKNet': { en: 'Multi-Scale Parallel Inception', zh: '多尺度并行深度核' },
  'AO2-DETR|Oriented R-CNN': { en: 'End-to-End Oriented Queries', zh: '端到端旋转DETR查询' },
  'ARS-DETR|AO2-DETR': { en: 'Aspect-Ratio Sensitive Attn', zh: '长宽比敏感旋转注意力' },
  'H2RBox|Oriented R-CNN': { en: 'HBB-Only Weak Supervision', zh: '仅水平框弱监督学旋转' },
  'H2RBox-v2|H2RBox': { en: 'Reflection Symmetry Angle', zh: '镜像对称自监督学角度' },
  'Point2RBox|H2RBox-v2': { en: 'Single-Point Supervision', zh: '单点标注学习旋转框' },
  'SOOD|Oriented R-CNN': { en: 'Semi-Supervised Orientation', zh: '半监督方向一致正则' },
  'QueryDet|ClusDet': { en: 'Cascaded Sparse Queries', zh: '稀疏查询加速小目标' },
  'C2Former|DroneVehicle': { en: 'Cross-Modal RGB-IR Align', zh: '跨模态RGB-红外对齐' },
  'LAE-DINO|CastDet': { en: '1M-Inst Open-Vocab Aerial', zh: '百万实例开放词汇检测' },

  // RS VLM & Foundation Models
  'SatMAE|GASSL': { en: 'Temporal/Spectral MAE', zh: '时空光谱分组MAE预训练' },
  'CROMA|SatMAE': { en: 'SAR–Optical Contrastive+MAE', zh: 'SAR-光学对比+重建融合' },
  'SkySense|CROMA': { en: '2.06B Multi-Modal Geo-FM', zh: '20亿多模态时空大模型' },
  'DOFA|SatMAE': { en: 'Wavelength Dynamic Hypernet', zh: '波长自适应通用传感器' },
  'AnySat|DOFA': { en: 'Scale-Adaptive JEPA', zh: '任意尺度与模态JEPA' },
  'RemoteCLIP|RSICD': { en: 'Unified RS Image–Text CLIP', zh: '首个遥感统一图文CLIP' },
  'RS5M|RemoteCLIP': { en: '5M-Pair GeoRSCLIP Scale', zh: '500万图文对大规模对齐' },
  'SkyScript|RemoteCLIP': { en: '2.6M OSM-Tagged Semantics', zh: 'OSM语义丰富图文预训练' },
  'SatCLIP|GeoCLIP': { en: 'Sentinel-2 Global Location', zh: '卫星全球经纬度对比编码' },
  'GeoChat|RSGPT': { en: 'Grounded Multi-Turn MLLM', zh: '区域定位多轮遥感对话' },
  'EarthGPT|GeoChat': { en: 'Optical + SAR + IR MLLM', zh: '多传感器统一遥感MLLM' },
  'LHRS-Bot|GeoChat': { en: 'Multi-Level Curriculum Align', zh: '多级渐进式图文对齐' },
  'EarthDial|EarthGPT': { en: '11M Multi-Sensor Dialogues', zh: '千万级多模态时序对话' },
  'VRSBench|GeoChat': { en: 'Human-Verified MLLM Audit', zh: '人工核验遥感MLLM基准' },
  'EarthVQA|RSVQA': { en: 'Relational Scene Reasoning', zh: '复杂关系语义问答' },
  'DIOR-RSVG|RSVQA': { en: 'Global QA → Box Grounding', zh: '自然语言目标精确定位' },
  'RSICCFormer|RSICD': { en: 'Bi-Temporal Change Caption', zh: '双时相变化描述Transformer' },
  'Chg2Cap|RSICCFormer': { en: 'Attentive Change Encoder', zh: '分层注意力变化描述' },
  'DiffusionSat|fMoW': { en: 'Metadata-Conditioned Diff', zh: '时空元数据可控卫星扩散' },
  'MetaEarth|DiffusionSat': { en: 'Unbounded Resolution Cascade', zh: '递归自级联任意分辨率生成' },

  // Hyperspectral
  'HybridSN|SSRN': { en: '3D + 2D Hybrid Efficiency', zh: '3D+2D混合降参提效' },
  'MiniGCN|SSRN': { en: 'Out-of-Sample Mini-Batch GCN', zh: '小批量图卷积泛化推理' },
  'SpectralFormer|MiniGCN': { en: 'Group-Wise Spectral ViT', zh: '分组光谱嵌入Transformer' },
  'SSFTT|SpectralFormer': { en: 'Gaussian Spectral-Spatial Tok', zh: '高斯加权空谱Token化' },
  'MambaHSI|SpectralFormer': { en: 'O(N) Whole-Image Mamba', zh: '整图线性复杂度Mamba' },
  'ExViT|SpectralFormer': { en: 'Parallel Multimodal ViT', zh: '多模态并行交叉融合ViT' },
  'MFT|ExViT': { en: 'Cross-Patch LiDAR Token Guide', zh: 'LiDAR辅助Token引导' },
  'SpectralGPT|SpectralFormer': { en: '3D Progressive Spectral FM', zh: '3D渐进高光谱基础大模型' },
  'HyperSIGMA|SpectralGPT': { en: '1B+ Sparse Sampling Attn', zh: '十亿参数稀疏采样大模型' },
  'SDEnet|DCFSL': { en: 'Single-Source Domain Gen', zh: '免目标域单源跨场景泛化' },
  'CyCU-Net|ALMM': { en: 'Cycle-Consistency Unmixing', zh: '循环一致自编码解混' },
  'PGMSU|ALMM': { en: 'Probabilistic Endmember Var', zh: '概率变分端元变异建模' },
  'DeepTrans|CyCU-Net': { en: 'Transformer Blind Unmixing', zh: '自注意力全局光谱解混' },
  'Auto-AD|LRASR': { en: 'Self-Sup Autoencoder HAD', zh: '自编码替代高开销低秩' },
  'GAED|Auto-AD': { en: 'Guided Spectral Feedback', zh: '光谱相似引导防过重建' },
  'GT-HAD|GAED': { en: 'Gated Transformer Anomaly', zh: '门控注意力解耦背景异常' },
  'Fusformer|SSR-Net': { en: 'Global Attention HSI–MSI', zh: 'Transformer全局空谱融合' },
  'MST++|MST': { en: 'Multi-Stage Spectral Attn', zh: '多阶段光谱自注意力重构' },
  'DAUHST|MST': { en: 'Degradation-Aware Unfolding', zh: '退化感知物理展开重构' },
  'SERT|QRNN3D': { en: 'Spectral Enhanced Rectangle', zh: '矩形窗口光谱去噪ViT' },

  // RS Restoration & Fusion
  'PanNet|PNN': { en: 'High-Pass Residual Skip', zh: '高频残差注入保光谱' },
  'FusionNet|PanNet': { en: 'Linear Detail Difference', zh: '线性细节差直接注入' },
  'LagConv|FusionNet': { en: 'Local-Context Adaptive Kernel', zh: '局部自适应动态卷积核' },
  'PanDiff|FusionNet': { en: 'Conditional Diffusion Pan', zh: '条件扩散全色锐化' },
  'PanCollection|FusionNet': { en: 'Unified Multi-Sensor Bench', zh: '多星统一锐化基准' },
  'TransENet|LGCNet': { en: 'Multi-Stage Transformer SR', zh: '多阶段Transformer遥感超分' },
  'EDiffSR|TransENet': { en: 'Efficient Conditional Diff SR', zh: '高效先验条件扩散超分' },
  'RAMS|HighRes-net': { en: '3D Residual Frame Attention', zh: '3D残差注意力多帧融合' },
  'TR-MISR|RAMS': { en: 'Multi-Temporal Self-Attn', zh: '多时相自注意力超分' },
  'WorldStrat|HighRes-net': { en: 'Cross-Sensor Sentinel-2 SR', zh: '真实哨兵2号跨源超分' },
  'DSen2-CR|SEN1-2': { en: '122K Triplet SAR–Optical CR', zh: '12万组SAR引导深度去云' },
  'GLF-CR|DSen2-CR': { en: 'Global Optical + Local SAR', zh: '全局光学+局部SAR融合' },
  'UnCRtainTS|DSen2-CR': { en: 'Multi-Temporal Uncertainty', zh: '多时相不确定性去云' },
  'SAR2SAR|SAR-CNN': { en: 'Self-Sup Noise2Noise SAR', zh: '无真值自监督SAR去斑' },
  'MERLIN|SAR2SAR': { en: 'Complex Real/Imag Indep', zh: '复数实虚部独立自监督' },
  'RIFT|CFOG': { en: 'Rotation-Invariant Phase MIM', zh: '旋转辐射不变相位配准' },

  // Newly added 8 RS domains headline delta tags
  'BIT|FC-Siam-Diff': { en: 'Compact Semantic Tokens', zh: '语义Token替代像素差分' },
  'ChangeFormer|BIT': { en: 'Pure Hierarchical ViT CD', zh: '纯分层Transformer变化检测' },
  'SwinSUNet|SNUNet-CD': { en: 'Pure Swin U-Net CD', zh: '纯Swin孪生U-Net结构' },
  'ChangeMamba|ChangeFormer': {
    en: 'O(N) Mamba Beats ViT CD',
    zh: '线性Mamba超越ViT变化检测',
    overrideType: 'ADAPTS_FROM',
  },
  'Sat-NeRF|S-NeRF': { en: 'RPC Camera + Transient Mask', zh: '卫星RPC相机+动态遮挡建模' },
  'VastGaussian|Mega-NeRF': { en: '3DGS Beats City NeRF Speed', zh: '3D高斯提速大场景重建' },
  'CityGaussian|VastGaussian': { en: 'Block-Wise LoD 3DGS', zh: '分块层次细节城市级3DGS' },
  'SARATR-X|A-ConvNets': { en: 'Self-Sup SAR Foundation', zh: '自监督SAR目标识别底座' },
  'SAR-JEPA|SARATR-X': { en: 'Gradient JEPA SAR Pretrain', zh: '梯度特征JEPA预训练' },
  'SAFA|CVM-Net': { en: 'Polar Transform + Spatial Attn', zh: '极坐标变换+空间注意力对齐' },
  'TransGeo|L2LTR': { en: 'Non-Uniform Patch ViT CVGL', zh: '非均匀Patch跨视角定位' },
  'Sample4Geo|TransGeo': {
    en: 'Hard-Negative Symmetric InfoNCE',
    zh: '对称难负样本对比学习',
    overrideType: 'CHALLENGES',
  },
  'L-TAE|PSE+TAE': { en: 'Lightweight Multi-Head TAE', zh: '轻量化多头时序注意力' },
  'U-TAE / PASTIS|L-TAE': { en: 'Panoptic Parcel SITS + Bench', zh: '全时序多尺度U-TAE与PASTIS' },
  'TSViT|U-TAE / PASTIS': { en: 'Temporal-First Spatio-Temp ViT', zh: '先时间后空间SITS ViT' },
  'Global Canopy Height|GEDI-Sentinel-Height': { en: '10m Global Probabilistic Map', zh: '全球10米概率冠层高度制图' },
  'Meta Canopy Height|Global Canopy Height': { en: '1m DINOv2 Global Canopy', zh: 'DINOv2全球1米冠层高度' },
  'PROSAIL-Net|Physics-Aware Earth DL': { en: 'Differentiable RTM Inversion', zh: '可微辐射传输物理反演' },
  'HiFT|AutoTrack': { en: 'Hierarchical Feature ViT Track', zh: '分层特征Transformer无人机追踪' },
  'TCTrack|HiFT': { en: 'Online Temporal Context ViT', zh: '在线时序上下文追踪' },
  'AVTrack|TCTrack': { en: 'Adaptive Vision Activation', zh: '自适应激活轻量高速追踪' },
  'Pangu-Weather|FourCastNet': { en: '3D Earth-Specific Transformer', zh: '3D地球专用注意力超越数值' },
  'GraphCast|Pangu-Weather': { en: 'Multi-Mesh GNN 10-Day Skill', zh: '多尺度球面图网络10天预报' },
  'GenCast|GraphCast': { en: 'Diffusion Ensemble Forecasting', zh: '球面扩散概率集合预报' },
  'Aurora|ClimaX': { en: '1.3B Multi-Domain Atmosphere FM', zh: '13亿多大气变量基础大模型' },
};

/**
 * Additional verified semantic relations enriching Storyline coverage across 2023-2025 frontiers
 * (only materialized if both endpoints exist in the domain's bibliography).
 */
export const EXTRA_SEMANTIC_RELATIONS: Partial<Record<AtlasDomainSlug, ExtraSemanticRelation[]>> = {
  'remote-sensing-image-segmentation': [
    {
      source: 'ChangeMamba',
      target: 'BIT',
      relationType: 'ADAPTS_FROM',
      deltaTag: 'O(N) Spatiotemporal Mamba',
      deltaTagZh: '线性复杂度空时Mamba',
      evidence:
        'Replaces quadratic Transformer self-attention in remote sensing change detection (BIT) with Visual Mamba spatiotemporal state-space modeling.',
      evidenceSource: 'ChangeMamba (IEEE TGRS 2024)',
    },
    {
      source: 'ChangeMamba',
      target: 'STANet',
      relationType: 'IMPROVES',
      deltaTag: 'Global Receptive Field O(N)',
      deltaTagZh: '全图线性感受野变化建模',
      evidence:
        'Surpasses attention-based bitemporal change detectors (STANet) across binary and semantic change benchmarks with linear-complexity state-space scans.',
      evidenceSource: 'ChangeMamba (IEEE TGRS 2024)',
    },
    {
      source: 'RS-Mamba Large Remote',
      target: 'UNetFormer',
      relationType: 'ADAPTS_FROM',
      deltaTag: 'Omnidirectional Mamba Dense',
      deltaTagZh: '全向Mamba超大影像分割',
      evidence:
        'Adopts omnidirectional selective state-space scanning for very-high-resolution remote sensing dense prediction beyond windowed Transformer decoders.',
      evidenceSource: 'RS-Mamba (IEEE GRSL 2024)',
    },
    {
      source: 'SkySense',
      target: 'RingMo',
      relationType: 'EXTENDS',
      deltaTag: '2B Multi-Modal Geo-FM',
      deltaTagZh: '20亿多模态时空预训练',
      evidence:
        'Scales geospatial foundation pretraining from optical MIM (RingMo) to factorized multi-modal optical+SAR temporal modeling across 21.5M scenes.',
      evidenceSource: 'SkySense (CVPR 2024)',
    },
    {
      source: 'RemoteCLIP',
      target: 'SatMAE',
      relationType: 'EXTENDS',
      deltaTag: 'Vision → Vision-Language FM',
      deltaTagZh: '纯视觉升级为图文对齐底座',
      evidence:
        'Expands remote sensing foundation representations from vision-only masked autoencoding (SatMAE) to contrastive vision-language alignment.',
      evidenceSource: 'RemoteCLIP (IEEE TGRS 2024)',
    },
    {
      source: 'SegEarth-OV',
      target: 'RemoteCLIP',
      relationType: 'ADAPTS_FROM',
      deltaTag: 'CLIP → Pixel Open-Vocab',
      deltaTagZh: '图文对齐迁移至像素开放分割',
      evidence:
        'Lifts image-level vision-language representations into training-free dense open-vocabulary pixel segmentation via SimFeatUp upsampling.',
      evidenceSource: 'SegEarth-OV (CVPR 2025)',
    },
    {
      source: 'ResUNet-A',
      target: 'U-Net',
      relationType: 'IMPROVES',
      deltaTag: 'Residual + Atrous + Tanimoto',
      deltaTagZh: '残差多尺度与Tanimoto损失',
      evidence:
        'Enhances U-Net for very-high-resolution aerial segmentation using residual connections, atrous convolutions, pyramid pooling, and Tanimoto loss.',
      evidenceSource: 'ResUNet-a (ISPRS JPRS 2020)',
    },
  ],
  'remote-sensing-object-detection': [
    {
      source: 'FFCA-YOLO Small',
      target: 'QueryDet',
      relationType: 'IMPROVES',
      deltaTag: 'Feature Enhancement Tiny Det',
      deltaTagZh: '特征增强上下文微小目标',
      evidence:
        'Advances small-object remote sensing detection with Feature Enhancement, Feature Fusion, and Spatial Context Aware modules for fast UAV inference.',
      evidenceSource: 'FFCA-YOLO (IEEE TGRS 2024)',
    },
    {
      source: 'SODA-A',
      target: 'VisDrone',
      relationType: 'EXTENDS',
      deltaTag: 'Oriented Small Object Bench',
      deltaTagZh: '旋转框微小目标专用基准',
      evidence:
        'Extends aerial small-object benchmarking beyond horizontal UAV views (VisDrone) to 872K arbitrary-oriented tiny instances across 9 classes.',
      evidenceSource: 'SODA-A (IEEE TPAMI 2023)',
    },
    {
      source: 'Dense Nested Attention',
      target: 'SCRDet',
      relationType: 'IMPROVES',
      deltaTag: 'Nested Interaction Tiny IR',
      deltaTagZh: '密集嵌套注意力防小目标丢失',
      evidence:
        'Prevents tiny infrared target features from vanishing in deep layers via dense nested multi-level attention interaction.',
      evidenceSource: 'DNANet (IEEE TIP 2023)',
    },
  ],
  'remote-sensing-vlm-foundation-models': [
    {
      source: 'SpectralGPT',
      target: 'SatMAE',
      relationType: 'EXTENDS',
      deltaTag: '3D Spectral-Spatial Tokens',
      deltaTagZh: '3D空谱渐进基础大模型',
      evidence:
        'Extends satellite MAE pretraining (SatMAE) to 3D tensor tokens capturing continuous spectral-spatial correlations across multi/hyperspectral imagery.',
      evidenceSource: 'SpectralGPT (IEEE TPAMI 2024)',
    },
    {
      source: 'ChangeCLIP',
      target: 'RemoteCLIP',
      relationType: 'ADAPTS_FROM',
      deltaTag: 'CLIP for Bi-Temporal Change',
      deltaTagZh: 'CLIP适配双时相变化语义',
      evidence:
        'Adapts multimodal vision-language pretraining into bi-temporal differential feature compensation for remote sensing change detection.',
      evidenceSource: 'ChangeCLIP (ISPRS JPRS 2024)',
    },
    {
      source: 'RSPrompter',
      target: 'RingMo',
      relationType: 'EXTENDS',
      deltaTag: 'Prompt-Driven Instance FM',
      deltaTagZh: '自动提示学习实例分割底座',
      evidence:
        'Moves geospatial foundation transfer from full backbone fine-tuning (RingMo) to lightweight prompt generation for SAM-based instance segmentation.',
      evidenceSource: 'RSPrompter (IEEE TGRS 2024)',
    },
  ],
  'hyperspectral-image-analysis': [
    {
      source: 'MambaHSI',
      target: 'SSFTT',
      relationType: 'CHALLENGES',
      deltaTag: 'Whole-Image O(N) vs Patch ViT',
      deltaTagZh: '整图线性扫描挑战Patch ViT',
      evidence:
        'Challenges patch-cropped Transformer classifiers (SSFTT/SpectralFormer) by modeling the entire hyperspectral scene jointly in linear O(N) complexity.',
      evidenceSource: 'MambaHSI (IEEE TGRS 2024)',
    },
    {
      source: 'LRR-Net',
      target: 'LRASR',
      relationType: 'IMPROVES',
      deltaTag: 'Interpretable Unfolded AD',
      deltaTagZh: '可解释深度展开异常检测',
      evidence:
        'Unfolds iterative low-rank representation optimization (LRASR) into an end-to-end interpretable deep network for hyperspectral anomaly detection.',
      evidenceSource: 'LRR-Net (IEEE TGRS 2023)',
    },
  ],
  'remote-sensing-image-restoration-fusion': [
    {
      source: 'TTST',
      target: 'TransENet',
      relationType: 'IMPROVES',
      deltaTag: 'Top-k Token Selective ViT',
      deltaTagZh: 'Top-k稀疏Token选择超分',
      evidence:
        'Introduces Top-k Token Selective Transformer to dynamically prune irrelevant self-attention tokens while capturing long-range satellite SR textures.',
      evidenceSource: 'TTST (IEEE TIP 2024)',
    },
    {
      source: 'Frequency-Assisted Mam',
      target: 'TTST',
      relationType: 'ADAPTS_FROM',
      deltaTag: 'Frequency + O(N) Mamba SR',
      deltaTagZh: '频域辅助线性Mamba超分',
      evidence:
        'Replaces quadratic Transformer attention in remote sensing super-resolution (TTST) with Fourier frequency-assisted visual state-space Mamba blocks.',
      evidenceSource: 'FMSR / Frequency-Assisted Mamba (2025)',
    },
    {
      source: 'PAN-GAN',
      target: 'PanNet',
      relationType: 'EXTENDS',
      deltaTag: 'Dual-Discriminator Unsup GAN',
      deltaTagZh: '双判别器无监督保谱锐化',
      evidence:
        'Formulates unsupervised pansharpening via spectral and spatial adversarial discriminators without requiring Wald-protocol downsampled ground truth.',
      evidenceSource: 'Pan-GAN (Information Fusion 2020)',
    },
  ],
  'time-series-forecasting': [
    {
      source: 'TimeXer',
      target: 'iTransformer',
      relationType: 'EXTENDS',
      deltaTag: 'Exogenous Variable Fusion',
      deltaTagZh: '外生变量跨注意力融合',
      evidence:
        'Extends inverted variate modeling (iTransformer) with patch-level endogenous tokens and variate-level exogenous cross-attention.',
      evidenceSource: 'TimeXer (NeurIPS 2024)',
    },
    {
      source: 'MOMENT',
      target: 'PatchTST',
      relationType: 'EXTENDS',
      deltaTag: 'Open Multi-Task TS FM',
      deltaTagZh: '开源多任务时序基础模型',
      evidence:
        'Scales patched masked time-series modeling into an open-source foundation model family supporting forecasting, classification, anomaly detection, and imputation.',
      evidenceSource: 'MOMENT (ICML 2024)',
    },
    {
      source: 'TFT',
      target: 'DeepAR',
      relationType: 'IMPROVES',
      deltaTag: 'Interpretable Variable Selection',
      deltaTagZh: '可解释多变量注意力分位预测',
      evidence:
        'Augments probabilistic recurrent forecasting (DeepAR) with variable selection networks and interpretable multi-head attention across known future covariates.',
      evidenceSource: 'TFT (IJF 2021)',
    },
  ],
};

/**
 * Curated Guided Beginner Reading Paths per domain ("Start Here -> Turning Point -> Paradigm Leap -> Frontier").
 * Verified against real `shortTitle`s in each domain corpus; automatically adapts when filtering by direction.
 */
export const DOMAIN_READING_TRACKS: Partial<Record<AtlasDomainSlug, CuratedReadingStop[]>> = {
  'remote-sensing-image-segmentation': [
    {
      shortTitle: 'U-Net',
      stage: 'foundation',
      whyRead: 'The canonical encoder–decoder with skip connections that almost every remote sensing segmentation model builds upon.',
      whyReadZh: '遥感语义分割最经典的对称编解码基座，几乎所有后续结构都沿用其跳连思想。',
    },
    {
      shortTitle: 'DeepLabv3+',
      stage: 'turning-point',
      whyRead: 'Introduces multi-scale atrous spatial pyramid pooling (ASPP) + decoder refinement to handle extreme scale shifts in aerial scenes.',
      whyReadZh: '引入空洞空间金字塔（ASPP）+ 边界精修，攻克遥感地物尺度悬殊的核心痛点。',
      deltaFromPrev: 'Multi-scale context',
      deltaFromPrevZh: '多尺度空洞上下文',
    },
    {
      shortTitle: 'UNetFormer',
      stage: 'paradigm-leap',
      whyRead: 'Representative RS hybrid combining a fast CNN encoder with a global–local Transformer decoder across Vaihingen, Potsdam & LoveDA.',
      whyReadZh: '遥感领域最具代表性的 CNN-Transformer 混合架构，兼顾全局语义与实时效率。',
      deltaFromPrev: 'CNN → Hybrid ViT',
      deltaFromPrevZh: '引入全局局部ViT',
    },
    {
      shortTitle: 'LoveDA',
      stage: 'benchmark',
      whyRead: 'Canonical urban/rural domain-shift benchmark defining modern cross-domain remote sensing segmentation evaluation.',
      whyReadZh: '定义城乡域偏移评测范式的经典数据集基准，是做遥感分割与跨域泛化的必测标准。',
      deltaFromPrev: 'Cross-domain bench',
      deltaFromPrevZh: '城乡跨域评测锚点',
    },
    {
      shortTitle: 'RSPrompter',
      stage: 'frontier',
      whyRead: 'Shows how to adapt general vision foundation models (SAM) to remote sensing via automated prompt learning instead of manual clicks.',
      whyReadZh: '展示如何用自动语义提示将通用基础模型 SAM 适配到遥感解译，开启基础模型新范式。',
      deltaFromPrev: 'SAM Prompt Adapt',
      deltaFromPrevZh: 'SAM自动提示适配',
    },
    {
      shortTitle: 'ChangeMamba',
      stage: 'frontier',
      whyRead: 'Pioneers linear-complexity Visual Mamba state-space modeling for large-scale bi-temporal remote sensing change detection.',
      whyReadZh: '将线性复杂度 Mamba 状态空间引入遥感时序变化检测，代表 2024+ 最新架构前沿。',
      deltaFromPrev: 'O(N) Visual Mamba',
      deltaFromPrevZh: 'O(N)状态空间前沿',
    },
  ],

  'remote-sensing-object-detection': [
    {
      shortTitle: 'DOTA',
      stage: 'benchmark',
      whyRead: 'Defines arbitrary-oriented bounding box (OBB) aerial object detection and remains the primary benchmark across the entire field.',
      whyReadZh: '奠定航空旋转框目标检测（OBB）任务定义与评测标准，是入坑必读的第一篇。',
    },
    {
      shortTitle: 'RoI Transformer',
      stage: 'foundation',
      whyRead: 'Solves severe feature misalignment between horizontal proposals and rotated aerial objects via learnable RRoI warping.',
      whyReadZh: '首次用可学习 RRoI 变换解决水平候选框与旋转目标特征错位的核心难题。',
      deltaFromPrev: 'HBB → RRoI Align',
      deltaFromPrevZh: '水平转旋转特征对齐',
    },
    {
      shortTitle: 'Oriented R-CNN',
      stage: 'turning-point',
      whyRead: 'Distills rotated two-stage detection into a clean, fast 6-parameter Oriented RPN—the standard baseline for modern detectors.',
      whyReadZh: '用极简 6 参数旋转 RPN 大幅提速提点，成为如今几乎所有旋转框检测论文的默认基线。',
      deltaFromPrev: 'Simple Fast ORPN',
      deltaFromPrevZh: '极简高效旋转RPN',
    },
    {
      shortTitle: 'GWD',
      stage: 'paradigm-leap',
      whyRead: 'Models rotated boxes as 2D Gaussian distributions to eliminate angle boundary discontinuity—spawning KLD & KFIoU.',
      whyReadZh: '将旋转框建模为 2D 高斯分布，从数学上根治角度周期边界突变，催生整个高斯损失流派。',
      deltaFromPrev: '2D Gaussian Loss',
      deltaFromPrevZh: '2D高斯消角度突变',
    },
    {
      shortTitle: 'LSKNet',
      stage: 'frontier',
      whyRead: 'Demonstrates that dynamic large selective kernels tailored to wide aerial context outperform generic vision backbones.',
      whyReadZh: '证明针对遥感宽场景上下文定制的动态大核骨干显著优于通用视觉主干。',
      deltaFromPrev: 'Dynamic Large Kernel',
      deltaFromPrevZh: '动态大核场景上下文',
    },
    {
      shortTitle: 'H2RBox-v2',
      stage: 'frontier',
      whyRead: 'Learns oriented detectors solely from horizontal labels via reflection symmetry—pushing toward low-cost annotation & open-vocab.',
      whyReadZh: '仅凭水平框与目标镜像对称性即可学出旋转框，代表弱监督/低成本标注的前沿方向。',
      deltaFromPrev: 'Weak Symmetry OBB',
      deltaFromPrevZh: '对称性弱监督旋转',
    },
  ],

  'remote-sensing-vlm-foundation-models': [
    {
      shortTitle: 'RSICD',
      stage: 'benchmark',
      whyRead: 'Early remote sensing image-captioning corpus that catalyzed vision–language research in Earth observation.',
      whyReadZh: '最早系统化开启遥感图文跨模态研究的经典描述数据集起点。',
    },
    {
      shortTitle: 'SatMAE',
      stage: 'foundation',
      whyRead: 'Adapts Masked Autoencoders to multispectral and temporal satellite archives—the architectural parent of modern Geo-FMs.',
      whyReadZh: '将 MAE 掩码自编码器引入多光谱与时序卫星影像，是现代地理空间基础模型的共同起点。',
      deltaFromPrev: 'Spectral/Time MAE',
      deltaFromPrevZh: '空谱时序MAE底座',
    },
    {
      shortTitle: 'RemoteCLIP',
      stage: 'turning-point',
      whyRead: 'Unifies heterogeneous RS datasets into large-scale image–text contrastive alignment for zero-shot retrieval and transfer.',
      whyReadZh: '整合检测/分割/描述多源数据训练遥感 CLIP，打通开放语义与零样本迁移。',
      deltaFromPrev: 'Vision → RS-CLIP',
      deltaFromPrevZh: '升级图文对比对齐',
    },
    {
      shortTitle: 'GeoChat',
      stage: 'paradigm-leap',
      whyRead: 'First grounded multi-turn remote sensing MLLM supporting region-level spatial dialogue and visual instruction tuning.',
      whyReadZh: '首个支持区域定位与多轮对话的遥感多模态大语言模型（MLLM），开启对话式解译范式。',
      deltaFromPrev: 'Grounded RS-MLLM',
      deltaFromPrevZh: '区域定位遥感MLLM',
    },
    {
      shortTitle: 'SkySense',
      stage: 'frontier',
      whyRead: '2.06B-parameter multi-modal spatio-temporal foundation model unifying optical and SAR Earth observation at scale.',
      whyReadZh: '20 亿参数多模态时空基础大模型，树立光学+SAR 统一大规模预训练标杆。',
      deltaFromPrev: '2B Multi-Modal FM',
      deltaFromPrevZh: '20亿多模态时空标杆',
    },
    {
      shortTitle: 'SpectralGPT',
      stage: 'frontier',
      whyRead: 'Cross-domain 3D spectral-spatial foundation model bridging segmentation, hyperspectral, and geospatial pretraining.',
      whyReadZh: '横跨分割、高光谱与基础模型三大领域的 3D 光谱大模型，是理解跨任务统一底座的必读。',
      deltaFromPrev: '3D Spectral Bridge',
      deltaFromPrevZh: '跨领域3D光谱枢纽',
    },
  ],

  'hyperspectral-image-analysis': [
    {
      shortTitle: 'SSRN',
      stage: 'foundation',
      whyRead: 'Classic 3D spectral–spatial residual network establishing end-to-end deep learning for hyperspectral classification.',
      whyReadZh: '经典 3D 空谱残差网络，确立深度学习端到端高光谱分类的基础范式。',
    },
    {
      shortTitle: 'HybridSN',
      stage: 'turning-point',
      whyRead: 'Combines 3D spectral–spatial convolutions with 2D spatial layers to cut parameters while boosting accuracy.',
      whyReadZh: '3D+2D 混合卷积大幅降低高维光谱计算开销，是广泛采用的轻量经典基线。',
      deltaFromPrev: '3D+2D Hybrid CNN',
      deltaFromPrevZh: '3D+2D混合降参提效',
    },
    {
      shortTitle: 'SpectralFormer',
      stage: 'paradigm-leap',
      whyRead: 'Introduces Group-wise Spectral Embedding and cross-layer Transformer skips to model long-range contiguous spectral bands.',
      whyReadZh: '提出分组光谱嵌入与跨层跳连 Transformer，正式开启高光谱 ViT 时代。',
      deltaFromPrev: 'CNN → Spectral ViT',
      deltaFromPrevZh: '跃迁至光谱Transformer',
    },
    {
      shortTitle: 'ExViT',
      stage: 'turning-point',
      whyRead: 'Extends hyperspectral Transformers to parallel multimodal HSI + LiDAR / SAR fusion with cross-modality attention.',
      whyReadZh: '将光谱 ViT 拓展到 HSI + LiDAR/SAR 多源并行融合，代表多模态协同解译趋势。',
      deltaFromPrev: 'HSI+LiDAR Fusion',
      deltaFromPrevZh: '跨模态LiDAR协同',
    },
    {
      shortTitle: 'MambaHSI',
      stage: 'frontier',
      whyRead: 'Challenges patch-cropped ViTs by processing the entire hyperspectral scene jointly via linear-complexity Mamba state spaces.',
      whyReadZh: '以 O(N) 线性复杂度整图扫描直接挑战传统切块 ViT，引领高光谱 Mamba 浪潮。',
      deltaFromPrev: 'Whole-Image Mamba',
      deltaFromPrevZh: '整图O(N)状态空间',
    },
    {
      shortTitle: 'SpectralGPT',
      stage: 'frontier',
      whyRead: 'Scales hyperspectral modeling to a 3D progressive generative foundation model, followed by billion-parameter HyperSIGMA.',
      whyReadZh: '开启高光谱通用预训练基础大模型时代（后续催生十亿级 HyperSIGMA）。',
      deltaFromPrev: 'Spectral Foundation',
      deltaFromPrevZh: '高光谱基础大模型',
    },
  ],

  'remote-sensing-image-restoration-fusion': [
    {
      shortTitle: 'PNN',
      stage: 'foundation',
      whyRead: 'First deep CNN framework for remote sensing pansharpening, bridging classical component substitution and deep learning.',
      whyReadZh: '首次将深度卷积网络引入遥感全色锐化，拉开深度学习低层遥感影像复原序幕。',
    },
    {
      shortTitle: 'PanNet',
      stage: 'turning-point',
      whyRead: 'Injects high-pass spatial details via residual skip connections so spectral fidelity is preserved by construction.',
      whyReadZh: '提出高通滤波细节注入 + 残差跳连，从结构上保障光谱保真度，影响深远。',
      deltaFromPrev: 'High-Pass Residual',
      deltaFromPrevZh: '高频细节注入保谱',
    },
    {
      shortTitle: 'DSen2-CR',
      stage: 'benchmark',
      whyRead: 'Introduces the 122K-triplet SEN12MS-CR dataset and residual SAR-guided cloud removal—anchoring all-weather restoration.',
      whyReadZh: '发布 12 万组光学-SAR 协同去云基准与深度基线，定义全天候云去除任务标准。',
      deltaFromPrev: 'SAR-Guided CR',
      deltaFromPrevZh: 'SAR协同全天候去云',
    },
    {
      shortTitle: 'RIFT',
      stage: 'turning-point',
      whyRead: 'Phase-congruency maximum index maps solving severe nonlinear radiation distortion in Optical–SAR multimodal registration.',
      whyReadZh: '基于相位一致性的辐射与旋转不变配准，是多源异构遥感影像匹配绕不开的经典。',
      deltaFromPrev: 'Radiation-Inv Match',
      deltaFromPrevZh: '跨模态非线性辐射配准',
    },
    {
      shortTitle: 'TTST',
      stage: 'paradigm-leap',
      whyRead: 'Dynamic Top-k Token Selective Transformer pushing remote sensing super-resolution accuracy while pruning redundant attention.',
      whyReadZh: '用 Top-k 动态稀疏注意力突破遥感超分长距离纹理建模瓶颈。',
      deltaFromPrev: 'Top-k Selective ViT',
      deltaFromPrevZh: '稀疏Token选择超分',
    },
    {
      shortTitle: 'EDiffSR',
      stage: 'frontier',
      whyRead: 'Conditional prior-enhanced diffusion model delivering high-perceptual-quality satellite restoration alongside emerging Mamba models.',
      whyReadZh: '代表条件先验扩散模型在遥感复原与超分中的最新突破（与 2025 Mamba 复原并进）。',
      deltaFromPrev: 'Prior Diffusion SR',
      deltaFromPrevZh: '条件先验扩散前沿',
    },
  ],

  'time-series-forecasting': [
    {
      shortTitle: 'Informer',
      stage: 'foundation',
      whyRead: 'Defines modern Long-Term Time Series Forecasting (LTSF) with the ETT benchmark and ProbSparse self-attention.',
      whyReadZh: '发布 ETT 基准并确立现代长时序预测（LTSF）评测范式，是全领域绕不开的起点。',
    },
    {
      shortTitle: 'Autoformer',
      stage: 'turning-point',
      whyRead: 'Replaces point-wise attention with progressive trend–seasonal series decomposition and Auto-Correlation blocks.',
      whyReadZh: '首创渐进式趋势-季节分解与自相关机制，将传统时间序列先验融入深度学习架构。',
      deltaFromPrev: 'Series Decomp',
      deltaFromPrevZh: '序列分解+自相关',
    },
    {
      shortTitle: 'DLinear',
      stage: 'turning-point',
      whyRead: 'Landmark paradigm challenge: proves a 1-layer linear model beats complex Transformers on LTSF, forcing the field to rethink architecture.',
      whyReadZh: '极具戏剧性的范式质疑：证明单层线性模型反杀复杂 Transformer，迫使全领域反思时序归纳偏置。',
      deltaFromPrev: 'Challenges ViT!',
      deltaFromPrevZh: '单层线性质疑ViT',
    },
    {
      shortTitle: 'PatchTST',
      stage: 'paradigm-leap',
      whyRead: 'Revives Transformers via subseries patching and channel-independence, decisively surpassing linear baselines.',
      whyReadZh: '以子序列 Patch 化与通道独立策略重振 Transformer，奠定现代时序表征标准。',
      deltaFromPrev: 'Patch + Chan-Indep',
      deltaFromPrevZh: 'Patch化重振ViT',
    },
    {
      shortTitle: 'iTransformer',
      stage: 'paradigm-leap',
      whyRead: 'Inverts the Transformer axes so each entire series becomes a variate token—capturing multivariate correlations cleanly.',
      whyReadZh: '巧妙倒置注意力维度将单条序列编码为变量 Token，高效建模高维多变量相关性。',
      deltaFromPrev: 'Inverted Variate',
      deltaFromPrevZh: '倒置变量Token注意力',
    },
    {
      shortTitle: 'Chronos',
      stage: 'frontier',
      whyRead: 'Tokenizes continuous series into language bins for zero-shot probabilistic foundation forecasting (alongside TimesFM & Moirai).',
      whyReadZh: '将连续时序离散化为词表训练通用基础模型，代表零样本时序大模型的最新前沿。',
      deltaFromPrev: 'Zero-Shot TS-FM',
      deltaFromPrevZh: '零样本时序基础大模型',
    },
  ],

  'remote-sensing-change-detection': [
    {
      shortTitle: 'FC-Siam-Diff',
      stage: 'foundation',
      whyRead: 'The foundational Siamese U-Net difference architecture defining end-to-end bi-temporal remote sensing change detection.',
      whyReadZh: '遥感双时相端到端变化检测的奠基孪生差分网络。',
    },
    {
      shortTitle: 'STANet',
      stage: 'turning-point',
      whyRead: 'Introduces spatiotemporal self-attention and the canonical LEVIR-CD building change benchmark.',
      whyReadZh: '提出时空自注意力机制并发布经典 LEVIR-CD 基准。',
      deltaFromPrev: 'Spatiotemporal Attn',
      deltaFromPrevZh: '时空注意力+LEVIR基准',
    },
    {
      shortTitle: 'BIT',
      stage: 'paradigm-leap',
      whyRead: 'Condenses bi-temporal features into compact semantic tokens for efficient Transformer-based change modeling.',
      whyReadZh: '将双时相图像压缩为紧凑语义 Token，高效实现 Transformer 变化建模。',
      deltaFromPrev: 'Semantic Tokens',
      deltaFromPrevZh: '紧凑语义Token建模',
    },
    {
      shortTitle: 'ChangeFormer',
      stage: 'paradigm-leap',
      whyRead: 'Unifies hierarchical Transformer encoding with multi-scale feature difference decoding without CNN backbones.',
      whyReadZh: '构建纯分层 Transformer 变化检测编解码器，成为经典强基线。',
      deltaFromPrev: 'Pure Hierarchical ViT',
      deltaFromPrevZh: '纯分层ViT编解码',
    },
    {
      shortTitle: 'ChangeMamba',
      stage: 'frontier',
      whyRead: 'Brings linear-complexity Visual Mamba spatiotemporal scans to binary, semantic, and building damage change detection.',
      whyReadZh: '以 O(N) 线性复杂度 Mamba 引领 2024+ 全任务变化检测新范式。',
      deltaFromPrev: 'O(N) Visual Mamba',
      deltaFromPrevZh: '线性状态空间前沿',
    },
  ],

  'remote-sensing-3d-photogrammetry-lidar': [
    {
      shortTitle: 'SemanticKITTI',
      stage: 'benchmark',
      whyRead: 'Standardized large-scale LiDAR point cloud semantic segmentation benchmark shaping outdoor 3D perception.',
      whyReadZh: '确立室外大场景激光雷达点云语义分割评测基准。',
    },
    {
      shortTitle: 'RandLA-Net',
      stage: 'foundation',
      whyRead: 'Random sampling + local feature aggregation enabling efficient large-scale airborne and terrestrial point cloud parsing.',
      whyReadZh: '以随机采样+局部特征聚合突破大规模遥感点云效率瓶颈。',
      deltaFromPrev: 'Large-Scale Point Seg',
      deltaFromPrevZh: '高效大场景点云分割',
    },
    {
      shortTitle: 'Sat-NeRF',
      stage: 'paradigm-leap',
      whyRead: 'Combines satellite RPC camera models, solar-direction shadows, and neural radiance fields for multi-date DSM reconstruction.',
      whyReadZh: '融合卫星 RPC 成像模型与太阳阴影辐射场，开启神经卫星三维重建。',
      deltaFromPrev: 'RPC Satellite NeRF',
      deltaFromPrevZh: '卫星RPC神经辐射场',
    },
    {
      shortTitle: 'VastGaussian',
      stage: 'turning-point',
      whyRead: 'Partitions city-scale scenes for parallel 3D Gaussian Splatting training with real-time photorealistic rendering.',
      whyReadZh: '通过空间分块将 3D 高斯泼溅扩展至城市级大场景与实时渲染。',
      deltaFromPrev: 'NeRF → City 3DGS',
      deltaFromPrevZh: '跃迁至城市级3DGS',
    },
    {
      shortTitle: 'CityGaussian',
      stage: 'frontier',
      whyRead: 'Adds level-of-detail (LoD) rendering and divide-and-conquer Gaussian optimization for scalable urban digital twins.',
      whyReadZh: '引入多层次细节（LoD）优化，代表大规模城市三维数字孪生前沿。',
      deltaFromPrev: 'LoD Scalable 3DGS',
      deltaFromPrevZh: 'LoD可扩展城市3DGS',
    },
  ],

  'weather-ocean-disaster-eo': [
    {
      shortTitle: 'WeatherBench',
      stage: 'benchmark',
      whyRead: 'Standardized data-driven medium-range weather forecasting benchmark enabling fair comparison against numerical IFS.',
      whyReadZh: '建立数据驱动中期气象预报统一基准，开启 AI 气象大模型竞赛。',
    },
    {
      shortTitle: 'Pangu-Weather',
      stage: 'turning-point',
      whyRead: 'First 3D Earth-specific Transformer AI weather model to beat operational numerical weather prediction accuracy.',
      whyReadZh: '首个在精度上超越欧洲中心传统数值预报的 3D 地球专用气象大模型。',
      deltaFromPrev: '3D Earth Transformer',
      deltaFromPrevZh: '3D地球专用注意力',
    },
    {
      shortTitle: 'GraphCast',
      stage: 'paradigm-leap',
      whyRead: 'Uses multi-mesh icosahedral Graph Neural Networks to forecast global weather 10 days ahead in under a minute.',
      whyReadZh: '基于多尺度球面网格图网络，1 分钟内完成全球 10 天高精度气象预测。',
      deltaFromPrev: 'Multi-Mesh GNN',
      deltaFromPrevZh: '球面多尺度图网络',
    },
    {
      shortTitle: 'GenCast',
      stage: 'frontier',
      whyRead: 'Moves from deterministic forecasts to probabilistic spherical diffusion ensembles for extreme weather risk.',
      whyReadZh: '用球面扩散模型实现概率集合预报，精准量化极端天气不确定性。',
      deltaFromPrev: 'Probabilistic Diffusion',
      deltaFromPrevZh: '扩散概率集合预报',
    },
    {
      shortTitle: 'Aurora',
      stage: 'frontier',
      whyRead: '1.3B-parameter multi-domain Earth system foundation model spanning weather, air quality, ocean waves, and cyclones.',
      whyReadZh: '13 亿参数跨大气/海洋/污染的通用地球系统基础大模型。',
      deltaFromPrev: 'Earth System FM',
      deltaFromPrevZh: '通用地球系统底座',
    },
  ],
};

/**
 * Additional safe dataset aliases so `build-atlas-assets.ts` connects papers whose
 * titles/abstracts/keywords cite canonical benchmarks using shorthand names.
 */
export const DATASET_EXTRA_ALIASES: Record<string, RegExp> = {
  'ISPRS Vaihingen': /\bvaihingen\b/i,
  'ISPRS Potsdam': /\bpotsdam\b/i,
  'Inria Aerial Image Labeling': /\binria\s+(aerial|building|dataset)\b/i,
  'DeepGlobe Land Cover': /\bdeepglobe\b/i,
  'ETT (ETTh1 / ETTh2 / ETTm1 / ETTm2)': /\b(etth[12]|ettm[12]|ett\s+dataset)\b/i,
  'ECL (Electricity)': /\b(ecl|electricity\s+load|electricity\s+dataset)\b/i,
  'Traffic (Caltrans PeMS)': /\b(caltrans|pems\s+traffic|traffic\s+dataset)\b/i,
  'PEMS04 & PEMS08': /\b(pems0?[3478]|pems-?0[48])\b/i,
  'M4 Competition Dataset': /\b(m4\s+(competition|dataset|benchmark))\b/i,
  'Monash Time Series Archive': /\bmonash\b/i,
  'Indian Pines': /\bindian\s+pines\b/i,
  'Pavia University': /\bpavia(\s+university|\s+center|\s+u\b)/i,
  'Houston 2013 & 2018': /\bhouston(\s*201[38]|\s+dataset)?\b/i,
  'Salinas': /\bsalinas\b/i,
  'SEN12MS-CR': /\bsen12ms(?:-cr)?\b/i,
  'PROBA-V': /\bproba-?v\b/i,
  'DOTA': /\bdota(?:-v[12](?:\.0|\.5)?)?\b/i,
  'DIOR': /\bdior(?:-r|-rsvg)?\b/i,
  'VisDrone': /\bvisdrone\b/i,
  'LEVIR-CD & LEVIR-CD+': /\blevir(?:-cd\+?)?\b/i,
  'WHU-CD': /\bwhu-?cd\b/i,
  'SECOND': /\bsecond\s+(dataset|benchmark|change)/i,
  'xBD (Disaster Building Damage)': /\bxbd\b|\bxview2\b/i,
  'MSTAR (Moving & Stationary Target Acquisition)': /\bmstar\b/i,
  'Flevoland & San Francisco PolSAR': /\b(flevoland|san francisco.*polsar|polsar.*flevoland)\b/i,
  'CVUSA & CVACT': /\b(cvusa|cvact)\b/i,
  'VIGOR': /\bvigor\b/i,
  'University-1652': /\buniversity-?1652\b/i,
  'NWPU-RESISC45': /\bnwpu-?resisc45\b/i,
  'PASTIS & PASTIS-R': /\bpastis(?:-r)?\b/i,
  'NASA GEDI L2A/L4A Global Waveform LiDAR': /\bgedi\b/i,
  'NASA SMAP L3/L4 Soil Moisture & Validation Suites': /\bsmap\b/i,
  'WeatherBench & ERA5 Global Reanalysis': /\b(weatherbench|era5)\b/i,
  'SEVIR (Storm Event Imagery)': /\bsevir\b/i,
  'Sen1Floods11': /\bsen1floods11\b/i,
  'UAV123 & UAV20L': /\buav123\b|\buav20l\b/i,
  'SatSOT': /\bsatsot\b/i,
};

/**
 * Canonical merge map for near-duplicate raw method labels spotted during data audit.
 */
export const RAW_METHOD_NORMALIZATION: Record<string, string> = {
  '3D spectral-spatial CNN': '3D / hybrid spectral-spatial CNN',
  'Detail-injection CNN': 'Detail-injection / attention CNN',
};
