import { createHumanFront, restoreHumanFront, humanFrontTick, humanFrontView, humanFrontCanSpend, humanFrontStrategy } from './sustainable-human-front.js';
import { civicPowersProvisionalSite, civicPowersProvisionalAccess } from './civic-powers-access.js';
import { regionalCampaignScale, REGIONAL_SCALE_PROFILE } from './region-scale.js';
import { HUMAN_AGENDA_ACTORS as ACTORS, HUMAN_AGENDA_RULES as R, HUMAN_AGENDA_PLANS as PLANS, HUMAN_EVIDENCE_VOICES as VOICES } from './human-agendas-content.js';
import { WORLD_SITES } from './world-content.js';
import { civicPopulationAdmission, civicPopulationRouteReason } from './institutions.js';
import { marineRequiresPassage } from './hunger-marine.js';
export { HUMAN_AGENDA_ACTORS, HUMAN_AGENDA_RULES, HUMAN_AGENDA_PLANS } from './human-agendas-content.js';
const EPS = 1e-7;
const rows = x => Array.isArray(x) ? x : [];
const at = (s, id) => rows(s.sites).find(t => t.id === (id?.id || id));
const bank = (s, id) => s.campaign?.factions?.[id];
const now = s => s.elapsed || 0;
const finite = (n, max = 1e12) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
const good = (message = '', extra = {}) => ({ ok: true, message, ...extra });
const bad = message => ({ ok: false, message });
const activeContract = c => ['probation', 'cooperating'].includes(c.status);
const activePlan = p => ['preparing', 'ready', 'committed'].includes(p.status);
const liveOperation = o => ['moving', 'holding', 'fighting'].includes(o.status);
const occupation = (s, siteId) => rows(s.forces?.occupations).find(o => o.siteId === siteId);
const daughter = (s, siteId) => rows(s.campaign?.daughters).some(d => ['entrusted', 'independent'].includes(d.status) && (d.holdings || [d.siteId]).includes(siteId));
const civicOwner = (s, t) => bank(s, t?.owner) ? t.owner : occupation(s, t?.id)?.previousOwner || s.hungerSovereignty?.tributes?.[t?.id]?.civicId || null;
const current = (s, t) => t && t.act !== 5 && (t.act || 1) <= (s.campaign?.act || 1);
const civicSource = (s, actorId, t) => current(s, t) && t.owner === actorId && t.population > 0 && t.industry > 0 && t.administration !== 'rule' && !occupation(s, t.id) && !daughter(s, t.id);
const contractSource = (s, actorId, t) => civicSource(s,actorId,t) || t?.act===5 && civicPowersProvisionalSite(s,actorId,t) && civicPowersProvisionalAccess(s,actorId,t.id,'inspection');
const nativeProject = (s, id) => rows(s.institutions?.projects).find(p => p.id === id);
const planTerms = (kind, tier = null) => !PLANS[kind] ? null : { ...PLANS[kind], cost: PLANS[kind].cost * (tier || 1), duration: PLANS[kind].duration + (tier ? 30 * Math.ceil(Math.log2(tier)) : 0), capacity: kind === 'evacuate' ? Math.min(10000000, 100000 * (tier || 1)) : 0, ...(tier ? { regionalTier: tier } : {}) };
export const humanAgendaPlanTerms = p => planTerms(p?.kind,p?.regionalTier);
function newPlanTerms(s, kind, source, target = null) {
  const scale = kind === 'evacuate' && regionalCampaignScale(s, source);
  const tier = t => Math.max(1,Math.ceil(Math.sqrt(Math.max(0,t?.population||0)/1000000)));
  return planTerms(kind, scale?.scaled ? Math.min(tier(source), target ? tier(target) : tier(source)) : null);
}

const prunedInstitution = (s, id) => rows(s.institutions?.projects).length >= 320 && /^institution-[1-9]\d*$/.test(id) && Number(id.slice(12)) <= s.institutions.serial;
const prunedOperation = (s, id) => rows(s.forces?.operations).filter(o => !liveOperation(o)).length >= 40 && /^o[1-9]\d*$/.test(id) && Number(id.slice(1)) <= s.forces.serial;
const STORY_LIMIT = 128; // Source owner's durable promise bound; no second history grows here.
const STORY_VOICES = Object.freeze({
  'working-cooperation': 'The independent institution accepted cooperation only after its own paid, maintained inspections. The same people retain their rights and the record of earlier harm.',
  'support-kept': 'The named support actually remained paid through its review. This is evidence of kept work, not consent or forgiveness.',
  'support-broken': 'The named support undertaking ended without its promised operating care. We will require a new inspected local agreement.',
  'support-withdrawn': 'The support undertaking was explicitly withdrawn before fulfillment. Its earlier promise and our lost reliance remain recorded.'
});
const voice = kind => VOICES[kind] || STORY_VOICES[kind];
const brokenSupport = e => ['support-broken', 'support-withdrawn'].includes(e.kind);
const harmful = e => ['devouring', 'death', 'custody', 'ecological', 'military-threat'].includes(e.kind);
const planEvidence = (e, kind) => harmful(e) || ['support-broken', 'support-withdrawn', 'support-kept', 'working-cooperation'].includes(e.kind) && ['inspect', 'alternative', 'protect'].includes(kind);
const cooperationEvent = c => ({siteId:c.siteId,occurredAt:c.cooperationAt,kind:'working-cooperation',people:0,amount:c.requiredSeconds,source:{system:'human-cooperation',id:c.id,event:'cooperating'}});
const sourceKey = r => JSON.stringify([r.system, r.id, r.event]);
const lifeKey = e => JSON.stringify([e.sourceSystem, e.sourceId, e.eventId]);
const personalSource = e => ['incorporation', 'minds', 'swarm', 'swarm-raids', 'domains', 'dominion', 'campaign'].includes(e.sourceSystem);
const lifeKind = e => e.outcome === 'consumed' ? 'devouring' : ['destroyed', 'conversion-death'].includes(e.outcome) ? 'death' : e.outcome === 'converted-living' ? (e.coercive ? 'custody' : 'conversion') : 'displacement';
/** Consume the injected source owner's dated projection, then cross-check the
 * actual promise, decision receipt and native upkeep. Casualty references are
 * deliberately not copied: the life-account observer owns those exact deaths. */
function storySources(s, api = {}) {
  if (typeof api.livingEarthStoryCommitmentSources !== 'function') return null;
  const sources = api.livingEarthStoryCommitmentSources(s);
  if (!Array.isArray(sources) || sources.length > STORY_LIMIT) return [];
  const ids = new Set();
  return sources.filter(r => {
    if (!r || typeof r.id !== 'string' || !r.id || r.id.length > 330 || ids.has(r.id)) return false;
    ids.add(r.id);
    const p = rows(s.livingEarthStory?.promises).find(p => p.id === r.id);
    const record = rows(s.livingEarthStory?.records).find(q => q.sceneId === r.sceneId && q.receipt?.id === r.id);
    const target = rows(r.nativeFamily === 'cohort' ? s.hungerIncorporation?.batches : s.hungerServices?.jobs).find(t => t.id === r.nativeId);
    if (!p || !record || !target || !at(s, r.siteId) || !['cohort', 'service'].includes(r.nativeFamily) || p.type !== `support-${r.nativeFamily}` || !['fulfilled', 'breached', 'withdrawn'].includes(r.status)) return false;
    if (['sceneId', 'siteId', 'nativeFamily', 'nativeId', 'status', 'createdAt', 'reviewAt', 'baselinePaid', 'requiredPaid', 'paidObserved', 'reason'].some(k => r[k] !== p[k]) || r.occurredAt !== p.endedAt) return false;
    const receipt = record.receipt;
    if (receipt.family !== 'support-promise' || receipt.siteId !== r.siteId || receipt.kind !== p.type || receipt.startedAt !== r.createdAt || receipt.paid !== 0 || receipt.baseline !== r.baselinePaid || receipt.target !== r.requiredPaid) return false;
    if (!['createdAt', 'occurredAt', 'reviewAt', 'baselinePaid', 'requiredPaid', 'paidObserved'].every(k => finite(r[k])) || r.reviewAt !== r.createdAt + 120 || r.occurredAt < r.createdAt || r.occurredAt > now(s) || !(r.requiredPaid > 0) || r.paidObserved < r.baselinePaid || !finite(target.paidUpkeep) || r.paidObserved > target.paidUpkeep + EPS) return false;
    if (r.status === 'fulfilled' && (r.occurredAt < r.reviewAt || r.paidObserved + EPS < r.baselinePaid + r.requiredPaid)) return false;
    return true;
  });
}
function storyCursor(s, api) {
  const sources = storySources(s, api);
  return sources === null ? null : { startedAt: now(s), seen: sources.map(r => ({ id: r.id, status: r.status, at: r.occurredAt, observedAt: null })) };
}
function storyEvent(r) { return { siteId: r.siteId, occurredAt: r.occurredAt, kind: r.status === 'fulfilled' ? 'support-kept' : r.status === 'breached' ? 'support-broken' : 'support-withdrawn', people: 0, amount: r.paidObserved - r.baselinePaid, source: { system: 'story-commitment', id: r.id, event: r.status } }; }
function observeStory(s, api) {
  const m = s.humanAgendas, sources = storySources(s, api); if (sources === null) return;
  if (m.cursors.story === null || m.cursors.story === undefined) { m.cursors.story = storyCursor(s, api); return; }
  for (const r of sources) {
    if (m.cursors.story.seen.some(q => q.id === r.id) || m.cursors.story.seen.length >= STORY_LIMIT) continue;
    m.cursors.story.seen.push({ id: r.id, status: r.status, at: r.occurredAt, observedAt: now(s) });
    if (r.occurredAt >= m.cursors.story.startedAt) appendEvidence(s, storyEvent(r), api);
  }
}
function cursors(s, api) {
  return { story: storyCursor(s, api), life: rows(s.lifeAccount?.receipts).length, incorporation: rows(s.hungerIncorporation?.jobs).length,
    minds: Object.fromEntries(rows(s.hungerMinds?.people).map(p => [p.id, rows(p.entries).length])),
    domains: Object.fromEntries(rows(s.lifeAccount?.domainLosses).map(r => [r.sourceId, r.endLoss])),
    releases: Object.fromEntries(rows(s.hungerIncorporation?.batches).filter(b => b.releasedAt !== null && b.releasedAt !== undefined).map(b => [b.id, b.releasedAt])),
    responses: Object.fromEntries(rows(s.hungerResponse?.reports).filter(r => r.observedAt !== null && r.observedAt !== undefined).map(r => [`${r.actorId}:${r.siteId}`, r.observedAt])) };
}
export function createHumanAgendas(s = {}, api = {}) { return { front:createHumanFront(s), version: 1, createdAt: now(s), lastTickAt: now(s), nextDecisionAt: now(s) + R.decisionInterval, serial: 0, cursors: cursors(s, api), evidence: [], contracts: [], plans: [], planArchive: [], history: [] }; }
function log(s, kind, actorId, siteId, text, api = {}) {
  const m = s.humanAgendas; m.history.push({ at: now(s), kind, actorId, siteId, text }); m.history = m.history.slice(-R.historyLimit);
  if (at(s, siteId)?.discovered) api.note?.(s, text, kind === 'breach' ? 'warning' : 'story');
}
/** Civic witnesses can see their own occupied community. Plans cannot spend
 * from an occupied community as though its civil institutions were free. */
