import test from 'node:test';
import assert from 'node:assert/strict';
import { createEarthPolitics, ensureEarthPolitics, earthPoliticsTick as tick, earthPoliticsAction as action, earthPoliticsActionReason as reason, earthPoliticsEffects as effects, earthPoliticsAccessReason as accessReason, earthPoliticsView as view, earthPoliticsResponseSources as sources, restoreEarthPolitics as restore, validateEarthPolitics } from '../src/earth-politics.js';
import { createHumanAgendas, observeHumanAgendas, humanAgendasTick, humanAgendasAction, humanAgendasActionReason, humanAgendaAccess } from '../src/human-agendas.js';
import { transferCivicPopulation } from '../src/institutions.js';
function fixture(target = 'coast') {
  const site = (id, owner, neighbors) => ({ id, name: id, owner, neighbors, population: 200000, industry: 20, biomass: 10000, health: 1, owned: true, discovered: true, administration: 'negotiated', organs: {}, act: 2 });
  const s = { elapsed: 0, selectedSite: target, totalGathered: 0, stats: { spent: 0, gathered: 0, lost: 0 }, discoveries: ['language'],
    sites: [site(target, 'cities', ['garden', 'station']), site('garden', 'cities', [target]), site('station', 'directorate', [target]), site('remote', 'renewal', [])],
    campaign: { act: 2, daughters: [], city: { population: 0 }, factions: Object.fromEntries(['cities', 'directorate', 'renewal', 'combine'].map(id => [id, { biomass: 10000, spent: 0, earned: 0, knownSites: [], relation: 0 }])) },
    lifeAccount: { receipts: [], domainLosses: [] }, hungerIncorporation: { jobs: [], batches: [] }, hungerMinds: { people: [], jobs: [] }, hungerResponse: { reports: [], convoys: [] }, hungerDomains: { jobs: [] }, hungerSwarm: { jobs: [] },
    institutions: { serial: 2, projects: [{ id: 'institution-1', kind: 'civic_utilities', actorId: 'cities', siteId: target, joint: true, status: 'active', paid: { institution: 72 }, uptime: 10, upkeepPaid: 1, arrears: 0, startedAt: 0 }, { id: 'institution-2', kind: 'civic_utilities', actorId: 'cities', siteId: 'garden', joint: false, status: 'active', paid: { institution: 120 }, uptime: 10, upkeepPaid: 1, arrears: 0, startedAt: 0 }] },
    forces: { serial: 0, groups: [], operations: [], occupations: [] }, settlements: { cohorts: [], programs: [] }, evolutionSociety: { households: [] }, livingPlanet: { regions: { [target]: { policy: 'opportunistic' } } } };
  s.humanAgendas = createHumanAgendas(s); s.earthPolitics = createEarthPolitics(s); return s;
}
const api = { nativeTargetVisible: (s, id) => get(s, id)?.discovered === true, transferPopulation: transferCivicPopulation, humanAgendaAccess,
  humanAgendasAction: (s, a, p) => humanAgendasAction(s, a, p, api),
  humanAgendasActionReason: (s, a, p) => humanAgendasActionReason(s, a, p, api) };
const get = (s, id) => s.sites.find(t => t.id === id);
function outcome(s, kind = 'consumed', siteId = s.selectedSite) {
  s.lifeAccount.receipts.push({ sourceSystem: 'incorporation', sourceId: `feed-${s.lifeAccount.receipts.length + 1}`, eventId: 'completion', at: s.elapsed, siteId, domainId: null, outcome: kind, people: 10, coercive: false, legacyLossRef: null });
  observeHumanAgendas(s, api);
}
function step(s, dt = 1, a = api) { s.elapsed += dt; observeHumanAgendas(s, a); tick(s, {}, dt, a); }
function demand(s, role = 'labor', actorId = 'cities') { return s.earthPolitics.demands.find(d => d.role === role && d.actorId === actorId); }
function earned(s) {
  s.elapsed += 1; const asset = s.institutions.projects[1]; asset.startedAt = s.elapsed; asset.uptime = 60; asset.upkeepPaid = 1.5;
  const d = demand(s), opened = action(s, 'life-earth-politics-safeguard', { id: d.id }, api); assert(opened.ok, opened.message);
  const c = s.humanAgendas.contracts.find(c => c.id === opened.contractId); s.elapsed += c.requiredSeconds;
  for (const p of s.institutions.projects) { p.uptime += c.requiredSeconds; p.upkeepPaid += c.requiredSeconds * .025; }
  humanAgendasTick(s, {}, c.requiredSeconds, api); tick(s, {}, c.requiredSeconds, api);
  const accepted = action(s, 'life-earth-politics-cooperate', { id: d.id }, api); assert(accepted.ok, accepted.message); return c;
}
function ecology(s, amount) {
  s.hungerResponse.reports = [{ actorId: 'cities', siteId: s.selectedSite, observedAt: s.elapsed, paid: 18, evidence: { permanentLoss: .1, destructiveStock: amount, convertedStock: 0 } }];
  observeHumanAgendas(s, api);
}

