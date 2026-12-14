import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE,earthSiteOperationalBaseline,earthSiteDefinition,earthSitesForState,earthDomainsForState,earthDomainInitialPopulation} from '../src/earth-setting.js';
import {hungerBiosphereEvidence,hungerBiosphereView} from '../src/hunger-biosphere.js';
import {hungerPlanetaryOutcome} from '../src/hunger-outcomes.js';
import {quoteHungerDomainCivicAid} from '../src/hunger-domains.js';
import {hungerSwarmAction,hungerSwarmTick,hungerSwarmBiomassDemand,restoreHungerSwarm} from '../src/hunger-swarm.js';
import {recordHarvestOutput} from '../src/harvest-provenance.js';
import {departHumanPassengers,arriveHumanPassengers} from '../src/institutions.js';
import {livingPlanetAction,livingPlanetTick,restoreLivingPlanet} from '../src/living-planet.js';
import {recordLifeAccountOutcome} from '../src/life-account.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<Math.max(1e-7,Math.abs(b)*1e-12),`${a} != ${b}`);
const old={earthCensusProfile:EARTH_LEGACY_CENSUS_PROFILE},fresh={earthCensusProfile:EARTH_CENSUS_PROFILE};
test('operational fresh supplies and production are bounded, while legacy stock and industry remain exact',()=>{
 const a=earthSiteOperationalBaseline(fresh,'granary'),b=earthSiteOperationalBaseline(old,'granary');
 assert.deepEqual([a.feedstock,a.regen,a.industry,a.operationalAreaKm2],[180000,12,120,180]);
 assert.deepEqual([b.feedstock,b.regen,b.industry,b.operationalAreaKm2],[24000,1.8,12,50000]);
 for(const id of ['uplands','archipelago','caldera','desert']){assert.ok(earthSiteDefinition({id},fresh).owner);assert.ok(earthSiteDefinition({id},fresh).industry>0);assert.equal(earthSiteDefinition({id},old).owner,null);assert.equal(earthSiteDefinition({id},old).industry,0);}
});
test('contact-ground scars preserve untouched fresh regional habitat; legacy scars retain their old area',()=>{
 for(const profile of [EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE]){
  const s=createGame('hollow',{earthCensusProfile:profile});s.campaign.act=4;const t=s.sites.find(t=>t.id==='granary');t.discovered=true;
  const b=earthSiteOperationalBaseline(s,t.id);s.mobility.stripped[t.id]={consumed:b.feedstock,lostStock:0,yielded:b.feedstock*.8};
  const e=hungerBiosphereEvidence(s,t.id),r=hungerBiosphereView(s).regions.find(r=>r.siteId===t.id);
  assert.equal(e.nativeIntegrity,0,'contact ground is actually destroyed');
  assert.equal(hungerPlanetaryOutcome(s).named.find(x=>x.siteId==='granary').nativeIntegrity,0);
  if(profile===EARTH_CENSUS_PROFILE){assert.equal(r.areaKm2,180);assert.equal(r.regionalAreaKm2,240928);assert.equal(r.nativeAreaLostKm2,72);}
  else {assert.equal(r.areaKm2,50000);assert.equal(r.nativeAreaLostKm2,20000);}
 }
});
test('native relief can carry a scale-appropriate finite package without changing legacy package ceilings',()=>{
 const s=createGame();s.earthCensusProfile=EARTH_CENSUS_PROFILE;s.campaign.act=4;s.elapsed=200;
 const t=s.sites.find(t=>t.id==='granary');Object.assign(t,{owner:'cities',owned:false,health:1,ruined:false,industry:120,population:265000000});
 const p={domainId:'asia',gatewaySiteId:t.id,actorId:'cities',targetActorId:'cities',coalitionId:'human-coalition-1',shipmentId:'human-shipment-1',amount:3000},api={humanCoalitionAllies:()=>true};
 assert.ok(quoteHungerDomainCivicAid(s,p,api).ok);assert.equal(quoteHungerDomainCivicAid(s,{...p,amount:5000},api).ok,false);
 s.earthCensusProfile=EARTH_LEGACY_CENSUS_PROFILE;assert.equal(quoteHungerDomainCivicAid(s,p,api).ok,false);assert.equal(quoteHungerDomainCivicAid(s,{...p,amount:240},api).ok,true);
});

