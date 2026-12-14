import {starterAuthored,starterApi} from './helpers/planetary-starter-authored.js';
import {planetaryMetabolismQuote} from '../src/planetary-metabolism.js';
import fs from 'node:fs';
import {planetaryFrontierPanel} from '../src/planetary-frontier-ui.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryPreflightModel,planetaryPreflightPanel} from '../src/planetary-preflight-ui.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {augmentPlanetaryCognitionQuote} from '../src/planetary-cognition-preview.js';
import {planetaryCognitionProjection} from '../src/planetary-cognition.js';
import {planetaryAwakeningQuote,planetaryAwakeningAction,planetaryAwakeningAttentionDemands} from '../src/planetary-awakening.js';
import {fixture,resupply} from './fixtures/planetary-awakening-authored-v045.js';
const view=()=>({active:true,visible:true,theaters:[{id:'a',name:'Local A',availableReserveKg:100,reserveKg:1000,fuelKg:500,roles:{},namedSites:[],localFuelMaintenance:{fullHolderFuelKgPerSecond:5,maintenanceRunwaySeconds:100}},{id:'b',name:'Distant B',availableReserveKg:1e12,fuelKg:1e12}],awakening:{sources:[{id:'a',fuelKg:20}],maintenance:{sources:[{theaterId:'a',rateKgPerSecond:2}]}},cognition:{attention:{components:[{id:'a',holderIds:['a'],capacity:20,demand:30},{id:'b',holderIds:['b'],capacity:1e9,demand:0}]}},shipments:[{toId:'a',kind:'reserve',status:'travelling',amountKg:1e6},{toId:'a',kind:'reserve',status:'arrived',amountKg:5},{toId:'a',kind:'native-body-supply',status:'travelling',amountKg:1e6},{toId:'a',kind:'fuel',status:'travelling',returning:true}],profiles:[],roles:[],fronts:[],links:[],operations:[],news:[],sources:[],capabilities:[],totals:{},objective:{}});