test('historical migration captures evidence and operation cursors without political retrofiction', () => {
  const s = fixture(); s.elapsed = 900; s.forces.serial = 31; outcome(s); s.earthPolitics = restore(undefined, s);
  const source = structuredClone(s.humanAgendas); step(s); assert.equal(s.earthPolitics.demands.length, 0); assert.equal(s.earthPolitics.responses.length, 0); assert.equal(s.earthPolitics.operationBaselineSerial, 31); assert.deepEqual(s.humanAgendas, source);
  outcome(s); step(s); assert(s.earthPolitics.demands.length > 0); assert(validateEarthPolitics(s.earthPolitics, s));
});
test('one institution has different real constituencies, demands and material withholding', () => {
  const s = fixture(), before = structuredClone(s.campaign.factions), population = s.sites.map(t => t.population); outcome(s); step(s);
  assert.deepEqual(s.earthPolitics.demands.filter(d => d.actorId === 'cities').map(d => d.role), ['ports', 'labor', 'civic', 'survivors', 'science']);
  assert.equal(demand(s, 'farmers'), undefined); assert.equal(effects(s, 'coast', api).industryMultiplier, .7); assert.equal(effects(s, 'station', api).industryMultiplier, 1);
  assert.deepEqual(s.campaign.factions, { ...before, cities: { ...before.cities, knownSites: ['coast'] }, directorate: { ...before.directorate, knownSites: ['coast'] } }); assert.deepEqual(s.sites.map(t => t.population), population);
  const v = view(s, api).sites[0]; assert(v.divided); assert.equal(new Set(v.constituencies.map(d => d.priority)).size, 5); assert.equal(new Set(v.constituencies.map(d => d.demand)).size, 5);
});
test('native paid response is exact, charges once and does not mint an army', () => {
  const s = fixture(); outcome(s); step(s); const d = demand(s, 'science'), before = s.campaign.factions.cities.biomass;
  const result = action(s, 'life-earth-politics-respond', { id: d.id, kind: 'inspect' }, api); assert(result.ok, result.message);
  assert.equal(s.campaign.factions.cities.biomass, before - 18); assert.equal(s.forces.groups.length, 0); assert.equal(s.forces.operations.length, 0);
  assert.equal(sources(s)[0].nativePlanId, result.planId); assert.equal(sources(s)[0].paid, 18); assert.equal(sources(s)[0].id, result.politicalResponseId);
  const snapshot = structuredClone(s); assert(!action(s, 'life-earth-politics-respond', { id: d.id, kind: 'inspect' }, api).ok); assert.deepEqual(s, snapshot);
  assert.deepEqual(restore(s.earthPolitics, s), s.earthPolitics);
});
test('two independent institutions form a coalition only after each pays its native commitment', () => {
  const s = fixture(); outcome(s); s.campaign.act = 3; step(s, 30);
  assert.equal(s.earthPolitics.responses.length, 2); const coalition = view(s, api).coalitions[0]; assert.deepEqual(coalition.actors.sort(), ['cities', 'directorate']);
  for (const r of sources(s)) assert.equal(s.campaign.factions[r.actorId].spent, r.paid);
  assert.equal(s.forces.groups.length, 0); assert.equal(s.forces.operations.length, 0);
  const saved = structuredClone(s); tick(s, {}, 30, api); assert.deepEqual(s, saved); assert.deepEqual(restore(s.earthPolitics, s), s.earthPolitics);
});
test('bankruptcy leaves demands but creates neither a funded coalition nor free forces', () => {
  const s = fixture(); outcome(s); s.campaign.act = 3; for (const f of Object.values(s.campaign.factions)) f.biomass = 0; step(s, 30);
  assert(s.earthPolitics.demands.length > 0); assert.equal(s.earthPolitics.responses.length, 0); assert.equal(view(s, api).coalitions.length, 0); assert.equal(s.forces.groups.length, 0); assert.equal(s.forces.operations.length, 0);
});
test('gifts cannot cancel refusal; earned native inspection resumes work and renewed harm revokes it', () => {
  const s = fixture(); outcome(s); step(s); s.campaign.factions.cities.biomass += 100000; s.campaign.factions.cities.relation = 100;
  assert.equal(effects(s, 'coast', api).industryMultiplier, .7); const c = earned(s);
  assert.equal(c.status, 'cooperating'); assert.equal(effects(s, 'coast', api).industryMultiplier, 1); assert(view(s, api).sites[0].constituencies.find(d => d.role === 'survivors').severeMemory);
  outcome(s); step(s); assert.equal(c.status, 'breached'); assert.equal(effects(s, 'coast', api).industryMultiplier, .7); assert.equal(s.humanAgendas.evidence.filter(e => e.actorId === 'cities' && e.kind === 'devouring').length, 2);
});
test('growers keep their distinct productive-land demand after other constituencies accept inspection', () => {
  const s = fixture('granary'); s.elapsed++; ecology(s, 10); step(s); const d = demand(s, 'farmers'); assert(d); assert.equal(effects(s, 'granary', api).industryMultiplier, .85);
  const opened = action(s, 'life-earth-politics-safeguard', { id: d.id }, api); assert(opened.ok, opened.message); const c = s.humanAgendas.contracts.find(c => c.id === opened.contractId);
  s.elapsed += c.requiredSeconds; for (const p of s.institutions.projects) p.uptime += c.requiredSeconds; humanAgendasTick(s, {}, c.requiredSeconds, api); tick(s, {}, c.requiredSeconds, api);
  assert(action(s, 'life-earth-politics-cooperate', { id: d.id }, api).ok); assert.equal(effects(s, 'granary', api).industryMultiplier, .85);
  const entries = view(s, api).sites[0].constituencies; assert.equal(entries.find(r => r.role === 'farmers').stance, 'dissenting'); assert.equal(entries.find(r => r.role === 'civic').stance, 'conditional');
  s.livingPlanet.regions.granary.policy = 'reserve'; assert.equal(effects(s, 'granary', api).industryMultiplier, 1);
  s.institutions.projects[0].status = 'suspended'; assert.equal(effects(s, 'granary', api).industryMultiplier, .85);
});
test('commercial gates are local and never close care, inspection or departure', () => {
  const s = fixture(); outcome(s); step(s);
  assert(accessReason(s, { actorId: 'cities', siteId: 'coast', purpose: 'production' }, api));
  for (const purpose of ['care', 'inspection', 'exit', 'evacuation', 'service', 'residence']) assert.equal(accessReason(s, { actorId: 'cities', siteId: 'coast', purpose }, api), '');
  assert.equal(accessReason(s, { actorId: 'cities', siteId: 'garden', purpose: 'trade' }, api), '');
  assert.equal(accessReason(s, { actorId: 'renewal', siteId: 'coast', purpose: 'trade' }, api), '');
});
test('occupation is distinct from cooperation and a lost community does not lend ghost labor', () => {
  const s = fixture(); outcome(s); step(s); s.forces.occupations.push({ actorId: 'player', siteId: 'coast', previousOwner: 'cities' }); get(s, 'coast').owner = 'player';
  assert.equal(view(s, api).sites[0].constituencies.find(r => r.actorId === 'cities' && r.role === 'labor').stance, 'suppressed'); assert.equal(effects(s, 'coast', api).industryMultiplier, .7);
  get(s, 'coast').population = 0; assert.equal(effects(s, 'coast', api).industryMultiplier, 1); assert.equal(view(s, api).sites[0].constituencies.find(r => r.actorId === 'cities' && r.role === 'labor').stance, 'absent');
});
test('selectors are read-only and hide undiscovered politics and funding details', () => {
  const s = fixture(); outcome(s); step(s); const before = structuredClone(s); view(s, api); effects(s, 'coast', api); sources(s); assert.deepEqual(s, before);
  const actions = view(s, api).sites[0].constituencies[0].actions; assert(actions.every(a => typeof a.reason === 'string' && typeof a.cost === 'number'));
  get(s, 'coast').discovered = false; const v = view(s, api); assert.equal(v.sites.length, 0); assert.equal(v.responses.length, 0); assert.equal(v.history.length, 0); assert(reason(s, 'life-earth-politics-respond', { id: demand(s).id }, api));
});
test('strict restoration rejects forged source, timing, money links and operation baselines', () => {
  const s = fixture(); outcome(s); step(s); const d = demand(s, 'science'); assert(action(s, 'life-earth-politics-respond', { id: d.id, kind: 'inspect' }, api).ok);
  for (const corrupt of [r => r.serial++, r => r.operationBaselineSerial++, r => r.humanBaselineSerial = s.humanAgendas.serial + 1, r => r.demands[0].evidenceId = 'missing', r => r.demands[0].actorId = 'renewal', r => r.demands[0].firstObservedAt = s.elapsed + 1, r => r.demands[0].observation++, r => r.demands[0].severeEvidenceId = 'missing', r => r.demands.push(r.demands[0]), r => r.responses[0].nativePlanId = 'human-999999', r => r.responses[0].kind = 'reclaim', r => r.responses[0].createdAt = s.elapsed + 1, r => r.seen[r.demands[0].evidenceId] = 1000]) {
    const raw = structuredClone(s.earthPolitics); corrupt(raw); assert.throws(() => restore(raw, s));
  }
  assert.deepEqual(restore(s.earthPolitics, s), s.earthPolitics); assert.equal(ensureEarthPolitics(s), s.earthPolitics);
});
test('repeated native observation updates stay in bounded demands without replaying migration history', () => {
  const s = fixture('granary'); for (let i = 1; i <= 1000; i++) { s.elapsed++; ecology(s, i); tick(s, {}, 1, api); }
  assert.equal(s.humanAgendas.evidence.length, 1); assert.equal(s.earthPolitics.demands.length, 3); assert.equal(Object.keys(s.earthPolitics.seen).length, 1); assert.equal(s.earthPolitics.seen[s.humanAgendas.evidence[0].id], 1000); assert.equal(s.earthPolitics.responses.length, 0); assert.deepEqual(restore(s.earthPolitics, s), s.earthPolitics);
});
test('native military-threat evidence yields bounded practical demands without invented casualties', () => {
  const s = fixture(); s.humanAgendas.evidence.push({ id: 'human-1', actorId: 'cities', witnessId: 'coast', siteId: 'coast', kind: 'military-threat', occurredAt: 0, observedAt: 0, people: 0, amount: 60, source: { system: 'operation', id: 'o1', event: 'paid-hostile-deployment' } }); s.humanAgendas.serial = 1; step(s);
  assert(demand(s, 'ports')); assert(demand(s, 'survivors')); assert(s.earthPolitics.demands.every(d => d.severeEvidenceId === null)); assert.equal(s.lifeAccount.receipts.length, 0); assert.equal(effects(s, 'coast', api).industryMultiplier, .7);
});

