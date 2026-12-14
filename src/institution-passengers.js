import { daughterAt } from './governance.js';
import { livingConflictLinkReason } from './living-conflict-links.js';
import { hungerIncorporationNativePopulation } from './hunger-incorporation.js';
import { retainedNativePopulation } from './hunger-minds-continuity.js';

const rows = x => Array.isArray(x) ? x : [];
const at = (s, id) => rows(s.sites).find(t => t.id === id);
const bad = message => ({ ok: false, count: 0, message });
const good = (count, extra = {}) => ({ ok: true, count, ...extra });
const committed = p => ['building', 'active', 'breached'].includes(p.status);
const manifests = s => rows(s.institutions?.passengerManifests);
const manifestAt = (s, id) => manifests(s).find(p => p.id === id);
const treasury = (s, id) => s.campaign?.factions?.[id];
const safeHome = (s, t, actorId) => t && t.owner === actorId && treasury(s, actorId) && t.act !== 5 && (t.act || 1) <= s.campaign.act && t.industry > 0 && t.administration !== 'rule' && !daughterAt(s, t) && !rows(s.forces?.occupations).some(o => o.siteId === t.id) && !rows(s.forces?.operations).some(o => ['fighting', 'holding'].includes(o.status) && o.actorId !== actorId && o.kind !== 'defend' && o.targetId === t.id);
const provenance = c => ({ id: c.id, count: c.count, originId: c.originId, civicId: c.civicId, consent: c.consent, location: c.location, siteId: c.siteId, embarkedAt: c.embarkedAt, settledAt: c.settledAt, ...(c.vesselId !== undefined ? { vesselId: c.vesselId } : {}) });
const samePeople = (a, b) => a.originId === b.originId && a.civicId === b.civicId && a.consent === b.consent && a.embarkedAt === b.embarkedAt && a.settledAt === b.settledAt;
const outcome = (s, p, status, siteId) => ({ sourceSystem: 'institutions-passengers', sourceId: p.id, eventId: status, at: s.elapsed, siteId, domainId: null, outcome: status === 'lost' ? 'destroyed' : 'evacuated', people: p.count, coercive: false, legacyLossRef: null });

/** These people are absent from every site and ordinary settlement cohort.
 * The conventional transport owns the ship; this manifest owns its passengers. */
export function civicPassengersInTransit(s) { return manifests(s).filter(p => p.status === 'travelling').reduce((n, p) => n + p.count, 0); }

