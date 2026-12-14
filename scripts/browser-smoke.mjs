import { evolutionBodyVisualGallery } from './helpers/evolution-body-visual-fixture.mjs';
// Release UI gate. Uses visible controls, prepared scenarios and real legacy imports.
// This is interface coverage, not evidence of an earned complete campaign.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
import {prepareBrowserFixtures,verifyBrowserFixtureContracts,verifyPublishedLifeMigration,LIFE_BROWSER_SCENARIOS} from './helpers/browser-fixtures.mjs';
import {prepareExperienceBrowserFixtures,verifyExperienceBrowserContracts,verifyPublishedExperienceMigration,renderExperienceBodyPreview,EXPERIENCE_PLAN_INPUT,EXPERIENCE_STORY_CHOICE,EXPERIENCE_BROWSER_SCENARIOS} from './helpers/experience-browser-fixtures.mjs';
import {prepareCampaignBrowserFixtures,prepareCampaignPlanningFixtures,verifyCampaignBrowserContracts,verifyCampaignOutcome,verifyPublishedCampaignMigration,CAMPAIGN_BROWSER_SCENARIOS,CAMPAIGN_SYSTEMS} from './helpers/campaign-browser-fixtures.mjs';
import {prepareEvolutionBrowserFixtures,verifyEvolutionBrowserContracts,verifyEvolutionOutcome,verifyEvolutionCheckpoint,verifyPublishedEvolutionMigration,EVOLUTION_BROWSER_SCENARIOS} from './helpers/evolution-browser-fixtures.mjs';
import {CAMPAIGN_SECTIONS} from '../src/campaign-stories-ui.js';
import {progressiveView} from '../src/progressive-ui.js';
import {endingBody} from '../src/epilogue.js';
import {vesselById} from '../src/fleet-state.js';
import {getView,restoreGame} from '../src/engine.js';
const output='browser-results';
await mkdir(output,{recursive:true});
// Preparation is separate from browser interaction. No state injection or
// engine calls run inside the page: scenarios enter through visible save import.
const fixtures=prepareBrowserFixtures();
const {mature,hostileShore,movement,stopped,interrupted,fleet,ending,life}=fixtures;
const files={mature:'prepared-ui',inheritance:'prepared-inheritance-ui',hostileShore:'prepared-hostile-shore-ui',movement:'prepared-movement-ui',stopped:'prepared-stopped-work-ui',interrupted:'prepared-interrupted-wait-ui',fleet:'prepared-fleet-ui',ending:'prepared-ending-ui',life:'prepared-v019-life-ui'};
for(const [key,name] of Object.entries(files))await writeFile(`${output}/${name}.json`,JSON.stringify(fixtures[key].state||fixtures[key]));
const evolution=prepareEvolutionBrowserFixtures();
for(const [key,scenario]of Object.entries(evolution)){files[`evolution-${key}`]=`prepared-v022-${key}`;await writeFile(`${output}/${files[`evolution-${key}`]}.json`,JSON.stringify(scenario.state));}
const evolutionPreflight=verifyEvolutionBrowserContracts(evolution);
const legacyV21=JSON.parse(await readFile('tests/fixtures/published-v21-completed-life.json','utf8'));
const evolutionMigration=verifyPublishedEvolutionMigration(legacyV21);
files.evolutionPublished='published-v021-completed-life';await writeFile(`${output}/${files.evolutionPublished}.json`,JSON.stringify(legacyV21));
await writeFile(`${output}/evolution-fixture-preflight.json`,JSON.stringify({...evolutionPreflight,migration:evolutionMigration},null,2));
const campaigns=prepareCampaignBrowserFixtures(),campaignPlanning=prepareCampaignPlanningFixtures();
for(const [key,state]of Object.entries(campaignPlanning)){files[`planning-${key}`]=`prepared-v021-planning-${key}`;await writeFile(`${output}/${files[`planning-${key}`]}.json`,JSON.stringify(state));}
for(const [key,state]of Object.entries(campaigns)){files[`campaign-${key}`]=`prepared-v021-${key}`;await writeFile(`${output}/${files[`campaign-${key}`]}.json`,JSON.stringify(state));}
const campaignPreflight=verifyCampaignBrowserContracts(campaigns);
const legacyV20=JSON.parse(await readFile('tests/fixtures/published-v20-completed-life.json','utf8'));
const campaignMigration=verifyPublishedCampaignMigration(legacyV20);
files.campaignPublished='published-v020-completed-life';await writeFile(`${output}/${files.campaignPublished}.json`,JSON.stringify(legacyV20));
await writeFile(`${output}/campaign-fixture-preflight.json`,JSON.stringify({...campaignPreflight,migration:campaignMigration},null,2));
const experience=prepareExperienceBrowserFixtures(ending);
for(const [key,state]of Object.entries({experiencePlan:experience.plan,experienceWorld:experience.world,experienceReciprocal:experience.reciprocal,...Object.fromEntries(experience.bodies.map(b=>[`body-${b.id}`,b.state]))})){files[key]=`prepared-v020-${key}`;await writeFile(`${output}/${files[key]}.json`,JSON.stringify(state));}
const experiencePreflight=verifyExperienceBrowserContracts(experience);
const legacyV19=JSON.parse(await readFile('tests/fixtures/published-v19-paid-growth.json','utf8'));
verifyPublishedExperienceMigration(legacyV19);
await writeFile(`${output}/experience-fixture-preflight.json`,JSON.stringify(experiencePreflight,null,2));
const legacyV18=JSON.parse(await readFile('tests/fixtures/published-v18-paid-growth.json','utf8'));
const preflight=verifyBrowserFixtureContracts(fixtures);
verifyPublishedLifeMigration(legacyV18);
await writeFile(`${output}/fixture-preflight.json`,JSON.stringify({...preflight,terminalFixture:'Prepared legacy terminal outcome; no earned finale or configuration claim.'},null,2));
if(process.argv.includes('--fixtures-only')){console.log('Prepared UI fixture/action contracts passed; browser checks were not run.');process.exit(0);}
// CI builds first. Write the visual-only gallery into that exact served build,
// using its content-addressed relative styles, before starting the server.
const builtIndex=await readFile('dist/index.html','utf8'),assetPath=builtIndex.match(/href="(\.\/assets\/[a-f0-9]+\/)styles\.css"/)?.[1];
assert(assetPath,'Build the game before running the browser gate');
await writeFile('dist/experience-body-preview.html',renderExperienceBodyPreview(experience.bodies,assetPath));
await writeFile('dist/evolution-body-preview.html',evolutionBodyVisualGallery({assetPath}));
const {chromium}=await import('playwright');
const server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:'4187'},stdio:['ignore','pipe','inherit']});
const base='http://127.0.0.1:4187';
let browser;
const failures=[], accessibility=[],completedChecks=[];
let activePage=null,activeStage='startup';
function stage(page,label){activePage=page;activeStage=label;}
async function audit(page,label,width){
  if(!await page.evaluate(()=>!!window.axe))await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const result=await page.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});return {violations:r.violations,incomplete:r.incomplete.map(x=>({id:x.id,impact:x.impact,nodes:x.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))};});
  accessibility.push({label,width,...result});await writeFile(`${output}/accessibility.json`,JSON.stringify(accessibility,null,2));
}

async function openDetails(disclosure){
  assert.equal(await disclosure.count(),1,'A disclosure selector must be unambiguous');
  if(await disclosure.getAttribute('open')===null)await disclosure.locator(':scope > summary').click();
  assert.notEqual(await disclosure.getAttribute('open'),null);
}
async function closeDetails(disclosure){if(await disclosure.getAttribute('open')!==null)await disclosure.locator(':scope > summary').click();}
async function importFixture(page,key){
  if(!await page.getByRole('dialog',{name:'Settings',exact:true}).count()){
    const restart=page.getByRole('button',{name:/^Begin another life/});
    if(await restart.count())await restart.click();else await page.getByRole('button',{name:'Settings and saves'}).click();
  }
  await page.locator('#import-file').setInputFiles(`${output}/${files[key]}.json`);
  const terminal=key==='ending'?ending:key==='campaignPublished'?legacyV20:key==='evolutionPublished'?legacyV21:evolution[key.replace(/^evolution-/, '')]?.state;
  if(terminal?.ending)await page.getByRole('dialog',{name:terminal.ending.title,exact:true}).waitFor();
  else await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
  assert.equal(await page.getByRole('dialog',{name:'Memory recovery',exact:true}).count(),0);
}
async function exportMemory(page,label,{ending=false}={}){
  if(!ending&&!await page.getByRole('dialog',{name:'Settings',exact:true}).count())await page.getByRole('button',{name:'Settings and saves'}).click();
  const pending=page.waitForEvent('download');
  if(ending)await page.getByRole('button',{name:/^Preserve this life/}).click();
  else await page.getByRole('button',{name:'Export memory',exact:true}).click();
  const path=`${output}/${label}.json`;await (await pending).saveAs(path);
  const state=JSON.parse(await readFile(path,'utf8'));
  assert.equal(state.version,21);assert.deepEqual(restoreGame(structuredClone(state)),state);
  if(!ending)await page.getByRole('dialog',{name:'Settings',exact:true}).locator('[data-ui="close"]').click();
  return state;
}
async function noOverflow(page,label,width){assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`${label} overflows at ${width}px`);}
const near=(actual,expected,label)=>assert(Math.abs(actual-expected)<1e-6,`${label}: ${actual} versus ${expected}`);
async function readableOrigins(page,width){
  const cards=page.locator('.origin-card');assert.equal(await cards.count(),4);
  for(const card of await cards.all()){
    const size=await card.boundingBox();assert(size.width>=(width>=1000?360:260),`Birthplace card has readable width at ${width}px`);
    const textSize=await card.locator('.origin-summary').evaluate(el=>Number.parseFloat(getComputedStyle(el).fontSize));assert(textSize>=15.5,`Birthplace prose stays at least 16px at ${width}px`);
  }
  await cards.last().scrollIntoViewIfNeeded();
  const begin=await page.getByRole('button',{name:'Begin this life',exact:true}).boundingBox();
  assert(begin&&begin.y>=0&&begin.y+begin.height<=page.viewportSize().height,'Begin stays inside the viewport beside the scrollable choices');
  await cards.first().scrollIntoViewIfNeeded();await noOverflow(page,'Birthplace choices',width);
  if(width===1440){await page.setViewportSize({width:1920,height:1080});await page.screenshot({path:`${output}/origin-1920.png`,fullPage:true});await page.setViewportSize({width,height:900});}
}
async function freshSeedUnfolding(page,width){
  assert.equal(await page.locator('[data-action^="life-mother-presence-"], [data-action^="life-expedition-"]').count(),0,'A new seed has no later Mother or expedition commitments');
  for(const tab of ['relations','operations','horizons','life'])assert.equal(await page.locator(`nav [data-tab="${tab}"]`).count(),0,`${tab} is not an unreached seed choice`);
  assert.deepEqual(await page.locator('#planning-goal option').evaluateAll(nodes=>nodes.map(n=>n.value).sort()),['build:collector','build:feeder','build:senses']);
  for(const key of ['build:ark','research:stellar_navigation'])assert.equal(await page.locator(`#planning-goal option[value="${key}"]`).count(),0,`${key} stays unrevealed`);
  assert.equal(await page.locator('[data-action="descendant-create"],[data-action="fleet-build"],[data-action="mother-compact"],[data-action="life-resident-respond"],[data-action="life-legacy-open"]').count(),0);
  assert.equal(await page.locator('[data-action^="life-evolve-"],[data-action^="life-expedition-"],[data-action^="life-society-"],[data-action^="life-mother-presence-"],[data-action^="life-conflict-"],[data-action^="life-aftermath-"]').count(),0,'Connected-world controls stay hidden before their situations exist');
  await noOverflow(page,'Fresh seed unfolding',width);completedChecks.push(`readable origins and unrevealed late-game choices/${width}`);
}

