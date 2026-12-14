import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {ensurePlanetaryTheaters,controlPlanetaryTheaterArea} from '../src/planetary-theaters.js';
import {createPlanetaryWar,planetaryWarActionQuote,planetaryWarHarvestAccess,planetaryWarAction,restorePlanetaryWar} from '../src/planetary-war.js';
import {createPlanetaryMetabolism,restorePlanetaryMetabolism,planetaryFrontierQuote,planetaryFrontierAction} from '../src/planetary-metabolism.js';
import {planetarySectorModel,planetarySectorComponent} from '../src/planetary-sectors.js';
import {frontierSourceAccessPreview} from '../src/planetary-land-preview.js';
import {frontierSourceAccessPanel,assaultFrontagePanel} from '../src/planetary-land-preview-ui.js';
import {biologicalFrontierQuotePanel} from '../src/planetary-frontier-ui.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';

// Authored module boundaries only. No exported save, live campaign, browser,
// native tick or earned-progress claim is used. Explicit action/restore tests
// below exercise only authored local owner boundaries.
function fixture(id='sa_southern'){
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});
 s.event=null;s.lifeStory.pending=null;s.campaign.act=4;s.discoveries.push('planetary_metabolism');s.hiveMutations=undefined;
 for(const site of s.sites){site.owned=true;site.discovered=true;site.owner=null;site.health=1;site.ruined=false;site.biomass=1e12;site.reserve=0;}
 assert(ensurePlanetaryTheaters(s).ok);s.planetaryWar=createPlanetaryWar(s);
 const siteId=id==='as_china'?'meridian':'coast',capitalKg=1e8,fuelKg=capitalKg*.5,reserveKg=capitalKg*.3;
 s.sites.find(t=>t.id===siteId).biomass-=capitalKg+fuelKg+reserveKg;
 const raw=createPlanetaryMetabolism(s);raw.version=1;
 raw.nodes[id]={theaterId:id,createdAt:s.elapsed,roles:{assault:capitalKg*.2,infiltration:0,feeding:capitalKg*.35,freight:capitalKg*.2,defense:capitalKg*.15,synapse:capitalKg*.1},reserveKg,fuelKg,profile:'balanced',commitment:'hold',legacyReachKm2:0,harvestedAreaKm2:0,maintainedSeconds:0,operatingFactor:0,processingRateKgPerSecond:0,freightRateKgPerSecond:0,fuelSpentKg:0,lastReason:'Authored paid historical body.',standingHarvest:null,processingOrder:null,samplingOrder:null,expressions:[]};
 raw.imports.push({sourceType:'site',sourceId:siteId,theaterId:id,capitalKg,fuelKg,reserveKg,count:1,lastAt:s.elapsed,receipt:null});raw.totals.importedKg=capitalKg+fuelKg+reserveKg;s.planetaryMetabolism=restorePlanetaryMetabolism(raw,s);
 return s;
}
function display(){
 const t={id:'sa_southern',name:'Authored front',neighborIds:[],domainId:'south_america',areaKm2:100,controlledAreaKm2:99.75,consumedAreaKm2:0,convertedAreaKm2:0,tissueKg:1e6,physicalAreaKm2:2,stockKg:.375,population:0,captured:0,displaced:0,roles:{assault:200000,defense:150000},reserveKg:100000,fuelKg:20000,namedSites:[],nativeRemainder:null};
 return {visible:true,active:true,theaters:[t],objective:{},profiles:[],roles:[],capabilities:[],sources:[],fronts:[],links:[],shipments:[],operations:[],totals:{},news:[]};
}
const sourceOrder=(id='sa_southern',extra={})=>({theaterId:id,goal:{kind:'watershed',id,amount:30},sourceKgCap:1e6,tissueKgCap:1e5,fuelKgCap:1e4,deadlineSeconds:3600,...extra});
const assaultOrder=(id='sa_southern',extra={})=>({sourceTheaterId:id,targetTheaterId:id,objective:'territory',assaultKg:10000,infiltrationKg:0,defenseKg:1000,fuelKg:100000,areaKm2:.0625,...extra});
const nativeApi={planetaryWarHarvestAccess,planetaryGeneticCapability:()=>({ok:true})};