export function departHumanPassengers(s, request = {}, api = {}) {
  const { transportId, actorId, sourceId, targetId, admissionId = null, includeCohorts = false } = request;
  const source = at(s, sourceId), target = at(s, targetId), transport = api.humanPassengerTransport?.(s, transportId);
  if (!s.institutions || !Number.isSafeInteger(s.institutions.passengerSerial) || !Array.isArray(s.institutions.passengerManifests) || !Number.isSafeInteger(s.settlements?.serial)) return bad('The authoritative civic passenger ledger is unavailable.');
  if (s.ending || !safeHome(s, source, actorId) || !safeHome(s, target, target?.owner) || source.id === target.id || !source.neighbors.includes(target.id) || !target.neighbors.includes(source.id) || livingConflictLinkReason(s, sourceId, targetId)) return bad('The actual civic departure and receiving route are not safe.');
  if (manifests(s).some(p => p.transportId === transportId) || manifests(s).length >= 1024 || s.institutions.passengerSerial >= 1e9) return bad('This transport already has a passenger manifest, or the bounded ledger is full.');
  if (!transport || transport.id !== transportId || transport.actorId !== actorId || transport.sourceId !== sourceId || transport.targetId !== targetId || transport.status !== 'preparing' || transport.departedAt !== s.elapsed || !(transport.paid > 0) || transport.manifestId || !Number.isSafeInteger(transport.capacity) || transport.capacity <= 0 || !Number.isFinite(transport.arrivalAt) || transport.arrivalAt <= s.elapsed) return bad('Passengers need a named, already paid conventional vehicle with real capacity and future travel time.');
  if (!Number.isSafeInteger(request.count) || request.count <= 0 || !Number.isSafeInteger(source.population) || !Number.isSafeInteger(target.population)) return bad('Choose an exact number of living residents.');
  if (rows(s.settlements.programs).some(p => p.siteId === sourceId && committed(p))) return bad('A continuing collective commitment protects this source population.');
  const context = { admissionId, nativeSystem: 'institutions-passengers', transportId };
  const admission = source.owner !== target.owner ? api.humanCoalitionAdmission?.(s, actorId, sourceId, targetId, context) : null;
  if (source.owner !== target.owner && (!admission || admission.id !== admissionId || admission.actorId !== actorId || admission.receivingActorId !== target.owner || admission.sourceId !== sourceId || admission.targetId !== targetId || !Number.isSafeInteger(admission.remainingPopulation) || admission.remainingPopulation <= 0 || !Number.isFinite(admission.feePerPerson) || !(admission.feePerPerson > 0))) return bad('The receiving community has not signed a finite funded admission for this passage.');
  const located = s.settlements.cohorts.filter(c => c.location === 'site' && c.siteId === sourceId), reserved = new Set(rows(s.settlements.programs).filter(committed).flatMap(p => p.cohortIds));
  const recorded = located.reduce((n, c) => n + c.count, 0), nativeAvailable = source.population - recorded - retainedNativePopulation(s, source) - hungerIncorporationNativePopulation(s, source);
  if (!Number.isSafeInteger(nativeAvailable) || nativeAvailable < 0) return bad('The source census does not safely reconcile its protected resident records.');
  const limit = Math.min(request.count, transport.capacity, 10000000, 1e10 - target.population, admission?.remainingPopulation ?? Infinity, admission ? Math.floor(treasury(s, actorId).biomass / admission.feePerPerson) : Infinity);
  if (!Number.isSafeInteger(limit) || limit <= 0) return bad('The funded route has no available passenger places.');
  let count = Math.min(limit, nativeAvailable), nativeCount = count;
  const cohorts = [];
  if (includeCohorts) for (const c of located) {
    if (count >= limit) break;
    if (c.consent !== 'voluntary' || c.civicId !== actorId || reserved.has(c.id)) continue;
    const people = Math.min(c.count, limit - count); if (people > 0) { cohorts.push({ ...provenance(c), count: people }); count += people; }
  }
  if (!count) return bad('No uncommitted consenting residents fit this funded admission and vehicle.');
  const m = s.institutions;
  const p = { id: `civic-passengers-${m.passengerSerial + 1}`, transportId, actorId, receivingActorId: target.owner, sourceId, targetId, admissionId: admission?.id || null, status: 'preparing', departedAt: s.elapsed, endedAt: null, count, nativeCount, cohorts, reason: '' };
  // The admission owner verifies this provisional native manifest against the
  // already paid ship. A declined charge leaves all source records untouched.
  m.passengerManifests.push(p);
  if (admission && api.commitHumanCoalitionAdmission?.(s, admission, count, { ...context, nativeId: p.id }) !== true) { m.passengerManifests.pop(); return bad('The receiving community’s actual admission fee or consent could not be committed.'); }
  m.passengerSerial++; p.status = 'travelling';
  for (const chunk of cohorts) { const c = s.settlements.cohorts.find(c => c.id === chunk.id); c.count -= chunk.count; }
  s.settlements.cohorts = s.settlements.cohorts.filter(c => c.count > 0);
  source.population -= count;
  if (sourceId === 'metropolis') s.campaign.city.population = source.population;
  return good(count, { manifestId: p.id });
}

