import {createPlanetaryAwakeningHunt,planetaryAwakeningHuntAction,planetaryAwakeningHuntTick} from '../../../src/planetary-awakening-hunt.js';
// Authored owner-boundary checkpoint, never an earned campaign. No population,
// knowledge, construction or ending is awarded by this continuation.
export function departureScenario(provision='standard'){
 const ids=['af_congo','as_china','eu_atlantic','na_us','sa_amazon','oc_australia'];
 const s={elapsed:1000,planetaryMetabolism:{nodes:{}},planetaryAwakening:{stages:[{id:'predation',mode:'active',components:ids.map(theaterId=>({theaterId,targetKg:8e12,livingKg:8e12,workKg:16e12,startedAt:0,operatingFactor:1,status:'mature'}))}],pools:Object.fromEntries(ids.map(id=>[id,{fuelKg:2e11,fuelSpentKg:0,lostKg:0,workKg:16e12,workFuelKg:0,retiredWorkKg:0}])),hunt:createPlanetaryAwakeningHunt()}};
 for(const id of ids)s.planetaryMetabolism.nodes[id]={theaterId:id,operatingFactor:1,fuelKg:1e12,roles:{synapse:1e10},fuelSpentKg:0};
 s.planetaryAwakening.hunt.observed=true;s.planetaryAwakening.hunt.observedAt=1000;
 const api={planetaryAwakeningHuntOrganFactor:()=>1,planetaryCognitionAttention:()=>({externalFactors:Object.fromEntries(ids.map(id=>['awakening:hunt:'+id,1]))}),takePlanetaryConstructionCapacity:(s,id,request)=>{const b=s.planetaryMetabolism.nodes[id],amountKg=Math.min(request,b.fuelKg/.008);b.fuelKg-=amountKg*.008;b.fuelSpentKg+=amountKg*.008;return {amountKg};}};
 const act=(action,p={})=>planetaryAwakeningHuntAction(s,action,p,api);
 const advance=seconds=>{for(let elapsed=0;elapsed<seconds;elapsed+=.25){s.elapsed+=.25;planetaryAwakeningHuntTick(s,.25,api);}};
 return {s,api,act,advance,launch:()=>act('planetary-awakening-hunt',{tactic:'envelop',provision,confirm:true})};
}
