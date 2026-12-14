import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { addGroup, loseSiteGroups } from '../src/forces.js';
import { createLifeAccount, recordLifeAccountOutcome, restoreLifeAccount, lifeAccountView, LIFE_ACCOUNT_LIMIT, validateLifeAccountLossReference } from '../src/life-account.js';
import { createHungerIncorporation, hungerIncorporationAction, hungerIncorporationTick, reconcileHungerIncorporationExternalLoss, restoreHungerIncorporation } from '../src/hunger-incorporation.js';
import { createHungerSwarm, hungerSwarmAction, hungerSwarmTick, hungerSwarmWork, hungerSwarmBiomassDemand, restoreHungerSwarm } from '../src/hunger-swarm.js';
import { createHungerDomains, hungerDomainsAction, hungerDomainsTick, hungerDomainsBiomassDemand, hungerDomainsView, restoreHungerDomains } from '../src/hunger-domains.js';
import { createHungerBiosphere } from '../src/hunger-biosphere.js';
import { createDominion, dominionAction, dominionTick, restoreDominion } from '../src/dominion.js';
import { completeCampaignProject } from '../src/campaign.js';
import { recordHarvestOutput } from '../src/harvest-provenance.js';

const at = (s, id) => s.sites.find(t => t.id === id);
const api = { attention: () => 100, usedAttention: () => 0, recordLifeAccountOutcome, validateLifeAccountLossReference, reconcileHungerIncorporationExternalLoss, recordHarvestOutput, note() {} };
function life(id = 'city') {
  const s = createGame('marsh');
  s.lifeAccount = createLifeAccount(s, { legacy: false }); s.hungerIncorporation = createHungerIncorporation(s);
  s.hungerSwarm = createHungerSwarm(s); s.dominion = createDominion(); s.event = null; s.lifeStory.pending = null;
  s.hungerSovereignty.strategy = 'conversion'; s.hungerSovereignty.government = 'unified'; s.campaign.act = 4;
  s.discoveries.push('rooting', 'language', 'planetary_metabolism'); s.selectedSite = id;
  const t = at(s, id); Object.assign(t, { owned: true, discovered: true, owner: null, administration: 'rule', health: 1, biomass: 100000, ruined: false, population: 100, industry: 10 });
  Object.assign(t.organs, { feeder: 2, cortex: 2, nursery: 1 });
  s.forces.occupations.push({ siteId: id, actorId: 'player', previousOwner: 'cities', resistance: 0, establishedAt: s.elapsed });
  const g = addGroup(s, { formId: 'colossus', capital: [450, 450], siteId: id, biomass: 1000 });
  return { s, t, g };
}
function swarmTick(s, dt, a = api) {
  s.elapsed += dt;
  hungerSwarmTick(s, { hungerSwarmRates: Object.fromEntries(hungerSwarmWork(s).map(j => [j.id, { rate: 1 }])), siteRates: Object.fromEntries(s.sites.map(t => [t.id, { maintenanceFactor: 1, hungerSwarmUpkeep: hungerSwarmBiomassDemand(s, t) }])) }, dt, a);
}
function swarmStart(s, kind, a = api) {
  const result = hungerSwarmAction(s, `life-hunger-swarm-${kind}`, { siteId: s.selectedSite, confirm: true }, a);
  assert.equal(result.ok, true, result.message); return s.hungerSwarm.jobs.at(-1);
}
function foothold(s) { const j = swarmStart(s, 'foothold'); swarmTick(s, j.duration); }
function deaths(s) { return lifeAccountView(s).groups[0].metrics.find(m => m.id === 'losses').value; }
function restorePeople(s) {
  assert.deepEqual(restoreLifeAccount(s.lifeAccount, s), s.lifeAccount);
  assert.deepEqual(restoreHungerIncorporation(s.hungerIncorporation, s, api), s.hungerIncorporation);
}
function dominionStart(s) {
  const result = dominionAction(s, 'dominion-consume', { siteId: s.selectedSite, confirm: true }, api);
  assert.equal(result.ok, true, result.message); return s.dominion.jobs.at(-1);
}
function dominionStep(s, dt, a = api) {
  s.elapsed += dt;
  dominionTick(s, { dominionRates: Object.fromEntries(s.dominion.jobs.map(j => [j.id, { rate: 1 }])), siteRates: {} }, dt, a);
}
function domainStep(s, dt, a = api) {
  s.elapsed += dt;
  hungerDomainsTick(s, { hungerDomainsRates: Object.fromEntries(s.hungerDomains.jobs.map(j => [j.id, { rate: 1 }])), siteRates: Object.fromEntries(s.sites.map(t => { const upkeep=hungerDomainsBiomassDemand(s,t); t.biomass-=upkeep*dt;s.stats.spent+=upkeep*dt;return [t.id, { hungerDomainsUpkeep: upkeep, maintenanceFactor: 1, service: 1 }]; })) }, dt, a);
}

