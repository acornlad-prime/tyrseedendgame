import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,step,getView,restoreGame} from '../src/engine.js';
import {planetaryScaleAction,planetaryScaleQuote,planetaryScaleTick,restorePlanetaryScale} from '../src/planetary-scale.js';
import {prepareLawfulPlanetarySource} from '../scripts/helpers/planetary-browser-fixtures.mjs';
import {PLANETARY_PROGRAMMES,planetaryProgrammeRoute,eligibleMigrationEndpoints,planCooperativeReliance,validatedRelianceMilestone,observePlanetaryBootstrap,purchaseFundingPlan,purchaseStockpileTarget,stagedArteryCapacity,advancePurchaseFunding,programmeCommand,advancePlanetaryProgramme} from '../scripts/helpers/planetary-campaign-planner.mjs';
function driver(){
 const state=prepareLawfulPlanetarySource(),calls=[];
 assert.equal(act(state,'reserve',{siteId:'granary',value:3000}).ok,true);
 if(!state.sites.find(t=>t.id==='granary').importPriority)assert.equal(act(state,'supply',{siteId:'granary'}).ok,true);
 // Prepared command-contract fixture, not fresh progression or pair evidence.
 const row={id:'cultivation-partnership',strategy:state.hungerSovereignty.strategy,government:state.hungerSovereignty.government};
 return {state,row,calls,record:{progress:{planetaryProgramme:{version:1,startedAt:state.elapsed}}},view:()=>getView(state,{includePlanning:false}),command:(action,payload)=>{calls.push({action,payload});return act(state,action,payload);}};
}
test('allocates the four distinct original programmes without issuing a policy shortcut',()=>{
 assert.deepEqual(Object.keys(PLANETARY_PROGRAMMES),['cultivation-partnership','parasitism-dominion','migratory-unified','conversion-commonwealth']);
 assert.equal(PLANETARY_PROGRAMMES['parasitism-dominion'].mode,'occupation');
 assert.equal(PLANETARY_PROGRAMMES['conversion-commonwealth'].kind,'conversion');
 assert(PLANETARY_PROGRAMMES['migratory-unified'].roles.includes('industry'));
});
test('waits for the actual original pair without changing state or advancing time',()=>{
 const d=driver();d.row.government='not-current';const before=structuredClone(d.state);
 assert.equal(advancePlanetaryProgramme(d).phase,'await-earned-original-pair');assert.deepEqual(d.state,before);assert.equal(d.calls.length,0);
});
test('issues a quoted paid local seed, never grants growth or time',()=>{
 const d=driver(),before=d.state.elapsed,biomass=d.state.sites.find(t=>t.id==='granary').biomass;
 const result=advancePlanetaryProgramme(d);
 assert.equal(result.phase,'planetary-scale-seed');assert.equal(d.calls.length,1);
 assert.equal(d.state.elapsed,before);assert.equal(d.state.planetaryScale.districts.length,1);
 assert.equal(d.state.planetaryScale.districts[0].capitalKg,500);assert.equal(d.state.sites.find(t=>t.id==='granary').biomass,biomass-1500);
 assert.deepEqual(restoreGame(structuredClone(d.state)),d.state);
});
test('refuses an unquoted or unaffordable action before calling the public command',()=>{
 const d=driver();const result=programmeCommand(d,d.view(),'planetary-scale-seed',{regionId:'domain:asia',sourceSiteId:'granary',role:'cultivation',mode:'service'});
 assert(result.unavailable);assert.equal(d.calls.length,0);
});
test('records a surprising native guard rejection once and blocks repetition after restore',()=>{
 const d=driver(),payload={regionId:'site:granary',sourceSiteId:'granary',role:'cultivation',mode:'service'};let calls=0;
 d.command=()=>{calls++;return {ok:false,message:'A newer native promise refuses this action.'};};
 assert(programmeCommand(d,d.view(),'planetary-scale-seed',payload).blocked);
 d.record=JSON.parse(JSON.stringify(d.record));assert(programmeCommand(d,d.view(),'planetary-scale-seed',payload).blocked);assert.equal(calls,1);
});
test('persists bounded decision cadence and a real simulation ceiling',()=>{
 const d=driver();d.record.progress.planetaryProgramme.nextDecisionAt=d.state.elapsed+10;const before=structuredClone(d.state);
 assert.equal(advancePlanetaryProgramme(d).working,true);assert.equal(d.calls.length,0);assert.deepEqual(d.state,before);
 d.record.progress.planetaryProgramme.startedAt=d.state.elapsed-65001;
 assert.match(advancePlanetaryProgramme(d).blocked,/65,000/);assert.equal(d.calls.length,0);
});

