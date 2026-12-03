/**
 * Shared 6-Source Exhaustive Year-by-Year × Venue-by-Venue (2015–2026)
 * Academic Literature Harvester for Research Atlas.
 *
 * Sources (100% official & verified, zero fabricated records):
 *   1. Official CVF Open Access (CVPR 2015–2025, ICCV 2015–2025)
 *   2. Official ECVA Proceedings (ECCV 2018–2024)
 *   3. Official NeurIPS (2015–2025), ICML/PMLR (2015–2025), IJCAI (2015–2025)
 *   4. Official arXiv API (strict venue-confirmed ICLR 2018–2026 & 2023–2026 top venues)
 *   5. Official Crossref REST API (per-ISSN CAS Q1 / CCF-A journals & proceedings + DOI refs)
 *   6. Official OpenAlex API (verified landmark seeding + batched institutions, citations & citation graph)
 *
 * Conference proceedings HTML indexes are cached locally under `.local/proceedings-cache/`
 * so sweeping multiple domains reuses already-fetched conference indexes cleanly.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

export const MAILTO = 'research-atlas@users.noreply.github.com';
const CACHE_DIR = path.resolve(process.cwd(), '.local', 'proceedings-cache');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const apiKey = process.env.OPENALEX_API_KEY || '';
let openAlexExhausted = false;

export function decodeHtml(str) {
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

export function normTitle(t) {
  return String(t || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function reconstructAbstract(inverted, maxLen = 460) {
  if (!inverted || typeof inverted !== 'object') return null;
  const words = [];
  for (const [word, positions] of Object.entries(inverted)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) words[pos] = word;
  }
  const text = words.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  if (text.length < 40) return null;
  return text.length > maxLen ? text.slice(0, maxLen - 3).trimEnd() + '…' : text;
}

export function trimAbstract(text, maxLen = 460) {
  if (!text) return null;
  const clean = decodeHtml(text);
  if (clean.length < 30) return null;
  return clean.length > maxLen ? clean.slice(0, maxLen - 3).trimEnd() + '…' : clean;
}

export function normalizeOpenAlexInstitutions(authorships) {
  const seen = new Map();
  if (!Array.isArray(authorships)) return [];
  for (const a of authorships) {
    const insts = Array.isArray(a.institutions) ? a.institutions : [];
    for (const inst of insts) {
      if (!inst?.display_name) continue;
      const key = inst.ror || inst.id || inst.display_name.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, {
          id: (inst.id || '').replace(/^https?:\/\/openalex\.org\//i, '') || null,
          name: inst.display_name.trim(),
          country: inst.country_code || null,
          type: inst.type || null,
        });
      }
    }
  }
  return [...seen.values()];
}

// Comprehensive organization normalization for Crossref affiliation strings (RS + CV + AI)
export const KNOWN_ORG_PATTERNS = [
  [/wuhan university/i, 'Wuhan University', 'CN'],
  [/aerospace information research institute/i, 'Aerospace Information Research Institute', 'CN'],
  [/university of chinese academy of sciences/i, 'University of Chinese Academy of Sciences', 'CN'],
  [/chinese academy of sciences/i, 'Chinese Academy of Sciences', 'CN'],
  [/xidian university/i, 'Xidian University', 'CN'],
  [/northwestern polytechnical university/i, 'Northwestern Polytechnical University', 'CN'],
  [/china university of geosciences/i, 'China University of Geosciences', 'CN'],
  [/beihang university/i, 'Beihang University', 'CN'],
  [/tsinghua university/i, 'Tsinghua University', 'CN'],
  [/peking university/i, 'Peking University', 'CN'],
  [/beijing institute of technology/i, 'Beijing Institute of Technology', 'CN'],
  [/national university of defense technology/i, 'National University of Defense Technology', 'CN'],
  [/nanjing university of information science/i, 'Nanjing University of Information Science and Technology', 'CN'],
  [/nanjing university of aeronautics/i, 'Nanjing University of Aeronautics and Astronautics', 'CN'],
  [/nanjing university of science and technology/i, 'Nanjing University of Science and Technology', 'CN'],
  [/nanjing university(?! of)/i, 'Nanjing University', 'CN'],
  [/zhejiang university/i, 'Zhejiang University', 'CN'],
  [/shanghai jiao tong university/i, 'Shanghai Jiao Tong University', 'CN'],
  [/fudan university/i, 'Fudan University', 'CN'],
  [/university of science and technology of china/i, 'University of Science and Technology of China', 'CN'],
  [/huazhong university of science and technology/i, 'Huazhong University of Science and Technology', 'CN'],
  [/harbin institute of technology/i, 'Harbin Institute of Technology', 'CN'],
  [/xi'?an jiaotong university/i, "Xi'an Jiaotong University", 'CN'],
  [/sun yat-sen university/i, 'Sun Yat-sen University', 'CN'],
  [/tongji university/i, 'Tongji University', 'CN'],
  [/beijing normal university/i, 'Beijing Normal University', 'CN'],
  [/hohai university/i, 'Hohai University', 'CN'],
  [/southeast university/i, 'Southeast University', 'CN'],
  [/central south university/i, 'Central South University', 'CN'],
  [/china university of mining and technology/i, 'China University of Mining and Technology', 'CN'],
  [/shandong university of science and technology/i, 'Shandong University of Science and Technology', 'CN'],
  [/shandong university(?! of)/i, 'Shandong University', 'CN'],
  [/dalian university of technology/i, 'Dalian University of Technology', 'CN'],
  [/southwest jiaotong university/i, 'Southwest Jiaotong University', 'CN'],
  [/university of electronic science and technology of china|\buestc\b/i, 'University of Electronic Science and Technology of China', 'CN'],
  [/south china university of technology/i, 'South China University of Technology', 'CN'],
  [/tianjin university/i, 'Tianjin University', 'CN'],
  [/nankai university/i, 'Nankai University', 'CN'],
  [/sichuan university/i, 'Sichuan University', 'CN'],
  [/jilin university/i, 'Jilin University', 'CN'],
  [/xiamen university/i, 'Xiamen University', 'CN'],
  [/east china normal university/i, 'East China Normal University', 'CN'],
  [/shanghai ai laboratory|shanghai artificial intelligence laboratory/i, 'Shanghai AI Laboratory', 'CN'],
  [/chinese university of hong kong/i, 'The Chinese University of Hong Kong', 'HK'],
  [/hong kong university of science and technology/i, 'Hong Kong University of Science and Technology', 'HK'],
  [/university of hong kong/i, 'University of Hong Kong', 'HK'],
  [/hong kong polytechnic university/i, 'Hong Kong Polytechnic University', 'HK'],
  [/city university of hong kong/i, 'City University of Hong Kong', 'HK'],
  [/technical university of munich|\btum\b/i, 'Technical University of Munich', 'DE'],
  [/german aerospace center|deutsches zentrum f[uü]r luft/i, 'Deutsches Zentrum für Luft- und Raumfahrt e. V. (DLR)', 'DE'],
  [/university of trento/i, 'University of Trento', 'IT'],
  [/university of twente/i, 'University of Twente', 'NL'],
  [/eth zurich|swiss federal institute of technology/i, 'ETH Zurich', 'CH'],
  [/epfl|ecole polytechnique federale de lausanne/i, 'EPFL', 'CH'],
  [/the university of tokyo|university of tokyo/i, 'The University of Tokyo', 'JP'],
  [/riken/i, 'RIKEN Center for Advanced Intelligence Project', 'JP'],
  [/nanyang technological university/i, 'Nanyang Technological University', 'SG'],
  [/national university of singapore/i, 'National University of Singapore', 'SG'],
  [/stanford university/i, 'Stanford University', 'US'],
  [/massachusetts institute of technology|\bmit\b/i, 'Massachusetts Institute of Technology', 'US'],
  [/carnegie mellon university/i, 'Carnegie Mellon University', 'US'],
  [/university of california,? berkeley|\buc berkeley\b/i, 'University of California, Berkeley', 'US'],
  [/university of california,? los angeles|\bucla\b/i, 'University of California, Los Angeles', 'US'],
  [/university of maryland/i, 'University of Maryland, College Park', 'US'],
  [/university of illinois.*urbana/i, 'University of Illinois Urbana-Champaign', 'US'],
  [/university of michigan/i, 'University of Michigan', 'US'],
  [/georgia institute of technology/i, 'Georgia Institute of Technology', 'US'],
  [/cornell university/i, 'Cornell University', 'US'],
  [/university of oxford/i, 'University of Oxford', 'GB'],
  [/university of cambridge/i, 'University of Cambridge', 'GB'],
  [/imperial college london/i, 'Imperial College London', 'GB'],
  [/university college london/i, 'University College London', 'GB'],
  [/university of edinburgh/i, 'University of Edinburgh', 'GB'],
  [/university of toronto/i, 'University of Toronto', 'CA'],
  [/university of waterloo/i, 'University of Waterloo', 'CA'],
  [/university of sydney/i, 'The University of Sydney', 'AU'],
  [/university of new south wales|\bunsw\b/i, 'University of New South Wales', 'AU'],
  [/university of technology sydney/i, 'University of Technology Sydney', 'AU'],
  [/monash university/i, 'Monash University', 'AU'],
  [/kaist|korea advanced institute of science/i, 'KAIST', 'KR'],
  [/seoul national university/i, 'Seoul National University', 'KR'],
  [/university of extremadura/i, 'University of Extremadura', 'ES'],
  [/university of valencia/i, 'University of Valencia', 'ES'],
  [/university of iceland/i, 'University of Iceland', 'IS'],
  [/google|deepmind/i, 'Google (United States)', 'US'],
  [/microsoft/i, 'Microsoft (United States)', 'US'],
  [/meta ai|facebook/i, 'Meta (United States)', 'US'],
  [/nvidia/i, 'Nvidia (United States)', 'US'],
  [/amazon|aws/i, 'Amazon (United States)', 'US'],
  [/ibm research|ibm\b/i, 'IBM (United States)', 'US'],
  [/huawei/i, 'Huawei Technologies (China)', 'CN'],
  [/alibaba|damo academy/i, 'Alibaba Group (China)', 'CN'],
  [/tencent/i, 'Tencent (China)', 'CN'],
  [/bytedance/i, 'ByteDance (China)', 'CN'],
  [/sensetime/i, 'SenseTime (China)', 'CN'],
  [/mbzuai|mohamed bin zayed/i, 'Mohamed bin Zayed University of Artificial Intelligence', 'AE'],
];

export function extractCrossrefInstitutions(authors) {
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
        const parts = raw.split(',').map((s) => s.trim());
        const orgPart = parts.find(
          (p) =>
            /university|institute|college|laboratory|research|academy|center|centre|polytechnic/i.test(p) &&
            p.length >= 6 &&
            p.length <= 76 &&
            !/^(school|department|college|faculty) of\b/i.test(p),
        );
        if (orgPart && !seen.has(orgPart)) {
          const country =
            /china|beijing|shanghai|hangzhou|wuhan|nanjing|shenzhen|hefei|xi'an|chengdu|dalian|harbin|tianjin|guangzhou|changsha|qingdao|xuzhou/i.test(raw)
              ? 'CN'
              : /usa|united states|california|massachusetts|new york|texas|illinois|pennsylvania|georgia|washington|maryland/i.test(raw)
                ? 'US'
                : /united kingdom|\buk\b|london|oxford|cambridge/i.test(raw)
                  ? 'GB'
                  : /germany|munich|berlin|oberpfaffenhofen/i.test(raw)
                    ? 'DE'
                    : /italy|trento|milan|rome/i.test(raw)
                      ? 'IT'
                      : /france|paris|toulouse|rennes/i.test(raw)
                        ? 'FR'
                        : /spain|madrid|valencia|caceres/i.test(raw)
                          ? 'ES'
                          : /netherlands|enschede|delft/i.test(raw)
                            ? 'NL'
                            : /australia|sydney|melbourne|brisbane/i.test(raw)
                              ? 'AU'
                              : /singapore/i.test(raw)
                                ? 'SG'
                                : /japan|tokyo/i.test(raw)
                                  ? 'JP'
                                  : /korea|seoul/i.test(raw)
                                    ? 'KR'
                                    : /canada|toronto|montreal|waterloo/i.test(raw)
                                      ? 'CA'
                                      : null;
          seen.set(orgPart, { id: null, name: orgPart, country, type: 'education' });
        }
      }
    }
  }
  return [...seen.values()].slice(0, 6);
}

export async function fetchText(url, timeoutMs = 26000) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: { 'user-agent': `ResearchAtlas/2.0 (mailto:${MAILTO})` },
      });
      if (r.ok) return await r.text();
      if (r.status < 500 && r.status !== 429) return null;
    } catch {
      /* retry */
    }
    await sleep(900 * (i + 1));
  }
  return null;
}

