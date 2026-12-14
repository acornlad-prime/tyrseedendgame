import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restoreGame,getView,act} from '../src/engine.js';
import {campaignPriorities} from '../src/campaign-priorities.js';
import {livingWorldGuidancePanel} from '../src/living-world-guidance-ui.js';
// Authored functional boundaries based on an immutable earned body. These tests
// do not claim that the changed ownership or chapter was earned.
const body=()=>restoreGame(JSON.parse(readFileSync(new URL('./fixtures/early-organism/earned-v1/connected-mixed-body.json',import.meta.url))));
test('local automatic feeding guard does not block a real distant genetic sample',()=>{
 const s=body(),home=s.sites.find(t=>t.id===s.localHabitat.siteId),t=s.sites.find(t=>t.id==='desert');s.campaign.act=4;t.owned=t.discovered=true;t.organs.feeder=1;t.organCosts.feeder=[18];t.organs.senses=1;t.organCosts.senses=[35];s.event=null;s.lifeStory.pending=null;
 assert.match(act(s,'feed',{siteId:home.id}).message,/automatically/);const before=t.feedstock,pop=t.population,r=act(s,'feed',{siteId:t.id});assert.ok(r.ok,r.message);assert.equal(t.feedstock,before-3);assert.equal(t.population,pop);assert.equal(s.hungerBiosphere.regions.desert.harvestedStock,3);
});
test('selected predatory chapters no longer demand optional city aid or actual daughter delegation',()=>{
 const s=body();s.campaign.act=3;s.campaign.path='exodus';s.hungerSovereignty.strategy='conversion';s.hungerSovereignty.government='unified';const v=getView(s);assert.equal(v.objective.title,v.devouringCampaign.objective.title);assert.doesNotMatch(v.objective.description,/Leth|entrust.*daughter/);assert.notEqual(v.planning.defaultKey,'research:canopy');assert.notEqual(v.planning.defaultKey,'resolve:partnership');
});
test('predatory objective points to native Operations rather than unrelated Earth percentage cleanup',()=>{
 const v={devouringCampaign:{selected:true},objective:{title:'Maintain a founding colony',description:'Support the actual hearts.'}};const rows=campaignPriorities({campaign:{act:3}},v);assert.equal(rows[0].system,'predatory');const html=livingWorldGuidancePanel({}, {livingWorldGuidance:{visible:true,pressures:rows,changes:[]}});assert.match(html,/data-tab="operations"/);assert.match(html,/data-section="campaign-command"/);
});
test('late primary planning stays on the actual invasion rather than a deprecated departure or ark',()=>{
 const s=body();s.campaign.act=4;s.campaign.path='exodus';s.hungerSovereignty.strategy='conversion';s.hungerSovereignty.government='unified';s.discoveries.push(...['rooting','defense','language','mobility','sovereignty','cartography','delegation','continental','planetary_metabolism']);const v=getView(s);assert.equal(v.planning.defaultKey,null);assert.equal(v.planning.campaignGoal.title,v.devouringCampaign.objective.title);assert.equal(v.planning.campaignGoal.navigation.tab,'operations');assert.notEqual(v.planning.campaignGoal.navigation.section,'predatory-finale');
});

// Authored source eligibility, not an earned encounter or free research grant.
test('recurring human observation supplies language study without the obsolete singular visitor flag',async()=>{
 const {discoveryPlan}=await import('../src/origins.js');const {DISCOVERIES}=await import('../src/content.js');
 const s=body(),d=DISCOVERIES.find(d=>d.id==='language');s.flags.encounter=false;s.communityHunting={cases:[{communityId:'reservoir',observed:false,choiceAt:null}]};
 let q=discoveryPlan(s,d,{},'study-encounter');assert.ok(q.reason);
 s.communityHunting.cases[0].observed=true;q=discoveryPlan(s,d,{},'study-encounter');assert.equal(q.reason,'');assert.equal(q.cost,45);assert.equal(q.duration,55);assert.ok(q.sources.some(r=>r.kind==='site'&&r.id==='reservoir'));assert.equal(s.flags.encounter,false);
 s.communityHunting.cases[0].observed=false;s.communityHunting.cases[0].choiceAt=12;assert.equal(discoveryPlan(s,d,{},'study-encounter').reason,'');
});

