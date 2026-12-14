import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame} from '../src/engine.js';
import {fixture as fieldFixture,seed} from './fixtures/planetary-war-v047/authored.js';
import {controlPlanetaryTheaterArea,planetaryTheaterNamedSites} from '../src/planetary-theaters.js';
import {damagePlanetaryHumanIndustry,planetaryWarHarvestAccess,planetaryWarTick,planetaryWarActionQuote} from '../src/planetary-war.js';
import {planetaryMetabolismTick,planetaryMetabolismProof,restorePlanetaryMetabolism,planetaryNamedGarrison,reservePlanetaryNamedGarrison,releasePlanetaryNamedGarrison} from '../src/planetary-metabolism.js';
import {livingPlanetAvailableFeedstock} from '../src/living-planet.js';
import {createPlanetaryHarvestOrder,planetaryRegionalCleanupAccess,planetaryHarvestMaintenance,planetaryHarvestOrderQuote as quote,planetaryHarvestOrderAction as act,planetaryHarvestOrderTick as tick,restorePlanetaryHarvestOrder as restore} from '../src/planetary-harvest-command.js';
const id='sa_southern',api={planetaryWarHarvestAccess},start='planetary-invasion-cleanup-start';
const hash='095c90b11b28bb51091a09881e7585dc4d33eaf0ef352b255123e3a37d13fbd3';
function earned(){const bytes=fs.readFileSync(new URL(`../artifacts/browser-checkpoints/sha256/${hash}/save.json`,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);return restoreGame(JSON.parse(bytes));}
// Authored mature owner boundary, not earned pacing. Original source/person
// accounts are unchanged. All tested duties use real payments and native ticks.
function fixture(){const s=fieldFixture();seed(s,1e9,id);const a=s.planetaryWar.accounts[id];damagePlanetaryHumanIndustry(s,id,a.industryUnits,a.infrastructureUnits,'authored-v070-local-clearance');controlPlanetaryTheaterArea(s,id,s.planetaryTheaters.theaters[id].initialAreaKm2,{sourceId:'authored-v070-secured-ground'});s.planetaryInvasion={harvestOrder:createPlanetaryHarvestOrder(s)};return s;}
const payload={theaterId:id,sourceKeys:['named:uplands','named:coast'],commitment:'resupply',confirm:true};
function valid(s){assert(planetaryMetabolismProof(s,api).conserved);assert.deepEqual(restorePlanetaryMetabolism(s.planetaryMetabolism,s),s.planetaryMetabolism);assert.deepEqual(restore(s.planetaryInvasion.harvestOrder,s),s.planetaryInvasion.harvestOrder);}
function step(s){s.elapsed+=.25;tick(s,.25,api);planetaryMetabolismTick(s,{},.25,api);planetaryWarTick(s,.25,api);}
function overlap(){const s=fixture();assert(act(s,start,payload,api).ok);for(let i=0;i<2400&&!s.planetaryInvasion.harvestOrder.nodes[id]?.returningGarrisonSiteId;i++)step(s);const r=s.planetaryInvasion.harvestOrder.nodes[id];assert.equal(r.returningGarrisonSiteId,'uplands',r.lastReason);assert.equal(r.garrisonSiteId,'coast',r.lastReason);return s;}

test('earned named cleanup is admitted on exhausted geographic ecology without admitting that ecology',()=>{
 const s=earned(),p={theaterId:'as_west',sourceKeys:['named:saltfront'],confirm:true},before=JSON.stringify(s);
 assert.equal(planetaryWarHarvestAccess(s,'as_west',api).ok,false);assert(quote(s,start,p,api).ok);
 assert.equal(planetaryRegionalCleanupAccess(s,'as_west',api,['theater:as_west']).ok,false);assert.equal(JSON.stringify(s),before);
 assert(act(s,start,p,api).ok);tick(s,.25,api);assert.equal(s.planetaryMetabolism.nodes.as_west.standingHarvest.sourceSiteId,'saltfront');assert(s.planetaryWar.assaults.some(o=>o.kind==='roundup'&&o.strongholdSiteId==='saltfront'));
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);assert(planetaryMetabolismProof(s,api).conserved);
});

