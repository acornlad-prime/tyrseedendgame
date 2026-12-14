import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame} from '../src/engine.js';
import {addGroup,groupTotals} from '../src/forces.js';
import {restoreMicrobialOrigin} from '../src/microbial-origin.js';
import {EARTH_DOMAINS} from '../src/earth-setting.js';
import {hungerDomainsAction,hungerDomainsTick,hungerDomainsBiomassDemand,hungerDomainsEconomy,hungerDomainsWork,hungerDomainsTransportQuote,hungerDomainsTransportHeldMaterial,hungerDomainsHeldMaterial,restoreHungerDomains,HUNGER_DOMAIN_ECONOMY as C,hungerDomainStockDensity,hungerDomainsQuote,hungerDomainsPhysicalCoverage} from '../src/hunger-domains.js';
// Authored adult/gateway/bank fixture, not an earned campaign. Its three real
// colossi stay below the native form cap and are debited from that finite bank.
const api={frontierSpaceReason:()=>''},near=(a,b)=>assert.ok(Math.abs(a-b)<=Math.max(1e-5,Math.abs(b)*1e-10),`${a} != ${b}`),at=(s,id)=>s.sites.find(t=>t.id===id);
function setup(){const s=createGame();s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.event=null;s.selectedSite='foundry';s.microbialOrigin=restoreMicrobialOrigin(undefined,s,true);const t=at(s,'foundry');Object.assign(t,{owned:true,discovered:true,ruined:false,health:1,biomass:1e8,administration:'rule'});const g=addGroup(s,{formId:'colossus',siteId:t.id,capital:Array(3).fill(450),biomass:1000});t.biomass-=2350;s.stats.spent+=1350;s.creatures=groupTotals(s);return {s,t,g};}
function start(s,g,areaKm2=.1){const r=hungerDomainsAction(s,'life-hunger-domain-start',{domainId:'europe',mode:'harvest',siteId:'foundry',groupIds:[g.id],areaKm2,confirm:true},api);assert.ok(r.ok,r.message);return s.hungerDomains.jobs.at(-1);}
function tick(s,seconds=1,power=true){for(let i=0;i<seconds;i++){s.elapsed++;const siteRates=Object.fromEntries(s.sites.map(t=>{const upkeep=power?hungerDomainsBiomassDemand(s,t):0;t.biomass-=upkeep;return [t.id,{hungerDomainsUpkeep:upkeep,maintenanceFactor:power?1:0,service:power?1:0}];}));hungerDomainsTick(s,{siteRates,hungerDomainsRates:Object.fromEntries(hungerDomainsWork(s).map(j=>[j.id,{rate:power?1:0}]))},1,api);}}
function reach(s,j,status){for(let i=0;i<6000&&j.status!==status;i++)tick(s);assert.equal(j.status,status,j.reason);}
function round(s){assert.deepEqual(restoreHungerDomains(structuredClone(s.hungerDomains),s),s.hungerDomains);assert.deepEqual(restoreGame(structuredClone(s)).hungerDomains,s.hungerDomains);}
function drain(s,j){const t=at(s,j.siteId),fuel=j.remoteFuel;while(j.remoteFuel>1e-8)tick(s,Math.min(1000,Math.ceil(j.remoteFuel/Math.max(.001,j.frontCapital*C.fuelPerKgSecond))));assert.ok(fuel>0);assert.equal(j.effective,false);assert.equal(hungerDomainsEconomy(s,j).fieldEnergyFromFuel,0);assert.ok(t.biomass>120);}

