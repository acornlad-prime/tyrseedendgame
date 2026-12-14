import {planetaryCustodyPolicyAction} from '../src/planetary-custody-policy.js';
import fs from 'node:fs';
import {addGroup,planetaryNativeForceClash} from '../src/forces.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame,step as engineStep,act as engineAct} from '../src/engine.js';
import {createPlanetaryNuclear,planetaryNuclearEffects,restorePlanetaryNuclear} from '../src/planetary-nuclear.js';
import {ensurePlanetaryTheaters,controlPlanetaryTheaterArea,planetaryNativeRemainderView,planetaryWorldRemainderProof} from '../src/planetary-theaters.js';
import {createPlanetaryWar,damagePlanetaryHumanIndustry,planetaryWarDefeatProof,planetaryWarTick,planetaryWarHarvestAccess,planetaryWarActionQuote,planetaryWarAction} from '../src/planetary-war.js';
import {createPlanetaryMetabolism,planetaryMetabolismAction,planetaryMetabolismTick,planetaryMetabolismProof,planetaryNamedGarrison,planetaryCombatReservation,restorePlanetaryMetabolism,damagePlanetaryArtery,consumePlanetaryLocalFuel,planetaryMetabolismStatus} from '../src/planetary-metabolism.js';
import {createPlanetaryHarvestOrder,planetaryHarvestOrderQuote as quote,planetaryHarvestOrderAction as action,planetaryHarvestOrderTick as tick,planetaryHarvestOrderView as view,restorePlanetaryHarvestOrder as restore,PLANETARY_HARVEST_REVIEW_SECONDS} from '../src/planetary-harvest-command.js';

// Authored module boundary only. Banks, player ownership and collapsed human
// industry are explicit test setup, not earned progression or affordability.
// After setup, all control, capture, consumption, tissue and fuel changes below
// are performed by the real native owners and validated for conservation.
const id='sa_southern',api={planetaryWarHarvestAccess};
function fixture({defeated=true,controlled=false,seed=true,coastPopulation=null,defenseKg=15000}={}){
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hiveMutations=undefined;
 for(const t of s.sites)Object.assign(t,{owned:true,discovered:true,owner:null,health:1,ruined:false,biomass:1e10,reserve:0});
 if(coastPopulation!==null)s.sites.find(t=>t.id==='coast').population=coastPopulation;
 assert(ensurePlanetaryTheaters(s).ok);s.planetaryMetabolism=createPlanetaryMetabolism(s);s.planetaryWar=createPlanetaryWar(s);s.planetaryInvasion={harvestOrder:createPlanetaryHarvestOrder(s)};
 if(defeated)for(const a of Object.values(s.planetaryWar.accounts))assert(damagePlanetaryHumanIndustry(s,a.theaterId,a.industryUnits,a.infrastructureUnits,'authored-final-act-boundary').ok);
 if(seed){
  // Authored historical mature-body boundary, not a current raw-seed shortcut.
  const raw=structuredClone(s.planetaryMetabolism),capitalKg=100000,fuelKg=50000,reserveKg=50000;s.sites.find(t=>t.id==='coast').biomass-=capitalKg+fuelKg+reserveKg;
  raw.version=1;raw.nodes[id]={theaterId:id,createdAt:s.elapsed,roles:{assault:20000,infiltration:0,feeding:50000-defenseKg,freight:20000,defense:defenseKg,synapse:10000},reserveKg,fuelKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Supply this paid body before it can operate.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
  raw.imports.push({sourceType:'site',sourceId:'coast',theaterId:id,capitalKg,fuelKg,reserveKg,count:1,lastAt:s.elapsed,receipt:null});raw.totals.importedKg+=capitalKg+fuelKg+reserveKg;s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);
 }
 if(controlled){const t=s.planetaryTheaters.theaters[id];assert(controlPlanetaryTheaterArea(s,id,t.initialAreaKm2,{sourceId:'authored-fully-secured-boundary'}).ok);}
 return s;
}
function start(s,p={}){const r=action(s,'planetary-invasion-harvest-start',{confirm:true,...p},api);assert(r.ok,r.reason);return s.planetaryInvasion.harvestOrder;}
function advance(s,seconds,context=api){for(let i=0;i<Math.ceil(seconds);i++){s.elapsed++;planetaryWarTick(s,1,context);planetaryMetabolismTick(s,{},1,context);tick(s,1,context);}}
function conserved(s){const p=planetaryMetabolismProof(s,api);assert(p.conserved,JSON.stringify({balance:p.balanceErrorKg,input:p.inputKg,held:p.heldKg,spent:p.spentKg}));assert.deepEqual(restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s),s.planetaryMetabolism);assert.deepEqual(restore(structuredClone(s.planetaryInvasion.harvestOrder),s),s.planetaryInvasion.harvestOrder);}
function target(s,kind,sourceId){s.planetaryInvasion.harvestOrder.nodes[id]={target:{kind,id:sourceId},harvest:null,processing:null,operationId:null,garrisonSiteId:null,lastReason:'',lastAction:null,lastActionAt:null};}

