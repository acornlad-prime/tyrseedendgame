#!/usr/bin/env node
/** CI-only two-view supplement. --preflight-only derives and validates paid native inputs without a browser. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {CONNECTED_OWNERS} from './helpers/planetary-connected-v048.mjs';
import {hash,stateHash,mindBuildIdentity} from './helpers/planetary-mind-browser-checkpoint.mjs';
import {act,restoreGame,quotePlanetaryInvasion} from '../src/engine.js';
const priorDir='browser-results/prior/browser-results/connected-v048';
const priorBytes=await readFile(join(priorDir,'result.json')),prior=JSON.parse(priorBytes);
assert.equal(prior.passed,true);assert.equal(prior.build.runId,40241997164);
const raid=prior.orders[0],prepared={state:JSON.parse(await readFile(join(priorDir,'returned-recon.json'),'utf8')),orders:[{...raid,theaterId:'as_south',formId:'operational-extracting-raid-as_south'}],finding:raid.quote.reconFinding};
assert.equal(stateHash(prepared.state),prior.provenance.derivedStateSha256);
assert.equal(process.env.GITHUB_ACTIONS,'true','This supplemental browser recipe is CI only; native preflight is available separately.');
const out='browser-results/copy-review-v048',reportPath=join(out,'result.json');await mkdir(out,{recursive:true});try{await access(reportPath);throw Error('Existing supplement result must not be overwritten or uncertain commands retried.');}catch(e){if(e.code!=='ENOENT')throw e;}
const build=await mindBuildIdentity(),report={kind:'v048-render-copy-review',version:1,passed:false,build,scriptSha256:hash(await readFile('scripts/planetary-copy-review-v048.mjs')),priorRunId:40241997164,priorReportSha256:hash(priorBytes),priorDerivedStateSha256:stateHash(prepared.state),directSteps:0,commandsCommitted:0,orders:[],errors:[]};
const persist=()=>writeFile(reportPath,JSON.stringify(report,null,2)+'\n');await writeFile(join(out,'returned-recon.json'),JSON.stringify(prepared.state));await persist();
const {chromium}=await import('playwright');let browser,server;
try{
 server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:'4199'},stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',c=>reject(Error(`Preview server exited ${c}`)));});
 browser=await chromium.launch({headless:true});report.browser={engine:'chromium',version:browser.version(),nodeVersion:process.version};const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});page.setDefaultTimeout(15000);page.on('pageerror',e=>report.errors.push(e.message));
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));
 const ready=async()=>{await page.waitForFunction(()=>{const visible=s=>!!document.querySelector(s)?.getClientRects().length;return visible('[role="dialog"][aria-label="Memory recovery"] .recovery-error')||visible('#app[aria-busy="false"]')&&visible('main.workspace:not([inert])');});const error=page.locator('[role="dialog"][aria-label="Memory recovery"] .recovery-error');if(await error.isVisible())throw Error(await error.innerText());};
 const reveal=async l=>{for(const d of await l.locator('xpath=ancestor::details').all())if(!await d.evaluate(el=>el.open))await d.locator(':scope > summary').click();await l.scrollIntoViewIfNeeded();};
 const load=async()=>{await page.getByRole('button',{name:'Settings and saves',exact:true}).click();const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Import memory',exact:true}).click();await(await chooser).setFiles(join(out,'returned-recon.json'));await page.waitForFunction(elapsed=>{const a=JSON.parse(localStorage.getItem('the-long-hunger:v1'));return a?.elapsed===elapsed&&a?.paused===true;},prepared.state.elapsed);for(let i=0;i<4&&await page.locator('[data-ui="tutorial-continue"]').isVisible();i++)await page.locator('[data-ui="tutorial-continue"]').click();await ready();const actual=await saved();for(const k of CONNECTED_OWNERS)assert.deepEqual(actual[k],prepared.state[k],`Import changed ${k}`);};
 await page.goto('http://127.0.0.1:4199',{waitUntil:'networkidle'});await page.locator('[data-ui="begin-life"]').click();await page.locator('[data-ui="tutorial-continue"]').click();await ready();
 for(const order of prepared.orders){
  await load();await page.locator('.navigation [data-tab="operations"]').click();await ready();await page.locator('[data-invasion-theater]').selectOption(order.theaterId);await ready();
  const form=page.locator(`[data-invasion-form-id="${order.formId}"]`);await reveal(form);
  if(order.name==='returned-intel-raid'){assert.equal(await form.locator('[data-invasion-field="rescueFuelKg"]').count(),0);assert.equal(await form.locator('[data-invasion-field="corridorId"]').count(),0);assert.equal(await form.locator('[data-invasion-field="serviceSeconds"]').count(),0);assert.match(await form.innerText(),/Returned observation/);}
  for(const field of await form.locator('[data-invasion-field]').all()){await reveal(field);const key=await field.getAttribute('data-invasion-field');assert(Object.hasOwn(order.payload,key),`Unspecified UI field ${key}`);if(await field.evaluate(el=>el.tagName==='SELECT'))await field.selectOption(String(order.payload[key]));else await field.fill(String(order.payload[key]));}
  const before=await saved(),quote=quotePlanetaryInvasion(restoreGame(structuredClone(before)),order.action,order.payload);assert(quote?.ok,quote?.reason);await form.locator(`[data-invasion-review="${order.formId}"]`).click();await ready();const preview=page.locator('.invasion-preview'),button=preview.locator(`[data-action="${order.action}"]`);assert(await button.isEnabled());assert.deepEqual(JSON.parse(await button.getAttribute('data-life-payload')),order.payload);
  const afterReview=await saved();for(const k of CONNECTED_OWNERS)assert.deepEqual(afterReview[k],before[k],'Review changed owner');
  if(order.name==='returned-intel-raid'){assert.match(await preview.innerText(),/returned.*supply|Returned.*supply/i);assert.equal(quote.reconFinding.id,prepared.finding.id);}else{assert.match(await preview.innerText(),/Explicit native recipe/);assert.deepEqual(quote.steps.map(s=>s.stage),['deliver','feed']);assert(!quote.steps.some(s=>s.stage==='secure'));}
  await reveal(preview);await preview.evaluate(el=>el.scrollIntoView({block:'start'}));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);const screenshot=`${order.name}-1440.png`;await page.screenshot({path:join(out,screenshot),fullPage:false});
  const text=await preview.innerText();assert(!text.includes('0 native seconds at quoted conditions'));assert(!text.includes('{\"low\"'));assert.match(text,/Completion still requires/);assert.deepEqual(quote,order.quote,'Renderer repair cannot change quote');
  report.orders.push({name:order.name,width:1440,screenshot,screenshotSha256:hash(await readFile(join(out,screenshot))),previewText:text,beforeSha256:stateHash(before),afterSha256:stateHash(afterReview),quoteUnchanged:true,passed:true});await persist();
 }
 assert.deepEqual(report.errors,[]);report.passed=true;await persist();console.log(JSON.stringify({passed:true,reportPath}));
}catch(e){report.failure=e.stack||String(e);await persist();throw e;}finally{await browser?.close();server?.kill();}
