import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame} from '../src/engine.js';
import {addGroup,groupTotals} from '../src/forces.js';
import {restoreMicrobialOrigin} from '../src/microbial-origin.js';
import {hungerDomainsAction,hungerDomainsGatewayOccupationReason,hungerDomainsTick,hungerDomainsBiomassDemand,hungerDomainsCurrentUpkeep,hungerDomainsWork,hungerDomainsView,hungerDomainsPhysicalCoverage,hungerDomainsReturnQuote,hungerDomainsTransportQuote,hungerDomainsHeldMaterial,restoreHungerDomains,hungerDomainsEconomy,hungerDomainsAllocationQuote,hungerDomainsQuote,HUNGER_DOMAIN_ALLOCATION_PROFILE,HUNGER_DOMAIN_ECONOMY as C} from '../src/hunger-domains.js';
import {hungerDomainsPanel} from '../src/hunger-domains-ui.js';

// Authored, finite gateway/force fixture. These focused native .25-second domain
// steps prove recovery accounting, not earned full-campaign pacing or free power.
const api={frontierSpaceReason:()=>''},near=(a,b)=>assert.ok(Math.abs(a-b)<=Math.max(1e-5,Math.abs(b)*1e-10),`${a} != ${b}`);
function setup({siteId='foundry',domainId='europe',mode='harvest',extraApi={},roles=[],start=true}={}){
 const s=createGame();s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.event=null;s.selectedSite=siteId;s.microbialOrigin=restoreMicrobialOrigin(undefined,s,true);
 const t=s.sites.find(t=>t.id===siteId);Object.assign(t,{owned:true,discovered:true,ruined:false,health:1,biomass:100000,administration:'rule'});
 const g=addGroup(s,{formId:'colossus',siteId,capital:Array(3).fill(450),biomass:1000});t.biomass-=2350;s.stats.spent+=1350;s.creatures=groupTotals(s);
 const extraGroups=roles.map(formId=>addGroup(s,{formId,siteId,capital:[formId==='hive_porter'?52:formId==='hive_crawler'?38:86],biomass:30}));for(const body of extraGroups){const capital=body.capital.reduce((a,b)=>a+b,0);t.biomass-=capital+body.biomass;s.stats.spent+=capital;}s.creatures=groupTotals(s);
 const a={...api,...extraApi};if(!start)return {s,t,g,a};const r=hungerDomainsAction(s,'life-hunger-domain-start',{domainId,mode,siteId,groupIds:[g.id,...extraGroups.map(g=>g.id)],areaKm2:.1,confirm:true},a);assert.ok(r.ok,r.message);
 return {s,t,g,j:s.hungerDomains.jobs[0],a};
}
function tick(x,seconds=.25,power=true,a=x.a){
 const {s}=x;for(let i=0;i<Math.round(seconds/.25);i++){
  s.elapsed+=.25;const siteRates=Object.fromEntries(s.sites.map(t=>{const upkeep=power?hungerDomainsBiomassDemand(s,t):0;t.biomass-=upkeep*.25;return [t.id,{hungerDomainsUpkeep:upkeep,maintenanceFactor:power?1:0,service:power?1:0}];}));
  hungerDomainsTick(s,{siteRates,hungerDomainsRates:Object.fromEntries(hungerDomainsWork(s).map(j=>[j.id,{rate:power?1:0}]))},.25,a);
 }
}
function reach(x,status,power=true){for(let i=0;i<16000&&x.j.status!==status;i++)tick(x,.25,power);assert.equal(x.j.status,status,x.j.reason);}
function round(x){const {s}=x;assert.deepEqual(restoreHungerDomains(structuredClone(s.hungerDomains),s),s.hungerDomains);assert.deepEqual(restoreGame(structuredClone(s)).hungerDomains,s.hungerDomains);}
function returnNow(x){const r=hungerDomainsAction(x.s,'life-hunger-domain-return',{id:x.j.id},x.a);assert.ok(r.ok,r.message);}