export function humanAgendaObserver(s, actorId, siteId) {
  const target = at(s, siteId); if (!ACTORS[actorId] || !(current(s, target)||contractSource(s,actorId,target))) return null;
  if (civicOwner(s, target) === actorId && target.population > 0) return target;
  if (target.organs?.veil > 0) return null;
  return rows(s.sites).find(t => civicSource(s, actorId, t) && rows(t.neighbors).includes(siteId)) || null;
}
function resolveLife(s, e) {
  if (!personalSource(e)) return null;
  const siteId = e.siteId || rows(s.hungerDomains?.jobs).find(j => j.id === e.sourceId && j.domainId === e.domainId)?.siteId;
  if (!at(s, siteId)) return null;
  return { siteId, occurredAt: e.at, kind: lifeKind(e), people: e.people, amount: 0, source: { system: 'life', id: `${e.sourceSystem}:${e.sourceId}`, event: e.eventId } };
}
function breachContracts(s, e, api = {}, observedAt = e.observedAt) {
  if (!harmful(e) && !brokenSupport(e)) return;
  for (const c of s.humanAgendas.contracts.filter(c => c.actorId === e.actorId && activeContract(c) && observedAt >= c.openedAt && (!brokenSupport(e) || c.siteId === e.siteId))) {
    if (brokenSupport(e)) {
      c.status = 'breached'; c.endedAt = observedAt; c.breachEvidenceId = e.id; c.breachObservedAt = observedAt; c.reason = 'The witnessed local support undertaking failed. Establish a new safeguard and earn fresh paid inspection before relying on cooperation again.';
      log(s, 'breach', c.actorId, c.siteId, `${ACTORS[c.actorId].name} ends this local safeguard after the ${e.source.event} support undertaking. Its paid record remains; renewed cooperation requires a new inspected agreement.`, api); continue;
    }
    c.status = 'breached'; c.endedAt = observedAt; c.breachEvidenceId = e.id; c.breachObservedAt = observedAt; c.reason = 'A new witnessed harm broke the public restraint promise.';
    log(s, 'breach', c.actorId, c.siteId, `${ACTORS[c.actorId].name} ends the safeguard after ${e.kind} at ${at(s, e.siteId).name || e.siteId}. Earlier inspection, loss and consent records remain.`, api);
  }
}
function appendEvidence(s, event, api = {}, specificActor = null) {
  const m = s.humanAgendas; if (!m || !event || event.occurredAt < m.createdAt || event.occurredAt > now(s)) return;
  for (const actorId of specificActor ? [specificActor] : Object.keys(ACTORS)) {
    if (!bank(s, actorId) || m.evidence.some(e => e.actorId === actorId && sourceKey(e.source) === sourceKey(event.source))) continue;
    const witness = humanAgendaObserver(s, actorId, event.siteId); if (!witness || m.evidence.length >= R.evidenceLimit) continue;
    const e = { id: `human-${++m.serial}`, actorId, witnessId: witness.id, observedAt: now(s), ...structuredClone(event) }; m.evidence.push(e);
    if (!rows(bank(s, actorId).knownSites).includes(e.siteId)) { bank(s, actorId).knownSites ||= []; bank(s, actorId).knownSites.push(e.siteId); }
    breachContracts(s, e, api);
  }
}
/** A native domain source may report casualties every quarter-second. Keep one
 * exact observed total per actor/source, with bounded first/latest references.
 * Unobserved cursor gaps are excluded from people, never silently witnessed. */
function observeSeries(s, event, startCursor, endCursor, api = {}, specificActor = null) {
  const m = s.humanAgendas;
  for (const actorId of specificActor ? [specificActor] : Object.keys(ACTORS)) {
    if (!bank(s, actorId)) continue;
    const witness = humanAgendaObserver(s, actorId, event.siteId); if (!witness) continue;
    const e = m.evidence.find(e => e.actorId === actorId && sourceKey(e.source) === sourceKey(event.source));
    if (!e) appendEvidence(s, { ...event, series: { startCursor, endCursor, lastAt: event.occurredAt, lastObservedAt: now(s), lastWitnessId: witness.id, observations: 1 } }, api, actorId);
    else {
      if (!e.series || endCursor <= e.series.endCursor) continue;
      e.people += event.people; e.amount = event.amount;
      Object.assign(e.series, { endCursor, lastAt: event.occurredAt, lastObservedAt: now(s), lastWitnessId: witness.id, observations: e.series.observations + 1 });
      breachContracts(s, e, api, now(s));
    }
  }
}
/** Optional immediate hook, called only after the authoritative recorder has
 * committed. Tick observation also consumes new receipts, exactly once. */
export function recordHumanAgendaOutcome(s, e, api = {}) {
  if (!s.humanAgendas) return bad('Initialize prospective human observation first.');
  const found = rows(s.lifeAccount?.receipts).findIndex(r => lifeKey(r) === lifeKey(e));
  if (found < s.humanAgendas.cursors.life || found < 0) return bad('Only a new committed source receipt may be witnessed.');
  const actual = s.lifeAccount.receipts[found];
  if (Object.keys(actual).some(k => actual[k] !== e[k])) return bad('The event differs from its authoritative receipt.');
  appendEvidence(s, resolveLife(s, actual), api); return good();
}
function mindEvent(s, p, e) {
  let kind = null, siteId = p.originId || p.siteId;
  if (e.id === 'terms' && (p.mode === 'compelled' || p.mode === 'released')) kind = 'custody';
  if (e.id === 'release') { kind = 'release'; const moved = rows(s.hungerMinds?.jobs).find(j => j.personId === p.id && j.kind === 'transfer' && j.status === 'complete' && j.endedAt <= e.time); siteId = moved?.targetId || siteId; }
  if (e.id === 'transfer') { kind = 'displacement'; siteId = rows(s.hungerMinds?.jobs).find(j => j.id === e.evidenceId)?.siteId || siteId; }
  return kind ? { siteId, occurredAt: e.time, kind, people: kind === 'displacement' ? 2 : 1, amount: 0, source: { system: 'mind', id: p.id, event: e.id } } : null;
}
/** Paid hostile formations become threats only to actual local witnesses.
 * New campaign baselines exclude pre-expansion operations and create no loss. */