test('world standing harvest needs actual defeated resistance and explicit confirmation, with no startup grant',()=>{
 const opposed=fixture({defeated:false}),before=structuredClone(opposed);assert.equal(quote(opposed,'planetary-invasion-harvest-start',{},api).ok,false);assert.equal(action(opposed,'planetary-invasion-harvest-start',{confirm:true},api).ok,false);assert.deepEqual(opposed,before);
 const s=fixture();assert(planetaryWarDefeatProof(s).defeated);const old=structuredClone(s);assert.equal(action(s,'planetary-invasion-harvest-start',{},api).ok,false);assert.deepEqual(s,old);start(s);assert.deepEqual(s.planetaryMetabolism,old.planetaryMetabolism);assert.deepEqual(s.planetaryTheaters,old.planetaryTheaters);assert.equal(s.ending,null);assert.equal(view(s).enabled,true);
});

test('bounded review issues a native paid territorial assault while retaining half combat tissue',()=>{
 const s=fixture(),b=s.planetaryMetabolism.nodes[id],assault=b.roles.assault,defense=b.roles.defense,fuel=b.fuelKg;start(s);s.elapsed=1;tick(s,1,api);const m=s.planetaryInvasion.harvestOrder,op=s.planetaryWar.assaults[0];assert.equal(op.objective,'territory');assert.equal(op.sourceTheaterId,id);assert.equal(op.targetTheaterId,id);assert.equal(b.roles.assault,assault*.5);assert.equal(b.roles.defense,defense);assert(b.fuelKg<fuel);assert.equal(s.planetaryTheaters.theaters[id].controlledAreaKm2,0);assert.equal(m.counters.assaults,1);
 const commands=m.counters.commands;for(let k=0;k<35;k++){s.elapsed+=.25;tick(s,.25,api);}assert.equal(m.reviewCount,1);assert.equal(m.counters.commands,commands);assert.equal(PLANETARY_HARVEST_REVIEW_SECONDS,10);advance(s,180);assert(s.planetaryTheaters.theaters[id].controlledAreaKm2>0);conserved(s);
});

test('one complete capture batch stays alive until one powered native processing order runs',()=>{
 const s=fixture({controlled:true}),b=s.planetaryMetabolism.nodes[id],t=s.planetaryTheaters.theaters[id],population=t.population,guard=b.roles.defense;start(s,{commitment:'resupply'});s.elapsed=1;tick(s,1,api);const m=s.planetaryInvasion.harvestOrder,op=s.planetaryWar.assaults[0];assert.equal(op.kind,'roundup');assert.equal(op.requestedPeople,Math.floor(guard*.5/20));assert.equal(b.roles.defense,guard*.5);assert(b.standingHarvest?.enabled);assert.equal(b.processingOrder,null);assert.equal(t.population,population);advance(s,25);assert(t.captured>0);assert.equal(t.consumed,0);assert.equal(m.counters.processing,0);assert.equal(m.counters.captures,1);advance(s,110);assert(m.counters.processing>=1);assert(t.consumed>0);assert.equal(planetaryMetabolismProof(s,api).personInputKg,t.consumed*45);assert.equal(population-t.population,t.captured+t.consumed);assert.equal(t.killed,0);assert(s.planetaryMetabolism.totals.ecologyInputKg>0);conserved(s);
});

