/** Player-approved construction intentions. This module owns instructions only;
 * ordinary engine actions remain the sole owners of capital, work and anatomy. */
import { ORGANS, DISCOVERIES } from './content.js';
import { anatomyPlan, anatomyView, anatomyEffects } from './anatomy.js';
import { discoveryPlan } from './origins.js';
import { centralAuthorityReason, territorialAccess } from './governance.js';
import { vesselById, vesselHold, VESSEL_ROLES } from './fleet-state.js';
import { fleetQuote } from './fleet.js';

export const EXPERIENCE_PLAN_INTERVAL = 5;
export const EXPERIENCE_PLAN_GOALS = Object.freeze([
  { id: 'shore', name: 'A self-sufficient shore', description: 'Grow local feeding, power and a real continuity heart. Remaining feedstock and ongoing obligations still matter.', layouts: [
    { id: 'compact', name: 'Compact shore', targets: [['feeder', 1], ['collector', 1], ['heart', 1]] },
    { id: 'resilient', name: 'Connected shore', targets: [['feeder', 2], ['collector', 2], ['heart', 1], ['conduit', 1]] },
  ] },
  { id: 'nursery', name: 'A working nursery', description: 'Prepare powered brood chambers and their local food, thought and continuity. Individual creature orders remain yours.', layouts: [
    { id: 'compact', name: 'One brood chamber', targets: [['collector', 2], ['feeder', 1], ['heart', 1], ['nursery', 1], ['cortex', 1]] },
    { id: 'expanded', name: 'Two brood chambers', targets: [['collector', 3], ['feeder', 2], ['heart', 1], ['nursery', 2], ['cortex', 2], ['conduit', 1]] },
  ] },
  { id: 'migration', name: 'Prepare a named vessel', description: 'Prepare its departure shore, recover the mobility pattern and load actual provision aboard your selected vessel. Choose passengers, destination and departure yourself.', layouts: [
    { id: 'light', name: 'Light departure shore', targets: [['collector', 2], ['feeder', 1], ['heart', 1], ['nursery', 1], ['conduit', 1]] },
    { id: 'supported', name: 'Supported departure shore', targets: [['collector', 3], ['feeder', 2], ['heart', 1], ['nursery', 1], ['cortex', 2], ['conduit', 2]] },
  ] },
].map(g => Object.freeze({ ...g, layouts: Object.freeze(g.layouts.map(l => Object.freeze({ ...l, targets: Object.freeze(l.targets.map(t => Object.freeze(t))) }))) })));
const EPS = 1e-7, MAX_PLANS = 64, MAX_STEPS = 48, MAX_RECEIPTS = 128;
const at = (s, id) => s.sites?.find(x => x.id === id);
const goal = id => EXPERIENCE_PLAN_GOALS.find(g => g.id === id);
const layout = p => goal(p.goalId)?.layouts.find(l => l.id === p.layoutId);
const organ = id => ORGANS.find(o => o.id === id);
const discovery = id => DISCOVERIES.find(d => d.id === id);
const good = (message = '') => ({ ok: true, message });
const bad = message => ({ ok: false, message });
const finite = (v, max = 1e9) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max;
const plain = v => !!v && typeof v === 'object' && !Array.isArray(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v));
const now = s => Number.isFinite(s.elapsed) ? s.elapsed : 0;
const home = (s, api = {}) => api.home?.(s) || s.sites?.find(x => x.owned && x.core) || s.sites?.find(x => x.owned && (x.organs?.heart || x.organs?.stellar_heart));
const controlled = (s, site, api = {}) => !site?.owned || site.ruined || site.health <= 0 || site.owner === 'sibling' ? 'Choose a living site under your command.' : centralAuthorityReason(s, site) || api.authorityReason?.(s, site) || (site.owner && !territorialAccess(s, site) ? 'Restore civic access at the selected site before approving work.' : '');
const policies = s => JSON.stringify([s.campaign?.path || null, s.campaign?.policies || {}]);
function consent(s, site) {
  if (!site) return '';
  return JSON.stringify([site.owner || null, site.administration || null, (s.governance?.agreements || []).filter(a => ['active', 'breached'].includes(a.status) && (a.siteIds?.includes(site.id) || site.owner && a.participants?.includes(site.owner))).map(a => [a.id, a.kind, a.status, a.participants, a.siteIds, a.rights || null]).sort((a, b) => a[0].localeCompare(b[0]))]);
}
function binding(s, p) { return { siteConsent: consent(s, at(s, p.siteId)), researchConsent: consent(s, at(s, p.researchSiteId)), strategy: policies(s), vesselRole: p.vesselId ? vesselById(s, p.vesselId)?.role || null : null }; }
function freshPlan(id, p) { return { id, goalId: p.goalId, layoutId: p.layoutId, siteId: p.siteId, researchSiteId: p.researchSiteId, vesselId: p.vesselId, budget: p.budget, reserve: p.reserve, researchReserve: p.researchReserve, provision: p.provision, status: 'draft', reason: 'Review the steps, spending limit and protected reserves, then approve the plan.', approvedAt: null, binding: null, spent: 0, steps: [], receipts: [], createdAt: p.createdAt, completedAt: null }; }
export function createExperiencePlans() { return { version: 1, clock: 0, serial: 0, selectedId: null, plans: [] }; }
const configKeys = ['goalId', 'layoutId', 'siteId', 'researchSiteId', 'vesselId', 'budget', 'reserve', 'researchReserve', 'provision'];
function config(s, p, previous = null) {
  const c = Object.fromEntries(configKeys.map(k => [k, p[k] === undefined ? previous?.[k] : p[k]]));
  for (const k of ['budget', 'reserve', 'researchReserve', 'provision']) if (typeof c[k] === 'string' && c[k].trim()) c[k] = Number(c[k]);
  c.vesselId ||= null;
  if (!goal(c.goalId) || !layout(c) || !at(s, c.siteId) || !at(s, c.researchSiteId) || !['budget', 'reserve', 'researchReserve', 'provision'].every(k => finite(c[k]))) return null;
  if (c.goalId === 'migration' ? !vesselById(s, c.vesselId) || c.provision <= 0 : c.vesselId !== null || c.provision !== 0) return null;
  return c;
}
function makeStep(kind, target, quantity = 1) { return { key: `${kind}:${target}:${quantity}`, kind, target, quantity, routeId: kind === 'research' ? 'remember-tissue' : null, status: 'pending', projectId: null, maxCost: null, completedAt: null }; }
function compile(s, p) {
  const steps = [], seen = new Set(), planned = {};
  const add = step => { if (!seen.has(step.key)) { seen.add(step.key); steps.push(step); } };
  const need = id => {
    const o = organ(id);
    if (o) { if ((s.organs?.[id] || 0) > 0 || planned[id]) return; build(id, 1); }
    else { const d = discovery(id); if (!d || s.discoveries.includes(id)) return; for (const dep of d.requires || []) need(dep); add(makeStep('research', id)); }
  };
  const build = (id, amount) => {
    const o = organ(id); for (const dep of o.requires || []) need(dep);
    for (let n = 1; n <= amount; n++) add(makeStep('build', id, n));
    planned[id] = Math.max(planned[id] || 0, amount);
  };
  for (const [id, amount] of layout(p).targets) build(id, amount);
  if (p.goalId === 'migration') { need('mobility'); add(makeStep('load', p.vesselId)); }
  return steps;
}
function met(s, p, step) {
  if (step.kind === 'build') return (at(s, p.siteId)?.organs?.[step.target] || 0) >= step.quantity;
  if (step.kind === 'research') return s.discoveries.includes(step.target);
  return (vesselById(s, p.vesselId)?.body.biomass || 0) + EPS >= p.provision;
}
function project(s, p, step) {
  if (step.projectId) return s.projects.find(j => j.id === step.projectId) || null;
  if (step.kind === 'research') return s.projects.find(j => j.kind === 'research' && j.target === step.target) || null;
  if (step.kind === 'build') {
    const n = Math.max(0, step.quantity - (at(s, p.siteId)?.organs?.[step.target] || 0) - 1);
    return s.projects.filter(j => j.kind === 'build' && j.siteId === p.siteId && j.target === step.target)[n] || null;
  }
  return null;
}
function scopeReason(s, p, api, bound = false) {
  const site = at(s, p.siteId), researchSite = at(s, p.researchSiteId);
  let reason = controlled(s, site, api) || controlled(s, researchSite, api); if (reason) return reason;
  if (home(s, api)?.id !== p.researchSiteId && p.steps.some(x => x.kind === 'research' && !met(s, p, x))) return 'Your research funding heart changed. Select the new heart in this plan and approve again.';
  if ((s.projects || []).some(j => ['delegate', 'reabsorb', 'molt'].includes(j.kind) && [p.siteId, p.researchSiteId].includes(j.siteId)) || (s.strategicOperations?.jobs || []).some(j => [j.sourceId, j.targetId].includes(p.siteId)) || (s.descendants?.jobs || []).some(j => j.siteId === p.siteId)) return 'Another authority transfer, withdrawal or anatomy change needs your review before this plan continues.';
  if (p.vesselId) {
    const v = vesselById(s, p.vesselId);
    if (!v?.body.built || v.lostAt !== null || v.ownerId !== 'player' || v.controllerId !== 'player') return 'Choose a completed vessel that you own and command.';
    if (v.body.voyage || v.body.location !== p.siteId) return 'The vessel left the selected departure shore. Bring it back or edit the plan before approving again.';
    if ((s.fleet.orders || []).some(o => o.vesselId === v.id) || (s.fleet.convoys || []).some(c => c.vesselIds.includes(v.id))) return 'Stop this vessel’s repeat route or convoy before approving the plan.';
  }
  if (bound && JSON.stringify(binding(s, p)) !== JSON.stringify(p.binding)) return 'Access, control or policy changed. Review the plan and approve again.';
  return '';
}
function quote(s, p, step, api = {}, f = {}, future = false) {
  const site = at(s, p.siteId), source = step.kind === 'research' ? at(s, p.researchSiteId) : site;
  const common = { sourceId: source?.id || null, sourceName: source?.name || '', cost: 0, duration: 0, energy: 0, attention: 0, prerequisites: [], space: null, reason: '', action: null, payload: null };
  if (step.kind === 'load') {
    const amount = Math.max(0, p.provision - (vesselById(s, p.vesselId)?.body.biomass || 0)), payload = { vesselId: p.vesselId, siteId: p.siteId, amount, reserve: p.reserve };
    const q = amount > EPS ? fleetQuote(s, 'fleet-load', payload, api) : { reason: '' };
    return { ...common, name: 'Load the approved vessel provision', cost: amount, reason: q.reason || (vesselHold(s, p.vesselId).free + EPS < amount ? 'The selected vessel lacks hold space for the entire approved provision.' : ''), action: 'fleet-load', payload };
  }
  const d = step.kind === 'build' ? organ(step.target) : discovery(step.target);
  let q = step.kind === 'research' ? discoveryPlan(s, d, api, step.routeId) : d;
  const existing = site?.organs?.[step.target] || 0;
  const pending = s.projects.filter(j => j.kind === 'build' && j.target === step.target && j.siteId === site?.id).length;
  const cost = step.kind === 'build' ? Math.ceil(d.cost * 1.25 ** (future ? Math.max(existing + pending, step.quantity - 1) : existing + pending)) : q.cost;
  const prerequisites = (d.requires || []).map(id => ({ id, name: organ(id)?.name || discovery(id)?.name || id, met: organ(id) ? (s.organs?.[id] || 0) > 0 : s.discoveries.includes(id) }));
  const physical = step.kind === 'build' ? anatomyPlan(s, site, d.id) : null;
  const reason = (d.act || 1) > s.campaign.act ? `This work requires Act ${d.act}. Make that strategic transition yourself.` : prerequisites.find(r => !r.met) ? `First complete ${prerequisites.find(r => !r.met).name}.` : q.reason || physical?.reason || '';
  return { ...common, name: `${d.name}${step.kind === 'build' ? ` · ${step.quantity}` : ''}`, cost, duration: q.duration, energy: step.kind === 'build' ? 2 : q.energy, attention: q.attention, prerequisites, space: physical ? { space: physical.extraSpace, support: physical.extraLoad, freeSpace: physical.before?.space.free || 0, freeSupport: physical.before?.support.free || 0, gain: physical.spaceGain, supportGain: physical.supportGain } : null, reason, action: step.kind, payload: { id: d.id, siteId: source.id, ...(step.kind === 'research' ? { routeId: step.routeId } : {}) }, routeLabel: step.kind === 'research' ? q.routeLabel : null, sourceRequirements: q.requirements || [], powerAvailable: f.siteRates?.[source.id] ? Math.max(0, f.siteRates[source.id].supply - f.siteRates[source.id].demand) : null };
}
function limits(s, p, q, step) {
  if (p.receipts.length >= MAX_RECEIPTS) return 'This plan’s bounded instruction history is full. Create a new reviewed plan for further work.';
  if (step.maxCost !== null && q.cost > step.maxCost + EPS) return 'This step now costs more than you approved. Review the new price and approve again.';
  if (p.spent + q.cost > p.budget + EPS) return `The next ${q.cost.toFixed(1)} biomass exceeds the remaining approved budget. Edit the budget or cancel.`;
  const floor = q.sourceId === p.siteId ? Math.max(p.reserve, q.sourceId === p.researchSiteId ? p.researchReserve : 0) : p.researchReserve;
  if ((at(s, q.sourceId)?.biomass || 0) - q.cost < floor - EPS) return `${q.sourceName} needs ${Math.ceil(q.cost + floor)} biomass: ${q.cost.toFixed(1)} for this step and ${floor} to keep protected.`;
  return '';
}
function stop(p, reason) { p.status = 'paused'; p.reason = String(reason).slice(0, 800); }
function localProof(s, p, f = {}) {
  const site = at(s, p.siteId), r = f.siteRates?.[p.siteId], effects = r ? null : anatomyEffects(s, site);
  const supply = r?.supply ?? (site?.baseEnergy || 0) + (effects?.supply || 0);
  const maintenance = r?.maintenance ?? (site?.core ? 1 : .5) + (effects?.maintenance || 0);
  const gather = r?.gather ?? ((site?.feedstock || 0) > 0 ? effects?.gather || 0 : 0);
  const upkeep = r ? ['fuel', 'arkSupply', 'healing', 'settlementUpkeep', 'dominionUpkeep', 'lifeWorldUpkeep', 'experienceWorldUpkeep', 'campaignFrontiersUpkeep', 'lifePoliticsUpkeep'].reduce((n, k) => n + (r[k] || 0), 0) : effects?.fuel || 0;
  const reason = supply + EPS < maintenance ? 'This site needs more power to maintain its organs. Add power or reduce its upkeep.' : gather <= upkeep + EPS ? 'Gathering does not cover this site’s biomass upkeep. Restore feedstock, add feeding capacity or reduce upkeep.' : '';
  return { supply, maintenance, gather, upkeep, feedstock: site?.feedstock || 0, regen: r?.regen ?? effects?.regeneration ?? 0, reason, verified: !!r };
}
export function experiencePlansAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('life-plan-')) return null;
  s.experiencePlans ||= createExperiencePlans(); const x = s.experiencePlans;
  if (action === 'life-plan-select') { if (!x.plans.some(r => r.id === p.id)) return bad('Choose an existing plan.'); x.selectedId = p.id; return good(); }
  if (action === 'life-plan-create') {
    if (x.plans.length >= MAX_PLANS || x.serial >= 1e9) return bad('This life retains at most 64 construction plans and their receipts.');
    const c = config(s, p); if (!c) return bad('Explicitly select a goal, layout, site, research funding heart, budget and reserves; migration also needs a vessel and provision.');
    const row = freshPlan(`experience-plan-${++x.serial}`, { ...c, createdAt: now(s) }); row.steps = compile(s, row); x.plans.push(row); x.selectedId = row.id; return good('Draft prepared. Review each ordinary step, then explicitly approve its spending.');
  }
  const row = x.plans.find(r => r.id === p.id); if (!row) return bad('Choose an existing plan.');
  if (action === 'life-plan-pause') { if (['cancelled', 'completed'].includes(row.status)) return bad('This plan has already ended.'); stop(row, 'Paused by you. Already paid work continues under its ordinary rules.'); return good(row.reason); }
  if (action === 'life-plan-cancel') { if (row.status === 'cancelled') return bad('This plan is already cancelled.'); row.status = 'cancelled'; row.reason = 'Cancelled. Completed anatomy, paid projects, research and loaded provision remain real.'; return good(row.reason); }
  if (action === 'life-plan-edit') {
    if (row.status === 'cancelled') return bad('A cancelled plan stays in history. Draft a new plan instead.');
    const c = config(s, p, row); if (!c || c.budget + EPS < row.spent) return bad('Use valid named settings and a lifetime budget no lower than the biomass already committed.');
    const running = row.steps.some(step => step.projectId && project(s, row, step));
    if (running && ['siteId', 'researchSiteId', 'vesselId', 'goalId'].some(k => row[k] !== c[k])) return bad('Let this plan’s already paid work finish, or cancel it using the ordinary project controls, before changing its named body or vessel.');
    Object.assign(row, c, { status: 'draft', reason: 'Edits need fresh approval. Earlier receipts and completed work are retained.', approvedAt: null, binding: null, completedAt: null });
    const old = row.steps; row.steps = compile(s, row).map(step => { const prior = old.find(o => o.key === step.key); return prior?.projectId && s.projects.some(j => j.id === prior.projectId) ? { ...step, projectId: prior.projectId, status: 'working' } : step; });
    return good(row.reason);
  }
  if (action === 'life-plan-move') {
    if (row.status !== 'draft' || !['up', 'down'].includes(p.direction)) return bad('Edit and pause the plan before reordering its unfunded steps.');
    const i = row.steps.findIndex(st => st.key === p.stepKey), j = i + (p.direction === 'up' ? -1 : 1);
    if (i < 0 || j < 0 || j >= row.steps.length || [row.steps[i], row.steps[j]].some(st => st.projectId)) return bad('Only neighboring unfunded steps can be reordered.');
    [row.steps[i], row.steps[j]] = [row.steps[j], row.steps[i]]; return good('Order changed. Prerequisites still apply; review before approval.');
  }
  if (action === 'life-plan-approve') {
    if (['cancelled', 'completed', 'active'].includes(row.status)) return bad('Only a draft or paused plan needs approval.');
    const reason = scopeReason(s, row, api); if (reason) return bad(reason);
    if (row.steps.some(st => ['done', 'met'].includes(st.status) && st.kind !== 'load' && !met(s, row, st))) return bad('Previously completed anatomy or knowledge was lost. Save an edited plan to explicitly authorize any replacement.');
    if (s.event || s.lifeStory?.pending || s.ending) return bad('Resolve the current personal or strategic decision before approving work.');
    if (x.plans.some(other => other !== row && other.status === 'active' && (other.siteId === row.siteId || row.vesselId && other.vesselId === row.vesselId))) return bad('Pause the other active plan for this exact body or vessel first.');
    for (const step of row.steps) step.maxCost = met(s, row, step) || project(s, row, step) ? 0 : quote(s, row, step, api, {}, true).cost;
    row.binding = binding(s, row); row.approvedAt = now(s); row.status = 'active'; row.reason = 'Approved: one sequential ordinary command at a time, within these exact limits.'; return good(row.reason);
  }
  return bad('Unknown construction-plan action.');
}
export function experiencePlansTick(s, f = {}, dt, api = {}) {
  const x = s.experiencePlans; if (!x || !finite(dt) || dt <= 0 || s.paused || s.ending) return;
  if (s.event || s.lifeStory?.pending) { for (const p of x.plans.filter(p => p.status === 'active')) stop(p, 'A personal or strategic decision needs you. Review and approve this plan afterward.'); return; }
  x.clock += Math.min(dt, EXPERIENCE_PLAN_INTERVAL); if (x.clock + EPS < EXPERIENCE_PLAN_INTERVAL) return; x.clock = 0;
  for (const p of x.plans.filter(p => p.status === 'active')) {
    const scope = scopeReason(s, p, api, true); if (scope) { stop(p, scope); continue; }
    let waiting = false;
    for (const step of p.steps) {
      if (['done', 'met'].includes(step.status)) { if (step.kind !== 'load' && !met(s, p, step)) stop(p, 'Previously completed anatomy or knowledge was removed or lost. Review the remaining plan before rebuilding.'); continue; }
      if (p.status !== 'active') break;
      const pending = project(s, p, step);
      // An explicitly tracked job must actually finish even if an unrelated
      // manual purchase has since met the same target. Never overlap its next step.
      if (met(s, p, step) && !(step.projectId && pending)) { step.status = step.projectId ? 'done' : 'met'; step.completedAt = now(s); continue; }
      if (pending) {
        step.projectId = pending.id; step.status = 'working';
        const rate = f.projectRates?.[pending.id];
        if (rate && rate.rate <= 0 && rate.reason) stop(p, `The funded ordinary project stopped: ${rate.reason}. Review before continuing.`);
        else p.reason = `Waiting for the actual ${pending.name} project at ${at(s, pending.siteId)?.name || pending.siteId}.`;
        waiting = true; break;
      }
      if (step.status === 'working') { stop(p, 'An already funded project disappeared without its planned result. Review before replacing cancelled or lost work.'); break; }
      const q = quote(s, p, step, api, f), reason = q.reason || limits(s, p, q, step);
      if (reason) { stop(p, reason); break; }
      if (typeof api.command !== 'function') { stop(p, 'Ordinary command execution is unavailable.'); break; }
      const before = at(s, q.sourceId)?.biomass || 0, result = api.command(s, q.action, q.payload);
      if (!result?.ok) { stop(p, result?.message || 'The ordinary action was rejected.'); break; }
      const paid = Math.max(0, before - (at(s, q.sourceId)?.biomass || 0));
      const started = project(s, p, step); step.projectId = started?.id || null; step.status = step.kind === 'load' ? 'done' : 'working'; step.completedAt = step.kind === 'load' ? now(s) : null;
      p.spent += paid; p.receipts.push({ stepKey: step.key, action: q.action, target: step.target, siteId: q.sourceId, vesselId: step.kind === 'load' ? p.vesselId : null, projectId: started?.id || null, cost: paid, at: now(s) });
      p.reason = `${q.name}: ${paid.toFixed(1)} real biomass committed through the ordinary ${q.action} action.`;
      if (Math.abs(paid - q.cost) > EPS || step.kind !== 'load' && !started) stop(p, 'The ordinary result differs from this approved quote. Review the actual work before continuing.');
      return; // Global bound: at most one new command, regardless of dt or plan count.
    }
    if (p.status !== 'active' || waiting) continue;
    if (p.steps.every(step => ['done', 'met'].includes(step.status))) {
      const proof = localProof(s, p, f); if (proof.reason || !proof.verified) { stop(p, proof.reason || 'A live local production forecast is needed to confirm this shore’s working economy.'); continue; }
      p.status = 'completed'; p.completedAt = now(s); p.reason = p.goalId === 'migration' ? 'The selected departure shore is operating and the named vessel received its approved provision. Destination, passengers and departure await your decision.' : 'The chosen anatomy is installed and local production currently covers upkeep. Feedstock and future obligations remain finite.';
    }
  }
}
export function experiencePlansView(s, api = {}, f = {}) {
  const x = s.experiencePlans || createExperiencePlans();
  return { interval: EXPERIENCE_PLAN_INTERVAL, presets: EXPERIENCE_PLAN_GOALS, selectedId: x.selectedId, defaultResearchSiteId: home(s, api)?.id || null,
    sites: (s.sites || []).filter(site => site.discovered || site.owned).map(site => ({ id: site.id, name: site.name, biomass: site.biomass, reason: controlled(s, site, api) })),
    vessels: (s.fleet?.vessels || []).filter(v => v.ownerId === 'player' && v.controllerId === 'player' && v.body.built).map(v => ({ id: v.id, name: `${VESSEL_ROLES[v.role]?.name || 'Vessel'} ${v.id}`, siteId: v.body.location, biomass: v.body.biomass })),
    plans: x.plans.map(p => {
      const steps = p.steps.map(step => { const q = quote(s, p, step, api, f, true), complete = met(s, p, step), pending = project(s, p, step); return { ...step, ...q, complete, pending: pending ? { id: pending.id, progress: pending.progress, duration: pending.duration, blockedReason: pending.blockedReason || '' } : null, projectedCost: complete || pending ? 0 : q.cost }; });
      return { ...p, binding: p.binding ? { ...p.binding } : null, receipts: p.receipts.map(r => ({ ...r })), name: goal(p.goalId).name, layoutName: layout(p).name, siteName: at(s, p.siteId)?.name || p.siteId, researchSiteName: at(s, p.researchSiteId)?.name || p.researchSiteId, steps, remainingEstimate: steps.reduce((n, st) => n + st.projectedCost, 0), scopeReason: scopeReason(s, p, api, !!p.binding), anatomy: anatomyView(s, p.siteId), proof: localProof(s, p, f), reserveWarning: 'The amounts kept aside apply to this plan only; upkeep and other spending can still use them.' };
    }) };
}
export function restoreExperiencePlans(raw, s, legacy = false) {
  if (legacy) return createExperiencePlans();
  const fail = () => { throw new Error('The approved construction plans are malformed.'); };
  const shape = (v, keys) => { if (!plain(v) || Object.keys(v).length !== keys.length || keys.some(k => !Object.hasOwn(v, k))) fail(); };
  shape(raw, ['version', 'clock', 'serial', 'selectedId', 'plans']);
  if (raw.version !== 1 || !finite(raw.clock, EXPERIENCE_PLAN_INTERVAL) || raw.clock >= EXPERIENCE_PLAN_INTERVAL || !Number.isInteger(raw.serial) || !finite(raw.serial) || !Array.isArray(raw.plans) || raw.plans.length > MAX_PLANS) fail();
  const ids = new Set();
  const plans = raw.plans.map(p => {
    shape(p, Object.keys(freshPlan('', {}))); const c = config(s, p);
    if (!c || configKeys.some(k => c[k] !== p[k]) || typeof p.id !== 'string' || !/^experience-plan-[1-9]\d*$/.test(p.id) || Number(p.id.slice(16)) > raw.serial || ids.has(p.id) || !['draft', 'active', 'paused', 'completed', 'cancelled'].includes(p.status) || typeof p.reason !== 'string' || p.reason.length > 800 || !finite(p.spent, p.budget) || !finite(p.createdAt, now(s)) || p.approvedAt !== null && !finite(p.approvedAt, now(s)) || p.completedAt !== null && !finite(p.completedAt, now(s)) || !Array.isArray(p.steps) || !p.steps.length || p.steps.length > MAX_STEPS || !Array.isArray(p.receipts) || p.receipts.length > MAX_RECEIPTS) fail();
    ids.add(p.id);
    if (p.status === 'active' && (p.approvedAt === null || p.binding === null) || p.status === 'draft' && (p.approvedAt !== null || p.binding !== null) || p.status === 'completed' && p.completedAt === null) fail();
    if (p.binding !== null) { shape(p.binding, ['siteConsent', 'researchConsent', 'strategy', 'vesselRole']); for (const k of ['siteConsent', 'researchConsent', 'strategy']) if (typeof p.binding[k] !== 'string' || p.binding[k].length > 40000) fail(); if (p.binding.vesselRole !== null && !VESSEL_ROLES[p.binding.vesselRole]) fail(); }
    const keys = new Set();
    const allowedTargets = new Map([['senses', 1], ['cortex', 1], ...layout(p).targets]);
    const steps = p.steps.map(st => {
      shape(st, Object.keys(makeStep('build', 'feeder')));
      if (!['build', 'research', 'load'].includes(st.kind) || !Number.isInteger(st.quantity) || st.quantity < 1 || st.quantity > 12 || st.key !== `${st.kind}:${st.target}:${st.quantity}` || keys.has(st.key) || !['pending', 'working', 'done', 'met'].includes(st.status) || st.maxCost !== null && !finite(st.maxCost) || st.completedAt !== null && !finite(st.completedAt, now(s)) || st.projectId !== null && (typeof st.projectId !== 'string' || !/^p[1-9]\d*$/.test(st.projectId))) fail();
      if (st.kind === 'build' && (!organ(st.target) || !allowedTargets.has(st.target) || st.quantity > allowedTargets.get(st.target) || st.routeId !== null) || st.kind === 'research' && (!['rooting', 'mobility'].includes(st.target) || st.target === 'mobility' && p.goalId !== 'migration' || st.routeId !== 'remember-tissue' || st.quantity !== 1) || st.kind === 'load' && (p.goalId !== 'migration' || st.target !== p.vesselId || st.quantity !== 1 || st.routeId !== null || st.projectId !== null)) fail();
      if (p.status === 'active' && st.maxCost === null || st.status === 'working' && st.projectId === null || ['done', 'met'].includes(st.status) && st.completedAt === null) fail();
      const j = s.projects.find(j => j.id === st.projectId); if (j && (j.kind !== st.kind || j.target !== st.target || j.siteId !== (st.kind === 'research' ? p.researchSiteId : p.siteId))) fail();
      keys.add(st.key); return { ...st };
    });
    for (const [id, amount] of layout(p).targets) for (let n = 1; n <= amount; n++) if (!keys.has(`build:${id}:${n}`)) fail();
    if (p.goalId === 'migration' && !keys.has(`load:${p.vesselId}:1`) || p.status === 'completed' && steps.some(st => !['done', 'met'].includes(st.status))) fail();
    let spent = 0;
    const receipts = p.receipts.map(r => {
      shape(r, ['stepKey', 'action', 'target', 'siteId', 'vesselId', 'projectId', 'cost', 'at']);
      if (!['build', 'research', 'fleet-load'].includes(r.action) || !at(s, r.siteId) || !finite(r.cost) || !finite(r.at, now(s)) || typeof r.stepKey !== 'string' || r.stepKey.length > 100 || r.projectId !== null && (typeof r.projectId !== 'string' || !/^p[1-9]\d*$/.test(r.projectId))) fail();
      if (r.action === 'build' && (!organ(r.target) || !/^build:[a-z_]+:([1-9]|1[0-2])$/.test(r.stepKey) || r.stepKey.split(':')[1] !== r.target || r.vesselId !== null || r.projectId === null) || r.action === 'research' && (!['rooting', 'mobility'].includes(r.target) || r.stepKey !== `research:${r.target}:1` || r.vesselId !== null || r.projectId === null) || r.action === 'fleet-load' && (!vesselById(s, r.vesselId) || r.stepKey !== `load:${r.vesselId}:1` || r.target !== r.vesselId || r.projectId !== null)) fail();
      spent += r.cost; return { ...r };
    });
    if (Math.abs(spent - p.spent) > EPS) fail();
    return { ...p, binding: p.binding ? { ...p.binding } : null, steps, receipts };
  });
  if (raw.selectedId !== null && !ids.has(raw.selectedId)) fail();
  const active = plans.filter(p => p.status === 'active'); if (new Set(active.map(p => p.siteId)).size !== active.length || new Set(active.filter(p => p.vesselId).map(p => p.vesselId)).size !== active.filter(p => p.vesselId).length) fail();
  return { version: 1, clock: raw.clock, serial: raw.serial, selectedId: raw.selectedId, plans };
}
