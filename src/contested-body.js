import * as earthBaseline from './earth-setting.js';
import { EARTH_SITES } from './earth-setting.js';
import { SITES } from './content.js';
import { WORLD_SITES } from './world-content.js';
import { daughterAt, territorialAccess } from './governance.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import { mindContinuityLocalSite } from './mind-continuity.js';
import { livingConflictLinkReason } from './living-conflict-links.js';
import { livingPlanetPreflight } from './living-planet.js';
import { hungerServicesView } from './hunger-services.js';
import { regionalDevelopmentView } from './regional-development.js';
import { CONTESTED_BODY_TERMS as T, CONTESTED_BODY_MANDATES as MODES, CONTESTED_BODY_WATERSHEDS as WATER, CONTESTED_BODY_SITUATIONS as SCENES } from './contested-body-content.js';
const PREFIX = 'contested-body-', EPS = 1e-7;
const at = (s, id) => s.sites?.find(t => t.id === (id?.id || id));
const now = s => s.elapsed || 0, amount = n => Number.isFinite(n) ? Math.max(0, n) : 0;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
const plain = v => !!v && typeof v === 'object' && !Array.isArray(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v));
const mode = id => MODES.find(d => d.id === id), water = id => WATER.find(d => d.id === id);
const mandate = (s, id) => s.contestedBody?.mandates.find(r => r.siteId === (id?.id || id));
const owned = (s, t) => !!t?.owned && !t.ruined && t.health > 0 && t.owner !== 'sibling' && !daughterAt(s, t);
const visible = (s, t, api) => !!t?.discovered && (t.act || 1) <= (s.campaign?.act || 1) && api.nativeTargetVisible?.(s, t.id) === true;
const nerves = (s, t) => ['cortex', 'deepcortex', 'relay'].reduce((n, id) => n + distributedBodyOperatingCount(s, t, id), 0);
const ownReason = (s, t) => !owned(s, t) ? 'This body is no longer under your command.' : t.owner && t.administration !== 'rule' && !territorialAccess(s, t) ? 'Restore your agreement with the local authorities.' : '';
const authority = (s, t, api) => !visible(s, t, api) || !EARTH_SITES[t?.id] ? 'Choose an Earth body you can currently reach and observe.' : ownReason(s, t) || api.authorityReason?.(s, t) || '';
const no = reason => ({ ok: false, reason, message: reason }), yes = message => ({ ok: true, reason: '', message });
const baseStock = (s,id) => Math.max(1, earthBaseline.earthSiteOperationalBaseline?.(s,id)?.feedstock ?? [...SITES, ...WORLD_SITES].find(t => t.id === id)?.feedstock ?? 1);
const connectedOwner = (s, r) => !ownReason(s, at(s, r.siteId)) && r.ownerId === (at(s, r.siteId)?.owner || null);
function counters(s, id) {
  const r = s.livingPlanet?.regions?.[id];
  return { harvest: amount(r?.harvested) + amount(r?.pending?.gathered), regen: amount(r?.regenerated) + amount(r?.pending?.regenerated), care: amount(r?.care?.serviceSeconds) };
}
export function createContestedBody(s = {}) { return { version: 1, createdAt: now(s), lastTickAt: now(s), serial: 0, mandates: [], links: [], watersheds: [], pulses: [], supports: [], history: [] }; }
function remember(s, siteId, kind, text, api = {}) {
  const m = s.contestedBody; m.history.push({ id: `contested-body-${++m.serial}`, siteId, at: now(s), kind, text });
  if (m.history.length > T.historyLimit) m.history.splice(0, m.history.length - T.historyLimit);
  if (visible(s, at(s, siteId), api)) api.note?.(s, text, kind === 'interrupted' ? 'warning' : 'story');
}
function redundant(s, a, b) {
  return s.contestedBody?.links.some(l => l.status === 'active' && [l.siteId, l.targetId].includes(a.id) && [l.siteId, l.targetId].includes(b.id) &&
    l.ownerId === (at(s, l.siteId)?.owner || null) && l.targetOwnerId === (at(s, l.targetId)?.owner || null));
}
function edgeReason(s, a, b) {
  if (!a?.neighbors?.includes(b?.id) || !b?.neighbors?.includes(a?.id)) return 'These bodies have no shared corridor.';
  const native = ownReason(s, a) || ownReason(s, b) || livingConflictLinkReason(s, a.id, b.id); if (native) return native;
  if (!nerves(s, a) || !nerves(s, b)) return 'Wake a nerve chamber or relay at each end of the connection.';
  const minimum = redundant(s, a, b) ? T.redundantHealth : T.normalHealth;
  if (Math.min(a.health, b.health) < minimum) return 'The damaged connection needs repair. A second nerve route could have kept it working through this injury.';
  return '';
}
function routeRecovery(s, anchor, target) {
  if (!anchor) return { reason: 'Keep a surviving central heart with an awake nerve chamber before linking regional thought.', blockerSiteId: null, plannedPath: [] };
  // The smallest repair chain through the existing atlas, not an invented edge.
  // Unobserved places contribute no name or state to the public explanation.
  const queue = [{ id: anchor.id, cost: 0, path: [anchor.id] }], best = new Map([[anchor.id, 0]]);
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost); const current = queue.shift();
    if (current.cost !== best.get(current.id)) continue;
    if (current.id === target.id) {
      const path = current.path, knownPath = path.filter(id => at(s, id)?.discovered && (at(s, id).act || 1) <= (s.campaign?.act || 1));
      for (let i = 0; i < path.length; i++) {
        const t = at(s, path[i]), previous = i ? at(s, path[i - 1]) : null;
        if (!t.discovered || (t.act || 1) > (s.campaign?.act || 1)) return { reason: `The thought route continues beyond ${previous?.discovered ? previous.name : anchor.name} through an unobserved region. Survey and establish the next permitted link before sending this mandate.`, blockerSiteId: null, plannedPath: knownPath };
        if (!owned(s, t)) return { reason: `Establish a permitted living root at ${t.name} first. Every stop along the atlas route needs your living body and an awake nerve chamber, including the ports on sea crossings.`, blockerSiteId: t.id, plannedPath: knownPath };
        if (ownReason(s, t)) return { reason: `Restore your access agreement at ${t.name} so thought can pass through that body.`, blockerSiteId: t.id, plannedPath: knownPath };
        if (!nerves(s, t)) return { reason: `Grow or wake a nerve chamber at ${t.name}. This is the next missing thought link between your central heart and ${target.name}; the atlas route includes ports and expedition passages as well as land.`, blockerSiteId: t.id, plannedPath: knownPath };
        if (previous && livingConflictLinkReason(s, previous.id, t.id)) return { reason: `Repair the severed corridor between ${previous.name} and ${t.name}, or establish another awake route.`, blockerSiteId: t.id, plannedPath: knownPath };
        if (previous && edgeReason(s, previous, t)) return { reason: `Repair the injured body at ${(previous.health < t.health ? previous : t).name} so this thought route can work again.`, blockerSiteId: (previous.health < t.health ? previous : t).id, plannedPath: knownPath };
      }
      return { reason: 'Restore an awake connection to your central heart before sending regional instructions.', blockerSiteId: anchor.id, plannedPath: knownPath };
    }
    const a = at(s, current.id);
    for (const id of a.neighbors || []) {
      const b = at(s, id); if (!b || !EARTH_SITES[id] || !b.neighbors?.includes(a.id)) continue;
      const known = b.discovered && (b.act || 1) <= (s.campaign?.act || 1), cost = current.cost + 1 + (known ? edgeReason(s, a, b) ? 10 : 0 : 30);
      if (cost >= (best.get(id) ?? Infinity)) continue; best.set(id, cost); queue.push({ id, cost, path: [...current.path, id] });
    }
  }
  return { reason: 'No charted atlas corridor joins this region to the central heart yet. Regional thought needs a continuous chain of permitted bodies and awake nerve chambers along existing land, port or expedition links.', blockerSiteId: null, plannedPath: [] };
}
/** A physical BFS, not the freight route. No new geographic edge is created. */
export function contestedBodyNetwork(s, site) {
  const t = at(s, site), r = mandate(s, site);
  if (!t || ownReason(s, t)) return { connected: false, path: [], reason: 'The local body needs your authority and an awake nerve chamber.', blockerSiteId: t?.discovered ? t.id : null, plannedPath: [] };
  if (!nerves(s, t)) return { connected: false, path: [], reason: `Grow or wake a nerve chamber at ${t.name} before connecting this region’s thoughts.`, blockerSiteId: t.id, plannedPath: [t.id] };
  const central = (s.sites || []).filter(x => owned(s, x) && !ownReason(s, x) &&
    !(s.mindContinuity?.bodies || []).some(b => b.siteId === x.id && b.mode !== 'central' && b.lostAt === null));
  // A remote reserve heart is not another central command center. Prefer the
  // surviving original core; only its loss admits one deterministic fallback.
  const anchor = central.find(x => x.core) || central.find(x => distributedBodyOperatingCount(s, x, 'heart') || distributedBodyOperatingCount(s, x, 'stellar_heart'));
  const anchors = anchor && nerves(s, anchor) ? [anchor] : [];
  const queue = anchors.map(x => [x.id]), seen = new Set(anchors.map(x => x.id));
  while (queue.length) {
    const path = queue.shift(), current = at(s, path.at(-1));
    if (current.id === t.id) return { connected: true, path, reason: '', delay: Math.max(1, path.length - 1) * 5 };
    for (const id of current.neighbors || []) {
      if (seen.has(id)) continue; const next = at(s, id);
      if (!next || edgeReason(s, current, next)) continue;
      seen.add(id); queue.push([...path, id]);
    }
  }
  return { connected: false, path: [], ...routeRecovery(s, anchor, t), delay: null };
}
function neutral() { return { gatherMultiplier: 1, projectMultiplier: 1, maintenance: 0, transport: 0 }; }
export function contestedBodyEffects(s, site) {
  const t = at(s, site), r = mandate(s, site), e = neutral();
  if (!t || ownReason(s, t)) return e;
  if (r && r.status !== 'lost' && connectedOwner(s, r) && nerves(s, t)) {
    const d = mode(r.mode); e.gatherMultiplier *= d.gather; e.projectMultiplier *= d.projects; e.maintenance += d.maintenance;
  }
  for (const l of s.contestedBody?.links || []) if (l.siteId === t.id && ['building', 'active'].includes(l.status) && l.ownerId === (t.owner || null)) e.maintenance += l.status === 'building' ? 1 : .4;
  return e;
}
const harmless = new Set(['select', 'pause', 'speed', 'name', 'next', 'wait-project']);
const narrativeResponses = new Set(['choice', 'event', 'story-open', 'story-defer', 'story-choice', 'life-story-open', 'life-story-defer', 'life-story-choice', 'earth-pressure-story-open', 'earth-pressure-story-defer', 'earth-pressure-story-choice', 'living-earth-story-open', 'living-earth-story-defer', 'living-earth-story-choice']);
const globalOrders = new Set(['stance', 'coordination-move', 'project-priority', 'elaborate-concealment', 'policy-feed', 'policy-authority', 'policy-mind']);
const destructive = (a, p, s) => ['mobility-strip', 'dominion-consume', 'life-hunger-swarm-convert', 'life-hunger-swarm-harvest', 'life-hunger-swarm-assimilate', 'life-hunger-swarm-breach', 'life-hunger-marine-convert', 'life-hunger-marine-harvest', 'life-incorporation-feed'].includes(a) || a === 'policy-feed' && p.id === 'consume' || a === 'life-planet-policy' && p.policy === 'strip' || a === 'life-hunger-domain-start' && ['harvest', 'convert'].includes(p.mode) || a === 'choice' && s.event?.id === 'city_crisis' && ['consume', 'claim'].includes(p.id) || a === 'event' && p.id === 'city_crisis' && ['consume', 'claim'].includes(p.choice);
/** New decisions only. NEVER place this in native authority or work-reason
 * consumers: paid construction and promised support must remain executable. */
