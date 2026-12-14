import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pressureAction,pressureReason} from '../src/earth-pressure-ui.js';
import {predatoryCampaignPanel,predatoryCampaignTerritoryPanel,predatoryCommunityPanel,predatoryCampaignRecordPanel,predatoryCampaignNotice} from '../src/predatory-campaign-ui.js';
import {earthPoliticsPanel,earthPoliticsTerritoryPanel,earthPoliticsNotice} from '../src/earth-politics-ui.js';
import {earthPressureStoryPanel,earthPressureStoryMoment,earthPressureStoryRecordPanel,earthPressureStoryNotice} from '../src/earth-pressure-story-ui.js';
const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const state=()=>({selectedSite:'marsh',sites:[{id:'marsh',name:'Raw secret current name',population:999999},{id:'remote',name:'Unseen live interior',population:888888}],paused:true});
const action=(extra={})=>({action:'life-earth-politics-respond',payload:{id:'demand-1'},label:'Fund an independent response',reason:'',cost:30,currency:'kg from the civic treasury',...extra});
const politics=()=>({earthPolitics:{visible:true,sites:[{siteId:'marsh',siteName:'Marsh report',divided:true,constituencies:[{id:'demand-1',name:'Water keepers',actorName:'Assembly',role:'Public water',priority:'Independent water',demand:'Keep the public catchments independent.',stance:'Seeking safeguards',reason:'A witnessed outage remains unresolved.',witnessedAt:120,severeMemory:true,actions:[action()]},{id:'demand-2',name:'Workers',actorName:'Cooperative',demand:'Keep the mills running.',actions:[]}]},{siteId:'other',siteName:'Other known place',constituencies:[{name:'Other private plan',demand:'Other full demand'}]}],responses:[{id:'response-1',siteId:'marsh',siteName:'Marsh report',name:'Build independent water',actorName:'Assembly',status:'preparing',reason:'Supplies are committed.',cost:30,startedAt:120}],coalitions:[],history:Array.from({length:16},(_,i)=>({siteId:'marsh',at:i,text:`Political memory ${i}`}))}});
const story=()=>({earthPressureStory:{visible:true,campaigns:[{id:'river',siteId:'marsh',siteName:'Marsh report',name:'The river bargain',stage:1,total:4,summary:'People remember the first outage.'}],arrivals:[{id:'opening',siteId:'marsh',siteName:'Marsh report',campaignName:'River bargain',title:'The public well',reason:''},{id:'remote',siteId:'other',siteName:'Other known place',title:'Other unseen dialogue',reason:''}],commitments:[{id:'promise-1',siteId:'marsh',siteName:'Marsh report',label:'Keep water independent',status:'active',reason:'Funding continues.',paid:20,requiredPaid:60,duration:180,upkeep:.2,reviewAt:600,withdrawReason:'The local exit is not ready.',withdrawCost:0}],records:[],pending:null}});

