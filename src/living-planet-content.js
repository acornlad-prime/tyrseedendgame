/** Fictional, coarse ecological functions. Fractions are not kilograms, species
 * counts, land ownership, or another reserve of harvestable material. */
export const LIVING_PLANET_TERMS = Object.freeze({
  daySeconds: 60, maxDaysPerTick: 64, historyLimit: 120, shipmentLimit: 64,
  careCost: 30, careUpkeep: .02, careService: 1,
  provisionLimit: 1000000, foodKgPerResidentDay: .6,
  civicReserveFloor: 160, freightRate: 2, freightSetupCost: 2,
});
export const LIVING_PLANET_POLICIES = Object.freeze([
  { id: 'opportunistic', name: 'Ordinary gathering', gather: 1, reserve: 0, pressure: 1, description: "Gather at the ordinary rate. Continued feeding can exhaust the native life producing this source." },
  { id: 'balanced', name: 'Harvest a bounded surplus', gather: .85, reserve: .18, pressure: .75, description: "Take less now and leave productive material in the ground to protect the local food web." },
  { id: 'reserve', name: 'Protect a living refuge', gather: .55, reserve: .4, pressure: .45, description: "Set aside a larger native reserve, with much lower gathering. Scars already left in the ground remain." },
  { id: 'strip', name: 'Overdraw productive life', gather: 1.15, reserve: 0, pressure: 1.5, description: "Draw faster from the finite source. Animal life and productive habitat run out sooner, and earlier destruction cannot be reversed." },
]);
export const LIVING_PLANET_POOL_LABELS = Object.freeze({ producers: 'Native producers', animals: 'Animal food web', detritus: 'Detritus function', soil: 'Soil and substrate', water: 'Water-cycle function' });
export const LIVING_PLANET_PROFILES = Object.freeze({
  temperate: { producerRecovery: .025, animalRecovery: .012, substrateRecovery: .008, waterRecovery: .02, pressure: 1, marine: false },
  polar: { producerRecovery: .008, animalRecovery: .005, substrateRecovery: .003, waterRecovery: .012, pressure: 1.1, marine: false },
  dryland: { producerRecovery: .012, animalRecovery: .006, substrateRecovery: .004, waterRecovery: .008, pressure: 1.2, marine: false },
  marine: { producerRecovery: .018, animalRecovery: .006, substrateRecovery: .003, waterRecovery: .014, pressure: 1.25, marine: true },
});
/** These are references to existing paid regional projects, never a new queue
 * or permission to start them. Their native owner checks consent and funding. */
export const LIVING_PLANET_ALTERNATIVES = Object.freeze([
  { id: 'granary_commons', siteIds: ['granary'], need: 'food', name: 'Independent soil and food commons' },
  { id: 'granary_canals', siteIds: ['granary'], need: 'food', name: 'Repair existing irrigation' },
  { id: 'civic_catchments', siteIds: ['metropolis'], need: 'water', name: 'Independent civic catchments' },
  { id: 'saltfront_refit', siteIds: ['saltfront'], need: 'water', name: 'Refit existing desalination' },
  { id: 'meridian_rail', siteIds: ['meridian'], need: 'transport', name: 'Repair existing freight' },
  { id: 'reconstruct', siteIds: null, need: 'shelter', name: 'Repair local infrastructure' },
]);

/** Civic buffers are already paid material. A ration rule only limits the
 * amount issued from that same store; it never increases food production. */
export const LIVING_PLANET_RATIONS = Object.freeze([
  { id: 'need', name: 'Meet the current shortfall', fraction: 1, description: "Meet the measured food shortfall from existing civic stores, using all of them in one cycle if necessary." },
  { id: 'reserve', name: 'Keep half for later', fraction: .5, description: "Keep at least half the current civic store after each cycle. The retained buffer may leave some of today's food shortage unmet." },
].map(Object.freeze));
