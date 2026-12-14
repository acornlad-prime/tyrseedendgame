import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,restoreGame,quotePlanetaryInvasion} from '../src/engine.js';
import {planetaryInvasionAction,planetaryInvasionTick,planetaryInvasionProof} from '../src/planetary-invasion.js';
import {createPlanetaryMetabolism,restorePlanetaryMetabolism,planetaryMetabolismTick,planetaryMetabolismProof} from '../src/planetary-metabolism.js';
import {ensurePlanetaryTheaters,planetaryTheaterNamedSites,withdrawPlanetaryTheaterMaterial,transferPlanetaryTheaterPeople,controlPlanetaryTheaterArea,withdrawPlanetaryNamedMaterial,transferPlanetaryNamedPeople} from '../src/planetary-theaters.js';
import {planetaryWarHarvestAccess} from '../src/planetary-war.js';
import {endingBody,personalClosingEncounter} from '../src/epilogue.js';
const api={planetaryWarHarvestAccess};
// Explicitly authored terminal boundary, not an earned campaign or affordability
// claim: existing mature bodies, source banks, exhausted named ecology and ownership are test setup.
// Geographic losses, fleet exports, work, maintenance and launch below use their
// actual owners. No ending, time credit, census or fleet is granted after setup.
function terminalBoundary(){
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');
 for(const t of s.sites.filter(t=>t.act!==5))Object.assign(t,{owned:true,discovered:true,owner:null,biomass:0,feedstock:0,reserve:0,health:1,ruined:false});
 assert(ensurePlanetaryTheaters(s).ok);
 const raw=createPlanetaryMetabolism(s);raw.version=1;
 const ids=['eu_atlantic','af_central','as_south','na_northern','sa_southern','oc_australia'],sourceIds=['icevault','forest','granary','shield','coast','desert'];
 for(const [i,theaterId] of ids.entries()){const bank=s.sites.find(t=>t.id===sourceIds[i]);bank.biomass=2e14;const capitalKg=6e11,fuelKg=1e12,reserveKg=1e14;bank.biomass-=capitalKg+fuelKg+reserveKg;
  raw.nodes[theaterId]={theaterId,createdAt:0,roles:{assault:capitalKg*.2,infiltration:0,feeding:capitalKg*.35,freight:capitalKg*.2,defense:capitalKg*.15,synapse:capitalKg*.1},reserveKg,fuelKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Authored pre-maturation body.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
  raw.imports.push({sourceType:'site',sourceId:bank.id,theaterId,capitalKg,fuelKg,reserveKg,count:1,lastAt:0,receipt:null});raw.totals.importedKg+=capitalKg+fuelKg+reserveKg;
 }
 s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);assert(planetaryInvasionAction(s,'planetary-invasion-begin',{},api).ok);
 for(const t of Object.values(s.planetaryTheaters.theaters)){
  assert(controlPlanetaryTheaterArea(s,t.id,t.initialAreaKm2,{sourceId:'authored-terminal-ground'}).ok);
  assert(withdrawPlanetaryTheaterMaterial(s,t.id,t.stockKg,{kind:'scorch',sourceId:'authored-terminal-destruction'}).ok);
  if(t.population)assert(transferPlanetaryTheaterPeople(s,t.id,t.population,{kind:'kill',sourceId:'authored-terminal-loss'}).ok);
 }
 for(const t of planetaryTheaterNamedSites(s)){
  if(t.population)assert(transferPlanetaryNamedPeople(s,t.siteId,t.population,{kind:'kill',sourceId:'authored-terminal-loss'}).ok);
  if(t.feedstockKg)assert(withdrawPlanetaryNamedMaterial(s,t.siteId,t.feedstockKg,{sourceId:'authored-terminal-withdrawal'}).ok);
 }
 for(const theaterId of ids.slice(0,3)){const q=planetaryInvasionAction(s,'planetary-invasion-grow-fleet',{theaterId,amountKg:s.planetaryInvasion.fleetTargetKg/3},api);assert(q.ok,q.reason);}
 for(let i=0;i<480;i++){s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,api);planetaryInvasionTick(s,.25,api);}
 assert(planetaryMetabolismProof(s,api).conserved);const proof=planetaryInvasionProof(s,api);assert(proof.ready,proof.blockers.join(' '));
 return restoreGame(JSON.parse(JSON.stringify(s)));
}
test('current planetary terminal save preserves the canonical launch time and owner-backed outcome snapshot',()=>{
 const s=terminalBoundary();assert.equal(s.ending,null);const q=quotePlanetaryInvasion(s,'planetary-invasion-launch');assert(q.ok,q.reason);
 assert(act(s,'planetary-invasion-launch').ok);assert.equal(s.ending.at,s.elapsed);assert.equal(s.planetaryInvasion.launchedAt,s.elapsed);assert(s.ending.planetary.physicalAreaKm2>=6e6);assert(s.ending.planetary.populationOutcomes.documentedOtherDeaths>0);
 const raw=JSON.parse(JSON.stringify(s)),r=restoreGame(raw);assert.deepEqual(r,raw);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(r))),r);
 for(const change of [x=>x.ending.at++,x=>x.planetaryInvasion.launchedAt++,x=>x.ending.planetary.fleetKg++,x=>x.ending.planetary.populationOutcomes.independentEarthAndTransitPeople++,x=>x.ending.body='An invented peaceful migration.',x=>delete x.ending.planetary,x=>{x.ending=null;}]){const forged=structuredClone(raw);change(forged);assert.throws(()=>restoreGame(forged));}
 assert.equal(endingBody(r),`${r.name}: ${r.ending.body}`);assert(!endingBody(r).includes('This life ended before it could supply a final answer'));
 const archived={...r,evolutionAftermath:{archive:{account:{body:'An obsolete migration ending.'}}}};assert.equal(endingBody(archived),endingBody(r));
 const coda=personalClosingEncounter(r);assert.equal(coda.title,'Beyond the consumed world');assert.match(coda.body,/finite|actual reserves/);assert(!coda.body.includes('ordinary lives exceed'));
});
