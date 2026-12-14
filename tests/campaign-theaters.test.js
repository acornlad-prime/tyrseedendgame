/** Authored native-owner functional boundaries, not an earned full campaign. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { addGroup, forcesTick, restoreForces, launchOperation } from '../src/forces.js';
import { createCampaignTheaters, campaignTheatersAction as act, campaignTheatersTick as tick, campaignOrderQuote, campaignTheatersView as view, restoreCampaignTheaters, compactCampaignTheaters, campaignCommunityResponse } from '../src/campaign-theaters.js';
import { hungerDomainsBiomassDemand, hungerDomainsQuote, hungerDomainsAction, hungerDomainsTick, hungerDomainsView, quoteHungerDomainCivicAid, debitHungerDomainCivicAid, returnHungerDomainCivicAid, validateHungerDomainCivicAidLinks } from '../src/hunger-domains.js';
import { observeHumanAgendas } from '../src/human-agendas.js';
import { planetaryResponseNetworkTick } from '../src/planetary-response-network.js';
import { planetaryScaleTakeTransport, planetaryScaleTakeWork } from '../src/planetary-scale.js';
import { regionalTransportTick } from '../src/regional-transport.js';
import { livingConflictOperationReason } from '../src/living-conflict.js';
import { campaignCommandInput } from '../src/campaign-command-ui.js';
import { dispatchHumanCoalition, humanCoalitionLogisticsTick, restoreHumanCoalitionLogistics } from '../src/human-coalition-logistics.js';
const site=(s,id)=>s.sites.find(t=>t.id===id);
const api={militaryStrategy:()=>null,attention:()=>100,usedAttention:()=>0,frontierSpaceReason:()=>'',authorityReason:()=>''};
function state(){const s=createGame('hollow',{initializeMicrobial:false});s.event=null;s.campaign.act=4;s.discoveries.push('sovereignty','planetary_metabolism');s.campaign.policies.authority='rule';for(const t of s.sites)t.discovered=true;s.campaignTheaters=createCampaignTheaters(s);s.elapsed=1;return s;}
function own(s,id){const t=site(s,id);Object.assign(t,{owned:true,owner:null,health:1,ruined:false,biomass:10000});return t;}
function group(s,id,n=8){return addGroup(s,{formId:'warden',capital:Array(n).fill(70),siteId:id});}
function front(s,sourceId='hollow',targetId='quarry',extra={}){own(s,sourceId);const r=act(s,'campaign-theater-create',{name:'Test campaign',scale:'regional',sourceId,targetId,...extra},api);assert.equal(r.ok,true,r.message);return r.frontId;}
function defend(s,f,sourceId='hollow',extra={}){const g=group(s,sourceId);const result=act(s,'campaign-order-start',{frontId:f,kind:'operation',payload:{kind:'defend',groupIds:[g.id],support:40},budgetKg:40,reserveKg:100,maxRuns:1,maxSeconds:600,confirm:true,...extra},api);assert.equal(result.ok,true,result.message);return s.campaignTheaters.orders.at(-1);}
function advance(s,seconds,{forces=false,forecast={}}={}){for(let i=0;i<seconds;i++){s.elapsed++;if(forces)forcesTick(s,forecast,1,api);tick(s,forecast,1,api);}}
function restore(s){const raw=structuredClone(s.campaignTheaters);assert.deepEqual(restoreCampaignTheaters(raw,s),raw);}

test('A25 scopes grant no material, land, population or force and default scope is bounded',()=>{
 const s=state(),before=s.sites.map(t=>[t.id,t.biomass,t.population,t.owned]),groups=s.forces.groups.length;
 const r=act(s,'campaign-theater-create',{name:'No free army',scale:'regional'},api);assert.ok(r.ok);assert.deepEqual(s.sites.map(t=>[t.id,t.biomass,t.population,t.owned]),before);assert.equal(s.forces.groups.length,groups);restore(s);
});
test('A18 continental scope and quote retain earned act, actual gateway, finite reach and sea guards',()=>{
 const s=state();s.campaign.act=2;assert.equal(act(s,'campaign-theater-create',{name:'Too early',scale:'continental'},api).ok,false);s.campaign.act=4;
 const t=own(s,'foundry'),g=group(s,t.id,20),p={siteId:t.id,domainId:'europe',mode:'harvest',areaKm2:.1,groupIds:[g.id]};
 const q=hungerDomainsQuote(s,p,api);assert.ok(q.ok,q.message);assert.ok(q.cost>366);assert.match(hungerDomainsQuote(s,{...p,areaKm2:100},api).message,/reach/);
 const coast=own(s,'coast'),sea=group(s,coast.id,20);assert.match(hungerDomainsQuote(s,{siteId:'coast',domainId:'ocean',mode:'harvest',areaKm2:.1,groupIds:[sea.id]},api).message,/vessel|Ocean/);
 const before=t.biomass,domain=structuredClone(s.hungerDomains.domains.europe);assert.ok(hungerDomainsAction(s,'life-hunger-domain-start',{...p,confirm:true},api).ok);assert.ok(Math.abs(before-t.biomass-q.cost)<1e-8);assert.deepEqual(s.hungerDomains.domains.europe,domain);assert.equal(s.hungerDomains.jobs.at(-1).affectedArea,0);assert.ok(s.forces.reservations.some(r=>r.groupIds.includes(g.id)));
});
test('A17/A18 exact domain UI and action quotes reject overlapping regional extraction',()=>{
 const s=state();own(s,'foundry');group(s,'foundry',20);s.selectedSite='foundry';s.planetaryScale.domains.europe.withdrawnKg=1;
 const o=hungerDomainsView(s,api).domains.find(d=>d.id==='europe').offers.find(o=>o.id==='harvest');assert.match(o.disabledReason,/Regional anatomy/);
 const q=hungerDomainsQuote(s,{siteId:'foundry',domainId:'europe',mode:'harvest',areaKm2:.1,groupIds:s.forces.groups.map(g=>g.id)},api);assert.equal(q.ok,false);assert.match(q.message,/Regional anatomy/);
});
test('A25 one native force claim, protected reserve, finite budget and no double launch on retry tick',()=>{
 const s=state(),f=front(s,'hollow','hollow'),o=defend(s,f),before=site(s,'hollow').biomass;
 assert.equal(before,9960);assert.equal(o.committedKg,40);assert.equal(s.forces.operations.length,1);advance(s,20);assert.equal(s.forces.operations.length,1);assert.equal(site(s,'hollow').biomass,before);
 const g=group(s,'hollow');site(s,'hollow').biomass=120;const p={frontId:f,kind:'operation',payload:{kind:'defend',groupIds:[g.id]},budgetKg:40,reserveKg:100,confirm:true};assert.equal(campaignOrderQuote(s,p,api).ok,false);assert.equal(site(s,'hollow').biomass,120);restore(s);
});
test('A23/A24 a route cut isolates only dependent front and requires explicit recovery without reconstructing losses',()=>{
 const s=state();own(s,'quarry');const f=front(s,'quarry','quarry',{supplySiteIds:['hollow','quarry']}),healthy=front(s,'hollow','hollow');const a=defend(s,f,'quarry',{supplyGraceSeconds:0}),b=defend(s,healthy);
 const stock=site(s,'quarry').biomass;s.livingConflict.cuts.push({id:'cut-test',fromId:'hollow',toId:'quarry',status:'severed'});advance(s,1);
 assert.equal(s.campaignTheaters.theaters[0].fronts[0].status,'isolated');assert.equal(a.status,'paused');assert.equal(b.status,'running');assert.equal(site(s,'quarry').biomass,stock);assert.equal(s.forces.operations.find(x=>x.id===a.receipts[0].id).status,'withdrawn');
 s.livingConflict.cuts[0].status='repaired';advance(s,1);assert.equal(a.status,'paused');assert.ok(act(s,'campaign-theater-resume',{frontId:f},api).ok);assert.equal(a.status,'paused');assert.equal(site(s,'quarry').biomass,stock);restore(s);
});
test('A25 authority change cannot silently renew permission and cancel adds no new debit',()=>{
 const s=state(),f=front(s,'hollow','hollow'),o=defend(s,f);site(s,'hollow').owner='cities';advance(s,1);assert.equal(o.status,'paused');
 assert.equal(act(s,'campaign-order-resume',{orderId:o.id},api).ok,false);assert.equal(act(s,'campaign-theater-resume',{frontId:f},api).ok,false);
 const stock=site(s,'hollow').biomass;assert.ok(act(s,'campaign-order-cancel',{orderId:o.id},api).ok);advance(s,100);assert.equal(site(s,'hollow').biomass,stock);assert.equal(o.runs,1);restore(s);
});
test('A24/A25 force losses trigger native withdrawal, retain losses and keep unrelated order running',()=>{
 const s=state(),f=front(s,'hollow','hollow'),other=front(s,'quarry','quarry'),o=defend(s,f),healthy=defend(s,other,'quarry');const op=s.forces.operations.find(x=>x.id===o.receipts[0].id),g=s.forces.groups.find(g=>g.id===op.groupIds[0]);
 const lost=g.capital.splice(0,4).reduce((n,x)=>n+x,0);op.losses+=lost;s.stats.lost+=lost;advance(s,1);assert.equal(o.status,'paused');assert.equal(op.status,'withdrawn');assert.equal(healthy.status,'running');assert.equal(g.capital.length,4);assert.equal(s.stats.lost,lost);restore(s);
});
test('A32 operation travel and cancellation restore exactly; forged owners and budgets reject',()=>{
 const s=state(),f=front(s,'quarry','city'),g=group(s,'quarry');assert.ok(act(s,'campaign-order-start',{frontId:f,kind:'operation',payload:{kind:'secure',groupIds:[g.id],support:40},budgetKg:40,reserveKg:100,confirm:true},api).ok);restore(s);
 advance(s,8,{forces:true});restore(s);const bad=structuredClone(s.campaignTheaters);bad.orders[0].receipts[0].id='o999999';assert.throws(()=>restoreCampaignTheaters(bad,s));const badBudget=structuredClone(s.campaignTheaters);badBudget.orders[0].committedKg=0;assert.throws(()=>restoreCampaignTheaters(badBudget,s));
 assert.ok(act(s,'campaign-order-cancel',{orderId:s.campaignTheaters.orders[0].id},api).ok);restore(s);assert.equal(g.location.kind,'travel');
});
test('A33 completed command compaction preserves active claims, counts and bounded exceptions',()=>{
 const s=state(),f=front(s,'hollow','hollow'),active=defend(s,f);for(let i=0;i<140;i++){const o=defend(s,f);assert.ok(act(s,'campaign-order-cancel',{orderId:o.id},api).ok);advance(s,1);}
 compactCampaignTheaters(s);assert.ok(s.campaignTheaters.orders.length<=33);assert.ok(s.campaignTheaters.orders.some(o=>o.id===active.id));assert.equal(s.campaignTheaters.archive.orders,108);assert.equal(s.campaignTheaters.archive.committedKg,108*40);assert.ok(s.campaignTheaters.exceptions.length<=96);assert.ok(s.campaignTheaters.archive.exceptions>0);restore(s);
 const start=performance.now();for(let i=0;i<20;i++)view(s,{},api);assert.ok(performance.now()-start<1500,'bounded command projection must not scan quadratic unbounded history');
});
test('A11 native community response pays once, traverses two real edges, survives legacy defeat and restores per leg',()=>{
 const s=state();s.actors.directorate.defeated=true;s.communityHunting={cases:[],armedResponses:[]};const c={id:'community-hunt-1',communityId:'city',bodySiteId:'hollow',sourceOwnerId:'cities',locationKnown:true,routePath:['hollow','quarry','city']};s.communityHunting.cases.push(c);
 const before=s.campaign.factions.cities.biomass,population=site(s,'city').population,r=campaignCommunityResponse(s,c,api);assert.ok(r.ok,r.message);assert.equal(r.costKg,110);assert.equal(s.campaign.factions.cities.biomass,before-110);assert.equal(site(s,'city').population,population);
 const op=s.forces.operations.find(o=>o.id===r.operationId),g=s.forces.groups.find(g=>g.operationId===op.id);assert.deepEqual([g.location.from,g.location.to],['city','quarry']);assert.deepEqual(restoreForces(s.forces,s,false,api),s.forces);
 for(let i=0;i<40;i++){s.elapsed++;forcesTick(s,{},1,api);}assert.deepEqual([g.location.from,g.location.to],['quarry','hollow']);assert.deepEqual(restoreForces(s.forces,s,false,api),s.forces);
 const paid=s.campaign.factions.cities.biomass;assert.equal(campaignCommunityResponse(s,c,api).existing,true);assert.equal(s.campaign.factions.cities.biomass,paid);assert.equal(s.forces.operations.length,1);
});
test('A11/A20 no response from false knowledge, depleted source, hostile intermediate authority or cut route',()=>{
 for(const kind of ['knowledge','funds','authority','cut']){const s=state();s.communityHunting={cases:[],armedResponses:[]};const c={id:'community-hunt-1',communityId:'city',bodySiteId:'hollow',sourceOwnerId:'cities',locationKnown:kind!=='knowledge',routePath:['hollow','quarry','city']};s.communityHunting.cases.push(c);
 if(kind==='funds')s.campaign.factions.cities.biomass=40;if(kind==='authority')site(s,'quarry').owner='renewal';if(kind==='cut')s.livingConflict.cuts.push({fromId:'city',toId:'quarry',status:'severed'});
 const before=JSON.stringify([s.campaign.factions,s.forces]);assert.equal(campaignCommunityResponse(s,c,api).ok,false);assert.equal(JSON.stringify([s.campaign.factions,s.forces]),before);}
});
test('A11/A24 a cut ahead returns real paid civic survivors over traveled edge, without teleport refund',()=>{
 const s=state();s.communityHunting={cases:[],armedResponses:[]};const c={id:'community-hunt-1',communityId:'city',bodySiteId:'hollow',sourceOwnerId:'cities',locationKnown:true,routePath:['hollow','quarry','city']};s.communityHunting.cases.push(c);const r=campaignCommunityResponse(s,c,api),op=s.forces.operations.find(o=>o.id===r.operationId),g=s.forces.groups.find(g=>g.operationId===op.id),bank=s.campaign.factions.cities;
 for(let i=0;i<10;i++){s.elapsed++;forcesTick(s,{},1,api);}const paid=bank.biomass;s.livingConflict.cuts.push({fromId:'quarry',toId:'hollow',status:'severed'});s.elapsed++;forcesTick(s,{},1,api);
 assert.equal(op.status,'returning');assert.deepEqual([g.location.from,g.location.to],['quarry','city']);assert.equal(bank.biomass,paid);assert.deepEqual(restoreForces(s.forces,s,false,api),s.forces);
 for(let i=0;i<12;i++){s.elapsed++;forcesTick(s,{},1,api);}assert.equal(op.status,'withdrawn');assert.deepEqual(g.location,{kind:'site',siteId:'city'});assert.ok(g.biomass>0);assert.ok(bank.biomass<=paid);assert.deepEqual(restoreForces(s.forces,s,false,api),s.forces);
});
test('A19/A20 two fronts receive only genuinely observed report-funded opposition; lost civic base stops reinforcements',()=>{
 const s=state();Object.assign(site(s,'city'),{population:400,industry:12}); // Authored staffing for two guards plus the separately paid sortie.
 Object.assign(site(s,'quarry'),{owned:false,owner:'cities',population:30,industry:12});own(s,'hollow');const f=front(s,'hollow','quarry'),g=group(s,'hollow');
 assert.ok(act(s,'campaign-order-start',{frontId:f,kind:'operation',payload:{kind:'secure',groupIds:[g.id],support:500},budgetKg:500,reserveKg:100,confirm:true},api).ok);
 observeHumanAgendas(s,api);assert.equal(s.humanAgendas.evidence[0].source.system,'operation');assert.equal(s.humanAgendas.evidence[0].kind,'military-threat');
 for(let i=0;i<130&&!site(s,'quarry').owned;i++){s.elapsed++;forcesTick(s,{},1,api);tick(s,{},1,api);}assert.equal(site(s,'quarry').owned,true);
 planetaryResponseNetworkTick(s,{},1,{});const report=s.planetaryResponseNetwork.reports.find(r=>r.siteId==='quarry');assert.ok(report);assert.equal(report.observedAt,1);assert.ok(report.receivedAt>report.observedAt);
 const qfront=front(s,'quarry','quarry'),hidden=front(s,'foundry','foundry');defend(s,qfront,'quarry');defend(s,hidden,'foundry');const before=s.campaign.factions.cities.biomass,population=site(s,'city').population;
 advance(s,16);const r=s.campaignTheaters.reinforcements.at(-1);assert.ok(r);assert.equal(r.frontId,qfront);assert.equal(r.evidence.system,'report');assert.equal(r.evidence.id,report.id);assert.equal(r.evidence.observedAt,1);assert.equal(r.costKg,110);assert.equal(before-s.campaign.factions.cities.biomass,110);assert.equal(site(s,'city').population,population);assert.equal(s.campaignTheaters.reinforcements.some(r=>r.frontId===hidden),false);
 const op=s.forces.operations.find(o=>o.id===r.operationId);assert.equal(op.support,40);assert.ok(op.groupIds.every(id=>s.forces.groups.find(g=>g.id===id).operationId===op.id));restore(s);
 site(s,'city').industry=0;const bank=s.campaign.factions.cities.biomass;s.elapsed++;forcesTick(s,{},1,api);tick(s,{},1,api);assert.equal(op.status,'withdrawn');advance(s,200);assert.equal(s.campaign.factions.cities.biomass,bank);assert.equal(s.campaignTheaters.reinforcements.length,1);restore(s);
});
function freightFixture(){
 const s=state();own(s,'quarry');const from='site:hollow',to='site:quarry';
 s.planetaryScale.districts=[{id:'test-bank-a',regionId:from,role:'industry',operating:true,rightsValid:true,areaKm2:1,health:1,operatingFactor:1,biomass:1e6},{id:'test-bank-b',regionId:to,role:'circulation',operating:true,rightsValid:true,areaKm2:1,health:1,operatingFactor:1,biomass:0}];
 s.planetaryScale.links=[{id:'test-artery',fromId:from,toId:to,active:true,health:1,capacityKgPerSecond:50000,throughput:0}];
 s.regionalTransport.batches=[1,2].map(n=>({id:`regional-batch-${n}`,count:1,health:1,capitalKg:20000,workRemainingKg:0,location:from}));s.regionalTransport.serial=2;
 const a={...api,planetaryScaleRegions:()=>[{id:from,siteId:'hollow',name:'Hollow bank',discovered:true,defenseCapacity:1e6},{id:to,siteId:'quarry',name:'Quarry bank',discovered:true,defenseCapacity:1e6}],planetaryScaleBank:(s,id)=>s.planetaryScale.districts.find(d=>d.regionId===id),planetaryScalePopulation:()=>0,planetaryScaleHousingCapacity:()=>0,planetaryScaleRoute:(s,a,b)=>s.planetaryScale.links[0].active?[a,b]:null,planetaryScaleTakeTransport,planetaryScaleTakeWork,planetaryCivilizationAccess:()=>'',planetaryCivilizationTransportDanger:()=>0};
 return {s,a,from,to};
}
test('A22 native shared industry and artery capacities constrain competing tissue/hull/freight claims',()=>{
 const {s,a,from,to}=freightFixture();assert.equal(planetaryScaleTakeWork(s,from,1500,1),1500);assert.equal(planetaryScaleTakeWork(s,from,1500,1),500);assert.equal(planetaryScaleTakeWork(s,from,10,1),0);
 const f=front(s,'hollow','quarry');for(const batch of s.regionalTransport.batches){const r=act(s,'campaign-order-start',{frontId:f,kind:'logistics',payload:{batchId:batch.id,fromId:from,toId:to,amount:40000},budgetKg:40200,reserveKg:100,confirm:true},a);assert.ok(r.ok,r.message);}
 s.elapsed++;regionalTransportTick(s,1,a);assert.equal(s.regionalTransport.voyages.length,0);const staged=s.regionalTransport.orders.map(o=>o.loading?.progressKg||0);assert.equal(staged.reduce((a,b)=>a+b,0),50000);assert.equal(s.planetaryScale.transportClaims['test-artery'],50000);assert.equal(s.planetaryScale.districts[1].biomass,0);restore(s);
});
test('A25/A32 bounded freight cancels further departures while its actual cargo travels and arrives once',()=>{
 const {s,a,from,to}=freightFixture(),f=front(s,'hollow','quarry'),source=a.planetaryScaleBank(s,from),target=a.planetaryScaleBank(s,to);
 assert.ok(act(s,'campaign-order-start',{frontId:f,kind:'logistics',payload:{batchId:'regional-batch-1',fromId:from,toId:to,amount:1000},budgetKg:1200,reserveKg:100,maxRuns:1,confirm:true},a).ok);
 const o=s.campaignTheaters.orders.at(-1),start=source.biomass;assert.equal(o.committedKg,1200);assert.equal(source.biomass,start);
 s.elapsed++;regionalTransportTick(s,1,a);tick(s,{},1,a);assert.equal(s.regionalTransport.voyages.length,1);assert.equal(s.regionalTransport.orders[0].status,'cancelled');assert.equal(target.biomass,0);assert.equal(o.receipts[0].departureClosed,true);restore(s);
 assert.ok(act(s,'campaign-order-cancel',{orderId:o.id},a).ok);for(let i=0;i<245;i++){s.elapsed++;regionalTransportTick(s,1,a);tick(s,{},1,a);}assert.equal(target.biomass,1000);assert.equal(s.regionalTransport.orders[0].trips,1);assert.equal(s.regionalTransport.voyages.length,0);assert.equal(o.runs,1);assert.equal(o.status,'cancelled');restore(s);
});
test('A18/A28 paid continental maintenance is uninterrupted proof, not accumulated historical seconds',()=>{
 const s=state(),t=own(s,'foundry'),g=group(s,'foundry',20);assert.ok(hungerDomainsAction(s,'life-hunger-domain-start',{siteId:t.id,domainId:'europe',mode:'harvest',areaKm2:.1,groupIds:[g.id],confirm:true},api).ok);const j=s.hungerDomains.jobs[0];
 function step(power=true){s.elapsed++;const upkeep=power?hungerDomainsBiomassDemand(s,t):0;t.biomass-=upkeep;hungerDomainsTick(s,{siteRates:{[t.id]:{hungerDomainsUpkeep:upkeep,maintenanceFactor:power?1:0,service:power?1:0}},hungerDomainsRates:{[j.id]:{rate:power?1:0}}},1,api);}
 for(let i=0;i<600&&j.maintainedSeconds<125;i++)step();assert.ok(j.maintainedSeconds>=125);assert.equal(view(s,{},api).proof.maintainedFronts,1);const affected=j.affectedArea;step(false);assert.equal(j.maintainedSeconds,0);assert.equal(view(s,{},api).proof.maintainedFronts,0);assert.equal(j.affectedArea,affected);step();assert.equal(j.maintainedSeconds,1);assert.equal(view(s,{},api).proof.maintainedFronts,0);
});

test('A25 paused instructions still expire and withdraw; approved loss means fraction lost, not remaining',()=>{
 const s=state(),f=front(s,'hollow','hollow'),o=defend(s,f,'hollow',{maxSeconds:5,lossFraction:.2}),op=s.forces.operations.find(x=>x.id===o.receipts[0].id);
 assert.equal(op.withdrawAt,.8);act(s,'campaign-order-pause',{orderId:o.id},api);advance(s,6);assert.equal(o.status,'completed');assert.equal(op.status,'withdrawn');assert.equal(o.runs,1);restore(s);
});
test('A24/A25 exact tactical objective receipts aggregate actual linked force losses and withdraw survivors',()=>{
 const s=state(),f=front(s,'hollow','marsh'),g=group(s,'hollow'),target=site(s,'marsh');Object.assign(target,{owned:false,owner:'cities',population:20,industry:10});target.organs.collector=1;target.organCosts.collector=[30];
 const a={...api,livingConflictTargetVisible:()=>true,livingConflictOperationReason,livingConflictObjectiveReason:()=>'',livingConflictOrganReason:()=>'',livingConflictRemoveOrgan:()=>{throw Error('This loss-threshold test must withdraw before anatomy damage.');}};
 const r=act(s,'campaign-order-start',{frontId:f,kind:'objective',payload:{kind:'organ',organId:'collector',groupIds:[g.id],support:80},budgetKg:80,reserveKg:100,lossFraction:.25,confirm:true},a);assert.ok(r.ok,r.message);
 const o=s.campaignTheaters.orders.at(-1),j=s.livingConflict.objectives.at(-1),op=s.forces.operations.find(x=>x.id===j.operationIds[0]);assert.equal(op.withdrawAt,.75);assert.equal(o.receipts[0].initialCapital,560);
 const lost=g.capital.splice(0,2).reduce((n,x)=>n+x,0);op.losses+=lost;s.stats.lost+=lost;s.elapsed++;tick(s,{},1,a);assert.equal(o.receipts[0].lossKg,140);assert.equal(o.status,'paused');assert.equal(op.status,'withdrawn');assert.equal(g.capital.length,6);assert.equal(target.organs.collector,1);restore(s);
});
test('A20/A31 private human departures and supplies are absent until physically observed',()=>{
 const s=state(),f=front(s,'quarry','quarry'),bank=s.campaign.factions.cities;bank.knownSites.push('quarry');const g=addGroup(s,{actorId:'cities',formId:'warden',capital:[70,70],siteId:'city'});
 const r=launchOperation(s,{actorId:'cities',sourceId:'city',siteId:'quarry',kind:'secure',groupIds:[g.id],support:40},api);assert.ok(r.ok,r.message);let projected=view(s,{},api);assert.equal(projected.theaters[0].fronts[0].opposition.length,0);assert.equal(JSON.stringify(projected).includes('human-reinforcement'),false);assert.equal(Object.hasOwn(projected.archive,'humanCommittedKg'),false);
 for(let i=0;i<40&&g.location.kind!=='site';i++){s.elapsed++;forcesTick(s,{},1,api);}assert.equal(g.location.siteId,'quarry');projected=view(s,{},api);assert.equal(projected.theaters[0].fronts[0].opposition.length,1);assert.equal(projected.theaters[0].fronts[0].opposition[0].groupCount,1);assert.equal(projected.theaters[0].fronts[0].opposition[0].sourceId,null);
});
test('A22/A25 logistics rejects unrelated geography and native artery loss isolates only its bound front',()=>{
 const {s,a,from,to}=freightFixture(),f=front(s,'hollow','quarry'),other=front(s,'foundry','foundry'),p={frontId:f,kind:'logistics',payload:{batchId:'regional-batch-1',fromId:from,toId:to,amount:100},budgetKg:300,reserveKg:100,confirm:true};
 assert.equal(campaignOrderQuote(s,{...p,frontId:other},a).ok,false);assert.ok(act(s,'campaign-order-start',p,a).ok);const o=s.campaignTheaters.orders.at(-1);s.planetaryScale.links[0].active=false;s.elapsed++;tick(s,{},1,a);assert.equal(s.campaignTheaters.theaters[0].fronts[0].status,'isolated');assert.equal(s.campaignTheaters.theaters[1].fronts[0].status,'active');assert.equal(o.status,'paused');assert.equal(s.regionalTransport.voyages.length,0);restore(s);
});
test('A33 retired scopes preserve native bodies and archived costs, release capacity, and expose empty-scope retirement',()=>{
 const s=state(),f=front(s,'hollow','hollow'),o=defend(s,f),theater=s.campaignTheaters.theaters[0],groups=s.forces.groups.length;
 assert.equal(act(s,'campaign-theater-retire',{theaterId:theater.id},api).ok,false);act(s,'campaign-theater-withdraw',{frontId:f},api);assert.ok(act(s,'campaign-theater-retire',{theaterId:theater.id},api).ok);assert.equal(s.campaignTheaters.theaters.length,0);assert.equal(s.campaignTheaters.archive.orders,1);assert.equal(s.campaignTheaters.archive.committedKg,40);assert.equal(s.forces.groups.length,groups);assert.equal(s.forces.operations[0].status,'withdrawn');restore(s);
 for(let i=0;i<16;i++)assert.ok(act(s,'campaign-theater-create',{name:`Empty ${i}`,scale:'regional'},api).ok);assert.equal(act(s,'campaign-theater-create',{name:'Overflow',scale:'regional'},api).ok,false);
 const retire=view(s,{},api).managementActions[0];assert.equal(retire.disabledReason,'');assert.ok(act(s,retire.action,retire.payload,api).ok);assert.ok(act(s,'campaign-theater-create',{name:'Reused',scale:'regional'},api).ok);restore(s);
});
test('A25/A31 native command forms expose actual route, group, objective and bounded controls and parse without invention',()=>{
 const {s,a}=freightFixture(),f=front(s,'hollow','quarry');group(s,'hollow');const model=view(s,{},a),forms=model.theaters[0].fronts[0].commandForms,operation=forms.find(x=>x.payload.kind==='operation'),freight=forms.find(x=>x.payload.kind==='logistics');assert.ok(freight);assert.ok(operation);
 for(const name of ['budgetKg','reserveKg','maxRuns','interval','maxSeconds','lossFraction','supplyGraceSeconds'])assert.ok(operation.fields.some(x=>x.name===name));
 const entries=operation.fields.flatMap(field=>field.type==='checkboxes'?field.value.map(v=>[field.name,v]):[[field.name,field.name==='payload.kind'?'defend':String(field.value)]]),parsed=campaignCommandInput(operation,entries);assert.ok(parsed.ok,parsed.message);assert.ok(campaignOrderQuote(s,parsed.payload,a).ok);assert.ok(act(s,parsed.action,parsed.payload,a).ok);
 s.selectedSite='quarry';const add=view(s,{},a).commandForms.find(x=>x.action==='campaign-theater-add-front'&&x.payload.sourceId==='quarry');assert.ok(add.fields.find(x=>x.name==='supplySiteIds').options.some(o=>o.value===JSON.stringify(['hollow','quarry'])));assert.ok(add.fields.some(x=>x.name==='feedingPlanId'));
});
test('A21 actual finite hinterland relief buys its native charter, strands on a cut, and returns only surviving cargo once',()=>{
 const s=state(),domain=s.hungerDomains.domains.europe,source=s.campaign.factions.combine,receiver=s.campaign.factions.directorate,initial=domain.civicReserve,bank=source.biomass,received=receiver.biomass;source.knownSites.push('plateau');let consent=true;
 const a={...api,humanCoalitionAllies:()=>consent,quoteHungerDomainCivicAid:(s,p)=>quoteHungerDomainCivicAid(s,p,a),debitHungerDomainCivicAid:(s,p)=>debitHungerDomainCivicAid(s,p,a),returnHungerDomainCivicAid};
 const p={coalitionId:'authored-native-aid',actorId:'combine',receivingActorId:'directorate',sourceId:'foundry',targetId:'plateau',kind:'aid',amount:60,fundingDomainId:'europe'},r=dispatchHumanCoalition(s,p,a);assert.ok(r.ok,r.reason);const j=s.humanCoalitionLogistics.shipments.at(-1);
 assert.equal(source.biomass,bank);assert.equal(receiver.biomass,received);assert.equal(initial-domain.civicReserve,j.cost);assert.ok(j.cost>60);assert.equal(s.hungerDomains.civicAid[0].shipmentId,j.id);validateHungerDomainCivicAidLinks(s);
 for(let i=0;i<10;i++){s.elapsed++;humanCoalitionLogisticsTick(s,{},1,a);}s.livingConflict.cuts.push({id:'aid-cut',fromId:'foundry',toId:'plateau',status:'severed'});s.elapsed++;humanCoalitionLogisticsTick(s,{},1,a);assert.equal(j.status,'stranded');assert.equal(receiver.biomass,received);
 consent=false;s.livingConflict.cuts[0].status='repaired';s.elapsed++;humanCoalitionLogisticsTick(s,{},1,a);assert.equal(j.status,'returning');for(let i=0;i<j.duration+1;i++){s.elapsed++;humanCoalitionLogisticsTick(s,{},1,a);}assert.equal(j.status,'returned');assert.equal(j.refund,60);assert.equal(domain.civicReserve,initial-j.charterCost);assert.equal(source.biomass,bank);assert.equal(receiver.biomass,received);validateHungerDomainCivicAidLinks(s);assert.deepEqual(restoreHumanCoalitionLogistics(s.humanCoalitionLogistics,s),s.humanCoalitionLogistics);
 assert.equal(returnHungerDomainCivicAid(s,{receiptId:j.fundingId,shipmentId:j.id,amount:60}).ok,false);const stock=domain.civicReserve;for(let i=0;i<100;i++){s.elapsed++;humanCoalitionLogisticsTick(s,{},1,a);}assert.equal(domain.civicReserve,stock);
});
test('A32 wholly lost native formations remain lost and surviving-ID cleanup does not invalidate the command receipt',()=>{
 const s=state(),f=front(s,'hollow','hollow'),o=defend(s,f),op=s.forces.operations.find(x=>x.id===o.receipts[0].id),g=s.forces.groups.find(g=>g.id===op.groupIds[0]);op.losses+=g.capital.reduce((n,x)=>n+x,0);s.stats.lost+=op.losses;g.capital=[];s.elapsed++;forcesTick(s,{},1,api);tick(s,{},1,api);assert.equal(s.forces.groups.some(x=>x.id===g.id),false);assert.deepEqual(op.groupIds,[]);assert.equal(o.status,'paused');restore(s);
});
test('A32/A33 create and add-front share the same48 cap; restoration rejects forged archives and nonphysical supply edges',()=>{
 const s=state();own(s,'hollow');for(let i=0;i<15;i++)assert.ok(act(s,'campaign-theater-create',{name:`Scope ${i}`,scale:'regional'},api).ok);
 for(let i=0;i<48;i++)assert.ok(act(s,'campaign-theater-add-front',{theaterId:s.campaignTheaters.theaters[i%15].id,sourceId:'hollow',targetId:['quarry','marsh','hollow','city'][Math.floor(i/15)]},api).ok);
 assert.equal(act(s,'campaign-theater-create',{name:'Overfull',scale:'regional',sourceId:'hollow',targetId:'quarry'},api).ok,false);assert.equal(s.campaignTheaters.theaters.length,15);restore(s);
 const forged=structuredClone(s.campaignTheaters);forged.archive.orders=2;assert.throws(()=>restoreCampaignTheaters(forged,s));const path=structuredClone(s.campaignTheaters),f=path.theaters[0].fronts[0];f.supplySiteIds=['city','hollow'];f.authority=[{siteId:'city',owner:'cities',controller:'cities'},...f.authority];assert.throws(()=>restoreCampaignTheaters(path,s));
 const before=JSON.stringify(s);view(s,{},api);assert.equal(JSON.stringify(s),before,'command projection must be read-only even at the bounded front limit');
});
