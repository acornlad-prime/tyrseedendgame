import {planetaryStarterBudget} from '../src/planetary-starter-budget.js';
import {planetaryLocalReceipts} from '../src/planetary-local-receipts.js';
import {starterAuthored,starterApi} from './helpers/planetary-starter-authored.js';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryInvasionPanel,planetaryInvasionMap,planetaryInvasionFormPayload,planetaryNuclearWarnings} from '../src/planetary-invasion-ui.js';
import {createGame,act,restoreGame} from '../src/engine.js';
import {planetaryInvasionView} from '../src/planetary-invasion.js';
import {hungerUnificationPanel} from '../src/hunger-unification-ui.js';
import {revealSectionTarget} from '../src/compact-navigation-ui.js';

const capacities=(population=30,displaced=10)=>({population:{people:population,captured:0,reason:'Secure the actual ground first.'},displaced:{people:displaced,captured:0,reason:'Secure the actual ground first.'}});
function view(){
 const t={id:'sa_southern',name:'Southern Cone',latitude:-36,longitude:-65,neighborIds:['sa_amazon'],domainId:'south_america',areaKm2:100,controlledAreaKm2:30,consumedAreaKm2:20,convertedAreaKm2:10,tissueKg:1e6,physicalAreaKm2:2,stockKg:9000,population:100,captured:0,displaced:10,roles:{assault:200000,infiltration:0,feeding:350000,freight:200000,defense:150000,synapse:100000},reserveKg:100000,fuelKg:20000,availableReserveKg:90000,reserveFloorKg:10000,upkeepFuelKgPerSecond:30,processingCapacityKgPerSecond:1500,processingRateKgPerSecond:1000,commitment:'resupply',standingHarvest:{enabled:true,sourceSiteId:null,sourceDomainId:null,limitKg:9000,processedKg:4000},captureCapacity:capacities(),namedSites:[{siteId:'uplands',name:'Named Uplands',discovered:true,controlled:true,feedstockKg:4000,population:80,availablePopulation:60,protectedPopulation:20,captured:0,displaced:5,captureCapacity:capacities(60,5),garrison:{reservationId:'g1',defenseKg:10000,fuelKg:400,supplied:true,arrived:true,returnAt:null,pendingSupplyKg:0}}],nativeRemainder:{domainId:'south_america',stockKg:7000,availableStockKg:7000,population:40,availablePopulation:35,protectedPopulation:5,captured:0,displaced:4,disabledReason:'',captureCapacity:capacities(35,4)}};
 return {visible:true,active:true,theaters:[t,{...t,id:'sa_amazon',name:'Amazon',longitude:-55,physicalAreaKm2:8,namedSites:[],nativeRemainder:null}],objective:{title:'Break out',description:'Use the actual body.'},profiles:[{id:'balanced',name:'Balanced'}],roles:[{id:'defense',name:'Boundary bodies',description:'Exclusive tissue, never counted twice.'}],capabilities:[],sources:[],fronts:[],links:[{id:'artery-internal-1',fromId:'sa_southern',toId:'sa_amazon',capitalKg:40000,health:1,distanceKm:1000,capacityKgPerSecond:1200,reverseCapacityKgPerSecond:800}],shipments:[{id:'cargo1',linkId:'artery-internal-1',fromId:'sa_southern',toId:'sa_amazon',kind:'reserve',status:'travelling',amountKg:10000,loadedKg:2500,travelRemainingSeconds:80}],operations:[],totals:{tissueKg:2e6,physicalAreaKm2:10,harvestedKg:1000,population:200},news:[]};
}
const unescape=x=>x.replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&amp;','&');
const forms=html=>[...html.matchAll(/data-invasion-form="([^"]+)" data-invasion-base="([^"]+)" data-invasion-form-id="([^"]+)"/g)].map(m=>({action:m[1],payload:JSON.parse(unescape(m[2])),id:m[3]}));