test('new lives own a finite authored stock; current save restores and old budget migration creates no matter',()=>{
 const s=createGame();assert.deepEqual(restoreGame(structuredClone(s)),s);assert.equal(hungerDomainStockDensity(s),2000000);
 for(const d of EARTH_DOMAINS)near(s.hungerDomains.domains[d.id].initialStock,d.areaKm2*d.nativeFraction*2000000);
 const raw=structuredClone(s.hungerDomains);raw.version=4;delete raw.stockProfile;delete raw.transports;for(const r of Object.values(raw.domains)){r.stock/=2000;r.initialStock/=2000;}
 const old=restoreHungerDomains(raw,s);assert.equal(old.stockProfile,'compressed-v040');assert.deepEqual(old.domains,raw.domains);assert.equal(hungerDomainStockDensity({hungerDomains:old}),1000);
});
test('field kg processing, energy and maintenance scale with actual mass, not a fractional 240-second reward',()=>{
 const {s,g}=setup(),j=start(s,g);reach(s,j,'working');const before=j.materialConsumed,e=hungerDomainsEconomy(s,j),oldMass=j.frontCapital;tick(s);assert.ok(j.materialConsumed>before);assert.ok(j.materialConsumed-before<=e.processingKgPerSecond+1e-6);assert.equal(j.durations.working,j.targetArea*EARTH_DOMAINS.find(d=>d.id==='europe').nativeFraction*2000000);
 assert.equal(hungerDomainsWork(s).find(w=>w.id===j.id).energy,j.energy,'Gateway pays bounded coordination; field work uses paid remote fuel');assert.ok(e.fieldEnergyFromFuel>=e.fieldEnergy);
 assert.equal(j.allocationId,'balanced');near(hungerDomainsEconomy(s,j).digestionKg,j.frontCapital*.5);near(hungerDomainsEconomy(s,j).processingKgPerSecond/j.frontCapital,C.processingPerKgSecond*.5);near(hungerDomainsEconomy(s,j).tissueEquivalentKm2,j.frontCapital/500000);assert.ok(j.frontCapital>oldMass);
 const doubled={...j,frontCapital:j.frontCapital*2};near(hungerDomainsEconomy(s,doubled).processingKgPerSecond,2*hungerDomainsEconomy(s,j).processingKgPerSecond);near(hungerDomainsEconomy(s,doubled).gatewayUpkeep-.03,2*(hungerDomainsEconomy(s,j).gatewayUpkeep-.03));near(hungerDomainsEconomy(s,doubled).energy-j.energy,2*(hungerDomainsEconomy(s,j).energy-j.energy));
 const stock=s.hungerDomains.domains.europe.stock,processed=j.materialConsumed;tick(s,30,false);near(j.materialConsumed,processed);near(s.hungerDomains.domains.europe.stock,stock);round(s);
});
test('finite substrate and retained mass reconcile; affected terrain is never the living tissue area',()=>{
 const {s,g}=setup(),j=start(s,g);reach(s,j,'completed');tick(s);const d=s.hungerDomains.domains.europe;
 near(d.initialStock-d.stock,j.materialConsumed);near(j.frontCapital-j.seed,j.materialConsumed*.4);near(j.cargoDelivered,j.materialConsumed*.2);near(j.materialWaste,j.materialConsumed*.2);near(j.remoteFuel+j.fuelSpent-j.initialFuel,j.materialConsumed*.2);
 assert.notEqual(hungerDomainsEconomy(s,j).tissueEquivalentKm2,j.affectedArea);const stock=d.stock;tick(s,300);near(d.stock,stock,'A finished tract never produces passive repeat harvest');round(s);
});
test('real paid fuel moves through a bounded powered route and cannot arrive or be duplicated early',()=>{
 const {s,g,t}=setup(),j=start(s,g);reach(s,j,'completed');drain(s,j);round(s);const q=hungerDomainsTransportQuote(s,{id:j.id,amount:100},api);assert.ok(q.ok,q.message);const bank=t.biomass,fuel=j.remoteFuel;
 assert.ok(hungerDomainsAction(s,'life-hunger-domain-refuel',{id:j.id,amount:100},api).ok);near(t.biomass,bank-q.cost);near(j.remoteFuel,fuel);near(hungerDomainsTransportHeldMaterial(s),100);const r=s.hungerDomains.transports[0];assert.equal(hungerDomainsAction(s,'life-hunger-domain-refuel',{id:j.id,amount:100},api).ok,false);round(s);
 tick(s,30,false);assert.equal(r.progress,0);assert.equal(j.remoteFuel,0);tick(s,1);assert.equal(r.status,'travelling');assert.equal(j.remoteFuel,0);round(s);
 for(let i=0;i<2000&&r.status==='travelling';i++)tick(s);assert.equal(r.status,'delivered');near(j.remoteFuel,100);assert.equal(hungerDomainsTransportHeldMaterial(s),0);round(s);tick(s);assert.ok(j.effective);const unchanged=structuredClone(s.hungerDomains);hungerDomainsTick(s,{},10,api);assert.deepEqual(s.hungerDomains,unchanged);
});
test('retraction recovers only surviving paid mass after freight and real travel, without restoring terrain',()=>{
 const {s,g,t}=setup(),j=start(s,g);reach(s,j,'completed');tick(s);const initial=s.hungerDomains.domains.europe.stock,area=j.affectedArea,capital=j.frontCapital,fuel=j.remoteFuel,bank=t.biomass,q=hungerDomainsTransportQuote(s,{id:j.id,kind:'retract'},api);assert.ok(q.ok,q.message);
 assert.ok(hungerDomainsAction(s,'life-hunger-domain-retract',{id:j.id},api).ok);const r=s.hungerDomains.transports[0];assert.equal(j.status,'retracted');assert.equal(j.frontCapital,0);assert.equal(j.remoteFuel,0);near(t.biomass,bank);near(r.amount+r.waste,capital+fuel);near(hungerDomainsHeldMaterial(s),r.amount);round(s);
 for(let i=0;i<2000&&r.status==='travelling';i++)tick(s);assert.equal(r.status,'delivered');near(t.biomass,bank+r.amount);near(j.affectedArea,area);near(s.hungerDomains.domains.europe.stock,initial);assert.equal(hungerDomainsAction(s,'life-hunger-domain-retract',{id:j.id},api).ok,false);round(s);
 for(const mutate of [x=>x.transports[0].amount++,x=>x.transports[0].frontKg++,x=>x.jobs[0].frontCapital++]){const raw=structuredClone(s.hungerDomains);mutate(raw);assert.throws(()=>restoreHungerDomains(raw,s));}
});
test('losing the physical gateway destroys an in-transit recovery instead of teleporting it home',()=>{
 const {s,g,t}=setup(),j=start(s,g);reach(s,j,'completed');assert.ok(hungerDomainsAction(s,'life-hunger-domain-retract',{id:j.id},api).ok);const bank=t.biomass,r=s.hungerDomains.transports[0];t.health=0;tick(s);assert.equal(r.status,'lost');near(t.biomass,bank);assert.equal(hungerDomainsTransportHeldMaterial(s),0);round(s);
});

