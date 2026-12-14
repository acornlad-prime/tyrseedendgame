import test from 'node:test';
import assert from 'node:assert/strict';
import { createInstitutions, restoreInstitutions, transferCivicPopulation, civicPopulationRouteReason, institutionsTick, departHumanPassengers, arriveHumanPassengers, loseHumanPassengers, civicPassengersInTransit, validateInstitutionPassengerReceipts, institutionResidentProject, institutionResidentProjectQuote, institutionProjectTerms, institutionRefugeCapacity } from '../src/institutions.js';
import { restoreInstitutionPassengers } from '../src/institution-passengers.js';
import { createHumanAgendas, observeHumanAgendas, humanAgendasAction, humanAgendasTick, restoreHumanAgendas, humanAgendaPlanQuote, humanAgendaPlanTotals } from '../src/human-agendas.js';
import { createLifeAccount, recordLifeAccountOutcome } from '../src/life-account.js';
import { marineRequiresPassage } from '../src/hunger-marine.js';

function fixture() {
  const site = (id, owner, neighbors) => ({ id, name: id, owner, neighbors, population: 200000, industry: 20, biomass: 10000, health: 1, owned: false, discovered: true, administration: 'negotiated', organs: {}, act: 2 });
  const s = { elapsed: 0, selectedSite: 'source', stats: { spent: 0, gathered: 0, lost: 0, recovered: 0 }, sites: [site('source', 'cities', ['refuge']), site('refuge', 'directorate', ['source'])], campaign: { act: 2, daughters: [], policies: {}, city: { population: 0, status: 'aided', arrears: 0 }, factions: Object.fromEntries(['cities', 'directorate', 'renewal', 'combine'].map(id => [id, { biomass: 1000, spent: 0, earned: 0, lost: 0, knownSites: [], knownCapabilities: [], relation: 0, treaty: false }])) }, hungerIncorporation: { jobs: [], batches: [] }, hungerMinds: { people: [], jobs: [] }, hungerResponse: { reports: [], convoys: [] }, hungerDomains: { jobs: [] }, hungerSwarm: { jobs: [] }, institutions: createInstitutions(), forces: { groups: [], operations: [], occupations: [] }, settlements: { version: 1, serial: 0, cohorts: [], programs: [] }, evolutionSociety: { households: [] }, humanCoalitions: { admissions: [] }, transports: [] };
  s.lifeAccount = createLifeAccount(s); s.humanAgendas = createHumanAgendas(s); return s;
}
const at = (s, id) => s.sites.find(t => t.id === id);
function admission(s, quota = 40000) {
  const a = { id: 'admission-1', actorId: 'cities', receivingActorId: 'directorate', sourceId: 'source', targetId: 'refuge', route: ['source', 'refuge'], quota, moved: 0, feePerPerson: .0001, paid: 0, status: 'active', nativeSystem: null, nativeId: null }; s.humanCoalitions.admissions.push(a); return a;
}
function apiFor(s) {
  const api = {
    recordLifeAccountOutcome,
    humanPassengerTransport(state, id) { return state.transports.find(t => t.id === id) || null; },
    humanCoalitionAdmission(state, actorId, sourceId, targetId, context = {}) {
      const a = state.humanCoalitions.admissions.find(a => a.status === 'active' && a.actorId === actorId && a.sourceId === sourceId && a.targetId === targetId && (!context.admissionId || context.admissionId === a.id) && (!a.nativeId || a.nativeSystem === context.nativeSystem && a.nativeId === context.nativeId));
      return a ? { ...a, remainingPopulation: a.quota - a.moved } : null;
    },
    commitHumanCoalitionAdmission(state, permit, count, context) {
      const a = state.humanCoalitions.admissions.find(a => a.id === permit.id), bank = state.campaign.factions[permit.actorId];
      const p = context.nativeSystem === 'human-agendas' ? state.humanAgendas.plans.find(p => p.id === context.nativeId) : context.nativeSystem === 'institutions' ? state.institutions.projects.find(p => p.id === context.nativeId) : state.institutions.passengerManifests.find(p => p.id === context.nativeId);
      const limit = context.nativeSystem === 'institutions-passengers' ? p?.count : Math.floor((p?.plannedPopulation || 0) * p?.progress / (p?.duration || institutionProjectTerms(p || {})?.duration || 120)) - (p?.movedPopulation || 0);
      if (!a || !p || p.admissionId !== a.id || a.status !== 'active' || count > limit || count > a.quota - a.moved || bank.biomass < count * a.feePerPerson || a.nativeId && (a.nativeId !== context.nativeId || a.nativeSystem !== context.nativeSystem)) return false;
      a.nativeSystem = context.nativeSystem; a.nativeId = context.nativeId; a.moved += count; a.paid += count * a.feePerPerson; bank.biomass -= count * a.feePerPerson; bank.spent += count * a.feePerPerson; state.campaign.factions[a.receivingActorId].biomass += count * a.feePerPerson;
      if (a.moved === a.quota) a.status = 'exhausted'; return true;
    },
    humanCoalitionPassengerArrivalReason(state, id) { return state.humanCoalitions.admissions.find(a => a.id === id && a.status !== 'closed') ? '' : 'Receiving consent has ended.'; }
  };
  api.transferPopulation = (state, from, to, count, context = {}) => transferCivicPopulation(state, from, to, count, { ...api, ...context });
  return api;
}
function evidence(s) { recordLifeAccountOutcome(s, { sourceSystem: 'incorporation', sourceId: 'observed-threat', eventId: 'completion', at: s.elapsed, siteId: 'source', domainId: null, outcome: 'consumed', people: 1, coercive: true, legacyLossRef: null }); observeHumanAgendas(s); return s.humanAgendas.evidence.find(e => e.actorId === 'cities'); }
function startLand(s, api = apiFor(s)) { const e = evidence(s); const result = humanAgendasAction(s, 'life-human-plan-start', { actorId: 'cities', kind: 'evacuate', siteId: 'source', sourceId: 'source', targetId: 'refuge', evidenceId: e.id }, api); return { result, plan: s.humanAgendas.plans.find(p => p.id === result.planId), api }; }
function stepLand(s, seconds, api) { s.elapsed += seconds; humanAgendasTick(s, {}, seconds, api); }
function paidShip(s, api, count = 40000, includeCohorts = false) {
  const t = { id: `ship-${s.transports.length + 1}`, actorId: 'cities', sourceId: 'source', targetId: 'refuge', capacity: count, status: 'preparing', paid: 90 * Math.max(1,Math.ceil(count/100000)), departedAt: s.elapsed, arrivalAt: s.elapsed + 240, manifestId: null };
  s.campaign.factions.cities.biomass -= t.paid; s.campaign.factions.cities.spent += t.paid; s.transports.push(t);
  const result = departHumanPassengers(s, { transportId: t.id, actorId: 'cities', sourceId: 'source', targetId: 'refuge', admissionId: 'admission-1', count, includeCohorts }, api);
  if (result.ok) { t.manifestId = result.manifestId; t.status = 'travelling'; } return { result, transport: t, manifest: s.institutions.passengerManifests.find(p => p.id === result.manifestId) };
}
const total = s => s.sites.reduce((n, t) => n + t.population, 0) + civicPassengersInTransit(s);

