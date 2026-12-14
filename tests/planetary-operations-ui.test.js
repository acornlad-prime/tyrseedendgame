import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryOperationsModel,planetaryOperationsPanel,planetaryStageGuidance} from '../src/planetary-operations-ui.js';
import {act,restoreGame} from '../src/engine.js';
import {planetaryInvasionView} from '../src/planetary-invasion.js';

// Authored display boundaries, not earned outcomes or gameplay assistance.
const theater=(id,extra={})=>({id,name:id==='a'?'Atlantic':'Congo',domainId:'africa',tissueKg:1000,immatureKg:0,roles:{feeding:400,freight:200,synapse:100},stockKg:0,population:0,captured:0,displaced:0,reserveKg:100,fuelKg:100,namedSites:[],...extra});
const view=(extra={})=>({active:true,visible:true,theaters:[theater('a')],operations:[],shipments:[],links:[],proof:{sourceExhaustion:{complete:false}},...extra});
const awakening=(extra={})=>({visible:true,stages:[],offers:[],world:{ready:true},hunt:{completed:false},...extra});
const stage=(id,extra={})=>({id,mode:'active',complete:true,operatingFactor:1,components:[{mature:true}],...extra});

test('remaining work preserves coarse, named and shared regional scope without duplicating the region',()=>{
 const remainder={domainId:'africa',name:'Earlier Africa',stockKg:40,population:2,captured:3,displaced:4};
 const a=theater('a',{tissueKg:0,nativeRemainder:remainder});
 const b=theater('b',{nativeRemainder:structuredClone(remainder),namedSites:[{siteId:'town',name:'Manitoba',discovered:true,controlled:true,feedstockKg:90,population:2,protectedPopulation:2}]});
 const v=view({theaters:[a,b]}),before=structuredClone(v),m=planetaryOperationsModel(v),html=planetaryOperationsPanel(v,'b');
 assert.equal(m.coarse.length,0);assert.equal(m.named.length,1);assert.equal(m.regional.length,1);assert.equal(m.regional[0].theaterId,'b');
 assert.match(html,/The theater accounts show no remaining source or residents/);assert.match(html,/Manitoba/);assert.match(html,/not totals to add together/);
 assert.match(html,/2 protected residents within the independent count/);assert.deepEqual(v,before);
});

test('undiscovered names and quantities stay hidden; only existing survey counts are shown',()=>{
 const v=view({theaters:[theater('a',{namedSites:[{siteId:'secret',name:'Hidden Ground',discovered:false,population:777777,feedstockKg:888888}]})]});
 const m=planetaryOperationsModel(v),html=planetaryOperationsPanel(v,'a');
 assert.equal(m.named.length,0);assert.equal(m.unknown[0].count,1);
 assert.doesNotMatch(html,/Hidden Ground|777,777|888,888|secret/);assert.match(html,/data-invasion-prepare="recon-a"/);
});

test('conquest, traveling garrison, supplied access and explicit processing stay separate',()=>{
 const site={siteId:'town',name:'Known Town',discovered:true,controlled:true,population:5,feedstockKg:0,garrison:{reservationId:'g1',arrived:false,supplied:false}};
 let v=view({theaters:[theater('a',{namedSites:[site]})]});
 let html=planetaryOperationsPanel(v,'a');assert.match(html,/Controlled, garrison traveling/);assert.doesNotMatch(html,/data-invasion-prepare="process-named-town"/);
 site.garrison.arrived=true;site.garrison.supplied=true;site.captured=5;site.population=0;
 html=planetaryOperationsPanel(v,'a');assert.match(html,/Controlled, arrived garrison supplied/);assert.match(html,/data-invasion-prepare="process-named-town"/);
 site.controlled=false;html=planetaryOperationsPanel(v,'a');assert.match(html,/data-invasion-prepare="stronghold-town"/);
});

