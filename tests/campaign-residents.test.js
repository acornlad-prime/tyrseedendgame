import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act } from '../src/engine.js';
import { createAccessAgreement } from '../src/governance.js';
import { transferCivicPopulation, institutionsTick, institutionResidentProject } from '../src/institutions.js';
import { lifePoliticsTick } from '../src/life-politics.js';
import { dominionTick } from '../src/dominion.js';
import { createCampaignResidents, campaignResidentsAction, campaignResidentsTick, campaignResidentsView, campaignResidentsEffects, campaignResidentsHistory, restoreCampaignResidents } from '../src/campaign-residents.js';
import { campaignResidentsPanel } from '../src/campaign-residents-ui.js';
import { RESIDENT_CONSTITUENCIES, RESIDENT_JOURNEY } from '../src/campaign-residents-content.js';
import { anatomy, near } from './helpers/governance-fixture.js';
import { paidGroup } from './helpers/force-fixtures.js';
const at = (s, id) => s.sites.find(t => t.id === id);
const org = (s, id = 'assembly') => s.campaignResidents.organizations.find(o => o.id === id);
const issue = (s, id = 'assembly', kind = 'work') => org(s, id).issues.find(i => i.id === kind);
const forecast = s => ({ siteRates: Object.fromEntries(s.sites.map(t => [t.id, { service: 1, maintenanceFactor: 1, dominionUpkeep: .1 }])) });
const api = { command: act, transferPopulation: transferCivicPopulation, forecast, home: s => at(s, 'hollow') };
function fixture() {
  const s = createGame(); s.campaignResidents = createCampaignResidents(); s.campaign.act = 4; s.campaign.path = 'partnership'; s.campaign.city.status = 'aided';
  s.flags = { encounter: true, echo: true, pactOffered: true }; s.actors.directorate.defeated = true; s.discoveries = ['rooting', 'language', 'defense', 'delegation', 'symbiosis', 'continental'];
  for (const t of s.sites) if (t.act !== 5) t.discovered = true;
  for (const id of ['metropolis', 'foundry', 'floodplain', 'shield']) { Object.assign(at(s, id), { owned: true, biomass: 3000, reserve: 80 }); anatomy(s, id, { heart: 1, collector: 3, cortex: 2 }); }
  for (const id of Object.keys(s.campaign.factions)) { createAccessAgreement(s, id); s.campaign.factions[id].biomass = 3000; s.campaign.factions[id].relation = 60; }
  return s;
}
function tick(s, dt = 30, f = forecast(s)) { s.elapsed += dt; campaignResidentsTick(s, f, dt, api); }
function review(s, count, f = forecast(s)) { for (let i = 0; i < count; i++) tick(s, 30, f); }
function badService(s) { const f = forecast(s); for (const x of Object.values(f.siteRates)) x.service = .3; return f; }
function command(s, action, p = {}) { const r = campaignResidentsAction(s, `life-resident-${action}`, p, api); assert.equal(r.ok, true, r.message); return r; }
function restore(s) { const before = structuredClone(s); const raw = restoreCampaignResidents(structuredClone(s.campaignResidents), s); assert.deepEqual(raw, s.campaignResidents); assert.deepEqual(s, before); return raw; }
function petition(s, id = 'assembly', kind = 'work') { review(s, 2, badService(s)); assert.equal(issue(s, id, kind).status, 'petition'); }

test('four real constituencies each offer three different local issue types, no population created', () => {
  const s = fixture(), population = s.sites.reduce((n, t) => n + t.population, 0); tick(s);
  assert.equal(s.campaignResidents.organizations.length, 4); assert.equal(RESIDENT_CONSTITUENCIES.length, 4);
  for (const o of campaignResidentsView(s, api).organizations) { assert.equal(o.issues.length, 3); assert.equal(o.population, at(s, o.siteId).population); assert.equal(new Set(o.issues.map(i => i.title)).size, 3); }
  assert.equal(s.sites.reduce((n, t) => n + t.population, 0), population); restore(s);
});

test('new and legacy lives start without invented organizations, promises, journeys or historic acts', () => {
  const s = fixture(); assert.deepEqual(restoreCampaignResidents(undefined, s, true), createCampaignResidents());
  for (const t of s.sites) t.discovered = false; review(s, 10); assert.equal(s.campaignResidents.organizations.length, 0); assert.equal(s.campaignResidents.history.length, 0);
});

