import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,readdir,access} from 'node:fs/promises';
import {join} from 'node:path';
import {spawn,execFileSync,spawnSync} from 'node:child_process';
import {sha256,loadInputs} from './verify-gameplay-v061.mjs';
import {performanceTargets} from './verify-rewrite-v061.mjs';
import {runCommandProbesV061} from './helpers/rewrite-command-probes-v061.mjs';
import {blindIdentity,verifyBlindPlayV064} from './verify-blind-play-v064.mjs';
import {configureCaptureResume} from './helpers/comprehension-capture-v063.mjs';
import {runBlindPolicyRouteV064} from './helpers/blind-policy-route-v064.mjs';
import {runBlindGeneralV064} from './helpers/blind-general-v064.mjs';
import {runBlindTravelV064} from './helpers/blind-travel-v064.mjs';
import {runBlindWaitV064} from './helpers/blind-wait-v064.mjs';
import {runBlindResourcesV064} from './helpers/blind-resources-v064.mjs';
import {runBlindPlanningV064} from './helpers/blind-planning-v064.mjs';
import {runBlindEncountersV064} from './helpers/blind-encounters-v064.mjs';
import {runComprehensionMetricsV062} from './helpers/comprehension-metrics-v062.mjs';
export async function runBlindPlayV064(){
 const build=await blindIdentity();if(process.argv.includes('--preflight-only')){console.log(JSON.stringify({passed:true,build,browserChecksRun:false}));return;}
 assert.equal(process.env.GITHUB_ACTIONS,'true');const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();assert.equal(sourceCommit,process.env.CAMPAIGN_SOURCE_SHA||process.env.GITHUB_SHA);
 const out='browser-results/blind-play-v064',path=join(out,'result.json');await mkdir(out,{recursive:true});try{await access(path);throw Error('Never overwrite a verification attempt');}catch(e){if(e.code!=='ENOENT')throw e;}
 const boundary=JSON.parse(await readFile('docs/qa/blind-play-v064/resume-boundary.json')),archive='docs/qa/blind-play-v064/attempt-41860487828/evidence.tar.gz';assert.equal(sha256(await readFile(archive)),boundary.archiveSha256);await mkdir(join(out,'retained'),{recursive:true});execFileSync('tar',['-xzf',archive,'-C',join(out,'retained')]);const priorBytes=await readFile(join(out,'retained/result.json'));assert.equal(sha256(priorBytes),boundary.resultSha256);const prior=JSON.parse(priorBytes);assert.equal(prior.passed,false);assert(prior.nativeChecks.passed);assert(prior.targets.commandChecks.every(c=>c.passed));
 configureCaptureResume({runId:'41860487828',sessions:prior.sessions,rerunIds:{'blind-goals':['paid-work-is-not-a-second-purchase']}});
 const r={kind:'blind-play-v064',passed:false,build,ciExecution:true,browserChecksRun:true,execution:{sourceCommit,runId:process.env.GITHUB_RUN_ID,runUrl:`https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${process.env.GITHUB_RUN_ID}`},groups:prior.groups.filter(g=>['resources','wait'].includes(g.name)).map(g=>({...g,retainedFrom:'41860487828'})),sessions:prior.sessions.filter(s=>['resources','wait'].includes(s.group)).map(s=>({...s,retainedFrom:'41860487828',retainedEvidenceRoot:`retained/${s.group}/`})),screens:prior.screens.map(x=>({...x,png:'retained/'+x.png,data:'retained/'+x.data,retainedFrom:'41860487828'})),retained:{runId:'41860487828',resultPath:'retained/result.json',originalPassed:false,scope:boundary.scope},errors:[],artifacts:[]},persist=()=>writeFile(path,JSON.stringify(r,null,2)+'\n');await persist();let server,browser;
 try{
  const args=['--test','tests/blind-guidance-clarity.test.js','tests/food-regeneration-status.test.js'];
  const native=spawnSync(process.execPath,args,{encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024});await writeFile(join(out,'amendment-native-checks.txt'),native.stdout+'\n'+native.stderr);r.nativeChecks={...prior.nativeChecks,retainedFrom:'41860487828'};r.amendmentChecks={passed:native.status===0,exitCode:native.status,args,error:native.error?.message||null};assert(r.amendmentChecks.passed,'Changed presentation tests failed');
  server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:'4199'},stdio:['ignore','pipe','pipe']});await new Promise((ok,bad)=>{const t=setTimeout(()=>bad(Error('Server timeout')),8000);server.stdout.once('data',()=>{clearTimeout(t);ok();});server.once('error',bad);});const {chromium}=await import('playwright');browser=await chromium.launch({headless:true});r.browser=browser.version();
  for(const [name,run]of [['general',runBlindGeneralV064],['planning',runBlindPlanningV064],['encounters',runBlindEncountersV064],['travel',runBlindTravelV064],['policy-route',runBlindPolicyRouteV064]]){
   const dir=join(out,name);await mkdir(dir,{recursive:true});try{const group=await run({browser,url:'http://127.0.0.1:4199',out:dir,build});r.groups.push({name,...group});for(const s of group.sessions||[group]){r.sessions.push({...s,group:name});r.screens.push(...(s.screens||[]).map(x=>({...x,png:name+'/'+x.png,data:name+'/'+x.data})));}}catch(e){r.errors.push({group:name,error:String(e.stack||e)});}await persist();
  }
  const {fixtures}=await loadInputs();await mkdir(join(out,'performance'),{recursive:true});r.performance=await runComprehensionMetricsV062({browser,out:join(out,'performance'),currentUrl:'http://127.0.0.1:4199',sectorFixture:fixtures['sector-post'],baseline:{identity:{comparison:'No new before-build run; absolute current-source window only.',historicalCommit:'dce03c1cf035b961a2d499f0deeb3d79e01d32d8'}}});
  r.commandProbes=prior.commandProbes;r.targets=performanceTargets(r.performance,r.commandProbes);
  r.passed=r.errors.length===0&&r.sessions.every(s=>s.errors.length===0&&s.checks.every(c=>c.executed))&&r.performance.passed&&r.targets.checks.every(c=>c.validWindow&&c.throughput&&c.report&&c.pause)&&r.targets.commandChecks.every(c=>c.passed);
 }catch(e){r.errors.push({error:String(e.stack||e)});}finally{await browser?.close();server?.kill('SIGTERM');}
 const walk=async(dir,prefix='')=>{for(const e of await readdir(dir,{withFileTypes:true})){if(e.name==='result.json'&&!prefix)continue;const relative=prefix+e.name;if(e.isDirectory())await walk(join(dir,e.name),relative+'/');else r.artifacts.push({path:relative,sha256:sha256(await readFile(join(dir,e.name)))});}};await walk(out);await persist();if(r.passed)await verifyBlindPlayV064({evidencePath:path,acceptanceRun:true});console.log(JSON.stringify({passed:r.passed,errors:r.errors,failed:r.sessions.flatMap(s=>s.checks.filter(c=>!c.executed).map(c=>({session:s.name,...c})))}));assert(r.passed,'Blind-play focused acceptance incomplete');
}
