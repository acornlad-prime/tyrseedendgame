import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {restoreSettlements,validateSettlementUnification} from '../src/settlement.js';
import {regionalTransportAction,regionalTransportTick,regionalTransportTransitPopulation,restoreRegionalTransport,regionalPassengerBoarding,regionalTransportCapturableArrivals} from '../src/regional-transport.js';
import {settlementRegionalCapturedPeople} from '../src/settlement-identity.js';
import {migrationLandingCohorts} from '../src/migration-proof.js';
import {addGroup} from '../src/forces.js';
import {earthDomainsForState,earthSitesForState} from '../src/earth-setting.js';
import {createHungerBiosphere,restoreHungerBiosphere,planetaryAreaTolerance} from '../src/hunger-biosphere.js';
import {createHungerDomains,hungerDomainsAction,hungerDomainsTick,hungerDomainsBiomassDemand,restoreHungerDomains,hungerDomainsExportPlanetaryFront} from '../src/hunger-domains.js';
import {restoreLifeAccount,lifeAccountView} from '../src/life-account.js';
import {planetaryDomainEcologicalImpact} from '../src/planetary-scale-ecology.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
import {ensurePlanetaryTheaters,withdrawPlanetaryTheaterMaterial,transferPlanetaryTheaterPeople,controlPlanetaryTheaterArea,planetaryTheaterDomainTotals,restorePlanetaryTheaters,planetaryTheaterNamedSites,controlPlanetaryNamedSite,transferPlanetaryNamedPeople,withdrawPlanetaryNamedMaterial,planetaryWorldRemainderProof,planetaryNativeRemainderView,withdrawPlanetaryNativeRemainderMaterial,transferPlanetaryNativeRemainderPeople,planetaryTheaterAvailablePeople} from '../src/planetary-theaters.js';
const sum=xs=>xs.reduce((a,b)=>a+b,0),near=(a,b)=>assert.ok(Math.abs(a-b)<=Math.max(1e-6,Math.abs(b)*1e-13),`${a} != ${b}`);
function setup(){const s=createGame();s.campaign.act=4;s.discoveries.push('planetary_metabolism','language');s.event=null;s.hungerDomains=createHungerDomains(s);s.hungerBiosphere=createHungerBiosphere(s);return s;}
function roundTrip(s){const c=structuredClone(s);c.hungerBiosphere=restoreHungerBiosphere(c.hungerBiosphere,c);c.hungerDomains=restoreHungerDomains(c.hungerDomains,c);c.lifeAccount=restoreLifeAccount(c.lifeAccount,c);c.planetaryTheaters=restorePlanetaryTheaters(c.planetaryTheaters,c);assert.deepEqual(c.planetaryTheaters,s.planetaryTheaters);return c;}
function tick(s,dt=1){s.elapsed+=dt;const siteRates=Object.fromEntries(s.sites.map(t=>[t.id,{hungerDomainsUpkeep:hungerDomainsBiomassDemand(s,t),maintenanceFactor:1,service:1}]));hungerDomainsTick(s,{siteRates,hungerDomainsRates:Object.fromEntries(s.hungerDomains.jobs.map(j=>[j.id,{rate:1}]))},dt,{});}
function front(s){const t=s.sites.find(t=>t.id==='foundry');Object.assign(t,{owned:true,discovered:true,ruined:false,health:1,biomass:1e8,administration:'rule'});const g=addGroup(s,{formId:'warden',siteId:t.id,capital:Array(80).fill(40),biomass:1000});assert.equal(hungerDomainsAction(s,'life-hunger-domain-start',{domainId:'europe',mode:'harvest',siteId:t.id,groupIds:[g.id],confirm:true},{frontierSpaceReason:()=>''}).ok,true);return s.hungerDomains.jobs[0];}
function reach(s,j,status){for(let i=0;i<10000&&j.status!==status;i++)tick(s);assert.equal(j.status,status,j.reason);}

test('28 situated partitions promote exactly the current owner, not another Earth or named census',()=>{const s=setup(),before=structuredClone(s.hungerDomains);assert.equal(ensurePlanetaryTheaters(s).ok,true);assert.equal(PLANETARY_THEATERS.length,28);assert.deepEqual(s.hungerDomains,before);for(const d of earthDomainsForState(s)){const a=planetaryTheaterDomainTotals(s,d.id);near(a.stockKg,before.domains[d.id].stock);assert.equal(a.population,before.domains[d.id].population);near(a.initialAreaKm2,d.areaKm2);}const named=sum(Object.values(earthSitesForState(s)).map(t=>t.population||0)),population=sum(Object.values(s.planetaryTheaters.theaters).map(r=>r.population));assert.equal(named+population,9200000000);const old=structuredClone(s);assert.equal(ensurePlanetaryTheaters(s).created,false);assert.deepEqual(s,old);roundTrip(s);for(const d of PLANETARY_THEATERS){assert.ok(d.authorityNames.length&&d.productiveBase&&d.ecology&&Number.isFinite(d.latitude));for(const n of d.neighborIds)assert.ok(PLANETARY_THEATERS.find(x=>x.id===n).neighborIds.includes(d.id));}});

test('ecological differentiation repartitions current stock without a bonus and finite source withdrawal debits every owner',()=>{const s=setup();ensurePlanetaryTheaters(s);const a=s.planetaryTheaters.theaters.af_central,b=s.planetaryTheaters.theaters.af_north;assert.ok(a.initialStockKg/a.initialAreaKm2>b.initialStockKg/b.initialAreaKm2);const before=s.hungerDomains.domains.ocean.stock,t=s.planetaryTheaters.theaters.ocn_n_pacific;const paid=withdrawPlanetaryTheaterMaterial(s,t.id,1e10,{kind:'convert',sourceId:'test-feeding',maxAreaKm2:2});assert.ok(paid.ok&&paid.amountKg>0&&paid.areaKm2<=2);near(before,s.hungerDomains.domains.ocean.stock+paid.amountKg);near(t.initialStockKg,t.stockKg+paid.amountKg);assert.equal(t.population,0);near(s.hungerBiosphere.domains.ocean.convertedArea,paid.areaKm2);roundTrip(s);const forged=structuredClone(s.planetaryTheaters);forged.theaters.ocn_n_pacific.stockKg+=100;assert.throws(()=>restorePlanetaryTheaters(forged,s));});

