/** Explicit, reviewed source-delta retention. Retained images never become current captures. */
import assert from 'node:assert/strict';
import {readFile,realpath} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
import {hash} from '../decision-pacing-v069.mjs';
export const DECISION_RESUME_CONFIG_V069='docs/qa/decision-pass-v069/resume-config.json';
export const DECISION_RESUME_PATHS_V069={priorResultPath:'docs/qa/decision-pass-v069/prior-ci-42323761684/result.json',planPath:'docs/qa/decision-pass-v069/resume-plan-ci.json',deltaReviewPath:'docs/qa/decision-pass-v069/delta-review-ci.json'};
export async function loadScopedDecisionResumeV069({root=process.cwd(),resumePath=null,resumePlanPath=null,deltaReviewPath=null}={}){
 const base=await realpath(resolve(root,'docs/qa/decision-pass-v069'));
 const contained=async path=>{const absolute=await realpath(resolve(root,path));assert(absolute.startsWith(base+sep),'Resume evidence cannot escape the fixed v069 evidence directory');return absolute;};
 const configRaw=await readFile(await contained(DECISION_RESUME_CONFIG_V069)),config=JSON.parse(configRaw);assert.equal(config.kind,'decision-browser-scoped-resume-config-v069');assert.equal(config.executionEnvironment,'github-actions');assert.match(config.currentIdentitySha256,/^[a-f0-9]{64}$/);
 const fields=[['priorResultPath','priorResultSha256',resumePath],['planPath','planSha256',resumePlanPath],['deltaReviewPath','deltaReviewSha256',deltaReviewPath]],contents={};
 for(const [pathKey,hashKey,override]of fields){assert.equal(config[pathKey],DECISION_RESUME_PATHS_V069[pathKey],'Only the approved fixed evidence path may be used');assert.match(config[hashKey],/^[a-f0-9]{64}$/);if(override!==null&&override!==undefined)assert.equal(resolve(root,override),resolve(root,config[pathKey]),'An override cannot bypass the committed scoped continuation');contents[pathKey]=await readFile(await contained(config[pathKey]));assert.equal(hash(contents[pathKey]),config[hashKey],`Configured ${pathKey} hash mismatch`);}
 for(const key of ['planPath','deltaReviewPath']){const item=JSON.parse(contents[key]);assert.equal(item.priorResultSha256,config.priorResultSha256);assert.equal(item.currentIdentitySha256,config.currentIdentitySha256);}
 return {config,configRaw,configPath:DECISION_RESUME_CONFIG_V069};
}
const sorted=x=>[...x].sort();
const files=identity=>({...Object.fromEntries((identity.sourceFiles||[]).map(f=>['source:src/'+f.path,f.sha256])),...Object.fromEntries(Object.entries(identity.recipe||{}).map(([p,h])=>['recipe:'+p,h]))});
export function decisionIdentityDeltas(before,after){const b=files(before),a=files(after);return sorted(new Set([...Object.keys(b),...Object.keys(a)])).filter(path=>b[path]!==a[path]).map(path=>({path,beforeSha256:b[path]??null,afterSha256:a[path]??null}));}
export function passedDecisionChecks(report){return new Set(report.sessions.filter(s=>!s.errors.length&&s.checks.length===1&&s.checks[0].executed).map(s=>s.name));}
export function validateScopedDecisionResume({prior,priorResultSha256,build,plan,review,cases}){
 assert.equal(prior.kind,'decision-browser-v069');assert.equal(plan.kind,'decision-browser-scoped-resume-v069');assert.equal(plan.priorResultSha256,priorResultSha256);assert.match(priorResultSha256,/^[a-f0-9]{64}$/);assert.equal(plan.currentIdentitySha256,hash(build));
 assert(prior.build.sourceFiles?.length&&build.sourceFiles?.length,'Source file hashes must exist on both sides');const deltas=decisionIdentityDeltas(prior.build,build);assert(deltas.length,'Use ordinary exact-identity resume when no file changed');assert.deepEqual(plan.deltas,deltas,'Every exact changed source or recipe file needs an old/new hash');
 assert.equal(review.kind,'decision-browser-delta-review-v069');assert.equal(review.passed,true);assert.equal(review.independent,true);assert.equal(review.fileReviewComplete,true);assert.equal(review.priorResultSha256,priorResultSha256);assert.equal(review.currentIdentitySha256,hash(build));assert.deepEqual(review.deltas,deltas);assert(typeof review.reviewer==='string'&&review.reviewer.trim().length>0);assert(typeof review.summary==='string'&&review.summary.length>=20);
 const oldCases=prior.caseDefinitions;assert(Array.isArray(oldCases)&&oldCases.length);const oldIds=new Set(oldCases.map(c=>c.id)),current=new Map(cases.map(c=>[c.id,c])),passed=passedDecisionChecks(prior),retained=new Set(),historical=[];
 const supplemental=cases.filter(c=>!oldIds.has(c.id)).map(c=>c.id);assert.deepEqual(sorted(plan.supplementalChecks||[]),sorted(supplemental),'Only genuinely new case IDs count as supplemental coverage');
 assert(Array.isArray(review.checkImpacts));const impacts=new Map(review.checkImpacts.map(i=>[i.checkId,i]));assert.equal(impacts.size,review.checkImpacts.length,'Duplicate impact entry');
 for(const old of oldCases){
  const impact=impacts.get(old.id);assert(impact,`Independent impact review missing for ${old.id}`);assert(typeof impact.explanation==='string'&&impact.explanation.length>=20,`Explain applicability for ${old.id}`);assert.deepEqual(sorted(impact.changedFiles||[]),sorted([...new Set(impact.changedFiles||[])]));for(const p of impact.changedFiles||[])assert(deltas.some(d=>d.path===p),`Unknown reviewed delta ${p}`);
  if(passed.has(old.id)&&impact.applicable===true){assert(current.has(old.id),`Retained pass ${old.id} must remain explicitly required`);assert.equal(current.get(old.id).input,old.input);assert.equal(current.get(old.id).terminalPolicy||'read-only',old.terminalPolicy||'read-only','Retained terminal contract changed');const b=prior.build.inputFiles?.[old.input],a=build.inputFiles?.[old.input];assert(b&&a);assert.deepEqual(a,b,`Retained input identity changed for ${old.id}`);retained.add(old.id);assert.deepEqual(impact.supplementalChecks||[],[],'An applicable retained pass cannot hide supplemental re-execution');}
  else if(passed.has(old.id)){
   assert.equal(impact.applicable,false);assert(!current.has(old.id),`Passed check ${old.id} is inapplicable: preserve it historically and add specifically named new coverage instead of rerunning/relabeling it`);assert(impact.supplementalChecks?.length,`Changed pass ${old.id} requires specific new coverage`);for(const id of impact.supplementalChecks)assert(supplemental.includes(id),`Replacement ${id} must be a genuinely new case`);historical.push({checkId:old.id,sourceSha256:prior.build.sourceSha256,replacementChecks:impact.supplementalChecks,reason:impact.explanation});
  }else if(!current.has(old.id)){assert(impact.supplementalChecks?.length,`Removed failed/unreached check ${old.id} needs named replacement coverage`);for(const id of impact.supplementalChecks)assert(supplemental.includes(id));}
 }
 for(const id of supplemental)assert(review.checkImpacts.some(i=>i.supplementalChecks?.includes(id))||review.newCoverage?.some(i=>i.checkId===id&&typeof i.reason==='string'&&i.reason.length>=20),`New case ${id} needs a stated coverage purpose`);
 const execute=cases.map(c=>c.id).filter(id=>!retained.has(id));assert.deepEqual(sorted(plan.executeChecks),sorted(execute),'Execution is exactly failed/unreached plus declared new supplemental coverage');
 return {retained,execute,historical,deltas,reviewer:review.reviewer};
}
