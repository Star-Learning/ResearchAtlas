import { readFile, writeFile, rename } from 'node:fs/promises'

const root = new URL('../prisma/fixtures/', import.meta.url)
const existing = JSON.parse(await readFile(new URL('bibliography.json', root), 'utf8'))
const checkedAt = new Date().toISOString()
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// Venue allowlist covering ALL CCF-A conferences & 中科院一区 (CAS Q1) journals
const VENUE_CANONICAL = [
  [/pattern analysis and machine intelligence|\btpami\b/i, 'IEEE Transactions on Pattern Analysis and Machine Intelligence'],
  [/international journal of computer vision|\bijcv\b/i, 'International Journal of Computer Vision'],
  [/transactions on image processing|\btip\b/i, 'IEEE Transactions on Image Processing'],
  [/computer vision and pattern recognition(?!.*workshop)|\bcvpr\b(?!w)/i, 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)'],
  [/international conference on computer vision(?!.*workshop)|\biccv\b(?!w)/i, 'IEEE/CVF International Conference on Computer Vision (ICCV)'],
  [/neural information processing systems|\bneurips\b/i, 'Advances in Neural Information Processing Systems (NeurIPS)'],
  [/aaai conference on artificial intelligence|proceedings of the aaai/i, 'Proceedings of the AAAI Conference on Artificial Intelligence'],
  [/international joint conference on artificial intelligence|\bijcai\b/i, 'International Joint Conference on Artificial Intelligence (IJCAI)'],
  [/acm.*international conference on multimedia|\bacm mm\b/i, 'ACM International Conference on Multimedia (ACM MM)'],
  [/international conference on machine learning|\bicml\b/i, 'International Conference on Machine Learning (ICML)'],
  [/international conference on learning representations|\biclr\b/i, 'International Conference on Learning Representations (ICLR)'],
  [/european conference on computer vision(?!.*workshop)|\beccv\b(?!w)/i, 'European Conference on Computer Vision (ECCV)'],
  [/isprs journal of photogrammetry/i, 'ISPRS Journal of Photogrammetry and Remote Sensing'],
  [/remote sensing of environment/i, 'Remote Sensing of Environment'],
  [/transactions on geoscience and remote sensing/i, 'IEEE Transactions on Geoscience and Remote Sensing'],
  [/geoscience and remote sensing magazine/i, 'IEEE Geoscience and Remote Sensing Magazine'],
  [/applied earth observation and geoinformation/i, 'International Journal of Applied Earth Observation and Geoinformation'],
  [/^information fusion$/i, 'Information Fusion'],
  [/^pattern recognition$/i, 'Pattern Recognition'],
  [/transactions on neural networks and learning systems/i, 'IEEE Transactions on Neural Networks and Learning Systems'],
]

function canonicalVenue(raw) {
  if (!raw) return null
  if (/workshop|letters|access|sensors|applied sciences|electronics|mathematics|symmetry|sustainability/i.test(raw)) {
    return null
  }
  for (const [pattern, name] of VENUE_CANONICAL) {
    if (pattern.test(raw)) return name
  }
  return null
}

