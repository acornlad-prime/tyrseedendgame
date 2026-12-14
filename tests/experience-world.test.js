import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { createAccessAgreement } from '../src/governance.js';
import { addGroup, groupsAvailable, forcesAction, restoreForces, validateForceReservationLinks } from '../src/forces.js';
import { mobilityAction, mobilityTick, mobilityEcology } from '../src/mobility.js';
import { lifeWorldAction } from '../src/life-world.js';
import { LIFE_DISCOVERIES } from '../src/life-world-content.js';
import { EXPLORATION_APPROACHES as APPROACHES, EXPLORATION_MYSTERIES as MYSTERIES, APPETITE_DILEMMAS as DILEMMAS } from '../src/experience-world-content.js';
import { createExperienceWorld, experienceWorldAction as action, experienceWorldTick as tick, experienceWorldWork as work, experienceWorldProjectReason as reason, experienceWorldEffects as effects, experienceWorldBiomassDemand as demand, experienceWorldProtectedStock as protectedStock, experienceWorldView as view, experienceWorldHistory as history, restoreExperienceWorld } from '../src/experience-world.js';
import { experienceWorldPanel } from '../src/experience-world-ui.js';
const at = (s, id) => s.sites.find(x => x.id === id);
const api = { note() {}, projectReason(s, cost, site) { return site.biomass < cost ? 'Insufficient local material.' : ''; }, command(s, name, p) { return name.startsWith('mobility-') ? mobilityAction(s, name, p, api) : name.startsWith('life-world-') ? lifeWorldAction(s, name, p, api) : { ok: false, message: 'Unsupported command.' }; } };
function fresh(origin = 'hollow') { const s = createGame(origin); s.experienceWorld = createExperienceWorld(s); return s; }
function equip(s, id, biomass = 5000) { const x = at(s, id); x.owned = true; x.discovered = true; x.biomass = biomass; x.organs.senses = 1; x.organs.cortex = 1; x.organs.deepcortex = 1; return x; }
function mature(origin = 'hollow') { const s = fresh(origin); s.campaign.act = 5; for (const d of MYSTERIES) equip(s, d.siteId); s.discoveries = ['language', 'alien_digest', 'mineral_metabolism']; return s; }
function know(s, id) { if (!s.lifeWorld.discoveries.some(r => r.id === id)) s.lifeWorld.discoveries.push({ id, completedAt: s.elapsed }); }
function allKnowledge(s) { for (const d of LIFE_DISCOVERIES) know(s, d.id); }
function treaty(s, id) { s.campaign.factions[id].treaty = true; s.campaign.factions[id].relation = 30; createAccessAgreement(s, id); }
function command(s, name, p) { const r = action(s, name, p, api); assert.equal(r.ok, true, `${name}: ${r.message}`); return r; }
function advance(s, seconds, rate = 1, extra = {}) { for (let i = 0; i < seconds; i++) { s.elapsed++; const f = { experienceWorldRates: Object.fromEntries(work(s).map(j => [j.id, { rate, reason: rate ? '' : 'Waiting for attention' }])), mobilityRates: Object.fromEntries(s.mobility.jobs.map(j => [j.id, { rate }])), ...extra }; mobilityTick(s, f, 1, api); tick(s, f, 1, api); } }
function survey(s, id, approach = 'observe') { const d = MYSTERIES.find(d => d.id === id); if (approach !== 'observe') addGroup(s, { formId: approach === 'scout' ? 'scout' : 'envoy', capital: [approach === 'scout' ? 40 : 60], siteId: d.siteId, biomass: 50 }); if (approach === 'negotiate') treaty(s, d.actorId); command(s, 'life-explore-survey', { id, approach }); advance(s, APPROACHES.find(a => a.id === approach).duration); }
function native(s) { return restoreExperienceWorld(structuredClone(s.experienceWorld), s); }

