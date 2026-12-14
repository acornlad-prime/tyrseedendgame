import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, restoreGame, getView } from '../src/engine.js';
import { step } from './helpers/story-driver.js';
import { advanceCampaign } from '../src/campaign.js';
import { launchOperation } from '../src/forces.js';
import { paidGroup } from './helpers/force-fixtures.js';
import { createAccessAgreement } from '../src/governance.js';
import { institutionsAction, institutionsTick, institutionsEffects, institutionsProjectAt, institutionsDisrupt, militaryStrategy, institutionsView, restoreInstitutions, createInstitutions } from '../src/institutions.js';
import { institutionsPanel } from '../src/institutions-ui.js';

const site = (s, id) => s.sites.find(x => x.id === id);
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);
const api = { note() {}, institutionsEffects, transferPopulation(s, fromId, toId, requested) {
  const from = site(s, fromId), to = site(s, toId);
  if (!from.neighbors.includes(toId) || from.owner !== to.owner) return 0;
  const reserved = s.settlements.cohorts.filter(c => c.location === 'site' && c.siteId === fromId).reduce((n, c) => n + c.count, 0);
  const moved = Math.max(0, Math.min(requested, from.population - reserved));
  from.population -= moved; to.population += moved;
  if (fromId === 'metropolis') s.campaign.city.population = from.population;
  return moved;
} };
function ready(actNumber = 3) {
  const s = createGame();
  s.flags = { encounter: true, echo: true, pactOffered: true };
  s.campaign.act = actNumber; s.campaign.path = 'partnership'; s.campaign.publicCause = 'A living public utility'; s.campaign.city.status = 'aided';
  for (const x of s.sites) if ((x.act || 1) <= actNumber) x.discovered = true;
  return s;
}
function tick(s, seconds, forecast = {}) { s.elapsed += seconds; institutionsTick(s, forecast, seconds, api); }
function native(s) {
  s.biomass = s.sites.filter(x => x.owned).reduce((n, x) => n + x.biomass, 0);
  return restoreGame(JSON.parse(JSON.stringify(s)));
}
function joint(s, kind, id) {
  const x = site(s, id); x.owned = true; s.selectedSite = id;
  s.campaign.factions[x.owner].relation = 30; createAccessAgreement(s, x.owner);
  // The fixture harvests real terrain through the ordinary action, rather than
  // inventing player or institution reserves to pay the commitment.
  for (let i = 0; i < 40; i++) assert.equal(act(s, 'feed', { siteId: id }).ok, true);
  for (const p of Object.values(s.institutions.plans)) p.cooldown = 90;
  const result = institutionsAction(s, 'institution-sponsor', { id: kind, siteId: id }, api);
  assert.equal(result.ok, true, result.message); return s.institutions.projects.find(p => p.id === result.projectId);
}

test('four strategies commit distinct real faction banks at supported places after a delay', () => {
  const s = ready(), opening = Object.fromEntries(Object.entries(s.campaign.factions).map(([id, f]) => [id, f.biomass]));
  tick(s, 29); assert.equal(s.institutions.projects.length, 0);
  tick(s, 1);
  assert.deepEqual(s.institutions.projects.map(p => p.kind), ['protected_refuge', 'civic_utilities', 'alternative_factory', 'ecology_restoration']);
  assert.deepEqual(s.institutions.projects.map(p => p.siteId), ['plateau', 'metropolis', 'foundry', 'forest']);
  for (const p of s.institutions.projects) {
    assert.equal(p.progress, 0); near(s.campaign.factions[p.actorId].biomass, opening[p.actorId] - p.paid.institution);
    near(s.campaign.factions[p.actorId].spent, p.paid.institution);
    assert.equal(institutionsEffects(s, p.siteId).industryMultiplier, 1);
  }
  tick(s, 180);
  assert.equal(institutionsEffects(s, 'plateau').defense, 4);
  assert.equal(institutionsEffects(s, 'metropolis').supply, 3);
  near(institutionsEffects(s, 'foundry').industryMultiplier, 1.18);
  assert.equal(institutionsEffects(s, 'forest').regen, 1);
  assert.deepEqual(native(s).institutions, s.institutions);
});

