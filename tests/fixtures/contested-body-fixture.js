// Prepared native geography/anatomy, not an earned campaign. Individual tests
// must purchase commitments and advance their actual native work owners.
import { createGame } from '../../src/engine.js';
import { createContestedBody, contestedBodyGuard, contestedBodyTick } from '../../src/contested-body.js';
import { livingPlanetAction } from '../../src/living-planet.js';
import { hungerServicesAction } from '../../src/hunger-services.js';
import { regionalDevelopmentAction } from '../../src/regional-development.js';
export const at = (s, id) => s.sites.find(t => t.id === id);
export function preparedBody() {
  const s = createGame('hollow', { initializeMicrobial: false });
  s.event = null; s.lifeStory.pending = null; s.livingEarthStory.pending = null; s.campaign.act = 4; s.campaign.policies.feed = 'cultivate';
  s.discoveries = [...new Set([...s.discoveries, 'rooting', 'language', 'mobility', 'symbiosis', 'continental'])];
  for (const id of ['hollow', 'marsh', 'quarry', 'reservoir', 'foundry', 'floodplain', 'plateau', 'metropolis', 'granary', 'uplands', 'coast']) {
    const t = at(s, id); t.owned = t.discovered = true; t.ruined = false; t.health = 1; t.biomass = 5000; t.reserve = 0;
    Object.assign(t.organs, { collector: 8, cortex: 1, feeder: 2, conduit: 1 });
    if (id !== 'hollow') { t.core = false; t.organs.heart = 0; }
  }
  for (const [id, bank] of Object.entries(s.campaign.factions)) {
    bank.treaty = true; bank.relation = 70; bank.biomass = 5000;
    const sites = s.sites.filter(t => t.owner === id).map(t => t.id);
    s.governance.agreements.push({ id: `body-access-${id}`, kind: 'access', status: 'active', participants: [id], siteIds: sites });
    s.governance.agreements.push({ id: `body-land-${id}`, kind: 'land-permission', status: 'active', participants: [id], siteIds: sites, rights: { purpose: 'infrastructure' } });
  }
  s.contestedBody = createContestedBody(s); s.selectedSite = 'marsh'; return s;
}
export const bodyApi = {
  nativeTargetVisible: (s, id) => !!at(s, id)?.discovered,
  contestedBodyGuards: true, contestedBodyEffectsConnected: true, contestedBodyEnvironmentConnected: true,
  authorityReason: () => '', frontierSpaceReason: () => '', projectReason: () => '',
  forecast: s => ({ siteRates: Object.fromEntries(s.sites.map(t => [t.id, { maintenanceFactor: 1, service: 1 }])) }),
  command(s, action, payload) {
    const guard = contestedBodyGuard(s, action, payload, bodyApi); if (guard) return { ok: false, message: guard };
    return livingPlanetAction(s, action, payload, bodyApi) || hungerServicesAction(s, action, payload, bodyApi) || regionalDevelopmentAction(s, action, payload, bodyApi);
  },
  contestedBodyEnvironmentalImpact(s, { targetId, waterDelta, soilDelta }) {
    const p = s.livingPlanet.regions[targetId].pools, oldWater = p.water, oldSoil = p.soil;
    p.water = Math.max(0, Math.min(1, p.water + waterDelta)); p.soil = Math.max(0, Math.min(1, p.soil + soilDelta));
    return { waterDelta: p.water - oldWater, soilDelta: p.soil - oldSoil };
  },
};
export function bodyForecast(s, extras = {}) {
  return { siteRates: Object.fromEntries(s.sites.map(t => [t.id, { maintenanceFactor: 1, service: 1, gather: 0, ...(extras[t.id] || {}) }])) };
}
export function bodyTick(s, dt, f = bodyForecast(s), api = bodyApi) { s.elapsed += dt; contestedBodyTick(s, f, dt, api); }

/** Browser/native seam fixture. Reuses the established strictly restorable
 * prepared anatomy, exact organCosts and declared legacy access provenance.
 * No new contested commitment or completed work is inserted. */
export async function preparedContestedBodyNative() {
  const { preparedCoexistenceBody, coexistenceCommand } = await import('../helpers/coexistence-fixtures.js');
  const s = preparedCoexistenceBody();
  s.contestedBody ||= createContestedBody(s);
  // Explicit prepared starting metabolism, with the helper's legacy provenance.
  s.hungerSovereignty.strategy = 'cultivation'; s.campaign.policies.feed = 'cultivate';
  s.selectedSite = 'marsh'; coexistenceCommand(s, 'speed', { value: 1 }); s.paused = true;
  return s;
}

export async function preparedContestedWatershedNative() {
  const { ORGANS, act } = await import('../../src/engine.js');
  const { createAccessAgreement } = await import('../../src/governance.js');
  const s = await preparedContestedBodyNative();
  for (const id of ['foundry', 'floodplain']) {
    const t = at(s, id); Object.assign(t, { owned: true, discovered: true, health: 1, biomass: 5000, reserve: 80, administration: 'negotiated' });
    for (const [organId, n] of Object.entries({ heart: 1, collector: 8, cortex: 3, senses: 1, conduit: 1, feeder: 2 })) {
      t.organs[organId] = n; t.organCosts[organId] = Array.from({ length: n }, (_, i) => Math.ceil(ORGANS.find(o => o.id === organId).cost * 1.25 ** i));
    }
    const faction = s.campaign.factions[t.owner]; faction.biomass = 5000; faction.relation = 70;
    // A declared existing treaty in a prepared fixture, never an earned grant.
    const civic = s.civicPowers; delete s.civicPowers; createAccessAgreement(s, t.owner); s.civicPowers = civic;
  }
  s.selectedSite = 'foundry'; const q = act(s, 'speed', { value: 1 }); if (!q.ok) throw new Error(q.message); s.paused = true;
  return s;
}
