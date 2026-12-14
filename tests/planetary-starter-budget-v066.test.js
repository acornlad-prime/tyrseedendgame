import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryStarterBudget,planetaryForceBudget,planetaryAssaultStarter} from '../src/planetary-starter-budget.js';
import {planetaryStarterBudgetPanel,planetaryForceBudgetPanel} from '../src/planetary-starter-budget-ui.js';
import {planetaryMetabolismQuote,planetaryMetabolismProof,planetaryMetabolismStatus} from '../src/planetary-metabolism.js';
import {planetaryWarActionQuote} from '../src/planetary-war.js';
import {planetaryHumanDoctrine} from '../src/planetary-war-content.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
import {starterAuthored,starterApi} from './helpers/planetary-starter-authored.js';
const quote=(s,p)=>planetaryWarActionQuote(s,'planetary-assault',p,starterApi);
const preview=(p,q)=>({action:'planetary-assault',payload:p,quote:q});

test('starter defaults preserve existing percentages and do not change player drafts',()=>{
 const t={roles:{assault:1e10,infiltration:1e9,defense:8e9},arteryGuardKg:4e9,fuelKg:4e9},before=structuredClone(t);
 assert.deepEqual(planetaryAssaultStarter(t),{assaultKg:5e9,infiltrationKg:5e8,defenseKg:1e9,fuelKg:1e9,areaKm2:325000});
 assert(!('areaKm2'in planetaryAssaultStarter(t,{includeArea:false})));assert.deepEqual(t,before);
});

test('refused native quotes retain their true fuel or protected reserve shortfalls',()=>{
 const s=starterAuthored({fuelKg:1,reserveKg:100,capitalKg:1e6,securedAreaKm2:100,roles:{assault:9e5,infiltration:0,defense:1e5,feeding:0,freight:0,synapse:0}}),before=structuredClone(s);
 const q=planetaryMetabolismQuote(s,'planetary-metabolism-allocate',{theaterId:'sa_southern',profile:'balanced'},starterApi);
 assert.equal(q.ok,false);assert.equal(q.costKg,14000);assert.equal(q.fuelBudget.shortfallKg,13999);
 const grow=planetaryMetabolismQuote(s,'planetary-metabolism-grow',{theaterId:'sa_southern',role:'feeding',amountKg:10000},starterApi);
 assert.equal(grow.ok,false);assert.equal(grow.budget.reserveFloorKg,3600);assert.equal(grow.budget.availableReserveKg,0);assert.equal(grow.budget.shortfallKg,13500);assert.equal(grow.maturationWorkKg,20000);
 const b=planetaryStarterBudget(s,'sa_southern',starterApi);assert.deepEqual(b.missingRoles,['feeding','freight','synapse']);assert.equal(b.reserveFloorShortfallKg,3500);assert.equal(b.offers[1].quote.ok,false);assert.equal(b.offers[1].quote.costKg,undefined,'no speculative funded refit is applied to the harvest quote');
 assert.deepEqual(s,before);assert(planetaryMetabolismProof(s,starterApi).conserved);
});

test('harvest startup budget is visible while fuel-starved without weakening native refusal',()=>{
 const s=starterAuthored({fuelKg:1,securedAreaKm2:100}),before=structuredClone(s),q=planetaryMetabolismQuote(s,'planetary-metabolism-harvest',{theaterId:'sa_southern',maxSourceKg:1000,commitment:'resupply'},starterApi);
 assert.equal(q.ok,false);assert.equal(q.costKg,1000);assert.equal(q.retainedMaintenanceFuelKg,900);assert.equal(q.fuelBudget.requiredFuelKg,1900);assert.equal(q.fuelBudget.shortfallKg,1899);assert.equal(q.deployment.fullBodyFuelKg,1000);assert.deepEqual(s,before);
});

test('native assault minimum retains identical arithmetic and explains its force floor separately',()=>{
 const s=starterAuthored(),p={sourceTheaterId:'sa_southern',targetTheaterId:'sa_southern',assaultKg:5000,infiltrationKg:0,defenseKg:2000,fuelKg:1,areaKm2:.1},before=structuredClone(s),q=quote(s,p);
 assert.equal(q.ok,false);const b=q.fuelBudget;assert.equal(b.forceMassKg,7000);assert.equal(b.forceFloorKg,157.5);assert.equal(q.minimumFuel,Math.max(b.forceFloorKg,b.workAllowanceKg)+b.travelAndReturnKg+b.breachKg+b.rescueKg);
 const funded=quote(s,{...p,fuelKg:q.minimumFuel});assert(funded.ok,funded.reason);assert.equal(funded.minimumFuel,q.minimumFuel);assert.deepEqual(funded.fuelBudget,q.fuelBudget);
 const unavailable=quote(s,{...p,assaultKg:2e6,fuelKg:1e9});assert.equal(unavailable.ok,false);assert(unavailable.minimumFuel>0);assert(unavailable.fuelBudget);assert.deepEqual(s,before);
});

