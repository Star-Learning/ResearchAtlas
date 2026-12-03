/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Cross-View Geo-Localization, Scene Classification & RS Image Retrieval (P8).
 *
 * Output: prisma/fixtures/rsgeo-bibliography.json
 */
import path from 'node:path';
import { RS_BASE_JOURNALS, runDomainHarvest } from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/rsgeo-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'CVM-Net', query: 'CVM-Net: Cross-View Matching Network for Image-Based Ground-to-Aerial Geo-Localization', year: 2018, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Contrastive & Transformer Cross-View Matching'], method: 'Siamese NetVLAD geo-localization' },
  { shortTitle: 'SAFA', query: 'Spatial-Aware Feature Aggregation for Image based Cross-View Geo-Localization', year: 2019, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Polar Transform & Geometry-Guided CVGL'], method: 'Polar spatial-aware CVGL' },
  { shortTitle: 'DSM (CVGL)', query: 'Where am I looking at? Joint Location and Orientation Estimation by Cross-View Matching', year: 2020, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Fine-Grained Cross-View Pose & Orientation', 'Polar Transform & Geometry-Guided CVGL'], method: 'Joint location-orientation CVGL' },
  { shortTitle: 'L2LTR', query: 'Cross-view Geo-localization with Layer-to-Layer Transformer', year: 2021, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Contrastive & Transformer Cross-View Matching'], method: 'Transformer cross-view matcher' },
  { shortTitle: 'TransGeo', query: 'TransGeo: Transformer Is All You Need for Cross-view Image Geo-localization', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Contrastive & Transformer Cross-View Matching'], method: 'Attention-guided Transformer CVGL' },
  { shortTitle: 'Sample4Geo', query: 'Sample4Geo: Hard Negative Sampling For Cross-View Geo-Localisation', year: 2023, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Contrastive & Transformer Cross-View Matching', 'Drone-View Target & Navigation Localization'], method: 'Symmetric InfoNCE hard-negative CVGL' },
  { shortTitle: 'VIGOR', query: 'VIGOR: Cross-View Image Geo-localization beyond One-to-one Retrieval', year: 2021, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Fine-Grained Cross-View Pose & Orientation', 'Cross-View Geo-Localization Benchmarks'], method: 'Beyond one-to-one CVGL benchmark' },
  { shortTitle: 'CVACT', query: 'Lending Orientation to Neural Networks for Cross-View Geo-Localization', year: 2019, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Fine-Grained Cross-View Pose & Orientation', 'Cross-View Geo-Localization Benchmarks'], method: 'Orientation-aware CVGL benchmark' },
  { shortTitle: 'SliceMatch', query: 'SliceMatch: Geometry-guided Aggregation for Cross-View Pose Estimation', year: 2023, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Fine-Grained Cross-View Pose & Orientation', 'BEV & Layout-Aware Geo-Localization'], method: 'Geometry-guided cross-view pose' },
  { shortTitle: 'OrienterNet', query: 'OrienterNet: Visual Localization in 2D Public Maps with Neural Matching', year: 2023, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['BEV & Layout-Aware Geo-Localization', 'Fine-Grained Cross-View Pose & Orientation'], method: 'BEV neural map matching' },
  { shortTitle: 'University-1652', query: 'University-1652: A Multi-view Multi-source Benchmark for Drone-based Geo-localization', year: 2020, venue: 'ACM International Conference on Multimedia (ACM MM)', directions: ['Drone-View Target & Navigation Localization', 'Drone Localization Benchmarks'], method: 'Drone-satellite CVGL benchmark' },
  { shortTitle: 'LPN', query: 'Each Part Matters: Local Patterns Facilitate Cross-View Geo-Localization', year: 2022, venue: 'IEEE Transactions on Circuits and Systems for Video Technology', directions: ['Part-Based & Multi-Scale UAV Matching', 'Drone-View Target & Navigation Localization'], method: 'Square-ring part partition CVGL' },
  { shortTitle: 'FSRA', query: 'A Transformer-Based Feature Segmentation and Region Alignment Method for UAV-View Geo-Localization', year: 2022, venue: 'IEEE Transactions on Circuits and Systems for Video Technology', directions: ['Part-Based & Multi-Scale UAV Matching', 'Drone-View Target & Navigation Localization'], method: 'Transformer region-alignment CVGL' },
  { shortTitle: 'SUES-200', query: 'SUES-200: A Multi-Height Multi-Scene Cross-View Image Benchmark Across Drone and Satellite', year: 2023, venue: 'IEEE Transactions on Circuits and Systems for Video Technology', directions: ['Cross-Altitude & All-Weather UAV CVGL', 'Drone Localization Benchmarks'], method: 'Multi-altitude UAV CVGL benchmark' },
  { shortTitle: 'DenseUAV', query: 'UAV-VisLoc / DenseUAV: A Low-Altitude Cross-View Dataset for UAV Self-Positioning', year: 2023, venue: 'IEEE Transactions on Image Processing', directions: ['GNSS-Denied Visual Localization & Matching', 'Drone Localization Benchmarks'], method: 'Dense UAV self-positioning' },
  { shortTitle: 'NWPU-RESISC45', query: 'Remote Sensing Image Scene Classification: Benchmark and State of the Art', year: 2017, venue: 'Proceedings of the IEEE', doi: '10.1109/jproc.2017.2675998', directions: ['CNN & Multi-Scale Scene Classification', 'Scene Classification & Retrieval Benchmarks'], method: 'Scene classification benchmark' },
  { shortTitle: 'AID', query: 'AID: A Benchmark Data Set for Performance Evaluation of Aerial Scene Classification', year: 2017, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['CNN & Multi-Scale Scene Classification', 'Scene Classification & Retrieval Benchmarks'], method: 'Aerial scene benchmark' },
  { shortTitle: 'Million-AID', query: 'On Creating Benchmark Dataset for Aerial Image Interpretation: Reviews, Guidances, and Million-AID', year: 2021, venue: 'IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing', directions: ['Scene Classification & Retrieval Benchmarks'], method: 'Million-scale scene benchmark' },
  { shortTitle: 'D-CNN (Scene)', query: 'When Deep Learning Meets Metric Learning: Remote Sensing Image Scene Classification via Learning Discriminative CNNs', year: 2018, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['CNN & Multi-Scale Scene Classification'], method: 'Metric-learning discriminative CNN' },
  { shortTitle: 'EMTCAL', query: 'EMTCAL: Efficient Multiscale Transformer and Cross-Level Attention Learning for Remote Sensing Scene Classification', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Transformer & Mamba Scene Classification'], method: 'Multiscale scene Transformer' },
  { shortTitle: 'RS-Mamba-Scene', query: 'RSMamba: Remote Sensing Image Classification With State Space Model', year: 2024, venue: 'IEEE Geoscience and Remote Sensing Letters', arxivId: '2403.19654', directions: ['Transformer & Mamba Scene Classification'], method: 'State-space scene classifier' },
  { shortTitle: 'BigEarthNet', query: 'BigEarthNet: A Large-Scale Benchmark Archive for Remote Sensing Image Understanding', year: 2019, venue: 'IEEE International Geoscience and Remote Sensing Symposium (IGARSS)', directions: ['Multi-Label & Fine-Grained Scene Recognition', 'Scene Classification & Retrieval Benchmarks'], method: 'Multi-label scene benchmark' },
  { shortTitle: 'MLRSNet', query: 'MLRSNet: A multi-label high spatial resolution remote sensing dataset for semantic scene understanding', year: 2020, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['Multi-Label & Fine-Grained Scene Recognition', 'Scene Classification & Retrieval Benchmarks'], method: 'Multi-label aerial benchmark' },
  { shortTitle: 'SPNet (Few-Shot)', query: 'Few-Shot Remote Sensing Image Scene Classification via Self-Supervised Prototype Learning', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Few-Shot & Meta-Learning Scene Classification'], method: 'Few-shot prototype scene model' },
  { shortTitle: 'PatternNet', query: 'PatternNet: A benchmark dataset for performance evaluation of remote sensing image retrieval', year: 2018, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['Content-Based RS Image Retrieval (CBRSIR)', 'Scene Classification & Retrieval Benchmarks'], method: 'RS image retrieval benchmark' },
  { shortTitle: 'MIHash / DHNN', query: 'Deep Hashing Neural Networks for Large-Scale Remote Sensing Image Retrieval', year: 2018, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Deep Hashing & Metric Learning Retrieval'], method: 'Deep hashing retrieval' },
  { shortTitle: 'AMFMN', query: 'Exploring a Fine-Grained Multiscale Method for Cross-Modal Remote Sensing Image Retrieval', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Cross-Modal Optical–SAR & Text Retrieval'], method: 'Cross-modal RS retrieval' },
  { shortTitle: 'GeoCLIP', query: 'GeoCLIP: Clip-Inspired Alignment between Locations and Images for Effective Worldwide Geo-localization', year: 2023, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', arxivId: '2309.16020', directions: ['Contrastive & Transformer Cross-View Matching', 'Zero-Shot & CLIP-Prompted Scene Recognition'], method: 'GPS-image contrastive geo-localization' },
];

const GEO_CONTEXT =
  /remote sensing|satellite|aerial|uav\b|drone|cross[- ]view|ground[- ]to[- ]aerial|ground[- ]to[- ]satellite|drone[- ]to[- ]satellite|geo[- ]?locali[sz]ation|cvusa|cvact|vigor\b|university[- ]1652|sues[- ]200|nwpu|resisc|million[- ]aid|patternnet|bigearthnet|overhead/i;

const GEO_SIGNAL =
  /cross[- ]view.*(geo[- ]?locali|matching|retrieval|pose)|geo[- ]?locali[sz]ation|drone[- ]view.*locali|uav[- ]view.*locali|visual.*geo[- ]?locali|satellite.*(localization|matching.*street|matching.*ground|matching.*drone)|scene classification|scene recognition|scene understanding.*remote sensing|image retrieval.*(remote sensing|aerial|satellite|cross[- ]modal)|hashing.*remote sensing|cbrsir\b/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|ultrasound|surgical|indoor localization|wifi|bluetooth|indoor scene|autonomous driving(?!.*satellite|.*cross[- ]view|.*aerial)|speech|audio|hyperspectral.*classification(?!.*scene)|object detection|semantic segmentation|change detection|super[- ]resolution|pansharpening|cloud removal|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'UAV', 'CNN', 'GIS', 'RS', 'CVGL', 'BEV', 'CBRSIR'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|remote|sensing|images?|imagery|scene|classification)$/i.test(w),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/drone|uav\b|university[- ]1652|sues[- ]200|denseuav/i.test(text) && /geo[- ]?locali|cross[- ]view|navigation|self[- ]positioning/i.test(text)) {
    if (/altitude|height|weather|night|multi[- ]height/i.test(text)) dirs.add('Cross-Altitude & All-Weather UAV CVGL');
    else if (/gnss[- ]denied|gps[- ]denied|visual navigation|self[- ]positioning/i.test(text)) dirs.add('GNSS-Denied Visual Localization & Matching');
    else if (/part|local pattern|lpn\b|region alignment|fsra\b|multi[- ]scale/i.test(text)) dirs.add('Part-Based & Multi-Scale UAV Matching');
    else dirs.add('Drone-View Target & Navigation Localization');
  } else if (/cross[- ]view|geo[- ]?locali|ground[- ]to[- ]aerial|ground[- ]to[- ]satellite|cvusa|cvact|vigor\b/i.test(text)) {
    if (/bev\b|bird'?s[- ]eye|map matching|layout|orienternet/i.test(text)) dirs.add('BEV & Layout-Aware Geo-Localization');
    else if (/pose|orientation|heading|3[- ]dof|fine[- ]grained.*geo|slicematch|vigor\b/i.test(text)) dirs.add('Fine-Grained Cross-View Pose & Orientation');
    else if (/polar|geometry|spatial[- ]aware|safa\b/i.test(text)) dirs.add('Polar Transform & Geometry-Guided CVGL');
    else dirs.add('Contrastive & Transformer Cross-View Matching');
  }

  if (/hashing|binary code/i.test(text) && /retrieval|remote sensing/i.test(text)) {
    dirs.add('Deep Hashing & Metric Learning Retrieval');
  } else if (/cross[- ]modal.*retrieval|text[- ]image.*retrieval|optical[- ]sar.*retrieval|multimodal.*retrieval/i.test(text)) {
    dirs.add('Cross-Modal Optical–SAR & Text Retrieval');
  } else if (/retrieval|cbrsir\b/i.test(text)) {
    dirs.add('Content-Based RS Image Retrieval (CBRSIR)');
  }

  if (/zero[- ]shot|\bclip\b|prompt|vision[- ]language/i.test(text) && /scene|classification|geo[- ]?locali/i.test(text)) {
    dirs.add('Zero-Shot & CLIP-Prompted Scene Recognition');
  }
  if (/few[- ]shot|meta[- ]learning|prototype|prototypical/i.test(text)) {
    dirs.add('Few-Shot & Meta-Learning Scene Classification');
  }
  if (/domain adaptation|domain generalization|cross[- ]domain|open[- ]set|continual|incremental/i.test(text)) {
    dirs.add('Cross-Domain & Open-Set Scene Adaptation');
  }

  if (/multi[- ]label|fine[- ]grained.*scene|bigearthnet|mlrsnet/i.test(text)) {
    dirs.add('Multi-Label & Fine-Grained Scene Recognition');
  }
  if (/noisy[- ]label|label noise|long[- ]tail|imbalanced/i.test(text)) {
    dirs.add('Noisy-Label & Long-Tailed Scene Learning');
  }
  if (/transformer|mamba|state[- ]space|\bvit\b|swin/i.test(text) && /scene/i.test(text)) {
    dirs.add('Transformer & Mamba Scene Classification');
  }
  if (/scene classification|scene recognition/i.test(text) && dirs.size === 0) {
    dirs.add('CNN & Multi-Scale Scene Classification');
  }

  if (/benchmark|dataset|survey|review/i.test(text)) {
    if (/drone|uav|university[- ]1652|sues[- ]200/i.test(text)) dirs.add('Drone Localization Benchmarks');
    else if (/cross[- ]view|geo[- ]?locali|cvusa|cvact|vigor/i.test(text)) dirs.add('Cross-View Geo-Localization Benchmarks');
    else dirs.add('Scene Classification & Retrieval Benchmarks');
  }

  if (dirs.size === 0) dirs.add('CNN & Multi-Scale Scene Classification');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/bev\b|polar|geometry|pose|orientation/i.test(text)) return 'Geometry-guided cross-view matcher';
  if (/contrastive|infonce|hard negative|sample4geo|geoclip/i.test(text)) return 'Contrastive cross-view learning';
  if (/hashing|binary/i.test(text)) return 'Deep binary hashing retrieval';
  if (/cross[- ]modal|text[- ]image|optical[- ]sar/i.test(text)) return 'Cross-modal retrieval network';
  if (/zero[- ]shot|\bclip\b|prompt/i.test(text)) return 'Vision-language prompted recognition';
  if (/few[- ]shot|meta[- ]learning|prototype/i.test(text)) return 'Few-shot prototype learner';
  if (/mamba|state[- ]space/i.test(text)) return 'State-space scene network';
  if (/transformer|swin|\bvit\b|attention/i.test(text)) return 'Transformer scene / CVGL model';
  if (/multi[- ]label|graph|gcn\b/i.test(text)) return 'Multi-label / graph scene model';
  if (/metric learning|triplet/i.test(text)) return 'Deep metric learning';
  return 'Multi-scale CNN scene / retrieval model';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'remote sensing image scene classification deep learning',
      'cross-view geo-localization satellite drone',
      'remote sensing image retrieval hashing cross-modal',
      'few-shot zero-shot domain adaptation scene classification',
      'multi-label remote sensing scene classification',
      'transformer attention scene classification remote sensing',
    ],
    rows: 100,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'scene classification remote sensing deep learning',
      'cross-view geo-localization UAV satellite',
      'remote sensing image retrieval',
    ],
    rows: 90,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['JAG'],
    queries: [
      'scene classification remote sensing',
      'cross-view geo-localization UAV satellite',
      'remote sensing image retrieval',
    ],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE GRSM'],
    queries: ['scene classification', 'image retrieval remote sensing', 'geo-localization'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['TCSVT'],
    queries: [
      'cross-view geo-localization drone UAV satellite',
      'remote sensing scene classification retrieval',
    ],
    rows: 90,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['TMM'],
    queries: [
      'cross-view geo-localization drone satellite',
      'cross-modal remote sensing image retrieval',
      'remote sensing scene classification',
    ],
    rows: 90,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE TIP'],
    queries: [
      'cross-view geo-localization',
      'remote sensing scene classification',
      'remote sensing image retrieval hashing',
    ],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['TPAMI'],
    queries: ['cross-view geo-localization', 'remote sensing scene classification retrieval'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IJCV'],
    queries: ['cross-view geo-localization', 'ground-to-aerial localization'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['InfoFusion'],
    queries: ['remote sensing scene classification', 'cross-view geo-localization', 'cross-modal remote sensing retrieval'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['PR'],
    queries: ['cross-view geo-localization', 'remote sensing scene classification retrieval'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TNNLS'],
    queries: ['remote sensing scene classification', 'remote sensing image retrieval'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['AAAI'],
    queries: ['cross-view geo-localization', 'drone geo-localization', 'remote sensing scene classification'],
    rows: 80,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'remote-sensing-geolocalization-scene',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title, rsNative) => {
    if (!GEO_SIGNAL.test(title)) return false;
    return rsNative ? true : GEO_CONTEXT.test(title);
  },
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    'ti:"cross-view geo-localization" OR ti:"cross-view image geo-localization" OR ti:"drone-view geo-localization"',
    '(ti:"remote sensing" OR ti:aerial OR ti:satellite) AND (ti:"scene classification" OR ti:"image retrieval")',
    'ti:"geo-localization" AND (ti:satellite OR ti:drone OR ti:UAV OR ti:aerial)',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'cross-view geo-localization',
    'drone geo-localization satellite',
    'remote sensing scene classification',
    'remote sensing image retrieval',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 240,
});
