/**
 * Multi-Source Exhaustive Year-by-Year × Venue-by-Venue (2015–2026) Harvester
 * for Time Series Forecasting.
 *
 * Combines 5 official open academic sources with zero daily cap issues:
 *   1. Official NeurIPS Proceedings (2015–2025)
 *   2. Official ICML / PMLR Proceedings (2015–2025, v37–v267)
 *   3. Official IJCAI Proceedings (2015–2025)
 *   4. Official arXiv API (strictly verified accepted ICLR 2018–2026, NeurIPS 2025, ICML 2026, KDD/AAAI 2025–2026, TMLR)
 *   5. Official Crossref REST API (AAAI, PVLDB, KDD, WWW, SIGMOD, ICDE, SIGIR, CIKM + 15 CAS Q1 & CCF-A journals)
 *
 * Preserves 100% of existing OpenAlex-verified papers, institutions, and citation
 * relations in prisma/fixtures/tsf-bibliography.json, merging new verified works cleanly.
 */
import { readFile, writeFile, rename } from 'node:fs/promises';

const BIB_URL = new URL('../prisma/fixtures/tsf-bibliography.json', import.meta.url);
const checkedAt = new Date().toISOString();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAILTO = 'research-atlas@users.noreply.github.com';

const existing = JSON.parse(await readFile(BIB_URL, 'utf8'));

// Strict forecasting title relevance + exclusion filters
const FORECAST_CORE_TITLE =
  /forecast|time[- ]series.*(predict|extrapolat|foundation|transformer|mamba|diffusion|linear|mixer|benchmark|generat|analysis|representation|model|learn|imput)|multivariate.*(predict|forecast)|traffic (flow |speed |demand )?(predict|forecast)|spatio[- ]temporal.*(predict|forecast)|spatial[- ]temporal.*(predict|forecast)|(load|wind|solar|weather|energy|electricity|demand|water|air quality|crowd flow) (predict|forecast)|multi[- ]horizon.*(predict|forecast)|long[- ]horizon.*(predict|forecast)|short[- ]term.*(predict|forecast)/i;

const EXCLUDE_TITLE =
  /anomaly detection(?!.*forecast)|fault diagnosis|classification(?!.*forecast)|clustering(?!.*forecast)|segmentation|object detection|image (generation|restoration|super|synthesis)|video (prediction|generation|forecasting)|human (motion|pose|action) prediction|pedestrian trajectory|vehicle trajectory|autonomous driving|trajectory prediction|motion forecasting|click-through|recommendation|recommender|next[- ]item|sequential recommend|link prediction|knowledge graph|drug|protein|molecular|gene |genomic|clinical|cancer|tumor|radiology|pathology|electroencephalogram|eeg\b|ecg\b|fmri|seizure|speech|audio|natural language|machine translation|question answering|code generation|reinforcement learning(?!.*forecast)|bandit|auction|pricing|covid-19 clinical|mortality prediction|survival analysis|remaining useful life|battery.*health|lithium-ion|workshop|editorial|erratum|corrigendum|retraction|preface|front matter/i;

function decodeHtml(str) {
  return String(str || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)))
    .replace(/\s+/g, ' ')
    .trim();
}

function makeShortTitle(title) {
  const colon = /^([A-Za-z0-9][A-Za-z0-9\-+/.]{1,22})\s*[:：]/.exec(title.trim());
  if (colon) return colon[1];
  const paren = /\(([A-Z][A-Za-z0-9\-+]{1,16})\)/.exec(title);
  if (
    paren &&
    !['ICLR', 'ICML', 'AAAI', 'IJCAI', 'KDD', 'VLDB', 'WWW', 'ICDE', 'LLM', 'GNN', 'RNN', 'CNN', 'MLP', 'LSTM', 'TSF', 'MTS', 'ARIMA', 'SARIMA', 'GRU'].includes(
      paren[1],
    )
  ) {
    return paren[1];
  }
  const words = title
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 1 &&
        !/^(a|an|the|for|of|in|on|with|via|by|to|and|from|using|towards|toward|based|time|series|forecasting|prediction|deep|learning|neural|network|networks|model|models|multivariate|long|term|short)$/i.test(
          w,
        ),
    );
  const joined = words.slice(0, 3).join(' ');
  return joined.length > 22 ? words.slice(0, 2).join(' ').slice(0, 22) : joined || title.slice(0, 20);
}