test('stopping during a pending story cancels owned feeding immediately and never silently restarts',()=>{
 const s=fixture({controlled:true});start(s);advance(s,20);const m=s.planetaryInvasion.harvestOrder,b=s.planetaryMetabolism.nodes[id];assert(b.standingHarvest.enabled);s.event={id:'authored-interruption'};s.lifeStory.pending={id:'authored-moment'};const stopped=action(s,'planetary-invasion-harvest-stop',{},api);assert(stopped.ok,stopped.reason);assert.equal(m.enabled,false);assert.equal(m.stopping,false);assert.equal(b.standingHarvest.enabled,false);assert.equal(b.processingOrder,null);assert(s.planetaryWar.assaults.every(o=>!['fighting','custody','deploying'].includes(o.status)));const harvested=s.planetaryMetabolism.totals.ecologyInputKg,commands=m.counters.commands;advance(s,30);assert.equal(s.planetaryMetabolism.totals.ecologyInputKg,harvested);assert.equal(m.counters.commands,commands);assert.equal(s.event.id,'authored-interruption');conserved(s);
});

test('stop never cancels a player replacement of a controller-issued finite order',()=>{
 const s=fixture({controlled:true});start(s);advance(s,1);const b=s.planetaryMetabolism.nodes[id];s.elapsed++;assert(planetaryMetabolismAction(s,'planetary-metabolism-harvest',{theaterId:id,maxSourceKg:500,commitment:'resupply',confirm:true},api).ok);assert(action(s,'planetary-invasion-harvest-stop',{},api).ok);assert.equal(b.standingHarvest.enabled,true);assert.equal(b.standingHarvest.limitKg,500);
});

test('named work waits for exact paid garrison arrival and shares its native source, not theater population',()=>{
 const s=fixture({controlled:true}),b=s.planetaryMetabolism.nodes[id],original=b.roles.defense,pop=s.planetaryTheaters.theaters[id].population,coast=s.sites.find(t=>t.id==='coast'),sitePop=coast.population;start(s,{commitment:'resupply'});target(s,'named','coast');advance(s,1);let g=planetaryNamedGarrison(s,'coast');assert(g.reservationId);assert.equal(g.arrived,false);assert.equal(b.roles.defense,original*.75);assert.equal(s.planetaryTheaters.namedSites.coast.captured,0);assert.equal(b.standingHarvest,null);assert.equal(s.planetaryWar.assaults.length,0);
 advance(s,Math.ceil(g.arrivalAt-s.elapsed)+12);g=planetaryNamedGarrison(s,'coast');assert(g.arrived&&g.supplied);assert.equal(b.standingHarvest.sourceSiteId,'coast');assert.equal(s.planetaryWar.assaults[0].strongholdSiteId,'coast');advance(s,140);assert(s.planetaryTheaters.namedSites.coast.consumed>0);assert(coast.population<sitePop);assert.equal(s.planetaryTheaters.theaters[id].population,pop);assert.equal(b.standingHarvest.sourceDomainId,null);conserved(s);
});

test('unknown named contacts are concrete reconnaissance blockers and are never auto-discovered',()=>{
 const s=fixture({controlled:true}),site=s.sites.find(t=>t.id==='coast');site.discovered=false;start(s);target(s,'named','coast');advance(s,1);assert.equal(site.discovered,false);assert.equal(s.planetaryWar.assaults.some(o=>o.kind==='recon'),false);assert(view(s).reasons.some(r=>/reconnaissance/.test(r.reason)));assert.equal(view(s).complete,false);
});

test('one source per body is preserved and a stopped order has no automatic founding or fleet side effects',()=>{
 const s=fixture({controlled:true});start(s);advance(s,35);const b=s.planetaryMetabolism.nodes[id],m=s.planetaryInvasion.harvestOrder;assert.equal(m.nodes[id].target.kind,'theater');assert.equal(b.standingHarvest.sourceSiteId,null);assert.equal(b.standingHarvest.sourceDomainId,null);assert.equal(s.planetaryMetabolism.links.length,0);assert.equal(s.planetaryMetabolism.shipments.length,0);assert.equal(s.planetaryMetabolism.exports.length,0);assert.equal(b.expressions.length,0);assert.equal(Object.keys(s.planetaryMetabolism.nodes).length,1);assert(view(s).reasons.some(r=>/real supplied body/.test(r.reason)));assert.equal(view(s).complete,false);
});

