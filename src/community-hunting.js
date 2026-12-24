import {COMMUNITY_HUNT_RAW_KG_PER_PERSON} from './community-hunt-ledger.js';
import {localHabitatRawFoodPreview} from './local-habitat.js';
import {predatoryGrowthEffects} from './predatory-growth.js';
import { compactResolvedCommunityHunts, validateResolvedHuntCore, resolvedHuntTotal } from './community-hunt-archive.js';
import { distributedBodyOperatingCount } from './distributed-body.js';

/** The repeatable local encounter owner. Population, custody and digestion stay
 * in the injected ledger. Human budgets stay in their real existing owners.
 * A case records what happened at one body; it never follows a relocated heart. */
const EPS = 1e-8;
const rows = x => Array.isArray(x) ? x : [];
const now = s => s.elapsed || 0;
const at = (s, id) => rows(s.sites).find(t => t.id === id);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const liveBody = t => !!t?.owned && !t.ruined && t.health > 0 && !['sibling', 'mother'].includes(t.owner);
const community = (s, id) => rows(s.communityHunting?.communities).find(c => c.id === id);
const record = (s, id) => rows(s.communityHunting?.cases).find(c => c.id === id);
const note = (api, s, text, type = 'story') => api.note?.(s, text, type);
const no = message => ({ ok: false, message, reason: message });
const yes = message => ({ ok: true, message });
const countOrgan = (s, c, id) => distributedBodyOperatingCount(s, c.bodySiteId, id);
const human = (s, t) => !!t && !t.owned && !t.ruined && t.population > 0 && typeof t.owner === 'string' && !['sibling', 'mother', 'player'].includes(t.owner) && (t.act || 1) <= (s.campaign?.act || 1) && t.act !== 5;
const unfinished = c => ['opportunity', 'contact'].includes(c.status);
const pendingReport = c => ['captured', 'processed', 'incorporated', 'released', 'witness'].includes(c.outcome);
const routes = [
  { id: 'instrument', name: 'The sheltered instrument route', lead: 80, checkIn: 45 },
  { id: 'water', name: 'The exposed water-sampling route', lead: 65, checkIn: 30 },
  { id: 'service', name: 'The longer supply-service route', lead: 95, checkIn: 60 },
];
const preparations = {
  observe: { label: 'Study this route', costKg: 0, duration: 20, description: 'Listening tissue learns this group’s route. Observation harms nobody.' },
  ambush: { label: 'Prepare a concealed restraint', costKg: 6, duration: 25, description: 'Prepare a one-use restraint for this route and this group. Requires prior observation.' },
  web: { label: 'Weave the observed route', costKg: 8, duration: 24, description: 'Commit barbed web tissue to this group. Requires buried web anatomy coiled for a hunt and prior observation. Lost if the prey escapes.' },
  lure: { label: 'Seed warm bait tissue', costKg: 14, duration: 18, description: 'Spend real bait tissue to draw this observed group into restraint. Requires a bait crown coiled for a hunt. Bait is spent even if nobody is captured.' },
  jaws: { label: 'Open the ground mouth', costKg: 16, duration: 18, description: 'Prepare a conspicuous crushing strike. Requires toothed ground coiled for a hunt. More residue than a concealed restraint.' },
  // Only available from inside the encounter itself: loud, costly and never offered as preparation.
  lunge: { label: 'Reach for them unprepared', costKg: 4, duration: 0, description: 'Seize one unguarded person without preparation. It tears tissue and leaves more residue than any prepared method.' },
  direct: { label: 'Brace a direct strike', costKg: 10, duration: 30, description: 'Prepare enough tendrils to stop the entire group. A direct strike leaves more residue.' },
  survey: { label: 'Probe the prepared traps', costKg: 4, duration: 20, description: 'Spend tissue and time finding a safe approach past the community’s funded traps.' },
  purge: { label: 'Bury this body’s residue', costKg: 3, duration: 0, description: 'Seal physical residue at this body. Missing people, witnesses and records remain.' },
  decoy: { label: 'Divert this search', costKg: 5, duration: 0, description: 'Buy 60 seconds once per funded search. It does not return people or refund supplies.' },
  process: { label: 'Process the held group', costKg: 0, duration: 0, description: 'The held people die and their material enters this body’s actual digestion. No instant food is credited.' },
  release: { label: 'Release the held group alive', costKg: 0, duration: 0, description: 'Return the same living people to their community. They carry knowledge of this body, not another heart.' },
};
const protectionTerms = [
  { id: 'checkIns', label: 'Short check-in intervals', threshold: 1, cost: 8 },
  { id: 'buddy', label: 'Buddy system', threshold: 1, cost: 12 },
  { id: 'escort', label: 'Armed escorts', threshold: 3, cost: 24 },
  { id: 'trap', label: 'Prepared route traps', threshold: 5, cost: 32 },
];
export const COMMUNITY_HUNT_TERMS = Object.freeze({ version: 2, searchCost: 40, searchSeconds: 180, localGroupLimit: 3, localRouteHops: 2, coldReopenEvidence: 3, activeLimit: 4, unavailableSeconds: 60, visibleHistory: 64, avoidedHistory: 32, retainedLimit: 20000 });

function pathTo(s, fromId, toId, hidden = false) {
  const queue = [[fromId]], seen = new Set([fromId]);
  while (queue.length) {
    const path = queue.shift(), tail = path.at(-1), t = at(s, tail);
    if (tail === toId) return path;
    if (path.length > COMMUNITY_HUNT_TERMS.localRouteHops || !t) continue;
    for (const id of rows(t.neighbors || t.connections)) {
      const next = at(s, id);
      if (!next || next.ruined || next.act === 5 || (next.act || 1) > (s.campaign?.act || 1) || !hidden && !next.discovered || seen.has(id)) continue;
      seen.add(id); queue.push([...path, id]);
    }
  }
  return null;
}
function nearestOrigin(s, bodyId) {
  return rows(s.sites).filter(t => human(s, t)).map(t => ({ t, path: pathTo(s, bodyId, t.id, true) })).filter(r => r.path).sort((a, b) => a.path.length - b.path.length || a.t.id.localeCompare(b.t.id))[0]?.t.id || null;
}
function reachable(s, bodyId, sourceId, api = {}) {
  const m = s.communityHunting, source = at(s, sourceId);
  const originException = bodyId === m?.originBodySiteId && sourceId === m?.originCommunityId;
  if (!liveBody(at(s, bodyId)) || !human(s, source) || !at(s, bodyId)?.discovered || !source.discovered && !originException) return false;
  const path = pathTo(s, bodyId, sourceId, originException);
  if (!path || api.authorityReason?.(s, at(s, bodyId)) || api.routeReason?.(s, bodyId, sourceId, path)) return false;
  return !api.reachable || api.reachable(s, bodyId, sourceId) === true;
}
function newCommunity(s, id) {
  return { id, siteId: id, ownerId: at(s, id).owner, threat: 0, knowledge: 'none', knownBodySiteIds: [], protections: { checkIns: false, buddy: false, escort: false, trap: false }, suppliesSpent: 0, funding: [], nextAt: now(s), opportunities: 0 };
}
function ensureCommunity(s, id) {
  let c = community(s, id);
  if (!c) { c = newCommunity(s, id); s.communityHunting.communities.push(c); }
  return c;
}
function bankFor(s, c) {
  const actor = s.actors?.[c.ownerId];
  if (Number.isFinite(actor?.supplies)) return { owner: actor, key: 'supplies', value: Math.max(0, actor.supplies), actorId: c.ownerId };
  const faction = s.campaign?.factions?.[c.ownerId];
  return Number.isFinite(faction?.biomass) ? { owner: faction, key: 'biomass', value: Math.max(0, faction.biomass), actorId: c.ownerId } : null;
}
function payHuman(s, c, kind, cost, caseId = null) {
  const b = bankFor(s, c);
  if (!human(s, at(s, c.siteId)) || !b || b.value + EPS < cost) return null;
  b.owner[b.key] = Math.max(0, b.owner[b.key] - cost);
  if (b.key === 'biomass') b.owner.spent = (b.owner.spent || 0) + cost;
  const receipt = { at: now(s), kind, cost, actorId: c.ownerId, budget: b.key, caseId };
  c.suppliesSpent += cost; c.funding.push(receipt);
  return receipt;
}
function sourceName(s, id) { return at(s, id)?.discovered ? at(s, id).name || 'Local community' : 'Nearby station'; }
function bodyName(s, id) { return at(s, id)?.discovered ? at(s, id).name || 'Your local body' : 'The former body'; }
function emptyCase(s, id, sourceId, bodyId, count, index = 0) {
  const route = routes[index % routes.length], c = community(s, sourceId);
  return { id, external: false, communityId: sourceId, bodySiteId: bodyId, count, sourceOwnerId: at(s, sourceId)?.owner || null, routePath: pathTo(s, bodyId, sourceId, sourceId === s.communityHunting?.originCommunityId) || [], routeId: route.id, createdAt: now(s), status: 'opportunity', outcome: null, choiceAt: null,
    remaining: route.lead, checkInSeconds: c?.protections.checkIns ? Math.max(15, route.checkIn / 2) : route.checkIn, reportRemaining: 0, searchRemaining: 0, suppliesCommitted: 0,
    searches: [], evidence: { feeding: 0, residue: 0, witness: 0 }, missing: 0, reported: false, observed: false, surveyed: false, preparation: null, method: null,
    spentKg: 0, actions: [], decoy: false, reopenCount: 0, freshEvidence: 0, coldAt: null, locationKnown: false, unavailableSeconds: 0, blockedReason: '', capitalKg: 0, capitalState: 'none', capitalEndedAt: null, protections: { ...(c?.protections || { checkIns: false, buddy: false, escort: false, trap: false }) } };
}
function importLegacy(s) {
  const m = s.communityHunting, old = s.firstContact;
  if (m.legacyImported || !old || !['evaded', 'located', 'done'].includes(old.phase)) return;
  m.legacyImported = true;
  if (!m.originCommunityId || !['attack', 'capture', 'display'].includes(old.choice)) return;
  const q = ensureCommunity(s, m.originCommunityId), c = emptyCase(s, 'community-hunt-legacy-first', q.id, old.siteId, 1);
  c.external = true; c.createdAt = old.startedAt; c.choiceAt = old.resolvedAt ?? now(s); c.remaining = 0; c.reported = true;
  c.outcome = old.choice === 'attack' ? 'processed' : old.choice === 'capture' ? 'captured' : 'witness';
  if (old.choice === 'capture' && s.visitorCustody?.state === 'released') c.outcome = 'released';
  if (old.choice === 'capture' && s.visitorCustody?.state === 'consumed') c.outcome = 'processed';
  if (old.choice === 'capture' && s.visitorCustody?.state === 'incorporated') c.outcome = 'incorporated';
  c.missing = ['processed', 'incorporated', 'captured'].includes(c.outcome) ? 1 : 0;
  c.evidence = { feeding: old.hunt?.evidence.feeding || 0, residue: old.hunt?.evidence.residue || 0, witness: old.hunt?.evidence.witness || (c.outcome === 'witness' ? 1 : 0) };
  c.status = old.phase === 'located' || c.evidence.witness ? 'located' : 'cold'; c.locationKnown = c.status === 'located'; c.coldAt = c.status === 'cold' ? now(s) : null;
  // Old searches belonged to the old system. Preserve their reported cost but
  // never debit it again, synthesize a modern receipt, or repair old population.
  c.suppliesCommitted = old.suppliesCommitted || 0;
  q.threat += c.missing || 1; q.knowledge = c.locationKnown ? 'located' : 'unusual';
  if (c.locationKnown) q.knownBodySiteIds.push(c.bodySiteId);
  q.nextAt = now(s) + 45; m.cases.push(c);
}
export function createCommunityHunting(s = {}) {
  const body = at(s, s.microbialOrigin?.siteId || s.localHabitat?.siteId || s.firstContact?.siteId) || rows(s.sites).find(liveBody);
  const m = { version: 2, startedAt: now(s), serial: 0, originBodySiteId: body?.id || null, originCommunityId: body ? nearestOrigin(s, body.id) : null, legacyImported: false, communities: [], cases: [], spentKg: 0, armedTargetId: null, armedCaseId: null, armedResponses: [], archive: { avoidedCases: 0, spentKg: 0, capitalLostKg: 0, communities: {} }, localEvidence: [] };
  // Creation is side-effect free. Import waits until this owner is installed.
  return m;
}
function bodyContext(api, siteId) {
  if (api.bodyContexts && typeof api.bodyContexts === 'object') return api.bodyContexts[siteId] || null;
  return api.bodySiteId === siteId ? api : null;
}
function currentRouteReason(s, c, api = {}) {
  const body = at(s, c.bodySiteId), source = at(s, c.communityId);
  if (!liveBody(body)) return 'The prepared body no longer survives under your control.';
  const authority = api.authorityReason?.(s, body); if (authority) return authority;
  if (!human(s, source)) return 'The source is no longer a viable independent human community.';
  if (c.sourceOwnerId !== source.owner) return 'The community’s authority changed; this old routine is no longer authorized by its source.';
  if (!reachable(s, c.bodySiteId, c.communityId, api) || !c.routePath.length || c.routePath.some(id => !at(s, id) || at(s, id).ruined) || c.routePath.some((id, index) => index && !rows(at(s, c.routePath[index - 1])?.neighbors || at(s, c.routePath[index - 1])?.connections).includes(id)) || api.routeReason?.(s, c.bodySiteId, c.communityId, c.routePath)) return 'The known local route is no longer reachable.';
  if (api.available && api.available(s, c.communityId) < c.count) return 'This group’s people are no longer unreserved at their source.';
  return '';
}
function closeCapital(s, c, result) {
  if (!['preparing', 'ready'].includes(c.capitalState)) return;
  c.capitalState = result; c.capitalEndedAt = now(s);
  if (result === 'lost') s.stats.lost = (s.stats.lost || 0) + c.capitalKg;
}
function cancelOpportunity(s, c, reason, api) {
  if (!unfinished(c)) return;
  closeCapital(s, c, 'lost'); c.status = 'closed'; c.outcome = 'avoided'; c.choiceAt = now(s); c.remaining = 0; c.preparation = null; c.blockedReason = reason;
  community(s, c.communityId).nextAt = now(s) + 45;
  note(api, s, `${reason} Nobody was taken. Any committed one-use tissue is lost, not refunded; other communities and existing missing-person records remain.`, 'warning');
}
/** Uneventful returns have no person ledger references. Resolved person cases
 * compact separately through a coordinated three-owner transaction. */
