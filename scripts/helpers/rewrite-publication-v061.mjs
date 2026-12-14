/** Publication-only integrity bridge; never used to create browser evidence. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sha256,inside,replay,owners} from '../verify-gameplay-v061.mjs';
import {restoreGame,act,advanceRealtime,realtimeStepSeconds} from '../../src/engine.js';
export const ACCEPTED_RESULT_SHA='1932b3dd6e3246fc3f1965a292176d97c33fe015c66d04258ad40b4b215f4493';
export const ORIGINAL_VERIFIER_SHA='06d8153e19f6dddfcd28ba3556153531b3755a6d9bab106a0b0392517d1dbeee';
export const VERIFIER='scripts/verify-rewrite-v061.mjs';
export const RETAINED='scripts/helpers/rewrite-retained-v061.mjs';
export const ORIGINAL_RETAINED='docs/qa/rewrite-v061-publication/original-retained-helper.mjs';
export const ORIGINAL_RETAINED_SHA='182cb0debd868739075b8e4eb3bddc996980960e304cfe9893a1335159a90938';
export const HELPER='scripts/helpers/rewrite-publication-v061.mjs';
export const BRIDGE='docs/qa/rewrite-v061-publication/bridge.json';
export const ORIGINAL='docs/qa/rewrite-v061-publication/original-verifier.mjs';
export function assertPublicationIdentity(accepted,current,bridge){
  assert.equal(bridge.kind,'v061-publication-verification-only');
  assert.equal(bridge.acceptedResultSha256,ACCEPTED_RESULT_SHA);
  assert.equal(bridge.originalVerifierSha256,ORIGINAL_VERIFIER_SHA);
  assert.equal(bridge.originalRetainedHelperSha256,ORIGINAL_RETAINED_SHA);
  assert.deepEqual(Object.keys(bridge.currentFiles).sort(),[HELPER,VERIFIER,RETAINED].sort());
  assert.equal(accepted.recipe[VERIFIER],ORIGINAL_VERIFIER_SHA);
  assert.equal(current.recipe[VERIFIER],bridge.currentFiles[VERIFIER]);
  assert.equal(accepted.recipe[RETAINED],ORIGINAL_RETAINED_SHA);
  assert.equal(current.recipe[RETAINED],bridge.currentFiles[RETAINED]);
  const reconstructed={...current,recipe:{...current.recipe,[VERIFIER]:ORIGINAL_VERIFIER_SHA,[RETAINED]:ORIGINAL_RETAINED_SHA}};
  assert.deepEqual(reconstructed,accepted,'Only the audited publication verifier and retained-proof helper may differ from the original browser recipe');
}
export async function verifyPublicationBridge({root,resultBytes,accepted,current}){
  assert.equal(sha256(resultBytes),ACCEPTED_RESULT_SHA,'Original accepted report must remain byte-identical');
  const bridge=JSON.parse(await readFile(inside(root,BRIDGE)));
  assert.equal(sha256(await readFile(inside(root,ORIGINAL))),ORIGINAL_VERIFIER_SHA);
  assert.equal(sha256(await readFile(inside(root,ORIGINAL_RETAINED))),ORIGINAL_RETAINED_SHA);
  assertPublicationIdentity(accepted,current,bridge);
  for(const [path,hash]of Object.entries(bridge.currentFiles))assert.equal(sha256(await readFile(inside(root,path))),hash,`Reviewed publication file changed: ${path}`);
  return bridge;
}
const key=s=>`${s.source}/${s.scene}/${s.speed}`;
const CURRENT_SUSTAINED_SHA={
  "after/late/1": "5ba5ff9337360bdab3d97da12c65968cc47f0cac7c66e9483beefeee21dfe474",
  "after/late/10": "67376c3cdaad112073973da89a5377262b708c0beceb9a6cba22a756fd1fae84"
};
const RETAINED_KEYS=['before/early/10','before/late/1','before/late/10','after/early/10','after/recovery/10'];
export function publicationReplayRequired(sample,retainedSamples){
  assert.deepEqual(retainedSamples.map(key).sort(),[...RETAINED_KEYS].sort());
  const prior=retainedSamples.find(s=>key(s)===key(sample));
  if(prior){assert(prior.replayVerified);assert.deepEqual(sample,prior,'Retained correctness must match its source-bound immutable record');return false;}
  assert(sample.source==='after'&&sample.scene==='late'&&[1,10].includes(sample.speed),'Unexpected journal cannot bypass replay');
  assert.equal(sha256(JSON.stringify(sample)),CURRENT_SUSTAINED_SHA[key(sample)],'Current sustained correctness must match the exact accepted sample');
  assert(sample.replayVerified);
  return false;
}
export function replayPaidWithCheckpoint(input,commands,terminal,checkpoint,engine={restoreGame,act,advanceRealtime,realtimeStepSeconds}){
  let inspected=0;
  replay(input,commands,terminal,{...engine,act(s,action,payload){
    if(action==='planetary-sector-post'){
      inspected++;assert.equal(s.elapsed,checkpoint.elapsed);
      assert.deepEqual(owners(s),owners(checkpoint),'Exact pre-payment checkpoint must match within the terminal replay');
    }
    return engine.act(s,action,payload);
  }});
  assert.equal(inspected,1,'Exactly one paid action must be inspected');
}
