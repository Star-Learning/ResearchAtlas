import { readFile, writeFile, rename } from 'node:fs/promises'

const root = new URL('../prisma/fixtures/', import.meta.url)
const sources = JSON.parse(await readFile(new URL('sources.json', root), 'utf8'))
const checkedAt = new Date().toISOString()
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const unescape = text =>
  text
    .replaceAll('&amp;', '&')
    .replaceAll('&#39;', "'")
    .replaceAll('&#x27;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
const clean = text => unescape(text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim())
const tokens = title => new Set(title.toLowerCase().match(/[\p{L}\d]+/gu) ?? [])

async function load(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const result = await fetch(url, {
        signal: AbortSignal.timeout(18000),
        headers: { 'user-agent': 'ResearchAtlas/1.0 (bibliographic seed verification)' },
      })
      if (result.ok) return result
      if (result.status < 500 && result.status !== 429) throw new Error('HTTP ' + result.status)
    } catch (error) {
      if (attempt === 2) throw error
    }
    await sleep(1000 * (attempt + 1))
  }
  throw new Error('Source unavailable ' + url)
}

function meta(html, name) {
  return [...html.matchAll(/<meta\s+name=["']([^"']+)["']\s+content="([^"]*)"[^>]*>/gi)]
    .filter(m => m[1] === name)
    .map(m => clean(m[2]))
}

function author(value) {
  const [family, given] = value.split(', ')
  return given ? given + ' ' + family : family
}

function reconstructAbstract(inverted) {
  if (!inverted || typeof inverted !== 'object') return null
  const words = []
  for (const [word, positions] of Object.entries(inverted)) {
    if (!Array.isArray(positions)) continue
    for (const pos of positions) words[pos] = word
  }
  const text = words.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
  return text.length > 40 ? text : null
}

function extractHtmlAbstract(html) {
  const cvf = /<div\s+id=["']abstract["'][^>]*>([\s\S]*?)<\/div>/i.exec(html)
  if (cvf) {
    const t = clean(cvf[1])
    if (t.length > 40) return t
  }
  const nips = /<h4>\s*Abstract\s*<\/h4>\s*<p[^>]*>([\s\S]*?)<\/p>/i.exec(html)
  if (nips) {
    const t = clean(nips[1])
    if (t.length > 40) return t
  }
  const arxiv = /<blockquote\s+class=["']abstract[^"']*["'][^>]*>([\s\S]*?)<\/blockquote>/i.exec(html)
  if (arxiv) {
    const t = clean(arxiv[1]).replace(/^Abstract:\s*/i, '')
    if (t.length > 40) return t
  }
  const metaDesc = meta(html, 'citation_abstract')[0] || meta(html, 'description')[0]
  if (metaDesc && metaDesc.length > 80) return metaDesc
  return null
}

async function fetchOpenAlex(paper) {
  const urls = []
  if (paper.doi) {
    urls.push('https://api.openalex.org/works/https://doi.org/' + encodeURIComponent(paper.doi))
  }
  urls.push(
    'https://api.openalex.org/works?search=' +
      encodeURIComponent(paper.title) +
      '&per-page=3&select=id,doi,title,publication_year,cited_by_count,abstract_inverted_index,keywords,concepts,primary_topic',
  )
  const target = tokens(paper.title)
  for (const u of urls) {
    try {
      const res = await load(u)
      const data = await res.json()
      const candidates = Array.isArray(data.results) ? data.results : [data]
      for (const work of candidates) {
        if (!work?.title) continue
        const obs = tokens(work.title)
        const overlap = [...target].filter(t => obs.has(t)).length / Math.max(1, target.size)
        if (overlap >= 0.78 || (paper.doi && work.doi?.toLowerCase().endsWith(paper.doi.toLowerCase()))) {
          const abstract = reconstructAbstract(work.abstract_inverted_index)
          const rawKeywords = [
            ...(Array.isArray(work.keywords) ? work.keywords.map(k => k.display_name) : []),
            ...(Array.isArray(work.concepts)
              ? work.concepts.filter(c => (c.score ?? 0) >= 0.35 && (c.level ?? 0) >= 1).map(c => c.display_name)
              : []),
          ].filter(Boolean)
          const keywords = [...new Set(rawKeywords.map(k => k.trim()))].slice(0, 8)
          return {
            openAlexId: typeof work.id === 'string' ? work.id.replace(/^https?:\/\/openalex\.org\//i, '').toUpperCase() : null,
            citationCount: typeof work.cited_by_count === 'number' ? work.cited_by_count : null,
            abstract,
            keywords,
          }
        }
      }
    } catch {
      /* Continue to next OpenAlex query */
    }
  }
  return null
}

async function verifyCodeUrl(url) {
  if (!url) return null
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
      headers: { 'user-agent': 'ResearchAtlas/1.0 (code repo verification)' },
    })
    if (res.ok) return url
    const getRes = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
      headers: { 'user-agent': 'ResearchAtlas/1.0 (code repo verification)' },
    })
    await getRes.body?.cancel()
    return getRes.ok ? url : null
  } catch {
    return null
  }
}