export function contestedBodyGuard(s, action, p = {}, api = {}) {
  if (!s.contestedBody || typeof action !== 'string' || !plain(p) || action.startsWith(PREFIX) || harmless.has(action)) return '';
  const ids = [...new Set(['siteId', 'sourceId', 'fundingSiteId', 'fromId', 'targetId', 'toId'].map(k => p[k]).filter(id => at(s, id)))];
  if ((action === 'choice' && s.event?.id === 'city_crisis' && ['consume', 'claim'].includes(p.id)) || action === 'event' && p.id === 'city_crisis' && ['consume', 'claim'].includes(p.choice)) ids.push('metropolis');
  // Reading, deferring and answering a narrative pause must not inherit the
  // selected body's command lock. Any native work it dispatches is guarded
  // again at that exact command; explicitly targeted responses remain scoped.
  if (narrativeResponses.has(action) && !ids.length) return '';
  if (!ids.length) { const inferred = api.mindContinuityActionSite?.(s, action, p); ids.push(inferred?.id || inferred || s.selectedSite); }
  const targets = globalOrders.has(action) ? s.contestedBody.mandates : ids.map(id => mandate(s, id)).filter(Boolean);
  for (const r of targets) {
    if (r.status === 'lost' || !connectedOwner(s, r)) continue;
    if (action === 'body-sleep' && ['cortex', 'deepcortex', 'relay'].includes(p.organId) && nerves(s, at(s, r.siteId)) <= (p.amount ?? 1)) return 'Keep at least one awake nerve chamber or relay in this body so its mandate can receive new instructions.';
    if (action === 'reabsorb' && ['cortex', 'deepcortex', 'relay'].includes(p.id) && nerves(s, at(s, r.siteId)) <= 1) return 'Keep at least one awake nerve chamber or relay in this body so its mandate can receive new instructions.';
    if (r.mode === 'care' && destructive(action, p, s)) return 'This body keeps its local care limit. Send a changed mandate before ordering destructive feeding; the people here still keep their rights.';
    // This capability is owned by mind-continuity's bounded native runner.
    if (mindContinuityLocalSite(s) === r.siteId) continue;
    if (!contestedBodyNetwork(s, r.siteId).connected || r.status !== 'connected') return 'New commands must wait for the nerve route and a shared account of the missing time. Already funded local work continues with its existing supplies and agreements.';
  }
  return '';
}
function careReason(s, siteId) {
  if (s.campaign?.policies?.feed === 'consume' || s.livingPlanet?.regions?.[siteId]?.policy === 'strip') return 'End destructive body-wide feeding and local overdrawing before promising this protective limit.';
  const active = j => !['completed', 'complete', 'cancelled', 'lost', 'destroyed', 'ended', 'returned', 'abandoned'].includes(j.status);
  if ((s.mobility?.jobs || []).some(j => j.siteId === siteId && j.kind === 'strip') ||
    (s.dominion?.jobs || []).some(j => j.siteId === siteId && j.kind === 'consume' && active(j)) ||
    (s.hungerSwarm?.jobs || []).some(j => j.siteId === siteId && ['convert', 'harvest', 'assimilate', 'breach'].includes(j.kind) && active(j)) ||
    (s.hungerDomains?.jobs || []).some(j => j.siteId === siteId && ['harvest', 'convert'].includes(j.mode) && active(j)) ||
    (s.hungerIncorporation?.jobs || []).some(j => j.siteId === siteId && ['feed', 'digest'].includes(j.kind) && active(j))) return 'Finish or cancel already committed destructive work before agreeing this local protective limit.';
  return '';
}
const keys = { mandate: ['siteId', 'mode', 'confirm'], redundancy: ['siteId', 'targetId'], reconcile: ['siteId'], care: ['siteId'], watershed: ['siteId', 'policy', 'confirm'], support: ['siteId', 'linkId', 'kind'] };
function supportQuote(s, t, d, kind, api) {
  const target = at(s, d?.targetId), q = { cost: 0, civicCost: 0, duration: 0, reason: '', targetId: target?.id, payerSiteId: target?.id };
  q.reason = !d || d.sourceId !== t.id ? 'Choose a charted downstream reach of this region.' : authority(s, target, api);
  if (q.reason) return q;
  if (typeof api.command !== 'function') { q.reason = 'Downstream construction is unavailable.'; return q; }
  const selected = { ...s, selectedSite: target.id };
  // Construction consumes material already delivered to its own local reserve.
  // Shortages belong to existing freight/supply, never an instant donor transfer.
  if (kind === 'water') {
    const o = hungerServicesView(selected, api).offers.find(o => o.id === 'water');
    Object.assign(q, { cost: o.cost, duration: o.duration, reason: o.disabledReason || '', nativeAction: 'life-hunger-service-build', nativePayload: { siteId: target.id, kind: 'water' }, family: 'service' });
  } else if (kind === 'repair') {
    const o = regionalDevelopmentView(selected, api).options.find(o => o.id === 'reconstruct');
    if (!o) q.reason = 'Local reconstruction is unavailable.';
    else Object.assign(q, { cost: o.playerCost, civicCost: o.partnerCost, duration: o.duration, reason: o.disabledReason || '', nativeAction: 'regional-development-start', nativePayload: { siteId: target.id, id: 'reconstruct' }, family: 'regional' });
  } else q.reason = 'Choose public water replacement or local reconstruction.';
  return q;
}
export function contestedBodyQuote(s, action, p = {}, api = {}) {
  if (typeof action !== 'string' || !action.startsWith(PREFIX)) return null;
  const kind = action.slice(PREFIX.length);
  if (!plain(p) || !keys[kind] || Object.keys(p).some(k => !keys[kind].includes(k)) || Object.entries(p).some(([k,v]) => k === 'confirm' ? typeof v !== 'boolean' : typeof v !== 'string')) return no('Choose only a displayed regional instruction and its fields.');
  if (!s.contestedBody || s.ending || s.event || s.lifeStory?.pending || s.livingEarthStory?.pending) return no('Resolve the present moment before changing a regional commitment.');
  if (s.contestedBody.serial >= 1e9 - 100) return no('This regional record is full.');
  const t = at(s, p.siteId || s.selectedSite), why = authority(s, t, api); if (why) return no(why);
  if ((s.campaign?.act || 1) < 2) return no('Establish more than one root before agreeing regional commitments.');
  const r = mandate(s, t.id), network = contestedBodyNetwork(s, t.id);
  const q = { ok: true, reason: '', action, payload: { ...p, siteId: t.id }, siteId: t.id, cost: 0, civicCost: 0, duration: 0 };
  if (!api.contestedBodyGuards || !api.contestedBodyEffectsConnected) return no('Regional coordination is unavailable.');
  if (kind === 'mandate') {
    if (!mode(p.mode)) q.reason = 'Choose a central, distributed or care mandate.';
    else if (!nerves(s, t)) q.reason = 'Wake a local nerve chamber or relay before agreeing a mandate.';
    else if (!network.connected) q.reason = network.reason;
    else if (r?.status && !['connected', 'lost'].includes(r.status)) q.reason = 'Hear the body’s account of its time apart before changing its mandate.';
    else if (r?.status !== 'lost' && (r?.pendingMode || r?.mode === p.mode)) q.reason = 'Finish the existing changed instruction or choose a different mandate.';
    else if (r?.status !== 'lost' && r?.mode === 'care' && p.mode !== 'care' && p.confirm !== true) q.reason = 'Withdraw this body’s care limit? Its neighbors still keep their rights and promised support.';
    else if (p.mode === 'care') q.reason = careReason(s, t.id);
    q.cost = T.mandateCost; q.duration = network.delay || 0;
  } else if (kind === 'redundancy') {
    const target = at(s, p.targetId);
    q.reason = authority(s, target, api) || edgeReason(s, t, target);
    if (!q.reason && s.contestedBody.links.some(l => l.status !== 'lost' && [l.siteId, l.targetId].includes(t.id) && [l.siteId, l.targetId].includes(target.id))) q.reason = 'This corridor already has a redundancy commitment.';
    if (s.contestedBody.links.length >= s.sites.length * 10) q.reason ||= 'The thought-wiring record is full.';
    q.cost = T.redundancyCost; q.duration = T.redundancySeconds;
  } else if (kind === 'reconcile') {
    if (!r || r.status !== 'disconnected') q.reason = 'This body has no interrupted account waiting to be shared.';
    else if (!network.connected) q.reason = network.reason;
    q.duration = T.reconcileSeconds;
  } else if (kind === 'care') {
    if (!api.contestedBodyEnvironmentConnected || typeof api.command !== 'function') q.reason = 'Habitat-care controls are unavailable.';
    else { const n = livingPlanetPreflight(s, 'life-planet-care', { siteId: t.id, enabled: true }, api); q.reason = n?.ok ? '' : n?.message || 'Habitat care is unavailable.'; q.cost = n?.quote?.localCost || 0; }
  } else if (kind === 'watershed') {
    if (!WATER.some(d => d.sourceId === t.id)) q.reason = 'No downstream reach is charted here yet.';
    else if (!['balanced', 'reserve', 'strip'].includes(p.policy)) q.reason = 'Choose restrained withdrawal, a protected refuge or overdrawing.';
    else if (p.policy === 'strip' && p.confirm !== true) q.reason = 'Confirm faster finite withdrawal and its delayed downstream water and soil burden.';
    else if (r?.mode === 'care' && p.policy === 'strip') q.reason = 'This region retains its agreed local care limit.';
    else if (!api.contestedBodyEnvironmentConnected || typeof api.command !== 'function') q.reason = 'Watershed controls are unavailable.';
    else { const native = livingPlanetPreflight(s, 'life-planet-policy', { siteId: t.id, policy: p.policy }, api); q.reason = native?.ok ? '' : native?.message || 'This habitat policy is unavailable.'; }
  } else if (kind === 'support') {
    if (s.contestedBody.supports.length >= T.supportLimit) q.reason = 'The downstream-support record is full.';
    else Object.assign(q, supportQuote(s, t, water(p.linkId), p.kind, api));
  }
  if (kind !== 'reconcile' && r && r.status !== 'connected' && !(kind === 'mandate' && r.status === 'lost')) q.reason ||= 'Restore and reconcile the physical thought route before giving new commands.';
  if (kind !== 'reconcile' && r && !network.connected) q.reason ||= network.reason;
  const payer = at(s, q.payerSiteId || t.id);
  // The automatic export target is not a ban on explicit purchases. Paid
  // construction/escrow has already left this stock; native care and standing
  // commitments retain any stricter floor in their own quotes and dispatch.
  if (payer.biomass + EPS < q.cost) q.reason ||= `Keep ${q.cost} biomass at ${payer.name} for this purchase. Deliver missing material through your existing supply or freight routes.`;
  if (kind === 'support' && q.reason && payer.biomass + EPS < q.cost) q.reason = `Deliver enough material to ${payer.name} through your existing supply or freight routes: this work costs ${q.cost} biomass from its local stock.`;
  q.ok = !q.reason; return q;
}
function spend(s, t, cost) { t.biomass -= cost; s.stats.spent += cost; s.stats.lost += cost; }
function nativeJobs(s, family) { return family === 'service' ? s.hungerServices?.jobs || [] : s.regionalDevelopment?.projects || []; }
export function contestedBodyAction(s, action, p = {}, api = {}) {
  const q = contestedBodyQuote(s, action, p, api); if (!q || !q.ok) return q;
  const kind = action.slice(PREFIX.length), t = at(s, q.siteId), m = s.contestedBody, r = mandate(s, t.id), wasLost = r?.status === 'lost';
  if (kind === 'care') {
    const result = api.command(s, 'life-planet-care', { siteId: t.id, enabled: true });
    if (!result?.ok) return result || no('Habitat care could not begin.');
    remember(s, t.id, 'care', `${t.name} begins habitat care. Recovery downstream depends on keeping that care supplied.`, api);
    return yes('Habitat care is funded. Keep it supplied to help the river recover.');
  }
  if (kind === 'watershed') {
    const result = api.command(s, 'life-planet-policy', { siteId: t.id, policy: p.policy }); if (!result?.ok) return result || no('The habitat policy could not be changed.');
    remember(s, t.id, 'watershed', `${t.name} changes future withdrawal to ${p.policy}. Changes already travelling downriver will still arrive.`, api); return yes('Your withdrawal policy changed. Effects already travelling downriver will still arrive.');
  }
  if (kind === 'support') {
    const copy = structuredClone(s), target = at(copy, q.targetId), before = new Set(nativeJobs(copy, q.family).map(j => j.id));
    const result = api.command(copy, q.nativeAction, q.nativePayload); if (!result?.ok) return result || no('Downstream construction could not begin.');
    const job = nativeJobs(copy, q.family).find(j => !before.has(j.id) && j.siteId === target.id); if (!job) return no('The downstream construction could not be verified. No material moved.');
    copy.contestedBody.supports.push({ id: `contested-body-support-${copy.contestedBody.serial + 1}`, siteId: t.id, targetId: target.id, payerSiteId: target.id, linkId: p.linkId, kind: p.kind, family: q.family, nativeId: job.id, startedAt: now(s), cost: q.cost });
    remember(copy, t.id, 'support', `${target.name} commits ${q.cost} biomass from its local reserve for ${p.kind === 'water' ? 'public water treatment' : 'reconstruction'} after the upstream agreement at ${t.name}. The work must finish and stay supplied before it helps.`, {});
    Object.assign(s, copy); return yes(`Replacement construction at ${target.name} is funded from its existing local reserve. The work still needs time, power and its neighbors’ agreement.`);
  }
  if (kind === 'mandate') {
    spend(s, t, q.cost);
    if (!r || r.status === 'lost') { const fresh = { siteId: t.id, ownerId: t.owner || null, mode: p.mode, since: now(s), paid: q.cost, pendingMode: null, issuedAt: null, readyAt: null, status: 'connected', reconcileProgress: 0, awaySeconds: 0, localGathered: 0, localCare: 0, deliveredGathered: 0, deliveredCare: 0 }; if (r) Object.assign(r, fresh); else m.mandates.push(fresh); }
    else { r.pendingMode = p.mode; r.issuedAt = now(s); r.readyAt = now(s) + q.duration; r.paid += q.cost; }
    remember(s, t.id, 'mandate', `${t.name}: ${mode(p.mode).name}${r && !wasLost ? ` is travelling for at least ${q.duration} seconds` : ' is established over the verified physical route'}.`, api);
    return yes(r && !wasLost ? 'The paid policy revision is travelling. It changes future operation only after delivery.' : 'The local body has accepted its mandate.');
  }
  if (kind === 'redundancy') {
    spend(s, t, q.cost); const target = at(s, p.targetId);
    m.links.push({ id: `contested-body-link-${m.serial + 1}`, siteId: t.id, targetId: target.id, ownerId: t.owner || null, targetOwnerId: target.owner || null, startedAt: now(s), completedAt: null, status: 'building', progress: 0, cost: q.cost });
    remember(s, t.id, 'redundancy', `Redundant thought wiring between ${t.name} and ${target.name} consumes ${q.cost} local biomass and needs ${q.duration} seconds of maintained physical work.`, api); return yes('Paid redundancy is being established in the existing corridor.');
  }
  r.status = 'reconciling'; r.reconcileProgress = 0;
  remember(s, t.id, 'reconcile', `${t.name} begins sharing its memories of the time apart. What happened there cannot be recalled.`, api); return yes('The restored connection is carrying the body’s account of its time apart.');
}
function pulse(s, d, r, api) {
  const current = counters(s, d.sourceId), span = now(s) - r.observedAt;
  if (span + EPS < T.pulseSeconds || s.contestedBody.pulses.length >= T.maxPulses) return;
  const withdrawal = Math.max(0, current.harvest - r.observed.harvest), regeneration = Math.max(0, current.regen - r.observed.regen), care = Math.max(0, current.care - r.observed.care);
  const pressure = Math.max(0, withdrawal - regeneration) / baseStock(s,d.sourceId), recovery = Math.min(care, span) / 60 * .018;
  const waterDelta = clamp(recovery - pressure * d.water, -.04, .025), soilDelta = clamp(recovery * .7 - pressure * d.soil, -.025, .018);
  r.observedAt = now(s); r.observed = current; r.withdrawn += withdrawal; r.care += care;
  if (Math.abs(waterDelta) + Math.abs(soilDelta) < EPS) return;
  const id = `contested-body-pulse-${++s.contestedBody.serial}`;
  s.contestedBody.pulses.push({ id, linkId: d.id, sentAt: now(s), arrivesAt: now(s) + d.delay, waterDelta, soilDelta });
  r.sentWater += waterDelta; r.sentSoil += soilDelta;
}
export function contestedBodyTick(s, f = {}, dt = 0, api = {}) {
  const m = s.contestedBody; if (!m || s.ending || !Number.isFinite(dt) || dt <= 0) return;
  dt = Math.min(dt, Math.max(0, now(s) - m.lastTickAt)); if (!dt) return; m.lastTickAt = now(s);
  for (const l of m.links) {
    const a = at(s, l.siteId), b = at(s, l.targetId);
    if (!owned(s, a) || !owned(s, b) || l.ownerId !== (a.owner || null) || l.targetOwnerId !== (b.owner || null)) { l.status = 'lost'; continue; }
    if (l.status !== 'building' || edgeReason(s, a, b)) continue;
    const rate = Math.min(f.siteRates?.[a.id]?.maintenanceFactor || 0, f.siteRates?.[b.id]?.maintenanceFactor || 0);
    l.progress = Math.min(T.redundancySeconds, l.progress + clamp(rate) * dt);
    if (l.progress + EPS >= T.redundancySeconds) { l.progress = T.redundancySeconds; l.status = 'active'; l.completedAt = now(s); remember(s, a.id, 'redundancy-ready', `The existing ${a.name}–${b.name} thought corridor now has paid redundancy. A complete cut or loss of the living body can still sever it.`, api); }
  }
  for (const r of m.mandates) {
    const t = at(s, r.siteId);
    if (r.status === 'lost') continue;
    if (!owned(s, t) || r.ownerId !== (t.owner || null)) { r.status = 'lost'; r.pendingMode = null; r.issuedAt = r.readyAt = null; remember(s, r.siteId, 'lost', 'The local body has lost its unheard memories. A replacement can begin again, but its missing experience is gone.', api); continue; }
    const net = contestedBodyNetwork(s, t), rate = f.siteRates?.[t.id], supplied = (rate?.maintenanceFactor || 0) >= .999 && nerves(s, t) > 0;
    if (!net.connected || !supplied) {
      if (r.status !== 'disconnected') { r.status = 'disconnected'; r.reconcileProgress = 0; remember(s, t.id, 'interrupted', `${t.name} loses a supplied thought route. New instructions wait; funded work and local promises continue under their original terms.`, api); }
      r.awaySeconds += dt; r.localGathered += amount(rate?.gather) * dt; if (rate?.service >= .999 && rate?.serviceDemand > 0 && (rate?.maintenanceFactor || 0) >= .999) r.localCare += dt;
      continue;
    }
    if (r.status === 'disconnected') { r.awaySeconds += dt; r.localGathered += amount(rate?.gather) * dt; if (rate?.service >= .999 && rate?.serviceDemand > 0 && (rate?.maintenanceFactor || 0) >= .999) r.localCare += dt; continue; }
    if (r.status === 'reconciling') {
      r.reconcileProgress = Math.min(T.reconcileSeconds, r.reconcileProgress + dt);
      if (r.reconcileProgress + EPS < T.reconcileSeconds) continue;
      r.status = 'connected'; r.deliveredGathered = r.localGathered; r.deliveredCare = r.localCare;
      remember(s, t.id, 'reconciled', `${t.name} shares its retained interval: ${r.localGathered.toFixed(1)} biomass gathered and ${Math.floor(r.localCare)} supplied local-service seconds. What happened there remains part of your life.`, api);
      if (r.pendingMode) r.readyAt = now(s) + net.delay;
    }
    if (r.pendingMode && now(s) + EPS >= r.readyAt && !(r.pendingMode === 'care' && careReason(s, t.id))) {
      r.mode = r.pendingMode; r.pendingMode = null; r.issuedAt = r.readyAt = null;
      remember(s, t.id, 'delivered', `${t.name} receives ${mode(r.mode).name.toLowerCase()}. The new instruction applies to future work.`, api);
    }
  }
  if (!api.contestedBodyEnvironmentConnected || typeof api.contestedBodyEnvironmentalImpact !== 'function') return;
  for (const d of WATER) {
    if (!s.livingPlanet?.regions?.[d.sourceId] || !s.livingPlanet?.regions?.[d.targetId]) continue;
    let r = m.watersheds.find(r => r.linkId === d.id);
    if (!r) { m.watersheds.push({ linkId: d.id, observedAt: now(s), observed: counters(s, d.sourceId), withdrawn: 0, care: 0, sentWater: 0, sentSoil: 0, deliveredWater: 0, deliveredSoil: 0, appliedWater: 0, appliedSoil: 0 }); continue; }
    pulse(s, d, r, api);
  }
  for (const p of [...m.pulses]) {
    if (p.arrivesAt > now(s) + EPS) continue;
    const d = water(p.linkId), r = m.watersheds.find(r => r.linkId === d.id);
    const applied = api.contestedBodyEnvironmentalImpact(s, { sourceId: d.sourceId, targetId: d.targetId, waterDelta: p.waterDelta, soilDelta: p.soilDelta });
    if (!applied || !Number.isFinite(applied.waterDelta) || !Number.isFinite(applied.soilDelta)) continue;
    r.deliveredWater += p.waterDelta; r.deliveredSoil += p.soilDelta; r.appliedWater += applied.waterDelta; r.appliedSoil += applied.soilDelta;
    m.pulses.splice(m.pulses.indexOf(p), 1);
    if (Math.abs(applied.waterDelta) + Math.abs(applied.soilDelta) >= .005) remember(s, d.targetId, 'downstream', `${d.name}: the dated upstream change reaches ${at(s, d.targetId).name}. Water function ${applied.waterDelta >= 0 ? '+' : ''}${(applied.waterDelta * 100).toFixed(1)}%; soil function ${applied.soilDelta >= 0 ? '+' : ''}${(applied.soilDelta * 100).toFixed(1)}%. Maintained habitat care can help it recover.`, api);
  }
}

