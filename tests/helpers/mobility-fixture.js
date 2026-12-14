import assert from 'node:assert/strict';
import { createGame, act, ORGANS, DISCOVERIES } from '../../src/engine.js';
import { step, resolveSupplementalStory } from './story-driver.js';
import { createAccessAgreement } from '../../src/governance.js';

export const copy = value => structuredClone(value);
export const site = (state, id = 'orbital') => state.sites.find(location => location.id === id);
export const near = (actual, expected, label = 'value') => assert.ok(Math.abs(actual - expected) < 1e-6, `${label}: ${actual} versus ${expected}`);
export function command(state, action, payload = {}) {
  const result = act(state, action, payload);
  assert.equal(result.ok, true, `${action} ${JSON.stringify(payload)}: ${result.message}`);
  return result;
}
export function run(state, seconds) {
  for (let elapsed = 0; elapsed < seconds; elapsed += .25) {
    resolveSupplementalStory(state);
    if (state.event) {
      const preferred = state.event.choices.find(choice => ['listen', 'consider', 'continue'].includes(choice.id)) || state.event.choices[0];
      command(state, 'choice', { id: preferred.id });
    }
    step(state, .25);
  }
  resolveSupplementalStory(state);
  if (state.event) {
    const preferred = state.event.choices.find(choice => ['listen', 'consider', 'continue'].includes(choice.id)) || state.event.choices[0];
    command(state, 'choice', { id: preferred.id });
  }
}
export function anatomy(state, siteId, counts) {
  const location = site(state, siteId);
  for (const [id, count] of Object.entries(counts)) {
    const definition = ORGANS.find(organ => organ.id === id);
    location.organs[id] = count;
    location.organCosts[id] = Array.from({ length: count }, (_, index) => Math.ceil(definition.cost * 1.25 ** index));
  }
  const central = state.sites.filter(location => location.owned && !state.campaign.daughters.some(mind => ['entrusted', 'independent'].includes(mind.status) && mind.holdings.includes(location.id)));
  for (const definition of ORGANS) state.organs[definition.id] = central.reduce((sum, location) => sum + location.organs[definition.id], 0);
  state.biomass = central.reduce((sum, location) => sum + location.biomass, 0);
}

// A developed, paid-capital accounting fixture. The fresh journey separately
// earns its research, organs, access, ark and carried anatomy through actions.
export function mobileBody() {
  const state = createGame();
  state.campaign.act = 4; state.campaign.path = 'partnership'; state.campaign.city.status = 'aided';
  state.actors.directorate.defeated = true;
  state.flags = { encounter: true, echo: true, pactOffered: true };
  state.discoveries = DISCOVERIES.map(pattern => pattern.id);
  for (const [id, faction] of Object.entries(state.campaign.factions)) {
    createAccessAgreement(state, id); faction.relation = 60; faction.cooldown = 10000;
  }
  site(state, 'hollow').biomass = 50000;
  anatomy(state, 'hollow', { cortex: 6, solar: 2 });
  Object.assign(site(state), { owned: true, discovered: true, biomass: 10000, structures: [{ id: 'orbital_nursery', cost: 1400 }], infrastructureCost: 1400 });
  anatomy(state, 'orbital', { heart: 1, cortex: 3, solar: 2, reef: 2, mobile_nursery: 1 });
  state.selectedSite = 'orbital';
  command(state, 'land-permission', { siteId: 'orbital', purpose: 'ark' });
  command(state, 'build', { id: 'ark', siteId: 'orbital' });
  run(state, 420);
  assert.equal(site(state).organs.ark, 1);
  command(state, 'ark-mobilize', { siteId: 'orbital' });
  return state;
}

// Exact helper text read from the root-owned file before the filesystem reset.
// Append to tests/helpers/mobility-fixture.js if it is not already exported.
// Civic institutions now invest independently. A scenario that needs a willing
// partner's capital must actually help it fund that share, not assign a bank.
export function fundInstitution(state, actorId, amount = 200) {
  const bank=state.campaign.factions[actorId];
  for(let gifts=0;bank.biomass<amount&&gifts<30;gifts++){
    if(bank.giftCooldown>0)run(state,Math.ceil(bank.giftCooldown)+1);
    command(state,'diplomatic-gift',{id:actorId});
  }
  assert.ok(bank.biomass>=amount,`${actorId} must retain ${amount} real biomass`);
}