function classifyDirections(text) {
  const dirs = new Set();
  if (/mixture[- ]of[- ]experts|\bmoe\b/i.test(text)) dirs.add('Mixture-of-Experts Forecasting');
  if (/foundation model|pre[- ]train.*time[- ]series|large time[- ]series model|universal.*forecast|general time[- ]series/i.test(text)) {
    dirs.add('Time Series Foundation Models');
  }
  if (/zero[- ]shot|universal.*forecast|cross[- ]domain.*forecast|few[- ]shot.*forecast/i.test(text)) {
    dirs.add('Zero-Shot & Universal Forecasting');
  }
  if (/large language model|\bllm\b|reprogramming|prompt.*time[- ]series|multimodal.*time[- ]series|vision[- ]language|visionts/i.test(text)) {
    dirs.add('LLM-based & Multimodal Forecasting');
  }

  if (/diffusion|score[- ]based|flow matching|denoising|generative.*forecast/i.test(text)) {
    dirs.add('Diffusion & Generative Forecasting');
  }
  if (/mamba|state[- ]space|\bssm\b/i.test(text)) dirs.add('State-Space & Mamba Forecasting');
  if (/probabilistic|quantile|conformal|uncertainty|distributional|crps|interval forecast/i.test(text)) {
    dirs.add('Probabilistic & Quantile Forecasting');
  }
  if (/non[- ]stationar|distribution shift|concept drift|revin|normalization|test[- ]time.*adapt|continual.*forecast/i.test(text)) {
    dirs.add('Non-Stationarity & Distribution Shift');
  }

  if (/traffic|urban|mobility|road network|highway|metro|ride[- ]hailing|crowd flow/i.test(text)) {
    dirs.add('Traffic & Urban Spatio-Temporal GNNs');
  }
  if (/adaptive graph|dynamic graph|graph learning|graph neural|\bgnn\b|\bgcn\b|hypergraph/i.test(text)) {
    dirs.add('Adaptive & Dynamic Graph Forecasting');
  }
  if (/spatio[- ]temporal.*transformer|spatial[- ]temporal.*transformer|spatial[- ]temporal.*attention|pdformer|staeformer/i.test(text)) {
    dirs.add('Spatio-Temporal Transformers');
  }
  if (/weather|climate|wind power|solar|smart grid|electricity load|energy|photovoltaic|load forecasting|air quality|hydrolog/i.test(text)) {
    dirs.add('Weather, Climate & Energy Grids');
  }

  if (/inverted|variate[- ]token|cross[- ]dimension|channel[- ]mixing|channel[- ]depend|itransformer|crossformer/i.test(text)) {
    dirs.add('Inverted & Multivariate Transformers');
  }
  if (/patch|channel[- ]independ|patchtst/i.test(text)) dirs.add('Patch & Channel-Independent Transformers');
  if (/pyramidal|hierarchical.*transformer|multi[- ]scale.*transformer|multi[- ]horizon.*transformer|temporal fusion/i.test(text)) {
    dirs.add('Hierarchical & Multi-Scale Transformers');
  }
  if (/transformer|attention|autoformer|informer|fedformer/i.test(text) && !dirs.has('Spatio-Temporal Transformers')) {
    dirs.add('Sparse & Decomposition Transformers');
  }

  if (/fourier|frequency|spectral|wavelet|koopman|\bfft\b|periodicity|harmonic/i.test(text)) {
    dirs.add('Frequency & Spectral Forecasting');
  }
  if (/mlp|mixer|timemixer|tsmixer|softs/i.test(text)) dirs.add('MLP Mixers & Multi-Scale Mixing');
  if (/linear|dlinear|n[- ]beats|n[- ]hits|cyclenet|decomposition|tide\b/i.test(text)) {
    dirs.add('Linear & Decomposition Models');
  }
  if (/convolutional|\btcn\b|timesnet|scinet|moderntcn|wavenet/i.test(text)) {
    dirs.add('Temporal Convolutional Networks');
  }

  if (/benchmark|archive|leaderboard|evaluation protocol|dataset|survey|review/i.test(text)) {
    dirs.add('Long-Horizon Forecasting Benchmarks');
  }

  if (dirs.size === 0) dirs.add('Linear & Decomposition Models');
  return [...dirs].slice(0, 3);
}

function classifyMethod(text) {
  if (/mixture[- ]of[- ]experts|\bmoe\b/i.test(text)) return 'Sparse MoE foundation model';
  if (/foundation model|large time[- ]series|pre[- ]trained.*time/i.test(text)) return 'Time series foundation model';
  if (/large language model|\bllm\b|reprogramming/i.test(text)) return 'LLM reprogramming';
  if (/mamba|state[- ]space|\bssm\b/i.test(text)) return 'Selective state space (Mamba)';
  if (/diffusion|score[- ]based|flow matching/i.test(text)) return 'Generative diffusion model';
  if (/probabilistic|quantile|conformal/i.test(text)) return 'Probabilistic forecasting';
  if (/non[- ]stationar|distribution shift|normalization/i.test(text)) return 'Distribution-shift normalization';
  if (/graph neural|\bgnn\b|\bgcn\b|spatio[- ]temporal graph|adaptive graph|hypergraph/i.test(text)) return 'Spatio-temporal GNN';
  if (/fourier|frequency|spectral|wavelet|koopman/i.test(text)) return 'Spectral / frequency operator';
  if (/inverted|itransformer/i.test(text)) return 'Inverted variate Transformer';
  if (/patch|patchtst/i.test(text)) return 'Patched Transformer';
  if (/transformer|self[- ]attention/i.test(text)) return 'Time-series Transformer';
  if (/mixer|\bmlp\b/i.test(text)) return 'Multi-scale MLP mixer';
  if (/linear|decomposition|n[- ]beats|n[- ]hits/i.test(text)) return 'Decomposition linear model';
  if (/convolutional|\btcn\b|\bcnn\b|wavenet/i.test(text)) return 'Temporal CNN';
  if (/lstm|gru|recurrent|\brnn\b/i.test(text)) return 'Recurrent neural network';
  return null;
}

