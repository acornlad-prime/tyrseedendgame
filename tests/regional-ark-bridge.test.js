// Prepared native seam fixture, not an earned campaign. Infrastructure and
// route/work capacity are staged; each departure, arrival, consent consumption,
// ark load and landing invokes its real native command/tick implementation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,restoreGame} from '../src/engine.js';
import {anatomy,site} from './helpers/mobility-fixture.js';
import {prepareScopedCivicAccess} from './helpers/prepared-scoped-access.js';
import {planetaryScaleRegions,planetaryScalePopulation,planetaryScaleMovePopulation} from '../src/planetary-scale.js';
import {planetaryCivilizationAction,planetaryCivilizationTick,planetaryCivilizationMigrationConsent,planetaryCivilizationRecordMigration} from '../src/civilization-scale.js';
import {regionalTransportAction,regionalTransportTick,restoreRegionalTransport} from '../src/regional-transport.js';
import {fleetRecord} from '../src/fleet-state.js';
import {settlementView,restoreSettlements} from '../src/settlement.js';
const check=r=>assert.equal(r.ok,true,r.message);
function fixture(){
 const s=createGame('marsh',{initializeMicrobial:false});s.campaign.act=5;s.event=null;s.lifeStory.pending=null;s.selectedSite='orbital';s.elapsed=1;
 for(const id of ['metropolis','orbital','cinderbelt']){Object.assign(site(s,id),{owned:true,discovered:true,health:1,biomass:1e7,administration:'negotiated'});anatomy(s,id,{heart:1,solar:2,cortex:3});}
 prepareScopedCivicAccess(s,'directorate',['orbital']);s.campaign.factions.directorate.relation=60;
 prepareScopedCivicAccess(s,'cities',['metropolis']);s.campaign.factions.cities.relation=60;
 Object.assign(s.late.ark,{built:true,capital:2200,siteId:'orbital',location:'orbital',biomass:1000,passengers:0});
 const banks={'site:metropolis':{biomass:1e9},'site:orbital':{biomass:0}};
 const api={planetaryScaleRegions,planetaryScalePopulation,planetaryScaleMovePopulation,planetaryScaleBank:(_,id)=>banks[id],planetaryScaleHousingCapacity:()=>100000,planetaryScaleWorkCapacity:()=>1e9,planetaryScaleTakeWork:(_,id,n)=>n,planetaryScaleTakeTransport:(_,a,b,n)=>n,planetaryScaleRoute:()=>['site:metropolis','site:orbital'],planetaryCivilizationAccess:()=>'',planetaryCivilizationMigrationConsent:(s,a,b)=>planetaryCivilizationMigrationConsent(s,a,b,api),planetaryCivilizationRecordMigration};
 for(const [regionId,kind]of [['site:metropolis','evacuation'],['site:orbital','service']])check(planetaryCivilizationAction(s,'civilization-negotiate',{regionId,sourceSiteId:regionId.slice(5),kind,inspection:true,withdrawal:true,people:200000},api));
 s.elapsed+=180;planetaryCivilizationTick(s,180,api);
 check(regionalTransportAction(s,'regional-fleet-build',{regionId:'site:metropolis',count:10},api));regionalTransportTick(s,1,api);
 check(regionalTransportAction(s,'regional-order',{batchId:s.regionalTransport.batches[0].id,fromId:'site:metropolis',toId:'site:orbital',kind:'evacuate',amount:200000},api));
 const tick=dt=>{s.elapsed+=dt;regionalTransportTick(s,dt,api);};
 act(s,'speed',{value:s.speed});return{s,api,tick};
}
function roundTrip(s,api){assert.deepEqual(restoreSettlements(structuredClone(s.settlements),s),s.settlements);assert.deepEqual(restoreRegionalTransport(structuredClone(s.regionalTransport),s,api),s.regionalTransport);const restored=restoreGame(JSON.parse(JSON.stringify(s)));assert.deepEqual(restored,s);}

test('real regional arrivals release current housing only at native ark boarding, preserving source and charter',()=>{
 const{s,api,tick}=fixture(),origin=site(s,'metropolis').population,port=site(s).population;
 tick(1);assert.equal(site(s,'metropolis').population,origin-100000);tick(120);
 const r=s.regionalTransport.passengerReceipts[0];assert.equal(r.fromId,'site:metropolis');assert.equal(r.toId,'site:orbital');assert.equal(r.count,100000);assert.equal(r.remainingPeople,100000);assert.ok(s.planetaryCivilization.migrationReceipts.some(x=>x.receiptId===r.consentReceiptId));
 assert.equal(site(s).population,port+100000);roundTrip(s,api);
 check(act(s,'ark-load',{id:'people'}));assert.equal(s.late.ark.passengers,100000);assert.equal(site(s).population,port);assert.equal(s.regionalTransport.arrivals['site:orbital'],0);assert.equal(r.arkBoardedPeople,100000);assert.equal(r.remainingPeople,0);assert.equal(s.regionalTransport.orders[0].delivered,100000);
 const c=s.settlements.cohorts[0];assert.equal(c.regionalArrivalId,r.id);assert.equal(c.regionalPortId,'orbital');assert.equal(c.civicId,null);assert.equal(settlementView(s).cohorts[0].originName,site(s,'metropolis').name);roundTrip(s,api);
 tick(120);tick(120);assert.equal(s.regionalTransport.arrivals['site:orbital'],100000);check(act(s,'ark-load',{id:'people'}));assert.equal(s.late.ark.passengers,200000);assert.equal(site(s).population,port);assert.equal(s.regionalTransport.orders[0].delivered,200000);assert.equal(s.regionalTransport.arkDepartures['site:orbital'],200000);roundTrip(s,api);
});

