/** Bounded authored UI projections. No campaign, native ticks, paid actions or earned claims. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import http from 'node:http';
import {createGame,restoreGame} from '../src/engine.js';
import {earthText} from '../src/earth-setting.js';
import {earthObserversView} from '../src/earth-observers.js';
import {HORROR_NEWS_ARTICLES} from '../src/world-news-horror-catalog.js';
import {HORROR_NEWS_INDEX} from '../src/world-news-horror-index.js';
import {HORROR_NEWS_ARCS} from '../src/horror-news-arcs-content.js';
import {WORLD_NEWS_ARCS} from '../src/world-news-arcs-content.js';
import {createWorldNews,restoreWorldNews} from '../src/world-news.js';
import {selectNewsArc,recordNewsArc} from '../src/world-news-arcs.js';
import {hash,normalText,inside,horrorIdentityV075,HORROR_KIND_V075,HORROR_CHECKS_V075,verifyHorrorArtifactsV075,loadHorrorResumeV075} from './verify-horror-release-v075.mjs';
const require=createRequire(import.meta.url);
const clock=t=>`${Math.floor(t/3600)}h ${Math.floor(t%3600/60)}m`;
const noNews=state=>{const copy=structuredClone(state);delete copy.worldNews;return copy;};
function currentBody(){
 const s=createGame();s.paused=true;s.elapsed=1000;
 s.planetaryAwakening={stages:[{id:'cortex',mode:'active',components:[{theaterId:'sa_southern',startedAt:0,livingKg:100,targetKg:100,workKg:200,mineralKg:20}]}],pools:{sa_southern:{fuelKg:0,lostKg:0,receipts:[{id:'authored-paid-cortex',theaterId:'sa_southern',at:0,purpose:'planetary-awakening:cortex'}]}}};
 return s;
}
function historicalBody(){
 const s=createGame();s.paused=true;s.elapsed=1000;
 // Isolated historical projection, not a restorable earned population ledger.
 s.lifeAccount={receipts:[{sourceSystem:'authored-body-receipt',sourceId:'sa_southern',eventId:'observed-outcome',at:100,people:2,outcome:'consumed'}]};return s;
}
function standalone(articleId){
 const a=HORROR_NEWS_INDEX.find(a=>a.id===articleId),text=HORROR_NEWS_ARTICLES.find(a=>a.id===articleId);assert(a&&text,'Final catalog required: '+articleId);
 const s=createGame();s.paused=true;s.elapsed=100;s.worldNews=createWorldNews({elapsed:0});
 const e={id:'authored-ui-'+a.id,trigger:a.trigger,at:80,theaterId:'eu_central',witness:'eu_atlantic',reporterTheaterId:'eu_atlantic',capability:a.capability||null,eventKind:a.eventKinds?.[0]||null};
 const p={id:1,articleId:a.id,publishedAt:100,headline:text.headline,body:text.body,place:text.place,category:text.category,sourceLabel:'Authored surviving reporting desk',evidence:e,read:false};
 s.worldNews.publications=[p];s.worldNews.serial=1;s.worldNews.nextAt=110;s.worldNews.nextReactionAt=110;return s;
}
function chain(branch){
 const a=HORROR_NEWS_ARCS[0];assert(a?.kind==='causal');const s=createGame();s.paused=true;s.elapsed=100;const m=s.worldNews=createWorldNews({elapsed:0});
 for(const step of [a.steps[0],a.steps[1],a.resolutions[branch]]){
  const e={trigger:step.triggers[0],id:`${step.eventKinds?.[0]||'observation'}:authored-chain:${s.elapsed}`,at:s.elapsed,theaterId:'an_refuges',witness:'an_refuges',reporterTheaterId:'an_refuges',capability:null,eventKind:step.eventKinds?.[0]||null,eventSiteId:'city'};
  m.arcCursor=WORLD_NEWS_ARCS.length;const c=selectNewsArc(s,m,{facts:[e],uses:new Map(),regionViable:()=>false,reporterAlive:()=>true});assert.equal(c?.arc.id,a.id);
  const p={id:++m.serial,articleId:c.text.id,headline:c.text.headline,body:c.text.body,category:c.text.category,place:c.text.place,arc:c.arc,evidence:c.evidence,publishedAt:s.elapsed,sourceLabel:'Authored surviving reporting desk',read:false};m.publications.push(p);recordNewsArc(m,p,c.nextCursor);s.elapsed+=a.delaySeconds;
 }
 assert.equal(m.publications.at(-1).arc.branch,branch);m.nextAt=s.elapsed+10;m.nextWorldAt=s.elapsed+10;m.nextReactionAt=s.elapsed+10;m.nextArcAt=s.elapsed+10;return s;
}
export function horrorSamplesV075(){
 assert.equal(HORROR_NEWS_ARTICLES.length,240,'Do not launch against provisional authoring');
 const body=(id,input)=>{const before=structuredClone(input),expected=earthObserversView(input).bodyRecords.filter(r=>r.passageId);assert.deepEqual(input,before);assert(expected.length>0&&expected.length<=3);return {id,kind:'creature',input,expected};};
 const news=(id,input)=>{assert.deepEqual(restoreWorldNews(input.worldNews,input),input.worldNews);assert.deepEqual(restoreGame(input).worldNews,input.worldNews);return {id,kind:'news',input,expected:input.worldNews.publications.map(p=>({articleId:p.articleId,headline:p.headline,body:p.body,publishedAt:p.publishedAt,evidenceAt:p.evidence.at,arc:p.arc||null}))};};
 return [body('creature-current',currentBody()),body('creature-history',historicalBody()),news('news-a',standalone('H001')),news('news-b',standalone('H121')),news('arc-continued',chain('continued')),news('arc-disrupted',chain('disrupted'))];
}
export function assertHorrorRenderedV075(sample,rendered){
 const text=normalText(rendered);for(const r of sample.expected){
  const strings=sample.kind==='creature'?[earthText(r.title),earthText(r.body),earthText(r.evidence)]:[r.headline,r.body];
  for(const s of strings)assert(text.includes(normalText(s)),sample.id+': missing exact rendered source: '+s.slice(0,90));
  if(sample.kind==='news')for(const date of ['source record dated '+clock(r.evidenceAt),'Published '+clock(r.publishedAt)])assert(text.toLocaleLowerCase('en-US').includes(normalText(date).toLocaleLowerCase('en-US')),sample.id+': missing exact date (CSS case ignored): '+date);
 }assert(!/\{[A-Za-z][A-Za-z0-9_:-]*\}/.test(rendered),'No unresolved authored placeholder');
}
export async function runHorrorBrowserV075(){
 const identity=await horrorIdentityV075(),samples=horrorSamplesV075();
 if(process.argv.includes('--preflight-only'))return {kind:HORROR_KIND_V075,passed:true,browserChecksRun:false,identity,checks:HORROR_CHECKS_V075,scope:'Authored projection and news save validation only; no browser or native campaign.'};
 const ci=process.env.GITHUB_ACTIONS==='true';assert(ci||process.argv.includes('--cloud-local'),'Use real GitHub Actions or explicit --cloud-local; never spoof CI');
 const out=process.env.HORROR_V075_OUT||'browser-results/horror-v075';try{await access(out);throw Error('Do not overwrite evidence: '+out);}catch(e){if(e.code!=='ENOENT')throw e;}await mkdir(out,{recursive:true});
 const execution={environment:ci?'github-actions':'cloud-local',commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),runId:ci?process.env.GITHUB_RUN_ID:null,runAttempt:ci?process.env.GITHUB_RUN_ATTEMPT:null,runUrl:ci?'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/'+process.env.GITHUB_RUN_ID:null,branch:ci?process.env.GITHUB_REF:null,executablePath:ci?null:'/usr/bin/chromium',nodeVersion:process.version,playwrightVersion:require('playwright/package.json').version};
 if(ci){assert.equal(process.env.CAMPAIGN_SOURCE_SHA||process.env.GITHUB_SHA,execution.commit);assert.equal(execution.branch,'refs/heads/development/connected-pacing-v043');}
 else{execution.launcherSha256=hash(await readFile('/usr/bin/chromium'));execution.browserBinarySha256=hash(await readFile('/usr/lib/chromium/chromium'));}
 const started=performance.now(),report={kind:HORROR_KIND_V075,passed:false,identity,execution,campaignAcceptance:false,nativeSeconds:0,authoredInputs:true,scope:'Desktop and phone rendering of authored current/historical creature projections and six authored news-chain outcomes. Shipped earthObserversView/Panel and mountWorldNews, native read action and news/full-save restore. No native progression, real reporter attainment, paid choice, or earned ending is asserted.',checks:[],errors:[]};
 const completed=new Map(),explicitResume=process.env.HORROR_V075_RESUME||process.argv.find(a=>a.startsWith('--resume-from='))?.slice(14),reviewedResume=await loadHorrorResumeV075(identity,{explicitPath:explicitResume}),resumePath=reviewedResume?.path||explicitResume;
 if(resumePath){
  const raw=await readFile(inside(process.cwd(),resumePath)),prior=JSON.parse(raw);assert.equal(prior.kind,report.kind);assert.equal(prior.passed,false,'Do not replay completed acceptance');if(!reviewedResume)assert.deepEqual(prior.identity,identity,'Changed source/build/recipe requires a reviewed changed-case plan');
  await verifyHorrorArtifactsV075(prior,dirname(inside(process.cwd(),resumePath)));
  for(const c of prior.checks.filter(c=>c.passed)){assert(HORROR_CHECKS_V075.includes(c.id)&&!completed.has(c.id));for(const a of c.artifacts)await writeFile(inside(out,a.path),await readFile(inside(dirname(resumePath),a.path)));completed.set(c.id,{...c,carried:true});}
  report.resume={path:resumePath,sha256:hash(raw),completedIds:[...completed.keys()],policy:'Exact-identity failed/unreached only',...(reviewedResume?{amendment:reviewedResume.amendment,planSha256:reviewedResume.planSha256}: {})};
 }
 const persist=async()=>{report.durationMs=performance.now()-started;await writeFile(join(out,'result.json'),JSON.stringify(report,null,2)+'\n');};await persist();
 const root=resolve('dist'),manifest=JSON.parse(await readFile(join(root,'build-manifest.json')));
 const server=http.createServer(async(req,res)=>{try{let p=resolve(root,'.'+new URL(req.url,'http://local').pathname);assert(p===root||p.startsWith(root+'/'));if(p===root)p=join(p,'index.html');res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'application/octet-stream','Cache-Control':'no-store'});res.end(await readFile(p));}catch{res.writeHead(404);res.end();}});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 let browser;try{
  browser=await require('playwright').chromium.launch({headless:true,...(ci?{}:{executablePath:'/usr/bin/chromium',args:['--no-sandbox']})});execution.browserVersion=browser.version();
  for(const sample of samples)for(const width of [1440,390]){
   const id=sample.id+'-'+width;if(completed.has(id)){report.checks.push(completed.get(id));await persist();continue;}
   assert(performance.now()-started<160000,'Stop before external 180s renderer budget');
   const c={id,width,passed:false,authoredReadOnly:true,execution:{...execution},elapsedBefore:sample.input.elapsed,artifacts:[]};report.checks.push(c);
   const put=async(name,data)=>{const b=typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data,null,2)+'\n',path=id+'-'+name;await writeFile(inside(out,path),b);c.artifacts.push({path,sha256:hash(b)});};
   await put('input.json',sample.input);await put('expected.json',sample.expected);
   const context=await browser.newContext({viewport:{width,height:width===390?844:1000},isMobile:width===390,hasTouch:width===390,reducedMotion:'reduce'});const page=await context.newPage();page.setDefaultTimeout(15000);
   page.on('pageerror',e=>report.errors.push(id+': '+e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(id+': '+m.text());});
   // The app receives an ordinary paused base save. The authored projection is
   // mounted separately, never imported as attained anatomy or reporter proof.
   const base=createGame();base.paused=true;if(sample.kind==='news'){base.openingGuidance.dismissed=true;await put('base-save.json',base);}if(sample.kind==='creature')base.event={id:'echo',eyebrow:'Authored read-only renderer QA',title:'Authored body sample',body:'Presentation fixture only.',choices:[{id:'listen',label:'Do not execute',description:''},{id:'answer',label:'Do not execute',description:''}]};
   assert.deepEqual(restoreGame(base).event,base.event);await context.addInitScript(s=>localStorage.setItem('the-long-hunger:v1',JSON.stringify(s)),base);await page.goto('http://127.0.0.1:'+server.address().port+'/');
   let panel,after,rendered='',renderedHtml='';
   if(sample.kind==='creature'){
    panel=page.getByRole('dialog',{name:'Authored body sample',exact:true});await panel.waitFor({state:'visible'});
    const projected=await panel.evaluate(async(node,{path,input})=>{const {earthObserversView}=await import(path+'/earth-observers.js'),{earthObserversPanel}=await import(path+'/earth-observers-ui.js');window.__horrorInput=input;const view=earthObserversView(input);node.innerHTML='<p>AUTHORED READ-ONLY PRESENTATION. NO CAMPAIGN PROGRESS.</p>'+earthObserversPanel(view);return view.bodyRecords.filter(r=>r.passageId);},{path:'/'+manifest.assetPath,input:sample.input});assert.deepEqual(projected,sample.expected);
    const record=panel.locator('[data-key="'+sample.expected[0].id+'"]'),summary=record.locator(':scope > summary');
    await summary.click();assert.equal(await record.getAttribute('open'),null);await summary.click();assert.notEqual(await record.getAttribute('open'),null);c.detailsToggle=true;
    for(const details of await panel.locator('details').all())if(await details.getAttribute('open')===null)await details.locator(':scope > summary').click();
    rendered=await panel.innerText();renderedHtml=await panel.innerHTML();await panel.evaluate(node=>node.scrollTop=0);await put('top.png',await page.screenshot({fullPage:true}));await record.locator('details').last().scrollIntoViewIfNeeded();await put('detail.png',await page.screenshot({fullPage:true}));
    c.sourceLimitsVisible=await record.getByText('Source and limits',{exact:true}).isVisible();c.recordIds=sample.expected.map(r=>r.id);
    const repeated=await page.evaluate(async path=>{const {earthObserversView}=await import(path+'/earth-observers.js');return earthObserversView(window.__horrorInput).bodyRecords.filter(r=>r.passageId);},'/'+manifest.assetPath);assert.deepEqual(repeated,projected);c.projectionStable=true;after=await page.evaluate(()=>window.__horrorInput);assert.deepEqual(after,sample.input);
   }else{
    await page.evaluate(async({path,input})=>{
     const {mountWorldNews}=await import(path+'/world-news-ui.js'),{worldNewsAction}=await import(path+'/world-news.js');
     document.querySelector('#world-news-ticker')?.setAttribute('id','game-world-news-ticker');document.querySelector('#world-news-reader')?.setAttribute('id','game-world-news-reader');
     window.__horrorInput=input;window.__horrorNews=mountWorldNews({getState:()=>window.__horrorInput,read:id=>worldNewsAction(window.__horrorInput,id),pause:()=>{window.__horrorInput.paused=true;}});
     const button=document.createElement('button');button.id='horror-journal';button.textContent='Open authored news sample';button.style.position='fixed';button.style.top='0';button.style.zIndex='100';button.onclick=()=>window.__horrorNews.show();document.body.append(button);
    },{path:'/'+manifest.assetPath,input:sample.input});
    const open=page.locator('#horror-journal');await open.focus();c.openerFocused=await open.evaluate(el=>el===document.activeElement);assert.equal(c.openerFocused,true,'The isolated journal opener must own focus before opening');await page.keyboard.press('Enter');panel=page.locator('#world-news-reader');await panel.waitFor({state:'visible'});
    const publications=sample.input.worldNews.publications;
    await panel.locator('[data-news-query]').fill(publications.at(-1).headline);assert.equal(await panel.locator('.news-journal-entry').count(),1);await panel.locator('[data-news-clear]').click();assert.equal(await panel.locator('.news-journal-entry').count(),publications.length);c.archiveSearch=true;
    for(const [i,p] of publications.entries()){
     await panel.locator('[data-news-open="'+p.id+'"]').click();if(p.arc){await panel.locator('.news-related > summary').click();for(const other of publications.filter(x=>x.id!==p.id))assert((await panel.locator('.news-related').innerText()).includes(other.headline));}assert.equal(await panel.evaluate(node=>document.documentElement.scrollWidth>innerWidth+2||node.scrollWidth>node.clientWidth+2),false,'Article width '+p.articleId);const text=await panel.innerText();assertHorrorRenderedV075({...sample,expected:[sample.expected[i]]},text);rendered+=text+'\n';renderedHtml+=await panel.innerHTML()+'\n';
     if(i===0){await panel.evaluate(node=>node.scrollTop=0);await put('top.png',await page.screenshot({fullPage:true}));await panel.locator('.news-provenance').scrollIntoViewIfNeeded();await put('detail.png',await page.screenshot({fullPage:true}));}
     if(p.arc){assert.equal(await panel.locator('.news-related [data-news-open]').count(),2);c.relatedReports=true;await panel.locator('[data-news-chain]').click();assert.equal(await panel.locator('.news-journal-entry').count(),3);assert((await panel.locator('.news-chain-filter').innerText()).includes(HORROR_NEWS_ARCS[0].title));c.threadFilter=true;}
     else await panel.locator('[data-news-journal]').click();
    }
    c.articlesRead=publications.length;await panel.locator('[data-news-unread]').check();assert.equal(await panel.locator('.news-journal-entry').count(),0);c.unreadFilter=true;
    await panel.locator('[data-news-close]').click();assert.equal(await panel.getAttribute('open'),null);c.focusAfterClose=await page.evaluate(()=>({id:document.activeElement?.id||null,tag:document.activeElement?.tagName||null,dialogs:[...document.querySelectorAll('[role=dialog],dialog[open]')].map(el=>el.getAttribute('aria-label'))}));assert.equal(await open.evaluate(el=>el===document.activeElement),true,'News close must return focus to its actual opener');c.focusReturn=true;
    await open.click();assert.equal(await panel.locator('.news-journal-entry').count(),0);await panel.locator('[data-news-clear]').click();assert.equal(await panel.locator('.news-journal-entry').count(),publications.length);
    await page.keyboard.press('Escape');assert.equal(await panel.getAttribute('open'),null);await open.click();c.closeReopen=true;
    after=await page.evaluate(async path=>{const {restoreGame}=await import(path+'/engine.js');localStorage.setItem('horror-v075-authored-save',JSON.stringify(window.__horrorInput));const restored=restoreGame(JSON.parse(localStorage.getItem('horror-v075-authored-save')));window.__horrorInput=restored;return restored;},'/'+manifest.assetPath);
    assert.deepEqual(noNews(after),noNews(sample.input));const expected=structuredClone(sample.input);for(const p of expected.worldNews.publications)p.read=true;assert.deepEqual(after,expected);c.readSaveRoundtrip=true;c.exactSourceDates=true;
   }
   assertHorrorRenderedV075(sample,rendered);c.exactText=true;await put('rendered.txt',rendered);await put('rendered.html',renderedHtml);await put('after.json',after);
   c.elapsedAfter=after.elapsed;assert.equal(c.elapsedAfter,c.elapsedBefore);c.physicalOwnersUnchanged=true;
   c.horizontalOverflow=await panel.evaluate(node=>document.documentElement.scrollWidth>innerWidth+2||node.scrollWidth>node.clientWidth+2);assert.equal(c.horizontalOverflow,false,id+' horizontal overflow');
   assert.deepEqual(report.errors,[],id+' runtime errors');c.passed=true;await context.close();await persist();
  }
  assert.deepEqual(await horrorIdentityV075(),identity,'Sources changed during acceptance');report.passed=true;
 }catch(e){report.errors.push(e.stack);report.resumeRequired={passed:report.checks.filter(c=>c.passed).map(c=>c.id),failed:report.checks.filter(c=>!c.passed).map(c=>c.id),instruction:'Preserve passed exact-identity checks. Changed recipes require a reviewed changed-case plan, never a silent fresh replay.'};throw e;}finally{await persist();await browser?.close();await new Promise(ok=>server.close(ok));}return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(JSON.stringify(await runHorrorBrowserV075(),null,2));