async function plannerNavigation(page,width){
  stage(page,`planner-${width}`);await importFixture(page,'planning-build');
  const planner=page.locator('#goal-planner');await openDetails(planner.locator(':scope > details'));
  await page.locator('#planning-goal').selectOption('build:ark');await openDetails(planner.locator('.dependency-chain'));
  const expected=['research:closed_ecologies','research:heavy_frames','research:modular_bodies','research:living_transit','build:carrier_gate','research:void_adaptation','research:ark_design'];
  for(const key of expected){const step=planner.locator(`[data-key="dependency-${key}"]`);assert.equal(await step.count(),1,`Full ark prerequisite ${key}`);assert(await step.locator(':scope > details > summary').isVisible());}
  const carrier=planner.locator('[data-key="dependency-build:carrier_gate"] > details');await openDetails(carrier);
  const carrierPlan=getView(campaignPlanning.build).planning.plans.find(p=>p.key==='build:carrier_gate');
  assert((await carrier.locator('.quote-cost').innerText()).includes(`${carrierPlan.cost} biomass from ${carrierPlan.sourceName}`));assert.match(await carrier.innerText(),/attention/);
  await page.screenshot({path:`${output}/full-ark-plan-${width}.png`,fullPage:true});
  await carrier.getByRole('button',{name:'Inspect this step →',exact:true}).click();
  assert.equal(await page.locator('nav [data-tab="body"]').getAttribute('aria-current'),'page');
  assert.equal(await page.locator('#planning-goal').inputValue(),'build:carrier_gate');
  assert(await page.locator('[data-key="organ-carrier_gate"] [data-action="build"]').isVisible());
  assert(await page.locator('[data-key="organ-carrier_gate"] [data-action="build"]').isDisabled(),'Inspecting a revealed dependency must not grant its missing discovery');
  await importFixture(page,'planning-navigation');await openDetails(planner.locator(':scope > details'));
  await page.locator('#planning-goal').selectOption('research:stellar_navigation');await openDetails(planner.locator('.dependency-chain'));
  for(const key of ['build:relay','build:deepcortex'])assert.equal(await planner.locator(`[data-key="dependency-${key}"]`).count(),1);
  await planner.getByRole('button',{name:'Go to this action →',exact:true}).click();
  assert.equal(await page.locator('nav [data-tab="discoveries"]').getAttribute('aria-current'),'page');
  const quote=page.locator('[data-key="quote-research:stellar_navigation"]');await openDetails(quote);
  const navigationPlan=getView(campaignPlanning.navigation).planning.plans.find(p=>p.key==='research:stellar_navigation');
  assert.match(await quote.innerText(),/Quoted research method/);assert((await quote.locator('.quote-cost').innerText()).includes(`${navigationPlan.cost} biomass from ${navigationPlan.sourceName}`));
  await noOverflow(page,'Full goal navigation',width);await audit(page,'full-goal-navigation',width);
  await page.screenshot({path:`${output}/dependency-action-${width}.png`,fullPage:true});
  await closeDetails(planner.locator(':scope > details'));
  completedChecks.push(`full goal navigation/${width}`);
}
async function selectedWaitAndMovement(page,width){
  stage(page,`selected-wait-${width}`);
  await importFixture(page,'movement');await page.locator('nav [data-tab="map"]').click();
  await page.locator('#territory-site').selectOption('marsh');
  const panel=page.locator('#contextual-movement');
  const provision=panel.locator(`[data-action="group-supply"][data-group="${movement.scoutId}"]`);
  assert(await provision.isEnabled());await provision.click();
  const supplied=await exportMemory(page,`context-provision-${width}`);
  near(supplied.sites.find(s=>s.id==='hollow').biomass,movement.state.sites.find(s=>s.id==='hollow').biomass-30,'Provision debits local source');
  assert.equal(supplied.forces.groups.find(g=>g.id===movement.scoutId).biomass,38);
  await panel.locator('[data-action="explore"][data-site="marsh"]').click();
  const committed=await exportMemory(page,`selected-wait-before-${width}`);
  const explore=committed.projects.find(p=>p.kind==='explore'&&p.target==='marsh');assert(explore);assert.equal(committed.projects.length,2);
  await page.locator('#wait-project').selectOption(`project:${explore.id}`);
  await page.locator('[data-ui="wait-start"]').click();
  await page.locator(`[data-key="project-${explore.id}"]`).waitFor({state:'detached',timeout:20000});
  assert.equal(await page.locator('[data-ui="wait-stop"]').count(),0);
  assert.equal(await page.locator('.stopped-projects[role="status"]').count(),0);
  const finished=await exportMemory(page,`selected-wait-after-${width}`);
  assert(finished.sites.find(s=>s.id==='marsh').discovered);assert.equal(finished.sites.find(s=>s.id==='hollow').organs.feeder,1);
  assert.equal(finished.projects.length,0,'Waiting for exploration continues after the shorter feeder completes');
  assert.equal(finished.stats.spent,committed.stats.spent,'Waiting never pays the funded jobs twice');assert.equal(finished.paused,true);
  await panel.locator(`[data-group-route="${movement.scoutId}"]`).selectOption('marsh');
  const move=panel.locator(`[data-action="group-move"][data-group="${movement.scoutId}"]`);assert(await move.isEnabled());await move.click();
  const moved=await exportMemory(page,`context-move-${width}`),location=moved.forces.groups.find(g=>g.id===movement.scoutId).location;
  assert.equal(location.kind,'travel');assert.equal(location.from,'hollow');assert.equal(location.to,'marsh');
  assert.equal(moved.elapsed,finished.elapsed);await noOverflow(page,'Contextual movement and selected wait',width);
  await page.screenshot({path:`${output}/context-move-${width}.png`,fullPage:true});await audit(page,'contextual-movement',width);
  await importFixture(page,'stopped');assert.match(await page.locator('.stopped-projects').innerText(),/Paid work needs attention/);
  await page.locator('[data-ui="wait-start"]').click();
  const warning=page.locator('.stopped-projects[role="status"]');await warning.waitFor();assert.match(await warning.innerText(),/Waiting stopped/);
  const blocked=await exportMemory(page,`selected-wait-stopped-${width}`);assert.equal(blocked.elapsed,stopped.state.elapsed);assert.equal(blocked.projects[0].progress,0);
  await page.screenshot({path:`${output}/stopped-work-${width}.png`,fullPage:true});
  await importFixture(page,'interrupted');await page.locator('[data-ui="wait-start"]').click();
  await page.locator('[role="dialog"]').waitFor();assert.equal(await page.locator('[data-ui="wait-stop"]').count(),0);
  await page.screenshot({path:`${output}/selected-wait-decision-${width}.png`,fullPage:true});
  const decision=await page.getByRole('dialog').getAttribute('aria-label');
  assert.equal(decision,'They have found a body.');
  assert.equal(await page.locator(`[data-key="project-${interrupted.feederId}"]`).count(),1,'The important decision leaves paid work unfinished');
  // Keep this decision unanswered and verify that reload preserves it. A new
  // context isolates the later epilogue fixture without choosing a story result.
  await page.reload({waitUntil:'networkidle'});
  await page.getByRole('dialog',{name:decision,exact:true}).waitFor();
  completedChecks.push(`selected-project and contextual controls/${width}`);
}
async function fleetAndShore(page,width){
  stage(page,`fleet-${width}`);
  await importFixture(page,'fleet');await page.locator('nav [data-tab="horizons"]').click();
  const panel=page.locator('[data-key="fleet"]');
  assert.equal(await panel.locator('[data-action="fleet-select"]').count(),2);
  const first=panel.locator(`[data-key="${fleet.firstId}"]`),second=panel.locator(`[data-key="${fleet.secondId}"]`);
  assert.match(await first.innerText(),/1 packed organs · 0 formations · 1 passenger cohorts/);
  assert.match(await second.innerText(),/0 packed organs · 1 formations · 0 passenger cohorts/);
  assert(await page.locator(`[data-key="cargo-${fleet.cargoId}"]`).isVisible());
  await second.locator('[data-action="fleet-select"]').click();
  assert.equal(await second.locator('[data-action="fleet-select"]').innerText(),'Inspecting');
  assert.equal(await page.locator(`[data-key="cargo-${fleet.cargoId}"]`).count(),0,'A different hull must not display the first hull’s packed anatomy');
  assert.match(await page.locator('[data-key="ark-manifest"]').innerText(),/No organs are packed/);
  const inspected=await exportMemory(page,`fleet-second-manifest-${width}`);
  assert.equal(inspected.fleet.selectedVesselId,fleet.secondId);assert.deepEqual(inspected.late.ark,vesselById(inspected,fleet.secondId).body);
  assert.deepEqual(inspected.fleet.vessels,fleet.state.fleet.vessels,'Inspection never moves cargo or changes another vessel');
  await openDetails(panel.locator('details').filter({has:page.locator('summary',{hasText:'Transfers and repeat logistics for'})}));
  const routeQuote=panel.locator('.fleet-route-quote');
  assert(await routeQuote.isVisible());
  await panel.locator('[data-fleet-field="amount"]').fill('700');
  await page.waitForFunction(()=>document.querySelector('.fleet-route-quote')?.textContent.includes('Configure 700 bm'));
  assert.match(await routeQuote.innerText(),/Outward and return provisions/);
  await panel.locator('[data-fleet-field="vesselReserve"]').fill('900');
  await page.waitForFunction(()=>document.querySelector('.fleet-route-quote')?.textContent.includes('900 aboard'));
  await panel.locator('[data-fleet-field="amount"]').fill('0');
  assert(await panel.locator('[data-action="fleet-order"]').isDisabled(),'Invalid configured cargo blocks the order');
  await panel.locator('[data-fleet-field="amount"]').fill('700');
  const quoted=await exportMemory(page,`fleet-live-quote-${width}`);
  assert.deepEqual(quoted.fleet,inspected.fleet,'Editing a quote never commits funds or moves a vessel');
  assert.deepEqual(quoted.stats,inspected.stats);
  completedChecks.push(`live configured repeat-route quote/${width}`);
  await noOverflow(page,'Two vessel manifests',width);await page.screenshot({path:`${output}/fleet-second-manifest-${width}.png`,fullPage:true});
  await first.locator('[data-action="fleet-select"]').click();assert(await page.locator(`[data-key="cargo-${fleet.cargoId}"]`).isVisible());
  const original=vesselById(fleet.state,fleet.firstId),port=fleet.state.sites.find(s=>s.id===original.body.location);
  const unload=page.locator('[data-action="ark-unload"]:not([data-reserve])');assert(await unload.isEnabled());await unload.click();
  const unloaded=await exportMemory(page,`shore-unload-${width}`),v=vesselById(unloaded,fleet.firstId),shore=unloaded.sites.find(s=>s.id===port.id);
  near(v.body.biomass,original.body.biomass-200,'Selected hull pays actual shore unload');near(shore.biomass,port.biomass+200,'Actual local shore receives cargo');
  near(v.body.biomass+shore.biomass,original.body.biomass+port.biomass,'Ship plus shore conservation');
  assert.equal(unloaded.elapsed,fleet.state.elapsed);assert.deepEqual(unloaded.stats,fleet.state.stats);
  assert.deepEqual(vesselById(unloaded,fleet.secondId),vesselById(fleet.state,fleet.secondId),'Other vessel keeps its cargo and ledgers');
  assert.deepEqual(unloaded.mobility,fleet.state.mobility);assert.deepEqual(unloaded.forces,fleet.state.forces);assert.deepEqual(unloaded.settlements,fleet.state.settlements);
  for(const site of fleet.state.sites.filter(s=>s.id!==port.id))assert.deepEqual(unloaded.sites.find(s=>s.id===site.id),site);
  const delivery=unloaded.fleet.history.at(-1);assert.equal(delivery.kind,'unloaded');assert.equal(delivery.vesselId,fleet.firstId);assert.equal(delivery.targetId,'cinderbelt');assert.equal(delivery.amount,200);
  assert(delivery.detail.sourceLots.every(l=>l.siteId==='orbital'));near(delivery.detail.sourceLots.reduce((n,l)=>n+l.amount,0),200,'Original shore provenance');
  await page.locator('[data-action="ark-unload"][data-reserve="500"]').click();
  const reserve=await exportMemory(page,`shore-unload-reserve-${width}`);near(vesselById(reserve,fleet.firstId).body.biomass,500,'Reserve-aware unloading stops at the stated floor');
  assert(await page.locator('[data-action="ark-unload"][data-reserve="500"]').isDisabled());
  await noOverflow(page,'Actual shore unloading',width);await page.screenshot({path:`${output}/shore-unload-${width}.png`,fullPage:true});await audit(page,'fleet-and-shore-unloading',width);
  completedChecks.push(`two vessel manifests and shore conservation/${width}`);
}
async function campaignSection(page,id){
  const panel=await lifeSection(page,'life-campaigns');
  const control=panel.locator(`[data-ui="campaign-section"][data-id="${id}"]`);
  if(await control.count()){
    assert(await control.isVisible());await control.click();assert.equal(await control.getAttribute('aria-pressed'),'true');
    assert.equal(await panel.locator('[data-ui="campaign-section"][aria-pressed="true"]').count(),1);
  }else assert.equal(await panel.locator('[data-ui="campaign-section"]').count(),0,'A sole relevant category needs no mode strip');
  assert.equal(await panel.locator('#campaign-section-content').getAttribute('aria-label'),CAMPAIGN_SECTIONS.find(([key])=>key===id)[1]);
  assert.equal(await panel.locator('#campaign-section-content').count(),1,'One selected category contains its relevant original and connected-world panels');
  assert(await panel.locator('#campaign-section-content > section').count()>=1,'The selected category has relevant content');
  return panel.locator('#campaign-section-content');
}
function campaignAction(panel,action,payload){return panel.locator(`[data-action="${action}"][data-life-payload='${JSON.stringify(payload)}']`);}
async function campaignExpansionControls(page,width){
  // Five finite, prepared snapshots; no duplicate full-campaign simulation.
  for(const [section,original]of Object.entries(campaigns)){
    stage(page,`campaign-${section}-${width}`);await importFixture(page,`campaign-${section}`);const panel=await campaignSection(page,section);
    assert.equal(await page.getByRole('dialog').count(),0,'Situated correspondence stays nonmodal');
    if(section==='legacy'){
      await campaignAction(panel,'life-legacy-open',{daughterId:'daughter-ui'}).click();assert(await panel.locator('.legacy-letter').isVisible());
      await campaignAction(panel,'life-legacy-close',{}).click();assert.equal(await panel.locator('.legacy-letter').count(),0);
      await campaignAction(panel,'life-legacy-open',{daughterId:'daughter-ui'}).click();
      const terms=panel.locator('[data-key="legacy-terms-endow"]');assert.equal(await terms.getAttribute('open'),null);await openDetails(terms);assert.match(await terms.innerText(),/primary heart pays 60/);
      const give=panel.locator('[data-key="legacy-choice-endow"] [data-action="life-legacy-choice"]');assert(await give.isEnabled());await give.click();
      await openDetails(panel.locator('[data-key="legacy-history"]'));assert.match(await panel.innerText(),/60 biomass was paid/);
    }
    if(section==='rivals'){
      const card=panel.locator('[data-key="rival-life-daughter-ui"]'),give=card.getByRole('button',{name:'Offer 60 biomass to this independent reserve',exact:true});
      assert.match(await card.innerText(),/Independent daughter/i);assert(await give.isEnabled());await give.dblclick();assert(await give.isDisabled());
    }
    if(section==='frontiers'){
      const place=panel.locator('[data-key="frontier-place-first_rooms"]');await openDetails(place);
      const commit=campaignAction(place,'life-frontier-commit',{id:'first_rooms',choiceId:'quiet_core'});assert(await commit.isEnabled());await commit.click();
      assert.equal(await panel.locator('[data-key^="frontier-job-"]').count(),1);assert.match(await panel.locator('[data-key="frontier-work"]').innerText(),/24 local biomass paid/);
    }
    if(section==='residents'){
      const petition=panel.locator('[data-key="resident-issue-assembly-work"]'),p={organizationId:'assembly',issueId:'work'};
      await campaignAction(petition,'life-resident-hear',p).click();assert.equal(await petition.locator('[data-action="life-resident-hear"]').count(),0);
      const trial=campaignAction(petition,'life-resident-respond',{...p,choice:'trial'});assert(await trial.isEnabled());await trial.click();
      assert.match(await petition.innerText(),/watching/i);assert(await trial.isDisabled());
    }
    if(section==='crises'){
      await campaignAction(panel,'life-crisis-open',{id:'water-source'}).click();
      await campaignAction(panel,'life-crisis-branch',{id:'water-source',branch:'deepen'}).click();
      await campaignAction(panel,'life-crisis-reconsider',{id:'water-source'}).click();
      await campaignAction(panel,'life-crisis-branch',{id:'water-source',branch:'relocate'}).click();
      const commit=campaignAction(panel,'life-crisis-commit',{id:'water-source'});assert(await commit.isEnabled());await commit.click();
      assert.match(await panel.locator('[role="status"]').innerText(),/0 seconds of service recorded/);assert.equal(await commit.count(),0);
    }
    assert.equal(await page.getByRole('dialog').count(),0);
    const result=await exportMemory(page,`campaign-${section}-${width}`);verifyCampaignOutcome(section,original,result);
    await noOverflow(page,`Prepared ${section} campaign controls`,width);await audit(page,`campaign-${section}`,width);
    await panel.screenshot({path:`${output}/campaign-${section}-${width}.png`});
    await page.reload({waitUntil:'networkidle'});const restoredPanel=await campaignSection(page,section);
    const restored=await exportMemory(page,`campaign-${section}-reloaded-${width}`);
    for(const key of [...CAMPAIGN_SYSTEMS,'sites','stats','campaign','governance','lifePolitics','elapsed'])assert.deepEqual(restored[key],result[key],`${section} reload preserves ${key}`);
    verifyCampaignOutcome(section,original,restored);
    if(section==='rivals')assert(await restoredPanel.getByRole('button',{name:'Offer 60 biomass to this independent reserve',exact:true}).isDisabled());
    if(section==='frontiers')assert.equal(await restoredPanel.locator('[data-key^="frontier-job-"]').count(),1);
    if(section==='crises')assert.match(await restoredPanel.locator('[role="status"]').innerText(),/0 seconds of service recorded/);
    completedChecks.push(`prepared ${section} controls, real consequence, export and reload/${width}`);
  }
}

