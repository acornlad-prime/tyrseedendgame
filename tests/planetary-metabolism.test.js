import {planetaryArteryPreflight} from '../src/planetary-artery-preflight.js';
import {planetaryRoutePreflight} from '../src/planetary-route-preflight.js';
import {planetaryLocalFuelMaintenance} from '../src/planetary-local-fuel-maintenance.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { addGroup } from '../src/forces.js';
import { hungerDomainsAction, hungerDomainsTick, hungerDomainsBiomassDemand, hungerDomainsPlanetaryExportQuote, hungerDomainsExportPlanetaryFront, restoreHungerDomains } from '../src/hunger-domains.js';
import { restorePlanetaryTheaters } from '../src/planetary-theaters.js';
import { restoreLifeAccount } from '../src/life-account.js';
import { createGame } from '../src/engine.js';
import { ensurePlanetaryTheaters, withdrawPlanetaryTheaterMaterial, controlPlanetaryTheaterArea, transferPlanetaryTheaterPeople, controlPlanetaryNamedSite, transferPlanetaryNamedPeople, planetaryNativeRemainderView, transferPlanetaryNativeRemainderPeople } from '../src/planetary-theaters.js';
import { PLANETARY_THEATERS } from '../src/planetary-theater-content.js';
import { createPlanetaryMetabolism, planetaryMetabolismAction as action, planetaryMetabolismQuote as quote, planetaryMetabolismTick as tick, planetaryMetabolismProof as proof, restorePlanetaryMetabolism, planetaryMetabolismStatus, planetaryMetabolismCombatStatus, planetaryMetabolismArteryGuards, reservePlanetaryCombatTissue, planetaryCombatAllocationQuote, consumePlanetaryCombatFuel, damagePlanetaryCombatTissue, settlePlanetaryCombatTissue, damagePlanetaryArtery, damagePlanetarySiteSupply, damagePlanetaryNodeTissue, exportPlanetaryMetabolismQuote, exportPlanetaryMetabolismMaterial, planetaryMetabolismSiteTheater, planetaryNamedGarrisonQuote, reservePlanetaryNamedGarrison, planetaryNamedGarrison, releasePlanetaryNamedGarrison, resupplyPlanetaryNamedGarrison, takePlanetaryConstructionCapacity, consumePlanetaryLocalFuel, planetaryMetabolismProtection, planetaryMetabolismOperationalArteries } from '../src/planetary-metabolism.js';
import { PLANETARY_METABOLISM as C } from '../src/planetary-metabolism-content.js';
import { createPlanetaryWar, planetaryWarTick, recordPlanetaryWarObservation, planetaryWarObservedArtery, planetaryHumanOperation, planetaryWarArteryAccess } from '../src/planetary-war.js';

// Authored module fixture only: explicit source-bank assistance, no claim of an
// earned campaign. Integrated earned affordability belongs to the campaign segment.
function fixture(){const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hiveMutations=undefined;s.planetaryMetabolism=createPlanetaryMetabolism(s);for(const t of s.sites){t.owned=true;t.discovered=true;t.owner=null;t.health=1;t.ruined=false;t.biomass=1e7;t.reserve=0;}assert.equal(ensurePlanetaryTheaters(s).ok,true);return s;}
const api={planetaryWarHarvestAccess:(s,id)=>({ok:true,extractionFactor:1,securedAreaKm2:s.planetaryTheaters.theaters[id].initialAreaKm2,reason:''}),planetaryGeneticCapability:()=>({ok:true})};
const at=(s,id='sa_southern')=>s.planetaryMetabolism.nodes[id];
// Authored existing-body checkpoint from before maturation, NOT a completed
// current construction grant. Its site debit/import is explicit, and restore
// must preserve already-paid mature bodies. The real native-front promotion
// lifecycle is exercised separately below; raw current seed is never used here.
function seed(s,capitalKg=100000,id='sa_southern',siteId='coast'){
 const raw=structuredClone(s.planetaryMetabolism),fuelKg=capitalKg*.5,reserveKg=capitalKg*.3,t=s.sites.find(t=>t.id===siteId);t.biomass-=capitalKg+fuelKg+reserveKg;
 raw.version=1;raw.nodes[id]={theaterId:id,createdAt:s.elapsed,roles:{assault:capitalKg*.2,infiltration:0,feeding:capitalKg*.35,freight:capitalKg*.2,defense:capitalKg*.15,synapse:capitalKg*.1},reserveKg,fuelKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Supply this paid body before it can operate.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
 raw.imports.push({sourceType:'site',sourceId:siteId,theaterId:id,capitalKg,fuelKg,reserveKg,count:1,lastAt:s.elapsed,receipt:null});raw.totals.importedKg+=capitalKg+fuelKg+reserveKg;s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);return at(s,id);
}
function advance(s,seconds,options=api){for(let i=0;i<Math.ceil(seconds/.25);i++){s.elapsed+=.25;tick(s,{},.25,options);}}
// Existing transport regressions first construct their artery through real
// native work and development. No completed construction is granted here.
function buildPaidLink(s,p,options=api){const result=action(s,'planetary-metabolism-link',p,options);if(!result.ok)return result;const l=s.planetaryMetabolism.links.find(l=>l.id===result.linkId);for(let i=0;i<8000&&l.constructionBroods.length;i++)advance(s,.25,options);assert.equal(l.constructionBroods.length,0,l.constructionReason);assert(l.capitalKg>0);return result;}

function valid(s){const r=proof(s,api);assert(r.conserved,JSON.stringify({input:r.inputKg,held:r.heldKg,spent:r.spentKg,error:r.balanceErrorKg}));assert.deepEqual(restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s),s.planetaryMetabolism);}
function harvest(s,commitment='expand'){const r=action(s,'planetary-metabolism-harvest',{theaterId:'sa_southern',commitment,confirm:true},api);assert(r.ok,r.message);}

test('an existing paid mature checkpoint preserves its gateway debit and refuses distant seed teleports',()=>{const s=fixture(),bank=s.sites.find(t=>t.id==='coast'),before=bank.biomass,r=seed(s);assert.equal(before-bank.biomass,180000);assert.equal(proof(s,api).tissueKg,100000);assert.equal(r.reserveKg,30000);assert.equal(r.fuelKg,50000);const snapshot=structuredClone(s);assert.equal(action(s,'planetary-metabolism-seed',{theaterId:'na_us',siteId:'coast',capitalKg:1000},api).ok,false);assert.deepEqual(s,snapshot);valid(s);});

test('standing paid harvesting shares real roles, depletes finite source and grows actual kilograms',()=>{const s=fixture();seed(s);const src=s.planetaryTheaters.theaters.sa_southern,stock=src.stockKg,initial=proof(s,api).tissueKg;harvest(s);advance(s,20);const p=proof(s,api);assert.equal(p.tissueKg,initial);assert(p.immatureKg>0);assert(p.ecologyInputKg>0);assert(Math.abs((stock-src.stockKg)-p.ecologyInputKg)<.01);assert(p.thinCoverageKm2<=p.tissueKg/500000+1e-8);assert(p.thinCoverageKm2<p.reachKm2);assert(p.wasteKg>0&&p.fuelBurnedKg>0);valid(s);});

test('native readiness refreshes supplied holds while preserving blocked orders and actual starvation',()=>{
 const s=fixture(),r=seed(s);advance(s,.25);assert.equal(r.operatingFactor,1);assert.match(r.lastReason,/supplied and holding/);
 harvest(s);const blocked={...api,planetaryWarHarvestAccess:()=>({ok:false,reason:'Human defense returned.',securedAreaKm2:0,extractionFactor:0})};advance(s,.25,blocked);assert.equal(r.lastReason,'Human defense returned.');
 assert(action(s,'planetary-metabolism-hold',{theaterId:r.theaterId},api).ok);advance(s,.25,blocked);assert.match(r.lastReason,/supplied and holding/);
 harvest(s);r.reserveKg+=r.fuelKg-.1;r.fuelKg=.1;advance(s,.25);assert(r.operatingFactor>0&&r.operatingFactor<1);assert.match(r.lastReason,/tissue is starving/);valid(s);
});

test('default-payer artery expansion spends reserve and increases only future loading capacity',()=>{
 const s=fixture(),r=seed(s),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:1000},api);assert(built.ok);
 assert(action(s,'planetary-metabolism-ship',{linkId:built.linkId,fromId:r.theaterId,amountKg:20000,kind:'reserve'},api).ok);advance(s,.25);
 const sh=s.planetaryMetabolism.shipments[0],beforeShipment=structuredClone(sh),baseline=structuredClone(s),beforeQuote=structuredClone(s),q=quote(s,'planetary-metabolism-repair',{linkId:built.linkId,amountKg:1000},api);
 assert(q.ok,q.reason);assert.equal(q.theaterId,r.theaterId);assert.deepEqual(s,beforeQuote);assert(sh.loadedKg>0&&sh.loadedKg<sh.amountKg);
 const reserve=r.reserveKg,held=proof(s,api).heldKg;assert(action(s,'planetary-metabolism-repair',{linkId:built.linkId,amountKg:1000},api).ok);
 assert.equal(r.reserveKg,reserve-1000);assert.equal(proof(s,api).heldKg,held);assert.deepEqual(sh,beforeShipment);assert.equal(at(s,'sa_amazon'),undefined);
 advance(s,.25);advance(baseline,.25);const extra=sh.loadedKg-beforeShipment.loadedKg,normal=baseline.planetaryMetabolism.shipments[0].loadedKg-beforeShipment.loadedKg;
 assert(Math.abs(extra-normal)<1e-7);const l=s.planetaryMetabolism.links.find(x=>x.id===built.linkId);assert.equal(l.capitalKg,1000);assert.equal(proof(s,api).arteryConstructionKg,1000);for(let i=0;i<800&&l.constructionBroods.length;i++){advance(s,.25);advance(baseline,.25);}assert.equal(l.capitalKg,2000);const loadedBefore=sh.loadedKg,baseLoaded=baseline.planetaryMetabolism.shipments[0].loadedKg;advance(s,.25);advance(baseline,.25);assert(Math.abs((sh.loadedKg-loadedBefore)-(baseline.planetaryMetabolism.shipments[0].loadedKg-baseLoaded)*2)<1e-7);assert.equal(sh.travelRemainingSeconds,beforeShipment.travelRemainingSeconds);assert.equal(at(s,'sa_amazon'),undefined);valid(s);valid(baseline);
});

test('allocation and paid genetic expressions materially change capacity without inventing tissue',()=>{const s=fixture();const r=seed(s),before=proof(s,api).tissueKg,fuel=r.fuelKg;assert(action(s,'planetary-metabolism-allocate',{theaterId:r.theaterId,profile:'feeding'},api).ok);assert.equal(proof(s,api).tissueKg,before);assert(r.fuelKg<fuel);const old=planetaryMetabolismStatus(s,api).nodes[0].processingCapacityKgPerSecond;assert(action(s,'planetary-metabolism-adapt',{theaterId:r.theaterId,capability:'forest-digestion'},api).ok);assert(planetaryMetabolismStatus(s,api).nodes[0].processingCapacityKgPerSecond>old);valid(s);const f=fixture();f.hiveMutations={learned:[]};assert.equal(quote(f,'planetary-metabolism-seed',{theaterId:'sa_southern',siteId:'coast',capitalKg:1000},api).ok,false);const noGene={...api,planetaryGeneticCapability:()=>({ok:false,reason:'Native study required.'})};assert.match(quote(s,'planetary-metabolism-adapt',{theaterId:r.theaterId,capability:'armored-assault'},noGene).reason,/Native study/);});

test('combat escrow is exclusive, paid supply burns and actual losses cannot regenerate on settlement',()=>{const s=fixture(),r=seed(s),original={...r.roles},initial=proof(s,api).heldKg,a={assaultKg:10000,infiltrationKg:0,defenseKg:5000,fuelKg:500,targetTheaterId:'sa_amazon'};assert(planetaryCombatAllocationQuote(s,r.theaterId,a).ok);const q=reservePlanetaryCombatTissue(s,r.theaterId,a,'war-test');assert(q.ok);assert.equal(r.roles.assault,original.assault-10000);assert.equal(proof(s,api).heldKg,initial);assert.equal(reservePlanetaryCombatTissue(s,r.theaterId,a,'war-test').ok,false);assert.equal(damagePlanetaryCombatTissue(s,q.reservationId,{assaultKg:2000,defenseKg:500}).lostKg,2500);assert.equal(consumePlanetaryCombatFuel(s,q.reservationId,100).amountKg,100);assert(settlePlanetaryCombatTissue(s,q.reservationId,{targetTheaterId:'sa_amazon'}).ok);assert.equal(at(s,'sa_amazon').roles.assault,8000);assert.equal(at(s,'sa_amazon').fuelKg,400);assert.equal(settlePlanetaryCombatTissue(s,q.reservationId).ok,false);assert.equal(proof(s,api).heldKg,initial-2600);valid(s);});

test('capture and powered processing are distinct, use one capacity and never turn combat deaths into food',()=>{const s=fixture(),r=seed(s),src=s.planetaryTheaters.theaters.sa_southern;assert(transferPlanetaryTheaterPeople(s,r.theaterId,100,{kind:'kill',source:'population'}).ok);assert.equal(proof(s,api).personInputKg,0);assert.equal(action(s,'planetary-metabolism-process',{theaterId:r.theaterId,people:1,confirm:true},api).ok,false);assert(transferPlanetaryTheaterPeople(s,r.theaterId,80,{kind:'capture',source:'population'}).ok);assert.equal(src.captured,80);assert(action(s,'planetary-metabolism-process',{theaterId:r.theaterId,people:50,confirm:true},api).ok);harvest(s);const before=proof(s,api);advance(s,20);assert.equal(r.processingOrder.processedPeople,50);assert.equal(src.captured,30);assert.equal(src.consumed,50);assert.equal(proof(s,api).personInputKg,50*45);assert(proof(s,api).ecologyInputKg>before.ecologyInputKg);valid(s);});

test('starvation stops powered harvesting and destroys actual tissue; control loss pauses an already paid harvest',()=>{const s=fixture(),r=seed(s);harvest(s);r.reserveKg+=r.fuelKg;r.fuelKg=0;const initial=proof(s,api).tissueKg;advance(s,10);assert.equal(proof(s,api).ecologyInputKg,0);assert(proof(s,api).tissueKg<initial);valid(s);assert(action(s,'planetary-metabolism-refuel',{theaterId:r.theaterId,amountKg:1000},api).ok);const blocked={...api,planetaryWarHarvestAccess:()=>({ok:false,reason:'Human defense returned.',securedAreaKm2:0,extractionFactor:0})};advance(s,5,blocked);assert.equal(proof(s,api).ecologyInputKg,0);assert.match(r.lastReason,/Human defense/);valid(s);});

test('adjacent paid arteries load and travel before cargo arrives, interdiction loses real tissue and cargo',()=>{const s=fixture(),r=seed(s),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:10000},api);assert(built.ok,built.message);const q=action(s,'planetary-metabolism-ship',{linkId:built.linkId,fromId:r.theaterId,amountKg:10000,kind:'reserve'},api);assert(q.ok,q.message);assert.equal(at(s,'sa_amazon'),undefined);advance(s,1);assert.equal(at(s,'sa_amazon'),undefined);const result=damagePlanetaryArtery(s,built.linkId,.5);assert.equal(result.lostKg,5000);assert.equal(result.cargoLostKg,2500);valid(s);advance(s,700);assert.equal(at(s,'sa_amazon').reserveKg,7500);assert.equal(s.planetaryMetabolism.shipments[0].status,'delivered');valid(s);});

