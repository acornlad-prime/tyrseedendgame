import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {sha256} from '../verify-gameplay-v061.mjs';
export const PRIOR_ROOT='docs/qa/rewrite-v061-first';
export const PRIOR_SHA='715f84c3d64118c20b44233816c632937d1ea0c67b5e8cf9c6e59144d765196d';
export const SECOND_ROOT='docs/qa/rewrite-v061-second';
export const SECOND_SHA='098db1d16cf7d843fa08181a1ee36570aa7f7a356914f5217c9b2a6708dd53f4';
export async function loadRewriteRetained(out) {
  const bytes=await readFile(join(PRIOR_ROOT,'result.json'));assert.equal(sha256(bytes),PRIOR_SHA);
  const prior=JSON.parse(bytes);assert.equal(prior.execution.runId,'41181850114');assert.equal(prior.execution.sourceCommit,'5263a21065b0c5381280eb37592f65ebae9778ca');assert.equal(prior.passed,false);
  const secondBytes=await readFile(join(SECOND_ROOT,'result.json'));assert.equal(sha256(secondBytes),SECOND_SHA);
  const second=JSON.parse(secondBytes);assert.equal(second.execution.runId,'41182686162');assert.equal(second.execution.sourceCommit,'e3c6bacdf6a045dd40900a047bcb4dcc37cbac82');assert.equal(second.passed,false);assert(second.opening.passed);assert.deepEqual(second.opening.failures,[]);
  const samples=prior.metrics.samples.filter(x=>x.source==='before');assert.equal(samples.length,3);
  const metricArtifacts=prior.metrics.artifacts.filter(a=>a.path.includes('-before-'));
  const openingArtifacts=second.opening.artifacts;
  for(const [root,artifacts]of [[PRIOR_ROOT,metricArtifacts],[SECOND_ROOT,openingArtifacts]])for(const a of artifacts){const data=await readFile(join(root,a.path));assert.equal(sha256(data),a.sha256);if(out)await writeFile(join(out,a.path),data);}
  const baselineAttribution={measurementLimit:'Historical instrumentation returned full state over the browser-test protocol and used unmatched wall boundaries. Preserve raw observations, but do not claim actual pause latency or relative throughput improvement from them.',runId:prior.execution.runId,sourceCommit:prior.execution.sourceCommit,sourceSha256:prior.build.sourceSha256,resultSha256:PRIOR_SHA,path:PRIOR_ROOT+'/result.json'};
  const openingAttribution={runId:second.execution.runId,sourceCommit:second.execution.sourceCommit,sourceSha256:second.build.sourceSha256,resultSha256:SECOND_SHA,path:SECOND_ROOT+'/result.json'};
  const attribution={baseline:baselineAttribution,opening:openingAttribution,scope:'Historical baseline windows and all accepted opening layout flows are retained at their exact sources/runs. Current performance samples use a different runner: no same-runner percentage comparison. Changed scheduler/navigation is measured anew; unchanged microscopic opening markup is not rerun.'};
  return {prior,attribution,opening:{checks:second.opening.checks.map(x=>({...x,retainedFrom:x.retainedFrom||openingAttribution})),artifacts:openingArtifacts},metrics:{samples:samples.map(x=>({...x,retainedFrom:baselineAttribution})),artifacts:metricArtifacts}};
}