async function evolutionPanel(page,scenario){
  if(scenario.section)await campaignSection(page,scenario.section);
  else if(scenario.lifeSection)await lifeSection(page,scenario.lifeSection);
  else if(scenario.tab)await page.locator(`nav [data-tab="${scenario.tab}"]`).click();
  const panel=page.locator(scenario.panel);assert.equal(await panel.count(),1,'Each connected-world panel appears once');assert(await panel.isVisible());return panel;
}
async function noDuplicateIds(page,label){
  const ids=await page.locator('[id]').evaluateAll(nodes=>nodes.map(n=>n.id));assert.equal(ids.length,new Set(ids).size,`${label} has no duplicate element IDs`);
}
async function connectedWorldControls(page,width,{terminal=false}={}){
  // One bounded scenario for each approved direction; all state comes through
  // the same visible native import used by players, never page-side injection.
  for(const [id,scenario]of Object.entries(evolution).filter(([,s])=>!!s.state.ending===terminal)){
    stage(page,`evolution-${id}-${width}`);await importFixture(page,`evolution-${id}`);
    const panel=await evolutionPanel(page,scenario);
    for(const [index,instruction]of scenario.steps.entries()){
      if(instruction.disclosure)await openDetails(panel.locator(instruction.disclosure));
      if(instruction.summary)await openDetails(panel.locator('details').filter({has:page.locator('summary',{hasText:instruction.summary})}));
      const control=campaignAction(panel,instruction.action,instruction.payload);
      assert.equal(await control.count(),1,`${id}: one exact native action`);assert(await control.isVisible());assert(await control.isEnabled());
      if(instruction.keyboard){await control.focus();await page.keyboard.press('Enter');}
      else if(instruction.repeat)await control.dblclick();else await control.click();
      if(instruction.repeat)assert(await control.count()===0||await control.isDisabled(),`${id}: paid or completed action cannot repeat`);
      if(instruction.action==='life-mother-presence-advance'){
        assert(await panel.locator('[data-key="evolution-mother-received"] [role="status"]').isVisible(),'Received help has a visible confirmation');
        assert.equal(await panel.locator('[data-key="evolution-mother-repayment"]').evaluate(el=>el.open),false,'Repayment still requires a deliberate review after repeated clicks');
      }
      if(instruction.checkpoint){
        const saved=await exportMemory(page,`evolution-${id}-${instruction.checkpoint}-${width}`,{ending:terminal});verifyEvolutionCheckpoint(id,scenario,saved,index+1);
        await page.reload({waitUntil:'networkidle'});await evolutionPanel(page,scenario);
        const restored=await exportMemory(page,`evolution-${id}-${instruction.checkpoint}-reloaded-${width}`,{ending:terminal});assert.deepEqual(restored,saved,`${id}: unfinished paid commitment survives interrupted play`);
      }
    }
    const result=await exportMemory(page,`evolution-${id}-${width}`,{ending:terminal});verifyEvolutionOutcome(id,scenario,result);
    await noDuplicateIds(page,`Connected ${id}`);await noOverflow(page,`Connected ${id}`,width);await audit(page,`evolution-${id}`,width);
    await panel.screenshot({path:`${output}/evolution-${id}-${width}.png`});
    await page.reload({waitUntil:'networkidle'});await evolutionPanel(page,scenario);
    const reloaded=await exportMemory(page,`evolution-${id}-reloaded-${width}`,{ending:terminal});
    assert.deepEqual(reloaded,result,`${id}: the exact paid state and history survive browser reload`);verifyEvolutionOutcome(id,scenario,reloaded);
    completedChecks.push(`prepared connected ${id}: visible action, exact cost/state, export and reload/${width}`);
  }
}
async function publishedV21Migration(page,width){
  stage(page,`published-v021-${width}`);await importFixture(page,'evolutionPublished');
  const migrated=await exportMemory(page,`published-v021-migrated-${width}`,{ending:true});verifyPublishedEvolutionMigration(legacyV21,migrated);
  await page.reload({waitUntil:'networkidle'});const restored=await exportMemory(page,`published-v021-reloaded-${width}`,{ending:true});verifyPublishedEvolutionMigration(legacyV21,restored);
  await noDuplicateIds(page,'Published v0.21 completed life');await noOverflow(page,'Published v0.21 completed life',width);await audit(page,'published-v021-migration',width);
  completedChecks.push(`authentic published v0.21 schema20 migration and exact native reload/${width}`);
}

