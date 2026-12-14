import { step } from './story-driver.js';
import assert from 'node:assert/strict';
import { createGame, act, ORGANS } from '../../src/engine.js';
import { paidGroup } from './force-fixtures.js';

export const site = (state, id = 'hollow') => state.sites.find(location => location.id === id);
export const near = (actual, expected, label = 'value') => assert.ok(Math.abs(actual - expected) < 1e-6, `${label}: ${actual} versus ${expected}`);
export function command(state, action, payload = {}) {
  const result = act(state, action, payload);
  assert.equal(result.ok, true, `${action} ${JSON.stringify(payload)}: ${result.message}`);
  return result;
}
export function run(state, seconds) {
  for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += .25) step(state, Math.min(.25, seconds - elapsed));
}
export function anatomy(state, siteId, counts) {
  const location = site(state, siteId);
  for (const [id, count] of Object.entries(counts)) {
    const definition = ORGANS.find(organ => organ.id === id);
    location.organs[id] = count;
    location.organCosts[id] = Array.from({ length: count }, (_, index) => Math.ceil(definition.cost * 1.25 ** index));
  }
  const commanded = state.sites.filter(location => location.owned && !state.campaign.daughters.some(mind => ['entrusted', 'independent'].includes(mind.status) && mind.holdings.includes(location.id)));
  for (const definition of ORGANS) state.organs[definition.id] = commanded.reduce((sum, location) => sum + location.organs[definition.id], 0);
  state.biomass = commanded.reduce((sum, location) => sum + location.biomass, 0);
}

// A prepared regional scenario isolates governance accounting. The separate
// action-only journey still proves progression from a completely fresh life.
export function preparedRegion() {
  const state = createGame();
  state.campaign.act = 2;
  state.campaign.city.status = 'aided';
  state.flags = { encounter: true, echo: true, pactOffered: true };
  state.actors.directorate.defeated = true;
  state.discoveries = ['language', 'rooting', 'delegation'];
  site(state).biomass = 3000;
  Object.assign(site(state, 'marsh'), { owned: true, discovered: true, biomass: 1000, reserve: 240 });
  anatomy(state, 'hollow', { cortex: 3, collector: 2 });
  anatomy(state, 'marsh', { heart: 1, nursery: 1, collector: 2, cortex: 1 });
  return state;
}

export function delegatedRegion({ stationedBody = false } = {}) {
  const state = preparedRegion();
  const group = stationedBody ? paidGroup(state, 'warden', 'marsh', { biomass: 20 }) : null;
  command(state, 'delegate', { siteId: 'marsh' });
  for (let elapsed = 0; elapsed < 180 && !state.campaign.daughters.length; elapsed += .25) step(state, .25);
  assert.equal(state.campaign.daughters.length, 1, 'the paid delegation action must create the actor');
  return { state, mind: state.campaign.daughters[0], group };
}

export function waitForIdleMind(state, mind, limit = 1800) {
  for (let elapsed = 0; elapsed < limit && mind.project; elapsed += .25) step(state, .25);
  assert.equal(mind.project, null, 'the actor must have an opportunity to finish her funded commitment');
}
