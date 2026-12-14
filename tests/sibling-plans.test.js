import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame,getView,act,ORGANS} from '../src/engine.js';
import {createSiblingAgenda,initialSiblingOutlook,siblingNextDevelopment,siblingAgendaTick,siblingAgendaAction,siblingResearchFinished,siblingInheritedServiceDemand,inheritedSiblingEffects,validateSiblingAgendaLinks} from '../src/sibling-plans.js';
import {siblingTick,siblingComplete,siblingHasSupport,siblingKnows,siblingMaintenanceFactor,siblingDefense,siblingLoseSite,syncSibling} from '../src/sibling.js';
import {planSiblingDiplomacy,siblingDiplomacyTick} from '../src/sibling-diplomacy.js';
import {addGroup,forcesTick} from '../src/forces.js';
import {siblingCompetitionPanel} from '../src/sibling-ui.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const api={note(){},counts:()=>Object.fromEntries(ORGANS.map(o=>[o.id,0])),tissue:()=>Object.fromEntries(ORGANS.map(o=>[o.id,[]])),militaryStrategy:()=>null,motherHasSupport:()=>false,siblingHasSupport,siblingKnows,siblingMaintenanceFactor,siblingDefense,siblingLoseSite,home:s=>at(s,'hollow'),projectReason:(s,cost,t)=>t.biomass<cost?'Insufficient local biomass.':''};
function install(t,counts){for(const[id,n]of Object.entries(counts)){t.organs[id]=n;t.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}}
function fixture(personality='cultivator'){const s=createGame(),root=at(s,'uplands');s.elapsed=1000;s.campaign.act=4;s.campaign.city.status='aided';Object.assign(root,{owner:'sibling',owned:false,biomass:5000,discovered:true});install(root,{heart:1,collector:5,feeder:4,cortex:1,senses:1,nursery:1});Object.assign(s.sibling,{awakened:true,personality,holdings:[root.id],knownSites:[root.id,...root.neighbors],discoveries:['language','rooting','defense','symbiosis','mobility','sovereignty'],biomass:root.biomass,earned:10000});return {s,root};}