test('named admission still rejects lost territorial control, fuel and hostile local pressure',()=>{
 for(const change of [s=>{s.planetaryMetabolism.nodes.as_west.fuelKg=0;},s=>{s.planetaryTheaters.theaters.as_west.controlledAreaKm2=0;},s=>{s.planetaryWar.formations.push({id:'authored-local-v070-enemy',theaterId:'as_west',status:'active',equipmentUnits:100,personnel:100,supplyUnits:100,fuelUnits:100});}]){const s=earned();change(s);const before=JSON.stringify(s);assert.equal(quote(s,start,{theaterId:'as_west',sourceKeys:['named:saltfront'],confirm:true},api).ok,false);assert.equal(JSON.stringify(s),before);}
});

test('next paid garrison travels while the previous one returns without reusing its tissue',()=>{
 const s=overlap(),r=s.planetaryInvasion.harvestOrder.nodes[id],old=planetaryNamedGarrison(s,r.returningGarrisonSiteId),next=planetaryNamedGarrison(s,r.garrisonSiteId);
 assert(old.returnAt>s.elapsed);assert(next.arrivalAt>s.elapsed);assert.equal(next.arrived,false);assert.notEqual(old.reservationId,next.reservationId);
 assert.equal(s.planetaryMetabolism.reservations.filter(x=>x.status==='reserved'&&x.garrisonSiteId).length,2);assert.equal(s.planetaryMetabolism.nodes[id].roles.defense,150e6-old.defenseKg-next.defenseKg);
 const done=planetaryTheaterNamedSites(s,id).find(x=>x.siteId==='uplands');assert.equal(done.population+done.captured+done.displaced+done.feedstockKg,0);valid(s);
});

test('stop withdraws the owned next duty, preserves a manual garrison and never returns tissue early',()=>{
 const s=overlap(),manual=reservePlanetaryNamedGarrison(s,id,{siteId:'southern',defenseKg:1500,fuelKg:10000});assert(manual.ok);const b=s.planetaryMetabolism.nodes[id],before=b.roles.defense;
 assert(act(s,'planetary-invasion-harvest-stop',{},api).ok);assert.equal(b.roles.defense,before);assert(planetaryNamedGarrison(s,'uplands').returnAt>s.elapsed);assert(planetaryNamedGarrison(s,'coast').returnAt>s.elapsed);assert.equal(planetaryNamedGarrison(s,'southern').returnAt,null);valid(s);
 const commands=s.planetaryInvasion.harvestOrder.counters.commands;step(s);assert.equal(s.planetaryInvasion.harvestOrder.counters.commands,commands);
});

test('later manual replacement at the same site never inherits controller ownership',()=>{
 const s=overlap();assert(act(s,'planetary-invasion-harvest-stop',{},api).ok);
 for(let i=0;i<1000&&planetaryNamedGarrison(s,'coast').reservationId;i++)step(s);
 assert.equal(planetaryNamedGarrison(s,'coast').reservationId,null);
 const manual=reservePlanetaryNamedGarrison(s,id,{siteId:'coast',defenseKg:1500,fuelKg:10000});assert(manual.ok);
 const forged=structuredClone(s.planetaryInvasion.harvestOrder);forged.nodes[id].garrisonReservationId=manual.reservationId;assert.throws(()=>restore(forged,s));
 const downgraded=structuredClone(s.planetaryInvasion.harvestOrder);delete downgraded.nodes[id].garrisonReservationId;assert.throws(()=>restore(downgraded,s));
 assert.notEqual(manual.reservationId,s.planetaryInvasion.harvestOrder.nodes[id].garrisonReservationId);assert(act(s,'planetary-invasion-harvest-stop',{},api).ok);assert.equal(planetaryNamedGarrison(s,'coast').returnAt,null);valid(s);
});

test('a real returning manual reservation cannot be forged into the previous controller duty',()=>{
 const s=overlap();assert(act(s,'planetary-invasion-harvest-stop',{},api).ok);
 for(let i=0;i<1000&&planetaryNamedGarrison(s,'uplands').reservationId;i++)step(s);
 const manual=reservePlanetaryNamedGarrison(s,id,{siteId:'uplands',defenseKg:1500,fuelKg:10000});assert(manual.ok);assert(releasePlanetaryNamedGarrison(s,'uplands').ok);
 const forged=structuredClone(s.planetaryInvasion.harvestOrder);forged.nodes[id].returningGarrisonReservationId=manual.reservationId;assert.throws(()=>restore(forged,s));valid(s);
});

