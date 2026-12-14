import { humanFrontCanSpend } from './sustainable-human-front.js';
import {planetaryScaleRoute} from './planetary-scale.js';
import {earthRoute} from './earth-setting.js';
import { BLOCS } from './world-content.js';
import { EARTH_DOMAINS, earthDomainsForState, earthDomainForState } from './earth-setting.js';
import { daughterAt } from './governance.js';
import { transferCivicPopulation } from './institutions.js';
import { HUNGER_RESPONSE_INTERESTS as INTERESTS, HUNGER_RESPONSE_COSTS as COSTS, HUNGER_RESPONSE_POSTURES as POSTURES } from './hunger-response-content.js';
export { HUNGER_RESPONSE_INTERESTS, HUNGER_RESPONSE_COSTS } from './hunger-response-content.js';
const at = (s, id) => s.sites.find(x => x.id === id);
const bank = (s, id) => s.campaign.factions[id];
const name = id => BLOCS.find(x => x.id === id)?.name || id;
const good = (message = '', extra = {}) => ({ ok: true, message, ...extra });
const bad = message => ({ ok: false, message });
const finite = (n, lo = 0, hi = 1e12) => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const active = o => ['moving', 'holding', 'fighting'].includes(o.status);
const usable = (s, id, t) => !!t && t.owner === id && t.population > 0 && t.industry > 0 && t.administration !== 'rule' && t.act !== 5 && (t.act || 1) <= s.campaign.act && !daughterAt(s, t);
const supportSites = (s, id) => s.sites.filter(t => usable(s, id, t));
const pay = (s, id, amount) => { const f = bank(s, id); if (!f || f.biomass < amount || !humanFrontCanSpend(s,id,amount)) return false; f.biomass -= amount; f.spent += amount; return true; };
const log = (s, kind, actorId, siteId, text, api = {}) => { s.hungerResponse.history.push({ time: s.elapsed, kind, actorId, siteId, text }); s.hungerResponse.history = s.hungerResponse.history.slice(-240); if (at(s, siteId)?.discovered) api.note?.(s, text, ['breach', 'war'].includes(kind) ? 'warning' : 'story'); };
export function createHungerResponse() { return { version: 2, serial: 0, clock: 0, reports: [], demands: [], convoys: [], coalitions: [], operations: [], history: [] }; }
const reportAt = (s, id, siteId) => s.hungerResponse?.reports.find(r => r.actorId === id && r.siteId === siteId);
const demandAt = (s, id, siteId) => s.hungerResponse?.demands.filter(d => d.actorId === id && d.siteId === siteId).at(-1);
const fresh = (s, r) => !!r?.evidence && s.elapsed - r.observedAt <= COSTS.reviewSeconds + COSTS.investigationSeconds + 30;
const concession = (s, id, siteId) => id === 'combine' && (s.institutions?.projects || []).some(p => p.actorId === id && p.siteId === siteId && p.kind === 'production_concession' && p.status === 'active' && p.arrears === 0);
function frontConcern(e) {
  const fronts = e?.fronts || [], area = fronts.reduce((n, f) => n + f.affectedAreaKm2, 0), people = fronts.reduce((n, f) => n + f.residentsLost, 0);
  // These are local institutional decisions about actual linked receipts, not
  // a planetary alignment meter. A growing field disaster matters even when
  // the small named gateway itself retains healthy native habitat.
  return clamp(Math.max(...fronts.map(f => f.affectedFraction), 0, .25 * Math.log10(1 + area / 10)) + (people ? Math.min(.75, .35 + .08 * Math.log10(1 + people)) : 0));
}
function concern(s, id, r) {
  if (!r?.evidence) return 0;
  const e = r.evidence, casualties = e.residentsLost + (e.fronts || []).reduce((n, f) => n + f.residentsLost, 0);
  // Factories tolerate a lucrative limited footprint. This is a particular paid
  // asset, not a global morality/alignment score or an invented income stream.
  const discount = concession(s, id, r.siteId) && !casualties && !(e.forcedUnified || 0) ? .14 : 0;
  return clamp(Math.max(frontConcern(e), e.severity, e.permanentLoss, e.biodiversityLoss * (id === 'renewal' ? 1 : .4), e.alienFraction * (id === 'directorate' ? 1.25 : 1)) + (e.residentsLost > 0 ? .35 : 0) + ((e.forcedUnified || 0) > 0 ? .35 : 0) + (id === 'cities' && e.population > 0 && e.nativeIntegrity < .6 ? .12 : 0) - discount);
}
function linkedFrontReceipts(s, siteId) {
  const rows = [];
  for (const d of earthDomainsForState(s)) {
    const receipts = (s.hungerDomains?.jobs || []).filter(j => j.siteId === siteId && j.domainId === d.id && d.gatewaySiteIds.includes(siteId) && ['harvest', 'convert'].includes(j.mode) && j.affectedArea > 0);
    if (!receipts.length) continue;
    const affectedAreaKm2 = receipts.reduce((n, j) => n + j.affectedArea, 0);
    rows.push({ domainId: d.id, affectedAreaKm2, totalAreaKm2: d.areaKm2, affectedFraction: affectedAreaKm2 / d.areaKm2, processedKg: receipts.reduce((n, j) => n + j.materialConsumed, 0), residentsLost: receipts.reduce((n, j) => n + j.residentsLost, 0) });
  }
  return rows;
}
/** The same actual local-observation guard applies before any remote receipt is
 * consulted. An institution sees only fronts supplied by this observed gateway,
 * never every expedition in a continent because it knows that continent exists. */
export function hungerResponseFrontEvidence(s, actorId, siteId) {
  return observer(s, actorId, siteId) ? linkedFrontReceipts(s, siteId) : [];
}
function frontBreaches(e, d) {
  if (d.frontLimits === null) return []; // An older local-only promise is not rewritten.
  const reasons = [];
  for (const f of e.fronts || []) {
    const limit = d.frontLimits?.find(x => x.domainId === f.domainId), domainName = EARTH_DOMAINS.find(x => x.id === f.domainId)?.name || f.domainId;
    if (f.affectedAreaKm2 > (limit?.affectedAreaKm2 || 0) + 1e-8 || f.processedKg > (limit?.processedKg || 0) + 1e-6) reasons.push(`the destructive front linked through this gateway grew in ${domainName}`);
    if (f.residentsLost > (limit?.residentsLost || 0)) reasons.push(`further residents were lost in the linked ${domainName} front`);
  }
  return reasons;
}

