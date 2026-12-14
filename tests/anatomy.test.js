import test from 'node:test';
import assert from 'node:assert/strict';
import { ORGANS as EARLY_ORGANS, SITES as BASIN } from '../src/content.js';
import { LATE_ORGANS } from '../src/late-content.js';
import { WORLD_SITES, STAR_SYSTEMS } from '../src/world-content.js';
import {
  ANATOMY_ORGANS, ANATOMY_TERRAIN, anatomyOrganProfile, anatomyBuildReason,
  anatomyStructureReason, anatomyMoltReason, anatomyPlan, anatomyEffects,
  anatomyPackingQuote, legacyAnatomyPackingQuote, anatomyView,
} from '../src/anatomy.js';
import { anatomyPanel, anatomyOrganNote } from '../src/anatomy-ui.js';

const ORGANS = [...EARLY_ORGANS, ...LATE_ORGANS];
const SITES = [...BASIN, ...WORLD_SITES, ...STAR_SYSTEMS];
const copy = value => structuredClone(value);
const site = (state, id = 'hollow') => state.sites.find(row => row.id === id);
function fixture(id = 'hollow') {
  return { selectedSite: id, discoveries: [], campaign: { act: 5, daughters: [] }, sibling: { name: 'Bracken', project: null },
    mobility: { cargo: [], jobs: [] }, projects: [], sites: SITES.map(definition => ({
      ...copy(definition), owned: definition.id === id, discovered: definition.id === id,
      organs: Object.fromEntries(ORGANS.map(organ => [organ.id, 0])),
      organCosts: Object.fromEntries(ORGANS.map(organ => [organ.id, []])), structures: [], biomass: 10000,
    })) };
}
function install(state, counts, id = state.selectedSite) {
  const location = site(state, id);
  for (const [organId, count] of Object.entries(counts)) {
    const definition = ORGANS.find(organ => organ.id === organId);
    location.organs[organId] = count;
    location.organCosts[organId] = Array.from({ length: count }, (_, index) => Math.ceil(definition.cost * 1.25 ** index));
  }
  return location;
}

test('all authored ground and organs have finite physical definitions', () => {
  for (const location of SITES) {
    const terrain = ANATOMY_TERRAIN[location.id];
    assert.ok(terrain && terrain.space > 0 && terrain.support > 0, location.id);
  }
  for (const definition of ORGANS) {
    const profile = anatomyOrganProfile(definition.id);
    assert.ok(profile && profile.space > 0 && profile.load > 0, definition.id);
    assert.ok(Object.isFrozen(profile));
  }
  assert.ok(Object.isFrozen(ANATOMY_ORGANS));
  assert.equal(anatomyOrganProfile('imaginary'), null);
});

test('authored geography favors broad collecting or compact supported armor', () => {
  const state = fixture();
  assert.ok(anatomyView(state, 'marsh').space.capacity > anatomyView(state, 'quarry').space.capacity);
  assert.ok(anatomyView(state, 'marsh').support.capacity < anatomyView(state, 'quarry').support.capacity);
  assert.equal(anatomyOrganProfile('collector').space, 5);
  assert.equal(anatomyOrganProfile('shell').space, 1);
  assert.ok(anatomyOrganProfile('shell').load > anatomyOrganProfile('collector').load);
  install(state, { shell: 8 }, 'marsh');
  assert.match(anatomyBuildReason(state, 'marsh', 'shell'), /structural support/);
  install(state, { shell: 8 }, 'quarry');
  assert.equal(anatomyBuildReason(state, 'quarry', 'shell'), '');
});

test('knowledge, phase, stockpiles, policy and an empty map label grant no extra physical capacity', () => {
  const state = fixture(), before = anatomyView(state);
  state.campaign.act = 1; state.discoveries = ['continental', 'planetary_metabolism'];
  state.campaign.policies = { feed: 'consume', authority: 'rule' };
  Object.assign(site(state), { biomass: 1e9, feedstock: 1e9, baseEnergy: 1000 });
  const after = anatomyView(state);
  assert.deepEqual(after.space, before.space); assert.deepEqual(after.support, before.support);
  state.sites.push({ id: 'unknown', name: 'A claimed label', organs: {}, organCosts: {}, structures: [] });
  assert.match(anatomyBuildReason(state, 'unknown', 'collector'), /Survey/);
});