export function arriveHumanPassengers(s, manifestId, targetId, api = {}) {
  const p = manifestAt(s, manifestId), transport = p && api.humanPassengerTransport?.(s, p.transportId), target = at(s, targetId);
  if (!p || p.status !== 'travelling') return bad('Only the passengers still aboard this exact transport can land.');
  const returning = targetId === p.sourceId, status = returning ? 'returned' : 'arrived';
  if (!transport || transport.manifestId !== p.id || transport.status !== status || transport.actorId !== p.actorId || transport.sourceId !== p.sourceId || transport.targetId !== p.targetId || !(transport.paid > 0) || transport.arrivalAt > s.elapsed || targetId !== (returning ? p.sourceId : p.targetId)) return bad('The paid conventional passage has not physically reached this destination.');
  if (!safeHome(s, target, returning ? p.actorId : p.receivingActorId) || target.owned && target.health < .75 || !Number.isSafeInteger(target.population) || target.population + p.count > 1e10) return bad('The named receiving community cannot safely receive this manifest; passengers remain aboard.');
  if (!returning && p.admissionId) {
    if (typeof api.humanCoalitionPassengerArrivalReason !== 'function') return bad('The receiving signature and reserved accommodation cannot be verified.');
    const reason = api.humanCoalitionPassengerArrivalReason(s, p.admissionId, p.id); if (reason) return bad(reason);
  }
  const additions = p.cohorts.map(c => ({ ...c, location: 'site', siteId: targetId }));
  for (let remaining = p.nativeCount; remaining > 0; remaining -= 3000000) additions.push({ count: Math.min(3000000,remaining), originId: p.sourceId, civicId: p.actorId, consent: 'voluntary', location: 'site', siteId: targetId, embarkedAt: p.departedAt, settledAt: s.elapsed });
  const reserved = new Set(rows(s.settlements.programs).filter(committed).flatMap(q => q.cohortIds)), all = s.settlements.cohorts, merges = [], pending = [];
  for (const addition of additions) {
    const existing = all.find(c => c.location === 'site' && c.siteId === targetId && !reserved.has(c.id) && samePeople(c, addition) && c.count + addition.count + merges.filter(x => x.cohort === c).reduce((n, x) => n + x.count, 0) <= 3000000);
    if (existing) merges.push({ cohort: existing, count: addition.count });
    else pending.push(addition);
  }
  if (all.length + pending.length > 10000 || s.settlements.serial + pending.length > 1e9) return bad('The authoritative resident record has no room for another arriving cohort.');
  const receipt = api.recordLifeAccountOutcome?.(s, outcome(s, p, status, targetId));
  if (!receipt?.ok) return bad('The exact passenger arrival outcome could not be recorded safely.');
  for (const x of merges) x.cohort.count += x.count;
  for (const addition of pending) all.push({ ...addition, id: `passenger-${++s.settlements.serial}` });
  target.population += p.count; if (targetId === 'metropolis') s.campaign.city.population = target.population;
  p.status = status; p.endedAt = s.elapsed; p.reason = returning ? 'The same passengers returned to their surviving civic source.' : 'The same passengers reached the signed receiving community.';
  return good(p.count);
}

export function loseHumanPassengers(s, manifestId, reason = '', api = {}) {
  const p = manifestAt(s, manifestId), transport = p && api.humanPassengerTransport?.(s, p.transportId);
  if (!p || p.status !== 'travelling') return bad('This manifest has no living passengers still aboard.');
  if (!transport || transport.manifestId !== p.id || transport.status !== 'lost' || transport.actorId !== p.actorId || transport.sourceId !== p.sourceId || transport.targetId !== p.targetId || !(transport.paid > 0)) return bad('Only the actual loss of this passenger transport can remove its residents.');
  const receipt = api.recordLifeAccountOutcome?.(s, outcome(s, p, 'lost', p.sourceId));
  if (!receipt?.ok) return bad('The exact passenger loss could not be recorded safely.');
  p.status = 'lost'; p.endedAt = s.elapsed; p.reason = String(reason || 'The named conventional passenger transport was lost.').slice(0, 600);
  return good(p.count);
}

