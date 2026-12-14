import assert from 'node:assert/strict';
import {PLANETARY_THEATERS} from '../../src/planetary-theater-content.js';
import {createPlanetaryMetabolism,exportPlanetaryMetabolismQuote,exportPlanetaryMetabolismMaterial,takePlanetaryConstructionCapacity} from '../../src/planetary-metabolism.js';
import {planetaryAwakeningAction as act,planetaryAwakeningQuote as quote,planetaryAwakeningTick as tick,planetaryAwakeningProof as proof,planetaryAwakeningAttentionDemands as demands} from '../../src/planetary-awakening.js';

/** Authored unit/segment state, not an earned campaign checkpoint. Inputs are
 * deliberately abundant to isolate exact source debit, shared-work and recovery
 * rules. No identity outcome or existing terminal campaign is modified. */
export function fixture(){
 const s={elapsed:1000,planetaryInvasion:{startedAt:1000},planetaryMetabolism:createPlanetaryMetabolism({elapsed:1000}),planetarySubstrate:{exports:[]},_attention:1,_work:1e16,_worldReady:true,_links:true};
 for(const d of PLANETARY_THEATERS)s.planetaryMetabolism.nodes[d.id]={theaterId:d.id,roles:{assault:0,infiltration:0,feeding:1e13,freight:1e13,defense:0,synapse:1e13},fuelKg:1e18,reserveKg:1e18,operatingFactor:1,broods:[],expressions:{},reclaimOrder:null,commitment:'hold',fuelSpentKg:0};
 const api={exportPlanetaryMetabolismQuote,exportPlanetaryMetabolismMaterial,takePlanetaryConstructionCapacity,
  planetaryMetabolismOperationalArteries:()=>s._links?PLANETARY_THEATERS.slice(1).map((t,i)=>({fromId:PLANETARY_THEATERS[i].id,toId:t.id,operational:true})):[],
  planetaryCognitionAttention:()=>({externalFactors:Object.fromEntries(demands(s).map(r=>[r.id,s._attention]))}),
  planetaryAwakeningWorldProof:()=>({ready:s._worldReady,reason:s._worldReady?'':'Actual unresolved world owners remain.'}),
  planetarySubstrateExportQuote:(s,theaterId,p)=>({ok:true,theaterId,...p}),
  exportPlanetarySubstrate:(s,theaterId,p)=>{const receipt={id:p.receiptId,theaterId,mineralKg:p.mineralKg,waterKg:p.waterKg,purpose:p.purpose,at:s.elapsed,kind:'fixed-scaffold',scaffoldOrderId:`fixed:${theaterId}`,footprintKm2:2500,sourceScarKm2:2500};s.planetarySubstrate.exports.push(receipt);return {ok:true,receipt};},
 };
 const advance=(seconds,step=1)=>{for(let i=0;i<seconds;i+=step){const dt=Math.min(step,seconds-i);s.elapsed+=dt;s.planetaryMetabolism.work={at:s.elapsed,seconds:dt,byTheater:Object.fromEntries(PLANETARY_THEATERS.map(d=>[d.id,{freightKg:s._work*dt,synapseKg:s._work*dt}]))};tick(s,dt,api);}};
 return {s,api,advance};
}
export function resupply(f,seconds=3000){for(const [theaterId,p]of Object.entries(f.s.planetaryAwakening?.pools||{})){const mass=f.s.planetaryAwakening.stages.flatMap(r=>r.components).filter(c=>c.theaterId===theaterId).reduce((a,c)=>a+c.livingKg,0);assert(act(f.s,'planetary-awakening-resupply',{theaterId,amountKg:mass*.000008*seconds+1},f.api).ok);}}
export function buildAll(f,architecture='central'){
 for(const stageId of ['circulation','cortex','senses','predation']){
  resupply(f);const payload={stageId,architecture,confirm:true};const q=quote(f.s,'planetary-awakening-commit',payload,f.api);assert(q.ok,q.reason);assert(act(f.s,'planetary-awakening-commit',payload,f.api).ok);f.advance(181);
  assert(proof(f.s,f.api).stages.find(r=>r.id===stageId).complete,stageId);
 }
 resupply(f);
}