test('a cut artery blocks delivery instead of teleporting, and paid repair resumes the remaining cargo',()=>{const s=fixture(),r=seed(s),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:5000},api);assert(built.ok);assert(action(s,'planetary-metabolism-ship',{linkId:built.linkId,fromId:r.theaterId,amountKg:5000,kind:'reserve'},api).ok);damagePlanetaryArtery(s,built.linkId,1);advance(s,100);assert.equal(at(s,'sa_amazon'),undefined);assert(action(s,'planetary-metabolism-repair',{linkId:built.linkId,theaterId:r.theaterId,amountKg:5000},api).ok);advance(s,700);assert.equal(at(s,'sa_amazon').reserveKg,2500);valid(s);});

test('finale material export is local, protects maintenance and cannot be replayed',()=>{const s=fixture(),r=seed(s),request={amountKg:10000,receiptId:'invasion-brood-1',purpose:'Paid invasion brood'};const before=proof(s,api).heldKg;assert.equal(exportPlanetaryMetabolismQuote(s,r.theaterId,{...request,amountKg:r.reserveKg}).ok,false);assert(exportPlanetaryMetabolismMaterial(s,r.theaterId,request).ok);assert.equal(proof(s,api).heldKg,before-10000);assert.equal(exportPlanetaryMetabolismMaterial(s,r.theaterId,request).ok,false);valid(s);});

test('strict current-save restore rejects free mass, swapped freight, source inflation and false person yield',()=>{const s=fixture();seed(s);harvest(s);advance(s,10);for(const change of [r=>r.nodes.sa_southern.roles.feeding++,r=>r.totals.ecologyInputKg++,r=>r.totals.personInputKg=45,r=>r.nodes.sa_southern.fuelKg=Infinity,r=>r.nodes.sa_southern.expressions.push({id:'armored-assault',costFuelKg:0,basisKg:100,at:0})]){const raw=structuredClone(s.planetaryMetabolism);change(raw);assert.throws(()=>restorePlanetaryMetabolism(raw,s));}valid(s);});

test('million square kilometer thin coverage requires actual finite-source mass, not a display multiplier',()=>{const s=fixture(),r=seed(s,1e6);harvest(s);assert(action(s,'planetary-metabolism-adapt',{theaterId:r.theaterId,capability:'forest-digestion'},api).ok);const initialStock=s.planetaryTheaters.theaters.sa_southern.stockKg;advance(s,3600);const p=proof(s,api);assert(p.thinCoverageKm2>=1000000,JSON.stringify({area:p.thinCoverageKm2,tissue:p.tissueKg,raw:p.ecologyInputKg}));assert(p.tissueKg>=500000*1000000);assert(p.ecologyInputKg<=initialStock);assert(p.tissueKg<=1e6+p.ecologyInputKg*.55+1);assert.equal(p.nodes.length,1);valid(s);});


test('reused port labels cannot seed distant geography and founding tissue does not exist before paid arrival',()=>{const s=fixture();assert.equal(planetaryMetabolismSiteTheater(s,'shield'),'na_northern');assert.equal(planetaryMetabolismSiteTheater(s,'archipelago'),'as_southeast');for(const [siteId,theaterId]of [['shield','na_us'],['shield','na_mexico'],['archipelago','oc_pacific'],['archipelago','ocn_n_pacific'],['metropolis','as_china']]){const before=structuredClone(s);assert.equal(action(s,'planetary-metabolism-seed',{siteId,theaterId,capitalKg:1000},api).ok,false);assert.deepEqual(s,before);}const r=seed(s),original=proof(s,api).heldKg,built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:10000},api);assert(built.ok);const sent=action(s,'planetary-metabolism-retreat',{linkId:built.linkId,fromId:r.theaterId},api);assert(sent.ok,sent.message);assert.equal(proof(s,api).tissueKg,0);assert.equal(at(s,'sa_amazon'),undefined);assert(proof(s,api).heldKg<original);advance(s,100);assert.equal(at(s,'sa_amazon'),undefined);advance(s,1800);assert.equal(at(s,'sa_amazon').roles.assault,20000);assert.equal(proof(s,api).tissueKg,100000);valid(s);});

test('named garrisons subtract exact defense, arrive physically, pay maintenance and do not support other cities',()=>{const s=fixture(),r=seed(s),before=r.roles.defense,q=planetaryNamedGarrisonQuote(s,r.theaterId,{siteId:'coast',defenseKg:10000,fuelKg:5000});assert(q.ok,q.reason);const deployed=reservePlanetaryNamedGarrison(s,r.theaterId,{siteId:'coast',defenseKg:10000,fuelKg:5000},'guard-coast');assert(deployed.ok);assert.equal(r.roles.defense,before-10000);assert.equal(planetaryNamedGarrison(s,'coast').arrived,false);assert.equal(planetaryNamedGarrison(s,'southern').defenseKg,0);advance(s,q.travelSeconds+1);const g=planetaryNamedGarrison(s,'coast');assert(g.arrived&&g.supplied);assert(g.fuelKg<5000);valid(s);damagePlanetaryCombatTissue(s,g.reservationId,{defenseKg:2000});assert.equal(planetaryNamedGarrison(s,'coast').defenseKg,8000);const returning=releasePlanetaryNamedGarrison(s,'coast');assert(returning.ok);assert.equal(r.roles.defense,before-10000);assert.equal(planetaryNamedGarrison(s,'coast').supplied,false);advance(s,returning.returnAt-s.elapsed+1);assert.equal(r.roles.defense,before-2000);valid(s);});

test('named captured people and named finite food use explicit garrison-backed shared field processing',()=>{const s=fixture(),r=seed(s),siteId='coast';assert(controlPlanetaryNamedSite(s,siteId,{theaterId:r.theaterId,operationId:'authored-capture'}).ok);assert(transferPlanetaryNamedPeople(s,siteId,50,{kind:'capture'}).ok);assert.equal(action(s,'planetary-metabolism-process',{theaterId:r.theaterId,siteId,people:20,confirm:true},api).ok,false);const g=reservePlanetaryNamedGarrison(s,r.theaterId,{siteId,defenseKg:1000,fuelKg:1000},'named-test');assert(g.ok);advance(s,g.arrivalAt-s.elapsed+1);assert(action(s,'planetary-metabolism-process',{theaterId:r.theaterId,siteId,people:20,confirm:true},api).ok);assert(action(s,'planetary-metabolism-harvest',{theaterId:r.theaterId,siteId,maxSourceKg:500,commitment:'resupply',confirm:true},api).ok);advance(s,10);assert.equal(s.planetaryTheaters.namedSites[siteId].consumed,20);assert.equal(s.planetaryTheaters.namedSites[siteId].captured,30);assert.equal(s.planetaryTheaters.namedSites[siteId].withdrawnKg,500);assert.equal(proof(s,api).personInputKg,20*45);assert.equal(proof(s,api).ecologyInputKg,500);valid(s);});

test('one freight role cannot process locally and load unlimited ships simultaneously',()=>{const s=fixture(),r=seed(s);assert(action(s,'planetary-metabolism-adapt',{theaterId:r.theaterId,capability:'forest-digestion'},api).ok);harvest(s);const built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:10000},api);assert(built.ok);assert(action(s,'planetary-metabolism-priority',{theaterId:r.theaterId,priority:'transport'},api).ok);assert(action(s,'planetary-metabolism-ship',{linkId:built.linkId,fromId:r.theaterId,amountKg:1000,kind:'reserve'},api).ok);const freightBudget=r.roles.freight*C.freightKgPerKgSecond*.25,before=proof(s,api).ecologyInputKg;advance(s,.25);const sourceWork=proof(s,api).ecologyInputKg-before,loaded=s.planetaryMetabolism.shipments[0].loadedKg;assert(sourceWork+loaded<=freightBudget+1e-6);valid(s);});


test('completed native field capital and its exact disjoint footprint move once without rebuying tissue or breaking original receipts',()=>{const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism','language');s.hiveMutations=undefined;const t=s.sites.find(t=>t.id==='foundry');Object.assign(t,{owned:true,discovered:true,ruined:false,health:1,biomass:1e8,administration:'rule'});const group=addGroup(s,{formId:'warden',siteId:t.id,capital:Array(80).fill(40),biomass:1000});const started=hungerDomainsAction(s,'life-hunger-domain-start',{domainId:'europe',mode:'harvest',siteId:t.id,groupIds:[group.id],confirm:true},{frontierSpaceReason:()=>''});assert(started.ok,started.message);const j=s.hungerDomains.jobs[0];for(let i=0;i<10000&&j.status!=='completed';i++){s.elapsed++;hungerDomainsTick(s,{siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{hungerDomainsUpkeep:hungerDomainsBiomassDemand(s,t),maintenanceFactor:1,service:1}])),hungerDomainsRates:{[j.id]:{rate:1}}},1,{});}assert.equal(j.status,'completed',j.reason);assert(ensurePlanetaryTheaters(s).ok);s.planetaryMetabolism=createPlanetaryMetabolism(s);const capital=j.frontCapital,fuel=j.remoteFuel,area=j.affectedArea,beforeBank=t.biomass,observations=[],bridge={...api,hungerDomainsPlanetaryExportQuote,hungerDomainsExportPlanetaryFront,recordPlanetaryWarObservation:(state,e)=>{assert(j.frontCapital<capital);observations.push(e);}};assert.equal(quote(s,'planetary-metabolism-import-front',{theaterId:'eu_atlantic',jobId:j.id},bridge).ok,false);const out=action(s,'planetary-metabolism-import-front',{theaterId:'eu_central',jobId:j.id,capitalKg:capital*.7,fuelKg:fuel*.5},bridge);assert(out.ok,out.message);assert.equal(t.biomass,beforeBank);assert.deepEqual(observations,[{kind:'occupation',theaterId:'eu_central',sourceId:j.planetaryExport.receiptId,swarmMassKg:capital*.7}]);assert(Math.abs(j.frontCapital-capital*.3)<1e-6);assert.equal(at(s,'eu_central').legacyReachKm2,j.planetaryExport.areaKm2);assert(Math.abs(j.planetaryExport.areaKm2-area*.7)<1e-8);assert.equal(action(s,'planetary-metabolism-import-front',{theaterId:'eu_central',jobId:j.id},bridge).ok,false);assert.deepEqual(restoreHungerDomains(structuredClone(s.hungerDomains),s),s.hungerDomains);assert.deepEqual(restoreLifeAccount(structuredClone(s.lifeAccount),s),s.lifeAccount);assert.deepEqual(restorePlanetaryTheaters(structuredClone(s.planetaryTheaters),s),s.planetaryTheaters);valid(s);});


test('bounded founder cargo leaves an operating source and creates destination anatomy only after real travel',()=>{const s=fixture(),r=seed(s);harvest(s);const built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:10000},api);assert(built.ok);const p={linkId:built.linkId,fromId:r.theaterId,capitalKg:20000,profile:'balanced',fuelKg:6000,reserveKg:1000},q=quote(s,'planetary-metabolism-found',p,api);assert(q.ok,q.reason);assert(q.sourceOperationalAfter);const before={...r.roles};assert(action(s,'planetary-metabolism-found',p,api).ok);assert.equal(r.roles.assault,before.assault-4000);assert.equal(r.standingHarvest.enabled,true);assert.equal(at(s,'sa_amazon'),undefined);advance(s,1);assert.equal(at(s,'sa_amazon'),undefined);advance(s,700);const child=at(s,'sa_amazon');assert(child);assert.equal(child.roles.assault,4000);assert.equal(child.reserveKg,1000);assert(child.fuelKg>0&&child.fuelKg<6000);assert(proof(s,api).nodes.length===2);valid(s);});

test('fleet construction spends only unused freight and synapse capacity once per native tick',()=>{const s=fixture(),r=seed(s);assert.equal(takePlanetaryConstructionCapacity(s,r.theaterId,100,.25).ok,false);advance(s,.25);const budget=s.planetaryMetabolism.work.byTheater[r.theaterId],available=Math.min(budget.freightKg,budget.synapseKg),fuel=r.fuelKg;const worked=takePlanetaryConstructionCapacity(s,r.theaterId,1e9,.25);assert(worked.ok);assert.equal(worked.amountKg,available);assert.equal(takePlanetaryConstructionCapacity(s,r.theaterId,1e9,.25).amountKg,0);assert(Math.abs((fuel-r.fuelKg)-worked.amountKg*C.processingFuelKgPerRawKg)<1e-7);valid(s);s.elapsed+=.25;assert.equal(takePlanetaryConstructionCapacity(s,r.theaterId,100,.25).ok,false);});

test('garrison resupply debits its source immediately and arrives later without losing accounting',()=>{const s=fixture(),r=seed(s),g=reservePlanetaryNamedGarrison(s,r.theaterId,{siteId:'coast',defenseKg:1000,fuelKg:1000},'resupply-guard');assert(g.ok);advance(s,g.arrivalAt-s.elapsed+1);const sourceFuel=r.fuelKg,old=planetaryNamedGarrison(s,'coast').fuelKg,shipment=resupplyPlanetaryNamedGarrison(s,'coast',500);assert(shipment.ok);assert.equal(r.fuelKg,sourceFuel-505);assert.equal(planetaryNamedGarrison(s,'coast').fuelKg,old);assert.equal(planetaryNamedGarrison(s,'coast').pendingSupplyKg,500);assert.equal(releasePlanetaryNamedGarrison(s,'coast').ok,false);valid(s);advance(s,shipment.arrivalAt-s.elapsed+1);assert.equal(planetaryNamedGarrison(s,'coast').pendingSupplyKg,0);assert(planetaryNamedGarrison(s,'coast').fuelKg>old);valid(s);});


