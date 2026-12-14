import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame,act,quoteAdvanceUntil} from '../src/engine.js';
import {advanceUntilAction as wait,advanceUntilQuote as quote} from '../src/advance-until.js';
import {lateWaitTargets} from '../src/late-wait.js';
import {planetaryMetabolismTick,planetaryMetabolismProof,takePlanetaryConstructionCapacity} from '../src/planetary-metabolism.js';
import {planetaryInvasionTick} from '../src/planetary-invasion.js';
import {planetaryWarHarvestAccess} from '../src/planetary-war.js';
const hash='095c90b11b28bb51091a09881e7585dc4d33eaf0ef352b255123e3a37d13fbd3',input=new URL(`../artifacts/browser-checkpoints/sha256/${hash}/save.json`,import.meta.url);
function checkpoint(){const bytes=fs.readFileSync(input);assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);const raw=JSON.parse(bytes),s=restoreGame(structuredClone(raw));assert.deepEqual(s,raw);return s;}
function grow(s){const before=s.planetaryMetabolism.nodes.as_west.reserveKg,r=act(s,'planetary-invasion-grow-fleet',{theaterId:'as_west',amountKg:1e6,confirm:true});assert(r.ok,r.reason);assert.equal(s.planetaryMetabolism.nodes.as_west.reserveKg,before-1e6);const c=s.planetaryInvasion.cradles.at(-1);return {c,ref:'late-cradle:'+encodeURIComponent(c.id)};}
function roundtrip(s){assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);}

test('current paid cradle runs a real engine quarter-step, separates paid work from age and restores inert',()=>{
 const s=checkpoint(),{c,ref}=grow(s),at=s.elapsed,before=structuredClone(s);assert(quoteAdvanceUntil(s,{kind:'completion',ref,maxSeconds:121}).ok);assert.deepEqual(s,before);assert(act(s,'advance-until-start',{kind:'completion',ref,maxSeconds:121}).ok);assert(act(s,'advance-until-step').waiting);assert.equal(s.elapsed-at,.25);assert.equal(c.maturedKg,c.structureKg);
 const target=lateWaitTargets(s).find(t=>t.ref===ref);assert(target.workReady);assert.equal(target.remainingBiologicalSeconds,119.75);assert.match(target.name,/biological development remains/);roundtrip(s);const copy=restoreGame(JSON.parse(JSON.stringify(s)));assert.equal(copy.elapsed,s.elapsed);assert(copy.advanceUntil.active&&copy.paused);assert(act(copy,'advance-until-cancel').ok);assert.equal(copy.elapsed,s.elapsed);roundtrip(copy);assert.equal(createHash('sha256').update(fs.readFileSync(input)).digest('hex'),hash);
});

test('immutable current-copy native cradle segment pays work and reaches exactly 120 seconds without grants',()=>{
 // This is a metabolism/invasion owner segment, not a full campaign advance.
 // Initial state is exact, no bank or tissue is authored or assisted, and only
 // those owners run at quarter steps. A separate test covers the engine hook.
 const s=checkpoint(),{c,ref}=grow(s),at=s.elapsed,api={planetaryWarHarvestAccess,takePlanetaryConstructionCapacity},waitApi={targetKnown:()=>true,observedThreats:()=>[],stepQuarter:s=>{s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,api);planetaryInvasionTick(s,.25,api);}};
 assert(quoteAdvanceUntil(s,{kind:'completion',ref,maxSeconds:121}).ok);assert(wait(s,'advance-until-start',{kind:'completion',ref,maxSeconds:121},waitApi).ok);let result,count=0;while(s.advanceUntil.active&&count++<484)result=wait(s,'advance-until-step',{},waitApi);assert(result.completed,result.message);assert.equal(count,480);assert.equal(s.elapsed-at,120);assert.equal(c.maturedKg,c.structureKg);assert.match(result.message,/not launched or transferred/);assert(planetaryMetabolismProof(s,api).conserved);roundtrip(s);
});

