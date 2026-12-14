// Bounded diagnostic only. Never adopts a measured state into an earned campaign.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {step,getView,profileNativeWork} from '../src/engine.js';
import {makeAuditPair,describeActivity} from './helpers/v047-active-audit-scenario.mjs';
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const sourceFiles=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?sourceFiles(`${dir}/${e.name}`):[`${dir}/${e.name}`]).sort();
const sourceHash=()=>hash(sourceFiles('src').map(p=>[p,hash(readFileSync(p).toString('base64'))]));
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
const summarize=a=>({samples:a.length,medianMs:median(a),minMs:Math.min(...a),maxMs:Math.max(...a)});
const timed=fn=>{const start=performance.now(),value=fn();return {value,ms:performance.now()-start};};
const helperHash=()=>hash(readFileSync(new URL('./helpers/v047-active-audit-scenario.mjs',import.meta.url)).toString());
const fixtureHelperSha256=helperHash(),sourceSha256=sourceHash(),pair=makeAuditPair(),seeds={baseline:pair.baseline,addedActive:pair.active},seedHashes=Object.fromEntries(Object.entries(seeds).map(([k,s])=>[k,hash(s)]));
const rows=[],duration=30,microstep=.25;
// Warm projection/runtime once per condition without touching the measured seeds.
for(const seed of Object.values(seeds)){const s=structuredClone(seed);getView(s);s.paused=false;s.speed=1;step(s,microstep);}
for(let repetition=0;repetition<3;repetition++)for(const condition of repetition%2?['addedActive','baseline']:['baseline','addedActive']){
 const state=structuredClone(seeds[condition]);state.paused=false;state.speed=1;
 const startedAt=state.elapsed,activityStart=describeActivity(state),stateBeforeRead=hash(state),projectionPhases=[],projection=timed(()=>getView(state,{profile:(phase,ms)=>projectionPhases.push({phase,ms})}));
 const json=timed(()=>JSON.stringify(projection.value)),clone=timed(()=>structuredClone(state));
 assert.equal(hash(state),stateBeforeRead,'Projection or clone mutated the state');
 const phases=new Map();let steps=0,stop=null;
 const native=timed(()=>profileNativeWork(()=>{
  while(state.elapsed-startedAt<duration-1e-8){const before=state.elapsed;step(state,microstep);steps++;if(state.elapsed===before){stop={reason:'Native engine stopped; no force-resume',paused:state.paused,event:state.event?.id??null,ending:state.ending?.kind??null};break;}assert.ok(state.elapsed-startedAt<=duration+1e-8,'Unexpected speed/native duration');}
 },(phase,ms)=>{const row=phases.get(phase)||{calls:0,ms:0};row.calls++;row.ms+=ms;phases.set(phase,row);}));
 const nativeSeconds=state.elapsed-startedAt;
 rows.push({repetition:repetition+1,condition,seedStateSha256:seedHashes[condition],controlPreparation:{paused:false,speed:1},initialMeasuredStateSha256:stateBeforeRead,closingStateSha256:hash(state),startedAt,closingElapsed:state.elapsed,nativeSeconds,requestedNativeSeconds:duration,completed:nativeSeconds===duration,steps,stop,activityStart,activityEnd:describeActivity(state),nativeWallMs:native.ms,effectiveNativeSecondsPerWallSecond:nativeSeconds/(native.ms/1000),projectionMs:projection.ms,projectionPhases:projectionPhases.sort((a,b)=>b.ms-a.ms),serializedViewBytes:Buffer.byteLength(json.value),serializeViewMs:json.ms,stateStructuredCloneMs:clone.ms,nativePhases:[...phases].map(([phase,v])=>({phase,...v})).sort((a,b)=>b.ms-a.ms)});
 console.error(JSON.stringify({repetition:repetition+1,condition,nativeSeconds,nativeWallMs:native.ms,projectionMs:projection.ms}));
}
for(const [k,s]of Object.entries(seeds))assert.equal(hash(s),seedHashes[k],'Immutable seed changed');
assert.equal(sourceHash(),sourceSha256,'Runtime source changed during paired profile');
assert.equal(helperHash(),fixtureHelperSha256,'Fixture helper changed during profile');
const summary=Object.fromEntries(['baseline','addedActive'].map(condition=>{const r=rows.filter(x=>x.condition===condition);return [condition,{nativeWall:summarize(r.map(x=>x.nativeWallMs)),projection:summarize(r.map(x=>x.projectionMs)),stateStructuredClone:summarize(r.map(x=>x.stateStructuredCloneMs)),serializeView:summarize(r.map(x=>x.serializeViewMs)),serializedViewBytes:r.map(x=>x.serializedViewBytes),allCompleted:r.every(x=>x.completed)}];}));
const report={scope:'Three alternating paired 30-native-second Node runs from immutable same-seed authored action variants. Original .25-second native steps at speed1. No campaign replay, adopted advancement, or runtime changes. Projection/JSON/clone measured separately before stepping. Baseline retains all pre-existing background work and is not globally idle. Existing phase labels only; unlabelled native work remains included in total. Phase durations may be inclusive and are not summed as mutually exclusive costs. This is not browser worker/render/input latency.',node:process.version,measuredAt:new Date().toISOString(),sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sourceSha256,fixtureHelperSha256,provenance:pair.provenance,actions:pair.actions,seedHashes,summary,nativeMedianChangePercent:(summary.addedActive.nativeWall.medianMs/summary.baseline.nativeWall.medianMs-1)*100,projectionMedianChangePercent:(summary.addedActive.projection.medianMs/summary.baseline.projection.medianMs-1)*100,rows};
writeFileSync(process.argv[2]??'docs/qa/v047-active-node-profile.json',JSON.stringify(report,null,2)+'\n');