test('same target, much larger default force has a larger floor without promising a smaller force wins',()=>{
 const s=starterAuthored({theaterId:'sa_amazon',siteId:'orbital',capitalKg:3e11,fuelKg:8e9,kourou:true,roles:{assault:16e10,infiltration:2e10,defense:4e10,feeding:4e10,freight:3e10,synapse:1e10}});
 const t=s.planetaryMetabolism.nodes.sa_amazon,target={sourceTheaterId:'sa_amazon',targetTheaterId:'sa_amazon',strongholdSiteId:'orbital',objective:'territory'},defaults=planetaryAssaultStarter(t,{includeArea:false}),bounded={assaultKg:5e9,infiltrationKg:5e8,defenseKg:2e9,fuelKg:1e9},before=structuredClone(s),a=quote(s,{...target,...defaults}),b=quote(s,{...target,...bounded});
 assert.equal(a.minimumFuel,2250e6);assert.equal(a.ok,false,'the chosen current default fuel pack cannot fund this default force');assert.equal(b.minimumFuel,168750000);assert(b.ok,b.reason);assert.equal(b.areaKm2,a.areaKm2??60);assert.equal(b.fuelBudget.forceFloorKg,b.minimumFuel);assert.deepEqual(s,before);
});

test('force panel reports current local tradeoffs and never labels minimum as safe',()=>{
 const p={sourceTheaterId:'a',assaultKg:20,infiltrationKg:0,defenseKg:2,fuelKg:250},q={ok:false,minimumFuel:40,fuelBudget:{forceMassKg:22,forceFloorKg:40,workAllowanceKg:10,workOrForceFloorKg:40,travelAndReturnKg:0,windowAllowanceKg:0,breachKg:0,rescueKg:0}},v={theaters:[{id:'a',name:'Local <A>',fuelKg:1000,reserveFloorKg:50,availableReserveKg:100,roles:{assault:10,feeding:0,freight:0,synapse:0},localFuelMaintenance:{fullHolderFuelKgPerSecond:5}}]},before=structuredClone({p,q,v});
 const m=planetaryForceBudget(preview(p,q),v);assert.equal(m.fuelShare,.25);assert.equal(m.marginKg,210);assert.equal(m.remainingFuelKg,750);assert.equal(m.currentBillRunwaySeconds,150);assert.deepEqual(m.roleShortfalls,[{role:'assault',kg:10}]);
 const html=planetaryForceBudgetPanel(preview(p,q),v);assert.match(html,/Fighting can outlast it/);assert.match(html,/Local &lt;A&gt;/);assert.match(html,/whichever is larger/);assert.match(html,/pre-departure/);assert.deepEqual({p,q,v},before);
 assert.equal(planetaryForceBudgetPanel({action:'other'},v),'');
});

test('preparation panel preserves paid waits and reviews only explicit current native offers',()=>{
 const s=starterAuthored({securedAreaKm2:100}),t={...planetaryMetabolismStatus(s,starterApi).nodes[0],id:'sa_southern',starterBudget:planetaryStarterBudget(s,'sa_southern',starterApi)},v={shipments:[{toId:t.id,status:'travelling',kind:'reserve',amountKg:1e12}],cognition:{attention:{components:[{holderIds:[t.id],capacity:100,demand:400}]}},frontier:{nodes:[{theaterId:t.id,frontier:{status:'wound'}}]}},before=structuredClone({v,t});
 const html=planetaryStarterBudgetPanel(v,t);assert.match(html,/Prices shown use the body’s stores now/);assert.match(html,/finite seed harvest/);assert.match(html,/still on the way/);assert.match(html,/paid growth order is wound/);assert.match(html,/data-invasion-review="starter-seed-sa_southern"/);assert.deepEqual({v,t},before);
 t.standingHarvest={enabled:true,limitKg:1000,processedKg:10};t.commitment='resupply';const active=planetaryStarterBudgetPanel(v,t);assert.match(active,/Already paid/);assert(!active.includes('data-invasion-review="starter-seed-'));
});


test('crossing and phased-breach breakdown preserve the pre-existing native formula exactly',()=>{
 const s=starterAuthored({capitalKg:1e7,roles:{assault:2e6,infiltration:1e6,feeding:3e6,freight:2e6,defense:1e6,synapse:1e6}}),before=structuredClone(s);
 for(const operationMode of ['standard','phased-breach']){const p={sourceTheaterId:'sa_southern',targetTheaterId:'sa_amazon',assaultKg:1e6,infiltrationKg:1e5,defenseKg:1e5,fuelKg:1e6,areaKm2:10,operationMode},q=quote(s,p);assert(q.ok,q.reason);const mass=p.assaultKg+p.infiltrationKg+p.defenseKg,factor=planetaryHumanDoctrine(PLANETARY_THEATERS.find(t=>t.id===p.targetTheaterId)).fuelFactor,legacy=Math.max(mass*.015*factor,mass*.00008*q.minimumSeconds*factor*1.25)+mass*q.route.movementFuelPerKg*2+(operationMode==='phased-breach'?mass*.00008*60:0);assert.equal(q.minimumFuel,legacy);assert.equal(q.fuelBudget.travelAndReturnKg,mass*q.route.movementFuelPerKg*2);assert.equal(q.fuelBudget.breachKg,operationMode==='phased-breach'?mass*.00008*60:0);}
 assert.deepEqual(s,before);
});

test('unlearned roles and unresolved moments still refuse without manufacturing a budget',()=>{
 const s=starterAuthored();s.hiveMutations={learned:[]};const q=planetaryMetabolismQuote(s,'planetary-metabolism-grow',{theaterId:'sa_southern',role:'feeding',amountKg:100},starterApi);assert.equal(q.ok,false);assert.match(q.reason,/Learn/);assert.equal(q.budget,undefined);
 s.event={id:'pending'};const b=planetaryStarterBudget(s,'sa_southern',starterApi);assert(b.offers.every(o=>o.quote.ok===false));assert(b.offers.every(o=>o.quote.costKg===undefined));
});
