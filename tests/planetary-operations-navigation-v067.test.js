import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryOperationsModel,planetaryOperationsPanel} from '../src/planetary-operations-ui.js';

// Read-only authored display scenarios. No campaign, payment or advancement.
const site=(extra={})=>({siteId:'town',name:'Known town',discovered:true,controlled:true,population:12,availablePopulation:10,protectedPopulation:2,displaced:0,captured:0,feedstockKg:100,garrison:{reservationId:'guard',arrived:true,supplied:true},...extra});
const view=(town=site(),extra={})=>({active:true,theaters:[{id:'a',name:'Atlantic',tissueKg:1000,roles:{},namedSites:town?[town]:[]},{id:'b',name:'Congo',tissueKg:1000,namedSites:[]}],operations:[],shipments:[],links:[],...extra});
const named=v=>planetaryOperationsPanel(v,'a',{expanded:new Set(['operations-named'])});

test('ordinary named residents route to the exact independent capture form before source or protected choices',()=>{
 const v=view(),before=structuredClone(v),html=named(v);
 assert.match(html,/data-invasion-prepare="roundup-named-town-population"/);
 assert.doesNotMatch(html,/data-invasion-prepare="harvest-named-town"|data-inspect-site="town"|data-invasion-form=|data-action=/);
 assert.match(html,/data-invasion-values="\{\}"/);assert.deepEqual(v,before);
});

test('displaced residents have their own exact capture destination, not independent or protected identity controls',()=>{
 const html=named(view(site({population:2,availablePopulation:0,displaced:5})));
 assert.match(html,/data-invasion-prepare="roundup-named-town-displaced"/);
 assert.doesNotMatch(html,/roundup-named-town-population|data-inspect-site="town"|harvest-named-town/);
});

test('protected and unknown population eligibility never become an ordinary capture suggestion',()=>{
 let html=named(view(site({population:2,availablePopulation:0})));
 assert.match(html,/data-inspect-site="town"/);assert.doesNotMatch(html,/roundup-named-town/);
 const town=site({protectedPopulation:0});delete town.availablePopulation;
 html=named(view(town));assert.match(html,/Inspect custody choices/);assert.doesNotMatch(html,/roundup-named-town|harvest-named-town/);
 html=named(view(site({population:0,availablePopulation:0,protectedPopulation:0})));
 assert.match(html,/data-invasion-prepare="harvest-named-town"/);
});

test('control, garrison and confirmed captivity still precede new capture navigation',()=>{
 for(const [extra,target] of [
  [{controlled:false},'stronghold-town'],
  [{garrison:null},'garrison-town'],
  [{garrison:{reservationId:'guard',arrived:true,supplied:false}},'garrison-supply-town'],
  [{captured:3},'process-named-town'],
 ]){const html=named(view(site(extra)));assert.ok(html.includes(`data-invasion-prepare="${target}"`));assert.doesNotMatch(html,/roundup-named-town/);}
 for(const garrison of [{reservationId:'guard',arrived:false,supplied:false},{reservationId:'guard',arrived:true,supplied:true,returnAt:10}]){
  const html=named(view(site({garrison})));assert.match(html,/Inspect garrison journey/);assert.doesNotMatch(html,/roundup-named-town/);
 }
});

test('already assigned exact-source capture duties route to their receipt instead of a replacement review',()=>{
 for(const status of ['deploying','fighting','custody','returning']){
  const operations=[{id:'capture-1',kind:'roundup',targetTheaterId:'a',strongholdSiteId:'town',status}];
  const html=named(view(site(),{operations}));assert.match(html,/data-section="invasion-operation-capture-1"/);assert.doesNotMatch(html,/data-invasion-prepare="roundup-named-town/);
 }
 for(const extra of [{status:'won'},{strongholdSiteId:'other'},{targetTheaterId:'b'},{sourceDomainId:'region'},{kind:'recon'}]){
  const operations=[{id:'other',kind:'roundup',targetTheaterId:'a',strongholdSiteId:'town',status:'custody',...extra}];
  assert.match(named(view(site(),{operations})),/data-invasion-prepare="roundup-named-town-population"/);
 }
});

test('returning artery cargo names the original sending body as its return destination',()=>{
 const shipments=[{id:'cargo',fromId:'a',toId:'b',status:'travelling',transportPhase:'returning',returning:true,kind:'reserve',amountKg:30,duration:12}];
 const v=view(null,{shipments}),before=structuredClone(v),work=planetaryOperationsModel(v).work;
 assert.equal(work.length,1);assert.equal(work[0].title,'Cargo returning');assert.equal(work[0].status,'Returning');
 assert.match(work[0].detail,/Returning to Atlantic; the original destination was Congo/);
 assert.match(work[0].detail,/return estimate/);assert.match(work[0].detail,/Not restored to the sending body until actual return/);
 assert.match(work[0].detail,/original destination receives no delivery/);assert.doesNotMatch(work[0].detail,/Atlantic → Congo|Not spendable at the destination/);
 assert.deepEqual(v,before);
});

test('native-body cargo retains its actual named destination on outgoing and returning summaries',()=>{
 const shipment={fromId:'a',toId:'a',status:'travelling',kind:'native-body-supply',destinationName:'Named town',amountKg:30};
 let work=planetaryOperationsModel(view(null,{shipments:[shipment]})).work;
 assert.match(work[0].detail,/Atlantic → Named town/);
 work=planetaryOperationsModel(view(null,{shipments:[{...shipment,returning:true}]})).work;
 assert.match(work[0].detail,/Returning to Atlantic; the original destination was Named town/);
 assert.doesNotMatch(work[0].detail,/undefined|NaN/);
});

test('native travelling status continues to include loading/window phases while completed cargo remains excluded',()=>{
 const shipments=['loading','waiting-window','departure-unobserved','travelling'].map(transportPhase=>({fromId:'a',toId:'b',status:'travelling',transportPhase,kind:'fuel',amountKg:20}));
 shipments.push({fromId:'a',toId:'b',status:'returned',returning:true,kind:'reserve',amountKg:90},{fromId:'a',toId:'b',status:'delivered',kind:'fuel',amountKg:90});
 const work=planetaryOperationsModel(view(null,{shipments})).work;assert.equal(work.length,4);
 assert.deepEqual(work.map(r=>r.transportPhase),['loading','waiting-window','departure-unobserved','travelling']);assert.deepEqual(work.map(r=>r.priority),['decision','blocked','reconnaissance','decision']);
 for(const r of work){assert.match(r.detail,/Atlantic → Congo/);assert.match(r.detail,/Not spendable at the destination until arrival/);}
});

test('new named destinations and return names remain escaped and lazy without adding commands',()=>{
 const v=view(site({siteId:'town"<unsafe>'}),{shipments:[{fromId:'a',toId:'a',status:'travelling',returning:true,kind:'native-body-supply',destinationName:'<unsafe>',amountKg:1}]});
 const html=planetaryOperationsPanel(v,'a');assert.match(html,/town&amp;|town&quot;&lt;unsafe&gt;/);assert.match(html,/&lt;unsafe&gt;/);assert.doesNotMatch(html,/<unsafe>|data-invasion-form=|data-action=/);
 const closed=planetaryOperationsPanel(v,'a',{expanded:new Set()});assert.match(closed,/roundup-named-|Returning to Atlantic/);assert.match(closed,/<details data-key="operations-named"[^>]*><summary>[^<]*<\/summary><\/details>/);assert.match(closed,/<details data-key="operations-paid"[^>]*><summary>[^<]*<\/summary><\/details>/);
});
