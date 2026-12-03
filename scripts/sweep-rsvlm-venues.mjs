/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Remote Sensing Vision-Language Models & Geospatial Foundation Models (P2).
 *
 * Output: prisma/fixtures/rsvlm-bibliography.json
 */
import path from 'node:path';
import { RS_BASE_JOURNALS, runDomainHarvest } from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/rsvlm-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'fMoW', query: 'Functional Map of the World', year: 2018, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Pretraining Corpora & Vision-Language Pairs'], method: 'Multi-temporal EO corpus' },
  { shortTitle: 'BigEarthNet', query: 'BigEarthNet: A Large-Scale Benchmark Archive for Remote Sensing Image Understanding', year: 2019, venue: 'IEEE International Geoscience and Remote Sensing Symposium (IGARSS)', doi: '10.1109/igarss.2019.8900532', directions: ['Pretraining Corpora & Vision-Language Pairs'], method: 'Multi-sensor EO corpus' },
  { shortTitle: 'Million-AID', query: 'On Creating Benchmark Dataset for Aerial Image Interpretation: Reviews, Guidances, and Million-AID', year: 2021, venue: 'IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing', doi: '10.1109/jstars.2021.3070368', directions: ['Pretraining Corpora & Vision-Language Pairs'], method: 'Million-scale aerial corpus' },
  { shortTitle: 'GASSL', query: 'Geography-Aware Self-Supervised Learning', year: 2021, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Contrastive & Self-Supervised Pretraining'], method: 'Contrastive geo-pretraining' },
  { shortTitle: 'SeCo', query: 'Seasonal Contrast: Unsupervised Pre-Training from Uncurated Remote Sensing Data', year: 2021, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Contrastive & Self-Supervised Pretraining'], method: 'Seasonal contrastive pretraining' },
  { shortTitle: 'SatMAE', query: 'SatMAE: Pre-training Transformers for Temporal and Multi-Spectral Satellite Imagery', year: 2022, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Masked Image Modeling (MIM)'], method: 'Masked image modeling' },
  { shortTitle: 'Scale-MAE', query: 'Scale-MAE: A Scale-Aware Masked Autoencoder for Multiscale Geospatial Representation Learning', year: 2023, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Masked Image Modeling (MIM)'], method: 'Scale-aware masked autoencoder' },
  { shortTitle: 'RVSA', query: 'Advancing Plain Vision Transformer Toward Remote Sensing Foundation Model', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Masked Image Modeling (MIM)'], method: 'Rotated-window ViT foundation model' },
  { shortTitle: 'SatlasPretrain', query: 'SatlasPretrain: A Large-Scale Dataset for Remote Sensing Image Understanding', year: 2023, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Pretraining Corpora & Vision-Language Pairs', 'Multi-Sensor & Multi-Temporal Foundation Models'], method: 'Multi-task EO pretraining' },
  { shortTitle: 'CROMA', query: 'CROMA: Remote Sensing Representations with Contrastive Radar-Optical Masked Autoencoders', year: 2023, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Multi-Sensor & Multi-Temporal Foundation Models', 'Masked Image Modeling (MIM)'], method: 'Radar-optical foundation model' },
  { shortTitle: 'GEO-Bench', query: 'GEO-Bench: Toward Foundation Models for Earth Monitoring', year: 2023, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Foundation Model Evaluation Suites'], method: 'Foundation model benchmark' },
  { shortTitle: 'SkySense', query: 'SkySense: A Multi-Modal Remote Sensing Foundation Model Towards Universal Interpretation for Earth Observation Imagery', year: 2024, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Multi-Sensor & Multi-Temporal Foundation Models', 'Contrastive & Self-Supervised Pretraining'], method: 'Multi-modal EO foundation model' },
  { shortTitle: 'DOFA', query: 'Neural Plasticity-Inspired Multimodal Foundation Model for Earth Observation', year: 2024, venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', arxivId: '2403.15356', directions: ['Multi-Sensor & Multi-Temporal Foundation Models'], method: 'Dynamic wavelength foundation model' },
  { shortTitle: 'AnySat', query: 'AnySat: One Earth Observation Model for Many Resolutions, Scales, and Modalities', year: 2025, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', arxivId: '2412.14123', directions: ['Multi-Sensor & Multi-Temporal Foundation Models'], method: 'Scale-adaptive JEPA foundation model' },
  { shortTitle: 'RemoteCLIP', query: 'RemoteCLIP: A Vision Language Foundation Model for Remote Sensing', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['RS Vision-Language Alignment (CLIP)', 'Cross-Modal Text-Image Retrieval'], method: 'Remote sensing CLIP alignment' },
  { shortTitle: 'RS5M', query: 'RS5M and GeoRSCLIP: A Large Scale Vision-Language Dataset and A Large Vision-Language Model for Remote Sensing', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['RS Vision-Language Alignment (CLIP)', 'Pretraining Corpora & Vision-Language Pairs'], method: 'Remote sensing CLIP alignment' },
  { shortTitle: 'SkyScript', query: 'SkyScript: A Large and Semantically Diverse Vision-Language Dataset for Remote Sensing', year: 2024, venue: 'Proceedings of the AAAI Conference on Artificial Intelligence', directions: ['RS Vision-Language Alignment (CLIP)', 'Pretraining Corpora & Vision-Language Pairs'], method: 'OSM-grounded CLIP alignment' },
  { shortTitle: 'GeoCLIP', query: 'GeoCLIP: Clip-Inspired Alignment between Locations and Images for Effective Worldwide Geo-localization', year: 2023, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Geo-Localization & Spatial Embeddings'], method: 'Coordinate-image contrastive alignment' },
  { shortTitle: 'SatCLIP', query: 'SatCLIP: Global, General-Purpose Location Embeddings with Satellite Imagery', year: 2025, venue: 'Proceedings of the AAAI Conference on Artificial Intelligence', arxivId: '2311.17179', directions: ['Geo-Localization & Spatial Embeddings'], method: 'Spherical-harmonic location encoder' },
  { shortTitle: 'RSICD', query: 'Exploring Models and Data for Remote Sensing Image Caption Generation', year: 2018, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Remote Sensing Image Captioning', 'VQA & Captioning Benchmarks'], method: 'Remote sensing image captioning' },
  { shortTitle: 'RSVQA', query: 'RSVQA: Visual Question Answering for Remote Sensing Data', year: 2020, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Visual Question Answering (RSVQA)', 'VQA & Captioning Benchmarks'], method: 'Remote sensing VQA' },
  { shortTitle: 'EarthVQA', query: 'EarthVQA: Towards Queryable Earth via Relational Reasoning-Based Remote Sensing Visual Question Answering', year: 2024, venue: 'Proceedings of the AAAI Conference on Artificial Intelligence', directions: ['Visual Question Answering (RSVQA)', 'VQA & Captioning Benchmarks'], method: 'Relational reasoning VQA' },
  { shortTitle: 'DIOR-RSVG', query: 'Bi-Directional Spatial-Semantic Alignment for Remote Sensing Visual Grounding', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', doi: '10.1109/tgrs.2023.3266810', directions: ['Visual Grounding & Referring Comprehension', 'Visual Grounding & MLLM Benchmarks'], method: 'Remote sensing visual grounding' },
  { shortTitle: 'RSICCFormer', query: 'Remote Sensing Image Change Captioning With Dual-Branch Transformers: A New Method and a Large Scale Dataset', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Change Captioning (RSICC)', 'VQA & Captioning Benchmarks'], method: 'Change captioning Transformer' },
  { shortTitle: 'Chg2Cap', query: 'Change to Caption: An Attentive Network for Remote Sensing Change Captioning', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Change Captioning (RSICC)'], method: 'Change captioning Transformer' },
  { shortTitle: 'RSGPT', query: 'RSGPT: A Remote Sensing Vision Language Model and Benchmark', year: 2025, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', arxivId: '2307.15266', directions: ['Generalist Geospatial MLLMs', 'Remote Sensing Image Captioning'], method: 'Remote sensing MLLM' },
  { shortTitle: 'GeoChat', query: 'GeoChat: Grounded Large Vision-Language Model for Remote Sensing', year: 2024, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Generalist Geospatial MLLMs', 'Visual Grounding & Referring Comprehension'], method: 'Grounded geospatial MLLM' },
  { shortTitle: 'EarthGPT', query: 'EarthGPT: A Universal Multimodal Large Language Model for Multisensor Image Comprehension in Remote Sensing Domain', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Generalist Geospatial MLLMs'], method: 'Multisensor geospatial MLLM' },
  { shortTitle: 'LHRS-Bot', query: 'LHRS-Bot: Empowering Remote Sensing with VGI-Enhanced Large Multimodal Language Model', year: 2024, venue: 'European Conference on Computer Vision (ECCV)', arxivId: '2402.02544', directions: ['Generalist Geospatial MLLMs', 'Instruction Tuning & Hallucination Mitigation'], method: 'VGI-enhanced geospatial MLLM' },
  { shortTitle: 'SkyEyeGPT', query: 'SkyEyeGPT: Unifying Remote Sensing Vision-Language Tasks via Instruction Tuning with Large Language Model', year: 2025, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', arxivId: '2401.09712', directions: ['Generalist Geospatial MLLMs', 'Instruction Tuning & Hallucination Mitigation'], method: 'Instruction-tuned RS-MLLM' },
  { shortTitle: 'VRSBench', query: 'VRSBench: A Versatile Vision-Language Benchmark Dataset for Remote Sensing Image Understanding', year: 2024, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', arxivId: '2406.12384', directions: ['Visual Grounding & MLLM Benchmarks', 'Instruction Tuning & Hallucination Mitigation'], method: 'RS-MLLM benchmark suite' },
  { shortTitle: 'EarthDial', query: 'EarthDial: Turning Multi-sensory Earth Observations to Interactive Dialogues', year: 2025, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', arxivId: '2412.15190', directions: ['Generalist Geospatial MLLMs', 'Multi-Sensor & Multi-Temporal Foundation Models'], method: 'Multisensor conversational MLLM' },
  { shortTitle: 'DiffusionSat', query: 'DiffusionSat: A Generative Foundation Model for Satellite Imagery', year: 2024, venue: 'International Conference on Learning Representations (ICLR)', arxivId: '2312.03606', directions: ['Text-to-Remote-Sensing Generation', 'Multi-Modal & Temporal Image Generation'], method: 'Satellite generative diffusion' },
  { shortTitle: 'MetaEarth', query: 'MetaEarth: A Generative Foundation Model for Global-Scale Remote Sensing Image Generation', year: 2025, venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', arxivId: '2405.13570', directions: ['Text-to-Remote-Sensing Generation', 'Layout- & Map-Conditioned Synthesis'], method: 'Recursive satellite diffusion' },
];

const RS_SIGNAL =
  /remote sensing|satellite|aerial|geospatial|earth observation|overhead imagery|\beo\b.*(foundation|model|vision|language)|geo[- ]?localization|cross[- ]view|sentinel|landsat|gaofen|land[- ]cover|land[- ]use|rsicd|rsvqa|rsvg|levir-cc|fmow|bigearthnet|million-aid|geochat|remoteclip|skysense|earthgpt/i;

const VLM_GFM_SIGNAL =
  /vision[- ]language|multimodal large language|large language model|\bmllm\b|\bvlm\b|\bllm\b|\bclip\b|foundation model|pre[- ]train|self[- ]supervised|masked autoencoder|masked image model|contrastive learning|image caption|change caption|visual question answering|\bvqa\b|visual grounding|referring|text[- ]image retrieval|cross[- ]modal retrieval|image[- ]text retrieval|zero[- ]shot|open[- ]vocabulary|diffusion model|text[- ]to[- ]image|image generation|image synthesis|geo[- ]?localization|cross[- ]view.*(localization|retrieval|matching)|instruction tuning|hallucination|agent|prompt learning|adapter/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|pathology|ultrasound|chest x-ray|surgical|autonomous driving|robot|embodied|speech|audio|music|video action|face |human pose|person re-identification|pansharpening|denoising|deblurring|despeckling|spectral unmixing|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'RGB', 'UAV', 'CNN', 'GIS', 'RS', 'HSI', 'VHR', 'VLM', 'LLM', 'MLLM', 'VQA', 'CLIP', 'MAE'].includes(paren[1])) {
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
  if (/change caption|rsicc|levir-cc|captioning.*change/i.test(text)) dirs.add('Change Captioning (RSICC)');
  else if (/caption|description generation|rsicd/i.test(text)) dirs.add('Remote Sensing Image Captioning');

  if (/visual question answering|\brsvqa\b|\bvqa\b|earthvqa/i.test(text)) {
    dirs.add('Visual Question Answering (RSVQA)');
  }
  if (/visual grounding|\brsvg\b|referring expression|referring.*ground/i.test(text)) {
    dirs.add('Visual Grounding & Referring Comprehension');
  }
  if (/agent|tool[- ]use|reasoning|chain[- ]of[- ]thought/i.test(text)) {
    dirs.add('Geospatial Reasoning & AI Agents');
  }
  if (/instruction tun|hallucination/i.test(text)) {
    dirs.add('Instruction Tuning & Hallucination Mitigation');
  }
  if (/multimodal large language|large vision[- ]language|\bmllm\b|\blmm\b|geochat|earthgpt|lhrs-bot|skyeye|earthdial|rsgpt|large language model/i.test(text)) {
    dirs.add('Generalist Geospatial MLLMs');
  }

  if (/text[- ]image retrieval|image[- ]text retrieval|cross[- ]modal retrieval|rsitmd/i.test(text)) {
    dirs.add('Cross-Modal Text-Image Retrieval');
  }
  if (/geo[- ]?localization|cross[- ]view.*(localization|retrieval|matching|geo)|location embedding|satclip|geoclip/i.test(text)) {
    dirs.add('Geo-Localization & Spatial Embeddings');
  }
  if (/zero[- ]shot|open[- ]vocabulary|open[- ]world/i.test(text)) {
    dirs.add('Zero-Shot & Open-Vocabulary Understanding');
  }
  if (/\bclip\b|vision[- ]language pre[- ]?train|remoteclip|georsclip|skyclip/i.test(text)) {
    dirs.add('RS Vision-Language Alignment (CLIP)');
  }

  if (/diffusion|text[- ]to[- ]image|text[- ]to[- ]remote|image generation|image synthesis|generative foundation|metaearth|diffusionsat/i.test(text)) {
    if (/layout|map[- ]conditioned|controlnet|semantic.*synthesis/i.test(text)) {
      dirs.add('Layout- & Map-Conditioned Synthesis');
    } else if (/temporal|sar[- ]to[- ]optical|multimodal.*generat/i.test(text)) {
      dirs.add('Multi-Modal & Temporal Image Generation');
    } else if (/augment/i.test(text)) {
      dirs.add('Synthetic Data Augmentation for EO');
    } else {
      dirs.add('Text-to-Remote-Sensing Generation');
    }
  }

  if (/masked autoencoder|masked image modeling|\bmae\b|\bmim\b|satmae|scale-mae|ringmo|rvsa|spectralgpt/i.test(text)) {
    dirs.add('Masked Image Modeling (MIM)');
  }
  if (/multi[- ]sensor|multi[- ]modal.*foundation|radar[- ]optical|skysense|croma|dofa|anysat|prithvi|terramind|clay/i.test(text)) {
    dirs.add('Multi-Sensor & Multi-Temporal Foundation Models');
  }
  if (/parameter[- ]efficient|adapter|lora\b|prompt tuning|prompt learning|peft/i.test(text)) {
    dirs.add('Parameter-Efficient Adaptation & Prompting');
  }
  if (/self[- ]supervised|contrastive learning|pre[- ]train|foundation model|seco\b|gassl/i.test(text) && !dirs.size) {
    dirs.add('Contrastive & Self-Supervised Pretraining');
  }

  if (/benchmark|dataset|corpus|archive|survey|review/i.test(text)) {
    if (/mllm|grounding|vrsbench|geochat|lhrs/i.test(text)) dirs.add('Visual Grounding & MLLM Benchmarks');
    else if (/vqa|caption/i.test(text)) dirs.add('VQA & Captioning Benchmarks');
    else if (/geo-bench|foundation.*bench|eval/i.test(text)) dirs.add('Foundation Model Evaluation Suites');
    else dirs.add('Pretraining Corpora & Vision-Language Pairs');
  }

  if (dirs.size === 0) dirs.add('Contrastive & Self-Supervised Pretraining');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/multimodal large language|large vision[- ]language|\bmllm\b|geochat|earthgpt|lhrs-bot|earthdial|rsgpt/i.test(text)) {
    return 'Geospatial MLLM';
  }
  if (/diffusion|generative foundation|text[- ]to[- ]image|synthesis/i.test(text)) return 'Generative diffusion model';
  if (/\bclip\b|remoteclip|skyclip|georsclip|vision[- ]language alignment/i.test(text)) return 'Vision–language CLIP alignment';
  if (/change caption|rsicc/i.test(text)) return 'Change captioning Transformer';
  if (/caption/i.test(text)) return 'Remote sensing image captioning';
  if (/visual question answering|\bvqa\b|rsvqa/i.test(text)) return 'Remote sensing VQA';
  if (/visual grounding|referring/i.test(text)) return 'Remote sensing visual grounding';
  if (/retrieval/i.test(text)) return 'Cross-modal retrieval';
  if (/geo[- ]?localization|cross[- ]view|location embedding/i.test(text)) return 'Cross-view geo-localization';
  if (/masked autoencoder|masked image|\bmae\b|\bmim\b/i.test(text)) return 'Masked image modeling';
  if (/contrastive|self[- ]supervised|jepa/i.test(text)) return 'Self-supervised EO pretraining';
  if (/adapter|lora|prompt/i.test(text)) return 'Parameter-efficient adaptation';
  if (/foundation model/i.test(text)) return 'Geospatial foundation model';
  return 'Multimodal vision–language model';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'remote sensing foundation model',
      'remote sensing vision language CLIP',
      'remote sensing multimodal large language model',
      'remote sensing image captioning',
      'remote sensing change captioning',
      'remote sensing visual question answering',
      'remote sensing visual grounding',
      'remote sensing cross-modal text image retrieval',
      'remote sensing self-supervised pretraining masked autoencoder',
      'remote sensing diffusion model generation synthesis',
      'cross-view geo-localization satellite',
    ],
    rows: 100,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'foundation model self-supervised pretraining',
      'vision language multimodal large language model',
      'image captioning visual question answering visual grounding',
      'cross-modal retrieval geo-localization diffusion',
    ],
    rows: 90,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['JAG'],
    queries: [
      'foundation model self-supervised pretraining',
      'vision language captioning VQA grounding diffusion',
    ],
    rows: 80,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['RSE'],
    queries: ['foundation model self-supervised pretraining', 'vision language deep learning'],
    rows: 60,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE GRSM'],
    queries: ['foundation model', 'vision language large model', 'self-supervised learning'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['GISci & RS'],
    queries: ['foundation model self-supervised', 'vision language captioning retrieval'],
    rows: 60,
    minCitesOlder: 5,
    sortRecent: true,
  },
  {
    ...byLabel['GSIS'],
    queries: ['foundation model self-supervised', 'vision language multimodal large language'],
    rows: 60,
    minCitesOlder: 5,
    sortRecent: true,
  },
  {
    ...byLabel['TPAMI'],
    queries: ['remote sensing foundation model', 'satellite cross-view geo-localization', 'remote sensing vision language diffusion'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IJCV'],
    queries: ['remote sensing vision language', 'cross-view geo-localization', 'satellite self-supervised'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IEEE TIP'],
    queries: ['remote sensing captioning retrieval', 'cross-view geo-localization', 'remote sensing vision language foundation'],
    rows: 80,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['InfoFusion'],
    queries: ['remote sensing vision language multimodal', 'remote sensing foundation model self-supervised', 'remote sensing captioning retrieval VQA'],
    rows: 80,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['PR'],
    queries: ['remote sensing image captioning retrieval', 'cross-view geo-localization', 'remote sensing self-supervised'],
    rows: 70,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TNNLS'],
    queries: ['remote sensing captioning retrieval', 'remote sensing self-supervised foundation'],
    rows: 60,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TCSVT'],
    queries: ['remote sensing captioning grounding retrieval', 'cross-view geo-localization', 'remote sensing vision language diffusion'],
    rows: 80,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['TMM'],
    queries: ['remote sensing captioning retrieval grounding', 'cross-view geo-localization', 'remote sensing vision language'],
    rows: 80,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['AAAI'],
    queries: ['remote sensing vision language', 'remote sensing foundation model', 'remote sensing captioning VQA grounding', 'cross-view geo-localization'],
    rows: 80,
    minCitesOlder: 0,
  },
  {
    ...byLabel['Nat. Mach. Intell.'],
    queries: ['earth observation foundation', 'satellite foundation model'],
    rows: 30,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'remote-sensing-vlm-foundation-models',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title, rsNative) => {
    if (!VLM_GFM_SIGNAL.test(title)) return false;
    return rsNative ? true : RS_SIGNAL.test(title);
  },
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    '(ti:"remote sensing" OR ti:geospatial OR ti:"earth observation" OR ti:satellite) AND (ti:"foundation model" OR ti:"vision-language" OR ti:"multimodal" OR ti:LLM OR ti:CLIP)',
    '(ti:"remote sensing" OR ti:satellite OR ti:aerial) AND (ti:captioning OR ti:VQA OR ti:grounding OR ti:retrieval OR ti:diffusion)',
    'ti:"cross-view geo-localization" OR ti:"cross-view localization" OR ti:RSVQA OR ti:RSVG',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'remote sensing captioning retrieval',
    'remote sensing vision language',
    'remote sensing visual grounding',
    'cross-view geo-localization',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 260,
});
