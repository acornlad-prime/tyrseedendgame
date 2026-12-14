import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlanetaryCognition,planetaryCognitionKnowledgeAt,planetaryCognitionSources,planetaryCognitionTick,planetaryCognitionView,planetaryCognitionQuote,planetaryCognitionProjection} from '../src/planetary-cognition.js';
import {createPlanetaryWar} from '../src/planetary-war.js';
const A='eu_atlantic',B='eu_central';
const body=id=>({theaterId:id,roles:{assault:1000,infiltration:1000,feeding:1000,freight:1000,defense:1000,synapse:1000},fuelKg:1e9,reserveKg:1e9,operatingFactor:1,commitment:'hold',broods:[],standingHarvest:null});
function fixture(){
 const sourceRanges=Array.from({length:20},(_,i)=>({sourceSystem:'planetary-theaters',sourceId:`${A}.consumed-${i}`,siteId:null,domainId:'europe',outcome:'consumed',people:10,startCursor:0,endCursor:10,firstAt:10,lastAt:100}));
 const s={elapsed:1000,sites:[],lifeAccount:{receipts:[],sourceRanges},coordination:{attentionOrder:[]},planetaryMetabolism:{nodes:{[A]:body(A),[B]:body(B)},imports:[],links:[],reservations:[],shipments:[]},planetaryNuclear:{strikes:[]},planetaryNeuralSupport:{holders:{}},planetaryWar:{accounts:{},assaults:[],formations:[]}};
 s.planetaryCognition=createPlanetaryCognition(s);s.planetaryCognition.knowledgeByHolder[B]=planetaryCognitionSources(s);
 let maps=0,connected=true;Object.defineProperty(sourceRanges,'map',{value:function(fn){maps++;return Array.prototype.map.call(this,fn);},configurable:true});
 const api={planetaryNeuralMeldStatus:()=>({nodes:[]}),planetaryMetabolismOperationalArteries:()=>connected?[{fromId:A,toId:B,operational:true}]:[],planetaryCognitionAttentionInputs:()=>({capacity:15,used:9.5,legacyDemandByCategory:{projects:9.5}})};
 return {s,api,maps:()=>maps,reset:()=>{maps=0;},disconnect:()=>{connected=false;}};
}

test('knowledge read and propagation fingerprint source ranges once, preserving exact independent results',()=>{
 const {s,api,maps,reset}=fixture(),before=JSON.stringify(s),known=planetaryCognitionKnowledgeAt(s,A,api);
 assert.equal(known.length,20);assert.equal(maps(),1);assert.equal(JSON.stringify(s),before);
 known[0].label='caller-owned';assert.notEqual(planetaryCognitionKnowledgeAt(s,A,api)[0].label,'caller-owned');
 reset();s.elapsed+=.25;planetaryCognitionTick(s,.25,api);assert.equal(maps(),1);
 assert.deepEqual(s.planetaryCognition.knowledgeByHolder[A],s.planetaryCognition.knowledgeByHolder[B]);
});

test('one cognition view shares lookups; every quote equals an independent fresh read',()=>{
 const {s,api,maps}=fixture(),before=JSON.stringify(s),view=planetaryCognitionView(s,api);
 assert.equal(maps(),1);assert.equal(JSON.stringify(s),before);
 for(const node of view.nodes)for(const offer of node.offers)assert.deepEqual(offer.quote,planetaryCognitionQuote(s,offer.action,offer.payload,api));
});

test('same-time source, connectivity and physical changes are visible on the next operation',()=>{
 const {s,api,disconnect}=fixture();assert.equal(planetaryCognitionKnowledgeAt(s,B,api).length,20);
 // The next operation must revalidate old dated memories against the new bounds.
 s.lifeAccount.sourceRanges[0].startCursor=10;s.lifeAccount.sourceRanges[0].endCursor=20;s.lifeAccount.sourceRanges[0].firstAt=200;s.lifeAccount.sourceRanges[0].lastAt=300;
 assert.equal(planetaryCognitionKnowledgeAt(s,B,api).length,19);
 disconnect();s.planetaryCognition.knowledgeByHolder[B]=[];assert.equal(planetaryCognitionKnowledgeAt(s,B,api).length,0);
 assert.equal(planetaryCognitionKnowledgeAt(s,A,api).length,19);
 s.planetaryMetabolism.nodes[A].roles={synapse:0};assert.equal(planetaryCognitionKnowledgeAt(s,A,api).length,0);
});

