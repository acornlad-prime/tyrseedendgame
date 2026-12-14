import assert from 'node:assert/strict';
import {join} from 'node:path';
import {captureSession,ready,save} from './comprehension-capture-v063.mjs';
export async function runBlindGeneralV064({browser,url,out,build}){
 const sessions=[];
 let c=await captureSession({browser,url,out,build,name:'blind-general',path:'docs/qa/blind-play-v064/inputs/original-save.json',provenance:'Unmodified user-exported v0.63 blind run; UI-only inspection and declined reclaim preview.'});
 await c.check('body-selection-help-and-reserve',async()=>{
  await c.nav('map');await c.page.locator('#territory-site').selectOption('coast');await ready(c.page);await c.capture('unowned-inspected-place');await c.nav('body');const current=await save(c.page);assert(current.sites.find(t=>t.id===current.selectedSite).owned);assert(await c.page.locator('#build-site').count());await c.capture('owned-body-restored');
  await c.page.getByRole('button',{name:'Help',exact:true}).click();await c.capture('act-four-help');assert.match(await c.page.locator('.modal').innerText(),/Keep each body supplied/);await c.page.locator('[data-ui="tutorial-continue"]').click();await ready(c.page);
  await c.nav('map');const reserve=c.page.locator('#site-reserve');if(await reserve.count()){await c.page.locator('#territory-supply summary').click();assert(await reserve.getAttribute('aria-label'));await c.capture('named-reserve-control');}return {selectedBody:current.selectedSite};
 });
 await c.check('reclaim-review-cancel-preserves-ledger',async()=>{
  await c.nav('body');await c.page.locator('#build-site').selectOption('ridge');await ready(c.page);await c.page.locator('#body-organ-category').selectOption('installed');await ready(c.page);const button=c.page.locator('[data-action="reabsorb"]').first();assert(await button.count());const before=await save(c.page);let message;const dialog=new Promise(resolve=>c.page.once('dialog',async d=>{message=d.message();await d.dismiss();resolve();}));await button.click();await dialog;await ready(c.page);const after=await save(c.page);assert.match(message,/15 supplied game seconds/);assert.match(message,/60%/);assert.deepEqual(after.projects,before.projects);assert.deepEqual(after.sites,before.sites);await c.put('declined-reclaim-dialog',{message,before,after});await c.capture('reclaim-cancel-no-spend');return {message,unchanged:true};
 });sessions.push(await c.finish());
 c=await captureSession({browser,url,out,build,name:'blind-root-review',path:'docs/qa/v061-gameplay-inputs/sector-cutoff.json',provenance:'Previously retained native sector checkpoint; no new state grants; reservoir root review only, then declined.'});
 await c.check('root-review-is-not-payment',async()=>{
  await c.nav('map');await c.page.locator('#territory-site').selectOption('reservoir');await ready(c.page);const before=await save(c.page);const button=c.page.locator('[data-action="colonize"]').filter({hasText:/root/i}).first();assert(await button.count());let message;const dialog=new Promise(resolve=>c.page.once('dialog',async d=>{message=d.message();await d.dismiss();resolve();}));await button.click();await dialog;await ready(c.page);const after=await save(c.page);assert.match(message,/45 supplied game seconds/);assert.match(message,/Commit/);assert.deepEqual(before.projects,after.projects);assert.deepEqual(before.sites,after.sites);await c.put('declined-root-dialog',{message,before,after});await c.capture('root-review-no-spend');return {message,unchanged:true};
 });sessions.push(await c.finish());return {sessions};
}