async function namedEpilogue(page,width){
  stage(page,`ending-${width}`);
  await importFixture(page,'campaignPublished');
  const migrated=await exportMemory(page,`published-v020-migrated-${width}`,{ending:true});verifyPublishedCampaignMigration(legacyV20,migrated);
  await page.reload({waitUntil:'networkidle'});await page.getByRole('dialog',{name:legacyV20.ending.title,exact:true}).waitFor();
  completedChecks.push(`published v0.20 completed-life migration/${width}`);
  await importFixture(page,'ending');const dialog=page.getByRole('dialog',{name:ending.ending.title,exact:true}),ledger=dialog.locator('[data-key="ending-ledger"]');
  assert.equal(await ledger.getAttribute('open'),null,'The full factual account is initially a disclosure');
  assert.equal(await ledger.locator(':scope > p').isVisible(),false);
  const emotional=dialog.locator(':scope > p').first();assert(await emotional.isVisible());
  assert.equal(await emotional.textContent(),endingBody(ending),'The personalized emotional ending is visible before the factual account');
  assert(!(await dialog.innerText()).includes('Prepared terminal UI snapshot'),'Visible epilogue uses remembered history, not the prepared fallback body');
  await page.screenshot({path:`${output}/emotional-ending-${width}.png`,fullPage:true});await audit(page,'emotional-ending',width);
  await openDetails(ledger);const body=await dialog.innerText();
  for(const fragment of ['Tidemark chose a beginning beyond Mother’s reach','Ilya','Mara Venn','Bracken','No compact with Mother was accepted','No materially founded descendant','remain aboard'])assert(body.includes(fragment),`Named epilogue: ${fragment}`);
  await noOverflow(page,'Named ending',width);await page.screenshot({path:`${output}/named-epilogue-${width}.png`,fullPage:true});await audit(page,'named-epilogue',width);
  const preserved=await exportMemory(page,`named-ending-${width}`,{ending:true});assert.equal(preserved.name,'Tidemark');assert.deepEqual(preserved.fleet,ending.fleet);
  await page.reload({waitUntil:'networkidle'});assert.match(await page.getByRole('dialog',{name:ending.ending.title,exact:true}).innerText(),/Tidemark/);
  completedChecks.push(`named ending/${width}`);
  assert.equal(await page.locator('[data-action="life-rhythm-coda"],[data-action="life-finale-aftermath"]').count(),0,'The new continuation replaces duplicate unchosen ending choices');
  assert.equal(await page.locator('[data-key="evolution-aftermath-panel"]').count(),1);
  assert(await page.locator('[data-action="life-aftermath-start"]').isVisible());
  completedChecks.push(`one progressive ending continuation without duplicate old coda/${width}`);
}