function observer(s, id, siteId) {
  const t = at(s, siteId); if (!t || t.act === 5 || (t.act || 1) > s.campaign.act) return null;
  return supportSites(s, id).find(source => source.id === siteId || source.neighbors.includes(siteId) && !(t.organs?.veil > 0)) || null;
}
export function hungerResponseDomainIdentityEvidence(s,actorId,siteId,api={}){
 if(!observer(s,actorId,siteId)||api.nativeTargetVisible&&!api.nativeTargetVisible(s,siteId))return [];
 const found=new Map();for(const j of s.domainUnification?.jobs||[]){if(j.siteId!==siteId||!j.domainId||!planetaryScaleRoute(s,`site:${siteId}`,`domain:${j.domainId}`)||(s.planetaryScale?.districts||[]).every(d=>d.regionId!==`domain:${j.domainId}`||!d.operating||!d.rightsValid||!(d.operatingFactor>0)))continue;
  const es=[...(s.lifeAccount?.receipts||[]),...(s.lifeAccount?.sourceRanges||[])].filter(e=>e.sourceSystem==='domain-unification'&&e.sourceId===j.id&&e.domainId===j.domainId&&e.outcome==='unified-living');if(!es.length)continue;
  let r=found.get(j.domainId);if(!r){r={domainId:j.domainId,unified:0,forcedUnified:0};found.set(j.domainId,r);}for(const e of es){r.unified+=e.people;if(e.coercive)r.forcedUnified+=e.people;}
 }return [...found.values()];
}
function snapshot(s, siteId, api, actorId) {
  const raw = api.hungerBiosphereEvidence?.(s, siteId, { observerId: actorId }); if (!raw) return null;
  const e = {};
  for (const key of ['severity', 'nativeIntegrity', 'alienFraction', 'permanentLoss', 'biodiversityLoss']) { if (!finite(raw[key], 0, 1)) return null; e[key] = raw[key]; }
  for (const key of ['harvestedStock', 'destructiveStock', 'convertedStock']) { if (!finite(raw[key])) return null; e[key] = raw[key]; }
  const t = at(s, siteId);
  e.fronts = hungerResponseFrontEvidence(s, actorId, siteId);
  e.rooted = !!t.owned;
  e.population = t.population;
  e.residentsLost = Math.max(s.hungerSwarm?.territories?.find(t => t.siteId === siteId)?.residentsLost || 0, (s.hungerSwarm?.losses || []).filter(x => x.siteId === siteId).reduce((n, x) => n + x.population, 0));
  const receipts=[...(s.lifeAccount?.receipts||[]),...(s.lifeAccount?.sourceRanges||[])].filter(e=>e.siteId===siteId);
  e.consumed=receipts.filter(e=>['incorporation','feeding-series'].includes(e.sourceSystem)&&e.outcome==='consumed').reduce((n,e)=>n+e.people,0);
  e.unified=receipts.filter(e=>e.sourceSystem==='unification'&&e.outcome==='unified-living').reduce((n,e)=>n+e.people,0);
  e.forcedUnified=receipts.filter(e=>e.sourceSystem==='unification'&&e.outcome==='unified-living'&&e.coercive).reduce((n,e)=>n+e.people,0);
  e.domainIdentities=hungerResponseDomainIdentityEvidence(s,actorId,siteId,api);for(const d of e.domainIdentities){e.unified+=d.unified;e.forcedUnified+=d.forcedUnified;}
  e.residentsLost+=e.consumed;
  return e;
}
function startInvestigation(s, r, source, api) {
  if (!pay(s, r.actorId, COSTS.investigation)) { r.reason = 'The existing civic treasury cannot fund another local investigation.'; return false; }
  r.sourceId = source.id; r.paid += COSTS.investigation; r.status = 'investigating'; r.startedAt = s.elapsed; r.readyAt = s.elapsed + COSTS.investigationSeconds; r.reason = '';
  if (!bank(s, r.actorId).knownSites.includes(r.siteId)) bank(s, r.actorId).knownSites.push(r.siteId);
  if (!r.evidence) log(s, 'investigation', r.actorId, r.siteId, `${name(r.actorId)} spends ${COSTS.investigation} from its own treasury investigating ecological loss at or linked through ${at(s, r.siteId).name}.`, api);
  return true;
}
function issueDemand(s, r, api, renewed = false) {
  const prior = demandAt(s, r.actorId, r.siteId);
  if (s.hungerResponse.demands.length >= 512 || prior && !renewed) return null;
  const p = INTERESTS[r.actorId];
  if (concern(s, r.actorId, r) < p.threshold) return null;
  const d = { id: `response-${++s.hungerResponse.serial}`, actorId: r.actorId, siteId: r.siteId, issuedAt: s.elapsed, deadline: s.elapsed + COSTS.warningSeconds, status: 'warning', compensation: p.compensation, sourceId: null, paid: 0, acceptedAt: null, endsAt: null, endedAt: null, maxLoss: null, maxConversion: null, maxDestructive: null, baselineResidentsLost: null, baselineForcedUnified: null, frontLimits: null, breach: '' };
  s.hungerResponse.demands.push(d);
  log(s, 'warning', r.actorId, r.siteId, `${name(r.actorId)} publishes a local warning for ${at(s, r.siteId).name}: ${p.demand} Its paid investigation supports this demand, including any separately reported destructive front linked through this gateway.`, api);
  return d;
}
function inspectPromises(s, r, api) {
  const d = demandAt(s, r.actorId, r.siteId); if (!d || d.status !== 'accepted' || !r.evidence || r.observedAt < d.acceptedAt) return;
  const e = r.evidence;
  const reasons = frontBreaches(e, d);
  if (e.permanentLoss > d.maxLoss + 1e-8) reasons.push('the agreed native-habitat loss ceiling was exceeded');
  if (e.convertedStock > d.maxConversion + 1e-6) reasons.push('the no-further-conversion boundary was crossed');
  if (e.destructiveStock > d.maxDestructive + 1e-6) reasons.push('destructive extraction exceeded the paid limit');
  if (d.baselineForcedUnified !== undefined && d.baselineForcedUnified !== null && (e.forcedUnified || 0)>d.baselineForcedUnified) reasons.push('further independent identities were forcibly unified');
  if (e.residentsLost > d.baselineResidentsLost) reasons.push('further residents were lost to assimilation');
  if (reasons.length) {
    d.status = 'breached'; d.endedAt = s.elapsed; d.breach = reasons.join('; ').slice(0, 900);
    log(s, 'breach', d.actorId, d.siteId, `${name(d.actorId)} verifies a breach at ${at(s, d.siteId).name}: ${d.breach}. The payment and this promise remain in its record.`, api);
  } else if (r.observedAt >= d.endsAt) {
    d.status = 'fulfilled'; d.endedAt = s.elapsed;
    log(s, 'fulfilled', d.actorId, d.siteId, `${name(d.actorId)} verifies ${COSTS.promiseSeconds} seconds within the accepted limits at ${at(s, d.siteId).name}. Earlier habitat loss, linked-front losses and compensation remain recorded.`, api);
  }
}
function observe(s, api) {
  for (const b of BLOCS) {
    const supports = supportSites(s, b.id), candidates = [...new Set(supports.flatMap(t => [t.id, ...t.neighbors]))];
    for (const siteId of candidates) {
      const source = observer(s, b.id, siteId); if (!source) continue;
      let r = reportAt(s, b.id, siteId);
      if (r?.status === 'investigating') continue;
      if (r && s.elapsed < r.nextReviewAt) continue;
      if (!r) {
        const e = snapshot(s, siteId, api, b.id);
        if (!e || Math.max(e.severity, e.permanentLoss, e.alienFraction) < .035 && !e.residentsLost && !e.unified && !e.fronts.length) continue;
        // A visible local anomaly is enough to commission inquiry, not to
        // disclose its measurements or authorize an unseen military target.
        r = { actorId: b.id, siteId, sourceId: source.id, status: 'waiting', noticedAt: s.elapsed, startedAt: null, readyAt: null, observedAt: null, nextReviewAt: 0, paid: 0, evidence: null, reason: '' };
        s.hungerResponse.reports.push(r);
      }
      startInvestigation(s, r, source, api);
    }
  }
}
export function hungerResponsePosture(s, actorId, siteId) {
  const r = reportAt(s, actorId, siteId), d = demandAt(s, actorId, siteId), p = INTERESTS[actorId];
  if (!r?.evidence) return r?.status === 'investigating' ? 'investigating' : 'watching';
  if (d?.status === 'accepted') return 'observing';
  if (d?.status === 'warning') return 'negotiating';
  if (!fresh(s, r)) return 'watching';
  if (d?.status === 'fulfilled' && !(d.frontLimits === null && frontConcern(r.evidence) >= p.threshold) && r.evidence.permanentLoss <= d.maxLoss + 1e-8 && r.evidence.convertedStock <= d.maxConversion + 1e-6 && r.evidence.destructiveStock <= d.maxDestructive + 1e-6 && r.evidence.residentsLost <= d.baselineResidentsLost && (r.evidence.forcedUnified||0) <= (d.baselineForcedUnified||0) && !frontBreaches(r.evidence, d).length) return 'satisfied';
  if (d && ['expired', 'rejected', 'breached', 'fulfilled'].includes(d.status)) return concern(s, actorId, r) >= p.war || d.status === 'breached' && (r.evidence.residentsLost > d.baselineResidentsLost || (r.evidence.fronts || []).some(f => f.residentsLost > (d.frontLimits?.find(x => x.domainId === f.domainId)?.residentsLost || 0))) ? 'war' : 'containment';
  return 'watching';
}
export function hungerResponseThreat(s, actorId, siteId) { const r = reportAt(s, actorId, siteId); return fresh(s, r) ? concern(s, actorId, r) : 0; }
function evacuationTarget(s, actorId, source) {
  return supportSites(s, actorId).filter(t => t.id !== source.id && source.neighbors.includes(t.id) && t.neighbors.includes(source.id) && !(s.forces?.operations || []).some(o => active(o) && o.kind !== 'defend' && o.actorId !== actorId && o.targetId === t.id) && hungerResponseThreat(s, actorId, t.id) < .25 && (!t.owned || t.health >= .75)).sort((a, b) => a.population - b.population || a.id.localeCompare(b.id))[0];
}
function evacuationReason(s, actorId, source, target) {
  if (!usable(s, actorId, source) || !usable(s, actorId, target) || !source.neighbors.includes(target.id) || !target.neighbors.includes(source.id)) return 'The civilian route no longer joins two consenting neighboring civic authorities.';
  if ((s.settlements?.programs || []).some(p => p.siteId === source.id && ['building', 'active', 'breached'].includes(p.status))) return 'An existing resident commitment protects this source population.';
  if ((s.forces?.operations || []).some(o => active(o) && o.kind !== 'defend' && o.actorId !== actorId && [source.id, target.id].includes(o.targetId))) return 'Fighting closes the civilian route.';
  if (hungerResponseThreat(s, actorId, target.id) >= .25) return 'The last local report no longer supports this destination’s safety.';
  return '';
}
function startEvacuations(s, api) {
  for (const b of BLOCS) {
    if (s.hungerResponse.convoys.some(c => c.actorId === b.id && c.status === 'moving')) continue;
    const threshold = b.id === 'cities' ? .25 : .5;
    const threatened = supportSites(s, b.id).map(source => ({ source, danger: Math.max(hungerResponseThreat(s, b.id, source.id), ...source.neighbors.map(id => hungerResponseThreat(s, b.id, id) * .65)) })).filter(x => x.source.population > 0 && x.danger >= threshold).sort((a, b) => b.danger - a.danger);
    for (const { source } of threatened) {
      if (s.hungerResponse.convoys.some(c => c.sourceId === source.id && (c.status === 'moving' || s.elapsed - c.endedAt < 180))) continue;
      const target = evacuationTarget(s, b.id, source); if (!target || evacuationReason(s, b.id, source, target)) continue;
      const reserved = (s.settlements?.cohorts || []).filter(c => c.location === 'site' && c.siteId === source.id).reduce((n, c) => n + c.count, 0);
      const planned = Math.min(COSTS.evacuationPeople, Math.max(0, source.population - reserved), 1e10 - target.population);
      if (!planned || s.hungerResponse.convoys.length >= 512 || !pay(s, b.id, COSTS.evacuation)) continue;
      const c = { id: `response-${++s.hungerResponse.serial}`, actorId: b.id, sourceId: source.id, targetId: target.id, startedAt: s.elapsed, endedAt: null, status: 'moving', cost: COSTS.evacuation, progress: 0, planned, moved: 0, reason: '' };
      s.hungerResponse.convoys.push(c);
      log(s, 'evacuation', b.id, source.id, `${name(b.id)} pays ${c.cost} from its treasury for a ${planned.toLocaleString('en-US')}-person convoy from ${source.name} to ${target.name}. The residents move along that actual neighboring route over time.`, api); break;
    }
  }
}
function updateCoalitions(s, api) {
  // The prospective survival owner supersedes this historical target list.
  if (s.humanCoalitions) return;
  for (const t of s.sites) {
    const members = BLOCS.filter(b => hungerResponsePosture(s, b.id, t.id) === 'war' && observer(s, b.id, t.id)).map(b => b.id);
    let c = s.hungerResponse.coalitions.find(c => c.siteId === t.id && c.status === 'active');
    if (c && c.members.some(id => !members.includes(id))) { c.status = 'ended'; c.endedAt = s.elapsed; c = null; }
    if (members.length < 2 || c || s.hungerResponse.coalitions.length >= 256) continue;
    c = { id: `response-${++s.hungerResponse.serial}`, siteId: t.id, members, formedAt: s.elapsed, endedAt: null, status: 'active' }; s.hungerResponse.coalitions.push(c);
    log(s, 'coalition', members[0], t.id, `${members.map(name).join(' and ')} coordinate the same observed target at ${t.name}. Each must still buy its own formations, carry supply and reach the front from its own territory.`, api);
  }
}
export function hungerResponseTick(s, forecast = {}, dt, api = {}) {
  if (!s.hungerResponse || s.ending || s.campaign.act < 3 || !finite(dt, Number.MIN_VALUE)) return;
  const m = s.hungerResponse;
  for (const r of m.reports.filter(r => r.status === 'investigating')) {
    const source = observer(s, r.actorId, r.siteId);
    if (!source) { r.status = 'waiting'; r.startedAt = null; r.readyAt = null; r.nextReviewAt = s.elapsed + 30; r.reason = 'The local observation route was lost; the investigation cost remains spent.'; continue; }
    if (s.elapsed + 1e-8 < r.readyAt) continue;
    const e = snapshot(s, r.siteId, api, r.actorId);
    r.status = e ? 'verified' : 'waiting'; r.startedAt = null; r.readyAt = null; r.nextReviewAt = s.elapsed + COSTS.reviewSeconds;
    if (!e) { r.reason = 'The local evidence is unavailable. Earlier reports are retained, not updated from distant knowledge.'; continue; }
    r.evidence = e; r.observedAt = s.elapsed; r.reason = '';
    issueDemand(s, r, api); inspectPromises(s, r, api);
  }
  for (const d of m.demands) if (d.status === 'warning' && s.elapsed >= d.deadline) { d.status = 'expired'; d.endedAt = s.elapsed; log(s, 'containment', d.actorId, d.siteId, `${name(d.actorId)} received no accepted limit for ${at(s, d.siteId).name}. Its commanders now consider a funded local cordon using their last verified evidence.`, api); }
  for (const c of m.convoys.filter(c => c.status === 'moving')) {
    const source = at(s, c.sourceId), target = at(s, c.targetId), reason = evacuationReason(s, c.actorId, source, target);
    if (reason) { c.status = 'interrupted'; c.endedAt = s.elapsed; c.reason = reason; log(s, 'evacuation', c.actorId, c.sourceId, `${name(c.actorId)} stops its convoy: ${reason} ${c.moved.toLocaleString('en-US')} residents remain at their new destination; transport funding was already committed.`, api); continue; }
    const disruption = api.colonyEvacuationFactor?.(s,c.id) === .5 ? .5 : 1;
    c.progress = Math.min(COSTS.evacuationSeconds, c.progress + dt * disruption);
    const desired = Math.max(0, Math.floor(c.planned * c.progress / COSTS.evacuationSeconds) - c.moved);
    c.moved += transferCivicPopulation(s, c.sourceId, c.targetId, desired);
    if (c.progress >= COSTS.evacuationSeconds) { c.status = 'completed'; c.endedAt = s.elapsed; log(s, 'evacuation', c.actorId, c.sourceId, `${name(c.actorId)} completes its paid route to ${target.name}: ${c.moved.toLocaleString('en-US')} actual residents arrived.`, api); }
  }
  m.clock = Math.min(30 + dt, m.clock + dt);
  if (m.clock >= 30) {
    m.clock %= 30;
    // Act on a still-fresh paid warning before spending the same treasury on
    // another investigation. Only a currently viable, fully funded route can
    // take priority; blocked routes reserve nothing and evidence still ages.
    startEvacuations(s, api); observe(s, api); updateCoalitions(s, api);
  }
  for (const o of s.forces?.operations || []) {
    if (!active(o) || !INTERESTS[o.actorId] || m.operations.some(r => r.operationId === o.id) || m.operations.length >= 1000) continue;
    const r = m.reports.find(r => r.actorId === o.actorId && ['containment', 'war'].includes(hungerResponsePosture(s, r.actorId, r.siteId)) && (o.targetId === r.siteId || o.kind === 'defend' && at(s, o.targetId)?.neighbors.includes(r.siteId)));
    if (!r) continue;
    m.operations.push({ operationId: o.id, actorId: o.actorId, siteId: r.siteId, time: s.elapsed });
    log(s, o.kind === 'secure' ? 'war' : 'containment', o.actorId, r.siteId, `${name(o.actorId)} commits ${o.initialSupport} actual supply and ${o.groupIds.length} paid formations to ${o.kind === 'secure' ? 'a targeted campaign at' : 'a containment approach to'} ${at(s, r.siteId).name}.`, api);
  }
}
/** A request to the ordinary force AI. It neither pays a second army nor moves
 * troops. The force operation validator remains authoritative. */
