import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { addGroup } from '../src/forces.js';
import { campaignFrontiersAction, campaignFrontiersTick, campaignFrontiersProtectedStock, restoreCampaignFrontiers } from '../src/campaign-frontiers.js';
import { recordHarvestOutput } from '../src/harvest-provenance.js';
import { createHungerSwarm, hungerSwarmAction, hungerSwarmTick, hungerSwarmWork, hungerSwarmWorkReason, hungerSwarmEffects, hungerSwarmBiomassDemand, hungerSwarmLandBusy, hungerSwarmReservedFeedstock, hungerSwarmQualification, hungerSwarmView, hungerSwarmHistory, hungerSwarmLostSite, restoreHungerSwarm } from '../src/hunger-swarm.js';
import { hungerSwarmPanel } from '../src/hunger-swarm-ui.js';

const at = (s, id = 'marsh') => s.sites.find(t => t.id === id), clone = x => structuredClone(x);
const api = { attention: () => 100, usedAttention: () => 0, recordHarvestOutput };
function life() {
  const s = createGame('marsh'); if(s.hungerSovereignty)s.hungerSovereignty.strategy='conversion'; s.hungerSwarm = createHungerSwarm(s); s.event = null; s.lifeStory.pending = null; s.campaign.act = 4; s.selectedSite = 'marsh';
  s.discoveries.push('rooting', 'defense');
  for (const id of ['marsh', 'hollow', 'city', 'quarry']) {
    const t = at(s, id); Object.assign(t, { owned: true, discovered: true, owner: null, health: 1, biomass: 10000, ruined: false });
    Object.assign(t.organs, { feeder: 2, cortex: 2, nursery: 1 });
  }
  s.forces.occupations.push({ siteId: 'city', actorId: 'player', previousOwner: 'cities', resistance: 35, establishedAt: s.elapsed });
  addGroup(s, { formId: 'colossus', capital: [450, 450], siteId: 'city', biomass: 100 });
  return s;
}
const native = s => restoreHungerSwarm(clone(s.hungerSwarm), s);
function forecast(s, rate = 1, supplied = true) {
  return { hungerSwarmRates: Object.fromEntries(hungerSwarmWork(s).map(j => [j.id, { rate, reason: rate ? '' : 'Allocation denied' }])), siteRates: Object.fromEntries(s.sites.map(t => [t.id, { maintenanceFactor: supplied ? 1 : 0, hungerSwarmUpkeep: supplied ? hungerSwarmBiomassDemand(s, t) : 0 }])) };
}
function tick(s, dt = 1, rate = 1, supplied = true) {
  const f = forecast(s, rate, supplied);
  for (const t of s.sites) { const cost = f.siteRates[t.id].hungerSwarmUpkeep * dt; t.biomass -= cost; s.stats.spent += cost; }
  s.elapsed += dt; hungerSwarmTick(s, f, dt, api); return f;
}
function start(s, kind, siteId = 'marsh', extra = {}) {
  const result = hungerSwarmAction(s, `life-hunger-swarm-${kind}`, { siteId, ...extra }, api); assert.equal(result.ok, true, result.message); return s.hungerSwarm.jobs.at(-1);
}
function complete(s, kind, siteId = 'marsh', extra = {}) { const j = start(s, kind, siteId, extra); tick(s, j.duration); assert.equal(j.status, 'complete', j.reason); return j; }
const r = (s, id = 'marsh') => s.hungerSwarm.territories.find(x => x.siteId === id);