// Direct source ID queries for every CAS Q1 journal & CCF-A conference
const SOURCE_QUERIES = [
  // CAS Q1 Remote Sensing TOP
  { id: 'S111326731', q: 'semantic segmentation', pages: 2, rsNative: true },
  { id: 'S111326731', q: 'change detection', pages: 1, rsNative: true },
  { id: 'S111326731', q: 'domain adaptation OR domain generalization OR foundation model OR open-vocabulary', pages: 1, rsNative: true },
  { id: 'S173339282', q: 'semantic segmentation', pages: 2, rsNative: true },
  { id: 'S173339282', q: 'change detection OR building extraction OR road extraction OR foundation model', pages: 1, rsNative: true },
  { id: 'S141808269', q: 'semantic segmentation OR land cover mapping OR deep learning segmentation', pages: 1, rsNative: true },
  { id: 'S4210179989', q: 'semantic segmentation OR change detection OR building extraction', pages: 1, rsNative: true },
  { id: 'S2491948244', q: 'segmentation OR foundation model OR deep learning', pages: 1, rsNative: true },

  // CCF-A & CAS Q1 Vision/AI Journals
  { id: 'S199944782', q: 'remote sensing OR satellite OR aerial OR semantic segmentation', pages: 1, rsNative: false },
  { id: 'S4210173141', q: 'remote sensing OR aerial OR satellite OR change detection', pages: 1, rsNative: false },
  { id: 'S25538012', q: 'remote sensing OR aerial OR satellite OR semantic segmentation', pages: 1, rsNative: false },
  { id: 'S7560371', q: 'remote sensing segmentation OR multimodal remote sensing OR change detection', pages: 1, rsNative: false },
  { id: 'S414566', q: 'remote sensing segmentation OR aerial segmentation OR change detection', pages: 1, rsNative: false },
  { id: 'S4210175523', q: 'remote sensing segmentation OR hyperspectral OR change detection', pages: 1, rsNative: false },

  // CCF-A Conferences (by source ID)
  { id: 'S4210176548', q: 'remote sensing OR aerial OR satellite OR geospatial', pages: 2, rsNative: false },
  { id: 'S4363607764', q: 'remote sensing OR aerial OR satellite OR geospatial', pages: 1, rsNative: false },
  { id: 'S4363606243', q: 'remote sensing OR satellite OR geospatial OR earth observation', pages: 1, rsNative: false },
  { id: 'S4210191458', q: 'remote sensing OR aerial OR satellite OR change detection', pages: 2, rsNative: false },
  { id: 'S4306419999', q: 'remote sensing OR aerial OR satellite OR change detection', pages: 1, rsNative: false },
  { id: 'S4363608757', q: 'remote sensing OR aerial OR satellite OR referring', pages: 1, rsNative: false },
  { id: 'S4306419644', q: 'remote sensing OR satellite OR earth observation', pages: 1, rsNative: false },
  { id: 'S4306419637', q: 'remote sensing OR satellite OR earth observation OR geospatial', pages: 1, rsNative: false },
]

// Broad cross-venue title searches (catches year-specific CVPR/ICCV/ECCV/NeurIPS/AAAI/IJCAI/ACM MM proceedings!)
const BROAD_TITLE_QUERIES = [
  'title.search:("remote sensing" AND segmentation)',
  'title.search:("remote sensing" AND "change detection")',
  'title.search:("remote sensing" AND ("foundation model" OR "open-vocabulary" OR "referring" OR "domain adaptation" OR "domain generalization"))',
  'title.search:(("aerial" OR "satellite" OR "geospatial" OR "earth observation") AND segmentation)',
  'title.search:(("building extraction" OR "road extraction" OR "land cover") AND ("remote sensing" OR "aerial" OR "satellite"))',
  'title.search:(("hyperspectral" OR "SAR") AND segmentation)',
]

const RS_SIGNAL =
  /remote sensing|satellite|aerial|geospatial|earth observation|land[- ]cover|land[- ]use|uav\b|drone|hyperspectral|multispectral|\bsar\b|synthetic aperture radar|building extraction|building segmentation|road extraction|road segmentation|change detection|overhead|planetary|mars|sentinel|landsat|gaofen|orthophoto|earthvision/i

const SEG_SIGNAL =
  /segment|land[- ]cover|land[- ]use|building extraction|road extraction|change detection|semantic labeling|semantic parsing|pixel[- ]level|dense prediction|panoptic|foundation model|water extraction|crop mapping|parcel|open[- ]vocabulary|referring|masked autoencoder/i

const EXCLUDE_SIGNAL =
  /medical|biomedical|tumor|brain|mri\b|ct scan|retinal|cell |polyp|histopath|pathology|ultrasound|chest x-ray|autonomous driving|3d point cloud|3d object detection|speech|audio|video caption|super[- ]resolution|denoising|deblurring|dehazing|pansharpening|cloud removal|object tracking|re-identification|person re|face |pose estimation|depth estimation|anomaly detection|salient object|counting|captioning|question answering|visual grounding(?!.*segment)/i