function operationThreat(o) {
  return o?.actorId === 'player' && ['secure','sever','organ','contest'].includes(o.kind) && o.initialSupport > 0 && o.initialCapital > 0
    ? {siteId:o.targetId, occurredAt:o.startedAt, kind:'military-threat', people:0, amount:o.initialSupport, source:{system:'operation', id:o.id, event:'paid-hostile-deployment'}} : null;
}
export function observeHumanAgendas(s, api = {}) {
  const m = s.humanAgendas; if (!m) return;
  observeStory(s, api);
  for(const actorId of Object.keys(ACTORS))for(const o of api.swarmRaidObserveCustody?.(s,actorId)||[]){if(o.actorId!==actorId)continue;appendEvidence(s,{siteId:o.siteId,occurredAt:o.at,kind:'custody',people:o.people,amount:0,source:{system:'swarm-raid',id:o.raidId,event:`observed:${o.id}`}},api,actorId);}
  if (s.earthPolitics) {
    // Build a source-key set once per observation pass. Retained source history
    // can be large; do not scan every old receipt for every active formation.
    const seen=new Set(m.evidence.filter(e=>e.source?.system==='operation').map(e=>`${e.actorId}:${e.source.id}`));
    for(const o of rows(s.forces?.operations)) {
      if(o.startedAt<s.earthPolitics.createdAt||Number(o.id.slice(1))<=(s.earthPolitics.operationBaselineSerial??0)||!liveOperation(o))continue;
      const threat=operationThreat(o);if(!threat)continue;
      for(const id of Object.keys(ACTORS))if(!seen.has(`${id}:${o.id}`))appendEvidence(s,threat,api,id);
    }
  }
  const receipts = rows(s.lifeAccount?.receipts);
  for (const e of receipts.slice(m.cursors.life)) appendEvidence(s, resolveLife(s, e), api);
  m.cursors.life = receipts.length;
  for (const a of rows(s.lifeAccount?.domainLosses)) {
    const prior = m.cursors.domains[a.sourceId] ?? a.startLoss;
    if (a.endLoss > prior && a.lastAt >= m.createdAt) {
      const event = resolveLife(s, { ...a, at: a.lastAt, eventId: 'witnessed-range', people: a.endLoss - prior });
      if (event) observeSeries(s, { ...event, source: { system: 'domain', id: a.sourceId, event: 'witnessed-range' } }, prior, a.endLoss, api);
    }
    m.cursors.domains[a.sourceId] = a.endLoss;
  }
  const jobs = rows(s.hungerIncorporation?.jobs);
  for (const j of jobs.slice(m.cursors.incorporation)) if (j.kind === 'incorporate' && j.coercive) appendEvidence(s, { siteId: j.siteId, occurredAt: j.startedAt, kind: 'custody', people: j.count, amount: 0, source: { system: 'incorporation', id: j.id, event: 'forced-commitment' } }, api);
  m.cursors.incorporation = jobs.length;
  for (const p of rows(s.hungerMinds?.people)) { for (const e of rows(p.entries).slice(m.cursors.minds[p.id] || 0)) appendEvidence(s, mindEvent(s, p, e), api); m.cursors.minds[p.id] = rows(p.entries).length; }
  for (const b of rows(s.hungerIncorporation?.batches)) if (b.releasedAt !== null && b.releasedAt !== undefined && !Object.hasOwn(m.cursors.releases, b.id)) {
    appendEvidence(s, { siteId: b.releaseSiteId || b.siteId, occurredAt: b.releasedAt, kind: 'release', people: b.count, amount: 0, source: { system: 'incorporation', id: b.id, event: 'release' } }, api); m.cursors.releases[b.id] = b.releasedAt;
  }
  for (const r of rows(s.hungerResponse?.reports)) {
    if (r.observedAt === null || r.observedAt === undefined || !r.evidence) continue;
    const key = `${r.actorId}:${r.siteId}`, previous = m.cursors.responses[key] ?? -1;
    if (r.observedAt > previous && r.observedAt >= m.createdAt && (r.evidence.permanentLoss > .02 || r.evidence.destructiveStock > 0 || r.evidence.convertedStock > 0)) {
      // Only this institution receives its own paid report, and only changed
      // material quantities become new harms; repeated reporting is not harm.
      const last = m.evidence.filter(e => e.actorId === r.actorId && e.siteId === r.siteId && e.source.system === 'response').at(-1);
      const amount = (r.evidence.destructiveStock || 0) + (r.evidence.convertedStock || 0) + (r.evidence.permanentLoss || 0);
      if (!last || amount > last.amount + EPS) observeSeries(s, { siteId: r.siteId, occurredAt: r.observedAt, kind: 'ecological', people: 0, amount, source: { system: 'response', id: key, event: 'observed-loss' } }, amount, amount, api, r.actorId);
    }
    m.cursors.responses[key] = r.observedAt;
  }
}
function pay(s, actorId, amount) { const f = bank(s, actorId); if (!f || !finite(amount) || f.biomass + EPS < amount) return false; f.biomass = Math.max(0, f.biomass - amount); f.spent = (f.spent || 0) + amount; return true; }
function sourceReason(s, t, api = {}) {
  return !t?.owned || !t.discovered || t.ruined || !(t.health > 0) || t.owner === 'sibling' || daughter(s, t.id) ? 'Use an existing, surviving local body under your command.' : api.authorityReason?.(s, t) || '';
}
function custodyAt(s, siteId) {
  return rows(s.swarmRaids?.records).some(r=>r.remaining>0&&r.location?.kind==='site'&&r.location.siteId===siteId&&r.status!=='rescuing') || rows(s.hungerIncorporation?.batches).some(b => b.siteId === siteId && b.coercive && ['supported', 'suspended'].includes(b.status) && b.count > 0) || rows(s.hungerMinds?.people).some(p => p.siteId === siteId && p.mode === 'compelled' && p.status !== 'lost');
}
function pendingHarm(s, siteId) {
  return rows(s.swarmRaids?.records).some(r=>r.targetId===siteId&&r.status==='deploying'||r.remaining>0&&r.location?.kind==='site'&&r.location.siteId===siteId&&['processing','field-processing'].includes(r.status)) || rows(s.hungerIncorporation?.jobs).some(j => j.siteId === siteId && j.status === 'building' && (j.kind === 'feed' || j.kind === 'incorporate' && j.coercive)) ||
    rows(s.hungerMinds?.people).some(p => p.siteId === siteId && p.mode === 'compelled' && p.status === 'building') ||
    rows(s.hungerSwarm?.jobs).some(j => j.siteId === siteId && ['harvest', 'convert', 'assimilate', 'breach'].includes(j.kind) && j.status === 'building') ||
    rows(s.hungerDomains?.jobs).some(j => j.siteId === siteId && ['harvest', 'convert'].includes(j.mode) && ['survey', 'foothold', 'working', 'returning'].includes(j.status)) ||
    rows(s.dominion?.jobs).some(j => j.siteId === siteId && ['consume', 'appropriate'].includes(j.kind)) ||
    siteId === 'metropolis' && rows(s.projects).some(j => j.kind === 'city' && ['consumed', 'claimed'].includes(j.target)) ||
    rows(s.forces?.operations).some(o => o.actorId === 'player' && o.targetId === siteId && ['secure', 'seize', 'contest'].includes(o.kind) && liveOperation(o));
}
function independentAsset(s, actorId, siteId, id) {
  return rows(s.institutions?.projects).find(p => (!id || p.id === id) && p.actorId === actorId && p.siteId === siteId && p.status === 'active' && p.arrears === 0 && p.upkeepPaid > 0 && p.uptime > 0 && p.paid?.institution > 0 && ['protected_refuge', 'orbital_guard', 'civic_utilities', 'alternative_factory', 'ecology_restoration', 'independent_habitat'].includes(p.kind)) || null;
}
function observedHarm(s, actorId) { return rows(s.humanAgendas?.evidence).filter(e => e.actorId === actorId && ['death', 'devouring', 'custody'].includes(e.kind)); }
function freedomReason(s, actorId) {
  for (const e of observedHarm(s, actorId).filter(e => e.kind === 'custody')) {
    if(e.source.system==='swarm-raid'&&rows(s.swarmRaids?.records).some(r=>r.id===e.source.id&&r.remaining>0&&r.status!=='rescuing'))return 'Return the known surviving captives to an independent civic home before asking for renewed trust.';
    const sourceId = e.source.system === 'life' && e.source.id.startsWith('incorporation:') ? e.source.id.slice(14) : e.source.id;
    const job = rows(s.hungerIncorporation?.jobs).find(j => j.id === sourceId), b = rows(s.hungerIncorporation?.batches).find(b => b.sourceJobId === sourceId);
    if (job?.status === 'building' && job.coercive || b && ['supported', 'suspended'].includes(b.status) && (b.coercive || !civicSource(s, actorId, at(s, b.siteId)))) return 'End known compulsory custody and restore the surviving people’s actual independent civic home or paid route out; a release label inside an occupation is insufficient.';
    const mind = rows(s.hungerMinds?.people).find(p => p.id === sourceId);
    if (mind && mind.status !== 'lost' && (mind.mode === 'compelled' || mind.mode === 'released' && !civicSource(s, actorId, at(s, mind.siteId)))) return 'The known living individual needs actual freedom under independent civic authority, not a nominal release inside an occupied body.';
  }
  return '';
}
export function humanAgendaRestitutionEvidence(s, actorId, api = {}) {
  const harm = observedHarm(s, actorId); if (!harm.length) return { required: false, proof: null, reason: '' };
  const after = Math.max(...harm.map(e => e.series?.lastAt ?? e.occurredAt));
  const known = new Set(harm.map(e => e.siteId));
  // A new independently owned refuge/service is a material new limit on
  // dependence. An old asset, a gift, or a joint sponsorship toggle is not.
  const asset = rows(s.institutions?.projects).find(p => p.actorId === actorId && !p.joint && p.startedAt > after && p.uptime >= 60 && independentAsset(s, actorId, p.siteId, p.id) && civicSource(s, actorId, at(s, p.siteId)) && [...known].some(id => id === p.siteId || rows(at(s, p.siteId).neighbors).includes(id)));
  if (asset) return { required: true, proof: { system: 'institution', id: asset.id, at: asset.startedAt, siteId: asset.siteId, amount: asset.paid.institution }, reason: '' };
  const convoy = rows(s.hungerResponse?.convoys).find(p => p.actorId === actorId && p.startedAt > after && p.status === 'completed' && p.moved > 0 && p.cost > 0 && (known.has(p.sourceId) || rows(at(s, p.sourceId).neighbors).some(id => known.has(id))));
  if (convoy) return { required: true, proof: { system: 'response-convoy', id: convoy.id, at: convoy.endedAt, siteId: convoy.sourceId, amount: convoy.moved }, reason: '' };
  const evacuation = rows(s.institutions?.projects).find(p => p.actorId === actorId && ['evacuation', 'shelter_evacuation'].includes(p.kind) && p.startedAt > after && p.status === 'completed' && p.movedPopulation > 0 && p.paid?.institution > 0 && (known.has(p.siteId) || rows(at(s, p.siteId).neighbors).some(id => known.has(id))));
  if (evacuation) return { required: true, proof: { system: 'institution', id: evacuation.id, at: evacuation.endedAt, siteId: evacuation.siteId, amount: evacuation.movedPopulation }, reason: '' };
  const plan = rows(s.humanAgendas?.plans).find(p => p.actorId === actorId && p.kind === 'evacuate' && p.startedAt > after && p.status === 'completed' && p.movedPopulation > 0 && (known.has(p.sourceId) || rows(at(s, p.sourceId).neighbors).some(id => known.has(id))));
  if (plan) return { required: true, proof: { system: 'human-convoy', id: plan.id, at: plan.endedAt, siteId: plan.sourceId, amount: plan.movedPopulation }, reason: '' };
  const cohortMove = rows(s.hungerIncorporation?.jobs).find(j => j.kind === 'evacuate' && j.status === 'complete' && j.startedAt > after && j.count > 0 && j.cost > 0 && (known.has(j.siteId) || rows(at(s, j.siteId).neighbors).some(id => known.has(id))) && rows(s.hungerIncorporation?.batches).some(b => b.id === j.batchId && !b.coercive && civicSource(s, actorId, at(s, b.siteId))));
  if (cohortMove) return { required: true, proof: { system: 'incorporation-evacuation', id: cohortMove.id, at: cohortMove.endedAt, siteId: cohortMove.siteId, amount: cohortMove.count }, reason: '' };
  const mindMove = rows(s.hungerMinds?.jobs).find(j => j.kind === 'transfer' && j.status === 'complete' && j.startedAt > after && j.cost > 0 && (known.has(j.siteId) || rows(at(s, j.siteId).neighbors).some(id => known.has(id))) && rows(s.hungerMinds?.people).some(p => p.id === j.personId && p.mode !== 'compelled' && civicSource(s, actorId, at(s, p.siteId))));
  if (mindMove) return { required: true, proof: { system: 'mind-transfer', id: mindMove.id, at: mindMove.endedAt, siteId: mindMove.siteId, amount: 2 }, reason: '' };
  return { required: true, proof: null, reason: 'Provide a new independently funded and maintained local refuge or service, or complete an actual paid civilian evacuation after the witnessed harm. Gifts and elapsed time alone cannot establish restitution.' };
}
function conditionReason(s, c, api = {}, opening = false) {
  const t = at(s, c.siteId);
  if (rows(s.humanAgendas?.evidence).length >= R.evidenceLimit) return 'The bounded witness record is full; new cooperation cannot be certified safely.';
  if (!contractSource(s, c.actorId, t)) return 'This safeguard needs surviving, independent civic authority and functioning local industry.';
  if (!s.discoveries?.includes('language')) return 'Establish actual communication before negotiating public rights.';
  if (s.livingPlanet?.regions?.[c.siteId]?.policy === 'strip') return 'End the current destructive overdraw policy before promising restraint.';
  if (custodyAt(s, c.siteId)) return 'End compulsory living custody here before asking for public trust.';
  if (pendingHarm(s, c.siteId)) return 'Cancel already committed destructive or coercive work before promising restraint.';
  if (!independentAsset(s, c.actorId, c.siteId, c.institutionId)) return 'Maintain the named paid independent civic asset, its upkeep and its right to refuse.';
  if (!humanAgendaObserver(s, c.actorId, c.siteId)) return 'The institution cannot currently inspect this place.';
  const freedom = freedomReason(s, c.actorId); if (freedom) return freedom;
  if (!opening && observedHarm(s, c.actorId).length) {
    if (!evacuationTarget(s, c.actorId, t, api)) return 'Keep a real safe route to another independent civic home open; dependence without an exit cannot earn this agreement.';
    const restitution = humanAgendaRestitutionEvidence(s, c.actorId, api); if (restitution.reason) return restitution.reason;
  }
  const world = api.livingPlanetEvidence?.(s, c.siteId, { actorId: c.actorId });
  if (world && Number.isFinite(world.shortage) && world.shortage > .5) return 'Severe observed shortages must be relieved before this institution can certify safe cooperation.';
  return '';
}
function requiredSeconds(s, actorId, openedAt = Infinity, beforeSerial = Infinity) {
  const es = rows(s.humanAgendas?.evidence).filter(e => e.actorId === actorId && e.observedAt <= openedAt && Number(e.id.slice(6)) < beforeSerial);
  return ACTORS[actorId].restraintSeconds + (es.some(e => ['devouring', 'death'].includes(e.kind)) ? R.atrocityRestitutionSeconds : 0) + (es.some(e => e.kind === 'custody') ? R.coercionRestitutionSeconds : 0);
}
function contractOpenReason(s, p, api = {}) {
  if (!ACTORS[p.actorId] || !bank(s, p.actorId)) return 'Choose an existing human institution.';
  if (s.humanAgendas.contracts.length >= R.contractLimit) return 'The bounded public safeguard record is full.';
  if (s.humanAgendas.contracts.some(c => c.actorId === p.actorId && c.siteId === p.siteId && activeContract(c))) return 'A live safeguard already covers this institution and place.';
  const t = at(s, p.siteId), source = at(s, p.sourceId || p.siteId), asset = independentAsset(s, p.actorId, p.siteId, p.institutionId);
  const why = conditionReason(s, { ...p, institutionId: asset?.id }, api, true); if (why) return why;
  if (!source || source.id !== t.id && !rows(source.neighbors).includes(t.id)) return 'Fund this agreement from a real local or neighboring body.';
  const authority = sourceReason(s, source, api); if (authority) return authority;
  if (source.biomass < R.contractCost) return `Keep ${R.contractCost} biomass in the named body for the public interface and records.`;
  if (bank(s, p.actorId).biomass < R.firstInspectionCost) return `The institution needs ${R.firstInspectionCost} from its own treasury for independent inspection.`;
  return '';
}
function contractReason(s, action, p, api) {
  if (action === 'life-human-contract-open') return contractOpenReason(s, p, api);
  const c = s.humanAgendas.contracts.find(c => c.id === p.id); if (!c) return 'Choose an existing public safeguard.';
  if (action === 'life-human-contract-close') return activeContract(c) ? '' : 'This safeguard has already ended.';
  if (!activeContract(c)) return 'This safeguard has ended. Its earlier evidence remains in the record.';
  const why = conditionReason(s, c, api); if (why) return why;
  if (action === 'life-human-contract-cooperate') return c.status === 'cooperating' ? 'This exact local cooperation is already agreed.' : c.verifiedSeconds + EPS < c.requiredSeconds ? `Keep the safeguards, independent support and right to leave working through ${Math.ceil(c.requiredSeconds - c.verifiedSeconds)} more seconds of paid verification.` : c.lastInspectedAt !== now(s) ? 'Wait for a current paid independent inspection.' : '';
  if (action === 'life-human-contract-support') {
    if (c.status !== 'cooperating') return 'Earn and explicitly accept the scoped cooperation agreement first.';
    if (!humanAgendaAccess(s, c.actorId, c.siteId)) return 'Restore the currently inspected cooperation agreement.';
    if (s.humanAgendas.contracts.some(q => q.actorId === c.actorId && q.siteId === c.siteId && q.supportTransferred > 0)) return 'This institution has already provided its one bounded local support allocation.';
    const authority = sourceReason(s, at(s, c.sourceId), api); if (authority) return authority;
    if (bank(s, c.actorId).biomass < R.supportLimit) return `The existing civic treasury needs ${R.supportLimit} biomass; cooperation cannot create it.`;
    return '';
  }
  return 'Choose a supported public safeguard decision.';
}
export function humanAgendasActionReason(s, action, p = {}, api = {}) {
  if (!s.humanAgendas) return 'Prospective human observation is unavailable.';
  if (s.ending || s.event || s.lifeStory?.pending) return 'Resolve the current moment first.';
  return action === 'life-human-plan-start' ? planReason(s, p, api) : contractReason(s, action, p, api);
}
export function humanAgendasAction(s, action, p = {}, api = {}) {
  if (typeof action !== 'string' || !action.startsWith('life-human-')) return null;
  const why = humanAgendasActionReason(s, action, p, api); if (why) return bad(why);
  const m = s.humanAgendas;
  if (action === 'life-human-plan-start') return startPlan(s, p, api);
  if (action === 'life-human-contract-open') {
    const source = at(s, p.sourceId || p.siteId), asset = independentAsset(s, p.actorId, p.siteId, p.institutionId);
    source.biomass -= R.contractCost; s.stats.spent += R.contractCost; pay(s, p.actorId, R.firstInspectionCost);
    const c = { id: `human-${++m.serial}`, actorId: p.actorId, siteId: p.siteId, sourceId: source.id, institutionId: asset.id, openedAt: now(s), harmBaselineAt: observedHarm(s, p.actorId).length ? Math.max(...observedHarm(s, p.actorId).map(e => e.series?.lastAt ?? e.occurredAt)) : null, endedAt: null, status: 'probation', playerPaid: R.contractCost, inspectionPaid: R.firstInspectionCost, verifiedSeconds: 0, requiredSeconds: requiredSeconds(s, p.actorId), nativeUptimeAtOpen: asset.uptime, lastNativeUptime: asset.uptime, lastInspectedAt: null, cooperationAt: null, supportTransferred: 0, supportAt: null, breachEvidenceId: null, breachObservedAt: null, reason: '', proof: [] };
    m.contracts.push(c); log(s, 'safeguard', c.actorId, c.siteId, `${ACTORS[c.actorId].name} records enforceable local safeguards: inspection, independent civic ownership, no civilian feeding, no compulsory custody and no destructive frontier through this place. ${c.requiredSeconds} seconds of paid evidence are required.`, api); return good('The safeguard is binding; trust still has to be earned.', { contractId: c.id });
  }
  const c = m.contracts.find(c => c.id === p.id);
  if (action === 'life-human-contract-close') { c.status = 'closed'; c.endedAt = now(s); c.reason = 'The organism publicly ended this safeguard and its scoped cooperation.'; log(s, 'withdrawal', c.actorId, c.siteId, c.reason + ' Prior losses, inspections and assistance remain recorded.', api); }
  if (action === 'life-human-contract-cooperate') { c.status = 'cooperating'; c.cooperationAt = now(s); appendEvidence(s,cooperationEvent(c),api,c.actorId); log(s, 'cooperation', c.actorId, c.siteId, `${ACTORS[c.actorId].name} accepts ${humanAgendaReputation(s, c.actorId).cooperationKind} and now permits local works at ${at(s, c.siteId).name || c.siteId} under this named, inspected contract. This is no grant of sovereign ownership or permission to command its people.`, api); }
  if (action === 'life-human-contract-support') { pay(s, c.actorId, R.supportLimit); at(s, c.sourceId).biomass += R.supportLimit; s.stats.gathered += R.supportLimit; s.totalGathered = (s.totalGathered || 0) + R.supportLimit; c.supportTransferred = R.supportLimit; c.supportAt = now(s); log(s, 'support', c.actorId, c.siteId, `${R.supportLimit} actual biomass leaves the civic treasury for the named supporting body. The bounded assistance does not erase earlier deaths or custody.`, api); }
  return good();
}
function contractTick(s, c, dt, api) {
  if (!activeContract(c)) return;
  const asset = nativeProject(s, c.institutionId), why = conditionReason(s, c, api);
  const availableUptime = Math.max(0, (asset?.uptime || 0) - c.lastNativeUptime); c.lastNativeUptime = Math.max(c.lastNativeUptime, asset?.uptime || 0);
  if (why) { c.reason = why; return; }
  const seconds = Math.min(dt, availableUptime); if (!(seconds > 0)) { c.reason = 'Waiting for actual maintained civic operating time.'; return; }
  if (!pay(s, c.actorId, seconds * R.inspectionRate)) { c.reason = 'The existing civic treasury cannot pay this independent inspection interval.'; return; }
  c.reason = ''; c.inspectionPaid += seconds * R.inspectionRate; c.lastInspectedAt = now(s);
  const earned = Math.min(seconds, c.requiredSeconds - c.verifiedSeconds); c.verifiedSeconds += earned;
  const restitution = humanAgendaRestitutionEvidence(s, c.actorId, api).proof, exitId = restitution ? evacuationTarget(s, c.actorId, at(s, c.siteId), api)?.id || null : null;
  // Merge contiguous paid intervals; each interval is bounded by native uptime.
  const last = c.proof.at(-1);
  if (earned > 0) {
    if (last && last.exitId === exitId && JSON.stringify(last.restitution) === JSON.stringify(restitution) && Math.abs(last.endedAt - (now(s) - seconds)) < EPS) { last.endedAt = now(s); last.seconds += earned; last.paid += seconds * R.inspectionRate; }
    else if (c.proof.length < 128) c.proof.push({ startedAt: now(s) - seconds, endedAt: now(s), seconds: earned, paid: seconds * R.inspectionRate, restitution: structuredClone(restitution), exitId });
    else { c.verifiedSeconds -= earned; c.reason = 'The bounded inspection proof record is full; earlier evidence is retained.'; }
  }
}
export function humanAgendaAccess(s, actorId, siteId, purpose = 'local-works') {
  if (purpose !== 'local-works') return null;
  const c = rows(s.humanAgendas?.contracts).find(c => c.actorId === actorId && c.siteId === siteId && c.status === 'cooperating');
  if (!c || c.reason || c.lastInspectedAt === null || now(s) - c.lastInspectedAt > 1 || conditionReason(s, c)) return null;
  return { id: c.id, actorId, siteId, purpose, rights: { access: true, localWorks: true, sovereignty: false, custody: false }, verifiedSeconds: c.verifiedSeconds };
}
/** This gate is intentionally about new explicit public promises. An old saved
 * treaty never becomes invalid because a new module has no witness history. */
