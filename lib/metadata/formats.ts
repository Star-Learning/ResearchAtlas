import { parse as readCSV } from 'csv-parse/sync'
import { stringify as writeCSV } from 'csv-stringify/sync'
import { Cite } from '@citation-js/core'
import '@citation-js/plugin-bibtex'

type Row = Record<string,unknown>
export interface Normalized {
  title:string; authors:string[]; publicationYear:number|null; doi:string|null; venue:string|null; url:string|null
  shortTitle:string|null; abstract:string|null; keywords:string[]; publicationDate:string|null; preprintDate:string|null
  arxivId:string|null; openAlexId:string|null; semanticScholarId:string|null; paperType:string|null
  citationCount:number|null; pdfUrl:string|null; codeUrl:string|null; metadataSource:string
}
export interface ImportRow { original:unknown; normalized:Normalized; skip?:boolean }
export type Status = 'READY'|'IMPORTED'|'SKIPPED'|'FAILED'|'DUPLICATE'
export interface PreviewRow extends ImportRow { status:Status; reason:string|null }
const text = (v:unknown) => typeof v === 'string' ? v.trim() || null : null
const strings = (v:unknown, sep:RegExp) => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(sep) : []).map(text).filter((s):s is string=>!!s)
const integer = (v:unknown) => v === undefined || v === null || v === '' ? null : Number.isInteger(Number(v)) ? Number(v) : -1
const day = (v:unknown) => text(v)?.replace(/T00:00:00(?:\.000)?Z$/, '') || null
const object = (v:unknown):Row => v !== null && typeof v === 'object' && !Array.isArray(v) ? v as Row : {}
export const normalizeDoi = (v:unknown) => text(v)?.replace(/^(?:(?:https?:\/\/)?(?:dx\.)?doi\.org\/|doi:\s*)/i,'').toLowerCase() || null
export const titleKey = (v:string) => v.trim().replace(/\s+/g,' ').toLowerCase()

export function normalize(input:unknown, source:string):Normalized {
  const row = object(input)
  return {
    title:text(row.title) || '', authors:strings(row.authors ?? row.author, /\s+and\s+|\s*[|;]\s*/i),
    publicationYear:integer(row.publicationYear ?? row.year), doi:normalizeDoi(row.doi ?? row.DOI),
    venue:text(row.venue ?? row.journal ?? row.booktitle), url:text(row.url ?? row.URL),
    shortTitle:text(row.shortTitle), abstract:text(row.abstract),keywords:strings(row.keywords, /[,;|]/),
    publicationDate:day(row.publicationDate),preprintDate:day(row.preprintDate),
    arxivId:text(row.arxivId)?.replace(/^(arxiv:\s*|https?:\/\/arxiv\.org\/abs\/)/i,'').replace(/v\d+$/,'') ?? null,
    openAlexId:text(row.openAlexId)?.replace(/^https?:\/\/openalex\.org\//i,'').toUpperCase() ?? null,
    semanticScholarId:text(row.semanticScholarId)?.toLowerCase() ?? null,paperType:text(row.paperType),
    citationCount:integer(row.citationCount),pdfUrl:text(row.pdfUrl),codeUrl:text(row.codeUrl),
    metadataSource:text(row.metadataSource) || source,
  }
}
export function validateNormalized(p:Normalized):string|null {
  if (!p.title || p.title.length>3000) return 'A title of 1–3,000 characters is required.'
  if (!p.metadataSource) return 'Record the metadata source.'
  if (p.publicationYear !== null && (p.publicationYear<1400 || p.publicationYear>new Date().getUTCFullYear()+1)) return 'Invalid publication year.'
  if (p.doi && !/^10\.\d{4,9}\/\S+$/i.test(p.doi)) return 'Invalid DOI.'
  if (p.citationCount !== null && (p.citationCount<0 || p.citationCount>2147483647)) return 'Invalid citation count.'
  for (const value of [p.url,p.pdfUrl,p.codeUrl]) {
    if (!value) continue
    try { const u = new URL(value); if (!['http:','https:'].includes(u.protocol)||u.username||u.password) return 'An HTTP(S) link is required.' }
    catch {return 'Malformed URL.'}
  }
  for (const value of [p.publicationDate,p.preprintDate]) {
    if (!value) continue
    const d = new Date(value+'T00:00:00Z')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(d.valueOf()) || d.toISOString().slice(0,10)!==value) return 'Invalid complete publication or preprint date.'
  }
  return null
}
function parseRIS(source:string):Row[] {
  const out:Row[]=[]
  let tags:Record<string,string[]>={},last=''
  for (const line of source.replace(/^\uFEFF/,'').split(/\r?\n/)) {
    const tag = /^([A-Z0-9]{2})\s{2}-\s?(.*)$/.exec(line)
    if (!tag) {
      if (last && line.trim()) { const list=tags[last]; list[list.length-1] += ' '+line.trim() }
      continue
    }
    if (tag[1] === 'ER') {out.push(tags); tags={};last='';continue}
    last=tag[1]; (tags[last]??=[]).push(tag[2].trim())
  }
  if (Object.keys(tags).length) out.push(tags)
  return out
}
export function parseImport(format:string,source:string):ImportRow[] {
  if (typeof source !== 'string' || Buffer.byteLength(source)>4*1024*1024) throw new Error('Import file exceeds 4 MiB.')
  source = source.replace(/^\uFEFF/,'')
  const type = format.toLowerCase()
  const entry = (raw:unknown,input:unknown=raw) => ({original:raw,normalized:normalize(input,'Local '+type.toUpperCase()+' import')})
  let rows:ImportRow[]
  if (type === 'json') {
    const decoded:unknown = JSON.parse(source)
    const values = Array.isArray(decoded) ? decoded : object(decoded).papers
    rows = Array.isArray(values) ? values.map(v=>entry(v)) : [entry(decoded)]
  } else if(type === 'csv') {
    const values:Row[] = readCSV(source,{columns:true,skip_empty_lines:true,bom:true,trim:true})
    rows = values.map(v=>entry(v))
  } else if(type === 'ris') {
    rows = parseRIS(source).map(v=>{
      const r = v as Record<string,string[]>, date = (r.PY || r.Y1 || r.DA)?.[0]
      const full = date?.match(/^(\d{4})[/.-](\d\d)[/.-](\d\d)(?:\/|$)/)
      return entry(r,{title:(r.TI || r.T1)?.[0],authors:r.AU||r.A1,year:date?.slice(0,4),publicationDate:full?.slice(1,4).join('-'),
        venue:(r.JO||r.JF||r.T2)?.[0],doi:r.DO?.[0],url:r.UR?.[0],abstract:r.AB?.[0],keywords:r.KW,paperType:r.TY?.[0]})
    })
  } else if(type === 'bibtex' || type === 'bib') {
    const csl = new Cite(source).data
    rows = csl.map(r => {
      const date = r.issued?.['date-parts']?.[0]
      return entry(r,{title:r.title,authors:r.author?.map(a=>a.literal || [a.given,a['non-dropping-particle'],a.family].filter(Boolean).join(' ')),
        year:date?.[0],publicationDate:date?.length===3 ? date.map((n,i)=>String(n).padStart(i ? 2 : 4,'0')).join('-') : null,
        venue:r['container-title'],doi:r.DOI,url:r.URL,abstract:r.abstract,keywords:r.keyword,paperType:r.type})
    })
  } else throw new Error('Unsupported import format.')
  if (rows.length>2000) throw new Error('Use batches of at most 2,000 records.')
  return rows
}

