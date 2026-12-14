import {regionalCampaignScale} from '../src/region-scale.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {addGroup,forcesTick,launchOperation,restoreForces} from '../src/forces.js';
import {createHumanCoalitionLogistics,dispatchHumanCoalition,humanCoalitionDispatchQuote,humanCoalitionLogisticsTick,restoreHumanCoalitionLogistics,humanCoalitionReceipt,humanPassengerTransport,humanCoalitionLogisticsView} from '../src/human-coalition-logistics.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
function ready(){const s=createGame();s.campaign.act=5;s.humanCoalitionLogistics=createHumanCoalitionLogistics(s);s.testConsent=true;for(const [id,b] of Object.entries(s.campaign.factions)){b.biomass=5000;b.knownSites=s.sites.map(t=>t.id);}return s;}
const forceRun=(s,seconds,a)=>{for(let t=0;t<seconds;t++){s.elapsed++;forcesTick(s,{},1,a);}};
const api={humanCoalitionAllies:(s,a,b,p)=>s.testConsent&&p.coalitionId==='c1'&&['combine','directorate','cities','renewal'].includes(a)&&['combine','directorate','cities','renewal'].includes(b)&&['plateau','floodplain','coast','foundry'].includes(p.siteId),militaryStrategy:()=>null};
function paid(s,actorId,siteId,count=1){const b=s.campaign.factions[actorId]||s.late.mother;b.biomass-=70*count;b.spent+=70*count;return addGroup(s,{actorId,formId:'warden',siteId,capital:Array(count).fill(70),readiness:1});}
const aid={coalitionId:'c1',actorId:'cities',receivingActorId:'renewal',sourceId:'coast',targetId:'floodplain',kind:'aid',amount:60};
function tick(s,seconds,a=api){s.elapsed+=seconds;humanCoalitionLogisticsTick(s,{},seconds,a);}

test('paid conventional sea aid consumes real funds, takes time, and arrives exactly once without alien marine anatomy',()=>{
 const s=ready(),donor=s.campaign.factions.cities,receiver=s.campaign.factions.renewal,old=donor.biomass,received=receiver.biomass;
 const q=humanCoalitionDispatchQuote(s,aid,api);assert.equal(q.ok,true,q.reason);assert.equal(q.transport.mode,'sea');const r=dispatchHumanCoalition(s,aid,api);assert.equal(r.ok,true,r.reason);assert.equal(donor.biomass,old-q.cost);assert.equal(receiver.biomass,received);
 tick(s,q.transport.duration-1);assert.equal(receiver.biomass,received);tick(s,1);assert.equal(receiver.biomass,received+60);tick(s,100);assert.equal(receiver.biomass,received+60);
 assert.deepEqual(restoreHumanCoalitionLogistics(structuredClone(s.humanCoalitionLogistics),s),s.humanCoalitionLogistics);assert.equal(humanCoalitionReceipt(s,r.nativeSystem,r.id).status,'delivered');
});

test('withdrawn consent returns physical cargo after elapsed passage and retains the charter cost',()=>{
 const s=ready(),b=s.campaign.factions.cities,opening=b.biomass,r=dispatchHumanCoalition(s,aid,api);assert.equal(r.ok,true);tick(s,20);s.testConsent=false;tick(s,1);const j=s.humanCoalitionLogistics.shipments[0];assert.equal(j.status,'returning');assert.equal(b.biomass,opening-r.cost);tick(s,19);assert.equal(j.status,'returning');tick(s,1);assert.equal(j.status,'returned');assert.equal(b.biomass,opening-j.charterCost);assert.equal(j.refund,60);assert.deepEqual(restoreHumanCoalitionLogistics(structuredClone(s.humanCoalitionLogistics),s),s.humanCoalitionLogistics);
});

test('route capacity is finite across paid charters and inland distant atlas edges are not ships',()=>{
 const s=ready();at(s,'coast').industry=2;at(s,'floodplain').industry=2;assert.equal(dispatchHumanCoalition(s,aid,api).ok,true);const q=humanCoalitionDispatchQuote(s,{...aid,coalitionId:'c1',kind:'passengers',count:4000,admissionId:'a1'},{...api,departHumanPassengers(){},arriveHumanPassengers(){},loseHumanPassengers(){}});assert.equal(q.ok,false);assert.match(q.reason,/capacity/);
 assert.equal(humanCoalitionDispatchQuote(s,{...aid,actorId:'combine',sourceId:'foundry',receivingActorId:'cities',targetId:'granary'}, {...api,humanCoalitionAllies:()=>true}).ok,false);
});

