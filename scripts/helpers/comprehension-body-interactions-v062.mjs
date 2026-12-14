/** Focused, additive v0.62 capture. Browser ownership stays with the umbrella CI runner.
 * All new states descend from checked earned inputs by public commands and native
 * quarter steps. This is not a fresh campaign, resource assistance, or a UI pass claim. */
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile,access,realpath} from 'node:fs/promises';
import {join,dirname,relative,resolve,sep,posix} from 'node:path';
import {restoreGame,getView,act,advanceRealtime,realtimeStepSeconds} from '../../src/engine.js';
import {sha256,json,owners,loadInputs} from '../verify-gameplay-v061.mjs';
import {load,ready,save,openDetails} from './rewrite-usability-v061.mjs';

const snapshot=s=>json(s);
const digest=s=>sha256(JSON.stringify(s));
const inspect=s=>{
 const v=getView(restoreGame(snapshot(s))),site=s.sites.find(t=>t.id===s.selectedSite),m=v.microbialOrigin;
 return {elapsed:s.elapsed,paused:s.paused,speed:s.speed,selectedSite:s.selectedSite,siteName:site?.name,
  localReserve:site?.biomass,health:site?.health,installed:site?.organs,projects:s.projects,
  projectRates:v.projectRates,bodyPower:v.siteRates?.[s.selectedSite]&&Object.fromEntries(['gather','supply','demand','used','maintenance','maintenanceFactor','biomassRate','limitation'].map(k=>[k,v.siteRates[s.selectedSite][k]])),
  coordination:s.coordination,discoveries:s.discoveries,localBody:v.localHabitat?.body,
  localFlow:v.localHabitat?.flow,localJob:v.localHabitat?.job,
  molts:s.livingBodyNetwork?.jobs,micro:m&&{stage:m.stage,allocation:m.allocation,bodyMassKg:m.bodyMassKg,rates:m.rates,job:m.job,remodel:m.physiology?.job,shares:m.physiology?.shares,plan:m.physiology?.plan},
  event:s.event?.id||null,pendingStory:s.lifeStory?.pending||null};
};

async function earnedOpening(id){
 const path='tests/fixtures/cellular-opening/reactive-catalog.json',bytes=await readFile(path),catalog=JSON.parse(bytes);
 const row=catalog.checkpoints.find(r=>r.id===`earned-v4-${id}-20261022`);assert(row?.kind==='earned');
 const raw=await readFile(row.path),proof=await readFile(row.provenancePath);
 assert.equal(sha256(raw),row.sha256);assert.equal(sha256(proof),row.provenanceSha256);assert.deepEqual(JSON.parse(proof).assistance,[]);
 return {state:restoreGame(JSON.parse(raw)),origin:{kind:'earned',catalogPath:path,catalogSha256:sha256(bytes),...row}};
}
function nativeSession(input,{budgetSeconds=180,wallSeconds=75}={}){
 const state=restoreGame(snapshot(input.state)),start=state.elapsed,wall=performance.now(),commands=[];
 function command(action,payload={}){const before=digest(state),result=act(state,action,payload);assert(result.ok,`${action}: ${result.reason||result.message}`);commands.push({at:state.elapsed,action,payload,result,beforeSha256:before,afterSha256:digest(state)});return result;}
 function step(){assert(state.elapsed-start<budgetSeconds,'Bounded preparation native budget reached');assert(performance.now()-wall<wallSeconds*1000,'Bounded preparation wall budget reached');assert(!state.event&&!state.lifeStory?.pending&&!state.ending,'Preparation stopped at a native decision; do not invent its choice');if(state.paused)command('pause');const at=state.elapsed;advanceRealtime(state,realtimeStepSeconds(state));assert.equal(state.elapsed,at+.25,'Preparation uses each actual native quarter-step');}
 function pause(){if(!state.paused)command('pause');}
 return {state,start,commands,command,step,pause,summary:()=>({nativeSeconds:state.elapsed-start,quarterSteps:(state.elapsed-start)*4,wallSeconds:(performance.now()-wall)/1000,commands,assistance:[],stateSha256:digest(state)})};
}