test('overlap ownership rejects unknown, duplicate, unlisted and nonreturning records; old saves keep their shape',()=>{
 const s=overlap(),raw=s.planetaryInvasion.harvestOrder;
 for(const siteId of ['missing','coast','southern','icevault']){const forged=structuredClone(raw);forged.nodes[id].returningGarrisonSiteId=siteId;assert.throws(()=>restore(forged,s));}
 for(const field of ['garrisonReservationId','returningGarrisonReservationId']){const forged=structuredClone(raw);forged.nodes[id][field]='not-a-reservation';assert.throws(()=>restore(forged,s));}
 const fresh=fixture();assert(act(fresh,start,payload,api).ok);tick(fresh,.25,api);assert(!Object.hasOwn(fresh.planetaryInvasion.harvestOrder.nodes[id],'returningGarrisonSiteId'));valid(fresh);
});

test('legacy unmarked current duty retains its original return wait before a newly marked assignment',()=>{
 const s=fixture();assert(act(s,start,payload,api).ok);tick(s,.25,api);const r=s.planetaryInvasion.harvestOrder.nodes[id];
 // Explicit old-format fixture: the native operation is genuinely unmarked,
 // not a new marked duty with its precise pointer stripped away.
 s.planetaryMetabolism.reservations.find(x=>x.id===r.garrisonReservationId).operationId='named-garrison:uplands:legacy';delete r.garrisonReservationId;valid(s);
 for(let i=0;i<1600&&planetaryNamedGarrison(s,'uplands').returnAt===null;i++)step(s);
 assert(planetaryNamedGarrison(s,'uplands').returnAt>s.elapsed);assert.equal(planetaryNamedGarrison(s,'coast').reservationId,null);assert.equal(r.returningGarrisonSiteId,undefined);valid(s);
 for(let i=0;i<1000&&!planetaryNamedGarrison(s,'coast').reservationId;i++)step(s);
 assert(r.garrisonReservationId);assert.match(s.planetaryMetabolism.reservations.find(x=>x.id===r.garrisonReservationId).operationId,/^cleanup-garrison:/);valid(s);
});

test('story decisions and protected residents are never resolved by overlap',()=>{
 const s=fixture();assert(act(s,start,payload,api).ok);s.event={id:'authored-v070-decision'};tick(s,.25,api);assert.equal(s.planetaryInvasion.harvestOrder.counters.commands,0);
 delete s.event;s.evolutionSociety.households=[{id:'authored-v070-protected',siteId:'uplands',status:'home'}];s.elapsed+=10;tick(s,.25,api);assert.equal(s.evolutionSociety.households[0].status,'home');assert.equal(s.sites.find(x=>x.id==='uplands').population,400000);assert.equal(s.planetaryInvasion.harvestOrder.counters.captures,0);
});

test('earned faster capture reserves its exact additional guards and native fuel with no advance or early custody',()=>{
 const s=earned(),b=s.planetaryMetabolism.nodes.as_west,people=3700000,defenseKg=people*600,p={theaterId:'as_west',sourceKeys:['named:saltfront'],confirm:true},before={defense:b.roles.defense,fuel:b.fuelKg};
 const minimum=planetaryWarActionQuote(s,'planetary-roundup',{theaterId:'as_west',siteId:'saltfront',people,defenseKg,fuelKg:0},api);
 assert(minimum.minimumFuel>0);assert(act(s,start,p,api).ok);tick(s,.25,api);
 const o=s.planetaryWar.assaults.find(x=>x.kind==='roundup'&&x.strongholdSiteId==='saltfront'),reservation=s.planetaryMetabolism.reservations.find(x=>x.id===o.reservationId);
 assert.equal(reservation.defenseKg,defenseKg);assert.equal(b.roles.defense,before.defense-defenseKg);assert(defenseKg<=before.defense*.5);assert(reservation.fuelKg>minimum.minimumFuel);assert(Math.abs(before.fuel-b.fuelKg-reservation.fuelKg-b.standingHarvest.setupFuelKg)<.01);assert.equal(o.capturedPeople,0);assert.equal(o.requestedPeople,people);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);assert(planetaryMetabolismProof(s,api).conserved);
});

