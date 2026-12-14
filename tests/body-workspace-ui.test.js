import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bodyOrganSelection,bodyOrganPicker,bodyOrganQuote,bodyStatusPanel,bodyWorkspaceTools} from '../src/body-workspace-ui.js';
import {localOrganismPanel,preferredLocalInspection} from '../src/local-organism-ui.js';
import {predatoryGrowthPanel} from '../src/predatory-growth-ui.js';
const organs=[{id:'feeder',name:'Feeding tendrils',cost:18,duration:14,energy:.7,attention:1},{id:'senses',name:'Listening tissue',cost:35,duration:24,energy:.5,attention:1},{id:'shell',name:'Armored mantle',cost:45,disabledReason:'Need defense'},{id:'future',name:'New tissue'}];

test('catalogue selects one known organ, preserves choice, and recovers from unavailable filters',()=>{
 const before=structuredClone(organs),owned={senses:2};
 const chosen=bodyOrganSelection(organs,owned,{category:'all',organId:'senses'});
 assert.equal(chosen.organ.id,'senses');assert.equal(chosen.choices.length,4);assert.deepEqual(organs,before);
 assert.equal(bodyOrganSelection(organs,owned,{category:'installed',organId:'shell'}).organ.id,'senses');
 assert.equal(bodyOrganSelection(organs,{}, {category:'installed',organId:'senses'}).category,'all');
 assert.equal(bodyOrganSelection(organs,owned,{category:'other'}).organ.id,'future');
 assert.equal(bodyOrganSelection([],{},{}).organ,null);
 const html=bodyOrganPicker(chosen,owned);assert.match(html,/label for="body-organ-category"/);assert.match(html,/id="body-organ-picker" aria-controls="body-organ-detail"/);assert.match(html,/value="senses" selected/);assert.match(html,/Listening tissue · 2 here/);assert.doesNotMatch(html,/data-action/);
});
test('selected organ quote uses current native prices and work demand rather than base catalogue values',()=>{
 const html=bodyOrganQuote(organs[0],{cost:29,duration:31,energy:1.7,attention:2,upkeep:{energy:.9,biomass:.1}});
 for(const value of ['29 kg','31 game seconds','1.7 local power · 2 attention','0.9 local power + 100 g/s'])assert.ok(html.includes(value),value);
 assert.doesNotMatch(html,/18 kg|14 game seconds/);assert.match(bodyOrganQuote({name:'Unreported'}),/Not received/);
});
test('top body status uses received transfer-aware net and actual native bottleneck, not production as income',()=>{
 const site={id:'hollow',name:'Ice <core>',biomass:19};
 const v={predatoryGrowth:{siteId:'hollow',economy:{reserveKg:19,forecastAvailable:true,netKgPerSecond:-.3,usableKgPerSecond:9,paused:true},bottleneck:'Incoming route is exhausted.'}};
 const before=structuredClone(v),html=bodyStatusPanel(site,v,{sitePicker:'<select id="build-site"></select>'});
 assert.match(html,/data-body-site="hollow"/);assert.match(html,/Ice &lt;core&gt;/);assert.match(html,/−300 g\/s when resumed/);assert.match(html,/Incoming route is exhausted/);assert.match(html,/Local usable food production/);assert.match(html,/9 kg\/s/);assert.deepEqual(v,before);
 v.predatoryGrowth.economy.forecastAvailable=false;assert.match(bodyStatusPanel(site,v),/No current forecast/);
 assert.doesNotMatch(bodyStatusPanel({...site,id:'elsewhere'},v),/Incoming route is exhausted/);
});
test('within-body context controls expose morphology in one click and omit unavailable contexts',()=>{
 const tools=bodyWorkspaceTools({predatory:true,local:true,selected:'ground'});assert.equal(tools.tool,'ground');
 assert.match(tools.html,/data-body-tool="shape" data-scroll-target="body-shape"/);assert.match(tools.html,/data-body-tool="ground" aria-pressed="true"/);assert.equal((tools.html.match(/aria-pressed="true"/g)||[]).length,1);
 const simple=bodyWorkspaceTools({selected:'ground'});assert.equal(simple.tool,'growth');assert.doesNotMatch(simple.html,/data-body-tool="ground"|data-body-tool="feeding"/);
});
test('compact feeding ground puts real selected source actions ahead of map and has no second listening purchase',()=>{
 const local={active:true,siteId:'hollow',selectedId:'sediment',nodes:[{id:'sediment',name:'Sediment',known:true,connected:true,remainingKg:80,actions:[{kind:'intake',id:'sediment',name:'Open intake',costKg:0}]},{id:'ice',name:'Hidden name',known:false,parent:'sediment',actions:[{kind:'survey',id:'ice',name:'Survey route'}]}],actions:[{kind:'organ',id:'digestion',name:'Grow digestion',costKg:12}],body:{},metabolism:{name:'Fermentation'},flow:{limitation:'Digestion is full.'}};
 const view={localHabitat:local},before=structuredClone(view),html=localOrganismPanel({selectedSite:'hollow'},view,'sediment',null,{compact:true});
 assert.match(html,/id="body-feeding-source"/);assert.ok(html.indexOf('data-kind="intake"')<html.indexOf('class="local-habitat-map"'));assert.doesNotMatch(html,/Hidden name|data-action="build"/);assert.equal((html.match(/data-kind="organ" data-id="digestion"/g)||[]).length,1);assert.match(html,/data-plan-key="build:senses"/);assert.deepEqual(view,before);
});
const predatory={siteId:'hollow',name:'Web',form:'web',allocation:{name:'Feeding',description:'Catch only finite prey.'},description:'Finite prey.',activity:'Projected flow: local food.',economy:{paused:true,usableKgPerSecond:.5,incomingKgPerSecond:.1,outgoingKgPerSecond:0},effects:{capacityKgPerSecond:2,maintenance:1,transferMultiplier:1,defenseMultiplier:1},choices:[{id:'web',kind:'form',name:'Web',costKg:24,duration:24,capacityKgPerSecond:2,energyUpkeep:1,description:'Net prey.',reason:'Already installed.'},{id:'jaws',kind:'form',name:'Jaws',costKg:36,duration:24,capacityKgPerSecond:3,energyUpkeep:2,description:'Bite prey.'}],controls:[{kind:'expand',name:'Broaden tissue',costKg:48,duration:28},{kind:'reclaim',name:'Reabsorb',costKg:0,duration:0,refundKg:12}]};
test('compact predatory view selects current form, shows its honest quote, and keeps choices stable',()=>{
 const before=structuredClone(predatory),selection={},html=predatoryGrowthPanel(predatory,{compact:true,selection});
 assert.match(html,/id="predatory-form-picker"/);assert.match(html,/value="web" selected/);assert.match(html,/24 seconds/);assert.match(html,/Already installed/);assert.equal((html.match(/data-kind="form"/g)||[]).length,1);assert.equal((html.match(/data-kind="expand"/g)||[]).length,1);assert.equal(selection.predatoryFormId,'web');assert.deepEqual(predatory,before);
 selection.predatoryFormId='jaws';const selected=predatoryGrowthPanel(predatory,{compact:true,selection});assert.match(selected,/value="jaws" selected/);assert.match(selected,/data-kind="form" data-id="jaws"/);assert.match(selected,/36 kg/);assert.doesNotMatch(selected,/data-kind="form" data-id="web"/);
});
test('application renders one selected organ and explicitly routes build deep links before reveal',()=>{
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(app,/const model=bodyOrganSelection/);assert.doesNotMatch(app,/\.map\(renderCard\)/);assert.match(app,/if\(tab==='body'\)navigateBodyWorkspace\(navigation\)/);assert.match(app,/selection.organId=key.slice\(6\)/);assert.match(app,/bodyWorkspaceSelections\[state.selectedSite\]/);assert.match(app,/input.id==='body-organ-picker'/);assert.match(app,/data-body-workspace/);
});

