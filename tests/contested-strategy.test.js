import test from 'node:test';
import assert from 'node:assert/strict';
import * as forces from '../src/forces.js';
import { dominionAction, dominionTick } from '../src/dominion.js';
import { campaignAction } from '../src/campaign.js';
import { preparedContestedStrategyScenario } from './helpers/contested-strategy-fixtures.js';
import { createContestedStrategy, contestedStrategyAction as action, contestedStrategyActionQuote as quote, contestedStrategyTick as tick, contestedStrategyView as view, restoreContestedStrategy as restore, contestedStrategyHeldMaterial as held, contestedStrategyEffects as effects, contestedStrategyGuard as guard, contestedStrategyOperationReason as operationReason, contestedStrategyAccessReason as access, contestedStrategyNativeCompleted } from '../src/contested-strategy.js';
const at = (s,id) => s.sites.find(t => t.id === id), clone = structuredClone;
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-6,`${a} != ${b}`);
const api = {attention:()=>100,usedAttention:s=>forces.forcesAttention(s),home:s=>at(s,'hollow'),projectReason:()=>'',note:()=>{},nativeTargetVisible:()=>true,
  contestedStrategyDischarge:forces.contestedStrategyDischarge,contestedStrategyNativeCompleted,reserveForceGroups:forces.reserveForceGroups,releaseForceGroups:forces.releaseForceGroups,reservedForceStatus:forces.reservedForceStatus,
  command(s,a,p) { return a.startsWith('dominion-') ? dominionAction(s,a,p,api) : campaignAction(s,a,p,api); }
};
const forecast = s => ({operationAttentionAvailable:100,siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{maintenanceFactor:1,service:1}]))});
function advance(s,n,{native=true,custom=api,termsRate=1,termsReason=''}={}) { for(let i=0;i<n;i++){s.elapsed+=.25;const f=forecast(s); if(native){forces.forcesTick(s,f,.25,custom);f.dominionRates=Object.fromEntries(s.dominion.jobs.map(j=>[j.id,{rate:termsRate,reason:termsReason}]));dominionTick(s,f,.25,custom);}tick(s,f,.25,custom);} }
const roundTrip = s => assert.deepEqual(restore(clone(s.contestedStrategy),s),s.contestedStrategy);
const material = s => s.sites.reduce((n,t)=>n+t.biomass,0)+s.forces.groups.filter(g=>g.actorId==='player').reduce((n,g)=>n+g.capital.reduce((a,b)=>a+b,0)+g.biomass,0)+s.forces.operations.filter(o=>o.actorId==='player').reduce((n,o)=>n+o.support,0)+held(s);