test('policy changes use the supplied native command callback and report blocked rights without overwriting them',()=>{
 const s=fixture({controlled:true});start(s);let changed=0;const context={...api,planetaryHarvestConsumptionPolicyQuote:()=>({ok:true,commands:changed?[]:[{action:'native-policy'}]}),planetaryHarvestConsumptionPolicyAction:(_s,p)=>{assert.equal(p.confirm,true);changed++;return {ok:true,changed:1};}};advance(s,25,context);assert.equal(changed,1);assert.equal(s.planetaryInvasion.harvestOrder.counters.policyChanges,1);const blocked={...api,planetaryHarvestConsumptionPolicyQuote:()=>({ok:false,reason:'Authored protected land-use rights require a decision.'})};advance(s,10,blocked);assert(view(s).reasons.some(r=>/land-use rights/.test(r.reason)));
});

test('world remainder and controller receipts stay bounded; strict restore rejects fabricated coordination state',()=>{
 const s=fixture({controlled:true});start(s,{commitment:'resupply'});advance(s,800);const m=s.planetaryInvasion.harvestOrder;assert(m.reviewCount>=80);assert(m.lastReceipts.length<=16);assert(m.lastReasons.length<=40);assert.equal(view(s).remainingPeople,planetaryWorldRemainderProof(s).totals.independentEarthAndTransitPeople);assert.equal(view(s).remainingStockKg,planetaryWorldRemainderProof(s).totals.nativeStockKg);conserved(s);
 for(const change of [r=>r.nextReviewAt=Infinity,r=>r.nodes[id].target={kind:'native',id:'ocean'},r=>r.enabled='yes',r=>r.counters.commands=-1,r=>r.lastReceipts=Array(17).fill(m.lastReceipts[0]),r=>r.reviewCount=1.2,r=>r.nodes[id].extraGrantedKg=100]){const raw=structuredClone(m);change(raw);assert.throws(()=>restore(raw,s));}
 const absent=restore(undefined,s);assert.equal(absent.enabled,false);assert.equal(absent.reviewCount,0);assert.equal(Object.keys(absent.nodes).length,0);
});

 test('paid standing clearance resolves a real local straggler without requiring manual planetary mop-up',()=>{
 const s=fixture({controlled:true}),g=addGroup(s,{actorId:'cities',formId:'warden',capital:[70],biomass:100,siteId:'coast'}),before=s.sites.find(t=>t.id==='coast').population;
 const context={...api,planetaryNativeForceClash:(state,p)=>planetaryNativeForceClash(state,p)},proof=planetaryWarDefeatProof(s);
 assert.equal(proof.defeated,false);assert.equal(proof.organizedPlanetaryResistanceBroken,true);assert(quote(s,'planetary-invasion-harvest-start',{},context).ok);
 assert(action(s,'planetary-invasion-harvest-start',{confirm:true},context).ok);s.elapsed++;tick(s,1,context);
 const op=s.planetaryWar.assaults.find(o=>o.targetNativeGroupId===g.id);assert(op);assert.equal(op.objective,'pursuit');assert.equal(op.targetSiteId,'coast');assert(s.planetaryMetabolism.nodes[id].roles.assault>=10000);assert.equal(s.sites.find(t=>t.id==='coast').population,before);
 advance(s,600,context);assert(!s.forces.groups.some(x=>x.id===g.id&&x.capital.length));conserved(s);
 });

