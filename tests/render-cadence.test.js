import test from 'node:test';
import assert from 'node:assert/strict';
import {createRenderCadence} from '../src/render-cadence.js';

test('long automatic renders wait a full interval after completion',()=>{
 let now=451,calls=0;const schedule=createRenderCadence({clock:()=>now});
 const expensive=()=>{calls++;now+=2000;};
 assert.equal(schedule.runIfDue(now,expensive),true);
 assert.equal(now,2451);
 for(const time of [2467,2600,2901])assert.equal(schedule.runIfDue(time,expensive),false);
 now=2902;assert.equal(schedule.runIfDue(now,expensive),true);assert.equal(calls,2);
});
test('manual renders are immediate and do not alter automatic scheduling',()=>{
 let now=451,calls=0;const render=()=>{calls++;};
 const schedule=createRenderCadence({clock:()=>now});
 assert.equal(schedule.runIfDue(now,render),true);
 now=452;render();assert.equal(calls,2);
 assert.equal(schedule.runIfDue(now,render),false);
 now=902;assert.equal(schedule.runIfDue(now,render),true);assert.equal(calls,3);
});
test('ordinary and long-gap refreshes render once, without catch-up bursts',()=>{
 let now=450,calls=0;const render=()=>calls++;
 const schedule=createRenderCadence({clock:()=>now});
 assert.equal(schedule.runIfDue(now,render),false);
 now=451;assert.equal(schedule.runIfDue(now,render),true);
 now=60000;assert.equal(schedule.runIfDue(now,render),true);
 assert.equal(schedule.runIfDue(now,render),false);assert.equal(calls,2);
});
