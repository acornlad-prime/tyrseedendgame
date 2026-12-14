import test from 'node:test';
import assert from 'node:assert/strict';
import {livingWorldGuidance,encounteredLivingWorldView} from '../src/living-world-guidance.js';
import {livingWorldGuidancePanel,progressiveLivingWorldSection,openLivingWorldSection} from '../src/living-world-guidance-ui.js';
const state = () => ({elapsed:100,selectedSite:'town',campaign:{act:3,daughters:[{id:'daughter'}]},sites:[{id:'town',name:'River Town',discovered:true,act:3},{id:'hidden',name:'Unknown Trench',discovered:false,act:3}],evolutionSociety:{households:[{id:'family',siteId:'town',entries:[{id:'meet'}]}]}});
const mind = (extra={}) => ({id:'person',householdId:'family',siteId:'town',originId:'town',name:'Mira',siteName:'River Town',status:'suspended',unsupportedSeconds:5,entries:[],...extra});
const arc = (extra={}) => ({id:'arc',siteId:'town',siteName:'River Town',name:'Water stewards',official:'The water steward',plan:'backup',stage:'building',reason:'',choices:[],...extra});
const view = () => ({hungerMinds:{visible:true,people:[mind()],terms:{grace:30},jobs:[],offers:[]},hungerCommunities:{visible:true,arcs:[arc({reason:'Restore local service power.'})],history:[]},hungerOcean:{visible:true,siteId:'town',siteName:'River Town',habitats:[],jobs:[{id:'sonar',status:'blocked',name:'Shelf sounding',reason:'Repair the return line.'}]}});

