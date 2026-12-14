#!/usr/bin/env node
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fingerprintFiles,BUNDLED_ENTRYPOINTS} from './build.mjs';
import {sha256,inside,json,owners,replay} from './verify-gameplay-v061.mjs';
import {replayPaidWithCheckpoint} from './helpers/rewrite-publication-v061.mjs';
import {performanceTargets} from './verify-rewrite-v061.mjs';
import {restoreGame,getView,act} from '../src/engine.js';
import {commandReceiptPostIds,captureCommandReceipt} from '../src/command-receipt.js';
export const COMPREHENSION_RECIPE=['scripts/ui-comprehension-browser-v062.mjs','scripts/ui-comprehension-sweep-v062.mjs','scripts/verify-ui-comprehension-v062.mjs','scripts/helpers/comprehension-metrics-v062.mjs','scripts/helpers/comprehension-arrival-v062.mjs','scripts/helpers/rewrite-usability-v061.mjs','scripts/helpers/rewrite-command-probes-v061.mjs','scripts/helpers/rewrite-publication-v061.mjs','scripts/verify-gameplay-v061.mjs','scripts/verify-rewrite-v061.mjs','scripts/later-mobile-browser-v053.mjs','scripts/verify-planetary-mind-browser.mjs','scripts/build.mjs','scripts/serve.mjs','package-lock.json','.github/workflows/checkpoint.yml','.github/workflows/pages.yml'];
export async function comprehensionIdentity({root=process.cwd()}={}){
 const raw=await readFile(inside(root,'dist/build-manifest.json')),m=JSON.parse(raw),source=await fingerprintFiles(inside(root,'src')),assets=await fingerprintFiles(inside(root,'dist/'+m.assetPath));
 assert.equal(m.release,'0.62.0');assert.equal(m.sourceSha256,source.sha256);assert.equal(m.assetSha256,assets.sha256);
 assert.deepEqual(m.inputs,source.files.map(f=>({...f,path:'src/'+f.path})));assert.deepEqual(m.outputs,assets.files);assert.deepEqual(m.entrypoints,BUNDLED_ENTRYPOINTS);
 const html=await readFile(inside(root,'dist/index.html')),original=await readFile(inside(root,'index.html'));
 assert.equal(html.toString(),original.toString().replaceAll('./src/','./'+m.assetPath+'/').replace('</head>',`  <meta name="game-release" content="${m.release}" />\n</head>`));
 const recipe={};for(const file of COMPREHENSION_RECIPE)recipe[file]=sha256(await readFile(inside(root,file)));
 return {release:m.release,sourceSha256:source.sha256,assetSha256:assets.sha256,assetPath:m.assetPath,manifestSha256:sha256(raw),indexSha256:sha256(html),recipe};
}
export function assertComprehensionSweep(sweep){
 assert(sweep.complete&&sweep.interactionPassed);assert(sweep.screens.length>=40);assert.deepEqual(sweep.errors,[]);
 assert(sweep.states.every(s=>s.complete));assert(sweep.screens.every(s=>!s.horizontalOverflow));
 for(const id of ['fresh','early-colony','specialist-mid-remodel','emerged','colony-guidance','battlefield-recovery','sector-post'])assert(sweep.states.some(s=>s.id===id&&s.complete),'Missing staged screen evidence: '+id);
 for(const tab of ['body','map','planet','operations','discoveries','life','horizons','chronicle','lesser'])assert(sweep.screens.some(s=>s.id==='sector-post--'+tab+'-default'),'Missing late default screen: '+tab);
 for(const label of ['in-game-help','chronicle-search-filter-pagination','current-save-reload'])assert(sweep.transitions.some(t=>t.state==='sector-post'&&t.label===label&&t.completed),label);
 return true;
}
export async function verifyComprehensionV062({root=process.cwd(),evidencePath='docs/qa/ui-comprehension-v062/result.json',acceptanceRun=false}={}){
 const path=inside(root,evidencePath),resultBytes=await readFile(path),r=JSON.parse(resultBytes);
 if(acceptanceRun){assert.equal(process.env.GITHUB_ACTIONS,'true');assert(evidencePath.startsWith('browser-results/'));}else{const seal=JSON.parse(await readFile(inside(dirname(path),'acceptance-lock.json')));assert.equal(seal.kind,'v062-reviewed-acceptance-lock');assert.equal(seal.resultSha256,sha256(resultBytes),'Published report must be the exact independently reviewed acceptance');assert.equal(seal.sourceSha256,r.build.sourceSha256);assert.equal(seal.sourceCommit,r.execution.sourceCommit);}
 assert.equal(r.kind,'v062-player-comprehension');assert(r.passed&&r.acceptance&&r.ciExecution);assert.deepEqual(r.errors,[]);
 assert.deepEqual(r.build,await comprehensionIdentity({root}),'Only exact accepted runtime/build/recipe may publish');
 assert.match(r.execution.sourceCommit,/^[a-f0-9]{40}$/);assert.match(String(r.execution.runId),/^[1-9]\d*$/);
 assertComprehensionSweep(r.sweep);
 assert(r.artifacts.length>40);for(const a of r.artifacts){const bytes=await readFile(inside(dirname(path),a.path));assert.equal(sha256(bytes),a.sha256,a.path);if(a.path.endsWith('.png'))assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');}
 assert.equal(r.sweep.nativeActions.length,1);for(const action of r.sweep.nativeActions){assert.equal(action.action,'fleet-order-stop');const before=restoreGame(JSON.parse(await readFile(inside(dirname(path),'screens/'+action.beforePath)))),after=JSON.parse(await readFile(inside(dirname(path),'screens/'+action.afterPath)));assert(act(before,action.action,action.payload).ok);assert.deepEqual(owners(json(before)),owners(after));}
 assert(r.arrival.complete&&r.arrival.replayVerified);const arrivalInput=JSON.parse(await readFile(inside(dirname(path),r.arrival.inputPath))),arrivalTerminal=JSON.parse(await readFile(inside(dirname(path),r.arrival.terminalPath)));replay(arrivalInput,r.arrival.commands,arrivalTerminal);if(r.arrival.demonstrated){assert(r.arrival.events.some(e=>e.kind==='arrived'));assert(r.arrival.unloadedAmount>0);assert(Math.abs(r.arrival.deliveredIncrement-r.arrival.unloadedAmount)<1e-7);}else assert(r.arrival.unverifiedReason);
 assert(r.metrics.passed&&r.metrics.samples.length===1);assert.deepEqual(r.metrics.failures,[]);
 assert.deepEqual(r.targets,performanceTargets(r.metrics,r.commandProbes));for(const c of r.targets.checks)for(const key of ['validWindow','throughput','report','pause'])assert(c[key],key+' missed');
 const sample=r.metrics.samples[0];assert.equal(sample.scene,'late');assert.equal(sample.source,'after');assert.equal(sample.speed,10);assert(sample.replayVerified&&sample.reportLatenciesMs.length>0);
 assert.equal(sample.simulatedSeconds,sample.intervalNativeEnd-sample.intervalNativeStart);assert.equal(sample.activeWallSeconds,(sample.intervalWallEnd-sample.intervalWallStart)/1000);assert.equal(sample.effectiveRate,sample.simulatedSeconds/sample.activeWallSeconds);
 const sorted=[...sample.reportLatenciesMs].sort((a,b)=>a-b);assert.equal(sample.reportP95Ms,sorted[Math.ceil(sorted.length*.95)-1]);
 const terminal=JSON.parse(await readFile(inside(dirname(path),sample.terminalPath)));assert.equal(sha256(JSON.stringify(terminal)),sample.terminalStateSha256);assert.deepEqual(json(restoreGame(terminal)),terminal);
 // Sustained journal was natively replayed at acceptance; immutable source/build/recipe
 // and every raw artifact are locked above. Do not repeat its 450-game-second replay
 // in the unchanged 45s publication gate. The two paid/current-save journals below
 // execute native replay again and reconstruct the actual admission receipt.
 assert(r.commandProbes.passed&&r.commandProbes.probes.length===2);assert.deepEqual(r.commandProbes.probes.map(p=>p.mode).sort(),['paused','running-10x']);assert(r.targets.commandChecks.every(c=>c.passed));
  for(const p of r.commandProbes.probes){assert(p.passed&&p.replayVerified);assert(p.controlPaintSettledAt>=p.controlReadyAt&&p.clickAt>=p.controlPaintSettledAt);assert(p.clickHandlerReturnedAt>=p.clickAt&&p.repeatedClickReturnedAt>=p.clickHandlerReturnedAt&&p.receiptFirstRafAt>=p.repeatedClickReturnedAt&&p.receiptSecondRafAt>=p.receiptFirstRafAt);assert.equal(p.receiptSecondRafAt,p.receiptVisibleAt);assert(p.sawBusy);assert.equal(p.afterCount,p.beforeCount+1);assert.deepEqual(p.afterIds.filter(id=>!p.beforeIds.includes(id)),[p.nativePostId]);assert.equal(p.latencyMs,p.visibleAt-p.clickAt);assert.equal(p.pausedAtClick,p.mode==='paused');assert.equal(p.selectedTheaterAtPaint,p.selectedTheaterAtClick);assert(Number.isFinite(p.displayedReportAgeSeconds)&&p.displayedReportAgeSeconds>=0);for(const message of [p.reportAtClick,p.reportAtPaint])assert(message==='World report current.'||(p.mode==='running-10x'&&/^Report at .*Current time .*actions are checked against the current world\.$/.test(message)));if(p.mode==='running-10x')assert.equal(p.speedAtClick,10);const input=JSON.parse(await readFile(inside(dirname(path),p.inputPath))),terminal=JSON.parse(await readFile(inside(dirname(path),p.terminalPath)));assert.equal(sha256(JSON.stringify(terminal)),p.terminalStateSha256);assert.deepEqual(json(restoreGame(terminal)),terminal);const receiptInput=JSON.parse(await readFile(inside(dirname(path),p.receiptInputPath)));replayPaidWithCheckpoint(input,p.commands,terminal,receiptInput);const paid=p.commands.filter(c=>c.action==='planetary-sector-post');assert.equal(paid.length,1);assert(p.repeatBlockedAndReviewAvailable&&p.modalReceiptIsolation&&p.receiptPassed&&p.fullReportPassed);assert(p.receiptRect.left>=0&&p.receiptRect.right<=p.receiptViewport.width&&p.receiptRect.top>=0&&p.receiptRect.bottom<=p.receiptViewport.height);if(p.visibleTickerTop!==null)assert(p.receiptRect.bottom<=p.visibleTickerTop-8);assert.equal(p.receiptLatencyMs,p.receiptVisibleAt-p.clickAt);assert.equal(p.fullReportConvergenceMs,p.latencyMs);assert(p.workspaceInertAfterClick&&p.repeatedButtonConnected);assert.match(p.receiptPendingMessage,/updating/i);assert.equal(receiptInput.elapsed,paid[0].at);const receiptState=restoreGame(receiptInput),priorPostIds=commandReceiptPostIds(receiptState),admitted=act(receiptState,'planetary-sector-post',paid[0].payload);assert(admitted.ok);assert.deepEqual(p.receipt,captureCommandReceipt(receiptState,'planetary-sector-post',paid[0].payload,admitted,{priorPostIds}));assert.equal(p.receipt.postId,p.nativePostId);const theater=getView(restoreGame(terminal)).planetaryInvasion.theaters.find(t=>t.id===p.selectedTheaterAtPaint),post=theater?.sectorPosts.find(x=>x.id===p.nativePostId);assert(post);assert.equal(post.targetSectorId,paid[0].payload.sectorId);}
 return {release:r.build.release,runUrl:r.execution.runUrl,screens:r.sweep.screens.length,performance:r.metrics.summary,targets:r.targets,scope:'Exact-source current UI and one sustained late 10x window; independent player checklist review remains a separate requirement.'};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await verifyComprehensionV062({evidencePath:process.argv.find(x=>x.startsWith('--evidence='))?.slice(11)||'docs/qa/ui-comprehension-v062/result.json'})));
