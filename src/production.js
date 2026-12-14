import { distributedBodyOperatingCount } from './distributed-body.js';
import { CREATURES as BASE_CREATURES } from './content.js';
import { LATE_CREATURES } from './late-content.js';
import { territorialAccess, centralAuthorityReason, agreementAccess } from './governance.js';

const FORMS = [...BASE_CREATURES, ...LATE_CREATURES];
const formAt = id => FORMS.find(form => form.id === id);
const siteAt = (s, id) => s.sites.find(site => site.id === id);
const EPS = 1e-8;
export const PRODUCTION_INTERVAL = 5;
export const PRODUCTION_LIMIT = 32;
export const PRODUCTION_MAX_DESIRED = 12;
export const PRODUCTION_MAX_RESERVE = 1e9;
const good = (message = '') => ({ ok: true, message });
const bad = message => ({ ok: false, message });
const desiredValid = n => Number.isInteger(n) && n >= 0 && n <= PRODUCTION_MAX_DESIRED;
const reserveValid = n => Number.isFinite(n) && n >= 0 && n <= PRODUCTION_MAX_RESERVE;
const hasNursery = (s, site) => ['nursery', 'mobile_nursery', 'void_nursery'].some(id => distributedBodyOperatingCount(s, site, id) > 0);

export function createProduction() { return { version: 1, clock: 0, serial: 0, orders: [] }; }

function siteReason(s, site, api = {}) {
  if (!site?.owned || site.owner === 'sibling') return 'Choose a living nursery under your control.';
  const authority = centralAuthorityReason(s, site) || api.authorityReason?.(s, site);
  if (authority) return authority;
  if (site.owner && s.campaign.factions?.[site.owner] && site.administration !== 'rule' && !territorialAccess(s,site)) return 'Restore this institution’s access agreement before using your local nursery.';
  if (!hasNursery(s, site)) return 'Grow or wake a nursery at this site first.';
  return '';
}

function localCounts(s, formId, siteId) {
  const stationed = (s.forces?.groups || []).filter(group => group.actorId === 'player' && group.formId === formId && group.location.kind === 'site' && group.location.siteId === siteId).reduce((n, group) => n + group.capital.length, 0);
  // Ordinary paid projects each produce exactly one body. Other actors and
  // uncommitted placeholders cannot satisfy the local standing order.
  const pending = (s.projects || []).filter(project => project.kind === 'creature' && project.target === formId && project.siteId === siteId && (!project.actorId || project.actorId === 'player') && Number.isFinite(project.cost) && project.cost > 0).length;
  return { stationed, pending };
}

/**
 * creatureQuote(s, formId, siteId) must return {cost, disabledReason}, using the
 * exact ordinary creature-action requirements (including global caps and slots).
 * growCreature(s, formId, siteId) must execute that same paid action and return
 * its {ok,message} result. It owns payment, project creation and bookkeeping.
 * authorityReason(s, site) is optional additional protection for local command.
 * Neither quote nor view may mutate the simulation.
 */
function quote(s, formId, siteId, api = {}) {
  const definition = formAt(formId);
  const result = api.creatureQuote?.(s, formId, siteId);
  if (!result || !Number.isFinite(result.cost) || result.cost <= 0 || typeof result.disabledReason !== 'string') return { cost: definition?.cost || 0, disabledReason: 'Growth is unavailable at this nursery.' };
  return { cost: result.cost, disabledReason: result.disabledReason };
}

