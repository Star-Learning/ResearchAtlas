import { normalize, normalizeDoi, type ImportRow } from './formats'

interface CrossrefWork {
  title?:string[]; author?:{given?:string;family?:string;name?:string}[]; DOI?:string; URL?:string; type?:string
  'container-title'?:string[]; published?:{'date-parts':number[][]}; 'published-print'?:{'date-parts':number[][]}
  'is-referenced-by-count'?:number; abstract?:string; reference?:{DOI?:string}[]
}
interface OpenAlexWork {
  id:string; display_name:string; authorships?:{author:{display_name:string}}[]; publication_year?:number; doi?:string
  primary_location?:{source?:{display_name?:string};landing_page_url?:string;pdf_url?:string}; type?:string; cited_by_count?:number
  keywords?:{display_name:string}[]; referenced_works?:string[]
}
const cache = new Map<string,{until:number;rows:ImportRow[]}>()
type Provider = 'crossref'|'openalex'
async function request<T>(provider:Provider,path:string,query:Record<string,string>={}):Promise<T> {
  const url = new URL(path,provider==='crossref'?'https://api.crossref.org':'https://api.openalex.org')
  for(const [k,v] of Object.entries(query))url.searchParams.set(k,v)
  if (provider==='openalex' && process.env.OPENALEX_API_KEY)url.searchParams.set('api_key',process.env.OPENALEX_API_KEY)
  if (provider==='crossref' && process.env.CROSSREF_MAILTO)url.searchParams.set('mailto',process.env.CROSSREF_MAILTO)
  for(let attempt=0;attempt<2;attempt++){
    const response=await fetch(url,{headers:{Accept:'application/json','User-Agent':'ResearchAtlas/1.0 (academic metadata)'},cache:'no-store',signal:AbortSignal.timeout(12000)})
    if(response.ok)return await response.json() as T
    if(response.status===404)throw new Error('No matching provider record.')
    const wait = Number(response.headers.get('retry-after')) || 1
    if(attempt===0 && [429,502,503,504].includes(response.status) && wait<=2){await new Promise(r=>setTimeout(r,wait*1000));continue}
    throw new Error('Metadata provider returned HTTP '+response.status)
  }
  throw new Error('Metadata provider unavailable.')
}
const strip = (s:string) => s.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
function fromCrossref(raw:CrossrefWork):ImportRow {
  const parts=(raw['published-print']??raw.published)?.['date-parts']?.[0], doi=normalizeDoi(raw.DOI)
  return { original:raw, normalized:normalize({
    title:raw.title?.[0] && strip(raw.title[0]), authors:raw.author?.map(a=>[a.given,a.family??a.name].filter(Boolean).join(' ')),
    publicationYear:parts?.[0], publicationDate:parts?.length===3?parts.map((n,i)=>String(n).padStart(i?2:4,'0')).join('-'):null,
    venue:raw['container-title']?.[0],paperType:raw.type,citationCount:raw['is-referenced-by-count'],doi,
    url:doi ? 'https://doi.org/'+doi : raw.URL, abstract:raw.abstract && strip(raw.abstract),
  },doi?'https://api.crossref.org/works/'+doi:'Crossref') }
}
function fromOpenAlex(raw:OpenAlexWork):ImportRow {
  // OpenAlex may expand year-only dates to January 1. Keep only the supplied year.
  return {original:raw,normalized:normalize({
    title:raw.display_name,authors:raw.authorships?.map(a=>a.author.display_name),publicationYear:raw.publication_year,
    doi:raw.doi,url:raw.doi||raw.primary_location?.landing_page_url||raw.id, pdfUrl:raw.primary_location?.pdf_url,
    openAlexId:raw.id,venue:raw.primary_location?.source?.display_name,paperType:raw.type,citationCount:raw.cited_by_count,
    keywords:raw.keywords?.map(k=>k.display_name),
  },raw.id)}
}
async function crossref(mode:string,q:string):Promise<ImportRow[]> {
  if(['doi','enrich','citations'].includes(mode)) {
    const doi=normalizeDoi(q)
    if(!doi||!/^10\.\d{4,9}\/\S+$/.test(doi))throw new Error('Enter a DOI for this lookup.')
    const wanted=await request<{message:CrossrefWork}>('crossref','/works/'+encodeURIComponent(doi))
    if(mode!=='citations')return [fromCrossref(wanted.message)]
    const ids=[...new Set((wanted.message.reference??[]).map(r=>normalizeDoi(r.DOI)).filter((v):v is string=>!!v))].slice(0,8)
    const rows:ImportRow[]=[]
    // Fetch two at a time to respect the registry's public pool.
    for(let i=0;i<ids.length;i+=2){
      const res=await Promise.allSettled(ids.slice(i,i+2).map(id=>request<{message:CrossrefWork}>('crossref','/works/'+encodeURIComponent(id))))
      for(const result of res)if(result.status==='fulfilled')rows.push(fromCrossref(result.value.message))
    }
    if(ids.length && !rows.length)throw new Error('Referenced works temporarily unavailable.')
    return rows
  }
  const field=mode==='author'?'query.author':mode==='title'?'query.bibliographic':'query'
  const result=await request<{message:{items:CrossrefWork[]}}>('crossref','/works',{[field]:q,rows:'12'})
  return result.message.items.map(fromCrossref)
}
async function openalex(mode:string,q:string):Promise<ImportRow[]> {
  const byDoi=['doi','enrich','citations'].includes(mode)
  if(byDoi){
    const doi=normalizeDoi(q)
    if(!doi||!/^10\.\d{4,9}\/\S+$/.test(doi))throw new Error('Enter a DOI for this lookup.')
    const work=await request<OpenAlexWork>('openalex','/works/https://doi.org/'+doi.split('/').map(encodeURIComponent).join('/'))
    if(mode!=='citations')return [fromOpenAlex(work)]
    const ids=(work.referenced_works??[]).map(id=>id.split('/').pop()).filter((id):id is string=>!!id&&/^W\d+$/i.test(id)).slice(0,12)
    if(!ids.length)return []
    const works=await request<{results:OpenAlexWork[]}>('openalex','/works',{filter:'openalex:'+ids.join('|'),per_page:'12'})
    return works.results.map(fromOpenAlex)
  }
  let params:Record<string,string>={search:q,per_page:'12'}
  if(mode==='title')params={filter:'title.search:'+q,per_page:'12'}
  if(mode==='author'){
    const authors=await request<{results:{id:string}[]}>('openalex','/authors',{search:q,per_page:'5'})
    const ids=authors.results.map(a=>a.id.split('/').pop()).filter((id):id is string=>!!id&&/^A\d+$/.test(id))
    if(!ids.length)return []
    params={filter:'authorships.author.id:'+ids.join('|'),per_page:'12'}
  }
  return (await request<{results:OpenAlexWork[]}>('openalex','/works',params)).results.map(fromOpenAlex)
}
export async function searchProvider(rawProvider:string,rawMode:string,query:string):Promise<ImportRow[]> {
  const provider=rawProvider.toLowerCase(), mode=rawMode.toLowerCase(), q=query.trim()
  if(!['openalex','crossref'].includes(provider)||!['doi','enrich','citations','author','title','keyword'].includes(mode)||!q||q.length>500)throw new Error('Invalid provider lookup.')
  const key=JSON.stringify([provider,mode,q.toLowerCase()])
  const existing=cache.get(key)
  if(existing&&existing.until>Date.now())return existing.rows
  const rows=provider==='crossref'? await crossref(mode,q):await openalex(mode,q)
  if(cache.size>=40)cache.delete(cache.keys().next().value!)
  cache.set(key,{until:Date.now()+120000,rows})
  return rows
}