export function humanAgendaDecisionReason(s, action, p = {}) {
  let siteId = p.siteId || p.targetId || s.selectedSite;
  const mind = rows(s.hungerMinds?.people).find(r => r.id === p.id);
  if (action.startsWith('life-world-mind-')) siteId = action.endsWith('-preserve') ? rows(s.evolutionSociety?.households).find(h => h.id === p.householdId)?.siteId : mind?.siteId;
  if (action === 'institution-withdraw') siteId = nativeProject(s, p.id)?.siteId;
  if (action === 'operation') siteId = p.siteId || p.targetId;
  if (action === 'choice' && s.event?.id === 'city_crisis') siteId = 'metropolis';
  const dangerous = ['life-incorporation-feed', 'dominion-consume', 'dominion-appropriate', 'life-hunger-swarm-harvest', 'life-hunger-swarm-convert', 'life-hunger-swarm-assimilate', 'life-world-mind-end', 'strip', 'strip-harvest', 'mobility-strip', 'life-hunger-swarm-breach'].includes(action) ||
    action === 'life-incorporation-incorporate' && p.mode === 'forced' || action === 'life-world-mind-preserve' && p.mode === 'compelled' ||
    action === 'life-hunger-domain-start' && ['harvest', 'convert'].includes(p.mode) || action === 'operation' && ['secure', 'seize', 'contest'].includes(p.kind || p.id) ||
    action === 'choice' && s.event?.id === 'city_crisis' && ['consume', 'claim'].includes(p.id) ||
    action === 'life-planet-policy' && p.policy === 'strip' ||
    action === 'dominion-terms' && (p.terms?.autonomy || p.autonomy) === 'command' || action === 'institution-withdraw';
  if (!dangerous) return '';
  const c = rows(s.humanAgendas?.contracts).find(c => c.siteId === siteId && activeContract(c));
  return c ? `The public safeguard at ${at(s, siteId)?.name || siteId} prohibits this action. End that named safeguard openly before withdrawing its protections.` : '';
}
function fighting(s, actorId, siteId) { return rows(s.forces?.operations).some(o => ['fighting','holding'].includes(o.status) && o.actorId !== actorId && o.kind !== 'defend' && o.targetId === siteId); }
function evacuationTarget(s, actorId, source, api = {}) {
  return rows(s.sites).filter(t => source && t.id !== source.id && civicSource(s, t.owner, t) && !civicPopulationRouteReason(s, source, t, api, { nativeSystem: 'human-agendas' }) && !fighting(s, t.owner, t.id) && (!t.owned || t.health >= .75)).sort((a, b) => a.population - b.population || a.id.localeCompare(b.id))[0] || null;
}
function planSource(s, actorId, siteId, requestedId) {
  return rows(s.sites).filter(t => (!requestedId || t.id === requestedId) && civicSource(s, actorId, t) && (t.id === siteId || rows(t.neighbors).includes(siteId))).sort((a, b) => b.industry - a.industry || a.id.localeCompare(b.id))[0] || null;
}
function originalOwner(s, siteId) { return occupation(s, siteId)?.previousOwner || WORLD_SITES.find(t => t.id === siteId)?.owner; }
function archivedPlan(s, evidenceId, kind) { return rows(s.humanAgendas?.planArchive).some(r => r.evidenceId === evidenceId && Object.hasOwn(r.outcomes, kind)); }
/** Keep active work, every proof reference, and the latest viable evacuation
 * source for future restitution. Older terminal detail folds into exact funded
 * kinds and outcomes per durable evidence record, so neither money nor the
 * once-per-threat commitment can be reset by pruning. */
