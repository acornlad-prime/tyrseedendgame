import { EARTH_SITES } from './earth-setting.js';
import { daughterAt, territorialAccess } from './governance.js';
import { distributedBodyOperatingCount } from './distributed-body.js';
import { lifeBodyView, lifeBodyWorkReason } from './life-body.js';
import { hungerMarineAccess, hungerMarineHabitat } from './hunger-marine.js';
import { hungerBiosphereEvidence } from './hunger-biosphere.js';
import { regionalDevelopmentView, regionalProjectReason } from './regional-development.js';
import { hungerServicesView, hungerServicesWorkReason } from './hunger-services.js';
import { hungerSwarmView } from './hunger-swarm.js';
import { livingPlanetPreflight } from './living-planet.js';
import { COEXISTENCE_BODY_FORMS as FORMS, COEXISTENCE_RESTORATIONS as RESTORATIONS, COEXISTENCE_BODY_LIMITS as L } from './coexistence-body-content.js';
const PREFIX = 'life-coexistence-body-', EPS = 1e-7;
const at = (s, id) => s.sites?.find(t => t.id === (typeof id === 'string' ? id : id?.id));
const rows = s => s.coexistenceBody?.sites || [];
const rowAt = (s, id) => rows(s).find(r => r.siteId === id);
const now = s => s.elapsed || 0;
const amount = n => Number.isFinite(n) ? Math.max(0, n) : 0;
const find = (xs, id) => (xs || []).find(x => x.id === id);
const formDef = id => find(FORMS, id), restorationDef = id => find(RESTORATIONS, id);
const no = reason => ({ ok: false, reason, message: reason });
const yes = message => ({ ok: true, message });
const activeJob = j => j && !['completed', 'complete', 'cancelled', 'lost', 'destroyed', 'ended', 'returned', 'abandoned'].includes(j.status);
const visible = (s, t, api) => !!t?.discovered && (t.act || 1) <= (s.campaign?.act || 1) && typeof api.nativeTargetVisible === 'function' && api.nativeTargetVisible(s, t.id) === true;
const commanded = (s, t) => !!t?.owned && !t.ruined && t.health > 0 && t.owner !== 'sibling' && !daughterAt(s, t);
const nerves = (s, t) => ['cortex', 'deepcortex', 'relay'].reduce((n, id) => n + distributedBodyOperatingCount(s, t, id), 0);
const neutral = () => ({ gatherMultiplier: 1, projectMultiplier: 1, relocationMultiplier: 1, maintenance: 0, supply: 0, defense: 0, transport: 0 });
function operatingReason(s, t) {
  if (!commanded(s, t) || !EARTH_SITES[t?.id]) return 'This living body is no longer under your command.';
  return t.owner && t.administration !== 'rule' && !territorialAccess(s, t) ? 'The local access agreement is unavailable.' : '';
}
function authority(s, t, api) {
  if (!visible(s, t, api) || !commanded(s, t) || !EARTH_SITES[t.id]) return 'Choose a currently connected, surviving Earth body under your command.';
  return api.authorityReason?.(s, t) || (t.owner && t.administration !== 'rule' && !territorialAccess(s, t) ? 'Restore the local access agreement.' : '');
}
function counters(s, t) {
  const planet = s.livingPlanet?.regions?.[t.id], bio = s.hungerBiosphere?.regions?.[t.id];
  const swarm = s.hungerSwarm?.territories?.find(r => r.siteId === t.id);
  return { care: amount(planet?.care?.serviceSeconds) + (s.hungerServices?.jobs || []).filter(j => j.siteId === t.id).reduce((n, j) => n + amount(j.serviceSeconds), 0),
    harvest: amount(bio?.harvestedStock), regeneration: amount(planet?.regenerated) + amount(planet?.pending?.regenerated),
    destruction: amount(s.mobility?.stripped?.[t.id]?.consumed) + amount(s.dominion?.regions?.[t.id]?.consumed) + amount(swarm?.consumedStock) + (s.hungerIncorporation?.jobs || []).filter(j => j.siteId === t.id && j.kind === 'feed').reduce((n, j) => n + amount(j.yielded), 0) };
}
function blankSite(s, t) { return { siteId: t.id, observedAt: now(s), observed: counters(s, t), samples: [], form: null, formerForms: [], restoration: null, coordination: null }; }
export function createCoexistenceBody(s = {}) { return { version: 1, createdAt: now(s), lastTickAt: now(s), serial: 0, sites: [], history: [] }; }
function ensure(s, t) { let r = rowAt(s, t.id); if (!r) { r = blankSite(s, t); s.coexistenceBody.sites.push(r); } return r; }
function remember(s, siteId, kind, subjectId, text, api) {
  const m = s.coexistenceBody;
  m.history.push({ id: `coexistence-body-${++m.serial}`, siteId, at: now(s), kind, subjectId, text });
  if (m.history.length > L.history) m.history.splice(0, m.history.length - L.history);
  if (visible(s, at(s, siteId), api)) api.note?.(s, text, kind.includes('lost') || kind.includes('interrupted') ? 'warning' : 'story');
}
function localPattern(s, r) {
  const t = at(s, r?.siteId), samples = (r?.samples || []).filter(x => x.at > now(s) - L.evidenceSeconds);
  const care = samples.reduce((n, x) => n + x.care, 0), predation = samples.reduce((n, x) => n + x.predation, 0);
  const protects = care >= L.careThreshold && t?.population > 0, consumes = predation >= L.predationThreshold;
  return { care, predation, position: protects && consumes ? 'mixed' : protects ? 'care' : consumes ? 'predation' : 'unformed' };
}
function disagreement(s, r, api, observedOnly = false) {
  const t = at(s, r?.siteId), p = localPattern(s, r);
  if (!t || operatingReason(s, t) || observedOnly && !visible(s, t, api) || !nerves(s, t) || p.position === 'unformed') return null;
  if (p.position === 'mixed') return { siteId: t.id, position: 'mixed' };
  return rows(s).filter(x => x !== r).map(x => ({ x, t: at(s, x.siteId), p: localPattern(s, x) }))
    .find(x => !operatingReason(s, x.t) && (!observedOnly || visible(s, x.t, api)) && nerves(s, x.t) && x.p.position !== 'unformed' && x.p.position !== p.position)?.x || null;
}
function destructiveBusy(s, id) {
  return (s.mobility?.jobs || []).some(j => j.siteId === id && j.kind === 'strip') ||
    (s.dominion?.jobs || []).some(j => j.siteId === id && j.kind === 'consume' && activeJob(j)) ||
    (s.hungerSwarm?.jobs || []).some(j => j.siteId === id && ['convert', 'harvest', 'assimilate', 'breach'].includes(j.kind) && activeJob(j)) ||
    (s.hungerDomains?.jobs || []).some(j => j.siteId === id && ['harvest', 'convert'].includes(j.mode) && activeJob(j)) ||
    (s.hungerIncorporation?.jobs || []).some(j => j.siteId === id && ['feed', 'digest'].includes(j.kind) && activeJob(j));
}
function protectedBranch(s, t) {
  const c = rowAt(s, t?.id)?.coordination;
  return c && c.ownerId === (t?.owner || null) && ['autonomy', 'negotiate', 'accord'].includes(c.mode) && ['care', 'mixed'].includes(c.position) && commanded(s, t);
}
/** Pure global guard. This grants no human consent and never overrides another owner. */
export function coexistenceBodyGuard(s, action, p = {}, api = {}) {
  if (!s.coexistenceBody || typeof action !== 'string' || action.startsWith(PREFIX) || !p || typeof p !== 'object') return '';
  const global = action === 'policy-feed' && p.id === 'consume';
  const destructive = global || ['mobility-strip', 'dominion-consume', 'life-hunger-swarm-convert', 'life-hunger-swarm-harvest', 'life-hunger-swarm-assimilate', 'life-hunger-swarm-breach', 'life-hunger-marine-convert', 'life-hunger-marine-harvest', 'life-incorporation-feed'].includes(action) || action === 'life-hunger-domain-start' && ['harvest', 'convert'].includes(p.mode) || action === 'life-planet-policy' && p.policy === 'strip';
  if (!destructive) return '';
  const targets = global ? (s.sites || []) : [at(s, p.siteId || p.sourceId || s.selectedSite)];
  return targets.some(t => protectedBranch(s, t)) ? 'This branch keeps its agreed protection against destructive feeding. Review its autonomy or explicitly impose unity before overriding that internal limit; civic rights still apply.' : '';
}
export function coexistenceBodyEffects(s, site, api = {}) {
  const t = at(s, site), r = rowAt(s, t?.id), e = neutral();
  if (!r || operatingReason(s, t)) return e;
  // Rebuilding exposes the actual working body throughout allocated native
  // construction. This is one additional transitional weakness, not a second
  // copy of the finished layout's benefits or paid capital.
  if (r.form && ['building', 'dismantling'].includes(formStatus(s, r))) {
    e.gatherMultiplier = .5; e.projectMultiplier = .65; e.defense = -3;
  }
  if (!nerves(s, t)) return e;
  const c = r.coordination;
  if (!c || c.ownerId !== (t.owner || null)) { if (disagreement(s, r, api)) { e.projectMultiplier *= .8; e.transport -= 1; } return e; }
  if (c.mode === 'force') { e.maintenance = 3; e.projectMultiplier *= .7; return e; }
  if (c.mode === 'negotiate') { e.maintenance = 1; e.projectMultiplier *= .6; e.gatherMultiplier *= .65; return e; }
  if (c.mode === 'accord') { e.maintenance = .3; e.projectMultiplier *= .95; e.gatherMultiplier *= .8; e.transport += 1; return e; }
  e.maintenance = .4;
  if (['care', 'mixed'].includes(c.position)) { e.gatherMultiplier *= .55; e.projectMultiplier *= .8; e.transport += 1; }
  else { e.gatherMultiplier *= 1.1; e.defense -= 1; }
  return e;
}
function terrainReason(s, t, d) {
  if (!d) return 'Choose a known body form.';
  if (d.id === 'dispersed-marine' && (!hungerMarineHabitat(t) || !hungerMarineAccess(s, t).passage)) return 'The dispersed form needs coastal or marine ground and maintained swimming transport.';
  if (d.id === 'rooted-continental' && !EARTH_SITES[t.id]?.terrestrial) return 'The continental form needs terrestrial ground.';
  if (d.id === 'mobile-consuming' && !['feeder', 'reef', 'extractor', 'refinery'].some(id => distributedBodyOperatingCount(s, t, id) > 0)) return 'Keep an awake feeding organ beside the mobile nursery.';
  return '';
}
function source(s, ref) {
  return find(ref?.family === 'body' ? s.lifeBody?.jobs : ref?.family === 'regional' ? s.regionalDevelopment?.projects : ref?.family === 'service' ? s.hungerServices?.jobs : ref?.family === 'swarm' ? s.hungerSwarm?.jobs : [], ref?.id);
}
function restoredState(s, r) {
  const q = r?.restoration; if (!q) return 'none';
  if (q.status === 'cancelled') return 'cancelled';
  const jobs = q.refs.map(ref => source(s, ref));
  if (jobs.some(j => !j || ['cancelled', 'lost', 'destroyed', 'ended', 'abandoned'].includes(j.status))) return 'interrupted';
  if (jobs.some(j => j.progress < j.duration)) return 'building';
  return q.status;
}
function nativeQuote(s, t, action, p, api, cache = {}) {
  const selected = { ...s, selectedSite: t.id };
  if (['life-body-start', 'life-body-remove'].includes(action)) {
    const option = (cache.body ||= lifeBodyView(selected, api))?.options.find(o => o.id === p.id), remove = action === 'life-body-remove';
    return option ? { reason: remove ? option.removeReason || (!option.installed ? 'This arrangement is not installed.' : '') : option.disabledReason, ...(remove ? option.removeQuote : option.quote) } : { reason: 'Native body reconstruction is unavailable.' };
  }
  if (action === 'regional-development-start') {
    const option = (cache.regional ||= regionalDevelopmentView(selected, api))?.options.find(o => o.id === p.id);
    return option ? { reason: option.disabledReason, cost: option.playerCost, civicCost: option.partnerCost, duration: option.duration } : { reason: 'Native regional repair is unavailable.' };
  }
  if (action === 'life-hunger-service-build') {
    const option = (cache.services ||= hungerServicesView(selected, api))?.offers.find(o => o.id === p.kind);
    return option ? { reason: option.disabledReason, cost: option.cost, duration: option.duration } : { reason: 'Native environmental service is unavailable.' };
  }
  if (action === 'life-hunger-swarm-convert') {
    const option = (cache.swarm ||= hungerSwarmView(selected, api))?.options.find(o => o.kind === 'convert');
    return option ? { reason: coexistenceBodyGuard(s, action, p, api) || option.disabledReason, cost: option.quote.cost, duration: option.quote.duration } : { reason: 'Native conversion is unavailable.' };
  }
  if (action.startsWith('life-planet-')) { const q = livingPlanetPreflight(s, action, p, api); return { reason: q?.ok ? '' : q?.message || 'Native habitat management is unavailable.', cost: q?.quote?.localCost || 0, duration: 0 }; }
  return { reason: 'No native quote exists for that action.' };
}
function restorationOrders(s, t, id) {
  if (id === 'alien-productive') return [{ action: 'life-hunger-swarm-convert', payload: { siteId: t.id }, family: 'swarm' }];
  const orders = [{ action: 'regional-development-start', payload: { siteId: t.id, id: 'reconstruct' }, family: 'regional' }];
  if (id === 'climate-resilient') orders.push({ action: 'life-hunger-service-build', payload: { siteId: t.id, kind: 'water' }, family: 'service' });
  else if (!s.livingPlanet?.regions?.[t.id]?.care.enabled) orders.push({ action: 'life-planet-care', payload: { siteId: t.id, enabled: true } });
  const policy = id === 'old-habitat' ? 'reserve' : 'balanced';
  if (s.livingPlanet?.regions?.[t.id]?.policy !== policy) orders.push({ action: 'life-planet-policy', payload: { siteId: t.id, policy } });
  return orders;
}
const allowedPayload = {
  specialize: ['siteId', 'id', 'confirm'], dismantle: ['siteId', 'confirm'], 'cancel-form': ['siteId', 'confirm'], coordinate: ['siteId', 'mode', 'confirm'], restore: ['siteId', 'id', 'confirm'], 'cancel-restoration': ['siteId', 'confirm'], care: ['siteId'],
};
function quote(s, action, p, api, cache = {}) {
  const kind = action.slice(PREFIX.length), t = at(s, p.siteId || s.selectedSite), r = rowAt(s, t?.id);
  if (!allowedPayload[kind] || !p || typeof p !== 'object' || Array.isArray(p) || Object.keys(p).some(k => !allowedPayload[kind].includes(k))) return no('Choose only the displayed body instruction and fields.');
  if (!s.coexistenceBody || s.ending || s.event || s.lifeStory?.pending) return no('Resolve the current moment before changing the living body.');
  let why = authority(s, t, api); if (why) return no(why);
  if (typeof api.command !== 'function') return no('The construction controls are unavailable.');
  const q = { ok: true, reason: '', siteId: t.id, cost: 0, civicCost: 0, duration: 0, orders: [] };
  const add = (action, payload, family = null) => { const n = nativeQuote(s, t, action, payload, api, cache); q.reason ||= n.reason || ''; q.cost += amount(n.cost); q.civicCost += amount(n.civicCost); q.duration = Math.max(q.duration, amount(n.duration)); q.orders.push({ action, payload, family }); };
  if (kind === 'specialize') {
    const d = formDef(p.id); q.reason = terrainReason(s, t, d);
    const previous = r?.form, job = previous && source(s, { family: 'body', id: previous.jobId });
    if ((r?.formerForms.length || 0) >= 128) q.reason ||= 'This body has reached its bounded reconstruction history.';
    if (previous && (job?.status === 'building' || find(s.lifeBody?.layouts, previous.jobId))) q.reason ||= 'Dismantle the current form through paid work before reconstructing a different body.';
    if (d) add('life-body-start', { siteId: t.id, id: d.layout }, 'body');
  } else if (kind === 'dismantle') {
    const d = formDef(r?.form?.id);
    if (!d || !find(s.lifeBody?.layouts, r.form.jobId)) q.reason = 'Choose an installed body form.';
    else add('life-body-remove', { siteId: t.id, id: d.layout }, 'body');
  } else if (kind === 'cancel-form') {
    const job = r?.form && source(s, { family: 'body', id: r.form.removalId || r.form.jobId });
    if (!job || job.status !== 'building') q.reason = 'No unfinished form reconstruction remains here.';
    else q.orders.push({ action: 'life-body-cancel', payload: { id: job.id } });
  } else if (kind === 'coordinate') {
    const pattern = localPattern(s, r), conflict = disagreement(s, r, api, true), c = r?.coordination;
    if (!['autonomy', 'negotiate', 'force'].includes(p.mode)) q.reason = 'Choose local autonomy, internal negotiation or explicit forced unity.';
    else if (!api.coexistenceBodyEffectsConnected || !api.coexistenceBodyGuards) q.reason = 'Regional operating controls are unavailable.';
    else if (!nerves(s, t)) q.reason = 'Keep an awake local nerve chamber or relay.';
    else if (!conflict && !c) q.reason = 'Regional priorities must first diverge through care and feeding.';
    else if (p.mode === c?.mode) q.reason = 'That regional arrangement is already in force.';
    else if (p.mode !== 'force' && ['care', 'mixed'].includes(pattern.position === 'unformed' ? c?.position : pattern.position) && (s.campaign?.policies?.feed === 'consume' || s.livingPlanet?.regions?.[t.id]?.policy === 'strip')) q.reason = 'End destructive body-wide feeding and local overdrawing before promising this protective branch restraint.';
    else if (p.mode !== 'force' && destructiveBusy(s, t.id)) q.reason = 'Cancel existing destructive work before promising local restraint.';
    else if (p.mode === 'negotiate' && pattern.care < L.careThreshold) q.reason = 'Support the people living here before negotiating a shared practice.';
    q.position = pattern.position === 'unformed' ? c?.position || 'unformed' : pattern.position;
    q.duration = p.mode === 'negotiate' ? L.negotiationSeconds : 0;
  } else if (kind === 'restore') {
    const d = restorationDef(p.id), e = hungerBiosphereEvidence(s, t.id);
    if (!d) q.reason = 'Choose an authored restoration approach.';
    else if (!e || Math.max(1 - e.nativeIntegrity, 1 - (s.regionalDevelopment?.regions?.[t.id]?.ecology ?? 1), 1 - (s.regionalDevelopment?.regions?.[t.id]?.infrastructure ?? 1)) < .05) q.reason = 'This place has no measured ecological or infrastructure aftermath to rebuild.';
    else if (r?.restoration && !['interrupted', 'cancelled'].includes(restoredState(s, r))) q.reason = 'Finish or explicitly end the current restoration commitment first.';
    else if (p.id === 'alien-productive' && (t.population > 0 || t.industry > 0)) q.reason = 'Alien replacement here would affect an existing community. Resolve its real rights and presence through the ordinary systems; restoration cannot erase it.';
    if (d) for (const o of restorationOrders(s, t, p.id)) add(o.action, o.payload, o.family);
    q.duration += L.restorationSeconds;
    if (t.biomass + EPS < q.cost + amount(t.reserve)) q.reason ||= `Keep ${q.cost} biomass plus the protected local reserve for this complete package.`;
  } else if (kind === 'care') {
    if (s.livingPlanet?.regions?.[t.id]?.care.enabled) q.reason = 'Native habitat care is already funded here.';
    else add('life-planet-care', { siteId: t.id, enabled: true });
  } else if (kind === 'cancel-restoration') {
    const restoration = r?.restoration;
    if (!restoration || ['cancelled', 'interrupted'].includes(restoredState(s, r))) q.reason = 'No continuing restoration package remains.';
    else for (const ref of restoration.refs) {
      const j = source(s, ref); if (!j || ['cancelled', 'lost', 'destroyed', 'ended'].includes(j.status)) continue;
      const action = { regional: 'regional-development-cancel', service: 'life-hunger-service-end', swarm: 'life-hunger-swarm-cancel' }[ref.family];
      if (ref.family !== 'swarm' || j.status === 'building') q.orders.push({ action, payload: { id: j.id, ...(ref.family === 'service' ? { confirm: true } : {}) } });
    }
  }
  q.ok = !q.reason; return q;
}
function nativeList(s, family) { return family === 'body' ? s.lifeBody.jobs : family === 'regional' ? s.regionalDevelopment.projects : family === 'service' ? s.hungerServices.jobs : s.hungerSwarm.jobs; }
/** Composite commitments are atomic, but native owners alone charge, refund,
 * reserve terrain and move work. Failed native checks leave the original intact. */