function orderView(s, order, api) {
  const site = siteAt(s, order.siteId), definition = formAt(order.formId), counts = localCounts(s, order.formId, order.siteId);
  const currentQuote = quote(s, order.formId, order.siteId, api), need = Math.max(0, order.desired - counts.stationed - counts.pending);
  const locationReason = siteReason(s, site, api);
  const reserveReason = site && site.biomass - currentQuote.cost + EPS < order.reserve ? `This site needs ${currentQuote.cost + order.reserve} biomass: ${currentQuote.cost} for the next body and ${order.reserve} to keep aside. It has ${Math.floor(site.biomass)}.` : '';
  const disabledReason = !order.enabled ? 'This standing order is disabled.' : locationReason || (!need ? 'Enough bodies are stationed here or already growing.' : currentQuote.disabledReason || reserveReason);
  return { ...order, siteName: site?.name || order.siteId, name: definition?.name || order.formId, ...counts, need, cost: currentQuote.cost, attention: definition?.attention || 1, energy: definition?.energy || 0, biomass: site?.biomass || 0, disabledReason, ordinaryReason: currentQuote.disabledReason, reserveReason, status: !order.enabled ? 'disabled' : locationReason ? 'blocked' : !need ? 'met' : disabledReason ? 'blocked' : 'ready' };
}

export function productionAction(s, action, p = {}, api = {}) {
  if (!['production-add', 'production-update', 'production-toggle', 'production-move', 'production-remove'].includes(action)) return null;
  const state = s.production;
  if (!state) return bad('Standing production is unavailable.');
  if (action === 'production-add') {
    if (state.orders.length >= PRODUCTION_LIMIT || state.serial >= 1e9) return bad('The standing-order list has reached its supported capacity.');
    const definition = formAt(p.formId), site = siteAt(s, p.siteId);
    if (!definition) return bad('Choose a known creature role.');
    const reason = siteReason(s, site, api); if (reason) return bad(reason);
    if (state.orders.some(order => order.siteId === p.siteId && order.formId === p.formId)) return bad('This nursery already has an order for that role. Change its target instead.');
    if (!desiredValid(p.desired)) return bad('Choose a whole local target from 0 to 12 bodies.');
    if (!reserveValid(p.reserve)) return bad('Choose a finite local biomass reserve from 0 to 1,000,000,000.');
    if (p.enabled !== undefined && typeof p.enabled !== 'boolean') return bad('Choose whether this standing order is enabled.');
    state.orders.push({ id: `production-${++state.serial}`, siteId: site.id, formId: definition.id, desired: p.desired, reserve: p.reserve, enabled: p.enabled ?? true });
    return good('Standing order saved. New bodies will use this nursery’s biomass, attention and power.');
  }
  const index = state.orders.findIndex(order => order.id === p.id), order = state.orders[index];
  if (!order) return bad('Choose an existing standing order.');
  if (action === 'production-update') {
    const desired = p.desired === undefined ? order.desired : p.desired, reserve = p.reserve === undefined ? order.reserve : p.reserve;
    if (!desiredValid(desired)) return bad('Choose a whole local target from 0 to 12 bodies.');
    if (!reserveValid(reserve)) return bad('Choose a finite local biomass reserve from 0 to 1,000,000,000.');
    order.desired = desired; order.reserve = reserve;
    return good('Target updated. Bodies already growing will continue.');
  }
  if (action === 'production-toggle') {
    if (p.enabled !== undefined && typeof p.enabled !== 'boolean') return bad('Choose whether this standing order is enabled.');
    order.enabled = p.enabled ?? !order.enabled;
    return good(order.enabled ? 'Standing production enabled.' : 'Standing production disabled. Already-paid projects continue.');
  }
  if (action === 'production-remove') {
    state.orders.splice(index, 1);
    return good('Order removed. Bodies already growing will continue.');
  }
  if (!['up', 'down'].includes(p.direction)) return bad('Choose an earlier or later production priority.');
  const next = index + (p.direction === 'up' ? -1 : 1);
  if (next < 0 || next >= state.orders.length) return bad('That order is already at the edge of the priority list.');
  [state.orders[index], state.orders[next]] = [state.orders[next], state.orders[index]];
  return good('Standing orders will be checked in the new priority order.');
}