test('operating grounds plus remainders conserve ecology independently from all named residents',()=>{
 for(const profile of [EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE]){
  const s=createGame('hollow',{earthCensusProfile:profile}),definitions=earthSitesForState(s),domains=earthDomainsForState(s);
  for(const [land,total] of [[true,149000000],[false,361000000]]){
   const local=Object.values(definitions).filter(t=>t.terrestrial===land).reduce((n,t)=>n+t.operationalAreaKm2,0);
   near(local+domains.filter(d=>d.terrestrial===land).reduce((n,d)=>n+d.areaKm2,0),total);
  }
  assert.equal(Object.values(definitions).reduce((n,t)=>n+t.population,0)+domains.reduce((n,d)=>n+earthDomainInitialPopulation(s,d.id),0),9200000000);
  const asia=domains.find(d=>d.id==='asia'),local=Object.values(definitions).filter(t=>t.continent==='Asia').reduce((n,t)=>n+t.operationalAreaKm2,0);
  near(asia.areaKm2,asia.continentalAreaKm2-local);
  if(profile===EARTH_CENSUS_PROFILE){assert.equal(definitions.granary.areaKm2-definitions.granary.operationalAreaKm2,240748);assert.ok(asia.areaKm2>asia.continentalAreaKm2-1000);}
 }
});

test('native paid conversion consumes one local stock without damaging the region remainder or its people',()=>{
 const s=createGame(),t=s.sites.find(t=>t.id==='granary');s.campaign.act=4;s.event=null;s.lifeStory.pending=null;s.hungerSovereignty.strategy='conversion';s.discoveries.push('rooting','defense');
 // Prepared local command and bank isolate this material owner; each actual
 // foothold/conversion still pays native cost and consumes allocated elapsed work.
 Object.assign(t,{owned:true,discovered:true,owner:null,health:1,biomass:1000000});Object.assign(t.organs,{feeder:2,cortex:2,nursery:1});
 const population=t.population,domains=structuredClone(s.hungerDomains),initial=t.feedstock,bank=t.biomass,api={attention:()=>100,usedAttention:()=>0,recordHarvestOutput};
 const finish=kind=>{
  const result=hungerSwarmAction(s,`life-hunger-swarm-${kind}`,{siteId:t.id},api);assert.ok(result.ok,result.message);
  const j=s.hungerSwarm.jobs.at(-1),upkeep=hungerSwarmBiomassDemand(s,t),paid=upkeep*j.duration;t.biomass-=paid;s.stats.spent+=paid;s.elapsed+=j.duration;
  hungerSwarmTick(s,{hungerSwarmRates:{[j.id]:{rate:1}},siteRates:{[t.id]:{maintenanceFactor:1,hungerSwarmUpkeep:upkeep}}},j.duration,api);
  assert.equal(j.status,'complete',j.reason);
 };
 finish('foothold');while(t.feedstock>0)finish('convert');
 const r=s.hungerSwarm.territories.find(r=>r.siteId===t.id),e=hungerBiosphereEvidence(s,t.id);
 assert.equal(r.convertedStock,initial);assert.equal(r.converted,1);assert.equal(e.operationalAreaKm2,180);assert.equal(e.alienFraction,1);assert.equal(e.nativeIntegrity,0);
 assert.equal(t.population,population);assert.deepEqual(s.hungerDomains,domains);assert.equal(hungerPlanetaryOutcome(s).harvest,false);
 near(t.biomass,bank+initial*.7-s.hungerSwarm.jobs.reduce((n,j)=>n+j.cost,0)-r.upkeepPaid);
 assert.deepEqual(restoreHungerSwarm(structuredClone(s.hungerSwarm),s),s.hungerSwarm);
});

test('planetary harvest requires true four-fifths local and remote area, while ruin flags cannot qualify',()=>{
 // Prepared receipt boundaries test the outcome predicate, not an earned run.
 const s=createGame();s.campaign.act=4;
 const receipts=(local,remote)=>{
  for(const t of s.sites.filter(t=>earthSiteOperationalBaseline(s,t.id)))s.mobility.stripped[t.id]={consumed:earthSiteOperationalBaseline(s,t.id).feedstock*local,lostStock:0,yielded:0};
  for(const d of earthDomainsForState(s))s.hungerDomains.domains[d.id].consumedArea=d.areaKm2*remote;
 };
 for(const [local,remote,qualifies] of [[.799,.8,false],[.8,.799,false],[.8,.8,true],[1,1,true]]){
  receipts(local,remote);const r=hungerPlanetaryOutcome(s);assert.equal(r.harvest,qualifies,`${local}/${remote}`);assert.ok(r.planetaryNativeLossFraction>=0&&r.planetaryNativeLossFraction<=1);
 }
 receipts(0,0);for(const t of s.sites)t.ruined=true;assert.equal(hungerPlanetaryOutcome(s).harvest,false);
});