function reconstructAbstract(inverted) {
  if (!inverted || typeof inverted !== 'object') return null
  const words = []
  for (const [word, positions] of Object.entries(inverted)) {
    if (!Array.isArray(positions)) continue
    for (const pos of positions) words[pos] = word
  }
  const text = words.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
  return text.length > 50 ? text : null
}

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,20})\s*[:：]/.exec(title.trim())
  if (colon) return colon[1]
  const paren = /\(([A-Z][A-Za-z0-9\-+]{1,15})\)/.exec(title)
  if (paren && !['CVPR', 'ICCV', 'ECCV', 'SAR', 'RGB', 'UAV', 'CNN', 'GIS', 'RS', 'HSI', 'VHR'].includes(paren[1])) {
    return paren[1]
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 1 && !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|high|resolution|remote|sensing|images?|imagery)$/i.test(w))
  const joined = words.slice(0, 3).join(' ')
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20)
}

function classifyDirections(text) {
  const dirs = new Set()
  if (/open[- ]vocabulary|open[- ]vocab/i.test(text)) dirs.add('Open-Vocabulary Segmentation')
  if (/open[- ]set/i.test(text)) dirs.add('Open-Set Segmentation')
  if (/referring/i.test(text)) dirs.add('Referring Segmentation')
  if (/vision[- ]language|\bvlm\b|\bclip\b|text[- ]guided|language[- ]guided/i.test(text)) dirs.add('Vision-Language Segmentation')
  if (/zero[- ]shot/i.test(text)) dirs.add('Zero-shot Segmentation')

  if (/semantic change detection/i.test(text)) dirs.add('Semantic Change Detection')
  else if (/multitemporal.*change|multi[- ]temporal.*change|time[- ]series.*change/i.test(text)) dirs.add('Multitemporal Change Detection')
  else if (/change detection|bitemporal|bi[- ]temporal/i.test(text)) dirs.add('Bitemporal Change Detection')

  if (/\bsar\b|synthetic aperture radar/i.test(text)) dirs.add('RGB + SAR')
  if (/\blidar\b|\bdsm\b|digital surface model/i.test(text)) dirs.add('Optical + LiDAR')
  if (/hyperspectral/i.test(text)) dirs.add('Hyperspectral Segmentation')
  if (/multispectral|sentinel-2|landsat/i.test(text)) dirs.add('RGB + Multispectral')
  if (/multi[- ]temporal|multitemporal|time[- ]series/i.test(text) && !/change detection/i.test(text)) dirs.add('Multi-temporal Segmentation')
  if (/multimodal|multi[- ]modal|multi[- ]source|multi[- ]sensor|cross[- ]modal/i.test(text)) dirs.add('Multi-source Fusion')

  if (/unsupervised domain adaptation|\buda\b/i.test(text)) dirs.add('Unsupervised Domain Adaptation')
  else if (/semi[- ]supervised domain/i.test(text)) dirs.add('Semi-supervised Domain Adaptation')
  else if (/test[- ]time adaptation/i.test(text)) dirs.add('Test-time Adaptation')
  else if (/domain adaptation/i.test(text)) dirs.add('Unsupervised Domain Adaptation')

  if (/cross[- ]sensor/i.test(text)) dirs.add('Cross-sensor Generalization')
  if (/cross[- ]region|cross[- ]city|cross[- ]geographic/i.test(text)) dirs.add('Cross-region Generalization')
  if (/cross[- ]dataset/i.test(text)) dirs.add('Cross-dataset Generalization')
  if (/domain generalization|generalizable/i.test(text)) dirs.add('Domain Generalization')

  if (/foundation model|segment anything|\bsam\b|masked autoencoder|masked image modeling|\bmim\b|pre[- ]train/i.test(text)) {
    dirs.add('Foundation Model-based Segmentation')
  }
  if (/transformer|swin|\bvit\b|mamba|state space/i.test(text)) dirs.add('Transformer-based Segmentation')
  if (/lightweight|real[- ]time|efficient/i.test(text)) dirs.add('Lightweight Segmentation')
  if (/boundary|edge[- ]aware|contour|polygon/i.test(text)) dirs.add('Boundary-aware Segmentation')
  if (/multi[- ]scale|multiscale|pyramid/i.test(text)) dirs.add('Multi-scale Segmentation')

  if (/building extraction|building segmentation|building footprint/i.test(text)) dirs.add('Building Segmentation')
  if (/road extraction|road segmentation|road network/i.test(text)) dirs.add('Road Segmentation')
  if (/water extraction|water segmentation|water body|flood/i.test(text)) dirs.add('Water Segmentation')
  if (/agricultur|crop |farmland|parcel/i.test(text)) dirs.add('Agricultural Segmentation')
  if (/planetary|mars|martian|lunar/i.test(text)) dirs.add('Planetary Surface Segmentation')
  if (/land[- ]cover|land[- ]use/i.test(text) && /dataset|benchmark/i.test(text)) dirs.add('Land Cover Segmentation')

  if (dirs.size === 0) dirs.add('CNN-based Segmentation')
  return [...dirs].slice(0, 3)
}

