import test from'node:test';import assert from'node:assert/strict';
import{getView}from'../src/engine.js';import{createBiologicalScenario}from'../scripts/helpers/v050-biological-scenario.mjs';import{planetaryInvasionPanel}from'../src/planetary-invasion-ui.js';
const allocations=v=>v.planetaryInvasion.cognition.nodes.flatMap(n=>n.offers.flatMap(o=>Object.values(o.quote.attentionProjection||{}).flatMap(p=>p?.rows?[p.rows]:[])));
const freeze=(v,seen=new WeakSet())=>{if(!v||typeof v!=='object'||seen.has(v))return v;seen.add(v);for(const x of Object.values(v))freeze(x,seen);return Object.freeze(v);};
test('worker-only immutable report preserves every native value and frozen full-panel rendering',()=>{
 const s=createBiologicalScenario().state,before=JSON.stringify(s),native=getView(s),display=getView(s,{immutableDisplay:true});assert.deepEqual(display,native);assert.deepEqual(structuredClone({state:s,view:display}),{state:s,view:native});assert.equal(JSON.stringify(s),before);
 const arrays=allocations(display);assert(new Set(arrays).size<arrays.length,'same-report equal component rows share actual references');
 const expected=planetaryInvasionPanel(native.planetaryInvasion,{selectedId:native.planetaryInvasion.theaters[0]?.id});freeze(display);assert.equal(planetaryInvasionPanel(display.planetaryInvasion,{selectedId:display.planetaryInvasion.theaters[0]?.id}),expected,'full render cannot mutate shared display arrays');
});
test('display option does not leak aliases across frames or change default native ownership',()=>{
 const s=createBiologicalScenario().state,first=getView(s,{immutableDisplay:true}),second=getView(s,{immutableDisplay:true});const old=new Set(allocations(first));for(const row of allocations(second))assert(!old.has(row));
 const native=getView(s),next=getView(s),rows=allocations(native);rows[0][0].allocated=-123;assert.notEqual(allocations(next)[0][0].allocated,-123);assert.deepEqual(getView(s),next);
 const defaultArrays=allocations(next),displayArrays=allocations(second);assert(new Set(defaultArrays).size>new Set(displayArrays).size,'default retains independent quote row arrays');
});
test('current fuel, plans and connectivity remain exact after a display read',()=>{
 const s=createBiologicalScenario().state;getView(s,{immutableDisplay:true});const node=Object.values(s.planetaryMetabolism.nodes)[0];node.fuelKg=0;for(const l of s.planetaryMetabolism.links)l.enabled=false;if(s.planetaryCognition?.plans[0])s.planetaryCognition.plans[0].status='idle';const before=JSON.stringify(s);assert.deepEqual(getView(s,{immutableDisplay:true}),getView(s));assert.equal(JSON.stringify(s),before);
});
