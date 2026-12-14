import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {addGroup} from '../src/forces.js';
import {EARTH_DOMAINS,EARTH_SITES} from '../src/earth-setting.js';
import {SITES as BASIN_SITES} from '../src/content.js';
import {WORLD_SITES} from '../src/world-content.js';
import {createHungerBiosphere} from '../src/hunger-biosphere.js';
import {createHungerDomains,hungerDomainsAction,hungerDomainsTick,hungerDomainsBiomassDemand,hungerDomainsView,restoreHungerDomains,hungerDomainsQualification,hungerDomainsHeldMaterial,hungerDomainsSpaceReserved,HUNGER_DOMAIN_ECONOMY} from '../src/hunger-domains.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),near=(a,b)=>assert.ok(Math.abs(a-b)<Math.max(1e-5,Math.abs(b)*1e-10),`${a} != ${b}`);
const api={frontierSpaceReason:()=>''};
function setup(siteId='foundry'){
 const s=createGame();s.campaign.act=4;s.discoveries.push('planetary_metabolism','language');s.event=null;s.selectedSite=siteId;
 const t=at(s,siteId);Object.assign(t,{owned:true,discovered:true,ruined:false,health:1,biomass:100000,administration:'rule'});
 s.hungerBiosphere=createHungerBiosphere(s);s.hungerDomains=createHungerDomains(s);
 const g=addGroup(s,{formId:'warden',siteId,capital:Array(80).fill(40),biomass:1000});
 return {s,t,g};
}
function start(s,g,mode='harvest',extra={},a=api){return hungerDomainsAction(s,'life-hunger-domain-start',{domainId:'europe',mode,siteId:s.selectedSite,groupIds:[g.id],confirm:true,...extra},a);}
function tick(s,dt=1,power=true,a=api){
 s.elapsed+=dt;const siteRates=Object.fromEntries(s.sites.map(t=>{const upkeep=power?hungerDomainsBiomassDemand(s,t):0;t.biomass-=upkeep*dt;return[t.id,{hungerDomainsUpkeep:upkeep,maintenanceFactor:power?1:0,service:power?1:0}];}));
 const f={siteRates,hungerDomainsRates:Object.fromEntries(s.hungerDomains.jobs.map(j=>[j.id,{rate:power?1:0}]))};hungerDomainsTick(s,f,dt,a);return f;
}
function reach(s,status,a=api){for(let i=0;i<30000&&s.hungerDomains.jobs.at(-1).status!==status;i++)tick(s,1,true,a);assert.equal(s.hungerDomains.jobs.at(-1).status,status,s.hungerDomains.jobs.at(-1).reason);}
function roundTrip(s){assert.deepEqual(restoreHungerDomains(structuredClone(s.hungerDomains),s),s.hungerDomains);}
test('initial scenario remainder excludes every named terrestrial population exactly once',()=>{
 const {s}=setup();for(const d of EARTH_DOMAINS){const initial=WORLD_SITES.filter(t=>EARTH_SITES[t.id]?.continent===d.continent&&EARTH_SITES[t.id].terrestrial).reduce((n,t)=>n+t.population,0)+BASIN_SITES.filter(t=>EARTH_SITES[t.id]?.continent===d.continent).reduce((n,t)=>n+(t.population||0),0);assert.equal(s.hungerDomains.domains[d.id].initialPopulation,Math.max(0,d.scenarioPopulation-initial));}
 const before=structuredClone(s);hungerDomainsView(s,api);assert.deepEqual(s,before);roundTrip(s);assert.equal(hungerDomainsQualification(s).planetaryHarvest,false);
});
test('no tiny gateway grants continental force, transport, unpaid mass or giant initial area',()=>{
 const {s,g,t}=setup();const before=t.biomass;assert.equal(start(s,g,'harvest',{fraction:.1}).ok,false);assert.equal(start(s,g,'harvest',{groupIds:[]}).ok,false);assert.equal(t.biomass,before);assert.equal(start(s,g,'harvest',{confirm:false}).ok,false);
 assert.ok(start(s,g).ok);const j=s.hungerDomains.jobs[0];near(j.targetArea,.1);near(t.biomass,before-j.cost);assert.equal(j.affectedArea,0);assert.ok(s.forces.reservations.some(r=>r.id===j.reservationId));assert.equal(s.hungerDomains.domains.europe.stock,s.hungerDomains.domains.europe.initialStock);roundTrip(s);
});
test('survey then supplied foothold then finite destructive front then real return',()=>{
 const {s,g,t}=setup(),population=t.population;assert.ok(start(s,g).ok);const j=s.hungerDomains.jobs[0],bank=t.biomass;
 tick(s,90);assert.equal(j.status,'foothold');assert.ok(s.hungerDomains.domains.europe.surveyedAt!==null);assert.equal(j.affectedArea,0);
 tick(s,100,false);assert.equal(j.footholdProgress,0);reach(s,'working');assert.equal(j.frontCapital,j.seed);assert.equal(j.cargoDelivered,0);
 tick(s,100);assert.ok(j.affectedArea>0&&j.affectedArea<.1);assert.ok(j.cargo>0);assert.ok(t.biomass<=bank);assert.equal(t.population,population);roundTrip(s);
 reach(s,'returning');assert.equal(j.cargoDelivered,0);assert.equal(s.forces.reservations.length,1);const held=hungerDomainsHeldMaterial(s);assert.ok(held>j.cargo);
 reach(s,'completed');near(j.affectedArea,.1);assert.ok(j.cargoDelivered>0);assert.equal(j.cargo,0);assert.equal(s.forces.reservations.length,0);near(j.materialConsumed+j.initialFuel,j.convertedCapital+j.frontCapital-j.seed+j.cargoDelivered+j.materialWaste+j.remoteFuel+j.fuelSpent);roundTrip(s);
 assert.equal(hungerDomainsQualification(s).planetaryHarvest,false);
});
test('paid growing field network unlocks larger but still bounded geography and finite matter',()=>{
 const {s,g}=setup();start(s,g,'convert');reach(s,'completed');tick(s,2);const first=s.hungerDomains.jobs[0];assert.ok(first.effective);assert.ok(first.frontCapital>first.seed);assert.equal(first.cargoDelivered,0);
 const v=hungerDomainsView(s,api).domains.find(d=>d.id==='europe');const next=v.offers.find(m=>m.id==='convert');assert.ok(next.targetArea>.1&&next.targetArea<100);assert.equal(next.disabledReason,'');assert.ok(start(s,g,'convert',{areaKm2:next.targetArea}).ok);assert.equal(s.hungerDomains.jobs[1].affectedArea,0);roundTrip(s);
});
test('losing source or actual reserved group loses remote cargo without teleporting refunds',()=>{
 const {s,g,t}=setup();start(s,g);reach(s,'working');tick(s,60);const j=s.hungerDomains.jobs[0],cargo=j.cargo,bank=t.biomass,area=j.affectedArea;
 s.forces.groups=s.forces.groups.filter(x=>x.id!==g.id);tick(s);assert.equal(j.status,'lost');near(j.cargoLost,cargo);assert.equal(j.cargoDelivered,0);assert.ok(t.biomass<=bank);near(j.affectedArea,area);assert.equal(s.forces.reservations.length,0);roundTrip(s);
 const x=setup();start(x.s,x.g);x.t.owned=false;tick(x.s);assert.equal(x.s.hungerDomains.jobs[0].status,'lost');assert.equal(x.s.hungerDomains.jobs[0].suppliesRefunded,0);roundTrip(x.s);
});
test('return is paid and releases only same gateway cargo, duplicate ticks cannot double count',()=>{
 const {s,g}=setup();start(s,g);reach(s,'working');tick(s,50);const j=s.hungerDomains.jobs[0],area=j.affectedArea;assert.ok(hungerDomainsAction(s,'life-hunger-domain-return',{id:j.id},api).ok);reach(s,'returned');near(j.affectedArea,area);assert.ok(j.suppliesRefunded>0);const before=structuredClone(s);hungerDomainsTick(s,{},1000,api);assert.deepEqual(s,before);roundTrip(s);
});
test('tribute preserves people and habitat, draws a finite civic reserve and needs ongoing administration',()=>{
 const {s,g}=setup();const initial=s.hungerDomains.domains.europe.population;start(s,g,'tribute');reach(s,'completed');tick(s,121);const j=s.hungerDomains.jobs[0],r=s.hungerDomains.domains.europe;assert.equal(r.population,initial);assert.equal(r.residentsLost,0);assert.equal(r.consumedArea+r.convertedArea,0);assert.equal(r.stock,r.initialStock);assert.ok(j.tributeTaken>0);near(j.cargoDelivered,j.tributeTaken*.5);near(r.initialCivicReserve-r.civicReserve,j.tributeTaken);assert.ok(j.effective);tick(s,1,false);assert.equal(j.effective,false);roundTrip(s);
});
test('stewardship requires proven gateway service, envoy and independent access, then preserves society',()=>{
 const {s,g,t}=setup();assert.equal(start(s,g,'steward').ok,false);t.administration='access';s.campaign.factions.combine.treaty=true;s.governance.agreements.push({id:'test-access',kind:'access',status:'active',participants:['player','combine'],siteIds:[t.id]});
 s.hungerServices={jobs:[{siteId:t.id,status:'active',serviceSeconds:120,processed:50,released:0}]};const envoy=addGroup(s,{formId:'envoy',siteId:t.id,capital:[50],biomass:100});assert.ok(start(s,envoy,'steward').ok);reach(s,'completed');tick(s,121);const j=s.hungerDomains.jobs[0];assert.ok(j.agreementAt!==null);assert.ok(j.effective);assert.equal(j.residentsLost,0);assert.equal(j.materialConsumed,0);assert.ok(j.civicContribution>0);near(j.cargoDelivered,j.civicContribution*.5);roundTrip(s);
 s.hungerServices.jobs[0].status='suspended';tick(s);assert.equal(j.effective,false);
});
test('sea and Antarctica never open from an abstract neighbor link, maintained native passage is sufficient',()=>{
 const {s,g}=setup('coast');assert.equal(start(s,g,'convert',{domainId:'ocean'}).ok,false);
 const seaApi={...api,hungerMarineAccess:()=>({passage:true})};assert.ok(start(s,g,'convert',{domainId:'ocean'},seaApi).ok);tick(s,90,true,seaApi);assert.equal(s.hungerDomains.jobs[0].status,'survey');reach(s,'foothold',seaApi);tick(s,1,true,api);assert.equal(s.hungerDomains.jobs[0].footholdProgress,0);
 const x=setup('desert');assert.equal(start(x.s,x.g,'convert',{domainId:'antarctica'}).ok,false);assert.ok(start(x.s,x.g,'convert',{domainId:'antarctica'},seaApi).ok);
});
test('save checks reject forged areas, output, population, front capital and missing physical reservations',()=>{
 const {s,g}=setup();start(s,g);reach(s,'working');tick(s,10);roundTrip(s);
 for(const change of [r=>r.jobs[0].cargo+=100,r=>r.jobs[0].affectedArea+=1,r=>r.domains.europe.population++,r=>r.jobs[0].frontCapital+=100,r=>r.jobs[0].remoteFuel+=100,r=>r.jobs[0].groupIds=['g9999']]){const raw=structuredClone(s.hungerDomains);change(raw);assert.throws(()=>restoreHungerDomains(raw,s));}
 assert.equal(restoreHungerDomains(null,s,true).jobs.length,0);
});
test('local resistance injures real military bodies, and a pure sovereignty guard spends nothing',()=>{
 const {s,g,t}=setup();g.capital=Array(7).fill(40);const before=structuredClone(s),denied={...api,hungerDomainSovereigntyReason:()=> 'A protected undertaking forbids this campaign.'};assert.equal(start(s,g,'harvest',{},denied).ok,false);assert.deepEqual(s,before);
 assert.ok(start(s,g).ok);reach(s,'working');tick(s,180);const j=s.hungerDomains.jobs[0];assert.ok(j.bodyLoss>0||g.readiness<1);assert.ok(g.capital.reduce((a,b)=>a+b,0)<=j.initialCapital);assert.ok(s.stats.lost>=j.bodyLoss);roundTrip(s);
 const progress=j.phaseProgress;tick(s,1,true,denied);near(j.phaseProgress,progress);assert.match(j.reason,/protected/);
});
test('tiny partial return frees only its unresolved remainder, never permits double harvesting resolved tracts',()=>{
 const {s,g}=setup();start(s,g);reach(s,'working');tick(s,20);const j=s.hungerDomains.jobs[0];hungerDomainsAction(s,'life-hunger-domain-return',{id:j.id},api);reach(s,'returned');tick(s);const r=s.hungerDomains.domains.europe;
 assert.ok(start(s,g,'convert',{areaKm2:.1}).ok);assert.ok(s.hungerDomains.jobs[1].targetArea===.1||Math.abs(s.hungerDomains.jobs[1].targetArea-.1)<1e-8);near(r.consumedArea,j.affectedArea);roundTrip(s);
});
test('successive fronts grow materially, with bounded real-area expansion instead of continent-sized entry rewards',()=>{
 const {s,g}=setup();const areas=[];
 for(let i=0;i<3;i++){const o=hungerDomainsView(s,api).domains.find(d=>d.id==='europe').offers.find(o=>o.id==='convert');areas.push(o.targetArea);assert.ok(start(s,g,'convert',{fraction:o.fraction}).ok,o.disabledReason);reach(s,'completed');tick(s);roundTrip(s);}
 assert.ok(areas[0]<=.1+1e-8);assert.ok(areas[1]>areas[0]&&areas[2]>areas[1]);assert.ok(areas[2]<EARTH_DOMAINS.find(d=>d.id==='europe').areaKm2*.01);
 const r=s.hungerDomains.domains.europe;near(r.initialStock-r.stock,s.hungerDomains.jobs.reduce((n,j)=>n+j.materialConsumed,0));assert.ok(r.frontCapital>10000);assert.equal(hungerDomainsQualification(s).planetaryHarvest,false);
});
test('a broken public service suspends stewardship but does not prohibit the physically supported return',()=>{
 const {s,t}=setup();t.administration='access';s.campaign.factions.combine.treaty=true;s.governance.agreements.push({id:'test-access',kind:'access',status:'active',participants:['player','combine'],siteIds:[t.id]});s.hungerServices={jobs:[{siteId:t.id,status:'active',serviceSeconds:120,processed:50,released:0}]};const g=addGroup(s,{formId:'envoy',siteId:t.id,capital:[50],biomass:100});start(s,g,'steward');reach(s,'working');tick(s,20);s.hungerServices.jobs[0].status='suspended';tick(s);const j=s.hungerDomains.jobs[0];assert.ok(hungerDomainsAction(s,'life-hunger-domain-return',{id:j.id},api).ok);reach(s,'returned');assert.equal(j.effective,false);roundTrip(s);
});

