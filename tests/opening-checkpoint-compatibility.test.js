import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame} from '../src/engine.js';
import {OPENING_LESSONS} from '../src/opening-guidance.js';
import {validateInterlockingCheckpointCompatibility,INTERLOCKING_NEUTRAL_OWNERS,LIVING_ORGANISM_NEUTRAL_OWNERS} from '../scripts/helpers/interlocking-checkpoint-compatibility.mjs';
test('native old opening checkpoint adds only exact absent defaults',()=>{
 const old=createGame(); delete old.openingGuidance; delete old.encounterConsumption;
 const restored=restoreGame(structuredClone(old));
 assert.deepEqual(validateInterlockingCheckpointCompatibility(old,restored),['encounterConsumption','openingGuidance']);
 assert.equal(restored.encounterConsumption,null);
 assert.deepEqual(restored.openingGuidance,{version:1,seen:[],dismissed:false});
});
const legacy=()=>({version:33,organs:{feeder:1},campaign:{act:1},...Object.fromEntries(Object.keys({...INTERLOCKING_NEUTRAL_OWNERS,...LIVING_ORGANISM_NEUTRAL_OWNERS}).map(k=>[k,{}]))});
test('established bodies receive only obsolete-guidance suppression, never rewards',()=>{
 const old=legacy(),restored={...structuredClone(old),encounterConsumption:null,openingGuidance:{version:1,seen:[...OPENING_LESSONS],dismissed:false}};
 assert.deepEqual(validateInterlockingCheckpointCompatibility(old,restored),['encounterConsumption','openingGuidance']);
 const funded=structuredClone(restored);funded.biomass=1;
 assert.throws(()=>validateInterlockingCheckpointCompatibility(old,funded));
 const consumed=structuredClone(restored);consumed.encounterConsumption={deaths:1};
 assert.throws(()=>validateInterlockingCheckpointCompatibility(old,consumed));
 const dismissed=structuredClone(restored);dismissed.openingGuidance.dismissed=true;
 assert.throws(()=>validateInterlockingCheckpointCompatibility(old,dismissed));
});
test('present opening fields may never be silently normalized',()=>{
 const old={...legacy(),openingGuidance:{version:1,seen:['invalid'],dismissed:false},encounterConsumption:null};
 const changed=structuredClone(old);changed.openingGuidance.seen=[];
 assert.throws(()=>validateInterlockingCheckpointCompatibility(old,changed));
});
test('microbial v1 migration preserves every earned field and adds exact grandfathering only',()=>{
 const old=createGame();old.microbialOrigin.version=1;delete old.microbialOrigin.economy;delete old.microbialOrigin.cellular;delete old.microbialOrigin.physiology;
 const restored=restoreGame(structuredClone(old));
 assert.deepEqual(validateInterlockingCheckpointCompatibility(old,restored),['microbial-origin-1-to-2']);
 for(const mutate of [s=>s.microbialOrigin.gatheredKg++,s=>s.microbialOrigin.economy.pocketUsedKg++,s=>s.microbialOrigin.economy.grandfathered=false]){
  const bad=structuredClone(restored);mutate(bad);assert.throws(()=>validateInterlockingCheckpointCompatibility(old,bad));
 }
});
test('legacy pre-microbial lives remain unchanged rather than being forced into economy v2',()=>{
 const old={...legacy(),microbialOrigin:{version:1,legacy:true},encounterConsumption:null,openingGuidance:{version:1,seen:[],dismissed:false}};
 assert.deepEqual(validateInterlockingCheckpointCompatibility(old,structuredClone(old)),[]);
});