test('projected actions keep exact costs, payloads and irreversible confirmations',()=>{
 const row=action({payload:{id:'a',amount:12},confirmation:'This removes 12 residents from their home.',requiresConfirmation:true});
 const before=structuredClone(row),html=pressureAction(row);
 assert.match(html,/Cost: 30 kg from the civic treasury/);assert.match(html,/&quot;amount&quot;:12/);assert.match(html,/data-pressure-confirm="This removes 12 residents/);assert.doesNotMatch(html,/disabled/);assert.deepEqual(row,before);
 assert.match(pressureAction(action({reason:'Keep 200 kg in the civic treasury.'})),/disabled aria-disabled="true" title="Keep 200 kg/);
 assert.match(pressureAction(action({reason:undefined})),/A current permission check is unavailable/);
 assert.match(pressureAction(action({requiresConfirmation:true})),/consequences of this change are not available/);
 assert.equal(pressureReason(action({ok:false})), 'This action is unavailable in the current report.');
 assert.doesNotMatch(pressureAction(action({cost:undefined})),/Cost: 0/);
});

test('political groups expose current local disagreements while preserving dated evidence and costs',()=>{
 const s=state(),v=politics(),before=structuredClone([s,v]),html=earthPoliticsPanel(s,v);
 assert.match(html,/Water keepers/);assert.match(html,/Workers/);assert.match(html,/people here disagree/i);assert.match(html,/Civic resources committed: 30 kg/);assert.match(html,/Earlier harm remains/);assert.match(html,/Last witnessed evidence: 2 min/);
 assert.match(html,/Other known place/);assert.doesNotMatch(html,/Other full demand|Other private plan|Raw secret current name|Unseen live interior|999999|888888/);
 assert.match(html,/Showing the latest 12/);assert.doesNotMatch(html,/Political memory 0</);assert.deepEqual([s,v],before);
 assert.match(earthPoliticsNotice(s,v),/2 local groups with conflicting demands · 1 organized responses/);
 const territory=earthPoliticsTerritoryPanel(s,v);assert.match(territory,/data-tab="relations" data-section="governance-earth-politics"/);assert.doesNotMatch(territory,/data-action=/);
});

test('new panels do not leak unreached content and never use raw foreign state as a fallback',()=>{
 const s=state(),v=politics();v.earthPolitics.visible=false;assert.equal(earthPoliticsPanel(s,v),'');assert.equal(earthPoliticsTerritoryPanel(s,v),'');
 assert.equal(earthPressureStoryPanel(s,{}),'');assert.equal(earthPressureStoryMoment(s,{}),'');assert.equal(earthPressureStoryRecordPanel(s,{}),'');
 v.earthPolitics.visible=true;v.earthPolitics.sites=[];assert.equal(earthPoliticsPanel(s,v),'');
});

test('regional commitments keep current funding, duration and exact withdrawal blockers visible',()=>{
 const s=state(),v=story(),before=structuredClone([s,v]),html=earthPressureStoryPanel(s,v);
 assert.match(html,/Promises still in force/);assert.match(html,/Paid so far: 20 kg of 60 kg required/);assert.match(html,/Required duration: 3 min/);assert.match(html,/Ongoing cost: 0.2 kg per second/);assert.match(html,/The local exit is not ready/);assert.match(html,/data-action="earth-pressure-story-open"/);assert.match(html,/data-section="life-regional-correspondence"/);
 assert.doesNotMatch(html,/Other unseen dialogue|Raw secret current name|999999/);assert.match(earthPressureStoryNotice(s,v),/Keep water independent · active: Funding continues/);assert.deepEqual([s,v],before);
});

test('story choices always route through the recording gateway with exact disabled reasons',()=>{
 const s=state(),v=story();v.earthPressureStory.pending={id:'opening',title:'An <unsafe> title',campaignName:'River',siteName:'Marsh report',body:'The first paragraph.\n\nThe next paragraph.',correspondence:'Dated packet; current whereabouts are unknown.',memory:'Earlier losses remain.',choices:[{id:'safeguard',label:'Fund the safeguard',description:'Public inspection continues.',options:[{id:'water',label:'Public water',cost:50,reason:'',action:'life-native-do-not-call-directly',payload:{id:'native-secret'}},{id:'blocked',label:'Large project',cost:100,reason:'Keep the local reserve.'}]}]};
 const before=structuredClone([s,v]),html=earthPressureStoryMoment(s,v);assert.match(html,/An &lt;unsafe&gt; title/);assert.match(html,/data-action="earth-pressure-story-choice"/);assert.match(html,/&quot;id&quot;:&quot;safeguard&quot;,&quot;option&quot;:&quot;water&quot;/);assert.match(html,/disabled aria-disabled="true" title="Keep the local reserve/);assert.match(html,/Cost: 50 kg/);assert.doesNotMatch(html,/life-native-do-not-call-directly|native-secret/);assert.match(html,/earth-pressure-story-defer/);assert.deepEqual([s,v],before);
});

test('Chronicle folds dated scene records without inventing a current foreign account',()=>{
 const s=state(),v=story();v.earthPressureStory.records=[{id:'r1',siteId:'marsh',siteName:'Old marsh name',time:120,status:'recorded',title:'A costly promise',choice:'Keep the exit open',body:'A dated conversation.',outcome:'The inspection was paid.',observations:[{time:180,summary:'The water was available.',status:'observed'}]}];
 const html=earthPressureStoryRecordPanel(s,v);assert.match(html,/They do not establish current conditions elsewhere/);assert.match(html,/Old marsh name · 2 min/);assert.match(html,/The inspection was paid/);assert.doesNotMatch(html,/data-action|999999|888888/);
});

test('all new renderers escape projected labels and never probe native state',()=>{
 const s=state(),v=politics();v.earthPolitics.sites[0].constituencies[0].name='<img onerror="x">';assert.match(earthPoliticsPanel(s,v),/&lt;img/);assert.doesNotMatch(earthPoliticsPanel(s,v),/<img/);
 for(const file of ['earth-pressure-ui.js','earth-politics-ui.js','earth-pressure-story-ui.js','predatory-campaign-ui.js']){const code=readFileSync(new URL(`../src/${file}`,import.meta.url),'utf8');assert.doesNotMatch(code,/getView\(|structuredClone\(|\bact\(|s\.sites|s\.earthPolitics|s\.predatoryCampaign/);}
});

test('actual dispatcher requires the displayed confirmation, passes confirmation only after yes',()=>{
 const start=source.indexOf("if(action.startsWith('life-')||action.startsWith('story-')||target.dataset.lifePayload)"),end=source.indexOf("if(action.startsWith('federation-'))",start),code=source.slice(start,end);
 const calls=[],target={dataset:{lifePayload:JSON.stringify({id:'actual-id'}),pressureConfirm:'A permanent change to this community.'}};
 const run=answer=>new Function('target','command','window','toast',`const action='life-predatory-feed';${code}`)(target,(...args)=>calls.push(args),{confirm:warning=>{assert.equal(warning,target.dataset.pressureConfirm);return answer;}},msg=>assert.fail(msg));
 run(false);assert.equal(calls.length,0);run(true);assert.deepEqual(calls,[['life-predatory-feed',{id:'actual-id',confirm:true}]]);
 delete target.dataset.pressureConfirm;run(true);assert.deepEqual(calls.at(-1),['life-predatory-feed',{id:'actual-id'}]);
});

test('new modal is explicitly opened, defers without resuming, and continuity previews reveal ancestors',()=>{
 const line=source.split('\n').find(l=>l.includes("const key=choosingOrigin?'origin-choice'"));const key=new Function('state','currentView',`const choosingOrigin=false,recovery=null,resetConfirm=false,settings=false,help=false;${line}return key;`);
 assert.equal(key(state(),story()),'');const v=story();v.earthPressureStory.pending={id:'selected'};assert.equal(key(state(),v),'earth-pressure-story-selected');assert.equal(key({...state(),event:{id:'existing'}},v),'event-existing');
 const calls=[],s=state(),code=source.slice(source.indexOf('function closeModal()'),source.indexOf('function settingsMarkup()'));
 new Function('state','currentView','command',`const recovery=null,settings=false,help=false;${code};closeModal();`)(s,v,a=>calls.push(a));assert.deepEqual(calls,['earth-pressure-story-defer']);assert.equal(s.paused,true);
 assert.match(source,/render\(\);revealSectionTarget\(document,'mind-change-preview'\)/);assert.match(source,/earthPressureStoryMoment\(state,currentView\)/);
});

const predation=()=>({predatoryCampaign:{visible:true,sourceId:'marsh',targets:[{id:'target',name:'A known civic community',sourceId:'marsh',connections:[{id:'junction',name:'Old ferry'}],begin:action({action:'life-predatory-begin',label:'Begin a staged campaign',payload:{siteId:'target',sourceId:'marsh',connectionId:'junction',groupIds:['g1'],support:80,withdrawAt:.5},ok:true,currency:'kg',cost:80,requiresConfirmation:true,confirmation:'Commit one formation and 80 kg to severing the old ferry approach.'})}],campaigns:[{id:'campaign-1',siteId:'target',siteName:'A known civic community',sourceId:'marsh',sourceName:'Marsh report',stage:'decision',stageName:'Choose what survives',summary:'You must make a separate decision about the surviving residents.',reason:'The occupation needs supplies.',startedAt:120,actions:[action({action:'life-predatory-feed',label:'Consume 12 actual residents',payload:{id:'campaign-1',count:12,confirm:true},ok:true,cost:84,currency:'kg',requiresConfirmation:true,confirmation:'These 12 people die. Paid processing permanently reduces their community.'})],metrics:[{id:'consumed',label:'People consumed',value:2,unit:'people',recorded:true,note:'Completed receipts only.'},{id:'alive',label:'Incorporated people alive here',value:10,unit:'people',current:true,note:'Already part of the existing census.'},{id:'population',label:'Residents still here',value:50,unit:'people',current:true},{id:'food',label:'Food actually delivered',value:120,unit:'kg',recorded:true},{id:'converted',label:'Living conversions',value:12,unit:'people',recorded:true}],history:[{at:120,text:'An actual supplied occupation was established.'}]}],communities:[{id:'batch-1',siteId:'marsh',siteName:'Marsh report',name:'Residents of the known community',originName:'Recorded origin',identity:'Their council membership survives.',loyalty:'Their original civic affiliation remains.',demands:['Keep a physical way out.','Do not assign forced work.'],alive:10,status:'supported',coercive:true,autonomy:'Compulsory custody',resistance:'Refusing forced labor.',actions:[action({id:'release',action:'life-predatory-release',payload:{batchId:'batch-1'},label:'End compulsory custody',ok:true,cost:0}),action({id:'evacuate',action:'life-predatory-evacuate',payload:{batchId:'batch-1',targetId:'other'},label:'Fund a physical exit',ok:false,reason:'No safe funded transport.',cost:40})],attempts:[{at:300,reason:'The civic rescue treasury lacks funds.'}],history:[{at:120,text:'Their community record begins.'}],people:[{id:'person-1',name:'Rosa',companion:'Ilan',status:'active',mode:'compelled',note:'This household is separately recorded.',actions:[action({id:'mind-contact',action:'life-predatory-mind-contact',label:'Fund private family contact',payload:{personId:'person-1'},ok:true,cost:5})],history:[{time:180,text:'They received a family message.'}]}]}]}});

test('staged campaigns show exact local next steps and current human-weight records',()=>{
 const s=state(),v=predation(),before=structuredClone([s,v]),html=predatoryCampaignPanel(s,v);
 assert.match(html,/Choose what survives/);assert.match(html,/The occupation needs supplies/);assert.match(html,/approach from Old ferry/);assert.match(html,/data-action="life-predatory-feed"/);assert.match(html,/These 12 people die/);assert.match(html,/Cost: 84 kg/);assert.match(html,/People consumed · recorded/);assert.match(html,/Residents still here · current report/);assert.match(html,/&quot;count&quot;:12/);assert.doesNotMatch(html,/Raw secret current name|999999|888888/);assert.deepEqual([s,v],before);
 assert.match(predatoryCampaignNotice(s,v),/A known civic community · Choose what survives/);
 const territory=predatoryCampaignTerritoryPanel({...s,selectedSite:'target'},v);assert.match(territory,/data-tab="operations" data-section="operations-predatory-campaigns" data-inspect-site="marsh"/);assert.doesNotMatch(territory,/data-action=/);
});

test('incorporated community life retains actual residents, loyalties, resistance and reviewed exit blockers',()=>{
 const s=state(),v=predation();v.predatoryCampaign.communities.push({...structuredClone(v.predatoryCampaign.communities[0]),id:'batch-2',alive:3,actions:v.predatoryCampaign.communities[0].actions.map(a=>({...a,payload:{...a.payload,batchId:'batch-2'}}))});
 const before=structuredClone([s,v]),html=predatoryCommunityPanel(s,v);assert.match(html,/Their council membership survives/);assert.match(html,/Their original civic affiliation remains/);assert.match(html,/10 alive · supported/);assert.match(html,/3 alive · supported/);assert.match(html,/Refusing forced labor/);assert.match(html,/No safe funded transport/);assert.match(html,/The civic rescue treasury lacks funds/);assert.match(html,/data-action="life-predatory-release"/);assert.match(html,/&quot;batchId&quot;:&quot;batch-2&quot;/);assert.match(html,/not additional members of the community counts/);assert.equal((html.match(/Rosa and Ilan/g)||[]).length,1);assert.deepEqual([s,v],before);
});

test('unknown campaign figures remain unknown and the human account never totals overlapping records',()=>{
 const s=state(),v=predation();v.predatoryCampaign.campaigns[0].metrics=[];v.predatoryCampaign.campaigns[0].actions=[];v.predatoryCampaign.campaigns[0].stageName='Current stage not received';v.predatoryCampaign.campaigns[0].summary='Renew local knowledge.';
 const html=predatoryCampaignRecordPanel(s,v);assert.match(html,/Current local figures have not been received/);assert.match(html,/must not be added together/);assert.doesNotMatch(html,/data-action=|999999|People consumed/);
 assert.match(predatoryCampaignPanel(s,v),/Current stage not received/);v.predatoryCampaign.visible=false;assert.equal(predatoryCampaignPanel(s,v),'');assert.equal(predatoryCommunityPanel(s,v),'');assert.equal(predatoryCampaignRecordPanel(s,v),'');
});

test('all v0.27 surfaces are mounted within existing navigation and old objective controls remain reachable',()=>{
 for(const id of ['operations-predatory-campaigns','operations-objectives','operations-production','territory-earth-pressure','territory-development','governance-earth-politics','life-world-incorporation','life-world-minds'])assert(source.includes(`id:'${id}'`));
 assert.match(source,/predatoryCommunityPanel\(state,view\)\+localIncorporationPanel/);assert.match(source,/predatoryCampaignRecordPanel\(state,view\)/);assert(source.includes('AN UNFOLDING LIFE · v'+JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version.split('.').slice(0,2).join('.')));
 assert.doesNotMatch(source,/\['earth-politics',|\['predation',|\['earth-pressure',/);
});


test('small upkeep, partner funding and committed supplies remain visible without rounding them to zero',()=>{
 const html=pressureAction(action({cost:.025,partnerCost:18,committed:40,upkeep:.02,duration:120}));
 assert.match(html,/Cost: 0.025 kg/);assert.match(html,/Partner funding: 18 kg/);assert.match(html,/Supplies committed: 40 kg/);assert.match(html,/Ongoing cost: 0.02 kg per second/);assert.match(html,/Required work: 2 min/);
 const s=state(),v=story();v.earthPressureStory.commitments[0].status='failed';assert.equal(earthPressureStoryNotice(s,v),'');assert.doesNotMatch(earthPressureStoryPanel(s,v),/Promises still in force/);
});


test('paid responses separate recorded funding from an unreceived progress report',()=>{
 const s=state(),v=politics(),response=v.earthPolitics.responses[0];response.nativePlanId='plan-1';response.status='preparing';v.humanAgendas={plans:[]};
 const before=structuredClone([s,v]),html=earthPoliticsPanel(s,v);assert.match(html,/Progress not received/);assert.match(html,/The civic payment is recorded/);assert.doesNotMatch(html,/Supplies are committed|· preparing/);assert.match(earthPoliticsNotice(s,v),/current progress report has not reached you/);assert.deepEqual([s,v],before);
 v.humanAgendas.plans.push({id:'plan-1',status:'preparing'});const current=earthPoliticsPanel(s,v);assert.match(current,/· preparing/);assert.match(current,/Supplies are committed/);assert.doesNotMatch(current,/Progress not received/);
});