test('fresh microbial life and absent future systems show no advanced guidance',()=>{
 assert.deepEqual(livingWorldGuidance(state(),{}),{visible:false,pressures:[],changes:[],sections:[]});
 const s=state();s.microbialOrigin={stage:'cell'};assert.equal(livingWorldGuidancePanel(s,view()),'');
});
test('three-pressure maximum favors life support then interrupted funded work',()=>{
 const v=view();v.hungerCommunities.arcs.push(arc({id:'offer',plan:null,stage:'offer',choices:[{name:'Fund the roster',reason:''}]}));
 const g=livingWorldGuidance(state(),v);assert.equal(g.pressures.length,3);assert.deepEqual(g.pressures.map(p=>p.system),['minds','ocean','communities']);assert.match(g.pressures[0].detail,/25 seconds/);
 assert.ok(g.pressures.every(p=>p.status==='blocked'));
});
test('paused work, blocked support, real deliveries and available decisions remain distinct',()=>{
 const s=state();s.paused=true;
 let v={hungerCommunities:{visible:true,arcs:[arc()]}};
 assert.equal(livingWorldGuidance(s,v).pressures[0].status,'paused');
 v.hungerCommunities.arcs=[arc({reason:'No water power.'})];assert.equal(livingWorldGuidance(s,v).pressures[0].status,'blocked');
 v.hungerCommunities.arcs=[arc({stage:'request',choices:[{name:'Open inspection',reason:''}]})];assert.equal(livingWorldGuidance(s,v).pressures[0].status,'ready');
 s.event={};assert.equal(livingWorldGuidance(s,v).pressures[0].status,'blocked');delete s.event;
 v.hungerCommunities.arcs=[arc({stage:'observing',nextEvidence:8,unit:'water deliveries'})];assert.equal(livingWorldGuidance(s,v).pressures[0].status,'waiting');assert.match(livingWorldGuidance(s,v).pressures[0].detail,/8 more water deliveries/);
});
test('unknown people, future locations, unseen ocean depths and arrival hooks stay absent',()=>{
 const s=state(),v=view();v.hungerMinds.people.push(mind({id:'stranger',householdId:'stranger',name:'Secret Person'}));v.hungerMinds.offers=[{householdId:'stranger',name:'Secret Person'},{householdId:'family',name:'Mira'}];
 v.hungerCommunities.arcs.push(arc({id:'secret',siteId:'hidden',name:'Hidden Community'}));
 v.hungerOcean.jobs=[];v.hungerOcean.habitats=[{id:'trench',name:'Unknown Trench',offers:[{kind:'survey',disabledReason:''}]}];v.hungerOcean.hooks=[{name:'Secret Arrival',status:'provisional'}];
 assert.equal(encounteredLivingWorldView(s,v).hungerMinds.offers.length,1);
 assert.doesNotMatch(JSON.stringify(livingWorldGuidance(s,v)),/Secret Person|Hidden Community|Unknown Trench|Secret Arrival|provisional/);
});
test('recap uses only bounded actual receipts from selected discovered place',()=>{
 const s=state(),v=view();v.hungerCommunities.history=[{id:'arc',time:20,kind:'decision',text:'The roster was funded.'},{id:'ghost',time:90,kind:'decision',text:'Invented change'},{id:'arc',time:200,kind:'decision',text:'Future change'}];
 v.hungerMinds.people[0].entries=[{id:'shortage',time:30,text:'Support failed.'}];v.hungerOcean.jobs=[{id:'survey',status:'completed',name:'Shelf sounding',endedAt:50,paidUpkeep:2}];
 let g=livingWorldGuidance(s,v);assert.equal(g.changes.length,3);assert.match(g.changes[0].text,/2 biomass/);assert.doesNotMatch(JSON.stringify(g),/Invented change|Future change/);
 s.selectedSite='hidden';assert.equal(livingWorldGuidance(s,v).changes.length,0);
});
test('old life-support receipts do not move with the person',()=>{
 const s=state();s.sites.push({id:'other',name:'Other Town',discovered:true,act:3});s.selectedSite='other';
 const v={hungerMinds:{visible:true,people:[mind({siteId:'other',entries:[{id:'supported',time:10,text:'Old chamber completed.'},{id:'transfer',time:80,text:'Arrived here.'}]})],jobs:[{personId:'person',kind:'transfer',status:'complete',endedAt:80}],offers:[],terms:{grace:30}}};
 assert.deepEqual(livingWorldGuidance(s,v).changes.map(x=>x.text),['Mira: Arrived here.']);
});
test('rendering escapes names, reasons and fake destinations, without external URLs',()=>{
 const s=state(),v=view();v.hungerMinds.people[0].name='<img src=x onerror=alert(1)>';v.hungerMinds.people[0].siteId='town';v.hungerCommunities.arcs[0].reason='</p><script>bad()</script>';
 const html=livingWorldGuidancePanel(s,v);assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<script|<img|href=/);
 const forged={visible:true,changes:[],pressures:[{id:'x',system:'javascript:alert(1)',title:'x',detail:'x',status:'ready',section:'https://bad.example',siteId:'" onclick="bad()'}]};assert.doesNotMatch(livingWorldGuidancePanel(s,{livingWorldGuidance:forged}),/data-tab|https:|onclick/);
});
test('projection and rendering are stable and never mutate source state or views',()=>{
 const s=state(),v=view(),before=structuredClone({s,v});const first=livingWorldGuidance(s,v),html=livingWorldGuidancePanel(s,v);
 assert.deepEqual(livingWorldGuidance(s,v),first);assert.equal(livingWorldGuidancePanel(s,v),html);assert.deepEqual({s,v},before);
});
test('progressive disclosure has a count, closed native details and visible crisis notice',()=>{
 const s=state(),v=view(),html=progressiveLivingWorldSection(s,v,'minds','<section><button>Existing action</button></section>');
 assert.match(html,/People within · 1 current/);assert.match(html,/role="note"/);assert.ok(html.indexOf('role="note"')<html.indexOf('<details'));assert.doesNotMatch(html,/<details[^>]* open|<summary>[^<]*<button/);
 assert.equal(progressiveLivingWorldSection(s,{},'minds','content'),'');assert.equal(progressiveLivingWorldSection(s,v,'future','content'),'');
});
test('navigation opens only known destinations without invoking actions',()=>{
 const details={open:false};const root={getElementById:id=>id==='life-world-minds'?{querySelector:()=>details}:null};
 assert.equal(openLivingWorldSection(root,'life-world-minds'),true);assert.equal(details.open,true);assert.equal(openLivingWorldSection(root,'https://bad.example'),false);
});
test('body plan pointers distinguish paid construction from separate reviewed arrangement',()=>{
 const s=state(),base={id:'fan',name:'Sun fan',needs:[],constructionReason:'All organs installed.',specializationReason:''};
 let v={bodyPlans:{siteId:'town',siteName:'River Town',plans:[base]}};
 assert.equal(livingWorldGuidance(s,v).pressures[0].status,'ready');assert.match(livingWorldGuidance(s,v).pressures[0].detail,/separate restructuring/);
 v.bodyPlans.plans=[{...base,specializationReason:'Finish prerequisite organs.',needs:[{pending:1}]}];s.paused=true;assert.equal(livingWorldGuidance(s,v).pressures[0].status,'paused');
});
test('maintained ocean choices surface repairs, paid recovery and real reserve losses',()=>{
 const s=state(),v={hungerOcean:{visible:true,siteId:'town',siteName:'River Town',jobs:[],habitats:[{id:'surface',name:'Surface',surveyed:true,offers:[]}],commitments:{offers:[{id:'shelter',habitatId:'surface',name:'Sheltered raft',disabledReason:''}],structures:[{id:'raft',name:'Open raft',status:'suspended',stormDue:true,completedAt:20,cost:80,reason:'Storm braces failed.'},{id:'lost',name:'Sealed refuge',status:'lost',endedAt:70,completedAt:30,cost:90,lostReserve:120}]}}};
 let g=livingWorldGuidance(s,v);assert.equal(g.pressures[0].status,'blocked');assert.match(g.pressures[0].detail,/Storm braces/);assert.ok(g.pressures.some(p=>p.status==='ready' && /Sheltered raft/.test(p.title)));assert.match(g.changes[0].text,/120 biomass/);
 v.hungerOcean.commitments.structures[0].recoveryRemaining=20;v.hungerOcean.commitments.structures[0].reason='Recovery work is using allocated source power and attention.';s.paused=true;
 assert.equal(livingWorldGuidance(s,v).pressures.find(p=>p.id==='ocean:raft').status,'paused');
});
test('known body plans stay inspectable when unaffordable without exposing future plans or organs',()=>{
 const s=state();s.campaign.act=1;s.sites[0].act=1;s.discoveries=[];
 const v={bodyPlans:{siteId:'town',siteName:'River Town',plans:[{id:'fan',constructionReason:'Keep 80 biomass.',specializationReason:'Grow collecting crowns.',needs:[{alternatives:[{id:'collector',name:'Collector crown'},{id:'solar',name:'Radiant crown'}]}]},{id:'citadel',constructionReason:'Discover defense.'},{id:'caravan',constructionReason:'Discover mobility.'},{id:'mesh',constructionReason:'Discover rooting.'}]}};
 const safe=encounteredLivingWorldView(s,v);assert.deepEqual(safe.bodyPlans.plans.map(p=>p.id),['fan']);assert.deepEqual(safe.bodyPlans.plans[0].needs[0].alternatives.map(o=>o.id),['collector']);assert.equal(livingWorldGuidance(s,v).sections.find(x=>x.system==='body').count,1);
 s.discoveries=['defense'];assert.deepEqual(encounteredLivingWorldView(s,v).bodyPlans.plans.map(p=>p.id),['fan','citadel']);
});
test('mind transfer destinations cannot reveal undiscovered neighboring places',()=>{
 const s=state(),v=view();v.hungerMinds.people[0].transfers=[{id:'town',name:'River Town'},{id:'hidden',name:'Unknown Trench'}];
 assert.deepEqual(encounteredLivingWorldView(s,v).hungerMinds.people[0].transfers.map(t=>t.id),['town']);
});
test('ocean discovery stays available before survey while inaccessible future depths stay hidden',()=>{
 const s=state(),v={hungerOcean:{visible:true,siteId:'town',habitats:[{id:'shelf',access:'coastal',offers:[{kind:'survey',disabledReason:''}]},{id:'trench',access:'deep',offers:[{kind:'survey',disabledReason:'Maintain deep marine access.'}]}],jobs:[],commitments:{offers:[{id:'shelf-choice',habitatId:'shelf'},{id:'secret',habitatId:'trench'}],structures:[]}}};
 let safe=encounteredLivingWorldView(s,v);assert.deepEqual(safe.hungerOcean.habitats.map(h=>h.id),['shelf']);assert.equal(safe.hungerOcean.commitments.offers.length,1);
 v.hungerOcean.visible=false;v.hungerOcean.jobs=[{id:'old',habitatId:'trench',status:'blocked',reason:'Restore marine access.'}];safe=encounteredLivingWorldView(s,v);assert.equal(safe.hungerOcean.visible,true);assert.ok(safe.hungerOcean.habitats.some(h=>h.id==='trench'));assert.ok(livingWorldGuidance(s,v).pressures.some(p=>p.id==='ocean:old'));
});
test('completed cleanup and a fulfilled daughter still expose their new decisions',()=>{
 const s=state(),v={hungerCommunities:{visible:true,arcs:[arc({reason:'Service interrupted.',completionAvailable:true,choices:[{name:'Close with notice',reason:''}]})]},hungerAmbitions:{available:true,lives:[{actorId:'daughter',anchorId:'town',name:'Nara',status:'fulfilled',choices:[],outcomes:[]}],payoff:{actorId:'daughter',siteId:'town',siteName:'River Town',name:'Nara',status:'offered',choices:[{id:'delay',reason:''}]}}};
 let g=livingWorldGuidance(s,v);assert.equal(g.pressures.find(x=>x.system==='communities').status,'ready');assert.equal(g.pressures.find(x=>x.id==='ambitions:care-payoff').status,'ready');
 v.hungerAmbitions.payoff={...v.hungerAmbitions.payoff,status:'watching',remaining:20,reason:'Restore the local support.'};g=livingWorldGuidance(s,v);assert.equal(g.pressures.find(x=>x.id==='ambitions:care-payoff').status,'blocked');
});

test('a completed life does not advertise blocked ordinary work as an emergency',()=>{const s=state();s.ending={title:'A future chosen'};assert.deepEqual(livingWorldGuidance(s,view()),{visible:false,pressures:[],changes:[],sections:[]});});