for(const action of ['planetary-frontier-start','planetary-frontier-redirect'])test(`${action} refusal exposes exact secured, exhausted, converted and remaining-goal arithmetic without mutation`,()=>{
 const s=fixture(),t=s.planetaryTheaters.theaters.sa_southern,body=s.planetaryMetabolism.nodes.sa_southern;
 // Authored exhausted/scorched access stress case; not an earned source history.
 Object.assign(t,{controlledAreaKm2:881.2,consumedAreaKm2:100000.125,convertedAreaKm2:5800.375});
 body.fixedAnatomy=[{targetKind:'theater',targetId:t.id,kind:'membrane',form:'thin',capitalKg:0,broods:[],source:{areaKm2:4.25}}, {targetKind:'theater',targetId:'another-front',capitalKg:0,broods:[],source:{areaKm2:900}}];
 body.fixedAnatomyArchive={sources:{['theater|'+t.id]:{areaKm2:10.125}}};
 const before=structuredClone(s),q=planetaryFrontierQuote(s,action,sourceOrder(),nativeApi);
 assert.equal(q.ok,false);assert.match(q.reason,/Secure new ground/);
 assert.deepEqual(q.sourceAccess,{scope:'theater',securedAreaKm2:881.2,consumedAreaKm2:100000.125,convertedAreaKm2:5800.375,availableAreaKm2:0,priorAbsorbedAreaKm2:10.125,requestedAreaKm2:30,remainingRequestedAreaKm2:19.875,additionalSecuredAreaKm2:100000.125+5800.375+19.875-881.2,clandestine:false,terminalResidueKg:0});
 const html=biologicalFrontierQuotePanel(q,action);
 assert.match(html,/Secured 881\.2 km² − previously exhausted 100000\.125 km² − converted 5800\.375 km²/);
 assert.match(html,/= 19\.875 km² still to absorb/);assert.match(html,/Imports bring material and fuel, but leave this watershed uneaten/);
 const full=planetaryInvasionPanel(display(),{preview:{action,payload:sourceOrder(),quote:q}});
 assert.match(full,/invasion-source-access/);assert.match(full,/Secure new ground/);assert.match(full,new RegExp(`<button data-action="${action}"[^>]* disabled[^>]*>Order unavailable</button>`));
 assert.deepEqual(s,before);
});

test('successful growth preview keeps the native access allowance and existing-source receipts separate from new budgets',()=>{
 const s=fixture(),t=s.planetaryTheaters.theaters.sa_southern;Object.assign(t,{controlledAreaKm2:40,consumedAreaKm2:2.125,convertedAreaKm2:3.25});
 const before=structuredClone(s),q=planetaryFrontierQuote(s,'planetary-frontier-start',sourceOrder(),nativeApi);
 assert(q.ok,q.reason);assert.equal(q.sourceAccess.availableAreaKm2,34.625);assert.equal(q.sourceAccess.remainingRequestedAreaKm2,30);assert.equal(q.sourceAccess.additionalSecuredAreaKm2,0);
 assert.match(biologicalFrontierQuotePanel(q,'planetary-frontier-start'),/34\.625 km² available to absorb/);assert.deepEqual(s,before);
});