test('paid work includes custody, cargo, neural development and bounded growth without inferred completion',()=>{
 const v=view({theaters:[theater('a',{immatureKg:50,standingHarvest:{enabled:true,processedKg:5,limitKg:30},processingOrder:{processedPeople:1,requestedPeople:4}})],operations:[{kind:'roundup',sourceTheaterId:'a',targetTheaterId:'a',status:'custody',capturedPeople:10,requestedPeople:20},{kind:'assault',status:'completed',sourceTheaterId:'a'}],shipments:[{fromId:'a',toId:'b',status:'travelling',kind:'fuel',amountKg:30},{status:'arrived',amountKg:99}],neuralSupport:{holders:[{id:'a',developingSupportKg:100,developingGrownKg:200,effectiveEquivalentMinds:5}]},frontier:{nodes:[{theaterId:'a',frontier:{status:'budget',processedKg:20,committedKg:10,reason:'Work fuel cap reached.'}},{theaterId:'b',detailsStatus:'deferred'}]}});
 const m=planetaryOperationsModel(v),html=planetaryOperationsPanel(v,'a');
 assert.equal(m.work.length,7);assert.equal(m.deferredFrontiers.length,1);
 assert.match(html,/10 of 20 requested people captured/);assert.match(html,/Not spendable at the destination until arrival/);assert.match(html,/Developing: unavailable until mature and supplied/);
 assert.match(html,/Work fuel cap reached/);assert.match(html,/Their work continues out of view/);assert.doesNotMatch(html,/Territorial assault/);
});

test('zero coarse population and numerical source residue do not override native readiness or named work',()=>{
 const v=view({theaters:[theater('a',{stockKg:.00001,namedSites:[{discovered:true,siteId:'x',name:'Named residents',population:2,feedstockKg:0}]})],proof:{sourceExhaustion:{complete:true},remainder:{totals:{independentEarthAndTransitPeople:2}}}});
 const html=planetaryOperationsPanel(v,'a');assert.match(html,/finite source is exhausted/);assert.match(html,/2 living people remain/);assert.match(html,/Named residents/);assert.doesNotMatch(html,/Earth is complete|all outcomes resolved/);
});

test('preserved, developing and mature partly supplied planetary stages have different next actions',()=>{
 const a=awakening({stages:[stage('circulation'),stage('cortex',{mode:'local'}),stage('senses',{complete:false,components:[{mature:false}]}),stage('predation',{operatingFactor:.25})]});
 let g=planetaryStageGuidance(view({awakening:a}));assert.equal(g.next.section,'awakening-stage-cortex');assert.equal(g.stages[1].status,'Preserved');assert.equal(g.stages[2].status,'Developing');assert.equal(g.stages[3].status,'Mature, partly supplied');
 a.stages[1].mode='active';g=planetaryStageGuidance(view({awakening:a}));assert.equal(g.next.section,'awakening-stage-senses');assert.match(g.next.detail,/Already paid/);
 a.stages[2].complete=true;a.stages[2].components[0].mature=true;a.stages[0].repairNeeded=true;
 g=planetaryStageGuidance(view({awakening:a}));assert.equal(g.next.section,'awakening-stage-circulation');assert.equal(g.stages[0].status,'Needs repair');
});

test('missing stage uses current native blocker; hunt, world cleanup and integration have their own destinations',()=>{
 const a=awakening({stages:[stage('circulation')],offers:[{id:'cortex',quote:{ok:false,reason:'Restore the real cortical source.'}}]});
 let g=planetaryStageGuidance(view({awakening:a}));assert.equal(g.next.section,'awakening-stage-cortex');assert.match(g.next.detail,/Restore the real cortical source/);
 a.stages=['circulation','cortex','senses','predation'].map(id=>stage(id));a.world={ready:false,blockers:['Actual travelers remain.']};
 g=planetaryStageGuidance(view({awakening:a}));assert.equal(g.next.section,'planetary-remaining-work');assert.equal(g.next.detail,'Actual travelers remain.');
 a.world.ready=true;g=planetaryStageGuidance(view({awakening:a}));assert.equal(g.next.section,'planetary-awakening-hunt');
 a.hunt.completed=true;g=planetaryStageGuidance(view({awakening:a}));assert.equal(g.next.section,'planetary-awakening-integration');
 a.ready=true;g=planetaryStageGuidance(view({awakening:a}));assert.equal(g.next.title,'Review the final awakening');
});

