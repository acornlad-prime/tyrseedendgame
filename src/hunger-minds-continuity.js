import { householdIndependentMembers } from './named-household-identity.js';
/** A retained person and companion occupy two existing native census places.
 * This pilot refuses cohort/journey enrollment; unrelated people remain free
 * to use the ordinary civic and fleet movement ledgers. */
export function retainedHouseholdReserved(s, household) {
  return (s.hungerMinds?.people || []).some(r => r.householdId === household.id && !['lost','unified'].includes(r.status) && r.siteId === household.siteId);
}
export function retainedNativePopulation(s, site) {
  const id = site?.id || site;
  return (s.evolutionSociety?.households || []).filter(h => h.siteId === id && ['home','divided'].includes(h.status) && !h.cohortId && !h.journey && retainedHouseholdReserved(s, h)).reduce((n,h)=>n+householdIndependentMembers(h).length,0);
}
/** Only a deferred cross-reference, never an alternative Minds validator.
 * Society restores first. The caller must immediately fully restore Minds.
 * Receipt fields are matched here; strict shapes, payment and job constraints
 * remain the responsibility of restoreHungerMinds. */
export function retainedHouseholdTransfer(minds, h, elapsed = Infinity) {
  if (h.cohortId || h.journey || !Array.isArray(minds?.people) || !Array.isArray(minds?.jobs)) return null;
  const people = minds.people.filter(r => r.householdId === h.id);
  if (people.length !== 1) return null;
  const r = people[0];
  if (r.originId !== h.originId || r.siteId !== h.siteId || !Array.isArray(r.entries)) return null;
  const transfers = minds.jobs.filter(j => j.personId === r.id && j.kind === 'transfer' && j.status === 'complete');
  if (transfers.length !== 1) return null;
  const j = transfers[0], entry = r.entries.find(e => e.id === 'transfer');
  return j.siteId === h.originId && j.targetId === h.siteId && j.siteId !== j.targetId && j.progress === j.duration && Number.isFinite(j.endedAt) && j.endedAt >= h.formedAt && j.endedAt <= elapsed && entry?.evidenceId === j.id && entry.time === j.endedAt ? j : null;
}
