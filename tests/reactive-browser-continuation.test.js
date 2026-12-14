import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {assertReactiveBrowserContinuation,verifyReactiveBrowserContinuation,verifyArchivedReactiveBrowserEvidence} from '../scripts/helpers/reactive-checkpoint-compatibility.mjs';
const labels=['fresh-custom-rest-sensing','earned-remodel','early-emerged','early-first-feeder','first-human-public-observe'];
function fixture(){
 const checks=[1440,390].flatMap(width=>labels.map(label=>({width,label}))),priorResult={status:'passed',errors:[],accessibility:[{violations:[]}],runtimeSha256:'before',build:{assetSha256:'built-before'},checks};
 const priorManifest={sourceSha256:'before',assetSha256:'built-before',inputs:[{path:'src/app.js',sha256:'app-before'},{path:'src/engine.js',sha256:'engine'},{path:'src/microbial-origin.css',sha256:'css-before'}]},currentSourceAssets=structuredClone(priorManifest.inputs);currentSourceAssets[0].sha256='app-after';currentSourceAssets[2].sha256='css-after';
 const rerunScenarios=['1440:early-emerged','390:early-emerged'],record={format:1,kind:'reviewed-browser-presentation-continuation',priorRuntimeSha256:'before',currentRuntimeSha256:'after',priorAssetSha256:'built-before',allowedChanges:[{path:'src/app.js',priorSha256:'app-before',currentSha256:'app-after'},{path:'src/microbial-origin.css',priorSha256:'css-before',currentSha256:'css-after'}],rerunScenarios,inheritedScenarios:checks.map(x=>`${x.width}:${x.label}`).filter(x=>!rerunScenarios.includes(x)),review:'Reviewed layout changes apply only to the original v4 film without feeding tendrils; all inherited screen branches and mechanics are untouched.'};
 return{priorResult,priorManifest,currentSourceAssets,runtimeSha256:'after',record,simulationClosure:['src/engine.js']};
}
test('browser continuation inherits exactly eight unaffected scenarios and requires two fresh adult scenarios',()=>{const f=fixture(),r=assertReactiveBrowserContinuation(f);assert.equal(r.inheritedScenarios.length,8);assert.deepEqual(r.rerunScenarios,['1440:early-emerged','390:early-emerged']);});
test('browser inheritance rejects failed prior runs, stale assets, missing scenarios and unreviewed CSS',()=>{for(const edit of [f=>f.priorResult.status='failed',f=>f.priorResult.errors.push('error'),f=>f.priorResult.accessibility[0].violations.push({id:'bad'}),f=>f.runtimeSha256='later',f=>f.currentSourceAssets[2].sha256='other-css',f=>f.record.rerunScenarios.pop(),f=>f.record.inheritedScenarios.pop(),f=>f.priorResult.checks.pop(),f=>f.currentSourceAssets.push({path:'src/extra.css',sha256:'new'})]){const f=fixture();edit(f);assert.throws(()=>assertReactiveBrowserContinuation(f));}});
test('browser inheritance never blesses mechanics or broad unrelated stylesheet edits',()=>{for(const path of ['src/engine.js','src/styles.css']){const f=fixture();f.priorManifest.inputs[2].path=path;f.currentSourceAssets[2].path=path;f.record.allowedChanges[1].path=path;assert.throws(()=>assertReactiveBrowserContinuation(f));}const f=fixture();f.simulationClosure.push('src/app.js');assert.throws(()=>assertReactiveBrowserContinuation(f));});
test('real historical browser evidence remains pinned but cannot validate this changed campaign runtime',async()=>{
 const priorResult=JSON.parse(readFileSync('docs/qa/reactive-browser-passed-result.json')),priorManifest=JSON.parse(readFileSync('docs/qa/reactive-browser-build-manifest.json'));
 const r=await verifyArchivedReactiveBrowserEvidence({priorResult,priorManifest});
 assert.equal(r.record.inheritedScenarios.length,8);assert.match(r.compatibilityRecordSha256,/^[a-f0-9]{64}$/);assert.equal(r.currentRuntimeValidated,false);
 const historical=JSON.parse(readFileSync('docs/qa/reactive-browser-layout-result.json')),manifestBytes=readFileSync('docs/qa/reactive-browser-layout-build-manifest.json'),manifest=JSON.parse(manifestBytes);
 assert.equal(historical.status,'passed');assert.deepEqual(historical.errors,[]);assert.ok(historical.accessibility.every(a=>!a.violations.length));
 assert.equal(historical.runtimeSha256,r.record.currentRuntimeSha256);assert.equal(manifest.sourceSha256,r.record.currentRuntimeSha256);
 assert.equal(historical.build.manifestSha256,createHash('sha256').update(manifestBytes).digest('hex'));assert.equal(historical.build.assetSha256,manifest.assetSha256);
 assert.equal(historical.inheritedEvidence.compatibility.compatibilityRecordSha256,r.compatibilityRecordSha256);
 // Verify the actual archived successor's exact reviewed layout delta, not the
 // current campaign sources. No current mechanics/browser pass is inherited.
 const historicalContract=assertReactiveBrowserContinuation({priorResult,priorManifest,currentSourceAssets:manifest.inputs,runtimeSha256:manifest.sourceSha256,record:r.record,simulationClosure:['src/engine.js']});
 assert.deepEqual(historicalContract,historical.inheritedEvidence.compatibility&&Object.fromEntries(Object.entries(historical.inheritedEvidence.compatibility).filter(([k])=>k!=='compatibilityRecordSha256')));
 assert.deepEqual(historical.checks.map(c=>`${c.width}:${c.label}`).sort(),[...r.record.rerunScenarios,...r.record.inheritedScenarios].sort());
 await assert.rejects(verifyReactiveBrowserContinuation({priorResult,priorManifest}),/Current runtime changed after scoped browser review/);
});