test('plan-only read reuse never leaks into a physical owner overlay or another canonical state',()=>{
 const {s,api}=fixture(),read={},plan={id:'prospective',kind:'warning-dispersal',theaterId:A};
 const proposal={holderId:A,rowId:plan.id,projectedState:{...s,planetaryCognition:{...s.planetaryCognition,plans:[plan]}}};
 assert.deepEqual(planetaryCognitionProjection(s,proposal,api,{},read),planetaryCognitionProjection(s,proposal,api));
 const changed={...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes:{...s.planetaryMetabolism.nodes,[A]:{...s.planetaryMetabolism.nodes[A],fuelKg:0}}}};
 const physical={holderId:A,projectedState:changed};assert.deepEqual(planetaryCognitionProjection(s,physical,api,{},read),planetaryCognitionProjection(s,physical,api));
 assert.deepEqual(planetaryCognitionProjection(changed,{},api,{},read),planetaryCognitionProjection(changed,{},api));
});


test('a physical population overlay recalculates the resistance proof after plan-only reuse',()=>{
 const {s,api}=fixture();s.planetaryTheaters={theaters:{[A]:{id:A,population:1e6,initialPopulation:1e6,initialAreaKm2:100,controlledAreaKm2:0}},namedSites:{}};s.planetaryWar=createPlanetaryWar(s);
 const read={},plan={id:'prospective',kind:'warning-dispersal',theaterId:A},plans={...s.planetaryCognition,plans:[plan]},proposal={holderId:A,rowId:plan.id,projectedState:{...s,planetaryCognition:plans}};
 const supplied=planetaryCognitionProjection(s,proposal,api,{},read);assert.ok(supplied.projected.rowDemand>0);
 const empty={...proposal,projectedState:{...proposal.projectedState,planetaryTheaters:{...s.planetaryTheaters,theaters:{[A]:{...s.planetaryTheaters.theaters[A],population:0,controlledAreaKm2:100}}}}};
 const result=planetaryCognitionProjection(s,empty,api,{},read);assert.equal(result.projected.rowDemand,0);assert.deepEqual(result,planetaryCognitionProjection(s,empty,api));
});

test('plan-only proposals share one immutable physical graph; owner overlays rebuild it',()=>{
 const {s,api}=fixture();let graphReads=0;
 api.planetaryNeuralMeldStatus=()=>{graphReads++;return {nodes:[]};};
 const read={},plan={id:'prospective',kind:'warning-dispersal',theaterId:A},proposal={holderId:A,rowId:plan.id,projectedState:{...s,planetaryCognition:{...s.planetaryCognition,plans:[plan]}}};
 const first=planetaryCognitionProjection(s,proposal,api,{},read),initial=graphReads;
 assert.equal(initial,1,'One physical graph, not one per candidate');
 const second=planetaryCognitionProjection(s,proposal,api,{},read);assert.equal(graphReads,initial);assert.deepEqual(second,first);
 first.projected.holderIds.length=0;assert.notEqual(second.projected.holderIds.length,0,'Caller snapshots cannot mutate shared graph');
 const changed={...s,planetaryMetabolism:{...s.planetaryMetabolism,nodes:{...s.planetaryMetabolism.nodes,[A]:{...s.planetaryMetabolism.nodes[A],fuelKg:0}}}};
 planetaryCognitionProjection(s,{holderId:A,projectedState:changed},api,{},read);assert.ok(graphReads>initial,'Physical owner proposal needs a fresh graph');
});

test('repair, disconnection and moved neural support rebuild physical projection graphs',()=>{
 const {s,api}=fixture();api.planetaryMetabolismOperationalArteries=state=>state.planetaryMetabolism.links;
 const supported=id=>({id,supportKg:40000,grownKg:60000,operatingFactor:1,mode:'full',broods:[],retained:[],knowledge:[]});
 s.planetaryNeuralSupport.holders[A]=supported(A);
 const read={},plan={id:'prospective',kind:'warning-dispersal',theaterId:A},proposal={holderId:A,projectedState:{...s,planetaryCognition:{...s.planetaryCognition,plans:[plan]}}};
 planetaryCognitionProjection(s,proposal,api,{},read);
 const linked={...s,planetaryMetabolism:{...s.planetaryMetabolism,links:[{fromId:A,toId:B,operational:true}]}};
 for(const state of [linked,{...linked,planetaryMetabolism:{...linked.planetaryMetabolism,links:[{fromId:A,toId:B,operational:false}]}},{...s,planetaryNeuralSupport:{...s.planetaryNeuralSupport,holders:{[B]:supported(B)}}}]){
  const changed={holderId:A,projectedState:state},cached=planetaryCognitionProjection(s,changed,api,{},read),fresh=planetaryCognitionProjection(s,changed,api);
  assert.deepEqual(cached,fresh,'Repaired/disabled links or transferred support cannot reuse the old physical graph');
 }
 const joined=planetaryCognitionProjection(s,{holderId:A,projectedState:linked},api,{},read);assert.ok(joined.projected.holderIds.includes(B));
 const moved=planetaryCognitionProjection(s,{holderId:A,projectedState:{...s,planetaryNeuralSupport:{...s.planetaryNeuralSupport,holders:{[B]:supported(B)}}}},api,{},read);assert.ok(moved.projected.capacity<moved.current.capacity);
});

