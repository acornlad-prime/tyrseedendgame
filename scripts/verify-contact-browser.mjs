#!/usr/bin/env node
/** v0.37 completed-evidence publication gate. No browser, simulation advancement
 * or campaign construction. Fails closed until real CI and screenshot review
 * have supplied the immutable evidence lock below. */
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sha256,verifyContactBuild,hashContactRecipes} from './helpers/contact-browser-evidence.mjs';
import {loadFirstContactCheckpoints,FIRST_CONTACT_CATALOG} from './helpers/first-contact-checkpoints.mjs';

// Set only after the approved CI run passes and all listed screenshots are reviewed.
const evidenceLock={
  "sourceHead": "ff76a72b76448d7f0375facd18f5c63f1cc32d08",
  "runId": 39873761602,
  "runAttempt": 1,
  "artifactId": 12467502282,
  "artifactUrl": "https://github.com/acornlad-prime/tyrseedendgame/actions/runs/39873761602/artifacts/12467502282",
  "artifactSha256": "54ff74cc0ff46905c60496a35ca789d43a6c8cda45ed834330f2eff7e67d7689",
  "files": {
    "docs/qa/contact-browser-passed-result.json": "98f8e562f320d78a4d22ec3d4ec2a0aa155170c310cf1cfe56e0bef2382acae6",
    "docs/qa/contact-browser-build-manifest.json": "19aa07e9be6963a46da8cadbd8ffa287408eecbca78c7678b6084b6c02a5b2b6",
    "docs/qa/contact-browser-visual-review.json": "6a723a15234791a4f229bd0640498f4267515de6a94478b00c9a9d0ea93c1703"
  }
};
const resultPath='docs/qa/contact-browser-passed-result.json';
const manifestPath='docs/qa/contact-browser-build-manifest.json';
const reviewPath='docs/qa/contact-browser-visual-review.json';
const recipes=['index.html','favicon.svg','package.json','package-lock.json','scripts/build.mjs','scripts/contact-browser-smoke.mjs','scripts/helpers/contact-browser-evidence.mjs','scripts/helpers/mobile-opening-audit.mjs','scripts/helpers/first-contact-checkpoints.mjs','scripts/helpers/first-contact-continuation.mjs','scripts/helpers/reactive-checkpoint-compatibility.mjs','scripts/first-contact-playthrough.mjs'];
const expectedChecks=[['compact-mobile-layout',390],['trail-warning-consumption',1440],['missing-person-evasion',390],['witnessed-location',390]];
const expectedAudits=[['compact-colony',390],['compact-early-adult',390],['trail-warning',1440],['contact-defense-plan',1440],['visitor-choice',1440],['visitor-consumed-report',1440],['visitor-paid-search',1440],['mobile-missing-person-warning',390],['mobile-defense-plan',390],['mobile-search-concealed',390],['mobile-search-reloaded',390],['mobile-search-evaded',390],['mobile-witnessed-location',390]];
const screenshots=['390-colony-baseline-v036.png',...expectedAudits.map(([label,width])=>`${width}-${label}.png`)];
const close=(a,b,label)=>assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8, label);

