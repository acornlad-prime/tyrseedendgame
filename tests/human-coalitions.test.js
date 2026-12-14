import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import {EARTH_LEGACY_CENSUS_PROFILE} from '../src/earth-setting.js';
import { createHumanCoalitions,humanCoalitionsTick,humanCoalitionsView,restoreHumanCoalitions,validateHumanCoalitionReceipts,humanCoalitionAllies,humanCoalitionAdmission,commitHumanCoalitionAdmission,humanCoalitionPassengerArrivalReason } from '../src/human-coalitions.js';
import { transferCivicPopulation, departHumanPassengers, arriveHumanPassengers, loseHumanPassengers, institutionResidentProject, institutionResidentProjectQuote } from '../src/institutions.js';
import { humanAgendasAction,humanAgendasActionReason,humanAgendasTick } from '../src/human-agendas.js';
import { createHumanCoalitionLogistics,humanCoalitionDispatchQuote,dispatchHumanCoalition,humanCoalitionLogisticsTick,humanCoalitionReceipt,humanPassengerTransport,restoreHumanCoalitionLogistics } from '../src/human-coalition-logistics.js';
import { quoteHungerDomainCivicAid,debitHungerDomainCivicAid,returnHungerDomainCivicAid,validateHungerDomainCivicAidLinks } from '../src/hunger-domains.js';
import { recordLifeAccountOutcome } from '../src/life-account.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
function setup(){const s=createGame('hollow',{earthCensusProfile:EARTH_LEGACY_CENSUS_PROFILE});s.campaign.act=4;s.humanAgendas.evidence=[];s.humanAgendas.serial=0;for(const t of s.sites)if(t.act!==5)t.discovered=true;for(const f of Object.values(s.campaign.factions)){f.biomass=1000;f.spent=0;f.earned=0;}s.humanCoalitions=createHumanCoalitions(s);return s;}
function evidence(s,{actorId='combine',siteId='foundry',kind='death',people=10,amount=0,source='same-loss'}={}){const e={id:`human-${++s.humanAgendas.serial}`,actorId,siteId,witnessId:actorId==='directorate'?'plateau':siteId,kind,people,amount,occurredAt:s.elapsed,observedAt:s.elapsed,source:{system:'life',id:source,event:'death'}};s.humanAgendas.evidence.push(e);return e;}
function tick(s,dt=30,api={}){s.elapsed+=dt;humanCoalitionsTick(s,{},dt,api);}
function native(s,api={}){return restoreHumanCoalitions(structuredClone(s.humanCoalitions),s,api);}
function refuge(s,id='plateau'){const p={id:`institution-${++s.institutions.serial}`,actorId:at(s,id).owner,siteId:id,kind:at(s,id).owner==='renewal'?'independent_habitat':at(s,id).owner==='cities'?'civic_utilities':'protected_refuge',status:'active',arrears:0,paid:{institution:160},joint:false,startedAt:s.elapsed};s.institutions.projects.push(p);s.campaign.factions[p.actorId].spent+=160;s.campaign.factions[p.actorId].biomass-=160;return p;}

test('migration baselines old events and body size never fabricates a coalition',()=>{const s=setup();evidence(s,{people:1000000});s.humanCoalitions=createHumanCoalitions(s);s.totalGathered=1e15;for(const t of s.sites)t.biomass=1e8;tick(s);assert.equal(s.humanCoalitions.coalitions.length,0);assert.deepEqual(native(s),s.humanCoalitions);});

test('fresh witnesses share an exact scoped warning and finite independent budgets',()=>{const s=setup();s.elapsed=1;evidence(s,{kind:'ecological',people:0,amount:.1});tick(s);const c=s.humanCoalitions.coalitions[0];assert.equal(c.stage,'alarm');assert.ok(c.members.length>=2);assert.equal(c.scopeSiteIds.includes('desert'),false);assert.equal(humanCoalitionAllies(s,'combine','directorate',{coalitionId:c.id,siteId:'plateau',purpose:'defend'}),false);assert.equal(s.humanCoalitions.contributions.every(r=>r.cost===8),true);assert.deepEqual(native(s),s.humanCoalitions);});