// Authored delivered packet tests presentation eligibility, not earned conquest.
test('marine landing controls accept the native interceptor and reject noncombat bodies',async()=>{
 const {hungerMarineView}=await import('../src/hunger-marine.js');const s=body();s.discoveries.push('sovereignty');s.campaign.policies.authority='rule';s.selectedSite='ridge';
 const g={id:'test-arrived',actorId:'player',formId:'hive_interceptor',capital:[86],readiness:1,adaptations:[],location:{kind:'site',siteId:'coast'}};s.forces.groups.push(g);
 s.hungerMarine.passages.push({id:'test-packet',groupId:g.id,sourceId:'ridge',targetId:'coast',status:'delivered',deliveredAt:1,travelDuration:270,cargo:110});
 assert.equal(hungerMarineView(s).passages.at(-1).assaultReason,'');g.formId='scout';assert.match(hungerMarineView(s).passages.at(-1).assaultReason,/military/);g.formId='hive_interceptor';g.readiness=0;assert.match(hungerMarineView(s).passages.at(-1).assaultReason,/military/);
});

test('knowledge-limited desktop exposes exact allocation controls without independent stocks',async()=>{
 const {knowledgeDomainsPanel}=await import('../src/knowledge-life-ui.js');const s=body();s.campaign.act=4;s.selectedSite='ridge';s.sites.find(t=>t.id==='ridge').discovered=true;s.discoveries.push('continental','planetary_metabolism');
 const v=getView(s);v.presentation={mapSites:[{id:'ridge',information:{current:true,status:'direct'}}],selectedDetail:'current'};
 const allocation=v.hungerDomains.domains[0].offers[0].sizeOffers[0].allocationOffers[0];allocation.expeditionGroups=[{name:'Freight brood',bodies:1}];allocation.guardedGroups=[{name:'Station guard',bodies:3}];
 const html=knowledgeDomainsPanel(s,v);assert.match(html,/Freight brood/);assert.match(html,/Station guard/);assert.match(html,/Choose an exact tract and field allocation/);assert.match(html,/allocationId/);assert.match(html,/Regional stocks and population: no recent report/);assert.doesNotMatch(html,/surviving scenario residents|finite civic organic stock/);
 assert.match(html,/maintained physical field network|actual geographic gateways|bounded area/);
});

test('Operations points to one affordable crossing preparation without duplicating purchase controls',async()=>{
 const {campaignCommandPanel}=await import('../src/campaign-command-ui.js');const s=body();const model={visible:true,selected:true,stage:'regional',label:'Feeding front',objective:{title:'Reach another shore',description:'Keep support alive.'},actionGroups:[],proofs:{},blockers:[]};
 const v={devouringCampaign:model,hungerMarine:{siteId:s.selectedSite,siteName:'Current body',offers:[{id:'surface-raft',name:'Surface raft',cost:240,duration:140,capacity:1200,disabledReason:''}],structures:[]}};
 const html=campaignCommandPanel(s,v);assert.match(html,/Prepare your next crossing/);assert.match(html,/240/);assert.match(html,/data-tab="life" data-section="life-world"/);assert.doesNotMatch(html,/data-action="life-hunger-marine-build"/);
 v.hungerMarine.offers[0].disabledReason='Insufficient actual reserve.';assert.doesNotMatch(campaignCommandPanel(s,v),/Prepare your next crossing/);
});

test('a stalled paid collector names protected local power consumers without pretending priority creates power',async()=>{
 const {campaignCommandPanel}=await import('../src/campaign-command-ui.js');const s=body();s.projects.push({siteId:s.selectedSite,kind:'build',target:'collector'});const model={visible:true,selected:true,stage:'regional',sourceId:s.selectedSite,label:'Station',objective:{},actionGroups:[],proofs:{},blockers:[]};
 const html=campaignCommandPanel(s,{devouringCampaign:model,siteRates:{[s.selectedSite]:{supply:3.79,maintenance:3.267,serviceDemand:2.7}}});assert.match(html,/Paid construction has no local work power/);assert.match(html,/stationed-force maintenance/);assert.match(html,/protected services need 2.7/);assert.match(html,/Work priority cannot take power/);
});

test('Operations exposes actual standalone field blockers and delivered cargo without advancing it',async()=>{
 const {campaignCommandPanel}=await import('../src/campaign-command-ui.js');const state={sites:[],projects:[],campaign:{act:4}},view={devouringCampaign:{visible:true},hungerDomains:{jobs:[{id:'field',domainName:'Observed coast',siteName:'Held port',status:'returning',reason:'Restore paid gateway power.',cargo:120,cargoDelivered:80,physicalAreaKm2:2,startedAt:1}]}};const before=JSON.stringify({state,view}),html=campaignCommandPanel(state,view);assert.match(html,/Field fronts and returning food/);assert.match(html,/Restore paid gateway power/);assert.match(html,/has physically arrived/);assert.match(html,/data-section="life-world"/);assert.equal(JSON.stringify({state,view}),before);
});