test('a signed foreign refuge moves paid native installments, preserving source citizenship and exact census', () => {
  const s = fixture(), a = admission(s), opening = total(s), bank = s.campaign.factions.cities.biomass, { result, plan, api } = startLand(s);
  assert(result.ok, result.message); assert.equal(plan.admissionId, a.id); assert.equal(plan.plannedPopulation, a.quota); assert.equal(plan.movedPopulation, 0); assert.equal(s.campaign.factions.cities.biomass, bank - 90);
  stepLand(s, 30, api); assert.equal(plan.movedPopulation, 10000); assert.equal(a.moved, 10000); assert.equal(a.paid, 1); assert.equal(total(s), opening); assert.equal(s.settlements.cohorts.length, 1); assert.equal(s.settlements.cohorts[0].civicId, 'cities'); assert.equal(s.settlements.cohorts[0].originId, 'source'); assert.equal(s.settlements.cohorts[0].siteId, 'refuge');
  stepLand(s, 90, api); assert.equal(plan.status, 'completed'); assert.equal(plan.movedPopulation, 40000); assert.equal(s.settlements.cohorts.length, 1); assert.equal(s.settlements.cohorts[0].count, 40000); assert.equal(s.campaign.factions.cities.biomass, bank - 94); assert.equal(total(s), opening); assert.deepEqual(restoreHumanAgendas(structuredClone(s.humanAgendas), s), s.humanAgendas);
});
test('foreign route without admission or exact paid native manifest cannot move or spend', () => {
  const s = fixture(), api = apiFor(s); assert(!startLand(s, api).result.ok); admission(s); const before = structuredClone(s);
  assert.equal(api.transferPopulation(s, 'source', 'refuge', 50), 0); assert.deepEqual(s, before);
  assert.equal(api.transferPopulation(s, 'source', 'refuge', 50, { admissionId: 'admission-1', nativeSystem: 'human-agendas', nativeId: 'invented' }), 0); assert.deepEqual(s, before);
});
test('recipient capacity and money bound real movements; revoked consent stops later installments', () => {
  const s = fixture(), a = admission(s, 12000), { result, plan, api } = startLand(s); assert(result.ok); stepLand(s, 30, api); assert.equal(plan.movedPopulation, 3000); a.status = 'closed'; const before = total(s), paid = a.paid; stepLand(s, 90, api); assert.equal(plan.status, 'interrupted'); assert.equal(plan.movedPopulation, 3000); assert.equal(a.paid, paid); assert.equal(total(s), before);
  const poor = fixture(); admission(poor); poor.campaign.factions.cities.biomass = 90; assert(!startLand(poor).result.ok); assert.equal(poor.campaign.factions.cities.spent, 0);
});
test('protected native populations and other civic cohorts are never conscripted into foreign refuge', () => {
  const s = fixture(); admission(s); s.settlements.serial = 1; s.settlements.cohorts.push({ id: 'passenger-1', count: 195000, originId: 'source', civicId: 'renewal', consent: 'voluntary', location: 'site', siteId: 'source', embarkedAt: 0, settledAt: 0 });
  const { result, plan, api } = startLand(s); assert(result.ok); stepLand(s, 120, api); assert.equal(plan.movedPopulation, 5000); assert.equal(at(s, 'source').population, 195000); assert.equal(s.settlements.cohorts[0].siteId, 'source'); assert.equal(total(s), 400000);
});
test('failed admission payment leaves native and cohort ledgers wholly unchanged', () => {
  const s = fixture(); admission(s); const { result, plan, api } = startLand(s); assert(result.ok); plan.progress = 60; s.elapsed = 60; const refused = { ...api, commitHumanCoalitionAdmission: () => false }; const before = structuredClone(s);
  assert.equal(transferCivicPopulation(s, 'source', 'refuge', 100, { ...refused, admissionId: plan.admissionId, nativeSystem: 'human-agendas', nativeId: plan.id }), 0); assert.deepEqual(s, before);
});
test('marine adjacency never becomes a free land convoy through a signed admission', () => {
  const s = fixture(); at(s, 'source').id = 'coast'; s.sites[0].neighbors = ['metropolis']; s.sites[1].id = 'metropolis'; s.sites[1].neighbors = ['coast'];
  assert(marineRequiresPassage(s.sites[0], s.sites[1])); assert.match(civicPopulationRouteReason(s, 'coast', 'metropolis', apiFor(s)), /marine passage/); assert.equal(transferCivicPopulation(s, 'coast', 'metropolis', 100, apiFor(s)), 0);
});
test('genuine passenger departure removes source census and only a paid completed voyage can add arrivals', () => {
  const s = fixture(), a = admission(s), api = apiFor(s), opening = total(s), { result, transport, manifest } = paidShip(s, api);
  assert(result.ok, result.message); assert.equal(at(s, 'source').population, 160000); assert.equal(at(s, 'refuge').population, 200000); assert.equal(civicPassengersInTransit(s), 40000); assert.equal(total(s), opening); assert.equal(a.paid, 4); assert.equal(a.nativeId, manifest.id); assert.equal(manifest.nativeCount, 40000);
  transport.status = 'arrived'; assert(!arriveHumanPassengers(s, manifest.id, 'refuge', api).ok); assert.equal(total(s), opening); s.elapsed = 240;
  assert(arriveHumanPassengers(s, manifest.id, 'refuge', api).ok); assert.equal(civicPassengersInTransit(s), 0); assert.equal(at(s, 'refuge').population, 240000); assert.equal(total(s), opening); assert.equal(s.lifeAccount.receipts.length, 1); assert.equal(s.settlements.cohorts[0].civicId, 'cities'); assert(!arriveHumanPassengers(s, manifest.id, 'refuge', api).ok); assert(validateInstitutionPassengerReceipts(s, api)); assert.deepEqual(restoreInstitutionPassengers(s.institutions, s).passengerManifests, s.institutions.passengerManifests);
});
test('consenting cohort pieces leave once, retain provenance, and return after closed admission without duplication', () => {
  const s = fixture(); admission(s); s.settlements.serial = 1; s.settlements.cohorts.push({ id: 'passenger-1', count: 190000, originId: 'source', civicId: 'cities', consent: 'voluntary', location: 'site', siteId: 'source', embarkedAt: 0, settledAt: 0 });
  const api = apiFor(s), { result, transport, manifest } = paidShip(s, api, 40000, true); assert(result.ok); assert.equal(manifest.nativeCount, 10000); assert.equal(manifest.cohorts[0].count, 30000); assert.equal(s.settlements.cohorts[0].count, 160000); assert.equal(total(s), 400000);
  s.humanCoalitions.admissions[0].status = 'closed'; s.elapsed = 240; transport.status = 'arrived'; assert(!arriveHumanPassengers(s, manifest.id, 'refuge', api).ok); assert.equal(manifest.status, 'travelling');
  transport.status = 'returned'; transport.arrivalAt = 480; assert(!arriveHumanPassengers(s, manifest.id, 'source', api).ok); s.elapsed = 480; assert(arriveHumanPassengers(s, manifest.id, 'source', api).ok); assert.equal(at(s, 'source').population, 200000); assert.equal(total(s), 400000); assert.equal(s.settlements.cohorts.reduce((n, c) => n + c.count, 0), 200000); assert(validateInstitutionPassengerReceipts(s, api));
});
test('lost passage creates one exact death outcome and cannot later add arrivals or lose people twice', () => {
  const s = fixture(); admission(s); const api = apiFor(s), { transport, manifest } = paidShip(s, api); s.elapsed = 60; transport.status = 'lost';
  assert(loseHumanPassengers(s, manifest.id, 'The paid ship was intercepted.', api).ok); assert.equal(civicPassengersInTransit(s), 0); assert.equal(total(s), 360000); assert.equal(s.lifeAccount.receipts[0].people, 40000); assert.equal(s.lifeAccount.receipts[0].outcome, 'destroyed'); assert.equal(s.lifeAccount.receipts[0].legacyLossRef, null);
  assert(!loseHumanPassengers(s, manifest.id, '', api).ok); assert(!arriveHumanPassengers(s, manifest.id, 'refuge', api).ok); assert.equal(s.lifeAccount.receipts.length, 1); assert(validateInstitutionPassengerReceipts(s, api));
});
test('missing loss recorder, invalid transport, and revoked receiving authority fail without disappearing passengers', () => {
  const s = fixture(); admission(s); const api = apiFor(s), { transport, manifest } = paidShip(s, api); const before = total(s); transport.status = 'lost'; assert(!loseHumanPassengers(s, manifest.id, '', { ...api, recordLifeAccountOutcome: undefined }).ok); assert.equal(total(s), before); transport.status = 'arrived'; s.elapsed = 240; at(s, 'refuge').owner = 'renewal'; assert(!arriveHumanPassengers(s, manifest.id, 'refuge', api).ok); assert.equal(total(s), before);
});
test('strict passenger restore rejects invented people, route, fee binding and terminal outcome', () => {
  const s = fixture(); admission(s); const api = apiFor(s), { transport, manifest } = paidShip(s, api);
  for (const change of [p => p.count++, p => p.nativeCount--, p => p.admissionId = null, p => p.targetId = 'source', p => p.status = 'preparing', p => p.departedAt = 1]) { const raw = structuredClone(s.institutions); change(raw.passengerManifests[0]); assert.throws(() => restoreInstitutionPassengers(raw, s)); }
  transport.status = 'arrived'; s.elapsed = 240; assert(arriveHumanPassengers(s, manifest.id, 'refuge', api).ok); s.lifeAccount.receipts[0].people--; assert.throws(() => validateInstitutionPassengerReceipts(s, api));
});
test('version-two institutions migrate prospectively with no passengers, money or census changes', () => {
  const s = fixture(), raw = structuredClone(s.institutions); raw.version = 2; delete raw.passengerSerial; delete raw.passengerManifests; const before = structuredClone(s); const restored = restoreInstitutions(raw, s); assert.equal(restored.version, 3); assert.equal(restored.passengerSerial, 0); assert.deepEqual(restored.passengerManifests, []); assert.deepEqual(s, before);
  raw.passengerManifests = []; assert.throws(() => restoreInstitutions(raw, s));
});