test('joint sponsorship debits both actual owners and withdrawal refunds only unfinished capital once', () => {
  const s = ready(), opening = s.campaign.factions.cities.biomass;
  const p = joint(s, 'civic_utilities', 'coast');
  assert.deepEqual(p.paid, { institution: 72, player: 48, institutionRefund: 0, playerRefund: 0, institutionLost: 0, playerLost: 0 });
  near(site(s, 'coast').biomass, 72); near(s.campaign.factions.cities.biomass, opening - 72);
  tick(s, 30);
  assert.equal(institutionsAction(s, 'institution-withdraw', { id: p.id }, api).ok, true);
  near(p.paid.playerRefund, 36); near(p.paid.institutionRefund, 54);
  near(site(s, 'coast').biomass, 108); near(s.campaign.factions.cities.biomass, opening - 18);
  near(s.stats.lost, 12); near(s.campaign.factions.cities.lost, 18);
  const saved = JSON.stringify(s);
  assert.equal(institutionsAction(s, 'institution-withdraw', { id: p.id }, api).ok, false);
  assert.equal(JSON.stringify(s), saved);
  assert.deepEqual(native(s).institutions, s.institutions);
});

test('loss of civic rights refunds unspent shares; capture destroys committed capital without gifting a captor', () => {
  for (const captured of [false, true]) {
    const s = ready(), p = joint(s, 'ecology_restoration', 'floodplain'); tick(s, 30);
    if (captured) { site(s, 'floodplain').owner = null; site(s, 'floodplain').administration = 'rule'; }
    else s.campaign.factions.renewal.treaty = false;
    tick(s, 1); assert.equal(p.status, 'abandoned');
    near(p.paid.institutionRefund, captured ? 0 : 72 * .8);
    near(p.paid.playerRefund, captured ? 0 : 48 * .8);
    assert.equal(institutionsEffects(s, 'floodplain').regen, 0);
    assert.deepEqual(native(s).institutions, s.institutions);
  }
});

test('a contest binds and disrupts one existing paid project, once, without damaging residents or industry', () => {
  const s = ready(); tick(s, 30);
  const p = institutionsProjectAt(s, 'plateau'), population = site(s, 'plateau').population, industry = site(s, 'plateau').industry;
  assert.equal(institutionsProjectAt(s, 'plateau', 'wrong-project'), null);
  assert.equal(institutionsDisrupt(s, p.id, api), true);
  const lost = s.campaign.factions.directorate.lost;
  assert.equal(institutionsDisrupt(s, p.id, api), false); near(s.campaign.factions.directorate.lost, lost);
  assert.equal(site(s, 'plateau').population, population); assert.equal(site(s, 'plateau').industry, industry);
  assert.equal(institutionsProjectAt(s, 'plateau'), null);
  assert.deepEqual(native(s).institutions, s.institutions);
});

test('completed assets spend continuing upkeep, cease when unfunded, and recover only from a real bank transfer', () => {
  const s = ready(); tick(s, 30); tick(s, 180);
  const p = s.institutions.projects.find(p => p.kind === 'protected_refuge'), bank = s.campaign.factions.directorate;
  const reserve = bank.biomass; tick(s, 1); near(bank.biomass, reserve - .035); near(p.upkeepPaid, .035);
  // Real diplomatic gifts move player biomass to the institution, not a free reset.
  const spent = bank.biomass; bank.biomass = 0; bank.spent += spent;
  tick(s, 1); assert.equal(p.status, 'suspended'); assert.equal(institutionsEffects(s, 'plateau').defense, 0);
  for (let i = 0; i < 30; i++) assert.equal(act(s, 'feed').ok, true);
  assert.equal(act(s, 'diplomatic-gift', { id: 'directorate' }).ok, true);
  tick(s, 1); assert.equal(p.status, 'active'); assert.equal(institutionsEffects(s, 'plateau').defense, 4);
  assert.deepEqual(native(s).institutions, s.institutions);
});

test('defensive refuges retain their paid protection during an actual hostile approach', () => {
  const s = ready(); tick(s, 30); tick(s, 180);
  for (let i = 0; i < 40; i++) assert.equal(act(s, 'feed', { siteId: 'hollow' }).ok, true);
  assert.equal(act(s, 'build', { id: 'senses', siteId: 'hollow' }).ok, true); step(s, 24);
  assert.equal(act(s, 'build', { id: 'cortex', siteId: 'hollow' }).ok, true); step(s, 30);
  s.campaign.policies.authority = 'rule'; s.discoveries.push('sovereignty');
  site(s, 'foundry').owned = true;
  for (let i = 0; i < 130; i++) assert.equal(act(s, 'feed', { siteId: 'foundry' }).ok, true);
  const g = paidGroup(s, 'warden', 'foundry', { fundingSiteId: 'foundry', count: 4 });
  const result = launchOperation(s, { actorId: 'player', kind: 'secure', sourceId: 'foundry', siteId: 'plateau', groupIds: [g.id], support: 70, withdrawAt: .4 }, api);
  assert.equal(result.ok, true, result.message); step(s, 40);
  const operation = s.forces.operations.find(o => o.id === result.operationId); assert.ok(operation.progress > 0);
  assert.equal(institutionsEffects(s, 'plateau').defense, 4);
  assert.deepEqual(native(s).institutions, s.institutions);
});