function compactPlans(s) {
  const m = s.humanAgendas; if (m.plans.length <= R.planLimit) return;
  const pinned = new Set(m.contracts.flatMap(c => c.proof.filter(p => p.restitution?.system === 'human-convoy').map(p => p.restitution.id)));
  for(const initiative of s.contestedPolitics?.initiatives||[])for(const id of Object.values(initiative.receipts||{}))if(typeof id==='string')pinned.add(id);
  for(const c of s.planetaryResponseNetwork?.commitments||[])if(c.nativeId)pinned.add(c.nativeId);
  for(const event of s.contestedPolitics?.events||[])if(event.kind==='coalition')for(const id of event.proof?.nativeIds||[])pinned.add(id);
  for (const a of s.humanCoalitions?.admissions || []) if (a.nativeSystem === 'human-agendas' && a.nativeId) pinned.add(a.nativeId);
  for (const contribution of s.humanCoalitions?.contributions || []) if (contribution.nativeSystem === 'human-agendas') pinned.add(contribution.nativeId);
  const latest = new Map();
  for (const p of m.plans) if (p.kind === 'evacuate' && p.status === 'completed' && p.movedPopulation > 0) {
    const key = `${p.actorId}:${p.sourceId}`, prior = latest.get(key);
    if (!prior || p.startedAt >= prior.startedAt) latest.set(key, p);
  }
  for (const p of latest.values()) pinned.add(p.id);
  const removable = m.plans.filter(p => !activePlan(p) && !pinned.has(p.id));
  const remove = new Set(removable.slice(0, Math.max(0, m.plans.length - R.planLimit)).map(p => p.id));
  m.planArchive ||= [];
  for (const p of m.plans.filter(p => remove.has(p.id))) {
    let r = m.planArchive.find(r => r.evidenceId === p.evidenceId);
    if (!r) { r = { evidenceId: p.evidenceId, outcomes: {}, movedPopulation: 0 }; m.planArchive.push(r); }
    r.outcomes[p.kind] = p.status; r.movedPopulation += p.movedPopulation;
    if (p.regionalTier) { r.regionalTiers ||= {}; r.regionalTiers[p.kind] = p.regionalTier; }
  }
  m.plans = m.plans.filter(p => !remove.has(p.id));
}
export function humanAgendaPlanTotals(s, actorId = null, siteId = null) {
  const totals = { funded: 0, spent: 0, completed: 0, interrupted: 0, movedPopulation: 0, archived: 0 };
  for (const p of rows(s.humanAgendas?.plans).filter(p => (!actorId || p.actorId === actorId) && (!siteId || p.siteId === siteId))) {
    totals.funded++; totals.spent += p.cost; totals.movedPopulation += p.movedPopulation;
    if (['completed', 'interrupted'].includes(p.status)) totals[p.status]++;
  }
  for (const r of rows(s.humanAgendas?.planArchive)) {
    const e = rows(s.humanAgendas?.evidence).find(e => e.id === r.evidenceId);
    if (!e || actorId && e.actorId !== actorId || siteId && e.siteId !== siteId) continue;
    for (const [kind, status] of Object.entries(r.outcomes)) { totals.funded++; totals.archived++; totals.spent += planTerms(kind, r.regionalTiers?.[kind]).cost; totals[status]++; }
    totals.movedPopulation += r.movedPopulation;
  }
  return totals;
}
function planReason(s, p, api = {}) {
  if(at(s,p.siteId)?.act===5)return 'Stellar inspection does not authorize terrestrial evacuation or military plans across space.';
  if (!ACTORS[p.actorId] || !bank(s, p.actorId) || !PLANS[p.kind]) return 'Choose an existing actor and a supported local plan.';
  if (s.humanAgendas.plans.some(q => q.actorId === p.actorId && activePlan(q))) return 'This institution already has a funded plan in progress.';
  const e = s.humanAgendas.evidence.find(e => e.id === p.evidenceId && e.actorId === p.actorId && e.siteId === p.siteId && planEvidence(e,p.kind));
  if (!e) return 'A plan needs this institution’s exact observed threat or maintained cooperation at the named place.';
  if (archivedPlan(s, e.id, p.kind) || s.humanAgendas.plans.some(q => q.actorId === p.actorId && q.kind === p.kind && q.evidenceId === e.id)) return 'This precise observed event already funded this kind of plan.';
  const source = planSource(s, p.actorId, p.siteId, p.sourceId);
  if (!source) return 'No surviving, unoccupied civic industry can fund and prepare this local plan.';
  if (!humanAgendaObserver(s, p.actorId, p.siteId)) return 'The institution has lost its actual local observation route.';
  if (fighting(s, p.actorId, source.id)) return 'Fighting interrupts this civilian preparation source.';
  const selectedTarget = p.kind === 'evacuate' ? (p.targetId ? at(s, p.targetId) : evacuationTarget(s, p.actorId, source, api)) : null;
  const terms = newPlanTerms(s, p.kind, source, selectedTarget);
  if (!humanFrontCanSpend(s,p.actorId,terms.cost,{commitment:['protect','reclaim'].includes(p.kind)})) return 'Keep the operating reserve and already promised convoy or military supply before funding another plan.';
  if (bank(s, p.actorId).biomass < terms.cost) return `The existing civic treasury needs ${terms.cost} biomass for this bounded plan.`;
  if (p.kind === 'reclaim' && (originalOwner(s, p.siteId) !== p.actorId || at(s, p.siteId).owner === p.actorId && !occupation(s, p.siteId))) return 'A reclaiming plan must concern this institution’s observed lost holding.';
  if (p.kind === 'evacuate') {
    const target = selectedTarget;
    if (!target || !civicSource(s, target.owner, target) || civicPopulationRouteReason(s, source, target, api, { admissionId: p.admissionId || null, nativeSystem: 'human-agendas', ...(p.id ? { nativeId: p.id } : {}) }) || fighting(s, target.owner, target.id)) return 'There is no safe, consenting reciprocal neighboring civilian destination.';
    if (source.owner !== target.owner) {
      const admission = civicPopulationAdmission(s, source, target, api, { admissionId: p.admissionId || null, nativeSystem: 'human-agendas' });
      if (!admission || bank(s, p.actorId).biomass - terms.cost < admission.feePerPerson) return 'Fund the receiving community’s real service fee as well as the civilian route.';
    }
    if (rows(s.hungerResponse?.convoys).some(c => c.sourceId === source.id && c.status === 'moving') || rows(s.institutions?.projects).some(q => q.siteId === source.id && ['evacuation', 'shelter_evacuation'].includes(q.kind) && q.status === 'building')) return 'An existing native convoy already serves this source; do not promise its residents twice.';
    if (rows(s.settlements?.programs).some(q => q.siteId === source.id && ['building', 'active', 'breached'].includes(q.status))) return 'A continuing collective commitment protects this source population.';
  }
  return '';
}
export function humanAgendaPlanQuote(s, p = {}, api = {}) {
  const reason = humanAgendasActionReason(s, 'life-human-plan-start', p, api), source = planSource(s, p.actorId, p.siteId, p.sourceId);
  const target = p.kind === 'evacuate' ? (p.targetId ? at(s, p.targetId) : evacuationTarget(s, p.actorId, source, api)) : source;
  const terms = newPlanTerms(s, p.kind, source, target), admission = p.kind === 'evacuate' ? civicPopulationAdmission(s, source, target, api, { admissionId: p.admissionId || null, nativeSystem: 'human-agendas' }) : null;
  return { ok: !reason, reason, message: reason, cost: terms?.cost || 0, duration: terms?.duration || 0, sourceId: source?.id || null, targetId: target?.id || null, plannedPopulation: p.kind === 'evacuate' ? Math.max(0, Math.min(terms?.capacity || 0, source?.population || 0, 1e10 - (target?.population || 0), admission?.remainingPopulation ?? Infinity, admission ? Math.floor(Math.max(0,(bank(s,p.actorId)?.biomass||0)-(terms?.cost||0))/admission.feePerPerson) : Infinity)) : 0, ...(terms?.regionalTier ? { regionalTier: terms.regionalTier } : {}) };
}
function startPlan(s, p, api) {
  const why = planReason(s, p, api); if (why) return bad(why);
  const source = planSource(s, p.actorId, p.siteId, p.sourceId), target = p.kind === 'evacuate' ? (at(s, p.targetId) || evacuationTarget(s, p.actorId, source, api)) : p.kind === 'reclaim' ? at(s, p.siteId) : source;
  const admission = p.kind === 'evacuate' ? civicPopulationAdmission(s, source, target, api, { admissionId: p.admissionId || null, nativeSystem: 'human-agendas' }) : null;
  const terms = newPlanTerms(s, p.kind, source, target);
  pay(s, p.actorId, terms.cost);
  const q = { id: `human-${++s.humanAgendas.serial}`, actorId: p.actorId, kind: p.kind, siteId: p.siteId, sourceId: source.id, targetId: target.id, evidenceId: p.evidenceId, startedAt: now(s), endedAt: null, status: 'preparing', cost: terms.cost, duration: terms.duration, progress: 0, plannedPopulation: p.kind === 'evacuate' ? Math.min(terms.capacity, Math.max(0, source.population), Math.max(0, 1e10 - target.population)) : 0, movedPopulation: 0, resultId: null, reason: '' };
  if (terms.regionalTier) q.regionalTier = terms.regionalTier;
  if (admission) { q.admissionId = admission.id; q.plannedPopulation = Math.min(q.plannedPopulation, admission.remainingPopulation, Math.floor(bank(s, p.actorId).biomass / admission.feePerPerson)); }
  s.humanAgendas.plans.push(q); compactPlans(s); log(s, 'plan', p.actorId, p.siteId, `${ACTORS[p.actorId].name} spends ${q.cost} from its existing treasury on ${PLANS[q.kind].name.toLowerCase()}. The plan names ${source.name || source.id} and the witnessed threat at ${at(s, p.siteId).name || p.siteId}.`, api); return good('', { planId: q.id, cost:q.cost, duration:q.duration, plannedPopulation:q.plannedPopulation });
}
function finishPlan(s, p, status, reason, api) { p.status = status; p.endedAt = now(s); p.reason = reason; log(s, 'outcome', p.actorId, p.siteId, `${PLANS[p.kind].name}: ${reason}`, api); }
function planTick(s, p, dt, api) {
  if (!activePlan(p)) return;
  const source = at(s, p.sourceId), target = at(s, p.targetId);
  if (p.status === 'committed') {
    const native = p.kind === 'alternative' ? nativeProject(s, p.resultId) : rows(s.forces?.operations).find(o => o.id === p.resultId);
    if (!native) { finishPlan(s, p, 'interrupted', 'The named native commitment is no longer available; no replacement was invented.', api); return; }
    if (p.kind === 'alternative' ? native.status === 'active' : native.status === 'won') finishPlan(s, p, 'completed', 'The named paid native commitment completed under its own accounting.', api);
    else if (p.kind === 'alternative' ? !['building', 'suspended'].includes(native.status) : !liveOperation(native)) finishPlan(s, p, 'interrupted', 'The named paid commitment ended without completing this plan. Actual losses remain in its source record.', api);
    return;
  }
  if (!civicSource(s, p.actorId, source)) { finishPlan(s, p, 'interrupted', 'The independent civic preparation source was lost. Committed planning material stays spent.', api); return; }
  if (fighting(s, p.actorId, source.id)) { p.reason = 'Fighting interrupts the real preparation source.'; return; }
  if (p.kind !== 'evacuate' && !humanAgendaObserver(s, p.actorId, p.siteId)) { p.reason = 'The actual observation route is unavailable.'; return; }
  p.reason = '';
  if (p.kind === 'evacuate') {
    if (!civicSource(s, target.owner, target) || civicPopulationRouteReason(s, source, target, api, { admissionId: p.admissionId || null, nativeSystem: 'human-agendas', ...(p.id ? { nativeId: p.id } : {}) }) || fighting(s, target.owner, target.id) || target.owned && target.health < .75) { finishPlan(s, p, 'interrupted', `The receiving route is no longer safe. ${p.movedPopulation} actual residents remain at their reached destination.`, api); return; }
    if (typeof api.transferPopulation !== 'function') { p.reason = 'The authoritative located-population transfer is unavailable.'; return; }
  }
  if (p.status === 'preparing') {
    // Paid civic logistics, bounded by real surviving industrial capacity. No
    // new player work queue or independent fictional industrial stock exists.
    p.progress = Math.min(p.duration, p.progress + dt * Math.min(1, source.industry / 4));
    if (p.kind === 'evacuate') {
      const requested = Math.max(0, Math.floor(p.plannedPopulation * p.progress / p.duration) - p.movedPopulation);
      if (requested > 0) {
        const moved = api.transferPopulation(s, source.id, target.id, requested, p.admissionId ? { admissionId: p.admissionId, nativeSystem: 'human-agendas', nativeId: p.id } : {});
        if (!Number.isSafeInteger(moved) || moved < 0 || moved > requested) throw new Error('Human evacuation requires the exact native census transfer.');
        p.movedPopulation += moved;
      }
    }
    if (p.progress + EPS < p.duration) return;
    p.status = 'ready';
  }
  if (p.kind === 'inspect') { finishPlan(s, p, 'completed', 'Paid local inspectors retain the exact witnessed record. Investigation supplies information, not forgiveness.', api); return; }
  if (p.kind === 'evacuate') { finishPlan(s, p, 'completed', `${p.movedPopulation} actual residents reached ${target.name || target.id}; the rest remain in their source records.`, api); return; }
  if (p.kind === 'alternative') {
    // The independent institution may begin the same paid asset earlier in
    // this engine tick. Bind that real receipt instead of waiting forever for
    // a duplicate investment that the native owner correctly refuses.
    const existing=rows(s.institutions?.projects).find(q=>q.actorId===p.actorId&&q.siteId===p.sourceId&&q.kind===ACTORS[p.actorId].alternative&&!q.joint&&q.paid?.institution>0&&q.startedAt>=p.startedAt&&['building','active'].includes(q.status));
    if(existing){p.resultId=existing.id;p.status='committed';return;}
    if (rows(s.institutions?.projects).some(q => q.actorId === p.actorId && q.siteId === p.sourceId && q.kind === ACTORS[p.actorId].alternative && q.status === 'active' && q.startedAt < p.startedAt)) { finishPlan(s, p, 'interrupted', 'An existing independently funded asset already serves this location. No duplicate asset or refund was invented.', api); return; }
    if (!api.institutionResidentProject) { p.reason = 'The native independently financed institution service is unavailable.'; return; }
    const r = api.institutionResidentProject(s, p.actorId, ACTORS[p.actorId].alternative, source.id, api);
    if (!r?.ok) { p.reason = r?.message || 'The existing civic treasury or rights cannot yet fund the independent asset.'; return; }
    const project = nativeProject(s, r.projectId);
    if (!project || project.actorId !== p.actorId || project.siteId !== source.id || project.joint || !(project.paid?.institution > 0)) throw new Error('A human alternative must identify its actual independently funded native project.');
    p.resultId = project.id; p.status = 'committed'; return;
  }
  const operation = rows(s.forces?.operations).find(o => o.actorId === p.actorId && o.sourceId === source.id && o.targetId === target.id && o.kind === (p.kind === 'reclaim' ? 'secure' : 'defend') && o.startedAt >= p.startedAt && o.initialSupport > 0 && rows(o.groupIds).length > 0);
  if (operation) { p.resultId = operation.id; p.status = 'committed'; }
  else p.reason = 'Waiting for existing paid formations, physical routes and actual operating supply.';
}
export function humanAgendaStrategy(s, actorId) {
  if ((s.campaign?.act || 1) < 3) return null;
  const p = rows(s.humanAgendas?.plans).find(p => p.actorId === actorId && ['protect', 'reclaim'].includes(p.kind) && p.status === 'ready');
  if (!p || !civicSource(s, actorId, at(s, p.sourceId)) || !humanAgendaObserver(s, actorId, p.siteId) || !rows(bank(s, actorId)?.knownSites).includes(p.siteId)) return null;
  const d = ACTORS[actorId];
  return humanFrontStrategy(s,actorId,{ sourceId: p.sourceId, targetId: p.targetId, kind: p.kind === 'reclaim' ? 'secure' : 'defend', formId: 'warden', desiredGroups: d.groups, support: d.support, withdrawAt: d.withdrawAt });
}
function choosePlan(s, actorId, api = {}) {
  // A signed, fundable coalition departure gets the next free planning slot.
  // Existing paid plans finish normally; the coalition remains responsible for
  // starting the exact convoy and publishing its native contribution receipt.
  for (const a of rows(s.humanCoalitions?.admissions).filter(a=>a.actorId===actorId&&a.status==='active'&&!a.nativeId)) {
    if (!rows(s.humanCoalitions?.coalitions).some(c=>c.id===a.coalitionId&&c.status==='active')) continue;
    const e=rows(s.humanAgendas.evidence).find(e=>e.actorId===actorId&&harmful(e)&&(e.siteId===a.sourceId||rows(at(s,a.sourceId)?.neighbors).includes(e.siteId)));
    if (!e) continue;
    const p={actorId,kind:'evacuate',siteId:e.siteId,sourceId:a.sourceId,targetId:a.targetId,evidenceId:e.id,admissionId:a.id};
    const q=humanAgendaPlanQuote(s,p,api);
    if(q.ok&&bank(s,actorId).biomass>=q.cost+q.plannedPopulation*a.feePerPerson)return null;
  }
  const preference=api.planetaryResponsePlanPreference?.(s,actorId,api) || api.contestedPoliticsPlanPreference?.(s,actorId);
  if(preference){
    for(const kind of preference.kinds||[]){const p={actorId,siteId:preference.siteId,sourceId:preference.sourceId,targetId:preference.targetId,evidenceId:preference.evidenceId,kind};if(!planReason(s,p,api))return p;}
    return null;
  }
  const evidence = s.humanAgendas.evidence.filter(e => e.actorId === actorId && harmful(e)).sort((a, b) => b.observedAt - a.observedAt || a.id.localeCompare(b.id));
  for (const e of evidence) {
    const lost = originalOwner(s, e.siteId) === actorId && (at(s, e.siteId).owner !== actorId || occupation(s, e.siteId));
    const choices = [...new Set([...(lost ? ['reclaim'] : []), ACTORS[actorId].preferredPlan, 'alternative', 'protect', 'inspect'])];
    for (const kind of choices) { const p = { actorId, siteId: e.siteId, evidenceId: e.id, kind }; if (!planReason(s, p, api)) return p; }
  }
  return null;
}
export function humanAgendasTick(s, _forecast = {}, dt = 0, api = {}) {
  const m = s.humanAgendas; if (!m || s.ending || !finite(dt) || dt <= 0) return;
  observeHumanAgendas(s, api);
  humanFrontTick(s,dt,api);
  const elapsed = Math.min(dt, Math.max(0, now(s) - m.lastTickAt)); if (!elapsed) return;
  m.lastTickAt = now(s);
  for (const c of m.contracts) contractTick(s, c, elapsed, api);
  // Another native owner may fund a plan earlier in this same tick. Only
  // preparation time after its actual payment belongs to that plan.
  for (const p of m.plans) planTick(s, p, Math.min(elapsed, Math.max(0, now(s) - p.startedAt)), api);
  compactPlans(s);
  if (now(s) < m.nextDecisionAt || (s.campaign?.act || 1) < 3) return;
  m.nextDecisionAt = now(s) + R.decisionInterval;
  for (const actorId of Object.keys(ACTORS)) { const p = choosePlan(s, actorId, api); if (p) startPlan(s, p, api); }
}
function evidenceSummary(es) {
  const custody = new Map();
  for (const e of es.filter(e => e.kind === 'custody')) { const key = e.source.system === 'life' && e.source.id.startsWith('incorporation:') ? e.source.id.slice(14) : e.source.id; custody.set(key, Math.max(custody.get(key) || 0, e.people)); }
  return { witnessedDeaths: es.filter(e => ['death', 'devouring'].includes(e.kind)).reduce((n, e) => n + e.people, 0), witnessedDevoured: es.filter(e => e.kind === 'devouring').reduce((n, e) => n + e.people, 0), coercedPeople: [...custody.values()].reduce((n, v) => n + v, 0), displacedPeople: es.filter(e => e.kind === 'displacement').reduce((n, e) => n + e.people, 0), ecologicalRecords: es.filter(e => e.kind === 'ecological').length, supportCommitmentsKept: es.filter(e => e.kind === 'support-kept').length, supportCommitmentsBroken: es.filter(e => e.kind === 'support-broken').length, supportCommitmentsWithdrawn: es.filter(e => e.kind === 'support-withdrawn').length };
}
export function humanAgendaReputation(s, actorId, siteId = null, api = {}) {
  const es = rows(s.humanAgendas?.evidence).filter(e => e.actorId === actorId && (!siteId || e.siteId === siteId)), summary = evidenceSummary(es);
  const cs = rows(s.humanAgendas?.contracts).filter(c => c.actorId === actorId && (!siteId || c.siteId === siteId));
  const usable = cs.filter(c => activeContract(c) && !conditionReason(s, c, api));
  const trustCeiling = summary.witnessedDeaths ? 35 : summary.coercedPeople ? 60 : 100;
  const trust = Math.max(0, ...usable.map(c => Math.floor(c.verifiedSeconds / c.requiredSeconds * trustCeiling)));
  const fear = Math.min(100, (summary.witnessedDeaths ? 65 + 5 * Math.log10(1 + summary.witnessedDeaths) : 0) + (summary.coercedPeople ? 40 : 0) + (summary.ecologicalRecords ? 15 : 0));
  const observedSites = [...new Set(es.map(e => e.siteId))];
  if (siteId && humanAgendaObserver(s, actorId, siteId)) observedSites.push(siteId);
  const measuredDependence = [...new Set(observedSites)].filter(id => humanAgendaObserver(s, actorId, id)).map(id => { const e = api.livingPlanetEvidence?.(s, id, { actorId }); return finite(e?.dependence, 1) ? e.dependence * 100 : null; }).filter(n => n !== null);
  const dependence = measuredDependence.length ? Math.max(...measuredDependence) : null;
  const compliance = [...new Set(observedSites)].some(id => civicOwner(s, at(s, id)) === actorId && (occupation(s, id)?.actorId === 'player' || at(s, id)?.administration === 'rule'));
  return { actorId, siteId, coverage: 'prospective observed evidence only', trust, trustCeiling, cooperationKind: summary.witnessedDeaths ? 'limited pragmatic agreement' : summary.coercedPeople ? 'cautious local cooperation' : 'earned local cooperation', restitution: humanAgendaRestitutionEvidence(s, actorId, api), fear, dependence, compliance, ...summary, cooperation: usable.some(c => c.status === 'cooperating' && humanAgendaAccess(s, actorId, c.siteId)), interpretation: summary.witnessedDeaths || summary.coercedPeople ? 'Cooperation, if earned, exists alongside enduring knowledge of death or coercion.' : 'Trust requires enforceable safeguards and paid observations of restraint. Need, gifts and obedience are separate.' };
}
export function humanAgendaInformation(s, actorId, siteId = null, api = {}) {
  const es = rows(s.humanAgendas?.evidence).filter(e => e.actorId === actorId && (!siteId || e.siteId === siteId));
  return { actorId, siteId, planHistory: humanAgendaPlanTotals(s, actorId, siteId), reputation: humanAgendaReputation(s, actorId, siteId, api), evidence: es.map(e => ({ ...structuredClone(e), testimony: voice(e.kind), currentObservation: !!humanAgendaObserver(s, actorId, e.siteId) })), plans: structuredClone(rows(s.humanAgendas?.plans).filter(p => p.actorId === actorId && (!siteId || p.siteId === siteId))), contracts: structuredClone(rows(s.humanAgendas?.contracts).filter(c => c.actorId === actorId && (!siteId || c.siteId === siteId))) };
}
export function humanAgendasView(s, api = {}) {
  const m = s.humanAgendas;
  return { front:humanFrontView(s), planHistory: humanAgendaPlanTotals(s), visible: !!m && ((s.campaign?.act || 1) >= 3 || m.evidence.length > 0 || m.contracts.length > 0), recordingStartedAt: m?.createdAt ?? null,
    actors: Object.entries(ACTORS).filter(([id]) => bank(s, id)).map(([id, d]) => ({ id, ...d, ...humanAgendaInformation(s, id, null, api) })),
    contracts: rows(m?.contracts).map(c => ({ ...structuredClone(c), siteName: at(s, c.siteId)?.name || c.siteId, supportAmount: R.supportLimit, cooperateReason: humanAgendasActionReason(s, 'life-human-contract-cooperate', { id: c.id }, api), supportReason: humanAgendasActionReason(s, 'life-human-contract-support', { id: c.id }, api), closeReason: humanAgendasActionReason(s, 'life-human-contract-close', { id: c.id }, api) })),
    offers: rows(s.sites).filter(t => t.discovered && bank(s, t.owner) && !daughter(s, t.id)).map(t => { const asset = independentAsset(s, t.owner, t.id); const source = rows(s.sites).find(x => !sourceReason(s, x, api) && (x.id === t.id || rows(x.neighbors).includes(t.id))); const payload = { actorId: t.owner, siteId: t.id, sourceId: source?.id || t.id, institutionId: asset?.id || null }; return { ...payload, name: t.name || t.id, requiredSeconds: requiredSeconds(s, t.owner), playerCost: R.contractCost, civicCost: R.firstInspectionCost, reason: humanAgendasActionReason(s, 'life-human-contract-open', payload, api) }; }),
    plans: rows(m?.plans).map(p => ({ ...structuredClone(p), name: PLANS[p.kind].name, evidence: m.evidence.find(e => e.id === p.evidenceId)?.source || null })), history: structuredClone(m?.history || []) };
}
/** Source owners restore first. This verifies historical references without
 * demanding that a past witness still owns the same home today. */