test('global cooperation follows three real continental nodes, migration reaches a different continent',()=>{
 const d=driver(),regions=d.view().planetaryScale.regions,source=regions.find(r=>r.id==='site:granary');
 const coop=planetaryProgrammeRoute('cultivation-partnership',source,regions);
 assert.equal(new Set(coop.domainIds.map(id=>regions.find(r=>r.id===id).continent)).size,3);
 assert.equal(coop.edges.length,3);
 for(const [from,to] of coop.edges)assert(regions.find(r=>r.id===from).neighborIds.includes(to));
 const migration=planetaryProgrammeRoute('migratory-unified',source,regions);
 assert.equal(migration.domainIds.length,2);assert.notEqual(regions.find(r=>r.id===migration.domainIds[0]).continent,regions.find(r=>r.id===migration.domainIds[1]).continent);
 const dominion=planetaryProgrammeRoute('parasitism-dominion',source,regions);assert.equal(dominion.domainIds.length,2);
});

function relianceFixture(){
 const domainIds=['domain:asia','domain:europe','domain:africa'];
 const view={planetaryScale:{regions:domainIds.map(id=>({id,servedPopulation:50000000,networkHealth:1}))},planetaryCivilization:{regions:domainIds.map(regionId=>({regionId,obligationPopulation:0,substitutions:[]})),agreements:domainIds.map(regionId=>({regionId,kind:'service',status:'active',inspection:true,withdrawal:true}))}};
 return {route:{domainIds},view};
}
test('supplementary aid cannot count as reliance; proposes75m explicitly paid changeover across three continents',()=>{
 const {route,view}=relianceFixture(),before=structuredClone(view);
 const p=planCooperativeReliance('cultivation-partnership',route,view,'granary');
 assert.equal(p.ready,false);assert.equal(p.proposals.length,3);assert.equal(p.proposals.reduce((n,p)=>n+p.payload.people,0),75000000);
 assert(p.proposals.every(p=>p.action==='civilization-substitute-services'&&p.payload.sourceSiteId==='granary'));
 assert.deepEqual(view,before);
});
test('pending changeovers are not repaid, and completed receipts require current native dependence',()=>{
 const {route,view}=relianceFixture();
 for(const r of view.planetaryCivilization.regions)r.substitutions=[{status:'commissioning',people:25000000,paid:500000,progress:60}];
 let p=planCooperativeReliance('cultivation-partnership',route,view,'granary');assert.equal(p.proposals.length,0);assert.equal(p.ready,false);
 for(const r of view.planetaryCivilization.regions)Object.assign(r.substitutions[0],{status:'active',progress:120});
 p=planCooperativeReliance('cultivation-partnership',route,view,'granary');assert.equal(p.ready,false);assert.equal(p.proposals.length,0);
 for(const r of view.planetaryCivilization.regions)r.obligationPopulation=25000000;
 assert.equal(planCooperativeReliance('cultivation-partnership',route,view,'granary').ready,true);
 view.planetaryCivilization.regions[0].serviceReliance={remainingPeople:0};
 assert.equal(planCooperativeReliance('cultivation-partnership',route,view,'granary').ready,false,'Direct current restored capacity overrides stale observation');
});
test('coercion, absent inspection or a suspended handover cannot silently manufacture reliance',()=>{
 const {route,view}=relianceFixture();view.planetaryCivilization.agreements[0].inspection=false;
 assert.equal(planCooperativeReliance('cultivation-partnership',route,view,'granary').proposals.length,2);
 view.planetaryCivilization.regions[1].occupation={status:'active'};
 assert.equal(planCooperativeReliance('cultivation-partnership',route,view,'granary').proposals.length,1);
 view.planetaryCivilization.regions[1].substitutions=[{status:'suspended',people:25000000}];
 assert.match(planCooperativeReliance('cultivation-partnership',route,view,'granary').blocked,/suspended/);
 assert.deepEqual(planCooperativeReliance('parasitism-dominion',route,view,'granary'),{ready:true,proposals:[],targets:[]});
});

