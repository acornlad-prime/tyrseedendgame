import { EVOLUTION_REGIONS as REGIONS, EVOLUTION_REGION_JOB_LIMIT, EVOLUTION_REGION_HISTORY_LIMIT } from './evolution-regions-content.js';
import { daughterAt, territorialAccess } from './governance.js';
import { lifeWorldEffects } from './life-world.js';
import { experienceWorldEffects } from './experience-world.js';
import { campaignFrontiersEffects } from './campaign-frontiers.js';
import { institutionsEffects } from './institutions.js';

const EPS = 1e-8;
const at = (s, id) => s.sites?.find(x => x.id === (typeof id === 'string' ? id : id?.id));
const def = id => REGIONS.find(d => d.id === id);
const response = id => REGIONS.flatMap(d => d.responses).find(d => d.id === id);
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : 0));
const band = x => Math.round(clamp(x) * 20) / 20;
const good = (message = '') => ({ ok: true, message });
const bad = message => ({ ok: false, message });
const live = j => ['building', 'active', 'suspended'].includes(j.status);
const built = j => live(j) && j.completedAt !== null;
const EMPTY = () => ({ supply: 0, defense: 0, industryMultiplier: 1, regenMultiplier: 1 });
const node = siteId => ({ siteId, level: 0, peak: 0, pending: null, arrivesAt: null, changedAt: null });
const blank = d => ({ id: d.id, noticedAt: null, sourceLevel: 0, sourcePeak: 0, sourceCause: 'quiet', sourceChangedAt: null, nodes: d.path.slice(1).map(node) });
export function createEvolutionRegions(s) { return { version: 1, serial: 0, historySerial: 0, lastTickAt: s?.elapsed || 0, records: Object.fromEntries(REGIONS.map(d => [d.id, blank(d)])), jobs: [], history: [] }; }
const record = (s, id) => s.evolutionRegions?.records[id];
function visible(s, id) { const site = at(s, id); return !!site?.discovered && (site.act || 1) <= (s.campaign?.act || 1); }
const revealed = (s, d, id) => d.path.slice(0, d.path.indexOf(id) + 1).every(siteId => visible(s, siteId));
function sourceCondition(s, d) {
  const site = at(s, d.sourceId); if (!site || (s.campaign?.act || 1) < d.act) return { level: 0, cause: 'quiet', scar: 0, care: 0 };
  const damage = s.mobility?.stripped?.[site.id];
  const scar = clamp(((damage?.consumed || 0) + (damage?.lostStock || 0)) / d.stripScale);
  const region = s.regionalDevelopment?.regions?.[site.id];
  const condition = d.careKind === 'cooling' ? region?.infrastructure ?? 1 : region?.ecology ?? 1;
  const injury = Math.max(scar, 1 - condition, site.ruined ? 1 : 0);
  // Read actual maintained source assets; no second payment, output, or stock.
  const effects = [lifeWorldEffects(s, site), experienceWorldEffects(s, site), campaignFrontiersEffects(s, site), institutionsEffects(s, site)];
  const care = Math.min(.35, effects.reduce((n, e) => n + (d.careKind === 'cooling' ? Math.max(0, e.supply - 1) * .045 : Math.max(0, e.regen) * .18), 0));
  // Containment can improve the outflow, but stripped unique ground stays scarred.
  const level = band(Math.max(scar * .45, injury - (site.ruined ? 0 : care)));
  return { level, cause: level <= EPS ? 'quiet' : site.ruined ? 'ruin' : care > EPS ? 'care' : scar >= 1 - condition && scar > 0 ? 'strip' : 'damage', scar, care };
}
function commandReason(s, site, api = {}) {
  if (!site?.discovered || (site.act || 1) > s.campaign.act) return 'Discover the actual downstream place first.';
  if (!site.owned || site.ruined) return 'Establish a living root at the response site.';
  if (daughterAt(s, site) || site.owner === 'sibling') return 'The local mind controls this reserve and must keep its own authority.';
  const authority = api.authorityReason?.(s, site); if (authority) return authority;
  if ((site.health ?? 1) <= 0 || (site.brownout || 0) > 60) return 'Restore the supporting root’s living tissue and power.';
  if (site.owner && s.campaign.factions[site.owner] && (site.administration === 'rule' || !territorialAccess(s, site) || s.campaign.factions[site.owner].relation < 0)) return 'Keep the local council’s consent and non-hostile access agreement; imposed rule cannot stand in for permission.';
  return '';
}
function physicalReason(s, j) {
  const site = at(s, j.siteId);
  if (!site?.owned || site.ruined) return 'The response lost its supporting root. Paid work cannot be reclaimed from the lost site.';
  if ((site.owner || null) !== j.ownerAtStart || daughterAt(s, site)) return 'The response’s original controller changed. Its paid work cannot silently pass to another mind or council.';
  return '';
}
export function evolutionRegionsProjectReason(s, j, api = {}) {
  if (!j || !live(j) || !response(j.responseId)) return 'This response is no longer continuing.';
  return physicalReason(s, j) || commandReason(s, at(s, j.siteId), api);
}
export function evolutionRegionsWork(s) { return (s.evolutionRegions?.jobs || []).filter(j => j.status === 'building'); }
export function evolutionRegionsSpaceReserved(s, site) { const id = typeof site === 'string' ? site : site?.id; return (s.evolutionRegions?.jobs || []).filter(j => j.siteId === id && live(j) && !physicalReason(s, j)).reduce((n, j) => n + response(j.responseId).space, 0); }
export function evolutionRegionsBiomassDemand(s, site) { const id = typeof site === 'string' ? site : site?.id; return (s.evolutionRegions?.jobs || []).filter(j => j.siteId === id && built(j) && !evolutionRegionsProjectReason(s, j)).reduce((n, j) => n + response(j.responseId).upkeep, 0); }
export function evolutionRegionsServiceDemand(s, site) { const id = typeof site === 'string' ? site : site?.id; return (s.evolutionRegions?.jobs || []).filter(j => j.siteId === id && built(j) && !evolutionRegionsProjectReason(s, j)).reduce((n, j) => n + response(j.responseId).service, 0); }
function mitigation(s, networkId, siteId) {
  return Math.max(0, ...(s.evolutionRegions?.jobs || []).filter(j => j.networkId === networkId && j.siteId === siteId && j.status === 'active' && !evolutionRegionsProjectReason(s, j)).map(j => response(j.responseId).mitigation));
}
function effectFor(d, i, level) {
  const result = EMPTY(); for (const [key, value] of Object.entries(d.effects[i])) result[key] += value * level; return result;
}
/** Pure hooks for the existing allocator and civic production pool. Multipliers
 * only reduce/recover existing output. They never add geology or a new bank. */
