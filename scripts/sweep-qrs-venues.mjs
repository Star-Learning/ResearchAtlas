/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Quantitative Remote Sensing & Physical Parameter Retrieval (P10).
 *
 * Output: prisma/fixtures/qrs-bibliography.json
 */
import path from 'node:path';
import {
  RS_BASE_JOURNALS,
  RS_SPECIALTY_JOURNALS,
  runDomainHarvest,
} from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/qrs-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'Physics-Aware Earth DL', query: 'Deep learning and process understanding for data-driven Earth system science', year: 2019, venue: 'Nature', doi: '10.1038/s41586-019-0912-1', directions: ['Physics-Informed & Hybrid RTM Inversion', 'Biomass, Canopy & Vegetation Benchmarks'], method: 'Physics-guided Earth ML paradigm' },
  { shortTitle: 'Global Canopy Height', query: 'A high-resolution canopy height model of the Earth', year: 2023, venue: 'Nature Ecology & Evolution', doi: '10.1038/s41559-023-02206-6', directions: ['Global Canopy Height & GEDI Fusion', 'Biomass, Canopy & Vegetation Benchmarks'], method: 'GEDI–Sentinel deep canopy regression' },
  { shortTitle: 'Meta Canopy Height', query: 'Very high resolution canopy height maps from RGB imagery using self-supervised vision transformer and convolutional decoder trained on aerial lidar', year: 2024, venue: 'Remote Sensing of Environment', arxivId: '2304.07213', directions: ['Global Canopy Height & GEDI Fusion'], method: 'Self-supervised ViT canopy height' },
  { shortTitle: 'GEDI-Sentinel-Height', query: 'Global forest canopy height map by integrating GEDI and Landsat data', year: 2021, venue: 'Remote Sensing of Environment', directions: ['Global Canopy Height & GEDI Fusion'], method: 'Spaceborne LiDAR–optical fusion' },
  { shortTitle: 'Global-AGB-GEDI', query: 'Aboveground biomass density models for NASA’s Global Ecosystem Dynamics Investigation (GEDI) lidar mission', year: 2021, venue: 'Remote Sensing of Environment', directions: ['Aboveground Biomass (AGB) & Carbon Mapping', 'Biomass, Canopy & Vegetation Benchmarks'], method: 'Spaceborne LiDAR AGB modeling' },
  { shortTitle: 'Biomass-DeepFusion', query: 'Mapping forest aboveground biomass by integrating GEDI, Sentinel-1, and Sentinel-2 data', year: 2023, venue: 'Remote Sensing of Environment', directions: ['Aboveground Biomass (AGB) & Carbon Mapping'], method: 'Multi-sensor AGB retrieval' },
  { shortTitle: 'Hybrid-PROSAIL-LAI', query: 'Quantifying vegetation biophysical variables from imaging spectroscopy data: A review on retrieval methods', year: 2019, venue: 'Surveys in Geophysics', doi: '10.1007/s10712-018-9478-y', directions: ['Physics-Informed & Hybrid RTM Inversion', 'LAI, Chlorophyll & Vegetation Trait Retrieval'], method: 'Hybrid radiative transfer inversion' },
  { shortTitle: 'Physics-RTM-DL', query: 'Physics-guided deep learning for remote sensing radiative transfer and vegetation parameter retrieval', year: 2022, venue: 'Remote Sensing of Environment', directions: ['Physics-Informed & Hybrid RTM Inversion'], method: 'Physics-informed RTM network' },
  { shortTitle: 'LST-Review-2023', query: 'Satellite remote sensing of global land surface temperature: Definition, methods, products, and applications', year: 2023, venue: 'Reviews of Geophysics', directions: ['Land Surface Temperature (LST) Retrieval', 'Thermal, Soil Moisture & Hydrology Benchmarks'], method: 'Thermal infrared LST retrieval' },
  { shortTitle: 'All-Weather-LST', query: 'Generating seamless all-weather land surface temperature by fusing thermal infrared and passive microwave observations', year: 2021, venue: 'Remote Sensing of Environment', directions: ['All-Weather & Spatio-Temporal LST Downscaling'], method: 'TIR–microwave all-weather LST' },
  { shortTitle: 'SMAP-DL-LSTM', query: 'Prolonging SMAP Soil Moisture With Deep Learning', year: 2017, venue: 'Geophysical Research Letters', directions: ['Soil Moisture Retrieval & Downscaling', 'Thermal, Soil Moisture & Hydrology Benchmarks'], method: 'LSTM soil moisture modeling' },
  { shortTitle: 'SM-Downscale-DL', query: 'Deep learning for high-resolution soil moisture retrieval and downscaling from SMAP and Sentinel observations', year: 2022, venue: 'Remote Sensing of Environment', directions: ['Soil Moisture Retrieval & Downscaling'], method: 'Multi-sensor soil moisture downscaling' },
  { shortTitle: 'Global-PM25-STET', query: 'Reconstructing 1-km-resolution high-quality PM2.5 data records from 2000 to 2018 in China: spatiotemporal variations and policy implications', year: 2021, venue: 'Remote Sensing of Environment', directions: ['Aerosol (AOD) & Surface PM2.5 Retrieval', 'Atmospheric & Water Quality Benchmarks'], method: 'Spatio-temporal tree PM2.5 retrieval' },
  { shortTitle: 'AOD-DeepRetrieval', query: 'Deep learning-based aerosol optical depth retrieval from satellite observations', year: 2021, venue: 'Remote Sensing of Environment', directions: ['Aerosol (AOD) & Surface PM2.5 Retrieval'], method: 'Deep aerosol optical depth retrieval' },
  { shortTitle: 'Methane-TROPOMI-DL', query: 'Automated detection of methane super-emitters from satellite observations with deep learning', year: 2023, venue: 'Nature Communications', directions: ['Greenhouse Gas & Trace Gas Inversion', 'Atmospheric & Water Quality Benchmarks'], method: 'Satellite methane plume inversion' },
  { shortTitle: 'Methane-HSI-Plume', query: 'Mapping methane point sources from airborne and spaceborne imaging spectrometers', year: 2022, venue: 'Remote Sensing of Environment', directions: ['Greenhouse Gas & Trace Gas Inversion'], method: 'Imaging spectrometer methane retrieval' },
  { shortTitle: 'MDN-WaterQuality', query: 'Seamless retrievals of chlorophyll-a from Sentinel-2 (MSI) and Sentinel-3 (OLCI) in inland and coastal waters: A machine-learning approach', year: 2020, venue: 'Remote Sensing of Environment', directions: ['Ocean Color & Inland Water Quality Retrieval', 'Atmospheric & Water Quality Benchmarks'], method: 'Mixture density water-color network' },
  { shortTitle: 'GLORIA-Water', query: 'GLORIA - A globally representative hyperspectral in situ dataset for optical sensing of water quality', year: 2023, venue: 'Scientific Data', doi: '10.1038/s41597-023-01973-y', directions: ['Ocean Color & Inland Water Quality Retrieval', 'Atmospheric & Water Quality Benchmarks'], method: 'Global water-quality optical benchmark' },
  { shortTitle: 'FLUXCOM', query: 'The FLUXCOM ensemble of global land-atmosphere energy fluxes', year: 2019, venue: 'Scientific Data', doi: '10.1038/s41597-019-0076-8', directions: ['Gross Primary Productivity & Flux Upscaling', 'Biomass, Canopy & Vegetation Benchmarks'], method: 'Global carbon/energy flux upscaling' },
  { shortTitle: 'GLASS-LAI-Albedo', query: 'The Global Land Surface Satellite (GLASS) Product Suite', year: 2021, venue: 'Bulletin of the American Meteorological Society', directions: ['Surface Albedo, Radiation & Evapotranspiration', 'Thermal, Soil Moisture & Hydrology Benchmarks'], method: 'Global biophysical EO product suite' },
  { shortTitle: 'ET-Physics-ML', query: 'Physics-constrained machine learning for evapotranspiration estimation from remote sensing', year: 2022, venue: 'Remote Sensing of Environment', directions: ['Surface Albedo, Radiation & Evapotranspiration'], method: 'Physics-constrained ET retrieval' },
  { shortTitle: 'Snow-SWE-DL', query: 'Estimating snow water equivalent and snow depth from satellite microwave and optical observations using deep learning', year: 2022, venue: 'Remote Sensing of Environment', directions: ['Snow, Ice & Cryosphere Parameter Retrieval'], method: 'Cryosphere parameter retrieval' },
  { shortTitle: 'SWOT-Hydrology', query: 'Global surface water dynamics and river discharge estimation from satellite altimetry and optical remote sensing', year: 2021, venue: 'Remote Sensing of Environment', directions: ['Terrestrial Hydrology & Surface Water'], method: 'Satellite hydrological retrieval' },
  { shortTitle: 'AtmosCorr-Neural', query: 'Deep learning for atmospheric correction and surface reflectance retrieval of satellite imagery', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Radiometric Calibration & Atmospheric Correction'], method: 'Neural atmospheric correction' },
];

