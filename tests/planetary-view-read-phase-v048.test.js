import test from 'node:test';import assert from 'node:assert/strict';
import {getView,act,step} from '../src/engine.js';
import {makeAuditPair} from '../scripts/helpers/v048-active-audit-scenario.mjs';
// The seed is earned; topology/fuel/support variants below are explicitly authored
// throwaway invalidation probes, never validated as an earned continuation.
test('immutable view reuse ends before topology, support, supply, paid decisions and native work change',()=>{
 const {active:s}=makeAuditPair();getView(s);
 const verify=()=>{const before=JSON.stringify(s);assert.deepEqual(getView(s),getView(structuredClone(s)));assert.equal(JSON.stringify(s),before);};
 for(const link of s.planetaryMetabolism.links)link.enabled=false;verify();
 for(const link of s.planetaryMetabolism.links)link.enabled=true;verify();
 const holders=Object.values(s.planetaryNeuralSupport.holders),donor=holders.find(h=>h.supportKg>0),receiver=holders.find(h=>h!==donor);assert.ok(donor&&receiver);const moved=donor.supportKg*.01;donor.supportKg-=moved;receiver.supportKg+=moved;verify();
 const body=Object.values(s.planetaryMetabolism.nodes).find(n=>n.fuelKg>0);assert.ok(body);body.fuelKg=0;verify();
 const plan=s.planetaryCognition.outcomePlans.plans[0];assert.ok(plan);const stopped=act(s,'planetary-outcome-cancel',{planId:plan.id});assert.ok(stopped.ok,stopped.reason);verify();
 s.paused=false;s.speed=1;const elapsed=s.elapsed;step(s,.25);assert.equal(s.elapsed,elapsed+.25);verify();
});
