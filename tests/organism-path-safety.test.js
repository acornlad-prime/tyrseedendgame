import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,organismPathsReplacementDemand} from '../src/engine.js';
const replacementApi={organismPathsReplacementDemand};
import {createAccessAgreement} from '../src/governance.js';
import {institutionProjectTerms,institutionOperatingSupply,institutionRefugeCapacity} from '../src/institutions.js';
import {organismPathsAction as nativeAction,organismPathsGuard as nativeGuard,organismPathsQuote as nativeQuote,organismPathsReplacementQuote} from '../src/organism-paths.js';
const organismPathsAction=(s,a,p,api={})=>nativeAction(s,a,p,{...replacementApi,...api});
const organismPathsGuard=(s,a,p,api={})=>nativeGuard(s,a,p,{...replacementApi,...api});
const organismPathsQuote=(s,a,p,api={})=>nativeQuote(s,a,p,{...replacementApi,...api});
// Authored versioned existing paid-utility boundary; native module facts and
// native rights/output checks, never a stub that simply asserts replacement.
function boundary(kind='civic_utilities'){
 const s=createGame('hollow',{initializeMicrobial:false});s.elapsed=1000;s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.selectedSite='metropolis';
 const t=s.sites.find(t=>t.id==='metropolis');Object.assign(t,{owned:true,discovered:true,owner:'cities',population:50000,health:1,biomass:10000});s.campaign.factions.cities.relation=80;s.campaign.factions.cities.treaty=true;createAccessAgreement(s,'cities',{civicPowersRequestAccess:()=>({broad:true})});
 const d=institutionProjectTerms({kind}),p={id:'paid-replacement',kind,siteId:t.id,actorId:'cities',joint:false,status:'active',progress:d.duration,startedAt:0,endedAt:d.duration,paid:{institution:d.cost,player:0,institutionRefund:0,playerRefund:0,institutionLost:0,playerLost:0},upkeepPaid:10,uptime:100,arrears:0,reason:''};s.institutions.projects.push(p);s.campaign.factions.cities.biomass-=d.cost+10;
 t.organs.conduit=1;t.organCosts.conduit=[50];
 s.organismPaths={version:1,serial:1,records:[{id:'organism-path-1',kind:'cooperation',siteId:t.id,mode:'deep',data:{ownerId:'cities',alternativeId:p.id,inspectionId:'inspected',maxFootprint:100,reserve:40},refs:[],createdAt:900,endedAt:null,status:'active',reason:''}]};
 return {s,t,p};
}
test('separation requires exact current residential replacement output and enough native capacity',()=>{
 for(const change of [({p})=>p.kind='alternative_factory',({p})=>p.progress=0,({p})=>p.paid.institution=1,({p})=>p.arrears=2,({p})=>p.actorId='combine',({p})=>p.siteId='saltfront',({s})=>s.settlements.cohorts.push({id:'hosted',siteId:'metropolis',location:'site',count:75001}),({t})=>t.health=0]){
  const b=boundary();change(b);assert.equal(organismPathsAction(b.s,'organism-path-end',{id:'organism-path-1'}).ok,false);
 }
 const {s,p}=boundary();assert.equal(institutionOperatingSupply(s,p),3);assert.equal(institutionRefugeCapacity(s,p),75000);assert.equal(organismPathsAction(s,'organism-path-end',{id:'organism-path-1'}).ok,true);assert.equal(p.status,'active');
});
test('actual living-body-molt checks source organ and does not bypass deep or rooted obligations',()=>{
 const {s,p}=boundary();p.kind='alternative_factory';const payload={siteId:'metropolis',fromOrganId:'conduit',organId:'cortex'};assert.match(organismPathsGuard(s,'living-body-molt',payload),/replacement/);p.kind='civic_utilities';assert.equal(organismPathsGuard(s,'living-body-molt',payload),'');
 s.organismPaths.records=[{id:'rooted',kind:'departure',siteId:'metropolis',mode:'rooted',data:{organId:'conduit'},endedAt:null}];assert.match(organismPathsGuard(s,'living-body-molt',payload),/rooted/);assert.equal(organismPathsGuard(s,'living-body-molt',{...payload,fromOrganId:'feeder'}),'');
});
test('handover refuses factories and insufficient residential successors even with named inspection',()=>{
 const {s,p}=boundary();s.organismPaths.records=[];s.humanAgendas.contracts.push({id:'inspected',siteId:'metropolis',status:'cooperating'});const payload={siteId:'metropolis',mode:'handover',organId:'conduit',alternativeId:p.id,inspectionId:'inspected'};
 assert.equal(organismPathsQuote(s,'organism-path-departure',payload).ok,true);p.kind='alternative_factory';assert.equal(organismPathsQuote(s,'organism-path-departure',payload).ok,false);
});

