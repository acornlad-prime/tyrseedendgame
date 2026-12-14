import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture as fieldFixture,seed} from './fixtures/planetary-war-v047/authored.js';
import {controlPlanetaryTheaterArea,planetaryTheaterNamedSites} from '../src/planetary-theaters.js';
import {damagePlanetaryHumanIndustry,planetaryWarDefeatProof,planetaryWarHarvestAccess,planetaryWarTick} from '../src/planetary-war.js';
import {planetaryMetabolismQuote,planetaryMetabolismAction,planetaryMetabolismTick,planetaryMetabolismProof,restorePlanetaryMetabolism} from '../src/planetary-metabolism.js';
import {planetaryHarvestDeployment} from '../src/planetary-harvest-deployment.js';
import {createPlanetaryHarvestOrder,planetaryRegionalCleanupPlan,planetaryRegionalCleanupProgress,planetaryHarvestOrderView,planetaryHarvestOrderQuote as quote,planetaryHarvestOrderAction as act,planetaryHarvestOrderTick as tick,restorePlanetaryHarvestOrder as restore} from '../src/planetary-harvest-command.js';
import {planetaryRegionalCleanupPanel,planetaryRegionalCleanupPreview,planetaryHarvestDeploymentPreview,planetaryRegionalCleanupStatus} from '../src/planetary-cleanup-ui.js';
const id='sa_southern',api={planetaryWarHarvestAccess},start='planetary-invasion-cleanup-start';
// Reusable authored owner boundary, NOT an earned campaign or pacing claim.
// Existing fixture supplies paid mature anatomy. Native damage records remove
// each sector's factories too, unlike the obsolete pre-sector fixture.
function fixture(){
 const s=fieldFixture();seed(s,1e6,id);seed(s,1e6,'eu_atlantic','icevault');
 for(const a of Object.values(s.planetaryWar.accounts)){
  const sectors=s.planetaryWar.sectors[a.theaterId]?.sectors;
  if(sectors)for(const x of sectors)damagePlanetaryHumanIndustry(s,a.theaterId,x.industryUnits,x.infrastructureUnits,`human-front-${a.theaterId}-${x.id}`);
  else damagePlanetaryHumanIndustry(s,a.theaterId,a.industryUnits,a.infrastructureUnits,'authored-cleanup-boundary');
 }
 assert(planetaryWarDefeatProof(s).organizedPlanetaryResistanceBroken);
 controlPlanetaryTheaterArea(s,id,s.planetaryTheaters.theaters[id].initialAreaKm2,{sourceId:'authored-secured-start'});
 s.planetaryInvasion={harvestOrder:createPlanetaryHarvestOrder(s)};return s;
}
const payload=(s,sourceKeys=[`theater:${id}`])=>({theaterId:id,sourceKeys,commitment:'resupply',confirm:true});
function validate(s){assert(planetaryMetabolismProof(s,api).conserved);assert.deepEqual(restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s),s.planetaryMetabolism);assert.deepEqual(restore(s.planetaryInvasion.harvestOrder,s),s.planetaryInvasion.harvestOrder);}
function advance(s,seconds){for(let t=0;t<seconds*4;t++){s.elapsed+=.25;planetaryMetabolismTick(s,{},.25,api);planetaryWarTick(s,.25,api);tick(s,.25,api);}}

test('source-sized deployment retains floor, old bulk rate and no splitting discount',()=>{
 const body={tissueKg:1e10,capacityKgPerSecond:1e8},small=planetaryHarvestDeployment({...body,sourceKg:.00256});
 assert.equal(small.costKg,.1);assert.equal(small.fullBodyFuelKg,1e7);assert.equal(small.sourceSized,true);
 assert.equal(planetaryHarvestDeployment({...body,sourceKg:1e13}).costKg,1e7);
 for(const total of [.00256,1,100,1e6,1e10])for(const fraction of [.01,.25,.5,.99]){
  const once=planetaryHarvestDeployment({...body,sourceKg:total}).costKg;
  const split=once+planetaryHarvestDeployment({...body,sourceKg:total*(1-fraction)}).costKg;
  assert(split>=once);
 }
});

