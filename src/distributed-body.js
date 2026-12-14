import { ORGANS as BASE_ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { EARTH_SITES } from './earth-setting.js';
import { daughterAt, territorialAccess, landUseReason } from './governance.js';
import { DISTRIBUTED_BODY_TERMS as T, DISTRIBUTED_BODY_ROLES as ROLES,
  DISTRIBUTED_BODY_APPETITES as APPETITES, DISTRIBUTED_BODY_INSTINCTS as INSTINCTS,
  DISTRIBUTED_BODY_RULES as RULES, DISTRIBUTED_BODY_ALLOWANCES as ALLOWANCES } from './distributed-body-content.js';

const ORGANS = [...BASE_ORGANS, ...LATE_ORGANS];
const EPS = 1e-8;
const at = (s, id) => s.sites?.find(t => t.id === (id?.id || id));
const organ = id => ORGANS.find(o => o.id === id);
const appetite = id => APPETITES.find(p => p.id === id);
const now = s => s.elapsed || 0;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
const live = j => j.status === 'building';
const state = s => s.distributedBody;
const sleepers = s => state(s)?.sleepers || [];
const preservedBody = (s, t) => !!t && (t.owned || (t.owner === 'sibling' && s.sibling?.holdings.includes(t.id))) && !t.ruined && t.health > 0;
const jobs = s => state(s)?.jobs || [];
const profile = (s, id) => state(s)?.profiles.find(p => p.siteId === id);
const instinct = (s, id) => state(s)?.instincts.find(p => p.siteId === id);
const installed = (t, id) => Math.max(0, t?.organs?.[id] || 0);
const sleeping = (s, t, id) => Math.min(installed(t, id), sleepers(s).find(r => r.siteId === t?.id && r.organId === id)?.amount || 0);
const no = reason => ({ ok: false, reason, message: reason });
const yes = (message = '') => ({ ok: true, message });
const plain = v => v && typeof v === 'object' && !Array.isArray(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v));

export const createDistributedBody = () => ({ version: 2, serial: 0, clock: 0, profiles: [], sleepers: [], jobs: [], instincts: [], history: [] });
/** Operating queries must never replace physical inventory or capital queries. */
export function distributedBodyOperatingCount(s, site, id) { const t = at(s, site); return Math.max(0, installed(t, id) - sleeping(s, t, id) - (s.livingBodyNetwork?.jobs || []).filter(j => j.status === 'building' && j.siteId === t?.id && j.fromOrganId === id).length); }
export function distributedBodyMaintenanceCount(s, site, id) { const t = at(s, site); return installed(t, id) - sleeping(s, t, id) * (1 - T.preservation); }
export function distributedBodyOperationalSite(s, site) {
  const t = at(s, site); if (!t) return null;
  return { ...t, organs: Object.fromEntries(Object.entries(t.organs).map(([id]) => [id, distributedBodyOperatingCount(s, t, id)])) };
}
const active = (s, t, ids) => ids.reduce((n, id) => n + distributedBodyOperatingCount(s, t, id), 0);
function bodyControl(s, t, api = {}) {
  if (!t?.owned || !t.discovered || t.ruined || t.health <= 0) return 'Choose a surviving, discovered body under your command.';
  if (t.owner === 'sibling' || daughterAt(s, t)) return 'Another mind owns this anatomy and its reserve. Standing instincts cannot commandeer it.';
  return api.authorityReason?.(s, t) || '';
}
function authority(s, t, api = {}) {
  return bodyControl(s, t, api) || (t.owner && !territorialAccess(s, t) && t.administration !== 'rule' ? 'Restore the local institution’s actual access before changing this body.' : '');
}
function permission(s, t) {
  return (s.governance?.agreements || []).find(a => a.kind === 'land-permission' && a.status === 'active' && a.participants.includes(t.owner) && a.siteIds.includes(t.id) && a.rights.purpose === 'infrastructure')?.id || null;
}
function retainedAuthority(s, t, r, api = {}) {
  const why = authority(s, t, api); if (why) return why;
  if ((t.owner || null) !== r.ownerId) return 'The named local authority changed. Review this body’s arrangement or instinct again.';
  if (!r.ownerId) return '';
  const a = (s.governance?.agreements || []).find(a => a.id === r.permissionId);
  return a && ['active', 'completed'].includes(a.status) && a.kind === 'land-permission' && a.participants.includes(r.ownerId) && a.siteIds.includes(t.id) && a.rights.purpose === 'infrastructure' ? '' : 'The exact infrastructure permission was withdrawn. Renew local permission and review this arrangement.';
}
function bodyBusy(s, t, api = {}) {
  if (distributedBodyWork(s).some(j => j.siteId === t.id)) return 'Finish or cancel this body’s paid waking or processing work first.';
  if ((s.projects || []).some(j => j.siteId === t.id && ['delegate', 'reabsorb', 'molt'].includes(j.kind)) ||
      ['lifeBody', 'evolutionBody', 'descendants'].some(key => (s[key]?.jobs || []).some(j => j.siteId === t.id && (!j.status || live(j)))) ||
      (s.strategicOperations?.jobs || []).some(j => [j.sourceId, j.targetId].includes(t.id)) ||
      (s.regionalMobility?.jobs || []).some(j => [j.siteId, j.sourceId, j.targetId].includes(t.id)) ||
      (s.mobility?.jobs || []).some(j => j.siteId === t.id)) return 'Finish the existing anatomical change, movement or transfer of command first.';
  return api.distributedBodyBusy?.(s, t) || '';
}
export function distributedBodyOrganBusy(s, siteId, organId) {
  return sleepers(s).some(r => r.siteId === siteId && r.organId === organId && r.amount > 0) || distributedBodyWork(s).some(j => j.siteId === siteId && (j.organId === organId || j.kind === 'tune'));
}

/** A coarse texture of the original source, never another harvestable stock.
 * Atmospheric/stellar locations use their existing material geography. */
