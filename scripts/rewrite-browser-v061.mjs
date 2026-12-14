#!/usr/bin/env node
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn,execFileSync} from 'node:child_process';
import {rewriteIdentity,performanceTargets,verifyRewriteV061} from './verify-rewrite-v061.mjs';
import {loadAcceptedRewriteV061} from './helpers/rewrite-retained-v061.mjs';
import {runRewriteMetricsV061} from './helpers/rewrite-desktop-metrics-v061.mjs';
import {runProjectionNavigation} from './helpers/rewrite-usability-v061.mjs';
import {runStorageDiagnosticV061} from './helpers/rewrite-storage-diagnostic-v061.mjs';
import {runCommandProbesV061} from './helpers/rewrite-command-probes-v061.mjs';
import {loadInputs,sha256} from './verify-gameplay-v061.mjs';

// Explicit diagnostic mode remains available, but normal acceptance is restored.
export const TIMELINE_DIAGNOSTIC_ONLY=false;

async function payloadDiagnostic(browser,url,assetPath,state,displayRequest) {
  const context=await browser.newContext(),page=await context.newPage();
  try {
    await page.goto(url,{waitUntil:'networkidle'});
    return await page.evaluate(({assetPath,state,displayRequest})=>new Promise((resolve,reject)=>{
      const worker=new Worker(new URL(assetPath+'/view-worker.js',location.href),{type:'module'});
      const timer=setTimeout(()=>{worker.terminate();reject(Error('Diagnostic projection timed out'));},30000);
      worker.onerror=e=>{clearTimeout(timer);worker.terminate();reject(Error(e.message));};
      worker.onmessage=({data})=>{clearTimeout(timer);worker.terminate();if(data.error){reject(Error(data.error));return;}resolve({authorityInputJsonBytes:new TextEncoder().encode(JSON.stringify(state)).byteLength,returnedStateJsonBytes:new TextEncoder().encode(JSON.stringify(data.state||null)).byteLength,viewJsonBytes:new TextEncoder().encode(JSON.stringify(data.view)).byteLength,totalReplyJsonBytes:new TextEncoder().encode(JSON.stringify(data)).byteLength,projectionMs:data.projectionMs,displayStateMode:data.displayStateMode||'full-reference',scope:'One diagnostic projection outside sustained timing windows. UTF-8 JSON encoding sizes, not structured-clone wire bytes.'});};
      worker.postMessage({id:1,state,requestSignature:JSON.stringify(displayRequest),snapshotRevision:1,options:{displayRequest}});
    }),{assetPath,state,displayRequest});
  } finally {await context.close();}
}
export async function runRewriteV061() {
  const prepared=await loadInputs(),build=await rewriteIdentity(),accepted=await loadAcceptedRewriteV061();
  if(TIMELINE_DIAGNOSTIC_ONLY){const previous=JSON.parse(await readFile('docs/qa/rewrite-v061-tenth/summary.json'));assert.equal(build.sourceSha256,previous.build.sourceSha256,'Diagnostic must trace exact failed runtime');assert.equal(build.assetSha256,previous.build.assetSha256);}
  if(process.argv.includes('--preflight-only')){console.log(JSON.stringify({passed:true,build,scope:TIMELINE_DIAGNOSTIC_ONLY?'Diagnostic-only recipe: one paused command timeline; no browser launched by preflight and no acceptance evidence will be produced.':'Identity and current fixtures only; no browser launch or performance measurement.'}));return;}
  assert.equal(process.env.GITHUB_ACTIONS,'true','Browser acceptance uses existing approved GitHub Actions environment only');
  const sourceCommit=process.env.CAMPAIGN_SOURCE_SHA||process.env.GITHUB_SHA;
  assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sourceCommit);
  const out=TIMELINE_DIAGNOSTIC_ONLY?'browser-results/rewrite-v061-timeline':'browser-results/rewrite-v061',path=join(out,'result.json');await mkdir(out,{recursive:true});
  try{await access(path);throw Error('Refuse overwrite of an existing measurement');}catch(e){if(e.code!=='ENOENT')throw e;}
  const retained=TIMELINE_DIAGNOSTIC_ONLY?accepted:await loadAcceptedRewriteV061(out);
  const priorPath='docs/qa/gameplay-v061/result.json',priorBytes=await readFile(priorPath);
  assert.equal(sha256(priorBytes),'753a1993c1773375ae3d604e3a1dd80db3f9dba1415ef373462c890f3cd2643a');
  const r={kind:TIMELINE_DIAGNOSTIC_ONLY?'v061-command-timeline-diagnostic':'v061-selective-projection-usability',version:1,passed:false,acceptance:!TIMELINE_DIAGNOSTIC_ONLY,execution:{sourceCommit,runId:process.env.GITHUB_RUN_ID,runUrl:`https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${process.env.GITHUB_RUN_ID}`},build,retained:retained.attribution,priorGameplay:{path:priorPath,sha256:sha256(priorBytes),scope:'Seven earlier functional outcomes are retained at their exact historical source. This rewrite checks affected display/navigation, current save flow and actual paid sector/recovery commands; it does not claim those seven were rerun.'},errors:[]};
  const persist=()=>writeFile(path,JSON.stringify(r,null,2)+'\n');await persist();let browser,server,timer;
  try {
    const {chromium}=await import('playwright');
    server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:'4199'},stdio:['ignore','pipe','pipe']});
    await Promise.race([new Promise((ok,bad)=>{server.stdout.once('data',ok);server.once('error',bad);}),new Promise((_,bad)=>setTimeout(()=>bad(Error('Server timeout')),8000))]);
    r.baseline=retained.prior.baseline;await persist();
    browser=await chromium.launch({headless:true});r.browser={engine:'chromium',version:browser.version()};
    if(TIMELINE_DIAGNOSTIC_ONLY){
      r.scope='ONE paused paid command timeline only. Tracing changes timing; not acceptance, not release evidence, no sustained/navigation rerun.';
      r.commandProbes=await Promise.race([runCommandProbesV061({browser,currentUrl:'http://127.0.0.1:4199',out,sectorFixture:prepared.fixtures['sector-post'],timelineDiagnostic:true}),new Promise((_,bad)=>timer=setTimeout(()=>bad(Error('Bounded timeline diagnostic exceeded120 seconds')),120000))]);
      r.diagnosticComplete=r.commandProbes.diagnosticComplete;await persist();assert(r.diagnosticComplete,'Timeline diagnostic failed; raw result preserved');
      console.log(JSON.stringify({diagnosticComplete:true,acceptance:false,runUrl:r.execution.runUrl,trace:r.commandProbes.probes[0].timeline}));return;
    }
    const work=async()=>{
      r.opening=retained.prior.opening;await persist();
      r.navigation=await runProjectionNavigation({browser,currentUrl:'http://127.0.0.1:4199',out,sectorFixture:prepared.fixtures['sector-post']});await persist();
      r.metrics=await runRewriteMetricsV061({browser,out,currentUrl:'http://127.0.0.1:4199',sectorFixture:prepared.fixtures['sector-post'],activeFixture:prepared.fixtures['battlefield-recovery'],baseline:{identity:retained.prior.baseline},retained:retained.metrics});await persist();
      r.commandProbes=await runCommandProbesV061({browser,currentUrl:'http://127.0.0.1:4199',out,sectorFixture:prepared.fixtures['sector-post']});
      r.targets=performanceTargets(r.metrics,r.commandProbes);await persist();
      const state=JSON.parse(await readFile('docs/qa/gameplay-v061/performance-current-sector-10-input.json'));
      const displayRequest={version:1,tab:'operations',siteId:state.selectedSite,theaterId:prepared.fixtures['sector-post'].selected.theaterId,openSections:[],expandedDisclosures:[],foodManagementPreview:false};
      r.payloads={displayRequest,before:retained.prior.payloads.before,beforeRetainedFrom:retained.attribution.runId,after:await payloadDiagnostic(browser,'http://127.0.0.1:4199',build.assetPath,state,displayRequest)};await persist();
      try{r.storageDiagnostic=await runStorageDiagnosticV061({browser,currentUrl:'http://127.0.0.1:4199',out,commandProbes:r.commandProbes});}catch(error){r.storageDiagnostic={completed:false,error:String(error.stack||error),scope:'Diagnostic failure, not a timed acceptance measurement.'};}await persist();
    };
    await Promise.race([work(),new Promise((_,bad)=>timer=setTimeout(()=>bad(Error('Bounded rewrite acceptance exceeded 570 seconds')),570000))]);
    r.passed=!!(r.opening.passed&&r.navigation.passed&&r.metrics.passed&&r.targets.checks.every(c=>c.validWindow&&c.throughput&&c.report&&c.command!==false&&c.pause)&&r.commandProbes.passed&&r.targets.commandChecks.length===2&&r.targets.commandChecks.every(c=>c.passed));
    if(!r.passed)r.errors.push('One or more functional or performance acceptance targets missed; raw results retained.');
    await persist();assert(r.passed,r.errors.join(' '));
    console.log(JSON.stringify(await verifyRewriteV061({evidencePath:path})));
  }catch(error){r.errors.push(String(error.stack||error));await persist();throw error;}
  finally{clearTimeout(timer);await browser?.close();server?.kill('SIGTERM');}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await runRewriteV061();
