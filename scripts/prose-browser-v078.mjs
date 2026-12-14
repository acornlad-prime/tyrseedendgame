/** Focused authored presentation smoke, not campaign/release acceptance. Cloud only. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import http from 'node:http';
import {sample} from '../tests/helpers/creature-horror-projection-v076.js';
import {creatureHorrorNarrative} from '../src/creature-horror.js';
import {newsState} from '../tests/helpers/news-v077-projections.js';
import {restoreWorldNews} from '../src/world-news.js';
import {WORLD_GEOPOLITICS_V078_ARTICLES as articles} from '../src/world-geopolitics-v078-content.js';
import {WORLD_GEOPOLITICS_V077_ARTICLES as oldArticles} from '../src/world-geopolitics-v077-content.js';
import {fingerprintFiles} from './build.mjs';
const require=createRequire(import.meta.url),hash=b=>createHash('sha256').update(b).digest('hex');
const root=resolve('dist'),manifest=JSON.parse(await readFile(join(root,'build-manifest.json'))),source=await fingerprintFiles(resolve('src'));
assert.equal(manifest.release,'0.78.0');
const out=process.env.PROSE_V078_OUT||'browser-results/prose-v078';await mkdir(dirname(out),{recursive:true});await mkdir(out,{recursive:false});
const report={kind:'focused-prose-render-v078',environment:'cloud-local',release:manifest.release,sourceSha256:source.sha256,buildManifestSha256:hash(await readFile(join(root,'build-manifest.json'))),recipeSha256:hash(await readFile(new URL(import.meta.url))),authoredInputs:true,campaignAcceptance:false,nativeSeconds:0,passed:false,checks:[],errors:[]};
const html=await readFile(join(root,'index.html'),'utf8'),styles=[...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/g)].map(m=>m[0]).join('\n');
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://local');if(url.pathname==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">'+styles+'</head><body><main style="max-width:850px;margin:auto;padding:16px"><p>Authored read-only presentation check</p><div id="sample"></div><button id="open">Open sample journal</button></main></body></html>');return;}const p=resolve(root,'.'+url.pathname);assert(p.startsWith(root+'/'));res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'application/octet-stream');res.end(await readFile(p));}catch{res.statusCode=404;res.end();}});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
let browser;const started=performance.now();
try{
 browser=await require('playwright').chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});report.browserVersion=browser.version();report.playwrightVersion=require('playwright/package.json').version;
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  for(const trigger of ['cortex','senses','predation','repair','consumed','incorporated']){
   const {s}=sample(trigger),expected=creatureHorrorNarrative(s),id=trigger+'-'+width;
   const actual=await page.evaluate(async({path,input})=>{const {creatureHorrorNarrative}=await import(path+'/creature-horror.js'),{earthObserversPanel}=await import(path+'/earth-observers-ui.js');const records=creatureHorrorNarrative(input);document.querySelector('#sample').innerHTML=earthObserversPanel({visible:true,bodyRecords:records});return records;},{path:'/'+manifest.assetPath,input:s});assert.deepEqual(actual,expected);
   const panel=page.locator('#sample');await panel.locator('details').evaluateAll(nodes=>nodes.forEach(n=>n.open=true));const rendered=await panel.innerText();for(const r of expected){assert(rendered.includes(r.title));assert(rendered.includes(r.body));assert(rendered.includes(r.evidence));}assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   await writeFile(join(out,id+'.txt'),rendered);await page.screenshot({path:join(out,id+'.png'),fullPage:true});report.checks.push({id,passed:true,contentIds:actual.map(r=>r.contentId),exactText:true,sourceLimitsVisible:true,horizontalOverflow:false});
  }
  const s=newsState();s.paused=true;s.worldNews.nextAt=130;s.worldNews.nextReactionAt=130;s.worldNews.nextWorldAt=220;s.worldNews.nextArcAt=160;
  for(const [i,a] of [articles.find(a=>a.id==='G078004'),articles.find(a=>a.id==='G078007'),oldArticles.find(a=>a.id==='G077013')].entries())s.worldNews.publications.push({id:i+1,articleId:a.id,publishedAt:100,headline:a.headline,body:a.body,category:a.category,place:a.place,sourceLabel:'World desk',evidence:null,read:false});s.worldNews.serial=3;assert.deepEqual(restoreWorldNews(s.worldNews,s),s.worldNews);
  await page.evaluate(async({path,input})=>{document.querySelector('#sample').innerHTML='';const {mountWorldNews}=await import(path+'/world-news-ui.js'),{worldNewsAction}=await import(path+'/world-news.js');window.__input=input;window.__journal=mountWorldNews({getState:()=>window.__input,read:id=>worldNewsAction(window.__input,id)});document.querySelector('#open').onclick=()=>window.__journal.show();},{path:'/'+manifest.assetPath,input:s});
  const open=page.locator('#open'),panel=page.locator('#world-news-reader');await open.click();
  for(const p of s.worldNews.publications){await panel.locator('[data-news-open="'+p.id+'"]').click();const rendered=await panel.innerText();assert(rendered.includes(p.headline));assert(rendered.includes(p.body));assert.equal(await panel.evaluate(n=>n.scrollWidth>n.clientWidth+2),false);await writeFile(join(out,p.articleId+'-'+width+'.txt'),rendered);await page.screenshot({path:join(out,p.articleId+'-'+width+'.png'),fullPage:true});await panel.locator('[data-news-journal]').click();}
  await panel.locator('[data-news-unread]').check();assert.equal(await panel.locator('.news-journal-entry').count(),0);await panel.locator('[data-news-close]').click();assert.equal(await open.evaluate(n=>n===document.activeElement),true);await open.click();assert.equal(await panel.locator('.news-journal-entry').count(),0);await panel.locator('[data-news-clear]').click();assert.equal(await panel.locator('.news-journal-entry').count(),3);await page.keyboard.press('Escape');assert.equal(await panel.getAttribute('open'),null);assert.equal(await open.evaluate(n=>n===document.activeElement),true);
  const after=await page.evaluate(async path=>{const {restoreWorldNews}=await import(path+'/world-news.js');const input=window.__input;input.worldNews=restoreWorldNews(JSON.parse(JSON.stringify(input.worldNews)),input);return input;},'/'+manifest.assetPath);for(const p of s.worldNews.publications)p.read=true;assert.deepEqual(after,s);report.checks.push({id:'news-'+width,passed:true,articleIds:s.worldNews.publications.map(p=>p.articleId),exactText:true,archivedV077:true,readStateRoundtrip:true,closeReopen:true,escape:true,focusReturn:true});await context.close();
 }
 assert.deepEqual(report.errors,[]);assert.equal((await fingerprintFiles(resolve('src'))).sha256,source.sha256);report.passed=true;
}catch(e){report.errors.push(e.stack);throw e;}finally{report.durationMs=performance.now()-started;await writeFile(join(out,'result.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(ok=>server.close(ok));}
console.log(JSON.stringify(report,null,2));