/** One bounded pass per simulation cadence. Large dt never creates a catch-up buying loop. */
export function productionTick(s, dt, api = {}) {
  const state = s.production;
  if (!state || s.paused || s.event || s.ending || !Number.isFinite(dt) || dt <= 0) return;
  state.clock += dt;
  if (state.clock + EPS < PRODUCTION_INTERVAL) return;
  state.clock = Math.max(0, state.clock % PRODUCTION_INTERVAL);
  if (state.clock + EPS >= PRODUCTION_INTERVAL) state.clock = 0;
  if (typeof api.growCreature !== 'function') return;
  for (const order of state.orders) {
    if (!order.enabled) continue;
    const view = orderView(s, order, api);
    if (view.disabledReason) continue;
    // Re-evaluate every order against reserves and slots left by earlier orders.
    // Do not touch project completion, capital, attention, power or other minds.
    api.growCreature(s, order.formId, order.siteId);
  }
}

export function productionView(s, api = {}) {
  const state = s.production || createProduction();
  const sites = s.sites.filter(site => site.owned && hasNursery(s, site) && !siteReason(s, site, api)).map(site => ({ id: site.id, name: site.name, biomass: site.biomass }));
  return {
    interval: PRODUCTION_INTERVAL, limit: PRODUCTION_LIMIT, maxDesired: PRODUCTION_MAX_DESIRED, maxReserve: PRODUCTION_MAX_RESERVE,
    orders: state.orders.map((order, index) => ({ ...orderView(s, order, api), first: index === 0, last: index === state.orders.length - 1 })),
    sites,
    forms: FORMS.filter(form => (form.act || 1) <= s.campaign.act).map(form => ({ id: form.id, name: form.name, cost: form.cost, attention: form.attention, energy: form.energy })),
    options: sites.flatMap(site => FORMS.filter(form => (form.act || 1) <= s.campaign.act).map(form => ({ siteId: site.id, formId: form.id, ...localCounts(s, form.id, site.id), ...quote(s, form.id, site.id, api), existing: state.orders.some(order => order.siteId === site.id && order.formId === form.id) }))),
    addReason: state.orders.length >= PRODUCTION_LIMIT || state.serial >= 1e9 ? 'The standing-order list has reached its supported capacity.' : !sites.length ? 'Grow a nursery at a location under your own command first.' : '',
  };
}

/** Native saves rebuild explicit configuration only; migration never starts work. */
export function restoreProduction(raw, s, legacy = false) {
  if (legacy) return createProduction();
  const fail = () => { throw new Error('The standing production orders are malformed.'); };
  const shape = (value, keys) => { if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value)) || Object.keys(value).length !== keys.length || keys.some(key => !Object.hasOwn(value, key))) fail(); };
  shape(raw, ['version', 'clock', 'serial', 'orders']);
  if (raw.version !== 1 || !Number.isFinite(raw.clock) || raw.clock < 0 || raw.clock >= PRODUCTION_INTERVAL || !Number.isInteger(raw.serial) || raw.serial < 0 || raw.serial > 1e9 || !Array.isArray(raw.orders) || raw.orders.length > PRODUCTION_LIMIT) fail();
  const result = createProduction(), ids = new Set(), pairs = new Set();
  result.clock = raw.clock; result.serial = raw.serial;
  result.orders = raw.orders.map(order => {
    shape(order, ['id', 'siteId', 'formId', 'desired', 'reserve', 'enabled']);
    if (typeof order.id !== 'string' || !/^production-[1-9]\d*$/.test(order.id) || Number(order.id.slice(11)) > raw.serial || ids.has(order.id) || !siteAt(s, order.siteId) || !formAt(order.formId) || !desiredValid(order.desired) || !reserveValid(order.reserve) || typeof order.enabled !== 'boolean') fail();
    const pair = `${order.siteId}:${order.formId}`; if (pairs.has(pair)) fail();
    ids.add(order.id); pairs.add(pair);
    return { id: order.id, siteId: order.siteId, formId: order.formId, desired: order.desired, reserve: order.reserve, enabled: order.enabled };
  });
  return result;
}
