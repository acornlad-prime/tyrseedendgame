import test from 'node:test';
import {PLANETARY_METABOLISM as C} from '../src/planetary-metabolism-content.js';
import assert from 'node:assert/strict';
import {createBiologicalScenario} from '../scripts/helpers/v050-biological-scenario.mjs';
import {planetaryMetabolismOperationalArteries,planetaryFrontierView} from '../src/planetary-metabolism.js';

test('selected perfusion graph reads preserve full ordered shared fuel allocation under live mutations',()=>{
 const initial=createBiologicalScenario().state,ids=initial.planetaryMetabolism.links.map(l=>l.id),selected=new Set([ids[0],ids.at(-1),'missing-link']);
 for(const mode of ['normal','scarce-fuel','disabled','lost-capital','lost-endpoint','moving-cargo','blocked']){
  // Explicit authored read-only stress variants, not earned scenario claims.
  const s=structuredClone(initial),m=s.planetaryMetabolism;
  if(mode==='scarce-fuel')for(const r of Object.values(m.nodes))r.fuelKg*=.000001;
  if(mode==='disabled')m.links[0].enabled=false;
  if(mode==='lost-capital')m.links[0].capitalKg=0;
  if(mode==='lost-endpoint')m.nodes[m.links[0].fromId].roles.freight=0;
  if(mode==='moving-cargo'){const sh=m.shipments.find(sh=>sh.kind==='tissue');assert(sh);sh.status='travelling';sh.linkId=ids[0];sh.travelRemainingSeconds=0;sh.returning=true;sh.carriedFuelKg=0;}
  const calls=[],api={planetaryWarArteryAccess:(_s,l)=>{calls.push(l.id);return {ok:true,loadingFactor:mode==='blocked'&&l.id===ids[0]?0:1,travelFactor:1,repairFactor:1,reason:'authored access'};}};
  const before=structuredClone(s),full=planetaryMetabolismOperationalArteries(s,api);assert.equal(calls.length,ids.length);calls.length=0;
  const narrow=planetaryMetabolismOperationalArteries(s,api,selected);
  assert.deepEqual(narrow,full.filter(l=>selected.has(l.id)),mode);
  assert.deepEqual(calls,ids.filter(id=>selected.has(id)),mode+' avoids unrelated access projections');
  assert.deepEqual(s,before,mode+' must not mutate physical fuel or state');
 }
});

test('selected later artery cannot reclaim fuel already allocated to an earlier parallel artery',()=>{
 const s=createBiologicalScenario().state,m=s.planetaryMetabolism,a=structuredClone(m.links[0]);a.enabled=true;a.capitalKg=1000000;const b={...structuredClone(a),id:a.id+'-authored-second'};m.links=[a,b];
 const upkeep=new Map(planetaryFrontierView(s).nodes.map(r=>[r.theaterId,r.upkeepFuelKgPerSecond]));
 for(const id of [a.fromId,a.toId])m.nodes[id].fuelKg=upkeep.get(id)+a.capitalKg*C.linkUpkeepFuelPerKgSecond*.6;
 const full=planetaryMetabolismOperationalArteries(s),selected=planetaryMetabolismOperationalArteries(s,{},new Set([b.id]));
 assert(Math.abs(full[0].supplyFactor-1)<1e-8);assert(full[1].supplyFactor<.21);assert.deepEqual(selected,[full[1]]);
});
