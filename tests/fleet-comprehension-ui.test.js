import test from 'node:test';
import assert from 'node:assert/strict';
import {fleetVesselStatusMarkup,fleetRouteQuoteMarkup} from '../src/fleet-ui.js';
const helpers={escape:s=>String(s).replaceAll('<','&lt;'),num:n=>String(n)};
const state={paused:true,sites:[{id:'a',name:'Source'},{id:'b',name:'Receiver'}]};
const vessel=()=>({id:'vessel-2',name:'Carrier 2',controllerId:'player',body:{biomass:1500,voyage:{from:'a',to:'b',duration:90,progress:20}},hold:{packed:20,groups:100,reserved:30},order:{sourceId:'a',targetId:'b',goal:'maintain',goalAmount:120000,delivered:200000,trips:66,sourceReserve:120,vesselReserve:500,status:'travelling'}});
test('transport separates maintained stock target from lifetime delivery and actual material',()=>{const v=vessel(),before=structuredClone(v),html=fleetVesselStatusMarkup(state,v,helpers);assert.match(html,/Lifetime delivery on this order: 200 t/);assert.match(html,/Current destination stock target: 120 t/);assert.doesNotMatch(html,/toward/);assert.match(html,/70 simulation seconds/);assert.match(html,/time is paused/);assert.match(html,/usable biomass reserve/);assert.match(html,/not a separate reserved shipment/);assert.match(html,/Carried material stays on Carrier 2/);assert.deepEqual(v,before);});
test('blocked and elapsed routes do not promise arrivals; remedies link exact ports',()=>{const v=vessel();v.order.status='blocked';v.order.reason='Restore lawful access';v.body.voyage.progress=90;const html=fleetVesselStatusMarkup(state,v,helpers);assert.match(html,/landing is awaiting/);assert.match(html,/No reliable delivery ETA/);assert.match(html,/data-inspect-site="a"/);assert.match(html,/data-inspect-site="b"/);assert.doesNotMatch(html,/0 simulation seconds/);});
test('finite delivery and missing travel data stay honest',()=>{const v=vessel();v.order.goal='deliver';v.order.delivered=1000;v.order.goalAmount=3000;v.body.voyage.duration=undefined;const html=fleetVesselStatusMarkup(state,v,helpers);assert.match(html,/2 t still to deliver/);assert.match(html,/Travel time was not recorded/);});
test('invalid or inaccessible route does not present remote stock as available cargo',()=>{
 const q={sourceId:'a',targetId:'b',reason:'Both logistics ports need lawful access.',amount:100,sourceReserve:0,vesselReserve:500,passageCost:100,passageDuration:90,upkeep:.02,roundTripCost:200,roundTripUpkeep:3.6,roundTripProvisions:203.6,cargoCapacity:6000,cargoLimit:5296.4,sourceAvailable:999999,loadAmount:999999,cargoAvailable:999999,unmetRequirements:['Both logistics ports need lawful access.']};
 const html=fleetRouteQuoteMarkup(state,q,helpers);assert.match(html,/not shown until route configuration and lawful access are valid/);assert.doesNotMatch(html,/999|Available above the shore floor/);
});

test('latest physical receipt exposes a small real unload despite rounded lifetime totals',async()=>{
 const {fleetLatestReceiptMarkup}=await import('../src/fleet-ui.js');
 const v={...vessel(),id:'vessel-5',role:'carrier'},local={sites:[{id:'b',name:'Receiver',owned:true,biomass:120004.128}]};
 const history=[{kind:'arrived',vesselId:v.id,targetId:'b',time:29.5},{kind:'unloaded',vesselId:v.id,targetId:'b',time:30,amount:5.91075},{kind:'departed',vesselId:v.id,targetId:'a',time:30},{kind:'unloaded',vesselId:'vessel-9',targetId:'b',time:31,amount:999999}];
 const before=structuredClone({local,history}),html=fleetLatestReceiptMarkup(local,v,history,helpers);
 assert.match(html,/Harvest carrier 5 delivered 5.91075 kg/);assert.match(html,/arrived at Receiver.*29.5s/);assert.match(html,/Current usable stock there: 120,004.128 kg/);assert.match(html,/not a historical delivery total or the change/);assert.doesNotMatch(html,/vessel-5|999/);assert.deepEqual({local,history},before);
 local.sites[0].owned=false;assert.doesNotMatch(fleetLatestReceiptMarkup(local,v,history,helpers),/120,004/);assert.match(fleetLatestReceiptMarkup(local,v,history,helpers),/not available here/);
 assert.equal(fleetLatestReceiptMarkup(local,v,[],helpers),'');
});
test('vessel summary keeps actionable facts visible and moves long accounting behind disclosure',()=>{
 const html=fleetVesselStatusMarkup(state,vessel(),helpers),visible=html.replace(/<details\b[^>]*>[\s\S]*?<\/details>/g,'');
 assert.match(visible,/70 simulation seconds/);assert.match(visible,/usable biomass reserve/);assert.match(visible,/Source: Source → Destination: Receiver/);assert.match(visible,/Stock target 120 t · lifetime delivered 200 t/);assert.match(visible,/Stop repeat route/);
 assert.doesNotMatch(visible,/These are minimum stock floors|Stopping removes future repeat|Unspent passage fuel/);
 assert.match(html,/<details data-key="fleet-policy-vessel-2"><summary>Accounting and cancellation consequences/);assert.doesNotMatch(html,/<details[^>]*\bopen\b/);
});

