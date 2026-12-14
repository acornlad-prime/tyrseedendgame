import test from 'node:test';
import assert from 'node:assert/strict';
import {MessageChannel} from 'node:worker_threads';
import {createSimulationMessageHandler,createSimulationTaskYield} from '../src/cooperative-simulation.js';
import {readFileSync} from 'node:fs';
import {advanceRealtime,realtimeStepSeconds,canAdvanceRealtime,act,profileNativeWork,restoreGame,createGame} from '../src/engine.js';
function harness({yieldTask=()=>Promise.resolve(),clock=()=>0,advance}={}){
 const messages=[];
 const handler=createSimulationMessageHandler({advanceRealtime:advance||((s)=>{s.elapsed+=.25;return .025;}),realtimeStepSeconds:()=>.025,canAdvanceRealtime:s=>!s.paused,act:()=>({ok:true}),profileNativeWork:f=>f(),engineBuild:'test',postMessage:r=>messages.push(structuredClone(r)),now:clock,yieldTask});
 return {messages,send:data=>handler({data})};
}
const request=(id=1,state={elapsed:0,paused:false})=>({id,kind:'realtime',state,seconds:.2,selectedSite:'home'});
test('uncancelled batch retains eight exact steps and supplied debt; no extra step for insufficient debt',async()=>{
 const h=harness();await h.send(request());assert.equal(h.messages[0].steps,8);assert.equal(h.messages[0].state.elapsed,2);assert.equal(h.messages[0].consumed,.19999999999999998);
 await h.send({...request(2),seconds:.024});assert.equal(h.messages[1].steps,0);
 let time=0;const budget=harness({clock:()=>time,advance:s=>{s.elapsed+=.25;time+=81;return .025;}});await budget.send(request());assert.equal(budget.messages[0].steps,2);assert.equal(budget.messages[0].consumed,.05);
});
test('midbatch discard stops before next quarterstep, emits only small cancellation, clears acknowledgements, admits new authority',async()=>{
 let release,firstYield=true;const h=harness({yieldTask:()=>{if(!firstYield)return Promise.resolve();firstYield=false;return new Promise(r=>{release=r;});}});
 const old=h.send(request());await Promise.resolve();assert(release);
 await h.send({kind:'discard'});release();await old;
 assert.deepEqual(Object.keys(h.messages[0]).sort(),['cancelled','consumed','engineBuild','id','nativeMs','steps']);assert.equal(h.messages[0].steps,1);assert.equal(h.messages[0].consumed,0);
 await h.send({id:2,kind:'realtime',acceptedId:1,seconds:.2});assert.match(h.messages[1].error,/acknowledgement/);
 await h.send(request(3,{elapsed:9,paused:false}));assert.equal(h.messages[2].state.elapsed,11);assert.equal(h.messages[2].steps,8);assert.equal(h.messages[2].cancelled,undefined);
});
test('discard before queued continuation cancels both obsolete requests without interleaving jobs',async()=>{
 let release,advances=0;const h=harness({advance:s=>{advances++;s.elapsed+=.25;return .025;},yieldTask:()=>new Promise(r=>{release=r;})});
 const first=h.send(request(1));await Promise.resolve();const queued=h.send(request(2));await h.send({kind:'discard'});release();await Promise.all([first,queued]);assert.equal(advances,1);assert.deepEqual(h.messages.map(x=>[x.id,x.cancelled,x.steps]),[[1,true,1],[2,true,0]]);
});
test('published acknowledgement is discarded and cannot be reused',async()=>{
 const h=harness();await h.send(request());await h.send({kind:'discard'});await h.send({id:2,kind:'realtime',acceptedId:1,seconds:.2});assert.match(h.messages[1].error,/acknowledgement/);
});
test('MessageChannel task scheduler lets a queued discard message run, without timers or priority yield',async()=>{
 const yieldTask=createSimulationTaskYield({MessageChannel,scheduler:{yield:()=>{throw Error('Do not use priority continuation');}}});const control=new MessageChannel();let h;
 try{
  control.port1.onmessage=()=>h.send({kind:'discard'});
  let n=0;h=harness({yieldTask,advance:s=>{s.elapsed+=.25;if(++n===1)control.port2.postMessage('discard');return .025;}});
  await h.send(request());assert.equal(h.messages[0].cancelled,true);assert(n<8);assert.equal(h.messages[0].consumed,0);assert(!('state' in h.messages[0]));
 }finally{yieldTask.close();control.port1.close();control.port2.close();}
});
test('real native uncancelled task batches exactly match synchronous quartersteps and paused state remains unyielded',async()=>{
 const yieldTask=createSimulationTaskYield({MessageChannel}),messages=[];let yields=0;
 const handler=createSimulationMessageHandler({advanceRealtime,realtimeStepSeconds,canAdvanceRealtime,act,profileNativeWork,engineBuild:'test',postMessage:r=>messages.push(structuredClone(r)),yieldTask:()=>{yields++;return yieldTask();}});
 try{
  const expected=restoreGame(JSON.parse(readFileSync(new URL('../docs/qa/performance-v061-trace/trace-input.json',import.meta.url))));expected.paused=false;expected.speed=10;
  let acceptedId;
  for(let id=1;id<=3;id++){
   await handler({data:{id,kind:'realtime',seconds:.2,selectedSite:expected.selectedSite,...(acceptedId?{acceptedId}:{state:structuredClone(expected)})}});
   const reply=messages.at(-1);assert(!reply.error,reply.error);let consumed=0;
   for(let i=0;i<reply.steps;i++)consumed+=advanceRealtime(expected,.2-consumed);
   assert.equal(reply.consumed,consumed);assert.deepEqual(reply.state,expected);acceptedId=id;
  }
  const count=yields;const paused=structuredClone(expected);paused.paused=true;
  await handler({data:{id:4,kind:'realtime',state:paused,seconds:.2}});assert.equal(yields,count);
 }finally{yieldTask.close();}
});