test('native source disclosure uses only the connected sector component, never whole-theater totals',()=>{
 const s=fixture('as_china'),m=planetarySectorModel(s,'as_china'),entry=m.sectors.find(x=>x.id===m.frontSectorId);
 for(const x of m.sectors)Object.assign(x,{controlledAreaKm2:0,consumedAreaKm2:0,convertedAreaKm2:0});
 Object.assign(entry,{controlledAreaKm2:3.5,consumedAreaKm2:4.25,convertedAreaKm2:.125});
 // Keep disconnected stock visibly different from the connected access basis.
 const other=m.sectors.find(x=>x!==entry);other.consumedAreaKm2=999;other.convertedAreaKm2=888;
 Object.assign(s.planetaryTheaters.theaters.as_china,{controlledAreaKm2:9999,consumedAreaKm2:111,convertedAreaKm2:222});
 const before=structuredClone(s),a=planetaryWarHarvestAccess(s,'as_china'),component=planetarySectorComponent(s,'as_china',m.frontSectorId,'swarm');assert.deepEqual(component.map(x=>x.id),[entry.id]);
 assert.equal(a.ok,false);assert.equal(a.securedAreaKm2,3.5);assert.equal(a.consumedAreaKm2,4.25);assert.equal(a.convertedAreaKm2,.125);
 const q=planetaryFrontierQuote(s,'planetary-frontier-start',sourceOrder('as_china'),nativeApi);assert.equal(q.ok,false);assert.equal(q.sourceAccess.scope,'connected-sectors');assert.equal(q.sourceAccess.additionalSecuredAreaKm2,30.875);
 assert.match(biologicalFrontierQuotePanel(q,'planetary-frontier-start'),/Connected held sectors/);assert.deepEqual(s,before);
});

test('missing or special source metadata stays honest instead of inventing an exact held-area budget',()=>{
 const input={ok:false,securedAreaKm2:7,allowedHarvestAreaKm2:0},body={},goal={kind:'watershed',id:'a',amount:20},before=structuredClone({input,body,goal});
 const a=frontierSourceAccessPreview(input,body,goal);assert.equal(a.consumedAreaKm2,null);assert.equal(a.convertedAreaKm2,null);assert.equal(a.additionalSecuredAreaKm2,null);assert.match(frontierSourceAccessPanel(a),/breakdown is unavailable/);
 const special=frontierSourceAccessPreview({...input,sectorIds:['patch'],consumedAreaKm2:8,convertedAreaKm2:2,allowedHarvestAreaKm2:.125,clandestine:true,terminalResidueKg:.03125},body,goal),html=frontierSourceAccessPanel(special);
 assert.equal(special.availableAreaKm2,.125);assert.match(html,/concealed feeding patch is included. It grants no held ground/);assert.match(html,/Remaining source allowance: 0\.03125 kg/);
 assert.equal(frontierSourceAccessPreview(input,body,{kind:'position',id:'named',amount:20}),null);
 assert.equal(biologicalFrontierQuotePanel({ok:false},'planetary-frontier-start'),'');assert.deepEqual({input,body,goal},before);
});

function remainderFixture(id='sa_southern'){
 const s=fixture(id),m=planetarySectorModel(s,id),t=m?m.sectors.find(x=>x.id===m.frontSectorId):s.planetaryTheaters.theaters[id];t.controlledAreaKm2=t.initialAreaKm2-.125;
 s.planetaryWar.assaults.push({id:'authored-current-reservation',kind:'assault',sourceTheaterId:'sa_amazon',targetTheaterId:id,status:'fighting',areaKm2:.03125,...(m?{targetSectorId:m.frontSectorId}:{})});
 return s;
}
for(const id of ['sa_southern','as_china'])test(`native assault remainder keeps exact ${id==='as_china'?'sector':'theater'} scope and subtracts current reservations`,()=>{
 const s=remainderFixture(id),p=assaultOrder(id),before=structuredClone(s),q=planetaryWarActionQuote(s,'planetary-assault',p);
 assert(q.ok,q.reason);assert.equal(q.frontage.scope,id==='as_china'?'sector':'theater');assert.equal(q.frontage.requestedAreaKm2,.0625);assert.equal(q.frontage.availableAreaKm2,.09375);assert.equal(q.frontage.conditionalRemainingAreaKm2,.03125);
 assert.match(assaultFrontagePanel(q.frontage),/If the entire assault succeeds, 0\.03125 km² of unreserved ground remains/);assert.match(assaultFrontagePanel(q.frontage),/changes if other forces take or lose ground/);
 if(id==='as_china')assert.match(assaultFrontagePanel(q.frontage),/Other sectors, named sites, people and food remain/);
 assert.deepEqual(s,before);
});