test('evacuation moves native people incrementally along a real legal neighbor and leaves located cohorts intact', () => {
  const s = ready(), source = site(s, 'metropolis'), target = site(s, 'granary'), original = source.population + target.population;
  s.settlements.serial = 1; s.settlements.cohorts.push({ id: 'passenger-1', count: source.population - 50000, originId: 'coast', civicId: 'cities', consent: 'voluntary', location: 'site', siteId: 'metropolis', embarkedAt: 0, settledAt: 0 });
  s.campaign.city.arrears = 45;
  // Engine integration uses its own safe native/cohort-aware transfer callback.
  step(s, 30); const p = s.institutions.projects.find(p => p.kind === 'evacuation');
  assert.ok(p); assert.equal(p.targetId, 'granary'); assert.equal(p.movedPopulation, 0);
  step(s, 30); assert.ok(p.movedPopulation > 0 && p.movedPopulation < 100000); assert.equal(source.population + target.population, original);
  assert.deepEqual(native(s).settlements.cohorts, s.settlements.cohorts);
  step(s, 90); assert.equal(p.status, 'completed'); assert.equal(p.movedPopulation, 50000);
  assert.equal(source.population, s.settlements.cohorts[0].count); assert.equal(source.population + target.population, original);
  assert.equal(s.campaign.city.population, source.population); assert.equal(s.settlements.cohorts[0].siteId, 'metropolis');
  assert.deepEqual(native(s).institutions, s.institutions);
});

test('evacuation abandons a captured destination and cannot move residents across a missing corridor', () => {
  const s = ready(); s.campaign.city.arrears = 30; tick(s, 30);
  const p = s.institutions.projects.find(p => p.kind === 'evacuation'); assert.ok(p);
  tick(s, 30); const moved = p.movedPopulation, population = site(s, 'metropolis').population;
  site(s, p.targetId).owner = 'combine'; tick(s, 1);
  assert.equal(p.status, 'abandoned'); assert.equal(p.movedPopulation, moved); assert.equal(site(s, 'metropolis').population, population);
  assert.ok(p.paid.institutionRefund > 0); assert.deepEqual(native(s).institutions, s.institutions);
});

test('industrial benefits modify the existing production pool once and ecology restores real finite terrain', () => {
  const s = ready(); tick(s, 30); tick(s, 180);
  const bank = s.campaign.factions.combine, before = bank.biomass, x = site(s, 'foundry');
  advanceCampaign(s, { siteRates: {} }, 1, api);
  near(bank.biomass - before, x.industry * .006 * 1.18);
  const wetland = site(s, 'forest'); wetland.feedstock -= 100;
  tick(s, 1); near(wetland.feedstock, 27901);
  s.mobility.stripped.forest = { consumed: 1000, yielded: 800, lostStock: 100 };
  const scarred = wetland.feedstock; tick(s, 1); near(wetland.feedstock, scarred);
  assert.deepEqual(native(s).institutions, s.institutions);
});

test('actor strategies use paid local supporters and stale border intelligence rather than omniscient targets', () => {
  const s = ready();
  for (const id of ['directorate', 'cities', 'combine', 'renewal']) { const decision = militaryStrategy(s, id, api); assert.equal(site(s, decision.sourceId).owner, id); assert.equal(decision.kind, 'defend'); }
  s.campaign.factions.combine.relation = -50; site(s, 'granary').owned = true;
  s.campaign.factions.combine.knownSites.push('granary');
  assert.equal(militaryStrategy(s, 'combine', api).kind, 'defend', 'a known map point is not a fresh report of a hostile body');
  tick(s, 30);
  const observed = militaryStrategy(s, 'combine', api); assert.equal(observed.kind, 'secure'); assert.equal(observed.targetId, 'granary');
  site(s, 'granary').owned = false;
  assert.equal(militaryStrategy(s, 'combine', api).targetId, 'granary', 'the decision uses its cached report, not hidden current ownership');
  tick(s, 30); assert.equal(militaryStrategy(s, 'combine', api).kind, 'defend');
});