test('native human agendas select a signed foreign destination autonomously before the source collapses', () => {
  const s = fixture(); admission(s); evidence(s); s.campaign.act = 3; const api = apiFor(s); stepLand(s, 30, api);
  const p = s.humanAgendas.plans.find(p => p.actorId === 'cities'); assert(p); assert.equal(p.kind, 'evacuate'); assert.equal(p.targetId, 'refuge'); assert.equal(p.admissionId, 'admission-1'); assert.equal(p.movedPopulation, 0); assert.equal(at(s, 'source').population, 200000);
  stepLand(s, 120, api); assert.equal(p.movedPopulation, 40000); assert.equal(p.status, 'completed'); assert.equal(total(s), 400000);
});
test('existing institution convoys can fund a foreign admission without a player grant and restore its exact receipt', () => {
  const s = fixture(); admission(s); s.campaign.act = 3; at(s, 'source').owned = true; at(s, 'source').health = .6;
  for (const [id, f] of Object.entries(s.campaign.factions)) f.biomass = id === 'cities' ? 100 : 0;
  const api = apiFor(s), forecast = { siteRates: { source: { maintenanceFactor: 1 } } };
  s.elapsed = 30; institutionsTick(s, forecast, 30, api); const p = s.institutions.projects.find(p => p.kind === 'evacuation'); assert(p); assert.equal(p.joint, false); assert.equal(p.paid.player, 0); assert.equal(p.admissionId, 'admission-1'); assert.equal(p.progress, 0);
  s.elapsed = 150; institutionsTick(s, forecast, 120, api); assert.equal(p.status, 'completed'); assert.equal(p.movedPopulation, 40000); assert.equal(s.campaign.factions.cities.biomass, 6); assert.equal(total(s), 400000); assert.deepEqual(restoreInstitutions(structuredClone(s.institutions), s), s.institutions);
});