export function hungerResponseStrategy(s, actorId) {
  if (!s.hungerResponse || !INTERESTS[actorId]) return null;
  const reports = s.hungerResponse.reports.filter(r => r.actorId === actorId && ['containment', 'war'].includes(hungerResponsePosture(s, actorId, r.siteId)) && observer(s, actorId, r.siteId));
  const coalition = siteId => (s.humanCoalitions?.coalitions || s.hungerResponse.coalitions).some(c => c.status === 'active' && c.siteId === siteId && c.members.includes(actorId));
  reports.sort((a, b) => Number(coalition(b.siteId)) - Number(coalition(a.siteId)) || concern(s, actorId, b) - concern(s, actorId, a) || a.siteId.localeCompare(b.siteId));
  for (const r of reports) {
    const source = observer(s, actorId, r.siteId), p = INTERESTS[actorId];
    if (!source) continue;
    const assault = hungerResponsePosture(s, actorId, r.siteId) === 'war' && r.evidence.rooted && earthRoute(source.id,r.siteId,s).kind!=='long-distance';
    return { sourceId: source.id, targetId: assault ? r.siteId : source.id, kind: assault ? 'secure' : 'defend', formId: 'warden', desiredGroups: p.groups + Number(assault), support: p.support, withdrawAt: p.withdrawAt, hungerResponse: true };
  }
  return null;
}
function blockades(s, siteId) {
  return (s.forces?.operations || []).filter(o => o.kind === 'defend' && o.status === 'holding' && o.support > 0 && INTERESTS[o.actorId] && usable(s, o.actorId, at(s, o.sourceId)) && o.targetId === o.sourceId && at(s, o.sourceId)?.neighbors.includes(siteId) && earthRoute(o.sourceId,siteId,s).kind!=='long-distance' && ['containment', 'war'].includes(hungerResponsePosture(s, o.actorId, siteId)) && o.groupIds.some(id => s.forces.groups.some(g => g.id === id && g.actorId === o.actorId && g.operationId === o.id && g.location.kind === 'site' && g.location.siteId === o.targetId && g.readiness >= .35 && g.capital.length > 0)));
}
export function hungerResponseEffects(s, site) { const bs = blockades(s, typeof site === 'string' ? site : site?.id); return { blockaded: bs.length > 0, blockadeCount: bs.length, operationIds: bs.map(o => o.id), actors: [...new Set(bs.map(o => o.actorId))] }; }
export function hungerResponseActionReason(s, { kind, siteId, sourceId } = {}) {
  // A neighboring defense is a controlled approach, not a remote off switch.
  // Only an enemy force physically fighting at the construction site can stop
  // a new foothold. Digestion, upkeep and already-held local conversion persist.
  if (!['foothold', 'frontier', 'expand'].includes(kind)) return '';
  const attack = (s.forces?.operations || []).find(o => o.kind === 'secure' && o.status === 'fighting' && o.targetId === siteId && o.support > 0 && INTERESTS[o.actorId] && o.groupIds.some(id => s.forces.groups.some(g => g.id === id && g.operationId === o.id && g.location.kind === 'site' && g.location.siteId === siteId && g.readiness >= .35 && g.capital.length)));
  return attack ? `A supplied ${name(attack.actorId)} force is physically fighting at this site. Resolve its actual operation before founding new alien infrastructure.` : '';
}

