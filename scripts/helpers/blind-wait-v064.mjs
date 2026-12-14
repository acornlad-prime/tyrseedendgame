/** Visible bounded-wait checks. Each input is a separate branch; this helper
 * never launches a browser, completes a campaign or selects unknown decisions. */
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {sha256} from '../verify-gameplay-v061.mjs';
import {captureSession,ready,save,openDetails} from './comprehension-capture-v063.mjs';
import {createGame,restoreGame,act} from '../../src/engine.js';

const header=page=>page.locator('.top-time span').first().innerText();
const pause=page=>page.locator('.time-controls [data-action="pause"]');
const summary=s=>({elapsed:s.elapsed,paused:s.paused,speed:s.speed,event:s.event?.id||null,advance:s.advanceUntil});
async function conditionPanel(c){
 await c.nav('body');const disclosure=c.page.locator('[data-key="advance-until-controls"]');
 await openDetails(disclosure);await ready(c.page);const panel=disclosure.locator('.advance-until');await panel.scrollIntoViewIfNeeded();return panel;
}
async function verifyStillPaused(c,label){
 const before=await save(c.page);assert.equal(before.paused,true);
 await c.page.waitForTimeout(750);const after=await save(c.page);
 assert.equal(after.elapsed,before.elapsed,'No unrequested ordinary-clock restart');assert.equal(after.paused,true);assert.equal(after.speed,before.speed);
 return {before:summary(before),after:summary(after),path:await c.put(label,after)};
}

// Shared with blind-travel-v064: called once after that branch's real public
// paid departure. It stops at preparation, not the subsequent sea crossing.
export async function verifyMarinePreparationWait(c,passageId){
 const initial=await save(c.page),paid=initial.hungerMarine.passages.find(p=>p.id===passageId);
 assert.equal(paid?.status,'preparing');assert.equal(paid.deliveredAt,null);
 await c.nav('body');const select=c.page.locator('#wait-project');await openDetails(select);
 const ref='hunger:'+passageId;assert(await select.locator(`option[value="${ref}"]`).count(),'The actual paid preparation must be selectable');
 await select.selectOption(ref);await ready(c.page);const button=c.page.locator(`[data-ui="wait-start"][data-wait-ref="${ref}"]`);
 await button.scrollIntoViewIfNeeded();const before=await save(c.page);await c.capture('marine-preparation-wait-before');await button.click();
 await c.page.waitForFunction(()=>document.querySelector('.time-controls [data-action="pause"]')?.getAttribute('aria-label')==='Stop waiting');
 const runningHeader=await header(c.page);assert.match(runningHeader,/ADVANCING SELECTED WORK/);await c.capture('marine-preparation-wait-running');
 await c.page.waitForFunction(id=>{const s=JSON.parse(localStorage.getItem('the-long-hunger:v1')||'null'),p=s?.hungerMarine?.passages?.find(x=>x.id===id);return p?.status!=='preparing'||s?.event||s?.ending||s?.lifeStory?.pending;},passageId,{timeout:120000});
 await ready(c.page);const after=await save(c.page),passage=after.hungerMarine.passages.find(p=>p.id===passageId);
 assert.equal(passage.status,'travelling','Stop for an unexpected decision or blockage rather than choosing or retrying it');assert.equal(after.paused,true);assert.equal(passage.deliveredAt,null);assert.equal(passage.progress,passage.duration);assert.equal(passage.cargo,paid.cargo);
 const g=after.forces.groups.find(g=>g.id===passage.groupId);assert.equal(g.location.kind,'travel');assert.equal(g.location.progress,0,'Preparation must not silently advance any paid sea-travel time');
 assert.match(await header(c.page),/TIME SUSPENDED/);assert.equal(await pause(c.page).getAttribute('aria-label'),'Resume');
 const notice=c.page.locator('.stopped-projects').filter({hasText:'Preparation finished'});assert.match(await notice.innerText(),/sea journey is still travelling/);await notice.scrollIntoViewIfNeeded();await c.capture('marine-preparation-finished-travel-remains');
 const still=await verifyStillPaused(c,'marine-preparation-still-paused');
 return {action:{action:'wait-project',id:ref},before:summary(before),after:summary(after),beforePath:await c.put('marine-preparation-wait-before-state',before),afterPath:await c.put('marine-preparation-wait-after-state',after),runningHeader,passage,actualGroup:g,still,arrivalClaimed:false};
}