test('regional native services pay their exact tier cost and upkeep for finite matching shelter capacity', () => {
  const s = fixture(); s.earthCensusProfile = 'earth-2040-v030'; s.campaign.act = 3; const refuge = at(s,'refuge'); refuge.population = 9000000; refuge.areaKm2 = 1000; const api = apiFor(s);
  const q = institutionResidentProjectQuote(s,'directorate','protected_refuge','refuge',api); assert(q.ok,q.reason); assert.equal(q.regionalTier,3); assert.equal(q.institutionCost,480); assert.equal(q.duration,210); assert.equal(q.refugeCapacity,300000);
  const result = institutionResidentProject(s,'directorate','protected_refuge','refuge',api); assert(result.ok,result.message); const p = s.institutions.projects.find(p=>p.id===result.projectId); assert.equal(p.regionalTier,3); assert.equal(p.paid.institution,480); assert.equal(institutionRefugeCapacity(s,p),0);
  s.elapsed=210; institutionsTick(s,{},210,api); assert.equal(p.status,'active'); assert.equal(institutionRefugeCapacity(s,p),0); s.elapsed=211; institutionsTick(s,{},1,api); assert.equal(p.upkeepPaid,.035*3); assert.equal(institutionRefugeCapacity(s,p),300000);
  refuge.population=1; assert.equal(institutionProjectTerms(p).cost,480); assert.equal(institutionProjectTerms(p).duration,210); assert.equal(institutionRefugeCapacity(s,p),300000); assert.deepEqual(restoreInstitutions(structuredClone(s.institutions),s),s.institutions);
  p.status='suspended'; p.arrears=1; assert.equal(institutionRefugeCapacity(s,p),0);
});
test('regional native evacuation quote, charge, elapsed transport and historical restore agree', () => {
  const s=fixture(); s.earthCensusProfile='earth-2040-v030'; for(const t of s.sites){t.population=9000000;t.areaKm2=1000;} const a=admission(s,300000), api=apiFor(s), e=evidence(s), payload={actorId:'cities',kind:'evacuate',siteId:'source',sourceId:'source',targetId:'refuge',evidenceId:e.id};
  const q=humanAgendaPlanQuote(s,payload,api); assert(q.ok,q.reason); assert.equal(q.cost,270); assert.equal(q.duration,180); assert.equal(q.plannedPopulation,300000); assert.equal(q.regionalTier,3);
  const result=humanAgendasAction(s,'life-human-plan-start',payload,api); assert(result.ok,result.message); const p=s.humanAgendas.plans.find(p=>p.id===result.planId); assert.equal(p.cost,270); assert.equal(p.regionalTier,3); stepLand(s,90,api); assert.equal(p.movedPopulation,150000); stepLand(s,90,api); assert.equal(p.movedPopulation,300000); assert.equal(a.paid,30); assert.equal(s.campaign.factions.cities.spent,300); assert.deepEqual(restoreHumanAgendas(structuredClone(s.humanAgendas),s),s.humanAgendas);
  const wrong=structuredClone(s.humanAgendas); wrong.plans[0].regionalTier=4; assert.throws(()=>restoreHumanAgendas(wrong,s));
});
test('a genuinely paid large passenger charter preserves bounded cohort chunks rather than a giant invalid record', () => {
  const s=fixture(); for(const t of s.sites)t.population=9000000; s.campaign.factions.cities.biomass=10000; admission(s,4000000); const api=apiFor(s),opening=total(s),{result,transport,manifest}=paidShip(s,api,4000000);
  assert(result.ok,result.message); assert.equal(manifest.count,4000000); assert.equal(total(s),opening); s.elapsed=240; transport.status='arrived'; assert(arriveHumanPassengers(s,manifest.id,'refuge',api).ok); assert.equal(s.settlements.cohorts.length,2); assert.deepEqual(s.settlements.cohorts.map(c=>c.count),[3000000,1000000]); assert.equal(total(s),opening); assert(validateInstitutionPassengerReceipts(s,api)); assert.deepEqual(restoreInstitutionPassengers(s.institutions,s).passengerManifests,s.institutions.passengerManifests);
});
test('an existing district asset is never repriced or granted free regional accommodation when the profile expands', () => {
  const s=fixture(); s.campaign.act=3; const api=apiFor(s),r=institutionResidentProject(s,'directorate','protected_refuge','refuge',api); assert(r.ok,r.message); const p=s.institutions.projects.find(p=>p.id===r.projectId); assert(!Object.hasOwn(p,'regionalTier'));
  s.earthCensusProfile='earth-2040-v030'; at(s,'refuge').population=9000000; at(s,'refuge').areaKm2=1000; s.elapsed=150; institutionsTick(s,{},150,api); s.elapsed=151; institutionsTick(s,{},1,api); assert.equal(institutionProjectTerms(p).cost,160); assert.equal(institutionProjectTerms(p).duration,150); assert.equal(institutionRefugeCapacity(s,p),100000); assert.deepEqual(restoreInstitutions(structuredClone(s.institutions),s),s.institutions);
});


