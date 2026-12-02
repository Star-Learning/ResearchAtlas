import { Prisma } from '@prisma/client'
import { db } from '../database/client'
import { normalize, titleKey, validateNormalized, type ImportRow, type Normalized, type PreviewRow } from './formats'

type Identity = Pick<Normalized,'title'|'publicationYear'|'doi'|'arxivId'|'openAlexId'|'semanticScholarId'>
function keys(p:Identity):string[] {
  const result = ['title:'+titleKey(p.title)+'@'+String(p.publicationYear)]
  for(const field of ['doi','arxivId','openAlexId','semanticScholarId'] as const)if(p[field])result.push(field+':'+p[field]!.toLowerCase())
  return result
}
const searchable = (s:string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
export function classify(paper:Pick<Normalized,'title'|'keywords'>,directions:{id:string;name:string}[]):string[] {
  const input=' '+searchable([paper.title,...paper.keywords].join(' '))+' '
  return directions.filter(d=>{
    const words=searchable(d.name).split(' ').filter(w=>!['based','segmentation','and','for','image','imagery'].includes(w))
    return words.length>0 && words.every(w=>input.includes(' '+w+' '))
  }).map(d=>d.id)
}
function sanitizeRows(rows:ImportRow[]):ImportRow[] {
  if(!Array.isArray(rows)||!rows.length||rows.length>2000)throw new Error('Import requires 1–2,000 entries.')
  return rows.map(row=>({original:row.original??null,normalized:normalize(row.normalized,'Local import'),skip:row.skip===true}))
}
async function preview(tx:Prisma.TransactionClient,ownerId:string,rows:ImportRow[]):Promise<PreviewRow[]> {
  const papers=rows.map(r=>r.normalized)
  const matches=await tx.$queryRaw<Identity[]>(Prisma.sql`
    SELECT title,"publicationYear",doi,"arxivId","openAlexId","semanticScholarId" FROM "Paper"
    WHERE "ownerId"=${ownerId} AND (
      lower(regexp_replace(trim(title),'[[:space:]]+',' ','g'))=ANY(${papers.map(p=>titleKey(p.title))}::text[]) OR
      doi=ANY(${papers.flatMap(p=>p.doi?[p.doi]:[])}::text[]) OR
      "arxivId"=ANY(${papers.flatMap(p=>p.arxivId?[p.arxivId]:[])}::text[]) OR
      "openAlexId"=ANY(${papers.flatMap(p=>p.openAlexId?[p.openAlexId]:[])}::text[]) OR
      "semanticScholarId"=ANY(${papers.flatMap(p=>p.semanticScholarId?[p.semanticScholarId]:[])}::text[])
    )`)
  const seen=new Set(matches.flatMap(keys))
  return rows.map(row=>{
    const reason=validateNormalized(row.normalized)
    if(row.skip)return {...row,status:'SKIPPED',reason:'Excluded in preview.'}
    if(reason)return {...row,status:'FAILED',reason}
    const identifiers=keys(row.normalized)
    if(identifiers.some(k=>seen.has(k)))return {...row,status:'DUPLICATE',reason:'A matching identifier or title and year is already present.'}
    for(const id of identifiers)seen.add(id)
    return {...row,status:'READY',reason:null}
  })
}
export async function previewImport(ownerId:string,rows:ImportRow[]):Promise<PreviewRow[]> {
  return preview(db,ownerId,sanitizeRows(rows))
}
const json=(data:unknown):Prisma.InputJsonValue=>JSON.parse(JSON.stringify(data))
export async function commitImport(ownerId:string,rows:ImportRow[],source:string,domainId?:string) {
  const entries=sanitizeRows(rows)
  return db.$transaction(async tx=>{
    const domain=await tx.domain.findFirst({where:{ownerId,...(domainId ? {id:domainId}:{})},orderBy:{createdAt:'asc'}})
    if(!domain)throw new Error('Destination domain unavailable.')
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${ownerId}))`
    const results=await preview(tx,ownerId,entries), ready=results.filter(r=>r.status==='READY')
    const directions=await tx.direction.findMany({where:{domainId:domain.id,ownerId},select:{id:true,name:true}})
    const names=[...new Set(ready.flatMap(r=>r.normalized.authors))]
    const venues=[...new Set(ready.flatMap(r=>r.normalized.venue ? [r.normalized.venue]:[]))]
    await tx.author.createMany({data:names.map(name=>({name,ownerId})),skipDuplicates:true})
    await tx.publicationVenue.createMany({data:venues.map(name=>({name,ownerId})),skipDuplicates:true})
    const venueIds=new Map((await tx.publicationVenue.findMany({where:{ownerId,name:{in:venues}}})).map(v=>[v.name,v.id]))
    const inserted=await tx.paper.createManyAndReturn({skipDuplicates:true,data:ready.map(({normalized:p})=>({
      ...p,ownerId,domainId:domain.id,venueId:p.venue?venueIds.get(p.venue):null,
      publicationDate:p.publicationDate?new Date(p.publicationDate+'T00:00:00Z'):null,
      preprintDate:p.preprintDate?new Date(p.preprintDate+'T00:00:00Z'):null,
    })),select:{id:true,title:true,publicationYear:true,doi:true,arxivId:true,openAlexId:true,semanticScholarId:true}})
    const ids=new Map(inserted.map(p=>[keys(p)[0],p.id]))
    const classifications:{paperId:string;directionId:string;classificationSource:string}[]=[]
    for(const row of ready){
      const id=ids.get(keys(row.normalized)[0])
      if(!id){row.status='DUPLICATE';row.reason='An equivalent record was added during confirmation.';continue}
      row.status='IMPORTED'
      for(const directionId of classify(row.normalized,directions))classifications.push({paperId:id,directionId,classificationSource:'AUTOMATIC_KEYWORD'})
    }
    if(inserted.length){
      await tx.paperDirection.createMany({data:classifications,skipDuplicates:true})
      await tx.$executeRaw`INSERT INTO "_AuthorPapers" ("A","B")
        SELECT a.id, p.id FROM "Paper" p CROSS JOIN LATERAL unnest(p.authors) AS n(name)
        JOIN "Author" a ON a.name=n.name AND a."ownerId"=${ownerId}
        WHERE p."ownerId"=${ownerId} AND p.id=ANY(${inserted.map(p=>p.id)}::text[]) ON CONFLICT DO NOTHING`
    }
    const counts={imported:inserted.length,duplicate:results.filter(r=>r.status==='DUPLICATE').length,
      skipped:results.filter(r=>r.status==='SKIPPED').length,failed:results.filter(r=>r.status==='FAILED').length}
    const job=await tx.importJob.create({data:{ownerId,source:source.slice(0,300),status:'COMPLETED',originalMetadata:json(entries.map(r=>r.original)),
      normalizedMetadata:json(entries.map(r=>r.normalized)),results:json(results.map(r=>({title:r.normalized.title,status:r.status,reason:r.reason})))}})
    await tx.auditLog.create({data:{ownerId,action:'IMPORT_PAPERS',entityType:'ImportJob',entityId:job.id,details:counts}})
    return {jobId:job.id,...counts,results}
  },{timeout:120000})
}