test('observations are local and cadence-bound; unexplored and merely named places do not spawn alarms', () => {
  const s = fixture(); for (const t of s.sites) if (t.owner === 'directorate') t.discovered = false;
  tick(s, 29, badService(s)); assert.equal(s.campaignResidents.organizations.length, 0); tick(s, 1, badService(s));
  assert.equal(s.campaignResidents.organizations.length, 3); assert.equal(issue(s).status, 'quiet');
  const before = structuredClone(org(s).lastObservation); tick(s, 1); assert.deepEqual(org(s).lastObservation, before); tick(s, 29, badService(s)); assert.equal(issue(s).status, 'petition'); restore(s);
});

test('unresolved local work becomes materially different strikes without transferring title or population', () => {
  const s = fixture(), titles = s.sites.map(t => t.owner), people = s.sites.map(t => t.population); review(s, 4, badService(s));
  assert.equal(org(s).mode, 'stoppage'); assert.equal(campaignResidentsEffects(s, 'metropolis').industryMultiplier, .85); assert.equal(campaignResidentsEffects(s, 'foundry').industryMultiplier, .65);
  assert.deepEqual(s.sites.map(t => t.owner), titles); assert.deepEqual(s.sites.map(t => t.population), people);
  review(s, 4); assert.equal(campaignResidentsEffects(s, 'foundry').industryMultiplier, 1); assert.equal(issue(s).status, 'resolved'); restore(s);
});

test('hearing is idempotent and spends no material; the response uses the existing paid policy', () => {
  const s = fixture(); petition(s); const before = at(s, 'metropolis').biomass;
  command(s, 'hear', { organizationId: 'assembly', issueId: 'work' }); const history = s.campaignResidents.history.length; command(s, 'hear', { organizationId: 'assembly', issueId: 'work' }); assert.equal(s.campaignResidents.history.length, history);
  command(s, 'respond', { organizationId: 'assembly', issueId: 'work', choice: 'trial' }); assert.equal(at(s, 'metropolis').biomass, before); assert.equal(s.lifePolitics.policies.preservation.targetId, 'metropolis');
  at(s, 'metropolis').health = .85;
  for (let n = 0; n < 3; n++) { s.elapsed += 30; lifePoliticsTick(s, forecast(s), 30, api); campaignResidentsTick(s, forecast(s), 30, api); }
  assert.equal(org(s).honored, 1); assert.equal(org(s).approach, 'reciprocal'); assert.equal(s.campaignResidents.agreements[0].status, 'honored'); assert.ok(s.campaignResidents.agreements[0].paidObserved > 0); assert.ok(at(s, 'metropolis').biomass < before); assert.match(campaignResidentsHistory(s).join(' '), /1 kept/); restore(s);
});

test('unfunded policy and changed owner never pass as delivered services or commandeer reserves', () => {
  const s = fixture(); petition(s); command(s, 'respond', { organizationId: 'assembly', issueId: 'work', choice: 'full' });
  at(s, 'metropolis').biomass = 80; for (let n = 0; n < 12; n++) { s.elapsed += 30; lifePoliticsTick(s, forecast(s), 30, api); campaignResidentsTick(s, forecast(s), 30, api); }
  assert.equal(at(s, 'metropolis').biomass, 80); assert.equal(s.campaignResidents.agreements[0].status, 'broken'); assert.equal(org(s).broken, 1); assert.equal(org(s).approach, 'withdrawal'); restore(s);
});

test('the civic counteroffer must be separately ratified and its actual completion inspected', () => {
  const s = fixture(); s.dominion.regions.metropolis = { service: 'steady', extraction: 35, autonomy: 'command', termsAt: 0, serviceBreached: false };
  review(s, 2); assert.equal(issue(s, 'assembly', 'space').status, 'petition'); const before = at(s, 'metropolis').biomass;
  command(s, 'respond', { organizationId: 'assembly', issueId: 'space', choice: 'full' }); const a = s.campaignResidents.agreements[0];
  assert.equal(a.status, 'offered'); assert.equal(at(s, 'metropolis').biomass, before); assert.equal(s.dominion.jobs.length, 0); restore(s);
  command(s, 'ratify', { organizationId: 'assembly', agreementId: a.id }); assert.ok(at(s, 'metropolis').biomass < before); assert.equal(s.dominion.jobs.length, 1); assert.equal(s.dominion.regions.metropolis.autonomy, 'command');
  const j = s.dominion.jobs[0]; s.elapsed += j.duration; dominionTick(s, { ...forecast(s), dominionRates: { [j.id]: { rate: 1 } } }, j.duration, api); review(s, 3);
  assert.equal(s.dominion.regions.metropolis.autonomy, 'independent'); assert.equal(a.status, 'honored'); assert.equal(at(s, 'metropolis').owner, 'cities'); restore(s);
});

