import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, ORGANS } from '../src/engine.js';
import { newDaughter, governanceTick } from '../src/governance.js';
import { siblingNextDevelopment } from '../src/sibling-plans.js';
import { createCampaignRivals, restoreCampaignRivals, campaignRivalsTick, campaignRivalsView, campaignRivalsAction, campaignRivalGoals, campaignRivalCanPlan, campaignRivalsHistory } from '../src/campaign-rivals.js';
import { campaignRivalsPanel } from '../src/campaign-rivals-ui.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
function install(t,counts){for(const[id,n]of Object.entries(counts)){t.organs[id]=n;t.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}}
const api={note(){},siblingMaintenanceFactor:()=>1,daughterPlansMindBusy:()=>false};
const f=s=>({siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{supply:100,demand:1,maintenanceFactor:1,service:1,daughterFactor:1}]))});
function review(s,dt=30,hooks=api){s.elapsed+=dt;campaignRivalsTick(s,f(s),dt,hooks);}
function seed(s,id='ridge',mandate='cultivate'){const t=at(s,id);Object.assign(t,{owner:null,owned:true,discovered:true,biomass:1000,reserve:0,health:1});install(t,{heart:1,feeder:2,collector:3,cortex:1,senses:1,conduit:3});const d=newDaughter(s,`daughter-${id}`,t);Object.assign(d,{status:'independent',mandate,discoveries:['language','rooting','defense'],earned:1000});s.campaign.daughters.push(d);return d;}
function fixture({personality='cultivator',daughter=true}={}){const s=createGame();s.elapsed=1000;s.campaign.act=4;s.campaign.city.status='aided';const root=at(s,'uplands');Object.assign(root,{owner:'sibling',owned:false,biomass:1000,discovered:true,reserve:0});install(root,{heart:1,collector:5,feeder:4,cortex:2,senses:1,nursery:1,conduit:3});Object.assign(s.sibling,{awakened:true,awakenedAt:900,personality,holdings:[root.id],knownSites:[root.id,...root.neighbors],discoveries:['language','rooting','defense','symbiosis','mobility','sovereignty'],biomass:root.biomass,earned:10000});const d=daughter?seed(s):null;s.campaignRivals=createCampaignRivals(s);return {s,root,d};}