test('swarm records candidate census and existing loss owner before reconciling, without double deaths', () => {
  const { s, t } = life(); foothold(s); const j = swarmStart(s, 'assimilate');
  const order = [], a = { ...api, recordLifeAccountOutcome(c, e) { assert.equal(at(c, t.id).population, 0); assert.equal(c.hungerSwarm.losses[0].population, 100); order.push('source'); return recordLifeAccountOutcome(c, e); }, reconcileHungerIncorporationExternalLoss(c, ref, allocations, deps) { assert.equal(c.lifeAccount.receipts.at(-1).sourceId, ref.sourceId); order.push('component'); return reconcileHungerIncorporationExternalLoss(c, ref, allocations, deps); } };
  swarmTick(s, j.duration / 2, a); assert.equal(s.lifeAccount.receipts.length, 0); assert.equal(t.population, 100);
  swarmTick(s, j.duration / 2, a); assert.deepEqual(order, ['source', 'component']); assert.equal(t.population, 0); assert.equal(j.status, 'complete');
  assert.equal(s.lifeAccount.receipts[0].legacyLossRef, `swarm:${j.id}`); assert.equal(deaths(s), 100);
  swarmTick(s, 1, a); assert.equal(s.lifeAccount.receipts.length, 1);
  assert.deepEqual(restoreHungerSwarm(s.hungerSwarm, s), s.hungerSwarm); restorePeople(s);
});

test('swarm rejected receipt or reconciliation leaves source census, owner and capital intact and retries', () => {
  for (const failed of ['recordLifeAccountOutcome', 'reconcileHungerIncorporationExternalLoss']) {
    const { s, t } = life(); foothold(s); const j = swarmStart(s, 'assimilate'), lost = s.stats.lost;
    swarmTick(s, j.duration, { ...api, [failed]: () => ({ ok: false, message: 'Blocked source proof' }) });
    assert.equal(t.population, 100); assert.equal(t.industry, 10); assert.equal(j.status, 'building'); assert.equal(j.progress, 0);
    assert.equal(s.hungerSwarm.losses.length, 0); assert.equal(s.lifeAccount.receipts.length, 0); assert.equal(s.stats.lost, lost);
    assert.match(j.reason, /Blocked source proof/); assert.deepEqual(restoreHungerSwarm(s.hungerSwarm, s), s.hungerSwarm);
    swarmTick(s, j.duration); assert.equal(t.population, 0); assert.equal(deaths(s), 100); restorePeople(s);
  }
});

test('deliberate destruction guards pending and living incorporation while an authoritative source reconciliation counts once', () => {
  const { s, t } = life(); foothold(s);
  assert.equal(hungerIncorporationAction(s, 'life-incorporation-incorporate', { siteId: t.id, count: 10, mode: 'forced', confirm: true }, api).ok, true);
  assert.match(hungerSwarmAction(s, 'life-hunger-swarm-assimilate', { siteId: t.id, confirm: true }, api).message, /reserved civilians/);
  assert.match(dominionAction(s, 'dominion-consume', { siteId: t.id, confirm: true }, api).message, /reserved civilians/);
  s.elapsed += 90; hungerIncorporationTick(s, { hungerRates: Object.fromEntries(s.hungerIncorporation.jobs.map(j => [j.id, { rate: 1 }])) }, 90, api);
  assert.equal(s.hungerIncorporation.batches[0].count, 10);
  assert.match(hungerSwarmAction(s, 'life-hunger-swarm-assimilate', { siteId: t.id, confirm: true }, api).message, /reserved civilians/);
  // Bypass only the deliberate-action guard in this source-transaction test;
  // the actual recorder and external cohort reconciliation remain production code.
  const sourceApi = { ...api, hungerIncorporationDestructionReason: () => '' }, j = swarmStart(s, 'assimilate', sourceApi);
  swarmTick(s, j.duration, sourceApi); assert.equal(t.population, 0); assert.equal(deaths(s), 100);
  assert.equal(s.hungerIncorporation.batches[0].count, 0); assert.equal(s.hungerIncorporation.batches[0].lossCause, 'external');
  assert.equal(s.lifeAccount.receipts.length, 2); assert.equal(s.hungerIncorporation.externalLosses[0].allocations[0].people, 10); restorePeople(s);
});

