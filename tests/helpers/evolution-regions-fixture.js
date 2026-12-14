import { createGame, ORGANS } from '../../src/engine.js';
import { createAccessAgreement } from '../../src/governance.js';
import { anatomyView } from '../../src/anatomy.js';
import { createEvolutionRegions, evolutionRegionsAction, evolutionRegionsTick, evolutionRegionsWork, evolutionRegionsBiomassDemand, evolutionRegionsSpaceReserved } from '../../src/evolution-regions.js';

const at = (s, id) => s.sites.find(x => x.id === id);
export const regionalFixtureApi = {
  note() {},
  projectReason(s, cost, site) { return site.biomass < cost ? 'Need material in the exact reserve.' : ''; },
  evolutionRegionsSpaceReason(s, site, extra) {
    // The worker branch has no root integration yet. Removing this state before
    // measuring, then subtracting it once, also works after root integration.
    return anatomyView({ ...s, evolutionRegions: undefined }, site).space.free - evolutionRegionsSpaceReserved(s, site) + 1e-8 < extra ? 'Not enough shared terrain space.' : '';
  },
};
/** PREPARED, not an earned campaign: stocks, roots, anatomy, consent and source
 * damage are fixture inputs. Response capital and upkeep are then actually paid.
 * Main engine simulation is deliberately not represented by these focused ticks. */
export function preparedRegionalConsequences({ all = false, respond = true, active = false } = {}) {
  const s = createGame(); s.evolutionRegions = createEvolutionRegions(s);
  s.campaign.act = all ? 4 : 2; s.campaign.path = all ? 'partnership' : null; s.campaign.policies.feed = 'mixed'; s.campaign.city.status = all ? 'aided' : 'unresolved';
  s.flags = { encounter: true, echo: true, pactOffered: true }; s.actors.directorate.defeated = true;
  const sites = all ? ['hollow', 'marsh', 'reservoir', 'city', 'quarry', 'coast', 'forest', 'granary', 'floodplain', 'archipelago'] : ['hollow', 'marsh', 'reservoir', 'city'];
  for (const id of sites) {
    const site = at(s, id); Object.assign(site, { owned: true, discovered: true, health: 1, brownout: 0, biomass: 1500, reserve: 80 });
    for (const [organId, count] of Object.entries({ heart: site.core ? 0 : 1, collector: 2, cortex: 1, feeder: 1 })) {
      site.organs[organId] = count; site.organCosts[organId] = Array.from({ length: count }, (_, i) => Math.ceil(ORGANS.find(o => o.id === organId).cost * 1.25 ** i));
    }
  }
  for (const [id, faction] of Object.entries(s.campaign.factions)) { faction.relation = 60; createAccessAgreement(s, id); }
  s.regionalDevelopment.regions.marsh.ecology = .2; s.regionalDevelopment.regions.marsh.damage = .8;
  if (all) {
    s.regionalDevelopment.regions.quarry.infrastructure = .2; s.regionalDevelopment.regions.quarry.damage = .8;
    for (const id of ['forest', 'archipelago']) { s.regionalDevelopment.regions[id].ecology = .2; s.regionalDevelopment.regions[id].damage = .8; }
  }
  advanceRegionalFixture(s, all ? 120 : 70);
  if (respond) {
    const result = evolutionRegionsAction(s, 'life-evolve-region-respond', { id: 'glasswater_watershed', responseId: 'northwater_silt_screens' }, regionalFixtureApi);
    if (!result.ok) throw new Error(result.message);
    if (active) advanceRegionalFixture(s, 105); else advanceRegionalFixture(s, 12);
  }
  s.selectedSite = 'reservoir'; s.paused = true; s.biomass = s.sites.filter(x => x.owned).reduce((n, x) => n + x.biomass, 0);
  for (const o of ORGANS) s.organs[o.id] = s.sites.filter(x => x.owned).reduce((n, x) => n + x.organs[o.id], 0);
  return s;
}
export function advanceRegionalFixture(s, seconds, { rate = 1, pay = true, service = 1, maintenance = 1 } = {}) {
  for (let i = 0; i < seconds; i++) {
    const siteRates = Object.fromEntries(s.sites.map(site => {
      const due = evolutionRegionsBiomassDemand(s, site), amount = pay ? Math.min(due, site.biomass) : 0;
      site.biomass -= amount; s.stats.spent += amount;
      return [site.id, { evolutionRegionsUpkeep: amount, service, maintenanceFactor: maintenance }];
    }));
    const evolutionRegionsRates = Object.fromEntries(evolutionRegionsWork(s).map(j => [j.id, { rate, reason: rate ? '' : 'Waiting for attention' }]));
    s.elapsed++; evolutionRegionsTick(s, { siteRates, evolutionRegionsRates }, 1, regionalFixtureApi);
  }
}
