import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {engagementPreflight} from '../scripts/helpers/engagement-browser-fixture.mjs';
import {selectChecks} from '../scripts/select-tests.mjs';
test('small prepared fixture pays native charter and intervention and restores exactly',()=>{
 const r=engagementPreflight();assert.equal(r.elapsed,0);assert.equal(r.charterCost,80);assert.equal(r.interventionCost,120);
});
test('targeted browser mode is bounded and cannot deploy',()=>{
 const p=selectChecks(['src/app.js'],{mode:'engagement-browser'});assert(p.browser);assert.equal(p.deploy,false);assert.equal(p.tests.length,5);
 const runner=readFileSync('scripts/engagement-browser-smoke.mjs','utf8');
 assert(!runner.includes('prepareHungerBrowserFixtures'));assert(runner.includes('if(!process.env.CI)throw Error'));
 assert(runner.includes("name:'Import memory'"));assert(runner.includes("name:'Save now'"));
 const selector=readFileSync('scripts/select-tests.mjs','utf8');assert(selector.includes("mode !== 'engagement-browser' && (plan.deploy"));
});
