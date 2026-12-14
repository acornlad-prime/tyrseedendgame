#!/usr/bin/env node
/** v0.36 CI-only UI acceptance. No state injection, grants, feed pulses, time
 * shortcuts or local browser launches. Earned saves enter via Import memory.
 * --preflight-only verifies provenance without starting a server/browser. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {restoreGame} from '../src/engine.js';
import {microbialOriginRates,microbialAdultEffects} from '../src/microbial-origin.js';
import {quotePhysiology} from '../src/cellular-physiology.js';
import {formatMass} from '../src/physical-scale.js';
import {verifyReactiveCheckpointCompatibility,verifyReactiveBrowserContinuation} from './helpers/reactive-checkpoint-compatibility.mjs';

const preflightOnly=process.argv.includes('--preflight-only');
assert.ok(process.argv.slice(2).every(x=>x==='--preflight-only'),'Only --preflight-only is supported');
if(!preflightOnly&&!process.env.CI)throw Error('Reactive browser acceptance is restricted to approved CI. Use --preflight-only for non-browser provenance checks.');
if((process.env.BROWSER_RESUME_MODE||'none')!=='none')throw Error('New v0.36 browser evidence is required; do not reuse completed browser evidence.');
const continuation=process.env.REACTIVE_BROWSER_RESUME||'none';
assert.ok(['none','early-adult'].includes(continuation),'Unknown reactive browser continuation');
const require=createRequire(import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
const output=resolve(process.env.REACTIVE_BROWSER_OUTPUT||'browser-results/reactive');
const catalogPath=resolve('tests/fixtures/cellular-opening/reactive-catalog.json');
const port=Number(process.env.REACTIVE_BROWSER_PORT||4190),base=`http://127.0.0.1:${port}`;
const names=['early-colony','specialist-mid-remodel','early-emerged','early-first-feeder','early-first-contact'];
const report={startedAt:new Date().toISOString(),status:'running',checks:[],accessibility:[],errors:[],coverageGaps:['Fresh browser play ends after colony customization. Later segments import byte-identical earned checkpoints; this is not a full browser campaign or a pacing benchmark.']};
let browser,server,lastPage,timer;
const checkpoints=new Map();
const close=(a,b,label)=>assert.ok(Math.abs(a-b)<=Math.max(Math.abs(a),Math.abs(b),1e-30)*1e-8,`${label}: ${a} != ${b}`);
async function preflight(){
 const runtime=createHash('sha256');
 async function fingerprint(directory,prefix=''){
  for(const entry of(await readdir(directory,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
   const relative=prefix+entry.name,path=directory+'/'+entry.name;
   if(entry.isDirectory())await fingerprint(path,relative+'/');
   else{runtime.update(relative);runtime.update('\0');runtime.update(await readFile(path));runtime.update('\0');}
  }
 }
 await fingerprint('src');report.runtimeSha256=runtime.digest('hex');
 report.harnessSha256=sha(await readFile('scripts/reactive-browser-smoke.mjs'));
 report.gitCommit=process.env.GITHUB_SHA||null;
 const catalogBytes=await readFile(catalogPath),catalog=JSON.parse(catalogBytes);
 for(const name of names){
  const row=catalog.checkpoints.find(r=>r.id===`earned-v4-${name}-20261022`);assert.ok(row,`Missing ${name}`);
  assert.equal(row.kind,'earned');assert.deepEqual(row.assistance,[]);
  const bytes=await readFile(row.path),proofBytes=await readFile(row.provenancePath),proof=JSON.parse(proofBytes),state=JSON.parse(bytes);
  assert.equal(sha(bytes),row.sha256,`${name}: save hash`);assert.equal(sha(proofBytes),row.provenanceSha256,`${name}: provenance hash`);
  assert.equal(proof.kind,'earned');assert.deepEqual(proof.assistance,[]);assert.equal(proof.parent,null);assert.equal(proof.nativeStepSeconds,.25);
  const runnerBytes=await readFile(row.runnerPath || catalog.archivedRunnerPath || catalog.runner);
  if(!row.runnerPath&&catalog.archivedRunnerSha256)assert.equal(sha(runnerBytes),catalog.archivedRunnerSha256,'Archived runner hash');
  assert.equal(proof.runnerSha256,sha(runnerBytes),'Earned historical runner changed');
  const compatibility=await verifyReactiveCheckpointCompatibility({catalog,proof,row});
  assert.equal(compatibility.runtimeSha256,report.runtimeSha256,'Compatibility must describe the complete current runtime');
  const {currentSourceFiles,simulationDependencyClosure,...compatibilityEvidence}=compatibility;
  (report.checkpointCompatibility||(report.checkpointCompatibility=[])).push({name,...compatibilityEvidence});
  assert.equal(sha(JSON.stringify(proof.sourceFiles)),row.sourceFingerprint,'Source manifest fingerprint');
  if(process.env.REACTIVE_SOURCE_FINGERPRINT)assert.equal(row.sourceFingerprint,process.env.REACTIVE_SOURCE_FINGERPRINT,'Requested source pin');
  assert.equal(state.microbialOrigin.version,4);assert.deepEqual(restoreGame(structuredClone(state)),state,`${name}: full exact restore`);
  checkpoints.set(name,{row,state,path:resolve(row.path)});
 }
 report.provenance={catalogSha256:sha(catalogBytes),sourceFingerprint:checkpoints.get(names[0]).row.sourceFingerprint,checkpoints:names.map(name=>({name,sha256:checkpoints.get(name).row.sha256}))};
}
const visible=(p,s)=>p.locator(s).first().waitFor({state:'visible'});
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));
const choice=(p,action,id)=>p.locator(`[data-action="${action}"][data-life-payload='${JSON.stringify({id})}']`);
const form=p=>p.locator('form[data-microbe-specialization]');
const inputNames=['digestion','transport','protection','sensing'];
const capture=(p,label)=>p.screenshot({path:resolve(output,`${label}.png`),fullPage:true,timeout:10000});
async function pause(p){const b=p.locator('[data-action="pause"]');if(await b.getAttribute('aria-label')==='Pause')await b.click();await p.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.paused===true);}
async function resume(p){const b=p.locator('[data-action="pause"]');if(await b.getAttribute('aria-label')==='Resume')await b.click();await p.waitForFunction(()=>document.querySelector('[data-action="pause"]')?.getAttribute('aria-label')==='Pause');}
async function speed10(p){await p.locator('[data-action="speed"][data-value="10"]').click();}
async function details(p,key){const d=p.locator(`details[data-key="${key}"]`);await d.waitFor({state:'visible'});if(await d.getAttribute('open')===null)await d.locator(':scope > summary').click();}
async function settings(p){await p.getByRole('button',{name:'Settings and saves',exact:true}).click();await visible(p,'[data-ui="import"]');}
async function save(p){await pause(p);await settings(p);await p.locator('[role="dialog"] [data-ui="save"]').click();await p.getByRole('button',{name:'Close settings',exact:true}).click();return saved(p);}
async function nativeSeconds(p,seconds){
 const clock=()=>{const s=document.querySelector('.top-time span:last-child')?.textContent||'';const [m,n]=s.split(':').map(Number);return m*60+n;};
 const start=await p.evaluate(clock);assert.ok(Number.isFinite(start),'Readable native clock');
 await p.waitForFunction(({start,seconds})=>{const [m,s]=(document.querySelector('.top-time span:last-child')?.textContent||'').split(':').map(Number);return m*60+s>=start+seconds;},{start,seconds},{timeout:30000});
}
async function lessons(p){
 const titles=[];
 for(let i=0;i<5;i++){
  if(!await p.locator('[data-ui="tutorial-continue"]').isVisible())break;
  const title=await p.locator('[role="dialog"] h2').innerText();assert.ok(!titles.includes(title),'Repeated tutorial');titles.push(title);
  assert.equal((await saved(p)).paused,true,'Tutorial pauses native time');
  await p.locator('[data-ui="tutorial-continue"]').click();
 }
 return titles;
}
async function begin(p){await visible(p,'[data-ui="begin-life"]');await p.locator('[data-ui="begin-life"]').click();await visible(p,'[data-ui="tutorial-continue"]');assert.ok((await lessons(p)).includes('Find food before you grow'));await pause(p);}
async function newPage(width){
 const context=await browser.newContext({viewport:{width,height:width===390?844:1050},reducedMotion:'reduce'}),p=await context.newPage();lastPage=p;p.setDefaultTimeout(25000);
 p.on('pageerror',e=>report.errors.push({width,type:'runtime',message:e.message}));p.on('console',m=>{if(m.type()==='error')report.errors.push({width,type:'console',message:m.text()});});
 const started=performance.now();await p.goto(base,{waitUntil:'networkidle'});const navigated=performance.now();await begin(p);
 (report.coldStartup||(report.coldStartup=[])).push({width,navigationMs:navigated-started,firstControlsMs:performance.now()-started,worldReportStatus:await p.evaluate(()=>document.getElementById('world-report-status')?.textContent||null)});return p;
}
async function audit(p,label,width){
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`${label}/${width}: horizontal overflow`);
 if(!await p.evaluate(()=>!!window.axe))await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const violations=await p.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
 report.accessibility.push({label,width,violations});await capture(p,`${width}-${label}`);assert.deepEqual(violations,[],`${label}/${width}: accessibility violations`);assert.deepEqual(report.errors,[],`${label}/${width}: runtime errors`);
}
async function modalFocus(p){
 const d=p.locator('[role="dialog"]');await d.waitFor({state:'visible'});const controls=d.locator('button:not(:disabled),input,select');
 await controls.last().focus();await p.keyboard.press('Tab');assert.equal(await controls.first().evaluate(el=>el===document.activeElement),true,'Dialog forward focus wraps');
 await p.keyboard.press('Shift+Tab');assert.equal(await controls.last().evaluate(el=>el===document.activeElement),true,'Dialog reverse focus wraps');
}
async function fillShares(p,values){for(let i=0;i<4;i++)await form(p).locator(`[name="${inputNames[i]}"]`).fill(String(values[i]));}
async function sharesEqual(p,values){assert.deepEqual(await form(p).locator('input').evaluateAll(nodes=>nodes.map(n=>Number(n.value))),values,'Typed allocations survived native repaint');}
async function fresh(width){
 const p=await newPage(width);await audit(p,'fresh-frozen',width);await speed10(p);await resume(p);
 await p.locator('[data-key="micro-option-thaw"] [data-action="life-microbe-start"]').click();await visible(p,'.micro-stage-cell');
 // Intentionally establish a colony before sensing: distant populations must not leak.
 await p.locator('[data-key="micro-option-colony-station"] [data-action="life-microbe-start"]:enabled').click();await visible(p,'.micro-stage-colony');await pause(p);
 await visible(p,'[data-key="micro-situation"]');await visible(p,'[data-key="micro-network"]');await details(p,'micro-patches');
 assert.match(await p.locator('[data-key="micro-network"]').innerText(),/Population and activity are unknown/);
 assert.equal(await p.locator('.micro-network-link').count(),0,'No fictitious branches');
 for(const id of ['brine','surface'])assert.match(await p.locator(`[data-key="micro-patch-${id}"]`).innerText(),/unknown/);
 await audit(p,'unknown-colony',width);
 await p.locator('[data-action="life-microbe-sense"]').click();await resume(p);await p.locator('[data-action="life-microbe-sense"]').waitFor({state:'hidden'});await pause(p);
 assert.doesNotMatch(await p.locator('[data-key="micro-network"]').innerText(),/Population and activity are unknown/);
 assert.equal(await choice(p,'life-microbe-allocation','sense').count(),1,'Ongoing sensing priority appears after survey');
 await audit(p,'sensed-colony',width);
 // Recover reserve through a genuine free choice, never grants or repeated feeding.
 await choice(p,'life-microbe-allocation','rest').click();let rest=await save(p);const restRates=microbialOriginRates(rest);
 await choice(p,'life-microbe-allocation','reserve').click();const normal=await save(p),normalRates=microbialOriginRates(normal);
 assert.ok(restRates.upkeepKgPerSecond<normalRates.upkeepKgPerSecond,'Rest reduces actual upkeep');assert.ok(restRates.intakeKgPerSecond<normalRates.intakeKgPerSecond,'Rest costs feeding speed');
 await choice(p,'life-microbe-allocation','rest').click();await resume(p);await nativeSeconds(p,10);await pause(p);rest=await save(p);
 await details(p,'micro-specialize');const beforeInvalid=await saved(p);await fillShares(p,[25,25,25,20]);
 assert.match(await p.locator('[data-microbe-specialization-preview]').innerText(),/add up to 100/);await form(p).getByRole('button',{name:'Remodel with these shares',exact:true}).click();
 assert.deepEqual((await saved(p)).microbialOrigin.physiology,beforeInvalid.microbialOrigin.physiology,'Invalid shares cannot commit work');
 await fillShares(p,[25,25,25,25]);assert.match(await p.locator('[data-microbe-specialization-preview]').innerText(),/Remodeling costs/);
 await resume(p);await nativeSeconds(p,8);await sharesEqual(p,[25,25,25,25]);assert.match(await p.locator('[data-microbe-specialization-preview]').innerText(),/Remodeling costs/);await pause(p);
 await audit(p,'custom-preview-live-10x',width);
 const before=await save(p),site=before.sites.find(s=>s.id===before.microbialOrigin.siteId),q=quotePhysiology(before.microbialOrigin,'custom',site.biomass,[.25,.25,.25,.25]);assert.equal(q.ok,true,q.reason||q.message);
 await sharesEqual(p,[25,25,25,25]);assert.ok((await p.locator('[data-microbe-specialization-preview]').innerText()).includes(formatMass(q.costKg)),'Preview matches pure simulation quote');
 await form(p).getByRole('button',{name:'Remodel with these shares',exact:true}).click();await visible(p,'.micro-remodel-job');const paid=await save(p),job=paid.microbialOrigin.physiology.jobs.at(-1);
 assert.equal(job.to,'custom');assert.deepEqual(job.shares,[.25,.25,.25,.25]);close(job.cost,q.costKg,'Exact quoted replacement cost');close(site.biomass-paid.sites.find(s=>s.id===site.id).biomass,job.cost,'Real reserve pays refit');
 assert.ok((await p.locator('.micro-remodel-job').innerText()).includes(formatMass(job.cost)),'Paid cost stays visible');
 await resume(p);await nativeSeconds(p,6);await pause(p);const midway=await save(p);assert.ok(midway.microbialOrigin.physiology.jobs.at(-1).progress>0);assert.equal(midway.microbialOrigin.physiology.jobs.at(-1).status,'building');
 await audit(p,'custom-refit-midway',width);await p.reload({waitUntil:'networkidle'});await visible(p,'.micro-remodel-job');assert.deepEqual((await save(p)).microbialOrigin,midway.microbialOrigin,'Mid-refit save/reload is exact');
 await choice(p,'life-microbe-allocation','reserve').click();await resume(p);await p.locator('.micro-remodel-job').waitFor({state:'hidden',timeout:30000});await pause(p);
 const done=await save(p);assert.deepEqual(done.microbialOrigin.physiology.shares,[.25,.25,.25,.25]);assert.equal(done.microbialOrigin.physiology.jobs.at(-1).status,'completed');
 await audit(p,'custom-refit-completed',width);
 await details(p,'micro-geometries');await choice(p,'life-microbe-geometry','branch').click();await visible(p,'.micro-body-shape[data-shape="branch"]');
 assert.equal(await p.locator('.micro-network-link').count(),2,'Actual branch topology has two transport connections');assert.match(await p.locator('[data-key="micro-network"]').innerText(),/Waste transport/);await audit(p,'connected-branch-flows',width);
 report.checks.push({label:'fresh-custom-rest-sensing',width,nativeSeconds:done.elapsed,paidCostKg:job.cost,midwayProgress:midway.microbialOrigin.physiology.jobs.at(-1).progress,assistance:[]});await p.context().close();
}
async function importCheckpoint(p,name){
 const checkpoint=checkpoints.get(name);await settings(p);const chooser=p.waitForEvent('filechooser');await p.locator('[data-ui="import"]').click();await(await chooser).setFiles(checkpoint.path);
 await p.locator('[data-ui="import"]').waitFor({state:'hidden'});
 // Imports pause via the supported UI. Guidance/paused flags may change, never material or physiology.
 await lessons(p);assert.deepEqual((await saved(p)).microbialOrigin,checkpoint.state.microbialOrigin,`${name}: import changed origin ledger`);return checkpoint;
}
async function earnedRefit(width){
 const p=await newPage(width),{state,row}=await importCheckpoint(p,'specialist-mid-remodel');await visible(p,'.micro-remodel-job');await pause(p);await audit(p,'earned-mid-remodel',width);
 const before=await save(p);await p.reload({waitUntil:'networkidle'});await visible(p,'.micro-remodel-job');assert.deepEqual((await save(p)).microbialOrigin,before.microbialOrigin,'Earned mid-refit exact reload');
 assert.equal(state.microbialOrigin.physiology.jobs.at(-1).status,'building');await speed10(p);await resume(p);await p.locator('.micro-remodel-job').waitFor({state:'hidden',timeout:30000});await pause(p);
 const after=await save(p);assert.equal(after.microbialOrigin.physiology.plan,'digestive');assert.equal(after.microbialOrigin.physiology.jobs.at(-1).cost,state.microbialOrigin.physiology.jobs.at(-1).cost);await audit(p,'earned-remodel-completed',width);
 report.checks.push({label:'earned-remodel',width,sha256:row.sha256,assistance:[]});await p.context().close();
}
async function template(p,state){
 const t=p.locator('[data-key="micro-retained-template"]');await t.waitFor({state:'visible'});assert.equal(await t.evaluate(el=>!!el.closest('details')),false,'Lasting template cannot be buried in a disclosure');
 const text=await t.innerText();for(const label of ['food intake','energy maintenance','traces','defense','sensing'])assert.ok(text.includes(label),`Missing retained ${label}`);
 const e=microbialAdultEffects(state);assert.ok(e.intakeMultiplier>1);assert.ok(e.maintenanceMultiplier>1);assert.ok(e.sensoryMultiplier>1);assert.ok(e.defenseMultiplier>1);assert.ok(e.exposureMultiplier<1);
 return e;
}
async function earnedAdult(width,name){
 const p=await newPage(width),{state,row}=await importCheckpoint(p,name);await pause(p);const effects=await template(p,state);
 let earlyLayout;
 if(name==='early-emerged'){
  await visible(p,'.early-film-body .organ-list .organ-card:first-child');
  const body=await p.locator('.early-film-body').boundingBox(),anatomy=await p.locator('.early-film-body .anatomy-panel').boundingBox(),growth=await p.locator('.early-film-body .growth-panel').boundingBox(),firstOrgan=await p.locator('.early-film-body .organ-list .organ-card').first().boundingBox(),decisions=await p.locator('.early-film-decisions').boundingBox();
  assert.ok(body&&anatomy&&growth&&firstOrgan&&decisions,'Early organ layout boxes');
  assert.ok(firstOrgan.y<decisions.y,'First organ must precede secondary feeding decisions');
  if(width===1440){assert.ok(firstOrgan.y<=anatomy.y+250,'First organ near anatomy, not two screens down');assert.ok(firstOrgan.x>=anatomy.x+anatomy.width-2,'Desktop organs beside anatomy');assert.ok(decisions.width>=body.width*.9,'Desktop decisions use full content width');}
  else{assert.ok(firstOrgan.y<=anatomy.y+anatomy.height+250,'Mobile first organ follows anatomy directly');assert.ok(decisions.y>=growth.y+growth.height-2,'Mobile choices follow organ section');}
  earlyLayout={body,anatomy,growth,firstOrgan,decisions};
 }
 await audit(p,name,width);
 let feedingTradeoff;
 if(name==='early-emerged'){
  const controls=p.locator('.opening-feeding-controls');await controls.waitFor({state:'visible'});
  assert.equal(await controls.evaluate(el=>!!el.closest('details')),false,'Useful adult feeding choices cannot be buried in a disclosure');
  await visible(p,'.adult-film-choices [data-film-quote="access-rich"]');await visible(p,'.adult-film-choices [data-film-quote="access-sheltered"]');
  assert.match(await controls.innerText(),/Food for your first organs[\s\S]*film traces\/s/);
  assert.match(await p.locator('body').innerText(),/Choose faster saving or fewer traces in Feeding strategy/);
  const patch=state.microbialOrigin.cellular.patch;
  await choice(p,'life-microbe-access','sheltered').click();const sheltered=await save(p),quiet=microbialOriginRates(sheltered);
  await choice(p,'life-microbe-access','rich').click();const rich=await save(p),fast=microbialOriginRates(rich);
  assert.equal(rich.microbialOrigin.economy.access,'rich');assert.equal(rich.microbialOrigin.cellular.patch,patch,'Feeding effort must not teleport to another patch');
  assert.ok(fast.intakeKgPerSecond>quiet.intakeKgPerSecond,'Intensive feeding must improve actual intake');
  assert.ok(fast.exposurePerSecond>quiet.exposurePerSecond,'Intensive feeding must pay an actual exposure cost');
  feedingTradeoff={shelteredIntakeKgPerSecond:quiet.intakeKgPerSecond,intensiveIntakeKgPerSecond:fast.intakeKgPerSecond,shelteredExposurePerSecond:quiet.exposurePerSecond,intensiveExposurePerSecond:fast.exposurePerSecond,patch};
 }
 const before=await save(p);await p.reload({waitUntil:'networkidle'});await visible(p,'[data-key="micro-retained-template"]');assert.equal(await p.locator('[data-ui="tutorial-continue"]').count(),0,'Completed guidance must not repeat');const after=await save(p);assert.deepEqual(after.microbialOrigin,before.microbialOrigin);assert.deepEqual(microbialAdultEffects(after),effects);await audit(p,`${name}-reload`,width);
 report.checks.push({label:name,width,sha256:row.sha256,effects,feedingTradeoff,earlyLayout,assistance:[]});await p.context().close();
}
async function firstHuman(width){
 const p=await newPage(width),{state,row}=await importCheckpoint(p,'early-first-contact');await visible(p,'[data-action="choice"][data-id="observe"]');await modalFocus(p);await audit(p,'first-human-pending',width);
 assert.equal((await saved(p)).event.id,'encounter');await p.locator('[data-action="choice"][data-id="observe"]').click();await lessons(p);await pause(p);const after=await save(p);
 assert.equal(after.event,null);assert.deepEqual(after.microbialOrigin,state.microbialOrigin,'Human response must preserve tissue template');await template(p,after);await visible(p,'.detection-strip');await audit(p,'first-human-observed',width);
 report.checks.push({label:'first-human-public-observe',width,sha256:row.sha256,response:'observe',assistance:[]});await p.context().close();
}
async function run(){
 await preflight();
 if(continuation==='early-adult'){
  const priorBytes=await readFile('docs/qa/reactive-browser-passed-result.json');assert.equal(sha(priorBytes),'e792a20d7bbe71c1f389fe385284e63e7eb042de63513841e431925790e7543e','Immutable prior browser proof');
  const priorManifestBytes=await readFile('docs/qa/reactive-browser-build-manifest.json');assert.equal(sha(priorManifestBytes),'75c6cf8d970feb4a6f9181288f09f28d9441194fb5c217f293e53699576bee7e','Immutable prior bundled manifest');
  const prior=JSON.parse(priorBytes),priorManifest=JSON.parse(priorManifestBytes);
  assert.equal(prior.status,'passed');assert.deepEqual(prior.errors,[]);assert.equal(prior.gitCommit,'ef41c98cbdb4a28fdb0cb4be46e8abdecba0de45');
  const labels=['fresh-custom-rest-sensing','earned-remodel','early-emerged','early-first-feeder','first-human-public-observe'];
  assert.deepEqual(prior.checks.map(x=>[x.label,x.width]),[1440,390].flatMap(width=>labels.map(label=>[label,width])));
  assert.equal(prior.accessibility.length,30);for(const a of prior.accessibility)assert.deepEqual(a.violations,[]);
  const compatibility=await verifyReactiveBrowserContinuation({priorResult:prior,priorManifest});
  assert.equal(compatibility.currentRuntimeSha256,report.runtimeSha256,'Continuation compatibility covers current full source');
  assert.deepEqual(compatibility.rerunScenarios,['1440:early-emerged','390:early-emerged']);
  assert.deepEqual(compatibility.inheritedScenarios,[1440,390].flatMap(width=>['fresh-custom-rest-sensing','earned-remodel','early-first-feeder','first-human-public-observe'].map(label=>`${width}:${label}`)).sort());
  report.checks=prior.checks.filter(x=>x.label!=='early-emerged').map(x=>({...x,inherited:true,sourceRun:39864365129}));assert.equal(report.checks.length,8);
  report.accessibility=prior.accessibility.filter(x=>!['early-emerged','early-emerged-reload'].includes(x.label)).map(x=>({...x,inherited:true,sourceRun:39864365129}));assert.equal(report.accessibility.length,26);
  report.inheritedEvidence={sourceRun:39864365129,sourceHead:prior.gitCommit,resultSha256:sha(priorBytes),manifestSha256:sha(priorManifestBytes),segments:8,accessibilityAudits:26,compatibility};
 }

 const html=await readFile('dist/index.html','utf8'),asset=html.match(/\.\/(assets\/[a-f0-9]+)\/app\.js/);assert.ok(asset,'Built entrypoint must be content addressed');
 const manifestBytes=await readFile('dist/build-manifest.json'),manifest=JSON.parse(manifestBytes);
 assert.equal(manifest.schemaVersion,1);assert.equal(manifest.sourceSha256,report.runtimeSha256,'Bundled source fingerprint');
 assert.equal(manifest.release,JSON.parse(await readFile('package.json','utf8')).version);
 assert.deepEqual(manifest.bundler,{name:'esbuild',version:'0.28.2'});
 assert.deepEqual(manifest.entrypoints,['app.js','view-worker.js','simulation-worker.js']);
 assert.equal(asset[1],manifest.assetPath);assert.equal(manifest.assetPath,`assets/${manifest.assetSha256.slice(0,16)}`);
 for(const input of manifest.inputs){assert.ok(input.path.startsWith('src/')&&!input.path.includes('..'));const bytes=await readFile(input.path);assert.equal(sha(bytes),input.sha256,`Build input ${input.path}`);assert.equal(bytes.length,input.bytes);}
 for(const output of manifest.outputs){assert.ok(!output.path.startsWith('/')&&!output.path.includes('..'));const bytes=await readFile(`dist/${manifest.assetPath}/${output.path}`);assert.equal(sha(bytes),output.sha256,`Build output ${output.path}`);assert.equal(bytes.length,output.bytes);}
 const built=createHash('sha256');const outputPaths=[];
 async function fingerprintOutput(directory,prefix=''){
  for(const entry of(await readdir(directory,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
   const relative=prefix+entry.name,path=directory+'/'+entry.name;
   if(entry.isDirectory())await fingerprintOutput(path,relative+'/');
   else{outputPaths.push(relative);built.update(relative);built.update('\0');built.update(await readFile(path));built.update('\0');}
  }
 }
 await fingerprintOutput('dist/'+manifest.assetPath);assert.equal(built.digest('hex'),manifest.assetSha256,'Final deployed output fingerprint');
 assert.deepEqual(outputPaths.slice().sort(),manifest.outputs.map(x=>x.path).sort(),'No omitted/extra build outputs');
 await writeFile(resolve(output,'build-manifest.json'),manifestBytes);
 report.build={manifestSha256:sha(manifestBytes),sourceSha256:manifest.sourceSha256,assetSha256:manifest.assetSha256,assetPath:manifest.assetPath,bundler:manifest.bundler};
 if(preflightOnly){report.status='preflight-passed';return;}
 server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
 await new Promise((yes,no)=>{const t=setTimeout(()=>no(Error('Server startup exceeded ten seconds')),10000);server.stdout.on('data',b=>{if(String(b).includes('Local:')){clearTimeout(t);yes();}});server.once('error',no);server.once('exit',code=>no(Error(`Server exited ${code}`)));});
 const {chromium}=await import('playwright');browser=await chromium.launch({headless:true});
 for(const width of [1440,390])for(const [label,scenario]of (continuation==='early-adult'?[['early-emerged',()=>earnedAdult(width,'early-emerged')]]:[
  ['fresh-custom-rest-sensing',()=>fresh(width)],['earned-remodel',()=>earnedRefit(width)],
  ['early-emerged',()=>earnedAdult(width,'early-emerged')],['early-first-feeder',()=>earnedAdult(width,'early-first-feeder')],['first-human-public-observe',()=>firstHuman(width)]])){
  report.activeSegment={label,width};await scenario();delete report.activeSegment;
  await writeFile(resolve(output,'results.json'),JSON.stringify(report,null,2));
 }

 assert.deepEqual(report.errors,[]);report.status='passed';
}
await mkdir(output,{recursive:true});
try{await Promise.race([run(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Reactive browser acceptance exceeded 465-second inner wall budget')),465000);})]);}
catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;if(lastPage&&!lastPage.isClosed())await capture(lastPage,'failure').catch(()=>{});}
finally{clearTimeout(timer);await browser?.close().catch(()=>{});server?.kill('SIGTERM');report.finishedAt=new Date().toISOString();await writeFile(resolve(output,'results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