test('body header shows the exposed planner goal and routes review to its existing native owner',()=>{
 const goal={name:'Listening tissue',key:'build:senses',blocked:'Needs 35 biomass at the core (11 stored).',navigation:{tab:'body',siteId:'hollow',key:'build:senses'}};
 const html=bodyStatusPanel({id:'hollow',name:'Core',biomass:11},{objective:{title:'Another objective'}},{goal});
 assert.match(html,/data-body-goal/);assert.match(html,/Current goal/);assert.match(html,/Listening tissue/);assert.match(html,/Needs 35 biomass/);assert.match(html,/data-plan-key="build:senses" data-inspect-site="hollow"/);assert.doesNotMatch(html,/data-action="build"|Another objective/);
});

test('predatory work displays a known zero rate honestly and never invents a missing percentage',()=>{
 const v={...predatory,job:{duration:24,progress:5,rate:0}};
 assert.match(predatoryGrowthPanel(v,{compact:true,selection:{}}),/0% current work rate/);
 delete v.job.rate;const html=predatoryGrowthPanel(v,{compact:true,selection:{}});
 assert.match(html,/Current work rate not received/);assert.doesNotMatch(html,/NaN|unrestricted%/);
});

function fouledGround(){return {active:true,siteId:'hollow',selectedId:'sediment',metabolism:{name:'Mixed digestion'},body:{},actions:[],flow:{heldKg:7,gutCapacityKg:8,selectedWasteKg:12,wasteMultiplier:.4},nodes:[{id:'sediment',name:'Sediment',known:true,connected:true,active:true,remainingKg:80,wasteKg:12,wasteMultiplier:.4,actions:[{kind:'select',id:'sediment',name:'Feed at sediment',costKg:0},{kind:'flush',id:'sediment',name:'Flush accumulated waste',costKg:1}]},{id:'brine',name:'Brine',known:true,connected:true,active:false,remainingKg:60,wasteKg:0,wasteMultiplier:1,actions:[{kind:'select',id:'brine',name:'Feed at brine',costKg:0},{kind:'flush',id:'brine',name:'Flush accumulated waste',costKg:1,reason:'There is no accumulated waste here.'}]},{id:'unknown',parent:'sediment',name:'Secret source',known:false,wasteKg:null,wasteMultiplier:null,actions:[]}]};}
test('ground controls expose gut fullness and fouled outlet facts with one priced native flush and its tradeoff',()=>{
 const h=fouledGround(),before=structuredClone(h),html=localOrganismPanel({selectedSite:'hollow'},{localHabitat:h},null,null,{compact:true});
 assert.match(html,/Food in the gut/);assert.match(html,/7 kg \/ 8 kg/);assert.match(html,/data-active-outlet="sediment"/);assert.match(html,/Waste outlet · intake active/);assert.match(html,/12 kg/);assert.match(html,/40% of clean rate/);
 assert.equal((html.match(/data-kind="flush" data-id="sediment"/g)||[]).length,1);assert.ok(html.indexOf('Flushing costs 1 kg')<html.indexOf('data-kind="flush"'));assert.match(html,/downstream chemical trail, increasing exposure/);assert.match(html,/It is optional/);assert.deepEqual(h,before);
});
test('inspecting a clean alternative distinguishes its conditional rate from the unchanged active outlet',()=>{
 const html=localOrganismPanel({selectedSite:'hollow'},{localHabitat:fouledGround()},'brine',null,{compact:true});
 assert.match(html,/data-active-outlet="sediment"/);assert.match(html,/Waste at the current outlet/);assert.match(html,/40% of clean local digestion/);assert.match(html,/data-source-waste="brine"/);assert.match(html,/if selected/);assert.match(html,/100% of clean rate/);assert.match(html,/Digestion still uses Sediment/);assert.match(html,/closes the other intakes/);assert.doesNotMatch(html,/Flushing costs/);assert.equal((html.match(/data-kind="select" data-id="brine"/g)||[]).length,1);
});
test('unknown inspected sources expose neither waste nor invented clean-rate readings',()=>{
 const html=localOrganismPanel({selectedSite:'hollow'},{localHabitat:fouledGround()},'unknown',null,{compact:true});
 assert.doesNotMatch(html,/Secret source|data-source-waste="unknown"|100% of clean rate/);assert.match(html,/Digestion after waste/);
});

