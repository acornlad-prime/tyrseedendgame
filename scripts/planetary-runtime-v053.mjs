#!/usr/bin/env node
/** Reuse the accepted sustained recipe; this entry point adds bounds, not new latency definitions. */
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {workerBounds,statistics} from './helpers/v053-runtime-evidence.mjs';
const option=k=>process.argv.find(x=>x.startsWith(`--${k}=`))?.slice(k.length+3),root=option('baseline-root'),commit=option('baseline-commit'),workload=option('workload')||'prior-workload';
assert(root&&commit,'Explicit built baseline root and commit required');assert(['prior-workload','active-biological'].includes(workload));
const out=option('output')||`browser-results/v053-${workload}`;
execFileSync(process.execPath,['scripts/planetary-paired-runtime-v050.mjs','--sustained','--report-kind=planetary-v053-paired-runtime-diagnostic','--baseline-label=Explicit published v052 versus current, identical paid historical workload',`--baseline-root=${root}`,`--baseline-commit=${commit}`,`--output=${out}`,...(workload==='active-biological'?['--biological','--published-biological']:[]),...(process.argv.includes('--preflight-only')?['--preflight-only']:[])],{stdio:'inherit',timeout:720000});
const report=JSON.parse(readFileSync(`${out}/result.json`));
const hashFile=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
report.v053={wrapperSha256:hashFile(import.meta.filename),summaryHelperSha256:hashFile('scripts/helpers/v053-runtime-evidence.mjs'),scope:'Current-vs-explicit-published paired historical-workload diagnostic, not campaign/release acceptance; original metrics retained',baselineCommit:commit,workload,workerBounds:report.samples.map(s=>({id:s.id,byKind:workerBounds(s.diagnostics.workers)})),usableTarget:{steady10xMinimum:9.5,preferredUsableInputP95Ms:200,notUniversalSla:true},uiPhaseBounds:report.samples.map(s=>({id:s.id,phaseSamples:s.inputs.flatMap(x=>x.phaseSnapshot?.rows||[]).length,note:'Bounded timing ring snapshots overlap; do not sum them as total CPU or infer exclusive phase accounting.'})),steadyWindows:statistics(report.samples.filter(s=>s.mode==='candidate').map(s=>s.steadyState?.achievedSpeed))};
writeFileSync(`${out}/result.json`,JSON.stringify(report,null,2)+'\n');
