/** PREPARED scenario, not an action-earned campaign. Normal payments, operation
 * launch, consent, return journeys and settlement rules run after preparation. */
import { createGame, act } from '../../src/engine.js';
import { createEvolutionConflicts, evolutionConflictsTick, evolutionConflictsOperationReason, evolutionConflictsWorkCompleted } from '../../src/evolution-conflicts.js';
import { addGroup, forcesAction, launchOperation } from '../../src/forces.js';
import { governanceAction, createAccessAgreement } from '../../src/governance.js';
import { campaignAction } from '../../src/campaign.js';
import { institutionsAction, transferCivicPopulation } from '../../src/institutions.js';
import { dominionAction } from '../../src/dominion.js';
import { regionalDevelopmentAction } from '../../src/regional-development.js';
export const at = (s, id) => s.sites.find(x => x.id === id);
export const conflictForecast = s => ({ operationAttentionAvailable: 100, siteRates: Object.fromEntries(s.sites.filter(x => x.owned).map(x => [x.id, { service: 1, maintenanceFactor: 1, gather: 0 }])), dominionRates: Object.fromEntries(s.dominion.jobs.map(j => [j.id, { rate: 1 }])), regionalDevelopmentRates: Object.fromEntries(s.regionalDevelopment.projects.map(j => [j.id, { rate: 1 }])) });
export const conflictApi = {
  home: s => at(s, 'hollow'), note() {}, attention: () => 100, usedAttention: () => 0,
  projectReason: (s, cost, site) => !site?.owned || site.biomass < cost ? 'The source cannot pay this commitment.' : '',
  transferPopulation: transferCivicPopulation, forecast: conflictForecast,
  conflictOperationReason: evolutionConflictsOperationReason, conflictWorkCompleted: evolutionConflictsWorkCompleted,
  command(s, action, payload) {
    for (const fn of [forcesAction, governanceAction, institutionsAction, dominionAction, regionalDevelopmentAction]) { const result = fn(s, action, payload, conflictApi); if (result) return result; }
    if (action === 'diplomatic-gift') return campaignAction(s, action, payload, conflictApi);
    return act(s, action, payload);
  },
};
export function prepareConflictState() {
  const s = createGame(); s.campaign.act = 3; s.elapsed = 100;
  s.discoveries.push(...['language', 'rooting', 'defense', 'mobility', 'delegation', 'sovereignty'].filter(id => !s.discoveries.includes(id)));
  s.evolutionConflicts = createEvolutionConflicts(); s.flags = { ...s.flags, encounter: true, echo: true, pactOffered: true };
  for (const site of s.sites) if (site.act <= 3) site.discovered = true;
  for (const id of ['hollow', 'uplands', 'metropolis', 'granary']) {
    const x = at(s, id); x.owned = true; x.health = 1; x.biomass = 4000;
    for (const [kind, cost] of [['heart', 100], ['collector', 28], ['nursery', 70], ['cortex', 55]]) if (!x.organs[kind]) { x.organs[kind] = 1; x.organCosts[kind] = [cost]; x.biomass -= cost; s.stats.spent += cost; }
  }
  createAccessAgreement(s, 'cities', conflictApi); s.campaign.factions.cities.relation = 50;
  for (const f of Object.values(s.campaign.factions)) f.biomass += 2000;
  for (const p of Object.values(s.institutions.plans)) p.cooldown = 90;
  return s;
}
export function paidEnemy(s, actorId, siteId, count = 2) {
  const capital = Array.from({ length: count }, () => 70), bank = s.campaign.factions[actorId];
  bank.biomass -= count * 70; bank.spent += count * 70;
  return addGroup(s, { actorId, formId: 'warden', capital, siteId, biomass: 0 });
}
export function prepareNurseryConflict({ refuse = false } = {}) {
  const s = prepareConflictState(), g = paidEnemy(s, 'directorate', 'plateau');
  s.campaign.factions.directorate.knownSites.push('uplands'); s.campaign.factions.directorate.relation = refuse ? -70 : -20;
  const launched = launchOperation(s, { actorId: 'directorate', kind: 'secure', sourceId: 'plateau', siteId: 'uplands', groupIds: [g.id], support: 80, withdrawAt: .4 }, conflictApi);
  if (!launched.ok) throw new Error(launched.message);
  discoverConflicts(s); s.selectedSite = 'uplands';
  return { state: s, enemy: g };
}
export function discoverConflicts(s) { evolutionConflictsTick(s, conflictForecast(s), .25, conflictApi); return s.evolutionConflicts.records; }
