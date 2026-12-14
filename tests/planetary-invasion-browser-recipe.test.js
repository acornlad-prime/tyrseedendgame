import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PLANETARY_BROWSER_SNAPSHOTS, PLANETARY_BROWSER_CHECKS, PLANETARY_BROWSER_REQUIREMENTS, PLANETARY_BROWSER_PINNED_SOURCES, PLANETARY_BROWSER_RESUME, PLANETARY_BROWSER_NEW_CHECKS, PLANETARY_BROWSER_NEW_ORDERS, loadPlanetaryBrowserResume} from '../scripts/verify-planetary-invasion-browser.mjs';
const recipe=readFileSync(new URL('../scripts/planetary-invasion-browser-smoke.mjs',import.meta.url),'utf8');
const verifier=readFileSync(new URL('../scripts/verify-planetary-invasion-browser.mjs',import.meta.url),'utf8');

test('bounded planetary resume preserves three prior captures and runs only two new captures plus failed or unreached orders',async()=>{
 assert.equal(PLANETARY_BROWSER_CHECKS.length,5);
 assert.equal((recipe.match(/await capture\(/g)||[]).length,2);
 assert.deepEqual(PLANETARY_BROWSER_NEW_CHECKS,PLANETARY_BROWSER_CHECKS.slice(3));
 assert.deepEqual(PLANETARY_BROWSER_NEW_ORDERS,['pursuit','defense']);
 assert.equal((recipe.match(/await page.waitForTimeout\(10000\)/g)||[]).length,1);
 for(const name of ['pursuit','defense'])assert(recipe.includes(`await commitAndReload('${name}'`));
 for(const name of ['growth','supply'])assert(!recipe.includes(`await commitAndReload('${name}'`));
 for(const name of ['development','neural','supply'])assert(!recipe.includes(`await load('${name}')`));
 assert(!recipe.includes('await select(geography.id)'));
 assert.match(recipe,/This resume must not recapture a completed screenshot/);
 assert.match(recipe,/This resume must not repeat a completed browser commitment/);
 const {evidence,provenance}=await loadPlanetaryBrowserResume();
 assert.equal(evidence.priorReport.passed,false);assert(evidence.priorReport.failure);
 assert.equal(provenance.priorRunId,40083997856);
 assert.deepEqual(provenance.verifiedRuntimeDelta.map(d=>d.path),['src/planetary-war.js']);
 assert.deepEqual(provenance.preservedOrders,['growth','supply']);
 assert.deepEqual(provenance.preservedChecks,PLANETARY_BROWSER_CHECKS.slice(0,3));
 assert.match(recipe,/commandRestorePreflight/);
 assert.match(recipe,/Object.entries\(\{growth, supply, pursuit, defense\}\)/);
 assert(!recipe.includes("commitAndReload('nuclear"));
 assert.match(recipe,/Browser launches are CI-only/);
 assert.match(recipe,/--requirements-only/);assert.match(recipe,/preflightRun: false/);
 assert.match(recipe,/interruptedByNativePause: observed.paused/);
});

test('neural and warning sources are pinned earned states, never placeholders for the pending genuine finale',()=>{
 assert.deepEqual(PLANETARY_BROWSER_SNAPSHOTS,['contested','development','supply','warning','neural','finale']);
 assert.deepEqual(Object.keys(PLANETARY_BROWSER_REQUIREMENTS),PLANETARY_BROWSER_SNAPSHOTS);
 assert.equal(PLANETARY_BROWSER_PINNED_SOURCES.warning.path,'artifacts/planetary-invasion-v044/earned-first-warning.json');
 assert.equal(PLANETARY_BROWSER_PINNED_SOURCES.neural.path,'artifacts/planetary-invasion-v044/earned-nuclear-attention-01/final.json');
 for(const source of Object.values(PLANETARY_BROWSER_PINNED_SOURCES))assert.match(source.rawSha256,/^[a-f0-9]{64}$/);
 assert.match(PLANETARY_BROWSER_REQUIREMENTS.finale,/PRE-LAUNCH/);assert.match(PLANETARY_BROWSER_REQUIREMENTS.finale,/Never clear an ending/);
 assert.match(recipe,/assert.equal\(stateHash\(bundle.snapshots\[id\]\), pinned.rawSha256/);
 assert.match(recipe,/assert.equal\(s.ending, null/);
});

test('warning flow proves outside-Operations visibility then exact read-only response; meld evidence verifies native shared attention',()=>{
 assert.match(recipe,/outsideOperationsTab: 'body'/);assert.match(recipe,/main.workspace > \.invasion-nuclear-warnings/);
 assert.match(recipe,/data-invasion-open=/);assert.match(recipe,/inputValue\(\), warning.targetTheaterId/);
 assert.match(recipe,/Warning navigation\/review must not mutate/);
 const prior=JSON.parse(readFileSync(new URL('../'+PLANETARY_BROWSER_RESUME,import.meta.url),'utf8')).priorReport;
 assert.equal(prior.neural.matureMeldVisible,true);assert.equal(prior.neural.sharedAttentionVisible,true);
 assert(prior.neural.matureKg>0&&prior.neural.effectiveMatureKg>0&&prior.neural.connected&&prior.neural.addedAttention>0);
 assert.match(recipe,/neural: structuredClone\(priorReport.neural\)/);
 assert.match(verifier,/Review must distinguish three earlier images from the two new captures/);
 for(const field of ['matureMeldVisible','sharedAttentionVisible','openedThreatenedTheater','responseReviewed','navigationAndReviewReadOnly'])assert(verifier.includes(field));
 assert.match(verifier,/assert.equal\(r.speedSample.observationSeconds, 10\)/);
});
