import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync}from'node:child_process';
import {readFile}from'node:fs/promises';
const launcher='scripts/hidden-bodies-browser-v054.mjs';
test('historical final-copy route validates only two mobile regions without launching browser',()=>{
 const result=JSON.parse(execFileSync(process.execPath,[launcher,'--final-copy-only','--preflight-only'],{encoding:'utf8',timeout:30000}));
 assert.equal(result.passed,true);assert.equal(result.browserExecuted,false);assert.equal(result.plannedChecks,2);assert.deepEqual(result.viewport,{width:390,height:844});assert.equal(result.originalArtifactsVerified,136);
});
test('v074 historical route rejects unrelated modes and extra arguments before browser work',()=>{
 for(const args of [['--phase-visual-only','--preflight-only'],['--final-copy-only','--resume-captured','--preflight-only']]){const result=spawnSync(process.execPath,[launcher,...args],{encoding:'utf8',timeout:30000});assert.notEqual(result.status,0);assert.match(result.stderr,/v0.74/);}
});
test('supplement contains no gameplay invocation or accepted acceptance runner',async()=>{
 const source=await readFile('scripts/prose-visual-supplement-v074.mjs','utf8');assert.doesNotMatch(source,/\bact\s*\(|\brunProseBrowserV074\s*\(|\.tick\s*\(/);assert.match(source,/choiceExecutions:0/);assert.match(source,/assert.equal\(c.elapsedAfter,c.elapsedBefore\)/);
});
