/** Convenience plans over native paid organs and life-body arrangements.
 * No saved plan, inventory, effect, timer or continuing spending authority. */
import { ORGANS } from './content.js';
import { LATE_ORGANS } from './late-content.js';
import { BODY_SPECIALIZATIONS, lifeBodyView } from './life-body.js';
import { daughterAt, canTransit, landUseReason } from './governance.js';
import { hungerMarineHabitat } from './hunger-marine.js';

export const BODY_PLANS = Object.freeze([
  { id: 'fan', name: 'Fan', specializationId: 'sun-fan' },
  { id: 'citadel', name: 'Citadel', specializationId: 'fortress-ring' },
  { id: 'caravan', name: 'Caravan', specializationId: 'folded-caravan' },
  { id: 'mesh', name: 'Mesh', specializationId: 'exchange-mesh' },
].map(Object.freeze));
const organs = [...ORGANS, ...LATE_ORGANS];
const at = (s, id) => s.sites?.find(x => x.id === id);
const count = (site, ids) => ids.reduce((n, id) => n + (id === 'core' ? Number(!!site?.core) : site?.organs?.[id] || 0), 0);
const pending = (s, siteId, ids) => (s.projects || []).filter(p => p.kind === 'build' && p.siteId === siteId && ids.includes(p.target)).length;
const bad = message => ({ ok: false, message });
const definition = plan => BODY_SPECIALIZATIONS.find(d => d.id === plan.specializationId);
function baseReason(s, plan, site, api) {
  if (!site?.owned || site.ruined || site.health <= 0 || site.owner === 'sibling' || daughterAt(s, site)) return 'Choose a surviving body under your command; another mind’s anatomy remains theirs.';
  if (s.ending || s.event) return 'Resolve the current moment before committing construction.';
  const authority = api.authorityReason?.(s, site) || landUseReason(s, site, 'infrastructure');
  if (authority) return authority;
  const d = definition(plan);
  for (const id of d.requires) if (!s.discoveries?.includes(id)) return `Discover ${id.replaceAll('_', ' ')} before preparing ${plan.name}.`;
  if (plan.id === 'fan' && hungerMarineHabitat(site)?.sunlight === false) return 'The Fan needs light: this deep marine body has no sunlight. Choose another arrangement.';
  const terrain = api.bodyPlanTerrainReason?.(s, plan.id, site.id); if (terrain) return terrain;
  if (d.peer && !(site.neighbors || []).some(id => {
    const peer = at(s, id);
    return peer?.owned && !peer.ruined && peer.health >= .5 && count(peer, ['core', 'heart', 'stellar_heart']) && peer.neighbors?.includes(site.id) && canTransit(s, peer);
  })) return 'Mesh needs a healthy neighboring heart, a real two-way route and continuing transit rights.';
  return '';
}
function dependencies(s, plan, site) {
  return definition(plan).needs.map(n => {
    const installed = count(site, n.ids), building = pending(s, site?.id, n.ids);
    return { ...n, installed, pending: building, missing: Math.max(0, n.amount - installed - building), alternatives: n.ids.map(id => ({ id, name: id === 'core' ? 'Living core' : organs.find(o => o.id === id)?.name || id })) };
  });
}
/** Execute only on a detached candidate. Quotes are refreshed after each native
 * command, so price escalation, attention and space reservation are cumulative. */