test('native source cap cannot reduce setup; each replacement really pays and yields nothing on commitment',()=>{
 const s=fixture(),b=s.planetaryMetabolism.nodes[id],full=planetaryMetabolismQuote(s,'planetary-metabolism-harvest',{theaterId:id},api),tiny=planetaryMetabolismQuote(s,'planetary-metabolism-harvest',{theaterId:id,maxSourceKg:1},api);
 assert(full.ok&&tiny.ok);assert.equal(tiny.costKg,full.costKg);assert.equal(tiny.deployment.sourceBasisKg,s.planetaryTheaters.theaters[id].stockKg);
 const before={fuel:b.fuelKg,reserve:b.reserveKg,source:s.planetaryTheaters.theaters[id].stockKg,input:s.planetaryMetabolism.totals.ecologyInputKg};
 for(let i=0;i<2;i++)assert(planetaryMetabolismAction(s,'planetary-metabolism-harvest',{theaterId:id,maxSourceKg:1,commitment:'resupply',confirm:true},api).ok);
 assert.equal(b.fuelKg,before.fuel-2*tiny.costKg);assert.equal(b.reserveKg,before.reserve);assert.equal(s.planetaryTheaters.theaters[id].stockKg,before.source);assert.equal(s.planetaryMetabolism.totals.ecologyInputKg,before.input);validate(s);
});

test('regional stage snapshots only known chosen sources, preserves global gate and changes no material on authorization',()=>{
 const s=fixture(),site=s.sites.find(t=>t.id==='coast');site.discovered=false;const before=JSON.stringify(s),plan=planetaryRegionalCleanupPlan(s,id,api);assert(!plan.sources.some(x=>x.id==='coast'));assert(plan.unknownContacts>0);assert.equal(JSON.stringify(s),before);
 assert.equal(quote(s,start,payload(s,['named:coast']),api).ok,false);assert.equal(quote(s,start,payload(s,[`theater:${id}`,`theater:${id}`]),api).ok,false);
 const proof=structuredClone(s.planetaryMetabolism);assert.equal(act(s,start,{...payload(s),confirm:false},api).ok,false);assert(act(s,start,payload(s),api).ok);assert.deepEqual(s.planetaryMetabolism,proof);assert.deepEqual(s.planetaryInvasion.harvestOrder.scope,{theaterId:id,sourceKeys:[`theater:${id}`]});validate(s);
 const unbroken=fieldFixture();seed(unbroken);unbroken.planetaryInvasion={harvestOrder:createPlanetaryHarvestOrder(unbroken)};assert.equal(quote(unbroken,start,payload(unbroken),api).ok,false);
});

test('regional tick pays native work only in scope, skips global policy changes, preserves discovery and real travel',()=>{
 const s=fixture(),other=structuredClone(s.planetaryMetabolism.nodes.eu_atlantic),site=s.sites.find(t=>t.id==='coast');site.discovered=false;
 let policies=0;const context={...api,planetaryHarvestConsumptionPolicyQuote:()=>{policies++;return {ok:true,changes:[{}]};},planetaryHarvestConsumptionPolicyAction:()=>{policies++;return {ok:true};}};
 assert(act(s,start,payload(s),context).ok);tick(s,.25,context);const m=s.planetaryInvasion.harvestOrder,b=s.planetaryMetabolism.nodes[id];assert.equal(policies,0);assert.deepEqual(s.planetaryMetabolism.nodes.eu_atlantic,other);assert.deepEqual(Object.keys(m.nodes),[id]);assert(b.standingHarvest.enabled);assert(b.standingHarvest.setupFuelKg>0);assert.equal(b.standingHarvest.processedKg,0);assert.equal(site.discovered,false);assert(s.planetaryWar.assaults.every(o=>o.sourceTheaterId===id&&!o.strongholdSiteId));validate(s);
 const input=s.planetaryMetabolism.totals.ecologyInputKg;advance(s,.25);assert(s.planetaryMetabolism.totals.ecologyInputKg>input);assert.equal(site.discovered,false);validate(s);
});

