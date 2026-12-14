import assert from 'node:assert/strict';
import {createGame} from '../../src/engine.js';
import {ensurePlanetaryTheaters,controlPlanetaryTheaterArea} from '../../src/planetary-theaters.js';
import {createPlanetaryMetabolism,restorePlanetaryMetabolism} from '../../src/planetary-metabolism.js';
import {createPlanetaryWar,planetaryWarHarvestAccess} from '../../src/planetary-war.js';
export const starterApi={planetaryWarHarvestAccess,planetaryGeneticCapability:()=>({ok:true})};
/** Authored isolated current snapshot, NOT an earned import or live campaign.
 * Explicit source assistance is debited into the historical import ledger.
 * No native time, combat, harvest or construction is advanced. */
export function starterAuthored({theaterId='sa_southern',siteId='coast',capitalKg=1e6,fuelKg=capitalKg*.5,reserveKg=capitalKg*.3,roles=null,securedAreaKm2=0,kourou=false}={}){
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hiveMutations=undefined;
 for(const t of s.sites)Object.assign(t,{owned:true,discovered:true,owner:null,health:1,ruined:false,biomass:1e12,reserve:0});
 if(kourou){const t=s.sites.find(t=>t.id==='orbital');Object.assign(t,{owned:false,owner:'directorate'});}
 assert(ensurePlanetaryTheaters(s).ok);s.planetaryWar=createPlanetaryWar(s);
 const historical=createPlanetaryMetabolism(s);historical.version=1;
 roles??={assault:capitalKg*.2,infiltration:0,feeding:capitalKg*.35,freight:capitalKg*.2,defense:capitalKg*.15,synapse:capitalKg*.1};
 assert(Math.abs(Object.values(roles).reduce((a,b)=>a+b,0)-capitalKg)<.001);
 historical.nodes[theaterId]={theaterId,createdAt:s.elapsed,roles,reserveKg,fuelKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Authored current-body budget evaluation.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
 historical.imports.push({sourceType:'site',sourceId:siteId,theaterId,capitalKg,fuelKg,reserveKg,count:1,lastAt:s.elapsed,receipt:null});historical.totals.importedKg=capitalKg+fuelKg+reserveKg;s.sites.find(t=>t.id===siteId).biomass-=historical.totals.importedKg;
 s.planetaryMetabolism=restorePlanetaryMetabolism(historical,s);
 if(securedAreaKm2)controlPlanetaryTheaterArea(s,theaterId,securedAreaKm2,{sourceId:'authored-starter-control'});
 return s;
}