test('archived regional evacuation preserves its exact historical tier, cost and moved count', () => {
  const s=fixture(); s.earthCensusProfile='earth-2040-v030'; for(const t of s.sites){t.owner='cities';t.population=9000000;t.areaKm2=1000;} s.campaign.factions.cities.biomass=1000000; const api=apiFor(s);
  for(let i=0;i<262;i++) {
    const recorded=recordLifeAccountOutcome(s,{sourceSystem:'incorporation',sourceId:`event-${i}`,eventId:'completion',at:s.elapsed,siteId:'source',domainId:null,outcome:'consumed',people:1,coercive:true,legacyLossRef:null}); assert(recorded.ok); observeHumanAgendas(s);
    const e=s.humanAgendas.evidence.filter(e=>e.actorId==='cities').at(-1),kind=i<2?'evacuate':'inspect'; const r=humanAgendasAction(s,'life-human-plan-start',{actorId:'cities',kind,siteId:'source',sourceId:'source',targetId:'refuge',evidenceId:e.id},api); assert(r.ok,r.message); stepLand(s,r.duration,api);
  }
  const archived=s.humanAgendas.planArchive.find(r=>r.regionalTiers?.evacuate); assert(archived); assert.equal(archived.regionalTiers.evacuate,3); assert.equal(archived.movedPopulation,300000); assert.equal(humanAgendaPlanTotals(s,'cities').spent,270*2+18*260); assert.deepEqual(restoreHumanAgendas(structuredClone(s.humanAgendas),s),s.humanAgendas);
});


