#!/usr/bin/env node
/** CI-only focused acceptance. All browser actions use real controls and native
 * 10x time; no state injection, grants, feed pulses or synthetic clock jumps.
 * Later checks import byte-identical, current-source, native-earned checkpoints. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {restoreGame,getView} from '../src/engine.js';
import {microbialAdultEffects} from '../src/microbial-origin.js';

if(!process.env.CI) throw Error('Cellular browser acceptance is restricted to the approved CI environment.');
if((process.env.BROWSER_RESUME_MODE||'none')!=='none') throw Error('Changed cellular behavior requires new browser evidence; old completed evidence cannot be reused.');
const require=createRequire(import.meta.url), hash=b=>createHash('sha256').update(b).digest('hex');
const output=resolve('browser-results/cellular'), earned=resolve(process.env.CELLULAR_CHECKPOINT_DIR||'artifacts/cellular-opening/v3-surface-ci');
const port=Number(process.env.CELLULAR_BROWSER_PORT||4189), base=`http://127.0.0.1:${port}`;
const continuation=process.env.CELLULAR_BROWSER_RESUME||'none';
assert.ok(['none','desktop-adult'].includes(continuation),'Unknown cellular browser continuation');
const report={startedAt:new Date().toISOString(),status:'running',checks:[],accessibility:[],errors:[],coverageGaps:['Fresh browser play ends at cellular choices. Adult segments import unchanged earned saves; this is not a full browser campaign or ending/pacing claim.']};
let browser,server,lastPage,timer;
await mkdir(output,{recursive:true});
const visible=(page,selector)=>page.locator(selector).first().waitFor({state:'visible'});
const capture=(page,name)=>page.screenshot({path:resolve(output,`${name}.png`),fullPage:true,timeout:8000});
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));
const choice=(page,action,id)=>page.locator(`[data-action="${action}"][data-life-payload='${JSON.stringify({id})}']`);
async function pause(page){const b=page.locator('[data-action="pause"]');if(await b.getAttribute('aria-label')==='Pause')await b.click();}
async function resume(page){const b=page.locator('[data-action="pause"]');if(await b.getAttribute('aria-label')==='Resume')await b.click();}
async function details(page,key){const d=page.locator(`details[data-key="${key}"]`);await d.waitFor({state:'visible'});if(await d.getAttribute('open')===null)await d.locator(':scope > summary').click();}
async function settings(page){await page.getByRole('button',{name:'Settings and saves',exact:true}).click();await visible(page,'[data-ui="import"]');}
async function save(page){await pause(page);await settings(page);await page.locator('[role="dialog"] [data-ui="save"]').click();await page.getByRole('button',{name:'Close settings',exact:true}).click();return saved(page);}
async function lessons(page,expected){
 const seen=[];if(expected)await visible(page,'[data-ui="tutorial-continue"]');
 for(let i=0;i<5;i++){
  if(!await page.locator('[data-ui="tutorial-continue"]').isVisible())break;
  const title=await page.locator('[role="dialog"] h2').innerText();assert.ok(!seen.includes(title),`Repeated lesson: ${title}`);seen.push(title);
  const before=await saved(page);assert.equal(before.paused,true,'Lesson must pause native time');
  await page.evaluate(()=>new Promise(resolve=>{let frames=0;function frame(){if(++frames===12)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);}));
  assert.equal((await saved(page)).elapsed,before.elapsed,'Native clock advanced under a lesson');
  await page.locator('[data-ui="tutorial-continue"]').click();
 }
 if(expected)assert.ok(seen.includes(expected),`Expected lesson ${expected}; saw ${seen}`);
 return seen;
}
async function begin(page){await visible(page,'[data-ui="begin-life"]');await page.locator('[data-ui="begin-life"]').click();await lessons(page,'Find food before you grow');}
async function newPage(width){
 const context=await browser.newContext({viewport:{width,height:width===390?844:1050},reducedMotion:'reduce'});
 const page=await context.newPage();lastPage=page;page.setDefaultTimeout(25000);
 page.on('pageerror',e=>report.errors.push({width,type:'runtime',message:e.message}));
 page.on('console',m=>{if(m.type()==='error')report.errors.push({width,type:'console',message:m.text()});});
 await page.goto(base,{waitUntil:'networkidle'});return page;
}
async function audit(page,label,width){
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`${label}/${width}: horizontal overflow`);
 if(!await page.evaluate(()=>!!window.axe))await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const violations=await page.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
 report.accessibility.push({label,width,violations});await capture(page,`${width}-${label}`);
 assert.deepEqual(violations,[],`${label}/${width}: accessibility violations`);
 assert.deepEqual(report.errors,[],`${label}/${width}: browser runtime/console errors`);
}
async function freshChoices(width){
 const page=await newPage(width);await begin(page);await audit(page,'fresh-birth',width);
 await page.locator('[data-action="speed"][data-value="10"]').click();await resume(page);
 await page.locator('[data-key="micro-option-thaw"] [data-action="life-microbe-start"]').click();
 await visible(page,'.micro-stage-cell');
 assert.equal(await page.locator('[data-action="life-microbe-sense"]').count(),1,'Exactly one sensing action');
 assert.equal(await choice(page,'life-microbe-allocation','sense').count(),0,'No duplicate sensing priority');
 await page.locator('[data-action="life-microbe-sense"]').click();
 await visible(page,'[data-action="life-microbe-sense"]:disabled');
 await pause(page);
 assert.equal(await page.locator('[data-action="life-microbe-sense"]').isDisabled(),true,'Sensing cannot be restarted while underway');
 await audit(page,'sensing-once',width);await resume(page);
 await page.locator('[data-action="life-microbe-sense"]').waitFor({state:'hidden'});
 await page.locator('[data-key="micro-option-colony-thaw"] [data-action="life-microbe-start"]').click();
 await visible(page,'.micro-stage-colony');
 await details(page,'micro-patches');
 assert.equal(await page.locator('.micro-patch').count(),3,'Three distinct environmental patches');
 assert.match(await page.locator('.micro-patch-map').innerText(),/Oxygen[\s\S]*Salinity[\s\S]*Light/);
 await choice(page,'life-microbe-move','brine').click();
 await visible(page,'[data-key="micro-patch-brine"].is-current');
 await details(page,'micro-metabolisms');await choice(page,'life-microbe-metabolism','ferment').click();
 await visible(page,'[data-key="life-microbe-metabolism-ferment"].is-current');
 await details(page,'micro-geometries');await choice(page,'life-microbe-geometry','cluster').click();
 await visible(page,'.micro-body-shape[data-shape="cluster"]');
 assert.equal(await page.locator('[data-action="life-microbe-encounter"]').count(),3,'Digest, incorporate and leave must be actionable alternatives');
 await choice(page,'life-microbe-encounter','incorporate').click();
 await page.locator('[data-action="life-microbe-encounter"]').first().waitFor({state:'hidden'});
 let before=await save(page);const c=before.microbialOrigin.cellular;
 assert.equal(c.patch,'brine');assert.equal(c.metabolism,'ferment');assert.equal(c.geometry,'cluster');assert.equal(c.encounter,'incorporate');assert.equal(c.adaptation,'ferment');
 assert.ok(c.structuralMassKg>0&&c.spentKg>0,'Choices must pay actual structural costs');
 assert.ok(c.wasteKg>0,'Metabolism must account for unusable material');
 assert.equal(before.microbialOrigin.history.filter(h=>h.id==='gradient').length,1,'Sense exactly once');
 await audit(page,'cellular-choices',width);
 // Different patches retain separate encounters; the mobile branch also proves
 // a new incorporation replaces the one functional slot rather than stacking.
 await resume(page);await choice(page,'life-microbe-move','surface').click();
 await visible(page,'[data-key="micro-patch-surface"].is-current');
 await choice(page,'life-microbe-encounter',width===390?'incorporate':'digest').click();
 await page.locator('[data-action="life-microbe-encounter"]').first().waitFor({state:'hidden'});
 await choice(page,'life-microbe-move','shelter').click();await visible(page,'[data-key="micro-patch-shelter"].is-current');
 await choice(page,'life-microbe-encounter','leave').click();
 await page.locator('[data-action="life-microbe-encounter"]').first().waitFor({state:'hidden'});
 before=await save(page);
 assert.deepEqual(before.microbialOrigin.cellular.encounters,{shelter:'leave',brine:'incorporate',surface:width===390?'incorporate':'digest'});
 assert.equal(before.microbialOrigin.cellular.adaptation,width===390?'photo':'ferment','Only the most recent incorporated structure remains functional');
 await audit(page,'separate-cell-encounters',width);
 await page.reload({waitUntil:'networkidle'});await visible(page,'.micro-stage-colony');
 assert.equal(await page.locator('[data-ui="tutorial-continue"]').count(),0,'Fresh lesson repeated after reload');
 assert.equal(await page.locator('[data-action="life-microbe-sense"]').count(),0,'Completed sensing reappeared after reload');
 assert.deepEqual((await save(page)).microbialOrigin,before.microbialOrigin,'Cellular choices and mass ledger survive save/reload');
 await audit(page,'cellular-reloaded',width);
 report.checks.push({label:'fresh-cellular-choices',width,nativeElapsed:before.elapsed,choices:{patch:c.patch,metabolism:c.metabolism,geometry:c.geometry,encounter:c.encounter},assistance:[]});
 await page.context().close();
}
async function importEarned(page,name,manifest){
 const row=manifest.find(r=>r.name===name);assert.ok(row,`Missing earned ${name}`);assert.equal(row.kind,'earned');assert.deepEqual(row.assistance,[]);
 const path=resolve(earned,`${name}.json`),bytes=await readFile(path);assert.equal(hash(bytes),row.sha256,`${name}: earned save hash changed`);
 const state=JSON.parse(bytes);assert.deepEqual(restoreGame(structuredClone(state)),state,`${name}: native restore must not rewrite the checkpoint`);
 await settings(page);const chooser=page.waitForEvent('filechooser');await page.locator('[data-ui="import"]').click();await(await chooser).setFiles(path);
 await page.locator('[data-ui="import"]').waitFor({state:'hidden'});await lessons(page,'Choose your first organs');await pause(page);
 return {state,row};
}
async function adultMemory(page){
 // Follow the visible parent disclosure, never force a click into hidden UI.
 let parent=page.locator('details[data-key="opening-feeding-controls"]');
 if(await parent.count())await details(page,'opening-feeding-controls');
 else{
  await details(page,'body-shape-details');
  await page.locator('[data-body-inspection="stores"]').click();
  parent=page.locator('details[data-key="body-shape-details"]');
 }
 const memory=parent.locator('details[data-key="micro-origin-memory"]');await memory.waitFor({state:'visible'});
 if(await memory.getAttribute('open')===null)await memory.locator(':scope > summary').click();
 return memory;
}
async function verifyContinuation(provenance){
 if(continuation==='none')return;
 const bytes=await readFile('docs/qa/cellular-browser-prior-result.json');
 assert.equal(hash(bytes),'bde57843f687f9e5db06c882ddf4f22bf2ac4f1e4cf16ed0c83122c9dc9de271','Prior evidence file changed');
 const prior=JSON.parse(bytes);
 assert.equal(prior.status,'failed');assert.equal(prior.provenance.gitCommit,'4b2858e4f81e3e4c8fa674146816e202f1219a36');
 assert.equal(prior.provenance.sourceManifestSha256,hash(JSON.stringify(provenance.sourceFiles)),'Runtime source differs from passed desktop fresh segment');
 assert.equal(prior.provenance.runnerSha256,provenance.runnerSha256,'Native runner differs from prior evidence');
 const runtime=createHash('sha256');
 async function fingerprint(directory,prefix=''){
  for(const entry of(await readdir(directory,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
   const relative=prefix+entry.name,source=resolve(directory,entry.name);
   if(entry.isDirectory())await fingerprint(source,relative+'/');
   else{runtime.update(relative);runtime.update('\0');runtime.update(await readFile(source));runtime.update('\0');}
  }
 }
 await fingerprint('src');assert.equal(runtime.digest('hex'),'7aa6b135e8a795cb08ddeee17cd97c8df54684e401b6687c9d7d989898533c5b','Runtime/UI changed since prior desktop evidence');
 assert.deepEqual(prior.errors,[]);assert.equal(prior.checks.length,1);assert.equal(prior.checks[0].label,'fresh-cellular-choices');assert.equal(prior.checks[0].width,1440);
 assert.deepEqual(prior.accessibility.map(x=>[x.label,x.width,x.violations]),['fresh-birth','sensing-once','cellular-choices','separate-cell-encounters','cellular-reloaded'].map(label=>[label,1440,[]]));
 report.inheritedEvidence={runId:39860125891,head:prior.provenance.gitCommit,resultSha256:hash(bytes),segment:'fresh-cellular-choices',width:1440,source:'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/39860125891/artifacts/12462075392'};
 report.checks.push({...prior.checks[0],inherited:true});report.accessibility.push(...prior.accessibility.map(row=>({...row,inherited:true})));
}
async function adultCheckpoint(width,name,manifest){
 const page=await newPage(width);await begin(page);const {state,row}=await importEarned(page,name,manifest);
 await page.locator('nav [data-tab="body"]').first().click();await visible(page,'.resources');
 const memoryPanel=await adultMemory(page);
 const memory=await memoryPanel.innerText();assert.match(memory,/local|original body/i);
 const effects=microbialAdultEffects(state);assert.ok(effects.intakeMultiplier>1,'Earned retained tissue must change actual local intake');
 assert.ok(effects.adaptation==='photo'?effects.maintenanceMultiplier<1:effects.maintenanceMultiplier>1,'Adult maintenance effect must match the retained adaptation');
 assert.match(await memoryPanel.locator('[data-key="micro-adult-effects"]').innerText(),/Current adult effect|Current retained effects/i);
 let before=await save(page);assert.deepEqual(before.microbialOrigin,state.microbialOrigin,'Import must retain earned cell choices unchanged');
 if(name==='emerged'){
  const cellular=before.microbialOrigin.cellular,effortRates={};
  for(const id of ['sheltered','rich']){
   const b=choice(page,'life-microbe-access',id);await b.waitFor({state:'visible'});if(!await b.isDisabled())await b.click();
   await page.locator(`[data-action="life-microbe-access"][data-life-payload='${JSON.stringify({id})}']:disabled`).waitFor({state:'visible'});
   before=await save(page);assert.equal(before.microbialOrigin.economy.access,id,'Adult feeding effort must change saved state');
   assert.deepEqual(before.microbialOrigin.cellular,cellular,'Adult feeding effort must not move the microscopic patch or rewrite retained tissue');
   effortRates[id]=getView(before,{includePlanning:false}).microbialOrigin.rates;
  }
  assert.ok(effortRates.rich.intakeKgPerSecond>effortRates.sheltered.intakeKgPerSecond,'Intensive feeding must actually increase local intake');
  assert.ok(effortRates.rich.exposurePerSecond>effortRates.sheltered.exposurePerSecond,'Intensive feeding must have an actual exposure cost');
  report.checks.push({label:'adult-feeding-effort',width,effortRates});
 }
 await audit(page,`earned-${name}`,width);
 await page.reload({waitUntil:'networkidle'});await visible(page,'.resources');assert.equal(await page.locator('[data-ui="tutorial-continue"]').count(),0,'Adult lesson repeated after reload');
 const after=await save(page);assert.deepEqual(after.microbialOrigin,before.microbialOrigin,'Adult retained ecology changed after save/reload');
 assert.deepEqual(microbialAdultEffects(after),effects,'Adult effects must survive save/reload');
 await adultMemory(page);await audit(page,`earned-${name}-reloaded`,width);
 report.checks.push({label:`earned-${name}`,width,sha256:row.sha256,nativeElapsed:row.nativeElapsed,effects});await page.context().close();
}
async function run(){
 const provenance=JSON.parse(await readFile(resolve(earned,'provenance.json'))),manifest=JSON.parse(await readFile(resolve(earned,'checkpoints.json'))),summary=JSON.parse(await readFile(resolve(earned,'summary.json')));
 assert.equal(provenance.kind,'earned');assert.deepEqual(provenance.assistance,[]);assert.equal(provenance.nativeStepSeconds,.25);assert.equal(provenance.parent,null,'Use freshly earned current-runtime opening, not an unverified parent');
 assert.equal(provenance.runnerSha256,hash(await readFile('scripts/cellular-opening-playthrough.mjs')),'Checkpoint runner changed');
 for(const source of provenance.sourceFiles)assert.equal(hash(await readFile(source.path)),source.sha256,`Runtime changed after earning: ${source.path}`);
 assert.equal(summary.reason,'first organs and encounter reached','Checkpoint preparation did not finish its bounded target');assert.deepEqual(summary.issues,[]);
 report.provenance={directory:earned,gitCommit:provenance.gitCommit,sourceManifestSha256:hash(JSON.stringify(provenance.sourceFiles)),runnerSha256:provenance.runnerSha256};
 await verifyContinuation(provenance);
 await readFile('dist/index.html');
 server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
 await new Promise((resolve,reject)=>{const deadline=setTimeout(()=>reject(Error('Server startup exceeded ten seconds')),10000);server.stdout.on('data',b=>{if(String(b).includes('Local:')){clearTimeout(deadline);resolve();}});server.once('error',reject);server.once('exit',code=>reject(Error(`Server exited ${code}`)));});
 const {chromium}=await import('playwright');browser=await chromium.launch({headless:true});
 for(const width of [1440,390]){if(!(continuation==='desktop-adult'&&width===1440))await freshChoices(width);for(const name of ['emerged','first-feeder'])await adultCheckpoint(width,name,manifest);}
 assert.deepEqual(report.errors,[],'Browser console/runtime errors');report.status='passed';
}
try{await Promise.race([run(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Cellular browser acceptance exceeded 330-second wall budget')),330000);})]);}
catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;if(lastPage&&!lastPage.isClosed())await capture(lastPage,'failure').catch(()=>{});}
finally{clearTimeout(timer);await browser?.close().catch(()=>{});server?.kill('SIGTERM');report.finishedAt=new Date().toISOString();await writeFile(resolve(output,'results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