function independentlyDemonstratedReliance(){return {elapsed:120,assessment:{ready:true,sustainedSeconds:120,sourceStates:[0,30,60,90,120].map((elapsed,i)=>({elapsed,sha256:String(i+1).repeat(64)})),final:{essentialDependentPopulation:10000000,dependentIndependentRegions:2,historicallyCommissionedPeople:10000000,restoredPeople:0}}};}
test('independently sustained paid reliance remains earned after actual human restoration without re-mothballing',()=>{
 const {route,view}=relianceFixture(),proof=independentlyDemonstratedReliance();
 for(const r of view.planetaryCivilization.regions)r.serviceReliance={remainingPeople:0,historicalCommissionedPeople:25000000,pendingPeople:0};
 const before=structuredClone(view),p=planCooperativeReliance('cultivation-partnership',route,view,'granary',proof,150);
 assert.equal(p.ready,true);assert.equal(p.historicalReliance,true);assert.equal(p.currentDependentPeople,0);assert.deepEqual(p.proposals,[]);assert.deepEqual(view,before);
 view.planetaryCivilization.agreements[0].withdrawal=false;
 assert.equal(planCooperativeReliance('cultivation-partnership',route,view,'granary',proof,150).ready,false,'Historical proof cannot replace current independent rights');
 view.planetaryCivilization.agreements[0].withdrawal=true;view.planetaryScale.regions[0].servedPopulation=0;
 assert.equal(planCooperativeReliance('cultivation-partnership',route,view,'granary',proof,150).ready,false,'Historical proof cannot replace current global delivery');
});
test('an asserted reliance flag, short or duplicate native proof, missing paid retirement summary, or future proof cannot unlock readiness',()=>{
 const proof=independentlyDemonstratedReliance();assert.equal(validatedRelianceMilestone(proof,150),true);
 for(const alter of [p=>p.assessment.sourceStates=[],p=>p.assessment.sustainedSeconds=119,p=>p.assessment.sourceStates[1].sha256=p.assessment.sourceStates[0].sha256,p=>p.assessment.final.historicallyCommissionedPeople=0,p=>p.assessment.final.dependentIndependentRegions=1,p=>p.assessment.sourceStates[1].elapsed=31]){
  const invalid=structuredClone(proof);alter(invalid);assert.equal(validatedRelianceMilestone(invalid,150),false);
 }
 assert.equal(validatedRelianceMilestone(proof,119),false);
 const {route,view}=relianceFixture();assert.equal(planCooperativeReliance('cultivation-partnership',route,view,'granary',{elapsed:120,assessment:{ready:true,sustainedSeconds:120}},150).ready,false);
});

