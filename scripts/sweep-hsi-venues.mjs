/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Hyperspectral Remote Sensing Image Analysis (P3).
 *
 * Output: prisma/fixtures/hsi-bibliography.json
 */
import path from 'node:path';
import { RS_BASE_JOURNALS, runDomainHarvest } from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/hsi-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'SSRN', query: 'Spectral-Spatial Residual Network for Hyperspectral Image Classification: A 3-D Deep Learning Framework', year: 2018, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['3D CNN & Hybrid Spectral-Spatial Nets'], method: '3D spectral-spatial CNN' },
  { shortTitle: 'HybridSN', query: 'HybridSN: Exploring 3-D-2-D CNN Feature Hierarchy for Hyperspectral Image Classification', year: 2020, venue: 'IEEE Geoscience and Remote Sensing Letters', doi: '10.1109/lgrs.2019.2918719', directions: ['3D CNN & Hybrid Spectral-Spatial Nets'], method: 'Hybrid 3D-2D CNN' },
  { shortTitle: 'MiniGCN', query: 'Graph Convolutional Networks for Hyperspectral Image Classification', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Graph & Superpixel Neural Networks'], method: 'Mini-batch spectral GCN' },
  { shortTitle: 'SpectralFormer', query: 'SpectralFormer: Rethinking Hyperspectral Image Classification With Transformers', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Spectral Transformers & SpectralFormer'], method: 'Spectral-group Transformer' },
  { shortTitle: 'SSFTT', query: 'Spectral-Spatial Feature Tokenization Transformer for Hyperspectral Image Classification', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Spectral Transformers & SpectralFormer'], method: 'Tokenized spectral Transformer' },
  { shortTitle: 'WHU-Hi', query: 'WHU-Hi: UAV-borne hyperspectral with high spatial resolution (H2) benchmark datasets and classifier for precise crop identification based on deep convolutional neural network with CRF', year: 2020, venue: 'Remote Sensing of Environment', directions: ['Multimodal Urban & UAV Benchmarks', '3D CNN & Hybrid Spectral-Spatial Nets'], method: 'UAV hyperspectral benchmark' },
  { shortTitle: 'MambaHSI', query: 'MambaHSI: Spatial-Spectral Mamba for Hyperspectral Image Classification', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['State-Space & Mamba Spectral Models'], method: 'Spatial-spectral Mamba (SSM)' },
  { shortTitle: 'ExViT', query: 'Extended Vision Transformer (ExViT) for Land Use and Land Cover Classification: A Multimodal Deep Learning Framework', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Multimodal HSI + LiDAR / SAR Fusion', 'Spectral Transformers & SpectralFormer'], method: 'Multimodal HSI+LiDAR Transformer' },
  { shortTitle: 'MFT', query: 'Multimodal Fusion Transformer for Remote Sensing Image Classification', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Multimodal HSI + LiDAR / SAR Fusion'], method: 'Multimodal fusion Transformer' },
  { shortTitle: 'DCFSL', query: 'Deep Cross-Domain Few-Shot Learning for Hyperspectral Image Classification', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Few-Shot & Meta-Learning Classification', 'Cross-Scene Domain Adaptation & Generalization'], method: 'Cross-domain few-shot learning' },
  { shortTitle: 'SDEnet', query: 'Single-Source Domain Expansion Network for Cross-Scene Hyperspectral Image Classification', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Cross-Scene Domain Adaptation & Generalization'], method: 'Domain generalization HSI' },
  { shortTitle: 'SpectralGPT', query: 'SpectralGPT: Spectral Remote Sensing Foundation Model', year: 2024, venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', directions: ['Self-Supervised & Spectral Foundation Models'], method: '3D spectral foundation model' },
  { shortTitle: 'HyperSIGMA', query: 'HyperSIGMA: Hyperspectral Intelligence Comprehension Foundation Model', year: 2025, venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', arxivId: '2406.11519', directions: ['Self-Supervised & Spectral Foundation Models'], method: 'Sparse-attention HSI foundation model' },
  { shortTitle: 'ALMM', query: 'An Augmented Linear Mixing Model to Address Spectral Variability for Hyperspectral Unmixing', year: 2019, venue: 'IEEE Transactions on Image Processing', directions: ['Nonlinear & Spectral Variability Unmixing'], method: 'Spectral-variability mixing model' },
  { shortTitle: 'CyCU-Net', query: 'Cycle-Consistency Unmixing Network by Learning Cascaded Autoencoders', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Autoencoder & Deep Blind Unmixing'], method: 'Cycle-consistency unmixing AE' },
  { shortTitle: 'PGMSU', query: 'Probabilistic Generative Model for Hyperspectral Unmixing Accounting for Endmember Variability', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Nonlinear & Spectral Variability Unmixing', 'Autoencoder & Deep Blind Unmixing'], method: 'Probabilistic VAE unmixing' },
  { shortTitle: 'DeepTrans', query: 'Hyperspectral Unmixing Using Transformer Network', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', doi: '10.1109/tgrs.2022.3196057', directions: ['Physics-Guided & Transformer Unmixing'], method: 'Transformer blind unmixing' },
  { shortTitle: 'LRASR', query: 'Anomaly Detection in Hyperspectral Images Based on Low-Rank and Sparse Representation', year: 2016, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Hyperspectral Anomaly Detection', 'Unmixing & Anomaly Benchmarks'], method: 'Low-rank sparse anomaly detection' },
  { shortTitle: 'Auto-AD', query: 'Auto-AD: Autonomous Hyperspectral Anomaly Detection Network Based on Fully Convolutional Autoencoder', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', doi: '10.1109/tgrs.2021.3057721', directions: ['Hyperspectral Anomaly Detection'], method: 'Autonomous autoencoder HAD' },
  { shortTitle: 'GAED', query: 'Guided Autoencoder for Hyperspectral Anomaly Detection', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Hyperspectral Anomaly Detection'], method: 'Guided autoencoder HAD' },
  { shortTitle: 'GT-HAD', query: 'Gated Transformer for Hyperspectral Anomaly Detection', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Hyperspectral Anomaly Detection'], method: 'Gated Transformer HAD' },
  { shortTitle: 'SSR-Net', query: 'SSR-NET: Spatial-Spectral Reconstruction Network for Hyperspectral and Multispectral Image Fusion', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['HSI-MSI Fusion & Pansharpening'], method: 'Spatial-spectral fusion CNN' },
  { shortTitle: 'Fusformer', query: 'Fusformer: A Transformer-Based Fusion Network for Hyperspectral Image Super-Resolution', year: 2022, venue: 'IEEE Geoscience and Remote Sensing Letters', doi: '10.1109/lgrs.2022.3194257', directions: ['HSI-MSI Fusion & Pansharpening'], method: 'Transformer HSI-MSI fusion' },
  { shortTitle: 'SSPSR', query: 'Learning Spatial-Spectral Prior for Super-Resolution of Hyperspectral Imagery', year: 2020, venue: 'IEEE Transactions on Computational Imaging', doi: '10.1109/tci.2020.2996075', directions: ['Single-Image HSI Super-Resolution'], method: 'Grouped spatial-spectral SR' },
  { shortTitle: 'MST', query: 'Mask-guided Spectral-wise Transformer for Efficient Hyperspectral Image Reconstruction', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Compressive Spectral Reconstruction'], method: 'Spectral-wise Transformer (CASSI)' },
  { shortTitle: 'MST++', query: 'MST++: Multi-stage Spectral-wise Transformer for Efficient Spectral Reconstruction', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops (CVPRW)', arxivId: '2204.07908', directions: ['Compressive Spectral Reconstruction'], method: 'Multi-stage spectral Transformer' },
  { shortTitle: 'DAUHST', query: 'Degradation-Aware Unfolding Half-Shuffle Transformer for Spectral Compressive Imaging', year: 2022, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Compressive Spectral Reconstruction'], method: 'Deep-unfolding spectral Transformer' },
  { shortTitle: 'QRNN3D', query: '3D Quasi-Recurrent Neural Network for Hyperspectral Image Denoising', year: 2021, venue: 'IEEE Transactions on Neural Networks and Learning Systems', directions: ['Hyperspectral Denoising & Inpainting'], method: '3D quasi-recurrent denoising' },
  { shortTitle: 'SERT', query: 'Spectral Enhanced Rectangle Transformer for Hyperspectral Image Denoising', year: 2023, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Hyperspectral Denoising & Inpainting'], method: 'Spectral Transformer denoising' },
  { shortTitle: 'GETNET', query: 'GETNET: A General End-to-End 2-D CNN Framework for Hyperspectral Image Change Detection', year: 2019, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Hyperspectral Change Detection'], method: 'End-to-end HSI change CNN' },
];

const HSI_SIGNAL =
  /hyperspectral|\bhsi\b|\bhsis\b|spectral[- ]spatial|spatial[- ]spectral|spectral unmixing|endmember|band selection|snapshot compressive.*spectral|spectral reconstruction|\bcassi\b|spectralgpt|hypersigma|spectralformer/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|cancer|brain|surgery|surgical|histopath|pathology|cell |endoscop|dental|food |fruit |meat |pork |beef |apple |mango |milk |egg |tea |grain |seed |microscop|fluorescence|raman|terahertz|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'HSI', 'HSIs', 'MSI', 'RGB', 'CNN', 'GCN', 'GNN', 'HAD', 'CASSI', 'UAV', 'SAR', 'RS'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|hyperspectral|image|images|imagery|remote|sensing)$/i.test(
          w,
        ),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/unmixing|endmember|abundance/i.test(text)) {
    if (/transformer/i.test(text)) dirs.add('Physics-Guided & Transformer Unmixing');
    else if (/variability|nonlinear|bilinear|mixing model/i.test(text)) dirs.add('Nonlinear & Spectral Variability Unmixing');
    else if (/low[- ]rank|sparse|tensor|nmf|nonnegative matrix/i.test(text)) dirs.add('Low-Rank, Sparse & Tensor Unmixing');
    else dirs.add('Autoencoder & Deep Blind Unmixing');
  }

  if (/anomaly detection|\bhad\b/i.test(text)) dirs.add('Hyperspectral Anomaly Detection');
  if (/change detection/i.test(text)) dirs.add('Hyperspectral Change Detection');
  if (/band selection|dimensionality reduction|feature selection/i.test(text)) {
    dirs.add('Band Selection & Dimensionality Reduction');
  }
  if (/target detection/i.test(text)) dirs.add('Hyperspectral Target Detection');

  if (/compressive|snapshot|\bcassi\b|spectral reconstruction/i.test(text)) {
    dirs.add('Compressive Spectral Reconstruction');
  } else if (/denois|inpaint|destrip|restoration|noise removal/i.test(text)) {
    dirs.add('Hyperspectral Denoising & Inpainting');
  } else if (/pansharpen|hsi[- ]msi|multispectral.*fusion|fusion.*super[- ]resolution|spatial[- ]spectral fusion/i.test(text)) {
    dirs.add('HSI-MSI Fusion & Pansharpening');
  } else if (/super[- ]resolution/i.test(text)) {
    dirs.add('Single-Image HSI Super-Resolution');
  }

  if (/foundation model|pre[- ]train|self[- ]supervised|masked.*spectral|spectralgpt|hypersigma/i.test(text)) {
    dirs.add('Self-Supervised & Spectral Foundation Models');
  }
  if (/few[- ]shot|meta[- ]learning|zero[- ]shot/i.test(text)) {
    dirs.add('Few-Shot & Meta-Learning Classification');
  }
  if (/domain adaptation|domain generalization|cross[- ]scene|cross[- ]domain|open[- ]set/i.test(text)) {
    dirs.add('Cross-Scene Domain Adaptation & Generalization');
  }
  if (/lidar|sar\b|multimodal|multi[- ]source|multisource/i.test(text) && /classif|fusion|land/i.test(text)) {
    dirs.add('Multimodal HSI + LiDAR / SAR Fusion');
  }

  if (/mamba|state[- ]space|\bssm\b/i.test(text)) dirs.add('State-Space & Mamba Spectral Models');
  if (/graph|gcn\b|gnn\b|superpixel|gat\b/i.test(text) && !dirs.has('Hyperspectral Anomaly Detection')) {
    dirs.add('Graph & Superpixel Neural Networks');
  }
  if (/transformer|attention|vit\b|spectralformer/i.test(text) && !/unmixing|denois|super[- ]resolution|compressive|anomaly/i.test(text)) {
    dirs.add('Spectral Transformers & SpectralFormer');
  }
  if (/classif/i.test(text) && dirs.size === 0) {
    dirs.add('3D CNN & Hybrid Spectral-Spatial Nets');
  }

  if (/benchmark|dataset|survey|review/i.test(text)) {
    if (/unmixing|anomaly/i.test(text)) dirs.add('Unmixing & Anomaly Benchmarks');
    else if (/super[- ]resolution|denois|reconstruction/i.test(text)) dirs.add('HSI Restoration & Reconstruction Benchmarks');
    else if (/uav|lidar|multimodal/i.test(text)) dirs.add('Multimodal Urban & UAV Benchmarks');
    else dirs.add('Classic Airborne Classification Benchmarks');
  }

  if (dirs.size === 0) dirs.add('3D CNN & Hybrid Spectral-Spatial Nets');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/foundation model|spectralgpt|hypersigma|pre[- ]train/i.test(text)) return 'Spectral foundation model';
  if (/mamba|state[- ]space|\bssm\b/i.test(text)) return 'Spatial-spectral Mamba (SSM)';
  if (/unfolding|compressive|cassi/i.test(text)) return 'Deep-unfolding spectral reconstruction';
  if (/unmixing|endmember/i.test(text)) return /autoencoder|vae/i.test(text) ? 'Autoencoder blind unmixing' : 'Spectral unmixing model';
  if (/anomaly/i.test(text)) return 'Hyperspectral anomaly detector';
  if (/diffusion/i.test(text)) return 'Spectral diffusion model';
  if (/graph|gcn|gnn|superpixel/i.test(text)) return 'Spectral-spatial GNN';
  if (/transformer|spectralformer/i.test(text)) return 'Spectral-spatial Transformer';
  if (/few[- ]shot|domain adaptation|domain generalization/i.test(text)) return 'Cross-scene / few-shot HSI';
  if (/low[- ]rank|tensor|sparse/i.test(text)) return 'Low-rank / tensor model';
  if (/lidar|multimodal|fusion/i.test(text)) return 'Multimodal HSI fusion';
  if (/band selection/i.test(text)) return 'Spectral band selection';
  return '3D / hybrid spectral-spatial CNN';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'hyperspectral image classification',
      'hyperspectral image classification transformer mamba',
      'hyperspectral unmixing',
      'hyperspectral anomaly detection',
      'hyperspectral image denoising restoration',
      'hyperspectral image super-resolution fusion',
      'hyperspectral few-shot cross-scene domain adaptation',
      'hyperspectral LiDAR multimodal fusion',
      'hyperspectral change detection band selection',
      'hyperspectral foundation model self-supervised',
    ],
    rows: 100,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'hyperspectral classification',
      'hyperspectral unmixing anomaly fusion',
      'hyperspectral super-resolution denoising',
    ],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['RSE'],
    queries: ['hyperspectral classification deep learning', 'hyperspectral unmixing'],
    rows: 70,
    minCitesOlder: 15,
  },
  {
    ...byLabel['JAG'],
    queries: ['hyperspectral classification', 'hyperspectral unmixing anomaly fusion'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE GRSM'],
    queries: ['hyperspectral', 'spectral unmixing'],
    rows: 80,
    minCitesOlder: 0,
  },
  {
    ...byLabel['GISci & RS'],
    queries: ['hyperspectral'],
    rows: 60,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['GSIS'],
    queries: ['hyperspectral'],
    rows: 60,
    minCitesOlder: 5,
    sortRecent: true,
  },
  {
    ...byLabel['TPAMI'],
    queries: ['hyperspectral', 'spectral compressive imaging'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IJCV'],
    queries: ['hyperspectral', 'spectral reconstruction'],
    rows: 50,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IEEE TIP'],
    queries: [
      'hyperspectral image classification',
      'hyperspectral image denoising super-resolution',
      'hyperspectral unmixing fusion',
      'hyperspectral anomaly detection',
    ],
    rows: 90,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...byLabel['InfoFusion'],
    queries: ['hyperspectral classification fusion', 'hyperspectral super-resolution LiDAR', 'hyperspectral unmixing anomaly'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['PR'],
    queries: ['hyperspectral image classification', 'hyperspectral anomaly unmixing'],
    rows: 80,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TNNLS'],
    queries: ['hyperspectral image classification', 'hyperspectral unmixing denoising anomaly'],
    rows: 80,
    minCitesOlder: 12,
  },
  {
    ...byLabel['TCSVT'],
    queries: ['hyperspectral image classification', 'hyperspectral super-resolution denoising'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['TMM'],
    queries: ['hyperspectral image'],
    rows: 60,
    minCitesOlder: 10,
  },
  {
    ...byLabel['AAAI'],
    queries: ['hyperspectral image', 'spectral compressive imaging'],
    rows: 80,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'hyperspectral-image-analysis',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title) => HSI_SIGNAL.test(title),
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    'ti:hyperspectral AND (ti:classification OR ti:unmixing OR ti:anomaly OR ti:transformer OR ti:mamba)',
    'ti:hyperspectral AND (ti:"super-resolution" OR ti:denoising OR ti:fusion OR ti:reconstruction OR ti:foundation)',
    'ti:"spectral compressive" OR ti:"spectral reconstruction" OR ti:SpectralGPT OR ti:HyperSIGMA',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'hyperspectral image',
    'spectral reconstruction',
    'hyperspectral unmixing',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 240,
});
