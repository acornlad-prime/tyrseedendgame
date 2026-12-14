#!/usr/bin/env node
/** Diagnostic throwaway paired running-work audit; never campaign or release acceptance. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createActiveAuditScenario,activityCounts as originalActivityCounts} from './helpers/v048-active-audit-scenario.mjs';
import {createBiologicalScenario,biologicalActivity} from './helpers/v050-biological-scenario.mjs';
const biological=process.argv.includes('--biological'),activityCounts=biological?biologicalActivity:originalActivityCounts;
const option=name=>process.argv.find(a=>a.startsWith(`--${name}=`))?.slice(name.length+3),out=option('output')||(biological?'browser-results/active-biological-v050':'browser-results/paired-campaign-v050');
const sanityOnly=process.argv.includes('--sanity-only'),pairedOnce=process.argv.includes('--paired-once'),rounds=sanityOnly||pairedOnce?1:3;
if(sanityOnly&&pairedOnce)throw Error('Choose either candidate sanity or one paired comparison, not both.');
const sustained=process.argv.includes('--sustained'),speeds=sustained?[10]:[1,10],duration=sustained?60:30,inputCount=duration/5;
const sha=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const stats=values=>{const x=values.filter(Number.isFinite).sort((a,b)=>a-b);return{count:x.length,min:x.length?x[0]:null,p50:x.length?x[Math.ceil(x.length*.5)-1]:null,p95:x.length?x[Math.ceil(x.length*.95)-1]:null,max:x.length?x.at(-1):null};};
await mkdir(out,{recursive:true});
const publishedBiological=biological&&process.argv.includes('--published-biological');
const baselineRoot=biological&&!publishedBiological?process.cwd():resolve(option('baseline-root')||'/tmp/lh-v050-baseline');
let scenario;
if(publishedBiological){const oldFactory=await import(pathToFileURL(join(baselineRoot,'scripts/helpers/v050-biological-scenario.mjs'))),prior=oldFactory.createBiologicalScenario(),current=createBiologicalScenario();scenario={baseline:prior.state,candidate:current.state,provenance:{baseline:prior.provenance,candidate:current.provenance},commands:{baseline:prior.commands,candidate:current.commands}};assert.deepEqual(scenario.candidate,scenario.baseline,'Published biological workload changed; do not compare unmatched workloads');}
else if(biological){const bio=createBiologicalScenario();scenario={baseline:bio.inputState,candidate:bio.state,provenance:{baseline:{...bio.provenance,additionalCommands:0},candidate:bio.provenance},commands:{baseline:[],candidate:bio.commands}};}
else{const oldFactory=await import(pathToFileURL(join(baselineRoot,'scripts/helpers/v048-active-audit-scenario.mjs'))),current=createActiveAuditScenario(),prior=oldFactory.createActiveAuditScenario();for(const x of [current,prior])assert(x.commands.length===8&&x.commands.every(c=>c.result?.ok),'All eight paid commands must succeed in each runtime');scenario={baseline:prior.active,candidate:current.active,provenance:{baseline:prior.provenance,candidate:current.provenance},commands:{baseline:prior.commands,candidate:current.commands}};assert.deepEqual(scenario.candidate,scenario.baseline,'Preserved previous workload starting state changed');}
const report={kind:option('report-kind')||'planetary-v050-paired-runtime-diagnostic',version:1,passed:false,releaseAcceptance:false,campaignAcceptance:false,directSteps:0,sourceSha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),build:JSON.parse(await readFile('dist/build-manifest.json','utf8')),harnessSha256:sha(await readFile(import.meta.filename,'utf8')),provenance:scenario.provenance,commands:scenario.commands,fixtureHashes:{baseline:sha(scenario.baseline),candidate:sha(scenario.candidate)},baselineBuild:JSON.parse(await readFile(join(baselineRoot,'dist/build-manifest.json'),'utf8')),baselineLabel:option('baseline-label')||(publishedBiological?'Published runtime versus current using identical earned biological workload':biological?'Same candidate runtime: earned input versus four additionally paid biological orders, not a prior-version comparison':'Published v0.49 versus candidate using unchanged v0.48 version2 paid workload'),baselineCommit:biological&&!publishedBiological?execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim():option('baseline-commit')||'caae788e4b7ccee2abe28363a7a475958e6c7d52',recipe:{speeds,pairedRounds:sanityOnly?0:rounds,candidateRounds:rounds,sanityOnly,pairedOnce,observationWallSeconds:duration,navigationEverySeconds:5,latency:'Trusted browser click to selected target workspace, app ready, then two animation frames; DOM-ready presentation estimate, not hardware display or event-queue latency. Automation click duration reported separately. Additional usableWorkspaceMs measures selected non-inert workspace plus two frames without waiting for unrelated background report; original app-ready metric remains primary.',inputPhaseCapture:'Existing bounded UI timing ring copied after each completed input acknowledgment; latency metrics unchanged, same instrumentation in both arms.',workerTiming:'Metadata from real worker dispatch/replies; roundtrip includes transfer/queue/worker work, not transfer alone. Top12 phases are owner instrumentation, not exhaustive totals.'},samples:[],errors:[]};
if(pairedOnce)report.kind='planetary-v054-controlled-prior-pair';
if(sanityOnly){report.kind='planetary-v054-final-source-sanity';report.baselineLabel='Candidate-only final-source sanity sample; baseline is built for fixture identity, not measured here';}
const persist=()=>writeFile(join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
for(const mode of ['baseline','candidate'])await writeFile(join(out,`${mode}.json`),JSON.stringify(scenario[mode]));
await persist();
if(process.argv.includes('--preflight-only')){console.log(JSON.stringify({kind:report.kind,fixtureHashes:report.fixtureHashes,counts:{baseline:activityCounts(scenario.baseline),candidate:activityCounts(scenario.candidate)},browserChecksRun:false}));process.exit(0);}
assert.equal(process.env.GITHUB_ACTIONS,'true','This bounded browser audit runs in the authorized GitHub diagnostic runner.');
const {chromium}=await import('playwright');let server,baselineServer,browser;
try{
 server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:'4198'},stdio:['ignore','pipe','inherit']});
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error(`Server exited ${code}`)));});
 baselineServer=spawn(process.execPath,['scripts/serve.mjs','--dist'],{cwd:baselineRoot,env:{...process.env,PORT:'4199'},stdio:['ignore','pipe','inherit']});
 await new Promise((resolve,reject)=>{baselineServer.stdout.once('data',resolve);baselineServer.once('error',reject);baselineServer.once('exit',code=>reject(Error(`Baseline server exited ${code}`)));});
 browser=await chromium.launch({headless:true});report.browser={version:browser.version(),node:process.version};
 for(const speed of speeds)for(let round=0;round<rounds;round++)for(const mode of sanityOnly?['candidate']:round%2?['candidate','baseline']:['baseline','candidate']){
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(()=>{
   window.audit={enabled:false,workers:[],inputs:[],activity:[],overflow:false};
   const NativeWorker=window.Worker;
   window.Worker=class extends NativeWorker{
    constructor(...args){super(...args);const pending=new Map(),url=String(args[0]),post=this.postMessage.bind(this);
     this.postMessage=(data,...rest)=>{if(data?.id!=null)pending.set(data.id,{at:performance.now(),enabled:window.audit.enabled,kind:data.kind});return post(data,...rest);};
     this.addEventListener('message',({data})=>{const p=pending.get(data.id);if(!p)return;pending.delete(data.id);if(!p.enabled)return;const a=window.audit;if(a.workers.length>=10000){a.overflow=true;return;}const at=performance.now();if(data.state&&p.kind==='realtime'&&at-(a.activity.at(-1)?.at||0)>=1000){const s=data.state,m=s.planetaryMetabolism,values=x=>Object.values(x||{}),live=x=>!['won','withdrawn','defeated','completed','complete','cancelled','failed','lost','recalled'].includes(x.status);a.activity.push({at,elapsed:s.elapsed,paused:s.paused,biologicalFronts:values(m?.nodes).filter(n=>n.frontier?.status==='active').length,fixedBroods:values(m?.nodes).reduce((v,n)=>v+(n.fixedAnatomy||[]).reduce((a,x)=>a+(x.broods?.length||0),0),0),perfusion:values(m?.nodes).filter(n=>(n.frontier?.perfusion?.cohorts||[]).some(c=>c.amountKg>0)).length,surges:values(m?.nodes).filter(x=>x.physiology?.surge?.endsAt>s.elapsed).length,knowledge:(s.planetaryWar?.knowledge?.records||[]).filter(x=>['outbound','survey','returning'].includes(x.status)).length,outcomes:(s.planetaryCognition?.outcomePlans?.plans||[]).filter(x=>['ready','waiting','attention'].includes(x.status)).length,operations:(s.planetaryWar?.assaults||[]).filter(live).length,fieldBroods:values(m?.nodes).reduce((n,x)=>n+(x.broods?.length||0),0),arteryBroods:(m?.links||[]).reduce((n,x)=>n+(x.constructionBroods?.length||0),0)});}a.workers.push({receivedAt:at,url,kind:p.kind,id:data.id,roundtripMs:performance.now()-p.at,nativeMs:data.nativeMs,projectionMs:data.projectionMs,consumed:data.consumed,steps:data.steps,phases:data.phases,error:data.error});});
    }
   };
   document.addEventListener('click',event=>{const el=event.target.closest?.('.navigation [data-tab]');if(!window.audit.enabled||!event.isTrusted||!el)return;const row={tab:el.dataset.tab,startedAt:performance.now(),runningUi:document.querySelector('.time-controls [data-action="pause"]')?.getAttribute('aria-label')==='Pause',completed:false};window.audit.inputs.push(row);
    const checkUsable=()=>{if(performance.now()-row.startedAt>15000)return;const target=document.querySelector(`main[data-key="workspace-${row.tab}"]`);if(target&&!target.inert&&document.querySelector(`.navigation [data-tab="${row.tab}"][aria-current="page"]`)){requestAnimationFrame(()=>requestAnimationFrame(()=>{row.usableWorkspaceMs=performance.now()-row.startedAt;}));}else requestAnimationFrame(checkUsable);};requestAnimationFrame(checkUsable);
    const check=()=>{if(performance.now()-row.startedAt>15000){row.timeout=true;return;}if(document.querySelector(`#app[aria-busy="false"] main[data-key="workspace-${row.tab}"]`)&&document.querySelector(`.navigation [data-tab="${row.tab}"][aria-current="page"]`)){requestAnimationFrame(()=>requestAnimationFrame(()=>{row.ms=performance.now()-row.startedAt;row.completed=true;}));}else requestAnimationFrame(check);};requestAnimationFrame(check);
   },true);
  });
  const page=await context.newPage();page.setDefaultTimeout(20000);page.on('pageerror',e=>report.errors.push({mode,speed,round,message:e.message}));
  const ready=()=>page.waitForFunction(()=>!!document.querySelector('#app[aria-busy="false"] main.workspace:not([inert])'));
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));
  await page.goto(mode==='baseline'?'http://127.0.0.1:4199':'http://127.0.0.1:4198',{waitUntil:'networkidle'});await page.locator('[data-ui="begin-life"]').click();await page.locator('[data-ui="tutorial-continue"]').click();await ready();
  await page.getByRole('button',{name:'Settings and saves',exact:true}).click();const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Import memory',exact:true}).click();await(await chooser).setFiles(join(out,`${mode}.json`));
  await page.waitForFunction(elapsed=>{const s=JSON.parse(localStorage.getItem('the-long-hunger:v1'));return s?.elapsed===elapsed&&s?.paused===true;},scenario[mode].elapsed);
  for(let i=0;i<4&&await page.locator('[data-ui="tutorial-continue"]').isVisible();i++)await page.locator('[data-ui="tutorial-continue"]').click();await ready();
  assert.deepEqual(await saved(),scenario[mode],'Public import changed the prepared diagnostic fixture');
  await page.locator('.navigation [data-tab="operations"]').click();await ready();
  await page.locator(`.time-controls [data-action="speed"][data-value="${speed}"]`).click();await page.waitForFunction(speed=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.speed===speed,speed);
  const before=await saved(),id=`${speed}x-${round+1}-${mode}`;await writeFile(join(out,`${id}-before.json`),JSON.stringify(before));
  const sample={id,speed,round:round+1,mode,completed:false,before:activityCounts(before),beforeSha256:sha(before),inputs:[]};report.samples.push(sample);await persist();
  await page.evaluate(()=>{window.audit.enabled=true;window.audit.startedAt=performance.now();});await page.locator('.time-controls [data-action="pause"]').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.paused===false);
  const start=await page.evaluate(()=>window.audit.startedAt);
  for(let i=0;i<inputCount;i++){
   const remaining=start+(i+1)*5000-await page.evaluate(()=>performance.now());if(remaining>0)await page.waitForTimeout(remaining);
   const tab=i%2?'operations':'body',t=performance.now();await page.locator(`.navigation [data-tab="${tab}"]`).click();await page.waitForFunction(count=>window.audit.inputs.length>=count&&window.audit.inputs[count-1].completed,i+1);const automationClickThroughReadyMs=performance.now()-t,phaseSnapshot=await page.evaluate(()=>({at:performance.now(),rows:window.longHungerPerformance?.read()||[]}));sample.inputs.push({tab,automationClickThroughReadyMs,phaseSnapshot});
  }
  const measuredWindowEnd=await page.evaluate(()=>performance.now());
  const observed=await saved();sample.interrupted=!!(observed.paused||observed.event||observed.ending||observed.lifeStory?.pending);
  if(!observed.paused&&!observed.event&&!observed.ending&&!observed.lifeStory?.pending){await page.locator('.time-controls [data-action="pause"]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.paused===true);}
  const end=await page.evaluate(()=>performance.now()),after=await saved(),diagnostics=await page.evaluate(()=>{window.audit.enabled=false;return{...window.audit,visibility:document.visibilityState,recentUiTimings:window.longHungerPerformance?.read()||[]};});
  const exposure=Object.fromEntries(['surges','knowledge','outcomes','operations','fieldBroods','arteryBroods','biologicalFronts','fixedBroods','perfusion'].map(key=>{let ms=0;const rows=diagnostics.activity.filter(r=>r.at>=start&&r.at<=end);for(let i=0;i<rows.length;i++)if(rows[i][key]>0)ms+=(rows[i+1]?.at??end)-rows[i].at;return[key,{observedActiveWallSeconds:ms/1000,fractionOfWallWindow:ms/(end-start)}];}));
  const steadyRows=diagnostics.activity.filter(r=>r.at>=start+2000&&r.at<=measuredWindowEnd),first=steadyRows[0],last=steadyRows.at(-1);
  const steadyState=first&&last&&last.at>first.at?{method:'First through last observed native publication after two seconds and before pause; same full-state workers, no interpolation',wallSeconds:(last.at-first.at)/1000,nativeSeconds:last.elapsed-first.elapsed,achievedSpeed:(last.elapsed-first.elapsed)/((last.at-first.at)/1000),start:first,end:last}:null;
  const nativeIntervals=[[2,15],[15,30],...(sustained?[[30,60]]:[])].map(([from,to])=>{const rows=diagnostics.activity.filter(r=>r.at>=start+from*1000&&r.at<=start+to*1000),a=rows[0],b=rows.at(-1);return a&&b&&b.at>a.at?{fromWallSeconds:from,toWallSeconds:to,observedWallSeconds:(b.at-a.at)/1000,nativeSeconds:b.elapsed-a.elapsed,achievedSpeed:(b.elapsed-a.elapsed)/((b.at-a.at)/1000),start:a,end:b}:null;});
  Object.assign(sample,{steadyState,nativeIntervals,exposure,exposureMethod:'Last observed worker-state status until next observed reply, realtime-worker publications only, roughly 1wall-second sampling; initial unobserved interval excluded. Historical mixed workload, not all-window stress.',completed:true,wallSeconds:(end-start)/1000,nativeSeconds:after.elapsed-before.elapsed,achievedSpeed:(after.elapsed-before.elapsed)/((end-start)/1000),after:activityCounts(after),afterSha256:sha(after),inputLatency:stats(diagnostics.inputs.map(r=>r.ms)),diagnostics});
  await writeFile(join(out,`${id}-after.json`),JSON.stringify(after));
  // A pending worker response must not adopt elapsed work after trusted Pause.
  // Keep this separate from the completed timing window, then explicitly save
  // current authority rather than merely rereading an earlier localStorage save.
  await page.waitForTimeout(500);await page.locator('.saved[data-ui="save"]').click();
  const afterSettled=await saved();sample.pauseSettlement={wallWaitMs:500,elapsedBefore:after.elapsed,elapsedAfter:afterSettled.elapsed,paused:afterSettled.paused};
  assert.equal(afterSettled.elapsed,after.elapsed,'Worker adopted native time after Pause');assert.equal(afterSettled.paused,true);
  await page.screenshot({path:join(out,`${id}.png`)});await persist();
  assert(sample.nativeSeconds>0,'Running observation made no native progress');assert(!diagnostics.overflow,'Worker diagnostic ring overflowed');await context.close();
 }
 report.summary=speeds.flatMap(speed=>['baseline','candidate'].map(mode=>{const rows=report.samples.filter(s=>s.speed===speed&&s.mode===mode);return{speed,mode,throughput:stats(rows.map(s=>s.achievedSpeed)),steadyThroughput:stats(rows.map(s=>s.steadyState?.achievedSpeed)),inputLatency:stats(rows.flatMap(s=>s.diagnostics.inputs.map(r=>r.ms))),usableWorkspaceLatency:stats(rows.flatMap(s=>s.diagnostics.inputs.map(r=>r.usableWorkspaceMs))),interruptedSamples:rows.filter(s=>s.interrupted).length};}));
 report.performanceTarget={scope:'Internal representative-workload target, not hardware-universal',allCandidate10xWindowsAtLeast95:report.samples.filter(s=>s.mode==='candidate'&&s.speed===10).every(s=>s.steadyState?.achievedSpeed>=9.5),steady10x:9.5,inputP95Ms:200,inputMaxMs:500,met:report.summary.filter(r=>r.mode==='candidate').every(r=>(r.speed!==10||r.steadyThroughput.p50>=9.5)&&r.inputLatency.p95<200&&r.inputLatency.max<500)};
 report.passed=report.errors.length===0&&report.samples.length===speeds.length*rounds*(sanityOnly?1:2)&&report.samples.every(s=>s.completed&&!s.interrupted&&s.diagnostics.inputs.every(r=>r.runningUi&&r.completed));await persist();assert(report.passed,'Diagnostic observation interrupted or browser errors occurred; retain evidence, do not claim clean active-work measurement');
}catch(error){report.failure=error.stack||String(error);await persist();throw error;}finally{await browser?.close();server?.kill();baselineServer?.kill();}
console.log(JSON.stringify({passed:report.passed,output:out,summary:report.summary},null,2));