test('duplicate witnesses do not double counted deaths into existential escalation',()=>{const s=setup();s.elapsed=1;evidence(s,{people:60000});evidence(s,{actorId:'directorate',people:60000});tick(s);assert.equal(s.humanCoalitions.coalitions[0].stage,'refuge');s.elapsed+=1;evidence(s,{people:100001,source:'new-mass-loss'});tick(s);const c=s.humanCoalitions.coalitions[0];assert.equal(c.stage,'existential');assert.deepEqual(native(s),s.humanCoalitions);});

test('a paid host signs finite cross-authority admission without moving a person',()=>{const s=setup();s.elapsed=1;refuge(s);evidence(s);const before=at(s,'foundry').population+at(s,'plateau').population;tick(s);const c=s.humanCoalitions.coalitions[0],a=s.humanCoalitions.admissions.find(a=>a.sourceId==='foundry'&&a.targetId==='plateau');assert.ok(a);assert.equal(a.moved,0);assert.equal(at(s,'foundry').population+at(s,'plateau').population,before);const q=humanCoalitionAdmission(s,'combine','foundry','plateau',{admissionId:a.id});assert.equal(q.remainingPopulation,100000);assert.equal(commitHumanCoalitionAdmission(s,q,10,{nativeSystem:'human-agendas',nativeId:'invented'}),false);assert.equal(humanCoalitionAllies(s,'combine','directorate',{coalitionId:c.id,siteId:'plateau',purpose:'refuge'}),true);assert.deepEqual(native(s),s.humanCoalitions);});

test('reception fees require exact paid native progress and never mint resources',()=>{const s=setup();s.elapsed=1;refuge(s);evidence(s);tick(s);const a=s.humanCoalitions.admissions.find(a=>a.sourceId==='foundry'&&a.targetId==='plateau');const p={id:`human-${++s.humanAgendas.serial}`,actorId:'combine',kind:'evacuate',sourceId:'foundry',targetId:'plateau',siteId:'foundry',admissionId:a.id,status:'preparing',cost:90,duration:120,progress:12,plannedPopulation:100000,movedPopulation:0,startedAt:s.elapsed};s.humanAgendas.plans.push(p);const q=humanCoalitionAdmission(s,'combine','foundry','plateau',{admissionId:a.id,nativeSystem:'human-agendas',nativeId:p.id}),sum=Object.values(s.campaign.factions).reduce((n,f)=>n+f.biomass,0);assert.equal(commitHumanCoalitionAdmission(s,q,10001,{nativeSystem:'human-agendas',nativeId:p.id}),false);assert.equal(commitHumanCoalitionAdmission(s,q,10000,{nativeSystem:'human-agendas',nativeId:p.id}),true);p.movedPopulation=10000;assert.equal(a.paid,1);assert.equal(a.moved,10000);assert.equal(Object.values(s.campaign.factions).reduce((n,f)=>n+f.biomass,0),sum);assert.deepEqual(native(s),s.humanCoalitions);});

test('coalition defeats and quiet expiration are terminal without a fresh event',()=>{const s=setup();s.elapsed=1;evidence(s,{people:200000});tick(s);const c=s.humanCoalitions.coalitions[0];for(const id of c.scopeSiteIds)if(at(s,id).owner!=='combine')at(s,id).industry=0;tick(s);assert.equal(c.status,'fractured');tick(s,500);assert.equal(s.humanCoalitions.coalitions.length,1);assert.deepEqual(native(s),s.humanCoalitions);});

test('restore rejects fabricated evidence, duplicate contributions and altered native count',()=>{const s=setup();s.elapsed=1;evidence(s);tick(s);const raw=structuredClone(s.humanCoalitions);raw.evidence[0].people+=1;assert.throws(()=>restoreHumanCoalitions(raw,s));const r=structuredClone(s.humanCoalitions);r.contributions.push({...r.contributions[0]});assert.throws(()=>restoreHumanCoalitions(r,s));assert.deepEqual(restoreHumanCoalitions(structuredClone(s.humanCoalitions),s,{deferNative:true}),s.humanCoalitions);assert.equal(validateHumanCoalitionReceipts(s),true);});

