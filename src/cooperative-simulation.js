import {createRealtimeReceiptStore} from './realtime-receipt.js';

// A task, not a microtask: incoming discard messages may run between native
// steps. MessageChannel has no nested timer clamp. Ports are created lazily.
export function createSimulationTaskYield(scope=globalThis){
 let channel;
 const pending=[];
 const yieldTask=()=>{
  if(!channel){channel=new scope.MessageChannel();channel.port1.onmessage=()=>pending.shift()?.();}
  return new Promise(resolve=>{pending.push(resolve);channel.port2.postMessage(null);});
 };
 yieldTask.close=()=>{channel?.port1.close();channel?.port2.close();};
 return yieldTask;
}

/** Single-flight owner. Realtime and bounded-advance batches yield; a native step is
 * indivisible. Cancellation never publishes its speculative graph or debt. */
export function createSimulationMessageHandler({advanceRealtime,realtimeStepSeconds,canAdvanceRealtime,act,profileNativeWork,engineBuild,postMessage,now=()=>performance.now(),yieldTask=createSimulationTaskYield()}){
 let nextJob=null,generation=0,tail=Promise.resolve();
 const receipts=createRealtimeReceiptStore();
 async function process(data,receivedGeneration){
  const started=now(),phases=new Map();
  const run=work=>profileNativeWork(work,(phase,ms)=>phases.set(phase,(phases.get(phase)||0)+ms));
  let steps=0;
  const boundedWait=data.kind==='wait'&&data.waitAction==='advance-until-step';
  const cancelled=()=>(data.kind==='realtime'||boundedWait)&&receivedGeneration!==generation;
  const cancelReply=()=>{receipts.clear();postMessage({id:data.id,cancelled:true,engineBuild,consumed:0,steps,nativeMs:now()-started});};
  try{
   if(cancelled()){cancelReply();return;}
   let state=data.state,result=null,consumed=0,done=true;
   if(data.kind==='realtime'){
    nextJob=null;
    if(state)receipts.clear();
    else {state=receipts.take(data.acceptedId);if(!state)throw Error('Realtime acknowledgement no longer matches.');}
    state.selectedSite=data.selectedSite;
    const deadline=now()+160;
    while(steps<8&&canAdvanceRealtime(state)){
     const remaining=Math.max(0,data.seconds-consumed);
     if(remaining<realtimeStepSeconds(state))break;
     consumed+=run(()=>advanceRealtime(state,remaining));steps++;
     // Check the same budget immediately after the unchanged native step.
     const budgetReached=now()>=deadline;
     await yieldTask();
     if(cancelled()){cancelReply();return;}
     if(budgetReached||now()>=deadline)break;
    }
   }else if(data.kind==='wait'){
    receipts.clear();nextJob=null;
    if(boundedWait){
     // Amortize full-state publication, never the native rules. Each call still
     // checks decisions, threats, losses, progress and the chosen time budget.
     const deadline=now()+160;
     for(let calls=0;calls<8;calls++){
      const before=state.elapsed;
      result=run(()=>act(state,'advance-until-step',{}));
      const advanced=state.elapsed===before+.25;
      if(advanced)steps++;
      const budgetReached=now()>=deadline;
      await yieldTask();
      if(cancelled()){cancelReply();return;}
      if(!result?.ok||!result.waiting||!advanced||budgetReached||now()>=deadline)break;
     }
    }else result=run(()=>act(state,'wait-project',{id:data.waitId,seconds:.25}));
   }else if(data.kind==='next'){
    receipts.clear();
    if(state){const start=run(()=>act(state,'next',{...data.payload,cooperative:true}));nextJob=start?.continuation?{token:data.token,state,iterator:start.continuation}:null;if(!nextJob)result=start;}
    if(nextJob){if(nextJob.token!==data.token)throw Error('Next continuation no longer matches.');state=nextJob.state;state.selectedSite=data.selectedSite;const step=run(()=>nextJob.iterator.next());done=step.done;result=step.value;if(done)nextJob=null;}
    else if(!state)throw Error('Next continuation is unavailable.');
   }else throw Error('Unknown simulation request.');
   if(data.kind==='realtime')receipts.publish(data.id,state);
   postMessage({id:data.id,state,result,engineBuild,consumed,done,steps,nativeMs:now()-started,phases:[...phases].map(([phase,ms])=>({phase,ms})).sort((a,b)=>b.ms-a.ms).slice(0,12)});
  }catch(error){nextJob=null;receipts.clear();postMessage({id:data.id,error:error?.message||'Native simulation slice failed.'});}
 }
 return ({data})=>{
  if(data.kind==='discard'){generation++;nextJob=null;receipts.clear();return Promise.resolve();}
  const receivedGeneration=generation;
  // Incoming jobs never interleave, even while a native batch is yielding.
  const result=tail.then(()=>process(data,receivedGeneration));tail=result.catch(()=>{});return result;
 };
}
