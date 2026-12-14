import test from 'node:test';import assert from 'node:assert/strict';
import {fleetStopOutcome} from '../src/fleet-stop-outcome-ui.js';
test('stopping repeat visibly distinguishes continued passage from cancellation and unloading',()=>{
 const v={id:'vessel-5',role:'carrier',body:{biomass:10,voyage:{to:'port'}}},before=JSON.stringify(v),r=fleetStopOutcome(v,[{id:'port',name:'Known port'}],12);
 assert.equal(r.title,'Harvest carrier 5 · repeat route stopped');assert.match(r.detail,/passage already underway to Known port was not cancelled/);assert.match(r.detail,/cargo stayed aboard/);assert.equal(JSON.stringify(v),before);
});
test('stopping at shore does not pretend to unload or expose unknown port names',()=>{
 const r=fleetStopOutcome({id:'vessel-2',role:'ark',body:{location:'hidden',biomass:10}},[],2);
 assert.match(r.detail,/recorded port/);assert.match(r.detail,/did not unload cargo/);assert.doesNotMatch(r.detail,/hidden/);
});
