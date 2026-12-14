import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, quoteDistributedBody, restoreGame, DISCOVERIES } from '../src/engine.js';
import { settlementBiomassDemand, settlementServiceDemand, settlementHabitatCapacity, settlementSupportFraction, restoreSettlements, settlementTick } from '../src/settlement.js';
import { anatomy, near } from './helpers/mobility-fixture.js';
import { step } from './helpers/story-driver.js';
import { createAccessAgreement } from '../src/governance.js';
const copy = s => structuredClone(s);
const shore = s => s.sites.find(t => t.id === 'cinderbelt');
// Prepared native-accounting scenario, not claimed as an earned campaign.
function ready(count = 100000) {
  const s = createGame('marsh', { initializeMicrobial: false });
  s.campaign.act = 5; s.discoveries = DISCOVERIES.map(d => d.id); s.flags = { encounter: true, echo: true, pactOffered: true };
  s.event = null; s.lifeStory.pending = null; s.paused = false; s.selectedSite = 'cinderbelt';
  Object.assign(shore(s), { owned: true, discovered: true, biomass: 10000, population: 24 });
  anatomy(s, 'cinderbelt', { heart: 1, solar: 2, cortex: 6 });
  Object.assign(s.late.ark, { built: true, capital: 2200, siteId: 'cinderbelt', location: 'cinderbelt', biomass: 1000, passengers: count });
  s.settlements.serial = 1;
  s.settlements.cohorts.push({id:'passenger-1', count, originId:'metropolis', civicId:'directorate', consent:'voluntary',location:'ark',vesselId:'vessel-1',siteId:null,embarkedAt:0,settledAt:null});
  s.sites.find(t => t.id === 'metropolis').population -= count; s.campaign.city.population = s.sites.find(t => t.id === 'metropolis').population;
  return s;
}
function land(s) { const r = act(s, 'settle-passengers'); assert.equal(r.ok, true, r.message); }
const row = s => getView(s).settlements.residentSupport.find(r => r.siteId === 'cinderbelt');

test('ordinary arrival conserves people and pays transport separately from real population-scaled support', () => {
  const s = ready(), before = copy(s.settlements.cohorts[0]), population = shore(s).population + s.late.ark.passengers;
  land(s);
  assert.equal(s.late.ark.biomass,850); assert.equal(s.late.ark.passengers,0); assert.equal(shore(s).population,population);
  assert.equal(s.settlements.programs.length,0); assert.equal(s.settlements.cohorts[0].id,before.id); assert.equal(s.settlements.cohorts[0].consent,before.consent);
  near(settlementServiceDemand(s,shore(s)),2); near(settlementBiomassDemand(s,shore(s)),.1);
  assert.equal(row(s).habitatCapacity,0); assert.equal(row(s).unhousedPopulation,100000); assert.equal(row(s).supportFraction,0);
  const beforeStock=shore(s).biomass, beforeSpent=s.stats.spent; step(s,.25);
  assert.ok(shore(s).biomass<beforeStock); assert.ok(s.stats.spent>beforeSpent);
});

test('supplies alone cannot shelter 100,000 arrivals; unmet housing damages tissue after grace period', () => {
  const s=ready();land(s);shore(s).brownout=60; const health=shore(s).health;
  step(s,.25);
  assert.ok(shore(s).health<health); assert.equal(shore(s).population,100024); assert.equal(s.settlements.cohorts[0].count,100000);
  assert.equal(row(s).suppliedBiomass,.1); assert.equal(row(s).supportFraction,0);
});