export function distributedBodySource(s, site) {
  const t = at(s, site), g = EARTH_SITES[t?.id], p = s.livingPlanet?.regions?.[t?.id]?.pools;
  if (p && p.detritus > p.producers * 1.2 + .1) return { id: 'aftermath', name: 'Dead organic matter (aftermath)', reason: 'The existing regional record holds more ecological remains than living production.' };
  if (/industrial|desert|arid|rock|volcan|mineral/.test(`${g?.biome || ''} ${t?.trait || ''}`.toLowerCase()) || ['quarry', 'foundry', 'caldera', 'interior'].includes(t?.id)) return { id: 'stonegrain', name: 'Mineral-rich ground (stonegrain)', reason: 'This source is represented as dense mineral or industrial ground.' };
  return { id: 'softfall', name: 'Living organic matter (softfall)', reason: 'This source is represented as loose ecological matter.' };
}

/** Physical roles derive from anatomy. Arrangement capital remains lifeBody's. */
export function distributedBodyRoles(s, site) {
  const t = at(s, site); if (!t) return [];
  return ROLES.map(r => ({ id: r.id, name: r.name,
    installed: r.organs.reduce((n, id) => n + installed(t, id), 0),
    active: active(s, t, r.organs), sleeping: r.organs.reduce((n, id) => n + sleeping(s, t, id), 0),
    arrangements: (s.lifeBody?.layouts || []).filter(p => p.siteId === t.id && r.layouts.includes(p.specializationId)).map(p => ({ id: p.id, name: p.specializationId.replaceAll('-', ' '), paid: p.cost })),
  })).filter(r => r.installed || r.arrangements.length);
}
function instinctReason(s, t, r, api = {}) {
  if (!r?.enabled) return 'Standing instinct is disabled.';
  return retainedAuthority(s, t, r, api) || (!active(s, t, ['cortex', 'deepcortex', 'relay']) ? 'An operating local nerve chamber or relay must hold this standing instinct.' : '');
}
/** Apply once in the native forecast. No mutation, forecast call or resource debit. */
export function distributedBodyEffects(s, site) {
  const t = at(s, site), result = { gatherMultiplier: 1, maintenance: 0 };
  if (!t || authority(s, t)) return result;
  const r = profile(s, t.id), d = appetite(r?.profileId), i = instinct(s, t.id);
  if (d && !retainedAuthority(s, t, r) && !distributedBodyWork(s).some(j => j.siteId === t.id && j.kind === 'tune')) {
    const total = ORGANS.reduce((n, o) => n + (o.rate || 0) * distributedBodyOperatingCount(s, t, o.id), 0);
    const matched = d.organs.reduce((n, id) => n + (organ(id)?.rate || 0) * distributedBodyOperatingCount(s, t, id), 0);
    if (total && matched && d.id !== 'generalist') {
      result.gatherMultiplier = 1 + (d.affinities[distributedBodySource(s, t).id] - 1) * matched / total;
      result.maintenance += .25 + matched * .12;
    }
  }
  if (i && !instinctReason(s, t, i)) result.maintenance += T.instinctEnergy;
  return result;
}
export function distributedBodyWorkOrder(s, site, defaultOrder) {
  const t = at(s, site), r = instinct(s, t?.id);
  if (!t || !r || r.kind !== 'care' || instinctReason(s, t, r)) return [...defaultOrder];
  return ['agreements', 'gathering', ...defaultOrder.filter(x => !['agreements', 'gathering'].includes(x))].filter(x => defaultOrder.includes(x));
}

function residentsAndPromises(s, t) {
  const resident = (s.hungerUnification?.tissues || []).some(b => b.siteId === t.id && b.status !== 'lost') ||
    (t.population > 0 && (s.lifeBody?.layouts || []).some(p => p.siteId === t.id && p.specializationId === 'living-sanctuary')) ||
    (s.hungerIncorporation?.batches || []).some(b => b.siteId === t.id && ['supported', 'suspended'].includes(b.status)) ||
    (s.hungerMinds?.people || []).some(r => r.siteId === t.id && ['active', 'suspended'].includes(r.status)) ||
    (s.settlements?.programs || []).some(p => p.siteId === t.id && ['building', 'active', 'breached'].includes(p.status)) ||
    (s.settlements?.cohorts || []).some(c => c.location === 'site' && c.siteId === t.id && c.count > 0);
  const promises = (s.governance?.agreements || []).some(a => ['active', 'breached'].includes(a.status) && a.siteIds?.includes(t.id) && ['water-service', 'joint-grid', 'watershed'].includes(a.kind)) ||
    (s.regionalDevelopment?.projects || []).some(p => ['active', 'building', 'suspended'].includes(p.status) && (p.siteId === t.id || p.path?.includes(t.id))) ||
    (s.hungerServices?.jobs || []).some(p => p.siteId === t.id && ['active', 'building', 'suspended'].includes(p.status));
  return { resident, promises };
}
export function distributedBodySleepCandidate(s, { siteId, organId, amount = 1 }) {
  const original = state(s) || createDistributedBody(), rows = original.sleepers.map(r => ({ ...r }));
  const r = rows.find(r => r.siteId === siteId && r.organId === organId);
  if (r) r.amount += amount; else rows.push({ siteId, organId, amount, since: now(s) });
  return { ...s, distributedBody: { ...original, sleepers: rows } };
}
/** Independent minds may preserve surplus cognition, never resident or promised support. */
export function distributedBodySiblingPreserve(s, t, quote, api = {}) {
  if (!state(s) || t?.owner !== 'sibling' || t.owned || !preservedBody(s,t)) return false;
  const id = 'deepcortex', d = organ(id), before = quote(s,t), duties = residentsAndPromises(s,t);
  if (before.maintenanceDeficit <= EPS || duties.resident || duties.promises || t.population > 0 || bodyBusy(s,t,api)) return false;
  if ((s.hungerMarine?.structures||[]).some(j=>j.siteId===t.id&&['building','active','suspended'].includes(j.status)) || s.sibling.project || s.sibling.rivalry?.plan || (s.sibling.diplomacy?.agreements || []).some(a => a.status !== 'ended') ||
      (s.fleet?.jobs || []).some(j => j.actorId === 'sibling' && j.status === 'building')) return false;
  if (distributedBodyOperatingCount(s,t,id) <= 1 || sleeping(s,t,id) >= 12 || api.fleetConstructionWork?.(s).some(j => j.actorId === 'sibling')) return false;
  const cost = Math.max(1,Math.ceil(d.cost*T.sleepCost)); if (t.biomass < cost) return false;
  const candidate = distributedBodySleepCandidate(s,{siteId:t.id,organId:id,amount:1}), after = quote(candidate,t);
  if (after.maintenanceDeficit >= before.maintenanceDeficit || after.supply < before.supply) return false;
  t.biomass -= cost; s.sibling.spent += cost;
  state(s).sleepers = candidate.distributedBody.sleepers;
  api.note?.(s, `${s.sibling.name} spends ${cost} local biomass to preserve one surplus ${d.name} at ${t.name}. Its work stops; its tissue and preservation upkeep remain.`, 'warning');
  return true;
}