test('occupation cannot be renamed independence and coercion keeps unresolved petitions', () => {
  const s = fixture(), t = at(s, 'metropolis'); t.administration = 'rule'; s.forces.occupations.push({ siteId: t.id, actorId: 'player', previousOwner: 'cities', resistance: 35, establishedAt: 0 }); paidGroup(s, 'warden', t.id, { fundingSiteId: t.id, biomass: 100 }); review(s, 4, badService(s));
  assert.equal(campaignResidentsEffects(s, t).industryMultiplier, .85); command(s, 'enforce', { organizationId: 'assembly' }); near(s.forces.occupations[0].resistance, 43);
  s.elapsed += 1; lifePoliticsTick(s, forecast(s), 1, api); assert.equal(campaignResidentsEffects(s, t).industryMultiplier, 1); assert.equal(issue(s, 'assembly', 'space').status, 'petition'); assert.equal(t.administration, 'rule'); assert.equal(org(s).honored, 0);
  s.forces.groups = []; assert.equal(campaignResidentsEffects(s, t).industryMultiplier, .85); review(s, 3, badService(s)); assert.equal(org(s).coerced, 1); restore(s);
});

test('a neighboring journey debits the exact two payers and conserves people through real timed transfers', () => {
  const s = fixture(); petition(s); const source = at(s, 'metropolis'), target = at(s, 'granary'), total = source.population + target.population, stock = source.biomass, treasury = s.campaign.factions.cities.biomass;
  command(s, 'depart', { organizationId: 'assembly', targetId: target.id }); const j = s.campaignResidents.journeys[0]; near(source.biomass, stock - 36); near(s.campaign.factions.cities.biomass, treasury - 54); assert.equal(j.moved, 0); assert.equal(source.population, 2400000);
  tick(s, 60); assert.equal(j.moved, 50000); assert.equal(source.population, 2350000); assert.equal(source.population + target.population, total); restore(s);
  const saved = structuredClone(s.campaignResidents); s.campaignResidents = restoreCampaignResidents(saved, s); tick(s, 60); const finished = s.campaignResidents.journeys[0]; assert.equal(finished.status, 'completed'); assert.equal(finished.moved, 100000); assert.equal(source.population + target.population, total); assert.equal(s.campaign.city.population, source.population); restore(s);
});

test('all four actual civic populations can request an adjacent same-owner departure', () => {
  const s = fixture(); petition(s);
  for (const [organizationId, targetId] of [['assembly', 'granary'], ['shifts', 'meridian'], ['commons', 'southern'], ['custodians', 'icevault']]) command(s, 'depart', { organizationId, targetId });
  const total = s.sites.reduce((n, t) => n + t.population, 0); review(s, 4);
  assert.equal(s.campaignResidents.journeys.filter(j => j.status === 'completed').length, 4); assert.equal(s.sites.reduce((n, t) => n + t.population, 0), total); assert.equal(s.campaignResidents.journeys.find(j => j.organizationId === 'custodians').moved, 92000); restore(s);
});

test('occupation, attacks and loss block the remaining route without recalling or duplicating arrivals', () => {
  const s = fixture(); petition(s); command(s, 'depart', { organizationId: 'assembly', targetId: 'granary' }); tick(s, 30);
  const j = s.campaignResidents.journeys[0], population = s.sites.reduce((n, t) => n + t.population, 0), arrived = at(s, 'granary').population;
  at(s, 'granary').administration = 'rule'; tick(s, 30); assert.equal(j.status, 'blocked'); assert.equal(j.moved, 25000); assert.equal(at(s, 'granary').population, arrived); restore(s);
  delete at(s, 'granary').administration; at(s, 'granary').owner = 'combine'; tick(s, 30); assert.equal(j.moved, 25000); assert.match(j.reason, /same consenting civic authority/); restore(s);
  at(s, 'granary').owner = 'cities'; at(s, 'granary').ruined = true; tick(s, 30); assert.equal(j.moved, 25000); restore(s);
  at(s, 'granary').ruined = false; tick(s, 90); assert.equal(j.status, 'completed'); assert.equal(s.sites.reduce((n, t) => n + t.population, 0), population); restore(s);
});

