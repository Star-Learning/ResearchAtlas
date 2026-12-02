import 'dotenv/config'
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { db } from '../lib/database/client'
import { classify,commitImport,exportPapers,normalize,parseImport,previewImport,validateNormalized } from '../lib/metadata'

test('DOI, years and complete calendar dates are normalized independently',()=>{
  const p=normalize({title:'Test reference',doi:'HTTPS://DOI.ORG/10.1234/Earth.7',year:'2017'},'Local file')
  assert.equal(p.doi,'10.1234/earth.7');assert.equal(p.publicationDate,null);assert.equal(validateNormalized(p),null)
  assert.match(validateNormalized({...p,publicationDate:'2024-02-30'})!,/date/)
  assert.match(validateNormalized({...p,doi:'invalid'})!,/DOI/)
  assert.match(validateNormalized({...p,publicationYear:900})!,/year/)
  assert.match(validateNormalized({...p,url:'file:///local'})!,/HTTP/)
})
test('RIS preserves repeated authors and wrapped abstracts',()=>{
  const [r]=parseImport('ris','TY  - JOUR\nTI  - Test reference\nAU  - First One\nAU  - Second Two\nPY  - 2019/03/08\nAB  - First line\n   continued.\nER  -\n')
  assert.deepEqual(r.normalized.authors,['First One','Second Two'])
  assert.equal(r.normalized.publicationDate,'2019-03-08');assert.equal(r.normalized.abstract,'First line continued.')
})
test('CSV reads quoted delimiters and exports formula-like text safely',()=>{
  const [r]=parseImport('csv','title,authors,year\n"A, B","A One | B Two",2020\n')
  assert.equal(r.normalized.title,'A, B');assert.equal(r.normalized.authors.length,2)
  assert.match(exportPapers('csv',[{title:'=Example',authors:[]}]),/'=Example/)
})
test('BibTeX, CSV, RIS, and JSON round-trip a two-author reference',()=>{
  const bib='@inproceedings{demo, title={Test method for {Earth} mapping}, author={Doe, Jane and Roe, John}, booktitle={Fixture Workshop}, year={2020}, doi={10.1234/xyz}}'
  const [p]=parseImport('bibtex',bib);assert.equal(p.normalized.title,'Test method for Earth mapping')
  for(const format of ['bibtex','csv','ris','json']){
    const result=parseImport(format,exportPapers(format,[p.normalized]))[0].normalized
    assert.equal(result.title,p.normalized.title);assert.deepEqual(result.authors,['Jane Doe','John Roe'])
    assert.equal(result.publicationYear,2020);assert.equal(result.doi,'10.1234/xyz')
  }
})
test('JSON export uses the bibliographic field allowlist',()=>{
  const paper={title:'Visible title',authors:['Example'],notes:['PRIVATE'],ideas:['PRIVATE'],ownerId:'PRIVATE',relations:['PRIVATE']}
  assert.doesNotMatch(exportPapers('json',[paper]),/PRIVATE|ownerId|notes|relations|ideas/)
})
test('Classification follows editable direction names',()=>{
  assert.deepEqual(classify({title:'Cross-region agricultural mapping',keywords:[]},[{id:'a',name:'Cross-region Segmentation'},{id:'b',name:'Transformer-based Segmentation'}]),['a'])
})
test('PostgreSQL import confirms per-row outcomes, isolation, auto classification and deduplication',async()=>{
  const owner=await db.user.create({data:{email:randomUUID()+'@integration.invalid',name:'Temporary fixture owner',passwordHash:'disabled'}})
  try{
    const domain=await db.domain.create({data:{ownerId:owner.id,slug:'test',name:'Integration fixture'}})
    await db.direction.create({data:{ownerId:owner.id,domainId:domain.id,name:'Cross-region Segmentation',slug:'cross-region'}})
    const rows=parseImport('json',JSON.stringify([
      {title:'Synthetic test fixture for cross-region mapping',authors:['Example Researcher'],year:2007,venue:'Test fixture',doi:'https://doi.org/10.1234/DUP'},
      {title:'Duplicate fixture',doi:'10.1234/dup'},
      {title:'Invalid fixture',year:1300},
      {title:'Excluded fixture'},
    ]))
    rows[3].skip=true
    const preview=await previewImport(owner.id,rows)
    assert.deepEqual(preview.map(r=>r.status),['READY','DUPLICATE','FAILED','SKIPPED'])
    assert.equal(await db.paper.count({where:{ownerId:owner.id}}),0)
    const committed=await commitImport(owner.id,rows,'Integration fixture',domain.id)
    assert.deepEqual([committed.imported,committed.duplicate,committed.failed,committed.skipped],[1,1,1,1])
    const saved=await db.paper.findFirstOrThrow({where:{ownerId:owner.id},include:{directions:true,publicationVenue:true,authorRecords:true}})
    assert.equal(saved.visibility,'PRIVATE');assert.equal(saved.verificationStatus,'PENDING')
    assert.equal(saved.directions[0].confirmed,false);assert.equal(saved.authorRecords.length,1)
    assert.equal(saved.publicationVenue!.name,'Test fixture')
    const retried=await commitImport(owner.id,rows,'Retry',domain.id)
    assert.equal(retried.imported,0);assert.equal(retried.duplicate,2)
    await assert.rejects(commitImport(owner.id,rows,'Bad destination',randomUUID()),/unavailable/)
    assert.equal((await db.importJob.findUniqueOrThrow({where:{id:committed.jobId}})).ownerId,owner.id)
  }finally{await db.user.delete({where:{id:owner.id}});await db.$disconnect()}
})