test('Dominion final material, census and receipt are atomic and pending blocked work survives restore', () => {
  const { s, t } = life(), j = dominionStart(s); dominionStep(s, j.duration / 2);
  const before = { population: t.population, biomass: t.biomass, processed: j.processed, gathered: s.stats.gathered, consumed: s.dominion.regions[t.id].consumed };
  dominionStep(s, j.duration / 2, { ...api, recordLifeAccountOutcome: () => ({ ok: false, message: 'Account full' }) });
  assert.deepEqual({ population: t.population, biomass: t.biomass, processed: j.processed, gathered: s.stats.gathered, consumed: s.dominion.regions[t.id].consumed }, before);
  assert.equal(j.progress, j.duration / 2); assert.equal(j.blockedReason, 'Account full'); assert.deepEqual(restoreDominion(s.dominion, s), s.dominion);
  dominionStep(s, j.duration / 2); assert.equal(t.population, 0); assert.equal(t.administration, undefined); assert.equal(s.dominion.jobs.length, 0);
  assert.equal(s.lifeAccount.receipts[0].sourceSystem, 'dominion'); assert.equal(s.lifeAccount.receipts[0].legacyLossRef, null); assert.equal(deaths(s), 100); restorePeople(s);
});

test('full native Account ledger and absent Account block final Dominion destruction without material credit', () => {
  for (const absent of [true, false]) {
    const { s, t } = life(), j = dominionStart(s), biomass = t.biomass;
    if (absent) delete s.lifeAccount;
    else s.lifeAccount.receipts = Array.from({ length: LIFE_ACCOUNT_LIMIT }, (_, i) => ({ sourceSystem: 'fixture', sourceId: `loss-${i}`, eventId: 'deaths', at: 0, siteId: t.id, domainId: null, outcome: 'destroyed', people: 1, coercive: false, legacyLossRef: null }));
    dominionStep(s, j.duration); assert.equal(t.population, 100); assert.equal(t.biomass, biomass); assert.equal(j.progress, 0);
    assert.deepEqual(restoreDominion(s.dominion, s), s.dominion);
    s.lifeAccount = createLifeAccount(s, { legacy: true }); dominionStep(s, j.duration); assert.equal(t.population, 0); restorePeople(s);
  }
});

test('continental remainder casualties use domain owner and block land and material changes with rejected receipt', () => {
  const { s, t, g } = life('foundry'); g.formId = 'warden'; g.capital = Array(80).fill(40);
  s.hungerBiosphere = createHungerBiosphere(s); s.hungerDomains = createHungerDomains(s);
  assert.equal(hungerDomainsAction(s, 'life-hunger-domain-start', { domainId: 'europe', mode: 'harvest', siteId: t.id, groupIds: [g.id], confirm: true }, api).ok, true);
  domainStep(s, 90); domainStep(s, 121); const j = s.hungerDomains.jobs[0]; assert.equal(j.status, 'working');
  const before = structuredClone(s.hungerDomains.domains.europe), biosphere = structuredClone(s.hungerBiosphere), sourcePopulation = t.population;
  domainStep(s, 150, { ...api, recordLifeAccountOutcome: () => ({ ok: false, message: 'Account full' }) });
  assert.deepEqual(s.hungerDomains.domains.europe, before); assert.deepEqual(s.hungerBiosphere, biosphere); assert.equal(j.affectedArea, 0); assert.equal(j.cargo, 0); assert.equal(j.materialConsumed, 0);
  domainStep(s, 150, { ...api, reconcileHungerIncorporationExternalLoss() { assert.fail('A domain remainder is not a gateway-site cohort loss'); } });
  assert.ok(j.residentsLost > 0); assert.equal(t.population, sourcePopulation); assert.equal(deaths(s), j.residentsLost);
  const e = s.lifeAccount.domainLosses[0]; assert.equal(e.domainId, 'europe'); assert.equal(e.siteId, null); assert.equal(e.legacyLossRef, `domain:${j.id}`);
  assert.deepEqual(restoreHungerDomains(s.hungerDomains, s), s.hungerDomains); restorePeople(s);
});

