import { createContestedPolitics, contestedPoliticsTick, contestedPoliticsAction, contestedPoliticsPlanPreference } from '../../src/contested-politics.js';
import { createHumanAgendas, observeHumanAgendas, humanAgendasTick, humanAgendasAction, humanAgendasActionReason, humanAgendaAccess, humanAgendaObserver } from '../../src/human-agendas.js';
import { createAccessAgreement, createGovernance } from '../../src/governance.js';
import { createInstitutions, institutionsTick, institutionResidentProject, transferCivicPopulation } from '../../src/institutions.js';
export function politicsFixture(actorId = 'cities') {
  const site = (id, owner, neighbors) => ({ id, name: id, owner, neighbors, population: 200000, industry: 20, biomass: 10000, health: 1, owned: true, discovered: true, administration: 'negotiated', organs: {}, act: 3, regen: 0, feedstock: 10000 });
  const s = { elapsed: 0, selectedSite: 'coast', totalGathered: 0, stats: { spent: 0, gathered: 0, lost: 0 }, discoveries: ['language'], event: null, ending: null,
    sites: [site('coast', actorId, ['garden']), site('garden', actorId, ['coast'])],
    campaign: { act: 3, daughters: [], policies: { mind: 'central', feed: 'cultivate', authority: 'negotiated' }, city: { population: 0, status: 'untouched', arrears: 0 }, factions: Object.fromEntries(['cities', 'directorate', 'renewal', 'combine'].map(id => [id, { biomass: 10000, spent: 0, earned: 0, knownSites: ['coast', 'garden'], knownCapabilities: [], relation: 0, project: null }])) },
    lifeAccount: { receipts: [], domainLosses: [] }, hungerIncorporation: { jobs: [], batches: [] }, hungerMinds: { people: [], jobs: [] }, hungerResponse: { reports: [], convoys: [] }, hungerDomains: { jobs: [] }, hungerSwarm: { jobs: [] },
    institutions: createInstitutions(), forces: { serial: 0, groups: [], operations: [], occupations: [] }, settlements: { cohorts: [], programs: [] }, evolutionSociety: { households: [] }, livingPlanet: { regions: { coast: { policy: 'balanced' }, garden: { policy: 'balanced' } } },
    civicPowers: { charters: [], institutions: [], emergencies: [] } };
  s.governance = createGovernance(); const civic = s.civicPowers; delete s.civicPowers; createAccessAgreement(s, actorId); s.civicPowers = civic;
  s.humanAgendas = createHumanAgendas(s); s.contestedPolitics = createContestedPolitics(s); return s;
}
export const politicsApi = { nativeTargetVisible: (s, id) => s.sites.find(t => t.id === id)?.discovered === true, transferPopulation: transferCivicPopulation, humanAgendaAccess, humanAgendaObserver,
  humanAgendasAction: (s, a, p) => humanAgendasAction(s, a, p, politicsApi),
  humanAgendasActionReason: (s, a, p) => humanAgendasActionReason(s, a, p, politicsApi),
  institutionResidentProject: (s, actor, kind, id) => institutionResidentProject(s, actor, kind, id, politicsApi),
  contestedPoliticsPlanPreference };
export function politicsHarm(s, outcome = 'consumed') {
  s.lifeAccount.receipts.push({ sourceSystem: 'incorporation', sourceId: `feed-${s.lifeAccount.receipts.length + 1}`, eventId: 'completion', at: s.elapsed, siteId: 'coast', domainId: null, outcome, people: 10, coercive: false, legacyLossRef: null });
  observeHumanAgendas(s, politicsApi);
}
/** Exercise actual native preparation, construction, upkeep and transfers; omit
 * unrelated autonomous owner choices so this focused fixture stays bounded. */
export function politicsStep(s, seconds = 1, options = {}) {
  for (let n = 0; n < seconds; n++) {
    s.elapsed++;
    if (options.suspendAuto !== false) {
      s.humanAgendas.nextDecisionAt = s.elapsed + 30;
      for (const p of Object.values(s.institutions.plans)) p.cooldown = 30;
      s.contestedPolitics.nextDecisionAt = s.elapsed + 30;
    }
    institutionsTick(s, { siteRates: Object.fromEntries(s.sites.map(t => [t.id, { maintenanceFactor: 1 }])) }, 1, politicsApi);
    humanAgendasTick(s, {}, 1, politicsApi);
    contestedPoliticsTick(s, {}, 1, politicsApi);
  }
}
export const politicsInitiative = s => s.contestedPolitics.initiatives.find(i => i.actorId === s.sites[0].owner) || s.contestedPolitics.initiatives[0];
export const politicsOffice = s => s.contestedPolitics.offices.find(i => i.actorId === s.sites[0].owner) || s.contestedPolitics.offices[0];
export function politicsStart(s, kind = 'consumed') { politicsHarm(s, kind); politicsStep(s); return politicsInitiative(s); }
export function politicsFund(s) { return contestedPoliticsAction(s, 'contested-politics-fund', { id: politicsInitiative(s).id, confirm: true }, politicsApi); }
export function politicsDemonstrate(s) {
  const investigation = politicsFund(s); if (!investigation.ok) throw new Error(investigation.message); politicsStep(s, 60);
  const alternative = politicsFund(s); if (!alternative.ok) throw new Error(alternative.message); politicsStep(s, 60);
  const def = { cities: 120, directorate: 150, combine: 180, renewal: 180 }[politicsInitiative(s).actorId]; politicsStep(s, def + 30);
  return politicsInitiative(s);
}
/** Earn peaceful evidence through actual independent construction, upkeep,
 * paid contract verification and the native public cooperation action. */
export function politicsCooperate(s) {
  const actorId = s.sites[0].owner, def = { cities: ['civic_utilities', 120], directorate: ['protected_refuge', 150], combine: ['alternative_factory', 180], renewal: ['independent_habitat', 180] }[actorId];
  const built = politicsApi.institutionResidentProject(s, actorId, def[0], 'coast'); if (!built.ok) throw new Error(built.message);
  politicsStep(s, def[1] + 60);
  const opened = humanAgendasAction(s, 'life-human-contract-open', { actorId, siteId: 'coast', sourceId: 'coast', institutionId: built.projectId }, politicsApi); if (!opened.ok) throw new Error(opened.message);
  const c = s.humanAgendas.contracts.find(c => c.id === opened.contractId); politicsStep(s, c.requiredSeconds);
  const result = humanAgendasAction(s, 'life-human-contract-cooperate', { id: c.id }, politicsApi); if (!result.ok) throw new Error(result.message);
  return c;
}
