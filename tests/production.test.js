import {projectPre16Evidence} from './helpers/legacy-evidence-projection.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { act, getView, createGame, step, restoreGame } from '../src/engine.js';
import { createProduction, productionAction, productionTick, productionView, restoreProduction, PRODUCTION_INTERVAL, PRODUCTION_LIMIT } from '../src/production.js';
import { productionPanel } from '../src/production-ui.js';
import { preparedRegion, anatomy, site } from './helpers/governance-fixture.js';
import { paidGroup } from './helpers/force-fixtures.js';

const copy = state => structuredClone(state);
const api = {
  creatureQuote(s, formId, siteId) {
    const creature = getView({ ...s, selectedSite: siteId }).creatures.find(form => form.id === formId);
    return creature ? { cost: creature.cost, disabledReason: creature.disabledReason } : { cost: 1, disabledReason: 'This body is not available in the current act.' };
  },
  growCreature: (s, formId, siteId) => act(s, 'creature', { id: formId, siteId }),
};
function scenario() {
  const s = preparedRegion(); s.production = createProduction();
  s.discoveries.push('defense'); anatomy(s, 'hollow', { nursery: 1, senses: 1 }); anatomy(s, 'marsh', { senses: 1 });
  return s;
}
function order(s, args = {}) {
  const result = productionAction(s, 'production-add', { siteId: 'marsh', formId: 'warden', desired: 2, reserve: 120, ...args }, api);
  assert.equal(result.ok, true, result.message); return s.production.orders.at(-1);
}
const check = (s, seconds = PRODUCTION_INTERVAL, callbacks = api) => productionTick(s, seconds, callbacks);
const ordinary = { creatureQuote: () => ({ cost: 70, disabledReason: '' }), growCreature: api.growCreature };

test('new and migrated standing production have no orders, commitments or automatic spending', () => {
  const s = createGame(); s.production = createProduction(); const before = copy(s);
  check(s); assert.deepEqual(s, before);
  const old = restoreProduction({ orders: [{ enabled: true }] }, s, true);
  assert.deepEqual(old, createProduction()); assert.deepEqual(s, before);
  assert.equal(productionAction(s, 'unrelated'), null);
});

test('standing orders pay an ordinary located project at a bounded cadence and preserve the local reserve', () => {
  const s = scenario(), nursery = site(s, 'marsh'); nursery.biomass = 260;
  const standing = order(s, { desired: 3 }), spent = s.stats.spent, homeStock = site(s).biomass;
  assert.equal(s.projects.length, 0);
  check(s, 4.75); assert.equal(s.projects.length, 0);
  check(s, .25); assert.equal(s.projects.length, 1);
  assert.equal(s.projects[0].kind, 'creature'); assert.equal(s.projects[0].siteId, 'marsh'); assert.equal(s.projects[0].target, 'warden'); assert.equal(s.projects[0].cost, 70);
  assert.equal(s.projects[0].progress, 0); assert.equal(s.projects[0].attention, 1); assert.equal(s.projects[0].energy, 2);
  assert.equal(nursery.biomass, 190); assert.equal(site(s).biomass, homeStock); assert.equal(s.stats.spent, spent + 70); assert.equal(s.forces.groups.length, 0);
  check(s); assert.equal(s.projects.length, 2); assert.equal(nursery.biomass, standing.reserve);
  check(s, 100000); assert.equal(s.projects.length, 2); assert.equal(nursery.biomass, 120);
  assert.match(productionView(s, api).orders[0].disabledReason, /120 to keep aside/);
});

test('one order cannot buy its entire deficit in one large tick or through repeated reads', () => {
  const s = scenario(); order(s, { desired: 12, reserve: 0 });
  check(s, 100000); assert.equal(s.projects.length, 1);
  const before = copy(s); for (let i = 0; i < 10; i++) productionView(s, api);
  assert.deepEqual(s, before);
  check(s, 4.75); assert.equal(s.projects.length, 1); check(s, .25); assert.equal(s.projects.length, 2);
});

