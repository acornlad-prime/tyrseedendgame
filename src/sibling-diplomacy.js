import {distributedBodyOperatingCount} from './distributed-body.js';
import { inheritedSiblingEffects } from './sibling-plans.js';
import { BLOCS } from './world-content.js';
import { groupsAvailable, moveGroupForActor, reserveForceGroups, releaseForceGroups, reservedForceStatus } from './forces.js';
import { groupUpkeep } from './adaptations.js';

const at = (s, id) => s.sites.find(x => x.id === id);
const find = (xs, id) => xs.find(x => x.id === id);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const live = a => ['negotiating', 'active', 'suspended'].includes(a.status);
const note = (s, api, text, tone = 'normal') => api.note?.(s, text, tone);
export const SIBLING_ACCORD = Object.freeze({ siblingCost: 60, institutionCost: 40, duration: 60, energy: 2, service: 1, paymentRate: .01, industryBonus: .12 });
export function createSiblingDiplomacy() { return { serial: 0, cooldown: 20, relations: Object.fromEntries(BLOCS.map(b => [b.id, 0])), agreements: [] }; }
const all = s => s.sibling?.diplomacy?.agreements || [];
const owns = (s, source) => !!source && !s.sibling.fused && source.owner === 'sibling' && !source.owned && s.sibling.holdings.includes(source.id);
const endpoint = (s, a) => { const site = at(s, a.targetId); return site && site.owner === a.actorId && !site.owned && site.industry > 0 && site.administration !== 'rule'; };
const pending = s => all(s).find(a => a.status === 'negotiating');
export function siblingAccordDemand(s, siteId) { return all(s).filter(a => ['active', 'suspended'].includes(a.status) && a.sourceId === siteId && owns(s, at(s, a.sourceId)) && endpoint(s, a)).length * SIBLING_ACCORD.service; }
export function siblingAccordWorking(s, siteId) { return pending(s)?.sourceId === siteId; }
export function siblingInstitutionEffects(s, site) {
  const id = typeof site === 'string' ? site : site?.id;
  const bonus = all(s).filter(a => a.targetId === id && a.status === 'active' && a.effective && owns(s, at(s, a.sourceId)) && endpoint(s, a) && reservedForceStatus(s, a.reservationId).ready && s.forces.groups.some(g => g.id === a.envoyId && g.actorId === 'sibling' && g.readiness >= .35)).reduce(n => n + SIBLING_ACCORD.industryBonus, 0);
  return { industryMultiplier: 1 + bonus + inheritedSiblingEffects(s,id) };
}
function end(s, a, api, reason, destroyed = false) {
  if (!live(a)) return;
  const remaining = destroyed ? 0 : Math.max(0, 1 - a.progress / SIBLING_ACCORD.duration), source = at(s, a.sourceId), bank = s.campaign.factions[a.actorId];
  a.paid.siblingRefund = owns(s, source) ? a.paid.sibling * remaining : 0;
  a.paid.institutionRefund = a.paid.institution * remaining;
  a.paid.siblingLost = a.paid.sibling - a.paid.siblingRefund; a.paid.institutionLost = a.paid.institution - a.paid.institutionRefund;
  if (a.paid.siblingRefund) source.biomass += a.paid.siblingRefund;
  s.sibling.spent = Math.max(0, s.sibling.spent - a.paid.siblingRefund); s.sibling.lost += a.paid.siblingLost;
  bank.biomass += a.paid.institutionRefund; bank.spent = Math.max(0, bank.spent - a.paid.institutionRefund); bank.lost += a.paid.institutionLost;
  releaseForceGroups(s, a.reservationId); a.status = 'ended'; a.endedAt = s.elapsed; a.effective = false; a.reason = reason;
  s.sibling.diplomacy.cooldown = 60;
  note(s, api, `Bracken’s accord with ${find(BLOCS, a.actorId).name} ends: ${reason} Unworked contributions return only to their actual owners.`, 'warning');
}
export function endSiblingAccords(s, api = {}, sourceId = null, destroyed = false) { for (const a of all(s)) if (live(a) && (!sourceId || a.sourceId === sourceId || a.targetId === sourceId)) end(s, a, api, destroyed ? 'Its physical support was lost.' : 'The independent relationship has ended.', destroyed); }
export function planSiblingDiplomacy(s, api = {}) {
  const m = s.sibling.diplomacy;
  if (m.cooldown || pending(s) || s.sibling.project || ['travel','claiming'].includes(s.sibling.rivalry?.plan?.status) || !s.sibling.discoveries.includes('language')) return false;
  for (const sourceId of s.sibling.holdings) {
    const source = at(s, sourceId); if (!owns(s, source) || !distributedBodyOperatingCount(s,source,'cortex') || source.biomass < SIBLING_ACCORD.siblingCost + 60) continue;
    for (const targetId of source.neighbors) {
      const target = at(s, targetId), actorId = target?.owner, bank = s.campaign.factions[actorId];
      if (!bank || !endpoint(s, { targetId, actorId }) || (target.act || 1) > s.campaign.act || m.relations[actorId] < 0 || bank.biomass < SIBLING_ACCORD.institutionCost + 40 || all(s).some(a => live(a) && a.actorId === actorId)) continue;
      const envoy = groupsAvailable(s, 'sibling', 'envoy', targetId).find(g => g.readiness >= .35);
      if (!envoy) {
        const atHome = groupsAvailable(s, 'sibling', 'envoy', sourceId).find(g => g.readiness >= .35);
        if (atHome && moveGroupForActor(s, 'sibling', atHome.id, targetId, api).ok) { m.cooldown = 5; return true; }
        continue;
      }
      const id = `accord-${m.serial + 1}`, reserved = reserveForceGroups(s, { kind: 'sibling-diplomacy', jobId: id, siteId: targetId, groupIds: [envoy.id] });
      if (!reserved.ok) continue;
      source.biomass -= SIBLING_ACCORD.siblingCost; s.sibling.spent += SIBLING_ACCORD.siblingCost;
      bank.biomass -= SIBLING_ACCORD.institutionCost; bank.spent += SIBLING_ACCORD.institutionCost; m.serial++;
      const a = { id, actorId, sourceId, targetId, envoyId: envoy.id, reservationId: reserved.reservationId, status: 'negotiating', progress: 0, startedAt: s.elapsed, endedAt: null, paid: { sibling: 60, institution: 40, siblingRefund: 0, institutionRefund: 0, siblingLost: 0, institutionLost: 0 }, transferred: 0, uptime: 0, arrears: 0, effective: false, reason: '' };
      m.agreements.push(a);
      while (m.agreements.length > 24) { const i = m.agreements.findIndex(a => a.status === 'ended'); if (i < 0) break; m.agreements.splice(i, 1); }
      note(s, api, `Bracken and ${find(BLOCS, actorId).name} independently commit 60 local and 40 institutional biomass to a border-service accord between ${source.name} and ${target.name}. Their relationship does not grant you access.`, 'story'); return true;
    }
  }
  return false;
}
export function siblingDiplomacyTick(s, rates, dt, api = {}) {
  const m = s.sibling.diplomacy; m.cooldown = Math.max(0, m.cooldown - dt);
  for (const a of [...all(s)].filter(live)) {
    const source = at(s, a.sourceId), bank = s.campaign.factions[a.actorId], status = reservedForceStatus(s, a.reservationId), envoy = s.forces.groups.find(g => g.id === a.envoyId);
    if (!owns(s, source) || !endpoint(s, a) || !status.ok || !envoy || envoy.actorId !== 'sibling' || envoy.location.kind !== 'site' || envoy.location.siteId !== a.targetId) { end(s, a, api, 'A named source, civic endpoint, or assigned envoy is no longer available.'); continue; }
    // Provision travels only over this paid adjacent service link; it is neither
    // another treasury nor a claim on the institution's material reserves.
    const provision = Math.min(source.biomass, Math.max(0, groupUpkeep(envoy) * .01 * dt - envoy.biomass)); source.biomass -= provision; envoy.biomass += provision;
    if (a.status === 'negotiating') {
      a.progress = Math.min(60, a.progress + dt * (rates[a.sourceId]?.projectFactor || 0));
      a.reason = a.progress < 60 && (rates[a.sourceId]?.projectFactor || 0) < .999 ? 'Negotiation waits for Bracken’s actual local energy.' : '';
      if (a.progress >= 60) { a.status = 'active'; m.relations[a.actorId] = clamp(m.relations[a.actorId] + 10, -100, 100); note(s, api, `Bracken’s accord with ${find(BLOCS, a.actorId).name} enters service. It commits one source energy, adds 12% to that institution’s existing industrial output at ${at(s, a.targetId).name}, and pays 0.01 biomass/s from its bank to the named sibling root.`, 'story'); }
      continue;
    }
    const service = (rates[a.sourceId]?.serviceFactor || 0) >= .999 && envoy.readiness >= .35, demand = service ? .01 * dt : 0, paid = Math.min(bank.biomass, demand);
    bank.biomass -= paid; bank.spent += paid; source.biomass += paid; s.sibling.earned += paid; a.transferred += paid;
    a.effective = service && paid + 1e-9 >= demand;
    a.status = a.effective ? 'active' : 'suspended'; a.arrears = a.effective ? 0 : a.arrears + dt;
    a.reason = a.effective ? '' : !service ? 'The local service or envoy cannot sustain the accord.' : 'The institution cannot pay from its own bank.';
    if (a.effective) { a.uptime += dt; m.relations[a.actorId] = clamp(m.relations[a.actorId] + .004 * dt, -100, 100); }
    else m.relations[a.actorId] = clamp(m.relations[a.actorId] - .02 * dt, -100, 100);
    if (a.arrears >= 60 || m.relations[a.actorId] < -20) end(s, a, api, a.reason || 'Its independent counterpart refuses continuation.');
  }
}
export function siblingDiplomacyView(s) {
  return { relations: BLOCS.map(b => ({ actorId: b.id, name: b.name, relation: s.sibling.diplomacy.relations[b.id] })), agreements: all(s).map(a => ({ ...structuredClone(a), name: find(BLOCS, a.actorId).name, sourceName: at(s, a.sourceId).name, targetName: at(s, a.targetId).name, ...SIBLING_ACCORD })) };
}
export function restoreSiblingDiplomacy(raw, s, legacy = false) {
  if (legacy) return createSiblingDiplomacy();
  const fail = () => { throw new Error('Bracken’s independent diplomatic memory is malformed.'); };
  const shape = (x, keys) => { if (!x || typeof x !== 'object' || Array.isArray(x) || ![Object.prototype, null].includes(Object.getPrototypeOf(x)) || Object.keys(x).length !== keys.length || keys.some(k => !Object.hasOwn(x, k))) fail(); };
  const num = (v, lo = 0, hi = 1e12) => { if (!Number.isFinite(v) || typeof v !== 'number' || v < lo || v > hi) fail(); return v; };
  const text = v => { if (typeof v !== 'string' || !v || v.length > 100) fail(); return v; };
  shape(raw, ['serial', 'cooldown', 'relations', 'agreements']); num(raw.serial); if (!Number.isSafeInteger(raw.serial)) fail(); num(raw.cooldown, 0, 60);
  shape(raw.relations, BLOCS.map(b => b.id)); for (const b of BLOCS) num(raw.relations[b.id], -100, 100);
  if (!Array.isArray(raw.agreements) || raw.agreements.length > 32) fail(); const ids = new Set(), active = new Set();
  for (const a of raw.agreements) {
    shape(a, ['id', 'actorId', 'sourceId', 'targetId', 'envoyId', 'reservationId', 'status', 'progress', 'startedAt', 'endedAt', 'paid', 'transferred', 'uptime', 'arrears', 'effective', 'reason']);
    if (!/^accord-[1-9]\d*$/.test(a.id) || Number(a.id.slice(7)) > raw.serial || ids.has(a.id) || !BLOCS.some(b => b.id === a.actorId)) fail(); ids.add(a.id);
    if (!at(s, a.sourceId)?.neighbors.includes(a.targetId) || !at(s, a.targetId) || !['negotiating', 'active', 'suspended', 'ended'].includes(a.status)) fail();
    text(a.envoyId); text(a.reservationId); if (!/^g[1-9]\d*$/.test(a.envoyId) || !/^q[1-9]\d*$/.test(a.reservationId)) fail(); num(a.progress, 0, 60); num(a.startedAt, 0, s.elapsed); if (a.endedAt !== null) num(a.endedAt, a.startedAt, s.elapsed);
    if ((a.status === 'ended') !== (a.endedAt !== null) || a.progress > s.elapsed - a.startedAt + 1e-6 || a.status === 'negotiating' && a.progress >= 60 || ['active', 'suspended'].includes(a.status) && a.progress !== 60) fail();
    shape(a.paid, ['sibling', 'institution', 'siblingRefund', 'institutionRefund', 'siblingLost', 'institutionLost']);
    if (a.paid.sibling !== 60 || a.paid.institution !== 40) fail();
    for (const side of ['sibling', 'institution']) { num(a.paid[`${side}Refund`], 0, a.paid[side]); num(a.paid[`${side}Lost`], 0, a.paid[side]); if (live(a) ? a.paid[`${side}Refund`] || a.paid[`${side}Lost`] : Math.abs(a.paid[`${side}Refund`] + a.paid[`${side}Lost`] - a.paid[side]) > 1e-6 || a.paid[`${side}Refund`] > a.paid[side] * (1 - a.progress / 60) + 1e-6) fail(); }
    num(a.transferred); num(a.uptime, 0, s.elapsed - a.startedAt); num(a.arrears, 0, 60); if (typeof a.effective !== 'boolean' || typeof a.reason !== 'string' || a.reason.length > 500 || a.effective && a.status !== 'active' || a.transferred + 1e-6 < a.uptime * .01) fail();
    if (live(a)) { if (active.has(a.actorId)) fail(); active.add(a.actorId); }
  }
  if (raw.agreements.filter(a => a.status === 'negotiating').length > 1) fail();
  return structuredClone(raw);
}
export function validateSiblingForceLinks(s) {
  for (const a of all(s)) if (Number(a.envoyId.slice(1)) > s.forces.serial || Number(a.reservationId.slice(1)) > s.forces.serial) throw new Error('Bracken’s diplomatic record invents a physical identity.');
  for (const a of all(s).filter(live)) {
    const r = s.forces?.reservations?.find(r => r.id === a.reservationId), g = s.forces?.groups?.find(g => g.id === a.envoyId);
    if (!r || r.kind !== 'sibling-diplomacy' || r.jobId !== a.id || r.siteId !== a.targetId || r.groupIds.length !== 1 || r.groupIds[0] !== a.envoyId || g && (g.actorId !== 'sibling' || g.formId !== 'envoy')) throw new Error('Bracken’s accord is not bound to its actual envoy.');
  }
  for (const r of s.forces?.reservations || []) if (r.kind === 'sibling-diplomacy' && !all(s).some(a => live(a) && a.reservationId === r.id && a.id === r.jobId)) throw new Error('An independent diplomatic reservation has no live agreement.');
}