export function authoredWaitDecisionInput(){
 const s=createGame('hollow',{scenarioId:'sheltered-branches'});
 // Three authored roots make the existing native echo due. No resources or
 // roots are granted after this separately labelled diagnostic input loads.
 s.flags={encounter:true,pactOffered:true};
 for(const id of ['hollow','marsh','quarry'])Object.assign(s.sites.find(t=>t.id===id),{owned:true,discovered:true,biomass:100});
 assert(act(s,'speed',{value:10}).ok);s.paused=true;
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);return s;
}
export function authoredPolicyWaitInput(){
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=2;s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;
 s.sites.find(t=>t.id==='hollow').biomass=1000;
 const paid=act(s,'life-hunger-policy-strategy',{id:'conversion',sourceId:'hollow'});assert(paid.ok,paid.message);s.paused=true;
 assert.equal(s.hungerSovereignty.pending.cost,160);assert.equal(s.hungerSovereignty.pending.progress,0);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);return s;
}
export async function runBlindWaitV064({browser,url,out,build}){
 await mkdir(out,{recursive:true});
 const dir='docs/qa/blind-play-v064/inputs',original=join(dir,'original-save.json'),manifest=JSON.parse(await readFile(join(dir,'manifest.json'))),bytes=await readFile(original);
 assert.equal(sha256(bytes),manifest.save.sha256,'Never mutate or silently substitute the blind export');
 const report={sessions:[],screenshots:[],text:[],checks:[],errors:[],marinePreparation:{executedHere:false,sharedHelper:'verifyMarinePreparationWait',invokedBy:'runBlindTravelV064',reason:'One actual paid passage is shared with the travel scenario; do not duplicate it.'}};
 const branch=async(name,path,provenance,run)=>{
  let c;try{c=await captureSession({browser,url,out,build,name,path,provenance});await run(c);}
  catch(error){report.errors.push({branch:name,error:String(error.stack||error)});}
  finally{if(c){const result=await c.finish();report.sessions.push(result);report.screenshots.push(...result.screens);report.text.push(...result.screens.map(s=>s.data));report.checks.push(...result.checks.map(x=>({branch:name,...x})));report.errors.push(...result.errors.map(error=>({branch:name,error})));}}
 };
 await branch('blind-saved-wait',original,{kind:'user-earned-blind-export',path:original,sha256:sha256(bytes),assistance:[],scope:'Only the already saved condition is resumed and explicitly paused; no original bytes change.'},async c=>{
  await c.check('saved-condition-and-previous-result-are-distinct',async()=>{
   const s=await save(c.page);assert(s.advanceUntil.active&&s.advanceUntil.last);assert.notEqual(s.advanceUntil.active.ref,s.advanceUntil.last.condition.ref);
   const panel=await conditionPanel(c),current=panel.locator('.advance-until-current'),previous=panel.locator('.advance-until-summary');
   assert.match(await current.innerText(),/Saved condition · paused/);assert((await current.innerText()).includes(s.advanceUntil.active.name));assert((await previous.locator('summary').innerText()).includes(s.advanceUntil.last.condition.name));assert.equal(await previous.evaluate(e=>e.open),false);
   await c.capture('saved-current-and-previous-separated');await previous.locator('summary').click();await c.capture('previous-result-labelled-and-dated');
   assert.match(await previous.innerText(),/Why it stopped:/);assert.match(await previous.innerText(),/past interval, not the condition above/);
   return {current:summary(s),currentText:await current.innerText(),previousText:await previous.innerText()};
  });
  await c.check('visible-bounded-clock-and-explicit-pause',async()=>{
   const panel=await conditionPanel(c),before=await save(c.page);await panel.locator('[data-advance-until-resume]').click();
   await c.page.waitForFunction(()=>document.querySelector('.time-controls [data-action="pause"]')?.getAttribute('aria-label')==='Pause bounded advance');
   const activeHeader=await header(c.page);assert.match(activeHeader,/ADVANCING TO CHOSEN CONDITION/);await c.capture('bounded-header-running');
   await c.page.waitForFunction(elapsed=>{const text=document.querySelector('.top-time span:last-child')?.textContent||'',parts=text.split(':').map(Number);return parts[0]*60+parts[1]>Math.floor(elapsed);},before.elapsed,{timeout:30000});
   await pause(c.page).click();await ready(c.page);const after=await save(c.page);assert(after.elapsed>before.elapsed);assert.equal(after.paused,true);assert.equal(after.advanceUntil.active.ref,before.advanceUntil.active.ref);assert.equal(after.advanceUntil.active.startedAt,before.advanceUntil.active.startedAt);assert.deepEqual(after.advanceUntil.last,before.advanceUntil.last);
   assert.equal(await pause(c.page).getAttribute('aria-label'),'Resume');await c.capture('bounded-explicitly-paused');
   return {before:summary(before),after:summary(after),activeHeader,still:await verifyStillPaused(c,'bounded-no-hidden-restart')};
  });
 });
 const authored=authoredWaitDecisionInput(),authoredPath=join(out,'authored-echo-wait-input.json');await writeFile(authoredPath,JSON.stringify(authored));
 await branch('authored-wait-decision',authoredPath,{kind:'authored-diagnostic-boundary',scenario:'sheltered-branches',authored:['Three owned/discovered roots each with 100 kg','Existing encounter and pact flags suppress unrelated offers','Speed 10x; paused at elapsed 0'],notEarned:true,scope:'Existing native echo must open after an actual bounded quarter-step. Only its known listen choice is selected.'},async c=>{
  await c.check('bounded-modal-resolution-keeps-clock-paused',async()=>{
   const panel=await conditionPanel(c),before=await save(c.page);assert.equal(before.elapsed,0);assert.equal(before.speed,10);
   await panel.locator('[data-advance-until-target]').selectOption('observed-threat');await panel.locator('[data-advance-until-limit]').fill('4');await panel.locator('[data-advance-until-start]').click();await ready(c.page);await c.capture('authored-bounded-condition-review');
   await panel.locator('[data-advance-until-commit]').click();await c.page.locator('[role="dialog"]').filter({hasText:'You were planted.'}).waitFor({state:'visible'});
   const interrupted=await save(c.page);assert.equal(interrupted.event.id,'echo');assert.equal(interrupted.elapsed,.25);assert.equal(interrupted.advanceUntil.last.status,'decision');assert.equal(interrupted.paused,true);await c.capture('authored-native-decision-interruption');
   await c.page.locator('[role="dialog"] [data-action="choice"][data-id="listen"]').click();await ready(c.page);
   const after=await save(c.page);assert.equal(after.event,null);assert.equal(after.paused,true);assert.equal(after.elapsed,.25);assert.equal(after.speed,10);await c.capture('authored-decision-resolved-still-paused');
   return {action:{choice:'listen',expectedEvent:'echo'},before:summary(before),interrupted:summary(interrupted),after:summary(after),still:await verifyStillPaused(c,'authored-decision-no-realtime-debt')};
  });
 });
 const policy=authoredPolicyWaitInput(),policyPath=join(out,'authored-policy-wait-input.json');await writeFile(policyPath,JSON.stringify(policy));
 await branch('authored-paid-policy-work',policyPath,{kind:'authored-diagnostic-boundary',notEarned:true,authored:['Adult Act 2 source with 1000 kg','Known unrelated encounter flags; no hostile response'],nativePaidCommand:{action:'life-hunger-policy-strategy',id:'conversion',sourceId:'hollow',cost:160},scope:'Paid pending transition at zero native progress. Browser capture verifies known work and selected wait without adding time or payment.'},async c=>{
  await c.check('paid-policy-in-known-work-and-selected-wait',async()=>{
   await c.nav('body');const before=await save(c.page),p=before.hungerSovereignty.pending,ref='policy:'+p.id;
   const row=c.page.locator(`[data-key="known-work-${ref}"]`);await row.scrollIntoViewIfNeeded();assert.match(await row.innerText(),/Total conversion transition/);assert.match(await row.innerText(),/160 kg committed/);assert.match(await row.innerText(),/0 \/ 120 supplied seconds/);
   const button=row.locator('[data-action="wait-project"]');assert.equal(await button.isDisabled(),false);assert.equal(JSON.parse(await button.getAttribute('data-life-payload')).id,ref);
   assert.match(await c.page.locator(`#wait-project option[value="${ref}"]`).innerText(),/Total conversion/);await c.capture('paid-total-conversion-known-work');
   const after=await save(c.page);assert.equal(after.elapsed,before.elapsed);assert.deepEqual(after.hungerSovereignty,before.hungerSovereignty);return {ref,cost:p.cost,progress:p.progress,duration:p.duration,waitAvailable:true,nativeStateUnchanged:true,afterPath:await c.put('paid-policy-visible-state',after)};
  });
 });
 assert.equal(sha256(await readFile(original)),manifest.save.sha256);await writeFile(join(out,'blind-wait-v064-result.json'),JSON.stringify(report,null,2)+'\n');return report;
}