export function hungerResponseOperationReason(s, { actorId, kind, siteId, targetId } = {}) {
  if (!INTERESTS[actorId] || !['secure', 'contest'].includes(kind)) return '';
  const d = demandAt(s, actorId, siteId || targetId);
  return d && ['warning', 'accepted'].includes(d.status) ? 'A measured local warning or accepted limit is still in force. This institution withholds a new assault while its investigators test that commitment.' : '';
}
function renegotiateReason(s, d) {
  if (d && demandAt(s, d.actorId, d.siteId)?.id !== d.id) return 'A newer local offer already exists; an older record cannot be replayed.';
  if (!d || ['warning', 'accepted'].includes(d.status)) return 'There is already an outstanding local offer or promise.';
  if (d.endedAt === null || s.elapsed - d.endedAt < 60) return 'Allow 60 seconds after the recorded outcome before requesting a new local offer.';
  if (!fresh(s, reportAt(s, d.actorId, d.siteId))) return 'A new offer needs a recent paid local report.';
  if ((s.forces?.operations || []).some(o => active(o) && o.actorId === d.actorId && o.kind !== 'defend' && o.targetId === d.siteId)) return 'The actual assault must end or withdraw before new terms can be offered; a conversation cannot recall troops for free.';
  if (s.hungerResponse.demands.length >= 512) return 'The supported agreement ledger is full; existing records remain intact.';
  return '';
}
function acceptReason(s, d, source, api = {}) {
  if (!d || d.status !== 'warning') return 'Choose an outstanding local warning; historical promises cannot be rewritten.';
  if (s.elapsed >= d.deadline) return 'This warning’s negotiation window has expired.';
  if (!fresh(s, reportAt(s, d.actorId, d.siteId))) return 'Wait for the institution’s next paid local report before accepting measurable limits.';
  if ((s.forces?.operations || []).some(o => active(o) && o.actorId === d.actorId && o.kind !== 'defend' && o.targetId === d.siteId)) return 'The institution’s existing assault must end before this new limit can take effect.';
  if (!source?.owned || source.health <= 0 || daughterAt(s, source) || api.authorityReason?.(s, source)) return 'Choose a living paying body under your own authority.';
  if (source.id !== d.siteId && !source.neighbors.includes(d.siteId)) return 'Compensation must come from the affected body or a neighboring body, along a real local route.';
  if (source.biomass < Math.max(80, source.reserve || 0) + d.compensation) return `Keep ${d.compensation} compensation biomass above this body’s protected reserve.`;
  return '';
}
export function hungerResponseAction(s, action, payload = {}, api = {}) {
  if (!action.startsWith('life-hunger-response-')) return null;
  if (s.ending) return bad('This life has ended.');
  if (!s.hungerResponse || s.campaign.act < 3) return bad('There is no observed human response here yet.');
  const d = s.hungerResponse.demands.find(d => d.id === payload.id);
  if (d && demandAt(s, d.actorId, d.siteId)?.id !== d.id) return bad('A newer local offer already exists; an older record cannot be replayed.');
  if (action === 'life-hunger-response-renegotiate') {
    const reason = renegotiateReason(s, d); if (reason) return bad(reason);
    const next = issueDemand(s, reportAt(s, d.actorId, d.siteId), api, true);
    return next ? good('A new measured offer is open. The earlier outcome, compensation and breaches remain recorded.', { demandId: next.id }) : bad('The latest evidence no longer calls for a restrictive local offer.');
  }
  if (action === 'life-hunger-response-accept') {
    const source = at(s, payload.sourceId || payload.siteId || s.selectedSite), reason = acceptReason(s, d, source, api); if (reason) return bad(reason);
    const r = reportAt(s, d.actorId, d.siteId), e = r.evidence, p = INTERESTS[d.actorId];
    source.biomass -= d.compensation; s.stats.spent += d.compensation; bank(s, d.actorId).biomass += d.compensation; bank(s, d.actorId).earned += d.compensation;
    Object.assign(d, { status: 'accepted', sourceId: source.id, paid: d.compensation, acceptedAt: s.elapsed, endsAt: s.elapsed + COSTS.promiseSeconds, maxLoss: clamp(e.permanentLoss + p.allowance), maxConversion: e.convertedStock, maxDestructive: e.destructiveStock + (d.actorId === 'renewal' ? 0 : 100), baselineResidentsLost: e.residentsLost, baselineForcedUnified: e.forcedUnified || 0, frontLimits: structuredClone(e.fronts || []) });
    log(s, 'agreement', d.actorId, d.siteId, `You pay ${d.paid} from ${source.name} to ${name(d.actorId)} and accept ${COSTS.promiseSeconds} seconds of measured limits at ${at(s, d.siteId).name}: no further forced identity loss or civilian deaths, native loss at most ${(d.maxLoss * 100).toFixed(1)}%, destructive stock at most ${Math.floor(d.maxDestructive)}. Linked continental/ocean destructive area, processed mass and resident losses are frozen at the separately observed totals; new destructive fronts through this gateway are also excluded.`, api);
    return good('The paid limits are accepted. Further local investigations can verify compliance or record a breach.');
  }
  if (action === 'life-hunger-response-reject') {
    if (!d || d.status !== 'warning') return bad('Choose an outstanding local warning.');
    d.status = 'rejected'; d.endedAt = s.elapsed;
    log(s, 'rejection', d.actorId, d.siteId, `You reject ${name(d.actorId)}’s limits at ${at(s, d.siteId).name}. Its response depends on its local evidence, real treasury and reachable forces.`, api);
    return good('The rejection is recorded.');
  }
  return bad('Choose a known local-response action.');
}
export function hungerResponseView(s, api = {}) {
  const m = s.hungerResponse; if (!m) return null;
  const visible = siteId => !!at(s, siteId)?.discovered;
  const reports = m.reports.filter(r => visible(r.siteId));
  const sources = s.sites.filter(t => t.owned && t.health > 0 && !daughterAt(s, t) && !api.authorityReason?.(s, t));
  return { available: s.campaign.act >= 3 && reports.length > 0, factions: BLOCS.filter(b => reports.some(r => r.actorId === b.id)).map(b => ({ id: b.id, name: b.name, interest: INTERESTS[b.id].interest, reports: reports.filter(r => r.actorId === b.id).map(r => {
    const demand = demandAt(s, b.id, r.siteId), source = sources.find(t => t.id === r.siteId) || sources.find(t => t.neighbors.includes(r.siteId));
    return { ...structuredClone(r), siteName: at(s, r.siteId).name, posture: hungerResponsePosture(s, b.id, r.siteId), postureName: POSTURES[hungerResponsePosture(s, b.id, r.siteId)], age: r.observedAt === null ? null : Math.max(0, s.elapsed - r.observedAt), demand: demand ? { ...structuredClone(demand), text: INTERESTS[b.id].demand, sourceId: demand.status === 'warning' ? source?.id || null : demand.sourceId, sourceName: demand.status === 'warning' ? source?.name || null : at(s, demand.sourceId)?.name || null, acceptReason: acceptReason(s, demand, source, api), renegotiateReason: renegotiateReason(s, demand), allowance: INTERESTS[b.id].allowance, duration: COSTS.promiseSeconds } : null };
  }) })), convoys: m.convoys.filter(c => visible(c.sourceId)).map(c => ({ ...structuredClone(c), actorName: name(c.actorId), sourceName: at(s, c.sourceId).name, targetName: visible(c.targetId) ? at(s, c.targetId).name : 'a neighboring civic refuge', duration: COSTS.evacuationSeconds })), coalitions: m.coalitions.filter(c => visible(c.siteId)).map(c => ({ ...structuredClone(c), ...(s.humanCoalitions ? {status:'historical'} : {}), siteName: at(s, c.siteId).name, memberNames: c.members.map(name) })), operations: m.operations.filter(r => visible(r.siteId)).map(r => ({ ...r, operation: (s.forces?.operations || []).find(o => o.id === r.operationId) || null })), history: m.history.filter(r => visible(r.siteId)).slice(-24) };
}
export function hungerResponseHistory(s) {
  const m = s.hungerResponse; if (!m) return [];
  const lines = [];
  const paid = m.reports.reduce((n, r) => n + r.paid, 0), compensation = m.demands.reduce((n, d) => n + d.paid, 0), moved = m.convoys.reduce((n, c) => n + c.moved, 0);
  if (paid) lines.push(`Human institutions spent ${paid} from their own treasuries on located ecological investigations; their differing responses followed the evidence they could reach.`);
  if (compensation) lines.push(`You transferred ${compensation} in local compensation. ${m.demands.filter(d => d.status === 'fulfilled').length} limits were verified as kept; ${m.demands.filter(d => d.status === 'breached').length} breaches remain recorded.`);
  if (moved) lines.push(`${moved.toLocaleString('en-US')} actual residents reached neighboring civic refuges in funded convoys. Their original populations were reduced by the same count.`);
  const knownFronts = new Map();
  for (const r of m.reports) for (const f of r.evidence?.fronts || []) { const key = `${r.siteId}:${f.domainId}`, old = knownFronts.get(key); if (!old || r.observedAt > old.time) knownFronts.set(key, { ...f, siteId: r.siteId, time: r.observedAt }); }
  for (const f of knownFronts.values()) lines.push(`A paid gateway report at ${at(s, f.siteId).name} recorded ${f.affectedAreaKm2.toFixed(3)} km² / ${(f.affectedFraction * 100).toFixed(4)}% of ${earthDomainForState(s, f.domainId).name} affected through that gateway, ${Math.floor(f.processedKg).toLocaleString('en-US')} kg processed and ${f.residentsLost.toLocaleString('en-US')} residents lost. This is linked-front evidence, not the gateway’s native integrity or the whole domain’s unobserved history.`);
  if (m.operations.length) lines.push(`${m.operations.length} ordinary paid force operations answered observed local losses. No response label supplied an army or rewrote their material outcome.`);
  return lines;
}

