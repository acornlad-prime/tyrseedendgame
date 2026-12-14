import test from 'node:test';
import assert from 'node:assert/strict';
import {createHungerIncorporation,hungerIncorporationAction,hungerIncorporationTick,hungerIncorporationBiomassDemand,hungerIncorporationCommunityExitQuote,hungerIncorporationCommunityExit,hungerIncorporationCommunityResistance,restoreHungerIncorporation} from '../src/hunger-incorporation.js';
import {createHumanAgendas,observeHumanAgendas,restoreHumanAgendas,humanAgendasAction,humanAgendasTick,humanAgendaObserver} from '../src/human-agendas.js';
import {transferCivicPopulation} from '../src/institutions.js';
import {hungerWork} from '../src/hunger.js';
const recorder=(s,e)=>{s.lifeAccount.receipts.push(structuredClone(e));return {ok:true};};
const api={recordLifeAccountOutcome:recorder,humanAgendaObserver,transferPopulation:transferCivicPopulation};
function fixture(){
 const site=(id,neighbors)=>({id,name:id,population:100,industry:20,biomass:1000,health:1,discovered:true,owned:true,owner:'cities',administration:'negotiated',organs:{cortex:1,feeder:1},neighbors,act:2});
 const s={elapsed:0,selectedSite:'city',sites:[site('city',['garden']),site('garden',['city'])],stats:{spent:0,gathered:0,lost:0},totalGathered:0,campaign:{act:2,daughters:[],factions:{cities:{biomass:1000,spent:0,earned:0,relation:50,treaty:true,knownSites:[]}},city:{population:0}},governance:{agreements:[{kind:'access',status:'active',participants:['player','cities'],siteIds:['city','garden']}]},forces:{serial:1,groups:[],occupations:[],operations:[]},institutions:{projects:[{id:'institution-1',siteId:'garden',actorId:'cities',kind:'civic_utilities',status:'active',arrears:0,uptime:1,upkeepPaid:1,paid:{institution:120}}]},settlements:{cohorts:[],programs:[]},evolutionSociety:{households:[]},hungerSovereignty:{strategy:'conversion',government:'unified'},lifeAccount:{receipts:[],domainLosses:[]},hungerMinds:{people:[],jobs:[]},hungerResponse:{reports:[],convoys:[]},hungerSwarm:{jobs:[]},hungerDomains:{jobs:[]},discoveries:['language']};
 s.hungerIncorporation=createHungerIncorporation(s);return s;
}
function tick(s,dt){s.elapsed+=dt;hungerIncorporationTick(s,{siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{service:1,maintenanceFactor:1,hungerIncorporationUpkeep:hungerIncorporationBiomassDemand(s,t)}])),hungerRates:Object.fromEntries(s.hungerIncorporation.jobs.map(j=>[j.id,{rate:1}]))},dt,api);}
function forced(s){s.forces.occupations.push({siteId:'city',actorId:'player',previousOwner:'cities',resistance:20,establishedAt:0});assert(hungerIncorporationAction(s,'life-incorporation-incorporate',{siteId:'city',mode:'forced',count:10,confirm:true},api).ok);tick(s,90);return s.hungerIncorporation.batches[0];}
test('civic rescue spends its native treasury and moves one exact living cohort without player work',()=>{
 const s=fixture(),b=forced(s),before=structuredClone(s);assert.match(hungerIncorporationCommunityExitQuote(s,{batchId:b.id,targetId:'garden'},api).reason,/guards/);assert.deepEqual(s,before);
 const resistance=hungerIncorporationCommunityResistance(s,{batchId:b.id});assert.equal(resistance.resistanceAdded,5);assert.equal(resistance.nativeId,`${b.id}:resistance`);assert.equal(s.forces.occupations[0].resistance,40);assert.equal(hungerIncorporationCommunityResistance(s,{batchId:b.id}).ok,false);
 s.forces.occupations=[];const player=s.sites[0].biomass,spent=s.stats.spent,bank=s.campaign.factions.cities.biomass;
 const q=hungerIncorporationCommunityExit(s,{batchId:b.id,targetId:'garden'},api);assert(q.ok,q.message);assert.equal(q.payerId,'cities');assert.equal(s.campaign.factions.cities.biomass,bank-80);assert.equal(s.stats.spent,spent);assert.equal(s.sites[0].biomass,player);assert(!hungerWork(s).some(j=>j.id===q.jobId));
 assert.deepEqual(restoreHungerIncorporation(structuredClone(s.hungerIncorporation),s),s.hungerIncorporation);tick(s,40);
 assert.equal(s.sites[0].population,90);assert.equal(s.sites[1].population,110);assert.equal(s.hungerIncorporation.batches[0].siteId,'garden');assert.equal(s.hungerIncorporation.batches[0].coercive,false);assert.equal(s.lifeAccount.receipts.at(-1).sourceId,q.jobId);assert.equal(s.lifeAccount.receipts.at(-1).outcome,'evacuated');
 assert.deepEqual(restoreHungerIncorporation(structuredClone(s.hungerIncorporation),s),s.hungerIncorporation);
 const forged=structuredClone(s.hungerIncorporation);forged.jobs.at(-1).civicRescue.actorId='unknown';assert.throws(()=>restoreHungerIncorporation(forged,s));
});
test('new paid deployments fund observed human evacuation without adding casualties or retroactive evidence',()=>{
 const s=fixture();s.earthPolitics={createdAt:0,operationBaselineSerial:1};s.humanAgendas=createHumanAgendas(s);s.elapsed=1;
 const o={id:'o2',actorId:'player',kind:'secure',sourceId:'garden',targetId:'city',initialSupport:40,initialCapital:100,startedAt:1,status:'moving'};s.forces.serial=2;s.forces.operations.push(o);observeHumanAgendas(s,api);
 const e=s.humanAgendas.evidence[0];assert.equal(e.kind,'military-threat');assert.equal(e.people,0);assert.equal(e.source.id,o.id);const bank=s.campaign.factions.cities.biomass;
 const result=humanAgendasAction(s,'life-human-plan-start',{actorId:'cities',siteId:'city',sourceId:'city',targetId:'garden',evidenceId:e.id,kind:'evacuate'},api);assert(result.ok,result.message);assert.equal(s.campaign.factions.cities.biomass,bank-90);
 s.forces.operations[0].status='withdrawn';s.elapsed+=120;humanAgendasTick(s,{},120,api);assert.equal(s.sites[0].population,0);assert.equal(s.sites[1].population,200);assert.equal(s.lifeAccount.receipts.length,0);assert.deepEqual(restoreHumanAgendas(structuredClone(s.humanAgendas),s,api),s.humanAgendas);
 const forged=structuredClone(s.humanAgendas);forged.evidence[0].source.id='o999';assert.throws(()=>restoreHumanAgendas(forged,s,api));
 const old=fixture();old.forces.operations=[o];old.forces.serial=2;old.elapsed=1;old.earthPolitics={createdAt:1,operationBaselineSerial:2};old.humanAgendas=createHumanAgendas(old);observeHumanAgendas(old,api);assert.equal(old.humanAgendas.evidence.length,0);
});
test('forced incorporation preserves the actual occupied civic origin without inventing a new owner',()=>{
 const s=fixture();s.sites[0].owner=null;s.forces.occupations=[{siteId:'city',actorId:'player',previousOwner:'cities',resistance:20,establishedAt:0}];s.forces.operations=[{id:'o1',actorId:'player',kind:'secure',targetId:'city',status:'won',startedAt:0,civicCapture:{previousOwner:'cities',at:0}}];
 assert(hungerIncorporationAction(s,'life-incorporation-incorporate',{siteId:'city',mode:'forced',count:10,confirm:true},api).ok);tick(s,90);assert.equal(s.hungerIncorporation.batches[0].civicId,'cities');assert.equal(s.sites[0].owner,null);assert.deepEqual(restoreHungerIncorporation(structuredClone(s.hungerIncorporation),s),s.hungerIncorporation);
 const forged=structuredClone(s.hungerIncorporation);forged.jobs[0].civicOrigin.operationId='o999';assert.throws(()=>restoreHungerIncorporation(forged,s));
});
