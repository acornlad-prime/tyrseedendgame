import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignPriorities,transportPriorities,arrivalPriority} from '../src/campaign-priorities.js';
import {livingWorldGuidance} from '../src/living-world-guidance.js';
import {livingWorldGuidancePanel} from '../src/living-world-guidance-ui.js';
import {earthObserversPanel} from '../src/earth-observers-ui.js';
const state=()=>({campaign:{act:4},elapsed:100,sites:[{id:'home',discovered:true,name:'Home'}],selectedSite:'home'});
const view=()=>({planetaryScale:{available:true,regions:[{id:'a',name:'Origin',discovered:true},{id:'b',name:'Refuge',discovered:true}]},objective:{title:'Move populations, not a single town',description:'House and supply real arrivals.'},regionalTransport:{orders:[{id:'o1',kind:'evacuate',fromId:'a',toId:'b',status:'blocked',reason:'Receiving housing was lost.',amount:1000000,delivered:40000,trips:1}],voyages:[{orderId:'o1',people:20000}],routeOptions:[]},earthObservers:{visible:true,fiction:'Fictional accounts',records:[{id:'field-body',kind:'scientist',title:'Seven organs',body:'An early observation',time:7}]},bodyPlans:{siteId:'home',siteName:'Home',plans:[{id:'fan',name:'Sun fan',specializationReason:'',needs:[]}]}});
test('actual evacuation blockers and current objective precede optional body plans',()=>{
 const s=state(),v=view(),g=livingWorldGuidance(s,v);
 assert.deepEqual(g.pressures.map(r=>r.system),['transport','objective','body']);
 assert.match(g.pressures[0].detail,/40,000 \/ 1,000,000 people arrived/);assert.match(g.pressures[0].detail,/20,000 still aboard/);
 const html=livingWorldGuidancePanel(s,v);assert.match(html,/data-tab="planet" data-section="regional-transport" data-region-id="a"/);assert.doesNotMatch(html,/data-action=/);
});
test('loading is paid work, not a false blocker; pause does not claim deliveries',()=>{
 const s=state(),v=view();v.regionalTransport.orders[0].status='loading';v.regionalTransport.orders[0].reason='Loading corridor 8% complete.';
 assert.equal(campaignPriorities(s,v)[0].status,'working');s.paused=true;assert.equal(campaignPriorities(s,v)[0].status,'paused');
});
test('live evacuation account leads dated scientist history, without minting events',()=>{
 const v=view(),before=structuredClone(v),html=earthObserversPanel(v);
 assert.ok(html.indexOf('Current evacuation account')<html.indexOf('Seven organs'));assert.match(html,/not a new eyewitness report/);assert.doesNotMatch(html,/<details[^>]* open/);
 assert.equal(earthObserversPanel(v),html);assert.deepEqual(v,before);
});
test('unknown or stale receiving regions cannot leak movement; completed work leaves urgent guidance',()=>{
 const s=state(),v=view();v.planetaryScale.regions[1].information={current:false};assert.deepEqual(transportPriorities(v),[]);
 delete v.planetaryScale.regions[1].information;v.regionalTransport.orders[0].status='completed';v.regionalTransport.orders[0].reason='';v.regionalTransport.voyages=[];
 assert.equal(transportPriorities(v)[0].status,'complete');assert.ok(!campaignPriorities(s,v).some(r=>r.id==='transport:o1'));
});
test('arrival block uses received facts, explains independent ownership and never selects opposition',()=>{
 const late={ark:{voyage:{progress:100,duration:100},arrivalReason:'Openly oppose Mother before approaching an unagreed lineage shore.',destination:'Warm World'}};
 const v={late,presentation:{late}},r=arrivalPriority(v);assert.equal(r.system,'mother');assert.match(r.detail,/peaceful berth or a lineage compact/);assert.match(r.detail,/returning to the departure port/);
 const html=livingWorldGuidancePanel(state(),{livingWorldGuidance:{visible:true,pressures:[r],changes:[]}});assert.match(html,/data-section="mother-negotiation"/);assert.doesNotMatch(html,/data-action=/);
 assert.equal(arrivalPriority({...v,presentation:{late:null}}),null);
 late.ark.voyage.progress=90;assert.equal(arrivalPriority(v),null);
});
test('migration points at an actually quoted available route, never an invented ready action',()=>{
 const v=view();v.regionalTransport.orders=[];v.planetaryProgression={selectedProgramme:'migration'};v.regionalTransport.routeOptions=[{payload:{kind:'evacuate',fromId:'a',toId:'b'},quote:{ok:true,people:50000}}];
 assert.equal(campaignPriorities(state(),v)[0].status,'ready');v.regionalTransport.routeOptions[0].quote.ok=false;assert.ok(!campaignPriorities(state(),v).some(r=>r.id==='transport:ready'));
});
test('the engine guidance uses the final planetary objective, not its earlier legacy objective',async()=>{
 const {createGame,getView}=await import('../src/engine.js');const s=createGame();s.campaign.act=4;s.microbialOrigin.stage='emerged';
 const v=getView(s,{includePlanning:false}),goal=v.livingWorldGuidance.pressures.find(r=>r.system==='objective');
 assert.ok(goal);assert.equal(goal.title,v.objective.title);assert.equal(goal.detail,v.objective.description);
});
test('late panel offers peaceful negotiation navigation next to a blocked completed passage',async()=>{
 const {latePanel}=await import('../src/late-ui.js');const v={late:{act:5,ark:{built:true,voyage:{progress:100,duration:100,from:'orbital',to:'warm'},arrivalReason:'Openly oppose Mother before approaching an unagreed lineage shore.',destination:'Warm World'},projects:[],destinations:[],finales:[]}};
 const helpers={escape:v=>String(v??''),num:v=>String(v??0),icon:()=>'',actionButton:(label,action)=>`<button data-action="${action}">${label}</button>`};
 const html=latePanel(state(),v,helpers);assert.match(html,/data-key="arrival-blocker"/);assert.match(html,/data-tab="horizons" data-section="mother-negotiation"/);assert.match(html,/peaceful berth or a lineage compact/);assert.match(html,/data-action="cancel-voyage"/);
});
test('cancelled evacuation keeps its existing passengers and blocked arrival visible until the voyage ends',()=>{
 const s=state(),v=view(),o=v.regionalTransport.orders[0],voyage=v.regionalTransport.voyages[0];
 o.status='cancelled';o.reason='No further departures. Existing manifests finish their journey or wait safely for access.';
 voyage.reason='Receiving housing was lost. Passengers remain aboard.';
 let row=transportPriorities(v)[0];assert.equal(row.status,'blocked');assert.match(row.detail,/No new departures/);assert.match(row.detail,/20,000 still aboard/);assert.match(row.detail,/Receiving housing was lost/);
 assert.equal(campaignPriorities(s,v)[0].status,'blocked');assert.match(earthObserversPanel(v),/Receiving housing was lost/);
 voyage.reason='';row=transportPriorities(v)[0];assert.equal(row.status,'working');assert.match(row.detail,/existing manifest is still in passage/);assert.doesNotMatch(row.detail,/goal is complete/);
 voyage.people=0;voyage.status='returning';assert.equal(transportPriorities(v)[0].status,'working');
 v.regionalTransport.voyages=[];assert.deepEqual(transportPriorities(v),[]);assert.ok(!campaignPriorities(s,v).some(r=>r.id==='transport:o1'));
});
