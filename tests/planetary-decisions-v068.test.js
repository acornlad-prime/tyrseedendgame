import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planetaryDecisionModel,planetaryDecisionPanel,planetaryOperationsModel} from '../src/planetary-operations-ui.js';
import {planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
const theater=(id,extra={})=>({id,name:id,roles:{feeding:10,freight:10,synapse:10},tissueKg:100,immatureKg:20,remainingMaturationWorkKg:30,health:1,fuelKg:5,reserveKg:10,namedSites:[],population:0,captured:0,displaced:0,stockKg:0,...extra});
const view=extra=>({visible:true,active:true,theaters:[theater('a')],profiles:[],roles:[],operations:[],shipments:[],links:[],...extra});
test('selected decisions separate construction, maturity and operating supply without mutating state',()=>{
 const v=view(),before=JSON.stringify(v),html=planetaryDecisionPanel(v,'a');
 for(const phrase of ['Already paid','Construction','30 shared work-kg remaining','Biological maturity','Operating supply','Developing: unavailable until mature and supplied.'])assert.ok(html.includes(phrase),phrase);
 assert.equal(JSON.stringify(v),before);assert.doesNotMatch(html,/data-action=|data-invasion-review=/);
});
test('local stop precedes paid work and offers its own navigation',()=>{
 const v=view({frontier:{nodes:[{theaterId:'a',frontier:{status:'wound',reason:'Fresh ground is needed.',committedKg:20}}]}});
 const m=planetaryDecisionModel(v,'a'),html=planetaryDecisionPanel(v,'a');
 assert.equal(m.stop,'Fresh ground is needed.');assert.ok(m.entries.some(e=>e.priority==='blocked'));
 assert.ok(html.indexOf('Stopped here:')<html.indexOf('Already paid:'));
});
test('priority filters preserve exact-source custody and keep unknown names and quantities hidden',()=>{
 const known={siteId:'town',name:'Town',discovered:true,controlled:true,population:4,availablePopulation:4,garrison:{reservationId:'g',arrived:true,supplied:true}};
 const v=view({theaters:[theater('a',{namedSites:[known,{siteId:'secret-id',name:'Secret name',discovered:false,population:777777}]} )],operations:[{id:'capture-1',kind:'roundup',targetTheaterId:'a',sourceTheaterId:'a',strongholdSiteId:'town',status:'custody',requestedPeople:4}]});
 const m=planetaryDecisionModel(v,'a'),html=planetaryDecisionPanel(v,'a');
 assert.equal(m.entries.find(e=>e.title==='Town').priority,'decision'); // Custody alone reports no current work rate.
 assert.match(html,/invasion-operation-capture-1/);assert.doesNotMatch(html,/secret-id|Secret name|777777|777,777/);
 for(const value of ['decision','progressing','blocked','reconnaissance'])assert.ok(html.includes(`value="${value}"`));
 assert.doesNotMatch(html,/roundup-named-town/);
});
test('regional accounts remain deduplicated and distant work stays out of selected triage',()=>{
 const region={domainId:'shared',stockKg:9};
 const v=view({theaters:[theater('a',{domainId:'shared',nativeRemainder:region}),theater('b',{domainId:'shared',nativeRemainder:region})]});
 assert.equal(planetaryOperationsModel(v).regional.length,1);
 const m=planetaryDecisionModel(v,'b');assert.equal(m.entries.filter(e=>e.title==='Earlier regional source').length,1);
 assert.ok(m.work.every(e=>e.theaterId==='b'));
});
test('selected region precedes world accounts; critical consequences precede the action-specific commitment',()=>{
 const v=view();
 for(const [action,label,quote] of [['planetary-roundup','Capture and hold alive',{people:4,defenseKg:1000,fuelKg:50,costKg:20}],['planetary-metabolism-process','Kill and process these captives',{people:4,costKg:20}],['planetary-assault','Launch this assault',{assaultKg:5000,fuelKg:50,costKg:20,areaKm2:2}]]){
  const html=planetaryInvasionPanel(v,{selectedId:'a',preview:{action,payload:{theaterId:'a'},quote:{ok:true,...quote}},expanded:new Set()});
  assert.ok(html.indexOf('data-invasion-theater>')<html.indexOf('operations-decision'));
  assert.ok(html.indexOf('operations-decision')<html.indexOf('Remaining work across Earth'));
  const preview=html.slice(html.indexOf('<section class="invasion-preview"'),html.indexOf('Close preview'));
  assert.ok(preview.includes(label));assert.ok(preview.indexOf('Material paid now')<preview.indexOf('invasion-quote-actions'));
  if(quote.people)assert.ok(preview.indexOf('4 living people')<preview.indexOf('invasion-quote-actions'));
  if(quote.fuelKg)assert.ok(preview.indexOf('Fuel committed')<preview.indexOf('invasion-quote-actions'));
  assert.equal((preview.match(/data-action=/g)||[]).length,1);
 }
});
test('all four filters hide only other groups with native CSS and leave review handlers untouched',()=>{
 const css=fs.readFileSync(new URL('../src/planetary-invasion.css',import.meta.url),'utf8');
 for(const priority of ['decision','progressing','blocked','reconnaissance'])assert.ok(css.includes(`:has(input[value="${priority}"]:checked)`));
});
test('shipment costs and destination consequences remain visible above send, without another disclosure',()=>{
 const v=view({theaters:[theater('a'),theater('b')]});
 const html=planetaryInvasionPanel(v,{preview:{action:'planetary-metabolism-ship',payload:{fromId:'a',toId:'b'},quote:{ok:true,amountKg:50,costKg:5,duration:10}}});
 const review=html.slice(html.indexOf('<section class="invasion-preview"'),html.indexOf('Close preview'));
 assert.match(review,/Send this cargo/);assert.match(review,/Departure fuel cost: 5 kg/);assert.match(review,/Total shipment: 50 kg/);
 assert.doesNotMatch(review,/data-key="invasion-quote-account"/);
 assert.ok(review.indexOf('Total shipment: 50 kg')<review.indexOf('invasion-quote-actions'));
});
test('hunt provision and remaining home fuel are visible before departure commitment',()=>{
 const v=view();
 const html=planetaryInvasionPanel(v,{preview:{action:'planetary-awakening-hunt',payload:{},quote:{ok:true,provisionDescription:'Carry twice the transit reserve.',sourceBudgets:[{theaterId:'a',committedFuelKg:20,fuelAfterKg:30,homeRunwaySeconds:60}]}}});
 const review=html.slice(html.indexOf('<section class="invasion-preview"'),html.indexOf('Close preview'));
 assert.match(review,/Carry twice the transit reserve/);assert.match(review,/20 kg leaves with the hunt; 30 kg remains/);assert.match(review,/current upkeep before departure/);
 assert.ok(review.indexOf('Fuel left at home')<review.indexOf('invasion-quote-actions'));
});
test('view-level priority survives empty groups and changing maturity without leaking another region',()=>{
 const v=view({theaters:[theater('a',{population:3}),theater('b',{name:'Other region',stockKg:2})]});
 const selected=html=>[...html.matchAll(/value="([a-z]+)" checked/g)].map(x=>x[1]);
 assert.deepEqual(selected(planetaryDecisionPanel(v,'a',{operationsPriority:'blocked'})),['blocked']);
 v.theaters[0].population=0;v.theaters[0].immatureKg=0;
 const html=planetaryDecisionPanel(v,'a',{operationsPriority:'blocked'});
 assert.deepEqual(selected(html),['blocked']);assert.match(html,/data-key="operations-priority"/);assert.match(html,/data-operations-theater="a"/);assert.match(html,/data-key="operations-priority-results"/);
 assert.doesNotMatch(html,/Other region/);
 const other=planetaryDecisionPanel(v,'b',{operationsPriority:'reconnaissance'});
 assert.match(other,/Other region/);assert.deepEqual(selected(other),['reconnaissance']);
 assert.ok(selected(planetaryDecisionPanel(v,'a',{operationsPriority:'invalid'}))[0]!=='invalid');
 const full=planetaryInvasionPanel(v,{selectedId:'a',operationsPriority:'blocked',expanded:new Set()});
 assert.match(full,/value="blocked" checked/);
});