export function coexistenceBodyAction(s, action, p = {}, api = {}) {
  if (typeof action !== 'string' || !action.startsWith(PREFIX)) return null;
  if (!p || typeof p !== 'object' || Array.isArray(p)) return no('Choose the displayed body instruction and fields.');
  const q = quote(s, action, p, api); if (!q.ok) return no(q.reason);
  const kind = action.slice(PREFIX.length);
  if ((kind === 'coordinate' && p.mode === 'force' || kind === 'restore' && p.id === 'alien-productive' || kind === 'cancel-restoration' || ['specialize', 'dismantle', 'cancel-form'].includes(kind)) && p.confirm !== true) return no('Review and explicitly confirm the displayed consequences first.');
  const candidate = structuredClone(s), messages = [], nextApi = { ...api, note: (_s, ...args) => messages.push(args) }, refs = [];
  for (const order of q.orders) {
    const previous = order.family ? new Set(nativeList(candidate, order.family).map(j => j.id)) : null;
    const result = api.command(candidate, order.action, order.payload);
    if (!result?.ok) return no(`Nothing was committed. ${result?.message || 'This work could not begin.'}`);
    if (order.family) {
      const job = nativeList(candidate, order.family).find(j => !previous.has(j.id));
      if (!job) return no('Nothing was committed. Native work produced no exact paid receipt.');
      refs.push({ family: order.family, id: job.id });
    }
  }
  const t = at(candidate, q.siteId), r = ensure(candidate, t);
  if (['specialize', 'dismantle'].includes(kind)) {
    const dependent = t.population > 0 || (candidate.governance?.agreements || []).some(a => ['active', 'breached'].includes(a.status) && a.siteIds?.includes(t.id) && ['water-service', 'joint-grid', 'watershed'].includes(a.kind)) || (candidate.hungerIncorporation?.batches || []).some(b => b.siteId === t.id && ['supported', 'suspended'].includes(b.status));
    if (dependent) {
      if (typeof api.forecast !== 'function') return no('Check continuing support before reshaping a body that houses people or supplies promised services.');
      // Bind the proposed form before evaluating its temporary weakness.
      const proposed = kind === 'specialize' ? { id: p.id, jobId: refs[0].id, removalId: null, status: 'building' } : { ...r.form, removalId: refs[0].id, status: 'dismantling' };
      r.form = proposed;
      const before = api.forecast(s)?.siteRates?.[t.id], after = api.forecast(candidate)?.siteRates?.[t.id];
      if (!before || !after || ![before.maintenanceFactor, before.service, after.maintenanceFactor, after.service].every(Number.isFinite)) return no('The support forecast is unavailable; nothing was committed.');
      if (after.maintenanceFactor + EPS < before.maintenanceFactor || after.service + EPS < before.service) return no('Nothing was committed. Reshaping would reduce support for residents or promised services. Build replacement supply, explicitly resolve the real promise, or resettle residents before withdrawing these chambers.');
    }
  }
  if (kind === 'specialize') {
    r.form = { id: p.id, jobId: refs[0].id, removalId: null, status: 'building' };
    remember(candidate, t.id, 'form-started', refs[0].id, `${t.name}: reconstruction of the ${formDef(p.id).name.toLowerCase()} is paid for. The benefits await the real anatomical work.`, nextApi);
  } else if (kind === 'dismantle') { r.form.removalId = refs[0].id; r.form.status = 'dismantling'; }
  else if (kind === 'cancel-form') r.form.status = formStatus(candidate, r);
  else if (kind === 'coordinate') {
    r.coordination = { mode: p.mode, position: q.position, ownerId: t.owner || null, since: now(candidate), progress: 0 };
    remember(candidate, t.id, 'coordination', p.mode, p.mode === 'force' ? `${t.name}: you force the regional nerves into one answer. Suppression now consumes 3 energy/s and slows construction by 30%.` : p.mode === 'negotiate' ? `${t.name}: internal negotiation begins around care for the people living here. Sixty fully supplied seconds must establish a shared practice; discussion slows gathering and construction.` : `${t.name}: its ${q.position === 'predation' ? 'feeding' : 'protective'} branch gains local discretion. Its gathering and defensive priorities change.`, nextApi);
  } else if (kind === 'restore') {
    const serviceBaseline = p.id === 'old-habitat' ? amount(candidate.livingPlanet?.regions?.[t.id]?.care.serviceSeconds) : p.id === 'alien-productive' ? amount(candidate.hungerSwarm?.territories?.find(x => x.siteId === t.id)?.serviceSeconds) : 0;
    r.restoration = { id: p.id, refs, startedAt: now(candidate), status: 'building', serviceBaseline, observedCompleteAt: null };
    remember(candidate, t.id, 'restoration-started', p.id, `${t.name}: ${restorationDef(p.id).name.toLowerCase()} is funded. ${q.cost} local biomass${q.civicCost ? ` and ${q.civicCost} civic biomass` : ''} committed; permanent ecological losses remain.`, nextApi);
  } else if (kind === 'cancel-restoration') {
    r.restoration.status = 'cancelled';
    remember(candidate, t.id, 'restoration-interrupted', r.restoration.id, `${t.name}: the restoration commitment ended. Unfinished shares returned to their contributors. Earlier repairs and the habitat-care policy remain.`, nextApi);
  }
  Object.assign(s, candidate);
  for (const args of messages) api.note?.(s, ...args);
  return yes(kind === 'coordinate' ? 'The regional choice is now in force.' : 'The work is funded. Its progress and continuing needs are shown here.');
}
function formStatus(s, r) {
  const f = r.form; if (!f) return 'none';
  const removal = f.removalId && source(s, { family: 'body', id: f.removalId });
  if (removal?.status === 'building') return 'dismantling';
  if (removal?.status === 'completed') return 'dismantled';
  const j = source(s, { family: 'body', id: f.jobId });
  if (j?.status === 'building') return 'building';
  if (j?.status === 'cancelled') return 'cancelled';
  return find(s.lifeBody?.layouts, f.jobId) ? 'installed' : 'lost';
}
function restorationService(s, t, r) {
  const q = r.restoration;
  if (q.id === 'old-habitat') return amount(s.livingPlanet?.regions?.[t.id]?.care.serviceSeconds);
  if (q.id === 'alien-productive') return amount(s.hungerSwarm?.territories?.find(x => x.siteId === t.id)?.serviceSeconds);
  return amount(source(s, q.refs.find(x => x.family === 'service'))?.serviceSeconds);
}
function restorationOperating(s, t, r) {
  const q = r.restoration;
  for (const ref of q.refs) {
    const j = source(s, ref); if (!j || j.progress < j.duration) return false;
    if (ref.family === 'regional' && (j.status !== 'active' || j.arrears > 0 || regionalProjectReason(s, j))) return false;
    if (ref.family === 'service' && (j.status !== 'active' || hungerServicesWorkReason(s, j))) return false;
    if (ref.family === 'swarm' && (j.status !== 'complete' || j.ownerAtStart !== (t.owner || null) || s.hungerSwarm.territories.find(x => x.siteId === t.id)?.status !== 'active')) return false;
  }
  return q.id !== 'old-habitat' || s.livingPlanet?.regions?.[t.id]?.care.enabled && s.livingPlanet.regions[t.id].policy === 'reserve';
}
export function coexistenceBodyTick(s, f = {}, dt, api = {}) {
  const m = s.coexistenceBody;
  if (!m || s.ending || !(dt > 0) || !Number.isFinite(dt)) return;
  const span = Math.min(dt, Math.max(0, now(s) - m.lastTickAt)); if (!(span > 0)) return;
  m.lastTickAt = now(s);
  for (const t of s.sites || []) {
    if (!visible(s, t, api) || !commanded(s, t) || !EARTH_SITES[t.id]) continue;
    const r = ensure(s, t), c = counters(s, t), previous = r.observed;
    // Gaps in observation are rebased, never assigned to the most recent window.
    const continuous = span <= L.evidenceSeconds && now(s) - r.observedAt <= span + EPS;
    const care = continuous && t.population > 0 ? Math.min(span, Math.max(0, c.care - previous.care)) : 0;
    const predation = continuous ? Math.max(0, c.harvest - previous.harvest - Math.max(0, c.regeneration - previous.regeneration)) + Math.max(0, c.destruction - previous.destruction) : 0;
    r.observed = c; r.observedAt = now(s);
    r.samples = r.samples.filter(x => x.at > now(s) - L.evidenceSeconds);
    if (care > 0 || predation > 0) {
      const last = r.samples.at(-1), bucket = Math.floor(now(s) / L.bucketSeconds);
      if (last && Math.floor(last.at / L.bucketSeconds) === bucket) { last.at = now(s); last.care += care; last.predation += predation; }
      else r.samples.push({ at: now(s), care, predation });
    }
    if (r.form) {
      const status = formStatus(s, r);
      if (status === 'dismantled' && !r.formerForms.some(x => x.jobId === r.form.jobId)) r.formerForms.push({ id: r.form.id, jobId: r.form.jobId, removalId: r.form.removalId, at: now(s) });
      if (status !== r.form.status) { r.form.status = status; remember(s, t.id, status === 'installed' ? 'form-completed' : 'form-lost', r.form.jobId, `${t.name}: the ${formDef(r.form.id).name.toLowerCase()} is ${status}. ${status === 'installed' ? 'Its new arrangement begins working.' : 'Spent work cannot be recovered.'}`, api); }
    }
    if (r.restoration && !['cancelled', 'interrupted'].includes(r.restoration.status)) {
      const q = r.restoration, state = restoredState(s, r);
      if (state === 'interrupted') { q.status = 'interrupted'; remember(s, t.id, 'restoration-interrupted', q.id, `${t.name}: the ${restorationDef(q.id).name.toLowerCase()} lost a supporting project. Earlier repairs and scars remain.`, api); }
      else if (q.observedCompleteAt === null && q.refs.every(ref => { const j = source(s, ref); return j && j.progress >= j.duration; })) {
        q.observedCompleteAt = now(s); q.serviceBaseline = restorationService(s, t, r); q.status = 'establishing';
      } else if (q.status !== 'completed' && q.observedCompleteAt !== null && restorationOperating(s, t, r) && restorationService(s, t, r) - q.serviceBaseline + EPS >= L.restorationSeconds) {
        q.status = 'completed';
        remember(s, t.id, 'restoration-completed', q.id, `${t.name}: ${q.id === 'old-habitat' ? 'the surviving habitat has received repair and thirty seconds of maintained care. Gathering remains restrained; lost diversity has not returned' : q.id === 'climate-resilient' ? 'the repaired community now has maintained water-treatment tissue. Thirty supplied seconds established the water benefit, with continuing upkeep still needed' : 'finite ground has become maintained alien terrain. Its productive tissue now occupies ground once held by the old habitat'}.`, api);
      }
    }
    const coordination = r.coordination;
    if (coordination?.mode === 'negotiate' && coordination.ownerId === (t.owner || null) && !authority(s, t, api) && nerves(s, t)) {
      const rate = f.siteRates?.[t.id];
      if (care > 0 && rate?.maintenanceFactor >= .999 && rate?.service >= .999 && !destructiveBusy(s, t.id)) coordination.progress = Math.min(L.negotiationSeconds, coordination.progress + Math.min(span, care));
      if (coordination.progress >= L.negotiationSeconds) { coordination.mode = 'accord'; remember(s, t.id, 'accord', 'accord', `${t.name}: repeated, supplied care gave the regional nerves a shared practice. Freight gains 1; gathering stays 20% lower and agreement needs 0.3 energy/s. The people living here retain their own institutions.`, api); }
    }
  }
}
function confirmation(kind, p) {
  return kind === 'specialize' ? 'Fund this anatomical reconstruction? Gathering halves, construction slows 35% and defense falls by 3 until paid work finishes. A later change of form requires paid dismantling and new construction.' : kind === 'cancel-form' ? 'Cancel unfinished restructuring? Only the unworked share returns to this same local reserve. Already spent work stays lost; the prior installed form, if any, remains.' : kind === 'dismantle' ? 'Dismantle this paid form? During restructuring, gathering halves, construction slows 35% and defense falls by 3. Resident and service protection must remain supplied. Reconstruction into another form requires new material and time.' : kind === 'coordinate' && p.mode === 'force' ? 'Force this branch into unity? Suppression costs 3 energy/s and slows local construction by 30%; existing human rights and refusals remain.' : kind === 'restore' && p.id === 'alien-productive' ? 'Permanently replace this finite ground with alien terrain? Native habitat and diversity loss remain recorded. The old habitat cannot be recovered by cancelling completed work.' : kind === 'cancel-restoration' ? 'End these continuing restoration projects? Only unfinished shares can return. Earlier ecological changes, care policy and losses remain.' : null;
}
export function coexistenceBodyView(s, api = {}) {
  const m = s.coexistenceBody, sites = [];
  for (const t of s.sites || []) {
    if (!visible(s, t, api) || !EARTH_SITES[t.id] || !commanded(s, t)) continue;
    const r = rowAt(s, t.id), p = localPattern(s, r), c = r?.coordination, conflict = disagreement(s, r, api, true), cache = {}, actions = [];
    const action = (kind, payload, label) => { const a = PREFIX + kind, q = quote(s, a, { siteId: t.id, ...payload }, api, cache); actions.push({ action: a, payload: { siteId: t.id, ...payload }, label, ok: q.ok, reason: q.reason || '', cost: q.cost || 0, duration: q.duration || 0, confirmation: confirmation(kind, payload), ...(q.civicCost ? { civicCost: q.civicCost } : {}) }); };
    if (t.id === s.selectedSite) {
      for (const d of FORMS) action('specialize', { id: d.id }, `Reconstruct: ${d.name}`);
      if (r?.form) { action('dismantle', {}, 'Dismantle this form'); if (['building', 'dismantling'].includes(formStatus(s, r))) action('cancel-form', {}, 'Cancel unfinished reconstruction'); }
      if (conflict || c) for (const mode of ['autonomy', 'negotiate', 'force']) action('coordinate', { mode }, { autonomy: 'Allow regional autonomy', negotiate: 'Negotiate a shared practice', force: 'Force one answer' }[mode]);
      for (const d of RESTORATIONS) action('restore', { id: d.id }, d.name);
      if (r?.restoration && !['cancelled', 'interrupted'].includes(restoredState(s, r))) action('cancel-restoration', {}, 'End this restoration commitment');
      if (!s.livingPlanet?.regions?.[t.id]?.care.enabled) action('care', {}, 'Fund habitat care');
    }
    const descriptions = [];
    if (r?.formerForms?.length) descriptions.push(`Former forms remain in the body’s record: ${r.formerForms.map(x => formDef(x.id).name).join(', ')}. Returning to an earlier form requires reconstruction.`);
    if (r?.form) { descriptions.push(formDef(r.form.id).description); const j = source(s, { family: 'body', id: r.form.removalId || r.form.jobId }); if (j?.status === 'building') descriptions.push(`Reshaping exposes the body: gathering halves, construction slows 35%, and defense falls by 3. Work completed: ${Math.floor(j.progress)} of ${j.duration} seconds; ${j.reason || 'waiting for allocated work'}.`); }
    if (c) descriptions.push(c.mode === 'negotiate' ? `Negotiation: ${Math.floor(c.progress)} of ${L.negotiationSeconds} seconds of maintained care.` : c.mode === 'force' ? 'Forced unity consumes 3 energy/s and slows construction by 30%.' : c.mode === 'accord' ? 'The maintained internal accord restrains gathering by 20%, costs 0.3 energy/s and adds 1 freight capacity.' : c.position === 'predation' ? 'Local feeding discretion raises gathering 10%, costs 0.4 energy/s and gives up 1 defense.' : 'Local protective discretion reduces gathering by 45% and construction by 20%, adds 1 freight capacity and costs 0.4 energy/s.');
    if (r?.restoration) descriptions.push(`${restorationDef(r.restoration.id).name}: ${restoredState(s, r)}. ${restorationDef(r.restoration.id).description}`);
    sites.push({ id: t.id, siteId: t.id, siteName: t.name, current: true,
      summary: [r?.form ? `${formDef(r.form.id).name}: ${formStatus(s, r)}` : 'No committed large-scale form', c ? `Regional ${c.mode}` : conflict ? 'Regional disagreement' : 'No established disagreement', r?.restoration ? `${restorationDef(r.restoration.id).name}: ${restoredState(s, r)}` : ''].filter(Boolean).join(' · '),
      description: p.position === 'unformed' ? 'Regional priorities grow from how this body feeds and whom it supports.' : `Recently, this body supplied ${Math.floor(p.care)} seconds of care for the people living here and withdrew ${p.predation.toFixed(1)} biomass beyond renewal. ${conflict ? 'Its local nerve pattern does not fit the other feeding and protective habits in the body; unresolved construction slows 20% and freight loses 1 capacity.' : 'These habits shape its regional priorities.'}`,
      jobs: r?.form ? [r.form.removalId || r.form.jobId].map(id => source(s, { family: 'body', id })).filter(j => j?.status === 'building').map(j => ({ id: j.id, name: `${j.remove ? 'Dismantling' : 'Reconstructing'} ${formDef(r.form.id).name.toLowerCase()}`, status: j.status, reason: j.reason || lifeBodyWorkReason(s, j, api), progress: j.progress, duration: j.duration })) : [],
      descriptions, metrics: [{ label: 'People living here', value: t.population || 0 }], actions });
  }
  return { visible: sites.length > 0 && (s.campaign?.act || 1) >= 2, sites,
    history: (m?.history || []).filter(h => visible(s, at(s, h.siteId), api)).map(h => ({ ...h })) };
}