test('named-only staged plan waits for its paid garrison and never harvests geographic source instead',()=>{
 const s=fixture(),site=planetaryTheaterNamedSites(s,id).find(t=>t.siteId==='coast');assert(site.controlled&&site.discovered);const geographic=structuredClone(s.planetaryTheaters.theaters[id]);
 assert(act(s,start,payload(s,['named:coast']),api).ok);tick(s,.25,api);const m=s.planetaryInvasion.harvestOrder;assert.equal(m.counters.garrisons,1);assert.equal(s.planetaryMetabolism.nodes[id].standingHarvest,null);assert.deepEqual(s.planetaryTheaters.theaters[id],geographic);assert.equal(m.counters.captures,0);assert.match(m.lastReason,/travelling/);validate(s);
});

test('newly discovered contacts stay outside a staged list; decision and outside-source work stop new commitments',()=>{
 const s=fixture(),site=s.sites.find(t=>t.id==='coast');site.discovered=false;assert(act(s,start,payload(s),api).ok);site.discovered=true;s.event={id:'authored-interruption'};tick(s,.25,api);assert.equal(s.planetaryInvasion.harvestOrder.counters.commands,0);delete s.event;
 const b=s.planetaryMetabolism.nodes[id];b.standingHarvest={enabled:true,sourceSiteId:'coast',sourceDomainId:null,limitKg:100,processedKg:0,setupFuelKg:0,startedAt:s.elapsed};const before=structuredClone(b);s.elapsed+=10;tick(s,.25,api);assert.deepEqual(b,before);assert.match(s.planetaryInvasion.harvestOrder.lastReason,/outside this staged source list/);
 const raw=structuredClone(s.planetaryInvasion.harvestOrder);raw.scope.sourceKeys=['named:not-a-site'];assert.throws(()=>restore(raw,s));
});

test('regional stop cancels only owned native orders and does not silently restart',()=>{
 const s=fixture();assert(act(s,start,payload(s),api).ok);tick(s,.25,api);const b=s.planetaryMetabolism.nodes[id];assert(b.standingHarvest.enabled);s.event={id:'authored-stop-during-decision'};assert(act(s,'planetary-invasion-harvest-stop',{},api).ok);assert.equal(b.standingHarvest.enabled,false);assert.equal(s.planetaryInvasion.harvestOrder.enabled,false);const commands=s.planetaryInvasion.harvestOrder.counters.commands;tick(s,.25,api);assert.equal(s.planetaryInvasion.harvestOrder.counters.commands,commands);validate(s);
});

test('staging and setup UI explains partial cost, policy, discovery and real work',()=>{
 const s=fixture(),plan=planetaryRegionalCleanupPlan(s,id,api),q=quote(s,start,payload(s),api),html=planetaryRegionalCleanupPanel(plan,s.planetaryInvasion.harvestOrder)+planetaryRegionalCleanupPreview(q);
 assert.match(html,/data-invasion-form="planetary-invasion-cleanup-start"/);assert.match(html,/sourceKeys/);assert.match(html,/excludes blocked feeding, capture, conquest/);assert.match(html,/Future discoveries are excluded/);assert.match(html,/custody policy/);assert.equal(planetaryRegionalCleanupPanel(plan,{enabled:true}),'');
 const feeding=planetaryMetabolismQuote(s,'planetary-metabolism-harvest',{theaterId:id,maxSourceKg:1},api);assert.match(planetaryHarvestDeploymentPreview(feeding),/smaller requested cap does not lower/);assert.match(planetaryHarvestDeploymentPreview(feeding),/entire body still needs upkeep/);
});


// Read-only authored display boundaries below intentionally vary source/duty
// rows to exercise status classification. These edits are not native outcomes,
// earned checkpoints or continuation; no command runs on a forged empty source.
function selectedNamedBoundary(){const s=fixture();assert(act(s,start,payload(s,['named:coast']),api).ok);return s;}
function emptyNamedBoundary(s){const site=s.sites.find(t=>t.id==='coast');site.feedstock=0;site.population=0;const r=s.planetaryTheaters.namedSites.coast;r.captured=0;r.displaced=0;return s;}

