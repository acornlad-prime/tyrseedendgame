/** Historical earned states remain historical. Only individually reviewed,
 * hash-pinned presentation changes can coexist with their original mechanics. */
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {resolve,posix} from 'node:path';
import {createHash} from 'node:crypto';
import {restoreGame,SAVE_VERSION} from '../../src/engine.js';
const hash=b=>createHash('sha256').update(b).digest('hex');
export const PRESENTATION_ONLY_PATHS=Object.freeze(['src/app.js','src/microbial-origin-ui.js','src/progressive-ui.js','src/opening-guidance-ui.js']);
export const COMPATIBILITY_PATH='tests/fixtures/cellular-opening/presentation-compatibility.json';

/** Schema 34 adds optional campaign owners, not retroactive commitments. This
 * narrow archived-opening migration admits exactly the version marker change;
 * it is not evidence that new mechanics or browser pixels match old sources. */
export function assertHistoricalSchema33Migration(raw,{label='Historical checkpoint',restore=restoreGame}={}){
 assert.equal(SAVE_VERSION,34,'Review this explicit migration before adopting a later schema');
 assert.ok(raw&&[33,34].includes(raw.version),`${label}: only reviewed schemas 33 and 34`);
 const before=structuredClone(raw),expected={...structuredClone(raw),version:34};
 const state=restore(raw);
 assert.deepEqual(raw,before,`${label}: immutable input cannot change`);
 assert.deepEqual(state,expected,`${label}: only the 33→34 root schema marker may change`);
 assert.deepEqual(restore(JSON.parse(JSON.stringify(state))),state,`${label}: current save roundtrip must be exact`);
 return state;
}