test('retained native source uses the same powered role budget, captured-only people, and its original disjoint ledger',()=>{const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism','language');s.hiveMutations=undefined;const t=s.sites.find(t=>t.id==='foundry');Object.assign(t,{owned:true,discovered:true,ruined:false,health:1,biomass:1e8,administration:'rule'});const group=addGroup(s,{formId:'warden',siteId:t.id,capital:Array(80).fill(40),biomass:1000});assert(hungerDomainsAction(s,'life-hunger-domain-start',{domainId:'europe',mode:'harvest',siteId:t.id,groupIds:[group.id],confirm:true},{frontierSpaceReason:()=>''}).ok);const j=s.hungerDomains.jobs[0],nativeStep=()=>{s.elapsed++;hungerDomainsTick(s,{siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{hungerDomainsUpkeep:hungerDomainsBiomassDemand(s,t),maintenanceFactor:1,service:1}])),hungerDomainsRates:{[j.id]:{rate:1}}},1,{});};for(let i=0;i<10000&&j.status!=='working';i++)nativeStep();assert.equal(j.status,'working');for(let i=0;i<5;i++)nativeStep();assert(ensurePlanetaryTheaters(s).ok);s.planetaryMetabolism=createPlanetaryMetabolism(s);seed(s,100000,'eu_central','foundry');assert.equal(action(s,'planetary-metabolism-harvest',{theaterId:'eu_central',sourceDomainId:'europe',maxSourceKg:1000,confirm:true},api).ok,false);assert(hungerDomainsAction(s,'life-hunger-domain-return',{id:j.id},{}).ok);for(let i=0;i<10000&&j.status!=='returned';i++)nativeStep();assert.equal(j.status,'returned');const left=planetaryNativeRemainderView(s,'europe'),people=Math.min(5,left.availablePopulation);assert(left.availableStockKg>=1000&&people>0,left.disabledReason);assert.equal(transferPlanetaryNativeRemainderPeople(s,'europe',people,{kind:'capture'}).people,people);const theaterBefore=structuredClone(s.planetaryTheaters.theaters);assert(action(s,'planetary-metabolism-process',{theaterId:'eu_central',sourceDomainId:'europe',people,confirm:true},api).ok);assert(action(s,'planetary-metabolism-harvest',{theaterId:'eu_central',sourceDomainId:'europe',maxSourceKg:1000,commitment:'resupply',confirm:true},api).ok);advance(s,10);assert.equal(s.planetaryTheaters.nativeRemainders.europe.withdrawnKg,1000);assert.equal(s.planetaryTheaters.nativeRemainders.europe.consumed,people);assert.deepEqual(s.planetaryTheaters.theaters,theaterBefore);assert.equal(proof(s,api).ecologyInputKg,1000);assert.equal(proof(s,api).personInputKg,people*45);assert.deepEqual(restoreHungerDomains(structuredClone(s.hungerDomains),s),s.hungerDomains);assert.deepEqual(restorePlanetaryTheaters(structuredClone(s.planetaryTheaters),s),s.planetaryTheaters);valid(s);});


test('regional samples withdraw finite source through paid shared capacity and record actual ecology',()=>{const s=fixture(),r=seed(s,1000,'af_central','forest'),before=proof(s,api).heldKg,bank=r.fuelKg;const sample=action(s,'planetary-metabolism-sample',{theaterId:r.theaterId},api);assert(sample.ok,sample.message);assert.equal(s.planetaryMetabolism.samples.length,0);assert.equal(r.fuelKg,bank-.1);advance(s,1);const receipt=s.planetaryMetabolism.samples[0];assert.equal(receipt.theaterId,'af_central');assert.equal(receipt.habitat,'local-ecology');assert.match(receipt.ecology,/forest/);assert.equal(receipt.amountKg,3);assert.match(receipt.firstSourceReceiptId,/^theater-/);assert.equal(proof(s,api).ecologyInputKg,3);assert.equal(receipt.pressureKitKg,0);assert.equal(action(s,'planetary-metabolism-sample',{theaterId:r.theaterId},api).ok,false);valid(s);const forged=structuredClone(s.planetaryMetabolism);forged.samples[0].ecology='a different ecosystem';assert.throws(()=>restorePlanetaryMetabolism(forged,s));});

test('a bounded ocean sample pays a disposable pressure kit without granting unrestricted marine feeding',()=>{const s=fixture(),r=seed(s,1000,'ocn_n_atlantic','abyss'),before=proof(s,api),fuel=r.fuelKg;assert.equal(quote(s,'planetary-metabolism-harvest',{theaterId:r.theaterId},api).ok,false);const sample=action(s,'planetary-metabolism-sample',{theaterId:r.theaterId,amountKg:3},api);assert(sample.ok,sample.reason);assert.equal(r.fuelKg,fuel-12.1);assert.equal(proof(s,api).wasteKg-before.wasteKg,12);assert.equal(s.planetaryMetabolism.samples.length,0);advance(s,1);assert.equal(s.planetaryMetabolism.samples[0].pressureKitKg,12);assert.equal(s.planetaryMetabolism.samples[0].habitat,'pressure-protected-deep-water');const earlier=structuredClone(s.planetaryMetabolism);delete earlier.samples[0].habitat;assert.equal(restorePlanetaryMetabolism(earlier,s).samples[0].habitat,'pressure-protected-deep-water');const forgedHabitat=structuredClone(s.planetaryMetabolism);forgedHabitat.samples[0].habitat='local-ecology';assert.throws(()=>restorePlanetaryMetabolism(forgedHabitat,s));assert.equal(s.planetaryMetabolism.samples[0].amountKg,3);assert.equal(quote(s,'planetary-metabolism-harvest',{theaterId:r.theaterId},api).ok,false);valid(s);const f=fixture();seed(f,1000,'ocn_n_atlantic','abyss');assert.equal(action(f,'planetary-metabolism-sample',{theaterId:'ocn_n_atlantic',amountKg:11},api).ok,false);const blocked={...api,planetaryWarHarvestAccess:()=>({ok:false,reason:'No actual controlled sampling ground.'})};assert.equal(action(f,'planetary-metabolism-sample',{theaterId:'ocn_n_atlantic'},blocked).ok,false);});


for(const phase of ['loading','travel'])test(`a paid observed blockade delays real cargo and refuses money-only repair until actual guards clear it (${phase})`,()=>{
 const s=fixture(),r=seed(s,1e6,'eu_atlantic','icevault');s.planetaryWar=createPlanetaryWar(s);const options={...api,planetaryWarArteryAccess};
 const built=buildPaidLink(s,{fromId:r.theaterId,toId:'eu_central',capitalKg:10000},options);assert(built.ok);assert(action(s,'planetary-metabolism-ship',{linkId:built.linkId,fromId:r.theaterId,amountKg:20000,kind:'reserve'},options).ok);advance(s,phase==='travel'?120:.25,options);
 assert(recordPlanetaryWarObservation(s,{theaterId:r.theaterId,kind:'occupation',sourceId:'authored-paid-body',swarmMassKg:1.01e6}).ok);s.elapsed++;planetaryWarTick(s,1,options);const f=s.planetaryWar.formations.find(f=>f.originTheaterId===r.theaterId&&f.status==='active');assert(f);
 const observed=planetaryWarObservedArtery(s,{theaterId:r.theaterId,linkId:built.linkId,sourceId:'actual-visible-convoy'});assert(observed.ok);const stores=f.supplyUnits;assert(planetaryHumanOperation(s,f.id,'interdict',{observationId:observed.observationId}).ok);assert(f.supplyUnits<stores);
 const sh=s.planetaryMetabolism.shipments[0],loaded=sh.loadedKg,travel=sh.travelRemainingSeconds;const access=planetaryMetabolismStatus(s,options).links[0].arteryAccess;assert(access.blocked,JSON.stringify(access));const snapshot=structuredClone(s);assert.equal(action(s,'planetary-metabolism-repair',{linkId:built.linkId,amountKg:1000},options).ok,false);assert.deepEqual(s,snapshot);
 advance(s,5,options);assert.equal(sh.loadedKg,loaded);assert.equal(sh.travelRemainingSeconds,travel);assert.equal(at(s,'eu_central'),undefined);
 const fuel=r.fuelKg;assert(action(s,'planetary-metabolism-allocate',{theaterId:r.theaterId,profile:'defense'},options).ok);assert(r.fuelKg<fuel);assert.equal(planetaryMetabolismStatus(s,options).links[0].arteryAccess.loadingFactor,1);assert(action(s,'planetary-metabolism-repair',{linkId:built.linkId,amountKg:1000},options).ok);advance(s,1,options);if(phase==='travel')assert(sh.travelRemainingSeconds<travel);else assert(sh.loadedKg>loaded);advance(s,800,options);assert.equal(sh.status,'delivered');assert.equal(at(s,'eu_central').reserveKg,20000);valid(s);
});

test('endpoint guards are shared across arteries and carried guards belong only to their actual convoy',()=>{
 const s=fixture(),r=seed(s,100000,'eu_central','foundry'),links=['eu_atlantic','eu_eastern'].map(toId=>buildPaidLink(s,{fromId:r.theaterId,toId,capitalKg:1000},api));for(const l of links)assert(l.ok);
 for(const l of links)assert(action(s,'planetary-metabolism-ship',{linkId:l.linkId,fromId:r.theaterId,kind:'reserve',amountKg:1000},api).ok);
 const guards=planetaryMetabolismArteryGuards(s)[r.theaterId],status=planetaryMetabolismStatus(s,api),combat=planetaryMetabolismCombatStatus(s).nodes.find(x=>x.theaterId===r.theaterId);assert.equal(guards.assignedKg,r.roles.defense*.5);assert.equal(combat.roles.defense+guards.assignedKg,r.roles.defense);assert.equal(status.links.reduce((a,l)=>a+l.arteryAccess.localDefenseKg,0),guards.assignedKg);
 assert(action(s,'planetary-metabolism-found',{linkId:links[0].linkId,fromId:r.theaterId,capitalKg:10000,fuelKg:2000,reserveKg:100},api).ok);const after=planetaryMetabolismStatus(s,api);assert.equal(after.links[0].arteryAccess.escortDefenseKg,1500);assert.equal(after.links[1].arteryAccess.escortDefenseKg,0);advance(s,60);assert.equal(planetaryMetabolismStatus(s,api).links[0].arteryAccess.escortDefenseKg,0,'an escort still loading cannot protect an older convoy already travelling');valid(s);
});


test('paid immature growth needs both biological development and actual shared work before its role exists',()=>{
 const s=fixture(),r=seed(s),feeding=r.roles.feeding,held=proof(s,api).heldKg;assert(action(s,'planetary-metabolism-grow',{theaterId:r.theaterId,role:'feeding',amountKg:10000},api).ok);
 assert.equal(r.roles.feeding,feeding);assert.equal(proof(s,api).immatureKg,10000);assert.equal(proof(s,api).heldKg,held);assert.equal(planetaryMetabolismCombatStatus(s).nodes[0].immatureKg,10000);assert.equal(proof(s,api).tissueKg,100000);
 advance(s,60);assert.equal(r.roles.feeding,feeding);assert.equal(proof(s,api).immatureKg,10000);assert.equal(r.growth.workKg,20000);assert(Math.abs(r.growth.fuelSpentKg-160)<1e-8);assert(r.broods[0].readyAt>=r.broods[0].createdAt+120);valid(s);
 advance(s,80);assert.equal(r.roles.feeding,feeding+10000);assert.equal(proof(s,api).immatureKg,0);assert.equal(r.growth.maturedKg,10000);assert.equal(r.growth.createdKg,10000);valid(s);
});

test('growth and transport priorities compete for the same paid work rather than duplicate fleet capacity',()=>{
 const s=fixture(),r=seed(s);assert(action(s,'planetary-metabolism-grow',{theaterId:r.theaterId,role:'feeding',amountKg:20000},api).ok);harvest(s);const transport=structuredClone(s);assert(action(transport,'planetary-metabolism-priority',{theaterId:r.theaterId,priority:'transport'},api).ok);
 const freight=r.roles.freight*C.freightKgPerKgSecond*.25;advance(s,.25);advance(transport,.25);const t=at(transport),p=proof(s,api),tp=proof(transport,api);assert(r.growth.workKg>t.growth.workKg);assert(s.planetaryMetabolism.work.byTheater[r.theaterId].freightKg<transport.planetaryMetabolism.work.byTheater[t.theaterId].freightKg);
 const fleet=takePlanetaryConstructionCapacity(s,r.theaterId,1e9,.25);assert(fleet.ok);assert(r.growth.workKg+p.ecologyInputKg+fleet.amountKg<=freight+1e-7);assert.equal(takePlanetaryConstructionCapacity(s,r.theaterId,1e9,.25).amountKg,0);assert.equal(p.tissueKg,tp.tissueKg);assert(p.immatureKg>0&&tp.immatureKg>0);valid(s);valid(transport);
});

test('immature tissue is vulnerable, recoverable with real loss, and cannot be forged into mature tissue on restore',()=>{
 const s=fixture(),r=seed(s);assert(action(s,'planetary-metabolism-grow',{theaterId:r.theaterId,role:'defense',amountKg:10000},api).ok);const lost=damagePlanetaryNodeTissue(s,r.theaterId,{immatureKg:1000},'observed-brood-attack');assert.equal(lost.immatureKg,1000);assert.equal(lost.lostKg,1000);const bank=r.reserveKg,fuel=r.fuelKg;assert(action(s,'planetary-metabolism-recycle-brood',{theaterId:r.theaterId,amountKg:2000},api).ok);assert.equal(r.reserveKg,bank+1600);assert.equal(r.fuelKg,fuel-40);assert.equal(proof(s,api).immatureKg,7000);assert.equal(r.growth.lostKg,1000);assert.equal(r.growth.recycledKg,2000);valid(s);
 for(const mutate of [raw=>{const n=raw.nodes.sa_southern;n.roles.defense+=100;n.broods[0].roles.defense-=100;},raw=>raw.nodes.sa_southern.broods[0].readyAt=0,raw=>raw.nodes.sa_southern.broods[0].workKg++,raw=>{for(const key of ['broods','growth','workPriority','maturationRateKgPerSecond'])delete raw.nodes.sa_southern[key];}]){const raw=structuredClone(s.planetaryMetabolism);mutate(raw);assert.throws(()=>restorePlanetaryMetabolism(raw,s));}
 r.reserveKg+=r.fuelKg;r.fuelKg=0;advance(s,1);assert(proof(s,api).immatureKg<7000);assert.equal(r.growth.maturedKg,0);assert.match(r.lastReason,/starving/);valid(s);
});

test('earlier earned mature bodies restore with empty brood metadata, never an invented replacement',()=>{const s=fixture();seed(s);const raw=structuredClone(s.planetaryMetabolism),held=proof(s,api).heldKg;raw.version=1;for(const r of Object.values(raw.nodes))for(const key of ['broods','growth','workPriority','maturationRateKgPerSecond','reclaimOrder','reclamation','reclaimRateKgPerSecond'])delete r[key];s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);assert.equal(proof(s,api).heldKg,held);assert.equal(proof(s,api).immatureKg,0);assert.equal(proof(s,api).tissueKg,100000);valid(s);});

test('holding and cancelling native work remain available during a pending decision without granting new commitments',()=>{const s=fixture(),r=seed(s);harvest(s);assert(transferPlanetaryTheaterPeople(s,r.theaterId,2,{kind:'capture',source:'population'}).ok);assert(action(s,'planetary-metabolism-process',{theaterId:r.theaterId,people:2,confirm:true},api).ok);s.event={id:'pending-test'};s.lifeStory.pending={id:'pending-life-test'};assert(action(s,'planetary-metabolism-hold',{theaterId:r.theaterId},api).ok);assert(action(s,'planetary-metabolism-cancel-processing',{theaterId:r.theaterId},api).ok);assert.equal(r.standingHarvest.enabled,false);assert.equal(r.processingOrder,null);assert.equal(action(s,'planetary-metabolism-grow',{theaterId:r.theaterId,role:'feeding',amountKg:100},api).ok,false);});


test('raw site seeding rejects an unsupported first founder and queues paid tissue at an existing mature body',()=>{
 const s=fixture(),p={theaterId:'sa_southern',siteId:'coast',capitalKg:1000,fuelKg:500,reserveKg:300},before=structuredClone(s);const denied=action(s,'planetary-metabolism-seed',p,api);assert.equal(denied.ok,false);assert.match(denied.reason,/completed paid native field front/);assert.deepEqual(s,before);
 const r=seed(s),mass=proof(s,api).tissueKg,bank=s.sites.find(t=>t.id==='coast').biomass;assert(action(s,'planetary-metabolism-seed',p,api).ok);assert.equal(s.sites.find(t=>t.id==='coast').biomass,bank-1800);assert.equal(proof(s,api).tissueKg,mass);assert.equal(proof(s,api).immatureKg,1000);advance(s,60);assert.equal(proof(s,api).tissueKg,mass);advance(s,80);assert.equal(proof(s,api).tissueKg,mass+1000);valid(s);
});

test('elapsed time alone cannot mature broods without actual mature freight and synaptic work',()=>{const s=fixture(),r=seed(s),before=r.roles.feeding;assert(action(s,'planetary-metabolism-grow',{theaterId:r.theaterId,role:'feeding',amountKg:1000},api).ok);assert.equal(damagePlanetaryNodeTissue(s,r.theaterId,{freightKg:r.roles.freight},'observed-freight-loss').roles.freight,20000);advance(s,180);assert.equal(r.roles.feeding,before);assert.equal(r.growth.workKg,0);assert.equal(proof(s,api).immatureKg,1000);assert.equal(r.growth.maturedKg,0);valid(s);});


test('settled native-war escrow compacts only after every retained owner releases its reference',()=>{
 const s=fixture(),r=seed(s),ids=[];for(let i=1;i<=520;i++){const q=reservePlanetaryCombatTissue(s,r.theaterId,{assaultKg:1,fuelKg:1,targetTheaterId:r.theaterId},`planetary-assault-${i}`);assert(q.ok);ids.push(q.reservationId);damagePlanetaryCombatTissue(s,q.reservationId,{assaultKg:.001});consumePlanetaryCombatFuel(s,q.reservationId,.01);assert(settlePlanetaryCombatTissue(s,q.reservationId).ok);}
 s.planetaryWar={assaults:[{id:'planetary-assault-1',reservationId:ids[0]}]};s.authoredOtherOwner={reservationId:ids[1]};const loss=s.planetaryMetabolism.totals.tissueLostKg;advance(s,.25);assert.equal(s.planetaryMetabolism.reservations.length,256);assert.equal(s.planetaryMetabolism.archive.combatReservations,264);assert(s.planetaryMetabolism.reservations.some(x=>x.id===ids[0]));assert(s.planetaryMetabolism.reservations.some(x=>x.id===ids[1]));assert.equal(s.planetaryMetabolism.totals.tissueLostKg,loss);assert(s.planetaryMetabolism.totals.fuelBurnedKg>=5.2);valid(s);
});

test('invalid immature damage cannot partially subtract mature roles',()=>{const s=fixture(),r=seed(s),before=structuredClone(s);assert.equal(damagePlanetaryNodeTissue(s,r.theaterId,{defenseKg:100,immatureKg:NaN},'invalid-request').ok,false);assert.deepEqual(s,before);});


function nativeSupplyFixture(){const s=fixture(),r=seed(s,10000),t=s.sites.find(t=>t.id==='coast');t.biomass=0;const g=reservePlanetaryNamedGarrison(s,r.theaterId,{siteId:t.id,defenseKg:100,fuelKg:1000},'native-body-guard');assert(g.ok,g.reason);advance(s,g.arrivalAt-s.elapsed+1);return {s,r,t,g};}

test('native-body supply quotes require exact owned local control and an arrived supplied garrison without mutation',()=>{
 const s=fixture(),r=seed(s,10000),p={theaterId:r.theaterId,siteId:'coast',amountKg:1000};let before=structuredClone(s);assert.equal(quote(s,'planetary-metabolism-supply-site',p,api).ok,false);assert.deepEqual(s,before);
 const g=reservePlanetaryNamedGarrison(s,r.theaterId,{siteId:p.siteId,defenseKg:100,fuelKg:1000},'supply-test');assert(g.ok);assert.equal(quote(s,'planetary-metabolism-supply-site',p,api).ok,false);advance(s,g.arrivalAt-s.elapsed+1);
 before=structuredClone(s);const q=quote(s,'planetary-metabolism-supply-site',p,api);assert(q.ok,q.reason);assert(q.distanceKm>0&&q.travelSeconds>30&&q.freightWorkKg===2000);assert.equal(q.fuelCostKg,q.departureFuelKg+q.workFuelKg);assert.deepEqual(s,before);
 assert.equal(quote(s,'planetary-metabolism-supply-site',{...p,siteId:'metropolis'},api).ok,false);assert.equal(quote(s,'planetary-metabolism-supply-site',p,{...api,authorityReason:()=> 'Independent native command.'}).ok,false);
 const t=s.sites.find(t=>t.id===p.siteId);t.owner='sibling';assert.equal(quote(s,'planetary-metabolism-supply-site',p,api).ok,false);t.owner='cities';t.administration=null;assert.equal(quote(s,'planetary-metabolism-supply-site',p,api).ok,false);t.owner=null;
 assert(controlPlanetaryNamedSite(s,t.id,{theaterId:r.theaterId,controlled:false,operationId:'lost-command'}).ok);assert.equal(quote(s,'planetary-metabolism-supply-site',p,api).ok,false);valid(s);
});

test('paid native-body cargo remains held in transit and credits exactly one native bank/export only after shared work and travel',()=>{
 const {s,r,t}=nativeSupplyFixture(),p={theaterId:r.theaterId,siteId:t.id,amountKg:1000},before={reserve:r.reserveKg,fuel:r.fuelKg,held:proof(s,api).heldKg,gathered:s.totalGathered,stats:structuredClone(s.stats),people:t.population},q=quote(s,'planetary-metabolism-supply-site',p,api),sent=action(s,'planetary-metabolism-supply-site',p,api);assert(sent.ok,sent.reason);
 assert.equal(r.reserveKg,before.reserve-1000);assert.equal(r.fuelKg,before.fuel-q.departureFuelKg);assert.equal(t.biomass,0);assert.equal(proof(s,api).nativeSupplyInTransitKg,1000);assert.equal(proof(s,api).heldKg,before.held-q.departureFuelKg);assert.equal(s.planetaryMetabolism.exports.length,0);assert.equal(action(s,'planetary-metabolism-supply-site',p,api).ok,false);valid(s);
 advance(s,q.minimumLoadingSeconds);assert.equal(t.biomass,0);let sh=s.planetaryMetabolism.shipments.find(x=>x.id===sent.shipmentId);assert(sh.transportWorkKg>0);valid(s);s.planetaryMetabolism=restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s);
 advance(s,q.duration+1);sh=s.planetaryMetabolism.shipments.find(x=>x.id===sent.shipmentId);assert.equal(sh.status,'delivered');assert.equal(t.biomass,1000);assert.equal(sh.loadedKg,1000);assert(Math.abs(sh.transportWorkKg-2000)<1e-6);assert(Math.abs(sh.workFuelKg-q.workFuelKg)<1e-6);assert.equal(proof(s,api).nativeSupplyInTransitKg,0);assert.equal(proof(s,api).nativeSuppliedKg,1000);
 const receipt=s.planetaryMetabolism.exports[0];assert.equal(receipt.purpose,'native-body-supply');assert.equal(receipt.siteId,t.id);assert.equal(receipt.shipmentId,sh.id);assert.equal(receipt.amountKg,1000);assert.equal(s.totalGathered,before.gathered);assert.equal(s.stats.gathered,before.stats.gathered);assert.equal(t.population,before.people);assert.equal(proof(s,api).ecologyInputKg,0);assert.equal(proof(s,api).personInputKg,0);
 advance(s,10);assert.equal(t.biomass,1000);assert.equal(s.planetaryMetabolism.exports.length,1);assert.equal(exportPlanetaryMetabolismMaterial(s,r.theaterId,{amountKg:100,receiptId:'fake-native',purpose:'native-body-supply'}).ok,false);valid(s);
 for(const change of [m=>m.shipments[0].siteId='metropolis',m=>m.shipments[0].workFuelKg++,m=>m.exports[0].siteId='metropolis',m=>m.shipments[0].status='travelling']){const raw=structuredClone(s.planetaryMetabolism);change(raw);assert.throws(()=>restorePlanetaryMetabolism(raw,s));}
 const view=planetaryMetabolismStatus(s,api);assert.equal(view.shipments[0].destinationName,t.name);assert.equal(view.nodes[0].siteSupplyTargets.find(x=>x.siteId===t.id).payload.amountKg,1000);
});

