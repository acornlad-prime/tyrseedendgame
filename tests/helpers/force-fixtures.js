import assert from 'node:assert/strict';
import { CREATURES } from '../../src/engine.js';
import { addGroup, groupTotals } from '../../src/forces.js';

// Unit scenarios may begin with deployed bodies. Their actual capital and carried
// reserve are paid from the named source; action-only campaign drivers never use this.
export function paidGroup(state, formId, siteId, { fundingSiteId = 'hollow', count = 1, biomass = 0 } = {}) {
  const definition = CREATURES.find(form => form.id === formId);
  assert.ok(definition);
  const source = state.sites.find(site => site.id === fundingSiteId);
  const capital = Array.from({ length: count }, () => definition.cost);
  const cost = definition.cost * count;
  assert.ok(source?.owned && source.biomass >= cost + biomass, 'the fixture must fund its bodies and supplies');
  source.biomass -= cost + biomass;
  state.stats.spent += cost;
  const group = addGroup(state, { actorId: 'player', formId, capital, siteId, biomass });
  state.creatures = groupTotals(state);
  state.biomass = state.sites.filter(site => site.owned).reduce((total, site) => total + site.biomass, 0);
  return group;
}
