import test from 'node:test';
import assert from 'node:assert/strict';
import {LIVING_ORGANISM_CRISES,livingOrganismCrisesView,livingOrganismCrisesFromView} from '../src/living-organism-crises.js';
import {livingBodySilhouette,livingBodyNetworkPanel,livingOrganismCrisesPanel,livingOrganismPanel} from '../src/living-organism-ui.js';

test('eight authored situations are linked to actual owner actions, not recurring popup state',()=>{
 assert.equal(LIVING_ORGANISM_CRISES.length,8);const ids=new Set(LIVING_ORGANISM_CRISES.map(s=>s.id));for(const s of LIVING_ORGANISM_CRISES)for(const id of s.links)assert(ids.has(id));
 const model={records:LIVING_ORGANISM_CRISES.map((s,i)=>({id:`native-${i}`,crisisId:s.id,status:'building',outcome:'Paid native work remains unfinished.'})),actions:LIVING_ORGANISM_CRISES.map(s=>({crisisId:s.id,action:'native-action',payload:{id:s.id},label:'Pay native owner',reason:'Insufficient actual reserve.',cost:12}))};
 const before=structuredClone(model),view=livingOrganismCrisesView({owner:model});assert.deepEqual(model,before);assert.equal(view.scenes.length,8);for(const s of view.scenes){assert.equal(s.outcomes[0].status,'building');assert.equal(s.actions[0].reason,'Insufficient actual reserve.');}
 const html=livingOrganismCrisesPanel({livingOrganismCrises:view});assert.equal((html.match(/data-crisis=/g)||[]).length,8);assert.match(html,/data-life-payload/);assert.match(html,/disabled aria-disabled/);assert.doesNotMatch(html,/setTimeout|setInterval|dialog/);
 assert.deepEqual(livingOrganismCrisesView({}),{visible:false,scenes:[]});
});
test('last decision reuses exact native consent quotes, not a parallel consent flag',()=>{
 const v={hungerUnification:{visible:true,actions:[{label:'Consenting cohort',action:'life-unification-unify',payload:{decisionId:'exact-1',count:6,confirm:true},quote:{ok:true,cost:70,message:'Work can start.'}}],tissues:[{id:'tissue-1',count:6,status:'supported'}]}};
 const c=livingOrganismCrisesFromView(v).scenes.find(s=>s.id==='last-decision');assert.equal(c.actions[0].cost,70);assert.equal(c.actions[0].reason,'');assert.equal(c.actions[0].payload.decisionId,'exact-1');assert.match(c.actions[0].confirmation,/irreversible/);assert.match(c.outcomes[0].text,/Independent politics has ended/);
});
test('refuge account never treats stale receiving report as current occupancy',()=>{
 const c=livingOrganismCrisesFromView({migrationCampaign:{waves:[{id:'wave',stage:'receiving report unconfirmed',receivingConfirmed:false,landed:null,sustained:null,controls:[],destinations:[]}]}}).scenes.find(s=>s.id==='refuge-dependency');assert.match(c.outcomes[0].text,/no current occupancy/);assert.doesNotMatch(c.outcomes[0].text,/null|0 confirmed/);
});
test('installed function geometry changes with anatomy, dormancy and molt, not an ideology tint',()=>{
 const organ={id:'feeder',name:'Feeding folds',installed:2,operating:1,molting:1,dormant:0,space:3,capital:20,maintenance:2};const node={id:'home',siteId:'home',name:'Home',scale:'nest organs',organs:[organ],functions:[{id:'digestion',name:'Digestion',organs:[organ]}],status:'molting'};
 const svg=livingBodySilhouette(node);assert.match(svg,/data-body-function="digestion"/);assert.match(svg,/1\/2 operating · molt/);assert.match(svg,/stroke-dasharray/);assert.doesNotMatch(svg,/cognition/);assert.equal(livingBodySilhouette({...node,organs:[]}), '');
 const m={visible:true,nodes:[node],jobs:[],previews:[],dependencies:[]};const before=structuredClone(m);const html=livingBodyNetworkPanel({livingBodyNetwork:m},'home');assert.match(html,/20 kg embodied/);assert.deepEqual(m,before);assert.equal(livingBodyNetworkPanel({livingBodyNetwork:m},'hidden'),'');
});
test('owner controls preserve command payload and escape projected names',()=>{
 const html=livingOrganismPanel({organismPaths:{visible:true,actions:[{label:'<script>',action:{type:'organism-path-native',id:'receipt',choice:'execute'},disabledReason:'Not supplied'}],records:[]}});assert.match(html,/data-action="organism-path-native"/);assert.match(html,/&quot;id&quot;:&quot;receipt&quot;/);assert.match(html,/&lt;script&gt;/);assert.match(html,/disabled/);
});