test('capture, explicit death, consumption and evacuation preserve people without automatic food',()=>{const s=setup();ensurePlanetaryTheaters(s);const a=s.planetaryTheaters.theaters.eu_atlantic,b=s.planetaryTheaters.theaters.af_north,ap=a.population,bp=b.population,stock=a.stockKg,sourcePopulation=s.hungerDomains.domains.europe.population;assert.equal(transferPlanetaryTheaterPeople(s,a.id,100,{kind:'capture'}).people,100);assert.equal(a.captured,100);assert.equal(a.population,ap-100);assert.equal(s.hungerDomains.domains.europe.population,sourcePopulation-100);assert.equal(a.stockKg,stock);assert.equal(transferPlanetaryTheaterPeople(s,a.id,30,{kind:'consume',source:'captured'}).people,30);assert.equal(transferPlanetaryTheaterPeople(s,a.id,20,{kind:'kill',source:'captured'}).people,20);assert.equal(transferPlanetaryTheaterPeople(s,a.id,10,{kind:'evacuate',source:'captured',targetId:b.id}).people,10);assert.equal(transferPlanetaryTheaterPeople(s,a.id,15,{kind:'evacuate'}).people,15);assert.equal(a.captured,40);assert.equal(a.displaced,15);assert.equal(b.population,bp+10);assert.equal(a.stockKg,stock);assert.equal(s.hungerDomains.domains.europe.residentsLost,50);const view=lifeAccountView(s);assert.equal(view.groups[0].metrics.find(m=>m.id==='losses').value,50);assert.equal(view.groups[0].metrics.find(m=>m.id==='consumed').value,30);roundTrip(s);});

test('quarter-second national outcomes use bounded compact ranges, not one record per tick',()=>{const s=setup();ensurePlanetaryTheaters(s);for(let i=0;i<9000;i++){s.elapsed+=.25;assert.equal(transferPlanetaryTheaterPeople(s,'as_south',1,{kind:'capture'}).ok,true);assert.equal(transferPlanetaryTheaterPeople(s,'as_south',1,{kind:'consume',source:'captured'}).ok,true);}assert.equal(s.lifeAccount.sourceRanges.length,2);assert.equal(s.lifeAccount.receipts.length,0);assert.equal(s.planetaryTheaters.history.length,96);assert.equal(s.planetaryTheaters.theaters.as_south.consumed,9000);roundTrip(s);});

test('an already paid active tract stays disjoint and may finish after promotion',()=>{const s=setup(),j=front(s);reach(s,j,'working');tick(s,10);const priorArea=j.affectedArea,priorStock=s.hungerDomains.domains.europe.stock;ensurePlanetaryTheaters(s);const totals=planetaryTheaterDomainTotals(s,'europe'),d=earthDomainsForState(s).find(d=>d.id==='europe');near(totals.initialAreaKm2,d.areaKm2-j.targetArea);assert.ok(totals.stockKg<priorStock);const theaterSnapshot=structuredClone(s.planetaryTheaters);reach(s,j,'completed');assert.ok(j.affectedArea>priorArea);assert.deepEqual(s.planetaryTheaters,theaterSnapshot);roundTrip(s);assert.match(hungerDomainsAction(s,'life-hunger-domain-start',{domainId:'europe',mode:'harvest',siteId:'foundry',groupIds:j.groupIds,confirm:true},{}).message,/planetary invasion/);});

test('completed earned field anatomy exports once and still validates its original material proof',()=>{const s=setup(),j=front(s);reach(s,j,'completed');tick(s,1);ensurePlanetaryTheaters(s);const capital=j.frontCapital,fuel=j.remoteFuel,stock=s.hungerDomains.domains.europe.stock;const out=hungerDomainsExportPlanetaryFront(s,j.id,{theaterId:'eu_central',capitalKg:capital*.7,fuelKg:fuel*.5});assert.equal(out.ok,true,out.message);near(j.frontCapital,capital*.3);near(j.remoteFuel,fuel*.5);assert.equal(s.hungerDomains.domains.europe.stock,stock);assert.equal(hungerDomainsExportPlanetaryFront(s,j.id,{theaterId:'eu_central',capitalKg:1}).ok,false);roundTrip(s);});

test('control and actual supplied recapture do not grant stock, people or a second surface',()=>{const s=setup();ensurePlanetaryTheaters(s);const r=s.planetaryTheaters.theaters.na_us,before=structuredClone(r);assert.equal(controlPlanetaryTheaterArea(s,r.id,100).areaKm2,100);assert.equal(controlPlanetaryTheaterArea(s,r.id,-40).areaKm2,-40);assert.equal(r.controlledAreaKm2,60);assert.equal(r.population,before.population);assert.equal(r.stockKg,before.stockKg);roundTrip(s);});


test('promotion preserves pending identity, passenger loading and gross migrant arrival ownership',()=>{const s=setup(),r=s.hungerDomains.domains.europe;const original=r.population;s.domainUnification={jobs:[{id:'existing-identity',kind:'unify',domainId:'europe',status:'building',count:100000,processed:40000}]};s.regionalTransport={orders:[{fromId:'domain:europe',loading:{people:120000}}],arrivals:{'domain:europe':230000}};ensurePlanetaryTheaters(s);assert.equal(s.planetaryTheaters.domains.europe.protectedPopulationAtPromotion,410000);assert.equal(planetaryTheaterDomainTotals(s,'europe').population,original-410000);assert.equal(r.population,original);assert.equal(restorePlanetaryTheaters(s.planetaryTheaters,s).domains.europe.retainedPopulation,410000);});

