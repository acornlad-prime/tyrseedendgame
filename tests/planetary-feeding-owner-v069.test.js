import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame,act,getView} from '../src/engine.js';
import {planetaryFeedingOrderOwner,planetaryRegionalWork} from '../src/planetary-regional-work.js';
import {planetaryDecisionModel,planetaryDecisionPanel} from '../src/planetary-operations-ui.js';
import {planetaryInvasionPanel,planetaryInvasionPrepareExistingForm} from '../src/planetary-invasion-ui.js';
import {regionalWorkDisclosures,revealRegionalWorkTarget} from '../src/planetary-work-ui.js';
import {createInvasionDraftStore} from '../src/invasion-drafts.js';

const order=extra=>({enabled:true,limitKg:100,processedKg:25,setupFuelKg:2,startedAt:10,...extra});
const theater=extra=>({id:'a',name:'Atlantic',domainId:'old-region',tissueKg:1000,roles:{feeding:400,freight:200,synapse:100},health:1,fuelKg:100,reserveKg:100,stockKg:1000,population:0,captured:0,displaced:0,namedSites:[],harvestAccess:{ok:true},standingHarvest:order(),...extra});
const view=t=>({active:true,visible:true,elapsed:100,theaters:[t],operations:[],shipments:[],links:[],profiles:[],roles:[]});
const ownerPanel=(v,t)=>{const id=planetaryFeedingOrderOwner(t).inspect.section,html=planetaryInvasionPanel(v,{selectedId:t.id,expanded:new Set(['invasion-theater-account'])}),start=html.indexOf(`id="${id}"`);assert(start>=0,id);return html.slice(start,html.indexOf('</section>',start));};

test('the chosen feeding action lands on its source-owned receipt and native controls, not generic body accounting',()=>{
 const t=theater(),v=view(t),before=structuredClone(v),owner=planetaryFeedingOrderOwner(t),m=planetaryDecisionModel(v,'a'),source=m.entries.find(e=>e.id==='source:a'),work=m.work.find(w=>w.kind==='feeding');
 assert.equal(owner.inspect.section,'invasion-feeding-order-a-theater-a');assert.match(source.action,/data-section="invasion-feeding-order-a-theater-a"/);assert.doesNotMatch(source.action,/invasion-body-status/);
 assert.deepEqual(work.target,owner.inspect);assert.deepEqual(work.inspect,owner.inspect);assert.deepEqual(regionalWorkDisclosures('a',owner.inspect.section),['invasion-theater-account']);
 const html=ownerPanel(v,t);assert.match(html,/Feeding order · Atlantic/);assert.match(html,/100 kg/);assert.match(html,/25 kg/);assert.match(html,/75 kg/);assert.match(html,/2 kg setup fuel was already spent/);
 assert.match(html,/data-action="planetary-metabolism-hold"/);assert.match(html,/data-invasion-prepare="harvest-a"/);assert.match(html,/A replacement pays its own setup cost/);assert.doesNotMatch(html,/What this body is doing/);assert.deepEqual(v,before);
});

test('active district stop consequence precedes the direct feeding Hold control',()=>{
 const t=theater({district:{status:'active'}}),v=view(t),before=structuredClone(v),html=ownerPanel(v,t);
 const consequence=html.indexOf('Holding this order also stops this body’s active rooted district.'),hold=html.indexOf('data-action="planetary-metabolism-hold"');
 assert(consequence>=0);assert(hold>consequence);assert.match(html,/Its paid tissue and finished output remain/);assert.deepEqual(v,before);
 t.district.status='stopped';assert.doesNotMatch(ownerPanel(v,t),/Holding this order also stops/);
});

test('held, interrupted and completed records retain the same owner without promising a free resume',()=>{
 const t=theater(),v=view(t),id=planetaryFeedingOrderOwner(t).inspect.section;
 t.standingHarvest.enabled=false;let html=ownerPanel(v,t);assert.equal(planetaryFeedingOrderOwner(t).inspect.section,id);assert.match(html,/<strong>Held\.<\/strong>/);assert.doesNotMatch(html,/data-action="planetary-metabolism-hold"|Resume/);assert.match(html,/data-invasion-prepare="harvest-a"/);
 assert.match(planetaryDecisionPanel(v,'a'),/data-section="invasion-feeding-order-a-theater-a"/);
 t.standingHarvest.enabled=true;t.fuelKg=0;html=ownerPanel(v,t);assert.match(html,/Waiting for fuel/);assert.equal(planetaryRegionalWork(v)[0].inspect.section,id);
 t.standingHarvest.enabled=false;t.standingHarvest.processedKg=100;html=ownerPanel(v,t);assert.match(html,/Limit reached/);assert.match(html,/Remaining allowance:<\/strong> 0 kg/);
});