test('Dominion uses two populous real domains even when its native source is only200k people',()=>{
 const source={id:'site:coast',domainId:'south_america',population:200000};
 const regions=[source,{id:'domain:south_america',domainId:'south_america',population:440000000,neighborIds:['domain:north_america','domain:africa']},{id:'domain:north_america',domainId:'north_america',population:600000000,neighborIds:['domain:south_america']},{id:'domain:africa',domainId:'africa',population:2000000000,neighborIds:['domain:south_america']}];
 const before=structuredClone(regions),route=planetaryProgrammeRoute('parasitism-dominion',source,regions);
 assert.deepEqual(route.domainIds,['domain:south_america','domain:north_america']);assert.equal(route.regionIds[0],'site:coast');
 assert(route.domainIds.every(id=>regions.find(r=>r.id===id).population>=50000000));assert.deepEqual(regions,before);
});
test('migration selects an actual consent-eligible developed domain, never a200k departure settlement',()=>{
 const regions=[{id:'site:coast',continent:'South America',population:200000},{id:'domain:south_america',continent:'South America',population:440000000},{id:'domain:north_america',continent:'North America',population:600000000}];
 const route={domainIds:['domain:south_america','domain:north_america']};
 assert.deepEqual(eligibleMigrationEndpoints(route,regions),{fromId:'domain:south_america',toId:'domain:north_america'});
 assert(eligibleMigrationEndpoints({domainIds:['site:coast','domain:north_america']},regions).reason,'Small receiving settlement is not the intended distant civilization either');
 const small=regions.map(r=>({...r,population:200000}));assert(eligibleMigrationEndpoints(route,small).reason);
 const unknown=regions.map(r=>({...r,population:null}));assert(eligibleMigrationEndpoints(route,unknown).reason,'Unsurveyed population is not invented');
 const original={id:'regional-order-1',kind:'evacuate',fromId:'domain:south_america',toId:'domain:north_america'};
 assert.deepEqual(eligibleMigrationEndpoints(route,small,[original]),{fromId:original.fromId,toId:original.toId,existingOrderId:original.id},'Resuming an actual paid voyage does not retarget it');
});

test('bootstrap observes earned stock, connected production, paid construction and negotiation before any regional district exists',()=>{
 const source={id:'coast',biomass:160,organCosts:{reef:[280]}};
 const d={state:{elapsed:7117.75,stats:{gathered:16000},projects:[{id:'p1',siteId:'coast',cost:320,progress:20}],planetaryCivilization:{agreements:[{id:'a1',sourceSiteId:'coast',progress:40}]}},record:{progress:{planetaryProgramme:{lastProgressAt:6497.75}}}};
 const view={siteRates:{coast:{gather:1.9,importRate:4,maintenanceFactor:1}}},before=structuredClone(d.state);
 assert.equal(observePlanetaryBootstrap(d,source,view),true);assert.equal(d.record.progress.planetaryProgramme.lastProgressAt,7117.75);assert.deepEqual(d.state,before);
 d.state.elapsed+=10;assert.equal(observePlanetaryBootstrap(d,source,view),false,'A positive forecast alone cannot create earned progress');
 d.state.stats.gathered+=19;assert.equal(observePlanetaryBootstrap(d,source,view),true);
 d.state.projects[0].progress+=10;assert.equal(observePlanetaryBootstrap(d,source,view),true);
 d.state.planetaryCivilization.agreements[0].progress+=10;assert.equal(observePlanetaryBootstrap(d,source,view),true);
 source.biomass+=40;assert.equal(observePlanetaryBootstrap(d,source,view),true);
});
test('bootstrap protects real1500kg seed financing with a native reserve rather than a balance grant',()=>{
 const d=driver();assert.equal(act(d.state,'reserve',{siteId:'granary',value:120}).ok,true);
 const before=d.state.sites.find(t=>t.id==='granary').biomass,elapsed=d.state.elapsed;
 const result=advancePlanetaryProgramme(d);
 assert.equal(result.phase,'fund-regional-bootstrap');assert.deepEqual(d.calls,[{action:'reserve',payload:{siteId:'granary',value:3000}}]);
 assert.equal(d.state.sites.find(t=>t.id==='granary').biomass,before);assert.equal(d.state.elapsed,elapsed);
 assert.deepEqual(d.record.progress.planetaryProgramme.bootstrapFunding,{sourceId:'granary',reserveFloor:3000,active:true});
});