test('regional remaining account uses exact listed keys and never world totals or command counters',()=>{
 const s=selectedNamedBoundary(),site=s.sites.find(t=>t.id==='coast');site.feedstock=.25;site.population=0;s.planetaryInvasion.harvestOrder.counters.commands=999;
 const before=structuredClone(s),p=planetaryRegionalCleanupProgress(s,api),v=planetaryHarvestOrderView(s,api);assert.equal(p.remainingStockKg,.25);assert.equal(p.remainingPeople,0);assert.equal(p.sourcesExhausted,false);assert.equal(p.unresolvedSources,1);assert.equal(p.phase,'blocked');assert(p.issues.some(x=>/below one kilogram/.test(x.reason)));assert(v.remainingStockKg>p.remainingStockKg);assert.equal(v.regionalProgress.remainingStockKg,.25);assert.deepEqual(s,before);
 const html=planetaryRegionalCleanupStatus(p,{enabled:true});assert.match(html,/positive remainder/);assert.match(html,/not cleared/);assert.match(html,/remains authorized/);assert.doesNotMatch(html,/data-action|data-invasion-review/);
});

test('strictly empty listed sources are exhausted without silently stopping or declaring the world complete',()=>{
 const s=emptyNamedBoundary(selectedNamedBoundary()),before=structuredClone(s),v=planetaryHarvestOrderView(s,api);assert(v.regionalProgress.sourcesExhausted);assert.equal(v.regionalProgress.phase,'sources-exhausted');assert.equal(v.complete,false);assert(v.remainingPeople>0);assert.equal(s.planetaryInvasion.harvestOrder.enabled,true);assert.deepEqual(s,before);
});

test('native paid garrison arrival and return remain pending beyond source exhaustion',()=>{
 const s=selectedNamedBoundary();tick(s,.25,api);let p=planetaryRegionalCleanupProgress(s,api),g=p.duties.find(x=>x.kind==='garrison');assert.equal(g.status,'travelling');assert(g.pending&&g.owned&&g.remainingTravelSeconds>0);assert.equal(g.fuelKg,s.planetaryMetabolism.reservations.find(x=>x.id===g.id).fuelKg);validate(s);
 assert(act(s,'planetary-invasion-harvest-stop',{},api).ok);p=planetaryRegionalCleanupProgress(s,api);g=p.duties.find(x=>x.kind==='garrison');assert.equal(g.status,'returning');assert(g.pending);validate(s);
 const display=emptyNamedBoundary(structuredClone(s)),before=structuredClone(display);p=planetaryRegionalCleanupProgress(display,api);assert(p.sourcesExhausted);assert.equal(p.phase,'settling');assert.equal(p.pendingDutyCount,1);assert.deepEqual(display,before);assert.match(planetaryRegionalCleanupStatus(p),/does not complete travel/);
});