test('an explicit retreat returns real paid cargo to a depleted living gateway without gateway work or upkeep',()=>{
 const x=setup(),{s,t,j}=x;reach(x,'working');tick(x,40);assert.ok(j.cargo>0);t.biomass=0;
 const before=structuredClone(s),q=hungerDomainsReturnQuote(s,{id:j.id},x.a);assert.ok(q.ok,q.message);assert.deepEqual(s,before);assert.ok(q.requiredSupplies>0&&q.travelSeconds>=180);
 const cargo=j.cargo,area=j.affectedArea,stock=s.hungerDomains.domains.europe.stock,spent=j.suppliesSpent,started=s.elapsed;returnNow(x);
 assert.equal(j.effective,false);assert.equal(hungerDomainsCurrentUpkeep(s,j),0);assert.equal(hungerDomainsBiomassDemand(s,t),0);assert.equal(hungerDomainsWork(s)[0].energy,0);assert.equal(hungerDomainsWork(s)[0].attention,0);
 tick(x,1,false);assert.equal(t.biomass,0);assert.ok(j.returnProgress>0&&j.returnProgress<j.durations.returning);assert.equal(j.cargoDelivered,0);assert.equal(s.forces.reservations.length,1);round(x);
 reach(x,'returned',false);assert.ok(s.elapsed-started>=q.travelSeconds-.25);near(j.affectedArea,area);near(s.hungerDomains.domains.europe.stock,stock);near(j.cargoDelivered,cargo);near(t.biomass,j.cargoDelivered+j.suppliesRefunded);near(j.suppliesSpent-spent,q.requiredSupplies);assert.equal(s.forces.reservations.length,0);assert.equal(j.effective,false);round(x);
 const after=structuredClone(s);hungerDomainsTick(s,{},1,x.a);assert.deepEqual(s,after);assert.equal(hungerDomainsAction(s,'life-hunger-domain-return',{id:j.id},x.a).ok,false);
});

test('an unplanted paid seed and initial fuel survive a slow packed retreat, with no early or duplicate refund',()=>{
 const x=setup(),{s,t,j}=x;t.biomass=0;returnNow(x);tick(x,90,false);assert.equal(j.status,'returning');assert.equal(t.biomass,0);assert.equal(j.seedEstablished,false);round(x);
 reach(x,'returned',false);near(j.seedRefunded,j.seed);near(j.fuelRefunded,j.initialFuel);near(t.biomass,j.seed+j.initialFuel+j.suppliesRefunded);near(j.suppliesSpent,j.provision*.5);assert.equal(hungerDomainsHeldMaterial(s),0);round(x);
});

test('a stalled automatic return can explicitly switch to carried provisions without resetting travel',()=>{
 const x=setup(),{s,t,j}=x;reach(x,'returning');tick(x,5);const progress=j.returnProgress,started=j.phaseStartedAt,duration=j.durations.returning;t.biomass=0;tick(x,2,false);near(j.returnProgress,progress);
 const html=hungerDomainsPanel(s,{hungerDomains:hungerDomainsView(s,x.a)});assert.match(html,/Return on carried supplies/);returnNow(x);near(j.returnProgress,progress);near(j.phaseStartedAt,started);near(j.durations.returning,duration);assert.equal(j.retreat,true);
 reach(x,'returned',false);assert.ok(j.cargoDelivered>0);round(x);
});

test('emergency travel still needs its real marine route and loses cargo when the original gateway dies',()=>{
 const x=setup({siteId:'coast',domainId:'ocean',extraApi:{hungerMarineAccess:()=>({passage:true})}}),{s,t,j}=x;returnNow(x);tick(x,10,false,api);assert.equal(j.returnProgress,0);assert.match(j.reason,/Ocean|cross-sea/);tick(x,1,false);assert.ok(j.returnProgress>0);round(x);
 const bank=t.biomass;t.health=0;tick(x,.25,false);assert.equal(j.status,'lost');assert.equal(j.cargoDelivered,0);assert.equal(j.seedRefunded,0);near(t.biomass,bank);assert.equal(s.forces.reservations.length,0);round(x);
});