test('named strongholds keep actual census and finite material, with protected cohorts outside capture',()=>{const s=setup();ensurePlanetaryTheaters(s);const t=s.sites.find(t=>t.id==='foundry'),before=t.population,stock=t.feedstock,domain=structuredClone(s.hungerDomains.domains.europe);s.evolutionSociety={households:[{siteId:'foundry',status:'home'}]};s.regionalTransport.arrivals={'site:foundry':8};const row=planetaryTheaterNamedSites(s,'eu_central').find(x=>x.siteId==='foundry');assert.equal(row.population,before);assert.equal(row.protectedPopulation,10);assert.equal(transferPlanetaryNamedPeople(s,'foundry',20,{kind:'capture'}).ok,false);assert.equal(controlPlanetaryNamedSite(s,'foundry',{theaterId:'eu_central',operationId:'paid-stronghold-test'}).ok,true);assert.equal(transferPlanetaryNamedPeople(s,'foundry',before,{kind:'capture'}).people,before-10);assert.equal(t.population,10);assert.equal(s.planetaryTheaters.namedSites.foundry.captured,before-10);assert.equal(transferPlanetaryNamedPeople(s,'foundry',100,{kind:'consume',source:'captured'}).people,100);assert.equal(s.planetaryTheaters.namedSites.foundry.consumed,100);const take=withdrawPlanetaryNamedMaterial(s,'foundry',1000,{sourceId:'paid-feeding'});assert.equal(take.ok,true);near(t.feedstock+take.amountKg,stock);assert.deepEqual(s.hungerDomains.domains.europe,domain);roundTrip(s);const view=lifeAccountView(s);assert.equal(view.groups[0].metrics.find(m=>m.id==='consumed').value,100);});

test('named evacuations move one existing census, while displaced custody remains alive once',()=>{const s=setup();ensurePlanetaryTheaters(s);controlPlanetaryNamedSite(s,'foundry',{theaterId:'eu_central',operationId:'paid-stronghold-test'});const a=s.sites.find(t=>t.id==='foundry'),b=s.sites.find(t=>t.id==='plateau'),before=a.population+b.population;assert.equal(transferPlanetaryNamedPeople(s,'foundry',80,{kind:'evacuate',targetSiteId:'plateau'}).people,80);assert.equal(a.population+b.population,before);assert.equal(transferPlanetaryNamedPeople(s,'foundry',20,{kind:'evacuate'}).people,20);assert.equal(a.population+b.population+s.planetaryTheaters.namedSites.foundry.displaced,before);assert.equal(transferPlanetaryNamedPeople(s,'foundry',20,{kind:'evacuate',source:'displaced',targetSiteId:'plateau'}).people,20);assert.equal(a.population+b.population,before);assert.equal(s.planetaryTheaters.namedSites.foundry.displaced,0);roundTrip(s);});


test('pre-existing district depletion uses this life’s actual density and remains outside new theater ground',()=>{const s=setup(),d=earthDomainsForState(s).find(x=>x.id==='europe'),kg=100*d.nativeFraction*2000000;s.planetaryScale.domains.europe.withdrawnKg=kg;s.hungerDomains.domains.europe.stock-=kg;near(planetaryDomainEcologicalImpact(s,'europe').consumedArea,100);ensurePlanetaryTheaters(s);near(planetaryTheaterDomainTotals(s,'europe').initialAreaKm2,d.areaKm2-100);near(planetaryTheaterDomainTotals(s,'europe').stockKg,s.hungerDomains.domains.europe.stock);assert.doesNotThrow(()=>restorePlanetaryTheaters(s.planetaryTheaters,s));const proof=planetaryWorldRemainderProof(s);near(proof.totals.nativeStockKg,sum(Object.values(s.hungerDomains.domains).map(r=>r.stock))+sum(s.sites.filter(t=>t.id in {hollow:1,marsh:1,quarry:1,reservoir:1,city:1,ridge:1,uplands:1,coast:1,floodplain:1,granary:1,forest:1,foundry:1,plateau:1,metropolis:1,archipelago:1,saltfront:1,shield:1,caldera:1,desert:1,southern:1,icevault:1,abyss:1,meridian:1,orbital:1}).map(t=>t.feedstock)));assert.equal(proof.noRemainingGeographicPeople,false);});


test('resolved retained native source can be explicitly processed without repartition or duplicate matter',()=>{const s=setup(),j=front(s);reach(s,j,'working');tick(s,5);ensurePlanetaryTheaters(s);const assigned=structuredClone(s.planetaryTheaters.theaters);assert.equal(withdrawPlanetaryNativeRemainderMaterial(s,'europe',100).ok,false);assert.equal(hungerDomainsAction(s,'life-hunger-domain-return',{id:j.id},{}).ok,true);reach(s,j,'returned');const q=planetaryNativeRemainderView(s,'europe');assert.ok(q.availableStockKg>0&&q.availablePopulation>0,q.disabledReason);const before=s.hungerDomains.domains.europe.stock;const take=withdrawPlanetaryNativeRemainderMaterial(s,'europe',q.availableStockKg,{sourceId:'metabolism:eu_central'});assert.equal(take.ok,true,take.message);near(before,s.hungerDomains.domains.europe.stock+take.amountKg);assert.equal(transferPlanetaryNativeRemainderPeople(s,'europe',q.availablePopulation,{kind:'capture'}).people,q.availablePopulation);assert.equal(transferPlanetaryNativeRemainderPeople(s,'europe',q.availablePopulation,{kind:'consume',source:'captured'}).people,q.availablePopulation);assert.deepEqual(s.planetaryTheaters.theaters,assigned);assert.equal(planetaryNativeRemainderView(s,'europe').population,0);roundTrip(s);});

test('war crews and embarked passengers are protected in the one actual living pool',()=>{const s=setup();ensurePlanetaryTheaters(s);const r=s.planetaryTheaters.theaters.eu_atlantic,before=r.population;s.planetaryWar={formations:[{id:'crew',status:'active',populationTheaterId:r.id,personnel:50,transitPeople:0}]};assert.equal(planetaryTheaterAvailablePeople(s,r.id),before-50);assert.equal(transferPlanetaryTheaterPeople(s,r.id,70,{kind:'evacuate',sourceId:'crew'}).people,70);s.planetaryWar.formations[0].status='moving';s.planetaryWar.formations[0].transitPeople=70;assert.equal(planetaryTheaterAvailablePeople(s,r.id,{source:'displaced'}),0);assert.equal(transferPlanetaryTheaterPeople(s,r.id,70,{kind:'kill',source:'displaced'}).people,0);assert.equal(transferPlanetaryTheaterPeople(s,r.id,70,{kind:'evacuate',source:'displaced',targetId:'eu_central',sourceId:'crew'}).people,70);assert.equal(r.displaced,0);assert.equal(r.population,before-70);s.planetaryWar.formations=[];roundTrip(s);});