export function evolutionRegionsEffects(s, site) {
  const id = typeof site === 'string' ? site : site?.id, result = EMPTY();
  for (const d of REGIONS) {
    const r = record(s, d.id), i = d.path.indexOf(id) - 1;
    if (!r || i < 0 || (s.campaign?.act || 1) < d.act || (at(s, id)?.act || 1) > s.campaign.act) continue;
    const effect = effectFor(d, i, r.nodes[i].level * (1 - mitigation(s, d.id, id)));
    result.supply += effect.supply; result.defense += effect.defense;
    result.industryMultiplier *= effect.industryMultiplier; result.regenMultiplier *= effect.regenMultiplier;
  }
  result.industryMultiplier = clamp(result.industryMultiplier, .25, 1); result.regenMultiplier = clamp(result.regenMultiplier, .25, 1);
  return result;
}
function history(s, d, siteId, kind, previous = 0, level = 0, jobId = null, api = {}) {
  const m = s.evolutionRegions;
  const h = { id: `region-history-${++m.historySerial}`, networkId: d.id, siteId, kind, at: s.elapsed, previous, level, jobId };
  m.history.push(h); if (m.history.length > EVOLUTION_REGION_HISTORY_LIMIT) m.history.shift();
  if (revealed(s, d, siteId)) api.note?.(s, historyText(s, h), 'story');
}
function startReason(s, d, t, api = {}) {
  if (s.ending) return 'This life has ended.';
  if (s.event) return 'Answer the current moment first.';
  if (!d || !t || !d.responses.includes(t)) return 'Choose a named downstream response.';
  const r = record(s, d.id);
  if (!r || s.campaign.act < d.act || !visible(s, d.sourceId)) return 'Discover the changed source and its downstream connection first.';
  if (r.noticedAt === null) return 'No consequence from this source has reached your regional record yet.';
  if (r.sourceLevel <= EPS && !r.nodes.some(n => n.level > EPS || n.pending > EPS)) return 'This connection has recovered; no new downstream protection is needed now.';
  if (s.evolutionRegions.jobs.length >= EVOLUTION_REGION_JOB_LIMIT) return 'The bounded response-work record is full.';
  if (!revealed(s, d, t.siteId)) return 'Discover each intervening place along this actual connection first.';
  const site = at(s, t.siteId), reason = commandReason(s, site, api); if (reason) return reason;
  if (s.evolutionRegions.jobs.some(j => j.responseId === t.id && live(j))) return 'This paid response already exists here; maintain it or end it explicitly.';
  const spaceReason = api.evolutionRegionsSpaceReason || api.frontierSpaceReason;
  if (!spaceReason) return 'The shared terrain planner is unavailable; no unverified room can be reserved.';
  const room = spaceReason(s, site, t.space); if (room) return room;
  if (site.biomass + EPS < t.cost) return `Keep ${t.cost} biomass in the reserve at ${site.name}.`;
  return api.projectReason?.(s, t.cost, site, t.attention) || '';
}
export function evolutionRegionsAction(s, action, payload = {}, api = {}) {
  if (!action.startsWith('life-evolve-region-')) return null;
  if (!s.evolutionRegions) return bad('The regional consequence record is unavailable.');
  if (s.ending) return bad('This life has ended.');
  if (s.event) return bad('Answer the current moment first.');
  if (action === 'life-evolve-region-respond') {
    const d = def(payload.id), t = response(payload.responseId), reason = startReason(s, d, t, api); if (reason) return bad(reason);
    const site = at(s, t.siteId); site.biomass -= t.cost; s.stats.spent += t.cost;
    const j = { id: `evolve-region-${++s.evolutionRegions.serial}`, networkId: d.id, responseId: t.id, siteId: t.siteId, ownerAtStart: site.owner || null, status: 'building', cost: t.cost, duration: t.duration, energy: t.energy, attention: t.attention, progress: 0, startedAt: s.elapsed, completedAt: null, endedAt: null, refund: 0, upkeepPaid: 0, supportedSeconds: 0, reason: '' };
    s.evolutionRegions.jobs.push(j); history(s, d, site.id, 'funded', 0, 0, j.id, api); return good();
  }
  if (action === 'life-evolve-region-cancel' || action === 'life-evolve-region-withdraw') {
    const j = s.evolutionRegions.jobs.find(j => j.id === payload.id), cancel = action.endsWith('-cancel');
    if (!j || (cancel ? j.status !== 'building' : !built(j))) return bad(cancel ? 'Choose unfinished response work.' : 'Choose a completed, continuing response.');
    const reason = physicalReason(s, j) || commandReason(s, at(s, j.siteId), api); if (reason) return bad(reason);
    j.refund = cancel ? j.cost * (1 - j.progress / j.duration) : 0;
    at(s, j.siteId).biomass += j.refund; s.stats.recovered += j.refund; s.stats.lost += j.cost - j.refund;
    j.status = cancel ? 'cancelled' : 'withdrawn'; j.endedAt = s.elapsed;
    j.reason = cancel ? 'Only the unfinished material returned to its exact funding reserve.' : 'The response ended. Its paid work stays lost and incoming consequences are no longer intercepted.';
    history(s, def(j.networkId), j.siteId, j.status, 0, 0, j.id, api); return good();
  }
  return bad('Choose an authored regional consequence action.');
}
function advanceWork(s, f, dt, api) {
  const opening = new Set(s.evolutionRegions.jobs.filter(built).map(j => j.id));
  const paid = new Map(s.sites.map(site => [site.id, Math.max(0, f.siteRates?.[site.id]?.evolutionRegionsUpkeep || 0) * dt]));
  for (const j of s.evolutionRegions.jobs.filter(live)) {
    const physical = physicalReason(s, j);
    if (physical) { j.status = 'lost'; j.endedAt = s.elapsed; j.reason = physical; s.stats.lost += j.cost; history(s, def(j.networkId), j.siteId, 'lost', 0, 0, j.id, api); continue; }
    const reason = evolutionRegionsProjectReason(s, j, api), t = response(j.responseId);
    if (j.status === 'building') {
      const rate = f.evolutionRegionsRates?.[j.id]; j.reason = reason || rate?.reason || (!rate ? 'Waiting for shared local energy and attention allocation.' : '');
      if (reason || !rate) continue;
      j.progress = Math.min(j.duration, j.progress + Math.min(dt, Math.max(0, s.elapsed - j.startedAt - j.progress)) * clamp(rate.rate));
      if (j.progress + EPS >= j.duration) { j.progress = j.duration; j.completedAt = s.elapsed; j.status = 'suspended'; j.reason = 'Construction is complete; the first full local upkeep and service allocation is still due.'; history(s, def(j.networkId), j.siteId, 'built', 0, 0, j.id, api); }
      continue;
    }
    if (!opening.has(j.id)) continue;
    const amount = Math.min(t.upkeep * dt, paid.get(j.siteId) || 0); paid.set(j.siteId, Math.max(0, (paid.get(j.siteId) || 0) - amount)); j.upkeepPaid += amount;
    const rate = f.siteRates?.[j.siteId];
    const blocked = reason || (amount + EPS < t.upkeep * dt ? 'Restore local biomass for the complete upkeep allocation.' : '') || ((rate?.maintenanceFactor ?? 0) < .999 ? 'Restore the supporting root’s local maintenance power.' : '') || ((rate?.service ?? 0) < .999 ? 'Restore the response’s shared local service energy.' : '');
    const next = blocked ? 'suspended' : 'active';
    if (next !== j.status) history(s, def(j.networkId), j.siteId, next, 0, 0, j.id, api);
    j.status = next; j.reason = blocked; if (!blocked) j.supportedSeconds += dt;
  }
}
export function evolutionRegionsTick(s, f = {}, dt, api = {}) {
  const m = s.evolutionRegions; if (!m || s.ending || !Number.isFinite(dt) || dt <= 0) return;
  dt = Math.min(dt, Math.max(0, s.elapsed - m.lastTickAt)); if (dt <= 0) return;
  m.lastTickAt = s.elapsed; advanceWork(s, f, dt, api);
  for (const d of REGIONS) {
    if (s.campaign.act < d.act) continue;
    const r = record(s, d.id), source = sourceCondition(s, d);
    if (Math.abs(source.level - r.sourceLevel) > EPS) {
      const previous = r.sourceLevel; r.sourceLevel = source.level; r.sourcePeak = Math.max(r.sourcePeak, source.level); r.sourceCause = source.cause; r.sourceChangedAt = s.elapsed;
      if (r.noticedAt === null && source.level > 0) r.noticedAt = s.elapsed;
      if (r.noticedAt !== null) history(s, d, d.sourceId, 'source', previous, source.level, null, api);
    }
    if (r.noticedAt === null) continue;
    for (let i = 0; i < r.nodes.length; i++) {
      const n = r.nodes[i], upstreamId = d.path[i], target = at(s, n.siteId), upstream = at(s, upstreamId);
      if (!target || (target.act || 1) > s.campaign.act || !upstream?.neighbors.includes(target.id) || !target.neighbors.includes(upstreamId)) continue;
      if (n.arrivesAt !== null && n.arrivesAt <= s.elapsed + EPS) {
        const previous = n.level; n.level = n.pending; n.peak = Math.max(n.peak, n.level); n.pending = null; n.arrivesAt = null; n.changedAt = s.elapsed;
        if (Math.abs(previous - n.level) > EPS) history(s, d, n.siteId, 'arrived', previous, n.level, null, api);
      }
      const incoming = (i === 0 ? r.sourceLevel : r.nodes[i - 1].level * (1 - mitigation(s, d.id, upstreamId))) * d.attenuation[i];
      if (Math.abs(incoming - (n.pending ?? n.level)) > EPS) {
        // One pending cycle per hop, coalesced within that cycle. Further source
        // changes cannot postpone a first warning indefinitely or grow a queue.
        n.pending = incoming; if (n.arrivesAt === null) n.arrivesAt = s.elapsed + d.delays[i];
      }
    }
  }
}
function historyText(s, h) {
  const d = def(h.networkId), name = at(s, h.siteId)?.name || h.siteId;
  if (h.kind === 'source') return `${at(s, d.sourceId)?.name}: ${h.level > h.previous ? 'damage is entering the neighboring connection' : h.level > 0 ? 'restoration has reduced the outgoing damage; the old scar remains' : 'the outgoing conditions have recovered'}. The change still has to travel downstream.`;
  if (h.kind === 'arrived') return `${name}: ${h.level > h.previous ? d.damaged[d.path.indexOf(h.siteId) - 1] : d.recovered[d.path.indexOf(h.siteId) - 1]}`;
  const j = s.evolutionRegions.jobs.find(j => j.id === h.jobId), t = response(j?.responseId);
  return `${t?.name || d.name} at ${name}: ${{ funded: `${t?.cost || 0} local biomass paid; shared energy and attention are still required`, built: 'construction finished; continuing service is still required', active: 'paid interception is working', suspended: 'interception paused until local upkeep, power, and consent return', cancelled: 'unfinished work cancelled; its recorded refund returned locally', withdrawn: 'interception ended without a construction refund', lost: 'support or authority was lost; the paid response cannot be inherited' }[h.kind]}.`;
}
export function evolutionRegionsHistory(s) { return (s.evolutionRegions?.history || []).filter(h => revealed(s, def(h.networkId), h.siteId)).map(h => ({ id: h.id, at: h.at, siteId: h.siteId, text: historyText(s, h), kind: 'regional-consequence' })); }
export function evolutionRegionsSiteDescription(s, site) {
  const id = typeof site === 'string' ? site : site?.id; if (!visible(s, id)) return '';
  const texts = [];
  for (const d of REGIONS) {
    const r = record(s, d.id), i = d.path.indexOf(id) - 1; if (!r || r.noticedAt === null || i < 0 || !revealed(s, d, id)) continue;
    const n = r.nodes[i], remaining = n.level * (1 - mitigation(s, d.id, id));
    if (n.level > EPS) texts.push(`${d.damaged[i]}${remaining + EPS < n.level ? ' A maintained downstream response is containing part of that damage here.' : ''}`);
    else if (n.peak > 0) texts.push(d.recovered[i]);
    else if (n.pending > 0) texts.push(`A change from ${at(s, d.sourceId).name} is still traveling toward this place.`);
  }
  return texts.join(' ');
}
export function evolutionRegionsView(s, api = {}, f = {}) {
  if (!s.evolutionRegions) return { visible: false, regions: [], jobs: [], history: [] };
  const regions = REGIONS.filter(d => record(s, d.id).noticedAt !== null && visible(s, d.sourceId)).map(d => {
    const r = record(s, d.id), source = sourceCondition(s, d);
    return { id: d.id, name: d.name, description: d.path.every(id => visible(s, id)) ? d.description : `The change at ${at(s, d.sourceId).name} follows a neighboring connection. Discover the next places to see their conditions and practical responses.`, sourceId: d.sourceId, sourceName: at(s, d.sourceId).name, sourceLevel: r.sourceLevel, sourceScar: source.scar, sourceCare: source.care, sourceRepair: d.sourceRepair,
      pathNames: d.path.filter(id => revealed(s, d, id)).map(id => at(s, id).name), unseenPlaces: d.path.filter(id => !visible(s, id)).length,
      places: r.nodes.filter(n => revealed(s, d, n.siteId)).map(n => { const i = d.path.indexOf(n.siteId) - 1, protection = mitigation(s, d.id, n.siteId), level = n.level * (1 - protection); return { siteId: n.siteId, name: at(s, n.siteId).name, incoming: n.level, level, protection, status: level > EPS ? protection > 0 ? 'Damage contained in part' : 'Changed conditions' : n.pending > 0 ? 'A change is on its way' : n.peak > 0 ? 'Recovered conditions' : 'The change has not arrived', description: n.level > EPS ? d.damaged[i] : n.peak > 0 ? d.recovered[i] : 'The ordinary local conditions still hold.', effect: effectFor(d, i, level), pending: n.pending, arrivesIn: n.arrivesAt === null ? null : Math.max(0, n.arrivesAt - s.elapsed) }; }),
      responses: d.responses.filter(t => revealed(s, d, t.siteId)).map(t => ({ ...t, description: d.path.every(id => visible(s, id)) ? t.description : `Contain ${Math.round(t.mitigation * 100)}% of this connection’s incoming damage here. A smaller disturbance can then travel onward.`, siteName: at(s, t.siteId).name, disabledReason: startReason(s, d, t, api), existingJobId: s.evolutionRegions.jobs.find(j => j.responseId === t.id && live(j))?.id || null })),
      selected: d.path.includes(s.selectedSite),
    };
  });
  const ids = new Set(regions.map(d => d.id));
  const jobs = s.evolutionRegions.jobs.filter(j => ids.has(j.networkId) && visible(s, j.siteId)).map(j => ({ ...structuredClone(j), ...Object.fromEntries(['name', 'upkeep', 'service', 'space', 'mitigation'].map(k => [k, response(j.responseId)[k]])), siteName: at(s, j.siteId).name, reason: live(j) ? evolutionRegionsProjectReason(s, j, api) || f.evolutionRegionsRates?.[j.id]?.reason || j.reason : j.reason, cancelReason: j.status === 'building' ? physicalReason(s, j) || commandReason(s, at(s, j.siteId), api) : 'This construction has already concluded.', withdrawReason: built(j) ? physicalReason(s, j) || commandReason(s, at(s, j.siteId), api) : 'No completed response to end.' }));
  return { visible: regions.length > 0, regions, jobs, history: evolutionRegionsHistory(s) };
}