export function verifyContactResult(result,lock){
 assert.equal(result.schemaVersion,1);assert.equal(result.release,'0.37.0');assert.equal(result.status,'passed');assert.equal(result.failure,undefined);assert.equal(result.activeSegment,undefined);assert.deepEqual(result.errors,[]);
 assert.equal(result.gitCommit,lock.sourceHead);assert.deepEqual(result.githubRun,{id:String(lock.runId),attempt:String(lock.runAttempt)});
 assert.deepEqual(result.checks.map(row=>[row.label,row.width]),expectedChecks,'All four new bounded segments, exactly once');
 for(const row of result.checks){assert.deepEqual(row.assistance,[]);assert.equal(row.inherited,undefined,'No inherited v0.36 gameplay claims');}
 assert.deepEqual(result.accessibility.map(row=>[row.label,row.width]),expectedAudits,'All thirteen new accessibility/layout audits');
 for(const row of result.accessibility){assert.deepEqual(row.violations,[]);assert.equal(row.inherited,undefined);if(row.width===390&&row.viewport.contactWarning&&!row.viewport.detectionExpanded)assert.ok(row.viewport.remainingHeight>=row.viewport.height*.4);}
 assert.equal(result.baseline.gitCommit,'1f2b9f1c46bd68725f583e56f2e24d005ea7f499');assert.equal(result.baseline.build.manifestSha256,'91911a736ef83d4c44a2606e198aa6dda793941654a09a0e71b357a4e66002f7');assert.equal(result.baseline.build.assetPath,'assets/2030560eacbe9e02');
 const [mobile,consumption,evasion,witness]=result.checks,{comparison,layout,adultLayout}=mobile;
 for(const field of ['sameCheckpoint','sameViewport','sameOpenDisclosures'])assert.equal(comparison[field],true);
 for(const side of [comparison.before,comparison.after]){assert.equal(side.width,390);assert.equal(side.height,844);assert.equal(side.initialSense,null,'Surveyed colony is not fresh Sense coverage');assert.equal(side.horizontalOverflow,false);for(const key of ['resources','immediateFood','ongoingSense','mainDecision'])assert.ok(side[key]);}
 assert.deepEqual(comparison.before.disclosures.filter(row=>row.open),comparison.after.disclosures.filter(row=>row.open));
 assert.ok(comparison.after.pageHeight<comparison.before.pageHeight);assert.ok(comparison.after.resources.y<comparison.before.resources.y);assert.ok(comparison.after.immediateFood.y<comparison.before.immediateFood.y);
 close(comparison.heightReductionPx,comparison.before.pageHeight-comparison.after.pageHeight,'Paired pixel reduction');close(comparison.heightReductionPercent,comparison.heightReductionPx/comparison.before.pageHeight*100,'Paired percentage reduction');
 for(const item of [layout,adultLayout]){assert.equal(item.width,390);assert.equal(item.horizontalOverflow,false);assert.ok(item.controls.length);for(const control of item.controls){assert.equal(control.visible,true);assert.ok(control.height>=43.5);assert.ok(control.fontSize>=12.9);}}
 assert.equal(layout.phase,'colony');assert.equal(layout.feedControls,1);assert.equal(layout.livePressureVisible,true);assert.ok(layout.resources.y<layout.situation.y);assert.ok(layout.actions.y<layout.tissue.y);assert.ok(layout.actions.y<layout.situation.y);assert.equal(layout.viewportHeight,844);assert.ok(layout.resources.y+layout.resources.height<=layout.viewportHeight);assert.ok(layout.actions.y+layout.actions.height<=layout.viewportHeight);for(const key of ['resourceColumns','pressureColumns','tissueColumns'])assert.equal(layout[key],2);
 assert.equal(adultLayout.phase,'early-emerged');assert.ok(adultLayout.anatomyStage.height<=141);assert.ok(adultLayout.firstOrgan.y<adultLayout.decisions.y);assert.equal(adultLayout.shortcutsVisible,false);assert.ok(adultLayout.inspectionDestinations.every(Boolean));assert.equal(adultLayout.keyboardTarget,'opening-organ-choices');assert.equal(adultLayout.quoteRows.length,5);for(const row of adultLayout.quoteRows){assert.equal(row.visible,true);assert.equal(row.columns,2);assert.equal(row.metrics,3);}
 assert.ok(consumption.nativeSeconds>0);for(const row of [consumption,evasion]){assert.equal(row.defensePlan.focusedTarget,'organ-shell');assert.ok(row.defensePlan.blockedReason);}
 assert.equal(consumption.consumption.people,1);assert.equal(consumption.consumption.deaths,1);close(consumption.consumption.foodKg,45,'Unique visitor food');assert.equal(consumption.consumption.localPopulationUnchanged,true);assert.equal(consumption.consumption.localFeedstockUnchanged,true);assert.equal(consumption.consumption.receipt.people,1);assert.equal(consumption.consumption.receipt.deaths,1);assert.equal(consumption.consumption.receipt.yieldedKg,45);assert.equal(consumption.search.suppliesCommitted,40);assert.ok(consumption.search.remainingSeconds>0);
 assert.equal(evasion.concealPublicControl,true);assert.equal(evasion.reloadExact,true);assert.equal(evasion.suppliesCommitted,40);assert.equal(evasion.deathReceiptPreserved,true);assert.ok(evasion.nativeSeconds>=269);assert.ok(evasion.exposure<=evasion.trailGoal+1e-8);
 assert.equal(witness.reloadExact,true);assert.equal(witness.noFalseConcealShortcut,true);assert.ok(witness.knownSites.length>0);
 assert.ok(result.coverageGaps.some(text=>text.includes('not a full campaign')));assert.ok(result.coverageGaps.some(text=>text.includes('already surveyed')));
}

