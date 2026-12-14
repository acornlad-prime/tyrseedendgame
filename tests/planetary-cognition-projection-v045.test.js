import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlanetaryCognition,planetaryCognitionSources,planetaryCognitionAttention,planetaryCognitionAttentionDemand,planetaryCognitionProjection,planetaryCognitionQuote,planetaryCognitionAction,planetaryCognitionTick,planetaryCognitionWorkDemand} from '../src/planetary-cognition.js';
const A='eu_atlantic',B='eu_central';
const sum=xs=>xs.reduce((a,b)=>a+b,0);
function body(id,kg=100000){return {theaterId:id,roles:{assault:kg*.2,infiltration:0,feeding:kg*.35,freight:kg*.2,defense:kg*.15,synapse:kg*.1},fuelKg:1e15,reserveKg:1e15,operatingFactor:1,commitment:'hold',broods:[],standingHarvest:null};}
function fixture(){const s={elapsed:1000,sites:[],lifeAccount:{receipts:[{outcome:'consumed',people:1,sourceSystem:'planetary-theaters',sourceId:`${A}.captured`,domainId:A,at:100,eventId:'consumed-one'}],sourceRanges:[]},coordination:{attentionOrder:[]},planetaryMetabolism:{nodes:{[A]:body(A),[B]:body(B)},imports:[],links:[],reservations:[],shipments:[]},planetaryNuclear:{strikes:[{targetTheaterId:A,status:'preparing'}]},planetaryNeuralSupport:{holders:{}}};s.planetaryCognition=createPlanetaryCognition(s);s.planetaryCognition.knowledgeByHolder[A]=planetaryCognitionSources(s);return s;}
function fund(s,id,eq){s.planetaryNeuralSupport.holders[id]={id,supportKg:eq*20000,grownKg:eq*30000,operatingFactor:1,mode:'full',broods:[],retained:[],knowledge:[]};}
function api(extra={}){return {planetaryNeuralMeldStatus:()=>({nodes:[]}),planetaryMetabolismOperationalArteries:()=>[],planetaryCognitionAttentionInputs:()=>({capacity:15,used:9.5,legacyDemandByCategory:{projects:9.5}}),...extra};}
function inputs(s,a,base=15,legacy={projects:9.5}){return {capacity:base,used:planetaryCognitionAttentionDemand(s,a)+sum(Object.values(legacy)),legacyDemandByCategory:legacy};}
function withNode(s,id,changes){return {...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes:{...s.planetaryMetabolism.nodes,[id]:{...s.planetaryMetabolism.nodes[id],...changes}}}};}
function close(a,b){assert.ok(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b)),`${a} != ${b}`);}

test('prospective plan uses its scaled demand, distinct scaled work, priorities and actual isolated component',()=>{
 const s=fixture();s.planetaryMetabolism.nodes[A]=body(A,204480935.91);fund(s,A,2);s.planetaryWar={assaults:[{id:'operation-1',sourceTheaterId:A,status:'fighting',reservationId:'reserve-1'}]};s.planetaryMetabolism.reservations=[{id:'reserve-1',status:'reserved',assaultKg:100000,infiltrationKg:0,defenseKg:0}];s.coordination.attentionOrder=['projects','operations'];s.planetaryCognition.focus[A]='focused';
 const a=api({planetaryCognitionAttention:()=>{throw Error('stale allocator callback must not be used');}}),before=JSON.stringify(s),q=planetaryCognitionQuote(s,'planetary-cognition-plan',{theaterId:A,kind:'warning-dispersal'},a);
 assert.equal(q.ok,true,q.reason);assert.equal(JSON.stringify(s),before);close(q.currentAttentionDemand,103.240467955);close(q.preparationWorkKgPerSecond,10*(103.240467955+.25));close(q.fuelKgPerSecond,4*(103.240467955+.25)*.008);close(q.preparationFuelKg,q.preparationWorkKgPerSecond*30*.008);assert.equal(q.attentionProjection.projected.capacity,4);assert.ok(q.expectedAttentionFactor<.04);assert.ok(q.expectedPreparationSeconds>750);
 const actApi={...a,planetaryCognitionAttention:undefined};assert.ok(planetaryCognitionAction(s,'planetary-cognition-plan',{theaterId:A,kind:'warning-dispersal'},actApi).ok);const live=planetaryCognitionAttention(s,inputs(s,actApi),actApi),plan=s.planetaryCognition.plans[0];close(live.planFactors[plan.id],q.expectedAttentionFactor);close(planetaryCognitionWorkDemand(s,A,.25),q.preparationWorkKgPerSecond*.25);
 let requested=0;s.elapsed+=.25;planetaryCognitionTick(s,.25,{...actApi,attention:()=>15,usedAttention:state=>planetaryCognitionAttentionDemand(state,actApi)+9.5,takePlanetaryConstructionCapacity:(_s,_id,kg)=>{requested=kg;return {ok:true,amountKg:kg};}});close(requested,q.preparationWorkKgPerSecond*.25*q.expectedAttentionFactor);
});

