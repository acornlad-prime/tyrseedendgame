import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {continuousHash,verifyContinuousJournal,validatePresentationTransition} from '../scripts/helpers/continuous-campaign-v054.mjs';
test('active reclaim copy bridge pins an actual447 diagnostic without adopting it into the campaign',()=>{
 const read=p=>JSON.parse(fs.readFileSync(p)),life=read('artifacts/v054-continuous/447-native-harvest-custody-priority-boundary/checkpoint.json'),receipt=read('artifacts/v054-reclaim-work-display-diagnostic-447.json'),proof=verifyContinuousJournal(life.records),before=JSON.stringify(life);
 assert.equal(proof.stateSha256,continuousHash(life.state));assert.equal(validatePresentationTransition(receipt,proof.sourceFingerprint,receipt.toFingerprint,proof.stateSha256),true);assert.equal(JSON.stringify(life),before);
 for(const change of [p=>p.stateSha256='f'.repeat(64),p=>p.kind='native-repair-transition',p=>p.sourceReview.files[0].afterSha256='f'.repeat(64),p=>p.afterManifest.find(r=>r.path==='src/engine.js').sha256='f'.repeat(64),p=>p.beforeManifest.find(r=>r.path==='src/planetary-invasion-ui.js').sha256='f'.repeat(64)]){const altered=structuredClone(receipt);change(altered);assert.throws(()=>validatePresentationTransition(altered,proof.sourceFingerprint,receipt.toFingerprint,proof.stateSha256));}
});
