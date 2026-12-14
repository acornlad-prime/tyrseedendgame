#!/usr/bin/env node
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createCampaignBuildIdentity} from './verify-campaign-browser.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const e=JSON.parse(await readFile('docs/qa/spreading-hive-browser.json'));
const build=await createCampaignBuildIdentity({runId:e.build.runId,gitCommit:e.build.gitCommit});
assert.equal(e.kind,'spreading-hive-release');assert.equal(e.passed,true);assert.deepEqual(e.build,build);
const r=e.report;assert.equal(r.kind,'spreading-hive-desktop-acceptance');assert.equal(r.passed,true);assert.deepEqual(r.errors,[]);assert.equal(r.failure,undefined);assert.equal(r.sourceSha256,build.sourceSha256);assert.equal(r.release,build.release);assert.equal(r.gitCommit,build.gitCommit);assert.deepEqual(r.provenance.assistance,[]);
assert.equal(r.recipeSha256,hash(await readFile('scripts/spreading-hive-browser-smoke.mjs')));
assert.deepEqual(r.inputs.map(x=>x.path),['tests/fixtures/connected-pacing-v043/desktop-earned-v1.json.gz.b64']);
for(const i of r.inputs)assert.equal(i.sha256,hash(await readFile(i.path)));
assert.equal(r.speedSample.requestedSpeed,10);assert(Number.isFinite(r.speedSample.wallSeconds)&&r.speedSample.wallSeconds>=10);assert(Number.isFinite(r.speedSample.nativeSeconds)&&r.speedSample.nativeSeconds>0);
const names=['earned-standing-care','parallel-crossing-preparation','exact-field-allocations','observed-coordinated-landing','earned-final-commitment'];
assert.deepEqual(r.checks.map(x=>`${x.width}:${x.name}`).sort(),names.map(x=>`1440:${x}`).sort());assert.equal(e.review.screenshotsReviewed,true);assert.equal(e.review.runId,build.runId);assert.deepEqual(e.review.screenshots.slice().sort(),names.map(n=>`${n}-1440.png`).sort());
console.log(`Verified focused desktop controls against exact release ${build.release} from ${build.runUrl}. No browser rerun or historic save sweep.`);
