/** Fictional alien structures. Biomass remains the ordinary local kg ledger. */
export const HUNGER_MARINE_ANATOMY = Object.freeze([
  { id:'osmotic-skin', name:'Osmotic shore tissue', cost:45, duration:40, energy:1, attention:1, space:2, service:.5, upkeep:.012, requires:null, capacity:0,
    description:"Build salt-tolerant filters to gather from the existing finite coastal food stock. The tissue supplies neither territorial rights nor additional sea biomass." },
  { id:'swimming-nursery', name:'Swimming nursery', cost:140, duration:90, energy:2, attention:1, space:6, service:1, upkeep:.025, requires:'osmotic-skin', capacity:260,
    description:"Keep a nursery supplied to launch small living transport envelopes. Pay separately for each departing body, its fuel and its founding supplies." },
  { id:'surface-raft', name:'Productive-surface raft', cost:240, duration:140, energy:3, attention:2, space:8, service:2, upkeep:.04, requires:'swimming-nursery', capacity:1200,
    description:"Spread a larger raft across productive sunlit water to gather food and launch heavier passages. Cargo space remains limited, and storms can still cause losses." },
  { id:'abyss-mantle', name:'Pressure mantle and chemical metabolism', cost:320, duration:180, energy:4, attention:2, space:8, service:4, upkeep:.07, requires:'surface-raft', capacity:1200,
    description:"Feed in the deep through pressure-resistant anatomy powered by chemistry. With no sunlight, you depend on finite detritus and slowly replenishing chemical resources." },
]);
// These are profiles of existing catchments, never a second inventory.
export const HUNGER_MARINE_HABITATS = Object.freeze([
  { id:'shallow', name:'Coastal shallows', sites:['hollow','marsh','coast','saltfront','orbital'], required:'osmotic-skin', gatherMultiplier:1.15, regenMultiplier:1, hazard:"Shore currents expose the tissue to cold and salt. Marine harvesting requires paid osmotic tissue.", sunlight:true },
  { id:'surface', name:'Productive surface water', sites:['archipelago'], required:'surface-raft', gatherMultiplier:1.35, regenMultiplier:1, hazard:"Crossings are long and exposed to storms, and plankton production is finite. Keep the raft continuously supplied with service power.", sunlight:true },
  { id:'deep', name:'Lightless deep sea', sites:['abyss'], required:'abyss-mantle', gatherMultiplier:.65, regenMultiplier:.08, hazard:"Cold, crushing pressure and sparse detritus limit feeding. It stops if the pressure mantle is not maintained. Sunlight supplies no energy here.", sunlight:false },
]);
export const HUNGER_MARINE_LIMITS = Object.freeze({ structures:128, passages:256, foundingCargo:110, foundingCapital:80, foundingReserve:30, prepareDuration:45, transportBase:18, transportPerFactor:12 });