test('finite conversion reserves once, uses shared work, certifies real local output and preserves residents', () => {
  const s = life(); complete(s, 'foothold', 'city'); const t = at(s, 'city'), population = t.population, industry = t.industry, stock = t.feedstock, before = t.biomass;
  const j = start(s, 'convert', 'city'); assert.equal(t.feedstock, stock - j.stock); assert.equal(t.biomass, before - j.cost); assert.equal(hungerSwarmReservedFeedstock(s, t), j.stock);
  const after = clone(s); assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-convert', { siteId: 'city' }, api).ok, false); assert.deepEqual(s, after);
  tick(s, 30, 0); assert.equal(j.processed, 0); tick(s, 30, .5); assert.equal(j.progress, 15); assert.equal(j.processed, j.stock / 8);
  assert.equal(t.population, population); assert.equal(t.industry, industry); assert.equal(r(s, 'city').convertedStock, j.processed);
  assert.equal(s.fleet.harvestReserves.city.lots.reduce((n, l) => n + l.amount, 0), j.yielded); assert.deepEqual(native(s), s.hungerSwarm);
  tick(s, j.duration); assert.equal(j.status, 'complete'); assert.equal(j.processed, j.stock); assert.equal(hungerSwarmReservedFeedstock(s, t), 0);
  assert.equal(j.yielded, j.stock * .7); assert.equal(t.population, population); assert.deepEqual(native(s), s.hungerSwarm);
});
test('harvest has higher output and no converted terrain or autonomous recurring material', () => {
  const s = life(), t = at(s), before = t.biomass, stock = t.feedstock;
  const j = complete(s, 'harvest'); assert.equal(t.biomass, before - j.cost + j.stock * .85); assert.equal(t.feedstock, stock - j.stock); assert.equal(r(s).converted, 0);
  assert.equal(r(s).harvestStock, j.stock); assert.equal(hungerSwarmEffects(s, t).defense, 0);
  const after = t.biomass; tick(s, 1000); assert.equal(t.biomass, after); assert.deepEqual(native(s), s.hungerSwarm);
});
test('cancel returns only unprocessed stock and unused expense, never reverses prior digestion', () => {
  const s = life(); complete(s, 'foothold'); const t = at(s), initial = t.feedstock, j = start(s, 'convert'); tick(s, j.duration / 2);
  const bank = t.biomass, consumed = j.processed; assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-cancel', { id: j.id }, api).ok, true);
  assert.equal(t.feedstock, initial - consumed); assert.equal(t.biomass, bank + j.cost / 2); assert.equal(r(s).convertedStock, consumed); assert.equal(j.yielded, consumed * .7);
  const after = clone(s); assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-cancel', { id: j.id }, api).ok, false); assert.deepEqual(s, after); assert.deepEqual(native(s), s.hungerSwarm);
});
test('duplicate ticks and missing allocation cannot replay work, output or upkeep service', () => {
  const s = life(); complete(s, 'foothold'); const j = start(s, 'convert'), f = tick(s, 10); const after = clone(s);
  hungerSwarmTick(s, f, 10, api); assert.deepEqual(s, after); s.elapsed += 10; hungerSwarmTick(s, {}, 10, api); assert.equal(j.progress, 10); assert.equal(r(s).status, 'suspended'); assert.deepEqual(native(s), s.hungerSwarm);
});
test('ownership, supplied occupation, actual anatomy, local cost and pending moments gate atomically', () => {
  for (const change of [s => at(s).owned = false, s => at(s).owner = 'sibling', s => at(s).owner = 'cities', s => at(s).health = .2, s => at(s).organs.feeder = 0, s => at(s).organs.cortex = 0, s => at(s).biomass = 0, s => s.event = {}, s => s.ending = {}, s => s.campaign.daughters.push({ id: 'daughter-1', status: 'independent', holdings: ['marsh'] })]) {
    const s = life(); change(s); const before = clone(s); assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-foothold', { siteId: 'marsh' }, api).ok, false); assert.deepEqual(s, before);
  }
  const s = life(); s.forces.groups[0].biomass = 0; assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-foothold', { siteId: 'city' }, api).ok, false);
  s.forces.groups[0].biomass = 1; assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-foothold', { siteId: 'city' }, api).ok, true);
});
test('real occupation collapse stops digestion and loses escrow once instead of refunding the new owner', () => {
  const s = life(); complete(s, 'foothold', 'city'); const j = start(s, 'convert', 'city'); tick(s, 30);
  const amount = j.processed, before = s.stats.lost; at(s, 'city').owner = 'cities'; s.forces.occupations = [];
  tick(s, 5); assert.equal(j.status, 'lost'); assert.equal(j.processed, amount); assert.equal(j.lostStock, j.stock - amount); assert.equal(r(s, 'city').status, 'lost');
  const lost = s.stats.lost; assert.ok(lost > before); tick(s, 20); assert.equal(s.stats.lost, lost); assert.deepEqual(native(s), s.hungerSwarm);
});
test('completed living terrain needs real upkeep and nursery; dormant trait drawbacks remain', () => {
  const s = life(); complete(s, 'foothold'); complete(s, 'convert'); complete(s, 'nursery'); tick(s);
  assert.equal(hungerSwarmEffects(s, 'marsh').creatureMultiplier, 1.25); assert.ok(hungerSwarmEffects(s, 'marsh').defense > 0);
  complete(s, 'evolve', 'marsh', { traitId: 'tidal-fold' }); tick(s); assert.equal(hungerSwarmEffects(s, 'marsh').gatherMultiplier, 1.2);
  const maintenance = hungerSwarmEffects(s, 'marsh').maintenance; tick(s, 20, 1, false);
  assert.equal(r(s).status, 'suspended'); assert.equal(hungerSwarmEffects(s, 'marsh').creatureMultiplier, 1); assert.equal(hungerSwarmEffects(s, 'marsh').gatherMultiplier, 1); assert.equal(hungerSwarmEffects(s, 'marsh').projectMultiplier, .9); assert.equal(hungerSwarmEffects(s, 'marsh').maintenance, maintenance);
  assert.deepEqual(native(s), s.hungerSwarm);
});
test('two local trait slots require distinct actual encounters and paid shedding', () => {
  const s = life(); complete(s, 'foothold'); complete(s, 'convert'); complete(s, 'nursery');
  assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-evolve', { siteId: 'marsh', traitId: 'lamellar-hide' }, api).ok, false);
  complete(s, 'harvest', 'quarry'); complete(s, 'evolve', 'marsh', { traitId: 'tidal-fold' }); complete(s, 'evolve', 'marsh', { traitId: 'lamellar-hide' });
  assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-evolve', { siteId: 'marsh', traitId: 'void-fold' }, api).ok, false);
  complete(s, 'retire', 'marsh', { traitId: 'tidal-fold' }); complete(s, 'evolve', 'marsh', { traitId: 'tidal-fold' }); assert.equal(s.hungerSwarm.traits.filter(t => t.status === 'installed').length, 2); assert.deepEqual(native(s), s.hungerSwarm);
});
test('explicit destructive assimilation records actual people and cohorts; policy and conversion do not', () => {
  const s = life(); complete(s, 'foothold', 'city'); const t = at(s, 'city');
  s.settlements.cohorts.push({ id: 'passenger-1', count: 100, originId: 'city', civicId: 'cities', consent: 'voluntary', location: 'site', siteId: 'city', embarkedAt: 0, settledAt: 0 });
  const population = t.population, before = clone(s); assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-assimilate', { siteId: 'city' }, api).ok, false); assert.deepEqual(s, before);
  const j = start(s, 'assimilate', 'city', { confirm: true }); const bank = t.biomass; tick(s, j.duration / 2); assert.equal(t.population, population); tick(s, j.duration / 2);
  assert.equal(t.population, 0); assert.equal(t.industry, 0); assert.equal(s.settlements.cohorts[0].location, 'lost'); assert.equal(s.hungerSwarm.losses[0].population, population); assert.equal(r(s, 'city').residentsLost, population); assert.ok(t.biomass < bank); assert.equal(j.yielded, 0); assert.deepEqual(native(s), s.hungerSwarm);
  const after = clone(s); assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-assimilate', { siteId: 'city', confirm: true }, api).ok, false); assert.deepEqual(s, after);
});
test('new arrivals interrupt a destructive order and source supply interruption pauses it', () => {
  const s = life(); complete(s, 'foothold', 'city'); const j = start(s, 'assimilate', 'city', { confirm: true });
  s.forces.groups[0].readiness = .2; tick(s, 30); assert.equal(j.progress, 0); s.forces.groups[0].readiness = 1;
  at(s, 'city').population++; assert.match(hungerSwarmWorkReason(s, j, api), /New residents/); tick(s, 30); assert.equal(j.progress, 0); assert.deepEqual(native(s), s.hungerSwarm);
});
test('paid breach records consequential broken promises and does not erase population', () => {
  const s = life(), t = at(s, 'city');
  s.governance.agreements.push({ id: 'agreement-1', kind: 'access', status: 'active', participants: ['player', 'cities'], siteIds: ['city'], history: [], breach: '', asset: null, project: null });
  s.campaign.factions.cities.treaty = true; const population = t.population;
  assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-foothold', { siteId: 'city' }, api).ok, false);
  const j = complete(s, 'breach', 'city', { confirm: true }); assert.equal(s.governance.agreements[0].status, 'breached'); assert.equal(s.campaign.factions.cities.treaty, false); assert.equal(t.population, population); assert.equal(j.protectionIds.length, 1);
  complete(s, 'foothold', 'city'); assert.deepEqual(native(s), s.hungerSwarm);
});
test('qualification is a paid conquered multihabitat loop with no civic consent gates', () => {
  const s = life();
  for (const id of ['marsh', 'hollow', 'city']) { complete(s, 'foothold', id); complete(s, 'convert', id); if (id !== 'city') complete(s, 'nursery', id); }
  complete(s, 'evolve', 'marsh', { traitId: 'tidal-fold' }); tick(s, 120);
  const proof = hungerSwarmQualification(s, forecast(s)); assert.equal(proof.qualified, true, JSON.stringify(proof.proof)); assert.deepEqual(proof.conqueredSiteIds, ['city']); assert.equal(s.governance.agreements.length, 0);
  assert.equal(at(s, 'city').population, 180); assert.deepEqual(native(s), s.hungerSwarm);
  tick(s, 1, 1, false); assert.equal(hungerSwarmQualification(s, forecast(s)).qualified, false);
});
test('ordinary body growth and supplied daughter reintegration are delegated without free transfers', () => {
  const s = life(); complete(s, 'foothold'); complete(s, 'convert'); complete(s, 'nursery'); tick(s);
  const calls = [], stub = { ...api, command: (...args) => { calls.push(args.slice(1)); return { ok: true }; } }, before = clone(s);
  assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-grow', { siteId: 'marsh', id: 'warden' }, stub).ok, true); assert.deepEqual(calls[0], ['creature', { id: 'warden', siteId: 'marsh' }]); assert.deepEqual(s, before);
  assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-reintegrate', { confirm: true, daughterId: 'daughter-1', siteId: 'city', sourceId: 'marsh', groupIds: ['g1'] }, stub).ok, true); assert.equal(calls[1][0], 'daughter-plan'); assert.equal(calls[1][1].kind, 'coerce'); assert.deepEqual(s, before);
});
test('full footprint cannot be converted repeatedly and all site reserves remain local', () => {
  const s = life(); complete(s, 'foothold', 'quarry'); const other = at(s, 'marsh').biomass;
  const j = complete(s, 'convert', 'quarry'); assert.equal(r(s, 'quarry').converted, 1); assert.equal(j.processed, 1800); at(s, 'quarry').feedstock = 100;
  assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-convert', { siteId: 'quarry' }, api).ok, false); assert.equal(at(s, 'marsh').biomass, other); assert.deepEqual(native(s), s.hungerSwarm);
});
test('strict restoration rejects inflated outputs, missing receipts, impossible slots and unknown fields', () => {
  const s = life(); complete(s, 'foothold'); complete(s, 'convert'); complete(s, 'nursery'); complete(s, 'evolve', 'marsh', { traitId: 'tidal-fold' }); tick(s, 10);
  for (const mutate of [x => x.version = 2, x => x.extra = true, x => x.serial++, x => x.jobs[1].yielded++, x => x.jobs[1].processed++, x => x.jobs[1].progress = -1, x => x.jobs[1].cost = 0, x => x.jobs[0].kind = '__proto__', x => x.territories[0].converted = 1, x => x.territories[0].consumedStock++, x => x.territories[0].residentsLost = 1, x => x.traits[0].capital++, x => x.encounters = [], x => x.lastTickAt = s.elapsed + 1, x => x.traits.push(clone(x.traits[0]))]) {
    const raw = clone(s.hungerSwarm); mutate(raw); assert.throws(() => restoreHungerSwarm(raw, s), /malformed/);
  }
  const before = clone(s); assert.deepEqual(restoreHungerSwarm(null, s, true), createHungerSwarm(s)); assert.deepEqual(s, before);
});
test('loss/recolonization is paid, preserves old scars and charges original material once', () => {
  const s = life(); complete(s, 'foothold'); complete(s, 'convert'); complete(s, 'nursery'); complete(s, 'evolve', 'marsh', { traitId: 'tidal-fold' });
  hungerSwarmLostSite(s, 'marsh', api); const lost = s.stats.lost; hungerSwarmLostSite(s, 'marsh', api); assert.equal(s.stats.lost, lost); assert.equal(r(s).status, 'lost'); assert.equal(hungerSwarmEffects(s, 'marsh').defense, 0);
  complete(s, 'foothold'); assert.equal(r(s).nurseryJobId, null); assert.equal(r(s).convertedStock, 1800); assert.deepEqual(native(s), s.hungerSwarm);
});
test('views use native actions, escape text and expose costs, irreversible effects and evidence', () => {
  const s = life(); complete(s, 'foothold'); complete(s, 'convert'); at(s).name = '<script>bad</script>';
  const m = hungerSwarmView(s, api, forecast(s)), html = hungerSwarmPanel(s, { hungerSwarm: m });
  assert.match(html, /life-hunger-swarm-convert/); assert.match(html, /data-life-payload/); assert.match(html, /Irreversible/); assert.ok(!html.includes('<script>')); assert.match(html, /&lt;script&gt;/); assert.ok(hungerSwarmHistory(s).some(x => /finite ground/.test(x)));
  assert.equal(hungerSwarmLandBusy(s, 'marsh'), false); const before = clone(s); assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-__proto__', {}, api).ok, false); assert.deepEqual(s, before);
});