test('native cargo loading and travel compete with feeding and fleet work and stop when source transport disappears',()=>{
 const {s,r,t}=nativeSupplyFixture();harvest(s,'resupply');const sent=action(s,'planetary-metabolism-supply-site',{theaterId:r.theaterId,siteId:t.id,amountKg:1000},api);assert(sent.ok,sent.reason);
 const available=Math.min(r.roles.freight*C.freightKgPerKgSecond,r.roles.synapse*C.synapseKgPerKgSecond)*.25,beforeSource=proof(s,api).ecologyInputKg;advance(s,.25);const sh=s.planetaryMetabolism.shipments.find(x=>x.id===sent.shipmentId),work=sh.transportWorkKg,processed=proof(s,api).ecologyInputKg-beforeSource,fleet=takePlanetaryConstructionCapacity(s,r.theaterId,1e9,.25);assert(work>0);assert(processed+work+fleet.amountKg<=available+1e-6);
 damagePlanetaryNodeTissue(s,r.theaterId,{freightKg:r.roles.freight},'actual-transport-destruction');const progress=sh.travelRemainingSeconds,loaded=sh.loadedKg;advance(s,500);assert.equal(sh.loadedKg,loaded);assert.equal(sh.travelRemainingSeconds,progress);assert.equal(t.biomass,0);assert.equal(sh.status,'travelling');valid(s);
});

test('native cargo pauses on authority or garrison loss, records actual losses, and resumes surviving cargo only',()=>{
 const {s,r,t,g}=nativeSupplyFixture(),sent=action(s,'planetary-metabolism-supply-site',{theaterId:r.theaterId,siteId:t.id,amountKg:1000},api);assert(sent.ok);advance(s,10);const sh=s.planetaryMetabolism.shipments.find(x=>x.id===sent.shipmentId),remaining=sh.travelRemainingSeconds;
 t.owned=false;advance(s,100);assert.equal(sh.travelRemainingSeconds,remaining);assert.equal(t.biomass,0);assert.match(sh.reason,/native command/);t.owned=true;
 const actual=damagePlanetarySiteSupply(s,sh.id,200,'observed-cargo-strike');assert.equal(actual.lostKg,200);assert.equal(proof(s,api).cargoLostKg,200);assert.equal(proof(s,api).nativeSupplyInTransitKg,800);valid(s);
 const garrison=planetaryNamedGarrison(s,t.id);consumePlanetaryCombatFuel(s,g.reservationId,garrison.fuelKg);advance(s,20);assert.equal(sh.travelRemainingSeconds,remaining);assert.equal(t.biomass,0);assert.match(sh.reason,/supplied planetary garrison/);
 const supply=resupplyPlanetaryNamedGarrison(s,t.id,500);assert(supply.ok,supply.reason);advance(s,supply.arrivalAt-s.elapsed+remaining+2);assert.equal(t.biomass,800);assert.equal(sh.status,'delivered');assert.equal(s.planetaryMetabolism.exports[0].amountKg,800);valid(s);
});

test('recalling native cargo returns only actual source-held or physically returned material without a destination export',()=>{
 const {s,r,t}=nativeSupplyFixture(),p={theaterId:r.theaterId,siteId:t.id,amountKg:1000},reserve=r.reserveKg,first=action(s,'planetary-metabolism-supply-site',p,api);assert(first.ok);assert(action(s,'planetary-metabolism-recall-site-supply',{shipmentId:first.shipmentId},api).ok);assert.equal(r.reserveKg,reserve);assert.equal(t.biomass,0);assert.equal(s.planetaryMetabolism.shipments[0].status,'returned');valid(s);
 const second=action(s,'planetary-metabolism-supply-site',p,api);assert(second.ok);advance(s,20);const sh=s.planetaryMetabolism.shipments.find(x=>x.id===second.shipmentId);t.owned=false;const q=quote(s,'planetary-metabolism-recall-site-supply',{shipmentId:sh.id},api);assert(q.ok,q.reason);assert(q.returnSeconds>0&&q.returnFuelKg>0);assert(action(s,'planetary-metabolism-recall-site-supply',{shipmentId:sh.id},api).ok);assert.equal(r.reserveKg,reserve-1000);assert.equal(action(s,'planetary-metabolism-recall-site-supply',{shipmentId:sh.id},api).ok,false);valid(s);
 advance(s,q.returnSeconds+2);assert.equal(sh.status,'returned');assert.equal(r.reserveKg,reserve);assert.equal(t.biomass,0);assert.equal(s.planetaryMetabolism.exports.length,0);valid(s);
});

test('destroyed native-body cargo leaves no export, bank credit or phantom in-transit mass',()=>{
 const {s,r,t}=nativeSupplyFixture(),sent=action(s,'planetary-metabolism-supply-site',{theaterId:r.theaterId,siteId:t.id,amountKg:1000},api);assert(sent.ok);assert.equal(damagePlanetarySiteSupply(s,sent.shipmentId,Infinity,'invalid').ok,false);assert.equal(damagePlanetarySiteSupply(s,sent.shipmentId,10000,'observed-total-loss').lostKg,1000);advance(s,500);assert.equal(t.biomass,0);assert.equal(s.planetaryMetabolism.exports.length,0);assert.equal(proof(s,api).nativeSupplyInTransitKg,0);assert.equal(proof(s,api).cargoLostKg,1000);valid(s);
});


test('paid standing processing can finish real secured terminal residue without inventing more habitat',()=>{
 const s=fixture(),r=seed(s,1000,'ocn_n_atlantic','abyss'),src=s.planetaryTheaters.theaters[r.theaterId];assert(action(s,'planetary-metabolism-adapt',{theaterId:r.theaterId,capability:'marine-circulation'},api).ok);
 const scorched=withdrawPlanetaryTheaterMaterial(s,r.theaterId,src.stockKg-.125,{kind:'scorch',sourceId:'authored-near-total-scorching'});assert(scorched.ok);const drift=src.initialAreaKm2-src.consumedAreaKm2;src.consumedAreaKm2=src.initialAreaKm2;s.hungerDomains.domains.ocean.consumedArea+=drift;s.hungerBiosphere.domains.ocean.consumedArea+=drift;assert.equal(src.stockKg,.125);
 assert(action(s,'planetary-metabolism-harvest',{theaterId:r.theaterId,maxSourceKg:.125,commitment:'resupply',confirm:true},api).ok);advance(s,.25);assert.equal(src.stockKg,.125);assert.equal(proof(s,api).ecologyInputKg,0);
 assert(controlPlanetaryTheaterArea(s,r.theaterId,src.initialAreaKm2,{sourceId:'actual-full-control'}).ok);const before=src.consumedAreaKm2;advance(s,.25);assert.equal(src.stockKg,0);assert.equal(src.consumedAreaKm2,before);assert.equal(proof(s,api).ecologyInputKg,.125);assert.equal(r.standingHarvest.enabled,false);assert.equal(r.standingHarvest.processedKg,.125);valid(s);assert.deepEqual(restorePlanetaryTheaters(structuredClone(s.planetaryTheaters),s),s.planetaryTheaters);
});

