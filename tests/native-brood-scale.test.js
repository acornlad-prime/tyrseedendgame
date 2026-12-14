import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, getView, act, step, restoreGame, ORGANS} from '../src/engine.js';
import {addGroup, groupTotals, groupEffects, forcesAttention, forcesFormationAttention, nativeBroodStorageReason, restoreForces, NATIVE_GROUP_BODY_LIMIT, NATIVE_GROUP_RECORD_LIMIT} from '../src/forces.js';
import {forcesPanel} from '../src/forces-ui.js';
const sum = a => a.reduce((n, x) => n + x, 0);
function authored() {
  const s = createGame('marsh', {initializeMicrobial: false}), t = s.sites.find(t => t.id === s.selectedSite);
  t.biomass = 2000; s.discoveries.push('rooting', 'defense'); s.flags.encounter = true; s.event = null; s.lifeStory.pending = null; s.paused = false;
  for (const [id, count] of [['feeder', 1], ['senses', 1], ['cortex', 3], ['nursery', 1], ['collector', 8]]) {
    const d = ORGANS.find(o => o.id === id); t.organs[id] = count;
    t.organCosts[id] = Array.from({length: count}, (_, i) => Math.ceil(d.cost * 1.28 ** i));
    s.stats.spent += sum(t.organCosts[id]);
  }
  assert.ok(act(s, 'stance', {id: 'growth'}).ok);
  return {s, t};
}
function group(s, options = {}) { return addGroup(s, {formId: 'warden', capital: [70], siteId: s.selectedSite, ...options}); }

test('paid compatible bodies cohere without changing exact capital, readiness or per-body upkeep', () => {
  const {s, t} = authored(), g = group(s, {capital: [70, 73], biomass: 8, readiness: .75});
  const joined = group(s, {capital: [71], biomass: 3, readiness: .75, aggregate: true});
  assert.equal(joined, g); assert.equal(s.forces.groups.length, 1); assert.equal(s.forces.serial, 1);
  assert.deepEqual(g.capital, [70, 73, 71]); assert.equal(g.biomass, 11); assert.equal(g.readiness, .75);
  assert.equal(groupTotals(s).warden, 3);
  const effects = groupEffects(s, t.id); assert.ok(Math.abs(effects.energy - 2.4) < 1e-9);
  assert.equal(effects.defense, 4.5); assert.equal(sum(g.capital) + g.biomass, 225);
  assert.deepEqual(restoreForces(structuredClone(s.forces), s), s.forces);
});

test('assigned, adapted, injured or other-location formations never absorb new nursery bodies', () => {
  const {s} = authored(), operation = group(s), project = group(s), reserved = group(s), refit = group(s), adapted = group(s), injured = group(s, {readiness: .8}), remote = group(s, {siteId: 'hollow'});
  operation.operationId = 'o1'; s.projects.push({groupId: project.id});
  s.forces.reservations.push({id: 'q1', groupIds: [reserved.id]}); s.forces.refits.push({groupId: refit.id});
  adapted.adaptation = {id: 'armor', investment: 1};
  const before = structuredClone(s.forces.groups), fresh = group(s, {aggregate: true});
  assert.equal(s.forces.groups.length, 8); assert.deepEqual(s.forces.groups.slice(0, 7), before);
  assert.notEqual(fresh.id, remote.id); assert.equal(fresh.readiness, 1); assert.equal(injured.readiness, .8);
});

test('bounded aggregate chunks and pending quotes honor representation limits, not a dozen-body balance cap', () => {
  const {s, t} = authored(), full = group(s, {capital: Array(NATIVE_GROUP_BODY_LIMIT).fill(70)});
  const next = group(s, {aggregate: true}); assert.notEqual(next.id, full.id);
  assert.equal(s.forces.groups.length, 2); assert.equal(groupTotals(s).warden, NATIVE_GROUP_BODY_LIMIT + 1);
  assert.equal(nativeBroodStorageReason(s, 'warden', t.id), '');
  assert.ok(act(s, 'stance', {id: s.stance}).ok); assert.deepEqual(restoreGame(structuredClone(s)), s);
  while (s.forces.groups.length < NATIVE_GROUP_RECORD_LIMIT - 1) group(s, {readiness: .5});
  // Occupy all existing merge room, leaving exactly one serializable group slot.
  next.readiness = .5;
  s.projects = Array.from({length: 999}, () => ({kind: 'creature', target: 'scout', siteId: t.id}));
  assert.equal(nativeBroodStorageReason(s, 'scout', t.id), '');
  s.projects.push({kind: 'creature', target: 'scout', siteId: t.id});
  assert.match(nativeBroodStorageReason(s, 'scout', t.id), /save-size safeguard/);
  const last = group(s, {readiness: .5}), before = s.forces.serial;
  assert.throws(() => group(s), /save-size safeguard/); assert.equal(s.forces.serial, before);
  assert.equal(last.capital.length, 1);
});

test('coherent idle broods cost less shared coordination than dispersed formations, without changing active-operation demand', () => {
  const a = authored().s, b = authored().s;
  group(a, {capital: Array(100).fill(70)});
  for (let i = 0; i < 100; i++) group(b);
  assert.ok(forcesFormationAttention(a) > 0); assert.ok(forcesFormationAttention(a) < forcesFormationAttention(b) / 20);
  assert.ok(Math.abs(groupEffects(a, a.selectedSite).energy - groupEffects(b, b.selectedSite).energy) < 1e-9);
  const g = a.forces.groups[0]; g.operationId = 'o1';
  a.forces.operations.push({id: 'o1', actorId: 'player', status: 'moving', attention: 2});
  assert.equal(forcesFormationAttention(a), 0); assert.equal(forcesAttention(a), 2);
});

