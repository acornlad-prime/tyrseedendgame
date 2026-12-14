// Prepared local bodies and civic access isolate existing construction and food
// accounting. They are boundary fixtures, not an earned campaign walkthrough.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, step, getView, ORGANS } from '../src/engine.js';
import { createAccessAgreement } from '../src/governance.js';
import { regionalDevelopmentView, regionalDevelopmentAction, regionalDevelopmentTick,
  baseRegionalDevelopmentEffects, regionalDevelopmentEffects } from '../src/regional-development.js';
import { createLivingPlanet, livingPlanetAction, livingPlanetPreflight, livingPlanetApply,
  livingPlanetTick, livingPlanetView, restoreLivingPlanet, livingPlanetHeldMaterial,
  livingPlanetFreight } from '../src/living-planet.js';
import { livingPlanetPanel } from '../src/living-planet-ui.js';
import { EARTH_SITES } from '../src/earth-setting.js';
const at = (s, id) => s.sites.find(t => t.id === id);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);
const native = {
  baseRegionalDevelopmentEffects,
  regionalDevelopmentView: s => regionalDevelopmentView(s),
  command: (s, action, payload) => regionalDevelopmentAction(s, action, payload),
};
function ready(siteId = 'metropolis') {
  const s = createGame('marsh', { initializeMicrobial: false }); s.campaign.act = 4;
  s.event = null; s.lifeStory.pending = null; s.paused = false; s.selectedSite = siteId;
  for (const t of s.sites.filter(t => EARTH_SITES[t.id])) Object.assign(t, { discovered: true, owned: true, health: 1, biomass: 3000, reserve: 100, administration: 'negotiated' });
  for (const [id, bank] of Object.entries(s.campaign.factions)) {
    bank.relation = 80; bank.biomass = 3000; createAccessAgreement(s, id, { civicPowersRequestAccess: () => ({ broad: true, siteIds: s.sites.filter(t => t.owner === id).map(t => t.id) }) });
  }
  s.livingPlanet = createLivingPlanet(s); return s;
}
function action(s, name, payload = {}, api = native) {
  const r = livingPlanetAction(s, `life-planet-${name}`, { siteId: s.selectedSite, ...payload }, api);
  assert.equal(r?.ok, true, r?.message); return r;
}
function tick(s, api = native, seconds = 60) { s.elapsed += seconds; livingPlanetTick(s, {}, seconds, api); }
function complete(s, p) {
  // Work is supplied by the existing regional allocator, never the standing plan.
  regionalDevelopmentTick(s, { regionalDevelopmentRates: { [p.id]: { rate: 1 } }, siteRates: {} }, p.duration);
  assert.equal(p.status, 'active');
}
const roundTrip = s => assert.deepEqual(restoreLivingPlanet(structuredClone(s.livingPlanet), s), s.livingPlanet);

test('a standing repair spends actual native shares only on start, then requires allocated work for real repair', () => {
  const s = ready(), t = at(s, 'metropolis'), r = s.regionalDevelopment.regions[t.id], bank = s.campaign.factions[t.owner];
  r.infrastructure = .4; const body = t.biomass, civic = bank.biomass, gathered = s.totalGathered;
  action(s, 'plan', { projectId: 'reconstruct' });
  assert.equal(t.biomass, body); assert.equal(bank.biomass, civic); assert.equal(s.regionalDevelopment.projects.length, 0);
  tick(s); const p = s.regionalDevelopment.projects[0], plan = s.livingPlanet.settlements[t.id].standingPlan;
  assert.deepEqual(p.paid, { player: 180, institution: 80, playerRefund: 0, institutionRefund: 0 });
  close(t.biomass, body - 180); close(bank.biomass, civic - 80); close(r.infrastructure, .4);
  assert.equal(p.progress, 0); assert.deepEqual(plan.receiptIds, [p.id]); assert.equal(plan.enabled, false);
  tick(s); assert.equal(s.regionalDevelopment.projects.length, 1); assert.equal(p.progress, 0);
  complete(s, p); close(r.infrastructure, .75); assert.equal(s.totalGathered, gathered); roundTrip(s);
});

