#!/usr/bin/env node
// Focused actual running-control/cancellation supplement, not a throughput run.
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createActiveAuditScenario} from './helpers/v048-active-audit-scenario.mjs';
import {mindBuildIdentity,hash} from './helpers/planetary-mind-browser-checkpoint.mjs';
const out='browser-results/running-controls-v049';await mkdir(out,{recursive:true});
const scenario=createActiveAuditScenario(),state=scenario.active,build=await mindBuildIdentity();
const report={kind:'v049-running-controls',passed:false,build,scriptSha256:hash(await readFile(import.meta.filename)),scenarioHelperSha256:hash(await readFile('scripts/helpers/v048-active-audit-scenario.mjs')),scenario:scenario.provenance,initialStateSha256:hash(JSON.stringify(state)),commands:scenario.commands,controls:[],settlements:[],errors:[],directSteps:0,definition:'Trusted click to authority-rendered pause/speed acknowledgment plus two animation frames; persisted control state checked independently. Small sample, not hardware display latency or a tail distribution.'};
await writeFile(join(out,'input.json'),JSON.stringify(state));const persist=()=>writeFile(join(out,'result.json'),JSON.stringify(report,null,2));await persist();
assert.equal(process.env.GITHUB_ACTIONS,'true','Actual browser supplement runs only in the authorized cloud runner.');
const {chromium}=await import('playwright');let browser,server;
try{
 server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:'4197'},stdio:['ignore','pipe','inherit']});await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error(`Preview exited ${code}`)));});
 browser=await chromium.launch({headless:true});report.browser={engine:'chromium',version:browser.version()};const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await context.addInitScript(()=>{
  window.controlProbe={capture:false,pending:0,rows:[]};const Original=window.Worker;
  window.Worker=class extends Original{constructor(...args){super(...args);const pending=new Set(),post=this.postMessage.bind(this);this.postMessage=(data,...rest)=>{if(data?.kind==='realtime'&&data.id!=null){pending.add(data.id);window.controlProbe.pending++;}return post(data,...rest);};this.addEventListener('message',({data})=>{if(pending.delete(data.id))window.controlProbe.pending--;});}};
  document.addEventListener('click',event=>{
   const button=event.target.closest?.('.time-controls [data-action]');if(!event.isTrusted||!window.controlProbe.capture||!button)return;
   const action=button.dataset.action;if(!['pause','speed'].includes(action))return;
   const expected=action==='speed'?Number(button.dataset.value):button.getAttribute('aria-label')==='Pause'?'Resume':'Pause';
   const row={action,expected,pendingNative:window.controlProbe.pending,startedAt:performance.now(),completed:false};window.controlProbe.rows.push(row);
   const check=()=>{if(performance.now()-row.startedAt>10000){row.timeout=true;return;}const ready=action==='speed'?document.querySelector(`.time-controls [data-action="speed"][data-value="${expected}"]`)?.getAttribute('aria-pressed')==='true':document.querySelector('.time-controls [data-action="pause"]')?.getAttribute('aria-label')===expected;if(ready)requestAnimationFrame(()=>requestAnimationFrame(()=>{row.ms=performance.now()-row.startedAt;row.completed=true;}));else requestAnimationFrame(check);};requestAnimationFrame(check);
  },true);
 });
 const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',error=>report.errors.push(error.message));
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))),ready=()=>page.waitForFunction(()=>!!document.querySelector('#app[aria-busy="false"] main.workspace:not([inert])'));
 await page.goto('http://127.0.0.1:4197',{waitUntil:'networkidle'});await page.locator('[data-ui="begin-life"]').click();await page.locator('[data-ui="tutorial-continue"]').click();await ready();
 await page.getByRole('button',{name:'Settings and saves',exact:true}).click();const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Import memory',exact:true}).click();await(await chooser).setFiles(join(out,'input.json'));
 await page.waitForFunction(elapsed=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.elapsed===elapsed,state.elapsed);for(let i=0;i<4&&await page.locator('[data-ui="tutorial-continue"]').isVisible();i++)await page.locator('[data-ui="tutorial-continue"]').click();await ready();assert.deepEqual(await saved(),state);
 await page.locator('.navigation [data-tab="operations"]').click();await ready();await page.locator('.time-controls [data-action="speed"][data-value="10"]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.speed===10);await page.evaluate(()=>window.controlProbe.capture=true);
 let count=0;const click=async(action,value)=>{await page.locator(`.time-controls [data-action="${action}"]${value?`[data-value="${value}"]`:''}`).click();await page.waitForFunction(n=>window.controlProbe.rows.length>=n&&window.controlProbe.rows[n-1].completed,++count);await page.waitForFunction(n=>{const row=window.controlProbe.rows[n-1],s=JSON.parse(localStorage.getItem('the-long-hunger:v1'));return row.action==='speed'?s?.speed===row.expected:s?.paused===(row.expected==='Resume');},count);report.controls=await page.evaluate(()=>window.controlProbe.rows);await persist();};
 for(let round=1;round<=3;round++){
  await click('pause');await page.waitForFunction(()=>window.controlProbe.pending>0);await page.waitForTimeout(250);
  await page.waitForFunction(()=>window.controlProbe.pending>0);await click('speed',3);await page.waitForFunction(()=>window.controlProbe.pending>0);await page.waitForTimeout(250);
  await page.waitForFunction(()=>window.controlProbe.pending>0);await click('speed',10);await page.waitForFunction(()=>window.controlProbe.pending>0);await page.waitForTimeout(250);
  await page.waitForFunction(()=>window.controlProbe.pending>0);await click('pause');const paused=await saved();assert(paused.paused);await page.waitForTimeout(500);await page.locator('.saved[data-ui="save"]').click();const settled=await saved();assert.equal(settled.elapsed,paused.elapsed);assert.equal(settled.paused,true);
  await writeFile(join(out,`round-${round}-settled.json`),JSON.stringify(settled));report.settlements.push({round,pausedElapsed:paused.elapsed,settledElapsed:settled.elapsed,sha256:hash(JSON.stringify(settled))});await persist();
 }
 report.controls=await page.evaluate(()=>window.controlProbe.rows);assert.equal(report.controls.length,12);assert(report.controls.every(x=>x.completed));assert(report.controls.some(x=>x.action==='pause'&&x.expected==='Resume'&&x.pendingNative>0),'No real in-flight Pause observed');assert(report.controls.some(x=>x.action==='speed'&&x.pendingNative>0),'No real in-flight speed change observed');
 const final=await saved();assert(final.elapsed>state.elapsed,'No actual native progress during control probe');await page.reload({waitUntil:'networkidle'});await ready();assert.deepEqual(await saved(),final);report.reloadExact=true;report.nativeSeconds=final.elapsed-state.elapsed;report.controlLatency={samples:report.controls.length,minMs:Math.min(...report.controls.map(x=>x.ms)),maxMs:Math.max(...report.controls.map(x=>x.ms))};assert.deepEqual(report.errors,[]);report.passed=true;await persist();console.log(JSON.stringify({passed:true,latency:report.controlLatency,nativeSeconds:report.nativeSeconds}));
}catch(error){report.failure=error.stack;await persist();throw error;}finally{await browser?.close();server?.kill();}
