// Prepared anatomy and paid-source snapshots isolate the continuing method.
// Native payment/allocator adapter proofs live in the native integration suite.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,ORGANS} from '../src/engine.js';
import {discoveryOperatingReason} from '../src/origins.js';
import {distributedBodySleepCandidate} from '../src/distributed-body.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
function install(s,siteId,id,n=1){const t=at(s,siteId);Object.assign(t,{owned:true,discovered:true,owner:null,health:1});t.organs[id]=n;t.organCosts[id]=Array(n).fill(ORGANS.find(o=>o.id===id).cost);}
function fixture(){const s=createGame('marsh',{initializeMicrobial:false});install(s,'marsh','cortex',3);install(s,'hollow','cortex',1);return s;}
const project=(routeId,target='symbiosis')=>({kind:'research',target,cost:123,progress:7,provenance:{routeId,sources:[{kind:'site',id:'ridge'}]}});
const sleep=(s,siteId,organId,amount=1)=>distributedBodySleepCandidate(s,{siteId,organId,amount});
test('every innovation method needs live cognition but never reclaims its paid field notes',()=>{
 for(const id of ['innovate-laboratory','innovate-field','innovate-network']){
  const s=fixture(),p=project(id),before=structuredClone(p);assert.equal(discoveryOperatingReason(s,p),'');
  const quiet=sleep(sleep(s,'marsh','cortex',3),'hollow','cortex');assert.match(discoveryOperatingReason(quiet,p),/commanded cognition/);assert.deepEqual(p,before);
  // The recorded ridge has never been commanded in this prepared state.
  assert.equal(at(s,'ridge').owned,false);assert.equal(discoveryOperatingReason(s,p),'');
 }
});
test('network work needs two present thinking bodies even when one retains enough total cognition',()=>{
 const s=fixture(),p=project('innovate-network'),quiet=sleep(s,'hollow','cortex');assert.match(discoveryOperatingReason(quiet,p),/two distinct/);assert.equal(discoveryOperatingReason(s,p),'');
 assert.match(discoveryOperatingReason(s,p,{authorityReason:(_s,t)=>t.id==='hollow'?'Another mind now owns this body.':''}),/two distinct/);
});
test('controlled experimentation pauses for asleep apparatus or interpreting cognition without mutating paid work',()=>{
 const s=fixture();install(s,'marsh','nursery');install(s,'marsh','reef');const p=project('study-experiment','closed_ecologies'),before=structuredClone(p);assert.equal(discoveryOperatingReason(s,p),'');assert.match(discoveryOperatingReason(sleep(s,'marsh','nursery'),p),/supporting apparatus/);
 const quiet=sleep(sleep(s,'marsh','cortex',3),'hollow','cortex');assert.match(discoveryOperatingReason(quiet,p),/interpreting/);assert.deepEqual(p,before);assert.equal(discoveryOperatingReason(quiet,project('study-field','closed_ecologies')),'');
});