function compactAvoided(s) {
  const m = s.communityHunting, candidates = m.cases.filter(c => !c.external && c.status === 'closed' && c.outcome === 'avoided');
  if (candidates.length <= COMMUNITY_HUNT_TERMS.avoidedHistory) return;
  const removed = candidates.slice(0, candidates.length - COMMUNITY_HUNT_TERMS.avoidedHistory), ids = new Set(removed.map(c => c.id));
  for (const c of removed) {
    m.archive.avoidedCases++; m.archive.spentKg += c.spentKg; m.archive.capitalLostKg += c.capitalState === 'lost' ? c.capitalKg : 0;
    const q = m.archive.communities[c.communityId] ??= { avoidedCases: 0, spentKg: 0, capitalLostKg: 0 };
    q.avoidedCases++; q.spentKg += c.spentKg; q.capitalLostKg += c.capitalState === 'lost' ? c.capitalKg : 0;
  }
  m.cases = m.cases.filter(c => !ids.has(c.id));
}
export function communityHuntingPreparedCapital(s, siteId = null) {
  const result = { constructionKg: 0, tissueKg: 0, totalKg: 0, consumedKg: resolvedHuntTotal(s, 'consumedCapitalKg', null, siteId), lostKg: (siteId ? 0 : s.communityHunting?.archive?.capitalLostKg || 0) + resolvedHuntTotal(s, 'lostCapitalKg', null, siteId) };
  for (const c of rows(s.communityHunting?.cases)) {
    if (c.external || siteId && c.bodySiteId !== siteId) continue;
    if (c.capitalState === 'consumed') result.consumedKg += c.capitalKg;
    else if (c.capitalState === 'lost' || ['ready', 'preparing'].includes(c.capitalState) && !liveBody(at(s, c.bodySiteId))) result.lostKg += c.capitalKg;
    else if (unfinished(c) && liveBody(at(s, c.bodySiteId))) { if (c.capitalState === 'preparing') result.constructionKg += c.capitalKg; else if (c.capitalState === 'ready') result.tissueKg += c.capitalKg; }
  }
  result.totalKg = result.constructionKg + result.tissueKg; return result;
}
/** Called only after the native disposal transaction commits. It owns evidence,
 * never material debit, recovery, source population or an invented witness. */
export function communityHuntingLocalEvidence(s, { kind, nodeId, kg = 0, bodySiteId = s.localHabitat?.siteId } = {}, api = {}) {
  const m = s.communityHunting, local = s.localHabitat;
  if (!m || !['flush', 'sever', 'reclaim'].includes(kind) || !Number.isFinite(kg) || kg < 0 || !liveBody(at(s, bodySiteId)) || local?.siteId !== bodySiteId || !rows(local.nodes).some(n => n.id === nodeId)) return false;
  const amount = Math.min(8, (kind === 'flush' ? 1 : 2) + kg * (kind === 'flush' ? .25 : .15));
  let e = m.localEvidence.find(e => e.bodySiteId === bodySiteId && e.nodeId === nodeId);
  if (!e) { e = { bodySiteId, nodeId, residue: 0, at: now(s) }; m.localEvidence.push(e); }
  e.residue = clamp(e.residue + amount, 0, 20); e.at = now(s);
  for (const c of m.cases) if (c.bodySiteId === bodySiteId && c.status !== 'closed') { c.evidence.residue = clamp(c.evidence.residue + amount, 0, 20); if (c.status === 'cold') c.freshEvidence = clamp(c.freshEvidence + amount, 0, 20); }
  note(api, s, `${kind === 'flush' ? 'Flushed waste' : 'Detached tissue'} leaves physical residue at this body’s outlet. It can reopen a cold case, but does not reveal another heart.`, 'warning');
  return true;
}