test('a paid breach ends a real preserved frontier with strict native receipts and no capital resurrection', () => {
  const s = life(); s.campaign.policies.feed = 'mixed';
  const frontierApi = { ...api, frontierSpaceReason: () => '' };
  assert.equal(campaignFrontiersAction(s, 'life-frontier-commit', { id: 'glasswater_tides', choiceId: 'reed_lanes' }, frontierApi).ok, true);
  const frontierJob = s.campaignFrontiers.jobs[0]; s.elapsed += frontierJob.duration;
  campaignFrontiersTick(s, { campaignFrontiersRates: { [frontierJob.id]: { rate: 1 } } }, frontierJob.duration, frontierApi);
  assert.equal(campaignFrontiersProtectedStock(s, 'marsh'), 900);
  addGroup(s, { formId: 'colossus', capital: [450], siteId: 'marsh', biomass: 100 });
  const before = s.stats.lost; complete(s, 'breach', 'marsh', { confirm: true });
  assert.equal(campaignFrontiersProtectedStock(s, 'marsh'), 0); assert.equal(s.campaignFrontiers.records.glasswater_tides.status, 'lost'); assert.equal(s.stats.lost, before + frontierJob.cost + 60);
  assert.deepEqual(restoreCampaignFrontiers(clone(s.campaignFrontiers), s), s.campaignFrontiers); assert.deepEqual(native(s), s.hungerSwarm);
  complete(s, 'foothold'); complete(s, 'convert'); assert.equal(s.campaignFrontiers.records.glasswater_tides.status, 'lost');
  assert.deepEqual(restoreCampaignFrontiers(clone(s.campaignFrontiers), s), s.campaignFrontiers);
});

