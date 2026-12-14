/** Authored native-owner functional segment, not an earned campaign or pacing run.
 * Starting workers, workshops, tissue and materiel are explicit fixture inputs.
 * All formations, preparation, support, movement and combat then pay native costs.
 */
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import * as forces from '../src/forces.js';
import * as conflict from '../src/living-conflict.js';
import * as theaters from '../src/campaign-theaters.js';
import {paidGroup} from '../tests/helpers/force-fixtures.js';
import {observedHumanResponse} from '../src/campaign-strategy.js';
import {humanFrontBudget,humanFrontRecruitReason} from '../src/sustainable-human-front.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
export function runHumanInterdiction({defenders=2,verifyReturn=false}={}){
 const s=createGame('hollow',{initializeMicrobial:false});s.event=null;s.campaign.act=4;s.elapsed=1;s.discoveries.push('sovereignty','planetary_metabolism');s.campaign.policies.authority='rule';
 for(const t of s.sites)t.discovered=true;
 for(const id of ['hollow','quarry'])Object.assign(at(s,id),{owned:true,owner:null,biomass:100000,health:1,ruined:false});
 for(const id of ['city','marsh'])Object.assign(at(s,id),{owned:false,owner:'cities',population:8000,industry:24,health:1,ruined:false});
 const source=at(s,'city'),target=at(s,'quarry'),bank=s.campaign.factions.cities;bank.biomass=2400;bank.relation=-70;bank.treaty=false;
 target.organs.conduit=1;target.organCosts.conduit=[35];target.biomass-=35;s.stats.spent+=35;
 const defender=paidGroup(s,'warden',target.id,{fundingSiteId:target.id,count:defenders,biomass:500});
 // Actual exterior civic witnesses see both endpoints. The event is an authored
 // receipt, not fabricated by the response owner or an unobserved anatomy grant.
 s.humanAgendas.evidence.push({id:'authored-harm-1',actorId:'cities',siteId:target.id,witnessId:source.id,kind:'ecological',people:0,amount:.3,occurredAt:1,observedAt:1});
 const api={note(){},attention:()=>100,usedAttention:()=>0,militaryStrategy:()=>null,authorityReason:()=>'',frontierSpaceReason:()=>'',livingConflictTargetVisible:()=>true,livingConflictObjectiveReason:()=>'',validateOperation:forces.validateOperation,launchOperation:forces.launchOperation,recruit:forces.recruitForActor,
  livingConflictOperationReason:conflict.livingConflictOperationReason,livingConflictResolveOperation:conflict.livingConflictResolveOperation,
  livingConflictStandingGuardReason:(s,p)=>forces.livingConflictStandingGuardReason(s,p,api),livingConflictReleaseStandingGuard:(s,p)=>forces.livingConflictReleaseStandingGuard(s,p,api),
  livingConflictWithdrawOperation:(s,o,j,r)=>forces.withdrawLivingConflictOperation(s,o,j,r,api)};
 conflict.observeLivingConflict(s,api);
 const observation=s.livingConflict.observations.filter(e=>e.actorId==='cities'&&e.siteId===target.id).at(-1);assert.ok(observation.connections.some(c=>c.toId==='hollow'));
 const response=observedHumanResponse(observation,'interdict','cities');
 if(response.overwhelming){const before=bank.biomass,r=conflict.livingConflictPrepareHuman(s,{actorId:'cities',kind:'interdict',observationId:observation.id,sourceId:source.id},api);assert.equal(r.ok,false);assert.equal(bank.biomass,before);return {defenders,declined:true,reason:r.message,paid:0};}
 const before=bank.biomass;
 for(let n=0;n<response.desiredBodies;n++)assert.ok(forces.recruitForActor(s,'cities',source,'warden',api),'each human body must be separately paid');
 const r=conflict.livingConflictPrepareHuman(s,{actorId:'cities',kind:'interdict',observationId:observation.id,sourceId:source.id},api);assert.ok(r.ok,r.message);
 s.campaignTheaters=theaters.createCampaignTheaters(s);
 const front=theaters.campaignTheatersAction(s,'campaign-theater-create',{name:'Supplied spreading front',scale:'regional',sourceId:'quarry',targetId:'quarry',supplySiteIds:['hollow','quarry']},api);assert.ok(front.ok,front.message);
 const healthy=theaters.campaignTheatersAction(s,'campaign-theater-create',{name:'Independent home front',scale:'regional',sourceId:'hollow',targetId:'hollow'},api);assert.ok(healthy.ok,healthy.message);
 const order=theaters.campaignTheatersAction(s,'campaign-order-start',{frontId:front.frontId,kind:'operation',payload:{kind:'defend',groupIds:[defender.id],support:500},budgetKg:500,reserveKg:100,maxSeconds:1000,supplyGraceSeconds:5,confirm:true},api);assert.ok(order.ok,order.message);
 const paidStock=target.biomass,people=s.sites.map(t=>t.population),forecast={operationAttentionAvailable:100,siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{maintenanceFactor:1}]))};
 let elapsed=0;
 for(;elapsed<600&&!s.livingConflict.cuts.some(c=>c.status==='severed');elapsed+=.25){s.elapsed+=.25;forces.forcesTick(s,forecast,.25,api);conflict.livingConflictTick(s,forecast,.25,api);}
 const objective=s.livingConflict.objectives.find(j=>j.adaptationId===r.planId),op=s.forces.operations.find(o=>o.id===objective?.operationIds[0]);
 assert.ok(s.livingConflict.cuts.some(c=>c.fromId==='quarry'&&c.toId==='hollow'&&c.status==='severed'),JSON.stringify({elapsed,response,objective,op,plans:s.livingConflict.plans}));
 for(let i=0;i<24;i++){s.elapsed+=.25;theaters.campaignTheatersTick(s,forecast,.25,api);}
 const f=s.campaignTheaters.theaters.flatMap(t=>t.fronts).find(f=>f.id===front.frontId),other=s.campaignTheaters.theaters.flatMap(t=>t.fronts).find(f=>f.id===healthy.frontId),o=s.campaignTheaters.orders[0];
 assert.equal(f.status,'isolated');assert.equal(other.status,'active');assert.equal(o.status,'paused');assert.ok(['withdrawn','lost'].includes(s.forces.operations.find(p=>p.id===o.receipts[0].id).status));assert.ok(target.biomass>=paidStock,'interdiction cannot magically erase or recreate the supplied mass');assert.deepEqual(s.sites.map(t=>t.population),people);
 assert.ok(bank.biomass>=humanFrontBudget(s,'cities').reserve);assert.ok(op.support<op.initialSupport);assert.ok(defender.capital.length<defenders,'native defenders must actually lose bodies in fighting, not a launched-flag assertion');
 let returnProof=null;
 if(verifyReturn){
  const survivors=op.groupIds.map(id=>s.forces.groups.find(g=>g.id===id)).filter(Boolean),capital=survivors.reduce((n,g)=>n+g.capital.reduce((a,b)=>a+b,0),0),carried=survivors.reduce((n,g)=>n+g.biomass,0),reserve=bank.biomass;
  assert.ok(survivors.length&&survivors.every(g=>g.location.kind==='travel'&&g.location.to===source.id),'successful sabotage must use the existing physical return path');
  const capacityProbe=structuredClone(s),probeSource=at(capacityProbe,source.id);probeSource.population=survivors.length**2*25;probeSource.industry=survivors.length;
  assert.match(humanFrontRecruitReason(capacityProbe,'cities',probeSource,70),/workforce/,'returning survivors still occupy their supporting source capacity');
  let returnSeconds=0;for(;returnSeconds<120&&survivors.some(g=>g.location.kind!=='site'||g.location.siteId!==source.id);returnSeconds+=.25){s.elapsed+=.25;forces.forcesTick(s,forecast,.25,api);conflict.livingConflictTick(s,forecast,.25,api);}
  assert.ok(returnSeconds>0&&returnSeconds<120);assert.ok(survivors.every(g=>s.forces.groups.includes(g)&&g.location.siteId===source.id));assert.equal(survivors.reduce((n,g)=>n+g.capital.reduce((a,b)=>a+b,0),0),capital);assert.ok(survivors.reduce((n,g)=>n+g.biomass,0)<carried);assert.ok(bank.biomass<=reserve,'unused supply stays with bodies, not a treasury teleport refund');
  returnProof={seconds:returnSeconds,survivingBodies:survivors.reduce((n,g)=>n+g.capital.length,0),survivingCapitalKg:capital,capacityGuard:true,carriedSupplyConsumed:true,treasuryRefund:0};
 }
 const result={scope:'Authored native combat and supply-route segment; not full-engine pacing',nativeStep:.25,nativeSeconds:elapsed,defenders,paidHumanBodies:response.desiredBodies,humanSpent:bank.spent,humanReserve:bank.biomass,remainingPlayerReserveKg:target.biomass,operationSupport:op.initialSupport,operationSupportRemaining:op.support,humanLossKg:op.losses,playerDefenderLossKg:(defenders-defender.capital.length)*70,returnProof,routeCut:true,dependentFront:f.status,dependentOrder:o.status,independentFront:other.status,populationChanged:false};
 return result;
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1])console.log(JSON.stringify({weakJunction:runHumanInterdiction({verifyReturn:process.argv.includes('--verify-return')}),defendedCounterfactual:runHumanInterdiction({defenders:8})},null,2));