test('paid supplies can reach an established working front, only after a powered physical journey',()=>{
 const x=setup(),{s,t,j}=x;reach(x,'working');const q=hungerDomainsTransportQuote(s,{id:j.id,amount:10},x.a);assert.ok(q.ok,q.message);const bank=t.biomass,fuel=j.remoteFuel;
 assert.ok(hungerDomainsAction(s,'life-hunger-domain-refuel',{id:j.id,amount:10},x.a).ok);const r=s.hungerDomains.transports[0];near(t.biomass,bank-q.cost);near(j.remoteFuel,fuel);assert.equal(hungerDomainsTransportQuote(s,{id:j.id,kind:'retract'},x.a).ok,false);round(x);
 tick(x,10,false);assert.equal(r.progress,0);assert.equal(r.status,'travelling');assert.ok(j.remoteFuel<fuel);round(x);
 for(let i=0;i<4000&&r.status==='travelling';i++)tick(x);assert.equal(r.status,'delivered');assert.equal(j.status,'working');round(x);
 for(const mutate of [r=>r.transports[0].amount++,r=>r.transports[0].startedAt=0,r=>r.jobs[0].remoteFuel++]){const raw=structuredClone(s.hungerDomains);mutate(raw);assert.throws(()=>restoreHungerDomains(raw,s));}
});

test('insufficient carried endurance exposes a paid physical supply route instead of a silent return deadlock',()=>{
 const x=setup({mode:'convert'}),{s,j}=x;reach(x,'working');
 // An explicitly authored depleted-pack checkpoint remains exactly reconciled.
 j.suppliesSpent+=j.supplies;j.supplies=0;j.fuelSpent+=j.remoteFuel;j.remoteFuel=0;round(x);
 const q=hungerDomainsReturnQuote(s,{id:j.id},x.a);assert.equal(q.ok,false);assert.match(q.message,/Send at least.*paid field fuel/);assert.equal(hungerDomainsAction(s,'life-hunger-domain-return',{id:j.id},x.a).ok,false);
 const supply=hungerDomainsTransportQuote(s,{id:j.id},x.a);assert.ok(supply.ok,supply.message);assert.ok(supply.amount>=q.missingFuel);assert.ok(hungerDomainsAction(s,'life-hunger-domain-refuel',{id:j.id,amount:supply.amount},x.a).ok);assert.equal(hungerDomainsReturnQuote(s,{id:j.id},x.a).ok,false);round(x);
 const r=s.hungerDomains.transports[0];for(let i=0;i<4000&&r.status==='travelling';i++)tick(x);assert.equal(r.status,'delivered');assert.ok(hungerDomainsReturnQuote(s,{id:j.id},x.a).ok);returnNow(x);const spent=j.fuelSpent;reach(x,'returned',false);assert.ok(j.fuelSpent-spent>=q.requiredSupplies);assert.equal(j.suppliesRefunded,0);near(j.suppliesSpent,j.provision);round(x);
});

test('a missing return pack burns actual cargo, with cargo loss and no invented supplies',()=>{
 const x=setup(),{s,j}=x;reach(x,'working');tick(x,90);j.suppliesSpent+=j.supplies;j.supplies=0;const cargo=j.cargo,spent=j.suppliesSpent,loss=s.stats.lost,q=hungerDomainsReturnQuote(s,{id:j.id},x.a);assert.ok(q.ok,q.message);assert.ok(cargo>q.requiredSupplies);round(x);
 returnNow(x);reach(x,'returned',false);near(j.cargoLost,q.requiredSupplies);near(j.cargoDelivered,cargo-q.requiredSupplies);near(s.stats.lost-loss,q.requiredSupplies);near(j.suppliesSpent,spent);near(j.suppliesRefunded,0);round(x);
 const forged=structuredClone(s.hungerDomains);forged.jobs[0].cargoLost--;assert.throws(()=>restoreHungerDomains(forged,s));
});

test('recovery does not discount ongoing mass-front upkeep or make an idle front free',()=>{
 const x=setup(),{s,j}=x;reach(x,'working');near(hungerDomainsCurrentUpkeep(s,j),.03+j.frontCapital*C.gatewayUpkeepPerKgSecond);const work=j.workProgress;tick(x,3,false);near(j.workProgress,work);assert.equal(j.effective,false);returnNow(x);reach(x,'returned',false);assert.ok(hungerDomainsCurrentUpkeep(s,j)>0);near(hungerDomainsCurrentUpkeep(s,j),.03+j.frontCapital*C.gatewayUpkeepPerKgSecond);round(x);
});


