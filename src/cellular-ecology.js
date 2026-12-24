import { ECOLOGICAL_FORMS, restorePredation } from './cellular-predation.js';
import { createCellularHabitat, isReactiveCellular, cellularHabitatConditions, cellularHabitatView, restoreCellularHabitat } from './cellular-habitat.js';
export { cellularHabitatFeed, cellularHabitatWaste, cellularHabitatFreshWater, tickCellularHabitat, digestCellularNeighbor, incorporateCellularNeighbor } from './cellular-habitat.js';
/** Aggregate patch ecology. All edible material is a bounded claim on the site's
 * existing feedstock, never a second inventory or a source of free biomass. */
export const CELL_METABOLISMS = Object.freeze({
  aerobic: { name: 'Oxygen-efficient surface', description: 'Fast oxygen-rich feeding; struggles in stagnant water.', yield: 1, upkeep: .005 },
  ferment: { name: 'Low-oxygen digestion', description: 'Feeds in stagnant water; 28% of consumed material becomes waste.', yield: .72, upkeep: .006 },
  photo: { name: 'Light-assisted metabolism', description: 'Light offsets energy demand, not food. Requires visible-film growth.', yield: .92, upkeep: .0075 },
  mixed: { name: 'Reserve fermentation pathway', description: 'Maintain both oxygen-fed and fermenting tissue. Automatically keeps feeding when oxygen falls; extra upkeep and lower peak intake pay for that resilience.', yield: .72, upkeep: .008 },
  thermal: { name: 'Heat-producing tissue', description: 'Burn more food and energy to speed feeding and local water exchange. Only 64% of intake is retained; warm runoff leaves a stronger trail.', yield: .64, upkeep: .011 },
});
export const CELL_GEOMETRIES = Object.freeze({
  film: { name: 'Thin film', description: 'Broad oxygen and light access, vulnerable to salty drying.', intake: 1.15, upkeep: 1 },
  cluster: { name: 'Compact cluster', description: 'Protected from salt and drying, but less feeding surface.', intake: .8, upkeep: .6 },
  branch: { name: 'Branching colony', description: 'Reaches more food, with greater structural upkeep.', intake: 1.3, upkeep: 2 },
});
export const CELL_PATCHES = Object.freeze([
  { id: 'shelter', name: 'Sheltered meltwater pocket', oxygen: .7, salt: .1, light: .15, share: 1, adaptation: 'membrane' },
  { id: 'brine', name: 'Brine channel', oxygen: .25, salt: .75, light: .3, share: .9, adaptation: 'ferment' },
  { id: 'surface', name: 'Lit runoff surface', oxygen: 1, salt: .3, light: 1, share: 1.1, adaptation: 'photo' },
]);
const caps = { frozen: 0, cell: 1e-10, colony: .000002, habitat: .05, tissue: 80, emerged: 80 };
const costs = { frozen: 0, cell: 4e-12, colony: 5e-8, habitat: .001, tissue: 1, emerged: 1 };
const finite = x => typeof x === 'number' && Number.isFinite(x) && x >= 0;
export function createCellularEcology(options = {}) { const c = { version: 1, actions: [], feedstockDebtKg: 0, patch: 'shelter', metabolism: 'aerobic', geometry: 'film', consumed: { shelter: 0, brine: 0, surface: 0 }, encounter: 'available', encounters: { shelter: 'available', brine: 'available', surface: 'available' }, adaptation: null, adaptedMassKg: 0, structuralMassKg: 0, wasteKg: 0, spentKg: 0, shift: 0 }; if (options.reactive) { c.version = 2; c.habitat = createCellularHabitat(); } return c; }
/** Functional affordances are derived from paid choices, never a new inventory. */
export function cellularCapabilities(m) {
  const c = m.cellular;
  if (!c) return [];
  const result = [];
  if (['ferment','mixed'].includes(c.metabolism)) result.push({id:'low-oxygen',name:'Low-oxygen feeding',effect:'Continue extracting food in stagnant pockets without relying entirely on oxygen.'});
  if (c.metabolism === 'thermal') result.push({id:'heat',name:'Warm-water exchange',effect:'Local flow clears waste and replenishes oxygen 2.2 times as quickly; feeding costs more fuel and leaves a stronger thermal and chemical trail.'});
  if (c.adaptation === 'membrane') result.push({id:'cold-protection',name:'Retained protective membrane',effect:'Resist salty exposed water and carry a protective tissue template into cold routes after emergence.'});
  if (c.adaptation === 'ferment') result.push({id:'detritus-digestion',name:'Retained digestive structure',effect:'Retain 82% rather than 72% of the fermented portion of a meal; the digestive template can process poor-quality detritus after emergence.'});
  if (c.adaptation === 'photo' || c.metabolism === 'photo') result.push({id:'light-assistance',name:'Light-assisted energy',effect:'Use available light to reduce local energy demand. Darkness removes the saving; light never creates food.'});
  if (c.geometry === 'branch') result.push({id:'linked-pockets',name:'Connected water pockets',effect:'Move oxygen, waste, and traces between pockets. Transport tissue limits the useful exchange.'});
  return result;
}
export const cellularCost = (m, kind) => costs[m.stage] * ({ move: .02, metabolism: .03, geometry: .03, incorporate: .12 }[kind] || 0);
export function cellularRates(m, feedstock, referenceConditions = null) {
  const c = m.cellular, p = CELL_PATCHES.find(p => p.id === c.patch), g = CELL_GEOMETRIES[c.geometry], met = CELL_METABOLISMS[c.metabolism];
  // Shifts change conditions, not inventories. A compact body or relocation can
  // answer drying; fermentation or a surface can answer oxygen depletion.
  const dynamic = isReactiveCellular(m) ? cellularHabitatConditions(m) : null;
  const oxygen = referenceConditions?.oxygen ?? (dynamic ? dynamic.oxygen : Math.max(.1, p.oxygen - (c.shift >= 1 && p.id === 'shelter' ? .45 : 0)));
  const salt = dynamic ? dynamic.salt : Math.min(1, p.salt + (c.shift >= 2 && p.id !== 'shelter' ? .3 : 0));
  const oxygenFactor = c.metabolism === 'ferment' ? .9 : c.metabolism === 'mixed' ? .8 + .15 * oxygen : (.35 + .65 * oxygen) * (c.metabolism === 'thermal' ? 1.35 : 1);
  const fermentedYield = c.adaptation === 'ferment' ? .82 : .72;
  const foodYield = c.metabolism === 'mixed' ? fermentedYield + (1 - fermentedYield) * oxygen : c.metabolism === 'ferment' ? fermentedYield : met.yield;
  const saltFactor = c.geometry === 'cluster' || c.adaptation === 'membrane' ? 1 - salt * .1 : 1 - salt * .65;
  const adapted = 1;
  const wasteFactor=1-.65*(referenceConditions?.wastePressure ?? dynamic?.wastePressure ?? 0), transportFactor=dynamic?.transportMultiplier ?? 1;
  const renewable = c.encounters[c.patch] === 'leave' ? dynamic ? 1 + .1 * Math.min(1, c.habitat.patches[c.patch].preyKg / Math.max(caps[m.stage] * .0001, 1e-30)) : 1.1 : 1; // improved access rate, not created material
  const accessibleKg = Math.max(0, Math.min(Math.max(0,feedstock-c.feedstockDebtKg), dynamic ? dynamic.accessibleKg : caps[m.stage] * p.share - c.consumed[p.id]));
  const mass = m.seedLivingMassKg + m.investedLivingMassKg + c.structuralMassKg;
  return { accessibleKg, intakeMultiplier: g.intake * oxygenFactor * saltFactor * adapted * renewable * (wasteFactor * transportFactor),
    factors:{geometry:g.intake,oxygen:oxygenFactor,salt:saltFactor,neighborAccess:renewable,waste:wasteFactor,transport:transportFactor},
    yield: foodYield, upkeepKgPerSecond: m.stage === 'emerged' ? 0 : Math.min(mass, costs[m.stage]) * met.upkeep * g.upkeep,
    energyMultiplier: (c.metabolism === 'thermal' ? 1.45 : c.metabolism === 'mixed' ? 1.12 : 1) - (c.metabolism === 'photo' ? .3 * p.light : 0) - (c.adaptation === 'photo' ? .1 * p.light : 0), traceMultiplier: c.metabolism === 'thermal' ? 1.8 : 1, oxygen, salt, light: p.light, ...(dynamic ? { wastePressure: dynamic.wastePressure, threat: dynamic.threat } : {}) };
}
export function cellularView(m, feedstock, reserve) {
  const c = m.cellular; if (!c) return null;
  const locked = m.stage === 'frozen' || m.stage === 'emerged';
  // Leaving an exhausted patch takes whatever is stored: hunger must never trap a body beside untouched food.
  const moveCost = !locked && cellularRates(m,feedstock).accessibleKg <= cellularCost(m,'move') * 1e-9 ? Math.min(cellularCost(m,'move'), Math.max(0,reserve)) : cellularCost(m,'move');
  const choices = (defs, kind) => Object.entries(defs).map(([id,d]) => ({ id, ...d, costKg: cellularCost(m,kind), preview: cellularRates({...m,cellular:{...c,[kind]:id}},feedstock), reason: kind === 'geometry' && m.jobs?.some(j => j.status === 'building') ? 'Finish the committed growth before reshaping its supporting tissue.' : locked ? 'These choices belong to the living opening.' : ['photo','thermal'].includes(id) && !['habitat','tissue'].includes(m.stage) ? 'Reach the richer living film first.' : id === 'mixed' && m.stage === 'cell' ? 'Form a connected colony to maintain two metabolic pathways.' : reserve < cellularCost(m,kind) ? 'Store more food first.' : '' }));
  const result = { ...structuredClone(c), ...cellularRates(m, feedstock), capabilities: cellularCapabilities(m), metabolismAccount: { name: CELL_METABOLISMS[c.metabolism].name, oxygenDependent: !['ferment','mixed'].includes(c.metabolism), retainedFraction: cellularRates(m,feedstock).yield, wasteFraction: 1-cellularRates(m,feedstock).yield, thermal: c.metabolism==='thermal', fallback: c.metabolism==='mixed' },
    differentiatedMassKg: c.structuralMassKg + m.automaticGrowthKg * (c.geometry === 'cluster' ? .8 : c.geometry === 'branch' ? .5 : .6), differentiationRequiredKg: m.stage === 'habitat' ? .0004 : 0,
    shiftText: c.shift >= 2 ? 'The exposed film is becoming saltier, reducing intake. Compact tissue resists it; sheltered water stays moist.' : c.shift === 1 ? 'Sheltered water has lost oxygen, slowing oxygen-dependent feeding. Change metabolism or feeding patch.' : 'Meltwater is fresh and oxygen still reaches the shelter.',
    patches: CELL_PATCHES.map(p => ({ ...p, encounterStatus: c.encounters[p.id], ...Object.fromEntries(Object.entries(cellularRates({ ...m, cellular: { ...c, patch: p.id } }, feedstock)).filter(([key]) => ['oxygen','salt','light'].includes(key))), accessibleKg: Math.max(0, Math.min(Math.max(0,feedstock-c.feedstockDebtKg), caps[m.stage] * p.share - c.consumed[p.id])), costKg: moveCost, reason: locked ? 'Movement belongs to the living opening.' : !m.surveyed ? 'Sense the nearby gradient first.' : reserve < moveCost ? 'Store more food first.' : '' })),
    metabolisms: choices(CELL_METABOLISMS,'metabolism'), geometries: choices(CELL_GEOMETRIES,'geometry'),
    encounters: ['digest','incorporate','leave'].map(id => ({ id, name: { digest:'Digest nearby cells', incorporate:'Incorporate a useful structure', leave:'Leave the cells feeding' }[id], replaces: id === 'incorporate' ? c.adaptation : null, adaptation: id === 'incorporate' ? CELL_PATCHES.find(p => p.id === c.patch).adaptation : null, description: id === 'digest' ? 'Consume up to 48% of this stage’s growth cost from the finite patch now; metabolic waste still applies.' : id === 'leave' ? 'Intact neighboring cells process remaining substrate: 10% faster food access, not new material.' : 'Pay 12% of this stage’s growth cost for a functional structure; later paid growth carries it forward. Only one structure can be retained; a new incorporation replaces its function without creating extra tissue. A sheltered membrane protects feeding against salt; a brine structure raises fermentation yield from 72% to 82%; a surface structure offsets 10% of external energy in full light. In adulthood, membrane tissue trades up to 2.25% more energy maintenance for up to 6% intake; fermenting tissue trades up to 4.5% for up to 9% intake; light-adapted tissue adds up to 3% intake and saves up to 3% energy maintenance. New anatomy dilutes all effects.', costKg: id === 'incorporate' ? cellularCost(m,'incorporate') : 0, reason: locked || !m.surveyed || m.stage === 'cell' ? 'Sense the gradient and form a colony first.' : c.encounters[c.patch] !== 'available' ? 'This encounter has already been resolved.' : id === 'incorporate' && reserve < cellularCost(m,'incorporate') ? 'Store more food first.' : '' })) };
  if (isReactiveCellular(m)) {
    Object.assign(result, cellularHabitatView(m));
    result.accessibleKg = cellularRates(m, feedstock).accessibleKg;
    delete result.habitat;
    result.neighbors=result.neighbors.map(row=>row.known?{...row,forms:ECOLOGICAL_FORMS[row.patch]}:row);
    if(m.surveyed)result.localForms=ECOLOGICAL_FORMS[c.patch];
    result.patches = result.patches.map(p => ({ ...p, ...cellularHabitatConditions(m, p.id), accessibleKg: Math.min(Math.max(0, feedstock-c.feedstockDebtKg), cellularHabitatConditions(m,p.id).accessibleKg), known: m.surveyed || p.id === c.patch }));
    for (const choice of result.encounters) {
      if (choice.id === 'digest') { choice.description = 'Consume nearby prey, transferring its already-paid material into your reserve. Survivors can recover only by consuming the remaining shared food.'; if (!choice.reason && !(c.habitat.patches[c.patch].preyKg > 0)) choice.reason = 'No nearby prey has grown yet. Leave time for it to feed on the finite source.'; }
      if (choice.id === 'leave') choice.description = 'Keep this independent population feeding and reproducing. It improves access, but competes with you for the same finite source and attracts predators.';
      if (choice.id === 'incorporate') choice.description = 'Pay for a retained functional structure and dismantle the independent prey colony. Its old material returns to local waste; no separate organism or internal politics remains.';
    }
  }
  return result;
}
function restoreLegacyCellularEcology(raw, m, spent, elapsed = Infinity) {
  const base = createCellularEcology();
  const fail = () => { throw Error('The cellular ecology or retained material is malformed.'); };
  if (!raw || Object.keys(raw).length !== Object.keys(base).length || Object.keys(base).some(k => !Object.hasOwn(raw,k)) || raw.version !== 1 || !CELL_PATCHES.some(p => p.id === raw.patch) || !CELL_METABOLISMS[raw.metabolism] || !CELL_GEOMETRIES[raw.geometry] || !['available','digest','incorporate','leave'].includes(raw.encounter) || ![null,'membrane','ferment','photo'].includes(raw.adaptation) || ![0,1,2].includes(raw.shift)) fail();
  if (!raw.encounters || Object.keys(raw.encounters).length !== 3 || CELL_PATCHES.some(p => !['available','digest','incorporate','leave'].includes(raw.encounters[p.id])) || raw.encounter !== raw.encounters[raw.patch]) fail();
  if (!raw.consumed || Object.keys(raw.consumed).length !== 3 || CELL_PATCHES.some(p => !finite(raw.consumed[p.id]) || raw.consumed[p.id] > caps[m.stage] * p.share * (1 + 1e-9) + (isReactiveCellular(m) ? m.cellular.habitat.digestedKg : 0))) fail();
  for (const k of ['adaptedMassKg','structuralMassKg','wasteKg','spentKg','feedstockDebtKg']) if (!finite(raw[k])) fail();
  if ((Object.values(raw.encounters).includes('incorporate')) !== (raw.adaptation !== null) || raw.adaptedMassKg > raw.structuralMassKg + m.investedLivingMassKg + 1e-20 || raw.structuralMassKg > raw.spentKg * (1+1e-9) || raw.spentKg > spent * (1+1e-9) || raw.wasteKg > m.gatheredKg + raw.spentKg + (m.physiology?.spentKg || 0) + 1e-20) fail();
  if (!Array.isArray(raw.actions)) fail();
  const replay = createCellularEcology(); let structural = 0, paid = 0, previousTime = 0;
  for (const a of raw.actions) {
    if (!a || Object.keys(a).length !== 5 || !['kind','id','stage','cost','at'].every(k => Object.hasOwn(a,k)) || !finite(a.at) || a.at < previousTime || a.at > elapsed || !['cell','colony','habitat','tissue'].includes(a.stage) || !['move','geometry','metabolism','encounter'].includes(a.kind)) fail();
    const reached = m.jobs?.filter(j => j.status === 'completed' && j.completedAt <= a.at).at(-1)?.to;
    if (reached !== a.stage) fail();
    previousTime = a.at; const kind = a.kind === 'encounter' ? a.id : a.kind;
    // A move out of an exhausted patch may have taken only what was stored.
    if (kind === 'move' ? !finite(a.cost) || a.cost > cellularCost({stage:a.stage},kind) : a.cost !== cellularCost({stage:a.stage},kind)) fail();
    paid += a.cost; if (a.kind !== 'move') structural += a.cost;
    if (a.kind === 'move') { if (!CELL_PATCHES.some(p => p.id === a.id) || !m.surveyed || replay.patch === a.id) fail(); replay.patch=a.id; }
    if (a.kind === 'geometry') { if (!CELL_GEOMETRIES[a.id] || replay.geometry === a.id) fail(); replay.geometry=a.id; }
    if (a.kind === 'metabolism') { if (!CELL_METABOLISMS[a.id] || replay.metabolism === a.id || ['photo','thermal'].includes(a.id) && !['habitat','tissue'].includes(a.stage) || a.id === 'mixed' && a.stage === 'cell') fail(); replay.metabolism=a.id; }
    if (a.kind === 'encounter') { if (!['digest','incorporate','leave'].includes(a.id) || a.stage === 'cell' || !m.surveyed || replay.encounters[replay.patch] !== 'available') fail(); replay.encounters[replay.patch]=a.id; if (a.id === 'incorporate') replay.adaptation=CELL_PATCHES.find(p => p.id === replay.patch).adaptation; }
  }
  for (const key of ['patch','geometry','metabolism','adaptation']) if (raw[key] !== replay[key]) fail();
  if (CELL_PATCHES.some(p => raw.encounters[p.id] !== replay.encounters[p.id]) || Math.abs(structural-raw.structuralMassKg)>Math.max(structural,1e-30)*1e-9 || paid>raw.spentKg*(1+1e-9) || raw.adaptation && !(raw.adaptedMassKg>0) || raw.feedstockDebtKg > m.gatheredKg) fail();
  let expectedAdaptedMass = 0, hasAdaptation = false;
  const events = [...raw.actions.filter(a => a.kind === 'encounter' && a.id === 'incorporate').map(a => ({at:a.at,cost:a.cost,kind:'incorporate'})), ...(m.jobs || []).filter(j => j.status === 'completed').map(j => ({at:j.completedAt,cost:j.cost,kind:'growth'}))].sort((a,b) => a.at-b.at || (a.kind === 'growth' ? -1 : 1));
  for (const event of events) { if (event.kind === 'incorporate') { hasAdaptation=true;expectedAdaptedMass=Math.max(expectedAdaptedMass,event.cost); } else if (hasAdaptation) expectedAdaptedMass += event.cost*.12; }
  if (Math.abs(expectedAdaptedMass-raw.adaptedMassKg)>Math.max(expectedAdaptedMass,1e-30)*1e-9) fail();
  const consumed = Object.values(raw.consumed).reduce((a,b) => a+b,0);
  if (Math.abs(consumed-m.gatheredKg) > Math.max(consumed,m.gatheredKg,1e-30)*1e-8) fail();
  return structuredClone(raw);
}

export function restoreCellularEcology(raw, m, spent, elapsed = Infinity) {
  if (raw?.version !== 2) return restoreLegacyCellularEcology(raw, m, spent, elapsed);
  if (!Object.hasOwn(raw, 'habitat')) throw Error('The reactive habitat is missing.');
  const legacy = { ...raw, version: 1, feedstockDebtKg: 0 }; delete legacy.habitat; delete legacy.predation;
  restoreLegacyCellularEcology(legacy, m, spent, elapsed);
  const habitat = restoreCellularHabitat(raw.habitat, { ...m, cellular: raw });
  if (!finite(raw.feedstockDebtKg) || raw.feedstockDebtKg > habitat.directSourceKg + habitat.neighborSourceKg || raw.shift !== 0 || habitat.elapsed > elapsed) throw Error('The reactive habitat accounting is malformed.');
  if(Object.hasOwn(raw,'predation'))restorePredation(raw.predation,{...m,cellular:{...raw,habitat}},elapsed);
  return { ...structuredClone(raw), habitat };
}