// Extract clean university / lab names from Crossref affiliation strings
const KNOWN_ORG_PATTERNS = [
  [/tsinghua university/i, 'Tsinghua University', 'CN'],
  [/peking university/i, 'Peking University', 'CN'],
  [/zhejiang university/i, 'Zhejiang University', 'CN'],
  [/chinese academy of sciences/i, 'Chinese Academy of Sciences', 'CN'],
  [/university of chinese academy of sciences/i, 'University of Chinese Academy of Sciences', 'CN'],
  [/fudan university/i, 'Fudan University', 'CN'],
  [/shanghai jiao tong university/i, 'Shanghai Jiao Tong University', 'CN'],
  [/nanjing university(?! of)/i, 'Nanjing University', 'CN'],
  [/east china normal university/i, 'East China Normal University', 'CN'],
  [/beihang university/i, 'Beihang University', 'CN'],
  [/wuhan university/i, 'Wuhan University', 'CN'],
  [/harbin institute of technology/i, 'Harbin Institute of Technology', 'CN'],
  [/university of science and technology of china/i, 'University of Science and Technology of China', 'CN'],
  [/sun yat-sen university/i, 'Sun Yat-sen University', 'CN'],
  [/huazhong university of science and technology/i, 'Huazhong University of Science and Technology', 'CN'],
  [/xi'?an jiaotong university/i, "Xi'an Jiaotong University", 'CN'],
  [/tongji university/i, 'Tongji University', 'CN'],
  [/dalian university of technology/i, 'Dalian University of Technology', 'CN'],
  [/beijing institute of technology/i, 'Beijing Institute of Technology', 'CN'],
  [/beijing jiaotong university/i, 'Beijing Jiaotong University', 'CN'],
  [/southeast university/i, 'Southeast University', 'CN'],
  [/shandong university/i, 'Shandong University', 'CN'],
  [/xidian university/i, 'Xidian University', 'CN'],
  [/northwestern polytechnical university/i, 'Northwestern Polytechnical University', 'CN'],
  [/renmin university/i, 'Renmin University of China', 'CN'],
  [/hong kong university of science and technology/i, 'Hong Kong University of Science and Technology', 'HK'],
  [/chinese university of hong kong/i, 'The Chinese University of Hong Kong', 'HK'],
  [/university of hong kong/i, 'University of Hong Kong', 'HK'],
  [/city university of hong kong/i, 'City University of Hong Kong', 'HK'],
  [/hong kong polytechnic university/i, 'Hong Kong Polytechnic University', 'HK'],
  [/nanyang technological university/i, 'Nanyang Technological University', 'SG'],
  [/national university of singapore/i, 'National University of Singapore', 'SG'],
  [/aalborg university/i, 'Aalborg University', 'DK'],
  [/monash university/i, 'Monash University', 'AU'],
  [/university of technology sydney/i, 'University of Technology Sydney', 'AU'],
  [/griffith university/i, 'Griffith University', 'AU'],
  [/university of melbourne/i, 'University of Melbourne', 'AU'],
  [/university of queensland/i, 'University of Queensland', 'AU'],
  [/university of new south wales|\bunsw\b/i, 'University of New South Wales', 'AU'],
  [/stanford university/i, 'Stanford University', 'US'],
  [/massachusetts institute of technology|\bmit\b/i, 'Massachusetts Institute of Technology', 'US'],
  [/carnegie mellon university/i, 'Carnegie Mellon University', 'US'],
  [/university of california,? berkeley|\buc berkeley\b/i, 'University of California, Berkeley', 'US'],
  [/university of california,? los angeles|\bucla\b/i, 'University of California, Los Angeles', 'US'],
  [/university of southern california/i, 'University of Southern California', 'US'],
  [/georgia institute of technology/i, 'Georgia Institute of Technology', 'US'],
  [/cornell university/i, 'Cornell University', 'US'],
  [/university of illinois.*urbana/i, 'University of Illinois Urbana-Champaign', 'US'],
  [/university of michigan/i, 'University of Michigan', 'US'],
  [/columbia university/i, 'Columbia University', 'US'],
  [/new york university/i, 'New York University', 'US'],
  [/university of washington/i, 'University of Washington', 'US'],
  [/princeton university/i, 'Princeton University', 'US'],
  [/harvard university/i, 'Harvard University', 'US'],
  [/university of oxford/i, 'University of Oxford', 'GB'],
  [/university of cambridge/i, 'University of Cambridge', 'GB'],
  [/imperial college london/i, 'Imperial College London', 'GB'],
  [/university college london/i, 'University College London', 'GB'],
  [/university of edinburgh/i, 'University of Edinburgh', 'GB'],
  [/eth zurich/i, 'ETH Zurich', 'CH'],
  [/technical university of munich/i, 'Technical University of Munich', 'DE'],
  [/university of tokyo/i, 'The University of Tokyo', 'JP'],
  [/kaist|korea advanced institute of science/i, 'KAIST', 'KR'],
  [/seoul national university/i, 'Seoul National University', 'KR'],
  [/alibaba|damo academy/i, 'Alibaba Group (China)', 'CN'],
  [/tencent/i, 'Tencent (China)', 'CN'],
  [/baidu/i, 'Baidu (China)', 'CN'],
  [/huawei/i, 'Huawei Technologies (China)', 'CN'],
  [/bytedance/i, 'ByteDance (China)', 'CN'],
  [/microsoft/i, 'Microsoft (United States)', 'US'],
  [/google|deepmind/i, 'Google (United States)', 'US'],
  [/amazon|aws/i, 'Amazon (United States)', 'US'],
  [/meta ai|facebook/i, 'Meta (United States)', 'US'],
  [/salesforce/i, 'Salesforce (United States)', 'US'],
  [/ibm research|ibm\b/i, 'IBM (United States)', 'US'],
  [/nvidia/i, 'Nvidia (United States)', 'US'],
  [/nec laboratories/i, 'NEC Laboratories America', 'US'],
  [/ant group/i, 'Ant Group (China)', 'CN'],
];

function extractCrossrefInstitutions(authors) {
  const seen = new Map();
  for (const a of authors || []) {
    for (const aff of a.affiliation || []) {
      const raw = decodeHtml(aff?.name || '');
      if (!raw) continue;
      let matched = false;
      for (const [re, name, country] of KNOWN_ORG_PATTERNS) {
        if (re.test(raw)) {
          if (!seen.has(name)) {
            seen.set(name, { id: null, name, country, type: 'education' });
          }
          matched = true;
          break;
        }
      }
      if (!matched) {
        // Pick university/institute phrase from comma-separated affiliation
        const parts = raw.split(',').map((s) => s.trim());
        const orgPart = parts.find((p) => /university|institute|college|laboratory|research|academy|school of/i.test(p) && p.length <= 72);
        if (orgPart && !seen.has(orgPart)) {
          const country = /china|beijing|shanghai|hangzhou|wuhan|nanjing|shenzhen|hefei|xi'an|chengdu|dalian|harbin|tianjin|guangzhou|changsha/i.test(raw)
            ? 'CN'
            : /usa|united states|california|massachusetts|new york|texas|illinois|pennsylvania|georgia|washington/i.test(raw)
              ? 'US'
              : /united kingdom|\buk\b|london|oxford|cambridge/i.test(raw)
                ? 'GB'
                : /germany|munich|berlin/i.test(raw)
                  ? 'DE'
                  : /australia|sydney|melbourne|brisbane/i.test(raw)
                    ? 'AU'
                    : /singapore/i.test(raw)
                      ? 'SG'
                      : /japan|tokyo/i.test(raw)
                        ? 'JP'
                        : /korea|seoul/i.test(raw)
                          ? 'KR'
                          : /canada|toronto|montreal/i.test(raw)
                            ? 'CA'
                            : null;
          seen.set(orgPart, { id: null, name: orgPart, country, type: 'education' });
        }
      }
    }
  }
  return [...seen.values()].slice(0, 6);
}

// Seed maps with ALL existing OpenAlex-verified papers
const allPapers = [];
const byDoi = new Map();
const byArxiv = new Map();
const byTitle = new Map();
const usedShortTitles = new Set();
const crossrefRefs = new Map(); // paper.shortTitle -> string[] referenced DOIs
const normTitle = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

for (const p of existing.papers) {
  // Trim very long abstracts so multi-thousand corpus stays ultra-fast over the wire
  if (p.abstract && p.abstract.length > 460) {
    p.abstract = p.abstract.slice(0, 457).trimEnd() + '…';
  }
  allPapers.push(p);
  usedShortTitles.add(p.shortTitle);
  if (p.doi) byDoi.set(p.doi.toLowerCase(), p);
  if (p.arxivId) byArxiv.set(p.arxivId.toLowerCase(), p);
  byTitle.set(normTitle(p.title), p);
}

function ensureUniqueShortTitle(base) {
  let candidate = base.trim() || 'TSF Paper';
  if (!usedShortTitles.has(candidate)) {
    usedShortTitles.add(candidate);
    return candidate;
  }
  let n = 2;
  while (usedShortTitles.has(`${candidate} (${n})`)) n++;
  const unique = `${candidate} (${n})`;
  usedShortTitles.add(unique);
  return unique;
}

function addCandidate({
  title,
  authors,
  publicationYear,
  publicationDate = null,
  venue,
  doi = null,
  url = null,
  pdfUrl = null,
  arxivId = null,
  abstract = null,
  citationCount = 0,
  institutions = [],
  source = 'Crossref',
  referencedDois = [],
}) {
  const cleanTitle = decodeHtml(title);
  if (!cleanTitle || cleanTitle.length < 12 || cleanTitle.length > 260) return false;
  if (!authors?.length || !publicationYear || publicationYear < 2015 || publicationYear > 2026) return false;
  if (EXCLUDE_TITLE.test(cleanTitle)) return false;
  if (!FORECAST_CORE_TITLE.test(cleanTitle)) return false;

  const cleanDoi = doi ? doi.replace(/^https?:\/\/doi\.org\//i, '').toLowerCase().trim() : null;
  const cleanArxiv = arxivId ? arxivId.replace(/v\d+$/i, '').toLowerCase().trim() : null;
  const nt = normTitle(cleanTitle);

  const dup =
    (cleanDoi && byDoi.get(cleanDoi)) ||
    (cleanArxiv && byArxiv.get(cleanArxiv)) ||
    byTitle.get(nt);

  if (dup) {
    if (citationCount > (dup.citationCount || 0)) dup.citationCount = citationCount;
    if (!dup.doi && cleanDoi) {
      dup.doi = cleanDoi;
      byDoi.set(cleanDoi, dup);
    }
    if (!dup.arxivId && cleanArxiv) {
      dup.arxivId = cleanArxiv;
      byArxiv.set(cleanArxiv, dup);
    }
    if (!dup.pdfUrl && pdfUrl) dup.pdfUrl = pdfUrl;
    if (!dup.abstract && abstract) dup.abstract = abstract;
    if ((!dup.institutions || !dup.institutions.length) && institutions.length) {
      dup.institutions = institutions;
    }
    if (referencedDois.length) {
      const prev = crossrefRefs.get(dup.shortTitle) || [];
      crossrefRefs.set(dup.shortTitle, [...prev, ...referencedDois]);
    }
    return false;
  }

  const combined = cleanTitle + ' ' + (abstract || '');
  const shortTitle = ensureUniqueShortTitle(makeShortTitle(cleanTitle));
  const paper = {
    shortTitle,
    title: cleanTitle,
    abstract: abstract && abstract.length > 460 ? abstract.slice(0, 457).trimEnd() + '…' : abstract,
    authors: authors.map((a) => decodeHtml(a)).filter(Boolean).slice(0, 10),
    publicationYear,
    publicationDate,
    venue,
    doi: cleanDoi,
    url: cleanDoi ? `https://doi.org/${cleanDoi}` : url,
    pdfUrl,
    codeUrl: null,
    arxivId: cleanArxiv,
    openAlexId: null,
    keywords: [],
    paperType: /survey|review/i.test(cleanTitle)
      ? 'Survey'
      : /benchmark|dataset|archive/i.test(cleanTitle)
        ? 'Benchmark / Dataset'
        : 'Research Paper',
    citationCount: citationCount || 0,
    directions: classifyDirections(combined),
    method: classifyMethod(combined),
    institutions,
    metadataSource: source,
    metadataVerifiedAt: checkedAt,
  };

  allPapers.push(paper);
  if (cleanDoi) byDoi.set(cleanDoi, paper);
  if (cleanArxiv) byArxiv.set(cleanArxiv, paper);
  byTitle.set(nt, paper);
  if (referencedDois.length) crossrefRefs.set(shortTitle, referencedDois);
  return true;
}

async function fetchText(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, {
        signal: AbortSignal.timeout(25000),
        headers: { 'user-agent': `ResearchAtlas/2.0 (mailto:${MAILTO})` },
      });
      if (r.ok) return await r.text();
      if (r.status < 500 && r.status !== 429) return null;
    } catch {
      /* retry */
    }
    await sleep(800 * (i + 1));
  }
  return null;
}

