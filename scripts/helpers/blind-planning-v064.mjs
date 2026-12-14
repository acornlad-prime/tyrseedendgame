/** Original earned blind export, isolated UI-only branches. No fixture grants. */
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {sha256} from '../verify-gameplay-v061.mjs';
import {captureSession,ready,save,openDetails} from './comprehension-capture-v063.mjs';
export async function runBlindPlanningV064({browser,url,out,build}){
 await mkdir(out,{recursive:true});
 const dir='docs/qa/blind-play-v064/inputs',path=join(dir,'original-save.json'),raw=await readFile(path),manifest=JSON.parse(await readFile(join(dir,'manifest.json')));
 assert.equal(sha256(raw),manifest.save.sha256);
 const provenance={kind:'user-earned-blind-export',path,sha256:sha256(raw),description:manifest.provenance,assistance:[]};
 const report={provenance,sessions:[],screenshots:[],checks:[],errors:[],scopeLimits:['Defense, mobility and alien digestion were already researched in the original export. Their pre-purchase modifier quotes are covered by focused native unit tests, not replayed here.','The original export has no currently observed unowned human settlement to raid from its owned bodies. Raid comparison is covered by native quote/UI unit tests, not a new raid here.','The original export has no current automatic exports. Existing reserve controls are captured; the active-export warning is unit-tested, not claimed from these pixels.']};
 const branch=async(name,run)=>{let c;try{c=await captureSession({browser,url,out,build,name,path,provenance});await run(c);}catch(e){report.errors.push({branch:name,error:String(e.stack||e)});}finally{if(c){const r=await c.finish();report.sessions.push(r);report.screenshots.push(...r.screens);report.checks.push(...r.checks.map(x=>({branch:name,...x})));report.errors.push(...r.errors.map(error=>({branch:name,error})));}}};
 // The blind player enabled optional paths during the original run. Navigation must
 // use the primary active tab without changing that preserved preference.
 const verifyPrimaryRoute=async(c,tab,selector)=>{
  const activeTab=await c.page.locator('.navigation [aria-current="page"]').getAttribute('data-tab');
  assert.equal(activeTab,tab,'The actual active navigation destination must be the intended primary tab');
  const panel=c.page.locator(selector);assert.equal(await panel.count(),1);assert(await panel.isVisible(),'The intended primary panel must be rendered and visible');
  const original=JSON.parse(raw).deprecatedPathsEnabled,current=(await save(c.page)).deprecatedPathsEnabled;
  assert.equal(current,original,'Navigation must not change the original optional-path preference');
  const evidence={activeTab,panel:selector,panelVisible:true,originalDeprecatedPathsEnabled:original??null,currentDeprecatedPathsEnabled:current??null};
  await c.put('primary-route-'+tab,evidence);return evidence;
 };
 const selectBody=async(c,id)=>{await c.nav('body');const picker=c.page.locator('#build-site');await picker.selectOption(id);await ready(c.page);assert.equal((await save(c.page)).selectedSite,id);};
 const openGoal=async(c,id)=>{
  await c.page.locator('[data-body-tool="growth"]').click();await ready(c.page);
  await c.page.locator('#body-organ-category').selectOption('all');await ready(c.page);
  await c.page.locator('#body-organ-picker').selectOption(id);await ready(c.page);
  const quote=c.page.locator(`[data-key="quote-build:${id}"]`);await openDetails(quote);await ready(c.page);
  await c.page.locator(`[data-ui="plan-open"][data-plan-key="build:${id}"]`).click();await ready(c.page);
  const planner=c.page.locator('#goal-planner');await openDetails(planner.locator('details').first());await ready(c.page);return planner;
 };
 await branch('blind-goals',async c=>{
  await c.check('paid-work-is-not-a-second-purchase',async()=>{await selectBody(c,'city');const planner=await openGoal(c,'feeder');const header=c.page.locator('#body-status');await header.scrollIntoViewIfNeeded();await c.capture('paid-work-compact-body-goal');const compactText=await header.locator('[data-body-goal]').innerText();assert.match(compactText,/Paid work paused/);assert.doesNotMatch(compactText,/Needs\s*23\s*kg/i);await planner.scrollIntoViewIfNeeded();await c.capture('existing-paid-city-feeder');const text=await planner.innerText();assert.match(text,/Paid work (underway|paused)/);assert.match(text,/No second payment/);assert.doesNotMatch(text.split('Optional: cost of another copy')[0],/What you still need/);await selectBody(c,'ridge');const stopped=c.page.locator('.stopped-projects');await stopped.scrollIntoViewIfNeeded();await c.capture('stalled-work-names-remote-owner');const stoppedText=await stopped.innerText();assert.match(stoppedText,/Frei/);return {projectId:'p663',text,compactText,stoppedText,existingWork:true};});
  await c.check('fulfilled-goal-separates-another-copy',async()=>{await selectBody(c,'ridge');const planner=await openGoal(c,'senses');await planner.scrollIntoViewIfNeeded();await c.capture('fulfilled-senses-goal');const text=await planner.innerText();assert.match(text,/Goal fulfilled/);assert.match(text,/Optional: cost of another copy/);const repeat=planner.locator('.planning-repeat-purchase');await openDetails(repeat);await repeat.scrollIntoViewIfNeeded();await c.capture('separate-repeat-purchase');return {text,repeatText:await repeat.innerText()};});
  await c.check('wandering-transition-stays-primary',async()=>{await selectBody(c,'ridge');await openGoal(c,'senses');const select=c.page.locator('#planning-goal');assert(await select.locator('option[value="resolve:exodus"]').count());await select.selectOption('resolve:exodus');await ready(c.page);const link=c.page.locator('#goal-planner [data-tab="operations"]').first();await link.scrollIntoViewIfNeeded();await c.capture('wandering-primary-link');await link.click();await ready(c.page);await c.capture('wandering-primary-operations');const routeProof=await verifyPrimaryRoute(c,'operations','#campaign-command');return {route:'operations',routeProof};});
 });
 await branch('blind-research',async c=>{
  await c.check('remaining-research-exposes-real-payer',async()=>{await selectBody(c,'ridge');await openGoal(c,'senses');const select=c.page.locator('#planning-goal');assert(await select.locator('option[value="research:thermal_symbiosis"]').count());await select.selectOption('research:thermal_symbiosis');await ready(c.page);const planner=c.page.locator('#goal-planner');await planner.scrollIntoViewIfNeeded();await c.capture('remaining-research-modified-cost-payer');const text=await planner.innerText();assert.match(text,/143 kg/);assert.match(text,/Collins Glacier core/);assert.match(text,/Quoted research method/);await c.detail('#goal-planner .quote-local-process','research-local-account');return {key:'research:thermal_symbiosis',text,completedResearchNotReplayed:true};});
 });
 await branch('blind-continental',async c=>{
  await c.check('finite-conversion-warns-about-connected-nursery',async()=>{await selectBody(c,'ridge');await c.nav('operations');const offer=c.page.locator('.campaign-command-action').filter({has:c.page.locator('[data-action="life-hunger-swarm-convert"]')}).first();await openDetails(offer);await ready(c.page);await offer.scrollIntoViewIfNeeded();await c.capture('finite-conversion-nursery-shortfall');const text=await offer.innerText();assert.match(text,/300 kg actually converted/);assert.match(text,/cannot meet that nursery threshold/);return {text,alreadyExhaustedSource:true,noConversionCommitted:true};});
  await c.check('all-known-gates-and-reserve-policy-visible-together',async()=>{await selectBody(c,'ridge');await c.nav('operations');await c.detail('[data-key="continental-fronts-details"]','main-continental-section');const domain=c.page.locator('[data-key="domain-antarctica"]');await openDetails(domain);await ready(c.page);const checks=domain.locator('.domain-prerequisites').first();await openDetails(checks);await checks.scrollIntoViewIfNeeded();await c.capture('all-continental-prerequisites');const text=await checks.innerText();assert.match(text,/35% readiness/);assert.match(text,/selected military strength/);assert.match(text,/6,000 kg kept as the survival floor/);assert.match(text,/The circulation of a living world/);const supply=checks.locator('[data-section="territory-supply"]').first();await supply.scrollIntoViewIfNeeded();await c.capture('continental-funding-and-space');await supply.click();await ready(c.page);await c.capture('correct-gateway-reserve-policy');assert.equal((await save(c.page)).selectedSite,'ridge');return {text,noExpeditionCommitted:true};});
  await c.check('missing-same-gateway-passage-and-primary-remedy',async()=>{await selectBody(c,'city');await c.nav('operations');await c.detail('[data-key="continental-fronts-details"]','city-continental-section');const domain=c.page.locator('[data-key="domain-antarctica"]');await openDetails(domain);await ready(c.page);const checks=domain.locator('.domain-prerequisites').first();await openDetails(checks);await checks.scrollIntoViewIfNeeded();await c.capture('city-same-gateway-passage');const text=await checks.innerText();assert.match(text,/same gateway/);const link=checks.locator('[data-section="marine-transport"]').first();await link.scrollIntoViewIfNeeded();await c.capture('same-gateway-passage-details');await link.click();await ready(c.page);await c.page.locator('#marine-transport').scrollIntoViewIfNeeded();await c.capture('primary-transport-passage-remedy');const routeProof=await verifyPrimaryRoute(c,'horizons','#marine-transport');return {text,route:'horizons',routeProof,noPassageCommitted:true};});
 });
 assert.equal(sha256(await readFile(path)),manifest.save.sha256);
 await writeFile(join(out,'blind-planning-result.json'),JSON.stringify(report,null,2)+'\n');return report;
}