test('new paid field tissue has conserved competing assignments and actual specialized-body capabilities',()=>{
 const x=setup({roles:['hive_crawler','hive_porter','hive_interceptor']}),{s,j}=x;assert.equal(j.balanceProfile,HUNGER_DOMAIN_ALLOCATION_PROFILE);reach(x,'working');const e=hungerDomainsEconomy(s,j);
 near(e.digestionKg+e.freightKg+e.perimeterKg,j.frontCapital);assert.ok(e.roleProcessing>0&&e.roleFreight>0);near(e.processingKgPerSecond,e.digestionKg*C.processingPerKgSecond+e.roleProcessing);near(e.transportKgPerSecond,e.freightKg*C.transportPerKgSecond+e.roleFreight);assert.ok(e.roleStrength>0);round(x);
});

test('paid refits change real processing, freight, held area and resistance support without freeing forces',()=>{
 const x=setup(),{s,j}=x;reach(x,'working');tick(x,180);const old=hungerDomainsEconomy(s,j),before=structuredClone(s),q=hungerDomainsAllocationQuote(s,{id:j.id,allocationId:'feeding'},x.a);assert.ok(q.ok,q.message);assert.deepEqual(s,before);assert.ok(q.cost>0&&q.projected.processingKgPerSecond>old.processingKgPerSecond);assert.ok(q.projected.transportKgPerSecond<old.transportKgPerSecond);assert.ok(q.projected.perimeterKg<old.perimeterKg);
 const mass=j.frontCapital,fuel=j.remoteFuel,reservations=structuredClone(s.forces.reservations);assert.ok(hungerDomainsAction(s,'life-hunger-domain-allocate',{id:j.id,allocationId:'feeding'},x.a).ok);near(j.frontCapital,mass);near(j.remoteFuel,fuel-q.cost);assert.deepEqual(s.forces.reservations,reservations);round(x);
 const forged=structuredClone(s.hungerDomains);forged.jobs[0].allocationId='fortified';assert.throws(()=>restoreHungerDomains(forged,s));const forgedCost=structuredClone(s.hungerDomains);forgedCost.jobs[0].allocationChanges[0].cost++;assert.throws(()=>restoreHungerDomains(forgedCost,s));
});

test('donor digestion pledged to a new tract is unavailable at home and cannot be refit or retracted away',()=>{
 const x=setup(),{s,t,g,j:donor}=x;reach(x,'completed');tick(x,.25);const prior=hungerDomainsEconomy(s,donor),q=hungerDomainsQuote(s,{domainId:'europe',mode:'harvest',siteId:t.id,groupIds:[g.id],areaKm2:.1},x.a);assert.ok(q.ok,q.message);
 assert.ok(hungerDomainsAction(s,'life-hunger-domain-start',{domainId:'europe',mode:'harvest',siteId:t.id,groupIds:[g.id],areaKm2:.1,confirm:true},x.a).ok);const child=s.hungerDomains.jobs[1],after=hungerDomainsEconomy(s,donor),remote=hungerDomainsEconomy(s,child);near(after.exportedKg,prior.digestionKg);near(after.digestionKg,0);near(remote.supportingKg,after.exportedKg);near(after.freightKg,prior.freightKg);near(after.perimeterKg,prior.perimeterKg);assert.equal(hungerDomainsTransportQuote(s,{id:donor.id,kind:'retract'},x.a).ok,false);assert.equal(hungerDomainsAllocationQuote(s,{id:donor.id,allocationId:'fortified'},x.a).ok,false);round(x);
 const forged=structuredClone(s.hungerDomains);forged.jobs[1].supportClaims[0].kg++;assert.throws(()=>restoreHungerDomains(forged,s));assert.ok(hungerDomainsAction(s,'life-hunger-domain-return',{id:child.id},x.a).ok);near(hungerDomainsEconomy(s,donor).exportedKg,0);round(x);
});

test('actual allocated freight and reserved carriers limit kg moved after real departure time',()=>{
 const x=setup({roles:['hive_porter']}),{j,s}=x;reach(x,'returning');const cargo=j.cargo;tick(x,90);near(j.returnProgress,90);assert.equal(j.cargoDelivered,0);const capacity=hungerDomainsEconomy(s,j).transportKgPerSecond;tick(x,.25);near(j.returnProgress-90,capacity*.25);assert.ok(j.returnProgress<j.durations.returning);assert.equal(j.cargoDelivered,0);round(x);reach(x,'completed');near(j.cargoDelivered,cargo);assert.ok(j.returnSeconds>90);round(x);
});