test('body header exposes actual local energy and work rates without substituting global budgets',()=>{
 const site={id:'hollow',name:'Core',biomass:11},view={energySupply:900,energyUsed:2,siteRates:{hollow:{supply:11,demand:12.71,maintenanceDeficit:0,localHabitatWork:{rate:.3,reason:'Local tissue work needs energy after existing growth.'}}},projectRates:{research:{rate:.7,reason:'Growth limited by local energy'},remote:{rate:0,reason:'Other body'}}};
 const html=bodyStatusPanel(site,view,{projects:[{id:'research',siteId:'hollow',name:'Language research'},{id:'remote',siteId:'elsewhere',name:'Remote project'}]});
 assert.match(html,/data-body-power/);assert.match(html,/11 \/ 12.71/);assert.match(html,/Demand exceeds local supply/);assert.match(html,/Local tissue: 30%/);assert.match(html,/Language research: 70%/);assert.doesNotMatch(html,/900|Remote project|Other body/);
 assert.match(bodyStatusPanel(site,{}),/Power supplied \/ requested<\/dt><dd>Not received/);
 const shortage=bodyStatusPanel(site,{siteRates:{hollow:{supply:5,demand:12,maintenanceDeficit:1.2}}});assert.match(shortage,/Maintenance lacks 1.2 local power/);
});

