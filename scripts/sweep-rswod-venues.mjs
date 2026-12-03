/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Weather, Ocean & Disaster Emergency Earth Observation AI (P12).
 *
 * Output: prisma/fixtures/rswod-bibliography.json
 */
import path from 'node:path';
import {
  RS_BASE_JOURNALS,
  RS_SPECIALTY_JOURNALS,
  runDomainHarvest,
} from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/rswod-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'FourCastNet', query: 'FourCastNet: A Global Data-driven High-resolution Weather Model using Adaptive Fourier Neural Operators', year: 2022, venue: 'arXiv', arxivId: '2202.11214', directions: ['Global AI Weather Forecasting Models'], method: 'Fourier neural operator weather model' },
  { shortTitle: 'Pangu-Weather', query: 'Accurate medium-range global weather forecasting with 3D neural networks', year: 2023, venue: 'Nature', doi: '10.1038/s41586-023-06185-3', directions: ['Global AI Weather Forecasting Models'], method: '3D Earth-specific weather Transformer' },
  { shortTitle: 'GraphCast', query: 'Learning skillful medium-range global weather forecasting', year: 2023, venue: 'Science', doi: '10.1126/science.adi2336', directions: ['Global AI Weather Forecasting Models'], method: 'Multi-mesh GNN weather model' },
  { shortTitle: 'GenCast', query: 'Probabilistic weather forecasting with machine learning', year: 2025, venue: 'Nature', doi: '10.1038/s41586-024-08252-9', directions: ['Probabilistic & Ensemble Weather Diffusion', 'Global AI Weather Forecasting Models'], method: 'Probabilistic diffusion weather model' },
  { shortTitle: 'ClimaX', query: 'ClimaX: A foundation model for weather and climate', year: 2023, venue: 'International Conference on Machine Learning (ICML)', arxivId: '2301.10343', directions: ['Climate Emulation & Earth System Foundation Models'], method: 'Weather & climate foundation model' },
  { shortTitle: 'Aurora', query: 'A foundation model for the Earth system', year: 2025, venue: 'Nature', doi: '10.1038/s41586-025-09005-y', directions: ['Climate Emulation & Earth System Foundation Models', 'Global AI Weather Forecasting Models'], method: 'Earth system foundation model' },
  { shortTitle: 'NeuralGCM', query: 'Neural general circulation models for weather and climate', year: 2024, venue: 'Nature', doi: '10.1038/s41586-024-07744-y', directions: ['Global AI Weather Forecasting Models', 'Climate Emulation & Earth System Foundation Models'], method: 'Hybrid physics-ML circulation model' },
  { shortTitle: 'FengWu', query: 'FengWu: Pushing the Skillful Global Medium-range Weather Forecast beyond 10 Days Lead', year: 2023, venue: 'arXiv', arxivId: '2304.02948', directions: ['Global AI Weather Forecasting Models'], method: 'Multi-modal Transformer weather model' },
  { shortTitle: 'FuXi', query: 'FuXi: a cascade machine learning forecasting system for 15-day global weather forecast', year: 2023, venue: 'npj Climate and Atmospheric Science', doi: '10.1038/s41612-023-00512-1', directions: ['Global AI Weather Forecasting Models'], method: 'Cascade weather Transformer' },
  { shortTitle: 'WeatherBench 2', query: 'WeatherBench 2: A Benchmark for the Next Generation of Data-Driven Global Weather Models', year: 2024, venue: 'Journal of Advances in Modeling Earth Systems', directions: ['Weather & Nowcasting Benchmarks'], method: 'Global AI weather benchmark' },
  { shortTitle: 'DGMR', query: 'Skilful precipitation nowcasting using deep generative models of radar', year: 2021, venue: 'Nature', doi: '10.1038/s41586-021-03854-z', directions: ['Radar & Satellite Precipitation Nowcasting'], method: 'Deep generative precipitation nowcaster' },
  { shortTitle: 'NowcastNet', query: 'Skilful nowcasting of extreme precipitation with NowcastNet', year: 2023, venue: 'Nature', doi: '10.1038/s41586-023-06184-4', directions: ['Radar & Satellite Precipitation Nowcasting'], method: 'Physics-evolution generative nowcaster' },
  { shortTitle: 'Earthformer', query: 'Earthformer: Exploring Space-Time Transformers for Earth System Forecasting', year: 2022, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Radar & Satellite Precipitation Nowcasting', 'Geostationary Cloud & Storm Tracking'], method: 'Cuboid space-time Transformer' },
  { shortTitle: 'SEVIR', query: 'SEVIR : A Storm Event Imagery Dataset for Deep Learning Applications in Radar and Satellite Meteorology', year: 2020, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Weather & Nowcasting Benchmarks', 'Geostationary Cloud & Storm Tracking'], method: 'Storm imagery meteorology benchmark' },
  { shortTitle: 'MetNet', query: 'MetNet: A Neural Weather Model for Precipitation Forecasting', year: 2020, venue: 'arXiv', arxivId: '2003.12140', directions: ['Radar & Satellite Precipitation Nowcasting'], method: 'Satellite-radar neural nowcaster' },
  { shortTitle: 'PreDiff', query: 'PreDiff: Precipitation Nowcasting with Latent Diffusion Models', year: 2023, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', arxivId: '2307.10422', directions: ['Probabilistic & Ensemble Weather Diffusion', 'Radar & Satellite Precipitation Nowcasting'], method: 'Latent diffusion precipitation nowcaster' },
  { shortTitle: 'IceNet', query: 'Seasonal Arctic sea ice forecasting with probabilistic deep learning', year: 2021, venue: 'Nature Communications', doi: '10.1038/s41467-021-25257-4', directions: ['Sea Ice Concentration & Polar Monitoring', 'Ocean, Sea Ice & Landslide Benchmarks'], method: 'Probabilistic Arctic sea-ice U-Net' },
  { shortTitle: 'EddyNet', query: 'EddyNet: A Deep Neural Network For Pixel-Wise Classification of Oceanic Eddies', year: 2018, venue: 'IEEE International Geoscience and Remote Sensing Symposium (IGARSS)', directions: ['Ocean Mesoscale Eddy & Current Analysis'], method: 'Ocean eddy segmentation network' },
  { shortTitle: 'OilSpill-SAR-DL', query: 'Oil Spill Identification from Satellite Images for Deep Neural Networks', year: 2019, venue: 'Remote Sensing', doi: '10.3390/rs11151762', directions: ['Marine Oil Spill, Sargassum & Coastal Hazards'], method: 'SAR marine oil-spill detector' },
  { shortTitle: 'Sen1Floods11', query: 'Sen1Floods11: A Georeferenced Dataset to Train and Test Deep Learning Flood Algorithms for Sentinel-1', year: 2020, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops (CVPRW)', directions: ['SAR & Optical Rapid Flood Mapping', 'Flood & Wildfire EO Benchmarks'], method: 'Sentinel-1 SAR flood benchmark' },
  { shortTitle: 'FloodNet', query: 'FloodNet: A High Resolution Aerial Imagery Dataset for Post Flood Scene Understanding', year: 2021, venue: 'IEEE Access', doi: '10.1109/access.2021.3090981', directions: ['Post-Flood & Coastal Storm Surge Assessment', 'Flood & Wildfire EO Benchmarks'], method: 'Post-flood UAV benchmark' },
  { shortTitle: 'Kuro Siwo', query: 'Kuro Siwo: 33 billion m2 under the water. A global multi-temporal satellite dataset for rapid flood mapping', year: 2024, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', arxivId: '2311.12056', directions: ['SAR & Optical Rapid Flood Mapping', 'Flood & Wildfire EO Benchmarks'], method: 'Global SAR flood mapping benchmark' },
  { shortTitle: 'NextDayWildfire', query: 'Next Day Wildfire Spread: A Machine Learning Dataset to Predict Wildfire Spreading From Remote-Sensing Data', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Wildfire Spread & Smoke Plume Forecasting', 'Flood & Wildfire EO Benchmarks'], method: 'Wildfire spread prediction benchmark' },
  { shortTitle: 'WildfireSpreadTS', query: 'WildfireSpreadTS: A dataset of multi-modal time series for wildfire spread prediction', year: 2023, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Wildfire Spread & Smoke Plume Forecasting', 'Flood & Wildfire EO Benchmarks'], method: 'Multi-modal wildfire TS benchmark' },
  { shortTitle: 'Landslide4Sense', query: 'Landslide4Sense: Reference Benchmark Data and Deep Learning Models for Landslide Detection', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Landslide & Earthquake Hazard Detection', 'Ocean, Sea Ice & Landslide Benchmarks'], method: 'Global landslide detection benchmark' },
  { shortTitle: 'AI4Arctic', query: 'AI4Arctic Sea Ice Challenge Dataset', year: 2023, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Sea Ice Concentration & Polar Monitoring', 'Ocean, Sea Ice & Landslide Benchmarks'], method: 'SAR Arctic sea-ice benchmark' },
  { shortTitle: 'DeepTC-Intensity', query: 'Deep Learning for Tropical Cyclone Intensity Estimation From Satellite Imagery', year: 2020, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Tropical Cyclone Intensity & Track Estimation'], method: 'Satellite cyclone intensity CNN' },
  { shortTitle: 'Aardvark Weather', query: 'End-to-end data-driven weather prediction', year: 2025, venue: 'Nature', doi: '10.1038/s41586-025-08897-0', directions: ['Neural Satellite Data Assimilation', 'Global AI Weather Forecasting Models'], method: 'End-to-end observation-to-forecast AI' },
];

const WOD_CONTEXT =
  /satellite|remote sensing|radar|sentinel|landsat|modis|himawari|goes[- ]|era5|global weather|earth system|earth observation|geostationary|ocean|marine|arctic|polar|sea ice|cyclone|typhoon|hurricane|flood|wildfire|burned area|landslide|earthquake|sevir|weatherbench|sen1floods/i;

const WOD_SIGNAL =
  /weather forecast|weather prediction|precipitation nowcast|rainfall nowcast|cloud.*(extrapolat|forecast|track|motion)|data assimilation.*satellite|climate.*foundation|earth system.*forecast|sea ice|mesoscale eddy|oceanic eddy|oil spill|sargassum|sea surface temperature.*forecast|flood.*(mapping|detection|inundation|assessment|segmentation)|tropical cyclone|typhoon|hurricane.*(intensity|track)|wildfire|burned area|active fire|fire spread|landslide.*(detection|mapping|segmentation|susceptibility)|earthquake.*(damage|detection).*satellite|storm surge/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|ultrasound|surgical|social media|twitter|tweet|crowd|indoor|traffic|financial|stock|speech|audio|object detection(?!.*oil spill|.*eddy|.*fire|.*landslide|.*iceberg)|pansharpening|hyperspectral unmixing|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'UAV', 'CNN', 'GIS', 'RS', 'SST', 'ERA5', 'NWP', 'AI'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|remote|sensing|satellite|images?|imagery|deep|learning)$/i.test(w),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/data assimilation|observation[- ]to[- ]forecast|aardvark/i.test(text)) {
    dirs.add('Neural Satellite Data Assimilation');
  }
  if (/probabilistic.*weather|ensemble.*weather|diffusion.*(weather|precipitation)|gencast|prediff/i.test(text)) {
    dirs.add('Probabilistic & Ensemble Weather Diffusion');
  }
  if (/climate.*foundation|earth system.*foundation|climax|aurora|climate emulat/i.test(text)) {
    dirs.add('Climate Emulation & Earth System Foundation Models');
  }
  if (/global.*weather|medium[- ]range.*weather|fourcastnet|pangu[- ]weather|graphcast|fengwu|fuxi|neuralgcm|weatherbench/i.test(text)) {
    dirs.add('Global AI Weather Forecasting Models');
  }

  if (/nowcast|short[- ]term.*(rain|precipit)|dgmr|nowcastnet|metnet/i.test(text)) {
    dirs.add('Radar & Satellite Precipitation Nowcasting');
  }
  if (/geostationary|cloud.*(motion|extrapolat|track|forecast)|convective storm|sevir|earthformer/i.test(text)) {
    dirs.add('Geostationary Cloud & Storm Tracking');
  }
  if (/tropical cyclone|typhoon|hurricane/i.test(text)) {
    dirs.add('Tropical Cyclone Intensity & Track Estimation');
  } else if (/satellite precipitation|rainfall estimation/i.test(text)) {
    dirs.add('Satellite Precipitation & Tropical Cyclone Forecasting');
  }

  if (/sea ice|arctic|antarctic|iceberg|polar.*sar|icenet|ai4arctic/i.test(text)) {
    dirs.add('Sea Ice Concentration & Polar Monitoring');
  }
  if (/eddy|eddies|ocean current|mesoscale/i.test(text)) {
    dirs.add('Ocean Mesoscale Eddy & Current Analysis');
  }
  if (/oil spill|sargassum|algal bloom|red tide|marine debris|coastal hazard/i.test(text)) {
    dirs.add('Marine Oil Spill, Sargassum & Coastal Hazards');
  }
  if (/sea surface temperature|\bsst\b|ocean color.*forecast|el nino|enso/i.test(text)) {
    dirs.add('Sea Surface Temperature & Ocean Color Forecasting');
  }

  if (/post[- ]flood|floodnet|storm surge|coastal flood/i.test(text)) {
    dirs.add('Post-Flood & Coastal Storm Surge Assessment');
  } else if (/flood|inundation|sen1floods|kuro siwo/i.test(text)) {
    dirs.add('SAR & Optical Rapid Flood Mapping');
  }

  if (/wildfire spread|fire spread|smoke plume|fire forecast|next day wildfire/i.test(text)) {
    dirs.add('Wildfire Spread & Smoke Plume Forecasting');
  } else if (/wildfire|burned area|active fire|bushfire|forest fire/i.test(text)) {
    dirs.add('Wildfire Detection & Burned-Area Mapping');
  }
  if (/landslide|earthquake|seismic|geohazard|volcan/i.test(text)) {
    dirs.add('Landslide & Earthquake Hazard Detection');
  }

  if (/benchmark|dataset|survey|review/i.test(text)) {
    if (/weather|nowcast|sevir|era5/i.test(text)) dirs.add('Weather & Nowcasting Benchmarks');
    else if (/flood|wildfire|fire/i.test(text)) dirs.add('Flood & Wildfire EO Benchmarks');
    else dirs.add('Ocean, Sea Ice & Landslide Benchmarks');
  }

  if (dirs.size === 0) dirs.add('Global AI Weather Forecasting Models');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/diffusion|probabilistic|generative|gencast|dgmr|prediff|nowcastnet/i.test(text)) return 'Generative / diffusion Earth model';
  if (/fourier|neural operator|fno|fourcastnet|spherical/i.test(text)) return 'Neural operator weather model';
  if (/graph|gnn\b|mesh|graphcast/i.test(text)) return 'Multi-mesh GNN weather model';
  if (/foundation model|climax|aurora|pre[- ]train/i.test(text)) return 'Earth system foundation model';
  if (/transformer|earthformer|pangu|fuxi|fengwu|attention/i.test(text)) return 'Space-time Earth Transformer';
  if (/assimilation|physics|neuralgcm|hybrid/i.test(text)) return 'Hybrid physics–ML Earth model';
  if (/sar\b|sentinel[- ]1|multimodal|optical.*sar/i.test(text)) return 'All-weather SAR / multimodal hazard net';
  if (/lstm|convlstm|recurrent|time[- ]series/i.test(text)) return 'Spatio-temporal hazard sequence model';
  return 'Deep Earth-system / hazard CNN';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'flood mapping Sentinel-1 SAR deep learning',
      'wildfire burned area detection spread satellite deep learning',
      'landslide detection remote sensing deep learning',
      'sea ice concentration classification SAR deep learning',
      'ocean mesoscale eddy oil spill detection SAR',
      'tropical cyclone intensity estimation satellite precipitation nowcasting',
    ],
    rows: 100,
    minCitesOlder: 14,
    sortRecent: true,
  },
  {
    ...byLabel['RSE'],
    queries: [
      'flood mapping inundation Sentinel deep learning',
      'wildfire burned area active fire remote sensing deep learning',
      'sea ice concentration polar SAR satellite',
      'ocean eddy oil spill sea surface temperature deep learning',
      'landslide detection mapping satellite',
    ],
    rows: 100,
    minCitesOlder: 18,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'flood mapping landslide detection deep learning',
      'wildfire burned area sea ice oil spill remote sensing',
    ],
    rows: 90,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...byLabel['JAG'],
    queries: [
      'flood mapping wildfire burned area landslide deep learning',
      'sea ice ocean eddy oil spill satellite',
    ],
    rows: 80,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...RS_SPECIALTY_JOURNALS.nature,
    queries: [
      'weather forecasting machine learning deep learning',
      'precipitation nowcasting deep generative',
      'Earth system foundation model weather climate',
    ],
    rows: 60,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...RS_SPECIALTY_JOURNALS.science,
    queries: ['weather forecasting machine learning global', 'wildfire climate satellite'],
    rows: 40,
    minCitesOlder: 10,
  },
  {
    ...RS_SPECIALTY_JOURNALS.natCommun,
    queries: [
      'Arctic sea ice deep learning forecasting',
      'weather forecasting precipitation nowcasting deep learning',
      'flood mapping wildfire landslide satellite deep learning',
    ],
    rows: 80,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...RS_SPECIALTY_JOURNALS.james,
    queries: [
      'deep learning global weather forecasting WeatherBench',
      'neural data assimilation precipitation nowcasting',
      'machine learning ocean sea ice forecasting',
    ],
    rows: 90,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...RS_SPECIALTY_JOURNALS.grl,
    queries: [
      'deep learning weather forecasting tropical cyclone',
      'sea ice ocean eddy wildfire satellite deep learning',
    ],
    rows: 70,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...byLabel['AAAI'],
    queries: ['precipitation nowcasting', 'weather forecasting global', 'wildfire spread flood mapping'],
    rows: 70,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'weather-ocean-disaster-eo',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title, rsNative) => {
    if (!WOD_SIGNAL.test(title)) return false;
    return rsNative ? true : WOD_CONTEXT.test(title);
  },
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    'ti:"weather forecasting" OR ti:"precipitation nowcasting" OR ti:"WeatherBench" OR ti:"data assimilation"',
    '(ti:satellite OR ti:"remote sensing" OR ti:"Sentinel-1") AND (ti:flood OR ti:wildfire OR ti:landslide OR ti:"sea ice" OR ti:"oil spill")',
    'ti:"tropical cyclone" OR ti:"mesoscale eddy" OR ti:"wildfire spread"',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'global weather forecasting deep learning',
    'precipitation nowcasting radar satellite',
    'flood mapping wildfire landslide satellite',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 220,
});