test('visible tract choices carry exact native area/allocation quotes instead of only an automatic maximum',()=>{
 const x=setup(),{s,j}=x;returnNow(x);reach(x,'returned');const v=hungerDomainsView(s,x.a),o=v.domains.find(d=>d.id==='europe').offers.find(o=>o.id==='harvest'),small=o.sizeOffers.find(z=>z.goalId==='small');assert.ok(small);near(small.areaKm2,.1);assert.equal(small.allocationOffers.length,3);for(const id of ['domain30','affected300','tissue100']){const goal=o.sizeOffers.find(z=>z.goalId===id);assert.ok(goal,`Missing visible ${id} next step`);assert.ok(goal.disabledReason,'Out-of-reach milestones remain visibly blocked, not absent');}for(const a of small.allocationOffers){assert.ok(a.allocationId);near(a.fraction*v.domains.find(d=>d.id==='europe').areaKm2,a.areaKm2);const q=hungerDomainsQuote(s,{domainId:'europe',mode:'harvest',siteId:a.siteId,groupIds:a.groupIds,areaKm2:a.areaKm2,allocationId:a.allocationId},x.a);assert.equal(a.disabledReason,q.ok?'':q.message);}
 const html=hungerDomainsPanel(s,{hungerDomains:v});assert.match(html,/Choose an exact tract/);assert.match(html,/allocationId/);round(x);
});


test('feeding-heavy tissue leaves a real perimeter gap that a paid fortified refit closes without granting land',()=>{
 const x=setup(),{s,t,j}=x;reach(x,'completed');assert.ok(hungerDomainsAction(s,'life-hunger-domain-allocate',{id:j.id,allocationId:'feeding'},x.a).ok);tick(x,121);
 const f=()=>({siteRates:{[t.id]:{hungerDomainsUpkeep:hungerDomainsBiomassDemand(s,t),maintenanceFactor:1,service:1}}}),mass=j.frontCapital,area=j.affectedArea,feeding=hungerDomainsPhysicalCoverage(s,x.a,f());assert.ok(feeding.areaKm2>0&&feeding.areaKm2<j.affectedArea);near(feeding.areaKm2,j.frontCapital*.1/C.perimeterSupportKgPerKm2);
 assert.ok(hungerDomainsAction(s,'life-hunger-domain-allocate',{id:j.id,allocationId:'fortified'},x.a).ok);assert.equal(hungerDomainsPhysicalCoverage(s,x.a,f()).areaKm2,0);tick(x,121);const fortified=hungerDomainsPhysicalCoverage(s,x.a,f());assert.ok(fortified.areaKm2>feeding.areaKm2);near(j.frontCapital,mass);near(j.affectedArea,area);assert.ok(fortified.areaKm2<=area);round(x);
 const unpaid=hungerDomainsView(s,x.a,{siteRates:{[t.id]:{hungerDomainsUpkeep:0,maintenanceFactor:0,service:0}}});assert.ok(unpaid.domains.find(d=>d.id==='europe').offers.find(o=>o.id==='harvest').sizeOffers.every(o=>o.goalId!=='domain30'||o.areaKm2===30),'Unpaid cached fronts do not reduce the current qualified area goal.');
});


function occupy(x){x.s.forces.occupations.push({siteId:x.t.id,actorId:'player',previousOwner:x.t.owner||null,resistance:35,establishedAt:x.s.elapsed});}
function garrison(x){const g=addGroup(x.s,{formId:'colossus',siteId:x.t.id,capital:[450,450,450],biomass:1000});x.t.biomass-=2350;x.s.stats.spent+=1350;x.s.creatures=groupTotals(x.s);return g;}

test('only an actual player occupation requires a local garrison, and an unsupported start is pure with no debit',()=>{
 const x=setup({start:false}),{s,t,g}=x;assert.equal(hungerDomainsGatewayOccupationReason(s,t), '');occupy(x);g.biomass=0;const before=structuredClone(s),p={domainId:'europe',mode:'harvest',siteId:t.id,groupIds:[g.id],areaKm2:.1,confirm:true};
 assert.match(hungerDomainsGatewayOccupationReason(s,t),/supplied local garrison/);assert.equal(hungerDomainsQuote(s,p,x.a).ok,false);assert.equal(hungerDomainsAction(s,'life-hunger-domain-start',p,x.a).ok,false);assert.deepEqual(s,before);assert.equal(s.hungerDomains.jobs.length,0);round(x);
 s.forces.occupations[0].actorId='combine';assert.equal(hungerDomainsGatewayOccupationReason(s,t),'');s.forces.occupations=[];assert.equal(hungerDomainsGatewayOccupationReason(s,t,[g.id]),'');
});