test('pure plan/view disclose paid staging and real limits without reserving or charging',()=>{
 const {s,plan}=preparedContestedStrategyScenario(),before=clone(s);assert.equal(quote(s,'contested-strategy-plan',plan,api).ok,true);view(s,api);assert.deepEqual(s,before);
 const q=quote(s,'contested-strategy-plan',{...plan,budget:Infinity},api);assert.equal(q.ok,false);assert.equal(quote(s,'contested-strategy-plan',{...plan,groupIds:'g1'},api).ok,false);assert.deepEqual(s,before);
});
test('staging reserves once, holds conserved supply, denies duplicate order and refunds only its source',()=>{
 const {s,plan}=preparedContestedStrategyScenario(),start=material(s),source=at(s,'quarry').biomass,paid=s.stats.spent;
 const r=action(s,'contested-strategy-plan',plan,api);assert.equal(r.ok,true,r.message);near(at(s,'quarry').biomass,source-140);near(held(s),128);near(s.stats.spent-paid,12);near(start-material(s),12);roundTrip(s);
 const committed=clone(s);assert.equal(action(s,'contested-strategy-plan',plan,api).ok,false);assert.deepEqual(s,committed);
 assert.equal(action(s,'contested-strategy-withdraw',{id:r.id},api).ok,true);near(held(s),0);near(at(s,'quarry').biomass,source-12);assert.equal(s.forces.reservations.length,0);advance(s,1,{native:false});assert.equal(s.contestedStrategy.operations[0].status,'withdrawn');roundTrip(s);
});
test('one order automatically approaches, secures real authority, holds and preserves survivors',()=>{
 const {s,plan}=preparedContestedStrategyScenario();for(const f of Object.values(s.campaign.factions))f.biomass=0;
 const civilians=at(s,'city').population,life=clone(s.lifeAccount);assert.equal(action(s,'contested-strategy-plan',plan,api).ok,true);
 advance(s,79);assert.equal(s.contestedStrategy.operations[0].status,'staging');advance(s,1);let j=s.contestedStrategy.operations[0];assert.equal(j.status,'approach');assert.equal(held(s),0);assert.equal(s.forces.reservations.length,0);assert.ok(j.operationId);roundTrip(s);
 advance(s,1500);j=s.contestedStrategy.operations[0];assert.equal(j.status,'completed',j.reason);assert.equal(at(s,'city').owned,true);assert.ok(s.forces.occupations.some(o=>o.siteId==='city'&&o.actorId==='player'));assert.equal(at(s,'city').population,civilians);assert.deepEqual(s.lifeAccount,life);assert.ok(s.forces.groups.some(g=>g.id===plan.groupIds[0]));roundTrip(s);
});
test('reserve/readiness failures end the plan without replacing bodies, and duplicate ticks cannot spend',()=>{
 const {s,plan}=preparedContestedStrategyScenario();action(s,'contested-strategy-plan',plan,api);advance(s,1,{native:false});const before=clone(s);tick(s,forecast(s),.25,api);assert.deepEqual(s,before);
 s.forces.groups.find(g=>g.id===plan.groupIds[0]).readiness=.2;advance(s,1,{native:false});assert.equal(s.contestedStrategy.operations[0].status,'recovery');assert.equal(s.forces.groups.length,before.forces.groups.length);assert.equal(held(s),0);roundTrip(s);
});
test('source loss accounts for staged supply once rather than teleporting a refund',()=>{
 const {s,plan}=preparedContestedStrategyScenario();action(s,'contested-strategy-plan',plan,api);const home=at(s,'hollow').biomass,lost=s.stats.lost;at(s,'quarry').owned=false;advance(s,1,{native:false});near(s.stats.lost-lost,128);near(at(s,'hollow').biomass,home);near(held(s),0);advance(s,1,{native:false});near(s.stats.lost-lost,128);roundTrip(s);
});
test('ended life freezes actions and ticks; neutral legacy restore creates no retrospective work',()=>{
 const {s,plan}=preparedContestedStrategyScenario();s.elapsed=200;const neutral=createContestedStrategy(s);assert.equal(neutral.createdAt,200);assert.equal(neutral.operations.length,0);assert.deepEqual(restore(undefined,s,true),neutral);assert.throws(()=>restore(undefined,s));
 action(s,'contested-strategy-plan',plan,api);s.ending={id:'test'};const before=clone(s);assert.equal(action(s,'contested-strategy-withdraw',{id:s.contestedStrategy.operations[0].id},api).ok,false);tick(s,forecast(s),30,api);assert.deepEqual(s,before);
});
function settlementFixture(){
 const {s}=preparedContestedStrategyScenario();s.elapsed=20;s.contestedStrategy=createContestedStrategy(s);
 for(const [i,siteId] of ['city','foundry'].entries()){
  const t=at(s,siteId),actorId=t.owner;s.campaign.factions[actorId].relation=20;s.campaign.factions[actorId].biomass=300;s.campaign.factions[actorId].spent=0;s.campaign.factions[actorId].treaty=true;
  s.governance.agreements.push({id:`fixture-access-${i}`,kind:'access',status:'active',participants:['player',actorId],siteIds:[siteId],rights:{access:true,transit:true}});
  s.humanAgendas.contracts.push({id:`fixture-inspection-${i}`,actorId,siteId,status:'cooperating',reason:'',lastInspectedAt:s.elapsed,openedAt:0});
  s.institutions.projects.push({id:`fixture-service-${i}`,actorId,siteId,kind:i?'alternative_factory':'civic_utilities',status:'active',uptime:10,reason:''});
 }
 const p={sourceId:'quarry',siteIds:['city','foundry'],actorIds:['cities','combine']};return{s,p};
}
function ratified(){const {s,p}=settlementFixture();const r=action(s,'contested-strategy-propose',p,api);assert.equal(r.ok,true,r.message);assert.equal(action(s,'contested-strategy-ratify',{id:r.id},api).ok,false);assert.equal(action(s,'contested-strategy-counteroffer',{id:r.id},api).ok,true);const result=action(s,'contested-strategy-ratify',{id:r.id},api);assert.equal(result.ok,true,result.message);return{s,a:s.contestedStrategy.settlements[0]};}
function maintainInspections(s){for(const c of s.humanAgendas.contracts)c.lastInspectedAt=s.elapsed;}
test('multiple real actors counteroffer and ratify exact paid proof; no treasury or army is minted',()=>{
 const {s,p}=settlementFixture(),start=at(s,'quarry').biomass,city=s.campaign.factions.cities.biomass,combine=s.campaign.factions.combine.biomass,groups=clone(s.forces.groups),before=clone(s);
 quote(s,'contested-strategy-propose',p,api);view(s,api);assert.deepEqual(s,before);
 const r=action(s,'contested-strategy-propose',p,api);assert.equal(r.ok,true);assert.equal(s.contestedStrategy.settlements[0].replies[0].response,'counteroffer');near(start-at(s,'quarry').biomass,12);roundTrip(s);
 assert.equal(action(s,'contested-strategy-counteroffer',{id:r.id},api).ok,true);assert.equal(action(s,'contested-strategy-ratify',{id:r.id},api).ok,true);near(start-at(s,'quarry').biomass,60);near(city-s.campaign.factions.cities.biomass,6);near(combine-s.campaign.factions.combine.biomass,6);assert.deepEqual(s.forces.groups,groups);roundTrip(s);
 const after=clone(s);assert.equal(action(s,'contested-strategy-ratify',{id:r.id},api).ok,false);assert.deepEqual(s,after);
});
test('every clause has a concrete consumer: extraction, protected people, military, exact access, inspection and service',()=>{
 const {s,a}=ratified();near(effects(s,'city').extractionMultiplier,.35);assert.ok(guard(s,'dominion-consume',{siteId:'city'}));assert.ok(guard(s,'policy-feed',{id:'consume'}));assert.ok(guard(s,'life-hunger-marine-convert',{siteId:'city'}));assert.ok(guard(s,'dominion-terms',{siteId:'city',terms:{extraction:65}}));
 assert.ok(operationReason(s,{actorId:'combine',kind:'secure',siteId:'city'}));assert.ok(operationReason(s,{actorId:'player',kind:'defend',siteId:'city',groupIds:s.forces.groups.map(g=>g.id)}));assert.equal(guard(s,'institution-sponsor',{id:'civic_utilities',siteId:'city'}),'');assert.equal(access(s,{actorId:'player',siteId:'city',purpose:'care'}),'');
 s.governance.agreements[0].status='breached';s.humanAgendas.contracts[0].status='breached';s.institutions.projects[0].status='suspended';s.elapsed+=.25;maintainInspections(s);tick(s,forecast(s),.25,api);
 assert.equal(a.status,'partial-breach');for(const type of ['transit','inspection','funded-service'])assert.equal(a.clauses.find(c=>c.actorId==='cities'&&c.type===type).status,'breached');assert.equal(a.clauses.find(c=>c.actorId==='combine'&&c.type==='transit').status,'active');roundTrip(s);
});
test('partial breach waits notice, suspends only affected commercial work, and paid remedy preserves conduct',()=>{
 const {s,a}=ratified(),serviceClause=a.clauses.find(c=>c.type==='funded-service'&&c.actorId==='cities'),evidence=clone(s.humanAgendas.evidence);s.institutions.projects[0].status='suspended';s.elapsed+=.25;maintainInspections(s);tick(s,forecast(s),.25,api);
 assert.equal(access(s,{siteId:'city',purpose:'trade'}),'');s.elapsed+=30;maintainInspections(s);tick(s,forecast(s),30,api);assert.ok(access(s,{siteId:'city',purpose:'trade'}));assert.equal(access(s,{siteId:'foundry',purpose:'production'}),'');assert.equal(access(s,{siteId:'city',purpose:'exit'}),'');
 assert.equal(action(s,'contested-strategy-remedy',{id:a.id,clauseId:serviceClause.id},api).ok,false);s.institutions.projects[0].status='active';const city=s.campaign.factions.cities.biomass,home=at(s,'hollow').biomass;
 const result=action(s,'contested-strategy-remedy',{id:a.id,clauseId:serviceClause.id},api);assert.equal(result.ok,true,result.message);near(s.campaign.factions.cities.biomass-city,60);near(home-at(s,'hollow').biomass,60);assert.equal(a.breaches.length,1);assert.equal(a.remedies.length,1);assert.deepEqual(s.humanAgendas.evidence,evidence);assert.equal(a.status,'active');roundTrip(s);
});
test('withdrawal requires explicit consequence confirmation and preserves protected exits throughout notice',()=>{
 const {s,a}=ratified();assert.equal(action(s,'contested-strategy-withdraw-settlement',{id:a.id},api).ok,false);assert.equal(action(s,'contested-strategy-withdraw-settlement',{id:a.id,confirm:true},api).ok,true);assert.ok(guard(s,'dominion-consume',{siteId:'city'}));assert.equal(access(s,{siteId:'city',purpose:'exit'}),'');s.elapsed+=29;maintainInspections(s);tick(s,forecast(s),29,api);assert.equal(a.status,'withdrawing');s.elapsed++;maintainInspections(s);tick(s,forecast(s),1,api);assert.equal(a.status,'withdrawn');assert.equal(guard(s,'dominion-consume',{siteId:'city'}),'');roundTrip(s);
});
test('strict restoration rejects forged material, references, actors, proof, clocks and unknown fields',()=>{
 const {s,plan}=preparedContestedStrategyScenario();action(s,'contested-strategy-plan',plan,api);roundTrip(s);
 for(const corrupt of [m=>m.extra=true,m=>m.lastTickAt=Infinity,m=>m.operations[0].escrowSupport++,m=>m.operations[0].reservationId='q999',m=>m.operations[0].success=true,m=>{m.operations[0].success=true;m.operations[0].holdProgress=m.operations[0].holdSeconds;},m=>m.operations.push(clone(m.operations[0]))]){const raw=clone(s.contestedStrategy);corrupt(raw);assert.throws(()=>restore(raw,s));}
 const {s:t}=ratified();for(const corrupt of [m=>m.settlements[0].civicPaid.cities=0,m=>m.settlements[0].clauses[0].referenceId='missing',m=>m.settlements[0].participants.push('mother'),m=>m.settlements[0].ratifiedAt=1e10,m=>m.settlements[0].clauses[0].status='breached']){const raw=clone(t.contestedStrategy);corrupt(raw);assert.throws(()=>restore(raw,t));}
});

 test('tribute carries its terms funding with the victors, completes native work and cannot unload twice',()=>{
 const {s,plan}=preparedContestedStrategyScenario();for(const f of Object.values(s.campaign.factions))f.biomass=0;assert.equal(at(s,'city').biomass,0);
 const payload={...plan,objective:'tribute',budget:180};const r=action(s,'contested-strategy-plan',payload,api);assert.equal(r.ok,true,r.message);advance(s,1800);
 const j=s.contestedStrategy.operations[0];assert.equal(j.status,'completed',j.reason);assert.equal(j.termsDelivered,30);assert.equal(j.termsPaid,30);assert.ok(j.termsCompletedAt!==null);assert.equal(s.dominion.regions.city.extraction,35);
 const before=clone(s);assert.equal(forces.contestedStrategyDischarge(s,{planId:j.id,operationId:j.operationId,amount:30}).ok,false);assert.deepEqual(s,before);roundTrip(s);
 });