test('displaced people can be recaptured or return to the same census without self-target overwrite',()=>{const s=setup();ensurePlanetaryTheaters(s);const r=s.planetaryTheaters.theaters.eu_atlantic,initial=r.population;assert.equal(transferPlanetaryTheaterPeople(s,r.id,100,{kind:'evacuate'}).people,100);assert.equal(transferPlanetaryTheaterPeople(s,r.id,20,{kind:'capture',source:'displaced'}).people,20);assert.equal(transferPlanetaryTheaterPeople(s,r.id,20,{kind:'consume',source:'captured'}).people,20);assert.equal(transferPlanetaryTheaterPeople(s,r.id,80,{kind:'evacuate',source:'displaced',targetId:r.id}).people,80);assert.equal(r.population,initial-20);assert.equal(r.displaced,0);assert.equal(r.captured,0);assert.equal(r.consumed,20);roundTrip(s);});

test('already earned native control survives promotion without conquering our own site and is rechecked after recapture',()=>{const s=setup(),t=s.sites.find(t=>t.id==='coast');Object.assign(t,{owned:true,discovered:true,health:1,ruined:false,administration:'rule'});ensurePlanetaryTheaters(s);assert.equal(s.planetaryTheaters.namedSites.coast.controlOrigin,'native');assert.equal(planetaryTheaterNamedSites(s,'sa_southern').find(r=>r.siteId==='coast').controlled,true);const before=t.feedstock;t.owned=false;assert.equal(planetaryTheaterNamedSites(s,'sa_southern').find(r=>r.siteId==='coast').controlled,false);assert.equal(withdrawPlanetaryNamedMaterial(s,'coast',100).ok,false);assert.equal(t.feedstock,before);t.owned=true;t.administration='access';assert.equal(planetaryTheaterNamedSites(s,'sa_southern').find(r=>r.siteId==='coast').controlled,false);t.owner='mother';t.administration='rule';assert.equal(planetaryTheaterNamedSites(s,'sa_southern').find(r=>r.siteId==='coast').controlled,false);roundTrip(s);});


function landed(s,id,count,siteId='coast'){s.settlements.serial=Math.max(s.settlements.serial,Number(id.split('-')[1]));const c={id,count,originId:'coast',civicId:'cities',consent:'voluntary',location:'site',siteId,embarkedAt:0,settledAt:0};s.settlements.cohorts.push(c);return c;}

test('living-owner proof counts custody and real travel once, not historic manifests or vessel aliases',()=>{
 const s=setup();ensurePlanetaryTheaters(s);landed(s,'passenger-1',100);
 s.swarmRaids={records:[{id:'raid',remaining:3,targetId:'city',location:{kind:'site',siteId:'coast'},status:'held'}]};
 s.communityHuntLedger={records:[{caseId:'hunt',remaining:4,bodySiteId:'coast',communityId:'city',state:'held',returnJourney:{status:'travelling',destinationId:'city'}}]};
 s.visitorCustody={state:'held',sourceId:'visitor',siteId:'hollow'};
 s.institutions.passengerManifests=[{id:'civic-live',count:5,status:'travelling',sourceId:'coast',targetId:'uplands',cohorts:[{count:5}]},{id:'civic-old',count:100,status:'arrived'}];
 s.regionalTransport.voyages=[{id:'regional-live',people:6,fromId:'domain:europe',toId:'site:coast',status:'outbound'}];s.regionalTransport.orders=[{fromId:'site:coast',loading:{people:20}}];s.regionalTransport.arrivals={'site:coast':40};
 const c=landed(s,'passenger-2',7);c.location='ark';c.siteId=null;s.fleet.vessels[0].body.location='coast';s.fleet.vessels[0].body.passengers=7;s.late.ark.passengers=7;
 const q=planetaryWorldRemainderProof(s),o=q.otherLivingOwners;
 assert.equal(o.totals.outsideNativeCensusPeople,26);assert.equal(o.totals.unresolvedEarthPeople,11);assert.equal(o.totals.unresolvedTransitPeople,15);assert.equal(o.totals.independentResidentCohortPeople,100);assert.equal(o.rows.filter(r=>r.owner==='institutions.passengerManifests').length,1);assert.equal(q.totals.allLocatedLivingPeople,q.totals.nativePopulation+26);assert.equal(o.rows.filter(r=>r.owner==='settlements.cohorts').reduce((n,r)=>n+r.count,0),107);
});

test('launch alone is not escape; real offworld location and living incorporation stay explicit',()=>{
 const s=setup();ensurePlanetaryTheaters(s);const offworld=s.sites.find(t=>t.act===5),c=landed(s,'passenger-1',20);c.location='ark';c.siteId=null;const v=s.fleet.vessels[0];v.body.location='coast';v.body.launched=true;v.body.voyage={from:'coast',to:offworld.id,progress:1,duration:50};
 s.hungerUnification={tissues:[{id:'local',count:10,siteId:'coast',status:'suspended'},{id:'dead',count:99,siteId:'coast',status:'lost'}]};s.domainUnification={tissues:[{id:'regional',count:11,domainId:'europe',districtId:'district',siteId:'foundry',status:'supported'}]};s.planetaryScale.transfers=[{id:'regional-conversion',regionId:'domain:asia',outcome:'forced',livingPopulation:12},{id:'identity-receipt',identityKind:'unified',delta:-11,regionId:'domain:europe'}];s.hungerIncorporation={batches:[{id:'local-conversion',siteId:'coast',count:13,status:'supported'}],jobs:[]};
 let q=planetaryWorldRemainderProof(s);assert.equal(q.otherLivingOwners.totals.unresolvedTransitPeople,20);assert.equal(q.otherLivingOwners.totals.escapedOffworldPeople,0);assert.equal(q.otherLivingOwners.totals.incorporatedLivingPeople,46);assert.equal(q.otherLivingOwners.totals.incorporatedNativeCensusPeople,13);assert.equal(q.totals.allLocatedLivingPeople,q.totals.nativePopulation+53);assert.equal(q.totals.independentEarthAndTransitPeople,q.totals.nativePopulation-13+20);
 v.body.voyage=null;v.body.location=offworld.id;q=planetaryWorldRemainderProof(s);assert.equal(q.otherLivingOwners.totals.escapedOffworldPeople,20);assert.equal(q.otherLivingOwners.totals.unresolvedTransitPeople,0);c.location='site';c.siteId=offworld.id;assert.equal(planetaryWorldRemainderProof(s).otherLivingOwners.totals.escapedOffworldPeople,20);
});