test('a paid alternative raises actual water service only after its native work and retains continuing consent', () => {
  const s = ready(), t = at(s, 'metropolis'), before = regionalDevelopmentEffects(s, t).water;
  action(s, 'plan', { projectId: 'civic_catchments' }); tick(s);
  const p = s.regionalDevelopment.projects[0]; assert.equal(p.kind, 'civic_catchments'); assert.equal(p.partnerId, t.owner);
  close(regionalDevelopmentEffects(s, t).water, before); complete(s, p);
  assert.ok(regionalDevelopmentEffects(s, t).water > before);
  s.campaign.factions[t.owner].relation = 0;
  close(regionalDevelopmentEffects(s, t).water, before);
  assert.equal(livingPlanetView(s, native).regions.find(r => r.siteId === t.id).alternatives.find(a => a.id === p.kind).effective, false); roundTrip(s);
});

test('three-start repair allowance respects local construction capacity, cancellation does not refill its gross ceiling', () => {
  const s = ready(), r = s.regionalDevelopment.regions.metropolis; r.infrastructure = .3;
  action(s, 'plan', { projectId: 'reconstruct', maxStarts: 3 }); tick(s);
  const plan = s.livingPlanet.settlements.metropolis.standingPlan, first = s.regionalDevelopment.projects[0];
  tick(s); assert.equal(s.regionalDevelopment.projects.length, 1); assert.match(plan.lastReason, /already|Finish/);
  assert.equal(regionalDevelopmentAction(s, 'regional-development-cancel', { id: first.id }).ok, true);
  tick(s); assert.equal(s.regionalDevelopment.projects.length, 2); close(plan.spentPlayer, 360); close(plan.spentCivic, 160);
  const second = s.regionalDevelopment.projects[1]; complete(s, second); tick(s);
  assert.equal(s.regionalDevelopment.projects.length, 3); assert.equal(plan.enabled, false);
  close(plan.spentPlayer, 540); close(plan.spentCivic, 240); assert.equal(first.paid.playerRefund, 180);
  complete(s, s.regionalDevelopment.projects[2]); tick(s); assert.equal(s.regionalDevelopment.projects.length, 3); roundTrip(s);
});

test('stopping a standing plan leaves already funded projects and their money with the native owner', () => {
  const s = ready(); s.regionalDevelopment.regions.metropolis.infrastructure = .3;
  action(s, 'plan', { projectId: 'reconstruct', maxStarts: 3 }); tick(s);
  const p = s.regionalDevelopment.projects[0], costs = structuredClone(p.paid), body = at(s, 'metropolis').biomass;
  action(s, 'plan-stop'); complete(s, p); tick(s);
  assert.equal(s.regionalDevelopment.projects.length, 1); assert.deepEqual(p.paid, costs); close(at(s, 'metropolis').biomass, body); roundTrip(s);
});

test('standing starts preserve actual local and civic floors and pause for current capacity and command guards', () => {
  const s = ready(), t = at(s, 'metropolis'), bank = s.campaign.factions[t.owner]; s.regionalDevelopment.regions[t.id].infrastructure = .5;
  action(s, 'plan', { projectId: 'reconstruct' }); const plan = s.livingPlanet.settlements[t.id].standingPlan;
  t.biomass = 279; tick(s); assert.equal(s.regionalDevelopment.projects.length, 0); assert.match(plan.lastReason, /local reserve/);
  t.biomass = 280; bank.biomass = 239; tick(s); assert.equal(s.regionalDevelopment.projects.length, 0); assert.match(plan.lastReason, /160 kg/);
  bank.biomass = 240;
  const attentionApi = { ...native, regionalDevelopmentView: s => regionalDevelopmentView(s, { attention: () => 0, usedAttention: () => 0 }) };
  tick(s, attentionApi); assert.equal(s.regionalDevelopment.projects.length, 0); assert.match(plan.lastReason, /attention/);
  tick(s, { ...native, command: () => ({ ok: false, message: 'A current story promise forbids this start.' }) });
  assert.equal(s.regionalDevelopment.projects.length, 0); assert.match(plan.lastReason, /story promise/);
  tick(s); assert.equal(s.regionalDevelopment.projects.length, 1); close(t.biomass, 100); close(bank.biomass, 160); roundTrip(s);
});

test('withdrawn access pauses spending and changed original civic ownership stops standing authority', () => {
  const s = ready(), t = at(s, 'metropolis'); s.regionalDevelopment.regions[t.id].infrastructure = .5;
  action(s, 'plan', { projectId: 'reconstruct' }); const p = s.livingPlanet.settlements[t.id].standingPlan;
  const money = t.biomass; s.campaign.factions[t.owner].relation = 0; tick(s);
  assert.equal(p.enabled, true); assert.equal(s.regionalDevelopment.projects.length, 0); close(t.biomass, money);
  t.owner = 'renewal'; tick(s); assert.equal(p.enabled, false); assert.equal(s.regionalDevelopment.projects.length, 0); close(t.biomass, money); roundTrip(s);
});