test('cradle transfer, disappearance and lost supply never masquerade as completed development',()=>{
 for(const kind of ['missing','transferred','supply']){const s=checkpoint(),{c,ref}=grow(s),api={targetKnown:()=>true,observedThreats:()=>[],stepQuarter:()=>assert.fail('blocked condition must not step')};assert(wait(s,'advance-until-start',{kind:'completion',ref,maxSeconds:1},api).ok);if(kind==='missing')s.planetaryInvasion.cradles=s.planetaryInvasion.cradles.filter(r=>r.id!==c.id);if(kind==='transferred')s.planetaryInvasion.expeditionTransfers.push({cradleId:c.id});if(kind==='supply')s.planetaryMetabolism.nodes[c.theaterId].fuelKg=0;const at=s.elapsed,result=wait(s,'advance-until-step',{},api);assert(!result.completed);assert.equal(result.summary.status,'blocked');assert.equal(s.elapsed,at);}
});

test('current immutable organs retain native hunt and integration admission blockers without reconstruction',()=>{
 const s=checkpoint();for(const [action,p]of [['planetary-awakening-hunt',{tactic:'fragment',confirm:true}],['planetary-awakening-integrate',{mode:'parallel',confirm:true}]]){const before=structuredClone(s),r=act(s,action,p);assert.equal(r.ok,false);assert(r.reason);assert.deepEqual(s,before);}assert(!lateWaitTargets(s).some(t=>t.ref.startsWith('late-hunt:')||t.ref.startsWith('late-integration:')));roundtrip(s);
});

const finaleInputs=[
 {hash:'cf0c208747a301619a0d10eb78b1407ff91face4a7fb570b1e471a602753a934',bytes:4859580,prefix:'late-hunt:',phase:'returning'},
 {hash:'34dfb39cc92597f326b46859be9b1e82fd274cb1c14bbf40134ef9ccf47f4e6c',bytes:4865924,prefix:'late-integration:',phase:'coherence'},
];
for(const entry of finaleInputs)test(`exact current ${entry.phase} checkpoint admits native quarter steps and restores the paused target`,()=>{
 const path=new URL(`../artifacts/browser-checkpoints/sha256/${entry.hash}/save.json`,import.meta.url),bytes=fs.readFileSync(path);assert.equal(bytes.length,entry.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.hash);
 const raw=JSON.parse(bytes),s=restoreGame(structuredClone(raw));assert.deepEqual(s,raw);const t=lateWaitTargets(s).find(t=>t.ref.startsWith(entry.prefix));assert(t);const before=structuredClone(s);assert(quoteAdvanceUntil(s,{kind:'completion',ref:t.ref,maxSeconds:.5}).ok);assert.deepEqual(s,before);
 if(entry.phase==='returning'){const integration=lateWaitTargets(s).find(t=>t.ref.startsWith('late-integration:'));assert(integration);assert.match(quoteAdvanceUntil(s,{kind:'completion',ref:integration.ref,maxSeconds:.5}).reason,/deployed hunt/);}
 assert(act(s,'advance-until-start',{kind:'completion',ref:t.ref,maxSeconds:.5}).ok);assert(act(s,'advance-until-step').waiting);assert.equal(s.elapsed-before.elapsed,.25);const after=lateWaitTargets(s).find(x=>x.ref===t.ref);assert(after.progress>t.progress);roundtrip(s);
 const restored=restoreGame(JSON.parse(JSON.stringify(s)));assert.deepEqual(restored,s);assert(restored.paused&&restored.advanceUntil.active);const result=act(restored,'advance-until-step');assert.equal(result.summary.status,'budget');assert.equal(restored.elapsed-before.elapsed,.5);assert(!result.completed);assert.equal(restored.ending,null);roundtrip(restored);assert.equal(createHash('sha256').update(fs.readFileSync(path)).digest('hex'),entry.hash);
});
