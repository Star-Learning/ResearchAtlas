import 'dotenv/config'
import { mkdir,readFile,writeFile } from 'node:fs/promises'
import { db } from '../lib/database/client'
import { normalizeDoi,titleKey } from '../lib/metadata/formats'

type Check = {url:string; state:'reachable'|'broken'|'restricted'|'unconfirmed'; code?:number; detail?:string}
type Issue = {record:string; check:string; detail:string}
type Evidence = {
  shortTitle:string;title:string;authors:string[];publicationYear:number;venue:string;doi?:string
  metadataSource:string; paperType:string
}
const directory='reports/data-quality'
const trustedHosts=new Set([
  'doi.org','dx.doi.org','api.crossref.org','api.openalex.org','openalex.org','arxiv.org','www.arxiv.org',
  'openaccess.thecvf.com','datasets-benchmarks-proceedings.neurips.cc','papers.neurips.cc','proceedings.neurips.cc',
  'open-earth-map.org','www.open-earth-map.org','github.com','project.inria.fr','uavid.nl','www.uavid.nl',
  'ieeexplore.ieee.org','www.sciencedirect.com','link.springer.com','idp.springer.com','www.mdpi.com','linkinghub.elsevier.com',
  'dl.acm.org','www.sciencedirectassets.com',
  ...(process.env.AUDIT_EXTRA_HOSTS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean),
])
const html = (text:string) => text.replace(/<[^>]*>/g,' ').replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"').replace(/\s+/g,' ').trim()
const name = (name:string) => {const [family,given]=name.split(', ');return given?given+' '+family:family}
interface CrossrefPayload {message:{
  title:string[]; author:{given?:string;family?:string;name?:string}[];'container-title':string[];DOI:string;
  published?:{'date-parts':number[][]};'published-print'?:{'date-parts':number[][]};reference?:{DOI?:string}[]
}}
async function inspectUrl(input:string,extract:boolean,online:Map<string,{title:string;authors:string[];year:number;venue:string;references:string[]}>):Promise<Check>{
  let url=input
  try {
    for(let redirects=0;redirects<6;redirects++) {
      const parsed=new URL(url)
      if(parsed.protocol==='http:' && trustedHosts.has(parsed.hostname.toLowerCase()))parsed.protocol='https:'
      if(parsed.protocol!=='https:' || parsed.username || parsed.password || !trustedHosts.has(parsed.hostname.toLowerCase()))
        return {url:input,state:'unconfirmed',detail:'Redirect or source host outside the configured academic host list: '+parsed.hostname}
      const result=await fetch(parsed,{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{'User-Agent':'ResearchAtlas/1.0 (source audit)'}})
      if(result.status>=300 && result.status<400 && result.headers.get('location')) {
        url=new URL(result.headers.get('location')!,parsed).href
        await result.body?.cancel();continue
      }
      if(!result.ok) {
        await result.body?.cancel()
        return {url:input,state:[404,410].includes(result.status)?'broken':[401,403,429].includes(result.status)?'restricted':'unconfirmed',code:result.status}
      }
      if(extract && parsed.hostname==='api.crossref.org') {
        const {message:m}=await result.json() as CrossrefPayload
        online.set(input,{title:html(m.title[0]),authors:m.author.map(a=>[a.given,a.family||a.name].filter(Boolean).join(' ')),
          year:(m['published-print']||m.published)!['date-parts'][0][0],venue:html(m['container-title'][0]),references:(m.reference||[]).flatMap(r=>normalizeDoi(r.DOI)||[])})
      } else if(extract && ['openaccess.thecvf.com','datasets-benchmarks-proceedings.neurips.cc','papers.neurips.cc','proceedings.neurips.cc'].includes(parsed.hostname)){
        const page=await result.text()
        const tags=(key:string)=>[...page.matchAll(/<meta\s+name=["']([^"']+)["']\s+content="([^"]*)"[^>]*>/gi)].filter(m=>m[1]===key).map(m=>html(m[2]))
        online.set(input,{title:tags('citation_title')[0],authors:tags('citation_author').map(name),year:Number(tags('citation_publication_date')[0]?.slice(0,4)),
          venue:tags('citation_conference_title')[0]||tags('citation_journal_title')[0],references:[]})
      } else await result.body?.cancel()
      return {url:input,state:'reachable',code:result.status}
    }
    return {url:input,state:'unconfirmed',detail:'Too many redirects'}
  }catch(error){return {url:input,state:'unconfirmed',detail:(error as Error).message}}
}