test('successive field batches reuse one real gateway terminal per domain',()=>{
 const {s,g}=setup();start(s,g);reach(s,'completed');tick(s);assert.equal(hungerDomainsSpaceReserved(s,'foundry'),8);
 const quote={...api,frontierSpaceReason:(state,t,extra)=>extra>0?'No additional terrain.':''};assert.ok(start(s,g,'convert',{areaKm2:.1},quote).ok);assert.equal(hungerDomainsSpaceReserved(s,'foundry'),8);
});
test('sparse Antarctic inaugural fronts carry paid initial fuel, and old ledgers migrate without invented matter',()=>{
 const {s,g}=setup('desert'),sea={...api,hungerMarineAccess:()=>({passage:true})};assert.ok(start(s,g,'convert',{domainId:'antarctica'},sea).ok);const j=s.hungerDomains.jobs[0];assert.ok(j.initialFuel>0);near(j.remoteFuel,j.initialFuel);
 const raw=structuredClone(s.hungerDomains);raw.version=1;delete raw.stockProfile;delete raw.transports;
 for(const d of Object.values(raw.domains)){d.initialStock/=2000;d.stock/=2000;}
 const legacy=raw.jobs[0];legacy.seed=180+legacy.targetArea*.003;legacy.provision=150+legacy.targetArea*.00035;legacy.supplies=legacy.provision;legacy.cost=legacy.seed+legacy.provision;legacy.remoteFuel=0;legacy.transportCapacity=Math.max(1,(legacy.supportFrontAtStart+legacy.seed)*.02);legacy.upkeep=.03+Math.log2(1+legacy.targetArea)*.008;legacy.durations.working=240+legacy.fraction*2400;legacy.durations.returning=90;delete legacy.initialFuel;delete legacy.balanceProfile;delete legacy.seedRefunded;delete legacy.fuelRefunded;
 const old=restoreHungerDomains(raw,s);assert.equal(old.version,5);assert.equal(old.stockProfile,'compressed-v040');assert.equal(old.jobs[0].balanceProfile,'legacy');assert.equal(old.jobs[0].initialFuel,0);assert.equal(old.jobs[0].remoteFuel,0);assert.deepEqual(old.transports,[]);
 reach(s,'completed',sea);tick(s,121,true,sea);assert.ok(j.effective);assert.ok(hungerDomainsView(s,sea).domains.find(d=>d.id==='antarctica').offers.find(o=>o.id==='convert').targetArea>.1);roundTrip(s);
});