test('offworld Directorate plans remain supported locally and never teleport formations or people', () => {
  const s = ready(5); tick(s, 30);
  const p = s.institutions.projects.find(p => p.actorId === 'directorate');
  assert.equal(p.kind, 'orbital_guard'); assert.equal(p.siteId, 'lunar_refuge');
  const decision = militaryStrategy(s, 'directorate', api); assert.equal(decision.sourceId, 'lunar_refuge'); assert.equal(decision.targetId, 'lunar_refuge');
  assert.equal(s.forces.groups.length, 0); assert.equal(site(s, 'lunar_refuge').population, 18000);
});

test('native records reject forged free capital, impossible timing, duplicated assets and malformed manifests', () => {
  const s = ready(); tick(s, 30); tick(s, 180); const original = structuredClone(s.institutions);
  for (const mutate of [m => { m.projects[0].paid.institution = 1; }, m => { m.projects[0].progress = 0; }, m => { m.projects[0].startedAt = s.elapsed; }, m => { m.projects[0].paid.institutionRefund = 1; }, m => { const p = structuredClone(m.projects[0]); p.id = `institution-${++m.serial}`; m.projects.push(p); }, m => { m.projects[0].movedPopulation = 1; }, m => { m.projects[0].siteId = 'invented'; }]) {
    const raw = structuredClone(original); mutate(raw); assert.throws(() => restoreInstitutions(raw, s));
  }
  const oldSpent = s.campaign.factions.directorate.spent; s.campaign.factions.directorate.spent = 0; assert.throws(() => restoreInstitutions(original, s)); s.campaign.factions.directorate.spent = oldSpent;
  assert.deepEqual(restoreInstitutions(null, s, true), createInstitutions());
});

test('legacy paid projects finish before new strategies start and migrations invent no assets', () => {
  const s = ready(), bank = s.campaign.factions.directorate;
  bank.biomass -= 80; bank.spent += 80; bank.project = { id: `f${++s.serial}`, kind: 'industry', name: 'Expand local industry', siteId: 'plateau', cost: 80, progress: 0, duration: 120 };
  tick(s, 30); assert.equal(s.institutions.projects.some(p => p.actorId === 'directorate'), false);
  advanceCampaign(s, { siteRates: {} }, 120, api); assert.equal(bank.project, null); assert.equal(site(s, 'plateau').industry, 22);
  tick(s, 30); assert.equal(s.institutions.projects.some(p => p.actorId === 'directorate'), true);
  const raw = structuredClone(s); raw.version = 8; delete raw.institutions; delete raw.lineage;
  const restored = restoreGame(raw); assert.equal(restored.institutions.projects.length, 0); near(restored.campaign.factions.directorate.biomass, bank.biomass);
});

test('view and controls explain prices, rights, counteroffers, and uncertainty without mutating the world', () => {
  const s = ready(), before = JSON.stringify(s), v = institutionsView(s, api);
  const html = institutionsPanel(s, { institutions: v }, { escape: x => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'), num: (x, n = 0) => Number(x).toFixed(n), actionButton: (label, action, id, reason, extra = '') => `<button data-action="${action}" data-id="${id}" ${extra} ${reason ? 'disabled' : ''}>${label}</button>` });
  assert.match(html, /Their terms/); assert.match(html, /institution-sponsor/); assert.match(html, /local reserve/); assert.match(html, /estimate/); assert.match(html, /Unknown territory is not an empty territory/);
  assert.equal(JSON.stringify(s), before); assert.ok(getView(s).institutions);
});

test('zero independent census cannot restart civic plans after industry repair and preserves external assets',async()=>{
 const {institutionResidentProject}=await import('../src/institutions.js');const s=ready(4),t=site(s,'metropolis');
 s.campaign.factions.cities.biomass=10000;const result=institutionResidentProject(s,'cities','civic_utilities',t.id,api);assert(result.ok,result.message);
 const project=s.institutions.projects.find(p=>p.id===result.projectId),paid=structuredClone(project.paid),bank=s.campaign.factions.cities.biomass,progress=project.progress;
 for(const x of s.sites.filter(x=>x.owner==='cities')){x.population=0;x.industry=100;} // repaired industry, no independent people
 s.institutions.plans.cities.cooldown=0;const before=s.institutions.projects.length;tick(s,31);
 assert.equal(project.progress,progress);assert.deepEqual(project.paid,paid);assert.equal(s.campaign.factions.cities.biomass,bank);assert.equal(s.institutions.projects.filter(p=>p.actorId==='cities').length,1);assert(!s.institutions.observations.some(o=>o.actorId==='cities'));assert.match(project.reason,/No independent residents/);
 assert.equal(institutionResidentProject(s,'cities','civic_utilities','granary',api).ok,false);assert.equal(institutionsEffects(s,t).supply,0);
});