test('public projection is read-only, hides unknown theater and never exposes treasuries',()=>{const s=setup();s.elapsed=1;evidence(s);tick(s);const before=JSON.stringify(s),v=humanCoalitionsView(s);assert.equal(v.visible,true);assert.ok(Array.isArray(v.agreements)&&Array.isArray(v.actions));assert.equal(JSON.stringify(v).includes('biomass'),false);assert.equal(JSON.stringify(s),before);at(s,'foundry').discovered=false;assert.equal(humanCoalitionsView(s).visible,false);});

test('empty treasuries can exchange consent but cannot mint contributions',()=>{const s=setup();for(const f of Object.values(s.campaign.factions))f.biomass=0;s.elapsed=1;evidence(s,{people:200000});tick(s);const c=s.humanCoalitions.coalitions[0];assert.ok(c);assert.equal(s.humanCoalitions.contributions.every(r=>r.cost===0),true);assert.equal(Object.values(s.campaign.factions).every(f=>f.biomass===0&&f.spent===0),true);assert.deepEqual(native(s),s.humanCoalitions);});

test('a passenger departure needs a paid matching transport and reserves capacity only once',()=>{const s=setup();s.institutions.passengerManifests=[];s.elapsed=1;refuge(s,'floodplain');evidence(s,{actorId:'cities',siteId:'coast'});tick(s);const a=s.humanCoalitions.admissions.find(a=>a.sourceId==='coast'&&a.targetId==='floodplain');assert.ok(a);const m={id:'civic-passengers-1',transportId:'human-shipment-1',actorId:'cities',receivingActorId:'renewal',sourceId:'coast',targetId:'floodplain',admissionId:a.id,status:'preparing',departedAt:s.elapsed,endedAt:null,count:1000,nativeCount:1000,cohorts:[],reason:''};s.institutions.passengerManifests.push(m);const transport={id:m.transportId,actorId:'cities',sourceId:'coast',targetId:'floodplain',capacity:1000,status:'preparing',paid:90},api={humanPassengerTransport:()=>transport},q=humanCoalitionAdmission(s,'cities','coast','floodplain',{admissionId:a.id});assert.ok(q);assert.equal(commitHumanCoalitionAdmission(s,q,1000,{nativeSystem:'institutions-passengers',nativeId:m.id,transportId:m.transportId}),false);assert.equal(commitHumanCoalitionAdmission(s,q,1000,{nativeSystem:'institutions-passengers',nativeId:m.id,transportId:m.transportId},api),true);m.status='travelling';assert.equal(a.status,'exhausted');assert.equal(a.moved,1000);assert.equal(commitHumanCoalitionAdmission(s,q,1000,{nativeSystem:'institutions-passengers',nativeId:m.id,transportId:m.transportId},api),false);assert.equal(humanCoalitionPassengerArrivalReason(s,a.id,m.id),'');assert.equal(humanCoalitionsView(s).agreements.find(x=>x.id===a.id).arrivedPopulation,0);assert.deepEqual(native(s),s.humanCoalitions);});

test('paid regional refugee capacity is snapshot-backed and never created by new population metadata alone',()=>{const s=setup();s.earthCensusProfile='earth-2040-v030';s.elapsed=1;const p=refuge(s);p.regionalTier=3;p.paid.institution*=3;s.campaign.factions.directorate.spent+=320;evidence(s);tick(s);const a=s.humanCoalitions.admissions.find(a=>a.sourceId==='foundry'&&a.targetId==='plateau');assert.ok(a.quota<=300000);assert.ok(a.quota>100000);assert.deepEqual(native(s),s.humanCoalitions);const raw=structuredClone(s.humanCoalitions);raw.admissions.find(x=>x.id===a.id).quota=300001;assert.throws(()=>restoreHumanCoalitions(raw,s));});