test('native paid thirteenth creature completes and current save preserves the larger brood exactly', () => {
  const {s, t} = authored();
  // Explicit authored existing paid force, not an earned checkpoint or population grant.
  const existing = group(s, {capital: Array(12).fill(70)}); t.biomass -= 840; s.stats.spent += 840;
  assert.ok(act(s, 'stance', {id: s.stance}).ok); assert.equal(s.creatures.warden, 12);
  const before = t.biomass, upkeep = getView(s).siteRates[t.id].maintenance;
  const started = act(s, 'creature', {id: 'warden', siteId: t.id}); assert.ok(started.ok, started.message);
  assert.equal(t.biomass, before - 70);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  let ticks = 0;
  while (s.projects.some(p => p.kind === 'creature') && ticks++ < 400) {
    assert.equal(s.event, null, 'stop at native decisions'); assert.equal(s.lifeStory.pending, null, 'stop at personal decisions'); step(s, .25);
  }
  assert.equal(s.projects.some(p => p.kind === 'creature'), false, 'finish within 100 native seconds');
  assert.equal(s.creatures.warden, 13); assert.equal(s.forces.groups.length, 1); assert.equal(s.forces.groups[0].id, existing.id);
  assert.equal(sum(existing.capital), 910); assert.ok(getView(s).siteRates[t.id].maintenance > upkeep + .79);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  // Physical source support still matters even though the arbitrary count cap is gone.
  t.organs.nursery = 0; t.organCosts.nursery = []; assert.ok(act(s, 'stance', {id: s.stance}).ok);
  assert.equal(act(s, 'creature', {id: 'warden', siteId: t.id}).ok, false);
});


test('exact quantity separation preserves paid adapted members and permits deployment while leaving guards', () => {
  const {s, t} = authored(), g = group(s, {capital: [94.5, 97.2, 99.9, 102.6], biomass: 31, readiness: .8});
  g.adaptation = {id: 'armor', investment: sum(g.capital) * .35 / 1.35};
  const remote = s.sites.find(t => t.id === 'hollow'); remote.discovered = remote.owned = true; // Authored adjacent root, not earned exploration or construction.
  assert.ok(act(s, 'stance', {id: s.stance}).ok);
  const before = structuredClone(g), stats = structuredClone(s.stats), effects = groupEffects(s, t.id), attention = forcesFormationAttention(s);
  const result = act(s, 'group-split', {groupId: g.id, count: 2}); assert.ok(result.ok, result.message);
  const separated = s.forces.groups.find(x => x.id === result.groupId);
  assert.deepEqual(g.capital, before.capital.slice(0, 2)); assert.deepEqual(separated.capital, before.capital.slice(2));
  assert.equal(g.biomass + separated.biomass, before.biomass); assert.equal(g.adaptation.investment + separated.adaptation.investment, before.adaptation.investment);
  assert.equal(separated.readiness, before.readiness); assert.deepEqual(separated.location, before.location); assert.deepEqual(s.stats, stats);
  assert.deepEqual(groupEffects(s, t.id), effects); assert.ok(forcesFormationAttention(s) > attention);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  const moved = act(s, 'operation', {kind: 'defend', sourceId: t.id, siteId: 'hollow', groupIds: [separated.id], support: 40, withdrawAt: .5}); assert.ok(moved.ok, moved.message);
  assert.equal(separated.location.kind, 'travel'); assert.equal(g.location.kind, 'site'); assert.equal(groupEffects(s, t.id).bodies, 2);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('separation rejects reserved owners and invalid quantities without mutating paid anatomy', () => {
  const {s} = authored(), g = group(s, {capital: [70, 70, 70]});
  for (const count of [0, -1, 1.5, 3, Infinity]) { const before = structuredClone(s.forces); assert.equal(act(s, 'group-split', {groupId: g.id, count}).ok, false); assert.deepEqual(s.forces, before); }
  s.forces.reservations.push({id: 'q1', groupIds: [g.id]}); const before = structuredClone(s.forces);
  assert.equal(act(s, 'group-split', {groupId: g.id, count: 1}).ok, false); assert.deepEqual(s.forces, before);
});


test('large broods still need real operating power and lose effectiveness during shortages', () => {
  const {s, t} = authored(), g = group(s, {capital: Array(100).fill(70)});
  t.organs.collector = 0; t.organCosts.collector = [];
  assert.ok(act(s, 'stance', {id: s.stance}).ok);
  const before = groupEffects(s, t.id).defense, capital = [...g.capital];
  assert.ok(getView(s).siteRates[t.id].maintenanceFactor < 1);
  step(s, .25);
  assert.ok(g.readiness < 1); assert.ok(groupEffects(s, t.id).defense < before); assert.deepEqual(g.capital, capital);
});


test('formation cards expose exact separation quantity and operation selection reports actual bodies', () => {
  const {s} = authored(), g = group(s, {capital: [70, 70, 70, 70]});
  assert.ok(act(s, 'stance', {id: s.stance}).ok);
  const helpers = {escape: x => String(x ?? ''), num: (n, d = 0) => Number(n || 0).toFixed(d), icon: () => '', actionButton: (label, action, id, reason, extra = '') => `<button data-action="${action}" ${extra} ${reason ? 'disabled' : ''}>${label}</button>`};
  const html = forcesPanel(s, getView(s), helpers, {kind: 'defend', siteId: s.selectedSite, groupIds: [g.id], support: 40, withdrawAt: .65});
  assert.match(html, /name="split-count" type="number" min="1" max="3"/);
  assert.match(html, new RegExp(`data-action="group-split" data-group="${g.id}"`));
  assert.match(html, /4 bodies/); assert.match(html, /Bodies selected<\/span><strong>4<\/strong>/);
});