test('releasing a partially completed passage leaves fees spent and population at actual locations', () => {
  const s = fixture(); petition(s); command(s, 'depart', { organizationId: 'assembly', targetId: 'granary' }); tick(s, 30); const j = s.campaignResidents.journeys[0], people = s.sites.map(t => t.population), stock = at(s, 'metropolis').biomass, bank = s.campaign.factions.cities.biomass;
  command(s, 'end-journey', { organizationId: 'assembly', journeyId: j.id }); tick(s, 60); assert.equal(j.status, 'ended'); assert.deepEqual(s.sites.map(t => t.population), people); assert.equal(at(s, 'metropolis').biomass, stock); assert.equal(s.campaign.factions.cities.biomass, bank); restore(s);
});

test('protected cohorts cannot be smuggled out and ordinary voluntary cohorts retain provenance', () => {
  const s = fixture(); petition(s); const t = at(s, 'metropolis'); t.population = 50000; s.campaign.city.population = 50000;
  s.settlements.serial = 1; s.settlements.cohorts = [{ id: 'passenger-1', count: 50000, originId: 'coast', civicId: 'cities', consent: 'voluntary', location: 'site', siteId: t.id, embarkedAt: 0, settledAt: 0 }];
  s.settlements.programs = [{ id: 'settlement-2', status: 'active', siteId: t.id, cohortIds: ['passenger-1'] }];
  const before = structuredClone(s); assert.equal(campaignResidentsAction(s, 'life-resident-depart', { organizationId: 'assembly', targetId: 'granary' }, api).ok, false); assert.deepEqual(s, before);
  s.settlements.programs = []; command(s, 'depart', { organizationId: 'assembly', targetId: 'granary' }); tick(s, 120);
  assert.equal(t.population, 0); assert.equal(s.settlements.cohorts[0].siteId, 'granary'); assert.equal(s.settlements.cohorts[0].originId, 'coast'); assert.equal(s.settlements.cohorts[0].consent, 'voluntary'); restore(s);
});

test('unknown consent and other civic cohorts are not treated as willing resident departures', () => {
  const s = fixture(); petition(s); at(s, 'metropolis').population = 100; s.settlements.cohorts = [{ id: 'passenger-1', count: 100, civicId: 'cities', consent: 'unknown', location: 'site', siteId: 'metropolis' }];
  const before = at(s, 'metropolis').biomass; const r = campaignResidentsAction(s, 'life-resident-depart', { organizationId: 'assembly', targetId: 'granary' }, api); assert.equal(r.ok, false); assert.match(r.message, /protected commitments/); assert.equal(at(s, 'metropolis').biomass, before);
});

test('self-governing councils commission real institution-owned assets using only their treasury', () => {
  const s = fixture(); for (const id of ['metropolis', 'foundry', 'floodplain', 'shield']) s.dominion.regions[id] = { service: 'steady', extraction: 15, autonomy: 'independent', termsAt: 0, serviceBreached: false };
  const before = at(s, 'metropolis').biomass, bank = s.campaign.factions.cities.biomass; review(s, 6, badService(s));
  const init = s.campaignResidents.initiatives.find(x => x.organizationId === 'assembly'); assert.ok(init); const project = s.institutions.projects.find(p => p.id === init.projectId); assert.equal(project.kind, 'civic_utilities'); assert.equal(project.joint, false); assert.equal(project.paid.player, 0); near(at(s, 'metropolis').biomass, before); near(s.campaign.factions.cities.biomass, bank - 120); restore(s);
});

test('self-government can actually leave, bounded and without spending the host reserve', () => {
  const s = fixture(); for (const id of ['metropolis', 'foundry', 'floodplain', 'shield']) s.dominion.regions[id] = { autonomy: 'independent', extraction: 15, termsAt: 0, serviceBreached: false };
  const before = at(s, 'metropolis').biomass; review(s, 12, badService(s)); const j = s.campaignResidents.journeys.find(j => j.organizationId === 'assembly'); assert.ok(j); assert.equal(j.playerPaid, 0); assert.equal(j.civicPaid, 90); assert.equal(at(s, 'metropolis').biomass, before); assert.ok(org(s).autonomousDepartures <= 2); restore(s);
});