test('authored scarce fuel falls back to the affordable minimum batch without spending on a failed larger force',()=>{
 const s=fixture(),b=s.planetaryMetabolism.nodes[id];
 // Explicit authored scarcity boundary: rearrange existing mass, no added
 // tissue. Bank perturbations below test refusal, not earned conservation.
 b.roles.defense+=200e6;b.roles.feeding-=200e6;assert(act(s,start,{...payload,sourceKeys:['named:uplands']},api).ok);
 for(let i=0;i<1000&&!planetaryNamedGarrison(s,'uplands').arrived;i++)step(s);
 assert(planetaryNamedGarrison(s,'uplands').arrived);
 const margin=planetaryHarvestMaintenance(s,id);b.fuelKg=margin.triggerFuelKg+margin.fullHolderFuelKgPerSecond*20;b.reserveKg=0;
 for(let i=0;i<80&&!s.planetaryWar.assaults.some(x=>x.kind==='roundup');i++)step(s);
 assert(s.planetaryWar.assaults.some(x=>x.kind==='roundup'),s.planetaryInvasion.harvestOrder.lastReason);
 const o=s.planetaryWar.assaults.find(x=>x.kind==='roundup'),r=s.planetaryMetabolism.reservations.find(x=>x.id===o.reservationId);
 assert.equal(r.defenseKg,400000*20);assert.equal(s.planetaryInvasion.harvestOrder.counters.captures,1);assert.equal(s.planetaryInvasion.harvestOrder.counters.refuels,0);
});

test('known held source is processed before another conquest can overwrite its garrison ownership',()=>{
 const s=fixture(),site=s.sites.find(x=>x.id==='coast');site.owned=false;site.owner='cities';s.planetaryTheaters.namedSites.coast.controlled=false;
 assert(act(s,start,payload,api).ok);tick(s,.25,api);assert.equal(s.planetaryInvasion.harvestOrder.nodes[id].garrisonSiteId,'uplands');assert.equal(s.planetaryWar.assaults.filter(x=>x.kind==='assault').length,0);
 for(let i=0;i<1800&&!s.planetaryWar.assaults.some(x=>x.kind==='assault'&&x.strongholdSiteId==='coast');i++)step(s);
 const done=planetaryTheaterNamedSites(s,id).find(x=>x.siteId==='uplands');assert.equal(done.population+done.captured+done.displaced+done.feedstockKg,0);assert(s.planetaryWar.assaults.some(x=>x.kind==='assault'&&x.strongholdSiteId==='coast'));assert.equal(s.planetaryInvasion.harvestOrder.nodes[id].returningGarrisonSiteId,'uplands');valid(s);
});

for(const [name,change] of [['engagement terms',s=>{s.planetaryEngagement={operations:[{status:'terms'}]};}],['engagement counteroffer',s=>{s.planetaryEngagement={operations:[{status:'counteroffer'}]};}],['engagement review',s=>{s.planetaryEngagement={operations:[{status:'review'}]};}],['living Earth story',s=>{s.livingEarthStory={pending:{id:'authored-pending'}};}],['Earth pressure story',s=>{s.earthPressureStory={pending:{id:'authored-pending'}};}]])test(`${name} blocks new cleanup commitments without resolving the choice`,()=>{
 const s=fixture(),before=structuredClone(s);change(s);assert.equal(quote(s,start,payload,api).ok,false);
 const running=before;assert(act(running,start,payload,api).ok);change(running);const pending=JSON.stringify(running);tick(running,.25,api);assert.equal(running.planetaryInvasion.harvestOrder.counters.commands,0);assert.match(running.planetaryInvasion.harvestOrder.lastReason,/current moment/);assert.equal(JSON.stringify(running.planetaryMetabolism),JSON.stringify(s.planetaryMetabolism));assert(pending.length>0);
});

test('authored preserved unavailable stock does not suppress a different authorized conquest',()=>{
 const s=fixture(),held=s.sites.find(x=>x.id==='uplands'),unheld=s.sites.find(x=>x.id==='coast');
 // Authored source boundary only. No pacing or whole-campaign claim.
 held.population=0;held.feedstock=100;s.livingPlanet.regions.uplands.policy='reserve';assert.equal(livingPlanetAvailableFeedstock(s,'uplands'),0);
 unheld.owned=false;unheld.owner='cities';s.planetaryTheaters.namedSites.coast.controlled=false;
 assert(act(s,start,payload,api).ok);tick(s,.25,api);assert(s.planetaryWar.assaults.some(x=>x.kind==='assault'&&x.strongholdSiteId==='coast'));assert.equal(held.feedstock,100);assert.equal(s.livingPlanet.regions.uplands.policy,'reserve');
});
