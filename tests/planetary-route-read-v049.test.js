import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryWarRoute} from '../src/planetary-war.js';
import {planetaryMetabolismStatus} from '../src/planetary-metabolism.js';
import {makeAuditPair} from '../scripts/helpers/v048-active-audit-scenario.mjs';

// Earned-derived scenario, with explicitly authored expression changes. The old
// route's full-status adapter supplies the reference, not a changed world rule.
test('route expression lookup equals the full display read and sees immediate mutation',()=>{
 const s=makeAuditPair().active,ids=['as_southeast','oc_australia'];
 const source=s.planetaryMetabolism.nodes[ids[0]];
 assert.ok(source);
 for(const expressions of [[],[{id:'marine-circulation'}],[]]){
  source.expressions=expressions;
  for(const target of [ids[0],ids[1]]){
   assert.deepEqual(planetaryWarRoute(s,ids[0],target),planetaryWarRoute(s,ids[0],target,{planetaryMetabolismStatus}));
  }
 }
 source.expressions=[{id:'marine-circulation'}];
 assert.equal(planetaryWarRoute(s,...ids).ok,true);
 assert.equal(planetaryWarRoute(s,...ids,{planetaryMetabolismStatus:()=>({nodes:[]})}).ok,false,'explicit adapter remains authoritative');
 const sparse={planetaryMetabolism:{nodes:{[ids[0]]:{expressions:[{id:'marine-circulation'}]}}}};
 assert.equal(planetaryWarRoute(sparse,...ids).ok,true,'pure route does not require unrelated complete world display');
});
