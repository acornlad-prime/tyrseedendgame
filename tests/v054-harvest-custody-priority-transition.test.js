import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {continuousHash,verifyContinuousJournal,validateNativeHarvestCustodyPriorityTransition} from '../scripts/helpers/continuous-campaign-v054.mjs';
const read=p=>JSON.parse(fs.readFileSync(p));
test('harvest custody priority repair accepts exact reviewed446 boundary without advancing or rewriting its life',()=>{
 const life=read('artifacts/v054-continuous/446-actual-coast-custody-processing/checkpoint.json'),receipt=read('artifacts/v054-native-harvest-custody-priority-446.json'),proof=verifyContinuousJournal(life.records),before=JSON.stringify(life);
 assert.equal(proof.stateSha256,continuousHash(life.state));assert.equal(life.state.elapsed,124041.25);assert.equal(validateNativeHarvestCustodyPriorityTransition(receipt,proof.sourceFingerprint,receipt.toFingerprint,proof.stateSha256),true);assert.equal(JSON.stringify(life),before);
 for(const change of [p=>p.kind='reviewed-presentation-transition',p=>p.historicalStateRewritten=true,p=>p.appliedBy='rewrite old sightings',p=>p.stateChangesAtBoundary.push('mass'),p=>p.stateSha256='f'.repeat(64),p=>p.sourceReview.files[0].afterSha256='f'.repeat(64),p=>p.afterManifest.find(r=>r.path==='src/engine.js').sha256='f'.repeat(64),p=>p.beforeManifest.find(r=>r.path==='src/engine.js').sha256='f'.repeat(64)]){const altered=structuredClone(receipt);change(altered);assert.throws(()=>validateNativeHarvestCustodyPriorityTransition(altered,proof.sourceFingerprint,receipt.toFingerprint,proof.stateSha256));}
});