test('historical discovery alone does not reveal current foreign politics or enable decisions', () => {
  const s = fixture(); outcome(s); step(s); const hidden = { ...api, nativeTargetVisible: () => false }, before = structuredClone(s);
  assert.equal(view(s, hidden).sites.length, 0); assert.equal(view(s, hidden).responses.length, 0); assert.equal(view(s, hidden).history.length, 0);
  assert.match(reason(s, 'life-earth-politics-respond', { id: demand(s).id }, hidden), /current report/);
  assert.equal(effects(s, 'coast', hidden).industryMultiplier, .7); assert.deepEqual(s, before);
});

test('a political departure request delegates real paid native movement and conserves residents', () => {
  const s = fixture(); outcome(s); step(s); const d = demand(s, 'ports'), total = s.sites.reduce((n, t) => n + t.population, 0);
  const result = action(s, 'life-earth-politics-respond', { id: d.id, kind: 'evacuate' }, api); assert(result.ok, result.message);
  s.elapsed += 120; humanAgendasTick(s, {}, 120, api); tick(s, {}, 120, api);
  const p = s.humanAgendas.plans.find(p => p.id === result.planId); assert.equal(p.status, 'completed'); assert.equal(p.movedPopulation, 100000);
  assert.equal(get(s, 'coast').population, 100000); assert.equal(get(s, 'garden').population, 300000); assert.equal(s.sites.reduce((n, t) => n + t.population, 0), total);
  assert.equal(sources(s)[0].status, 'completed'); assert.deepEqual(restore(s.earthPolitics, s), s.earthPolitics);
});
test('a same-timestamp old plan is not retroactively adopted after migration', () => {
  const s = fixture('granary'); ecology(s, 1); const e = s.humanAgendas.evidence[0];
  assert(humanAgendasAction(s, 'life-human-plan-start', { actorId: 'cities', siteId: 'granary', evidenceId: e.id, kind: 'inspect' }, api).ok);
  s.earthPolitics = restore(undefined, s); s.elapsed = 1; ecology(s, 2); s.campaign.act = 3; step(s, 30);
  assert(s.earthPolitics.demands.length > 0); assert.equal(s.earthPolitics.responses.length, 0); assert.deepEqual(restore(s.earthPolitics, s), s.earthPolitics);
});
