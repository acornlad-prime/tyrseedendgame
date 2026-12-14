/** Isolated branches of the immutable original blind export; public UI actions only.
 * No native staging, resource grants, route edits, or fresh-campaign replay. */
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {sha256} from '../verify-gameplay-v061.mjs';
import {captureSession,ready,save,openDetails} from './comprehension-capture-v063.mjs';
import {verifyMarinePreparationWait} from './blind-wait-v064.mjs';

export async function runBlindTravelV064({browser,url,out,build}){
 await mkdir(out,{recursive:true});
 const dir='docs/qa/blind-play-v064/inputs',path=join(dir,'original-save.json');
 const manifest=JSON.parse(await readFile(join(dir,'manifest.json'))),raw=await readFile(path);
 assert.equal(sha256(raw),manifest.save.sha256,'Original blind export must remain immutable');
 const provenance={kind:'user-earned-blind-export',path,sha256:sha256(raw),description:manifest.provenance,assistance:[]};
 const report={provenance,sessions:[],screenshots:[],text:[],actions:[],checks:[],errors:[]};
 const branch=async(name,run)=>{
  let c;try{c=await captureSession({browser,url,out,build,name,path,provenance});await run(c);}
  catch(error){report.errors.push({branch:name,error:String(error.stack||error)});}
  finally{if(c){const r=await c.finish();report.sessions.push(r);report.screenshots.push(...r.screens);report.text.push(...r.screens.map(s=>s.data));report.checks.push(...r.checks.map(x=>({branch:name,...x})));report.errors.push(...r.errors.map(error=>({branch:name,error})));}}
 };
 const action=async(c,label,locator,fn)=>{
  const before=await save(c.page);await openDetails(locator);await locator.scrollIntoViewIfNeeded();
  await c.capture(label+'-before');await (fn?fn(locator):locator.click());await ready(c.page);
  const after=await save(c.page);report.actions.push({branch:c.report.name,label,beforeSha256:sha256(JSON.stringify(before)),afterSha256:sha256(JSON.stringify(after)),beforeElapsed:before.elapsed,afterElapsed:after.elapsed,afterPath:await c.put(label+'-after-state',after)});return after;
 };
 const selectPlace=async(c,id)=>{await c.nav('map');const select=c.page.locator('#territory-site');assert(await select.locator(`option[value="${id}"]`).count(),`Actual Territory place ${id} must be available`);await select.selectOption(id);await ready(c.page);assert.equal((await save(c.page)).selectedSite,id);};
 const chooseGroup=async(c,id)=>{const picker=c.page.locator('#territory-inspection-group');if(await picker.count()){assert(await picker.locator(`option[value="${id}"]`).count(),`Formation ${id} must be offered`);await picker.selectOption(id);await ready(c.page);}const card=c.page.locator(`[data-key="context-group-${id}"]`);await openDetails(card);await card.scrollIntoViewIfNeeded();return card;};
 await branch('blind-walking',async c=>{
  await c.check('return-provisions-before-departure',async()=>{
   await selectPlace(c,'city');const card=await chooseGroup(c,'g47');const text=await card.innerText();await c.capture('underprovisioned-return-warning');assert.match(text,/One-way provisions only/);assert.match(text,/starting a return currently requires/);assert.match(text,/no extra food is loaded/);
   return {groupId:'g47',actualCarriedReserve:(await save(c.page)).forces.groups.find(g=>g.id==='g47').biomass,text,committed:false};
  });
  await c.check('own-scout-visible-after-real-departure',async()=>{
   await selectPlace(c,'ridge');let card=await chooseGroup(c,'g1');const route=card.locator('[data-group-route="g1"]');await route.selectOption('quarry');await ready(c.page);card=c.page.locator('[data-key="context-group-g1"]');
   const after=await action(c,'scout-departure',card.locator('[data-action="group-move"]'));const g=after.forces.groups.find(g=>g.id==='g1');assert.equal(g.location.kind,'travel');assert.equal(g.location.to,'quarry');assert(after.paused,'Capture this exact commanded departure before further time advances');
   await c.capture('travelling-in-territory');assert.match(await c.page.locator('[data-key="context-group-g1"]').innerText(),/travelling reserve/);
   await c.nav('operations');const filter=c.page.locator('#force-filter');await openDetails(filter);await filter.selectOption('travel');await ready(c.page);const force=c.page.locator('[data-key="force-g1"]');assert.equal(await force.count(),1);await force.scrollIntoViewIfNeeded();await c.capture('travelling-in-operations');const text=await force.innerText();assert.match(text,/Farwalker/);assert.match(text,/travell|passage|→/i);
   return {groupId:'g1',destination:'quarry',nativeLocation:g.location,arrivalNotClaimed:true};
  });
 });
 await branch('blind-marine',async c=>{
  await c.check('primary-transport-existing-receipts-and-fleet-patterns',async()=>{
   await selectPlace(c,'ridge');await c.nav('horizons');await c.capture('primary-transport-first-view');const panel=c.page.locator('#marine-transport');assert.equal(await panel.count(),1);await panel.scrollIntoViewIfNeeded();await c.capture('existing-marine-status');assert.match(await panel.innerText(),/Santa Cruz/);assert.match(await panel.innerText(),/landed/);
   await c.detail('[data-key="fleet-current-command"]','fleet-selected-design');await c.detail('#fleet-construction','named-fleet-prerequisites');const body=await c.page.locator('body').innerText();assert.doesNotMatch(body,/closed_ecologies|ark_design|void_adaptation/);assert.match(body,/operational/);
   return {primaryRoute:'horizons',legacyEnabled:(await save(c.page)).deprecatedPathsEnabled===true,existingPassages:(await save(c.page)).hungerMarine.passages.map(j=>({id:j.id,status:j.status,cargo:j.cargo}))};
  });
  await c.check('paid-preparation-stops-before-sea-arrival',async()=>{
   await selectPlace(c,'ridge');await c.nav('horizons');let scoutId='g1';
   const offers=()=>c.page.locator('#marine-transport [data-action="life-hunger-marine-passage"]');
   const findOffer=async id=>(await offers().evaluateAll(es=>es.map(e=>({payload:e.dataset.lifePayload,disabled:e.disabled})))).find(o=>{const p=JSON.parse(o.payload);return p.groupId===id&&p.targetId==='uplands';});
   let offered=await findOffer(scoutId);assert(offered,'Original scout must have a visible quoted passage');
   let capacityRemedy=null;
   if(offered.disabled){
    const quoted=offers().locator('xpath=..').filter({hasText:'g1'}).first();await openDetails(quoted);await quoted.scrollIntoViewIfNeeded();const blockerText=await quoted.innerText();await c.capture('original-scout-capacity-blocker');assert.match(blockerText,/load weighs.*maintained transport carries/s,'Only the observed capacity blocker permits this bounded remedy');
    await selectPlace(c,'ridge');const original=await save(c.page),grow=c.page.locator('[data-action="creature"][data-id="scout"][data-site="ridge"]').first();assert(await grow.count(),'Existing paid Farwalker growth control required');assert(!(await grow.isDisabled()),'Do not bypass the native growth quote');
    const growing=await action(c,'grow-paid-lighter-scout',grow),project=growing.projects.find(p=>p.kind==='creature'&&p.target==='scout'&&!original.projects.some(q=>q.id===p.id));assert(project);assert.equal(project.cost,40);assert.equal(project.siteId,'ridge');
    await c.nav('body');const select=c.page.locator('#wait-project');await openDetails(select);await select.selectOption('project:'+project.id);await ready(c.page);await action(c,'wait-for-paid-scout',c.page.locator('[data-ui="wait-start"]'));
    await c.page.waitForFunction(id=>{const s=JSON.parse(localStorage.getItem('the-long-hunger:v1')||'null');return s&&(!s.projects.some(p=>p.id===id)||s.event||s.ending||s.lifeStory?.pending);},project.id,{timeout:120000});await ready(c.page);let grown=await save(c.page);assert(!grown.projects.some(p=>p.id===project.id),'Stop at a real interruption instead of selecting its answer');assert(grown.paused);await c.capture('paid-scout-growth-complete');
    let scout=grown.forces.groups.find(g=>g.actorId==='player'&&g.formId==='scout'&&g.location.kind==='site'&&g.location.siteId==='ridge'&&!original.forces.groups.some(q=>q.id===g.id));
    if(!scout){
     const merged=grown.forces.groups.find(g=>g.id==='g1');assert(merged.capital.length>original.forces.groups.find(g=>g.id==='g1').capital.length,'Paid body must exist before splitting');
     await c.nav('operations');const filter=c.page.locator('#force-filter');await openDetails(filter);await filter.selectOption('all');await ready(c.page);const card=c.page.locator('[data-key="force-g1"]');await openDetails(card);await card.locator('#split-g1').fill('1');
     const separated=await action(c,'split-one-actual-paid-scout',card.locator('[data-action="group-split"]'));scout=separated.forces.groups.find(g=>g.actorId==='player'&&g.formId==='scout'&&g.location.siteId==='ridge'&&!grown.forces.groups.some(q=>q.id===g.id));assert(scout,'Split must return an actual new formation');grown=separated;
    }
    scoutId=scout.id;capacityRemedy={originalBlocker:blockerText,projectId:project.id,paidCost:project.cost,nativeDuration:project.duration,groupId:scoutId,bodyCapital:scout.capital,carriedReserve:scout.biomass,statePath:await c.put('actual-paid-lighter-scout',grown),assistance:[]};
    await selectPlace(c,'ridge');await c.nav('horizons');offered=await findOffer(scoutId);
   }
   assert(offered&&!offered.disabled,'The actual smaller scout still needs an enabled paid passage quote');
   const actual=offers();const offeredRows=await actual.evaluateAll(es=>es.map(e=>e.dataset.lifePayload));const selected=actual.nth(offeredRows.indexOf(offered.payload));const before=await save(c.page);const after=await action(c,'reserve-real-sea-passage',selected);const passage=after.hungerMarine.passages.find(j=>!before.hungerMarine.passages.some(x=>x.id===j.id));assert(passage);assert.equal(passage.status,'preparing');assert.equal(passage.groupId,scoutId);assert.equal(passage.targetId,'uplands');
   const card=c.page.locator(`[data-key="${passage.id}"]`);await card.scrollIntoViewIfNeeded();await c.capture('paid-preparation');assert.match(await card.innerText(),/it is not arrival/);
   const waitEvidence=await verifyMarinePreparationWait(c,passage.id);report.actions.push({branch:c.report.name,label:'wait-for-preparation',...waitEvidence});const terminal=await save(c.page);const arrived=terminal.hungerMarine.passages.find(j=>j.id===passage.id);assert.equal(arrived.status,'travelling');assert.equal(arrived.deliveredAt,null);assert(terminal.paused);
   await c.nav('horizons');await c.page.locator(`[data-key="${passage.id}"]`).scrollIntoViewIfNeeded();await c.capture('actual-sea-journey-primary-transport');const text=await c.page.locator(`[data-key="${passage.id}"]`).innerText();assert.match(text,/still in transit/);assert.match(text,/travelling/);assert.equal((await save(c.page)).hungerMarine.passages.find(j=>j.id===passage.id).targetId,'uplands');
   return {capacityRemedy,passageId:passage.id,targetId:passage.targetId,cost:passage.cost,preparationSeconds:passage.duration,seaDuration:passage.travelDuration,terminalStatus:arrived.status,terminalCargo:arrived.cargo,waitEvidence,terminalPath:await c.put('verified-active-sea-passage',terminal),arrivalNotClaimed:true,assistance:[]};
  });
 });
 assert.equal(sha256(await readFile(path)),manifest.save.sha256,'Original input unchanged after captures');
 await writeFile(join(out,'blind-travel-result.json'),JSON.stringify(report,null,2)+'\n');return report;
}