test('preflight preserves separate local budgets and incoming cargo without inventing affordability',()=>{
 const v=view(),p={action:'planetary-metabolism-grow',payload:{theaterId:'a',role:'feeding',amountKg:150},quote:{ok:false,reason:'Protected local reserve is insufficient.'}},before=structuredClone({v,p});
 const m=planetaryPreflightModel(p,v);assert.equal(m.sources.length,1);assert.equal(m.sources[0].reserveKg,100);assert.equal(m.sources[0].fieldFuelKg,500);assert.equal(m.sources[0].organFuelKg,20);assert.equal(m.sources[0].incoming.length,1);assert.equal(m.sources[0].attention.capacity,20);assert.equal(m.ok,false);
 const html=planetaryPreflightPanel(p,v);assert.match(html,/Unavailable/);assert.match(html,/becomes spendable after arrival/);assert.match(html,/Selected role: feeding/);assert(!html.includes('Distant B'));assert.deepEqual({v,p},before);
 const missing=planetaryPreflightPanel({...p,payload:{theaterId:'absent'}},v);assert.match(missing,/Not reported for this source/);assert(!missing.includes('Local A'));
});
test('assault headline adds approach and work once while retaining minimum fuel and frozen amounts',()=>{
 const p={action:'planetary-assault',payload:{sourceTheaterId:'a',targetTheaterId:'b',assaultKg:5e9},quote:{ok:true,sourceTheaterId:'a',assaultKg:5e9,defenseKg:2e9,infiltrationKg:5e8,fuelKg:1e9,minimumFuel:169e6,duration:16.9,route:{travelSeconds:358.1}}};
 const m=planetaryPreflightModel(p,view());assert.equal(m.timing[0].value,'6.25 game min');assert.equal(m.sources[0].id,'a');assert.equal(m.minimumFuel,169e6);assert.equal(m.fuelKg,1e9);assert.match(planetaryPreflightPanel(p,view()),/margin above minimum/);
});
test('construction keeps queue, work, progressive fuel and biological age distinct',()=>{
 const p={action:'planetary-metabolism-link',payload:{theaterId:'a'},quote:{ok:true,costKg:1e6,constructionWorkKg:2e9,queuedConstructionWorkKg:737e9,constructionCapacityKgPerSecond:0,workFuelKg:16e6,maturationSeconds:126.3,minimumConstructionSeconds:null}},m=planetaryPreflightModel(p,view());
 assert(m.queueBlocked);assert(m.timing.some(r=>r.label==='Already queued construction'));assert(m.timing.some(r=>r.label==='Minimum development time'));assert(!m.timing.some(r=>r.label==='Current queue and construction estimate'));
 const html=planetaryPreflightPanel(p,view());assert.match(html,/Construction has no work available/);assert.match(html,/Further fuel as work advances/);assert.match(html,/Biological development and construction must both finish/);
});
test('tiny finite harvest discloses native setup ratio without waiving payment or inflating yield',()=>{
 const p={action:'planetary-metabolism-harvest',payload:{theaterId:'a'},quote:{ok:true,costKg:10.3e9,maxSourceKg:.00256}},m=planetaryPreflightModel(p,view());assert.equal(m.setupSourceRatio,10.3e9/.00256);assert.match(planetaryPreflightPanel(p,view()),/Setup fuel exceeds/);assert.match(planetaryPreflightPanel(p,view()),/full setup fee still applies/);assert.equal(p.quote.costKg,10.3e9);
});
test('paired neural capacity is explicitly conditional and converts equivalents to attention once',()=>{
 const p={action:'planetary-neural-cortex-grow',payload:{theaterId:'a'},quote:{ok:true,projectedSupportedEquivalentMinds:2e9}},m=planetaryPreflightModel(p,view());assert.equal(m.potential.attention,4e9);assert.match(planetaryPreflightPanel(p,view()),/2B useful equivalents = 4B attention/);assert.match(planetaryPreflightPanel(p,view()),/unavailable until mature and supplied/);
});
test('preflight is above commit and does not replace the native command payload',()=>{
 const v=view();v.awakening={};const p={action:'planetary-metabolism-grow',payload:{theaterId:'a',role:'feeding',amountKg:50},quote:{ok:true,theaterId:'a',role:'feeding',amountKg:50,costKg:50}};
 const html=planetaryInvasionPanel(v,{preview:p,selectedId:'a'});assert(html.indexOf('Local cost and bottleneck preflight')<html.indexOf('data-action="planetary-metabolism-grow"'));assert.match(html,/data-action="planetary-metabolism-grow"/);assert.match(html,/&quot;amountKg&quot;:50/);
});
function projectionApi(f){return {...f.api,planetaryCognitionAttentionInputs:()=>({capacity:6e9,used:0,legacyDemandByCategory:{}}),planetaryCognitionExternalDemands:state=>planetaryAwakeningAttentionDemands(state),planetaryNeuralMeldStatus:()=>({nodes:[]}),planetaryNeuralLocalConnection:()=>true};}
function compare(f,action,p){const api=projectionApi(f),q=planetaryAwakeningQuote(f.s,action,p,api);assert(q.ok,q.reason);const before=JSON.stringify(f.s),original=JSON.stringify(q),out=augmentPlanetaryCognitionQuote(f.s,action,p,q,api);assert.equal(JSON.stringify(f.s),before);assert.equal(JSON.stringify(q),original);const actual=structuredClone(f.s);assert(planetaryAwakeningAction(actual,action,{...p,confirm:true},api).ok);assert(out.attentionProjections.length);for(const projected of out.attentionProjections){const native=planetaryCognitionProjection(f.s,{holderId:projected.holderId,projectedState:actual},api);assert.deepEqual(projected.projected,native.projected);}return out;}
test('organ purchase forecasts match native action for each source without completing construction',()=>{
 const f=fixture();const q=compare(f,'planetary-awakening-commit',{stageId:'circulation'});assert.equal(q.attentionProjections.length,3);assert.equal(f.s.planetaryAwakening,undefined);
 assert(planetaryAwakeningAction(f.s,'planetary-awakening-commit',{stageId:'circulation',confirm:true},f.api).ok);f.advance(181);resupply(f);compare(f,'planetary-awakening-commit',{stageId:'cortex',architecture:'distributed'});
});
test('organ preservation and resumption show native demand and correct source-local upkeep',()=>{
 const f=fixture();assert(planetaryAwakeningAction(f.s,'planetary-awakening-commit',{stageId:'circulation',confirm:true},f.api).ok);
 const local=compare(f,'planetary-awakening-mode',{stageId:'circulation',mode:'local'});assert(local.sources.every(s=>s.projectedUpkeepKgPerSecond===s.currentUpkeepKgPerSecond*.25));
 assert(planetaryAwakeningAction(f.s,'planetary-awakening-mode',{stageId:'circulation',mode:'local',confirm:true},f.api).ok);
 const active=compare(f,'planetary-awakening-mode',{stageId:'circulation',mode:'active'});assert(active.sources.every(s=>s.projectedUpkeepKgPerSecond===s.currentUpkeepKgPerSecond*4));assert.match(active.description,/Full source-local organ upkeep and shared attention resume/);assert(active.attentionProjections.some(p=>p.projected.demand>p.current.demand));
});
test('six-ridge purchase and paid repair projections match actual native owner state',()=>{
 const f=fixture();for(const stageId of ['circulation','cortex','senses','predation']){resupply(f);const p={stageId,architecture:'central',confirm:true};compare(f,'planetary-awakening-commit',p);assert(planetaryAwakeningAction(f.s,'planetary-awakening-commit',p,f.api).ok);f.advance(181);}
 const ridge=f.s.planetaryAwakening.stages.find(s=>s.id==='predation').components[0];ridge.livingKg*=.9;ridge.workKg*=.9;
 const repaired=compare(f,'planetary-awakening-commit',{stageId:'predation'});assert(repaired.components[0].structureKg>0);assert.equal(repaired.attentionProjections.length,6);assert.equal(ridge.pendingRepair,undefined);
});