export function contestedBodyView(s, api = {}) {
  const m = s.contestedBody, sites = [];
  if (!m || (s.campaign?.act || 1) < 2) return { visible: false, sites: [], history: [] };
  for (const t of s.sites || []) {
    if (!visible(s, t, api) || !owned(s, t) || !EARTH_SITES[t.id]) continue;
    const r = mandate(s, t.id), reaches = WATER.filter(d => d.sourceId === t.id || d.targetId === t.id);
    if (!r && !nerves(s, t) && !reaches.length) continue;
    const net = contestedBodyNetwork(s, t), selected = s.selectedSite === t.id, actions = [], jobs = [], situations = [], descriptions = [];
    const add = (kind, payload, label, confirmation = '') => {
      const action = PREFIX + kind, q = contestedBodyQuote(s, action, { siteId: t.id, ...payload, ...(confirmation ? { confirm: true } : {}) }, api);
      actions.push({ action, payload: { siteId: t.id, ...payload }, label, ok: !!q?.ok, reason: q?.reason || '', cost: q?.cost || 0, civicCost: q?.civicCost || 0, duration: q?.duration || 0, confirmation, payer: q?.cost ? `${at(s, q.payerSiteId || t.id)?.name || t.name} local reserve` : '', recovery: q?.ok ? '' : (kind === 'mandate' && !net.connected ? net.reason : r && (!net.connected || r.status !== 'connected') ? 'Repair the corridor, wake its nerve chambers, then hear what happened while it was apart.' : '') });
    };
    if (selected) {
      if (nerves(s, t) || r) {
        for (const d of MODES) add('mandate', { mode: d.id }, d.name, r?.mode === 'care' && d.id !== 'care' ? 'Withdraw this body’s protection against destructive feeding? Its neighbors still keep their rights and promised support.' : '');
        if (r?.status === 'disconnected') add('reconcile', {}, 'Share the interrupted account');
        for (const id of t.neighbors || []) { const target = at(s, id); if (visible(s, target, api) && owned(s, target) && nerves(s, target)) add('redundancy', { targetId: id }, `Add redundancy toward ${target.name}`); }
      }
      if (reaches.some(d => d.sourceId === t.id)) {
        for (const [policy, label] of [['balanced', 'Bound upstream withdrawal'], ['reserve', 'Keep an upstream refuge'], ['strip', 'Overdraw the upstream source']]) add('watershed', { policy }, label, policy === 'strip' ? 'Gather faster from the same finite source and accept delayed downstream water and soil damage?' : '');
        if (!s.livingPlanet?.regions?.[t.id]?.care?.enabled) add('care', {}, 'Maintain upstream habitat care');
      }
      for (const d of reaches.filter(d => d.sourceId === t.id && visible(s, at(s, d.targetId), api))) {
        add('support', { linkId: d.id, kind: 'water' }, `Fund water replacement at ${at(s, d.targetId).name}`);
        add('support', { linkId: d.id, kind: 'repair' }, `Fund local repair at ${at(s, d.targetId).name}`);
      }
    }
    for (const l of m.links.filter(l => l.siteId === t.id && l.status === 'building')) jobs.push({ id: l.id, name: 'Redundant thought wiring', status: l.status, reason: edgeReason(s, t, at(s, l.targetId)) || 'Requires maintained anatomy at both ends.', progress: l.progress, duration: T.redundancySeconds });
    for (const q of m.supports.filter(q => q.siteId === t.id || q.targetId === t.id)) {
      const j = nativeJobs(s, q.family).find(j => j.id === q.nativeId);
      if (j) jobs.push({ id: q.id, name: q.kind === 'water' ? 'Paid downstream water service' : 'Paid downstream reconstruction', status: j.status, reason: j.reason || '', progress: j.progress, duration: j.duration });
    }
    if (r?.pendingMode) jobs.push({ id: `contested-body-order-${t.id}`, name: `Instruction: ${mode(r.pendingMode).name}`, status: r.status === 'connected' && net.connected ? 'travelling' : 'delayed', reason: net.reason || (r.status !== 'connected' ? 'Reconcile the restored route first.' : r.pendingMode === 'care' ? careReason(s, t.id) : ''), progress: Math.min(Math.max(0, now(s) - r.issuedAt), r.readyAt - r.issuedAt), duration: r.readyAt - r.issuedAt });
    if (r && (!net.connected || r.status === 'disconnected')) situations.push(SCENES.severed);
    if (r?.mode === 'care') situations.push(SCENES.protected);
    if (r?.status === 'reconciling') jobs.push({ id: `contested-body-reconcile-${t.id}`, name: 'Sharing the interrupted account', status: 'reconciling', reason: 'Sharing memories does not undo what happened.', progress: r.reconcileProgress, duration: T.reconcileSeconds });
    const downstream = reaches.filter(d => visible(s, at(s, d.sourceId), api) && visible(s, at(s, d.targetId), api)).map(d => {
      const pulses = m.pulses.filter(p => p.linkId === d.id), evidence = m.watersheds.find(r => r.linkId === d.id), c = counters(s, d.sourceId);
      const pressure = evidence ? Math.max(0, c.harvest - evidence.observed.harvest - Math.max(0, c.regen - evidence.observed.regen)) / baseStock(s,d.sourceId) : 0;
      const recovery = evidence ? Math.max(0, c.care - evidence.observed.care) / 60 * .018 : 0;
      const waterChange = pulses.reduce((n, p) => n + p.waterDelta, 0), soilChange = pulses.reduce((n, p) => n + p.soilDelta, 0);
      if (waterChange < -EPS || soilChange < -EPS) situations.push(SCENES.downstream);
      return { id: d.id, name: d.name, sourceId: d.sourceId, sourceName: at(s, d.sourceId).name, targetId: d.targetId, targetName: at(s, d.targetId).name, delay: d.delay, pressure, recovery, pendingImpact: waterChange,
        waterChange, soilChange, nextArrival: pulses.length ? Math.min(...pulses.map(p => p.arrivesAt)) - now(s) : null,
        description: `${d.description} Changes arrive ${d.delay} seconds after observation. Already travelling: ${(waterChange * 100).toFixed(1)}% water and ${(soilChange * 100).toFixed(1)}% soil function; the receiving ground determines how much changes.` };
    });
    if (downstream.length) situations.push(SCENES.recovery);
    if (r) descriptions.push(mode(r.mode).description, `While apart, this body gathered ${r.localGathered.toFixed(1)} biomass and maintained local services for ${Math.floor(r.localCare)} seconds. These events remain part of its account.`);
    descriptions.push(...downstream.map(d => d.description));
    sites.push({ id: t.id, siteId: t.id, siteName: t.name, current: true,
      summary: [r ? `${mode(r.mode).name}: ${!net.connected ? 'route interrupted' : r.status}` : 'No regional thought mandate', downstream.length ? `${downstream.length} directional water connection${downstream.length === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '),
      description: r ? 'Thought travels through living nerves. A distant body keeps working through silence. Reconnection lets you hear what happened there.' : 'Your bodies share thoughts through living connections. The ground and water carry the effects of their choices farther still.',
      descriptions, metrics: [{ label: 'Awake nerve chambers', value: nerves(s, t) }, { label: 'Thought upkeep (energy/s)', value: contestedBodyEffects(s, t).maintenance }], jobs, actions,
      network: { mode: r?.mode || 'unassigned', status: r?.status || 'unassigned', reason: net.reason, path: net.path, plannedPath: net.plannedPath || [], blockerSiteId: net.blockerSiteId || null, delay: net.delay, localSeconds: r?.awaySeconds || 0 }, downstream,
      situations: [...new Map(situations.map(q => [q.id, q])).values()],
      impacts: downstream.map(d => ({ label: d.targetName, description: 'Changing water and soil affect drinking supplies, food, industry and gathering here.', tab: 'map', section: 'territory-environment', siteId: d.targetId })) });
  }
  return { visible: sites.length > 0, sites, history: m.history.filter(h => visible(s, at(s, h.siteId), api)).map(h => ({ ...h })) };
}

/** Present-day schemas reject invented paid work, future receipts, duplicate
 * signals and malformed cross-border geography. Legacy callers explicitly
 * create a fresh prospective owner; missing current state is never migration. */
export function restoreContestedBody(raw, s) {
  const fail = () => { throw new Error('Invalid contested body memory.'); };
  const shape = (v, fields) => { if (!plain(v) || Object.keys(v).length !== fields.length || fields.some(k => !Object.hasOwn(v, k))) fail(); };
  const num = (v, max = 1e12, min = 0) => { if (!Number.isFinite(v) || v < min - EPS || v > max + EPS) fail(); };
  const int = (v, max = 1e9) => { num(v, max); if (!Number.isSafeInteger(v)) fail(); };
  const list = (v, max) => { if (!Array.isArray(v) || v.length > max) fail(); };
  const text = (v, max = 1500) => { if (typeof v !== 'string' || v.length > max) fail(); };
  const time = v => num(v, now(s));
  const owner = v => { if (v !== null && !Object.hasOwn(s.campaign?.factions || {}, v)) fail(); };
  const site = id => { if (typeof id !== 'string' || !at(s, id) || !EARTH_SITES[id]) fail(); };
  const near = (a, b) => { if (Math.abs(a - b) > EPS * Math.max(1, Math.abs(a), Math.abs(b))) fail(); };
  shape(raw, ['version', 'createdAt', 'lastTickAt', 'serial', 'mandates', 'links', 'watersheds', 'pulses', 'supports', 'history']);
  if (raw.version !== 1) fail(); time(raw.createdAt); time(raw.lastTickAt); int(raw.serial); if (raw.lastTickAt < raw.createdAt) fail();
  list(raw.mandates, s.sites.length); list(raw.links, s.sites.length * 10); list(raw.watersheds, WATER.length); list(raw.pulses, T.maxPulses); list(raw.supports, T.supportLimit); list(raw.history, T.historyLimit);
  const ids = new Set(), serials = new Set();
  const id = (value, prefix) => { text(value, 100); const n = Number(value.match(new RegExp(`^${prefix}([1-9]\\d*)$`))?.[1]); if (!n || n > raw.serial || ids.has(value)) fail(); ids.add(value); return n; };
  const mandateIds = new Set();
  for (const r of raw.mandates) {
    shape(r, ['siteId', 'ownerId', 'mode', 'since', 'paid', 'pendingMode', 'issuedAt', 'readyAt', 'status', 'reconcileProgress', 'awaySeconds', 'localGathered', 'localCare', 'deliveredGathered', 'deliveredCare']);
    site(r.siteId); owner(r.ownerId); if (mandateIds.has(r.siteId) || !mode(r.mode) || !['connected', 'disconnected', 'reconciling', 'lost'].includes(r.status)) fail(); mandateIds.add(r.siteId);
    time(r.since); if (r.since < raw.createdAt) fail(); num(r.paid, 1e12, T.mandateCost); if (r.paid % T.mandateCost !== 0) fail();
    num(r.reconcileProgress, Math.min(T.reconcileSeconds, now(s) - r.since)); num(r.awaySeconds, now(s) - r.since); num(r.localGathered); num(r.localCare, r.awaySeconds); num(r.deliveredGathered, r.localGathered); num(r.deliveredCare, r.localCare);
    if (r.pendingMode === null) { if (r.issuedAt !== null || r.readyAt !== null) fail(); }
    else { if (!mode(r.pendingMode) || r.pendingMode === r.mode || r.status === 'lost' || r.paid < T.mandateCost * 2) fail(); time(r.issuedAt); num(r.readyAt, now(s) + s.sites.length * 5); if (r.issuedAt < r.since || r.readyAt <= r.issuedAt) fail(); }
    if (r.status === 'connected' && r.reconcileProgress !== 0 && r.reconcileProgress !== T.reconcileSeconds) fail();
  }
  const edges = new Set();
  for (const l of raw.links) {
    shape(l, ['id', 'siteId', 'targetId', 'ownerId', 'targetOwnerId', 'startedAt', 'completedAt', 'status', 'progress', 'cost']);
    id(l.id, 'contested-body-link-'); site(l.siteId); site(l.targetId); owner(l.ownerId); owner(l.targetOwnerId); time(l.startedAt);
    if (l.startedAt < raw.createdAt || !at(s, l.siteId).neighbors?.includes(l.targetId) || !at(s, l.targetId).neighbors?.includes(l.siteId)) fail();
    const edge = [l.siteId, l.targetId].sort().join(':'); if (l.status !== 'lost') { if (edges.has(edge)) fail(); edges.add(edge); }
    if (!['building', 'active', 'lost'].includes(l.status) || l.cost !== T.redundancyCost) fail(); num(l.progress, Math.min(T.redundancySeconds, now(s) - l.startedAt));
    if (l.completedAt !== null) { time(l.completedAt); if (l.completedAt < l.startedAt + T.redundancySeconds - EPS || l.progress !== T.redundancySeconds) fail(); }
    if (l.status === 'active' && (l.progress !== T.redundancySeconds || l.completedAt === null) || l.status === 'building' && (l.progress >= T.redundancySeconds || l.completedAt !== null)) fail();
  }
  const watershedIds = new Set();
  for (const r of raw.watersheds) {
    shape(r, ['linkId', 'observedAt', 'observed', 'withdrawn', 'care', 'sentWater', 'sentSoil', 'deliveredWater', 'deliveredSoil', 'appliedWater', 'appliedSoil']);
    const d = water(r.linkId); if (!d || watershedIds.has(r.linkId)) fail(); watershedIds.add(r.linkId); time(r.observedAt); if (r.observedAt < raw.createdAt || r.observedAt > raw.lastTickAt) fail();
    shape(r.observed, ['harvest', 'regen', 'care']); const current = counters(s, d.sourceId);
    for (const k of Object.keys(current)) num(r.observed[k], current[k]); num(r.withdrawn, r.observed.harvest); num(r.care, r.observed.care);
    for (const k of ['sentWater', 'sentSoil', 'deliveredWater', 'deliveredSoil', 'appliedWater', 'appliedSoil']) num(r[k], 1e12, -1e12);
    near(r.sentWater, r.deliveredWater + raw.pulses.filter(p => p.linkId === d.id).reduce((n, p) => n + p.waterDelta, 0));
    near(r.sentSoil, r.deliveredSoil + raw.pulses.filter(p => p.linkId === d.id).reduce((n, p) => n + p.soilDelta, 0));
    const recoveryBound = r.care / 60 * .018, withdrawalBound = r.withdrawn / baseStock(s,d.sourceId);
    for (const k of ['sentWater', 'deliveredWater', 'appliedWater']) num(r[k], recoveryBound, -withdrawalBound * d.water);
    for (const k of ['sentSoil', 'deliveredSoil', 'appliedSoil']) num(r[k], recoveryBound * .7, -withdrawalBound * d.soil);
    const windows = Math.floor((r.observedAt - raw.createdAt) / T.pulseSeconds + EPS);
    for (const k of ['sentWater', 'deliveredWater', 'appliedWater']) num(r[k], windows * .025, -windows * .04);
    for (const k of ['sentSoil', 'deliveredSoil', 'appliedSoil']) num(r[k], windows * .018, -windows * .025);
  }
  const pulseTimes = new Map();
  for (const p of raw.pulses) {
    shape(p, ['id', 'linkId', 'sentAt', 'arrivesAt', 'waterDelta', 'soilDelta']); const n = id(p.id, 'contested-body-pulse-'); if (serials.has(n)) fail(); serials.add(n);
    const d = water(p.linkId); if (!d || !watershedIds.has(d.id)) fail(); time(p.sentAt); if (p.sentAt < raw.createdAt + T.pulseSeconds - EPS || p.sentAt > raw.lastTickAt) fail(); near(p.arrivesAt, p.sentAt + d.delay);
    const prior = pulseTimes.get(d.id); if (prior !== undefined && p.sentAt - prior < T.pulseSeconds - EPS) fail(); pulseTimes.set(d.id, p.sentAt);
    num(p.waterDelta, .025, -.04); num(p.soilDelta, .018, -.025); if (Math.abs(p.waterDelta) + Math.abs(p.soilDelta) < EPS) fail();
  }
  const nativeIds = new Set();
  for (const q of raw.supports) {
    shape(q, ['id', 'siteId', 'targetId', 'payerSiteId', 'linkId', 'kind', 'family', 'nativeId', 'startedAt', 'cost']); id(q.id, 'contested-body-support-'); site(q.siteId); site(q.targetId); time(q.startedAt);
    const d = water(q.linkId), j = nativeJobs(s, q.family).find(j => j.id === q.nativeId); num(q.cost);
    if (!d || d.sourceId !== q.siteId || d.targetId !== q.targetId || q.payerSiteId !== q.targetId || !['water', 'repair'].includes(q.kind) || q.family !== (q.kind === 'water' ? 'service' : 'regional') || !j || j.siteId !== q.targetId || j.kind !== (q.kind === 'water' ? 'water' : 'reconstruct') || j.startedAt !== q.startedAt || q.startedAt < raw.createdAt || q.cost !== (q.family === 'service' ? j.cost : j.paid?.player) || nativeIds.has(`${q.family}:${q.nativeId}`)) fail();
    nativeIds.add(`${q.family}:${q.nativeId}`);
  }
  const kinds = ['mandate', 'redundancy', 'redundancy-ready', 'watershed', 'care', 'support', 'reconcile', 'interrupted', 'reconciled', 'delivered', 'lost', 'downstream'];
  let previous = raw.createdAt;
  for (const h of raw.history) {
    shape(h, ['id', 'siteId', 'at', 'kind', 'text']); const n = id(h.id, 'contested-body-'); if (serials.has(n)) fail(); serials.add(n); site(h.siteId); time(h.at); if (!kinds.includes(h.kind) || h.at < previous) fail(); previous = h.at; text(h.text);
  }
  if (raw.serial === 0 && (raw.history.length || raw.mandates.length || raw.links.length || raw.supports.length || raw.pulses.length)) fail();
  return structuredClone(raw);
}
