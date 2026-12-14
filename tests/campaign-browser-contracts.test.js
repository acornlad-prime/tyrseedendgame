import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getView,restoreGame} from '../src/engine.js';
import {planningPanel,actionPlanSummary} from '../src/planning-ui.js';
import {campaignStoriesPanel,CAMPAIGN_SECTIONS,availableCampaignSections} from '../src/campaign-stories-ui.js';
import {prepareCampaignBrowserFixtures,prepareCampaignPlanningFixtures,verifyCampaignBrowserContracts,verifyPublishedCampaignMigration,CAMPAIGN_BROWSER_SCENARIOS} from '../scripts/helpers/campaign-browser-fixtures.mjs';

// Five finite native snapshots, without long simulations or a browser process.
const fixtures=prepareCampaignBrowserFixtures();
test('five prepared v0.21 interface fixtures pass actual command and exact native-save contracts',()=>{
 const result=verifyCampaignBrowserContracts(fixtures);assert.equal(result.passed,true);assert.equal(result.browserChecksRun,false);assert.equal(result.campaignAcceptance,false);assert.deepEqual(result.scenarios,CAMPAIGN_BROWSER_SCENARIOS);
});
test('Lives and places renders one relevant panel and only available accessible mode controls',()=>{
 const selectors={legacy:'class="panel campaign-legacy"',rivals:'id="campaign-rivals-panel"',frontiers:'data-key="campaign-frontiers"',residents:'id="life-residents"',crises:'class="panel campaign-crises"'};
 for(const [section,s]of Object.entries(fixtures)){
  const before=structuredClone(s),html=campaignStoriesPanel(s,getView(s,{includePlanning:false}),{},section);
  const available=availableCampaignSections(s,getView(s,{includePlanning:false})),hasModes=available.length>1;
  assert.equal((html.match(/aria-pressed="true"/g)||[]).length,hasModes?1:0);assert.equal((html.match(/aria-controls="campaign-section-content"/g)||[]).length,hasModes?available.length:0);
  for(const [id]of CAMPAIGN_SECTIONS){assert.equal(html.includes(`data-id="${id}" aria-pressed="${section===id}"`),hasModes&&available.some(([key])=>key===id));assert.equal(html.includes(selectors[id]),id===section,`${section} renders only its own module`);}
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);assert.deepEqual(s,before);assert.deepEqual(restoreGame(structuredClone(s)),s);
 }
});
test('late planner snapshots reveal their actual chapter while keeping missing requirements blocked',()=>{
 const plans=prepareCampaignPlanningFixtures();assert.equal(plans.build.campaign.act,4);assert.equal(plans.build.organs.ark,0);assert.equal(plans.navigation.organs.ark,1);
 assert.equal(plans.build.projects.length,0);assert.equal(plans.navigation.projects.length,0);assert.equal(plans.build.elapsed,plans.navigation.elapsed);
 const buildView=getView(plans.build),html=planningPanel(plans.build,buildView,'build:ark');
 assert.match(html,/<details class="dependency-chain"><summary>Steps to this goal/);assert.match(html,/data-key="dependency-build:carrier_gate"/);
 assert.match(html,/<p class="quote-cost">Costs <strong>480 kg<\/strong> from /);
 const quote=actionPlanSummary(getView(plans.navigation),'research:stellar_navigation');assert.match(quote,/Quoted research method/);assert.match(quote,/<p class="quote-cost">Costs <strong>840 kg<\/strong> from /);
});
test('published v0.20 completed life migrates without free family events, service, local construction or crises',()=>{
 const raw=JSON.parse(readFileSync(new URL('./fixtures/published-v20-completed-life.json',import.meta.url),'utf8')),result=verifyPublishedCampaignMigration(raw);
 assert.equal(result.fromSchema,19);assert.equal(result.toSchema,21);assert.equal(result.browserChecksRun,false);
});
test('the focused browser gate keeps native import boundaries and opens ending details explicitly',()=>{
 const source=readFileSync(new URL('../scripts/browser-smoke.mjs',import.meta.url),'utf8');
 assert.match(source,/verifyCampaignBrowserContracts/);assert.match(source,/campaignExpansionControls/);assert.match(source,/verifyCampaignOutcome/);
 assert.match(source,/published-v20-completed-life\.json/);assert.match(source,/openDetails\(ledger\)/);assert.equal((source.match(/openDetails\(planner\.locator\('\.dependency-chain'\)\)/g)||[]).length,2);
 assert.doesNotMatch(source,/page\.evaluate\([\s\S]{0,100}(?:restoreGame|createGame|window\.state|localStorage\.setItem)/);
});
