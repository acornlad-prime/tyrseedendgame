import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createGame as createMicroscopicGame, getView, act, step } from '../src/engine.js';
import { unfoldingState, progressiveView, visiblePlanningPlans, availableCampaignIds, firstGrowthHint } from '../src/progressive-ui.js';
import { campaignStoriesPanel, availableCampaignSections } from '../src/campaign-stories-ui.js';
import { planningPanel } from '../src/planning-ui.js';
import { originPicker } from '../src/origins-ui.js';
import { lifeWorldPanel } from '../src/life-world-ui.js';
import { lifeBodyPanel } from '../src/life-body-ui.js';
import { lifeRhythmPanel } from '../src/life-rhythm-ui.js';

// Prepared adult UI fixtures; genuine microscopic unfolding is covered by the browser and origin contracts.
const createGame = () => createMicroscopicGame('hollow',{initializeMicrobial:false});
const grow = (s, id, count = 1) => { s.organs[id] = count; s.sites.find(x => x.id === s.selectedSite).organs[id] = count; };
test('a fresh seed presents three immediately relevant goals and no distant systems', () => {
  const s = createGame(), v = getView(s), before = structuredClone(s), raw = structuredClone(v), p = progressiveView(s, v), u = unfoldingState(s, v);
  assert.deepEqual(visiblePlanningPlans(s, v).map(x => x.key), ['build:feeder','build:collector','build:senses']);
  for (const key of ['life','relations','operations','horizons','politics','descendants','construction','anatomy','coordination']) assert.equal(u[key], false, key);
  assert.equal(p.lifeStory.threads.length, 0); assert.equal(p.lifeRhythm.orders.length, 0); assert.equal(p.experiencePlans.presets.length, 0); assert.equal(p.lifeBody.options.length, 0); assert.equal(p.lifeWorld.discoveries.length, 0); assert.equal(p.creatures.length, 0); assert.deepEqual(p.campaignResidents.unformed, []);
  assert.equal(campaignStoriesPanel(s, p), ''); assert.deepEqual(availableCampaignSections(s, p), []);
  for (const selected of [null,'build:ark','research:stellar_navigation','finale:separate']) assert.doesNotMatch(planningPanel(s,v,selected), /build:ark|stellar_navigation|finale:|Act 5|Later possibilities|fleet-build|federation:/);
  assert.doesNotMatch(planningPanel(s,v), /Automatic shipments|export reserve|network exports|named reserve/);
  assert.match(planningPanel(s,v), /Costs <strong>18 kg<\/strong> from /); assert.ok(planningPanel(s,v).includes(s.sites.find(x=>x.id==='hollow').name));
  assert.doesNotMatch(lifeWorldPanel(s,p), /world-discovery-|world-ambition-|world-young-mind/);
  assert.deepEqual(s, before); assert.deepEqual(v, raw);
});
test('the first completed organ unfolds Life; senses unfold mobile bodies without advancing a chapter', () => {
  const s = createGame(); act(s,'feed'); act(s,'feed'); assert(act(s,'build',{id:'feeder'}).ok);
  assert.equal(unfoldingState(s,getView(s)).life,false);
  for(let i=0;i<20;i++)step(s,1);
  const v=getView(s), p=progressiveView(s,v);assert.equal(unfoldingState(s,v).life,true);assert.equal(unfoldingState(s,v).operations,false);
  assert(visiblePlanningPlans(s,v).some(p=>p.key==='build:senses'));
  assert.deepEqual(p.lifeRhythm.orders.map(o=>o.kind),[]);
  assert.deepEqual(availableCampaignIds(s,v),['frontiers']);
  const html=campaignStoriesPanel(s,p,{},'legacy');assert.match(html,/What does it mean to live here/);assert.doesNotMatch(html,/campaign-section-nav|Letters across generations|Those who live here/);
  grow(s,'senses');assert.equal(unfoldingState(s,getView(s)).operations,true);assert(visiblePlanningPlans(s,getView(s)).some(p=>p.key==='build:cortex'));
});
test('a reached chapter can inspect full blocked dependencies without exposing Act V', () => {
  const s=createGame();s.campaign.act=4;const v=getView(s), visible=visiblePlanningPlans(s,v);
  assert(visible.some(p=>p.key==='build:ark'));assert(!visible.some(p=>p.act>4));
  const html=planningPanel(s,v,'build:ark');assert.match(html,/data-plan-key="build:carrier_gate"/);assert.doesNotMatch(html,/value="finale:|value="build:void_nursery"/);
  assert(visiblePlanningPlans(s,v,'build:carrier_gate').some(p=>p.key==='build:carrier_gate'));
});
test('completed and paid plans survive a lost prerequisite or an inherited lower chapter', () => {
  const s=createGame();grow(s,'ark');s.projects.push({kind:'research',target:'stellar_navigation'});const v=getView(s);
  assert(visiblePlanningPlans(s,v).some(p=>p.key==='build:ark'));assert(visiblePlanningPlans(s,v).some(p=>p.key==='research:stellar_navigation'));
});
test('only actual campaign lives and retained histories expose their sections; missing selection falls back', () => {
  const s=createGame(), v=getView(s);v.campaignLegacy.records=[{id:'kept'}];v.campaignRivals.lives=[{actorId:'lost'}];v.campaignCrises.history=[{id:'past'}];v.campaignResidents.history=[{id:'kept'}];v.campaignFrontiers.history=[{id:'lost-place'}];
  assert.deepEqual(availableCampaignIds(s,v),['crises','legacy','rivals','frontiers','residents']);
  const first=createGame();grow(first,'feeder');const actual=getView(first);assert.match(campaignStoriesPanel(first,actual,{},'residents'),/aria-label="Places to inhabit"/);
});
test('started plans and configured orders stay visible after their vessel disappears', () => {
  const s=createGame(), v=getView(s);v.experiencePlans.plans=[{goalId:'migration'}];v.lifeRhythm.orders.find(o=>o.kind==='transport').spent=20;v.lifeBody.options[0].installed=true;v.lifeBody.options[0].activeReason='Supporting tissue lost';
  const p=progressiveView(s,v);assert(p.experiencePlans.presets.some(x=>x.id==='migration'));assert(p.lifeRhythm.orders.some(x=>x.kind==='transport'));assert(p.lifeBody.options.some(x=>x.id===v.lifeBody.options[0].id));assert(unfoldingState(s,p).anatomy);
});
test('readable origins keep all four explicit radios, concise summaries and expandable mechanics', () => {
  const html=originPicker('quarry');assert.equal((html.match(/data-origin=/g)||[]).length,4);assert.equal((html.match(/class="origin-summary"/g)||[]).length,4);assert.equal((html.match(/<details class="origin-mechanics">/g)||[]).length,4);
  assert.match(html,/value="quarry" data-origin="quarry" checked/);for(const label of html.match(/<label[^>]*>[\s\S]*?<\/label>/g)||[])assert.doesNotMatch(label,/<details/);
  const app=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8');assert.match(app,/class="origin-footer"[\s\S]*data-ui="begin-life"/);
  const css=fs.readFileSync(new URL('../src/styles.css',import.meta.url),'utf8');assert.match(css,/\.origin-modal\{[^}]*grid-template-rows:minmax\(0,1fr\) auto/);assert.match(css,/\.origin-summary\{[^}]*font:16px/);
});
test('the anatomy scale menu only offers reached scales, and irrelevant orders stay absent', () => {
  const s=createGame();grow(s,'feeder');const p=progressiveView(s,getView(s));
  const body=lifeBodyPanel(s,p);assert.doesNotMatch(body,/Planetary anatomy|Stellar body|body-specialization-/);
  const rhythm=lifeRhythmPanel(s,p);assert.doesNotMatch(rhythm,/available standing order|Automatic shipments/);assert.doesNotMatch(rhythm,/Carry routine supplies|Evacuate a named manifest|Reconstruct damaged ground/);
});

test('first-step hints describe only the present store, growth and feeding',()=>{
 const s=createGame();assert.match(firstGrowthHint(s,getView(s)),/Feed twice to reach 18 biomass/);act(s,'feed');assert.match(firstGrowthHint(s,getView(s)),/Feed once/);act(s,'feed');assert.match(firstGrowthHint(s,getView(s)),/You have enough biomass/);act(s,'build',{id:'feeder'});assert.match(firstGrowthHint(s,getView(s)),/are growing/);
});
test('shipment explanations appear only with an actual multi-location supply network',()=>{
 const s=createGame(),v=getView(s);const early=planningPanel(s,v);assert.doesNotMatch(early,/Automatic shipments/);
 const connected={...v,ownedCount:2,siteRates:{hollow:{connected:true},marsh:{connected:true}}};assert.match(planningPanel(s,connected),/Automatic shipments leave 120 kg here/);
 const disconnected={...connected,siteRates:{hollow:{connected:true},marsh:{connected:false}}};assert.doesNotMatch(planningPanel(s,disconnected),/Automatic shipments/);
});