async function fetchJson(url) {
  const txt = await fetchText(url);
  if (!txt) return null;
  try {
    return JSON.parse(txt);
  } catch {
    return null;
  }
}

// =========================================================================
// SOURCE 1: Official NeurIPS Proceedings (2015–2025)
// =========================================================================
async function sweepNeurips() {
  console.log('\n[1/5] Sweeping Official NeurIPS Proceedings (2015–2025)...');
  let totalAdded = 0;
  for (let year = 2015; year <= 2025; year++) {
    const html = await fetchText(`https://proceedings.neurips.cc/paper_files/paper/${year}`);
    if (!html) continue;
    let added = 0;
    // Matches both older (<a ...>Title</a> <i>Authors</i>) and newer (<a title="paper title" href="...">Title</a> <span class="paper-authors">Authors</span>)
    const re = /<a[^>]+href="(\/paper_files\/paper\/\d+\/hash\/[^"]+-Abstract[^"]*\.html)"[^>]*>([^<]+)<\/a>\s*(?:<[^>]*>\s*)*(?:<i[^>]*>([^<]+)<\/i>|<span[^>]*class="paper-authors"[^>]*>([^<]+)<\/span>)/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      const href = m[1];
      const title = m[2];
      const authRaw = m[3] || m[4] || '';
      const authors = authRaw.split(/,\s*/).map((s) => s.trim()).filter(Boolean);
      const pdfUrl = 'https://proceedings.neurips.cc' + href.replace('/hash/', '/file/').replace(/-Abstract([^.]*)\.html$/, '-Paper$1.pdf');
      if (
        addCandidate({
          title,
          authors,
          publicationYear: year,
          venue: 'Advances in Neural Information Processing Systems (NeurIPS)',
          url: 'https://proceedings.neurips.cc' + href,
          pdfUrl,
          source: 'NeurIPS Proceedings',
        })
      ) {
        added++;
      }
    }
    totalAdded += added;
    console.log(`  NeurIPS ${year}: +${added} new forecasting papers`);
    await sleep(120);
  }
  console.log(`  NeurIPS total newly added: +${totalAdded}`);
}

