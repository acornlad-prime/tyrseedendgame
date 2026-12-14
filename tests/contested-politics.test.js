import test from 'node:test';
import assert from 'node:assert/strict';
import { createContestedPolitics, restoreContestedPolitics as restore, contestedPoliticsTick as tick, contestedPoliticsAction as action, contestedPoliticsActionReason as reason, contestedPoliticsView as view, contestedPoliticsSources as sources, contestedPoliticsStrategy as strategy, contestedPoliticsPlanPreference as preference, contestedPoliticsCorridorReason as corridor, contestedPoliticsDecisionReason as guard, contestedPoliticsPinnedPlanIds as pinned } from '../src/contested-politics.js';
import { humanAgendasAction, humanAgendaReputation, restoreHumanAgendas } from '../src/human-agendas.js';
import { institutionsEffects } from '../src/institutions.js';
import { politicsFixture as fixture, politicsApi as api, politicsHarm as harm, politicsStep as step, politicsStart as start, politicsInitiative as initiative, politicsOffice as office, politicsFund as fund, politicsDemonstrate as demonstrate, politicsCooperate as cooperate } from './helpers/contested-politics-fixture.js';
const get = (s, id) => s.sites.find(t => t.id === id);
const plans = s => s.humanAgendas.plans;
const must = r => { assert(r?.ok, r?.message); return r; };