test('standing harvest funds an exact blocked native reserve through actual arriving cargo before policy retry',()=>{
 const s=fixture({controlled:true}),site=s.sites.find(t=>t.id==='coast');site.biomass=0;site.reserve=120;let applied=false;
 const context={...api,planetaryHarvestConsumptionPolicyQuote:()=>applied?{ok:true,commands:[]}:(site.biomass<site.reserve?{ok:false,blockedSiteId:site.id,reason:'Coast needs its retained reserve.'}:{ok:true,commands:[{action:'authored-policy-boundary'}]}),planetaryHarvestConsumptionPolicyAction:()=>{assert(site.biomass>=site.reserve);applied=true;return {ok:true};}};
 assert(action(s,'planetary-invasion-harvest-start',{confirm:true},context).ok);s.elapsed++;tick(s,1,context);assert.equal(site.biomass,0);assert.equal(applied,false);
 advance(s,600,context);assert(applied,JSON.stringify({reasons:s.planetaryInvasion.harvestOrder.lastReasons,shipments:s.planetaryMetabolism.shipments,garrison:planetaryNamedGarrison(s,site.id)}));const sh=s.planetaryMetabolism.shipments.find(x=>x.kind==='native-body-supply'&&x.siteId===site.id);assert(sh);assert.equal(sh.status,'delivered');assert(sh.endedAt>sh.startedAt);assert(s.planetaryInvasion.harvestOrder.counters.resupplies>0);conserved(s);
});


test('standing maintenance uses its retained reserve for fuel rather than starving beside it',()=>{
 const s=fixture({controlled:true}),b=s.planetaryMetabolism.nodes[id],m=s.planetaryMetabolism;
 // Authored depleted supply boundary, not earned progression: preserve the
 // import/source identity while reducing its original paid pack to 10 kg.
 const refund=b.reserveKg+b.fuelKg-10;b.reserveKg=10;b.fuelKg=0;
 m.imports[0].reserveKg=10;m.imports[0].fuelKg=0;m.totals.importedKg-=refund;
 s.sites.find(t=>t.id==='coast').biomass+=refund;
 start(s);s.elapsed++;tick(s,1,api);
 assert.equal(b.fuelKg,10);assert.equal(b.reserveKg,0);
 assert.equal(s.planetaryInvasion.harvestOrder.counters.refuels,1);conserved(s);
});

test('standing final harvest secures known empty ground through the actual territorial command',()=>{
 const s=fixture({controlled:true}),site=s.sites.find(t=>t.id==='coast');const b=s.planetaryMetabolism.nodes[id],factor=20000,m=s.planetaryMetabolism;for(const role of Object.keys(b.roles))b.roles[role]*=factor;b.fuelKg*=factor;b.reserveKg*=factor;const additional=m.totals.importedKg*(factor-1);for(const key of ['capitalKg','fuelKg','reserveKg'])m.imports[0][key]*=factor;m.totals.importedKg+=additional;site.biomass-=additional;
 // Authored unheld local-contact boundary, not an earned ownership claim.
 site.owned=false;site.owner=null;site.population=0;site.industry=0;site.operationalAreaKm2=.01;site.areaKm2=.01;site.feedstock=1400;
 const native=s.planetaryTheaters.namedSites[site.id];if(native){native.controlled=false;native.controlOrigin=null;native.controlOperationId=null;}
 const context={...api,planetaryNamedStrongholdConquered:(state,p)=>{const t=state.sites.find(x=>x.id===p.siteId);t.owned=true;t.owner='player';return {ok:true};}};
 assert(action(s,'planetary-invasion-harvest-start',{confirm:true},context).ok);s.elapsed++;tick(s,1,context);
 const op=s.planetaryWar.assaults.find(o=>o.strongholdSiteId===site.id);assert(op,JSON.stringify(s.planetaryInvasion.harvestOrder.lastReasons));assert.equal(op.objective,'territory');assert.equal(op.strongholdOwnerId,'unheld');assert.equal(site.owned,false);assert.equal(site.population,0);conserved(s);
});