async function lifeSection(page,id){
  await page.locator('nav [data-tab="life"]').click();
  assert.equal(await page.locator('nav [data-tab="life"]').getAttribute('aria-current'),'page');
  await page.locator(`.life-navigation [data-scroll-target="${id}"]`).click();
  const section=page.locator(`#${id}`);
  const disclosure=section.locator(':scope > details');
  if(await disclosure.count())assert.notEqual(await disclosure.getAttribute('open'),null,'Life shortcut opens its collapsed section');
  return section;
}
async function anatomyAcrossScales(page,width){
  stage(page,`life-anatomy-${width}`);await importFixture(page,'life');
  const panel=page.locator('[data-key="living-anatomy"]');assert(await panel.isVisible());
  for(const [scale,label]of [['local','Local body'],['planetary','Planetary anatomy'],['stellar','Stellar body']]){
    const button=panel.getByRole('button',{name:label,exact:true});assert(await button.isEnabled());await button.click();
    assert.equal(await panel.locator('.lb-map').getAttribute('data-scale'),scale);
    const nodes=panel.locator('.lb-node');assert(await nodes.count()>1);
    const node=scale==='local'?panel.locator('.lb-node-organ').first():scale==='stellar'?panel.locator('.lb-node-vessel').first():nodes.last();
    const {id}=JSON.parse(await node.getAttribute('data-life-payload'));
    await node.focus();await page.keyboard.press('Enter');assert.equal(await node.getAttribute('aria-pressed'),'true');
    assert(await panel.getByRole('complementary',{name:'Selected anatomy dependencies'}).isVisible());
    const selected=await exportMemory(page,`life-anatomy-${scale}-${width}`);
    assert.equal(selected.lifeBody.scale,scale);assert.equal(selected.lifeBody.selectedId,id);
    const alternate=nodes.first();const alternateId=JSON.parse(await alternate.getAttribute('data-life-payload')).id;
    await alternate.focus();await page.keyboard.press('Space');assert.equal(await alternate.getAttribute('aria-pressed'),'true');
    const keyed=await exportMemory(page,`life-anatomy-${scale}-space-${width}`);assert.equal(keyed.lifeBody.selectedId,alternateId);
    assert.equal(keyed.elapsed,life.state.elapsed);assert.deepEqual(keyed.stats,life.state.stats);
    await noOverflow(page,`${scale} anatomy`,width);await audit(page,`life-anatomy-${scale}`,width);
    await panel.screenshot({path:`${output}/life-anatomy-${scale}-${width}.png`});
  }
  completedChecks.push(`actual anatomy scales, selection, Enter and Space/${width}`);
}
async function exactStandingOrder(page,width){
  stage(page,`life-standing-order-${width}`);await importFixture(page,'life');
  await lifeSection(page,'life-rhythm');const orders=page.locator('.life-rhythm-orders');await openDetails(orders);
  const visibleOrders=progressiveView(life.state,getView(life.state,{includePlanning:false})).lifeRhythm.orders;
  assert.equal(await orders.locator('.life-rhythm-order').count(),visibleOrders.length);
  assert(visibleOrders.some(o=>o.id===life.order.id),'The existing vessel exposes its actual transport order');
  const card=orders.locator(`[data-key="${life.order.id}"]`);await openDetails(card);
  const form=card.locator('[data-life-form="life-rhythm-configure"]');
  for(const key of ['siteId','targetId','vesselId','reserve'])await form.locator(`[name="${key}"]`).selectOption(String(life.order[key]));
  for(const key of ['vesselReserve','amount','maxRuns','budget'])await form.locator(`[name="${key}"]`).fill(String(life.order[key]));
  await form.getByRole('button',{name:'Save this order',exact:true}).click();
  const saved=await exportMemory(page,`life-order-exact-${width}`),order=saved.lifeRhythm.orders.find(o=>o.id===life.order.id);
  for(const [key,value]of Object.entries(life.order))assert.deepEqual(order[key],value,`Submitted exact order ${key}`);
  assert.equal(order.enabled,false);assert.equal(order.runs,0);assert.equal(order.spent,0);
  assert.deepEqual(saved.sites,life.state.sites);assert.deepEqual(saved.fleet,life.state.fleet);assert.deepEqual(saved.stats,life.state.stats);
  // Editing without submitting, then leaving the panel, must not authorize a
  // changed delivery amount. Reopening and reloading use the last saved scope.
  await form.locator('[name="amount"]').fill('999');
  await page.locator('nav [data-tab="body"]').click();await lifeSection(page,'life-rhythm');
  await openDetails(orders);await openDetails(card);
  assert.equal(await form.locator('[name="amount"]').inputValue(),String(life.order.amount));
  await card.getByRole('button',{name:'Enable',exact:true}).click();
  await card.getByRole('button',{name:'Disable',exact:true}).click();
  await page.reload({waitUntil:'networkidle'});await lifeSection(page,'life-rhythm');await openDetails(orders);await openDetails(card);
  for(const [key,value]of Object.entries(life.order))assert.equal(await form.locator(`[name="${key}"]`).inputValue(),String(value),`Reopened exact order ${key}`);
  const reopened=await exportMemory(page,`life-order-reopened-${width}`);assert.equal(reopened.lifeRhythm.orders.find(o=>o.id===life.order.id).enabled,false);
  assert.equal(reopened.elapsed,life.state.elapsed);assert.deepEqual(reopened.fleet,life.state.fleet);
  await noOverflow(page,'Standing-order form',width);await audit(page,'exact-standing-order',width);
  await card.screenshot({path:`${output}/life-order-exact-${width}.png`});
  completedChecks.push(`relevant standing orders, exact save, interrupted edit and reload/${width}`);
}
async function lifeStoryChoices(page,width){
  stage(page,`life-story-${width}`);await importFixture(page,'life');
  const section=await lifeSection(page,'life-story'),thread=section.locator('[data-key="life-story-thread-contact"]');
  await thread.getByRole('button',{name:'Read this encounter',exact:true}).click();
  assert.equal(await page.getByRole('dialog',{name:life.storyTitle,exact:true}).count(),0,'Reading correspondence must not open a blocking dialog');
  await page.locator('#life-story-reader').getByRole('button',{name:'Pause to consider this decision',exact:true}).click();
  let dialog=page.getByRole('dialog',{name:life.storyTitle,exact:true});await dialog.waitFor();
  assert.match(await dialog.innerText(),/Ilya/);await page.keyboard.press('Tab');
  assert(await dialog.evaluate(el=>el.contains(document.activeElement)),'Story modal must contain keyboard focus');
  await page.keyboard.press('Escape');assert(await dialog.isVisible(),'Escape must not silently answer a story');
  await audit(page,'personal-story-pending',width);await page.screenshot({path:`${output}/life-story-pending-${width}.png`,fullPage:true});
  await page.reload({waitUntil:'networkidle'});dialog=page.getByRole('dialog',{name:life.storyTitle,exact:true});await dialog.waitFor();
  await dialog.getByRole('button',{name:'Set aside and return to the world',exact:true}).click();
  assert.equal(await dialog.count(),0);
  const deferred=await exportMemory(page,`life-story-deferred-${width}`);
  assert.equal(deferred.lifeStory.pending,null);assert.equal(deferred.lifeStory.records.length,0);
  assert.deepEqual(deferred.sites,life.state.sites);assert.deepEqual(deferred.stats,life.state.stats);
  assert(deferred.lifeStory.threads.find(t=>t.id==='contact').nextAt>=deferred.elapsed+180);
  await lifeSection(page,'life-story');await thread.getByRole('button',{name:'Read this encounter',exact:true}).click();
  assert(await page.locator('#life-story-reader').isVisible(),'A deferred question remains manually readable during its reminder cooldown');
  // A separate prepared import isolates the paid alternative without advancing
  // time, inventing the cooldown, or labelling this an earned story route.
  await importFixture(page,'life');await lifeSection(page,'life-story');await thread.getByRole('button',{name:'Read this encounter',exact:true}).click();
  assert.equal(await page.getByRole('dialog',{name:life.storyTitle,exact:true}).count(),0,'Reading correspondence must not open a blocking dialog');
  await page.locator('#life-story-reader').getByRole('button',{name:'Pause to consider this decision',exact:true}).click();
  dialog=page.getByRole('dialog',{name:life.storyTitle,exact:true});
  const gift=dialog.getByRole('button',{name:'Supply the delegates through their treasury',exact:true});assert(await gift.isEnabled());await gift.dblclick();
  assert.equal(await dialog.count(),0);
  const paid=await exportMemory(page,`life-story-paid-once-${width}`);assert.equal(paid.lifeStory.records.length,1);assert.equal(paid.lifeStory.records[0].choiceId,'gift');assert.equal(paid.lifeStory.records[0].paid,60);
  near(paid.sites.find(s=>s.id==='hollow').biomass,life.state.sites.find(s=>s.id==='hollow').biomass-60,'Story pays its actual local source exactly once');
  near(paid.campaign.factions.cities.biomass,life.state.campaign.factions.cities.biomass+60,'Story transfers to the actual civic treasury exactly once');
  assert.equal(paid.elapsed,life.state.elapsed);assert.equal(paid.lifeStory.pending,null);
  await lifeSection(page,'life-story');assert.match(await thread.innerText(),/1 encounter recorded/);
  await noOverflow(page,'Continuing relationships and situations',width);
  completedChecks.push(`story pending reload, defer and one paid repeated-click choice/${width}`);
}
async function widerWorldDiscovery(page,width){
  stage(page,`life-world-${width}`);await importFixture(page,'life');const section=await lifeSection(page,'life-world');
  const visibleWorld=progressiveView(life.state,getView(life.state,{includePlanning:false})).lifeWorld;
  assert.equal(await section.locator('[data-key^="world-discovery-"]').count(),visibleWorld.discoveries.length);
  assert.equal(await section.locator('[data-key^="world-ambition-"]').count(),visibleWorld.ambitions.length);
  for(const d of visibleWorld.discoveries)assert.equal(await section.locator(`[data-key="world-discovery-${d.id}"]`).count(),1);
  for(const a of visibleWorld.ambitions)assert.equal(await section.locator(`[data-key="world-ambition-${a.id}"]`).count(),1);
  const discovery=section.locator(`[data-key="world-discovery-${life.discoveryId}"]`),start=discovery.getByRole('button',{name:'Learn this pattern',exact:true});
  assert(await start.isEnabled());await start.dblclick();assert(await start.isDisabled(),'Repeated research must not pay for a duplicate');
  const funded=await exportMemory(page,`life-world-funded-${width}`),job=funded.lifeWorld.jobs.at(-1);
  assert.equal(funded.lifeWorld.jobs.length,life.state.lifeWorld.jobs.length+1);assert.equal(job.target,life.discoveryId);assert.equal(job.cost,75);assert.equal(job.progress,0);
  near(funded.sites.find(s=>s.id==='hollow').biomass,life.state.sites.find(s=>s.id==='hollow').biomass-75,'Discovery pays selected root');
  const work=section.locator(`[data-key="world-job-${job.id}"]`);assert(await work.isVisible());
  await noOverflow(page,'Wider-world discovery controls',width);await audit(page,'wider-world-discovery',width);
  await work.screenshot({path:`${output}/life-world-funded-${width}.png`});
  await work.getByRole('button',{name:'Cancel and recover unused biomass',exact:true}).dblclick();
  assert.equal(await work.count(),0);assert(await start.isEnabled());
  const cancelled=await exportMemory(page,`life-world-cancelled-${width}`),record=cancelled.lifeWorld.jobs.find(j=>j.id===job.id);
  assert.equal(record.status,'cancelled');assert.equal(record.refund,75);assert.equal(cancelled.lifeWorld.discoveries.length,0);
  near(cancelled.sites.find(s=>s.id==='hollow').biomass,life.state.sites.find(s=>s.id==='hollow').biomass,'Cancelled unstarted research refunds only its local paid share');
  near(cancelled.stats.recovered,life.state.stats.recovered+75,'One refund only');assert.equal(cancelled.elapsed,life.state.elapsed);
  completedChecks.push(`reached discoveries, observed independent ambitions, paid research and cancellation/${width}`);
}
async function politicalLifeControls(page,width){
  stage(page,`life-politics-${width}`);await importFixture(page,'life');const section=await lifeSection(page,'life-politics-section');
  const cards=section.locator('.life-politics-panel .force-card');assert.equal(await cards.count(),4);
  assert.equal(await cards.locator('[data-life-form="life-politics-policy"]').count(),8);
  const host=cards.filter({has:page.getByRole('heading',{name:'The Devouring Host',exact:true})});
  const start=host.locator('[data-life-form="life-politics-start"]');await start.locator('[name="sourceId"]').selectOption('hollow');
  await start.getByRole('button',{name:'Pay for the planning assembly',exact:true}).dblclick();
  assert.equal(await start.count(),0,'An existing signature project cannot be started again');
  const planned=await exportMemory(page,`life-political-plan-${width}`);
  assert.equal(planned.lifePolitics.projects.host.stage,0);assert.equal(planned.lifePolitics.projects.host.sourceId,'hollow');
  near(planned.sites.find(s=>s.id==='hollow').biomass,life.state.sites.find(s=>s.id==='hollow').biomass-40,'One paid planning assembly');
  const policy=host.locator('details').filter({has:page.locator('summary',{hasText:'Harvest priorities'})});await openDetails(policy);
  const form=policy.locator('[data-life-form="life-politics-policy"]');await form.locator('[name="siteId"]').selectOption('hollow');
  for(const choice of ['pulse','measured']){await form.locator('[name="choice"]').selectOption(choice);await form.getByRole('button',{name:'Revise this policy',exact:true}).click();}
  const dilemma=host.locator('details').filter({has:page.locator('summary',{hasText:'The last preservation window'})});await openDetails(dilemma);
  const decision=dilemma.locator('[data-life-form="life-politics-dilemma"]');await decision.locator('[name="siteId"]').selectOption('hollow');await decision.locator('[name="choice"]').selectOption('keepers');
  await decision.getByRole('button',{name:'Pay and accept the continuing commitment',exact:true}).dblclick();assert.equal(await decision.count(),0);
  assert.match(await dilemma.innerText(),/Recorded decision: Pay for the keepers/);
  const settled=await exportMemory(page,`life-political-choice-${width}`);assert.equal(settled.lifePolitics.policies.harvest.choice,'measured');
  assert.equal(settled.lifePolitics.dilemmas.host.choice,'keepers');assert.equal(settled.lifePolitics.dilemmas.host.cost,80);
  near(settled.sites.find(s=>s.id==='hollow').biomass,life.state.sites.find(s=>s.id==='hollow').biomass-120,'Planning plus one dilemma payment');
  assert.equal(settled.lifePolitics.projects.host.stage,0,'A paid assembly does not fabricate physical milestones');
  assert.equal(settled.elapsed,life.state.elapsed);assert.deepEqual(settled.campaign.policies,life.state.campaign.policies);
  const operations=host.locator('details').filter({has:page.locator('summary',{hasText:'Paid operations for this project'})});await openDetails(operations);
  assert(await operations.locator('[data-life-form="life-politics-operation"]').isVisible());
  await noOverflow(page,'Political life controls',width);await audit(page,'political-life-controls',width);
  await host.screenshot({path:`${output}/life-political-controls-${width}.png`});
  await page.reload({waitUntil:'networkidle'});await lifeSection(page,'life-politics-section');
  const restored=await exportMemory(page,`life-political-reopened-${width}`);assert.deepEqual(restored.lifePolitics,settled.lifePolitics);
  completedChecks.push(`four political lives, eight policies, paid signature planning and dilemma/${width}`);
}
async function legacyV18Migration(page,width){
  stage(page,`legacy-v018-${width}`);await page.getByRole('button',{name:'Settings and saves'}).click();
  await page.locator('#import-file').setInputFiles('tests/fixtures/published-v18-paid-growth.json');
  await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
  assert.equal(await page.getByRole('dialog',{name:'Memory recovery',exact:true}).count(),0);
  const migrated=await exportMemory(page,`migrated-v018-to-v021-${width}`);verifyPublishedLifeMigration(legacyV18,migrated);
  assert.equal(await page.locator('nav [data-tab="life"]').count(),0,'Migration does not reveal encounters or late-life catalogs');
  assert.equal(await page.locator('[data-key="life-story-thread-contact"]').count(),0,'An unencountered correspondent stays unrevealed');
  await noOverflow(page,'Published v0.18 migration',width);await audit(page,'published-v018-migration',width);
  await page.screenshot({path:`${output}/life-legacy-v018-${width}.png`,fullPage:true});
  await page.reload({waitUntil:'networkidle'});assert.equal(await page.getByRole('dialog',{name:'Memory recovery',exact:true}).count(),0);
  const reopened=await exportMemory(page,`migrated-v018-reloaded-${width}`);verifyPublishedLifeMigration(legacyV18,reopened);
  completedChecks.push(`authentic published v0.18 migration and reload/${width}`);
}
async function lifeExpansionControls(page,width){
  await anatomyAcrossScales(page,width);
  await exactStandingOrder(page,width);
  await lifeStoryChoices(page,width);
  await widerWorldDiscovery(page,width);
  await politicalLifeControls(page,width);
  await legacyV18Migration(page,width);
}


