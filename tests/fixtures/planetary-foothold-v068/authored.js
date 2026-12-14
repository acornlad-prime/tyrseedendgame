/** Authored owner-boundary checkpoint, never earned or pacing evidence.
 * Abundant starting banks/mature anatomy reuse v047's recorded migration;
 * local territory and destroyed local industry are explicitly authored. */
import {fixture as base,seed} from '../planetary-war-v047/authored.js';
import {controlPlanetaryTheaterArea} from '../../../src/planetary-theaters.js';
import {damagePlanetaryHumanIndustry} from '../../../src/planetary-war.js';
import {createPlanetaryHarvestOrder} from '../../../src/planetary-harvest-command.js';
export const theaterId='sa_southern';
export function fixture(){const s=base();seed(s,1e6,theaterId);const sectors=s.planetaryWar.sectors[theaterId]?.sectors;if(sectors)for(const x of sectors)damagePlanetaryHumanIndustry(s,theaterId,x.industryUnits,x.infrastructureUnits,`human-front-${theaterId}-${x.id}`);else {const a=s.planetaryWar.accounts[theaterId];damagePlanetaryHumanIndustry(s,theaterId,a.industryUnits,a.infrastructureUnits,"authored-v068-local-industry");}controlPlanetaryTheaterArea(s,theaterId,s.planetaryTheaters.theaters[theaterId].initialAreaKm2,{sourceId:'authored-v068-secured-start'});s.planetaryInvasion={harvestOrder:createPlanetaryHarvestOrder(s)};return s;}
export const footholdPayload={theaterId,sourceKey:`theater:${theaterId}`,maxSourceKg:1000,spendCapKg:10000,reserveFloorKg:1000,confirm:true};
