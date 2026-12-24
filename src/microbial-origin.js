import { predatorHuntQuote, startPredatorHunt, cancelPredatorHunt, tickPredatorHunt } from './cellular-predation.js';
import { createCellularPhysiology, physiologyRates, physiologyView, startPhysiology, tickPhysiology, restoreCellularPhysiology, physiologyAdultEffects } from './cellular-physiology.js';
import { createCellularEcology, cellularRates, cellularView, cellularCost, cellularCapabilities, restoreCellularEcology, cellularHabitatFeed, cellularHabitatWaste, cellularHabitatFreshWater, tickCellularHabitat, digestCellularNeighbor, incorporateCellularNeighbor, CELL_PATCHES, CELL_METABOLISMS, CELL_GEOMETRIES } from './cellular-ecology.js';
/** A paid, material-conserving microscopic opening. All material amounts are
 * kilograms, exactly as in the later campaign. The accelerated alien growth
 * clock is fiction, not a claim about real organisms or laboratory practice. */
const at = (s, id) => s.sites?.find(site => site.id === id);
const finite = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const ok = (message = '') => ({ ok: true, message });
const no = message => ({ ok: false, message });
const close = (a, b) => a === b || Math.abs(a - b) <= Math.max(Math.abs(a), Math.abs(b), Number.MIN_VALUE) * 1e-9;
const enough = (have, need) => finite(have) && (have >= need || close(have, need));
const name = (s, m) => at(s, m.siteId)?.name || 'the original sample';
const sync = s => { s.biomass = (s.sites || []).filter(site => site.owned && site.owner !== 'sibling' && !(s.campaign?.daughters || []).some(d => ['entrusted','independent'].includes(d.status) && (d.holdings || [d.siteId]).includes(site.id))).reduce((n, site) => n + site.biomass, 0); };

/** Transport tissue plus half the protective tissue needed before a film can thicken. */
export const SUPPORT_REQUIRED_KG = .0004;
export const MICROBIAL_STAGES = Object.freeze([
  { id: 'frozen', name: 'An ancient frozen cell', scale: 'Microscopic', span: 'A few micrometres', description: 'Ice has held this cell since long before the station was built. In the disturbed core, a little water gathers against its membrane. Its first movements are too small for an unaided eye.', growthCap: 0 },
  { id: 'cell', name: 'One awakened cell', scale: 'Microscopic', span: 'A microscopic droplet', description: 'Dissolved food touches your membrane more strongly on one side. You can follow that difference through the warm droplet and use what you absorb to grow.', growthCap: 1e-11 },
  { id: 'colony', name: 'A connected colony', scale: 'Microscopic', span: 'A film within the sample', description: 'Where one cell rested, many now touch. Food passes between them within the original sample, and the thin boundary enclosing them has begun to spread.', growthCap: 1e-7 },
  { id: 'habitat', name: 'A living film', scale: 'From microscopic to visible', span: 'Across one wet surface', description: 'The colony extends into a richer film on the same wet surface. Food enters along its edge and becomes tissue, thickening the connection to the cells behind it.', growthCap: .01 },
  { id: 'tissue', name: 'The first visible tissue', scale: 'Visible to a person', span: 'One connected patch', description: 'Pale tissue gathers into a patch large enough for a person to notice. It has no separate organs yet. Further growth will draw on the food stored within it.', growthCap: 1 },
  { id: 'emerged', name: 'A small living organism', scale: 'Macroscopic', span: 'A connected local body', description: 'The sample can no longer contain the shape you are growing. Your connected body rests against its edge, with gathered material ready for the first feeding surfaces and senses.', growthCap: 1 },
].map(Object.freeze));
export const MICROBIAL_ROUTES = Object.freeze([
  { id: 'thaw', name: 'Shelter in the melt', description: 'Hold to the thawed ice wall. A slower, sheltered colony needs less energy.', outcome: 'The colony held to the old ice, growing beneath a sheltered film.', habitat: 'The damp shelter beside the ice core', cost: 4e-12, duration: 30, energy: .15, intakeMultiplier: .8 },
  { id: 'marine', name: 'Follow the brine', description: 'Follow the salty film toward richer material. Faster intake needs more energy.', outcome: 'The colony followed a brine film and kept its connection to the original cell.', habitat: 'The richer edge of a coastal brine film', cost: 4e-12, duration: 35, energy: .4, intakeMultiplier: 1.15 },
  { id: 'station', name: 'Cling to the sample', description: 'Stay on the disturbed sample surface. Establish the colony sooner, with a greater energy demand.', outcome: 'The colony clung to the sample surface disturbed by the researchers.', habitat: 'The wet boundary of the disturbed sample', cost: 4e-12, duration: 25, energy: .6, intakeMultiplier: 1 },
].map(Object.freeze));
const stage = id => MICROBIAL_STAGES.find(d => d.id === id);
const route = id => MICROBIAL_ROUTES.find(d => d.id === id);
const definitions = Object.freeze([
  { id: 'thaw', from: 'frozen', to: 'cell', name: 'Follow the returning warmth', cost: 0, duration: 12, energy: 0, text: 'A disturbed Antarctic ice sample thawed. The dormant cell awakened without a full-grown body.' },
  ...MICROBIAL_ROUTES.map(d => ({ id: `colony-${d.id}`, from: 'cell', to: 'colony', name: d.name, cost: d.cost, duration: d.duration, energy: d.energy, routeId: d.id, text: d.outcome })),
  { id: 'habitat', from: 'colony', to: 'habitat', name: 'Reach the richer film', cost: 5e-8, duration: 50, energy: .35, text: 'The connected colony paid for growth into a richer local film. It remained at its original site.' },
  { id: 'tissue', from: 'habitat', to: 'tissue', name: 'Thicken into visible tissue', cost: .001, duration: 60, energy: .45, text: 'Paid growth formed visible tissue. A microscopic presence had become something a person could notice.' },
  { id: 'emerge', from: 'tissue', to: 'emerged', name: 'Grow the first compact body', cost: 1, duration: 50, energy: .6, text: 'The first compact organism emerged through paid growth. Its original material and local ownership continued unchanged; no separate organs were granted.' },
]);
const definition = id => definitions.find(d => d.id === id);
const current = s => s.microbialOrigin;
const active = m => m?.jobs.find(j => j.status === 'building');
const livingMass = m => m.seedLivingMassKg + m.investedLivingMassKg;
const migrated = s => ({ version: 1, legacy: true, siteId: s.origins?.id || s.selectedSite || 'hollow', stage: 'emerged', routeId: null, surveyed: false, startedAt: null, emergedAt: null,
  seedLivingMassKg: 0, investedLivingMassKg: 0, automaticGrowthKg: 0, gatheredKg: 0, nextSipAt: 0, jobs: [], history: [] });