test('occupied landed cohorts transfer into living custody with bounded native provenance and exact restore',()=>{
 const s=setup();ensurePlanetaryTheaters(s);const t=s.sites.find(t=>t.id==='coast');t.population=100;landed(s,'passenger-1',100);controlPlanetaryNamedSite(s,t.id,{theaterId:'sa_southern',operationId:'actual-battle'});
 assert.equal(planetaryTheaterNamedSites(s).find(r=>r.siteId===t.id).eligibleResidentCohortPopulation,100);assert.equal(transferPlanetaryNamedPeople(s,t.id,100,{kind:'consume'}).people,0);
 const stock=t.feedstock;for(let i=0;i<100;i++){s.elapsed+=.25;assert.equal(transferPlanetaryNamedPeople(s,t.id,1,{kind:'capture'}).people,1);}
 assert.equal(t.population,0);assert.equal(t.feedstock,stock);assert.equal(s.settlements.cohorts[0].location,'captured');assert.equal(s.settlements.cohorts[0].count,0);assert.equal(s.settlements.planetaryCaptures.length,1);assert.equal(s.settlements.planetaryCaptures[0].count,100);assert.equal(s.planetaryTheaters.namedSites.coast.captured,100);
 assert.deepEqual(restoreSettlements(s.settlements,s),s.settlements);assert.equal(validateSettlementUnification(s),true);roundTrip(s);
 const before=planetaryWorldRemainderProof(s).totals.allLocatedLivingPeople;assert.equal(transferPlanetaryNamedPeople(s,t.id,100,{kind:'consume',source:'captured'}).people,100);assert.equal(planetaryWorldRemainderProof(s).totals.allLocatedLivingPeople,before-100);assert.equal(s.settlements.planetaryCaptures[0].count,100);validateSettlementUnification(s);
 const forged=structuredClone(s);forged.settlements.planetaryCaptures[0].count=101;assert.throws(()=>validateSettlementUnification(forged));
});

test('capture cannot steal landed portraits, identity work, active collective commitments or loading reservations',()=>{
 for(const protect of [s=>s.hungerUnification={jobs:[{sourceCohortId:'passenger-1',status:'building'}]},s=>s.settlements.programs=[{cohortIds:['passenger-1'],status:'active'}],s=>s.evolutionSociety={households:[{id:'portrait',cohortId:'passenger-1',status:'home',siteId:'coast'}]},s=>s.regionalTransport.orders=[{fromId:'site:coast',loading:{people:100}}],s=>s.lifeRhythm={orders:[{kind:'evacuation',enabled:true,siteId:'coast',cohortIds:['passenger-1']}]}]){
  const s=setup();ensurePlanetaryTheaters(s);s.sites.find(t=>t.id==='coast').population=100;landed(s,'passenger-1',100);protect(s);controlPlanetaryNamedSite(s,'coast',{theaterId:'sa_southern',operationId:'battle'});assert.equal(transferPlanetaryNamedPeople(s,'coast',100,{kind:'capture'}).people,0);assert.equal(s.settlements.cohorts[0].count,100);
 }
});

// Actual regional transport actions produce these arrival owners. The narrow
// API supplies deterministic paid banks/corridor work, not invented passengers.
function completedRegionalArrival(s,toId,count=100){
 const fromId='site:coast',banks=Object.fromEntries([fromId,toId].map(id=>[id,{biomass:1e8}]));
 const target=id=>id.startsWith('domain:')?s.hungerDomains.domains[id.slice(7)]:s.sites.find(t=>t.id===id.slice(5));
 s.planetaryCivilization.agreements.push({id:'test-migration',kind:'evacuation',regionId:fromId});
 const api={planetaryScaleRegions:()=>[...s.sites.map(t=>({id:`site:${t.id}`,siteId:t.id,population:t.population})),...Object.keys(s.hungerDomains.domains).map(id=>({id:`domain:${id}`,domainId:id,population:s.hungerDomains.domains[id].population}))],planetaryScaleBank:(_,id)=>banks[id],planetaryScalePopulation:(_,id)=>target(id).population,planetaryScaleMovePopulation:(_,id,delta,receiptId)=>{target(id).population+=delta;if(id.startsWith('domain:'))s.planetaryScale.domains[id.slice(7)].populationDelta+=delta;s.planetaryScale.transfers.push({id:receiptId,regionId:id,delta,at:s.elapsed});return {ok:true};},planetaryScaleHousingCapacity:()=>1e6,planetaryScaleWorkCapacity:()=>1e9,planetaryScaleTakeWork:(_,id,n)=>n,planetaryScaleRoute:(_,from,to)=>[from,to],planetaryScaleTakeTransport:(_,from,to,n)=>n,planetaryCivilizationAccess:()=>'',planetaryCivilizationMigrationConsent:()=>({allowed:true,remainingPeople:1e6,agreementId:'test-migration'}),planetaryCivilizationRecordMigration:(_,agreementId,count,receiptId)=>s.planetaryCivilization.migrationReceipts.push({agreementId,count,receiptId})};
 const advance=dt=>{s.elapsed+=dt;regionalTransportTick(s,dt,api);};
 assert.equal(regionalTransportAction(s,'regional-fleet-build',{regionId:fromId,count:1},api).ok,true);advance(1);
 assert.equal(regionalTransportAction(s,'regional-order',{batchId:s.regionalTransport.batches[0].id,fromId,toId,kind:'evacuate',amount:count},api).ok,true);advance(1);assert.equal(regionalTransportTransitPopulation(s),count);advance(120);advance(120);assert.equal(s.regionalTransport.arrivals[toId],count);assert.deepEqual(restoreRegionalTransport(s.regionalTransport,s,api),s.regionalTransport);return {api,advance};
}

