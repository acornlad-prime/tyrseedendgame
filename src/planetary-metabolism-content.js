/** Aggregate wet tissue remains literal kilograms. These rates never rescale a
 * saved bank, person, ecological source or continent into display-only mass. */
export const PLANETARY_SWARM_ROLES = Object.freeze(['assault','infiltration','feeding','freight','defense','synapse']);
export const PLANETARY_SWARM_ROLE_DEFINITIONS = Object.freeze({
 assault:{name:'Assault bodies',mutation:'jaws',description:"Contractile tissue carries out supplied assaults. Committing it to attack provides neither harvest nor freight."},
 infiltration:{name:'Infiltration bodies',mutation:'lure',description:"Chemical mimicry weakens supplied defenses and exposes their arteries. Holding territory still requires a separate effort."},
 feeding:{name:'Feeding and processing bodies',mutation:'crawler',description:"Dispersed mouths share a single processing capacity, whether feeding on finite ecological stock or people explicitly captured."},
 freight:{name:'Freight bodies',mutation:'porter',description:"Peristaltic carriers feed material into field processing and paid adjacent arteries. They move food already obtained elsewhere."},
 defense:{name:'Boundary bodies',mutation:'interceptor',description:"Armor guards the local feeding front. Tissue reserved for combat cannot also be counted toward that protection."},
 synapse:{name:'Synaptic tissue',mutation:'web',description:"Local signaling coordinates the body's different roles at a material cost. Extending command requires more tissue and fuel."},
});
export const PLANETARY_SWARM_PROFILES = Object.freeze([
 {id:'balanced',name:'Balanced invasion body',roles:{assault:.20,infiltration:0,feeding:.35,freight:.20,defense:.15,synapse:.10}},
 {id:'feeding',name:'Feeding frontier',roles:{assault:.05,infiltration:0,feeding:.55,freight:.20,defense:.10,synapse:.10}},
 {id:'assault',name:'Assault brood',roles:{assault:.50,infiltration:0,feeding:.15,freight:.15,defense:.10,synapse:.10}},
 {id:'infiltration',name:'Concealed invasion brood',roles:{assault:.25,infiltration:.25,feeding:.15,freight:.15,defense:.10,synapse:.10}},
 {id:'defense',name:'Defended supply network',roles:{assault:.05,infiltration:0,feeding:.20,freight:.25,defense:.40,synapse:.10}},
]);
export const PLANETARY_METABOLISM = Object.freeze({
 densityKgPerKm2:500000, personRawKg:45,
 processingKgPerFeedingKgSecond:.06, freightKgPerKgSecond:.15, synapseKgPerKgSecond:.6,
 upkeepFuelKgPerTissueKgSecond:.00003, processingFuelKgPerRawKg:.008,
 starvationLossPerSecond:.00008, refitFuelPerMovedKg:.02, standingFuelPerTissueKg:.001,
 linkUpkeepFuelPerKgSecond:.000015, freightFuelPerKgKm:.000002,
 linkTravelKmPerSecond:12, linkCapacityPerKgSecond:.03,
 siteSupplyHandlingSeconds:30,
 maturationSeconds:120, maturationWorkPerKg:2, broodBatchSeconds:15, maxBroodsPerTheater:64,
 reclaimWorkPerKg:20,reclaimReserveYield:.55,reclaimGrossFuelYield:.40,reclaimWasteYield:.05,
 maxShipments:128,maxExternalExports:256,maxCombatReservations:128,
});
export const PLANETARY_METABOLISM_COMMITMENTS = Object.freeze(['hold','expand','resupply','defend']);

/** The saved maturedKg field is historical paid construction work. Biological
 * readiness is derived from the original export time, never a restore grant. */
export function planetaryInvasionCradleMaturity(s,c){const n=x=>Number.isFinite(x)?Math.max(0,x):0,workedKg=Math.min(n(c.structureKg),n(c.maturedKg)),maturationSeconds=PLANETARY_METABOLISM.maturationSeconds,readyAt=n(c.createdAt)+maturationSeconds,readinessRemainingSeconds=Math.max(0,readyAt-n(s.elapsed));return {workedKg,maturedKg:readinessRemainingSeconds===0?workedKg:0,readyAt,readinessRemainingSeconds,maturationSeconds};}
