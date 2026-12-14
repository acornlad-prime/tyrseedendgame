import test from 'node:test';import assert from 'node:assert/strict';
import{createBiologicalScenario}from'../scripts/helpers/v050-biological-scenario.mjs';
import{planetaryMetabolismStatus}from'../src/planetary-metabolism.js';
import{planetaryWarArteryAccess,planetaryWarHarvestAccess}from'../src/planetary-war.js';
const seed=createBiologicalScenario().state;
const api={planetaryWarArteryAccess,planetaryWarHarvestAccess};
const compare=(s,a=api)=>{const raw=JSON.stringify(s),expected=planetaryMetabolismStatus(s,a,{reuseTransportWork:false}),actual=planetaryMetabolismStatus(s,a);assert.deepEqual(actual,expected);assert.equal(JSON.stringify(s),raw);return actual;};
test('complete metabolism status reuses only unchanged endpoint work within a single read',()=>{compare(structuredClone(seed));});
test('fuel, topology, anatomy, work commitments and callback changes invalidate the next status read',()=>{
 const s=structuredClone(seed),r=Object.values(s.planetaryMetabolism.nodes)[0];compare(s);r.fuelKg=0;compare(s);r.roles.freight*=.5;compare(s);s.planetaryMetabolism.links.reverse();compare(s);if(s.planetaryMetabolism.links[0])s.planetaryMetabolism.links[0].enabled=false;compare(s);r.workPriority='transport';compare(s);
 let demand=0;const a={...api,planetaryExternalConstructionDemandPerSecond:()=>demand};compare(s,a);demand=1e9;compare(s,a);
});
test('returned status records are still caller-owned and do not poison later reads',()=>{const s=structuredClone(seed),a=compare(s);if(a.links[0])a.links[0].arteryAccess.reason='not native';a.nodes[0].roles.freight=-1;const b=compare(s);assert(b.nodes[0].roles.freight>=0);assert.notEqual(b.links[0]?.arteryAccess.reason,'not native');});
