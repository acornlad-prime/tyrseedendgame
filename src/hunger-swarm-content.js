/** Entirely fictional alien anatomy. Material figures are game biomass units. */
export const HUNGER_SWARM_TERMS = Object.freeze({
  foothold: { name: 'A digestive foothold', cost: 70, duration: 60, energy: 2, attention: 1 },
  convert: { name: 'Convert native ground', cost: 60, duration: 120, energy: 4, attention: 2, maximum: 1800, yield: .7 },
  harvest: { name: 'Harvest the finite ground', cost: 40, duration: 100, energy: 3, attention: 1, maximum: 1800, yield: .85 },
  nursery: { name: 'A connected brood nursery', cost: 140, duration: 100, energy: 3, attention: 2 },
  assimilate: { name: 'Destroy the occupied community', cost: 120, duration: 180, energy: 4, attention: 2 },
  breach: { name: 'Break the local protections', cost: 60, duration: 60, energy: 2, attention: 1 },
  evolve: { name: 'Incubate an encountered pattern', cost: 100, duration: 100, energy: 3, attention: 2 },
  retire: { name: 'Shed an incorporated pattern', cost: 20, duration: 30, energy: 1, attention: 1 },
});
export const HUNGER_SWARM_TRAITS = Object.freeze([
  { id: 'tidal-fold', name: 'Tidal folds', encounter: 'wet', threshold: 120, upkeep: .025, maintenance: 1,
    description: "Fold existing feeding tissue into a form remembered from wetlands. Gather 20% faster while other construction slows 10%. The harvest still uses actual ground.", effects: { gatherMultiplier: 1.2, projectMultiplier: .9 } },
  { id: 'lamellar-hide', name: 'Lamellar hide', encounter: 'mineral', threshold: 120, upkeep: .03, maintenance: 1.4,
    description: "Grow dense plates patterned on a consumed mineral habitat. They add 8 local defense, but their weight slows construction 15%.", effects: { defense: 8, projectMultiplier: .85 } },
  { id: 'canopy-mesh', name: 'Canopy mesh', encounter: 'canopy', threshold: 120, upkeep: .035, maintenance: 1.2,
    description: "Weave tissue in the pattern of a consumed forest or field. Gain 4 defense and 10% gathering capacity. Caring for the fine structure slows construction 10%.", effects: { defense: 4, gatherMultiplier: 1.1, projectMultiplier: .9 } },
  { id: 'chorus-memory', name: 'A stolen chorus', encounter: 'civic', threshold: 1, upkeep: .05, maintenance: 2,
    description: "Coordinate existing tissue through the fictional chorus of an explicitly destroyed community. Local work speeds up 20% and gathering slows 10%. The lost people remain deaths in the record.", effects: { projectMultiplier: 1.2, gatherMultiplier: .9 } },
  { id: 'unified-memory', name: 'Unified memory tissue', encounter: 'unified', threshold: 1, upkeep: .08, maintenance: 2,
    description: "Pay for memory tissue using an exact local unification receipt. Work locally 15% faster and gather 10% slower. Supply a separate nursery, slot and ongoing upkeep. Former people gain no political role through this tissue.", effects: { projectMultiplier: 1.15, gatherMultiplier: .9 } },
  { id: 'void-fold', name: 'Void folds', encounter: 'stellar', threshold: 120, upkeep: .04, maintenance: 1.8,
    description: "Recover a pattern from consumed stellar ground to add 4 local transport capacity. Vessels, crews, fuel and cargo must still be supplied separately.", effects: { transport: 4, gatherMultiplier: .9 } },
]);
export const HUNGER_SWARM_LIMITS = Object.freeze({ jobs: 512, traitsPerSite: 2, proofSeconds: 120, convertedSites: 3, convertedStock: 1800, localConvertedStock: 300 });
