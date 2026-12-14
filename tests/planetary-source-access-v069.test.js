import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame,act,getView,quotePlanetaryInvasion} from '../src/engine.js';
import {planetaryRegionalWork,planetaryFeedingOrderOwner} from '../src/planetary-regional-work.js';
import {planetaryDecisionModel,planetaryDecisionPanel,planetaryOperationsPanel} from '../src/planetary-operations-ui.js';
import {planetaryInvasionPanel,planetaryInvasionPrepareExistingForm} from '../src/planetary-invasion-ui.js';

const reason='Secure new ground with paid field tissue before harvesting behind the front.';
// Authored display reports. The last test separately branches an immutable earned export.
const theater=extra=>({id:'a',name:'Atlantic',domainId:'old-region',tissueKg:1000,roles:{feeding:400,freight:200,synapse:100},health:1,fuelKg:100,stockKg:10000,population:0,captured:0,displaced:0,namedSites:[],harvestAccess:{ok:false,reason,allowedHarvestAreaKm2:0},...extra});
const view=t=>({active:true,theaters:[t],operations:[],shipments:[],links:[]});
const expansion=action=>{assert.match(action,/data-invasion-prepare="assault-a"/);assert.match(action,/targetTheaterId&quot;:&quot;a&quot;/);assert.match(action,/objective&quot;:&quot;territory&quot;/);assert.doesNotMatch(action,/harvest-a|import-a|data-action=/);};

test('remaining coarse stock without feeding access stays blocked when no order is running',()=>{
 const v=view(theater({standingHarvest:{enabled:false}})),before=structuredClone(v),m=planetaryDecisionModel(v,'a'),source=m.entries.find(e=>e.id==='source:a');
 assert.equal(m.work.length,0);assert.equal(source.priority,'blocked');assert.equal(m.stop,reason);assert.match(source.detail,/Secure new ground/);expansion(source.action);
 const html=planetaryDecisionPanel(v,'a');assert.match(html,/Stopped here:/);assert.doesNotMatch(html,/No local stop is reported|Review finite feeding/);assert.deepEqual(v,before);assert.doesNotMatch(planetaryOperationsPanel(v,'a'),/Inspect finite feeding/);
});

test('source headline and next control agree without hiding another blocked paid owner',()=>{
 const v=view(theater({}));v.links=[{id:'ab',fromId:'a',toId:'b',enabled:false,health:0,capitalKg:50,designCapitalKg:50}];
 const m=planetaryDecisionModel(v,'a');assert.equal(m.entries.find(e=>e.priority==='blocked').id,'source:a');assert.equal(m.stop,reason);
 assert.equal(m.work.find(r=>r.kind==='artery').status,'Disconnected');assert.equal(m.entries.filter(e=>e.priority==='blocked').length,2);
 const html=planetaryDecisionPanel(v,'a');assert.match(html,/<strong>Stopped here:<\/strong> Secure new ground/);assert.match(html,/<strong>Next:<\/strong> Theater account/);
});

test('coarse access failure outranks aggregate processing and shared-work waits',()=>{
 for(const rate of [0,20]){
  const v=view(theater({processingRateKgPerSecond:rate,standingHarvest:{enabled:true,processedKg:20,limitKg:100}})),r=planetaryRegionalWork(v).find(r=>r.kind==='feeding');
  assert.equal(r.status,'No feeding access');assert.equal(r.priority,'blocked');assert.equal(r.reason,reason);assert.equal(r.target.formId,'assault-a');assert.deepEqual(r.target.values,{targetTheaterId:'a',objective:'territory'});
  expansion(planetaryDecisionModel(v,'a').entries.find(e=>e.id==='source:a').action);
 }
});

