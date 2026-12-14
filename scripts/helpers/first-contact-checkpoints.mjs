/** Read-only adoption of immutable earned-derived v0.37 contact boundaries.
 * No fixture creation, no grants, no implicit migration or campaign replay. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {restoreGame} from '../../src/engine.js';
import {sha256} from './first-contact-continuation.mjs';
import {inspectReactiveRuntime,simulationDependencyClosure,assertHistoricalSchema33Migration} from './reactive-checkpoint-compatibility.mjs';
export const FIRST_CONTACT_CATALOG='tests/fixtures/first-contact-v037/catalog.json';
export const FIRST_CONTACT_PRESENTATION_RECEIPT='tests/fixtures/first-contact-v037/receiving-presentation-20261022.json';
export function assertFirstContactPresentationCompatibility({catalog,baseline,runtime,record,simulationClosure,simulationSourceFingerprint}){
 assert.equal(record.format,1);assert.equal(record.kind,'reviewed-presentation-only-receiving-runtime');
 assert.equal(record.earningRuntimeSha256,catalog.runtimeSha256);
 assert.equal(record.receivingRuntimeSha256,runtime.runtimeSha256,'Receiving runtime must match the reviewed presentation bytes');
 assert.equal(baseline.sourceSha256,catalog.runtimeSha256,'Baseline must be the actual earning runtime');
 assert.equal(record.sourceFingerprint,catalog.sourceFingerprint);assert.equal(record.currentSourceFingerprint,runtime.currentSourceFingerprint);
 assert.equal(record.simulationSourceFingerprint,catalog.simulationSourceFingerprint);
 assert.equal(simulationSourceFingerprint,catalog.simulationSourceFingerprint,'Presentation compatibility cannot exempt mechanics');
 assert.equal(record.simulationDependencyCount,simulationClosure.length);
 const baselineJs=baseline.inputs.filter(f=>f.path.endsWith('.js')).map(({path,sha256})=>({path,sha256})).sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 assert.equal(sha256(JSON.stringify(baselineJs)),catalog.sourceFingerprint,'Earning JavaScript remains independently pinned');
 const sorted=files=>[...files].sort((a,b)=>a.path.localeCompare(b.path,'en'));
 const before=sorted(baseline.inputs),after=sorted(runtime.currentSourceAssets);
 assert.deepEqual(after.map(x=>x.path),before.map(x=>x.path),'Presentation review cannot add or remove runtime files');
 const changes=before.flatMap((f,i)=>f.sha256===after[i].sha256?[]:[{path:f.path,earningSha256:f.sha256,receivingSha256:after[i].sha256}]);
 assert.ok(changes.length>0);assert.deepEqual(record.allowedChanges,changes,'Every receiving runtime delta must be reviewed exactly');
 const allowedPaths=['src/app.js','src/microbial-origin-ui.js','src/microbial-origin.css'];
 for(const change of changes){assert.ok(allowedPaths.includes(change.path),'Only the narrowly reviewed mobile presentation paths can differ');assert.ok(!simulationClosure.includes(change.path),'Simulation dependencies cannot receive a presentation exception');}
 assert.deepEqual(record.checkpoints,catalog.checkpoints.map(x=>({id:x.id,sha256:x.sha256})),'Original save bytes must remain unchanged');
 assert.deepEqual(record.assistance,[]);assert.equal(record.nativeSteps,0);assert.equal(record.freshEarning,false);
 assert.ok(typeof record.review==='string'&&record.review.length>60,'A concrete non-mechanical presentation review is required');
}
function readPresentationCompatibility({root,catalog,runtime,simulationClosure,simulationSourceFingerprint}){
 if(runtime.runtimeSha256===catalog.runtimeSha256)return null;
 const read=path=>readFileSync(resolve(root,path)),bytes=read(FIRST_CONTACT_PRESENTATION_RECEIPT),record=JSON.parse(bytes);
 assert.equal(record.catalogPath,FIRST_CONTACT_CATALOG);assert.equal(sha256(read(FIRST_CONTACT_CATALOG)),record.catalogSha256,'Immutable earning catalog');
 const baselineBytes=read(record.baselineManifestPath);assert.equal(sha256(baselineBytes),record.baselineManifestSha256,'Pinned full-source earning baseline');
 assertFirstContactPresentationCompatibility({catalog,baseline:JSON.parse(baselineBytes),runtime,record,simulationClosure,simulationSourceFingerprint});
 return {path:FIRST_CONTACT_PRESENTATION_RECEIPT,sha256:sha256(bytes),kind:record.kind,earningRuntimeSha256:record.earningRuntimeSha256,receivingRuntimeSha256:record.receivingRuntimeSha256,allowedChanges:record.allowedChanges,sourceFingerprint:record.sourceFingerprint,currentSourceFingerprint:record.currentSourceFingerprint,simulationSourceFingerprint:record.simulationSourceFingerprint,review:record.review};
}
export async function loadFirstContactCheckpoints({root=process.cwd(),requireRuntimeMatch=true,allowSchema33Migration=false}={}){
 const read=path=>readFileSync(resolve(root,path));
 const catalog=JSON.parse(read(FIRST_CONTACT_CATALOG));assert.equal(catalog.format,1);assert.equal(catalog.kind,'earned-derived');assert.deepEqual(catalog.assistance,[]);
 const parent=catalog.parent,rawParent=read(parent.path),parentProofBytes=read(parent.provenancePath),parentProof=JSON.parse(parentProofBytes);
 assert.equal(sha256(rawParent),parent.sha256,'Immutable v0.36 parent bytes');assert.equal(sha256(parentProofBytes),parent.provenanceSha256,'Immutable v0.36 earning proof');assert.equal(parentProof.kind,'earned');assert.deepEqual(parentProof.assistance,[]);assert.equal(sha256(JSON.stringify(parentProof.sourceFiles)),parent.sourceFingerprint);assert.equal(sha256(read(parent.runnerPath)),parent.runnerSha256);
 const runtime=await inspectReactiveRuntime(root),closure=await simulationDependencyClosure(root),simulationSourceFingerprint=sha256(JSON.stringify(runtime.currentSourceFiles.filter(x=>closure.includes(x.path))));
 if(requireRuntimeMatch)assert.equal(simulationSourceFingerprint,catalog.simulationSourceFingerprint,'New mechanics require a new reviewed continuation; do not reclassify old evidence');
 const proofs=new Map(),checkpoints=new Map();
 for(const run of catalog.runs){const bytes=read(run.provenancePath);assert.equal(sha256(bytes),run.provenanceSha256);const proof=JSON.parse(bytes);assert.equal(proof.kind,'earned-derived');assert.deepEqual(proof.assistance,[]);assert.deepEqual(proof.parent,parent);assert.equal(proof.sourceFingerprint,catalog.sourceFingerprint);assert.equal(proof.simulationSourceFingerprint,catalog.simulationSourceFingerprint);assert.equal(sha256(JSON.stringify(proof.sourceFiles)),proof.sourceFingerprint);assert.equal(sha256(JSON.stringify(proof.simulationSourceFiles)),proof.simulationSourceFingerprint);assert.equal(proof.nativeStepSeconds,.25);for(const f of proof.runnerFiles){const archived=f.path==='scripts/helpers/first-contact-continuation.mjs'?'docs/qa/first-contact-v037/continuation-helper-earning-20261022.mjs':f.path==='scripts/first-contact-playthrough.mjs'?'docs/qa/first-contact-v037/playthrough-runner-earning-20261022.mjs':f.path;assert.equal(sha256(read(archived)),f.sha256,'Pinned earning continuation runner bytes, never current-helper substitution');}const summaryBytes=read(run.summaryPath);assert.equal(sha256(summaryBytes),run.summarySha256);const summary=JSON.parse(summaryBytes);assert.equal(summary.successful,true);assert.deepEqual(summary.assistance,[]);assert.equal(summary.sourceStable,true);assert.equal(summary.simulationStable,true);proofs.set(run.id,proof);}
 for(const row of catalog.checkpoints){assert.ok(proofs.has(row.runId));assert.equal(row.kind,'earned-derived');assert.deepEqual(row.assistance,[]);const bytes=read(row.path);assert.equal(sha256(bytes),row.sha256,`${row.id}: immutable checkpoint`);const original=JSON.parse(bytes),state=allowSchema33Migration?assertHistoricalSchema33Migration(original,{label:row.id,restore:restoreGame}):original;if(!allowSchema33Migration)assert.deepEqual(restoreGame(structuredClone(state)),state,`${row.id}: full exact native restore`);assert.equal(state.elapsed,row.nativeSeconds);assert.equal(row.parentSha256,parent.sha256);assert.equal(row.sourceFingerprint,catalog.sourceFingerprint);assert.equal(row.simulationSourceFingerprint,catalog.simulationSourceFingerprint);assert.ok(!checkpoints.has(row.id));checkpoints.set(row.id,{row,state,path:resolve(root,row.path),provenance:proofs.get(row.runId)});}
 const presentationCompatibility=requireRuntimeMatch?readPresentationCompatibility({root,catalog,runtime,simulationClosure:closure,simulationSourceFingerprint}):null;
 return {catalog,checkpoints,provenance:{kind:'earned-derived',assistance:[],parent,runs:[...proofs.values()]},runtimeSha256:runtime.runtimeSha256,sourceFingerprint:catalog.sourceFingerprint,simulationSourceFingerprint,presentationCompatibility,schemaMigration:allowSchema33Migration?{from:33,to:34,changedFields:['version'],freshEarning:false,simulationCompatible:false}:null};
}