test('pre-delivery checkpoint restores only a missing neutral cargo receipt without mutating the save',()=>{
 const {s,plan}=preparedContestedStrategyScenario();assert.equal(action(s,'contested-strategy-plan',plan,api).ok,true);
 const raw=clone(s.contestedStrategy);delete raw.operations[0].termsDelivered;const before=clone(raw);
 assert.deepEqual(restore(raw,s),s.contestedStrategy);assert.deepEqual(raw,before);
 const paid=clone(raw);paid.operations[0].termsPaid=30;assert.throws(()=>restore(paid,s));
 const unknown=clone(raw);unknown.operations[0].unexpected=0;assert.throws(()=>restore(unknown,s));
 const missing=clone(raw);delete missing.operations[0].termsPaid;assert.throws(()=>restore(missing,s));
});

test('tribute discloses destination power and shows the paid terms blocker instead of a completed battle bar',()=>{
 const {s,plan}=preparedContestedStrategyScenario();for(const f of Object.values(s.campaign.factions))f.biomass=0;
 const payload={...plan,objective:'tribute',budget:240};const q=quote(s,'contested-strategy-plan',payload,api);assert.match(q.costLabel,/destination must power/);assert.equal(q.prerequisite.siteId,'city');assert.equal(action(s,'contested-strategy-plan',payload,api).ok,true);
 for(let i=0;i<1400&&!s.contestedStrategy.operations[0].termsJobId;i++)advance(s,1,{termsRate:0,termsReason:'Government work limited by local energy'});
 const j=s.contestedStrategy.operations[0];assert.ok(j.termsJobId,j.reason);advance(s,8,{termsRate:0,termsReason:'Government work limited by local energy'});assert.equal(j.termsCompletedAt,null);assert.match(j.reason,/limited by local energy/);
 const projected=view(s,api).operations.find(x=>x.id===j.id);assert.equal(projected.progress,0);assert.equal(projected.duration,45);assert.equal(projected.prerequisite.siteId,'city');roundTrip(s);
});

