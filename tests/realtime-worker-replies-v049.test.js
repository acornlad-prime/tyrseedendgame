import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MessageChannel} from 'node:worker_threads';
import {advanceRealtime,restoreGame} from '../src/engine.js';

test('immediate accepted worker replies spend only supplied debt and preserve native state',async()=>{
 const channels=[],originalChannel=globalThis.MessageChannel;globalThis.MessageChannel=class extends MessageChannel{constructor(){super();channels.push(this);}};
 const messages=[];globalThis.self={postMessage:value=>messages.push(structuredClone(value))};
 try{
  await import('../src/simulation-worker.js');
  const expected=restoreGame(JSON.parse(readFileSync(new URL('../docs/qa/performance-v061-trace/trace-input.json',import.meta.url))));expected.paused=false;expected.speed=10;
  let acceptedId=null;
  for(let id=1;id<=3;id++){
   const seconds=.2;
   await self.onmessage({data:{id,kind:'realtime',seconds,selectedSite:expected.selectedSite,...(acceptedId?{acceptedId}:{state:structuredClone(expected)})}});
   const reply=messages.at(-1);assert.equal(reply.id,id);assert(!reply.error,reply.error);assert(reply.steps>0&&reply.steps<=8);
   let consumed=0;for(let n=0;n<reply.steps;n++)consumed+=advanceRealtime(expected,seconds-consumed);
   assert.equal(reply.consumed,consumed);assert(consumed<=seconds+1e-12);assert.deepEqual(reply.state,expected);
   acceptedId=id;
  }
  await self.onmessage({data:{kind:'discard'}});
  await self.onmessage({data:{id:4,kind:'realtime',seconds:.2,selectedSite:expected.selectedSite,acceptedId}});
  assert.match(messages.at(-1).error,/acknowledgement/);
  const paused=structuredClone(expected);paused.paused=true;
  await self.onmessage({data:{id:5,kind:'realtime',seconds:.2,selectedSite:expected.selectedSite,state:paused}});
  assert.equal(messages.at(-1).steps,0);assert.equal(messages.at(-1).consumed,0);assert.deepEqual(messages.at(-1).state,paused);
 }finally{delete globalThis.self;globalThis.MessageChannel=originalChannel;for(const channel of channels){channel.port1.close();channel.port2.close();}}
});