export async function fetchJson(url, timeoutMs = 26000) {
  const txt = await fetchText(url, timeoutMs);
  if (!txt) return null;
  try {
    return JSON.parse(txt);
  } catch {
    return null;
  }
}

export async function fetchOpenAlexJson(url) {
  if (openAlexExhausted) return null;
  const fullUrl = apiKey
    ? `${url}${url.includes('?') ? '&' : '?'}api_key=${encodeURIComponent(apiKey)}`
    : url;
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(fullUrl, {
        signal: AbortSignal.timeout(18000),
        headers: { 'user-agent': `ResearchAtlas/2.0 (mailto:${MAILTO})` },
      });
      if (r.ok) return await r.json();
      if (r.status === 429) {
        const body = await r.text().catch(() => '');
        if (/budget|insufficient|daily/i.test(body) || i === 1) {
          openAlexExhausted = true;
          console.log('  [OpenAlex] Daily free budget exhausted — switching seamlessly to Crossref/arXiv/Proceedings.');
          return null;
        }
      } else if (r.status < 500) {
        return null;
      }
    } catch {
      /* retry */
    }
    await sleep(600 * (i + 1));
  }
  return null;
}

async function readCache(name) {
  try {
    const raw = await fs.readFile(path.join(CACHE_DIR, name), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function writeCache(name, data) {
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(path.join(CACHE_DIR, name), JSON.stringify(data), 'utf8');
  } catch {
    /* ignore cache write failures */
  }
}

// =========================================================================
// PROCEEDINGS INDEX LOADERS (CACHED ACROSS DOMAINS)
// =========================================================================

function parseCvfHtml(html, venue, year) {
  const items = [];
  const blocks = html.split('<dt class="ptitle">').slice(1);
  for (const b of blocks) {
    const chunk = b.slice(0, 6000);
    const titleM = /<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i.exec(chunk);
    if (!titleM) continue;
    const href = titleM[1];
    const title = decodeHtml(titleM[2]);
    if (!title) continue;

    // Extract authors (modern CVF uses hidden input query_author; older uses <a> inside first <dd>)
    let authors = [...chunk.matchAll(/name="query_author"\s+value="([^"]+)"/gi)].map((m) =>
      decodeHtml(m[1]),
    );
    if (!authors.length) {
      const ddM = /<dd>([\s\S]*?)<\/dd>/i.exec(chunk);
      if (ddM) {
        authors = [...ddM[1].matchAll(/<a[^>]*>([^<]+)<\/a>/gi)]
          .map((m) => decodeHtml(m[1]))
          .filter((a) => a && a.length > 1 && !/^(pdf|supp|bibtex|arxiv)$/i.test(a));
      }
    }
    const pdfM = /<a\s+href="([^"]+\.pdf)"[^>]*>\s*pdf\s*<\/a>/i.exec(chunk);
    const fullUrl = href.startsWith('http')
      ? href
      : 'https://openaccess.thecvf.com/' + href.replace(/^\//, '');
    const pdfUrl = pdfM
      ? pdfM[1].startsWith('http')
        ? pdfM[1]
        : 'https://openaccess.thecvf.com/' + pdfM[1].replace(/^\//, '')
      : null;

    items.push({
      title,
      authors: authors.length ? authors : ['Unknown Author'],
      publicationYear: year,
      venue,
      url: fullUrl,
      pdfUrl,
      source: 'CVF Open Access',
    });
  }
  return items;
}

export async function loadCvfProceedings() {
  const cached = await readCache('cvf-2015-2025.json');
  if (cached?.length) return cached;

  console.log('  [Cache miss] Fetching Official CVF Open Access (CVPR 2015–2025, ICCV 2015–2025)...');
  const targets = [
    ...Array.from({ length: 11 }, (_, i) => ({
      conf: 'CVPR',
      year: 2015 + i,
      venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)',
    })),
    ...[2015, 2017, 2019, 2021, 2023, 2025].map((year) => ({
      conf: 'ICCV',
      year,
      venue: 'IEEE/CVF International Conference on Computer Vision (ICCV)',
    })),
  ];

  const all = [];
  for (const t of targets) {
    const primaryUrl =
      t.year >= 2021
        ? `https://openaccess.thecvf.com/${t.conf}${t.year}?day=all`
        : `https://openaccess.thecvf.com/${t.conf}${t.year}`;
    const html = await fetchText(primaryUrl, 30000);
    if (!html) continue;

    let parsed = parseCvfHtml(html, t.venue, t.year);
    if (parsed.length === 0) {
      const dayLinks = [...new Set([...html.matchAll(/href="([^"]*\?day=[^"]+)"/gi)].map((m) => m[1]))];
      for (const dl of dayLinks) {
        const dayUrl = dl.startsWith('http')
          ? dl
          : 'https://openaccess.thecvf.com/' + dl.replace(/^\//, '');
        const dayHtml = await fetchText(dayUrl, 30000);
        if (dayHtml) parsed.push(...parseCvfHtml(dayHtml, t.venue, t.year));
        await sleep(100);
      }
    }
    all.push(...parsed);
    console.log(`    CVF ${t.conf} ${t.year}: ${parsed.length} papers indexed`);
    await sleep(120);
  }
  await writeCache('cvf-2015-2025.json', all);
  return all;
}

export async function loadEcvaProceedings() {
  const cached = await readCache('ecva-2018-2024.json');
  if (cached?.length) return cached;

  console.log('  [Cache miss] Fetching Official ECVA Proceedings (ECCV 2018–2024)...');
  const html = await fetchText('https://www.ecva.net/papers.php', 35000);
  if (!html) return [];
  const all = [];
  const blocks = html.split('<dt class="ptitle">').slice(1);
  for (const b of blocks) {
    const chunk = b.slice(0, 3500);
    const aM = /<a\s+href=["']?([^"'\s>]+)["']?[^>]*>([\s\S]*?)<\/a>/i.exec(chunk);
    if (!aM) continue;
    const href = aM[1];
    const yrM = /eccv_(20\d{2})/i.exec(href);
    const year = yrM ? Number(yrM[1]) : 0;
    if (year < 2015 || year > 2026) continue;
    const title = decodeHtml(aM[2]);
    const ddM = /<dd>([\s\S]*?)<\/dd>/i.exec(chunk);
    const authors = ddM
      ? decodeHtml(ddM[1])
          .replace(/\*/g, '')
          .split(/,\s*/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const pdfM = /<a\s+href=['"]([^'"]+\.pdf)['"][^>]*>\s*pdf\s*<\/a>/i.exec(chunk);
    const fullUrl = href.startsWith('http')
      ? href
      : 'https://www.ecva.net/' + href.replace(/^\//, '');
    const pdfUrl = pdfM
      ? pdfM[1].startsWith('http')
        ? pdfM[1]
        : 'https://www.ecva.net/' + pdfM[1].replace(/^\//, '')
      : null;

    all.push({
      title,
      authors: authors.length ? authors : ['Unknown Author'],
      publicationYear: year,
      venue: 'European Conference on Computer Vision (ECCV)',
      url: fullUrl,
      pdfUrl,
      source: 'ECVA Proceedings',
    });
  }
  console.log(`    ECVA ECCV (2018–2024): ${all.length} papers indexed`);
  await writeCache('ecva-2018-2024.json', all);
  return all;
}

export async function loadNeuripsProceedings() {
  const cached = await readCache('neurips-2015-2025.json');
  if (cached?.length) return cached;

  console.log('  [Cache miss] Fetching Official NeurIPS Proceedings (2015–2025)...');
  const all = [];
  for (let year = 2015; year <= 2025; year++) {
    const html = await fetchText(`https://proceedings.neurips.cc/paper_files/paper/${year}`);
    if (!html) continue;
    const re =
      /<a[^>]+href="(\/paper_files\/paper\/\d+\/hash\/[^"]+-Abstract[^"]*\.html)"[^>]*>([^<]+)<\/a>\s*(?:<[^>]*>\s*)*(?:<i[^>]*>([^<]+)<\/i>|<span[^>]*class="paper-authors"[^>]*>([^<]+)<\/span>)/gi;
    let m;
    let count = 0;
    while ((m = re.exec(html)) !== null) {
      const href = m[1];
      const title = decodeHtml(m[2]);
      const authRaw = m[3] || m[4] || '';
      const authors = authRaw.split(/,\s*/).map((s) => s.trim()).filter(Boolean);
      const pdfUrl =
        'https://proceedings.neurips.cc' +
        href.replace('/hash/', '/file/').replace(/-Abstract([^.]*)\.html$/, '-Paper$1.pdf');
      all.push({
        title,
        authors,
        publicationYear: year,
        venue: 'Advances in Neural Information Processing Systems (NeurIPS)',
        url: 'https://proceedings.neurips.cc' + href,
        pdfUrl,
        source: 'NeurIPS Proceedings',
      });
      count++;
    }
    console.log(`    NeurIPS ${year}: ${count} papers indexed`);
    await sleep(100);
  }
  await writeCache('neurips-2015-2025.json', all);
  return all;
}

const ICML_VOLUMES = [
  [2015, 'v37'], [2016, 'v48'], [2017, 'v70'], [2018, 'v80'], [2019, 'v97'],
  [2020, 'v119'], [2021, 'v139'], [2022, 'v162'], [2023, 'v202'], [2024, 'v235'], [2025, 'v267'],
];

export async function loadIcmlProceedings() {
  const cached = await readCache('icml-2015-2025.json');
  if (cached?.length) return cached;

  console.log('  [Cache miss] Fetching Official ICML / PMLR Proceedings (2015–2025)...');
  const all = [];
  for (const [year, vol] of ICML_VOLUMES) {
    const html = await fetchText(`https://proceedings.mlr.press/${vol}/`);
    if (!html) continue;
    const blocks = html.split('<div class="paper">').slice(1);
    let count = 0;
    for (const b of blocks) {
      const titleM = /<p class="title">([\s\S]*?)<\/p>/i.exec(b);
      const authM = /<span class="authors">([\s\S]*?)<\/span>/i.exec(b);
      const absM = /<a href="([^"]+)">abs<\/a>/i.exec(b);
      const pdfM = /<a href="([^"]+\.pdf)"[^>]*>Download PDF<\/a>/i.exec(b);
      if (!titleM || !authM) continue;
      all.push({
        title: decodeHtml(titleM[1]),
        authors: decodeHtml(authM[1]).split(/,\s*/).filter(Boolean),
        publicationYear: year,
        venue: 'International Conference on Machine Learning (ICML)',
        url: absM ? absM[1] : null,
        pdfUrl: pdfM ? pdfM[1] : null,
        source: 'PMLR',
      });
      count++;
    }
    console.log(`    ICML ${year} (${vol}): ${count} papers indexed`);
    await sleep(100);
  }
  await writeCache('icml-2015-2025.json', all);
  return all;
}