test('purchase funding uses only native affordability metadata and never invents a payer for rights refusal',()=>{
 const districts=[{id:'district-1',regionId:'site:granary',role:'cultivation',stockpileTargetKg:0,biomass:1000}],payload={fromId:'site:granary',toId:'domain:asia'};
 const q={ok:false,requiredCostKg:5000,payerDistrictId:'district-1',payerRegionId:'site:granary'},before=structuredClone(districts);
 assert.equal(purchaseFundingPlan('planetary-scale-link',payload,q,districts).amount,5000);
 assert.equal(purchaseFundingPlan('planetary-scale-link',payload,{ok:false,message:'Rights refused'},districts),null);
 assert.equal(purchaseFundingPlan('planetary-scale-link',payload,{...q,payerRegionId:'domain:africa'},districts),null);
 assert.equal(purchaseFundingPlan('regional-fleet-build',{regionId:'site:granary',count:10},{...q,requiredCostKg:200000},districts).amount,200000);
 assert.equal(purchaseFundingPlan('planetary-scale-link',payload,{...q,requiredCostKg:Infinity},districts),null);assert.deepEqual(districts,before);
});
test('a persisted next-purchase target creates no material, then actual paid adaptation clears its target without replay',()=>{
 const d=driver();for(const role of ['cultivation','circulation','cognition','industry'])assert.equal(act(d.state,'planetary-scale-seed',{regionId:'site:granary',sourceSiteId:'granary',role,mode:'service'}).ok,true);
 step(d.state,1);const district=d.state.planetaryScale.districts.find(x=>x.role==='cultivation'),before=district.biomass;
 const p={action:'planetary-scale-adapt',payload:{districtId:district.id,areaKm2:.001},districtId:district.id,regionId:district.regionId,amount:50,previousTargetKg:0,status:'saving',startedAt:d.state.elapsed,lastProgressAt:d.state.elapsed};
 d.record.progress.planetaryProgramme.purchaseFunding=p;
 assert.equal(programmeCommand(d,d.view(),'planetary-scale-stockpile',{districtId:district.id,amount:50}).working,true);
 assert.equal(district.biomass,before);assert.equal(district.stockpileTargetKg,50);
 const result=advancePurchaseFunding(d,d.view());assert.equal(result.phase,'funded-regional-purchase');
 assert.equal(district.biomass,before-50);assert.equal(district.adaptationStockKg,50);assert.equal(district.stockpileTargetKg,0);
 assert.equal(d.record.progress.planetaryProgramme.purchaseFunding,undefined);assert.equal(d.calls.filter(c=>c.action==='planetary-scale-adapt').length,1);
 assert.equal(advancePurchaseFunding(d,d.view()),null);assert.equal(d.calls.filter(c=>c.action==='planetary-scale-adapt').length,1);
 assert.deepEqual(restoreGame(structuredClone(d.state)),d.state);
});

