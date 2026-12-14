#!/usr/bin/env node
/** Bounded v0.37 CI acceptance. Public controls and immutable earned saves only.
 * No browser state writes, grants, Next/time shortcuts or campaign reconstruction.
 * One v0.36 static layout measurement is paired with the same v0.37 save.
 * --preflight-only checks saved provenance and built bytes without a browser. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {restoreGame} from '../src/engine.js';
import {auditMobileOpening} from './helpers/mobile-opening-audit.mjs';
import {loadFirstContactCheckpoints,FIRST_CONTACT_CATALOG} from './helpers/first-contact-checkpoints.mjs';
import {sha256,verifyContactBuild,hashContactRecipes} from './helpers/contact-browser-evidence.mjs';

const preflightOnly=process.argv.includes('--preflight-only');
assert.ok(process.argv.slice(2).every(arg=>arg==='--preflight-only'),'Only --preflight-only is supported');
if(!preflightOnly&&!process.env.CI)throw Error('Contact browser acceptance is restricted to approved CI. Use --preflight-only for native provenance checks.');
assert.equal(process.env.BROWSER_RESUME_MODE||'none','none','v0.37 requires its own new contact evidence');
const require=createRequire(import.meta.url),output=resolve(process.env.CONTACT_BROWSER_OUTPUT||'browser-results/contact');
const port=Number(process.env.CONTACT_BROWSER_PORT||4192),base=`http://127.0.0.1:${port}`;
const baselineRoot=resolve(process.env.CONTACT_BASELINE_ROOT||'.contact-layout-baseline');
const baselineCommit='1f2b9f1c46bd68725f583e56f2e24d005ea7f499';
const baselineManifestSha256='91911a736ef83d4c44a2606e198aa6dda793941654a09a0e71b357a4e66002f7';
const historyPins={
  'early-colony':'f3fad5ba51f0a9c508c27728784895a0d951c92db9787d0696f54a23ac3a37ba',
  'early-emerged':'830ad022e397b17503659f8e2c221555947e0d4eb7765417ce4cf5f58ea3129f',
};
const historicalSourceFingerprint='76073254465745c1fc1e7046fe8a3b55a06abf715186fe3299a1ebfca7ab27e2';
const historicalEvidencePins={
  'scripts/reactive-browser-smoke.mjs':'876297af468bc3123f1abce2cc7e9cf1d1e548a6fe0907a35ac8f62de7dff849',
  'scripts/verify-reactive-browser.mjs':'329b7568e005ef18d2266ed43dd9d0950bd6dc4e46d1ced97164345af345b59a',
  'docs/qa/reactive-browser-passed-result.json':'e792a20d7bbe71c1f389fe385284e63e7eb042de63513841e431925790e7543e',
  'docs/qa/reactive-browser-build-manifest.json':'75c6cf8d970feb4a6f9181288f09f28d9441194fb5c217f293e53699576bee7e',
  'docs/qa/reactive-browser-layout-result.json':'1434eec6025fcb2ae62c43701878e9c09cfefb68a35e0107a8c98e997086e283',
  'docs/qa/reactive-browser-layout-build-manifest.json':baselineManifestSha256,
};
const report={schemaVersion:1,release:'0.37.0',startedAt:new Date().toISOString(),status:'running',checks:[],accessibility:[],errors:[],coverageGaps:[
  'Bounded earned-save segments, not a full campaign or pacing benchmark. Historical checkpoints retain their original source provenance.',
  'The paired colony checkpoint is already surveyed: its ongoing Trace nearby life choice is measured, not the initial unsurveyed Sense action.',
  'The old release receives one paused static layout measurement only. Its previously passed gameplay scenarios are not rerun or inherited as v0.37 evidence.',
]};
const checkpoints=new Map(),servers=[];
let browser,lastPage,timer;
const close=(a,b,label)=>assert.ok(Math.abs(a-b)<=Math.max(Math.abs(a),Math.abs(b),1)*1e-8,`${label}: ${a} != ${b}`);
const visible=(page,selector)=>page.locator(selector).first().waitFor({state:'visible'});
const saved=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));
async function capture(page,label){
  // Normalize only the viewing position. Native state, focus and time are not
  // changed; full-page screenshots must show sticky surfaces at their initial top.
  await page.evaluate(()=>{window.scrollTo({top:0,left:0,behavior:'instant'});});
  return page.screenshot({path:resolve(output,`${label}.png`),fullPage:true,timeout:10000});
}

async function preflight(){
  const build=await verifyContactBuild();report.runtimeSha256=build.manifest.sourceSha256;report.build=build.evidence;
  await writeFile(resolve(output,'build-manifest.json'),build.manifestBytes);
  report.gitCommit=process.env.GITHUB_SHA||null;
  report.githubRun={id:process.env.GITHUB_RUN_ID||null,attempt:process.env.GITHUB_RUN_ATTEMPT||null};
  report.recipes=await hashContactRecipes(['index.html','favicon.svg','package.json','package-lock.json','scripts/build.mjs','scripts/contact-browser-smoke.mjs','scripts/helpers/contact-browser-evidence.mjs','scripts/helpers/mobile-opening-audit.mjs','scripts/helpers/first-contact-checkpoints.mjs','scripts/helpers/first-contact-continuation.mjs','scripts/helpers/reactive-checkpoint-compatibility.mjs','scripts/first-contact-playthrough.mjs']);
  report.harnessSha256=sha256(await readFile('scripts/contact-browser-smoke.mjs'));
  for(const [path,hash]of Object.entries(historicalEvidencePins))assert.equal(sha256(await readFile(path)),hash,`Immutable v0.36 proof changed: ${path}`);
  report.preservedHistoricalEvidence=historicalEvidencePins;
  const loaded=await loadFirstContactCheckpoints({root:process.cwd()});
  assert.equal(loaded.runtimeSha256,report.runtimeSha256,'Earned continuation frozen against current runtime');
  for(const name of ['trail-warning','consumed-report','witnessed-location']){
    const row=loaded.checkpoints.get(name);assert.ok(row,`Missing contact checkpoint ${name}`);checkpoints.set(name,row);
    assert.deepEqual(restoreGame(structuredClone(row.state)),row.state,`${name}: full exact restore`);
  }
  report.provenance={kind:loaded.provenance.kind,assistance:loaded.provenance.assistance,parent:loaded.provenance.parent,
    catalogPath:FIRST_CONTACT_CATALOG,catalogSha256:sha256(await readFile(FIRST_CONTACT_CATALOG)),
    sourceFingerprint:loaded.sourceFingerprint,simulationSourceFingerprint:loaded.simulationSourceFingerprint,
    earningRuntimeSha256:loaded.catalog.runtimeSha256,receivingRuntimeSha256:loaded.runtimeSha256,presentationCompatibility:loaded.presentationCompatibility||null,
    runs:loaded.catalog.runs,checkpoints:loaded.catalog.checkpoints};
  const catalogBytes=await readFile('tests/fixtures/cellular-opening/reactive-catalog.json'),catalog=JSON.parse(catalogBytes);
  const proofBytes=await readFile('tests/fixtures/cellular-opening/earned-v4-early-20261022.provenance.json'),proof=JSON.parse(proofBytes);
  assert.equal(sha256(proofBytes),'dd7740272b7f1e5c5dc31943d038307e39f7764efe88485db05b23223bf33fcf');
  assert.equal(proof.kind,'earned');assert.deepEqual(proof.assistance,[]);assert.equal(proof.parent,null);assert.equal(proof.nativeStepSeconds,.25);
  assert.equal(sha256(JSON.stringify(proof.sourceFiles)),historicalSourceFingerprint);
  assert.equal(sha256(await readFile('docs/qa/reactive-opening-runner-v4-20261022.mjs')),proof.runnerSha256);
  report.historicalCheckpoints=[];
  for(const [name,pin]of Object.entries(historyPins)){
    const row=catalog.checkpoints.find(item=>item.id===`earned-v4-${name}-20261022`);assert.ok(row);
    const bytes=await readFile(row.path),state=JSON.parse(bytes);assert.equal(sha256(bytes),pin);assert.equal(row.sha256,pin);
    assert.equal(row.sourceFingerprint,historicalSourceFingerprint);assert.equal(row.kind,'earned');assert.deepEqual(row.assistance,[]);
    assert.deepEqual(restoreGame(structuredClone(state)),state,`${name}: receiving runtime exact restore without migration`);
    checkpoints.set(name,{row,state,path:resolve(row.path)});
    report.historicalCheckpoints.push({name,path:row.path,sha256:pin,kind:'earned',assistance:[],sourceFingerprint:historicalSourceFingerprint,provenancePath:row.provenancePath,provenanceSha256:sha256(proofBytes),receivingRuntimeSha256:report.runtimeSha256,fullExactRestore:true});
  }
  if(preflightOnly)return;
  const baseline=await verifyContactBuild({root:baselineRoot,expectedRelease:'0.36.0'});
  assert.equal(baseline.evidence.manifestSha256,baselineManifestSha256,'Exact published v0.36 layout baseline');
  report.baseline={gitCommit:baselineCommit,purpose:'One paused paired colony layout measurement only',build:baseline.evidence};
}

async function pause(page){
  const button=page.locator('[data-action="pause"]');if(await button.getAttribute('aria-label')==='Pause')await button.click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.paused===true);
}
async function resume(page){
  const button=page.locator('[data-action="pause"]');if(await button.getAttribute('aria-label')==='Resume')await button.click();
  await page.waitForFunction(()=>document.querySelector('[data-action="pause"]')?.getAttribute('aria-label')==='Pause');
}
async function speed10(page){await page.locator('[data-action="speed"][data-value="10"]').click();}
async function settings(page){await page.getByRole('button',{name:'Settings and saves',exact:true}).click();await visible(page,'[data-ui="import"]');}
async function save(page){await pause(page);await settings(page);await page.locator('[role="dialog"] [data-ui="save"]').click();await page.getByRole('button',{name:'Close settings',exact:true}).click();return saved(page);}
async function lessons(page){
  const titles=[];
  for(let i=0;i<6;i++){
    if(!await page.locator('[data-ui="tutorial-continue"]').isVisible())break;
    const title=await page.locator('[role="dialog"] h2').innerText();assert.ok(!titles.includes(title),'No repeated lesson');titles.push(title);
    assert.equal((await saved(page)).paused,true,'Guidance pauses native time');await page.locator('[data-ui="tutorial-continue"]').click();
  }
  return titles;
}
async function newPage(width,url=base,release='0.37.0'){
  const context=await browser.newContext({viewport:{width,height:width===390?844:1050},reducedMotion:'reduce'}),page=await context.newPage();lastPage=page;page.setDefaultTimeout(25000);
  page.on('pageerror',error=>report.errors.push({width,release,type:'runtime',message:error.message}));
  page.on('console',message=>{if(message.type()==='error')report.errors.push({width,release,type:'console',message:message.text()});});
  const started=performance.now();await page.goto(url,{waitUntil:'networkidle'});
  assert.equal(await page.locator('meta[name="game-release"]').getAttribute('content'),release);
  await visible(page,'[data-ui="begin-life"]');await page.locator('[data-ui="begin-life"]').click();await visible(page,'[data-ui="tutorial-continue"]');await lessons(page);await pause(page);
  (report.startup||(report.startup=[])).push({width,release,firstControlsMs:performance.now()-started});return page;
}
function materialState(state){return {elapsed:state.elapsed,microbialOrigin:state.microbialOrigin,sites:state.sites,organs:state.organs,creatures:state.creatures,projects:state.projects,firstContact:state.firstContact,encounterConsumption:state.encounterConsumption,lifeAccount:state.lifeAccount,actors:state.actors,totalGathered:state.totalGathered,stats:state.stats,exposure:state.exposure,trust:state.trust};}
async function importCheckpoint(page,name){
  const checkpoint=checkpoints.get(name);assert.ok(checkpoint,name);await settings(page);
  const chooser=page.waitForEvent('filechooser');await page.locator('[data-ui="import"]').click();await(await chooser).setFiles(checkpoint.path);
  await page.locator('[data-ui="import"]').waitFor({state:'hidden'});await lessons(page);await pause(page);
  assert.deepEqual(materialState(await saved(page)),materialState(checkpoint.state),`${name}: import preserves native/material ledgers`);
  return checkpoint;
}
async function audit(page,label,width){
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`${label}: no horizontal overflow`);
  const viewport=await page.evaluate(()=>{
    const height=selector=>document.querySelector(selector)?.getBoundingClientRect().height||0;
    const shellHeight=height('.status-shell'),navigationHeight=height('.sidebar');
    return {height:innerHeight,shellHeight,navigationHeight,remainingHeight:innerHeight-shellHeight-navigationHeight,contactWarning:!!document.querySelector('.first-contact-warning'),detectionExpanded:!!document.querySelector('.detection-strip[open]')};
  });
  if(width===390&&viewport.contactWarning&&!viewport.detectionExpanded)assert.ok(viewport.remainingHeight>=viewport.height*.4,`${label}: sticky warning/navigation leave at least 40% of the viewport usable`);
  if(!await page.evaluate(()=>!!window.axe))await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const violations=await page.evaluate(async()=>{const result=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return result.violations.map(row=>({id:row.id,impact:row.impact,nodes:row.nodes.map(node=>({target:node.target,summary:node.failureSummary}))}));});
  report.accessibility.push({label,width,viewport,violations});await capture(page,`${width}-${label}`);
  assert.deepEqual(violations,[],`${label}: accessibility violations`);assert.deepEqual(report.errors,[],`${label}: browser errors`);
}
async function pairedDisclosures(page){
  const open=await page.locator('.microbial-origin-panel details[open]').evaluateAll(nodes=>nodes.map(node=>node.dataset.key).filter(Boolean).reverse());
  for(const key of open)await page.locator(`details[data-key="${key}"] > summary`).click();
  await page.locator('details[data-key="micro-patches"] > summary').click();
}
async function colonyMeasurement(page){
  return page.evaluate(()=>{
    const box=selector=>{const element=document.querySelector(selector);if(!element)return null;const rect=element.getBoundingClientRect();return {x:rect.x,y:rect.y+scrollY,width:rect.width,height:rect.height};};
    return {width:innerWidth,height:innerHeight,pageHeight:document.documentElement.scrollHeight,
      resources:box('.micro-resources, .micro-account'),pressures:box('[data-key="micro-situation"]'),
      immediateFood:box('[data-action="life-microbe-feed"]'),initialSense:box('[data-action="life-microbe-sense"]'),
      ongoingSense:box('[data-action="life-microbe-allocation"][data-life-payload=\'{"id":"sense"}\']'),
      mainDecision:box('.micro-options button'),tissue:box('[data-key="micro-tissue"]'),
      disclosures:[...document.querySelectorAll('.microbial-origin-panel details')].map(node=>({key:node.dataset.key||null,open:node.open})),
      horizontalOverflow:document.documentElement.scrollWidth>innerWidth+2};
  });
}
async function compactMobile(){
  const width=390,baseline=await newPage(width,`http://127.0.0.1:${port+1}`,'0.36.0');
  const {row}=await importCheckpoint(baseline,'early-colony');await pairedDisclosures(baseline);await baseline.evaluate(()=>document.fonts.ready);
  const before=await colonyMeasurement(baseline);assert.equal(before.horizontalOverflow,false);assert.equal((await saved(baseline)).elapsed,37);
  report.layoutMeasurements={checkpointSha256:row.sha256,baselineCommit,before};
  await capture(baseline,'390-colony-baseline-v036');await baseline.context().close();
  const page=await newPage(width);await importCheckpoint(page,'early-colony');await pairedDisclosures(page);await page.evaluate(()=>document.fonts.ready);
  const after=await colonyMeasurement(page);report.layoutMeasurements.after=after;
  const layout=await auditMobileOpening(page,'colony');
  assert.deepEqual(before.disclosures.filter(row=>row.open),after.disclosures.filter(row=>row.open),'Identical open disclosures');
  assert.equal(before.initialSense,null);assert.equal(after.initialSense,null,'Already surveyed checkpoint');
  for(const key of ['resources','immediateFood','ongoingSense','mainDecision'])assert.ok(before[key]&&after[key],`Comparable ${key}`);
  assert.ok(after.pageHeight<before.pageHeight,'Paired colony should require less scrolling');
  assert.ok(after.resources.y<before.resources.y,'Resources move closer to the top');
  assert.ok(after.immediateFood.y<before.immediateFood.y,'Food action moves closer to the top');
  await audit(page,'compact-colony',width);
  const adult=await importCheckpoint(page,'early-emerged');await visible(page,'.early-film-body');
  const adultLayout=await auditMobileOpening(page,'early-emerged');await audit(page,'compact-early-adult',width);
  report.checks.push({label:'compact-mobile-layout',width,sha256:row.sha256,adultSha256:adult.row.sha256,layout,adultLayout,comparison:{before,after,heightReductionPx:before.pageHeight-after.pageHeight,heightReductionPercent:(before.pageHeight-after.pageHeight)/before.pageHeight*100,sameCheckpoint:true,sameViewport:true,sameOpenDisclosures:true},assistance:[]});
  await page.context().close();
}
async function modalFocus(page){
  const dialog=page.locator('[role="dialog"]');await dialog.waitFor({state:'visible'});const controls=dialog.locator('button:not(:disabled),input,select');
  await controls.last().focus();await page.keyboard.press('Tab');assert.equal(await controls.first().evaluate(element=>element===document.activeElement),true);
  await page.keyboard.press('Shift+Tab');assert.equal(await controls.last().evaluate(element=>element===document.activeElement),true);
}
function consumptionReceipts(state){return state.lifeAccount.receipts.filter(row=>row.sourceSystem==='encounter'&&row.sourceId==='first-visitor'&&row.eventId==='consumed');}
function assertPersonReceipt(state){assert.equal(state.flags.visitorLost,true);assert.deepEqual(consumptionReceipts(state).map(row=>({people:row.people,outcome:row.outcome})),[{people:1,outcome:'consumed'}]);assert.equal(state.encounterConsumption.people,1);assert.equal(state.encounterConsumption.deaths,1);assert.equal(state.encounterConsumption.yieldedKg,45);assert.equal(state.encounterConsumption.legacy,false);}
function assertPaidSearch(state,start){
  const contact=state.firstContact;assert.equal(contact.suppliesCommitted,40);assert.ok(contact.searchAt>=start.elapsed);
  close(contact.trailGoal,Math.max(0,contact.searchExposure-8),'Eight exposure points of actual trail reduction');
  const expected=Math.min(120,start.actors.directorate.supplies+.08*(contact.searchAt-start.elapsed))-40+.08*(state.elapsed-contact.searchAt);
  close(state.actors.directorate.supplies,Math.min(120,expected),'Station supply regeneration minus one real 40-supply search');
}
async function warning(page){
  const notice=page.locator('.first-contact-warning');await notice.waitFor({state:'visible'});
  assert.equal(await notice.evaluate(element=>!!element.closest('details')),false,'Actionable warning is not in a collapsed disclosure');
  assert.equal(await page.locator('.detection-strip').getAttribute('open'),null,'Warning appears while details stay closed');
  const conceal=notice.locator('[data-action="stance"][data-id="conceal"]');assert.equal(await conceal.isEnabled(),true,'Real Conceal action is immediately available');
  assert.match(await conceal.innerText(),/38% less organ food/);return notice;
}
async function inspectDefensePlan(page){
  const before=await saved(page);
  await page.locator('.first-contact-warning [data-plan-key="build:shell"]').click();
  const card=page.locator('[data-key="organ-shell"]');await card.waitFor({state:'visible'});
  await page.waitForFunction(()=>document.activeElement?.getAttribute('data-key')==='organ-shell');
  assert.equal(await card.locator('[data-action="build"][data-id="shell"]').isDisabled(),true,'Defense inspection retains the real prerequisite, not a free organ');
  assert.match(await card.locator('.blocked-reason').first().innerText(),/Discover|danger|defense|Grow/i);
  assert.deepEqual(materialState(await saved(page)),materialState(before),'Inspecting defense spends no food or work');
  return {focusedTarget:'organ-shell',blockedReason:await card.locator('.blocked-reason').first().innerText(),text:await card.innerText()};
}
async function desktopContact(){
  const width=1440,page=await newPage(width),checkpoint=await importCheckpoint(page,'trail-warning');await warning(page);await audit(page,'trail-warning',width);
  const defensePlan=await inspectDefensePlan(page);await audit(page,'contact-defense-plan',width);
  await speed10(page);await resume(page);await visible(page,'[data-action="choice"][data-id="attack"]');await modalFocus(page);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.event?.id==='encounter');
  const before=await saved(page);assert.equal(before.event.id,'encounter');assert.equal(before.firstContact.phase,'contact');assert.ok(before.elapsed>checkpoint.state.elapsed,'Visitor arrives through actual native play');
  await audit(page,'visitor-choice',width);
  await page.locator('[data-action="choice"][data-id="attack"]').click();await page.waitForFunction(()=>!!JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.encounterConsumption);
  // Ordinary choice actions synchronously save their atomic result. Observe that
  // save before pause/Settings or later native feeding can produce another save.
  const immediate=await saved(page);assert.equal(immediate.elapsed,before.elapsed,'Atomic public-choice save');assertPersonReceipt(immediate);
  const siteBefore=before.sites.find(site=>site.id===before.firstContact.siteId),siteAfter=immediate.sites.find(site=>site.id===before.firstContact.siteId);
  close(siteAfter.biomass-siteBefore.biomass,45,'Exactly 45kg received once');assert.equal(siteAfter.population,siteBefore.population);assert.equal(siteAfter.feedstock,siteBefore.feedstock);
  close(immediate.totalGathered-before.totalGathered,45,'Gathered total includes unique visitor food');close(immediate.stats.gathered-before.stats.gathered,45,'Food statistics reconcile');
  assert.equal(immediate.firstContact.phase,'report');assert.equal(immediate.firstContact.reportSeconds,30);assert.equal(immediate.firstContact.suppliesCommitted,0);
  assert.equal(immediate.actors.directorate.supplies,before.actors.directorate.supplies,'No premature or invented search debit');
  await lessons(page);await pause(page);await warning(page);await audit(page,'visitor-consumed-report',width);
  await resume(page);await page.locator('.detection-strip summary').filter({hasText:'Search following the missing visitor'}).waitFor({state:'visible'});await pause(page);
  const search=await save(page);assert.equal(search.firstContact.phase,'search');assertPaidSearch(search,immediate);assertPersonReceipt(search);await audit(page,'visitor-paid-search',width);
  report.checks.push({label:'trail-warning-consumption',width,sha256:checkpoint.row.sha256,nativeSeconds:search.elapsed-checkpoint.state.elapsed,defensePlan,consumption:{people:1,deaths:1,foodKg:siteAfter.biomass-siteBefore.biomass,localPopulationUnchanged:true,localFeedstockUnchanged:true,receipt:immediate.encounterConsumption},search:{suppliesCommitted:search.firstContact.suppliesCommitted,searchAt:search.firstContact.searchAt,stationSupplies:search.actors.directorate.supplies,remainingSeconds:search.actors.directorate.investigation},assistance:[]});
  await page.context().close();
}
async function mobileEvasion(){
  const width=390,page=await newPage(width),checkpoint=await importCheckpoint(page,'consumed-report');const notice=await warning(page);await audit(page,'mobile-missing-person-warning',width);
  const defensePlan=await inspectDefensePlan(page);await audit(page,'mobile-defense-plan',width);
  await notice.locator('[data-action="stance"][data-id="conceal"]').click();const concealed=await save(page);assert.equal(concealed.stance,'conceal');assertPersonReceipt(concealed);
  await speed10(page);await resume(page);await page.locator('.detection-strip summary').filter({hasText:'Search following the missing visitor'}).waitFor({state:'visible'});await pause(page);
  const midway=await save(page);assert.equal(midway.firstContact.phase,'search');assertPaidSearch(midway,checkpoint.state);assert.equal(midway.actors.directorate.awareness,false);assert.deepEqual(midway.actors.directorate.knownSites,[]);
  await audit(page,'mobile-search-concealed',width);await page.reload({waitUntil:'networkidle'});await visible(page,'.first-contact-warning');await lessons(page);await pause(page);
  const reloaded=await save(page);assert.deepEqual(materialState(reloaded),materialState(midway),'Exact native/material save reload in search');assert.equal(reloaded.stance,'conceal');await audit(page,'mobile-search-reloaded',width);
  await resume(page);await page.locator('.detection-strip summary').filter({hasText:'Search lost the trail'}).waitFor({state:'visible',timeout:45000});await pause(page);
  const after=await save(page);assert.equal(after.firstContact.phase,'evaded');assert.equal(after.actors.directorate.awareness,false);assert.deepEqual(after.actors.directorate.knownSites,[]);assert.equal(after.actors.directorate.investigation,0);assert.equal(after.actors.directorate.assault,0);assert.ok(after.exposure<=after.firstContact.trailGoal+1e-8);assertPaidSearch(after,checkpoint.state);assertPersonReceipt(after);
  assert.deepEqual(after.encounterConsumption,checkpoint.state.encounterConsumption,'Evasion never erases or re-credits the person');assert.deepEqual(consumptionReceipts(after),consumptionReceipts(checkpoint.state));
  assert.ok(after.elapsed-checkpoint.state.elapsed>=269,'Real native deadline elapsed');await audit(page,'mobile-search-evaded',width);
  report.checks.push({label:'missing-person-evasion',width,sha256:checkpoint.row.sha256,nativeSeconds:after.elapsed-checkpoint.state.elapsed,defensePlan,concealPublicControl:true,reloadExact:true,exposure:after.exposure,trailGoal:after.firstContact.trailGoal,suppliesCommitted:after.firstContact.suppliesCommitted,deathReceiptPreserved:true,assistance:[]});await page.context().close();
}
async function witnessedLocation(){
  const width=390,page=await newPage(width),checkpoint=await importCheckpoint(page,'witnessed-location');
  await visible(page,'.first-contact-warning');assert.ok(checkpoint.state.actors.directorate.awareness);assert.ok(checkpoint.state.actors.directorate.knownSites.includes(checkpoint.state.firstContact.siteId));
  assert.equal(await page.locator('.first-contact-warning [data-action="stance"][data-id="conceal"]').count(),0,'Witnessed location offers no false hide-the-search shortcut');
  assert.match(await page.locator('.first-contact-warning').innerText(),/location|witness|known/i);
  await page.locator('.detection-strip > summary').click();assert.match(await page.locator('.detection-strip').innerText(),/cannot erase|cannot make|known/i);
  const before=await save(page);await page.reload({waitUntil:'networkidle'});await visible(page,'.first-contact-warning');await pause(page);const after=await save(page);
  assert.deepEqual(materialState(after),materialState(before),'Witness knowledge persists exactly through reload');assert.equal(after.flags.visitorLost||false,false);assert.equal(after.encounterConsumption,null);
  await audit(page,'mobile-witnessed-location',width);
  report.checks.push({label:'witnessed-location',width,sha256:checkpoint.row.sha256,knownSites:after.actors.directorate.knownSites,reloadExact:true,noFalseConcealShortcut:true,assistance:[]});await page.context().close();
}
async function startServer(cwd,serverPort){
  const server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{cwd,env:{...process.env,PORT:String(serverPort)},stdio:['ignore','pipe','inherit']});servers.push(server);
  await new Promise((yes,no)=>{const timeout=setTimeout(()=>no(Error('Server startup exceeded ten seconds')),10000);server.stdout.on('data',bytes=>{if(String(bytes).includes('Local:')){clearTimeout(timeout);yes();}});server.once('error',no);server.once('exit',code=>no(Error(`Server exited ${code}`)));});
}
async function run(){
  await preflight();if(preflightOnly){report.status='preflight-passed';return;}
  await startServer(process.cwd(),port);await startServer(baselineRoot,port+1);
  const {chromium}=await import('playwright');browser=await chromium.launch({headless:true});
  for(const [label,scenario]of [['compact-mobile-layout',compactMobile],['trail-warning-consumption',desktopContact],['missing-person-evasion',mobileEvasion],['witnessed-location',witnessedLocation]]){
    report.activeSegment=label;await scenario();delete report.activeSegment;await writeFile(resolve(output,'results.json'),JSON.stringify(report,null,2)+'\n');
  }
  assert.deepEqual(report.errors,[]);report.status='passed';
}
await mkdir(output,{recursive:true});
try{await Promise.race([run(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Contact browser acceptance exceeded 285-second wall budget')),285000);})]);}
catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;if(lastPage&&!lastPage.isClosed())await capture(lastPage,'failure').catch(()=>{});}
finally{clearTimeout(timer);await browser?.close().catch(()=>{});for(const server of servers)server.kill('SIGTERM');report.finishedAt=new Date().toISOString();await writeFile(resolve(output,'results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));}
