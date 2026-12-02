import 'dotenv/config';
import {chromium} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
const base=process.env.ATLAS_TEST_URL||'http://127.0.0.1:3000';
const round=process.env.ATLAS_REVIEW_ROUND||'final';
const folder='reports/visual-review/'+(round==='final'?'screenshots':'round-'+round);
const charts={timeline:'[data-testid="timeline-mark"]',landscape:'[data-testid="landscape-direction"]',graph:'[data-testid="graph-canvas"] canvas'};
await mkdir(folder,{recursive:true});
const browser=await chromium.launch();
const errors=[],checks=[];
try {
 const owner=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 const auth=await owner.request.post(base+'/api/auth',{data:{email:process.env.OWNER_EMAIL,password:process.env.OWNER_PASSWORD}});
 if(!auth.ok())throw new Error('Owner login failed: '+auth.status());
 const index=await (await owner.request.get(base+'/api/atlas')).json();
 const seed=JSON.parse(await readFile('prisma/fixtures/bibliography.json','utf8'));
 const byTitle=new Map(index.papers.map(p=>[p.title,p]));
 const papers=seed.papers.map(p=>byTitle.get(p.title)).filter(Boolean);
 const slug='segmentation-field-atlas';
 if(process.argv.includes('--publish-seed')){
   if(index.snapshots.some(x=>x.slug===slug))throw new Error('This edition already exists. Run without --publish-seed to capture it.');
   if(papers.length!==seed.papers.length||index.papers.length!==papers.length||index.notes.length||index.ideas.length)throw new Error('Use a clean pilot workspace for initial review publication.');
   const expected=new Set(papers.map(p=>p.id));
   const payload={domainId:index.domainId,slug,paperIds:[...expected],directionIds:index.directions.map(x=>x.id),methodIds:index.methods.map(x=>x.id),relationIds:index.relations.filter(r=>r.verificationStatus==='VERIFIED'&&expected.has(r.sourcePaperId)&&expected.has(r.targetPaperId)).map(r=>r.id)};
   for(const action of ['preview','publish']){const r=await owner.request.post(base+'/api/publish',{data:{...payload,action}});if(!r.ok())throw new Error(await r.text())}
 }
 const routes=process.env.ATLAS_SCREENSHOTS?.split(',')||['dashboard','landscape','timeline','graph','papers','datasets','benchmarks','insights','ideas','settings','publishing','public'];
 const anon=await browser.newContext({reducedMotion:'reduce'});
 for(const device of ['desktop','mobile']){
  for(const route of routes){
   const page=await (route==='public'?anon:owner).newPage();page.on('pageerror',e=>errors.push({route,device,error:e.message}));
   await page.setViewportSize(device==='desktop'?{width:1440,height:1000}:{width:390,height:844});
   const start=performance.now();const response=await page.goto(base+(route==='public'?'/explore/'+slug:'/'+route),{waitUntil:'domcontentloaded',timeout:120000});
   if(!response?.ok())throw new Error(route+' HTTP '+response?.status());
   if(route==='public')await page.getByText('Published literature',{exact:true}).waitFor();else await page.locator('.page-head h1').waitFor({timeout:90000});
   if(charts[route])await page.locator(charts[route]).first().waitFor({timeout:60000});
   await page.evaluate(()=>document.fonts.ready);if(route==='papers')await page.locator('tbody tr').first().waitFor();
   if(route==='dashboard')await page.locator('.recharts-area-area').waitFor();
   await page.waitForTimeout(400);
   const dimensions=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth}));
   checks.push({route,device,...dimensions,loadMs:Math.round(performance.now()-start)});
   await page.screenshot({path:folder+'/'+route+'-'+device+'.png',animations:'disabled'});await page.close();
  }
 }
 await writeFile(folder+'/checks.json',JSON.stringify({base,at:new Date().toISOString(),checks,errors},null,2));
 if(errors.length||checks.some(x=>x.document>x.viewport+1))process.exitCode=1;
}finally{await browser.close()}
