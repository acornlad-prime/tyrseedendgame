import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame} from '../src/engine.js';
import * as metabolism from '../src/planetary-metabolism.js';
import {ensurePlanetaryTheaters,transferPlanetaryTheaterPeople,transferPlanetaryNamedPeople,controlPlanetaryNamedSite,restorePlanetaryTheaters,planetaryWorldRemainderProof} from '../src/planetary-theaters.js';
import {restoreLifeAccount,lifeAccountView} from '../src/life-account.js';
import {validateNamedHouseholdPlanetaryCaptures} from '../src/named-household-identity.js';
import {createSocietyScenario} from './helpers/evolution-society-fixture.js';
import {createPlanetaryNeuralHarvest,planetaryNeuralHarvestAction as action,planetaryNeuralHarvestQuote as quote,planetaryNeuralHarvestTick as tick,planetaryNeuralHarvestProof as proof,planetaryNeuralMeldStatus as status,restorePlanetaryNeuralHarvest as restore,damagePlanetaryNeuralMeld as damage} from '../src/planetary-neural-harvest.js';

// Reusable AUTHORED module boundary, not earned campaign evidence. The mature
// founder is a legacy paid checkpoint with an exact native bank/import debit.
function fixture(base=null,id='sa_southern',siteId='coast'){
 const s=base||createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;if(s.lifeStory)s.lifeStory.pending=null;s.campaign.act=4;if(!s.discoveries.includes('planetary_metabolism'))s.discoveries.push('planetary_metabolism');s.hiveMutations=undefined;
 const t=s.sites.find(t=>t.id===siteId);Object.assign(t,{owned:true,discovered:true,owner:null,health:1,ruined:false,biomass:1e7,reserve:0,administration:'rule'});assert(ensurePlanetaryTheaters(s).ok);
 const raw=metabolism.createPlanetaryMetabolism(s),capitalKg=100000,fuelKg=50000,reserveKg=30000;t.biomass-=capitalKg+fuelKg+reserveKg;raw.version=1;
 raw.nodes[id]={theaterId:id,createdAt:s.elapsed,roles:{assault:20000,infiltration:0,feeding:35000,freight:20000,defense:15000,synapse:10000},reserveKg,fuelKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Authored paid checkpoint.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
 raw.imports.push({sourceType:'site',sourceId:siteId,theaterId:id,capitalKg,fuelKg,reserveKg,count:1,lastAt:s.elapsed,receipt:null});raw.totals.importedKg=capitalKg+fuelKg+reserveKg;s.planetaryMetabolism=metabolism.restorePlanetaryMetabolism(raw,s);s.planetaryNeuralHarvest=createPlanetaryNeuralHarvest(s);return s;
}
const api={planetaryWarHarvestAccess:(s,id)=>({ok:true,extractionFactor:1,securedAreaKm2:s.planetaryTheaters.theaters[id].initialAreaKm2,reason:''}),planetaryNamedGarrison:metabolism.planetaryNamedGarrison,takePlanetaryConstructionCapacity:metabolism.takePlanetaryConstructionCapacity,consumePlanetaryLocalFuel:(...p)=>metabolism.consumePlanetaryLocalFuel(...p),planetaryMetabolismOperationalArteries:s=>metabolism.planetaryMetabolismOperationalArteries(s,api)};
const at=(s,id='sa_southern')=>s.planetaryMetabolism.nodes[id],meld=(s,id='sa_southern')=>s.planetaryNeuralHarvest.nodes[id];
const harvest=(s,people=10,p={})=>action(s,'planetary-neural-harvest',{theaterId:'sa_southern',people,confirm:true,...p},api);
function capture(s,people=10,id='sa_southern'){assert.equal(transferPlanetaryTheaterPeople(s,id,people,{kind:'capture'}).people,people);}
function advance(s,seconds,{spendAllWork=false}={}){for(let i=0;i<Math.ceil(seconds/.25);i++){s.elapsed+=.25;metabolism.planetaryMetabolismTick(s,{},.25,api);if(spendAllWork)for(const id of Object.keys(s.planetaryMetabolism.nodes))metabolism.takePlanetaryConstructionCapacity(s,id,1e16,.25);tick(s,{},.25,api);}}
function valid(s,{native=true}={}){assert(proof(s).conserved);assert.deepEqual(restore(s.planetaryNeuralHarvest,s),s.planetaryNeuralHarvest);assert.deepEqual(restoreLifeAccount(s.lifeAccount,s),s.lifeAccount);assert.deepEqual(restorePlanetaryTheaters(s.planetaryTheaters,s),s.planetaryTheaters);if(native){assert(metabolism.planetaryMetabolismProof(s,api).conserved);assert.deepEqual(metabolism.restorePlanetaryMetabolism(s.planetaryMetabolism,s),s.planetaryMetabolism);}}

test('neural harvesting retires exact real custody once and retains all 45 kg without food or deaths',()=>{
 const s=fixture();capture(s,10);const r=at(s),before={fuel:r.fuelKg,reserve:r.reserveKg,stock:s.planetaryTheaters.theaters.sa_southern.stockKg,people:planetaryWorldRemainderProof(s).totals.independentEarthAndTransitPeople};const snapshot=structuredClone(s),q=quote(s,'planetary-neural-harvest',{theaterId:r.theaterId,people:4},api);assert(q.ok,q.reason);assert.equal(q.rawKg,180);assert.equal(q.foodKg,0);assert.deepEqual(s,snapshot);
 assert.equal(action(s,'planetary-neural-harvest',{theaterId:r.theaterId,people:4},api).ok,false);assert.deepEqual(s,snapshot);assert(harvest(s,4).ok);const owner=s.planetaryTheaters.theaters.sa_southern;assert.equal(owner.captured,6);assert.equal(owner.incorporated,4);assert.equal(owner.consumed,0);assert.equal(owner.killed,0);assert.equal(r.fuelKg,before.fuel);assert.equal(r.reserveKg,before.reserve);assert.equal(owner.stockKg,before.stock);assert.equal(meld(s).inputKg,180);assert.equal(status(s,api).developingKg,180);assert.equal(status(s,api).effectiveMatureKg,0);assert.equal(proof(s).historicalIdentityEndedPeople,4);assert.equal(planetaryWorldRemainderProof(s).totals.independentEarthAndTransitPeople,before.people-4);
 assert.equal(harvest(s,7).ok,false);assert.equal(transferPlanetaryTheaterPeople(s,r.theaterId,1,{kind:'incorporate',source:'population'}).ok,false);const metrics=lifeAccountView(s).groups[0].metrics;assert.equal(metrics.find(m=>m.id==='losses').value,0);valid(s);
});

test('retained melds require time and once-paid leftover freight/synapse work, sharing actual fuel',()=>{
 const s=fixture();capture(s);assert(harvest(s).ok);advance(s,1);const r=meld(s);assert.equal(r.maturationWorkKg,900);assert.equal(r.workFuelKg,7.2);assert.equal(r.matureKg,0);assert.equal(status(s,api).effectiveMatureKg,0);advance(s,118);assert.equal(r.matureKg,0);advance(s,16);assert.equal(r.matureKg,450);assert.equal(r.broods.length,0);assert(r.maintenanceFuelKg>0);assert.equal(status(s,api).nodes[0].connected,true);assert.equal(status(s,api).effectiveMatureKg,450);const frozen=structuredClone(s);tick(s,{},.25,api);assert.deepEqual(s,frozen,'Repeated native timestamp cannot pay or mature twice.');valid(s);
 const blocked=fixture();capture(blocked);assert(harvest(blocked).ok);advance(blocked,140,{spendAllWork:true});assert.equal(meld(blocked).matureKg,0);assert.equal(meld(blocked).maturationWorkKg,0);advance(blocked,1);assert.equal(meld(blocked).matureKg,450);valid(blocked);
});

test('actual local neural damage and unpaid support reduce attention without restoring identities or food',()=>{
 const s=fixture();capture(s);assert(harvest(s).ok);advance(s,140);const old=proof(s),hit=damage(s,'sa_southern',90,'observed-strike');assert.equal(hit.damagedKg,90);assert.equal(hit.remainingKg,360);assert.equal(status(s,api).effectiveMatureKg,360);assert.equal(proof(s).historicalIdentityEndedPeople,10);assert.equal(s.planetaryTheaters.theaters.sa_southern.captured,0);valid(s);
 const b=at(s);b.reserveKg+=b.fuelKg;b.fuelKg=0;assert.equal(status(s,api).effectiveMatureKg,0);advance(s,1);assert(proof(s).lostKg>90);assert(proof(s).heldKg<360);const remaining=proof(s).heldKg,all=damage(s,'sa_southern',1e9,'finite-local-strike');assert.equal(all.damagedKg,remaining);assert.equal(all.remainingKg,0);assert.equal(proof(s).lostKg,old.inputKg);assert.equal(proof(s).lostRetainedEquivalentPeople,10);assert.equal(proof(s).foodCreditedKg,0);valid(s);
});

test('developing damage conserves discarded paid work and old neutral restores cannot grant matter',()=>{
 const s=fixture();capture(s,20);assert(harvest(s,20).ok);advance(s,1);assert.equal(meld(s).matureKg,0);assert.equal(damage(s,'sa_southern',450,'observed-strike').damagedKg,450);assert.equal(meld(s).discardedWorkKg,900);assert.equal(meld(s).maturationWorkKg,1800);advance(s,140);assert.equal(meld(s).matureKg,450);valid(s);assert.throws(()=>restore(null,s));
 const clean=fixture();assert.equal(proof(clean).heldKg,0);assert.equal(restore(undefined,clean),null);assert.equal(restore(null,clean),null);
 for(const edit of [r=>r.nodes.sa_southern.inputKg++,r=>r.nodes.sa_southern.matureKg++,r=>r.nodes.sa_southern.workFuelKg++,r=>Object.values(r.nodes.sa_southern.sources)[0].people++,r=>r.nodes.sa_southern.sources={}]){const bad=structuredClone(s.planetaryNeuralHarvest);edit(bad);assert.throws(()=>restore(bad,s));}
});

test('thousands of exact harvest commitments use bounded source ranges and shared broods',()=>{
 const s=fixture();capture(s,1000);for(let i=0;i<1000;i++)assert(harvest(s,1).ok);assert.equal(meld(s).sourcePeople,1000);assert.equal(meld(s).broods.length,1);assert.equal(Object.keys(meld(s).sources).length,1);assert.equal(s.lifeAccount.sourceRanges.filter(a=>a.sourceId==='sa_southern.incorporate').length,1);assert.equal(s.lifeAccount.sourceRanges.find(a=>a.sourceId==='sa_southern.incorporate').people,1000);assert.equal(harvest(s,1).ok,false);valid(s);
});

test('named household FIFO exits become identity-ended melds after prior anonymous departures',()=>{
 const s=fixture(createSocietyScenario({pairs:false}),'eu_central','foundry'),t=s.sites.find(t=>t.id==='foundry'),h=()=>s.evolutionSociety.households.find(h=>h.id==='shift-house');t.population=5;Object.assign(h(),{status:'home',siteId:'foundry',last:null});assert(controlPlanetaryNamedSite(s,'foundry',{theaterId:'eu_central',operationId:'authored-control'}).ok);
 const g=metabolism.reservePlanetaryNamedGarrison(s,'eu_central',{siteId:'foundry',defenseKg:1000,fuelKg:1000});assert(g.ok,g.reason);advance(s,g.arrivalAt-s.elapsed+1);
 assert.equal(transferPlanetaryNamedPeople(s,'foundry',3,{kind:'capture'}).people,3);assert.equal(transferPlanetaryNamedPeople(s,'foundry',1,{kind:'evacuate',source:'captured'}).people,1);assert.equal(transferPlanetaryNamedPeople(s,'foundry',2,{kind:'capture',householdId:'shift-house',memberIds:['elder','younger']}).people,2);
 assert(harvest(s,3,{theaterId:'eu_central',siteId:'foundry'}).ok);assert.equal(h().status,'captured');assert.deepEqual(h().planetaryCapture.dispositions.map(d=>[d.memberId,d.kind,d.exitCursor]),[['elder','incorporate',4]]);assert.equal(t.population,0);assert.equal(s.planetaryTheaters.namedSites.foundry.captured,1);assert(harvest(s,1,{theaterId:'eu_central',siteId:'foundry'}).ok);assert.equal(h().status,'melded');assert.equal(s.planetaryTheaters.namedSites.foundry.incorporated,4);assert.equal(s.planetaryTheaters.namedSites.foundry.consumed,0);assert(validateNamedHouseholdPlanetaryCaptures(s));valid(s);
});

test('theater v1 promotion migrates only zero incorporation and does not forgive forged bridge state',()=>{
 const s=fixture(),raw=structuredClone(s.planetaryTheaters);raw.version=1;for(const r of [...Object.values(raw.theaters),...Object.values(raw.namedSites),...Object.values(raw.nativeRemainders)]){delete r.incorporated;delete r.outcomes.incorporate;for(const source of Object.values(r.flows))delete source.incorporate;}assert.deepEqual(restorePlanetaryTheaters(raw,s),s.planetaryTheaters);raw.theaters.sa_southern.incorporated=1;assert.throws(()=>restorePlanetaryTheaters(raw,s));
});


test('paid transported melds need an intact physical route back to an actual living root',()=>{
 const s=fixture(),built=metabolism.planetaryMetabolismAction(s,'planetary-metabolism-link',{fromId:'sa_southern',toId:'sa_amazon',capitalKg:1000},api);assert(built.ok,built.reason);advance(s,140);
 const founder=metabolism.planetaryMetabolismAction(s,'planetary-metabolism-found',{linkId:built.linkId,fromId:'sa_southern',capitalKg:1000,fuelKg:1000,reserveKg:0,profile:'balanced'},api);assert(founder.ok,founder.reason);advance(s,700);assert(at(s,'sa_amazon'));
 capture(s,5,'sa_amazon');assert(harvest(s,5,{theaterId:'sa_amazon'}).ok);advance(s,140);assert.equal(status(s,api).nodes[0].connected,true);assert.equal(status(s,api).effectiveMatureKg,225);
 const link=s.planetaryMetabolism.links.find(l=>l.id===built.linkId);assert(metabolism.damagePlanetaryArtery(s,link.id,1).ok);assert.equal(status(s,api).nodes[0].connected,false);assert.equal(status(s,api).nodes[0].effectiveMatureKg,225,'The disconnected local meld still has its own supplied tissue.');assert.equal(status(s,api).effectiveMatureKg,0,'No route means no central attention.');valid(s);
});


test('fresh engine and current inactive saves preserve the absent neural owner exactly',()=>{
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false}),restored=restoreGame(structuredClone(s));assert.equal(s.planetaryNeuralHarvest,null);assert.equal(restored.planetaryNeuralHarvest,null);assert.equal(restore(undefined,s),null);assert.deepEqual(restoreGame(structuredClone(restored)),restored);
});