test('targets count actual stationed player bodies plus paid local projects, never other actors, travel or ark groups', () => {
  const s = scenario();
  paidGroup(s, 'warden', 'marsh', { count: 2 });
  paidGroup(s, 'warden', 'hollow', { count: 2 });
  const foreign = paidGroup(s, 'warden', 'marsh'); foreign.actorId = 'mother';
  const aboard = paidGroup(s, 'warden', 'marsh'); aboard.location = { kind: 'ark' };
  const travelling = paidGroup(s, 'warden', 'marsh'); travelling.location = { kind: 'travel', from: 'marsh', to: 'hollow', progress: 1, duration: 30, path: ['marsh', 'hollow'] };
  s.projects.push({ id: 'test-paid', kind: 'creature', target: 'warden', siteId: 'marsh', cost: 70 });
  s.projects.push({ id: 'test-unpaid', kind: 'creature', target: 'warden', siteId: 'marsh', cost: 0 });
  s.projects.push({ id: 'test-foreign', kind: 'creature', target: 'warden', siteId: 'marsh', cost: 70, actorId: 'mother' });
  order(s, { desired: 3 });
  const view = productionView(s, ordinary).orders[0];
  assert.equal(view.stationed, 2); assert.equal(view.pending, 1); assert.equal(view.need, 0); assert.equal(view.status, 'met');
  let purchases = 0; check(s, 5, { ...ordinary, growCreature: () => { purchases++; } }); assert.equal(purchases, 0);
});

test('departing forces leave a real local deficit without resetting the global role cap', () => {
  const s = scenario(), local = paidGroup(s, 'warden', 'marsh', { count: 2 }); order(s);
  check(s); assert.equal(s.projects.length, 0);
  local.location = { kind: 'site', siteId: 'hollow' };
  check(s); assert.equal(s.projects.length, 1); assert.equal(productionView(s, api).orders[0].need, 1);
  paidGroup(s, 'warden', 'hollow', { count: 9 });
  check(s); assert.equal(s.projects.length, 1); assert.match(productionView(s, api).orders[0].disabledReason, /brood is large enough/);
});

test('ordinary prerequisites and attention availability remain authoritative', () => {
  const s = scenario(); order(s); s.discoveries = s.discoveries.filter(id => id !== 'defense');
  check(s); assert.equal(s.projects.length, 0); assert.match(productionView(s, api).orders[0].disabledReason, /Discover/);
  s.discoveries.push('defense'); anatomy(s, 'hollow', { cortex: 0 }); anatomy(s, 'marsh', { cortex: 0 });
  check(s); assert.equal(s.projects.length, 1);
  check(s); assert.equal(s.projects.length, 1); assert.match(productionView(s, api).orders[0].disabledReason, /free attention/);
});

test('priority changes decide which real commitment receives scarce local material', () => {
  const s = scenario(); site(s, 'marsh').biomass = 190;
  const warden = order(s, { desired: 1 }), envoy = order(s, { formId: 'envoy', desired: 1 });
  assert.equal(productionAction(s, 'production-move', { id: envoy.id, direction: 'up' }, api).ok, true);
  check(s); assert.equal(s.projects.length, 1); assert.equal(s.projects[0].target, 'envoy'); assert.equal(site(s, 'marsh').biomass, 130);
  assert.equal(s.production.orders[1].id, warden.id);
});

test('targets cannot pull money from another site or borrow future yield', () => {
  const s = scenario(); order(s); site(s, 'marsh').biomass = 189; site(s).biomass = 5000;
  const before = copy(s); check(s);
  assert.equal(s.projects.length, 0); assert.equal(site(s, 'marsh').biomass, 189); assert.equal(site(s).biomass, 5000); assert.equal(s.stats.spent, before.stats.spent);
});

