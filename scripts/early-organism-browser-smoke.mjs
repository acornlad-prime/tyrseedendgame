#!/usr/bin/env node
// Bounded CI acceptance only. Imported later states are AUTHORED, not earned playthroughs.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {restoreGame,getView,act} from '../src/engine.js';
import {createLocalHabitat,startLocalHabitat,tickLocalHabitat} from '../src/local-habitat.js';
import {firstContactApproach,firstContactAction} from '../src/first-contact.js';
import {tickFirstHunt} from '../src/first-hunt.js';
const preflightOnly=process.argv.includes('--preflight-only');
assert.ok(process.argv.slice(2).every(x=>x==='--preflight-only'));
if(!preflightOnly&&!process.env.CI)throw Error('Browser launch is CI-only. Use --preflight-only locally.');
const output=resolve('browser-results/early-organism');await mkdir(output,{recursive:true});
const report={kind:'authored-interface-acceptance',campaignAcceptance:false,normalSpeedCampaign:false,checks:[],latencies:[],errors:[],gitCommit:process.env.GITHUB_SHA||null};
const sourcePath='tests/fixtures/cellular-opening/earned-v4-early-emerged-20261022.json',source=await readFile(sourcePath);
const s=restoreGame(JSON.parse(source));const t=s.sites.find(x=>x.id===s.microbialOrigin.siteId);
s.paused=true;s.openingGuidance.dismissed=true;s.lifeStory.pending=null;s.event=null;t.biomass=250;t.organs.feeder=1;t.organCosts.feeder=[12];s.organs.feeder=1;s.biomass=s.sites.filter(x=>x.owned).reduce((n,x)=>n+x.biomass,0);s.exposure=5;
s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);
firstContactApproach(s,{dt:0,siteId:t.id,harvest:0,traceRate:0,listening:false,effects:{sensoryMultiplier:1}},{note(){}});
const contact=structuredClone(s);
for(let i=0;contact.firstContact.phase!=='contact'&&i<3600;i++){contact.elapsed+=.25;firstContactApproach(contact,{dt:.25,siteId:t.id,harvest:.55,traceRate:.01,listening:false,effects:{sensoryMultiplier:1}},{note(){}});}
assert.equal(contact.firstContact.phase,'contact','Authored approach must reach contact');
contact.flags.encounter=true;contact.event=JSON.parse(await readFile('tests/fixtures/cellular-opening/earned-v4-early-first-contact-20261022.json','utf8')).event;
const network=structuredClone(s);
for(const kind of ['survey','connect']){assert.equal(act(network,'local-habitat',{kind,id:'meltwater'}).ok,true);for(let i=0;network.localHabitat.job&&i<400;i++){network.elapsed+=.25;tickLocalHabitat(network,.25);}}
assert.equal(act(network,'local-habitat',{kind:'select',id:'sediment'}).ok,true);
const ambush=structuredClone(s);const ambushSite=ambush.sites.find(x=>x.id===t.id);ambushSite.organs.senses=1;ambushSite.organCosts.senses=[18];ambush.organs.senses=1;
assert.equal(firstContactAction(ambush,'life-contact-action',{id:'observe'},{note(){}}).ok,true);
for(let i=0;ambush.firstContact.hunt.preparation&&i<400;i++){ambush.elapsed+=.25;tickFirstHunt(ambush,.25,{note(){}});}
assert.equal(firstContactAction(ambush,'life-contact-action',{id:'ambush'},{note(){}}).ok,true);
for(let i=0;ambush.firstContact.hunt.preparation&&i<400;i++){ambush.elapsed+=.25;tickFirstHunt(ambush,.25,{note(){}});}
for(let i=0;ambush.firstContact.phase!=='contact'&&i<3600;i++){ambush.elapsed+=.25;firstContactApproach(ambush,{dt:.25,siteId:t.id,harvest:.55,traceRate:.01,listening:false,effects:{sensoryMultiplier:1}},{note(){}});}
ambush.flags.encounter=true;ambush.event=structuredClone(contact.event);
for(const [name,state]of Object.entries({local:s,contact,network,ambush})){
 assert.deepEqual(restoreGame(structuredClone(state)),state,`${name}: exact strict restore`);
 assert.ok(getView(state).localHabitat?.active);if(name==='contact')assert.ok(getView(state).firstContactAttackReason);
 await writeFile(`${output}/authored-${name}.json`,JSON.stringify(state));
}
report.provenance={sourcePath,sourceSha256:createHash('sha256').update(source).digest('hex'),assistance:['Authored 250 kg reserve and one feeder','Initialized the new finite local habitat and quiet first-contact record','Authored unprepared contact via native approach function and existing encounter event','Paid native survey/connect jobs advanced without campaign simulation for second source','Authored listening organ then native observation and paid ambush preparation advanced to contact'],scope:'Interface/action acceptance only. No claim these states were earned in a campaign.'};
await writeFile(`${output}/preflight.json`,JSON.stringify(report,null,2));
if(preflightOnly){console.log('Strict authored early-organism fixtures passed. No browser launched.');process.exit(0);}
const manifest=JSON.parse(await readFile('dist/build-manifest.json','utf8'));report.sourceSha256=manifest.sourceSha256;report.recipeSha256=createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex');report.release=manifest.release;
await readFile('dist/index.html');const {chromium}=await import('playwright');let browser,server,page;
const port=4192;const timer=setTimeout(()=>{console.error('Early-organism acceptance exceeded 180 seconds');process.exit(1);},180000);timer.unref();
async function saved(p){return p.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));}
async function pause(p){if(await p.locator('[data-action="pause"]').getAttribute('aria-label')==='Pause')await p.locator('[data-action="pause"]').click();await p.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.paused===true);}
async function ready(p){await p.locator('#app[aria-busy="false"]').waitFor();await p.locator('main.workspace:not([inert])').waitFor();}
async function importFixture(p,name){await p.getByRole('button',{name:'Settings and saves',exact:true}).click();const chooser=p.waitForEvent('filechooser');await p.getByRole('button',{name:'Import memory',exact:true}).click();await(await chooser).setFiles(`${output}/authored-${name}.json`);const expected=JSON.parse(await readFile(`${output}/authored-${name}.json`,'utf8'));await p.waitForFunction(expected=>{const saved=JSON.parse(localStorage.getItem('the-long-hunger:v1'));return saved?.elapsed===expected.elapsed&&saved?.biomass===expected.biomass&&JSON.stringify(saved?.localHabitat)===JSON.stringify(expected.localHabitat)&&saved?.event?.id===expected.event?.id;},expected);await ready(p);assert.equal(await p.getByRole('dialog',{name:'Memory recovery',exact:true}).count(),0);}
async function audit(p,name,width){assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`${name}/${width}: horizontal overflow`);await p.screenshot({path:`${output}/${name}-${width}.png`,fullPage:true});report.checks.push({name,width});assert.deepEqual(report.errors,[]);}
try{
 server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);});browser=await chromium.launch({headless:true});
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:1000},reducedMotion:'reduce'});page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>report.errors.push(e.message));await page.goto(`http://127.0.0.1:${port}`,{waitUntil:'networkidle'});
  await page.locator('[data-ui="begin-life"]').click();await page.locator('[data-ui="tutorial-continue"]').waitFor();await page.locator('[data-ui="tutorial-continue"]').click();await ready(page);assert.equal(await page.locator('.micro-decision-workspace').count(),1);await audit(page,'fresh-microbial-opening',width);
  await importFixture(page,'local');await page.locator('.local-organism-panel').waitFor();assert.equal(await page.locator('.anatomy-stage').count(),0);assert.equal(await page.locator('[data-action="feed"]').count(),0);assert.match(await page.locator('.local-flow').innerText(),/Where your food goes/);
  const beforeInspection=await saved(page);await page.locator('button[data-local-organ="feeding"]').click();await page.locator('.local-organ-context').waitFor();assert.equal(await page.locator('.local-source-choices article').count(),1);assert.deepEqual(await saved(page),beforeInspection,'Organ inspection must not mutate state');const unknown=page.locator('.local-map-node.is-unknown .local-map-inspect').first();await unknown.focus();await unknown.press('Enter');await page.locator('.local-source-choices article.is-unknown').waitFor();assert.equal(await page.locator('.local-source-choices article').count(),1);assert.deepEqual(await saved(page),beforeInspection,'Inspection must not mutate or spend');await page.locator(`.local-map-inspect[data-local-inspect="${beforeInspection.localHabitat.selectedId}"]`).click();
  const paidStarted=performance.now();await page.locator('[data-action="local-habitat"][data-kind="organ"][data-id="digestion"]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.localHabitat?.job?.id==='digestion');report.latencies.push({action:'paid-digestion-commit',width,actionToSavedStateMs:performance.now()-paidStarted});const after=await saved(page);assert.equal(after.localHabitat.job.costKg,12);assert.equal(after.localHabitat.organs.digestion,0);await audit(page,'local-map-and-paid-dispatch',width);
  await importFixture(page,'network');await page.locator('.local-map-inspect[data-local-inspect="meltwater"]').click();await page.locator('#local-source-meltwater').waitFor();await page.locator('[data-action="local-habitat"][data-kind="intake"][data-id="meltwater"]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.localHabitat?.nodes?.find(n=>n.id==='meltwater')?.active===true);await ready(page);const net=await saved(page),flow=getView(restoreGame(net)).localHabitat.flow;assert.equal(flow.sources.length,2);assert.ok(flow.sources.every(x=>x.extractionKgPerSecond>0));assert.ok(Math.abs(flow.sources.reduce((n,x)=>n+x.extractionKgPerSecond,0)-flow.extractionKgPerSecond)<1e-9);assert.equal(await page.locator('.local-flow-sources li').count(),2);await audit(page,'simultaneous-source-allocation',width);
  await importFixture(page,'contact');await page.locator('[data-action="choice"][data-id="attack"]').waitFor();assert.equal(await page.locator('[data-action="choice"][data-id="attack"]').isDisabled(),true);assert.match(await page.locator('[role="dialog"]').innerText(),/not prepared|Prepare/i);assert.equal((await saved(page)).paused,true);await audit(page,'unprepared-contact-pauses',width);
  await page.locator('[data-action="choice"][data-id="observe"]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.firstContact?.phase==='quiet');assert.equal((await saved(page)).firstContact.hunt.observed,true);await audit(page,'observe-returns-visitor-alive',width);
  for(const outcome of ['process','release']){
   await importFixture(page,'ambush');const beforeCapture=await saved(page);await page.locator('[data-action="choice"][data-id="attack"]').click();await page.locator('[data-action="choice"][data-id="hold"]').waitFor();const held=await saved(page);assert.equal(held.visitorCustody.state,'held');assert.equal(held.flags.visitorLost||false,false);assert.equal(held.encounterConsumption,null);assert.equal(held.localHabitat.externalInputKg,0);assert.equal(held.biomass,beforeCapture.biomass);assert.equal(held.paused,true);
   await page.locator('[data-action="choice"][data-id="hold"]').click();await pause(page);await ready(page);const beforeOutcome=await saved(page),custodyStarted=performance.now();await page.locator(`.local-custody [data-action="visitor-custody"][data-id="${outcome}"]`).click();await page.waitForFunction(expected=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.visitorCustody?.state===expected,outcome==='process'?'consumed':'released');report.latencies.push({action:`custody-${outcome}`,width,actionToSavedStateMs:performance.now()-custodyStarted});const done=await saved(page);
   if(outcome==='process'){assert.equal(done.flags.visitorLost,true);assert.equal(done.localHabitat.externalInputKg-beforeOutcome.localHabitat.externalInputKg,45);assert.ok(Math.abs(done.localHabitat.gutKg-beforeOutcome.localHabitat.gutKg-45)<1e-8);assert.equal(done.biomass,beforeOutcome.biomass);}else{assert.equal(done.flags.visitorLost||false,false);assert.equal(done.localHabitat.externalInputKg,0);assert.ok(done.actors.directorate.knownSites.includes(done.visitorCustody.siteId));}
   assert.deepEqual(restoreGame(structuredClone(done)),done);await audit(page,`held-captive-${outcome}`,width);
  }
  await context.close();
 }
 report.passed=true;
}catch(error){report.passed=false;report.failure={message:error.message,stack:error.stack};if(page)await page.screenshot({path:`${output}/failure.png`,fullPage:true}).catch(()=>{});throw error;
}finally{clearTimeout(timer);await writeFile(`${output}/result.json`,JSON.stringify(report,null,2));await browser?.close();server?.kill();}
