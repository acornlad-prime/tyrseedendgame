import { civicPowersBoundaryReason } from './civic-powers-access.js';
import {livingConflictLinkReason} from './living-conflict-links.js';
import {marineRequiresPassage} from './hunger-marine.js';
import {hungerIncorporationNativePopulation} from './hunger-incorporation.js';
import { retainedNativePopulation } from './hunger-minds-continuity.js';
import { territorialAccess, agreementAccess, daughterAt } from './governance.js';
import { institutionResidentProject } from './institutions.js';
import { RESIDENT_CONSTITUENCIES as DEFINITIONS, RESIDENT_ISSUES as ISSUES, RESIDENT_REVIEW_SECONDS as INTERVAL, RESIDENT_JOURNEY as JOURNEY, RESIDENT_MODES } from './campaign-residents-content.js';
const at = (s, id) => s.sites.find(x => x.id === (typeof id === 'string' ? id : id?.id));
const def = id => DEFINITIONS.find(x => x.id === id);
const org = (s, id) => s.campaignResidents?.organizations.find(x => x.id === id);
const occupation = (s, id) => (s.forces?.occupations || []).find(x => x.siteId === id && x.actorId === 'player');
const civic = (s, t) => occupation(s, t?.id)?.previousOwner || t?.owner || null;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const good = (message = '', extra = {}) => ({ ok: true, message, ...extra });
const bad = message => ({ ok: false, message });
const activeProgram = p => ['building', 'active', 'breached'].includes(p.status);
const liveAgreement = a => ['offered', 'watching'].includes(a.status);
const activeJourney = j => ['moving', 'blocked'].includes(j.status);
const record = (s, o, kind, text, referenceId = null) => { s.campaignResidents.history.push({ time: s.elapsed, organizationId: o.id, siteId: o.siteId, kind, text, referenceId }); s.campaignResidents.history = s.campaignResidents.history.slice(-160); };
export function createCampaignResidents() { return { version: 1, serial: 0, reviewClock: 0, organizations: [], agreements: [], journeys: [], initiatives: [], sponsorships: [], history: [] }; }
const newIssue = id => ({ id, status: 'quiet', openedAt: null, stress: 0, relief: 0, reason: '', agreementId: null });
const cohortsHere = (s, t, actor) => (s.settlements?.cohorts || []).filter(c => c.location === 'site' && c.siteId === t.id && c.civicId === actor);
function represented(s, o) {
  const t = at(s, o.siteId); if (!t) return 0;
  // A change of territorial owner does not erase the existing native council.
  // Other civic communities retain their representation. These are people
  // already in the site count, never an additional simulated population.
  const others = (s.settlements?.cohorts || []).filter(c => c.location === 'site' && c.siteId === t.id && c.civicId !== o.civicId).reduce((n, c) => n + c.count, 0);
  return Math.max(0, t.population - others);
}
function controlled(s, t, api = {}) { return !!t?.owned && t.health > 0 && !t.ruined && !daughterAt(s, t) && t.owner !== 'sibling' && !api.authorityReason?.(s, t); }
function actualCouncil(s, o) {
  const t = at(s, o.siteId), r = s.dominion?.regions?.[o.siteId];
  return represented(s, o) > 0 && t.owner === o.civicId && !occupation(s, t.id) && t.administration !== 'rule' && !daughterAt(s, t) && (!t.owned || !!territorialAccess(s,at(s,o.siteId)) && r?.autonomy === 'independent' && !r.serviceBreached);
}
function garrison(s, o) { return (s.forces?.groups || []).some(g => g.actorId === 'player' && g.location.kind === 'site' && g.location.siteId === o.siteId && g.readiness >= .75 && g.biomass > 0 && g.capital?.length); }
function regime(s, o) {
  const t = at(s, o.siteId); if (occupation(s, o.siteId) || t.administration === 'rule') return 'dominion';
  if (daughterAt(s, t) || s.campaign.policies.mind === 'commonwealth') return 'commonwealth';
  return s.campaign.path === 'exodus' || s.campaign.policies.feed === 'consume' ? 'host' : 'partnership';
}
function observe(s, o, f) {
  const t = at(s, o.siteId), r = s.dominion?.regions?.[o.siteId], rates = f.siteRates?.[t.id];
  return { at: s.elapsed, population: represented(s, o), service: t.owned ? clamp(rates?.service ?? 0) : 1, health: t.owned ? clamp(t.health) : 1,
    ecology: clamp(s.regionalDevelopment?.regions?.[t.id]?.ecology ?? 1), extraction: r?.extraction ?? (occupation(s, t.id) ? 35 : 0),
    autonomy: occupation(s, t.id) ? r?.autonomy === 'command' ? 'command' : 'local' : r?.autonomy || 'independent',
    occupied: !!occupation(s, t.id) || t.administration === 'rule', attacked: (s.forces?.operations || []).some(x => ['moving', 'fighting', 'holding'].includes(x.status) && x.targetId === t.id && x.kind !== 'defend' && x.actorId !== o.civicId),
    destructive: !!t.owned && (s.campaign.policies.feed === 'consume' || s.lifePolitics?.policies?.harvest?.choice === 'pulse' && s.lifePolitics.policies.harvest.targetId === t.id), regime: regime(s, o) };
}
function concern(o, issueId, v) {
  if (!v.population) return '';
  if (issueId === 'work') {
    if (o.id === 'commons' && (v.destructive || v.ecology < .55)) return v.destructive ? 'The people tending this ground observe destructive feeding at their own home.' : `Their local ecology has fallen to ${Math.round(v.ecology * 100)}%. Recovery takes actual time and remaining living ground.`;
    if (v.service < .95 || v.health < (o.id === 'custodians' ? .85 : .8)) return `Residents observe ${Math.round(v.service * 100)}% local service and ${Math.round(v.health * 100)}% shelter health.`;
    if (o.id === 'shifts' && v.extraction > 35) return `The current charter takes ${v.extraction}% of this factory’s output. The joined shifts ask to retain at least 65%.`;
  }
  if (issueId === 'space' && (v.occupied || v.autonomy === 'command' || o.id === 'commons' && v.autonomy !== 'independent')) return v.occupied ? 'The garrison holds this place. The delegates ask to negotiate who answers for its services; occupation has not become consent.' : 'The current administration leaves less local decision-making than this constituency’s mandate.';
  if (issueId === 'safety' && (v.attacked || v.health < .55 || o.issues.some(i => i.id !== 'safety' && i.stress >= 180))) return v.attacked ? 'An actual hostile operation is approaching or fighting at this home.' : 'Sustained failed undertakings have made some households ask for another home. A request has not moved anyone.';
  return '';
}
function organize(s) {
  for (const d of DEFINITIONS) {
    if (org(s, d.id)) continue;
    const candidates = d.sites.map(id => at(s, id)).filter(t => t?.discovered && t.population > 0 && civic(s, t) === d.civicId && (t.act || 1) <= s.campaign.act);
    const t = candidates.find(t => t.owned) || candidates[0]; if (!t) continue;
    const o = { id: d.id, civicId: d.civicId, siteId: t.id, formedAt: s.elapsed, representative: 0, termStartedAt: s.elapsed, mode: 'petition', approach: 'cautious', honored: 0, broken: 0, coerced: 0, enforcedUntil: 0, autonomyClock: 0, autonomousDepartures: 0, lastObservation: null, issues: ISSUES.map(newIssue) };
    s.campaignResidents.organizations.push(o); record(s, o, 'organized', `${d.name} chooses ${d.representatives[0]} to speak for actual residents of ${t.name}.`);
  }
}
function routeReason(s, o, targetId, api = {}) {
  const source = at(s, o.siteId), target = at(s, targetId);
  const cut=source&&target&&livingConflictLinkReason(s,source.id,target.id);if(cut)return cut;
  if(source&&target&&marineRequiresPassage(source,target))return 'This civic journey needs an actual inhabited marine passage.';
  if (!source || !target || source.id === target.id || source.act === 5 || target.act === 5 || !source.neighbors.includes(target.id) || !target.neighbors.includes(source.id)) return 'A civic journey needs a reciprocal neighboring Earth route. A distant shore requires a real inhabited ship.';
  const protectedExit=api.civicPowersProtectedExit?.(s,o.civicId,source.id,target.id)===true;
  if ((!protectedExit&&(source.owner !== o.civicId || source.administration === 'rule' || occupation(s,source.id))) || target.owner !== o.civicId || target.administration === 'rule' || occupation(s,target.id)) return 'Both ends must retain the same consenting civic authority without occupation.';
  if (daughterAt(s, source) || daughterAt(s, target)) return 'Another mind controls an endpoint. This civic route cannot substitute for her own transit agreement.';
  if ((s.settlements?.programs || []).some(p => p.siteId === source.id && activeProgram(p))) return 'An ongoing collective settlement protects this source population; its commitment must end before a departure can be agreed.';
  if (!target.discovered || target.ruined || target.owned && target.health < .75 || target.population >= 1e10) return 'The named receiving community needs known, functioning shelter and population capacity.';
  if ((s.forces?.operations || []).some(x => ['moving', 'fighting', 'holding'].includes(x.status) && x.kind !== 'defend' && [source.id, target.id].includes(x.targetId) && x.actorId !== o.civicId)) return 'A route endpoint is under direct attack. The paid departure waits for a safe civic passage.';
  if (typeof api.transferPopulation !== 'function') return 'The located population-transfer service is unavailable; the departure remains a request.';
  return '';
}
function available(s, o) {
  const t = at(s, o.siteId), cohorts = (s.settlements?.cohorts || []).filter(c => c.location === 'site' && c.siteId === t.id);
  const reserved = new Set((s.settlements?.programs || []).filter(activeProgram).flatMap(p => p.cohortIds));
  return Math.max(0, t.population - cohorts.reduce((n, c) => n + c.count, 0) - (retainedNativePopulation(s, t)+hungerIncorporationNativePopulation(s, t))) + cohorts.filter(c => c.civicId === o.civicId && c.consent === 'voluntary' && !reserved.has(c.id)).reduce((n, c) => n + c.count, 0);
}
function departureReason(s, o, targetId, api, joint) {
  if (!o.issues.some(i => i.status !== 'quiet' && i.status !== 'resolved')) return 'The delegates have no current departure mandate.';
  if (s.campaignResidents.journeys.some(j => j.organizationId === o.id && activeJourney(j))) return 'This constituency already has a paid journey. Finish it or release its remaining commitment first.';
  if (s.campaignResidents.journeys.length >= 48) return 'The bounded civic-journey ledger is full.';
  const reason = routeReason(s, o, targetId, api); if (reason) return reason;
  if (!available(s, o)) return 'All remaining residents belong to other civic communities or protected commitments.';
  const t = at(s, o.siteId), player = joint ? 36 : 0;
  if (joint && (!controlled(s, t, api) || !territorialAccess(s,at(s,o.siteId)) && api.civicPowersProtectedExit?.(s,o.civicId,o.siteId,targetId)!==true || s.campaign.factions[o.civicId].relation < 0)) return 'Your local co-funding needs command of this reserve and the named institution’s continuing agreement.';
  if (joint && t.biomass < Math.max(80, t.reserve || 0) + player) return 'Keep 36 local biomass above the protected reserve for your co-funded passage.';
  if (s.campaign.factions[o.civicId].biomass < JOURNEY.cost - player) return `The actual civic treasury needs ${JOURNEY.cost - player} biomass for its passage share.`;
  return '';
}
function startDeparture(s, o, targetId, api, joint) {
  const reason = departureReason(s, o, targetId, api, joint); if (reason) return bad(reason);
  const t = at(s, o.siteId), bank = s.campaign.factions[o.civicId], playerPaid = joint ? 36 : 0;
  bank.biomass -= JOURNEY.cost - playerPaid; bank.spent += JOURNEY.cost - playerPaid;
  if (playerPaid) { t.biomass -= playerPaid; s.stats.spent += playerPaid; }
  const j = { id: `resident-journey-${++s.campaignResidents.serial}`, organizationId: o.id, actorId: o.civicId, sourceId: t.id, targetId, planned: Math.min(JOURNEY.maximum, available(s, o)), moved: 0, progress: 0, playerPaid, civicPaid: JOURNEY.cost - playerPaid, startedAt: s.elapsed, endedAt: null, status: 'moving', reason: '' };
  s.campaignResidents.journeys.push(j); record(s, o, 'departure-funded', `${j.planned.toLocaleString('en-US')} willing residents have a paid route to ${at(s, targetId).name}: ${playerPaid} from your exact local reserve and ${j.civicPaid} from their own treasury. They still live here until each journey installment arrives.`, j.id);
  api.note?.(s, `${def(o.id).name} funds a real neighboring departure from ${t.name}.`, 'story'); return good('The paid journey is underway. Residents move only through the existing located population ledger.', { journeyId: j.id });
}
function journeysTick(s, dt, api) {
  for (const j of s.campaignResidents.journeys.filter(activeJourney)) {
    const o = org(s, j.organizationId), reason = routeReason(s, o, j.targetId, api);
    if (reason) { j.status = 'blocked'; j.reason = reason; continue; }
    const progress = Math.min(JOURNEY.duration, j.progress + dt), desired = Math.max(0, Math.floor(j.planned * progress / JOURNEY.duration) - j.moved);
    if (desired) {
      const moved = api.transferPopulation(s, j.sourceId, j.targetId, desired, { includeCohorts: true });
      if (!Number.isSafeInteger(moved) || moved < 0 || moved > desired) throw new Error('Resident passage requires an exact located population transfer.');
      j.moved += moved;
      if (moved < desired) { j.status = 'blocked'; j.reason = 'Some planned residents are no longer available or have protected commitments. Those already moved remain at their actual destination.'; continue; }
    }
    j.progress = progress; j.status = 'moving'; j.reason = '';
    if (j.progress >= JOURNEY.duration) { j.status = 'completed'; j.endedAt = s.elapsed; record(s, o, 'departure-arrived', `${j.moved.toLocaleString('en-US')} residents arrived at ${at(s, j.targetId).name} through their paid neighboring journey. Both communities retain their own population and title.`, j.id); }
  }
}
function responsePlan(s, o, i, choice) {
  const v = o.lastObservation, t = at(s, o.siteId), independent = choice === 'full' || o.broken > o.honored || o.id === 'commons';
  if (i.id === 'space' || i.id === 'work' && o.id === 'shifts' && v?.extraction > 35) {
    if (occupation(s, t.id) && independent) return { action: 'dominion-reconcile', payload: { siteId: t.id }, description: 'Fund the ordinary 160-biomass reconciliation here. Its completed transfer restores the prior civic owner; access and local service still need to work.' };
    return { action: 'dominion-terms', payload: { siteId: t.id, service: independent ? 'generous' : 'steady', extraction: independent ? 15 : 35, autonomy: independent ? 'independent' : 'local' }, description: 'Request the actual local government terms. Any civic counteroffer is shown separately for ratification; its real work and compensation must be funded.' };
  }
  const policyId = o.id === 'commons' && i.id === 'work' ? 'harvest' : 'preservation', policyChoice = policyId === 'harvest' ? 'measured' : 'tissue';
  return { action: 'life-politics-policy', payload: { id: policyId, choice: policyChoice, siteId: t.id }, description: policyId === 'harvest' ? 'Authorize the ordinary measured-harvest policy at this site: 0.025 local biomass/s, an 80% harvest ceiling and slow ecological recovery.' : 'Authorize the ordinary tissue-preservation policy here: 0.05 local biomass/s repairs living shelter. Restore missing local power and remove actual threats separately.' };
}
function responseReason(s, o, i, choice, api) {
  if (!['full', 'trial'].includes(choice)) return 'Choose the full mandate or a practical trial.';
  if (!i || ['quiet', 'resolved'].includes(i.status)) return 'Hear a current, locally observed petition first.';
  if (!controlled(s, at(s, o.siteId), api)) return 'The actual host or owner must authorize work here. This constituency’s petition does not grant access to another mind’s reserves.';
  if (responsePlan(s, o, i, choice).action !== 'life-politics-policy' && civic(s, at(s, o.siteId)) !== o.civicId) return 'Territorial authority has changed. This native constituency cannot sign terms for a different civic owner; its original claim and petition remain.';
  if (s.campaign.act < 4 && responsePlan(s, o, i, choice).action === 'life-politics-policy') return 'This continuing material policy opens in Act IV. The current petition remains visible.';
  if (!api.command) return 'The ordinary material command is unavailable.';
  if (s.campaignResidents.agreements.length >= 120) return 'The bounded resident agreement record is full.';
  if (s.campaignResidents.agreements.some(a => a.organizationId === o.id && a.issueId === i.id && liveAgreement(a))) return 'This issue already has an undertaking under review.';
  return '';
}
export function campaignResidentsAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('life-resident-')) return null;
  if (s.ending) return bad('This life has ended. Its residents’ recorded outcomes remain.');
  if (s.campaign.act < 3) return bad('Resident organizations become visible in the wider world.');
  if (!s.campaignResidents) s.campaignResidents = createCampaignResidents();
  const o = org(s, p.organizationId || p.id); if (!o) return bad('Choose a recorded resident constituency.');
  const i = o.issues.find(x => x.id === p.issueId);
  if (action === 'life-resident-hear') {
    if (!i || ['quiet', 'resolved'].includes(i.status)) return bad('There is no current petition of this kind.');
    const boundary=civicPowersBoundaryReason(s,{siteId:o.siteId,actorId:o.civicId,purpose:'visit'});if(boundary)return bad(boundary);
    if (i.status === 'petition') { i.status = 'heard'; record(s, o, 'heard', `${def(o.id).representatives[o.representative]} presents “${def(o.id).issues[i.id][0]}”. Hearing the petition spends nothing and promises no outcome.`); }
    return good('The delegates have been heard. A material undertaking or civic decision remains separate.');
  }
  if (action === 'life-resident-respond') {
    const reason = responseReason(s, o, i, p.choice, api); if (reason) return bad(reason);
    const plan = responsePlan(s, o, i, p.choice), before = s.lifePolitics?.policies?.[plan.payload.id]?.paid || 0, result = api.command(s, plan.action, plan.payload);
    if (!result?.ok) return result || bad('The ordinary operation could not start.');
    if (result.response === 'refuse') return good(result.message || 'The institution refused. The resident petition remains open.');
    const a = { id: `resident-agreement-${++s.campaignResidents.serial}`, organizationId: o.id, issueId: i.id, siteId: o.siteId, choice: p.choice, action: plan.action, policyId: plan.action === 'life-politics-policy' ? plan.payload.id : null, policyChoice: plan.action === 'life-politics-policy' ? plan.payload.choice : null, policyChangedAt: plan.action === 'life-politics-policy' ? s.lifePolitics.policies[plan.payload.id].changedAt : null, referenceId: result.offerId || null, createdAt: s.elapsed, acceptedAt: result.offerId ? null : s.elapsed, endedAt: null, status: result.offerId ? 'offered' : 'watching', proof: 0, failure: 0, paidAtStart: before, paidObserved: 0, reason: 'A promise is not a completed service. Delegates will inspect actual local outcomes.' };
    s.campaignResidents.agreements.push(a); i.agreementId = a.id; i.status = 'waiting';
    record(s, o, 'undertaking', `${def(o.id).name} accepts a ${p.choice === 'trial' ? 'practical trial' : 'full-mandate undertaking'} for “${def(o.id).issues[i.id][0]}”. ${plan.description}`, a.id);
    return good(result.message || 'The ordinary undertaking is recorded. The delegates will judge what actually works.', { agreementId: a.id });
  }
  if (action === 'life-resident-ratify') {
    const a = s.campaignResidents.agreements.find(x => x.id === p.agreementId && x.organizationId === o.id), offer = s.dominion?.offers?.find(x => x.id === a?.referenceId);
    if (!a || a.status !== 'offered' || !offer || offer.siteId !== o.siteId || offer.civicId !== o.civicId) return bad('This exact civic counteroffer is no longer available.');
    const result = api.command?.(s, 'dominion-accept', { id: offer.id }); if (!result?.ok) return result || bad('The ordinary ratification command is unavailable.');
    a.status = 'watching'; a.acceptedAt = s.elapsed; record(s, o, 'ratified', `The exact civic counteroffer is funded at ${at(s, o.siteId).name}: ${offer.terms.service} service, ${offer.terms.extraction}% extraction, ${offer.terms.autonomy} authority.`, a.id); return result;
  }
  if (action === 'life-resident-release') {
    const a = s.campaignResidents.agreements.find(x => x.id === p.agreementId && x.organizationId === o.id);
    if (!a || !liveAgreement(a)) return bad('Choose an unresolved resident undertaking.');
    a.status = 'released'; a.endedAt = s.elapsed; a.reason = 'The host withdrew this undertaking; underlying funded work, policy and ownership remain separate.'; o.broken++; o.approach = 'withdrawal'; const issue = o.issues.find(x => x.id === a.issueId); issue.status = 'heard'; issue.agreementId = null; record(s, o, 'released', a.reason, a.id); return good(a.reason);
  }
  if (action === 'life-resident-support') {
    const daughter = daughterAt(s, o.siteId), source = at(s, p.sourceId);
    if (!daughter || !controlled(s, source, api) || !o.issues.some(i => !['quiet', 'resolved'].includes(i.status))) return bad('A current resident petition, the actual daughter-host and your own named paying body are required.');
    if (s.campaignResidents.sponsorships.length >= 24) return bad('The resident sponsorship record is full.');
    if (s.campaignResidents.sponsorships.some(x => x.organizationId === o.id && ['offered', 'funding', 'building', 'returning'].includes(s.federation?.records?.find(r => r.id === x.proposalId)?.status))) return bad('The previous relief proposal or its actual shipment is still unresolved.');
    const result = api.command?.(s, 'federation-propose', { kind: 'aid', direction: 'out', daughterId: daughter.id, sourceId: source.id, siteId: o.siteId });
    if (!result?.ok) return result || bad('The ordinary consenting aid proposal is unavailable.');
    s.campaignResidents.sponsorships.push({ organizationId: o.id, sourceId: source.id, siteId: o.siteId, daughterId: daughter.id, proposalId: result.proposalId, createdAt: s.elapsed });
    record(s, o, 'support-proposed', `The resident delegation asks ${daughter.name} to accept an ordinary relief shipment from ${source.name}. Her body, civic residents and decisions remain her own.`, result.proposalId);
    return good('The daughter’s exact 80-biomass aid proposal awaits funding. Actual freight must deliver it.', { proposalId: result.proposalId });
  }
  if (action === 'life-resident-fund-support') {
    const x = s.campaignResidents.sponsorships.find(x => x.organizationId === o.id && x.proposalId === p.proposalId), r = s.federation?.records?.find(r => r.id === x?.proposalId);
    if (!x || !r || r.status !== 'offered' || r.sourceId !== x.sourceId || r.siteId !== o.siteId || r.daughterId !== x.daughterId) return bad('Choose this delegation’s exact unresolved daughter relief proposal.');
    const result = api.command?.(s, 'federation-accept', { id: r.id });
    if (!result?.ok) return result || bad('The ordinary paid relief shipment is unavailable.');
    record(s, o, 'support-funded', `The host commits 80 biomass from ${at(s, x.sourceId).name} into the existing located federation freight ledger. The daughter controls the material only when it arrives.`, r.id); return result;
  }
  if (action === 'life-resident-depart') return startDeparture(s, o, p.targetId, api, true);
  if (action === 'life-resident-end-journey') {
    const j = s.campaignResidents.journeys.find(x => x.id === p.journeyId && x.organizationId === o.id);
    if (!j || !activeJourney(j)) return bad('Choose a moving or blocked civic journey.');
    j.status = 'ended'; j.endedAt = s.elapsed; j.reason = 'The remaining route commitment was released. Planning and passage fees stay spent; moved residents stay at their destination.'; record(s, o, 'departure-ended', j.reason, j.id); return good(j.reason);
  }
  if (action === 'life-resident-enforce') {
    if (!occupation(s, o.siteId) || !garrison(s, o) || !controlled(s, at(s, o.siteId), api)) return bad('Forced obedience needs actual occupation and a paid, provisioned local garrison. It cannot create civic consent.');
    if (o.enforcedUntil > s.elapsed) return bad('An existing order is still in force.');
    const result = api.command?.(s, 'life-politics-policy', { id: 'authority', choice: 'inspectors', siteId: o.siteId }); if (!result?.ok) return result || bad('The ordinary inspection policy is unavailable.');
    o.enforcedUntil = s.elapsed + 90; o.coerced++; o.approach = 'withdrawal'; occupation(s, o.siteId).resistance = clamp(occupation(s, o.siteId).resistance + 8, 0, 100);
    record(s, o, 'coerced', 'A supplied garrison orders ninety seconds of resumed shifts while ordinary inspectors are actually funded. Resistance rises by eight; every petition and civic ownership claim remains.'); return good('The order requires the actual garrison and funded inspectors. It records force, not agreement.');
  }
  return bad('Unknown resident instruction.');
}
function agreementSatisfied(s, o, a, v) {
  if (!v.population || v.attacked || a.issueId === 'space' && v.occupied) return false;
  if (a.issueId === 'space') return v.autonomy === 'independent' && !!territorialAccess(s,at(s,o.siteId)) || a.choice === 'trial' && o.broken <= o.honored && o.id !== 'commons' && v.autonomy === 'local' && !!territorialAccess(s,at(s,o.siteId));
  if (a.issueId === 'work' && o.id === 'commons') return !v.destructive && v.ecology >= (a.choice === 'trial' && o.broken <= o.honored ? .5 : .6) && v.service >= .95;
  return v.service >= .95 && v.health >= (a.choice === 'trial' && o.broken <= o.honored ? .8 : .9) && (o.id !== 'shifts' || v.extraction <= 35);
}
function inspectAgreements(s, o, v) {
  for (const a of s.campaignResidents.agreements.filter(a => a.organizationId === o.id && liveAgreement(a))) {
    const issue = o.issues.find(i => i.id === a.issueId), offer = s.dominion?.offers?.find(x => x.id === a.referenceId), policy = a.policyId ? s.lifePolitics?.policies?.[a.policyId] : null;
    if (a.status === 'offered') { if (offer && ['funded', 'completed'].includes(offer.status)) { a.status = 'watching'; a.acceptedAt = s.elapsed; record(s, o, 'ratified', 'The delegates observe their exact civic offer funded through the ordinary government controls.', a.id); } else if (!offer || offer.status !== 'offered') { a.status = 'broken'; a.endedAt = s.elapsed; a.reason = 'The exact unratified civic offer was withdrawn or replaced.'; o.broken++; issue.status = 'heard'; issue.agreementId = null; record(s, o, 'broken', a.reason, a.id); } continue; }
    const suppliedPolicy = !a.policyId || policy?.targetId === o.siteId && policy.choice === a.policyChoice && policy.changedAt === a.policyChangedAt && policy.funded;
    if (policy?.targetId === o.siteId && policy.choice === a.policyChoice && policy.changedAt === a.policyChangedAt) a.paidObserved = Math.max(a.paidObserved, Math.max(0, policy.paid - a.paidAtStart));
    const satisfied = suppliedPolicy && agreementSatisfied(s, o, a, v);
    const observedSeconds = Math.min(INTERVAL, Math.max(0, s.elapsed - a.acceptedAt));
    a.proof = satisfied ? Math.min(90, a.proof + observedSeconds) : 0;
    a.failure = satisfied ? 0 : Math.min(360, a.failure + observedSeconds);
    a.reason = satisfied ? `Residents have observed ${a.proof}/90 seconds of the promised working conditions.` : !suppliedPolicy ? 'The exact local continuing policy is unfunded, paused or redirected. Its earlier costs are still recorded.' : 'The promised conditions are not yet working locally. Construction, power, safety and rights remain real requirements.';
    if (a.proof >= 90) { a.status = 'honored'; a.endedAt = s.elapsed; o.honored++; o.approach = 'reciprocal'; issue.status = 'resolved'; issue.stress = 0; issue.relief = 0; record(s, o, 'honored', `${def(o.id).name} verifies ninety seconds of the promised conditions and softens its next negotiating mandate.`, a.id); }
    else if (a.failure >= 360) { a.status = 'broken'; a.endedAt = s.elapsed; o.broken++; o.approach = 'withdrawal'; issue.status = 'heard'; issue.agreementId = null; record(s, o, 'broken', `Twelve local inspections found the undertaking unresolved. ${def(o.id).name} asks for stronger terms and keeps its departure request.`, a.id); }
  }
}
function enforceable(s, o) { const p = s.lifePolitics?.policies?.authority, t = at(s, o.siteId); return o.enforcedUntil > s.elapsed && !!occupation(s, o.siteId) && garrison(s, o) && controlled(s, t) && p?.choice === 'inspectors' && p.targetId === o.siteId && p.funded && t.biomass >= Math.max(80, t.reserve || 0) + .05 * .25; }
export function campaignResidentsEffects(s, site) {
  const t = at(s, site); if (!t?.population) return { industryMultiplier: 1 };
  const organizations = (s.campaignResidents?.organizations || []).filter(o => o.siteId === t.id && represented(s, o) > 0 && ['stoppage', 'enforced'].includes(o.mode) && !enforceable(s, o));
  return { industryMultiplier: organizations.reduce((n, o) => Math.min(n, def(o.id).strike), 1) };
}
export function campaignResidentsTick(s, f = {}, dt, api = {}) {
  if (!s.campaignResidents || s.ending || s.campaign.act < 3 || !Number.isFinite(dt) || dt <= 0) return;
  const m = s.campaignResidents;
  // Paid transport advances physically; political discovery and world scans
  // occur only at the bounded local review interval.
  journeysTick(s, dt, api);
  m.reviewClock += dt; if (m.reviewClock < INTERVAL) return;
  m.reviewClock %= INTERVAL; organize(s);
  for (const o of m.organizations) {
    const v = observe(s, o, f); o.lastObservation = v;
    if (!v.population) {
      if (o.mode !== 'dispersed') record(s, o, 'dispersed', `No represented residents remain at ${at(s, o.siteId).name}. The record retains actual completed journeys and lost or transferred homes.`);
      for (const a of m.agreements.filter(a => a.organizationId === o.id && liveAgreement(a))) { a.status = 'broken'; a.endedAt = s.elapsed; a.reason = 'The original represented population is no longer present at this named home. This undertaking cannot be verified here; actual departures, loss and existing paid work remain in their own ledgers.'; o.broken++; const i = o.issues.find(i => i.id === a.issueId); i.status = 'heard'; i.agreementId = null; record(s, o, 'broken', a.reason, a.id); }
      o.mode = 'dispersed'; continue;
    }
    for (const i of o.issues) {
      const reason = concern(o, i.id, v); i.reason = reason;
      if (reason) { i.stress = Math.min(600, i.stress + INTERVAL); i.relief = 0; if (['quiet', 'resolved'].includes(i.status) && i.stress >= 60) { i.status = 'petition'; i.openedAt = s.elapsed; i.agreementId = null; record(s, o, 'petition', `${def(o.id).representatives[o.representative]} raises “${def(o.id).issues[i.id][0]}”: ${reason}`); } }
      else { i.stress = Math.max(0, i.stress - INTERVAL); i.relief = Math.min(90, i.relief + INTERVAL); if (['petition', 'heard'].includes(i.status) && i.relief >= 90) { i.status = 'resolved'; record(s, o, 'reconsidered', `After three improved local observations, the delegates close “${def(o.id).issues[i.id][0]}” without inventing a paid promise.`); } }
    }
    inspectAgreements(s, o, v);
    const oldMode = o.mode;
    o.mode = enforceable(s, o) ? 'enforced' : o.issues.some(i => ['petition', 'heard', 'waiting'].includes(i.status) && i.stress >= 120) ? 'stoppage' : actualCouncil(s, o) ? 'council' : 'petition';
    if (oldMode !== o.mode && ['stoppage', 'enforced'].includes(o.mode)) record(s, o, 'behavior', o.mode === 'stoppage' ? `The constituency withholds non-essential shifts. Existing local industry runs at ${Math.round(def(o.id).strike * 100)}%; service organs and other owners’ reserves are unchanged.` : 'The workers return under a supplied order. Their unresolved petitions remain on the table.');
    if (s.elapsed - o.termStartedAt >= 600 && o.broken + o.coerced > o.honored && o.representative === 0) { o.representative = 1; o.termStartedAt = s.elapsed; record(s, o, 'delegate', `After lived outcomes, the constituency replaces its delegate with ${def(o.id).representatives[1]}.`); }
    o.autonomyClock = Math.min(180, o.autonomyClock + INTERVAL);
    if (o.autonomyClock >= 180 && actualCouncil(s, o) && o.autonomousDepartures < 2 && o.issues.some(i => i.id === 'safety' && i.stress >= 120)) {
      const target = at(s, o.siteId).neighbors.map(id => at(s, id)).find(t => !departureReason(s, o, t.id, api, false));
      if (target) { const result = startDeparture(s, o, target.id, api, false); if (result.ok) { o.autonomousDepartures++; o.autonomyClock = 0; } }
    }
    if (o.autonomyClock >= 180 && actualCouncil(s, o) && o.issues.find(i => i.id === 'work').stress >= 60 && m.initiatives.filter(x => x.organizationId === o.id).length < 2) {
      const kind = { assembly: 'civic_utilities', shifts: 'alternative_factory', commons: 'ecology_restoration', custodians: 'protected_refuge' }[o.id];
      const result = institutionResidentProject(s, o.civicId, kind, o.siteId, api);
      if (result.ok) { m.initiatives.push({ organizationId: o.id, projectId: result.projectId, siteId: o.siteId, kind, startedAt: s.elapsed }); o.autonomyClock = 0; record(s, o, 'self-governed', `The resident council directs its own institution to fund ${kind.replaceAll('_', ' ')} from the actual civic treasury. Your local reserve and the asset’s ownership are unchanged.`, result.projectId); }
    }
  }
}
export function campaignResidentsWork(s) { return (s.campaignResidents?.journeys || []).filter(activeJourney).map(j => ({ ...j, duration: JOURNEY.duration, name: `${def(j.organizationId).name}: ${at(s, j.sourceId)?.name} → ${at(s, j.targetId)?.name}` })); }
export function campaignResidentsView(s, api = {}, f = {}) {
  const m = s.campaignResidents || createCampaignResidents();
  return { available: s.campaign.act >= 3, reviewSeconds: INTERVAL, sources: s.sites.filter(t => t.discovered && controlled(s, t, api)).map(t => ({ id: t.id, name: t.name })), organizations: m.organizations.map(o => {
    const d = def(o.id), t = at(s, o.siteId), destinations = t.neighbors.map(id => at(s, id)).filter(x => x?.discovered && x.act !== 5).map(x => ({ id: x.id, name: x.name, reason: departureReason(s, o, x.id, api, true) }));
    return { ...structuredClone(o), name: d.name, representativeName: d.representatives[o.representative], position: d.position, concession: d.concession, population: represented(s, o), siteName: t.name, regime: regime(s, o), modeName: RESIDENT_MODES[o.mode], industryMultiplier: campaignResidentsEffects(s, t).industryMultiplier, council: actualCouncil(s, o), daughter: daughterAt(s, t) ? { id: daughterAt(s, t).id, name: daughterAt(s, t).name } : null, sponsorships: m.sponsorships.filter(x => x.organizationId === o.id).map(x => ({ ...structuredClone(x), sourceName: at(s, x.sourceId)?.name, record: structuredClone(s.federation?.records?.find(r => r.id === x.proposalId) || null) })), cohorts: cohortsHere(s, t, o.civicId).map(c => ({ id: c.id, count: c.count, originName: at(s, c.originId)?.name || 'Unrecorded origin', consent: c.consent })), destinations,
      issues: o.issues.map(i => ({ ...structuredClone(i), hearReason: civicPowersBoundaryReason(s,{siteId:o.siteId,actorId:o.civicId,purpose:'visit'}), title: d.issues[i.id][0], demand: d.issues[i.id][1], options: ['full', 'trial'].map(choice => ({ choice, ...responsePlan(s, o, i, choice), reason: responseReason(s, o, i, choice, api) })) })),
      initiatives: m.initiatives.filter(x => x.organizationId === o.id).map(x => ({ ...structuredClone(x), project: structuredClone(s.institutions?.projects?.find(p => p.id === x.projectId) || null) })), agreements: m.agreements.filter(a => a.organizationId === o.id).map(a => ({ ...structuredClone(a), offer: a.referenceId ? structuredClone(s.dominion?.offers?.find(x => x.id === a.referenceId) || null) : null })), journeys: m.journeys.filter(j => j.organizationId === o.id).map(j => ({ ...structuredClone(j), targetName: at(s, j.targetId).name })),
      enforceReason: !occupation(s, o.siteId) || !garrison(s, o) || !controlled(s, t, api) ? 'Requires actual occupation and a provisioned local garrison.' : o.enforcedUntil > s.elapsed ? 'An existing order is still in force.' : '' };
  }), history: structuredClone(m.history.slice(-24)), unformed: DEFINITIONS.filter(d => !m.organizations.some(o => o.id === d.id)).map(d => ({ id: d.id, name: d.name, reason: 'Visible after an actual inhabited civic home is encountered and locally reviewed.' })) };
}
export function campaignResidentsHistory(s) {
  const m = s.campaignResidents; if (!m) return [];
  const lines = [];
  for (const o of m.organizations) {
    const journeys = m.journeys.filter(j => j.organizationId === o.id), moved = journeys.reduce((n, j) => n + j.moved, 0), completed = m.agreements.filter(a => a.organizationId === o.id && a.status === 'honored').length;
    const initiatives = m.initiatives.filter(x => x.organizationId === o.id).length;
    const relief = m.sponsorships.filter(x => x.organizationId === o.id).map(x => s.federation?.records?.find(r => r.id === x.proposalId)).filter(Boolean), delivered = relief.reduce((n, r) => n + r.contributions.reduce((n, c) => n + c.delivered, 0), 0), committed = relief.reduce((n, r) => n + r.contributions.reduce((n, c) => n + c.amount, 0), 0);
    if (completed || o.coerced || moved || o.broken || initiatives || committed) lines.push(`${def(o.id).name} at ${at(s, o.siteId)?.name || o.siteId} remembers ${completed} kept undertakings, ${o.broken} failed or withdrawn undertakings and ${o.coerced} imposed orders.${moved ? ` ${moved.toLocaleString('en-US')} actual residents reached neighboring communities through paid civic journeys.` : ''} ${committed ? ` Commonwealth relief committed ${committed} biomass through separately owned freight; ${delivered} reached the daughter-host.` : ''}${initiatives ? ` Its council commissioned ${initiatives} actual institution-owned assets from its own treasury.` : ''} ${o.mode === 'council' ? 'Its council retained its own civic decisions.' : 'Its unresolved rights did not become consent at the ending.'}`);
  }
  return lines;
}