test('reserving the last supported gateway garrison is rejected, while a separately paid local garrison permits dispatch',()=>{
 const x=setup({start:false}),{s,t,g}=x;occupy(x);assert.equal(hungerDomainsGatewayOccupationReason(s,t),'');const before=structuredClone(s),p={domainId:'europe',mode:'harvest',siteId:t.id,groupIds:[g.id],areaKm2:.1,confirm:true};
 assert.match(hungerDomainsGatewayOccupationReason(s,t,[g.id]),/supplied local garrison/);assert.equal(hungerDomainsQuote(s,p,x.a).ok,false);assert.equal(hungerDomainsAction(s,'life-hunger-domain-start',p,x.a).ok,false);assert.deepEqual(s,before);
 const local=garrison(x);assert.equal(hungerDomainsGatewayOccupationReason(s,t,[g.id]),'');assert.ok(hungerDomainsAction(s,'life-hunger-domain-start',p,x.a).ok);x.j=s.hungerDomains.jobs[0];assert.equal(hungerDomainsGatewayOccupationReason(s,t),'');assert.ok(!s.forces.reservations.some(r=>r.groupIds.includes(local.id)));round(x);
});

test('lost occupation support immediately invalidates physical proof and then resets maintained field support, without blocking fuel or retraction',()=>{
 const x=setup(),{s,t,j,g}=x;const local=garrison(x);occupy(x);reach(x,'completed');tick(x,121);const f={siteRates:{[t.id]:{hungerDomainsUpkeep:hungerDomainsBiomassDemand(s,t),maintenanceFactor:1,service:1}}};assert.ok(hungerDomainsPhysicalCoverage(s,x.a,f).areaKm2>0);assert.ok(j.effective&&j.maintainedSeconds>=120);
 local.biomass=0;g.biomass=0;assert.match(hungerDomainsGatewayOccupationReason(s,t),/supplied local garrison/);assert.equal(hungerDomainsPhysicalCoverage(s,x.a,f).areaKm2,0);assert.equal(j.effective,true,'Pure proof does not mutate the cached owner state');tick(x);assert.equal(j.effective,false);assert.equal(j.maintainedSeconds,0);assert.match(j.reason,/supplied local garrison/);
 assert.ok(hungerDomainsTransportQuote(s,{id:j.id,kind:'retract'},x.a).ok);j.fuelSpent+=j.remoteFuel;j.remoteFuel=0;assert.ok(hungerDomainsTransportQuote(s,{id:j.id,amount:1},x.a).ok);assert.ok(hungerDomainsAction(s,'life-hunger-domain-refuel',{id:j.id,amount:1},x.a).ok);round(x);
});

test('an unsupported occupied gateway stops field work but keeps the real paid emergency return usable',()=>{
 const x=setup(),{s,t,j}=x;const local=garrison(x);occupy(x);reach(x,'working');tick(x,20);const area=j.affectedArea;local.biomass=0;tick(x);near(j.affectedArea,area);assert.equal(j.effective,false);assert.match(j.reason,/supplied local garrison/);assert.ok(hungerDomainsReturnQuote(s,{id:j.id},x.a).ok);t.biomass=0;returnNow(x);reach(x,'returned',false);near(j.affectedArea,area);assert.ok(j.cargoDelivered>0);assert.equal(s.forces.reservations.length,0);round(x);
});