test('another mind’s holding blocks unilateral funding and departure while preserving the petition', () => {
  const s = fixture(); petition(s); s.campaign.daughters.push({ id: 'daughter-1', status: 'independent', holdings: ['metropolis'], siteId: 'metropolis' }); const before = structuredClone(s);
  for (const [action, p] of [['respond', { issueId: 'work', choice: 'full' }], ['depart', { targetId: 'granary' }]]) assert.equal(campaignResidentsAction(s, `life-resident-${action}`, { organizationId: 'assembly', ...p }, api).ok, false);
  assert.equal(institutionResidentProject(s, 'cities', 'civic_utilities', 'metropolis', api).ok, false); assert.deepEqual(s, before);
});

test('views and nonmodal individually targetable UI are pure, escaped and disclose failed routes', () => {
  const s = fixture(); petition(s); at(s, 'metropolis').name = '<img src=x>'; const before = structuredClone(s), v = campaignResidentsView(s, api), html = campaignResidentsPanel(s, { campaignResidents: v });
  assert.deepEqual(s, before); assert.match(html, /&lt;img src=x&gt;/); assert.doesNotMatch(html, /<img src=x>/); assert.match(html, /data-life-form="life-resident-depart"/); assert.match(html, /life-resident-hear/); assert.doesNotMatch(html, /role="dialog"/); assert.match(html, /36.*54/); assert.ok(v.organizations.every(o => o.destinations.some(d => d.reason)));
});

test('native save rejects forged identity, population, money, premature completion and crossreferences', () => {
  const s = fixture(); petition(s); command(s, 'respond', { organizationId: 'assembly', issueId: 'work', choice: 'trial' }); command(s, 'depart', { organizationId: 'assembly', targetId: 'granary' }); tick(s, 30); restore(s);
  for (const mutate of [x => x.organizations[0].civicId = 'combine', x => x.organizations[0].siteId = 'foundry', x => x.organizations[0].honored = 1, x => x.organizations[0].lastObservation.population = -1, x => x.organizations[0].issues[0].agreementId = 'resident-agreement-999', x => x.journeys[0].moved = 100001, x => x.journeys[0].civicPaid = 0, x => x.journeys[0].targetId = 'orbital', x => x.journeys[0].status = 'completed', x => x.journeys[0].sourceId = 'foundry', x => x.agreements[0].policyChoice = 'pulse', x => x.history = [], x => x.reviewClock = Infinity, x => x.extra = true]) {
    const raw = structuredClone(s.campaignResidents); mutate(raw); assert.throws(() => restoreCampaignResidents(raw, s));
  }
});

test('ended lives reject actions and transport does not continue after the ending', () => {
  const s = fixture(); petition(s); command(s, 'depart', { organizationId: 'assembly', targetId: 'granary' }); s.ending = { kind: 'extinction' }; const before = structuredClone(s); assert.equal(campaignResidentsAction(s, 'life-resident-hear', { organizationId: 'assembly', issueId: 'work' }, api).ok, false); campaignResidentsTick(s, forecast(s), 120, api); assert.deepEqual(s, before);
});

test('a near-boundary promise cannot borrow time from before it was accepted', () => {
  const s = fixture(); petition(s); tick(s, 29); command(s, 'respond', { organizationId: 'assembly', issueId: 'work', choice: 'trial' });
  const a = s.campaignResidents.agreements[0];
  for (const dt of [1, 30, 30]) { s.elapsed += dt; lifePoliticsTick(s, forecast(s), dt, api); campaignResidentsTick(s, forecast(s), dt, api); }
  assert.equal(a.proof, 61); assert.equal(a.status, 'watching'); restore(s);
  s.elapsed += 30; lifePoliticsTick(s, forecast(s), 30, api); campaignResidentsTick(s, forecast(s), 30, api); assert.equal(a.status, 'honored'); restore(s);
});