test('withdrawing before planting physically returns the unestablished paid seed and fuel exactly once',()=>{
 const {s,g,t}=setup(),j=start(s,g),bank=t.biomass;assert.ok(hungerDomainsAction(s,'life-hunger-domain-return',{id:j.id},api).ok);reach(s,j,'returned');near(j.seedRefunded,j.seed);near(j.fuelRefunded,j.initialFuel);assert.equal(j.frontCapital,0);assert.equal(j.remoteFuel,0);assert.equal(j.materialConsumed,0);assert.ok(t.biomass>bank);near(hungerDomainsHeldMaterial(s),0);round(s);
 const raw=structuredClone(s.hungerDomains);raw.jobs[0].fuelRefunded++;assert.throws(()=>restoreHungerDomains(raw,s));
});

test('dense field footprint reuses actual retained tissue inside its tract and demands fresh supplied-body proof',()=>{
 const {s,g,t}=setup(),j=start(s,g);reach(s,j,'completed');tick(s,121);
 const forecast=()=>({siteRates:{[t.id]:{maintenanceFactor:1,service:1,hungerDomainsUpkeep:hungerDomainsBiomassDemand(s,t)}}});
 const before=structuredClone(s),proof=hungerDomainsPhysicalCoverage(s,api,forecast());near(proof.areaKm2,Math.min(j.affectedArea,j.frontCapital/500000));assert.ok(proof.areaKm2<=j.affectedArea);near(proof.capitalKg,j.frontCapital);assert.deepEqual(s,before);round(s);
 const missed=hungerDomainsPhysicalCoverage(s,api,{siteRates:{[t.id]:{maintenanceFactor:1,service:1,hungerDomainsUpkeep:0}}});assert.equal(missed.areaKm2,0);
 t.administration='access';assert.equal(hungerDomainsPhysicalCoverage(s,api,forecast()).areaKm2,0,'Lost actual command rights overrides cached effective flags');t.administration='rule';
 const oldProfile=j.balanceProfile;j.balanceProfile='predatory-v040';assert.equal(hungerDomainsPhysicalCoverage(s,api,forecast()).areaKm2,0,'Legacy sparse reach is not promoted to dense footprint');j.balanceProfile=oldProfile;
 const mass=j.frontCapital;j.frontCapital*=2;assert.equal(hungerDomainsPhysicalCoverage(s,api,forecast()).areaKm2,0,'Forged anatomy flags do not establish paid physical mass');j.frontCapital=mass;
 assert.ok(hungerDomainsAction(s,'life-hunger-domain-retract',{id:j.id},api).ok);assert.equal(hungerDomainsPhysicalCoverage(s,api,forecast()).areaKm2,0);round(s);
 const sparse=setup();sparse.s.hungerDomains.stockProfile='compressed-v040';for(const r of Object.values(sparse.s.hungerDomains.domains)){r.initialStock/=2000;r.stock/=2000;}const small=start(sparse.s,sparse.g);reach(sparse.s,small,'completed');tick(sparse.s,121);const sf={siteRates:{foundry:{maintenanceFactor:1,service:1,hungerDomainsUpkeep:hungerDomainsBiomassDemand(sparse.s,sparse.t)}}},sp=hungerDomainsPhysicalCoverage(sparse.s,api,sf);near(sp.areaKm2,small.frontCapital/500000);assert.ok(sp.areaKm2<small.affectedArea/100,'Compressed-stock life does not get free dense coverage');round(sparse.s);
 const other=setup();assert.ok(hungerDomainsAction(other.s,'life-hunger-domain-start',{domainId:'europe',mode:'convert',siteId:'foundry',groupIds:[other.g.id],areaKm2:.1,confirm:true},api).ok);const converted=other.s.hungerDomains.jobs[0];reach(other.s,converted,'completed');tick(other.s,121);const f={siteRates:{foundry:{maintenanceFactor:1,service:1,hungerDomainsUpkeep:hungerDomainsBiomassDemand(other.s,other.t)}}};const dense=hungerDomainsPhysicalCoverage(other.s,api,f);near(dense.areaKm2,converted.affectedArea);assert.ok(converted.frontCapital/500000>dense.areaKm2,'Excess mass is thickness, not extra geography');round(other.s);
});

test('dispatch quote protects proportional pre-return support instead of pricing only the tiny seed fee',()=>{
 const {s,g,t}=setup(),p={domainId:'europe',mode:'harvest',siteId:t.id,groupIds:[g.id],areaKm2:.1},q=hungerDomainsQuote(s,p,api);assert.ok(q.ok,q.message);assert.ok(q.fieldSupportEstimate>0);assert.ok(q.maintenanceReserve>=120+q.fieldSupportEstimate);
 t.biomass=q.cost+120;const before=structuredClone(s);assert.equal(hungerDomainsQuote(s,p,api).ok,false);assert.match(hungerDomainsQuote(s,p,api).message,/field support before cargo returns/);assert.deepEqual(s,before);
 t.biomass=1e8;const j=start(s,g);reach(s,j,'completed');tick(s);const small=hungerDomainsQuote(s,p,api),large=hungerDomainsQuote(s,{...p,areaKm2:.5},api);assert.ok(small.ok&&large.ok);assert.ok(large.fieldSupportEstimate>small.fieldSupportEstimate);assert.ok(large.maintenanceReserve>small.maintenanceReserve);round(s);
});