test('standing named capture pays an attrition margin and resolves thirteen residents under actual persistent fallout',()=>{
 const s=fixture({controlled:true,coastPopulation:13,defenseKg:6000}),b=s.planetaryMetabolism.nodes[id],site=s.sites.find(t=>t.id==='coast'),context={...api,planetaryNuclearEffects};
 // Authored contaminated-ground boundary, not an earned strike. All injury,
 // garrison travel, capture, fuel and processing below use native owners.
 s.planetaryNuclear=createPlanetaryNuclear(s);s.planetaryNuclear.fallout[id]={theaterId:id,areaKm2:2500,severity:.65,lastAt:s.elapsed,totalDeposited:.65,injuryKg:0};start(s,{commitment:'resupply'});target(s,'named','coast');let roundup=null,smallestGuard=Infinity;
 for(let i=0;i<360*4&&s.planetaryTheaters.namedSites?.coast?.consumed!==13;i++){s.elapsed+=.25;planetaryWarTick(s,.25,context);planetaryMetabolismTick(s,{},.25,context);tick(s,.25,context);roundup??=s.planetaryWar.assaults.find(o=>o.kind==='roundup'&&o.strongholdSiteId==='coast');if(roundup&&['fighting','custody'].includes(roundup.status)){const guard=planetaryCombatReservation(s,roundup.reservationId);smallestGuard=Math.min(smallestGuard,guard.defenseKg);}}
 assert(roundup,'The paid named garrison must actually arrive before the one roundup.');assert.equal(roundup.initialMassKg,1250);assert(roundup.lostKg>0,'fallout remains a real injury, not an exception for this order');assert(smallestGuard<1250&&smallestGuard>=1000);assert.equal(roundup.capturedPeople,13);assert.equal(s.planetaryTheaters.namedSites.coast.consumed,13);assert.equal(site.population,0);assert.equal(s.planetaryInvasion.harvestOrder.counters.captures,1,'a fractional injury must not restart the same resident batch every review');assert.equal(s.planetaryMetabolism.totals.personInputKg,13*45);assert(s.planetaryNuclear.fallout[id].injuryKg>0);assert(s.planetaryMetabolism.totals.fuelBurnedKg>0);assert(b.roles.defense>1000);conserved(s);assert.deepEqual(restorePlanetaryNuclear(structuredClone(s.planetaryNuclear),s),s.planetaryNuclear);
});


test('world harvest warns about a broken route only while actual unfinished cargo depends on it',()=>{
 const s=fixture({controlled:true}),built=planetaryMetabolismAction(s,'planetary-metabolism-link',{fromId:id,toId:'sa_amazon',capitalKg:1000},api);assert(built.ok);advance(s,200);
 const l=s.planetaryMetabolism.links.find(l=>l.id===built.linkId);assert(l.capitalKg>0);const carrying=structuredClone(s);
 assert(damagePlanetaryArtery(s,l.id,1).ok);const before=structuredClone(s),unused=view(s,api);
 assert.equal(l.capitalKg,0);assert.equal(l.enabled,true);assert(s.planetaryMetabolism.links.includes(l));assert(!unused.reasons.some(r=>/artery.*broken or disabled/.test(r.reason)));assert.deepEqual(s,before);conserved(s);
 const shipped=planetaryMetabolismAction(carrying,'planetary-metabolism-ship',{linkId:l.id,fromId:id,kind:'reserve',amountKg:5000},api);assert(shipped.ok,shipped.reason);assert(damagePlanetaryArtery(carrying,l.id,1).ok);
 const active=view(carrying,api);assert(active.reasons.some(r=>r.theaterId==='sa_amazon'&&/artery carrying unfinished cargo is broken/.test(r.reason)));conserved(carrying);
 assert(planetaryMetabolismAction(carrying,'planetary-metabolism-recall-shipment',{shipmentId:shipped.shipmentId},api).ok);
 assert(!view(carrying,api).reasons.some(r=>/artery.*broken or disabled/.test(r.reason)));assert.equal(carrying.planetaryMetabolism.links[0].capitalKg,0);conserved(carrying);
});