test('sparse territorial area cannot inflate civilian shelter cost or unchanged warning-array service scope', () => {
  const s=fixture(); s.earthCensusProfile='earth-2040-v030'; s.campaign.act=3; const t=at(s,'refuge'); t.population=3000; t.areaKm2=62700; const api=apiFor(s), q=institutionResidentProjectQuote(s,'directorate','protected_refuge','refuge',api);
  assert(q.ok,q.reason); assert.equal(q.regionalTier,1); assert.equal(q.institutionCost,160); assert.equal(q.refugeCapacity,100000);
  t.id='shield'; t.population=1500000; const array=institutionResidentProjectQuote(s,'directorate','orbital_guard','shield',api); assert(array.ok,array.reason); assert.equal(array.institutionCost,220); assert.equal(array.duration,180); assert(!Object.hasOwn(array,'regionalTier'));
});


test('institution trimming preserves paid refuge backing and coalition contribution receipts', () => {
  const s=fixture(); s.campaign.act=3; s.institutions.serial=321;
  s.institutions.projects=Array.from({length:321},(_,i)=>({id:`institution-${i+1}`,actorId:'cities',kind:'evacuation',siteId:'source',targetId:'refuge',status:'completed'}));
  s.humanCoalitions.admissions=[{nativeSystem:'institutions',nativeId:'institution-3',refugeIds:['institution-1']}]; s.humanCoalitions.contributions=[{nativeSystem:'institutions',nativeId:'institution-2'}];
  const r=institutionResidentProject(s,'directorate','protected_refuge','refuge',apiFor(s)); assert(r.ok,r.message); assert.equal(s.institutions.projects.length,320);
  for(const id of ['institution-1','institution-2','institution-3'])assert(s.institutions.projects.some(p=>p.id===id)); assert(!s.institutions.projects.some(p=>p.id==='institution-4'));
});