test('all twelve authored petitions arise from observed work, rights and safety, not a fixed alarm calendar', () => {
  const s = fixture(); for (const id of ['metropolis', 'foundry', 'floodplain', 'shield']) {
    at(s, id).administration = 'rule'; s.forces.occupations.push({ siteId: id, actorId: 'player', previousOwner: at(s, id).owner, resistance: 35, establishedAt: 0 });
  }
  review(s, 9, badService(s)); for (const o of s.campaignResidents.organizations) assert.ok(o.issues.every(i => ['petition', 'heard', 'waiting'].includes(i.status)), o.id); restore(s);
});

test('an order loses its economic effect immediately if funded inspectors stop after the next review', () => {
  const s = fixture(), t = at(s, 'metropolis'); t.administration = 'rule'; s.forces.occupations.push({ siteId: t.id, actorId: 'player', previousOwner: 'cities', resistance: 35, establishedAt: 0 }); paidGroup(s, 'warden', t.id, { fundingSiteId: t.id, biomass: 100 }); review(s, 4, badService(s)); command(s, 'enforce', { organizationId: 'assembly' });
  s.elapsed += 30; lifePoliticsTick(s, forecast(s), 30, api); campaignResidentsTick(s, forecast(s), 30, api); assert.equal(org(s).mode, 'enforced');
  const stopped = act(s, 'life-politics-policy', { id: 'authority', choice: 'off' }); assert.equal(stopped.ok, true, stopped.message); assert.equal(campaignResidentsEffects(s, t).industryMultiplier, .85);
});

test('policy redirection cannot credit payments elsewhere to an old local undertaking', () => {
  const s = fixture(); petition(s); command(s, 'respond', { organizationId: 'assembly', issueId: 'work', choice: 'full' }); const a = s.campaignResidents.agreements[0];
  s.elapsed += 1; assert.equal(act(s, 'life-politics-policy', { id: 'preservation', choice: 'tissue', siteId: 'foundry' }).ok, true); lifePoliticsTick(s, forecast(s), 30, api); s.elapsed += 30;
  assert.equal(act(s, 'life-politics-policy', { id: 'preservation', choice: 'tissue', siteId: 'metropolis' }).ok, true); review(s, 3); assert.equal(a.proof, 0); assert.equal(a.paidObserved, 0); restore(s);
});

test('ordinary government controls can ratify the exact offer without the resident record falsely calling it broken', () => {
  const s = fixture(); s.dominion.regions.metropolis = { service: 'steady', extraction: 35, autonomy: 'command', termsAt: 0, serviceBreached: false }; review(s, 2);
  command(s, 'respond', { organizationId: 'assembly', issueId: 'space', choice: 'full' }); const a = s.campaignResidents.agreements[0]; const result = act(s, 'dominion-accept', { id: a.referenceId }); assert.equal(result.ok, true, result.message); tick(s); assert.equal(a.status, 'watching'); assert.equal(org(s).broken, 0); restore(s);
});

test('war at either endpoint suspends paid passage without consuming or duplicating its people', () => {
  const s = fixture(); petition(s); command(s, 'depart', { organizationId: 'assembly', targetId: 'granary' }); const j = s.campaignResidents.journeys[0], pop = s.sites.map(t => t.population);
  s.forces.operations.push({ id: 'resident-test-war', targetId: 'metropolis', actorId: 'directorate', kind: 'secure', status: 'fighting' }); tick(s, 30); assert.equal(j.status, 'blocked'); assert.equal(j.moved, 0); assert.deepEqual(s.sites.map(t => t.population), pop); assert.match(j.reason, /direct attack/); restore(s);
  s.forces.operations = []; tick(s, 120); assert.equal(j.moved, 100000);
});

test('an autonomous Commonwealth host receives offered aid through her actual consenting freight ledger', () => {
  const s = fixture(); petition(s); const source = at(s, 'granary'); Object.assign(source, { owned: true, biomass: 3000 }); anatomy(s, source.id, { heart: 1, collector: 2, cortex: 1, conduit: 4 });
  const d = { id: 'daughter-1', name: 'Aster', siteId: 'metropolis', status: 'independent', holdings: ['metropolis'], mandate: 'shelter', loyalty: 80, contributed: 0, project: null, decisions: 0, discoveries: [...s.discoveries, 'ecology', 'coordination', 'propagation'], grievance: 20, secession: 0, earned: 0, spent: 0, lost: 0, history: [] }; s.campaign.daughters.push(d);
  const stock = source.biomass, hers = at(s, 'metropolis').biomass;
  command(s, 'support', { organizationId: 'assembly', sourceId: source.id }); const x = s.campaignResidents.sponsorships[0]; assert.equal(source.biomass, stock); assert.equal(at(s, 'metropolis').biomass, hers); restore(s);
  command(s, 'fund-support', { organizationId: 'assembly', proposalId: x.proposalId }); const r = s.federation.records.find(r => r.id === x.proposalId); assert.equal(r.status, 'funding'); near(source.biomass, stock - 80); near(at(s, 'metropolis').biomass, hers); assert.equal(r.contributions[0].stock[0], 80); assert.equal(r.daughterId, d.id); assert.equal(d.status, 'independent'); restore(s);
  assert.match(campaignResidentsPanel(s, { campaignResidents: campaignResidentsView(s, api) }), /Aster/);
});