for(const affordable of [true,false])test(`standing capture follows slow native quote and ${affordable?'pays once':'rejects real insufficient fuel'}`,()=>{
 const s=fixture({controlled:true}),b=s.planetaryMetabolism.nodes[id],options={...api,planetaryCognitionFrontEffects:()=>({frontFactor:.15})};
 if(!affordable){assert(planetaryMetabolismAction(s,'planetary-metabolism-refuel',{theaterId:id,amountKg:b.reserveKg},api).ok);consumePlanetaryLocalFuel(s,id,b.fuelKg-700);}
 start(s,{commitment:'resupply'});const before=structuredClone(b),people=Math.floor(b.roles.defense*.5/20),defenseKg=b.roles.defense*.5,p={theaterId:id,people,defenseKg,fuelKg:0},minimum=planetaryWarActionQuote(s,'planetary-roundup',p,options).minimumFuel,status=planetaryMetabolismStatus(s,options).nodes.find(x=>x.theaterId===id),expected=minimum+defenseKg*.00003*(people*45/status.processingCapacityKgPerSecond+480);
 s.elapsed=1;tick(s,1,options);const captures=s.planetaryWar.assaults.filter(o=>o.kind==='roundup');if(affordable){assert.equal(captures.length,1);assert.equal(captures[0].initialFuelKg,expected);assert(Math.abs(before.fuelKg-b.fuelKg-expected-b.standingHarvest.setupFuelKg)<1e-7);assert.equal(before.roles.defense-b.roles.defense,defenseKg);assert.equal(s.planetaryInvasion.harvestOrder.counters.captures,1);}else{assert.equal(captures.length,0);assert.equal(b.fuelKg,before.fuelKg-b.standingHarvest.setupFuelKg);assert.equal(b.roles.defense,before.roles.defense);assert.match(s.planetaryInvasion.harvestOrder.lastReasons.map(r=>r.reason).join(' '),/Resupply enough real field fuel/);}conserved(s);
});
test('authored saturated global operation gate is returned without speculative capture refuel',()=>{
 const s=fixture({controlled:true}),b=s.planetaryMetabolism.nodes[id];start(s);s.planetaryWar.assaults=Array.from({length:28},(_,i)=>({id:'authored-saturation-'+i,kind:'assault',status:'fighting',sourceTheaterId:'na_us',targetTheaterId:'na_us'}));const fuel=b.fuelKg,reserve=b.reserveKg,defense=b.roles.defense;s.elapsed=1;tick(s,1,{...api,planetaryCognitionFrontEffects:()=>({frontFactor:.15})});assert.equal(b.fuelKg,fuel-b.standingHarvest.setupFuelKg);assert.equal(b.reserveKg,reserve);assert.equal(b.roles.defense,defense);assert.equal(s.planetaryInvasion.harvestOrder.counters.captures,0);assert.equal(s.planetaryInvasion.harvestOrder.counters.refuels,0);assert.match(s.planetaryInvasion.harvestOrder.lastReasons.map(r=>r.reason).join(' '),/exclusive capture duty/);
});
test('actual414 funded standing bodies obtain native capture budgets on the next ordinary review and reload exactly',()=>{
 const raw=JSON.parse(fs.readFileSync(new URL('../artifacts/v054-continuous/414-real-world-harvest-and-sixth-anchor/checkpoint.json',import.meta.url))).state,s=restoreGame(raw),id='sa_andes';assert.deepEqual(s,raw);assert.match(s.planetaryInvasion.harvestOrder.nodes[id].lastReason,/two minutes/);const oldCount=s.planetaryInvasion.harvestOrder.counters.captures,before=structuredClone(s.planetaryMetabolism.nodes[id]);if(s.paused)assert(engineAct(s,'pause').ok);while(s.elapsed<raw.planetaryInvasion.harvestOrder.nextReviewAt)engineStep(s,.25);const o=s.planetaryWar.assaults.find(o=>o.kind==='roundup'&&o.sourceTheaterId===id&&o.startedAt>=raw.elapsed);assert(o);assert(o.initialFuelKg>122323410);assert.equal(o.requestedPeople,162664110);assert.equal(o.initialMassKg,3253282200);assert(s.planetaryInvasion.harvestOrder.counters.captures>oldCount);assert(s.planetaryMetabolism.nodes[id].fuelKg<before.fuelKg);assert.deepEqual(restoreGame(s),s);assert(planetaryMetabolismProof(s).conserved);
});