test('completed site migrants retire only captured occupancy and retain their original arrival receipt',()=>{
 const s=setup(),{api}=completedRegionalArrival(s,'site:foundry');ensurePlanetaryTheaters(s);controlPlanetaryNamedSite(s,'foundry',{theaterId:'eu_central',operationId:'paid-arrival-capture'});
 const t=s.sites.find(t=>t.id==='foundry'),before=t.population,receipt=structuredClone(s.regionalTransport.passengerReceipts[0]);
 assert.equal(planetaryTheaterNamedSites(s).find(r=>r.siteId===t.id).eligibleArrivedPopulation,100);
 assert.equal(transferPlanetaryNamedPeople(s,t.id,before-100+40,{kind:'capture'}).people,before-60);assert.equal(t.population,60);assert.equal(s.regionalTransport.arrivals['site:foundry'],60);assert.equal(s.regionalTransport.passengerReceipts[0].remainingPeople,60);assert.equal(s.regionalTransport.passengerReceipts[0].count,receipt.count);assert.equal(s.regionalTransport.orders[0].delivered,100);assert.equal(s.regionalTransport.lostPopulation,0);
 assert.equal(s.regionalTransport.planetaryCaptures['site:foundry'].receipts[receipt.id],40);assert.deepEqual(restoreRegionalTransport(s.regionalTransport,s,api),s.regionalTransport);roundTrip(s);
 assert.equal(transferPlanetaryNamedPeople(s,t.id,100,{kind:'consume'}).people,0);assert.equal(transferPlanetaryNamedPeople(s,t.id,60,{kind:'capture'}).people,60);assert.equal(s.regionalTransport.arrivals['site:foundry'],0);assert.equal(s.regionalTransport.planetaryCaptures['site:foundry'].count,100);assert.deepEqual(restoreRegionalTransport(s.regionalTransport,s,api),s.regionalTransport);
 const forged=structuredClone(s.regionalTransport);forged.planetaryCaptures['site:foundry'].receipts[receipt.id]--;assert.throws(()=>restoreRegionalTransport(forged,s,api));
});

test('completed domain migrants remain outside promoted theaters and enter native custody exactly once',()=>{
 const s=setup(),{api}=completedRegionalArrival(s,'domain:europe');ensurePlanetaryTheaters(s);const assigned=structuredClone(s.planetaryTheaters.theaters),q=planetaryNativeRemainderView(s,'europe');assert.equal(q.population,100);assert.equal(q.eligibleArrivedPopulation,100);assert.equal(q.availablePopulation,100);assert.equal(transferPlanetaryNativeRemainderPeople(s,'europe',100,{kind:'consume'}).people,0);
 const before=s.hungerDomains.domains.europe.population;assert.equal(transferPlanetaryNativeRemainderPeople(s,'europe',40,{kind:'capture'}).people,40);assert.equal(s.hungerDomains.domains.europe.population,before-40);assert.equal(s.regionalTransport.arrivals['domain:europe'],60);assert.equal(planetaryNativeRemainderView(s,'europe').population,60);assert.deepEqual(s.planetaryTheaters.theaters,assigned);assert.equal(s.planetaryTheaters.nativeRemainders.europe.captured,40);assert.deepEqual(restoreRegionalTransport(s.regionalTransport,s,api),s.regionalTransport);roundTrip(s);
 assert.equal(transferPlanetaryNativeRemainderPeople(s,'europe',60,{kind:'capture'}).people,60);assert.equal(transferPlanetaryNativeRemainderPeople(s,'europe',100,{kind:'consume',source:'captured'}).people,100);assert.equal(s.regionalTransport.planetaryCaptures['domain:europe'].count,100);assert.equal(s.regionalTransport.lostPopulation,0);assert.deepEqual(restoreRegionalTransport(s.regionalTransport,s,api),s.regionalTransport);roundTrip(s);
});

test('arrived migrant capture never retires live transit or a current loading reservation',()=>{
 const s=setup(),{api}=completedRegionalArrival(s,'site:foundry');ensurePlanetaryTheaters(s);controlPlanetaryNamedSite(s,'foundry',{theaterId:'eu_central',operationId:'paid-arrival-capture'});const t=s.sites.find(t=>t.id==='foundry');transferPlanetaryNamedPeople(s,t.id,t.population-100,{kind:'capture'});
 const live={id:'live-manifest',people:13,status:'outbound',fromId:'domain:europe',toId:'site:foundry'};s.regionalTransport.voyages.push(live);s.regionalTransport.orders.push({id:'protected-loading',kind:'evacuate',fromId:'site:foundry',toId:'site:coast',delivered:0,departedArrivals:0,loading:{people:100}});const before=structuredClone(s.regionalTransport);assert.equal(regionalTransportCapturableArrivals(s,'site:foundry'),0);assert.equal(transferPlanetaryNamedPeople(s,t.id,100,{kind:'capture'}).people,0);assert.deepEqual(s.regionalTransport,before);s.regionalTransport.voyages.pop();s.regionalTransport.orders.pop();assert.equal(transferPlanetaryNamedPeople(s,t.id,100,{kind:'capture'}).people,100);assert.deepEqual(restoreRegionalTransport(s.regionalTransport,s,api),s.regionalTransport);
});

