// Opt-in, bounded observation of real input, browser frames and native elapsed.
// Never advances the game or stores a game snapshot. An optional completion
// callback runs only after measurement has stopped and all observers detach.
const LIMIT=80;
const round=value=>Math.round(value*10)/10;
const percentile=(values,p)=>values.length?[...values].sort((a,b)=>a-b)[Math.ceil(values.length*p)-1]:0;

export function createResponseCapture({document,performance,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,PerformanceObserver,readClock,onChange=()=>{},onComplete=()=>{}}){
 let run=null,serial=0,frameId=null,timer=null,observer=null;
 const completed=[];
 const now=()=>performance.now();
 const add=(list,row)=>{list.push(row);if(list.length>LIMIT)list.shift();};
 function sample(time,frameSample=false){
  if(!run?.active)return;
  const clock=readClock(),previous=run.previous;
  if(frameSample&&run.framePrevious!==null){
   const gap=Math.max(0,time-run.framePrevious);
   run.frames++;run.frameTotal+=gap;run.maxFrame=Math.max(run.maxFrame,gap);
   // A bounded histogram covers all frames without retaining a growing array.
   run.frameHistogram[Math.min(1000,Math.ceil(gap))]++;
   if(gap>34)run.slowFrames++;
   if(gap>=100)run.stalls++;
  }
  if(frameSample)run.framePrevious=time;
  if(previous){
   const gap=Math.max(0,time-previous.time);
   // Drop transition intervals: a pause, speed change or reset is not throughput.
   if(previous.active&&clock.active&&previous.speed===clock.speed&&clock.elapsed>=previous.elapsed){
    const speed=String(clock.speed),row=run.speeds[speed]||{wallMs:0,seconds:0};
    row.wallMs+=gap;row.seconds+=clock.elapsed-previous.elapsed;run.speeds[speed]=row;
   }
  }
  run.previous={time,elapsed:clock.elapsed,speed:clock.speed,active:clock.active};
 }
 function frame(){
  if(!run?.active)return;
  const time=now();sample(time,true);
  if(time>=run.deadline){stop();return;}
  frameId=requestAnimationFrame(frame);
 }
 function timestamp(event,time){
  let start=Number(event.timeStamp);
  if(start>time&&performance.timeOrigin)start-=performance.timeOrigin;
  return Number.isFinite(start)&&start>=0&&start<=time?start:time;
 }
 function input(event){
  if(!run?.active||event.isTrusted===false)return;
  const time=now();if(time>=run.deadline){stop();return;}
  const target=event.target?.closest?.('button,[role="button"],summary');
  let goal=null,label='',expected=null;
  if(event.type==='keydown'){
   if(event.repeat||event.target?.matches?.('input,textarea,select')||document.querySelector('#modal-root')?.firstChild)return;
   if(target)return; // Keyboard activation of buttons produces its own trusted click.
   if(event.code==='Space'){goal='pause';label='Pause / resume (Space)';}
   else if(['1','2','3'].includes(event.key)){goal='speed';expected=[1,3,10][Number(event.key)-1];label=`Speed ${expected}× (key)`;}
   else return;
  }else if(target?.dataset?.site&&!target.dataset.action){goal='site';expected=target.dataset.site;label=`Site ${expected}`;}
  else if(target?.dataset?.tab){goal='page';expected=target.dataset.tab;label=`Page ${expected}`;}
  else if(target?.dataset?.action==='pause'){goal='pause';label='Pause / resume';}
  else if(target?.dataset?.action==='speed'){goal='speed';expected=Number(target.dataset.value);label=`Speed ${expected}×`;}
  else if(target){label=target.dataset?.ui||target.dataset?.action||'Control';}
  else return;
  if(goal==='pause'){
   const previous=document.querySelector('.time-controls [data-action="pause"]')?.getAttribute('aria-label');
   expected=previous==='Resume'?'Pause':'Resume';
  }
  const start=timestamp(event,time);
  const row={id:++serial,name:event.type,start,label,goal,expected,inputDelay:round(time-start),status:goal?'waiting for matching UI':'browser timing only'};
  // A newer action of the same kind supersedes an unfinished response, not proves it.
  if(goal)for(const pending of run.inputs)if(pending.goal===goal&&pending.status.startsWith('waiting'))pending.status='superseded before UI ready';
  add(run.inputs,row);
 }
 function events(entries){
  if(!run)return;
  for(const entry of entries){
   if(!['click','keydown'].includes(entry.name)||entry.startTime<run.started||entry.startTime>run.deadline)continue;
   const row=run.inputs.find(row=>row.name===entry.name&&Math.abs(row.start-entry.startTime)<2);
   if(row)row.browserPaintMs=entry.duration;
  }
 }
 function ready(kind,value){
  if(!run?.active)return;
  const time=now();if(time>run.deadline){stop();return;}
  const row=[...run.inputs].reverse().find(row=>row.goal===kind&&row.expected===value&&row.status==='waiting for matching UI');
  if(!row)return;
  row.domReadyMs=round(time-row.start);row.status='waiting for presentation opportunity';
  const captured=run;
  // Two rAFs allow a rendering opportunity after the matching DOM update.
  // This is an estimate, not a claim of hardware paint or browser Event Timing.
  const first=requestAnimationFrame(()=>{
   captured.pendingFrames.delete(first);
   if(run!==captured||!captured.active||row.status!=='waiting for presentation opportunity')return;
   const second=requestAnimationFrame(()=>{
    captured.pendingFrames.delete(second);
    if(run!==captured||!captured.active||row.status!=='waiting for presentation opportunity')return;
    row.readyFrameMs=round(now()-row.start);row.status='UI ready';
   });captured.pendingFrames.add(second);
  });captured.pendingFrames.add(first);
 }
 function hidden(){if(document.hidden)stop('page hidden');}
 function stop(reason='complete'){
  if(!run?.active)return;
  if(reason==='complete')sample(now());
  events(observer?.takeRecords?.()||[]);observer?.disconnect();observer=null;
  run.active=false;run.ended=now();run.reason=reason;
  clearTimeout(timer);cancelAnimationFrame(frameId);
  for(const id of run.pendingFrames)cancelAnimationFrame(id);run.pendingFrames.clear();
  document.removeEventListener('click',input,true);document.removeEventListener('keydown',input,true);document.removeEventListener('visibilitychange',hidden);
  for(const row of run.inputs)if(row.status.startsWith('waiting'))row.status='incomplete at capture end';
  completed.push(snapshot());if(completed.length>12)completed.shift();
  // Finish the measured window before the app optionally pauses native time.
  if(reason==='complete')onComplete();
  onChange();
 }
 function start(){
  if(run?.active)stop('restarted');
  const started=now();
  run={active:true,started,deadline:started+10000,inputs:[],speeds:{},framePrevious:null,frames:0,frameTotal:0,maxFrame:0,slowFrames:0,stalls:0,frameHistogram:new Uint32Array(1001),pendingFrames:new Set(),eventTiming:false};
  if(PerformanceObserver?.supportedEntryTypes?.includes('event')){
   try{observer=new PerformanceObserver(list=>events(list.getEntries()));observer.observe({type:'event',durationThreshold:16});run.eventTiming=true;}catch{observer?.disconnect();observer=null;}
  }
  document.addEventListener('click',input,true);document.addEventListener('keydown',input,true);document.addEventListener('visibilitychange',hidden);
  sample(started);frameId=requestAnimationFrame(frame);timer=setTimeout(()=>stop(),10000);onChange();
 }
 function snapshot(){
  if(!run)return null;
  return {version:1,active:run.active,reason:run.reason||'recording',durationMs:(run.ended||now())-run.started,inputs:run.inputs.map(({label,goal,inputDelay,browserPaintMs,domReadyMs,readyFrameMs,status})=>({label,goal,inputDelay,browserPaintMs,domReadyMs,readyFrameMs,status})),frames:run.frames,stalls:run.stalls,maxFrameMs:run.maxFrame,eventTiming:run.eventTiming};
 }
 function report(){
  if(!run)return 'No response capture yet. Start a 10-second capture, close Settings, and use the game normally. It stops automatically. Settings pauses the world; close it to measure speed.';
  const duration=(run.ended||now())-run.started;
  const lines=[`${run.active?'Recording':'Capture '+run.reason}: ${(duration/1000).toFixed(1)} s (10 s requested).`,
   'Targets: Pause ≤100 ms (ideal ≤50); page ready ≤200 ms; ~16.7 ms/frame at 60 Hz; no repeated ≥100 ms gaps.'];
  let p95=0,count=0;for(let ms=0;ms<run.frameHistogram.length;ms++){count+=run.frameHistogram[ms];if(count>=Math.ceil(run.frames*.95)){p95=ms;break;}}
  lines.push(`Frame gaps: ${run.frames} intervals; mean ${round(run.frameTotal/Math.max(1,run.frames))} ms; p95 ${p95===1000?'≥':''}${p95} ms; max ${round(run.maxFrame)} ms; >34 ms: ${run.slowFrames}; ≥100 ms: ${run.stalls}.`);
  lines.push('Frame gaps observe foreground rAF cadence, not GPU FPS. Hidden tabs stop capture.');
  for(const [speed,row] of Object.entries(run.speeds))lines.push(`Selected ${speed}×: ${row.seconds.toFixed(2)} native simulation seconds / ${(row.wallMs/1000).toFixed(2)} active wall seconds = ${(row.seconds/(row.wallMs/1000||1)).toFixed(2)}× observed${row.wallMs<2000?' (short sample)':''}.`);
  if(!Object.keys(run.speeds).length)lines.push('No active simulation interval captured. Paused time and speed-transition intervals are excluded.');
  else lines.push('Throughput uses actual adopted simulation elapsed, not the selected speed. Pause/speed transition intervals are excluded; short samples have worker-batch edge error.');
  lines.push(run.eventTiming?'Browser input→next-paint: Event Timing, 8 ms rounding; entries below 16 ms may be absent. This is initial feedback, not async page completion.':'Browser Event Timing unavailable. No actual next-paint measurement is claimed.');
  const browser=run.inputs.filter(row=>Number.isFinite(row.browserPaintMs)).map(row=>row.browserPaintMs);
  if(browser.length)lines.push(`Browser measured inputs: ${browser.length}; p95 ${percentile(browser,.95)} ms; max ${Math.max(...browser)} ms.`);
  lines.push('UI-ready frame is a double-rAF presentation estimate after matching page/control DOM, including input queue delay; not physical-screen latency.');
  for(const row of run.inputs)lines.push(`${row.label}: input queue ${row.inputDelay} ms; browser next-paint ${row.browserPaintMs??'not reported'}${row.browserPaintMs===undefined?'':' ms'}${row.domReadyMs===undefined?'':`; DOM ready ${row.domReadyMs} ms`}${row.readyFrameMs===undefined?'':`; UI-ready frame ~${row.readyFrameMs} ms`}; ${row.status}.`);
  if(!run.inputs.length)lines.push('No real control inputs captured.');
  const aggregate=summarizeResponseCaptures(completed);
  if(aggregate.captures){
   lines.push(`Across ${aggregate.captures} completed captures (last 12 retained; no game state stored):`);
   for(const [kind,row]of Object.entries(aggregate.controls))lines.push(`${kind}: ${row.ready}/${row.attempted} UI-ready; ${row.incomplete} incomplete; ${row.superseded} superseded; ${row.p95Ms===null?'no completion latency':`p95 ~${row.p95Ms} ms`}; ${row.enoughSamples?'at least 20 completed observations':'short sample, not a responsiveness pass'}.`);
   lines.push('Completion percentiles describe completed requests only; incomplete and superseded requests are reported separately, never counted as fast successes. Event Timing covers a threshold-filtered subset, not all inputs.');
  }
  return lines.join('\n');
 }
 return Object.freeze({start,stop,ready,report,snapshot,history:()=>structuredClone(completed),isActive:()=>!!run?.active});
}


/** Aggregate only finished, explicitly bounded captures. No state or timestamps
 * escape the capture, and no missing Event Timing entry is fabricated as zero. */
export function summarizeResponseCaptures(captures=[]){
 const finished=captures.filter(c=>c?.version===1&&!c.active).slice(-12),controls={};
 for(const capture of finished)for(const input of capture.inputs||[]){
  if(!['pause','speed','page','site'].includes(input.goal))continue;
  const row=controls[input.goal]??={attempted:0,ready:0,incomplete:0,superseded:0,latencies:[]};row.attempted++;
  if(input.status==='UI ready'&&Number.isFinite(input.readyFrameMs)&&input.readyFrameMs>=0){row.ready++;row.latencies.push(input.readyFrameMs);}
  else if(input.status==='superseded before UI ready')row.superseded++;
  else row.incomplete++;
 }
 for(const row of Object.values(controls)){row.p95Ms=row.latencies.length?round(percentile(row.latencies,.95)):null;row.enoughSamples=row.ready>=20;delete row.latencies;}
 return {captures:finished.length,controls};
}
