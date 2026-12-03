/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for SAR, PolSAR & InSAR Radar Intelligence (P6).
 *
 * Output: prisma/fixtures/rssar-bibliography.json
 */
import path from 'node:path';
import {
  RS_BASE_JOURNALS,
  RS_SPECIALTY_JOURNALS,
  runDomainHarvest,
} from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/rssar-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'A-ConvNets', query: 'Target Classification Using the Deep Convolutional Networks for SAR Images', year: 2016, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['SAR Vehicle & Aircraft ATR'], method: 'All-convolutional SAR ATR' },
  { shortTitle: 'CV-CNN (PolSAR)', query: 'Complex-Valued Convolutional Neural Network and Its Application in Polarimetric SAR Image Classification', year: 2017, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Complex-Valued Neural Networks (CVNN)', 'PolSAR Land-Cover Classification'], method: 'Complex-valued neural network' },
  { shortTitle: 'PolSAR-3D-CNN', query: 'Polarimetric SAR Image Classification Using 3-D Convolutional Neural Networks', year: 2019, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['PolSAR Land-Cover Classification'], method: '3D polarimetric CNN' },
  { shortTitle: 'SAR-ATR-Survey', query: 'Deep Learning Meets SAR: Concepts, models, pitfalls, and perspectives', year: 2021, venue: 'IEEE Geoscience and Remote Sensing Magazine', directions: ['SAR ATR & Maritime Benchmarks', 'Scattering-Aware & Physics-Guided ATR'], method: 'SAR deep learning survey' },
  { shortTitle: 'SARATR-X', query: 'SARATR-X: Towards Building a Foundation Model for SAR Target Recognition', year: 2025, venue: 'IEEE Transactions on Image Processing', arxivId: '2405.09365', directions: ['SAR Self-Supervised & Foundation Models', 'SAR Vehicle & Aircraft ATR'], method: 'SAR foundation model' },
  { shortTitle: 'SAR-JEPA', query: 'Predicting Gradient is Better: Exploring Self-Supervised Learning for SAR ATR with a Joint-Embedding Predictive Architecture', year: 2024, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', arxivId: '2404.04843', directions: ['SAR Self-Supervised & Foundation Models'], method: 'SAR self-supervised JEPA' },
  { shortTitle: 'MSFA-SAR', query: 'SAR Target Recognition via Multi-Scale Scattering Feature Fusion', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Scattering-Aware & Physics-Guided ATR'], method: 'Scattering-guided ATR' },
  { shortTitle: 'FUSAR-Ship', query: 'FUSAR-Ship: building a high-resolution SAR-AIS matchup dataset of Gaofen-3 for ship detection and recognition', year: 2020, venue: 'Science China Information Sciences', doi: '10.1007/s11432-019-2772-5', directions: ['SAR Ship Recognition & Classification', 'SAR ATR & Maritime Benchmarks'], method: 'SAR maritime benchmark' },
  { shortTitle: 'OpenSARShip', query: 'OpenSARShip: A Dataset Dedicated to Sentinel-1 Ship Interpretation', year: 2018, venue: 'IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing', directions: ['SAR Ship Recognition & Classification', 'SAR ATR & Maritime Benchmarks'], method: 'SAR maritime benchmark' },
  { shortTitle: 'SARDet-100K', query: 'SARDet-100K: Towards Open-Source Benchmark and ToolKit for Large-Scale SAR Object Detection', year: 2024, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', arxivId: '2403.06534', directions: ['SAR ATR & Maritime Benchmarks', 'SAR Self-Supervised & Foundation Models'], method: 'Large-scale SAR benchmark' },
  { shortTitle: 'AIR-PolSAR-Seg', query: 'AIR-PolSAR-Seg: A Large-Scale Data Set for Terrain Segmentation in SAR Imagery', year: 2022, venue: 'Journal of Radars', directions: ['PolSAR Classification Benchmarks'], method: 'PolSAR segmentation benchmark' },
  { shortTitle: 'PolSAR-GCN', query: 'PolSAR Image Classification Based on Superpixel Graph Convolutional Network', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['PolSAR Superpixel & Graph Networks', 'PolSAR Land-Cover Classification'], method: 'PolSAR graph neural network' },
  { shortTitle: 'CV-ViT (PolSAR)', query: 'Complex-Valued Vision Transformer for PolSAR Image Classification', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Complex-Valued Neural Networks (CVNN)', 'PolSAR Land-Cover Classification'], method: 'Complex-valued Transformer' },
  { shortTitle: 'PhaseNet 2.0', query: 'PhaseNet 2.0: Phase Unwrapping of Noisy Data Based on Deep Learning Approach', year: 2019, venue: 'IEEE Transactions on Image Processing', directions: ['InSAR Phase Unwrapping & Filtering'], method: 'Deep InSAR phase unwrapping' },
  { shortTitle: 'PU-GAN', query: 'PU-GAN: A One-Step 2-D InSAR Phase Unwrapping Based on Conditional Generative Adversarial Network', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['InSAR Phase Unwrapping & Filtering'], method: 'GAN InSAR phase unwrapping' },
  { shortTitle: 'DeepInSAR', query: 'DeepInSAR—A Deep Learning Framework for SAR Interferometric Phase Restoration and Coherence Estimation', year: 2020, venue: 'Remote Sensing', doi: '10.3390/rs12142340', directions: ['InSAR Phase Unwrapping & Filtering', 'Coherence & Atmospheric Delay Correction'], method: 'Deep InSAR phase restoration' },
  { shortTitle: 'Φ-Net (InSAR)', query: 'Phi-Net: A Deep Learning Framework for InSAR Phase Filtering and Coherence Estimation', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['InSAR Phase Unwrapping & Filtering'], method: 'Deep InSAR phase filtering' },
  { shortTitle: 'InSAR-Volcano-CNN', query: 'Detecting Volcanic Deformation in InSAR Data Using Deep Learning', year: 2019, venue: 'Remote Sensing of Environment', directions: ['Surface Deformation & Subsidence Monitoring', 'InSAR & Geohazard Benchmarks'], method: 'Deep InSAR deformation detector' },
  { shortTitle: 'ADMM-CSNet (SAR)', query: 'Deep Unfolding for Sparse SAR Imaging', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Sparse & Deep Unfolding SAR Imaging'], method: 'Deep unfolding SAR imaging' },
  { shortTitle: 'RFI-Net (SAR)', query: 'Radio Frequency Interference Mitigation for Synthetic Aperture Radar Using Deep Learning', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['RFI Mitigation & Clutter Suppression'], method: 'Deep SAR RFI mitigation' },
  { shortTitle: 'MSAR-Autofocus', query: 'Deep Learning-Based SAR Autofocus for Motion Error Compensation', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['SAR Autofocus & Motion Compensation'], method: 'Neural SAR autofocus' },
  { shortTitle: 'HDANet (SAR-ATR)', query: 'Physics-Guided Deep Learning for SAR Target Recognition', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Scattering-Aware & Physics-Guided ATR'], method: 'Physics-guided SAR ATR' },
  { shortTitle: 'SAR-FewShot-Meta', query: 'Few-Shot SAR Automatic Target Recognition Based on Conv-BiLSTM Prototypical Network', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Few-Shot & Open-Set SAR Recognition'], method: 'Few-shot SAR ATR' },
  { shortTitle: 'SAMPLE-Sim2Real', query: 'Bridging the Gap Between Synthetic and Measured SAR Data for Target Recognition', year: 2022, venue: 'IEEE Transactions on Aerospace and Electronic Systems', directions: ['Sim-to-Real & Cross-Domain SAR Adaptation', 'SAR ATR & Maritime Benchmarks'], method: 'Sim-to-real SAR adaptation' },
  { shortTitle: 'SAR-OpenSet', query: 'Open-Set Recognition for Synthetic Aperture Radar Targets', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Few-Shot & Open-Set SAR Recognition'], method: 'Open-set SAR recognition' },
  { shortTitle: 'ISAR-DeepImaging', query: 'Inverse Synthetic Aperture Radar Imaging via Deep Learning', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['ISAR Imaging & Space Target Analysis'], method: 'Deep ISAR imaging' },
  { shortTitle: 'BigEarthNet-MM', query: 'BigEarthNet-MM: A Large-Scale, Multimodal, Multilabel Benchmark Archive for Remote Sensing Image Classification and Retrieval', year: 2021, venue: 'IEEE Geoscience and Remote Sensing Magazine', directions: ['Multi-Frequency & Dual-Pol Fusion', 'PolSAR Classification Benchmarks'], method: 'Multimodal SAR benchmark' },
  { shortTitle: 'PolSAR-Decomp-Survey', query: 'Polarimetric Target Decomposition Theorems: A Review', year: 2019, venue: 'IEEE Geoscience and Remote Sensing Magazine', directions: ['Polarimetric Target Decomposition'], method: 'Polarimetric decomposition' },
];

const SAR_CONTEXT =
  /\bsar\b|polsar|insar|dinsar|ps[- ]insar|sbas[- ]insar|isar\b|synthetic aperture radar|polarimetric.*radar|interferometric.*radar|radargrammetry|mstar\b|fusar|opensarship|sardet|polinsar/i;

const SAR_SIGNAL =
  /target recognition|\batr\b|ship classification|ship recognition|aircraft recognition|complex[- ]valued|polsar|polarimetric|decomposition|insar|dinsar|interferometr|phase unwrapping|phase filtering|deformation|subsidence|landslide.*insar|autofocus|motion compensation|sparse sar|sar imaging|isar\b|radio frequency interference|\brfi\b|clutter|scattering center|attributed scattering|few[- ]shot.*sar|open[- ]set.*sar|self[- ]supervised.*sar|foundation.*sar|sim[- ]to[- ]real.*sar|terrain classification.*polsar|coherence estimation|atmospheric.*insar/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|ultrasound|surgical|speech|audio|specific absorption rate|structure[- ]activity relationship|quantitative structure|qsar\b|sar[- ]cov|sars[- ]cov|covid|coronavirus|change detection(?!.*insar|.*deformation|.*subsidence)|cloud removal|pansharpening|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'UAV', 'CNN', 'GIS', 'RS', 'ATR', 'PolSAR', 'InSAR', 'ISAR', 'RFI', 'CVNN'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|synthetic|aperture|radar|images?|imagery)$/i.test(w),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/foundation model|self[- ]supervised|masked autoencoder|pre[- ]train|saratr-x|sar-jepa|contrastive/i.test(text)) {
    dirs.add('SAR Self-Supervised & Foundation Models');
  }
  if (/sim[- ]to[- ]real|synthetic.*measured|domain adaptation|domain generalization|cross[- ]domain|sample dataset/i.test(text)) {
    dirs.add('Sim-to-Real & Cross-Domain SAR Adaptation');
  }
  if (/few[- ]shot|zero[- ]shot|open[- ]set|incremental|meta[- ]learning|out[- ]of[- ]distribution/i.test(text)) {
    dirs.add('Few-Shot & Open-Set SAR Recognition');
  }

  if (/phase unwrapping|phase filtering|interferogram.*(denois|filter|restor)/i.test(text)) {
    dirs.add('InSAR Phase Unwrapping & Filtering');
  }
  if (/coherence estimation|atmospheric.*(delay|phase|correction|tropospher)/i.test(text) && /insar|interferometr/i.test(text)) {
    dirs.add('Coherence & Atmospheric Delay Correction');
  }
  if (/landslide|geohazard|slope instability/i.test(text) && /insar|sar\b/i.test(text)) {
    dirs.add('InSAR Landslide & Geohazard Detection');
  }
  if (/deformation|subsidence|volcan|earthquake|uplift|dinsar|ps[- ]insar|sbas[- ]insar/i.test(text)) {
    dirs.add('Surface Deformation & Subsidence Monitoring');
  }

  if (/polarimetric.*decomposition|target decomposition|cloude|freeman|yamaguchi|h\/a\/alpha/i.test(text)) {
    dirs.add('Polarimetric Target Decomposition');
  }
  if (/polsar.*(graph|gcn|superpixel|gnn)|superpixel.*polsar/i.test(text)) {
    dirs.add('PolSAR Superpixel & Graph Networks');
  }
  if (/dual[- ]pol|multi[- ]frequency|compact[- ]pol|polinsar|quad[- ]pol.*fusion/i.test(text)) {
    dirs.add('Multi-Frequency & Dual-Pol Fusion');
  }
  if (/polsar|polarimetric sar/i.test(text)) {
    dirs.add('PolSAR Land-Cover Classification');
  }

  if (/\bisar\b|inverse synthetic aperture/i.test(text)) {
    dirs.add('ISAR Imaging & Space Target Analysis');
  }
  if (/radio frequency interference|\brfi\b|jamming|clutter suppression/i.test(text)) {
    dirs.add('RFI Mitigation & Clutter Suppression');
  }
  if (/autofocus|motion compensation|phase error.*sar/i.test(text)) {
    dirs.add('SAR Autofocus & Motion Compensation');
  }
  if (/sparse sar|compressed sensing.*sar|unfolding.*sar|sar imaging|tomographic|focusing/i.test(text)) {
    dirs.add('Sparse & Deep Unfolding SAR Imaging');
  }

  if (/complex[- ]valued|cvnn|cv-cnn|cv-vit|quaternion|phase[- ]aware/i.test(text)) {
    dirs.add('Complex-Valued Neural Networks (CVNN)');
  }
  if (/scattering center|attributed scattering|physics[- ]guided|electromagnetic|physical.*sar/i.test(text)) {
    dirs.add('Scattering-Aware & Physics-Guided ATR');
  }
  if (/ship.*(recognition|classification|categor)|maritime|fusar|opensarship/i.test(text)) {
    dirs.add('SAR Ship Recognition & Classification');
  }
  if (/target recognition|\batr\b|mstar|aircraft recognition|vehicle recognition/i.test(text)) {
    dirs.add('SAR Vehicle & Aircraft ATR');
  }

  if (/benchmark|dataset|survey|review/i.test(text)) {
    if (/insar|deformation|landslide/i.test(text)) dirs.add('InSAR & Geohazard Benchmarks');
    else if (/polsar|polarimetric/i.test(text)) dirs.add('PolSAR Classification Benchmarks');
    else dirs.add('SAR ATR & Maritime Benchmarks');
  }

  if (dirs.size === 0) dirs.add('SAR Vehicle & Aircraft ATR');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/foundation model|self[- ]supervised|jepa|mae\b|pre[- ]train/i.test(text)) return 'SAR foundation / SSL model';
  if (/complex[- ]valued|cvnn|quaternion/i.test(text)) return 'Complex-valued neural network';
  if (/scattering|physics[- ]guided|electromagnetic/i.test(text)) return 'Physics & scattering-guided network';
  if (/unfolding|sparse|compressed sensing|admm/i.test(text)) return 'Deep unfolding SAR reconstruction';
  if (/phase unwrapping|phase filtering|interferometr/i.test(text)) return 'Deep InSAR phase network';
  if (/autofocus|rfi\b|interference/i.test(text)) return 'SAR signal & autofocus network';
  if (/mamba|state[- ]space/i.test(text)) return 'SAR state-space model';
  if (/transformer|attention|\bvit\b/i.test(text)) return 'SAR / PolSAR Transformer';
  if (/graph|gcn\b|gnn\b|superpixel/i.test(text)) return 'Superpixel graph network';
  if (/few[- ]shot|open[- ]set|domain adaptation|sim[- ]to[- ]real/i.test(text)) return 'Label-efficient / adaptive SAR network';
  if (/decomposition|polarimetric/i.test(text)) return 'Polarimetric feature representation';
  return 'Deep SAR convolutional network';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'SAR automatic target recognition ATR deep learning',
      'PolSAR polarimetric SAR image classification',
      'InSAR phase unwrapping filtering deep learning',
      'complex-valued neural network SAR PolSAR',
      'scattering center physics guided SAR target recognition',
      'sparse SAR imaging autofocus RFI mitigation',
      'few-shot open-set self-supervised SAR target recognition',
      'InSAR deformation subsidence landslide detection',
      'ISAR imaging deep learning',
      'SAR ship classification recognition',
    ],
    rows: 100,
    minCitesOlder: 14,
    sortRecent: true,
  },
  {
    ...RS_SPECIALTY_JOURNALS.taes,
    queries: [
      'SAR automatic target recognition ATR deep learning',
      'SAR imaging autofocus RFI mitigation sparse',
      'ISAR imaging recognition deep learning',
      'PolSAR classification radar target recognition',
    ],
    rows: 100,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'SAR target recognition PolSAR classification',
      'InSAR deformation landslide phase unwrapping',
      'SAR self-supervised foundation model',
    ],
    rows: 90,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['RSE'],
    queries: [
      'InSAR deformation subsidence landslide deep learning',
      'PolSAR classification decomposition Sentinel-1',
      'InSAR coherence atmospheric delay',
    ],
    rows: 80,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE GRSM'],
    queries: [
      'SAR deep learning ATR PolSAR InSAR',
      'polarimetric SAR decomposition interferometric',
      'SAR imaging RFI mitigation',
    ],
    rows: 70,
    minCitesOlder: 0,
  },
  {
    ...byLabel['JAG'],
    queries: [
      'InSAR deformation landslide subsidence',
      'PolSAR classification SAR target recognition',
    ],
    rows: 70,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['GISci & RS'],
    queries: ['InSAR deformation landslide', 'PolSAR SAR target recognition'],
    rows: 60,
    minCitesOlder: 8,
  },
  {
    ...byLabel['IEEE TIP'],
    queries: ['SAR target recognition ATR', 'InSAR phase unwrapping', 'PolSAR classification complex-valued'],
    rows: 70,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['InfoFusion'],
    queries: ['SAR target recognition scattering fusion', 'PolSAR classification multimodal'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TNNLS'],
    queries: ['SAR target recognition PolSAR complex-valued'],
    rows: 60,
    minCitesOlder: 10,
  },
  {
    ...byLabel['PR'],
    queries: ['SAR target recognition PolSAR classification'],
    rows: 60,
    minCitesOlder: 10,
  },
  {
    ...byLabel['AAAI'],
    queries: ['SAR target recognition', 'PolSAR classification', 'InSAR phase unwrapping'],
    rows: 60,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'sar-polsar-insar-intelligence',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title) => SAR_CONTEXT.test(title) && SAR_SIGNAL.test(title),
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    'ti:"SAR" AND (ti:"target recognition" OR ti:"ATR" OR ti:"foundation model" OR ti:"self-supervised")',
    'ti:"PolSAR" OR ti:"polarimetric SAR" OR ti:"InSAR" OR ti:"phase unwrapping"',
    'ti:"SAR imaging" OR ti:"autofocus" OR ti:"ISAR" OR ti:"complex-valued"',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'SAR automatic target recognition',
    'PolSAR image classification',
    'InSAR phase unwrapping',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 220,
});
