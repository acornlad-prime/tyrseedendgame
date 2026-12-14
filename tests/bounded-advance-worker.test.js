import test from 'node:test';
import assert from 'node:assert/strict';
import {MessageChannel} from 'node:worker_threads';
import {createSimulationMessageHandler,createSimulationTaskYield} from '../src/cooperative-simulation.js';
import {createGame,act,restoreGame,profileNativeWork} from '../src/engine.js';

const request=(id=1,state={elapsed:0,paused:true})=>({id,kind:'wait',waitAction:'advance-until-step',state});
function harness({action,now=()=>0,yieldTask=()=>Promise.resolve()}={}){
 const messages=[],calls=[];
 const handler=createSimulationMessageHandler({act:(s,a,p)=>{calls.push([a,p]);return action? action(s,a,p):(s.elapsed+=.25,{ok:true,waiting:true});},profileNativeWork:f=>f(),engineBuild:'test',postMessage:r=>messages.push(structuredClone(r)),now,yieldTask});
 return {messages,calls,send:data=>handler({data})};
}
test('bounded advance publishes at most eight ordinary native quartersteps, never a larger step',async()=>{
 const h=harness();await h.send(request());
 assert.equal(h.messages[0].steps,8);assert.equal(h.messages[0].state.elapsed,2);assert.equal(h.messages[0].consumed,0);
 assert.equal(h.calls.length,8);assert(h.calls.every(([action,payload])=>action==='advance-until-step'&&Object.keys(payload).length===0));
});
test('bounded batch stops after indivisible step crossing the 160 ms compute budget',async()=>{
 let ms=0;const h=harness({now:()=>ms,action:s=>{s.elapsed+=.25;ms+=81;return {ok:true,waiting:true};}});
 await h.send(request());assert.equal(h.calls.length,2);assert.equal(h.messages[0].steps,2);assert.equal(h.messages[0].state.elapsed,.5);
});
test('every native stop result is published without another step',async()=>{
 for(const status of ['condition','decision','threat','loss','blocked','budget','ended']){
  const h=harness({action:s=>{s.elapsed+=.25;return s.elapsed===.5?{ok:true,waiting:false,summary:{status}}:{ok:true,waiting:true};}});
  await h.send(request());assert.equal(h.calls.length,2,status);assert.equal(h.messages[0].state.elapsed,.5,status);assert.equal(h.messages[0].result.summary.status,status);
 }
 const stopped=harness({action:()=>({ok:false,reason:'Unavailable'})});await stopped.send(request());assert.equal(stopped.calls.length,1);assert.equal(stopped.messages[0].steps,0);
 const stalled=harness({action:()=>({ok:true,waiting:true})});await stalled.send(request());assert.equal(stalled.calls.length,1);assert.equal(stalled.messages[0].state.elapsed,0);
});
test('discard between quartersteps cancels speculative publication and queued work',async()=>{
 let release;const h=harness({yieldTask:()=>new Promise(resolve=>{release=resolve;})});
 const old=h.send(request());await Promise.resolve();assert(release);
 const queued=h.send(request(2));await h.send({kind:'discard'});release();await Promise.all([old,queued]);
 assert.equal(h.calls.length,1);assert.deepEqual(h.messages.map(r=>[r.id,r.cancelled,r.steps]),[[1,true,1],[2,true,0]]);
 for(const r of h.messages){assert(!('state' in r));assert(!('result' in r));assert.equal(r.consumed,0);}
});
test('discarded wait does not prevent later explicit authority, or create reusable realtime receipts',async()=>{
 let release,first=true;const h=harness({yieldTask:()=>first?(first=false,new Promise(r=>{release=r;})):Promise.resolve()});
 const old=h.send(request());await Promise.resolve();await h.send({kind:'discard'});release();await old;
 await h.send(request(2,{elapsed:10,paused:true}));assert.equal(h.messages.at(-1).state.elapsed,12);
 await h.send({id:3,kind:'realtime',acceptedId:2,seconds:1});assert.match(h.messages.at(-1).error,/acknowledgement/);
});
test('MessageChannel yield permits a real queued discard before bounded work finishes',async()=>{
 const yieldTask=createSimulationTaskYield({MessageChannel}),control=new MessageChannel();let h,n=0;
 try{
  control.port1.onmessage=()=>h.send({kind:'discard'});
  h=harness({yieldTask,action:s=>{s.elapsed+=.25;if(++n===1)control.port2.postMessage('discard');return {ok:true,waiting:true};}});
  await h.send(request());assert.equal(h.messages[0].cancelled,true);assert(n<8);assert(!('state' in h.messages[0]));
 }finally{yieldTask.close();control.port1.close();control.port2.close();}
});
test('real bounded owner matches serial quarterstep actions, budget, JSON save and exact restore',async()=>{
 // Authored unit fixture, not an earned campaign or progression claim.
 const input=createGame(),messages=[];
 assert(act(input,'advance-until-start',{kind:'threat',maxSeconds:2.25}).ok);
 const expected=structuredClone(input);
 const handler=createSimulationMessageHandler({act,profileNativeWork,engineBuild:'test',postMessage:r=>messages.push(structuredClone(r)),now:()=>0,yieldTask:()=>Promise.resolve()});
 let state=structuredClone(input),calls=0;
 for(let id=1;state.advanceUntil.active&&id<=10;id++){
  const before=state.elapsed;await handler({data:request(id,state)});const reply=messages.at(-1);assert(!reply.error,reply.error);
  let result;do{result=act(expected,'advance-until-step',{});calls++;}while(result.waiting&&expected.elapsed<reply.state.elapsed);
  assert.deepEqual(reply.result,result);assert.deepEqual(reply.state,expected);assert.equal(reply.steps,(reply.state.elapsed-before)*4);
  assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(reply.state))),reply.state);state=reply.state;
 }
 assert.equal(state.elapsed,2.25);assert.equal(calls,9);assert.equal(messages.length,2);assert.equal(state.advanceUntil.last.status,'budget');assert.equal(state.paused,true);
});