test('ration policy spends one actual civic buffer and preserves food requirements while changing actual coverage', () => {
  const a = ready(), t = at(a, 'metropolis'); t.population = 100;
  Object.assign(a.regionalDevelopment.regions.granary, { infrastructure: .05, ecology: .05 });
  const baseFood = baseRegionalDevelopmentEffects(a, t).food, allocation = 60 * (1 - baseFood);
  action(a, 'provision', { amount: allocation }); const b = structuredClone(a);
  action(b, 'ration', { policy: 'reserve' });
  const treasury = a.campaign.factions[t.owner].biomass, body = t.biomass;
  tick(a); tick(b);
  const ca = a.livingPlanet.settlements[t.id], cb = b.livingPlanet.settlements[t.id];
  close(ca.lastCycle.foodNeedKg, 60); close(cb.lastCycle.foodNeedKg, 60);
  close(ca.provisionSpent, allocation); close(cb.provisionSpent, allocation / 2); close(cb.provisionStock, allocation / 2);
  close(ca.lastCycle.foodCoverage, 1); close(cb.lastCycle.foodCoverage, baseFood + allocation / 120);
  close(livingPlanetHeldMaterial(b) + cb.provisionSpent, allocation); close(b.campaign.factions[t.owner].biomass, treasury); close(at(b, t.id).biomass, body);
  assert.ok(regionalDevelopmentEffects(a, t.id).food > regionalDevelopmentEffects(b, t.id).food);
  tick(b); close(cb.provisionStock, allocation / 4); close(cb.provisionSpent, allocation * .75); roundTrip(a); roundTrip(b);
});

test('legacy plan labels migrate without spending permission; malformed current authorizations cannot load', () => {
  const s = ready(), old = structuredClone(s.livingPlanet); old.version = 1; old.settlements.metropolis.plannedAlternative = 'reconstruct';
  for (const c of Object.values(old.settlements)) for (const k of ['rationPolicy', 'rationOwnerId', 'standingPlan']) delete c[k];
  const migrated = restoreLivingPlanet(old, s); assert.equal(migrated.version, 2); assert.equal(migrated.settlements.metropolis.standingPlan, null);
  s.livingPlanet = migrated; tick(s); assert.equal(s.regionalDevelopment.projects.length, 0);
  s.regionalDevelopment.regions.metropolis.infrastructure = .5; action(s, 'plan', { projectId: 'reconstruct' }); tick(s); roundTrip(s);
  for (const corrupt of [p => p.playerBudget++, p => p.spentCivic++, p => p.receiptIds[0] = 'regional-fake', p => p.ownerId = 'renewal', p => p.extra = true, p => p.enabled = true]) {
    const raw = structuredClone(s.livingPlanet); corrupt(raw.settlements.metropolis.standingPlan); assert.throws(() => restoreLivingPlanet(raw, s), /malformed/);
  }
  const absent = structuredClone(s); absent.regionalDevelopment.projects = []; assert.throws(() => restoreLivingPlanet(s.livingPlanet, absent), /malformed/);
});

test('quotes and selected-place view show ceilings, actual issue policy and stop consequences without mutation', () => {
  const s = ready(); s.regionalDevelopment.regions.metropolis.infrastructure = .5;
  const old = structuredClone(s), q = livingPlanetPreflight(s, 'life-planet-plan', { siteId: 'metropolis', projectId: 'reconstruct', maxStarts: 3 }, native);
  assert.deepEqual(q.quote.planTerms, { maxStarts: 3, playerBudget: 540, civicBudget: 240, playerCost: 180, civicCost: 80, currentReason: '' });
  const v = livingPlanetView(s, native), html = livingPlanetPanel(s, { livingPlanet: v }, {}, 'provisions');
  assert.match(html, /540 kg from this body and 240 kg from its civic partner/); assert.match(html, /Food requirements do not shrink/); assert.match(html, /without cancelling already paid work/);
  assert.deepEqual(s, old); const forged = structuredClone(q.quote); forged.planTerms.playerBudget = 1; assert.equal(livingPlanetApply(s, forged, native).ok, false); assert.deepEqual(s, old);
  action(s, 'plan', { projectId: 'reconstruct', maxStarts: 3 }); assert.match(livingPlanetPanel(s, { livingPlanet: livingPlanetView(s, native) }, {}, 'provisions'), /Stop future project starts/);
});