async function exactConstructionPlan(page,width){
  stage(page,`experience-plan-${width}`);await importFixture(page,'experiencePlan');
  const panel=page.locator('#experience-plans-panel'),preset=panel.locator('[data-key="plan-preset-shore"]');await openDetails(preset);
  assert.equal(await panel.locator('.experience-plan-presets > details').count(),2);
  assert.equal(await panel.locator('[data-key="plan-preset-migration"]').count(),0,'A construction draft does not reveal an unbuilt fleet');
  const form=preset.locator('[data-life-form="life-plan-create"]');
  for(const key of ['siteId','layoutId','researchSiteId'])await form.locator(`[name="${key}"]`).selectOption(EXPERIENCE_PLAN_INPUT[key]);
  for(const key of ['budget','reserve','researchReserve'])await form.locator(`[name="${key}"]`).fill(String(EXPERIENCE_PLAN_INPUT[key]));
  await form.getByRole('button',{name:'Review this plan',exact:true}).click();
  const card=panel.locator('.experience-plan-card'),draft=await exportMemory(page,`experience-plan-draft-${width}`),p=draft.experiencePlans.plans[0];
  assert.equal(draft.experiencePlans.plans.length,1);assert.equal(p.status,'draft');assert.equal(p.spent,0);assert.equal(p.receipts.length,0);
  for(const [key,value]of Object.entries(EXPERIENCE_PLAN_INPUT))assert.deepEqual(p[key],value,`Exact plan field ${key}`);
  assert.deepEqual(draft.sites,experience.plan.sites);assert.deepEqual(draft.stats,experience.plan.stats);
  const edit=card.locator('.experience-plan-edit');await openDetails(edit);const editForm=edit.locator('form');
  await editForm.locator('[name="budget"]').fill('999');await page.locator('nav [data-tab="map"]').click();await page.locator('nav [data-tab="body"]').click();await openDetails(edit);
  assert.equal(await editForm.locator('[name="budget"]').inputValue(),'18','Leaving an unsubmitted edit retains the saved scope');
  await editForm.locator('[name="budget"]').fill('19');await editForm.getByRole('button',{name:'Save changes for review',exact:true}).click();
  const edited=await exportMemory(page,`experience-plan-edited-${width}`);assert.equal(edited.experiencePlans.plans[0].budget,19);assert.equal(edited.experiencePlans.plans[0].status,'draft');
  await openDetails(edit);await editForm.locator('[name="budget"]').fill('18');await editForm.getByRole('button',{name:'Save changes for review',exact:true}).click();
  await card.getByRole('button',{name:'Approve 18 biomass limit',exact:true}).click();
  const approved=await exportMemory(page,`experience-plan-approved-${width}`);assert.equal(approved.experiencePlans.plans[0].status,'active');assert.equal(approved.experiencePlans.plans[0].spent,0);
  await page.reload({waitUntil:'networkidle'});const approvedReload=await exportMemory(page,`experience-plan-approved-reload-${width}`);assert.deepEqual(approvedReload.experiencePlans,approved.experiencePlans);
  await page.getByRole('button',{name:'Advance to the next event',exact:true}).click();
  const paid=await exportMemory(page,`experience-plan-paid-${width}`),paidPlan=paid.experiencePlans.plans[0];
  assert.equal(paidPlan.spent,18);assert.equal(paidPlan.receipts.length,1);assert.equal(paidPlan.receipts[0].target,'feeder');assert.equal(paidPlan.receipts[0].siteId,'hollow');
  near(paid.stats.spent-approved.stats.spent,18,'The approved ordinary feeder pays exactly once');assert(paid.sites.find(s=>s.id==='hollow').biomass>=67);
  await card.getByRole('button',{name:'Pause future steps',exact:true}).click();
  const paused=await exportMemory(page,`experience-plan-paused-${width}`);assert.equal(paused.experiencePlans.plans[0].status,'paused');assert.equal(paused.experiencePlans.plans[0].spent,18);assert.deepEqual(paused.projects,paid.projects);
  await page.reload({waitUntil:'networkidle'});const restored=await exportMemory(page,`experience-plan-paused-reload-${width}`);assert.deepEqual(restored.experiencePlans,paused.experiencePlans);
  await noOverflow(page,'Construction plan',width);await audit(page,'experience-construction-plan',width);await card.screenshot({path:`${output}/experience-plan-${width}.png`});
  completedChecks.push(`construction create/edit/exact approval/payment/pause/reload/${width}`);
}
async function earlierCorrespondence(page,width){
  stage(page,`experience-earlier-correspondence-${width}`);await importFixture(page,'experienceWorld');await lifeSection(page,'life-story');
  const offers=page.locator('.story-offers'),letter=offers.locator('details').filter({has:page.locator('summary',{hasText:'The person comes back'})});assert.equal(await letter.count(),1);
  await page.getByRole('button',{name:'Resume',exact:true}).click();await openDetails(letter);
  assert.equal(await page.getByRole('dialog').count(),0,'Reading an old authored letter never summons a modal');assert(await page.getByRole('button',{name:'Pause',exact:true}).isVisible(),'Reading leaves the world running');
  assert.match(await letter.innerText(),/No simulated-time reply deadline/);await page.getByRole('button',{name:'Pause',exact:true}).click();
  const read=await exportMemory(page,`experience-old-letter-read-${width}`);assert.equal(read.story.records.length,0);assert.equal(read.story.pending,null);assert.equal(read.event,null);
  await letter.getByRole('button',{name:'Pause to consider: The person comes back',exact:true}).click();
  let dialog=page.getByRole('dialog',{name:'The person comes back',exact:true});await dialog.waitFor();await page.reload({waitUntil:'networkidle'});dialog=page.getByRole('dialog',{name:'The person comes back',exact:true});await dialog.waitFor();
  await dialog.getByRole('button',{name:'Set this question aside without answering',exact:true}).click();
  const deferred=await exportMemory(page,`experience-old-letter-deferred-${width}`);assert.equal(deferred.event,null);assert.equal(deferred.story.pending,null);assert.equal(deferred.story.records.length,0);assert.deepEqual(deferred.sites,read.sites);assert.deepEqual(deferred.stats,read.stats);
  await lifeSection(page,'life-story');await openDetails(letter);assert(await letter.getByRole('button',{name:'Pause to consider: The person comes back',exact:true}).isEnabled(),'Old correspondence can be manually reopened during its reminder cooldown');
  await letter.getByRole('button',{name:'Pause to consider: The person comes back',exact:true}).click();dialog=page.getByRole('dialog',{name:'The person comes back',exact:true});
  await dialog.getByRole('button',{name:/^Tell them there is someone here/}).dblclick();await page.getByRole('button',{name:'Pause',exact:true}).click();
  const answered=await exportMemory(page,`experience-old-letter-answered-${width}`);assert.equal(answered.story.records.length,1);assert.equal(answered.story.records[0].eventId,'story_returned_bottle');assert.equal(answered.story.records[0].choiceId,EXPERIENCE_STORY_CHOICE);assert.equal(answered.story.pending,null);assert.equal(answered.event,null);
  assert.equal(answered.story.records[0].time,deferred.elapsed,'The answer records the exact frozen decision time');assert(answered.elapsed>=deferred.elapsed);assert.equal(answered.stats.spent,deferred.stats.spent);assert.deepEqual(answered.organs,deferred.organs);
  await page.reload({waitUntil:'networkidle'});await lifeSection(page,'life-story');assert.equal(await letter.count(),0,'Answered correspondence is not offered a second time');
  await noOverflow(page,'Earlier authored correspondence',width);await audit(page,'experience-earlier-correspondence',width);await offers.screenshot({path:`${output}/experience-old-correspondence-${width}.png`});
  completedChecks.push(`old authored correspondence nonmodal running read, explicit decision, pending reload, defer and one answer/${width}`);
}
async function sevenBodyShapes(page,width){
  stage(page,`experience-body-${width}`);
  for(const b of experience.bodies){
    await importFixture(page,`body-${b.id}`);const specimen=page.locator('.anatomy-panel .eb-specimen');assert(await specimen.isVisible());
    if(b.id==='seed'){
      const highContrast=await page.locator('html').getAttribute('data-contrast')==='high';
      assert.equal(await specimen.locator('.eb-skin').first().evaluate(el=>getComputedStyle(el).stroke),highContrast?'rgb(228, 255, 186)':'rgb(167, 188, 141)','The live game loaded body CSS with the selected contrast preference');
    }
    assert(await specimen.locator(`[data-surface="${b.surface}"]`).count()>0,`${b.id} displays actual ${b.surface} tissue`);assert(await specimen.locator('[data-memory="first-heart"]').count()>0);
    if(['wounded','healed'].includes(b.id)){assert(await specimen.locator('[data-scar-id]').count()>0);assert.equal(await specimen.locator('.is-hurt').count()>0,b.id==='wounded');}
    assert.equal(await specimen.locator('.eb-body:not(.is-still)').count(),0,'Paused prepared tissue is still');
    await noOverflow(page,`Prepared ${b.id} body`,width);await specimen.screenshot({path:`${output}/body-${b.id}-${width}.png`});
  }
  await audit(page,'experience-body-healed',width);
  const preview=await page.context().newPage();stage(preview,`experience-body-gallery-${width}`);
  preview.on('pageerror',e=>failures.push(`${width}/body-preview: ${e.message}`));preview.on('response',r=>{if(r.status()>=400)failures.push(`${width}/body-preview: HTTP ${r.status()} ${r.url()}`);});
  await preview.goto(`${base}/experience-body-preview.html`,{waitUntil:'networkidle'});assert.equal(await preview.locator('.body-preview').count(),7);
  assert.equal(await preview.locator('.body-preview .eb-specimen').count(),7);
  assert.equal(await preview.locator('.eb-skin').first().evaluate(el=>getComputedStyle(el).stroke),'rgb(167, 188, 141)','The prepared preview actually loaded the built body CSS');
  await noOverflow(preview,'Seven body preview gallery',width);await audit(preview,'prepared-body-gallery',width);await preview.screenshot({path:`${output}/body-gallery-${width}.png`,fullPage:true});await preview.close();
  const sensory=await page.context().newPage();stage(sensory,`sensory-body-gallery-${width}`);
  sensory.on('pageerror',e=>failures.push(`${width}/sensory-preview: ${e.message}`));
  sensory.on('response',r=>{if(r.status()>=400)failures.push(`${width}/sensory-preview: HTTP ${r.status()} ${r.url()}`);});
  await sensory.goto(`${base}/evolution-body-preview.html`,{waitUntil:'networkidle'});
  assert.equal(await sensory.locator('[data-visual-adaptation]').count(),6);
  assert.equal(await sensory.locator('.eb-sensory').count(),6,'Each paid stance is visible on its actual body');
  assert.equal(await sensory.locator('.eb-body:not(.is-still)').count(),0,'Paused sensory tissue is still');
  await noDuplicateIds(sensory,'Six sensory stances');await noOverflow(sensory,'Six sensory stances',width);
  await audit(sensory,'sensory-body-gallery',width);await sensory.screenshot({path:`${output}/sensory-body-gallery-${width}.png`,fullPage:true});await sensory.close();
  completedChecks.push(`six visibly distinct paid sensory stances/${width}`);
  completedChecks.push(`seven prepared body shapes, physical scars and working preview styles/${width}`);
}
async function mysteryAndAppetite(page,width){
  stage(page,`experience-mystery-${width}`);await importFixture(page,'experienceWorld');await lifeSection(page,'life-world');
  const mystery=page.locator('[data-key="life-explore-mystery-double_breath"]');assert.match(await mystery.innerText(),/UNRESOLVED/);assert.equal(await mystery.locator('.life-explore-responses').count(),0);
  const observe=mystery.getByRole('button',{name:'Observe a full cycle',exact:true});assert(await observe.isEnabled());await observe.dblclick();
  let funded=await exportMemory(page,`experience-mystery-funded-${width}`),job=funded.experienceWorld.jobs.at(-1);
  assert.equal(funded.experienceWorld.jobs.length,1);assert.equal(job.cost,24);assert.equal(job.progress,0);near(funded.sites.find(s=>s.id==='marsh').biomass,experience.world.sites.find(s=>s.id==='marsh').biomass-24,'Actual local mystery debit');
  const work=page.locator(`[data-key="life-explore-job-${job.id}"]`);await work.getByRole('button',{name:'Cancel and refund the unspent local cost',exact:true}).dblclick();
  const cancelled=await exportMemory(page,`experience-mystery-cancelled-${width}`);assert.equal(cancelled.experienceWorld.jobs[0].refund,24);near(cancelled.sites.find(s=>s.id==='marsh').biomass,experience.world.sites.find(s=>s.id==='marsh').biomass,'One full unstarted refund');assert.equal(cancelled.stats.recovered-experience.world.stats.recovered,24);
  assert.equal(await mystery.locator('.life-explore-responses').count(),0,'A cancellation reveals no interpretation');
  await observe.click();funded=await exportMemory(page,`experience-mystery-refunded-${width}`);job=funded.experienceWorld.jobs.at(-1);
  await page.locator('#wait-project').selectOption(`experience-world:${job.id}`);await page.locator('[data-ui="wait-start"]').click();
  await page.locator(`[data-key="life-explore-job-${job.id}"]`).waitFor({state:'detached',timeout:25000});assert.equal(await page.locator('[data-ui="wait-stop"]').count(),0);
  const revealed=await exportMemory(page,`experience-mystery-revealed-${width}`),finished=revealed.experienceWorld.jobs.find(j=>j.id===job.id);
  assert.equal(finished.status,'complete');assert.equal(finished.progress,finished.duration);assert(revealed.elapsed>=funded.elapsed+60);assert.equal(revealed.stats.spent,funded.stats.spent);
  assert.deepEqual(revealed.lifeWorld.discoveries,experience.world.lifeWorld.discoveries);assert.equal(revealed.experienceWorld.assets.length,0);assert.deepEqual(revealed.organs,experience.world.organs);
  const truth=getView(revealed,{includePlanning:false}).experienceWorld.mysteries.find(m=>m.id==='double_breath');assert.equal(truth.revealed,true);assert.match(await mystery.innerText(),/INVESTIGATED/);assert((await mystery.innerText()).includes(truth.interpretation));
  await page.reload({waitUntil:'networkidle'});await lifeSection(page,'life-world');assert((await mystery.innerText()).includes(truth.interpretation));
  await noOverflow(page,'Paid mystery reveal',width);await audit(page,'experience-mystery',width);await mystery.screenshot({path:`${output}/experience-mystery-revealed-${width}.png`});
  stage(page,`experience-appetite-${width}`);await importFixture(page,'experienceWorld');await lifeSection(page,'life-world');
  const meal=page.locator('[data-key="life-explore-appetite-reed_meal"]');assert.match(await meal.innerText(),/600 actual feedstock into 480 biomass/);assert.match(await meal.innerText(),/unique reedbed service is lost/);assert((await meal.innerText()).includes(`30 biomass from ${experience.world.sites.find(s=>s.id==='marsh').name} · 120s · 4 energy · 2 attention. Converts 600 feedstock into 480 biomass.`));
  const consume=meal.getByRole('button',{name:'Strip this source for biomass',exact:true});assert(await consume.isEnabled());await consume.dblclick();
  const eaten=await exportMemory(page,`experience-appetite-committed-${width}`),source=eaten.sites.find(s=>s.id==='marsh'),original=experience.world.sites.find(s=>s.id==='marsh');
  near(source.feedstock,original.feedstock-600,'The actual finite stock is reserved once');near(source.biomass,original.biomass-30,'The actual local stripping fee is paid once');assert.equal(eaten.mobility.jobs.length,1);assert.equal(eaten.experienceWorld.assets.length,0);assert.equal(eaten.elapsed,experience.world.elapsed);
  await page.reload({waitUntil:'networkidle'});await lifeSection(page,'life-world');assert(await consume.isDisabled());assert.match(await meal.innerText(),/Finite meal/);
  await noOverflow(page,'Finite meal warning and choice',width);await audit(page,'experience-appetite',width);await meal.screenshot({path:`${output}/experience-appetite-${width}.png`});
  completedChecks.push(`paid mystery cancel/reveal, timed work, finite appetite choice and reload/${width}`);
}
async function reciprocalVisit(page,width){
  stage(page,`experience-reciprocity-${width}`);await importFixture(page,'experienceReciprocal');await lifeSection(page,'life-story');
  const panel=page.locator('.experience-bonds');const returns=panel.locator('details').filter({has:page.locator('summary',{hasText:'Earlier choices, later possibilities'})});await openDetails(returns);
  const people=panel.locator('details[data-key="bond-visits"]');if(await people.getAttribute('open')!==null)await people.locator('summary').click();
  const disclosuresUnchanged=async()=>{assert.equal(await people.getAttribute('open'),null,'People stays closed across reciprocal visit changes');assert.notEqual(await returns.getAttribute('open'),null,'Earlier choices stays open across reciprocal visit changes');};
  const card=panel.locator('[data-key="bond-water-precedent"]');await card.getByRole('button',{name:'Visit when you have a moment',exact:true}).click();assert.equal(await page.getByRole('dialog').count(),0);
  const visit=panel.locator('[data-key="bond-open-water-precedent"]');assert.match(await visit.innerText(),/32/);assert.match(await visit.innerText(),/own treasury/);
  await disclosuresUnchanged();
  await visit.getByRole('button',{name:'Leave the visit open for another day',exact:true}).click();assert.equal(await visit.count(),0);
  await disclosuresUnchanged();
  const closed=await exportMemory(page,`experience-visit-closed-${width}`);assert.equal(closed.experienceBonds.records.length,0);assert.deepEqual(closed.sites,experience.reciprocal.sites);
  await card.getByRole('button',{name:'Visit when you have a moment',exact:true}).click();await visit.getByRole('button',{name:'Accept the Cities’ paid water-source repair',exact:true}).dblclick();
  await disclosuresUnchanged();
  const paid=await exportMemory(page,`experience-visit-reciprocal-${width}`),record=paid.experienceBonds.records[0];assert.equal(paid.experienceBonds.records.length,1);assert.equal(record.receipt.partnerPaid,32);
  near(paid.campaign.factions.cities.biomass,experience.reciprocal.campaign.factions.cities.biomass-32,'The actual Cities treasury pays its own repair');near(paid.sites.find(s=>s.id==='hollow').biomass,experience.reciprocal.sites.find(s=>s.id==='hollow').biomass,'The player reserve is not the reciprocal payer');near(paid.sites.find(s=>s.id==='hollow').health,.82,'The real damaged tissue receives bounded repair');assert.equal(paid.elapsed,experience.reciprocal.elapsed);
  await page.reload({waitUntil:'networkidle'});await lifeSection(page,'life-story');const reopened=await exportMemory(page,`experience-visit-reloaded-${width}`);assert.deepEqual(reopened.experienceBonds,paid.experienceBonds);
  await noOverflow(page,'Reciprocal quiet visit',width);await audit(page,'experience-reciprocal-visit',width);await panel.screenshot({path:`${output}/experience-reciprocal-${width}.png`});
  completedChecks.push(`nonmodal visit open/close and partner-paid reciprocal repair/${width}`);
}
async function publishedV19Migration(page,width){
  stage(page,`published-v019-${width}`);await page.getByRole('button',{name:'Settings and saves'}).click();await page.locator('#import-file').setInputFiles('tests/fixtures/published-v19-paid-growth.json');await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
  assert.equal(await page.getByRole('dialog',{name:'Memory recovery',exact:true}).count(),0);
  const migrated=await exportMemory(page,`published-v019-migrated-${width}`);verifyPublishedExperienceMigration(legacyV19,migrated);
  await page.reload({waitUntil:'networkidle'});const reloaded=await exportMemory(page,`published-v019-reloaded-${width}`);verifyPublishedExperienceMigration(legacyV19,reloaded);
  await noOverflow(page,'Published v0.19 migration',width);completedChecks.push(`authentic published v0.19 schema-18 import and native reload/${width}`);
}
async function experienceExpansionControls(page,width){
  await exactConstructionPlan(page,width);await earlierCorrespondence(page,width);await sevenBodyShapes(page,width);await mysteryAndAppetite(page,width);await reciprocalVisit(page,width);await publishedV19Migration(page,width);
}