test('only completed paid canopy construction provides habitat, which still needs recurring supplies', () => {
  const s=ready();land(s);const bank=shore(s).biomass;
  const r=act(s,'build',{id:'canopy_organ',siteId:'cinderbelt'});assert.equal(r.ok,true,r.message);
  assert.equal(shore(s).biomass,bank-400);assert.equal(settlementHabitatCapacity(s,shore(s)),0);
  const p=s.projects.find(p=>p.kind==='build'&&p.target==='canopy_organ');
  // Advance only this native paid work's final supplied quarter-second.
  assert.ok(p);p.progress=p.duration-.25;step(s,.25);
  assert.equal(shore(s).organs.canopy_organ,1);assert.equal(row(s).habitatCapacity,100000);near(row(s).supportFraction,1);
  shore(s).biomass=0;const rates=getView(s).siteRates.cinderbelt;
  assert.equal(rates.settlementUpkeep,0);assert.equal(settlementSupportFraction(s,shore(s),rates),0);
});

test('capacity scales separately from needs and removal immediately restores genuine strain', () => {
  const s=ready(200000);land(s);anatomy(s,'cinderbelt',{canopy_organ:1});
  near(settlementServiceDemand(s,shore(s)),4);near(settlementBiomassDemand(s,shore(s)),.2);near(row(s).supportFraction,.5);
  anatomy(s,'cinderbelt',{canopy_organ:2});near(row(s).supportFraction,1);
  anatomy(s,'cinderbelt',{canopy_organ:0});shore(s).brownout=60;const health=shore(s).health;step(s,.25);assert.ok(shore(s).health<health);
});

test('legacy and current passenger ledgers reload exactly, acquiring needs without invented funded capacity', () => {
  const s=ready();land(s);s.discoveries=[];const before=copy(s.settlements);
  assert.deepEqual(restoreSettlements(copy(before),s),before);
  const restored=restoreGame(copy(s));assert.deepEqual(restored.settlements,before);
  assert.equal(settlementHabitatCapacity(restored,shore(restored)),0);near(settlementBiomassDemand(restored,shore(restored)),.1);
  anatomy(s,'cinderbelt',{canopy_organ:1});const newSave=restoreGame(copy(s));assert.equal(settlementHabitatCapacity(newSave,shore(newSave)),100000);
});

test('collective construction grants only built capacity; cancellation leaves residents and needs behind', () => {
  const s=ready();createAccessAgreement(s,'directorate',{civicPowersRequestAccess:()=>({broad:true,siteIds:s.sites.filter(t=>t.owner==='directorate').map(t=>t.id)})});s.campaign.factions.directorate.relation=60;s.campaign.factions.directorate.biomass=200;
  const r=act(s,'settlement-start',{partnerId:'directorate'});assert.equal(r.ok,true,r.message);
  const p=s.settlements.programs[0];assert.equal(settlementHabitatCapacity(s,shore(s)),0);
  s.elapsed+=90;settlementTick(s,{siteRates:{cinderbelt:{settlementFactor:1,service:1,settlementUpkeep:.1,maintenanceFactor:1}}},90);
  assert.equal(settlementHabitatCapacity(s,shore(s)),50000);
  const cancel=act(s,'settlement-cancel',{id:p.id});assert.equal(cancel.ok,true,cancel.message);
  assert.equal(settlementHabitatCapacity(s,shore(s)),0);near(settlementBiomassDemand(s,shore(s)),.1);assert.equal(shore(s).population,100024);
  assert.deepEqual(restoreSettlements(copy(s.settlements),s),s.settlements);
});

test('byte-preserved earned old checkpoint migrates and round-trips without changing its passenger ledger', async () => {
  const { readFileSync } = await import('node:fs'); const { gunzipSync } = await import('node:zlib');
  const raw = JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('./fixtures/earned-v023/cooperative-inheritance-latest.json.gz.b64',import.meta.url),'utf8'),'base64')));
  const s=restoreGame(raw), reload=restoreGame(copy(s));
  assert.deepEqual(reload,s); assert.deepEqual(s.settlements,raw.settlements);
});

