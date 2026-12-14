import test from 'node:test';
import assert from 'node:assert/strict';
import {forceSupplyControls} from '../src/forces-ui.js';
import {planetaryAwakeningPanel} from '../src/planetary-awakening-ui.js';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const group=()=>({player:true,id:'g1',location:{kind:'site',siteId:'actual-source'},supplyReason:'This region has no stored biomass.'});
test('depleted resupply has one visible reason and navigates to the actual site supply account',()=>{
 const g=group(),v={ownedCount:2,siteRates:{a:{connected:true},b:{connected:true}}},before=structuredClone([g,v]);
 const html=forceSupplyControls(g,v,{escape});
 assert.match(html,/data-action="group-supply" data-group="g1" disabled/);
 assert.equal((html.match(/<p class="blocked-reason">This region has no stored biomass\.<\/p>/g)||[]).length,1);
 assert.doesNotMatch(html,/disabled-action-reason/);
 assert.match(html,/data-tab="map" data-inspect-site="actual-source" data-section="territory-supply"/);
 assert.match(html,/only if a working route can deliver/);assert.deepEqual([g,v],before);
});
test('without a known supply network the remedy inspects local body supply without inventing shipments',()=>{
 const html=forceSupplyControls(group(),{},{escape});assert.match(html,/data-tab="body" data-inspect-site="actual-source"/);assert.doesNotMatch(html,/territory-supply|Request supply|data-action="supply"/);
 const moving=group();moving.location={kind:'travel',from:'secret',to:'hidden'};
 assert.doesNotMatch(forceSupplyControls(moving,{},{escape}),/data-inspect-site|secret|hidden/);
 assert.equal(forceSupplyControls({...group(),player:false},{},{escape}),'');
});
test('available resupply retains native dispatch and does not show a false shortage',()=>{
 const html=forceSupplyControls({...group(),supplyReason:''},{},{escape});assert.match(html,/data-action="group-supply"/);assert.doesNotMatch(html,/disabled|blocked-reason|data-inspect-site/);
});
test('unobserved planetary hunt preserves step five without revealing target material or creating an order',()=>{
 const v={visible:true,offers:[],stages:[],integration:{},hunt:{observed:false,target:{remainingMineralKg:987654321}}};const before=structuredClone(v),html=planetaryAwakeningPanel(v);
 assert.match(html,/5\. Hunt as an actual planetary creature · not yet observed/);assert.ok(html.indexOf('5. Hunt')<html.indexOf('6. Become'));
 assert.match(html,/not an automatic purchase queue/);assert.doesNotMatch(html,/987654321|987,654,321/);assert.deepEqual(v,before);
});
