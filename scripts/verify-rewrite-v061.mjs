#!/usr/bin/env node
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fingerprintFiles} from './build.mjs';
import {sha256, inside, replay, json} from './verify-gameplay-v061.mjs';
import {verifyPublicationBridge,publicationReplayRequired,replayPaidWithCheckpoint} from './helpers/rewrite-publication-v061.mjs';
import {loadAcceptedRewriteV061} from './helpers/rewrite-retained-v061.mjs';
import {restoreGame,getView,act} from '../src/engine.js';
import {commandReceiptPostIds,captureCommandReceipt} from '../src/command-receipt.js';
export const BASELINE='dce03c1cf035b961a2d499f0deeb3d79e01d32d8';
export const RECIPE=['scripts/rewrite-browser-v061.mjs','scripts/verify-rewrite-v061.mjs','scripts/helpers/rewrite-desktop-metrics-v061.mjs','scripts/helpers/rewrite-usability-v061.mjs','scripts/helpers/rewrite-retained-v061.mjs','scripts/helpers/rewrite-command-probes-v061.mjs','scripts/helpers/rewrite-storage-diagnostic-v061.mjs','scripts/later-mobile-browser-v053.mjs','scripts/verify-planetary-mind-browser.mjs','scripts/build.mjs','scripts/serve.mjs','package-lock.json','.github/workflows/checkpoint.yml'];
export async function rewriteIdentity({root=process.cwd()}={}) {
  const b=await readFile(inside(root,'dist/build-manifest.json')),m=JSON.parse(b);
  const source=await fingerprintFiles(inside(root,'src')),assets=await fingerprintFiles(inside(root,'dist/'+m.assetPath));
  assert.equal(m.release,'0.61.0');assert.equal(m.sourceSha256,source.sha256);assert.equal(m.assetSha256,assets.sha256);
  assert.deepEqual(m.inputs,source.files.map(x=>({...x,path:'src/'+x.path})));assert.deepEqual(m.outputs,assets.files);
  const recipe={};for(const path of RECIPE)recipe[path]=sha256(await readFile(inside(root,path)));
  return {release:m.release,sourceSha256:source.sha256,assetSha256:assets.sha256,assetPath:m.assetPath,manifestSha256:sha256(b),indexSha256:sha256(await readFile(inside(root,'dist/index.html'))),recipe};
}
export function performanceTargets(metrics,commandProbes) {
  const current=metrics.samples.filter(x=>x.source==='after');
  return {requested10xMinimum:9.8,reportP95MaximumMs:200,commandMaximumMs:200,
    scope:'Bounded observed windows, not a whole-campaign guarantee. Rate floor allows 2% wall-boundary tolerance; raw actual rate retained.',
    checks:current.map(x=>({scene:x.scene,speed:x.speed,validWindow:(x.stopReason==='window-complete'&&x.activeWallSeconds>=44.5)||(x.scene==='recovery'&&x.stopReason==='native-stop-or-decision'&&x.decisionId==='life-story-body-recovery-signal'&&x.simulatedSeconds>0),windowScope:x.scene==='recovery'?'Actual recovery stops at its native decision; not a full45-second sustained window':'Full45-second sustained window',throughput:x.effectiveRate>=(x.speed===10?9.8:.98),report:x.reportP95Ms!==null&&x.reportP95Ms<=200,command:x.scene==='late'?null:x.commandToVisibleMs!==null&&x.commandToVisibleMs<=200,commandMeasuredSeparately:x.scene==='late',historicalCommandObservationMs:x.commandToVisibleMs,pause:x.pauseLatencyMs<=200})),
    commandChecks:(commandProbes?.probes||[]).map(p=>({mode:p.mode,latencyMs:p.latencyMs,receiptLatencyMs:p.receiptLatencyMs,fullReportConvergenceMs:p.latencyMs,passed:p.replayVerified===true&&Number.isFinite(p.receiptLatencyMs)&&p.receiptLatencyMs<=200&&Number.isFinite(p.latencyMs)&&p.latencyMs<=200})),commandScope:'Late paid command gates require both actual native receipt paint and full report convergence<=200ms in fixed paused/running10x probes; neither endpoint substitutes for the other. Historical pre-window protocol-observed values remain above and in the immutable fourth-run failure.'};
}
export async function verifyRewriteV061({root=process.cwd(),evidencePath='docs/qa/rewrite-v061/result.json'}={}) {
  const path=inside(root,evidencePath),resultBytes=await readFile(path),r=JSON.parse(resultBytes);
  assert.equal(r.kind,'v061-selective-projection-usability');assert(r.passed);assert.deepEqual(r.errors,[]);
  await verifyPublicationBridge({root,resultBytes,accepted:r.build,current:await rewriteIdentity({root})});
  const retained=await loadAcceptedRewriteV061(undefined,{publicationSourceSha256:r.build.sourceSha256});assert.deepEqual(r.retained,retained.attribution);
  for(const sample of retained.metrics.samples)assert.deepEqual(r.metrics.samples.find(x=>x.scene===sample.scene&&x.source===sample.source&&x.speed===sample.speed),sample);assert.deepEqual(r.opening,retained.prior.opening);assert.deepEqual(r.payloads.before,retained.prior.payloads.before);assert.equal(r.payloads.beforeRetainedFrom,retained.attribution.runId);assert.deepEqual(r.payloads.displayRequest,retained.prior.payloads.displayRequest);
  assert.equal(r.baseline.commit,BASELINE);
  assert.match(r.execution.sourceCommit,/^[a-f0-9]{40}$/);assert.match(String(r.execution.runId),/^[1-9]\d*$/);
  assert(r.metrics.passed&&r.metrics.samples.length===7);assert.deepEqual(r.metrics.failures,[]);
  assert.deepEqual(r.targets,performanceTargets(r.metrics,r.commandProbes));
  for(const c of r.targets.checks){assert(c.command!==false);if(c.scene==='late')assert(c.commandMeasuredSeparately&&c.command===null);}
  for(const c of r.targets.checks)for(const key of ['validWindow','throughput','report','pause'])assert(c[key],`${c.scene} ${c.speed}x ${key} missed`);
  assert(r.opening.passed&&r.opening.checks.length===6);assert.deepEqual(r.opening.failures,[]);assert(r.navigation.passed);assert.equal(r.navigation.lazyReadOnlyChecks.length,7);assert(r.navigation.reclamationDraftPreserved);assert.equal(r.navigation.retainedPreviewChecks.length,2);
  for(const c of r.opening.checks)assert(c.passed&&!c.layout.horizontalOverflow);
  for(const a of [...r.metrics.artifacts,...r.opening.artifacts,...r.navigation.artifacts,...r.commandProbes.artifacts,...(r.storageDiagnostic?.artifacts||[])]) {
    const bytes=await readFile(inside(dirname(path),a.path));assert.equal(sha256(bytes),a.sha256,a.path);
    if(a.kind==='screenshot')assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  }
  for(const sample of r.metrics.samples) {
    assert(sample.replayVerified&&sample.reportLatenciesMs.length>0);
    if(sample.source==='after'){assert.equal(sample.simulatedSeconds,sample.intervalNativeEnd-sample.intervalNativeStart);assert.equal(sample.activeWallSeconds,(sample.intervalWallEnd-sample.intervalWallStart)/1000);assert.equal(sample.effectiveRate,sample.simulatedSeconds/sample.activeWallSeconds);assert(sample.intervalScope.includes('Matched native elapsed'));}
    const input=JSON.parse(await readFile(inside(dirname(path),sample.inputPath))),terminal=JSON.parse(await readFile(inside(dirname(path),sample.terminalPath)));
    assert.equal(sha256(JSON.stringify(terminal)),sample.terminalStateSha256);
    assert.deepEqual(json(restoreGame(terminal)),terminal);
    // Retained journals keep exact immutable correctness proof and source bridge.
    // Current sustained histories also retain exact accepted-source replay proof.
    // Focused paid/current-save journals below still execute native simulation.
    if(publicationReplayRequired(sample,retained.metrics.samples))replay(input,sample.commands,terminal);
  }
  assert(r.commandProbes.passed);assert.equal(r.commandProbes.probes.length,2);assert.deepEqual(r.commandProbes.probes.map(p=>p.mode).sort(),['paused','running-10x']);
  assert(r.targets.commandChecks.every(c=>c.passed));
  for(const p of r.commandProbes.probes){assert(p.passed&&p.replayVerified);assert(p.controlPaintSettledAt>=p.controlReadyAt&&p.clickAt>=p.controlPaintSettledAt);assert(p.clickHandlerReturnedAt>=p.clickAt&&p.repeatedClickReturnedAt>=p.clickHandlerReturnedAt&&p.receiptFirstRafAt>=p.repeatedClickReturnedAt&&p.receiptSecondRafAt>=p.receiptFirstRafAt);assert.equal(p.receiptSecondRafAt,p.receiptVisibleAt);assert(p.sawBusy);assert.equal(p.afterCount,p.beforeCount+1);assert.deepEqual(p.afterIds.filter(id=>!p.beforeIds.includes(id)),[p.nativePostId]);assert.equal(p.latencyMs,p.visibleAt-p.clickAt);assert.equal(p.pausedAtClick,p.mode==='paused');assert.equal(p.selectedTheaterAtPaint,p.selectedTheaterAtClick);assert(Number.isFinite(p.displayedReportAgeSeconds)&&p.displayedReportAgeSeconds>=0);for(const message of [p.reportAtClick,p.reportAtPaint])assert(message==='World report current.'||(p.mode==='running-10x'&&/^Report at .*Current time .*actions are checked against the current world\.$/.test(message)));if(p.mode==='running-10x')assert.equal(p.speedAtClick,10);const input=JSON.parse(await readFile(inside(dirname(path),p.inputPath))),terminal=JSON.parse(await readFile(inside(dirname(path),p.terminalPath)));assert.equal(sha256(JSON.stringify(terminal)),p.terminalStateSha256);assert.deepEqual(json(restoreGame(terminal)),terminal);const receiptInput=JSON.parse(await readFile(inside(dirname(path),p.receiptInputPath)));replayPaidWithCheckpoint(input,p.commands,terminal,receiptInput);const paid=p.commands.filter(c=>c.action==='planetary-sector-post');assert.equal(paid.length,1);assert(p.repeatBlockedAndReviewAvailable&&p.modalReceiptIsolation&&p.receiptPassed&&p.fullReportPassed);assert(p.receiptRect.left>=0&&p.receiptRect.right<=p.receiptViewport.width&&p.receiptRect.top>=0&&p.receiptRect.bottom<=p.receiptViewport.height);if(p.visibleTickerTop!==null)assert(p.receiptRect.bottom<=p.visibleTickerTop-8);assert.equal(p.receiptLatencyMs,p.receiptVisibleAt-p.clickAt);assert.equal(p.fullReportConvergenceMs,p.latencyMs);assert(p.workspaceInertAfterClick&&p.repeatedButtonConnected);assert.match(p.receiptPendingMessage,/updating/i);assert.equal(receiptInput.elapsed,paid[0].at);const receiptState=restoreGame(receiptInput),priorPostIds=commandReceiptPostIds(receiptState),admitted=act(receiptState,'planetary-sector-post',paid[0].payload);assert(admitted.ok);assert.deepEqual(p.receipt,captureCommandReceipt(receiptState,'planetary-sector-post',paid[0].payload,admitted,{priorPostIds}));assert.equal(p.receipt.postId,p.nativePostId);const theater=getView(restoreGame(terminal)).planetaryInvasion.theaters.find(t=>t.id===p.selectedTheaterAtPaint),post=theater?.sectorPosts.find(x=>x.id===p.nativePostId);assert(post);assert.equal(post.targetSectorId,paid[0].payload.sectorId);}
  assert(r.payloads.before.viewJsonBytes>0&&r.payloads.after.viewJsonBytes>0);
  assert.equal(r.priorGameplay.path,'docs/qa/gameplay-v061/result.json');
  assert.equal(sha256(await readFile(inside(root,r.priorGameplay.path))),r.priorGameplay.sha256);
  return {release:r.build.release,runUrl:r.execution.runUrl,performance:r.metrics.summary,targets:r.targets,opening:r.opening.comparison,commandProbes:r.commandProbes,payloads:r.payloads,priorGameplay:r.priorGameplay};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await verifyRewriteV061({evidencePath:process.argv.find(x=>x.startsWith('--evidence='))?.slice(11)||'docs/qa/rewrite-v061/result.json'})));
