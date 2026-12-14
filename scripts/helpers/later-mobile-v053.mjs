import assert from 'node:assert/strict';
import {join} from 'node:path';
import {nextOpeningLesson,markOpeningLesson} from '../../src/opening-guidance.js';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {hash,stateHash} from './planetary-mind-browser-checkpoint.mjs';
import {predatoryGrowthPanel} from '../../src/predatory-growth-ui.js';
import {loadNarrativeInputs} from './narrative-v052-inputs.mjs';
import {planetaryInvasionPanel} from '../../src/planetary-invasion-ui.js';
import {predatoryLineagePassages} from '../../src/predatory-lineage-history.js';
import {planetaryEndingHistoryPanel} from '../../src/planetary-ending-history.js';
import {hiveCommandPanel} from '../../src/hive-command-ui.js';
import {MIND_OWNERS} from './planetary-mind-browser-checkpoint.mjs';
import {getView,restoreGame,quotePlanetaryInvasion} from '../../src/engine.js';
export const MOBILE_WIDTHS=[420,360];
export const MOBILE_CHECKS=['regional-default','regional-expanded','supported-target','supported-neural-anatomy','supported-body-deep-link','earth-default','earth-expanded','earth-review','earth-committed'];
export const MOBILE_OWNERS=[...MIND_OWNERS,'resources','research','projects','microbialOrigin'];
export function sameMobileOwners(actual,expected,label){assert.equal(actual.elapsed,expected.elapsed,label);assert.equal(actual.paused,true,label);for(const key of MOBILE_OWNERS)assert.deepEqual(actual[key],expected[key],`${label}: ${key}`);}
export async function prepareLaterMobile(){
 const all=await loadNarrativeInputs(),fixtures={},provenance={};
 for(const id of ['regional','supported','earth','terminal']){fixtures[id]=all.fixtures[id];provenance[id]=all.provenance[id];sameMobileOwners(restoreGame(structuredClone(fixtures[id])),fixtures[id],id+' preflight');}
 const meshPath='docs/qa/v053-earned-mesh-segment-state.json.gz.b64',meshProofPath='docs/qa/v053-earned-mesh-segment.json',encoded=await readFile(meshPath),proofBytes=await readFile(meshProofPath),proof=JSON.parse(proofBytes);
 assert.equal(hash(encoded),'dfa07abb7eb2c2289c681fde82589ae9a1352b92392a16786b9ed2764dd826d2');assert.equal(hash(encoded),proof.derivedState.archiveSha256);assert.deepEqual(proof.assistance,[]);assert.deepEqual(proof.derivedState.assistance,[]);assert.equal(proof.derivedState.kind,'earned-derived');
 const rawMesh=JSON.parse(gunzipSync(Buffer.from(encoded.toString().trim(),'base64')));assert.equal(stateHash(rawMesh),proof.finalStateSha256);assert.deepEqual(restoreGame(structuredClone(rawMesh)),rawMesh);const mesh=structuredClone(rawMesh);mesh.paused=true;assert.deepEqual(restoreGame(structuredClone(mesh)),mesh);fixtures.mesh=mesh;provenance.mesh={path:meshPath,fileSha256:hash(encoded),provenancePath:meshProofPath,provenanceSha256:hash(proofBytes),stateSha256:proof.finalStateSha256,restoredPausedSha256:stateHash(mesh),kind:'earned-derived',assistance:[],normalization:'Exact native restore; paused=true only. No grants, actions or native time advancement.'};
 const views=Object.fromEntries(Object.entries(fixtures).map(([id,s])=>[id,getView(s,{includePlanning:false})]));
 assert(views.regional.hiveCommand.bodies.some(b=>b.id===fixtures.regional.selectedSite));
 assert(views.supported.hiveCommand.bodies.some(b=>b.id==='hollow'));
 const meshView=views.mesh.predatoryGrowth;assert.equal(meshView.form,'mesh');assert.equal(meshView.lineage.learned,true);assert(meshView.capitalKg>0);const meshHtml=predatoryGrowthPanel(meshView,{compact:true,selection:{}});for(const marker of ['predatory-lineage-regional','predatory-form-picker','predatory-flow-account'])assert(meshHtml.includes(marker));
 const action='planetary-cognition-focus',payload={theaterId:'as_south',mode:'instinct'},quote=quotePlanetaryInvasion(fixtures.earth,action,payload);
 assert.equal(quote.ok,true);assert.equal(quote.costKg,0);assert.notEqual(fixtures.earth.planetaryCognition.focus.as_south,payload.mode);
 assert(views.earth.planetaryInvasion.theaters.find(t=>t.id==='as_south').processingExplanation);
 // Render the actual selected native models before CI; do not guess a control
 // exists from a different stage or manually invent a UI fixture.
 const supportedHtml=planetaryInvasionPanel(views.supported.planetaryInvasion,{selectedId:'as_south'}),earthHtml=planetaryInvasionPanel(views.earth.planetaryInvasion,{selectedId:'as_south'});
 for(const marker of ['data-invasion-theater','invasion-selected-summary','invasion-meld-body','<figcaption>'])assert(supportedHtml.includes(marker),marker+' supported actual render');
 for(const marker of ['invasion-process-as_south','data-invasion-form-id="focus-as_south"','data-invasion-field="mode"','data-invasion-review="focus-as_south"'])assert(earthHtml.includes(marker),marker+' Earth actual render');
 const hiveHtml=hiveCommandPanel(views.supported.hiveCommand);assert(hiveHtml.includes('hive-body-flow-hollow'));assert(hiveHtml.includes('data-tab="body" data-inspect-site="hollow"'));
 const terminal=fixtures.terminal;assert.deepEqual(restoreGame(structuredClone(terminal)),terminal,'Terminal exact current restore');
 const endingPassages=predatoryLineagePassages(terminal);assert(endingPassages.length>0);assert.equal(terminal.ending.kind,'planetary-organism');
 const endingHtml=planetaryEndingHistoryPanel(terminal);for(const p of endingPassages)assert(endingHtml.includes(`data-ending-passage="${p.id}"`));
 return {fixtures,provenance,views,action,payload,quote,endingPassages};
}
export function validateLaterMobileReport(report){
 assert.equal(report.kind,'later-mobile-v053');assert.equal(report.passed,true);assert.equal(report.ciExecution,true);assert.equal(report.browserChecksRun,true);assert.equal(report.noGrants,true);assert.deepEqual(report.errors,[]);
 assert.deepEqual(report.checks.map(x=>`${x.width}:${x.name}`).sort(),MOBILE_WIDTHS.flatMap(w=>MOBILE_CHECKS.map(n=>`${w}:${n}`)).sort());
 for(const c of report.checks){assert.equal(c.passed,true);assert.equal(c.hasTouch,true);assert.equal(c.horizontalOverflow,false);assert.match(c.screenshotSha256,/^[a-f0-9]{64}$/);}
 for(const width of MOBILE_WIDTHS){const c=report.checks.find(c=>c.width===width&&c.name==='earth-committed');assert.equal(c.nativeEquality,true);assert.equal(c.reloadVerified,true);assert.equal(c.touchCommit,true);}
 assert.equal(report.desktopChecks?.length,report.resume?.kind==='reviewed-desktop-and-failed-mesh-only'?5:2);const ending=report.desktopChecks.find(c=>c.name==='personal-origin-ending');assert.equal(ending.name,'personal-origin-ending');assert.equal(ending.width,1440);assert.equal(ending.passed,true);assert.equal(ending.nativePassagesVerified,true);assert.equal(ending.exactSavedState,true);assert.equal(ending.horizontalOverflow,false);assert.match(ending.screenshotSha256,/^[a-f0-9]{64}$/);
 const mesh=report.desktopChecks.find(c=>c.name==='earned-inherited-mesh');assert.equal(mesh.width,1440);assert.equal(mesh.passed,true);assert.equal(mesh.nativeSourceVerified,true);assert.equal(mesh.exactSavedState,true);assert.equal(mesh.noPaidOrder,true);assert.equal(mesh.horizontalOverflow,false);assert.match(mesh.screenshotSha256,/^[a-f0-9]{64}$/);
 if(report.resume?.kind==='reviewed-desktop-and-failed-mesh-only'){for(const name of REVIEWED_UI_CHECKS){const c=report.desktopChecks.find(c=>c.name===name);assert.equal(c.width,1440);assert.equal(c.passed,true);assert.equal(c.carried,false);assert.equal(c.horizontalOverflow,false);}assert.equal(report.desktopChecks.find(c=>c.name==='supported-body-context').selectedBodyBudgetVerified,true);assert.equal(report.desktopChecks.find(c=>c.name==='earth-focus-review').chosenFocusTradeoffVerified,true);assert.equal(report.desktopChecks.find(c=>c.name==='earth-focus-committed').reloadVerified,true);}
 return true;
}