test('stationed guards, arriving garrison fuel, and local incoming cargo are separate exact duties',()=>{
 const s=selectedNamedBoundary();tick(s,.25,api);const r=s.planetaryMetabolism.reservations.find(x=>x.garrisonSiteId==='coast');
 // Authored arrived/supply projection, not simulated arrival or free cargo.
 r.garrisonArrivalAt=s.elapsed;r.garrisonSupply={amountKg:42,arrivalAt:s.elapsed+27};
 s.planetaryMetabolism.shipments.push({id:'authored-listed-cargo',kind:'native-body-supply',siteId:'coast',fromId:id,toId:id,status:'travelling',amountKg:100,loadedKg:20,travelRemainingSeconds:35,returning:false,reason:'Waiting for paid loading.'},{id:'authored-other-site',kind:'native-body-supply',siteId:'uplands',fromId:id,toId:id,status:'travelling',amountKg:999,loadedKg:0,travelRemainingSeconds:5},{id:'authored-incoming-fuel',kind:'fuel',fromId:'eu_atlantic',toId:id,status:'travelling',amountKg:500,loadedKg:500,travelRemainingSeconds:60,returning:false},{id:'authored-other-theater',kind:'fuel',fromId:id,toId:'eu_atlantic',status:'travelling',amountKg:600,loadedKg:600,travelRemainingSeconds:5,returning:false});
 emptyNamedBoundary(s);const before=structuredClone(s),p=planetaryRegionalCleanupProgress(s,api);assert.equal(p.phase,'settling');assert.equal(p.stationedGarrisonCount,1);assert.equal(p.pendingDutyCount,3);assert.equal(p.duties.find(x=>x.kind==='garrison-supply').remainingTravelSeconds,27);assert.equal(p.duties.find(x=>x.id==='authored-listed-cargo').remainingLoadingKg,80);assert.equal(p.duties.find(x=>x.id==='authored-incoming-fuel').relation,'local-body-supply');assert(!p.duties.some(x=>x.id==='authored-other-site'||x.id==='authored-other-theater'));assert.deepEqual(s,before);
 const html=planetaryRegionalCleanupStatus(p);assert.match(html,/not yet a delivered credit/);assert.match(html,/after loading/);assert.match(html,/Stationed tissue keeps its real upkeep/);
});

test('protected residents, custody reservations and story decisions remain unresolved rather than counted as consumption',()=>{
 const s=selectedNamedBoundary(),site=s.sites.find(t=>t.id==='coast');site.population=100;site.feedstock=0;s.evolutionSociety.households=[{id:'authored-protected-household',siteId:'coast',status:'home'}];s.planetaryTheaters.namedSites.coast.captured=3;s.planetaryTheaters.namedSites.coast.displaced=2;s.planetaryCustodyPolicy={default:{mode:'fraction',fraction:1,targetEquivalents:0},theaters:{}};s.event={id:'authored-decision'};
 const before=structuredClone(s),p=planetaryRegionalCleanupProgress(s,api);assert.equal(p.remainingPeople,105);assert.equal(p.protectedPeople,2);assert(p.issues.some(x=>/Protected residents/.test(x.reason)));assert.equal(p.sourcesExhausted,false);assert.equal(p.phase,'blocked');assert(p.issues.some(x=>/current moment/.test(x.reason)));assert(p.issues.some(x=>/neural support|reserved/.test(x.reason)));assert.deepEqual(s,before);
});

test('active capture and processing show remaining native work, not success inferred from receipts',()=>{
 const s=fixture();assert(act(s,start,payload(s),api).ok);tick(s,.25,api);const p=planetaryRegionalCleanupProgress(s,api),capture=p.duties.find(x=>x.kind==='capture'),feed=p.duties.find(x=>x.kind==='feeding');assert(capture&&feed);assert.equal(capture.capturedPeople,0);assert(capture.requestedPeople>0);assert.equal(feed.remainingKg,s.planetaryMetabolism.nodes[id].standingHarvest.limitKg);assert(p.remainingPeople>0);assert.equal(p.sourcesExhausted,false);assert.match(planetaryRegionalCleanupStatus(p),/capture is not consumption/);validate(s);
});

test('remaining return time subtracts actual paid travel progress and unavailable selected accounts never clear',()=>{
 const s=selectedNamedBoundary();s.planetaryWar.assaults.push({id:'authored-returning-duty',kind:'roundup',sourceTheaterId:id,targetTheaterId:id,strongholdSiteId:'coast',status:'returning',returnSeconds:90,travelProgressSeconds:25,requestedPeople:7,capturedPeople:7});const p=planetaryRegionalCleanupProgress(s,api);assert.equal(p.duties.find(x=>x.id==='authored-returning-duty').remainingTravelSeconds,65);
 s.planetaryInvasion.harvestOrder.scope.sourceKeys.push('named:missing-native-source');const missing=planetaryRegionalCleanupProgress(s,api);assert.equal(missing.sourcesExhausted,false);assert(missing.sources.some(x=>x.missing));assert(missing.issues.some(x=>/unavailable/.test(x.reason)));
});
