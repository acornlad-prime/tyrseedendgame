import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {load,ready,save,openDetails} from './rewrite-usability-v061.mjs';
import {getView,restoreGame,act,advanceRealtime,realtimeStepSeconds} from '../../src/engine.js';
import {commandReceiptPostIds,captureCommandReceipt} from '../../src/command-receipt.js';
import {sha256,replay,owners} from '../verify-gameplay-v061.mjs';

// Fixed probes, no retry-until-pass: one paused and one running at requested 10x.
export async function runFailedRunningProbeV062({browser,currentUrl,out,sectorFixture,timelineDiagnostic=false}) {
 const probes=[],artifacts=[];
 const put=async(name,state)=>{const bytes=JSON.stringify(state),path=`command-probe-${name}.json`;await writeFile(join(out,path),bytes);artifacts.push({kind:'save',path,sha256:sha256(bytes)});return path;};
 const original=JSON.parse(await readFile('docs/qa/gameplay-v061/performance-current-sector-10-input.json'));
 for(const mode of ['running-10x']){
  const resourceStateAtProbeStart={contexts:browser.contexts().length,pages:browser.contexts().reduce((n,c)=>n+c.pages().length,0)};assert.equal(resourceStateAtProbeStart.contexts,0,'Probe starts without prior page contexts');
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(15000);
  let cdp;
  const commands=[],probe={mode,passed:false,commands,resourceStateAtProbeStart};probes.push(probe);
  try{
   const inputPath=await put(mode+'-input',original);probe.inputPath=inputPath;
   await page.addInitScript(()=>{
    const NativeWorker=window.Worker,events=[];window.__v062WorkerMessages=events;
    const add=(direction,url,data)=>{events.push({at:performance.now(),direction,url:String(url),id:data?.id??null,type:data?.type??null,action:data?.action??null,kind:data?.kind??null,revision:data?.snapshotRevision??null});if(events.length>256)events.shift();};
    window.Worker=new Proxy(NativeWorker,{construct(Target,args){const worker=new Target(...args),send=worker.postMessage;worker.addEventListener('message',event=>add('received',args[0],event.data));worker.postMessage=function(...params){add('sent',args[0],params[0]);return send.apply(this,params);};return worker;}});
   });
   await load(page,currentUrl,join(out,inputPath));
   await page.locator('.navigation [data-tab="operations"]').click();await ready(page);
   await page.locator('[data-invasion-theater]').selectOption(sectorFixture.selected.theaterId);await ready(page);
   const manual=page.locator(`[data-key="manual-front-${sectorFixture.selected.theaterId}"]`);await openDetails(manual);
   await openDetails(page.locator(`[data-key="invasion-form-sector-post-${sectorFixture.selected.theaterId}"]`));await ready(page);
   const form=page.locator(`[data-invasion-form-id="sector-post-${sectorFixture.selected.theaterId}"]`);
   for(const [key,value]of Object.entries(sectorFixture.selected.payload)){
    const field=form.locator(`[data-invasion-field="${key}"]`);if(!await field.count())continue;
    await openDetails(field);if(await field.evaluate(e=>e.tagName)==='SELECT')await field.selectOption(String(value));else await field.fill(String(value));
   }
   await form.locator('[data-invasion-review]').click();await ready(page);
   const control=async(selector,action,payload={})=>{const at=await page.locator(selector).evaluate(b=>{document.querySelector('.saved[data-ui="save"]').click();const at=JSON.parse(localStorage.getItem('the-long-hunger:v1')).elapsed;b.click();return at;});commands.push({at,action,payload});};
   if(mode==='running-10x'){
    await control('[data-action="speed"][data-value="10"]','speed',{value:10});
    await control('.time-controls [data-action="pause"]','pause');
    await page.waitForTimeout(1000);
   }
   const commit=page.locator('.invasion-preview [data-action="planetary-sector-post"]');
   const payload=JSON.parse(await commit.getAttribute('data-life-payload'));assert.equal(payload.sectorId,sectorFixture.selected.payload.sectorId);
   await commit.scrollIntoViewIfNeeded();
   if(timelineDiagnostic){
    cdp=await context.newCDPSession(page);
    await cdp.send('Tracing.start',{categories:'devtools.timeline,v8,blink.user_timing,toplevel,disabled-by-default-devtools.timeline,disabled-by-default-v8.gc',transferMode:'ReturnAsStream'});
    await page.evaluate(()=>{window.__v061TimelineDiagnostic=true;});
   }
   const timing=await commit.evaluate(async (button,allowDated)=>{
    const reportMessage=()=>document.querySelector('#world-report-status')?.dataset.message||'';
    const contextReady=()=>{const message=reportMessage();return document.querySelector('#app')?.getAttribute('aria-busy')==='false'&&!document.querySelector('main.workspace')?.inert&&(message==='World report current.'||(allowDated&&/^Report at .*Current time .*actions are checked against the current world\.$/.test(message)));};
    const deadline=performance.now()+15000;
    while(!contextReady()){
     if(performance.now()>deadline)throw Error('No current report available for the single paid-command admission');
     await new Promise(ok=>requestAnimationFrame(ok));
    }
    const controlReadyAt=performance.now();
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
    const controlPaintSettledAt=performance.now();
    while(!contextReady()){
     if(performance.now()>deadline)throw Error('Report context changed while commit control settled');
     await new Promise(ok=>requestAnimationFrame(ok));
    }
    button=document.querySelector('.invasion-preview [data-action="planetary-sector-post"]');
    if(!button||button.disabled||!button.getClientRects().length)throw Error('Paid command unavailable at current report');
    const controlRect=button.getBoundingClientRect();
    if(controlRect.top<0||controlRect.bottom>innerHeight||controlRect.left<0||controlRect.right>innerWidth)throw Error('Commit control must be visible inside viewport before measured click');
    const pausedAtClick=document.querySelector('.time-controls [data-action="pause"]')?.getAttribute('aria-label')==='Resume';
    const speedAtClick=Number(document.querySelector('.time-controls [data-action="speed"][aria-pressed="true"]')?.dataset.value);
    const beforeCount=document.querySelectorAll('.invasion-sector-post').length;
    const postIds=()=>[...document.querySelectorAll('.invasion-sector-post [data-invasion-form-id^="sector-return-"]')].map(e=>e.dataset.invasionFormId.slice('sector-return-'.length));
    const beforeIds=postIds();
    const initialPhases=window.longHungerPerformance?.read?.()||[];
    const reportAtClick=reportMessage(),selectedTheaterAtClick=document.querySelector('[data-invasion-theater]')?.value;
    const longTasks=[],phaseSnapshots=[];const snapshotPhases=label=>phaseSnapshots.push({label,observedAt:performance.now(),rows:window.longHungerPerformance?.read?.()||[]});
    const collectTasks=entries=>{for(const e of entries)if(longTasks.length<128)longTasks.push({startTime:e.startTime,duration:e.duration,name:e.name});};
    let taskObserver;try{taskObserver=new PerformanceObserver(list=>collectTasks(list.getEntries()));taskObserver.observe({type:'longtask',buffered:false});}catch{}
    if(window.__v061TimelineDiagnostic)performance.mark('v061-command-click');
    const t=performance.now();let sawBusy=false,queued=false,observer,reportObserverReadyAt=null,fullFirstRafAt=null;
    const result=new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>{observer.disconnect();reject(Error('Fresh paid-order paint not observed within 15 seconds'));},15000);
     const current=contextReady;
     const paid=()=>{const posts=[...document.querySelectorAll('.invasion-sector-post')];return posts.length===beforeCount+1&&postIds().filter(id=>!beforeIds.includes(id)).length===1&&posts.every(e=>e.getClientRects().length);};
     const inspect=()=>{
      if(window.__v061TimelineDiagnostic)performance.mark('v061-observer-inspect-begin');
      try{
      if(document.querySelector('#app')?.getAttribute('aria-busy')==='true')sawBusy=true;
      if(!sawBusy||!current()||!paid()||queued)return;
      queued=true;reportObserverReadyAt=performance.now();requestAnimationFrame(()=>{fullFirstRafAt=performance.now();requestAnimationFrame(()=>{
       queued=false;if(!current()||!paid())return;
       const visibleAt=performance.now(),reportAtPaint=reportMessage(),age=reportAtPaint.match(/^Report at (\d+):(\d+)\. Current time (\d+):(\d+);/);const displayedReportAgeSeconds=age?Math.max(0,Number(age[3])*60+Number(age[4])-Number(age[1])*60-Number(age[2])):0;clearTimeout(timer);observer.disconnect();
       resolve({pausedAtClick,speedAtClick,clickAt:t,visibleAt,latencyMs:visibleAt-t,reportAtClick,reportAtPaint,displayedReportAgeSeconds,selectedTheaterAtClick,selectedTheaterAtPaint:document.querySelector('[data-invasion-theater]')?.value,sawBusy,beforeCount,beforeIds,afterIds:postIds(),afterCount:document.querySelectorAll('.invasion-sector-post').length,paidText:[...document.querySelectorAll('.invasion-sector-post')].map(e=>e.textContent),initialPhases,phaseRows:window.longHungerPerformance?.read?.()||[],reportObserverReadyAt,fullFirstRafAt,fullSecondRafAt:visibleAt,workerMessages:window.__v062WorkerMessages||[]});
      });});
      }finally{if(window.__v061TimelineDiagnostic)performance.mark('v061-observer-inspect-end');}
     };
     observer=new MutationObserver(inspect);observer.observe(document.querySelector('#app'),{attributes:true,childList:true,subtree:true});
    });
    button.click();
    const clickHandlerReturnedAt=performance.now();if(window.__v061TimelineDiagnostic)performance.mark('v061-command-handler-return');snapshotPhases('click-handler-return');
    const receiptAfterClick=document.querySelector('#native-command-receipt');
    const receiptPendingMessage=receiptAfterClick?.querySelector('[data-command-report-state]')?.textContent;
    const workspaceInertAfterClick=!!document.querySelector('main.workspace')?.inert;
    const repeatedButtonConnected=button.isConnected;button.click();const repeatedClickReturnedAt=performance.now();
    let receiptFirstRafAt;
    const receiptPaint=new Promise((resolve,reject)=>requestAnimationFrame(()=>{receiptFirstRafAt=performance.now();if(window.__v061TimelineDiagnostic)performance.mark('v061-command-first-raf');snapshotPhases('receipt-first-frame');requestAnimationFrame(()=>{
     const el=document.querySelector('#native-command-receipt');
     if(!el||!el.getClientRects().length||!el.dataset.nativeReceipt){reject(Error('No visible authoritative native receipt after two frames'));return;}
     const receiptVisibleAt=performance.now(),rect=el.getBoundingClientRect(),ticker=document.querySelector('#world-news-ticker'),tickerRect=ticker?.getClientRects().length?ticker.getBoundingClientRect():null;
     resolve({controlReadyAt,controlPaintSettledAt,controlRect:{top:controlRect.top,bottom:controlRect.bottom,left:controlRect.left,right:controlRect.right},clickHandlerReturnedAt,repeatedClickReturnedAt,receiptFirstRafAt,receiptSecondRafAt:receiptVisibleAt,receiptVisibleAt,receiptLatencyMs:receiptVisibleAt-t,receipt:JSON.parse(el.dataset.nativeReceipt),receiptText:el.textContent,receiptPendingMessage,workspaceInertAfterClick,repeatedButtonConnected,receiptRect:{top:rect.top,bottom:rect.bottom,left:rect.left,right:rect.right},receiptViewport:{width:innerWidth,height:innerHeight},visibleTickerTop:tickerRect&&tickerRect.top<innerHeight&&tickerRect.bottom>0?tickerRect.top:null});
    });}));
    if(window.__v061TimelineDiagnostic)performance.mark('v061-command-setup-return');
    const [full,receipt]=await Promise.all([result,receiptPaint]);
    if(window.__v061TimelineDiagnostic)performance.mark('v061-command-full-report');
    snapshotPhases('full-report-and-receipt-painted');collectTasks(taskObserver?.takeRecords?.()||[]);taskObserver?.disconnect();
    return {...full,...receipt,at:receipt.receipt.elapsed,longTasks,phaseSnapshots,fullReportConvergenceMs:full.latencyMs};
   },mode==='running-10x');
   if(cdp){
    const completed=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));await cdp.send('Tracing.end');const {stream}=await completed;
    let chunks=[],total=0;for(;;){const row=await cdp.send('IO.read',{handle:stream});const b=Buffer.from(row.data,row.base64Encoded?'base64':'utf8');total+=b.length;assert(total<=64*1024*1024,'Bounded command trace exceeds64MiB');chunks.push(b);if(row.eof)break;}await cdp.send('IO.close',{handle:stream});
    const bytes=Buffer.concat(chunks),path='command-timeline-paused.json';await writeFile(join(out,path),bytes);artifacts.push({kind:'diagnostic-trace',path,sha256:sha256(bytes)});
    const events=JSON.parse(bytes).traceEvents||[],marks=events.filter(e=>e.name?.startsWith('v061-')).map(({name,ts,pid,tid})=>({name,ts,pid,tid}));
    const start=marks.find(e=>e.name==='v061-command-click'),end=marks.find(e=>e.name==='v061-command-full-report');assert(start&&end);
    const main=events.filter(e=>e.pid===start.pid&&e.tid===start.tid&&e.ph==='X'&&e.dur>0&&e.ts<end.ts&&e.ts+e.dur>start.ts);
    const totals={};for(const e of main){const row=totals[e.name]??={count:0,inclusiveMs:0,maxMs:0};row.count++;row.inclusiveMs+=e.dur/1000;row.maxMs=Math.max(row.maxMs,e.dur/1000);}
    probe.timeline={path,bytes:total,marks,mainThread:{pid:start.pid,tid:start.tid},scope:'Diagnostic only: tracing changes timing. Durations inclusive and overlapping, not additive/exclusive CPU attribution. No acceptance or performance success claim.',eventsByInclusiveDuration:Object.entries(totals).map(([name,data])=>({name,...data})).sort((a,b)=>b.inclusiveMs-a.inclusiveMs).slice(0,30),longestMainEvents:main.sort((a,b)=>b.dur-a.dur).slice(0,20).map(({name,ts,dur,args})=>({name,ts,durationMs:dur/1000,args}))};
    await cdp.detach();cdp=null;
   }
   // Reconstruct the exact before-command state outside the browser, using the
   // actual native receipt's admission time; no test-only save/parse precedes click.
   const nativeBefore=restoreGame(JSON.parse(JSON.stringify(original)));
   const advanceTo=t=>{assert(Number.isFinite(t)&&t>=nativeBefore.elapsed&&t-nativeBefore.elapsed<=2000);while(nativeBefore.elapsed<t){assert(!nativeBefore.paused&&!nativeBefore.event&&!nativeBefore.ending&&!nativeBefore.lifeStory?.pending);advanceRealtime(nativeBefore,realtimeStepSeconds(nativeBefore));}assert.equal(nativeBefore.elapsed,t);};
   for(const command of commands){advanceTo(command.at);assert(act(nativeBefore,command.action,command.payload||{}).ok);}advanceTo(timing.at);
   assert.equal(nativeBefore.paused,timing.pausedAtClick);assert.equal(nativeBefore.speed,timing.speedAtClick);
   commands.push({at:timing.at,action:'planetary-sector-post',payload});Object.assign(probe,timing);
   probe.receiptInputPath=await put(mode+'-receipt-input',nativeBefore);probe.receiptInputProvenance='Exact native microstep reconstruction from original fixture and preceding command journal to actual receipt.elapsed; terminal save replay independently verifies the complete journal. No test-only full save or JSON.parse immediately before measured click.';
   const receiptState=restoreGame(nativeBefore),priorPostIds=commandReceiptPostIds(receiptState),result=act(receiptState,'planetary-sector-post',payload);
   assert(result.ok);const expectedReceipt=captureCommandReceipt(receiptState,'planetary-sector-post',payload,result,{priorPostIds});assert(expectedReceipt);
   assert.deepEqual(timing.receipt,expectedReceipt,'Receipt exactly matches the newly committed native post/reservation/cost/travel snapshot');
   assert(timing.receiptRect.top>=0&&timing.receiptRect.left>=0&&timing.receiptRect.right<=timing.receiptViewport.width&&timing.receiptRect.bottom<=timing.receiptViewport.height,'Receipt fits viewport');if(timing.visibleTickerTop!==null)assert(timing.receiptRect.bottom<=timing.visibleTickerTop-8,'Receipt does not cover visible world-news ticker');
   assert.match(timing.receiptPendingMessage,/updating/i);assert(timing.workspaceInertAfterClick,'Old world report stays inert while receipt acknowledges commitment');assert(timing.repeatedButtonConnected,'Repeated old button attempt exercised a still-connected control');
   assert.equal(timing.receipt.postId,timing.afterIds.find(id=>!timing.beforeIds.includes(id)));
   assert.equal(timing.selectedTheaterAtClick,sectorFixture.selected.theaterId);assert.equal(timing.selectedTheaterAtPaint,timing.selectedTheaterAtClick);
   assert.equal(timing.pausedAtClick,mode==='paused','Probe uses its declared native running condition');
   if(mode==='running-10x'){assert.equal(timing.speedAtClick,10);await page.waitForTimeout(500);await control('.time-controls [data-action="pause"]','pause');}
   await ready(page);const terminal=await save(page);assert(terminal.paused);if(mode==='running-10x')assert(terminal.elapsed>timing.at,'Native advancement resumes after matching command report priority clears');
   probe.terminalPath=await put(mode+'-terminal',terminal);probe.terminalStateSha256=sha256(JSON.stringify(terminal));replay(original,commands,terminal);probe.replayVerified=true;
   const addedIds=timing.afterIds.filter(id=>!timing.beforeIds.includes(id));assert.equal(addedIds.length,1);
   const theater=getView(restoreGame(terminal)).planetaryInvasion.theaters.find(t=>t.id===sectorFixture.selected.theaterId);
   const nativePost=theater.sectorPosts.find(p=>p.id===addedIds[0]);assert(nativePost,'Observed paid card is the exact new authoritative post');assert.equal(nativePost.targetSectorId,payload.sectorId);probe.nativePostId=nativePost.id;
   const screenshot=`command-probe-${mode}.png`;await page.screenshot({path:join(out,screenshot)});artifacts.push({kind:'screenshot',path:screenshot,sha256:sha256(await readFile(join(out,screenshot)))});
   if(timelineDiagnostic){probe.diagnosticComplete=true;probe.passed=false;continue;}
   await page.getByRole('button',{name:'Settings and saves',exact:true}).click();
   assert(!await page.locator('#native-command-receipt').isVisible(),'Historical receipt does not appear over Settings');
   assert(await page.locator('#native-command-receipt').evaluate(el=>el.inert||el.closest('[inert]')!==null||getComputedStyle(el).display==='none'),'Receipt cannot intercept modal interaction');
   assert.deepEqual(owners(await save(page)),owners(terminal),'Settings preserves paid native authority');
   await page.getByRole('button',{name:'Close settings',exact:true}).click();await ready(page);
   assert(await page.locator('#native-command-receipt').isVisible(),'Closing Settings restores historical receipt');
   assert.deepEqual(await page.locator('#native-command-receipt').evaluate(el=>JSON.parse(el.dataset.nativeReceipt)),timing.receipt);probe.modalReceiptIsolation=true;
   await page.locator('[data-dismiss-command-receipt]').click();
   assert.equal(await page.locator('#native-command-receipt').count(),0,'Receipt can be dismissed without touching native authority');
   await openDetails(form);await form.locator('[data-invasion-review]').click();await ready(page);
   assert.equal(await page.locator('.invasion-preview [data-action="planetary-sector-post"]').count(),1,'A new intentional review remains available after the old commit is blocked');
   assert.deepEqual(owners(await save(page)),owners(terminal),'Dismissal/new review do not repeat payment');probe.repeatBlockedAndReviewAvailable=true;
   probe.scope='One predetermined actual paid-order probe. In-page DOM click to two animation frames after a new visible paid-order row and valid current selection/report context (paused: exact current; running: explicitly dated allowed with displayed age recorded); no Playwright observation latency. Native actions and terminal current save replay exactly. Receipt is separately timed and exactly reconstructed from native commitment; old connected button is immediately clicked again and exact replay proves no duplicate payment. Full report convergence remains a separate200ms gate. Historical205.5/225.2/735.6ms report observations remain unchanged.';
   probe.receiptPassed=timing.receiptLatencyMs<=200;probe.fullReportPassed=timing.fullReportConvergenceMs<=200;probe.passed=probe.receiptPassed&&probe.fullReportPassed;
  }catch(error){probe.error=String(error.stack||error);try{probe.failureText=await page.locator('body').innerText();}catch{}}
  finally{await context.close();}
 }
 return {timelineDiagnostic,diagnosticComplete:timelineDiagnostic&&probes.length===1&&probes[0].diagnosticComplete===true,passed:!timelineDiagnostic&&probes.length===1&&probes.every(p=>p.passed&&p.replayVerified),probes,artifacts};
}