// The only permitted save difference in this read-only mesh check is the
// actual first-organs lesson shown and acknowledged by the browser.
export function assertMeshOnboardingState(actual,input){
 assert.deepEqual(input.openingGuidance,{version:1,seen:[],dismissed:false});assert.equal(nextOpeningLesson(input),'first-organs');
 const expected=structuredClone(input);assert.equal(markOpeningLesson(expected,'first-organs'),true);
 assert.deepEqual(actual,expected,'Mesh read preserves all native state plus exactly first-organs acknowledgment');
 return {path:'openingGuidance.seen',before:[],after:['first-organs'],reason:'Native first-organs onboarding shown and acknowledged after imported emerged body.'};
}
export const MOBILE_PRIOR_ROOT='docs/qa/v053-mobile-prior-40391812350';
export const MOBILE_PRIOR_SHA256='c1c67aad971e8a65f4602629a943c2c09935188c98ffc507fb19b97604001b2f';
export const REVIEWED_UI_CHECKS=['supported-body-context','earth-focus-review','earth-focus-committed'];
export const REVIEWED_UI_SOURCE_DIFF={
 'src/app.js':['6b7ae225441fc0d19d028472023e0305cec2c2ca45e33956387352c35b570329','7719feda30e0f3a479b21bf677f0fcb4b2bf348aba313ae1e4ca712dfdce0ad6'],
 'src/planetary-operation-status.js':['19110f1c311db731ec3269abaa23a45376d639e3d1ffbdc7db1ce478d1faf9df','986fdf3e92fec5d8444b28a6854a91e7c814817f15d47def06ee9f214c4ab1ef'],
 'src/planetary-invasion-ui.js':['5df4a8763d6acf17ff363110e6d4a7638b33812a5a6f11fcaea19a2089f9efbe','36d4001cfce81ec8f157d409d0be32e6b8dd856952056af4ba0c2ce8db6714f7'],
};
export function assertReviewedUiSourceDiff(before,after){
 assert.deepEqual(after.inputs.map(x=>x.path),before.inputs.map(x=>x.path));const changes=[];
 for(let i=0;i<before.inputs.length;i++){const a=before.inputs[i],b=after.inputs[i];if(a.sha256!==b.sha256){assert.deepEqual([a.sha256,b.sha256],REVIEWED_UI_SOURCE_DIFF[a.path],a.path+' exact reviewed presentation diff');changes.push(a.path);}}
 assert.deepEqual(changes.sort(),Object.keys(REVIEWED_UI_SOURCE_DIFF).sort());return REVIEWED_UI_SOURCE_DIFF;
}
export function assertReviewedPresentationBridge(priorManifest,currentManifest){assertReviewedUiSourceDiff(priorManifest,currentManifest);return Object.keys(REVIEWED_UI_SOURCE_DIFF).sort();}
export async function loadMeshResumePrior(current,{reviewedUi=false}={}){
 const bytes=await readFile(join(MOBILE_PRIOR_ROOT,'result.json'));assert.equal(hash(bytes),MOBILE_PRIOR_SHA256);const prior=JSON.parse(bytes);
 assert.equal(prior.build.runId,40391812350);assert.equal(prior.passed,false);assert.deepEqual(prior.errors,[]);assert.equal(prior.scriptSha256,'2fef956d4b9af741d79dc91591cd18a4f26960e400f6f092bf7be7c37d5b7fce');assert.equal(prior.helperSha256,'1a2b9aabf09bd752f0ee250f25360bb37e0c49638066eac2d96e6a35ed7bc9ab');
 if(reviewedUi){const beforeBytes=await readFile(join(MOBILE_PRIOR_ROOT,'build-manifest.json'));assert.equal(hash(beforeBytes),prior.build.manifestSha256);const afterBytes=await readFile('dist/build-manifest.json');assert.equal(hash(afterBytes),current.build.manifestSha256);assertReviewedPresentationBridge(JSON.parse(beforeBytes),JSON.parse(afterBytes));}
 for(const key of (reviewedUi?['release','sourceIndexSha256','faviconSha256','packageSha256']:['release','sourceSha256','assetSha256','manifestSha256','sourceIndexSha256','indexSha256','faviconSha256','packageSha256']))assert.equal(current.build[key],prior.build[key],key+' unchanged for failed-tail resume');
 for(const path of ['scripts/build.mjs','scripts/serve.mjs','package-lock.json'])assert.equal(current.build.recipeFiles[path],prior.build.recipeFiles[path]);
 assert.equal(current.inputHelperSha256,prior.inputHelperSha256);assert.deepEqual(current.inputs,prior.inputs);
 assert.deepEqual(prior.checks.map(c=>`${c.width}:${c.name}`).sort(),MOBILE_WIDTHS.flatMap(w=>MOBILE_CHECKS.map(n=>`${w}:${n}`)).sort());
 const ending=prior.desktopChecks.find(c=>c.name==='personal-origin-ending'),failed=prior.desktopChecks.find(c=>c.name==='earned-inherited-mesh');assert.equal(prior.desktopChecks.length,2);assert.equal(ending.passed,true);assert.equal(ending.exactSavedState,true);assert.equal(ending.nativePassagesVerified,true);assert.equal(failed.passed,false);assert.match(prior.failure,/Read-only inherited mesh view preserves exact normalized state/);assert.match(prior.failure,/first-organs/);
 const screenshots=[];for(const check of [...prior.checks,ending]){assert.equal(check.passed,true);assert.equal(check.horizontalOverflow,false);const bytes=await readFile(join(MOBILE_PRIOR_ROOT,check.screenshot));assert.equal(hash(bytes),check.screenshotSha256);screenshots.push({name:check.screenshot,bytes});}
 return {prior,screenshots};
}