test('living civic passengers remain in the ending denominator through actual departure and arrival',()=>{
 const s=createGame();s.campaign.act=4;const source=s.sites.find(t=>t.id==='metropolis'),target=s.sites.find(t=>t.id==='granary');
 const opening=hungerPlanetaryOutcome(s).population,count=40000,transport={id:'test-paid-ship',actorId:'cities',sourceId:source.id,targetId:target.id,capacity:count,status:'preparing',paid:90,departedAt:s.elapsed,arrivalAt:s.elapsed+240,manifestId:null};
 s.campaign.factions.cities.biomass-=transport.paid;s.campaign.factions.cities.spent+=transport.paid;
 const api={humanPassengerTransport:()=>transport,recordLifeAccountOutcome};
 const departed=departHumanPassengers(s,{transportId:transport.id,actorId:'cities',sourceId:source.id,targetId:target.id,count},api);assert.ok(departed.ok,departed.message);
 transport.manifestId=departed.manifestId;transport.status='travelling';let r=hungerPlanetaryOutcome(s);assert.equal(r.population,opening);assert.equal(r.inTransitPopulation,count);assert.equal(r.namedPopulation,opening-count);
 const f={siteRates:{}};for(const t of s.sites.filter(t=>earthSiteOperationalBaseline(s,t.id))){if([source.id,target.id].includes(t.id))continue;s.forces.occupations.push({actorId:'player',siteId:t.id});f.siteRates[t.id]={service:1};}
 const denominator=hungerPlanetaryOutcome(s,{},f);assert.equal(denominator.subjectFraction,denominator.subjectPopulation/opening);
 s.elapsed=transport.arrivalAt;transport.status='arrived';assert.ok(arriveHumanPassengers(s,departed.manifestId,target.id,api).ok);r=hungerPlanetaryOutcome(s);assert.equal(r.population,opening);assert.equal(r.inTransitPopulation,0);assert.equal(r.namedPopulation,opening);
});

test('standing plans snapshot scaled quotes and preserve an older lower spending ceiling',()=>{
 const s=createGame(),t=s.sites.find(t=>t.id==='metropolis');s.campaign.act=4;s.event=null;s.selectedSite=t.id;Object.assign(t,{owned:true,discovered:true,biomass:10000,reserve:0});
 s.campaign.factions.cities.treaty=true;s.campaign.factions.cities.relation=80;s.campaign.factions.cities.biomass=10000;
 s.governance.agreements.push({id:'prepared-local-access',kind:'access',status:'active',participants:['player','cities'],siteIds:[t.id]});
 let tier=17;const api={regionalDevelopmentView:()=>({options:[{id:'reconstruct',regionalTier:tier,playerCost:180*tier,partnerCost:80*tier,disabledReason:''}]}),command:()=>{throw new Error('An expired lower allowance cannot fund a higher quote.');}};
 assert.ok(livingPlanetAction(s,'life-planet-plan',{siteId:t.id,projectId:'reconstruct',maxStarts:3},api).ok);
 const plan=s.livingPlanet.settlements[t.id].standingPlan;assert.equal(plan.regionalTier,17);assert.equal(plan.playerBudget,9180);assert.equal(plan.civicBudget,4080);
 assert.deepEqual(restoreLivingPlanet(structuredClone(s.livingPlanet),s),s.livingPlanet);
 for(const value of [0,449,1.5,undefined]){const raw=structuredClone(s.livingPlanet);if(value===undefined)delete raw.settlements[t.id].standingPlan.regionalTier;else raw.settlements[t.id].standingPlan.regionalTier=value;assert.throws(()=>restoreLivingPlanet(raw,s));}
 // A historical, unscaled permission retains its authorized budget even when
 // the current native quote is larger. Its missing tier is not retroactive consent.
 delete plan.regionalTier;plan.maxStarts=1;plan.playerBudget=180;plan.civicBudget=80;
 assert.deepEqual(restoreLivingPlanet(structuredClone(s.livingPlanet),s),s.livingPlanet);
 s.elapsed+=60;livingPlanetTick(s,{},60,api);assert.match(plan.lastReason,/ceiling/);assert.deepEqual(plan.receiptIds,[]);
});