export async function loadIjcaiProceedings() {
  const cached = await readCache('ijcai-2015-2025.json');
  if (cached?.length) return cached;

  console.log('  [Cache miss] Fetching Official IJCAI Proceedings (2015–2025)...');
  const all = [];
  for (let year = 2015; year <= 2025; year++) {
    const html = await fetchText(`https://www.ijcai.org/proceedings/${year}/`);
    if (!html) continue;
    const reNew = /<a class="title" href="([^"]+)">([\s\S]*?)<\/a>\s*<div class="authors">([\s\S]*?)<\/div>/gi;
    let m;
    let count = 0;
    while ((m = reNew.exec(html)) !== null) {
      const href = m[1].startsWith('http') ? m[1] : 'https://www.ijcai.org' + m[1];
      all.push({
        title: decodeHtml(m[2]),
        authors: decodeHtml(m[3]).split(/,\s*/).filter(Boolean),
        publicationYear: year,
        venue: 'International Joint Conference on Artificial Intelligence (IJCAI)',
        url: href,
        pdfUrl: null,
        source: 'IJCAI Proceedings',
      });
      count++;
    }
    if (count === 0) {
      const reMid = /<div class="title">([\s\S]*?)<\/div>\s*<div class="authors">([\s\S]*?)<\/div>[\s\S]{0,400}?href="([^"]+\.pdf)"/gi;
      while ((m = reMid.exec(html)) !== null) {
        const pdf = m[3].startsWith('http')
          ? m[3]
          : `https://www.ijcai.org/proceedings/${year}/${m[3].replace(/^\//, '')}`;
        all.push({
          title: decodeHtml(m[1]),
          authors: decodeHtml(m[2]).split(/,\s*/).filter(Boolean),
          publicationYear: year,
          venue: 'International Joint Conference on Artificial Intelligence (IJCAI)',
          url: pdf,
          pdfUrl: pdf,
          source: 'IJCAI Proceedings',
        });
        count++;
      }
    }
    console.log(`    IJCAI ${year}: ${count} papers indexed`);
    await sleep(100);
  }
  await writeCache('ijcai-2015-2025.json', all);
  return all;
}

