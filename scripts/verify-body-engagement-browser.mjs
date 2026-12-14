#!/usr/bin/env node
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createCampaignBuildIdentity} from './verify-campaign-browser.mjs';
const evidence=JSON.parse(await readFile('docs/qa/body-engagement-browser.json'));
const build=await createCampaignBuildIdentity({runId:evidence.build?.runId,gitCommit:evidence.build?.gitCommit});
assert.equal(evidence.kind,'focused-body-engagement-release');assert.equal(evidence.passed,true);assert.deepEqual(evidence.build,build);
const report=evidence.report;assert.equal(report.passed,true);assert.equal(report.failure,undefined);assert.deepEqual(report.errors,[]);assert.equal(report.sourceSha256,build.sourceSha256);assert.equal(report.gitCommit,build.gitCommit);assert.equal(report.release,build.release);assert.equal(report.campaignAcceptance,false);assert.deepEqual(report.provenance.assistance,[]);
assert.equal(report.recipeSha256,createHash('sha256').update(await readFile('scripts/body-engagement-browser-smoke.mjs')).digest('hex'));
const expectedInputs=['tests/fixtures/early-organism/earned-v1/first-feeder.json','tests/fixtures/early-organism/earned-v1/connected-mixed-body.json','tests/fixtures/early-organism/earned-hunt-v2-targeted/aftermath.json','tests/fixtures/release-ui-v1/snapshots.json.gz.b64','tests/fixtures/sustained-pacing-v041/earned-fouled-gut.json.gz.b64','tests/fixtures/sustained-pacing-v041/provenance.json'];assert.deepEqual(report.inputs.map(x=>x.path),expectedInputs);
for(const input of report.inputs){assert.equal(input.sha256,createHash('sha256').update(await readFile(input.path)).digest('hex'),`Focused input changed: ${input.path}`);}
const names=['body-default-access','one-organ-context','feeding-one-tap','shape-one-tap','body-switch-context','fouling-tradeoff','paid-flush-feedback','earned-live-feedback'];
const expected=[390,1440].flatMap(width=>names.map(name=>`${width}:${name}`)).sort();assert.deepEqual(report.checks.map(c=>`${c.width}:${c.name}`).sort(),expected);
assert.equal(evidence.review.screenshotsReviewed,true);assert.equal(evidence.review.runId,build.runId);assert.deepEqual(evidence.review.screenshots.slice().sort(),[390,1440].flatMap(width=>names.map(n=>`${n}-${width}.png`)).sort());
console.log(`Verified 16 focused body-interface checks from ${build.runUrl}; exact runtime and build match. No old-save sweep or browser rerun.`);
