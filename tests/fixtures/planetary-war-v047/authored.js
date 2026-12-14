/** Authored owner-boundary fixture, not an earned campaign. Local initial banks are explicitly abundant; no population, territory or success is granted by tested commands. */
import assert from 'node:assert/strict';
import {createGame} from '../../../src/engine.js';
import {ensurePlanetaryTheaters} from '../../../src/planetary-theaters.js';
import {createPlanetaryWar} from '../../../src/planetary-war.js';
import {createPlanetaryMetabolism,restorePlanetaryMetabolism} from '../../../src/planetary-metabolism.js';
export function fixture(){const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hiveMutations=undefined;for(const t of s.sites){t.owned=true;t.discovered=true;t.owner=null;t.health=1;t.ruined=false;t.biomass=1e12;t.reserve=0;}assert(ensurePlanetaryTheaters(s).ok);s.planetaryWar=createPlanetaryWar(s);s.planetaryMetabolism=createPlanetaryMetabolism(s);return s;}
export function seed(s,capitalKg=1e8,id='sa_southern',siteId='coast'){
 const raw=structuredClone(s.planetaryMetabolism),fuelKg=capitalKg*.5,reserveKg=capitalKg*.3,t=s.sites.find(t=>t.id===siteId);assert(!raw.nodes[id]);assert(t.biomass>=capitalKg+fuelKg+reserveKg);t.biomass-=capitalKg+fuelKg+reserveKg;
 const historical=createPlanetaryMetabolism(s);historical.version=1;historical.nodes[id]={theaterId:id,createdAt:s.elapsed,roles:{assault:capitalKg*.2,infiltration:0,feeding:capitalKg*.35,freight:capitalKg*.2,defense:capitalKg*.15,synapse:capitalKg*.1},reserveKg,fuelKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Supply this paid body before it can operate.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
 historical.imports.push({sourceType:'site',sourceId:siteId,theaterId:id,capitalKg,fuelKg,reserveKg,count:1,lastAt:s.elapsed,receipt:null});historical.totals.importedKg=capitalKg+fuelKg+reserveKg;const migrated=restorePlanetaryMetabolism(historical,s);raw.nodes[id]=migrated.nodes[id];raw.imports.push(...migrated.imports);raw.totals.importedKg+=historical.totals.importedKg;s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);return s.planetaryMetabolism.nodes[id];
}