// =========================================================================
// SOURCE 2: Official ICML Proceedings via PMLR (2015–2025)
// =========================================================================
const ICML_VOLUMES = [
  [2015, 'v37'], [2016, 'v48'], [2017, 'v70'], [2018, 'v80'], [2019, 'v97'],
  [2020, 'v119'], [2021, 'v139'], [2022, 'v162'], [2023, 'v202'], [2024, 'v235'], [2025, 'v267'],
];

async function sweepIcml() {
  console.log('\n[2/5] Sweeping Official ICML / PMLR Proceedings (2015–2025)...');
  let totalAdded = 0;
  for (const [year, vol] of ICML_VOLUMES) {
    const html = await fetchText(`https://proceedings.mlr.press/${vol}/`);
    if (!html) continue;
    let added = 0;
    const blocks = html.split('<div class="paper">').slice(1);
    for (const b of blocks) {
      const titleM = /<p class="title">([\s\S]*?)<\/p>/i.exec(b);
      const authM = /<span class="authors">([\s\S]*?)<\/span>/i.exec(b);
      const absM = /<a href="([^"]+)">abs<\/a>/i.exec(b);
      const pdfM = /<a href="([^"]+\.pdf)"[^>]*>Download PDF<\/a>/i.exec(b);
      if (!titleM || !authM) continue;
      const authors = decodeHtml(authM[1]).split(/,\s*/).filter(Boolean);
      if (
        addCandidate({
          title: titleM[1],
          authors,
          publicationYear: year,
          venue: 'International Conference on Machine Learning (ICML)',
          url: absM ? absM[1] : null,
          pdfUrl: pdfM ? pdfM[1] : null,
          source: 'PMLR',
        })
      ) {
        added++;
      }
    }
    totalAdded += added;
    console.log(`  ICML ${year} (${vol}): +${added} new forecasting papers`);
    await sleep(120);
  }
  console.log(`  ICML total newly added: +${totalAdded}`);
}

// =========================================================================
// SOURCE 3: Official IJCAI Proceedings (2015–2025)
// =========================================================================
async function sweepIjcai() {
  console.log('\n[3/5] Sweeping Official IJCAI Proceedings (2015–2025)...');
  let totalAdded = 0;
  for (let year = 2015; year <= 2025; year++) {
    const html = await fetchText(`https://www.ijcai.org/proceedings/${year}/`);
    if (!html) continue;
    let added = 0;

    // 2023–2025 layout: <a class="title" href="/proceedings/YYYY/...">TITLE</a> ... <div class="authors">...</div>
    const reNew = /<a class="title" href="([^"]+)">([\s\S]*?)<\/a>\s*<div class="authors">([\s\S]*?)<\/div>/gi;
    let m;
    let hits = 0;
    while ((m = reNew.exec(html)) !== null) {
      hits++;
      const href = m[1].startsWith('http') ? m[1] : 'https://www.ijcai.org' + m[1];
      const authors = decodeHtml(m[3]).split(/,\s*/).filter(Boolean);
      if (
        addCandidate({
          title: m[2],
          authors,
          publicationYear: year,
          venue: 'International Joint Conference on Artificial Intelligence (IJCAI)',
          url: href,
          source: 'IJCAI Proceedings',
        })
      ) {
        added++;
      }
    }

    // 2017–2022 layout: <div class="title">TITLE</div>\s*<div class="authors">AUTHORS</div>
    if (hits === 0) {
      const reMid = /<div class="title">([\s\S]*?)<\/div>\s*<div class="authors">([\s\S]*?)<\/div>[\s\S]{0,400}?href="([^"]+\.pdf)"/gi;
      while ((m = reMid.exec(html)) !== null) {
        const pdf = m[3].startsWith('http') ? m[3] : `https://www.ijcai.org/proceedings/${year}/${m[3].replace(/^\//, '')}`;
        const authors = decodeHtml(m[2]).split(/,\s*/).filter(Boolean);
        if (
          addCandidate({
            title: m[1],
            authors,
            publicationYear: year,
            venue: 'International Joint Conference on Artificial Intelligence (IJCAI)',
            url: pdf,
            pdfUrl: pdf,
            source: 'IJCAI Proceedings',
          })
        ) {
          added++;
        }
      }
    }
    totalAdded += added;
    console.log(`  IJCAI ${year}: +${added} new forecasting papers`);
    await sleep(120);
  }
  console.log(`  IJCAI total newly added: +${totalAdded}`);
}

