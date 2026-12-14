import {PLANETARY_THEATERS} from './planetary-theater-content.js';
/** Finite accessible cut-away geology outside existing named claims. Minerals
 * are not food, water is not an ecological score, and fixed crust is not cargo. */
export const PLANETARY_SUBSTRATE=Object.freeze({version:1,accessibleMineralKg:2e19,accessibleWaterKg:1e17,yield:.8,extractionWorkPerRawKg:.002,energyPerRawKg:1,plantRawKgPerSecond:1e11,plantEnergyPerSecond:1e11,plantOrganicKg:1e8,plantRawMineralKg:1e9,plantRawWaterKg:1e8,plantWorkKg:2e8,maturationSeconds:180,energyStorageSeconds:30,upkeepPerOrganicKgSecond:.00003,starvationLossPerSecond:.00004,mineralDensityKgPerM3:3000,maxProjects:128,maxExports:256});
const weight=PLANETARY_THEATERS.reduce((sum,d)=>sum+d.areaWeight,0);
export function planetarySubstrateDeposits(theaterId){const d=PLANETARY_THEATERS.find(d=>d.id===theaterId);return d?{mineralKg:PLANETARY_SUBSTRATE.accessibleMineralKg*d.areaWeight/weight,waterKg:PLANETARY_SUBSTRATE.accessibleWaterKg*d.areaWeight/weight}:null;}