test('ordinary options are not crises; all eight require specific current material conflicts',async()=>{
 const {livingOrganismCrisisEligibility,triggeredLivingOrganismCrises}=await import('../src/living-organism-crises.js');
 const s={sites:[{id:'home',owner:null,owned:true,biomass:0},{id:'city',owner:'cities',owned:false}],regionalTransport:{orders:[]}};
 const v={presentation:{mapSites:s.sites.map(t=>({id:t.id,information:{current:true}}))},siteRates:{home:{serviceDemand:2,maintenanceFactor:.5,dominionUpkeepDemand:4,dominionUpkeep:1,settlementUpkeep:1}},livingBodyNetwork:{nodes:[{siteId:'home',name:'Home'}],jobs:[{id:'molt',siteId:'home',status:'building'}]},organismPaths:{records:[{id:'tribute',kind:'dominion',siteId:'home',endedAt:null,data:{sourceId:'city'}},{id:'contract',kind:'cooperation',siteId:'home',endedAt:null,data:{maxFootprint:3}},{id:'departure',kind:'departure',siteId:'home',endedAt:null,data:{organId:'heart'}}]},planetaryResponseNetwork:{graph:{edges:[{sourceId:'home',targetId:'city',kind:'food',demand:4,delivered:0,functioning:false}]},actors:[{actorId:'cities',objective:'cooperation'}],commitments:[{id:'defense',actorId:'cities',kind:'protect',siteId:'home',status:'active'}]},hungerUnification:{visible:true,siteId:'home',remaining:6,actions:[{action:'life-unification-unify',payload:{siteId:'home',count:6},quote:{ok:true}}]},feedingFronts:{crises:[{id:'front',siteId:'home',processingRate:4,deliveryRate:1,reason:'The real route limits delivery.'}]},migrationCampaign:{waves:[{id:'wave',destinationId:'home',receivingConfirmed:true,landed:3,sustained:3,controls:[],destinations:[]}]}};
 v.livingOrganismConflicts={cityMolt:{siteId:'home',organId:'collector',demand:2,withSourceService:1,currentService:0},colonyHeart:{siteId:'home',organId:'heart',stage:'planned',demand:2,withSourceService:1,withoutSourceService:0}};
 const before=structuredClone(v),g=livingOrganismCrisisEligibility(s,v);for(const [id,state]of Object.entries(g)){assert(state.active,id);assert(state.evidence.length,id);}assert.deepEqual(v,before);
 const quiet={...v,livingOrganismConflicts:{},livingBodyNetwork:{nodes:[],jobs:[]},organismPaths:{records:[]},planetaryResponseNetwork:{graph:{edges:[]},actors:[],commitments:[]},feedingFronts:{plans:[],crises:[]},migrationCampaign:{waves:[],proposals:[{action:'migration-plan',payload:{}}]},hungerUnification:{...v.hungerUnification,remaining:100}};
 assert(Object.values(livingOrganismCrisisEligibility(s,quiet)).every(x=>!x.active));assert.equal(triggeredLivingOrganismCrises(s,quiet).visible,false);
 const unknown={...v,presentation:{mapSites:[]}};assert(Object.values(livingOrganismCrisisEligibility(s,unknown)).every(x=>!x.active));
});