test('native propagation reuses only unchanged holder-owned memory and notices new bounds, loss and reconnect',()=>{
 const {s,api,disconnect}=fixture();
 const advance=()=>{s.elapsed+=.25;planetaryCognitionTick(s,.25,api);};advance();
 const a=s.planetaryCognition.knowledgeByHolder[A],b=s.planetaryCognition.knowledgeByHolder[B];
 assert.notEqual(a,b);assert.notEqual(a[0],b[0]);advance();
 assert.equal(s.planetaryCognition.knowledgeByHolder[A],a);assert.equal(s.planetaryCognition.knowledgeByHolder[B],b);
 s.lifeAccount.sourceRanges[0].endCursor=11;s.lifeAccount.sourceRanges[0].lastAt=101;advance();
 const fresh=s.planetaryCognition.knowledgeByHolder[A],other=s.planetaryCognition.knowledgeByHolder[B];
 assert.equal(fresh[0].cursor,11);assert.equal(other[0].cursor,11);assert.notEqual(fresh[0],other[0]);
 assert.equal(fresh[1],a[1],'Stable per-owner receipt remains its own object');
 disconnect();s.planetaryCognition.knowledgeByHolder[B]=[];advance();assert.equal(s.planetaryCognition.knowledgeByHolder[B].length,0);
 s.planetaryMetabolism.nodes[A].roles.synapse=0;advance();assert.equal(s.planetaryCognition.knowledgeByHolder[A],undefined);
});

test('projection source scope restores after exceptions and never leaks into same-time next reads',async()=>{
 const {withPlanetaryCognitionSourceRead}=await import('../src/planetary-cognition.js');
 const {s,api,maps,reset}=fixture();reset();
 withPlanetaryCognitionSourceRead(s,()=>{planetaryCognitionKnowledgeAt(s,A,api);planetaryCognitionKnowledgeAt(s,B,api);});assert.equal(maps(),1);
 assert.throws(()=>withPlanetaryCognitionSourceRead(s,()=>{planetaryCognitionKnowledgeAt(s,A,api);throw Error('stop');}),/stop/);
 s.lifeAccount.sourceRanges[0].startCursor=10;s.lifeAccount.sourceRanges[0].endCursor=20;s.lifeAccount.sourceRanges[0].firstAt=200;s.lifeAccount.sourceRanges[0].lastAt=300;
 assert.equal(planetaryCognitionKnowledgeAt(s,A,api).length,19);
 const overlay={...s,lifeAccount:{...s.lifeAccount,sourceRanges:[]}};
 withPlanetaryCognitionSourceRead(s,()=>{assert.equal(planetaryCognitionKnowledgeAt(s,A,api).length,19);assert.equal(planetaryCognitionKnowledgeAt(overlay,A,api).length,0);});
});

test('propagation ignores dominated duplicates but still rejects forged newer source identities',()=>{
 const {s,api}=fixture();s.elapsed+=.25;planetaryCognitionTick(s,.25,api);
 const expected=structuredClone(s.planetaryCognition.knowledgeByHolder[A]),ref=expected[0];
 s.planetaryCognition.knowledgeByHolder[B].unshift({...ref,sourceId:'forged-source',observedAt:ref.observedAt+1});
 s.planetaryCognition.knowledgeByHolder[B].push({...ref,observedAt:ref.observedAt-1});
 s.elapsed+=.25;planetaryCognitionTick(s,.25,api);
 assert.deepEqual(s.planetaryCognition.knowledgeByHolder[A],expected);assert.deepEqual(s.planetaryCognition.knowledgeByHolder[B],expected);
 assert.notEqual(s.planetaryCognition.knowledgeByHolder[A][0],s.planetaryCognition.knowledgeByHolder[B][0]);
});