test('a positive sub-tolerance final work quantum completes instead of inventing a protected-stock block',()=>{
 const {s,g}=setup('shield');
 assert.ok(start(s,g,'convert',{domainId:'north_america'}).ok);const j=s.hungerDomains.jobs[0];reach(s,'working');
 // Allocated work is still processed by the native owner, with the same paid
 // supply pack and real area receipts. Fractional allocation approaches the
 // final interval from above the phase-completion tolerance.
 for(let i=0;i<10000&&j.status==='working';i++){
  const dt=1;s.elapsed+=dt;const upkeep=hungerDomainsBiomassDemand(s,at(s,j.siteId));at(s,j.siteId).biomass-=upkeep*dt;
  hungerDomainsTick(s,{siteRates:{[j.siteId]:{hungerDomainsUpkeep:upkeep,maintenanceFactor:1,service:1}},hungerDomainsRates:{[j.id]:{rate:.5}}},dt,api);
 }
 assert.equal(j.status,'returning',j.reason);assert.ok(s.hungerDomains.domains.north_america.stock>0);
 near(j.affectedArea,j.targetArea);reach(s,'completed');roundTrip(s);
});


test('new destructive capacity and costs scale with real field reach while legacy profile cannot be smuggled',()=>{
 const {s,g}=setup();assert.ok(start(s,g).ok);const j=s.hungerDomains.jobs[0];assert.equal(j.balanceProfile,'mass-front-v042');near(j.seed,180+j.targetArea*1.5);near(j.provision,150+j.targetArea*.5);
 const raw=structuredClone(s.hungerDomains);raw.version=3;assert.throws(()=>restoreHungerDomains(raw,s),/future balance profile/);
 reach(s,'completed');tick(s);const offer=hungerDomainsView(s,api).domains.find(d=>d.id==='europe').offers.find(o=>o.id==='harvest');near(offer.targetArea,j.frontCapital/HUNGER_DOMAIN_ECONOMY.frontierSupportKgPerKm2);assert.ok(offer.targetArea<5);
});