test('closed civic thresholds at either endpoint stop quotes and continuing freight without losing held material', () => {
  for (const id of ['metropolis', 'granary']) {
    const s = ready(), from = at(s, 'metropolis'); action(s, 'provision', { amount: 100 }); action(s, 'trade', { targetId: 'granary', amount: 40 });
    const rates = { metropolis: { maintenanceFactor: 1 }, granary: { maintenanceFactor: 1 } };
    assert.ok(livingPlanetFreight(s, new Map(), () => 10, rates, 1).length);
    const t = at(s, id); s.civicPowers.charters.push({ id: 'prepared-charter', siteId: id, status: 'active', authority: { owner: t.owner, civicId: t.owner, occupationAt: null }, zones: [{ kind: 'threshold', mode: 'closed' }] });
    assert.match(livingPlanetPreflight(s, 'life-planet-trade', { siteId: from.id, targetId: 'granary', amount: 1 }, native).message, /closed/);
    assert.deepEqual(livingPlanetFreight(s, new Map(), () => 10, rates, 1), []); close(livingPlanetHeldMaterial(s), 100); close(s.livingPlanet.shipments[0].held, 40);
  }
});

test('native engine exposes and dispatches the standing authorization through its existing command guard', () => {
  const s = ready(), t = at(s, 'metropolis'); s.discoveries.push('rooting', 'language');
  for (const [id, count] of Object.entries({ heart: 1, collector: 8, cortex: 3, feeder: 2 })) { t.organs[id] = count; t.organCosts[id] = Array.from({ length: count }, (_, i) => Math.ceil(ORGANS.find(o => o.id === id).cost * 1.25 ** i)); }
  s.regionalDevelopment.regions[t.id].infrastructure = .5; s.flags.echo = true; s.flags.encounter = true;
  const result = act(s, 'life-planet-plan', { siteId: t.id, projectId: 'reconstruct' }); assert.equal(result.ok, true, result.message);
  const quote = getView(s, { includePlanning: false }).livingPlanet; assert.ok(quote.settlementControls.some(c => c.action === 'life-planet-plan-stop'));
  s.elapsed = 59.75; s.livingPlanet.lastTickAt = 59.75; s.livingPlanet.dayProgress = 59.75;
  step(s, .25); assert.equal(s.regionalDevelopment.projects.length, 0); assert.equal(s.event?.id, 'city_crisis');
  assert.match(s.livingPlanet.settlements[t.id].standingPlan.lastReason, /current moment/);
  assert.equal(act(s, 'choice', { id: 'wait' }).ok, true); s.paused = false;
  s.elapsed = 119.75; s.livingPlanet.lastTickAt = 119.75; s.livingPlanet.dayProgress = 59.75;
  step(s, .25); assert.equal(s.regionalDevelopment.projects.length, 1, s.livingPlanet.settlements[t.id].standingPlan.lastReason);
  assert.deepEqual(s.livingPlanet.settlements[t.id].standingPlan.receiptIds, [s.regionalDevelopment.projects[0].id]);
});


test('stopping unused authority requires neither renewed civic trust nor money below a protected reserve', () => {
  const s = ready(), t = at(s, 'metropolis'); action(s, 'plan', { projectId: 'reconstruct', maxStarts: 3 });
  s.campaign.factions[t.owner].relation = 0; t.biomass = 0;
  action(s, 'plan-stop'); assert.equal(s.livingPlanet.settlements[t.id].standingPlan.enabled, false);
  tick(s); assert.equal(s.regionalDevelopment.projects.length, 0); roundTrip(s);
});

test('a former owner cannot transfer its ration rule or spend its retained provision store through a successor', () => {
  const s = ready(), t = at(s, 'metropolis'); action(s, 'provision', { amount: 100 }); action(s, 'ration', { policy: 'reserve' });
  t.owner = 'renewal'; tick(s);
  assert.equal(s.livingPlanet.settlements[t.id].provisionStock, 100); assert.equal(s.livingPlanet.settlements[t.id].provisionSpent, 0);
  assert.equal(livingPlanetView(s, native).regions.find(r => r.siteId === t.id).rationPolicy, 'need'); roundTrip(s);
});

test('reported or unknown selected places do not expose current standing budgets or new spending controls', () => {
  const s = ready(); action(s, 'plan', { projectId: 'reconstruct', maxStarts: 3 });
  for (const selectedDetail of ['report', 'unknown']) {
    const html = livingPlanetPanel(s, { livingPlanet: livingPlanetView(s, native), presentation: { selectedDetail } }, {}, 'provisions');
    assert.doesNotMatch(html, /data-action|540|240|3000/); assert.match(html, /received report/);
  }
});