test('finite purchase pauses competing paid tissue growth, earns liquid funds, and restores only prior growth flags',()=>{
 const d=driver();
 for(const role of ['cultivation','circulation','cognition','industry'])assert.equal(act(d.state,'planetary-scale-seed',{regionId:'site:granary',sourceSiteId:'granary',role,mode:'service'}).ok,true);
 for(const organ of d.state.planetaryScale.districts)assert.equal(act(d.state,'planetary-scale-grow',{districtId:organ.id,targetAreaKm2:2000}).ok,true);
 // Real whole-engine ticks consume the initial paid seed buffers into tissue.
 for(let i=0;i<1100;i++)step(d.state,1);
 const bank=d.state.planetaryScale.districts.find(x=>x.role==='cultivation');
 const industry=d.state.planetaryScale.districts.find(x=>x.role==='industry');
 assert.equal(act(d.state,'planetary-scale-toggle',{districtId:industry.id,growthEnabled:false}).ok,true);
 const payload={districtId:bank.id,areaKm2:bank.areaKm2};
 const first=programmeCommand(d,d.view(),'planetary-scale-adapt',payload);
 assert(first.working);assert(d.record.progress.planetaryProgramme.purchaseFunding,'The real adaptation price exceeds the growing bank liquid store');
 const openingCapital=bank.capitalKg,openingStock=bank.biomass;
 assert.equal(advancePurchaseFunding(d,d.view()).working,true);
 assert(d.state.planetaryScale.districts.every(x=>!x.growthEnabled&&x.operating),'Pause leaves every service organ operating');
 let ticks=0;while(d.record.progress.planetaryProgramme.purchaseFunding&&ticks<600){step(d.state,1);ticks++;if(ticks%10===0){const result=advancePurchaseFunding(d,d.view());assert(!result.blocked,result.blocked);}}
 assert.equal(d.record.progress.planetaryProgramme.purchaseFunding,undefined,'Actual finite purchase is paid without a material grant');
 assert(bank.adaptationCapitalKg+bank.adaptationStockKg>openingStock);assert.equal(bank.capitalKg,openingCapital);
 assert.equal(bank.stockpileTargetKg,0);assert.equal(industry.growthEnabled,false,'Previously paused growth stays paused');
 assert(d.state.planetaryScale.districts.filter(x=>x!==industry).every(x=>x.growthEnabled&&x.operating));
 assert.equal(d.calls.filter(c=>c.action==='planetary-scale-adapt').length,1);
 assert(d.calls.filter(c=>c.action==='planetary-scale-toggle').every(c=>!Object.hasOwn(c.payload,'operating')));
 assert.deepEqual(restoreGame(structuredClone(d.state)),d.state);
});


test('artery increments follow actual pumps and current production rather than a million-per-second end-state bill',()=>{
 const link={fromId:'a',toId:'b',designCapacityKgPerSecond:100,costPerCapacity:10,active:true,health:1,throughput:80};
 const make=(regionId,role,areaKm2,productionRate=0)=>({regionId,role,areaKm2,productionRate,health:1,operating:true,rightsValid:true,operatingFactor:1,growthEnabled:true,targetAreaKm2:2000,upkeepRate:1,serviceRate:1});
 const source=[make('a','cultivation',.2,400),make('a','circulation',.1)];
 assert.equal(stagedArteryCapacity(link,source),100,'No receiver pump means no premature upgrade');
 const ds=[...source,make('b','circulation',.02),make('b','cognition',.02)];
 assert.equal(stagedArteryCapacity(link,ds),100,'Low current demand fits the paid artery');
 ds[2].areaKm2=.1;ds[3].areaKm2=.1;
 assert.equal(stagedArteryCapacity(link,ds),200,'Buy a useful doubling, not an enormous final artery');
 const poor=structuredClone(ds);poor[0].productionRate=.01;
 assert.equal(stagedArteryCapacity({...link,costPerCapacity:1000},poor),100,'A tiny actual producer cannot be frozen saving an enormous upgrade');
 const mature=ds.map(x=>({...x,areaKm2:2000,targetAreaKm2:4000,productionRate:x.role==='cultivation'?3000000:0}));
 assert(stagedArteryCapacity({...link,designCapacityKgPerSecond:1000000},mature)>1000000,'The method does not cap the final global network');
});