test('coarse access denial does not block named or retained regional feeding or captive processing',()=>{
 const known={siteId:'town',name:'Town',discovered:true,controlled:true,feedstockKg:40,garrison:{reservationId:'guard',arrived:true,supplied:true}};
 const v=view(theater({namedSites:[known],nativeRemainder:{domainId:'old-region',name:'Earlier region',stockKg:50},processingRateKgPerSecond:20}));
 for(const [order,scope,target] of [[{sourceSiteId:'town'},'named','harvest-named-town'],[{sourceDomainId:'old-region'},'regional','harvest-remainder-a']]){
  v.theaters[0].standingHarvest={enabled:true,processedKg:1,limitKg:20,...order};const r=planetaryRegionalWork(v).find(r=>r.kind==='feeding');
  assert.equal(r.sourceScope.kind,scope);assert.notEqual(r.priority,'blocked');assert.notEqual(r.reason,reason);assert.equal(planetaryFeedingOrderOwner(v.theaters[0]).review.formId,target);assert.equal(r.target.section,planetaryFeedingOrderOwner(v.theaters[0]).inspect.section);
 }
 v.theaters[0].standingHarvest=null;v.theaters[0].captured=5;v.theaters[0].processingOrder={requestedPeople:5,processedPeople:1};
 assert.notEqual(planetaryRegionalWork(v).find(r=>r.kind==='processing').priority,'blocked');
 const m=planetaryDecisionModel(v,'a'),account=m.entries.find(e=>e.id==='source:a'),access=m.entries.find(e=>e.id==='feeding-access:a');
 assert.equal(account.priority,'decision');assert.doesNotMatch(account.detail,/Secure new ground/);assert.equal(access.priority,'blocked');expansion(access.action);assert.equal(m.stop,reason);
 const html=planetaryDecisionPanel(v,'a');assert.match(html,/<strong>Next:<\/strong> Ecological source/);assert.match(html,/<strong>Stopped here:<\/strong> Secure new ground/);
 assert.match(account.action,/process-a/);assert.match(m.entries.find(e=>e.id==='regional:old-region').action,/harvest-remainder-a/);
 assert.match(m.entries.find(e=>e.id==='named:town').action,/harvest-named-town/);
});

test('active coarse capture uses its own status while ecological access remains a separate remedy',()=>{
 const v=view(theater({}));v.operations=[{id:'capture',kind:'roundup',status:'deploying',sourceTheaterId:'a',targetTheaterId:'a',allocation:{fuelKg:10}}];
 let m=planetaryDecisionModel(v,'a'),account=m.entries.find(e=>e.id==='source:a');
 assert.equal(account.priority,'decision');assert.match(account.action,/invasion-operation-capture/);assert.doesNotMatch(account.detail,/Secure new ground/);
 assert.equal(m.entries.find(e=>e.priority==='blocked').id,'feeding-access:a');assert.equal(m.stop,reason);expansion(m.entries.find(e=>e.id==='feeding-access:a').action);
 v.operations[0].reason='Waiting for actual shared passage aperture/loading work; the paid column has not departed.';
 m=planetaryDecisionModel(v,'a');account=m.entries.find(e=>e.id==='source:a');assert.equal(account.priority,'blocked');assert.equal(m.stop,v.operations[0].reason);
 assert.match(planetaryDecisionPanel(v,'a'),/<strong>Next:<\/strong> Theater account/);assert.equal(m.entries.find(e=>e.id==='feeding-access:a').priority,'blocked');
});

test('blocked captive work keeps its own headline rather than the independent ecological denial',()=>{
 const v=view(theater({captured:5,processingOrder:{requestedPeople:5,processedPeople:1},processingRateKgPerSecond:0,fuelKg:0})),m=planetaryDecisionModel(v,'a'),job=m.work.find(r=>r.kind==='processing');
 assert.equal(m.entries.find(e=>e.id==='source:a').priority,job.priority);assert.equal(m.stop,job.reason);assert.notEqual(m.stop,reason);
 assert.match(m.entries.find(e=>e.id==='source:a').action,/process-a/);assert.equal(m.entries.find(e=>e.id==='feeding-access:a').priority,'blocked');
});