test('concurrent different-organ builds reserve exact shared space; cancel frees it immediately', () => {
  const state = fixture(); install(state, { collector: 6, feeder: 2 }); // 34 / 36
  assert.equal(anatomyBuildReason(state, 'hollow', 'senses'), '');
  state.projects.push({ id: 'one', siteId: 'hollow', kind: 'build', target: 'senses' });
  assert.equal(anatomyBuildReason(state, 'hollow', 'shell'), '');
  state.projects.push({ id: 'two', siteId: 'hollow', kind: 'build', target: 'shell' });
  assert.equal(anatomyView(state).space.reserved, 2);
  assert.match(anatomyBuildReason(state, 'hollow', 'feeder'), /2 more body space/);
  state.projects = [];
  assert.equal(anatomyView(state).space.reserved, 0);
  assert.equal(anatomyBuildReason(state, 'hollow', 'feeder'), '');
});

test('transplantation and ordinary growth compete for the same reservations and type slots', () => {
  const state = fixture(); install(state, { collector: 6, feeder: 2 });
  state.mobility.jobs.push({ id: 'install', kind: 'unpack', siteId: 'hollow', cargo: { organId: 'senses', capital: 35 } });
  state.projects.push({ id: 'grow', kind: 'build', siteId: 'hollow', target: 'shell' });
  assert.match(anatomyBuildReason(state, 'hollow', 'cortex'), /body space/);
  state.mobility.jobs = []; state.projects = [];
  assert.equal(anatomyBuildReason(state, 'hollow', 'cortex'), '');
  install(state, { collector: 0, feeder: 11 });
  state.mobility.jobs.push({ id: 'install', kind: 'unpack', siteId: 'hollow', cargo: { organId: 'feeder', capital: 18 } });
  assert.match(anatomyBuildReason(state, 'hollow', 'feeder'), /Twelve installed or reserved/);
});

test('packing keeps a return slot but supplies no abilities; completion releases only that slot', () => {
  const state = fixture(); install(state, { collector: 7 });
  const source = site(state), capital = source.organCosts.collector.pop(); source.organs.collector--;
  state.mobility.jobs.push({ id: 'pack', kind: 'pack', siteId: 'hollow', organId: 'collector', capital });
  assert.equal(anatomyView(state).space.used, 35);
  assert.equal(anatomyEffects(state).supply, 30);
  assert.match(anatomyBuildReason(state, 'hollow', 'feeder'), /body space/);
  assert.equal(anatomyBuildReason(state, 'hollow', 'senses'), '');
  install(state, { senses: 1 });
  // Cancellation restores the same original organ without overbooking.
  source.organs.collector++; source.organCosts.collector.push(capital); state.mobility.jobs = [];
  assert.equal(anatomyView(state).space.used, 36);
  source.organs.collector--; source.organCosts.collector.pop();
  state.mobility.cargo.push({ id: 'cargo', sourceId: 'hollow', organId: 'collector', capital });
  assert.equal(anatomyView(state).space.used, 31);
  assert.equal(anatomyEffects(state).supply, 30);
  assert.equal(anatomyBuildReason(state, 'hollow', 'feeder'), '');
});

test('a pending paid support can fit itself but cannot support other queued growth early', () => {
  const state = fixture(); install(state, { collector: 7 });
  assert.equal(anatomyBuildReason(state, 'hollow', 'conduit'), '');
  state.projects.push({ id: 'support', kind: 'build', siteId: 'hollow', target: 'conduit' });
  assert.equal(anatomyView(state).space.capacity, 36);
  assert.match(anatomyBuildReason(state, 'hollow', 'cortex'), /body space/);
  install(state, { conduit: 1 }); state.projects = [];
  assert.equal(anatomyView(state).space.capacity, 42);
  assert.equal(anatomyBuildReason(state, 'hollow', 'cortex'), '');
});

