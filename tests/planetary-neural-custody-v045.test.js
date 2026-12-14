import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {planetaryNeuralHarvestQuote,planetaryNeuralHarvestAction,planetaryNeuralHarvestProof,restorePlanetaryNeuralHarvest} from '../src/planetary-neural-harvest.js';
import {planetaryNeuralSupportAction,planetaryNeuralSupportTick,restorePlanetaryNeuralSupport} from '../src/planetary-neural-support.js';
import {consumePlanetaryLocalFuel,takePlanetaryConstructionCapacity,planetaryNamedGarrison} from '../src/planetary-metabolism.js';
import {planetaryWarHarvestAccess} from '../src/planetary-war.js';
import {transferPlanetaryTheaterPeople,transferPlanetaryNamedPeople,transferPlanetaryNativeRemainderPeople,controlPlanetaryNamedSite,planetaryNativeRemainderView} from '../src/planetary-theaters.js';

const A='sa_andes',ANTARCTIC='an_refuges',action='planetary-neural-harvest';
const api={consumePlanetaryLocalFuel,takePlanetaryConstructionCapacity,planetaryWarHarvestAccess,planetaryNamedGarrison,planetaryMetabolismOperationalArteries:()=>[]};
const immutable=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-invasion-v044/earned-nuclear-attention-v1.json.gz.b64',import.meta.url),'utf8'),'base64')));
function fixture(id=A){
 // Authored module case branched from an immutable earned checkpoint. Capture
 // setup below uses finite source-owner debits, not an earned roundup claim.
 // Only dedicated support's paid work/maturation is exercised, never the engine
 // or a campaign step; no population, authority, or material is added.
 const s=structuredClone(immutable),out=planetaryNeuralSupportAction(s,'planetary-neural-support-grow',{holderId:id,amountKg:40000},api);assert.ok(out.ok,out.reason);
 s.elapsed+=300;s.planetaryMetabolism.work={at:s.elapsed,seconds:300,byTheater:{[id]:{freightKg:160000,synapseKg:160000}}};planetaryNeuralSupportTick(s,300,api);assert.equal(s.planetaryNeuralSupport.holders[id].supportKg,40000);return s;
}
function geographicCaptive(){const s=fixture();assert.equal(transferPlanetaryTheaterPeople(s,A,1,{kind:'capture',source:'population',sourceId:'authored-custody-case'}).people,1);return s;}
function rejectedUnchanged(s,p,a=api){const before=JSON.stringify(s),quote=planetaryNeuralHarvestQuote(s,action,p,a),result=planetaryNeuralHarvestAction(s,action,{...p,confirm:true},a);assert.equal(quote.ok,false);assert.equal(result.ok,false);assert.equal(JSON.stringify(s),before,'Failed custody retention must not debit captives, food or support.');return quote;}

test('captured people remain retainable on actually controlled exhausted ground',()=>{
 const s=geographicCaptive(),t=s.planetaryTheaters.theaters[A];assert.ok(t.controlledAreaKm2>0);assert.equal(t.controlledAreaKm2,t.consumedAreaKm2+t.convertedAreaKm2);assert.equal(planetaryWarHarvestAccess(s,A).ok,false,'No unused secured ecological area remains.');
 const p={theaterId:A,people:1},before={proof:planetaryNeuralHarvestProof(s),reserve:s.planetaryMetabolism.nodes[A].reserveKg,consumed:t.consumed,stock:t.stockKg,control:t.controlledAreaKm2},snapshot=JSON.stringify(s),quote=planetaryNeuralHarvestQuote(s,action,p,api);assert.ok(quote.ok,quote.reason);assert.equal(JSON.stringify(s),snapshot,'The successful quote is read-only.');
 const retained=planetaryNeuralHarvestAction(s,action,{...p,confirm:true},api);assert.ok(retained.ok,retained.reason);assert.equal(retained.receipt.sourceSystem,'planetary-theaters');assert.equal(retained.receipt.sourceId,`${A}.incorporate`);assert.equal(retained.retainedKg,45);assert.equal(retained.foodKg,0);assert.equal(s.planetaryTheaters.theaters[A].captured,0);assert.equal(s.planetaryMetabolism.nodes[A].reserveKg,before.reserve);assert.equal(s.planetaryTheaters.theaters[A].consumed,before.consumed);assert.equal(s.planetaryTheaters.theaters[A].stockKg,before.stock);assert.equal(s.planetaryTheaters.theaters[A].controlledAreaKm2,before.control);
 const proof=planetaryNeuralHarvestProof(s);assert.equal(proof.historicalIdentityEndedPeople,before.proof.historicalIdentityEndedPeople+1);assert.equal(proof.inputKg,before.proof.inputKg+45);assert.ok(proof.conserved);assert.ok(restorePlanetaryNeuralHarvest(s.planetaryNeuralHarvest,s));assert.ok(restorePlanetaryNeuralSupport(s.planetaryNeuralSupport,s));
});