export function restoreHumanAgendas(raw, s, api = {}) {
  if (raw === undefined) return createHumanAgendas(s, api);
  const fail = () => { throw new Error('The human evidence and funded-agenda memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).sort().join(' ') !== keys.split(' ').sort().join(' ')) fail(); };
  const num = (x, max = 1e12) => { if (!finite(x, max)) fail(); };
  const integer = (x, max = 1e12) => { num(x, max); if (!Number.isSafeInteger(x)) fail(); };
  const time = x => num(x, now(s));
  const str = (x, max = 600) => { if (typeof x !== 'string' || x.length > max) fail(); };
  const actor = id => { if (!ACTORS[id] || !bank(s, id)) fail(); };
  const site = id => { if (!at(s, id)) fail(); };
  const list = (x, max) => { if (!Array.isArray(x) || x.length > max) fail(); };
  // Version-one saves predating this adapter gain only a source baseline.
  if (raw?.cursors && !Object.hasOwn(raw.cursors, 'story')) {
    if (rows(raw.evidence).some(e => e?.source?.system === 'story-commitment')) fail();
    raw = structuredClone(raw); raw.cursors.story = storyCursor(s, api);
  }
  if (raw && !Object.hasOwn(raw, 'planArchive')) { raw = structuredClone(raw); raw.planArchive = []; }
  if(raw&&!Object.hasOwn(raw,'front')){raw=structuredClone(raw);raw.front=createHumanFront(s,raw.evidence);}
  shape(raw, 'front version createdAt lastTickAt nextDecisionAt serial cursors evidence contracts plans planArchive history');
  if (raw.version !== 1) fail(); time(raw.createdAt); time(raw.lastTickAt); if (raw.lastTickAt < raw.createdAt) fail(); num(raw.nextDecisionAt, raw.lastTickAt + R.decisionInterval); if (raw.nextDecisionAt < raw.createdAt) fail(); integer(raw.serial, 1e9);
  list(raw.evidence, R.evidenceLimit); list(raw.contracts, R.contractLimit); list(raw.plans, R.planLimit + R.contractLimit * 128 + Object.keys(ACTORS).length * (rows(s.sites).length + 1)); list(raw.planArchive, R.evidenceLimit); list(raw.history, R.historyLimit);
  const ids = new Set(), sourceIds = new Set(), paid = Object.fromEntries(Object.keys(ACTORS).map(id => [id, 0])), model = { ...s, humanAgendas: raw };
  const identity = id => { const serial = Number(id?.match(/^human-([1-9]\d*)$/)?.[1]); if (!serial || serial > raw.serial || ids.has(id)) fail(); ids.add(id); return serial; };
  shape(raw.cursors, 'story life incorporation minds domains releases responses');
  const commitments = storySources(s, api), storySeen = new Map();
  if (raw.cursors.story !== null) {
    shape(raw.cursors.story, 'startedAt seen'); time(raw.cursors.story.startedAt); list(raw.cursors.story.seen, STORY_LIMIT);
    if (raw.cursors.story.startedAt < raw.createdAt || commitments === null && raw.cursors.story.seen.length) fail();
    for (const q of raw.cursors.story.seen) {
      shape(q, 'id status at observedAt'); str(q.id, 330); time(q.at);
      const source = commitments?.find(r => r.id === q.id);
      if (!source || storySeen.has(q.id) || source.status !== q.status || source.occurredAt !== q.at) fail();
      if (q.observedAt === null) { if (q.at > raw.cursors.story.startedAt) fail(); }
      else { time(q.observedAt); if (q.observedAt < Math.max(q.at, raw.cursors.story.startedAt)) fail(); }
      storySeen.set(q.id, q);
    }
  }
  integer(raw.cursors.life, rows(s.lifeAccount?.receipts).length); integer(raw.cursors.incorporation, rows(s.hungerIncorporation?.jobs).length);
  for (const key of ['minds', 'domains', 'releases', 'responses']) if (!raw.cursors[key] || typeof raw.cursors[key] !== 'object' || Array.isArray(raw.cursors[key])) fail();
  for (const [id, n] of Object.entries(raw.cursors.minds)) { const p = rows(s.hungerMinds?.people).find(p => p.id === id); if (!p) fail(); integer(n, rows(p.entries).length); }
  for (const [id, n] of Object.entries(raw.cursors.domains)) { const a = rows(s.lifeAccount?.domainLosses).find(a => a.sourceId === id); if (!a) fail(); integer(n, a.endLoss); if (n < a.startLoss) fail(); }
  for (const [id, n] of Object.entries(raw.cursors.releases)) { const b = rows(s.hungerIncorporation?.batches).find(b => b.id === id); if (!b || b.releasedAt !== n) fail(); time(n); }
  for (const [id, n] of Object.entries(raw.cursors.responses)) { const r = rows(s.hungerResponse?.reports).find(r => `${r.actorId}:${r.siteId}` === id); if (!r || r.observedAt === null || n > r.observedAt) fail(); time(n); }
  let lastEvidence = raw.createdAt;
  for (const e of raw.evidence) {
    shape(e, 'id actorId witnessId observedAt siteId occurredAt kind people amount source' + (Object.hasOwn(e, 'series') ? ' series' : '')); identity(e.id); actor(e.actorId); site(e.siteId); site(e.witnessId); time(e.occurredAt); time(e.observedAt); integer(e.people); num(e.amount);
    if (e.occurredAt < raw.createdAt || e.observedAt < e.occurredAt || e.observedAt < lastEvidence || !voice(e.kind) || e.witnessId !== e.siteId && !rows(at(s, e.witnessId).neighbors).includes(e.siteId)) fail(); lastEvidence = e.observedAt;
    shape(e.source, 'system id event'); str(e.source.system, 30); str(e.source.id, 330); str(e.source.event, 170);
    const key = e.actorId + sourceKey(e.source); if (sourceIds.has(key)) fail(); sourceIds.add(key);
    if (e.series) {
      shape(e.series, 'startCursor endCursor lastAt lastObservedAt lastWitnessId observations');
      num(e.series.startCursor); num(e.series.endCursor); time(e.series.lastAt); time(e.series.lastObservedAt); site(e.series.lastWitnessId); integer(e.series.observations, 1e12);
      if (!['domain', 'response'].includes(e.source.system) || e.series.endCursor < e.series.startCursor || e.series.observations < 1 || e.series.lastAt < e.occurredAt || e.series.lastObservedAt < e.observedAt || e.series.lastObservedAt < e.series.lastAt || e.series.lastWitnessId !== e.siteId && !rows(at(s, e.series.lastWitnessId).neighbors).includes(e.siteId)) fail();
    }
    let expected = null;
    if (e.source.system === 'life') {
      const receipt = rows(s.lifeAccount?.receipts).find(r => `${r.sourceSystem}:${r.sourceId}` === e.source.id && r.eventId === e.source.event);
      if (receipt) expected = resolveLife(s, receipt);
      else {
        const a = rows(s.lifeAccount?.domainLosses).find(a => `${a.sourceSystem}:${a.sourceId}` === e.source.id), end = Number(e.source.event.match(/^residents-([1-9]\d*)$/)?.[1]);
        if (!a || !end || end > a.endLoss || end - e.people < a.startLoss || e.people < 1 || e.occurredAt < a.firstAt || e.occurredAt > a.lastAt) fail();
        expected = resolveLife(s, { ...a, at: e.occurredAt, people: e.people, eventId: e.source.event });
      }
    } else if (e.source.system === 'domain') {
      const a = rows(s.lifeAccount?.domainLosses).find(a => a.sourceId === e.source.id), r = e.series;
      if (!a || !r || e.source.event !== 'witnessed-range' || r.startCursor < a.startLoss || r.endCursor > a.endLoss || r.endCursor - r.startCursor < e.people || e.people < 1 || r.observations > e.people || e.occurredAt < a.firstAt || r.lastAt > a.lastAt) fail();
      integer(r.startCursor); integer(r.endCursor);
      expected = resolveLife(s, { ...a, at: e.occurredAt, people: e.people, eventId: 'witnessed-range' });
    } else if(e.source.system==='swarm-raid'){
      const r=rows(s.swarmRaids?.records).find(r=>r.id===e.source.id),o=rows(r?.custodyObservations).find(o=>`observed:${o.id}`===e.source.event&&o.actorId===e.actorId);
      if(!o||o.witnessId!==e.witnessId||o.at!==e.observedAt)fail();
      expected={siteId:o.siteId,occurredAt:o.at,kind:'custody',people:o.people,amount:0};
    } else if (e.source.system === 'incorporation' && e.source.event === 'forced-commitment') {
      const j = rows(s.hungerIncorporation?.jobs).find(j => j.id === e.source.id); if (!j?.coercive || j.kind !== 'incorporate') fail();
      expected = { siteId: j.siteId, occurredAt: j.startedAt, kind: 'custody', people: j.count, amount: 0 };
    } else if (e.source.system === 'incorporation' && e.source.event === 'release') {
      const b = rows(s.hungerIncorporation?.batches).find(b => b.id === e.source.id), j = rows(s.hungerIncorporation?.jobs).find(j => j.id === b?.sourceJobId);
      if (!b || b.releasedAt === null || !j?.coercive || e.people < 1 || e.people > j.count) fail();
      expected = { siteId: b.releaseSiteId || b.siteId, occurredAt: b.releasedAt, kind: 'release', people: e.people, amount: 0 };
    } else if (e.source.system === 'mind') {
      const p = rows(s.hungerMinds?.people).find(p => p.id === e.source.id), entry = rows(p?.entries).find(r => r.id === e.source.event); if (!entry) fail(); expected = mindEvent(s, p, entry);
    } else if (e.source.system === 'story-commitment') {
      const source = commitments?.find(r => r.id === e.source.id), cursor = storySeen.get(e.source.id);
      if (!source || !cursor || cursor.observedAt === null || cursor.observedAt !== e.observedAt || source.status !== e.source.event || e.occurredAt < raw.cursors.story.startedAt) fail();
      expected = storyEvent(source);
    } else if (e.source.system === 'human-cooperation') {
      const c=rows(raw.contracts).find(c=>c.id===e.source.id);
      if(!c||c.actorId!==e.actorId||c.cooperationAt===null||e.source.event!=='cooperating'||e.observedAt!==c.cooperationAt||c.verifiedSeconds+EPS<c.requiredSeconds||c.inspectionPaid+EPS<R.firstInspectionCost+c.requiredSeconds*R.inspectionRate)fail();
      expected=cooperationEvent(c);
    } else if (e.source.system === 'operation') {
      const o = rows(s.forces?.operations).find(o => o.id === e.source.id);
      if (e.source.event !== 'paid-hostile-deployment' || e.kind !== 'military-threat' || e.people !== 0 || !(e.amount >= 20 && e.amount <= 2000)) fail();
      const baseline=api.militaryThreatBaseline||s.earthPolitics;
      if(!baseline||!finite(baseline.createdAt)||!Number.isSafeInteger(baseline.operationBaselineSerial)||e.occurredAt<baseline.createdAt||!o||Number(o.id.slice(1))<=baseline.operationBaselineSerial)fail();
      expected = operationThreat(o);
    } else if (e.source.system === 'response') {
      const r = rows(s.hungerResponse?.reports).find(r => `${r.actorId}:${r.siteId}` === e.source.id);
      if (!r || r.actorId !== e.actorId || !e.series || r.observedAt < e.series.lastAt || e.source.event !== 'observed-loss' || e.series.endCursor !== e.amount || !(r.paid > 0) || !(e.amount > 0) || !r.evidence || e.amount > (r.evidence.destructiveStock || 0) + (r.evidence.convertedStock || 0) + (r.evidence.permanentLoss || 0) + EPS) fail();
      expected = { siteId: r.siteId, occurredAt: e.occurredAt, kind: 'ecological', people: 0, amount: e.amount };
    } else fail();
    if (!expected || ['siteId', 'occurredAt', 'kind', 'people', 'amount'].some(k => expected[k] !== e[k])) fail();
  }
  const livePairs = new Set(), supportedPairs = new Set(); let playerPaid = 0, supportReceived = 0;
  for (const c of raw.contracts) {
    shape(c, 'id actorId siteId sourceId institutionId openedAt harmBaselineAt endedAt status playerPaid inspectionPaid verifiedSeconds requiredSeconds nativeUptimeAtOpen lastNativeUptime lastInspectedAt cooperationAt supportTransferred supportAt breachEvidenceId breachObservedAt reason proof');
    const serial = identity(c.id); actor(c.actorId); site(c.siteId); site(c.sourceId); str(c.institutionId, 100); time(c.openedAt); str(c.reason); if (c.openedAt < raw.createdAt || !['probation', 'cooperating', 'breached', 'closed'].includes(c.status)) fail();
    if (c.endedAt !== null) { time(c.endedAt); if (c.endedAt < c.openedAt) fail(); } if (activeContract(c) !== (c.endedAt === null)) fail();
    if (c.sourceId !== c.siteId && !rows(at(s, c.sourceId).neighbors).includes(c.siteId)) fail();
    if (c.playerPaid !== R.contractCost || c.requiredSeconds !== requiredSeconds(model, c.actorId, c.openedAt, serial)) fail();
    if (c.harmBaselineAt !== null) { time(c.harmBaselineAt); if (c.harmBaselineAt > c.openedAt || c.requiredSeconds === ACTORS[c.actorId].restraintSeconds) fail(); } else if (c.requiredSeconds > ACTORS[c.actorId].restraintSeconds) fail();
    num(c.verifiedSeconds, c.requiredSeconds); num(c.inspectionPaid); num(c.nativeUptimeAtOpen); num(c.lastNativeUptime); if (c.lastNativeUptime < c.nativeUptimeAtOpen) fail();
    if (c.inspectionPaid + EPS < R.firstInspectionCost + c.verifiedSeconds * R.inspectionRate || c.inspectionPaid > R.firstInspectionCost + (now(s) - c.openedAt) * R.inspectionRate + EPS || c.verifiedSeconds > c.lastNativeUptime - c.nativeUptimeAtOpen + EPS) fail();
    const asset = nativeProject(s, c.institutionId);
    if (asset ? asset.actorId !== c.actorId || asset.siteId !== c.siteId || c.lastNativeUptime > asset.uptime + EPS : !prunedInstitution(s, c.institutionId)) fail();
    if (c.lastInspectedAt !== null) { time(c.lastInspectedAt); if (c.lastInspectedAt < c.openedAt) fail(); } else if (c.verifiedSeconds > 0) fail();
    if (c.cooperationAt !== null) { time(c.cooperationAt); if (c.cooperationAt + EPS < c.openedAt + c.requiredSeconds || c.verifiedSeconds + EPS < c.requiredSeconds) fail(); }
    if (c.status === 'cooperating' && c.cooperationAt === null || c.status === 'probation' && c.cooperationAt !== null) fail();
    if (![0, R.supportLimit].includes(c.supportTransferred) || (c.supportTransferred > 0) !== (c.supportAt !== null)) fail();
    const pair = `${c.actorId}:${c.siteId}`;
    if (activeContract(c)) { if (livePairs.has(pair)) fail(); livePairs.add(pair); }
    if (c.supportAt !== null) { time(c.supportAt); if (c.cooperationAt === null || c.supportAt < c.cooperationAt || supportedPairs.has(pair)) fail(); supportedPairs.add(pair); }
    if (c.breachEvidenceId !== null) { const e = raw.evidence.find(e => e.id === c.breachEvidenceId); time(c.breachObservedAt); if (!e || e.actorId !== c.actorId || !(harmful(e) || brokenSupport(e) && e.siteId === c.siteId) || c.breachObservedAt !== c.endedAt || c.breachObservedAt < c.openedAt || (e.series ? c.breachObservedAt < e.observedAt || c.breachObservedAt > e.series.lastObservedAt : e.observedAt !== c.endedAt || Number(e.id.slice(6)) <= serial)) fail(); }
    if ((c.status === 'breached') !== (c.breachEvidenceId !== null) || (c.breachEvidenceId === null) !== (c.breachObservedAt === null)) fail();
    list(c.proof, 128); let last = c.openedAt, verified = 0, proofPaid = 0;
    for (const r of c.proof) { shape(r, 'startedAt endedAt seconds paid restitution exitId'); time(r.startedAt); time(r.endedAt); num(r.seconds); num(r.paid);
      if (c.harmBaselineAt !== null) {
        const q = r.restitution; shape(q, 'system id at siteId amount'); time(q.at); site(q.siteId); str(q.id, 100); num(q.amount); site(r.exitId);
        if (q.at > r.startedAt + EPS || !rows(at(s, c.siteId).neighbors).includes(r.exitId) || !rows(at(s, r.exitId).neighbors).includes(c.siteId) || marineRequiresPassage(at(s, c.siteId), at(s, r.exitId))) fail();
        if (q.system === 'institution') { const p = nativeProject(s, q.id); if (p ? p.actorId !== c.actorId || p.siteId !== q.siteId || p.startedAt <= c.harmBaselineAt || p.paid?.institution <= 0 || (['evacuation', 'shelter_evacuation'].includes(p.kind) ? p.endedAt !== q.at || p.movedPopulation !== q.amount : p.joint || p.startedAt !== q.at || p.paid.institution !== q.amount || p.uptime < 60) : !prunedInstitution(s, q.id) || q.at <= c.harmBaselineAt) fail(); }
        else if (q.system === 'response-convoy') { const p = rows(s.hungerResponse?.convoys).find(p => p.id === q.id); if (!p || p.actorId !== c.actorId || p.sourceId !== q.siteId || p.startedAt <= c.harmBaselineAt || p.endedAt !== q.at || p.moved !== q.amount || !(p.cost > 0)) fail(); }
        else if (q.system === 'human-convoy') { const p = raw.plans.find(p => p.id === q.id); if (!p || p.kind !== 'evacuate' || p.actorId !== c.actorId || p.sourceId !== q.siteId || p.startedAt <= c.harmBaselineAt || p.endedAt !== q.at || p.movedPopulation !== q.amount) fail(); }
        else if (q.system === 'incorporation-evacuation') { const p = rows(s.hungerIncorporation?.jobs).find(p => p.id === q.id); if (!p || p.kind !== 'evacuate' || p.status !== 'complete' || p.siteId !== q.siteId || p.startedAt <= c.harmBaselineAt || p.endedAt !== q.at || p.count !== q.amount || !(p.cost > 0)) fail(); }
        else if (q.system === 'mind-transfer') { const p = rows(s.hungerMinds?.jobs).find(p => p.id === q.id); if (!p || p.kind !== 'transfer' || p.status !== 'complete' || p.siteId !== q.siteId || p.startedAt <= c.harmBaselineAt || p.endedAt !== q.at || q.amount !== 2 || !(p.cost > 0)) fail(); }
        else fail();
      } else if (r.restitution !== null || r.exitId !== null) fail(); if (r.startedAt < last - EPS || r.endedAt < r.startedAt || r.seconds <= 0 || r.seconds > r.endedAt - r.startedAt + EPS || r.paid + EPS < r.seconds * R.inspectionRate || r.paid > (r.endedAt - r.startedAt) * R.inspectionRate + EPS || c.endedAt !== null && r.endedAt > c.endedAt) fail(); last = r.endedAt; verified += r.seconds; proofPaid += r.paid; }
    if (Math.abs(verified - c.verifiedSeconds) > EPS || proofPaid > c.inspectionPaid - R.firstInspectionCost + EPS || c.lastInspectedAt !== null && last > c.lastInspectedAt + EPS) fail();
    paid[c.actorId] += c.inspectionPaid + c.supportTransferred; playerPaid += c.playerPaid; supportReceived += c.supportTransferred;
  }
  const plannedActors = new Set(), planKeys = new Set(), archiveKeys = new Set(); let archivedCount = 0;
  for (const r of raw.planArchive) {
    shape(r, 'evidenceId outcomes movedPopulation' + (Object.hasOwn(r, 'regionalTiers') ? ' regionalTiers' : ''));
    const e = raw.evidence.find(e => e.id === r.evidenceId);
    if (!e || archiveKeys.has(r.evidenceId) || !r.outcomes || typeof r.outcomes !== 'object' || Array.isArray(r.outcomes) || !Object.keys(r.outcomes).length || Object.keys(r.outcomes).length > Object.keys(PLANS).length) fail();
    archiveKeys.add(r.evidenceId);
    if (r.regionalTiers !== undefined) { if (s.earthCensusProfile !== REGIONAL_SCALE_PROFILE || !r.regionalTiers || typeof r.regionalTiers !== 'object' || Array.isArray(r.regionalTiers) || !Object.keys(r.regionalTiers).length || Object.keys(r.regionalTiers).some(k => k !== 'evacuate' || !Object.hasOwn(r.outcomes,k))) fail(); for (const tier of Object.values(r.regionalTiers)) { integer(tier, 512); if (!tier) fail(); } }
    integer(r.movedPopulation, Object.hasOwn(r.outcomes, 'evacuate') ? planTerms('evacuate',r.regionalTiers?.evacuate).capacity : 0);
    for (const [kind, status] of Object.entries(r.outcomes)) {
      if (!Object.hasOwn(PLANS, kind) || !planEvidence(e,kind) || !['completed', 'interrupted'].includes(status)) fail();
      archivedCount++; paid[e.actorId] += planTerms(kind,r.regionalTiers?.[kind]).cost; planKeys.add(`${e.actorId}:${kind}:${e.id}`);
    }
  }
  for (const p of raw.plans) {
    shape(p, 'id actorId kind siteId sourceId targetId evidenceId startedAt endedAt status cost duration progress plannedPopulation movedPopulation resultId reason' + (Object.hasOwn(p, 'admissionId') ? ' admissionId' : '') + (Object.hasOwn(p, 'regionalTier') ? ' regionalTier' : '')); identity(p.id); actor(p.actorId); site(p.siteId); site(p.sourceId); site(p.targetId); time(p.startedAt); str(p.reason);
    if (Object.hasOwn(p, 'admissionId')) {
      str(p.admissionId, 100); const a = rows(s.humanCoalitions?.admissions).find(a => a.id === p.admissionId);
      if (p.kind !== 'evacuate' || !a || a.actorId !== p.actorId || a.sourceId !== p.sourceId || a.targetId !== p.targetId || p.plannedPopulation > a.quota || a.nativeId && (a.nativeSystem !== 'human-agendas' || a.nativeId !== p.id) || p.movedPopulation && (a.nativeId !== p.id || a.moved !== p.movedPopulation)) fail();
    }
    if (Object.hasOwn(p,'regionalTier')) { integer(p.regionalTier,512); if (!p.regionalTier || p.kind !== 'evacuate' || s.earthCensusProfile !== REGIONAL_SCALE_PROFILE) fail(); }
    const def = planTerms(p.kind,p.regionalTier), e = raw.evidence.find(e => e.id === p.evidenceId); if (!def || !e || e.actorId !== p.actorId || e.siteId !== p.siteId || !planEvidence(e,p.kind) || p.startedAt < e.observedAt || !['preparing', 'ready', 'committed', 'completed', 'interrupted'].includes(p.status) || p.cost !== def.cost || p.duration !== def.duration) fail();
    num(p.progress, p.duration); if (p.progress > now(s) - p.startedAt + EPS || p.startedAt < raw.createdAt) fail();
    if (p.endedAt !== null) { time(p.endedAt); if (p.endedAt < p.startedAt + p.progress - EPS) fail(); } if (activePlan(p) !== (p.endedAt === null)) fail();
    if (p.status === 'preparing' && p.progress >= p.duration || ['ready', 'committed', 'completed'].includes(p.status) && p.progress !== p.duration) fail();
    if (p.sourceId !== p.siteId && !rows(at(s, p.sourceId).neighbors).includes(p.siteId)) fail();
    if (p.kind === 'evacuate') { if (p.sourceId === p.targetId || !rows(at(s, p.sourceId).neighbors).includes(p.targetId) || !rows(at(s, p.targetId).neighbors).includes(p.sourceId) || marineRequiresPassage(at(s, p.sourceId), at(s, p.targetId))) fail(); }
    else if (p.targetId !== (p.kind === 'reclaim' ? p.siteId : p.sourceId)) fail();
    integer(p.plannedPopulation, def.capacity); integer(p.movedPopulation, p.plannedPopulation); if (p.movedPopulation > Math.floor(p.plannedPopulation * p.progress / p.duration)) fail();
    const key = `${p.actorId}:${p.kind}:${p.evidenceId}`; if (planKeys.has(key)) fail(); planKeys.add(key); if (activePlan(p)) { if (plannedActors.has(p.actorId)) fail(); plannedActors.add(p.actorId); }
    if (p.resultId !== null) {
      str(p.resultId, 100);
      if (!['alternative', 'protect', 'reclaim'].includes(p.kind) || !['committed', 'completed', 'interrupted'].includes(p.status)) fail();
      const native = p.kind === 'alternative' ? nativeProject(s, p.resultId) : rows(s.forces?.operations).find(o => o.id === p.resultId);
      if (native ? native.actorId !== p.actorId || native.startedAt < p.startedAt || (p.kind === 'alternative' ? native.siteId !== p.sourceId || native.joint || native.kind !== ACTORS[p.actorId].alternative || !(native.paid?.institution > 0) : native.sourceId !== p.sourceId || native.targetId !== p.targetId || native.kind !== (p.kind === 'reclaim' ? 'secure' : 'defend') || !(native.initialSupport > 0) || !rows(native.groupIds).length && !(native.status==='withdrawn' || native.status==='lost' && native.initialCapital>0 && native.losses+EPS>=native.initialCapital)) : activePlan(p) || !(p.kind === 'alternative' ? prunedInstitution(s, p.resultId) : prunedOperation(s, p.resultId))) fail();
    } else if (p.status === 'committed' || p.status === 'completed' && ['alternative', 'protect', 'reclaim'].includes(p.kind)) fail();
    paid[p.actorId] += p.cost;
  }
  if (ids.size + archivedCount !== raw.serial || playerPaid > (s.stats?.spent || 0) + EPS || supportReceived > (s.stats?.gathered || 0) + EPS || supportReceived > (s.totalGathered || 0) + EPS) fail();
  const checkedFront=restoreHumanFront(raw.front,s,raw.evidence);
  for(const id of Object.keys(ACTORS))paid[id]+=(checkedFront.archivedSpent[id]||0)+checkedFront.broadcasts.filter(r=>r.actorId===id).reduce((n,r)=>n+r.cost,0);
  for (const [id, spent] of Object.entries(paid)) if (spent > (bank(s, id)?.spent || 0) + EPS) fail();
  let lastHistory = raw.createdAt;
  for (const h of raw.history) { shape(h, 'at kind actorId siteId text'); time(h.at); actor(h.actorId); site(h.siteId); str(h.text, 1500); if (h.at < lastHistory || !['breach', 'safeguard', 'withdrawal', 'cooperation', 'support', 'plan', 'outcome'].includes(h.kind)) fail(); lastHistory = h.at; }
  return {...structuredClone(raw),front:checkedFront};
}