interface ExportPaper {
  title?:string; shortTitle?:string|null; authors?:string[]; publicationYear?:number|null; venue?:string|null; doi?:string|null
  url?:string|null; abstract?:string|null; keywords?:string[]; paperType?:string|null; metadataSource?:string|null
  publicationDate?:string|Date|null; preprintDate?:string|Date|null; arxivId?:string|null; openAlexId?:string|null
  semanticScholarId?:string|null; citationCount?:number|null; pdfUrl?:string|null; codeUrl?:string|null
}
export function exportPapers(format:string,papers:ExportPaper[]):string {
  const fields = ['title','shortTitle','authors','publicationYear','venue','doi','url','abstract','keywords','paperType','metadataSource',
    'publicationDate','preprintDate','arxivId','openAlexId','semanticScholarId','citationCount','pdfUrl','codeUrl'] as const
  const records = papers.map(p=>Object.fromEntries(fields.map(k=>[k,p[k] instanceof Date ? (p[k] as Date).toISOString().slice(0,10) : p[k]??null])))
  const type=format.toLowerCase()
  if(type==='json') return JSON.stringify(records,null,2)
  if(type==='csv') return writeCSV(records.map((p,i)=>({...p,authors:papers[i].authors?.join(' | ')||'',keywords:papers[i].keywords?.join(' | ')||''})),
    {header:true,columns:[...fields],escape_formulas:true})
  const single = (v:unknown) => String(v??'').replace(/[\r\n]+/g,' ').trim()
  if(type==='ris') return papers.map(p=>{
    const line=(tag:string,v:unknown)=>v===null||v===undefined||v===''?'':tag+'  - '+single(v)+'\n'
    const conference = /proceedings|conference/i.test(p.paperType||'')
    return line('TY',conference ? 'CONF':'JOUR')+line('TI',p.title)+(p.authors||[]).map(a=>line('AU',a)).join('')+
      line('PY',p.publicationYear)+line('T2',p.venue)+line('DO',p.doi)+line('UR',p.url)+line('AB',p.abstract)+
      (p.keywords||[]).map(k=>line('KW',k)).join('')+'ER  -\n'
  }).join('\n')
  if(type==='bibtex'||type==='bib') return papers.map((p,i)=>{
    const conference = /proceedings|conference/i.test(p.paperType||'')
    const escape=(v:unknown)=>single(v).replace(/\\/g,'\\textbackslash{}').replace(/([{}%&#_$])/g,'\\$1')
    const data = {title:p.title,author:p.authors?.join(' and '),year:p.publicationYear,[conference ? 'booktitle':'journal']:p.venue,doi:p.doi,url:p.url}
    return '@'+(conference?'inproceedings':'article')+'{atlas'+(i+1)+',\n'+
      Object.entries(data).filter(([,v])=>v!==null&&v!==undefined&&v!=='').map(([k,v])=>'  '+k+' = {'+escape(v)+'}').join(',\n')+'\n}'
  }).join('\n\n')
  throw new Error('Unsupported export format.')
}
