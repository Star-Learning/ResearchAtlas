/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Remote Sensing Image Segmentation (P0 upgrade).
 *
 * Preserves 100% of existing curated landmarks, shortTitles, and relations in
 * prisma/fixtures/bibliography.json while sweeping CVPR/ICCV/ECCV/NeurIPS/ICML/
 * IJCAI/ICLR/AAAI/ACM MM + 17 CAS Q1 & CCF-A journals via Crossref + OpenAlex.
 */
import path from 'node:path';
import { RS_BASE_JOURNALS, runDomainHarvest } from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/bibliography.json');

const RS_SIGNAL =
  /remote sensing|satellite|aerial|geospatial|earth observation|land[- ]cover|land[- ]use|uav\b|drone|hyperspectral|multispectral|\bsar\b|synthetic aperture radar|building extraction|building segmentation|building footprint|road extraction|road segmentation|road network extraction|change detection|overhead imagery|orthophoto|sentinel|landsat|gaofen|planetary|martian|earthvision/i;

const SEG_SIGNAL =
  /segment|land[- ]cover mapping|land[- ]cover classification|land[- ]use mapping|building extraction|building footprint|road extraction|road network|water extraction|water body|crop mapping|farmland|parcel extraction|change detection|semantic labeling|semantic parsing|pixel[- ]level|dense prediction|panoptic|open[- ]vocabulary.*(segment|remote sensing)|referring.*segment/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|pathology|ultrasound|chest x-ray|surgical|autonomous driving|lidar.*driving|point cloud(?!.*remote sensing|.*aerial|.*uav)|3d object detection|speech|audio|video caption|super[- ]resolution|denoising|deblurring|dehazing|pansharpening|cloud removal|object tracking|re-identification|person re|face |pose estimation|depth estimation|anomaly detection(?!.*change)|salient object|crowd counting|image captioning|question answering|visual grounding(?!.*segment)|object detection(?!.*segment|.*change)|spectral unmixing|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,20})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'RGB', 'UAV', 'CNN', 'GIS', 'RS', 'HSI', 'VHR', 'SAM'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|high|resolution|remote|sensing|images?|imagery)$/i.test(
          w,
        ),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/open[- ]vocabulary|open[- ]vocab/i.test(text)) dirs.add('Open-Vocabulary Segmentation');
  if (/open[- ]set/i.test(text)) dirs.add('Open-Set Segmentation');
  if (/referring/i.test(text)) dirs.add('Referring Segmentation');
  if (/text[- ]guided|language[- ]guided/i.test(text)) dirs.add('Text-guided Segmentation');
  if (/vision[- ]language|\bvlm\b|\bclip\b/i.test(text)) dirs.add('Vision-Language Segmentation');
  if (/zero[- ]shot/i.test(text)) dirs.add('Zero-shot Segmentation');

  if (/semantic change detection/i.test(text)) dirs.add('Semantic Change Detection');
  else if (/multitemporal.*change|multi[- ]temporal.*change|time[- ]series.*change/i.test(text)) {
    dirs.add('Multitemporal Change Detection');
  } else if (/change detection|bitemporal|bi[- ]temporal/i.test(text)) {
    dirs.add('Bitemporal Change Detection');
  }

  if (/\bsar\b|synthetic aperture radar/i.test(text)) dirs.add('RGB + SAR');
  if (/\blidar\b|\bdsm\b|digital surface model/i.test(text)) dirs.add('Optical + LiDAR');
  if (/hyperspectral/i.test(text)) dirs.add('Hyperspectral Segmentation');
  if (/multispectral|sentinel-2|landsat/i.test(text)) dirs.add('RGB + Multispectral');
  if (/multi[- ]temporal|multitemporal|time[- ]series/i.test(text) && !/change detection/i.test(text)) {
    dirs.add('Multi-temporal Segmentation');
  }
  if (/multimodal|multi[- ]modal|multi[- ]source|multi[- ]sensor|cross[- ]modal/i.test(text)) {
    dirs.add('Multi-source Fusion');
  }

  if (/unsupervised domain adaptation|\buda\b/i.test(text)) dirs.add('Unsupervised Domain Adaptation');
  else if (/semi[- ]supervised domain/i.test(text)) dirs.add('Semi-supervised Domain Adaptation');
  else if (/test[- ]time adaptation/i.test(text)) dirs.add('Test-time Adaptation');
  else if (/domain adaptation/i.test(text)) dirs.add('Unsupervised Domain Adaptation');

  if (/cross[- ]sensor/i.test(text)) dirs.add('Cross-sensor Generalization');
  if (/cross[- ]region|cross[- ]city|cross[- ]geographic/i.test(text)) dirs.add('Cross-region Generalization');
  if (/cross[- ]dataset/i.test(text)) dirs.add('Cross-dataset Generalization');
  if (/domain generalization|generalizable/i.test(text)) dirs.add('Domain Generalization');

  if (/foundation model|segment anything|\bsam\b|masked autoencoder|masked image modeling|\bmim\b|pre[- ]train/i.test(text)) {
    dirs.add('Foundation Model-based Segmentation');
  }
  if (/transformer|swin|\bvit\b|mamba|state[- ]space/i.test(text)) dirs.add('Transformer-based Segmentation');
  if (/lightweight|real[- ]time|efficient/i.test(text)) dirs.add('Lightweight Segmentation');
  if (/boundary|edge[- ]aware|contour|polygon/i.test(text)) dirs.add('Boundary-aware Segmentation');
  if (/multi[- ]scale|multiscale|pyramid/i.test(text)) dirs.add('Multi-scale Segmentation');

  if (/building extraction|building segmentation|building footprint/i.test(text)) dirs.add('Building Segmentation');
  if (/road extraction|road segmentation|road network/i.test(text)) dirs.add('Road Segmentation');
  if (/water extraction|water segmentation|water body|flood/i.test(text)) dirs.add('Water Segmentation');
  if (/agricultur|crop |farmland|parcel/i.test(text)) dirs.add('Agricultural Segmentation');
  if (/planetary|mars|martian|lunar/i.test(text)) dirs.add('Planetary Surface Segmentation');
  if (/land[- ]cover|land[- ]use/i.test(text) && /dataset|benchmark|mapping/i.test(text)) {
    dirs.add('Land Cover Segmentation');
  }

  if (dirs.size === 0) dirs.add('CNN-based Segmentation');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/vision[- ]language|open[- ]vocabulary|\bclip\b|referring/i.test(text)) return 'Vision–language alignment';
  if (/segment anything|\bsam\b|promptable|prompt/i.test(text)) return 'Promptable segmentation';
  if (/masked autoencoder|masked image modeling|\bmae\b/i.test(text)) return 'Masked image modeling';
  if (/foundation model|pre[- ]train/i.test(text)) return 'Foundation model';
  if (/mamba|state[- ]space/i.test(text)) return 'State space model';
  if (/domain generalization/i.test(text)) return 'Domain generalization';
  if (/domain adaptation/i.test(text)) return 'Domain adaptation';
  if (/multimodal|multi[- ]modal|multi[- ]source|cross[- ]modal|\bsar\b.*\boptical\b|\blidar\b/i.test(text)) {
    return 'Multimodal fusion';
  }
  if (/siamese|change detection/i.test(text)) return 'Siamese network';
  if (/transformer|swin|\bvit\b/i.test(text)) return 'Vision transformer';
  if (/attention|relation network/i.test(text)) return 'Attention mechanism';
  if (/pyramid pooling|atrous/i.test(text)) return 'Atrous convolution';
  if (/u-net|unet|encoder[- ]decoder/i.test(text)) return 'Encoder–decoder';
  if (/convolutional|\bcnn\b|\bfcn\b/i.test(text)) return 'Convolutional network';
  return null;
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'semantic segmentation remote sensing',
      'change detection remote sensing',
      'building extraction remote sensing',
      'road extraction remote sensing',
      'land cover segmentation',
      'domain adaptation segmentation remote sensing',
      'open vocabulary referring segmentation remote sensing',
      'segment anything mamba transformer remote sensing',
    ],
    rows: 100,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'semantic segmentation',
      'change detection',
      'building extraction road extraction',
      'land cover mapping deep learning',
      'domain adaptation generalization segmentation',
      'foundation model segment anything multimodal segmentation',
    ],
    rows: 100,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['RSE'],
    queries: [
      'semantic segmentation deep learning',
      'land cover mapping deep learning',
      'change detection deep learning',
      'crop mapping water extraction segmentation',
    ],
    rows: 80,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['JAG'],
    queries: [
      'semantic segmentation',
      'change detection',
      'building extraction road extraction',
      'land cover segmentation domain adaptation',
    ],
    rows: 80,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE GRSM'],
    queries: ['semantic segmentation', 'change detection', 'deep learning foundation model'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['GISci & RS'],
    queries: ['semantic segmentation', 'change detection', 'building extraction land cover'],
    rows: 70,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['GSIS'],
    queries: ['semantic segmentation', 'change detection', 'building road extraction'],
    rows: 70,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['TPAMI'],
    queries: ['remote sensing segmentation', 'aerial segmentation change detection', 'satellite land cover'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IJCV'],
    queries: ['remote sensing segmentation', 'aerial satellite segmentation', 'change detection'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IEEE TIP'],
    queries: ['remote sensing semantic segmentation', 'remote sensing change detection', 'aerial building road extraction'],
    rows: 80,
    minCitesOlder: 10,
  },
  {
    ...byLabel['InfoFusion'],
    queries: ['remote sensing segmentation', 'remote sensing change detection', 'multimodal remote sensing segmentation'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['PR'],
    queries: ['remote sensing semantic segmentation', 'remote sensing change detection', 'aerial segmentation'],
    rows: 80,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TNNLS'],
    queries: ['remote sensing semantic segmentation', 'remote sensing change detection'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TCSVT'],
    queries: ['remote sensing semantic segmentation', 'remote sensing change detection', 'referring remote sensing segmentation'],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['TMM'],
    queries: ['remote sensing segmentation', 'remote sensing change detection'],
    rows: 60,
    minCitesOlder: 10,
  },
  {
    ...byLabel['AAAI'],
    queries: ['remote sensing segmentation', 'remote sensing change detection', 'aerial satellite segmentation', 'referring remote sensing'],
    rows: 80,
    minCitesOlder: 0,
  },
  {
    ...byLabel['Nat. Mach. Intell.'],
    queries: ['remote sensing', 'satellite earth observation'],
    rows: 30,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'remote-sensing-image-segmentation',
  bibPath: BIB_PATH,
  preserveExisting: true,
  matchesTitle: (title, rsNative) => {
    if (!SEG_SIGNAL.test(title)) return false;
    return rsNative ? true : RS_SIGNAL.test(title);
  },
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    'ti:"remote sensing" AND (ti:segmentation OR ti:"change detection" OR ti:referring)',
    '(ti:satellite OR ti:aerial OR ti:geospatial) AND (ti:segmentation OR ti:"change detection")',
    'ti:"building extraction" OR ti:"road extraction" OR ti:"land cover"',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'remote sensing segmentation',
    'remote sensing change detection',
    'aerial segmentation',
    'referring remote sensing',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 250,
});
