import test from 'node:test';
import assert from 'node:assert/strict';
import {diplomacyAccessPreview} from '../src/diplomacy-preview.js';
import {campaignPanel} from '../src/campaign-ui.js';
import {localHabitatGutCapacity,localHabitatRawFoodPreview,createLocalHabitat,startLocalHabitat,localHabitatQuote} from '../src/local-habitat.js';

// Authored read-only boundaries, not an earned campaign or a grant of rights.
function fixture(){return {selectedSite:'home',discoveries:[],sites:[{id:'home',name:'Primary root',owned:true,health:1,discovered:true,core:true,biomass:140,organs:{}},{id:'port',name:'Named shore',owner:'renewal',discovered:true,act:3,population:180,industry:10,health:1,organs:{}}],campaign:{act:4,daughters:[],factions:{renewal:{treaty:false,relation:0}}},civicPowers:{accesses:[]},governance:{agreements:[]},forces:{occupations:[]},projects:[]};}
const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
const helpers={escape:x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),num:x=>String(x??0),icon:()=>'',actionButton:(label,action,id,why)=>`<button data-action="${action}"${why?' disabled':''}>${label}</button>`};

test('negotiation preview names the primary payer, actual role and limited rights before any payment',()=>{
 const s=freeze(fixture()),before=structuredClone(s),q=diplomacyAccessPreview(s,'renewal',{homeId:'home'});
 assert.equal(q.status,'No agreement');assert.equal(q.costKg,100);assert.equal(q.duration,60);assert.equal(q.payerName,'Primary root');assert.equal(q.availableKg,140);
 assert.match(q.roleRequirement,/ready Envoy/);assert.match(q.roleRequirement,/Farwalker cannot/);assert.match(q.scope,/no extraction, custody, offensive force, fleet or sovereign command/);assert.match(q.outcome,/only limited service entry/);
 assert.deepEqual(s,before);
});
test('successful service negotiation is not shown as no agreement or invented blanket treaty',()=>{
 const s=fixture();s.civicPowers.accesses.push({actorId:'renewal',siteId:'port',status:'provisional'});
 const before=structuredClone(s),q=diplomacyAccessPreview(freeze(s),'renewal',{homeId:'home'});
 assert.equal(q.status,'Limited service entry');assert.equal(q.treaty,false);assert.deepEqual(q.limitedSiteNames,['Named shore']);assert.deepEqual(s,before);
 const html=campaignPanel(s,{homeId:'home',campaign:{act:4,factions:[{id:'renewal',name:'Watershed',treaty:false,relation:0}]}},helpers);
 assert.match(html,/Limited service entry/);assert.match(html,/Limited service sites: Named shore/);assert.match(html,/100 kg from Primary root \(140 kg available\)/);assert.match(html,/Fund access negotiations · 100 kg/);assert.doesNotMatch(html,/No treaty/);
 assert(html.indexOf('no extraction')<html.indexOf('data-action="treaty"'));assert.deepEqual(s,before);
});
test('lost local eligibility removes current service entry while historical record remains',()=>{
 const s=fixture();s.civicPowers.accesses.push({actorId:'renewal',siteId:'port',status:'provisional'});s.sites[1].administration='rule';
 assert.equal(diplomacyAccessPreview(s,'renewal').status,'No agreement');assert.equal(s.civicPowers.accesses.length,1);
});
test('actual treaty and extra limited sites remain distinct and unknown places stay hidden',()=>{
 const s=fixture();s.campaign.factions.renewal.treaty=true;s.governance.agreements.push({kind:'access',status:'active',participants:['player','renewal'],siteIds:['port','hidden']});s.sites.push({...s.sites[1],id:'hidden',name:'Unknown interior',discovered:false},{...s.sites[1],id:'other',name:'Other shore'});s.civicPowers.accesses.push({actorId:'renewal',siteId:'other',status:'earned'});
 const q=diplomacyAccessPreview(s,'renewal');assert.equal(q.status,'Access treaty in force');assert.deepEqual(q.treatySiteNames,['Named shore']);assert.deepEqual(q.limitedSiteNames,['Other shore']);assert.match(q.treatyTerms,/1 local energy/);
});
test('gut preview uses the canonical capacity including integration and preserves raw material',()=>{
 const s=fixture();s.microbialOrigin={stage:'emerged',siteId:'home'};s.sites[0].feedstock=100;s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);
 s.localHabitat.gutKg=4;s.localHabitat.organs.digestion=1;
 const before=structuredClone(s),q=localHabitatRawFoodPreview(freeze(s),45,'home');assert.equal(q.capacityKg,20);assert.equal(q.afterKg,49);assert.equal(q.overflowKg,29);assert.equal(q.freeKg,16);assert.deepEqual(s,before);
 const integrated=structuredClone(s);integrated.localHabitat.territorialIntegrated=true;integrated.sites[0].organs.feeder=4;
 assert.equal(localHabitatGutCapacity(integrated),32);assert.equal(localHabitatQuote(integrated,integrated.sites[0]).gutCapacityKg,32);
 assert.equal(localHabitatRawFoodPreview(integrated,45,'port'),null);assert.equal(localHabitatRawFoodPreview(integrated,-1),null);
});
test('integrated source exhaustion explains the regional source, not an ineffective local pocket survey',()=>{
 const s=fixture();s.microbialOrigin={stage:'emerged',siteId:'home'};s.sites[0].feedstock=100;s.sites[0].organs.feeder=1;s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);
 s.sites[0].feedstock=0;
 assert.match(localHabitatQuote(s,s.sites[0]).limitation,/Survey and connect another pocket/);
 s.localHabitat.territorialIntegrated=true;
 assert.match(localHabitatQuote(s,s.sites[0]).limitation,/finite feeding stock is exhausted/);assert.match(localHabitatQuote(s,s.sites[0]).limitation,/feeding policy and operating regeneration/);assert.match(localHabitatQuote(s,s.sites[0]).limitation,/Local pocket surveys do not refill/);
});

import {diplomacyAccessPanel} from '../src/diplomacy-preview-ui.js';
test('supported diplomacy panel exposes current limited rights and exact native terms without legacy controls',()=>{
 const s=fixture();s.civicPowers.accesses.push({actorId:'renewal',siteId:'port',status:'provisional'});const before=structuredClone(s);
 const html=diplomacyAccessPanel(freeze(s),{homeId:'home',campaign:{act:4,factions:[{id:'renewal',name:'Watershed',treaty:false,treatyReason:'Move a ready Envoy first.'}]}},helpers);
 assert.match(html,/id="diplomacy-access"/);assert.match(html,/Limited service entry/);assert.match(html,/Named shore/);assert.match(html,/100 kg from Primary root/);assert.match(html,/Another negotiation payment alone does not earn broader rights/);assert.match(html,/data-action="treaty" disabled/);assert.doesNotMatch(html,/policy-authority|diplomatic-gift|No treaty/);assert.deepEqual(s,before);
 assert.equal(diplomacyAccessPanel(s,{campaign:{act:2,factions:[]}},helpers),'');
});
