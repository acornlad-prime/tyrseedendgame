import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame} from '../src/engine.js';
import {createPredatoryGrowth} from '../src/predatory-growth.js';
import {validateInterlockingCheckpointCompatibility} from '../scripts/helpers/interlocking-checkpoint-compatibility.mjs';
import {restoreReleaseUiFixtureState,sha256} from '../scripts/helpers/release-ui-fixture-store.mjs';
function legacy(version){const s=createGame();s.version=version;delete s.predatoryGrowth;s.hungerDomains.version=3;for(const j of s.hungerDomains.jobs)delete j.balanceProfile;if(version===32)delete s.swarmRaids;return s;}
for(const version of [32,33,34])test(`schema ${version} adds exact neutral morphology and frozen continental terms only`,()=>{
 const s=legacy(version),before=structuredClone(s),restored=restoreGame(structuredClone(s));
 const additions=validateInterlockingCheckpointCompatibility(s,restored);
 assert(additions.includes(`save-schema-${version}-to-35`));assert(additions.includes('predatoryGrowth'));assert(additions.includes('hunger-domains-3-to-4'));
 assert.deepEqual(restored.predatoryGrowth,createPredatoryGrowth());assert.deepEqual(s,before);
 const fixture={state:s,checkpointSha256:sha256(s)},loaded=restoreReleaseUiFixtureState(fixture,`legacy${version}`);
 assert.equal(loaded.compatibility.sourceStateSha256,sha256(s));assert.equal(loaded.compatibility.schemaMigration.to,35);assert.equal(loaded.compatibility.hungerDomainsMigration.to,4);
 for(const mutate of [x=>x.biomass++,x=>x.predatoryGrowth.spentKg++,x=>x.hungerDomains.serial++,x=>x.sites[0].biomass++]){const bad=structuredClone(restored);mutate(bad);assert.throws(()=>validateInterlockingCheckpointCompatibility(s,bad));}
});
test('present morphology is never eligible for neutral replacement',()=>{const s=legacy(34);s.predatoryGrowth=createPredatoryGrowth();const restored=restoreGame(structuredClone(s));restored.predatoryGrowth.recoveredKg=1;assert.throws(()=>validateInterlockingCheckpointCompatibility(s,restored));});
test('continental compatibility preserves job receipts rather than broadly ignoring owner changes',()=>{
 const s=legacy(34);s.hungerDomains.jobs=[{id:'migration-only-receipt',seed:23,provision:8,frontCapital:77}];
 // This unit isolates compatibility comparison; native restore remains responsible
 // for validating a complete, legal job before the comparison is called.
 const restored=structuredClone(s);restored.version=35;restored.predatoryGrowth=createPredatoryGrowth();restored.hungerDomains.version=4;restored.hungerDomains.jobs[0].balanceProfile='legacy';
 assert(validateInterlockingCheckpointCompatibility(s,restored).includes('hunger-domains-3-to-4'));
 for(const change of [j=>j.seed++,j=>j.provision++,j=>j.frontCapital++,j=>j.balanceProfile='predatory-v040']){const bad=structuredClone(restored);change(bad.hungerDomains.jobs[0]);assert.throws(()=>validateInterlockingCheckpointCompatibility(s,bad));}
});
