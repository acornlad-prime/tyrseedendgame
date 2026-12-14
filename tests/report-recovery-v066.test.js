import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {createReportWatchdog,reportStatusText} from '../src/report-recovery.js';
const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
test('report deadline is bounded; old replies and cancelled timers cannot fail a newer flight',()=>{
 const timers=new Map(),expired=[];let next=0;const d=createReportWatchdog(meta=>expired.push(meta),{setTimer:(fn,ms)=>{assert.equal(ms,30000);timers.set(++next,fn);return next;},clearTimer:id=>timers.delete(id)}),a={id:1},b={id:2};
 d.arm(a);const late=timers.get(1);d.arm(b);assert.equal(d.clear(a),false);late();assert.deepEqual(expired,[]);timers.get(2)();assert.deepEqual(expired,[b]);d.arm(a);assert.equal(d.clear(a),true);assert.equal(timers.size,1); // fired timer remains only in this fake queue
});
test('stale and failed reports name their actual theater separately from the requested target',()=>{
 const scope={hasReport:true,reportTheater:'Indian Ocean',selectedTheater:'South Pacific'};
 assert.match(reportStatusText(scope),/Last report: Indian Ocean\. Requested: South Pacific\./);
 assert.match(reportStatusText({...scope,failure:'No reply'}),/Simulation is paused.*Retry the report/);
 assert.equal(reportStatusText({hasReport:true,current:true,reportTime:'10:00',currentTime:'10:00'}),'World report current.');
});
test('retry discards only report work, remains paused, and does not repeat a paid command',()=>{
 const code=source.slice(source.indexOf('function retryProjection(){'),source.indexOf('function dispatchProjection(){'));
 let terminated=0,dispatched=0,discarded=0;const state={elapsed:63347,paused:false,stock:123};const c={projectionFailure:'timeout',recovery:null,choosingOrigin:false,reportWatchdog:{clear(){}},releaseCommandReceiptPaint(){},discardNativeWork(){discarded++;},projectionWorker:{terminate(){terminated++;}},projectionFlight:{},projectionEpoch:7,controlNavigationFrame:{},projectionWanted:false,state,realtimeClock:{reset(){}},invasionPreview:{},document:{querySelector:()=>null},dispatchProjection(){dispatched++;},updateProjectionStatus(){}};
 vm.createContext(c);vm.runInContext(code,c);c.retryProjection();assert.equal(terminated,1);assert.equal(dispatched,1);assert.equal(discarded,1);assert.equal(c.projectionEpoch,8);assert.deepEqual(state,{elapsed:63347,paused:true,stock:123});assert.equal(c.projectionFailure,'');assert.equal(c.invasionPreview,null);c.retryProjection();assert.equal(dispatched,1,'a second retry does not restart an active flight');
 assert.doesNotMatch(code,/act\(|command\(|restoreGame|createGame/);
});
test('deadline is armed before sending and cleared on reply or failure; committed receipt remains separate',()=>{
 assert.match(source,/projectionFlight=meta;reportWatchdog.arm\(meta\)/);
 assert.match(source,/projectionWorker!==worker\)return;\s*reportWatchdog.clear\(meta\)/);
 assert.match(source,/function failProjection\(message\)\{\s*reportWatchdog.clear\(\);releaseCommandReceiptPaint\(\)/);
 assert.match(source,/Order committed\. Detailed report unavailable; retrying the report will not repeat this order/);
});
