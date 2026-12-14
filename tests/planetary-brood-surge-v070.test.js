import {planetaryPaidProjects} from '../src/planetary-paid-projects.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {ensurePlanetaryTheaters} from '../src/planetary-theaters.js';
import {createPlanetaryMetabolism,restorePlanetaryMetabolism,planetaryMetabolismAction as action,planetaryMetabolismQuote as quote,planetaryMetabolismTick as tick,planetaryMetabolismProof as proof,planetaryMetabolismStatus} from '../src/planetary-metabolism.js';
import {broodDevelopmentSeconds,broodDevelopmentReadyAt,physiologyState} from '../src/planetary-physiology.js';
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

function advance(s,seconds){for(let i=0;i<seconds/.25;i++){s.elapsed+=.25;tick(s,{},.25,api);}}
function valid(s){assert(proof(s,api).conserved);assert.deepEqual(restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s),s.planetaryMetabolism);}

const grow=(s,amountKg=1000)=>{const r=at(s);const q=action(s,'planetary-metabolism-grow',{theaterId:r.theaterId,role:'infiltration',amountKg},api);assert(q.ok,q.reason);return r.broods.at(-1);};
const surge=(s,seconds=20)=>{const q=action(s,'planetary-metabolism-surge',{theaterId:at(s).theaterId,target:'maturation',seconds,confirm:true},api);assert(q.ok,q.reason);return q;};
const stop=s=>assert(action(s,'planetary-metabolism-surge-stop',{theaterId:at(s).theaterId},api).ok);
const setup=()=>{const s=fixture();seed(s,1000000);return s;};
const receipt=s=>at(s).physiology.developmentSurges.at(-1);

