// Bounded diagnostic only: clones a checkpoint and never advances its journal.
// Invoke with an external timeout; no full campaign is started.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import * as candidate from '../src/engine.js';
const [baselineRoot,checkpointPath,outputPath]=process.argv.slice(2);
assert.ok(baselineRoot&&checkpointPath,'Usage: node scripts/verify-tick-cost.mjs BASELINE_ROOT CHECKPOINT_JSON_GZ [REPORT_JSON]');
const baseline=await import(pathToFileURL(join(resolve(baselineRoot),'src','engine.js')));
const bytes=readFileSync(checkpointPath),record=JSON.parse(gunzipSync(bytes)),raw=record.state;
assert.ok(raw&&!raw.ending&&!raw.event,'Use an earned, nonterminal checkpoint without an open campaign decision.');
const a=baseline.restoreGame(structuredClone(raw)),b=candidate.restoreGame(structuredClone(raw)),openingElapsed=a.elapsed;
const viewOptions={includePlanning:false};
assert.deepEqual(a,b);assert.deepEqual(baseline.getView(a,viewOptions),candidate.getView(b,viewOptions));
for(const [action,payload] of [['speed',{value:1}],...(a.paused?[['pause',{}]]:[])]){
 const result=baseline.act(a,action,payload);assert.equal(result.ok,true,result.message);assert.deepEqual(result,candidate.act(b,action,payload));
}
const costs={baseline:{wall:0,cpu:0},candidate:{wall:0,cpu:0}},steps=48,warmup=16;
for(let i=0;i<steps;i++){
 const pairs=[['baseline',baseline,a],['candidate',candidate,b]];if(i%2)pairs.reverse();
 for(const [name,api,s] of pairs){
  const cpuStart=process.cpuUsage(),start=performance.now();api.step(s,.25);
  const wall=performance.now()-start,cpu=process.cpuUsage(cpuStart);
  if(i>=warmup){costs[name].wall+=wall;costs[name].cpu+=(cpu.user+cpu.system)/1000;}
 }
 assert.deepEqual(a,b,`native fixed step ${i+1}`);
 if(i%8===7){assert.deepEqual(baseline.getView(a,viewOptions),candidate.getView(b,viewOptions));console.log(`Equal native states through ${i+1} ticks; elapsed ${a.elapsed}.`);}
}
assert.equal(a.elapsed-openingElapsed,steps*.25,'All native fixed steps must actually execute.');
assert.deepEqual(baseline.restoreGame(structuredClone(a)),candidate.restoreGame(structuredClone(b)));
const report={purpose:'Diagnostic equivalence and timing only; not a campaign outcome',checkpointSha256:createHash('sha256').update(bytes).digest('hex'),checkpointSequence:record.sequence,openingElapsed,closingElapsed:a.elapsed,nativeSteps:steps,simulatedSeconds:steps*.25,warmupTicksExcluded:warmup,measuredTicks:steps-warmup,baselineCpuMilliseconds:costs.baseline.cpu,candidateCpuMilliseconds:costs.candidate.cpu,cpuSpeedup:costs.baseline.cpu/costs.candidate.cpu,baselineMilliseconds:costs.baseline.wall,candidateMilliseconds:costs.candidate.wall,speedup:costs.baseline.wall/costs.candidate.wall,stateSha256:createHash('sha256').update(JSON.stringify(a)).digest('hex'),exactNativeStateEqualityAfterEveryStep:true,exactNativeViewEqualityEvery8Steps:true,exactRestoreEquality:true};
if(outputPath)writeFileSync(outputPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
