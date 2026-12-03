/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Satellite Image Time Series (SITS) & Agricultural Earth Observation (P9).
 *
 * Output: prisma/fixtures/sits-bibliography.json
 */
import path from 'node:path';
import {
  RS_BASE_JOURNALS,
  RS_SPECIALTY_JOURNALS,
  runDomainHarvest,
} from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/sits-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'U-TAE / PASTIS', query: 'Panoptic Segmentation of Satellite Image Time Series with Convolutional Temporal Attention Networks', year: 2021, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Temporal Attention & Transformer SITS', 'Panoptic & Parcel-Level Crop Segmentation', 'Crop Type & Parcel SITS Benchmarks'], method: 'Convolutional temporal attention SITS' },
  { shortTitle: 'PASTIS-R', query: 'Multi-modal Temporal Attention Models for Crop Mapping from Satellite Time Series', year: 2022, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['Optical + SAR Time Series Fusion', 'Multi-Sensor & Global Agriculture Benchmarks'], method: 'Multimodal temporal attention SITS' },
  { shortTitle: 'PSE+TAE', query: 'Satellite Image Time Series Classification with Pixel-Set Encoders and Temporal Self-Attention', year: 2020, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Temporal Attention & Transformer SITS'], method: 'Pixel-set temporal self-attention' },
  { shortTitle: 'L-TAE', query: 'Lightweight Temporal Self-Attention for Classifying Satellite Images Time Series', year: 2020, venue: 'ECML PKDD Workshop on Advanced Analytics and Learning on Temporal Data', arxivId: '2007.00586', directions: ['Temporal Attention & Transformer SITS'], method: 'Lightweight temporal self-attention' },
  { shortTitle: 'TSViT', query: 'ViTs for SITS: Vision Transformers for Satellite Image Time Series', year: 2023, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Temporal Attention & Transformer SITS'], method: 'Spatio-temporal Vision Transformer' },
  { shortTitle: 'BreizhCrops', query: 'BreizhCrops: A Time Series Dataset for Crop Type Mapping', year: 2020, venue: 'ISPRS Archives', arxivId: '1905.11893', directions: ['Crop Type & Parcel SITS Benchmarks'], method: 'Satellite crop time-series benchmark' },
  { shortTitle: 'Self-Attention Crop', query: 'Self-attention for raw optical Satellite Time Series Classification', year: 2020, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['Temporal Attention & Transformer SITS', 'Irregular Sampling & Cloud-Gap Modeling'], method: 'Self-attention raw SITS model' },
  { shortTitle: 'Presto', query: 'Lightweight, Pre-trained Transformers for Remote Sensing Timeseries', year: 2023, venue: 'arXiv', arxivId: '2304.14065', directions: ['SITS Self-Supervised & Foundation Models'], method: 'Pretrained temporal RS Transformer' },
  { shortTitle: 'CROMA', query: 'CROMA: Remote Sensing Representations with Contrastive Radar-Optical Masked Autoencoders', year: 2023, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', arxivId: '2311.00566', directions: ['SITS Self-Supervised & Foundation Models', 'Optical + SAR Time Series Fusion'], method: 'Radar-optical MAE foundation model' },
  { shortTitle: 'AnySat', query: 'AnySat: An Earth Observation Model for Any Resolutions, Scales, and Modalities', year: 2025, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', arxivId: '2412.14123', directions: ['SITS Self-Supervised & Foundation Models', 'Optical + SAR Time Series Fusion'], method: 'Multi-resolution SITS foundation model' },
  { shortTitle: 'CropHarvest', query: 'CropHarvest: A global dataset for crop-type classification', year: 2021, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Multi-Sensor & Global Agriculture Benchmarks'], method: 'Global crop SITS benchmark' },
  { shortTitle: 'EuroCrops', query: 'EuroCrops: The Largest Harmonized Open Crop Dataset Across the European Union', year: 2023, venue: 'Scientific Data', doi: '10.1038/s41597-023-02517-0', directions: ['Crop Type & Parcel SITS Benchmarks'], method: 'Harmonized continental crop dataset' },
  { shortTitle: 'TimeSen2Crop', query: 'TimeSen2Crop: A Million Labeled Samples Dataset of Sentinel 2 Image Time Series for Crop-Type Classification', year: 2021, venue: 'IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing', directions: ['Crop Type & Parcel SITS Benchmarks'], method: 'Sentinel-2 crop SITS benchmark' },
  { shortTitle: 'ZueriCrop', query: 'Hybrid Convolutional-Recurrent Neural Networks for Crop Classification With Sentinel-2 Time Series', year: 2021, venue: 'Remote Sensing of Environment', directions: ['Spatio-Temporal CNN & Recurrent SITS', 'Crop Type & Parcel SITS Benchmarks'], method: 'Conv-RNN crop SITS classifier' },
  { shortTitle: 'Early-Crop-RNN', query: 'Early classification of time series as a cost-sensitive reinforcement learning problem / Early Crop Mapping', year: 2020, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Early-Season & In-Season Crop Mapping'], method: 'Early-season crop SITS model' },
  { shortTitle: 'DeepCropYield', query: 'Deep Gaussian Process for Crop Yield Prediction Based on Remote Sensing Data', year: 2017, venue: 'Proceedings of the AAAI Conference on Artificial Intelligence', directions: ['Crop Yield Prediction & Forecasting', 'Phenology & Yield Benchmarks'], method: 'Deep Gaussian process yield model' },
  { shortTitle: 'GNN-RNN Yield', query: 'GNN-RNN Approach for Harnessing Geospatial and Temporal Information: Application to Crop Yield Prediction', year: 2022, venue: 'Proceedings of the AAAI Conference on Artificial Intelligence', directions: ['Crop Yield Prediction & Forecasting'], method: 'Spatio-temporal GNN yield predictor' },
  { shortTitle: 'ResUNet-a Field', query: 'Parcel Delineation From Multi-Temporal Satellite Imagery Using Deep Learning', year: 2020, venue: 'Remote Sensing of Environment', directions: ['Agricultural Field Boundary Delineation'], method: 'Multi-temporal parcel boundary network' },
  { shortTitle: 'Fields of The World', query: 'Fields of The World: A Machine Learning Benchmark Dataset For Global Agricultural Field Boundary Segmentation', year: 2024, venue: 'arXiv', arxivId: '2409.16252', directions: ['Agricultural Field Boundary Delineation', 'Multi-Sensor & Global Agriculture Benchmarks'], method: 'Global field boundary benchmark' },
  { shortTitle: 'CCDC', query: 'Continuous change detection and classification of land cover using all available Landsat data', year: 2014, venue: 'Remote Sensing of Environment', directions: ['Long-Term Land-Cover Trajectory Analysis'], method: 'Continuous harmonic time-series model' },
  { shortTitle: 'TempCNN', query: 'Temporal Convolutional Neural Network for the Classification of Satellite Image Time Series', year: 2019, venue: 'Remote Sensing', doi: '10.3390/rs11050523', directions: ['Spatio-Temporal CNN & Recurrent SITS'], method: '1D temporal CNN for SITS' },
  { shortTitle: 'SITS-BERT', query: 'Self-Supervised Pretraining of Satellite Image Time Series with BERT', year: 2021, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['SITS Self-Supervised & Foundation Models'], method: 'Masked temporal BERT for SITS' },
  { shortTitle: 'SITS-Former', query: 'SITS-Former: A Pre-Trained Spatio-Spectral-Temporal Representation Model for Sentinel-2 Time Series Classification', year: 2022, venue: 'International Journal of Applied Earth Observation and Geoinformation', directions: ['SITS Self-Supervised & Foundation Models', 'Temporal Attention & Transformer SITS'], method: 'Pretrained spatio-spectral-temporal ViT' },
  { shortTitle: 'STARFM / STDF', query: 'Spatiotemporal Satellite Image Fusion Through Deep Convolutional Neural Networks', year: 2018, venue: 'IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing', directions: ['Multi-Scale Spatio-Temporal Data Fusion'], method: 'Deep spatio-temporal image fusion' },
  { shortTitle: 'DynamicEarthNet', query: 'DynamicEarthNet: Daily Multi-Spectral Satellite Dataset for Semantic Change Segmentation', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Long-Term Land-Cover Trajectory Analysis', 'Multi-Sensor & Global Agriculture Benchmarks'], method: 'Daily multi-temporal EO benchmark' },
  { shortTitle: 'Sen4AgriNet', query: 'Sen4AgriNet: A Harmonized Multi-Year, Multi-Country Benchmark Dataset for Agricultural Earth Observation Machine Learning', year: 2021, venue: 'IEEE International Geoscience and Remote Sensing Symposium (IGARSS)', directions: ['Multi-Sensor & Global Agriculture Benchmarks'], method: 'Multi-year agricultural SITS benchmark' },
  { shortTitle: 'Global-Phenology-DL', query: 'Mapping land surface phenology at 10 m resolution from harmonized Landsat and Sentinel-2 time series', year: 2021, venue: 'Remote Sensing of Environment', directions: ['Vegetation Phenology & Growth Trajectories', 'Phenology & Yield Benchmarks'], method: 'High-resolution phenology mapping' },
  { shortTitle: 'Forest-Disturbance-SITS', query: 'Mapping forest disturbance using Sentinel-2 and Landsat time series with deep learning', year: 2022, venue: 'Remote Sensing of Environment', directions: ['Forest Disturbance & Deforestation Monitoring'], method: 'SITS forest disturbance model' },
];

const SITS_CONTEXT =
  /satellite|remote sensing|sentinel[- ]?[12]|landsat|modis|earth observation|uav\b|drone|aerial|farmland|agricultural|cropland|parcel|phenology|deforestation|forest disturbance|pastis|breizhcrops|eurocrops|cropharvest/i;

const SITS_SIGNAL =
  /satellite image time series|\bsits\b|time[- ]series.*(crop|land[- ]cover|sentinel|landsat|remote sensing|vegetation|phenology|forest)|crop (type |classification|mapping|yield|growth|monitoring|parcel|boundary|disease|stress)|field boundary|parcel delineation|agricultural.*(mapping|monitoring|classification|yield|segmentation)|phenology|deforestation|forest disturbance|spatio[- ]?temporal.*(fusion|satellite|sentinel|landsat)|multi[- ]temporal.*(crop|agriculture|classification|sentinel|fusion)|irregular.*time series.*satellite/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|ultrasound|surgical|traffic|electricity|financial|stock|speech|audio|object detection(?!.*crop|.*weed|.*field)|pansharpening|SAR ship|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'UAV', 'CNN', 'GIS', 'RS', 'SITS', 'MODIS', 'NDVI', 'LAI'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|remote|sensing|satellite|images?|imagery|time|series)$/i.test(w),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/foundation model|self[- ]supervised|masked autoencoder|pre[- ]train|sits-bert|sits-former|presto|croma|anysat|contrastive/i.test(text)) {
    dirs.add('SITS Self-Supervised & Foundation Models');
  }
  if (/domain adaptation|domain generalization|cross[- ]region|cross[- ]year|transfer.*crop|unseen region/i.test(text)) {
    dirs.add('Cross-Region & Cross-Year Crop Transfer');
  }
  if (/few[- ]shot|semi[- ]supervised|weakly[- ]supervised|active learning|label[- ]efficient/i.test(text)) {
    dirs.add('Few-Shot & Semi-Supervised SITS Learning');
  }

  if (/yield.*(predict|forecast|estimat)|crop yield|grain yield|corn yield|wheat yield|soybean yield/i.test(text)) {
    dirs.add('Crop Yield Prediction & Forecasting');
  }
  if (/field boundary|parcel delineation|parcel boundary|agricultural parcel.*segment|farmland boundary/i.test(text)) {
    dirs.add('Agricultural Field Boundary Delineation');
  }
  if (/drought|stress|disease|pest|irrigation|water stress|chlorophyll stress/i.test(text) && /crop|agricult|vegetation|farmland/i.test(text)) {
    dirs.add('Crop Stress, Drought & Disease Monitoring');
  }
  if (/\buav\b|drone|precision agriculture/i.test(text) && /crop|agricult|weed|yield|field/i.test(text)) {
    dirs.add('UAV & High-Resolution Precision Agriculture');
  }

  if (/phenology|green[- ]up|growing season|vegetation dynamics/i.test(text)) {
    dirs.add('Vegetation Phenology & Growth Trajectories');
  }
  if (/deforestation|forest disturbance|tree cover loss|logging|forest degradation/i.test(text)) {
    dirs.add('Forest Disturbance & Deforestation Monitoring');
  }
  if (/trajectory|long[- ]term.*land[- ]cover|continuous.*land[- ]cover|annual.*land[- ]cover|ccdc/i.test(text)) {
    dirs.add('Long-Term Land-Cover Trajectory Analysis');
  }

  if (/(sentinel[- ]?1.*sentinel[- ]?2|sar.*optical|optical.*sar|radar.*optical|multi[- ]sensor.*time)/i.test(text)) {
    dirs.add('Optical + SAR Time Series Fusion');
  }
  if (/irregular|cloud[- ]gap|missing.*observation|unaligned|gap[- ]fill/i.test(text)) {
    dirs.add('Irregular Sampling & Cloud-Gap Modeling');
  }
  if (/spatio[- ]?temporal.*fusion|modis.*landsat|sentinel.*landsat.*fusion|starfm/i.test(text)) {
    dirs.add('Multi-Scale Spatio-Temporal Data Fusion');
  }

  if (/early[- ]season|early crop|in[- ]season|within[- ]season/i.test(text)) {
    dirs.add('Early-Season & In-Season Crop Mapping');
  }
  if (/panoptic|parcel[- ]level|pastis|object[- ]based.*crop/i.test(text)) {
    dirs.add('Panoptic & Parcel-Level Crop Segmentation');
  }
  if (/transformer|temporal attention|u-tae|l-tae|tsvit|self[- ]attention/i.test(text)) {
    dirs.add('Temporal Attention & Transformer SITS');
  }
  if (/recurrent|lstm|gru|tempcnn|1d[- ]cnn|3d[- ]cnn|convlstm/i.test(text)) {
    dirs.add('Spatio-Temporal CNN & Recurrent SITS');
  }

  if (/benchmark|dataset|survey|review/i.test(text)) {
    if (/phenology|yield/i.test(text)) dirs.add('Phenology & Yield Benchmarks');
    else if (/global|multi[- ]sensor|harmonized|pastis-r/i.test(text)) dirs.add('Multi-Sensor & Global Agriculture Benchmarks');
    else dirs.add('Crop Type & Parcel SITS Benchmarks');
  }

  if (dirs.size === 0) dirs.add('Temporal Attention & Transformer SITS');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/foundation model|self[- ]supervised|pre[- ]train|masked autoencoder|presto|croma|anysat|bert/i.test(text)) return 'SITS foundation / SSL model';
  if (/temporal attention|u-tae|l-tae|tsvit|transformer|self[- ]attention/i.test(text)) return 'Temporal attention / SITS Transformer';
  if (/mamba|state[- ]space/i.test(text)) return 'Temporal state-space model';
  if (/graph|gnn\b|gcn\b/i.test(text)) return 'Spatio-temporal graph network';
  if (/gaussian process|probabilistic|bayesian/i.test(text)) return 'Probabilistic / Gaussian process model';
  if (/lstm|gru|recurrent|rnn\b/i.test(text)) return 'Spatio-temporal RNN / ConvLSTM';
  if (/spatio[- ]?temporal.*fusion|starfm|blending/i.test(text)) return 'Spatio-temporal image fusion';
  if (/optical.*sar|sar.*optical|multimodal|multi[- ]sensor/i.test(text)) return 'Multi-sensor optical–SAR SITS';
  if (/boundary|parcel|panoptic|delineation/i.test(text)) return 'Parcel / field boundary network';
  if (/harmonic|phenology|ccdc/i.test(text)) return 'Harmonic / phenological trajectory model';
  return 'Temporal CNN / spatio-temporal network';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['RSE'],
    queries: [
      'satellite image time series crop classification mapping',
      'crop yield prediction remote sensing deep learning',
      'agricultural field boundary delineation Sentinel',
      'vegetation phenology Sentinel-2 Landsat time series',
      'forest disturbance deforestation time series satellite',
      'spatiotemporal fusion Sentinel Landsat MODIS deep learning',
      'optical SAR Sentinel-1 Sentinel-2 crop mapping',
    ],
    rows: 100,
    minCitesOlder: 18,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'satellite image time series crop mapping deep learning',
      'field boundary delineation parcel crop classification',
      'spatiotemporal fusion multi-temporal Sentinel',
      'crop yield prediction phenology remote sensing',
    ],
    rows: 100,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'satellite image time series classification transformer',
      'crop classification mapping Sentinel time series',
      'spatiotemporal fusion remote sensing deep learning',
      'self-supervised pretraining satellite time series',
    ],
    rows: 100,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...byLabel['JAG'],
    queries: [
      'satellite image time series crop mapping Sentinel',
      'agricultural field boundary delineation deep learning',
      'crop yield forecasting phenology remote sensing',
    ],
    rows: 90,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...RS_SPECIALTY_JOURNALS.compag,
    queries: [
      'satellite image time series crop classification Sentinel',
      'crop yield prediction satellite remote sensing deep learning',
      'field boundary delineation agricultural parcel satellite',
      'UAV remote sensing crop disease stress yield deep learning',
    ],
    rows: 90,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['GISci & RS'],
    queries: ['crop mapping Sentinel time series', 'field boundary yield phenology remote sensing'],
    rows: 70,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['GSIS'],
    queries: ['crop mapping satellite time series', 'spatiotemporal fusion phenology'],
    rows: 60,
    minCitesOlder: 8,
  },
  {
    ...byLabel['IEEE GRSM'],
    queries: ['satellite image time series agriculture crop'],
    rows: 50,
    minCitesOlder: 0,
  },
  {
    ...byLabel['InfoFusion'],
    queries: ['spatiotemporal fusion satellite remote sensing', 'multi-temporal Sentinel crop fusion'],
    rows: 60,
    minCitesOlder: 10,
  },
  {
    ...byLabel['AAAI'],
    queries: ['crop yield prediction satellite remote sensing', 'satellite image time series crop mapping'],
    rows: 60,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'satellite-image-time-series-agriculture',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title, rsNative) => {
    if (!SITS_SIGNAL.test(title)) return false;
    return rsNative ? true : SITS_CONTEXT.test(title);
  },
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    'ti:"satellite image time series" OR ti:"SITS" OR ti:"PASTIS" OR ti:"crop mapping"',
    '(ti:satellite OR ti:"remote sensing" OR ti:"Sentinel-2") AND (ti:"crop yield" OR ti:"field boundary" OR ti:"crop classification")',
    '(ti:"time series" OR ti:"multi-temporal") AND (ti:Sentinel OR ti:Landsat OR ti:cropland OR ti:phenology)',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'satellite image time series',
    'crop yield prediction satellite',
    'agricultural field boundary satellite',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 220,
});
