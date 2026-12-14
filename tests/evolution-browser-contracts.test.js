import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createGame,getView,restoreGame} from '../src/engine.js';
import {campaignStoriesPanel,availableCampaignSections} from '../src/campaign-stories-ui.js';
import {unfoldingState} from '../src/progressive-ui.js';
import {selectChecks} from '../scripts/select-tests.mjs';
import {prepareEvolutionBrowserFixtures,verifyEvolutionBrowserContracts,verifyPublishedEvolutionMigration,renderEvolutionScenario,EVOLUTION_BROWSER_SCENARIOS} from '../scripts/helpers/evolution-browser-fixtures.mjs';

// Eight finite prepared inputs, ordinary commands and native restoration only.
// No browser process or long full-campaign permutations run in these contracts.
const fixtures=prepareEvolutionBrowserFixtures();
test('all eight prepared connected-world directions have real actions and exact native-state consequences',()=>{
 assert.deepEqual(Object.keys(fixtures).sort(),['aftermath','body','conflicts','descendants','expeditions','mother','regions','residents']);
 const result=verifyEvolutionBrowserContracts(fixtures);
 assert.equal(result.passed,true);assert.equal(result.saveVersion,23);assert.equal(result.release,'0.22.0');
 assert.equal(result.browserChecksRun,false);assert.equal(result.campaignAcceptance,false);
 for(const {state} of Object.values(fixtures)){assert.equal(state.microbialOrigin.legacy,true);assert.equal(state.microbialOrigin.stage,'emerged');assert.deepEqual(state.microbialOrigin.jobs,[]);assert.deepEqual(state.microbialOrigin.history,[]);}assert.deepEqual(result.scenarios,EVOLUTION_BROWSER_SCENARIOS);
});
test('fresh seeds reveal no connected-world future panels or extra Life destination',()=>{
 const s=createGame(),before=structuredClone(s),view=getView(s,{includePlanning:false});
 for(const id of Object.keys(fixtures))assert.equal(renderEvolutionScenario(id,s),'',`${id} stays hidden before an actual situation exists`);
 assert.equal(unfoldingState(s,view).life,false);assert.equal(campaignStoriesPanel(s,view),'');assert.deepEqual(s,before);
});
test('new situations reuse their selected existing category without duplicate or unrelated panels',()=>{
 const expected={regions:['frontiers','data-key="evolution-regions"'],residents:['residents','id="life-society-residents"'],descendants:['legacy','id="life-society-descendants"'],conflicts:['crises','id="life-conflicts"']};
 for(const [id,[section,marker]]of Object.entries(expected)){
  const s=fixtures[id].state,before=structuredClone(s),view=getView(s,{includePlanning:false}),html=campaignStoriesPanel(s,view,{},section);
  assert(availableCampaignSections(s,view).some(([key])=>key===section));assert.equal(html.split(marker).length-1,1,`${id} occurs once in its existing destination`);
  assert.equal((html.match(/id="campaign-section-content"/g)||[]).length,1);
  for(const [other,[,unrelated]]of Object.entries(expected))if(other!==id)assert(!html.includes(unrelated),`${id} does not duplicate ${other}`);
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);assert.deepEqual(s,before);
 }
});
test('authentic published v0.21 file is unchanged and migration preserves dynamic state and ending with current authored geography',()=>{
 const bytes=readFileSync(new URL('./fixtures/published-v21-completed-life.json',import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'27abceb4f9281e5bb4e9a3593e37907574b1fb012acc2802deb11d44893fabb7');
 const raw=JSON.parse(bytes),before=structuredClone(raw),result=verifyPublishedEvolutionMigration(raw);assert.equal(result.fromSchema,20);assert.equal(result.toSchema,23);assert.equal(result.browserChecksRun,false);assert.deepEqual(raw,before);
 const changedBalance=restoreGame(structuredClone(raw));changedBalance.sites[0].biomass+=1;
 assert.throws(()=>verifyPublishedEvolutionMigration(raw,changedBalance),/preserves every dynamic site field/);
 const changedEnding=restoreGame(structuredClone(raw));changedEnding.ending.body+=' Invented ending.';
 assert.throws(()=>verifyPublishedEvolutionMigration(raw,changedEnding),/preserves ending/);
});
test('supported GitHub browser runner owns desktop/mobile visible import, keyboard, cost, accessibility and reload checks',()=>{
 const source=readFileSync(new URL('../scripts/browser-smoke.mjs',import.meta.url),'utf8'),workflow=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 for(const token of ['prepareEvolutionBrowserFixtures','verifyEvolutionBrowserContracts','verifyEvolutionOutcome','connectedWorldControls(page,width)','publishedV21Migration(endingPage,width)','noDuplicateIds','evolutionChecks:EVOLUTION_BROWSER_SCENARIOS'])assert(source.includes(token),token);
 assert.match(source,/for\(const width of \[1440,390\]\)/);assert.match(source,/control\.focus\(\);await page\.keyboard\.press\('Enter'\)/);
 assert.match(source,/audit\(page,`evolution-\$\{id\}`,width\)/);assert.match(source,/reloaded,result,`\$\{id\}: the exact paid state and history survive browser reload/);
 assert.match(source,/published-v21-completed-life\.json/);assert.match(source,/Connected-world controls stay hidden/);
 assert.doesNotMatch(source,/page\.evaluate\([\s\S]{0,100}(?:restoreGame|createGame|window\.state|localStorage\.setItem)/);
 assert.match(workflow,/run: npm run test:browser/);assert.match(workflow,/browser-results/);
 const plan=selectChecks(['scripts/helpers/evolution-browser-fixtures.mjs','scripts/browser-smoke.mjs']);assert.equal(plan.browser,true);assert(plan.tests.includes('tests/evolution-browser-contracts.test.js'));
});
