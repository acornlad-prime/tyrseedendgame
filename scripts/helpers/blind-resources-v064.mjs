/** Read-only UI captures of the original export and separately earned native
 * continuations. No browser-earned claim, resource grants or hidden UI actions. */
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {sha256} from '../verify-gameplay-v061.mjs';
import {restoreGame,getView,quoteSiteOrder} from '../../src/engine.js';
import {captureSession,ready,save,openDetails} from './comprehension-capture-v063.mjs';

export async function runBlindResourcesV064({browser,url,out,build}){
 await mkdir(out,{recursive:true});
 const root='docs/qa/blind-play-v064/inputs',originalPath=join(root,'original-save.json');
 const original=await readFile(originalPath),manifest=JSON.parse(await readFile(join(root,'manifest.json')));
 assert.equal(sha256(original),manifest.save.sha256);
 const report={sessions:[],checks:[],screenshots:[],errors:[],provenance:{source:originalPath,sha256:sha256(original),assistance:[]}};
 const stage=async(name,path,provenance,run)=>{
  let c;try{c=await captureSession({browser,url,out,build,name,path,provenance});const before=await save(c.page);await run(c);const after=await save(c.page);
   assert.equal(after.elapsed,before.elapsed,'Resource captures must not advance time');assert.deepEqual(after.sites,before.sites,'Reading resource guidance must not alter material or organs');assert.deepEqual(after.projects,before.projects);assert.deepEqual(after.hungerSovereignty,before.hungerSovereignty);
  }catch(e){report.errors.push({name,error:String(e.stack||e)});}
  finally{if(c){const r=await c.finish();report.sessions.push(r);report.checks.push(...r.checks.map(x=>({session:name,...x})));report.screenshots.push(...r.screens);report.errors.push(...r.errors.map(error=>({name,error})));}}
 };
 const body=async(c,id)=>{await c.nav('body');await c.page.locator('#build-site').selectOption(id);await c.page.waitForFunction(id=>document.querySelector('#body-status')?.dataset.bodySite===id,id);await ready(c.page);assert.equal((await save(c.page)).selectedSite,id);};
 const reef=async c=>{await c.page.locator('[data-body-tool="growth"]').click();await c.page.locator('#body-organ-category').waitFor();await c.page.locator('#body-organ-category').selectOption('all');await ready(c.page);await c.page.locator('#body-organ-picker').selectOption('reef');await c.page.locator('[data-key="organ-reef"]').waitFor();await ready(c.page);const card=c.page.locator('[data-key="organ-reef"]');await card.scrollIntoViewIfNeeded();return card;};
 const ground=async c=>{await c.page.locator('[data-body-tool="ground"]').click();const panel=c.page.locator('[data-key="local-organism-panel"]');await panel.waitFor();await ready(c.page);await panel.scrollIntoViewIfNeeded();return panel;};
 await stage('blind-resource-original',originalPath,{kind:'user-earned-blind-export',sha256:sha256(original),assistance:[]},async c=>{
  await c.check('original-consumption-policy-explains-reef',async()=>{
   await body(c,'ridge');const card=await reef(c),text=await card.innerText();assert.match(text,/base regeneration|regeneration.*before policy/i);assert.match(text,/Consumption policy disables all regional feedstock regeneration/);assert.match(text,/paid Cultivation/);assert.match(text,/Keep food reserve/);await c.capture('reef-consumption-card');await card.locator('.organ-description').scrollIntoViewIfNeeded();await c.capture('reef-consumption-disabled');
   const s=restoreGame(await save(c.page)),rate=getView(s).siteRates.ridge;assert.equal(rate.regen,0);assert.equal(rate.feedPolicy,'consume');return {text,actualRegeneration:rate.regen,effectivePolicy:rate.feedPolicy};
  });
  await c.check('integrated-territory-not-microscopic-pocket-advice',async()=>{
   await body(c,'hollow');const panel=await ground(c),text=await panel.innerText();assert.match(text,/Regional feeding is already integrated/);const limitation=await panel.locator('.local-limitation').first().innerText();assert.doesNotMatch(limitation,/Survey and connect another pocket/);await c.capture('integrated-source-explanation');return {text,limitation,territorialIntegrated:(await save(c.page)).localHabitat.territorialIntegrated};
  });
  await c.check('frei-power-account-and-physical-recovery-guidance',async()=>{
   await body(c,'city');const account=c.page.locator('[data-key="body-local-account"]');await openDetails(account);const remedy=c.page.locator('[data-key="body-power-remedy"]');assert.equal(await remedy.count(),1);await openDetails(remedy);await ready(c.page);await remedy.scrollIntoViewIfNeeded();const text=await remedy.innerText();assert.match(text,/3\.79/);assert.match(text,/2\.87/);assert.match(text,/2\.7/);assert.match(text,/Project priority cannot free power/);assert.match(text,/cancelling returns their unworked material/);assert.match(text,/removing a garrison can increase occupation resistance/);assert.match(text,/no single move is guaranteed/);await c.capture('frei-maintenance-services-remedies');
   const s=restoreGame(await save(c.page)),v=getView(s);assert.equal(v.siteRates.city.supply,3.79);assert(s.projects.filter(p=>p.siteId==='city').every(p=>p.progress===0));return {text,power:v.siteRates.city.supply,maintenance:v.siteRates.city.maintenance,serviceDemand:v.siteRates.city.serviceDemand};
  });
 });
 for(const name of ['cultivation-paid','frei-collector-recovered']){
  const provenance=JSON.parse(await readFile(join(root,'resources',name+'-provenance.json'))),raw=await readFile(provenance.path);assert.equal(sha256(raw),provenance.sha256);assert.equal(provenance.sourceSha256,sha256(original));assert.deepEqual(provenance.assistance,[]);assert.equal(provenance.browserEarned,false);
  await stage('blind-resource-'+name,provenance.path,provenance,async c=>{
   await c.check(name+'-actual-restored-result',async()=>{
    const s=restoreGame(await save(c.page)),v=getView(s);
    if(name==='cultivation-paid'){
     assert.equal(s.hungerSovereignty.strategy,'cultivation');assert(v.siteRates.hollow.regen>0&&v.siteRates.ridge.regen>0);
     await body(c,'hollow');const card=await reef(c),text=await card.innerText();assert.match(text,/Regional feedstock regenerates at the current forecast rate/);assert.match(text,/not stored food/);assert.doesNotMatch(text,/Consumption policy disables/);await card.locator('.organ-description').scrollIntoViewIfNeeded();await c.capture('paid-cultivation-integrated-reef');return {text,regeneration:{hollow:v.siteRates.hollow.regen,ridge:v.siteRates.ridge.regen},browserEarned:false};
    }
    await body(c,'city');const account=c.page.locator('[data-key="body-local-account"]');await openDetails(account);await ready(c.page);await account.scrollIntoViewIfNeeded();assert.equal(s.sites.find(t=>t.id==='city').organs.collector,1);assert.equal(v.siteRates.city.supply,8.79);assert(!s.projects.some(p=>p.id==='p665'));assert(s.forces.occupations.some(o=>o.siteId==='city'&&o.actorId==='player'));assert.equal(await c.page.locator('[data-key="body-power-remedy"]').count(),0);await c.capture('frei-actual-completed-collector');return {supply:v.siteRates.city.supply,occupation:s.forces.occupations.find(o=>o.siteId==='city'),browserEarned:false};
   });
  });
 }
 // A read-only root quote must be the command's actual home payer, not the last inspected body.
 const native=restoreGame(JSON.parse(original)),before=JSON.stringify(native),q=quoteSiteOrder(native,'colonize','coast');assert.equal(JSON.stringify(native),before);assert.equal(q.cost,80);assert.equal(q.duration,45);assert.equal(q.payerId,'hollow');report.nativeRootQuote={...q,readOnly:true,committed:false};
 assert.equal(sha256(await readFile(originalPath)),manifest.save.sha256);
 report.passed=report.errors.length===0&&report.checks.length===5&&report.checks.every(c=>c.executed);
 await writeFile(join(out,'blind-resources-result.json'),JSON.stringify(report,null,2)+'\n');return report;
}