test('local preparation calls out paid missing roles and does not pool distant attention or arriving stock',()=>{
 const v=view({theaters:[theater('a',{roles:{assault:100},immatureKg:20,broods:[{roles:{feeding:20}}],availableReserveKg:7,stockKg:10000})],cognition:{attention:{homeComponentId:'home',components:[{id:'home',holderIds:['b'],capacity:1e12,demand:0},{id:'local',holderIds:['a'],capacity:20,demand:40}]}}});
 const html=planetaryOperationsPanel(v,'a');assert.match(html,/No mature feeding, freight, synaptic tissue/);assert.match(html,/feeding development is already paid/);
 assert.match(html,/7 kg spendable now; 10 t unprocessed source is not reserve/);assert.match(html,/40 demand \/ 20 capacity in this connected body/);assert.doesNotMatch(html,/1,000,000,000,000/);
});

test('rendering offers only navigation and existing forms; escapes untrusted labels without new commands',()=>{
 const v=view({theaters:[theater('a',{name:'<script>alert(1)</script>',population:3})],awakening:awakening()});
 const html=planetaryOperationsPanel(v,'a');assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>|data-action=|data-invasion-form=|NaN|undefined/);
 assert.match(html,/data-invasion-values="\{\}"/);assert.match(html,/Navigation keeps time running/);assert.equal(planetaryOperationsPanel({active:false},'a'),'');
});

test('immutable pre-promotion checkpoint reaches the operations projection without advancing or rewriting state',()=>{
 const raw=JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-invasion-v044/earned-pre-promotion-v1.json.gz.b64',import.meta.url),'utf8').trim(),'base64')));
 const s=restoreGame(raw);assert.equal(act(s,'planetary-invasion-begin').ok,true);
 const before=JSON.stringify(s),v=planetaryInvasionView(s),selected=v.theaters[0].id;
 const html=planetaryOperationsPanel(v,selected);assert.match(html,/Remaining work across Earth/);assert.doesNotMatch(html,/undefined|NaN/);assert.equal(JSON.stringify(s),before);
});

test('closed global lists retain counts without rendering every row during live reports',()=>{
 const v=view({theaters:[theater('a',{namedSites:[{siteId:'town',name:'Known Town',discovered:true,controlled:true,population:3}]})]});
 const closed=planetaryOperationsPanel(v,'a',{expanded:new Set()});assert.match(closed,/Known named grounds with remaining accounts · 1/);assert.match(closed,/Known Town/);assert.match(closed,/<details data-key="operations-named"[^>]*><summary>Known named grounds with remaining accounts · 1<\/summary><\/details>/);
 const open=planetaryOperationsPanel(v,'a',{expanded:new Set(['operations-named'])});assert.match(open,/Known Town/);assert.match(open,/data-lazy-disclosure="operations-named" open/);
});

test('paid mineral preparation and vessel development do not imply finished anatomy or an ending',()=>{
 const v=view({parallelWork:{criticalPath:[{theaterId:'a',name:'Atlantic',remainingRawKg:1000,seconds:50,bindingConstraint:'freight',paused:false}]},finale:{cradles:[{theaterId:'a',structureKg:100,maturedKg:20}]}});
 const m=planetaryOperationsModel(v),html=planetaryOperationsPanel(v,'a');assert.equal(m.work.length,2);assert.match(html,/limited by freight/);assert.match(html,/50 game sec remaining at this rate/);assert.match(html,/Earth’s awakening comes later/);
});

test('mature but inadequately supplied organs point to the actual limiting source before a hunt',()=>{
 const stages=['circulation','cortex','senses','predation'].map(id=>stage(id));
 stages[0].operatingFactor=.25;stages[0].components[0].operating={factor:.25,reason:'The organ needs actual fuel at this source.'};
 const g=planetaryStageGuidance(view({awakening:awakening({stages})}));assert.equal(g.next.section,'awakening-stage-circulation');assert.match(g.next.detail,/actual fuel at this source/);
});
