import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, restoreGame } from '../src/engine.js';
import { createEvolutionBody, EVOLUTION_BODY_PATHS, evolutionBodyAction, evolutionBodyTick, evolutionBodyWork, evolutionBodyWorkReason, evolutionBodyEffects, evolutionBodyQuote, evolutionBodyBusy, evolutionBodyView, evolutionBodySenses, evolutionBodyHistory, restoreEvolutionBody } from '../src/evolution-body.js';
import { evolutionBodyPanel } from '../src/evolution-body-ui.js';
import { preparedEvolutionBodyFixture } from '../scripts/helpers/evolution-body-fixture.mjs';

const clone = x => structuredClone(x), at = (s, id = 'marsh') => s.sites.find(x => x.id === id);
const api = { attention: () => 50, usedAttention: () => 0 };
const life = () => preparedEvolutionBodyFixture();
const native = s => restoreEvolutionBody(clone(s.evolutionBody), s);
function start(s, id, siteId = 'marsh', peerId = 'hollow') {
  const r = evolutionBodyAction(s, 'life-evolve-body-start', { id, siteId, peerId }, api); assert.equal(r.ok, true, r.message); return s.evolutionBody.jobs.at(-1);
}
function tick(s, dt = 1, rate = 1) {
  s.elapsed += dt;
  evolutionBodyTick(s, { evolutionBodyRates: Object.fromEntries(evolutionBodyWork(s).map(j => [j.id, { rate, reason: rate < 1 ? 'Local energy limited' : '' }])) }, dt, api);
}
function complete(s, id) { const j = start(s, id); tick(s, j.duration); return s.evolutionBody.bodies.find(b => b.id === j.id); }
function mode(s, b, id) { const r = evolutionBodyAction(s, 'life-evolve-body-mode', { id: b.id, mode: id }, api); assert.equal(r.ok, true, r.message); const j = evolutionBodyWork(s).at(-1); tick(s, j.duration); return j; }
const forecast = s => ({ siteRates: Object.fromEntries(s.sites.filter(x => x.owned).map(x => [x.id, { maintenanceFactor: 1, regen: .8 }])) });