// =========================================================================
// SOURCE 4: Official arXiv API — Verified Accepted ICLR (2018–2026), NeurIPS 2025,
//           ICML 2026, KDD / AAAI 2025–2026, TMLR (2022–2026)
// =========================================================================
const ARXIV_VENUE_SWEEPS = [
  { label: 'ICLR', commentToken: 'ICLR', re: /\biclr\s*(20(?:1[89]|2[0-6]))\b/i, venue: 'International Conference on Learning Representations (ICLR)' },
  { label: 'NeurIPS', commentToken: 'NeurIPS', re: /\bneurips\s*(202[4-6])\b/i, venue: 'Advances in Neural Information Processing Systems (NeurIPS)' },
  { label: 'ICML', commentToken: 'ICML', re: /\bicml\s*(202[5-6])\b/i, venue: 'International Conference on Machine Learning (ICML)' },
  { label: 'KDD', commentToken: 'KDD', re: /\b(?:sig)?kdd\s*(202[3-6])\b/i, venue: 'ACM SIGKDD Conference on Knowledge Discovery and Data Mining (KDD)' },
  { label: 'AAAI', commentToken: 'AAAI', re: /\baaai\s*(202[4-6])\b/i, venue: 'Proceedings of the AAAI Conference on Artificial Intelligence' },
  { label: 'TMLR', commentToken: 'TMLR', re: /\btmlr\b|transactions on machine learning research/i, venue: 'Transactions on Machine Learning Research (TMLR)' },
];

async function sweepArxivAccepted() {
  console.log('\n[4/5] Sweeping Official arXiv API for confirmed accepted ICLR (2018–2026) & recent CCF-A/TMLR papers...');
  let totalAdded = 0;
  const termGroups = [
    'ti:"time series" OR ti:"time-series"',
    'ti:forecasting',
    'ti:"traffic forecasting" OR ti:"traffic prediction" OR ti:"spatio-temporal"',
  ];

  for (const cfg of ARXIV_VENUE_SWEEPS) {
    let venueAdded = 0;
    for (const tg of termGroups) {
      const q = `(${tg}) AND co:${cfg.commentToken}`;
      const xml = await fetchText(
        `https://export.arxiv.org/api/query?search_query=${encodeURIComponent(q)}&max_results=200&sortBy=submittedDate&sortOrder=descending`,
      );
      if (!xml) continue;
      const entries = xml.split('<entry>').slice(1);
      for (const entry of entries) {
        const title = decodeHtml(/<title>([\s\S]*?)<\/title>/i.exec(entry)?.[1] || '');
        const summary = decodeHtml(/<summary>([\s\S]*?)<\/summary>/i.exec(entry)?.[1] || '');
        const comment = decodeHtml(/<arxiv:comment[^>]*>([\s\S]*?)<\/arxiv:comment>/i.exec(entry)?.[1] || '');
        const published = (/<published>(\d{4}-\d{2}-\d{2})/i.exec(entry)?.[1]) || null;
        const idRaw = (/<id>https?:\/\/arxiv\.org\/abs\/([^<]+)<\/id>/i.exec(entry)?.[1]) || '';
        const arxivId = idRaw.replace(/v\d+$/i, '');

        // Strictly require acceptance confirmation & exclude workshops/rejections/submissions
        if (!comment || /workshop|rejected|under review|submitted to|withdrawn|extended abstract|preprint/i.test(comment)) {
          continue;
        }
        const m = cfg.re.exec(comment);
        if (!m) continue;

        const year = m[1] ? Number(m[1]) : published ? Number(published.slice(0, 4)) : 0;
        if (year < 2018 || year > 2026) continue;

        const authors = [...entry.matchAll(/<author>\s*<name>([^<]+)<\/name>/gi)].map((x) => decodeHtml(x[1]));
        if (
          addCandidate({
            title,
            authors,
            publicationYear: year,
            publicationDate: published,
            venue: cfg.venue,
            url: arxivId ? `https://arxiv.org/abs/${arxivId}` : null,
            pdfUrl: arxivId ? `https://arxiv.org/pdf/${arxivId}.pdf` : null,
            arxivId,
            abstract: summary,
            source: 'arXiv (Venue-confirmed)',
          })
        ) {
          venueAdded++;
        }
      }
      await sleep(350);
    }
    totalAdded += venueAdded;
    console.log(`  arXiv confirmed [${cfg.label.padEnd(7)}]: +${venueAdded} new papers`);
  }
  console.log(`  arXiv confirmed total newly added: +${totalAdded}`);
}