import {contactNotice,openingLessonMarkup} from '../src/opening-guidance-ui.js';
test('quiet global contact keeps status short and owns one collapsed set of optional hunt controls',()=>{
 const c={version:2,phase:'quiet',label:'No visitor at your roots',detail:'Your body has not been located.',counterplay:'Study movement before inviting contact.',actions:[{id:'observe',label:'Study route',description:'No person is harmed.'},{id:'purge',label:'Bury residue',costKg:3,description:'Leaves missing people recorded.'}]};
 const html=contactNotice({}, {contact:c}),disclosure=html.indexOf('class="contact-controls-disclosure"');
 assert.ok(html.indexOf('Your body has not been located.')<disclosure);assert.ok(html.indexOf('Study movement before inviting contact.')>disclosure);assert.match(html,/data-key="first-contact-controls"><summary>Hunt controls & evidence/);assert.doesNotMatch(html,/<details[^>]* open/);
 assert.equal((html.match(/data-action="life-contact-action" data-id="observe"/g)||[]).length,1);assert.equal((html.match(/data-action="life-contact-action" data-id="purge"/g)||[]).length,1);
});
test('imminent contact warnings remain visible outside optional preparation controls',()=>{
 for(const phase of ['approach','contact','report','search','located']){
  const html=contactNotice({}, {contact:{version:2,phase,label:'Incoming event',detail:'A visitor is near the outlet.',counterplay:'Respond before the funded search arrives.',preparation:{kind:'restraint',remaining:12},actions:[]}}),disclosure=html.indexOf('class="contact-controls-disclosure"');
  assert.ok(html.indexOf('A visitor is near the outlet.')<disclosure);assert.ok(html.indexOf('Respond before the funded search arrives.')<disclosure);assert.ok(html.indexOf('12 seconds remaining.')<disclosure);
 }
});
test('local-body tutorial explicitly opens its described food-route context; body planner is not duplicated by default',()=>{
 const s={localHabitat:{},microbialOrigin:{stage:'emerged'},organs:{},campaign:{act:1}},html=openingLessonMarkup(s,'first-organs');
 assert.match(html,/data-body-tool-target="ground"/);
 const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');assert.match(app,/tab!=='body'\|\|expandedDisclosures.has\('goal-disclosure'\)/);assert.match(app,/bodyWorkspaceSelection\(\).tool=target.dataset.bodyToolTarget\|\|'growth'/);
});