test('repeated unshipped native-cargo recalls keep a bounded strict current-save history',()=>{
 const {s,r,t}=nativeSupplyFixture();for(let i=0;i<220;i++){const sent=action(s,'planetary-metabolism-supply-site',{theaterId:r.theaterId,siteId:t.id,amountKg:.001},api);assert(sent.ok,sent.reason);assert(action(s,'planetary-metabolism-recall-site-supply',{shipmentId:sent.shipmentId},api).ok);}assert(s.planetaryMetabolism.shipments.length<=192);assert(s.planetaryMetabolism.archive.shipments>0);assert.equal(s.planetaryMetabolism.exports.length,0);assert.equal(t.biomass,0);valid(s);
});


test('artery quotes expose binding current loading, real queue and separate travel instead of hiding oversized cargo',()=>{
 const s=fixture(),r=seed(s),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:1000},api);assert(built.ok);const p={linkId:built.linkId,fromId:r.theaterId,amountKg:5000,kind:'reserve'},before=structuredClone(s),q=quote(s,'planetary-metabolism-ship',p,api);assert(q.ok,q.reason);assert.deepEqual(s,before);assert.equal(q.bindingConstraint,'artery');assert.equal(q.loadingCapacityKgPerSecond,Math.min(q.arteryCapacityKgPerSecond,q.freightCapacityKgPerSecond,q.synapseCapacityKgPerSecond));assert.equal(q.loadingSeconds,p.amountKg/q.loadingCapacityKgPerSecond);assert.equal(q.duration,q.loadingSeconds+q.travelSeconds+q.queueSeconds);assert.equal(q.queueKg,0);assert(q.loadingSeconds>q.travelSeconds);assert.match(q.estimateNote,/Current-allocation/);
 assert(action(s,'planetary-metabolism-ship',p,api).ok);const queued=quote(s,'planetary-metabolism-found',{linkId:built.linkId,fromId:r.theaterId,capitalKg:10000,fuelKg:2000,reserveKg:1000},api);assert(queued.ok,queued.reason);assert.equal(queued.queueKg,5000);assert.equal(queued.queueSeconds,5000/queued.arteryCapacityKgPerSecond);assert.equal(queued.duration,queued.queueSeconds+queued.loadingSeconds+queued.travelSeconds);valid(s);
 const current=planetaryMetabolismStatus(s,api).shipments[0];assert(current.loadingCapacityKgPerSecond>0);assert.equal(current.recallAction,'planetary-metabolism-recall-shipment');assert.equal(current.recallQuote.sourceHeld,true);
});

test('shared feeding and post-founder allocations constrain transport estimates without duplicate carried anatomy',()=>{
 const s=fixture(),r=seed(s),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:10000},api);assert(built.ok);damagePlanetaryNodeTissue(s,r.theaterId,{freightKg:r.roles.freight-100},'actual-freight-loss');harvest(s);const p={linkId:built.linkId,fromId:r.theaterId,amountKg:1000,kind:'reserve'},busy=quote(s,'planetary-metabolism-ship',p,api);assert.equal(busy.ok,false);assert.equal(busy.loadingCapacityKgPerSecond,0);assert.equal(busy.bindingConstraint,'freight');assert(action(s,'planetary-metabolism-priority',{theaterId:r.theaterId,priority:'transport'},api).ok);const available=quote(s,'planetary-metabolism-ship',p,api);assert(available.ok,available.reason);assert.equal(available.loadingCapacityKgPerSecond,7.5);assert.equal(available.bindingConstraint,'freight');
 const founder=quote(s,'planetary-metabolism-found',{linkId:built.linkId,fromId:r.theaterId,capitalKg:400,profile:'balanced',fuelKg:100,reserveKg:40},api);assert(founder.ok,founder.reason);assert.equal(founder.freightCapacityKgPerSecond,1.5+80*C.freightKgPerKgSecond);assert(founder.freightCapacityKgPerSecond<15);valid(s);
});

test('still-loading founder recall works with zero source fuel and recovers only surviving source-held anatomy and stores',()=>{
 const s=fixture(),r=seed(s),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:1000},api),sent=action(s,'planetary-metabolism-found',{linkId:built.linkId,fromId:r.theaterId,capitalKg:20000,fuelKg:1000,reserveKg:500},api);assert(sent.ok,sent.reason);advance(s,10);const sh=s.planetaryMetabolism.shipments.find(x=>x.id===sent.shipmentId);assert(sh.loadedKg>0&&sh.loadedKg<sh.amountKg);damagePlanetaryArtery(s,built.linkId,.1);
 const fuelDrain=reservePlanetaryCombatTissue(s,r.theaterId,{assaultKg:1,fuelKg:r.fuelKg,targetTheaterId:r.theaterId},'actual-source-fuel-use');assert(fuelDrain.ok);consumePlanetaryCombatFuel(s,fuelDrain.reservationId,1e12);assert.equal(r.fuelKg,0);
 const before={roles:{...r.roles},reserve:r.reserveKg,cargoRoles:{...sh.roles},cargoFuel:sh.carriedFuelKg,cargoReserve:sh.carriedReserveKg,loss:proof(s,api).cargoLostKg,burn:proof(s,api).fuelBurnedKg,paid:sh.paidFuelKg},q=quote(s,'planetary-metabolism-recall-shipment',{shipmentId:sh.id},api);assert(q.ok,q.reason);assert.equal(q.sourceHeld,true);assert.equal(q.returnFuelKg,0);assert(action(s,'planetary-metabolism-recall-shipment',{shipmentId:sh.id},api).ok);
 for(const role of Object.keys(r.roles))assert.equal(r.roles[role],before.roles[role]+before.cargoRoles[role]);assert.equal(r.fuelKg,before.cargoFuel);assert.equal(r.reserveKg,before.reserve+before.cargoReserve);assert.equal(sh.status,'returned');assert.equal(proof(s,api).cargoLostKg,before.loss);assert.equal(proof(s,api).fuelBurnedKg,before.burn);assert.equal(sh.paidFuelKg,before.paid);assert.equal(at(s,'sa_amazon'),undefined);assert.equal(action(s,'planetary-metabolism-recall-shipment',{shipmentId:sh.id},api).ok,false);valid(s);
});

for(const kind of ['reserve','fuel','tissue'])test(`departed ${kind} cargo pays reverse travel and cannot teleport through a blockade`,()=>{
 const s=fixture(),r=seed(s),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:10000},api),sent=kind==='tissue'?action(s,'planetary-metabolism-found',{linkId:built.linkId,fromId:r.theaterId,capitalKg:1000,fuelKg:1000,reserveKg:100},api):action(s,'planetary-metabolism-ship',{linkId:built.linkId,fromId:r.theaterId,amountKg:1000,kind},api);assert(sent.ok,sent.reason);const sh=s.planetaryMetabolism.shipments.find(x=>x.id===sent.shipmentId),l=s.planetaryMetabolism.links.find(x=>x.id===built.linkId),total=l.distanceKm/C.linkTravelKmPerSecond;for(let i=0;i<200&&sh.loadedKg<sh.amountKg;i++)advance(s,.25);assert(sh.loadedKg>=sh.amountKg);advance(s,15);const before={reserve:r.reserveKg,roles:{...r.roles},fuel:r.fuelKg,burn:proof(s,api).fuelBurnedKg},blocked={...api,planetaryWarArteryAccess:()=>({ok:false,blocked:true,contested:true,loadingFactor:0,travelFactor:0,repairFactor:0,reason:'Paid observed blockade.'})},q=quote(s,'planetary-metabolism-recall-shipment',{shipmentId:sh.id},blocked);assert(q.ok,q.reason);assert(q.returnSeconds>0&&q.returnSeconds<total);assert(q.returnFuelKg>0);assert.equal(q.duration,null);assert(action(s,'planetary-metabolism-recall-shipment',{shipmentId:sh.id},blocked).ok);assert.equal(sh.returning,true);assert.equal(sh.status,'travelling');assert.equal(r.reserveKg,before.reserve);assert.deepEqual(r.roles,before.roles);assert(Math.abs(proof(s,api).fuelBurnedKg-before.burn-q.returnFuelKg)<1e-6);const remaining=sh.travelRemainingSeconds;advance(s,10,blocked);assert.equal(sh.travelRemainingSeconds,remaining);assert.equal(at(s,'sa_amazon'),undefined);valid(s);
 const raw=structuredClone(s.planetaryMetabolism);raw.shipments.find(x=>x.id===sh.id).returnFuelKg++;assert.throws(()=>restorePlanetaryMetabolism(raw,s));advance(s,q.returnSeconds+1);assert.equal(sh.status,'returned');assert.equal(at(s,'sa_amazon'),undefined);if(kind==='reserve')assert.equal(r.reserveKg,before.reserve+sh.amountKg);if(kind==='tissue')for(const role of Object.keys(r.roles))assert.equal(r.roles[role],before.roles[role]+sh.roles[role]);valid(s);
});


test('new artery reserve stays unfinished until real maturation and shared paid work create its actual capacity',()=>{
 const s=fixture(),r=seed(s,10000),p={fromId:r.theaterId,toId:'sa_amazon',capitalKg:1000},q=quote(s,'planetary-metabolism-link',p,api),bank=r.reserveKg,held=proof(s,api).heldKg;assert(q.ok,q.reason);assert.equal(q.constructionWorkKg,2000);assert.equal(q.workFuelKg,16);assert(q.maturationSeconds>=120);assert.equal(q.currentCapacityKgPerSecond,0);
 const built=action(s,'planetary-metabolism-link',p,api);assert(built.ok);const l=s.planetaryMetabolism.links.find(l=>l.id===built.linkId);assert.equal(r.reserveKg,bank-1000);assert.equal(l.capitalKg,0);assert.equal(l.designCapitalKg,0);assert.equal(proof(s,api).heldKg,held);assert.equal(proof(s,api).arteryConstructionKg,1000);assert.equal(proof(s,api).arteryTissueKg,0);assert.equal(quote(s,'planetary-metabolism-ship',{linkId:l.id,fromId:r.theaterId,amountKg:100},api).ok,false);
 advance(s,q.maturationSeconds-1);assert.equal(l.capitalKg,0);assert.equal(l.fuelSpentKg,0,'pending material provides no active artery upkeep or capacity');assert.equal(l.construction.workKg,2000);assert(Math.abs(l.construction.fuelSpentKg-16)<1e-10);valid(s);advance(s,1);assert.equal(l.capitalKg,1000);assert.equal(l.designCapitalKg,1000);assert.equal(l.constructionBroods.length,0);assert.equal(proof(s,api).arteryConstructionKg,0);assert.equal(proof(s,api).arteryTissueKg,1000);assert(quote(s,'planetary-metabolism-ship',{linkId:l.id,fromId:r.theaterId,amountKg:100},api).ok);valid(s);
});

test('paid artery healing and growth stay separate and preserve active capacity while the replacement develops',()=>{
 const s=fixture(),r=seed(s,10000),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:1000},api),l=s.planetaryMetabolism.links.find(l=>l.id===built.linkId);assert.equal(damagePlanetaryArtery(s,l.id,.2).activeLostKg,200);const q=quote(s,'planetary-metabolism-repair',{linkId:l.id,amountKg:500},api);assert(q.ok,q.reason);assert.equal(q.repairKg,200);assert.equal(q.growthKg,300);assert.equal(q.constructionWorkKg,1000);assert(action(s,'planetary-metabolism-repair',{linkId:l.id,amountKg:500},api).ok);assert.equal(l.capitalKg,800);assert.equal(l.designCapitalKg,1000);const projected=planetaryMetabolismStatus(s,api).links.find(x=>x.id===l.id);assert.equal(projected.pendingRepairKg,200);assert.equal(projected.pendingGrowthKg,300);assert(projected.capacityKgPerSecond>0);
 const sent=action(s,'planetary-metabolism-ship',{linkId:l.id,fromId:r.theaterId,amountKg:500},api);assert(sent.ok);advance(s,.25);const sh=s.planetaryMetabolism.shipments.find(sh=>sh.id===sent.shipmentId);assert(sh.loadedKg>0);assert(action(s,'planetary-metabolism-recall-shipment',{shipmentId:sh.id},api).ok);assert.equal(sh.status,'returned');assert.equal(proof(s,api).arteryConstructionKg,500);assert.equal(l.capitalKg,800);
 advance(s,q.maturationSeconds+1);assert.equal(l.capitalKg,1300);assert.equal(l.designCapitalKg,1300);assert.equal(l.lostKg,200);assert.equal(l.construction.maturedKg,1500);assert.equal(l.health,1);assert.equal(action(s,'planetary-metabolism-recycle-artery-construction',{linkId:l.id,amountKg:1},api).ok,false);valid(s);
});

test('role broods and artery construction share one paid maturation allocation with remaining fleet work counted once',()=>{
 const s=fixture(),r=seed(s,10000);assert(action(s,'planetary-metabolism-grow',{theaterId:r.theaterId,role:'defense',amountKg:1000},api).ok);const built=action(s,'planetary-metabolism-link',{fromId:r.theaterId,toId:'sa_amazon',capitalKg:1000},api);assert(built.ok);const l=s.planetaryMetabolism.links.find(l=>l.id===built.linkId),budget=Math.min(r.roles.freight*C.freightKgPerKgSecond,r.roles.synapse*C.synapseKgPerKgSecond)*.25,fuel=r.fuelKg;advance(s,.25);const roleWork=r.growth.workKg,arteryWork=l.construction.workKg;assert.equal(roleWork,22.5);assert.equal(arteryWork,22.5);const fleet=takePlanetaryConstructionCapacity(s,r.theaterId,1e9,.25);assert.equal(roleWork+arteryWork+fleet.amountKg,budget);assert(Math.abs(fuel-r.fuelKg-(11000*C.upkeepFuelKgPerTissueKgSecond*.25+(roleWork+arteryWork+fleet.amountKg)*C.processingFuelKgPerRawKg))<1e-8);valid(s);
});

test('time or payment alone cannot activate unsupported or blockaded pending arteries',()=>{
 const s=fixture(),r=seed(s,10000),built=action(s,'planetary-metabolism-link',{fromId:r.theaterId,toId:'sa_amazon',capitalKg:1000},api),l=s.planetaryMetabolism.links.find(l=>l.id===built.linkId);assert(built.ok);const blocked={...api,planetaryWarArteryAccess:()=>({ok:false,blocked:true,contested:true,loadingFactor:0,travelFactor:0,repairFactor:0,reason:'A paid observed patrol holds the exposed construction.'})};advance(s,200,blocked);assert.equal(l.capitalKg,0);assert.equal(l.construction.workKg,0);assert.match(l.constructionReason,/paid observed patrol/);valid(s);
 damagePlanetaryNodeTissue(s,r.theaterId,{freightKg:r.roles.freight},'actual-construction-support-loss');advance(s,200);assert.equal(l.capitalKg,0);assert.equal(l.construction.workKg,0);assert.equal(proof(s,api).arteryConstructionKg,1000);assert.equal(l.fuelSpentKg,0);valid(s);
});

