#!/usr/bin/env node
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile,readdir,access} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn,execFileSync} from 'node:child_process';
import {comprehensionIdentity,verifyComprehensionV062} from './verify-ui-comprehension-v062.mjs';
import {loadInputs,sha256} from './verify-gameplay-v061.mjs';
import {performanceTargets} from './verify-rewrite-v061.mjs';
import {runComprehensionArrivalV062} from './helpers/comprehension-arrival-v062.mjs';
import {runUiComprehensionSweep} from './ui-comprehension-sweep-v062.mjs';
import {runComprehensionMetricsV062} from './helpers/comprehension-metrics-v062.mjs';
import {runCommandProbesV061} from './helpers/rewrite-command-probes-v061.mjs';
export async function runComprehensionV062(){
 const build=await comprehensionIdentity(),prepared=await loadInputs();
 if(process.argv.includes('--preflight-only')){console.log(JSON.stringify({passed:true,build,inputManifest:prepared.identity.manifestSha256,browserChecksRun:false}));return;}
 assert.equal(process.env.GITHUB_ACTIONS,'true','Browser launches only in authorized cloud CI');
 const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();assert.equal(sourceCommit,process.env.CAMPAIGN_SOURCE_SHA||process.env.GITHUB_SHA);
 const out='browser-results/ui-comprehension-v062',path=join(out,'result.json');await mkdir(out,{recursive:true});
 try{await access(path);throw Error('Never overwrite an acceptance attempt');}catch(e){if(e.code!=='ENOENT')throw e;}
 const r={kind:'v062-player-comprehension',version:1,passed:false,acceptance:true,ciExecution:true,build,execution:{sourceCommit,runId:process.env.GITHUB_RUN_ID,runUrl:`https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${process.env.GITHUB_RUN_ID}`},inputs:prepared.identity,errors:[],artifacts:[]};
 const persist=()=>writeFile(path,JSON.stringify(r,null,2)+'\n');await persist();let server,browser;
 try{
  server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:'4199'},stdio:['ignore','pipe','pipe']});
  await new Promise((ok,bad)=>{const timer=setTimeout(()=>bad(Error('Server startup timeout')),8000);server.stdout.once('data',()=>{clearTimeout(timer);ok();});server.once('error',bad);});
  const {chromium}=await import('playwright');browser=await chromium.launch({headless:true});r.browser=browser.version();const url='http://127.0.0.1:4199';
  r.sweep=await runUiComprehensionSweep({browser,url,out:join(out,'screens'),build});await persist();
  r.arrival=await runComprehensionArrivalV062({browser,url,out,fixture:prepared.fixtures['sector-post']});await persist();
  r.metrics=await runComprehensionMetricsV062({browser,out,currentUrl:url,sectorFixture:prepared.fixtures['sector-post'],activeFixture:prepared.fixtures['battlefield-recovery'],baseline:{identity:{scope:'No paired historical build or rerun in v0.62; absolute targets only.'}}});await persist();
  r.commandProbes=await runCommandProbesV061({browser,currentUrl:url,out,sectorFixture:prepared.fixtures['sector-post']});r.targets=performanceTargets(r.metrics,r.commandProbes);await persist();
  const artifacts=[];async function walk(dir,prefix=''){for(const entry of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){const rel=prefix+entry.name;if(entry.isDirectory())await walk(join(dir,entry.name),rel+'/');else if(rel!=='result.json')artifacts.push({path:rel,sha256:sha256(await readFile(join(dir,entry.name)))});}}await walk(out);r.artifacts=artifacts;
  r.passed=r.sweep.interactionPassed&&r.sweep.states.every(s=>s.complete)&&r.sweep.screens.every(s=>!s.horizontalOverflow)&&r.metrics.passed&&r.commandProbes.passed&&r.targets.checks.every(c=>c.validWindow&&c.throughput&&c.report&&c.pause)&&r.targets.commandChecks.every(c=>c.passed);
  await persist();assert(r.passed,'Acceptance has failures: inspect raw sweep/metrics/probe artifacts, do not relabel them');
  console.log(JSON.stringify(await verifyComprehensionV062({evidencePath:path,acceptanceRun:true})));
 }catch(e){r.errors.push(String(e.stack||e));await persist();throw e;}finally{await browser?.close();server?.kill('SIGTERM');}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await runComprehensionV062();
