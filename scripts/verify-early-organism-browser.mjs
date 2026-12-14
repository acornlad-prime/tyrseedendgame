/** Publication reuses completed, hash-locked browser evidence, never a fresh broad campaign. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const evidence=JSON.parse(await readFile('docs/qa/early-organism-browser.json','utf8'));
const build=JSON.parse(await readFile('dist/build-manifest.json','utf8'));
const recipe=createHash('sha256').update(await readFile('scripts/early-organism-browser-smoke.mjs')).digest('hex');
assert.equal(evidence.passed,true,'Browser evidence did not pass');
assert.equal(evidence.sourceSha256,build.sourceSha256,'Runtime changed after browser acceptance');
assert.equal(evidence.recipeSha256,recipe,'Browser recipe changed after acceptance');
assert.equal(evidence.errors.length,0);
assert.ok(evidence.checks.length>=12,'Incomplete desktop/mobile acceptance');
for(const width of [1440,390])assert.ok(evidence.checks.filter(c=>c.width===width).length>=6,'Viewport coverage missing');
assert.ok(evidence.review?.screenshotsReviewed&&Number.isSafeInteger(evidence.review.runId)&&evidence.review.runId>0,'Actual CI and screenshot review required');
assert.match(evidence.review.runUrl,/^https:\/\/github\.com\/acornlad-prime\/tyrseedendgame\/actions\/runs\/\d+$/);
console.log(`Reused completed browser acceptance from ${evidence.review.runUrl}; runtime and recipe hashes match.`);