/** Native-only preflight is safe outside CI. Never launches a browser. */
export async function prepareBodyInteractionInputs({out}){
 await mkdir(out,{recursive:true});try{await access(join(out,'body-inputs.json'));throw Error('Never overwrite prepared Body inputs');}catch(e){if(e.code!=='ENOENT')throw e;}
 const prepared=await loadInputs(),sector=prepared.fixtures['sector-post'];
 assert.equal(sector.provenance.kind,'earned-source-current-native-continuation');
 const bases={sector:{state:restoreGame(sector.state),origin:{id:sector.id,path:sector.path,sha256:sector.sha256,provenance:sector.provenance,inputManifestSha256:prepared.identity.manifestSha256}},
  tissue:await earnedOpening('early-tissue'),remodel:await earnedOpening('specialist-mid-remodel'),colony:await earnedOpening('early-colony')};
 const inputs={},blockers=[];
 const put=async(id,input,session=null)=>{const s=session?.state||input.state;if(!s.paused){if(session)session.pause();else assert(act(s,'pause').ok);}const bytes=JSON.stringify(s),file=`body-input-${id}.json`;await writeFile(join(out,file),bytes);inputs[id]={id,path:join(out,file),artifactPath:file,sha256:sha256(bytes),state:snapshot(s),origin:input.origin,preparation:session?.summary()||{nativeSeconds:0,quarterSteps:0,assistance:[],normalization:'Current supported restore and public pause only; no changes to resource, knowledge, anatomy, population or clocks.'},observed:inspect(s)};return inputs[id];};
 for(const id of ['sector','remodel','colony'])await put(id,bases[id]);
 // Stop immediately before an earned screen unlock. The browser must actually
 // cross the boundary; importing a state with the screens already open is not proof.
 for(const [id,base,prepare]of [
  ['pre-emergence',bases.tissue,h=>{while(getView(h.state).microbialOrigin.options.find(o=>o.id==='emerge')?.reason)h.step();h.command('life-microbe-start',{id:'emerge'});while(getView(h.state).microbialOrigin.job?.remaining>2)h.step();assert.equal(h.state.microbialOrigin.stage,'tissue');}],
  ['pre-research',bases.sector,h=>{h.command('research',{id:'deep_cognition',routeId:'innovate-network'});const find=()=>h.state.projects.find(p=>p.kind==='research'&&p.target==='deep_cognition');assert(find());while(find()&&find().duration-find().progress>2)h.step();assert(find(),'Research must remain incomplete until the browser continuation');}],
 ]){
  const h=nativeSession(base);
  try{prepare(h);await put(id,base,h);}catch(error){h.pause();const stopped=await put(`${id}-blocked`,base,h);blockers.push({id,action:'prepare bounded earned continuation',reason:String(error.stack||error),terminal:stopped.artifactPath,terminalSha256:stopped.sha256,observed:inspect(h.state)});}
 }
 const manifest={kind:'v062-body-interaction-inputs',assistance:[],inputs:Object.values(inputs).map(({state,...i})=>i),blockers};await writeFile(join(out,'body-inputs.json'),JSON.stringify(manifest,null,2)+'\n');
 return {inputs,blockers,manifest};
}

export const BODY_INTERACTION_CHECKS=Object.freeze({
 'actual-screen-unlock':'pre-emergence','opened-first-use-tooltip':'remodel','all-feeding-priority-tradeoffs':'remodel','paid-remodel-completion':'remodel',
 'running-settings-resumes-same-context':'colony','installed-and-damaged-local-anatomy':'sector','draft-close-reopen-body-isolation':'sector','opened-work-priority-change':'sector',
 'paid-adult-remodel-interruption':'adult-molt','research-completion-prompt':'pre-research',
});
export function pendingBodyInteractionChecks(prior,rerunChecks=[]){for(const name of rerunChecks)assert(Object.hasOwn(BODY_INTERACTION_CHECKS,name),`Unknown affected Body check: ${name}`);return Object.keys(BODY_INTERACTION_CHECKS).filter(name=>rerunChecks.includes(name)||!prior?.checks?.find(c=>c.name===name&&c.passed===true));}
export function tissueRemodelCompleted(state,expected){
 const p=state.microbialOrigin?.physiology,j=p?.jobs?.find(j=>j.startedAt===expected.startedAt&&j.to===expected.to&&j.cost===expected.cost);
 return !!j&&j.status==='completed'&&j.progress===j.duration&&p.plan===j.to&&JSON.stringify(p.shares)===JSON.stringify(j.shares);
}
/** Read-only retained attempt validation. The lead archives the files in place;
 * this helper never changes the original report, saves, screenshots or hashes. */