/** Initialization only. Existing lives use restoreMicrobialOrigin(..., true),
 * which never rescales their balances or invents an earlier cell history. */
export function createMicrobialOrigin(s) {
  const siteId = s.origins?.id || s.selectedSite, site = at(s, siteId);
  if (!site?.owned || s.microbialOrigin || s.elapsed !== 0 || s.totalGathered !== 0 || Object.values(s.stats || {}).some(Boolean)) throw new Error('The microscopic opening can only initialize a new life.');
  site.biomass *= 1e-12; // e.g. the authored 12 becomes twelve nanograms, once.
  sync(s);
  return { version: 4, physiology: createCellularPhysiology(), cellular: createCellularEcology({reactive:true}), economy: { allocation: 'reserve', access: 'sheltered', grandfathered: false, sensedSeconds: 0, pocketUsedKg: 0 }, legacy: false, siteId, stage: 'frozen', routeId: null, surveyed: false, startedAt: 0, emergedAt: null,
    seedLivingMassKg: 1e-14, investedLivingMassKg: 0, automaticGrowthKg: 0, gatheredKg: 0, nextSipAt: 0, jobs: [], history: [] };
}
export const microbialOriginAdult = s => !s.microbialOrigin || s.microbialOrigin.stage === 'emerged';
export function microbialOriginReason(s, action = '') {
  if (microbialOriginAdult(s) || action.startsWith('life-microbe-') || ['feed','gather','pause','speed','next','select','rename'].includes(action)) return '';
  return 'You are still a microscopic life. Follow the opening through paid visible tissue and a compact body before growing organs or making larger commitments.';
}
function accessReason(s, api = {}) {
  const m = current(s), site = at(s, m?.siteId);
  if (!m || m.legacy) return 'This life already began before the microscopic opening.';
  if (s.ending) return 'This life has ended.';
  if (s.event || s.lifeStory?.pending) return 'Answer the current moment first.';
  if (!site?.owned || site.ruined || site.owner === 'sibling' || (site.health ?? 1) <= 0 || api.authorityReason?.(s, site)) return 'The original living sample is no longer under your control.';
  return '';
}
function power(s, f, energy) {
  const m = current(s), site = at(s, m.siteId), r = f?.siteRates?.[m.siteId];
  const supply = r ? r.supply : site?.baseEnergy || 0;
  const used = r ? r.used ?? r.maintenance ?? 1 : 1;
  if (r?.maintenanceDeficit > 0 || !site?.owned || site.ruined || site.health <= 0) return 0;
  return energy ? Math.max(0, Math.min(1, (supply - used) / energy)) : 1;
}
const energyDemand = m => (m.version===4&&m.economy?.allocation==='rest'?.5:1) * physiologyRates(m).energyMultiplier * (m.cellular ? cellularRates(m, Infinity).energyMultiplier : 1) * ((m.stage === 'frozen' ? 0 : route(m.routeId)?.energy || .15) + (active(m)?.energy || 0));
const preview = (s, api, f) => f || api?.forecast?.(s) || {};
function startReason(s, d, api = {}, f) {
  const reason = accessReason(s, api); if (reason) return reason;
  const m = current(s), site = at(s, m.siteId);
  if (!d || d.from !== m.stage) return 'That adaptation belongs to another stage of this life.';
  if (active(m)) return 'Let the current adaptation finish first.';
  if (m.cellular?.predation?.job) return 'Finish or cancel the hunt before committing this body to growth.';
  if (m.cellular && d.id === 'tissue') {
    const prepared = m.physiology?(livingMass(m)+m.cellular.structuralMassKg)*(m.physiology.shares[1]+m.physiology.shares[2]*.5):cellularView(m, site.feedstock, site.biomass).differentiatedMassKg;
    if (!enough(prepared, SUPPORT_REQUIRED_KG) && m.physiology) return 'Grow more living tissue first. A thin film cannot hold itself up.';
    if (!enough(prepared, SUPPORT_REQUIRED_KG)) return 'Build living tissue to prepare a differentiated body: 0.4 grams of supporting structure is needed. Compact clusters devote more growth to support; branching colonies devote less.';
  }
  if (d.id === 'habitat' && !m.surveyed) return 'Sense the nearby gradient before committing to a richer film.';
  if (!enough(site.biomass, d.cost)) return 'The local food reserve is still too small. Living cells continue gathering from finite nearby material; let them grow or draw a small pulse of food.';
  if (power(s, preview(s, api, f), d.energy) <= 0) return 'The sample needs some spare local energy for this adaptation.';
  return '';
}
function record(s, d, paid) {
  const m = current(s);
  m.history.push({ kind: 'stage', id: d.id, stage: d.to, at: s.elapsed, siteId: m.siteId, text: d.text, paid });
}
function takeFood(s, amount) {
  const m = current(s), site = at(s, m.siteId), taken = Math.min(Math.max(0, amount), Math.max(0, site.feedstock), microbialOriginRates(s).sources[0]?.accessibleKg || 0);
  if (!(taken > 0)) return 0;
  if (m.cellular && site.feedstock > 0) {
    // Accumulate sub-ULP withdrawals instead of conjuring microscopic food when
    // subtracting picograms from a kilogram-scale source would round to zero.
    const quantum = 2 ** (Math.floor(Math.log2(site.feedstock)) - 52);
    const owed = m.cellular.feedstockDebtKg + taken;
    const debit = Math.min(site.feedstock, Math.floor(owed / quantum) * quantum);
    site.feedstock -= debit; m.cellular.feedstockDebtKg = Math.max(0, owed - debit);
  } else site.feedstock = Math.max(0, site.feedstock - taken);
  const yieldFactor = m.cellular ? cellularRates(m, site.feedstock).yield : 1;
  site.biomass += taken * yieldFactor;
  if (m.cellular) { m.cellular.consumed[m.cellular.patch] += taken; m.cellular.wasteKg += taken * (1 - yieldFactor); }
  cellularHabitatFeed(m,taken,yieldFactor);
  s.totalGathered += taken; s.stats.gathered += taken; m.gatheredKg += taken; if (m.economy) m.economy.pocketUsedKg += taken;
  return taken;
}
function commitGrowth(s, amount) {
  const m = current(s), site = at(s, m.siteId), paid = Math.min(site.biomass, Math.max(0, amount));
  site.biomass = Math.max(0, site.biomass - paid); s.stats.spent += paid;
  m.automaticGrowthKg += paid; m.investedLivingMassKg += paid;
}
const ALLOCATIONS = Object.freeze({
  rest: { name: 'Rest and recover', intake: .5, growth: 0, speed: .1, conceal: .025 },
  reserve: { name: 'Store food', intake: 1, growth: .25, speed: 1, conceal: 0 },
  growth: { name: 'Build living tissue', intake: 1, growth: .65, speed: 1, conceal: 0 },
  sense: { name: 'Trace the food gradient', intake: .65, growth: 0, speed: 1, conceal: 0 },
  conceal: { name: 'Keep beneath the surface', intake: .65, growth: .05, speed: 1, conceal: .025 },
});
const stageIntake = { frozen: 0, cell: 2e-13, colony: 2e-9, habitat: .00004, tissue: .12, emerged: .6 };
const stagePocket = { frozen: 0, cell: 1e-10, colony: .000002, habitat: .05, tissue: 80, emerged: 80 };
const economy = m => m.economy || { allocation: 'reserve', access: 'sheltered', grandfathered: true, sensedSeconds: 0, pocketUsedKg: 0 };
export function microbialOriginRates(s, f = {}, api = {}) {
  const m = current(s), site = at(s, m?.siteId);
  const zero = { siteId: m?.siteId, intakeKgPerSecond: 0, biomassRate: 0, growthRate: 0, energyUsed: 0, energyDemand: 0, exposurePerSecond: 0, adaptationSpeed: 1, powerFactor: 1, sources: [], limitingFactors: [], foodFlow: { extractedKgPerSecond:0, metabolicWasteKgPerSecond:0, assimilatedKgPerSecond:0, upkeepKgPerSecond:0, growthKgPerSecond:0, netReserveKgPerSecond:0 } };
  if (!m || m.legacy || !site || m.stage === 'frozen' || m.stage === 'emerged' && (site.organs?.feeder || 0) > 0 || accessReason(s, api)) return zero;
  const e = economy(m), a = ALLOCATIONS[e.allocation], rich = e.access === 'rich';
  const cap = e.grandfathered ? Infinity : stagePocket[m.stage] * (rich ? 1.75 : 1);
  const remaining = cap - e.pocketUsedKg;
  const baseCellular = m.cellular ? cellularRates(m, site.feedstock) : null;
  const physiology = physiologyRates(m, baseCellular || {});
  const cellular = baseCellular ? {...baseCellular, intakeMultiplier:baseCellular.intakeMultiplier*physiology.intakeMultiplier, upkeepKgPerSecond:(baseCellular.upkeepKgPerSecond+physiology.upkeepKgPerSecond)*(m.version===4&&e.allocation==='rest'?.08:1)} : null;
  const accessibleKg = cellular ? cellular.accessibleKg : Math.max(0, Math.min(site.feedstock, Number.isFinite(cap) && close(cap, e.pocketUsedKg) ? 0 : remaining));
  const factor = power(s, f, energyDemand(m));
  const baseRate = e.grandfathered ? Math.min(m.stage === 'emerged' ? .55 : Infinity, livingMass(m) * .8 * (route(m.routeId)?.intakeMultiplier || 1)) : stageIntake[m.stage] * (m.stage === 'emerged' ? 1 : route(m.routeId)?.intakeMultiplier || 1) * (m.stage === 'emerged' ? 1 : 1 + .5 * Math.min(1, livingMass(m) / stage(m.stage).growthCap)) * (rich ? (m.stage === 'emerged' ? 1.75 : 1.6) : 1) * a.intake;
  // The engine advances in native quarter-second microsteps. The quote is also
  // bounded by remaining material, so forecast and a one-second rate agree.
  const intakeKgPerSecond = Math.min(accessibleKg, baseRate * factor * (cellular?.intakeMultiplier ?? 1));
  const desiredGrowthRate = m.stage === 'emerged' ? 0 : Math.min(intakeKgPerSecond * (cellular?.yield ?? 1) * (e.grandfathered ? .5 : a.growth), Math.max(0, stage(m.stage).growthCap - livingMass(m)));
  const assimilated = intakeKgPerSecond * (cellular?.yield ?? 1);
  const growthRate = cellular ? Math.min(desiredGrowthRate, Math.max(0, site.biomass + assimilated - cellular.upkeepKgPerSecond)) : desiredGrowthRate;
  const upkeepSupport = cellular?.upkeepKgPerSecond > 0 ? Math.min(1, Math.max(0, site.biomass + assimilated) / cellular.upkeepKgPerSecond) : 1;
  const upkeepKgPerSecond = Math.min(cellular?.upkeepKgPerSecond ?? 0, Math.max(0, site.biomass + intakeKgPerSecond * (cellular?.yield ?? 1) - growthRate));
  const metabolicWasteKgPerSecond = intakeKgPerSecond - assimilated;
  const netReserveKgPerSecond = assimilated - growthRate - upkeepKgPerSecond;
  const limitingFactors = [];
  if (!(accessibleKg > 0)) limitingFactors.push({id:'source',cause:'The current pocket has no accessible substrate left.',response:'Move to a surveyed pocket with remaining food. Moving does not refill this one.'});
  if (factor < .999) limitingFactors.push({id:'energy',cause:'Available local energy cannot support the selected metabolism and growth.',response:'Rest or choose a less demanding metabolism; compare energy before committing.'});
  if (cellular?.oxygen < .999 && m.cellular.metabolism!=='ferment') limitingFactors.push({id:'oxygen',cause:'Low oxygen is limiting feeding.',response:'Let flow replenish oxygen, move, or maintain a fermentation pathway.'});
  if (cellular?.wastePressure > 1e-9) limitingFactors.push({id:'waste',cause:'Digestive waste is slowing extraction.',response:'Rest, move to flowing water, or use a connected transport network.'});
  if (baseCellular?.factors?.salt < .999) limitingFactors.push({id:'salt',cause:'Salt reduces exchange through the current shape and membrane.',response:'Compare a compact shape, protective tissue or a sheltered patch; each trades away other functions.'});
  if (accessibleKg > 0 && accessibleKg < baseRate * factor * (cellular?.intakeMultiplier ?? 1)) limitingFactors.push({id:'remaining-source',cause:'Remaining accessible food caps the current one-second extraction rate.',response:'This is a finite stock, not a refill rate. Survey another pocket before it runs out.'});
  if (physiology.transportSupport < .99) limitingFactors.push({id:'transport',cause:'Circulation cannot support all feeding surface.',response:'Allocate more transport tissue or use a compact body.'});
  if (upkeepSupport < .999) limitingFactors.push({id:'maintenance',cause:'The body cannot fully pay its maintenance, so growth is paused or slowed.',response:'Rest to rebuild a reserve from remaining local food without repeated feeding clicks.'});
  const referenceCellular=m.cellular?cellularRates(m,Infinity,{oxygen:1,wastePressure:0}):null;
  const referenceKgPerSecond=baseRate*(referenceCellular?.intakeMultiplier ?? 1)*physiology.intakeMultiplier;
  const feedingPerformance={sampledAt:s.elapsed,actualKgPerSecond:intakeKgPerSecond,referenceKgPerSecond,fraction:referenceKgPerSecond>0?intakeKgPerSecond/referenceKgPerSecond:null,referenceLabel:'Same current body, feeding priority, shape, salt and transport; oxygen at 100%, no environmental waste pressure, unlimited accessible food and full energy supply. This is extraction, not retained yield or a universal maximum.',limits:limitingFactors};
  return { feedingPerformance,digestiveMassKg:(livingMass(m)+(m.cellular?.structuralMassKg||0))*(m.physiology?.shares[0]??1),ecologyFactors:baseCellular?.factors||null,siteId: m.siteId, intakeKgPerSecond, biomassRate: netReserveKgPerSecond, growthRate, upkeepKgPerSecond, upkeepSupport, yield: cellular?.yield ?? 1,
    limitingFactors, foodFlow: { extractedKgPerSecond:intakeKgPerSecond, metabolicWasteKgPerSecond, assimilatedKgPerSecond:assimilated, upkeepKgPerSecond, growthKgPerSecond:growthRate, netReserveKgPerSecond },
    powerFactor: factor, energyUsed: energyDemand(m) * factor, energyDemand: energyDemand(m), adaptationSpeed: (e.grandfathered ? 1 : a.speed) * (m.version === 4 ? upkeepSupport : .25 + .75 * upkeepSupport),
    exposurePerSecond: (e.grandfathered || !['tissue','emerged'].includes(m.stage) ? 0 : (intakeKgPerSecond > 0 ? (m.cellular ? (m.cellular.patch === 'surface' ? .02 : m.cellular.patch === 'brine' ? .01 : .002) + (rich ? .02 : 0) : rich ? .035 : .002) * (cellular?.traceMultiplier ?? 1) : 0) - a.conceal) * physiology.exposureMultiplier,
    sources: [{ name: m.cellular ? CELL_PATCHES.find(p => p.id === m.cellular.patch).name : e.grandfathered ? 'Original local food access' : rich ? 'Exposed nutrient runoff' : 'Sheltered meltwater pocket', accessibleKg, intakeKgPerSecond }] };
}
const intake = (s, f = {}) => (f.microbialRates || microbialOriginRates(s, f)).intakeKgPerSecond;
export function microbialOriginGather(s, api = {}) {
  const m = current(s);
  if (!m || m.legacy || m.stage === 'emerged' && (at(s, m.siteId)?.organs?.feeder || 0) > 0) return null;
  const reason = accessReason(s, api); if (reason) return no(reason);
  if (m.stage === 'frozen') return no('Follow the returning warmth before the cell can feed.');
  if (s.elapsed < m.nextSipAt) return no('The nearby gradient is settling. Continuous feeding is still working.');
  const rate = intake(s, preview(s, api));
  if (!(rate > 0)) return no('No accessible local food or spare energy is available.');
  const amount = takeFood(s, rate * 2);
  if (!(amount > 0)) return no('This local food source is exhausted.');
  m.nextSipAt = s.elapsed + 8; sync(s);
  return ok('A small pulse of nearby food reaches your local reserve. Continuous feeding carries on.');
}
export function microbialOriginAction(s, action, p = {}, api = {}) {
  if (!action.startsWith('life-microbe-')) return null;
  if (action === 'life-microbe-feed') return microbialOriginGather(s, api) || no('Your grown body now uses its ordinary feeding controls.');
  const reason = accessReason(s, api); if (reason) return no(reason);
  const m = current(s);
  if(action==='life-microbe-hunt-cancel'){const result=cancelPredatorHunt(m,s.elapsed);return result?ok(result.reason):no('No hunt is in progress.');}
  if(action==='life-microbe-hunt'){
    const site=at(s,m.siteId),q=predatorHuntQuote(m,site.biomass,physiologyRates(m,m.cellular?cellularRates(m,site.feedstock):{}));if(!q.ok)return no(q.reason);
    site.biomass-=q.costKg;s.stats.spent+=q.costKg;m.cellular.spentKg+=q.costKg;m.cellular.wasteKg+=q.costKg;cellularHabitatWaste(m,q.costKg);startPredatorHunt(m,q,s.elapsed);sync(s);
    return {...ok('Food is committed to a bounded hunt. Its outcome depends on the tissue and predators that survive until contact.'),costKg:q.costKg};
  }
  if(m.cellular?.predation?.job&&['life-microbe-specialize','life-microbe-move','life-microbe-geometry','life-microbe-metabolism','life-microbe-encounter'].includes(action))return no('Finish or cancel the hunt before recommitting this body.');
  if (action === 'life-microbe-specialize' && m.version === 4) {
    const site=at(s,m.siteId), result=startPhysiology(m,p.id,site.biomass,s.elapsed,p.shares);
    if(result.ok){site.biomass-=result.costKg;s.stats.spent+=result.costKg;m.cellular.wasteKg+=result.costKg;cellularHabitatWaste(m,result.costKg);sync(s);}
    return result;
  }
  if (m.cellular && ['life-microbe-move','life-microbe-metabolism','life-microbe-geometry','life-microbe-encounter'].includes(action)) {
    const c = m.cellular, site = at(s,m.siteId), v = cellularView(m,site.feedstock,site.biomass);
    const kind = action.slice('life-microbe-'.length), list = kind === 'move' ? v.patches : kind === 'metabolism' ? v.metabolisms : kind === 'geometry' ? v.geometries : v.encounters;
    const choice = list.find(o => o.id === p.id);
    if (!choice) return no('Choose a local cellular option.');
    if (choice.reason) return no(choice.reason);
    if (active(m) && kind === 'geometry') return no('Finish the committed growth before reshaping its supporting tissue.');
    if (kind !== 'encounter' && c[kind === 'move' ? 'patch' : kind] === p.id) return no('That structure is already in use.');
    const cost = choice.costKg; c.actions.push({ kind, id: p.id, stage: m.stage, cost, at: s.elapsed }); site.biomass -= cost; s.stats.spent += cost; c.spentKg += cost;
    if (kind === 'move') { c.patch = p.id; c.encounter = c.encounters[c.patch]; c.wasteKg += cost; cellularHabitatWaste(m,cost); m.economy.access = p.id === 'shelter' ? 'sheltered' : 'rich'; }
    else if (kind === 'metabolism' || kind === 'geometry') { c[kind] = p.id; c.structuralMassKg += cost; }
    else {
      c.encounter = p.id; c.encounters[c.patch] = p.id;
      if (p.id === 'incorporate') { c.adaptation = CELL_PATCHES.find(p => p.id === c.patch).adaptation; c.structuralMassKg += cost; c.adaptedMassKg = Math.max(c.adaptedMassKg, cost); incorporateCellularNeighbor(m); }
      if(p.id==='digest'){
        if(c.version!==2)takeFood(s,cellularCost(m,'incorporate')*4);
        else {const prey=digestCellularNeighbor(m,cellularCost(m,'incorporate')*4,cellularRates(m,site.feedstock).yield),taken=prey.takenKg;
          site.biomass+=taken*prey.yield;m.gatheredKg+=taken;s.totalGathered+=taken;s.stats.gathered+=taken;c.consumed[c.patch]+=taken;c.wasteKg+=taken*(1-prey.yield);m.economy.pocketUsedKg+=taken;}
      }
    }
    sync(s); return ok(kind === 'move' ? `Moved to ${choice.name || 'the selected patch'}. Its food, oxygen and exposure now govern this body.` : kind === 'encounter' ? p.id === 'digest' ? 'Nearby cells became food from the finite local source.' : p.id === 'incorporate' ? 'A useful structure became your own tissue. Its upkeep continues; no separate identity remains.' : 'The living source keeps processing remaining local substrate, improving steady access without creating food.' : 'Paid tissue changed how you live in this patch.');
  }
  if (action === 'life-microbe-allocation' || action === 'life-microbe-access') {
    if (m.stage === 'frozen') return no('Wait for the cell to awaken.');
    if (!m.economy) m.economy = { ...economy(m) };
    if (action === 'life-microbe-allocation') {
      if (!ALLOCATIONS[p.id] || p.id==='rest'&&m.version!==4) return no('Choose a living priority.');
      if (p.id === 'sense' && m.surveyed && m.version !== 4) return no('The nearby gradient is already known.');
      m.economy.allocation = p.id;
      if (m.economy.grandfathered) { m.economy.pocketUsedKg = 0; m.economy.grandfathered = false; }
    } else {
      if (!['sheltered','rich'].includes(p.id)) return no('Choose a nearby food source.');
      // Access is feeding effort, independent of physical patch position.
      if (!['sheltered','rich'].includes(p.id)) return no('Choose a nearby food source.');
      if (p.id === 'rich' && !m.surveyed) return no('Trace the food gradient first.');
      // Switching access never removes gathered food or resets the spent pocket.
      m.economy.access = p.id;
      if (m.economy.grandfathered) m.economy.pocketUsedKg = 0;
      m.economy.grandfathered = false;
    }
    return ok('Your living priority changed. Food already gathered remains yours.');
  }
  if (action === 'life-microbe-sense') {
    if (m.stage === 'frozen') return no('The ice has not thawed yet.');
    if (m.surveyed) return no('You already sensed the nearby gradient.');
    if (m.stage === 'emerged') return no('This microscopic survey belongs to the opening.');
    if (!m.economy) m.economy = { ...economy(m) };
    m.economy.allocation = 'sense';
    return ok('For eight seconds, divert feeding effort into tracing the nearby gradient.');
  }
  if (action !== 'life-microbe-start') return no('That microscopic action is unavailable.');
  const d = definition(p.id), blocked = startReason(s, d, api); if (blocked) return no(blocked);
  const site = at(s, m.siteId); site.biomass = Math.max(0, site.biomass - d.cost); s.stats.spent += d.cost;
  if (d.routeId) m.routeId = d.routeId;
  if (m.economy?.allocation === 'rest') m.economy.allocation = 'reserve'; // Growing wakes a resting body; asleep, it would take ten times as long.
  m.jobs.push({ id: d.id, from: d.from, to: d.to, cost: d.cost, duration: d.duration, energy: d.energy, progress: 0, status: 'building', startedAt: s.elapsed, completedAt: null });
  sync(s);
  return ok(`${d.name}. The committed material stays with this growth.`);
}
export function microbialOriginTick(s, f = {}, dt, api = {}) {
  const m = current(s); if (!m || m.legacy || !finite(dt) || dt === 0 || accessReason(s, api)) return;
  const site = at(s, m.siteId);
  const rates = f.microbialRates || microbialOriginRates(s, f, api);
  const amount = takeFood(s, rates.intakeKgPerSecond * dt);
  if (m.stage !== 'frozen' && m.stage !== 'emerged') commitGrowth(s, Math.min(amount * (rates.yield ?? 1), rates.growthRate * dt));
  if (m.cellular && m.stage !== 'emerged') {
    const c = m.cellular, paid = Math.min(site.biomass, (rates.upkeepKgPerSecond || 0) * dt);
    site.biomass -= paid; s.stats.spent += paid; c.spentKg += paid; c.wasteKg += paid; cellularHabitatWaste(m,paid);
    const targetShift = ['habitat','tissue'].includes(m.stage) ? 2 : m.stage === 'colony' ? 1 : 0;
    if (c.version !== 2 && targetShift > c.shift) { c.shift = targetShift; api.note?.(s, cellularView(m,site.feedstock,site.biomass).shiftText, 'story'); }
  }
  if(m.cellular?.version===2){
    const c=m.cellular, change=tickCellularHabitat(m,dt,Math.max(0,site.feedstock-c.feedstockDebtKg),m.automaticGrowthKg,physiologyRates(m,cellularRates(m,site.feedstock)));
    if(change.sourceKg>0 && site.feedstock>0){const quantum=2**(Math.floor(Math.log2(site.feedstock))-52),owed=c.feedstockDebtKg+change.sourceKg,debit=Math.min(site.feedstock,Math.floor(owed/quantum)*quantum);site.feedstock-=debit;c.feedstockDebtKg=Math.max(0,owed-debit);}
    m.automaticGrowthKg=Math.max(0,m.automaticGrowthKg-change.tissueDamageKg);m.investedLivingMassKg=Math.max(0,m.investedLivingMassKg-change.tissueDamageKg);
  }
  if(m.cellular?.predation?.job){const outcome=tickPredatorHunt(m,dt,s.elapsed,rates,physiologyRates(m,cellularRates(m,site.feedstock)),cellularRates(m,site.feedstock).yield);if(outcome?.capturedKg>0){const taken=outcome.capturedKg;site.biomass+=taken*outcome.yield;m.gatheredKg+=taken;s.totalGathered+=taken;s.stats.gathered+=taken;m.cellular.consumed[m.cellular.patch]+=taken;m.economy.pocketUsedKg+=taken;}if(outcome)api.note?.(s,outcome.reason,'story');}
  tickPhysiology(m,dt,{...rates,intakeKgPerSecond:amount/dt,salt:m.cellular?cellularRates(m,site.feedstock).salt:0},s.elapsed);
  s.exposure = Math.max(0, Math.min(100, (s.exposure || 0) + rates.exposurePerSecond * dt));
  if (m.economy?.allocation === 'sense' && !m.surveyed) {
    m.economy.sensedSeconds = Math.min(8, m.economy.sensedSeconds + dt * rates.powerFactor * physiologyRates(m).sensingMultiplier);
    if (m.economy.sensedSeconds >= 8) {
      m.surveyed = true; m.economy.allocation = 'reserve';
      m.history.push({ kind: 'observation', id: 'gradient', stage: m.stage, at: s.elapsed, siteId: m.siteId, text: 'The awakened life sensed a nearby gradient and found a richer local film.', paid: 0 });
      api.note?.(s, 'A richer runoff lies beyond the shelter. Faster feeding there will leave more visible traces once your tissue grows.', 'story');
    }
  }
  const job = active(m);
  if (job) {
    job.progress = Math.min(job.duration, job.progress + dt * rates.powerFactor * (rates.adaptationSpeed ?? 1));
    if (enough(job.progress, job.duration)) {
      job.progress = job.duration; job.status = 'completed'; job.completedAt = s.elapsed;
      m.investedLivingMassKg += job.cost; m.stage = job.to; cellularHabitatFreshWater(m);
      if (m.cellular?.adaptation) m.cellular.adaptedMassKg += job.cost * .12;
      if (m.stage === 'emerged') { m.emergedAt = s.elapsed; if (m.economy && ['growth','sense'].includes(m.economy.allocation)) m.economy.allocation = 'reserve'; }
      const d = definition(job.id); record(s, d, job.cost);
      api.note?.(s, d.text, 'story');
    }
  }
  sync(s);
}
function openingChoicePreview(s,f,api,kind,choice){
  const m=s.microbialOrigin,site=at(s,m.siteId),cost=choice.costKg||0;
  const next={...m,cellular:m.cellular?{...m.cellular}:null,physiology:m.physiology?{...m.physiology}:null};
  if(kind==='physiology')next.physiology={...next.physiology,plan:choice.id,shares:[...choice.shares]};
  else {next.cellular[kind]=choice.id;if(kind!=='patch')next.cellular.structuralMassKg+=cost;}
  const projected={...s,microbialOrigin:next,sites:s.sites.map(t=>t.id===m.siteId?{...t,biomass:Math.max(0,t.biomass-cost)}:t)};
  const r=microbialOriginRates(projected,f,api),c=next.cellular?cellularRates(next,site.feedstock):{},p=physiologyRates(next,c);
  return {sampledAt:s.elapsed,intakeKgPerSecond:r.intakeKgPerSecond,assimilatedKgPerSecond:r.foodFlow.assimilatedKgPerSecond,upkeepKgPerSecond:r.upkeepKgPerSecond||0,biomassRate:r.biomassRate,energyDemand:r.energyDemand,yield:r.yield,exposurePerSecond:r.exposurePerSecond,transportSupport:p.transportSupport??1,sensingMultiplier:p.sensingMultiplier,protectionExposureMultiplier:p.exposureMultiplier,digestiveMassKg:r.digestiveMassKg,referenceLabel:'After paid completion, with its cost removed from reserve and paid anatomy included; same current oxygen, salt, waste, source and energy supply. Future ecology, growth and maturation during the wait are not forecast.'};
}
export function microbialOriginView(s, f = {}, api = {}) {
  const m = current(s); if (!m) return null;
  const d = stage(m.stage), site = at(s, m.siteId), job = active(m), chosen = route(m.routeId);
  const rates = f.microbialRates || microbialOriginRates(s, f, api);
  const physiologyProjection=physiologyView(m,site?.biomass||0),cellularProjection=m.cellular?cellularView(m,site?.feedstock||0,site?.biomass||0):null;
  if(cellularProjection?.version===2){const c=m.cellular,p=c.habitat.patches[c.patch],protectedBody=c.patch==='shelter'||c.geometry==='cluster';cellularProjection.predationStatus={protected:protectedBody,protectionReason:c.patch==='shelter'?'Sheltered water prevents predator tissue loss.':c.geometry==='cluster'?'Compact geometry prevents predator tissue loss.':'Exposed geometry outside sheltered water.',exposedToCurrentThreat:!protectedBody&&p.threat>.45,threat:p.threat,threshold:.45,exposureMultiplier:physiologyRates(m,cellularRates(m,site?.feedstock||0)).exposureMultiplier,vulnerableGrowthKg:m.automaticGrowthKg,rateLabel:'Threat and predator populations change before each native damage step. Loss is capped by actual grown tissue and predators; this is a current risk condition, not a fixed damage rate.'};}
  if(physiologyProjection)Object.assign(physiologyProjection,physiologyRates(m,m.cellular?cellularRates(m,site?.feedstock||0):{}),{shares:[...m.physiology.shares]});
  if(!['frozen','emerged'].includes(m.stage)){
    for(const [kind,list] of [['patch',cellularProjection?.patches?.filter(p=>p.known!==false)],['metabolism',cellularProjection?.metabolisms],['geometry',cellularProjection?.geometries],['physiology',physiologyProjection?.choices]])for(const choice of list||[])choice.fullPreview=openingChoicePreview(s,f,api,kind,choice);
  }
  if(cellularProjection?.version===2)cellularProjection.predatorHunt={...predatorHuntQuote(m,site?.biomass||0,physiologyRates(m,m.cellular?cellularRates(m,site?.feedstock||0):{})),job:m.cellular.predation?.job?structuredClone(m.cellular.predation.job):null,lastOutcome:m.cellular.predation?.lastOutcome?structuredClone(m.cellular.predation.lastOutcome):null};
  if(cellularProjection?.predatorHunt){cellularProjection.predatorHunt.known=m.surveyed;if(!m.surveyed)for(const key of ['targetKg','resistanceKg','ratio','predictedCapturedKg','predictedLossKg','favorable'])cellularProjection.predatorHunt[key]=null;}
  const options = definitions.filter(o => o.from === m.stage).map(o => ({ ...o, description: o.routeId ? route(o.routeId).description : '', reason: startReason(s, o, api, f), support: o.id === 'tissue' && m.cellular && m.physiology ? { have: (livingMass(m)+m.cellular.structuralMassKg)*(m.physiology.shares[1]+m.physiology.shares[2]*.5), need: SUPPORT_REQUIRED_KG } : null }));
  return { ...m, jobs: m.jobs.map(j => ({ ...j })), history: m.history.map(h => ({ ...h })), active: !microbialOriginAdult(s), visible: ['tissue','emerged'].includes(m.stage), stageName: d.name, scale: d.scale, span: d.span, description: d.description,
    physiology: physiologyProjection,
    cellular: m.cellular ? { ...cellularProjection, ...(m.physiology?{differentiatedMassKg:(livingMass(m)+m.cellular.structuralMassKg)*(m.physiology.shares[1]+m.physiology.shares[2]*.5)}:{}), upkeepSupport: rates.upkeepSupport ?? 1 } : null, rates, foodSource: rates.sources[0] || null, allocation: economy(m).allocation, access: economy(m).access, allocations: Object.entries(ALLOCATIONS).filter(([id])=>id!=='rest'||m.version===4).map(([id, a]) => ({ id, name: a.name })),
    siteName: name(s, m), habitatName: chosen?.habitat || 'A meltwater pocket inside the disturbed ice', bodyMassKg: livingMass(m) + (m.cellular?.structuralMassKg || 0), storedFoodKg: site?.biomass || 0,
    energyDemand: rates.energyDemand, energyUsed: rates.energyUsed,
    intakeKgPerSecond: intake(s, f), growthCapKg: d.growthCap, chosenRoute: chosen ? { ...chosen } : null,
    job: job ? { ...job, name: definition(job.id).name, power: rates.powerFactor, remaining: job.duration - job.progress } : null, options,
    canSense: !m.legacy && m.stage !== 'frozen' && m.stage !== 'emerged' && !m.surveyed,
    feedReason: m.stage === 'frozen' ? 'The cell is still frozen.' : s.elapsed < m.nextSipAt ? 'The nearby gradient is settling.' : intake(s, f) <= 0 ? 'No accessible food or spare local energy.' : '',
    failureHelp: m.stage === 'emerged' ? 'Your adult body can die. Losing the last viable heart without an ark or surviving continuity ends this life.' : 'This microscopic opening is recoverable: hunger and hazards slow or damage you but do not end this life. Rest can reduce upkeep; use remaining food to move or refit. After emergence, losing the last viable heart without an ark or surviving continuity can end the life.',
    resourceLabel: 'Stored food', resourceHelp: 'One consistent mass ledger, from picograms to kilograms. Food is separate from living body mass. The biological clock is accelerated fiction.',
  };
}
/** Only recorded deeds. Legacy migration deliberately supplies no new history. */
export function microbialOriginHistory(s) {
  const m = current(s); if (!m || m.legacy) return [];
  return m.history.filter(h => h.kind === 'stage').map(h => `${h.text} Recorded at ${name(s, m)}.`);
}
export function restoreMicrobialOrigin(raw, s, legacy = false) {
  if (raw === undefined && legacy) return migrated(s);
  const fail = () => { throw new Error('The microscopic origin, paid growth or stage history is malformed.'); };
  const shape = (value, keys) => { if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== keys.length || keys.some(k => !Object.hasOwn(value, k))) fail(); };
  const original = raw;
  let restoredCellular = null;
  if(raw?.version === 4){
    shape(raw,[...Object.keys(migrated(s)),'economy','cellular','physiology']);
    restoreCellularPhysiology(raw.physiology,raw,s.stats?.spent ?? Infinity,s.elapsed);
    raw={...raw,version:3};delete raw.physiology;
  }
  if (raw?.version === 3) {
    shape(raw, [...Object.keys(migrated(s)), 'economy', 'cellular']);
    restoredCellular = restoreCellularEcology(raw.cellular, original, s.stats?.spent ?? Infinity, s.elapsed);
    raw = { ...raw, version: 2 }; delete raw.cellular;
  }
  if (raw?.version === 2) {
    shape(raw, [...Object.keys(migrated(s)), 'economy']);
    shape(raw.economy, ['allocation','access','grandfathered','sensedSeconds','pocketUsedKg']);
    const e = raw.economy;
    if (!ALLOCATIONS[e.allocation] || e.allocation==='rest'&&original.version!==4 || !['sheltered','rich'].includes(e.access) || typeof e.grandfathered !== 'boolean' || !finite(e.sensedSeconds) || e.sensedSeconds > 8 || !finite(e.pocketUsedKg) || e.pocketUsedKg > raw.gatheredKg * (1 + 1e-9)) fail();
    raw = { ...raw, version: 1 }; delete raw.economy;
  }
  const base = migrated(s); shape(raw, Object.keys(base));
  if (raw.version !== 1 || typeof raw.legacy !== 'boolean' || !at(s, raw.siteId) || raw.siteId !== (s.origins?.id || raw.siteId) || !stage(raw.stage) || raw.routeId !== null && !route(raw.routeId) || typeof raw.surveyed !== 'boolean') fail();
  for (const key of ['seedLivingMassKg','investedLivingMassKg','automaticGrowthKg','gatheredKg','nextSipAt']) if (!finite(raw[key])) fail();
  if (!Array.isArray(raw.jobs) || raw.jobs.length > 5 || !Array.isArray(raw.history) || raw.history.length > 6) fail();
  if (raw.legacy) { if (Object.keys(base).some(key => JSON.stringify(raw[key]) !== JSON.stringify(base[key]))) fail(); return structuredClone(raw); }
  if (raw.startedAt !== 0 || raw.seedLivingMassKg !== 1e-14 || raw.emergedAt !== null && (!finite(raw.emergedAt) || raw.emergedAt > s.elapsed) || raw.nextSipAt > s.elapsed + 8) fail();
  let expectedStage = 'frozen', expectedRoute = null, completedCost = 0, lastAt = 0;
  const completed = [];
  for (let i = 0; i < raw.jobs.length; i++) {
    const j = raw.jobs[i], d = definition(j.id);
    shape(j, ['id','from','to','cost','duration','energy','progress','status','startedAt','completedAt']);
    if (!d || d.from !== expectedStage || j.from !== d.from || j.to !== d.to || j.cost !== d.cost || j.duration !== d.duration || j.energy !== d.energy || !finite(j.progress) || j.progress > d.duration || !finite(j.startedAt) || j.startedAt < lastAt || j.startedAt > s.elapsed || !['building','completed'].includes(j.status)) fail();
    if (d.routeId) expectedRoute = d.routeId;
    if (j.status === 'building') { if (i !== raw.jobs.length - 1 || j.completedAt !== null || j.progress >= j.duration || j.progress > s.elapsed - j.startedAt + 1e-7) fail(); }
    else {
      if (!finite(j.completedAt) || j.completedAt < j.startedAt + j.duration - 1e-7 || j.completedAt > s.elapsed || j.progress !== j.duration) fail();
      completedCost += j.cost; expectedStage = d.to; lastAt = j.completedAt; completed.push(j);
    }
  }
  if (raw.stage !== expectedStage || raw.routeId !== expectedRoute || !close(raw.investedLivingMassKg, raw.automaticGrowthKg + completedCost) || raw.automaticGrowthKg > raw.gatheredKg * (original.version >= 2 ? .65 : .5) * (1 + 1e-9) || raw.automaticGrowthKg > 1 || raw.gatheredKg > (s.stats?.gathered ?? Infinity) * (1 + 1e-9)) fail();
  if ((raw.stage === 'emerged' ? completed.at(-1)?.completedAt : null) !== raw.emergedAt || raw.stage === 'frozen' && (raw.surveyed || raw.automaticGrowthKg || raw.gatheredKg)) fail();
  const milestoneRows = raw.history.filter(h => h.kind === 'stage'), observations = raw.history.filter(h => h.kind === 'observation');
  if (milestoneRows.length !== completed.length || observations.length !== (raw.surveyed ? 1 : 0) || completed.some(j => j.id === 'habitat') && !raw.surveyed) fail();
  let historyTime = 0;
  for (const h of raw.history) {
    shape(h, ['kind','id','stage','at','siteId','text','paid']);
    if (!finite(h.at) || h.at < historyTime || h.at > s.elapsed || h.siteId !== raw.siteId) fail();
    historyTime = h.at;
    if (h.kind === 'observation') {
      if (h.id !== 'gradient' || !['cell','colony','habitat','tissue'].includes(h.stage) || h.paid !== 0 || h.text !== 'The awakened life sensed a nearby gradient and found a richer local film.') fail();
      const reached = completed.filter(j => j.completedAt <= h.at).at(-1)?.to;
      if (!reached || MICROBIAL_STAGES.findIndex(x => x.id === h.stage) > MICROBIAL_STAGES.findIndex(x => x.id === reached)) fail();
    } else if (h.kind !== 'stage') fail();
  }
  for (let i = 0; i < completed.length; i++) { const j = completed[i], h = milestoneRows[i], d = definition(j.id); if (h.id !== j.id || h.stage !== j.to || h.at !== j.completedAt || h.paid !== j.cost || h.text !== d.text) fail(); }
  const habitatJob = raw.jobs.find(j => j.id === 'habitat');
  if (habitatJob && (!observations[0] || observations[0].at > habitatJob.startedAt)) fail();
  if (raw.jobs.reduce((sum, job) => sum + job.cost, 0) + raw.automaticGrowthKg + (restoredCellular?.spentKg || 0) + (original.physiology?.spentKg || 0) + (restoredCellular?.habitat?.tissueConsumedKg || 0) > (s.stats?.spent ?? Infinity) * (1 + 1e-9)) fail();
  if (raw.stage !== 'emerged' && ((s.projects || []).length || (s.discoveries || []).length || Object.values(at(s, raw.siteId)?.organs || {}).some(Boolean))) fail();
  if (restoredCellular) return structuredClone(original);
  return original.version === 2 ? structuredClone(original) : { ...structuredClone(raw), version: 2, economy: { allocation: 'reserve', access: 'sheltered', grandfathered: true, sensedSeconds: raw.surveyed ? 8 : 0, pocketUsedKg: 0 } };
}