test('four durable outlooks choose different paid next steps; losses revise priorities',()=>{
 const expected={cultivator:'canopy',consumer:'cartography',wanderer:'modular_bodies',loyalist:'delegation'};
 for(const[personality,id]of Object.entries(expected)){const{s}=fixture(personality);assert.equal(siblingNextDevelopment(s).definition.id,id);siblingAgendaTick(s,{},30,api);assert.ok(s.sibling.agenda.motive);act(s,'speed',{value:s.speed});assert.deepEqual(restoreGame(structuredClone(s)),s);}
 const{s}=fixture();s.sibling.rivalry.history.push({status:'abandoned'});assert.equal(siblingNextDevelopment(s).definition.id,'cartography');siblingAgendaTick(s,{},30,api);assert.match(s.sibling.agenda.motive,/interrupted claim/);
 const fresh=createGame();fresh.campaign.path='exodus';assert.equal(initialSiblingOutlook(fresh),'wanderer');fresh.campaign.path='dominion';assert.equal(initialSiblingOutlook(fresh),'loyalist');fresh.campaign.path='partnership';fresh.campaign.policies.feed='consume';assert.equal(initialSiblingOutlook(fresh),'consumer');
});
test('sharing a funded discovery pays exact complementary work and waits for completion',()=>{
 const{s,root}=fixture();at(s,'hollow').biomass=1000;s.discoveries.push('language','symbiosis');s.sibling.project={id:`r${++s.serial}`,kind:'research',target:'canopy',siteId:root.id,cost:240,duration:150,progress:0};root.biomass-=240;s.sibling.spent+=240;syncSibling(s);
 assert.equal(siblingAgendaAction(s,'sibling-research-share',{},api).ok,true);near(at(s,'hollow').biomass,856);assert.equal(s.discoveries.includes('canopy'),false);act(s,'speed',{value:s.speed});assert.deepEqual(restoreGame(structuredClone(s)),s);
 assert.equal(siblingAgendaAction(s,'sibling-research-share',{},api).ok,false);s.sibling.project.progress=150;s.sibling.discoveries.push('canopy');siblingResearchFinished(s,s.sibling.project,api);s.sibling.project=null;assert.equal(s.discoveries.includes('canopy'),true);near(at(s,'hollow').biomass,856);assert.equal(s.sibling.agenda.researchPact,null);act(s,'speed',{value:s.speed});assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('missing own foundations block shared technology and interruption recovers only half its lab fee',()=>{
 const{s,root}=fixture();at(s,'hollow').biomass=1000;s.sibling.project={id:`r${++s.serial}`,kind:'research',target:'canopy',siteId:root.id,cost:240,duration:150,progress:0};assert.equal(siblingAgendaAction(s,'sibling-research-share',{},api).ok,false);near(at(s,'hollow').biomass,1000);s.discoveries.push('symbiosis');assert.equal(siblingAgendaAction(s,'sibling-research-share',{},api).ok,true);s.sibling.project=null;siblingAgendaTick(s,{},30,api);near(at(s,'hollow').biomass,928);assert.equal(s.discoveries.includes('canopy'),false);
});
test('fusion preserves a funded civic commitment, its actual envoy and an explicit withdrawal choice',()=>{
 const{s,root}=fixture();s.sibling.diplomacy.cooldown=0;addGroup(s,{actorId:'sibling',formId:'envoy',capital:[60],siteId:'coast',biomass:20});assert.equal(planSiblingDiplomacy(s,api),true);s.elapsed+=60;siblingDiplomacyTick(s,{uplands:{projectFactor:1}},60,api);s.sibling.pact=true;s.sibling.relation=80;siblingComplete(s,{kind:'sibling',target:'fuse'},api);
 const c=s.sibling.agenda.inherited[0];assert.ok(c);assert.equal(siblingInheritedServiceDemand(s,root.id),1);assert.equal(s.forces.groups.find(g=>g.id===c.envoyId).actorId,'player');s.elapsed+=10;siblingAgendaTick(s,{siteRates:{uplands:{maintenanceFactor:1,service:1}}},10,api);near(c.paid,.25);near(c.received,.1);near(inheritedSiblingEffects(s,'coast'),.12);act(s,'speed',{value:s.speed});assert.deepEqual(restoreGame(structuredClone(s)),s);
 s.forces.groups.find(g=>g.id===c.envoyId).location={kind:'site',siteId:'uplands'};s.elapsed++;siblingAgendaTick(s,{siteRates:{uplands:{maintenanceFactor:1,service:1}}},1,api);assert.equal(c.status,'suspended');assert.equal(inheritedSiblingEffects(s,'coast'),0);const loyalty=s.sibling.perspective.loyalty;assert.equal(siblingAgendaAction(s,'sibling-inherited-end',{id:c.id},api).ok,true);assert.ok(s.sibling.perspective.loyalty<loyalty);assert.equal(siblingInheritedServiceDemand(s,root.id),0);validateSiblingAgendaLinks(s);
 const bad=structuredClone(s);bad.sibling.agenda.inherited[0].sourceId='hollow';assert.throws(()=>restoreGame(bad));
});
test('paid autonomous development continues through multiple claims and late prerequisites',()=>{
 const s=createGame();s.campaign.act=4;s.elapsed=121;s.campaign.city.status='aided';const player=at(s,'hollow').biomass;
 for(let i=0;i<60000;i++){s.elapsed+=.25;siblingTick(s,{},.25,api);forcesTick(s,{},.25,api);}
 assert.equal(s.sibling.rivalry.serial,2);assert.ok(s.sibling.discoveries.includes('stellar_navigation'));assert.ok(s.sibling.holdings.includes('abyss'));assert.ok(s.sites.some(t=>t.owner==='sibling'&&t.organs.mobile_nursery));near(at(s,'hollow').biomass,player);assert.ok(s.sibling.spent>5000);syncSibling(s);act(s,'speed',{value:s.speed});assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('continuing agenda panel exposes intentions, funded scientific responses and retained promises safely',()=>{
 const{s}=fixture();s.sibling.agenda.motive='<img src=x>';const v=getView(s).sibling,html=siblingCompetitionPanel(v,{escape:x=>String(x).replaceAll('<','&lt;').replaceAll('>','&gt;'),num:String});assert.match(html,/Cultivator/);assert.match(html,/sibling-relief/);assert.match(html,/&lt;img/);assert.ok(!html.includes('<img'));
});
test('pre-expansion sibling memory gains no discoveries, body or research commitment',()=>{const{s}=fixture(),old=structuredClone(s);old.sibling.version=3;delete old.sibling.agenda;const restored=restoreGame(old);assert.deepEqual(restored.sibling.agenda,createSiblingAgenda());assert.deepEqual(restored.sibling.discoveries,s.sibling.discoveries);near(restored.sibling.biomass,s.sibling.biomass);});

test('sharing launch infrastructure requires explicit consent and transfers Bracken’s actual adjacent payment',async()=>{
 const{s,root}=fixture();const abyss=at(s,'abyss'),port=at(s,'orbital');Object.assign(abyss,{owner:'sibling',owned:false,biomass:500,discovered:true});install(abyss,{heart:1});s.sibling.holdings.push('abyss');s.sibling.discoveries.push('stellar_navigation');s.sibling.pact=true;s.sibling.relation=50;port.owned=true;port.discovered=true;port.structures.push({id:'orbital_nursery',cost:1400});const before=port.biomass;
 const {siblingFleetAccess}=await import('../src/sibling-plans.js');assert.equal(siblingFleetAccess(s,port.id),false);assert.equal(siblingAgendaAction(s,'sibling-port-share',{},api).ok,true);near(port.biomass,before+100);near(abyss.biomass,400);assert.equal(siblingFleetAccess(s,port.id),true);assert.equal(siblingAgendaAction(s,'sibling-port-share',{},api).ok,false);assert.equal(siblingAgendaAction(s,'sibling-port-close',{},api).ok,true);assert.equal(siblingFleetAccess(s,port.id),false);near(port.biomass,before+100);
});
test('own-fleet planner commissions an inhabited continuation through the shared paid command',async()=>{
 const{s,root}=fixture('consumer');install(root,{mobile_nursery:1});s.sibling.discoveries.push('ark_design','void_adaptation');const calls=[];const {siblingFleetPlan}=await import('../src/sibling-plans.js');const fleetApi={...api,fleetVessels:()=>[],fleetQuote:(s,a,p)=>({reason:'',cost:2200}),fleetAction:(s,a,p)=>{calls.push({a,p});return {ok:true,vesselId:'vessel-2'};}};
 assert.equal(siblingFleetPlan(s,fleetApi),true);assert.equal(calls.length,1);assert.equal(calls[0].a,'fleet-build');assert.equal(calls[0].p.actorId,'sibling');assert.equal(calls[0].p.role,'ark');assert.equal(calls[0].p.siteId,root.id);assert.equal(calls[0].p.reserve,180);
});

test('settled continuation unloads surplus once instead of cycling the colony reserve',async()=>{
 const{s}=fixture(),t=at(s,'pelagos');s.campaign.act=5;Object.assign(t,{owner:'sibling',owned:false,biomass:2000,discovered:true});s.sibling.holdings.push(t.id);s.sibling.knownSites.push(t.id);s.sibling.discoveries.push('ark_design','void_adaptation');
 const vessel={id:'vessel-2',lostAt:null,body:{built:true,voyage:null,location:t.id,biomass:700}},calls=[];const {siblingFleetPlan}=await import('../src/sibling-plans.js');const hooks={...api,fleetVessels:()=>[vessel],fleetQuote:()=>({reason:''}),fleetAction:(s,a,p)=>{calls.push(a);assert.equal(a,'fleet-unload');vessel.body.biomass-=p.amount;t.biomass+=p.amount;return {ok:true,vesselId:vessel.id};}};
 assert.equal(siblingFleetPlan(s,hooks),true);near(vessel.body.biomass,250);near(t.biomass,2450);for(let i=0;i<5;i++)assert.equal(siblingFleetPlan(s,hooks),false);assert.deepEqual(calls,['fleet-unload']);
});
test('autonomous hull work competes with the same local gathering power and cognitive capacity',async()=>{
 const {siblingFleetBuildFactor}=await import('../src/sibling.js'),{s,root}=fixture();s.sibling.cooldown=10;s.sibling.rivalry.reviewAt=s.elapsed+90;const copy=structuredClone(s),job={id:'fleet-job-test',actorId:'sibling',siteId:root.id,energy:200,attention:2},hooks={...api,fleetConstructionWork:()=>[job]};
 assert.ok(siblingFleetBuildFactor(s,job,job,.25,hooks)>0);assert.ok(siblingFleetBuildFactor(s,job,job,.25,hooks)<1);siblingTick(s,{},.25,hooks);siblingTick(copy,{},.25,api);assert.ok(at(copy,root.id).biomass>root.biomass,'reserved hull energy cannot also gather material');
 root.organs.cortex=0;root.organCosts.cortex=[];assert.equal(siblingFleetBuildFactor(s,job,job,.25,hooks),0);
});