function prepare(s, plan, siteId, api, preview = false) {
  const site = at(s, siteId), items = [], needs = dependencies(s, plan, site);
  let reason = baseReason(s, plan, site, api);
  if (!reason && (!api.command || !api.bodyPlanOrganQuote)) reason = 'Native construction quotes are unavailable.';
  if (reason || !needs.some(n => n.missing)) return { reason, items, candidate: null, cost: 0 };
  // Preview reserves only disposable shallow site/project records. It never runs
  // native actions or clones the full save; native quote checks see cumulative
  // pending anatomy, attention, price escalation and reserve debits.
  const candidate = preview ? { ...s, sites: s.sites.map(t => ({ ...t })), projects: [...s.projects] } : structuredClone(s);
  for (const need of needs) {
    for (let i = 0; i < need.missing; i++) {
      const choices = need.ids.filter(id => organs.some(o => o.id === id)).map(id => ({ id, ...api.bodyPlanOrganQuote(candidate, id, siteId) }));
      const choice = choices.find(q => !q.disabledReason && Number.isFinite(q.cost));
      if (!choice) return { reason: `${need.label}: ${choices.map(q => `${organs.find(o => o.id === q.id).name}: ${q.disabledReason || 'quote unavailable'}`).join('; ')}`, items, candidate: null, cost: items.reduce((n, x) => n + x.cost, 0) };
      const organ = organs.find(o => o.id === choice.id);
      let result;
      if (preview) {
        const source = at(candidate, choice.sourceId || siteId);
        if (!source) return { reason: 'The quoted funding reserve is unavailable.', items, candidate: null, cost: 0 };
        source.biomass -= choice.cost;
        candidate.projects.push({ id: `body-plan-preview-${items.length}`, kind: 'build', target: choice.id, siteId, attention: organ.attention, cost: choice.cost, duration: organ.duration, progress: 0 });
        result = { ok: true };
      } else result = api.command(candidate, 'build', { id: choice.id, siteId });
      if (!result?.ok) return { reason: result?.message || 'Native construction refused this package.', items, candidate: null, cost: items.reduce((n, x) => n + x.cost, 0) };
      items.push({ id: choice.id, name: organs.find(o => o.id === choice.id).name, cost: choice.cost, sourceId: choice.sourceId || siteId, duration: organs.find(o => o.id === choice.id).duration });
    }
  }
  return { reason: '', items, candidate, cost: items.reduce((n, x) => n + x.cost, 0) };
}
export function bodyPlansView(s, view = {}, api = {}) {
  const siteId = view.site?.id || view.lifeBody?.siteId || s.selectedSite, site = at(s, siteId);
  if (!site || !(site.owned || site.discovered)) return null;
  const body = view.lifeBody?.siteId === siteId ? view.lifeBody : lifeBodyView({ ...s, selectedSite: siteId }, api);
  return { siteId, siteName: site.name, semantics: 'One reviewed package funds all listed missing organs or none. Pending organs are already paid. Wait for installation, then separately review and fund restructuring. No automatic follow-on spending.', plans: BODY_PLANS.map(plan => {
    const d = definition(plan), needs = dependencies(s, plan, site), q = body?.options.find(o => o.id === plan.specializationId), prepared = prepare(s, plan, siteId, api, true);
    const reason = baseReason(s, plan, site, api);
    return { ...plan, description: plan.id === 'fan' && hungerMarineHabitat(site)?.sunlight === false ? 'A light-collecting arrangement cannot operate as a sun fan in the lightless deep.' : d.description,
      needs, items: prepared.items, constructionCost: prepared.cost, constructionReason: prepared.reason || (!prepared.items.length ? needs.some(n => n.pending) ? 'Wait for the already paid prerequisite organs to finish.' : 'All prerequisite organs are installed.' : ''),
      installed: !!q?.installed, specializationQuote: q?.quote || null, specializationReason: reason || q?.disabledReason || (!q ? 'Native restructuring quote unavailable.' : ''),
      sourceId: siteId, sourceName: site.name, pending: (s.lifeBody?.jobs || []).some(j => j.siteId === siteId && j.specializationId === d.id && j.status === 'building') };
  }) };
}
export function bodyPlansAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('life-world-body-plan-')) return null;
  const plan = BODY_PLANS.find(x => x.id === p.id), siteId = p.siteId || s.selectedSite;
  if (!plan || !at(s, siteId)) return bad('Choose an authored body plan and actual location.');
  if (!['life-world-body-plan-build', 'life-world-body-plan-specialize'].includes(action)) return bad('Unknown body-plan action.');
  const reason = baseReason(s, plan, at(s, siteId), api); if (reason) return bad(reason);
  if (action === 'life-world-body-plan-specialize') return api.command?.(s, 'life-body-start', { id: plan.specializationId, siteId }) || bad('Native restructuring controls are unavailable.');
  if (!Number.isFinite(p.maxCost) || p.maxCost < 0) return bad('Review the construction package and provide its displayed maximum biomass cost.');
  const prepared = prepare(s, plan, siteId, api);
  if (prepared.reason) return bad(`Nothing was spent. ${prepared.reason}`);
  if (!prepared.items.length) return bad('No missing organs to fund. Finish pending work, then review the separate restructuring quote.');
  if (prepared.cost > p.maxCost) return bad(`Nothing was spent. The package now costs ${prepared.cost} biomass, above the reviewed ${p.maxCost}. Review its updated quote first.`);
  // Native commands have already succeeded together. Commit their exact native
  // state rather than replaying commands with a possibility of partial failure.
  Object.assign(s, prepared.candidate);
  return { ok: true, message: `${plan.name}: funded ${prepared.items.length} native organ project(s) for ${prepared.cost} biomass. Restructuring remains a separate reviewed commitment.` };
}