export async function loadBodyInteractionResume({resumeFrom,out,build,retainedArtifactPrefix,evidenceRoot,retainedBuild,sourceBridge,rerunChecks=[]}){
 const reportPath=await realpath(resumeFrom),root=dirname(reportPath),allowed=await realpath(evidenceRoot||root);
 const bounded=path=>{assert(path.startsWith(allowed+sep),'Retained artifact must remain inside the explicit sealed evidence root');return path;};
 bounded(reportPath);const retainedPath=async name=>bounded(await realpath(resolve(root,name)));
 const bytes=await readFile(reportPath),prior=JSON.parse(bytes);
 assert.equal(prior.kind,'v062-body-interaction-gaps');
 const runtimeKeys=['release','sourceSha256','assetSha256','assetPath','manifestSha256'];
 for(const key of runtimeKeys)assert.equal(prior.build[key],(retainedBuild||build)[key],`Resume requires the exact original runtime: ${key}`);
 if(runtimeKeys.some(key=>prior.build[key]!==build[key])){
  assert(retainedBuild&&sourceBridge,'A changed runtime requires an explicit retained build and verified source bridge');
  assert.equal(sourceBridge.fromSourceSha256,prior.build.sourceSha256);assert.equal(sourceBridge.toSourceSha256,build.sourceSha256);
  assert(/^[a-f0-9]{64}$/.test(sourceBridge.sha256||''),'Source bridge must name the verified boundary SHA256');
  assert(rerunChecks.length,'A changed runtime must explicitly name the affected checks to rerun');
 }
 const retryChecks=pendingBodyInteractionChecks(prior,rerunChecks);
 const prefix=retainedArtifactPrefix??relative(resolve(out),root).replaceAll('\\','/')+'/';assert(prefix&&prefix.endsWith('/'),'Retained artifact prefix must name a directory');
 const prefixPath=p=>posix.normalize(prefix+p);
 const artifactPaths=new Set(prior.artifacts.map(a=>a.path));
 for(const a of prior.artifacts){const path=await retainedPath(a.path);assert.equal(sha256(await readFile(path)),a.sha256,`Retained bytes changed: ${a.path}`);}
 const rebase=value=>typeof value==='string'&&artifactPaths.has(value)?prefixPath(value):Array.isArray(value)?value.map(rebase):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,rebase(v)])):value;
 const inputs={};for(const row of prior.inputs){const path=await retainedPath(row.artifactPath),bytes=await readFile(path);assert.equal(sha256(bytes),row.sha256);const state=JSON.parse(bytes);assert.deepEqual(snapshot(restoreGame(state)),state);inputs[row.id]={...row,path,state};}
 return {prior,inputs,blockers:prior.preparationBlockers||[],rebase,prefix,
  identity:{path:prefixPath('body-result.json'),sha256:sha256(bytes),build:prior.build,sourceBridge:sourceBridge||null,successfulChecks:prior.checks.filter(c=>c.passed&&!retryChecks.includes(c.name)).map(c=>c.name),previouslySuccessfulChecks:prior.checks.filter(c=>c.passed).map(c=>c.name),affectedRerunChecks:rerunChecks,retryChecks},
  artifacts:[{path:prefixPath('body-result.json'),sha256:sha256(bytes)},...prior.artifacts.map(a=>({...a,path:prefixPath(a.path)}))]};
}

/** The outer public disclosure is lazy. A current world report can predate its
 * toggle render, so await the real form before finding its own nearest details. */
export async function openPaidAdultMoltForm(page,siteId){
 const outer=page.locator('[data-key="body-arrangements-details"]');
 await openDetails(outer);
 const form=outer.locator(`[data-living-molt="${siteId}"]`);
 await form.waitFor({state:'attached'});
 const disclosure=form.locator('xpath=ancestor::details[1]'),summary=disclosure.locator(':scope > summary');
 assert.equal((await summary.innerText()).trim(),'Preview paid growth and interruption');
 if(!await disclosure.evaluate(e=>e.open))await summary.click();
 await form.locator('[name="sourceOrgan"]').waitFor({state:'visible'});
 return form;
}

