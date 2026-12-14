import test from 'node:test';
import assert from 'node:assert/strict';
import {runHumanInterdiction} from '../scripts/human-front-interdiction-scenario.mjs';
test('paid witnessed human overmatch cuts a supplied spreading front through real native combat',()=>{
 const r=runHumanInterdiction();assert.equal(r.routeCut,true);assert.equal(r.dependentFront,'isolated');assert.equal(r.independentFront,'active');assert.ok(r.remainingPlayerReserveKg>90000);assert.equal(r.playerDefenderLossKg,140);assert.ok(r.humanReserve>500);
});
test('strong visible junction defense forces a different human objective instead of a doomed purchased attack',()=>{
 const r=runHumanInterdiction({defenders:8});assert.equal(r.declined,true);assert.equal(r.paid,0);assert.match(r.reason,/less defended witnessed junction/);
});
