#!/usr/bin/env node
/**
 * Bounded v0.45 earned continuation. This file authors a PLAYER POLICY, not a
 * game state. All game writes are public act(), restoreGame(), or step(.25).
 *
 * Inspect without acting or stepping:
 *   node scripts/planetary-mind-continuation-probe.mjs --plan-only=true
 * First earned segment (new output directory; external timeout recommended):
 *   timeout --signal=TERM --kill-after=20s 210s node \
 *     scripts/planetary-mind-continuation-probe.mjs \
 *     --output=artifacts/planetary-mind-v045/initial-support-01 \
 *     --seconds=900 --wall=180 --stop=initial-support
 * Inspect the next finite capture/support/front commitment without stepping:
 *   node scripts/planetary-mind-continuation-probe.mjs \
 *     --start=artifacts/planetary-mind-v045/initial-support-01/final.json \
 *     --stage=retention-scale --plan-only=true
 * The retention-scale preset caps its new support at 180 billion kg, its
 * captures at 10 million plus 999,000, and new fronts at five explicit theaters.
 * --stage=retention-100m instead targets 80M retained in East/South Africa and
 * 20M in the Andes, with at most 1.8T kg new support and a 100M useful milestone.
 * Its whole support lots wait briefly for real resupply when necessary. China
 * and Northeast losing attempts withdraw through their paid native controls.
 * --stage=retention-500m explicitly funds three existing routes and shipments,
 * then whole support lots for 200M Africa, 50M Andes and 250M South Asia.
 * Two specified exhausted feeding surpluses reclaim only after real departure.
 * Later larger stages require an explicit authored --policy file; the 4B/2B
 * route goals do not authorize buying all that anatomy in one hidden command.
 * Resume the exact final.json, or any checkpoint with its adjacent manifest,
 * into a NEW output directory. Commands are NOT replayed over a snapshot.
 * The explicitly selected final-hunt phase may accept only the native planetary-organism ending.
 * No unselected terminal action, protected identity decision, mutation purchase, global
 * knowledge injection, material grant, historical replay, or browser is used.
 */
import {planetaryLocalFuelMaintenance} from '../src/planetary-local-fuel-maintenance.js';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {act, step, getView, restoreGame, quotePlanetaryInvasion} from '../src/engine.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
import {PLANETARY_METABOLISM as M} from '../src/planetary-metabolism-content.js';
import {PLANETARY_SUBSTRATE as G} from '../src/planetary-substrate-content.js';
import {planetaryNamedGarrison, planetaryMetabolismReserveFloor, planetaryMetabolismOperationalArteries} from '../src/planetary-metabolism.js';
import {PLANETARY_NEURAL_SUPPORT as N, planetaryNeuralSupportProof} from '../src/planetary-neural-support.js';
import {planetaryNeuralHarvestProof} from '../src/planetary-neural-harvest.js';
import {planetaryWarHarvestAccess, planetaryWarCaptureCapacity} from '../src/planetary-war.js';
import {MIND_LOGISTICS_ROUTES, uncommittedLogisticsRoutes, logisticsPayload, logisticsReceiverReady, planMindLogistics, planMindFocus, planPaidSurvivorRecovery, routineWorkProjection, NORTHERN_FOOD_PACKAGE, AFRICAN_HYBRID_PACKAGE, CONTINENTAL_EARTH_PACKAGE, GEOLOGICAL_ANCHOR_PACKAGE, SENSES_WESTASIA_PACKAGE, NORTHASIA_FOLLOWON_PACKAGE, TWO_WORKER_FOLLOWON_PACKAGE, RENEWED_PRODUCTIVE_PACKAGE, FINAL_RESISTANCE_PACKAGE, FINAL_RESISTANCE_SELECTION, PREDATORY_ANATOMY_PACKAGE, CENTRAL_INDUSTRY_PACKAGE, WORLD_HARVEST_PACKAGE, namedRenewalPrefixProof, paidShipmentQueueProgress, packageAssaultPayload, logisticsConstructionPayload, planNorthernFoodPackage, geologicalLotActions, geologicalNativeReceipt} from './helpers/planetary-mind-logistics.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_START = 'tests/fixtures/planetary-invasion-v044/earned-nuclear-attention-v1.json.gz.b64';
const STEP = .25, EPS = 1e-7;
const sha256 = value => createHash('sha256').update(value).digest('hex');
const values = value => Object.values(value || {});
const rows = value => Array.isArray(value) ? value : [];
const sum = items => items.reduce((total, item) => total + item, 0);
const mass = body => sum(values(body?.roles));
// Native bounded orders snap their own processed amount to their paid limit.
// Prefer that source-local receipt; cumulative theater sums can differ by a
// few ULPs and must not purchase another full order for a sub-gram remainder.
export function boundedFoodCompletion(order, {goalKg, harvestedKg, startedAt}) {
  const toleranceKg = Math.max(EPS, Math.abs(goalKg) * Number.EPSILON * 64);
  const receiptComplete = !!order && order.startedAt >= startedAt && !order.sourceSiteId && !order.sourceDomainId
    && order.enabled === false && order.processedKg === order.limitKg && order.limitKg + toleranceKg >= goalKg;
  return {completed: receiptComplete || harvestedKg + toleranceKg >= goalKg,
    basis: receiptComplete ? 'completed-native-bounded-order' : harvestedKg + toleranceKg >= goalKg ? 'magnitude-scaled-cumulative-receipt' : 'unfinished',
    goalKg, harvestedKg, toleranceKg,
    ...(receiptComplete ? {nativeOrder: {startedAt: order.startedAt, limitKg: order.limitKg, processedKg: order.processedKg, setupFuelKg: order.setupFuelKg}} : {})};
}
const active = operation => ['deploying', 'fighting', 'custody', 'returning'].includes(operation?.status);
// Native war returns end as withdrawn; freight returns end as returned. Never
// infer either owner's terminal result from a controller intention or ETA.
export function nativeWarOutcome(operation) {
  if (!operation || !['won','defeated','withdrawn'].includes(operation.status) || !Number.isFinite(operation.endedAt)) return null;
  return {id:operation.id,status:operation.status,endedAt:operation.endedAt,capturedPeople:operation.capturedPeople||0,securedAreaKm2:operation.securedAreaKm2||0,lostKg:operation.lostKg||0};
}
const byId = new Map(PLANETARY_THEATERS.map(theater => [theater.id, theater]));
const readJSON = filename => JSON.parse(fs.readFileSync(filename, 'utf8'));
const resolve = filename => path.resolve(ROOT, filename);
const decode = filename => filename.endsWith('.gz.b64')
  ? gunzipSync(Buffer.from(fs.readFileSync(filename, 'utf8').trim(), 'base64'))
  : fs.readFileSync(filename);

export const DEFAULT_MIND_POLICY = Object.freeze({
  version: 1,
  name: 'retained-first-hybrid-staged',
  stage: 'initial-support',
  retainedIdentityBudget: 4e9,
  grownEquivalentGoal: 2e9,
  initialSupportEquivalentsPerHolder: 1e6,
  initialSupportHolderLimit: 6,
  maximumInitialSupportKg: 1e12,
  localReserveInvestmentFraction: .2,
  maintenanceRunwaySeconds: 600,
  reviewSeconds: 10,
  checkpointSeconds: 60,
  ownedWorkStallSeconds: 30,
  noProgressSeconds: 120,
  maximumBootstrapWaitSeconds: 900,
  retentionBatchPeople: 1e7,
  retentionMilestonePeople: 1e7,
  maximumSegmentSupportKg: 2e12,
  captureCustodyRunwaySeconds: 600,
  war: 'existing-only',
  supportTheaterIds: [],
  warTheaterIds: [],
  captureCeilingsByTheater: {},
});

const PAID_SURVIVORS_RECOVERY = Object.freeze({
  id: 'south-asia-paid-survivors', originStateSha256: '0cc9157a3120a87e5f73edb4deb919310a7f5e9404d793e7bc419b02c58ef113',
  inheritedPolicySha256: '1ecd553192d4f51c21afa202deb73cb7ab8bb27881a665a4f9236069f9cc1dc8',
  theaterId: 'as_south', broodId: 'neural-support-12', operationId: 'planetary-assault-981',
  originalSupportKg: 5e12, maximumLossFraction: .01, supportReadyAt: 23663, supportDeadlineAt: 23693,
  protection: 'radiation-repair', maximumProtectionFuelKg: 1.6e11,
  reclaimTheaterId: 'ocn_southern', reclaimKg: 1e13, reclaimMaximumSeconds: 900,
  releaseUnallocatedLivingCaptives: true, automaticReplacementSupportKg: 0,
});

function paidSurvivorBalance(s, recovery) {
  const holder = s.planetaryNeuralSupport?.holders?.[recovery.theaterId];
  const developingKg = sum(rows(holder?.broods).filter(b => b.kind === 'support').map(b => b.kg));
  const matureKg = holder?.supportKg || 0, survivingKg = matureKg + developingKg;
  return {matureKg, developingKg, survivingKg, lostKg: Math.max(0, recovery.originalSupportKg - survivingKg),
    lossFraction: Math.max(0, recovery.originalSupportKg - survivingKg) / recovery.originalSupportKg};
}

function assessPaidSurvivorCustody(s, operation, policy, previous) {
  const recovery = policy.lossRecovery, id = recovery.theaterId, holder = s.planetaryNeuralSupport.holders[id], body = s.planetaryMetabolism.nodes[id];
  const balance = paidSurvivorBalance(s, recovery), fail = blocked => ({waiting: false, blocked});
  if (balance.lossFraction > recovery.maximumLossFraction) return fail(`The original paid batch lost ${balance.lostKg} kg, exceeding its explicit ${recovery.maximumLossFraction * 100}% survival budget.`);
  const broods = rows(holder?.broods).filter(b => b.kind === 'support');
  if (!broods.length) return {waiting: false, evidence: {...balance, reason: 'Original paid support matured; only its surviving capacity may set the smaller retained cohort.'}};
  if (broods.length !== 1 || broods[0].id !== recovery.broodId || broods[0].readyAt !== recovery.supportReadyAt) return fail('The explicitly protected original support identity or biological deadline changed.');
  if (!(holder.operatingFactor >= .999 && body.operatingFactor >= .999) || holder.mode !== 'full') return fail('The protected paid support is not fully active and supplied.');
  const escrow = rows(s.planetaryMetabolism.reservations).find(r => r.id === operation.reservationId && r.status === 'reserved');
  if (!escrow || escrow.operationId !== operation.id || escrow.defenseKg < 1000) return fail('The original paid custody guard is missing or no longer viable.');
  const workKg = broods[0].workKg, completedWorkKg = workKg + balance.matureKg * N.workPerKg;
  const priorWork = previous ? previous.completedWorkKg ?? previous.workKg + (previous.matureSupportKg || 0) * N.workPerKg : completedWorkKg;
  const interval = previous ? s.elapsed - previous.observedAt : 0, delta = completedWorkKg - priorWork;
  if (previous && delta < -Math.max(EPS, Math.abs(priorWork) * 1e-10)
    && !(s.elapsed < broods[0].readyAt && workKg >= balance.developingKg * N.workPerKg - Math.max(EPS, balance.developingKg * N.workPerKg * 1e-10))) return fail('Actual support loss exceeded paid work gained; negative net construction progress needs a new decision.');
  const remainingWorkKg = Math.max(0, balance.developingKg * N.workPerKg - workKg);
  const rate = interval > 0 ? delta / interval : previous?.rateKgPerSecond || 0;
  const lastWorkAt = delta > EPS ? s.elapsed : previous?.lastWorkAt ?? s.elapsed;
  if (remainingWorkKg > EPS && s.elapsed - lastWorkAt >= policy.ownedWorkStallSeconds) return fail('Protected support has no positive net paid work inside the bounded progress window.');
  const deadlineAt = recovery.supportDeadlineAt;
  if (s.elapsed >= deadlineAt || rate > 0 && s.elapsed + remainingWorkKg / rate > deadlineAt + EPS) return fail(`The surviving support cannot finish by its unchanged native deadline ${deadlineAt}.`);
  const waitSeconds = deadlineAt - s.elapsed + policy.reviewSeconds;
  const guardRate = escrow.defenseKg * M.upkeepFuelKgPerTissueKgSecond * (escrow.armorFactor > 1 ? 1.2 : 1);
  const returnFuelKg = (escrow.assaultKg + escrow.infiltrationKg + escrow.defenseKg) * (operation.route?.movementFuelPerKg || 0);
  const requiredCustodyFuelKg = guardRate * waitSeconds + returnFuelKg;
  const bodyQuote = quotePlanetaryInvasion(s, 'planetary-metabolism-adapt', {theaterId: id, capability: recovery.protection});
  const bodyUpkeep = bodyQuote.upkeepFuelKgPerSecondAfter || mass(body) * M.upkeepFuelKgPerTissueKgSecond * 1.2 * 1.25;
  const requiredLocalFuelKg = (localUpkeep(s, body) + Math.max(0, bodyUpkeep - mass(body) * M.upkeepFuelKgPerTissueKgSecond)) * waitSeconds + remainingWorkKg * M.processingFuelKgPerRawKg;
  if (escrow.fuelKg < requiredCustodyFuelKg || body.fuelKg < requiredLocalFuelKg) return fail('Actual guard/return escrow or local maintenance/construction fuel cannot fund the unchanged support deadline.');
  return {waiting: true, reason: `Protected original support is progressing with ${balance.lostKg} kg real loss inside its explicit 1% budget; due by ${deadlineAt}.`,
    evidence: {operationId: operation.id, theaterId: id, broodIds: [recovery.broodId], observedAt: s.elapsed,
      workKg, completedWorkKg, developingKg: balance.developingKg, matureSupportKg: balance.matureKg,
      ...balance, lastWorkAt, rateKgPerSecond: rate || previous?.rateKgPerSecond || 0,
      readyAt: recovery.supportReadyAt, deadlineAt, remainingWorkKg, requiredCustodyFuelKg, custodyFuelKg: escrow.fuelKg, requiredLocalFuelKg}};
}

function sourceManifest() {
  return fs.readdirSync(resolve('src'), {recursive: true})
    .filter(name => name.endsWith('.js')).sort()
    .map(name => ({path: `src/${name}`, sha256: sha256(fs.readFileSync(resolve(`src/${name}`)))}))
    .concat([{path: 'scripts/helpers/planetary-mind-logistics.mjs', sha256: sha256(fs.readFileSync(resolve('scripts/helpers/planetary-mind-logistics.mjs')))}]);
}

