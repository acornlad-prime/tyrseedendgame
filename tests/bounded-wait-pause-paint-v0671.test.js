import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {advanceUntilPanel} from '../src/advance-until-ui.js';
const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const paint=source.slice(source.indexOf('function afterControlPaint('),source.indexOf('function updateMicrobeSpecializationPreview('));
const start=source.indexOf("if(waitingFor&&action==='pause')"),end=source.indexOf("if(waitingFor&&action!=='wait-project')",start);
const pause='function pauseWaiting(){const action="pause";'+source.slice(start,end)+'}';
function fixture(){
 const frames=[],timers=[],calls=[];
 const state={paused:true,elapsed:18,advanceUntil:{active:{kind:'completion',ref:'late-hunt:one:returning',name:'Return to Earth',startedAt:18,maxSeconds:.5}}};
 const report={},c={state,waitingFor:{action:'advance-until-step'},waitingNotice:'',controlFeedbackPending:false,deferredControlSave:false,deferredControlRefresh:false,deferredControlRepaint:false,displayProjection:report,lastPaintedProjection:report,document:{hidden:false},requestAnimationFrame:fn=>frames.push(fn),setTimeout:fn=>timers.push(fn),saveGame:()=>calls.push('save'),renderModal:()=>calls.push('modal'),discardNativeWork:()=>calls.push('discard'),realtimeClock:{reset:()=>calls.push('reset')},act:()=>assert.fail('paint must never call native action')};
 const panel=()=>advanceUntilPanel({elapsed:state.elapsed,active:state.advanceUntil.active},{running:!!c.waitingFor});c.markup=panel();c.render=input=>{calls.push(['render',input]);if(input)c.markup=panel();};vm.createContext(c);vm.runInContext(paint+'\n'+pause,c);
 const frame=()=>{const f=frames.shift();assert(f,'expected animation frame');f();};
 const settle=()=>{frame();frame();assert.equal(timers.length,1);timers.shift()();};
 return {c,state,calls,frames,timers,frame,settle};
}
test('active Pause paints Resume after control-priority frames even with unchanged paused state/report',()=>{
 const h=fixture(),before=structuredClone(h.state);assert.match(h.c.markup,/Currently advancing/);assert(h.c.pauseWaiting().ok);assert.equal(h.c.waitingFor,null);assert.deepEqual(h.state,before);assert.match(h.c.markup,/Currently advancing/);assert.deepEqual(h.calls,['discard','reset']);h.frame();assert.equal(h.timers.length,0);h.frame();assert.match(h.c.markup,/Currently advancing/);h.timers.shift()();assert.match(h.c.markup,/Saved condition · paused/);assert.match(h.c.markup,/data-advance-until-resume/);assert.doesNotMatch(h.c.markup,/data-advance-until-pause/);assert.deepEqual(h.state,before);assert.deepEqual(h.calls,['discard','reset','save','modal',['render',true]]);
});
test('ordinary refresh keeps unchanged reports cheap; repaint requests coalesce without earlier paint',()=>{
 const h=fixture();h.c.afterControlPaint({refresh:true});h.settle();assert.deepEqual(h.calls,['modal',['render',false]]);h.calls.length=0;h.c.afterControlPaint({save:true});h.c.afterControlPaint({repaint:true});assert.equal(h.frames.length,1);h.settle();assert.deepEqual(h.calls,['save',['render',true]]);assert.equal(h.c.deferredControlRepaint,false);
});
test('hidden page retains repaint intent for the existing visibility refresh without native work',()=>{
 const h=fixture(),before=structuredClone(h.state);h.c.document.hidden=true;h.c.pauseWaiting();h.settle();assert.deepEqual(h.calls,['discard','reset','save']);assert(h.c.deferredControlRefresh);assert(h.c.deferredControlRepaint);h.c.document.hidden=false;h.c.afterControlPaint({refresh:true});h.settle();assert.match(h.c.markup,/data-advance-until-resume/);assert.deepEqual(h.state,before);assert.equal(h.c.deferredControlRepaint,false);
});
test('new reports and navigation preserve their existing deferred paint scheduling',()=>{
 const h=fixture();h.c.displayProjection={};h.c.afterControlPaint({refresh:true,navigation:true});h.frame();h.frame();assert.equal(h.timers.length,0);h.frame();h.timers.shift()();assert.deepEqual(h.calls,['modal',['render',true]]);
});