async function readPaper([shortTitle, locator, directions, method, arxivHint, codeHint]) {
  const source = locator.startsWith('10.') ? 'https://api.crossref.org/works/' + locator : locator
  const result = await load(source)
  let paper,
    references = []
  if (locator.startsWith('10.')) {
    const { message: w } = await result.json()
    const parts = (w['published-print'] || w.published || w.issued)['date-parts'][0]
    const crAbstract = typeof w.abstract === 'string' ? clean(w.abstract).replace(/^Abstract\s*/i, '') : null
    paper = {
      title: clean(w.title[0]),
      authors: w.author.map(a => [a.given, a.family || a.name].filter(Boolean).join(' ')),
      publicationYear: parts[0],
      publicationDate:
        parts.length === 3 ? parts.map((n, i) => String(n).padStart(i === 0 ? 4 : 2, '0')).join('-') : null,
      venue: clean(w['container-title'][0]),
      doi: w.DOI.toLowerCase(),
      paperType: w.type,
      citationCount: w['is-referenced-by-count'] ?? null,
      abstract: crAbstract && crAbstract.length > 40 ? crAbstract : null,
      keywords: Array.isArray(w.subject) ? w.subject.slice(0, 6) : [],
    }
    references = (w.reference ?? []).filter(r => r.DOI).map(r => ({ doi: r.DOI.toLowerCase(), key: r.key || null }))
  } else {
    const html = await result.text()
    const date = meta(html, 'citation_publication_date')[0]
    const year = Number(date?.slice(0, 4))
    paper = {
      title: meta(html, 'citation_title')[0],
      authors: meta(html, 'citation_author').map(author),
      publicationYear: year,
      publicationDate: /^\d{4}-\d\d-\d\d$/.test(date) ? date : null,
      venue: meta(html, 'citation_conference_title')[0] || meta(html, 'citation_journal_title')[0],
      paperType: 'proceedings-article',
      pdfUrl: meta(html, 'citation_pdf_url')[0] || null,
      abstract: extractHtmlAbstract(html),
      keywords: [],
    }
  }
  if (!paper.title || !paper.authors.length || !paper.publicationYear || !paper.venue) {
    throw new Error('Incomplete bibliographic record ' + source)
  }
  if (arxivHint) {
    try {
      const html = await (await load('https://arxiv.org/abs/' + arxivHint)).text()
      const arxivTitle = meta(html, 'citation_title')[0] || ''
      const target = tokens(paper.title),
        observed = tokens(arxivTitle)
      if ([...target].filter(t => observed.has(t)).length / target.size >= 0.78) {
        const dateMatch =
          /Submitted on (\d{1,2} [A-Za-z]{3} \d{4})/.exec(html) ??
          /\[v1\][^<]{0,60}?(\d{1,2} [A-Za-z]{3} \d{4})/.exec(html)
        paper.arxivId = arxivHint
        if (dateMatch) paper.preprintDate = new Date(dateMatch[1] + ' UTC').toISOString().slice(0, 10)
        if (!paper.pdfUrl) paper.pdfUrl = 'https://arxiv.org/pdf/' + arxivHint + '.pdf'
        if (!paper.abstract) paper.abstract = extractHtmlAbstract(html)
      }
    } catch {
      /* Optional preprint data stays unknown. */
    }
  }
  const oa = await fetchOpenAlex(paper)
  if (oa) {
    if (oa.openAlexId) paper.openAlexId = oa.openAlexId
    if ((paper.citationCount == null || paper.citationCount === 0) && oa.citationCount != null) {
      paper.citationCount = oa.citationCount
    }
    if (!paper.abstract && oa.abstract) paper.abstract = oa.abstract
    if (oa.keywords?.length) {
      paper.keywords = [...new Set([...(paper.keywords || []), ...oa.keywords])].slice(0, 8)
    }
  }
  if (codeHint) {
    const verifiedCode = await verifyCodeUrl(codeHint)
    if (verifiedCode) paper.codeUrl = verifiedCode
    else console.warn('  [warn] Unreachable codeUrl omitted for', shortTitle, codeHint)
  }
  if (!paper.abstract) delete paper.abstract
  if (!paper.keywords?.length) delete paper.keywords
  if (!paper.pdfUrl) delete paper.pdfUrl
  return {
    ...paper,
    shortTitle,
    metadataSource: source,
    url: paper.doi ? 'https://doi.org/' + paper.doi : source,
    metadataVerifiedAt: checkedAt,
    directions: directions.split('|'),
    method,
    references,
  }
}

const queue = [...sources],
  papers = []
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const source = queue.shift()
      const paper = await readPaper(source)
      console.log(
        paper.shortTitle.padEnd(18),
        paper.publicationYear,
        'abs:' + (paper.abstract ? 'Y' : 'N'),
        'kw:' + (paper.keywords?.length ?? 0),
        'code:' + (paper.codeUrl ? 'Y' : 'N'),
        'cit:' + (paper.citationCount ?? '-'),
      )
      papers.push(paper)
      await sleep(250)
    }
  }),
)

const byDoi = new Map(papers.filter(p => p.doi).map(p => [p.doi, p.shortTitle]))
const relations = []
for (const paper of papers) {
  for (const r of paper.references) {
    if (!byDoi.has(r.doi) || r.doi === paper.doi) continue
    relations.push({
      source: paper.shortTitle,
      target: byDoi.get(r.doi),
      relationType: 'CITES',
      evidence:
        'Publisher-deposited bibliography lists DOI ' +
        r.doi +
        (r.key ? ' in reference ' + r.key : '') +
        '.',
      evidenceSource: paper.metadataSource,
      referenceDoi: r.doi,
    })
  }
  delete paper.references
}

papers.sort((a, b) => a.publicationYear - b.publicationYear || a.title.localeCompare(b.title))
const filename = new URL('bibliography.json', root)
const tmp = new URL('bibliography.tmp', root)
await writeFile(tmp, JSON.stringify({ checkedAt, papers, relations }, null, 2) + '\n')
await rename(tmp, filename)
console.log(
  papers.length +
    ' sourced papers (' +
    papers.filter(p => p.abstract).length +
    ' with abstracts, ' +
    papers.filter(p => p.codeUrl).length +
    ' with code); ' +
    relations.length +
    ' reference-list links.',
)
