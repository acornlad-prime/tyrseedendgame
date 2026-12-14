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
import {LIFE_STORY_ARCS} from '../src/life-story-content.js';
import {lifeStoryMoment} from '../src/life-story-ui.js';
import {livingEarthStoryMoment} from '../src/living-earth-story-ui.js';
import {earthPressureStoryMoment} from '../src/earth-pressure-story-ui.js';
import {lifeRhythmCodaPanel} from '../src/life-rhythm-ui.js';
import {personalClosingEncounter} from '../src/epilogue.js';
import {hash,proveProseDeltaV073,proseIdentityV073} from './verify-prose-release-v073.mjs';
const require=createRequire(import.meta.url);
const normalize=s=>s.replace(/\s+/g,' ').trim();
const appEscape=value=>earthText(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function expectedProseV073(sample){
 const text=sample.textTransform==='earthText'?earthText:value=>String(value??'');
 return {body:text(sample.body),choices:sample.choices.map(c=>({label:text(c.label),description:text(c.description)}))};
}
export function assertRenderedProseV073(sample,rendered){
 const expected=expectedProseV073(sample),text=normalize(rendered);
 assert(text.includes(normalize(expected.body)),sample.id+': exact rendered body missing');
 for(const [i,choice] of expected.choices.entries()){
  assert(text.includes(normalize(choice.label)),sample.id+': choice '+i+' label missing: '+choice.label);
  if(choice.description)assert(text.includes(normalize(choice.description)),sample.id+': choice '+i+' description missing: '+choice.description);
 }
 assert(!/\{[A-Za-z][A-Za-z0-9_:-]*\}/.test(rendered),'No unresolved authored placeholders');
}

export function proseSamplesV073(){
 const samples=[];
 for(const [id,definition,contact] of [['early-character',STORY_EVENTS.find(e=>e.id==='story_word_for_hunger'),'Ilya'],['late-character',STORY_EVENTS.find(e=>e.id==='story_contact_last_bottle'),'Sora']]){
  const state=createGame();state.paused=true;state.campaign.act=definition.act;state.flags.visitorLost=contact==='Sora';
  state.story.pending={eventId:definition.id,openedAt:0,sourceSiteId:'hollow',focusSiteId:definition.siteId||'hollow',daughterId:null,daughterPlaceId:null,contact};
  const pending=storyView(state).pending;state.event={id:pending.id,eyebrow:pending.eyebrow,title:pending.title,body:pending.body,choices:pending.choices.map(({id,label,description})=>({id,label,description}))};
  assert.deepEqual(restoreGame(state).event,state.event);
  samples.push({id,textTransform:'earthText',source:'src/story-content.js',renderer:'native storyView -> shipped app eventChoiceControls',authoredId:definition.id,title:pending.title,body:pending.body,choices:pending.choices,state});
 }
 const state=createGame();state.paused=true;
 const world=LIVING_EARTH_STORY_SCENES[0],pressure=EARTH_PRESSURE_STORY_SCENES.at(-1);
 for(const [id,e,key,renderer,source]of [['early-world',world,'livingEarthStory',livingEarthStoryMoment,'src/living-earth-story-content.js'],['late-world',pressure,'earthPressureStory',earthPressureStoryMoment,'src/earth-pressure-story-content.js']]){
  const pending={...e,campaignName:'Authored presentation sample',siteName:'Coastal basin',characters:[],correspondence:'Read-only authored renderer QA; not an earned arrival.',choices:e.choices.map(c=>({...c,options:[],cost:null,reason:'',disabledReason:''}))};
  samples.push({id,textTransform:id==='early-world'?'earthText':'identity',source,renderer:renderer.name,authoredId:e.id,title:e.title,body:e.body,choices:pending.choices,html:renderer(state,{[key]:{pending}},{escape:appEscape})});
 }
 const thread=LIFE_STORY_ARCS[0],scene=thread.scenes[0],context={siteId:'hollow',actorId:'ilya'};
 const pending={id:scene.id,name:thread.name,title:scene.title,category:thread.category,siteName:'The hollow',body:scene.body(state,context),choices:scene.choices(state,context)};
 samples.push({id:'life-character',textTransform:'earthText',source:'src/life-story-content.js',renderer:'lifeStoryMoment',authoredId:scene.id,title:scene.title,body:pending.body,choices:pending.choices,html:lifeStoryMoment(state,{lifeStory:{pending}},{escape:appEscape})});
 const endingState=createGame();endingState.ending={kind:'extinction',title:'Authored coda sample',body:''};const closing=personalClosingEncounter(endingState);
 samples.push({id:'ending',source:'src/epilogue.js',renderer:'personalClosingEncounter -> lifeRhythmCodaPanel',authoredId:'personalClosingEncounter/extinction',title:closing.title,body:closing.body,choices:closing.choices,html:lifeRhythmCodaPanel(endingState,{lifeRhythm:{coda:closing}})});
 return samples;
}
export async function runProseBrowserV073(){
 const ci=process.env.GITHUB_ACTIONS==='true';assert(ci||process.argv.includes('--cloud-local'),'Use real GitHub Actions or explicit --cloud-local; never spoof CI');
 const out=process.env.PROSE_V073_OUT||'browser-results/prose-v073';try{await access(out);throw Error('Do not overwrite existing evidence: '+out);}catch(e){if(e.code!=='ENOENT')throw e;}await mkdir(out,{recursive:true});
 const identity=await proseIdentityV073(),proof=await proveProseDeltaV073();
 const execution={environment:ci?'github-actions':'cloud-local',commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),runId:ci?process.env.GITHUB_RUN_ID:null,runUrl:ci?'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/'+process.env.GITHUB_RUN_ID:null,executablePath:ci?null:'/usr/bin/chromium',nodeVersion:process.version,playwrightVersion:require('playwright/package.json').version};
 if(ci){assert.equal(process.env.CAMPAIGN_SOURCE_SHA||process.env.GITHUB_SHA,execution.commit);assert.equal(process.env.GITHUB_REF,'refs/heads/development/connected-pacing-v043');}
 else{execution.launcherSha256=hash(await readFile('/usr/bin/chromium'));execution.browserBinarySha256=hash(await readFile('/usr/lib/chromium/chromium'));}
 const report={kind:'prose-render-acceptance-v073',passed:false,identity,proof,execution,campaignAcceptance:false,nativeSeconds:0,scope:'Native storyView and shipped story modal; actual world, pressure, life and coda renderers mounted read-only in the shipped styled modal. Authored states only. Native scene availability, paid choices, and ending attainment are not exercised.',checks:[],errors:[]};
 // A checked-in resume plan or explicit path may compose completed checks only
 // when source, build, recipe and proof are exact. A harness repair fails closed.
 let resumePlan;let resumePath=process.env.PROSE_V073_RESUME||process.argv.find(a=>a.startsWith('--resume-from='))?.slice(14),resumePin;
 if(!resumePath){try{const plan=JSON.parse(await readFile('docs/qa/prose-release-v073/resume.json'));resumePlan=plan;resumePath=plan.path;resumePin=plan.sha256;}catch(e){if(e.code!=='ENOENT')throw e;}}
 const completed=new Map();
 if(resumePath){
  assert(!resumePath.startsWith('/')&&!resumePath.split('/').includes('..'),'Repository-relative resume report');
  const raw=await readFile(resumePath);if(resumePin)assert.equal(hash(raw),resumePin);const prior=JSON.parse(raw);
  assert.equal(prior.kind,report.kind);assert.equal(prior.passed,false,'Never replay a finished acceptance');
  if(resumePlan?.kind==='prose-v073-reviewed-zero-completed-harness-repair'){
   assert.deepEqual(prior.checks.map(c=>({id:c.id,passed:c.passed})),[{id:'early-character-1440',passed:false}]);
   assert.equal(prior.execution.runId,'42399837061');assert.equal(prior.execution.commit,'7c9841e096cf21ecdf65c4c0bcacd460eb8eaf51');
   const {recipe:oldRecipe,...oldBuild}=prior.identity,{recipe:newRecipe,...newBuild}=identity;assert.deepEqual(newBuild,oldBuild,'No runtime/build change in the renderer assertion repair');
   const changed=Object.keys(newRecipe).filter(p=>newRecipe[p]!==oldRecipe[p]);assert.deepEqual(changed,['scripts/prose-browser-v073.mjs']);
   assert.deepEqual(resumePlan.changedRecipes,changed.map(path=>({path,beforeSha256:oldRecipe[path],afterSha256:newRecipe[path]})));
   assert.deepEqual(resumePlan.completed,[]);assert.deepEqual(resumePlan.failed,['early-character-1440']);
  }else assert.deepEqual(prior.identity,identity,'Harness/source/build changed: stop and review exact changed-case scope');
  assert.deepEqual(prior.proof,proof);
  for(const c of prior.checks.filter(c=>c.passed)){
   assert(!completed.has(c.id));for(const f of c.artifacts){assert(!f.path.includes('..')&&!f.path.startsWith('/'));const b=await readFile(join(dirname(resumePath),f.path));assert.equal(hash(b),f.sha256);await writeFile(join(out,f.path),b);}completed.set(c.id,{...c,carried:true});
  }
  report.resume={...(resumePlan?{reviewedPlan:resumePlan,reviewedPlanSha256:hash(await readFile('docs/qa/prose-release-v073/resume.json'))}:{}),path:resumePath,sha256:hash(raw),completedIds:[...completed.keys()],policy:'Exact-identity passed checks retained; execute only failed/unreached checks.'};
 }
 const persist=()=>writeFile(join(out,'result.json'),JSON.stringify(report,null,2)+'\n');await persist();
 const root=resolve('dist');const server=http.createServer(async(req,res)=>{try{let p=resolve(root,'.'+new URL(req.url,'http://local').pathname);assert(p===root||p.startsWith(root+'/'));if(p===root)p=join(p,'index.html');res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'application/octet-stream','Cache-Control':'no-store'});res.end(await readFile(p));}catch{res.writeHead(404);res.end();}});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 let browser;try{
 const {chromium}=require('playwright');browser=await chromium.launch({headless:true,...(ci?{}:{executablePath:'/usr/bin/chromium',args:['--no-sandbox']})});execution.browserVersion=browser.version();
 for(const sample of proseSamplesV073())for(const width of [1440,390]){
  const carried=completed.get(sample.id+'-'+width);if(carried){report.checks.push(carried);await persist();continue;}
  const c={id:sample.id+'-'+width,passed:false,authoredReadOnly:true,execution:{...execution},source:sample.source,renderer:sample.renderer,authoredId:sample.authoredId,artifacts:[]};report.checks.push(c);
  const put=async(name,data)=>{const path=c.id+'-'+name,b=typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data,null,2)+'\n';await writeFile(join(out,path),b);c.artifacts.push({path,sha256:hash(b)});};
  const input=sample.state||createGame();input.paused=true;
  if(!sample.state)input.event={id:'echo',eyebrow:'Authored read-only renderer sample',title:sample.title,body:'Presentation fixture only.',choices:[{id:'listen',label:'Do not execute',description:''},{id:'answer',label:'Do not execute',description:''}]};
  const state=restoreGame(input);assert.deepEqual(state.event,input.event);c.elapsedBefore=state.elapsed;await put('input.json',state);await put('authored-sample.json',sample);
  if(sample.html)await put('renderer.html',sample.html);
  const context=await browser.newContext({viewport:{width,height:width===390?844:1000},isMobile:width===390,hasTouch:width===390,reducedMotion:'reduce'});const page=await context.newPage();page.setDefaultTimeout(20000);
  page.on('pageerror',e=>report.errors.push(c.id+': '+e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(c.id+': '+m.text());});
  await context.addInitScript(s=>localStorage.setItem('the-long-hunger:v1',JSON.stringify(s)),state);await page.goto('http://127.0.0.1:'+server.address().port+'/');
  const dialog=page.getByRole('dialog',{name:earthText(sample.title),exact:true});await dialog.waitFor({state:'visible'});if(sample.html)await dialog.evaluate((node,html)=>{node.innerHTML='<p>AUTHORED READ-ONLY RENDERER QA. NO CAMPAIGN PROGRESS.</p>'+html;},sample.html);
  const text=await dialog.innerText();await put('rendered.txt',text);await put('expected-rendered.json',expectedProseV073(sample));await put('rendered.html',await dialog.innerHTML());await put('top.png',await page.screenshot({fullPage:true}));
  await dialog.locator('button').last().scrollIntoViewIfNeeded();await put('choices.png',await page.screenshot({fullPage:true}));
  assertRenderedProseV073(sample,text);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));c.elapsedAfter=saved.elapsed;assert.equal(c.elapsedAfter,c.elapsedBefore);assert.equal(saved.paused,true);assert.deepEqual(report.errors,[],c.id+' browser errors');c.passed=true;await context.close();await persist();
 }
 assert.deepEqual(report.errors,[]);report.passed=true;
 }catch(e){report.errors.push(e.stack);report.resumeRequired={passed:report.checks.filter(c=>c.passed).map(c=>c.id),failed:report.checks.filter(c=>!c.passed).map(c=>c.id),instruction:'Retain completed exact-identity checks. Do not fresh-replay; a changed harness requires a reviewed changed-case plan.'};throw e;}finally{await persist();await browser?.close();await new Promise(ok=>server.close(ok));}return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(JSON.stringify(await runProseBrowserV073(),null,2));