function sleepProtection(s, t, id, amount, api) {
  if (!api.distributedBodySleepReason) return 'Native operational-owner coverage must be verified before this organ can sleep.';
  const coverage = api.distributedBodySleepReason?.(s, t, id, amount); if (coverage) return coverage;
  const after = distributedBodyOperatingCount(s, t, id) - amount, duties = residentsAndPromises(s, t);
  const cognitionResident = (s.hungerUnification?.tissues || []).some(b => b.siteId === t.id && b.status !== 'lost') ||
    (s.hungerUnification?.jobs || []).some(j => j.siteId === t.id && j.status === 'building' && j.kind === 'unify') ||
    (s.hungerIncorporation?.batches || []).some(b => b.siteId === t.id && ['supported', 'suspended'].includes(b.status)) ||
    (s.hungerMinds?.people || []).some(r => r.siteId === t.id && ['building', 'active', 'suspended'].includes(r.status)) ||
    ['hungerIncorporation', 'hungerMinds'].some(key => (s[key]?.jobs || []).some(j => live(j) && (j.siteId === t.id || j.targetId === t.id) && ['incorporate', 'preserve', 'transfer', 'evacuate'].includes(j.kind)));
  if (['cortex', 'deepcortex'].includes(id) && cognitionResident && active(s, t, ['cortex', 'deepcortex']) - amount < 1) return 'Living or incoming residents rely on this last cognition chamber. Physically transfer or evacuate them, or cancel their pending arrival, before sleeping it.';
  const supportKinds = ['canopy_organ', 'nursery', 'mobile_nursery', 'void_nursery'];
  const inhabitedLayout = t.population > 0 && (s.lifeBody?.layouts || []).some(p => p.siteId === t.id && p.specializationId === 'living-sanctuary');
  const inhabitedKinds = ['canopy_organ', 'nursery', 'mobile_nursery'];
  const lastSupport = active(s, t, supportKinds) - amount < 1 || inhabitedLayout && inhabitedKinds.includes(id) && active(s, t, inhabitedKinds) - amount < 1;
  if (duties.resident && supportKinds.includes(id) && lastSupport) return 'Actual residents still depend on these chambers. Physically evacuate or resettle them through their existing system before sleeping the last support organ.';
  if (!after && duties.promises && ['conduit', 'relay', 'worldroot', 'carrier_gate'].includes(id)) return 'A continuing service promise uses this connection. Provide another working connection, complete the service, or explicitly withdraw that promise with its real consequences first.';
  if (!api.distributedBodyImpact) return 'A native before-and-after maintenance and service forecast is required before sleeping tissue.';
  const impact = api.distributedBodyImpact(s, { siteId: t.id, organId: id, amount });
  if (impact?.reason) return impact.reason;
  if (!impact?.before || !impact?.after) return 'The native sleep forecast is unavailable; no organ was changed.';
  const before = impact.before, next = impact.after;
  if (![before.maintenanceFactor, next.maintenanceFactor, before.service, next.service].every(Number.isFinite)) return 'The native sleep forecast lacks maintenance or service coverage.';
  if (next.residentSupportFraction + EPS < before.residentSupportFraction) return 'Sleeping this organ would remove occupied habitat or reduce resident life support. Provide another awake Civic canopy or move willing residents first.';
  if (next.maintenanceFactor + EPS < before.maintenanceFactor) return 'Sleeping this organ would reduce continuing body maintenance. Supply replacement power or contract another unneeded organ first.';
  if (impact.serviceRequired !== false && next.service + EPS < before.service) return 'Sleeping this organ would reduce promised service. Preserve support, physically resettle residents, or explicitly withdraw the applicable promise first.';
  return api.distributedBodySupportReason?.(s, t, { organId: id, amount }, impact) || '';
}
function workTerms(kind, id, amount = 1) {
  const d = kind === 'tune' ? appetite(id) : organ(id);
  if (!d) return null;
  return kind === 'tune' ? { cost: d.cost, duration: d.duration, energy: d.energy, attention: 1 } :
    { cost: Math.max(2, Math.ceil(d.cost * T.wakeCost)) * amount, duration: Math.ceil(d.duration * T.wakeDuration) + amount * 3, energy: Math.max(.5, d.energy * .5), attention: 1 };
}
const legacyConfigKeys = ['siteId', 'kind', 'organId', 'enabled', 'reserve', 'sleepBelow', 'wakeAbove', 'budget', 'maxRuns'];
const configKeys = [...legacyConfigKeys, 'allowanceMode', 'windowSeconds'];
const windowKeys = ['windowStartedAt', 'windowRuns', 'windowSpent', 'renewals'];
function configReason(c) {
  if (!plain(c) || Object.keys(c).some(k => !configKeys.includes(k))) return 'Choose only the listed standing-instinct settings.';
  if (!INSTINCTS.some(i => i.id === c.kind) || typeof c.enabled !== 'boolean') return 'Choose a known instinct and explicit enabled state.';
  if (!ALLOWANCES.some(a => a.id === c.allowanceMode)) return 'Choose a one-off allowance or explicitly authorize recurring windows.';
  if (c.allowanceMode === 'once' ? c.windowSeconds !== 0 : !Number.isSafeInteger(c.windowSeconds) || c.windowSeconds < T.minimumWindow || c.windowSeconds > T.maximumWindow) return `A recurring allowance needs ${T.minimumWindow}–${T.maximumWindow} simulated seconds per window; one-off allowances have no renewal period.`;
  if (!Number.isFinite(c.reserve) || c.reserve < 0 || c.reserve > 6000 || !Number.isFinite(c.budget) || c.budget < 0 || c.budget > 100000 || !Number.isSafeInteger(c.maxRuns) || c.maxRuns < 1 || c.maxRuns > 100) return 'Keep reserve, spending allowance and run count within the displayed bounds.';
  if (!Number.isFinite(c.sleepBelow) || !Number.isFinite(c.wakeAbove) || c.sleepBelow < 0 || c.wakeAbove <= c.sleepBelow || c.wakeAbove > 1e9) return 'The waking feedstock threshold must be higher than the sleeping threshold.';
  const ids = c.kind === 'seasonal' ? ['feeder', 'reef', 'extractor', 'refinery'] : c.kind === 'vigilance' ? ['shell', 'bulwark'] : [];
  if (ids.length ? !ids.includes(c.organId) : c.organId !== null) return 'Choose the exact eligible organ for this instinct; care has no organ target.';
  return '';
}