test('only actual independently held minds enroll; three purposes choose different real goals',()=>{
 const{s,d}=fixture();const second=seed(s,'quarry','expand'),third=seed(s,'marsh','shelter'),entrusted=seed(s,'reservoir');entrusted.status='entrusted';review(s);
 assert.equal(s.campaignRivals.lives.length,4);assert.equal(campaignRivalGoals(s,d.id).agendaId,'refuge');assert.equal(campaignRivalGoals(s,second.id).agendaId,'passage');assert.equal(campaignRivalGoals(s,third.id).agendaId,'memory');assert.equal(campaignRivalGoals(s,entrusted.id),null);
 assert.equal(campaignRivalGoals(s,d.id).goals[0].id,'ecology');assert.equal(campaignRivalGoals(s,second.id).goals[0].id,'propagation');assert.equal(campaignRivalGoals(s,third.id).goals[0].id,'coordination');assert.equal(siblingNextDevelopment(s).definition.id,'canopy');
 assert.deepEqual(restoreCampaignRivals(structuredClone(s.campaignRivals),s),s.campaignRivals);
});
test('new daughter purpose uses the ordinary paid research and local build machinery',()=>{
 const{s}=fixture({daughter:false}),d=seed(s,'ridge','shelter'),t=at(s,'ridge');install(t,{shell:2});review(s);const before=t.biomass;
 governanceTick(s,f(s),.25,api);assert.equal(d.project.kind,'research');assert.equal(d.project.target,'coordination');near(t.biomass,before-110);near(d.spent,110);assert.equal(d.discoveries.includes('coordination'),false);
 review(s,.25);s.elapsed+=100;governanceTick(s,f(s),100,api);review(s,.25);assert.ok(d.discoveries.includes('coordination'));assert.equal(d.project,null);
 governanceTick(s,f(s),.25,api);assert.equal(d.project.kind,'build');assert.equal(d.project.target,'cortex');const paid=d.project.cost;near(paid,69);review(s,.25);s.elapsed+=30;governanceTick(s,f(s),30,api);review(s,30);assert.equal(t.organs.cortex,2);near(d.spent,179);assert.equal(s.campaignRivals.lives.find(x=>x.actorId===d.id).status,'achieved');
 review(s,30);assert.equal(campaignRivalGoals(s,d.id).agendaId,'passage');assert.equal(d.status,'independent');
});
test('one existing funded project receives one conserved adjacent ally gift, then a real outcome',()=>{
 const{s,root,d}=fixture(),t=at(s,'ridge');d.project={kind:'research',target:'ecology',siteId:t.id,cost:75,duration:75,progress:0};t.biomass=20;d.spent=75;review(s);const combined=root.biomass+t.biomass;review(s);
 assert.equal(s.campaignRivals.aid.length,1);near(root.biomass,960);near(t.biomass,60);near(root.biomass+t.biomass,combined);near(s.sibling.spent,40);near(d.earned,1040);assert.equal(d.project.progress,0,'a reserve gift does not invent work');assert.equal(s.campaignRivals.aid[0].status,'waiting');
 review(s,5000);assert.equal(s.campaignRivals.aid.length,1,'large dt does not create catch-up gifts or repeat the same project');assert.deepEqual(restoreCampaignRivals(structuredClone(s.campaignRivals),s),s.campaignRivals);
 s.elapsed+=75;governanceTick(s,f(s),75,api);review(s,.25);assert.equal(s.campaignRivals.aid[0].status,'fulfilled');assert.ok(s.campaignRivals.pairs[0].trust>=38);assert.ok(campaignRivalsHistory(s).some(x=>x.includes('40 biomass')));
});
test('failed paid work changes priorities and the ally relationship without duplicate refunds',()=>{
 const{s,root,d}=fixture(),t=at(s,'ridge');d.project={kind:'research',target:'coordination',siteId:t.id,cost:110,duration:100,progress:0};t.biomass=20;d.spent=110;review(s);review(s);const gift=s.campaignRivals.aid[0];assert.ok(gift);const reserve=t.biomass;
 d.project=null;review(s,.25);assert.equal(gift.status,'failed');assert.equal(s.campaignRivals.lives.find(x=>x.actorId===d.id).failures,1);near(t.biomass,reserve);review(s,30);assert.equal(campaignRivalGoals(s,d.id).agendaId,'refuge');assert.match(s.campaignRivals.lives.find(x=>x.actorId===d.id).history.at(-1).text,/lost|Next/);near(root.biomass,960);
});
test('incompatible appetites produce actual disagreement and prevent voluntary subsidies',()=>{
 const{s,root,d}=fixture({personality:'consumer'}),t=at(s,'ridge');d.project={kind:'research',target:'ecology',siteId:t.id,cost:75,duration:75,progress:0};t.biomass=10;d.spent=75;review(s);review(s,300);assert.equal(s.campaignRivals.pairs[0].status,'dispute');assert.match(s.campaignRivals.pairs[0].reason,/finite stores/);assert.equal(s.campaignRivals.aid.length,0);near(root.biomass,1000);near(t.biomass,10);
});
test('no civic reserve, distant reserve, or unsupported body can subsidize another mind',()=>{
 for(const mode of ['civic','low','unpowered','lost']){const{s,root,d}=fixture(),t=at(s,'ridge');d.project={kind:'research',target:'ecology',siteId:t.id,cost:75,duration:75,progress:0};t.biomass=20;d.spent=75;if(mode==='civic')t.owner='cities';if(mode==='low')root.biomass=200;if(mode==='lost')d.status='lost';const hooks={...api,siblingMaintenanceFactor:()=>mode==='unpowered'?0:1};review(s,30,hooks);review(s,30,hooks);assert.equal(s.campaignRivals.aid.length,0,mode);}
});
test('integration and physical loss retain identities but end independent alliances',()=>{
 const{s,d}=fixture();review(s);review(s);d.status='integrated';review(s);const r=s.campaignRivals.lives.find(x=>x.actorId===d.id);assert.equal(r.status,'retained');assert.equal(s.campaignRivals.pairs[0].status,'separated');assert.equal(campaignRivalGoals(s,d.id),null);assert.equal(campaignRivalsView(s).lives.find(x=>x.actorId===d.id).choices.length,0);assert.deepEqual(restoreCampaignRivals(structuredClone(s.campaignRivals),s),s.campaignRivals);
});
test('ordinary player responses have exact target tokens and refused or stale choices do not mutate state',()=>{
 const{s,d}=fixture();review(s);const hooks={...api,command:(state,action,p)=>({ok:false,message:'The ordinary reserve is short.'})};const option=campaignRivalsView(s,hooks).lives.find(x=>x.actorId===d.id).choices[0],before=structuredClone(s);
 assert.equal(campaignRivalsAction(s,'life-rivals-respond',{actorId:d.id,id:option.id,token:'stale'},hooks).ok,false);assert.deepEqual(s,before);assert.equal(campaignRivalsAction(s,'life-rivals-respond',{actorId:d.id,id:option.id,token:option.token},hooks).ok,false);assert.deepEqual(s,before);
 const calls=[];hooks.command=(state,action,p)=>{calls.push({action,p});return {ok:true};};assert.equal(campaignRivalsAction(s,'life-rivals-respond',{actorId:d.id,id:option.id,token:option.token},hooks).ok,true);assert.deepEqual(calls,[{action:'daughter-gift',p:{id:d.id,amount:60}}]);assert.equal(campaignRivalsAction(s,'life-rivals-respond',{actorId:d.id,id:option.id,token:option.token},hooks).ok,false);assert.equal(calls.length,1);
});
test('views and nonmodal UI are pure, escaped and expose real commitments and responses',()=>{
 const{s,d}=fixture();d.name='<img src=x>';review(s);const before=structuredClone(s),v=campaignRivalsView(s,{...api,command:()=>({ok:true})},f(s)),html=campaignRivalsPanel(s,v);assert.deepEqual(s,before);assert.match(html,/Neighbors with futures/);assert.match(html,/life-rivals-respond/);assert.match(html,/Independent daughter/);assert.match(html,/&lt;img/);assert.ok(!html.includes('<img'));assert.ok(!html.includes('role="dialog"'));assert.match(html,/remembered history/);
});
test('bounded planning never replays missed reviews and legacy imports invent no past',()=>{
 const{s,d}=fixture();review(s,10000);const r=s.campaignRivals.lives.find(x=>x.actorId===d.id);assert.equal(s.campaignRivals.clock,0);assert.equal(campaignRivalCanPlan(s,d.id),true);assert.equal(campaignRivalCanPlan(s,d.id),false);s.elapsed+=30;assert.equal(campaignRivalCanPlan(s,d.id),true);
 const blank=restoreCampaignRivals(undefined,s,true);assert.deepEqual(blank.lives,[]);assert.deepEqual(blank.aid,[]);assert.equal(blank.startedAt,s.elapsed);assert.throws(()=>restoreCampaignRivals(undefined,s));
});
test('native imports reject invented actors, fields, priorities, future clocks and unfunded gifts',()=>{
 const{s,d}=fixture();d.project={kind:'research',target:'ecology',siteId:'ridge',cost:75,duration:75,progress:0};at(s,'ridge').biomass=20;d.spent=75;review(s);review(s);const original=structuredClone(s.campaignRivals);assert.deepEqual(restoreCampaignRivals(original,s),original);
 const corrupt=[x=>x.extra=1,x=>x.lives[0].actorId='ghost',x=>x.lives[0].goal.researchId='free-knowledge',x=>x.lives[0].planAt=s.elapsed+31,x=>x.aid[0].amount=400,x=>x.aid[0].recipientId='ghost',x=>x.aid[0].projectRef='fake',x=>x.aid[0].sourceId='hollow',x=>x.serial++,x=>x.lives[0].goal.oldHoldings.push(x.lives[0].goal.oldHoldings[0]),x=>x.pairs[0].trust=Infinity];for(const change of corrupt){const bad=structuredClone(original);change(bad);assert.throws(()=>restoreCampaignRivals(bad,s));}
 const underpaid=structuredClone(s);underpaid.sibling.spent=0;assert.throws(()=>restoreCampaignRivals(original,underpaid));
});