test('disabled, removed and lowered targets do not cancel or refund previously paid projects', () => {
  const s = scenario(), standing = order(s); check(s);
  const projects = copy(s.projects), stock = site(s, 'marsh').biomass, spent = s.stats.spent;
  assert.equal(productionAction(s, 'production-toggle', { id: standing.id }, api).ok, true); check(s);
  assert.equal(productionAction(s, 'production-update', { id: standing.id, desired: 0, reserve: 500 }, api).ok, true);
  assert.equal(productionAction(s, 'production-remove', { id: standing.id }, api).ok, true); check(s);
  assert.deepEqual(s.projects, projects); assert.equal(site(s, 'marsh').biomass, stock); assert.equal(s.stats.spent, spent); assert.equal(s.production.orders.length, 0);
});

test('an absent nursery, lost site or autonomous command halts outstanding orders without appropriation', () => {
  for (const change of [s => { site(s, 'marsh').organs.nursery = 0; }, s => { site(s, 'marsh').owned = false; }, s => { s.campaign.daughters.push({ id: 'daughter-test', name: 'Tern', status: 'independent', holdings: ['marsh'] }); }, s => { site(s, 'marsh').owner = 'sibling'; }]) {
    const s = scenario(); order(s); change(s); const money = site(s, 'marsh').biomass;
    check(s, 5, ordinary); assert.equal(s.projects.length, 0); assert.equal(site(s, 'marsh').biomass, money); assert.equal(s.production.orders.length, 1);
    assert.equal(productionView(s, ordinary).orders[0].status, 'blocked');
    assert.deepEqual(restoreProduction(copy(s.production), s), s.production);
  }
});

test('production respects explicit pause, story decisions and terminal lives', () => {
  for (const flag of ['paused', 'event', 'ending']) {
    const s = scenario(); order(s); s[flag] = flag === 'paused' ? true : { id: 'blocked' };
    const before = copy(s); check(s); assert.deepEqual(s, before);
  }
});

test('orders require a real commanded nursery and reject duplicate or invalid configuration without mutation', () => {
  const s = scenario(); order(s); const before = copy(s);
  for (const payload of [ { siteId: 'unknown' }, { siteId: 'quarry' }, { formId: 'unknown' }, { desired: 1.2 }, { desired: 13 }, { desired: -1 }, { reserve: -1 }, { reserve: Infinity }, { enabled: 'true' }, { formId: 'warden' } ]) {
    assert.equal(productionAction(s, 'production-add', { siteId: 'marsh', formId: 'envoy', desired: 2, reserve: 120, ...payload }, api).ok, false);
    assert.deepEqual(s, before);
  }
  for (const payload of [{ desired: null }, { desired: 1.5 }, { reserve: null }, { reserve: NaN }]) {
    assert.equal(productionAction(s, 'production-update', { id: s.production.orders[0].id, ...payload }, api).ok, false); assert.deepEqual(s, before);
  }
  const noNursery = scenario(); anatomy(noNursery, 'hollow', { nursery: 0 });
  assert.equal(productionAction(noNursery, 'production-add', { siteId: 'hollow', formId: 'scout', desired: 1, reserve: 0 }, api).ok, false);
});

test('missing or invalid ordinary action hooks fail closed', () => {
  for (const callbacks of [{}, { growCreature: () => { throw new Error('Must not grow'); } }, { creatureQuote: () => ({ cost: NaN, disabledReason: '' }), growCreature: () => { throw new Error('Must not grow'); } }, { creatureQuote: () => ({ cost: 0, disabledReason: '' }), growCreature: () => { throw new Error('Must not grow'); } }]) {
    const s = scenario(); order(s); check(s, 5, callbacks); assert.equal(s.projects.length, 0);
  }
});