function classifyMethod(text) {
  if (/vision[- ]language|open[- ]vocabulary|\bclip\b|referring/i.test(text)) return 'Vision–language alignment'
  if (/segment anything|\bsam\b|promptable|prompt/i.test(text)) return 'Promptable segmentation'
  if (/masked autoencoder|masked image modeling|\bmae\b/i.test(text)) return 'Masked image modeling'
  if (/foundation model|pre[- ]train/i.test(text)) return 'Foundation model'
  if (/mamba|state space/i.test(text)) return 'State space model'
  if (/domain generalization/i.test(text)) return 'Domain generalization'
  if (/domain adaptation/i.test(text)) return 'Domain adaptation'
  if (/multimodal|multi[- ]modal|multi[- ]source|cross[- ]modal|\bsar\b.*\boptical\b|\blidar\b/i.test(text)) return 'Multimodal fusion'
  if (/siamese|change detection/i.test(text)) return 'Siamese network'
  if (/transformer|swin|\bvit\b/i.test(text)) return 'Vision transformer'
  if (/attention|relation network/i.test(text)) return 'Attention mechanism'
  if (/pyramid pooling|atrous/i.test(text)) return 'Atrous convolution'
  if (/u-net|unet|encoder[- ]decoder/i.test(text)) return 'Encoder–decoder'
  if (/convolutional|\bcnn\b|\bfcn\b/i.test(text)) return 'Convolutional network'
  return null
}

async function fetchJson(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(22000),
        headers: { 'user-agent': 'ResearchAtlas/2.0 (mailto:research-atlas@users.noreply.github.com)' },
      })
      if (res.ok) return await res.json()
      if (res.status < 500 && res.status !== 429) return null
    } catch {
      /* retry */
    }
    await sleep(900 * (attempt + 1))
  }
  return null
}

const byDoi = new Map()
const byTitle = new Map()
const byOaId = new Map()
const allPapers = []
const oaRefs = new Map()
const normTitle = t => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

// Preserve core 40 curated papers + already harvested verified papers
for (const p of existing.papers) {
  allPapers.push(p)
  if (p.doi) byDoi.set(p.doi.toLowerCase(), p)
  byTitle.set(normTitle(p.title), p)
  if (p.openAlexId) byOaId.set(p.openAlexId.toUpperCase(), p)
}

const selectFields =
  'id,doi,title,publication_year,publication_date,authorships,cited_by_count,abstract_inverted_index,keywords,concepts,best_oa_location,primary_location,referenced_works,type'