test('completed collective habitat supports its actual residents but does not mask additional arrivals', () => {
  const s=ready();createAccessAgreement(s,'directorate',{civicPowersRequestAccess:()=>({broad:true,siteIds:s.sites.filter(t=>t.owner==='directorate').map(t=>t.id)})});s.campaign.factions.directorate.relation=60;s.campaign.factions.directorate.biomass=200;
  assert.equal(act(s,'settlement-start',{partnerId:'directorate'}).ok,true);const p=s.settlements.programs[0];
  s.elapsed+=180;settlementTick(s,{siteRates:{cinderbelt:{settlementFactor:1}}},180);assert.equal(p.status,'active');assert.equal(settlementHabitatCapacity(s,shore(s)),100000);
  const supplied={service:1,maintenanceFactor:1,settlementUpkeep:.1};near(settlementSupportFraction(s,shore(s),supplied),1);
  s.elapsed+=120;settlementTick(s,{siteRates:{cinderbelt:supplied}},120);assert.equal(p.sustained,120);
  s.settlements.cohorts.push({...copy(s.settlements.cohorts[0]),id:`passenger-${++s.settlements.serial}`});shore(s).population+=100000;
  near(settlementSupportFraction(s,shore(s),supplied),.5);
  s.elapsed+=.25;settlementTick(s,{siteRates:{cinderbelt:supplied}},.25);near(p.serviceRate,.05);assert.equal(p.sustained,0);
  assert.equal(act(s,'settlement-cancel',{id:p.id}).ok,true);assert.equal(settlementHabitatCapacity(s,shore(s)),0);assert.equal(shore(s).population,200024);
});

test('dormancy counts only awake canopies and cannot hide occupied habitat behind a nursery', () => {
  const s=ready();land(s);anatomy(s,'cinderbelt',{canopy_organ:2,nursery:1});
  const population=shore(s).population, cohorts=copy(s.settlements.cohorts), capital=copy(shore(s).organCosts.canopy_organ);
  assert.equal(act(s,'body-sleep',{siteId:'cinderbelt',organId:'canopy_organ',amount:1}).ok,true);
  assert.equal(shore(s).organs.canopy_organ,2);assert.deepEqual(shore(s).organCosts.canopy_organ,capital);
  assert.equal(row(s).habitatCapacity,100000);near(row(s).supportFraction,1);
  const before=copy(s);const preview=quoteDistributedBody(s,'body-sleep',{siteId:'cinderbelt',organId:'canopy_organ',amount:1});
  assert.equal(preview.ok,false);assert.equal(preview.impact.before.habitatCapacity,100000);assert.equal(preview.impact.after.habitatCapacity,0);assert.equal(preview.impact.after.residentSupportFraction,0);assert.deepEqual(s,before);
  const rejected=act(s,'body-sleep',{siteId:'cinderbelt',organId:'canopy_organ',amount:1});
  assert.equal(rejected.ok,false);assert.match(rejected.message,/occupied habitat|resident life support/);assert.deepEqual(s,before);
  const wake=act(s,'body-wake',{siteId:'cinderbelt',organId:'canopy_organ',amount:1});assert.equal(wake.ok,true,wake.message);
  assert.equal(row(s).habitatCapacity,100000);
  const j=s.distributedBody.jobs.find(j=>j.kind==='wake'&&j.status==='building');assert.ok(j);
  // Final allocated quarter-second of this real paid wake, not free anatomy.
  j.progress=j.duration-.25;step(s,.25);
  assert.equal(j.status,'completed');assert.equal(row(s).habitatCapacity,200000);
  assert.equal(shore(s).population,population);assert.deepEqual(s.settlements.cohorts,cohorts);assert.deepEqual(shore(s).organCosts.canopy_organ,capital);
});

test('arriving at an already sleeping canopy does not invent usable housing', () => {
  const s=ready();anatomy(s,'cinderbelt',{canopy_organ:1,nursery:1});
  const asleep=act(s,'body-sleep',{siteId:'cinderbelt',organId:'canopy_organ',amount:1});assert.equal(asleep.ok,true,asleep.message);
  land(s);assert.equal(shore(s).organs.canopy_organ,1);assert.equal(row(s).habitatCapacity,0);assert.equal(row(s).unhousedPopulation,100000);assert.equal(row(s).supportFraction,0);
});