test('named and regional feeding receipts review their own source, without borrowing coarse access denial',()=>{
 const t=theater({harvestAccess:{ok:false,reason:'Coarse source is inaccessible.'},namedSites:[{siteId:'town',name:'Town',discovered:true,controlled:true,feedstockKg:500,garrison:{reservationId:'g',arrived:true,supplied:true}}],nativeRemainder:{domainId:'old-region',name:'Old region',stockKg:500,availableStockKg:500}}),v=view(t);
 for(const [source,section,form] of [[{sourceSiteId:'town'},'invasion-feeding-order-a-named-town','harvest-named-town'],[{sourceDomainId:'old-region'},'invasion-feeding-order-a-regional-old-region','harvest-remainder-a']]){
  t.standingHarvest=order(source);const owner=planetaryFeedingOrderOwner(t);assert.equal(owner.inspect.section,section);assert.equal(owner.review.formId,form);assert.match(ownerPanel(v,t),new RegExp(`data-invasion-prepare="${form}"`));
  const html=planetaryInvasionPanel(v,{selectedId:'a',expanded:new Set(['invasion-theater-account','manual-front-a'])}),start=html.indexOf(`data-invasion-form-id="${form}"`);assert(start>=0,form);assert.doesNotMatch(html.slice(start,html.indexOf('</details>',start)),/Coarse source is inaccessible/);
 }
 t.standingHarvest=order({sourceSiteId:'hidden'});t.namedSites.push({siteId:'hidden',name:'Private unlocated name',discovered:false});const owner=planetaryFeedingOrderOwner(t);assert(owner.review.unavailable);assert.doesNotMatch(ownerPanel(v,t),/Private unlocated name|harvest-named-hidden/);
});

test('inspection opens the exact lazy owner; replacement review retains edited cap and allocation drafts',()=>{
 const t=theater(),owner=planetaryFeedingOrderOwner(t),account={tagName:'DETAILS',open:false,parentElement:null},section={id:owner.inspect.section,parentElement:account,scrollIntoView(){},focus(){this.focused=true}},form={dataset:{invasionFormId:'harvest-a',invasionForm:'planetary-metabolism-harvest',invasionBase:'{"theaterId":"a"}'},parentElement:account};
 const fields=[{dataset:{invasionField:'maxSourceKg'},type:'number',tagName:'INPUT',value:'17.375'},{dataset:{invasionField:'commitment'},type:'select-one',tagName:'SELECT',value:'defend',options:[{value:'resupply'},{value:'defend'}]}];
 for(const f of fields)f.closest=()=>form;form.querySelectorAll=s=>s==='[data-invasion-field]'?fields:[];form.querySelector=()=>null;
 const root={getElementById:id=>id===section.id?section:null,querySelectorAll:s=>s==='[data-invasion-form-id]'?[form]:s==='[data-invasion-field]'?fields:[]},state={paused:true},drafts=createInvasionDraftStore();for(const f of fields)drafts.remember(f,state);
 assert.equal(revealRegionalWorkTarget(root,owner.inspect.section),section);assert.equal(account.open,true);assert.equal(section.focused,true);assert.deepEqual(fields.map(f=>f.value),['17.375','defend']);
 assert.equal(planetaryInvasionPrepareExistingForm(root,owner.review.formId,{}),true);assert.deepEqual(fields.map(f=>f.value),['17.375','defend']);
 fields[0].value='1000';fields[1].value='resupply';drafts.restore(root,state,{refresh:true});assert.deepEqual(fields.map(f=>f.value),['17.375','defend']);assert.equal(state.paused,true);
});

test('earned South Atlantic chosen action and zero-time hold preserve the exact feeding receipt',()=>{
 const sha='32aefb24829d99e32fd8bea1d7e69ffb232a75ee4690dabcf7d6b8eb817ea4ad',bytes=readFileSync(new URL(`../artifacts/browser-checkpoints/sha256/${sha}/save.json`,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),sha);
 const s=restoreGame(JSON.parse(bytes)),elapsed=s.elapsed,theaterId='ocn_s_atlantic';
 for(const held of [false,true]){
  if(held)assert.equal(act(s,'planetary-metabolism-hold',{theaterId}).ok,true);const before=JSON.stringify(s),v=getView(s,{displayRequest:{version:1,tab:'operations',theaterId,openSections:['invasion-theater-account']},immutableDisplay:true}).planetaryInvasion,t=v.theaters.find(t=>t.id===theaterId),owner=planetaryFeedingOrderOwner(t);
  assert.equal(owner.inspect.section,'invasion-feeding-order-ocn_s_atlantic-theater-ocn_s_atlantic');assert.equal(t.standingHarvest.enabled,!held);
  const source=planetaryDecisionModel(v,theaterId).entries.find(e=>e.id==='source:'+theaterId);assert(source.action.includes(`data-section="${owner.inspect.section}"`));
  const html=ownerPanel(v,t);assert(html.includes(`data-feeding-order-owner="${owner.id}"`));assert.match(html,/Source cap:|Consumed by this order:|Remaining allowance:/);assert.match(html,/data-invasion-prepare="harvest-ocn_s_atlantic"/);if(held)assert.match(html,/<strong>Held\.<\/strong>/);
  assert.equal(JSON.stringify(s),before);assert.equal(s.elapsed,elapsed);
 }
});