async function audit(){
  const owner=await db.user.findUniqueOrThrow({where:{email:process.env.OWNER_EMAIL?.toLowerCase()||''}})
  const {papers:sourcePapers,checkedAt}=JSON.parse(await readFile('prisma/fixtures/bibliography.json','utf8')) as {papers:Evidence[];checkedAt:string}
  const referenceBySource=new Map(sourcePapers.map(p=>[p.metadataSource,p]))
  const ownerId=owner.id
  const [papers,directions,relations,datasets,benchmarks,links,methods,domains]=await Promise.all([
    db.paper.findMany({where:{ownerId},orderBy:{title:'asc'},include:{directions:true}}),db.direction.findMany({where:{ownerId}}),
    db.paperRelation.findMany({where:{ownerId}}),db.dataset.findMany({where:{ownerId}}),db.benchmark.findMany({where:{ownerId}}),
    db.paperDirection.findMany({where:{paper:{ownerId}},include:{direction:true,paper:{select:{domainId:true}}}}),db.method.count({where:{ownerId}}),db.domain.count({where:{ownerId}}),
  ])
  const findings:Issue[]=[],missing:{record:string;fields:string[]}[]=[],pending:string[]=[]
  const issue=(record:string,check:string,detail:string)=>findings.push({record,check,detail})
  const doiIndex=new Map<string,string>(),titles=new Map<string,string>(),externalIds=new Set<string>()
  const sources=new Set(papers.map(p=>p.metadataSource)),urls=new Set<string>()
  const addUrl=(url?:string|null)=>{if(url)urls.add(url)}
  const byId=new Map(papers.map(p=>[p.id,p])),byDir=new Map(directions.map(d=>[d.id,d]))
  const optional=['shortTitle','abstract','publicationYear','publicationDate','preprintDate','venue','doi','arxivId','openAlexId','semanticScholarId','url','pdfUrl','codeUrl','keywords','paperType','citationCount','metadataVerifiedAt'] as const
  for(const p of papers){
    missing.push({record:p.title,fields:optional.filter(k=>p[k]===null||p[k]===''||Array.isArray(p[k])&&p[k].length===0)})
    const key=titleKey(p.title)+'@'+String(p.publicationYear)
    if(titles.has(key))issue(p.title,'duplicate title/year',titles.get(key)!)
    titles.set(key,p.title)
    if(p.doi){const doi=normalizeDoi(p.doi)!
      if(doiIndex.has(doi))issue(p.title,'duplicate DOI',doiIndex.get(doi)!)
      if(!/^10\.\d{4,9}\/\S+$/.test(doi))issue(p.title,'invalid DOI',doi)
      doiIndex.set(doi,p.title)
    }
    for(const field of ['arxivId','openAlexId','semanticScholarId'] as const)if(p[field]){
      const v=field+':'+p[field]!.toLowerCase()
      if(externalIds.has(v))issue(p.title,'duplicate external ID',v)
      externalIds.add(v)
    }
    if(p.publicationYear!==null && (p.publicationYear<1400 || p.publicationYear>new Date().getUTCFullYear()+1))issue(p.title,'invalid year',String(p.publicationYear))
    if(!p.metadataSource)issue(p.title,'missing provenance','Metadata source is empty.')
    if(p.verificationStatus==='VERIFIED'){
      if(!p.metadataVerifiedAt || !p.title || !p.authors.length || !p.publicationYear || !(p.venue||p.paperType) || !(p.doi||p.arxivId||p.url||p.openAlexId))issue(p.title,'formal metadata','Required verification fields missing.')
    }else pending.push(p.title)
    for(const value of [p.url,p.pdfUrl,p.codeUrl,p.doi?'https://doi.org/'+p.doi:null,p.arxivId?'https://arxiv.org/abs/'+p.arxivId:null])addUrl(value)
    if(/^https?:\/\//i.test(p.metadataSource))addUrl(p.metadataSource)
  }
  for(const d of directions){
    const ancestors=new Set<string>([d.id]);let next=d.parentId
    while(next){const parent=byDir.get(next)
      if(!parent||parent.domainId!==d.domainId||ancestors.has(next)){issue(d.name,'direction hierarchy','Missing parent, cross-domain link or cycle.');break}
      ancestors.add(next);next=parent.parentId
    }
  }
  for(const x of links)if(x.direction.ownerId!==ownerId||x.direction.domainId!==x.paper.domainId||!x.classificationSource)
    issue(x.paperId,'direction assignment','Invalid domain, owner or classification source.')
  for(const r of relations){
    const a=byId.get(r.sourcePaperId),b=byId.get(r.targetPaperId)
    if(!a||!b||a.id===b.id||a.domainId!==b.domainId)issue(r.id,'relation endpoints','Missing, identical, foreign or cross-domain endpoint.')
    if((r.verificationStatus==='VERIFIED'||['EXTENDS','INSPIRED_BY'].includes(r.relationType))&&(!r.evidence||!r.evidenceSource))issue(r.id,'relation evidence','Verified or technical relation lacks evidence.')
    if(r.evidenceSource?.startsWith('https://'))addUrl(r.evidenceSource)
  }
  for(const d of datasets){addUrl(d.officialSource);addUrl(d.url);addUrl(d.metadataSource);if(d.verificationStatus==='VERIFIED'&&!d.officialSource)issue(d.name,'dataset provenance','Missing official source.')}
  for(const b of benchmarks)addUrl(b.officialUrl)
  const online=new Map<string,{title:string;authors:string[];year:number;venue:string;references:string[]}>()
  const queue=[...urls],checks:Check[]=[]
  await Promise.all(Array.from({length:4},async()=>{
    while(queue.length){
      const url=queue.shift()!
      let check=await inspectUrl(url,sources.has(url),online)
      if(check.state==='unconfirmed'&&!check.detail?.includes('host list'))check=await inspectUrl(url,sources.has(url),online)
      checks.push(check)
    }
  }))
  checks.sort((a,b)=>a.url.localeCompare(b.url))
  for(const check of checks)if(check.state==='broken')issue(check.url,'broken URL','HTTP '+check.code)
  const unresolved:string[]=[]
  for(const p of papers.filter(p=>p.verificationStatus==='VERIFIED')){
    const live=online.get(p.metadataSource), frozen=referenceBySource.get(p.metadataSource)
    if(!live)unresolved.push(p.title)
    const source=live??(frozen?{title:frozen.title,authors:frozen.authors,year:frozen.publicationYear,venue:frozen.venue}:null)
    if(!source){issue(p.title,'unverified formal metadata','No replayable citation metadata or cached primary record.');continue}
    if(source.title!==p.title||JSON.stringify(source.authors)!==JSON.stringify(p.authors)||source.year!==p.publicationYear||source.venue!==p.venue)
      issue(p.title,'source mismatch','Title, ordered authors, year or venue differs from source. Review any intentional manual correction.')
  }
  let checkedCitations=0
  for(const r of relations){
    if(r.relationType!=='CITES' || !r.evidenceSource?.startsWith('https://api.crossref.org/works/'))continue
    const source=online.get(r.evidenceSource),target=byId.get(r.targetPaperId)
    if(source&&target){checkedCitations++;if(!target.doi||!source.references.includes(target.doi))issue(r.id,'citation reference lookup','Publisher reference list no longer contains target DOI.')}
  }
  if(!papers.some(p=>p.verificationStatus==='VERIFIED'))issue('workspace','scope','No formal paper records to verify.')
  const status=findings.length?'FAIL':unresolved.length?'INCOMPLETE':'PASS'
  const report={generatedAt:new Date().toISOString(),status,scope:'Configured owner; all private and published records in this workspace. Archived snapshots are not additional papers.',
    counts:{domains,directions:directions.length,papers:papers.length,formal:papers.filter(p=>p.verificationStatus==='VERIFIED').length,methods,relations:relations.length,
      checkedRegistryCitations:checkedCitations,datasets:datasets.length,benchmarks:benchmarks.length,assignments:links.length,confirmedAssignments:links.filter(x=>x.confirmed).length},
    provenanceCheckedAt:checkedAt,liveBibliographicRecords:online.size,unresolvedFormalSources:unresolved,pending,
    urls:checks,missingFields:missing,findings,
  }
  await mkdir(directory,{recursive:true})
  await writeFile(directory+'/data-quality-report.json',JSON.stringify(report,null,2)+'\n')
  const restricted=checks.filter(r=>r.state!=='reachable')
  const rows=[
    '# Academic data quality audit','',report.generatedAt,'','**Gate 2 — '+status+'**','',
    report.scope,'','| Check | Observed |','|---|---:|',
    '| Formal records with bibliographic verification | '+report.counts.formal+' |',
    '| Live publisher/registry metadata comparisons | '+online.size+' |',
    '| Directions / assignments / owner-confirmed assignments | '+directions.length+' / '+links.length+' / '+report.counts.confirmedAssignments+' |',
    '| Evidence-bearing relationships | '+relations.filter(r=>!!r.evidence&&!!r.evidenceSource).length+' |',
    '| Publisher-deposited cited DOI entries checked live | '+checkedCitations+' |',
    '| Datasets / benchmarks | '+datasets.length+' / '+benchmarks.length+' |',
    '| URLs responding / distinct URLs checked | '+checks.filter(c=>c.state==='reachable').length+' / '+checks.length+' |',
    '| Blocking findings | '+findings.length+' |','',
    'The audit compares title, ordered authors, publication year and venue against citation tags or Crossref records, checks duplicate identifiers and titles, year and DOI syntax, link reachability, taxonomy cycles, ownership, cross-domain links, and evidence requirements. Crossref citations are also matched to the target DOI in the source bibliography.',
    '','The pilot’s source-guided classifications remain open for owner review. Unknown optional fields stay null or empty, including partial dates. Each record’s missing fields and every link check are in the accompanying JSON. Quantitative confidence is optional; evidence-based links retain their exact source.','',
    '## Source access exceptions','',...(restricted.length?restricted.map(r=>'- '+r.state+' · '+(r.code??r.detail)+' · '+r.url):['All checked links responded successfully.']),'',
    '## Findings','',...(findings.length?findings.map(f=>'- '+f.check+' · '+f.record+' · '+f.detail):['No blocking findings.']),'',
    'Run `npm run audit:data` from the project directory to regenerate both reports. Additional scholarly hosts can be permitted with AUDIT_EXTRA_HOSTS.',
  ]
  await writeFile(directory+'/data-quality-report.md',rows.join('\n')+'\n')
  console.log(status,JSON.stringify(report.counts),'URLs',checks.length,'live metadata',online.size,'findings',findings.length)
  if(status!=='PASS')process.exitCode=1
}
audit().catch(error=>{console.error(error.message);process.exitCode=1}).finally(()=>db.$disconnect())