test('local-source growth and navigation labels cannot imply conquest or a paused cost review',()=>{
 const source=fs.readFileSync(new URL('../src/planetary-invasion-ui.js',import.meta.url),'utf8');assert.match(source,/Inspect route repair/);assert.doesNotMatch(source,/'Review route repair'/);assert.match(source,/Additional living owners outside the geographic census/);assert.match(source,/not the total of all unresolved people/);assert.match(source,/active field front/);
 const t={id:'a',name:'A'},v={frontier:{nodes:[{theaterId:'a',suggestion:{goalAmount:10,sourceKgCap:20,tissueKgCap:5,fuelKgCap:1},positionTargets:[],connectionTargets:[]}],forms:[]}};
 const html=planetaryFrontierPanel(v,t);assert.match(html,/Absorb already-secured local source/);assert.match(html,/does not conquer new ground/);assert.match(html,/Prior exhaustion and conversion/);
});

test('refused organ commitment retains exact native bill and source shortfall without spending',()=>{
 const f=fixture(),action='planetary-awakening-commit',p={stageId:'circulation'},planned=planetaryAwakeningQuote(f.s,action,p,f.api);assert(planned.ok,planned.reason);p.sources=planned.sources;
 const id=planned.components[0].theaterId,body=f.s.planetaryMetabolism.nodes[id];body.reserveKg=1;
 const before=structuredClone(f.s),q=planetaryAwakeningQuote(f.s,action,p,f.api);assert.equal(q.ok,false);assert.equal(q.costKg,planned.costKg);assert.equal(q.components.length,3);assert.equal(q.workKg,planned.workKg);assert.equal(q.maturitySeconds,planned.maturitySeconds);
 const b=q.budgets.find(b=>b.theaterId===id);assert(b);assert.equal(b.requiredKg,planned.components[0].amountKg);assert.equal(b.availableReserveKg,Math.max(0,1-b.reserveFloorKg));assert.equal(b.shortfallKg,b.requiredKg-b.availableReserveKg);assert(b.shortfallKg>0);
 assert.equal(planetaryAwakeningAction(f.s,action,{...p,confirm:true},f.api).ok,false);assert.deepEqual(f.s,before);
 const html=planetaryPreflightPanel({action,payload:p,quote:q},{theaters:[{id,name:'Exact donor'}]});assert.match(html,/Each source pays its share/);assert.match(html,/Exact donor: requested/);assert.match(html,/shortfall/);assert.match(html,/Each source pays from its own stores/);
});
test('source-sized setup preflight uses its exact native fee without old body-sized explanation',()=>{
 const p={action:'planetary-metabolism-harvest',payload:{theaterId:'a'},quote:{ok:true,costKg:.1,maxSourceKg:.00256,deployment:{sourceSized:true}}};const html=planetaryPreflightPanel(p,view());assert.match(html,/source-sized setup includes the minimum fee/);assert.doesNotMatch(html,/existing body-sized/);
});


test('native refused refit keeps its exact local fuel shortfall beside the ordinary review',()=>{
 const s=starterAuthored({fuelKg:1,roles:{assault:900000,infiltration:0,feeding:0,freight:0,defense:100000,synapse:0}}),action='planetary-metabolism-allocate',payload={theaterId:'sa_southern',profile:'balanced'},quote=planetaryMetabolismQuote(s,action,payload,starterApi),p={action,payload,quote},before=JSON.stringify(s);
 assert.equal(quote.ok,false);assert.equal(quote.fuelBudget.requiredFuelKg,14000);assert.equal(quote.fuelBudget.shortfallKg,13999);
 assert.deepEqual(planetaryPreflightModel(p).fuelBudget,quote.fuelBudget);const html=planetaryPreflightPanel(p);assert.match(html,/Fuel needed here/);assert.match(html,/Required 14 t; available 1 kg; shortfall 13.999 t/);assert.match(html,/Unavailable/);assert.equal(JSON.stringify(s),before);
});

test('native refused harvest exposes retained maintenance without charging it twice',()=>{
 const s=starterAuthored({fuelKg:1,securedAreaKm2:1}),action='planetary-metabolism-harvest',payload={theaterId:'sa_southern',commitment:'resupply',maxSourceKg:100000},quote=planetaryMetabolismQuote(s,action,payload,starterApi),p={action,payload,quote},before=JSON.stringify(s);
 assert.equal(quote.ok,false);assert(quote.fuelBudget.retainedMaintenanceFuelKg>0);assert.equal(quote.fuelBudget.requiredFuelKg,quote.costKg+quote.fuelBudget.retainedMaintenanceFuelKg);assert.match(planetaryPreflightPanel(p),/part of the required balance, not a second immediate payment/);assert.equal(JSON.stringify(s),before);
 const unavailable=planetaryPreflightPanel({action,payload,quote:{ok:false,reason:'No source access.'}});assert.doesNotMatch(unavailable,/Fuel needed here/);
});
