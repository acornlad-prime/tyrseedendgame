import {validateInterlockingCheckpointCompatibility} from './interlocking-checkpoint-compatibility.mjs';
// Immutable authored UI checkpoints; no campaign construction during acceptance.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame,act,quoteSwarmRaid,quoteSwarmRaidProcessing} from '../../src/engine.js';
const stateHash=state=>createHash('sha256').update(JSON.stringify(state)).digest('hex');
export function restoreSwarmWarfareBrowserFixture(original,id=original.id){
 assert.equal(stateHash(original.state),original.stateSha256, 'Original warfare fixture checksum');
 const state=restoreGame(structuredClone(original.state));
 const owners=validateInterlockingCheckpointCompatibility(original.state,state);
 assert.deepEqual(restoreGame(structuredClone(state)),state, id+': current native import must be exact');
 const f={...original,state,compatibility:{sourceStateSha256:original.stateSha256,restoredStateSha256:stateHash(state),additions:owners,method:'Explicit strict checkpoint compatibility; original fixture bytes unchanged'}};
 assert.equal(state.paused,true);assert.equal(state.event,null);assert.equal(state.lifeStory.pending,null);
 const quote=id==='clearance'?act(structuredClone(state),f.action,f.payload):(id==='before'?quoteSwarmRaid:quoteSwarmRaidProcessing)(state,f.payload);
 assert(quote.ok, id+': '+quote.reason);
 return f;
}
export function loadSwarmWarfareBrowserFixtures(){
 return Object.fromEntries(['before','held','clearance'].map(id=>{
  const file=new URL('../../tests/fixtures/swarm-warfare-v1/'+id+'.json.gz.b64',import.meta.url);
  const original=JSON.parse(gunzipSync(Buffer.from(readFileSync(file,'utf8').trim(),'base64')));
  return [id,restoreSwarmWarfareBrowserFixture(original,id)];
 }));
}
export function expectedSwarmWarfareAction(f,action=f.action,payload=f.payload){
 const s=structuredClone(f.state),r=act(s,action,payload);assert(r.ok,r.message||r.reason);return s;
}
export async function swarmWarfareInterface(page,width,h){
 const {fixtures,importMemory,exportMemory,reloadAndCompare,openDetails,revealControl,settings,waitForWorldReport,output}=h;
 const navigate=async()=>{
  await page.locator('nav [data-tab="life"]').click();
  const jump=page.locator('[data-scroll-target="life-interlocking-approaches"]');
  if(await jump.count())await jump.click();
  const panel=page.locator('[data-key="swarm-raids"]');await panel.waitFor({state:'attached'});
  for(const parent of await panel.locator('xpath=ancestor::details').all())await openDetails(parent);
  return panel;
 };
 const confirm=async(button,accept,pattern)=>{
  await revealControl(button);const pending=page.waitForEvent('dialog'),click=button.click(),dialog=await pending;
  assert.match(dialog.message(),pattern);if(accept)await dialog.accept();else await dialog.dismiss();await click;
 };
 for(const id of ['before','held']){
  const f=fixtures[id];await importMemory(page,`${output}/prepared-warfare-${id}.json`);
  let panel=await navigate(),button,fillRaid=async()=>{};
  if(id==='before'){
   const form=panel.locator('[data-swarm-raid="hollow"]');
   await openDetails(panel.locator('[data-key="raid-source:hollow"]'));
   fillRaid=async()=>{
   await form.locator('[name="target"]').selectOption(f.payload.siteId);
   for(const group of f.payload.groupIds)await form.locator(`input[name="group"][value="${group}"]`).check();
   await form.locator('[name="count"]').fill(String(f.payload.count));await form.locator('[name="support"]').fill(String(f.payload.support));
   await form.locator('[name="withdrawAt"]').fill(String(f.payload.withdrawAt));
   await form.locator('[name="processingMode"]').selectOption('center');
   };await fillRaid();
   button=form.getByRole('button',{name:'Review supplied raid',exact:true});
  }else{
   assert.match(await panel.innerText(),/60 alive in custody/);
   button=panel.getByRole('button',{name:'Review captive processing',exact:true});
  }
  const warning=id==='before'?/Capturing people gives no immediate biomass/:/Completed processing kills those people irreversibly/;
  await confirm(button,false,warning);
  assert.deepEqual(await exportMemory(page,`warfare-${id}-declined-${width}`),f.state,'Declining review spends nothing');
  await navigate();await revealControl(button);await fillRaid();await confirm(button,true,warning);
  let expected=expectedSwarmWarfareAction(f),saved=await exportMemory(page,`warfare-${id}-accepted-${width}`);
  assert.deepEqual(saved,expected,'Visible review executes exactly its native paid command');
  panel=await navigate();
  if(id==='held'){
   assert.match(await panel.innerText(),/processing/);
   await confirm(panel.getByRole('button',{name:'Stop processing; retain living custody',exact:true}),true,/living captives remain where they are/i);
   expected=expectedSwarmWarfareAction({state:expected},'swarm-raid-stop',{raidId:f.payload.raidId});
   saved=await exportMemory(page,`warfare-processing-stopped-${width}`);assert.deepEqual(saved,expected);
   assert.equal(saved.swarmRaids.records.find(r=>r.id===f.payload.raidId).remaining,60);
  }
  await reloadAndCompare(page,`warfare-${id}-${width}`,saved);await navigate();
  await page.screenshot({path:`${output}/warfare-${id}-${width}.png`,fullPage:true});
 }
 // One short public diagnostics capture per viewport, with real new controls
 // rendered. It is observation, not a latency gate or enough inputs for p95.
 await settings(page);
 await openDetails(page.locator('details:has(> summary:text-is("Responsiveness diagnostics"))'));
 const started=performance.now();await page.getByRole('button',{name:'Measure next 10 seconds',exact:true}).click();
 await page.getByRole('button',{name:'Close settings',exact:true}).click();
 for(const tab of ['body','life','body','life']){
  await page.locator(`nav [data-tab="${tab}"]`).click();await waitForWorldReport(page);
 }
 const shown=await navigate();assert(await shown.getByRole('button',{name:'Review captive processing',exact:true}).isVisible());
 await settings(page);await openDetails(page.locator('details:has(> summary:text-is("Responsiveness diagnostics"))'));
 const report=page.locator('#ui-response-report');
 await report.filter({hasText:'Capture complete:'}).waitFor({timeout:15000});
 const text=await report.innerText();assert.match(text,/short sample, not a responsiveness pass/);
 writeFileSync(`${output}/warfare-response-${width}.json`,JSON.stringify({width,scope:'Four scripted page requests over rendered raid/captive controls; simulation remains paused. Sparse observational browser sample, no responsiveness threshold assertion.',scriptedWallMs:performance.now()-started,scriptedWallClockIsInputLatency:false,physicalScreenLatencyMeasured:false,report:text},null,2));
 await page.getByRole('button',{name:'Close settings',exact:true}).click();

 // Actual native human damage, then lawful player-funded repair. No human order
 // is exposed as a player action, and no regrowth completion is fabricated.
 const damage=fixtures.clearance;await importMemory(page,`${output}/prepared-warfare-clearance.json`);
 const ruinsPage=async()=>{
  await page.locator('nav [data-tab="map"]').click();
  await page.locator('[data-scroll-target="territory-conflict-ruins"]').click();
  const ruins=page.getByRole('region',{name:'Finite ruins and recovery',exact:true});await ruins.waitFor({state:'attached'});
  for(const parent of await ruins.locator('xpath=ancestor::details').all())await openDetails(parent);return ruins;
 };
 let ruins=await ruinsPage();
 const restore=ruins.locator('[data-action="life-conflict-restore"]').filter({hasText:'Restore this exact organ'});
 const matching=[];for(const button of await restore.all())if(JSON.parse(await button.getAttribute('data-life-payload')).id==='lr34')matching.push(button);
 assert.equal(matching.length,1);const feeder=matching[0].locator('xpath=ancestor::article');
 assert.match(await feeder.innerText(),/Still retained\s+4 kg/);assert.match(await feeder.innerText(),/Irreversible loss\s+36 kg/);
 const collector=ruins.locator('article').filter({has:page.getByRole('heading',{name:/^collector ·/})});
 assert.match(await collector.innerText(),/Still retained\s+3 kg/);assert.match(await collector.innerText(),/Irreversible loss\s+27 kg/);
 assert.match(await feeder.innerText(),/Processing costs.*replacement tissue requires/);
 assert(await matching[0].isEnabled());await matching[0].click();
 const restored=await exportMemory(page,`warfare-clearance-repair-${width}`);assert.deepEqual(restored,expectedSwarmWarfareAction(damage));
 assert.equal(restored.sites.find(t=>t.id==='hollow').organs.feeder,0,'Paying starts work; it does not instantly replace the lost organ');
 await reloadAndCompare(page,`warfare-clearance-repair-${width}`,restored);await ruinsPage();
 await page.screenshot({path:`${output}/warfare-clearance-repair-${width}.png`,fullPage:true});

}