try {
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',code=>reject(Error(`Server exited ${code}`)));setTimeout(()=>reject(Error('Server did not start within 10 seconds')),10000).unref();});
  browser=await chromium.launch({headless:true});
  for(const origin of ['marsh','quarry','reservoir']){
    const context=await browser.newContext({viewport:{width:390,height:900}}),page=await context.newPage();
    await page.goto(base,{waitUntil:'networkidle'});
    await page.locator(`input[data-origin="${origin}"]`).check();
    await page.getByRole('button',{name:'Begin this life',exact:true}).click();
    assert.equal(await page.getByRole('combobox',{name:'Build location'}).inputValue(),origin);
    await context.close();
  }
  for(const width of [1440,390]){
    const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',acceptDownloads:true});
    const page=await context.newPage();stage(page,`baseline-${width}`);
    page.on('pageerror',error=>failures.push(`${width}: ${error.message}`));
    page.on('response',response=>{if(response.status()>=400)failures.push(`${width}: HTTP ${response.status()} ${response.url()}`);});
    await page.goto(base,{waitUntil:'networkidle'});
    await page.getByRole('dialog',{name:'Choose a birthplace'}).waitFor();
    assert.equal(await page.locator('input[data-origin]').count(),4);
    await readableOrigins(page,width);
    await audit(page,'origin',width);
    await page.screenshot({path:`${output}/origin-${width}.png`,fullPage:true});
    await page.getByRole('button',{name:'Begin this life',exact:true}).click();
    await freshSeedUnfolding(page,width);
    assert.match(await page.locator('footer').innerText(),/v0\.22/i,'The built interface shows the release under test');
    await page.locator('[data-action="feed"]').click();
    await audit(page,'default-body',width);
    await page.screenshot({path:`${output}/default-body-${width}.png`,fullPage:true});
    await page.getByRole('button',{name:'Pause',exact:true}).click();
    await plannerNavigation(page,width);stage(page,`legacy-and-settings-${width}`);
    await page.getByRole('button',{name:'Settings and saves'}).click();
    await page.getByRole('dialog',{name:'Settings',exact:true}).waitFor();
    assert.equal(await page.locator('#preference-sound').isChecked(),false);
    assert.equal(await page.locator('#preference-ambience').isChecked(),false);
    await page.locator('#preference-motion').selectOption('on');
    await page.locator('#preference-text').check();
    await page.locator('#preference-contrast').check();
    await page.keyboard.press('Tab');
    assert(await page.locator('[role="dialog"]').evaluate(el=>el.contains(document.activeElement)),'Focus escaped Settings');
    await page.screenshot({path:`${output}/settings-${width}.png`,fullPage:true});
    await audit(page,'settings-high-contrast',width);
    await page.getByRole('button',{name:'Save now',exact:true}).click();
    const downloadPromise=page.waitForEvent('download');
    await page.getByRole('button',{name:'Export memory',exact:true}).click();
    const download=await downloadPromise;
    await download.saveAs(`${output}/export-${width}.json`);
    const exported=JSON.parse(await readFile(`${output}/export-${width}.json`,'utf8'));
    assert.equal(exported.version,21);
    assert(exported.sites.length>0);
    // Import the exact pre-reconstruction paid-project save through its file input.
    await page.locator('#import-file').setInputFiles('tests/fixtures/published-v7-paid-growth.json');
    await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
    for(const section of ['body','map','discoveries','chronicle']){
      await page.locator(`nav [data-tab="${section}"]`).click();
      assert(await page.locator('#app').innerText());
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
      assert.equal(overflow,false,`${section} overflows at ${width}px`);
      await page.screenshot({path:`${output}/${section}-${width}.png`,fullPage:true});
    }
    await page.getByRole('button',{name:'Settings and saves'}).click();
    await page.locator('#import-file').setInputFiles('tests/fixtures/published-v7-revelation.json');
    await page.locator('[data-action="choice"][data-id="continue"]').click();
    await page.getByRole('button',{name:'Settings and saves'}).click();
    await page.getByRole('button',{name:'Save now',exact:true}).click();
    await page.reload({waitUntil:'networkidle'});
    assert.equal(await page.getByRole('dialog',{name:'Memory recovery'}).count(),0);
    assert.equal(await page.getByRole('dialog',{name:'Choose a birthplace'}).count(),0);
    await page.screenshot({path:`${output}/legacy-campaign-${width}.png`,fullPage:true});
    await page.getByRole('button',{name:'Settings and saves'}).click();
    await page.locator('#import-file').setInputFiles(`${output}/prepared-ui.json`);
    await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
    for(const section of ['operations','relations','horizons','map']){
      await page.locator(`nav [data-tab="${section}"]`).click();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`Mature ${section} overflows at ${width}px`);
      await page.screenshot({path:`${output}/mature-${section}-${width}.png`,fullPage:true});
    }
    // Prepared mature UI dispatch only: the imported fixture is paused, and
    // this browser path uses the real button and exported memory, not injection.
    await page.locator('nav [data-tab="horizons"]').click();
    stage(page,`bulk-loading-${width}`);
    const loadingView=getView(mature),loadAmount=loadingView.late.ark.loadAvailable;
    const loadPort=mature.sites.find(site=>site.id===mature.late.ark.location);
    const localRemainder=loadPort.biomass-loadAmount;
    const display=value=>value.toLocaleString('en-US',{maximumFractionDigits:1});
    assert(loadAmount>200,'The prepared UI must exercise bulk rather than ordinary loading');
    const bulkLoad=page.locator('[data-action="ark-load"][data-id="biomass"][data-amount]:not([data-reserve])');
    assert.equal(await bulkLoad.count(),1);
    assert.equal(await bulkLoad.isEnabled(),true);
    assert.equal(Number(await bulkLoad.getAttribute('data-amount')),loadAmount);
    assert.equal((await bulkLoad.innerText()).trim(),`Fill available cargo · ${display(loadAmount)} bm`);
    assert.equal(await page.getByRole('button',{name:'Load biomass · up to 200 bm',exact:true}).isEnabled(),true);
    const loadWarning=await page.locator('[data-key="stellar-ark"] .governance-note').filter({hasText:'Fill available cargo transfers'}).innerText();
    assert(loadWarning.includes(`transfers up to ${display(loadAmount)} biomass from ${loadPort.name}`));
    assert(loadWarning.includes(`leaving ${display(localRemainder)} locally`));
    assert.match(loadWarning,/This can empty the port’s reserve/);
    await page.screenshot({path:`${output}/bulk-load-before-${width}.png`,fullPage:true});
    await bulkLoad.click();
    assert.equal(await bulkLoad.isDisabled(),true,'A filled hold or depleted port blocks a repeated bulk load');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`Bulk cargo controls overflow at ${width}px`);
    await page.screenshot({path:`${output}/bulk-load-after-${width}.png`,fullPage:true});
    await audit(page,'bulk-load',width);
    await page.getByRole('button',{name:'Settings and saves'}).click();
    const cargoDownloadPromise=page.waitForEvent('download');
    await page.getByRole('button',{name:'Export memory',exact:true}).click();
    await (await cargoDownloadPromise).saveAs(`${output}/bulk-load-${width}.json`);
    const loaded=JSON.parse(await readFile(`${output}/bulk-load-${width}.json`,'utf8'));
    assert.equal(loaded.elapsed,mature.elapsed,'Paused UI loading cannot advance the simulation');
    assert.equal(loaded.late.ark.biomass,mature.late.ark.biomass+loadAmount);
    const loadedPort=loaded.sites.find(site=>site.id===loadPort.id);
    assert.equal(loadedPort.biomass,localRemainder);
    assert.equal(loadedPort.biomass+loaded.late.ark.biomass,loadPort.biomass+mature.late.ark.biomass);
    assert(loadedPort.biomass>=0);
    const loadedHold=getView(loaded).mobility.hold;
    assert(loadedHold.used<=loadedHold.capacity+1e-8,'Loading respects the shared hold');
    assert.equal(loadedHold.used,loadingView.mobility.hold.used+loadAmount);
    assert.equal(loadedHold.groups,loadingView.mobility.hold.groups);
    assert.equal(loadedHold.packed,loadingView.mobility.hold.packed);
    assert.equal(loadedHold.reserved,loadingView.mobility.hold.reserved);
    assert.deepEqual(loaded.forces,mature.forces);assert.deepEqual(loaded.mobility,mature.mobility);
    for(const original of mature.sites.filter(site=>site.id!==loadPort.id))assert.deepEqual(loaded.sites.find(site=>site.id===original.id),original);
    assert.deepEqual(loaded.stats,mature.stats,'Loading transfers existing stock without minting or spending capital');
    assert.deepEqual(restoreGame(structuredClone(loaded)),loaded);
    await page.locator('#import-file').setInputFiles(`${output}/prepared-inheritance-ui.json`);
    await page.locator('nav [data-tab="horizons"]').click();
    await page.getByRole('heading',{name:'A place in the lineage'}).waitFor();
    assert(await page.locator('[data-action="mother-parley"]').count()>0);
    assert(await page.locator('[data-action="mother-compact"]').count()>0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`Inheritance overflows at ${width}px`);
    await page.screenshot({path:`${output}/inheritance-${width}.png`,fullPage:true});
    await page.locator('#mother-negotiation').screenshot({path:`${output}/mother-negotiation-${width}.png`});
    await audit(page,'inheritance-high-contrast',width);
    // Prepared hostile-shore UI dispatch, not earned recovery evidence. No state
    // injection or engine calls occur in the browser: import, controls and export only.
    await page.getByRole('button',{name:'Settings and saves'}).click();
    await page.locator('#import-file').setInputFiles(`${output}/prepared-hostile-shore-ui.json`);
    await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
    await page.locator('nav [data-tab="horizons"]').click();
    stage(page,`hostile-shore-${width}`);
    const foundation=page.locator('[data-action="ark-found"]');
    assert.equal(await foundation.isDisabled(),true,'Enemy-held Pelagos must block foundation');
    assert.equal(await foundation.getAttribute('title'),getView(hostileShore.state).late.ark.foundReason);
    await page.getByRole('button',{name:'Secure this shore'}).click();
    assert.equal(await page.locator('#operation-source').inputValue(),'pelagos');
    assert.equal(await page.locator('#operation-target').inputValue(),'pelagos');
    assert.equal(await page.locator('#operation-kind').inputValue(),'secure');
    assert.equal(await page.locator('[data-action="operation"]').isDisabled(),true,'No unselected bodies may be committed');
    assert.equal(await page.locator('[data-operation-group]').count(),hostileShore.groupIds.length);
    for(const id of hostileShore.groupIds)await page.locator(`[data-operation-group="${id}"]`).check();
    await page.locator('#operation-support').selectOption('150');
    assert.match(await page.locator('.orders-panel').innerText(),/landed ark’s cargo/);
    assert.equal(await page.locator('[data-action="operation"]').isEnabled(),true);
    await page.locator('[data-action="operation"]').click();
    const playerOrder=page.locator('.operation-card').filter({has:page.locator('.eyebrow',{hasText:/^Your body$/})});
    await playerOrder.waitFor();
    assert.equal(await playerOrder.count(),1);
    assert.match(await playerOrder.locator('h3').innerText(),/^Secure Pelagos/);
    assert.equal(await page.locator('[data-operation-group]:checked').count(),0,'A committed order clears the selection');
    assert.equal(await page.locator('[data-action="operation"]').isDisabled(),true,'A second click cannot duplicate committed bodies');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`Hostile shore operations overflow at ${width}px`);
    await page.screenshot({path:`${output}/hostile-shore-operation-${width}.png`,fullPage:true});
    await audit(page,'hostile-shore-operation',width);
    await page.getByRole('button',{name:'Settings and saves'}).click();
    const operationDownloadPromise=page.waitForEvent('download');
    await page.getByRole('button',{name:'Export memory',exact:true}).click();
    await (await operationDownloadPromise).saveAs(`${output}/hostile-shore-operation-${width}.json`);
    const committed=JSON.parse(await readFile(`${output}/hostile-shore-operation-${width}.json`,'utf8'));
    const orders=committed.forces.operations.filter(order=>order.actorId==='player');
    assert.equal(orders.length,1); const order=orders[0];
    assert.equal(order.kind,'secure'); assert.equal(order.sourceKind,'ark');
    assert.equal(order.sourceId,'pelagos'); assert.equal(order.targetId,'pelagos');
    assert.deepEqual(order.groupIds,hostileShore.groupIds); assert.equal(order.support,150);
    assert.equal(committed.late.ark.biomass,hostileShore.state.late.ark.biomass-150);
    const shore=committed.sites.find(site=>site.id==='pelagos');
    assert.equal(shore.owned,false); assert.equal(shore.organs.heart,0); assert.equal(shore.biomass,0);
    for(const id of hostileShore.groupIds){
      const group=committed.forces.groups.find(group=>group.id===id);
      assert.equal(group.operationId,order.id); assert.deepEqual(group.capital,hostileShore.state.forces.groups.find(group=>group.id===id).capital);
    }
    assert.deepEqual(restoreGame(structuredClone(committed)),committed);
    await page.getByRole('dialog',{name:'Settings',exact:true}).locator('[data-ui="close"]').click();
    await lifeExpansionControls(page,width);
    await experienceExpansionControls(page,width);
    await campaignExpansionControls(page,width);
    await connectedWorldControls(page,width);
    await fleetAndShore(page,width);
    await selectedWaitAndMovement(page,width);
    // A pending decision is intentionally preserved. Continue the unrelated
    // epilogue rendering scenario in a new context, with its own visible import.
    const endingContext=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',acceptDownloads:true});
    const endingPage=await endingContext.newPage();endingPage.on('pageerror',error=>failures.push(`${width}/ending: ${error.message}`));
    await endingPage.goto(base,{waitUntil:'networkidle'});await endingPage.getByRole('button',{name:'Begin this life',exact:true}).click();
    await namedEpilogue(endingPage,width);await connectedWorldControls(endingPage,width,{terminal:true});await publishedV21Migration(endingPage,width);await endingContext.close();
    await context.close();
  }
  assert.deepEqual(failures,[]);
  assert.deepEqual(accessibility.flatMap(r=>r.violations.map(v=>`${r.label}/${r.width}: ${v.id} (${v.nodes.length} nodes)`)),[],'Accessibility findings are recorded in browser-results/accessibility.json');
  await writeFile(`${output}/result.json`,JSON.stringify({passed:true,widths:[1440,390],checks:['origin','feed','settings','quiet defaults','keyboard focus','export','legacy import','navigation','overflow','reload','prepared bulk cargo loading','prepared hostile-shore ark operation','full dependency navigation and quotes','progressive disclosures','contextual provision/explore/move','selected-project completion after unrelated work','stopped-work and decision interruption','two independent vessel manifests','actual shore unload and protected reserve','named ending and reload'],saveVersion:21,release:'0.22.0',lifeChecks:LIFE_BROWSER_SCENARIOS,experienceChecks:EXPERIENCE_BROWSER_SCENARIOS,campaignChecks:CAMPAIGN_BROWSER_SCENARIOS,evolutionChecks:EVOLUTION_BROWSER_SCENARIOS,preparedFixtures:true,browserChecksRun:true,completedChecks,campaignAcceptance:false},null,2));
  console.log('Browser interface checks passed at desktop and mobile widths.');
} catch(error){
  const failure={passed:false,stage:activeStage,message:error.message,stack:error.stack,completedChecks,runtimeErrors:failures,campaignAcceptance:false};
  if(activePage&&!activePage.isClosed()){
    try{await activePage.screenshot({path:`${output}/failure-${activeStage}.png`,fullPage:true});failure.visibleText=await activePage.locator('body').innerText();}catch(e){failure.evidenceError=e.message;}
  }
  await writeFile(`${output}/result.json`,JSON.stringify(failure,null,2));
  throw error;
} finally {await browser?.close();server.kill();}