test('current native campaign view renders without body-dependent map references',()=>{
 const s=restoreGame(JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-invasion-v044/earned-pre-promotion-v1.json.gz.b64',import.meta.url),'utf8').trim(),'base64'))));
 assert.equal(act(s,'planetary-invasion-begin').ok,true);
 const html=planetaryInvasionPanel(planetaryInvasionView(s));
 assert.match(html,/id="planetary-invasion"/);assert.match(html,/Native ground/);assert.doesNotMatch(html,/undefined|NaN/);
});
test('theater, named and native remainder capture orders retain their exact source and living pools',()=>{
 const html=planetaryInvasionPanel(view()),capture=forms(html).filter(f=>f.action==='planetary-roundup');
 assert.equal(capture.length,6);
 for(const f of capture)assert.equal(f.payload.sourceTheaterId,'sa_southern');
 assert.equal(capture.filter(f=>f.payload.strongholdSiteId==='uplands').length,2);
 assert.equal(capture.filter(f=>f.payload.sourceDomainId==='south_america').length,2);
 assert.deepEqual(new Set(capture.map(f=>f.payload.peopleSource)),new Set(['population','displaced']));
 assert.match(html,/data-invasion-field="areaKm2"/);assert.match(html,/data-invasion-field="people" type="number" min="1" step="1"/);
 assert.match(html,/Captured people stay alive|Captives remain alive/);
});
test('named garrison supply and withdrawal are reviewed; released source processing is explicit',()=>{
 const v=view();v.theaters[0].namedSites[0].captured=3;v.theaters[0].nativeRemainder.captured=4;
 const html=planetaryInvasionPanel(v),orders=forms(html);
 assert(orders.some(f=>f.action==='planetary-invasion-resupply-garrison'&&f.payload.siteId==='uplands'));
 assert(orders.some(f=>f.action==='planetary-invasion-release-garrison'&&f.payload.siteId==='uplands'));
 assert(orders.some(f=>f.action==='planetary-metabolism-process'&&f.payload.sourceDomainId==='south_america'&&f.payload.confirm===true));
 assert(orders.some(f=>f.action==='planetary-metabolism-harvest'&&f.payload.sourceDomainId==='south_america'&&f.payload.confirm===true));
 assert.match(html,/protected by existing living identity commitments/);assert.match(html,/same original regional source/);
});
test('native remainder blockers and returning garrisons do not offer an enabled review',()=>{
 const v=view();v.theaters[0].nativeRemainder.disabledReason='Finish the actual earlier paid tract.';v.theaters[0].namedSites[0].garrison.returnAt=100;v.theaters[0].namedSites[0].garrison.supplied=false;
 const html=planetaryInvasionPanel(v);
 for(const id of ['harvest-remainder-sa_southern','roundup-remainder-sa_southern-population','garrison-supply-uplands','garrison-withdraw-uplands'])assert.match(html,new RegExp(`data-invasion-review="${id}" disabled`));
 assert.match(html,/Finish the actual earlier paid tract/);assert.match(html,/returning to its source body/);
});
test('area glyphs scale with actual footprint, while location dots have fixed size',()=>{
 const v=view(),html=planetaryInvasionMap(v,'sa_southern');
 const fills=[...html.matchAll(/data-region-mask="[^"]+"[^>]+data-area-km2="([^"]+)" data-coverage-fraction="([^"]+)"/g)].filter(m=>[2,8].includes(Number(m[1]))).map(m=>Number(m[2]));
 assert.equal(fills.length,3);assert(Math.abs(fills[1]/fills[0]-4)<1e-9);
 assert.equal([...html.matchAll(/class="invasion-map-marker"[^>]+r="4"/g)].length,2);
 assert.match(html,/invasion-land-exhausted" style="width:20%/);assert.match(html,/invasion-land-held" style="width:30%/);assert.match(html,/invasion-land-network" style="width:2%/);
 v.theaters[0].physicalAreaKm2=.000001;const tiny=planetaryInvasionMap(v,'sa_southern');assert.match(tiny,/0\.000001 km²/);
});
test('actual artery expansion and loading backlog are exposed without technical IDs in captions',()=>{
 const html=planetaryInvasionPanel(view()),orders=forms(html);
 assert(orders.some(f=>f.action==='planetary-metabolism-repair'&&f.payload.linkId==='artery-internal-1'&&f.payload.theaterId==='sa_southern'));
 assert.match(html,/7\.5 t remains to load/);assert.match(html,/2\.5 t of 10 t loaded/);assert.match(html,/80 native seconds of travel remain after loading/);assert.match(html,/Repair or enlarge this supply artery/);
 assert.doesNotMatch(html,/>[^<>]*artery-internal-1[^<>]*</);
});
test('review refuses missing or failed quotes and displays capture consequences with actual allocation',()=>{
 const v=view(),preview={action:'planetary-roundup',payload:{people:10},quote:{ok:true,kind:'roundup',people:10,defenseKg:1000,fuelKg:100,duration:24,minimumFuel:8}};
 const html=planetaryInvasionPanel(v,{preview});assert.match(html,/10 living people to capture and hold, not consume/);assert.match(html,/Anatomy committed: boundary 1 t/);
 preview.quote={ok:false,reason:'No actual supplied custody.'};assert.match(planetaryInvasionPanel(v,{preview}),/No actual supplied custody/);
 preview.quote=null;assert.match(planetaryInvasionPanel(v,{preview}),/No current native quote permits this order/);
});
test('payload parser preserves scope, typed numeric choices and confirmation without mutating base data',()=>{
 const form={dataset:{invasionBase:'{"sourceDomainId":"south_america","confirm":true}',invasionForm:'planetary-metabolism-process',invasionFormId:'native-process'},querySelectorAll:()=>[{dataset:{invasionField:'people'},type:'number',value:'17'}]};
 const result=planetaryInvasionFormPayload({closest:()=>form});assert.deepEqual(result,{action:'planetary-metabolism-process',payload:{sourceDomainId:'south_america',confirm:true,people:17},formId:'native-process'});
 assert.equal(planetaryInvasionFormPayload({closest:()=>null}),null);
});
test('paid reconnaissance exposes its real payload without revealing undiscovered names or claiming conquest',()=>{
 const v=view(),t=v.theaters[0];t.roles.infiltration=10000;t.namedSites.push({siteId:'hidden-ground',name:'Hidden Named Place',discovered:false});
 v.operations.push({id:'survey1',kind:'recon',sourceTheaterId:t.id,targetTheaterId:t.id,status:'deploying',initialMassKg:5000,initialFuelKg:1000,fuelSpentKg:10,lostKg:0,route:{travelSeconds:120},travelProgressSeconds:20,reconSiteIds:['hidden-ground'],discoveredSiteIds:[]});
 const html=planetaryInvasionPanel(v),order=forms(html).find(f=>f.action==='planetary-recon');
 assert.deepEqual(order.payload,{theaterId:'sa_southern'});assert.match(html,/data-invasion-field="infiltrationKg" type="number" min="1000"/);
 assert.doesNotMatch(html,/Hidden Named Place/);assert.match(html,/Reconnaissance/);assert.match(html,/100 native seconds of survey travel remain/);
 assert.match(html,/discovery grants no land, material or people/);
 const preview={action:'planetary-recon',payload:{theaterId:t.id},quote:{ok:true,kind:'recon',unknownContactCount:1,returnSeconds:120,infiltrationKg:5000,fuelKg:1000}};
 assert.match(planetaryInvasionPanel(v,{preview}),/120 native seconds for its funded return/);
});
test('immature brood has separate biological, shared-work and historical accounts with one management disclosure',()=>{
 const v=view(),t=v.theaters[0];v.elapsed=100;
 Object.assign(t,{immatureKg:10000,maturingWorkKg:4000,remainingMaturationWorkKg:16000,maturedKg:3000,maturationRateKgPerSecond:25,workPriority:'transport',broods:[{createdAt:0,readyAt:135,workKg:4000}]});
 const html=planetaryInvasionPanel(v),orders=forms(html);
 assert.match(html,/Mature field anatomy<\/dt><dd>1 kt/);assert.match(html,/Immature brood<\/dt><dd>10 t/);
 assert.match(html,/biological readiness in 35 native seconds/);assert.match(html,/4,000 work-kg completed/);assert.match(html,/16,000 work-kg remains to be performed/);
 assert.match(html,/3 t has matured from broods so far/);assert.match(html,/Current priority: Transport: 50% freight, 25% brood development/);
 assert.equal([...html.matchAll(/<summary>Manage growth and shared work<\/summary>/g)].length,1);
 assert(orders.some(f=>f.action==='planetary-metabolism-priority'&&f.payload.theaterId===t.id));assert(orders.some(f=>f.action==='planetary-metabolism-recycle-brood'&&f.payload.theaterId===t.id));
 assert.match(html,/cannot feed, fight or carry cargo until mature/);assert.match(html,/80% returns to local reserve, 20% becomes waste/);
 const before=planetaryInvasionMap(v,t.id),changed=structuredClone(v);changed.theaters[0].immatureKg=1e15;
 assert.equal(planetaryInvasionMap(changed,t.id).match(/data-region-mask="sa_southern"[^>]+/)[0],before.match(/data-region-mask="sa_southern"[^>]+/)[0]);
});
test('recycling review reports native recovered reserve, waste and fuel rather than promising mature growth',()=>{
 const preview={action:'planetary-metabolism-recycle-brood',payload:{theaterId:'sa_southern',amountKg:1000},quote:{ok:true,amountKg:1000,costKg:20,recoveredKg:800,wasteKg:200}};
 const html=planetaryInvasionPanel(view(),{preview});assert.match(html,/Field fuel cost: 20 kg/);assert.match(html,/800 kg returns to local reserve; 200 kg is lost as waste/);assert.match(html,/Mature anatomy does not increase/);
});
test('paid blockade disables exposed repair and unprotected cargo but permits reviewing an actual escorted convoy',()=>{
 const v=view(),l=v.links[0],t=v.theaters[0];t.arteryGuardKg=75000;
 l.arteryAccess={blocked:true,loadingFactor:0,travelFactor:0,repairFactor:0,blockadePowerKg:200000,guardPowerKg:75000,reason:'A supplied patrol holds this witnessed route.'};
 const html=planetaryInvasionPanel(v);
 assert.match(html,/Route blockaded/);assert.match(html,/A supplied patrol holds this witnessed route/);assert.match(html,/Loading: 0% of capacity. Travel: 0% of supplied speed/);
 assert.match(html,/Human blockade strength: 200 t tissue-equivalent; supplied route guards: 75 t/);
 for(const id of ['repair-artery-internal-1','ship-artery-internal-1'])assert.match(html,new RegExp(`data-invasion-review="${id}" disabled`));
 assert.doesNotMatch(html,/data-invasion-review="found-artery-internal-1" disabled/);
 assert.match(html,/75 t of this body’s boundary tissue is assigned to active arteries, leaving 75 t/);
 assert.match(html,/data-invasion-field="defenseKg" type="number" min="1000" step="any" value="37500"/);
 l.arteryAccess={...l.arteryAccess,blocked:false,loadingFactor:.4,travelFactor:.4};
 const slowed=planetaryInvasionPanel(v);assert.match(slowed,/Route contested/);assert.match(slowed,/Loading: 40% of capacity/);assert.match(slowed,/data-invasion-review="repair-artery-internal-1" disabled/);assert.doesNotMatch(slowed,/data-invasion-review="ship-artery-internal-1" disabled/);
});
test('world harvest appears only at the final act or while its issued work remains active',()=>{
 const v=view();v.harvestOrder={enabled:false,stopping:false,complete:false,startReason:'',remainingStockKg:100000,remainingPeople:40,lastReason:'Awaiting authorization.',nodes:[],reasons:[],counters:{},description:'One source per paid body.'};
 assert.doesNotMatch(planetaryInvasionPanel(v),/class="invasion-world-harvest"/);
 v.proof={war:{defeated:true}};const html=planetaryInvasionPanel(v),order=forms(html).find(f=>f.action==='planetary-invasion-harvest-start');
 assert.deepEqual(order.payload,{confirm:true});assert.match(html,/killing them through powered processing/);assert.match(html,/may remove local preservation floors/);assert.match(html,/does not buy genetics, create routes, found bodies or purchase the fleet/);
 assert.equal([...html.matchAll(/class="invasion-world-harvest"/g)].length,1);assert.match(html,/100 t native source remains; 40 independent people remain on Earth or in transit/);
 v.harvestOrder.enabled=true;v.proof.war.defeated=false;v.harvestOrder.reasons=[{theaterId:'sa_amazon',reason:'A protected identity needs its existing paid outcome.'}];
 const active=planetaryInvasionPanel(v);assert.match(active,/data-action="planetary-invasion-harvest-stop"/);assert.match(active,/Stop world harvest now/);assert.match(active,/Amazon: A protected identity needs its existing paid outcome/);assert(!forms(active).some(f=>f.action==='planetary-invasion-harvest-start'));
 v.harvestOrder.enabled=false;v.harvestOrder.stopping=true;assert.match(planetaryInvasionPanel(v),/Stopping issued work/);
});
test('world-harvest preview explicitly authorizes irreversible outcomes and native later costs',()=>{
 const preview={action:'planetary-invasion-harvest-start',payload:{confirm:true,commitment:'resupply'},quote:{ok:true,name:'Authorize world harvest',costKg:0}};
 const html=planetaryInvasionPanel(view(),{preview});assert.match(html,/Earth’s eligible remaining sources/);assert.match(html,/killing them through powered processing/);assert.match(html,/Each subsequent native order still pays its real costs/);assert.match(html,/Protected identities remain explicit decisions/);
});
test('finale separates offworld and incorporated survivors without adding the included native-census subset',()=>{
 const v=view();v.totals.population=37;v.finale={paidKg:0,targetKg:1e12,matureKg:0,ready:false,blockers:[],cradles:[],survivors:{escapedOffworldPeople:12,incorporatedLivingPeople:60,incorporatedNativeCensusPeople:20,unresolvedEarthPeople:7,unresolvedTransitPeople:9,unlocatedPeople:3}};
 const html=planetaryInvasionPanel(v);
 assert.match(html,/Living independent people<\/dt><dd>37<\/dd>/);
 assert.match(html,/12 people remain alive beyond Earth/);assert.match(html,/60 other living incorporation outcomes retain their original recorded terms/);
 assert.match(html,/None of these outcomes is counted as consumed/);assert.match(html,/20 are already included in the native census. This is a subset/);
 assert.doesNotMatch(html,/80 people remain alive within incorporated/);
 assert.match(html,/7 on Earth, 9 in transit, and 3 with unconfirmed locations/);
});
test('first-body discovery selects the actual paid-front theater and never offers raw seeding',()=>{
 const v=view();for(const t of v.theaters){t.tissueKg=0;t.immatureKg=0;}
 v.fronts=[{id:'earned-front',name:'Existing paid southern front',theaterIds:['sa_amazon']}];v.sources=[{id:'uplands',name:'Raw local reserve',theaterIds:['sa_southern']}];
 const html=planetaryInvasionPanel(v);assert.match(html,/<option value="sa_amazon" selected>/);assert.match(html,/Begin here by transferring an existing paid field front below/);
 assert(forms(html).some(f=>f.action==='planetary-metabolism-import-front'&&f.payload.theaterId==='sa_amazon'));assert(!forms(html).some(f=>f.action==='planetary-metabolism-seed'));
 const elsewhere=planetaryInvasionPanel(v,{selectedId:'sa_southern'});assert.match(elsewhere,/data-invasion-select="sa_amazon">Inspect the paid front in Amazon/);assert.match(elsewhere,/no planetary body exists here to launch an assault or shipment/);assert.doesNotMatch(elsewhere,/Transfer an existing paid field front below/);
 assert(!forms(elsewhere).some(f=>f.action==='planetary-metabolism-seed'));
});

test('protected resident navigation uses only authoritative native visibility and exact selected site',()=>{
 const v=view(),site=v.theaters[0].namedSites[0];site.garrison=null;
 site.identityControls={visible:false,reason:'Restore actual local command access.'};
 let html=planetaryInvasionPanel(v);assert.match(html,/Restore actual local command access/);assert.doesNotMatch(html,/data-section="hunger-unification"/);
 site.identityControls={visible:true,reason:''};html=planetaryInvasionPanel(v);
 assert.match(html,/data-tab="life" data-inspect-site="uplands" data-section="hunger-unification"/);
 assert.match(html,/Assign an exclusive local garrison below, let it arrive, and keep it supplied/);
 assert.match(html,/not an automatic identity change/);assert.match(html,/World harvest cannot decide their identities for you/);
 assert(!forms(html).some(f=>f.action.startsWith('life-unification-')));
 site.discovered=false;site.name='Unlocated Household Ground';html=planetaryInvasionPanel(v);
 assert.doesNotMatch(html,/Unlocated Household Ground|data-section="hunger-unification"/);
});
test('existing native identity panel has a reachable section anchor without replacing its actions',()=>{
 const v={visible:true,siteName:'Known local site',stage:'Establish the native front',remaining:2,unified:0,embodied:0,front:null,jobs:[],orders:[],tissues:[],actions:[{label:'Native decision',action:'life-unification-unify',payload:{siteId:'uplands',count:2},quote:{reason:'Resolve the current encounter.'}}]};
 const html=hungerUnificationPanel({}, {hungerUnification:v});assert.match(html,/id="hunger-unification"/);assert.match(html,/data-action="life-unification-unify"/);assert.match(html,/Resolve the current encounter/);
 const parent={tagName:'DETAILS',open:false,parentElement:null},calls=[];
 const target={tagName:'SECTION',parentElement:parent,querySelector:()=>null,scrollIntoView:()=>calls.push('scroll'),focus:()=>calls.push('focus')};
 assert.equal(revealSectionTarget({getElementById:id=>id==='hunger-unification'?target:null},'hunger-unification'),target);assert.equal(parent.open,true);assert.deepEqual(calls,['scroll','focus']);
 assert.equal(hungerUnificationPanel({}, {hungerUnification:{visible:false}}),'');
});
test('planetary account distinguishes actual held mass from costs, losses, exports and native-body header',()=>{
 const v=view();v.proof={body:{localReserveKg:12345,fieldFuelKg:9876,inputKg:100000,importedKg:20000,ecologyInputKg:70000,personInputKg:10000,heldKg:50000,spentKg:50000,fuelBurnedKg:10000,wasteKg:15000,tissueLostKg:3000,cargoLostKg:2000,exportedKg:20000,balanceErrorKg:-0.000003,conserved:true}};
 const html=planetaryInvasionPanel(v);
 assert.match(html,/Planetary material account/);assert.match(html,/separate from the native-body food and power/);assert.match(html,/not a freely shared global purse/);
 assert.match(html,/Still held within this metabolism<\/dt><dd>50,000 kg/);assert.match(html,/Burned as fuel<\/dt><dd>10,000 kg/);assert.match(html,/Exported out of this metabolism<\/dt><dd>20,000 kg/);
 assert.match(html,/Difference: -0.000003 kg/);assert.match(html,/not food consumed again/);assert.match(html,/balances within its conservation tolerance/);
 v.proof.body.conserved=false;assert.match(planetaryInvasionPanel(v),/native material ledger does not balance/);
});

test('paid pursuit selects only projected arrived formations and never asks for territorial frontage',()=>{
 const v=view(),t=v.theaters[0];t.pursuitTargets=[{id:'local-force-1',theaterId:t.id,personnel:400,equipmentUnits:300,supplied:true,operationName:'Defend refuge',committed:false},{id:'local-force-2',theaterId:t.id,personnel:200,equipmentUnits:150,supplied:false,operationName:'Hold position',committed:true}];
 const html=planetaryInvasionPanel(v),order=forms(html).find(f=>f.id==='pursuit-'+t.id);
 assert.deepEqual(order.payload,{sourceTheaterId:t.id,targetTheaterId:t.id,objective:'pursuit'});
 const form=html.match(/<div data-invasion-form="planetary-assault"[^>]+data-invasion-form-id="pursuit-sa_southern">([\s\S]*?)Review cost and consequences/)[1];
 assert.match(form,/data-invasion-field="targetFormationId"/);assert.match(form,/<option value="local-force-2"[^>]*disabled/);assert.match(form,/data-invasion-field="assaultKg"/);assert.match(form,/data-invasion-field="fuelKg"/);assert.doesNotMatch(form,/areaKm2|strongholdSiteId/);
 assert.match(html,/grants no land, food or living captives/);assert.match(html,/real retreat can escape this local engagement/);
 t.pursuitTargets[0].committed=true;assert.match(planetaryInvasionPanel(v),/data-invasion-review="pursuit-sa_southern" disabled/);
 t.pursuitTargets=[];assert(!forms(planetaryInvasionPanel(v)).some(f=>f.id==='pursuit-'+t.id));
});
test('pursuit review and active work report actual attrition rather than a timed territorial win',()=>{
 const v=view();v.operations=[{id:'pursuit1',kind:'assault',objective:'pursuit',targetFormationId:'force1',sourceTheaterId:'sa_southern',targetTheaterId:'sa_southern',status:'fighting',initialMassKg:50000,lostKg:500,fuelSpentKg:100,humanEquipmentDestroyedUnits:17,areaKm2:0,progressKm2:0}];
 const preview={action:'planetary-assault',payload:{objective:'pursuit',targetFormationId:'force1'},quote:{ok:true,targetFormationId:'force1',targetEquipmentUnits:400,minimumSeconds:120,areaKm2:0,assaultKg:50000,fuelKg:3000}};
 const html=planetaryInvasionPanel(v,{preview});assert.match(html,/Pursue this arrived field formation/);assert.match(html,/400 conventional materiel units/);assert.match(html,/not a timed guarantee of victory/);assert.match(html,/Formation pursuit/);assert.match(html,/17 conventional materiel units destroyed in this pursuit/);assert.doesNotMatch(html,/0 of 0 km² advanced/);
 preview.quote={ok:false,reason:'The actual formation has left this theater.'};const denied=planetaryInvasionPanel(v,{preview});assert.match(denied,/actual formation has left/);assert.doesNotMatch(denied,/target currently holds 0|attrition time: 0/);
});

test('native-body supply uses actual site cargo, preserves editable quote amounts and blocks duplicate delivery',()=>{
 const v=view(),t=v.theaters[0],site=t.namedSites[0];t.siteSupplyTargets=[{siteId:site.siteId,name:site.name,controlled:true,payload:{theaterId:t.id,siteId:site.siteId,amountKg:1000},nativeReserveKg:25,quote:{ok:false,reason:'Pay this cargo above the local maintenance buffer.'},pendingShipmentId:null}];
 let html=planetaryInvasionPanel(v),order=forms(html).find(f=>f.id==='native-supply-uplands');assert.deepEqual(order.payload,{theaterId:t.id,siteId:site.siteId});assert.equal(order.action,'planetary-metabolism-supply-site');
 assert.match(html,/Existing native-body reserve: 25 kg/);assert.match(html,/Current quote for 1 t: Pay this cargo/);assert.match(html,/data-invasion-field="amountKg" type="number" min="1" step="any" value="1000"/);
 assert.doesNotMatch(html,/data-invasion-review="native-supply-uplands" disabled/);assert.match(html,/data-tab="body" data-inspect-site="uplands">Inspect this native body/);
 t.siteSupplyTargets[0].pendingShipmentId='cargo1';assert.match(planetaryInvasionPanel(v),/data-invasion-review="native-supply-uplands" disabled/);
 t.siteSupplyTargets[0].pendingShipmentId=null;site.garrison.supplied=false;assert.match(planetaryInvasionPanel(v),/Maintain this destination’s exact arrived, fuel-supplied garrison/);
 site.controlled=false;assert(!forms(planetaryInvasionPanel(v)).some(f=>f.id==='native-supply-uplands'));
 site.controlled=true;site.discovered=false;assert(!forms(planetaryInvasionPanel(v)).some(f=>f.id==='native-supply-uplands'));
});
test('native supply review separates escrowed cargo, immediate fuel and progressive work fuel',()=>{
 const preview={action:'planetary-metabolism-supply-site',payload:{theaterId:'sa_southern',siteId:'uplands',amountKg:1000},quote:{ok:true,sourceName:'Southern Cone',destinationName:'Named Uplands',amountKg:1000,departureFuelKg:10,workFuelKg:20,freightWorkKg:2000,fuelCostKg:30,costKg:1030,minimumLoadingSeconds:20,minimumTravelSeconds:40,duration:60,distanceKm:50,travelSeconds:40}};
 const html=planetaryInvasionPanel(view(),{preview});assert.match(html,/Paid now: 1 t cargo from reserve and 10 kg departure fuel/);assert.match(html,/consume 20 kg additional fuel through 2,000 shared work-kg/);assert.match(html,/future work fuel is not charged a second time up front/);assert.match(html,/local bank receives nothing until arrival/);assert.doesNotMatch(html,/Up-front material cost: 1.03 t/);
});
test('local supply shipments name their native destination, expose paid recall and never pretend a world loop',()=>{
 const v=view(),sh={id:'native1',kind:'native-body-supply',siteId:'uplands',fromId:'sa_southern',toId:'sa_southern',status:'travelling',loadedKg:250,amountKg:1000,travelRemainingSeconds:50,paidFuelKg:10,transportWorkKg:250,workFuelKg:2.5,returning:false,reason:'Waiting for shared freight.',recallQuote:{ok:true}};v.shipments=[sh];
 let html=planetaryInvasionPanel(v);assert.match(html,/data-invasion-shipment="native1"/);assert.match(html,/Native-body supply to Named Uplands/);assert.match(html,/250 kg of 1 t loaded/);assert.match(html,/destination’s native bank has not received this pending cargo/);assert.doesNotMatch(html,/Usable biomass toward Southern Cone/);
 let recall=forms(html).find(f=>f.id==='native-recall-native1');assert.deepEqual(recall,{action:'planetary-metabolism-recall-site-supply',payload:{shipmentId:'native1'},id:'native-recall-native1'});
 sh.recallQuote={ok:false,reason:'Restore the sending body’s actual return fuel.'};assert.match(planetaryInvasionPanel(v),/data-invasion-review="native-recall-native1" disabled/);
 sh.returning=true;sh.returnFuelKg=4;html=planetaryInvasionPanel(v);assert.match(html,/Native-body cargo returning from Named Uplands to Southern Cone/);assert.match(html,/4 kg return fuel paid/);assert(!forms(html).some(f=>f.id==='native-recall-native1'));
 const preview={action:'planetary-metabolism-recall-site-supply',payload:{shipmentId:'native1'},quote:{ok:true,amountKg:1000,costKg:4,returnFuelKg:4,returnSeconds:50,remainingWorkKg:500}};html=planetaryInvasionPanel(v,{preview});assert.match(html,/Return fuel cost: 4 kg/);assert.match(html,/cargo already travelling is not refunded remotely/);assert.match(html,/Where: Named Uplands/);
});

test('trillion-scale sources receive a formatted capacity-sized starter instead of percentage-scale cargo',()=>{
 const v=view(),t=v.theaters[0],l=v.links[0];t.tissueKg=1e15;t.reserveKg=t.availableReserveKg=t.fuelKg=1e15;t.roles={assault:2e14,infiltration:0,feeding:3.5e14,freight:2e14,defense:1.5e14,synapse:1e14};l.capacityKgPerSecond=25000;
 const html=planetaryInvasionPanel(v),slice=id=>{const begin=html.indexOf(`data-invasion-form-id="${id}"`);return html.slice(begin,html.indexOf(`data-invasion-review="${id}"`,begin));},fields=id=>Object.fromEntries([...slice(id).matchAll(/data-invasion-field="([^"]+)" type="number"[^>]*value="([^"]+)"/g)].map(x=>[x[1],Number(x[2])]));
 const cargo=fields('ship-artery-internal-1'),founder=fields('found-artery-internal-1');assert.equal(cargo.amountKg,3e6);assert(founder.capitalKg+founder.fuelKg+founder.reserveKg<=3e6+1);assert(founder.capitalKg>0);assert(founder.fuelKg<1e6);assert(founder.reserveKg<1e6);
 assert.match(html,/Capacity-sized cargo: 3 kt usable biomass/);assert.match(html,/Ready to review/);assert.match(slice('found-artery-internal-1'),/<details class="invasion-advanced-amounts"><summary>Optional: edit exact kilograms and allocation/);assert.doesNotMatch(slice('ship-artery-internal-1'),/ max=/);
 const input={closest:()=>({dataset:{invasionBase:'{"linkId":"artery-internal-1","fromId":"sa_southern"}',invasionForm:'planetary-metabolism-ship',invasionFormId:'ship-artery-internal-1'},querySelectorAll:()=>[{dataset:{invasionField:'amountKg'},type:'number',value:'10000000000000'}]})};assert.equal(planetaryInvasionFormPayload(input).payload.amountKg,1e13);
});
test('transport preview exposes native loading, queue, travel and bottleneck without guaranteeing arrival',()=>{
 const q={ok:true,kind:'tissue',amountKg:1e10,capitalKg:8e9,carriedFuelKg:1e9,carriedReserveKg:1e9,costKg:50,fuelKg:50,loadingCapacityKgPerSecond:1000,arteryCapacityKgPerSecond:1000,freightCapacityKgPerSecond:10000,synapseCapacityKgPerSecond:20000,bindingConstraint:'artery',queueKg:2000,queueSeconds:2,loadingSeconds:1e7,travelSeconds:80,duration:10000082,estimateNote:'Current allocation only; supplied capacity and competing work can change arrival.'};
 const preview={action:'planetary-metabolism-found',payload:{linkId:'artery-internal-1',fromId:'sa_southern',capitalKg:8e9,fuelKg:1e9,reserveKg:1e9},quote:q};let html=planetaryInvasionPanel(view(),{preview});
 assert.match(html,/Binding constraint: artery/);assert.match(html,/Quoted loading capacity: 1 t\/s/);assert.match(html,/Existing loading queue: 2 t, at least 2 native seconds/);assert.match(html,/10,000,000 native seconds .* loading, then 80 native seconds/);assert.match(html,/Current-allocation arrival estimate/);assert.match(html,/native days/);assert.match(html,/paid upgrade of that limiting component/);assert.match(html,/Departure fuel cost: 50 kg/);assert.match(html,/Current allocation only/);assert.match(html,/Commit this order/);
 q.loadingCapacityKgPerSecond=0;q.loadingSeconds=null;q.travelSeconds=null;q.duration=null;q.queueSeconds=null;html=planetaryInvasionPanel(view(),{preview});assert.match(html,/Current-allocation arrival estimate: No finite estimate/);assert.doesNotMatch(html,/Current-allocation arrival estimate: 0 native seconds/);
});
test('a founder committed on one route never hides an independent adjacent route',()=>{
 const v=view();v.links.push({...v.links[0],id:'alternative-artery',toId:'sa_amazon'});v.shipments.push({id:'old-huge-founder',linkId:'artery-internal-1',fromId:'sa_southern',toId:'sa_amazon',kind:'tissue',status:'travelling',amountKg:1e13,loadedKg:1e8,travelRemainingSeconds:120});
 const html=planetaryInvasionPanel(v);assert(forms(html).some(f=>f.id==='found-alternative-artery'));assert.doesNotMatch(html,/data-invasion-review="found-alternative-artery" disabled/);assert.match(html,/backlog would take/);
});
test('ordinary artery recall exposes only the native action and distinguishes source-held from departed cargo',()=>{
 const v=view(),sh=v.shipments[0];Object.assign(sh,{recallAction:'planetary-metabolism-recall-shipment',recallQuote:{ok:true},loadingCapacityKgPerSecond:1000,arteryCapacityKgPerSecond:1000,freightCapacityKgPerSecond:1200,synapseCapacityKgPerSecond:1800,bindingConstraint:'artery',remainingLoadingKg:7500,loadingSeconds:7.5,travelSeconds:80,queueKg:0,queueSeconds:0,duration:87.5});
 let html=planetaryInvasionPanel(v);assert.deepEqual(forms(html).find(f=>f.id==='recall-cargo1'),{action:'planetary-metabolism-recall-shipment',payload:{shipmentId:'cargo1'},id:'recall-cargo1'});assert.match(html,/Current-allocation arrival estimate: 87.5 native seconds/);
 const preview={action:sh.recallAction,payload:{shipmentId:sh.id},quote:{ok:true,sourceHeld:true,amountKg:10000,returnFuelKg:0,costKg:0,returnFuelFromCargoKg:0,sourceFuelKg:0,travelSeconds:0}};html=planetaryInvasionPanel(v,{preview});assert.match(html,/It has not departed/);assert.match(html,/spent outbound fuel and losses stay spent/);
 preview.quote={...preview.quote,sourceHeld:false,travelSeconds:null,costKg:30,returnFuelFromCargoKg:10,sourceFuelKg:20};html=planetaryInvasionPanel(v,{preview});assert.match(html,/Return estimate: No finite estimate/);assert.match(html,/10 kg from the carried pack and 20 kg from the sending body/);assert.match(html,/No cargo or tissue is refunded remotely/);
 sh.returning=true;html=planetaryInvasionPanel(v);assert.match(html,/Usable biomass returning to Southern Cone/);assert(!forms(html).some(f=>f.id==='recall-cargo1'));
});
test('observed native-force pursuit pairs exact group and site without an ownership or identity action',()=>{
 const v=view(),t=v.theaters[0];t.nativePursuitTargets=[{id:'native-force1',groupId:'native-force1',siteId:'uplands',siteName:'Named Uplands',capitalKg:2000,carriedSupplyKg:100,readiness:.8,supplied:true,committed:false}];
 let html=planetaryInvasionPanel(v);const order=forms(html).find(f=>f.id==='native-pursuit-sa_southern');assert.deepEqual(order.payload,{sourceTheaterId:t.id,targetTheaterId:t.id,objective:'pursuit'});assert.match(html,/<option value="native-force1"[^>]*data-invasion-target-site="uplands"/);assert.match(html,/does not decide protected civilian identities/);
 const base={dataset:{invasionBase:JSON.stringify(order.payload),invasionForm:order.action,invasionFormId:order.id},querySelectorAll:()=>[{dataset:{invasionField:'targetNativeGroupId'},type:'select-one',value:'native-force1',selectedOptions:[{dataset:{invasionTargetSite:'uplands'}}]}]};const payload=planetaryInvasionFormPayload({closest:()=>base}).payload;assert.equal(payload.targetNativeGroupId,'native-force1');assert.equal(payload.targetSiteId,'uplands');assert(!('targetFormationId' in payload));assert(!('areaKm2' in payload));
 t.nativePursuitTargets[0].committed=true;assert.match(planetaryInvasionPanel(v),/data-invasion-review="native-pursuit-sa_southern" disabled/);
 v.operations=[{id:'native-op',kind:'assault',objective:'pursuit',targetNativeGroupId:'native-force1',targetSiteId:'uplands',sourceTheaterId:t.id,targetTheaterId:t.id,status:'fighting',initialMassKg:10000,lostKg:10,fuelSpentKg:20,nativeCapitalDestroyedKg:400,nativeSupplyDestroyedKg:60}];html=planetaryInvasionPanel(v,{preview:{action:'planetary-assault',payload,quote:{ok:true,nativeInitialCapitalKg:2000,minimumSeconds:120,route:{distanceKm:400,travelSeconds:40}}}});assert.match(html,/observed native group holds 2 t military capital/);assert.match(html,/400 kg native military capital and 60 kg carried supply destroyed/);assert.doesNotMatch(html,/0 conventional materiel units destroyed/);
});

test('zero-capacity routes do not advertise a ready zero-mass starter or block another supplied route',()=>{
 const v=view(),first=v.links[0];first.capacityKgPerSecond=0;v.links.push({...first,id:'supplied-alternative',capacityKgPerSecond:1200});
 const html=planetaryInvasionPanel(v),begin=html.indexOf('data-invasion-form-id="found-artery-internal-1"'),part=html.slice(begin,html.indexOf('data-invasion-review="found-artery-internal-1"',begin));
 assert.match(part,/Starter unavailable with current capacity or stores/);assert.match(part,/The local body cannot afford this starter/);assert.doesNotMatch(part,/Ready to review/);assert.match(html,/data-invasion-review="found-supplied-alternative" >/);
});

test('sibling strongholds show their actual owner, established capital and hostile-conquest consequence',()=>{
 const v=view(),t=v.theaters[0],site=t.namedSites[0];site.controlled=false;t.nativeStrongholds=[{siteId:site.siteId,name:site.name,ownerId:'sibling',ownerName:'Bracken',nativeBodyCapitalKg:45000,suppliedDefenseKg:12000}];
 let html=planetaryInvasionPanel(v);assert.match(html,/Named Uplands · Bracken’s established body/);assert.match(html,/Local owner: Bracken/);assert.match(html,/45 t of established anatomy and stationed military capital; 12 t tissue-equivalent supplied defense/);assert.match(html,/not a human state or unclaimed ecology/);assert.match(html,/Attack Bracken’s established body/);
 assert.deepEqual(forms(html).find(f=>f.id==='stronghold-uplands').payload,{sourceTheaterId:t.id,targetTheaterId:t.id,strongholdSiteId:site.siteId,objective:'territory'});
 const preview={action:'planetary-assault',payload:{strongholdSiteId:site.siteId},quote:{ok:true,strongholdOwnerId:'sibling',strongholdOwnerName:'Bracken',nativeStrongholdCapitalKg:45000,description:'Hostile conquest of Bracken’s actual local body. Its paid anatomy is destroyed only after the supplied battle; other holdings, people and feedstock are not awarded.'}};html=planetaryInvasionPanel(v,{preview});assert.match(html,/Hostile conquest of Bracken’s body/);assert.match(html,/not freely available source stock/);assert.match(html,/other holdings, people and feedstock are not awarded/);
 site.discovered=false;html=planetaryInvasionPanel(v);assert.doesNotMatch(html,/Bracken|Named Uplands/);
});

test('named household capture is explicit, source-exact and blocked by the canonical native reason',()=>{
 const v=view(),t=v.theaters[0],site=t.namedSites[0];site.householdCaptures=[{householdId:'known-family',siteId:site.siteId,memberIds:['elder','younger'],people:2,ok:true,reason:''}];
 let html=planetaryInvasionPanel(v),order=forms(html).find(f=>f.id==='household-capture-known-family');
 assert.deepEqual(order.payload,{theaterId:t.id,siteId:site.siteId,householdId:'known-family',memberIds:['elder','younger']});assert.equal(order.action,'planetary-roundup');
 assert.match(html,/Capture named residents · 2 people/);assert.match(html,/holds them alive; no meeting or cooperation is required/);assert.match(html,/Standing world harvest never makes this identity decision/);
 site.householdCaptures[0].ok=false;site.householdCaptures[0].reason='The exact paid garrison has not arrived.';html=planetaryInvasionPanel(v);assert.match(html,/data-invasion-review="household-capture-known-family" disabled/);assert.match(html,/The exact paid garrison has not arrived/);
 site.discovered=false;assert(!forms(planetaryInvasionPanel(v)).some(f=>f.id==='household-capture-known-family'));
});
test('unheld contacts are secured with paid travel without inventing hostile owners',()=>{
 const v=view(),t=v.theaters[0],site=t.namedSites[0];site.controlled=false;t.unheldContacts=[{siteId:site.siteId,name:site.name,contactKind:'unheld'}];
 const html=planetaryInvasionPanel(v),order=forms(html).find(f=>f.id==='stronghold-'+site.siteId);assert.equal(order.action,'planetary-assault');assert.equal(order.payload.strongholdSiteId,site.siteId);assert.match(html,/Secure this unheld ground/);assert.match(html,/not a battle against an invented enemy/);assert.doesNotMatch(html,/Attack this named stronghold/);
});
test('artery maturation keeps active capital separate and exposes only endpoint-owned unfinished recovery',()=>{
 const v=view(),l=v.links[0];v.elapsed=100;Object.assign(l,{pendingCapitalKg:10000,pendingRepairKg:3000,pendingGrowthKg:7000,constructionWorkKg:4000,remainingConstructionWorkKg:16000,constructionReadyAt:140,constructionRateKgPerSecond:0,constructionReason:'Shared work awaits actual field fuel.',constructionBroods:[{payerTheaterId:'sa_southern',capitalKg:3000},{payerTheaterId:'sa_amazon',capitalKg:7000}]});
 const html=planetaryInvasionPanel(v),recycle=forms(html).find(f=>f.id==='recycle-artery-'+l.id);assert.deepEqual(recycle.payload,{linkId:l.id,theaterId:'sa_southern'});assert.match(html,/40 t mature active artery tissue/);assert.match(html,/Unfinished artery tissue · 10 t/);assert.match(html,/4,000 work-kg already funded; 16,000 remains unfunded/);assert.match(html,/40 native seconds from now/);assert.match(html,/Shared work awaits actual field fuel/);
 const preview={action:'planetary-metabolism-repair',payload:{linkId:l.id,theaterId:'sa_southern'},quote:{ok:true,costKg:10000,maturationSeconds:120,constructionWorkKg:20000,queuedConstructionWorkKg:16000,workFuelKg:160,minimumConstructionSeconds:null,currentActiveCapitalKg:40000,pendingCapitalKg:10000,currentCapacityKgPerSecond:1200,addedArteryCapacityKgPerSecond:100,repairKg:3000,growthKg:7000}};
 const rendered=planetaryInvasionPanel(v,{preview});assert.match(rendered,/Current estimate: No finite estimate/);assert.match(rendered,/160 kg work fuel is spent progressively/);assert.match(rendered,/Pending tissue grants no capacity/);
});
test('final outcomes distinguish erased independent identity from other living incorporation terms',()=>{
 const v=view();v.finale={survivors:{escapedOffworldPeople:5,incorporatedLivingPeople:12,incorporatedNativeCensusPeople:3},populationOutcomes:{identityEndedHiveLives:4,documentedConsumedPeople:10,documentedOtherDeaths:2,captives:1,displaced:3},cradles:[],blockers:[]};
 const html=planetaryInvasionPanel(v);assert.match(html,/4 former people persist as unified living hive tissue and memory, without independent identity/);assert.match(html,/8 other living incorporation outcomes retain their original recorded terms/);assert.match(html,/Documented consumption: 10 people/);assert.doesNotMatch(html,/people remain alive within incorporated hive tissue/);
});

test('mature reclamation has a bounded maintenance starter, exact edits and native retained-core forecast',()=>{
 const v=view(),t=v.theaters[0];Object.assign(t,{reclaimingKg:0,reclaimedKg:0,reclaimRateKgPerSecond:0,upkeepFuelKgPerSecond:30,roles:{feeding:300000,freight:200000,synapse:100000,defense:400000}});v.roles=Object.keys(t.roles).map(id=>({id,name:id}));
 const html=planetaryInvasionPanel(v),order=forms(html).find(f=>f.id==='reclaim-'+t.id);assert.deepEqual(order.payload,{theaterId:t.id,confirm:true});assert.equal(order.action,'planetary-metabolism-reclaim');assert.match(html,/Small maintenance starter:/);assert.match(html,/data-invasion-field="role"/);assert.match(html,/immediately stops supporting coverage/);assert.doesNotMatch(html,/NaN|undefined/);
 const preview={action:order.action,payload:{...order.payload,role:'defense',amountKg:1000},quote:{ok:true,amountKg:1000,costKg:1000,reserveYieldKg:550,netFuelYieldKg:240,fuelBurnKg:160,wasteKg:50,workKg:20000,processingCapacityKgPerSecond:100,estimatedDuration:200,duration:200,tissueKgAfter:999000,thinCoverageKm2After:1.998,coverageLostKm2:.002,upkeepFuelKgPerSecondAfter:29.97,launchWorkCapacityKgPerSecondAfter:100,remainingRoles:t.roles}};
 const review=planetaryInvasionPanel(v,{preview});assert.match(review,/Mature tissue removed from its role now: 1 t/);assert.match(review,/550 kg local reserve and 240 kg net fuel/);assert.match(review,/160 kg burns to perform the work and 50 kg becomes waste/);assert.match(review,/launch-support work capacity: 100 kg\/s/);
 preview.quote={...preview.quote,ok:false,reason:'Leave a small living feeding core.',estimatedDuration:null};const blocked=planetaryInvasionPanel(v,{preview});assert.match(blocked,/Leave a small living feeding core/);assert.match(blocked,/estimate No finite estimate/);assert.match(blocked,/data-action="planetary-metabolism-reclaim"[^>]*disabled/);
 t.reclaimingKg=500;t.reclaimOrder={status:'working',remainingKg:500,processedKg:500,lostKg:0,reason:'Retained machinery is working.'};const active=planetaryInvasionPanel(v);assert(forms(active).some(f=>f.action==='planetary-metabolism-cancel-reclaim'));assert(!forms(active).some(f=>f.action==='planetary-metabolism-reclaim'));
});

test('selected-theater plans share existing attention, expose native offers and preserve soft overextension',()=>{
 const v=view(),t=v.theaters[0];v.cognition={attention:{capacity:8,used:12,overextended:true},sourceSummary:{limitation:'Memories are local and historical, not secret orders.'},nodes:[{theaterId:t.id,matureNeuralKg:10000,coordinationFactor:.6,stealthFactor:.3,frontFactor:.7,focusMode:'routine',focusOptions:[{id:'routine',name:'Share attention',action:'planetary-cognition-focus',payload:{theaterId:t.id,mode:'routine'}},{id:'instinct',name:'Simple instincts',action:'planetary-cognition-focus',payload:{theaterId:t.id,mode:'instinct'}}],plans:[{id:'plan1',name:'Old local plan',status:'paused',reason:'Real fuel is missing.',preparedSeconds:10,preparationSeconds:30,effect:0,workKg:100,fuelKg:8,sourceLabels:['Earlier local memory'],sourceConfidence:.5,cancelAction:'planetary-cognition-cancel',cancelPayload:{planId:'plan1'}}],offers:[{id:'warning-dispersal',name:'Prepare to scatter',description:'Coordinate real dispersal.',attention:1,preparationSeconds:30,action:'planetary-cognition-plan',payload:{theaterId:t.id,kind:'warning-dispersal'},quote:{ok:true,warning:'Attention is stretched.'}}]},{theaterId:'sa_amazon',offers:[{name:'Hidden other theater plan'}]}]};
 const html=planetaryInvasionPanel(v),orders=forms(html);assert.equal([...html.matchAll(/class="invasion-cognition"/g)].length,1);assert.match(html,/All components combined: 12 attention demand \/ 8 capacity/);assert.match(html,/complex work frays rather than forbidding another body/);assert.match(html,/data-invasion-priorities="true"/);assert.match(html,/Change shared research and front priorities/);assert.match(html,/Real fuel is missing/);assert.doesNotMatch(html,/Hidden other theater plan/);
 assert(orders.some(f=>f.action==='planetary-cognition-plan'&&f.payload.kind==='warning-dispersal'));assert(orders.some(f=>f.action==='planetary-cognition-cancel'&&f.payload.planId==='plan1'));assert(orders.some(f=>f.action==='planetary-cognition-focus'&&f.payload.theaterId===t.id));assert.doesNotMatch(html,/data-invasion-review="plan-sa_southern-warning-dispersal" disabled/);
 const preview={action:'planetary-cognition-plan',payload:{theaterId:t.id,kind:'warning-dispersal'},quote:{ok:true,attention:1,expectedAttentionFactor:.5,preparationSeconds:30,preparationWorkKgPerSecond:10,workKgPerSecond:4,fuelKgPerSecond:.032,sources:[{label:'Earlier local memory'}],warning:'Attention is stretched.'}};const review=planetaryInvasionPanel(v,{preview});assert.match(review,/does not impose a hard plan-slot limit/);assert.match(review,/Continued work: 4 work-kg\/s/);assert.match(review,/Attention is stretched/);
});

test('idle neural plans retain their paid history and display the native automatic-resume reason',()=>{
 const v=view(),t=v.theaters[0];v.cognition={nodes:[{theaterId:t.id,plans:[{id:'idle-plan',name:'Coordinate a convoy',status:'idle',description:'Coordinate actual cargo.',reason:'No eligible cargo remains. This plan uses no attention or work until cargo returns.',preparedSeconds:30,preparationSeconds:30,effect:0,workKg:450,fuelKg:3.6,cancelAction:'planetary-cognition-cancel',cancelPayload:{planId:'idle-plan'}}]}]};
 const html=planetaryInvasionPanel(v);assert.match(html,/Coordinate a convoy · idle/);assert.match(html,/No eligible cargo remains. This plan uses no attention or work until cargo returns/);assert.match(html,/30 of 30 native preparation seconds/);assert.match(html,/450 work-kg and 3.6 kg fuel actually spent/);assert(forms(html).some(f=>f.action==='planetary-cognition-cancel'&&f.payload.planId==='idle-plan'));
});

test('neural retention selects actual custody instead of digestion and preserves distinct finite accounting',()=>{
 const v=view(),t=v.theaters[0];v.neuralHarvest={inputKg:4500,heldKg:4000,lostKg:500,foodCreditedKg:0,nodes:[{theaterId:t.id,matureKg:3000,developingKg:1000,effectiveMatureKg:1500,connected:false,lostKg:500,historicalPeople:100,lastReason:'Local neural maintenance is limited.'}],actions:[{action:'planetary-neural-harvest',payload:{theaterId:t.id,siteId:'uplands',people:2,confirm:true},quote:{ok:true}},{action:'planetary-neural-harvest',payload:{theaterId:t.id,siteId:'unlocated',people:2,confirm:true},quote:{ok:true}}]};v.proof={body:{inputKg:0,heldKg:0,spentKg:0}};
 const html=planetaryInvasionPanel(v),orders=forms(html).filter(f=>f.action==='planetary-neural-harvest');assert.equal(orders.length,1);assert.deepEqual(orders[0].payload,{theaterId:t.id,siteId:'uplands',people:2,confirm:true});assert.match(html,/Disconnected: no contribution to distant shared attention/);assert.match(html,/100 former identities entered this meld historically/);assert.match(html,/Separate retained-neural account: 4.5 t input = 4 t living tissue held \+ 500 kg lost/);
 const preview={action:orders[0].action,payload:orders[0].payload,quote:{ok:true,people:2,retainedKg:90,foodKg:0,maturationWorkKg:180,workFuelKg:1.44,minimumMaturationSeconds:120,upkeepFuelKgPerSecond:.0027}};const review=planetaryInvasionPanel(v,{preview});assert.match(review,/2 captive identities end permanently/);assert.match(review,/Food yield: 0 kg/);assert.match(review,/not independent citizens/);assert.doesNotMatch(review,/2 living people to consume through explicit powered processing/);
});

test('strategic warnings use actual response presets, known terrain and no hidden arsenal inventory',()=>{
 const v=view(),t=v.theaters[0];v.elapsed=100;const offers=['intercept','disperse'].map(response=>({action:'planetary-nuclear-respond',payload:{warningId:'warn1',response,defenseKg:20000,fuelKg:400},quote:{ok:true}}));v.nuclear={warnings:[{id:'warn1',targetTheaterId:t.id,commandTheaterId:'sa_amazon',impactAt:160,status:'launched',responseOffers:offers}],responses:[],arsenals:[{theaterId:t.id,name:'Known emergency command',operational:true,launchedSalvos:2,remainingSalvos:999}],fallout:[{theaterId:t.id,areaKm2:10,severity:.2,injuryKg:1000}]};
 const html=planetaryInvasionPanel(v),orders=forms(html).filter(f=>f.action==='planetary-nuclear-respond');assert.equal(orders.length,2);assert.deepEqual(orders[0].payload,offers[0].payload);assert.match(html,/impact in 60 native seconds/);assert.match(html,/10 km² contaminated ground; severity 20%/);assert.match(html,/2 salvos observed launched/);assert.doesNotMatch(html,/999 salvos|remainingSalvos/);assert.match(html,/Neither grants immunity/);assert.match(html,/existing Body → Feeding and genetics tree/);
 offers[1].quote={ok:false,reason:'Physical dispersal needs an actually secured local footprint.'};const blocked=planetaryInvasionPanel(v);assert.match(blocked,/Physical dispersal needs an actually secured local footprint/);assert.doesNotMatch(blocked,/data-invasion-review="nuclear-warn1-disperse" disabled/);
 const preview={action:'planetary-nuclear-respond',payload:offers[0].payload,quote:{ok:true,response:'intercept',minimumDefenseKg:1000,minimumFuel:400,defenseKg:20000,fuelKg:400,preparationSeconds:45,remainingWarningSeconds:30}};const review=planetaryInvasionPanel(v,{preview});assert.match(review,/Response preparation: 45 native seconds. Impact warning remaining: 30 native seconds/);assert.match(review,/A partial response is not full protection/);
 v.nuclear.responses=[{strikeId:'warn1',theaterId:t.id,kind:'intercept',progressSeconds:5,preparationSeconds:45,initialDefenseKg:20000,lostKg:0,fuelSpentKg:100,recoverAt:null}];assert(!forms(planetaryInvasionPanel(v)).some(f=>f.action==='planetary-nuclear-respond'));
});

test('existing genetic expressions show paid maintenance and work tradeoffs without a second biology tree',()=>{
 const v=view(),t=v.theaters[0];Object.assign(t,{workFactor:.24,attentionWorkFactor:1,nuclearWorkFactor:.3,protectionWorkFactor:.8,workReason:'Actual dispersal ties up collection.',expressions:[{id:'buried-nodes'}],protection:{buriedNodes:.75,sacrificialLayers:1,radiationRepair:1,buriedFallout:.8,upkeepFactor:1,workFactor:.8}});v.nuclear={warnings:[],responses:[],fallout:[],arsenals:[]};
 const preview={action:'planetary-metabolism-adapt',payload:{theaterId:t.id,capability:'buried-nodes'},quote:{ok:true,costKg:20000,upkeepFuelKgPerSecondAfter:30,workFactorAfter:.24,expressionTradeoff:'Buried anatomy reduces local productive work by 20%; protection remains partial.'}};
 const html=planetaryInvasionPanel(v,{preview});assert.match(html,/Field fuel cost: 20 t/);assert.match(html,/Actual productive work factor: 24%/);assert.match(html,/Actual dispersal ties up collection/);assert.match(html,/blast 75%, heat 100%, fallout 80%/);assert.match(html,/After expression: maintenance 30 kg\/s; productive work factor 24%/);assert.match(html,/existing Body → Feeding and genetics tree/);
});


test('global strategic warning names observed targets and opens exact Operations response without duplicate banners',()=>{
 const v=view();v.elapsed=100;v.nuclear={warnings:[{id:'neural-warning',targetTheaterId:'sa_southern',targetClass:'neural',status:'preparing',impactAt:190},{id:'route-warning',targetTheaterId:'sa_amazon',targetClass:'artery',targetAssetId:'private-route-id',status:'launched',impactAt:120},{id:'old-warning',targetTheaterId:'sa_amazon',targetClass:'feeding-front',status:'detonated',impactAt:10}],responses:[],arsenals:[],fallout:[]};
 const banner=planetaryNuclearWarnings(v);assert.match(banner,/Southern Cone · observed concentrated neural body/);assert.match(banner,/Amazon · observed living supply route/);assert.match(banner,/impact in 90 native seconds/);assert.match(banner,/impact in 20 native seconds/);assert.match(banner,/data-invasion-open="sa_southern"/);assert.doesNotMatch(banner,/data-invasion-select|private-route-id|observed feeding front/);assert.match(banner,/Prepare to scatter improves a separately ordered, paid dispersal response/);assert.match(banner,/does not automatically intercept or disperse/);
 const operations=banner+planetaryInvasionPanel(v,{showWarnings:false});assert.equal((operations.match(/class="invasion-nuclear-warnings"/g)||[]).length,1);assert.match(operations,/id="invasion-nuclear-response" tabindex="-1"/);assert.equal(planetaryNuclearWarnings(null),'');assert.equal(planetaryNuclearWarnings({...v,nuclear:{warnings:[]}}),'');
});
test('global warning is outside tab dispatch and its explicit open handler leaves map inspection unchanged',()=>{
 const app=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8');assert.match(app,/data-key="workspace-\$\{tab\}">\$\{planetaryNuclearWarnings\(view.planetaryInvasion\)\}/);assert.equal((app.match(/planetaryNuclearWarnings\(view.planetaryInvasion\)/g)||[]).length,1);
 const open=app.match(/if\(target.dataset.invasionOpen\)\{([^\n]+)\}/)[1],inspect=app.match(/if\(target.dataset.invasionSelect\)\{([^\n]+)\}/)[1];assert.match(open,/invasionSelection=target.dataset.invasionOpen/);assert.match(open,/tab='operations'/);assert.match(open,/revealSectionTarget\(document,'invasion-nuclear-response'\)/);assert.doesNotMatch(open,/command\(|state.paused=/);assert.match(inspect,/invasionSelection=target.dataset.invasionSelect/);assert.doesNotMatch(inspect,/tab=/);
 assert.equal((app.match(/planetaryInvasionPanel\(view.planetaryInvasion,\{selectedId:invasionSelection,preview:invasionPreview,showWarnings:false,expanded:expandedDisclosures\}\)/g)||[]).length,2);
});

test('standing pursuit uses the canonical bounded preset and remains discoverable while other combat is awaited',()=>{
 const v=view(),t=v.theaters[0],payload={theaterId:t.id,assaultKg:12300000,infiltrationKg:340000,defenseKg:45000,fuelKg:67000,lossLimitKg:890000,confirm:true};
 t.clearance={enabled:false,status:'held',lastReason:'The existing paid fight must finish first.',sorties:2,lostKg:1200,fuelSpentKg:200,startOffer:{action:'planetary-clearance-start',payload,quote:{ok:true,waitingReason:'Wait for the current local fight.'}}};
 const html=planetaryInvasionPanel(v),order=forms(html).find(f=>f.action==='planetary-clearance-start');
 assert.deepEqual(order.payload,payload);assert.equal(order.id,'clearance-start-'+t.id);assert.match(html,/Standing theater pursuit · held/);assert.match(html,/existing paid fight must finish first/);assert.match(html,/Assault 12.3 kt; infiltration 340 t; boundary 45 t; carried fuel 67 t per sortie/);assert.match(html,/Cumulative tissue loss stop: 890 t/);assert.match(html,/Optional: edit exact force, fuel and loss limits/);assert.match(html,/Authorization reserves nothing immediately/);assert.match(html,/Reserved artery guards remain unavailable/);
 assert(!Object.hasOwn(order.payload,'areaKm2'));assert(!Object.hasOwn(order.payload,'targetFormationId'));assert.doesNotMatch(html,/data-invasion-review="clearance-start-sa_southern" disabled/);
});

test('standing pursuit preview separates ceilings, retained guards and the actual next native escrow',()=>{
 const v=view(),payload={theaterId:v.theaters[0].id,assaultKg:200000,infiltrationKg:10000,defenseKg:30000,fuelKg:6000,lossLimitKg:50000,confirm:true};
 const quote={ok:true,costKg:0,...payload,retainedGuardsKg:120000,retainedAssaultKg:200000,retainedInfiltrationKg:10000,waitingReason:'Wait for the current paid battle.',nextSortie:{payload:{objective:'pursuit',targetFormationId:'actual-target'},quote:{ok:true,assaultKg:150000,infiltrationKg:10000,defenseKg:20000,fuelKg:5000,minimumFuel:4000,minimumSeconds:90}}};
 const html=planetaryInvasionPanel(v,{preview:{action:'planetary-clearance-start',payload,quote}});
 assert.match(html,/Per-sortie ceilings: Assault 200 t/);assert.match(html,/Cumulative tissue loss stop: 50 t per authorization/);assert.match(html,/Authorization itself reserves no tissue and debits no fuel/);assert.match(html,/not a total campaign budget/);assert.match(html,/Boundary tissue retained locally: 120 t/);assert.match(html,/Next quoted pursuit: assault 150 t, infiltration 10 t, boundary 20 t and 5 t carried fuel \(minimum 4 t\)/);assert.match(html,/Next-sortie estimated attrition: 90 native seconds.*not a timed guarantee/);assert.match(html,/Wait for the current paid battle/);assert.doesNotMatch(html,/Anatomy committed:/);assert.doesNotMatch(html,/Fuel committed: 6 t/);
});

test('holding standing pursuit preserves counters and only withdraws its own real sortie',()=>{
 const v=view(),t=v.theaters[0];t.clearance={enabled:true,status:'pursuing',lastReason:'One observed formation is being pursued.',operationId:'owned-pursuit',sorties:3,lostKg:1200,fuelSpentKg:500,lossLimitKg:9000,lossThisAuthorizationKg:200,limits:{assaultKg:5000,infiltrationKg:1000,defenseKg:2000,fuelKg:500},stopOffer:{action:'planetary-clearance-stop',payload:{theaterId:t.id},quote:{ok:true}}};
 const html=planetaryInvasionPanel(v),order=forms(html).find(f=>f.action==='planetary-clearance-stop');assert.deepEqual(order.payload,{theaterId:t.id});assert.match(html,/Standing theater pursuit · pursuing/);assert.match(html,/3 sorties issued; 1.2 t tissue lost; 500 kg fuel spent/);assert.match(html,/One native pursuit remains committed/);assert.match(html,/This authorization: 200 kg of 9 t tissue-loss limit reached/);assert(!forms(html).some(f=>f.action==='planetary-clearance-start'));
 const preview=planetaryInvasionPanel(v,{preview:{...order,quote:{ok:true}}});assert.match(preview,/Hold stops future sorties and requests this order’s current pursuit to withdraw/);assert.match(preview,/Unrelated manual combat continues/);assert.match(preview,/lost tissue and spent fuel are not refunded/);
});

test('large retirement presets use the selected real role without manual giant numbers and preserve exact edits',()=>{
 const v=view(),t=v.theaters[0];Object.assign(t,{reclaimingKg:0,stockKg:0,roles:{feeding:1e13,freight:2e12,synapse:1e12}});v.roles=Object.keys(t.roles).map(id=>({id,name:id}));
 const html=planetaryInvasionPanel(v);assert.match(html,/Large retirement · 50% of this role/);assert.match(html,/Deep retirement · 90% of this role/);assert.match(html,/feeding · 10 Gt mature/);assert.match(html,/Use exact kilograms below/);assert.match(html,/Retained processing competes with feeding, supply, maturation and fleet construction/);assert.match(html,/native quote rejects removal of the last feeding, freight or synaptic core/);
 const role={dataset:{invasionField:'role'},type:'select-one',value:'feeding',selectedOptions:[{dataset:{invasionReclaimKg:'10000000000000',invasionMaintenanceKg:'15000'}}]},preset={dataset:{invasionField:'reclaimPreset'},type:'select-one',value:'half'},exact={dataset:{invasionField:'amountKg'},type:'number',value:'12345'};
 const form={dataset:{invasionForm:'planetary-metabolism-reclaim',invasionFormId:'reclaim-'+t.id,invasionBase:JSON.stringify({theaterId:t.id,confirm:true})},querySelectorAll:()=>[role,preset,exact]},read=()=>planetaryInvasionFormPayload({closest:()=>form});
 assert.deepEqual(read().payload,{theaterId:t.id,confirm:true,role:'feeding',amountKg:5e12});preset.value='retire';assert.equal(read().payload.amountKg,9e12);preset.value='maintenance';assert.equal(read().payload.amountKg,15000);preset.value='exact';assert.equal(read().payload.amountKg,12345);assert(!Object.hasOwn(read().payload,'reclaimPreset'));
});

test('fleet cradles distinguish completed paid work from minimum biological readiness',()=>{
 const v=view();v.finale={paidKg:2600,targetKg:10000,matureKg:500,ready:false,blockers:['Young anatomy is still developing.'],cradles:[{theaterId:'sa_southern',structureKg:1000,fuelKg:300,workedKg:1000,maturedKg:0,readyAt:220,readinessRemainingSeconds:60,maturationSeconds:120,lastReason:'Paid work is complete; development continues.'},{theaterId:'sa_amazon',structureKg:1000,fuelKg:300,workedKg:500,maturedKg:500,readyAt:100,readinessRemainingSeconds:0,maturationSeconds:120,lastReason:'Shared work remains.'}]};
 const html=planetaryInvasionPanel(v);assert.match(html,/Paid construction work completed for 1 t of 1 t vessel tissue; 0 kg is mature and biologically ready/);assert.match(html,/Biological readiness: 60 native seconds.*remain, with a minimum age of 120 native seconds/);assert.match(html,/Paid construction work completed for 500 kg of 1 t vessel tissue; 500 kg is mature and biologically ready/);assert.match(html,/Biological minimum age reached; any unfinished paid construction work is still required/);assert.match(html,/Work and biological development proceed in parallel/);assert.match(html,/data-action="planetary-invasion-launch"[^>]*disabled/);
});

test('roundup defaults add a paid 1250 kg margin only within available unreserved boundary tissue',()=>{
 const v=view(),t=v.theaters[0];t.roles.defense=3000;t.arteryGuardKg=1000;t.namedSites[0].householdCaptures=[{householdId:'family',memberIds:['elder','younger'],people:2,ok:true}];
 const values=html=>[...html.matchAll(/data-invasion-form="planetary-roundup"[^]*?data-invasion-field="defenseKg" type="number" min="1000" step="any" value="([^"]+)"/g)].map(m=>Number(m[1]));
 const funded=values(planetaryInvasionPanel(v));assert(funded.length>=3);assert(funded.every(x=>x===1250));
 t.roles.defense=2100;assert(values(planetaryInvasionPanel(v)).every(x=>x===1100));t.roles.defense=1900;assert(values(planetaryInvasionPanel(v)).every(x=>x===900));
});

test('planetary neural preview reports the native marginal forecast rather than a flat attention bonus',()=>{
 const v=view(),payload={theaterId:v.theaters[0].id,people:100,confirm:true},quote={ok:true,people:100,retainedKg:4500,foodKg:0,foodForgoneKg:3150,maturationWorkKg:9000,workFuelKg:72,minimumMaturationSeconds:120,upkeepFuelKgPerSecond:.135,attentionPotential:{currentAttentionSupply:2,queuedPotentialAttentionSupply:3.17,potentialAttentionSupply:4.64,marginalAttention:1.47,connectedNow:true,suppliedNow:true,eligibleNow:true,conditions:'Requires mature, supplied and connected tissue; no current attention is granted.'}};
 const html=planetaryInvasionPanel(v,{preview:{action:'planetary-neural-harvest',payload,quote}});assert.match(html,/Food forgone: 3.15 t/);assert.match(html,/potential marginal contribution: \+1.47 shared attention/);assert.match(html,/supplied mature forecast is 3.17/);assert.match(html,/for 4.64 within this component/);assert.match(html,/9,000 shared work-kg and 72 kg progressively paid fuel/);assert.match(html,/at least 120 native seconds/);assert.match(html,/Ongoing neural maintenance:/);assert.doesNotMatch(html,/potential marginal contribution: \+2 shared attention/);
});

test('v050 manual-front disclosure defers construction and reveals current native controls',()=>{
 const v=view(),t=v.theaters[0],expanded=new Set();v.frontier={nodes:[],forms:{}};
 let reads=0;Object.defineProperty(t,'passageOptions',{get(){reads++;return [];}});
 const closed=planetaryInvasionPanel(v,{expanded});assert.match(closed,/data-lazy-disclosure="manual-front-sa_southern"/);assert.doesNotMatch(closed,/data-invasion-form-id="grow-sa_southern"/);assert.doesNotMatch(closed,/data-invasion-form-id="ship-artery-internal-1"/);assert.equal(reads,0,'closed manual choices are not assembled');
 expanded.add('manual-front-sa_southern');const opened=planetaryInvasionPanel(v,{expanded});assert.match(opened,/data-invasion-form-id="grow-sa_southern"/);assert.match(opened,/data-invasion-form-id="ship-artery-internal-1"/);assert(reads>0);
 expanded.clear();delete v.frontier;assert.match(planetaryInvasionPanel(v,{expanded}),/data-invasion-form-id="grow-sa_southern"/,'legacy non-frontier controls remain directly available');
});

test('existing paid recommendation buttons reveal lazy manual controls before filling them',()=>{
 const app=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8'),handler=app.match(/if\(target.dataset.invasionPrepare\)\{([^\n]+)/)[1];
 assert(handler.includes('expandedDisclosures.add(\`manual-front-'));assert(handler.indexOf('expandedDisclosures.add(\`manual-front-')<handler.indexOf('render();')); assert.match(handler,/planetaryInvasionPrepareExistingForm/);
});

test('collapsed interactive world map defers SVG while open reports use fresh actual coverage',()=>{
 const v=view(),before=structuredClone(v),key='invasion-map-overview';
 const closed=planetaryInvasionPanel(v,{expanded:new Set()});
 assert.match(closed,/<details data-key="invasion-map-overview" data-lazy-disclosure="invasion-map-overview"><summary>Known world and supplied footprint<\/summary><\/details>/);
 assert(!closed.includes(planetaryInvasionMap(v,'sa_southern')));
 assert.deepEqual(v,before);
 const opened=planetaryInvasionPanel(v,{expanded:new Set([key])});
 assert.match(opened,/<details data-key="invasion-map-overview" data-lazy-disclosure="invasion-map-overview" open>/);
 assert(opened.includes(planetaryInvasionMap(v,'sa_southern')));
 const oldMap=planetaryInvasionMap(v,'sa_southern');v.theaters[0].physicalAreaKm2=4;
 const fresh=planetaryInvasionPanel(v,{expanded:new Set([key])});
 assert(fresh.includes(planetaryInvasionMap(v,'sa_southern')));assert(!fresh.includes(oldMap));
 assert(planetaryInvasionPanel(v).includes(planetaryInvasionMap(v,'sa_southern')),'Noninteractive callers retain eager map');
 const closedAgain=planetaryInvasionPanel(v,{expanded:new Set()});
 assert(!closedAgain.includes(planetaryInvasionMap(v,'sa_southern')),'Reclosed map drops old content, not stale DOM');
});


test('regional status headline separates empty listed sources, ongoing authorization and incomplete world',()=>{
 const v=view();v.proof={war:{defeated:false}};v.harvestOrder={scope:{theaterId:'sa_southern',sourceKeys:['named:uplands']},enabled:true,stopping:false,complete:false,remainingStockKg:999999,remainingPeople:999,description:'Exact regional scope.',lastReason:'Previous native report.',counters:{commands:42,harvests:1,captures:1,processing:1},regionalProgress:{phase:'sources-exhausted',summary:'The listed source accounts are empty.',remainingStockKg:0,remainingPeople:0,unresolvedSources:0,pendingDutyCount:0,stationedGarrisonCount:0,issues:[],duties:[],sources:[{key:'named:uplands',name:'Named Uplands',stockKg:0,population:0,captured:0,displaced:0,protectedPeople:0,exhausted:true}]}};
 const before=structuredClone(v),html=planetaryInvasionPanel(v);assert.match(html,/Listed sources exhausted/);assert.match(html,/Exact listed-source progress/);assert.match(html,/Separate world-wide readiness/);assert.match(html,/separate world harvest gate is not satisfied/);assert.match(html,/regional order remains authorized/);assert.match(html,/42 native commands issued/);assert.match(html,/count orders, not consumed people or material/);assert.doesNotMatch(html,/Earth’s remaining harvest is reconciled/);assert.deepEqual(v,before);
 v.harvestOrder.enabled=false;v.harvestOrder.regionalProgress.phase='stopped';v.harvestOrder.regionalProgress.summary='Regional authorization is stopped.';const stopped=planetaryInvasionPanel(v);assert.match(stopped,/Regional authorization stopped/);assert.match(stopped,/Exact listed-source progress/);assert.doesNotMatch(stopped,/regional order remains authorized/);
});


test('integrated starter budget and causal receipt panels preserve source and review controls',()=>{
 const s=starterAuthored(),v=view(),t=v.theaters[0],id=t.id;
 t.starterBudget=planetaryStarterBudget(s,id,starterApi);t.localReceipts=planetaryLocalReceipts(s,id,{current:t});
 const before=structuredClone(v),html=planetaryInvasionPanel(v),orders=forms(html);
 assert.match(html,/Prepare this foothold for useful work/);assert.match(html,/Future food and incoming cargo cannot pay today’s bill/);
 assert.match(html,/id="invasion-local-receipts-sa_southern"/);assert.match(html,/No applicable causal receipt is retained/);
 assert(html.indexOf('orders and supply')<html.indexOf('Recent local changes'));
 assert.equal((html.match(/id="invasion-local-receipts-sa_southern"/g)||[]).length,1);
 assert(orders.some(f=>f.action==='planetary-metabolism-harvest'&&f.payload.theaterId===id));assert.deepEqual(v,before);
});

test('integrated causal navigation opens exact lazy operation and shipment anchors',()=>{
 const s=starterAuthored(),v=view(),t=v.theaters[0],id=t.id;
 s.planetaryWar.assaults=[{id:'own-operation',sourceTheaterId:id,targetTheaterId:id,kind:'recon',startedAt:s.elapsed,endedAt:null,status:'deploying',initialMassKg:1,lostKg:0,fuelSpentKg:0}];
 s.planetaryMetabolism.shipments=[{id:'own-shipment',fromId:id,toId:id,kind:'tissue',roles:{...s.planetaryMetabolism.nodes[id].roles},startedAt:s.elapsed,endedAt:null,status:'travelling',lostKg:0}];
 v.operations=s.planetaryWar.assaults;v.shipments=s.planetaryMetabolism.shipments;t.localReceipts=planetaryLocalReceipts(s,id,{current:t});
 const closed=planetaryInvasionPanel(v,{expanded:new Set()});assert.match(closed,/data-section="invasion-operation-own-operation"/);assert.match(closed,/data-section="invasion-shipment-own-shipment"/);assert.doesNotMatch(closed,/id="invasion-operation-own-operation"/);
 const opened=planetaryInvasionPanel(v,{expanded:new Set(['invasion-theater-account'])});
 for(const anchor of ['invasion-operation-own-operation','invasion-shipment-own-shipment'])assert.equal((opened.match(new RegExp(`id="${anchor}"`,'g'))||[]).length,1);
 const app=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8'),handler=app.slice(app.indexOf('if(target.dataset.invasionOpen)'),app.indexOf('if(target.dataset.invasionPrepare)'));
 assert.match(handler,/regionalWorkDisclosures\(target.dataset.invasionOpen,target.dataset.section,extra\)/);assert.match(handler,/revealRegionalWorkTarget\(document,target.dataset.section/);assert(handler.indexOf("expandedDisclosures.add('invasion-theater-account')")<handler.indexOf('render();'));
 v.shipments[0].status='delivered';v.shipments[0].endedAt=s.elapsed;t.localReceipts=planetaryLocalReceipts(s,id,{current:t});const archived=planetaryInvasionPanel(v);assert.doesNotMatch(archived,/data-section="invasion-shipment-own-shipment"/);assert.match(archived,/Inspect current body/);
});