// =========================================================================
// SOURCE 5: Official Crossref REST API — AAAI, PVLDB, KDD, WWW, SIGMOD, ICDE,
//           SIGIR, CIKM + ALL 15 CAS Q1 & CCF-A Journals (2015–2026)
// =========================================================================
const CROSSREF_ISSN_VENUES = [
  // CCF-A Conferences & Proceedings Series
  { issn: '2374-3468', venue: 'Proceedings of the AAAI Conference on Artificial Intelligence', label: 'AAAI', queries: ['time series forecasting', 'traffic forecasting', 'spatio-temporal forecasting', 'time series prediction'], rows: 100, minCitesOlder: 0 },
  { issn: '2150-8097', venue: 'Proceedings of the VLDB Endowment (PVLDB)', label: 'PVLDB', queries: ['time series forecasting', 'time series prediction', 'traffic forecasting'], rows: 80, minCitesOlder: 0 },
  // CCF-A & CAS Q1 Dual Journals
  { issn: '0162-8828', venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', label: 'TPAMI', queries: ['time series forecasting', 'time series prediction', 'spatio-temporal forecasting'], rows: 60, minCitesOlder: 0 },
  { issn: '1041-4347', venue: 'IEEE Transactions on Knowledge and Data Engineering', label: 'TKDE', queries: ['time series forecasting', 'traffic forecasting', 'spatio-temporal prediction', 'multivariate time series'], rows: 100, minCitesOlder: 5 },
  // CAS Q1 Journals
  { issn: '2162-237X', venue: 'IEEE Transactions on Neural Networks and Learning Systems', label: 'TNNLS', queries: ['time series forecasting', 'time series prediction', 'spatio-temporal forecasting'], rows: 80, minCitesOlder: 15 },
  { issn: '1524-9050', venue: 'IEEE Transactions on Intelligent Transportation Systems', label: 'IEEE TITS', queries: ['traffic forecasting', 'traffic flow prediction', 'traffic speed prediction'], rows: 100, minCitesOlder: 25 },
  { issn: '1949-3053', venue: 'IEEE Transactions on Smart Grid', label: 'IEEE TSG', queries: ['load forecasting', 'probabilistic forecasting', 'time series forecasting'], rows: 60, minCitesOlder: 25 },
  { issn: '1551-3203', venue: 'IEEE Transactions on Industrial Informatics', label: 'IEEE TII', queries: ['time series forecasting', 'load forecasting', 'traffic forecasting'], rows: 60, minCitesOlder: 25 },
  { issn: '0169-2070', venue: 'International Journal of Forecasting', label: 'IJF', queries: ['time series forecasting', 'neural forecasting', 'probabilistic forecasting', 'deep learning forecasting'], rows: 80, minCitesOlder: 15 },
  { issn: '0306-2619', venue: 'Applied Energy', label: 'Applied Energy', queries: ['load forecasting', 'wind power forecasting', 'solar forecasting', 'time series forecasting'], rows: 60, minCitesOlder: 35 },
  { issn: '1566-2535', venue: 'Information Fusion', label: 'InfoFusion', queries: ['time series forecasting', 'traffic forecasting', 'multivariate time series'], rows: 60, minCitesOlder: 15 },
  { issn: '0031-3203', venue: 'Pattern Recognition', label: 'PR', queries: ['time series forecasting', 'time series prediction'], rows: 50, minCitesOlder: 15 },
  { issn: '0950-7051', venue: 'Knowledge-Based Systems', label: 'KBS', queries: ['time series forecasting', 'traffic forecasting'], rows: 60, minCitesOlder: 25 },
  { issn: '0957-4174', venue: 'Expert Systems with Applications', label: 'ESWA', queries: ['time series forecasting', 'multivariate time series forecasting'], rows: 60, minCitesOlder: 30 },
  { issn: '0020-0255', venue: 'Information Sciences', label: 'InfoSci', queries: ['time series forecasting', 'multivariate time series'], rows: 60, minCitesOlder: 25 },
  { issn: '0893-6080', venue: 'Neural Networks', label: 'Neural Netw.', queries: ['time series forecasting', 'time series prediction'], rows: 60, minCitesOlder: 20 },
  { issn: '2522-5839', venue: 'Nature Machine Intelligence', label: 'Nat. Mach. Intell.', queries: ['time series forecasting', 'forecasting'], rows: 30, minCitesOlder: 0 },
];

const CROSSREF_CONF_PROCS = [
  { label: 'KDD', containerQuery: 'SIGKDD Conference on Knowledge Discovery and Data Mining', containerRe: /knowledge discovery and data mining|\bsigkdd\b/i, venue: 'ACM SIGKDD Conference on Knowledge Discovery and Data Mining (KDD)' },
  { label: 'WWW', containerQuery: 'ACM Web Conference', containerRe: /web conference|world wide web/i, venue: 'The ACM Web Conference (WWW)' },
  { label: 'SIGMOD', containerQuery: 'SIGMOD International Conference on Management of Data', containerRe: /management of data|\bsigmod\b/i, venue: 'ACM SIGMOD International Conference on Management of Data' },
  { label: 'ICDE', containerQuery: 'IEEE International Conference on Data Engineering', containerRe: /international conference on data engineering(?!.*workshop)/i, venue: 'IEEE International Conference on Data Engineering (ICDE)' },
  { label: 'SIGIR', containerQuery: 'SIGIR Conference on Research and Development in Information Retrieval', containerRe: /research and development in information retrieval|\bsigir\b/i, venue: 'ACM SIGIR Conference on Research and Development in Information Retrieval' },
  { label: 'CIKM', containerQuery: 'International Conference on Information and Knowledge Management', containerRe: /information and knowledge management|\bcikm\b/i, venue: 'ACM International Conference on Information and Knowledge Management (CIKM)' },
];

function ingestCrossrefItem(item, venue, minCitesOlder) {
  const title = item.title?.[0];
  if (!title) return false;
  const parts = item.published?.['date-parts']?.[0] || item.issued?.['date-parts']?.[0] || item['published-print']?.['date-parts']?.[0] || item['published-online']?.['date-parts']?.[0];
  const year = parts?.[0];
  if (!year || year < 2015 || year > 2026) return false;
  const cites = Number(item['is-referenced-by-count']) || 0;
  if (minCitesOlder && year <= 2023 && cites < minCitesOlder) return false;

  const authors = (item.author || [])
    .map((a) => [a.given, a.family].filter(Boolean).join(' ').trim() || a.name)
    .filter(Boolean);
  if (!authors.length) return false;

  const dateStr =
    parts.length >= 3
      ? `${parts[0]}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`
      : parts.length === 2
        ? `${parts[0]}-${String(parts[1]).padStart(2, '0')}-01`
        : null;

  const referencedDois = (item.reference || [])
    .map((r) => (r.DOI ? r.DOI.toLowerCase().trim() : null))
    .filter(Boolean);

  return addCandidate({
    title,
    authors,
    publicationYear: year,
    publicationDate: dateStr,
    venue,
    doi: item.DOI || null,
    abstract: item.abstract ? decodeHtml(item.abstract) : null,
    citationCount: cites,
    institutions: extractCrossrefInstitutions(item.author),
    source: 'Crossref',
    referencedDois,
  });
}

async function sweepCrossref() {
  console.log('\n[5/5] Sweeping Official Crossref REST API (AAAI, PVLDB, KDD, WWW, SIGMOD, ICDE, SIGIR, CIKM + 15 CAS Q1 journals)...');
  let totalAdded = 0;

  for (const v of CROSSREF_ISSN_VENUES) {
    let added = 0;
    for (const q of v.queries) {
      const url = `https://api.crossref.org/journals/${v.issn}/works?query.title=${encodeURIComponent(q)}&filter=from-pub-date:2015-01-01,until-pub-date:2026-12-31&rows=${v.rows}&sort=relevance&mailto=${MAILTO}`;
      const j = await fetchJson(url);
      for (const item of j?.message?.items || []) {
        if (ingestCrossrefItem(item, v.venue, v.minCitesOlder)) added++;
      }
      await sleep(120);
    }
    totalAdded += added;
    console.log(`  Crossref [${v.label.padEnd(16)}]: +${String(added).padStart(4)} new papers (total=${allPapers.length})`);
  }

  for (const c of CROSSREF_CONF_PROCS) {
    let added = 0;
    for (const q of ['time series forecasting', 'traffic forecasting', 'spatio-temporal prediction', 'multivariate time series']) {
      const url = `https://api.crossref.org/works?query.container-title=${encodeURIComponent(c.containerQuery)}&query.title=${encodeURIComponent(q)}&filter=type:proceedings-article,from-pub-date:2015-01-01,until-pub-date:2026-12-31&rows=100&mailto=${MAILTO}`;
      const j = await fetchJson(url);
      for (const item of j?.message?.items || []) {
        const cont = (item['container-title'] || []).join(' ');
        if (!c.containerRe.test(cont) || /workshop|companion|demo|poster|adjunct/i.test(cont)) continue;
        if (ingestCrossrefItem(item, c.venue, 0)) added++;
      }
      await sleep(120);
    }
    totalAdded += added;
    console.log(`  Crossref [${c.label.padEnd(16)}]: +${String(added).padStart(4)} new papers (total=${allPapers.length})`);
  }
  console.log(`  Crossref total newly added: +${totalAdded}`);
}

async function main() {
  console.log(`Starting exhaustive multi-source sweep from ${allPapers.length} existing OpenAlex-verified papers...`);
  await sweepNeurips();
  await sweepIcml();
  await sweepIjcai();
  await sweepArxivAccepted();
  await sweepCrossref();

  // Merge existing OpenAlex relations + newly discovered Crossref DOI->DOI citation edges
  const relSeen = new Set();
  const relations = [];
  for (const r of existing.relations || []) {
    const key = `${r.source}|${r.target}`;
    if (!relSeen.has(key)) {
      relSeen.add(key);
      relations.push(r);
    }
  }
  let crEdges = 0;
  for (const [srcShort, refDois] of crossrefRefs.entries()) {
    for (const refDoi of refDois) {
      const tgt = byDoi.get(refDoi);
      if (!tgt || tgt.shortTitle === srcShort) continue;
      const key = `${srcShort}|${tgt.shortTitle}`;
      if (relSeen.has(key)) continue;
      relSeen.add(key);
      relations.push({ source: srcShort, target: tgt.shortTitle, relationType: 'CITES' });
      crEdges++;
    }
  }

  // Sort deterministically: citations desc, year desc
  allPapers.sort(
    (a, b) =>
      (b.citationCount || 0) - (a.citationCount || 0) ||
      (b.publicationYear || 0) - (a.publicationYear || 0) ||
      a.title.localeCompare(b.title),
  );

  const instSet = new Set();
  let withInst = 0;
  const byVenue = {};
  const byYear = {};
  for (const p of allPapers) {
    byVenue[p.venue] = (byVenue[p.venue] || 0) + 1;
    byYear[p.publicationYear] = (byYear[p.publicationYear] || 0) + 1;
    if (p.institutions?.length) {
      withInst++;
      for (const i of p.institutions) instSet.add(i.name);
    }
  }

  const output = {
    checkedAt,
    lastUpdated: checkedAt.slice(0, 10),
    domain: 'time-series-forecasting',
    papers: allPapers,
    relations,
  };

  const tmpUrl = new URL('../prisma/fixtures/tsf-bibliography.json.tmp', import.meta.url);
  await writeFile(tmpUrl, JSON.stringify(output, null, 2) + '\n', 'utf8');
  await rename(tmpUrl, BIB_URL);

  console.log(`\n=== EXHAUSTIVE SWEEP COMPLETE ===`);
  console.log(`Total verified TSF papers: ${allPapers.length} (was ${existing.papers.length})`);
  console.log(`Total verified citation links: ${relations.length} (+${crEdges} from Crossref refs)`);
  console.log(`Papers with real institutions: ${withInst}/${allPapers.length} (${instSet.size} unique institutions)`);
  console.log('By Year:', byYear);
  console.log('By Venue:', Object.entries(byVenue).sort((a, b) => b[1] - a[1]));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
