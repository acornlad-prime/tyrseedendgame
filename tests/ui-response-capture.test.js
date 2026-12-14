import test from 'node:test';
import assert from 'node:assert/strict';
import {createResponseCapture,summarizeResponseCaptures} from '../src/ui-response-capture.js';

function harness({eventTiming=true,onComplete=()=>{}}={}){
 let time=0,nextId=0,reads=0,changes=0,clock={elapsed:0,speed:1,active:false};
 const frames=new Map(),timers=new Map(),listeners=new Map(),observers=[];
 const document={hidden:false,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name);},querySelector:selector=>selector.includes('data-action="pause"')?{getAttribute:()=>clock.active?'Pause':'Resume'}:null};
 class Observer{
  static supportedEntryTypes=eventTiming?['event']:[];
  constructor(callback){this.callback=callback;this.records=[];observers.push(this);}
  observe(options){this.options=options;this.connected=true;}
  takeRecords(){const records=this.records;this.records=[];return records;}
  disconnect(){this.connected=false;}
 }
 const capture=createResponseCapture({document,performance:{now:()=>time,timeOrigin:1700000000000},requestAnimationFrame:fn=>{const id=++nextId;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id),setTimeout:(fn,delay)=>{const id=++nextId;timers.set(id,{fn,at:time+delay});return id;},clearTimeout:id=>timers.delete(id),PerformanceObserver:Observer,onComplete,readClock:()=>{reads++;return {...clock};},onChange:()=>changes++});
 function at(next,{runFrame=false}={}){time=next;if(runFrame){const due=[...frames];frames.clear();for(const [,fn] of due)fn();}for(const [id,timer] of [...timers])if(timer.at<=time){timers.delete(id);timer.fn();}}
 const click=(dataset,start=time,trusted=true)=>{const target={dataset,closest:()=>target};listeners.get('click')?.({type:'click',timeStamp:start,target,isTrusted:trusted});};
 return {capture,document,frames,timers,listeners,observers,at,click,setClock:next=>clock={...clock,...next},reads:()=>reads,changes:()=>changes};
}

test('capture is opt-in, resets, and shuts down all observation after ten seconds',()=>{
 const h=harness();
 assert.equal(h.reads(),0);assert.equal(h.frames.size,0);assert.equal(h.listeners.size,0);
 h.capture.ready('page','map');assert.equal(h.reads(),0);
 h.capture.start();assert.equal(h.frames.size,1);assert.equal(h.timers.size,1);assert.equal(h.listeners.size,3);
 h.at(16,{runFrame:true});h.at(32,{runFrame:true});h.at(10000);
 assert.equal(h.capture.isActive(),false);assert.equal(h.frames.size,0);assert.equal(h.timers.size,0);assert.equal(h.listeners.size,0);assert.equal(h.observers[0].connected,false);
 const reads=h.reads();h.at(20000,{runFrame:true});h.capture.ready('page','map');assert.equal(h.reads(),reads);
 assert.match(h.capture.report(),/1 intervals; mean 16 ms/);
 h.capture.start();assert.match(h.capture.report(),/0 intervals/);assert.match(h.capture.report(),/No real control inputs captured/);
 h.capture.stop();
});

test('real click timestamps include queue delay; ready only matches completed requested page',()=>{
 const h=harness();h.capture.start();h.at(100);h.click({tab:'map'},40);
 h.capture.ready('page','body');assert.doesNotMatch(h.capture.report(),/DOM ready/);
 h.at(140);h.capture.ready('page','map');
 assert.match(h.capture.report(),/input queue 60 ms; browser next-paint not reported; DOM ready 100 ms/);
 h.at(150,{runFrame:true});assert.doesNotMatch(h.capture.report(),/UI-ready frame ~/);
 h.at(166,{runFrame:true});assert.match(h.capture.report(),/UI-ready frame ~126 ms; UI ready/);
 h.observers[0].callback({getEntries:()=>[{name:'click',startTime:40,duration:112}]});
 assert.match(h.capture.report(),/browser next-paint 112 ms/);
 assert.match(h.capture.report(),/not async page completion/);
 h.capture.stop();
});

test('frame stalls and actual native throughput are separate from selected speed',()=>{
 const h=harness();h.capture.start();h.at(16,{runFrame:true});h.setClock({active:true,speed:10});h.at(32,{runFrame:true});
 h.setClock({elapsed:5});h.at(1032,{runFrame:true});h.setClock({elapsed:10});h.at(2032,{runFrame:true});
 h.setClock({active:false});h.at(3032,{runFrame:true});h.setClock({elapsed:10});h.at(4032,{runFrame:true});h.capture.stop();
 assert.match(h.capture.report(),/Selected 10×: 10.00 native simulation seconds \/ 2.00 active wall seconds = 5.00× observed/);
 assert.match(h.capture.report(),/≥100 ms: 4/);
 assert.match(h.capture.report(),/p95 ≥1000 ms/);
});

test('speed changes, reset elapsed and paused intervals cannot inflate throughput',()=>{
 const h=harness();h.setClock({active:true,speed:1});h.capture.start();
 h.at(1000,{runFrame:true});h.setClock({speed:3,elapsed:1});h.at(2000,{runFrame:true});
 h.setClock({elapsed:4});h.at(3000,{runFrame:true});h.setClock({elapsed:0});h.at(4000,{runFrame:true});
 h.setClock({active:false,elapsed:500});h.at(5000,{runFrame:true});h.capture.stop();
 assert.match(h.capture.report(),/Selected 3×: 3.00 native simulation seconds \/ 1.00 active wall seconds = 3.00× observed/);
});