export function distributedBodyPreflight(s, action, p = {}, api = {}) {
  if (!['body-sleep', 'body-wake', 'body-appetite', 'body-instinct', 'body-instinct-disable', 'body-work-cancel', 'body-appetite-renew'].includes(action)) return null;
  const coexistence=api.coexistenceGuard?.(s,action,p);if(coexistence)return no(coexistence);
  const j = action === 'body-work-cancel' ? jobs(s).find(j => j.id === p.id && live(j)) : null;
  const t = at(s, j?.siteId || p.siteId || s.selectedSite);
  if (s.ending || s.event || s.lifeStory?.pending) return no('Resolve the current moment before changing this body.');
  // Quieting existing tissue does not expand its footprint or renew a civic
  // grant. Actual command, current routes and all native support duties remain
  // mandatory; waking and processing still require local land-use permission.
  const why = action === 'body-sleep' ? bodyControl(s, t, api) : authority(s, t, api); if (why) return no(why);
  const base = { ok: true, action, siteId: t.id, cost: 0, ownerId: t.owner || null, permissionId: permission(s, t) };
  if (action === 'body-instinct-disable') return instinct(s, t.id)?.enabled ? { ...base } : no('This body has no enabled standing instinct.');
  if (action === 'body-work-cancel') return j ? { ...base, id: j.id, refund: j.cost * (1 - j.progress / j.duration) } : no('Choose an unfinished paid body task.');
  if (action === 'body-instinct') {
    const config = { ...p, siteId: t.id, allowanceMode: p.allowanceMode ?? 'once', windowSeconds: p.windowSeconds ?? 0 };
    const reason = configReason(config) || (p.enabled && !active(s, t, ['cortex', 'deepcortex', 'relay']) ? 'Install and wake a local nerve chamber or relay before delegating an instinct.' : '') || landUseReason(s, t, 'infrastructure');
    return reason ? no(reason) : { ...base, config };
  }
  if (action === 'body-appetite-renew') {
    if (!profile(s, t.id)) return no('This body has no paid processing arrangement to review.');
    const reason = landUseReason(s, t, 'infrastructure'); return reason ? no(reason) : base;
  }
  const busy = bodyBusy(s, t, api) || (action === 'body-sleep' ? '' : landUseReason(s, t, 'infrastructure')); if (busy) return no(busy);
  if (jobs(s).filter(live).length >= T.maxJobs || (state(s)?.serial || 0) >= 1e9) return no('Finish existing body work before adding another bounded task.');
  let q;
  if (action === 'body-appetite') {
    const d = appetite(p.profileId); if (!d) return no('Choose a known fictional processing arrangement.');
    if (!active(s, t, d.organs)) return no('This processing arrangement needs its actual installed, awake feeding organs.');
    if ((profile(s, t.id)?.profileId || 'generalist') === d.id) return no('This is already the body’s installed processing arrangement.');
    q = { ...base, kind: 'tune', profileId: d.id, organId: null, amount: 0, ...workTerms('tune', d.id) };
  } else {
    const d = organ(p.organId), amount = p.amount ?? 1;
    if (!d || ['heart', 'stellar_heart', 'ark'].includes(d.id)) return no('Living hearts and vessel anatomy remain under their existing continuity and fleet systems. Choose another installed organ.');
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > 12) return no('Choose between one and twelve actual organs.');
    if (action === 'body-sleep') {
      if (distributedBodyOperatingCount(s, t, d.id) < amount) return no('That many awake organs are not installed here. Pending construction and packed cargo do not count.');
      const reason = sleepProtection(s, t, d.id, amount, api); if (reason) return no(reason);
      q = { ...base, organId: d.id, amount, cost: Math.max(1, Math.ceil(d.cost * T.sleepCost)) * amount };
    } else {
      if (sleeping(s, t, d.id) < amount) return no('That many sleeping organs do not remain here.');
      q = { ...base, kind: 'wake', organId: d.id, profileId: null, amount, ...workTerms('wake', d.id, amount) };
    }
  }
  if (t.biomass + EPS < q.cost) return no(`Keep ${q.cost} biomass in this body’s own reserve for this change.`);
  if (q.kind) {
    const reason = api.projectReason?.(s, q.cost, t, q.attention) || (!api.allowAttentionOverextension?.(s) && api.attention && api.usedAttention && api.usedAttention(s) + q.attention > api.attention(s) ? 'Free one attention for this paid work.' : '');
    if (reason) return no(reason);
  }
  return q;
}