test('idle plan quote does not claim an allocation or impending overload',()=>{
 const s=fixture();s.planetaryNuclear.strikes=[];const q=planetaryCognitionQuote(s,'planetary-cognition-plan',{theaterId:A,kind:'warning-dispersal'},api());assert.equal(q.ok,true);assert.equal(q.startsIdle,true);assert.equal(q.currentAttentionDemand,0);assert.equal(q.expectedAttentionFactor,0);assert.equal(q.expectedPreparationSeconds,null);assert.ok(!q.warning.includes('Attention is stretched'));
});

test('tiny developmental commitment uses its own material, large commitments saturate existing machinery',()=>{
 const s=fixture();s.planetaryMetabolism.nodes[A]=body(A,1e12);const a=api(),tiny={...s,planetaryNeuralSupport:{holders:{[A]:{id:A,broods:[{kg:1,workKg:0}],mode:'full'}}}},small=planetaryCognitionProjection(s,{holderId:A,projectedState:tiny},a,inputs(s,a));close(small.current.activeKg,0);close(small.projected.developingActiveKg,1);close(small.marginal.demand,.00001);
 const large={...s,planetaryNeuralSupport:{holders:{[A]:{id:A,broods:[{kg:1e13,workKg:0}],mode:'full'}}}},big=planetaryCognitionProjection(s,{holderId:A,projectedState:large},a,inputs(s,a));close(big.projected.developingActiveKg,3e11);close(big.projected.demand,3000000.1);
 const paid={...tiny,planetaryNeuralSupport:{holders:{[A]:{...tiny.planetaryNeuralSupport.holders[A],broods:[{kg:1,workKg:4}]}}}},afterWork=planetaryCognitionProjection(s,{holderId:A,projectedState:paid},a,inputs(s,a));close(afterWork.projected.developingActiveKg,small.projected.developingActiveKg);
});

test('native developing roles and resting support sum before capping; completed throughput is not demand',()=>{
 const s=fixture();s.planetaryMetabolism.nodes[A].broods=[{roles:{feeding:10,synapse:5},workKg:30}];s.planetaryNeuralSupport.holders[A]={mode:'rest',broods:[{kg:100,workKg:400}]};const a=api(),p=planetaryCognitionProjection(s,{holderId:A},a,inputs(s,a));assert.equal(p.current.developingMaterialKg,25);assert.equal(p.current.developingActiveKg,25);
});

test('held versus working imported body forecast shows actual commitment cliff without creating minds',()=>{
 for(const kg of [70580.15,204480935.91]){const s=fixture();s.planetaryTheaters={theaters:{[A]:{stockKg:1e15}}};delete s.planetaryMetabolism.nodes[A];const a=api(),held=withNode(s,A,body(A,kg)),expanding=withNode(held,A,{commitment:'expand',standingHarvest:{enabled:true,limitKg:1e15,processedKg:0}}),idle=planetaryCognitionProjection(s,{holderId:A,projectedState:held},a,inputs(s,a)),active=planetaryCognitionProjection(held,{holderId:A,projectedState:expanding},a,inputs(held,a));close(idle.projected.demand,.1);close(active.projected.demand,.1+.9*kg/100000);assert.equal(active.projected.neuralAttentionSupply,0);assert.equal(active.projected.frontFactor,.15);assert.equal(active.current.activeKg,0);}
});