/** Native v0.23 records are exact and bounded. Older saves start without invented
 * investigations, compensation, people, forces or retrospective breaches. */
export function restoreHungerResponse(raw, s, legacy = false) {
  if (legacy) return createHungerResponse();
  const fail = () => { throw new Error('The local human-response memory is malformed.'); };
  const shape = (v, keys) => { if (!v || typeof v !== 'object' || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)) || Object.keys(v).length !== keys.length || keys.some(k => !Object.hasOwn(v, k))) fail(); };
  const num = (v, lo = 0, hi = 1e12) => { if (!finite(v, lo, hi)) fail(); return v; };
  const int = (v, lo = 0, hi = 1e12) => { num(v, lo, hi); if (!Number.isSafeInteger(v)) fail(); return v; };
  const choice = (v, options) => { if (!options.includes(v)) fail(); return v; };
  const txt = (v, max = 1200) => { if (typeof v !== 'string' || v.length > max) fail(); return v; };
  const site = v => { if (typeof v !== 'string' || !at(s, v) || at(s, v).act === 5) fail(); return v; };
  const actors = BLOCS.map(b => b.id), actor = v => choice(v, actors);
  const list = (xs, max) => { if (!Array.isArray(xs) || xs.length > max) fail(); };
  const time = v => num(v, 0, s.elapsed);
  const nullableTime = v => v === null ? null : time(v);
  const route = (from, to) => from === to || at(s, from).neighbors.includes(to);
  const result = createHungerResponse(); shape(raw, Object.keys(result));
  // The previous response schema had no remote-front terms. Keep those older
  // promises local-only and never turn old remote history into a retroactive breach.
  if (raw.version === 1) {
    list(raw.reports, s.sites.length * actors.length); list(raw.demands, 512);
    if (raw.reports.some(r => r?.evidence && Object.hasOwn(r.evidence, 'fronts')) || raw.demands.some(d => Object.hasOwn(d, 'frontLimits'))) fail();
    raw = { ...raw, version: 2, reports: raw.reports.map(r => ({ ...r, evidence: r.evidence === null ? null : { ...r.evidence, fronts: [] } })), demands: raw.demands.map(d => ({ ...d, frontLimits: null })) };
  }
  choice(raw.version, [2]); int(raw.serial, 0, 1e9); num(raw.clock, 0, 30);
  list(raw.reports, s.sites.length * actors.length); list(raw.demands, 512); list(raw.convoys, 512); list(raw.coalitions, 256); list(raw.operations, 1000); list(raw.history, 240);
  const keys = new Set(), ids = new Set(), serialId = id => { txt(id, 80); if (!/^response-[1-9]\d*$/.test(id) || Number(id.slice(9)) > raw.serial || ids.has(id)) fail(); ids.add(id); };
  const expense = Object.fromEntries(actors.map(id => [id, 0])), compensation = Object.fromEntries(actors.map(id => [id, 0]));
  const frontRows = (rows, gatewayId) => {
    list(rows, earthDomainsForState(s).length); const seen = new Set(), actual = linkedFrontReceipts(s, gatewayId);
    for (const f of rows) {
      shape(f, ['domainId', 'affectedAreaKm2', 'totalAreaKm2', 'affectedFraction', 'processedKg', 'residentsLost']);
      const d = earthDomainForState(s, f.domainId), receipt = actual.find(x => x.domainId === f.domainId);
      if (!d || !d.gatewaySiteIds.includes(gatewayId) || seen.has(f.domainId) || !receipt || f.totalAreaKm2 !== d.areaKm2) fail(); seen.add(f.domainId);
      num(f.affectedAreaKm2, Number.MIN_VALUE, d.areaKm2); num(f.affectedFraction, 0, 1); num(f.processedKg, 0, 1e15); int(f.residentsLost, 0, 1e10);
      if (Math.abs(f.affectedFraction - f.affectedAreaKm2 / d.areaKm2) > 1e-12 || f.affectedAreaKm2 > receipt.affectedAreaKm2 + 1e-6 || f.processedKg > receipt.processedKg + 1e-6 || f.residentsLost > receipt.residentsLost) fail();
    }
  };
  for (const r of raw.reports) {
    shape(r, ['actorId', 'siteId', 'sourceId', 'status', 'noticedAt', 'startedAt', 'readyAt', 'observedAt', 'nextReviewAt', 'paid', 'evidence', 'reason']);
    actor(r.actorId); site(r.siteId); site(r.sourceId); if (!route(r.sourceId, r.siteId)) fail();
    const key = `${r.actorId}:${r.siteId}`; if (keys.has(key)) fail(); keys.add(key);
    choice(r.status, ['waiting', 'investigating', 'verified']); time(r.noticedAt); nullableTime(r.startedAt); nullableTime(r.observedAt); num(r.nextReviewAt, 0, s.elapsed + COSTS.reviewSeconds); int(r.paid, 0); if (r.paid % COSTS.investigation) fail(); txt(r.reason);
    if (r.status === 'investigating') { if (r.startedAt === null || r.startedAt < r.noticedAt || r.readyAt !== r.startedAt + COSTS.investigationSeconds || r.paid < COSTS.investigation) fail(); }
    else if (r.startedAt !== null || r.readyAt !== null) fail();
    if (r.evidence === null) { if (r.observedAt !== null || r.status === 'verified') fail(); }
    else {
      shape(r.evidence, [...(Object.hasOwn(r.evidence,'unified')?['consumed','unified','forcedUnified']:[]), 'severity', 'nativeIntegrity', 'alienFraction', 'permanentLoss', 'biodiversityLoss', 'harvestedStock', 'destructiveStock', 'convertedStock', 'rooted', 'population', 'residentsLost', 'fronts',...(r.evidence.domainIdentities===undefined?[]:['domainIdentities'])]);
      for (const k of ['severity', 'nativeIntegrity', 'alienFraction', 'permanentLoss', 'biodiversityLoss']) num(r.evidence[k], 0, 1);
      for (const k of ['harvestedStock', 'destructiveStock', 'convertedStock']) num(r.evidence[k]);
      frontRows(r.evidence.fronts, r.siteId);
      if(r.evidence.domainIdentities!==undefined){const ds=r.evidence.domainIdentities;if(!Array.isArray(ds)||ds.length>EARTH_DOMAINS.length||new Set(ds.map(d=>d.domainId)).size!==ds.length)fail();for(const d of ds){shape(d,['domainId','unified','forcedUnified']);if(!earthDomainForState(s,d.domainId))fail();int(d.unified,0,1e10);int(d.forcedUnified,0,d.unified);}if(ds.reduce((n,d)=>n+d.unified,0)>r.evidence.unified||ds.reduce((n,d)=>n+d.forcedUnified,0)>r.evidence.forcedUnified)fail();}
      if(Object.hasOwn(r.evidence,'unified')){for(const k of ['consumed','unified','forcedUnified'])int(r.evidence[k],0,1e10);if(r.evidence.forcedUnified>r.evidence.unified||r.evidence.consumed>r.evidence.residentsLost)fail();}
      choice(r.evidence.rooted, [true, false]); int(r.evidence.population, 0, 1e10); int(r.evidence.residentsLost, 0, 1e10);
      if (r.observedAt === null || r.observedAt < r.noticedAt + COSTS.investigationSeconds - 1e-8 || r.paid < COSTS.investigation || !bank(s, r.actorId).knownSites.includes(r.siteId)) fail();
    }
    if (r.paid && !bank(s, r.actorId).knownSites.includes(r.siteId)) fail(); expense[r.actorId] += r.paid;
  }
  const activeDemands = new Set();
  for (const d of raw.demands) {
    shape(d, [...(Object.hasOwn(d,'baselineForcedUnified')?['baselineForcedUnified']:[]), 'id', 'actorId', 'siteId', 'issuedAt', 'deadline', 'status', 'compensation', 'sourceId', 'paid', 'acceptedAt', 'endsAt', 'endedAt', 'maxLoss', 'maxConversion', 'maxDestructive', 'baselineResidentsLost', 'frontLimits', 'breach']);
    serialId(d.id); actor(d.actorId); site(d.siteId); time(d.issuedAt); if (d.deadline !== d.issuedAt + COSTS.warningSeconds || d.compensation !== INTERESTS[d.actorId].compensation || !keys.has(`${d.actorId}:${d.siteId}`)) fail();
    choice(d.status, ['warning', 'accepted', 'fulfilled', 'breached', 'rejected', 'expired']); nullableTime(d.acceptedAt); nullableTime(d.endedAt); txt(d.breach);
    const accepted = ['accepted', 'fulfilled', 'breached'].includes(d.status);
    if (accepted) {
      site(d.sourceId); if (!route(d.sourceId, d.siteId) || d.paid !== d.compensation || d.acceptedAt === null || d.acceptedAt < d.issuedAt || d.acceptedAt >= d.deadline || d.endsAt !== d.acceptedAt + COSTS.promiseSeconds) fail();
      if(d.baselineForcedUnified!==undefined)int(d.baselineForcedUnified,0,1e10);num(d.maxLoss, 0, 1); num(d.maxConversion); num(d.maxDestructive); int(d.baselineResidentsLost, 0, 1e10); if (d.frontLimits !== null) frontRows(d.frontLimits, d.siteId);
      if (d.status === 'accepted' ? d.endedAt !== null || d.breach : d.endedAt === null || d.endedAt < d.acceptedAt) fail();
      if (d.status === 'fulfilled' && (d.endedAt < d.endsAt || d.breach) || d.status === 'breached' && !d.breach) fail();
      compensation[d.actorId] += d.paid;
    } else {
      if (d.baselineForcedUnified!==undefined&&d.baselineForcedUnified!==null)fail();
      if (d.sourceId !== null || d.paid !== 0 || d.acceptedAt !== null || d.endsAt !== null || d.maxLoss !== null || d.maxConversion !== null || d.maxDestructive !== null || d.baselineResidentsLost !== null || d.frontLimits !== null || d.breach) fail();
      if (d.status === 'warning' ? d.endedAt !== null : d.endedAt === null || d.endedAt < d.issuedAt) fail();
      if (d.status === 'expired' && d.endedAt < d.deadline) fail();
    }
    if (['warning', 'accepted'].includes(d.status)) { const key = `${d.actorId}:${d.siteId}`; if (activeDemands.has(key)) fail(); activeDemands.add(key); }
  }
  const moving = new Set();
  for (const c of raw.convoys) {
    shape(c, ['id', 'actorId', 'sourceId', 'targetId', 'startedAt', 'endedAt', 'status', 'cost', 'progress', 'planned', 'moved', 'reason']);
    serialId(c.id); actor(c.actorId); site(c.sourceId); site(c.targetId); if (c.sourceId === c.targetId || !route(c.sourceId, c.targetId) || !route(c.targetId, c.sourceId) || c.cost !== COSTS.evacuation) fail();
    time(c.startedAt); nullableTime(c.endedAt); choice(c.status, ['moving', 'completed', 'interrupted']); num(c.progress, 0, COSTS.evacuationSeconds); int(c.planned, 1, COSTS.evacuationPeople); int(c.moved, 0, c.planned); txt(c.reason);
    if (c.progress > s.elapsed - c.startedAt + 1e-6 || c.moved > Math.floor(c.planned * c.progress / COSTS.evacuationSeconds)) fail();
    if (c.status === 'moving' ? c.endedAt !== null || c.progress >= COSTS.evacuationSeconds : c.endedAt === null || c.endedAt < c.startedAt) fail();
    if (c.status === 'completed' && c.progress !== COSTS.evacuationSeconds || c.status === 'interrupted' && (!c.reason || c.progress >= COSTS.evacuationSeconds)) fail();
    if (c.status === 'moving') { if (moving.has(c.actorId)) fail(); moving.add(c.actorId); } expense[c.actorId] += c.cost;
  }
  const coalitions = new Set();
  for (const c of raw.coalitions) {
    shape(c, ['id', 'siteId', 'members', 'formedAt', 'endedAt', 'status']); serialId(c.id); site(c.siteId); time(c.formedAt); nullableTime(c.endedAt); choice(c.status, ['active', 'ended']); list(c.members, 4);
    if (c.members.length < 2 || new Set(c.members).size !== c.members.length) fail();
    for (const id of c.members) { actor(id); if (!keys.has(`${id}:${c.siteId}`)) fail(); }
    if (c.status === 'active') { if (c.endedAt !== null || coalitions.has(c.siteId)) fail(); coalitions.add(c.siteId); }
    else if (c.endedAt === null || c.endedAt < c.formedAt) fail();
  }
  const operations = new Set();
  for (const o of raw.operations) {
    shape(o, ['operationId', 'actorId', 'siteId', 'time']); txt(o.operationId, 80); actor(o.actorId); site(o.siteId); time(o.time);
    if (!/^o[1-9]\d*$/.test(o.operationId) || Number(o.operationId.slice(1)) > (s.forces?.serial || 0) || operations.has(o.operationId) || !keys.has(`${o.actorId}:${o.siteId}`)) fail(); operations.add(o.operationId);
    const actual = s.forces?.operations.find(x => x.id === o.operationId); if (actual && (actual.actorId !== o.actorId || actual.startedAt > o.time)) fail();
  }
  for (const row of raw.history) { shape(row, ['time', 'kind', 'actorId', 'siteId', 'text']); time(row.time); choice(row.kind, ['investigation', 'warning', 'breach', 'fulfilled', 'containment', 'evacuation', 'coalition', 'war', 'agreement', 'rejection']); actor(row.actorId); site(row.siteId); txt(row.text); }
  for (const id of actors) if (expense[id] > bank(s, id).spent + 1e-5 || compensation[id] > bank(s, id).earned + 1e-5) fail();
  if (Object.values(compensation).reduce((n, v) => n + v, 0) > s.stats.spent + 1e-5) fail();
  return structuredClone(raw);
}