test('same paid fully worked cohort matures 20 seconds sooner, with exact fuel, work and conservation',()=>{
 const s=setup(),b=grow(s);advance(s,40);assert.equal(b.workKg,2000);const before=structuredClone(s),r=at(s),fuel=r.fuelKg,roles=structuredClone(r.roles),q=surge(s);
 assert.equal(r.fuelKg,fuel-q.costKg);assert.deepEqual(r.roles,roles);assert.equal(broodDevelopmentSeconds(r,b),0);
 advance(s,20);advance(before,20);assert.equal(receipt(s).suppliedSeconds,20);assert.equal(broodDevelopmentSeconds(r,b),20);assert.equal(broodDevelopmentReadyAt(r,b),b.readyAt-20);assert.equal(r.physiology.surge,null);assert.equal(r.physiology.surgeFuelSpentKg,q.costKg);assert.equal(r.physiology.surgeDamageKg,0);valid(s);
 const projected=planetaryMetabolismStatus(s,api).nodes.find(x=>x.theaterId===r.theaterId).broods[0];assert.equal(projected.readyAt,b.readyAt-20);assert.equal(projected.originalReadyAt,b.readyAt);const snapshot=structuredClone(s),project=planetaryPaidProjects(s,api).find(p=>p.id===`body:${r.theaterId}:${b.id}`);assert.equal(project.readyAt,b.readyAt-20);assert.equal(project.biologicalSecondsRemaining,55);assert.deepEqual(s,snapshot);
 advance(s,55);advance(before,55);assert.equal(s.elapsed,115);assert.equal(r.roles.infiltration,1000);assert.equal(at(before).roles.infiltration,0);assert.equal(r.growth.workKg,at(before).growth.workKg);valid(s);advance(before,20);assert.equal(at(before).roles.infiltration,1000);valid(before);
});
test('review is pure and no surge means no extra development; old active surge receives no retrospective credit',()=>{
 const s=setup(),b=grow(s),snapshot=structuredClone(s);const q=quote(s,'planetary-metabolism-surge',{theaterId:at(s).theaterId,target:'maturation',seconds:20},api);assert(q.ok);assert.deepEqual(s,snapshot);advance(s,20);assert.equal(broodDevelopmentSeconds(at(s),b),0);
 const old=structuredClone(s),r=at(old);r.physiology=physiologyState();r.physiology.surgeFuelSpentKg=q.costKg;r.fuelKg-=q.costKg;r.fuelSpentKg+=q.costKg;old.planetaryMetabolism.totals.fuelBurnedKg+=q.costKg;r.physiology.surge={target:'maturation',linkId:null,startedAt:old.elapsed,endsAt:old.elapsed+20,paidFuelKg:q.costKg};valid(old);advance(old,20);assert.equal(broodDevelopmentSeconds(r,r.broods[0]),0);assert.equal(r.physiology.developmentSurges,undefined);valid(old);
});
test('stop and expiry stop the extra clock; earned seconds survive exact owner reload',()=>{
 const s=setup(),b=grow(s);surge(s);advance(s,7.25);stop(s);const earned=broodDevelopmentSeconds(at(s),b);assert.equal(earned,7.25);advance(s,30);assert.equal(broodDevelopmentSeconds(at(s),b),earned);valid(s);
 s.planetaryMetabolism=restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s);assert.equal(broodDevelopmentSeconds(at(s),at(s).broods[0]),earned);advance(s,1);assert.equal(broodDevelopmentSeconds(at(s),at(s).broods[0]),earned);valid(s);
});
test('missing maintenance fuel or mature transport earns no extra development or free paid work',()=>{
 for(const failure of ['fuel','freight','synapse']){const s=setup(),b=grow(s);surge(s);const r=at(s),initialWork=r.growth.workKg;
  if(failure==='fuel'){r.reserveKg+=r.fuelKg;r.fuelKg=0;}else{r.roles.defense+=r.roles[failure];r.roles[failure]=0;}
  advance(s,5);assert.equal(broodDevelopmentSeconds(r,b),0,failure);assert.equal(r.growth.workKg,initialWork,failure);assert.equal(r.growth.maturedKg,0);valid(s);
 }
 const s=setup();grow(s);const r=at(s);r.reserveKg+=r.fuelKg;r.fuelKg=0;const before=structuredClone(s);assert.equal(quote(s,'planetary-metabolism-surge',{theaterId:r.theaterId,target:'maturation',seconds:20},api).ok,false);assert.deepEqual(s,before);
});
test('boosted biological age never replaces construction work and never matures before 60 real seconds',()=>{
 const s=setup(),b=grow(s,250000),r=at(s);surge(s,60);advance(s,59.75);assert.equal(r.growth.maturedKg,0);assert(broodDevelopmentSeconds(r,b)<=59.75);advance(s,.25);assert.equal(broodDevelopmentSeconds(r,b),60);assert(broodDevelopmentReadyAt(r,b)>=b.createdAt+60);valid(s);
 // Separate authored rate bottleneck: real mature freight is reassigned, not deleted.
 const limited=setup(),lb=grow(limited,250000),lr=at(limited);surge(limited,60);lr.roles.defense+=lr.roles.freight-1;lr.roles.freight=1;advance(limited,80);assert(lr.growth.maturedKg<250000);assert(lr.growth.maturedKg*2<=lr.growth.workKg+1e-7);assert(lr.broods.length);assert(lb.workKg<500000);valid(limited);
});
test('new tissue gets a separate cohort even within the same batching window and cannot inherit earlier boost',()=>{
 const s=setup(),b=grow(s);surge(s);const later=grow(s);assert.notEqual(b.id,later.id);assert.equal(at(s).broods.length,2);advance(s,10);assert.equal(broodDevelopmentSeconds(at(s),b),10);assert.equal(broodDevelopmentSeconds(at(s),later),0);assert.equal(broodDevelopmentReadyAt(at(s),later),later.readyAt);valid(s);
});
test('repeated paid surges cannot exceed 60 seconds credit; unsafe exposure still injures real mature tissue',()=>{
 const s=setup(),b=grow(s,250000),r=at(s);surge(s,60);r.roles.defense+=r.roles.freight-1;r.roles.freight=1;advance(s,60);assert.equal(broodDevelopmentSeconds(r,b),60);assert(r.physiology.surgeDamageKg>0);const old=r.physiology.surgeFuelSpentKg;surge(s,20);advance(s,20);assert.equal(broodDevelopmentSeconds(r,b),60);assert(r.physiology.surgeFuelSpentKg>old);valid(s);
});
test('restore rejects unpaid, future, mismatched, over-time and orphan development receipts without mutating input',()=>{
 const s=setup();grow(s);surge(s);advance(s,5);valid(s);const mutations=[
  r=>r.physiology.developmentSurges[0].paidFuelKg*=2,
  r=>r.physiology.developmentSurges[0].suppliedSeconds=6,
  r=>r.physiology.developmentSurges[0].broods[0].seconds=6,
  r=>r.physiology.developmentSurges[0].lastAt=s.elapsed+1,
  r=>r.physiology.developmentSurges[0].broods[0].createdAt+=1,
  r=>r.physiology.developmentSurges[0].broods[0].readyAt-=1,
  r=>r.physiology.surge.developmentId='planetary-development-surge-999999',
  r=>r.physiology.developmentSurges[0].stoppedAt=s.elapsed-1,
  r=>r.physiology.developmentSurges[0].broods.push({...r.physiology.developmentSurges[0].broods[0]}),
  r=>r.physiology.surge=null,
  r=>r.physiology.developmentSurges[0].broods[0].seconds=61,
 ];
 for(const mutate of mutations){const raw=structuredClone(s.planetaryMetabolism);mutate(raw.nodes.sa_southern);const before=structuredClone(raw);assert.throws(()=>restorePlanetaryMetabolism(raw,s));assert.deepEqual(raw,before);}
});

test('zero earned credit preserves the original maturity boundary even for sparse authored forecast rows',()=>{const b={id:'legacy-shadow',readyAt:1200,workKg:0,roles:{feeding:2e6}};assert.equal(broodDevelopmentReadyAt({broods:[b]},b),1200);assert.equal(broodDevelopmentReadyAt({broods:[b],physiology:physiologyState()},b),1200);});