function costFor(c, id) {
  const d = preparations[id]; if (!d) return null;
  const extra = ['ambush', 'direct', 'web', 'lure', 'jaws'].includes(id) ? (c.count - 1) * (id === 'ambush' ? 5 : 7) + (c.protections.escort ? 6 : 0) : 0;
  return { ...d, costKg: d.costKg + extra, duration: d.duration + (['ambush', 'direct', 'web', 'lure', 'jaws'].includes(id) ? (c.count - 1) * 8 + (c.protections.escort ? 10 : 0) : 0) };
}
function anatomyReason(s, c, id, api = {}) {
  if (id === 'observe' || id === 'survey') return countOrgan(s, c, 'senses') < 1 ? 'Grow operating listening tissue at this body first.' : '';
  if (['lunge', 'ambush', 'direct', 'web', 'lure', 'jaws'].includes(id)) {
    const anatomy=predatoryGrowthEffects(s,c.bodySiteId);
    if(['web','lure','jaws'].includes(id)&&(anatomy.form!==id||!anatomy.huntBonus))return 'Install the matching predatory form and coil its tissue for this hunt.';
    const need = (id === 'direct' ? 2 : 1) + c.count - 1 + (c.protections.escort ? 1 : 0);
    const support=clamp(api.huntingSupportFactor?.(s,c.bodySiteId)??bodyContext(api,c.bodySiteId)?.powerFactor??1,0,1),health=clamp(at(s,c.bodySiteId)?.health??0,0,1);
    if(!(support>0))return 'Restore this body’s actual energy support before restraining living prey.';
    return (countOrgan(s, c, 'feeder') + anatomy.huntBonus)*support*health + EPS < need ? `This group needs ${need} operating feeding tendrils at this body.` : '';
  }
  return '';
}
/** One lone, unguarded person can be taken without preparation. Everybody else needs a plan. */
function lungeReason(s, c, api = {}) {
  if (c.count > 1) return 'There are too many to hold without preparing the ground first.';
  if (c.protections.escort || c.protections.trap) return 'They came ready for you. You would need to prepare.';
  if (c.capitalState !== 'none') return 'The ground is not ready yet.';
  if (countOrgan(s, c, 'feeder') < 1) return 'You have nothing long enough to hold them.';
  const why = anatomyReason(s, c, 'lunge', api); if (why) return why;
  return (at(s, c.bodySiteId).biomass || 0) + EPS < preparations.lunge.costKg ? `You are too weak to reach. It takes ${preparations.lunge.costKg} kg of stored food.` : '';
}
function attackReason(s, c, api = {}) {
  if (!c || c.status !== 'contact') return 'Wait for this group to reach the prepared route.';
  if (!liveBody(at(s, c.bodySiteId))) return 'The body that prepared this route no longer survives.';
  if (!c.method) return lungeReason(s, c, api);
  if (c.protections.trap && !c.surveyed) return 'Probe the funded route traps before trying to stop this group.';
  return anatomyReason(s, c, c.method, api);
}
export function communityHuntingActionReason(s, id, caseId, api = {}) { return actionReason(s, id, record(s, caseId), api); }
function actionReason(s, id, c, api = {}) {
  const d = c && costFor(c, id), t = c && at(s, c.bodySiteId);
  if (!c || !d || id === 'lunge') return 'Choose a current local case and an available action.';
  if (c.external) return 'This historical case keeps its original encounter and custody controls.';
  if (id === 'release') return c.outcome === 'captured' ? (api.releaseReason?.(s, c.id) || '') : 'Only this case’s still-living held people can be released.';
  if (!liveBody(t)) return 'The body at this case’s route no longer survives. The people and case records remain.';
  if (api.authorityReason?.(s, t)) return api.authorityReason(s, t);
  if (id === 'process') return c.outcome === 'captured' ? (api.processReason?.(s, c.id) || '') : 'Only this case’s still-living held people can be processed.';
  if (['observe', 'ambush', 'direct', 'web', 'lure', 'jaws', 'survey'].includes(id)) {
    const routeWhy = currentRouteReason(s, c, api); if (routeWhy) return routeWhy;
    if (c.status !== 'opportunity') return 'Preparation must finish before this group reaches the body.';
    if (c.preparation) return 'Finish the preparation already committed to this route.';
    if (id === 'observe' && c.observed) return 'This route is already understood.';
    if (id === 'survey' && (!c.protections.trap || c.surveyed)) return 'There is no unexamined funded trap on this route.';
    if (['ambush', 'direct', 'web', 'lure', 'jaws'].includes(id) && c.method) return 'A one-use strike is already prepared for this group.';
    if (['ambush','web','lure'].includes(id) && !c.observed) return 'Study this group’s route before preparing its concealed restraint.';
    const reason = anatomyReason(s, c, id, api); if (reason) return reason;
  }
  if (id === 'purge' && c.evidence.feeding <= 0 && c.evidence.residue <= 0) return 'There is no physical trail at this case’s body to bury.';
  if (id === 'decoy' && (c.status !== 'search' || c.locationKnown || c.evidence.witness > 0)) return 'Only an active search without a witnessed body location can be diverted.';
  if (id === 'decoy' && c.decoy) return 'This funded search has already followed a false trail.';
  if ((t.biomass || 0) + EPS < d.costKg) return `Store ${d.costKg} kg at this exact body first.`;
  return '';
}
function markLocated(s, c, api) {
  const q = community(s, c.communityId);
  if (!q.knownBodySiteIds.includes(c.bodySiteId)) q.knownBodySiteIds.push(c.bodySiteId);
  q.knowledge = 'located'; c.locationKnown = true;
  // Merely knowing a location does not conjure an army or refill its supplies.
  api.located?.(s, c);
}
function addResidue(s, c, amount) {
  c.evidence.residue = clamp(c.evidence.residue + amount, 0, 20);
  for (const old of s.communityHunting.cases) if (old.id !== c.id && old.status === 'cold' && old.bodySiteId === c.bodySiteId) { old.freshEvidence = clamp(old.freshEvidence + amount, 0, 20); old.evidence.residue = clamp(old.evidence.residue + amount, 0, 20); }
}
export function communityHuntingCustodyOutcome(s, caseId, outcome, api = {}) {
  const c = record(s, caseId);
  if (!c || c.external || c.outcome !== 'captured' || !['released', 'processed', 'incorporated'].includes(outcome)) return false;
  if(outcome==='incorporated'){c.outcome='incorporated';return true;}
  if (outcome === 'processed') { c.outcome = 'processed'; addResidue(s, c, 4); }
  else {
    const custody = rows(s.communityHuntLedger?.records).find(r => r.caseId === c.id), destinationId = custody?.releaseDestinationId || c.communityId;
    c.outcome = 'released';
    if (destinationId === c.communityId) {
      c.missing = 0; c.evidence.witness = c.count; markLocated(s, c, api);
      if (['cold', 'closed'].includes(c.status)) { c.status = 'report'; c.reportRemaining = 0; }
    } else {
      // Surviving elsewhere is not a report delivered to the missing person's
      // home. Only the actual recipient receives this witnessed location.
      c.missing = c.count; c.evidence.witness = 0;
      const destination = at(s, destinationId);
      if (human(s, destination)) {
        const receiver = ensureCommunity(s, destinationId); receiver.threat += c.count; receiver.knowledge = 'located';
        if (!receiver.knownBodySiteIds.includes(c.bodySiteId)) receiver.knownBodySiteIds.push(c.bodySiteId);
      }
    }
  }
  return true;
}
function finishCustody(s, c, id, api, payload = {}) {
  const fn = id === 'process' ? api.process : api.release;
  if (!fn) return no('The authoritative custody owner is unavailable. No people or material changed.');
  const result = fn(s, { caseId: c.id, ...(payload.destinationId ? { destinationId: payload.destinationId } : {}) });
  if (!result?.ok) return result || no('The custody transition could not be completed.');
  if (result.pending) return result;
  communityHuntingCustodyOutcome(s, c.id, id === 'process' ? 'processed' : 'released', api);
  note(api, s, id === 'process' ? `The ${c.count === 1 ? 'held person dies' : 'held people die'} during processing. Their material enters digestion; the existing search clock and records remain.` : `The ${c.count === 1 ? 'held person returns' : 'held people return'} alive to ${sourceName(s, rows(s.communityHuntLedger?.records).find(r => r.caseId === c.id)?.releaseDestinationId || c.communityId)} with knowledge of ${bodyName(s, c.bodySiteId)}. No death or food is recorded.`, 'warning');
  return yes(id === 'process' ? 'The same held people entered actual digestion.' : 'The same people were released alive.');
}
export function communityHuntingAction(s, action, p = {}, api = {}) {
  if (!['community-hunt-action', 'community-hunt'].includes(action)) return null;
  const reason = communityHuntingActionReason(s, p.id, p.caseId, p.destinationId ? { ...api, releaseReason: undefined } : api); if (reason) return no(reason);
  const c = record(s, p.caseId);
  if (['process', 'release'].includes(p.id)) return finishCustody(s, c, p.id, api, p);
  const d = costFor(c, p.id), t = at(s, c.bodySiteId), m = s.communityHunting;
  t.biomass = Math.max(0, t.biomass - d.costKg); s.stats.spent += d.costKg; s.biomass = Math.max(0, (s.biomass || 0) - d.costKg);
  m.spentKg += d.costKg; c.spentKg += d.costKg; c.actions.push({ id: p.id, at: now(s), costKg: d.costKg });
  if (['ambush', 'direct', 'web', 'lure', 'jaws'].includes(p.id)) { c.capitalKg = d.costKg; c.capitalState = 'preparing'; }
  if (d.duration) c.preparation = { id: p.id, remaining: d.duration, startedAt: now(s) };
  if (p.id === 'purge') {
    for (const e of m.localEvidence) if (e.bodySiteId === c.bodySiteId) e.residue = Math.max(0, e.residue - 8);
    // Cleaning a physical location also cleans other cases using that same
    // trail, not evidence at a new heart or the human missing-person register.
    for (const r of m.cases.filter(r => r.bodySiteId === c.bodySiteId)) {
      r.evidence.feeding = Math.max(0, r.evidence.feeding - 4); r.evidence.residue = Math.max(0, r.evidence.residue - 8);
      if (r.status === 'cold') r.freshEvidence = Math.max(0, r.freshEvidence - 4);
    }
  }
  if (p.id === 'decoy') { c.decoy = true; c.searchRemaining += 60; }
  note(api, s, d.duration ? `${d.label}: ${d.costKg} kg committed at ${bodyName(s, c.bodySiteId)}; ${d.duration} seconds of work remain. Nobody has been captured or killed.` : p.id === 'purge' ? 'Local residue was buried. Other bodies, missing people and witness memories were not erased.' : 'This search follows a false branch for 60 extra seconds. Its original budget remains spent.');
  return yes(d.duration ? 'Preparation committed.' : 'Local evidence changed.');
}
const arrivals = [
  ['Footsteps again.', 'This one keeps stopping to write things down. Between the words it hums.'],
  ['It has brought a light.', 'The beam slides over you and does not understand what it touches.'],
  ['Someone is sitting down.', 'It has taken off one glove. It lays the bare hand flat on the ground above you and leaves it there.'],
  ['It is talking.', 'There is nobody with it. It sounds as though it is telling somebody about its day.'],
  ['It smells of smoke and wool.', 'It has walked a long way to look at a patch of dark ground.'],
];
const groups = [
  ['There are more of them now.', 'They stand close together. They have learned to do that.'],
  ['They came as a group.', 'One of them says a name, over and over, toward the dark. Nobody answers it.'],
  ['Several hearts, all of them quick.', 'They have tied themselves together with a rope.'],
];
function encounterScene(s, c, api) {
  const resolved = s.communityHunting.cases.filter(r => r !== c && r.choiceAt !== null).length + s.communityHunting.archive.avoidedCases;
  const guarded = `${c.protections.escort ? ' One of them is carrying something meant for you.' : ''}${c.protections.trap ? ' They have left things buried along the path.' : ''}`;
  const ready = c.method ? 'The ground beneath them is ready.' : lungeReason(s, c, api) ? '' : `You prepared nothing. You could still reach. It would cost ${preparations.lunge.costKg} kg, and leave marks that are easy to follow.`;
  if (!resolved && c.count === 1) return { eyebrow: 'Something beyond the wall', title: 'It is looking back.', body: `A small warm body kneels beside your exposed roots. It makes a sound. Then, carefully, it sets down a bottle of water.\n\nYou understand curiosity. You do not yet understand a person.\n\n${ready}`.trim() };
  const pool = c.count === 1 ? arrivals : groups, [title, text] = pool[resolved % pool.length];
  return { eyebrow: c.count === 1 ? 'Someone from ' + sourceName(s, c.communityId) : `${c.count} people from ${sourceName(s, c.communityId)}`, title, body: `${text}${guarded}\n\n${ready}`.trim() };
}
function encounterChoices(s, c, api = {}) {
  const why = currentRouteReason(s, c, api) || attackReason(s, c, api), lone = c.count === 1, them = lone ? 'it' : 'them', raw = rawProcessingPreview(s, c);
  const missed = `${sourceName(s, c.communityId)} will notice in ${Math.round(c.method ? c.checkInSeconds : Math.min(15, c.checkInSeconds))} seconds.`;
  const meat = c.count * COMMUNITY_HUNT_RAW_KG_PER_PERSON, over = raw?.overflowKg > 0 ? ` Your gut holds ${Math.round(raw.capacityKg)} kg, so you will eat nothing else until this is digested.` : '';
  return [
    { id: 'capture', label: `Close around ${them} and hold`, description: why || `Alive, and yours to decide about later. ${missed}`, disabledReason: why },
    { id: 'attack', label: lone ? 'Eat it' : 'Eat them', description: why || `${lone ? 'It dies' : 'They die'}. ${meat} kg of meat.${over} ${missed}`, disabledReason: why },
    { id: 'withdraw', label: 'Go still. Let it pass.'.replace('it', them), description: `${lone ? 'It goes' : 'They go'} home${rows(community(s, c.communityId)?.knownBodySiteIds).includes(c.bodySiteId) ? '. Their people already know you are here.' : ` and never ${lone ? 'learns' : 'learn'} what was here.`}${c.method ? ' The ground you prepared closes again.' : ''}` },
    { id: 'display', label: 'Unfold a little of yourself', description: `${lone ? 'It goes' : 'They go'} home alive, and ${lone ? 'tells' : 'tell'} everyone exactly where you are.` },
  ];
}
/** Seconds until the slowest walker arrives, over every leg still ahead. */
function marchSeconds(s, op) {
  const path = op.communityRoute.siteIds;
  return Math.max(0, ...rows(s.forces?.groups).filter(g => op.groupIds.includes(g.id)).map(({ location: l }) => l.kind !== 'travel' ? (path.length - 1 - path.indexOf(l.siteId)) * 30 : l.duration - l.progress + (path.length - 1 - path.indexOf(l.to)) * l.duration));
}
const besieged = (s, siteId) => rows(s.forces?.operations).some(o => o.communityRoute && o.targetId === siteId && ['moving', 'fighting'].includes(o.status));
function issueContact(s, c, api) {
  if (s.event || !api.event) return;
  const reason = currentRouteReason(s, c, api);
  if (reason) { cancelOpportunity(s, c, reason, api); return; }
  c.status = 'contact'; c.remaining = 0;
  const scene = encounterScene(s, c, api);
  // Why a choice is closed is worked out live; saves keep only the choice itself.
  api.event(s, 'community-hunt', scene.eyebrow, scene.title, scene.body, encounterChoices(s, c, api).map(({ disabledReason, ...choice }) => choice), { caseId: c.id, bodySiteId: c.bodySiteId });
}
export function communityHuntingEncounterChoices(s, api = {}) {
  if (s.event?.id !== 'community-hunt') return null;
  const c = record(s, s.event.caseId);
  return c ? encounterChoices(s, c, api) : rows(s.event.choices).map(choice => ({ ...choice }));
}
export function communityHuntingEventChoice(s, id, api = {}) {
  if (s.event?.id !== 'community-hunt') return null;
  const c = record(s, s.event.caseId);
  if (!c || c.external || c.status !== 'contact' || c.outcome !== null || c.bodySiteId !== s.event.bodySiteId) return no('This encounter is stale or already resolved. No people changed.');
  if (!['capture', 'attack', 'withdraw', 'display'].includes(id)) return no('Choose one of this encounter’s current decisions.');
  if (id !== 'withdraw') { const why = currentRouteReason(s, c, api); if (why) return no(`${why} Let this group return safely.`); }
  if (['capture', 'attack'].includes(id)) {
    const reason = attackReason(s, c, api); if (reason) return no(reason);
    if (!api.capture) return no('The authoritative capture owner is unavailable. Nobody has been taken.');
    const result = api.capture(s, { caseId: c.id, communityId: c.communityId, bodySiteId: c.bodySiteId, count: c.count });
    if (!result?.ok) return result || no('This group is no longer available.');
    if (!c.method) {
      const body = at(s, c.bodySiteId), costKg = preparations.lunge.costKg;
      body.biomass = Math.max(0, body.biomass - costKg); s.stats.spent += costKg; s.communityHunting.spentKg += costKg; c.spentKg += costKg;
      c.actions.push({ id: 'lunge', at: now(s), costKg }); c.method = 'lunge'; c.capitalKg = costKg; c.capitalState = 'ready';
    }
    c.outcome = 'captured'; c.missing = c.count; addResidue(s, c, c.method === 'jaws' ? 14 : c.method === 'lunge' ? 12 : c.method === 'direct' ? 10 : c.method === 'lure' ? 7 : 4);
  } else c.outcome = id === 'withdraw' ? 'avoided' : 'witness';
  closeCapital(s, c, ['capture', 'attack'].includes(id) ? 'consumed' : 'lost');
  c.choiceAt = now(s); c.remaining = 0; c.preparation = null;
  const q = community(s, c.communityId); q.nextAt = now(s) + 75 + (q.opportunities % 3) * 15;
  if (id === 'withdraw') c.status = 'closed';
  else { c.status = 'report'; c.reportRemaining = id === 'display' ? 0 : c.method === 'lunge' ? Math.min(15, c.checkInSeconds) : c.checkInSeconds; }
  if (id === 'display') { c.evidence.witness = c.count; markLocated(s, c, api); }
  if (id === 'attack') {
    const result = finishCustody(s, c, 'process', api);
    if (!result?.ok) { note(api, s, `The group is held alive, but processing could not start: ${result?.message || 'the custody owner is unavailable'}.`, 'warning'); return yes('The group is held alive. Processing is blocked; use its custody controls.'); }
  }
  if (id === 'capture') note(api, s, `${c.count} ${c.count === 1 ? 'person is' : 'people are'} held alive. ${sourceName(s, c.communityId)} will notice the missed check-in in ${Math.round(c.reportRemaining)} seconds. No death or usable food has been recorded.`, 'warning');
  if (id === 'withdraw') note(api, s, 'The group returns alive. The community and this route’s outcome remain; another local opportunity can develop.');
  if (id === 'display') note(api, s, `The group returns alive with a precise location for ${bodyName(s, c.bodySiteId)}. Their community still needs real resources to investigate or respond.`, 'warning');
  return yes({ attack: 'It is very quiet now.', capture: 'It is still moving.', withdraw: 'The footsteps go away.', display: 'It is running.' }[id]);
}
function processPreparation(s, c, dt, api) {
  const p = c.preparation; if (!p || !liveBody(at(s, c.bodySiteId)) || anatomyReason(s, c, p.id, api)) return;
  p.remaining = Math.max(0, p.remaining - dt * clamp(bodyContext(api, c.bodySiteId)?.powerFactor ?? 1, 0, 1));
  if (p.remaining > 0) return;
  if (p.id === 'observe') c.observed = true; else if (p.id === 'survey') c.surveyed = true; else { c.method = p.id; c.capitalState = 'ready'; }
  c.preparation = null;
  note(api, s, p.id === 'observe' ? 'You understand this group’s route and can prepare its sheltered passage.' : p.id === 'survey' ? 'The funded route traps are mapped. This group’s preparation is no longer an unseen obstacle.' : 'The one-use strike is ready for this group. Nobody is harmed until you commit.');
}
function feedEvidence(s, c, dt, api) {
  const context = bodyContext(api, c.bodySiteId);
  if (c.status === 'closed' || !context) return;
  const sources = Array.isArray(context.sources) ? context.sources : [{ extractionKgPerSecond: context.harvest, traceRate: context.traceRate }];
  let feed = 0, residue = 0;
  for (const src of sources) {
    if (!(src.extractionKgPerSecond > 0) || !(src.traceRate > 0)) continue;
    const strength = clamp(src.traceRate / .04, 0, 3);
    feed += dt * Math.min(.16, src.extractionKgPerSecond * .03) * strength;
    residue += dt * Math.min(.05, src.extractionKgPerSecond * .008) * strength;
  }
  c.evidence.feeding = clamp(c.evidence.feeding + feed, 0, 20); c.evidence.residue = clamp(c.evidence.residue + residue, 0, 20);
  if (c.status === 'cold') c.freshEvidence = clamp(c.freshEvidence + feed + residue, 0, 20);
  if (s.stance === 'conceal' && !c.locationKnown) c.evidence.feeding = Math.max(0, c.evidence.feeding - dt * .06);
}
function protectionsTick(s, q, api) {
  for (const d of protectionTerms) {
    if (q.threat < d.threshold || q.protections[d.id]) continue;
    if (!payHuman(s, q, d.id, d.cost)) continue;
    q.protections[d.id] = true;
    note(api, s, `${sourceName(s, q.id)} spends ${d.cost} from its own response budget on ${d.label.toLowerCase()}. Future local routes change; the missing-person records remain.`, 'warning');
  }
}
function reportTick(s, c, dt, api, searchingCommunities) {
  c.reportRemaining = Math.max(0, c.reportRemaining - dt); if (c.reportRemaining > 0) return;
  const q = community(s, c.communityId);
  if (!c.reported) {
    c.reported = true; q.threat += c.missing || 1;
    if (q.knowledge !== 'located') q.knowledge = q.threat >= 3 ? 'pattern' : 'unusual';
    note(api, s, c.missing ? `${sourceName(s, q.id)} records ${c.missing} missing ${c.missing === 1 ? 'person' : 'people'}. It knows a route and a missed return, not automatically your body’s location.` : `${sourceName(s, q.id)} receives the living group’s witnessed location.`, 'warning');
  }
  // Fund the concrete search before new protective preparations compete for
  // what remains of the very same human budget.
  if (searchingCommunities.has(c.communityId)) return;
  const paid = payHuman(s, q, 'search', COMMUNITY_HUNT_TERMS.searchCost, c.id);
  if (!paid) return;
  c.status = 'search'; searchingCommunities.add(c.communityId); c.searchRemaining = COMMUNITY_HUNT_TERMS.searchSeconds; c.suppliesCommitted += paid.cost; c.decoy = false;
  c.searches.push({ startedAt: now(s), endedAt: null, result: null, cost: paid.cost, actorId: paid.actorId, budget: paid.budget });
  note(api, s, `${sourceName(s, q.id)} commits ${paid.cost} from its own budget to a ${COMMUNITY_HUNT_TERMS.searchSeconds}-second search. ${c.locationKnown ? 'The witness supplied this exact body location.' : 'Only a physical trail or witness can identify this body; missing people alone cannot.'}`, 'warning');
}
function searchTick(s, c, dt, api) {
  c.searchRemaining = Math.max(0, c.searchRemaining - dt); if (c.searchRemaining > 0) return;
  const found = c.locationKnown || c.evidence.witness > 0 || c.evidence.feeding + c.evidence.residue > 4;
  const search = c.searches.at(-1); search.endedAt = now(s); search.result = found ? 'located' : 'cold';
  c.status = found ? 'located' : 'cold'; c.freshEvidence = 0; c.coldAt = found ? null : now(s);
  if (found) {
    markLocated(s, c, api);
    note(api, s, `The paid search identifies ${bodyName(s, c.bodySiteId)} from physical evidence. ${liveBody(at(s, c.bodySiteId)) ? 'The existing human response can now target this known body.' : 'It finds that body’s remains, not the location of another hidden heart.'}`, 'warning');
  } else note(api, s, `The search loses the physical trail. ${c.missing ? `${c.missing} ${c.missing === 1 ? 'person remains' : 'people remain'} missing` : 'Its witness and route records remain'}, and the spent response budget is not restored. Fresh evidence can reopen this case.`);
}
function chooseNewOpportunity(s, api) {
  const m = s.communityHunting;
  const unfinishedCases = m.cases.filter(unfinished);
  if (unfinishedCases.length >= COMMUNITY_HUNT_TERMS.activeLimit || m.cases.length >= COMMUNITY_HUNT_TERMS.retainedLimit || s.event) return;
  const bodies = rows(s.sites).filter(t => liveBody(t) && t.discovered && bodyContext(api, t.id) && !unfinishedCases.some(c => c.bodySiteId === t.id));
  if (api.capacityReason?.(s)) return;
  const candidates = [];
  for (const t of rows(s.sites)) {
    if (!human(s, t)) continue;
    const body = bodies.find(b => reachable(s, b.id, t.id, api)); if (!body) continue;
    const q = ensureCommunity(s, t.id); q.ownerId = t.owner;
    if (q.nextAt > now(s) || unfinishedCases.some(c => c.communityId === q.id) || m.cases.some(c => c.communityId === q.id && c.status === 'search')) continue;
    const available = typeof api.available === 'function' ? api.available(s, t.id) : 0;
    const desired = q.protections.escort ? 3 : q.protections.buddy ? 2 : 1 + (q.opportunities % 3 === 2 ? 1 : 0);
    if (!Number.isFinite(available) || available < desired) continue;
    candidates.push({ q, body, count: desired });
  }
  candidates.sort((a, b) => a.q.nextAt - b.q.nextAt || a.q.opportunities - b.q.opportunities || a.q.id.localeCompare(b.q.id));
  const chosen = candidates[0]; if (!chosen) return;
  const { q, body, count } = chosen, c = emptyCase(s, `community-hunt-${++m.serial}`, q.id, body.id, count, q.opportunities);
  c.evidence.residue = clamp(m.localEvidence.filter(e => e.bodySiteId === body.id).reduce((n, e) => n + e.residue, 0), 0, 20);
  q.opportunities++; m.cases.push(c);
  note(api, s, `${sourceName(s, q.id)} has a new local routine: ${count === 1 ? 'one person' : `${count} people travelling together`} along ${routes.find(r => r.id === c.routeId).name.toLowerCase()}. Observe and prepare at ${bodyName(s, body.id)} before inviting contact.`);
}
export function tickCommunityHunting(s, dt, api = {}) {
  if (!s.communityHunting || !Number.isFinite(dt) || dt <= 0) return;
  const m = s.communityHunting;
  const operations = new Map(rows(s.forces?.operations).map(o => [o.id, o]));
  for (const response of m.armedResponses) {
    if (response.operationId && response.status === 'committed' && ['won', 'lost', 'withdrawn'].includes(operations.get(response.operationId)?.status)) response.status = 'completed';
  }
  importLegacy(s);
  // Migration lets an already-issued legacy encounter finish under its exact
  // old clock. Fresh lives have no firstContact and enter this same loop now.
  if (s.firstContact && ['quiet', 'approach', 'contact', 'report', 'search'].includes(s.firstContact.phase)) return;
  if (s.microbialOrigin && s.microbialOrigin.stage !== 'emerged') return;
  for (const q of m.communities) if (at(s, q.siteId)?.owner && !['sibling', 'mother', 'player'].includes(at(s, q.siteId).owner)) q.ownerId = at(s, q.siteId).owner;
  const responded = new Set(m.armedResponses.map(r => r.caseId)), attemptedCommunities = new Set(), searchingCommunities = new Set(m.cases.filter(c => c.status === 'search').map(c => c.communityId));
  for (const c of m.cases) {
    if (c.locationKnown && !responded.has(c.id) && !attemptedCommunities.has(c.communityId)) { attemptedCommunities.add(c.communityId); api.located?.(s, c); }
    if (c.external && c.outcome === 'captured' && ['consumed', 'released'].includes(s.visitorCustody?.state)) {
      c.outcome = s.visitorCustody.state === 'consumed' ? 'processed' : 'released';
      if (c.outcome === 'released') { c.missing = 0; c.evidence.witness = c.count; markLocated(s, c, api); }
    }
    feedEvidence(s, c, dt, api);
    if (c.status === 'opportunity') {
      const why = currentRouteReason(s, c, api);
      if (why) { cancelOpportunity(s, c, why, api); continue; }
      const context = bodyContext(api, c.bodySiteId);
      c.blockedReason = context ? '' : 'This body has no operating local activity context.';
      c.unavailableSeconds = context ? 0 : Math.min(COMMUNITY_HUNT_TERMS.unavailableSeconds, c.unavailableSeconds + dt);
      if (c.unavailableSeconds >= COMMUNITY_HUNT_TERMS.unavailableSeconds) { cancelOpportunity(s, c, 'The unavailable local route was abandoned; no people were taken.', api); continue; }
      if (!context) continue;
      processPreparation(s, c, dt, api);
      // A concealed body can prepare without forcing another automatic dialog.
      // Nobody wanders in while soldiers are on the way or at work.
      if (besieged(s, c.bodySiteId)) continue;
      if (context.harvest > 0 && context.traceRate > 0) c.remaining = Math.max(0, c.remaining - dt * clamp(context.traceRate / .04, .1, 2));
      if (c.remaining === 0) issueContact(s, c, api);
    } else if (c.status === 'report') reportTick(s, c, dt, api, searchingCommunities);
    else if (c.status === 'search') { searchTick(s, c, dt, api); if (c.status !== 'search') searchingCommunities.delete(c.communityId); }
    else if (c.status === 'cold' && c.freshEvidence >= COMMUNITY_HUNT_TERMS.coldReopenEvidence) {
      c.status = 'report'; c.reportRemaining = 0; c.reopenCount++; c.freshEvidence = 0;
      note(api, s, `Fresh physical evidence at the old route reopens ${sourceName(s, c.communityId)}’s case. Its earlier missing people and spent searches remain; another search needs new funding.`, 'warning');
    }
  }
  for (const q of m.communities) protectionsTick(s, q, api);
  compactAvoided(s); compactResolvedCommunityHunts(s);
  chooseNewOpportunity(s, api);
}