function remember(s, kind, siteId, detail, api = {}) {
  const r = state(s); r.history.push({ time: now(s), kind, siteId, detail });
  if (r.history.length > T.maxHistory) r.history.splice(0, r.history.length - T.maxHistory);
  api.note?.(s, detail, 'story');
}
function debit(s, t, amount) { t.biomass -= amount; s.stats.spent += amount; }
export function distributedBodyAction(s, action, p = {}, api = {}) {
  const q = distributedBodyPreflight(s, action, p, api); if (!q || !q.ok) return q;
  s.distributedBody ||= createDistributedBody(); const r = state(s), t = at(s, q.siteId);
  if (action === 'body-instinct-disable') { instinct(s, t.id).enabled = false; return yes('The standing instinct is disabled. Already paid work keeps its existing cancellation control.'); }
  if (action === 'body-instinct') {
    const old = instinct(s, t.id); if (old) r.instincts.splice(r.instincts.indexOf(old), 1);
    r.instincts.push({ ...q.config, ownerId: q.ownerId, permissionId: q.permissionId, runs: old?.runs || 0, spent: old?.spent || 0,
      windowStartedAt: now(s), windowRuns: 0, windowSpent: 0, renewals: old?.renewals || 0,
      status: q.config.enabled ? 'ready' : 'disabled', reason: '', lastAt: null });
    remember(s, 'instinct-config', t.id, `${INSTINCTS.find(i => i.id === q.config.kind).name}: ${q.config.budget} local biomass and ${q.config.maxRuns} actions ${q.config.allowanceMode === 'recurring' ? `per ${q.config.windowSeconds} simulated seconds` : 'in one reviewed allowance'}. Lifetime spending and actions remain recorded; no material was added.`, api);
    return yes('The reviewed allowance is saved. Renewing permission never adds material; cumulative actions and spending remain recorded.');
  }
  if (action === 'body-appetite-renew') { Object.assign(profile(s, t.id), { ownerId: q.ownerId, permissionId: q.permissionId }); return yes('The existing paid arrangement now uses the reviewed local permission.'); }
  if (action === 'body-work-cancel') {
    const j = jobs(s).find(j => j.id === q.id); t.biomass += q.refund; s.stats.recovered += q.refund; s.stats.lost += j.cost - q.refund;
    Object.assign(j, { status: 'cancelled', finishedAt: now(s), reason: 'Cancelled; unspent material returned to its original local reserve.' });
    return yes('Unspent work returned locally. Sleeping organs remain asleep; unfinished arrangements confer no benefit.');
  }
  debit(s, t, q.cost);
  if (action === 'body-sleep') {
    const row = sleepers(s).find(x => x.siteId === t.id && x.organId === q.organId);
    if (row) row.amount += q.amount; else r.sleepers.push({ siteId: t.id, organId: q.organId, amount: q.amount, since: now(s) });
    // Shutdown work is consumed immediately, not another persistent capital pool.
    s.stats.lost += q.cost;
    remember(s, 'sleep', t.id, `${q.amount} ${organ(q.organId).name} at ${t.name} fall silent. Their tissue remains, needing preservation; waking will cost material and time.`, api);
    return yes('The named organs now sleep. Their output, coordination and active defense stop.');
  }
  const j = { id: `distributed-${++r.serial}`, kind: q.kind, siteId: t.id, organId: q.organId, profileId: q.profileId, amount: q.amount,
    cost: q.cost, duration: q.duration, energy: q.energy, attention: q.attention, progress: 0, status: 'building',
    startedAt: now(s), finishedAt: null, ownerId: q.ownerId, permissionId: q.permissionId, reason: '' };
  r.jobs.push(j);
  while (r.jobs.length > T.maxJobs + T.maxHistory) { const index = r.jobs.findIndex(j => !live(j)); if (index < 0) break; r.jobs.splice(index, 1); }
  return yes(q.kind === 'wake' ? 'Local material is reserved. These organs remain asleep until their allocated waking work finishes.' : 'Local material is reserved for the new processing arrangement. Existing sources and reserves remain authoritative.');
}

export const distributedBodyWork = s => jobs(s).filter(live);
export function distributedBodyWorkReason(s, j, api = {}) {
  const t = at(s, j.siteId), why = retainedAuthority(s, t, j, api); if (why) return why;
  if (j.kind === 'wake') return sleeping(s, t, j.organId) < j.amount ? 'The original sleeping tissue no longer remains here.' : '';
  return !active(s, t, appetite(j.profileId)?.organs || []) ? 'The actual feeding organs for this paid arrangement must remain awake and installed.' : '';
}

/** Pure view of the current permission window. Expired allowance never banks,
 * and merely opening a preview cannot renew durable state or grant material. */
export function distributedBodyAllowance(s, siteOrInstinct) {
  const r = siteOrInstinct?.kind ? siteOrInstinct : instinct(s, at(s, siteOrInstinct)?.id);
  if (!r) return null;
  const recurring = r.allowanceMode === 'recurring';
  const passed = recurring ? Math.max(0, Math.floor((now(s) - r.windowStartedAt) / r.windowSeconds)) : 0;
  const windowStartedAt = r.windowStartedAt + passed * r.windowSeconds;
  const windowRuns = passed ? 0 : r.windowRuns, windowSpent = passed ? 0 : r.windowSpent;
  return { mode: r.allowanceMode, windowSeconds: r.windowSeconds, windowStartedAt, windowRuns, windowSpent,
    renewals: r.renewals + passed, nextRenewalAt: recurring ? windowStartedAt + r.windowSeconds : null,
    remainingRuns: Math.max(0, r.maxRuns - windowRuns), remainingBudget: Math.max(0, r.budget - windowSpent),
    cumulativeRuns: r.runs, cumulativeSpent: r.spent };
}
function renewAllowance(s, i, api) {
  const a = distributedBodyAllowance(s, i); if (a.renewals === i.renewals) return;
  const elapsed = a.renewals - i.renewals;
  for (const key of windowKeys) i[key] = a[key];
  remember(s, 'allowance', i.siteId, `The ${i.windowSeconds}-second local allowance window renewed${elapsed > 1 ? ` after ${elapsed} elapsed windows` : ''}. Up to ${i.budget} existing biomass and ${i.maxRuns} actions may be used in this window, subject to current authority and reserves. Unused permission did not accumulate; no material was added.`, api);
}

