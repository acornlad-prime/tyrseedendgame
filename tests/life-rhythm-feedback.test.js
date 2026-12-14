import test from 'node:test';
import assert from 'node:assert/strict';
import { createFeedback, createPreferences } from '../src/preferences.js';
const world={paused:false,cores:1,hearts:1,transferRate:0,industrialRate:0,daughters:[],stellarHearts:0,offworldHomes:0,arkInTransit:false};
function setup(){
 const scheduled=[],frequencies=[],levels=[];let n=0;
 class Audio{constructor(){this.state='running';this.currentTime=0;this.destination={};}createOscillator(){return {type:'',frequency:{setValueAtTime:v=>frequencies.push(v)},connect(){},disconnect(){},start(){},stop(){}};}createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime:v=>levels.push(v)},connect(){},disconnect(){}};}suspend(){this.state='suspended';}close(){}}
 const preferences=createPreferences({window:{},storage:null});preferences.set({ambience:true,sound:true});
 const feedback=createFeedback(preferences,{window:{},document:null,AudioContext:Audio,now:()=>100000,setTimeout:(fn,ms)=>(scheduled.push({fn,ms}),++n),clearTimeout:()=>{}});
 return {preferences,feedback,scheduled,frequencies,levels};
}
test('later acts and maintenance strain gently change the same optional soundscape only after a gesture',async()=>{
 const x=setup();x.feedback.setWorld({...world,act:5,maintenanceStrain:1});assert.equal(x.scheduled.length,0);
 await x.feedback.unlock({isTrusted:true,type:'click'});assert.equal(x.scheduled[0].ms,5400);x.scheduled[0].fn();assert.ok(x.frequencies[0]>56.5);assert.ok(x.levels[0]<.35*.018);x.feedback.destroy();x.preferences.destroy();
});
test('chapter cue is optional, throttled and cannot create audio on its own',async()=>{
 const x=setup();assert.equal(x.feedback.cue('transition',{id:'act-2'}),false);await x.feedback.unlock({isTrusted:true,type:'click'});assert.equal(x.feedback.cue('transition',{id:'act-2'}),true);assert.equal(x.feedback.cue('transition',{id:'act-2'}),false);x.preferences.set({sound:false});assert.equal(x.feedback.cue('transition',{id:'act-3'}),false);x.feedback.destroy();x.preferences.destroy();
});
