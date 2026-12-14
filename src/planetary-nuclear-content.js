/** Fictional campaign-scale strategic salvos, not real arsenal inventories,
 * engineering data or geographical targeting instructions. No replenishment. */
export const PLANETARY_NUCLEAR_ARSENALS = Object.freeze([
 {theaterId:'na_us',name:'Continental emergency command',salvos:18},
 {theaterId:'as_north',name:'Northern continental emergency command',salvos:18},
 {theaterId:'as_china',name:'Eastern continental emergency command',salvos:14},
 {theaterId:'eu_atlantic',name:'Atlantic joint emergency command',salvos:8},
 {theaterId:'as_south',name:'Southern river emergency commands',salvos:8},
 {theaterId:'as_northeast',name:'Northeast emergency command',salvos:4},
]);
export const PLANETARY_NUCLEAR_RULES = Object.freeze({
 version:1,reviewSeconds:15,preparationSeconds:30,flightSeconds:60,cooldownSeconds:300,
 minimumObservedMassKg:5e7,minimumIndependentPopulation:50000,minimumInfrastructureFraction:.08,
 materielCostUnits:1500000,fuelCostUnits:500000,
 blastBudgetKg:1.2e9,thermalBudgetKg:8e8,footprintKm2:2500,
 observationMaxAgeSeconds:180,falloutDecaySeconds:2400,falloutInjuryPerSecond:.00008,
 dispersionSeconds:60,dispersalMovementFuelPerKg:.002,responseRecoverySeconds:90,
 interceptionSeconds:45,interceptionDefenseScaleKg:2000000,interceptionFuelPerKg:.015,
 maxStrikes:128,maxEvents:96,
});
