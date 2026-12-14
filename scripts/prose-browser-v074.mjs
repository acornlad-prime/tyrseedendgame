/** Paused authored presentation samples, never earned progression or a campaign. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import http from 'node:http';
import {createGame,restoreGame} from '../src/engine.js';
import {STORY_EVENTS} from '../src/story-content.js';
import {LIVING_EARTH_STORY_SCENES} from '../src/living-earth-story-content.js';
import {EARTH_PRESSURE_STORY_SCENES} from '../src/earth-pressure-story-content.js';
import {earthText} from '../src/earth-setting.js';
import {storyView} from '../src/story.js';
import {livingEarthStoryMoment} from '../src/living-earth-story-ui.js';
import {earthPressureStoryMoment} from '../src/earth-pressure-story-ui.js';
import {LIVING_EARTH_LIFE_SCENES} from '../src/living-earth-life-content.js';
import {WORLD_NEWS_ARTICLES} from '../src/world-news-catalog.js';
import {WORLD_NEWS_ARC_ARTICLES} from '../src/world-news-arcs-content.js';
import {hungerSovereigntyView} from '../src/hunger-sovereignty.js';
import {hungerSovereigntyPanel} from '../src/hunger-sovereignty-ui.js';
import {hiveMutationsView} from '../src/hive-mutations.js';
import {hiveMutationsPanel} from '../src/hive-mutations-ui.js';
import {hash,proveProseDeltaV074,proseIdentityV074} from './verify-prose-release-v074.mjs';
const require=createRequire(import.meta.url);
const normalize=s=>s.replace(/\s+/g,' ').trim();
const appEscape=value=>earthText(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function expectedProseV074(sample){
 const text=sample.textTransform==='earthText'?earthText:value=>String(value??'');
 return {title:text(sample.title),body:text(sample.body),extra:(sample.extra||[]).map(text),choices:sample.choices.map(c=>({label:text(c.label),description:text(c.description)}))};
}
export function assertRenderedProseV074(sample,rendered){
 const expected=expectedProseV074(sample),text=normalize(rendered);
 assert(text.includes(normalize(expected.title)),sample.id+': exact headline/title missing');
 for(const extra of expected.extra)assert(text.includes(normalize(extra)),sample.id+': exact supplementary prose missing');
 assert(text.includes(normalize(expected.body)),sample.id+': exact rendered body missing');
 for(const [i,choice] of expected.choices.entries()){
  assert(text.includes(normalize(choice.label)),sample.id+': choice '+i+' label missing: '+choice.label);
  if(choice.description)assert(text.includes(normalize(choice.description)),sample.id+': choice '+i+' description missing: '+choice.description);
 }
 assert(!/\{[A-Za-z][A-Za-z0-9_:-]*\}/.test(rendered),'No unresolved authored placeholders');
}

export function proseSamplesV074(){
 const samples=[];
 const definition=STORY_EVENTS.find(e=>e.id==='story_mortar_seam');
 const state=createGame();state.paused=true;state.campaign.act=definition.act;
 state.story.pending={eventId:definition.id,openedAt:0,sourceSiteId:'hollow',focusSiteId:definition.siteId||'hollow',daughterId:null,daughterPlaceId:null,contact:'Ilya'};
 const pending=storyView(state).pending;state.event={id:pending.id,eyebrow:pending.eyebrow,title:pending.title,body:pending.body,choices:pending.choices.map(({id,label,description})=>({id,label,description}))};
 assert.deepEqual(restoreGame(state).event,state.event);
 samples.push({id:'early-character',textTransform:'earthText',source:'src/story-content.js',renderer:'native storyView -> shipped app eventChoiceControls',authoredId:definition.id,title:pending.title,body:pending.body,choices:pending.choices,state});
 for(const [id,e,key,renderer,source]of [
 ['earth-world',LIVING_EARTH_STORY_SCENES[0],'livingEarthStory',livingEarthStoryMoment,'src/living-earth-story-content.js'],
 ['earth-life-wave',LIVING_EARTH_LIFE_SCENES[0],'livingEarthStory',livingEarthStoryMoment,'src/living-earth-life-content.js'],
 ['earth-pressure',EARTH_PRESSURE_STORY_SCENES.at(-1),'earthPressureStory',earthPressureStoryMoment,'src/earth-pressure-story-content.js']]){
  const model={...e,campaignName:'Authored presentation sample',siteName:'Coastal basin',characters:[],correspondence:'Read-only authored renderer QA; not an earned arrival.',choices:e.choices.map(c=>({...c,description:c.description||c.outcomeIntent,options:[],cost:null,reason:'',disabledReason:''}))};
  samples.push({id,textTransform:id==='earth-pressure'?'identity':'earthText',source,renderer:renderer.name,authoredId:e.id,title:e.title,body:e.body,choices:model.choices,html:renderer(state,{[key]:{pending:model}},{escape:appEscape})});
 }
 const policy=hungerSovereigntyView(state);policy.available=true;policy.strategies=policy.strategies.slice(0,1);policy.governments=policy.governments.filter(x=>x.id==='partnership');policy.strategies.forEach(x=>x.revealed=true);policy.governments.forEach(x=>x.revealed=true);
 samples.push({id:'hunger-politics',source:'src/hunger-sovereignty-content.js',renderer:'hungerSovereigntyView -> hungerSovereigntyPanel; authored visibility only',authoredId:'cultivation/partnership',title:'How you feed. How you rule.',body:policy.strategies[0].description,extra:[policy.strategies[0].consequence,policy.governments[0].description,policy.governments[0].consequence],choices:[...policy.strategies,...policy.governments].map(x=>({label:'Fund '+x.name,description:x.description})),html:hungerSovereigntyPanel(state,{hungerSovereignty:policy})});
 // The projected visibility is authored presentation, never emergence/learning evidence.
 const projection=structuredClone(state);projection.microbialOrigin=null;
 const genetics=hiveMutationsView(projection);assert(genetics);
 genetics.nodes=genetics.nodes.filter(n=>n.id==='armor');genetics.branches={adaptations:genetics.branches.adaptations};
 const armor=genetics.nodes[0];assert(armor&&!armor.learned);
 samples.push({id:'body-genetics',source:'src/hive-mutations-content.js',renderer:'hiveMutationsView -> hiveMutationsPanel; authored visibility only; native blocked study quote retained',authoredId:'armor',title:'Genetics & specialized bodies',body:armor.description,extra:[armor.name,armor.quote.acquisition.detail,armor.quote.reason],choices:[{label:armor.quote.name,description:''}],html:hiveMutationsPanel(genetics)});
 for(const [id,article]of [['news-world',WORLD_NEWS_ARTICLES.find(a=>a.id==='W001')],['news-response',WORLD_NEWS_ARTICLES.find(a=>a.id==='R001')],['news-arc',WORLD_NEWS_ARC_ARTICLES.find(a=>a.id==='N001')]]){
  assert(article);const publication={...article,id:1,articleId:article.id,publishedAt:0,read:false};
  samples.push({id,source:article.id.startsWith('N')?'src/world-news-arcs-content.js':'src/world-news-catalog.js',renderer:'shipped mountWorldNews, isolated authored publication, no-op read/pause callbacks',authoredId:article.id,title:article.headline,body:article.body,choices:[{label:'All published news',description:''}],publication});
 }
 return samples;
}
export async function runProseBrowserV074(){
 const ci=process.env.GITHUB_ACTIONS==='true';assert(ci||process.argv.includes('--cloud-local'),'Use real GitHub Actions or explicit --cloud-local; never spoof CI');
 const out=process.env.PROSE_V074_OUT||'browser-results/prose-v074';try{await access(out);throw Error('Do not overwrite existing evidence: '+out);}catch(e){if(e.code!=='ENOENT')throw e;}await mkdir(out,{recursive:true});
 const identity=await proseIdentityV074(),proof=await proveProseDeltaV074();
 const execution={environment:ci?'github-actions':'cloud-local',commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),runId:ci?process.env.GITHUB_RUN_ID:null,runUrl:ci?'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/'+process.env.GITHUB_RUN_ID:null,executablePath:ci?null:'/usr/bin/chromium',nodeVersion:process.version,playwrightVersion:require('playwright/package.json').version};
 if(ci){assert.equal(process.env.CAMPAIGN_SOURCE_SHA||process.env.GITHUB_SHA,execution.commit);assert.equal(process.env.GITHUB_REF,'refs/heads/development/connected-pacing-v043');}
 else{execution.launcherSha256=hash(await readFile('/usr/bin/chromium'));execution.browserBinarySha256=hash(await readFile('/usr/lib/chromium/chromium'));}
 const report={kind:'prose-render-acceptance-v074',passed:false,identity,proof,execution,campaignAcceptance:false,nativeSeconds:0,scope:'Native storyView and shipped story modal; world, pressure, life-wave, policy and body renderers mounted read-only in the styled modal; shipped mountWorldNews with isolated authored publications. Authored states only. Native scene availability, paid choices, and ending attainment are not exercised.',checks:[],errors:[]};
 // A checked-in resume plan or explicit path may compose completed checks only
 // when source, build, recipe and proof are exact. A harness repair fails closed.
 let resumePlan;let resumePath=process.env.PROSE_V074_RESUME||process.argv.find(a=>a.startsWith('--resume-from='))?.slice(14),resumePin;
 if(!resumePath){try{const plan=JSON.parse(await readFile('docs/qa/prose-release-v074/resume.json'));resumePlan=plan;resumePath=plan.path;resumePin=plan.sha256;}catch(e){if(e.code!=='ENOENT')throw e;}}
 const completed=new Map();
 if(resumePath){
  assert(!resumePath.startsWith('/')&&!resumePath.split('/').includes('..'),'Repository-relative resume report');
  const raw=await readFile(resumePath);if(resumePin)assert.equal(hash(raw),resumePin);const prior=JSON.parse(raw);
  assert.equal(prior.kind,report.kind);assert.equal(prior.passed,false,'Never replay a finished acceptance');
  assert.deepEqual(prior.identity,identity,'Harness/source/build changed: stop and review exact changed-case scope');
  assert.deepEqual(prior.proof,proof);
  for(const c of prior.checks.filter(c=>c.passed)){
   assert(!completed.has(c.id));for(const f of c.artifacts){assert(!f.path.includes('..')&&!f.path.startsWith('/'));const b=await readFile(join(dirname(resumePath),f.path));assert.equal(hash(b),f.sha256);await writeFile(join(out,f.path),b);}completed.set(c.id,{...c,carried:true});
  }
  report.resume={...(resumePlan?{reviewedPlan:resumePlan,reviewedPlanSha256:hash(await readFile('docs/qa/prose-release-v074/resume.json'))}:{}),path:resumePath,sha256:hash(raw),completedIds:[...completed.keys()],policy:'Exact-identity passed checks retained; execute only failed/unreached checks.'};
 }
 const persist=()=>writeFile(join(out,'result.json'),JSON.stringify(report,null,2)+'\n');await persist();
 const root=resolve('dist');const server=http.createServer(async(req,res)=>{try{let p=resolve(root,'.'+new URL(req.url,'http://local').pathname);assert(p===root||p.startsWith(root+'/'));if(p===root)p=join(p,'index.html');res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'application/octet-stream','Cache-Control':'no-store'});res.end(await readFile(p));}catch{res.writeHead(404);res.end();}});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 let browser;try{
 const {chromium}=require('playwright');browser=await chromium.launch({headless:true,...(ci?{}:{executablePath:'/usr/bin/chromium',args:['--no-sandbox']})});execution.browserVersion=browser.version();
 for(const sample of proseSamplesV074())for(const width of [1440,390]){
  const carried=completed.get(sample.id+'-'+width);if(carried){report.checks.push(carried);await persist();continue;}
  const c={id:sample.id+'-'+width,passed:false,authoredReadOnly:true,execution:{...execution},source:sample.source,renderer:sample.renderer,authoredId:sample.authoredId,artifacts:[]};report.checks.push(c);
  const put=async(name,data)=>{const path=c.id+'-'+name,b=typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data,null,2)+'\n';await writeFile(join(out,path),b);c.artifacts.push({path,sha256:hash(b)});};
  const input=sample.state||createGame();input.paused=true;
  if(!sample.state&&!sample.publication)input.event={id:'echo',eyebrow:'Authored read-only renderer sample',title:sample.title,body:'Presentation fixture only.',choices:[{id:'listen',label:'Do not execute',description:''},{id:'answer',label:'Do not execute',description:''}]};
  const state=restoreGame(input);assert.deepEqual(restoreGame(state),state,'Used input restore roundtrip');assert.deepEqual(state.event,input.event);c.elapsedBefore=state.elapsed;await put('input.json',state);await put('authored-sample.json',sample);
  if(sample.html)await put('renderer.html',sample.html);
  const context=await browser.newContext({viewport:{width,height:width===390?844:1000},isMobile:width===390,hasTouch:width===390,reducedMotion:'reduce'});const page=await context.newPage();page.setDefaultTimeout(20000);
  page.on('pageerror',e=>report.errors.push(c.id+': '+e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(c.id+': '+m.text());});
  await context.addInitScript(s=>localStorage.setItem('the-long-hunger:v1',JSON.stringify(s)),state);await page.goto('http://127.0.0.1:'+server.address().port+'/');
  let dialog;
  if(sample.publication){
   const manifest=JSON.parse(await readFile('dist/build-manifest.json'));
   await page.evaluate(async({path,publication})=>{
    const {mountWorldNews}=await import(path);
    // Preserve the game's news UI; isolate this authored model under distinct DOM IDs.
    document.querySelector('#world-news-ticker')?.setAttribute('id','game-world-news-ticker');
    document.querySelector('#world-news-reader')?.setAttribute('id','game-world-news-reader');
    const authored={paused:true,elapsed:0,worldNews:{publications:[publication]}};
    window.__proseNews=mountWorldNews({getState:()=>authored,read:()=>{},pause:()=>{}});
    window.__proseNews.show(1);
   },{path:'/'+manifest.assetPath+'/world-news-ui.js',publication:sample.publication});
   dialog=page.locator('#world-news-reader');
  }else{
   dialog=page.getByRole('dialog',{name:earthText(sample.title),exact:true});await dialog.waitFor({state:'visible'});
   if(sample.html)await dialog.evaluate((node,html)=>{node.innerHTML='<p>AUTHORED READ-ONLY RENDERER QA. NO CAMPAIGN PROGRESS.</p>'+html;},sample.html);
  }
  // Reveal optional prose using its native disclosure control, never gameplay commands.
  for(const detail of await dialog.locator('details').all()){if(await detail.getAttribute('open')===null)await detail.locator(':scope > summary').click();}
  const text=await dialog.innerText();await put('rendered.txt',text);await put('expected-rendered.json',expectedProseV074(sample));await put('rendered.html',await dialog.innerHTML());await put('top.png',await page.screenshot({fullPage:true}));
  await dialog.locator('button').last().scrollIntoViewIfNeeded();await put('choices.png',await page.screenshot({fullPage:true}));
  assertRenderedProseV074(sample,text);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));c.elapsedAfter=saved.elapsed;assert.equal(c.elapsedAfter,c.elapsedBefore);assert.equal(saved.paused,true);assert.deepEqual(report.errors,[],c.id+' browser errors');c.passed=true;await context.close();await persist();
 }
 assert.deepEqual(report.errors,[]);report.passed=true;
 }catch(e){report.errors.push(e.stack);report.resumeRequired={passed:report.checks.filter(c=>c.passed).map(c=>c.id),failed:report.checks.filter(c=>!c.passed).map(c=>c.id),instruction:'Retain completed exact-identity checks. Do not fresh-replay; a changed harness requires a reviewed changed-case plan.'};throw e;}finally{await persist();await browser?.close();await new Promise(ok=>server.close(ok));}return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(JSON.stringify(await runProseBrowserV074(),null,2));