function checkoutIdentity() {
  try { return {gitCommit: execFileSync('git', ['rev-parse', 'HEAD'], {cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore']}).toString().trim(), gitAvailable: true}; }
  catch { return {gitCommit: null, gitAvailable: false, limitation: 'This cloud source copy has no Git metadata. Exact runtime-file hashes and runner hash, not an inferred commit, identify the exercised source.'}; }
}

function readPolicy(filename, stage, recoveryName) {
  const supplied = filename ? readJSON(resolve(filename)) : {};
  const optionalFields = ['retainedTargetsByTheater', 'withdrawTheaterIds', 'withdrawLossFraction', 'maximumResupplyWaitSeconds', 'logisticsRoutes', 'logisticsReclaims', 'maximumLogisticsConstructionSeconds', 'maximumLogisticsTravelSeconds', 'maximumLogisticsRecoverySeconds', 'maximumLogisticsLossFraction', 'captureSourceSitesByTheater', 'lossRecovery', 'foodPackage', 'captureGuardKgPerPerson', 'captureMatureSupportFirst'];
  for (const key of Object.keys(supplied)) assert(Object.hasOwn(DEFAULT_MIND_POLICY, key) || optionalFields.includes(key), `Unknown policy field: ${key}`);
  const selectedStage = stage || supplied.stage || DEFAULT_MIND_POLICY.stage;
  assert(['initial-support', 'retention-scale', 'retention-100m', 'retention-500m', 'northern-food', 'african-hybrid', 'continental-earth', 'geological-anchors', 'continental-senses', 'north-asian-followon', 'two-worker-fronts', 'renewed-productive-fronts', 'final-resistance', 'predatory-anatomy', 'central-industry', 'world-harvest'].includes(selectedStage), 'Choose initial-support, retention-scale, retention-100m or retention-500m.');
  const stageDefaults = selectedStage === 'world-harvest' ? {
    war:'existing-only',supportTheaterIds:[],retainedTargetsByTheater:{},captureCeilingsByTheater:{},localReserveInvestmentFraction:1,warTheaterIds:[],
    logisticsRoutes:structuredClone(WORLD_HARVEST_PACKAGE.routes),logisticsReclaims:structuredClone(WORLD_HARVEST_PACKAGE.reclaims),maximumLogisticsConstructionSeconds:900,maximumLogisticsTravelSeconds:1800,maximumLogisticsRecoverySeconds:900,maximumLogisticsLossFraction:.02,foodPackage:structuredClone(WORLD_HARVEST_PACKAGE)
  } : selectedStage === 'central-industry' ? {
    war:'existing-only',supportTheaterIds:[],retainedTargetsByTheater:{},captureCeilingsByTheater:{},localReserveInvestmentFraction:1,warTheaterIds:[],
    logisticsRoutes:structuredClone(CENTRAL_INDUSTRY_PACKAGE.routes),logisticsReclaims:structuredClone(CENTRAL_INDUSTRY_PACKAGE.reclaims),maximumLogisticsConstructionSeconds:900,maximumLogisticsTravelSeconds:1800,maximumLogisticsRecoverySeconds:900,maximumLogisticsLossFraction:.02,foodPackage:structuredClone(CENTRAL_INDUSTRY_PACKAGE)
  } : selectedStage === 'predatory-anatomy' ? {
    war:'existing-only',supportTheaterIds:[],retainedTargetsByTheater:{},captureCeilingsByTheater:{},localReserveInvestmentFraction:1,warTheaterIds:[],
    logisticsRoutes:structuredClone(PREDATORY_ANATOMY_PACKAGE.routes),logisticsReclaims:structuredClone(PREDATORY_ANATOMY_PACKAGE.reclaims),maximumLogisticsConstructionSeconds:900,maximumLogisticsTravelSeconds:1800,maximumLogisticsRecoverySeconds:900,maximumLogisticsLossFraction:.02,foodPackage:structuredClone(PREDATORY_ANATOMY_PACKAGE)
  } : selectedStage === 'final-resistance' ? {
    war:'existing-only',supportTheaterIds:[],retainedTargetsByTheater:{},captureCeilingsByTheater:{},localReserveInvestmentFraction:1,warTheaterIds:[],
    logisticsRoutes:structuredClone(FINAL_RESISTANCE_PACKAGE.routes),logisticsReclaims:structuredClone(FINAL_RESISTANCE_PACKAGE.reclaims),maximumLogisticsConstructionSeconds:900,maximumLogisticsTravelSeconds:1800,maximumLogisticsRecoverySeconds:900,maximumLogisticsLossFraction:.02,foodPackage:structuredClone(FINAL_RESISTANCE_PACKAGE)
  } : selectedStage === 'renewed-productive-fronts' ? {
    war:'existing-only',supportTheaterIds:[],retainedTargetsByTheater:{},captureCeilingsByTheater:{},localReserveInvestmentFraction:1,warTheaterIds:[],
    logisticsRoutes:structuredClone(RENEWED_PRODUCTIVE_PACKAGE.routes),logisticsReclaims:structuredClone(RENEWED_PRODUCTIVE_PACKAGE.reclaims),maximumLogisticsConstructionSeconds:900,maximumLogisticsTravelSeconds:1800,maximumLogisticsRecoverySeconds:900,maximumLogisticsLossFraction:.02,foodPackage:structuredClone(RENEWED_PRODUCTIVE_PACKAGE)
  } : selectedStage === 'two-worker-fronts' ? {
    war:'existing-only',supportTheaterIds:[],retainedTargetsByTheater:{},captureCeilingsByTheater:{},localReserveInvestmentFraction:1,warTheaterIds:[],
    logisticsRoutes:structuredClone(TWO_WORKER_FOLLOWON_PACKAGE.routes),logisticsReclaims:[],maximumLogisticsConstructionSeconds:900,maximumLogisticsTravelSeconds:1800,maximumLogisticsRecoverySeconds:900,maximumLogisticsLossFraction:.02,foodPackage:structuredClone(TWO_WORKER_FOLLOWON_PACKAGE)
  } : selectedStage === 'north-asian-followon' ? {
    war:'existing-only',supportTheaterIds:[],retainedTargetsByTheater:{},captureCeilingsByTheater:{},localReserveInvestmentFraction:1,warTheaterIds:[],
    logisticsRoutes:structuredClone(NORTHASIA_FOLLOWON_PACKAGE.routes),logisticsReclaims:[],maximumLogisticsConstructionSeconds:900,maximumLogisticsTravelSeconds:1800,maximumLogisticsRecoverySeconds:900,maximumLogisticsLossFraction:.02,foodPackage:structuredClone(NORTHASIA_FOLLOWON_PACKAGE)
  } : selectedStage === 'continental-senses' ? {
    war: 'existing-only', supportTheaterIds: [], retainedTargetsByTheater: {}, captureCeilingsByTheater: {}, localReserveInvestmentFraction: 1, warTheaterIds: [],
    logisticsRoutes: structuredClone(SENSES_WESTASIA_PACKAGE.routes), logisticsReclaims: [],
    maximumLogisticsConstructionSeconds: 900, maximumLogisticsTravelSeconds: 1800, maximumLogisticsRecoverySeconds: 900, maximumLogisticsLossFraction: .02, foodPackage: structuredClone(SENSES_WESTASIA_PACKAGE)
  } : selectedStage === 'geological-anchors' ? {
    war: 'existing-only', supportTheaterIds: [], retainedTargetsByTheater: {}, captureCeilingsByTheater: {}, localReserveInvestmentFraction: 1, warTheaterIds: [],
    logisticsRoutes: structuredClone(GEOLOGICAL_ANCHOR_PACKAGE.routes), logisticsReclaims: structuredClone(GEOLOGICAL_ANCHOR_PACKAGE.reclaims),
    maximumLogisticsConstructionSeconds: 900, maximumLogisticsTravelSeconds: 3300, maximumLogisticsRecoverySeconds: 900, maximumLogisticsLossFraction: .02,
    foodPackage: structuredClone(GEOLOGICAL_ANCHOR_PACKAGE)
  } : selectedStage === 'continental-earth' ? {
    war: 'existing-only', supportTheaterIds: [], retainedTargetsByTheater: {}, captureCeilingsByTheater: {},
    localReserveInvestmentFraction: 1, warTheaterIds: [],
    logisticsRoutes: structuredClone(CONTINENTAL_EARTH_PACKAGE.routes), logisticsReclaims: structuredClone(CONTINENTAL_EARTH_PACKAGE.reclaims),
    maximumLogisticsConstructionSeconds: 900, maximumLogisticsTravelSeconds: 3300, maximumLogisticsRecoverySeconds: 900,
    maximumLogisticsLossFraction: .02, foodPackage: structuredClone(CONTINENTAL_EARTH_PACKAGE)
  } : selectedStage === 'african-hybrid' ? {
    war: 'continue', initialSupportEquivalentsPerHolder: 6e8, initialSupportHolderLimit: 1,
    maximumInitialSupportKg: 12e12, maximumSegmentSupportKg: 24.5e12, localReserveInvestmentFraction: 1,
    retentionBatchPeople: 6e8, retentionMilestonePeople: 6e8, captureCustodyRunwaySeconds: 600,
    supportTheaterIds: ['af_east_south'], retainedTargetsByTheater: {af_east_south: 8e8}, captureCeilingsByTheater: {af_east_south: 6e8},
    captureGuardKgPerPerson: 20, captureMatureSupportFirst: true,
    warTheaterIds: ['af_north', 'as_southeast', 'sa_amazon'], withdrawTheaterIds: ['as_china', 'as_northeast'], withdrawLossFraction: .5,
    maximumResupplyWaitSeconds: 120, logisticsRoutes: structuredClone(AFRICAN_HYBRID_PACKAGE.routes), logisticsReclaims: structuredClone(AFRICAN_HYBRID_PACKAGE.reclaims),
    maximumLogisticsConstructionSeconds: 600, maximumLogisticsTravelSeconds: 3300, maximumLogisticsRecoverySeconds: 900,
    maximumLogisticsLossFraction: .02, foodPackage: structuredClone(AFRICAN_HYBRID_PACKAGE)
  } : selectedStage === 'northern-food' ? {
    war: 'continue', initialSupportEquivalentsPerHolder: 7e8, initialSupportHolderLimit: 1,
    maximumInitialSupportKg: 14e12, maximumSegmentSupportKg: 14e12, localReserveInvestmentFraction: 1,
    retentionBatchPeople: 7e8, retentionMilestonePeople: 7e8, captureCustodyRunwaySeconds: 600,
    supportTheaterIds: ['as_southeast'], retainedTargetsByTheater: {as_southeast: 7e8},
    captureCeilingsByTheater: {as_southeast: 7e8}, captureGuardKgPerPerson: 20, captureMatureSupportFirst: true,
    warTheaterIds: ['af_north', 'as_southeast', 'sa_amazon'], withdrawTheaterIds: ['as_china', 'as_northeast'],
    withdrawLossFraction: .5, maximumResupplyWaitSeconds: 120, logisticsRoutes: structuredClone(NORTHERN_FOOD_PACKAGE.routes),
    logisticsReclaims: [], maximumLogisticsConstructionSeconds: 600, maximumLogisticsTravelSeconds: 3300,
    maximumLogisticsRecoverySeconds: 900, maximumLogisticsLossFraction: .02, foodPackage: structuredClone(NORTHERN_FOOD_PACKAGE)
  } : selectedStage === 'retention-scale' ? {war: 'continue', initialSupportEquivalentsPerHolder: 1e7,
    initialSupportHolderLimit: 1, localReserveInvestmentFraction: .35, maximumSegmentSupportKg: 180e9,
    supportTheaterIds: ['af_east_south'], warTheaterIds: ['af_north', 'as_southeast', 'as_china', 'sa_amazon', 'as_northeast'],
    captureCeilingsByTheater: {af_east_south: 1e7, sa_southern: 999000}} : selectedStage === 'retention-100m' ? {
    war: 'continue', initialSupportEquivalentsPerHolder: 8e7, initialSupportHolderLimit: 2,
    maximumInitialSupportKg: 1.8e12, maximumSegmentSupportKg: 1.8e12, localReserveInvestmentFraction: 1,
    retentionBatchPeople: 1e8, retentionMilestonePeople: 1e8, captureCustodyRunwaySeconds: 900,
    supportTheaterIds: ['af_east_south', 'sa_andes'], retainedTargetsByTheater: {af_east_south: 8e7, sa_andes: 2e7},
    captureCeilingsByTheater: {af_east_south: 8e7, sa_andes: 2e7},
    warTheaterIds: ['af_north', 'as_southeast', 'sa_amazon'],
    withdrawTheaterIds: ['as_china', 'as_northeast'], withdrawLossFraction: .5, maximumResupplyWaitSeconds: 120} : selectedStage === 'retention-500m' ? {
    war: 'continue', initialSupportEquivalentsPerHolder: 25e7, initialSupportHolderLimit: 3,
    maximumInitialSupportKg: 8e12, maximumSegmentSupportKg: 8e12, localReserveInvestmentFraction: 1,
    retentionBatchPeople: 25e7, retentionMilestonePeople: 5e8, captureCustodyRunwaySeconds: 900,
    supportTheaterIds: ['af_east_south', 'sa_andes', 'as_south'],
    retainedTargetsByTheater: {af_east_south: 2e8, sa_andes: 5e7, as_south: 25e7},
    captureCeilingsByTheater: {af_east_south: 12e7, sa_andes: 3e7, as_south: 249990000},
    captureSourceSitesByTheater: {as_south: ['granary', 'metropolis']},
    warTheaterIds: ['af_north', 'as_southeast', 'sa_amazon'], withdrawTheaterIds: ['as_china', 'as_northeast'],
    withdrawLossFraction: .5, maximumResupplyWaitSeconds: 120,
    logisticsRoutes: structuredClone(MIND_LOGISTICS_ROUTES),
    logisticsReclaims: [
      {routeId: 'indian-to-south-asia', theaterId: 'ocn_indian', role: 'feeding', amountKg: 15371238861507.775, maximumSeconds: 900},
      {routeId: 'south-atlantic-to-africa', theaterId: 'ocn_s_atlantic', role: 'feeding', amountKg: 7956805042242.049, maximumSeconds: 900}],
    maximumLogisticsConstructionSeconds: 600, maximumLogisticsTravelSeconds: 2400,
    maximumLogisticsRecoverySeconds: 600, maximumLogisticsLossFraction: .02} : {};
  const policy = {...DEFAULT_MIND_POLICY, ...stageDefaults, ...supplied, stage: selectedStage};
  if (recoveryName) { assert.equal(recoveryName, PAID_SURVIVORS_RECOVERY.id); assert.equal(selectedStage, 'retention-500m'); policy.lossRecovery = structuredClone(PAID_SURVIVORS_RECOVERY); }
  if (policy.lossRecovery) {assert.equal(selectedStage, 'retention-500m'); assert.deepEqual(policy.lossRecovery, PAID_SURVIVORS_RECOVERY);}
  assert.equal(policy.version, 1);
  assert(typeof policy.name === 'string' && policy.name.length > 0 && policy.name.length < 100);
  for (const key of ['retainedIdentityBudget', 'grownEquivalentGoal', 'initialSupportEquivalentsPerHolder', 'initialSupportHolderLimit', 'retentionBatchPeople', 'retentionMilestonePeople']) {
    assert(Number.isSafeInteger(policy[key]) && policy[key] >= 0, `Invalid ${key}`);
  }
  assert(policy.retainedIdentityBudget > 0 && policy.retainedIdentityBudget <= 8.5e9);
  assert(policy.grownEquivalentGoal <= 1e10);
  assert(policy.initialSupportEquivalentsPerHolder > 0 && policy.initialSupportHolderLimit > 0 && policy.initialSupportHolderLimit <= 27);
  assert(Number.isFinite(policy.maximumInitialSupportKg) && policy.maximumInitialSupportKg > 0);
  assert(Number.isFinite(policy.maximumSegmentSupportKg) && policy.maximumSegmentSupportKg > 0 && policy.retentionBatchPeople > 0 && policy.retentionMilestonePeople > 0);
  assert(policy.localReserveInvestmentFraction > 0 && policy.localReserveInvestmentFraction <= (['retention-100m', 'retention-500m', 'northern-food', 'african-hybrid', 'continental-earth', 'geological-anchors', 'continental-senses', 'north-asian-followon', 'two-worker-fronts', 'renewed-productive-fronts', 'final-resistance', 'predatory-anatomy', 'central-industry', 'world-harvest'].includes(selectedStage) ? 1 : .5));
  for (const key of ['maintenanceRunwaySeconds', 'reviewSeconds', 'checkpointSeconds', 'ownedWorkStallSeconds', 'noProgressSeconds', 'maximumBootstrapWaitSeconds', 'captureCustodyRunwaySeconds']) {
    assert(Number.isFinite(policy[key]) && policy[key] >= STEP && policy[key] <= 3600 && policy[key] % STEP === 0, `Invalid ${key}`);
  }
  assert(policy.reviewSeconds <= 30 && policy.ownedWorkStallSeconds >= policy.reviewSeconds);
  assert(['existing-only', 'continue'].includes(policy.war));
  assert(Array.isArray(policy.supportTheaterIds) && policy.supportTheaterIds.every(id => byId.has(id)));
  assert.equal(new Set(policy.supportTheaterIds).size, policy.supportTheaterIds.length);
  assert(Array.isArray(policy.warTheaterIds) && policy.warTheaterIds.every(id => byId.has(id)));
  assert.equal(new Set(policy.warTheaterIds).size, policy.warTheaterIds.length);
  assert(policy.captureCeilingsByTheater && !Array.isArray(policy.captureCeilingsByTheater));
  for (const [id, people] of Object.entries(policy.captureCeilingsByTheater)) assert(byId.has(id) && Number.isSafeInteger(people) && people > 0 && people <= policy.retainedIdentityBudget);
  if (policy.retainedTargetsByTheater) {
    assert(['retention-100m', 'retention-500m', 'northern-food', 'african-hybrid', 'continental-earth', 'geological-anchors', 'continental-senses', 'north-asian-followon', 'two-worker-fronts', 'renewed-productive-fronts', 'final-resistance', 'predatory-anatomy', 'central-industry', 'world-harvest'].includes(selectedStage) && typeof policy.retainedTargetsByTheater === 'object' && !Array.isArray(policy.retainedTargetsByTheater));
    for (const [id, people] of Object.entries(policy.retainedTargetsByTheater)) assert(policy.supportTheaterIds.includes(id) && Number.isSafeInteger(people) && people > 0);
    assert(sum(values(policy.retainedTargetsByTheater)) <= policy.retainedIdentityBudget);
  }
  if (policy.withdrawTheaterIds) assert(Array.isArray(policy.withdrawTheaterIds) && policy.withdrawTheaterIds.every(id => byId.has(id) && !policy.warTheaterIds.includes(id)));
  if (policy.withdrawLossFraction !== undefined) assert(policy.withdrawLossFraction > 0 && policy.withdrawLossFraction <= .8);
  if (policy.maximumResupplyWaitSeconds !== undefined) assert(policy.maximumResupplyWaitSeconds >= policy.reviewSeconds && policy.maximumResupplyWaitSeconds <= 300);
  if (policy.logisticsRoutes) {
    assert(['retention-500m', 'northern-food', 'african-hybrid', 'continental-earth', 'geological-anchors', 'continental-senses', 'north-asian-followon', 'two-worker-fronts', 'renewed-productive-fronts', 'final-resistance', 'predatory-anatomy', 'central-industry', 'world-harvest'].includes(selectedStage));
    assert.deepEqual(policy.logisticsRoutes, selectedStage === 'world-harvest' ? WORLD_HARVEST_PACKAGE.routes : selectedStage === 'central-industry' ? CENTRAL_INDUSTRY_PACKAGE.routes : selectedStage === 'predatory-anatomy' ? PREDATORY_ANATOMY_PACKAGE.routes : selectedStage === 'final-resistance' ? FINAL_RESISTANCE_PACKAGE.routes : selectedStage === 'renewed-productive-fronts' ? RENEWED_PRODUCTIVE_PACKAGE.routes : selectedStage === 'two-worker-fronts' ? TWO_WORKER_FOLLOWON_PACKAGE.routes : selectedStage === 'north-asian-followon' ? NORTHASIA_FOLLOWON_PACKAGE.routes : selectedStage === 'continental-senses' ? SENSES_WESTASIA_PACKAGE.routes : selectedStage === 'geological-anchors' ? GEOLOGICAL_ANCHOR_PACKAGE.routes : selectedStage === 'continental-earth' ? CONTINENTAL_EARTH_PACKAGE.routes : selectedStage === 'african-hybrid' ? AFRICAN_HYBRID_PACKAGE.routes : selectedStage === 'northern-food' ? NORTHERN_FOOD_PACKAGE.routes : MIND_LOGISTICS_ROUTES, 'This stage authorizes exactly the three declared finite routes, not a new giant purchase.');
    assert.deepEqual(policy.logisticsReclaims, stageDefaults.logisticsReclaims, 'Reclamation is bounded to the two approved feeding-only ceilings.');
    if (selectedStage === 'retention-500m') assert.deepEqual(policy.captureSourceSitesByTheater, {as_south: ['granary', 'metropolis']});
    if (['northern-food', 'african-hybrid', 'continental-earth', 'geological-anchors', 'continental-senses', 'north-asian-followon', 'two-worker-fronts', 'renewed-productive-fronts', 'final-resistance', 'predatory-anatomy', 'central-industry', 'world-harvest'].includes(selectedStage)) {assert.deepEqual(policy.foodPackage, selectedStage === 'world-harvest' ? WORLD_HARVEST_PACKAGE : selectedStage === 'central-industry' ? CENTRAL_INDUSTRY_PACKAGE : selectedStage === 'predatory-anatomy' ? PREDATORY_ANATOMY_PACKAGE : selectedStage === 'final-resistance' ? FINAL_RESISTANCE_PACKAGE : selectedStage === 'renewed-productive-fronts' ? RENEWED_PRODUCTIVE_PACKAGE : selectedStage === 'two-worker-fronts' ? TWO_WORKER_FOLLOWON_PACKAGE : selectedStage === 'north-asian-followon' ? NORTHASIA_FOLLOWON_PACKAGE : selectedStage === 'continental-senses' ? SENSES_WESTASIA_PACKAGE : selectedStage === 'geological-anchors' ? GEOLOGICAL_ANCHOR_PACKAGE : selectedStage === 'continental-earth' ? CONTINENTAL_EARTH_PACKAGE : selectedStage === 'african-hybrid' ? AFRICAN_HYBRID_PACKAGE : NORTHERN_FOOD_PACKAGE); if (policy.foodPackage.disposition !== 'food') {assert.equal(policy.captureGuardKgPerPerson, 20); assert.equal(policy.captureMatureSupportFirst, true);}}
    for (const key of ['maximumLogisticsConstructionSeconds', 'maximumLogisticsTravelSeconds', 'maximumLogisticsRecoverySeconds']) assert(policy[key] >= policy.reviewSeconds && policy[key] <= 3600);
    assert(policy.maximumLogisticsLossFraction >= 0 && policy.maximumLogisticsLossFraction <= .05);
  }
  return policy;
}

function verifyJournalPrefix(evidence, directory) {
  if (!evidence.journal) return null;
  const journalFile = path.join(directory, evidence.journalFixture || evidence.journal.file);
  const entries = decode(journalFile).toString('utf8').trim().split('\n').filter(Boolean);
  assert(entries.length >= evidence.journal.records, 'The parent journal prefix is incomplete.');
  let head = null;
  for (let index = 0; index < evidence.journal.records; index++) {
    const {hash, ...record} = JSON.parse(entries[index]);
    assert.equal(record.sequence, index + 1, 'Parent journal sequence differs.');
    assert.equal(record.previousHash, head, 'Parent journal chain differs.');
    assert.equal(hash, sha256(JSON.stringify(record)), 'Parent journal record hash differs.');
    head = hash;
  }
  assert.equal(head, evidence.journal.headHash, 'Parent checkpoint journal head differs.');
  return {verifiedRecords: evidence.journal.records, laterRecordsNotReplayed: entries.length - evidence.journal.records, headHash: head};
}

export function readEarnedMindParent(filename) {
  const start = resolve(filename), raw = decode(start), parsed = JSON.parse(raw);
  const manifest = start.replace(/\.json(?:\.gz\.b64)?$/, '-manifest.json');
  const summary = path.join(path.dirname(start), 'summary.json');
  // An adjacent snapshot manifest takes precedence over a directory summary:
  // resuming an intermediate checkpoint must not accidentally verify final.json.
  const evidencePath = fs.existsSync(manifest) ? manifest : summary;
  assert(fs.existsSync(evidencePath), 'A hashed earned parent manifest or summary is required.');
  const evidence = readJSON(evidencePath);
  assert(/earned|unassisted/.test(evidence.kind || ''), 'The parent is not explicitly classified as earned/unassisted.');
  for (const key of ['resourceGrants', 'bodyGrants', 'authorityGrants']) assert.deepEqual(evidence[key], [], `Parent ${key} must explicitly be empty.`);
  assert.equal(evidence.endingCleared, false, 'Never continue an ending-cleared parent.');
  if (evidence.assistance !== undefined) assert.deepEqual(evidence.assistance, []);
  const expectedHash = evidence.stateSha256 || evidence.sha256 || evidence.finalSha256;
  assert(expectedHash, 'Parent evidence must bind the exact saved bytes.');
  assert.equal(sha256(raw), expectedHash, 'Parent checkpoint bytes differ from their earned evidence.');
  const expectedElapsed = evidence.at ?? evidence.finalNativeSeconds;
  assert.equal(parsed.elapsed, expectedElapsed, 'Parent native elapsed time differs.');
  assert.equal(parsed.ending, null, 'Never clear or reuse a terminal life.');
  return {raw, parsed, evidence, parent: {
    path: path.relative(ROOT, start), sha256: sha256(raw), at: parsed.elapsed,
    evidencePath: path.relative(ROOT, evidencePath), evidenceSha256: sha256(fs.readFileSync(evidencePath)),
    kind: evidence.kind, sourceFingerprint: evidence.sourceFingerprint || null,
    journal: verifyJournalPrefix(evidence, path.dirname(evidencePath)),
    ancestryLimitation: 'Existing immutable parent provenance is verified, not replayed or retroactively certified on current source.',
  }};
}

function holderTotals(s, id) {
  const holder = s.planetaryNeuralSupport?.holders?.[id];
  const neural = s.planetaryNeuralHarvest?.nodes?.[id];
  return {
    supportKg: (holder?.supportKg || 0) + sum(rows(holder?.broods).filter(b => b.kind === 'support').map(b => b.kg)),
    grownKg: (holder?.grownKg || 0) + sum(rows(holder?.broods).filter(b => b.kind === 'grown').map(b => b.kg)),
    retainedKg: (neural?.matureKg || 0) + sum(rows(neural?.broods).map(b => b.kg)),
    heldKg: (holder?.supportKg || 0) + (holder?.grownKg || 0) + sum(rows(holder?.broods).map(b => b.kg)),
  };
}

function localUpkeep(s, r) {
  return planetaryLocalFuelMaintenance(s,r.theaterId).fullHolderFuelKgPerSecond;
}

// Pure watchdog evidence, never a grant or an engine write. A waiting roundup
// must depend on this actual holder's paid work, not a distant construction job.
export function assessFundedCustodyWait(s, operation, policy, previous = null) {
  if (operation.kind !== 'roundup' || operation.status !== 'custody') return {waiting: false};
  if (policy.lossRecovery?.operationId === operation.id) return assessPaidSurvivorCustody(s, operation, policy, previous);
  const id = operation.targetTheaterId, holder = s.planetaryNeuralSupport?.holders?.[id];
  const body = s.planetaryMetabolism?.nodes?.[id];
  const broods = rows(holder?.broods).filter(b => b.kind === 'support');
  if (!broods.length) {
    if (previous && (holder?.supportKg || 0) + EPS < previous.matureSupportKg + previous.developingKg) {
      return {waiting: false, blocked: 'The funded custody support disappeared without its expected mature anatomy.'};
    }
    return {waiting: false}; // Mature capacity must now be used by the controller.
  }
  const fail = blocked => ({waiting: false, blocked});
  if (!(holder.operatingFactor >= .999 && body?.operatingFactor >= .999) || holder.mode === 'rest') return fail(`Custody support at ${id} is not fully supplied and active.`);
  const escrow = rows(s.planetaryMetabolism.reservations).find(r => r.id === operation.reservationId && r.status === 'reserved');
  if (!escrow || escrow.operationId !== operation.id || !(escrow.defenseKg >= 1000)) return fail('The actual paid custody guard is missing.');
  const workKg = sum(broods.map(b => b.workKg)), developingKg = sum(broods.map(b => b.kg));
  if (previous && (developingKg + EPS < previous.developingKg || workKg + EPS < previous.workKg)) return fail('The specific paid custody support lost tissue or completed work; review its actual losses.');
  const remainingWorkKg = Math.max(0, developingKg * N.workPerKg - workKg);
  const broodIds = broods.map(b => b.id).sort(), readyAt = Math.max(...broods.map(b => b.readyAt));
  if (broods.some(b => !Number.isFinite(b.readyAt) || b.readyAt !== b.createdAt + N.supportMaturationSeconds)) return fail('Custody support has no valid paid biological deadline.');
  if (previous && JSON.stringify(previous.broodIds) !== JSON.stringify(broodIds)) return fail('The specific funded custody support batch changed; review the actual surviving allocation.');
  const interval = previous ? s.elapsed - previous.observedAt : s.elapsed - Math.min(...broods.map(b => b.createdAt));
  const delta = workKg - (previous?.workKg || 0), rate = interval > 0 ? Math.max(0, delta / interval) : previous?.rateKgPerSecond || 0;
  const lastWorkAt = delta > EPS ? s.elapsed : previous?.lastWorkAt ?? Math.min(...broods.map(b => b.createdAt));
  if (remainingWorkKg > EPS && s.elapsed - lastWorkAt >= policy.ownedWorkStallSeconds) return fail(`Funded custody support made no paid construction progress for ${s.elapsed - lastWorkAt}s.`);
  if (remainingWorkKg > EPS && !(rate > 0) && !previous) return fail('Custody has no observed positive paid support-work rate; do not assume nominal machinery capacity.');
  const workSeconds = remainingWorkKg > EPS ? remainingWorkKg / (rate || previous?.rateKgPerSecond || 0) : 0;
  const boundedEnd = Math.min(...broods.map(b => b.createdAt + policy.maximumBootstrapWaitSeconds));
  const deadlineAt = previous?.deadlineAt ?? Math.min(boundedEnd, Math.max(readyAt, s.elapsed + workSeconds) + policy.ownedWorkStallSeconds);
  if (!Number.isFinite(deadlineAt) || s.elapsed >= deadlineAt || readyAt > deadlineAt
    || rate > 0 && s.elapsed + workSeconds > deadlineAt + EPS) return fail(`The funded custody support cannot finish by its fixed native deadline ${deadlineAt}.`);
  const waitSeconds = deadlineAt - s.elapsed + policy.reviewSeconds;
  const guardFuelPerSecond = escrow.defenseKg * M.upkeepFuelKgPerTissueKgSecond * (escrow.armorFactor > 1 ? 1.2 : 1);
  const returnFuelKg = (escrow.assaultKg + escrow.infiltrationKg + escrow.defenseKg) * (operation.route?.movementFuelPerKg || 0);
  const requiredCustodyFuelKg = guardFuelPerSecond * waitSeconds + returnFuelKg;
  if (escrow.fuelKg + EPS < requiredCustodyFuelKg) return fail(`Paid custody fuel is ${escrow.fuelKg} kg, below the ${requiredCustodyFuelKg} kg fixed-deadline guard/return requirement.`);
  const requiredLocalFuelKg = localUpkeep(s, body) * waitSeconds + remainingWorkKg * M.processingFuelKgPerRawKg;
  if (body.fuelKg + EPS < requiredLocalFuelKg) return fail(`Local fuel at ${id} cannot pay the remaining support work and existing anatomy through the custody deadline.`);
  return {waiting: true, reason: `Paid custody waits for progressing local support, due no later than native ${deadlineAt}.`,
    evidence: {operationId: operation.id, theaterId: id, broodIds, observedAt: s.elapsed, workKg, developingKg,
      matureSupportKg: previous?.matureSupportKg ?? holder.supportKg, lastWorkAt, rateKgPerSecond: rate || previous?.rateKgPerSecond || 0,
      readyAt, deadlineAt, remainingWorkKg, requiredCustodyFuelKg, custodyFuelKg: escrow.fuelKg, requiredLocalFuelKg}};
}

// Ordinary territorial assaults lack an operation-level enemy-loss counter.
// Attribute the canonical theater delta only for an exclusive local fight and
// an interval without possible feeding-interdiction casualties. Ambiguous
// intervals earn zero watchdog credit, even when global war totals increase.
export function sampleOwnedAssaultAttrition(s, operation, previous = null) {
  const id = operation.targetTheaterId, from = previous?.at ?? s.elapsed;
  const rivals = rows(s.planetaryWar?.assaults).some(o => o.id !== operation.id && o.kind === 'assault' && o.targetTheaterId === id
    && o.startedAt <= s.elapsed && (o.endedAt === null || o.endedAt > from));
  const formationSamples = rows(s.planetaryWar?.formations).filter(f => f.theaterId === id).map(f => ({id: f.id, kind: f.kind, arrivesAt: f.arrivesAt}));
  const arrival = previous && (JSON.stringify(rows(previous.formations).map(f => f.id).sort()) !== JSON.stringify(formationSamples.map(f => f.id).sort())
    || [...rows(previous.formations), ...formationSamples].some(f => f.arrivesAt !== null && f.arrivesAt > from && f.arrivesAt <= s.elapsed));
  const interdiction = [...rows(previous?.formations), ...formationSamples].some(f => f.kind === 'interdict' && f.arrivesAt !== null && f.arrivesAt > from && f.arrivesAt <= s.elapsed)
    || rows(s.planetaryWar?.events).some(e => e.kind === 'feeding-interdicted' && e.theaterId === id && e.at > from && e.at <= s.elapsed);
  const lossUnits = s.planetaryWar?.accounts?.[id]?.confirmedEquipmentLossUnits || 0;
  const eligible = operation.kind === 'assault' && operation.status === 'fighting' && !operation.targetNativeGroupId && !rivals;
  const deltaUnits = previous?.eligible && eligible && !interdiction && !arrival ? Math.max(0, lossUnits - previous.lossUnits) : 0;
  return {operationId: operation.id, theaterId: id, at: s.elapsed, lossUnits, formations: formationSamples, eligible,
    deltaUnits, creditedUnits: (previous?.creditedUnits || 0) + deltaUnits,
    attribution: interdiction || rivals || arrival ? 'ambiguous local interval; no credit' : 'exclusive target-local canonical enemy equipment loss; not own losses or fuel'};
}

function knownCustodySources(s, theater) {
  const id = theater.id;
  const sources = ['population', 'displaced'].map(source => ({kind: 'theater', source,
    payload: {peopleSource: source}, captured: theater.captured || 0,
    people: planetaryWarCaptureCapacity(s, id, {source}).people || 0, retentionAvailable: theater.controlledAreaKm2 > 0}));
  for (const site of rows(theater.namedSites).filter(site => site.discovered && site.controlled && site.garrison?.supplied)) {
    for (const source of ['population', 'displaced']) sources.push({kind: 'named', source, siteId: site.siteId,
      payload: {siteId: site.siteId, peopleSource: source}, captured: site.captured || 0,
      people: planetaryWarCaptureCapacity(s, id, {siteId: site.siteId, source}).people || 0, retentionAvailable: true});
  }
  return sources;
}

function quoteCapture(s, theater, people, source, policy, bodyRow, remainingPackageSeconds = null) {
  const r = s.planetaryMetabolism.nodes[theater.id], defenseKg = Math.min(r.roles.defense * .2, people * (policy.captureGuardKgPerPerson || 100));
  people = Math.min(people, Math.floor(defenseKg / 20));
  if (people <= 0 || defenseKg < 1000) return null;
  const payload = {theaterId: theater.id, ...source.payload, people, defenseKg, fuelKg: r.fuelKg * .1};
  let quote = quotePlanetaryInvasion(s, 'planetary-roundup', payload);
  if (!quote?.ok && !quote?.minimumFuel) return null;
  payload.fuelKg = policy.foodPackage?.captureFuelKg || (quote.minimumFuel || 0) * 1.1 + defenseKg * M.upkeepFuelKgPerTissueKgSecond * Math.max(0, policy.captureCustodyRunwaySeconds - 120);
  if (r.fuelKg - payload.fuelKg < localUpkeep(s, r, bodyRow) * (remainingPackageSeconds ?? policy.foodPackage?.protectedRunwaySeconds ?? policy.maintenanceRunwaySeconds)) return null;
  quote = quotePlanetaryInvasion(s, 'planetary-roundup', payload);
  return quote?.ok ? {action: 'planetary-roundup', payload, quote,
    why: 'Capture an exact eligible local quota using no more than one fifth of free guards. Carry a paid custody runway while separately funded support matures; no identity or food credit occurs on capture.'} : null;
}

function quotedFront(s, theater, policy, bodyRow, remainingPackageSeconds = null) {
  if (policy.warTheaterIds.length && !policy.warTheaterIds.includes(theater.id)) return null;
  const r = s.planetaryMetabolism.nodes[theater.id];
  if (!r || !mass(r) || rows(s.planetaryWar.assaults).some(o => o.sourceTheaterId === theater.id && o.kind !== 'roundup' && active(o))) return null;
  if (policy.retainedTargetsByTheater) {
    const lastAttempt = rows(s.planetaryWar.assaults).filter(o => o.kind === 'assault' && o.sourceTheaterId === theater.id).sort((a, b) => b.startedAt - a.startedAt)[0];
    if (lastAttempt && ['withdrawn', 'defeated'].includes(lastAttempt.status) && !(lastAttempt.securedAreaKm2 > 0)) return null;
  }
  const payload = {sourceTheaterId: theater.id, targetTheaterId: theater.id, assaultKg: r.roles.assault * .5,
    infiltrationKg: r.roles.infiltration * .5, defenseKg: r.roles.defense * .25,
    fuelKg: Math.min(r.fuelKg * .2, mass(r) * .06), objective: theater.id.startsWith('ocn_') ? 'territory' : 'industry'};
  const named = rows(theater.namedSites).find(site => site.discovered && !site.controlled);
  const pursuit = rows(theater.pursuitTargets).find(target => !target.committed);
  const native = rows(theater.nativePursuitTargets).find(target => !target.committed);
  if (theater.controlledAreaKm2 >= theater.initialAreaKm2 - EPS) {
    if (native) Object.assign(payload, {objective: 'pursuit', targetNativeGroupId: native.id, targetSiteId: native.siteId,
      assaultKg: Math.min(payload.assaultKg, Math.max(1000, (native.suggestedAttackKg || native.capitalKg * 2) * 2)),
      infiltrationKg: Math.min(payload.infiltrationKg, 1000), defenseKg: Math.min(payload.defenseKg, 1000)});
    else if (pursuit) Object.assign(payload, {objective: 'pursuit', targetFormationId: pursuit.id});
    else if (named) Object.assign(payload, {strongholdSiteId: named.siteId, objective: s.sites.find(t => t.id === named.siteId)?.owner ? 'industry' : 'territory'});
    else return null;
  }
  let quote = quotePlanetaryInvasion(s, 'planetary-assault', payload);
  if (!quote?.ok && !quote?.minimumFuel) return null;
  payload.fuelKg = (quote.minimumFuel || 0) * 1.25;
  if (r.fuelKg - payload.fuelKg < localUpkeep(s, r, bodyRow) * (remainingPackageSeconds ?? policy.foodPackage?.protectedRunwaySeconds ?? policy.maintenanceRunwaySeconds)) return null;
  quote = quotePlanetaryInvasion(s, 'planetary-assault', payload);
  return quote?.ok ? {action: 'planetary-assault', payload, quote,
    why: 'Continue this observed local front with at most half free assault and a quarter free guards, exact quoted fuel plus margin, and a protected local maintenance runway. No combat tissue or enemy is invented.'} : null;
}

function losingFrontWithdrawals(s, policy) {
  return rows(s.planetaryWar.assaults).filter(o => rows(policy.withdrawTheaterIds).includes(o.targetTheaterId)
    && o.kind === 'assault' && active(o) && o.status !== 'returning'
    && o.lostKg >= o.initialMassKg * policy.withdrawLossFraction).map(o => {
    const payload = {id: o.id};
    return {action: 'planetary-withdraw', payload, quote: quotePlanetaryInvasion(s, 'planetary-withdraw', payload),
      why: `Withdraw this actual ${o.targetTheaterId} attempt after losing ${o.lostKg} of ${o.initialMassKg} kg and securing ${o.securedAreaKm2} km². Surviving tissue follows its paid native return; no new attack here is authorized by this stage.`};
  });
}

function scaleCommandPlan(s, view, policy, allocations = [], captureCommitted = {}, logistics = {}, packageState = {}) {
  if (policy.foodPackage?.disposition === 'food') return [];
  const commands = [], bodies = new Map(view.proof.body.nodes.map(r => [r.theaterId, r]));
  const remainingPackageSeconds = policy.foodPackage?.pairedNeural && packageState.deadlineAt ? Math.max(policy.maintenanceRunwaySeconds, packageState.deadlineAt - s.elapsed) : null;
  const queued = new Map(allocations.map(a => [a.theaterId, a.amountKg]));
  let remaining = Math.max(0, policy.retainedIdentityBudget - planetaryNeuralHarvestProof(s).historicalIdentityEndedPeople);
  for (const theater of view.theaters) {
    const r = s.planetaryMetabolism.nodes[theater.id];
    if (!r || !mass(r) || remaining <= 0) continue;
    const held = holderTotals(s, theater.id), reservedPeople = sum(rows(s.planetaryWar.assaults).filter(o => o.sourceTheaterId === theater.id && o.kind === 'roundup' && active(o)).map(o => Math.max(0, o.requestedPeople - o.capturedPeople)));
    const target = policy.foodPackage?.supportTheaterId === theater.id ? (packageState.cohort?.retainedTargetPeople ?? packageState.cohort?.captureTargetPeople ?? 0) : policy.retainedTargetsByTheater?.[theater.id];
    const heldCaptives = (theater.captured || 0) + sum(rows(theater.namedSites).map(site => site.captured || 0));
    const targetRemaining = policy.retainedTargetsByTheater ? Math.max(0, (target || 0) - (s.planetaryNeuralHarvest?.nodes?.[theater.id]?.sourcePeople || 0) - heldCaptives - reservedPeople) : Infinity;
    const committedSupportSlots = (policy.captureMatureSupportFirst ? (s.planetaryNeuralSupport?.holders?.[theater.id]?.supportKg || 0) : held.supportKg + (queued.get(theater.id) || 0)) / N.supportKgPerEquivalent;
    const allowed = Object.keys(policy.captureCeilingsByTheater).length ? Math.max(0, (policy.captureCeilingsByTheater[theater.id] || 0) - (captureCommitted[theater.id] || 0)) : Infinity;
    const free = Math.min(allowed, targetRemaining, Math.max(0, Math.floor(committedSupportSlots - held.retainedKg / M.personRawKg - held.grownKg / N.grownKgPerEquivalent - reservedPeople)));
    if (!policy.lossRecovery && !(policy.foodPackage && packageState.captureOperationId) && free > 0 && logisticsReceiverReady(policy, logistics, theater.id) && !rows(s.planetaryWar.assaults).some(o => o.sourceTheaterId === theater.id && o.kind === 'roundup' && active(o))) {
      const source = knownCustodySources(s, theater).filter(source => (!policy.captureSourceSitesByTheater?.[theater.id] || policy.captureSourceSitesByTheater[theater.id].includes(source.siteId)) && source.retentionAvailable && source.people > 0 && source.captured === 0).sort((a, b) => b.people - a.people)[0];
      if (source) { const proposal = quoteCapture(s, theater, Math.min(free, remaining, source.people, policy.retentionBatchPeople), source, policy, bodies.get(theater.id), remainingPackageSeconds);
        if (proposal) { commands.push(proposal); remaining -= proposal.payload.people; }
      }
    }
    if (!policy.retainedTargetsByTheater && rows(theater.namedSites).some(site => !site.discovered) && r.roles.infiltration < 1000 && !rows(r.broods).some(b => b.roles.infiltration > 0)) {
      const payload = {theaterId: theater.id, role: 'infiltration', amountKg: 1000}, quote = quotePlanetaryInvasion(s, 'planetary-metabolism-grow', payload);
      if (quote?.ok) commands.push({action: 'planetary-metabolism-grow', payload, quote, why: 'Develop a paid small scouting brood before locating an actually unknown contact; no site is revealed for free.'});
    }
    if (policy.war === 'continue') { const proposal = quotedFront(s, theater, policy, bodies.get(theater.id), remainingPackageSeconds); if (proposal) commands.push(proposal); }
  }
  return commands;
}

export function planInitialMindSupport(s, view, policy, captureCommitted = {}, logistics = {}, recoveryState = {}, packageState = {}) {
  const retained = planetaryNeuralHarvestProof(s);
  const projected = new Map(view.proof.body.nodes.map(r => [r.theaterId, r]));
  const pendingAllocations = [];
  const possible = view.theaters.map(theater => {
    if (policy.foodPackage?.disposition === 'food' || policy.lossRecovery || policy.foodPackage && packageState.supportCommitment) return null; // One funded lot, never an automatic top-up loop.
    const r = s.planetaryMetabolism.nodes[theater.id], held = holderTotals(s, theater.id);
    if (!r || mass(r) <= 0 || !(r.roles.freight > 0 && r.roles.synapse > 0)) return null;
    if (policy.stage !== 'initial-support' && !knownCustodySources(s, theater).some(source => source.retentionAvailable && (source.people > 0 || source.captured > 0))) return null;
    if (policy.supportTheaterIds.length && !policy.supportTheaterIds.includes(theater.id)) return null;
    const target = policy.retainedTargetsByTheater?.[theater.id];
    if (!logisticsReceiverReady(policy, logistics, theater.id)) {
      pendingAllocations.push({theaterId: theater.id, kind: 'logistics-wait', reason: 'The explicitly paid regional cargo and relocated mature body must arrive through their own native route before a fresh whole support quote.'});
      return null;
    }
    if (policy.foodPackage?.regionalFoodPrerequisite === theater.id && !packageState.food?.[theater.id]?.completed) {pendingAllocations.push({theaterId: theater.id, kind: 'logistics-wait', reason: 'The explicitly allocated finite local food must actually be processed before committing support.'}); return null;}
    if (policy.retainedTargetsByTheater && (!target || rows(s.planetaryNeuralSupport?.holders?.[theater.id]?.broods).length)) return null;
    const localPeople = (theater.population || 0) + (theater.captured || 0) + (theater.displaced || 0)
      + sum(rows(theater.namedSites).filter(site => site.discovered).map(site => (site.availablePopulation || 0) + (site.captured || 0) + (site.displaced || 0)));
    if (localPeople <= 0 && held.retainedKg <= 0) return null;
    const reserveFloorKg = planetaryMetabolismReserveFloor(s, r.theaterId);
    const upkeepFuelKgPerSecond = localUpkeep(s, r, projected.get(r.theaterId));
    const runwayReserveKg = Math.max(0, upkeepFuelKgPerSecond * policy.maintenanceRunwaySeconds - r.fuelKg);
    const affordableKg = Math.max(0, r.reserveKg - reserveFloorKg - runwayReserveKg) * policy.localReserveInvestmentFraction;
    const existingEquivalent = held.retainedKg / M.personRawKg + held.grownKg / N.grownKgPerEquivalent;
    const historicalPeople = s.planetaryNeuralHarvest?.nodes?.[theater.id]?.sourcePeople || 0;
    const securedPeople = sum(knownCustodySources(s, theater).filter(source => source.retentionAvailable && (!policy.captureSourceSitesByTheater?.[theater.id] || policy.captureSourceSitesByTheater[theater.id].includes(source.siteId))).map(source => source.people))
      + (theater.captured || 0) + sum(rows(theater.namedSites).filter(site => site.discovered && site.controlled && site.garrison?.supplied).map(site => site.captured || 0));
    if (target && target - historicalPeople > securedPeople) {
      pendingAllocations.push({theaterId: theater.id, kind: 'blocked', reason: 'The remaining regional retention target exceeds actual secured eligible living sources.', target, historicalPeople, securedPeople});
      return null;
    }
    const desiredEquivalent = target ? target + held.grownKg / N.grownKgPerEquivalent
      : existingEquivalent + Math.min(localPeople, policy.initialSupportEquivalentsPerHolder, Math.max(0, policy.retainedIdentityBudget - retained.historicalIdentityEndedPeople));
    const neededKg = Math.max(0, desiredEquivalent * N.supportKgPerEquivalent - held.supportKg);
    const extraFuelPerKg = N.workPerKg * M.processingFuelKgPerRawKg + N.upkeepPerKgSecond * policy.maintenanceRunwaySeconds;
    // Both investment and its development/maintenance pack are real local
    // debits. Fuel already present may pay the pack; reserve is not global.
    const amountKg = policy.foodPackage?.fixedSupportLotKg || (target ? Math.ceil(neededKg) : Math.floor(Math.min(neededKg, affordableKg / (1 + extraFuelPerKg))));
    if (amountKg < N.supportKgPerEquivalent) return null;
    const extraFuelKg = amountKg * extraFuelPerKg;
    const refuelKg = Math.max(0, upkeepFuelKgPerSecond * policy.maintenanceRunwaySeconds + extraFuelKg - r.fuelKg);
    const shortfallKg = Math.max(0, amountKg + refuelKg + reserveFloorKg - r.reserveKg);
    if (target && shortfallKg > EPS) {
      const actualReserveRateKgPerSecond = r.standingHarvest?.enabled && r.commitment === 'resupply' ? (r.processingRateKgPerSecond || 0) * .6 : 0;
      const estimatedResupplySeconds = actualReserveRateKgPerSecond > 0 ? shortfallKg / actualReserveRateKgPerSecond : null;
      const bounded = estimatedResupplySeconds !== null && estimatedResupplySeconds <= policy.maximumResupplyWaitSeconds;
      pendingAllocations.push({theaterId: theater.id, kind: bounded ? 'resupply-wait' : 'blocked', amountKg, refuelKg, reserveFloorKg,
        reserveKg: r.reserveKg, harvestedKg: s.planetaryTheaters.theaters[theater.id].harvestedKg, shortfallKg,
        actualReserveRateKgPerSecond, estimatedResupplySeconds,
        reason: bounded ? 'Wait briefly for the currently progressing finite local resupply, then fund the whole support lot.' : 'The whole support lot has no short, observed local resupply path inside this stage.'});
      return null;
    }
    const current = projected.get(r.theaterId);
    const nominalWorkKgPerSecond = Math.min(r.roles.freight * M.freightKgPerKgSecond, r.roles.synapse * M.synapseKgPerKgSecond);
    const currentGrowthWorkCeilingKgPerSecond = nominalWorkKgPerSecond * (current?.workFactor || 0) * Math.min(1, r.operatingFactor || 0) * .6;
    const bodyWorkAheadKg = current?.remainingMaturationWorkKg || 0;
    return {theaterId: r.theaterId, localPeople, existingRetainedEquivalent: held.retainedKg / M.personRawKg,
      amountKg, addedSupportEquivalents: amountKg / N.supportKgPerEquivalent,
      reserveBeforeKg: r.reserveKg, fuelBeforeKg: r.fuelKg, reserveFloorKg, upkeepFuelKgPerSecond,
      refuelKg, workKg: amountKg * N.workPerKg, workFuelKg: amountKg * N.workPerKg * M.processingFuelKgPerRawKg,
      additionalFullUpkeepKgPerSecond: amountKg * N.upkeepPerKgSecond,
      minimumBiologicalSeconds: N.supportMaturationSeconds,
      nominalWorkKgPerSecond,
      currentWorkProjection: {workFactor: current?.workFactor, attentionWorkFactor: current?.attentionWorkFactor,
        nuclearWorkFactor: current?.nuclearWorkFactor, operatingFactor: r.operatingFactor,
        currentGrowthWorkCeilingKgPerSecond, bodyWorkAheadKg,
        optimisticFinishSecondsAtCurrentFactors: currentGrowthWorkCeilingKgPerSecond > 0
          ? Math.max(N.supportMaturationSeconds, (bodyWorkAheadKg + amountKg * N.workPerKg) / currentGrowthWorkCeilingKgPerSecond) : null,
        limitation: 'A current-factor ceiling, NOT supplied throughput. Existing maturation, other construction owners, fuel, combat and changing attention compete. Native paid-work deltas are sampled every review.'},
      quote: quotePlanetaryInvasion(s, 'planetary-neural-support-grow', {theaterId: r.theaterId, amountKg})};
  }).filter(Boolean).sort((a, b) => b.existingRetainedEquivalent - a.existingRetainedEquivalent || b.localPeople - a.localPeople || b.amountKg - a.amountKg);
  let budgetKg = policy.maximumInitialSupportKg;
  const allocations = [];
  for (const candidate of possible) {
    if (allocations.length >= policy.initialSupportHolderLimit) break;
    // Do not shrink a quoted allocation without obtaining another exact quote.
    if (candidate.amountKg > budgetKg || !candidate.quote?.ok) {
      if (policy.retainedTargetsByTheater) pendingAllocations.push({theaterId: candidate.theaterId, kind: 'blocked', amountKg: candidate.amountKg,
        reason: candidate.amountKg > budgetKg ? 'The remaining cumulative support budget cannot fund this whole regional allocation.' : candidate.quote?.reason || 'The native support quote rejected this allocation.'});
      continue;
    }
    if (policy.foodPackage?.pairedNeural && (!(candidate.currentWorkProjection.optimisticFinishSecondsAtCurrentFactors > 0)
      || candidate.currentWorkProjection.optimisticFinishSecondsAtCurrentFactors > policy.maximumBootstrapWaitSeconds)) {
      pendingAllocations.push({theaterId: candidate.theaterId, kind: 'blocked', reason: 'Even the actual current-factor shared-work ceiling cannot finish the fixed paid support lot inside its unchanged deadline.', currentWorkProjection: candidate.currentWorkProjection});
      continue;
    }
    allocations.push(candidate); budgetKg -= candidate.amountKg;
  }
  const futureFood = policy.foodPackage?.disposition === 'food';
  const dispositionPayload = futureFood ? {mode: 'food', confirm: true} : {mode: 'fraction', fraction: 1, confirm: true};
  const commands = futureFood && s.planetaryCustodyPolicy?.default?.mode === 'food' ? [] : [{action: 'planetary-invasion-custody-policy', payload: dispositionPayload, why: futureFood
    ? 'Choose food for subsequent authorized cleanup. This affects future custody only: existing retained identities, paid neural tissue and previous food stay unchanged. No new unsupported retention lot is selected.'
    : 'Reserve future living captives before digestion. This creates no tissue, food or identity outcome.'}];
  for (const r of values(s.planetaryMetabolism.nodes)) {
    if (!futureFood && r.processingOrder && r.processingOrder.processedPeople < r.processingOrder.requestedPeople) commands.push({action: 'planetary-metabolism-cancel-processing', payload: {theaterId: r.theaterId}, why: 'Cancel only future digestion through its public control. Prior processed people, spent work and food remain unchanged.'});
    if (s.planetaryCustodyPolicy?.theaters?.[r.theaterId] && !(futureFood && s.planetaryCustodyPolicy.theaters[r.theaterId].mode === 'food')) commands.push({action: 'planetary-invasion-custody-policy', payload: {theaterId: r.theaterId, ...dispositionPayload}, why: 'Apply the same explicit future-disposition choice to this existing local override without reversing any completed outcome.'});
  }
  for (const allocation of allocations) {
    const theaterId = allocation.theaterId;
    if (allocation.refuelKg > EPS) commands.push({action: 'planetary-metabolism-refuel', payload: {theaterId, amountKg: allocation.refuelKg}, why: 'Pay the local support construction and maintenance fuel pack from this body’s actual reserve.'});
    commands.push({action: 'planetary-metabolism-priority', payload: {theaterId, priority: 'growth'}, why: 'Give paid neural development a share of existing freight/synaptic work, never duplicated work.'});
    commands.push({action: 'planetary-cognition-focus', payload: {theaterId, mode: 'routine'}, why: 'Use ordinary shared cognition for this actual developing body; no remote attention is injected.'});
    commands.push({action: 'planetary-neural-support-grow', payload: {theaterId, amountKg: allocation.amountKg}, why: 'Transfer exact local reserve into dedicated neural support. It is not usable until native work and biology complete.'});
  }
  const focusCommands = planMindFocus(s, view, policy);
  const fieldCommands = losingFrontWithdrawals(s, policy);
  for (const r of values(s.planetaryMetabolism.nodes)) {
    if (futureFood || !(mass(r) > 0)) continue;
    const id = r.theaterId, upkeep = localUpkeep(s, r, projected.get(id)), harvest = r.standingHarvest;
    if (r.fuelKg < upkeep * 180 && r.reserveKg > 0) fieldCommands.push({action: 'planetary-metabolism-refuel', payload: {theaterId: id,
      amountKg: Math.min(r.reserveKg, Math.max(0, upkeep * policy.maintenanceRunwaySeconds - r.fuelKg))}, why: 'Pay existing field maintenance from this exact body’s actual reserve.'});
    if (harvest?.enabled && r.commitment === 'expand' && !harvest.sourceSiteId && !harvest.sourceDomainId) {
      fieldCommands.push({action: 'planetary-metabolism-hold', payload: {theaterId: id}, why: 'Stop only future theater expansion; earlier food and paid anatomy remain.'});
    }
    const stockKg = s.planetaryTheaters.theaters[id].stockKg;
    if ((!harvest?.enabled || r.commitment === 'expand' && !harvest.sourceSiteId && !harvest.sourceDomainId) && stockKg > 0 && planetaryWarHarvestAccess(s, id).ok) {
      fieldCommands.push({action: 'planetary-metabolism-harvest', payload: {theaterId: id, commitment: 'resupply', maxSourceKg: stockKg, confirm: true},
        why: 'Pay a new resupply standing line over actual secured finite theater ecology, rather than expand more field anatomy.'});
    }
  }
  for (const proposal of fieldCommands) proposal.quote = quotePlanetaryInvasion(s, proposal.action, proposal.payload);
  const scaleCommands = policy.stage !== 'initial-support' ? scaleCommandPlan(s, view, policy, allocations, captureCommitted, logistics, packageState) : [];
  const foodPackagePlan = policy.foodPackage ? planNorthernFoodPackage(s, view, policy, packageState, localUpkeep, logistics) : undefined;
  return {classification: 'authored-player-policy-not-earned-state', at: s.elapsed, policy,
    currentAttentionComponents: rows(view.cognition?.attention?.components),
    pacingLimitation: 'This lineage began with a v0.44 architecture inherited across dedicated-support and scaled-demand changes. That initial architecture mismatch is not fresh-campaign pacing evidence. Subsequent paid recovery and progression are earned on the recorded branch; current attention and work factors are measured from each actual checkpoint.',
    foodPackage: foodPackagePlan,
    lossRecovery: policy.lossRecovery ? {policy: policy.lossRecovery, persisted: recoveryState, balance: paidSurvivorBalance(s, policy.lossRecovery), plan: planPaidSurvivorRecovery(s, view, policy.lossRecovery, recoveryState), reclaimedTissueIsNotAFullGoalGrant: true} : undefined,
    logistics: (policy.foodPackage?.geologyLots || policy.foodPackage?.receiptBudgeted) ? {classification: 'receipt-dependent-paid-routes', routes: foodPackagePlan.routes || [], persistedCommitments: logistics} : policy.logisticsRoutes ? planMindLogistics(s, view, policy, logistics, localUpkeep, packageState.setupDone) : undefined,
    stopBeforeFurtherAllocation: policy.stage === 'initial-support', allocations, pendingAllocations, commands, fieldCommands, scaleCommands, ...(policy.logisticsRoutes ? {focusCommands} : {}),
    budget: {supportKg: sum(allocations.map(r => r.amountKg)), reserveConvertedToFuelKg: sum(allocations.map(r => r.refuelKg)),
      workKg: sum(allocations.map(r => r.workKg)), workFuelKg: sum(allocations.map(r => r.workFuelKg)),
      addedFullUpkeepKgPerSecond: sum(allocations.map(r => r.additionalFullUpkeepKgPerSecond)),
      proposedSupportEquivalents: sum(allocations.map(r => r.addedSupportEquivalents)),
      fieldReserveConvertedToFuelKg: sum(fieldCommands.filter(c => c.action === 'planetary-metabolism-refuel' && c.quote?.ok).map(c => c.payload.amountKg)),
      fieldResupplyLineFuelKg: sum(fieldCommands.filter(c => c.action === 'planetary-metabolism-harvest' && c.quote?.ok).map(c => c.quote.costKg)),
      currentWholeHolderUpkeepKgPerSecond: sum(values(s.planetaryMetabolism.nodes).map(r => localUpkeep(s, r, projected.get(r.theaterId)))),
      newCombatAndCustodyFuelKg: sum(scaleCommands.map(c => c.payload.fuelKg || 0)),
      initiallyPlannedCaptures: sum(scaleCommands.filter(c => c.action === 'planetary-roundup').map(c => c.payload.people)),
      peopleGranted: 0, usefulCognitionGranted: 0, grownCortexPurchased: 0},
    routeGoalsNotPurchases: {historicalRetainedIdentityBudget: policy.retainedIdentityBudget, grownEquivalentGoal: policy.grownEquivalentGoal,
      limitation: 'This first segment buys only the listed initial support. Four billion retention, two billion grown cognition, transport and planetary organs are NOT claimed funded or earned.'}};
}

export function runPlanetaryMindContinuation(options = {}) {
  const start = options.start || DEFAULT_START, policy = readPolicy(options.policy, options.stage, options.recovery);
  const seconds = Number(options.seconds ?? 900), wallSeconds = Number(options.wall ?? 180);
  const stop = options.stop || (policy.retainedTargetsByTheater ? 'retained-targets' : policy.stage === 'retention-scale' ? 'retained-scale' : 'initial-support');
  assert(['initial-support', 'new-retained', 'retained-scale', 'retained-targets', 'war-broken', 'native-budget','hunt-intercepting','hunt-returning','hunt-returned'].includes(stop), 'Unknown stop milestone.');
  assert(Number.isFinite(seconds) && seconds >= 0 && seconds <= 14400 && seconds % STEP === 0, 'Use 0 <= native seconds <= 14400, in quarter seconds; zero records paid commands without advancing time.');
  assert(Number.isFinite(wallSeconds) && wallSeconds > 0 && wallSeconds <= 600, 'Use 0 < wall seconds <= 600.');
  const input = readEarnedMindParent(start), sourceFiles = sourceManifest(), sourceFingerprint = sha256(JSON.stringify(sourceFiles));
  const runnerSha256 = sha256(fs.readFileSync(fileURLToPath(import.meta.url)));
  const s = restoreGame(input.parsed);
  assert.equal(s.ending, null, 'Restoration must not manufacture or clear an ending.');
  assert(s.planetaryInvasion && s.planetaryMetabolism && s.planetaryWar, 'Use an actual planetary continuation.');
  const policySha256 = sha256(JSON.stringify(policy));
  const matchingStage = input.evidence.controller?.stagePolicySha256 === policySha256;
  const policyTransition = !matchingStage && policy.foodPackage?.continuation ? {from:input.evidence.controller?.stagePolicySha256,to:policySha256,reason:policy.foodPackage.continuation.reason || 'Explicit new North Asian front after senses review. Preserve original package origin, paid anatomy, cargo identities and absolute supply deadlines; new holds/refuel/front require actual public payments.'} : !matchingStage && policy.lossRecovery ? {from: input.evidence.controller?.stagePolicySha256, to: policySha256,
    reason: 'Explicit protected paid-survivor continuation. Preserve all paid routes, reclamations, capture commitments, losses and original support deadlines; reduce the cohort to actual surviving support. No top-up.'} : null;
  if (policyTransition) {const transition=policy.foodPackage?.continuation||policy.lossRecovery;assert.equal(sha256(input.raw),transition.originStateSha256);assert.equal(policyTransition.from,transition.inheritedPolicySha256);}
  const priorStage = matchingStage || policyTransition ? input.evidence.controller : null;
  const recoveryState = structuredClone(priorStage?.lossRecovery || {}), packageState = structuredClone(priorStage?.foodPackage || {});
  if (policyTransition && policy.foodPackage?.continuation) {assert.equal(packageState.deadlineAt,policy.foodPackage.continuation.previousDeadlineAt||policy.foodPackage.continuation.deadlineAt);if(policy.foodPackage.continuation.renewal){packageState.priorWindows??=[];packageState.priorWindows.push({deadlineAt:packageState.deadlineAt,renewedAt:s.elapsed});packageState.deadlineAt=policy.foodPackage.continuation.deadlineAt;}packageState.priorMilestone={completedAt:packageState.completedAt,scope:input.evidence.policySha256};packageState.completed=false;delete packageState.completedAt;}
  const stageOrigin = priorStage?.stageOrigin || {at: s.elapsed, supportInputKg: planetaryNeuralSupportProof(s).inputKg,
    retainedPeople: planetaryNeuralHarvestProof(s).historicalIdentityEndedPeople};
  const captureCommitted = {...(priorStage?.captureCommitted || {})};
  const logistics = structuredClone(priorStage?.logistics || {}), reclaims = structuredClone(priorStage?.reclaims || {});
  const remainingStageSupportKg = Math.max(0, policy.maximumSegmentSupportKg - (planetaryNeuralSupportProof(s).inputKg - stageOrigin.supportInputKg));
  const firstView = getView(s, {includePlanning: false}).planetaryInvasion;
  const initialPlan = planInitialMindSupport(s, firstView, {...policy, maximumInitialSupportKg: Math.min(policy.maximumInitialSupportKg, remainingStageSupportKg)}, captureCommitted, logistics, recoveryState, packageState);
  // This is printed before EVERY command and native step. --plan-only returns
  // here: it never authors an output checkpoint or calls act()/step().
  console.log(JSON.stringify({initialPlan}, null, 2));
  if (options['plan-only'] === 'true' || options.planOnly === true) return {planOnly: true, parent: input.parent, sourceFingerprint, initialPlan};
  assert(options.output, 'Pass a new explicit --output directory.');
  const output = resolve(options.output);
  assert(!fs.existsSync(output), 'Use a new immutable output directory.');
  fs.mkdirSync(output, {recursive: true});
  const write = (name, value) => {
    const target = path.join(output, name), temporary = `${target}.tmp`;
    fs.writeFileSync(temporary, typeof value === 'string' ? value : JSON.stringify(value, null, 2));
    fs.renameSync(temporary, target);
  };
  const started = s.elapsed, wall = performance.now(), cpu = process.cpuUsage();
  let headHash = null, sequence = 0, commandSequence = 0, lastControllerReview = -1;
  let nextReview = s.elapsed, nextCheckpoint = s.elapsed + policy.checkpointSeconds;
  let lastProgressAt = s.elapsed, previousProgress = null, lastAdvanceAt = s.elapsed;
  let reason = 'native budget reached; unfinished earned checkpoint preserved', interrupted = null;
  let lastView = firstView, milestone = null, allocationReview = null;
  const failures = [], checkpoints = [], commands = [], rejectedQuotes = [], observations = [];
  const rejectionKeys = new Set(), owned = new Map(input.evidence.controller?.owned || []), watchers = new Map(input.evidence.controller?.watchers || []), maturedSupportIds = new Set();
  const initialRetained = planetaryNeuralHarvestProof(s), initialSupport = planetaryNeuralSupportProof(s);
  const journal = (kind, data = {}) => {
    const record = {sequence: ++sequence, previousHash: headHash, kind, at: s.elapsed, wallSeconds: (performance.now() - wall) / 1000, ...data};
    const hash = sha256(JSON.stringify(record));
    fs.appendFileSync(path.join(output, 'journal.jsonl'), JSON.stringify({...record, hash}) + '\n');
    headHash = hash;
  };
  const provenance = {kind: 'earned-unassisted-continuation', version: 1, parent: input.parent,
    sourceFiles, sourceFingerprint, runnerSha256, policySha256, policyTransition,
    controllerReliability: {version: 3, relayPrefixCorrection: 'Only the named Indian-to-South-Asia leading relay may use actual paid shipment 2430 and its original 41682.5 arrival cap plus 120-second floor. Current fuel alone pays the pre-receipt interval and protected allowances; no early cargo credit, other guard change or deadline reset.', priorRunnerSha256: input.evidence.runnerSha256 || null,
      originalAuthoredPolicySha256: input.evidence.controller?.stagePolicySha256 || policySha256,
      correction: 'Native completed bounded food receipts take precedence over cumulative floating sums. A 64-ULP magnitude-scaled comparison prevents duplicate full orders for rounding residue. Earlier second setup costs and extra withdrawals remain real controller detours, not native balance defects. Authored strategy and original deadlines are unchanged.'},
    checkout: checkoutIdentity(),
    resourceGrants: [], bodyGrants: [], authorityGrants: [], assistance: [], endingCleared: false,
    nativeStepSeconds: STEP, randomness: 'Native engine randomness is not overridden. This is a command journal and snapshot lineage, not a deterministic replay claim.',
    authoredPolicy: policy, initialPlan, budgets: {seconds, wallSeconds, stop},
    watchdogVersion: 2,
    watchdogCorrection: 'Earlier generic custody wording could mislabel an ordinary fighting assault. This runner separately checks bounded funded custody and exclusive local enemy attrition. Own losses and spent fuel never count as productive progress. A resumed older watchdog gets one explicitly recorded sampling window, not retroactive campaign progress.',
    implementedScope: (policy.foodPackage?.geologyLots ? 'This selected package funds only exact receipt-dependent maintenance, existing-body relocation, finite surplus reclamation, actual remaining European/US ecology, six local powered refineries, fixed crust anchors and cooling water. Later-organ reserves are ring-fenced, not spent; only the two separately priced named territorial columns are selected alongside mining; no senses, predation, neural cohort, fleet or ending purchase is selected. ' : '') + (policy.foodPackage?.organ?.stageId === 'senses' ? (policy.foodPackage?.continuation ? (policy.foodPackage.continuation.scope || 'This selected continuation preserves completed senses and the original maintenance bridge. Only explicit West/North Asian holds, one local refuel and the source-funded North Asian territorial column are new. No predation, new senses, capture, food, new body, fleet or ending purchase is selected. ') : 'This selected package funds six continental sensory organs, only their source-local dedicated fuel, one independent Indian-to-West-Asia territorial column and a finite maintenance bridge. Predation funds and all six worker roles remain protected; no capture, food, new neural tissue, fleet or ending is selected. ') : policy.foodPackage?.organ ? 'This selected package funds one central cortical mantle, actual continental worker corridors and five exact arrival-gated territorial columns. Future custody is food; no new neural lot, senses, predation, integration or ending is selected. ' : '') + (policy.foodPackage?.pairedNeural ? 'This selected package additionally funds exactly its paired grown/support receipts and first three-basin circulation; no people or knowledge are created, and no later Earth commitment is selected. ' : '') + 'Explicit bounded route repairs, existing-body relocation, native cargo arrival/recovery and post-departure surplus reclamation when selected. Staged paid support, preserved future custody, exact capture/retention batches, ordinary resupply, observed-front continuation and paid local reconnaissance. No unselected grown cortex, awakening, fleet or ending action is automatic.',
    pacingLimitation: initialPlan.pacingLimitation,
    resume: 'Resume an exact saved checkpoint into a new directory; verify its manifest and journal prefix. Never replay commands that followed that checkpoint.',
  };
  write('provenance.json', provenance); write('initial-plan.json', initialPlan);
  function checkpoint(name) {
    assert(!checkpoints.some(entry => entry.name === name), 'Never overwrite a checkpoint.');
    const bytes = JSON.stringify(s), stateSha256 = sha256(bytes);
    let exactRestore = false;
    try { assert.deepEqual(restoreGame(JSON.parse(bytes)), s); exactRestore = true; }
    catch (error) { failures.push({at: s.elapsed, action: 'restore', target: name, message: error.message}); }
    write(`${name}.json`, bytes);
    journal('checkpoint', {name, stateSha256, exactRestore});
    const entry = {kind: provenance.kind, name, at: s.elapsed, sha256: stateSha256, stateSha256,
      sourceFingerprint, runnerSha256, policySha256: provenance.policySha256, parent: input.parent,
      resourceGrants: [], bodyGrants: [], authorityGrants: [], assistance: [], endingCleared: false,
      exactRestore, journal: {file: 'journal.jsonl', records: sequence, headHash},
      controller: {owned: [...owned], watchers: [...watchers], lastProgressAt, initialRetained, initialSupport,
        stagePolicySha256: policySha256, stageOrigin, captureCommitted, ...(policy.logisticsRoutes ? {logistics, reclaims} : {}), ...(policy.lossRecovery ? {lossRecovery: recoveryState, policyTransition} : {}), ...(policy.foodPackage ? {foodPackage: packageState} : {})}};
    write(`${name}-manifest.json`, entry); checkpoints.push({name, at: s.elapsed, sha256: stateSha256, exactRestore});
    write('checkpoints.json', checkpoints); return entry;
  }
  function command(action, payload = {}, why = '', givenQuote = null) {
    assert(!s.event, `Native event ${s.event?.id} requires an explicit decision.`);
    assert(!s.ending, 'No command is permitted after a native terminal outcome.');
    const id = ++commandSequence, quote = givenQuote || (action.startsWith('planetary-') ? quotePlanetaryInvasion(s, action, payload) : null);
    journal('command-intent', {id, action, payload, why, quote});
    if (s.elapsed === started) console.log(JSON.stringify({beforeFirstStep: true, command: {id, action, payload, why, quote}}));
    const result = act(s, action, payload);
    const entry = {id, at: s.elapsed, action, payload, why, result};
    journal('command-result', entry); commands.push(entry);
    assert(result?.ok, `${action} at ${payload.theaterId || payload.id || 'campaign'}: ${result?.reason || result?.message || 'failed'}`);
    if (action === 'planetary-roundup') {captureCommitted[payload.theaterId] = (captureCommitted[payload.theaterId] || 0) + payload.people; if (policy.foodPackage?.supportTheaterId === payload.theaterId) packageState.captureOperationId = result.operationId;}
    for (const key of ['broodId', 'shipmentId', 'operationId', 'orderId']) if (result[key]) owned.set(result[key], {action, payload, at: s.elapsed});
    if (action === 'planetary-neural-support-grow') {
      if (policy.foodPackage?.supportTheaterId === payload.theaterId) packageState.supportCommitment = {at: s.elapsed, inputKg: payload.amountKg, maturedBeforeKg: s.planetaryNeuralSupport.holders[payload.theaterId].supportKg};
      for (const brood of rows(s.planetaryNeuralSupport?.holders?.[payload.theaterId]?.broods)) {
        if (brood.createdAt === s.elapsed && brood.kind === 'support') owned.set(brood.id, {action, payload, at: s.elapsed,
          matureSupportBeforeKg: s.planetaryNeuralSupport.holders[payload.theaterId].supportKg});
      }
    }
    return result;
  }
  function attempt(action, payload, why) {
    const quote = quotePlanetaryInvasion(s, action, payload);
    if (quote?.ok) { command(action, payload, why, quote); return true; }
    const key = JSON.stringify([action, payload, quote?.reason || quote?.message]);
    if (!rejectionKeys.has(key)) { rejectionKeys.add(key); const entry = {action, payload, quote, at: s.elapsed}; rejectedQuotes.push(entry); journal('rejected-quote', entry); }
    return false;
  }
  function track(id, progress, reasonText, biologicalWait = false) {
    const prior = watchers.get(id), key = JSON.stringify(progress);
    if (!prior || prior.progress !== key || biologicalWait) watchers.set(id, {...prior, progress: key, lastProgressAt: s.elapsed, reason: reasonText});
    else if (s.elapsed - prior.lastProgressAt >= policy.ownedWorkStallSeconds) {
      throw Error(`Owned work ${id} made no productive progress for ${s.elapsed - prior.lastProgressAt}s: ${reasonText || 'no paid work, transport or capture progress'}`);
    }
  }
  function checkOwnedWork() {
    for (const [id, owner] of owned) {
      if (values(logistics).some(job => job.shipmentId === id) || values(reclaims).some(job => job.orderId === id) || recoveryState.reclaim?.orderId === id || packageState.finalResistance?.indianReserve?.id === id || packageState.worldHarvest?.recovery?.shipmentId === id || packageState.worldHarvest?.recovery?.reclaimId === id || values(packageState.worldHarvest?.renewal?.paid).some(x=>x.shipmentId===id||x.orderId===id) || values(packageState.worldHarvest?.postwarRenewal?.paid).some(x=>x.orderId===id) || values(packageState.worldHarvest?.postwarRenewals).some(epoch=>values(epoch.paid).some(x=>x.orderId===id||x.shipmentId===id))) continue; // Dedicated fixed-deadline logistics watchdog below.
      const holderId = owner.payload.theaterId;
      const support = rows(s.planetaryNeuralSupport?.holders?.[holderId]?.broods).find(b => b.id === id);
      if (support) {
        const r = s.planetaryMetabolism.nodes[holderId], fullyWorked = support.workKg >= support.kg * N.workPerKg - Math.max(EPS, support.kg * 1e-10);
        const reasonText = !(r?.operatingFactor >= .999) ? `actual holder ${holderId} is not supplied` : `shared native construction work at ${holderId}`;
        track(id, [support.workKg, support.kg], reasonText, fullyWorked && s.elapsed < support.readyAt && r?.operatingFactor >= .999);
        continue;
      }
      if (owner.action === 'planetary-neural-support-grow') {
        const mature = s.planetaryNeuralSupport?.holders?.[holderId]?.supportKg || 0;
        if (mature > (owner.matureSupportBeforeKg || 0) + EPS) maturedSupportIds.add(id);
        else throw Error(`Owned support ${id} disappeared without mature surviving support at ${holderId}. Preserve its actual loss account.`);
      }
      const neuralBrood = rows(s.planetaryNeuralHarvest?.nodes?.[holderId]?.broods).find(b => b.id === id);
      if (neuralBrood) {
        const node = s.planetaryNeuralHarvest.nodes[holderId], full = neuralBrood.workKg >= neuralBrood.kg * 2 - Math.max(EPS, neuralBrood.kg * 1e-10);
        track(id, [neuralBrood.workKg, neuralBrood.kg], node.lastReason, full && s.elapsed < neuralBrood.readyAt && node.operatingFactor >= .999);
      }
      const operation = rows(s.planetaryWar.assaults).find(o => o.id === id && active(o));
      if (operation) {
        const custodyOwner = operation.strongholdSiteId ? s.planetaryTheaters.namedSites[operation.strongholdSiteId] : s.planetaryTheaters.theaters[operation.targetTheaterId];
        const prior = watchers.get(id), wait = assessFundedCustodyWait(s, operation, policy, prior?.custodyWait);
        if (wait.blocked) throw Error(`Owned custody ${id} at ${operation.targetTheaterId}: ${wait.blocked}`);
        const attrition = operation.kind === 'assault' ? sampleOwnedAssaultAttrition(s, operation, prior?.enemyAttrition) : null;
        if (attrition && prior && !prior.enemyAttrition) {
          journal('watchdog-sampling-baseline', {operationId: id, theaterId: operation.targetTheaterId,
            priorLastProgressAt: prior.lastProgressAt, oldReason: prior.reason, currentStatus: operation.status,
            territorialProgressKm2: operation.progressKm2, ownLostKg: operation.lostKg,
            reason: 'The older watchdog omitted ordinary assault enemy attrition. Establish one bounded observation window; this baseline earns no game progress.'});
          watchers.set(id, {...prior, lastProgressAt: s.elapsed});
        }
        track(id, [operation.status, operation.progressKm2, operation.capturedPeople, operation.travelProgressSeconds,
          operation.humanEquipmentDestroyedUnits, operation.nativeCapitalDestroyedKg, operation.kind === 'roundup' ? custodyOwner?.captured : null, operation.kind === 'roundup' && operation.status === 'custody' ? s.planetaryMetabolism.nodes[operation.sourceTheaterId]?.processingOrder?.processedPeople : null, attrition?.creditedUnits || 0],
          wait.reason || operation.reason || `${operation.kind} ${operation.status} at ${operation.targetTheaterId}; no territorial, capture, transport or attributable enemy-attrition progress`, wait.waiting);
        Object.assign(watchers.get(id), {enemyAttrition: attrition, custodyWait: wait.evidence || null});
        if (wait.waiting) journal('bounded-paid-custody-wait', wait.evidence);
        if (attrition?.deltaUnits > EPS) journal('owned-combat-attrition', {...attrition, formations: undefined,
          territorialProgressKm2: operation.progressKm2, ownLostKg: operation.lostKg,
          limitation: 'Real target-local attrition is not territorial success or victory.'});
      }
      const shipment = rows(s.planetaryMetabolism.shipments).find(sh => sh.id === id && sh.status === 'travelling');
      if (shipment) track(id, [shipment.loadedKg, shipment.travelRemainingSeconds, shipment.transportWorkKg], shipment.reason);
    }
  }
  function observe() {
    const view = getView(s, {includePlanning: false}).planetaryInvasion;
    const p = view.proof, neural = planetaryNeuralHarvestProof(s), support = planetaryNeuralSupportProof(s);
    assert(p.body.conserved && neural.conserved && support.conserved, 'A native material/person-support ledger does not reconcile.');
    const holders = view.neuralSupport?.holders || [];
    const priorObservation = observations.at(-1), interval = priorObservation ? s.elapsed - priorObservation.at : 0;
    const supportBroods = values(s.planetaryNeuralSupport?.holders).flatMap(h => rows(h.broods).map(b => {
      const prior = priorObservation?.supportBroods?.find(row => row.id === b.id), remainingWorkKg = Math.max(0, b.kg * N.workPerKg - b.workKg);
      const paidRateKgPerSecond = interval > 0 && prior ? Math.max(0, (b.workKg - prior.workKg) / interval) : null;
      return {id: b.id, holderId: h.id, kg: b.kg, workKg: b.workKg, remainingWorkKg,
        biologicalRemainingSeconds: Math.max(0, b.readyAt - s.elapsed), paidRateKgPerSecond,
        observedRemainingWorkSeconds: paidRateKgPerSecond > 0 ? remainingWorkKg / paidRateKgPerSecond : remainingWorkKg > 0 ? null : 0};
    }));
    const nativeSupportRateKgPerSecond = interval > 0 ? (support.workKg - priorObservation.support.workKg) / interval : null;
    const row = {at: s.elapsed, event: s.event?.id || null,
      war: {defeated: p.war.defeated, organizedBroken: p.war.organizedPlanetaryResistanceBroken ?? p.war.defeated, reason: p.war.reason},
      ecologyInputKg: p.body.ecologyInputKg, remainingStockKg: p.body.remainingStockKg,
      fieldReserveKg: p.body.localReserveKg, fieldFuelKg: p.body.fieldFuelKg, tissueKg: p.body.tissueKg,
      remainingPeople: p.remainder.totals.independentEarthAndTransitPeople, populationOutcomes: p.populationOutcomes,
      neural, support, supportBroods, nativeSupportRateKgPerSecond,
      holders: holders.map(r => ({id: r.id, supportKg: r.supportKg, developingSupportKg: r.developingSupportKg,
        humanRetainedEquivalentMinds: r.humanRetainedEquivalentMinds, grownEquivalentMinds: r.grownEquivalentMinds,
        effectiveEquivalentMinds: r.effectiveEquivalentMinds, operatingFactor: r.operatingFactor})),
      attention: view.cognition?.attention, custodyPolicy: view.custodyPolicy,
      awakening: {ready:view.awakening?.ready,world:view.awakening?.world,integration:view.awakening?.integration,operatingFactor:view.awakening?.operatingFactor,blockers:view.awakening?.blockers,hunt:view.awakening?.hunt},
      logistics: policy.logisticsRoutes ? structuredClone(logistics) : undefined,
      reclamation: policy.logisticsRoutes ? structuredClone(reclaims) : undefined,
      foodPackage: policy.foodPackage ? structuredClone(packageState) : undefined,
      lossRecovery: policy.lossRecovery ? {state: structuredClone(recoveryState), balance: paidSurvivorBalance(s, policy.lossRecovery)} : undefined,
      sourcePerformance: [...new Set([...policy.supportTheaterIds, ...policy.warTheaterIds, ...rows(policy.logisticsRoutes).flatMap(r => [r.fromId, r.payerId])])].map(id => {
        const body = rows(view.proof.body.nodes).find(r => r.theaterId === id), attention = view.cognition?.attention?.nodeFactors?.[id];
        const paid = supportBroods.filter(b => b.holderId === id && b.paidRateKgPerSecond !== null);
        return {theaterId: id, componentId: attention?.componentId, frontFactor: attention?.frontFactor,
          attentionWorkFactor: body?.attentionWorkFactor, actualCombinedWorkFactor: body?.workFactor,
          actualProcessingKgPerSecond: s.planetaryMetabolism.nodes[id]?.processingRateKgPerSecond,
          observedPaidSupportWorkKgPerSecond: paid.length ? sum(paid.map(b => b.paidRateKgPerSecond)) : null};
      }),
      harvest: {enabled: view.harvestOrder.enabled, reviewCount: view.harvestOrder.reviewCount, reasons: view.harvestOrder.reasons},
      operations: rows(s.planetaryWar.assaults).filter(active).map(o => ({id: o.id, theaterId: o.targetTheaterId, status: o.status, reason: o.reason,
        kind: o.kind, ownLostKg: o.lostKg, progressKm2: o.progressKm2, capturedPeople: o.capturedPeople, travelProgressSeconds: o.travelProgressSeconds,
        creditedEnemyAttritionUnits: watchers.get(o.id)?.enemyAttrition?.creditedUnits || 0})),
      sourceScopedKnowledge: 'Only native owners create or communicate knowledge; this driver never writes knowledge records.',
    };
    const progress = JSON.stringify([Math.floor(p.body.ecologyInputKg), neural.historicalIdentityEndedPeople, neural.workKg,
      support.workKg, support.maturedKg, p.body.maturedKg, p.body.arteryConstructionWorkKg,
      rows(policy.logisticsRoutes).map(r => [r.id, logistics[r.id]?.status, logistics[r.id]?.observedWorkKg, logistics[r.id]?.loadedKg, logistics[r.id]?.travelRemainingSeconds]),
      values(packageState.geology).map(lot => values(lot.phases).map(j => [j.nativeId, j.status, j.observedWorkKg, j.observedProcessedKg])),
      values(reclaims).map(r => [r.orderId, r.processedKg, r.status]), recoveryState.reclaim ? [recoveryState.reclaim.orderId, recoveryState.reclaim.processedKg, recoveryState.reclaim.status] : null,
      row.operations.map(o => [o.id, o.status, o.progressKm2, o.capturedPeople, o.travelProgressSeconds, o.creditedEnemyAttritionUnits]),
      rows(s.planetaryMetabolism.shipments).filter(sh => sh.status === 'travelling').map(sh => [sh.id, sh.loadedKg, sh.travelRemainingSeconds]),
      rows(s.planetaryAwakening?.stages).map(r => [r.id, r.components.map(c => [c.theaterId, c.workKg, c.scaffoldRepairWorkKg])]),
      rows(s.planetaryAwakening?.hunt?.sorties).map(r=>[r.id,r.status,r.phaseWorkSeconds,r.phaseElapsedSeconds,r.guidanceSeconds]),s.planetaryAwakening?.integration?.activeSeconds,
      holders.map(r => [r.id, r.supportKg, r.developingSupportKg]), p.war.defeated]);
    const biology = values(s.planetaryNeuralSupport?.holders).some(h => rows(h.broods).some(b => b.workKg >= b.kg * N.workPerKg - Math.max(EPS, b.kg * 1e-10) && b.readyAt > s.elapsed && h.operatingFactor >= .999));
    const geologicalBiology = values(packageState.geology).some(lot => values(lot.phases).some(j => j.receipt?.biologicalWait && s.elapsed < j.deadlineAt));
    const organBiology = rows(s.planetaryAwakening?.stages).some(r => r.mode === 'active' && r.components.some(c => c.operatingFactor > 0 && c.workKg >= c.livingKg * 2 - Math.max(EPS, c.livingKg * 1e-10) && s.elapsed < c.startedAt + 180));
    if (progress !== previousProgress || biology || organBiology || geologicalBiology || values(logistics).some(job => job.biologicalWait)) { previousProgress = progress; lastProgressAt = s.elapsed; }
    observations.push(row); journal('observation', row); lastView = view;
    console.log(JSON.stringify({progress: true, at: row.at, nativeSeconds: s.elapsed - started, wallSeconds: (performance.now() - wall) / 1000,
      retainedPeople: neural.historicalIdentityEndedPeople, supportKg: sum(holders.map(h => h.supportKg)), supportWorkKg: support.workKg,
      nativeSupportRateKgPerSecond, usefulEquivalents: sum(holders.map(h => h.effectiveEquivalentMinds)), warBroken: row.war.organizedBroken}));
    return view;
  }
  function nativeControllerReceipt() {
    const h = s.planetaryInvasion.harvestOrder;
    if (h.reviewCount === lastControllerReview) return;
    lastControllerReview = h.reviewCount;
    journal('native-controller-review', {reviewCount: h.reviewCount, counters: h.counters, reasons: h.lastReasons, receipts: h.lastReceipts,
      limitation: 'Native owner exposes its most recent bounded receipts; cumulative counters and all explicit driver commands are retained.'});
  }
  function maintain(view) {
    const bodyRows = new Map(view.proof.body.nodes.map(r => [r.theaterId, r]));
    for (const r of values(s.planetaryMetabolism.nodes)) {
      if (!(mass(r) > 0)) continue;
      const upkeep = localUpkeep(s, r, bodyRows.get(r.theaterId));
      if (policy.foodPackage?.geologyLots || policy.foodPackage?.receiptBudgeted) {
        // Actual fully paid cargo may bridge an idle reserve floor. It remains
        // in transit, never credited early; a cut/delayed route loses this proof.
        const bridge=rows(view.proof.body.shipments).find(sh=>sh.kind==='fuel'&&sh.toId===r.theaterId&&sh.status==='travelling'&&!sh.returning&&sh.loadedKg>=sh.amountKg&&sh.supplyFactor>=.999&&sh.arteryAccess?.ok&&!sh.arteryAccess.blocked&&Number.isFinite(sh.duration)&&sh.duration>=0&&s.elapsed+sh.duration*1.25+policy.reviewSeconds<=packageState.deadlineAt&&r.fuelKg>upkeep*(sh.duration*1.25+policy.reviewSeconds)&&r.fuelKg+sh.amountKg-upkeep*(sh.duration*1.25+policy.reviewSeconds)>=upkeep*120);
        assert(r.fuelKg>=upkeep*120||bridge,`Actual holder ${r.theaterId} lacks either its120-second maintenance floor or an actually paid, operational incoming bridge inside cash runway.`);
      }
      if (!policy.foodPackage?.geologyLots && !policy.foodPackage?.receiptBudgeted && r.fuelKg < upkeep * 180 && r.reserveKg > 0) attempt('planetary-metabolism-refuel', {theaterId: r.theaterId, amountKg: Math.min(r.reserveKg, Math.max(0, upkeep * policy.maintenanceRunwaySeconds - r.fuelKg))}, 'Maintain actual existing tissue from its local reserve. No global bank or emergency grant.');
      // Cancel future expansion, but never recycle a paid brood or reset spent
      // harvest. Restarting resupply is a newly quoted native commitment.
      if (policy.foodPackage?.holdTheaterIds.includes(r.theaterId) || policy.foodPackage?.holdFoodWhenComplete && packageState.food?.[r.theaterId]?.completed) continue;
      if (policy.lossRecovery?.reclaimTheaterId === r.theaterId) continue; // The explicitly exhausted held reclaim source must not restart obsolete expansion.
      const harvest = r.standingHarvest, t = s.planetaryTheaters.theaters[r.theaterId];
      if (policy.foodPackage?.disposition === 'food' && (!policy.foodPackage.foodTheaterIds.includes(r.theaterId) || !rows(policy.foodPackage.securedFoodTheaterIds).includes(r.theaterId) && !values(packageState.assaults).some(o => o.targetTheaterId === r.theaterId && o.status === 'won') || rows(policy.foodPackage.refitAfterVictory).includes(r.theaterId) && !packageState.food[r.theaterId]?.refitPaid)) continue;
      if (harvest?.enabled && r.commitment === 'expand' && !harvest.sourceSiteId && !harvest.sourceDomainId) {
        command('planetary-metabolism-hold', {theaterId: r.theaterId}, 'Stop future field expansion. Already paid mature anatomy, broods and processed ecology stay in their owners.');
      }
      if (!(r.standingHarvest?.enabled) && t.stockKg > 0 && planetaryWarHarvestAccess(s, r.theaterId).ok) {
        attempt('planetary-metabolism-harvest', {theaterId: r.theaterId, commitment: 'resupply', maxSourceKg: policy.foodPackage?.firstFoodReceiptKg && !rows(policy.foodPackage.fullFoodTheaterIds).includes(r.theaterId) ? Math.min(t.stockKg, policy.foodPackage.firstFoodReceiptKg) : t.stockKg, confirm: true}, 'Feed only secured finite local ecology into the native reserve/fuel yields, not further unplanned body expansion.');
      }
    }
    for (const warning of view.nuclear?.warnings || []) {
      if(policy.foodPackage?.stopForUnansweredNuclearWarning && !rows(s.planetaryNuclear?.responses).some(r=>r.strikeId===warning.id&&r.status==='active')) throw Error(`Observed nuclear warning ${warning.id} requires an explicit response decision; existing paid scatter remains, but no unpriced response is purchased.`);
      if (rows(s.planetaryNuclear?.responses).some(r => r.strikeId === warning.id && r.status === 'active')) continue;
      for (const response of ['disperse', 'intercept']) {
        const offer = rows(warning.responseOffers).find(o => o.response === response);
        if (offer && attempt(offer.action, offer.payload, 'Answer only this actual observed warning with native paid defense and fuel; no omniscient prevention.')) break;
      }
    }
  }
  function retainAndCapture(view) {
    if (policy.foodPackage?.disposition === 'food') return;
    let remaining = Math.max(0, policy.retainedIdentityBudget - planetaryNeuralHarvestProof(s).historicalIdentityEndedPeople);
    if (!remaining) return;
    const supportRows = new Map(rows(view.neuralSupport?.holders).map(r => [r.id, r]));
    for (const theater of view.theaters) {
      if (policy.retainedTargetsByTheater && !policy.retainedTargetsByTheater[theater.id]) continue;
      if (!logisticsReceiverReady(policy, logistics, theater.id)) continue;
      const r = s.planetaryMetabolism.nodes[theater.id], holder = supportRows.get(theater.id);
      if (!r || !holder || holder.operatingFactor < .999 || remaining <= 0) continue;
      const held = holderTotals(s, theater.id);
      let free = Math.max(0, Math.floor((holder.supportKg || 0) / N.supportKgPerEquivalent - held.retainedKg / M.personRawKg - held.grownKg / N.grownKgPerEquivalent));
      if (policy.retainedTargetsByTheater) {
        const target = policy.lossRecovery?.theaterId === theater.id ? (recoveryState.retainedTargetPeople ?? 0) : policy.foodPackage?.supportTheaterId === theater.id ? (packageState.cohort?.retainedTargetPeople ?? 0) : policy.retainedTargetsByTheater[theater.id];
        free = Math.min(free, Math.max(0, target - (s.planetaryNeuralHarvest?.nodes?.[theater.id]?.sourcePeople || 0)));
      }
      if (free <= 0) continue;
      const sources = [{captured: theater.captured, payload: {}}, ...rows(theater.namedSites).filter(site => site.discovered && site.controlled).map(site => ({captured: site.captured, payload: {siteId: site.siteId}}))];
      for (const source of sources) {
        if (policy.captureSourceSitesByTheater?.[theater.id] && !policy.captureSourceSitesByTheater[theater.id].includes(source.payload.siteId)) continue;
        const people = Math.min(remaining, free, source.captured || 0);
        if (!people) continue;
        if (attempt('planetary-neural-harvest', {theaterId: theater.id, ...source.payload, people, confirm: true}, 'Retain only actual living local captives into already matured, supplied, unoccupied dedicated support. Historical meals stay consumed.')) { free -= people; remaining -= people; }
      }
    }
    releaseUnallocatedCustody();
    if (policy.stage !== 'initial-support') for (const proposal of scaleCommandPlan(s, view, policy, [], captureCommitted, logistics, packageState).filter(c => c.action === 'planetary-roundup')) attempt(proposal.action, proposal.payload, proposal.why);
  }
  function continueWar(view) {
    if (policy.war !== 'continue') return;
    for (const proposal of losingFrontWithdrawals(s, policy)) command(proposal.action, proposal.payload, proposal.why, proposal.quote);
    const bodyRows = new Map(view.proof.body.nodes.map(r => [r.theaterId, r]));
    for (const theater of view.theaters) {
      const r = s.planetaryMetabolism.nodes[theater.id];
      if (!r || !mass(r)) continue;
      if (policy.warTheaterIds.length && !policy.warTheaterIds.includes(theater.id)) continue;
      if (!view.proof.war.productiveTheaters.length && rows(theater.pursuitTargets).length && theater.clearance?.startOffer?.quote?.ok && !theater.clearance.enabled) {
        const offer = theater.clearance.startOffer;
        attempt(offer.action, offer.payload, 'Use the native bounded standing clearance only after productive national fronts actually collapse. Its per-sortie guards and cumulative loss limit remain enforced.');
        continue;
      }
      const proposal = quotedFront(s, theater, policy, bodyRows.get(theater.id), policy.foodPackage?.pairedNeural && packageState.deadlineAt ? Math.max(policy.maintenanceRunwaySeconds, packageState.deadlineAt - s.elapsed) : null);
      if (proposal) attempt(proposal.action, proposal.payload, proposal.why);
    }
  }
  function advanceWorldHarvest(view) {
    if(policy.stage!=='world-harvest')return;
    if(!packageState.worldHarvest?.startedAt){
      const payload={commitment:'resupply',confirm:true},q=quotePlanetaryInvasion(s,'planetary-invasion-harvest-start',payload);
      assert(q.ok,`Standing harvest gate changed: ${q.reason}`);
      command('planetary-invasion-harvest-start',payload,'Start paid standing resupply harvest after organized resistance broke; protected identities remain explicit decisions.',q);
      packageState.worldHarvest={startedAt:s.elapsed};
    }
    advanceHarvestRenewal();
    advancePostwarRenewal();
    maintainDedicatedOrgans();
    advanceFirstPlanetaryHunt(view);
    const selected=policy.foodPackage.harvestRecovery;if(!selected)return;
    const r=packageState.worldHarvest.recovery??={refuels:{}};
    for(const p of selected.refuels)if(!r.refuels[p.theaterId]){const q=quotePlanetaryInvasion(s,'planetary-metabolism-refuel',p);assert(q.ok,q.reason);command('planetary-metabolism-refuel',p,'Convert only this selected local reserve to actual maintenance fuel.',q);r.refuels[p.theaterId]={at:s.elapsed,amountKg:p.amountKg};}
    if(!r.shipmentId){const q=quotePlanetaryInvasion(s,'planetary-metabolism-ship',selected.shipment);assert(q.ok,q.reason);const ids=new Set(s.planetaryMetabolism.shipments.map(x=>x.id));command('planetary-metabolism-ship',selected.shipment,'Pay the actual North Atlantic artery cargo; receiver fuel is not credited before arrival.',q);r.shipmentId=s.planetaryMetabolism.shipments.find(x=>!ids.has(x.id)).id;r.arrivalDeadlineAt=s.elapsed+300;}
    if(!r.reclaimId){const q=quotePlanetaryInvasion(s,'planetary-metabolism-reclaim',selected.reclaim);assert(q.ok,q.reason);command('planetary-metabolism-reclaim',selected.reclaim,'Reclaim500Bkg exhausted feeding tissue, accepting the actual1Mkm² coverage reduction; products arrive only through paid processing.',q);r.reclaimId=s.planetaryMetabolism.nodes[selected.reclaim.theaterId].reclaimOrder.id;}
    const shipment=s.planetaryMetabolism.shipments.find(x=>x.id===r.shipmentId);assert(shipment&&shipment.status!=='lost','Selected North Atlantic cargo lost.');if(s.elapsed>r.arrivalDeadlineAt)assert.equal(shipment.status,'delivered','Selected North Atlantic cargo exceeded its actual bounded supply window.');
  }

  function maintainDedicatedOrgans() {
    if(policy.stage!=='world-harvest'||!s.planetaryAwakening||s.planetaryAwakening.maintenance?.enabled)return;
    const pools=Object.entries(s.planetaryAwakening.pools).map(([theaterId,p])=>{const rate=s.planetaryAwakening.stages.flatMap(stage=>stage.components.filter(c=>c.theaterId===theaterId).map(c=>c.livingKg*.000008*(stage.mode==='local'?.25:1))).reduce((a,b)=>a+b,0);return {theaterId,fuelKg:p.fuelKg,rateKgPerSecond:rate,remainingSeconds:rate?p.fuelKg/rate:Infinity};});
    if(pools.every(p=>p.remainingSeconds>=180))return;
    const payload={seconds:Math.min(780,Math.max(180,packageState.deadlineAt-s.elapsed+120))},q=quotePlanetaryInvasion(s,'planetary-awakening-supply-all',payload);
    journal('dedicated-organ-funding-review',{pools,quote:q,fieldMaintenanceSeparate:true});
    assert(q.ok,`Dedicated organ supply has a real local funding blocker: ${q.reason}`);
    command('planetary-awakening-supply-all',payload,'Fund the independent dedicated organ pools at their actual current mode rates before the reserve runway is exhausted. This does not credit or duplicate field fuel.',q);
  }

  function advanceFirstPlanetaryHunt(view) {
    const choice=policy.foodPackage?.firstPlanetaryHunt;if(!choice||policy.stage!=='world-harvest')return;
    const job=packageState.firstPlanetaryHunt??={originalAttentionOrder:[...s.coordination.attentionOrder]};
    const moveOrder=desired=>{for(let i=0;i<desired.length;i++)while(s.coordination.attentionOrder.indexOf(desired[i])>i)command('coordination-move',{pool:'attention',id:desired[i],direction:'up'},'Assign the existing shared attention pool to the actual current planetary phase. This creates no cognition or work.');};
    if(!job.launchedAt){
      assert(view.awakening.world.ready,'Preserve the exact world-proof boundary before the first hunt.');
      if(!job.preparedAt){
        if(!s.planetaryAwakening.maintenance?.enabled)command('planetary-awakening-maintain',{enabled:true},'Explicitly enable paid source-local installed-organ maintenance. Native reviews protect shared field and neural reserves, never teleport distant funds.');
        for(const stage of s.planetaryAwakening.stages)if(stage.mode!=='active')command('planetary-awakening-mode',{stageId:stage.id,mode:'active'},'Activate actual mature planetary organs; upkeep now uses the full native active rate.');
        const payload={seconds:choice.supplySeconds},q=quotePlanetaryInvasion(s,'planetary-awakening-supply-all',payload);assert(q.ok,q.reason);command('planetary-awakening-supply-all',payload,'Pay each real source-local active organ shortfall. Field maintenance, hunting fuel and distant cargo remain separate.',q);
        if(!s.planetaryAwakening.integration.enabled||s.planetaryAwakening.integration.mode!=='sequential')command('planetary-awakening-integrate',{mode:'sequential',confirm:true},'Choose the supported two-billion-equivalent deliberate-wave coordination rather than the larger simultaneous workload.');
        job.preparedAt=s.elapsed;checkpoint('supported-pre-hunt');
      }
      if(choice.prepareOnly)return;
      const payload={tactic:'fragment',confirm:true},q=quotePlanetaryInvasion(s,'planetary-awakening-hunt',payload);assert(q.ok,q.reason);command('planetary-awakening-hunt',payload,'Commit real mature continental hunting tissue and source-local carried fuel to the observed finite object. It is not a new food source.',q);
      const sortie=s.planetaryAwakening.hunt.sorties.at(-1);job.sortieId=sortie.id;job.launchedAt=s.elapsed;job.launchQuote=q;
      const desired=['operations',...job.originalAttentionOrder.filter(x=>x!=='operations'&&x!=='projects'),'projects'];moveOrder(desired);job.operationsFocusAt=s.elapsed;
      journal('first-planetary-hunt-launched',{sortieId:sortie.id,quote:q,attentionOrder:s.coordination.attentionOrder});
    }
    const sortie=s.planetaryAwakening.hunt.sorties.find(r=>r.id===job.sortieId);assert(sortie,'The actual paid hunting sortie must remain recorded.');
    if(job.phase!==sortie.status){job.phase=sortie.status;journal('first-planetary-hunt-phase',{sortie:structuredClone(sortie),integration:structuredClone(s.planetaryAwakening.integration)});}
    assert(sortie.status!=='lost','The actual hunting sortie was lost; preserve its paid outcome before choosing recovery.');
    if(sortie.status==='returned'&&!job.returnedAt){assert(sortie.intercepted,'The returned sortie made no contact; preserve actual losses and the unchanged finite target.');moveOrder(job.originalAttentionOrder);job.returnedAt=s.elapsed;checkpoint('first-hunt-returned');}
    const finish=quotePlanetaryInvasion(s,'planetary-awakening-finish',{confirm:true});if(finish.ok&&!job.finishedAt){command('planetary-awakening-finish',{confirm:true},'Accept the native predatory Earth ending only after the actual finite hunt returned and supported integration completed.',finish);job.finishedAt=s.elapsed;}
  }

  function advancePostwarRenewal(){
    const selected=policy.foodPackage.postwarRenewal;if(!selected)return;
    const bucket=selected.id?(packageState.worldHarvest.postwarRenewals??={}):packageState.worldHarvest,key=selected.id||'postwarRenewal';const r=bucket[key]??={paid:{},refueled:{}};
    for(const [index,x]of selected.actions.entries())if(!r.paid[index]){const returnTheater=selected.clearanceReturnGates?.[index];if(returnTheater){const c=s.planetaryWar.clearanceOrders[returnTheater],op=s.planetaryWar.assaults.find(o=>o.id===c?.operationId);if(c?.enabled||op&&!nativeWarOutcome(op))continue;}const dependency=selected.actionReclaimGates?.[index];if(dependency){const o=s.planetaryMetabolism.nodes[dependency.theaterId].reclaimOrder;if(!r.paid[dependency.actionIndex]||o?.id!==r.paid[dependency.actionIndex].orderId||o.status!=='completed')continue;}if(x.action==='planetary-awakening-supply-all'&&selected.organSupplyReclaimGate){const gate=selected.organSupplyReclaimGate,o=s.planetaryMetabolism.nodes[gate.theaterId].reclaimOrder;if(!r.paid[gate.actionIndex]||o?.id!==r.paid[gate.actionIndex].orderId||o.status!=='completed')continue;}let payload=x.payload;const nextReclaimIndex=selected.refuelForNextReclaim?.[index];if(nextReclaimIndex!==undefined){const next=selected.actions[nextReclaimIndex],b=s.planetaryMetabolism.nodes[payload.theaterId],rq=quotePlanetaryInvasion(s,next.action,next.payload);assert(rq.ok,rq.reason);const rate=localUpkeep(s,b),requiredFuelKg=Math.max(rate*120,rate*(rq.duration+120)-(rq.netFuelYieldKg||0)),amountKg=Math.max(0,Math.ceil(requiredFuelKg-b.fuelKg));if(!amountKg){r.paid[index]={at:s.elapsed,actualFuelKg:b.fuelKg,requiredFuelKg,skippedAlreadyFunded:true};journal('actual-followup-fuel-already-funded',{theaterId:payload.theaterId,nextReclaimIndex,actualFuelKg:b.fuelKg,requiredFuelKg,reason:'Existing real fuel, including native standing maintenance, already covers the next paid reclaim and retained maintenance floor.'});continue;}payload={...payload,amountKg};}const q=quotePlanetaryInvasion(s,x.action,payload);if(!q.ok&&x.action==='planetary-awakening-supply-all'&&selected.reclaimTheaterIds.some(id=>s.planetaryMetabolism.nodes[id].reclaimOrder?.status!=='completed')){const pools=Object.entries(s.planetaryAwakening.pools).map(([id,p])=>{const rate=s.planetaryAwakening.stages.flatMap(stage=>stage.components.filter(c=>c.theaterId===id).map(c=>c.livingKg*.000008*(stage.mode==='local'?.25:1))).reduce((a,b)=>a+b,0);return {id,fuelKg:p.fuelKg,rateKgPerSecond:rate,remainingSeconds:rate?p.fuelKg/rate:null};});r.organSupplyPending={at:s.elapsed,reason:q.reason,pools};journal('actual-dedicated-organ-supply-wait',r.organSupplyPending);continue;}assert(q.ok,q.reason);const out=command(x.action,payload,'Pay selected postwar renewal from real local reserves and finite surplus assault tissue. Actual reclaim products are not credited before work.',q);r.paid[index]={at:s.elapsed,orderId:out.orderId,shipmentId:out.shipmentId,operationId:out.operationId,linkId:out.linkId};}
    for(const job of selected.processNamedRoundups||[]){r.namedProcessing??={};if(r.namedProcessing[job.siteId])continue;const op=s.planetaryWar.assaults.find(o=>o.id===r.paid[job.actionIndex]?.operationId),b=s.planetaryMetabolism.nodes[job.theaterId],people=s.planetaryTheaters.namedSites[job.siteId]?.captured||0;if(op?.status!=='custody'||!(people>0)||b.processingOrder?.status==='processing')continue;const payload={theaterId:job.theaterId,siteId:job.siteId,people,confirm:true},q=quotePlanetaryInvasion(s,'planetary-metabolism-process',payload);assert(q.ok,q.reason);command('planetary-metabolism-process',payload,'Process only actual named custody after the completed paid roundup, through its real local shared capacity.',q);r.namedProcessing[job.siteId]={at:s.elapsed,people};}
    for(const release of selected.priorityAfterLoading||[]){r.priorityReleased??={};if(r.priorityReleased[release.shipmentId])continue;const sh=s.planetaryMetabolism.shipments.find(x=>x.id===release.shipmentId);if(!sh||sh.loadedKg<sh.amountKg||s.planetaryMetabolism.shipments.some(x=>x.fromId===release.theaterId&&x.status==='travelling'&&x.loadedKg<x.amountKg))continue;const payload={theaterId:release.theaterId,priority:release.priority},q=quotePlanetaryInvasion(s,'planetary-metabolism-priority',payload);assert(q.ok,q.reason);command('planetary-metabolism-priority',payload,'The paid cargo has actually finished loading. Return the now-idle local freight allocation to remaining feeding work while its independent journey continues.',q);r.priorityReleased[release.shipmentId]={at:s.elapsed};}
    for(const arrival of selected.arrivalRefuels||[]){r.arrivalRefuels??={};if(r.arrivalRefuels[arrival.shipmentId])continue;const shipment=s.planetaryMetabolism.shipments.find(x=>x.id===arrival.shipmentId);if(shipment?.status!=='delivered')continue;const b=s.planetaryMetabolism.nodes[arrival.theaterId],amountKg=Math.max(0,Math.ceil(localUpkeep(s,b)*(packageState.deadlineAt-s.elapsed+120)-b.fuelKg));if(amountKg){const payload={theaterId:arrival.theaterId,amountKg},q=quotePlanetaryInvasion(s,'planetary-metabolism-refuel',payload);assert(q.ok,q.reason);command('planetary-metabolism-refuel',payload,'Fund the remaining selected maintenance window only after the exact paid cargo actually arrived.',q);}r.arrivalRefuels[arrival.shipmentId]={at:s.elapsed,amountKg};}
    for(const id of selected.reclaimTheaterIds)if(!r.refueled[id]){const b=s.planetaryMetabolism.nodes[id],o=b.reclaimOrder;const completionIndex=selected.reclaimCompletionActionIndices?.[id];if(completionIndex!==undefined&&(!r.paid[completionIndex]||o?.id!==r.paid[completionIndex].orderId))continue;if(o?.status==='completed'){const amountKg=Math.max(0,Math.ceil(localUpkeep(s,b)*(packageState.deadlineAt-s.elapsed+120)-b.fuelKg));if(amountKg>0){if(selected.refuelCaps&&amountKg>(selected.refuelCaps[id]??Infinity))journal('native-upkeep-quote-replaces-forecast',{theaterId:id,forecastKg:selected.refuelCaps[id],actualRequiredKg:amountKg,deadlineAt:packageState.deadlineAt,reason:'Use the actual remaining selected-window requirement and native affordability, not an approximate forecast as a gameplay cap.'});const p={theaterId:id,amountKg},q=quotePlanetaryInvasion(s,'planetary-metabolism-refuel',p);assert(q.ok,q.reason);command('planetary-metabolism-refuel',p,'Use only actually returned reserve for the remaining selected window plus a 120-second maintenance floor.',q);}r.refueled[id]={at:s.elapsed,amountKg};}}
  }

  function advanceHarvestRenewal(){
    const selected=policy.foodPackage.harvestRenewal;if(!selected)return;
    const r=packageState.worldHarvest.renewal??={paid:{},households:{},contingent:{}};
    for(const [index,x]of selected.actions.entries())if(!r.paid[index]){const q=quotePlanetaryInvasion(s,x.action,x.payload);assert(q.ok,q.reason);const out=command(x.action,x.payload,'Pay the selected finite renewal. Reclamation products and cargo are available only after actual work and arrival.',q);r.paid[index]={at:s.elapsed,shipmentId:out.shipmentId,orderId:out.orderId};}
    for(const p of selected.contingentRefuels)if(!r.contingent[p.theaterId]){const o=s.planetaryMetabolism.nodes[p.theaterId].reclaimOrder;if(o?.status==='completed'){const q=quotePlanetaryInvasion(s,'planetary-metabolism-refuel',p);assert(q.ok,q.reason);command('planetary-metabolism-refuel',p,'Convert only actually returned reclaim reserve into its selected maintenance pack.',q);r.contingent[p.theaterId]=s.elapsed;}}
    const recoveryDelivered=Object.values(r.paid).filter(x=>x.shipmentId).every(x=>s.planetaryMetabolism.shipments.find(o=>o.id===x.shipmentId)?.status==='delivered')&&selected.contingentRefuels.every(p=>r.contingent[p.theaterId]);
    if(recoveryDelivered){r.feedingRefits??={};for(const theaterId of ['eu_central','eu_eastern','as_north','na_northern','na_mexico','sa_amazon','oc_australia','af_central'])if(!r.feedingRefits[theaterId]){const p={theaterId,profile:'feeding'},q=quotePlanetaryInvasion(s,'planetary-metabolism-allocate',p);assert(q.ok&&q.costKg<=8e9,`Paid postwar feeding refit changed at ${theaterId}: ${q.reason||q.costKg}`);command('planetary-metabolism-allocate',p,'Reconfigure existing unreserved mature war tissue into paid feeding anatomy after the critical recovery deliveries; preserve native guards and pay actual refit fuel.',q);r.feedingRefits[theaterId]={at:s.elapsed,costKg:q.costKg,movedKg:q.movedKg};}}
    for(const h of selected.households){const job=r.households[h.householdId]??={},site=s.sites.find(t=>t.id===h.siteId),record=s.planetaryTheaters.namedSites[h.siteId];
      if(!job.conquestId&&!record?.controlled){const p={sourceTheaterId:h.theaterId,targetTheaterId:h.theaterId,strongholdSiteId:h.siteId,objective:'territory',assaultKg:150e6,infiltrationKg:0,defenseKg:0,fuelKg:30e6},q=quotePlanetaryInvasion(s,'planetary-assault',p);if(q.ok)job.conquestId=command('planetary-assault',p,'Pay actual local reconquest. This neither consumes residents nor restores the failed old body for free.',q).operationId;}
      let g=planetaryNamedGarrison(s,h.siteId);if(!job.garrisonId&&!g.reservationId){const p={theaterId:h.theaterId,siteId:h.siteId,defenseKg:10000,fuelKg:1e6},q=quotePlanetaryInvasion(s,'planetary-invasion-garrison',p);if(q.ok)job.garrisonId=command('planetary-invasion-garrison',p,'Send exclusive paid defense to this exact home; control and capture wait for actual arrival.',q).reservationId;}
      if(job.captureId&&!job.captureRetry){const old=s.planetaryWar.assaults.find(o=>o.id===job.captureId);if(nativeWarOutcome(old)?.status==='withdrawn'&&nativeWarOutcome(old).capturedPeople===0){job.captureRetry={originalId:job.captureId,at:s.elapsed,reason:old.reason};job.captureId=null;}}
      if(record?.controlled&&g.arrived&&g.supplied&&!job.captureId){const p={theaterId:h.theaterId,siteId:h.siteId,householdId:h.householdId,memberIds:['elder','younger'],people:2,defenseKg:1250,fuelKg:1e6},q=quotePlanetaryInvasion(s,'planetary-roundup',p);if(q.ok)job.captureId=command('planetary-roundup',p,'Explicit hostile choice: capture these two surviving named residents. The standing food policy must separately process actual custody.',q).operationId;}
      if(record?.captured>0&&job.captureId){const line=s.planetaryMetabolism.nodes[h.theaterId]?.processingOrder;if(!line||line.processedPeople>=line.requestedPeople){const p={theaterId:h.theaterId,siteId:h.siteId,people:Math.floor(record.captured),confirm:true},q=quotePlanetaryInvasion(s,'planetary-metabolism-process',p);if(q.ok){command('planetary-metabolism-process',p,'Process the actual captured named residents only when this existing shared line is available; no duplicate biomass or invented deaths.',q);job.processingAt=s.elapsed;}}}
    }
  }

  function advanceCentralIndustry(view) {
    if(policy.stage!=='central-industry')return;
    let job=packageState.centralIndustry;
    if(!job){
      const payload={sourceTheaterId:'af_east_south',targetTheaterId:'af_central',objective:'industry',areaKm2:Math.max(0,s.planetaryTheaters.theaters.af_central.initialAreaKm2-s.planetaryTheaters.theaters.af_central.controlledAreaKm2),assaultKg:150e9,infiltrationKg:0,defenseKg:50e9,fuelKg:30e9},q=quotePlanetaryInvasion(s,'planetary-assault',payload);
      assert(q.ok,`Paid industrial-source attack changed: ${q.reason}`);
      const result=command('planetary-assault',payload,'Strike the surviving productive supply base rather than indefinitely pursuing each replenishable formation. Actual neighboring tissue, guards, transport fuel and native combat remain paid.',q);
      job=packageState.centralIndustry={operationId:result.operationId,at:s.elapsed,deadlineAt:packageState.deadlineAt};
    }
    if(job.status==='won')return;
    const op=rows(s.planetaryWar.assaults).find(o=>o.id===job.operationId);
    assert(op, 'The paid industrial-source operation disappeared before its outcome was recorded.');
    job.status=op.status;job.securedAreaKm2=op.securedAreaKm2;job.lostKg=op.lostKg;
    assert(!['defeated','withdrawn'].includes(op.status), 'The industrial-source attack failed; preserve its actual loss and choose recovery.');
    assert(op.status==='won'||s.elapsed<job.deadlineAt,'The industrial-source attack exceeded the funded existing window.');
  }

  function advancePredatoryAnatomy(view) {
    if (policy.stage !== 'predatory-anatomy') return;
    const sources=['af_east_south','as_south','eu_atlantic','na_us','sa_southern','oc_pacific'];
    const job=packageState.predatoryAnatomy??={};
    if(!job.at){
      assert(policy.logisticsRoutes.every(r=>logistics[r.id]?.status==='delivered'||r.repairOnly&&logistics[r.id]?.status==='ready'),'Predation must not compete with unfinished inherited maintenance loading.');
      assert(packageState.finalResistance?.indianReserve?.status==='delivered','Indian dedicated organ supply must be real delivered reserve.');
      assert(s.elapsed+720<=packageState.deadlineAt,'Price a real maintenance extension before a late predation commitment.');
      const payload={stageId:'predation',sources,confirm:true},q=quotePlanetaryInvasion(s,'planetary-awakening-commit',payload);
      assert(q.ok&&q.structureKg===48e12,`Predatory mantle quote changed: ${q.reason}`);
      for(const id of sources)setRoutineWork(id,'growth','Allocate the existing paid worker to its actual predatory organ; this competes for shared attention and work.');
      command('planetary-awakening-commit',payload,'Commit six source-local predatory organs with their actual mineral anchors and cooling water, before world harvest can spend those reserves.',q);
      job.at=s.elapsed;job.deadlineAt=s.elapsed+720;job.supply={};
      for(const [id,pool] of Object.entries(s.planetaryAwakening.pools)){
        const oldRate=s.planetaryAwakening.stages.filter(r=>r.id!=='predation').flatMap(r=>r.components).filter(c=>c.theaterId===id).reduce((v,c)=>v+c.livingKg*.000008,0);
        const ridge=s.planetaryAwakening.stages.find(r=>r.id==='predation').components.find(c=>c.theaterId===id);
        const target=oldRate*3720+(ridge?ridge.livingKg*.000008*(720+3000*.25):0);
        const amountKg=Math.max(0,Math.ceil(target-pool.fuelKg));
        if(amountKg)command('planetary-awakening-resupply',{theaterId:id,amountKg},'Pay actual local dedicated organ supply for construction then lower-rate local preservation. Field/body upkeep remains separately funded.');
        job.supply[id]={amountKg,targetFuelKg:target};
      }
      journal('predatory-mantle-paid',{job,structureKg:48e12,workKg:96e12,constructionFuelKg:.768e12});
    }
    const current=getView(s,{includePlanning:false}).planetaryInvasion.awakening.stages.find(r=>r.id==='predation');
    assert(current,'Paid predatory anatomy must remain in its native owner.');
    job.nativeReadiness=current;
    if(!job.completed&&current.complete){
      command('planetary-awakening-mode',{stageId:'predation',mode:'local'},'Keep the actually mature predatory anatomy alive locally while the remaining world is harvested. This releases integrated attention, not material or maintenance obligations.');
      job.completed=true;job.completedAt=s.elapsed;journal('predatory-mantle-mature-local',{job});
    }
    assert(job.completed||s.elapsed<job.deadlineAt,'Predatory development exceeded its reviewed real shared-work window; preserve actual work and reallocate before continuing.');
  }

  function advanceFinalResistance(view) {
    if (policy.stage !== 'final-resistance') return;
    const plan=FINAL_RESISTANCE_SELECTION, job=packageState.finalResistance??={startedAt:s.elapsed,strongholds:{}};
    if (!job.clearance) {
      const q=quotePlanetaryInvasion(s,plan.clearance.action,plan.clearance.payload);
      assert(q.ok, `Standing clearance is no longer valid: ${q.reason}`);
      command(plan.clearance.action,plan.clearance.payload,'Authorize the observed Central African standing pursuit with native per-sortie guard preservation and its finite cumulative loss stop.',q);
      job.clearance={at:s.elapsed,payload:plan.clearance.payload};
    }
    if (!job.indianReserve) {
      const q=quotePlanetaryInvasion(s,'planetary-metabolism-ship',plan.indianReserve);
      assert(q.ok, `Actual Indian organ-reserve supply is blocked: ${q.reason}`);
      const result=command('planetary-metabolism-ship',plan.indianReserve,'Deliver actual reserve, not field fuel, for the Indian circulation pool. Native loading queue and travel remain paid.',q);
      job.indianReserve={id:result.shipmentId,at:s.elapsed,deadlineAt:Math.min(packageState.deadlineAt,s.elapsed+650)};
    }
    const supply=s.planetaryMetabolism.shipments.find(r=>r.id===job.indianReserve.id);
    if (job.indianReserve.status!=='delivered') {
      assert(supply, 'The actual Indian reserve shipment owner vanished before receipt.');
      job.indianReserve.status=supply.status;
      assert(!['lost','returned'].includes(supply.status)&&s.elapsed<=job.indianReserve.deadlineAt,'The Indian reserve delivery failed or exceeded its paid reviewed deadline.');
    }
    for (const payload of plan.strongholds) {
      const id=payload.strongholdSiteId, record=job.strongholds[id];
      if(record?.status==='won')continue;
      if(record){
        const op=rows(s.planetaryWar.assaults).find(o=>o.id===record.operationId);
        if(s.planetaryTheaters.namedSites[id]?.controlled){record.status='won';record.completedAt=s.elapsed;journal('named-stronghold-earned',{siteId:id,operationId:record.operationId,ownLossKg:op?.lostKg||0});continue;}
        assert(op&&active(op)&&s.elapsed<record.deadlineAt,`Named stronghold ${id} did not resolve through its actual paid operation.`);
        continue;
      }
      if(rows(s.planetaryWar.assaults).some(o=>o.sourceTheaterId===payload.sourceTheaterId&&active(o)))continue;
      const q=quotePlanetaryInvasion(s,'planetary-assault',payload);
      assert(q.ok, `Named territorial commitment ${id} changed: ${q.reason}`);
      const result=command('planetary-assault',payload,'Use the explicit small local territorial column; keep all guards and resolve three European sites sequentially. No people are automatically food.',q);
      job.strongholds[id]={operationId:result.operationId,at:s.elapsed,status:'active',deadlineAt:Math.min(packageState.deadlineAt,s.elapsed+300)};
    }
    job.complete=plan.strongholds.every(p=>job.strongholds[p.strongholdSiteId]?.status==='won')&&job.indianReserve.status==='delivered'&&policy.logisticsRoutes.every(r=>logistics[r.id]?.status==='delivered'||r.repairOnly&&logistics[r.id]?.status==='ready');
  }

  function advancePaidSurvivors(view) {
    const choice = policy.lossRecovery;
    if (!choice) return;
    const body = s.planetaryMetabolism.nodes[choice.theaterId], holder = s.planetaryNeuralSupport.holders[choice.theaterId];
    if (!recoveryState.initialized) {
      const plan = planPaidSurvivorRecovery(s, view, choice, recoveryState);
      journal('explicit-paid-survivor-recovery-plan', {policyTransition, plan});
      if (!plan.protectionAlreadyExpressed) {
        const q = plan.protectionQuote, remainingWorkKg = sum(rows(holder.broods).map(b => Math.max(0, b.kg * N.workPerKg - b.workKg)));
        const localPack = (q.upkeepFuelKgPerSecondAfter + holderTotals(s, choice.theaterId).heldKg * N.upkeepPerKgSecond) * policy.maintenanceRunwaySeconds;
        assert(q.ok && q.costKg <= choice.maximumProtectionFuelKg && body.fuelKg - q.costKg >= localPack + remainingWorkKg * M.processingFuelKgPerRawKg,
          `The actual radiation-repair quote or protected work/maintenance fuel pack changed: ${q.reason || 'local affordability failed'}`);
        command('planetary-metabolism-adapt', plan.protectionPayload, 'Pay actual local fuel for learned radiation repair. It reduces future fallout injury, never restores lost tissue or cancels the existing strike/dispersal.', q);
        recoveryState.protection = {at: s.elapsed, capability: choice.protection, paidFuelKg: q.costKg};
      } else recoveryState.protection ||= {alreadyExpressed: true, capability: choice.protection};
      const source = s.planetaryMetabolism.nodes[choice.reclaimTheaterId];
      assert(!source.standingHarvest?.enabled && !(source.processingRateKgPerSecond > 0)
        && !rows(s.planetaryMetabolism.shipments).some(sh => sh.status === 'travelling' && [sh.fromId, sh.toId].includes(choice.reclaimTheaterId)), 'The exhausted Southern Ocean hold would interrupt actual feeding or required cargo; review instead.');
      if (source.commitment !== 'hold') command('planetary-metabolism-hold', plan.holdPayload, 'Hold this actually exhausted source so its already learned dormancy reduces inherited maintenance; no tissue or route is removed.', plan.holdQuote);
      assert(plan.routineAffordable, 'The projected dedicated reclaim workload cannot use routine focus without displacing protected existing attention.');
      if (s.planetaryCognition.focus[choice.reclaimTheaterId] !== 'routine') command('planetary-cognition-focus', {theaterId: choice.reclaimTheaterId, mode: 'routine'}, 'Spend already useful supplied attention on this one finite reclamation workload; other quiet hubs keep their current focus.');
      const q = quotePlanetaryInvasion(s, 'planetary-metabolism-reclaim', plan.reclaimPayload);
      assert(q.ok && q.coverageLostKm2 <= EPS && q.duration > 0 && q.duration <= choice.reclaimMaximumSeconds
        && q.netFuelProductionKgPerSecond >= q.upkeepFuelKgPerSecondDuring + plan.arteryUpkeepKgPerSecond
        && ['freight', 'synapse', 'defense', 'assault'].every(role => q.remainingRoles[role] === source.roles[role]), `The exact 10T feeding-only reclaim no longer preserves its paid capacity/coverage/guard/artery fuel conditions: ${q.reason || 'fresh quote changed'}`);
      const result = command('planetary-metabolism-reclaim', plan.reclaimPayload, 'Reclaim exactly this finite exhausted feeding surplus through real shared work. Its actual output supports the retained field and arteries; no fuel gift or growth is introduced.', q);
      recoveryState.reclaim = {orderId: result.orderId, at: s.elapsed, deadlineAt: s.elapsed + choice.reclaimMaximumSeconds,
        initialKg: choice.reclaimKg, status: 'working', lastProgressAt: s.elapsed, processedKg: 0,
        reserveYieldBeforeKg: source.reclamation.reserveYieldKg, fuelYieldBeforeKg: source.reclamation.fuelYieldKg,
        quotedSeconds: q.duration, quotedWorkKg: q.workKg, attentionProjection: plan.projectedComponent};
      recoveryState.initialized = true;
    }
    const balance = paidSurvivorBalance(s, choice);
    assert(balance.lossFraction <= choice.maximumLossFraction, `Original paid support loss ${balance.lostKg} kg exceeds the explicit 1% survival budget; no automatic replacement is permitted.`);
    assert(holder.operatingFactor >= .999 && body.operatingFactor >= .999, 'Protected surviving support or its real body is no longer supplied.');
    const brood = rows(holder.broods).find(b => b.id === choice.broodId);
    if (brood) assert(s.elapsed < choice.supportDeadlineAt, 'The original paid support missed its unchanged fixed deadline.');
    if (!rows(holder.broods).length && recoveryState.retainedTargetPeople === undefined) {
      const neural = s.planetaryNeuralHarvest.nodes[choice.theaterId], held = holderTotals(s, choice.theaterId);
      const free = Math.max(0, Math.floor(holder.supportKg / N.supportKgPerEquivalent - held.retainedKg / M.personRawKg - held.grownKg / N.grownKgPerEquivalent));
      const op = s.planetaryWar.assaults.find(o => o.id === choice.operationId);
      const pool = op?.strongholdSiteId ? s.planetaryTheaters.namedSites[op.strongholdSiteId] : s.planetaryTheaters.theaters[choice.theaterId];
      const addedPeople = Math.min(free, pool?.captured || 0, policy.retainedTargetsByTheater[choice.theaterId] - neural.sourcePeople);
      assert(addedPeople > 0, 'The protected original support has no actual surviving free capacity and living captive cohort.');
      Object.assign(recoveryState, {cohortCommittedAt: s.elapsed, originalRegionalTarget: policy.retainedTargetsByTheater[choice.theaterId],
        retainedTargetPeople: neural.sourcePeople + addedPeople, addedPeople, supportedCapacityAtCommit: holder.supportKg / N.supportKgPerEquivalent,
        supportLossKgAtCommit: balance.lostKg, originalSupportDeadlineAt: choice.supportDeadlineAt});
      journal('loss-adjusted-surviving-cohort', {...recoveryState, reason: 'Commit only actual surviving supported living people. Original lifetime target is explicitly reduced, not silently refilled or treated as revived tissue.'});
    }
    const source = s.planetaryMetabolism.nodes[choice.reclaimTheaterId], job = recoveryState.reclaim, order = source.reclaimOrder;
    assert(order?.id === job.orderId, 'The paid Southern Ocean reclaim identity changed; do not repeat it.');
    if (order.processedKg > job.processedKg + EPS) job.lastProgressAt = s.elapsed;
    Object.assign(job, {processedKg: order.processedKg, remainingKg: order.remainingKg, lostKg: order.lostKg, workKg: order.workKg,
      actualReserveYieldKg: source.reclamation.reserveYieldKg - job.reserveYieldBeforeKg,
      actualFuelYieldKg: source.reclamation.fuelYieldKg - job.fuelYieldBeforeKg, reason: order.reason});
    if (order.status === 'completed') {if (job.status !== 'completed') journal('southern-paid-reclaim-completed', {job}); job.status = 'completed'; job.completedAt = order.endedAt;}
    else assert(order.status === 'working' && s.elapsed < job.deadlineAt && s.elapsed - job.lastProgressAt < policy.ownedWorkStallSeconds,
      `Paid Southern Ocean reclaim ${job.orderId} is ${order.status}: ${order.reason}. Processed ${order.processedKg}, pending ${order.remainingKg}, lost ${order.lostKg}; actual deadline ${job.deadlineAt}.`);
  }
  function advanceFoodPackage(view) {
    const choice = policy.foodPackage;
    if (!choice) return;
    if(choice.continuation&&!packageState.extensionCommitments?.[choice.id]){
      const proposal=s.elapsed===started?initialPlan.foodPackage:planNorthernFoodPackage(s,view,policy,packageState,localUpkeep,logistics);assert(!proposal.blockers.length,`Follow-on allocation blocked: ${proposal.blockers.join(' ')}`);
      for(const entry of proposal.commands){if(packageState.setupDone[entry.commitmentId])continue;command(entry.action,entry.payload,entry.why,entry.quote);packageState.setupDone[entry.commitmentId]={at:s.elapsed,amountKg:entry.payload.amountKg||0};}
      packageState.extensionCommitments??={};packageState.extensionCommitments[choice.id]={at:s.elapsed,deadlineAt:packageState.deadlineAt,budgets:proposal.budgets};journal('explicit-paid-followon-allocation',{proposal,preservedDeadlineAt:packageState.deadlineAt});
    }
    if (!packageState.initialized) {
      const proposal = (policy.foodPackage?.geologyLots || policy.foodPackage?.receiptBudgeted) && s.elapsed === started ? initialPlan.foodPackage : planNorthernFoodPackage(s, view, policy, packageState, localUpkeep);
      assert(!proposal.blockers.length, `Combined northern food allocation blocked: ${proposal.blockers.join(' ')}`);
      packageState.setupDone ??= {}; packageState.assaults ??= {};
      packageState.startedAt ??= s.elapsed;
      packageState.deadlineAt ??= s.elapsed + choice.protectedRunwaySeconds;
      packageState.food ??= Object.fromEntries(proposal.sourceFood.map(row => [row.theaterId, {...row, lastProgressAt: s.elapsed, harvestedKg: 0}]));
      packageState.fundingPreflight = {at: s.elapsed, originStateSha256: proposal.originStateSha256, budgets: proposal.budgets};
      journal('northern-food-combined-allocation', {proposal, fixedPackageDeadlineAt: packageState.deadlineAt,
        limitation: 'These are authored paid commitments. Northern food, mature relocated anatomy, support and retained identities have not been earned.'});
      for (const entry of proposal.commands) {
        if (entry.commitmentId && packageState.setupDone[entry.commitmentId]) continue;
        command(entry.action, entry.payload, entry.why);
        if (entry.commitmentId) packageState.setupDone[entry.commitmentId] = {at: s.elapsed, amountKg: entry.payload.amountKg};
      }
      if (choice.existingOrganSupplySeconds && !packageState.existingOrganSupplyPaid) {
        if (proposal.existingOrganSupply?.ok) command('planetary-awakening-supply-all', {seconds: choice.existingOrganSupplySeconds}, 'Renew each existing circulation pool from its own actual source, before this longer package advances.');
        packageState.existingOrganSupplyPaid = {at: s.elapsed, seconds: choice.existingOrganSupplySeconds};
      }
      for (const entry of proposal.assaults) {
        if (entry.requiresRoutes?.length) continue;
        if (packageState.assaults[entry.id]) continue;
        const result = command(entry.action, entry.payload, 'Commit the declared real assault and guards to unlock actual unconsumed northern territory. No victory, secured ground or food is credited before native combat.');
        packageState.assaults[entry.id] = {operationId: result.operationId, at: s.elapsed,
          deadlineAt: s.elapsed + choice.territorialDeadlineSeconds, targetTheaterId: entry.payload.targetTheaterId};
      }
      packageState.initialized = true;
    }
    // Conditional reserve conversions are distinct paid commitments. Their
    // named native receipts, not nominal journey times, release the payment.
    for (const entry of rows(choice.localRefuels).filter(r => rows(r.requiresDelivered).length || rows(r.requiresReclaims).length)) {
      if (packageState.setupDone[entry.id] || rows(entry.requiresDelivered).some(id => logistics[id]?.status !== 'delivered')
        || rows(entry.requiresReclaims).some(id => reclaims[id]?.status !== 'completed')) continue;
      const payload = {theaterId: entry.theaterId, amountKg: entry.amountKg};
      const quote = quotePlanetaryInvasion(s, 'planetary-metabolism-refuel', payload);
      assert(quote?.ok, `Receipt-funded refuel ${entry.id} rejected: ${quote?.reason}. Its actual receipts do not authorize an unpriced substitute.`);
      command('planetary-metabolism-refuel', payload, 'Convert only this exact current local reserve after every named cargo/reclamation receipt has actually completed.', quote);
      packageState.setupDone[entry.id] = {at: s.elapsed, amountKg: entry.amountKg, requiresDelivered: entry.requiresDelivered, requiresReclaims: entry.requiresReclaims};
    }
    packageState.organRenewals ??= {};
    for (const renewal of rows(choice.organSupplyRenewals)) {
      if (packageState.organRenewals[renewal.id] || s.elapsed < packageState.startedAt + renewal.afterSeconds) continue;
      const quote = quotePlanetaryInvasion(s, 'planetary-awakening-supply-all', {seconds: renewal.seconds});
      assert(quote?.ok, `Existing-organ renewal ${renewal.id} lacks actual source-local reserve: ${quote?.reason}.`);
      command('planetary-awakening-supply-all', {seconds: renewal.seconds}, 'Renew only the already built organs from their actual local source balances; no new organ is selected.', quote);
      packageState.organRenewals[renewal.id] = {at: s.elapsed, quote};
    }
    if (packageState.completed) return;
    assert(s.elapsed < packageState.deadlineAt, `The northern food package reached its fixed paid maintenance horizon ${packageState.deadlineAt}; preserve actual progress and choose a newly funded continuation.`);
    for (const plan of choice.assaults) {
      if (packageState.assaults[plan.id] || (!rows(plan.requiresRoutes).length&&!rows(plan.requiresAssaultWins).length)) continue;
      if(rows(plan.requiresAssaultWins).some(id=>packageState.assaults[id]?.status!=='won')||rows(plan.requiresSetup).some(id=>!packageState.setupDone[id])||rows(plan.requiresReclaims).some(id=>reclaims[id]?.status!=='completed'))continue;
      if (rows(plan.requiresRoutes).some(id => {const r = policy.logisticsRoutes.find(r => r.id === id); return r?.repairOnly ? logistics[id]?.status !== 'ready' : logistics[id]?.status !== 'delivered';})) continue;
      const payload = packageAssaultPayload(s, plan), quote = quotePlanetaryInvasion(s, 'planetary-assault', payload);
      assert(quote?.ok, `The actual arrived-route territorial order ${plan.id} is blocked: ${quote?.reason}. No substitute or repeated attack selected.`);
      const result = command('planetary-assault', payload, 'Commit this exact territorial column only after the identified route is operational. Fresh observed unheld area, source roles and paid fuel govern the native battle.', quote);
      packageState.assaults[plan.id] = {operationId: result.operationId, at: s.elapsed, deadlineAt: Math.min(packageState.deadlineAt, s.elapsed + (plan.maximumSeconds || choice.territorialDeadlineSeconds)), targetTheaterId: payload.targetTheaterId};
    }
    for (const [planId, job] of Object.entries(packageState.assaults)) {
      const independent = choice.assaults.find(plan => plan.id === planId)?.independent === true;
      // Closed native rows are compacted. A journal-backed observed win is a
      // durable terminal receipt, not an instruction to locate or replay it.
      if ((job.status === 'won' || independent && job.independentOutcome) && Number.isFinite(job.completedAt) && job.completedAt <= s.elapsed) continue;
      const operation = s.planetaryWar.assaults.find(o => o.id === job.operationId);
      assert(operation, `Northern territorial operation ${job.operationId} is missing; no repeat is permitted.`);
      Object.assign(job, {status: operation.status, securedAreaKm2: operation.securedAreaKm2, ownLostKg: operation.lostKg});
      if (choice.maximumCombatLossFraction && operation.lostKg > operation.initialMassKg * choice.maximumCombatLossFraction && active(operation) && operation.status !== 'returning') {
        command('planetary-withdraw', {id: operation.id}, 'Withdraw this real package column after its explicit material-loss ceiling. Preserve casualties and return surviving paid tissue normally.');
        if (!independent) throw Error(`Territorial operation ${operation.id} crossed its ${choice.maximumCombatLossFraction * 100}% loss limit and is withdrawing; no replacement attack selected.`);
        job.status = operation.status; journal('independent-named-column-withdrawing', {planId, job}); continue;
      }
      if (operation.status === 'won') { job.completedAt ??= s.elapsed; continue; }
      if (independent && !active(operation)) { job.completedAt ??= s.elapsed; job.independentOutcome = operation.status; journal('independent-named-column-ended', {planId, job}); continue; }
      if (independent && operation.status === 'returning' && s.elapsed < packageState.deadlineAt) continue;
      assert(active(operation) && operation.status !== 'returning' && s.elapsed < job.deadlineAt,
        `Northern territorial operation ${job.operationId} is ${operation.status}, with ${operation.securedAreaKm2} km² secured and ${operation.lostKg} kg own losses. Its fixed deadline is ${job.deadlineAt}; no automatic replacement attack.`);
    }
    for (const id of choice.foodTheaterIds) {
      const victory = values(packageState.assaults).find(r => r.targetTheaterId === id && r.status === 'won');
      const needsRefit = rows(choice.refitAfterVictory).includes(id);
      const foodState = packageState.food[id];
      if (needsRefit && victory && !foodState.refitPaid) {
        const quote = quotePlanetaryInvasion(s, 'planetary-metabolism-allocate', {theaterId: id, profile: 'balanced'});
        assert(quote?.ok && quote.costKg <= choice.maximumRefitFuelKg, `Actual victorious survivor refit at ${id} is blocked or exceeds its bound: ${quote?.reason || quote?.costKg}.`);
        command('planetary-metabolism-allocate', {theaterId: id, profile: 'balanced'}, 'Refit only actual surviving settled combat anatomy into the paid balanced working body. This creates no tissue and preserves the battle loss ledger.', quote);
        foodState.refitPaid = {at: s.elapsed, costKg: quote.costKg, movedKg: quote.movedKg};
      }
      if (choice.disposition === 'food' && ((!victory && !rows(choice.securedFoodTheaterIds).includes(id)) || needsRefit && !foodState.refitPaid)) continue;
      const record = packageState.food[id], theater = s.planetaryTheaters.theaters[id], node = s.planetaryMetabolism.nodes[id];
      const harvestedKg = Math.max(0, theater.harvestedKg - record.harvestedBeforeKg);
      if (harvestedKg > record.harvestedKg + EPS) record.lastProgressAt = s.elapsed;
      Object.assign(record, {harvestedKg, actualRemainingStockKg: theater.stockKg, actualProcessingRateKgPerSecond: node.processingRateKgPerSecond});
      const available = planetaryWarHarvestAccess(s, id);
      if (theater.stockKg > Math.max(1, record.remainingStockKg * 1e-12) && available.ok && node.standingHarvest?.enabled) {
        // Allocating existing attention and work is explicit, not a rate grant.
        if (!record.feedingPriorityAllocated) {
          const focus = quotePlanetaryInvasion(s, 'planetary-cognition-focus', {theaterId: id, mode: 'routine'});
          assert(focus.ok, `Actual northern feeding focus at ${id}: ${focus.reason}`);
          const prospective = getView(routineWorkProjection(s, id, 'feeding'), {includePlanning: false}).planetaryInvasion.cognition.attention;
          const component = prospective.components.find(c => c.id === prospective.nodeFactors[id].componentId);
          assert(component.capacity >= component.demand, `Routine northern feeding at ${id} exceeds its actual supplied attention component.`);
          journal('northern-feeding-priority-quote', {theaterId: id, prospectiveComponentDemand: component.demand, suppliedComponentCapacity: component.capacity});
          setRoutineWork(id, 'feeding', 'Allocate this actual northern source to feeding only after native combat opens unconsumed ground. Mature founders and all paid journeys remain separately tracked.');
          record.feedingPriorityAllocated = true; record.lastProgressAt = s.elapsed;
        }
        assert(node.operatingFactor >= .999 && s.elapsed - record.lastProgressAt < policy.ownedWorkStallSeconds,
          `Actual northern food at ${id} is no longer supplied or progressing; ${harvestedKg} kg harvested, ${theater.stockKg} kg left. No future food pays maintenance.`);
      }
      if (choice.firstFoodReceiptKg && !rows(choice.fullFoodTheaterIds).includes(id)) {
        record.completionEvidence = boundedFoodCompletion(node.standingHarvest, {
          goalKg: Math.min(choice.firstFoodReceiptKg, record.remainingStockKg * choice.minimumFoodHarvestFraction),
          harvestedKg, startedAt: packageState.startedAt});
        record.completed = record.completionEvidence.completed;
      } else record.completed = theater.stockKg <= Math.max(1, record.remainingStockKg * 1e-12)
        && harvestedKg >= record.remainingStockKg * choice.minimumFoodHarvestFraction;
      if (choice.holdFoodWhenComplete && record.completed && !record.heldAfterFood) {
        if (node.commitment !== 'hold') command('planetary-metabolism-hold', {theaterId: id}, 'Hold this actual exhausted source after its food receipt; preserve working anatomy and full neural capacity.');
        record.heldAfterFood = true;
      }
      if (choice.regionalFoodPrerequisite === id && !record.completed && values(packageState.assaults).some(job => job.targetTheaterId === id && job.status === 'won') && !available.ok) throw Error(`Paid regional food access at ${id} was lost: ${available.reason}. No future receipt is credited.`);
      if (theater.stockKg <= Math.max(1, record.remainingStockKg * 1e-12) && !record.completed)
        throw Error(`Northern source ${id} is exhausted but only ${harvestedKg} kg was actually harvested from its ${record.remainingStockKg} kg starting stock. Destruction is not food.`);
    }
    advanceGeologicalAnchors(view);
    advanceHybridAnatomy(view);
    if (choice.organ) advanceContinentalOrgan(view);
    if (choice.disposition === 'food') {
      const routesComplete = policy.logisticsRoutes.every(r => r.repairOnly ? logistics[r.id]?.status === 'ready' : logistics[r.id]?.status === 'delivered');
      if ((routesComplete || choice.stopBeforeAllRoutes) && choice.assaults.every(r => packageState.assaults[r.id]?.status === 'won' || r.independent && packageState.assaults[r.id]?.independentOutcome) && values(packageState.food).every(r => r.completed)
        && (!choice.organ || packageState.organ?.completed) && rows(choice.geologyLots).every(lot => packageState.geology?.[lot.id]?.completed) && rows(policy.logisticsReclaims).every(r => reclaims[r.routeId]?.status === 'completed')) {
        for (const lot of rows(choice.geologyLots)) assert(s.planetaryMetabolism.nodes[lot.theaterId].reserveKg >= lot.protectedReserveKg + planetaryMetabolismReserveFloor(s, lot.theaterId), `Actual ${lot.theaterId} geological receipts lack the protected 8.57 T local later-organ reserve; stop for a real allocation decision.`);
        const paidPredation = packageState.predatoryAnatomy?.completed && s.planetaryAwakening?.stages.find(r=>r.id==='predation');
        const predationSettled = paidPredation && paidPredation.components.length===6 && paidPredation.components.every(c=>c.livingKg>0&&c.workKg>=c.livingKg*2-Math.max(EPS,c.livingKg*1e-10)&&s.elapsed>=c.startedAt+180);
        for (const [id, kg] of Object.entries(choice.protectedReserveKgByTheater || {})) if(!predationSettled) assert(s.planetaryMetabolism.nodes[id].reserveKg >= kg + planetaryMetabolismReserveFloor(s, id), `The actual later-organ reserve at ${id} fell below its protected local allocation.`);
        if(predationSettled&&!packageState.futurePredationEarmarkRetired){packageState.futurePredationEarmarkRetired={at:s.elapsed,paidAt:packageState.predatoryAnatomy.at};journal('paid-predation-retires-future-cash-earmark',{...packageState.futurePredationEarmarkRetired,localReserveFloorsPreserved:true});}
        packageState.unfinishedBridgeObligations = policy.logisticsRoutes.filter(r => logistics[r.id]?.status !== 'delivered').map(r => ({route: r, paidReceipt: logistics[r.id] || null}));
        packageState.completed = true; packageState.completedAt = s.elapsed;
        journal('continental-package-native-completion', {package: packageState, limitation: choice.stopBeforeAllRoutes ? 'Actual selected organ maturity and independent front outcome only. Pending paid and unissued maintenance bridge obligations remain explicit; no arrival, victory, world or ending is invented.' : 'Real corridors, surviving organ development, territorial wins and bounded food receipts only. Existing retained identities remain historical; no world or ending claim.'});
      }
      return;
    }
    const id = choice.supportTheaterId, support = s.planetaryNeuralSupport.holders[id], neural = s.planetaryNeuralHarvest.nodes[id] || {sourcePeople: 0, broods: []};
    const commitment = packageState.supportCommitment;
    if (commitment) {
      const held = holderTotals(s, id), survivingNewSupportKg = Math.max(0, held.supportKg - commitment.maturedBeforeKg);
      commitment.lostKg = Math.max(0, commitment.inputKg - survivingNewSupportKg);
      assert(commitment.lostKg <= commitment.inputKg * choice.supportLossFraction,
        `Southeast Asian paid support lost ${commitment.lostKg} kg, above its explicit ${choice.supportLossFraction * 100}% bound. A real protect, repair or smaller allocation decision is required.`);
      const developing = rows(support.broods).filter(b => b.kind === 'support');
      const remainingWorkKg = sum(developing.map(b => Math.max(0, b.kg * N.workPerKg - b.workKg)));
      const completedWorkKg = sum(developing.map(b => b.workKg)) + Math.max(0, support.supportKg - commitment.maturedBeforeKg) * N.workPerKg;
      if (commitment.observedWorkKg === undefined || completedWorkKg > commitment.observedWorkKg + EPS) commitment.lastWorkAt = s.elapsed;
      commitment.observedWorkKg = completedWorkKg; commitment.remainingWorkKg = remainingWorkKg;
      commitment.deadlineAt ??= commitment.at + policy.maximumBootstrapWaitSeconds;
      const biologicalWait = developing.length && developing.every(b => b.workKg >= b.kg * N.workPerKg - Math.max(EPS, b.kg * 1e-10) && s.elapsed < b.readyAt && b.readyAt <= commitment.deadlineAt);
      if (developing.length) assert(support.operatingFactor >= .999 && s.elapsed < commitment.deadlineAt
        && (biologicalWait || s.elapsed - commitment.lastWorkAt < policy.ownedWorkStallSeconds),
        `Southeast Asian support has ${remainingWorkKg} work-kg pending, ${commitment.lostKg} kg lost and fixed deadline ${commitment.deadlineAt}. Only positive paid work or an actually completed-work biological wait qualifies.`);
      if (!developing.length && !packageState.cohort) {
        assert(support.operatingFactor >= .999 && support.mode === 'full', 'The paid mature Southeast Asian support is not fully supplied; no capture is started.');
        const theater = view.theaters.find(t => t.id === id), source = knownCustodySources(s, theater).filter(r => r.retentionAvailable && r.people > 0 && r.captured === 0).sort((a, b) => b.people - a.people)[0];
        const free = Math.max(0, Math.floor(support.supportKg / N.supportKgPerEquivalent - held.retainedKg / M.personRawKg - held.grownKg / N.grownKgPerEquivalent));
        const people = Math.min(choice.retainedTargetPeople - neural.sourcePeople, free, source?.people || 0);
        assert(people > 0, 'No actual living local source fits the mature supported Southeast Asian cohort.');
        packageState.cohort = {captureTargetPeople: neural.sourcePeople + people, chosenAt: s.elapsed,
          sourcePeopleBefore: neural.sourcePeople, supportedCapturePeople: people, survivingSupportKg: support.supportKg,
          originalTargetPeople: choice.retainedTargetPeople, automaticReplacementSupportKg: 0};
        journal('mature-supported-capture-goal', {cohort: packageState.cohort, supportLossKg: commitment.lostKg});
      }
    }
    if (packageState.captureOperationId && packageState.cohort.retainedTargetPeople === undefined) {
      const operation = s.planetaryWar.assaults.find(o => o.id === packageState.captureOperationId);
      assert(operation, 'The recorded Southeast Asian capture is missing; do not repeat its payment.');
      if (operation.status === 'custody' || operation.status === 'won') {
        const held = holderTotals(s, id), pool = operation.strongholdSiteId ? s.planetaryTheaters.namedSites[operation.strongholdSiteId] : s.planetaryTheaters.theaters[id];
        const free = Math.max(0, Math.floor(support.supportKg / N.supportKgPerEquivalent - held.retainedKg / M.personRawKg - held.grownKg / N.grownKgPerEquivalent));
        const people = Math.min(free, pool.captured || 0, packageState.cohort.captureTargetPeople - neural.sourcePeople);
        assert(people > 0 && support.operatingFactor >= .999 && support.mode === 'full', 'The completed real capture lacks supplied surviving support; stop before any irreversible retention.');
        Object.assign(packageState.cohort, {retainedTargetPeople: neural.sourcePeople + people, selectedAt: s.elapsed,
          capturedLivingPeople: pool.captured, supportedRetentionPeople: people, survivingSupportKgAtRetention: support.supportKg});
        journal('survival-adjusted-retention-goal', {cohort: packageState.cohort,
          reason: 'Retain only actual captured people that fit the surviving mature support. Release remaining living custody through native withdrawal; no top-up or identity reversal.'});
      } else assert(active(operation), `Southeast Asian capture ${operation.id} ended as ${operation.status}; no automatic repeat.`);
    }
    const cohort = packageState.cohort;
    if (cohort?.retainedTargetPeople !== undefined && neural.sourcePeople >= cohort.retainedTargetPeople
      && cohort.custodyResolved && !rows(neural.broods).length && !rows(support.broods).length
      && policy.logisticsRoutes.every(r => logistics[r.id]?.status === 'delivered')
      && values(packageState.assaults).every(r => r.status === 'won') && values(packageState.food).every(r => r.completed)
      && rows(policy.logisticsReclaims).every(r => reclaims[r.routeId]?.status === 'completed')
      && (!choice.pairedNeural || packageState.pairedNeural?.completed) && (!choice.circulation || packageState.circulation?.completed)) {
      packageState.completed = true; packageState.completedAt = s.elapsed;
      journal('northern-food-native-completion', {package: packageState,
        limitation: 'Actual food, arrivals and surviving cohort finished; this is not a nominal brain count, planetary victory or ending claim.'});
    }
  }

  function advanceHybridAnatomy(view) {
    const choice = policy.foodPackage;
    if (!choice?.pairedNeural) return;
    const pair = choice.pairedNeural, id = pair.theaterId, node = s.planetaryMetabolism.nodes[id];
    let job = packageState.pairedNeural;
    if (!job) {
      const h = s.planetaryNeuralSupport.holders[id];
      job = packageState.pairedNeural = {at: s.elapsed, deadlineAt: s.elapsed + pair.maximumSeconds,
        supportBeforeKg: h?.supportKg || 0, grownBeforeKg: h?.grownKg || 0, supportPaid: false, grownPaid: false,
        broodIds: [], lastWorkAt: s.elapsed, observedWorkKg: 0};
    }
    if (!job.supportPaid || !job.grownPaid) {
      const pendingKg = (!job.supportPaid ? pair.supportKg : 0) + (!job.grownPaid ? pair.grownKg : 0);
      assert(node.reserveKg - pendingKg >= planetaryMetabolismReserveFloor(s, id), 'The remaining paired neural receipts exceed actual North Atlantic reserve after its other committed debits.');
      setRoutineWork(id, 'transport', 'Use the explicit transport allocation while the real northern fuel shipment and both neural broods share one paid work pool. Neither brood gets an independent full-rate assumption.');
      for (const [paidKey, kind, action, amountKg] of [['supportPaid', 'support', 'planetary-neural-support-grow', pair.supportKg], ['grownPaid', 'grown', 'planetary-neural-cortex-grow', pair.grownKg]]) {
        if (job[paidKey]) continue;
        const before = new Set(rows(s.planetaryNeuralSupport.holders[id]?.broods).map(b => b.id));
        command(action, {theaterId: id, amountKg}, kind === 'grown' ? 'Pay actual grown cortex from this northern source. It creates no people, identity history or knowledge and needs its separately paid support.' : 'Pay the separate support half of the paired grown-cognition batch; support itself creates no brains.');
        job[paidKey] = true;
        job.broodIds.push(...rows(s.planetaryNeuralSupport.holders[id]?.broods).filter(b => !before.has(b.id)).map(b => b.id));
      }
      journal('paired-neural-paid-receipts', {job, supportInputKg: pair.supportKg, grownInputKg: pair.grownKg, peopleCreated: 0, knowledgeCreated: 0});
    }
    const holder = s.planetaryNeuralSupport.holders[id], broods = rows(holder.broods).filter(b => job.broodIds.includes(b.id));
    const supportKg = Math.max(0, holder.supportKg - job.supportBeforeKg) + sum(broods.filter(b => b.kind === 'support').map(b => b.kg));
    const grownKg = Math.max(0, holder.grownKg - job.grownBeforeKg) + sum(broods.filter(b => b.kind === 'grown').map(b => b.kg));
    const completedWorkKg = sum(broods.map(b => b.workKg)) + (Math.max(0, holder.supportKg - job.supportBeforeKg) + Math.max(0, holder.grownKg - job.grownBeforeKg)) * N.workPerKg;
    if (completedWorkKg > job.observedWorkKg + EPS) job.lastWorkAt = s.elapsed;
    Object.assign(job, {observedWorkKg: completedWorkKg, survivingSupportKg: supportKg, survivingGrownKg: grownKg,
      supportLostKg: Math.max(0, pair.supportKg - supportKg), grownLostKg: Math.max(0, pair.grownKg - grownKg),
      remainingWorkKg: sum(broods.map(b => Math.max(0, b.kg * N.workPerKg - b.workKg))),
      currentSupportedGrownEquivalents: Math.min(holder.supportKg / N.supportKgPerEquivalent, holder.grownKg / N.grownKgPerEquivalent) * holder.operatingFactor * (holder.mode === 'full' ? 1 : .1)});
    assert(job.supportLostKg <= pair.supportKg * pair.maximumLossFraction && job.grownLostKg <= pair.grownKg * pair.maximumLossFraction,
      `Paired neural loss exceeded the declared bound: support ${job.supportLostKg} kg, grown ${job.grownLostKg} kg. No replacement loop is selected.`);
    assert(holder.mode === 'full' && (holder.operatingFactor >= .999 || s.elapsed === job.at && holder.createdAt === s.elapsed && node.operatingFactor >= .999 && node.fuelKg >= (pair.supportKg + pair.grownKg) * N.upkeepPerKgSecond * policy.reviewSeconds), 'The paid paired neural body is not fully supplied and active. A new holder may await only its first actual maintenance tick, never free useful capacity.');
    const biologicalWait = broods.length && broods.every(b => b.workKg >= b.kg * N.workPerKg - Math.max(EPS, b.kg * 1e-10) && s.elapsed < b.readyAt && b.readyAt <= job.deadlineAt);
    if (broods.length) assert(s.elapsed < job.deadlineAt && (biologicalWait || s.elapsed - job.lastWorkAt < policy.ownedWorkStallSeconds),
      `The actual paired neural queue stopped progressing before its fixed deadline ${job.deadlineAt}; ${job.remainingWorkKg} work-kg remain.`);
    else if (!job.completed) {assert(holder.supportKg > job.supportBeforeKg && holder.grownKg > job.grownBeforeKg, 'Paid paired broods disappeared without actual surviving mature support and cortex.'); job.completed = true; job.completedAt = s.elapsed; journal('paired-neural-survivors-mature', {job, peopleCreated: 0, knowledgeCreated: 0});}

    const circulation = choice.circulation;
    if (!circulation) return;
    let organJob = packageState.circulation;
    if (!organJob) {
      const attention = getView(s, {includePlanning: false}).planetaryInvasion.cognition.attention;
      const allocations = [...new Set(circulation.sources.map(source => attention.nodeFactors[source].componentId))].map(componentId => {
        const component = attention.components.find(c => c.id === componentId), count = circulation.sources.filter(source => attention.nodeFactors[source].componentId === componentId).length;
        return {componentId, capacity: component.capacity, demand: component.demand, addedDevelopingDemand: count * 2e12 / 6000 * 2};
      });
      if (allocations.some(a => a.capacity < a.demand + a.addedDevelopingDemand)) {
        assert(!job.completed && s.elapsed < job.deadlineAt && (biologicalWait || s.elapsed - job.lastWorkAt < policy.ownedWorkStallSeconds), 'The selected circulation cannot fit actual component attention, and its paid cognition prerequisite no longer progresses.');
        journal('circulation-waits-for-paid-cognition', {allocations, actualNeuralDeadlineAt: job.deadlineAt}); return;
      }
      const payload = {stageId: 'circulation', sources: circulation.sources, confirm: true}, quote = quotePlanetaryInvasion(s, 'planetary-awakening-commit', payload);
      assert(quote?.ok && quote.structureKg === 6e12 && quote.components.every(c => c.structureKg === 2e12), `The exact first circulation quote changed: ${quote?.reason || 'different physical commitment'}.`);
      journal('circulation-current-allocation-quote', {quote, allocations, sharedWithPairedNeuralAndReclaim: true});
      command('planetary-awakening-commit', payload, 'Commit the first real three-basin circulation: 2 T at each named source, sharing actual work and attention. No later cortex architecture, integration or ending is selected.', quote);
      organJob = packageState.circulation = {at: s.elapsed, deadlineAt: s.elapsed + circulation.maximumSeconds, suppliedPools: {}, components: {}};
      for (const c of s.planetaryAwakening.stages.find(r => r.id === 'circulation').components) organJob.components[c.theaterId] = {targetKg: c.targetKg, startedAt: c.startedAt, lastWorkAt: s.elapsed, observedWorkKg: 0};
    }
    const stage = s.planetaryAwakening.stages.find(r => r.id === 'circulation');
    assert(stage && stage.mode === 'active', 'The paid circulation is absent or not in its explicitly funded active mode.');
    for (const c of stage.components) {
      const record = organJob.components[c.theaterId], pool = s.planetaryAwakening.pools[c.theaterId];
      assert(s.elapsed === organJob.at || s.planetaryMetabolism.nodes[c.theaterId].operatingFactor >= .999 && c.operatingFactor > 0, `Actual circulation source ${c.theaterId} is no longer physically supplied or operating.`);
      assert(record && record.startedAt === c.startedAt, 'The paid circulation source identity or original biological clock changed.');
      if (!organJob.suppliedPools[c.theaterId]) {
        const amountKg = Math.max(0, Math.ceil(c.livingKg * .000008 * circulation.supportSeconds - pool.fuelKg));
        if (amountKg > 0) command('planetary-awakening-resupply', {theaterId: c.theaterId, amountKg}, 'Prepay this exact source-local dedicated organ fuel pool for the bounded interval. It is not field fuel or a global reserve.');
        organJob.suppliedPools[c.theaterId] = {at: s.elapsed, amountKg, protectedSeconds: circulation.supportSeconds};
      }
      if (c.workKg > record.observedWorkKg + EPS) record.lastWorkAt = s.elapsed;
      Object.assign(record, {observedWorkKg: c.workKg, livingKg: c.livingKg, lostKg: Math.max(0, c.targetKg - c.livingKg),
        remainingWorkKg: Math.max(0, c.livingKg * 2 - c.workKg), operatingFactor: c.operatingFactor, actualStatus: c.status, reason: c.lastReason, dedicatedFuelKg: pool.fuelKg});
      assert(record.lostKg <= record.targetKg * circulation.maximumLossFraction && pool.fuelKg >= c.livingKg * .000008 * policy.reviewSeconds,
        `Circulation at ${c.theaterId} exceeded its real-loss/fuel bound. Lost ${record.lostKg} kg; dedicated fuel ${pool.fuelKg} kg.`);
      const worked = c.workKg >= c.livingKg * 2 - Math.max(EPS, c.livingKg * 1e-10), biological = worked && s.elapsed < c.startedAt + 180;
      const reclaim = rows(choice.reclaims).find(r => r.theaterId === c.theaterId), reclaimJob = reclaim && reclaims[reclaim.routeId];
      const paidReclaimQueue = reclaimJob?.status === 'working' && s.elapsed < reclaimJob.deadlineAt && s.elapsed - reclaimJob.lastProgressAt <= policy.ownedWorkStallSeconds;
      const paidNeuralQueue = c.theaterId === id && !job.completed && s.elapsed < job.deadlineAt && s.elapsed - job.lastWorkAt <= policy.ownedWorkStallSeconds;
      record.survivingWorkAndBiologyReady = worked && s.elapsed >= c.startedAt + 180;
      if (!record.survivingWorkAndBiologyReady) assert(s.elapsed < organJob.deadlineAt && (biological || paidReclaimQueue || paidNeuralQueue || s.elapsed - record.lastWorkAt < policy.ownedWorkStallSeconds),
        `Circulation ${c.theaterId} has no progressing paid work or identified funded work queue; deadline ${organJob.deadlineAt}, pending ${record.remainingWorkKg}.`);
    }
    if (values(organJob.components).every(c => c.survivingWorkAndBiologyReady) && !organJob.completed) {
      organJob.completed = true; organJob.completedAt = s.elapsed; organJob.nativeReadiness = getView(s, {includePlanning: false}).planetaryInvasion.awakening.stages.find(r => r.id === 'circulation'); organJob.nativeStructuralCompletion = organJob.nativeReadiness.complete;
      journal('circulation-surviving-anatomy-developed', {organJob, limitation: 'Surviving work and biological development are real. Canonical native component readiness, including its bounded material tolerance, is recorded separately from raw damage status strings. No repair or ending is claimed.'});
    }
  }

  function advanceGeologicalAnchors(view) {
    const lots = rows(policy.foodPackage?.geologyLots);
    if (!lots.length) return;
    assert(!policy.foodPackage.organ && !policy.foodPackage.circulation && !policy.foodPackage.pairedNeural,
      'Mining is a separate paid stage; no new organ or neural construction is selected concurrently.');
    packageState.geology ??= {};
    for (const lot of lots) {
      const phases = geologicalLotActions(lot);
      if (rows(lot.requiresDelivered).some(id => logistics[id]?.status !== 'delivered')
        || rows(lot.requiresReclaims).some(id => reclaims[id]?.status !== 'completed')) continue;
      const body = s.planetaryMetabolism.nodes[lot.theaterId];
      const progress = packageState.geology[lot.id] ??= {theaterId: lot.theaterId, phases: {}, committedAt: s.elapsed};
      if (progress.completed || rows(lot.requiresFood).some(id => !packageState.food[id]?.completed)) continue;
      for (const phase of phases) {
        let job = progress.phases[phase.phase];
        if (!job) {
          const delivered = lot[`${phase.phase}RequiresDelivered`] || [], dispatched = lot[`${phase.phase}RequiresDispatched`] || [];
          if (delivered.some(id => logistics[id]?.status !== 'delivered') || dispatched.some(id => !logistics[id]?.shipmentId)) break;
          setRoutineWork(lot.theaterId, 'growth', 'Allocate existing supplied attention and shared work to this exact source-local geological lot. No organ construction runs concurrently.');
          let quote = quotePlanetaryInvasion(s, phase.action, phase.payload);
          if (phase.phase === 'install' && quote?.ok && lot.matchCurrentCapacity) {
            const units = Math.min(lot.units, Math.max(0, Math.ceil(quote.capacityPlan.recommendedTotalUnits - quote.capacityPlan.existingUnits - quote.capacityPlan.pendingUnits)));
            assert(units > 0, `No additional useful local refinery capacity at ${lot.theaterId}: ${quote.capacityPlan.reason}.`);
            phase.payload.units = units; quote = quotePlanetaryInvasion(s, phase.action, phase.payload);
          }
          assert(quote?.ok, `Geological ${lot.id}/${phase.phase} rejected: ${quote?.reason || 'no native quote'}. No payment or substitute lot is permitted.`);
          if (phase.phase === 'install') assert(phase.payload.units <= quote.capacityPlan.workLimitedUnits,
            `The priced ${lot.units} plants at ${lot.theaterId} exceed its actual growth-work capacity ${quote.capacityPlan.workLimitedUnits}; review the changed allocation rather than silently resize.`);
          assert(body.operatingFactor >= .999 && body.fuelKg >= localUpkeep(s, body, view.proof.body.nodes.find(b => b.theaterId === lot.theaterId)) * (policy.reviewSeconds + 120),
            `Geological source ${lot.theaterId} lacks its real supplied maintenance buffer.`);
          const result = command(phase.action, phase.payload, 'Commit only exact local finite geological material through the public owner. Plants, fixed anchors and cooling water require their own actual work and receipts.', quote);
          const nativeId = result.id || quote.id;
          job = progress.phases[phase.phase] = {phase: phase.phase, nativeId, at: s.elapsed,
            deadlineAt: Math.min(packageState.deadlineAt, s.elapsed + phase.maximumSeconds),
            quotedWorkKg: quote.workKg, quotedOutputKg: quote.outputKg || 0, paidUnits: phase.payload.units || 0, workPerRawKg: G.extractionWorkPerRawKg,
            observedWorkKg: 0, observedProcessedKg: 0, lastProgressAt: s.elapsed, status: 'working'};
          journal('geological-lot-committed', {lotId: lot.id, theaterId: lot.theaterId, job, quote});
        }
        if (job.status === 'completed') continue;
        const receipt = geologicalNativeReceipt(s, lot.theaterId, job);
        assert(!receipt.missing, `Geological ${job.nativeId} disappeared without a persisted native completion receipt; no duplicate purchase.`);
        if (receipt.workKg > job.observedWorkKg || receipt.processedKg > job.observedProcessedKg) job.lastProgressAt = s.elapsed;
        Object.assign(job, {observedWorkKg: receipt.workKg, observedProcessedKg: receipt.processedKg, receipt});
        if (receipt.completed) {
          if (phase.phase === 'anchor') assert(receipt.scaffold?.remainingKg >= job.quotedOutputKg * (1 - 1e-9), 'Completed anchor no longer has the actual unexported local fixed material; no future structure is credited.');
          if (phase.phase === 'water') assert(receipt.localWaterKg >= job.quotedOutputKg * (1 - 1e-9), 'Completed cooling receipt lacks its current local water; do not credit exported or lost material.');
          job.status = 'completed'; job.completedAt = receipt.completedAt;
          journal('geological-native-completion', {lotId: lot.id, theaterId: lot.theaterId, job});
          continue;
        }
        const firstObservation = s.elapsed === job.at;
        assert(receipt.status === 'working' && !receipt.paused && body.operatingFactor >= .999
          && (firstObservation || receipt.operatingFactor >= .999) && s.elapsed < job.deadlineAt
          && (receipt.biologicalWait || s.elapsed - job.lastProgressAt < policy.ownedWorkStallSeconds),
          `Geological ${lot.id}/${phase.phase} is ${receipt.status}, remaining work ${receipt.remainingWorkKg}, biological readyAt ${receipt.readyAt}, supply ${receipt.operatingFactor}, fixed deadline ${job.deadlineAt}. Material/work/biology stopped; no timer-only extension.`);
        break; // One unfinished paid phase per holder, never repeated tiny lots.
      }
      if (phases.every(phase => progress.phases[phase.phase]?.status === 'completed')) {
        progress.completed = true; progress.completedAt = s.elapsed;
        journal('geological-anchor-and-water-ready', {lotId: lot.id, progress, limitation: 'Actual source-local fixed scaffold and cooling water only; no senses, predation, integration or ending commitment.'});
      }
    }
  }

  function advanceContinentalOrgan(view) {
    const choice = policy.foodPackage.organ;
    if (!choice) return;
    let job = packageState.organ;
    if (!job) {
      const payload = {stageId: choice.stageId, architecture: choice.architecture, sources: choice.sources, confirm: true};
      const quote = quotePlanetaryInvasion(s, 'planetary-awakening-commit', payload);
      assert(quote?.ok && quote.structureKg === choice.structureKg, `Selected continental organ changed: ${quote?.reason || 'different paid tissue'}.`);
      for (const id of choice.sources) setRoutineWork(id, 'growth', 'Allocate existing continental work to the selected organ. Actual attention and construction compete with the other paid tasks.');
      journal('continental-organ-current-quote', {quote, attentionComponents: getView(s, {includePlanning: false}).planetaryInvasion.cognition.attention.components});
      command('planetary-awakening-commit', payload, 'Pay only the explicitly selected continental organ from its real local reserves. It is anatomy, not free cognition, knowledge or an ending.', quote);
      job = packageState.organ = {stageId: choice.stageId, at: s.elapsed, deadlineAt: Math.min(packageState.deadlineAt, s.elapsed + choice.maximumSeconds), suppliedPools: {}, components: {}};
      for (const c of s.planetaryAwakening.stages.find(r => r.id === choice.stageId).components) job.components[c.theaterId] = {targetKg: c.targetKg, startedAt: c.startedAt, lastWorkAt: s.elapsed, observedWorkKg: 0};
    }
    const stage = s.planetaryAwakening.stages.find(r => r.id === choice.stageId);
    assert(stage?.mode === 'active', 'The paid continental organ must remain present and in its selected active mode.');
    for (const c of stage.components) {
      const record = job.components[c.theaterId], pool = s.planetaryAwakening.pools[c.theaterId], body = s.planetaryMetabolism.nodes[c.theaterId];
      assert(record?.startedAt === c.startedAt, 'Continental organ identity or biological clock changed.');
      if (!job.suppliedPools[c.theaterId]) {
        const amountKg = choice.additionalDedicatedFuelKg ?? Math.max(0, Math.ceil(c.livingKg * .000008 * choice.supportSeconds - pool.fuelKg));
        if (amountKg) command('planetary-awakening-resupply', {theaterId: c.theaterId, amountKg}, 'Fund this exact continental organ-only maintenance pool. Existing field and neural upkeep are separate paid budgets.');
        job.suppliedPools[c.theaterId] = {at: s.elapsed, amountKg};
      }
      if (c.workKg > record.observedWorkKg + Math.max(EPS, c.targetKg * 1e-12)) record.lastWorkAt = s.elapsed;
      Object.assign(record, {observedWorkKg: c.workKg, remainingWorkKg: Math.max(0, c.livingKg * 2 - c.workKg), lostKg: Math.max(0, c.targetKg - c.livingKg), operatingFactor: c.operatingFactor, reason: c.lastReason});
      assert(record.lostKg <= c.targetKg * choice.maximumLossFraction && body.operatingFactor >= .999 && pool.fuelKg >= c.livingKg * .000008 * policy.reviewSeconds,
        `Actual continental organ ${c.theaterId} exceeded its loss or paid physical-maintenance bound.`);
      const worked = record.remainingWorkKg <= Math.max(EPS, c.livingKg * 1e-10), biology = worked && s.elapsed < c.startedAt + 180;
      record.survivingWorkAndBiologyReady = worked && s.elapsed >= c.startedAt + 180;
      if (!record.survivingWorkAndBiologyReady) assert(s.elapsed < job.deadlineAt && (biology || s.elapsed - record.lastWorkAt < policy.ownedWorkStallSeconds),
        `The continental organ has no paid work or biological progress before fixed deadline ${job.deadlineAt}: ${record.reason}, ${record.remainingWorkKg} work-kg remain.`);
    }
    const readiness = getView(s, {includePlanning: false}).planetaryInvasion.awakening.stages.find(r => r.id === choice.stageId);
    job.nativeReadiness = readiness;
    job.nativeStructuralCompletion = readiness.complete;
    if (values(job.components).every(c => c.survivingWorkAndBiologyReady) && readiness.complete && !job.completed) {
      job.completed = true; job.completedAt = s.elapsed; job.nativeStructuralCompletion = readiness.complete;
      journal('continental-organ-surviving-development-completed', {job, limitation: 'Actual surviving paid development is complete. Canonical structural readiness and current operating factors remain separate; this does not claim world integration or an ending.'});
    }
  }

  function releaseUnallocatedCustody() {
    const choice = policy.lossRecovery || (policy.foodPackage && packageState.cohort ? {theaterId: policy.foodPackage.supportTheaterId, operationId: packageState.captureOperationId} : null);
    const cohortState = policy.lossRecovery ? recoveryState : packageState.cohort;
    if (!choice || !cohortState || cohortState.custodyResolved || cohortState.retainedTargetPeople === undefined
      || s.planetaryNeuralHarvest.nodes[choice.theaterId].sourcePeople < cohortState.retainedTargetPeople) return;
    const operation = s.planetaryWar.assaults.find(o => o.id === choice.operationId);
    assert(operation, 'The recorded supported capture operation is missing; never invent or repeat custody.');
    const pool = operation.strongholdSiteId ? s.planetaryTheaters.namedSites[operation.strongholdSiteId] : s.planetaryTheaters.theaters[choice.theaterId];
    const heldBefore = pool.captured || 0, identitiesBefore = planetaryNeuralHarvestProof(s).historicalIdentityEndedPeople;
    if (active(operation)) command('planetary-withdraw', {id: operation.id}, 'After committing the smaller supported cohort, release only its remaining living captives through native withdrawal and return the actual paid guards. Retained identities are not reversed.');
    assert.equal(planetaryNeuralHarvestProof(s).historicalIdentityEndedPeople, identitiesBefore, 'Custody release must not reverse retained identities.');
    cohortState.releasedLivingPeople = heldBefore - (pool.captured || 0); cohortState.custodyResolved = true; cohortState.custodyReleasedAt = s.elapsed;
    journal('surviving-custody-release', {operationId: operation.id, livingPeopleReleased: cohortState.releasedLivingPeople,
      retainedIdentityCountUnchanged: identitiesBefore, nativeStatus: operation.status, returnSeconds: operation.returnSeconds});
  }

  function setRoutineWork(id, priority, why) {
    if (s.planetaryCognition.focus[id] !== 'routine') command('planetary-cognition-focus', {theaterId: id, mode: 'routine'}, why);
    if (s.planetaryMetabolism.nodes[id].workPriority !== priority) command('planetary-metabolism-priority', {theaterId: id, priority}, why);
  }
  function recoverLogistics(route, job, reasonText, view) {
    job.blocker = reasonText; job.blockedAt = s.elapsed;
    const payload = {shipmentId: job.shipmentId}, quote = quotePlanetaryInvasion(s, 'planetary-metabolism-recall-shipment', payload);
    const source = s.planetaryMetabolism.nodes[route.fromId], body = view.proof.body.nodes.find(r => r.theaterId === route.fromId);
    const fundedReturn = quote?.ok && Number.isFinite(quote.duration) && quote.duration <= policy.maximumLogisticsRecoverySeconds
      && source.fuelKg - (quote.sourceFuelKg || 0) >= localUpkeep(s, source, body) * policy.maintenanceRunwaySeconds;
    journal('logistics-recovery-decision', {routeId: route.id, shipmentId: job.shipmentId, reason: reasonText, quote, fundedReturn});
    if (!fundedReturn) throw Error(`Route ${route.id}, shipment ${job.shipmentId}: ${reasonText}. Paid recall is blocked: ${quote?.reason || 'the bounded return or source maintenance pack is not affordable'}. Preserve cargo and select a genuine rescue allocation.`);
    command('planetary-metabolism-recall-shipment', payload, 'Recover only this actual failed cargo through its paid native return. Spent movement fuel, lost tissue and prior work remain spent.', quote);
    job.status = 'returning'; job.recoveryDeadlineAt = s.elapsed + policy.maximumLogisticsRecoverySeconds; job.lastProgressAt = s.elapsed;
    job.travelRemainingSeconds = rows(s.planetaryMetabolism.shipments).find(sh => sh.id === job.shipmentId)?.travelRemainingSeconds;
  }
  function advanceLogistics(view) {
    if (!policy.logisticsRoutes) return;
    for (const replacement of rows(policy.foodPackage?.shipmentReplacements)) {
      const job=logistics[replacement.routeId];
      if(job?.shipmentId!==replacement.returnedShipmentId)continue;
      const returned=s.planetaryMetabolism.shipments.find(sh=>sh.id===replacement.returnedShipmentId);
      assert(returned?.status==='returned'&&returned.initialKg===replacement.originalKg&&returned.amountKg===replacement.originalKg&&returned.lostKg===0&&returned.paidFuelKg===replacement.spentFeeKg&&job.shipmentDeadlineAt===replacement.deadlineAt, `Explicit replacement ${replacement.routeId} lacks its unchanged native return and spent fee receipt.`);
      const history={...structuredClone(job),status:'returned',nativeReturn:structuredClone(returned)};
      logistics[replacement.routeId]={status:'ready',linkId:job.linkId,createdAt:job.createdAt,maturedAt:job.maturedAt,existingMatureRoute:true,lastProgressAt:s.elapsed,priorAttempts:[...rows(job.priorAttempts),history],replacementDecision:replacement};
      journal('explicit-paid-cargo-replacement',{...replacement,nativeReturn:returned,reason:'Controller queue detour. Original fees remain spent; only this approved smaller or same-sized replacement may be freshly quoted and paid.'});
    }
    // This check happens before the first repair payment. Each future dispatch
    // is quoted again, after real maturation, without relying on these forecasts.
    if (uncommittedLogisticsRoutes(policy, logistics).length) {
      const plan = (policy.foodPackage?.geologyLots || policy.foodPackage?.receiptBudgeted) ? null : planMindLogistics(s, view, policy, logistics, localUpkeep, packageState.setupDone);
      const blocked = (policy.foodPackage?.geologyLots || policy.foodPackage?.receiptBudgeted) ? null : plan.routes.find(route => route.blockers.length);
      if (blocked) throw Error(`Uncommitted route ${blocked.id}: ${blocked.blockers.join(' ')}`);
      for (const route of uncommittedLogisticsRoutes(policy, logistics)) {
        if (rows(route.requiresConstructionDelivered).some(id => logistics[id]?.status !== 'delivered')
          || rows(route.requiresConstructionReclaims).some(id => reclaims[id]?.status !== 'completed')
          || rows(route.requiresConstructionSetup).some(id => !packageState.setupDone?.[id])) continue;
        assert(!(policy.foodPackage?.geologyLots || policy.foodPackage?.receiptBudgeted) || packageState.fundingPreflight, 'The receipt-dependent route has no preserved combined source-local budget.');
        let l = s.planetaryMetabolism.links.find(link => link.id === route.linkId);
        if (route.repairKg === 0) {logistics[route.id] = {status: route.linkFromRoute ? 'awaiting-route' : 'ready', linkId: route.linkFromRoute ? logistics[route.linkFromRoute]?.linkId : route.linkId, createdAt: s.elapsed, maturedAt: route.linkFromRoute ? null : s.elapsed, existingMatureRoute: !route.linkFromRoute, lastProgressAt: s.elapsed}; continue;}
        setRoutineWork(route.payerId, 'growth', 'Explicitly allocate routine attention and existing shared work to this finite paid artery upgrade, preserving quiet sources and guards.');
        const payload = logisticsConstructionPayload(route), constructionAction = route.newLink ? 'planetary-metabolism-link' : 'planetary-metabolism-repair';
        const quote = quotePlanetaryInvasion(s, constructionAction, payload);
        assert(quote?.ok && quote.minimumConstructionSeconds <= policy.maximumLogisticsConstructionSeconds, `Actual repair allocation failed at ${route.id}: ${quote?.reason || 'bounded construction capacity unavailable'}`);
        const previousIds = new Set(rows(l?.constructionBroods).map(b => b.id));
        const job = {status: 'constructing', linkId: route.linkId, createdAt: s.elapsed,
          constructionDeadlineAt: s.elapsed + policy.maximumLogisticsConstructionSeconds,
          repairKg: route.repairKg, capitalBeforeKg: l?.capitalKg || 0, maturedBeforeKg: l?.construction.maturedKg || 0,
          workBeforeKg: l?.construction.workKg || 0, constructionLossBeforeKg: l?.construction.lostKg || 0,
          lastProgressAt: s.elapsed, observedWorkKg: 0};
        const result = command(constructionAction, payload, 'Pay this exact artery tissue from its named endpoint. Native identity, work and biological development precede loading; no mature route is credited in advance.', quote);
        if (route.newLink) {job.linkId = result.linkId; l = s.planetaryMetabolism.links.find(link => link.id === result.linkId); assert(l, 'Paid new artery returned no native identity.');}
        job.broodIds = rows(l.constructionBroods).filter(b => !previousIds.has(b.id)).map(b => b.id);
        assert(job.broodIds.length, `Paid route ${route.id} returned no new construction identity.`);
        logistics[route.id] = job;
        journal('logistics-repair-committed', {routeId: route.id, ...job});
      }
    }
    for (const route of policy.logisticsRoutes) {
      const job = logistics[route.id];
      if (!job) continue; // Its named construction-funding receipt is still pending.
      if (job.status === 'awaiting-route' && !job.linkId) {
        job.linkId = logistics[route.linkFromRoute]?.linkId;
        if (!job.linkId) continue;
      }
      const l = s.planetaryMetabolism.links.find(link => link.id === job.linkId);
      assert(l, `Paid route ${route.id} disappeared.`);
      if (job.status === 'returned') throw Error(`Route ${route.id} already returned its surviving cargo after a blocked journey. Select a new explicit allocation; no paid command is repeated.`);
      job.biologicalWait = false;
      if (job.status === 'awaiting-route' && ['ready', 'travelling', 'delivered'].includes(logistics[route.linkFromRoute]?.status)) {job.status = 'ready'; job.maturedAt = logistics[route.linkFromRoute].maturedAt;}
      if (job.status === 'constructing') {
        const broods = rows(l.constructionBroods).filter(b => job.broodIds.includes(b.id));
        const payer = s.planetaryMetabolism.nodes[route.payerId], body = view.proof.body.nodes.find(r => r.theaterId === route.payerId);
        const workKg = l.construction.workKg - job.workBeforeKg, maturedKg = l.construction.maturedKg - job.maturedBeforeKg;
        const lostKg = l.construction.lostKg - job.constructionLossBeforeKg;
        const remainingWorkKg = sum(broods.map(b => Math.max(0, b.capitalKg * M.maturationWorkPerKg - b.workKg)));
        if (workKg > job.observedWorkKg + EPS || maturedKg > (job.maturedKg || 0) + EPS) job.lastProgressAt = s.elapsed;
        Object.assign(job, {observedWorkKg: workKg, maturedKg, lostKg, remainingWorkKg});
        job.biologicalWait = broods.length > 0 && broods.every(b => b.workKg >= b.capitalKg * M.maturationWorkPerKg - Math.max(EPS, b.capitalKg * 1e-10)
          && b.readyAt > s.elapsed && b.readyAt <= job.constructionDeadlineAt) && payer.operatingFactor >= .999
          && payer.fuelKg >= localUpkeep(s, payer, body) * Math.max(policy.reviewSeconds, Math.max(...broods.map(b => b.readyAt)) - s.elapsed);
        const earlierPaidRoutes = policy.logisticsRoutes.filter(other => other.id !== route.id && other.payerId === route.payerId && logistics[other.id]?.broodIds?.length
          && s.planetaryMetabolism.links.findIndex(link => link.id === logistics[other.id].linkId) < s.planetaryMetabolism.links.indexOf(l));
        const earlierPaidWorkKg = sum(earlierPaidRoutes.map(other => {const priorJob = logistics[other.id], priorLink = s.planetaryMetabolism.links.find(link => link.id === priorJob.linkId); return Math.max(0, priorLink.construction.workKg - priorJob.workBeforeKg);}));
        const queueProgress = earlierPaidWorkKg > (job.earlierPaidWorkKg || 0) + EPS;
        job.earlierPaidWorkKg = earlierPaidWorkKg;
        job.waitingForPaidConstruction = queueProgress ? earlierPaidRoutes.map(other => ({routeId: other.id, linkId: logistics[other.id].linkId})) : [];
        if (lostKg > route.repairKg * policy.maximumLogisticsLossFraction || !l.enabled || payer.operatingFactor < .999
          || payer.fuelKg < remainingWorkKg * M.processingFuelKgPerRawKg + localUpkeep(s, payer, body) * policy.reviewSeconds
          || s.elapsed >= job.constructionDeadlineAt || (!job.biologicalWait && !queueProgress && s.elapsed - job.lastProgressAt >= policy.ownedWorkStallSeconds)) {
          const pendingKg = sum(broods.map(b => b.capitalKg));
          const recycleQuote = pendingKg > 0 ? quotePlanetaryInvasion(s, 'planetary-metabolism-recycle-artery-construction', {linkId: l.id, theaterId: route.payerId, amountKg: pendingKg}) : null;
          journal('logistics-construction-blocked', {routeId: route.id, job, reason: l.constructionReason, recycleQuote});
          throw Error(`Paid route ${route.id} construction is blocked: ${l.constructionReason}. Completed ${workKg} work-kg, pending ${remainingWorkKg}, lost ${lostKg}; fixed deadline ${job.constructionDeadlineAt}. Paid recycle quote recorded, not automatically selected.`);
        }
        if (broods.length) continue;
        assert(maturedKg >= route.repairKg * (1 - policy.maximumLogisticsLossFraction)
          && l.capitalKg >= (job.capitalBeforeKg + route.repairKg) * (1 - policy.maximumLogisticsLossFraction), `Route ${route.id} lost its paid capacity instead of delivering a mature upgrade.`);
        job.status = 'ready'; job.maturedAt = s.elapsed;
        journal('logistics-route-matured', {routeId: route.id, actualCapitalKg: l.capitalKg, maturedKg, lostKg});
      }
      if (job.status === 'ready') {
        if (route.arrivalByPackageSecond) assert(s.elapsed < packageState.startedAt + route.arrivalByPackageSecond, `Unsent fuel commitment ${route.id} missed its original prefix deadline; no future receipt is credited.`);
        if (route.repairOnly) {assert(planetaryMetabolismOperationalArteries(s).some(l => l.id === route.linkId && l.operational), `Paid repaired connection ${route.id} is not actually operational.`); continue;}
        if (rows(route.requiresDelivered).some(id => logistics[id]?.status !== 'delivered') || rows(route.requiresDeparture).some(id => !logistics[id]?.departureObservedAt && logistics[id]?.status !== 'delivered') || rows(route.requiresReclaims).some(id => reclaims[id]?.status !== 'completed') || rows(route.requiresSetup).some(id => !packageState.setupDone?.[id])) continue;
        if (rows(route.requiresPaidRoutes).some(id=>!logistics[id]?.shipmentId||!['travelling','delivered'].includes(logistics[id]?.status)) || rows(route.requiresAcceptedReclaims).some(id=>!reclaims[id]?.orderId||!['working','completed'].includes(reclaims[id]?.status))) continue;
        if(route.dispatchWithinReceiptSeconds) for(const id of rows(route.requiresDelivered)) assert(s.elapsed<=logistics[id].deliveredAt+route.dispatchWithinReceiptSeconds, `Relay ${route.id} missed its original ${route.dispatchWithinReceiptSeconds}-second receipt-release window; no reset is allowed.`);
        const paidSourceConstruction = s.planetaryMetabolism.links.some(link => rows(link.constructionBroods).some(b => b.payerTheaterId === route.fromId))
          || rows(policy.foodPackage?.geologyLots).some(lot => lot.theaterId === route.fromId && !packageState.geology?.[lot.id]?.completed)
          || policy.foodPackage?.organ?.sources.includes(route.fromId) && !packageState.organ?.completed;
        setRoutineWork(route.fromId, paidSourceConstruction ? 'growth' : 'transport', paidSourceConstruction
          ? 'Preserve growth priority for this source’s actual artery, geological or organ work. Essential cargo uses only the real shared work left over.'
          : 'After all actual source artery construction matures, allocate transport priority to this one paid shipment.');
        const payload = logisticsPayload(route, job.linkId), quote = quotePlanetaryInvasion(s, route.action, payload);
        const source = s.planetaryMetabolism.nodes[route.fromId], body = view.proof.body.nodes.find(r => r.theaterId === route.fromId);
        assert(quote?.ok && Number.isFinite(quote.duration) && quote.duration <= policy.maximumLogisticsTravelSeconds,
          `Mature route ${route.id} cannot dispatch inside its paid bounded journey: ${quote?.reason || `quoted ${quote?.duration} seconds`}. No duplicate or thin-route cargo was sent.`);
        if (route.dispatchByPackageSecond) assert(s.elapsed <= packageState.startedAt + route.dispatchByPackageSecond, `Fuel relay ${route.id} missed its original dispatch cap; no late substitute is authorized.`);
        if (route.arrivalByPackageSecond) assert(s.elapsed + quote.duration + (route.strictNativeReceiptCap ? 0 : policy.reviewSeconds) <= packageState.startedAt + route.arrivalByPackageSecond,
          `Fuel route ${route.id} no longer fits its original prefix deadline ${packageState.startedAt + route.arrivalByPackageSecond}. Preserve actual fuel and choose a new funded decision; do not reset a per-hop clock.`);
        const reservedSiblingFuelKg=rows(route.reservedRouteIds||route.donorPrefix?.reservedRouteIds).filter(id=>id!==route.id&&!logistics[id]?.shipmentId).reduce((total,id)=>{const sibling=policy.logisticsRoutes.find(r=>r.id===id),q=quotePlanetaryInvasion(s,sibling.action,logisticsPayload(sibling));assert(q.ok,`Joint reserved packet ${id} is no longer affordable: ${q.reason}`);return total+sibling.cargo.amountKg+q.fuelKg;},0);
        const actualPostDebitFuelKg=source.fuelKg-quote.fuelKg-(quote.carriedFuelKg||0)-(quote.kind==='fuel'?quote.amountKg:0)-reservedSiblingFuelKg;
        const renewalPrefix=route.donorPrefix?namedRenewalPrefixProof(s,policy,route,logistics,reclaims,localUpkeep(s,source,body),actualPostDebitFuelKg):null;
        if(renewalPrefix)assert(renewalPrefix.ok,`Named renewal prefix ${route.id}: ${renewalPrefix.blocked.join(' ')} No cargo is credited before receipt.`);
        // Exact approved Indian relay prefix. The incoming cargo remains unpaid-to-receiver
        // until native arrival; only current fuel protects the fixed pre-receipt interval.
        let namedPaidReceiptPrefix = null;
        if (route.id === 'senses-south-asian-leading' && logistics['senses-indian-trailing']?.shipmentId === 'planetary-freight-2430') {
          const inboundJob = logistics['senses-indian-trailing'], inbound = s.planetaryMetabolism.shipments.find(sh => sh.id === inboundJob.shipmentId);
          const capacity = quotePlanetaryInvasion(s, 'planetary-metabolism-ship', {linkId:'planetary-artery-341',fromId:'as_southeast',kind:'fuel',amountKg:1});
          const sourceWorkPending = rows(source.broods).length || s.planetaryMetabolism.links.some(link => rows(link.constructionBroods).some(b => b.payerTheaterId === route.fromId)) || rows(s.planetarySubstrate?.nodes?.[route.fromId]?.projects).some(p => p.status === 'working');
          const tacticalAllowanceKg = policy.foodPackage?.tacticalFuelAllowanceKg?.[route.fromId] || 0;
          const protectedWorkFuelKg = policy.foodPackage?.futureWorkFuelRingFenceKgByTheater?.[route.fromId] || 0;
          const postDebitFuelKg = source.fuelKg - quote.fuelKg - quote.amountKg;
          const arrivalEstimateAt = s.elapsed + (capacity.queueSeconds || 0) + (inbound?.travelRemainingSeconds || 0);
          const requiredPrefixFuelKg = localUpkeep(s, source, body) * (41682.5 - s.elapsed + 120) + tacticalAllowanceKg + protectedWorkFuelKg;
          assert(policy.foodPackage?.receiptBudgeted && route.fromId === 'ocn_indian' && route.toId === 'as_south' && quote.kind === 'fuel' && quote.amountKg === 2e11
            && inbound?.status === 'travelling' && !inbound.returning && inbound.linkId === 'planetary-artery-341' && inbound.fromId === 'as_southeast' && inbound.toId === route.fromId
            && inbound.kind === 'fuel' && inbound.initialKg === 1.6e12 && inbound.amountKg >= 1.6e12 * (1 - policy.maximumLogisticsLossFraction) && inbound.paidFuelKg > 0
            && inboundJob.shipmentDeadlineAt === 41682.5 && s.elapsed < 41682.5 && s.elapsed - inboundJob.lastProgressAt < policy.ownedWorkStallSeconds
            && capacity.ok && !capacity.arteryAccess?.blocked && Number.isFinite(capacity.queueSeconds) && arrivalEstimateAt + policy.reviewSeconds <= 41682.5
            && !sourceWorkPending && postDebitFuelKg >= requiredPrefixFuelKg,
            'Named Indian relay lacks its actual paid inbound identity, progressing route, original arrival cap or current pre-receipt fuel floor. No future fuel is credited.');
          namedPaidReceiptPrefix = {shipmentId:inbound.id,deadlineAt:41682.5,arrivalEstimateAt,postDebitFuelKg,requiredPrefixFuelKg,tacticalAllowanceKg,protectedWorkFuelKg,futureFuelCreditedKg:0};
        }
        assert(renewalPrefix?.ok || namedPaidReceiptPrefix || actualPostDebitFuelKg >= localUpkeep(s, source, body) * (quote.duration + policy.maintenanceRunwaySeconds), `Route ${route.id} dispatch would consume the source's actual journey and maintenance fuel.`);
        if (policy.foodPackage?.disposition === 'food' && quote.kind === 'fuel') {
          const receiver = s.planetaryMetabolism.nodes[route.toId], receiverBody = view.proof.body.nodes.find(r => r.theaterId === route.toId);
          const earlierArrivingFuel = policy.logisticsRoutes.filter(r => r.toId === route.toId && r.id !== route.id && r.cargo.kind === 'fuel').map(r => ({route: r, job: logistics[r.id]}))
            .filter(r => r.job?.status === 'travelling' && r.job.departureObservedAt && r.job.shipmentDeadlineAt < s.elapsed + quote.duration)
            .reduce((n, r) => n + Math.max(0, r.route.cargo.amountKg - (r.job.lostKg || 0)), 0);
          assert(receiver.fuelKg + earlierArrivingFuel >= localUpkeep(s, receiver, receiverBody) * (quote.duration + 120),
            `Fuel route ${route.id} cannot reach its actual receiver with a 120-second maintenance buffer. No hopeful arrival is credited.`);
          if (route.protectDonorHorizon) assert(renewalPrefix?.ok || namedPaidReceiptPrefix || actualPostDebitFuelKg >= localUpkeep(s, source, body) * (Math.max(0, packageState.deadlineAt - s.elapsed) + 120),
            `Relay ${route.id} would consume its actual donor's remaining whole-package maintenance horizon.`);
        }
        if(renewalPrefix)journal('named-renewal-prefix-proof',{routeId:route.id,reservedSiblingFuelKg,...renewalPrefix});
        if (namedPaidReceiptPrefix) journal('named-paid-inbound-prefix-proof', {routeId:route.id,...namedPaidReceiptPrefix});
        if (quote.kind === 'tissue') assert(quote.carriedFuelKg >= quote.capitalKg * M.upkeepFuelKgPerTissueKgSecond * quote.duration, `Route ${route.id} founder cannot remain alive for its quoted loading plus travel.`);
        const result = command(route.action, payload, 'Commit only the quoted existing cargo and mature roles. Loading, travel, losses and arrival remain entirely native.', quote);
        Object.assign(job, {status: 'travelling', shipmentId: result.shipmentId, dispatchedAt: s.elapsed,
          shipmentDeadlineAt: Math.min(route.arrivalByPackageSecond ? packageState.startedAt + route.arrivalByPackageSecond : Infinity, s.elapsed + Math.min(policy.maximumLogisticsTravelSeconds, Math.max(quote.duration * 1.25, quote.duration + policy.ownedWorkStallSeconds))),
          quotedJourneySeconds: quote.duration, wholeInitialCargoKg: quote.amountKg, paidMovementFuelKg: quote.fuelKg,
          lastProgressAt: s.elapsed, loadedKg: 0, travelRemainingSeconds: l.distanceKm / M.linkTravelKmPerSecond});
        journal('logistics-cargo-committed', {routeId: route.id, ...job});
      }
      if (!['travelling', 'returning'].includes(job.status)) continue;
      const sh = rows(s.planetaryMetabolism.shipments).find(sh => sh.id === job.shipmentId);
      assert(sh, `Shipment ${job.shipmentId} for ${route.id} disappeared without a persisted native arrival or return receipt.`);
      assert(sh.linkId === job.linkId && sh.fromId === route.fromId && sh.toId === route.toId, `Shipment identity changed for ${route.id}.`);
      if (sh.status === 'delivered') {
        if(route.strictNativeReceiptCap)assert(sh.endedAt<=job.shipmentDeadlineAt,`Native receipt ${sh.id} arrived after its original fixed cap ${job.shipmentDeadlineAt}; no deadline reset.`);
        if (sh.lostKg > sh.initialKg * policy.maximumLogisticsLossFraction) throw Error(`Native delivery ${sh.id} arrived with ${sh.lostKg} kg loss beyond the committed tolerance; review actual receiver affordability before investing support.`);
        assert(job.status !== 'returning', `Returning shipment ${sh.id} unexpectedly delivered elsewhere.`);
        Object.assign(job, {status: 'delivered', deliveredAt: sh.endedAt, deliveredKg: sh.amountKg,
          deliveredRoles: sh.roles, deliveredReserveKg: sh.carriedReserveKg, deliveredFuelKg: sh.carriedFuelKg, lostKg: sh.lostKg, fuelConsumedKg: sh.fuelConsumedKg});
        journal('logistics-native-arrival', {routeId: route.id, shipment: sh, limitation: 'Only the native owner credited surviving cargo; regional support still needs its own fresh actual quote.'});
        continue;
      }
      if (sh.status === 'returned') {
        job.status = 'returned'; job.returnedAt = sh.endedAt; job.returnedKg = sh.amountKg;
        journal('logistics-native-return', {routeId: route.id, shipment: sh});
        throw Error(`Route ${route.id} recovered its actual surviving cargo to ${route.fromId}; ${sh.lostKg} kg lost and ${sh.paidFuelKg + sh.fuelConsumedKg} kg original fuel remain spent. Review a new route allocation; do not dispatch again automatically.`);
      }
      assert(sh.status === 'travelling', `Shipment ${sh.id} ended as ${sh.status}; no arrival is credited.`);
      const progressing = sh.loadedKg > job.loadedKg + EPS || sh.travelRemainingSeconds < job.travelRemainingSeconds - EPS;
      if (progressing) job.lastProgressAt = s.elapsed;
      const queueProof=paidShipmentQueueProgress(s,view,policy,job,logistics);
      if(queueProof.waiting)job.lastProgressAt=s.elapsed;
      job.queuePredecessors=queueProof.predecessors;
      job.paidQueueWait=queueProof.waiting?queueProof:null;
      Object.assign(job, {loadedKg: sh.loadedKg, travelRemainingSeconds: sh.travelRemainingSeconds,
        lostKg: sh.lostKg, fuelConsumedKg: sh.fuelConsumedKg, remainingCarriedFuelKg: sh.carriedFuelKg, reason: sh.reason || null});
      if (!sh.returning && sh.loadedKg >= sh.amountKg - Math.max(EPS, sh.amountKg * 1e-10)
        && sh.travelRemainingSeconds < l.distanceKm / M.linkTravelKmPerSecond - EPS) job.departureObservedAt ??= s.elapsed;
      const deadlineAt = job.status === 'returning' ? job.recoveryDeadlineAt : job.shipmentDeadlineAt;
      const bad = sh.lostKg > sh.initialKg * policy.maximumLogisticsLossFraction ? 'Actual cargo loss exceeded the committed tolerance'
        : s.elapsed >= deadlineAt ? `Fixed native arrival deadline ${deadlineAt} expired`
        : s.elapsed - job.lastProgressAt >= policy.ownedWorkStallSeconds ? `No loading or travel progress for ${s.elapsed - job.lastProgressAt} seconds: ${sh.reason || 'route supply or capacity failed'}` : null;
      if (bad) {
        if(bad.startsWith('No loading or travel progress'))throw Error(`Shipment ${sh.id} on ${route.id} lacks actual loading, travel or paid predecessor progress: ${bad}. Preserve its paid cargo for a decision; unchanged delta alone never authorizes recall.`);
        if (job.status === 'returning') throw Error(`Paid return ${sh.id} on ${route.id} is blocked: ${bad}. No further return attempt or refund is invented.`);
        recoverLogistics(route, job, bad, view);
      }
    }
    for (const choice of policy.logisticsReclaims) {
      const route = policy.logisticsRoutes.find(r => r.id === choice.routeId), shipment = logistics[choice.routeId];
      let job = reclaims[choice.routeId];
      const node = s.planetaryMetabolism.nodes[choice.theaterId];
      if (!job && rows(choice.requiresReclaims).every(id => reclaims[id]?.status === 'completed')
        && rows(choice.requiresDelivered).every(id => logistics[id]?.status === 'delivered')
        && (choice.trigger === 'initial' || shipment?.departureObservedAt && !['returning', 'returned'].includes(shipment.status))) {
        if (choice.trigger === 'initial') setRoutineWork(choice.theaterId, 'transport', 'Use actual routine work for the explicit finite exhausted-feeding recovery; other paid construction and cargo share what remains.');
        const payload = {theaterId: choice.theaterId, role: choice.role, amountKg: choice.amountKg, confirm: true};
        const quote = quotePlanetaryInvasion(s, 'planetary-metabolism-reclaim', payload);
        assert(quote?.ok && quote.coverageLostKm2 <= (choice.maximumCoverageLossKm2 || 0) + EPS && Number.isFinite(quote.duration) && quote.duration <= Math.min(choice.maximumSeconds, (choice.deadlineAt || Infinity) - s.elapsed)
          && ['freight', 'synapse', 'defense', 'assault', 'feeding'].filter(role => role !== choice.role).every(role => quote.remainingRoles[role] === node.roles[role])
          && Object.entries(choice.minimumRemainingRoles || {}).every(([role, kg]) => quote.remainingRoles[role] >= kg)
          && node.reserveKg >= planetaryMetabolismReserveFloor(s, choice.theaterId), `Approved feeding reclamation at ${choice.theaterId} no longer preserves its exact amount, paid work window, coverage, source reserve or working/guard roles: ${quote?.reason || 'fresh quote changed'}. No resized substitute is selected.`);
        const result = command('planetary-metabolism-reclaim', payload, 'Reclaim only this explicit mature role through native shared work after its named dependencies. Preserve freight, synapses and defense; any specifically authorized thin-footprint loss is recorded, not counted as free surplus. Yields exist only as actual processing occurs.', quote);
        job = reclaims[choice.routeId] = {orderId: result.orderId, status: 'working', at: s.elapsed,
          deadlineAt: choice.deadlineAt || s.elapsed + choice.maximumSeconds, lastProgressAt: s.elapsed, processedKg: 0, quotedSelfSustaining: quote.selfSustaining,
          initialKg: choice.amountKg, quotedWorkKg: quote.workKg, quotedDuration: quote.duration,
          actualThinCoverageLostKm2: quote.coverageLostKm2, retainedThinCoverageKm2: quote.thinCoverageKm2After, retainedRoles: {...quote.remainingRoles},
          reserveYieldBeforeKg: node.reclamation.reserveYieldKg, fuelYieldBeforeKg: node.reclamation.fuelYieldKg};
        journal('post-departure-reclaim-committed', {routeId: choice.routeId, choice, job, quote});
      }
      if (!job || job.status === 'completed') continue;
      const order = node.reclaimOrder;
      assert(order?.id === job.orderId, `Reclaim ${job.orderId} no longer owns its native order; do not duplicate the commitment.`);
      if (order.processedKg > job.processedKg + EPS) job.lastProgressAt = s.elapsed;
      Object.assign(job, {processedKg: order.processedKg, remainingKg: order.remainingKg, lostKg: order.lostKg,
        workKg: order.workKg, actualReserveYieldKg: node.reclamation.reserveYieldKg - job.reserveYieldBeforeKg,
        actualFuelYieldKg: node.reclamation.fuelYieldKg - job.fuelYieldBeforeKg, reason: order.reason});
      if (order.status === 'completed') {job.status = 'completed'; job.completedAt = order.endedAt; journal('native-reclaim-completed', {routeId: choice.routeId, job}); continue;}
      if (order.status !== 'working' || s.elapsed >= job.deadlineAt || s.elapsed - job.lastProgressAt >= policy.ownedWorkStallSeconds
        || order.lostKg > job.initialKg * policy.maximumLogisticsLossFraction) {
        const cancelQuote = quotePlanetaryInvasion(s, 'planetary-metabolism-cancel-reclaim', {theaterId: choice.theaterId});
        journal('native-reclaim-blocked', {routeId: choice.routeId, job, cancelQuote});
        throw Error(`Exact feeding reclamation ${job.orderId} at ${choice.theaterId} is ${order.status}: ${order.reason}. Processed ${order.processedKg}, lost ${order.lostKg}, pending ${order.remainingKg}; cancellation quote recorded without undoing completed outcomes.`);
      }
    }
  }

  function scaleSupportAndRecon(view) {
    if (policy.foodPackage?.disposition === 'food') return;
    if (policy.lossRecovery) return; // No automatic replacement anatomy or further captures.
    if (policy.stage === 'initial-support') return;
    const inputThisSegment = planetaryNeuralSupportProof(s).inputKg - stageOrigin.supportInputKg;
    const budget = Math.max(0, policy.maximumSegmentSupportKg - inputThisSegment);
    if (policy.retainedTargetsByTheater) {
      const proposal = planInitialMindSupport(s, view, {...policy, maximumInitialSupportKg: budget}, captureCommitted, logistics, recoveryState, packageState);
      for (const pending of proposal.pendingAllocations) {
        if (pending.kind === 'logistics-wait') continue; // Tracked by its real paid route, not a resupply timer.
        if (pending.kind !== 'resupply-wait') throw Error(`Support allocation at ${pending.theaterId}: ${pending.reason}`);
        const key = `resupply:${pending.theaterId}`, prior = watchers.get(key);
        const deadlineAt = prior?.deadlineAt ?? s.elapsed + policy.maximumResupplyWaitSeconds;
        const lastProgressAt = !prior || pending.shortfallKg < prior.shortfallKg - EPS ? s.elapsed : prior.lastProgressAt;
        if (s.elapsed >= deadlineAt || s.elapsed - lastProgressAt >= policy.ownedWorkStallSeconds
          || pending.estimatedResupplySeconds > deadlineAt - s.elapsed + policy.reviewSeconds) {
          throw Error(`Whole support allocation at ${pending.theaterId} has not been funded by the progressing local resupply inside its fixed deadline ${deadlineAt}. Remaining shortfall: ${pending.shortfallKg} kg.`);
        }
        watchers.set(key, {...pending, deadlineAt, lastProgressAt, observedAt: s.elapsed});
        journal('bounded-whole-allocation-resupply', {...pending, deadlineAt, lastProgressAt});
      }
      for (const allocation of proposal.allocations) {
        journal('authored-next-support-allocation', {allocation, remainingSegmentSupportBudgetKg: budget,
          reason: 'Fund the whole remaining regional target once real local reserve and maintenance fuel can pay it. No small-batch click sequence or future source credit.'});
        if (allocation.refuelKg > EPS) command('planetary-metabolism-refuel', {theaterId: allocation.theaterId, amountKg: allocation.refuelKg}, 'Pay this exact support-development and maintenance pack from the same local reserve.');
        command('planetary-metabolism-priority', {theaterId: allocation.theaterId, priority: 'growth'}, 'Allocate existing shared work to this one paid regional support batch.');
        command('planetary-cognition-focus', {theaterId: allocation.theaterId, mode: 'routine'}, 'Use routine attention at this developing source; do not globally focus unrelated work.');
        command('planetary-neural-support-grow', {theaterId: allocation.theaterId, amountKg: allocation.amountKg}, 'Pay the actual whole regional support lot; native work and biology still govern completion.');
        watchers.delete(`resupply:${allocation.theaterId}`);
      }
      return; // Targeted stages do not silently discover or authorize additional sources.
    }
    if (budget >= N.supportKgPerEquivalent && !values(s.planetaryNeuralSupport?.holders).some(h => rows(h.broods).length)) {
      const candidates = view.theaters.filter(t => {
        if (policy.supportTheaterIds.length && !policy.supportTheaterIds.includes(t.id)) return false;
        const held = holderTotals(s, t.id), free = held.supportKg / N.supportKgPerEquivalent - held.retainedKg / M.personRawKg - held.grownKg / N.grownKgPerEquivalent;
        const available = sum(knownCustodySources(s, t).filter(source => source.retentionAvailable).map(source => source.people));
        return available > 0 && free < Math.min(policy.retentionBatchPeople * .2, available * .5);
      }).map(t => t.id);
      if (candidates.length) {
        const proposal = planInitialMindSupport(s, view, {...policy, supportTheaterIds: candidates,
          initialSupportEquivalentsPerHolder: policy.retentionBatchPeople, maximumInitialSupportKg: budget});
        for (const allocation of proposal.allocations) {
          journal('authored-next-support-allocation', {allocation, remainingSegmentSupportBudgetKg: budget,
            reason: 'The next batch follows an actual local captured/secured source and its paid reserve/fuel/work envelope, not an unbounded fixed one-million plateau.'});
          if (allocation.refuelKg > EPS) command('planetary-metabolism-refuel', {theaterId: allocation.theaterId, amountKg: allocation.refuelKg}, 'Fund this exact next development and maintenance pack from local reserve.');
          command('planetary-metabolism-priority', {theaterId: allocation.theaterId, priority: 'growth'}, 'Share real freight and synaptic work with the next paid support batch.');
          command('planetary-cognition-focus', {theaterId: allocation.theaterId, mode: 'routine'}, 'Use routine shared attention at this working support source, not a global focused-mode switch.');
          command('planetary-neural-support-grow', {theaterId: allocation.theaterId, amountKg: allocation.amountKg}, 'Fund the quoted bounded next support lot. Its actual biological and work completion still precede useful capacity.');
        }
      }
    }
    for (const theater of view.theaters.filter(t => rows(t.namedSites).some(site => !site.discovered))) {
      const r = s.planetaryMetabolism.nodes[theater.id];
      if (!r || mass(r) < 1000 || rows(s.planetaryWar.assaults).some(o => o.targetTheaterId === theater.id && o.kind === 'recon' && active(o))) continue;
      if (r.roles.infiltration < 1000) {
        if (!rows(r.broods).some(b => b.roles.infiltration > 0)) attempt('planetary-metabolism-grow', {theaterId: theater.id, role: 'infiltration', amountKg: 1000}, 'Develop actual paid scouting anatomy before surveying an unknown contact.');
      } else {
        const payload = {theaterId: theater.id, infiltrationKg: 1000, fuelKg: r.fuelKg * .01};
        const quote = quotePlanetaryInvasion(s, 'planetary-recon', payload);
        if (quote?.ok || quote?.minimumFuel) attempt('planetary-recon', {...payload, fuelKg: (quote.minimumFuel || 0) * 1.25}, 'Survey only currently unknown local contact grounds using paid outward/return travel and actual infiltration tissue.');
      }
    }
  }
  const signal = name => { interrupted = name; };
  process.on('SIGTERM', signal); process.on('SIGINT', signal);
  try {
    checkpoint('start');
    if (failures.length) throw Error('The starting current-save exact roundtrip failed.');
    if (s.event) throw Error(`Native decision ${s.event.id} requires an explicit policy; no event choice selected.`);
    if (s.lifeStory?.pending) command('life-story-defer', {}, 'Defer the optional memory, without selecting an identity or life outcome.');
    // On continuation, finish existing paid support before proposing another
    // cohort. The initial plan remains a visible proposal, never a grant.
    const inheritedBroods = values(s.planetaryNeuralSupport?.holders).flatMap(h => rows(h.broods).filter(b => b.kind === 'support').map(b => ({holder: h.id, brood: b})));
    const paidBefore = initialSupport.inputKg;
    for (const {holder, brood} of inheritedBroods) if (!owned.has(brood.id)) owned.set(brood.id, {action: 'planetary-neural-support-grow', payload: {theaterId: holder, amountKg: brood.kg}, at: brood.createdAt,
      matureSupportBeforeKg: s.planetaryNeuralSupport.holders[holder].supportKg, inherited: true});
    const setupCommands = inheritedBroods.length ? initialPlan.commands.filter(c => !['planetary-neural-support-grow', 'planetary-metabolism-refuel', 'planetary-metabolism-priority', 'planetary-cognition-focus'].includes(c.action)) : initialPlan.commands;
    if (!inheritedBroods.length && !initialPlan.allocations.length && stop === 'initial-support') throw Error('No locally affordable supplied initial support allocation is available; inspect initial-plan.json before investing elsewhere.');
    for (const proposal of setupCommands) command(proposal.action, proposal.payload, proposal.why);
    for (const proposal of initialPlan.focusCommands || []) {
      assert(proposal.affordable && proposal.quote?.ok, `Prospective routine attention at ${proposal.payload.theaterId} does not fit the currently supplied component budget.`);
      command(proposal.action, proposal.payload, proposal.why);
    }
    for (const proposal of initialPlan.fieldCommands) attempt(proposal.action, proposal.payload, proposal.why);
    maintainDedicatedOrgans();
    advanceFoodPackage(firstView);
    advancePaidSurvivors(firstView);
    advanceLogistics(policy.foodPackage ? getView(s, {includePlanning: false}).planetaryInvasion : firstView);
    advanceFinalResistance(getView(s, {includePlanning: false}).planetaryInvasion);
    advancePredatoryAnatomy(getView(s, {includePlanning: false}).planetaryInvasion);
    advanceCentralIndustry(getView(s, {includePlanning: false}).planetaryInvasion);
    advanceWorldHarvest(getView(s, {includePlanning: false}).planetaryInvasion);
    for (const proposal of initialPlan.scaleCommands) attempt(proposal.action, proposal.payload, proposal.why);
    journal('initial-allocation-complete', {paidSupportInputKgBefore: paidBefore, paidSupportInputKgAfter: planetaryNeuralSupportProof(s).inputKg, inheritedBroods: inheritedBroods.map(r => r.brood.id)});
    checkpoint('before-first-step');
    while (s.elapsed - started < seconds && (performance.now() - wall) / 1000 < wallSeconds) {
      if (interrupted) { reason = `interrupted by ${interrupted}; actual checkpoint preserved`; break; }
      if (s.event) throw Error(`Native decision ${s.event.id} requires an explicit policy; no choice selected.`);
      if (s.ending) { reason = `native terminal outcome encountered: ${s.ending.kind}; not claimed as driver acceptance`; break; }
      if (s.lifeStory?.pending) command('life-story-defer', {}, 'Defer an optional memory without selecting an identity or ending.');
      if (s.elapsed >= nextReview) {
        journal('native-interval', {from: lastAdvanceAt, to: s.elapsed, ticks: Math.round((s.elapsed - lastAdvanceAt) / STEP), stepSeconds: STEP}); lastAdvanceAt = s.elapsed;
        const view = observe(); maintainDedicatedOrgans(); advanceFoodPackage(view); advancePaidSurvivors(view); advanceLogistics(view); advanceFinalResistance(view); advancePredatoryAnatomy(view); advanceCentralIndustry(view); advanceWorldHarvest(view); checkOwnedWork();
        const slow = observations.at(-1).supportBroods.find(b => owned.has(b.id)
          && b.observedRemainingWorkSeconds > policy.maximumBootstrapWaitSeconds
          && s.elapsed - (owned.get(b.id).at || started) >= policy.ownedWorkStallSeconds);
        if (slow) throw Error(`Owned support ${slow.id} at ${slow.holderId} needs approximately ${Math.ceil(slow.observedRemainingWorkSeconds)}s at its observed paid rate, beyond the ${policy.maximumBootstrapWaitSeconds}s bounded architecture-recovery policy. Review real work priority and supply instead of extrapolating nominal capacity.`);
        const supported = rows(view.neuralSupport?.holders).filter(h => h.supportKg > 0 && h.operatingFactor >= .999);
        if (stop === 'initial-support' && maturedSupportIds.size && supported.some(h => [...owned.values()].some(o => o.action === 'planetary-neural-support-grow' && o.payload.theaterId === h.id))) milestone = 'initial paid dedicated neural support matured and is currently supplied';
        if (stop === 'new-retained' && planetaryNeuralHarvestProof(s).historicalIdentityEndedPeople > initialRetained.historicalIdentityEndedPeople && rows(view.neuralSupport?.holders).some(h => h.effectiveEquivalentMinds > 0)) milestone = 'new actual captive identities retained with current useful supplied cognition';
        if (stop === 'retained-scale' && planetaryNeuralHarvestProof(s).historicalIdentityEndedPeople >= stageOrigin.retainedPeople + policy.retentionMilestonePeople
          && sum(rows(view.neuralSupport?.holders).map(h => h.effectiveHumanRetainedEquivalentMinds || 0)) >= policy.retentionMilestonePeople) {
          milestone = `at least ${policy.retentionMilestonePeople} newly retained identities and ${policy.retentionMilestonePeople} currently useful human-derived equivalents; paid fronts remain separately unresolved`;
        }
        if (policy.lossRecovery && recoveryState.retainedTargetPeople !== undefined
          && (s.planetaryNeuralHarvest.nodes[policy.lossRecovery.theaterId]?.sourcePeople || 0) >= recoveryState.retainedTargetPeople
          && !rows(s.planetaryNeuralSupport.holders[policy.lossRecovery.theaterId]?.broods).length
          && !rows(s.planetaryNeuralHarvest.nodes[policy.lossRecovery.theaterId]?.broods).length
          && recoveryState.reclaim?.status === 'completed' && recoveryState.custodyResolved) {
          const useful = sum(rows(view.neuralSupport?.holders).map(h => h.effectiveHumanRetainedEquivalentMinds || 0));
          allocationReview = {lossAdjusted: true, originalUsefulGoal: policy.retentionMilestonePeople, currentUsefulHumanEquivalents: useful,
            adjustedRegionalRetainedTarget: recoveryState.retainedTargetPeople, releasedLivingPeople: recoveryState.releasedLivingPeople || 0,
            support: paidSurvivorBalance(s, policy.lossRecovery), replacementSupportKg: 0, recovery: structuredClone(recoveryState)};
          milestone = `protected paid surviving cohort and exact Southern Ocean reclamation completed; ${useful} currently useful equivalents, with actual losses and released living custody preserved`;
        }
        if (!policy.foodPackage && !policy.lossRecovery && stop === 'retained-targets' && policy.retainedTargetsByTheater
          && (!policy.logisticsRoutes || policy.logisticsRoutes.every(r => logistics[r.id]?.status === 'delivered') && policy.logisticsReclaims.every(r => reclaims[r.routeId]?.status === 'completed'))
          && Object.entries(policy.retainedTargetsByTheater).every(([id, people]) => (s.planetaryNeuralHarvest?.nodes?.[id]?.sourcePeople || 0) >= people)) {
          const useful = sum(rows(view.neuralSupport?.holders).map(h => h.effectiveHumanRetainedEquivalentMinds || 0));
          if (useful >= policy.retentionMilestonePeople) {
            milestone = `regional retained-identity targets reached with at least ${policy.retentionMilestonePeople} currently useful human-derived equivalents; no war or ending completion is implied`;
          } else if (Object.keys(policy.retainedTargetsByTheater).every(id => !rows(s.planetaryNeuralHarvest?.nodes?.[id]?.broods).length
            && !rows(s.planetaryNeuralSupport?.holders?.[id]?.broods).length)) {
            allocationReview = {regionalRetainedTargetsCompleted: true, regionalDevelopmentFinished: true,
              usefulTargetReached: false, currentUsefulHumanEquivalents: useful,
              usefulShortfall: policy.retentionMilestonePeople - useful,
              supportInputKgThisStage: planetaryNeuralSupportProof(s).inputKg - stageOrigin.supportInputKg,
              remainingSupportBudgetKg: Math.max(0, policy.maximumSegmentSupportKg - (planetaryNeuralSupportProof(s).inputKg - stageOrigin.supportInputKg)),
              reason: 'All regional target batches have finished. Historical identities cannot revive after losses; another replacement or supply allocation requires an explicit new decision.'};
            reason = `allocation review: regional target batches finished with ${useful} currently useful equivalents, below ${policy.retentionMilestonePeople}; no milestone claimed`;
            journal('regional-target-survival-review', allocationReview);
            break;
          }
        }
        if (policy.foodPackage && packageState.completed && !['final-resistance','predatory-anatomy','central-industry','world-harvest'].includes(policy.stage)) {
          const useful = sum(rows(view.neuralSupport?.holders).map(h => h.effectiveHumanRetainedEquivalentMinds || 0));
          allocationReview = {foodPackage: structuredClone(packageState), currentUsefulHumanEquivalents: useful, currentUsefulGrownEquivalents: sum(rows(view.neuralSupport?.holders).map(h => h.effectiveGrownEquivalentMinds || 0)), currentUsefulTotalEquivalents: sum(rows(view.neuralSupport?.holders).map(h => h.effectiveEquivalentMinds || 0)),
            reason: policy.foodPackage.stopBeforeAllRoutes ? 'Selected organ maturity and the independent front outcome reached review. Pending maintenance bridge obligations are preserved, not counted as arrivals. No world or ending claim.' : 'Actual selected food, logistics and surviving neural/anatomical commitments completed. This is not a pristine brain count, structural perfection, world war or ending claim.'};
          milestone = `${policy.foodPackage.scopeName || 'Northern food and surviving Southeast Asian cohort'} completed with ${useful} currently useful human-derived equivalents; grown capacity is recorded separately`;
        }
        if (stop !== 'war-broken' && policy.stage === 'predatory-anatomy' && packageState.predatoryAnatomy?.completed) milestone='Six actual predatory ridges matured and entered paid local preservation; world harvest and first hunt not yet executed';
        if (policy.stage === 'final-resistance' && packageState.finalResistance?.complete) milestone='Seven named strongholds and inherited supply receipts completed; standing clearance remains an actual native commitment, no world-harvest or ending claim';
        if(policy.foodPackage?.firstPlanetaryHunt&&['hunt-intercepting','hunt-returning','hunt-returned'].includes(stop)&&packageState.firstPlanetaryHunt?.phase===stop.slice(5))milestone=`Actual first planetary hunt reached ${packageState.firstPlanetaryHunt.phase}; paid anatomy, cargo and losses remain recorded for the next native phase`;
        if(policy.stage==='world-harvest'&&!policy.foodPackage?.firstPlanetaryHunt&&view.awakening?.world?.ready)milestone='Actual Earth resistance, finite source and living outcomes are complete; preserve this pre-hunt state before sequential integration and the first planetary hunt';
        if (policy.stage === 'central-industry' && packageState.centralIndustry?.status==='won') milestone='Actual Central African industrial-source attack won; inspect remaining native resistance and supply before world harvest';
        if (stop === 'war-broken' && (view.proof.war.organizedPlanetaryResistanceBroken ?? view.proof.war.defeated)) milestone = 'organized planetary resistance broken by native continuation';
        if (milestone) { reason = `milestone: ${milestone}; paused for allocation review, not a terminal claim`; break; }
        if(s.ending){reason=`native terminal outcome encountered: ${s.ending.kind}; exact outcome preserved for acceptance`;break;}
        maintain(view); scaleSupportAndRecon(view); retainAndCapture(view); continueWar(view);
        if (s.elapsed - lastProgressAt >= policy.noProgressSeconds) throw Error(`No productive material, construction, custody, transport or combat progress for ${s.elapsed - lastProgressAt} native seconds.`);
        nextReview = s.elapsed + policy.reviewSeconds;
      }
      if (s.elapsed >= nextCheckpoint) {
        checkpoint(`checkpoint-${String(checkpoints.length).padStart(4, '0')}`);
        if (failures.length) throw Error('Checkpoint exact restoration failed.');
        assert.equal(sha256(JSON.stringify(sourceManifest())), sourceFingerprint, 'Runtime source changed during the bounded segment.');
        assert.equal(sha256(fs.readFileSync(fileURLToPath(import.meta.url))), runnerSha256, 'Runner source changed during the bounded segment.');
        nextCheckpoint = s.elapsed + policy.checkpointSeconds;
      }
      if (s.speed !== 1) command('speed', {value: 1}, 'Use exact native quarter seconds independently of saved display speed.');
      if (s.paused) command('pause', {}, 'Resume ordinary native simulation without skipping any microstep.');
      const before = s.elapsed; step(s, STEP); nativeControllerReceipt();
      assert(Math.abs(s.elapsed - before - STEP) < EPS, 'Native advancement stopped or changed its exact quarter-second interval.');
    }
    if (!milestone && !interrupted && (performance.now() - wall) / 1000 >= wallSeconds) reason = 'wall budget reached; unfinished actual checkpoint preserved';
  } catch (error) {
    reason = `blocked: ${error.message}`; failures.push({at: s.elapsed, message: error.message, stack: error.stack}); journal('blocked', {reason});
  } finally {
    process.off('SIGTERM', signal); process.off('SIGINT', signal);
    journal('native-interval', {from: lastAdvanceAt, to: s.elapsed, ticks: Math.round((s.elapsed - lastAdvanceAt) / STEP), stepSeconds: STEP});
    try { observe(); } catch (error) { failures.push({at: s.elapsed, message: `Final observation: ${error.message}`}); }
    const final = checkpoint('final'), sourceFilesAtEnd = sourceManifest();
    const sourceStable = sha256(JSON.stringify(sourceFilesAtEnd)) === sourceFingerprint;
    const runnerStable = sha256(fs.readFileSync(fileURLToPath(import.meta.url))) === runnerSha256;
    if (!sourceStable || !runnerStable) failures.push({message: 'Source changed. Preserve the checkpoint, but this is not final-source acceptance.'});
    const used = process.cpuUsage(cpu);
    const summary = {kind: provenance.kind, stage: policy.stage, start, parent: input.parent,
      sourceFiles, sourceFingerprint, sourceStable, runnerSha256, runnerStable, sourceFilesAtEnd: sourceStable ? undefined : sourceFilesAtEnd,
      sourceSha256: sha256(input.raw), finalSha256: final.sha256, initialNativeSeconds: started, finalNativeSeconds: s.elapsed,
      nativeSeconds: s.elapsed - started, wallSeconds: (performance.now() - wall) / 1000, cpuSeconds: (used.user + used.system) / 1e6,
      resourceGrants: [], bodyGrants: [], authorityGrants: [], assistance: [], endingCleared: false,
      exactRestore: final.exactRestore, reason, milestone, milestoneReached: !!milestone, allocationReview, complete: s.ending?.kind==='planetary-organism'&&final.exactRestore&&!failures.length,
      terminalClaim: s.ending?.kind==='planetary-organism'&&final.exactRestore&&!failures.length, ending: s.ending, authoredPolicy: policy, commands, rejectedQuotes, observations, checkpoints, failures,
      pacingLimitation: provenance.pacingLimitation,
      currentProof: lastView?.proof, awakeningProof: lastView?.awakening, neuralProof: planetaryNeuralHarvestProof(s), supportProof: planetaryNeuralSupportProof(s),
      journal: final.journal, continuation: {start: path.join(path.relative(ROOT, output), 'final.json'), requiresNewOutputDirectory: true,
        nextDecision: milestone ? 'Review actual supplied support, local captures, war and transport before authorizing the next bounded allocation.' : 'Resolve the exact recorded blocker or continue the unchanged bounded operation.'}};
    write('summary.json', summary);
    console.log(JSON.stringify({output: path.relative(ROOT, output), reason, milestone, nativeSeconds: summary.nativeSeconds,
      wallSeconds: summary.wallSeconds, sourceStable, runnerStable, exactRestore: final.exactRestore, finalSha256: final.sha256,
      failures: failures.map(f => f.message)}, null, 2));
    return summary;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = Object.fromEntries(process.argv.slice(2).map(argument => {
    const equal = argument.indexOf('=');
    assert(argument.startsWith('--') && equal > 2, 'Arguments use --name=value.');
    return [argument.slice(2, equal), argument.slice(equal + 1)];
  }));
  for (const key of Object.keys(args)) assert(['start', 'output', 'seconds', 'wall', 'stop', 'stage', 'policy', 'recovery', 'plan-only'].includes(key), `Unknown argument ${key}`);
  if (args['plan-only'] !== undefined) assert(['true', 'false'].includes(args['plan-only']), 'Use --plan-only=true or false.');
  const result = runPlanetaryMindContinuation(args);
  if (!result.planOnly && (result.failures.length || result.reason.startsWith('blocked:'))) process.exitCode = 1;
}