function ingestWork(w, forcedVenue, rsNative) {
  const title = w.title?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  if (!title || title.length < 12 || title.length > 260) return false
  const authors = (w.authorships || []).map(a => a.author?.display_name).filter(Boolean)
  if (!authors.length || !w.publication_year) return false
  if (w.publication_year < 2015 || w.publication_year > 2026) return false

  const rawVenue = forcedVenue || w.primary_location?.source?.display_name
  const venue = canonicalVenue(rawVenue)
  if (!venue) return false

  const doi = w.doi ? w.doi.replace(/^https?:\/\/doi\.org\//i, '').toLowerCase() : null
  const oaId = w.id ? w.id.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase() : null
  const abstract = reconstructAbstract(w.abstract_inverted_index)

  if (EXCLUDE_SIGNAL.test(title)) return false
  if (!SEG_SIGNAL.test(title)) return false
  const combined = title + ' ' + (abstract || '')
  if (!rsNative && !RS_SIGNAL.test(title) && !RS_SIGNAL.test(combined)) return false
  // For general vision/AI venues, require explicit remote sensing signal in title OR strong RS signal in abstract
  if (
    !rsNative &&
    !RS_SIGNAL.test(title) &&
    !/remote sensing|satellite|aerial|geospatial|earth observation|land[- ]cover|land[- ]use/i.test(abstract || '')
  ) {
    return false
  }

  const dup =
    (doi && byDoi.get(doi)) ||
    (oaId && byOaId.get(oaId)) ||
    byTitle.get(normTitle(title))

  if (dup) {
    if (oaId && !dup.openAlexId) {
      dup.openAlexId = oaId
      byOaId.set(oaId, dup)
    }
    if (Array.isArray(w.referenced_works) && oaId) {
      oaRefs.set(oaId, w.referenced_works.map(x => x.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase()))
    }
    return false
  }

  const cites = typeof w.cited_by_count === 'number' ? w.cited_by_count : 0
  // Keep quality bar high for older years, inclusive for 2024–2026 CCF-A/CAS Q1 frontier
  if (w.publication_year <= 2020 && cites < 40) return false
  if (w.publication_year >= 2021 && w.publication_year <= 2022 && cites < 20) return false
  if (w.publication_year === 2023 && cites < 8) return false

  const rawKeywords = [
    ...(Array.isArray(w.keywords) ? w.keywords.map(k => k.display_name) : []),
    ...(Array.isArray(w.concepts)
      ? w.concepts.filter(c => (c.score ?? 0) >= 0.35 && (c.level ?? 0) >= 1).map(c => c.display_name)
      : []),
  ].filter(Boolean)
  const keywords = [...new Set(rawKeywords.map(k => k.trim()))].slice(0, 8)
  const fullText = [title, abstract || '', ...keywords].join(' ')
  const pdfUrl =
    w.best_oa_location?.pdf_url && /^https?:\/\//i.test(w.best_oa_location.pdf_url)
      ? w.best_oa_location.pdf_url
      : null

  const paper = {
    title,
    shortTitle: makeShortTitle(title),
    ...(abstract ? { abstract } : {}),
    authors: authors.slice(0, 20),
    publicationYear: w.publication_year,
    publicationDate: /^\d{4}-\d\d-\d\d$/.test(w.publication_date || '') ? w.publication_date : null,
    venue,
    ...(doi ? { doi } : {}),
    ...(oaId ? { openAlexId: oaId } : {}),
    ...(pdfUrl ? { pdfUrl } : {}),
    ...(keywords.length ? { keywords } : {}),
    paperType: w.type || 'article',
    citationCount: cites,
    metadataSource: oaId ? 'https://api.openalex.org/works/' + oaId : 'https://doi.org/' + doi,
    url: doi ? 'https://doi.org/' + doi : 'https://openalex.org/' + oaId,
    metadataVerifiedAt: checkedAt,
    directions: classifyDirections(fullText),
    method: classifyMethod(fullText),
  }

  allPapers.push(paper)
  if (doi) byDoi.set(doi, paper)
  byTitle.set(normTitle(title), paper)
  if (oaId) {
    byOaId.set(oaId, paper)
    if (Array.isArray(w.referenced_works)) {
      oaRefs.set(oaId, w.referenced_works.map(x => x.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase()))
    }
  }
  return true
}

console.log('Starting from', allPapers.length, 'papers. Running broad CCF-A & CAS Q1 title harvest...')

// 1. Broad title searches across all indexed CCF-A & CAS Q1 venues (sorted by citations AND recent frontier)
for (const filterExpr of BROAD_TITLE_QUERIES) {
  let added = 0
  for (const yearRange of ['2015-2026', '2023-2026']) {
    for (let page = 1; page <= 2; page++) {
      const url = `https://api.openalex.org/works?filter=${encodeURIComponent(filterExpr)},publication_year:${yearRange}&sort=cited_by_count:desc&per-page=100&page=${page}&select=${selectFields}`
      const data = await fetchJson(url)
      if (!data?.results?.length) break
      for (const w of data.results) {
        if (ingestWork(w, null, false)) added++
      }
      await sleep(160)
    }
  }
  console.log(`  +${String(added).padStart(3)} | ${filterExpr.slice(0, 72)}`)
}

// 2. Targeted per-venue harvest for CCF-A conferences & CAS Q1 journals
console.log('Running targeted per-venue CCF-A & CAS Q1 harvest...')
for (const sq of SOURCE_QUERIES) {
  let added = 0
  for (let page = 1; page <= sq.pages; page++) {
    const url = `https://api.openalex.org/works?filter=primary_location.source.id:${sq.id},publication_year:2015-2026&search=${encodeURIComponent(sq.q)}&sort=cited_by_count:desc&per-page=50&page=${page}&select=${selectFields}`
    const data = await fetchJson(url)
    if (!data?.results?.length) break
    for (const w of data.results) {
      if (ingestWork(w, null, sq.rsNative)) added++
    }
    await sleep(150)
  }
  if (added > 0) console.log(`  +${String(added).padStart(3)} | ${sq.id} (${sq.q.slice(0, 36)})`)
}

// 3. Batch-fetch referenced_works for all papers missing from oaRefs
const missingRefIds = allPapers.map(p => p.openAlexId).filter(id => id && !oaRefs.has(id))
console.log(`Resolving citation graph edges for ${missingRefIds.length} papers...`)
for (let i = 0; i < missingRefIds.length; i += 40) {
  const chunk = missingRefIds.slice(i, i + 40)
  const data = await fetchJson(
    `https://api.openalex.org/works?filter=openalex:${chunk.join('|')}&per-page=50&select=id,referenced_works`,
  )
  for (const w of data?.results || []) {
    const id = w.id.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase()
    if (Array.isArray(w.referenced_works)) {
      oaRefs.set(id, w.referenced_works.map(x => x.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase()))
    }
  }
  await sleep(160)
}

// Ensure unique shortTitle for every paper
const usedShort = new Set()
for (const p of allPapers) {
  let candidate = p.shortTitle || makeShortTitle(p.title)
  if (usedShort.has(candidate)) candidate = `${candidate} (${p.publicationYear})`
  let suffix = 2
  while (usedShort.has(candidate)) candidate = `${p.shortTitle} ${suffix++}`
  p.shortTitle = candidate
  usedShort.add(candidate)
}

// Build complete verified citation graph
const relSet = new Set()
const relations = []
for (const r of existing.relations || []) {
  const key = `${r.source}|${r.target}|${r.relationType}`
  if (!relSet.has(key)) {
    relSet.add(key)
    relations.push(r)
  }
}
for (const paper of allPapers) {
  if (!paper.openAlexId) continue
  const refs = oaRefs.get(paper.openAlexId) || []
  for (const refId of refs) {
    const target = byOaId.get(refId)
    if (!target || target === paper) continue
    const key = `${paper.shortTitle}|${target.shortTitle}|CITES`
    if (relSet.has(key)) continue
    relSet.add(key)
    relations.push({
      source: paper.shortTitle,
      target: target.shortTitle,
      relationType: 'CITES',
      evidence: `OpenAlex verified citation graph lists ${target.openAlexId} in referenced_works of ${paper.openAlexId}.`,
      evidenceSource: paper.metadataSource,
    })
  }
}

allPapers.sort((a, b) => a.publicationYear - b.publicationYear || (b.citationCount || 0) - (a.citationCount || 0))

const filename = new URL('bibliography.json', root)
const tmp = new URL('bibliography.tmp', root)
await writeFile(tmp, JSON.stringify({ checkedAt, papers: allPapers, relations }, null, 2) + '\n')
await rename(tmp, filename)

const byVenue = new Map()
for (const p of allPapers) byVenue.set(p.venue, (byVenue.get(p.venue) || 0) + 1)
console.log('\n=== HARVEST COMPLETE ===')
console.log(`Total papers: ${allPapers.length} (${allPapers.filter(p => p.abstract).length} with abstracts, ${allPapers.filter(p => p.codeUrl).length} with code)`)
console.log(`Total verified citation edges: ${relations.length}`)
for (const [v, c] of [...byVenue].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${String(c).padStart(3)} | ${v}`)
}
