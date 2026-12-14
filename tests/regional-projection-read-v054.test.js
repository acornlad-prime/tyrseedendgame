import test from 'node:test';import assert from 'node:assert/strict';
import{createBiologicalScenario}from'../scripts/helpers/v050-biological-scenario.mjs';
import{withRegionalScaleRead,regionalOccupationSupport,regionalDestructionSupport}from'../src/region-scale.js';
import{hungerUnificationVisible,hungerUnificationView}from'../src/hunger-unification.js';
const seed=createBiologicalScenario().state;
test('regional view proofs preserve distinct actor, purpose, operation and actual projected owners',()=>{
 const s=structuredClone(seed),t=s.sites.find(t=>t.owned);const states=[s,{...s,forces:{...s.forces,groups:[]}}];const options=[{}, {actorId:'other'}, {actorId:null}, {operationId:'claimed'}];
 for(const state of states)for(const opt of options)for(const read of[regionalOccupationSupport,regionalDestructionSupport]){const expected=read(state,t,opt),before=JSON.stringify(state);withRegionalScaleRead(state,()=>{assert.deepEqual(read(state,t,opt),expected);const own=read(state,t,opt);own.groupIds.push('not native');own.planetaryGarrison.defenseKg=-1;assert.deepEqual(read(state,t,opt),expected);});assert.equal(JSON.stringify(state),before);}
});
test('regional read scope clears on return/error and rereads changed physical inputs',()=>{
 const s=structuredClone(seed),t=s.sites.find(t=>t.owned);withRegionalScaleRead(s,()=>regionalOccupationSupport(s,t));t.health=0;t.biomass=0;const now=regionalOccupationSupport(s,t);assert.deepEqual(withRegionalScaleRead(s,()=>regionalOccupationSupport(s,t)),now);
 assert.throws(()=>withRegionalScaleRead(s,()=>{regionalOccupationSupport(s,t);throw Error('authored');}),/authored/);t.health=1;t.biomass=100;assert.deepEqual(withRegionalScaleRead(s,()=>regionalOccupationSupport(s,t)),regionalOccupationSupport(s,t));
});
test('lightweight identity visibility is exactly full native view visibility across knowledge and ownership changes',()=>{
 for(const t of seed.sites){const s={...seed,selectedSite:t.id};for(const api of [{},{nativeTargetVisible:()=>false},{nativeTargetVisible:()=>true,authorityReason:()=> 'blocked'}])assert.equal(hungerUnificationVisible(s,api),!!hungerUnificationView(s,api).visible,t.id);}
 for(const change of[{hungerUnification:null},{selectedSite:'missing'}]){const s={...seed,...change};assert.equal(hungerUnificationVisible(s),!!hungerUnificationView(s).visible);}
});
test('new emerged composite contributes only its surviving paid capital with the same cached proof',()=>{
 const s=structuredClone(seed),t=s.sites.find(t=>t.owned);s.forces.groups=[];const base=regionalOccupationSupport(s,t);
 s.forces.groups.push({id:'authored-emerged',actorId:'player',formId:'hidden_composite',location:{kind:'site',siteId:t.id},readiness:1,biomass:10,capital:[30]});
 const proof=regionalOccupationSupport(s,t);assert.equal(proof.forceCapital-base.forceCapital,30);assert.equal(proof.defense-base.defense,2);assert.deepEqual(withRegionalScaleRead(s,()=>regionalOccupationSupport(s,t)),proof);
 s.forces.groups[0].biomass=0;assert.deepEqual(withRegionalScaleRead(s,()=>regionalOccupationSupport(s,t)),base);
});
