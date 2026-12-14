// Prepared browser-dispatch coverage only, not an earned campaign or balance claim.
// Keep this helper separate from node:test modules: importing it registers no tests.
import assert from 'node:assert/strict';
import { createGame, getView, restoreGame, DISCOVERIES } from '../../src/engine.js';
import { addGroup } from '../../src/forces.js';
import { anatomy, command, run, site } from './mobility-fixture.js';
import { paidGroup } from './force-fixtures.js';

export function preparedHostileShoreUI() {
  const state = createGame();
  state.campaign.act = 5; state.campaign.path = 'partnership'; state.campaign.city.status = 'aided';
  state.actors.directorate.defeated = true;
  state.flags = { encounter: true, echo: true, pactOffered: true };
  state.discoveries = DISCOVERIES.map(pattern => pattern.id);
  site(state, 'hollow').biomass = 10000;
  anatomy(state, 'hollow', { cortex: 6, solar: 2 });
  Object.assign(site(state, 'cinderbelt'), { owned: true, discovered: true, biomass: 6000 });
  anatomy(state, 'cinderbelt', { heart: 1, solar: 1, collector: 1 });
  // The prepared hull, formations and carried provisions debit named local stocks.
  site(state, 'hollow').biomass -= 2200; state.stats.spent += 2200;
  site(state, 'cinderbelt').biomass -= 1500;
  Object.assign(state.late.ark, { built: true, capital: 2200, siteId: 'orbital', location: 'cinderbelt', launched: true, biomass: 1500 });
  const groupIds = [];
  for (let i = 0; i < 2; i++) {
    const group = paidGroup(state, 'colossus', 'cinderbelt', { fundingSiteId: 'cinderbelt', count: 3, biomass: 60 });
    command(state, 'group-embark', { groupId: group.id }); groupIds.push(group.id);
  }
  state.late.mother.biomass -= 1100; state.late.mother.spent += 1100;
  addGroup(state, { actorId: 'mother', formId: 'colossus', capital: [450, 450], siteId: 'pelagos', biomass: 200 });
  state.late.mother.opposed = true; state.late.mother.stage = 'demands';
  anatomy(state, 'hollow', {});
  // This short real voyage establishes arrival without directly changing control.
  command(state, 'voyage', { id: 'pelagos' }); run(state, 240);
  state.selectedSite = 'pelagos'; state.paused = true;
  assert.equal(state.late.ark.location, 'pelagos'); assert.equal(state.late.ark.voyage, null);
  assert.equal(site(state, 'pelagos').owned, false); assert.equal(site(state, 'pelagos').organs.heart, 0);
  assert.equal(getView(state).late.ark.hostileShore, true);
  assert.ok(groupIds.every(id => state.forces.groups.find(group => group.id === id)?.location.kind === 'ark'));
  assert.deepEqual(restoreGame(structuredClone(state)), state);
  return { state, groupIds };
}