test('only actual paid support tissue grants capacity; reabsorption does not free occupied room early', () => {
  const state = fixture(); install(state, { collector: 7, conduit: 1 });
  site(state).organCosts.conduit = [];
  assert.equal(anatomyView(state).space.capacity, 36);
  site(state).organCosts.conduit = [60];
  assert.equal(anatomyView(state).space.capacity, 42);
  state.projects.push({ id: 'retire', kind: 'reabsorb', siteId: 'hollow', target: 'conduit' });
  const view = anatomyView(state);
  assert.equal(view.space.installed, 36);
  assert.equal(view.space.capacity, 42);
  assert.equal(view.space.availableCapacity, 36, 'retiring support cannot be promised to new work');
  assert.match(anatomyBuildReason(state, 'hollow', 'feeder'), /body space/);
  state.projects = [];
  assert.equal(anatomyBuildReason(state, 'hollow', 'feeder'), '');
});

test('large paid transport structures support growth only after actual installation', () => {
  const state = fixture(); install(state, { collector: 7 });
  assert.equal(anatomyStructureReason(state, 'hollow', 'living_transit'), '');
  state.projects.push({ id: 'transit', kind: 'megaproject', target: 'living_transit', siteId: 'hollow' });
  assert.equal(anatomyView(state).space.capacity, 36);
  assert.equal(anatomyView(state).space.reserved, 6);
  assert.match(anatomyBuildReason(state, 'hollow', 'solar'), /body space/);
  state.projects = []; site(state).structures.push({ id: 'living_transit', cost: 900 });
  assert.equal(anatomyView(state).space.capacity, 76);
  assert.equal(anatomyBuildReason(state, 'hollow', 'solar'), '');
  assert.match(anatomyStructureReason(state, 'hollow', 'imaginary'), /no authored/);
});

test('old oversized bodies and funded work are preserved without migration mutations or rate penalties', () => {
  const state = fixture(); install(state, { collector: 12, cortex: 12, nursery: 12, shell: 12 });
  state.projects.push({ id: 'old-paid-build', kind: 'build', siteId: 'hollow', target: 'heart', cost: 100, duration: 40, progress: 39 });
  const before = copy(state), view = anatomyView(state), effects = anatomyEffects(state);
  assert.equal(view.grandfathered, true); assert.match(view.warning, /funded work are preserved/);
  assert.equal(effects.supply, 60); assert.equal(effects.maintenance, 42);
  assert.match(anatomyBuildReason(state, 'hollow', 'heart'), /more body space/);
  assert.equal(anatomyBuildReason(state, 'hollow', 'conduit'), '', 'remedial paid support can reduce both shortages');
  assert.deepEqual(state, before, 'pure layout must not alter installed counts, capital or paid projects');
  // Completion does not call the new-work checker. Its reserved slot simply
  // becomes the exact installed tissue, even in a grandfathered crowded body.
  install(state, { heart: 1 }); state.projects = [];
  assert.equal(anatomyView(state).space.used, view.space.used);
  assert.equal(anatomyView(state).support.used, view.support.used);
});

test('daughter and sibling own projects reserve physical slots without creating player authority', () => {
  const state = fixture(); install(state, { collector: 6, feeder: 2 });
  state.campaign.daughters.push({ id: 'daughter-1', name: 'Iris', status: 'entrusted', holdings: ['hollow'],
    project: { kind: 'build', target: 'cortex', siteId: 'hollow' } });
  let view = anatomyView(state);
  assert.equal(view.controlled, false); assert.equal(view.controller, 'Iris');
  assert.equal(view.space.reserved, 2);
  assert.match(anatomyBuildReason(state, 'hollow', 'shell'), /body space/);
  assert.equal(anatomyEffects(state).supply, 30, 'local physical effects remain local to the actual body');
  state.campaign.daughters = []; site(state).owned = false; site(state).owner = 'sibling';
  state.sibling.project = { id: 'r1', kind: 'build', target: 'cortex', siteId: 'hollow' };
  view = anatomyView(state);
  assert.equal(view.controlled, false); assert.equal(view.controller, 'Bracken');
  assert.equal(view.space.reserved, 2);
});