test('city destruction records exact remaining civilians atomically with meal, cohorts and civic state', () => {
  const { s, t } = life('metropolis'), p = { id: 'p-city', kind: 'city', target: 'consumed', siteId: 'marsh' };
  s.settlements.cohorts.push({ id: 'people', count: 20, siteId: t.id, location: 'site' });
  const before = structuredClone(s), failure = completeCampaignProject(s, p, { ...api, recordLifeAccountOutcome: () => ({ ok: false, message: 'Full ledger' }) });
  assert.equal(failure.ok, false); assert.deepEqual(s, before);
  const meal = Math.min(1200, t.feedstock), biomass = at(s, 'marsh').biomass;
  assert.equal(completeCampaignProject(s, p, api).ok, true); assert.equal(t.population, 0); assert.equal(at(s, 'marsh').biomass, biomass + meal);
  assert.equal(s.settlements.cohorts[0].location, 'lost'); assert.equal(s.lifeAccount.receipts[0].sourceSystem, 'campaign'); assert.equal(deaths(s), 100);
  const after = structuredClone(s); assert.equal(completeCampaignProject(s, p, api).ok, true); assert.deepEqual(s, after); restorePeople(s);
});

test('military body and supply kg loss is not invented civilian headcount', () => {
  const { s, t } = life(), population = t.population;
  loseSiteGroups(s, t.id, api); assert.ok(s.stats.lost > 0); assert.equal(t.population, population); assert.equal(s.lifeAccount.receipts.length, 0); assert.equal(deaths(s), 0);
});


test('already empty city destruction creates no invented people receipt and retries without another meal', () => {
  const { s, t } = life('metropolis'), p = { id: 'p-empty-city', kind: 'city', target: 'consumed', siteId: 'marsh' };
  t.population = 0; s.campaign.city.population = 0;
  assert.equal(completeCampaignProject(s, p, api).ok, true); assert.equal(s.lifeAccount.receipts.length, 0);
  const after = structuredClone(s); assert.equal(completeCampaignProject(s, p, api).ok, true); assert.deepEqual(s, after);
});

test('native remainder source executes over8192 casualty transactions without Account growth or loss of reload proof',()=>{
 const {s,t,g}=life('foundry');g.formId='warden';g.capital=Array(80).fill(40);s.hungerBiosphere=createHungerBiosphere(s);s.hungerDomains=createHungerDomains(s);
 // Focused paid source progression, not a fresh campaign: three native fronts
 // establish the actual physical capacity needed by the stress-test tract.
 for(let front=0;front<3;front++){
  const offer=hungerDomainsView(s,api).domains.find(d=>d.id==='europe').offers.find(o=>o.id==='convert');
  const order=hungerDomainsAction(s,'life-hunger-domain-start',{domainId:'europe',mode:'convert',fraction:offer.fraction,siteId:t.id,groupIds:[g.id],confirm:true},api);assert(order.ok,order.message);
  for(let tick=0;tick<10000&&s.hungerDomains.jobs.at(-1).status!=='completed';tick++)domainStep(s,1);
  assert.equal(s.hungerDomains.jobs.at(-1).status,'completed');domainStep(s,1);
 }
 const offer=hungerDomainsView(s,api).domains.find(d=>d.id==='europe').offers.find(o=>o.id==='convert');
 const order=hungerDomainsAction(s,'life-hunger-domain-start',{domainId:'europe',mode:'convert',fraction:offer.fraction,siteId:t.id,groupIds:[g.id],confirm:true},api);assert(order.ok,order.message);
 domainStep(s,90);domainStep(s,s.hungerDomains.jobs.at(-1).durations.foothold);const j=s.hungerDomains.jobs.at(-1);assert.equal(j.status,'working');
 for(let i=0;i<9000;i++)domainStep(s,.01);
 const range=s.lifeAccount.domainLosses.find(a=>a.sourceId===j.id);assert(range.eventCount>8192,JSON.stringify({events:range.eventCount,status:j.status,reason:j.reason,progress:j.workProgress,target:j.targetArea,lost:j.residentsLost}));
 assert.equal(s.lifeAccount.domainLosses.length,4);assert.equal(s.lifeAccount.receipts.length,0);assert.equal(range.people,j.residentsLost);assert.equal(deaths(s),s.hungerDomains.jobs.reduce((n,j)=>n+j.residentsLost,0));assert(j.materialConsumed>0);assert.deepEqual(restoreHungerDomains(s.hungerDomains,s),s.hungerDomains);restorePeople(s);
});