test('initial ground inspection prioritizes a real available survey without changing the outlet or duplicating actions',()=>{
 const h=fouledGround();h.nodes.find(n=>n.id==='unknown').actions=[{kind:'survey',id:'unknown',name:'Trace this nearby gradient',costKg:0,duration:20}];
 h.nodes.push({id:'second-unknown',parent:'sediment',name:'Secret second source',known:false,actions:[{kind:'survey',id:'second-unknown',name:'Trace this nearby gradient',costKg:0,duration:20}]});
 const before=structuredClone(h),selected=preferredLocalInspection(h);
 assert.equal(selected.id,'unknown');assert.equal(preferredLocalInspection(h,'brine').id,'brine');
 const html=localOrganismPanel({selectedSite:'hollow'},{localHabitat:h},null,null,{compact:true});
 assert.match(html,/data-active-outlet="sediment"/);assert.match(html,/value="unknown" selected/);assert.match(html,/Untraced gradient 1/);assert.match(html,/Untraced gradient 2/);assert.match(html,/No biomass cost · 20 supplied seconds/);assert.match(html,/has not changed your feeding outlet/);assert.equal((html.match(/data-kind="survey"/g)||[]).length,1);assert.doesNotMatch(html,/data-kind="select"|Secret second source/);assert.deepEqual(h,before);
 selected.actions[0].reason='Finish the committed local tissue work first.';
 assert.equal(preferredLocalInspection(h,'unknown').id,'unknown','Explicit inspection survives the job becoming blocked.');
 assert.equal(preferredLocalInspection(h).id,'second-unknown','Unselected defaults use only an actual enabled survey.');
});
test('attention recovery is a local native-authorized action with an explicit cost and defense tradeoff',()=>{
 const site={id:'hollow',name:'Hollow',biomass:20};
 const view={attentionCapacity:1,attentionUsed:.25,forces:{groups:[{id:'g1',name:'Farwalker',player:true,location:{kind:'site',siteId:'hollow'},parkReason:'',formationAttention:.25,resumeCost:.2}]}};
 const html=bodyStatusPanel(site,view);assert.match(html,/data-action="group-park" data-group="g1"/);assert.match(html,/stops work and defense/);assert.match(html,/carried food/);
 assert.doesNotMatch(bodyStatusPanel(site,{...view,attentionCapacity:2}),/data-attention-recovery/);
 assert.doesNotMatch(bodyStatusPanel(site,{...view,attentionCapacity:1774000000,attentionUsed:2054000000}),/data-attention-recovery/,'A quarter point cannot resolve planetary overextension.');
 assert.doesNotMatch(bodyStatusPanel(site,{...view,attentionCapacity:1,attentionUsed:.5}),/data-attention-recovery/,'Parking must actually recover the missing one-slot budget.');
 assert.doesNotMatch(bodyStatusPanel(site,{...view,attentionUsed:undefined}),/data-attention-recovery/,'Unknown demand cannot support a recovery promise.');
 view.forces.groups[0].parkReason='Restore local maintenance';assert.doesNotMatch(bodyStatusPanel(site,view),/data-attention-recovery/);
});
test('body summary includes native replacement work and its recorded result',()=>{
 const site={id:'ice',name:'Ice',health:1,biomass:50},job={id:'m1',siteId:'ice',fromOrganId:'feeder',target:'senses',status:'building',progress:4,duration:20};
 const view={organs,livingBodyNetwork:{jobs:[job]},hungerRates:{m1:{rate:.5}},siteRates:{ice:{supply:4,demand:2}}};
 let html=bodyStatusPanel(site,view);assert.match(html,/Replacing Feeding tendrils with Listening tissue/);assert.match(html,/50%/);assert.doesNotMatch(html,/No current local construction/);
 view.livingBodyNetwork.jobs=[{...job,status:'completed',endedAt:30,reason:'Paid replacement installed.'}];html=bodyStatusPanel(site,view);assert.match(html,/Latest body replacement: completed/);assert.match(html,/Paid replacement installed/);
});