export async function runBodyInteractionGaps({browser,url,out,build,resumeFrom=null,retainedArtifactPrefix,evidenceRoot,retainedBuild,sourceBridge,rerunChecks=[]}){
 assert.equal(process.env.GITHUB_ACTIONS,'true','Browser evidence runs only in the assigned supported cloud CI route');
 await mkdir(out,{recursive:true});const path=join(out,'body-result.json');try{await access(path);throw Error('Never overwrite a focused Body capture');}catch(e){if(e.code!=='ENOENT')throw e;}
 const r={kind:'v062-body-interaction-gaps',build,passed:false,scope:'Affected-only earned opening, Body, draft and Settings transitions. Semantic checklist grading requires independent visible-evidence review.',checks:[],screens:[],artifacts:[],errors:[],nativeActions:[],inputs:[]};
 const persist=()=>writeFile(path,JSON.stringify(r,null,2)+'\n');
 const artifact=async(name,value)=>{const bytes=typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value,null,2)+'\n';await writeFile(join(out,name),bytes);r.artifacts.push({path:name,sha256:sha256(bytes)});return name;};
 await persist();const retained=resumeFrom?await loadBodyInteractionResume({resumeFrom,out,build,retainedArtifactPrefix,evidenceRoot,retainedBuild,sourceBridge,rerunChecks}):null;
 const prep=retained||await prepareBodyInteractionInputs({out});
 const pending=new Set(pendingBodyInteractionChecks(retained?.prior,rerunChecks));
 if(retained){r.retained=retained.identity;r.inputs=retained.rebase(retained.prior.inputs);r.artifacts=retained.artifacts;r.screens=retained.rebase(retained.prior.screens).map(s=>({...s,carriedFrom:retained.identity.path}));r.nativeActions=retained.rebase(retained.prior.nativeActions).map(a=>({...a,carriedFrom:retained.identity.path}));}
 else{r.inputs=prep.manifest.inputs;for(const row of r.inputs)r.artifacts.push({path:row.artifactPath,sha256:row.sha256});r.artifacts.push({path:'body-inputs.json',sha256:sha256(await readFile(join(out,'body-inputs.json')))});}
 r.preparationBlockers=prep.blockers;await persist();
 let page,context,scenario;r.terminalStates=retained?retained.rebase(retained.prior.terminalStates||[]).map(t=>({...t,carriedFrom:retained.identity.path})):[];
 const capture=async(label)=>{
  await page.evaluate(()=>document.fonts.ready);
  const data=await page.evaluate(()=>{
   const rect=e=>{const b=e.getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right,width:b.width,height:b.height};};
   const shown=e=>!!e.getClientRects().length&&!e.hidden&&getComputedStyle(e).visibility!=='hidden';
   const active=document.activeElement;
   return {scrollY,viewport:{width:innerWidth,height:innerHeight},horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1,documentHeight:document.documentElement.scrollHeight,text:document.body.innerText,
    focus:{tag:active?.tagName,id:active?.id,text:active?.innerText?.slice(0,300)},
    headings:[...document.querySelectorAll('h1,h2,h3,h4')].filter(shown).map(e=>({text:e.innerText,rect:rect(e)})),
    controls:[...document.querySelectorAll('button,input,select,summary')].filter(shown).map(e=>({tag:e.tagName,type:e.type,text:e.innerText||e.getAttribute('aria-label')||'',value:e.value,disabled:e.disabled,dataset:{...e.dataset},rect:rect(e)})),
    tooltips:[...document.querySelectorAll('[role="tooltip"]')].filter(shown).map(e=>({id:e.id,text:e.innerText,rect:rect(e)})),
    bodySummary:document.querySelector('#body-status')?.innerText||document.querySelector('.micro-resources')?.innerText||'',
    navigation:[...document.querySelectorAll('.navigation [data-tab]')].map(e=>({tab:e.dataset.tab,text:e.innerText,current:e.getAttribute('aria-current')})),
    disclosures:[...document.querySelectorAll('details')].filter(shown).map(e=>({key:e.dataset.key,open:e.open,summary:e.querySelector(':scope > summary')?.innerText,rect:rect(e)}))};
  });
  const name=`body-${scenario}--${label}`,png=name+'.png',dataPath=await artifact(name+'.json',data);
  await page.screenshot({path:join(out,png)});r.artifacts.push({path:png,sha256:sha256(await readFile(join(out,png)))});r.screens.push({id:name,label,scenario,png,data:dataPath,scrollY:data.scrollY,focus:data.focus,horizontalOverflow:data.horizontalOverflow});await persist();return data;
 };
 const stateArtifact=async(label,s)=>artifact(`body-${scenario}--${label}.save.json`,s);
 const check=async(name,rows,fn)=>{if(!pending.has(name)){r.checks.push({...retained.rebase(retained.prior.checks.find(c=>c.name===name)),evidenceOrigin:'retained-success',carriedFrom:retained.identity.path});await persist();return;}try{r.checks.push({name,rows,scenario,evidenceOrigin:retained?(rerunChecks.includes(name)?'affected-source-rerun':'failed-only-resume'):'original-capture',passed:true,evidence:await fn()});}catch(error){r.checks.push({name,rows,scenario,evidenceOrigin:retained?(rerunChecks.includes(name)?'affected-source-rerun':'failed-only-resume'):'original-capture',passed:false,error:String(error.stack||error)});try{await capture(name+'-failure');await stopRunning();}catch{}}await persist();};
 const nav=async tab=>{await page.locator(`.navigation [data-tab="${tab}"]`).click();await ready(page);await page.locator(`.navigation [data-tab="${tab}"][aria-current="page"]`).waitFor({state:'visible'});};
 const command=async(label,action,payload,click)=>{const before=await save(page),expected=restoreGame(snapshot(before)),result=act(expected,action,payload);assert(result.ok,`${action}: ${result.reason||result.message}`);await click();await ready(page);const after=await save(page);assert.deepEqual(owners(after),owners(snapshot(expected)),`Actual UI ${action} agrees with the native command`);const row={scenario,label,action,payload,at:before.elapsed,beforePath:await stateArtifact(label+'-before',before),beforeSha256:digest(before),afterPath:await stateArtifact(label+'-after',after),afterSha256:digest(after),before:inspect(before),after:inspect(after)};r.nativeActions.push(row);await persist();return row;};
 const finishScenario=async()=>{if(!page)return;try{const terminal=await save(page);r.terminalStates.push({scenario,path:await stateArtifact('scenario-terminal',terminal),sha256:digest(terminal),observed:inspect(terminal)});}finally{await context?.close();page=null;context=null;}};
 const start=async(id,scenarioId=id)=>{await finishScenario();scenario=scenarioId;if(![...pending].some(name=>BODY_INTERACTION_CHECKS[name]===scenarioId))return;context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>r.errors.push({scenario:scenarioId,error:e.message}));assert(prep.inputs[id],`Input ${id} unavailable; see preparation blocker`);await load(page,url,prep.inputs[id].path);assert.equal(await page.locator('meta[name="game-release"]').getAttribute('content'),build.release);const initial=await save(page);assert.deepEqual(owners(initial),owners(prep.inputs[id].state),'Import retains exact earned authority');await stateArtifact('browser-loaded',initial);};
 const stopRunning=async()=>{const current=await save(page);if(!current.paused){await page.locator('.time-controls [data-action="pause"]').click();await ready(page);}return save(page);};
 // The sampler observes actual normal simulation at 10x. It never changes the
 // clock or replaces state. Snapshotting uses the same native Save now control.
 const runTo=async(label,predicate,{wallMs=20000,observe}={})=>{
  const before=await save(page);assert(before.paused);await page.locator('.time-controls [data-action="speed"][data-value="10"]').click();await ready(page);await page.locator('.time-controls [data-action="pause"]').click();
  const started=performance.now();let terminal;
  while(performance.now()-started<wallMs){terminal=await save(page);if(predicate(terminal))break;if(terminal.event||terminal.lifeStory?.pending||terminal.ending||terminal.paused)throw Error(`Native decision interrupted ${label}: ${terminal.event?.id||terminal.lifeStory?.pending?.id||'paused'}`);await page.waitForTimeout(80);}
  assert(predicate(terminal),`${label} not reached within bounded real browser window`);
  const nativeBoundary={elapsed:terminal.elapsed,sha256:digest(terminal)};if(observe)await observe();const landing=await capture(label+'-actual-transition');const lessonVisible=await page.locator('[data-ui="tutorial-continue"]').isVisible();terminal=await stopRunning();if(!lessonVisible)await ready(page);
  r.nativeActions.push({scenario,label,kind:'actual-browser-native-advancement',nativeBoundary,visibleTransitionObserved:!!observe,lessonVisible,beforePath:await stateArtifact(label+'-before',before),afterPath:await stateArtifact(label+'-after',terminal),beforeSha256:digest(before),afterSha256:digest(terminal),nativeSeconds:terminal.elapsed-before.elapsed,wallSeconds:(performance.now()-started)/1000,assistance:[],before:inspect(before),after:inspect(terminal)});await persist();return {before:inspect(before),after:inspect(terminal),landing};
 };
 try{
  if(prep.inputs['pre-emergence']){
   await start('pre-emergence');await check('actual-screen-unlock',['1.8'],async()=>{const before=await capture('locked-before-emergence');const transition=await runTo('emergence',s=>s.microbialOrigin.stage==='emerged',{observe:()=>page.locator('[data-ui="tutorial-continue"]').waitFor({state:'visible',timeout:10000})});const dismissals=[];for(let i=0;i<8;i++){const button=page.locator('[data-ui="tutorial-continue"]');if(!await button.isVisible())break;await button.click();dismissals.push(await capture('unlock-lesson-'+i+'-actual-return'));await stopRunning();}assert(!await page.locator('[data-ui="tutorial-continue"]').isVisible(),'Unexpected additional opening lesson');await ready(page);const after=await capture('screen-unlock-introduction');const notice=page.locator('.screen-unlock');return {beforeTabs:before.navigation,afterTabs:after.navigation,transition,dismissals,noticeCount:await notice.count(),introduction:await notice.count()?await notice.innerText():'No screen introduction is present after this actual unlock'};});
  }
  await start('remodel');
  await check('opened-first-use-tooltip',['12.3'],async()=>{const button=page.locator('[data-micro-help="tissue"]').first();await openDetails(button);await button.click();const data=await capture('opened-body-tooltip');assert(data.tooltips.length,'Actual tooltip must be open');return {tooltips:data.tooltips};});
  await check('all-feeding-priority-tradeoffs',['2.7','3.8'],async()=>{
   await openDetails(page.locator('[data-key="micro-feeding-controls"]'));const observations=[];
   for(const id of ['reserve','growth','sense','conceal','rest']){
    const before=await save(page);await capture(`priority-${id}-before`);
    if(before.microbialOrigin.economy.allocation!==id)await command('priority-'+id,'life-microbe-allocation',{id},()=>page.locator(`[data-key="micro-feeding-controls"] [data-action="life-microbe-allocation"][data-life-payload*='"id":"${id}"']`).click());
    const help=page.locator('[data-micro-help="priority"]');if(await help.getAttribute('aria-expanded')!=='true')await help.click();
    const data=await capture(`priority-${id}-after`),state=await save(page);observations.push({id,visibleTooltip:data.tooltips,visibleSummary:data.bodySummary,actual:inspect(state).micro});
   }
   return {observations,unchangedJobCapital:observations.map(o=>o.actual.remodel?.cost),note:'All priorities compared on the same paused earned mid-remodel state; no simulated time passes during changes.'};
  });
  await check('paid-remodel-completion',['3.6','3.8'],async()=>{
   if((await save(page)).microbialOrigin.economy.allocation!=='reserve'){await openDetails(page.locator('[data-key="micro-feeding-controls"]'));await command('resume-full-remodel-support','life-microbe-allocation',{id:'reserve'},()=>page.locator('[data-key="micro-feeding-controls"] [data-action="life-microbe-allocation"][data-life-payload*=\'"id":"reserve"\']').click());}
   await openDetails(page.locator('[data-key="micro-tissue-account"]'));await capture('remodel-old-working-allocation');await openDetails(page.locator('[data-key="micro-specialize"]'));await capture('remodel-costs-old-working-shares');
   const nativeBefore=await save(page),expected=nativeBefore.microbialOrigin.physiology.jobs.find(j=>j.status==='building');assert(expected,'The paid refit must really be unfinished');const progress=await runTo('remodel-completed',s=>tissueRemodelCompleted(s,expected),{observe:()=>page.locator('.micro-role-flow').filter({hasText:`Digestion ${Math.round(expected.shares[0]*100)}%`}).waitFor({state:'visible',timeout:10000})});
   const actual=await capture('remodel-completed-same-body');await openDetails(page.locator('[data-key="micro-tissue-account"]'));await openDetails(page.locator('[data-key="micro-specialize"]'));const reviewed=await capture('remodel-completed-allocation-review');assert(await page.locator(`[data-key="micro-tissue-${expected.to}"].is-current`).isVisible());return {...progress,paidJobBefore:expected,paidJobAfter:(await save(page)).microbialOrigin.physiology.jobs.find(j=>j.startedAt===expected.startedAt&&j.to===expected.to),actualSummary:actual.bodySummary,reviewedAllocation:reviewed.text};
  });
  await start('colony');await check('running-settings-resumes-same-context',['12.6'],async()=>{
   await openDetails(page.locator('[data-key="micro-feeding-controls"]'));const initial=await save(page);
   await page.locator('.time-controls [data-action="speed"][data-value="1"]').click();await page.locator('.time-controls [data-action="pause"]').click();await page.waitForTimeout(500);
   const running=await save(page);assert(!running.paused&&running.elapsed>initial.elapsed);await capture('running-before-settings');
   const contextBefore=await page.evaluate(()=>({tab:document.querySelector('.navigation [aria-current="page"]')?.dataset.tab,open:[...document.querySelectorAll('details[open]')].map(e=>e.dataset.key).filter(Boolean)}));
   await page.getByRole('button',{name:'Settings and saves',exact:true}).click();const paused=await save(page);assert(paused.paused);await capture('settings-paused');await page.waitForTimeout(750);const still=await save(page);assert.equal(still.elapsed,paused.elapsed);assert.deepEqual(owners(still),owners(paused));
   await page.getByRole('button',{name:'Close settings',exact:true}).click();await ready(page);await capture('settings-closed-actual-return');const restored=await save(page);assert(!restored.paused);await page.waitForTimeout(500);const resumed=await save(page);assert(resumed.elapsed>restored.elapsed);
   const contextAfter=await page.evaluate(()=>({tab:document.querySelector('.navigation [aria-current="page"]')?.dataset.tab,open:[...document.querySelectorAll('details[open]')].map(e=>e.dataset.key).filter(Boolean)}));assert.deepEqual(contextAfter,contextBefore);assert.equal(resumed.selectedSite,running.selectedSite);await stopRunning();
   const stateEvidence={};for(const [label,value]of Object.entries({initial,running,paused,still,restored,resumed}))stateEvidence[label]={path:await stateArtifact('settings-'+label,value),sha256:digest(value)};
   return {stateEvidence,running:{elapsed:running.elapsed,paused:running.paused},modal:{elapsed:paused.elapsed,paused:paused.paused},modalAfter750ms:{elapsed:still.elapsed,paused:still.paused},closed:{elapsed:restored.elapsed,paused:restored.paused},resumed:{elapsed:resumed.elapsed,paused:resumed.paused},contextBefore,contextAfter};
  });
  await start('sector');
  await check('installed-and-damaged-local-anatomy',['3.2','3.3'],async()=>{
   await page.locator('[data-body-tool="ground"]').click();await ready(page);await capture('feeding-ground-default');const installed=page.locator('[data-key="local-ground-account"]');if(!await installed.evaluate(e=>e.open))await installed.locator(':scope > summary').click();await ready(page);await capture('installed-anatomy-disclosure');
   const inspected=[];for(const id of ['digestion','transport','feeding']){const button=page.locator(`button[data-local-organ="${id}"]`).first();if(!await button.count())continue;if(!await installed.evaluate(e=>e.open))await installed.locator(':scope > summary').click();await button.waitFor({state:'visible'});await button.click();await ready(page);if(sourceBridge&&rerunChecks.includes('installed-and-damaged-local-anatomy'))await page.waitForFunction(()=>document.activeElement?.id==='local-organ-context');const data=await capture('installed-'+id);inspected.push({id,context:await page.locator('#local-organ-context').innerText(),actual:inspect(await save(page)).localFlow,visibleSummary:data.bodySummary});}
   const s=await save(page),h=getView(restoreGame(s)).localHabitat,damaged=h.nodes.filter(n=>n.known!==false&&n.connected&&n.health<.995).sort((a,b)=>a.health-b.health)[0];
   let damagedEvidence=null;if(damaged){
    const picker=page.locator('#body-feeding-source');await picker.scrollIntoViewIfNeeded();await capture('damaged-route-source-control-before-selection');await picker.selectOption(damaged.id);await ready(page);await capture('earned-damaged-route-actual-selection');
    const card=page.locator(`#local-source-${damaged.id}`);await card.waitFor({state:'visible'});const condition=card.locator(`[data-key="local-maintenance-${damaged.id}"]`);if(!await condition.evaluate(e=>e.open))await condition.locator(':scope > summary').click();await capture('earned-damaged-route-conditions-actual-open');await condition.scrollIntoViewIfNeeded();await capture('earned-damaged-route-conditions-readable');
    damagedEvidence={id:damaged.id,health:damaged.health,displayedHealth:Math.round(damaged.health*100),kind:'Earned connected local feeding route damage; not a fabricated damaged organ',visible:await card.innerText(),selection:await picker.inputValue()};assert.equal(damagedEvidence.selection,damaged.id);assert(damagedEvidence.visible.includes('Connection health'));
   }
   return {inspected,damaged:damagedEvidence,scopeLimit:'A damaged route is not interchangeable with a damaged installed organ. Independent review must retain any unsampled distinction.'};
  });
  await check('draft-close-reopen-body-isolation',['12.4'],async()=>{
   const before=await save(page),ids=await page.locator('#build-site option').evaluateAll(es=>es.map(e=>e.value));assert(ids.includes('city'),'Earned second body required');
   async function field(id){await page.locator('#build-site').selectOption(id);await ready(page);await openDetails(page.locator('[data-key="body-arrangements-details"]'));await ready(page);const details=page.locator(`[data-key="body-instinct-${id}"]`);await openDetails(details);const control=details.locator('[data-instinct-field="budget"]');await control.waitFor({state:'visible'});return {details,control};}
   let a=await field('hollow');await a.control.fill('1234');await a.control.dispatchEvent('input');await capture('draft-hollow-1234');await a.details.locator(':scope > summary').click();await capture('draft-hollow-closed');await a.details.locator(':scope > summary').click();assert.equal(await a.control.inputValue(),'1234');await capture('draft-hollow-reopened');
   let b=await field('city');const secondInitial=await b.control.inputValue();assert.notEqual(secondInitial,'1234');await b.control.fill('4321');await b.control.dispatchEvent('input');await capture('draft-city-4321');
   a=await field('hollow');assert.equal(await a.control.inputValue(),'1234');await capture('draft-hollow-return');b=await field('city');assert.equal(await b.control.inputValue(),'4321');await capture('draft-city-return');
   const after=await save(page);assert.deepEqual(owners(after),owners(before),'Closing, switching, and draft edits issue no paid order or owner mutation');await stateArtifact('draft-isolation-input',before);await stateArtifact('draft-isolation-terminal',after);
   return {firstBody:'hollow',firstValue:'1234',secondBody:'city',secondInitial,secondValue:'4321',closeReopenPreserved:true,nativeAuthorityUnchanged:true,beforeSha256:digest(before),afterSha256:digest(after)};
  });
  await check('opened-work-priority-change',['2.7','3.7'],async()=>{
   await page.locator('#build-site').selectOption('hollow');await ready(page);await openDetails(page.locator('[data-key="body-supply-details"]'));await ready(page);await openDetails(page.locator('[data-key="coordination"]'));await capture('work-priority-before');
   const target=page.locator('[data-action="coordination-move"][data-pool="power"][data-id="gathering"][data-direction="up"]');await target.waitFor({state:'visible'});
   const changed=await command('gathering-priority-earlier','coordination-move',{pool:'power',id:'gathering',direction:'up'},()=>target.click());await capture('work-priority-after');
   await page.locator('.navigation [data-tab="body"]').click();await ready(page);const data=await capture('work-priority-body-summary');return {beforeOrder:changed.before.coordination.workOrder,afterOrder:changed.after.coordination.workOrder,beforeRates:changed.before.bodyPower,afterRates:changed.after.bodyPower,summary:data.bodySummary,note:'Existing paused earned work demand is preserved. Equal actual rates mean this sampled body has no affected competing demand, not proof of a benefit.'};
  });
  await start('sector','adult-molt');await check('paid-adult-remodel-interruption',['3.2','3.6','3.8'],async()=>{
   const form=await openPaidAdultMoltForm(page,'hollow');await form.locator('[name="sourceOrgan"]').selectOption('feeder');await form.locator('[name="targetOrgan"]').selectOption('senses');await capture('adult-remodel-cost-review');
   let dialogText='';page.once('dialog',async d=>{dialogText=d.message();await d.accept();});
   const mutation=await command('paid-feeder-to-senses','living-body-molt',{siteId:'hollow',fromOrganId:'feeder',organId:'senses',confirm:true},()=>form.locator('[data-action="living-body-review-molt"]').click());assert(dialogText);await artifact('body-adult-remodel-actual-dialog.json',{type:'confirm',text:dialogText,accepted:true,source:'Actual browser dialog event, not reconstructed copy'});await capture('adult-remodel-developing-and-interrupted');
   await page.locator('.navigation [data-tab="body"]').click();await ready(page);await capture('adult-remodel-active-body-summary');const completion=await runTo('adult-remodel-completed',s=>s.livingBodyNetwork.jobs.some(j=>j.id===mutation.after.molts.at(-1).id&&j.status==='completed'),{wallMs:30000,observe:()=>page.locator('.body-molt-result').filter({hasText:'completed'}).waitFor({state:'visible',timeout:10000})});
   await page.locator('.navigation [data-tab="body"]').click();await ready(page);const result=await capture('adult-remodel-completed-body-summary');return {dialogText,interrupted:mutation.after.molts,completion,summary:result.bodySummary};
  });
  if(prep.inputs['pre-research']){
   await start('pre-research');await check('research-completion-prompt',['7.7'],async()=>{
    await nav('discoveries');await capture('research-before-completion');const transition=await runTo('research-completed',s=>s.discoveries.includes('deep_cognition'),{observe:()=>page.locator('.pattern-completed [data-pattern-complete="deep_cognition"]').waitFor({state:'visible',timeout:10000})});
    const immediate=await capture('research-completion-prompt-before-navigation');
    const cue=page.locator('.pattern-completed [data-pattern-complete="deep_cognition"]');await cue.waitFor({state:'visible'});const cueText=await page.locator('.pattern-completed').innerText();await cue.click();await ready(page);await capture('research-completion-cue-actual-destination');const card=page.locator('[data-key="discovery-deep_cognition"]');const detail=await capture('completed-research-known-pattern');const use=card.locator('[data-tab]').first();let landing=null;if(await use.count()){const label=await use.innerText();await use.click();await ready(page);landing={label,capture:await capture('research-use-actual-destination')};}
    return {transition,cueText,immediateText:immediate.text,knownPattern:detail.text,landing,note:'The immediate actual transition is captured before following the actual completion cue into the known pattern. Later navigation cannot substitute for a missing completion prompt.'};
   });
  }
 }finally{try{await finishScenario();}catch(error){r.errors.push({scenario,error:String(error.stack||error)});}r.passed=r.errors.length===0&&r.checks.every(c=>c.passed)&&r.screens.every(s=>!s.horizontalOverflow)&&prep.blockers.length===0;await persist();}
 return r;
}
