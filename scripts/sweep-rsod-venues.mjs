/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Remote Sensing Object Detection & Oriented Detection (P1).
 *
 * Output: prisma/fixtures/rsod-bibliography.json
 */
import path from 'node:path';
import { RS_BASE_JOURNALS, runDomainHarvest } from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/rsod-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'DOTA', query: 'DOTA: A Large-Scale Dataset for Object Detection in Aerial Images', year: 2018, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Oriented Detection Benchmarks'], method: 'Oriented detection benchmark' },
  { shortTitle: 'DOTA-v2.0', query: 'Object Detection in Aerial Images: A Large-Scale Benchmark and Challenges', year: 2021, venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', directions: ['Oriented Detection Benchmarks'], method: 'Oriented detection benchmark' },
  { shortTitle: 'DIOR', query: 'Object detection in optical remote sensing images: A survey and a new benchmark', year: 2020, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['Oriented Detection Benchmarks'], method: 'Optical detection benchmark' },
  { shortTitle: 'DIOR-R', query: 'Anchor-Free Oriented Proposal Generator for Object Detection', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Rotated Anchor & Region Proposals', 'Oriented Detection Benchmarks'], method: 'Anchor-free oriented detector' },
  { shortTitle: 'RoI Transformer', query: 'Learning RoI Transformer for Oriented Object Detection in Aerial Images', year: 2019, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Rotated Anchor & Region Proposals'], method: 'Rotated RoI proposal network' },
  { shortTitle: 'SCRDet', query: 'SCRDet: Towards More Robust Detection for Small, Cluttered and Rotated Objects', year: 2019, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Rotated Anchor & Region Proposals', 'Tiny & Small Object Detection'], method: 'Rotated two-stage detector' },
  { shortTitle: 'Gliding Vertex', query: 'Gliding Vertex on the Horizontal Bounding Box for Multi-Oriented Object Detection', year: 2021, venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', directions: ['Rotation-Equivariant & Angle Representation'], method: 'Vertex-offset oriented detector' },
  { shortTitle: 'CSL', query: 'Arbitrary-Oriented Object Detection with Circular Smooth Label', year: 2020, venue: 'European Conference on Computer Vision (ECCV)', directions: ['Rotation-Equivariant & Angle Representation'], method: 'Circular angle classification' },
  { shortTitle: 'R3Det', query: 'R3Det: Refined Single-Stage Detector with Feature Refinement for Rotating Object', year: 2021, venue: 'Proceedings of the AAAI Conference on Artificial Intelligence', directions: ['Rotated Anchor & Region Proposals'], method: 'Refined single-stage rotated detector' },
  { shortTitle: 'S2A-Net', query: 'Align Deep Features for Oriented Object Detection', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Rotated Anchor & Region Proposals', 'Rotation-Equivariant & Angle Representation'], method: 'Feature-aligned oriented detector' },
  { shortTitle: 'ReDet', query: 'ReDet: A Rotation-Equivariant Detector for Aerial Object Detection', year: 2021, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Rotation-Equivariant & Angle Representation'], method: 'Rotation-equivariant detector' },
  { shortTitle: 'Oriented R-CNN', query: 'Oriented R-CNN for Object Detection', year: 2021, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Rotated Anchor & Region Proposals'], method: 'Rotated two-stage detector' },
  { shortTitle: 'GWD', query: 'Rethinking Rotated Object Detection with Gaussian Wasserstein Distance Loss', year: 2021, venue: 'International Conference on Machine Learning (ICML)', directions: ['Rotation-Equivariant & Angle Representation'], method: 'Gaussian rotated box loss' },
  { shortTitle: 'KLD', query: 'Learning High-Precision Bounding Box for Rotated Object Detection via Kullback-Leibler Divergence', year: 2021, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Rotation-Equivariant & Angle Representation'], method: 'Gaussian rotated box loss' },
  { shortTitle: 'KFIoU', query: 'The KFIoU Loss for Rotated Object Detection', year: 2023, venue: 'International Conference on Learning Representations (ICLR)', arxivId: '2201.12558', directions: ['Rotation-Equivariant & Angle Representation'], method: 'Gaussian rotated box loss' },
  { shortTitle: 'PSC', query: 'Phase-Shifting Coder: Predicting Accurate Orientation in Oriented Object Detection', year: 2023, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Rotation-Equivariant & Angle Representation'], method: 'Phase-shifting angle coder' },
  { shortTitle: 'Oriented RepPoints', query: 'Oriented RepPoints for Aerial Object Detection', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Anchor-Free & Lightweight Detectors'], method: 'Anchor-free point-set detector' },
  { shortTitle: 'LSKNet', query: 'Large Selective Kernel Network for Remote Sensing Object Detection', year: 2023, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Anchor-Free & Lightweight Detectors', 'Multi-Scale & Context Modeling'], method: 'Large selective kernel backbone' },
  { shortTitle: 'PKINet', query: 'Poly Kernel Inception Network for Remote Sensing Detection', year: 2024, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Anchor-Free & Lightweight Detectors', 'Multi-Scale & Context Modeling'], method: 'Multi-scale inception backbone' },
  { shortTitle: 'AO2-DETR', query: 'AO2-DETR: Arbitrary-Oriented Object Detection Transformer', year: 2023, venue: 'IEEE Transactions on Circuits and Systems for Video Technology', directions: ['Transformer & DETR-based Detectors'], method: 'Oriented detection Transformer' },
  { shortTitle: 'ARS-DETR', query: 'ARS-DETR: Aspect Ratio-Sensitive Detection Transformer for Aerial Oriented Object Detection', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Transformer & DETR-based Detectors'], method: 'Oriented detection Transformer' },
  { shortTitle: 'H2RBox', query: 'H2RBox: Horizontal Box Annotation is All You Need for Oriented Object Detection', year: 2023, venue: 'International Conference on Learning Representations (ICLR)', arxivId: '2210.06742', directions: ['Weakly- & Point-Supervised Detection'], method: 'Weakly-supervised OBB learning' },
  { shortTitle: 'H2RBox-v2', query: 'H2RBox-v2: Incorporating Symmetry for Boosting Horizontal Box Supervised Oriented Object Detection', year: 2023, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', arxivId: '2304.04403', directions: ['Weakly- & Point-Supervised Detection'], method: 'Symmetry-based weak OBB learning' },
  { shortTitle: 'Point2RBox', query: 'Point2RBox: Combine Knowledge from Synthetic Visual Patterns for End-to-end Oriented Object Detection with Single Point Supervision', year: 2024, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', arxivId: '2311.14758', directions: ['Weakly- & Point-Supervised Detection'], method: 'Point-supervised OBB learning' },
  { shortTitle: 'SOOD', query: 'SOOD: Towards Semi-Supervised Oriented Object Detection', year: 2023, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Semi-Supervised & Self-Supervised Detection'], method: 'Semi-supervised OBB detector' },
  { shortTitle: 'FAIR1M', query: 'FAIR1M: A Benchmark Dataset for Fine-grained Object Recognition in High-Resolution Remote Sensing Imagery', year: 2022, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['Fine-Grained Object Recognition', 'Fine-Grained & Tiny Object Benchmarks'], method: 'Fine-grained aerial benchmark' },
  { shortTitle: 'SODA-A', query: 'Towards Large-Scale Small Object Detection: Survey and Benchmarks', year: 2023, venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', directions: ['Tiny & Small Object Detection', 'Fine-Grained & Tiny Object Benchmarks'], method: 'Tiny object benchmark' },
  { shortTitle: 'NWD', query: 'Detecting tiny objects in aerial images: A normalized Wasserstein distance and a new benchmark', year: 2022, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', doi: '10.1016/j.isprsjprs.2022.06.002', arxivId: '2110.13389', directions: ['Tiny & Small Object Detection'], method: 'Gaussian tiny-object metric' },
  { shortTitle: 'RFLA', query: 'RFLA: Gaussian Receptive Field based Label Assignment for Tiny Object Detection', year: 2022, venue: 'European Conference on Computer Vision (ECCV)', directions: ['Tiny & Small Object Detection'], method: 'Gaussian label assignment' },
  { shortTitle: 'VisDrone', query: 'Detection and Tracking Meet Drones Challenge', year: 2021, venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', directions: ['UAV & Drone Aerial Detection', 'UAV & Multimodal Detection Benchmarks'], method: 'UAV detection benchmark' },
  { shortTitle: 'ClusDet', query: 'Clustered Object Detection in Aerial Images', year: 2019, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['UAV & Drone Aerial Detection', 'Tiny & Small Object Detection'], method: 'Clustered region proposal' },
  { shortTitle: 'QueryDet', query: 'QueryDet: Cascaded Sparse Query for Accelerating High-Resolution Small Object Detection', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Tiny & Small Object Detection', 'UAV & Drone Aerial Detection'], method: 'Sparse query pyramid detector' },
  { shortTitle: 'DroneVehicle', query: 'Drone-Based RGB-Infrared Cross-Modality Vehicle Detection via Uncertainty-Aware Learning', year: 2022, venue: 'IEEE Transactions on Circuits and Systems for Video Technology', directions: ['RGB-Infrared & Thermal Detection', 'UAV & Multimodal Detection Benchmarks'], method: 'Multimodal RGB-IR detector' },
  { shortTitle: 'C2Former', query: 'C2Former: Calibrated and Complementary Transformer for RGB-Infrared Object Detection', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['RGB-Infrared & Thermal Detection'], method: 'Cross-modal Transformer detector' },
  { shortTitle: 'HRSID', query: 'HRSID: A High-Resolution SAR Images Dataset for Ship Detection and Instance Segmentation', year: 2020, venue: 'IEEE Access', doi: '10.1109/access.2020.3005861', directions: ['SAR Ship & Aircraft Detection', 'SAR Object Detection Benchmarks'], method: 'SAR ship benchmark' },
  { shortTitle: 'SSDD', query: 'SAR Ship Detection Dataset (SSDD): Official Release and Comprehensive Data Analysis', year: 2021, venue: 'Remote Sensing', doi: '10.3390/rs13183690', directions: ['SAR Ship & Aircraft Detection', 'SAR Object Detection Benchmarks'], method: 'SAR ship benchmark' },
  { shortTitle: 'CastDet', query: 'Toward Open Vocabulary Aerial Object Detection with CLIP-Activated Student-Teacher Learning', year: 2024, venue: 'European Conference on Computer Vision (ECCV)', arxivId: '2311.11646', directions: ['Open-Vocabulary & Foundation Detection'], method: 'Open-vocabulary aerial detector' },
  { shortTitle: 'LAE-DINO', query: 'Locate Anything on Earth: Advancing Open-Vocabulary Object Detection for Remote Sensing Community', year: 2025, venue: 'Proceedings of the AAAI Conference on Artificial Intelligence', arxivId: '2408.09110', directions: ['Open-Vocabulary & Foundation Detection', 'Oriented Detection Benchmarks'], method: 'Open-vocabulary aerial detector' },
];

const RS_SIGNAL =
  /remote sensing|satellite|aerial|geospatial|earth observation|uav\b|drone|overhead|\bsar\b|synthetic aperture radar|rotated object|oriented object|arbitrary[- ]oriented|oriented bounding|dota\b|dior\b|visdrone|fair1m|hrsc|ship detection|aircraft detection|airplane detection|vehicle detection.*(aerial|drone|uav|remote sensing|satellite|infrared|thermal)|hyperspectral target|infrared small target/i;

const DET_SIGNAL =
  /object detect|oriented.*detect|rotated.*detect|arbitrary[- ]oriented|ship detect|aircraft detect|airplane detect|vehicle detect|target detect|small object|tiny object|bounding box|object track|single object track|multi[- ]object track|object count|crowd count.*(aerial|drone|remote sensing)|oriented proposal|oriented r-cnn|rbox|obb\b/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|pathology|ultrasound|chest x-ray|surgical|autonomous driving|3d object detection|3d lidar|monocular 3d|point cloud(?!.*remote sensing|.*aerial|.*uav)|pedestrian detection(?!.*aerial|.*uav|.*drone)|face detect|pose estimation|speech|audio|change detection|semantic segmentation(?!.*detect)|land[- ]cover|super[- ]resolution|denoising|deblurring|dehazing|pansharpening|cloud removal|spectral unmixing|image captioning|question answering|anomaly detection(?!.*target)|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'RGB', 'UAV', 'CNN', 'GIS', 'RS', 'HSI', 'VHR', 'OBB', 'HBB', 'DETR', 'YOLO'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|remote|sensing|aerial|images?|imagery|object|detection)$/i.test(
          w,
        ),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/open[- ]vocabulary|open[- ]world|zero[- ]shot|foundation model|\bclip\b|vision[- ]language/i.test(text)) {
    dirs.add('Open-Vocabulary & Foundation Detection');
  }
  if (/weakly[- ]supervised|point[- ]supervised|horizontal box|h2rbox|point2rbox|pointobb|single point/i.test(text)) {
    dirs.add('Weakly- & Point-Supervised Detection');
  }
  if (/semi[- ]supervised|self[- ]supervised|pseudo[- ]label|sood\b/i.test(text)) {
    dirs.add('Semi-Supervised & Self-Supervised Detection');
  }
  if (/few[- ]shot|domain adaptation|domain generalization|cross[- ]domain|incremental|continual/i.test(text)) {
    dirs.add('Few-Shot & Domain-Adaptive Detection');
  }

  if (/\bsar\b|synthetic aperture radar|polsar|ship.*sar|sar.*ship|sar.*aircraft/i.test(text)) {
    dirs.add('SAR Ship & Aircraft Detection');
  }
  if (/rgb[- ]infrared|rgb[- ]t\b|rgb[- ]thermal|infrared.*visible|thermal.*visible|multispectral.*pedestrian|dronevehicle|vedai/i.test(text)) {
    dirs.add('RGB-Infrared & Thermal Detection');
  }
  if (/(optical.*sar|sar.*optical|cross[- ]modal.*sar|multimodal.*sar)/i.test(text)) {
    dirs.add('Optical + SAR Cross-Modal Detection');
  }
  if (/hyperspectral.*target|hyperspectral.*detect/i.test(text)) {
    dirs.add('Hyperspectral Target Detection');
  }

  if (/fine[- ]grained|fair1m|subcategory|aircraft recognition|ship classification/i.test(text)) {
    dirs.add('Fine-Grained Object Recognition');
  }
  if (/tracking|tracker|satellite video|uav track|drone track|multi[- ]object track/i.test(text)) {
    dirs.add('Satellite Video & Aerial Tracking');
  }
  if (/counting|object count|crowd count/i.test(text)) {
    dirs.add('Object Counting & Localization');
  }

  if (/detr\b|detection transformer|query[- ]based.*detect|transformer.*detect/i.test(text)) {
    dirs.add('Transformer & DETR-based Detectors');
  }
  if (/equivariant|gaussian|wasserstein|kullback|kfiou|angle|orientation|circular smooth|phase[- ]shift|boundary discontinuity/i.test(text)) {
    dirs.add('Rotation-Equivariant & Angle Representation');
  }
  if (/anchor[- ]free|reppoints|lightweight|real[- ]time|yolo|efficient|lsknet|pkinet|kernel/i.test(text)) {
    dirs.add('Anchor-Free & Lightweight Detectors');
  }
  if (/rotated|oriented|arbitrary[- ]oriented|r-cnn|proposal|r3det|s2a-net|roi transformer/i.test(text)) {
    dirs.add('Rotated Anchor & Region Proposals');
  }

  if (/tiny object|small object|ai-tod|soda-a|nwd\b|rfla\b/i.test(text)) {
    dirs.add('Tiny & Small Object Detection');
  }
  if (/\buav\b|drone|visdrone|uavdt/i.test(text)) {
    dirs.add('UAV & Drone Aerial Detection');
  }
  if (/dense|cluttered|crowded|cluster/i.test(text)) {
    dirs.add('Crowded & Dense Object Detection');
  }
  if (/multi[- ]scale|pyramid|context|feature fusion|fpn\b/i.test(text)) {
    dirs.add('Multi-Scale & Context Modeling');
  }

  if (/benchmark|dataset|survey|review/i.test(text)) {
    if (/\bsar\b/i.test(text)) dirs.add('SAR Object Detection Benchmarks');
    else if (/uav|drone|rgb[- ]ir/i.test(text)) dirs.add('UAV & Multimodal Detection Benchmarks');
    else if (/tiny|small|fine[- ]grained/i.test(text)) dirs.add('Fine-Grained & Tiny Object Benchmarks');
    else dirs.add('Oriented Detection Benchmarks');
  }

  if (dirs.size === 0) dirs.add('Rotated Anchor & Region Proposals');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/open[- ]vocabulary|\bclip\b|vision[- ]language/i.test(text)) return 'Open-vocabulary aerial detector';
  if (/weakly[- ]supervised|point[- ]supervised|h2rbox|point2rbox/i.test(text)) return 'Weakly-supervised OBB learning';
  if (/semi[- ]supervised|sood\b/i.test(text)) return 'Semi-supervised OBB detector';
  if (/detr\b|detection transformer/i.test(text)) return 'Oriented detection Transformer';
  if (/gaussian|wasserstein|kullback|kfiou|phase[- ]shift|circular smooth/i.test(text)) return 'Gaussian / angle-aware OBB loss';
  if (/equivariant|redet/i.test(text)) return 'Rotation-equivariant detector';
  if (/mamba|state[- ]space/i.test(text)) return 'State space model';
  if (/transformer|swin|\bvit\b/i.test(text)) return 'Vision transformer detector';
  if (/rgb[- ]infrared|rgb[- ]t|cross[- ]modal|multimodal/i.test(text)) return 'Multimodal fusion detector';
  if (/anchor[- ]free|reppoints|fcos|centernet/i.test(text)) return 'Anchor-free oriented detector';
  if (/yolo|single[- ]stage|retinanet|r3det|s2a/i.test(text)) return 'Single-stage rotated detector';
  if (/r-cnn|two[- ]stage|roi/i.test(text)) return 'Rotated two-stage detector';
  if (/tracking|tracker/i.test(text)) return 'Aerial visual tracker';
  if (/attention|selective kernel|inception|pyramid/i.test(text)) return 'Multi-scale context detector';
  return 'Convolutional detector';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'oriented object detection remote sensing',
      'object detection remote sensing',
      'SAR ship detection',
      'SAR aircraft target detection',
      'small object detection remote sensing',
      'rotated object detection aerial',
      'hyperspectral target detection',
      'weakly semi supervised few shot object detection remote sensing',
      'RGB infrared multimodal object detection',
      'satellite video object tracking',
    ],
    rows: 100,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'object detection',
      'oriented object detection rotated',
      'ship aircraft vehicle detection',
      'small object detection UAV aerial',
      'SAR detection multimodal detection',
    ],
    rows: 100,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['JAG'],
    queries: [
      'object detection remote sensing',
      'oriented object detection SAR ship',
      'UAV aerial vehicle detection',
    ],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['RSE'],
    queries: ['object detection deep learning', 'ship detection SAR'],
    rows: 60,
    minCitesOlder: 15,
  },
  {
    ...byLabel['IEEE GRSM'],
    queries: ['object detection', 'target detection SAR'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['GISci & RS'],
    queries: ['object detection', 'ship detection oriented detection'],
    rows: 60,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['GSIS'],
    queries: ['object detection', 'oriented detection SAR ship'],
    rows: 60,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['TPAMI'],
    queries: ['oriented object detection aerial', 'small object detection aerial', 'remote sensing object detection', 'drone detection tracking'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IJCV'],
    queries: ['oriented object detection', 'aerial object detection', 'remote sensing object detection'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IEEE TIP'],
    queries: ['remote sensing object detection', 'oriented object detection aerial', 'SAR ship target detection', 'infrared small target detection'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['InfoFusion'],
    queries: ['remote sensing object detection', 'RGB infrared object detection', 'SAR ship detection multimodal'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['PR'],
    queries: ['oriented object detection', 'remote sensing object detection', 'aerial small object detection'],
    rows: 80,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TNNLS'],
    queries: ['remote sensing object detection', 'oriented object detection', 'SAR ship detection'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TCSVT'],
    queries: ['oriented object detection remote sensing', 'aerial small object detection', 'UAV object detection tracking', 'RGB infrared vehicle detection'],
    rows: 90,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['TMM'],
    queries: ['remote sensing object detection', 'oriented object detection', 'UAV aerial object detection'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['AAAI'],
    queries: ['oriented object detection', 'rotated object detection', 'remote sensing object detection', 'aerial small object detection'],
    rows: 80,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'remote-sensing-object-detection',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title, rsNative) => {
    if (!DET_SIGNAL.test(title)) return false;
    return rsNative ? true : RS_SIGNAL.test(title);
  },
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    'ti:"oriented object detection" OR ti:"rotated object detection" OR ti:"arbitrary-oriented"',
    '(ti:"remote sensing" OR ti:aerial OR ti:satellite OR ti:UAV OR ti:drone) AND (ti:"object detection" OR ti:"target detection")',
    'ti:"SAR ship detection" OR ti:"RGB-infrared" OR ti:"tiny object detection"',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'oriented object detection',
    'remote sensing object detection',
    'aerial object detection',
    'UAV object detection',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 260,
});