export function distributedBodyInstinctPlan(s, site, api = {}, f = {}) {
  const t = at(s, site), r = instinct(s, t?.id), why = instinctReason(s, t, r, api);
  if (why) return { status: r?.enabled ? 'blocked' : 'disabled', reason: why };
  if (s.ending || s.event || s.lifeStory?.pending) return { status: 'waiting', reason: 'Direct decisions pause standing instincts.' };
  if (r.kind === 'care') return { status: 'ready', reason: 'Existing agreements and local gathering are allocated before new growth. No automatic purchase is authorized.', workOrder: ['agreements', 'gathering'] };
  if (distributedBodyWork(s).some(j => j.siteId === t.id)) return { status: 'working', reason: 'This body’s existing paid work must finish or be cancelled first.' };
  const allowance = distributedBodyAllowance(s, r), retry = allowance.nextRenewalAt === null ? ' Review a new allowance to authorize more.' : ` The next window starts at ${allowance.nextRenewalAt} simulated seconds.`;
  if (!allowance.remainingRuns) return { status: 'limited', reason: `The authorized automatic-action count for this allowance is exhausted.${retry}`, allowance };
  let action = null;
  if (r.kind === 'seasonal') {
    if (t.feedstock <= r.sleepBelow && distributedBodyOperatingCount(s, t, r.organId) > 0) action = 'body-sleep';
    else if (t.feedstock >= r.wakeAbove && sleeping(s, t, r.organId) > 0) action = 'body-wake';
  } else if (sleeping(s, t, r.organId) > 0 && api.distributedBodyThreat?.(s, t, f) === true) action = 'body-wake';
  if (!action) return { status: 'waiting', reason: r.kind === 'vigilance' ? 'No locally observed threat requires waking the named guard.' : 'The source has not crossed the next authorized sleep or wake threshold.' };
  const payload = { siteId: t.id, organId: r.organId, amount: 1 }, q = distributedBodyPreflight(s, action, payload, api);
  if (!q?.ok) return { status: 'blocked', reason: q?.reason || 'The native action is unavailable.' };
  if (q.cost > allowance.remainingBudget + EPS) return { status: 'limited', reason: `The remaining automatic spending allowance cannot cover this action.${retry}`, allowance };
  if (r.runs >= Number.MAX_SAFE_INTEGER || r.spent + q.cost > Number.MAX_SAFE_INTEGER) return { status: 'limited', reason: 'The lifetime accounting record reached its exact numeric limit.' };
  if (t.biomass - q.cost < Math.max(r.reserve, t.reserve || 0) - EPS) return { status: 'blocked', reason: 'The action would cross the higher of the standing-instinct floor and the body’s current reserve.' };
  return { status: 'ready', reason: `${action === 'body-sleep' ? 'Sleep' : 'Begin waking'} one ${organ(r.organId).name}; ${q.cost} local biomass, ${q.duration || 0}s of allocated work.`, action, payload, cost: q.cost, allowance };
}

export function distributedBodyTick(s, f = {}, dt, api = {}) {
  if (!state(s) || !Number.isFinite(dt) || dt <= 0 || s.ending) return;
  const r = state(s);
  for (const siteId of new Set([...r.sleepers, ...r.profiles, ...distributedBodyWork(s)].map(x => x.siteId))) {
    const t = at(s, siteId); if (!preservedBody(s,t)) distributedBodyLoseSite(s, siteId);
  }
  for (const j of distributedBodyWork(s)) {
    const run = (localApi = api) => {
    const t = at(s, j.siteId);
    if (!t?.owned || t.ruined || t.health <= 0 || j.kind === 'wake' && sleeping(s, t, j.organId) < j.amount) {
      Object.assign(j, { status: 'lost', finishedAt: now(s), reason: 'The original supporting anatomy was lost; no organ or material was recreated.' }); s.stats.lost += j.cost; return;
    }
    const blocker = distributedBodyWorkReason(s, j, localApi);
    j.reason = blocker || f.distributedBodyRates?.[j.id]?.reason || '';
    const rate = clamp(f.distributedBodyRates?.[j.id]?.rate || 0);
    if (blocker || !rate) return;
    j.progress = Math.min(j.duration, j.progress + rate * dt);
    if (j.progress + EPS < j.duration) return;
    j.progress = j.duration; j.status = 'completed'; j.finishedAt = now(s); j.reason = '';
    if (j.kind === 'wake') {
      const row = sleepers(s).find(x => x.siteId === t.id && x.organId === j.organId); row.amount -= j.amount;
      r.sleepers = sleepers(s).filter(x => x.amount > 0); s.stats.lost += j.cost;
      remember(s, 'wake', t.id, `${j.amount} ${organ(j.organId).name} at ${t.name} finish their paid waking. The original organs can work again.`, localApi);
    } else {
      const old = profile(s, t.id); if (old) { s.stats.lost += old.cost; r.profiles.splice(r.profiles.indexOf(old), 1); }
      r.profiles.push({ id: j.id, siteId: t.id, profileId: j.profileId, cost: j.cost, installedAt: now(s), ownerId: j.ownerId, permissionId: j.permissionId });
      remember(s, 'tune', t.id, `${appetite(j.profileId).name} is now the paid processing arrangement at ${t.name}. The appetite changes; the finite ground does not.`, localApi);
    }
    };
    if (api.distributedBodyRunWork) api.distributedBodyRunWork(s, j, run);
    else run(api);
  }
  // Destruction is owned by the engine. Never retain sleep against replacement
  // anatomy; native removal guards must prevent ambiguous partial removals.
  r.sleepers = sleepers(s).filter(x => { const t = at(s, x.siteId); return preservedBody(s,t) && installed(t, x.organId) >= x.amount; });
  r.profiles = r.profiles.filter(p => { const t = at(s, p.siteId); if (t?.owned && !t.ruined && t.health > 0) return true; s.stats.lost += p.cost; return false; });
  r.clock += dt;
  if (r.clock + EPS < T.interval) return;
  r.clock %= T.interval; // One bounded decision per body, never a catch-up burst.
  for (const i of r.instincts) {
    const run = (localApi = api) => {
    if (!s.event && !s.lifeStory?.pending && !instinctReason(s, at(s, i.siteId), i, localApi)) renewAllowance(s, i, localApi);
    const plan = distributedBodyInstinctPlan(s, i.siteId, localApi, f);
    i.status = plan.status; i.reason = plan.reason; i.lastAt = now(s);
    if (!plan.action) return;
    const result = distributedBodyAction(s, plan.action, plan.payload, localApi);
    if (!result?.ok) { i.status = 'blocked'; i.reason = result?.message || 'The revalidated action was refused.'; return; }
    i.runs++; i.spent += plan.cost; i.windowRuns++; i.windowSpent += plan.cost;
    remember(s, 'instinct', i.siteId, `${INSTINCTS.find(d => d.id === i.kind).name}: ${plan.reason}`, localApi);
    };
    if (api.distributedBodyRunInstinct) api.distributedBodyRunInstinct(s, i, run);
    else run(api);
  }
}