test('a funded descendant reserves its one new paid cortex until cancellation or completion', () => {
  const state = fixture(); install(state, { collector: 6, feeder: 2 }); // 34 / 36 space
  state.descendants = { jobs: [{ id: 'descendant-1', siteId: 'hollow', capital: 55, cost: 395, progress: 0 }] };
  const waiting = anatomyView(state);
  assert.equal(waiting.space.reserved, 2); assert.equal(waiting.support.reserved, 3);
  assert.equal(waiting.reservations[0].organId, 'cortex');
  assert.match(anatomyBuildReason(state, 'hollow', 'senses'), /body space/);
  assert.equal(site(state).organs.cortex, 0);
  state.descendants.jobs = [];
  assert.equal(anatomyView(state).space.reserved, 0);
  assert.equal(anatomyBuildReason(state, 'hollow', 'senses'), '');
  state.descendants.jobs = [{ id: 'descendant-2', siteId: 'hollow', capital: 55 }];
  const committedSpace = anatomyView(state).space.used;
  install(state, { cortex: 1 }); state.descendants.jobs = [];
  assert.equal(anatomyView(state).space.used, committedSpace);
});

test('a pending molt retains the source anatomy and reserves only extra occupied room', () => {
  const state = fixture(); install(state, { mobile_nursery: 1 });
  assert.equal(anatomyMoltReason(state, 'hollow', 'mobile_nursery', 'nursery'), '');
  const before = anatomyEffects(state);
  state.projects.push({ id: 'molt', kind: 'molt', siteId: 'hollow', target: 'nursery', fromOrganId: 'mobile_nursery' });
  const view = anatomyView(state);
  assert.equal(view.space.installed, 2); assert.equal(view.space.reserved, 3);
  assert.equal(view.support.installed, 4); assert.equal(view.support.reserved, 0);
  assert.deepEqual(anatomyEffects(state), before);
  assert.match(anatomyMoltReason(state, 'hollow', 'mobile_nursery', 'nursery'), /already committed/);
  assert.match(anatomyMoltReason(state, 'hollow', 'nursery', 'mobile_nursery'), /original installed organ/);
  state.projects = [];
  assert.equal(anatomyView(state).space.reserved, 0);
  assert.equal(site(state).organs.mobile_nursery, 1);
});

test('shrinking or packing support does not lend its future benefits to another project', () => {
  const state = fixture(); install(state, { collector: 7, conduit: 1 });
  state.projects.push({ id: 'molt', kind: 'molt', siteId: 'hollow', target: 'senses', fromOrganId: 'conduit' });
  assert.equal(anatomyView(state).space.availableCapacity, 36);
  assert.match(anatomyBuildReason(state, 'hollow', 'feeder'), /body space/);
  state.projects = [];
  site(state).organs.conduit = 0; site(state).organCosts.conduit = [];
  state.mobility.jobs.push({ id: 'pack', kind: 'pack', siteId: 'hollow', organId: 'conduit', capital: 60 });
  assert.equal(anatomyView(state).space.capacity, 36);
  assert.match(anatomyBuildReason(state, 'hollow', 'feeder'), /body space/);
});

test('folded nurseries occupy less room and pack faster, while keeping higher authored operating costs', () => {
  const state = fixture(); install(state, { nursery: 1 });
  const fixed = anatomyEffects(state), fixedQuote = anatomyPackingQuote('nursery', 70);
  install(state, { nursery: 0, mobile_nursery: 1 });
  const mobile = anatomyEffects(state), mobileQuote = anatomyPackingQuote('mobile_nursery', 340);
  assert.equal(fixed.nurseryMaintenance, 1.5); assert.equal(mobile.nurseryMaintenance, 3);
  assert.equal(fixed.fixedNurseries, 1); assert.equal(mobile.mobileNurseries, 1);
  assert.ok(anatomyOrganProfile('mobile_nursery').space < anatomyOrganProfile('nursery').space);
  assert.ok(mobileQuote.duration < fixedQuote.duration, 'the actual folded nursery can withdraw sooner despite its larger paid capital');
  assert.ok(mobileQuote.duration < legacyAnatomyPackingQuote('mobile_nursery', 340).duration);
  // Normalized at equal capital, folding also costs less to prepare for passage.
  assert.ok(anatomyPackingQuote('mobile_nursery', 340).fee < anatomyPackingQuote('nursery', 340).fee);
  assert.ok(fixedQuote.duration > legacyAnatomyPackingQuote('nursery', 70).duration);
});

