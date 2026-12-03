/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Remote Sensing Image Restoration, Super-Resolution & Multi-Source Fusion (P4).
 *
 * Output: prisma/fixtures/rsrf-bibliography.json
 */
import path from 'node:path';
import { RS_BASE_JOURNALS, runDomainHarvest } from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/rsrf-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'PNN', query: 'Pansharpening by Convolutional Neural Networks', year: 2016, venue: 'Remote Sensing', doi: '10.3390/rs8070594', directions: ['CNN & Residual Pansharpening'], method: 'CNN pansharpening' },
  { shortTitle: 'PanNet', query: 'PanNet: A Deep Network Architecture for Pan-Sharpening', year: 2017, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['CNN & Residual Pansharpening'], method: 'High-frequency residual pansharpening' },
  { shortTitle: 'FusionNet', query: 'Detail Injection-Based Deep Convolutional Neural Networks for Pansharpening', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['CNN & Residual Pansharpening'], method: 'Detail-injection CNN' },
  { shortTitle: 'LagConv', query: 'LAGConv: Local-Context Adaptive Convolution Kernels with Global Harmonic Bias for Pansharpening', year: 2022, venue: 'Proceedings of the AAAI Conference on Artificial Intelligence', directions: ['CNN & Residual Pansharpening'], method: 'Adaptive kernel pansharpening' },
  { shortTitle: 'PanCollection', query: 'Machine Learning in Pansharpening: A benchmark, from shallow to deep networks', year: 2022, venue: 'IEEE Geoscience and Remote Sensing Magazine', directions: ['Pansharpening & Fusion Benchmarks'], method: 'Pansharpening benchmark suite' },
  { shortTitle: 'PanDiff', query: 'PanDiff: A Novel Pansharpening Method Based on Denoising Diffusion Probabilistic Model', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Transformer, Mamba & Diffusion Pansharpening'], method: 'Diffusion pansharpening' },
  { shortTitle: 'LGCNet', query: 'Super-Resolution for Remote Sensing Images via Local–Global Combined Network', year: 2017, venue: 'IEEE Geoscience and Remote Sensing Letters', doi: '10.1109/lgrs.2017.2704122', directions: ['Single-Image RS Super-Resolution (SISR)'], method: 'Local-global CNN SR' },
  { shortTitle: 'TransENet', query: 'Transformer-Based Multistage Enhancement for Remote Sensing Image Super-Resolution', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', doi: '10.1109/tgrs.2021.3136190', directions: ['Single-Image RS Super-Resolution (SISR)'], method: 'Transformer RS super-resolution' },
  { shortTitle: 'EDiffSR', query: 'EDiffSR: An Efficient Diffusion Probabilistic Model for Remote Sensing Image Super-Resolution', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Diffusion & Generative RS Super-Resolution'], method: 'Diffusion RS super-resolution' },
  { shortTitle: 'HighRes-net', query: 'HighRes-net: Recursive Fusion for Multi-Frame Super-Resolution of Satellite Imagery', year: 2020, venue: 'IEEE Transactions on Geoscience and Remote Sensing', arxivId: '2002.06460', directions: ['Multi-Temporal & Multi-Frame SR (MISR)'], method: 'Recursive multi-frame SR' },
  { shortTitle: 'RAMS', query: 'Multi-Image Super Resolution of Remotely Sensed Images Using Residual Attention Deep Neural Networks', year: 2020, venue: 'Remote Sensing', doi: '10.3390/rs12142207', directions: ['Multi-Temporal & Multi-Frame SR (MISR)'], method: '3D attention multi-image SR' },
  { shortTitle: 'TR-MISR', query: 'TR-MISR: Multiimage Super-Resolution Based on Feature Fusion With Transformers', year: 2022, venue: 'IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing', doi: '10.1109/jstars.2022.3143532', directions: ['Multi-Temporal & Multi-Frame SR (MISR)'], method: 'Transformer multi-frame SR' },
  { shortTitle: 'WorldStrat', query: 'Open High-Resolution Satellite Imagery: The WorldStrat Dataset', year: 2022, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', doi: '10.52202/068431-1884', directions: ['Real-World & Blind Satellite Super-Resolution', 'RS Super-Resolution Benchmarks'], method: 'Cross-sensor real SR benchmark' },
  { shortTitle: 'Spa-GAN', query: 'Cloud Removal for Remote Sensing Imagery via Spatial Attention Generative Adversarial Network', year: 2020, venue: 'IEEE Transactions on Geoscience and Remote Sensing', arxivId: '2009.13015', directions: ['Optical Cloud Removal & Dehazing', 'Cloud Removal & Dehazing Benchmarks'], method: 'Spatial attention cloud GAN' },
  { shortTitle: 'DSen2-CR', query: 'Cloud removal in Sentinel-2 imagery using a deep residual neural network and SAR-optical data fusion', year: 2020, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['SAR-Guided Multimodal Cloud Removal', 'Cloud Removal & Dehazing Benchmarks'], method: 'SAR-optical cloud removal' },
  { shortTitle: 'GLF-CR', query: 'SAR-guided optical cloud removal using global-local fusion', year: 2022, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', doi: '10.1016/j.isprsjprs.2022.07.018', directions: ['SAR-Guided Multimodal Cloud Removal'], method: 'Global-local SAR cloud fusion' },
  { shortTitle: 'UnCRtainTS', query: 'UnCRtainTS: Uncertainty Quantification for Cloud Removal in Optical Satellite Time Series', year: 2023, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops (CVPRW)', arxivId: '2304.05464', directions: ['Multi-Temporal Cloud Reconstruction', 'SAR-Guided Multimodal Cloud Removal'], method: 'Uncertainty-aware temporal cloud removal' },
  { shortTitle: 'SEN1-2', query: 'The SEN1-2 Dataset for Deep Learning in SAR-Optical Data Fusion', year: 2018, venue: 'ISPRS Annals of the Photogrammetry, Remote Sensing and Spatial Information Sciences', doi: '10.5194/isprs-annals-iv-1-141-2018', directions: ['SAR-to-Optical Image Translation', 'Registration & SAR Translation Benchmarks'], method: 'SAR-optical fusion benchmark' },
  { shortTitle: 'SAR-CNN', query: 'SAR image despeckling through convolutional neural networks', year: 2017, venue: 'IEEE International Geoscience and Remote Sensing Symposium (IGARSS)', doi: '10.1109/igarss.2017.8128234', directions: ['Supervised & Transformer SAR Despeckling'], method: 'Residual CNN despeckling' },
  { shortTitle: 'SAR2SAR', query: 'SAR2SAR: A Semi-Supervised Despeckling Algorithm for SAR Images', year: 2021, venue: 'IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing', doi: '10.1109/jstars.2021.3071864', directions: ['Self-Supervised & Unpaired SAR Despeckling'], method: 'Noise2Noise SAR despeckling' },
  { shortTitle: 'MERLIN', query: 'As If by Magic: Self-Supervised Training of Deep Despeckling Networks With MERLIN', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', doi: '10.1109/tgrs.2021.3128621', directions: ['Self-Supervised & Unpaired SAR Despeckling'], method: 'Complex-SAR self-supervised despeckling' },
  { shortTitle: 'RIFT', query: 'RIFT: Multi-Modal Image Matching Based on Radiation-Variation Insensitive Feature Transform', year: 2020, venue: 'IEEE Transactions on Image Processing', directions: ['Optical–SAR Multimodal Registration', 'Feature Matching & Structural Descriptors'], method: 'Phase-congruency multimodal matching' },
  { shortTitle: 'CFOG', query: 'Fast and Robust Matching for Multimodal Remote Sensing Image Registration', year: 2019, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Optical–SAR Multimodal Registration', 'Feature Matching & Structural Descriptors'], method: 'Dense structural descriptor matching' },
];

const RS_SIGNAL =
  /remote sensing|satellite|aerial|geospatial|earth observation|pansharpen|pan-sharpen|sentinel|landsat|worldview|gaofen|proba-v|\bsar\b|synthetic aperture radar|insar|polsar|cloud removal|thin cloud|thick cloud|sar-to-optical|optical-to-sar|optical and sar|despeckl/i;

const RESTORE_SIGNAL =
  /pansharpen|pan[- ]sharpen|super[- ]resolution|cloud removal|cloud reconstruction|cloud[- ]free|dehazing|haze removal|despeckl|speckle (reduction|removal|suppression|filter)|sar[- ]to[- ]optical|optical[- ]to[- ]sar|image registration|image matching.*(multimodal|sar|remote sensing|optical)|shadow removal|inpainting.*(remote sensing|satellite|cloud)|phase filtering|destriping|deblurring.*(remote sensing|satellite|aerial)|image restoration.*(remote sensing|satellite|aerial)|image enhancement.*(remote sensing|satellite|aerial)|spatiotemporal fusion/i;

const EXCLUDE_TITLE =
  /hyperspectral(?!.*pansharpen|.*cloud|.*registration)|medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|pathology|ultrasound|chest x-ray|surgical|autonomous driving|face |portrait|anime|video super-resolution(?!.*satellite)|semantic segmentation(?!.*cloud|.*fusion)|object detection(?!.*fusion)|change detection(?!.*registration)|image captioning|question answering|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'RGB', 'PAN', 'MS', 'SR', 'CNN', 'GAN', 'RS', 'MISR', 'SISR', 'InSAR', 'PolSAR'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|remote|sensing|satellite|aerial|images?|imagery)$/i.test(
          w,
        ),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/pansharpen|pan[- ]sharpen/i.test(text)) {
    if (/unsupervised|full[- ]resolution|self[- ]supervised|zero[- ]shot/i.test(text)) {
      dirs.add('Unsupervised & Full-Resolution Pansharpening');
    } else if (/cross[- ]sensor|generaliz|domain/i.test(text)) {
      dirs.add('Cross-Sensor & Generalizable Pansharpening');
    } else if (/transformer|mamba|state[- ]space|diffusion/i.test(text)) {
      dirs.add('Transformer, Mamba & Diffusion Pansharpening');
    } else {
      dirs.add('CNN & Residual Pansharpening');
    }
  }

  if (/cloud removal|cloud reconstruction|dehazing|haze removal|thin cloud|thick cloud/i.test(text)) {
    if (/\bsar\b|synthetic aperture radar|multimodal|sentinel-1/i.test(text)) {
      dirs.add('SAR-Guided Multimodal Cloud Removal');
    } else if (/multi[- ]temporal|multitemporal|time[- ]series|sequence/i.test(text)) {
      dirs.add('Multi-Temporal Cloud Reconstruction');
    } else {
      dirs.add('Optical Cloud Removal & Dehazing');
    }
  }
  if (/shadow removal|destrip|radiometric/i.test(text)) dirs.add('Shadow Removal & Radiometric Restoration');

  if (/despeckl|speckle/i.test(text)) {
    if (/self[- ]supervised|unsupervised|noise2noise|blind|unpaired/i.test(text)) {
      dirs.add('Self-Supervised & Unpaired SAR Despeckling');
    } else {
      dirs.add('Supervised & Transformer SAR Despeckling');
    }
  }
  if (/sar[- ]to[- ]optical|optical[- ]to[- ]sar|sar.*optical.*translation|colorization.*sar/i.test(text)) {
    dirs.add('SAR-to-Optical Image Translation');
  }
  if (/insar|interferometric.*phase|phase filter/i.test(text)) {
    dirs.add('InSAR Phase Filtering & Coherence Restoration');
  }

  if (/registration|image matching|feature matching|template matching|homography/i.test(text)) {
    if (/\bsar\b|optical.*sar|sar.*optical/i.test(text)) dirs.add('Optical–SAR Multimodal Registration');
    else if (/homography|optical flow|dense.*match/i.test(text)) dirs.add('Deep Homography & Dense Optical Flow');
    else dirs.add('Feature Matching & Structural Descriptors');
  }
  if (/spatiotemporal fusion|multi[- ]source.*fusion|multimodal.*fusion/i.test(text) && !/pansharpen|cloud/i.test(text)) {
    dirs.add('Multi-Sensor & Multi-Modal Image Fusion');
  }

  if (/super[- ]resolution/i.test(text)) {
    if (/multi[- ]frame|multi[- ]image|multi[- ]temporal|proba-v|\bmisr\b/i.test(text)) {
      dirs.add('Multi-Temporal & Multi-Frame SR (MISR)');
    } else if (/diffusion|generative|gan\b/i.test(text)) {
      dirs.add('Diffusion & Generative RS Super-Resolution');
    } else if (/real[- ]world|blind|cross[- ]sensor|sentinel-2/i.test(text)) {
      dirs.add('Real-World & Blind Satellite Super-Resolution');
    } else {
      dirs.add('Single-Image RS Super-Resolution (SISR)');
    }
  }

  if (/benchmark|dataset|survey|review/i.test(text)) {
    if (/pansharpen/i.test(text)) dirs.add('Pansharpening & Fusion Benchmarks');
    else if (/cloud|haze/i.test(text)) dirs.add('Cloud Removal & Dehazing Benchmarks');
    else if (/super[- ]resolution/i.test(text)) dirs.add('RS Super-Resolution Benchmarks');
    else if (/registration|matching|despeckl|translation/i.test(text)) dirs.add('Registration & SAR Translation Benchmarks');
  }

  if (dirs.size === 0) dirs.add('CNN & Residual Pansharpening');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/diffusion|score[- ]based/i.test(text)) return 'Diffusion restoration model';
  if (/mamba|state[- ]space|\bssm\b/i.test(text)) return 'State space restoration (Mamba)';
  if (/transformer|swin|\bvit\b/i.test(text)) return 'Restoration Transformer';
  if (/unfolding|deep unroll|variational|physics/i.test(text)) return 'Deep unfolding / physics-guided';
  if (/self[- ]supervised|unsupervised|noise2noise|zero[- ]shot/i.test(text)) return 'Self-supervised restoration';
  if (/gan\b|adversarial/i.test(text)) return 'Generative adversarial network';
  if (/registration|matching|descriptor|phase congruency/i.test(text)) return 'Multimodal registration';
  if (/spatiotemporal fusion|multi[- ]temporal|multi[- ]frame/i.test(text)) return 'Multi-temporal fusion';
  if (/attention|detail injection|residual/i.test(text)) return 'Detail-injection / attention CNN';
  return 'Convolutional restoration network';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'pansharpening deep learning',
      'remote sensing super-resolution',
      'cloud removal remote sensing',
      'SAR despeckling deep learning',
      'SAR to optical image translation',
      'multimodal remote sensing image registration',
      'optical SAR image matching registration',
      'dehazing haze removal remote sensing',
      'spatiotemporal fusion remote sensing',
      'InSAR phase filtering deep learning',
    ],
    rows: 100,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'cloud removal SAR optical',
      'pansharpening super-resolution',
      'image registration matching optical SAR',
      'SAR despeckling translation',
    ],
    rows: 90,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['RSE'],
    queries: ['spatiotemporal fusion', 'cloud removal', 'super-resolution satellite'],
    rows: 70,
    minCitesOlder: 15,
  },
  {
    ...byLabel['JAG'],
    queries: ['cloud removal', 'super-resolution pansharpening', 'image registration matching'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE GRSM'],
    queries: ['pansharpening', 'despeckling', 'cloud removal registration fusion'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['GISci & RS'],
    queries: ['pansharpening super-resolution', 'cloud removal registration'],
    rows: 60,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['GSIS'],
    queries: ['pansharpening super-resolution', 'cloud removal registration matching'],
    rows: 60,
    minCitesOlder: 5,
    sortRecent: true,
  },
  {
    ...byLabel['TPAMI'],
    queries: ['pansharpening', 'remote sensing super-resolution', 'multimodal image registration SAR'],
    rows: 50,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IJCV'],
    queries: ['pansharpening', 'satellite super-resolution', 'multimodal registration'],
    rows: 50,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IEEE TIP'],
    queries: [
      'pansharpening',
      'remote sensing super-resolution',
      'SAR despeckling',
      'multimodal remote sensing registration matching',
      'remote sensing cloud removal dehazing',
    ],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['InfoFusion'],
    queries: ['pansharpening', 'remote sensing image fusion registration', 'SAR optical cloud removal translation'],
    rows: 90,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['PR'],
    queries: ['pansharpening', 'remote sensing super-resolution registration', 'SAR despeckling'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TNNLS'],
    queries: ['pansharpening', 'remote sensing super-resolution cloud removal'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TCSVT'],
    queries: ['pansharpening', 'remote sensing super-resolution', 'remote sensing cloud removal dehazing registration'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['TMM'],
    queries: ['pansharpening', 'remote sensing super-resolution cloud removal'],
    rows: 60,
    minCitesOlder: 10,
  },
  {
    ...byLabel['AAAI'],
    queries: ['pansharpening', 'remote sensing super-resolution', 'cloud removal satellite'],
    rows: 80,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'remote-sensing-image-restoration-fusion',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title, rsNative) => {
    if (!RESTORE_SIGNAL.test(title)) return false;
    return rsNative ? true : RS_SIGNAL.test(title);
  },
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    'ti:pansharpening OR ti:"pan-sharpening"',
    '(ti:"remote sensing" OR ti:satellite OR ti:aerial) AND (ti:"super-resolution" OR ti:"cloud removal" OR ti:dehazing OR ti:registration)',
    'ti:despeckling OR ti:"SAR-to-optical" OR ti:"SAR to optical"',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'pansharpening',
    'remote sensing super-resolution',
    'cloud removal remote sensing',
    'SAR optical registration',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 220,
});
