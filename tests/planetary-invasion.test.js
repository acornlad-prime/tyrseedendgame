import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,restoreGame,quotePlanetaryInvasion,getView} from '../src/engine.js';
import {planetaryInvasionProof,planetaryInvasionTick,restorePlanetaryInvasion,planetaryInvasionAction,planetaryInvasionQuote} from '../src/planetary-invasion.js';
import {planetaryMetabolismProof,createPlanetaryMetabolism,restorePlanetaryMetabolism,planetaryMetabolismTick,takePlanetaryConstructionCapacity} from '../src/planetary-metabolism.js';
import {ensurePlanetaryTheaters} from '../src/planetary-theaters.js';
import {planetaryInvasionCradleMaturity} from '../src/planetary-metabolism-content.js';
// Authored integration boundaries, never campaign affordability evidence.
function ready(){return restoreGame(JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-invasion-v044/earned-pre-promotion-v1.json.gz.b64',import.meta.url),'utf8').trim(),'base64'))));}
test('planetary campaign is an explicit continuation, not an automatic grant or ending',()=>{const s=createGame();assert.equal(act(s,'planetary-invasion-begin').ok,false);assert.equal(s.planetaryTheaters,null);const r=ready(),before=r.hungerDomains.domains.south_america.stock;assert(act(r,'planetary-invasion-begin').ok);assert.equal(r.hungerDomains.domains.south_america.stock,before);assert.equal(Object.keys(r.planetaryTheaters.theaters).length,28);assert.equal(r.ending,null);assert.equal(planetaryInvasionProof(r).ready,false);assert.equal(quotePlanetaryInvasion(r,'planetary-invasion-launch').ok,false);});
test('new-game saves remain ordinary current saves without implicitly creating a planetary war',()=>{const s=createGame(),restored=restoreGame(JSON.parse(JSON.stringify(s)));assert.equal(restored.planetaryWar,null);assert.equal(restored.planetaryInvasion,null);assert.equal(restored.ending,null);});
test('ordinary promotion roundtrips all authoritative owners without a second population',()=>{const s=ready();act(s,'planetary-invasion-begin');const before=Object.values(s.hungerDomains.domains).reduce((n,d)=>n+d.population,0),restored=restoreGame(JSON.parse(JSON.stringify(s)));assert.equal(Object.values(restored.hungerDomains.domains).reduce((n,d)=>n+d.population,0),before);assert.equal(Object.keys(restored.planetaryWar.accounts).length,28);assert.equal(restored.planetaryInvasion.fleetTargetKg,s.planetaryInvasion.fleetTargetKg);});
test('world fleet price is derived from conserved accessible sources, not the old regional seed price',()=>{const s=ready();act(s,'planetary-invasion-begin');const p=planetaryInvasionProof(s);assert(p.fleetTargetKg>=1e12);assert.equal(p.fleetTargetKg,s.planetaryInvasion.initialSourceKg*.01);assert.equal(p.fleetKg,0);assert.equal(quotePlanetaryInvasion(s,'planetary-invasion-grow-fleet',{theaterId:'sa_southern',amountKg:1e6}).ok,false);});
test('fleet save rejects an unbacked vessel or altered source-derived price',()=>{const s=ready();act(s,'planetary-invasion-begin');const r=structuredClone(s.planetaryInvasion);r.fleetTargetKg=3600;assert.throws(()=>restorePlanetaryInvasion(r,s));const q=structuredClone(s.planetaryInvasion);q.cradles.push({id:'unpaid',theaterId:'sa_southern',structureKg:700000,fuelKg:300000,maturedKg:0,createdAt:0});assert.throws(()=>restorePlanetaryInvasion(q,s));});

test('planetary capture keeps global people alive; explicit consumption alone removes them',async()=>{const {transferPlanetaryTheaterPeople}=await import('../src/planetary-theaters.js'),{planetaryScaleTotals}=await import('../src/planetary-scale.js');const s=ready();act(s,'planetary-invasion-begin');const before=planetaryScaleTotals(s).population,food=planetaryMetabolismProof(s).heldKg;assert(transferPlanetaryTheaterPeople(s,'sa_southern',25,{kind:'capture',source:'population',sourceId:'authored-capture'}).ok);assert.equal(planetaryScaleTotals(s).population,before);assert.equal(planetaryMetabolismProof(s).heldKg,food);assert(transferPlanetaryTheaterPeople(s,'sa_southern',10,{kind:'consume',source:'captured',sourceId:'authored-outcome'}).ok);assert.equal(planetaryScaleTotals(s).population,before-10);});

test('promotion refuses to reserve the world when no mature founder can transfer',()=>{const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');const stock=s.hungerDomains.domains.south_america.stock;const q=quotePlanetaryInvasion(s,'planetary-invasion-begin');assert.equal(q.ok,false);assert.match(q.reason,/transferable mature anatomy/);assert.equal(act(s,'planetary-invasion-begin').ok,false);assert.equal(s.planetaryTheaters,null);assert.equal(s.hungerDomains.domains.south_america.stock,stock);});


// Explicitly authored already-mature field checkpoint, not earned affordability.
// The old body is backed by one assisted site-bank debit/import; vessel material
// and every subsequent work claim still use the actual current native owners.
function vesselFixture(){
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hiveMutations=undefined;
 const site=s.sites.find(t=>t.id==='coast');site.owned=true;site.discovered=true;site.owner=null;site.health=1;site.ruined=false;site.biomass=2e9;
 assert(ensurePlanetaryTheaters(s).ok);const raw=createPlanetaryMetabolism(s),capitalKg=1e9,fuelKg=5e8,reserveKg=3e8,theaterId='sa_southern';site.biomass-=capitalKg+fuelKg+reserveKg;
 raw.version=1;raw.nodes[theaterId]={theaterId,createdAt:s.elapsed,roles:{assault:capitalKg*.2,infiltration:0,feeding:capitalKg*.35,freight:capitalKg*.2,defense:capitalKg*.15,synapse:capitalKg*.1},reserveKg,fuelKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Authored paid mature field checkpoint.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
 raw.imports.push({sourceType:'site',sourceId:site.id,theaterId,capitalKg,fuelKg,reserveKg,count:1,lastAt:s.elapsed,receipt:null});raw.totals.importedKg+=capitalKg+fuelKg+reserveKg;s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);
 assert(planetaryInvasionAction(s,'planetary-invasion-begin').ok);return s;
}
function vesselStep(s,competingWork=false){s.elapsed+=.25;planetaryMetabolismTick(s,{},.25);if(competingWork)assert(takePlanetaryConstructionCapacity(s,'sa_southern',1e18,.25).ok);planetaryInvasionTick(s,.25);}
function validVessel(s){assert(planetaryMetabolismProof(s).conserved);assert.deepEqual(restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s),s.planetaryMetabolism);assert.deepEqual(restorePlanetaryInvasion(structuredClone(s.planetaryInvasion),s),s.planetaryInvasion);}

test('fresh paid vessel needs 120 biological seconds even when its entire construction work fits the first native step',()=>{
 const s=vesselFixture(),payload={theaterId:'sa_southern',amountKg:1e6},q=planetaryInvasionQuote(s,'planetary-invasion-grow-fleet',payload);assert(q.ok,q.reason);assert.equal(q.maturationSeconds,120);assert.equal(q.readyAt,s.elapsed+120);
 const reserve=s.planetaryMetabolism.nodes.sa_southern.reserveKg;assert(planetaryInvasionAction(s,'planetary-invasion-grow-fleet',payload).ok);assert.equal(s.planetaryMetabolism.nodes.sa_southern.reserveKg,reserve-1e6);
 const c=s.planetaryInvasion.cradles[0],createdAt=c.createdAt;vesselStep(s);
 assert.equal(c.maturedKg,c.structureKg,'the stored legacy field preserves actually paid work');
 let p=planetaryInvasionProof(s);assert.equal(p.matureKg,0);assert.equal(p.cradles[0].workedKg,c.structureKg);assert.equal(p.cradles[0].readinessRemainingSeconds,119.75);assert.match(c.lastReason,/biological development/);
 const work=structuredClone(s.planetaryMetabolism.work),fuel=s.planetaryMetabolism.nodes.sa_southern.fuelKg;planetaryInvasionTick(s,.25);assert.equal(s.planetaryMetabolism.nodes.sa_southern.fuelKg,fuel);assert.deepEqual(s.planetaryMetabolism.work,work);validVessel(s);
 while(s.elapsed<createdAt+119.75)vesselStep(s);
 assert.equal(planetaryInvasionProof(s).matureKg,0);vesselStep(s);p=planetaryInvasionProof(s);
 assert.equal(c.createdAt,createdAt);assert.equal(p.matureKg,c.structureKg);assert.equal(p.cradles[0].workedKg,c.structureKg);assert.equal(p.cradles[0].readinessRemainingSeconds,0);assert.equal(planetaryInvasionCradleMaturity(s,c).maturedKg,c.structureKg);validVessel(s);
 const forged=structuredClone(s.planetaryInvasion);forged.cradles[0].createdAt-=120;assert.throws(()=>restorePlanetaryInvasion(forged,s));
});

test('biological age alone cannot mature unpaid vessels and later paid work is consumed exactly once',()=>{
 const s=vesselFixture();assert(planetaryInvasionAction(s,'planetary-invasion-grow-fleet',{theaterId:'sa_southern',amountKg:1e6}).ok);const c=s.planetaryInvasion.cradles[0];
 for(let i=0;i<480;i++)vesselStep(s,true);
 let p=planetaryInvasionProof(s);assert.equal(p.cradles[0].readinessRemainingSeconds,0);assert.equal(c.maturedKg,0);assert.equal(p.matureKg,0);validVessel(s);
 vesselStep(s);p=planetaryInvasionProof(s);assert.equal(p.matureKg,c.structureKg);assert.equal(p.cradles[0].workedKg,c.structureKg);
 const before=structuredClone(s.planetaryMetabolism),raw=structuredClone(s.planetaryInvasion);planetaryInvasionTick(s,.25);assert.deepEqual(s.planetaryMetabolism,before);assert.deepEqual(s.planetaryInvasion,raw);validVessel(s);
});