test('a new protection during breach is not swept into the old order and a lost foothold cannot resume after recapture', () => {
  const s = life(); s.governance.agreements.push({ id: 'agreement-1', kind: 'access', status: 'active', participants: ['player', 'cities'], siteIds: ['city'], history: [], breach: '', asset: null, project: null });
  const j = start(s, 'breach', 'city', { confirm: true });
  s.governance.agreements.push({ id: 'agreement-2', kind: 'access', status: 'active', participants: ['player', 'cities'], siteIds: ['city'], history: [], breach: '', asset: null, project: null });
  tick(s, j.duration); assert.equal(j.progress, 0); assert.equal(s.governance.agreements[1].status, 'active');
  assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-cancel', { id: j.id }, api).ok, true);
  assert.equal(hungerSwarmAction(s, 'life-hunger-swarm-foothold', { siteId: 'city' }, api).ok, false);
  complete(s, 'breach', 'city', { confirm: true }); complete(s, 'foothold', 'city'); complete(s, 'convert', 'city');
  s.forces.occupations[0].establishedAt = s.elapsed; tick(s); assert.equal(r(s, 'city').status, 'lost'); assert.equal(hungerSwarmEffects(s, 'city').defense, 0); assert.deepEqual(native(s), s.hungerSwarm);
});
test('unified memory requires a local identity receipt, paid installation, local upkeep and explicit shedding',()=>{const s=life();complete(s,'foothold');complete(s,'convert');complete(s,'nursery');assert.equal(hungerSwarmAction(s,'life-hunger-swarm-evolve',{siteId:'marsh',traitId:'unified-memory'},api).ok,false);s.lifeAccount.receipts.push({sourceSystem:'unification',sourceId:'authored-identity-fixture',eventId:'identity',at:s.elapsed,siteId:'city',domainId:null,outcome:'unified-living',people:1,coercive:false,legacyLossRef:null});assert.equal(hungerSwarmAction(s,'life-hunger-swarm-evolve',{siteId:'marsh',traitId:'unified-memory'},api).ok,false);s.lifeAccount.receipts.at(-1).siteId='marsh';const before=at(s).biomass;const job=complete(s,'evolve','marsh',{traitId:'unified-memory'});assert(at(s).biomass<before-job.cost);tick(s,1);assert.equal(hungerSwarmEffects(s,'marsh').projectMultiplier,1.15);assert.equal(hungerSwarmEffects(s,'marsh').gatherMultiplier,.9);assert(hungerSwarmBiomassDemand(s,'marsh')>=.08);tick(s,1,1,false);assert.equal(hungerSwarmEffects(s,'marsh').projectMultiplier,1);assert.equal(hungerSwarmEffects(s,'marsh').gatherMultiplier,.9);tick(s,1);complete(s,'retire','marsh',{traitId:'unified-memory'});assert.equal(hungerSwarmEffects(s,'marsh').projectMultiplier,1);assert.deepEqual(native(s),s.hungerSwarm);});