test('foreign defense uses existing paid groups, carried supply, real passage, and never changes host authority',()=>{
 const s=ready(),g=paid(s,'combine','foundry'),b=s.campaign.factions.combine,opening=b.biomass,p={coalitionId:'c1',actorId:'combine',receivingActorId:'directorate',sourceId:'foundry',targetId:'plateau',kind:'defend',amount:40,groupIds:[g.id]};
 const r=dispatchHumanCoalition(s,p,api);assert.equal(r.ok,true,r.reason);const o=s.forces.operations.find(o=>o.id===r.id);assert.equal(g.location.kind,'travel');assert.equal(g.location.duration,o.conventionalTransport.duration);assert.equal(b.biomass,opening-r.cost);
 forceRun(s,o.conventionalTransport.duration,api);assert.equal(g.location.siteId,'plateau');assert.equal(o.status,'holding');const reserve=b.biomass;
 forceRun(s,180,api);assert.equal(o.status,'won');assert.equal(at(s,'plateau').owner,'directorate');assert.equal(g.actorId,'combine');assert.equal(g.location.kind,'travel');assert.equal(g.location.to,'foundry');assert.equal(b.biomass,reserve,'no remote allied treasury refill');assert.equal(s.forces.occupations.length,0);assert.deepEqual(restoreForces(structuredClone(s.forces),s),s.forces);
});

test('consent expiration withdraws only this duty, and forged charter speed or host fields fail restore',()=>{
 const s=ready(),g=paid(s,'combine','foundry'),r=dispatchHumanCoalition(s,{coalitionId:'c1',actorId:'combine',receivingActorId:'directorate',sourceId:'foundry',targetId:'plateau',kind:'escort',amount:40,groupIds:[g.id]},api);assert.equal(r.ok,true,r.reason);
 const raw=structuredClone(s.forces);raw.operations[0].conventionalTransport.duration=1;assert.throws(()=>restoreForces(raw,s));
 s.testConsent=false;s.elapsed+=1;forcesTick(s,{},1,api);assert.equal(s.forces.operations[0].status,'withdrawn');assert.equal(g.actorId,'combine');assert.equal(at(s,'plateau').owner,'directorate');
});

test('actual coalition guards protect a foreign host against an unrelated native attack',()=>{
 const run=guard=>{const s=ready();at(s,'foundry').lineage=true;s.late.mother.biomass=10000;s.late.mother.spent=0;s.late.mother.elapsed=0;
 if(guard){const g=paid(s,'combine','foundry',4);const r=dispatchHumanCoalition(s,{coalitionId:'c1',actorId:'combine',receivingActorId:'directorate',sourceId:'foundry',targetId:'plateau',kind:'defend',amount:100,groupIds:[g.id]},api);assert.equal(r.ok,true,r.reason);s.elapsed+=45;forcesTick(s,{},45,api);}
 const enemy=paid(s,'mother','foundry',2);const r=launchOperation(s,{actorId:'mother',kind:'secure',sourceId:'foundry',siteId:'plateau',groupIds:[enemy.id],support:100},api);assert.equal(r.ok,true,r.message);s.elapsed+=60;forcesTick(s,{},60,api);s.elapsed+=5;forcesTick(s,{},5,api);return {readiness:enemy.readiness,capital:enemy.capital.length,owner:at(s,'plateau').owner};};
 const unguarded=run(false),guarded=run(true);assert.ok(guarded.capital<unguarded.capital||guarded.readiness<unguarded.readiness);assert.equal(guarded.owner,'directorate');
});

test('passengers use an already-paid native manifest and cannot arrive before the actual charter',()=>{
 const s=ready(),source=at(s,'coast'),target=at(s,'floodplain'),opening=source.population,destination=target.population;let manifest=null,losses=0;
 const a={...api,departHumanPassengers(s,p){const t=humanPassengerTransport(s,p.transportId);assert.ok(t.paid>0);assert.ok(t.arrivalAt>s.elapsed);assert.equal(t.status,'preparing');source.population-=p.count;manifest={id:'manifest-1',count:p.count};return{ok:true,manifestId:manifest.id,count:manifest.count};},arriveHumanPassengers(s,id,to){assert.equal(id,manifest.id);assert.equal(humanPassengerTransport(s,s.humanCoalitionLogistics.shipments[0].id).status,'arrived');at(s,to).population+=manifest.count;manifest=null;return{ok:true};},loseHumanPassengers(){losses++;return{ok:true};}};
 const r=dispatchHumanCoalition(s,{...aid,kind:'passengers',amount:undefined,count:500,admissionId:'a1'},a);assert.equal(r.ok,true,r.reason);assert.equal(source.population,opening-500);assert.equal(target.population,destination);tick(s,179,a);assert.ok(manifest);tick(s,1,a);assert.equal(manifest,null);assert.equal(target.population,destination+500);assert.equal(losses,0);assert.deepEqual(restoreHumanCoalitionLogistics(structuredClone(s.humanCoalitionLogistics),s),s.humanCoalitionLogistics);
});