test('no browser support is explicitly labeled and synthetic clicks are ignored',()=>{
 const h=harness({eventTiming:false});h.capture.start();h.click({action:'pause'},0,false);
 assert.match(h.capture.report(),/Browser Event Timing unavailable/);assert.match(h.capture.report(),/No real control inputs captured/);
 h.click({action:'pause'});h.capture.ready('pause','Resume');assert.doesNotMatch(h.capture.report(),/DOM ready/);
 h.capture.ready('pause','Pause');assert.match(h.capture.report(),/DOM ready 0 ms/);h.capture.stop();
});

test('incomplete and superseded UI requests never report a successful ready-frame',()=>{
 const h=harness();h.capture.start();h.click({tab:'body'});h.at(10);h.click({tab:'map'});
 h.capture.ready('page','body');h.capture.ready('page','map');h.at(16,{runFrame:true});h.at(10000);
 assert.match(h.capture.report(),/Page body:.*superseded before UI ready/);
 assert.match(h.capture.report(),/Page map:.*incomplete at capture end/);
 assert.doesNotMatch(h.capture.report(),/UI-ready frame ~/);assert.equal(h.frames.size,0);
});

test('hidden tabs terminate capture rather than counting background throttling as stalls',()=>{
 const h=harness();h.capture.start();h.at(16,{runFrame:true});h.document.hidden=true;h.listeners.get('visibilitychange')();
 assert.equal(h.capture.isActive(),false);assert.match(h.capture.report(),/Capture page hidden/);assert.equal(h.frames.size,0);assert.equal(h.listeners.size,0);
});

test('input records are bounded and event observer requests 16ms reporting threshold',()=>{
 const h=harness();h.capture.start();for(let n=0;n<100;n++){h.at(n);h.click({tab:'map'});}
 assert.equal((h.capture.report().match(/Page map:/g)||[]).length,80);
 assert.deepEqual(h.observers[0].options,{type:'event',durationThreshold:16});h.capture.stop();
});


test('completion callback runs once only after capture ends and observers detach',()=>{
 let completions=0;const h=harness({onComplete:()=>{
  completions++;assert.equal(h.capture.isActive(),false);assert.equal(h.listeners.size,0);assert.equal(h.frames.size,0);assert.equal(h.timers.size,0);assert.equal(h.observers.at(-1).connected,false);
  // A real pause may update clock controls, but cannot enter this finished capture.
  h.capture.ready('pause','Resume');h.setClock({active:false});
 }});
 h.setClock({active:true});h.capture.start();h.at(10000);h.capture.stop();
 assert.equal(completions,1);assert.match(h.capture.report(),/Capture complete: 10.0 s/);assert.match(h.capture.report(),/No real control inputs captured/);
 h.at(30000,{runFrame:true});assert.equal(completions,1);
});

test('restarting or hiding capture does not trigger the optional completion action',()=>{
 let completions=0;const h=harness({onComplete:()=>completions++});
 h.capture.start();h.at(100);h.capture.start();assert.equal(completions,0);
 h.document.hidden=true;h.listeners.get('visibilitychange')();assert.equal(completions,0);
});


test('site selection is timed independently and superseded presentation cannot become success',()=>{
 const h=harness();h.capture.start();h.click({site:'marsh'});h.at(10);h.capture.ready('site','marsh');
 h.at(12);h.click({site:'hollow'});h.at(16,{runFrame:true});h.at(20);h.capture.ready('site','hollow');
 h.at(32,{runFrame:true});h.at(48,{runFrame:true});h.capture.stop();
 const rows=h.capture.snapshot().inputs;
 assert.equal(rows[0].status,'superseded before UI ready');assert.equal(rows[0].readyFrameMs,undefined);
 assert.equal(rows[1].status,'UI ready');assert.equal(rows[1].readyFrameMs,36);
 assert.deepEqual(summarizeResponseCaptures(h.capture.history()).controls.site,{attempted:2,ready:1,incomplete:0,superseded:1,p95Ms:36,enoughSamples:false});
});

test('capture history is bounded, detached and never counts missing completions as fast',()=>{
 const h=harness();for(let i=0;i<14;i++){h.capture.start();h.click({tab:'map'});h.capture.stop();}
 assert.equal(h.capture.history().length,12);const copy=h.capture.history();copy[0].inputs[0].status='UI ready';copy[0].inputs[0].readyFrameMs=0;
 assert.equal(h.capture.history()[0].inputs[0].status,'incomplete at capture end');
 const result=summarizeResponseCaptures(h.capture.history());assert.equal(result.captures,12);
 assert.deepEqual(result.controls.page,{attempted:12,ready:0,incomplete:12,superseded:0,p95Ms:null,enoughSamples:false});
 assert.match(h.capture.report(),/short sample, not a responsiveness pass/);
});

test('pooled p95 uses completed observations and requires a useful sample count',()=>{
 const inputs=Array.from({length:20},(_,i)=>({goal:'pause',status:'UI ready',readyFrameMs:i+1}));
 inputs.push({goal:'pause',status:'incomplete at capture end'},{goal:'pause',status:'superseded before UI ready'});
 const result=summarizeResponseCaptures([{version:1,active:false,inputs},{version:1,active:true,inputs}]);
 assert.equal(result.captures,1);assert.deepEqual(result.controls.pause,{attempted:22,ready:20,incomplete:1,superseded:1,p95Ms:19,enoughSamples:true});
});
