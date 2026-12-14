import {PLANETARY_METABOLISM as M} from './planetary-metabolism-content.js';

// Explicit balance rule: a small remaining source needs only a small deployed
// feeding line, while the entire actual body still pays its normal upkeep.
// Price against the whole source, NEVER the requested order cap. Splitting an
// unchanged source therefore cannot obtain a cheaper initial deployment.
export const HARVEST_DEPLOYMENT_SECONDS = 30;
export const HARVEST_DEPLOYMENT_FLOOR_KG = .1;
export function planetaryHarvestDeployment({tissueKg,capacityKgPerSecond,sourceKg}) {
 const fullBodyFuelKg=tissueKg*M.standingFuelPerTissueKg;
 const fraction=capacityKgPerSecond>0?Math.min(1,Math.max(0,sourceKg)/(capacityKgPerSecond*HARVEST_DEPLOYMENT_SECONDS)):1;
 const costKg=Math.min(fullBodyFuelKg,Math.max(HARVEST_DEPLOYMENT_FLOOR_KG,fullBodyFuelKg*fraction));
 return {costKg,fullBodyFuelKg,assignedTissueKg:costKg/M.standingFuelPerTissueKg,sourceBasisKg:sourceKg,deploymentWindowSeconds:HARVEST_DEPLOYMENT_SECONDS,setupFloorKg:Math.min(fullBodyFuelKg,HARVEST_DEPLOYMENT_FLOOR_KG),sourceSized:costKg<fullBodyFuelKg};
}