// Hidden active-invasion display construction changed. Retain eleventh
// inactive-invasion early/recovery only with exact source-bound projection proof.
export async function loadAcceptedRewriteV061(out,{publicationSourceSha256}={}){
 const {execFileSync}=await import('node:child_process');
 const archive='docs/qa/rewrite-v061-fourth/evidence.tar.gz',archiveSha='4c3cb0df0f4c7f5dad14a2c18168ed1452fa5ac17126dae98ac565d66b1bd390';
 assert.equal(sha256(await readFile(archive)),archiveSha);
 const extract=path=>{assert(!path.startsWith('/')&&!path.split('/').includes('..'));return execFileSync('tar',['-xOf',archive,'rewrite-v061/'+path],{maxBuffer:64*1024*1024});};
 const bytes=extract('result.json'),prior=JSON.parse(bytes);
 assert.equal(prior.execution.runId,'41185615390');assert.equal(prior.execution.sourceCommit,'7aedb003ebfe7e9d1a8e3d19a46a8584728bc999');
 assert.equal(prior.passed,false);assert(prior.metrics.passed&&prior.navigation.passed&&prior.opening.passed);
 assert(prior.targets.checks.every(c=>c.validWindow&&c.throughput&&c.report&&c.pause));
 assert.equal(prior.metrics.samples.find(s=>s.scene==='late'&&s.source==='after'&&s.speed===10).commandToVisibleMs,205.5);
 if(out)for(const a of [...prior.metrics.artifacts.filter(a=>a.path.includes('-before-')),...prior.opening.artifacts]){const b=extract(a.path);assert.equal(sha256(b),a.sha256);await writeFile(join(out,a.path),b);}
 const eleventhArchive='docs/qa/rewrite-v061-eleventh/evidence.tar.gz',eleventhSha='be9e02cdb63d861a2693e26c452c5c92abad90decc9dabe49aa7910bd034ea43';assert.equal(sha256(await readFile(eleventhArchive)),eleventhSha);
 const eleventhExtract=path=>{assert(!path.startsWith('/')&&!path.split('/').includes('..'));return execFileSync('tar',['-xOf',eleventhArchive,'rewrite-v061/'+path],{maxBuffer:64*1024*1024});};
 const eleventhBytes=eleventhExtract('result.json'),eleventh=JSON.parse(eleventhBytes);assert.equal(eleventh.execution.runId,'41194719913');assert.equal(eleventh.execution.sourceCommit,'3a68903316f4117b3c69b3f680343f46659e5496');assert.equal(eleventh.passed,false);
 let changed;
 if(publicationSourceSha256!==undefined){
  // Publication only: original CI already checked the Git diff. Require the
  // complete identical source tree and immutable accepted report, not a flag.
  const acceptedBridge=await loadPublicationSourceBridge(publicationSourceSha256);
  assert.equal(acceptedBridge.baseCommit,eleventh.execution.sourceCommit);
  changed=Object.keys(acceptedBridge.changedFiles).sort();
 }else{
  try{execFileSync('git',['cat-file','-e',eleventh.execution.sourceCommit+'^{commit}'],{stdio:'ignore'});}catch{execFileSync('git',['fetch','--no-tags','--depth=1','origin',eleventh.execution.sourceCommit],{stdio:'inherit',timeout:45000});}
  changed=execFileSync('git',['diff','--name-only',eleventh.execution.sourceCommit,'--','src'],{encoding:'utf8'}).trim().split('\n').filter(Boolean).sort();
 }
 assert.deepEqual(changed,['src/planetary-awakening.js','src/planetary-geography-ui.js','src/planetary-geography.js','src/planetary-harvest-command.js','src/planetary-invasion.js','src/planetary-knowledge-ui.js','src/planetary-knowledge.js','src/planetary-metabolism.js','src/planetary-war.js'],'Retained inactive-invasion windows permit only audited hidden display dependencies');
 const proofPath='docs/qa/report-proof-reuse-v061/paired-worker.json',proofBytes=await readFile(proofPath),proof=JSON.parse(proofBytes),earlierProofPath='docs/qa/hidden-detail-projection-v061/paired-worker.json',earlierProofBytes=await readFile(earlierProofPath),earlierProof=JSON.parse(earlierProofBytes);
 assert.equal(proof.retentionBridge.directAnchorRuntime,eleventh.execution.sourceCommit);assert.equal(String(proof.retentionBridge.anchorRun),eleventh.execution.runId);assert.equal(proof.retentionBridge.files.length,4);
 for(const path of changed)assert.equal(sha256(await readFile(path)),(proof.sources[path.slice(4)]||earlierProof.sources[path.slice(4)]).candidate,'Direct fallback proof requires exact current changed source; unchanged earlier dependency hashes remain pinned');
 const fallbackSamples=eleventh.metrics.samples.filter(s=>s.source==='after'&&['early','recovery'].includes(s.scene));assert.equal(fallbackSamples.length,2);assert(fallbackSamples.every(s=>s.replayVerified&&s.effectiveRate>=9.8&&s.reportP95Ms<=200&&s.commandToVisibleMs<=200));
 const fallbackArtifacts=eleventh.metrics.artifacts.filter(a=>a.path.includes('early-after-')||a.path.includes('recovery-after-'));
 for(const c of proof.retentionBridge.files){assert(c.exact);assert.equal(fallbackArtifacts.find(a=>a.path===c.file)?.sha256,c.sha256);}
 if(out)for(const a of fallbackArtifacts){const b=eleventhExtract(a.path);assert.equal(sha256(b),a.sha256);await writeFile(join(out,a.path),b);}
 const bridge={fallbackProjectionProof:{path:proofPath,sha256:sha256(proofBytes),unchangedDependencyHashes:{path:earlierProofPath,sha256:sha256(earlierProofBytes)}},baseCommit:eleventh.execution.sourceCommit,changedFiles:Object.fromEntries(await Promise.all(changed.map(async p=>[p,sha256(await readFile(p))]))),scope:'Only hidden/selected active-invasion display dependencies and report-local immutable proof reuse changed since eleventh. Storage, app coordinator and native/display workers unchanged; exact input/terminal full fallback projections for inactive-invasion early/recovery match. Current late windows/navigation/payload/command probes rerun.'};
 const currentFallback={runId:eleventh.execution.runId,sourceCommit:eleventh.execution.sourceCommit,resultSha256:sha256(eleventhBytes),archive:eleventhArchive,archiveSha256:eleventhSha,scope:'Retained eleventh inactive-invasion early/recovery current windows at exact original source, with four source-bound fallback projection comparisons.'};
 const metricSamples=[...prior.metrics.samples.filter(s=>s.source==='before'),...fallbackSamples];
 const metricArtifacts=[...prior.metrics.artifacts.filter(a=>a.path.includes('-before-')),...fallbackArtifacts];
 return {prior,metrics:{samples:metricSamples,artifacts:metricArtifacts},attribution:{runId:prior.execution.runId,sourceCommit:prior.execution.sourceCommit,sourceSha256:prior.build.sourceSha256,archive,archiveSha256:archiveSha,resultSha256:sha256(bytes),earlier:prior.retained,currentFallback,bridge,scope:'Retain historical baseline windows/payload and eleventh accepted inactive-invasion early/recovery with exact source attribution. Retain opening at its original accepted sources. Remeasure current navigation, actual worker payload, affected current late1x/late10x windows and fixed paused/running10x dual-endpoint command probes. Historical protocol-observed205.5ms and actual225/735ms command failures remain immutable.'}};
}

export async function loadPublicationSourceBridge(publicationSourceSha256,{root=process.cwd()}={}){
 const acceptedBytes=await readFile(join(root,'docs/qa/rewrite-v061/result.json'));
 assert.equal(sha256(acceptedBytes),'1932b3dd6e3246fc3f1965a292176d97c33fe015c66d04258ad40b4b215f4493');
 const accepted=JSON.parse(acceptedBytes);
 assert.equal(publicationSourceSha256,accepted.build.sourceSha256);
 const {fingerprintFiles}=await import('../build.mjs');
 assert.equal((await fingerprintFiles(join(root,'src'))).sha256,accepted.build.sourceSha256,'Publication cannot reuse a source bridge for changed runtime');
 return accepted.retained.bridge;
}