const statusNames = { opportunity: 'A local route is developing', contact: 'At the prepared route', report: 'A check-in and response are pending', search: 'A funded search is underway', cold: 'A cold case remains open', located: 'This body has been identified', closed: 'The group returned safely' };
const outcomeNames = { incorporated:'These identities ended in living neural tissue. No food or independent citizens remain.', captured: 'Held alive. No food or death has been credited.', processed: 'These people died during processing. Their material entered digestion, not instant food.', released: 'Released alive. Their actual destination and delivered witness report remain recorded.', witness: 'Returned alive carrying a witnessed body location.', avoided: 'Returned safely. No person or material was taken.' };
/** All known anatomy and work requirements, including those hidden behind route study. */
export function communityHuntPreparationPlan(s, c, id = 'ambush', api = {}) {
  if (!c || !['ambush', 'direct', 'web', 'lure', 'jaws'].includes(id)) return null;
  const d = costFor(c, id), anatomy = predatoryGrowthEffects(s, c.bodySiteId);
  const studySeconds = ['ambush', 'web', 'lure'].includes(id) && !c.observed ? preparations.observe.duration : 0;
  const surveySeconds = c.protections.trap && !c.surveyed ? preparations.survey.duration : 0;
  const requiredTendrils = (id === 'direct' ? 2 : 1) + c.count - 1 + (c.protections.escort ? 1 : 0);
  const support = clamp(api.huntingSupportFactor?.(s, c.bodySiteId) ?? bodyContext(api, c.bodySiteId)?.powerFactor ?? 1, 0, 1);
  const health = clamp(at(s, c.bodySiteId)?.health ?? 0, 0, 1);
  const effectiveTendrils = (countOrgan(s, c, 'feeder') + anatomy.huntBonus) * support * health;
  const requirements = [
    ...(['ambush', 'web', 'lure'].includes(id) ? [{ label: 'Study this route first', met: c.observed }] : []),
    ...((studySeconds || surveySeconds) ? [{ label: 'One operating listening tissue at this body', met: countOrgan(s, c, 'senses') >= 1 }] : []),
    { label: `${requiredTendrils} operating feeding tendrils at this body, with full health and energy support${anatomy.huntBonus ? ' (the coiled predatory form contributes)' : ''}`, met: effectiveTendrils + EPS >= requiredTendrils },
    ...(c.protections.trap ? [{ label: 'Probe the prepared route traps', met: c.surveyed }] : []),
    ...(['web', 'lure', 'jaws'].includes(id) ? [{ label: 'Matching predatory form coiled for this hunt', met: anatomy.form === id && anatomy.huntBonus > 0 }] : []),
  ];
  return { id, label: d.label, payerName: bodyName(s, c.bodySiteId), requiredTendrils, effectiveTendrils, costKg: d.costKg + (surveySeconds ? preparations.survey.costKg : 0), preparationCostKg: d.costKg, preparationSeconds: d.duration, studySeconds, surveySeconds, totalSeconds: studySeconds + surveySeconds + d.duration, requirements };
}
function rawProcessingPreview(s, c) { return c ? localHabitatRawFoodPreview(s, c.count * COMMUNITY_HUNT_RAW_KG_PER_PERSON, c.bodySiteId) : null; }
function actionRows(s, c, ids, api = {}) {
 return ids.map(id => ({ id, ...costFor(c, id), reason: actionReason(s, id, c, api),
  preparationPlan: c.preparation || c.method ? null : communityHuntPreparationPlan(s, c, id, api),
  studyPreview: id === 'observe' && !c.observed && !c.preparation && !c.method ? communityHuntPreparationPlan(s, c, 'ambush', api) : null,
  processingPreview: id === 'process' ? rawProcessingPreview(s, c) : null }));
}
function caseDetail(s, c) {
  const hiddenCustody=rows(s.communityHuntLedger?.records).find(r=>r.caseId===c.id&&r.hiddenBodyId);
  if(hiddenCustody?.hiddenTransferKg)return 'These people died when concealed anatomy opened. Their finite organic matter entered composite growth, not digestion or a food reserve.';
  if(hiddenCustody?.state==='held')return 'The same living people are coerced inside a paid concealed body. Its actual location and condition are shown under Hidden bodies; they are not also available at the old restraint.';
  if (c.blockedReason) return c.blockedReason;
  if (c.external) return 'The first encounter is retained as a historical case. Its original people, food and resource accounting were not replayed or repaired.';
  if (c.status === 'cold') return 'The paid search lost its physical trail. This case stays with the community when your body moves; fresh evidence at the old route can reopen it.';
  if (c.status === 'located') return liveBody(at(s, c.bodySiteId)) ? 'Investigators know this exact body, not every heart you own. A further armed response needs its own actual funding.' : 'Investigators found the former body’s remains. They have not automatically found a relocated heart.';
  if (c.status === 'report') return c.reportRemaining > 0 ? `A missed check-in is due in ${Math.ceil(c.reportRemaining)} seconds.` : 'The report is recorded. A search must wait until the community can fund its full cost.';
  if (c.status === 'search') return 'Investigators are following this route with supplies already spent. Bury residue or divert an unlocated search; missing people and witnesses remain.';
  return outcomeNames[c.outcome] || 'This is a route through living human activity, not an inexhaustible stock of food.';
}
function opportunityView(s, open, api) {
  return { caseId: open.id, communityId: open.communityId, communityName: sourceName(s, open.communityId), bodySiteId: open.bodySiteId, bodyName: bodyName(s, open.bodySiteId), count: open.count, companions: open.count - 1,
    route: routes.find(r => r.id === open.routeId).name, checkInSeconds: open.checkInSeconds, escorted: open.protections.escort, trapped: open.protections.trap, status: open.status, statusLabel: statusNames[open.status], remaining: open.remaining,
    description: `${open.count === 1 ? 'One person follows' : `${open.count} people follow`} a local routine from ${sourceName(s, open.communityId)}. Their source population and outcome are individually accounted for.`,
    reactionDetail: open.blockedReason || 'Only this body’s feeding traces bring this group closer. Quiet its intake while paid preparations finish. Protected groups need enough operating anatomy and a trap survey.',
    observed: open.observed, preparation: open.preparation ? { kind: open.preparation.id, label: preparations[open.preparation.id].label, remaining: open.preparation.remaining, paused: open.status === 'contact' } : null,
    method: open.method, methodLabel: preparations[open.method]?.label || '', preparedCapitalKg: ['preparing', 'ready'].includes(open.capitalState) ? open.capitalKg : 0,
    actions: actionRows(s, open, ['observe', 'ambush', 'direct', ...(['web','lure','jaws'].includes(predatoryGrowthEffects(s,open.bodySiteId).form)?[predatoryGrowthEffects(s,open.bodySiteId).form]:[]), ...(open.protections.trap ? ['survey'] : [])], api), attackReason: attackReason(s, open, api) };
}
function custodyView(s, c, custody, api) {
  const j = custody?.returnJourney, active = c.outcome === 'captured' && ['travelling', 'blocked'].includes(j?.status);
  const destinationId = custody?.releaseDestinationId || j?.destinationId || (c.outcome === 'released' ? c.communityId : null);
  const destinationName = destinationId ? sourceName(s, destinationId) : '';
  const returnJourney = j ? { status: j.status, destinationId: j.destinationId, destinationName: sourceName(s, j.destinationId), currentSiteId: j.path[j.edgeIndex], currentPlace: at(s, j.path[j.edgeIndex])?.discovered ? at(s, j.path[j.edgeIndex]).name || 'The last reached place' : 'The last reached place', remaining: Math.max(0, (j.path.length - 1 - j.edgeIndex) * j.duration - j.progress) } : null;
  let outcomeLabel = outcomeNames[c.outcome] || '';
  if(custody?.hiddenTransferKg)outcomeLabel='Dead at destructive emergence. Their finite organic matter became composite anatomy and waste, not a second meal or surviving personality.';
  else if(custody?.hiddenBodyId&&c.outcome==='captured')outcomeLabel='Alive inside the exact concealed parasite body, not available for a second custody action.';
  if (active) outcomeLabel = j.status === 'travelling' ? `Alive and returning to ${destinationName}. Their census is not restored until they arrive.` : 'Alive at the last reached place. The interrupted return needs a local escape; nobody has arrived home.';
  if (c.outcome === 'released') outcomeLabel = c.missing ? `Alive at ${destinationName}, but still missing to their original community. No report was delivered home.` : `Returned alive to ${destinationName} with knowledge of the holding body.`;
  const rescueOptions = c.outcome === 'captured' && j?.status !== 'travelling' ? (api.rescueOptions?.(s, c.id) || []).map(o => ({ siteId: o.siteId, name: o.localEscape ? 'The last reached place' : sourceName(s, o.siteId), label: o.localEscape ? 'Let them escape at the last reached place' : `Return alive to ${sourceName(s, o.siteId)}`, duration: o.duration, localEscape: !!o.localEscape, action: 'community-hunt', payload: { id: 'release', caseId: c.id, destinationId: o.siteId }, reason: '' })) : [];
  return { custodyStatus: active ? j.status : c.outcome === 'captured' ? 'held' : c.outcome, returnJourney, releaseDestination: destinationId ? { siteId: destinationId, name: destinationName, arrived: c.outcome === 'released' } : null, rescueOptions, outcomeLabel, ...(active ? { detail: outcomeLabel } : {}) };
}
export function communityHuntingView(s, api = {}) {
  const m = s.communityHunting; if (!m) return null;
  const grouped = new Map(m.communities.map(q => [q.id, []]));
  for (const c of m.cases) grouped.get(c.communityId)?.push(c);
  const opens = m.cases.filter(unfinished), primary = opens.find(c => c.status === 'contact') || opens.find(c => c.bodySiteId === s.selectedSite) || opens[0];
  const important = m.cases.filter(c => unfinished(c) || c.status === 'search' || c.outcome === 'captured');
  const selected = new Set(important.map(c => c.id));
  for (let i = m.cases.length - 1; i >= 0 && selected.size < Math.max(COMMUNITY_HUNT_TERMS.visibleHistory, important.length); i--) selected.add(m.cases[i].id);
  const shown = m.cases.filter(c => selected.has(c.id));
  const caseById = new Map(m.cases.map(c => [c.id, c])), custodyById = new Map(rows(s.communityHuntLedger?.records).map(r => [r.caseId, r]));
  const operations = new Map(rows(s.forces?.operations).map(o => [o.id, o]));
  const armedResponses = m.armedResponses.map(r => { const op = r.operationId && operations.get(r.operationId); return { ...r, communityId: caseById.get(r.caseId)?.communityId || null, bodyName: bodyName(s, r.bodySiteId), phase: op?.status || r.status, remaining: r.status === 'committed' ? op ? op.status === 'moving' && op.communityRoute ? marchSeconds(s, op) : Math.max(0, (op.duration || 0) - (op.progress || 0)) : r.caseId === m.armedCaseId ? Math.max(0, s.actors?.directorate?.assault || 0) : 0 : 0 }; });
  const target = m.communities.map(q => at(s, q.siteId)).find(t => t?.discovered && human(s, t));
  const source = target && (rows(s.sites).find(t => t.id === s.selectedSite && liveBody(t) && !api.authorityReason?.(s, t)) || rows(s.sites).find(t => liveBody(t) && t.discovered && !api.authorityReason?.(s, t)));
  return { label: 'Communities remember', detail: 'Danger, known evidence and actual response resources are separate. Each disappearance remains tied to its community and physical body.', spentKg: m.spentKg,
    preparedCapital: communityHuntingPreparedCapital(s), armedResponses: armedResponses.filter(r => r.status === 'committed').concat(armedResponses.filter(r => r.status !== 'committed').slice(-32)),
    history: { total: m.cases.length + m.archive.avoidedCases + resolvedHuntTotal(s, 'cases'), retained: m.cases.length, shown: shown.length, omitted: m.cases.length - shown.length, archivedAvoided: m.archive.avoidedCases, archivedResolved: resolvedHuntTotal(s, 'cases'), missingRecords: m.cases.filter(c => c.missing > 0).length + resolvedHuntTotal(s, 'processedCases') + resolvedHuntTotal(s, 'incorporatedCases') },
    communities: m.communities.map(q => {
      const t = at(s, q.siteId), bank = bankFor(s, q), cases = grouped.get(q.id), active = cases.filter(c => c.status === 'search'), military = armedResponses.filter(r => r.communityId === q.id && r.status === 'committed');
      const missing = cases.reduce((n, c) => n + c.missing, 0) + resolvedHuntTotal(s, 'missing', q.id), awaiting = cases.some(c => c.status === 'report' && c.reportRemaining === 0);
      return { id: q.id, name: sourceName(s, q.id), population: t?.discovered ? t.population : null, populationKnown: !!t?.discovered, missing, witnesses: cases.reduce((n,c)=>n+c.evidence.witness,0)+resolvedHuntTotal(s,'witnessed',q.id), archivedResolved: resolvedHuntTotal(s,'cases',q.id), threat: q.threat,
        threatLabel: q.threat === 0 ? 'No disappearance reported' : q.threat < 3 ? 'A local danger is suspected' : q.threat < 5 ? 'Repeated harm along local routes' : 'Severe repeated local danger',
        threatDetail: q.threat === 0 ? 'Human routines continue. A dangerous organism can exist before people recognize it.' : `${q.threat} people or witnessed encounters raised concern. Concern alone does not reveal a body.`,
        knowledge: q.knowledge, knowledgeLabel: { none: 'No body identified', unusual: 'A missing return and a known route', pattern: 'A recurring pattern, not a location', located: 'At least one exact body is known' }[q.knowledge],
        knowledgeDetail: q.knownBodySiteIds.length ? 'A witness or funded physical search identified specific bodies. Another heart remains a separate location.' : 'A missing-person record names a person and route. Only physical evidence or a witness locates your body.',
        capacity: { supplies: bank?.value || 0, searchCost: COMMUNITY_HUNT_TERMS.searchCost, canSearch: !!bank && bank.value >= COMMUNITY_HUNT_TERMS.searchCost && human(s, t), fundedResponses: active.length + military.length,
          detail: bank ? `${bank.value.toFixed(1)} ${bank.key === 'supplies' ? 'actual actor supplies' : 'kg in the existing civic treasury'} remain. Searches spend 40; precautions and armed deployments have separate costs.` : 'No existing response budget is available. Knowledge does not create free investigators.' },
        protections: protectionTerms.map(d => ({ id: d.id, label: d.label, active: q.protections[d.id] })), suppliesSpent: q.suppliesSpent, caseCount: cases.length + (m.archive.communities[q.id]?.avoidedCases || 0) + resolvedHuntTotal(s,'cases',q.id), armedResponses: military,
        responseLabel: military.length ? `An armed response is funded for ${military.map(r => `${r.bodyName}: ${r.phase}${r.remaining > 0 ? `, ${Math.ceil(r.remaining)} seconds in this phase` : ''}`).join('; ')}. Its deployment cost is separate from the local search.` : awaiting ? 'An earlier report awaits real search funding; people may still follow other necessary routines.' : 'No funded local search or armed deployment is active.',
        nextOpportunityDetail: api.capacityReason?.(s) || (m.cases.length >= COMMUNITY_HUNT_TERMS.retainedLimit ? 'The persistent local-case ledger is full. Resolve current custody and use the native strategic raid system for larger operations.' : q.nextAt > now(s) ? `The next local routine is at least ${Math.ceil(q.nextAt - now(s))} seconds away. Earlier cases remain.` : active.length ? 'This community’s funded search is still using the local route.' : 'A new routine needs real unreserved people, a controlled body and a reachable route. Paid precautions change the group.'),
      };
    }),
    opportunities: opens.map(c => opportunityView(s, c, api)), opportunity: primary ? opportunityView(s, primary, api) : null,
    cases: shown.map(c => ({ id: c.id, communityId: c.communityId, communityName: sourceName(s, c.communityId), bodySiteId: c.bodySiteId, bodyName: bodyName(s, c.bodySiteId), count: c.count, status: c.status, statusLabel: statusNames[c.status], outcome: c.outcome, outcomeLabel: outcomeNames[c.outcome] || '', detail: caseDetail(s, c), external: c.external, missing: c.missing, evidence: { ...c.evidence }, searchRemaining: c.searchRemaining, suppliesCommitted: c.suppliesCommitted, reopenCount: c.reopenCount,
      preparedCapitalKg: ['preparing', 'ready'].includes(c.capitalState) ? c.capitalKg : 0, capitalState: c.capitalState, spentCapitalKg: c.capitalKg,
      ...custodyView(s, c, custodyById.get(c.id), api),
      neuralRetention:c.outcome==='captured'&&!c.external?{action:'planetary-neural-harvest-local',payload:{source:'community',caseId:c.id,confirm:true},quote:api.neuralHarvestQuote?.(s,'planetary-neural-harvest-local',{source:'community',caseId:c.id})||null}:null,
      actions: c.external ? [] : actionRows(s, c, [...(c.outcome === 'captured' ? ['process', 'release'] : []), ...(!unfinished(c) && c.status !== 'closed' ? ['purge', ...(c.status === 'search' ? ['decoy'] : [])] : [])], api) })),
    escalation: { label: 'From local crews to convoys and settlements', detail: 'Local hunts stop at three people. Settlement raids use the existing real formations, supply, transport, resistance, custody and return system. Review a known source and target; reviewing does not launch or occupy anything.', action: source && target ? 'community-hunt-raid-review' : null, payload: source && target ? { sourceId: source.id, siteId: target.id } : null, actionLabel: 'Review this settlement in native raid controls', sourceId: source?.id || null, targetId: target?.id || null,
      readinessReason: !target ? 'Discover the nearby community before reviewing a settlement-scale operation.' : !source ? 'A living controlled dispatch body is required.' : !['conversion', 'migratory'].includes(s.hungerSovereignty?.strategy) ? 'Native raids first require a chosen devouring approach, supplied formations and actual carrying capacity. The review shows those prerequisites.' : '' },
  };
}