test('forged civic-investment ownership and relief links are rejected during native restore', () => {
  const s = fixture(); s.dominion.regions.metropolis = { autonomy: 'independent', extraction: 15, termsAt: 0, serviceBreached: false }; review(s, 6, badService(s)); assert.ok(s.campaignResidents.initiatives.length);
  const raw = structuredClone(s.campaignResidents); raw.initiatives[0].siteId = 'foundry'; assert.throws(() => restoreCampaignResidents(raw, s));
  const invalid = structuredClone(s.campaignResidents); invalid.sponsorships.push({ organizationId: 'assembly', sourceId: 'granary', siteId: 'metropolis', daughterId: 'daughter-1', proposalId: 'federation-999', createdAt: s.elapsed }); assert.throws(() => restoreCampaignResidents(invalid, s));
});

test('territorial title changes preserve native representation and block unauthorized use of the new owner’s route', () => {
  const s = fixture(); petition(s); at(s, 'metropolis').owner = 'combine'; tick(s);
  const v = campaignResidentsView(s, api).organizations.find(o => o.id === 'assembly'); assert.equal(v.population, at(s, 'metropolis').population); assert.equal(v.council, false); assert.notEqual(v.mode, 'dispersed');
  assert.equal(campaignResidentsAction(s, 'life-resident-depart', { organizationId: 'assembly', targetId: 'granary' }, api).ok, false); restore(s);
});

test('loss of the actual represented population closes an unverifiable undertaking without replaying resources', () => {
  const s = fixture(); petition(s); command(s, 'respond', { organizationId: 'assembly', issueId: 'work', choice: 'full' }); at(s, 'metropolis').population = 0; s.campaign.city.population = 0; const biomass = at(s, 'metropolis').biomass;
  tick(s); assert.equal(org(s).mode, 'dispersed'); assert.equal(s.campaignResidents.agreements[0].status, 'broken'); assert.equal(at(s, 'metropolis').biomass, biomass); restore(s);
});

test('a native constituency cannot ratify a different owner’s government after territorial title changes', () => {
  const s = fixture(); s.dominion.regions.metropolis = { autonomy: 'command', extraction: 35, termsAt: 0, serviceBreached: false }; review(s, 2); at(s, 'metropolis').owner = 'combine';
  const before = structuredClone(s), result = campaignResidentsAction(s, 'life-resident-respond', { organizationId: 'assembly', issueId: 'space', choice: 'full' }, api); assert.equal(result.ok, false); assert.match(result.message, /different civic owner/); assert.deepEqual(s, before); restore(s);
});

test('actual resident delegation respects threshold entry without erasing its petition or people',()=>{
 const s=fixture();petition(s);const o=org(s),t=at(s,o.siteId);
 s.civicPowers.charters=[{id:'civic-test',siteId:t.id,status:'active',funded:true,authority:{owner:t.owner,civicId:t.owner,occupationAt:null},zones:[{kind:'threshold',mode:'closed'}]}];
 const before=structuredClone(s),result=campaignResidentsAction(s,'life-resident-hear',{organizationId:o.id,issueId:'work'},api);assert.equal(result.ok,false);assert.match(result.message,/closed/);assert.deepEqual(s,before);
 assert.match(campaignResidentsView(s,api).organizations.find(x=>x.id===o.id).issues.find(x=>x.id==='work').hearReason,/closed/);
 s.civicPowers.charters[0].zones[0].mode='public';command(s,'hear',{organizationId:o.id,issueId:'work'});assert.equal(issue(s).status,'heard');assert.equal(t.population,before.sites.find(x=>x.id===t.id).population);
});