test('staged artery recommendation pays the exact native capital and increases only purchased design capacity',()=>{
 // Isolated prepared regional-module contract test, not fresh campaign evidence.
 const s=createGame();s.campaign.act=4;s.hungerSovereignty.strategy='cultivation';
 Object.assign(s.sites.find(x=>x.id==='granary'),{owned:true,discovered:true,health:1,biomass:20000});
 const command=(action,payload)=>{const result=planetaryScaleAction(s,action,payload);assert.equal(result.ok,true,result.reason||result.message);return result;};
 for(const role of ['cultivation','circulation','cognition'])command('planetary-scale-seed',{regionId:'site:granary',sourceSiteId:'granary',role,mode:'service'});
 const bank=s.planetaryScale.districts[0];command('planetary-scale-supply',{districtId:bank.id,amount:10000});
 s.elapsed++;planetaryScaleTick(s,1);
 command('planetary-scale-link',{fromId:'site:granary',toId:'domain:asia',sourceSiteId:'granary',mode:'service'});
 for(const role of ['cultivation','circulation','cognition'])command('planetary-scale-seed',{regionId:'domain:asia',sourceSiteId:'granary',role,mode:'service'});
 for(const organ of s.planetaryScale.districts)command('planetary-scale-grow',{districtId:organ.id,targetAreaKm2:2000});
 const link=s.planetaryScale.links[0];let capacity=link.designCapacityKgPerSecond;
 for(let i=0;i<9000&&capacity<=link.designCapacityKgPerSecond;i++){s.elapsed++;planetaryScaleTick(s,1);capacity=stagedArteryCapacity(link,s.planetaryScale.districts);}
 assert(capacity>link.designCapacityKgPerSecond,'Actual grown anatomy eventually warrants a paid capacity increment');
 const payload={linkId:link.id,capacityKgPerSecond:capacity};let q=planetaryScaleQuote(s,'planetary-scale-link-grow',payload);
 for(const organ of s.planetaryScale.districts)command('planetary-scale-toggle',{districtId:organ.id,growthEnabled:false});
 command('planetary-scale-stockpile',{districtId:bank.id,amount:q.cost+1000});
 for(let i=0;i<600&&!q.ok;i++){s.elapsed++;planetaryScaleTick(s,1);q=planetaryScaleQuote(s,'planetary-scale-link-grow',payload);}
 assert(q.ok,q.reason);const before=bank.biomass,capital=link.capitalKg;
 command('planetary-scale-link-grow',payload);
 assert.equal(bank.biomass,before-q.cost);assert.equal(link.capitalKg,capital+q.cost);assert.equal(link.designCapacityKgPerSecond,capacity);
 assert.doesNotThrow(()=>restorePlanetaryScale(s.planetaryScale,s));
});


test('native maintenance headroom repairs exact-price harvest plateau without discounting a purchase',()=>{
 // Isolated regional-module fixture, never a fresh campaign result.
 const s=createGame();s.campaign.act=4;s.hungerSovereignty.strategy='cultivation';
 Object.assign(s.sites.find(x=>x.id==='granary'),{owned:true,discovered:true,health:1,biomass:20000});
 const command=(action,payload)=>{const q=planetaryScaleAction(s,action,payload);assert(q.ok,q.reason);};
 for(const role of ['cultivation','circulation','cognition'])command('planetary-scale-seed',{regionId:'site:granary',sourceSiteId:'granary',role,mode:'service'});
 const bank=s.planetaryScale.districts[0],payload={fromId:'site:granary',toId:'domain:asia',sourceSiteId:'granary'};
 command('planetary-scale-stockpile',{districtId:bank.id,amount:5000});
 for(let i=0;i<2800;i++){s.elapsed++;planetaryScaleTick(s,1);}
 assert(bank.biomass<5000&&bank.biomass>4999,'Native operating debits leave the exact-price store short');
 const denied=planetaryScaleQuote(s,'planetary-scale-link',payload);assert.equal(denied.ok,false);assert.equal(denied.requiredCostKg,5000);
 const persisted={amount:5000,previousTargetKg:0};const target=purchaseStockpileTarget(persisted,bank),beforeTarget=bank.biomass;
 assert(target>5000);command('planetary-scale-stockpile',{districtId:bank.id,amount:target});assert.equal(bank.biomass,beforeTarget,'A raised target grants no material');
 for(let i=0;i<30;i++){s.elapsed++;planetaryScaleTick(s,1);}
 const q=planetaryScaleQuote(s,'planetary-scale-link',payload);assert.equal(q.ok,true);assert.equal(q.cost,5000);
 const before=bank.biomass;command('planetary-scale-link',payload);assert.equal(bank.biomass,before-5000);assert.equal(s.planetaryScale.links[0].capitalKg,5000);
 assert.doesNotThrow(()=>restorePlanetaryScale(s.planetaryScale,s));
});