/** Strict restoration checks provenance and internal costs without replaying
 * a transaction. The separate custody ledger cross-checks every native person. */
export function restoreCommunityHunting(raw, s) {
  if (raw === undefined) return undefined;
  if (raw?.version === 1) raw = upgradeCommunityHuntingV1(raw, s);
  const fail = () => { throw new Error('The recurring community cases, preparation or response budgets do not reconcile.'); };
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const keys = (x, names) => obj(x) && Object.keys(x).sort().join() === [...names].sort().join();
  const finite = (n, max = 1e12) => Number.isFinite(n) && n >= 0 && n <= max;
  const time = n => finite(n, now(s) + EPS);
  const integer = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const rootFields = ['version', 'startedAt', 'serial', 'originBodySiteId', 'originCommunityId', 'legacyImported', 'communities', 'cases', 'spentKg', 'armedTargetId', 'armedCaseId', 'armedResponses', 'archive', 'localEvidence', ...(raw.resolvedArchive === undefined ? [] : ['resolvedArchive'])];
  if (!keys(raw, rootFields) || raw.version !== 2 || !time(raw.startedAt) || !integer(raw.serial) || typeof raw.legacyImported !== 'boolean' || !finite(raw.spentKg) || !Array.isArray(raw.communities) || !Array.isArray(raw.cases) || !Array.isArray(raw.armedResponses) || raw.cases.length > COMMUNITY_HUNT_TERMS.retainedLimit || raw.communities.length > rows(s.sites).length) fail();
  if (raw.originBodySiteId !== null && !at(s, raw.originBodySiteId) || raw.originCommunityId !== null && !at(s, raw.originCommunityId)) fail();
  const ids = new Set(), sources = new Set(), fundedSearches = new Map(), matchedSearches = new Set();
  const summary = a => keys(a, ['avoidedCases', 'spentKg', 'capitalLostKg']) && integer(a.avoidedCases) && finite(a.spentKg) && finite(a.capitalLostKg) && a.capitalLostKg <= a.spentKg + EPS;
  if (!keys(raw.archive, ['avoidedCases', 'spentKg', 'capitalLostKg', 'communities']) || !summary({ avoidedCases: raw.archive.avoidedCases, spentKg: raw.archive.spentKg, capitalLostKg: raw.archive.capitalLostKg }) || !obj(raw.archive.communities) || Object.values(raw.archive.communities).some(a => !summary(a)) || !Array.isArray(raw.localEvidence) || raw.localEvidence.length > rows(s.sites).length * 32) fail();
  for (const field of ['avoidedCases', 'spentKg', 'capitalLostKg']) if (Math.abs(raw.archive[field] - Object.values(raw.archive.communities).reduce((n, a) => n + a[field], 0)) > EPS) fail();
  const evidenceKeys = new Set();
  for (const e of raw.localEvidence) { const key = `${e.bodySiteId}:${e.nodeId}`; if (!keys(e, ['bodySiteId', 'nodeId', 'residue', 'at']) || !at(s, e.bodySiteId) || typeof e.nodeId !== 'string' || !e.nodeId || e.nodeId.length > 80 || !finite(e.residue, 20) || !time(e.at) || evidenceKeys.has(key)) fail(); evidenceKeys.add(key); }
  const communityFields = ['id', 'siteId', 'ownerId', 'threat', 'knowledge', 'knownBodySiteIds', 'protections', 'suppliesSpent', 'funding', 'nextAt', 'opportunities'];
  const protectionFields = protectionTerms.map(d => d.id);
  const validProtection = p => keys(p, protectionFields) && Object.values(p).every(v => typeof v === 'boolean');
  for (const q of raw.communities) {
    if (!keys(q, communityFields) || sources.has(q.id) || q.id !== q.siteId || !at(s, q.siteId) || typeof q.ownerId !== 'string' || !q.ownerId || !finite(q.threat) || !integer(q.opportunities) || !['none', 'unusual', 'pattern', 'located'].includes(q.knowledge) || !finite(q.suppliesSpent) || !finite(q.nextAt, now(s) + 200) || !Array.isArray(q.knownBodySiteIds) || new Set(q.knownBodySiteIds).size !== q.knownBodySiteIds.length || q.knownBodySiteIds.some(id => !at(s, id)) || !validProtection(q.protections) || !Array.isArray(q.funding)) fail();
    sources.add(q.id); let spent = resolvedHuntTotal({communityHunting:raw}, 'searchCost', q.id), last = raw.startedAt;
    for (const f of q.funding) {
      const term = protectionTerms.find(d => d.id === f.kind);
      if (!keys(f, ['at', 'kind', 'cost', 'actorId', 'budget', 'caseId']) || !time(f.at) || f.at < last || !['supplies', 'biomass'].includes(f.budget) || typeof f.actorId !== 'string' || !f.actorId || f.cost !== (term?.cost || (f.kind === 'search' ? COMMUNITY_HUNT_TERMS.searchCost : -1)) || (f.kind === 'search' ? typeof f.caseId !== 'string' : f.caseId !== null)) fail();
      if (f.kind === 'search') { const key = `${q.id}|${f.caseId}|${f.at}`; if (fundedSearches.has(key)) fail(); fundedSearches.set(key, f); }
      last = f.at; spent += f.cost;
    }
    if (Math.abs(spent - q.suppliesSpent) > EPS) fail();
    for (const d of protectionTerms) if (q.funding.filter(f => f.kind === d.id).length !== (q.protections[d.id] ? 1 : 0)) fail();
    if (q.knownBodySiteIds.length > 0 && q.knowledge !== 'located' || q.knowledge === 'located' && !q.knownBodySiteIds.length) fail();
  }
  const caseFields = ['id', 'external', 'communityId', 'bodySiteId', 'count', 'sourceOwnerId', 'routePath', 'routeId', 'createdAt', 'status', 'outcome', 'choiceAt', 'remaining', 'checkInSeconds', 'reportRemaining', 'searchRemaining', 'suppliesCommitted', 'searches', 'evidence', 'missing', 'reported', 'observed', 'surveyed', 'preparation', 'method', 'spentKg', 'actions', 'decoy', 'reopenCount', 'freshEvidence', 'coldAt', 'locationKnown', 'unavailableSeconds', 'blockedReason', 'capitalKg', 'capitalState', 'capitalEndedAt', 'protections'];
  let paid = raw.archive.spentKg + resolvedHuntTotal({communityHunting:raw}, 'spentKg'), highest = 0, externalCount = 0;
  for (const c of raw.cases) {
    if (!keys(c, caseFields) || ids.has(c.id) || typeof c.external !== 'boolean' || !sources.has(c.communityId) || !at(s, c.bodySiteId) || !integer(c.count, 3) || c.count < 1 || !routes.some(r => r.id === c.routeId) || !time(c.createdAt) || !Object.hasOwn(statusNames, c.status) || ![null, ...Object.keys(outcomeNames)].includes(c.outcome) || ![c.reported, c.observed, c.surveyed, c.decoy, c.locationKnown].every(x => typeof x === 'boolean') || !validProtection(c.protections) || !Array.isArray(c.searches) || !Array.isArray(c.actions)) fail();
    ids.add(c.id);
    const q = raw.communities.find(q => q.id === c.communityId);
    for (const d of protectionTerms) if (c.protections[d.id] && (!q.protections[d.id] || !q.funding.some(f => f.kind === d.id && f.at <= c.createdAt))) fail();
    if (typeof c.sourceOwnerId !== 'string' || !c.sourceOwnerId || !Array.isArray(c.routePath) || c.routePath.length > COMMUNITY_HUNT_TERMS.localRouteHops + 1 || c.routePath.some(id => !at(s, id)) || c.routePath.length && (c.routePath[0] !== c.bodySiteId || c.routePath.at(-1) !== c.communityId) || !finite(c.unavailableSeconds, COMMUNITY_HUNT_TERMS.unavailableSeconds + 1) || typeof c.blockedReason !== 'string' || c.blockedReason.length > 1200 || !finite(c.capitalKg) || !['none', 'preparing', 'ready', 'consumed', 'lost'].includes(c.capitalState) || c.capitalEndedAt !== null && (!time(c.capitalEndedAt) || c.capitalEndedAt < c.createdAt)) fail();
    if (c.external) { externalCount++; if (c.id !== 'community-hunt-legacy-first' || !raw.legacyImported || c.count !== 1 || c.spentKg !== 0 || c.actions.length) fail(); }
    else { if (!/^community-hunt-[1-9]\d*$/.test(c.id) || c.createdAt < raw.startedAt) fail(); highest = Math.max(highest, Number(c.id.slice(15))); }
    for (const field of ['remaining', 'checkInSeconds', 'reportRemaining', 'searchRemaining', 'suppliesCommitted', 'spentKg', 'freshEvidence']) if (!finite(c[field])) fail();
    if (c.remaining > 95 || c.checkInSeconds < 15 || c.checkInSeconds > 60 || c.reportRemaining > c.checkInSeconds || c.searchRemaining > COMMUNITY_HUNT_TERMS.searchSeconds + 60 || c.freshEvidence > 20 || !integer(c.reopenCount) || !integer(c.missing, c.count) || ![null, 'lunge', 'ambush', 'direct', 'web', 'lure', 'jaws'].includes(c.method) || c.choiceAt !== null && (!time(c.choiceAt) || c.choiceAt < c.createdAt) || c.coldAt !== null && (!time(c.coldAt) || c.coldAt < c.createdAt)) fail();
    if (!keys(c.evidence, ['feeding', 'residue', 'witness']) || !finite(c.evidence.feeding, 20) || !finite(c.evidence.residue, 20) || !integer(c.evidence.witness, c.count)) fail();
    if (c.outcome === 'released' ? !((c.missing === 0 && c.evidence.witness === c.count) || (!c.external && c.missing === c.count && c.evidence.witness === 0)) : c.missing !== (['captured', 'processed', 'incorporated'].includes(c.outcome) ? c.count : 0) || c.evidence.witness !== (c.outcome === 'witness' ? c.count : 0)) fail();
    if (unfinished(c) !== (c.outcome === null) || (c.outcome === null) !== (c.choiceAt === null) || c.status === 'closed' && c.outcome !== 'avoided' || pendingReport(c) && c.status === 'closed') fail();
    if (['search', 'cold', 'located'].includes(c.status) && !c.reported || c.status !== 'search' && c.searchRemaining !== 0 || c.status === 'search' && c.searchRemaining <= 0 || c.status === 'cold' && c.coldAt === null || c.locationKnown && !raw.communities.find(q => q.id === c.communityId).knownBodySiteIds.includes(c.bodySiteId)) fail();
    let actionPaid = 0, previous = c.createdAt; const counts = {};
    for (const a of c.actions) {
      const d = costFor(c, a.id);
      if (!keys(a, ['id', 'at', 'costKg']) || !d || ['process', 'release'].includes(a.id) || !time(a.at) || a.at < previous || a.costKg !== d.costKg) fail();
      previous = a.at; actionPaid += a.costKg; counts[a.id] = (counts[a.id] || 0) + 1;
    }
    if (Math.abs(actionPaid - c.spentKg) > EPS || (counts.observe || 0) > 1 || (counts.survey || 0) > 1 || ['lunge','direct','ambush','web','lure','jaws'].reduce((n,id)=>n+(counts[id]||0),0) > 1 || !c.external && (c.observed && !counts.observe || c.surveyed && !counts.survey || c.method && !counts[c.method] || ['ambush','web','lure'].includes(c.method) && !c.observed)) fail();
    paid += actionPaid;
    const capitalAction = c.actions.find(a => ['lunge', 'ambush', 'direct', 'web', 'lure', 'jaws'].includes(a.id));
    if (c.capitalKg !== (capitalAction?.costKg || 0) || (c.capitalState === 'none') !== !capitalAction || ['preparing', 'ready'].includes(c.capitalState) && !unfinished(c) || (['consumed', 'lost'].includes(c.capitalState)) !== (c.capitalEndedAt !== null) || c.capitalState === 'ready' && !c.method || c.capitalState === 'preparing' && !['ambush', 'direct', 'web', 'lure', 'jaws'].includes(c.preparation?.id) || c.capitalState === 'consumed' && !['captured', 'processed', 'incorporated', 'released'].includes(c.outcome) || c.capitalState === 'lost' && c.outcome !== 'avoided' && c.outcome !== 'witness') fail();
    const p = c.preparation;
    if (p !== null) {
      const d = costFor(c, p?.id);
      if (!keys(p, ['id', 'remaining', 'startedAt']) || !d || !['observe', 'ambush', 'direct', 'web', 'lure', 'jaws', 'survey'].includes(p.id) || !['opportunity', 'contact'].includes(c.status) || !time(p.startedAt) || p.startedAt < c.createdAt || !finite(p.remaining, d.duration) || p.remaining <= 0 || p.remaining + EPS < d.duration - (now(s) - p.startedAt) || !c.actions.some(a => a.id === p.id && a.at === p.startedAt)) fail();
    }
    for (const id of [c.method, c.observed ? 'observe' : null, c.surveyed ? 'survey' : null].filter(Boolean)) if (!c.external) { const a = c.actions.find(a => a.id === id); if (!a || a.at + costFor(c, id).duration > now(s) + EPS) fail(); }
    let committed = 0, searchLast = c.createdAt;
    for (const r of c.searches) {
      if (!keys(r, ['startedAt', 'endedAt', 'result', 'cost', 'actorId', 'budget']) || !time(r.startedAt) || r.startedAt < searchLast || r.cost !== COMMUNITY_HUNT_TERMS.searchCost || !['biomass', 'supplies'].includes(r.budget) || typeof r.actorId !== 'string' || !r.actorId || ![null, 'cold', 'located'].includes(r.result) || (r.endedAt === null) !== (r.result === null) || r.endedAt !== null && (!time(r.endedAt) || r.endedAt < r.startedAt)) fail();
      const searchKey = `${c.communityId}|${c.id}|${r.startedAt}`, funded = fundedSearches.get(searchKey);
      if (!funded || funded.cost !== r.cost || funded.actorId !== r.actorId || funded.budget !== r.budget || matchedSearches.has(searchKey)) fail();
      matchedSearches.add(searchKey);
      committed += r.cost; searchLast = r.endedAt ?? now(s);
    }
    if (c.external ? ![0, 40].includes(c.suppliesCommitted - committed) : c.suppliesCommitted !== committed) fail();
    if (c.searches.filter(r => r.result === null).length !== (c.status === 'search' ? 1 : 0) || c.decoy && !(counts.decoy > 0) || (counts.decoy || 0) > c.searches.length || !c.external && c.outcome && c.outcome !== 'avoided' && c.outcome !== 'witness' && !c.method) fail();
  }
  if (highest > raw.serial || raw.serial !== raw.cases.filter(c => !c.external).length + raw.archive.avoidedCases + resolvedHuntTotal({communityHunting:raw}, 'cases') || externalCount > 1 || Math.abs(paid - raw.spentKg) > EPS || paid > (s.stats?.spent || 0) + EPS || raw.cases.filter(unfinished).length > COMMUNITY_HUNT_TERMS.activeLimit) fail();
  for (const q of raw.communities) {
    if (q.opportunities !== raw.cases.filter(c => c.communityId === q.id && !c.external).length + (raw.archive.communities[q.id]?.avoidedCases || 0) + resolvedHuntTotal({communityHunting:raw}, 'cases', q.id)) fail();
    for (const f of q.funding.filter(f => f.kind === 'search')) if (!matchedSearches.has(`${q.id}|${f.caseId}|${f.at}`)) fail();
  }
  const pendingCases = raw.cases.filter(unfinished);
  if (new Set(pendingCases.map(c => c.bodySiteId)).size !== pendingCases.length || new Set(pendingCases.map(c => c.communityId)).size !== pendingCases.length) fail();
  if (Object.keys(raw.archive.communities).some(id => !sources.has(id))) fail();
  if (raw.cases.filter(c => c.status === 'contact').length > 1) fail();
  const contact = raw.cases.find(c => c.status === 'contact');
  if (contact && (s.event?.id !== 'community-hunt' || s.event.caseId !== contact.id || s.event.bodySiteId !== contact.bodySiteId) || s.event?.id === 'community-hunt' && !contact) fail();
  const armedIds = new Set(), caseIndex = new Map(raw.cases.map(c => [c.id, c])), operations = new Map(rows(s.forces?.operations).map(o => [o.id, o]));
  for (const r of raw.armedResponses) {
    const c = caseIndex.get(r.caseId), native = Object.hasOwn(r, 'operationId');
    const fields = ['caseId', 'bodySiteId', 'actorId', 'cost', 'at', 'status', ...(native ? ['sourceId', 'operationId'] : [])];
    if (!keys(r, fields) || !c || !c.locationKnown || c.bodySiteId !== r.bodySiteId || armedIds.has(r.caseId) || !time(r.at) || r.at < c.createdAt || !['committed', 'completed'].includes(r.status)) fail();
    if (!native) { if (r.actorId !== 'directorate' || r.cost !== 30) fail(); }
    else {
      const op = operations.get(r.operationId);
      if (r.sourceId !== c.communityId || r.actorId !== c.sourceOwnerId || !finite(r.cost) || !/^o[1-9]\d*$/.test(r.operationId) || Number(r.operationId.slice(1)) > (s.forces?.serial || 0)) fail();
      if (op ? op.sourceId !== r.sourceId || op.targetId !== r.bodySiteId || op.actorId !== r.actorId || op.startedAt !== r.at : r.status !== 'completed') fail();
    }
    armedIds.add(r.caseId);
  }
  if ((raw.armedTargetId === null) !== (raw.armedCaseId === null)) fail();
  const armed = raw.armedResponses.filter(r => r.status === 'committed' && !r.operationId);
  if (armed.length > 1 || (raw.armedCaseId === null ? armed.length !== 0 : !armed.some(r => r.caseId === raw.armedCaseId && r.bodySiteId === raw.armedTargetId))) fail();
  validateResolvedHuntCore(raw, s);
  return structuredClone(raw);
}