const QRS_CONTEXT =
  /remote sensing|satellite|sentinel|landsat|modis|gedi\b|icesat|smap\b|smos\b|tropomi|viirs|himawari|goes[- ]|earth observation|radiative transfer|prosail|spaceborne|airborne/i;

const QRS_SIGNAL =
  /retrieval|inversion|radiative transfer|prosail|physics[- ]guided|physics[- ]informed|land surface temperature|\blst\b|soil moisture|aboveground biomass|\bagb\b|canopy height|leaf area index|\blai\b|chlorophyll|evapotranspiration|surface albedo|solar irradiance|aerosol optical depth|\baod\b|pm2\.5|methane|trace gas|no2\b|co2\b|water quality|ocean color|snow water equivalent|snow depth|gross primary productivity|\bgpp\b|carbon.*(stock|flux|mapping|estimation)|atmospheric correction|radiometric calibration|emissivity|downscaling.*(soil moisture|temperature|lst)/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|ultrasound|surgical|image retrieval|content[- ]based.*retrieval|text[- ]image retrieval|cross[- ]modal retrieval|information retrieval|document retrieval|object detection|semantic segmentation(?!.*canopy|.*biomass|.*water|.*snow)|change detection|pansharpening|super[- ]resolution(?!.*lst|.*temperature|.*soil moisture)|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['LST', 'LAI', 'AGB', 'AOD', 'SMAP', 'GEDI', 'MODIS', 'SAR', 'UAV', 'CNN', 'RTM', 'GPP', 'SWE', 'ET'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|remote|sensing|satellite|retrieval|estimation|mapping)$/i.test(w),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/radiative transfer|prosail|modtran|physics[- ]guided|physics[- ]informed|hybrid.*inversion|physical.*constraint/i.test(text)) {
    dirs.add('Physics-Informed & Hybrid RTM Inversion');
  }
  if (/atmospheric correction|radiometric calibration|surface reflectance.*retriev|vicarious calibration/i.test(text)) {
    dirs.add('Radiometric Calibration & Atmospheric Correction');
  }
  if (/leaf area index|\blai\b|chlorophyll(?!.*water|.*ocean|.*lake)|vegetation trait|foliar|fapar|fractional vegetation/i.test(text)) {
    dirs.add('LAI, Chlorophyll & Vegetation Trait Retrieval');
  }

  if (/all[- ]weather.*(lst|temperature)|downscal.*(lst|land surface temperature)|reconstruct.*land surface temperature/i.test(text)) {
    dirs.add('All-Weather & Spatio-Temporal LST Downscaling');
  } else if (/land surface temperature|\blst\b|emissivity|thermal infrared.*retriev/i.test(text)) {
    dirs.add('Land Surface Temperature (LST) Retrieval');
  }
  if (/albedo|evapotranspiration|\bet\b|solar radiation|irradiance|surface energy|net radiation/i.test(text)) {
    dirs.add('Surface Albedo, Radiation & Evapotranspiration');
  }

  if (/soil moisture|smap\b|smos\b/i.test(text)) {
    dirs.add('Soil Moisture Retrieval & Downscaling');
  }
  if (/snow|glacier|permafrost|cryosphere|ice sheet|swe\b|snow water equivalent/i.test(text)) {
    dirs.add('Snow, Ice & Cryosphere Parameter Retrieval');
  }
  if (/hydrolog|river discharge|water level|terrestrial water|groundwater|grace\b|swot\b|runoff/i.test(text)) {
    dirs.add('Terrestrial Hydrology & Surface Water');
  }

  if (/canopy height|tree height|gedi\b|icesat/i.test(text)) {
    dirs.add('Global Canopy Height & GEDI Fusion');
  }
  if (/biomass|\bagb\b|carbon stock|forest carbon|carbon density/i.test(text)) {
    dirs.add('Aboveground Biomass (AGB) & Carbon Mapping');
  }
  if (/gross primary productivity|\bgpp\b|flux|carbon flux|fluxnet|fluxcom|photosynthesis|sif\b|solar[- ]induced/i.test(text)) {
    dirs.add('Gross Primary Productivity & Flux Upscaling');
  }

  if (/aerosol|\baod\b|pm2\.5|pm10|particulate matter|air quality/i.test(text)) {
    dirs.add('Aerosol (AOD) & Surface PM2.5 Retrieval');
  }
  if (/methane|ch4\b|co2\b|no2\b|ozone|trace gas|greenhouse gas|tropomi|xco2|plume.*emission/i.test(text)) {
    dirs.add('Greenhouse Gas & Trace Gas Inversion');
  }
  if (/water quality|ocean color|chlorophyll[- ]a|suspended matter|turbidity|inland water|coastal water|phytoplankton/i.test(text)) {
    dirs.add('Ocean Color & Inland Water Quality Retrieval');
  }

  if (/benchmark|dataset|product suite|survey|review|validation/i.test(text)) {
    if (/aerosol|pm2\.5|methane|water quality|ocean color/i.test(text)) dirs.add('Atmospheric & Water Quality Benchmarks');
    else if (/lst\b|temperature|soil moisture|hydrolog|albedo/i.test(text)) dirs.add('Thermal, Soil Moisture & Hydrology Benchmarks');
    else dirs.add('Biomass, Canopy & Vegetation Benchmarks');
  }

  if (dirs.size === 0) dirs.add('Physics-Informed & Hybrid RTM Inversion');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/physics[- ]guided|physics[- ]informed|radiative transfer|prosail|hybrid/i.test(text)) return 'Physics-guided / hybrid RTM ML';
  if (/gedi|lidar|icesat|canopy height|biomass/i.test(text)) return 'LiDAR–optical biophysical regression';
  if (/transformer|\bvit\b|attention|foundation/i.test(text)) return 'Transformer / ViT parameter retrieval';
  if (/lstm|recurrent|temporal|spatio[- ]?temporal/i.test(text)) return 'Spatio-temporal sequence retrieval';
  if (/mixture density|probabilistic|bayesian|gaussian process|uncertainty/i.test(text)) return 'Probabilistic / Gaussian process retrieval';
  if (/random forest|xgboost|lightgbm|gradient boost|tree/i.test(text)) return 'Ensemble tree biophysical modeling';
  if (/microwave|smap|smos|thermal|all[- ]weather/i.test(text)) return 'Multi-sensor physical downscaling';
  if (/plume|methane|aerosol|pm2\.5|tropomi/i.test(text)) return 'Atmospheric inversion network';
  if (/water quality|ocean color|chlorophyll/i.test(text)) return 'Bio-optical water retrieval';
  return 'Deep biophysical retrieval network';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['RSE'],
    queries: [
      'land surface temperature retrieval all-weather deep learning',
      'soil moisture retrieval downscaling SMAP deep learning',
      'canopy height aboveground biomass GEDI deep learning',
      'radiative transfer inversion PROSAIL LAI machine learning',
      'aerosol optical depth PM2.5 satellite retrieval machine learning',
      'methane plume greenhouse gas satellite retrieval',
      'water quality chlorophyll-a Sentinel retrieval machine learning',
      'evapotranspiration albedo GPP flux remote sensing machine learning',
    ],
    rows: 100,
    minCitesOlder: 20,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'land surface temperature retrieval deep learning',
      'soil moisture retrieval downscaling SMAP',
      'radiative transfer physics-guided retrieval LAI',
      'aerosol optical depth PM2.5 retrieval satellite',
      'biomass canopy height GEDI retrieval',
      'water quality ocean color retrieval atmospheric correction',
    ],
    rows: 100,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'canopy height biomass GEDI retrieval deep learning',
      'land surface temperature soil moisture downscaling',
      'LAI chlorophyll radiative transfer inversion',
      'PM2.5 aerosol water quality retrieval satellite',
    ],
    rows: 90,
    minCitesOlder: 14,
    sortRecent: true,
  },
  {
    ...byLabel['JAG'],
    queries: [
      'soil moisture land surface temperature downscaling',
      'aboveground biomass canopy height GEDI',
      'LAI chlorophyll retrieval water quality satellite',
    ],
    rows: 80,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...byLabel['GISci & RS'],
    queries: [
      'land surface temperature soil moisture retrieval',
      'biomass canopy height PM2.5 water quality retrieval',
    ],
    rows: 70,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...RS_SPECIALTY_JOURNALS.essd,
    queries: [
      'global land surface temperature soil moisture satellite dataset',
      'aboveground biomass canopy height PM2.5 global satellite dataset',
    ],
    rows: 80,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...RS_SPECIALTY_JOURNALS.natCommun,
    queries: [
      'satellite canopy height biomass carbon deep learning',
      'satellite methane emissions soil moisture land surface temperature',
    ],
    rows: 70,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...RS_SPECIALTY_JOURNALS.grl,
    queries: [
      'SMAP soil moisture deep learning retrieval',
      'satellite methane aerosol canopy height deep learning',
    ],
    rows: 70,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE GRSM'],
    queries: ['physics-guided retrieval radiative transfer soil moisture LST'],
    rows: 60,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'quantitative-remote-sensing-retrieval',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title, rsNative) => {
    if (!QRS_SIGNAL.test(title)) return false;
    return rsNative ? true : QRS_CONTEXT.test(title);
  },
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    '(ti:satellite OR ti:"remote sensing" OR ti:GEDI OR ti:SMAP) AND (ti:"canopy height" OR ti:"biomass" OR ti:"soil moisture" OR ti:"land surface temperature")',
    '(ti:satellite OR ti:"remote sensing" OR ti:TROPOMI) AND (ti:methane OR ti:"radiative transfer" OR ti:"PM2.5" OR ti:"water quality")',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'canopy height estimation satellite',
    'methane plume detection satellite',
    'physics-guided remote sensing retrieval',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 200,
});
