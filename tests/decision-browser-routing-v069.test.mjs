import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';import{join}from'node:path';import{tmpdir}from'node:os';
import {loadScopedDecisionResumeV069,DECISION_RESUME_CONFIG_V069,DECISION_RESUME_PATHS_V069} from '../scripts/helpers/decision-resume-v069.mjs';
import {hash} from '../scripts/decision-pacing-v069.mjs';
test('official scoped routing requires fixed evidence, exact hashes and approved identity; no fresh fallback',async()=>{
 const root=await mkdtemp(join(tmpdir(),'decision-v069-routing-'));
 try{await mkdir(join(root,'docs/qa/decision-pass-v069/prior-ci-42323761684'),{recursive:true});await assert.rejects(loadScopedDecisionResumeV069({root}));
  const prior='original prior',priorResultSha256=hash(prior),currentIdentitySha256='a'.repeat(64),plan=JSON.stringify({priorResultSha256,currentIdentitySha256}),review=JSON.stringify({priorResultSha256,currentIdentitySha256});
  const config={kind:'decision-browser-scoped-resume-config-v069',executionEnvironment:'github-actions',...DECISION_RESUME_PATHS_V069,priorResultSha256,currentIdentitySha256,planSha256:hash(plan),deltaReviewSha256:hash(review)};
  const putConfig=()=>writeFile(join(root,DECISION_RESUME_CONFIG_V069),JSON.stringify(config));await putConfig();await writeFile(join(root,config.priorResultPath),prior);await writeFile(join(root,config.planPath),plan);await assert.rejects(loadScopedDecisionResumeV069({root}));await writeFile(join(root,config.deltaReviewPath),review);await assert.doesNotReject(loadScopedDecisionResumeV069({root}));
  await assert.rejects(loadScopedDecisionResumeV069({root,resumePath:'somewhere-else.json'}),/override cannot bypass/);
  await writeFile(join(root,config.planPath),'tampered');await assert.rejects(loadScopedDecisionResumeV069({root}),/hash mismatch/);await writeFile(join(root,config.planPath),plan);
  config.planPath='docs/qa/decision-pass-v069/../../../elsewhere.json';await putConfig();await assert.rejects(loadScopedDecisionResumeV069({root}),/approved fixed evidence path/);
 }finally{await rm(root,{recursive:true,force:true});}
});