function nativeAPI(){const api={humanCoalitionAllies,humanPassengerTransport,humanCoalitionReceipt,recordLifeAccountOutcome,returnHungerDomainCivicAid};
  api.humanCoalitionAdmission=(s,a,f,t,p)=>humanCoalitionAdmission(s,a,f,t,p,api);
  api.commitHumanCoalitionAdmission=(s,p,n,c)=>commitHumanCoalitionAdmission(s,p,n,c,api);
  api.humanCoalitionPassengerArrivalReason=(s,a,m)=>humanCoalitionPassengerArrivalReason(s,a,m,api);
  api.transferPopulation=(s,f,t,n,p={})=>transferCivicPopulation(s,f,t,n,{...api,...p});
  api.humanAgendasAction=(s,a,p)=>humanAgendasAction(s,a,p,api);
  api.humanAgendasActionReason=(s,a,p)=>humanAgendasActionReason(s,a,p,api);
  api.institutionResidentProject=(s,a,k,t)=>institutionResidentProject(s,a,k,t,api);
  api.institutionResidentProjectQuote=(s,a,k,t)=>institutionResidentProjectQuote(s,a,k,t,api);
  api.humanCoalitionDispatchQuote=(s,p)=>humanCoalitionDispatchQuote(s,p,api);
  api.dispatchHumanCoalition=(s,p)=>dispatchHumanCoalition(s,p,api);
  api.departHumanPassengers=(s,p)=>departHumanPassengers(s,p,api);
  api.arriveHumanPassengers=(s,id,t)=>arriveHumanPassengers(s,id,t,api);
  api.loseHumanPassengers=(s,id,reason)=>loseHumanPassengers(s,id,reason,api);
  api.quoteHungerDomainCivicAid=(s,p)=>quoteHungerDomainCivicAid(s,p,api);
  api.debitHungerDomainCivicAid=(s,p)=>debitHungerDomainCivicAid(s,p,api);
  return api;
}
test('real signed coalition convoy preserves exact census and civic provenance through native plan owner',()=>{const s=setup(),api=nativeAPI();s.humanCoalitionLogistics=createHumanCoalitionLogistics(s);s.elapsed=1;refuge(s);evidence(s);const before=at(s,'foundry').population+at(s,'plateau').population;tick(s,30,api);const a=s.humanCoalitions.admissions.find(a=>a.sourceId==='foundry'&&a.targetId==='plateau');assert.ok(a.nativeId);for(let i=0;i<4;i++){s.elapsed+=30;humanAgendasTick(s,{},30,api);}assert.ok(a.moved>0);assert.equal(at(s,'foundry').population+at(s,'plateau').population,before);assert.ok(s.settlements.cohorts.some(c=>c.siteId==='plateau'&&c.civicId==='combine'));assert.deepEqual(native(s,api),s.humanCoalitions);});

test('real paid marine coalition admission holds people aboard until its actual arrival',()=>{const s=setup(),api=nativeAPI();s.humanCoalitionLogistics=createHumanCoalitionLogistics(s);s.elapsed=1;refuge(s,'floodplain');evidence(s,{actorId:'cities',siteId:'coast'});const before=at(s,'coast').population+at(s,'floodplain').population;tick(s,30,api);const a=s.humanCoalitions.admissions.find(a=>a.sourceId==='coast'&&a.targetId==='floodplain'),j=s.humanCoalitionLogistics.shipments.find(j=>j.kind==='passengers');assert.ok(j,'A real paid passenger charter departed');assert.equal(j.status,'travelling');assert.equal(at(s,'coast').population+at(s,'floodplain').population+j.passengers,before);assert.equal(s.institutions.passengerManifests.find(m=>m.id===a.nativeId).status,'travelling');s.elapsed+=j.duration;humanCoalitionLogisticsTick(s,{},j.duration,api);assert.equal(j.status,'arrived',j.reason);assert.equal(at(s,'coast').population+at(s,'floodplain').population,before);assert.deepEqual(native(s,api),s.humanCoalitions);assert.deepEqual(restoreHumanCoalitionLogistics(structuredClone(s.humanCoalitionLogistics),s),s.humanCoalitionLogistics);});