export function assertPresentationCompatibility({proof,currentSourceFiles,runtimeSha256,record,simulationClosure=[]}){
 assert.equal(hash(JSON.stringify(proof.sourceFiles)),proof.sourceFingerprint,'Earned manifest fingerprint');
 assert.deepEqual(currentSourceFiles.map(f=>f.path),proof.sourceFiles.map(f=>f.path),'Source file set changed; review mechanics instead of admitting a presentation exception');
 const currentSourceFingerprint=hash(JSON.stringify(currentSourceFiles));
 const allowedChanges=proof.sourceFiles.flatMap((f,i)=>f.sha256===currentSourceFiles[i].sha256?[]:[{path:f.path,earnedSha256:f.sha256,currentSha256:currentSourceFiles[i].sha256}]);
 if(allowedChanges.length){
  assert.ok(record,'Changed sources require an explicit reviewed presentation compatibility record');
  assert.equal(record.format,1);assert.equal(record.kind,'reviewed-presentation-only');
  assert.equal(record.earnedSourceFingerprint,proof.sourceFingerprint);
  assert.equal(record.currentSourceFingerprint,currentSourceFingerprint,'Compatibility record does not name these current bytes');
  assert.equal(record.runtimeSha256,runtimeSha256,'Current full runtime changed after presentation review');
  assert.deepEqual(record.allowedChanges,allowedChanges,'Only exact reviewed hash pairs are allowed');
  for(const change of allowedChanges){assert.ok(PRESENTATION_ONLY_PATHS.includes(change.path),`No presentation exception for ${change.path}`);assert.ok(!simulationClosure.includes(change.path),`Simulation dependency cannot be excepted: ${change.path}`);}
  assert.ok(typeof record.review==='string'&&record.review.trim().length>30,'Explain the non-mechanical review');
 }
 return {sourceFingerprint:proof.sourceFingerprint,currentSourceFingerprint,allowedChanges};
}
export async function inspectReactiveRuntime(root=process.cwd()){
 const runtime=createHash('sha256'),files=[],assets=[];
 async function walk(dir,prefix=''){
  for(const entry of(await readdir(resolve(root,dir),{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
   const path=`${dir}/${entry.name}`,relative=prefix+entry.name;
   if(entry.isDirectory())await walk(path,relative+'/');
   else{const bytes=await readFile(resolve(root,path));runtime.update(relative);runtime.update('\0');runtime.update(bytes);runtime.update('\0');assets.push({path,sha256:hash(bytes)});if(path.endsWith('.js'))files.push({path,sha256:hash(bytes)});}
  }
 }
 await walk('src');files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 return {currentSourceAssets:assets,currentSourceFiles:files,currentSourceFingerprint:hash(JSON.stringify(files)),runtimeSha256:runtime.digest('hex')};
}
export async function simulationDependencyClosure(root=process.cwd()){
 const seen=new Set();
 async function visit(path){if(seen.has(path))return;seen.add(path);const text=await readFile(resolve(root,path),'utf8');
  // Current engine uses literal ES module imports. Conservative matching includes
  // re-exports and literal dynamic imports; all other JS is pinned too.
  const refs=[...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)].map(m=>m[1]);
  for(const ref of refs.filter(x=>x.startsWith('.'))){const target=posix.normalize(posix.join(posix.dirname(path),ref.split(/[?#]/)[0]));assert.ok(target.startsWith('src/')&&target.endsWith('.js'),`Unexpected simulation dependency ${target}`);await visit(target);}
 }
 await visit('src/engine.js');return [...seen].sort();
}
export async function verifyArchivedReactiveCheckpoint({root=process.cwd(),catalog,proof,row}){
 const bytes=await readFile(resolve(root,row.path)),proofBytes=await readFile(resolve(root,row.provenancePath));
 assert.equal(hash(bytes),row.sha256,'Immutable earned checkpoint hash');assert.equal(hash(proofBytes),row.provenanceSha256,'Immutable earned provenance hash');assert.deepEqual(JSON.parse(proofBytes),proof,'Use exact stored provenance');
 assert.equal(proof.kind,'earned');assert.deepEqual(proof.assistance,[]);assert.equal(proof.parent,null);assert.equal(proof.nativeStepSeconds,.25);assert.equal(proof.sourceFingerprint,row.sourceFingerprint);
 const runnerPath=row.runnerPath||catalog.archivedRunnerPath||catalog.runner,runner=await readFile(resolve(root,runnerPath));assert.equal(hash(runner),proof.runnerSha256,'Immutable earned runner hash');if(!row.runnerPath&&catalog.archivedRunnerSha256)assert.equal(hash(runner),catalog.archivedRunnerSha256);
 const raw=JSON.parse(bytes);assert.equal(raw.microbialOrigin.version,4);
 assert.equal(hash(JSON.stringify(proof.sourceFiles)),proof.sourceFingerprint,'Historical source manifest fingerprint');
 const state=assertHistoricalSchema33Migration(raw,{label:row.id});
 return {state,historicalSourceFingerprint:proof.sourceFingerprint,fromSaveVersion:raw.version,toSaveVersion:state.version,currentMechanicsValidated:false};
}
export async function verifyReactiveCheckpointCompatibility({root=process.cwd(),catalog,proof,row}){
 const archived=await verifyArchivedReactiveCheckpoint({root,catalog,proof,row});
 const runtime=await inspectReactiveRuntime(root),simulationClosure=await simulationDependencyClosure(root);
 let record=null,recordBytes=null;try{recordBytes=await readFile(resolve(root,COMPATIBILITY_PATH));record=JSON.parse(recordBytes);}catch(e){if(e.code!=='ENOENT')throw e;}
 const source=assertPresentationCompatibility({proof,...runtime,record,simulationClosure});
 const simulationDependencyFingerprint=hash(JSON.stringify(proof.sourceFiles.filter(f=>simulationClosure.includes(f.path))));
 if(source.allowedChanges.length){assert.equal(hash(await readFile(resolve(root,record.reviewPatchPath))),record.reviewPatchSha256,'Reviewed presentation patch changed');assert.equal(record.simulationDependencyCount,simulationClosure.length);assert.equal(record.simulationDependencyFingerprint,simulationDependencyFingerprint,'Earned simulation dependency closure changed');}
 if(record?.assetReview){
  const priorBytes=await readFile(resolve(root,record.assetReview.priorManifestPath));assert.equal(hash(priorBytes),record.assetReview.priorManifestSha256,'Reviewed CSS baseline manifest');
  const before=JSON.parse(priorBytes).inputs.filter(f=>!f.path.endsWith('.js')),after=runtime.currentSourceAssets.filter(f=>!f.path.endsWith('.js'));
  const sort=xs=>[...xs].sort((a,b)=>a.path.localeCompare(b.path,'en')),a=sort(before),b=sort(after);assert.deepEqual(a.map(f=>f.path),b.map(f=>f.path));
  const delta=a.flatMap((f,i)=>f.sha256===b[i].sha256?[]:[{path:f.path,priorSha256:f.sha256,currentSha256:b[i].sha256}]);assert.deepEqual(delta,record.assetReview.allowedChanges,'Non-JavaScript source changed outside reviewed CSS delta');assert.ok(delta.every(f=>f.path==='src/microbial-origin.css'));
 }
 assert.equal(archived.state.microbialOrigin.version,4);
 return {...source,...runtime,compatibilityRecordSha256:recordBytes?hash(recordBytes):null,simulationDependencyClosure:simulationClosure,simulationDependencyFingerprint};
}

export const BROWSER_CONTINUATION_PATH='tests/fixtures/cellular-opening/browser-presentation-continuation.json';
export const BROWSER_LAYOUT_PATHS=Object.freeze(['src/app.js','src/microbial-origin-ui.js','src/microbial-origin.css']);
export function assertReactiveBrowserContinuation({priorResult,priorManifest,currentSourceAssets,runtimeSha256,record,simulationClosure=[]}){
 assert.equal(record.format,1);assert.equal(record.kind,'reviewed-browser-presentation-continuation');
 assert.equal(priorResult.status,'passed');assert.deepEqual(priorResult.errors,[]);assert.ok(priorResult.accessibility.every(r=>!r.violations.length));
 assert.equal(priorResult.runtimeSha256,record.priorRuntimeSha256);assert.equal(priorManifest.sourceSha256,record.priorRuntimeSha256);assert.equal(priorManifest.assetSha256,priorResult.build.assetSha256);assert.equal(priorManifest.assetSha256,record.priorAssetSha256);
 assert.equal(runtimeSha256,record.currentRuntimeSha256,'Current runtime changed after scoped browser review');
 const before=[...priorManifest.inputs].sort((a,b)=>a.path.localeCompare(b.path,'en')),after=[...currentSourceAssets].sort((a,b)=>a.path.localeCompare(b.path,'en'));
 assert.deepEqual(after.map(f=>f.path),before.map(f=>f.path),'Browser continuation cannot add or remove source files');
 const allowedChanges=before.flatMap((f,i)=>f.sha256===after[i].sha256?[]:[{path:f.path,priorSha256:f.sha256,currentSha256:after[i].sha256}]);
 assert.ok(allowedChanges.length);assert.deepEqual(allowedChanges,record.allowedChanges,'Browser inheritance requires exact reviewed source deltas');
 for(const change of allowedChanges){assert.ok(BROWSER_LAYOUT_PATHS.includes(change.path),`Not a scoped layout path: ${change.path}`);assert.ok(!simulationClosure.includes(change.path),'Browser inheritance cannot exempt simulation dependencies');}
 const id=r=>`${r.width}:${r.label}`,all=priorResult.checks.map(id).sort(),rerun=['1440:early-emerged','390:early-emerged'].sort();
 assert.equal(all.length,10);assert.equal(new Set(all).size,10);assert.deepEqual([...record.rerunScenarios].sort(),rerun);
 const inherited=all.filter(x=>!rerun.includes(x));assert.equal(inherited.length,8);assert.deepEqual([...record.inheritedScenarios].sort(),inherited);
 assert.ok(record.review?.length>50);return{currentRuntimeSha256:runtimeSha256,allowedChanges,rerunScenarios:rerun,inheritedScenarios:inherited};
}
export async function verifyArchivedReactiveBrowserEvidence({root=process.cwd(),priorResult,priorManifest}){
 const recordBytes=await readFile(resolve(root,BROWSER_CONTINUATION_PATH)),record=JSON.parse(recordBytes);
 assert.equal(record.format,1);assert.equal(record.kind,'reviewed-browser-presentation-continuation');
 const priorBytes=await readFile(resolve(root,record.priorResultPath)),manifestBytes=await readFile(resolve(root,record.priorManifestPath));
 assert.equal(hash(priorBytes),record.priorResultSha256,'Immutable browser parent result');assert.equal(hash(manifestBytes),record.priorManifestSha256,'Immutable browser parent build');
 assert.deepEqual(JSON.parse(priorBytes),priorResult);assert.deepEqual(JSON.parse(manifestBytes),priorManifest);assert.equal(priorResult.build.manifestSha256,record.priorManifestSha256);
 assert.equal(hash(await readFile(resolve(root,record.reviewPatchPath))),record.reviewPatchSha256,'Scoped browser review patch');
 assert.equal(priorResult.status,'passed');assert.deepEqual(priorResult.errors,[]);
 assert.ok(priorResult.accessibility.every(r=>!r.violations.length));
 assert.equal(priorResult.runtimeSha256,record.priorRuntimeSha256);
 assert.equal(priorManifest.sourceSha256,record.priorRuntimeSha256);
 assert.equal(priorManifest.assetSha256,record.priorAssetSha256);
 assert.equal(priorResult.build.assetSha256,record.priorAssetSha256);
 return {record,compatibilityRecordSha256:hash(recordBytes),currentRuntimeValidated:false};
}
export async function verifyReactiveBrowserContinuation({root=process.cwd(),priorResult,priorManifest}){
 const archived=await verifyArchivedReactiveBrowserEvidence({root,priorResult,priorManifest}),{record}=archived;
 const runtime=await inspectReactiveRuntime(root),simulationClosure=await simulationDependencyClosure(root);
 const result=assertReactiveBrowserContinuation({priorResult,priorManifest,...runtime,record,simulationClosure});
 assert.equal(record.simulationDependencyCount,simulationClosure.length);assert.equal(record.simulationDependencyFingerprint,hash(JSON.stringify(runtime.currentSourceFiles.filter(f=>simulationClosure.includes(f.path)))));
 return{...result,compatibilityRecordSha256:archived.compatibilityRecordSha256};
}