test('paid territorial alternatives use the exact current claim and never change land ahead of completion',()=>{
 const{s}=fixture({daughter:false});const claim={id:'rival-1',sourceId:'uplands',targetId:'archipelago',cost:240,duration:180,progress:0,status:'travel',response:'pending',reason:''};s.sibling.rivalry.plan=claim;s.sibling.rivalry.serial=1;review(s);const calls=[],hooks={...api,command:(state,action,payload)=>{calls.push({action,payload});return {ok:true};}},v=campaignRivalsView(s,hooks),r=v.lives[0],choice=r.choices.find(c=>c.id==='boundary');assert.ok(choice);assert.match(choice.label,/uplands|Uplands/);
 const before=at(s,'archipelago').owner;assert.equal(campaignRivalsAction(s,'life-rivals-respond',{actorId:'sibling',id:'boundary',token:choice.token},hooks).ok,true);assert.deepEqual(calls,[{action:'sibling-rival-compromise',payload:{id:'rival-1'}}]);assert.equal(at(s,'archipelago').owner,before);
 s.sibling.rivalry.plan={...claim,id:'rival-2'};assert.equal(campaignRivalsAction(s,'life-rivals-respond',{actorId:'sibling',id:'territory',token:choice.token},hooks).ok,false);
});
test('lost last heart stops aid immediately, even before governance reconciles the stale status',()=>{
 const{s,d}=fixture();d.project={kind:'research',target:'ecology',siteId:'ridge',cost:75,duration:75,progress:0};at(s,'ridge').biomass=20;d.spent=75;review(s);at(s,'ridge').organs.heart=0;at(s,'ridge').organCosts.heart=[];review(s);assert.equal(d.status,'independent','the test leaves ordinary reconciliation pending');assert.equal(s.campaignRivals.aid.length,0);assert.equal(s.campaignRivals.lives.find(r=>r.actorId===d.id).status,'retained');assert.equal(s.campaignRivals.pairs[0].status,'separated');
});
test('blocked second-horizon plans choose a real home improvement instead of seizing occupied land',()=>{
 const{s}=fixture({daughter:false}),d=seed(s,'ridge','expand');d.discoveries.push('propagation');for(const id of at(s,'ridge').neighbors){const t=at(s,id);if(!t.owner&&!t.owned){t.owner='cities';t.population=100;}}review(s);assert.equal(campaignRivalGoals(s,d.id).agendaId,'passage');const before=s.sites.map(t=>[t.id,t.owner,t.owned]);assert.match(campaignRivalsView(s).lives.find(r=>r.actorId===d.id).progressReason,/protected/);review(s,180);assert.equal(campaignRivalGoals(s,d.id).agendaId,'refuge');assert.deepEqual(s.sites.map(t=>[t.id,t.owner,t.owned]),before);assert.equal(s.campaignRivals.lives.find(r=>r.actorId===d.id).failures,0,'an unaffordable or unavailable intention is not a fabricated paid loss');
});
test('a just-interrupted regional research observation remains restorable before the next tick',()=>{
 const{s}=fixture({daughter:false});s.sibling.project={id:'r1',kind:'research',target:'canopy',siteId:'uplands',cost:240,duration:150,progress:0};review(s);s.sibling.project=null;assert.deepEqual(restoreCampaignRivals(s.campaignRivals,s),s.campaignRivals);review(s,.25);assert.equal(s.campaignRivals.lives[0].failures,1);
});
test('regional knowledge names remain aligned with the ordinary campaign definitions',async()=>{
 const {CAMPAIGN_PATTERNS}=await import('../src/campaign.js'),{RIVAL_REGIONAL_KNOWLEDGE}=await import('../src/campaign-rivals-content.js');assert.deepEqual(RIVAL_REGIONAL_KNOWLEDGE,Object.fromEntries(CAMPAIGN_PATTERNS.map(p=>[p.id,p.name])));
});

