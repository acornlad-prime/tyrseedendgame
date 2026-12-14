import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {load,ready,save} from './rewrite-usability-v061.mjs';
import {sha256,replay} from '../verify-gameplay-v061.mjs';

// One real bounded UI continuation of the immutable input. No restored safe world,
// resource assistance, forced arrival, hidden-step change or discarded strike.
export async function runComprehensionArrivalV062({browser,url,out,fixture}){
 const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(12000);
 const r={kind:'native-fleet-arrival-ui',complete:false,demonstrated:false,commands:[],artifacts:[],provenance:fixture.provenance,inputSourcePath:fixture.path,budgetGameSeconds:35,scope:'Arrival/unload are native outcomes, not guaranteed. Current stock also changes through feeding, upkeep and other transfers.'};
 const put=async(name,value)=>{const path='arrival-'+name+'.json',bytes=JSON.stringify(value);await writeFile(join(out,path),bytes);r.artifacts.push({path,sha256:sha256(bytes)});return path;};
 const capture=async(name,focus)=>{await page.evaluate(()=>window.scrollTo(0,0));await page.evaluate(()=>document.fonts.ready);const path='arrival-'+name+'.png';await page.screenshot({path:join(out,path)});r.artifacts.push({path,sha256:sha256(await readFile(join(out,path)))});await put(name+'-screen',await page.evaluate(()=>({text:document.body.innerText,documentHeight:document.documentElement.scrollHeight,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1,controls:[...document.querySelectorAll('button,input,select,summary')].filter(e=>e.getClientRects().length).map(e=>({text:e.innerText||e.getAttribute('aria-label'),dataset:{...e.dataset},value:e.value,disabled:e.disabled}))})));if(focus&&await focus.count()){await focus.scrollIntoViewIfNeeded();const detail='arrival-'+name+'-detail.png';await page.screenshot({path:join(out,detail)});r.artifacts.push({path:detail,sha256:sha256(await readFile(join(out,detail)))});}};
 try{
  r.inputPath=await put('input',fixture.state);await load(page,url,join(out,r.inputPath));await page.locator('.navigation [data-tab="horizons"]').click();await ready(page);
  const initial=await save(page),vessel=initial.fleet.vessels.filter(v=>v.controllerId==='player'&&v.body.voyage).sort((a,b)=>(a.body.voyage.duration-a.body.voyage.progress)-(b.body.voyage.duration-b.body.voyage.progress))[0];assert(vessel,'Real travelling vessel required');r.vesselId=vessel.id;r.vesselName=vessel.name;r.destinationId=vessel.body.voyage.to;
  const oldIds=initial.fleet.history.map(h=>h.id),orderBefore=initial.fleet.orders.find(o=>o.vesselId===vessel.id);r.before={elapsed:initial.elapsed,delivered:orderBefore?.delivered??null,destinationStock:initial.sites.find(s=>s.id===r.destinationId)?.biomass};
  await capture('before',page.locator(`.manifest-item[data-key="${vessel.id}"]`));
  const control=async(selector,action,payload={})=>{const at=await page.locator(selector).evaluate(b=>{document.querySelector('.saved[data-ui="save"]').click();const s=JSON.parse(localStorage.getItem('the-long-hunger:v1'));b.click();return s.elapsed;});r.commands.push({at,action,payload});};
  await control('[data-action="speed"][data-value="10"]','speed',{value:10});await control('.time-controls [data-action="pause"]','pause');
  // Public Save and Pause controls only. Polling is not a throughput measurement.
  const stop=await page.waitForFunction(({start,oldIds,vesselId,budget})=>{
   document.querySelector('.saved[data-ui="save"]').click();const s=JSON.parse(localStorage.getItem('the-long-hunger:v1')),history=s.fleet.history.filter(h=>!oldIds.includes(h.id)&&h.vesselId===vesselId),done=history.some(h=>h.kind==='arrived')&&history.some(h=>h.kind==='unloaded');
   if(!done&&s.elapsed-start<budget&&!s.paused&&!s.event&&!s.ending&&!s.lifeStory?.pending)return false;
   const pause=!s.paused;if(pause)document.querySelector('.time-controls [data-action="pause"]').click();return {at:s.elapsed,pause,reason:done?'actual-arrival-and-unload':s.paused||s.event||s.ending||s.lifeStory?.pending?'native-interruption':'bounded-budget'};
  },{start:initial.elapsed,oldIds,vesselId:vessel.id,budget:r.budgetGameSeconds},{polling:150,timeout:20000});
  r.stop=await stop.jsonValue();if(r.stop.pause)r.commands.push({at:r.stop.at,action:'pause',payload:{}});await ready(page);const terminal=await save(page);r.terminalPath=await put('terminal',terminal);replay(fixture.state,r.commands,terminal);r.replayVerified=true;
  const history=terminal.fleet.history.filter(h=>!oldIds.includes(h.id)&&h.vesselId===vessel.id);r.events=history;r.after={elapsed:terminal.elapsed,delivered:terminal.fleet.orders.find(o=>o.vesselId===vessel.id)?.delivered??null,destinationStock:terminal.sites.find(s=>s.id===r.destinationId)?.biomass};r.deliveredIncrement=r.after.delivered-r.before.delivered;r.destinationStockChange=r.after.destinationStock-r.before.destinationStock;r.unloadedAmount=history.filter(h=>h.kind==='unloaded').reduce((n,h)=>n+h.amount,0);r.strikes=terminal.planetaryNuclear?.strikes?.filter(w=>w.endedAt>=initial.elapsed)||[];
  r.demonstrated=history.some(h=>h.kind==='arrived')&&r.unloadedAmount>0&&Math.abs(r.deliveredIncrement-r.unloadedAmount)<1e-7;
  if(!r.demonstrated)r.unverifiedReason='The bounded actual continuation did not demonstrate both arrival and positive unloading; inspect the retained native interruption/outcome.';
  await capture('after',page.locator(`.manifest-item[data-key="${vessel.id}"]`));
  if(r.demonstrated){await page.locator('.navigation [data-tab="map"]').click();await ready(page);await page.locator('#territory-site').selectOption(r.destinationId);await ready(page);await capture('destination-current-stock',page.locator('.knowledge-panel').first());}
  r.complete=true;return r;
 }catch(e){r.error=String(e.stack||e);await put('failure',{error:r.error,text:await page.locator('body').innerText()});throw e;}finally{await put('result',r);await context.close();}
}
