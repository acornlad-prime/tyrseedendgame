/** Presentation of the selected, current place. These are not public reports. */
import {planetaryTheaterDefinition} from './planetary-theater-content.js';
const rows=x=>Array.isArray(x)?x:[];
const n=x=>Number.isFinite(x)?Math.max(0,x):0;
const fraction=x=>Math.min(1,n(x));
export const ENVIRONMENT_BIOMES=Object.freeze(['polar','forest','wetlandcoast','grassagri','arid','urbanindustrial','mountain','marine']);
export const ENVIRONMENT_STAGES=Object.freeze(['intact','infiltrated','overgrown','digesting','exhausted']);
const siteBiomes=Object.freeze({city:'polar',hollow:'mountain',marsh:'wetlandcoast',quarry:'mountain',reservoir:'wetlandcoast',ridge:'mountain',uplands:'grassagri',coast:'wetlandcoast',floodplain:'wetlandcoast',granary:'grassagri',forest:'forest',foundry:'urbanindustrial',plateau:'urbanindustrial',metropolis:'urbanindustrial',archipelago:'wetlandcoast',saltfront:'arid',shield:'forest',caldera:'mountain',desert:'arid',southern:'grassagri',icevault:'polar',abyss:'marine',meridian:'urbanindustrial',orbital:'forest'});
export function environmentBiome({site,node}={}){
 if(siteBiomes[site?.id])return siteBiomes[site.id];
 const d=planetaryTheaterDefinition(node?.theaterId||node?.id);if(!d)return null;
 if(d.domainId==='ocean')return 'marine';if(d.domainId==='antarctica')return 'polar';
 const terrain=`${d.ecology} ${d.terrain}`;
 if(/ice|tundra|Arctic/i.test(terrain))return 'polar';
 if(/dense humid forest|rainforest|boreal forest/i.test(terrain))return 'forest';
 if(/desert|arid/i.test(terrain))return 'arid';
 if(/wetland|delta|mangrove/i.test(terrain))return 'wetlandcoast';
 if(/highland|mountain|rift/i.test(terrain))return 'mountain';
 return 'grassagri';
}
/** site must be a current presented site, or node the player's own physical body.
 * source is the matching finite source owner, never a neighboring theater.
 * rate is actual current processing/extraction, not installed capacity. */
export function environmentStage({site,node,source,hiddenBodies=[],rate=0,paused=true}={}){
 const id=site?.id||node?.theaterId||node?.id;
 if(!id)return null;
 if(site&&(site.discovered!==true||site.information&&(site.information.current!==true||['unknown','stale'].includes(site.information.status))))return null;
 if(!site&&!(n(node?.tissueKg)>0))return null;
 const biome=environmentBiome({site,node});if(!biome)return null;
 const matched=source&&(source.id===id||source.theaterId===id||source.siteId===id)?source:null;
 const area=n(matched?.initialAreaKm2),depleted=area?fraction((n(matched.consumedAreaKm2)+n(matched.convertedAreaKm2))/area):null;
 const initialStock=n(matched?.initialStockKg??matched?.initialFeedstock),remaining=matched?.stockKg??matched?.feedstock;
 const exhausted=!!matched&&((area>0&&depleted>=1-1e-12)||(initialStock>0&&Number.isFinite(remaining)&&remaining<=Math.max(1e-8,initialStock*Number.EPSILON*32)));
 if(site?.ruined&&!exhausted)return null;
 const tissue=n(node?.tissueKg), localBody=site?.owned===true&&!site.ruined&&Object.values(site.organs||{}).some(x=>n(x)>0);
 const hidden=rows(hiddenBodies).some(b=>(b.locationSiteId===id||b.location===id)&&n(b.liveHosts)>0&&['implanting','growing','concealed','travelling','working','isolated'].includes(b.status));
 const processing=n(rate)>0&&!site?.ruined;
 const stage=exhausted?'exhausted':processing?'digesting':tissue>0||localBody?'overgrown':hidden?'infiltrated':'intact';
 const maintainedFraction=area?fraction(n(node?.maintainedCoverageKm2??node?.physicalAreaKm2??node?.maintainedAreaKm2??node?.occupiedAreaKm2)/area):null;
 return {id,name:site?.name||planetaryTheaterDefinition(id)?.name||id,biome,stage,paused:paused!==false,active:processing&&paused===false,processingRate:n(rate),depletedFraction:depleted,maintainedFraction,tissueKg:tissue,ruined:site?.ruined===true,inhabited:n(site?.population??matched?.population)>0,scope:site?'local patch around this body':'regional schematic',privateInfiltration:stage==='infiltrated'};
}
/** Shared selected-front proof for landscape presentation and its soundscape.
 * Aggregate processing is not evidence of ecological extraction. */
export function planetaryEnvironmentStage(v,t){
 const h=t.standingHarvest;
 // Aggregate processing also serves people, samples and frontier work. Only a
 // sole, current ecological standing order can animate this landscape.
 const ecological=!!(h?.enabled&&!h.sourceSiteId&&!h.sourceDomainId&&h.processedKg>0&&h.limitKg>h.processedKg&&!t.processingOrder&&!t.samplingOrder&&!t.frontier&&t.commitment!=='hold'&&t.fuelKg>0&&(t.health??t.operatingFactor)>0);
 return environmentStage({node:t,source:t,rate:ecological?t.processingRateKgPerSecond:0,paused:v.paused!==false});
}
/** Copied audio data for the existing feedback owner; no simulation reads there. */
export function environmentSoundContext(environment,{growthRate=0,transferRate=0,strain=0}={}){
 if(!environment)return null;
 return {biome:environment.biome,stage:environment.stage,known:true,inhabited:environment.inhabited,processing:environment.active,growing:n(growthRate)>0,circulating:n(transferRate)>0,strain:fraction(strain)};
}

/** The same default-front order used by the Operations panel. No remote inference. */
export function planetaryFeedbackContext(v,selectedId,paused=true){
 const theaters=rows(v?.theaters);
 const t=theaters.find(t=>t.id===selectedId)||theaters.find(t=>t.tissueKg>0||t.immatureKg>0)||theaters.find(t=>rows(v?.fronts).some(f=>rows(f.theaterIds).includes(t.id)))||theaters[0];
 const environment=v?.active&&t?planetaryEnvironmentStage({...v,paused},t):null;
 const sound=environmentSoundContext(environment,{growthRate:paused?0:n(t?.maturationRateKgPerSecond)});
 // Audible biological processing may be non-ecological. It must not animate land.
 if(sound)sound.processing=!paused&&n(t.processingRateKgPerSecond)>0&&n(t.fuelKg)>0&&n(t.health??t.operatingFactor)>0;
 return {environment,sound,connected:typeof t?.connectedToHome==='boolean'?t.connectedToHome:null};
}