test('captured regional passengers preserve original boarding proof for the surviving onward cohort',()=>{
 const s=setup(),{api}=completedRegionalArrival(s,'site:foundry');ensurePlanetaryTheaters(s);const t=s.sites.find(t=>t.id==='foundry'),receipt=s.regionalTransport.passengerReceipts[0],v=s.fleet.vessels[0],part=regionalPassengerBoarding(s,t.id,100)[0];
 // Authored landed checkpoint following actual arrival/boarding owner calls.
 const c=landed(s,'passenger-1',100,t.id);Object.assign(c,{originId:t.id,civicId:null,regionalPortId:t.id,regionalArrivalId:part.regionalArrivalId,vesselId:v.id,embarkedAt:s.elapsed,settledAt:s.elapsed});v.body.built=true;
 controlPlanetaryNamedSite(s,t.id,{theaterId:'eu_central',operationId:'paid-cohort-capture'});const ordinary=t.population-100;assert.equal(transferPlanetaryNamedPeople(s,t.id,ordinary+30,{kind:'capture'}).people,ordinary+30);
 const current=s.settlements.cohorts.find(x=>x.id===c.id);assert.equal(current.count,70);assert.equal(s.regionalTransport.arrivals['site:foundry'],0);assert.equal(receipt.arkBoardedPeople,100);assert.equal(s.regionalTransport.arkDepartures['site:foundry'],100);assert.equal(settlementRegionalCapturedPeople(s,{regionalArrivalId:receipt.id}),30);assert.equal(s.settlements.planetaryCaptures[0].regionalPortId,'foundry');assert.deepEqual(restoreSettlements(s.settlements,s),s.settlements);validateSettlementUnification(s);assert.deepEqual(restoreRegionalTransport(s.regionalTransport,s,api),s.regionalTransport);
 const dest=s.sites.find(x=>x.act===5),departedAt=s.elapsed+1,arrivedAt=s.elapsed+2,landedAt=s.elapsed+3;t.population-=70;dest.population+=70;current.siteId=dest.id;current.settledAt=landedAt;s.elapsed=landedAt;v.body.location=dest.id;v.body.voyage=null;
 s.fleet.history=[{id:'proof-departure',kind:'departed',actorId:'player',vesselId:v.id,siteId:t.id,targetId:dest.id,time:departedAt},{id:'proof-arrival',kind:'arrived',actorId:'player',vesselId:v.id,siteId:dest.id,targetId:dest.id,time:arrivedAt},{id:'proof-landing',kind:'landed-passengers',actorId:'player',vesselId:v.id,siteId:dest.id,targetId:dest.id,time:landedAt,amount:70,detail:JSON.stringify({cohortIds:[current.id],departureEventId:'proof-departure',arrivalEventId:'proof-arrival'})}];
 assert.equal(migrationLandingCohorts(s).find(r=>r.cohortId===current.id)?.count,70);assert.deepEqual(restoreRegionalTransport(s.regionalTransport,s,api),s.regionalTransport);
 const forged=structuredClone(s);forged.settlements.planetaryCaptures[0].regionalArrivalId='regional-voyage-999';assert.throws(()=>restoreRegionalTransport(forged.regionalTransport,forged,api));
});

test('partial loading reserves arrived people once, leaving exactly the unreserved site/domain census capturable',()=>{
 for(const domain of [false,true])for(const ordinary of domain?[0]:[0,20]){
  const s=setup(),regionId=domain?'domain:europe':'site:foundry',{api}=completedRegionalArrival(s,regionId);ensurePlanetaryTheaters(s);
  const take=n=>domain?transferPlanetaryNativeRemainderPeople(s,'europe',n,{kind:'capture'}):transferPlanetaryNamedPeople(s,'foundry',n,{kind:'capture'}),view=()=>domain?planetaryNativeRemainderView(s,'europe'):planetaryTheaterNamedSites(s).find(r=>r.siteId==='foundry');
  if(!domain){controlPlanetaryNamedSite(s,'foundry',{theaterId:'eu_central',operationId:'paid-partial-loading-capture'});const t=s.sites.find(t=>t.id==='foundry');take(t.population-100-ordinary);}
  s.regionalTransport.orders.push({id:'protected-loading',kind:'evacuate',fromId:regionId,toId:'site:coast',delivered:0,departedArrivals:0,loading:{people:20}});
  assert.equal(view().availablePopulation,80+ordinary);assert.equal(view().protectedPopulation,20);assert.equal(take(1000).people,80+ordinary);assert.equal(s.regionalTransport.arrivals[regionId],20);assert.equal(view().availablePopulation,0);assert.equal(view().protectedPopulation,20);assert.equal(take(1000).people,0);assert.equal(s.regionalTransport.orders.at(-1).loading.people,20);
  s.regionalTransport.orders.pop();assert.equal(take(1000).people,20);assert.equal(s.regionalTransport.arrivals[regionId],0);assert.equal(s.regionalTransport.planetaryCaptures[regionId].count,100);assert.deepEqual(restoreRegionalTransport(s.regionalTransport,s,api),s.regionalTransport);roundTrip(s);
 }
});


test('continental area restore preserves tight accumulated roundoff without stock or geography grants',()=>{
 const s=setup();ensurePlanetaryTheaters(s);const domain=earthDomainsForState(s).find(d=>d.id==='ocean');
 for(const r of Object.values(s.planetaryTheaters.theaters).filter(r=>r.domainId==='ocean'))withdrawPlanetaryTheaterMaterial(s,r.id,r.stockKg,{sourceId:'full-ocean'});
 // Reproduce the 14-ulp cumulative area overage observed in earned global-03.
 const area=domain.areaKm2+0.0000011324882507324219;
 s.hungerBiosphere.domains.ocean.consumedArea=area;s.hungerDomains.domains.ocean.consumedArea=area;
 const stock=s.hungerDomains.domains.ocean.stock,c=roundTrip(s);
 assert.equal(c.hungerBiosphere.domains.ocean.consumedArea,area);assert.equal(c.hungerDomains.domains.ocean.consumedArea,area);assert.equal(c.hungerDomains.domains.ocean.stock,stock);
 const badBio=structuredClone(s.hungerBiosphere);badBio.domains.ocean.consumedArea=domain.areaKm2+0.001;
 assert.throws(()=>restoreHungerBiosphere(badBio,s));
 const badDomain=structuredClone(s.hungerDomains);badDomain.domains.ocean.consumedArea=domain.areaKm2+0.001;
 assert.throws(()=>restoreHungerDomains(badDomain,s));
 // A depleted real material source cannot create a paid output from tolerated area.
 for(const r of Object.values(c.planetaryTheaters.theaters).filter(r=>r.domainId==='ocean'&&r.stockKg===0))assert.equal(withdrawPlanetaryTheaterMaterial(c,r.id,1,{sourceId:'no-extra-stock'}).amountKg,0);
});

