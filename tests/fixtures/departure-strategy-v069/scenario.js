/** Authored owner-boundary scenario. Initial organs are grown with existing
 * paid fixture actions before the branch snapshot; this is not an earned game.
 * No material, people, completion, consent or travel is injected after input. */
import assert from 'node:assert/strict';
import {fixture as awakeningFixture,buildAll} from '../planetary-awakening-authored-v045.js';
import {fixture as warFixture,seed} from '../planetary-war-v047/authored.js';
import {PLANETARY_THEATERS} from '../../../src/planetary-theater-content.js';
import {planetaryWarTick,recordPlanetaryWarObservation,planetaryHumanOperation,planetaryWarHarvestAccess,planetaryWarArteryAccess} from '../../../src/planetary-war.js';
import {planetaryAwakeningTick,planetaryAwakeningAction,planetaryAwakeningAttentionDemands} from '../../../src/planetary-awakening.js';
import {planetaryMetabolismTick,planetaryMetabolismAction} from '../../../src/planetary-metabolism.js';
import {controlPlanetaryTheaterArea} from '../../../src/planetary-theaters.js';
import {DEPARTURE_PREPARATION as C} from '../../../src/planetary-departure-preparation.js';
export const SOURCE='sa_amazon';
export function departureStrategyInput(){
 const f=awakeningFixture(),base=warFixture();base.elapsed=f.s.elapsed;
 // The established awakening unit fixture supplies explicit authored field
 // banks. Human accounts remain the separate native scenario, with no added
 // residents. Native field defaults permit their ordinary quarter-step tick.
 const met=f.s.planetaryMetabolism;const template=seed(base,1e8,'sa_southern','coast');
 for(const [id,b]of Object.entries(met.nodes)){const explicit=structuredClone(b);Object.assign(b,structuredClone(template),explicit,{expressions:[],reserveKg:1e15,fuelKg:1e15});b.roles.defense=C.guardKg;b.roles.assault=1e7;}
 Object.assign(f.s,base,{planetaryMetabolism:met,planetaryInvasion:{startedAt:1000},planetarySubstrate:{exports:[]},_attention:1,_work:1e16,_worldReady:false,_links:true});
 for(const t of PLANETARY_THEATERS)controlPlanetaryTheaterArea(f.s,t.id,10000,{sourceId:'authored-strategy-footprint'});
 buildAll(f);
 // A real formation starts a real paid journey before the branch input. The
 // people are transferred from the geographic census into native transit.
 Object.assign(f.api,{planetaryWarHarvestAccess,planetaryWarArteryAccess,recordPlanetaryWarObservation});
 recordPlanetaryWarObservation(f.s,{theaterId:SOURCE,kind:'attack',sourceId:'authored-observed-preparation-threat',swarmMassKg:1e6});f.s.elapsed+=.25;planetaryWarTick(f.s,.25,f.api);
 const formation=f.s.planetaryWar.formations.find(r=>r.theaterId===SOURCE);assert(formation);
 const departure=planetaryHumanOperation(f.s,formation.id,'evacuate',{targetTheaterId:'sa_southern',people:100},f.api);assert(departure.ok,departure.reason);
 const warm=departureStrategyBranch({state:f.s,api:f.api});warm.advance(150);
 const link=planetaryMetabolismAction(warm.s,'planetary-metabolism-link',{fromId:SOURCE,toId:'sa_southern',capitalKg:1e7},warm.api);assert(link.ok,link.reason);
 const observation=recordPlanetaryWarObservation(warm.s,{theaterId:SOURCE,kind:'artery',sourceId:link.linkId,linkId:link.linkId,swarmMassKg:1e7});assert(observation.ok);
 const attacker=warm.s.planetaryWar.formations.find(r=>r.theaterId===SOURCE&&r.status==='active'&&r.arrivesAt===null);assert(attacker);assert(planetaryHumanOperation(warm.s,attacker.id,'interdict',{observationId:observation.observationId},warm.api).ok);
 return {state:structuredClone(warm.s),formationId:formation.id,source:SOURCE,api:warm.api,arrivalAt:formation.arrivesAt,linkId:link.linkId,attackerId:attacker.id};
}
export function departureStrategyBranch(input){
 const s=structuredClone(input.state),api={...input.api,planetaryCognitionAttention:()=>({externalFactors:Object.fromEntries(planetaryAwakeningAttentionDemands(s).map(r=>[r.id,s._attention]))})};
 // The immutable authored bodies already own ample paid source work. Every
 // branch thereafter uses the native shared-work budget and quarter steps.
 const advance=seconds=>{for(let left=seconds;left>0;left-=.25){const dt=Math.min(.25,left);s.elapsed+=dt;planetaryMetabolismTick(s,{},dt,api);planetaryWarTick(s,dt,api);planetaryAwakeningTick(s,dt,api);}};
 return {s,api,advance,act:(action,p={})=>planetaryAwakeningAction(s,action,p,api)};
}
