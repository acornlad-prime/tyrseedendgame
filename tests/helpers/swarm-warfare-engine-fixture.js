import { createGame, restoreGame, step } from '../../src/engine.js';
import { paidGroup } from './force-fixtures.js';
// Authored local acceptance scenario, not an earned campaign checkpoint.
// Legacy strategy provenance is explicit. Organ capital and formations are paid
// from authored reserves; every raid, observation, operation and arrival is native.
export function createSwarmWarfareEngineFixture() {
  const s = createGame('hollow', { initializeMicrobial: false });
  const at = id => s.sites.find(t => t.id === id);
  s.campaign.act = 3; s.hungerSovereignty.strategy = 'migratory'; s.hungerSovereignty.strategyOrigin = 'legacy';
  s.discoveries.push('rooting', 'mobility', 'sovereignty'); s.flags = { encounter: true, echo: true, pactOffered: true };
  const home = at('hollow'), target = at('marsh'), refuge = at('quarry'); home.biomass = 10000;
  const organ = (site, id, costs) => { site.organs[id] = costs.length; site.organCosts[id] = costs; site.biomass -= costs.reduce((a,b)=>a+b,0); s.stats.spent += costs.reduce((a,b)=>a+b,0); };
  organ(home, 'collector', [30,30]); organ(home, 'senses', [30]); organ(home, 'feeder', [40]); organ(home, 'cortex', [45,45]);
  target.discovered = true; target.owned = false; target.owner = 'cities'; target.population = 100; target.industry = 8;
  refuge.discovered = refuge.owned = true; refuge.owner = null; refuge.biomass = 1000; organ(refuge, 'heart', [100]); organ(refuge, 'collector', [30,30,30,30,30,30]);
  Object.assign(s.campaign.factions.cities, { relation: -70, treaty: false, biomass: 5000 });
  const guards = paidGroup(s, 'warden', home.id, { count: 10 }), carriers = paidGroup(s, 'carrier', home.id, { count: 2 });
  const payload = { sourceId: home.id, siteId: target.id, groupIds: [guards.id, carriers.id], count: 60, support: 1000, withdrawAt: .2 };
  return { state: restoreGame(structuredClone(s)), payload };
}
export function advanceSwarmWarfareUntil(s, predicate, maxSeconds = 600) {
  const end = s.elapsed + maxSeconds;
  while (!predicate() && s.elapsed < end) { const before = s.elapsed; step(s, .25); if (s.elapsed !== before + .25) throw new Error(`Native step blocked at ${s.elapsed}: ${JSON.stringify({paused:s.paused,event:s.event,ending:s.ending,objectives:s.livingConflict.objectives,plans:s.livingConflict.plans,ops:s.forces.operations})}`); }
  if (!predicate()) throw new Error(`Scenario deadline: ${JSON.stringify({raid:s.swarmRaids.records,plans:s.livingConflict.plans,objectives:s.livingConflict.objectives})}`);
}