test('unfinished artery losses destroy paid work and recycling returns only surviving material with real costs',()=>{
 const s=fixture(),r=seed(s,10000),built=action(s,'planetary-metabolism-link',{fromId:r.theaterId,toId:'sa_amazon',capitalKg:1000},api),l=s.planetaryMetabolism.links.find(l=>l.id===built.linkId);advance(s,1);const funded=l.constructionBroods[0].workKg,hit=damagePlanetaryArtery(s,l.id,.25);assert.equal(hit.lostKg,250);assert.equal(hit.activeLostKg,0);assert.equal(hit.constructionLostKg,250);assert.equal(l.constructionBroods[0].workKg,funded*.75);assert.equal(l.construction.lostKg,250);const bank=r.reserveKg,fuel=r.fuelKg;assert(action(s,'planetary-metabolism-recycle-artery-construction',{linkId:l.id,theaterId:r.theaterId,amountKg:200},api).ok);assert.equal(r.reserveKg,bank+160);assert.equal(r.fuelKg,fuel-4);assert.equal(l.construction.recycledKg,200);assert.equal(proof(s,api).arteryConstructionKg,550);assert.equal(proof(s,api).wasteKg,40);valid(s);
 for(const mutate of [m=>{const a=m.links[0];a.capitalKg+=100;a.designCapitalKg+=100;a.constructionBroods[0].capitalKg-=100;},m=>m.links[0].constructionBroods[0].readyAt=0,m=>m.links[0].constructionBroods[0].workKg++,m=>delete m.links[0].constructionBroods,m=>m.version=2]){const raw=structuredClone(s.planetaryMetabolism);mutate(raw);assert.throws(()=>restorePlanetaryMetabolism(raw,s));}
 advance(s,140);assert.equal(l.capitalKg,550);assert.equal(l.construction.maturedKg,550);assert.equal(l.construction.createdKg,1000);valid(s);
});

test('legacy already-active artery history is preserved but new current additions cannot bypass construction',()=>{
 const s=fixture(),r=seed(s,10000),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:1000},api),held=proof(s,api).heldKg,raw=structuredClone(s.planetaryMetabolism);raw.version=2;for(const r of Object.values(raw.nodes))for(const k of ['reclaimOrder','reclamation','reclaimRateKgPerSecond'])delete r[k];for(const l of raw.links)for(const k of ['constructionBroods','construction','constructionRateKgPerSecond','constructionReason'])delete l[k];s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);const l=s.planetaryMetabolism.links.find(l=>l.id===built.linkId);assert.equal(s.planetaryMetabolism.version,4);assert.equal(l.capitalKg,1000);assert.equal(l.construction.legacyCapitalKg,1000);assert.equal(l.construction.createdKg,0);assert.equal(proof(s,api).heldKg,held);assert.equal(proof(s,api).arteryConstructionKg,0);assert.match(l.constructionReason,/Legacy already-mature/);assert(action(s,'planetary-metabolism-repair',{linkId:l.id,amountKg:500},api).ok);assert.equal(l.capitalKg,1000);assert.equal(proof(s,api).arteryConstructionKg,500);valid(s);
});

test('pending observed artery construction shares endpoint guards instead of copying a full guard onto every project',()=>{
 const s=fixture(),r=seed(s,10000,'eu_central','foundry');for(const toId of ['eu_atlantic','eu_eastern'])assert(action(s,'planetary-metabolism-link',{fromId:r.theaterId,toId,capitalKg:1000},api).ok);const status=planetaryMetabolismStatus(s,api),guards=planetaryMetabolismArteryGuards(s)[r.theaterId];assert.equal(guards.linkIds.length,2);assert.equal(guards.assignedKg,r.roles.defense*.5);assert.equal(status.links.reduce((a,l)=>a+l.arteryAccess.localDefenseKg,0),guards.assignedKg);assert.equal(status.links.reduce((a,l)=>a+l.capitalKg,0),0);assert.equal(proof(s,api).arteryConstructionKg,2000);valid(s);
});

function emptyStores(s,r){if(r.reserveKg>0)assert(action(s,'planetary-metabolism-refuel',{theaterId:r.theaterId,amountKg:r.reserveKg},api).ok);assert.equal(consumePlanetaryLocalFuel(s,r.theaterId,r.fuelKg).ok,true);assert.equal(r.fuelKg,0);assert.equal(r.reserveKg,0);}

test('starved mature surplus reclaims through retained shared machinery with exact endogenous costs and no instant yield',()=>{
 const s=fixture(),r=seed(s);emptyStores(s,r);const before=proof(s,api),roles={...r.roles},payload={theaterId:r.theaterId,role:'assault',amountKg:10000,confirm:true},snapshot=structuredClone(s),q=quote(s,'planetary-metabolism-reclaim',payload,api);
 assert(q.ok,q.reason);assert.deepEqual(s,snapshot);assert.equal(q.workKg,200000);assert.equal(q.reserveYieldKg,5500);assert.equal(q.netFuelYieldKg,2400);assert.equal(q.fuelBurnKg,1600);assert.equal(q.wasteKg,500);assert(q.duration>90);assert(q.coverageLostKm2>0);assert(q.selfSustaining);assert(q.estimatedFuelAfterKg>0);assert(q.upkeepFuelKgPerSecondDuring>q.upkeepFuelKgPerSecondAfter);
 assert(action(s,'planetary-metabolism-reclaim',payload,api).ok);assert.equal(r.roles.assault,roles.assault-10000);assert.equal(r.fuelKg,0);assert.equal(r.reserveKg,0);assert.equal(proof(s,api).heldKg,before.heldKg);assert.equal(proof(s,api).reclaimingKg,10000);assert.equal(proof(s,api).tissueKg,before.tissueKg-10000);
 advance(s,.25);assert(r.reclaimOrder.processedKg>0&&r.reclaimOrder.processedKg<10000);assert.equal(r.operatingFactor,1);assert(r.fuelKg>0&&r.reserveKg>0);assert.equal(r.reclamation.workKg,r.reclamation.processedKg*20);assert.equal(r.reclamation.fuelSpentKg,r.reclamation.processedKg*.16);valid(s);
 advance(s,100);assert.equal(r.reclaimOrder.status,'completed');assert.equal(r.reclamation.processedKg,10000);assert(Math.abs(r.reserveKg-5500)<1e-7);assert(Math.abs(r.reclamation.fuelYieldKg-2400)<1e-7);assert(Math.abs(r.reclamation.fuelSpentKg-1600)<1e-7);assert(Math.abs(r.reclamation.wasteKg-500)<1e-7);assert.equal(proof(s,api).reclaimingKg,0);assert.equal(proof(s,api).ecologyInputKg,0);valid(s);
});

test('reclaim excludes immature and escrowed roles, refuses an empty operating core and requires explicit confirmation',()=>{
 const s=fixture(),r=seed(s);assert(action(s,'planetary-metabolism-grow',{theaterId:r.theaterId,role:'assault',amountKg:1000},api).ok);const escrow=reservePlanetaryCombatTissue(s,r.theaterId,{assaultKg:10000,infiltrationKg:0,defenseKg:0,fuelKg:50,targetTheaterId:'sa_amazon'},'authored-reclaim-exclusion');assert(escrow.ok);
 for(const p of [{role:'assault',amountKg:10001},{role:'feeding',amountKg:r.roles.feeding},{role:'freight',amountKg:r.roles.freight},{role:'synapse',amountKg:r.roles.synapse}]){const before=structuredClone(s),q=quote(s,'planetary-metabolism-reclaim',{theaterId:r.theaterId,...p},api);assert.equal(q.ok,false);assert.deepEqual(s,before);}
 const before=structuredClone(s),p={theaterId:r.theaterId,role:'assault',amountKg:5000};assert.equal(action(s,'planetary-metabolism-reclaim',p,api).ok,false);assert.deepEqual(s,before);assert(action(s,'planetary-metabolism-reclaim',{...p,confirm:true},api).ok);assert.equal(quote(s,'planetary-metabolism-reclaim',{...p,confirm:true},api).ok,false);assert.equal(r.broods[0].roles.assault,1000);valid(s);
});

test('reclamation spends the same work before feeding, maturation and fleet construction without granting free ordinary work',()=>{
 const s=fixture(),r=seed(s);harvest(s);assert(action(s,'planetary-metabolism-grow',{theaterId:r.theaterId,role:'feeding',amountKg:1000},api).ok);emptyStores(s,r);const plain=structuredClone(s);advance(plain,.25);assert.equal(proof(plain,api).ecologyInputKg,0);assert.equal(plain.planetaryMetabolism.nodes[r.theaterId].growth.workKg,0);
 assert(action(s,'planetary-metabolism-reclaim',{theaterId:r.theaterId,role:'assault',amountKg:10000,confirm:true},api).ok);advance(s,.25);const reclaimedWork=r.reclamation.workKg,growthWork=r.growth.workKg,raw=proof(s,api).ecologyInputKg,budget=s.planetaryMetabolism.work.byTheater[r.theaterId],initialFreight=r.roles.freight*C.freightKgPerKgSecond*.25;
 assert(reclaimedWork>0&&growthWork>0);assert.equal(raw,0);assert(reclaimedWork+growthWork+budget.freightKg<=initialFreight+1e-7);const taken=takePlanetaryConstructionCapacity(s,r.theaterId,1e6,.25);assert(taken.ok);assert(reclaimedWork+growthWork+taken.amountKg<=initialFreight+1e-7);assert.equal(takePlanetaryConstructionCapacity(s,r.theaterId,1e6,.25).amountKg,0);valid(s);valid(plain);
});

test('reclaim damage and cancellation return only survivors, and malformed damage is atomic',()=>{
 const s=fixture(),r=seed(s);assert(action(s,'planetary-metabolism-reclaim',{theaterId:r.theaterId,role:'assault',amountKg:10000,confirm:true},api).ok);advance(s,1);const before=structuredClone(s);assert.equal(damagePlanetaryNodeTissue(s,r.theaterId,{feedingKg:1,reclaimKg:NaN},'invalid-reclaim').ok,false);assert.deepEqual(s,before);
 const loss=damagePlanetaryNodeTissue(s,r.theaterId,{reclaimKg:1000},'observed-reclaim');assert.equal(loss.reclaimKg,1000);assert.equal(loss.lostKg,1000);const surviving=r.reclaimOrder.remainingKg,original=r.roles.assault;s.event={id:'pending-test'};assert(action(s,'planetary-metabolism-cancel-reclaim',{theaterId:r.theaterId},api).ok);s.event=null;assert.equal(r.roles.assault,original+surviving);assert.equal(r.reclaimOrder.returnedKg,surviving);assert.equal(r.reclamation.lostKg,1000);assert.equal(r.reclaimOrder.status,'cancelled');assert.equal(r.reclaimOrder.remainingKg,0);assert(r.reserveKg>30000);valid(s);
 assert(action(s,'planetary-metabolism-reclaim',{theaterId:r.theaterId,role:'assault',amountKg:500,confirm:true},api).ok);advance(s,10);assert.equal(r.reclaimOrder.status,'completed');assert.equal(r.reclamation.committedKg,10500);valid(s);for(const change of [x=>x.nodes[r.theaterId].reclaimOrder.remainingKg=1,x=>x.nodes[r.theaterId].reclamation.fuelYieldKg++,x=>x.nodes[r.theaterId].reclamation.workKg++,x=>delete x.nodes[r.theaterId].reclamation]){const raw=structuredClone(s.planetaryMetabolism);change(raw);assert.throws(()=>restorePlanetaryMetabolism(raw,s));}
});

test('destroyed reclaim machinery cannot self-process by elapsed time and its held tissue still starves',()=>{
 const s=fixture(),r=seed(s);emptyStores(s,r);assert(action(s,'planetary-metabolism-reclaim',{theaterId:r.theaterId,role:'assault',amountKg:10000,confirm:true},api).ok);damagePlanetaryNodeTissue(s,r.theaterId,{feedingKg:r.roles.feeding},'observed-machinery-loss');advance(s,1);assert.equal(r.reclamation.processedKg,0);assert(r.reclamation.lostKg>0);assert.equal(r.reserveKg,0);assert.equal(r.fuelKg,0);assert(r.reclaimOrder.remainingKg<10000);valid(s);
});

test('an actual incoming fuel convoy restarts a zero-powered receiver without asking it to power its own arrival',()=>{
 const s=fixture(),r=seed(s),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:10000},api);assert(built.ok);const deployed=reservePlanetaryCombatTissue(s,r.theaterId,{assaultKg:1000,infiltrationKg:0,defenseKg:1000,fuelKg:0,targetTheaterId:'sa_amazon'},'authored-starved-receiver');assert(deployed.ok);assert(settlePlanetaryCombatTissue(s,deployed.reservationId,{targetTheaterId:'sa_amazon'}).ok);const receiver=at(s,'sa_amazon');assert.equal(receiver.fuelKg,0);assert(action(s,'planetary-metabolism-ship',{linkId:built.linkId,fromId:r.theaterId,amountKg:1000,kind:'fuel'},api).ok);advance(s,.25);assert.equal(receiver.operatingFactor,0);const sh=s.planetaryMetabolism.shipments.at(-1);for(let i=0;i<4000&&sh.status==='travelling';i++)advance(s,.25);assert.equal(sh.status,'delivered');assert(receiver.fuelKg>0);advance(s,.25);assert.equal(receiver.operatingFactor,1);valid(s);
});

test('nuclear disruption and shared attention reduce productive work exactly once without reducing maintenance',()=>{
 const s=fixture(),r=seed(s);harvest(s,'resupply');const base=structuredClone(s),effects={...api,planetaryNuclearEffects:()=>({workFactor:.3,dispersing:true,reason:'Paid warned dispersal.'}),planetaryCognitionFrontEffects:()=>({frontFactor:.5,overextended:true})};
 const status=planetaryMetabolismStatus(s,effects).nodes[0],normal=planetaryMetabolismStatus(s,api).nodes[0];assert.equal(status.workFactor,.15);assert.equal(status.workReason,'Paid warned dispersal.');assert.equal(status.processingCapacityKgPerSecond,normal.processingCapacityKgPerSecond*.15);assert.equal(status.upkeepFuelKgPerSecond,normal.upkeepFuelKgPerSecond);
 advance(s,.25,effects);advance(base,.25,api);assert(Math.abs(proof(s,api).ecologyInputKg-proof(base,api).ecologyInputKg*.15)<1e-7);const p=proof(s,api),b=proof(base,api);assert(Math.abs((p.fuelBurnedKg-p.ecologyInputKg*.008)-(b.fuelBurnedKg-b.ecologyInputKg*.008))<1e-7);valid(s);valid(base);
 const t=fixture(),body=seed(t);assert(action(t,'planetary-metabolism-grow',{theaterId:body.theaterId,role:'feeding',amountKg:10000},api).ok);const full=structuredClone(t);advance(t,.25,effects);advance(full,.25,api);assert(Math.abs(body.growth.workKg-full.planetaryMetabolism.nodes[body.theaterId].growth.workKg*.15)<1e-7);assert(Math.abs(takePlanetaryConstructionCapacity(t,body.theaterId,1e6,.25).amountKg-takePlanetaryConstructionCapacity(full,body.theaterId,1e6,.25).amountKg*.15)<1e-7);valid(t);valid(full);
 const instinct={...api,planetaryCognitionFrontEffects:()=>({frontFactor:0,overextended:true})};assert.equal(planetaryMetabolismStatus(t,instinct).nodes[0].attentionWorkFactor,.15);
});