export function restoreEvolutionRegions(raw, s, legacy = false) {
  if (legacy) return createEvolutionRegions(s);
  const fail = () => { throw new Error('The regional consequence record is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const num = (x, lo = 0, hi = 1e12) => { if (typeof x !== 'number' || !Number.isFinite(x) || x < lo - EPS || x > hi + EPS) fail(); };
  const int = (x, lo = 0, hi = 1e12) => { num(x, lo, hi); if (!Number.isSafeInteger(x)) fail(); };
  const time = (x, nullable = false) => { if (x === null && nullable) return; num(x, 0, s.elapsed); };
  const choice = (x, xs) => { if (!xs.includes(x)) fail(); };
  const text = x => { if (typeof x !== 'string' || x.length > 1000) fail(); };
  shape(raw, ['version', 'serial', 'historySerial', 'lastTickAt', 'records', 'jobs', 'history']); if (raw.version !== 1) fail();
  int(raw.serial, 0, EVOLUTION_REGION_JOB_LIMIT); int(raw.historySerial); time(raw.lastTickAt); shape(raw.records, REGIONS.map(d => d.id));
  if (!Array.isArray(raw.jobs) || raw.jobs.length !== raw.serial || !Array.isArray(raw.history) || raw.history.length !== Math.min(raw.historySerial, EVOLUTION_REGION_HISTORY_LIMIT)) fail();
  let previousStart = 0;
  const owners = [null, ...Object.keys(s.campaign.factions)];
  for (const [i, j] of raw.jobs.entries()) {
    shape(j, ['id', 'networkId', 'responseId', 'siteId', 'ownerAtStart', 'status', 'cost', 'duration', 'energy', 'attention', 'progress', 'startedAt', 'completedAt', 'endedAt', 'refund', 'upkeepPaid', 'supportedSeconds', 'reason']);
    const d = def(j.networkId), t = response(j.responseId);
    if (!d || !t || !d.responses.includes(t) || j.id !== `evolve-region-${i + 1}` || j.siteId !== t.siteId || !at(s, j.siteId) || s.campaign.act < d.act) fail();
    choice(j.ownerAtStart, owners); choice(j.status, ['building', 'active', 'suspended', 'cancelled', 'withdrawn', 'lost']);
    for (const key of ['cost', 'duration', 'energy', 'attention']) if (j[key] !== t[key]) fail();
    num(j.progress, 0, t.duration); time(j.startedAt); time(j.completedAt, true); time(j.endedAt, true); text(j.reason); num(j.refund, 0, t.cost); num(j.supportedSeconds, 0, Math.max(0, s.elapsed - (j.completedAt ?? s.elapsed))); num(j.upkeepPaid, t.upkeep * j.supportedSeconds, t.upkeep * Math.max(0, s.elapsed - (j.completedAt ?? s.elapsed)));
    if (j.startedAt < previousStart || j.progress > (j.endedAt ?? j.completedAt ?? s.elapsed) - j.startedAt + EPS) fail(); previousStart = j.startedAt;
    if (j.completedAt !== null && (j.progress !== t.duration || j.completedAt < j.startedAt + t.duration - EPS)) fail();
    if (live(j) ? j.endedAt !== null : j.endedAt === null || j.endedAt < (j.completedAt ?? j.startedAt)) fail();
    if (['active', 'suspended', 'withdrawn'].includes(j.status) && j.completedAt === null || ['building', 'cancelled'].includes(j.status) && (j.completedAt !== null || j.progress >= t.duration)) fail();
    if (j.completedAt === null && (j.upkeepPaid !== 0 || j.supportedSeconds !== 0) || j.status === 'active' && j.supportedSeconds <= 0) fail();
    if (j.status === 'cancelled' ? Math.abs(j.refund - t.cost * (1 - j.progress / t.duration)) > EPS : j.refund !== 0) fail();
    if (live(j) && raw.jobs.some(other => other !== j && live(other) && other.responseId === j.responseId)) fail();
  }
  for (const d of REGIONS) {
    const r = raw.records[d.id]; shape(r, Object.keys(blank(d))); if (r.id !== d.id) fail();
    time(r.noticedAt, true); time(r.sourceChangedAt, true); num(r.sourceLevel, 0, 1); num(r.sourcePeak, r.sourceLevel, 1); choice(r.sourceCause, ['quiet', 'strip', 'damage', 'ruin', 'care']);
    if (Math.abs(band(r.sourceLevel) - r.sourceLevel) > EPS || Math.abs(band(r.sourcePeak) - r.sourcePeak) > EPS) fail();
    if (r.noticedAt === null ? r.sourcePeak !== 0 || r.sourceLevel !== 0 || r.sourceChangedAt !== null || r.sourceCause !== 'quiet' : r.sourcePeak <= 0 || r.sourceChangedAt === null || r.sourceChangedAt < r.noticedAt || s.campaign.act < d.act) fail();
    if (r.sourceLevel === 0 && r.sourceCause !== 'quiet') fail();
    if (!Array.isArray(r.nodes) || r.nodes.length !== d.path.length - 1) fail();
    let attenuation = 1;
    for (const [i, n] of r.nodes.entries()) {
      shape(n, Object.keys(node(''))); if (n.siteId !== d.path[i + 1]) fail(); attenuation *= d.attenuation[i];
      num(n.level, 0, r.sourcePeak * attenuation); num(n.peak, n.level, r.sourcePeak * attenuation); time(n.changedAt, true);
      if (n.pending !== null) num(n.pending, 0, r.sourcePeak * attenuation);
      if (n.arrivesAt !== null) num(n.arrivesAt, 0, s.elapsed + d.delays[i]);
      if ((n.pending === null) !== (n.arrivesAt === null) || n.level > 0 && n.changedAt === null || n.peak > 0 && n.changedAt === null) fail();
      if (n.changedAt !== null && (r.noticedAt === null || n.changedAt < r.noticedAt + d.delays.slice(0, i + 1).reduce((a, b) => a + b, 0) - EPS)) fail();
      if (r.noticedAt === null && (n.level !== 0 || n.peak !== 0 || n.pending !== null || n.changedAt !== null)) fail();
    }
    for (const j of raw.jobs.filter(j => j.networkId === d.id)) if (r.noticedAt === null || j.startedAt < r.noticedAt) fail();
  }
  let previousAt = 0;
  const jobKinds = ['funded', 'built', 'active', 'suspended', 'cancelled', 'withdrawn', 'lost'];
  for (const [i, h] of raw.history.entries()) {
    shape(h, ['id', 'networkId', 'siteId', 'kind', 'at', 'previous', 'level', 'jobId']);
    const d = def(h.networkId), r = d && raw.records[d.id];
    if (!d || !d.path.includes(h.siteId) || h.id !== `region-history-${raw.historySerial - raw.history.length + i + 1}` || r.noticedAt === null) fail();
    choice(h.kind, ['source', 'arrived', ...jobKinds]); time(h.at); num(h.previous, 0, 1); num(h.level, 0, 1);
    if (h.at < previousAt || h.at < r.noticedAt) fail(); previousAt = h.at;
    if (jobKinds.includes(h.kind)) { const j = raw.jobs.find(j => j.id === h.jobId); if (!j || j.networkId !== d.id || j.siteId !== h.siteId || h.at < j.startedAt || h.previous !== 0 || h.level !== 0) fail(); }
    else if (h.jobId !== null || h.previous === h.level || h.kind === 'source' && h.siteId !== d.sourceId || h.kind === 'arrived' && h.siteId === d.sourceId || h.previous > r.sourcePeak + EPS || h.level > r.sourcePeak + EPS) fail();
  }
  return structuredClone(raw);
}