test('occupied-gateway view suggests visible surplus groups while leaving a real deterministic garrison',()=>{
 const x=setup({start:false}),{s,t,g}=x;occupy(x);const local=garrison(x),before=structuredClone(s),v=hungerDomainsView(s,x.a),o=v.domains.find(d=>d.id==='europe').offers.find(o=>o.id==='harvest'),small=o.sizeOffers.find(z=>z.goalId==='small');assert.deepEqual(s,before);
 assert.deepEqual(o.groupIds,[g.id]);assert.deepEqual(o.guardedGroupIds,[local.id]);assert.equal(o.guardedGroups[0].name,'Boundary colossus');assert.equal(o.guardedGroups[0].bodies,3);assert.equal(o.expeditionGroups[0].id,g.id);assert.equal(small.disabledReason,'');assert.deepEqual(small.groupIds,o.groupIds);assert.deepEqual(small.allocationOffers[0].guardedGroups,o.guardedGroups);
 s.forces.groups.reverse();const reordered=hungerDomainsView(s,x.a).domains.find(d=>d.id==='europe').offers.find(o=>o.id==='harvest');assert.deepEqual(reordered.groupIds,o.groupIds);assert.deepEqual(reordered.guardedGroupIds,o.guardedGroupIds);
 const a=small.allocationOffers[0];assert.ok(hungerDomainsAction(s,'life-hunger-domain-start',{domainId:'europe',mode:'harvest',siteId:t.id,groupIds:a.groupIds,areaKm2:a.areaKm2,allocationId:a.allocationId,confirm:true},x.a).ok);x.j=s.hungerDomains.jobs[0];assert.equal(hungerDomainsGatewayOccupationReason(s,t),'');assert.ok(!s.forces.reservations.some(r=>r.groupIds.includes(local.id)));round(x);
});

test('suggested occupied expedition includes available gathering and freight roles plus surplus combat bodies',()=>{
 const x=setup({start:false,roles:['hive_crawler','hive_porter','hive_interceptor']}),{s,t,g}=x;occupy(x);const spare=addGroup(s,{formId:'colossus',siteId:t.id,capital:[450],biomass:200});t.biomass-=650;s.stats.spent+=450;s.creatures=groupTotals(s);
 const before=structuredClone(s),o=hungerDomainsView(s,x.a).domains.find(d=>d.id==='europe').offers.find(o=>o.id==='harvest');assert.deepEqual(s,before);assert.deepEqual(o.guardedGroupIds,[g.id]);assert.ok(o.groupIds.includes(spare.id));for(const form of ['hive_crawler','hive_porter','hive_interceptor'])assert.ok(o.expeditionGroups.some(r=>r.formId===form));assert.equal(hungerDomainsGatewayOccupationReason(s,t,o.groupIds),'');assert.equal(o.sizeOffers.find(z=>z.goalId==='small').disabledReason,'');round(x);
});

test('view keeps the last garrison visible with an actionable blocker and never selects from an unsupported occupation',()=>{
 const x=setup({start:false}),{s,t,g}=x;occupy(x);const o=hungerDomainsView(s,x.a).domains.find(d=>d.id==='europe').offers.find(o=>o.id==='harvest');assert.deepEqual(o.groupIds,[]);assert.deepEqual(o.guardedGroupIds,[g.id]);assert.match(o.disabledReason,/must keep guarding/);assert.match(o.sizeOffers.find(z=>z.goalId==='small').disabledReason,/separate supplied expedition/);
 g.biomass=0;const before=structuredClone(s),blocked=hungerDomainsView(s,x.a).domains.find(d=>d.id==='europe').offers.find(o=>o.id==='harvest');assert.deepEqual(blocked.groupIds,[]);assert.match(blocked.disabledReason,/supplied local garrison/);assert.deepEqual(s,before);round(x);
});

test('occupied frontier suggestion does not let weak freight bodies crowd out a viable military expedition',()=>{
 const x=setup({siteId:'coast',domainId:'south_america',start:false}),{s,t}=x;occupy(x);
 t.organs.worldroot=1;t.organCosts.worldroot=[1600];t.organs.solar=2;t.organCosts.solar=[360,450];t.biomass-=2410;s.stats.spent+=2410;
 for(const [formId,count,cost]of [['hive_interceptor',8,86],['hive_porter',12,52]])for(let i=0;i<count;i++){addGroup(s,{formId,siteId:t.id,capital:[cost],biomass:30});t.biomass-=cost+30;s.stats.spent+=cost;}
 s.creatures=groupTotals(s);const before=structuredClone(s),o=hungerDomainsView(s,x.a).domains.find(d=>d.id==='south_america').offers.find(o=>o.id==='harvest');
 assert.deepEqual(s,before);assert.ok(o.expeditionGroups.some(g=>g.formId==='hive_interceptor'));assert.equal(hungerDomainsGatewayOccupationReason(s,t,o.groupIds),'');assert.equal(o.sizeOffers.find(z=>z.goalId==='small').disabledReason,'');
});