test('finite hinterland package pays its own charter and delivers without a second donor-bank credit',()=>{
 const s=ready(),b=s.campaign.factions.combine;b.biomass=0;let reserve=1000,receipt=null;
 const a={...api,quoteHungerDomainCivicAid:(s,p)=>({ok:reserve>=p.amount&&p.amount<=240}),debitHungerDomainCivicAid(s,p){reserve-=p.amount;receipt={...p,id:'domain-aid-1'};return{ok:true,receiptId:receipt.id,amount:p.amount};},returnHungerDomainCivicAid:()=>({ok:true})};
 const r=dispatchHumanCoalition(s,{coalitionId:'c1',actorId:'combine',receivingActorId:'combine',sourceId:'foundry',targetId:'foundry',kind:'aid',amount:60,fundingDomainId:'europe'},a);assert.equal(r.ok,true,r.reason);assert.equal(b.biomass,0);assert.equal(reserve,1000-r.cost);tick(s,30,a);assert.equal(b.biomass,60);assert.equal(receipt.shipmentId,r.id);assert.deepEqual(restoreHumanCoalitionLogistics(structuredClone(s.humanCoalitionLogistics),s),s.humanCoalitionLogistics);
});

test('joint containment defeats only its bounded military objective without taking civilian authority',()=>{
 const s=ready();Object.assign(at(s,'plateau'),{owned:true,owner:null,administration:'rule',health:1});const attackers=paid(s,'combine','foundry',4),defender=addGroup(s,{actorId:'player',formId:'warden',siteId:'plateau',capital:[70],biomass:4,readiness:.51});
 const r=dispatchHumanCoalition(s,{coalitionId:'c1',actorId:'combine',receivingActorId:'directorate',sourceId:'foundry',targetId:'plateau',kind:'contain',amount:200,groupIds:[attackers.id]},api);assert.equal(r.ok,true,r.reason);forceRun(s,240,api);const o=s.forces.operations.find(o=>o.id===r.id);assert.equal(o.status,'won');assert.equal(at(s,'plateau').owned,true);assert.equal(at(s,'plateau').owner,null);assert.equal(at(s,'plateau').administration,'rule');assert.equal(s.forces.occupations.length,0);assert.equal(s.forces.groups.some(g=>g.id===defender.id),false);assert.ok(s.stats.lost>=70);
});

test('ordinary nonallied operations remain byte-identical with an unrelated scoped coalition callback',()=>{
 const s=ready();at(s,'foundry').lineage=true;s.late.mother.biomass=10000;s.late.mother.spent=0;s.late.mother.elapsed=0;const g=paid(s,'mother','foundry',2);assert.equal(launchOperation(s,{actorId:'mother',kind:'secure',sourceId:'foundry',siteId:'plateau',groupIds:[g.id],support:100},{militaryStrategy:()=>null}).ok,true);const other=structuredClone(s);forceRun(s,100,{militaryStrategy:()=>null});forceRun(other,100,api);assert.deepEqual(s,other);
});


test('a regional charter pays for larger real capacity and locks its quote across subsequent census changes',()=>{
 const s=ready();s.earthCensusProfile='earth-2040-v030';at(s,'coast').population=4000000;at(s,'floodplain').population=9000000;at(s,'coast').industry=60;at(s,'floodplain').industry=60;
 const district=humanCoalitionDispatchQuote(s,{...aid,amount:100},api),regional=humanCoalitionDispatchQuote(s,{...aid,amount:1500,transportTier:'regional'},api);
 assert.equal(district.ok,true);assert.equal(regional.ok,true,regional.reason);const tier=Math.min(regionalCampaignScale(s,at(s,'coast')).multiplier,regionalCampaignScale(s,at(s,'floodplain')).multiplier,100);assert.equal(regional.transport.scaleMultiplier,tier);assert.equal(regional.transport.capacity,1200*tier);assert.ok(regional.transport.cost>district.transport.cost);assert.equal(regional.transport.duration,district.transport.duration+30*Math.ceil(Math.log2(tier)));
 const r=dispatchHumanCoalition(s,{...aid,amount:1500,transportTier:'regional'},api);assert.equal(r.ok,true);at(s,'coast').population=1;assert.deepEqual(restoreHumanCoalitionLogistics(structuredClone(s.humanCoalitionLogistics),s),s.humanCoalitionLogistics);
 const forged=structuredClone(s.humanCoalitionLogistics);forged.shipments[0].scaleMultiplier=1;assert.throws(()=>restoreHumanCoalitionLogistics(forged,s));
});

test('foreign logistics public view requires a published reference and both currently observed endpoints',()=>{
 const s=ready(),r=dispatchHumanCoalition(s,aid,api);at(s,'coast').discovered=true;at(s,'floodplain').discovered=true;
 assert.deepEqual(humanCoalitionLogisticsView(s,{nativeTargetVisible:()=>true}),[]);s.humanCoalitions={contributions:[{nativeSystem:r.nativeSystem,nativeId:r.id}]};
 assert.deepEqual(humanCoalitionLogisticsView(s,{nativeTargetVisible:(s,id)=>id==='coast'}),[]);const [v]=humanCoalitionLogisticsView(s,{nativeTargetVisible:()=>true});assert.equal(v.id,r.id);assert.equal(v.cargo,null);assert.equal(v.lost,null);assert.equal(Object.hasOwn(v,'fundingId'),false);assert.equal(Object.hasOwn(v,'manifestId'),false);
});

