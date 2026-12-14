import test from'node:test';import assert from'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const nativePrefix=source.slice(source.indexOf('function dispatchNativeSlice(){'),source.indexOf('  let kind,seconds=0',source.indexOf('function dispatchNativeSlice(){')))+"return 'native-admitted';}";
const reportPrefix=source.slice(source.indexOf('function dispatchProjection(){'),source.indexOf('  // Elapsed-only',source.indexOf('function dispatchProjection(){')))+"return 'report-admitted';}";
test('isolated display and native flights may overlap, but each owner keeps one-flight backpressure',()=>{
 const c={commandReportPriority:null,state:{},projectionEpoch:1,nativeFlight:null,projectionFlight:null,controlFeedbackPending:false,projectionWanted:true,projectionFailure:null,document:{hidden:false},settings:false,help:false,recovery:false,choosingOrigin:false};vm.createContext(c);vm.runInContext(reportPrefix,c);
 assert.equal(c.dispatchProjection(),'report-admitted');c.nativeFlight={id:1};assert.equal(c.dispatchProjection(),'report-admitted','main-thread published snapshot remains immutable while native worker advances its copy');c.nativeFlight=null;
 c.projectionFlight={id:2};assert.equal(c.dispatchProjection(),undefined,'no second display flight');
 vm.runInContext(nativePrefix,c);let requests=0;c.dispatchProjection=()=>{requests++;c.projectionFlight={id:2};};assert.equal(c.dispatchNativeSlice(),'native-admitted','display computation no longer stops native work');assert.equal(requests,1);
 c.nativeFlight={id:1};assert.equal(c.dispatchNativeSlice(),undefined,'no second native flight');c.nativeFlight=null;
 c.controlFeedbackPending=true;assert.equal(c.dispatchNativeSlice(),undefined);assert.equal(requests,1);
});
test('hidden/modal/failed display requests remain blocked and native debt/rates are unchanged',()=>{
 for(const field of ['settings','help','recovery','choosingOrigin','projectionFailure','controlFeedbackPending']){
  const c={commandReportPriority:null,state:{},projectionEpoch:1,nativeFlight:null,projectionFlight:null,controlFeedbackPending:false,projectionWanted:true,projectionFailure:null,document:{hidden:false},settings:false,help:false,recovery:false,choosingOrigin:false,[field]:true};vm.createContext(c);vm.runInContext(reportPrefix,c);assert.equal(c.dispatchProjection(),undefined,field);
 }
 assert.match(source,/observeRealtimeClock\(\);[\s\S]*?dispatchNativeSlice\(\)/);
 assert.doesNotMatch(nativePrefix,/realtimeClock\.(reset|consume|clear)|state\s*=/);
 assert.doesNotMatch(nativePrefix,/if\(projectionFlight\)return/);
 assert.match(source,/minimumRevision:displayProjection/);
 assert.match(source,/if\(!nativeSliceMatches\(meta\)\)/);
});

test('explicit paid-command priority holds only new native slices and expires on context change',()=>{
 const c={commandReportPriority:null,state:{},projectionEpoch:1,nativeFlight:null,controlFeedbackPending:false,dispatchProjection:()=>{}};vm.createContext(c);vm.runInContext(nativePrefix,c);c.commandReportPriority={authority:c.state,epoch:1};assert.equal(c.dispatchNativeSlice(),undefined);c.projectionEpoch=2;assert.equal(c.dispatchNativeSlice(),'native-admitted');assert.equal(c.commandReportPriority,null);
});