test('fresh roots bypass stale snapshot callbacks and legacy baseline stays HOME after disconnect',()=>{
 const s=fixture();fund(s,A,3);s.planetaryMetabolism.imports=[{theaterId:A,sourceType:'site',sourceId:'hollow'}];s.sites=[{id:'hollow',owned:true,health:100}];const a=api({planetaryNeuralLocalConnection:()=>true,planetaryCognitionAttentionInputs:state=>{assert.notEqual(state,s);return {capacity:21,used:planetaryCognitionAttentionDemand(state,a)+9.5,legacyDemandByCategory:{projects:9.5}};},planetaryCognitionAttention:()=>({capacity:1e9})}),disconnected={...s,planetaryMetabolism:{...s.planetaryMetabolism,imports:[]}},before=JSON.stringify(s),after=JSON.stringify(disconnected),p=planetaryCognitionProjection(s,{holderId:A,projectedState:disconnected,legacyCapacityDelta:-5,legacyDemandDeltaByCategory:{projects:-4.5}},a);
 assert.equal(JSON.stringify(s),before);assert.equal(JSON.stringify(disconnected),after);assert.equal(p.current.connectedToHome,true);assert.equal(p.current.capacity,21);assert.equal(p.legacyCapacity,15);assert.equal(p.projected.connectedToHome,false);assert.equal(p.projected.capacity,6);assert.equal(p.projectedLegacyCapacity,10);assert.equal(p.projected.demand,.1);
 const home=planetaryCognitionProjection(s,{holderId:'home',projectedState:disconnected,legacyCapacityDelta:-5,legacyDemandDeltaByCategory:{projects:-4.5}},a);assert.equal(home.projected.capacity,10);assert.equal(home.projected.demand,5);
});

test('physical transfer projection moves supported tissue once, never carries the HOME legacy base',()=>{
 const s=fixture();fund(s,A,3);const a=api(),projected={...s,planetaryNeuralSupport:{holders:{[A]:{...s.planetaryNeuralSupport.holders[A],supportKg:20000,grownKg:30000},[B]:{...s.planetaryNeuralSupport.holders[A],id:B,supportKg:40000,grownKg:60000}}}},from=planetaryCognitionProjection(s,{holderId:A,projectedState:projected},a,inputs(s,a)),to=planetaryCognitionProjection(s,{holderId:B,projectedState:projected},a,inputs(s,a));assert.equal(from.current.capacity,6);assert.equal(from.projected.capacity,2);assert.equal(to.projected.capacity,4);assert.equal(from.projected.capacity+to.projected.capacity,6);assert.equal(from.projectedLegacyCapacity,15);
});

test('canonical priorities saturate a small competing row instead of using global capacity/demand',()=>{
 const s=fixture();fund(s,A,2);s.coordination.attentionOrder=['projects','operations'];const a=api({planetaryCognitionExternalDemands:()=>[{id:'small',holderId:A,category:'projects',demand:.5},{id:'large',holderId:A,category:'operations',demand:10}]}),p=planetaryCognitionProjection(s,{holderId:A,rowId:'small'},a,inputs(s,a));assert.equal(p.projected.rowFactor,1);assert.ok(p.projected.rowFactor>p.projected.ratio);close(p.projected.rows.find(r=>r.id==='large').factor,3.5/10.1);close(sum(p.projected.rows.map(r=>r.allocated)),4);
});

test('a canonical retained-source parcel moves components without copying source supply',()=>{
 const s=fixture();s.planetaryNeuralHarvest={nodes:{[A]:{matureKg:45,operatingFactor:1,broods:[]}}};fund(s,A,1);s.planetaryNeuralSupport.holders[A].grownKg=0;const a=api(),projected={...s,planetaryNeuralSupport:{holders:{[A]:{...s.planetaryNeuralSupport.holders[A],supportKg:0},[B]:{...s.planetaryNeuralSupport.holders[A],id:B,retained:[{sourceNodeId:A,kg:45}]}}}},from=planetaryCognitionProjection(s,{holderId:A,projectedState:projected},a,inputs(s,a)),to=planetaryCognitionProjection(s,{holderId:B,projectedState:projected},a,inputs(s,a));assert.equal(from.current.capacity,2);assert.equal(from.projected.capacity,0);assert.equal(to.projected.capacity,2);assert.equal(to.projected.effectiveEquivalentMinds,1);
});

test('synchronous read reuse cannot leak baseline across states, explicit central inputs or elapsed boundaries',()=>{
 const s=fixture(),read={};let reads=0;const a=api({planetaryCognitionAttentionInputs:state=>{reads++;return {capacity:15,used:planetaryCognitionAttentionDemand(state,a)+9.5,legacyDemandByCategory:{projects:9.5}};}});
 planetaryCognitionProjection(s,{holderId:A},a,{},read);planetaryCognitionProjection(s,{holderId:B},a,{},read);assert.equal(reads,1);
 const distinct={...s};planetaryCognitionProjection(distinct,{holderId:A},a,{},read);assert.equal(reads,2);
 const custom=planetaryCognitionProjection(distinct,{holderId:'home'},a,{capacity:3,used:1,legacyDemandByCategory:{projects:1}},read);assert.equal(reads,3);assert.equal(custom.current.capacity,3);
 distinct.elapsed++;planetaryCognitionProjection(distinct,{holderId:A},a,{capacity:3,used:1,legacyDemandByCategory:{projects:1}},read);assert.equal(reads,4);
});