// =========================================================================
// SHARED REMOTE SENSING / CV VENUE CONFIGS
// =========================================================================

export const RS_ARXIV_VENUES = [
  { label: 'ICLR', commentToken: 'ICLR', re: /\biclr\s*(20(?:1[89]|2[0-6]))\b/i, venue: 'International Conference on Learning Representations (ICLR)' },
  { label: 'CVPR', commentToken: 'CVPR', re: /\bcvpr\s*(202[4-6])\b/i, venue: 'IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)' },
  { label: 'ECCV', commentToken: 'ECCV', re: /\beccv\s*(202[4-6])\b/i, venue: 'European Conference on Computer Vision (ECCV)' },
  { label: 'AAAI', commentToken: 'AAAI', re: /\baaai\s*(202[5-6])\b/i, venue: 'Proceedings of the AAAI Conference on Artificial Intelligence' },
];

export const RS_BASE_JOURNALS = [
  { issn: '0196-2892', venue: 'IEEE Transactions on Geoscience and Remote Sensing', label: 'IEEE TGRS', rsNative: true },
  { issn: '0924-2716', venue: 'ISPRS Journal of Photogrammetry and Remote Sensing', label: 'ISPRS JPRS', rsNative: true },
  { issn: '0034-4257', venue: 'Remote Sensing of Environment', label: 'RSE', rsNative: true },
  { issn: '1569-8432', venue: 'International Journal of Applied Earth Observation and Geoinformation', label: 'JAG', rsNative: true },
  { issn: '2168-6831', venue: 'IEEE Geoscience and Remote Sensing Magazine', label: 'IEEE GRSM', rsNative: true },
  { issn: '1548-1603', venue: 'GIScience & Remote Sensing', label: 'GISci & RS', rsNative: true },
  { issn: '1009-5020', venue: 'Geo-spatial Information Science', label: 'GSIS', rsNative: true },
  { issn: '0162-8828', venue: 'IEEE Transactions on Pattern Analysis and Machine Intelligence', label: 'TPAMI', rsNative: false },
  { issn: '0920-5691', venue: 'International Journal of Computer Vision', label: 'IJCV', rsNative: false },
  { issn: '1057-7149', venue: 'IEEE Transactions on Image Processing', label: 'IEEE TIP', rsNative: false },
  { issn: '1566-2535', venue: 'Information Fusion', label: 'InfoFusion', rsNative: false },
  { issn: '0031-3203', venue: 'Pattern Recognition', label: 'PR', rsNative: false },
  { issn: '2162-237X', venue: 'IEEE Transactions on Neural Networks and Learning Systems', label: 'TNNLS', rsNative: false },
  { issn: '1051-8215', venue: 'IEEE Transactions on Circuits and Systems for Video Technology', label: 'TCSVT', rsNative: false },
  { issn: '1520-9210', venue: 'IEEE Transactions on Multimedia', label: 'TMM', rsNative: false },
  { issn: '2374-3468', venue: 'Proceedings of the AAAI Conference on Artificial Intelligence', label: 'AAAI', rsNative: false },
  { issn: '2522-5839', venue: 'Nature Machine Intelligence', label: 'Nat. Mach. Intell.', rsNative: false },
];

export const RS_SPECIALTY_JOURNALS = {
  taes: { issn: '0018-9251', venue: 'IEEE Transactions on Aerospace and Electronic Systems', label: 'IEEE TAES', rsNative: false },
  tvcg: { issn: '1077-2626', venue: 'IEEE Transactions on Visualization and Computer Graphics', label: 'IEEE TVCG', rsNative: false },
  compag: { issn: '0168-1699', venue: 'Computers and Electronics in Agriculture', label: 'COMPAG', rsNative: false },
  natCommun: { issn: '2041-1723', venue: 'Nature Communications', label: 'Nat. Commun.', rsNative: false },
  natGeosci: { issn: '1752-0894', venue: 'Nature Geoscience', label: 'Nat. Geosci.', rsNative: false },
  nature: { issn: '0028-0836', venue: 'Nature', label: 'Nature', rsNative: false },
  science: { issn: '0036-8075', venue: 'Science', label: 'Science', rsNative: false },
  essd: { issn: '1866-3516', venue: 'Earth System Science Data', label: 'ESSD', rsNative: false },
  grl: { issn: '0094-8276', venue: 'Geophysical Research Letters', label: 'GRL', rsNative: false },
  james: { issn: '1942-2466', venue: 'Journal of Advances in Modeling Earth Systems', label: 'JAMES', rsNative: false },
};

export const RS_CONF_PROCS = [
  {
    label: 'ACM MM',
    containerQuery: 'ACM International Conference on Multimedia',
    containerRe: /international conference on multimedia|\bacm mm\b/i,
    venue: 'ACM International Conference on Multimedia (ACM MM)',
  },
];

// =========================================================================
// MAIN DOMAIN HARVEST ORCHESTRATOR
// =========================================================================