test('clandestine ecological access never substitutes for actual custody control',()=>{
 const s=geographicCaptive();s.planetaryTheaters.theaters[A].controlledAreaKm2=0;
 const covertApi={...api,planetaryCognitionEffects:()=>({covertFeeding:1})},access=planetaryWarHarvestAccess(s,A,covertApi);assert.equal(access.ok,true);assert.equal(access.clandestine,true);assert.equal(access.securedAreaKm2,0);
 const quote=rejectedUnchanged(s,{theaterId:A,people:1},{...api,planetaryWarHarvestAccess:()=>access});assert.match(quote.reason,/actual local ground/);
});

test('retention on exhausted ground still requires supplied freight, synapses and mature paid support',()=>{
 const base=geographicCaptive();
 for(const [name,breakSupply] of [
  ['no fuel',s=>s.planetaryMetabolism.nodes[A].fuelKg=0],
  ['no freight',s=>s.planetaryMetabolism.nodes[A].roles.freight=0],
  ['no synapses',s=>s.planetaryMetabolism.nodes[A].roles.synapse=0],
  ['unpowered body',s=>s.planetaryMetabolism.nodes[A].operatingFactor=0],
  ['unpaid support',s=>s.planetaryNeuralSupport.holders[A].operatingFactor=0],
  ['no dedicated support',s=>s.planetaryNeuralSupport.holders[A].supportKg=0],
 ]){const s=structuredClone(base);breakSupply(s);assert.equal(rejectedUnchanged(s,{theaterId:A,people:1}).ok,false,name);}
 rejectedUnchanged(base,{theaterId:A,people:2});
});

test('named custody retains its exact arrived supplied garrison and local control gate',()=>{
 const s=fixture(ANTARCTIC);assert.equal(transferPlanetaryNamedPeople(s,'city',1,{kind:'capture',source:'population',sourceId:'authored-named-custody'}).people,1);const p={theaterId:ANTARCTIC,siteId:'city',people:1};assert.ok(planetaryNeuralHarvestQuote(s,action,p,api).ok);
 const guard=planetaryNamedGarrison(s,'city');assert.equal(guard.arrived,true);assert.equal(guard.supplied,true);
 const unsupplied=structuredClone(s);unsupplied.planetaryMetabolism.reservations.find(r=>r.id===guard.reservationId).fuelKg=0;assert.match(rejectedUnchanged(unsupplied,p).reason,/garrison/);
 const travelling=structuredClone(s);travelling.planetaryMetabolism.reservations.find(r=>r.id===guard.reservationId).garrisonArrivalAt=s.elapsed+1;assert.match(rejectedUnchanged(travelling,p).reason,/garrison/);
 const lost=structuredClone(s);assert.ok(controlPlanetaryNamedSite(lost,'city',{theaterId:ANTARCTIC,operationId:'authored-control-loss',controlled:false}).ok);assert.match(rejectedUnchanged(lost,p).reason,/garrison/);
});

test('native remainder retention keeps domain, existing commitment and single custody owner restrictions',()=>{
 const s=fixture(ANTARCTIC);assert.equal(transferPlanetaryNativeRemainderPeople(s,'antarctica',1,{kind:'capture',source:'population',sourceId:'authored-remainder-custody'}).people,1);const p={theaterId:ANTARCTIC,sourceDomainId:'antarctica',people:1};assert.equal(planetaryNativeRemainderView(s,'antarctica').disabledReason,'');assert.ok(planetaryNeuralHarvestQuote(s,action,p,api).ok);
 const unheld=structuredClone(s);unheld.planetaryTheaters.theaters[ANTARCTIC].controlledAreaKm2=0;assert.match(rejectedUnchanged(unheld,p).reason,/actual local ground/);
 const busy=structuredClone(s);busy.hungerDomains.jobs.push({id:'authored-native-commitment',domainId:'antarctica',status:'working',mode:'harvest',frontCapital:1});assert.match(rejectedUnchanged(busy,p).reason,/native tract commitments/);
 rejectedUnchanged(s,{...p,theaterId:A});
 const elsewhere=structuredClone(s);elsewhere.planetaryNeuralHarvest.nodes[A]={sources:{'planetary-remainder:antarctica.incorporate':{sourceSystem:'planetary-remainder',sourceId:'antarctica.incorporate'}}};assert.match(rejectedUnchanged(elsewhere,p).reason,/already has a neural custody body/);
});