test('theater area bounds share the scale-aware tolerance and reject a material overreach',()=>{
 const s=setup();ensurePlanetaryTheaters(s);const r=s.planetaryTheaters.theaters.ocn_n_pacific;
 controlPlanetaryTheaterArea(s,r.id,r.initialAreaKm2,{sourceId:'paid-test-control'});withdrawPlanetaryTheaterMaterial(s,r.id,r.stockKg,{sourceId:'exhaust'});
 const drift=planetaryAreaTolerance(r.initialAreaKm2)/2;r.consumedAreaKm2+=drift;r.controlledAreaKm2+=drift;
 s.hungerDomains.domains.ocean.consumedArea+=drift;s.hungerBiosphere.domains.ocean.consumedArea+=drift;
 const copy=roundTrip(s);assert.equal(copy.planetaryTheaters.theaters[r.id].consumedAreaKm2,r.consumedAreaKm2);
 const bad=structuredClone(s.planetaryTheaters);bad.theaters[r.id].controlledAreaKm2=r.initialAreaKm2+0.001;assert.throws(()=>restorePlanetaryTheaters(bad,s));
});


test('terminal real stock remains payable without granting extra habitat or unlocking unsecured ground',()=>{
 const s=setup();ensurePlanetaryTheaters(s);const r=s.planetaryTheaters.theaters.ocn_n_pacific;
 withdrawPlanetaryTheaterMaterial(s,r.id,r.stockKg-.125,{sourceId:'nearly-exhaust'});
 const drift=r.initialAreaKm2-r.consumedAreaKm2;assert.ok(drift<=planetaryAreaTolerance(r.initialAreaKm2));
 r.consumedAreaKm2=r.initialAreaKm2;s.hungerDomains.domains.ocean.consumedArea+=drift;s.hungerBiosphere.domains.ocean.consumedArea+=drift;
 const before=r.stockKg;assert.equal(before,.125);
 assert.equal(withdrawPlanetaryTheaterMaterial(s,r.id,1,{sourceId:'unsecured',maxAreaKm2:0}).amountKg,0);
 controlPlanetaryTheaterArea(s,r.id,r.initialAreaKm2,{sourceId:'actual-control'});
 const q=withdrawPlanetaryTheaterMaterial(s,r.id,1,{sourceId:'paid-terminal',maxAreaKm2:0});assert.equal(q.amountKg,before);assert.equal(q.areaKm2,0);assert.equal(r.stockKg,0);assert.equal(q.receipt.amountKg,before);
 assert.equal(withdrawPlanetaryTheaterMaterial(s,r.id,1,{sourceId:'duplicate-empty',maxAreaKm2:0}).amountKg,0);roundTrip(s);
});


test('sub-ulp terminal payments debit current material and cannot regenerate a stationary crumb',()=>{
 const s=setup();ensurePlanetaryTheaters(s);const r=s.planetaryTheaters.theaters.ocn_n_pacific;
 withdrawPlanetaryTheaterMaterial(s,r.id,r.stockKg-.125,{sourceId:'large-prefix'});
 const drift=r.initialAreaKm2-r.consumedAreaKm2;r.consumedAreaKm2=r.initialAreaKm2;s.hungerDomains.domains.ocean.consumedArea+=drift;s.hungerBiosphere.domains.ocean.consumedArea+=drift;
 controlPlanetaryTheaterArea(s,r.id,r.initialAreaKm2,{sourceId:'real-full-control'});
 const blocked=structuredClone(s);const largeNative=blocked.hungerDomains.domains.ocean.stock;
 assert.equal(withdrawPlanetaryTheaterMaterial(blocked,r.id,.001,{sourceId:'sub-precision-native',maxAreaKm2:0}).amountKg,0);assert.equal(blocked.hungerDomains.domains.ocean.stock,largeNative);assert.equal(blocked.planetaryTheaters.theaters[r.id].stockKg,r.stockKg);
 // Exhaust the other ocean sources so both current remaining owners can
 // represent the small payment, although their historic totals cannot.
 for(const other of Object.values(s.planetaryTheaters.theaters).filter(t=>t.domainId==='ocean'&&t.id!==r.id))withdrawPlanetaryTheaterMaterial(s,other.id,other.stockKg,{sourceId:'other-full-source'});
 const initial=r.stockKg,nativeInitial=s.hungerDomains.domains.ocean.stock;let paid=0;
 for(let i=0;i<200;i++){const before=r.stockKg,q=withdrawPlanetaryTheaterMaterial(s,r.id,.001,{sourceId:'sub-ulp-paid',maxAreaKm2:0});paid+=q.amountKg;if(q.amountKg>0)assert.ok(r.stockKg<before);assert.equal(q.areaKm2,0);}
 near(paid,initial);near(s.hungerDomains.domains.ocean.stock,nativeInitial-paid);assert.equal(r.stockKg,0);assert.equal(withdrawPlanetaryTheaterMaterial(s,r.id,.001,{sourceId:'exhausted',maxAreaKm2:0}).amountKg,0);roundTrip(s);
});


test('cross-owner terminal reconciliation bounds accumulated original operands, not one near-zero subtraction',()=>{
 const s=setup();ensurePlanetaryTheaters(s);const domainId='north_america';
 for(const r of Object.values(s.planetaryTheaters.theaters).filter(r=>r.domainId===domainId))withdrawPlanetaryTheaterMaterial(s,r.id,r.stockKg,{sourceId:'terminal-prefix'});
 // Earned global-04 values: separate accumulated native and partition debits
 // differ by0.021780014kg at a nearly4e13kg starting budget. Keep both receipts.
 const r=s.planetaryTheaters.theaters.na_us;r.stockKg=.0841364860534668;r.withdrawnKg=r.initialStockKg-r.stockKg;r.harvestedKg=r.withdrawnKg;
 const owner=s.hungerDomains.domains[domainId];owner.stock=.06235647201538086;
 assert.ok(r.stockKg-owner.stock>Number.EPSILON*(owner.initialStock+s.planetaryTheaters.domains[domainId].initialStockKg));
 const c=roundTrip(s);assert.equal(c.hungerDomains.domains[domainId].stock,owner.stock);assert.equal(c.planetaryTheaters.theaters.na_us.stockKg,r.stockKg);
 const forged=structuredClone(s.planetaryTheaters);forged.theaters.na_us.stockKg+=100;assert.throws(()=>restorePlanetaryTheaters(forged,s));
});