/** Save data stores observations and receipts, never an alternate population
 * ledger. Lost places and ended journeys stay legible; no restore replays work. */
export function restoreCampaignResidents(raw, s, legacy = false) {
  if (legacy) return createCampaignResidents();
  const fail = () => { throw new Error('The resident organizations memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const num = (x, lo = 0, hi = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < lo || x > hi) fail(); };
  const int = (x, lo = 0, hi = 1e9) => { num(x, lo, hi); if (!Number.isSafeInteger(x)) fail(); };
  const str = (x, max = 1500) => { if (typeof x !== 'string' || x.length > max) fail(); };
  const choice = (x, xs) => { if (!xs.includes(x)) fail(); };
  const time = (x, nullable = false) => { if (nullable && x === null) return; num(x, 0, s.elapsed); };
  const place = x => { if (typeof x !== 'string' || !at(s, x)) fail(); };
  const array = (x, max) => { if (!Array.isArray(x) || x.length > max) fail(); };
  shape(raw, ['version', 'serial', 'reviewClock', 'organizations', 'agreements', 'journeys', 'initiatives', 'sponsorships', 'history']);
  if (raw.version !== 1) fail(); int(raw.serial); num(raw.reviewClock, 0, INTERVAL - Number.EPSILON); array(raw.organizations, 4); array(raw.agreements, 120); array(raw.journeys, 48); array(raw.history, 160); array(raw.initiatives, 8); array(raw.sponsorships, 24); if (raw.reviewClock >= INTERVAL) fail();
  const organizations = new Map(), ids = new Set();
  const identity = (id, prefix) => { str(id, 100); if (!new RegExp(`^resident-${prefix}-[1-9]\\d*$`).test(id) || Number(id.split('-').at(-1)) > raw.serial || ids.has(id)) fail(); ids.add(id); };
  for (const o of raw.organizations) {
    shape(o, ['id', 'civicId', 'siteId', 'formedAt', 'representative', 'termStartedAt', 'mode', 'approach', 'honored', 'broken', 'coerced', 'enforcedUntil', 'autonomyClock', 'autonomousDepartures', 'lastObservation', 'issues']);
    const d = def(o.id); if (!d || organizations.has(o.id) || o.civicId !== d.civicId || !d.sites.includes(o.siteId)) fail(); organizations.set(o.id, o); place(o.siteId); time(o.formedAt); time(o.termStartedAt); if (o.termStartedAt < o.formedAt) fail(); int(o.representative, 0, 1); choice(o.mode, Object.keys(RESIDENT_MODES)); choice(o.approach, ['cautious', 'reciprocal', 'withdrawal']);
    for (const key of ['honored', 'broken', 'coerced']) int(o[key], 0, 1000000);
    num(o.enforcedUntil, 0, s.elapsed + 90); num(o.autonomyClock, 0, 180); int(o.autonomousDepartures, 0, 2);
    if (o.coerced === 0 && o.enforcedUntil !== 0 || o.representative === 1 && o.termStartedAt < o.formedAt + 600) fail();
    if (o.lastObservation !== null) {
      const v = o.lastObservation; shape(v, ['at', 'population', 'service', 'health', 'ecology', 'extraction', 'autonomy', 'occupied', 'attacked', 'destructive', 'regime']); time(v.at); if (v.at < o.formedAt) fail(); int(v.population, 0, 1e10); for (const key of ['service', 'health', 'ecology']) num(v[key], 0, 1); choice(v.extraction, [0, 15, 35, 65]); choice(v.autonomy, ['command', 'local', 'independent']); for (const key of ['occupied', 'attacked', 'destructive']) if (typeof v[key] !== 'boolean') fail(); choice(v.regime, ['host', 'dominion', 'partnership', 'commonwealth']);
    }
    array(o.issues, 3); if (o.issues.length !== 3 || new Set(o.issues.map(i => i.id)).size !== 3) fail();
    for (const i of o.issues) { shape(i, ['id', 'status', 'openedAt', 'stress', 'relief', 'reason', 'agreementId']); choice(i.id, ISSUES); choice(i.status, ['quiet', 'petition', 'heard', 'waiting', 'resolved']); time(i.openedAt, true); if (i.openedAt !== null && i.openedAt < o.formedAt) fail(); num(i.stress, 0, 600); num(i.relief, 0, 90); str(i.reason); if (i.agreementId !== null) str(i.agreementId, 100); if (i.status === 'quiet' && (i.openedAt !== null || i.agreementId !== null) || i.status !== 'quiet' && i.openedAt === null || i.status === 'waiting' && i.agreementId === null) fail(); }
  }
  const agreements = new Map();
  for (const a of raw.agreements) {
    shape(a, ['id', 'organizationId', 'issueId', 'siteId', 'choice', 'action', 'policyId', 'policyChoice', 'policyChangedAt', 'referenceId', 'createdAt', 'acceptedAt', 'endedAt', 'status', 'proof', 'failure', 'paidAtStart', 'paidObserved', 'reason']);
    identity(a.id, 'agreement'); agreements.set(a.id, a); const o = organizations.get(a.organizationId); if (!o || a.siteId !== o.siteId) fail(); choice(a.issueId, ISSUES); choice(a.choice, ['full', 'trial']); choice(a.action, ['life-politics-policy', 'dominion-terms', 'dominion-reconcile']); time(a.createdAt); time(a.acceptedAt, true); time(a.endedAt, true); if (a.createdAt < o.formedAt || a.acceptedAt !== null && a.acceptedAt < a.createdAt || a.endedAt !== null && a.endedAt < a.createdAt) fail(); choice(a.status, ['offered', 'watching', 'honored', 'broken', 'released']); num(a.proof, 0, 90); num(a.failure, 0, 360); num(a.paidAtStart); num(a.paidObserved); str(a.reason);
    if (a.action === 'life-politics-policy') { if (!(['preservation', 'harvest'].includes(a.policyId)) || a.policyChoice !== (a.policyId === 'harvest' ? 'measured' : 'tissue') || a.referenceId !== null || a.acceptedAt === null) fail(); time(a.policyChangedAt); if (a.policyChangedAt !== a.createdAt) fail(); if (a.policyId === 'harvest' && (o.id !== 'commons' || a.issueId !== 'work')) fail(); }
    else if (a.policyId !== null || a.policyChoice !== null || a.policyChangedAt !== null || a.paidAtStart || a.paidObserved || a.action === 'dominion-reconcile' && a.referenceId !== null) fail();
    if (a.referenceId !== null) { str(a.referenceId, 100); if (!/^civic-offer-[1-9]\d*$/.test(a.referenceId) || Number(a.referenceId.split('-').at(-1)) > s.dominion.serial || a.action !== 'dominion-terms') fail(); const offer = s.dominion?.offers?.find(x => x.id === a.referenceId); if (offer && (offer.siteId !== a.siteId || offer.civicId !== o.civicId || offer.createdAt !== a.createdAt)) fail(); }
    if (a.status === 'offered' && (a.referenceId === null || a.acceptedAt !== null || a.proof || a.failure) || a.status === 'watching' && a.acceptedAt === null || liveAgreement(a) !== (a.endedAt === null) || a.status === 'honored' && (a.proof !== 90 || a.acceptedAt === null || a.endedAt - a.acceptedAt < 90)) fail();
    if (a.proof > 0 && a.acceptedAt !== null && a.proof > s.elapsed - a.acceptedAt + 1e-6) fail();
  }
  for (const o of raw.organizations) {
    const own = raw.agreements.filter(a => a.organizationId === o.id);
    if (o.honored !== own.filter(a => a.status === 'honored').length || o.broken !== own.filter(a => ['broken', 'released'].includes(a.status)).length) fail();
    for (const i of o.issues) if (i.agreementId !== null) { const a = agreements.get(i.agreementId); if (!a || a.organizationId !== o.id || a.issueId !== i.id || i.status === 'waiting' && !liveAgreement(a)) fail(); }
    for (const id of ISSUES) if (own.filter(a => a.issueId === id && liveAgreement(a)).length > 1) fail();
  }
  const journeys = new Map();
  for (const j of raw.journeys) {
    shape(j, ['id', 'organizationId', 'actorId', 'sourceId', 'targetId', 'planned', 'moved', 'progress', 'playerPaid', 'civicPaid', 'startedAt', 'endedAt', 'status', 'reason']); identity(j.id, 'journey'); journeys.set(j.id, j); const o = organizations.get(j.organizationId); if (!o || j.sourceId !== o.siteId || j.actorId !== o.civicId) fail(); place(j.sourceId); place(j.targetId); const source = at(s, j.sourceId), target = at(s, j.targetId); if (source.act === 5 || target.act === 5 || source.id === target.id || !source.neighbors.includes(target.id) || !target.neighbors.includes(source.id)) fail(); int(j.planned, 1, JOURNEY.maximum); int(j.moved, 0, j.planned); num(j.progress, 0, JOURNEY.duration); choice(j.playerPaid, [0, 36]); if (j.civicPaid !== JOURNEY.cost - j.playerPaid) fail(); time(j.startedAt); time(j.endedAt, true); if (j.startedAt < o.formedAt || j.endedAt !== null && j.endedAt < j.startedAt || j.progress > s.elapsed - j.startedAt + 1e-6) fail(); choice(j.status, ['moving', 'blocked', 'completed', 'ended']); str(j.reason);
    if (activeJourney(j) !== (j.endedAt === null) || j.status === 'completed' && (j.moved !== j.planned || j.progress !== JOURNEY.duration) || j.status === 'moving' && j.progress >= JOURNEY.duration) fail();
    // A partially blocked installment can have moved more than the last fully
    // completed time slice; never more than its actual elapsed paid passage.
    if (j.moved > Math.floor(j.planned * Math.min(JOURNEY.duration, s.elapsed - j.startedAt) / JOURNEY.duration) + 1) fail();
  }
  for (const o of raw.organizations) { const own = raw.journeys.filter(j => j.organizationId === o.id); if (own.filter(activeJourney).length > 1 || own.filter(j => j.playerPaid === 0).length !== o.autonomousDepartures) fail(); }
  const initiatives = new Set();
  for (const x of raw.initiatives) { shape(x, ['organizationId', 'projectId', 'siteId', 'kind', 'startedAt']); const o = organizations.get(x.organizationId); if (!o || x.siteId !== o.siteId || x.kind !== ({ assembly: 'civic_utilities', shifts: 'alternative_factory', commons: 'ecology_restoration', custodians: 'protected_refuge' })[o.id] || typeof x.projectId !== 'string' || !/^institution-[1-9]\d*$/.test(x.projectId) || initiatives.has(x.projectId) || Number(x.projectId.split('-').at(-1)) > (s.institutions?.serial || 0)) fail(); initiatives.add(x.projectId); time(x.startedAt); if (x.startedAt < o.formedAt) fail(); const p = s.institutions?.projects?.find(p => p.id === x.projectId); if (p && (p.siteId !== x.siteId || p.actorId !== o.civicId || p.kind !== x.kind || p.joint || p.startedAt !== x.startedAt)) fail(); }
  for (const o of raw.organizations) if (raw.initiatives.filter(x => x.organizationId === o.id).length > 2) fail();
  const sponsorships = new Set();
  for (const x of raw.sponsorships) { shape(x, ['organizationId', 'sourceId', 'siteId', 'daughterId', 'proposalId', 'createdAt']); const o = organizations.get(x.organizationId); if (!o || x.siteId !== o.siteId || sponsorships.has(x.proposalId)) fail(); sponsorships.add(x.proposalId); place(x.sourceId); time(x.createdAt); if (x.createdAt < o.formedAt) fail(); const r = s.federation?.records?.find(r => r.id === x.proposalId); if (!r || r.kind !== 'aid' || r.direction !== 'out' || r.daughterId !== x.daughterId || r.sourceId !== x.sourceId || r.siteId !== x.siteId || r.createdAt !== x.createdAt) fail(); }
  let last = 0;
  for (const h of raw.history) { shape(h, ['time', 'organizationId', 'siteId', 'kind', 'text', 'referenceId']); time(h.time); if (h.time < last) fail(); last = h.time; const o = organizations.get(h.organizationId); if (!o || h.siteId !== o.siteId || h.time < o.formedAt) fail(); choice(h.kind, ['organized', 'departure-funded', 'departure-arrived', 'heard', 'undertaking', 'ratified', 'released', 'departure-ended', 'coerced', 'broken', 'honored', 'dispersed', 'petition', 'reconsidered', 'behavior', 'delegate', 'self-governed', 'support-proposed', 'support-funded']); str(h.text); if (h.referenceId !== null && !agreements.has(h.referenceId) && !journeys.has(h.referenceId) && !initiatives.has(h.referenceId) && !sponsorships.has(h.referenceId)) fail(); }
  if (raw.history.length < 160) {
    for (const o of raw.organizations) if (!raw.history.some(h => h.organizationId === o.id && h.kind === 'organized' && h.time === o.formedAt) || raw.history.filter(h => h.organizationId === o.id && h.kind === 'coerced').length !== o.coerced) fail();
    for (const x of raw.initiatives) if (!raw.history.some(h => h.referenceId === x.projectId && h.kind === 'self-governed' && h.time === x.startedAt)) fail();
    for (const x of raw.sponsorships) if (!raw.history.some(h => h.referenceId === x.proposalId && h.kind === 'support-proposed' && h.time === x.createdAt)) fail();
    for (const a of raw.agreements) if (!raw.history.some(h => h.referenceId === a.id && h.kind === 'undertaking' && h.time === a.createdAt)) fail();
    for (const j of raw.journeys) if (!raw.history.some(h => h.referenceId === j.id && h.kind === 'departure-funded' && h.time === j.startedAt)) fail();
  }
  if (raw.organizations.length && s.campaign.act < 3) fail();
  return structuredClone(raw);
}