test('three exclusive paths have two substantial, costly and reversible stances each', () => {
  assert.equal(EVOLUTION_BODY_PATHS.length, 3);
  for (const d of EVOLUTION_BODY_PATHS) {
    assert.ok(d.needs.length >= 2 && d.cost > 0 && d.modeCost > 0 && d.duration > 0);
    assert.equal(d.modes.length, 2);
    for (const m of d.modes) { assert.ok(Object.keys(m.effects).length >= 4); assert.ok(m.effects.maintenance > 0); assert.ok(Object.values(m.effects).some(x => x < 1)); }
  }
});
test('every adaptation is actual paid allocated work, preserves organs and supports native receipts', () => {
  for (const d of EVOLUTION_BODY_PATHS) {
    const s = life(), before = at(s).biomass, organs = clone(at(s).organs), residents = at(s).population, j = start(s, d.id);
    assert.equal(at(s).biomass, before - j.cost); assert.equal(s.evolutionBody.bodies.length, 0); assert.equal(evolutionBodyEffects(s, 'marsh').maintenance, 0);
    tick(s, j.duration); const b = s.evolutionBody.bodies[0]; assert.equal(b.status, 'installed'); assert.deepEqual(at(s).organs, organs); assert.equal(at(s).population, residents);
    assert.deepEqual(native(s), s.evolutionBody); assert.equal(evolutionBodyEffects(s, 'marsh').maintenance, d.modes[0].effects.maintenance);
    const capital = b.capital, cost = evolutionBodyQuote(s, d.id, 'marsh', 'mode').cost;
    mode(s, b, d.modes[1].id); assert.equal(b.capital, capital + cost); assert.equal(b.mode, d.modes[1].id); assert.deepEqual(native(s), s.evolutionBody);
    mode(s, b, d.initial); assert.equal(b.mode, d.initial); assert.deepEqual(native(s), s.evolutionBody);
  }
});
test('work advances only by its allocated rate, including partial allocation with a diagnostic', () => {
  const s = life(), j = start(s, 'estuary-skin'); tick(s, 10, 0); assert.equal(j.progress, 0); tick(s, 10, .4); assert.equal(j.progress, 4);
  s.elapsed += 10; evolutionBodyTick(s, {}, 10, api); assert.equal(j.progress, 4); assert.equal(evolutionBodyBusy(s, 'marsh'), true); assert.deepEqual(native(s), s.evolutionBody);
});
test('cancellation returns exactly unused cost to the paying place and never replays', () => {
  const s = life(), before = at(s).biomass, other = at(s, 'hollow').biomass, j = start(s, 'estuary-skin'); tick(s, j.duration / 4);
  assert.equal(evolutionBodyAction(s, 'life-evolve-body-cancel', { id: j.id }, api).ok, true);
  assert.equal(at(s).biomass, before - j.cost / 4); assert.equal(at(s, 'hollow').biomass, other); assert.equal(j.refund, j.cost * .75); assert.equal(s.stats.lost, j.cost / 4);
  const old = clone(s); assert.equal(evolutionBodyAction(s, 'life-evolve-body-cancel', { id: j.id }, api).ok, false); assert.deepEqual(s, old); assert.deepEqual(native(s), s.evolutionBody);
});
test('replacement is exclusive; old capital retires only on completion and costs survive dormancy', () => {
  const s = life(), skin = complete(s, 'estuary-skin'), before = s.stats.lost, j = start(s, 'resonant-bone');
  const dormant = evolutionBodyEffects(s, 'marsh'); assert.equal(dormant.supply, 0); assert.equal(dormant.regeneration, 0); assert.equal(dormant.maintenance, 1.6); assert.equal(dormant.defense, -3); assert.equal(dormant.gatherMultiplier, .65);
  tick(s, j.duration); assert.equal(skin.status, 'replaced'); assert.equal(s.stats.lost, before + skin.capital); assert.equal(s.evolutionBody.bodies.filter(b => b.status === 'installed').length, 1);
  assert.equal(evolutionBodyEffects(s, 'marsh').defense, 10); assert.deepEqual(native(s), s.evolutionBody);
});
test('cancelling replacement restores the previous paid adaptation with its original stance', () => {
  const s = life(), skin = complete(s, 'estuary-skin'), expected = evolutionBodyEffects(s, 'marsh'), j = start(s, 'resonant-bone'); tick(s, 8);
  assert.equal(evolutionBodyAction(s, 'life-evolve-body-cancel', { id: j.id }, api).ok, true); assert.equal(skin.status, 'installed'); assert.deepEqual(evolutionBodyEffects(s, 'marsh'), expected); assert.deepEqual(native(s), s.evolutionBody);
});
test('paid dismantling preserves residents and organs; the expense and retired capital are accounted once', () => {
  const s = life(); at(s).population = 10000; const b = complete(s, 'estuary-skin'), organs = clone(at(s).organs), before = s.stats.lost;
  assert.equal(evolutionBodyAction(s, 'life-evolve-body-remove', { id: b.id }, api).ok, true); const j = evolutionBodyWork(s)[0]; tick(s, j.duration);
  assert.equal(b.status, 'removed'); assert.equal(s.stats.lost, before + b.capital + j.cost); assert.equal(at(s).population, 10000); assert.deepEqual(at(s).organs, organs); assert.equal(evolutionBodyEffects(s, 'marsh').maintenance, 0);
  tick(s, 30); assert.equal(s.stats.lost, before + b.capital + j.cost); assert.equal(evolutionBodyHistory(s).length, 2); assert.deepEqual(native(s), s.evolutionBody);
});
test('actual organs, place, knowledge, authority, attention and local capital gate work atomically', () => {
  for (const change of [s => at(s).organs.feeder = 1, s => at(s).organs.senses = 0, s => s.discoveries = [], s => at(s).biomass = 0, s => at(s).health = .2, s => at(s).owned = false, s => at(s).owner = 'sibling', s => s.event = { id: 'moment' }, s => s.ending = { kind: 'extinction' }, s => s.lifeStory.pending = { id: 'moment' }, s => s.campaign.daughters.push({ id: 'daughter-1', name: 'Iris', status: 'independent', holdings: ['marsh'] })]) {
    const s = life(); change(s); const before = clone(s); assert.equal(evolutionBodyAction(s, 'life-evolve-body-start', { id: 'estuary-skin', siteId: 'marsh' }, api).ok, false); assert.deepEqual(s, before);
  }
  const s = life(), old = clone(s); assert.equal(evolutionBodyAction(s, 'life-evolve-body-start', { id: 'estuary-skin' }, { attention: () => 1, usedAttention: () => 1 }).ok, false); assert.deepEqual(s, old);
  assert.equal(evolutionBodyAction(s, 'life-evolve-body-start', { id: 'estuary-skin', siteId: 'hollow' }, api).ok, false);
});
test('missing and packed organs never work; healing restores maintained actual capability', () => {
  const s = life(); complete(s, 'resonant-bone'); at(s).organs.shell = 1; s.mobility.cargo.push({ organId: 'shell' });
  let e = evolutionBodyEffects(s, 'marsh'); assert.equal(e.defense, 0); assert.equal(e.maintenance, 2); assert.equal(e.gatherMultiplier, .7);
  at(s).organs.shell = 2; at(s).health = .3; assert.equal(evolutionBodyEffects(s, 'marsh').defense, 0); at(s).health = .6; assert.equal(evolutionBodyEffects(s, 'marsh').defense, 10);
});
test('named nerve route requires real two-way healthy installed tissue and continuing transit rights', () => {
  const s = life(), b = complete(s, 'nerve-braid'); assert.equal(b.peerId, 'hollow'); assert.equal(evolutionBodyEffects(s, 'marsh').transport, 5);
  const peer = at(s, 'hollow'); peer.neighbors = []; assert.equal(evolutionBodyEffects(s, 'marsh').transport, 0); assert.match(evolutionBodySenses(s, 'marsh', forecast(s)).description, /two-way/);
  peer.neighbors = ['marsh']; peer.health = .2; assert.equal(evolutionBodyEffects(s, 'marsh').transport, 0); peer.health = 1;
  s.campaign.daughters.push({ id: 'daughter-1', name: 'Iris', holdings: ['hollow'], status: 'independent' }); assert.equal(evolutionBodyEffects(s, 'marsh').transport, 0);
  s.governance.agreements.push({ id: 'agreement-1', kind: 'daughter-compact', participants: ['player', 'daughter-1'], status: 'active', siteIds: ['hollow'], rights: { transit: true } }); assert.equal(evolutionBodyEffects(s, 'marsh').transport, 5);
  s.governance.agreements[0].status = 'terminated'; assert.equal(evolutionBodyEffects(s, 'marsh').transport, 0);
  mode(s, b, 'folded'); assert.equal(evolutionBodyEffects(s, 'marsh').projectMultiplier, 1.1); assert.equal(evolutionBodyEffects(s, 'marsh').transport, 0); assert.deepEqual(native(s), s.evolutionBody);
});
test('broken nerve route can fold locally or be dismantled, but cannot silently choose another heart', () => {
  const s = life(), b = complete(s, 'nerve-braid'); at(s, 'hollow').organs.senses = 0;
  const peer = at(s, 'reservoir'); Object.assign(peer, { owned: true, discovered: true }); peer.organs.heart = peer.organs.senses = 1;
  assert.equal(evolutionBodyEffects(s, 'marsh').transport, 0); assert.equal(b.peerId, 'hollow'); mode(s, b, 'folded'); assert.equal(b.peerId, 'hollow');
  const j = start(s, 'nerve-braid', 'marsh', 'reservoir'); tick(s, j.duration); assert.equal(b.status, 'replaced'); assert.equal(evolutionBodyEffects(s, 'marsh').transport, 5); assert.deepEqual(native(s), s.evolutionBody);
});
function civic(s) {
  at(s).owner = 'cities'; at(s).population = 10000; s.campaign.factions.cities.treaty = true;
  s.governance.agreements.push({ id: 'access', kind: 'access', status: 'active', participants: ['player', 'cities'], siteIds: ['marsh'], rights: { access: true } },
    { id: 'permit', kind: 'land-permission', status: 'active', participants: ['player', 'cities'], siteIds: ['marsh'], rights: { purpose: 'infrastructure' } });
}
test('resident and ongoing dependency costs protect actual people without moving them', () => {
  const s = life(), bare = evolutionBodyQuote(s, 'estuary-skin', 'marsh'); at(s).population = 100000; s.settlements.programs.push({ id: 'homes', siteId: 'marsh', status: 'active' });
  const q = evolutionBodyQuote(s, 'estuary-skin', 'marsh'); assert.ok(q.cost > bare.cost && q.duration > bare.duration && q.energy > bare.energy); assert.equal(q.dependencyIds.length, 1);
  const j = start(s, 'estuary-skin'); assert.equal(evolutionBodyEffects(s, 'marsh').maintenance, 1); tick(s, j.duration); assert.equal(at(s).population, 100000); assert.deepEqual(native(s), s.evolutionBody);
});
test('named civic permission can expire normally, suspends on withdrawal, renews without free capital', () => {
  const s = life(); civic(s); const j = start(s, 'estuary-skin'); s.governance.agreements[1].status = 'completed'; assert.equal(evolutionBodyWorkReason(s, j, api), ''); tick(s, j.duration);
  const b = s.evolutionBody.bodies[0]; s.governance.agreements[1].status = 'terminated'; assert.equal(evolutionBodyEffects(s, 'marsh').regeneration, 0);
  s.governance.agreements.push({ ...clone(s.governance.agreements[1]), id: 'renewed', status: 'active' }); const before = at(s).biomass;
  assert.equal(evolutionBodyAction(s, 'life-evolve-body-renew', { id: b.id }, api).ok, true); assert.equal(at(s).biomass, before); assert.equal(evolutionBodyEffects(s, 'marsh').regeneration, .55); assert.deepEqual(native(s), s.evolutionBody);
});
test('cross-system reshaping is blocked and same-site adaptation jobs cannot overlap', () => {
  for (const add of [s => s.lifeBody.jobs.push({ status: 'building', siteId: 'marsh' }), s => s.projects.push({ kind: 'molt', siteId: 'marsh' }), s => s.regionalMobility.jobs.push({ sourceId: 'marsh' }), s => s.descendants.jobs.push({ siteId: 'marsh' })]) {
    const s = life(); add(s); const old = clone(s); assert.equal(evolutionBodyAction(s, 'life-evolve-body-start', { id: 'estuary-skin' }, api).ok, false); assert.deepEqual(s, old);
  }
  const s = life(); start(s, 'estuary-skin'); const old = clone(s); assert.equal(evolutionBodyAction(s, 'life-evolve-body-start', { id: 'resonant-bone' }, api).ok, false); assert.deepEqual(s, old);
});
test('lost local bodies and unfinished work are charged once; recolonization gives no free restoration', () => {
  const s = life(), b = complete(s, 'estuary-skin'), j = start(s, 'resonant-bone'); at(s).owned = false; at(s).ruined = true;
  tick(s); assert.equal(b.status, 'lost'); assert.equal(j.status, 'lost'); const lost = s.stats.lost; assert.equal(lost, b.capital + j.cost); tick(s, 100); assert.equal(s.stats.lost, lost);
  at(s).owned = true; at(s).ruined = false; tick(s); assert.equal(evolutionBodyEffects(s, 'marsh').supply, 0); assert.equal(evolutionBodyHistory(s)[0].bodyStatus, 'lost'); assert.deepEqual(native(s), s.evolutionBody);
  complete(s, 'estuary-skin'); assert.equal(s.evolutionBody.bodies.length, 2); assert.deepEqual(native(s), s.evolutionBody);
});
test('senses follow actual state: exhaustion, closure, pressure wounds, brownout, no tissue and separate minds', () => {
  const s = life(), b = complete(s, 'estuary-skin'); let sense = evolutionBodySenses(s, 'marsh', forecast(s)); assert.equal(sense.state, 'open'); assert.ok(sense.signals.some(x => x.id === 'feedstock'));
  at(s).feedstock = 0; assert.match(evolutionBodySenses(s, 'marsh', forecast(s)).description, /no nourishment/); mode(s, b, 'sealed'); sense = evolutionBodySenses(s, 'marsh', forecast(s)); assert.equal(sense.state, 'sealed'); assert.ok(!sense.signals.some(x => x.id === 'feedstock'));
  complete(s, 'resonant-bone'); at(s).health = .65; assert.match(evolutionBodySenses(s, 'marsh', forecast(s)).description, /ache/); at(s).health = .2; assert.equal(evolutionBodySenses(s, 'marsh', forecast(s)).state, 'injured');
  assert.equal(evolutionBodySenses(s, 'marsh', { siteRates: { marsh: { maintenanceFactor: .3 } } }).state, 'brownout'); at(s).organs.senses = 0; assert.equal(evolutionBodySenses(s, 'marsh', forecast(s)).state, 'unsensing');
  s.campaign.daughters.push({ id: 'daughter-1', name: 'Iris', holdings: ['marsh'], status: 'independent' }); assert.equal(evolutionBodySenses(s, 'marsh', forecast(s)).state, 'separate');
});
test('sensing is local: no hidden place, packed organ or private neighboring reserve is exposed', () => {
  const s = life(); complete(s, 'nerve-braid'); at(s, 'hollow').biomass = 87654321; const secret = at(s, 'cradle'); secret.name = 'SECRET HIDDEN WORLD';
  const f = forecast(s); f.logisticsLinks = [{ ids: ['marsh', 'hollow'], used: 3, capacity: 8 }];
  const sense = evolutionBodySenses(s, 'marsh', f); assert.ok(sense.signals.some(x => x.id === 'freight' && x.value === '3 / 8'));
  assert.ok(!JSON.stringify(sense).includes('87654321')); assert.ok(!JSON.stringify(evolutionBodyView(s, api, f)).includes(secret.name)); assert.equal(evolutionBodySenses(s, 'cradle', f), null);
});
test('view and renderer are pure, escaped, progressive and use normal native payload buttons', () => {
  const empty = createGame(); empty.evolutionBody = createEvolutionBody(); const ev = evolutionBodyView(empty, api, {}); assert.equal(ev.visible, false); assert.equal(evolutionBodyPanel(empty, { evolutionBody: ev }), '');
  const s = life(); at(s).name = '<img src=x onerror=alert(1)>'; const before = clone(s), view = evolutionBodyView(s, api, forecast(s)), html = evolutionBodyPanel(s, { evolutionBody: view });
  assert.deepEqual(s, before); assert.match(html, /data-action="life-evolve-body-start"/); assert.match(html, /data-life-payload=/); assert.match(html, /&lt;img/); assert.ok(!html.includes('<img src=x'));
  assert.match(html, /One sensory adaptation/); assert.equal(evolutionBodyAction(s, 'unrelated', {}, api), null); assert.equal(evolutionBodyAction(s, 'life-evolve-body-invent', {}, api).ok, false);
});
test('effects are neutral before initialization and legacy restoration grants no paid adaptations', () => {
  const s = createGame(); assert.deepEqual(evolutionBodyEffects(s, s.selectedSite), { supply: 0, maintenance: 0, regeneration: 0, defense: 0, transport: 0, gatherMultiplier: 1, projectMultiplier: 1, relocationMultiplier: 1 });
  const old = clone(s); assert.deepEqual(restoreEvolutionBody({ fabricated: true }, s, true), createEvolutionBody(s)); assert.deepEqual(s, old); assert.throws(() => restoreEvolutionBody(undefined, s), /malformed/);
});
test('strict restoration rejects forged bonuses, costs, refunds, time, stance, duplication and receipts', () => {
  const s = life(), b = complete(s, 'estuary-skin'); mode(s, b, 'sealed'); const raw = clone(s.evolutionBody);
  for (const forge of [r => r.extra = true, r => r.version = 2, r => r.bodies[0].capital++, r => r.bodies[0].mode = 'open', r => r.bodies[0].lastJobId = r.bodies[0].id, r => r.bodies[0].installedAt++, r => r.bodies.push(clone(r.bodies[0])), r => r.jobs[0].cost = 0, r => r.jobs[0].progress = 0, r => r.jobs[0].refund = 1, r => r.jobs[1].startedAt = 0, r => r.jobs[1].previousId = 'evolve-body-999', r => r.jobs[1].duration = 1, r => r.jobs[1].mode = 'made-up', r => r.jobs[0].permissionId = 'imaginary', r => r.jobs[0].peerId = 'hollow', r => r.serial++]) {
    const bad = clone(raw); forge(bad); assert.throws(() => restoreEvolutionBody(bad, s), /malformed/);
  }
  const restored = native(s); restored.bodies[0].capital++; assert.notEqual(restored.bodies[0].capital, s.evolutionBody.bodies[0].capital);
});
test('prepared choice, installed and withdrawn fixtures pass native base plus embodied restoration', () => {
  for (const stage of ['choice', 'installed', 'withdrawn']) {
    const s = preparedEvolutionBodyFixture(stage), restored = restoreGame(clone(s));
    restored.evolutionBody = restoreEvolutionBody(clone(s.evolutionBody), restored);
    assert.deepEqual(restored.evolutionBody, s.evolutionBody); assert.match(s.log.at(-1).text, /PREPARED/);
  }
});
test('cancelled and lost stance changes retain their original receipt chain across recovery', () => {
  const s = life(), b = complete(s, 'estuary-skin');
  assert.equal(evolutionBodyAction(s, 'life-evolve-body-mode', { id: b.id, mode: 'sealed' }, api).ok, true); let j = evolutionBodyWork(s)[0]; tick(s, j.duration / 2);
  assert.equal(evolutionBodyAction(s, 'life-evolve-body-cancel', { id: j.id }, api).ok, true); assert.equal(b.mode, 'open'); assert.deepEqual(native(s), s.evolutionBody);
  assert.equal(evolutionBodyAction(s, 'life-evolve-body-mode', { id: b.id, mode: 'sealed' }, api).ok, true); j = evolutionBodyWork(s)[0]; at(s).ruined = true; tick(s);
  assert.equal(j.status, 'lost'); assert.equal(b.status, 'lost'); assert.deepEqual(native(s), s.evolutionBody);
  at(s).ruined = false; complete(s, 'estuary-skin'); assert.deepEqual(native(s), s.evolutionBody);
});
test('independent sites share no sensory slots, material reserves or completion order', () => {
  const s = life(); Object.assign(at(s, 'hollow').organs, { shell: 2, cortex: 1, senses: 2, conduit: 1 });
  const a = start(s, 'nerve-braid'), b = start(s, 'resonant-bone', 'hollow');
  tick(s, b.duration); assert.equal(b.status, 'completed'); assert.equal(a.status, 'building'); tick(s, a.duration - b.duration);
  assert.equal(a.status, 'completed'); assert.equal(s.evolutionBody.bodies.filter(b => b.status === 'installed').length, 2); assert.deepEqual(native(s), s.evolutionBody);
});