export function distributedBodyHeldMaterial(s) {
  const held = distributedBodyMaterial(s); return held.capital + held.work;
}
/** Paid arrangement capital and committed work escrow are different physical
 * categories. Work remains reserved in full until completion/cancellation. */
export function distributedBodyMaterial(s) {
  return { capital: (state(s)?.profiles || []).reduce((n, p) => n + p.cost, 0),
    work: distributedBodyWork(s).reduce((n, j) => n + j.cost, 0) };
}
/** Native destruction must call this even when an ending stops future ticks.
 * It settles only this module's holdings, never original organ capital. */
export function distributedBodyLoseSite(s, siteId) {
  const r = state(s); if (!r) return 0;
  let lost = 0;
  for (const j of distributedBodyWork(s).filter(j => j.siteId === siteId)) {
    lost += j.cost; Object.assign(j, { status: 'lost', finishedAt: now(s), reason: 'The original supporting body was lost. No tissue, resident or material was recreated elsewhere.' });
  }
  for (const p of r.profiles.filter(p => p.siteId === siteId)) lost += p.cost;
  r.profiles = r.profiles.filter(p => p.siteId !== siteId);
  r.sleepers = r.sleepers.filter(p => p.siteId !== siteId);
  const i = instinct(s, siteId); if (i) Object.assign(i, { enabled: false, status: 'disabled', reason: 'The original body was lost. Review and enable a fresh local instruction if it is rebuilt.' });
  s.stats.lost += lost;
  return lost;
}
export function distributedBodyView(s, api = {}, f = {}) {
  const t = at(s, s.selectedSite); if (!t?.discovered) return null;
  const rows = ORGANS.filter(o => installed(t, o.id) > 0 && !['heart', 'stellar_heart', 'ark'].includes(o.id));
  return { siteId: t.id, siteName: t.name, rules: RULES, controlled: !bodyControl(s, t, api), roles: distributedBodyRoles(s, t),
    source: distributedBodySource(s, t), effects: distributedBodyEffects(s, t), profileId: profile(s, t.id)?.profileId || 'generalist',
    appetites: APPETITES.map(d => ({ ...d, installed: profile(s, t.id)?.profileId === d.id || !profile(s, t.id) && d.id === 'generalist',
      reason: distributedBodyPreflight(s, 'body-appetite', { siteId: t.id, profileId: d.id }, api)?.reason || '' })),
    organs: rows.map(o => ({ id: o.id, name: o.name, installed: installed(t, o.id), active: distributedBodyOperatingCount(s, t, o.id),
      sleeping: sleeping(s, t, o.id), preservationEnergy: o.energy * sleeping(s, t, o.id) * T.preservation,
      sleepCost: Math.max(1, Math.ceil(o.cost * T.sleepCost)), wake: workTerms('wake', o.id),
      // Expensive native sleep forecast is intentionally an explicit preview.
      previewRequired: true, busy: distributedBodyWork(s).some(j => j.siteId === t.id) })),
    instinct: instinct(s, t.id) ? { ...instinct(s, t.id), allowance: distributedBodyAllowance(s, t) } : null, instincts: INSTINCTS,
    allowanceModes: ALLOWANCES, windowLimits: { minimum: T.minimumWindow, maximum: T.maximumWindow, default: T.defaultWindow },
    plan: api.previewInstinct ? distributedBodyInstinctPlan(s, t, api, f) : null,
    jobs: jobs(s).filter(j => j.siteId === t.id).map(j => ({ ...j })), history: (state(s)?.history || []).filter(h => h.siteId === t.id).map(h => ({ ...h })) };
}

