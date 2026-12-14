import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame,getView,step} from '../src/engine.js';
import {LIVING_ORGANISM_OWNER_KEYS} from '../src/living-organism-systems.js';
import {validateInterlockingCheckpointCompatibility} from '../scripts/helpers/interlocking-checkpoint-compatibility.mjs';
import {loadCampaignCheckpoint,checkpointHash} from '../scripts/helpers/campaign-checkpoint-catalog.mjs';
test('four optional owners add exactly neutral state; present malformed owners cannot normalize',()=>{
 const s=createGame(),legacy=structuredClone(s);for(const key of LIVING_ORGANISM_OWNER_KEYS)delete legacy[key];
 const restored=restoreGame(legacy);assert(restored);assert.deepEqual(validateInterlockingCheckpointCompatibility(legacy,restored),[...LIVING_ORGANISM_OWNER_KEYS]);
 assert.deepEqual(restored,s);
 for(const key of LIVING_ORGANISM_OWNER_KEYS){const malformed=structuredClone(s);malformed[key].unrecognized=true;assert.throws(()=>restoreGame(malformed),undefined,key);}
 const unrelated=structuredClone(restored);unrelated.sites[0].biomass++;assert.throws(()=>validateInterlockingCheckpointCompatibility(legacy,unrelated),/differs beyond/);
});
test('quarter-step native state and current public projections roundtrip without parallel balances',()=>{
 const s=createGame();s.paused=false;step(s,.25);assert.equal(s.elapsed,.25);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const before=checkpointHash(s),view=getView(s,{includePlanning:false});for(const key of LIVING_ORGANISM_OWNER_KEYS)assert(view[key]);assert.equal(view.livingOrganismCrises.scenes.length,0);assert.equal(checkpointHash(s),before);
});
test('immutable proposal checkpoint receives only explicit optional owners and remains independently branched',()=>{
 const a=loadCampaignCheckpoint('proposalTerms'),b=loadCampaignCheckpoint('proposalTerms');assert.deepEqual(a.state,b.state);assert.deepEqual(restoreGame(structuredClone(a.state)),a.state);
 for(const key of LIVING_ORGANISM_OWNER_KEYS)assert(a.state[key]);
});