test('a later native formation loss preserves original commitments without breaking historical restore',()=>{
 const {s,plan}=preparedContestedStrategyScenario();for(const f of Object.values(s.campaign.factions))f.biomass=0;
 assert.equal(action(s,'contested-strategy-plan',plan,api).ok,true);advance(s,1600);const j=s.contestedStrategy.operations[0];assert.equal(j.status,'completed',j.reason);
 const civilians=at(s,'city').population,original=[...j.groupIds];forces.loseSiteGroups(s,'city',api);assert.equal(s.forces.groups.some(g=>original.includes(g.id)),false);assert.deepEqual(j.groupIds,original);assert.equal(s.forces.operations.find(o=>o.id===j.operationId).groupIds.length,0);assert.equal(at(s,'city').population,civilians);roundTrip(s);
});

test('completed native feeding no longer blocks protection while live work and captives do',()=>{const {s,a}=ratified();s.hungerSwarm={jobs:[{id:'sw1',siteId:'city',kind:'harvest',status:'complete'}]};advance(s,1,{native:false});const c=a.clauses.find(x=>x.type==='protected-people'&&x.siteId==='city');assert.equal(c.status,'active');s.hungerSwarm.jobs[0].status='building';advance(s,1,{native:false});assert.match(c.reason,/committed destructive work/);const other=ratified();other.s.swarmRaids={records:[{id:'sr1',targetId:'city',remaining:1,status:'held'}]};advance(other.s,1,{native:false});assert.match(other.a.clauses.find(x=>x.type==='protected-people'&&x.siteId==='city').reason,/living captives/);});