test('over-cap or invalid frontage refusal retains requested and native available values without a false zero remainder',()=>{
 const s=remainderFixture(),before=structuredClone(s);
 for(const value of [.125,1000000,0,-1,NaN]){
  const q=planetaryWarActionQuote(s,'planetary-assault',assaultOrder('sa_southern',{areaKm2:value}));assert.equal(q.ok,false);assert.equal(q.frontage.availableAreaKm2,.09375);assert.equal(q.frontage.conditionalRemainingAreaKm2,null);assert.equal(q.frontage.requestedAreaKm2,Number.isFinite(value)?value:null);assert.match(assaultFrontagePanel(q.frontage),/selected frontage exceeds/);
 }
 const q=planetaryWarActionQuote(s,'planetary-assault',assaultOrder('sa_southern',{areaKm2:.125}));
 const html=planetaryInvasionPanel(display(),{preview:{action:'planetary-assault',payload:assaultOrder(),quote:q}});assert.match(html,/Target: 0\.125 km².*0\.09375 km² is available/);assert.match(html,/<button data-action="planetary-assault"[^>]* disabled[^>]*>Order unavailable<\/button>/);
 assert.deepEqual(s,before);
});

test('fuel, allocation and route refusals preserve already-known native frontage without granting the order',()=>{
 const s=remainderFixture(),before=structuredClone(s),p=assaultOrder();
 const fuel=planetaryWarActionQuote(s,'planetary-assault',{...p,fuelKg:0});assert.equal(fuel.ok,false);assert(fuel.minimumFuel>0);assert.equal(fuel.frontage.availableAreaKm2,.09375);
 const allocation=planetaryWarActionQuote(s,'planetary-assault',p,{planetaryCombatAllocationQuote:()=>({ok:false,reason:'Authored unavailable allocation'})});assert.equal(allocation.ok,false);assert.equal(allocation.frontage.availableAreaKm2,.09375);
 const route=planetaryWarActionQuote(s,'planetary-assault',{...p,linkId:'nonexistent-passage'});assert.equal(route.ok,false);assert.equal(route.frontage.availableAreaKm2,.09375);
 assert.deepEqual(s,before);
});

test('extracting raids retain frontage limits but never project occupation or cleanup',()=>{
 const s=remainderFixture(),before=structuredClone(s),q=planetaryWarActionQuote(s,'planetary-assault',assaultOrder('sa_southern',{operationMode:'extracting-raid',areaKm2:.125}));
 assert(q.ok,q.reason);assert.equal(q.frontage.availableAreaKm2,.09375);assert.equal(q.frontage.conquersGround,false);assert.equal(q.frontage.conditionalRemainingAreaKm2,null);
 assert.match(assaultFrontagePanel(q.frontage),/takes no ground/);assert.doesNotMatch(assaultFrontagePanel(q.frontage),/If the entire assault succeeds/);assert.deepEqual(s,before);
});

test('named and pursuit preview disclosures cannot imply whole-theater clearance',()=>{
 const f={scope:'named-site',requestedAreaKm2:.0625,availableAreaKm2:.0625,tissueCapacityKm2:1,conquersGround:true,conditionalRemainingAreaKm2:0},before=structuredClone(f),html=assaultFrontagePanel(f);
 assert.match(html,/this named ground/);assert.match(html,/Taking the ground leaves its people and food intact/);assert.doesNotMatch(html,/after existing reservations/);assert.deepEqual(f,before);
 assert.match(assaultFrontagePanel({scope:'none'}),/pursuit hunts a force. It takes no territory/);assert.equal(assaultFrontagePanel(null),'');
});