export function restoreInstitutionPassengers(raw, s) {
  const fail = () => { throw new Error('The civic passenger manifest memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).sort().join(' ') !== keys.split(' ').sort().join(' ')) fail(); };
  const number = (n, max = 1e12) => { if (!Number.isFinite(n) || n < 0 || n > max) fail(); };
  const integer = (n, max = 1e9) => { number(n, max); if (!Number.isSafeInteger(n)) fail(); };
  const text = (t, max = 100) => { if (typeof t !== 'string' || !t || t.length > max) fail(); };
  integer(raw.passengerSerial); if (!Array.isArray(raw.passengerManifests) || raw.passengerManifests.length > 1024 || raw.passengerSerial !== raw.passengerManifests.length) fail();
  const ids = new Set(), transports = new Set();
  for (const p of raw.passengerManifests) {
    shape(p, 'id transportId actorId receivingActorId sourceId targetId admissionId status departedAt endedAt count nativeCount cohorts reason');
    const serial = Number(p.id?.match(/^civic-passengers-([1-9]\d*)$/)?.[1]); if (!serial || serial > raw.passengerSerial || ids.has(p.id)) fail(); ids.add(p.id);
    text(p.transportId); if (transports.has(p.transportId)) fail(); transports.add(p.transportId);
    if (!treasury(s, p.actorId) || !treasury(s, p.receivingActorId) || !at(s, p.sourceId) || !at(s, p.targetId) || p.sourceId === p.targetId || !at(s, p.sourceId).neighbors.includes(p.targetId) || !at(s, p.targetId).neighbors.includes(p.sourceId) || at(s, p.sourceId).act === 5 || at(s, p.targetId).act === 5) fail();
    if (!['travelling', 'arrived', 'returned', 'lost'].includes(p.status)) fail(); number(p.departedAt, s.elapsed); if (p.status === 'travelling' ? p.endedAt !== null : !Number.isFinite(p.endedAt) || p.endedAt < p.departedAt || p.endedAt > s.elapsed) fail();
    integer(p.count, 10000000); if (!p.count) fail(); integer(p.nativeCount, p.count); if (!Array.isArray(p.cohorts) || p.cohorts.length > 10000) fail();
    const cohortIds = new Set(); let people = p.nativeCount;
    for (const c of p.cohorts) {
      shape(c, 'id count originId civicId consent location siteId embarkedAt settledAt' + (Object.hasOwn(c, 'vesselId') ? ' vesselId' : ''));
      if (!/^passenger-[1-9]\d*$/.test(c.id) || cohortIds.has(c.id) || !at(s, c.originId) || c.civicId !== p.actorId || c.consent !== 'voluntary' || c.location !== 'site' || c.siteId !== p.sourceId) fail(); cohortIds.add(c.id);
      integer(c.count, 3000000); if (!c.count) fail(); number(c.embarkedAt, p.departedAt); number(c.settledAt, p.departedAt); if (c.settledAt < c.embarkedAt || c.vesselId !== undefined && (typeof c.vesselId !== 'string' || !c.vesselId)) fail(); people += c.count;
    }
    if (people !== p.count || typeof p.reason !== 'string' || p.reason.length > 600) fail();
    if (p.admissionId !== null) {
      text(p.admissionId); const a = rows(s.humanCoalitions?.admissions).find(a => a.id === p.admissionId);
      if (!a || a.actorId !== p.actorId || a.receivingActorId !== p.receivingActorId || a.sourceId !== p.sourceId || a.targetId !== p.targetId || a.nativeSystem !== 'institutions-passengers' || a.nativeId !== p.id || a.moved !== p.count || a.quota < p.count) fail();
    } else if (p.actorId !== p.receivingActorId) fail();
  }
  return { passengerSerial: raw.passengerSerial, passengerManifests: structuredClone(raw.passengerManifests) };
}

/** Run after both transport and life-account owners have restored their state. */
export function validateInstitutionPassengerReceipts(s, api = {}) {
  for (const p of manifests(s)) {
    const t = api.humanPassengerTransport?.(s, p.transportId), fail = () => { throw new Error('The civic passenger manifest has no matching paid transport or exact outcome.'); };
    if (!t || t.manifestId !== p.id || t.actorId !== p.actorId || t.sourceId !== p.sourceId || t.targetId !== p.targetId || !(t.paid > 0) || t.capacity < p.count || t.departedAt !== p.departedAt) fail();
    if (p.status === 'travelling' ? !['travelling', 'returning', 'arrived', 'returned'].includes(t.status) : t.status !== p.status || p.endedAt < t.arrivalAt && p.status !== 'lost') fail();
    const receipts = rows(s.lifeAccount?.receipts).filter(e => e.sourceSystem === 'institutions-passengers' && e.sourceId === p.id);
    if (p.status === 'travelling') { if (receipts.length) fail(); continue; }
    const expected = outcome({ elapsed: p.endedAt }, p, p.status, p.status === 'arrived' ? p.targetId : p.sourceId);
    if (receipts.length !== 1 || Object.keys(expected).some(k => receipts[0][k] !== expected[k])) fail();
  }
  return true;
}
