/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Satellite Video Analysis & Aerial/UAV Visual Tracking (P11).
 *
 * Output: prisma/fixtures/rsvt-bibliography.json
 */
import path from 'node:path';
import { RS_BASE_JOURNALS, runDomainHarvest } from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/rsvt-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'VISO', query: 'Detecting and Tracking Moving Objects in Satellite Videos: A Benchmark', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Satellite Video Detection & Tracking Benchmarks', 'Tiny Moving Target Detection (MOVD)'], method: 'Satellite video benchmark' },
  { shortTitle: 'SatSOT', query: 'SatSOT: A Benchmark Dataset for Satellite Video Single Object Tracking', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Satellite Video Single Object Tracking (Sat-SOT)', 'Satellite Video Detection & Tracking Benchmarks'], method: 'Satellite video SOT benchmark' },
  { shortTitle: 'SV248S', query: 'Object Tracking in Satellite Videos by Improved Correlation Filters With Motion Estimations', year: 2020, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Satellite Video Single Object Tracking (Sat-SOT)'], method: 'Motion-guided correlation filter' },
  { shortTitle: 'DSFNet', query: 'DSFNet: Dynamic and Static Fusion Network for Moving Object Detection in Satellite Videos', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Tiny Moving Target Detection (MOVD)', 'Motion-Appearance Joint Satellite Video Nets'], method: 'Dynamic-static fusion MOVD' },
  { shortTitle: 'ClusterNet (SatVid)', query: 'ClusterNet: Detecting Small Objects in Large Scenes by Exploiting Spatio-Temporal Information', year: 2018, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Tiny Moving Target Detection (MOVD)'], method: 'Spatio-temporal WAMI/video detector' },
  { shortTitle: 'DFTrack', query: 'Dual-Flow Network for Moving Object Detection and Tracking in Satellite Videos', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Satellite Video Multi-Object Tracking (Sat-MOT)', 'Motion-Appearance Joint Satellite Video Nets'], method: 'Joint satellite video detection & tracking' },
  { shortTitle: 'TGraM', query: 'TGraM: A Tracklet Graph Reasoning Module for Multi-Object Tracking in Satellite Videos', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Satellite Video Multi-Object Tracking (Sat-MOT)', 'Motion-Prior & Cross-Frame Association'], method: 'Tracklet graph satellite MOT' },
  { shortTitle: 'CFME', query: 'Object Tracking in Satellite Videos Based on Correlation Filter With Multi-Feature Fusion and Motion Trajectory Compensation', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Satellite Video Single Object Tracking (Sat-SOT)'], method: 'Motion-compensated satellite tracker' },
  { shortTitle: 'UAV123', query: 'A Benchmark and Simulator for UAV Tracking', year: 2016, venue: 'European Conference on Computer Vision (ECCV)', directions: ['UAV SOT & MOT Benchmarks', 'Siamese & Correlation-Filter UAV Trackers'], method: 'UAV SOT benchmark' },
  { shortTitle: 'UAVDT', query: 'The Unmanned Aerial Vehicle Benchmark: Object Detection and Tracking', year: 2018, venue: 'European Conference on Computer Vision (ECCV)', directions: ['UAV SOT & MOT Benchmarks', 'UAV Multi-Object Tracking (Drone-MOT)'], method: 'UAV detection & MOT benchmark' },
  { shortTitle: 'VisDrone-Track', query: 'Detection and Tracking Meet Drones Challenge', year: 2021, venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', directions: ['UAV SOT & MOT Benchmarks', 'UAV Multi-Object Tracking (Drone-MOT)'], method: 'Drone detection & tracking benchmark' },
  { shortTitle: 'SiamAPN++', query: 'SiamAPN++: Siamese Attentional Aggregation Network for Real-Time UAV Tracking', year: 2021, venue: 'IEEE/RSJ International Conference on Intelligent Robots and Systems (IROS)', arxivId: '2107.01824', directions: ['Siamese & Correlation-Filter UAV Trackers', 'Lightweight Onboard Real-Time UAV Tracking'], method: 'Anchor-proposal Siamese UAV tracker' },
  { shortTitle: 'HiFT', query: 'HiFT: Hierarchical Feature Transformer for Aerial Tracking', year: 2021, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Transformer & Vision-Language UAV Tracking'], method: 'Hierarchical Transformer UAV tracker' },
  { shortTitle: 'TCTrack', query: 'TCTrack: Temporal Contexts for Aerial Tracking', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Transformer & Vision-Language UAV Tracking'], method: 'Temporal-context aerial tracker' },
  { shortTitle: 'Aba-ViTrack', query: 'Lightweight and Accurate Visual Tracking for UAV via Adaptive Background-Aware Vision Transformer', year: 2023, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Transformer & Vision-Language UAV Tracking', 'Lightweight Onboard Real-Time UAV Tracking'], method: 'Adaptive lightweight ViT UAV tracker' },
  { shortTitle: 'DarkTrack2021', query: 'SCT: Spatial-Channel Transformer for Nighttime UAV Tracking / HighlightNet', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Nighttime & Low-Light Aerial Tracking'], method: 'Low-light nighttime UAV tracker' },
  { shortTitle: 'SAM-DA (Night UAV)', query: 'SAM-DA: UAV Tracks Anything at Night with SAM-Powered Domain Adaptation', year: 2024, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', arxivId: '2307.01024', directions: ['Nighttime & Low-Light Aerial Tracking'], method: 'Nighttime domain-adaptive UAV tracker' },
  { shortTitle: 'Anti-UAV', query: 'Anti-UAV: A Large Multi-Modal Benchmark for UAV Tracking', year: 2021, venue: 'IEEE Transactions on Multimedia', directions: ['Anti-UAV & Counter-Drone Tracking', 'Anti-UAV & Thermal Tracking Benchmarks'], method: 'Multi-modal Anti-UAV benchmark' },
  { shortTitle: 'Anti-UAV410', query: 'Anti-UAV410: A Thermal Infrared Benchmark and Customized Scheme for Tracking Drones in the Wild', year: 2024, venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', directions: ['Anti-UAV & Counter-Drone Tracking', 'Anti-UAV & Thermal Tracking Benchmarks'], method: 'Thermal infrared Anti-UAV benchmark' },
  { shortTitle: 'MDMT', query: 'Multi-Drone Multi-Target Tracking: A Benchmark and Method', year: 2023, venue: 'IEEE Transactions on Circuits and Systems for Video Technology', directions: ['Multi-UAV Collaborative Perception & Tracking'], method: 'Multi-drone cooperative MOT' },
  { shortTitle: 'UAVMOT', query: 'Multi-Object Tracking on Drones via Adaptive Motion-Appearance Association', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['UAV Multi-Object Tracking (Drone-MOT)'], method: 'Drone multi-object tracker' },
  { shortTitle: 'AutoTrack', query: 'AutoTrack: Towards High-Performance Visual Tracking for UAV with Automatic Spatio-Temporal Regularization', year: 2020, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Siamese & Correlation-Filter UAV Trackers', 'Lightweight Onboard Real-Time UAV Tracking'], method: 'Spatio-temporal regularized DCF' },
  { shortTitle: 'ARCF', query: 'Learning Aberrance Repressed Correlation Filters for Real-Time UAV Tracking', year: 2019, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Siamese & Correlation-Filter UAV Trackers'], method: 'Aberrance-repressed correlation filter' },
  { shortTitle: 'SiamTPN', query: 'SiamTPN: Target-Oriented Pyramid Network for Visual Tracking', year: 2022, venue: 'IEEE/CVF Winter Conference on Applications of Computer Vision (WACV)', directions: ['Lightweight Onboard Real-Time UAV Tracking'], method: 'Lightweight pyramid UAV tracker' },
  { shortTitle: 'AVTrack', query: 'Learning Adaptive and View-Invariant Vision Transformer for Real-Time UAV Tracking', year: 2024, venue: 'International Conference on Machine Learning (ICML)', arxivId: '2406.18868', directions: ['Transformer & Vision-Language UAV Tracking', 'Lightweight Onboard Real-Time UAV Tracking'], method: 'View-invariant adaptive ViT tracker' },
  { shortTitle: 'SatVid-SR', query: 'Video Super-Resolution for Satellite Videos via Spatio-Temporal Alignment', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Satellite Video Enhancement & Stabilization'], method: 'Satellite video super-resolution' },
];

const VT_CONTEXT =
  /satellite video|remote sensing video|aerial|uav\b|drone|anti[- ]uav|counter[- ]drone|jilin[- ]1|skysat|wide[- ]area motion|wami\b|visdrone|uav123|uavdt|satsot|viso\b|rgb[- ]t.*(uav|drone|aerial)|airborne.*video/i;

const VT_SIGNAL =
  /tracking|tracker|moving object detection|moving target detection|moving vehicle detection|multi[- ]object track|single object track|satellite video|anti[- ]uav|aerial video|uav video|drone video|multi[- ]drone|video super[- ]resolution.*satellite|video segmentation.*(aerial|uav|drone|satellite)/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|ultrasound|surgical|autonomous driving(?!.*uav|.*drone|.*aerial)|pedestrian tracking(?!.*uav|.*drone|.*aerial)|underwater|animal|fish|bird|speech|audio|eye tracking|hand tracking|pose tracking|face tracking|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'UAV', 'CNN', 'GIS', 'RS', 'SOT', 'MOT', 'DCF', 'RGBT'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|remote|sensing|satellite|video|videos|uav|drone|aerial|object|tracking)$/i.test(w),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/anti[- ]uav|counter[- ]drone|counter[- ]uav|anti[- ]drone/i.test(text)) {
    dirs.add('Anti-UAV & Counter-Drone Tracking');
  }
  if (/rgb[- ]t\b|rgb[- ]thermal|rgb[- ]infrared|thermal.*track/i.test(text) && !/anti[- ]uav/i.test(text)) {
    dirs.add('RGB-Thermal (RGB-T) Aerial Tracking');
  }
  if (/nighttime|low[- ]light|darktrack|night.*uav|dark.*uav/i.test(text)) {
    dirs.add('Nighttime & Low-Light Aerial Tracking');
  }
  if (/multi[- ]drone|multi[- ]uav|collaborative|cooperative.*(uav|drone)|cross[- ]drone/i.test(text)) {
    dirs.add('Multi-UAV Collaborative Perception & Tracking');
  }

  if (/satellite video|jilin[- ]1|skysat|satsot|viso\b|sv248s/i.test(text)) {
    if (/super[- ]resolution|stabilization|enhancement|deblur|denois|frame interpolation/i.test(text)) {
      dirs.add('Satellite Video Enhancement & Stabilization');
    } else if (/multi[- ]object track|\bmot\b|tracklet|association/i.test(text)) {
      dirs.add('Satellite Video Multi-Object Tracking (Sat-MOT)');
    } else if (/moving.*detect|movd\b|background.*model|difference.*network|dsfnet/i.test(text)) {
      dirs.add('Tiny Moving Target Detection (MOVD)');
    } else if (/single object track|\bsot\b|track/i.test(text)) {
      dirs.add('Satellite Video Single Object Tracking (Sat-SOT)');
    } else {
      dirs.add('Motion-Appearance Joint Satellite Video Nets');
    }
  } else {
    if (/video segmentation|action recognition|event recognition|aerial video.*understand/i.test(text)) {
      dirs.add('Aerial Video Segmentation & Action Analysis');
    } else if (/multi[- ]object track|\bmot\b|uavmot|visdrone[- ]mot/i.test(text)) {
      dirs.add('UAV Multi-Object Tracking (Drone-MOT)');
    } else if (/transformer|vision[- ]language|\bvit\b|hift\b|tctrack|avtrack/i.test(text)) {
      dirs.add('Transformer & Vision-Language UAV Tracking');
    } else if (/lightweight|real[- ]time|efficient|onboard|cpu|compact|fast.*uav/i.test(text)) {
      dirs.add('Lightweight Onboard Real-Time UAV Tracking');
    } else if (/correlation filter|siamese|\bdcf\b|autotrack|arcf\b|siam/i.test(text)) {
      dirs.add('Siamese & Correlation-Filter UAV Trackers');
    } else {
      dirs.add('Motion-Prior & Cross-Frame Association');
    }
  }

  if (/benchmark|dataset|survey|review/i.test(text)) {
    if (/anti[- ]uav|thermal|rgb[- ]t/i.test(text)) dirs.add('Anti-UAV & Thermal Tracking Benchmarks');
    else if (/satellite video|satsot|viso\b/i.test(text)) dirs.add('Satellite Video Detection & Tracking Benchmarks');
    else dirs.add('UAV SOT & MOT Benchmarks');
  }

  if (dirs.size === 0) dirs.add('Satellite Video Single Object Tracking (Sat-SOT)');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/transformer|\bvit\b|attention|vision[- ]language/i.test(text)) return 'Transformer aerial / video tracker';
  if (/mamba|state[- ]space/i.test(text)) return 'State-space video tracker';
  if (/correlation filter|\bdcf\b/i.test(text)) return 'Discriminative correlation filter';
  if (/siamese|siam/i.test(text)) return 'Siamese visual tracker';
  if (/graph|tracklet|association|kalman|motion prior/i.test(text)) return 'Motion-prior & tracklet MOT';
  if (/anti[- ]uav|thermal|rgb[- ]t/i.test(text)) return 'Thermal / multimodal UAV tracker';
  if (/nighttime|low[- ]light|dark/i.test(text)) return 'Low-light adaptive UAV tracker';
  if (/moving.*detect|background|difference|spatio[- ]?temporal/i.test(text)) return 'Spatio-temporal moving-object detector';
  if (/super[- ]resolution|stabilization/i.test(text)) return 'Satellite video restoration network';
  return 'Aerial video detection & tracking network';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'satellite video moving object detection',
      'satellite video object tracking SOT MOT',
      'satellite video super-resolution enhancement',
      'UAV aerial tracking remote sensing',
    ],
    rows: 100,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'satellite video tracking moving object detection',
      'UAV drone tracking aerial video',
    ],
    rows: 80,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['TCSVT'],
    queries: [
      'UAV visual tracking real-time transformer',
      'satellite video tracking moving object',
      'drone multi-object tracking Anti-UAV',
      'nighttime UAV tracking RGB-T aerial tracking',
    ],
    rows: 100,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['TMM'],
    queries: [
      'UAV tracking aerial visual tracking',
      'Anti-UAV tracking drone multi-object tracking',
      'satellite video tracking',
    ],
    rows: 90,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE TIP'],
    queries: [
      'UAV tracking aerial tracking',
      'satellite video moving object detection tracking',
      'Anti-UAV RGB-T tracking',
    ],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['TPAMI'],
    queries: ['UAV tracking drone tracking', 'Anti-UAV tracking', 'satellite video tracking'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IJCV'],
    queries: ['UAV tracking aerial tracking', 'drone multi-object tracking'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['InfoFusion'],
    queries: ['UAV tracking RGB-T aerial', 'satellite video tracking multi-drone'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['PR'],
    queries: ['UAV visual tracking', 'satellite video moving object tracking'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TNNLS'],
    queries: ['UAV tracking', 'satellite video tracking'],
    rows: 60,
    minCitesOlder: 10,
  },
  {
    ...byLabel['AAAI'],
    queries: ['UAV tracking aerial tracking', 'satellite video tracking', 'Anti-UAV tracking'],
    rows: 80,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'satellite-video-uav-tracking',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title, rsNative) => {
    if (!VT_SIGNAL.test(title)) return false;
    return rsNative ? true : VT_CONTEXT.test(title);
  },
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    'ti:"satellite video" AND (ti:tracking OR ti:"moving object" OR ti:"moving target" OR ti:"super-resolution")',
    '(ti:UAV OR ti:drone OR ti:aerial) AND (ti:"tracking" OR ti:"tracker")',
    'ti:"Anti-UAV" OR ti:"Multi-Drone" OR ti:"nighttime UAV"',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'UAV visual tracking aerial',
    'satellite video tracking moving object',
    'Anti-UAV drone tracking',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 220,
});