test('Dominion cannot use spent historical freight or an unrelated force as continuing protection',async()=>{
 const {organismPathCheckpoint}=await import('./helpers/organism-path-checkpoint.js');const {organismPathsReason,validateOrganismPathsLinks}=await import('../src/organism-paths.js');
 // Authored paid regional hull, source bank, delivered receipt and assigned
 // defense boundary. Every negative changes a native fact, not an API boolean.
 const s=organismPathCheckpoint();s.hungerSovereignty.government='dominion';s.regionalTransport.batches.push({id:'batch',count:1,capitalKg:20000,workRemainingKg:0,health:1,location:'site:marsh'});s.planetaryScale.districts.push({id:'bank',regionId:'site:marsh',biomass:5000});s.regionalTransport.orders.push({id:'supply',batchId:'batch',kind:'maintain',fromId:'site:marsh',toId:'site:hollow',reserveKg:1000,amount:100,delivered:100,status:'waiting'});s.forces.groups.push({id:'defender',actorId:'player',operationId:'defense',location:{kind:'site',siteId:'hollow'},capital:[50],readiness:1});s.forces.operations.push({id:'defense',actorId:'player',sourceKind:'site',sourceId:'marsh',targetId:'hollow',kind:'defend',status:'holding',support:30,initialSupport:50,groupIds:['defender']});
 const p={siteId:'hollow',sourceId:'marsh',orderId:'supply',mode:'corridor',operationId:'defense'},api={route:(_s,a,b)=>[a,b]};assert.equal(organismPathsAction(s,'organism-path-dominion',p,api).ok,true);assert.equal(validateOrganismPathsLinks(s),true);
 for(const change of [s=>s.regionalTransport.orders[0].status='completed',s=>s.regionalTransport.orders[0].kind='deliver',s=>s.regionalTransport.batches[0].health=0,s=>s.planetaryScale.districts.at(-1).biomass=1000,s=>s.forces.operations.at(-1).actorId='cities',s=>s.forces.operations.at(-1).targetId='marsh',s=>s.forces.operations.at(-1).sourceId='hollow',s=>s.forces.operations.at(-1).support=0,s=>s.forces.groups.at(-1).location.siteId='marsh',s=>s.forces.groups.at(-1).operationId=null]){const c=structuredClone(s);change(c);assert.notEqual(organismPathsReason(c,c.organismPaths.records[0],api),'');}
 const c=structuredClone(s);c.forces.operations.at(-1).targetId='marsh';assert.throws(()=>validateOrganismPathsLinks(c));
});
test('departure end retains shore liability and execute rejects changed paid source',()=>{
 const {s,p}=boundary();s.organismPaths.records=[];const payload={siteId:'metropolis',organId:'conduit',mode:'rooted'};const r=organismPathsAction(s,'organism-path-departure',payload);assert.equal(r.ok,true);p.kind='alternative_factory';assert.equal(organismPathsAction(s,'organism-path-end',{id:r.recordId,alternativeId:p.id}).ok,false);p.kind='civic_utilities';assert.equal(organismPathsAction(s,'organism-path-end',{id:r.recordId,alternativeId:p.id}).ok,true);
 const next=organismPathsAction(s,'organism-path-departure',{...payload,mode:'dismantle'});assert.equal(next.ok,true);s.sites.find(t=>t.id==='metropolis').organCosts.conduit=[51];assert.equal(organismPathsQuote(s,'organism-path-native',{id:next.recordId,choice:'execute'}).ok,false);
});
test('crisis remedies retain their owning scenario and utility availability uses native quote',async()=>{
 const {organismPathsView}=await import('../src/organism-paths.js'),{institutionsActionQuote}=await import('../src/institutions.js');const {s}=boundary();const before=JSON.stringify(s),v=organismPathsView(s);assert.deepEqual(v.actions.find(a=>a.action==='organism-path-end').crisisIds,['border-artery','contained-alliance']);const utility=v.actions.find(a=>a.action==='institution-sponsor'),q=institutionsActionQuote(s,utility.action,utility.payload);assert.equal(utility.reason,q.reason);assert.equal(utility.available,q.ok);assert.equal(JSON.stringify(s),before);
});
test('ended native path receipts survive real force and institution history pruning and reload',async()=>{
 const {forcesTick,restoreForces}=await import('../src/forces.js');const {institutionsAction,restoreInstitutions}=await import('../src/institutions.js');const {restoreOrganismPaths,validateOrganismPathsLinks}=await import('../src/organism-paths.js');
 const {s,p,t}=boundary();s.organismPaths={version:1,serial:0,records:[]};s.elapsed=1000;
 // Authored terminal-history boundary, validated before the measured segment.
 // These are existing paid assets/history, not completion grants while running.
 p.id='institution-1';p.joint=true;p.targetId=null;p.plannedPopulation=0;p.movedPopulation=0;p.endedAt=null;const cost=institutionProjectTerms(p).cost;p.paid.player=Math.ceil(cost*.4);p.paid.institution=cost-p.paid.player;s.institutions.serial=320;
 for(let i=2;i<=320;i++)s.institutions.projects.push({...structuredClone(p),id:`institution-${i}`,status:'abandoned',endedAt:900,paid:{...p.paid,institutionLost:p.paid.institution,playerLost:p.paid.player}});
 s.stats.spent=320*p.paid.player;s.campaign.factions.cities.spent=320*(p.paid.institution+p.upkeepPaid);
 assert.deepEqual(restoreInstitutions(s.institutions,s),s.institutions);
 const shore=organismPathsAction(s,'organism-path-departure',{siteId:t.id,organId:'conduit',mode:'rooted',alternativeId:p.id});assert.equal(shore.ok,true);assert.equal(organismPathsAction(s,'organism-path-end',{id:shore.recordId}).ok,true);
 assert.equal(institutionsAction(s,'institution-withdraw',{id:p.id}).ok,true);const started=institutionsAction(s,'institution-sponsor',{siteId:t.id,id:'civic_utilities'});assert.equal(started.ok,true,started.message);assert.equal(s.institutions.projects.length,320);assert(s.institutions.projects.some(x=>x.id===p.id));assert(!s.institutions.projects.some(x=>x.id==='institution-2'));
 // Native operations trim to forty unpinned terminal results. Ended path
 // commitments retain at most their bounded 128 exact source receipts.
 for(let i=1;i<=42;i++)s.forces.operations.push({id:`o${i}`,actorId:'player',kind:'defend',sourceKind:'site',sourceId:'marsh',targetId:'hollow',targetProjectId:null,groupIds:[],support:0,initialSupport:20,progress:1,duration:1,withdrawAt:.5,initialCapital:50,losses:50,status:'lost',reason:'Existing terminal history',attention:2,startedAt:0});s.forces.serial=42;
 s.regionalTransport.orders.push({id:'historic-order',kind:'maintain',fromId:'site:marsh',toId:'site:hollow'});s.organismPaths.serial++;s.organismPaths.records.push({id:'organism-path-2',kind:'dominion',mode:'corridor',siteId:'hollow',data:{sourceId:'marsh',orderId:'historic-order',operationId:'o1',serviceId:null},refs:[],createdAt:1,endedAt:2,status:'active',reason:''});
 assert.deepEqual(restoreForces(s.forces,s),s.forces);s.elapsed+=.25;forcesTick(s,{siteRates:{}},.25);assert.equal(s.forces.operations.length,41);assert(s.forces.operations.some(o=>o.id==='o1'));assert(!s.forces.operations.some(o=>o.id==='o2'));
 const loaded=structuredClone(s);loaded.forces=restoreForces(loaded.forces,loaded);loaded.institutions=restoreInstitutions(loaded.institutions,loaded);loaded.organismPaths=restoreOrganismPaths(loaded.organismPaths,loaded);assert.equal(validateOrganismPathsLinks(loaded),true);assert.deepEqual(loaded.organismPaths,s.organismPaths);
});
test('a maintained bypass cannot authorize molting past accepted net footprint',async()=>{
 const {anatomyView,anatomyOrganProfile}=await import('../src/anatomy.js');const {s}=boundary();const r=s.organismPaths.records[0];r.mode='separable';r.data.maxFootprint=anatomyView(s,r.siteId).space.used;
 assert(anatomyOrganProfile('cortex').space>anatomyOrganProfile('conduit').space);assert.match(organismPathsGuard(s,'living-body-molt',{siteId:r.siteId,fromOrganId:'conduit',organId:'cortex'}),/footprint/);assert.equal(organismPathsGuard(s,'living-body-molt',{siteId:r.siteId,fromOrganId:'conduit',organId:'conduit'}),'');
});