test('a long ordinary Bracken campaign changes purposes without a second treasury or fabricated success',async()=>{
 const {siblingTick,siblingHasSupport,siblingKnows,siblingMaintenanceFactor,siblingDefense,siblingLoseSite}=await import('../src/sibling.js'),{forcesTick}=await import('../src/forces.js');
 const s=createGame();s.campaign.act=4;s.elapsed=121;s.campaign.city.status='aided';s.campaignRivals=createCampaignRivals(s);const playerReserve=at(s,'hollow').biomass,hooks={...api,counts:()=>Object.fromEntries(ORGANS.map(o=>[o.id,0])),tissue:()=>Object.fromEntries(ORGANS.map(o=>[o.id,[]])),militaryStrategy:()=>null,motherHasSupport:()=>false,siblingHasSupport,siblingKnows,siblingMaintenanceFactor,siblingDefense,siblingLoseSite};
 for(let i=0;i<40000;i++){s.elapsed+=.25;campaignRivalsTick(s,{},.25,hooks);siblingTick(s,{},.25,hooks);forcesTick(s,{},.25,hooks);if(i%120===0)restoreCampaignRivals(s.campaignRivals,s);}
 const r=s.campaignRivals.lives[0];assert.ok(r.successes>=3);assert.ok(s.sibling.spent>5000);assert.ok(s.sites.some(t=>t.owner==='sibling'&&t.organs.reef));assert.ok(s.sites.some(t=>t.owner==='sibling'&&t.organs.deepcortex));assert.ok(s.sibling.holdings.length>=2);near(at(s,'hollow').biomass,playerReserve);assert.equal(s.campaignRivals.aid.length,0);assert.deepEqual(restoreCampaignRivals(s.campaignRivals,s),s.campaignRivals);
});

test('independent thinking tissue pays for its missing own senses rather than borrowing central organs',()=>{
 const{s}=fixture({daughter:false}),d=seed(s,'ridge','shelter'),t=at(s,'ridge');install(t,{shell:2,senses:0});d.discoveries.push('coordination');review(s);const before=t.biomass;governanceTick(s,f(s),.25,api);assert.equal(d.project.target,'senses');near(t.biomass,before-35);assert.equal(at(s,'hollow').organs.senses,0);review(s,.25);s.elapsed+=24;governanceTick(s,f(s),24,api);review(s,30);governanceTick(s,f(s),.25,api);assert.equal(d.project.target,'cortex');near(d.spent,104);
});