test('bankrupt but surviving members receive bounded real hinterland cargo only after transport',()=>{const s=setup(),api=nativeAPI();s.humanCoalitionLogistics=createHumanCoalitionLogistics(s);for(const f of Object.values(s.campaign.factions))f.biomass=0;s.elapsed=1;evidence(s,{people:200000});const reserve=s.hungerDomains.domains.europe.civicReserve;tick(s,30,api);const j=s.humanCoalitionLogistics.shipments.find(j=>j.fundingKind==='hinterland');assert.ok(j,'A finite hinterland package was committed');assert.ok(s.hungerDomains.domains.europe.civicReserve<reserve);assert.equal(s.campaign.factions[j.receivingActorId].biomass,0);s.elapsed+=j.duration;humanCoalitionLogisticsTick(s,{},j.duration,api);assert.equal(j.status,'arrived',j.reason);assert.equal(s.campaign.factions[j.receivingActorId].biomass,j.initialCargo);assert.equal(validateHungerDomainCivicAidLinks(s),true);assert.deepEqual(native(s,api),s.humanCoalitions);});

test('a later mild warning cannot reuse a closed mandate’s historical mass death to restart its survival campaign',()=>{
  const s=setup();s.elapsed=1;evidence(s,{people:200000});tick(s);const first=s.humanCoalitions.coalitions[0];assert.equal(first.stage,'existential');
  tick(s,400);assert.equal(first.status,'stood-down');const oldEvidence=structuredClone(s.humanCoalitions.evidence);
  s.elapsed++;const fresh=evidence(s,{kind:'ecological',people:0,amount:.1,source:'fresh-minor-event'});tick(s);
  const second=s.humanCoalitions.coalitions[1];assert.equal(second.stage,'alarm');assert.deepEqual(second.evidenceIds,[fresh.id]);assert.deepEqual(s.humanCoalitions.evidence.slice(0,oldEvidence.length),oldEvidence);assert.deepEqual(native(s),s.humanCoalitions);
});

test('completed maintained refuges survive an expired mandate without keeping its mobilization alive forever',()=>{
  const s=setup(),api=nativeAPI();api.humanCoalitionDispatchQuote=undefined;s.humanCoalitionLogistics=createHumanCoalitionLogistics(s);s.elapsed=1;evidence(s);tick(s,30,api);
  const c=s.humanCoalitions.coalitions[0],backing=s.humanCoalitions.contributions.filter(r=>r.coalitionId===c.id&&r.kind==='refuge');assert.ok(backing.length);
  for(const r of backing)s.institutions.projects.find(p=>p.id===r.nativeId).status='active';
  tick(s,400);assert.equal(c.status,'stood-down');assert.ok(backing.every(r=>s.institutions.projects.find(p=>p.id===r.nativeId).status==='active'));assert.deepEqual(native(s,api),s.humanCoalitions);
});

test('an exhausted passenger reservation cannot authorize landing after its coalition mandate closes',()=>{
  const s=setup(),api=nativeAPI();s.humanCoalitionLogistics=createHumanCoalitionLogistics(s);s.elapsed=1;refuge(s,'floodplain');evidence(s,{actorId:'cities',siteId:'coast'});tick(s,30,api);
  const a=s.humanCoalitions.admissions.find(a=>a.sourceId==='coast'&&a.targetId==='floodplain'),c=s.humanCoalitions.coalitions.find(c=>c.id===a.coalitionId);assert.equal(a.status,'exhausted');assert.equal(humanCoalitionPassengerArrivalReason(s,a.id,a.nativeId),'');
  c.status='fractured';c.endedAt=s.elapsed;assert.match(humanCoalitionPassengerArrivalReason(s,a.id,a.nativeId),/no longer in force/);assert.deepEqual(native(s,api),s.humanCoalitions);
});