function upgradeCommunityHuntingV1(raw, s) {
  const allowed = ['version', 'startedAt', 'serial', 'originBodySiteId', 'originCommunityId', 'legacyImported', 'communities', 'cases', 'spentKg', 'armedTargetId', 'armedCaseId', 'armedResponses'];
  if (Object.keys(raw).sort().join() !== allowed.sort().join() || !Array.isArray(raw.cases)) throw new Error('The legacy recurring-hunt owner does not reconcile.');
  const copy = structuredClone(raw); copy.version = 2;
  copy.archive = { avoidedCases: 0, spentKg: 0, capitalLostKg: 0, communities: {} }; copy.localEvidence = [];
  for (const c of copy.cases) {
    if (['sourceOwnerId', 'routePath', 'capitalKg', 'capitalState', 'capitalEndedAt', 'unavailableSeconds', 'blockedReason'].some(k => Object.hasOwn(c, k))) throw new Error('The legacy recurring case contains unsupported ownership fields.');
    c.sourceOwnerId = copy.communities.find(q => q.id === c.communityId)?.ownerId || at(s, c.communityId)?.owner || 'unknown'; c.routePath = pathTo(s, c.bodySiteId, c.communityId, c.communityId === copy.originCommunityId) || [];
    c.unavailableSeconds = 0; c.blockedReason = '';
    const capital = rows(c.actions).find(a => ['ambush', 'direct', 'web', 'lure', 'jaws'].includes(a.id));
    c.capitalKg = capital?.costKg || 0;
    c.capitalState = !capital ? 'none' : unfinished(c) ? c.method ? 'ready' : 'preparing' : ['captured', 'processed', 'incorporated', 'released'].includes(c.outcome) ? 'consumed' : 'lost';
    c.capitalEndedAt = ['consumed', 'lost'].includes(c.capitalState) ? c.choiceAt : null;
  }
  return copy;
}