test('source-backed protective expressions are paid local refits with real operating tradeoffs and no free universal shield',()=>{
 const s=fixture(),r=seed(s),initial=planetaryMetabolismStatus(s,api).nodes[0],before=structuredClone(s),denied={...api,planetaryGeneticCapability:()=>({ok:false,reason:'Obtain the actual stress-film source and study first.'})};assert.equal(action(s,'planetary-metabolism-adapt',{theaterId:r.theaterId,capability:'radiation-repair'},denied).ok,false);assert.deepEqual(s,before);
 for(const capability of ['radiation-repair','buried-nodes','sacrificial-layers']){const q=quote(s,'planetary-metabolism-adapt',{theaterId:r.theaterId,capability},api),fuel=r.fuelKg;assert(q.ok);assert.equal(q.costKg,2000);assert(q.expressionTradeoff);assert(action(s,'planetary-metabolism-adapt',{theaterId:r.theaterId,capability},api).ok);assert.equal(r.fuelKg,fuel-q.costKg);}
 const status=planetaryMetabolismStatus(s,api).nodes[0],p=planetaryMetabolismProtection(s,r.theaterId);assert.equal(status.tissueKg,initial.tissueKg);assert(Math.abs(status.upkeepFuelKgPerSecond-initial.upkeepFuelKgPerSecond*1.25*1.1)<1e-10);assert.equal(status.processingCapacityKgPerSecond,initial.processingCapacityKgPerSecond*.8);assert.equal(p.radiationRepair,.55);assert.equal(p.buriedNodes,.75);assert.equal(p.buriedFallout,.8);assert.equal(p.sacrificialLayers,.65);
 const g=reservePlanetaryCombatTissue(s,r.theaterId,{assaultKg:0,infiltrationKg:0,defenseKg:r.roles.defense,fuelKg:1000,targetTheaterId:r.theaterId},'authored-shell-escrow');assert(g.ok);assert.equal(planetaryMetabolismProtection(s,r.theaterId).sacrificialLayers,1);valid(s);
});

test('disruption constrains self-reclaim and its quoted duration as well as ordinary paid work',()=>{
 const s=fixture(),r=seed(s);emptyStores(s,r);const p={theaterId:r.theaterId,role:'assault',amountKg:10000,confirm:true},effects={...api,planetaryNuclearEffects:()=>({workFactor:.3}),planetaryCognitionFrontEffects:()=>({frontFactor:.5})},baseQuote=quote(s,'planetary-metabolism-reclaim',p,api),slow=quote(s,'planetary-metabolism-reclaim',p,effects);assert(Math.abs(slow.duration-baseQuote.duration/.15)<1e-7);assert(action(s,'planetary-metabolism-reclaim',p,api).ok);const base=structuredClone(s);advance(s,.25,effects);advance(base,.25,api);assert(Math.abs(r.reclamation.workKg-base.planetaryMetabolism.nodes[r.theaterId].reclamation.workKg*.15)<1e-7);valid(s);valid(base);
});

function rescueQueueFixture(){const s=fixture(),r=seed(s),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:10000},api);assert(built.ok);const deployed=reservePlanetaryCombatTissue(s,r.theaterId,{assaultKg:1000,infiltrationKg:0,defenseKg:1000,fuelKg:0,targetTheaterId:'sa_amazon'},'authored-queue-receiver');assert(deployed.ok);assert(settlePlanetaryCombatTissue(s,deployed.reservationId,{targetTheaterId:'sa_amazon'}).ok);assert(action(s,'planetary-metabolism-ship',{linkId:built.linkId,fromId:r.theaterId,amountKg:10000,kind:'reserve'},api).ok);return {s,r,built};}

test('a currently funded exact-link convoy plan prioritizes unstarted rescue fuel but grants no extra cargo capacity',()=>{
 const {s,r,built}=rescueQueueFixture(),paidThroughAt=s.elapsed+.25,coordinated={...api,planetaryCognitionEffects:()=>({convoyCoordination:.5,convoyLinkId:built.linkId,paidThroughAt})},payload={linkId:built.linkId,fromId:r.theaterId,amountKg:1000,kind:'fuel'},before=structuredClone(s),q=quote(s,'planetary-metabolism-ship',payload,coordinated);assert(q.ok,q.reason);assert.equal(q.convoyPriority,true);assert.equal(q.queueKg,0);assert.deepEqual(s,before);assert(action(s,'planetary-metabolism-ship',payload,api).ok);const baseline=structuredClone(s);advance(s,.25,coordinated);advance(baseline,.25,api);const [reserve,fuel]=s.planetaryMetabolism.shipments,plain=baseline.planetaryMetabolism.shipments;assert.equal(reserve.loadedKg,0);assert(fuel.loadedKg>0);assert(plain[0].loadedKg>0);assert.equal(plain[1].loadedKg,0);assert(Math.abs(fuel.loadedKg-plain[0].loadedKg)<1e-7);valid(s);valid(baseline);
});

for(const invalid of ['expired','wrong-link','future-unfunded'])test(`convoy coordination cannot reprioritize cargo using ${invalid} authority`,()=>{
 const {s,r,built}=rescueQueueFixture();assert(action(s,'planetary-metabolism-ship',{linkId:built.linkId,fromId:r.theaterId,amountKg:1000,kind:'fuel'},api).ok);const effects={...api,planetaryCognitionEffects:()=>({convoyCoordination:1,convoyLinkId:invalid==='wrong-link'?'other-artery':built.linkId,paidThroughAt:s.elapsed+(invalid==='expired'?-1:invalid==='future-unfunded'?10:0)})};advance(s,.25,effects);assert(s.planetaryMetabolism.shipments[0].loadedKg>0);assert.equal(s.planetaryMetabolism.shipments[1].loadedKg,0);valid(s);
});

test('new fuel priority never discards or displaces an already partly loaded package',()=>{
 const {s,r,built}=rescueQueueFixture();advance(s,.25);const first=s.planetaryMetabolism.shipments[0],loaded=first.loadedKg;assert(loaded>0);assert(action(s,'planetary-metabolism-ship',{linkId:built.linkId,fromId:r.theaterId,amountKg:1000,kind:'fuel'},api).ok);const effects={...api,planetaryCognitionEffects:()=>({convoyCoordination:1,convoyLinkId:built.linkId,paidThroughAt:s.elapsed+.25})};advance(s,.25,effects);assert(first.loadedKg>loaded);assert.equal(s.planetaryMetabolism.shipments[1].loadedKg,0);valid(s);
});

 test('reclaim preview exposes a real retained-core maintenance deficit instead of promising self-supply',()=>{const s=fixture(),r=seed(s);emptyStores(s,r);const before=structuredClone(s),q=quote(s,'planetary-metabolism-reclaim',{theaterId:r.theaterId,role:'feeding',amountKg:r.roles.feeding-1,confirm:true},api);assert(q.ok,q.reason);assert.equal(q.selfSustaining,false);assert(q.netFuelProductionKgPerSecond<q.upkeepFuelKgPerSecondDuring);assert(q.estimatedFuelAfterKg<0);assert.match(q.warning,/shortfall/);assert.deepEqual(s,before);valid(s);});

test('canonical operational connectivity requires mature supplied endpoints, actual artery work and unblocked physical access',()=>{
 const s=fixture(),r=seed(s),created=action(s,'planetary-metabolism-link',{fromId:r.theaterId,toId:'sa_amazon',capitalKg:5000},api);assert(created.ok);const id=created.linkId,pure={...api,planetaryCognitionFrontEffects:()=>{throw Error('Connectivity must not recurse into attention');},planetaryCognitionEffects:()=>{throw Error('Connectivity must not recurse into cognition');}};assert.equal(planetaryMetabolismOperationalArteries(s,pure)[0].operational,false);advance(s,200);assert.equal(planetaryMetabolismOperationalArteries(s,pure)[0].operational,false);
 assert(action(s,'planetary-metabolism-found',{linkId:id,fromId:r.theaterId,capitalKg:10000,fuelKg:1000,reserveKg:1000},api).ok);advance(s,700);const before=structuredClone(s),normal=planetaryMetabolismOperationalArteries(s,pure)[0];assert(normal.operational,normal.reason);assert(normal.capacityKgPerSecond>0);assert.deepEqual(s,before);
 const blocked={...pure,planetaryWarArteryAccess:()=>({loadingFactor:0,travelFactor:0,repairFactor:0,reason:'An actually witnessed paid blockade.'})};assert.equal(planetaryMetabolismOperationalArteries(s,blocked)[0].operational,false);assert.match(planetaryMetabolismOperationalArteries(s,blocked)[0].reason,/paid blockade/);
 const receiver=at(s,'sa_amazon');consumePlanetaryLocalFuel(s,receiver.theaterId,receiver.fuelKg);assert.equal(planetaryMetabolismOperationalArteries(s,pure)[0].operational,false);valid(s);
});

test('operational graph cannot promise the same last maintenance fuel to two living arteries',()=>{
 const s=fixture(),r=seed(s),links=[];for(const toId of ['sa_amazon','sa_andes']){const built=buildPaidLink(s,{fromId:r.theaterId,toId,capitalKg:5000},api);assert(built.ok);links.push(built.linkId);assert(action(s,'planetary-metabolism-found',{linkId:built.linkId,fromId:r.theaterId,capitalKg:10000,fuelKg:2000,reserveKg:1000},api).ok);advance(s,800);}
 for(const id of ['sa_amazon','sa_andes']){const b=at(s,id),upkeep=planetaryMetabolismStatus(s,api).nodes.find(n=>n.theaterId===id).upkeepFuelKgPerSecond;consumePlanetaryLocalFuel(s,id,b.fuelKg-upkeep);}
 const upkeep=planetaryMetabolismStatus(s,api).nodes.find(n=>n.theaterId===r.theaterId).upkeepFuelKgPerSecond,oneArteryFuel=5000*C.linkUpkeepFuelPerKgSecond;consumePlanetaryLocalFuel(s,r.theaterId,r.fuelKg-upkeep-oneArteryFuel);const before=structuredClone(s),rows=planetaryMetabolismOperationalArteries(s,api);assert.equal(rows[0].operational,true,rows[0].reason);assert.equal(rows[1].operational,false);assert(rows[1].supplyFactor<1e-7);assert.deepEqual(s,before);valid(s);
});

test('paid covert feeding slows only actual ecology and reports real withdrawn source and visible mass',()=>{
 const s=fixture(),r=seed(s);assert(action(s,'planetary-metabolism-allocate',{theaterId:r.theaterId,profile:'infiltration'},api).ok);harvest(s,'resupply');assert(transferPlanetaryTheaterPeople(s,r.theaterId,1,{kind:'capture',source:'population'}).ok);assert(action(s,'planetary-metabolism-process',{theaterId:r.theaterId,people:1,confirm:true},api).ok);const baseline=structuredClone(s),observed=[],effects={...api,planetaryCognitionEffects:()=>({covertFeeding:1,paidThroughAt:s.elapsed+.25}),recordPlanetaryWarObservation:(state,o)=>observed.push(o)};advance(s,.25,effects);advance(baseline,.25,api);const p=proof(s,api),plain=proof(baseline,api);assert.equal(p.personInputKg,45);assert.equal(plain.personInputKg,45);assert(Math.abs(p.ecologyInputKg-plain.ecologyInputKg*.5)<1e-7);assert.equal(observed.length,1);assert.equal(observed[0].covertFactor,1);assert.equal(observed[0].harvestedKg,p.ecologyInputKg);assert.equal(observed[0].swarmMassKg,100000);assert(observed[0].sourceId);assert.equal(planetaryMetabolismStatus(s,effects).nodes[0].harvestThroughputFactor,.5);valid(s);valid(baseline);
 const expired=structuredClone(baseline),old=proof(expired,api).ecologyInputKg;advance(expired,.25,{...api,planetaryCognitionEffects:()=>({covertFeeding:1,paidThroughAt:expired.elapsed-1})});assert(proof(expired,api).ecologyInputKg-old>p.ecologyInputKg);valid(expired);
});

test('a pre-overt clandestine patch has finite area and per-step paid rate without control, people or repeated patch grants',()=>{
 const s=fixture(),r=seed(s);assert(action(s,'planetary-metabolism-allocate',{theaterId:r.theaterId,profile:'infiltration'},api).ok);const src=s.planetaryTheaters.theaters[r.theaterId],density=src.initialStockKg/src.initialAreaKm2,patchKg=10,observed=[];let baseline=null;
 const options={...api,planetaryCognitionEffects:()=>({covertFeeding:1,paidThroughAt:s.elapsed+.25}),planetaryWarHarvestAccess:(state,id,passed)=>{assert.equal(passed,options);const spent=baseline===null?0:state.planetaryTheaters.theaters[id].harvestedKg-baseline,remaining=Math.max(0,patchKg-spent)/density;return {ok:true,clandestine:true,securedAreaKm2:0,clandestineRemainingAreaKm2:remaining,allowedHarvestAreaKm2:remaining,maxHarvestKgPerSecond:1,extractionFactor:1,reason:''};},recordPlanetaryWarObservation:(state,o)=>{assert(o.clandestine);assert(o.sourceId);assert(o.harvestedKg>0);if(baseline===null)baseline=state.planetaryTheaters.theaters[o.theaterId].harvestedKg-o.harvestedKg;observed.push(o);}};
 const q=quote(s,'planetary-metabolism-harvest',{theaterId:r.theaterId,commitment:'resupply',confirm:true},options);assert(q.ok,q.reason);assert.equal(q.clandestine,true);assert(Math.abs(q.maxSourceKg-10)<1e-7);assert.equal(q.securedAreaKm2,0);assert.equal(quote(s,'planetary-metabolism-sample',{theaterId:r.theaterId},options).ok,false);
 assert(action(s,'planetary-metabolism-harvest',{theaterId:r.theaterId,commitment:'resupply',confirm:true},options).ok);const population=src.population;advance(s,.25,options);assert.equal(proof(s,api).ecologyInputKg,.25);assert.equal(observed[0].harvestedKg,.25);advance(s,20,options);assert(Math.abs(proof(s,api).ecologyInputKg-10)<1e-7);assert.equal(src.controlledAreaKm2,0);assert.equal(src.captured,0);assert.equal(src.population,population);assert.equal(src.consumed,0);assert.equal(proof(s,options).thinCoverageKm2,0);assert.equal(action(s,'planetary-metabolism-harvest',{theaterId:r.theaterId,commitment:'resupply',confirm:true},options).ok,false);valid(s);
});


test('supplied fallout-sized injuries preserve maintenance continuity while immediately reducing actual coverage and work',()=>{
 const s=fixture(),r=seed(s),initial=proof(s,api),fallout={...api,planetaryNuclearEffects:()=>({workFactor:.8,reason:'Persistent local fallout.'})};
 // Match the native order: maintenance is paid, then the local fallout owner
 // removes actual tissue each quarter-second. Nothing is replaced or healed.
 for(let i=0;i<520;i++){
  advance(s,.25,fallout);
  const result=damagePlanetaryNodeTissue(s,r.theaterId,{feedingKg:1},'authored-persistent-fallout');
  assert.equal(result.lostKg,1);
 }
 const maintained=proof(s,fallout);
 assert.equal(r.maintainedSeconds,130);
 assert.equal(r.operatingFactor,1);
 assert.equal(maintained.tissueKg,initial.tissueKg-520);
 assert.equal(maintained.tissueLostKg-initial.tissueLostKg,520);
 assert.equal(maintained.maintainedCoverageKm2,maintained.thinCoverageKm2);
 assert(maintained.maintainedCoverageKm2>0&&maintained.maintainedCoverageKm2<initial.thinCoverageKm2);
 const before=planetaryMetabolismStatus(s,fallout).nodes[0],seconds=r.maintainedSeconds;
 assert.equal(damagePlanetaryNodeTissue(s,r.theaterId,{feedingKg:1000},'authored-local-injury').lostKg,1000);
 const after=planetaryMetabolismStatus(s,fallout).nodes[0];
 assert.equal(r.maintainedSeconds,seconds);
 assert(after.maintainedCoverageKm2<before.maintainedCoverageKm2);
 assert(after.processingCapacityKgPerSecond<before.processingCapacityKgPerSecond);
 assert.equal(after.maintainedCoverageKm2,after.thinCoverageKm2);
 valid(s);
});