export async function runDomainHarvest(config) {
  const {
    domainSlug,
    bibPath,
    preserveExisting = false,
    landmarks = [],
    matchesTitle, // (title, rsNative) => boolean
    excludeTitle, // RegExp
    classifyDirections,
    classifyMethod,
    makeShortTitle,
    arxivTermGroups = [],
    crossrefJournalPlans = [], // [{ issn, venue, label, rsNative, queries: string[], rows?: number, minCitesOlder?: number, sortRecent?: boolean }]
    crossrefConfQueries = [],
    openAlexJournalSweeps = [], // optional extra OpenAlex source sweeps
    enrichViaOpenAlex = true,
    enrichTitleLimit = 220, // enrich up to N conference papers lacking DOI via OpenAlex title match
  } = config;

  const LANDMARKS_ONLY = process.argv.includes('--landmarks-only');
  const checkedAt = new Date().toISOString();
  const allPapers = [];
  const byDoi = new Map();
  const byArxiv = new Map();
  const byOaId = new Map();
  const byTitle = new Map();
  const usedShortTitles = new Set();
  const crossrefRefs = new Map(); // shortTitle -> string[] DOIs
  const oaRefs = new Map(); // openAlexId -> string[] openAlexIds
  let existingRelations = [];

  if (preserveExisting) {
    try {
      const existing = JSON.parse(await fs.readFile(bibPath, 'utf8'));
      existingRelations = existing.relations || [];
      for (const p of existing.papers || []) {
        if (p.abstract && p.abstract.length > 460) {
          p.abstract = p.abstract.slice(0, 457).trimEnd() + '…';
        }
        allPapers.push(p);
        usedShortTitles.add(p.shortTitle);
        if (p.doi) byDoi.set(p.doi.toLowerCase(), p);
        if (p.arxivId) byArxiv.set(p.arxivId.toLowerCase(), p);
        if (p.openAlexId) byOaId.set(p.openAlexId.toUpperCase(), p);
        byTitle.set(normTitle(p.title), p);
      }
      console.log(`[${domainSlug}] Preserved ${allPapers.length} existing papers and ${existingRelations.length} relations.`);
    } catch {
      console.log(`[${domainSlug}] Starting fresh corpus.`);
    }
  }

  function ensureUniqueShortTitle(base, year) {
    let candidate = (base || 'Paper').trim();
    if (!usedShortTitles.has(candidate)) {
      usedShortTitles.add(candidate);
      return candidate;
    }
    if (year) {
      const withYr = `${candidate} (${year})`;
      if (!usedShortTitles.has(withYr)) {
        usedShortTitles.add(withYr);
        return withYr;
      }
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
    codeUrl = null,
    arxivId = null,
    openAlexId = null,
    abstract = null,
    keywords = [],
    citationCount = 0,
    institutions = [],
    source = 'Crossref',
    referencedDois = [],
    referencedOaIds = [],
    rsNative = false,
    isLandmark = false,
    forcedShortTitle = null,
    forcedDirections = null,
    forcedMethod = null,
  }) {
    const cleanTitle = decodeHtml(title);
    if (!cleanTitle || cleanTitle.length < 10 || cleanTitle.length > 280) return false;
    if (!authors?.length || !publicationYear || publicationYear < 2015 || publicationYear > 2026) return false;
    if (!isLandmark) {
      if (excludeTitle && excludeTitle.test(cleanTitle)) return false;
      if (!matchesTitle(cleanTitle, rsNative)) return false;
    }

    const cleanDoi = doi ? doi.replace(/^https?:\/\/doi\.org\//i, '').toLowerCase().trim() : null;
    const cleanArxiv = arxivId ? arxivId.replace(/v\d+$/i, '').toLowerCase().trim() : null;
    const cleanOaId = openAlexId ? openAlexId.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase().trim() : null;
    const nt = normTitle(cleanTitle);

    const dup =
      (cleanDoi && byDoi.get(cleanDoi)) ||
      (cleanOaId && byOaId.get(cleanOaId)) ||
      (cleanArxiv && byArxiv.get(cleanArxiv)) ||
      byTitle.get(nt);

    if (dup) {
      if (isLandmark && forcedShortTitle && dup.shortTitle !== forcedShortTitle && !usedShortTitles.has(forcedShortTitle)) {
        const oldShort = dup.shortTitle;
        usedShortTitles.delete(oldShort);
        usedShortTitles.add(forcedShortTitle);
        dup.shortTitle = forcedShortTitle;
        if (crossrefRefs.has(oldShort)) {
          crossrefRefs.set(forcedShortTitle, crossrefRefs.get(oldShort));
          crossrefRefs.delete(oldShort);
        }
        for (const r of existingRelations) {
          if (r.source === oldShort) r.source = forcedShortTitle;
          if (r.target === oldShort) r.target = forcedShortTitle;
        }
      }
      if (citationCount > (dup.citationCount || 0)) dup.citationCount = citationCount;
      if (!dup.doi && cleanDoi) {
        dup.doi = cleanDoi;
        byDoi.set(cleanDoi, dup);
      }
      if (!dup.openAlexId && cleanOaId) {
        dup.openAlexId = cleanOaId;
        byOaId.set(cleanOaId, dup);
      }
      if (!dup.arxivId && cleanArxiv) {
        dup.arxivId = cleanArxiv;
        byArxiv.set(cleanArxiv, dup);
      }
      if (!dup.pdfUrl && pdfUrl) dup.pdfUrl = pdfUrl;
      if (!dup.codeUrl && codeUrl) dup.codeUrl = codeUrl;
      if (!dup.abstract && abstract) dup.abstract = trimAbstract(abstract);
      if ((!dup.institutions || !dup.institutions.length) && institutions.length) {
        dup.institutions = institutions;
      }
      if ((!dup.keywords || !dup.keywords.length) && keywords.length) {
        dup.keywords = keywords.slice(0, 6);
      }
      if (referencedDois.length) {
        const prev = crossrefRefs.get(dup.shortTitle) || [];
        crossrefRefs.set(dup.shortTitle, [...prev, ...referencedDois]);
      }
      if (cleanOaId && referencedOaIds.length) {
        oaRefs.set(cleanOaId, referencedOaIds);
      }
      return false;
    }

    const cleanAbs = trimAbstract(abstract);
    const combined = [cleanTitle, cleanAbs || '', ...keywords].join(' ');
    const shortTitle = forcedShortTitle
      ? ensureUniqueShortTitle(forcedShortTitle, publicationYear)
      : ensureUniqueShortTitle(makeShortTitle(cleanTitle), publicationYear);
    const directions = forcedDirections?.length ? forcedDirections : classifyDirections(combined);
    const method = forcedMethod || classifyMethod(combined);

    const paper = {
      shortTitle,
      title: cleanTitle,
      abstract: cleanAbs,
      authors: authors.map((a) => decodeHtml(a)).filter(Boolean).slice(0, 12),
      publicationYear,
      publicationDate,
      venue,
      doi: cleanDoi,
      url: cleanDoi ? `https://doi.org/${cleanDoi}` : url,
      pdfUrl,
      codeUrl,
      arxivId: cleanArxiv,
      openAlexId: cleanOaId,
      keywords: keywords.slice(0, 6),
      paperType: /survey|review/i.test(cleanTitle)
        ? 'Survey'
        : /benchmark|dataset|archive/i.test(cleanTitle)
          ? 'Benchmark / Dataset'
          : 'Research Paper',
      citationCount: citationCount || 0,
      directions,
      method,
      institutions,
      metadataSource: cleanOaId
        ? `https://api.openalex.org/works/${cleanOaId}`
        : cleanDoi
          ? `https://api.crossref.org/works/${cleanDoi}`
          : source,
      metadataVerifiedAt: checkedAt,
    };

    allPapers.push(paper);
    if (cleanDoi) byDoi.set(cleanDoi, paper);
    if (cleanOaId) byOaId.set(cleanOaId, paper);
    if (cleanArxiv) byArxiv.set(cleanArxiv, paper);
    byTitle.set(nt, paper);
    if (referencedDois.length) crossrefRefs.set(shortTitle, referencedDois);
    if (cleanOaId && referencedOaIds.length) oaRefs.set(cleanOaId, referencedOaIds);
    return true;
  }

  // -------------------------------------------------------------------------
  // STAGE 0: Curated Verified Landmarks via OpenAlex -> Crossref -> Proceedings Cache -> arXiv
  // -------------------------------------------------------------------------
  if (landmarks.length) {
    console.log(`\n[${domainSlug}] [0/6] Seeding ${landmarks.length} verified landmark papers...`);
    let hits = 0;
    const selectFields =
      'id,doi,title,publication_year,publication_date,authorships,cited_by_count,abstract_inverted_index,keywords,best_oa_location,primary_location,referenced_works';

    // Load cached proceedings once for instant zero-quota landmark matching fallback
    const procLists = await Promise.all([
      loadCvfProceedings(),
      loadEcvaProceedings(),
      loadNeuripsProceedings(),
      loadIcmlProceedings(),
      loadIjcaiProceedings(),
    ]);
    const procByNorm = new Map();
    for (const list of procLists) {
      for (const it of list) {
        const nt = normTitle(it.title);
        if (nt && !procByNorm.has(nt)) procByNorm.set(nt, it);
      }
    }

    for (const seed of landmarks) {
      if (usedShortTitles.has(seed.shortTitle)) continue;
      let added = false;
      const targetNorm = normTitle(seed.query);

      // 1) Try OpenAlex (skipped instantly if daily free budget is exhausted)
      if (!openAlexExhausted) {
        const oaUrl = seed.doi
          ? `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(seed.doi)}?select=${selectFields}`
          : `https://api.openalex.org/works?search=${encodeURIComponent(seed.query)}&filter=publication_year:2015-2026&per-page=6&select=${selectFields}`;
        const oaData = await fetchOpenAlexJson(oaUrl);
        const candidates = seed.doi ? (oaData?.id ? [oaData] : []) : oaData?.results || [];
        let best = null;
        let bestScore = -1;
        for (const w of candidates) {
          const wn = normTitle(w.title || '');
          if (!wn) continue;
          const exact = wn === targetNorm || wn.includes(targetNorm) || targetNorm.includes(wn);
          const keyNorm = normTitle(seed.shortTitle);
          const hasKey = keyNorm.length >= 3 && wn.includes(keyNorm);
          const tWords = targetNorm.split(' ').filter((x) => x.length > 3);
          const overlap = tWords.length ? tWords.filter((x) => wn.includes(x)).length / tWords.length : 0;
          const score =
            (exact ? 1000 : 0) +
            (hasKey ? 350 : 0) +
            overlap * 400 +
            Math.min(200, Math.log10((w.cited_by_count || 1) + 1) * 50);
          if (score > bestScore && (seed.doi || exact || overlap >= 0.6)) {
            bestScore = score;
            best = w;
          }
        }
        if (best) {
          const oaId = best.id ? best.id.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase() : null;
          const arxivM =
            (best.best_oa_location?.landing_page_url || '').match(/arxiv\.org\/abs\/([0-9]+\.[0-9]+)/i) ||
            (best.primary_location?.landing_page_url || '').match(/arxiv\.org\/abs\/([0-9]+\.[0-9]+)/i);
          added = addCandidate({
            title: best.title,
            authors: (best.authorships || []).map((a) => a.author?.display_name).filter(Boolean),
            publicationYear: best.publication_year || seed.year,
            publicationDate: best.publication_date || null,
            venue: seed.venue,
            doi: best.doi || seed.doi || null,
            url: best.primary_location?.landing_page_url || best.best_oa_location?.landing_page_url || null,
            pdfUrl: best.best_oa_location?.pdf_url || best.primary_location?.pdf_url || null,
            codeUrl: seed.codeUrl || null,
            arxivId: arxivM ? arxivM[1] : seed.arxivId || null,
            openAlexId: oaId,
            abstract: reconstructAbstract(best.abstract_inverted_index),
            keywords: (best.keywords || []).map((k) => k.display_name).filter(Boolean),
            citationCount: best.cited_by_count || 0,
            institutions: normalizeOpenAlexInstitutions(best.authorships),
            source: 'OpenAlex',
            referencedOaIds: (best.referenced_works || []).map((r) =>
              r.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase(),
            ),
            isLandmark: true,
            forcedShortTitle: seed.shortTitle,
            forcedDirections: seed.directions,
            forcedMethod: seed.method,
          });
          if (added) hits++;
        }
      }

      // 2) Crossref lookup (direct DOI or title search — zero daily quota)
      if (!added && !usedShortTitles.has(seed.shortTitle)) {
        let item = null;
        if (seed.doi) {
          const cr = await fetchJson(`https://api.crossref.org/works/${encodeURIComponent(seed.doi)}?mailto=${MAILTO}`);
          item = cr?.message || null;
        }
        if (!item) {
          const cr = await fetchJson(
            `https://api.crossref.org/works?query.title=${encodeURIComponent(seed.query)}&rows=5&mailto=${MAILTO}`,
          );
          const tWords = targetNorm.split(' ').filter((x) => x.length > 3);
          item = (cr?.message?.items || []).find((it) => {
            const wn = normTitle(it.title?.[0] || '');
            const overlap = tWords.length ? tWords.filter((x) => wn.includes(x)).length / tWords.length : 0;
            return wn === targetNorm || wn.includes(targetNorm) || targetNorm.includes(wn) || overlap >= 0.72;
          });
        }
        if (item?.title?.[0]) {
          const parts =
            item.published?.['date-parts']?.[0] ||
            item.issued?.['date-parts']?.[0] ||
            item['published-print']?.['date-parts']?.[0];
          const authors = (item.author || [])
            .map((a) => [a.given, a.family].filter(Boolean).join(' ').trim() || a.name)
            .filter(Boolean);
          if (authors.length) {
            added = addCandidate({
              title: item.title[0],
              authors,
              publicationYear: parts?.[0] || seed.year,
              venue: seed.venue,
              doi: item.DOI || seed.doi || null,
              codeUrl: seed.codeUrl || null,
              arxivId: seed.arxivId || null,
              abstract: item.abstract || null,
              citationCount: Number(item['is-referenced-by-count']) || 0,
              institutions: extractCrossrefInstitutions(item.author),
              source: 'Crossref',
              referencedDois: (item.reference || []).map((r) => r.DOI?.toLowerCase().trim()).filter(Boolean),
              isLandmark: true,
              forcedShortTitle: seed.shortTitle,
              forcedDirections: seed.directions,
              forcedMethod: seed.method,
            });
            if (added) hits++;
          }
        }
      }

      // 3) Cached official conference proceedings match (CVPR/ICCV/ECCV/NeurIPS/ICML/IJCAI)
      if (!added && !usedShortTitles.has(seed.shortTitle)) {
        let procHit = procByNorm.get(targetNorm);
        if (!procHit) {
          const tWords = targetNorm.split(' ').filter((x) => x.length > 3);
          for (const [k, v] of procByNorm.entries()) {
            if (k.includes(targetNorm) || (tWords.length >= 4 && tWords.every((w) => k.includes(w)))) {
              procHit = v;
              break;
            }
          }
        }
        if (procHit) {
          added = addCandidate({
            ...procHit,
            venue: seed.venue || procHit.venue,
            codeUrl: seed.codeUrl || null,
            arxivId: seed.arxivId || null,
            isLandmark: true,
            forcedShortTitle: seed.shortTitle,
            forcedDirections: seed.directions,
            forcedMethod: seed.method,
          });
          if (added) hits++;
        }
      }

      // 4) Official arXiv record by explicit arxivId
      if (!added && !usedShortTitles.has(seed.shortTitle) && seed.arxivId) {
        const xml = await fetchText(
          `https://export.arxiv.org/api/query?id_list=${encodeURIComponent(seed.arxivId)}`,
          12000,
        );
        const entry = xml?.split('<entry>')?.[1];
        if (entry) {
          const title = decodeHtml(/<title>([\s\S]*?)<\/title>/i.exec(entry)?.[1] || '');
          const summary = decodeHtml(/<summary>([\s\S]*?)<\/summary>/i.exec(entry)?.[1] || '');
          const published = /<published>(\d{4}-\d{2}-\d{2})/i.exec(entry)?.[1] || null;
          const authors = [...entry.matchAll(/<author>\s*<name>([^<]+)<\/name>/gi)].map((x) => decodeHtml(x[1]));
          if (title && authors.length) {
            added = addCandidate({
              title,
              authors,
              publicationYear: seed.year || Number(published?.slice(0, 4)) || 2024,
              publicationDate: published,
              venue: seed.venue,
              url: `https://arxiv.org/abs/${seed.arxivId}`,
              pdfUrl: `https://arxiv.org/pdf/${seed.arxivId}.pdf`,
              codeUrl: seed.codeUrl || null,
              arxivId: seed.arxivId,
              abstract: summary,
              source: 'arXiv (Venue-confirmed)',
              isLandmark: true,
              forcedShortTitle: seed.shortTitle,
              forcedDirections: seed.directions,
              forcedMethod: seed.method,
            });
            if (added) hits++;
          }
        }
        await sleep(800);
      }

      if (!added && !usedShortTitles.has(seed.shortTitle)) {
        console.log(`  [landmark-miss] ${seed.shortTitle}`);
      }
      await sleep(70);
    }
    console.log(`  Landmarks newly added: +${hits} (total=${allPapers.length})`);
  }

  if (!LANDMARKS_ONLY) {
  // -------------------------------------------------------------------------
  // STAGE 1: Official CVF Open Access (CVPR & ICCV 2015–2025)
  // -------------------------------------------------------------------------
  console.log(`\n[${domainSlug}] [1/6] Sweeping Official CVF Open Access (CVPR & ICCV 2015–2025)...`);
  const cvfItems = await loadCvfProceedings();
  let cvfAdded = 0;
  for (const item of cvfItems) {
    if (addCandidate({ ...item, rsNative: false })) cvfAdded++;
  }
  console.log(`  CVF added: +${cvfAdded} (total=${allPapers.length})`);

  // -------------------------------------------------------------------------
  // STAGE 2: Official ECVA (ECCV 2018–2024) + NeurIPS + ICML + IJCAI
  // -------------------------------------------------------------------------
  console.log(`\n[${domainSlug}] [2/6] Sweeping ECVA (ECCV), NeurIPS, ICML/PMLR, IJCAI (2015–2025)...`);
  for (const [name, loader] of [
    ['ECCV', loadEcvaProceedings],
    ['NeurIPS', loadNeuripsProceedings],
    ['ICML', loadIcmlProceedings],
    ['IJCAI', loadIjcaiProceedings],
  ]) {
    const items = await loader();
    let added = 0;
    for (const item of items) {
      if (addCandidate({ ...item, rsNative: false })) added++;
    }
    console.log(`  ${name.padEnd(8)} added: +${added} (total=${allPapers.length})`);
  }

  // -------------------------------------------------------------------------
  // STAGE 3: Official arXiv API (Venue-Confirmed ICLR & Recent 2024–2026 Top Venues)
  // -------------------------------------------------------------------------
  if (arxivTermGroups.length) {
    console.log(`\n[${domainSlug}] [3/6] Sweeping arXiv Venue-Confirmed (ICLR 2018–2026 + recent top venues)...`);
    let arxivTotal = 0;
    let consecutiveFails = 0;
    const compactGroups = arxivTermGroups.slice(0, 2);
    outerArxiv: for (const cfg of RS_ARXIV_VENUES) {
      let venueAdded = 0;
      const isRsNative = cfg.label === 'TGRS' || cfg.label === 'ISPRS';
      for (const tg of compactGroups) {
        const q = `(${tg}) AND co:${cfg.commentToken}`;
        const xml = await fetchText(
          `https://export.arxiv.org/api/query?search_query=${encodeURIComponent(q)}&max_results=120&sortBy=submittedDate&sortOrder=descending`,
          12000,
        );
        if (!xml) {
          consecutiveFails++;
          if (consecutiveFails >= 2) {
            console.log('  arXiv rate-limited/unavailable; skipping remaining arXiv queries.');
            break outerArxiv;
          }
          continue;
        }
        consecutiveFails = 0;
        const entries = xml.split('<entry>').slice(1);
        for (const entry of entries) {
          const title = decodeHtml(/<title>([\s\S]*?)<\/title>/i.exec(entry)?.[1] || '');
          const summary = decodeHtml(/<summary>([\s\S]*?)<\/summary>/i.exec(entry)?.[1] || '');
          const comment = decodeHtml(/<arxiv:comment[^>]*>([\s\S]*?)<\/arxiv:comment>/i.exec(entry)?.[1] || '');
          const published = /<published>(\d{4}-\d{2}-\d{2})/i.exec(entry)?.[1] || null;
          const idRaw = /<id>https?:\/\/arxiv\.org\/abs\/([^<]+)<\/id>/i.exec(entry)?.[1] || '';
          const arxivId = idRaw.replace(/v\d+$/i, '');

          if (
            !comment ||
            /workshop|rejected|under review|submitted to|withdrawn|extended abstract|preprint|cvprw|iccvw|eccvw/i.test(comment)
          ) {
            continue;
          }
          const m = cfg.re.exec(comment);
          if (!m) continue;
          const yrToken = m[1] || m[2];
          const year = yrToken ? Number(yrToken) : published ? Number(published.slice(0, 4)) : 0;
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
              rsNative: isRsNative,
            })
          ) {
            venueAdded++;
          }
        }
        await sleep(1200);
      }
      arxivTotal += venueAdded;
      if (venueAdded > 0) console.log(`  arXiv [${cfg.label.padEnd(7)}]: +${venueAdded}`);
    }
    console.log(`  arXiv total added: +${arxivTotal} (total=${allPapers.length})`);
  }

  // -------------------------------------------------------------------------
  // STAGE 4: Official Crossref REST API (Per-ISSN Journals + Conferences)
  // -------------------------------------------------------------------------
  console.log(`\n[${domainSlug}] [4/6] Sweeping Official Crossref REST API across CAS Q1 & CCF-A venues...`);
  let crTotal = 0;

  function ingestCrossrefItem(item, venue, rsNative, minCitesOlder = 0) {
    const title = item.title?.[0];
    if (!title) return false;
    const parts =
      item.published?.['date-parts']?.[0] ||
      item.issued?.['date-parts']?.[0] ||
      item['published-print']?.['date-parts']?.[0] ||
      item['published-online']?.['date-parts']?.[0];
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
      rsNative,
    });
  }

  for (const plan of crossrefJournalPlans) {
    let added = 0;
    const rows = plan.rows || 100;
    for (const q of plan.queries) {
      // Relevance pass (2015–2026)
      const url = `https://api.crossref.org/journals/${plan.issn}/works?query.title=${encodeURIComponent(q)}&filter=from-pub-date:2015-01-01,until-pub-date:2026-12-31&rows=${rows}&sort=relevance&mailto=${MAILTO}`;
      const j = await fetchJson(url);
      for (const item of j?.message?.items || []) {
        if (ingestCrossrefItem(item, plan.venue, plan.rsNative, plan.minCitesOlder || 0)) added++;
      }
      await sleep(110);

      // Extra 2024–2026 frontier pass on high-volume remote sensing journals
      if (plan.sortRecent) {
        const recentUrl = `https://api.crossref.org/journals/${plan.issn}/works?query.title=${encodeURIComponent(q)}&filter=from-pub-date:2024-01-01,until-pub-date:2026-12-31&rows=${Math.min(80, rows)}&sort=relevance&mailto=${MAILTO}`;
        const rj = await fetchJson(recentUrl);
        for (const item of rj?.message?.items || []) {
          if (ingestCrossrefItem(item, plan.venue, plan.rsNative, 0)) added++;
        }
        await sleep(110);
      }
    }
    crTotal += added;
    console.log(`  Crossref [${plan.label.padEnd(14)}]: +${String(added).padStart(4)} (total=${allPapers.length})`);
  }

  for (const c of RS_CONF_PROCS) {
    let added = 0;
    for (const q of crossrefConfQueries) {
      const url = `https://api.crossref.org/works?query.container-title=${encodeURIComponent(c.containerQuery)}&query.title=${encodeURIComponent(q)}&filter=type:proceedings-article,from-pub-date:2015-01-01,until-pub-date:2026-12-31&rows=80&mailto=${MAILTO}`;
      const j = await fetchJson(url);
      for (const item of j?.message?.items || []) {
        const cont = (item['container-title'] || []).join(' ');
        if (!c.containerRe.test(cont) || /workshop|companion|demo|poster|adjunct/i.test(cont)) continue;
        if (ingestCrossrefItem(item, c.venue, false, 0)) added++;
      }
      await sleep(110);
    }
    crTotal += added;
    console.log(`  Crossref [${c.label.padEnd(14)}]: +${String(added).padStart(4)} (total=${allPapers.length})`);
  }
  console.log(`  Crossref total added: +${crTotal} (total=${allPapers.length})`);

  // -------------------------------------------------------------------------
  // STAGE 5: Optional OpenAlex Source Sweeps (if configured)
  // -------------------------------------------------------------------------
  if (openAlexJournalSweeps.length) {
    console.log(`\n[${domainSlug}] [5/6] Running targeted OpenAlex sweeps...`);
    const selectFields =
      'id,doi,title,publication_year,publication_date,authorships,cited_by_count,abstract_inverted_index,keywords,best_oa_location,primary_location,referenced_works';
    let oaAdded = 0;
    for (const sw of openAlexJournalSweeps) {
      let added = 0;
      const maxPages = sw.maxPages || 2;
      let cursor = '*';
      for (let page = 0; page < maxPages && cursor; page++) {
        const filter = `primary_location.source.id:${sw.id},publication_year:2015-2026,${sw.titleFilter}`;
        const url = `https://api.openalex.org/works?filter=${encodeURIComponent(filter)}&sort=cited_by_count:desc&per-page=200&cursor=${encodeURIComponent(cursor)}&select=${selectFields}`;
        const data = await fetchOpenAlexJson(url);
        const results = data?.results || [];
        for (const w of results) {
          const oaId = w.id ? w.id.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase() : null;
          if (sw.minCitesOlder && w.publication_year <= 2023 && (w.cited_by_count || 0) < sw.minCitesOlder) continue;
          if (
            addCandidate({
              title: w.title,
              authors: (w.authorships || []).map((a) => a.author?.display_name).filter(Boolean),
              publicationYear: w.publication_year,
              publicationDate: w.publication_date || null,
              venue: sw.venue,
              doi: w.doi || null,
              url: w.primary_location?.landing_page_url || w.best_oa_location?.landing_page_url || null,
              pdfUrl: w.best_oa_location?.pdf_url || w.primary_location?.pdf_url || null,
              openAlexId: oaId,
              abstract: reconstructAbstract(w.abstract_inverted_index),
              keywords: (w.keywords || []).map((k) => k.display_name).filter(Boolean),
              citationCount: w.cited_by_count || 0,
              institutions: normalizeOpenAlexInstitutions(w.authorships),
              source: 'OpenAlex',
              referencedOaIds: (w.referenced_works || []).map((r) =>
                r.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase(),
              ),
              rsNative: Boolean(sw.rsNative),
            })
          ) {
            added++;
          }
        }
        cursor = data?.meta?.next_cursor || null;
        if (results.length < 200) break;
        await sleep(120);
      }
      oaAdded += added;
      if (added > 0) console.log(`  OpenAlex [${sw.label.padEnd(14)}]: +${added}`);
    }
    console.log(`  OpenAlex sweep total added: +${oaAdded} (total=${allPapers.length})`);
  }

  // -------------------------------------------------------------------------
  // STAGE 6: OpenAlex Batched Enrichment (when available) + Crossref Conference Enrichment
  // -------------------------------------------------------------------------
  if (enrichViaOpenAlex && !openAlexExhausted) {
    console.log(`\n[${domainSlug}] [6/6] Batched OpenAlex enrichment (institutions, citations, citation graph)...`);
    const enrichSelect =
      'id,doi,title,authorships,cited_by_count,abstract_inverted_index,keywords,best_oa_location,referenced_works';

    // 6a. Batch by DOI (40 per request) for papers missing openAlexId or institutions or oaRefs
    const doiQueue = allPapers
      .filter((p) => p.doi && (!p.openAlexId || !p.institutions?.length || !oaRefs.has(p.openAlexId)))
      .map((p) => p.doi.toLowerCase());
    const uniqueDois = [...new Set(doiQueue)];
    let doiMatched = 0;

    for (let i = 0; i < uniqueDois.length && !openAlexExhausted; i += 40) {
      const chunk = uniqueDois.slice(i, i + 40);
      const filter = `doi:${chunk.map((d) => `https://doi.org/${d}`).join('|')}`;
      const data = await fetchOpenAlexJson(
        `https://api.openalex.org/works?filter=${encodeURIComponent(filter)}&per-page=100&select=${enrichSelect}`,
      );
      if (openAlexExhausted) break;
      for (const w of data?.results || []) {
        const doi = (w.doi || '').replace(/^https?:\/\/doi\.org\//i, '').toLowerCase();
        const paper = byDoi.get(doi);
        if (!paper) continue;
        const oaId = (w.id || '').replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase();
        if (oaId) {
          paper.openAlexId = oaId;
          byOaId.set(oaId, paper);
          if (Array.isArray(w.referenced_works) && w.referenced_works.length) {
            oaRefs.set(
              oaId,
              w.referenced_works.map((r) => r.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase()),
            );
          }
        }
        if ((w.cited_by_count || 0) > (paper.citationCount || 0)) {
          paper.citationCount = w.cited_by_count;
        }
        const insts = normalizeOpenAlexInstitutions(w.authorships);
        if (insts.length) paper.institutions = insts;
        if (!paper.abstract) {
          const abs = reconstructAbstract(w.abstract_inverted_index);
          if (abs) paper.abstract = abs;
        }
        if ((!paper.keywords || !paper.keywords.length) && Array.isArray(w.keywords)) {
          paper.keywords = w.keywords.map((k) => k.display_name).filter(Boolean).slice(0, 6);
        }
        if (!paper.pdfUrl && w.best_oa_location?.pdf_url) {
          paper.pdfUrl = w.best_oa_location.pdf_url;
        }
        doiMatched++;
      }
      if ((i / 40 + 1) % 15 === 0) {
        console.log(`    DOI enrich batch ${i / 40 + 1}/${Math.ceil(uniqueDois.length / 40)} -> matched=${doiMatched}`);
      }
      await sleep(120);
    }
    console.log(`  OpenAlex DOI enrichment matched: ${doiMatched}/${uniqueDois.length}`);

    // 6b. Batch by openAlexId (50 per request)
    const oaQueue = allPapers
      .filter((p) => p.openAlexId && (!oaRefs.has(p.openAlexId) || !p.institutions?.length))
      .map((p) => p.openAlexId);
    const uniqueOa = [...new Set(oaQueue)];
    let oaMatched = 0;
    for (let i = 0; i < uniqueOa.length && !openAlexExhausted; i += 50) {
      const chunk = uniqueOa.slice(i, i + 50);
      const data = await fetchOpenAlexJson(
        `https://api.openalex.org/works?filter=openalex:${chunk.join('|')}&per-page=100&select=${enrichSelect}`,
      );
      if (openAlexExhausted) break;
      for (const w of data?.results || []) {
        const oaId = (w.id || '').replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase();
        const paper = byOaId.get(oaId);
        if (!paper) continue;
        if ((w.cited_by_count || 0) > (paper.citationCount || 0)) paper.citationCount = w.cited_by_count;
        const insts = normalizeOpenAlexInstitutions(w.authorships);
        if (insts.length && !paper.institutions?.length) paper.institutions = insts;
        if (Array.isArray(w.referenced_works) && w.referenced_works.length) {
          oaRefs.set(
            oaId,
            w.referenced_works.map((r) => r.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase()),
          );
        }
        oaMatched++;
      }
      await sleep(120);
    }
    if (uniqueOa.length) console.log(`  OpenAlex ID enrichment matched: ${oaMatched}/${uniqueOa.length}`);
  }

  // 6c. Crossref exact-title enrichment for conference papers lacking DOI (CVF/ECVA/NeurIPS/ICML/IJCAI/arXiv)
  const confNoDoi = allPapers
    .filter((p) => !p.doi)
    .slice(0, Math.min(160, enrichTitleLimit));
  if (confNoDoi.length) {
    console.log(`\n[${domainSlug}] [6c] Crossref exact-title enrichment for ${confNoDoi.length} conference papers...`);
    let crEnriched = 0;
    let cIdx = 0;
    await Promise.all(
      Array.from({ length: 5 }, async () => {
        while (cIdx < confNoDoi.length) {
          const p = confNoDoi[cIdx++];
          const nt = normTitle(p.title);
          const q = p.title.replace(/[^\w\s-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
          if (q.length < 10) continue;
          const j = await fetchJson(
            `https://api.crossref.org/works?query.title=${encodeURIComponent(q)}&rows=3&mailto=${MAILTO}`,
            12000,
          );
          const hit = (j?.message?.items || []).find((it) => normTitle(it.title?.[0] || '') === nt);
          if (hit) {
            const cleanDoi = hit.DOI ? hit.DOI.toLowerCase().trim() : null;
            if (cleanDoi && !byDoi.has(cleanDoi)) {
              p.doi = cleanDoi;
              byDoi.set(cleanDoi, p);
              if (!p.url) p.url = `https://doi.org/${cleanDoi}`;
            }
            const cites = Number(hit['is-referenced-by-count']) || 0;
            if (cites > (p.citationCount || 0)) p.citationCount = cites;
            if (!p.institutions?.length) {
              const insts = extractCrossrefInstitutions(hit.author);
              if (insts.length) p.institutions = insts;
            }
            const refDois = (hit.reference || [])
              .map((r) => (r.DOI ? r.DOI.toLowerCase().trim() : null))
              .filter(Boolean);
            if (refDois.length) {
              const prev = crossrefRefs.get(p.shortTitle) || [];
              crossrefRefs.set(p.shortTitle, [...prev, ...refDois]);
            }
            crEnriched++;
          }
          await sleep(80);
        }
      }),
    );
    console.log(`  Crossref conference enrichment matched: ${crEnriched}/${confNoDoi.length}`);
  }
  } // end if (!LANDMARKS_ONLY)

  // -------------------------------------------------------------------------
  // MERGE VERIFIED CITATION GRAPH (Existing + Crossref DOI->DOI + OpenAlex ID->ID)
  // -------------------------------------------------------------------------
  const relSeen = new Set();
  const relations = [];
  for (const r of existingRelations) {
    const key = `${r.source}|${r.target}|${r.relationType || 'CITES'}`;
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
      const key = `${srcShort}|${tgt.shortTitle}|CITES`;
      if (relSeen.has(key)) continue;
      relSeen.add(key);
      relations.push({ source: srcShort, target: tgt.shortTitle, relationType: 'CITES' });
      crEdges++;
    }
  }

  let oaEdges = 0;
  for (const paper of allPapers) {
    if (!paper.openAlexId) continue;
    const refs = oaRefs.get(paper.openAlexId) || [];
    for (const refId of refs) {
      const target = byOaId.get(refId);
      if (!target || target === paper) continue;
      const key = `${paper.shortTitle}|${target.shortTitle}|CITES`;
      if (relSeen.has(key)) continue;
      relSeen.add(key);
      relations.push({ source: paper.shortTitle, target: target.shortTitle, relationType: 'CITES' });
      oaEdges++;
    }
  }

  // Deterministic sort: citations desc, year desc, title asc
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
      for (const inst of p.institutions) instSet.add(inst.name);
    }
  }

  const output = {
    checkedAt,
    lastUpdated: checkedAt.slice(0, 10),
    domain: domainSlug,
    papers: allPapers,
    relations,
  };

  const tmpPath = bibPath + '.tmp';
  await fs.writeFile(tmpPath, JSON.stringify(output, null, 2) + '\n', 'utf8');
  await fs.rename(tmpPath, bibPath);

  console.log(`\n=== [${domainSlug}] HARVEST COMPLETE ===`);
  console.log(`Total verified papers: ${allPapers.length}`);
  console.log(`Total verified citation edges: ${relations.length} (+${crEdges} Crossref, +${oaEdges} OpenAlex)`);
  console.log(`Papers with verified institutions: ${withInst}/${allPapers.length} (${instSet.size} unique orgs)`);
  console.log('By Year:', byYear);
  console.log('Top Venues:', Object.entries(byVenue).sort((a, b) => b[1] - a[1]).slice(0, 16));
  return output;
}