test('metadata-only quotes preserve native action ledgers and strict owner restore without saving preview fields',()=>{
 const s=fixture(),id='sa_southern';assert(controlPlanetaryTheaterArea(s,id,50,{sourceId:'authored-preview-held-ground'}).ok);
 const growth=sourceOrder(id,{confirm:true}),q=planetaryFrontierQuote(s,'planetary-frontier-start',growth,nativeApi);assert(q.ok,q.reason);assert(q.sourceAccess);
 const before=structuredClone(s),started=planetaryFrontierAction(s,'planetary-frontier-start',growth,nativeApi);assert(started.ok,started.reason);
 const body=s.planetaryMetabolism.nodes[id];assert(!Object.hasOwn(body.frontier,'sourceAccess'));assert.equal(body.frontier.sourceAreaKm2,0);assert.equal(body.reserveKg,before.planetaryMetabolism.nodes[id].reserveKg);assert.equal(s.planetaryTheaters.theaters[id].stockKg,before.planetaryTheaters.theaters[id].stockKg);
 assert.deepEqual(restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s),s.planetaryMetabolism);
 const p=assaultOrder(),quote=planetaryWarActionQuote(s,'planetary-assault',p,nativeApi);assert(quote.ok,quote.reason);assert(quote.frontage);
 const held=s.planetaryTheaters.theaters[id].controlledAreaKm2,roles={...body.roles},fuel=body.fuelKg,ordered=planetaryWarAction(s,'planetary-assault',p,nativeApi);assert(ordered.ok,ordered.reason);
 const order=s.planetaryWar.assaults.find(o=>o.id===ordered.operationId);assert(!Object.hasOwn(order,'frontage'));assert.equal(order.areaKm2,p.areaKm2);assert.equal(order.securedAreaKm2,0);assert.equal(s.planetaryTheaters.theaters[id].controlledAreaKm2,held);assert.equal(body.roles.assault,roles.assault-p.assaultKg);assert.equal(body.roles.defense,roles.defense-p.defenseKg);assert.equal(body.fuelKg,fuel-p.fuelKg);
 assert.deepEqual(restorePlanetaryWar(structuredClone(s.planetaryWar),s),s.planetaryWar);assert.deepEqual(restorePlanetaryMetabolism(structuredClone(s.planetaryMetabolism),s),s.planetaryMetabolism);
});

test('refused native actions retain disclosures but cannot spend tissue, fuel or source',()=>{
 const s=fixture(),before=structuredClone(s),g=planetaryFrontierAction(s,'planetary-frontier-start',{...sourceOrder(),confirm:true},nativeApi);
 assert.equal(g.ok,false);assert(g.sourceAccess);assert.deepEqual(s,before);
 const a=planetaryWarAction(s,'planetary-assault',assaultOrder('sa_southern',{areaKm2:1e10}),nativeApi);assert.equal(a.ok,false);assert(a.frontage);assert.deepEqual(s,before);
});


test('known named-footprint quotes retain their own area even when the actual holding tissue is insufficient',()=>{
 const s=fixture(),site=s.sites.find(x=>x.id==='coast');site.owned=false;site.owner='combine';site.population=1e6;site.industry=100;
 const before=structuredClone(s),p=assaultOrder('sa_southern',{strongholdSiteId:'coast',areaKm2:undefined}),q=planetaryWarActionQuote(s,'planetary-assault',p);
 assert.equal(q.ok,false);assert(q.requiredMassKg>p.assaultKg+p.defenseKg,q.reason);assert.equal(q.frontage.scope,'named-site');assert.equal(q.frontage.requestedAreaKm2,q.frontage.availableAreaKm2);assert(q.frontage.availableAreaKm2>0);assert.equal(q.frontage.conditionalRemainingAreaKm2,null);
 const accepted=planetaryWarActionQuote(s,'planetary-assault',{...p,assaultKg:1e7,defenseKg:1e6,fuelKg:1e7});assert(accepted.ok,accepted.reason);assert.equal(accepted.frontage.scope,'named-site');assert.equal(accepted.frontage.conditionalRemainingAreaKm2,0);assert.match(assaultFrontagePanel(accepted.frontage),/Taking the ground leaves its people and food intact/);
 assert.deepEqual(s,before);
});


test('conditional remainder follows the native numerical tolerance without adding a stricter frontage gate',()=>{
 const s=remainderFixture(),before=structuredClone(s),q=planetaryWarActionQuote(s,'planetary-assault',assaultOrder('sa_southern',{areaKm2:.09375+1e-10}));
 assert(q.ok,q.reason);assert.equal(q.frontage.conditionalRemainingAreaKm2,0);assert.equal(q.frontage.availableAreaKm2,.09375);assert.deepEqual(s,before);
});