test('partial boarding, real voyage and offworld landing retain receipt identity without counting the same people twice',async()=>{
 const {tickLateVessel}=await import('../src/late.js');
 const {settlementHabitatCapacity,settlementResidentPopulation}=await import('../src/settlement.js');
 const{s,api,tick}=fixture();tick(1);tick(120);
 // A second prepared vessel-space constraint exercises a partial real load.
 s.late.ark.passengerCapacity=50000;check(act(s,'ark-load',{id:'people'}));
 assert.equal(s.regionalTransport.arrivals['site:orbital'],50000);assert.equal(s.regionalTransport.passengerReceipts[0].remainingPeople,50000);
 s.late.ark.passengerCapacity=3000000;check(act(s,'ark-load',{id:'people'}));
 // Includes the port's genuine native residents after all recorded arrivals.
 assert.equal(s.late.ark.passengers,130000);assert.equal(s.settlements.cohorts.filter(c=>c.regionalArrivalId).reduce((n,c)=>n+c.count,0),100000);
 const local=s.settlements.cohorts.find(c=>!c.regionalPortId);assert.equal(local.count,30000);assert.equal(local.originId,'orbital');assert.equal(local.civicId,'directorate');
 const ids=s.settlements.cohorts.map(c=>c.id),total=s.sites.reduce((n,t)=>n+t.population,0)+s.late.ark.passengers;
 site(s).structures.push({id:'orbital_nursery',cost:1400});site(s).infrastructureCost+=1400;s.discoveries.push('stellar_navigation');
 anatomy(s,'cinderbelt',{canopy_organ:2});check(act(s,'voyage',{id:'cinderbelt'}));
 const duration=s.late.ark.voyage.duration;s.elapsed+=duration;tickLateVessel(s,{},duration,{note(){}});
 assert.equal(s.late.ark.location,'cinderbelt');assert.equal(s.late.ark.voyage,null);
 for(let i=0;i<350;i++)fleetRecord(s,'fixture-history',s.fleet.vessels[0]);
 check(act(s,'settle-passengers'));
 const landing=s.fleet.history.at(-1),detail=JSON.parse(landing.detail);assert.equal(landing.kind,'landed-passengers');assert.equal(landing.amount,130000);assert.equal(detail.regionalPassengers,100000);assert.deepEqual(detail.cohortIds,ids);assert.ok(s.fleet.history.some(h=>h.id===detail.arrivalEventId&&h.kind==='arrived'));assert.ok(s.fleet.history.some(h=>h.id===detail.departureEventId&&h.kind==='departed'));
 assert.equal(s.late.ark.passengers,0);assert.deepEqual(s.settlements.cohorts.map(c=>c.id),ids);assert(s.settlements.cohorts.every(c=>c.location==='site'&&c.siteId==='cinderbelt'));
 assert.equal(settlementResidentPopulation(s,'cinderbelt'),130000);assert.equal(settlementHabitatCapacity(s,'cinderbelt'),200000);assert.equal(s.regionalTransport.arkDepartures['site:orbital'],100000);assert.equal(s.regionalTransport.orders[0].delivered,100000);assert.equal(s.sites.reduce((n,t)=>n+t.population,0)+s.late.ark.passengers,total);roundTrip(s,api);
 // Re-embarking a partial cohort at the stellar shore keeps the same receipt;
 // it is not another Earth departure or another unique evacuee.
 check(act(s,'ark-load',{id:'people'}));assert.equal(s.regionalTransport.arkDepartures['site:orbital'],100000);roundTrip(s,api);
});

test('legacy regional occupants release housing without fabricated source, charter or civic identity',()=>{
 const{s,api,tick}=fixture();tick(1);tick(120);delete s.regionalTransport.passengerReceipts;
 const before=structuredClone(s);roundTrip(s,api);assert.deepEqual(s,before);
 check(act(s,'ark-load',{id:'people'}));const c=s.settlements.cohorts[0];assert.equal(c.originId,null);assert.equal(c.civicId,null);assert.equal(c.consent,'unknown');assert.equal(c.regionalArrivalId,undefined);assert.equal(c.regionalPortId,'orbital');assert.equal(s.regionalTransport.arrivals['site:orbital'],0);assert.equal(s.regionalTransport.orders[0].delivered,100000);roundTrip(s,api);
});

test('port consent refusal is atomic and forged receipt, occupancy and cohort claims fail restoration',()=>{
 const{s,api,tick}=fixture();tick(1);tick(120);s.campaign.factions.directorate.relation=0;const before=structuredClone(s);assert.equal(act(s,'ark-load',{id:'people'}).ok,false);assert.deepEqual(s,before);
 s.campaign.factions.directorate.relation=60;check(act(s,'ark-load',{id:'people'}));roundTrip(s,api);
 for(const mutate of [
  t=>delete t.regionalTransport,
  t=>t.regionalTransport.passengerReceipts[0].remainingPeople++,
  t=>t.regionalTransport.passengerReceipts[0].consentReceiptId='fabricated:consent',
  t=>t.regionalTransport.passengerReceipts[0].fromId='site:orbital',
  t=>t.regionalTransport.arkDepartures['site:orbital']++,
  t=>t.settlements.cohorts[0].regionalArrivalId='regional-voyage-9999',
  t=>t.settlements.cohorts[0].regionalPortId='metropolis',
  t=>t.settlements.cohorts[0].civicId='directorate',
 ]){const raw=structuredClone(s);mutate(raw);assert.throws(()=>restoreGame(raw));}
});
