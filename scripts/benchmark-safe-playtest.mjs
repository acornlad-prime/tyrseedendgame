#!/usr/bin/env node
// Diagnostic forks only. Never resumes or replaces the user's live campaign.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,renameSync,readdirSync,openSync,fsyncSync,closeSync} from 'node:fs';
import {resolve,join,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {MessageChannel} from 'node:worker_threads';
import * as engine from '../src/engine.js';
import {createSimulationMessageHandler,createSimulationTaskYield} from '../src/cooperative-simulation.js';

const [baselineArg,inputArg,outputArg,secondsArg='2',samplesArg='3']=process.argv.slice(2);
assert(baselineArg&&inputArg&&outputArg,'Usage: node scripts/benchmark-safe-playtest.mjs BASELINE_ROOT INPUT_JSON[.gz] NEW_OUTPUT_DIR [NATIVE_SECONDS=2] [SAMPLES=3]');
const seconds=Number(secondsArg),samples=Number(samplesArg);
assert(Number.isFinite(seconds)&&seconds>=.25&&seconds<=30&&Number.isInteger(seconds*4),'Native budget must be quarter-seconds, at most 30');
assert(Number.isInteger(samples)&&samples>=1&&samples<=7,'Choose 1–7 paired samples');
const root=fileURLToPath(new URL('../',import.meta.url)),baselineRoot=resolve(baselineArg),inputPath=resolve(inputArg),output=resolve(outputArg);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex'),hash=value=>digest(JSON.stringify(value));
const sourceFiles=dir=>readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en')).flatMap(e=>e.isDirectory()?sourceFiles(join(dir,e.name)):[join(dir,e.name)]);
const sourceHash=()=>hash(sourceFiles(join(root,'src')).map(p=>[relative(root,p),digest(readFileSync(p))]));
const sourceSha256=sourceHash(),baselineHandlerPath=join(baselineRoot,'src/cooperative-simulation.js'),baselineHandlerSha256=digest(readFileSync(baselineHandlerPath));
const baseline=await import(pathToFileURL(baselineHandlerPath));
const bytes=readFileSync(inputPath),raw=JSON.parse(inputPath.endsWith('.gz')?gunzipSync(bytes):bytes);
const clock=()=>performance.now();
const timed=f=>{const start=clock(),value=f();return {value,ms:clock()-start};};
const loaded=timed(()=>engine.restoreGame(raw.state||raw)),input=loaded.value;
assert(!input.event&&!input.ending&&!input.advanceUntil?.active,'Use a nonterminal input without an open decision or bounded advance');
const controls=[{action:'speed',payload:{value:1}},{action:'advance-until-start',payload:{kind:'threat',maxSeconds:seconds}}];
for(const c of controls){const r=engine.act(input,c.action,c.payload);assert(r.ok,r.reason||r.message);}
assert.deepEqual(engine.restoreGame(JSON.parse(JSON.stringify(input))),input,'Initial diagnostic state must restore exactly');
const inputStateSha256=hash(input);
mkdirSync(output); // Never overwrite an earlier run or a source checkpoint.
function durable(name,data){
 const target=join(output,name),temp=target+'.pending';writeFileSync(temp,data);
 const fd=openSync(temp,'r');try{fsyncSync(fd);}finally{closeSync(fd);}renameSync(temp,target);
 const directory=openSync(output,'r');try{fsyncSync(directory);}finally{closeSync(directory);}
}
durable('source-input'+(inputPath.endsWith('.gz')?'.json.gz':'.json'),bytes);
durable('initial-diagnostic.json',JSON.stringify(input)+'\n');
const rows=[];
durable('report.json',JSON.stringify({status:'initialized',inputSha256:digest(bytes),inputStateSha256,sourceSha256,classification:'diagnostic fork, never adopted into live play',restoreValidated:true},null,2)+'\n');

async function run(label,handlerFactory,repetition){
 let state=structuredClone(input),reply,calls=0,publications=0,ownerMs=0,toWorkerCloneMs=0,fromWorkerCloneMs=0,yields=0;
 const phases=new Map(),yieldTask=createSimulationTaskYield({MessageChannel});
 const handler=handlerFactory({...engine,engineBuild:engine.ENGINE_BUILD,
  act:(s,a,p)=>{calls++;const t=timed(()=>engine.act(s,a,p));ownerMs+=t.ms;return t.value;},
  profileNativeWork:(f,record)=>engine.profileNativeWork(f,(phase,ms)=>{phases.set(phase,(phases.get(phase)||0)+ms);record(phase,ms);}),
  postMessage:message=>{const t=timed(()=>structuredClone(message));fromWorkerCloneMs+=t.ms;reply=t.value;publications++;},
  yieldTask:()=>{yields++;return yieldTask();}});
 const cpu=process.cpuUsage(),started=clock();
 try{
  while(state.advanceUntil.active){
   assert(calls<seconds*4+2,'Refusing a stalled or over-budget owner');
   assert(clock()-started<30000,'Sample wall budget exceeded');
   const t=timed(()=>structuredClone({id:publications+1,kind:'wait',waitAction:'advance-until-step',state}));toWorkerCloneMs+=t.ms;
   await handler({data:t.value});assert(reply&&!reply.error&&!reply.cancelled,reply?.error||'Unexpected cancellation');
   state=reply.state;if(!reply.result?.ok||!reply.result.waiting)break;
  }
 }finally{yieldTask.close();}
 const wallMs=clock()-started,cpuUsed=process.cpuUsage(cpu);
 const serialized=timed(()=>JSON.stringify(state)),restored=timed(()=>engine.restoreGame(JSON.parse(serialized.value)));
 assert.deepEqual(restored.value,state,'Terminal diagnostic save must restore exactly');
 assert(state.paused,'A bounded stop must leave time paused');
 const row={label,repetition,wallMs,cpuMs:(cpuUsed.user+cpuUsed.system)/1000,ownerMs,toWorkerCloneMs,fromWorkerCloneMs,
  schedulingAndOtherMs:wallMs-ownerMs-toWorkerCloneMs-fromWorkerCloneMs,publications,ownerCalls:calls,yields,
  nativeSeconds:state.elapsed-input.elapsed,stopStatus:state.advanceUntil.last?.status||null,result:reply.result,
  stateSha256:hash(state),saveBytes:Buffer.byteLength(serialized.value),serializeMs:serialized.ms,restoreMs:restored.ms,
  exactRestore:true,nativePhases:[...phases].map(([phase,ms])=>({phase,ms})).sort((a,b)=>b.ms-a.ms)};
 return {row,state,serialized:serialized.value};
}
// Warm both owners on independent copies. Warmup results are never timed as samples.
for(const [label,factory]of [['baseline',baseline.createSimulationMessageHandler],['batched',createSimulationMessageHandler]])await run(label,factory,0);
let terminal;
for(let repetition=1;repetition<=samples;repetition++){
 const pair={};
 for(const label of repetition%2?['baseline','batched']:['batched','baseline']){
  pair[label]=await run(label,label==='baseline'?baseline.createSimulationMessageHandler:createSimulationMessageHandler,repetition);
  rows.push(pair[label].row);console.error(JSON.stringify(pair[label].row));
 }
 assert.deepEqual(pair.baseline.state,pair.batched.state,'Paired complete native states differ');
 assert.deepEqual(pair.baseline.row.result,pair.batched.row.result,'Paired terminal outcomes differ');
 terminal=pair.batched;durable('terminal-diagnostic.json',terminal.serialized+'\n');
}
assert.equal(hash(input),inputStateSha256,'Immutable diagnostic seed changed');
assert.equal(sourceHash(),sourceSha256,'Runtime source changed during benchmark');
assert.equal(digest(readFileSync(baselineHandlerPath)),baselineHandlerSha256,'Baseline handler changed during benchmark');
const median=xs=>{const a=xs.toSorted((a,b)=>a-b),m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;};
const fields=['wallMs','cpuMs','ownerMs','toWorkerCloneMs','fromWorkerCloneMs','schedulingAndOtherMs','publications','serializeMs','restoreMs'];
const summary=Object.fromEntries(['baseline','batched'].map(label=>[label,Object.fromEntries(fields.map(key=>{const values=rows.filter(r=>r.label===label).map(r=>r[key]);return [key,{median:median(values),min:Math.min(...values),max:Math.max(...values)}];}))]));
const report={status:'verified-local-diagnostic',scope:'Paired Node native-owner and structured-clone measurements, not real browser worker transport, render, input latency or GitHub backup timing. Both handlers use this exact current engine to isolate publication scheduling. No real-time sleeps, skipped microsteps, grants, automatic decisions or live campaign adoption.',
 node:process.version,measuredAt:new Date().toISOString(),sourceCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),sourceSha256,
 benchmarkSha256:digest(readFileSync(fileURLToPath(import.meta.url))),baselineHandlerSha256,candidateHandlerSha256:digest(readFileSync(join(root,'src/cooperative-simulation.js'))),
 input:{path:inputPath,sha256:digest(bytes),bytes:bytes.length,stateSha256:inputStateSha256,restoreMs:loaded.ms,originalElapsed:input.elapsed,provenance:raw.provenance||null},
 controls,requestedNativeSeconds:seconds,samplesPerVariant:samples,summary,rows,exactPairedFullStateAndOutcomeEquality:true,exactTerminalRestore:true,
 terminal:{sha256:digest(terminal.serialized+'\n'),bytes:Buffer.byteLength(terminal.serialized+'\n'),path:'terminal-diagnostic.json',classification:'diagnostic fork, not live earned continuation'},
 remoteBackupVerified:false};
durable('report.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,summary,stopStatus:terminal.row.stopStatus,nativeSeconds:terminal.row.nativeSeconds,exactPairedFullStateAndOutcomeEquality:true,remoteBackupVerified:false},null,2));
