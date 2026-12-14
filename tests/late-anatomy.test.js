import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, getView, restoreGame, ORGANS, CREATURES } from '../src/engine.js';
import { ORGANS as BASE_ORGANS, CREATURES as BASE_CREATURES, SITES as BASIN } from '../src/content.js';

import {step,resolveSupplementalStory} from './helpers/story-driver.js';

const site = (s, id = 'hollow') => s.sites.find(x => x.id === id);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} versus ${b}`);
const run = (s, duration) => { for (let t = 0; t < duration; t += .25) step(s, .25); };
function command(s, action, payload = {}) { resolveSupplementalStory(s); const result = act(s, action, payload); assert.equal(result.ok, true, result.message); }
function sync(s) {
  s.biomass = s.sites.filter(x => x.owned).reduce((sum, x) => sum + x.biomass, 0);
  for (const organ of ORGANS) s.organs[organ.id] = s.sites.filter(x => x.owned).reduce((sum, x) => sum + x.organs[organ.id], 0);
}
function anatomy(s, counts, id = 'hollow') {
  for (const [key, count] of Object.entries(counts)) {
    const definition = ORGANS.find(o => o.id === key);
    site(s, id).organs[key] = count;
    site(s, id).organCosts[key] = Array.from({ length: count }, (_, i) => Math.ceil(definition.cost * 1.25 ** i));
  }
  sync(s);
}
function quiet() {
  const s = createGame();
  s.actors.directorate.defeated = true;
  s.flags = { encounter: true, echo: true, pactOffered: true };
  return s;
}

test('fuel is paid from opening local reserves and its forecast equals executed net biomass', () => {
  const s = quiet();
  site(s).biomass = .1;
  anatomy(s, { furnace: 1, refinery: 1 });
  const before = s.biomass, spent = s.stats.spent;
  const forecast = getView(s);
  near(forecast.siteRates.hollow.fuelFactor, .5);
  near(forecast.siteRates.hollow.fuel, .4);
  step(s, .25);
  near(s.biomass - before, forecast.biomassRate * .25);
  near(s.stats.spent - spent, .1);
  assert.ok(s.biomass >= 0);
  assert.equal(getView(s).siteRates.hollow.fuelFactor, 1, 'newly gathered stock fuels the next cycle');

  site(s).biomass = 0; sync(s);
  const empty = getView(s).siteRates.hollow;
  assert.equal(empty.fuel, 0);
  assert.equal(empty.gather, 0, 'future extraction cannot fund the furnace that extraction needs');
  step(s, .25);
  assert.equal(s.biomass, 0);
});

test('maintenance shortages allow a grace period, damage tissue, and recover with paid healing', () => {
  const s = quiet();
  site(s).biomass = 100;
  anatomy(s, { deepcortex: 2 });
  const deficit = getView(s).siteRates.hollow.deficitFraction;
  assert.ok(deficit > 0);
  run(s, 60);
  assert.equal(site(s).health, 1);
  step(s, .25);
  near(site(s).health, 1 - .25 * deficit / 240);
  anatomy(s, { collector: 4 });
  const before = site(s).health, stock = s.biomass, forecast = getView(s);
  assert.ok(forecast.siteRates.hollow.healing > 0);
  step(s, .25);
  near(site(s).health - before, forecast.siteRates.hollow.healingRate * .25);
  near(s.biomass - stock, forecast.biomassRate * .25);
  assert.equal(site(s).brownout, 0);
  assert.equal(s.ending, null);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('an uncorrected maintenance failure destroys the branch but a real reserve heart survives', () => {
  const s = quiet();
  Object.assign(site(s, 'marsh'), { owned: true, discovered: true });
  anatomy(s, { heart: 1 }, 'marsh');
  anatomy(s, { deepcortex: 12 });
  run(s, 360);
  assert.equal(site(s).owned, false);
  assert.equal(site(s, 'marsh').owned, true);
  assert.equal(s.ending, null);
  assert.equal(s.stats.branchesLost, 1);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('a sibling uses its own material and knowledge before consensual fusion transfers actual assets', () => {
  const s = quiet();
  Object.assign(s.campaign, { act: 3, path: 'partnership' });
  s.campaign.city.status = 'aided';
  s.elapsed = 120;
  site(s).biomass = 2000;
  anatomy(s, { cortex: 2, collector: 2 });
  step(s, .25);
  const sibling = s.sibling;
  assert.equal(sibling.awakened, true);
  const body = site(s, sibling.holdings[0]);
  assert.equal(body.owner, 'sibling');
  assert.equal(body.owned, false);
  assert.equal(body.organs.heart, 1);
  near(body.biomass, sibling.biomass);
  assert.equal(act(s, 'colonize', { siteId: body.id }).ok, false);
  const playerBefore = s.biomass, siblingBefore = sibling.biomass;
  command(s, 'sibling-gift');
  near(s.biomass, playerBefore - 60);
  near(sibling.biomass, siblingBefore + 60);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
  for (let i = 0; i < 2; i++) { run(s, 30); command(s, 'sibling-gift'); }
  command(s, 'sibling-pact');
  run(s, 60);
  assert.equal(sibling.pact, true);
  assert.equal(body.owner, 'sibling', 'a pact preserves the independent body');
  assert.ok(sibling.spent > 0);
  assert.ok(sibling.discoveries.some(id => !['language', 'rooting'].includes(id)), 'independent research completes');
  const learned = [...sibling.discoveries];
  command(s, 'sibling-fuse');
  run(s, 120);
  assert.equal(sibling.fused, true);
  assert.equal(body.owned, true);
  assert.equal(body.owner, null);
  assert.equal(body.organs.heart, 1);
  assert.equal(sibling.biomass, 0);
  assert.ok(learned.every(id => s.discoveries.includes(id)));
  assert.ok(sibling.perspective);
  assert.deepEqual(restoreGame(structuredClone(s)), s);
});

test('sibling imports reject mismatched ownership and duplicated spendable reserve totals', () => {
  const s = quiet();
  s.campaign.act = 3; s.campaign.city.status = 'aided'; s.elapsed = 120;
  step(s, .25);
  for (const mutate of [
    raw => { site(raw, raw.sibling.holdings[0]).owned = true; },
    raw => { site(raw, raw.sibling.holdings[0]).owner = null; },
    raw => { raw.sibling.biomass += 1; },
    raw => { raw.sibling.holdings.push(raw.sibling.holdings[0]); },
    raw => { raw.sibling.project = { id: 'r50', kind: 'build', target: 'feeder', siteId: 'hollow', cost: 18, progress: 0, duration: 14 }; },
  ]) {
    const invalid = structuredClone(s); mutate(invalid);
    assert.throws(() => restoreGame(invalid));
  }
});

test('version-one and version-two memories add new anatomy fields without inventing installed organs', () => {
  for (const version of [1, 2]) {
    const legacy = quiet(); legacy.version = version;
    delete legacy.sibling; delete legacy.late; delete legacy.forces; delete legacy.governance;
    if (version === 1) { delete legacy.campaign; legacy.sites = legacy.sites.filter(x => BASIN.some(b => b.id === x.id)); }
    for (const organ of ORGANS.filter(o => !BASE_ORGANS.some(b => b.id === o.id))) {
      delete legacy.organs[organ.id];
      for (const location of legacy.sites) { delete location.organs[organ.id]; delete location.organCosts[organ.id]; }
    }
    for (const creature of CREATURES.filter(c => !BASE_CREATURES.some(b => b.id === c.id))) delete legacy.creatures[creature.id];
    for (const location of legacy.sites) for (const field of ['health', 'brownout', 'structures', 'infrastructureCost']) delete location[field];
    const restored = restoreGame(legacy);
    assert.equal(restored.version, createGame().version);
    assert.equal(restored.organs.furnace, 0);
    assert.equal(restored.creatures.gatherer, 0);
    assert.equal(site(restored).health, 1);
    assert.equal(site(restored).brownout, 0);
    assert.deepEqual(site(restored).structures, []);
    assert.equal(restored.sibling.awakened, false);
    near(restored.biomass, 12);
    assert.deepEqual(restoreGame(structuredClone(restored)), restored);
  }
});

test('current-version saves require valid new survival and anatomy fields', () => {
  const s = quiet();
  for (const mutate of [
    raw => { delete raw.sibling; },
    raw => { delete site(raw).health; },
    raw => { site(raw).health = 1.1; },
    raw => { site(raw).brownout = -1; },
    raw => { site(raw).infrastructureCost = NaN; },
    raw => { site(raw).structures = ['worldroot', 'worldroot']; },
    raw => { delete site(raw).organs.furnace; },
    raw => { delete site(raw).organCosts.furnace; },
    raw => { delete raw.creatures.gatherer; },
  ]) {
    const invalid = structuredClone(s); mutate(invalid);
    assert.throws(() => restoreGame(invalid));
  }
});
