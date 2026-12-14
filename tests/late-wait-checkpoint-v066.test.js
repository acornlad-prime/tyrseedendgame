import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame,act,quoteAdvanceUntil} from '../src/engine.js';
import {lateWaitTargets} from '../src/late-wait.js';
import {planetaryMetabolismProof} from '../src/planetary-metabolism.js';

const hash='095c90b11b28bb51091a09881e7585dc4d33eaf0ef352b255123e3a37d13fbd3';
const input=new URL(`../artifacts/browser-checkpoints/sha256/${hash}/save.json`,import.meta.url);
// Immutable current browser export, never a live session. Tests create separate
// in-memory branches, use actual available material, and never write the input.
function checkpoint(){const bytes=fs.readFileSync(input);assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);const raw=JSON.parse(bytes),s=restoreGame(structuredClone(raw));assert.deepEqual(s,raw);return s;}
function order(s){const r=act(s,'planetary-assault',{sourceTheaterId:'as_west',targetTheaterId:'as_west',operationMode:'physical-feint',assaultKg:10000,infiltrationKg:0,defenseKg:20000,fuelKg:100000,areaKm2:.1,serviceSeconds:30});assert(r.ok,r.reason);return {ref:'late-operation:'+r.operationId,o:s.planetaryWar.assaults.find(o=>o.id===r.operationId)};}
function roundtrip(s){assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);}

test('current earned copy pays a native operation and bounded wait stops on its exact 30-second outcome',()=>{
 const s=checkpoint(),initial=s.elapsed,body=s.planetaryMetabolism.nodes.as_west,defense=body.roles.defense,area=s.planetaryTheaters.theaters.as_west.controlledAreaKm2,{ref,o}=order(s);
 assert.equal(body.roles.defense,defense-20000);const snapshot=structuredClone(s);assert(lateWaitTargets(s).some(t=>t.ref===ref));assert(quoteAdvanceUntil(s,{kind:'completion',ref,maxSeconds:35}).ok);assert.deepEqual(s,snapshot);
 assert(act(s,'advance-until-start',{kind:'completion',ref,maxSeconds:35}).ok);roundtrip(s);
 let result,count=0;while(s.advanceUntil.active&&count<140){const before=s.elapsed;result=act(s,'advance-until-step');assert.equal(s.elapsed-before,.25);count++;}
 assert.equal(count,120);assert(result.completed,result.message);assert.equal(o.status,'won');assert.equal(o.endedAt,initial+30);assert(o.fuelSpentKg>0);assert.equal(o.securedAreaKm2,0);assert.equal(s.planetaryTheaters.theaters.as_west.controlledAreaKm2,area);assert.equal(s.paused,true);assert(planetaryMetabolismProof(s).conserved);roundtrip(s);assert.equal(createHash('sha256').update(fs.readFileSync(input)).digest('hex'),hash);
});

test('current active late wait restores inert, then explicit cancel preserves paid operation',()=>{
 const s=checkpoint(),{ref,o}=order(s);assert(act(s,'advance-until-start',{kind:'completion',ref,maxSeconds:35}).ok);assert(act(s,'advance-until-step').waiting);
 const at=s.elapsed,payment=o.fuelSpentKg,copy=restoreGame(JSON.parse(JSON.stringify(s)));assert.deepEqual(copy,s);assert(copy.paused);assert.equal(copy.elapsed,at);assert(copy.advanceUntil.active);assert(act(copy,'advance-until-cancel').ok);assert.equal(copy.elapsed,at);assert.equal(copy.planetaryWar.assaults.find(x=>x.id===o.id).fuelSpentKg,payment);assert.equal(copy.planetaryWar.assaults.find(x=>x.id===o.id).status,'fighting');roundtrip(copy);
});

test('current operation knowledge gate is current and source-bound, never a raw-owner leak',()=>{
 const s=checkpoint(),{ref}=order(s);assert(quoteAdvanceUntil(s,{kind:'completion',ref,maxSeconds:35}).ok);
 // Explicit diagnostic copies: these corruptions are not adopted progression.
 for(const change of [s=>{s.planetaryMetabolism.nodes.as_west.fuelKg=0;},s=>{s.planetaryMetabolism.nodes.as_west.operatingFactor=0;},s=>{s.planetaryWar.assaults.find(o=>'late-operation:'+o.id===ref).actorId='not-player';}]){const copy=structuredClone(s);change(copy);const before=structuredClone(copy);assert.equal(quoteAdvanceUntil(copy,{kind:'completion',ref,maxSeconds:35}).ok,false);assert.deepEqual(copy,before);}
});