export async function verifyContactBrowser({root=process.cwd(),read=readFile}={}){
 assert.ok(evidenceLock,'No approved completed v0.37 browser evidence is locked yet');
 const bytes=path=>read(resolve(root,path));
 for(const [path,hash]of Object.entries(evidenceLock.files))assert.equal(sha256(await bytes(path)),hash,`Changed pinned contact evidence: ${path}`);
 assert.deepEqual(Object.keys(evidenceLock.files).sort(),[resultPath,manifestPath,reviewPath].sort());
 assert.match(evidenceLock.sourceHead,/^[a-f0-9]{40}$/);assert.match(evidenceLock.artifactSha256,/^[a-f0-9]{64}$/);assert.equal(evidenceLock.artifactUrl,`https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${evidenceLock.runId}/artifacts/${evidenceLock.artifactId}`);
 const result=JSON.parse(await bytes(resultPath)),review=JSON.parse(await bytes(reviewPath));verifyContactResult(result,evidenceLock);
 assert.equal(review.passed,true);assert.equal(review.release,'0.37.0');assert.equal(String(review.runId),String(evidenceLock.runId));assert.equal(review.artifactSha256,evidenceLock.artifactSha256);assert.deepEqual(review.screenshots.map(row=>row.path).sort(),screenshots.slice().sort());for(const row of review.screenshots){assert.match(row.sha256,/^[a-f0-9]{64}$/);assert.ok(row.observation);}
 const build=await verifyContactBuild({root});assert.equal(sha256(await bytes(manifestPath)),result.build.manifestSha256);assert.equal(build.evidence.manifestSha256,result.build.manifestSha256,'Current build is exactly the browser-tested build');assert.deepEqual(build.evidence,result.build);assert.equal(build.manifest.sourceSha256,result.runtimeSha256);
 assert.deepEqual(await hashContactRecipes(recipes,{root}),result.recipes,'Exact tested build/package/harness recipes');assert.equal(result.harnessSha256,sha256(await bytes('scripts/contact-browser-smoke.mjs')));
 for(const [path,hash]of Object.entries(result.preservedHistoricalEvidence))assert.equal(sha256(await bytes(path)),hash,`Immutable v0.36 evidence: ${path}`);
 const loaded=await loadFirstContactCheckpoints({root});assert.equal(loaded.runtimeSha256,result.runtimeSha256);assert.equal(result.provenance.catalogPath,FIRST_CONTACT_CATALOG);assert.equal(result.provenance.catalogSha256,sha256(await bytes(FIRST_CONTACT_CATALOG)));assert.equal(result.provenance.kind,'earned-derived');assert.deepEqual(result.provenance.assistance,[]);assert.deepEqual(result.provenance.parent,loaded.catalog.parent);assert.deepEqual(result.provenance.runs,loaded.catalog.runs);assert.deepEqual(result.provenance.checkpoints,loaded.catalog.checkpoints);assert.equal(result.provenance.sourceFingerprint,loaded.sourceFingerprint);assert.equal(result.provenance.simulationSourceFingerprint,loaded.simulationSourceFingerprint);assert.equal(loaded.checkpoints.size,15);assert.equal(result.provenance.earningRuntimeSha256,loaded.catalog.runtimeSha256);assert.equal(result.provenance.receivingRuntimeSha256,loaded.runtimeSha256);assert.deepEqual(result.provenance.presentationCompatibility,loaded.presentationCompatibility||null);if(loaded.catalog.runtimeSha256!==loaded.runtimeSha256)assert.ok(loaded.presentationCompatibility,'Changed presentation requires its separately validated receiving receipt');
 for(const [label,name]of [['trail-warning-consumption','trail-warning'],['missing-person-evasion','consumed-report'],['witnessed-location','witnessed-location']])assert.equal(result.checks.find(row=>row.label===label).sha256,loaded.checkpoints.get(name).row.sha256);
 assert.deepEqual(result.historicalCheckpoints.map(row=>row.name),['early-colony','early-emerged']);for(const row of result.historicalCheckpoints){assert.equal(sha256(await bytes(row.path)),row.sha256);assert.equal(sha256(await bytes(row.provenancePath)),row.provenanceSha256);assert.equal(row.kind,'earned');assert.deepEqual(row.assistance,[]);assert.equal(row.receivingRuntimeSha256,result.runtimeSha256);assert.equal(row.fullExactRestore,true);}
 assert.equal(result.checks[0].sha256,result.historicalCheckpoints[0].sha256);assert.equal(result.checks[0].adultSha256,result.historicalCheckpoints[1].sha256);
 return {passed:true,release:'0.37.0',browserChecksRun:false,nativeContinuationRun:false,verifiedCompletedBrowserEvidence:true,sourceRun:evidenceLock.runId,sourceHead:evidenceLock.sourceHead,resultSha256:evidenceLock.files[resultPath],runtimeSha256:result.runtimeSha256,build:result.build,newSegments:4,accessibilityAudits:13,violations:0,restoredImmutableCheckpoints:loaded.checkpoints.size,reviewedScreenshots:screenshots.length,pairedColonyLayout:result.checks[0].comparison,artifact:evidenceLock.artifactUrl,artifactSha256:evidenceLock.artifactSha256};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 let result;try{result=await verifyContactBrowser();console.log('Verified completed v0.37 contact and mobile evidence. No browser or campaign rerun.');}catch(error){result={passed:false,browserChecksRun:false,nativeContinuationRun:false,message:error.message};process.exitCode=1;}
 await mkdir('browser-results',{recursive:true});await writeFile('browser-results/contact-release-verification.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
}