test('native allowed residue or concealed access is not rejected solely for a zero ordinary area',()=>{
 const v=view(theater({harvestAccess:{ok:true,reason:'',allowedHarvestAreaKm2:0,terminalResidueKg:5}})),m=planetaryDecisionModel(v,'a');
 assert.equal(m.stop,null);assert.equal(m.entries.find(e=>e.id==='source:a').priority,'decision');assert.match(m.entries.find(e=>e.id==='source:a').action,/harvest-a/);
 v.theaters[0].harvestAccess={ok:true,clandestine:true,allowedHarvestAreaKm2:.1};assert.equal(planetaryDecisionModel(v,'a').stop,null);
});

test('territorial remedy changes only destination and objective, retaining edited payment and frontage',()=>{
 const fields=[['targetTheaterId','b','SELECT'],['objective','industry','SELECT'],['assaultKg','123.456','INPUT'],['fuelKg','98.7','INPUT'],['areaKm2','2.5','INPUT']].map(([key,value,tagName])=>({dataset:{invasionField:key},value,tagName,type:tagName==='SELECT'?'select-one':'number',options:['a','b','territory','industry'].map(value=>({value}))}));
 const form={dataset:{invasionFormId:'assault-a'},querySelectorAll:selector=>selector==='[data-invasion-field]'?fields:[],querySelector:()=>null,scrollIntoView(){},focus(){}},root={querySelectorAll:()=>[form]};
 const target=planetaryRegionalWork(view(theater({standingHarvest:{enabled:true,processedKg:0,limitKg:10}})))[0].target;
 assert.equal(planetaryInvasionPrepareExistingForm(root,target.formId,target.values),true);assert.deepEqual(fields.map(f=>f.value),['a','territory','123.456','98.7','2.5']);
});

test('earned Southern Ocean access remains a real blocker before and after a zero-time native hold',()=>{
 const sha='32aefb24829d99e32fd8bea1d7e69ffb232a75ee4690dabcf7d6b8eb817ea4ad',bytes=readFileSync(new URL(`../artifacts/browser-checkpoints/sha256/${sha}/save.json`,import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
 const s=restoreGame(JSON.parse(bytes)),elapsed=s.elapsed,theaterId='ocn_southern',read=()=>getView(s,{displayRequest:{version:1,tab:'operations',theaterId,openSections:[]},immutableDisplay:true}).planetaryInvasion;
 const check=held=>{
  const before=JSON.stringify(s),v=read(),t=v.theaters.find(t=>t.id===theaterId),m=planetaryDecisionModel(v,theaterId),source=m.entries.find(e=>e.id==='source:'+theaterId),feeding=m.work.find(r=>r.kind==='feeding');
  assert(t.stockKg>1e14);assert.equal(t.harvestAccess.ok,false);assert.equal(t.harvestAccess.allowedHarvestAreaKm2,0);assert.equal(source.priority,'blocked');assert.equal(m.entries.find(e=>e.priority==='blocked').id,source.id);assert.equal(m.stop,t.harvestAccess.reason);assert.match(source.detail,/Secure new ground/);
  assert.match(source.action,/data-invasion-prepare="assault-ocn_southern"/);assert.match(source.action,/targetTheaterId&quot;:&quot;ocn_southern&quot;/);assert.match(source.action,/objective&quot;:&quot;territory&quot;/);assert.doesNotMatch(source.action,/harvest-ocn_southern|import-ocn_southern/);
  if(held)assert.equal(feeding,undefined);else {assert.equal(feeding.status,'No feeding access');assert.equal(feeding.priority,'blocked');assert.equal(feeding.reason,t.harvestAccess.reason);assert.equal(feeding.target.formId,'assault-'+theaterId);}
  const q=quotePlanetaryInvasion(s,'planetary-metabolism-harvest',{theaterId,commitment:'resupply',maxSourceKg:100,confirm:true});assert.equal(q.ok,false);assert.equal(q.reason,t.harvestAccess.reason);
  const html=planetaryInvasionPanel(v,{selectedId:theaterId,expanded:new Set(['manual-front-'+theaterId])});assert.match(html,/data-invasion-form-id="assault-ocn_southern"/);assert.equal(JSON.stringify(s),before);assert.equal(s.elapsed,elapsed);
 };
 check(false);assert.equal(act(s,'planetary-metabolism-hold',{theaterId}).ok,true);check(true);
});