/** Legacy retained mass dilutes; fresh templates occupy a subset of paid later
 * anatomy. Both are local and retain an ongoing maintenance tradeoff. */
export function microbialAdultEffects(s, siteId = s.microbialOrigin?.siteId) {
  const m = current(s), c = m?.cellular;
  const neutral = { siteId: m?.siteId, intakeMultiplier: 1, maintenanceMultiplier: 1, adaptedMassKg: 0 };
  if(m?.version===4 && m.stage==='emerged' && siteId===m.siteId){
    const site=at(s,m.siteId);if(!site?.owned||site.ruined||site.health<=0)return neutral;
    const anatomy=Object.values(site.organCosts || {}).flat().reduce((sum,cost)=>sum+(finite(cost)?cost:0),0)+(site.infrastructureCost || 0);
    return {...neutral,...physiologyAdultEffects(m,anatomy),capabilities:cellularCapabilities(m),metabolism:c?.metabolism,adaptedMassKg:c?.adaptedMassKg || 0,adaptation:c?.adaptation};
  }
  if (!c?.adaptation || m.stage !== 'emerged' || siteId !== m.siteId) return neutral;
  const site = at(s,m.siteId); if (!site?.owned || site.ruined || site.health <= 0) return neutral;
  const anatomy = Object.values(site.organCosts || {}).flat().reduce((sum, cost) => sum + (finite(cost) ? cost : 0), 0) + (site.infrastructureCost || 0);
  const body = Math.max(1, livingMass(m) + c.structuralMassKg + anatomy);
  const share = Math.min(.15, c.adaptedMassKg / body);
  return { siteId: m.siteId, intakeMultiplier: 1 + share * (c.adaptation === 'ferment' ? .6 : c.adaptation === 'membrane' ? .4 : .2), maintenanceMultiplier: 1 + share * (c.adaptation === 'photo' ? -.2 : c.adaptation === 'ferment' ? .3 : .15), adaptedMassKg: c.adaptedMassKg, adaptation: c.adaptation };
}
