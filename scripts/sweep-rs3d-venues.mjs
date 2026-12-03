/**
 * Exhaustive 6-Source Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for 3D Remote Sensing, Photogrammetry & LiDAR Point Clouds (P5).
 *
 * Output: prisma/fixtures/rs3d-bibliography.json
 */
import path from 'node:path';
import {
  RS_BASE_JOURNALS,
  RS_SPECIALTY_JOURNALS,
  runDomainHarvest,
} from './lib/multi-source-harvester.mjs';

const BIB_PATH = path.resolve(process.cwd(), 'prisma/fixtures/rs3d-bibliography.json');

const LANDMARK_SEEDS = [
  { shortTitle: 'Sat-NeRF', query: 'Sat-NeRF: Learning Multi-View Satellite Photogrammetry With Transient Objects and Shadow Modeling Using RPC Cameras', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Satellite NeRF & Shadow-Aware Radiance'], method: 'Satellite neural radiance field' },
  { shortTitle: 'S-NeRF', query: 'Shadow Neural Radiance Fields for Multi-view Satellite Photogrammetry', year: 2021, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops (CVPRW)', directions: ['Satellite NeRF & Shadow-Aware Radiance'], method: 'Satellite neural radiance field' },
  { shortTitle: 'EO-NeRF', query: 'Earth Observation NeRF: 3D Reconstruction From Satellite Imagery With Shadow Modeling', year: 2023, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops (CVPRW)', directions: ['Satellite NeRF & Shadow-Aware Radiance'], method: 'Satellite neural radiance field' },
  { shortTitle: 'SatMVS', query: 'Rational Polynomial Camera Model Warping for Deep Learning Based Satellite Multi-View Stereo Matching', year: 2021, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['Satellite Multi-View Stereo (Sat-MVS)'], method: 'RPC multi-view stereo network' },
  { shortTitle: 'Sat-MVSF', query: 'Sat-MVSF: Multi-View Stereo Framework for Satellite Imagery', year: 2023, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['Satellite Multi-View Stereo (Sat-MVS)'], method: 'RPC multi-view stereo network' },
  { shortTitle: 'IM2HEIGHT', query: 'IM2HEIGHT: Height Estimation from Single Monocular Imagery via Fully Residual Convolutional-Deconvolutional Network', year: 2018, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Monocular Height & DSM Estimation'], method: 'Monocular height estimation network' },
  { shortTitle: 'IMG2DSM', query: 'IMG2DSM: Height Simulation From Single Imagery Using Conditional Generative Adversarial Net', year: 2018, venue: 'IEEE Geoscience and Remote Sensing Letters', directions: ['Monocular Height & DSM Estimation'], method: 'Monocular height estimation network' },
  { shortTitle: 'CityGaussian', query: 'CityGaussian: Real-time High-quality Large-Scale Scene Rendering with Gaussians', year: 2024, venue: 'European Conference on Computer Vision (ECCV)', arxivId: '2404.01133', directions: ['Aerial & City-Scale 3D Gaussian Splatting'], method: 'City-scale 3D Gaussian Splatting' },
  { shortTitle: 'VastGaussian', query: 'VastGaussian: Vast 3D Gaussians for Large Scene Reconstruction', year: 2024, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', arxivId: '2402.17427', directions: ['Aerial & City-Scale 3D Gaussian Splatting'], method: 'City-scale 3D Gaussian Splatting' },
  { shortTitle: 'Mega-NeRF', query: 'Mega-NeRF: Scalable Construction of Large-Scale NeRFs for Virtual Fly-Throughs', year: 2022, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Novel View Synthesis for Earth Observation'], method: 'Large-scale aerial NeRF' },
  { shortTitle: 'BungeeNeRF', query: 'BungeeNeRF: Progressive Neural Radiance Field for Extreme Multi-scale Scene Rendering', year: 2022, venue: 'European Conference on Computer Vision (ECCV)', directions: ['Novel View Synthesis for Earth Observation'], method: 'Multi-scale neural radiance field' },
  { shortTitle: 'DALES', query: 'DALES: A Large-scale Aerial LiDAR Data Set for Semantic Segmentation', year: 2020, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops (CVPRW)', directions: ['Airborne LiDAR Semantic Segmentation', 'Airborne & Urban LiDAR Benchmarks'], method: 'Airborne LiDAR benchmark' },
  { shortTitle: 'SensatUrban', query: 'Towards Semantic Segmentation of Urban-Scale 3D Point Clouds: A Dataset, Benchmarks and Challenges', year: 2021, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Large-Scale Urban Point Cloud Parsing', 'Airborne & Urban LiDAR Benchmarks'], method: 'Urban 3D point cloud benchmark' },
  { shortTitle: 'RandLA-Net', query: 'RandLA-Net: Efficient Semantic Segmentation of Large-Scale Point Clouds', year: 2020, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Large-Scale Urban Point Cloud Parsing'], method: 'Large-scale point cloud network' },
  { shortTitle: 'Toronto-3D', query: 'Toronto-3D: A Large-scale Mobile LiDAR Dataset for Semantic Segmentation of Urban Roadways', year: 2020, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition Workshops (CVPRW)', directions: ['Airborne & Urban LiDAR Benchmarks'], method: 'Mobile LiDAR benchmark' },
  { shortTitle: 'Hessigheim 3D', query: 'Hessigheim 3D (H3D) benchmark: A semantic segmentation benchmark for 3D point clouds and textured meshes acquired by UAVs', year: 2021, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['Airborne & Urban LiDAR Benchmarks', 'Digital Twin & City-Scale 3D Mesh'], method: 'UAV 3D mesh & LiDAR benchmark' },
  { shortTitle: 'STPLS3D', query: 'STPLS3D: A Large-Scale Synthetic and Real Aerial Photogrammetry 3D Point Cloud Dataset', year: 2022, venue: 'British Machine Vision Conference (BMVC)', arxivId: '2203.09065', directions: ['Airborne & Urban LiDAR Benchmarks', 'UAV Photogrammetry & SfM Mapping'], method: 'Aerial photogrammetry 3D benchmark' },
  { shortTitle: 'Building3D', query: 'Building3D: A Urban-Scale Dataset and Benchmarks for Learning Roof Structures from Point Clouds', year: 2023, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['3D Building & LoD Roof Reconstruction', '3D Building & Forest Benchmarks'], method: '3D roof wireframe reconstruction' },
  { shortTitle: 'PolyFit', query: 'PolyFit: Polygonal Surface Reconstruction from Point Clouds', year: 2017, venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)', directions: ['3D Building & LoD Roof Reconstruction'], method: 'Polygonal 3D building reconstruction' },
  { shortTitle: 'Point2Roof', query: 'Point2Roof: End-to-end 3D building roof modeling from airborne LiDAR point clouds', year: 2022, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['3D Building & LoD Roof Reconstruction'], method: 'End-to-end 3D roof reconstruction' },
  { shortTitle: 'City3D', query: 'City3D: Large-Scale Building Reconstruction from Airborne LiDAR Point Clouds', year: 2022, venue: 'Remote Sensing', doi: '10.3390/rs14092254', directions: ['3D Building & LoD Roof Reconstruction'], method: 'Polygonal 3D building reconstruction' },
  { shortTitle: 'US3D', query: 'Large Scale Semantic 3D Reconstruction: Outcome of the 2019 IEEE GRSS Data Fusion Contest', year: 2019, venue: 'IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing', directions: ['Satellite MVS & Height Benchmarks'], method: 'Multi-view satellite 3D benchmark' },
  { shortTitle: 'WHU-ALS', query: 'Semantic segmentation of airborne LiDAR point clouds via multi-scale graph convolution', year: 2020, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['Airborne LiDAR Semantic Segmentation'], method: 'Graph point cloud network' },
  { shortTitle: 'SCF-Net', query: 'SCF-Net: Learning Spatial Contextual Features for Large-Scale Point Cloud Segmentation', year: 2021, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)', directions: ['Large-Scale Urban Point Cloud Parsing'], method: 'Spatial context point network' },
  { shortTitle: 'LACV-Net', query: 'LACV-Net: Semantic Segmentation of Large-Scale Point Cloud Scene via Local Adaptive Feature Augmentation and Multi-Level Loss Refinement', year: 2024, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['Airborne LiDAR Semantic Segmentation', 'Large-Scale Urban Point Cloud Parsing'], method: 'Adaptive local point network' },
  { shortTitle: 'FOR-instance', query: 'FOR-instance: a UAV laser scanning benchmark dataset for semantic and instance segmentation of individual trees', year: 2023, venue: 'Remote Sensing of Environment', arxivId: '2309.01279', directions: ['Individual Tree & 3D Forest Modeling', '3D Building & Forest Benchmarks'], method: '3D forest tree benchmark' },
  { shortTitle: 'TreeIso', query: 'Treeiso: Automatic segmentation of individual trees from terrestrial laser scanning point clouds', year: 2022, venue: 'International Journal of Applied Earth Observation and Geoinformation', directions: ['Individual Tree & 3D Forest Modeling'], method: '3D individual tree segmentation' },
  { shortTitle: 'TomoSAR-DL', query: 'Deep Learning Meets SAR Tomography: Towards Urban 3D Reconstruction', year: 2022, venue: 'IEEE Transactions on Geoscience and Remote Sensing', directions: ['SAR Tomography & Radargrammetry'], method: 'Deep SAR tomography' },
  { shortTitle: 'D-FCN', query: 'Directionally Constrained Fully Convolutional Neural Network for Airborne LiDAR Point Cloud Classification', year: 2020, venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', directions: ['Airborne LiDAR Semantic Segmentation'], method: 'Directional point convolution' },
  { shortTitle: 'PointNet++', query: 'PointNet++: Deep Hierarchical Feature Learning on Point Sets in a Metric Space', year: 2017, venue: 'Advances in Neural Information Processing Systems (NeurIPS)', directions: ['Airborne LiDAR Semantic Segmentation'], method: 'Hierarchical point cloud network' },
];

const RS3D_CONTEXT =
  /remote sensing|satellite|aerial|airborne|photogrammetr|uav\b|drone|geospatial|earth observation|urban[- ]scale|city[- ]scale|digital surface model|\bdsm\b|\bdem\b|lidar|laser scanning|als\b|mls\b|tls\b|uls\b|rpc\b|tomosar|sar tomography|radargrammetry|building.*3d|3d building|roof.*3d|tree crown|individual tree|forest.*lidar|powerline|power line/i;

const RS3D_SIGNAL =
  /3d reconstruction|multi[- ]view stereo|\bmvs\b|height estimation|elevation estimation|digital surface model|\bdsm\b|\bdem\b|nerf\b|neural radiance|gaussian splatting|3dgs\b|novel view synthesis|point cloud|lidar|laser scanning|photogrammetr|bundle adjustment|structure from motion|\bsfm\b|3d building|roof reconstruction|roof modeling|lod[23]\b|city modeling|3d mesh|textured mesh|tomosar|sar tomography|radargrammetry|individual tree.*(lidar|point cloud|3d)|ground filtering/i;

const EXCLUDE_TITLE =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|ultrasound|surgical|dental|human pose|avatar|talking head|face |portrait|garment|cloth|hand |body |indoor(?!.*outdoor)|autonomous driving(?!.*lidar.*urban|.*mobile lidar)|robotics manipulation|speech|audio|change detection(?!.*3d|.*elevation|.*height|.*point cloud)|hyperspectral unmixing|pansharpening|cloud removal|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{2,15})\)/.exec(title);
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'UAV', 'CNN', 'GIS', 'RS', 'DSM', 'DEM', 'ALS', 'MLS', 'TLS', 'RPC', 'MVS', '3D'].includes(paren[1])) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|remote|sensing|aerial|airborne|point|clouds?|images?|imagery)$/i.test(w),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/gaussian splatting|3dgs\b|citygaussian|vastgaussian/i.test(text)) {
    dirs.add('Aerial & City-Scale 3D Gaussian Splatting');
  }
  if (/sat[- ]?nerf|eo[- ]?nerf|s[- ]?nerf|shadow.*nerf|satellite.*nerf|satellite.*radiance/i.test(text)) {
    dirs.add('Satellite NeRF & Shadow-Aware Radiance');
  } else if (/nerf\b|neural radiance|novel view synthesis/i.test(text)) {
    dirs.add('Novel View Synthesis for Earth Observation');
  }
  if (/neural surface|signed distance|sdf\b|implicit surface|mesh reconstruction/i.test(text)) {
    dirs.add('Neural Surface & Mesh Reconstruction');
  }

  if (/tomosar|sar tomography|radargrammetry|stereo sar/i.test(text)) {
    dirs.add('SAR Tomography & Radargrammetry');
  }
  if (/multi[- ]view stereo|\bmvs\b|rpc\b|stereo matching|epipolar/i.test(text)) {
    dirs.add('Satellite Multi-View Stereo (Sat-MVS)');
  }
  if (/height estimation|monocular.*height|elevation estimation|\bdsm\b|\bdem\b|im2height|img2dsm|canopy height(?!.*gedi)/i.test(text)) {
    dirs.add('Monocular Height & DSM Estimation');
  }
  if (/bundle adjustment|triangulation|orientation|camera calibration|photogrammetric.*block/i.test(text)) {
    dirs.add('Optical Photogrammetry & Bundle Adjustment');
  }

  if (/3d building|building reconstruction|roof reconstruction|roof modeling|lod[23]\b|wireframe.*roof|polybuilding|polyfit|city3d|building3d/i.test(text)) {
    dirs.add('3D Building & LoD Roof Reconstruction');
  }
  if (/individual tree|tree crown|tree segmentation|forest.*lidar|forest.*point cloud|for-instance|treeiso|forestry.*laser/i.test(text)) {
    dirs.add('Individual Tree & 3D Forest Modeling');
  }
  if (/powerline|power line|transmission line|pylon|utility|roadway.*3d|railway.*lidar|bridge.*point cloud/i.test(text)) {
    dirs.add('Powerline & Infrastructure 3D Extraction');
  }
  if (/digital twin|city[- ]scale.*mesh|textured mesh|3d urban mesh|urban mesh/i.test(text)) {
    dirs.add('Digital Twin & City-Scale 3D Mesh');
  }

  if (/point cloud.*registration|registration.*point cloud|lidar.*registration|icp\b|cross[- ]source.*point/i.test(text)) {
    dirs.add('Point Cloud Registration & Alignment');
  }
  if (/(optical|image|imagery|rgb|hyperspectral).*(lidar|point cloud)|lidar.*(optical|image|imagery|fusion)/i.test(text)) {
    dirs.add('Optical–LiDAR Fusion & Cross-Modal Parsing');
  }
  if (/\bsfm\b|structure from motion|uav photogrammetr|drone photogrammetr|oblique photogrammetr/i.test(text)) {
    dirs.add('UAV Photogrammetry & SfM Mapping');
  }

  if (/ground filtering|ground extraction|bare[- ]earth|dtm generation|cloth simulation/i.test(text)) {
    dirs.add('Point Cloud Filtering & Ground Extraction');
  }
  if (/weakly[- ]supervised|self[- ]supervised|semi[- ]supervised|few[- ]shot|domain adaptation|active learning/i.test(text) && /lidar|point cloud/i.test(text)) {
    dirs.add('Weakly- & Self-Supervised LiDAR Learning');
  }
  if (/urban[- ]scale|large[- ]scale.*point cloud|sensaturban|toronto-3d|mobile lidar|mls\b/i.test(text)) {
    dirs.add('Large-Scale Urban Point Cloud Parsing');
  }
  if (/airborne lidar|als\b|uav lidar|point cloud.*(segmentation|classification)|laser scanning.*(segmentation|classification)/i.test(text)) {
    dirs.add('Airborne LiDAR Semantic Segmentation');
  }

  if (/benchmark|dataset|survey|review/i.test(text)) {
    if (/building|roof|tree|forest/i.test(text)) dirs.add('3D Building & Forest Benchmarks');
    else if (/stereo|\bmvs\b|height|dsm\b|us3d/i.test(text)) dirs.add('Satellite MVS & Height Benchmarks');
    else dirs.add('Airborne & Urban LiDAR Benchmarks');
  }

  if (dirs.size === 0) dirs.add('Airborne LiDAR Semantic Segmentation');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/gaussian splatting|3dgs\b/i.test(text)) return '3D Gaussian Splatting';
  if (/nerf\b|neural radiance/i.test(text)) return 'Neural Radiance Field (NeRF)';
  if (/tomosar|sar tomography/i.test(text)) return 'Deep SAR tomography';
  if (/multi[- ]view stereo|\bmvs\b|rpc\b/i.test(text)) return 'Deep multi-view stereo';
  if (/height estimation|dsm\b|dem\b/i.test(text)) return 'Monocular height estimation';
  if (/roof|3d building|wireframe|polygonal|lod/i.test(text)) return '3D polygonal building reconstruction';
  if (/mamba|state[- ]space/i.test(text)) return 'Point state-space model';
  if (/transformer|attention/i.test(text)) return 'Point / 3D Transformer';
  if (/graph|gcn\b|gnn\b/i.test(text)) return 'Point cloud graph network';
  if (/registration|matching|alignment/i.test(text)) return '3D geometric registration';
  if (/fusion|multimodal|cross[- ]modal/i.test(text)) return '2D–3D multimodal fusion';
  if (/individual tree|forest/i.test(text)) return '3D forest & tree delineation';
  return '3D point cloud & photogrammetry network';
}

const byLabel = Object.fromEntries(RS_BASE_JOURNALS.map((j) => [j.label, j]));

const crossrefJournalPlans = [
  {
    ...byLabel['ISPRS JPRS'],
    queries: [
      'airborne LiDAR point cloud semantic segmentation',
      '3D building reconstruction roof point cloud',
      'satellite multi-view stereo DSM height estimation',
      'NeRF 3D Gaussian Splatting photogrammetry',
      'individual tree segmentation LiDAR forest',
      'point cloud registration photogrammetry UAV SfM',
      'urban 3D mesh semantic segmentation',
    ],
    rows: 100,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE TGRS'],
    queries: [
      'airborne LiDAR point cloud segmentation classification',
      'satellite multi-view stereo height estimation DSM',
      '3D building reconstruction remote sensing',
      'SAR tomography TomoSAR 3D reconstruction',
      'optical LiDAR fusion 3D remote sensing',
      'NeRF Gaussian splatting remote sensing satellite',
      'point cloud registration airborne UAV',
    ],
    rows: 100,
    minCitesOlder: 12,
    sortRecent: true,
  },
  {
    ...byLabel['RSE'],
    queries: [
      'airborne LiDAR individual tree segmentation forest 3D',
      'photogrammetry DSM 3D structure LiDAR',
      'TLS ULS ALS point cloud forest',
    ],
    rows: 80,
    minCitesOlder: 15,
    sortRecent: true,
  },
  {
    ...byLabel['JAG'],
    queries: [
      'airborne LiDAR point cloud segmentation',
      '3D building reconstruction photogrammetry UAV',
      'monocular height estimation DSM remote sensing',
    ],
    rows: 80,
    minCitesOlder: 10,
    sortRecent: true,
  },
  {
    ...byLabel['GISci & RS'],
    queries: ['airborne LiDAR point cloud 3D', '3D building height estimation photogrammetry'],
    rows: 60,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['GSIS'],
    queries: ['LiDAR point cloud 3D photogrammetry', '3D building reconstruction satellite stereo'],
    rows: 60,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['IEEE GRSM'],
    queries: ['LiDAR point cloud 3D photogrammetry', 'SAR tomography 3D reconstruction'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['TPAMI'],
    queries: ['urban point cloud semantic segmentation', 'large-scale 3D reconstruction aerial', 'multi-view stereo satellite'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...byLabel['IJCV'],
    queries: ['aerial photogrammetry 3D reconstruction', 'large-scale NeRF 3D Gaussian urban', 'point cloud building reconstruction'],
    rows: 60,
    minCitesOlder: 0,
  },
  {
    ...RS_SPECIALTY_JOURNALS.tvcg,
    queries: ['urban 3D Gaussian Splatting aerial', 'city-scale NeRF photogrammetry 3D building', 'airborne LiDAR point cloud reconstruction'],
    rows: 70,
    minCitesOlder: 8,
    sortRecent: true,
  },
  {
    ...byLabel['InfoFusion'],
    queries: ['LiDAR optical point cloud fusion remote sensing', '3D point cloud multimodal aerial'],
    rows: 60,
    minCitesOlder: 10,
  },
  {
    ...byLabel['TCSVT'],
    queries: ['large-scale point cloud segmentation LiDAR', 'aerial 3D reconstruction NeRF Gaussian'],
    rows: 60,
    minCitesOlder: 10,
  },
  {
    ...byLabel['AAAI'],
    queries: ['satellite NeRF 3D reconstruction', 'airborne LiDAR point cloud segmentation', 'city-scale Gaussian splatting'],
    rows: 60,
    minCitesOlder: 0,
  },
];

await runDomainHarvest({
  domainSlug: 'remote-sensing-3d-photogrammetry-lidar',
  bibPath: BIB_PATH,
  preserveExisting: true,
  landmarks: LANDMARK_SEEDS,
  matchesTitle: (title, rsNative) => {
    if (!RS3D_SIGNAL.test(title)) return false;
    return rsNative ? true : RS3D_CONTEXT.test(title);
  },
  excludeTitle: EXCLUDE_TITLE,
  classifyDirections,
  classifyMethod,
  makeShortTitle,
  arxivTermGroups: [
    'ti:"Sat-NeRF" OR ti:"satellite" AND (ti:"NeRF" OR ti:"Gaussian Splatting" OR ti:"Multi-View Stereo")',
    '(ti:"airborne LiDAR" OR ti:"urban-scale" OR ti:"city-scale") AND (ti:"point cloud" OR ti:"Gaussian" OR ti:"3D")',
    '(ti:"remote sensing" OR ti:satellite OR ti:aerial) AND (ti:"height estimation" OR ti:"3D building" OR ti:"photogrammetry")',
  ],
  crossrefJournalPlans,
  crossrefConfQueries: [
    'satellite multi-view stereo photogrammetry',
    'airborne LiDAR point cloud semantic segmentation',
    'city-scale 3D Gaussian splatting aerial',
    '3D building roof reconstruction point cloud',
  ],
  enrichViaOpenAlex: true,
  enrichTitleLimit: 240,
});