function awaitingBatch(full=true){const s=fixture({controlled:true}),out=planetaryWarAction(s,'planetary-roundup',{theaterId:id,people:100,defenseKg:10000,fuelKg:1000},api);assert(out.ok,out.reason);for(let i=0;i<(full?24:10);i++){s.elapsed++;planetaryWarTick(s,1,api);}const op=s.planetaryWar.assaults.find(o=>o.id===out.operationId);assert.equal(op.status,full?'custody':'fighting');const coast=s.sites.find(t=>t.id==='coast');Object.assign(coast,{owned:false,owner:null,population:0,industry:0,operationalAreaKm2:.01,areaKm2:.01,feedstock:1400});const named=s.planetaryTheaters.namedSites[coast.id];if(named){named.controlled=false;named.controlOrigin=null;named.controlOperationId=null;}start(s);return {s,op,coast};}
test('complete paid custody is processed at its exact source before an unrelated unheld contact',()=>{const {s,op,coast}=awaitingBatch(),people=coast.population;tick(s,.25,api);const b=s.planetaryMetabolism.nodes[id];assert(b.processingOrder);assert.equal(b.processingOrder.requestedPeople,100);assert.equal(b.processingOrder.sourceSiteId,null);assert.equal(b.processingOrder.sourceDomainId,null);assert.equal(coast.population,people);assert.equal(coast.owned,false);assert.equal(s.planetaryInvasion.harvestOrder.counters.assaults,0);assert.equal(op.capturedPeople,100);const processing=structuredClone(b.processingOrder);s.elapsed+=10;tick(s,.25,api);assert.deepEqual(b.processingOrder,processing);conserved(s);});
test('incomplete paid batch does not process piecemeal despite unrelated unheld contact',()=>{const {s,op}=awaitingBatch(false),captured=s.planetaryTheaters.theaters[id].captured;assert(captured>0&&captured<100);tick(s,.25,api);assert.equal(s.planetaryMetabolism.nodes[id].processingOrder,null);assert.equal(s.planetaryTheaters.theaters[id].captured,captured);assert.equal(op.status,'fighting');assert.equal(s.planetaryInvasion.harvestOrder.counters.processing,0);});
for(const mode of ['fraction','capacity'])test(`custody priority preserves ${mode} reservation instead of digesting held people`,()=>{const {s}=awaitingBatch();assert(planetaryCustodyPolicyAction(s,'planetary-invasion-custody-policy',{theaterId:id,mode,fraction:1,targetEquivalents:10,confirm:true}).ok);tick(s,.25,api);assert.equal(s.planetaryMetabolism.nodes[id].processingOrder,null);assert.equal(s.planetaryTheaters.theaters[id].captured,100);assert.equal(s.planetaryInvasion.harvestOrder.counters.processing,0);assert.match(s.planetaryInvasion.harvestOrder.lastReasons.map(x=>x.reason).join(' '),/reserved|support/);conserved(s);});
test('custody priority still rejects conflicting existing source commitments',()=>{const {s}=awaitingBatch();const b=s.planetaryMetabolism.nodes[id];b.standingHarvest={enabled:true,sourceSiteId:'coast',sourceDomainId:null,limitKg:1e6,processedKg:0,setupFuelKg:0,startedAt:s.elapsed};tick(s,.25,api);assert.equal(b.processingOrder,null);assert.equal(s.planetaryTheaters.theaters[id].captured,100);assert.match(s.planetaryInvasion.harvestOrder.lastReasons.map(x=>x.reason).join(' '),/different living sources/);});
test('actual445 completed named custody receives exact native processing on next review without processing partial regional batches',()=>{const raw=JSON.parse(fs.readFileSync(new URL('../artifacts/v054-continuous/445-real-hunt-loss-repair-maturation/checkpoint.json',import.meta.url))).state,s=restoreGame(raw);assert.deepEqual(s,raw);const target=s.planetaryWar.assaults.find(o=>o.id==='planetary-assault-5350');assert.equal(target.status,'custody');assert.equal(target.capturedPeople,200000);if(s.paused)assert(engineAct(s,'pause').ok);while(s.elapsed<raw.planetaryInvasion.harvestOrder.nextReviewAt)engineStep(s,.25);const p=s.planetaryMetabolism.nodes.sa_southern.processingOrder;assert(p);assert.equal(p.sourceSiteId,'coast');assert.equal(p.requestedPeople,200000);for(const id of ['eu_central','as_west'])assert(!s.planetaryMetabolism.nodes[id].processingOrder||s.planetaryMetabolism.nodes[id].processingOrder.startedAt<raw.elapsed);assert.deepEqual(restoreGame(s),s);assert(planetaryMetabolismProof(s).conserved);});