test('unbuilt selection offers explicit active-vessel inspection and paid construction before manifests',async()=>{
 const {fleetPanel}=await import('../src/fleet-ui.js');
 const full=(id,built)=>({id,role:id==='vessel-1'?'ark':'carrier',ownerId:'player',controllerId:'player',lostAt:null,body:{built,location:'a',biomass:1000,passengers:0,passengerCapacity:0},hold:{used:1000,capacity:10000,free:9000,packed:0,groups:0,reserved:0},manifest:{cargo:[],groups:[],cohorts:[]},upkeep:.01,locationName:'Source'});
 const local={...state,selectedSite:'a',sites:[{id:'a',name:'Source',neighbors:['b'],owned:true,organs:{}},{id:'b',name:'Receiver',owned:true,organs:{}}]},view={campaign:{act:4},fleet:{selectedVesselId:'vessel-1',vessels:[full('vessel-1',false),full('vessel-5',true)],jobs:[],roles:[{role:'carrier',name:'Harvest carrier',cost:1000,duration:180,energy:4,capacity:10000,passengerCapacity:0,upkeep:.01,reason:''}],history:[]}};
 const h={...helpers,actionButton:(label,action,id,reason,attrs)=>`<button data-action="${action}" ${attrs||''}${reason?' disabled':''}>${label}</button>`},before=structuredClone(view);
 const html=fleetPanel(local,view,h),roster=html.indexOf('data-key="fleet-all-vessels"');
 assert.ok(html.indexOf('Inspect active Harvest carrier 5')<roster);assert.ok(html.indexOf('Grow Harvest carrier · 1 t')<roster);assert.match(html,/Selected: Inhabited ark 1/);assert.match(html,/data-action="fleet-select" data-vessel-id="vessel-5"/);assert.deepEqual(view,before);
 view.fleet.selectedVesselId='vessel-5';const active=fleetPanel(local,view,h);assert.ok(active.indexOf('id="fleet-transfers"')<active.indexOf('data-key="fleet-all-vessels"'));assert.ok(active.indexOf('data-fleet-field="goal"')<active.indexOf('id="fleet-construction"'));assert.match(active,/data-source-id="a"/);
});
test('large fleet choices stay in closed switch disclosure with only one explicit active shortcut',async()=>{
 const {fleetPanel}=await import('../src/fleet-ui.js');
 const vessels=Array.from({length:20},(_,i)=>({id:`vessel-${i+1}`,role:i?'carrier':'ark',ownerId:'player',controllerId:'player',lostAt:null,body:{built:i>0,location:'a',biomass:1000,passengers:0,passengerCapacity:0},hold:{used:1000,capacity:10000,free:9000,packed:0,groups:0,reserved:0},manifest:{cargo:[],groups:[],cohorts:[]},upkeep:.01,locationName:'Source'}));
 const view={campaign:{act:4},fleet:{selectedVesselId:'vessel-1',vessels,jobs:[],roles:[{role:'carrier',name:'Harvest carrier',cost:1000,duration:180,energy:4,capacity:10000,passengerCapacity:0,upkeep:.01,reason:''}],history:[]}},local={...state,selectedSite:'a',sites:[{id:'a',name:'Source',neighbors:[],owned:true,organs:{}}]};
 const h={...helpers,actionButton:(label,action,id,reason,attrs)=>`<button data-action="${action}" ${attrs||''}>${label}</button>`};
 const html=fleetPanel(local,view,h),switcher=html.match(/<details data-key="fleet-switch">[\s\S]*?<\/details>/)?.[0];
 assert.ok(switcher);assert.match(switcher,/Vessels and unbuilt designs · 20/);assert.equal((switcher.match(/data-action="fleet-select"/g)||[]).length,20);assert.doesNotMatch(switcher,/\bopen\b/);
 const front=html.slice(0,html.indexOf('data-key="fleet-all-vessels"')).replace(switcher,'');
 assert.equal((front.match(/Inspect active /g)||[]).length,1);assert.match(front,/Inspect active Harvest carrier 2/);assert.ok(front.indexOf('Inspect active Harvest carrier 2')<front.indexOf('Grow Harvest carrier'));
});