export function restoreDistributedBody(raw, s, api = {}) {
  if (raw === undefined) return createDistributedBody();
  const fail = () => { throw new Error('The distributed body’s paid work, sleeping tissue or standing limits are malformed.'); };
  const shape = (v, keys) => { if (!plain(v) || Object.keys(v).length !== keys.length || keys.some(k => !Object.hasOwn(v, k))) fail(); };
  const num = (n, max = 1e12) => { if (!Number.isFinite(n) || n < 0 || n > max) fail(); };
  const integer = (n, max) => { num(n, max); if (!Number.isSafeInteger(n)) fail(); };
  const time = n => num(n, now(s) + EPS);
  const text = (v, max = 800) => { if (typeof v !== 'string' || v.length > max) fail(); };
  const site = id => { const t = at(s, id); if (!t) fail(); return t; };
  const bound = r => { site(r.siteId); if (r.ownerId !== null && typeof r.ownerId !== 'string' || r.permissionId !== null && typeof r.permissionId !== 'string') fail(); if (!r.ownerId && r.permissionId) fail(); };
  const id = v => { if (!/^distributed-[1-9]\d*$/.test(v) || +v.slice(12) > raw.serial) fail(); };
  const unique = (rows, key) => { const ids = new Set(); for (const r of rows) { if (!plain(r)) fail(); const k = key(r); if (ids.has(k)) fail(); ids.add(k); } };
  shape(raw, ['version', 'serial', 'clock', 'profiles', 'sleepers', 'jobs', 'instincts', 'history']);
  if (![1, 2].includes(raw.version)) fail(); const legacy = raw.version === 1;
  integer(raw.serial, 1e9); num(raw.clock, T.interval); if (raw.clock >= T.interval) fail();
  for (const key of ['profiles', 'sleepers', 'jobs', 'instincts', 'history']) if (!Array.isArray(raw[key])) fail();
  if (raw.profiles.length > s.sites.length || raw.sleepers.length > s.sites.length * ORGANS.length || raw.instincts.length > s.sites.length || raw.jobs.length > T.maxJobs + T.maxHistory || raw.history.length > T.maxHistory) fail();
  unique(raw.profiles, r => r.siteId); unique(raw.profiles, r => r.id); unique(raw.sleepers, r => `${r.siteId}:${r.organId}`); unique(raw.jobs, r => r.id); unique(raw.instincts, r => r.siteId);
  for (const p of raw.profiles) {
    shape(p, ['id', 'siteId', 'profileId', 'cost', 'installedAt', 'ownerId', 'permissionId']); id(p.id); bound(p); time(p.installedAt);
    if (!appetite(p.profileId) || p.cost !== appetite(p.profileId).cost) fail();
    const proof = raw.jobs.find(j => j?.id === p.id);
    if (proof && (proof.kind !== 'tune' || proof.status !== 'completed' || proof.profileId !== p.profileId || proof.siteId !== p.siteId || proof.finishedAt !== p.installedAt || proof.cost !== p.cost)) fail();
  }
  for (const r of raw.sleepers) {
    shape(r, ['siteId', 'organId', 'amount', 'since']); const t = site(r.siteId); time(r.since); integer(r.amount, 12);
    if (!organ(r.organId) || ['heart', 'stellar_heart', 'ark'].includes(r.organId) || !r.amount || r.amount > installed(t, r.organId) || !preservedBody(s,t)) fail();
    if (t.owned && api.distributedBodyRestoreReason?.(s, t, r.organId)) fail();
    if (!t.owned && r.organId !== 'deepcortex') fail();
  }
  for (const j of raw.jobs) {
    shape(j, ['id', 'kind', 'siteId', 'organId', 'profileId', 'amount', 'cost', 'duration', 'energy', 'attention', 'progress', 'status', 'startedAt', 'finishedAt', 'ownerId', 'permissionId', 'reason']);
    id(j.id); bound(j); time(j.startedAt); text(j.reason); num(j.progress, j.duration); if (j.progress > now(s) - j.startedAt + EPS) fail();
    if (!['wake', 'tune'].includes(j.kind) || !['building', 'completed', 'cancelled', 'lost'].includes(j.status)) fail();
    const q = workTerms(j.kind, j.kind === 'wake' ? j.organId : j.profileId, j.amount);
    if (!q || ['cost', 'duration', 'energy', 'attention'].some(k => q[k] !== j[k])) fail();
    if (j.kind === 'tune' ? j.amount !== 0 || j.organId !== null : j.profileId !== null || !Number.isSafeInteger(j.amount) || j.amount < 1 || j.amount > 12 || ['heart', 'stellar_heart', 'ark'].includes(j.organId)) fail();
    if (live(j)) { if (j.finishedAt !== null || j.progress >= j.duration) fail(); if (j.kind === 'wake' && !(raw.sleepers.find(r => r.siteId === j.siteId && r.organId === j.organId)?.amount >= j.amount)) fail(); }
    else { time(j.finishedAt); if (j.finishedAt < j.startedAt || j.progress > j.finishedAt - j.startedAt + EPS || j.status === 'completed' && j.progress !== j.duration) fail(); }
  }
  unique(raw.jobs.filter(live), j => j.siteId); if (raw.jobs.filter(live).length > T.maxJobs) fail();
  for (const i of raw.instincts) {
    shape(i, [...(legacy ? legacyConfigKeys : configKeys), 'ownerId', 'permissionId', 'runs', 'spent', 'status', 'reason', 'lastAt', ...(legacy ? [] : windowKeys)]); bound(i);
    const config = Object.fromEntries((legacy ? legacyConfigKeys : configKeys).map(k => [k, i[k]]));
    if (legacy) Object.assign(config, { allowanceMode: 'once', windowSeconds: 0 });
    if (configReason(config)) fail(); integer(i.runs, legacy ? i.maxRuns : Number.MAX_SAFE_INTEGER); num(i.spent, legacy ? i.budget : Number.MAX_SAFE_INTEGER); text(i.reason);
    if (!legacy) {
      time(i.windowStartedAt); integer(i.windowRuns, i.maxRuns); num(i.windowSpent, i.budget); integer(i.renewals, Number.MAX_SAFE_INTEGER);
      if (i.windowRuns > i.runs || i.windowSpent > i.spent + EPS) fail();
    }
    if (!['ready', 'disabled', 'blocked', 'working', 'waiting', 'limited'].includes(i.status)) fail(); if (i.lastAt !== null) time(i.lastAt);
  }
  for (const h of raw.history) { shape(h, ['time', 'kind', 'siteId', 'detail']); time(h.time); site(h.siteId); text(h.detail); if (!(legacy ? ['sleep', 'wake', 'tune', 'instinct'] : ['sleep', 'wake', 'tune', 'instinct', 'instinct-config', 'allowance']).includes(h.kind)) fail(); }
  const restored = structuredClone(raw); restored.version = 2;
  if (legacy) for (const i of restored.instincts) Object.assign(i, { allowanceMode: 'once', windowSeconds: 0, windowStartedAt: 0, windowRuns: i.runs, windowSpent: i.spent, renewals: 0 });
  return restored;
}