/** Present-day schema is strict. Migration calls createCoexistenceBody explicitly;
 * restore never invents past observation, paid work, service or consent. */
export function restoreCoexistenceBody(raw, s) {
  const fail = () => { throw new Error('Invalid coexistence body memory.'); };
  const shape = (v, keys) => { if (!v || typeof v !== 'object' || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)) || Object.keys(v).length !== keys.length || keys.some(k => !Object.hasOwn(v, k))) fail(); };
  const num = (v, max = 1e12, min = 0) => { if (!Number.isFinite(v) || v < min || v > max) fail(); };
  const time = v => num(v, now(s));
  const text = (v, max = 1000) => { if (typeof v !== 'string' || v.length > max) fail(); };
  const list = (v, max) => { if (!Array.isArray(v) || v.length > max) fail(); };
  shape(raw, ['version', 'createdAt', 'lastTickAt', 'serial', 'sites', 'history']);
  if (raw.version !== 1 || !Number.isSafeInteger(raw.serial)) fail();
  num(raw.serial, 1e9); time(raw.createdAt); time(raw.lastTickAt); if (raw.lastTickAt < raw.createdAt) fail();
  list(raw.sites, s.sites.length); list(raw.history, L.history);
  const siteIds = new Set(), nativeIds = new Set();
  const bodyRef = (id, siteId, formId, remove) => {
    text(id, 100); const j = source(s, { family: 'body', id });
    if (!j || j.siteId !== siteId || j.specializationId !== formDef(formId)?.layout || j.remove !== remove || j.startedAt < raw.createdAt || nativeIds.has(`body:${id}`)) fail();
    nativeIds.add(`body:${id}`); return j;
  };
  for (const r of raw.sites) {
    shape(r, ['siteId', 'observedAt', 'observed', 'samples', 'form', 'formerForms', 'restoration', 'coordination']);
    const t = at(s, r.siteId);
    if (!t || !EARTH_SITES[t.id] || siteIds.has(r.siteId)) fail(); siteIds.add(r.siteId);
    time(r.observedAt); if (r.observedAt < raw.createdAt || r.observedAt > raw.lastTickAt + EPS) fail();
    shape(r.observed, ['care', 'harvest', 'regeneration', 'destruction']); for (const value of Object.values(r.observed)) num(value);
    // Every observational total remains bounded by its extant native source.
    const current = counters(s, t); for (const key of Object.keys(current)) if (r.observed[key] > current[key] + EPS) fail();
    list(r.samples, Math.ceil(L.evidenceSeconds / L.bucketSeconds) + 1);
    let previous = -1, totalCare = 0, totalPredation = 0;
    for (const sample of r.samples) {
      shape(sample, ['at', 'care', 'predation']); time(sample.at); num(sample.care, L.evidenceSeconds + EPS); num(sample.predation);
      if (sample.at < raw.createdAt || sample.at > r.observedAt || sample.at <= previous || sample.care === 0 && sample.predation === 0) fail();
      if (previous >= 0 && Math.floor(sample.at / L.bucketSeconds) <= Math.floor(previous / L.bucketSeconds)) fail();
      previous = sample.at; totalCare += sample.care; totalPredation += sample.predation;
    }
    if (totalCare > r.observedAt - raw.createdAt + EPS || totalCare > r.observed.care + EPS || totalPredation > r.observed.harvest + r.observed.destruction + EPS) fail();
    list(r.formerForms, 128);
    const formerIds = new Set();
    for (const f of r.formerForms) {
      shape(f, ['id', 'jobId', 'removalId', 'at']); if (!formDef(f.id) || formerIds.has(f.jobId)) fail(); formerIds.add(f.jobId);
      time(f.at); const old = bodyRef(f.jobId, t.id, f.id, false), removal = bodyRef(f.removalId, t.id, f.id, true);
      if (old.status !== 'completed' || removal.status !== 'completed' || removal.replacedId !== old.id || removal.finishedAt > f.at || f.at < raw.createdAt) fail();
    }
    if (r.form !== null) {
      const f = r.form; shape(f, ['id', 'jobId', 'removalId', 'status']);
      if (!formDef(f.id) || !['building', 'installed', 'dismantling', 'dismantled', 'cancelled', 'lost'].includes(f.status)) fail();
      // The current dismantled trace is intentionally also in formerForms.
      if (formerIds.has(f.jobId)) { const old = r.formerForms.find(x => x.jobId === f.jobId); if (old.id !== f.id || old.removalId !== f.removalId || f.status !== 'dismantled') fail(); }
      else {
        bodyRef(f.jobId, t.id, f.id, false);
        if (f.removalId !== null) { const remove = bodyRef(f.removalId, t.id, f.id, true); if (remove.replacedId !== f.jobId) fail(); }
      }
      if (f.status === 'installed' && source(s, { family: 'body', id: f.jobId })?.status !== 'completed') fail();
      if (f.status === 'dismantled' && !formerIds.has(f.jobId)) fail();
    }
    if (r.restoration !== null) {
      const q = r.restoration; shape(q, ['id', 'refs', 'startedAt', 'status', 'serviceBaseline', 'observedCompleteAt']);
      if (!restorationDef(q.id) || !['building', 'establishing', 'completed', 'cancelled', 'interrupted'].includes(q.status)) fail();
      time(q.startedAt); if (q.startedAt < raw.createdAt) fail(); num(q.serviceBaseline);
      if (q.observedCompleteAt !== null) { time(q.observedCompleteAt); if (q.observedCompleteAt < q.startedAt) fail(); }
      if (['establishing', 'completed'].includes(q.status) && q.observedCompleteAt === null) fail();
      const families = q.id === 'alien-productive' ? ['swarm'] : q.id === 'climate-resilient' ? ['regional', 'service'] : ['regional'];
      list(q.refs, families.length); if (q.refs.length !== families.length) fail();
      for (let i = 0; i < q.refs.length; i++) {
        const ref = q.refs[i]; shape(ref, ['family', 'id']); text(ref.id, 100);
        if (ref.family !== families[i] || nativeIds.has(`${ref.family}:${ref.id}`)) fail(); nativeIds.add(`${ref.family}:${ref.id}`);
        const j = source(s, ref), kind = { regional: 'reconstruct', service: 'water', swarm: 'convert' }[ref.family];
        if (!j || j.siteId !== t.id || j.kind !== kind || j.startedAt !== q.startedAt) fail();
        if (q.observedCompleteAt !== null && j.progress < j.duration) fail();
      }
      if (q.status === 'completed' && (q.observedCompleteAt + L.restorationSeconds > now(s) + EPS || restorationService(s, t, r) - q.serviceBaseline + EPS < L.restorationSeconds)) fail();
    }
    if (r.coordination !== null) {
      const c = r.coordination; shape(c, ['mode', 'position', 'ownerId', 'since', 'progress']);
      if (!['autonomy', 'negotiate', 'force', 'accord'].includes(c.mode) || !['care', 'predation', 'mixed'].includes(c.position) || c.ownerId !== null && !Object.hasOwn(s.campaign?.factions || {}, c.ownerId)) fail();
      time(c.since); if (c.since < raw.createdAt) fail(); num(c.progress, Math.min(L.negotiationSeconds, now(s) - c.since));
      if (c.mode === 'accord' && c.progress !== L.negotiationSeconds || ['autonomy', 'force'].includes(c.mode) && c.progress !== 0) fail();
      if (['negotiate', 'accord'].includes(c.mode) && c.position === 'predation') fail();
      if (['care', 'mixed'].includes(c.position) && r.observed.care < L.careThreshold || ['predation', 'mixed'].includes(c.position) && r.observed.harvest + r.observed.destruction < L.predationThreshold) fail();
      if (raw.history.length && raw.history[0].at <= c.since && !raw.history.some(h => h.siteId === r.siteId && h.kind === 'coordination' && h.at === c.since && h.subjectId === (c.mode === 'accord' ? 'negotiate' : c.mode))) fail();
    }
  }
  const historyIds = new Set(), kinds = ['form-started', 'form-completed', 'form-lost', 'restoration-started', 'restoration-completed', 'restoration-interrupted', 'coordination', 'accord'];
  let previousTime = raw.createdAt;
  for (const h of raw.history) {
    shape(h, ['id', 'siteId', 'at', 'kind', 'subjectId', 'text']);
    const id = Number(h.id?.match(/^coexistence-body-([1-9]\d*)$/)?.[1]);
    if (!id || id > raw.serial || historyIds.has(id) || !siteIds.has(h.siteId) || !kinds.includes(h.kind)) fail();
    historyIds.add(id); time(h.at); if (h.at < previousTime) fail(); previousTime = h.at; text(h.subjectId, 100); text(h.text, 1500);
  }
  if (raw.serial < raw.history.length || raw.serial === 0 && (raw.history.length || raw.sites.some(r => r.form || r.formerForms.length || r.restoration || r.coordination))) fail();
  return structuredClone(raw);
}
