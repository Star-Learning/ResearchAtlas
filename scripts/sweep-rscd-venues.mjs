/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Remote Sensing Change Detection (Standalone Atlas, P7).
 *
 * Output: prisma/fixtures/rscd-bibliography.json
 */
import path from 'node:path';
import { RS_BASE_JOURNALS, runDomainHarvest } from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/rscd-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'FC-Siam-Diff', query: 'Fully Convolutional Siamese Networks for Change Detection', year: 2018, venue: 'IEEE International Conference on Image Processing (ICIP)', directions: ['Siamese CNN & Difference Networks'], method: 'Siamese CNN change detector' },
  { shortTitle: 'STANet', query: 'A Spatial-Temporal Attention-Based Method and a New Dataset for Remote Sensing Image Change Detection', year: 2020, venue: 'Remote Sensing', doi: '10.3390/rs12101662', directions: ['Transformer & Attention Change Detection', 'Binary & Building CD Benchmarks'], method: 'Spatio-temporal attention CD' },
  { shortTitle: 'BIT', query: 'Remote Sensing Image Change Detection With Transformers', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Transformer & Attention Change Detection'], method: 'Bitemporal image Transformer' },
  { shortTitle: 'ChangeFormer', query: 'A Transformer-Based Siamese Network for Change Detection', year: 2022, venue: 'IEEE International Geoscience and Remote Sensing Symposium (IGARSS)', arxivId: '2201.01293', directions: ['Transformer & Attention Change Detection'], method: 'Siamese Transformer CD' },
  { shortTitle: 'SNUNet-CD', query: 'SNUNet-CD: A Densely Connected Siamese Network for Change Detection of VHR Images', year: 2022, venue: 'IEEE Geoscience and Remote Sensing Letters', directions: ['Siamese CNN & Difference Networks'], method: 'Dense nested Siamese CNN' },
  { shortTitle: 'DSIFN', query: 'A deeply supervised image fusion network for change detection in high resolution bi-temporal remote sensing images', year: 2020, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['Siamese CNN & Difference Networks', 'Binary & Building CD Benchmarks'], method: 'Deeply supervised fusion CD' },
  { shortTitle: 'ChangeStar', query: 'Change is Everywhere: Single-Temporal Supervised Object Change Detection in Remote Sensing Imagery', year: 2021, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Unsupervised & Self-Supervised CD', 'Instance & Object-Level Change Detection'], method: 'Single-temporal supervised CD' },
  { shortTitle: 'ChangeStar2', query: 'ChangeStar2: Exploring Single-Temporal Supervision for Remote Sensing Change Detection', year: 2024, venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', directions: ['Unsupervised & Self-Supervised CD'], method: 'Single-temporal supervised CD' },
  { shortTitle: 'ChangeMamba', query: 'ChangeMamba: Remote Sensing Change Detection with Spatio-Temporal State Space Model', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', arxivId: '2404.03425', directions: ['Mamba & State-Space Change Detection', 'Semantic Change Detection (SCD)'], method: 'State-space Mamba CD' },
  { shortTitle: 'CDMamba', query: 'CDMamba: Remote Sensing Image Change Detection with Mamba', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', arxivId: '2406.04207', directions: ['Mamba & State-Space Change Detection'], method: 'State-space Mamba CD' },
  { shortTitle: 'BAN', query: 'Foundation Model-Assisted Change Detection: A Bi-Temporal Adapter Network', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', arxivId: '2312.16463', directions: ['SAM, Foundation Model & VLM Change Detection'], method: 'Foundation-adapted CD' },
  { shortTitle: 'SAM-CD', query: 'Adapting Segment Anything Model for Change Detection in VHR Remote Sensing Images', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', arxivId: '2309.01429', directions: ['SAM, Foundation Model & VLM Change Detection'], method: 'SAM-adapted change detector' },
  { shortTitle: 'AnyChange', query: 'Segment Any Change', year: 2024, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', arxivId: '2402.01188', directions: ['SAM, Foundation Model & VLM Change Detection', 'Open-Vocabulary & Cross-Domain CD'], method: 'Zero-shot SAM change detector' },
  { shortTitle: 'Bi-SRNet', query: 'Bi-Temporal Semantic Reasoning for the Semantic Change Detection in HR Remote Sensing Images', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Semantic Change Detection (SCD)'], method: 'Semantic change reasoning' },
  { shortTitle: 'SECOND', query: 'Asymmetric Siamese Networks for Semantic Change Detection in Aerial Images', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Semantic Change Detection (SCD)', 'Semantic & Multi-Temporal CD Benchmarks'], method: 'Semantic change benchmark' },
  { shortTitle: 'S2Looking', query: 'S2Looking: A Satellite Side-Looking Dataset for Building Change Detection', year: 2021, venue: 'Remote Sensing', doi: '10.3390/rs13245094', directions: ['Off-Nadir & Misregistration-Robust CD', 'Binary & Building CD Benchmarks'], method: 'Off-nadir CD benchmark' },
  { shortTitle: 'WHU-CD', query: 'Fully Convolutional Networks for Multisource Building Extraction From an Open Aerial and Satellite Imagery Data Set', year: 2019, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Binary & Building CD Benchmarks', 'Lightweight & High-Resolution Building CD'], method: 'Building CD benchmark' },
  { shortTitle: 'SYSU-CD', query: 'A Deeply Supervised Attention Metric-Based Network and an Open Aerial Image Dataset for Remote Sensing Change Detection', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Binary & Building CD Benchmarks', 'Transformer & Attention Change Detection'], method: 'Attention metric CD' },
  { shortTitle: 'OSCD', query: 'Urban Change Detection for Multispectral Earth Observation Using Convolutional Neural Networks', year: 2018, venue: 'IEEE International Geoscience and Remote Sensing Symposium (IGARSS)', directions: ['Binary & Building CD Benchmarks'], method: 'Multispectral CD benchmark' },
  { shortTitle: 'xBD', query: 'Creating xBD: A Dataset for Assessing Building Damage from Satellite Imagery', year: 2019, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops (CVPRW)', directions: ['Post-Disaster Building Damage Assessment', 'Disaster & Heterogeneous CD Benchmarks'], method: 'Disaster damage benchmark' },
  { shortTitle: 'ChangeOS', query: 'Building Damage Assessment for Rapid Disaster Response With a Deep Object-Based Semantic Change Detection Framework: From Natural Disasters to Man-Made Disasters', year: 2021, venue: 'Remote Sensing of Environment', directions: ['Post-Disaster Building Damage Assessment', 'Instance & Object-Level Change Detection'], method: 'Object-based disaster CD' },
  { shortTitle: 'DynamicEarthNet', query: 'DynamicEarthNet: Daily Multi-Spectral Satellite Dataset for Semantic Change Segmentation', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Multi-Temporal & Time-Series CD', 'Semantic & Multi-Temporal CD Benchmarks'], method: 'Multi-temporal CD benchmark' },
  { shortTitle: 'Hi-UCD', query: 'Hi-UCD: A Large-scale Dataset for Urban Semantic Change Detection in Remote Sensing Imagery', year: 2020, venue: 'ISPRS Annals of the Photogrammetry, Remote Sensing and Spatial Information Sciences', arxivId: '2011.03247', directions: ['Semantic Change Detection (SCD)', 'Semantic & Multi-Temporal CD Benchmarks'], method: 'Urban semantic CD benchmark' },
  { shortTitle: 'HCD-Graph', query: 'Structure Consistency-Based Graph for Unsupervised Change Detection With Homogeneous and Heterogeneous Remote Sensing Images', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Cross-Sensor & Graph-Based HCD', 'Optical–SAR Heterogeneous CD'], method: 'Graph-based heterogeneous CD' },
  { shortTitle: 'X-Net / ACE-Net', query: 'Deep Image Translation With an Affinity-Based Change Prior for Unsupervised Multimodal Change Detection', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Optical–SAR Heterogeneous CD', 'Unsupervised & Self-Supervised CD'], method: 'Translation-based heterogeneous CD' },
  { shortTitle: 'SCCN', query: 'A Deep Convolutional Coupling Network for Change Detection Based on Heterogeneous Optical and Radar Images', year: 2018, venue: 'IEEE Transactions on Neural Networks and Learning Systems', directions: ['Optical–SAR Heterogeneous CD'], method: 'Coupled heterogeneous CD' },
  { shortTitle: 'SemiCD', query: 'Semi-Supervised Change Detection of Remote Sensing Images via Consistency Regularization', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Semi-Supervised & Weakly-Supervised CD'], method: 'Semi-supervised CD' },
  { shortTitle: 'TransUNetCD', query: 'TransUNetCD: A Hybrid Transformer Network for Change Detection in Optical Remote-Sensing Images', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Transformer & Attention Change Detection'], method: 'Hybrid Transformer CD' },
  { shortTitle: 'Changer', query: 'Changer: Feature Interaction is What You Need for Change Detection', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', arxivId: '2209.08290', directions: ['Siamese CNN & Difference Networks', 'Lightweight & High-Resolution Building CD'], method: 'Feature-exchange CD' },
  { shortTitle: 'A2Net', query: 'Lightweight Remote Sensing Change Detection With Progressive Feature Aggregation and Supervised Attention', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Lightweight & High-Resolution Building CD'], method: 'Lightweight progressive CD' },
  { shortTitle: 'GETNET', query: 'GETNET: A General End-to-End 2-D CNN Framework for Hyperspectral Image Change Detection', year: 2019, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Hyperspectral Change Detection'], method: 'Hyperspectral 2D-CNN CD' },
  { shortTitle: '3D-CD-ALS', query: 'Siamese KPConv: 3D Multiple Change Detection from Raw Point Clouds using Deep Learning', year: 2021, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['3D & Elevation Change Detection'], method: '3D point-cloud change detection' },
];

const CD_CONTEXT =
  /remote sensing|satellite|aerial|earth observation|urban|building|land[- ]cover|land[- ]use|bitemporal|bi[- ]temporal|multitemporal|multi[- ]temporal|\bsar\b|polsar|hyperspectral|multispectral|vhr\b|disaster|damage|levir|whu[- ]cd|second\b|s2looking|xbd\b|oscd\b|sysu[- ]cd/i;

const CD_SIGNAL =
  /change detection|building damage|damage assessment|semantic change|bitemporal.*change|bi[- ]temporal.*change|heterogeneous.*change|urban change|land[- ]cover change|land[- ]use change|change segmentation|change localization|segment any change|changemamba|changeformer|changestar|snunet/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|ultrasound|surgical|change[- ]point detection(?!.*remote sensing|.*satellite|.*land|.*forest)|time series change point|financial|stock|speech|audio|video surveillance|foreground detection|change captioning(?!.*change detection)|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'UAV', 'CNN', 'GIS', 'RS', 'VHR', 'CD', 'BCD', 'SCD', 'HCD', 'HSI'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|remote|sensing|images?|imagery|change|detection)$/i.test(w),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/segment anything|\bsam\b|foundation model|vision[- ]language|\bvlm\b|\bclip\b|anychange|sam-cd|\bban\b/i.test(text)) {
    dirs.add('SAM, Foundation Model & VLM Change Detection');
  }
  if (/open[- ]vocabulary|open[- ]world|zero[- ]shot|domain adaptation|domain generalization|cross[- ]domain/i.test(text)) {
    dirs.add('Open-Vocabulary & Cross-Domain CD');
  }
  if (/semi[- ]supervised|weakly[- ]supervised|point[- ]supervised|scribble|box[- ]supervised|image[- ]level/i.test(text)) {
    dirs.add('Semi-Supervised & Weakly-Supervised CD');
  }
  if (/unsupervised|self[- ]supervised|single[- ]temporal|changestar|zero[- ]training/i.test(text)) {
    dirs.add('Unsupervised & Self-Supervised CD');
  }

  if (/damage assessment|building damage|disaster|earthquake|hurricane|xbd\b|changeos/i.test(text)) {
    dirs.add('Post-Disaster Building Damage Assessment');
  }
  if (/3d.*change|point cloud.*change|elevation.*change|height.*change|dsm.*change|lidar.*change/i.test(text)) {
    dirs.add('3D & Elevation Change Detection');
  }
  if (/off[- ]nadir|side[- ]looking|s2looking|misregistration|parallax|registration.*change/i.test(text)) {
    dirs.add('Off-Nadir & Misregistration-Robust CD');
  }

  if (/hyperspectral.*change|hsi.*change|getnet/i.test(text)) {
    dirs.add('Hyperspectral Change Detection');
  }
  if (/heterogeneous|cross[- ]sensor|cross[- ]modal|multimodal.*change|optical.*sar.*change|sar.*optical.*change/i.test(text)) {
    if (/graph|structural|consistency/i.test(text)) dirs.add('Cross-Sensor & Graph-Based HCD');
    dirs.add('Optical–SAR Heterogeneous CD');
  } else if (/\bsar\b.*change|polsar.*change|synthetic aperture radar.*change/i.test(text)) {
    dirs.add('SAR & PolSAR Change Detection');
  }

  if (/semantic change|\bscd\b|second\b|hi-ucd|bi-srnet|from[- ]to/i.test(text)) {
    dirs.add('Semantic Change Detection (SCD)');
  }
  if (/multi[- ]temporal|time[- ]series.*change|dynamicearthnet|continuous change|long[- ]term.*change/i.test(text)) {
    dirs.add('Multi-Temporal & Time-Series CD');
  }
  if (/object[- ]based.*change|object[- ]level.*change|instance.*change/i.test(text)) {
    dirs.add('Instance & Object-Level Change Detection');
  }
  if (/urban expansion|urban change|land[- ]use.*change|land[- ]cover.*change/i.test(text)) {
    dirs.add('Urban Expansion & Land-Use Transition');
  }

  if (/mamba|state[- ]space|changemamba|cdmamba/i.test(text)) {
    dirs.add('Mamba & State-Space Change Detection');
  }
  if (/transformer|attention|\bvit\b|swin|changeformer|\bbit\b|stanet/i.test(text)) {
    dirs.add('Transformer & Attention Change Detection');
  }
  if (/lightweight|efficient|real[- ]time|building change|whu[- ]cd|levir/i.test(text)) {
    dirs.add('Lightweight & High-Resolution Building CD');
  }
  if (/siamese|difference|fusion network|snunet|dsifn|changer|convolutional/i.test(text)) {
    dirs.add('Siamese CNN & Difference Networks');
  }

  if (/benchmark|dataset|survey|review/i.test(text)) {
    if (/damage|disaster|heterogeneous/i.test(text)) dirs.add('Disaster & Heterogeneous CD Benchmarks');
    else if (/semantic|multi[- ]temporal/i.test(text)) dirs.add('Semantic & Multi-Temporal CD Benchmarks');
    else dirs.add('Binary & Building CD Benchmarks');
  }

  if (dirs.size === 0) dirs.add('Siamese CNN & Difference Networks');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/\bsam\b|foundation model|vision[- ]language|\bclip\b|open[- ]vocabulary/i.test(text)) return 'Foundation / SAM change detector';
  if (/mamba|state[- ]space/i.test(text)) return 'State-space Mamba CD';
  if (/transformer|swin|\bvit\b|changeformer|\bbit\b/i.test(text)) return 'Transformer change detector';
  if (/graph|gcn\b|gnn\b/i.test(text)) return 'Graph structural CD';
  if (/heterogeneous|translation|gan\b|diffusion/i.test(text)) return 'Heterogeneous / generative CD';
  if (/unsupervised|self[- ]supervised|single[- ]temporal/i.test(text)) return 'Unsupervised / self-supervised CD';
  if (/semi[- ]supervised|weakly[- ]supervised/i.test(text)) return 'Label-efficient CD';
  if (/semantic change|\bscd\b/i.test(text)) return 'Semantic change network';
  if (/3d|point cloud|elevation/i.test(text)) return '3D change detection network';
  if (/lightweight|efficient/i.test(text)) return 'Lightweight Siamese CD';
  return 'Siamese CNN change detector';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'remote sensing image change detection deep learning',
      'semantic change detection remote sensing',
      'heterogeneous change detection optical SAR',
      'transformer Mamba change detection remote sensing',
      'unsupervised semi-supervised weakly-supervised change detection',
      'SAM foundation model change detection',
      'building change detection off-nadir',
      'hyperspectral SAR change detection',
    ],
    rows: 100,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'change detection remote sensing deep learning',
      'semantic change detection multi-temporal',
      'building damage assessment 3D change detection',
      'heterogeneous unsupervised change detection',
    ],
    rows: 100,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['RSE'],
    queries: [
      'change detection deep learning satellite',
      'building damage assessment multi-temporal change',
      'land cover change detection Sentinel Landsat',
    ],
    rows: 80,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['JAG'],
    queries: [
      'change detection remote sensing deep learning',
      'semantic change detection building change',
      'heterogeneous SAR optical change detection',
    ],
    rows: 90,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['GISci & RS'],
    queries: ['change detection remote sensing', 'semantic building change detection'],
    rows: 70,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['GSIS'],
    queries: ['change detection remote sensing', 'building semantic change detection'],
    rows: 60,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE GRSM'],
    queries: ['change detection remote sensing'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IEEE TIP'],
    queries: ['remote sensing change detection', 'heterogeneous change detection', 'semantic change detection'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['InfoFusion'],
    queries: ['change detection remote sensing multimodal', 'heterogeneous change detection optical SAR'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['TNNLS'],
    queries: ['heterogeneous change detection remote sensing', 'remote sensing change detection'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TCSVT'],
    queries: ['remote sensing change detection', 'building change detection transformer'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['PR'],
    queries: ['remote sensing change detection', 'heterogeneous change detection'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TPAMI'],
    queries: ['remote sensing change detection', 'single-temporal change detection'],
    rows: 50,
    minCitesOlder: 0,
  },
  {
    ...byLabel['AAAI'],
    queries: ['remote sensing change detection', 'semantic change detection', 'building change detection'],
    rows: 80,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'remote-sensing-change-detection',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title, rsNative) => {
    if (!CD_SIGNAL.test(title)) return false;
    return rsNative ? true : CD_CONTEXT.test(title);
  },
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    'ti:"change detection" AND (ti:"remote sensing" OR ti:satellite OR ti:aerial OR ti:building OR ti:bitemporal)',
    'ti:"semantic change detection" OR ti:"heterogeneous change detection" OR ti:"ChangeMamba" OR ti:"SAM-CD"',
    'ti:"building damage assessment" AND (ti:satellite OR ti:"remote sensing" OR ti:disaster)',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'remote sensing change detection',
    'semantic change detection aerial',
    'building damage assessment satellite',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 240,
});