test('six mysteries have two real readings and three costed distinct approaches; four meals use real sites', () => {
  assert.equal(MYSTERIES.length, 6); assert.equal(APPROACHES.length, 3); assert.equal(DILEMMAS.length, 4);
  for (const d of MYSTERIES) { assert.equal(d.variants.length, 2); assert.notDeepEqual(d.variants[0].solo.effect, d.variants[1].solo.effect); for (const v of d.variants) { assert.deepEqual(Object.keys(v.clues), ['observe', 'scout', 'negotiate']); assert.notDeepEqual(v.solo.effect, v.shared.effect); for (const o of [v.solo, v.shared]) assert.ok(o.cost > 0 && o.duration > 0 && o.upkeep > 0 && LIFE_DISCOVERIES.some(k => k.id === o.knowledge)); } }
  for (const d of DILEMMAS) assert.ok(at(fresh(), d.siteId) && d.stock === 600 && d.cost > 0 && d.upkeep > 0);
});
test('birthplace variations are deterministic, different, hidden until paid evidence, and legacy grants nothing', () => {
  const a = mature('hollow'), b = mature('marsh'); assert.notEqual(a.experienceWorld.mysteries[0].variant, b.experienceWorld.mysteries[0].variant);
  const before = view(a, api).mysteries[0]; assert.equal(before.interpretation, null); assert.deepEqual(before.options, []); assert.equal(before.clues.length, 0);
  a.elapsed = 200; const legacy = restoreExperienceWorld({ money: 9000 }, a, true); assert.deepEqual(legacy.jobs, []); assert.deepEqual(legacy.assets, []); assert.ok(legacy.dilemmas.every(d => d.consume === null)); assert.throws(() => restoreExperienceWorld(undefined, a), /malformed/);
});
test('observe pays exact local reserve, shares work allocation, and opens no free organ or knowledge', () => {
  const s = mature(), site = at(s, 'marsh'), before = site.biomass, knowledge = s.lifeWorld.discoveries.length;
  command(s, 'life-explore-survey', { id: 'double_breath', approach: 'observe' }); assert.equal(site.biomass, before - 24);
  advance(s, 60, 0); assert.equal(work(s)[0].progress, 0); assert.match(work(s)[0].reason, /attention/); advance(s, 60);
  assert.equal(s.experienceWorld.assets.length, 0); assert.equal(s.lifeWorld.discoveries.length, knowledge); assert.ok(view(s, api).mysteries[0].interpretation); assert.deepEqual(native(s), s.experienceWorld);
  assert.equal(action(s, 'life-explore-survey', { id: 'double_breath', approach: 'observe' }, api).ok, false);
});
test('work cannot earn the quantum in which it was created or outrun elapsed paid time', () => {
  const s = mature(); command(s, 'life-explore-survey', { id: 'double_breath', approach: 'observe' }); const j = work(s)[0]; tick(s, { experienceWorldRates: { [j.id]: { rate: 1 } } }, 1000, api); assert.equal(j.progress, 0);
  s.elapsed = 10; tick(s, { experienceWorldRates: { [j.id]: { rate: 1 } } }, 1000, api); assert.equal(j.progress, 10); assert.deepEqual(native(s), s.experienceWorld);
});
test('scout is physically reserved, cannot be moved or reused, then releases after completion', () => {
  const s = mature(), g = addGroup(s, { formId: 'scout', capital: [40], siteId: 'marsh', biomass: 50 }); command(s, 'life-explore-survey', { id: 'double_breath', approach: 'scout' });
  assert.equal(groupsAvailable(s, 'player', 'scout', 'marsh').length, 0); assert.equal(forcesAction(s, 'group-move', { id: g.id, siteId: 'reservoir' }, api).ok, false); assert.equal(s.exposure, 3);
  assert.equal(validateForceReservationLinks(s), true); assert.deepEqual(native(s), s.experienceWorld); s.forces = restoreForces(structuredClone(s.forces), s); assert.equal(validateForceReservationLinks(s), true);
  advance(s, 35); assert.equal(groupsAvailable(s, 'player', 'scout', 'marsh').length, 1); assert.equal(s.forces.reservations.length, 0); allKnowledge(s);
  const option = view(s, api).mysteries[0].options[0]; assert.equal(option.discount, 20); const before = at(s, 'marsh').biomass; command(s, 'life-explore-install', { id: 'double_breath', option: 'solo' }); assert.equal(at(s, 'marsh').biomass, before - option.cost); assert.deepEqual(native(s), s.experienceWorld);
});
test('joint survey transfers only its stated real share, reserves envoy, requires consent, and cannot forge a treaty', () => {
  const s = mature(), d = MYSTERIES[0], site = at(s, d.siteId), bank = s.campaign.factions[d.actorId]; addGroup(s, { formId: 'envoy', capital: [60], siteId: d.siteId });
  assert.equal(action(s, 'life-explore-survey', { id: d.id, approach: 'negotiate' }, api).ok, false); treaty(s, d.actorId); const material = site.biomass, civic = bank.biomass;
  command(s, 'life-explore-survey', { id: d.id, approach: 'negotiate' }); assert.equal(site.biomass, material - 64); assert.equal(bank.biomass, civic + 32); assert.equal(bank.earned, 32);
  advance(s, 25); const j = work(s)[0]; command(s, 'life-explore-cancel', { id: j.id }); assert.equal(j.refund, 16); assert.equal(bank.biomass, civic + 32); assert.equal(s.forces.reservations.length, 0); assert.deepEqual(native(s), s.experienceWorld);
});
test('observation alone cannot buy shared consent, and existing paid knowledge is still required', () => {
  const s = mature(); survey(s, 'double_breath'); assert.equal(action(s, 'life-explore-install', { id: 'double_breath', option: 'solo' }, api).ok, false); allKnowledge(s); treaty(s, 'renewal');
  assert.equal(action(s, 'life-explore-install', { id: 'double_breath', option: 'shared' }, api).ok, false); command(s, 'life-explore-install', { id: 'double_breath', option: 'solo' }); advance(s, 70); assert.equal(effects(s, 'marsh').supply, 5); assert.equal(s.exposure, 4); assert.equal(s.experienceWorld.assets.length, 1); assert.deepEqual(native(s), s.experienceWorld);
});
test('both authored variants and all three approaches yield their real reading and distinct paid result', () => {
  for (const origin of ['hollow', 'marsh']) for (const d of MYSTERIES) for (const approach of ['observe', 'scout', 'negotiate']) {
    const s = mature(origin); allKnowledge(s); survey(s, d.id, approach); const row = view(s, api).mysteries.find(x => x.id === d.id); assert.equal(row.clues.length, 1); assert.match(row.clues[0].text, /\S/); const option = approach === 'negotiate' ? 'shared' : 'solo', def = row.options.find(x => x.id === option);
    command(s, 'life-explore-install', { id: d.id, option }); advance(s, def.duration); assert.deepEqual(effects(s, d.siteId), { supply: 0, regen: 0, defense: 0, ...def.effect }); assert.deepEqual(native(s), s.experienceWorld);
  }
});
test('exact source or body loss pauses evidence and does not invent completion', () => {
  const s = mature(), g = addGroup(s, { formId: 'scout', capital: [40], siteId: 'marsh' }); command(s, 'life-explore-survey', { id: 'double_breath', approach: 'scout' }); advance(s, 10); const j = work(s)[0]; s.forces.groups = s.forces.groups.filter(x => x.id !== g.id); advance(s, 100); assert.equal(j.progress, 10); assert.match(reason(s, j, api), /lost/); assert.deepEqual(native(s), s.experienceWorld);
  command(s, 'life-explore-cancel', { id: j.id }); assert.equal(s.forces.reservations.length, 0);
});
test('root loss records local committed loss once and releases reserved bodies without refunds', () => {
  const s = mature(); addGroup(s, { formId: 'scout', capital: [40], siteId: 'marsh' }); command(s, 'life-explore-survey', { id: 'double_breath', approach: 'scout' }); advance(s, 10); at(s, 'marsh').owned = false; advance(s, 2);
  assert.equal(s.experienceWorld.jobs[0].status, 'lost'); assert.equal(s.stats.lost, 42); assert.equal(s.forces.reservations.length, 0); assert.equal(s.stats.recovered, 0); assert.deepEqual(native(s), s.experienceWorld);
});
test('shared service suspends on treaty or institution loss and never borrows civic maintenance capital', () => {
  const s = mature(); allKnowledge(s); survey(s, 'double_breath', 'negotiate'); command(s, 'life-explore-install', { id: 'double_breath', option: 'shared' }); advance(s, 75); const asset = s.experienceWorld.assets[0], bank = s.campaign.factions.renewal, civic = bank.biomass;
  at(s, 'marsh').biomass = 0; advance(s, 1); assert.equal(asset.status, 'suspended'); assert.equal(bank.biomass, civic); assert.deepEqual(effects(s, 'marsh'), { supply: 0, regen: 0, defense: 0 });
  at(s, 'marsh').biomass = 100; advance(s, 1); assert.equal(asset.status, 'active'); bank.treaty = false; assert.equal(effects(s, 'marsh').supply, 0); advance(s, 1); assert.equal(demand(s, 'marsh'), 0); assert.deepEqual(native(s), s.experienceWorld);
});
test('engine-prepaid maintenance is credited once and zero allocation suspends service', () => {
  const s = mature(); allKnowledge(s); command(s, 'life-explore-preserve', { id: 'reed_meal' }); advance(s, 80); const site = at(s, 'marsh'), asset = s.experienceWorld.assets[0]; assert.equal(asset.upkeepPaid, 0);
  const before = site.biomass; advance(s, 1, 1, { siteRates: { marsh: { experienceWorldUpkeep: .035 } } }); assert.equal(site.biomass, before); assert.equal(asset.upkeepPaid, .035); assert.equal(asset.serviceSeconds, 1);
  advance(s, 1, 1, { siteRates: { marsh: { experienceWorldUpkeep: 0 } } }); assert.equal(asset.status, 'suspended'); assert.equal(asset.upkeepPaid, .035); assert.deepEqual(native(s), s.experienceWorld);
});
test('four preserved sources require real existing stock and protect a derived floor without moving matter', () => {
  for (const d of DILEMMAS) { const s = mature(); allKnowledge(s); const site = at(s, d.siteId), before = site.feedstock; command(s, 'life-explore-preserve', { id: d.id }); assert.equal(site.feedstock, before); assert.equal(protectedStock(s, site), 600); assert.equal(effects(s, site).supply, 0); advance(s, d.duration); assert.deepEqual(effects(s, site), { supply: 0, regen: 0, defense: 0, ...d.effect }); assert.equal(site.feedstock, before); assert.deepEqual(native(s), s.experienceWorld); }
});
test('preserve has no free reward, cannot duplicate a source, and cancelled work releases the floor', () => {
  const s = mature(); allKnowledge(s); const site = at(s, 'marsh'); site.biomass = 99; assert.equal(action(s, 'life-explore-preserve', { id: 'reed_meal' }, api).ok, false); site.biomass = 100; site.feedstock = 599; assert.equal(action(s, 'life-explore-preserve', { id: 'reed_meal' }, api).ok, false);
  site.feedstock = 600; command(s, 'life-explore-preserve', { id: 'reed_meal' }); assert.equal(site.biomass, 0); assert.equal(action(s, 'life-explore-preserve', { id: 'reed_meal' }, api).ok, false); advance(s, 40); command(s, 'life-explore-cancel', { id: work(s)[0].id }); assert.equal(site.biomass, 50); assert.equal(protectedStock(s, site), 0); assert.deepEqual(native(s), s.experienceWorld);
});
test('finite meals use the real ordinary stripping receipt, amount, timing, ecological damage, and harvest tags', () => {
  for (const d of DILEMMAS) { const s = mature(); s.campaign.policies.feed = 'consume'; const site = at(s, d.siteId), stock = site.feedstock, material = site.biomass; command(s, 'life-explore-consume', { id: d.id });
    assert.equal(site.feedstock, stock - 600); assert.equal(site.biomass, material - 30); assert.equal(s.experienceWorld.jobs.length, 0); assert.equal(s.mobility.jobs.length, 1); assert.deepEqual(native(s), s.experienceWorld); advance(s, 120);
    assert.equal(site.biomass, material - 30 + 480); assert.equal(s.mobility.stripped[d.siteId].consumed, 600); assert.equal(s.mobility.stripped[d.siteId].yielded, 480); assert.equal(s.fleet.harvestReserves[d.siteId].lots.reduce((n, l) => n + l.amount, 0), 480); assert.ok(mobilityEcology(s, site).regenFactor < 1); assert.equal(s.experienceWorld.dilemmas.find(r => r.id === d.id).consume.status, 'complete'); assert.equal(action(s, 'life-explore-consume', { id: d.id }, api).ok, false); assert.deepEqual(native(s), s.experienceWorld);
  }
});
test('preserved services stop before stripping and become permanently lost only when ground is actually processed', () => {
  const s = mature(); allKnowledge(s); command(s, 'life-explore-preserve', { id: 'reed_meal' }); advance(s, 80); assert.equal(effects(s, 'marsh').supply, 2); const a = s.experienceWorld.assets[0]; s.campaign.policies.feed = 'consume'; command(s, 'life-explore-consume', { id: 'reed_meal' }); assert.equal(effects(s, 'marsh').supply, 0); assert.equal(demand(s, 'marsh'), 0); advance(s, 1); assert.equal(a.status, 'lost'); assert.equal(s.stats.lost, 100); advance(s, 10); assert.equal(s.stats.lost, 100); assert.equal(protectedStock(s, 'marsh'), 0); assert.deepEqual(native(s), s.experienceWorld);
});
test('explicit non-strip depletion destroys a preserved source and ordinary regrowth cannot recreate it', () => {
  const s = mature(); allKnowledge(s); command(s, 'life-explore-preserve', { id: 'reed_meal' }); advance(s, 80); at(s, 'marsh').feedstock = 500; assert.equal(effects(s, 'marsh').supply, 0); advance(s, 1); assert.equal(s.experienceWorld.assets[0].status, 'lost'); at(s, 'marsh').feedstock = 1000; advance(s, 1); assert.equal(effects(s, 'marsh').supply, 0); assert.equal(protectedStock(s, 'marsh'), 0); assert.deepEqual(native(s), s.experienceWorld);
});
test('interrupted ordinary meal yields only actual processed stock and preserves its lasting damage', () => {
  const s = mature(); s.campaign.policies.feed = 'consume'; command(s, 'life-explore-consume', { id: 'reed_meal' }); advance(s, 30); const j = s.mobility.jobs[0]; assert.equal(mobilityAction(s, 'mobility-cancel', { id: j.id }, api).ok, true); advance(s, 1); const r = s.experienceWorld.dilemmas[0].consume; assert.equal(r.status, 'interrupted'); assert.equal(r.processed, 150); assert.equal(r.yielded, 120); assert.equal(s.mobility.stripped.marsh.consumed, 150); assert.deepEqual(native(s), s.experienceWorld);
});
test('inhabited, industrial, daughter-controlled and unlicensed sources cannot be silently eaten', () => {
  for (const modify of [(s, p) => p.population = 1, (s, p) => p.industry = 1, (s, p) => p.owner = 'sibling', (s, p) => p.owner = 'renewal']) { const s = mature(); s.campaign.policies.feed = 'consume'; modify(s, at(s, 'marsh')); const before = at(s, 'marsh').biomass; assert.equal(action(s, 'life-explore-consume', { id: 'reed_meal' }, api).ok, false); assert.equal(at(s, 'marsh').biomass, before); assert.equal(s.mobility.jobs.length, 0); }
});
test('world study lead dispatches the existing paid knowledge command, never mints a discovery', () => {
  const s = mature(); equip(s, 'hollow'); survey(s, 'double_breath'); const before = at(s, 'marsh').biomass; command(s, 'life-explore-study', { id: 'double_breath', knowledge: 'osmotic_memory' }); assert.equal(s.lifeWorld.jobs.at(-1).target, 'osmotic_memory'); assert.equal(at(s, 'marsh').biomass, before - 75); assert.equal(s.lifeWorld.discoveries.length, 0);
  assert.equal(action(s, 'life-explore-study', { id: 'double_breath', knowledge: 'open_inheritance' }, api).ok, false);
});
test('native restoration rejects forged costs, variants, history, rewards, missing evidence and reservations', () => {
  const s = mature(); allKnowledge(s); survey(s, 'double_breath'); command(s, 'life-explore-install', { id: 'double_breath', option: 'solo' }); advance(s, 70); const clean = structuredClone(s.experienceWorld);
  for (const tamper of [m => m.extraBank = 9000, m => m.mysteries[0].variant = 1, m => m.serial = 0, m => m.jobs[0].cost = 0, m => m.jobs[0].progress = NaN, m => m.jobs[0].attention = 0, m => m.jobs[1].discount = 20, m => m.jobs[1].actorId = 'renewal', m => m.jobs[1].startedAt = 0, m => m.assets[0].upkeepPaid = 500, m => m.assets.push(structuredClone(m.assets[0])), m => m.jobs[0].status = 'cancelled']) { const raw = structuredClone(clean); tamper(raw); assert.throws(() => restoreExperienceWorld(raw, s), /malformed/); }
  const t = mature(); addGroup(t, { formId: 'scout', capital: [40], siteId: 'marsh' }); command(t, 'life-explore-survey', { id: 'double_breath', approach: 'scout' }); const live = structuredClone(t.experienceWorld); t.forces.reservations = []; assert.throws(() => restoreExperienceWorld(live, t), /malformed/);
});
test('UI has escaped ordinary payloads, real costs, hidden uncertainty, source floors and consequences', () => {
  const s = mature(); at(s, 'marsh').name = '<script>bad()</script>'; const m = view(s, api), html = experienceWorldPanel(s, { experienceWorld: m }); assert.ok(!html.includes('<script>')); assert.match(html, /&lt;script&gt;/); assert.match(html, /data-action="life-explore-survey"/); assert.match(html, /data-life-payload="\{&quot;id&quot;/); assert.match(html, /600/); assert.match(html, /480/); assert.match(html, /disabled title=/); assert.match(html, /pay for the survey before learning/); assert.ok(!html.includes('A buried breathing lattice'));
});


test('a meal cancelled before processing preserves real matter and can restore the paid service floor', () => {
  const s = mature(); allKnowledge(s); command(s, 'life-explore-preserve', { id: 'reed_meal' }); advance(s, 80); const stock = at(s, 'marsh').feedstock;
  s.campaign.policies.feed = 'consume'; command(s, 'life-explore-consume', { id: 'reed_meal' }); assert.equal(protectedStock(s, 'marsh'), 0);
  assert.equal(mobilityAction(s, 'mobility-cancel', { id: s.mobility.jobs[0].id }, api).ok, true); s.campaign.policies.feed = 'mixed'; advance(s, 1);
  assert.equal(at(s, 'marsh').feedstock, stock); assert.equal(protectedStock(s, 'marsh'), 600); assert.equal(effects(s, 'marsh').supply, 2); assert.equal(s.experienceWorld.assets[0].status, 'active'); assert.deepEqual(native(s), s.experienceWorld);
});
test('nonfinite meal output and completion without elapsed processing or real source damage are rejected', () => {
  const s = mature(); s.campaign.policies.feed = 'consume'; command(s, 'life-explore-consume', { id: 'reed_meal' }); advance(s, 1); const clean = structuredClone(s.experienceWorld);
  for (const tamper of [r => r.yielded = NaN, r => r.yielded = Infinity, r => r.stock = 1000, r => r.fee = 0, r => r.baselineConsumed = -1, r => { r.processed = 600; r.yielded = 480; }, r => { r.status = 'complete'; r.endedAt = s.elapsed; }]) { const raw = structuredClone(clean); tamper(raw.dilemmas[0].consume); assert.throws(() => restoreExperienceWorld(raw, s), /malformed/); }
});
test('ending callbacks include only actual completed evidence and truthfully report service suspension and consumed matter', () => {
  const s = mature(); assert.deepEqual(history(s), []); command(s, 'life-explore-survey', { id: 'double_breath', approach: 'observe' }); advance(s, 10); assert.deepEqual(history(s), []); advance(s, 50); assert.match(history(s)[0], /24 actual local biomass/);
  allKnowledge(s); command(s, 'life-explore-preserve', { id: 'reed_meal' }); advance(s, 80); assert.ok(history(s).some(x => /maintained service remained available/.test(x)));
  s.campaign.policies.feed = 'consume'; assert.ok(history(s).some(x => /service was suspended/.test(x))); command(s, 'life-explore-consume', { id: 'reed_meal' }); advance(s, 30); assert.ok(history(s).some(x => /120 actual biomass from 150 finite feedstock/.test(x))); assert.ok(history(s).some(x => /installation was later lost/.test(x)));
});
