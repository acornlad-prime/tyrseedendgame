/** Bounded, deterministic patch simulation. Neighbors are aggregate material
 * pools, never agents or free food. The caller debits returned sourceKg once. */
export const HABITAT_PATCHES = Object.freeze(['shelter', 'brine', 'surface']);
const BASE = { shelter: { oxygen: .7, flow: .009, salt: .1, light: .15, share: 1 }, brine: { oxygen: .25, flow: .012, salt: .75, light: .3, share: .9 }, surface: { oxygen: 1, flow: .035, salt: .3, light: 1, share: 1.1 } };
const CAPS = { frozen: 0, cell: 1e-10, colony: .000002, habitat: .05, tissue: 80, emerged: 80 };
const COSTS = { frozen: 0, cell: 4e-12, colony: 5e-8, habitat: .001, tissue: 1, emerged: 1 };
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const sum = values => values.reduce((a, b) => a + b, 0);
const remaining = (cap, spent) => cap - spent <= cap * Number.EPSILON * 4 ? 0 : cap - spent;
const finite = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
export function createCellularHabitat() {
  return { version: 1, elapsed: 0, transportSupport: 1, directSourceKg: 0, neighborSourceKg: 0, digestedKg: 0, incorporatedKg: 0, tissueConsumedKg: 0, metabolicWasteKg: 0, otherWasteKg: 0, ecologicalWasteKg: 0, exportedWasteKg: 0,
    patches: Object.fromEntries(HABITAT_PATCHES.map(id => [id, { oxygen: BASE[id].oxygen, wasteKg: 0, trace: 0, directSourceKg: 0, sourceUsedKg: 0, pending: { foodKg: 0, oxygen: 0, wasteKg: 0, trace: 0 }, trends: { foodKgPerSecond: 0, oxygenPerSecond: 0, wasteKgPerSecond: 0, tracePerSecond: 0 }, preyKg: 0, competitorKg: 0, predatorKg: 0, threat: 0, identity: 'independent' }])) };
}
export const isReactiveCellular = m => m?.cellular?.version === 2 && !!m.cellular.habitat;
export function cellularHabitatConditions(m, id = m.cellular.patch) {
  const c = m.cellular, h = c.habitat, p = h.patches[id], base = BASE[id], cap = CAPS[m.stage];
  const wastePressure = clamp(p.wasteKg / Math.max(cap * .025, 1e-30));
  const oxygen = clamp(p.oxygen), salt = clamp(base.salt + (id === 'surface' ? .25 * p.trace : 0));
  return { oxygen, salt, light: base.light, wastePressure, threat: p.threat, trace: p.trace, trends: structuredClone(p.trends),
    accessibleKg: remaining(cap * base.share, p.directSourceKg + p.sourceUsedKg),
    transportMultiplier: c.geometry === 'branch' ? 1 + .2 * Math.max(0, h.patches[id === 'shelter' ? 'brine' : 'shelter'].oxygen - oxygen) : 1 };
}
/** A larger body reaches water it has not breathed yet. Food, waste and neighbors carry over. */
export function cellularHabitatFreshWater(m) {
  if (!isReactiveCellular(m)) return;
  for (const id of HABITAT_PATCHES) { const p = m.cellular.habitat.patches[id]; p.oxygen = Math.max(p.oxygen, BASE[id].oxygen); p.pending.oxygen = 0; }
}
export function cellularHabitatWaste(m, amount) {
  if (!isReactiveCellular(m) || !(amount > 0)) return;
  const h = m.cellular.habitat; h.otherWasteKg += amount; h.patches[m.cellular.patch].wasteKg += amount; h.patches[m.cellular.patch].pending.wasteKg += amount;
}
export function cellularHabitatFeed(m, taken, yieldFactor) {
  if (!isReactiveCellular(m) || !(taken > 0)) return;
  const c = m.cellular, h = c.habitat, p = h.patches[c.patch], cap = CAPS[m.stage];
  h.directSourceKg += taken; p.directSourceKg += taken; p.pending.foodKg += taken;
  const beforeOxygen = p.oxygen, beforeTrace = p.trace;
  const waste = taken * (1 - yieldFactor); h.metabolicWasteKg += waste; p.wasteKg += waste; p.pending.wasteKg += waste;
  p.oxygen = clamp(p.oxygen - taken / Math.max(cap, 1e-30) * (c.metabolism === 'ferment' ? .12 : c.metabolism === 'mixed' ? .12 + 13.88 * p.oxygen : 14));
  p.trace = clamp(p.trace + taken / Math.max(cap, 1e-30) * (c.geometry === 'branch' ? 42 : 28) * (c.metabolism === 'thermal' ? 1.8 : 1) * (['rest', 'conceal'].includes(m.economy?.allocation) ? .25 : 1));
  p.pending.oxygen += p.oxygen - beforeOxygen; p.pending.trace += p.trace - beforeTrace;
}
export function digestCellularNeighbor(m, limitKg, yieldFactor = .72) {
  if (!isReactiveCellular(m)) return { takenKg: 0, yield: yieldFactor };
  const c = m.cellular, h = c.habitat, p = h.patches[c.patch];
  const takenKg = Math.min(Math.max(0, limitKg), p.preyKg);
  p.preyKg -= takenKg; h.digestedKg += takenKg;
  const waste = takenKg * (1 - yieldFactor); h.metabolicWasteKg += waste; p.wasteKg += waste; p.pending.wasteKg += waste;
  const beforeTrace = p.trace; p.trace = clamp(p.trace + (takenKg > 0 ? .08 : 0)); p.pending.trace += p.trace - beforeTrace;
  return { takenKg, yield: yieldFactor };
}
export function incorporateCellularNeighbor(m) {
  if (!isReactiveCellular(m)) return 0;
  const h = m.cellular.habitat, p = h.patches[m.cellular.patch], amount = p.preyKg;
  // Recycled neighbor material becomes local detritus. The retained functional
  // structure is paid from the player's reserve, not minted a second time.
  p.preyKg = 0; p.identity = 'incorporated'; h.incorporatedKg += amount; p.wasteKg += amount; p.pending.wasteKg += amount;
  return amount;
}
function exchange(a, b, key, fraction) { const delta = (a[key] - b[key]) * fraction; a[key] -= delta; b[key] += delta; }
export function tickCellularHabitat(m, dt, availableSourceKg, damageCapKg = m.automaticGrowthKg || 0, modifiers = {}) {
  if (!isReactiveCellular(m) || !finite(dt) || dt === 0 || ['frozen', 'emerged'].includes(m.stage)) return { sourceKg: 0, tissueDamageKg: 0 };
  const c = m.cellular, h = c.habitat, cap = CAPS[m.stage]; let sourceKg = 0, tissueDamageKg = 0;
  // Closed-form bounded rates avoid huge-dt instability without per-cell work.
  const fraction = rate => -Math.expm1(-dt * rate);
  const transport = clamp(modifiers.transportSupport ?? 1, 0, 3), exposure = clamp(modifiers.exposureMultiplier ?? 1, 0, 3), sensing = clamp(modifiers.sensingMultiplier ?? 1, 0, 3);
  h.transportSupport = transport;
  const before = Object.fromEntries(HABITAT_PATCHES.map(id => { const p = h.patches[id]; return [id, { oxygen: p.oxygen - p.pending.oxygen, wasteKg: p.wasteKg - p.pending.wasteKg, trace: p.trace - p.pending.trace, sourceUsedKg: p.sourceUsedKg, foodKg: p.pending.foodKg }]; }));
  for (const id of HABITAT_PATCHES) {
    const p = h.patches[id], b = BASE[id];
    const contact = id === c.patch;
    // A still body lets the water move past it, so resting clears a patch quickly.
    const flow = b.flow * (contact && m.economy?.allocation === 'rest' ? 4 : 1) * (contact && c.metabolism === 'thermal' ? 2.2 : 1) * (contact ? c.geometry === 'cluster' ? .45 : c.geometry === 'branch' ? 1.3 : 1 : 1);
    p.oxygen += (b.oxygen - p.oxygen) * fraction(flow);
    const flushed = p.wasteKg * fraction(flow * .45); p.wasteKg -= flushed; h.exportedWasteKg += flushed;
    p.trace *= 1 - fraction(flow + (contact && m.economy?.allocation === 'sense' ? .04 * sensing : ['rest', 'conceal'].includes(m.economy?.allocation) && contact ? .04 : .003));
    // Populations colonize from this site's finite substrate, then reproduce.
    const budget = remaining(cap * b.share, p.directSourceKg + p.sourceUsedKg);
    const crowd = clamp((p.preyKg + p.competitorKg + p.predatorKg) / Math.max(cap * .06, 1e-30));
    const poison = clamp(p.wasteKg / Math.max(cap * .025, 1e-30));
    const preyDemand = p.identity === 'incorporated' ? 0 : (cap * .000012 + p.preyKg * .004) * (.3 + .7 * p.oxygen) * (1 - .7 * poison) * (c.encounters[id] === 'leave' ? 1.35 : 1);
    const competitorDemand = (cap * .000012 + p.competitorKg * .005) * (1 - .25 * poison) * (.8 + .2 * (1 - p.oxygen));
    const demand = preyDemand + competitorDemand;
    const uptake = Math.min(Math.max(0, availableSourceKg - sourceKg), budget, cap * .06 * fraction(demand / Math.max(cap * .06, 1e-30)) * (1 - crowd));
    const preyShare = demand > 0 ? .9 * preyDemand / demand : 0;
    p.preyKg += uptake * preyShare; p.competitorKg += uptake * (.9 - preyShare); p.predatorKg += uptake * .1;
    p.sourceUsedKg += uptake; h.neighborSourceKg += uptake; sourceKg += uptake;
    p.oxygen = clamp(p.oxygen - uptake / Math.max(cap, 1e-30) * 3);
    const decay = p.competitorKg * fraction(.00015);
    p.competitorKg -= decay; p.wasteKg += decay; h.ecologicalWasteKg += decay;
    const target = p.trace * (contact ? Math.min(1, exposure) : 1) * (id === 'surface' ? 1 : id === 'brine' ? .8 : .6);
    p.threat += (target - p.threat) * fraction(.012);
    const hunt = p.preyKg * fraction(.001 * p.threat);
    p.preyKg -= hunt; p.predatorKg += hunt * .8; p.wasteKg += hunt * .2; h.ecologicalWasteKg += hunt * .2;
    // Long warning before loss; clustering or shelter provides a safe retreat.
    if (contact && id !== 'shelter' && c.geometry !== 'cluster' && p.threat > .45) {
      const damage = Math.min(Math.max(0, damageCapKg - tissueDamageKg), p.predatorKg * fraction(.1), COSTS[m.stage] * fraction(.0004 * (p.threat - .45) * exposure));
      tissueDamageKg += damage; h.tissueConsumedKg += damage; p.predatorKg += damage * .8; p.wasteKg += damage * .2; h.ecologicalWasteKg += damage * .2;
    }
  }
  // Branches connect shelter to both outlying pockets. Transport has finite
  // capacity, shares useful oxygen, disperses waste, and spreads chemical traces.
  if (c.geometry === 'branch') for (const id of ['brine', 'surface']) {
    const a = h.patches.shelter, b = h.patches[id], f = fraction(.006 * transport) * .5;
    for (const key of ['oxygen', 'trace']) exchange(a, b, key, f);
    const transfer = Math.sign(a.wasteKg - b.wasteKg) * Math.min(Math.abs(a.wasteKg - b.wasteKg) * f, cap * .0001 * transport * dt);
    a.wasteKg -= transfer; b.wasteKg += transfer;
  }
  // Prey retreats, rather than becoming an endlessly repeatable reward.
  const local = h.patches[c.patch];
  if (local.identity === 'independent' && local.threat > .25 && c.patch !== 'shelter') {
    const retreat = local.preyKg * fraction(.003 * local.threat);
    local.preyKg -= retreat;
    if (h.patches.shelter.identity === 'independent') h.patches.shelter.preyKg += retreat;
    else { local.wasteKg += retreat; h.ecologicalWasteKg += retreat; }
  }
  for (const id of HABITAT_PATCHES) {
    const p = h.patches[id], b = before[id];
    p.trends = { foodKgPerSecond: -(b.foodKg + p.sourceUsedKg - b.sourceUsedKg) / dt || 0, oxygenPerSecond: (p.oxygen - b.oxygen) / dt, wasteKgPerSecond: (p.wasteKg - b.wasteKg) / dt, tracePerSecond: (p.trace - b.trace) / dt };
    p.pending = { foodKg: 0, oxygen: 0, wasteKg: 0, trace: 0 };
  }
  h.elapsed += dt;
  return { sourceKg, tissueDamageKg };
}
export function cellularHabitatView(m) {
  const c = m.cellular, h = c.habitat, p = h.patches[c.patch], cond = cellularHabitatConditions(m), warnings = [];
  if (p.oxygen < .4 && !['ferment','mixed'].includes(c.metabolism)) warnings.push('Feeding is using oxygen faster than it returns. Rest for free while the water recovers, or pay to ferment, branch, or move to flowing water.');
  if (cond.wastePressure > .2) warnings.push('Digestive waste is building up. Rest for free to reduce upkeep and pollution while flow clears the water; later move or connect branches. Fermentation leaves more waste.');
  if (p.threat > .25) warnings.push('Predators are following your feeding traces. Rest or sense for free to reduce the trail; compact tissue or sheltered water prevents tissue loss.');
  if (c.metabolism === 'mixed' && p.oxygen < .4) warnings.push('The reserve fermentation pathway is keeping this oxygen-poor pocket productive. More of each meal becomes waste until oxygen returns.');
  if (c.metabolism === 'thermal') warnings.push('Heat-producing tissue speeds feeding and water exchange, but burns 36% of intake and leaves a stronger trail. Switch metabolism if keeping this pocket concealed matters more.');
  if (cond.accessibleKg < CAPS[m.stage] * .15) warnings.push('This feeding pocket is running low. Its food does not refill when you move away. Compare remaining pockets before committing more tissue here.');
  return { ...cond, warnings, shiftText: warnings[0] || 'Feeding changes the water. Oxygen returns with flow; local food and neighboring populations are finite.',
    connections: c.geometry === 'branch' ? ['brine', 'surface'].map(id => ({ from: h.patches.shelter.wasteKg >= h.patches[id].wasteKg ? 'shelter' : id, to: h.patches.shelter.wasteKg >= h.patches[id].wasteKg ? id : 'shelter', capacityKgPerSecond: CAPS[m.stage] * .0001 * h.transportSupport, flowKgPerSecond: Math.min(CAPS[m.stage] * .0001 * h.transportSupport, Math.abs(h.patches.shelter.wasteKg - h.patches[id].wasteKg) * .003 * h.transportSupport), carries: ['oxygen', 'waste', 'chemical traces'] })) : [],
    transportCapacityPerSecond: c.geometry === 'branch' ? .006 : 0,
    neighbors: HABITAT_PATCHES.map(id => !m.surveyed ? { patch: id, known: false, status: 'Sense the nearby gradient to locate this population.' } : ({ patch: id, known: true, ...structuredClone(h.patches[id]), status: h.patches[id].identity === 'incorporated' ? 'Absorbed: no independent colony remains' : c.encounters[id] === 'leave' ? 'Left feeding: reproduces and competes for remaining food' : c.encounters[id] === 'digest' ? 'Survivors recover only from remaining local food' : 'Independent feeding population' })) };
}
export function restoreCellularHabitat(raw, m) {
  const fail = () => { throw Error('The reactive habitat material ledger is malformed.'); };
  const base = createCellularHabitat();
  const shape = (a, b) => a && Object.keys(a).length === Object.keys(b).length && Object.keys(b).every(k => Object.hasOwn(a, k));
  if (!shape(raw, base) || raw.version !== 1 || !shape(raw.patches, base.patches)) fail();
  for (const k of Object.keys(base).filter(k => !['version', 'patches'].includes(k))) if (!finite(raw[k])) fail();
  for (const id of HABITAT_PATCHES) {
    const p = raw.patches[id]; if (!shape(p, base.patches[id])) fail();
    for (const k of Object.keys(p).filter(k => !['identity', 'pending', 'trends'].includes(k))) if (!finite(p[k])) fail();
    for (const key of ['pending', 'trends']) if (!shape(p[key], base.patches[id][key]) || Object.values(p[key]).some(n => typeof n !== 'number' || !Number.isFinite(n))) fail();
    if (p.oxygen > 1 || p.trace > 1 || p.threat > 1 || !['independent', 'incorporated'].includes(p.identity) || p.identity === 'incorporated' && p.preyKg !== 0) fail();
    if ((m.cellular.encounters[id] === 'incorporate') !== (p.identity === 'incorporated')) fail();
  }
  const near = (a, b) => Math.abs(a - b) <= Math.max(a, b, 1e-30) * 1e-8;
  const ps = Object.values(raw.patches);
  if (raw.transportSupport > 3 || !near(sum(ps.map(p => p.directSourceKg)), raw.directSourceKg)) fail();
  for (const id of HABITAT_PATCHES) if (raw.patches[id].directSourceKg + raw.patches[id].sourceUsedKg > CAPS[m.stage] * BASE[id].share * (1+1e-9)) fail();
  if (!near(sum(ps.map(p => p.sourceUsedKg)), raw.neighborSourceKg)) fail();
  const pools = sum(ps.map(p => p.preyKg + p.competitorKg + p.predatorKg));
  if (!near(raw.neighborSourceKg + raw.tissueConsumedKg, pools + raw.digestedKg + raw.incorporatedKg + raw.ecologicalWasteKg)) fail();
  if (!near(sum(ps.map(p => p.wasteKg)) + raw.exportedWasteKg, raw.metabolicWasteKg + raw.otherWasteKg + raw.ecologicalWasteKg + raw.incorporatedKg)) fail();
  if (!near(m.gatheredKg, raw.directSourceKg + raw.digestedKg)) fail();
  return structuredClone(raw);
}