test('prospective migration creates no retrospective doctrine, election or public payment', () => {
  const s = fixture(); s.elapsed = 500; harm(s); s.contestedPolitics = restore(undefined, s);
  const bank = structuredClone(s.campaign.factions), evidence = structuredClone(s.humanAgendas.evidence);
  step(s); assert.equal(s.contestedPolitics.initiatives.length, 0); assert.equal(s.contestedPolitics.events.length, 0); assert.deepEqual(s.campaign.factions, bank); assert.deepEqual(s.humanAgendas.evidence, evidence);
  harm(s); step(s); assert.equal(s.contestedPolitics.initiatives.length, 1); assert.equal(s.contestedPolitics.events.length, 0); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('investigation charges the existing civic account once, requires confirmation and an exact local native receipt', () => {
  const s = fixture(), i = start(s), before = structuredClone(s);
  assert(!action(s, 'contested-politics-fund', { id: i.id }, api).ok); assert.deepEqual(s, before);
  const r = must(fund(s)); assert.equal(s.campaign.factions.cities.biomass, 9982); assert.equal(s.campaign.factions.cities.spent, 18); assert.equal(i.receipts.inspect, r.planId);
  assert.deepEqual(preference(s, 'cities').kinds, []); assert.equal(s.forces.groups.length, 0);
  const saved = structuredClone(s); assert(!fund(s).ok); tick(s, {}, 30, api); assert.deepEqual(s, saved); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('a funded doctrine builds a real civic asset, earns maintained operating time and moves only actual residents', () => {
  const s = fixture(), i = start(s), total = s.sites.reduce((n, t) => n + t.population, 0);
  demonstrate(s); assert.equal(sources(s)[0].stage, 'deployment'); assert.equal(plans(s).length, 2);
  const p = s.institutions.projects.find(p => p.id === i.demonstration.projectId);
  assert.equal(p.kind, 'civic_utilities'); assert.equal(p.status, 'active'); assert.equal(p.paid.institution, 120); assert.equal(p.uptime, 30); assert(p.upkeepPaid >= .75 - 1e-8);
  assert.equal(institutionsEffects(s, 'coast').supply, 3); assert.equal(institutionsEffects(s, 'coast').industryMultiplier, 1.08);
  assert(Math.abs(s.campaign.factions.cities.spent - (18 + 24 + 120 + .75)) < 1e-6);
  must(fund(s)); step(s, 120);
  assert.equal(get(s, 'coast').population, 100000); assert.equal(get(s, 'garden').population, 300000); assert.equal(s.sites.reduce((n, t) => n + t.population, 0), total);
  assert.equal(sources(s)[0].stage, 'deployed'); assert.deepEqual(preference(s, 'cities').kinds, []); assert.equal(plans(s).find(p => p.kind === 'evacuate').movedPopulation, 100000);
  assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('bankruptcy, lost independent industry and unpaid upkeep grant no doctrine capacity', () => {
  const s = fixture(); start(s); s.campaign.factions.cities.biomass = 0;
  const before = structuredClone(s); assert(!fund(s).ok); assert.deepEqual(s, before); assert.equal(plans(s).length, 0);
  s.campaign.factions.cities.biomass = 10000; demonstrate(s); const i = initiative(s), base = { sourceId: 'garden', targetId: 'coast', kind: 'secure', desiredGroups: 2 };
  must(action(s, 'contested-politics-select', { id: i.id, doctrine: 'containment' }, api));
  assert.equal(strategy(s, 'cities', base, api).kind, 'defend');
  s.campaign.factions.cities.biomass = 0; step(s); assert.equal(s.institutions.projects[0].status, 'suspended'); assert.deepEqual(strategy(s, 'cities', base, api), base);
  get(s, 'coast').industry = 0; assert.equal(sources(s)[0].stage, 'disrupted'); assert.equal(preference(s, 'cities').kinds.length, 0);
});

test('containment changes an actual request only after paid investigation and a working asset, without a free force', () => {
  const s = fixture('directorate'), i = start(s), base = { sourceId: 'garden', targetId: 'garden', kind: 'secure', formId: 'warden', support: 140, desiredGroups: 5, withdrawAt: .2 };
  must(action(s, 'contested-politics-select', { id: i.id, doctrine: 'containment' }, api));
  assert.deepEqual(strategy(s, 'directorate', base, api), base); demonstrate(s);
  const result = strategy(s, 'directorate', base, api); assert.equal(result.kind, 'defend'); assert.equal(result.targetId, 'coast'); assert.equal(result.sourceId, 'coast'); assert.equal(result.support, 70); assert.equal(result.desiredGroups, 2);
  must(fund(s)); step(s, 60); assert.equal(plans(s).find(p => p.kind === 'protect').status, 'ready'); assert.equal(s.forces.groups.length, 0); assert.equal(s.forces.operations.length, 0);
  assert.match(plans(s).find(p => p.kind === 'protect').reason, /existing paid formations/); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('independent doctrine changes native infrastructure without adding a second output pool', () => {
  const s = fixture('combine'), i = start(s);
  must(action(s, 'contested-politics-select', { id: i.id, doctrine: 'independent' }, api)); demonstrate(s);
  assert.equal(sources(s)[0].stage, 'deployed'); assert.equal(s.institutions.projects[0].kind, 'alternative_factory'); assert.equal(institutionsEffects(s, 'coast').industryMultiplier, 1.18);
  assert.equal(s.campaign.factions.combine.earned, 0); assert.deepEqual(preference(s, 'combine').kinds, []); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('native protective cooperation is earned and cannot be purchased by selecting the joint rescue label', () => {
  const s = fixture(), i = start(s), before = structuredClone(s.humanAgendas.evidence);
  assert.match(reason(s, 'contested-politics-select', { id: i.id, doctrine: 'joint-rescue' }, api), /current paid/);
  demonstrate(s); step(s, 30);
  must(action(s, 'contested-politics-safeguard', { id: i.id, sourceId: 'coast', confirm: true }, api));
  const c = s.humanAgendas.contracts[0]; assert.equal(c.status, 'probation'); assert(!action(s, 'contested-politics-cooperate', { id: i.id }, api).ok);
  step(s, c.requiredSeconds); must(action(s, 'contested-politics-cooperate', { id: i.id }, api)); must(action(s, 'contested-politics-select', { id: i.id, doctrine: 'joint-rescue' }, api));
  assert.equal(c.status, 'cooperating'); assert.deepEqual(s.humanAgendas.evidence.filter(e => e.kind !== 'working-cooperation'), before); must(fund(s)); step(s, 120); assert.equal(sources(s)[0].stage, 'deployed');
  harm(s); step(s); assert.equal(c.status, 'breached'); assert.equal(s.humanAgendas.evidence.filter(e => e.kind !== 'working-cooperation').length, 2); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('elapsed campaign time never schedules generations or manufactures an election', () => {
  const s = fixture(); start(s); s.elapsed += 1000000; tick(s, {}, 1, { ...api, humanAgendasAction: undefined });
  assert.equal(s.contestedPolitics.events.length, 0); assert.equal(office(s).turnoverCount, 0);
  assert.match(reason(s, 'contested-politics-review', { id: office(s).id, kind: 'election' }, api), /new documented failure/);
});

test('a condition-backed special election changes the mandate, preserves duties and gates only new discretionary commitments', () => {
  const s = fixture(); start(s); harm(s); step(s);
  const o = office(s), obligations = [{ id: 'existing-public-contract', actorId: 'cities', siteId: 'coast', status: 'cooperating', reason: 'unchanged obligation' }];
  s.humanAgendas.contracts = obligations; const evidence = structuredClone(s.humanAgendas.evidence), rep = humanAgendaReputation(s, 'cities');
  must(action(s, 'contested-politics-review', { id: o.id, kind: 'election', confirm: true }, api));
  assert.equal(o.turnoverCount, 1); assert.equal(o.acknowledgedAt, null); assert.equal(s.campaign.factions.cities.spent, 12); assert.deepEqual(s.humanAgendas.evidence, evidence); assert.deepEqual(humanAgendaReputation(s, 'cities'), rep); assert.deepEqual(s.humanAgendas.contracts, obligations);
  assert(corridor(s, 'coast', 'garden')); assert(corridor(s, { siteId: 'coast', targetId: 'garden' }));
  for (const purpose of ['care', 'inspection', 'exit', 'existing-contract']) assert.equal(corridor(s, 'coast', 'garden', purpose), '');
  assert(guard(s, 'life-human-contract-support', { id: obligations[0].id }));
  must(action(s, 'contested-politics-acknowledge', { id: o.id }, api)); assert.equal(corridor(s, 'coast', 'garden'), ''); assert.equal(guard(s, 'life-human-contract-support', { id: obligations[0].id }), '');
  assert(!action(s, 'contested-politics-review', { id: o.id, kind: 'election', confirm: true }, api).ok); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('confidence hearing requires two distinct new failures and never reuses a previous mandate’s evidence', () => {
  const s = fixture(); start(s); harm(s); step(s); const o = office(s);
  assert(reason(s, 'contested-politics-review', { id: o.id, kind: 'confidence' }, api));
  harm(s); step(s); must(action(s, 'contested-politics-review', { id: o.id, kind: 'confidence', confirm: true }, api));
  assert.equal(o.mandate, 'independent-services'); assert.equal(initiative(s).doctrine, 'independent'); assert.equal(s.contestedPolitics.events[0].proof.evidenceIds.length, 2);
  assert(reason(s, 'contested-politics-review', { id: o.id, kind: 'confidence' }, api)); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('coalition requires separately paid actual partners, not imaginary supporters or seized reserves', () => {
  const s = fixture(); s.sites.push({ ...structuredClone(get(s, 'garden')), id: 'station', name: 'station', owner: 'directorate', neighbors: ['coast'] }); get(s, 'coast').neighbors.push('station');
  start(s); const o = office(s); assert(reason(s, 'contested-politics-review', { id: o.id, kind: 'coalition' }, api));
  must(fund(s)); const e = s.humanAgendas.evidence.find(e => e.actorId === 'directorate');
  const r = must(humanAgendasAction(s, 'life-human-plan-start', { actorId: 'directorate', siteId: 'coast', sourceId: 'station', evidenceId: e.id, kind: 'inspect' }, api));
  must(action(s, 'contested-politics-review', { id: o.id, kind: 'coalition', confirm: true }, api));
  assert.equal(o.mandate, 'shared-rescue'); assert.equal(initiative(s).doctrine, 'joint-rescue'); assert.equal(s.campaign.factions.cities.spent, 30); assert.equal(s.campaign.factions.directorate.spent, 18); assert(pinned(s).includes(r.planId)); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('paid native emergency source is specific to this civic office and cannot replay', () => {
  const s = fixture(); start(s); const o = office(s);
  s.civicPowers.charters.push({ id: 'civic-1', siteId: 'coast', status: 'active', government: 'commonwealth', authority: { civicId: 'directorate' } });
  s.civicPowers.emergencies.push({ id: 'civic-2', charterId: 'civic-1', startedAt: s.elapsed, status: 'active', paid: 20 });
  assert(reason(s, 'contested-politics-review', { id: o.id, kind: 'emergency' }, api));
  s.civicPowers.charters[0].authority.civicId = 'cities'; must(action(s, 'contested-politics-review', { id: o.id, kind: 'emergency', confirm: true }, api));
  assert.equal(o.mandate, 'immediate-protection'); assert(reason(s, 'contested-politics-review', { id: o.id, kind: 'emergency' }, api)); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('a dominion replacement needs a real garrison and worsens native resistance rather than creating consent', () => {
  const s = fixture(); start(s); harm(s); step(s); const o = office(s), t = get(s, 'coast');
  t.owner = 'player'; t.administration = 'rule'; s.forces.occupations.push({ siteId: 'coast', actorId: 'player', previousOwner: 'cities', establishedAt: s.elapsed, resistance: 55 });
  assert.match(reason(s, 'contested-politics-review', { id: o.id, kind: 'appointment' }, api), /garrison/);
  s.forces.groups.push({ id: 'g1', actorId: 'player', location: { kind: 'site', siteId: 'coast' }, readiness: 1, biomass: 20, capital: ['paid-capital'] });
  const before = t.biomass, evidence = structuredClone(s.humanAgendas.evidence); must(action(s, 'contested-politics-review', { id: o.id, kind: 'appointment', confirm: true }, api));
  assert.equal(t.biomass, before - 24); assert.equal(s.stats.spent, 24); assert.equal(s.forces.occupations[0].resistance, 63); assert.deepEqual(s.humanAgendas.evidence, evidence); assert.match(reason(s, 'contested-politics-acknowledge', { id: o.id }, api), /cannot give.*consent/); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('political projections are pure, current-report gated and contain real next-step costs', () => {
  const s = fixture(); start(s); const before = structuredClone(s), v = view(s, api);
  assert(v.visible); assert.equal(v.sites[0].current, true); assert(v.sites[0].actions.every(a => typeof a.ok === 'boolean' && typeof a.cost === 'number' && typeof a.reason === 'string')); assert.equal(v.sites[0].actions.find(a => a.action === 'contested-politics-fund').cost, 18);
  preference(s, 'cities'); strategy(s, 'cities', { kind: 'defend' }, api); sources(s); assert.deepEqual(s, before);
  const hidden = { ...api, nativeTargetVisible: () => false }; assert.equal(view(s, hidden).sites.length, 0); assert.equal(view(s, hidden).history.length, 0); assert(reason(s, 'contested-politics-fund', { id: initiative(s).id }, hidden));
  s.selectedSite = 'garden'; assert.equal(view(s, api).sites[0].current, true); assert.equal(view(s, api).sites[0].actions.length, 0);
});

test('ending freezes mutation, clocks, payments and leadership; unrelated commands are unclaimed', () => {
  const s = fixture(); start(s); s.ending = { id: 'ending' }; const before = structuredClone(s);
  tick(s, {}, 500, api); assert(!fund(s).ok); assert.equal(action(s, 'another-owner', {}, api), null); assert.deepEqual(s, before);
});

test('strict restore rejects forged funding, demonstration, evidence, duplicate identities and unsupported leader events', () => {
  const s = fixture(); start(s); demonstrate(s); harm(s); step(s); must(action(s, 'contested-politics-review', { id: office(s).id, kind: 'election', confirm: true }, api));
  const corruptions = [r => r.serial++, r => r.humanBaselineSerial = s.humanAgendas.serial + 1, r => r.extra = 1, r => r.initiatives[0].receipts.inspect = 'human-999', r => r.initiatives[0].receipts.evacuate = r.initiatives[0].receipts.inspect, r => r.initiatives[0].evidenceId = 'missing', r => r.initiatives[0].demonstration.projectId = 'missing', r => r.initiatives[0].demonstration.baselineUptime = 999, r => r.initiatives[0].demonstration.startedAt = 0, r => r.initiatives[0].doctrine = 'joint-rescue', r => r.offices[0].turnoverCount++, r => r.offices[0].mandate = 'forgiven', r => r.events[0].paid = 0, r => r.events[0].at = s.elapsed + 1, r => r.events[0].proof.evidenceIds = [r.offices[0].founderEvidenceId], r => r.events.push(r.events[0]), r => r.seen[r.initiatives[0].evidenceId] = 999];
  for (const corrupt of corruptions) { const raw = structuredClone(s.contestedPolitics); corrupt(raw); assert.throws(() => restore(raw, s)); }
  assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('a later distinct witnessed threat can revise a completed doctrine without resetting paid history', () => {
  const s = fixture(); start(s); const original = initiative(s); demonstrate(s); must(fund(s)); step(s, 120);
  const receipts = structuredClone(original.receipts), spent = s.campaign.factions.cities.spent;
  harm(s, 'converted-living'); step(s); // Voluntary conversion is not a new threat.
  assert.equal(s.contestedPolitics.initiatives.length, 1);
  harm(s); step(s); assert.equal(s.contestedPolitics.initiatives.length, 2);
  const next = s.contestedPolitics.initiatives[1]; assert.equal(next.receipts.inspect, null); assert.equal(next.demonstration, null); assert.deepEqual(original.receipts, receipts); assert(s.campaign.factions.cities.spent >= spent);
  assert.deepEqual(preference(s, 'cities').kinds, ['inspect']); assert.match(reason(s, 'contested-politics-fund', { id: original.id }, api), /older doctrine/); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('dispersion builds independent services at the receiving home and routes the native convoy to that exact home', () => {
  const s = fixture(), i = start(s); must(action(s, 'contested-politics-select', { id: i.id, doctrine: 'dispersion' }, api));
  demonstrate(s); const p = s.institutions.projects.find(p => p.id === i.demonstration.projectId);
  assert.equal(p.siteId, 'garden'); assert.equal(plans(s).find(p => p.kind === 'alternative').sourceId, 'garden');
  assert.equal(institutionsEffects(s, 'coast').supply, 0); assert.equal(institutionsEffects(s, 'garden').supply, 3); assert.equal(preference(s, 'cities').targetId, 'garden');
  must(fund(s)); const convoy = plans(s).find(p => p.kind === 'evacuate'); assert.equal(convoy.sourceId, 'coast'); assert.equal(convoy.targetId, 'garden'); step(s, 120);
  assert.equal(convoy.movedPopulation, 100000); assert.equal(get(s, 'garden').population, 300000); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('the defensive doctrine does not divert a force already defending another threatened home', () => {
  const s = fixture(), i = start(s); must(action(s, 'contested-politics-select', { id: i.id, doctrine: 'containment' }, api)); demonstrate(s);
  const existingDefense = { sourceId: 'garden', targetId: 'garden', kind: 'defend', support: 70, desiredGroups: 2 };
  assert.deepEqual(strategy(s, 'cities', existingDefense, api), existingDefense);
});


test('peaceful paid cooperation opens prospective joint rescue with fresh paid inspection and supplied protection', () => {
  const s = fixture(), population = s.sites.map(t => t.population), c = cooperate(s);
  assert.equal(s.contestedPolitics.initiatives.length, 0);
  const e = s.humanAgendas.evidence.find(e => e.kind === 'working-cooperation');
  assert(e); assert.equal(e.source.id, c.id); assert.equal(e.occurredAt, c.cooperationAt); assert.equal(e.amount, c.requiredSeconds);
  assert.equal(s.humanAgendas.evidence.some(e => ['devouring', 'death', 'custody', 'military-threat', 'ecological'].includes(e.kind)), false);
  step(s); const i = initiative(s); assert.equal(i.doctrine, 'joint-rescue'); assert.equal(i.evidenceId, e.id); assert.equal(i.demonstration, null);
  assert.match(view(s, api).sites[0].governments[0].scene, /working service/);
  const spent = s.campaign.factions.cities.spent, reputation = humanAgendaReputation(s, 'cities');
  must(fund(s)); assert.equal(s.campaign.factions.cities.spent, spent + 18); step(s, 60);
  assert.equal(sources(s)[0].stage, 'demonstrating'); assert(i.demonstration); assert.equal(sources(s)[0].nativePlanIds.length, 1);
  assert.equal(view(s, api).sites[0].doctrines[0].demonstratedSeconds, 0); step(s, 30);
  assert.equal(sources(s)[0].stage, 'deployment'); assert.deepEqual(preference(s, 'cities').kinds, ['protect']);
  assert.match(reason(s, 'contested-politics-select', { id: i.id, doctrine: 'evacuation' }, api), /separately witnessed danger/);
  assert.match(reason(s, 'contested-politics-select', { id: i.id, doctrine: 'dispersion' }, api), /separately witnessed danger/);
  for (const kind of ['evacuate', 'reclaim']) assert(!humanAgendasAction(s, 'life-human-plan-start', { actorId: 'cities', siteId: 'coast', sourceId: 'coast', evidenceId: e.id, kind }, api).ok);
  const ready = must(fund(s)); step(s, 60); const p = plans(s).find(p => p.id === ready.planId);
  assert.equal(p.kind, 'protect'); assert.equal(p.cost, 30); assert.equal(p.status, 'ready'); assert.equal(s.forces.groups.length, 0);
  assert.deepEqual(s.sites.map(t => t.population), population); assert.deepEqual(humanAgendaReputation(s, 'cities'), reputation);
  assert.equal(strategy(s, 'cities', { sourceId: 'garden', targetId: 'garden', kind: 'secure' }, api).targetId, 'coast');
  assert.deepEqual(restoreHumanAgendas(s.humanAgendas, s, api), s.humanAgendas); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('migration baselines existing peaceful receipts and working contracts without replaying their history', () => {
  const s = fixture(); cooperate(s); s.contestedPolitics = createContestedPolitics(s);
  const before = structuredClone(s.humanAgendas.evidence); step(s, 3);
  assert.equal(s.contestedPolitics.initiatives.length, 0); assert.equal(s.contestedPolitics.offices.length, 0); assert.deepEqual(s.humanAgendas.evidence, before);
  assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('new danger supersedes a peaceful proposal while retaining its paid work and breached agreement', () => {
  const s = fixture(), c = cooperate(s); step(s); const first = initiative(s); must(fund(s)); const receipt = first.receipts.inspect;
  harm(s); step(s); const latest = s.contestedPolitics.initiatives.at(-1);
  assert.notEqual(latest.id, first.id); assert.equal(latest.doctrine, 'evacuation'); assert.equal(first.receipts.inspect, receipt); assert.equal(c.status, 'breached');
  assert.match(reason(s, 'contested-politics-fund', { id: first.id }, api), /older doctrine/); assert.equal(s.contestedPolitics.events.length, 0);
  assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
});

test('every civic actor can earn peaceful planning and loss of the live safeguard blocks new joint rescue deployment', () => {
  for (const actorId of ['cities', 'directorate', 'combine', 'renewal']) {
    const s = fixture(actorId), c = cooperate(s); step(s); const i = initiative(s);
    assert.equal(i.actorId, actorId); assert.equal(i.doctrine, 'joint-rescue'); must(fund(s)); step(s, 90);
    assert.equal(sources(s)[0].stage, 'deployment'); assert.deepEqual(preference(s, actorId).kinds, ['protect']);
    must(humanAgendasAction(s, 'life-human-contract-close', { id: c.id }, api));
    const before = structuredClone(s); assert.match(reason(s, 'contested-politics-fund', { id: i.id }, api), /current paid/);
    assert(!fund(s).ok); assert.deepEqual(s, before); assert.deepEqual(preference(s, actorId).kinds, []);
    assert.deepEqual(restoreHumanAgendas(s.humanAgendas, s, api), s.humanAgendas); assert.deepEqual(restore(s.contestedPolitics, s), s.contestedPolitics);
  }
});