test('reverse shipment receipts reject unpublished departures and allow only wholly refunded failed passenger drafts',()=>{
  const s=setup(),api=nativeAPI();s.humanCoalitionLogistics=createHumanCoalitionLogistics(s);s.elapsed=1;refuge(s,'floodplain');evidence(s,{actorId:'cities',siteId:'coast'});tick(s,30,api);
  const j=s.humanCoalitionLogistics.shipments.find(j=>j.kind==='passengers'),before=structuredClone(s.humanCoalitions);s.humanCoalitions.contributions=s.humanCoalitions.contributions.filter(r=>r.nativeId!==j.id);assert.throws(()=>validateHumanCoalitionReceipts(s,api));j.status='cancelled';assert.throws(()=>validateHumanCoalitionReceipts(s,api));s.humanCoalitions=before;
  const failed=setup(),failureAPI=nativeAPI();failureAPI.departHumanPassengers=()=>({ok:false,message:'The actual civic departure was refused.'});failed.humanCoalitionLogistics=createHumanCoalitionLogistics(failed);failed.elapsed=1;refuge(failed,'floodplain');evidence(failed,{actorId:'cities',siteId:'coast'});tick(failed,30,failureAPI);
  const cancelled=failed.humanCoalitionLogistics.shipments.find(j=>j.status==='cancelled');assert.ok(cancelled);assert.equal(cancelled.refund,cancelled.cost);assert.deepEqual(native(failed,failureAPI),failed.humanCoalitions);assert.deepEqual(restoreHumanCoalitionLogistics(structuredClone(failed.humanCoalitionLogistics),failed),failed.humanCoalitionLogistics);
  cancelled.refund-=1;cancelled.charterSpent=1;assert.throws(()=>validateHumanCoalitionReceipts(failed,failureAPI));
});

test('actual reception fees consume the same finite coalition commitment and cannot overrun it',()=>{
  const s=setup();s.elapsed=1;refuge(s);evidence(s);tick(s);const a=s.humanCoalitions.admissions.find(a=>a.sourceId==='foundry'&&a.targetId==='plateau'),c=s.humanCoalitions.coalitions.find(c=>c.id===a.coalitionId),pledge=c.commitments.find(p=>p.actorId===a.actorId);
  const p={id:`human-${++s.humanAgendas.serial}`,actorId:'combine',kind:'evacuate',sourceId:'foundry',targetId:'plateau',siteId:'foundry',admissionId:a.id,status:'preparing',cost:90,duration:120,progress:12,plannedPopulation:100000,movedPopulation:0,startedAt:s.elapsed};s.humanAgendas.plans.push(p);
  const q=humanCoalitionAdmission(s,a.actorId,a.sourceId,a.targetId,{admissionId:a.id,nativeSystem:'human-agendas',nativeId:p.id}),context={nativeSystem:'human-agendas',nativeId:p.id};pledge.limit=8.5;const before=structuredClone(s);
  assert.equal(commitHumanCoalitionAdmission(s,q,10000,context),false);assert.deepEqual(s,before);pledge.limit=9;assert.equal(commitHumanCoalitionAdmission(s,q,10000,context),true);p.movedPopulation=10000;
  assert.equal(humanCoalitionsView(s).coalitions.find(x=>x.id===c.id).members.find(x=>x.id===a.actorId).committed,9);assert.deepEqual(native(s),s.humanCoalitions);pledge.limit=8.5;assert.throws(()=>native(s));
});

test('coalition-owned warning receipts cannot masquerade as an unbacked native refuge or aid contribution',()=>{
  const s=setup();s.elapsed=1;evidence(s);tick(s);const raw=structuredClone(s.humanCoalitions),id=`human-coalition-${++raw.serial}`;raw.contributions.push({...raw.contributions[0],id,nativeId:id,kind:'refuge',cost:0});assert.throws(()=>restoreHumanCoalitions(raw,s));
});