test('destroyed or genuinely unsupplied bodies lose maintained coverage despite earlier qualified history',()=>{
 const s=fixture(),r=seed(s);advance(s,120);assert(proof(s,api).maintainedCoverageKm2>0);
 const destroyed=structuredClone(s),body=at(destroyed),remaining=proof(destroyed,api).tissueKg;
 assert.equal(damagePlanetaryNodeTissue(destroyed,body.theaterId,{...body.roles},'authored-total-destruction').lostKg,remaining);
 assert.equal(body.maintainedSeconds,0);
 assert.equal(proof(destroyed,api).thinCoverageKm2,0);
 assert.equal(proof(destroyed,api).maintainedCoverageKm2,0);
 assert.equal(planetaryMetabolismStatus(destroyed,api).nodes[0].processingCapacityKgPerSecond,0);
 valid(destroyed);
 consumePlanetaryLocalFuel(s,r.theaterId,r.fuelKg);advance(s,.25);
 assert.equal(r.operatingFactor,0);
 assert.equal(r.maintainedSeconds,0);
 assert.equal(proof(s,api).maintainedCoverageKm2,0);
 assert(proof(s,api).tissueKg<remaining);
 assert(action(s,'planetary-metabolism-refuel',{theaterId:r.theaterId,amountKg:1000},api).ok);
 advance(s,.25);
 assert.equal(r.maintainedSeconds,.25);
 assert.equal(proof(s,api).maintainedCoverageKm2,0);
 advance(s,119.75);
 assert.equal(r.maintainedSeconds,120);
 assert(proof(s,api).maintainedCoverageKm2>0);
 valid(s);
});


test('partial reclaim and cancellation retain the supplied core history without preserving removed coverage',()=>{
 const s=fixture(),r=seed(s);advance(s,120);
 const before=proof(s,api),seconds=r.maintainedSeconds;
 assert(action(s,'planetary-metabolism-reclaim',{theaterId:r.theaterId,role:'feeding',amountKg:1000,confirm:true},api).ok);
 const committed=proof(s,api);
 assert.equal(r.maintainedSeconds,seconds);
 assert.equal(committed.tissueKg,before.tissueKg-1000);
 assert.equal(committed.maintainedCoverageKm2,committed.thinCoverageKm2);
 assert(committed.maintainedCoverageKm2>0&&committed.maintainedCoverageKm2<before.maintainedCoverageKm2);
 advance(s,.25);assert.equal(r.maintainedSeconds,seconds+.25);
 const processed=r.reclaimOrder.processedKg,surviving=r.reclaimOrder.remainingKg;
 assert(processed>0&&surviving>0);
 assert(action(s,'planetary-metabolism-cancel-reclaim',{theaterId:r.theaterId},api).ok);
 const cancelled=proof(s,api);
 assert.equal(r.maintainedSeconds,seconds+.25);
 assert.equal(cancelled.tissueKg,before.tissueKg-processed);
 assert.equal(cancelled.maintainedCoverageKm2,cancelled.thinCoverageKm2);
 assert(cancelled.maintainedCoverageKm2<before.maintainedCoverageKm2);
 valid(s);
});

test('paid maturation and unchanged allocation keep continuity while actual whole-profile refitting restarts it',()=>{
 const s=fixture(),r=seed(s);advance(s,120);
 assert.equal(quote(s,'planetary-metabolism-allocate',{theaterId:r.theaterId,profile:'balanced'},api).movedKg,0);
 assert(action(s,'planetary-metabolism-allocate',{theaterId:r.theaterId,profile:'balanced'},api).ok);
 assert.equal(r.maintainedSeconds,120);
 assert(action(s,'planetary-metabolism-adapt',{theaterId:r.theaterId,capability:'forest-digestion'},api).ok);
 assert.equal(r.maintainedSeconds,120);
 const before=proof(s,api);
 assert(action(s,'planetary-metabolism-grow',{theaterId:r.theaterId,role:'feeding',amountKg:1000},api).ok);
 assert.equal(proof(s,api).maintainedCoverageKm2,before.maintainedCoverageKm2);
 const waiting=r.broods[0].readyAt-s.elapsed;advance(s,waiting-.25);
 assert.equal(proof(s,api).tissueKg,before.tissueKg);
 assert.equal(r.maintainedSeconds,120+waiting-.25);
 advance(s,.25);
 assert.equal(r.growth.maturedKg,1000);
 assert.equal(r.maintainedSeconds,120+waiting);
 const matured=proof(s,api);
 assert.equal(matured.tissueKg,before.tissueKg+1000);
 assert.equal(matured.maintainedCoverageKm2,matured.thinCoverageKm2);
 assert(matured.maintainedCoverageKm2>before.maintainedCoverageKm2);
 assert(action(s,'planetary-metabolism-allocate',{theaterId:r.theaterId,profile:'defense'},api).ok);
 assert.equal(r.maintainedSeconds,0);
 assert.equal(proof(s,api).maintainedCoverageKm2,0);
 valid(s);
});


test('small post-allocation fallout leaves proportionate supplied work for construction without duplicate claims',()=>{
 const s=fixture(),r=seed(s);let built=0;
 for(let i=0;i<16;i++){
  advance(s,.25);
  const b=s.planetaryMetabolism.work.byTheater[r.theaterId],before={...b},fuel=r.fuelKg,lossFraction=.000001;
  const damage=damagePlanetaryNodeTissue(s,r.theaterId,{freightKg:r.roles.freight*lossFraction,synapseKg:r.roles.synapse*lossFraction},'authored-persistent-fallout');
  assert(damage.lostKg>0);
  assert(Math.abs(b.freightKg-before.freightKg*(1-lossFraction))<1e-8);
  assert(Math.abs(b.synapseKg-before.synapseKg*(1-lossFraction))<1e-8);
  const expected=Math.min(b.freightKg,b.synapseKg),paid=takePlanetaryConstructionCapacity(s,r.theaterId,1e6,.25);
  assert(paid.ok);assert(paid.amountKg>0);assert.equal(paid.amountKg,expected);
  assert(Math.abs((fuel-r.fuelKg)-paid.amountKg*C.processingFuelKgPerRawKg)<1e-8);
  assert.equal(takePlanetaryConstructionCapacity(s,r.theaterId,1e6,.25).amountKg,0);
  built+=paid.amountKg;
 }
 assert(built>11000);valid(s);
});

test('damage shrinks only unspent role work and complete support destruction prevents further construction',()=>{
 const s=fixture(),r=seed(s);advance(s,.25);
 const b=s.planetaryMetabolism.work.byTheater[r.theaterId],original={...b};
 assert.equal(takePlanetaryConstructionCapacity(s,r.theaterId,100,.25).amountKg,100);
 const remaining={...b},synapseBefore=r.roles.synapse;
 assert.equal(damagePlanetaryNodeTissue(s,r.theaterId,{freightKg:r.roles.freight*.1},'authored-freight-loss').roles.freight,2000);
 assert(Math.abs(b.freightKg-remaining.freightKg*.9)<1e-8);
 assert.equal(b.synapseKg,remaining.synapseKg);
 assert.equal(r.roles.synapse,synapseBefore);
 const usable=Math.min(b.freightKg,b.synapseKg),extra=takePlanetaryConstructionCapacity(s,r.theaterId,50,.25);
 assert.equal(extra.amountKg,50);assert.equal(Math.min(b.freightKg,b.synapseKg),usable-50);
 assert(100+50+b.freightKg<original.freightKg);
 assert.equal(damagePlanetaryNodeTissue(s,r.theaterId,{synapseKg:r.roles.synapse},'authored-core-destruction').roles.synapse,synapseBefore);
 assert.equal(b.synapseKg,0);
 assert(b.freightKg>0);
 assert.equal(takePlanetaryConstructionCapacity(s,r.theaterId,1e6,.25).amountKg,0);
 valid(s);
});


test('unpowered named processing quotes zero effective work and resumes only after paid local refueling',()=>{
 const s=fixture(),r=seed(s),siteId='coast';
 assert(controlPlanetaryNamedSite(s,siteId,{theaterId:r.theaterId,operationId:'authored-powered-custody'}).ok);
 assert(transferPlanetaryNamedPeople(s,siteId,2,{kind:'capture'}).ok);
 const g=reservePlanetaryNamedGarrison(s,r.theaterId,{siteId,defenseKg:1000,fuelKg:1000},'authored-powered-custody-guard');assert(g.ok);advance(s,g.arrivalAt-s.elapsed+1);
 consumePlanetaryLocalFuel(s,r.theaterId,r.fuelKg);
 const payload={theaterId:r.theaterId,siteId,people:2,confirm:true},before=structuredClone(s),q=quote(s,'planetary-metabolism-process',payload,api);
 assert(q.ok,q.reason);assert.equal(q.processingCapacityKgPerSecond,0);assert.equal(q.minimumProcessingSeconds,null);assert.match(q.warning,/Refuel.*local reserve/);assert.equal(q.workFuelKg,.72);assert.deepEqual(s,before);
 assert(action(s,'planetary-metabolism-process',payload,api).ok);advance(s,1);
 assert.equal(r.processingOrder.processedPeople,0);assert.equal(r.processingOrder.workKg,0);assert(planetaryNamedGarrison(s,siteId).supplied);
 damagePlanetaryNodeTissue(s,r.theaterId,{feedingKg:.001},'authored-persistent-fallout');assert.match(r.lastReason,/fuel is exhausted/);
 const reserve=r.reserveKg,refuel=quote(s,'planetary-metabolism-refuel',{theaterId:r.theaterId,amountKg:1000},api);assert(refuel.ok);
 assert(action(s,'planetary-metabolism-refuel',{theaterId:r.theaterId,amountKg:1000},api).ok);assert.equal(r.reserveKg,reserve-1000);assert.equal(r.fuelKg,1000);
 advance(s,.25);assert.equal(r.processingOrder.processedPeople,2);assert.equal(s.planetaryTheaters.namedSites[siteId].captured,0);assert.equal(proof(s,api).personInputKg,90);valid(s);
});


test('archived knowledge escrow compacts without erasing retained source/finding references or loss totals',()=>{
 const s=fixture(),r=seed(s),ids=[];r.roles.infiltration=r.roles.assault;r.roles.assault=0;for(let i=1;i<=520;i++){const q=reservePlanetaryCombatTissue(s,r.theaterId,{infiltrationKg:1,fuelKg:1,targetTheaterId:r.theaterId},`planetary-knowledge-${i}`);assert(q.ok);ids.push(q.reservationId);damagePlanetaryCombatTissue(s,q.reservationId,{infiltrationKg:.001});consumePlanetaryCombatFuel(s,q.reservationId,.01);assert(settlePlanetaryCombatTissue(s,q.reservationId).ok);}
 // Authored cross-owner references: recent exact escrow, archived capability,
 // newest question finding. The owner-specific archive validator is separate.
 s.planetaryWar={knowledge:{records:[{reservationId:ids[0]}],archive:{capabilities:[{id:'planetary-knowledge-2'}],findings:[{id:'planetary-knowledge-3'}]}}};
 const loss=s.planetaryMetabolism.totals.tissueLostKg;advance(s,.25);assert.equal(s.planetaryMetabolism.reservations.length,256);assert.equal(s.planetaryMetabolism.archive.combatReservations,264);for(const id of ids.slice(0,3))assert(s.planetaryMetabolism.reservations.some(r=>r.id===id));assert.equal(s.planetaryMetabolism.totals.tissueLostKg,loss);assert(s.planetaryMetabolism.totals.fuelBurnedKg>=5.2);valid(s);
});

test('route preflight matches native departure debit and never credits fuel before delivery',()=>{
 const s=fixture(),r=seed(s);const built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:10000},api);assert(built.ok,built.reason);assert(action(s,'planetary-metabolism-found',{linkId:built.linkId,fromId:r.theaterId,capitalKg:10000,fuelKg:5000,reserveKg:1000},api).ok);advance(s,1000);assert(at(s,'sa_amazon'));const p={linkId:built.linkId,fromId:r.theaterId,kind:'fuel',amountKg:1000},q=quote(s,'planetary-metabolism-ship',p,api);assert(q.ok,q.reason);
 const v={links:s.planetaryMetabolism.links,theaters:Object.values(s.planetaryMetabolism.nodes).map(r=>({id:r.theaterId,name:r.theaterId,fuelKg:r.fuelKg,localFuelMaintenance:planetaryLocalFuelMaintenance(s,r.theaterId)}))},before=structuredClone(s),plan=planetaryRoutePreflight({action:'planetary-metabolism-ship',payload:p,quote:q},v);assert.deepEqual(s,before);const destination=at(s,'sa_amazon'),fuel=destination.fuelKg;assert(action(s,'planetary-metabolism-ship',p,api).ok);assert.equal(r.fuelKg,plan.sourceRemainingFuelKg);assert.equal(destination.fuelKg,fuel);assert.equal(s.planetaryMetabolism.shipments.at(-1).amountKg,1000);assert.equal(plan.fuelDebitKg,q.fuelKg+1000);assert.equal(plan.sourceRate,v.theaters.find(t=>t.id===r.theaterId).localFuelMaintenance.fullHolderFuelKgPerSecond);valid(s);
});

test('artery upgrade preflight matches both native endpoint bills only after paid maturation',()=>{
 const s=fixture(),r=seed(s),built=buildPaidLink(s,{fromId:r.theaterId,toId:'sa_amazon',capitalKg:10000},api);assert(built.ok);assert(action(s,'planetary-metabolism-found',{linkId:built.linkId,fromId:r.theaterId,capitalKg:10000,fuelKg:5000,reserveKg:1000},api).ok);advance(s,1000);
 const p={linkId:built.linkId,theaterId:r.theaterId,amountKg:1000},q=quote(s,'planetary-metabolism-repair',p,api);assert(q.ok,q.reason);const v={links:s.planetaryMetabolism.links,theaters:Object.values(s.planetaryMetabolism.nodes).map(r=>({id:r.theaterId,name:r.theaterId,fuelKg:r.fuelKg,localFuelMaintenance:planetaryLocalFuelMaintenance(s,r.theaterId)}))},before=structuredClone(s),plan=planetaryArteryPreflight({action:'planetary-metabolism-repair',payload:p,quote:q},v);assert.deepEqual(s,before);assert(action(s,'planetary-metabolism-repair',p,api).ok);assert.equal(planetaryLocalFuelMaintenance(s,r.theaterId).fullHolderFuelKgPerSecond,v.theaters.find(t=>t.id===r.theaterId).localFuelMaintenance.fullHolderFuelKgPerSecond);advance(s,200);assert.equal(s.planetaryMetabolism.links[0].constructionBroods.length,0);
 for(const e of plan.endpoints){const bill=planetaryLocalFuelMaintenance(s,e.id);assert(Math.abs(e.primaryRate-bill.fullHolderFuelKgPerSecond)<1e-10);assert(Math.abs(e.fallbackRate-bill.conditionalArteryFallbackFuelKgPerSecond)<1e-10);}valid(s);
});