test('next and wait retain indivisible owner calls without task yields',async()=>{
 const messages=[],calls=[];let yields=0;
 const handler=createSimulationMessageHandler({advanceRealtime:()=>{throw Error('No realtime call');},realtimeStepSeconds:()=>.025,canAdvanceRealtime:()=>true,act:(s,a,p)=>{calls.push([a,p]);return a==='next'?{continuation:(function*(){s.elapsed++;return {ok:true};})()}:{ok:true};},profileNativeWork:f=>f(),engineBuild:'test',postMessage:x=>messages.push(x),yieldTask:()=>{yields++;return Promise.resolve();}});
 await handler({data:{id:1,kind:'next',token:1,state:{elapsed:0},payload:{}}});
 await handler({data:{id:2,kind:'wait',state:{elapsed:1},waitId:'work'}});
 assert.equal(yields,0);assert.equal(messages[0].state.elapsed,1);assert.equal(messages[0].done,true);assert.equal(messages[1].result.ok,true);assert.deepEqual(calls.map(x=>x[0]),['next','wait-project']);
});

test('actual next continuation and bounded wait match their existing synchronous native calls',async()=>{
 const initial=createGame(),messages=[];let yields=0;
 const handler=createSimulationMessageHandler({advanceRealtime,realtimeStepSeconds,canAdvanceRealtime,act,profileNativeWork,engineBuild:'test',postMessage:r=>messages.push(structuredClone(r)),yieldTask:()=>{yields++;return Promise.resolve();}});
 const expectedNext=structuredClone(initial),start=act(expectedNext,'next',{cooperative:true}),step=start.continuation?.next();
 await handler({data:{id:1,kind:'next',token:1,state:structuredClone(initial),selectedSite:initial.selectedSite,payload:{}}});
 assert.deepEqual(messages[0].state,expectedNext);assert.deepEqual(messages[0].result,step?step.value:start);assert.equal(messages[0].done,step?step.done:true);
 const expectedWait=structuredClone(initial),wait=act(expectedWait,'wait-project',{id:'missing-work',seconds:.25});
 await handler({data:{id:2,kind:'wait',state:structuredClone(initial),waitId:'missing-work'}});
 assert.deepEqual(messages[1].state,expectedWait);assert.deepEqual(messages[1].result,wait);assert.equal(yields,0);
});