test('regional replacement separates census, hosted people, admission promises and unified tissue',()=>{
 const {s,t,p}=boundary();t.population=20000000;
 const initial=organismPathsReplacementQuote(s,p.id,t.id,replacementApi);assert.equal(initial.ok,true);assert.equal(initial.residents,0);assert.equal(initial.capacity,75000);
 // Authored existing located passenger boundary, not extra population awarded by
 // the replacement. Native settlement demand and actual refuge output are used.
 s.settlements.cohorts.push({id:'hosted',siteId:t.id,location:'site',count:75000});
 assert.equal(organismPathsReplacementQuote(s,p.id,t.id,replacementApi).ok,true);
 s.settlements.cohorts[0].count++;const full=organismPathsReplacementQuote(s,p.id,t.id,replacementApi);assert.equal(full.ok,false);assert.match(full.reason,/places/);
 s.settlements.cohorts[0].count=74000;s.humanCoalitions.admissions.push({id:'promised',targetId:t.id,status:'active',quota:1001,moved:0});assert.equal(organismPathsReplacementQuote(s,p.id,t.id,replacementApi).ok,false);
 s.humanCoalitions.admissions[0].quota=1000;assert.equal(organismPathsReplacementQuote(s,p.id,t.id,replacementApi).ok,true);
 // Historical identities that have become tissue are not independent residents.
 s.hungerIncorporation.batches.push({id:'former',siteId:t.id,status:'unified',count:0});
 assert.equal(organismPathsReplacementQuote(s,p.id,t.id,replacementApi).residents,74000);
 assert.equal(organismPathsReplacementQuote(s,p.id,t.id,{}).ok,false,'No invented zero-demand fallback');
});

test('actual admitted passenger provenance is counted once after arrival',()=>{
 const {s,t,p}=boundary();const c={id:'landed',siteId:t.id,location:'site',count:75000,originId:'bastion',civicId:'directorate',consent:'voluntary',embarkedAt:700,settledAt:800};s.settlements.cohorts.push(c);
 s.humanCoalitions.admissions.push({id:'signed',nativeSystem:'institutions-passengers',nativeId:'manifest',targetId:t.id,status:'exhausted',quota:75000,moved:75000});
 s.institutions.passengerManifests.push({id:'manifest',admissionId:'signed',targetId:t.id,sourceId:'bastion',actorId:'directorate',status:'arrived',cohorts:[],nativeCount:75000,departedAt:700,endedAt:800});
 const q=organismPathsReplacementQuote(s,p.id,t.id,replacementApi);assert.equal(q.ok,true);assert.equal(q.residents,75000);assert.equal(q.reserved,0);
 c.settledAt=900;assert.equal(organismPathsReplacementQuote(s,p.id,t.id,replacementApi).ok,false,'Unrelated cohort cannot spend another admission reservation');
});