test('armor has real operating upkeep and more costly new movement quotes, without rewriting old jobs', () => {
  const state = fixture(); install(state, { shell: 1, bulwark: 1 });
  const effects = anatomyEffects(state);
  assert.equal(effects.armorMaintenance, 3.8); assert.equal(effects.defense, 21);
  for (const id of ['shell', 'bulwark']) {
    const oldQuote = legacyAnatomyPackingQuote(id, 320), current = anatomyPackingQuote(id, 320);
    assert.ok(current.fee > oldQuote.fee); assert.ok(current.duration > oldQuote.duration);
    state.mobility.jobs.push({ id, kind: 'pack', organId: id, siteId: 'hollow', capital: 320, ...oldQuote, progress: 10 });
  }
  const before = copy(state);
  anatomyView(state); anatomyEffects(state);
  assert.deepEqual(state, before);
  assert.deepEqual(anatomyPackingQuote('feeder', 18), legacyAnatomyPackingQuote('feeder', 18));
  assert.equal(anatomyPackingQuote('ark', 2200), null);
  assert.equal(anatomyPackingQuote('unknown', 100), null);
  assert.equal(anatomyPackingQuote('shell', NaN), null);
});

test('installed rate totals equal the existing authored economy and honor opening-stock fuel limits', () => {
  const state = fixture(); install(state, { furnace: 2, stellar_heart: 1, ark: 1, feeder: 2, collector: 1 });
  const fuelFactor = .25, effects = anatomyEffects(state, 'hollow', { fuelFactor });
  const sum = key => ORGANS.reduce((total, organ) => total + (organ[key] || 0) * site(state).organs[organ.id] * (organ.fuel ? fuelFactor : 1), 0);
  assert.equal(effects.supply, sum('supply')); assert.equal(effects.gather, sum('rate'));
  assert.equal(effects.transport, sum('transport')); assert.equal(effects.regeneration, sum('regen'));
  assert.equal(effects.maintenance, ORGANS.reduce((total, organ) => total + organ.energy * site(state).organs[organ.id], 0));
  state.mobility.cargo.push({ organId: 'stellar_heart', capital: 1800 });
  state.projects.push({ kind: 'build', siteId: 'hollow', target: 'stellar_heart' });
  assert.deepEqual(anatomyEffects(state, 'hollow', { fuelFactor }), effects);
});

test('layout and UI remain pure, escape names, preserve hidden geography, and display reservations', () => {
  const state = fixture(); site(state).name = '<img src=x onerror=alert(1)>';
  state.projects.push({ id: 'grow', siteId: 'hollow', kind: 'build', target: 'collector' });
  const before = copy(state), anatomy = anatomyView(state), html = anatomyPanel(state, { anatomy });
  assert.match(html, /Shared body space/); assert.match(html, /Structural load/);
  assert.match(html, /reserved/); assert.match(html, /reserved work/);
  assert.match(html, /&lt;img/); assert.doesNotMatch(html, /<img/);
  assert.doesNotMatch(html, /data-action=/, 'view must not create a second purchase or unauthorized control path');
  assert.match(anatomyOrganNote({ anatomy: anatomyOrganProfile('conduit') }), /when installed/);
  assert.equal(anatomyPanel(state, { anatomy: anatomyView(state, 'marsh') }), '');
  assert.equal(anatomyOrganNote({}), '');
  assert.deepEqual(state, before);
  const bad = anatomyPlan(state, 'does-not-exist', 'collector');
  assert.equal(bad.allowed, false); assert.match(bad.reason, /real location/);
});
