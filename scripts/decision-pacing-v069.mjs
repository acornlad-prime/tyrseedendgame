/** Paired, bounded, whole-engine earned segments. Never a fresh campaign or human study. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,renameSync,appendFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync,gzipSync} from 'node:zlib';
import {fingerprintFiles} from './build.mjs';
export const PACING_INPUTS='docs/qa/decision-pass-v069/pacing-inputs.json';
export const hash=b=>createHash('sha256').update(typeof b==='string'||Buffer.isBuffer(b)?b:JSON.stringify(b)).digest('hex');
export function loadPacingInput(e){
 assert(['earned','earned-archive','immutable-earned-browser-export'].includes(e.kind));assert.deepEqual(e.assistance,[]);
 const bytes=readFileSync(e.path);assert.equal(hash(bytes),e.sha256);assert.equal(hash(readFileSync(e.provenancePath)),e.provenanceSha256);
 if(e.member){const bundle=JSON.parse(gunzipSync(Buffer.from(bytes.toString(),'base64')));assert.deepEqual(bundle.assistance,[]);assert.equal(hash(bundle.files[e.member]),e.memberSha256);return JSON.parse(bundle.files[e.member]);}
 return JSON.parse(bytes);
}
const strip=html=>html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const copy=x=>JSON.parse(JSON.stringify(x));
export function administrativeCounts(events){
 const intent=new Map();for(const e of events.filter(e=>e.kind==='paid-command'))intent.set(e.intent,(intent.get(e.intent)||0)+1);
 return {reviews:events.filter(e=>e.kind==='review').length,quotes:events.filter(e=>e.kind==='quote').length,paidCommands:events.filter(e=>e.kind==='paid-command').length,repeatedSameIntentCommands:[...intent.values()].reduce((n,x)=>n+Math.max(0,x-1),0),humanClicks:null,definition:'Actual script review/quote/command events, grouped by declared objective. Native microsteps and automatic owner reviews are not player clicks.'};
}
export function summarizePacing(events,{reason,nativeSeconds}){
 const boundaries=events.filter(e=>e.kind==='decision-boundary');return {firstMeaningfulBoundaryNativeSeconds:boundaries[0]?.nativeSeconds??null,decisionBoundaries:boundaries.map(e=>({at:e.nativeSeconds,decision:e.decision})),reachedMeaningfulBoundary:boundaries.length>0,rightCensored:!boundaries.length,censorReason:boundaries.length?null:reason,observedNativeSeconds:nativeSeconds,administration:administrativeCounts(events),hiddenConstraintHumanMetric:null,hiddenConstraintScope:'Native quotes and default renderer text are recorded, but screen-only comprehension is a separate browser assessment. Absence of a verbatim reason is not automatically a hidden human constraint.'};
}
function compactView(v,e,operations){
 if(e.policy==='first-feeder')return {organs:v.organs.filter(o=>['feeder','collector','senses'].includes(o.id)).map(({id,name,cost,duration,disabledReason})=>({id,name,cost,duration,disabledReason})),localFood:v.localHabitat?.flow,objective:v.objective};
 if(e.policy==='relocate-feeder')return {options:v.regionalMobility.options.filter(o=>o.sourceId==='hollow'&&o.organId==='feeder'),jobs:v.regionalMobility.jobs,foodConstraint:v.localHabitat?.flow?.limitation};
 const id=e.policy==='support-maturity'?'ocn_s_atlantic':'as_west',p=v.planetaryInvasion,t=p?.theaters?.find(t=>t.id===id);
 return {theaterId:id,defaultOperationsText:p?strip(operations.planetaryDecisionPanel(p,id)):'',holder:t?{name:t.name,workReason:t.workReason,health:t.health,remainingMaturationWorkKg:t.remainingMaturationWorkKg,immatureKg:t.immatureKg,harvestAccess:t.harvestAccess}:null,awakening:p?.awakening?{objective:p.awakening.objective,huntActions:p.awakening.huntActions,integrate:p.awakening.integrate,departurePressures:p.awakening.departurePressures}:null};
}
export async function runPacingSegment({runtimeRoot=process.cwd(),entry,output,sourceIdentity}={}){
 assert(entry&&output);const e=entry,limits=e.budgets;assert(limits.maxNativeSeconds>0&&limits.maxNativeSeconds<=900);assert(limits.maxComputeMs>0&&limits.maxComputeMs<=60000);
 mkdirSync(output);const engine=await import(pathToFileURL(resolve(runtimeRoot,'src/engine.js'))),operations=await import(pathToFileURL(resolve(runtimeRoot,'src/planetary-operations-ui.js')));
 const raw=loadPacingInput(e),s=engine.restoreGame(structuredClone(raw)),initialElapsed=s.elapsed,events=[],nativePhases=new Map();let steps=0,reason='initialized',error=null,projectionCalls=0,projectionMs=0,nativeMs=0,actionMs=0,checkpointMs=0,lastCheckpoint=0,firstPaid=false,jobId=null,initialBroodIds=s.planetaryNeuralSupport?.holders?.ocn_s_atlantic?.broods?.map(b=>b.id)||[];
 const start=performance.now(),emit=(kind,detail={})=>{const event={sequence:events.length+1,kind,nativeSeconds:s.elapsed-initialElapsed,...detail};events.push(event);appendFileSync(join(output,'trace.jsonl'),JSON.stringify(event)+'\n');};
 const atomic=(name,bytes)=>{writeFileSync(join(output,name+'.tmp'),bytes);renameSync(join(output,name+'.tmp'),join(output,name));};
 const checkpoint=()=>{const t=performance.now();atomic('checkpoint.json.gz',gzipSync(JSON.stringify({kind:'disposable-unassisted-native-segment',inputSha256:e.sha256,policy:e.policy,sourceIdentity,assistance:[],state:s})));checkpointMs+=performance.now()-t;lastCheckpoint=performance.now();};
 const review=label=>{const t=performance.now(),v=engine.getView(s);projectionCalls++;projectionMs+=performance.now()-t;const visible=compactView(v,e,operations);emit('review',{label,visible});return v;};
 const quote=(action,payload,v)=>{
  let q;if(action==='build'){const o=v.organs.find(o=>o.id===payload.id);q={ok:!o.disabledReason,reason:o.disabledReason,cost:o.cost,duration:o.duration};}
  else if(action==='regional-mobility-start'){const o=v.regionalMobility.options.find(o=>o.organId===payload.organId&&o.sourceId===payload.sourceId&&o.targetId===payload.targetId);q=o?{ok:!o.disabledReason,reason:o.disabledReason,cost:o.fee,duration:o.duration,originalCapital:o.capital}:{ok:false,reason:'No displayed relocation option'};}
  else q=engine.quotePlanetaryInvasion(s,action,payload);
  emit('quote',{action,payload,quote:copy(q)});return q;
 };
 const command=(action,payload,intent)=>{const t=performance.now(),before=s.elapsed,result=engine.act(s,action,payload);actionMs+=performance.now()-t;assert.equal(s.elapsed,before);emit('paid-command',{action,payload,intent,result:copy(result)});assert(result.ok,result.message||result.reason);return result;};
 const boundary=(decision,detail={})=>emit('decision-boundary',{decision,...detail});
 const meaningfulSignal=()=>{
  if(e.policy==='first-feeder')return firstPaid&&!s.projects.some(p=>p.id===jobId)?'The paid feeder is installed; choose the next body role or route':null;
  if(e.policy==='relocate-feeder')return jobId&&!s.regionalMobility.jobs.some(j=>j.id===jobId)?'The moved feeder is installed at the receiving region; choose further expansion or supply':null;
  if(e.policy==='support-maturity'){const h=s.planetaryNeuralSupport.holders.ocn_s_atlantic;return initialBroodIds.some(id=>!h.broods.some(b=>b.id===id))?'An already-paid neural brood has matured; review remaining cortex work and operating supply':null;}
  if(e.policy==='hunt-survey'){const h=s.planetaryAwakening.hunt.sorties.find(x=>x.id==='planetary-hunt-1');return h?.encounter?.revealed?'The survey resolves cargo options; choose an actual capture focus or recall':null;}
  if(e.policy==='integration')return s.planetaryAwakening.integration.completedAt!=null?'Integration is complete; departure remains a separate choice':null;
  return null;
 };
 try{
  atomic('initial.json.gz',gzipSync(JSON.stringify(s)));checkpoint();emit('initial',{elapsed:s.elapsed,inputKind:e.kind,restoredChanged:hash(s)!==hash(raw),inheritedPaidWork:e.policy==='support-maturity'?initialBroodIds:undefined});let v=review('Initial player-facing options');
  if(e.policy==='first-feeder'){quote('build',{id:'feeder'},v);}
  if(e.policy==='relocate-feeder'){const p={sourceId:'hollow',targetId:'marsh',organId:'feeder'};const q=quote('regional-mobility-start',p,v);assert(q.ok,q.reason);command('regional-mobility-start',p,'Move existing feeding capacity to a region with remaining food');jobId=s.regionalMobility.jobs.at(-1).id;}
  if(e.policy==='cleanup-block'){
   const p={theaterId:'as_west',sourceKeys:['theater:as_west'],confirm:true},q=quote('planetary-invasion-cleanup-start',p,v);assert.equal(q.ok,false,'This policy measures the known exhausted-held-ground stop, never submits an unbounded world order');boundary('Cleanup cannot continue on exhausted controlled ground; inspect remaining named ground, custody or physical expansion',{constraint:q.reason});emit('setback',{createsChoice:true,waitingAloneResolves:false,reason:q.reason});reason='known-initial-decision';
  }
  if(!reason||reason==='initialized'){
   if(s.paused){const result=engine.act(s,'pause');assert(result.ok);emit('control',{action:'pause',result});}
   while(reason==='initialized'){
    const signal=meaningfulSignal();if(signal){boundary(signal);reason='meaningful-boundary';break;}
    if(!engine.canAdvanceRealtime(s)){boundary('Native engine stopped for an event, warning, aftermath or ending',{event:s.event||null,paused:s.paused,ending:s.ending});reason='native-decision';break;}
    if(performance.now()-start>=limits.maxComputeMs){reason='compute-budget';break;}
    if(s.elapsed-initialElapsed+.25>limits.maxNativeSeconds+1e-8){reason='native-budget';break;}
    const before=s.elapsed,t=performance.now();engine.profileNativeWork(()=>engine.advanceRealtime(s,engine.realtimeStepSeconds(s)),(phase,ms)=>{const p=nativePhases.get(phase)||{calls:0,ms:0};p.calls++;p.ms+=ms;nativePhases.set(phase,p);});nativeMs+=performance.now()-t;steps++;assert(s.elapsed>before&&s.elapsed-before<=.25000001,'Full-engine stepping must advance exactly one native microstep');
    if(e.policy==='first-feeder'&&!firstPaid&&s.sites.find(t=>t.id===s.selectedSite).biomass>=18){v=review('Reserve reached the displayed first-feeder cost');const q=quote('build',{id:'feeder'},v);if(q.ok){boundary('First feeding body is affordable; choose feeding rather than save for sensing or energy');command('build',{id:'feeder'},'Establish first feeding organ');firstPaid=true;jobId=s.projects.at(-1).id;}else{reason='new-blocking-constraint';boundary('The displayed reserve threshold is no longer sufficient',{constraint:q.reason});}}
    if(performance.now()-lastCheckpoint>=5000){checkpoint();console.log(JSON.stringify({id:e.id,status:'progress',steps,nativeSeconds:s.elapsed-initialElapsed,computeMs:performance.now()-start}));}
   }
  }
 }catch(err){reason='exception';error=String(err.stack||err);emit('failure',{error});}
 finally{
  if(!s.paused){const r=engine.act(s,'pause');assert(r.ok);emit('control',{action:'pause',result:r});}
  // Capture actual terminal constraints/options only at the boundary, not every tick.
  try{review('Terminal decision or explicit censor');}catch(err){error||=String(err.stack||err);reason='exception';}
  emit('stop',{reason,error});checkpoint();atomic('terminal.json.gz',gzipSync(JSON.stringify(s)));
 }
 assert.equal(hash(readFileSync(e.path)),e.sha256,'Immutable earned input changed');
 const result={kind:'decision-pacing-segment-v069',id:e.id,phase:e.phase,policy:e.policy,input:e,sourceIdentity,assistance:[],wholeNativeEngine:true,nativeMicrostepSeconds:.25,initialElapsed,terminalElapsed:s.elapsed,nativeSeconds:s.elapsed-initialElapsed,steps,reason,error,limits,computeMs:performance.now()-start,timings:{nativeMs,projectionMs,projectionCalls,actionMs,checkpointMs},nativePhases:[...nativePhases].map(([phase,row])=>({phase,...row})).sort((a,b)=>b.ms-a.ms),metrics:summarizePacing(events,{reason,nativeSeconds:s.elapsed-initialElapsed}),events,terminal:{paused:s.paused,ending:s.ending,stateSha256:hash(s)},artifacts:['initial.json.gz','terminal.json.gz','checkpoint.json.gz','trace.jsonl'].map(path=>({path,sha256:hash(readFileSync(join(output,path)))})),scope:'Scripted earned-save continuation of this bounded objective only. No resource, population, consent, work, travel or ending grants. Not a full campaign, human click study or resumed live play.'};
 atomic('result.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({id:e.id,reason,nativeSeconds:result.nativeSeconds,computeMs:result.computeMs,boundaries:result.metrics.decisionBoundaries,error}));return result;
}
export async function measureDecisionPacing({runtimeRoot=process.cwd(),output,only=null}={}){
 assert(output);mkdirSync(output);const manifest=JSON.parse(readFileSync(PACING_INPUTS)),source=await fingerprintFiles(resolve(runtimeRoot,'src')),sourceIdentity={sha256:source.sha256,files:source.files};
 writeFileSync(join(output,'executed-instrument.mjs'),readFileSync(fileURLToPath(import.meta.url)));writeFileSync(join(output,'executed-inputs.json'),readFileSync(PACING_INPUTS));
 const entries=only?manifest.entries.filter(e=>only.split(',').includes(e.id)):manifest.entries;assert(entries.length);const reports=[];
 for(const entry of entries)reports.push(await runPacingSegment({runtimeRoot,entry,output:join(output,entry.id),sourceIdentity}));
 assert.equal((await fingerprintFiles(resolve(runtimeRoot,'src'))).sha256,source.sha256,'Source changed during measurement');
 const result={kind:'decision-pacing-v069',inputManifestSha256:hash(readFileSync(PACING_INPUTS)),instrumentSha256:hash(readFileSync(fileURLToPath(import.meta.url))),sourceSha256:source.sha256,reports:reports.map(r=>({id:r.id,path:r.id+'/result.json',sha256:hash(readFileSync(join(output,r.id,'result.json'))),reason:r.reason,nativeSeconds:r.nativeSeconds,computeMs:r.computeMs,metrics:r.metrics})),scope:'Same immutable phase checkpoints, no assistance. Every child has exact native and compute limits, a semantic trace and safe terminal. Browser comprehension and human timing are separate.'};writeFileSync(join(output,'result.json'),JSON.stringify(result,null,2)+'\n');return result;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const a=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));await measureDecisionPacing({runtimeRoot:a.runtimeRoot,output:a.output,only:a.only});}