test('strict native production restore preserves only valid bounded state, without buying anything', () => {
  const s = scenario(); order(s); check(s, 1.25); const before = copy(s);
  const restored = restoreProduction(copy(s.production), s); assert.deepEqual(restored, s.production); assert.notEqual(restored.orders, s.production.orders); assert.deepEqual(s, before);
  for (const mutate of [raw => { raw.extra = true; }, raw => { raw.version = 2; }, raw => { raw.clock = 5; }, raw => { raw.clock = -1; }, raw => { raw.clock = NaN; }, raw => { raw.serial = 0; }, raw => { raw.serial = 1.5; }, raw => { raw.orders[0].id = 'production-01'; }, raw => { raw.orders[0].siteId = 'unknown'; }, raw => { raw.orders[0].formId = 'unknown'; }, raw => { raw.orders[0].desired = 13; }, raw => { raw.orders[0].reserve = -1; }, raw => { raw.orders[0].reserve = Infinity; }, raw => { raw.orders[0].enabled = 1; }, raw => { raw.orders[0].extra = true; }, raw => { raw.orders.push(copy(raw.orders[0])); }, raw => { raw.serial = 2; raw.orders.push({ ...raw.orders[0], id: 'production-2' }); }, raw => { raw.orders = Array.from({ length: PRODUCTION_LIMIT + 1 }, () => copy(raw.orders[0])); }]) {
    const bad = copy(s.production); mutate(bad); assert.throws(() => restoreProduction(bad, s), /malformed/);
  }
  for (const raw of [null, undefined, [], {}, { ...s.production, orders: null }]) assert.throws(() => restoreProduction(raw, s), /malformed/);
});

test('standing order controls expose actual cost, reserve, paid count and non-refund semantics without side effects', () => {
  const s = scenario(); order(s); check(s); site(s, 'marsh').name = '<script>unsafe</script>'; const before = copy(s);
  const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const helpers = { escape, num: value => String(value), actionButton: (label, action, id, reason, attributes = '') => `<button data-action="${action}" data-id="${id || ''}" ${attributes} ${reason ? 'disabled' : ''}>${label}</button>` };
  const markup = productionPanel(s, { production: productionView(s, api) }, helpers, { siteId: 'marsh', formId: 'warden', desired: 2, reserve: 120 });
  for (const fragment of ['Standing brood orders', 'production-add', 'production-toggle', 'production-remove', 'production-move', 'data-production-field="desired"', 'data-production-field="reserve"', '1 already paid', 'Next body: 70 kg', 'keep aside: 120', 'Work already paid for continues', '&lt;script&gt;unsafe&lt;/script&gt;']) assert.ok(markup.includes(fragment), fragment);
  assert.ok(!markup.includes('<script>')); assert.deepEqual(s, before);
});


test('engine actions and fixed simulation steps execute and save standing orders without view-driven work', () => {
  const s = scenario();
  assert.equal(act(s, 'production-add', { siteId: 'marsh', formId: 'warden', desired: 2, reserve: 120 }).ok, true);
  const before = copy(s); getView(s); getView(s); assert.deepEqual(s, before);
  step(s, 4.75); assert.equal(s.projects.filter(project => project.kind === 'creature').length, 0);
  assert.deepEqual(restoreGame(copy(s)), s);
  step(s, .25); assert.equal(s.projects.filter(project => project.kind === 'creature').length, 1);
  assert.equal(getView(s).production.orders[0].pending, 1); assert.deepEqual(restoreGame(copy(s)), s);
  const standing = s.production.orders[0];
  assert.equal(act(s, 'production-toggle', { id: standing.id }).ok, true);
  step(s, 5); assert.equal(s.projects.filter(project => project.kind === 'creature').length, 1);
  assert.deepEqual(restoreGame(copy(s)), s);
});

test('engine native saves require valid standing orders and older saves get no purchasing instructions', () => {
  const old = createGame(); old.version = 11; delete old.production; delete old.coordination;
  const migrated = restoreGame(projectPre16Evidence(copy(old)));
  assert.deepEqual(migrated.production, createProduction()); assert.equal(migrated.biomass, old.biomass); assert.equal(migrated.projects.length, 0);
  const native = createGame(); delete native.production; assert.throws(() => restoreGame(native), /malformed/);
  const configured = scenario(); order(configured); configured.production.orders[0].desired = 13; assert.throws(() => restoreGame(configured), /malformed/);
});
