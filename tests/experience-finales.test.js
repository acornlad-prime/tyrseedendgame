import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,getView,DISCOVERIES,step,restoreGame} from '../src/engine.js';
import {createExperienceFinales,restoreExperienceFinales,experienceFinalesAction as action,experienceFinalesTick as tick,experienceFinalesView as view,experienceFinalesHandoff as handoff,experienceFinalesAllowsEndedAction as endedAction,experienceFinalesHistory as history,experienceFinalesProjectCompleted} from '../src/experience-finales.js';
import {storyTick,storyView,restoreStory} from '../src/story.js';
import {lifeStoryAction,restoreLifeStory} from '../src/life-story.js';
import {experienceFinalesPanel} from '../src/experience-finales-ui.js';
import {createAccessAgreement,newDaughter,governanceTick} from '../src/governance.js';
import {dominionTick} from '../src/dominion.js';
import {federationTick} from '../src/federation.js';
import {anatomy,run} from './helpers/mobility-fixture.js';
import {addGroup} from '../src/forces.js';
import {paidGroup} from './helpers/force-fixtures.js';
import {resolveSupplementalStory,useSupplementalStoryDriver} from './helpers/story-driver.js';
// These dedicated sequences retain pending endings; legacy route tests bypass them.
const restoreStoryPolicy=useSupplementalStoryDriver(s=>!!s.experienceFinales?.resolution?.pendingEnding&&!s.event&&!s.lifeStory?.pending);
after(()=>restoreStoryPolicy());
const at=(s,id)=>s.sites.find(t=>t.id===id),copy=v=>structuredClone(v);
const api={command:act,route:(s,a,b)=>a===b||at(s,a)?.neighbors.includes(b)?[a,b]:null,note(){}};
function fixture(){const s=createGame();s.experienceFinales=createExperienceFinales(s);s.campaign.act=5;s.campaign.path='partnership';s.campaign.city.status='aided';s.actors.directorate.defeated=true;s.flags={encounter:true,echo:true,pactOffered:true};s.discoveries=DISCOVERIES.map(x=>x.id);s.elapsed=10;s.late.mother.stage='demands';s.late.mother.elapsed=10;s.experienceFinales.legacyCompleted=false;at(s,'hollow').biomass=50000;anatomy(s,'hollow',{cortex:6,solar:2});return s;}
function body(s,id,{biomass=10000,owner=null}={}){Object.assign(at(s,id),{owned:true,discovered:true,health:1,biomass,owner});anatomy(s,id,{heart:1,nursery:1,collector:2,cortex:2,solar:1,feeder:2});return at(s,id);}
function f(s){return {siteRates:Object.fromEntries(s.sites.filter(t=>t.owned).map(t=>[t.id,{maintenanceFactor:1,service:1,fuelFactor:1,gather:2,regen:0,governanceFactor:1}]))};}
function call(s,a,p={}){const result=action(s,a,p,api);assert.equal(result.ok,true,`${a}: ${result.message}`);return result;}
function observe(s,seconds){for(let t=0;t<seconds;t++){s.elapsed++;tick(s,f(s),1,api);}}
function simulate(s,seconds){for(let t=0;t<seconds;t+=1){resolveSupplementalStory(s);if(s.event){const c=s.event.choices.find(x=>['listen','consider','continue'].includes(x.id))||s.event.choices[0];act(s,'choice',{id:c.id});}s.paused=false;step(s,1);if(s.version<19)tick(s,getView(s,{includePlanning:false}),1,api);}}
function earned(s,kind){const ending={kind:'inheritance',title:`Original ${kind}`,body:'The exact earned conclusion.'};s.late.outcome={resolution:kind,siteId:'pelagos',time:s.elapsed};s.ending=ending;assert.equal(handoff(s,{id:'p90'}),true);assert.equal(s.ending,null);return ending;}
function ship(s,source){const v=s.fleet.vessels[0];Object.assign(v.body,{built:true,capital:2200,siteId:source,location:source,biomass:1500,launched:true});return v;}
function native(s){assert.deepEqual(restoreExperienceFinales(copy(s.experienceFinales),s),s.experienceFinales);}

test('all five exact earned conclusions have distinct additional sequences and an unconditional honest bypass',()=>{
 for(const kind of ['join','resist','bargain','replace','separate']){const s=fixture(),ending=earned(s,kind);assert.equal(s.experienceFinales.resolution.kind,kind);assert.equal(s.experienceFinales.resolution.status,'planning');native(s);call(s,'life-finale-keep-ending');assert.deepEqual(s.ending,ending);assert.equal(s.experienceFinales.resolution.status,'abandoned');assert.match(history(s)[0],/unfinished/);native(s);assert.equal(action(s,'life-finale-work',{id:s.experienceFinales.resolution.id,step:'wall'},api).ok,false);}
});

test('legacy completed lives remain finished and permit only nonmaterial final visits',()=>{
 const s=fixture();s.ending={kind:'inheritance',title:'Old life',body:'Old exact result'};s.experienceFinales=restoreExperienceFinales(undefined,s,true);const ending=copy(s.ending);assert.equal(handoff(s,{id:'p1'}),false);call(s,'life-finale-aftermath');const before=s.sites.map(t=>[t.biomass,t.population,t.owner,t.health]);const a=s.experienceFinales.aftermath;for(const id of a.siteIds.slice(0,2))call(s,'life-finale-visit',{siteId:id});call(s,'life-finale-personal',{choice:'quiet'});call(s,'life-finale-end');assert.deepEqual(s.ending,ending);assert.deepEqual(s.sites.map(t=>[t.biomass,t.population,t.owner,t.health]),before);assert.equal(endedAction('life-finale-work'),false);assert.equal(endedAction('life-finale-personal'),true);assert.equal(action(s,'life-finale-start',{kind:'replace'},api).ok,false);native(s);
});

test('already paid legacy finales bypass new material staging while a later fresh one does not',()=>{
 const s=fixture();s.projects.push({id:'p7',kind:'finale'});s.experienceFinales=restoreExperienceFinales(null,s,true);s.late.outcome={resolution:'separate',siteId:'pelagos'};s.ending={kind:'inheritance',title:'Earned',body:'Body'};assert.equal(handoff(s,{id:'p7'}),false);assert.equal(handoff(s,{id:'p8'}),true);
});

test('Host cannot win from old achievements or time; source exhaustion is real and failure gives no cargo',()=>{
 const s=fixture();body(s,'cinderbelt');body(s,'pelagos');ship(s,'cinderbelt');at(s,'cinderbelt').feedstock=1000;call(s,'life-finale-start',{kind:'host',sourceId:'cinderbelt',targetId:'pelagos',vesselId:'vessel-1'});const r=s.experienceFinales.challenges[0];observe(s,120);assert.equal(r.status,'active');assert.equal(r.service,0);assert.equal(r.delivered,0);at(s,'cinderbelt').feedstock=0;const balance=at(s,'pelagos').biomass;observe(s,1);assert.equal(r.status,'failed');assert.equal(at(s,'pelagos').biomass,balance);native(s);
});

test('Host performs ordinary loading, voyage, source-lot unloading and actual escort landing',()=>{
 const s=fixture();body(s,'cinderbelt');body(s,'pelagos');const v=ship(s,'cinderbelt');at(s,'cinderbelt').feedstock=5000;const g=paidGroup(s,'warden','cinderbelt',{biomass:80});call(s,'life-finale-start',{kind:'host',sourceId:'cinderbelt',targetId:'pelagos',vesselId:v.id});const r=s.experienceFinales.challenges[0];call(s,'life-finale-work',{id:r.id,step:'embark',groupId:g.id});call(s,'life-finale-work',{id:r.id,step:'load'});assert.equal(g.location.kind,'ark');call(s,'life-finale-work',{id:r.id,step:'sail'});assert.equal(v.body.location,'cinderbelt');assert.ok(v.body.voyage);simulate(s,245);assert.equal(v.body.location,'pelagos');call(s,'life-finale-work',{id:r.id,step:'unload'});tick(s,f(s),.25,api);assert.equal(r.delivered,0,'older onboard stock is unloaded first and cannot impersonate new cargo');call(s,'life-finale-work',{id:r.id,step:'unload'});call(s,'life-finale-work',{id:r.id,step:'unload'});call(s,'life-finale-work',{id:r.id,step:'unload'});call(s,'life-finale-work',{id:r.id,step:'disembark'});observe(s,62);assert.ok(r.delivered>=600);assert.equal(r.status,'completed');assert.equal(g.location.siteId,'pelagos');const delivered=r.delivered;tick(s,f(s),1,api);assert.equal(r.delivered,delivered);native(s);
});

test('Partnership creates real separately paid civic assets and withdrawal interrupts proof',()=>{
 const s=fixture();s.campaign.act=4;for(const id of ['coast','metropolis'])body(s,id,{owner:'cities'});s.campaign.factions.cities.biomass=3000;s.campaign.factions.cities.relation=80;createAccessAgreement(s,'cities');call(s,'life-finale-start',{kind:'partnership',sourceId:'coast',targetId:'metropolis'});const r=s.experienceFinales.challenges[0],before=at(s,'hollow').biomass,other=s.campaign.factions.cities.biomass;
 call(s,'life-finale-work',{id:r.id,step:'water'});call(s,'life-finale-work',{id:r.id,step:'grid'});assert.equal(at(s,'hollow').biomass,before-350);assert.equal(s.campaign.factions.cities.biomass,other-220);observe(s,200);assert.equal(r.status,'active');assert.equal(r.service,0,'uncompleted ordinary construction is not a scene timer');governanceTick(s,f(s),180,{home:s=>at(s,'hollow'),note(){}});observe(s,40);assert.equal(r.service,39);s.campaign.factions.cities.relation=-20;observe(s,1);assert.equal(r.service,0);assert.match(r.reason,/consents/);s.campaign.factions.cities.relation=80;observe(s,60);assert.equal(r.status,'completed');assert.equal(s.governance.agreements.filter(a=>a.asset).length,2);native(s);
});

test('Dominion pays three different local policies and loses progress when its network breaks',()=>{
 const s=fixture();s.campaign.act=4;for(const id of ['hollow','marsh','quarry']){body(s,id);at(s,id).administration='rule';paidGroup(s,'colossus',id,{biomass:80});s.forces.occupations.push({siteId:id,actorId:'player',previousOwner:'cities',resistance:0,establishedAt:0});}
 call(s,'life-finale-start',{kind:'dominion',sourceId:'hollow',targetId:'marsh',thirdId:'quarry'});const r=s.experienceFinales.challenges[0];for(let i=0;i<3;i++)call(s,'life-finale-work',{id:r.id,step:`terms-${i}`});assert.equal(s.dominion.jobs.length,3);const forecast=f(s);forecast.dominionRates=Object.fromEntries(s.dominion.jobs.map(j=>[j.id,{rate:1}]));s.elapsed+=45;dominionTick(s,forecast,45,{note(){}});tick(s,forecast,0.25,api);observe(s,40);assert.equal(r.service,40);const edge=at(s,'hollow').neighbors;at(s,'hollow').neighbors=edge.filter(id=>id!=='quarry');observe(s,1);assert.equal(r.service,0);at(s,'hollow').neighbors=edge;observe(s,60);assert.equal(r.status,'completed');assert.deepEqual(r.siteIds.map(id=>s.dominion.regions[id].extraction),[15,0,35]);native(s);
});

test('Commonwealth uses two independent paid security agreements, never centralizes descendants',()=>{
 const s=fixture();s.campaign.act=4;body(s,'hollow');for(const [index,id]of ['marsh','quarry'].entries()){body(s,id);const d=newDaughter(s,`daughter-${index+1}`,at(s,id));d.status='independent';s.campaign.daughters.push(d);s.descendants.records.push({daughterId:d.id});}
 call(s,'life-finale-start',{kind:'commonwealth',sourceId:'hollow',targetId:'marsh',thirdId:'quarry'});const r=s.experienceFinales.challenges[0];call(s,'life-finale-work',{id:r.id,step:'watch-1'});call(s,'life-finale-work',{id:r.id,step:'watch-2'});assert.equal(s.federation.records.length,2);assert.ok(s.federation.records.every(a=>a.contributions.length===2));
 // Use the ordinary paid federation completion; no scene progress creates bodies.
 const ff=f(s);ff.federationRates=Object.fromEntries(s.federation.records.flatMap(a=>[a.sourceId,a.siteId].map(id=>[`${a.id}:${id}`,{rate:1}])));s.elapsed+=46;federationTick(s,ff,46,{note(){},addGroup});observe(s,61);assert.equal(s.forces.groups.length,4);assert.equal(r.status,'completed');assert.deepEqual(s.campaign.daughters.map(d=>d.status),['independent','independent']);assert.equal(s.forces.groups.filter(g=>g.actorId!=='player').length,2);native(s);
});

test('native restores reject nonfinite progress, duplicate receipts, unknown keys and invented future times',()=>{
 const s=fixture();earned(s,'replace');body(s,'cradle');call(s,'life-finale-configure',{id:s.experienceFinales.resolution.id,sourceId:'cradle'});call(s,'life-finale-work',{id:s.experienceFinales.resolution.id,step:'collector'});native(s);
 for(const mutate of [x=>x.resolution.service=Infinity,x=>x.resolution.startedAt=s.elapsed+1,x=>x.resolution.receipts.push(copy(x.resolution.receipts[0])),x=>x.resolution.magic=true,x=>x.resolution.pendingEnding.script='run',x=>x.resolution.receipts[0].refId='not-a-real-project-id']){const raw=copy(s.experienceFinales);mutate(raw);assert.throws(()=>restoreExperienceFinales(raw,s));}
});

test('views are pure, escape names, disclose costs and expose no completed-world work',()=>{
 const s=fixture();s.name='<script>alert(1)</script>';earned(s,'resist');const before=copy(s);const v=view(s,api,f(s)),html=experienceFinalesPanel(s,{experienceFinales:v});assert.deepEqual(s,before);assert.match(html,/You have earned an ending/);assert.match(html,/life-finale-keep-ending/);call(s,'life-finale-keep-ending');const finished=experienceFinalesPanel(s,{experienceFinales:view(s,api,f(s))});assert.doesNotMatch(finished,/data-life-form="life-finale-start"/);assert.doesNotMatch(finished,/<script>/);
});

test('an empty forged completed Dominion record cannot create a paid historical fulfillment',()=>{
 const s=createGame();s.elapsed=100;s.experienceFinales=createExperienceFinales(s);const raw=copy(s.experienceFinales);raw.serial=1;raw.challenges.push({id:'life-finale-1',kind:'dominion',scope:'challenge',status:'completed',sourceId:'hollow',targetId:null,siteIds:['hollow'],actorIds:[],vesselId:null,startedAt:0,endedAt:100,stage:0,service:60,delivered:0,cursor:s.fleet.serial,sourceStock:0,receipts:[],reason:'',pendingEnding:null});assert.throws(()=>restoreExperienceFinales(raw,s));assert.deepEqual(history(s),[]);
});

test('optional extinction leaves the exact earlier earned ending accessible in the UI without resurrecting material losses',()=>{
 const s=fixture(),ending=earned(s,'resist');s.ending={kind:'extinction',title:'Lost continuation',body:'The optional watch was lost.'};at(s,'hollow').biomass=0;at(s,'hollow').health=0;const lost=copy(s.sites);assert.equal(endedAction('life-finale-keep-ending'),true);const html=experienceFinalesPanel(s,{experienceFinales:view(s,api,f(s))});assert.match(html,/data-action="life-finale-keep-ending"/);assert.doesNotMatch(html,/data-life-form="life-finale-configure"/);call(s,'life-finale-keep-ending');assert.deepEqual(s.ending,ending);assert.deepEqual(s.sites,lost);assert.equal(s.experienceFinales.resolution.status,'abandoned');assert.match(s.experienceFinales.resolution.reason,/without restoring/);native(s);
});

test('a cancelled tracked build cannot be fulfilled by an unrelated replacement project',()=>{
 const s=fixture();body(s,'cradle');earned(s,'replace');const r=s.experienceFinales.resolution;call(s,'life-finale-configure',{id:r.id,sourceId:'cradle'});call(s,'life-finale-work',{id:r.id,step:'collector'});const receipt=r.receipts[0];assert.equal(act(s,'cancel',{id:receipt.refId}).ok,true);assert.equal(act(s,'build',{id:'collector',siteId:'cradle'}).ok,true);const replacement=s.projects.find(j=>j.target==='collector');simulate(s,100);assert.ok(at(s,'cradle').organs.collector>receipt.baseline);experienceFinalesProjectCompleted(s,replacement);tick(s,f(s),1,api);assert.equal(receipt.finished,false);assert.equal(receipt.completedAt,null);assert.equal(r.status,'active');native(s);
});

test('viable refuge proof includes all actual upkeep and never substitutes gross gathering for canonical net output',()=>{
 const s=fixture();body(s,'cinderbelt');body(s,'pelagos');ship(s,'cinderbelt');at(s,'cinderbelt').feedstock=1000;call(s,'life-finale-start',{kind:'host',sourceId:'cinderbelt',targetId:'pelagos',vesselId:'vessel-1'});let forecast=f(s);forecast.siteRates.pelagos.biomassRate=-.5;assert.match(view(s,api,forecast).challenges[0].reason,/0.25 net/);forecast=f(s);Object.assign(forecast.siteRates.pelagos,{healing:.6,lifeWorldUpkeep:.5,experienceWorldUpkeep:.5,lifePoliticsUpkeep:.5});assert.match(view(s,api,forecast).challenges[0].reason,/0.25 net/);
});

test('native completed histories require canonical stage, receipts, costs and ledger links but survive later real asset loss',()=>{
 const s=fixture();s.campaign.act=4;for(const id of ['coast','metropolis'])body(s,id,{owner:'cities'});s.campaign.factions.cities.biomass=3000;s.campaign.factions.cities.relation=80;createAccessAgreement(s,'cities');call(s,'life-finale-start',{kind:'partnership',sourceId:'coast',targetId:'metropolis'});const r=s.experienceFinales.challenges[0];call(s,'life-finale-work',{id:r.id,step:'water'});call(s,'life-finale-work',{id:r.id,step:'grid'});s.elapsed+=180;governanceTick(s,f(s),180,{home:s=>at(s,'hollow'),note(){}});observe(s,61);assert.equal(r.status,'completed');native(s);
 for(const mutate of [r=>r.stage=0,r=>r.receipts=[],r=>r.siteIds=['hollow'],r=>r.receipts[0].refId='agreement-9999',r=>r.receipts[0].amount=0,r=>r.receipts[0].target='joint-grid',r=>r.receipts[0].completedAt=r.endedAt]){const raw=copy(s.experienceFinales);mutate(raw.challenges[0]);assert.throws(()=>restoreExperienceFinales(raw,s));}
 for(const id of r.siteIds){at(s,id).owned=false;at(s,id).health=0;at(s,id).ruined=true;}for(const a of s.governance.agreements.filter(a=>a.asset))a.asset.lost=true;s.campaign.factions.cities.relation=-80;native(s);assert.match(history(s)[0],/was fulfilled through new paid work/);
});


test('keeping the earned ending sets unanswered optional prompts aside without choices or payment, then permits native final visits',()=>{
 for(const personal of [false,true]){
  const s=createGame();s.experienceFinales=createExperienceFinales(s);s.elapsed=1000;s.flags={encounter:true,echo:true,pactOffered:true};s.discoveries=DISCOVERIES.map(d=>d.id);
  // Explicitly prepared historical ending isolates terminal handoff, not route earning.
  const ending={kind:'inheritance',title:'Previously earned',body:'The exact previous conclusion.'};s.ending=ending;s.late.outcome={resolution:'resist',legacy:true,configurations:[],configuration:{...s.campaign.policies},inheritance:{...s.late.inheritance},siteId:'hollow',time:s.elapsed};assert.equal(handoff(s,{id:'p1'}),true);
  if(personal){const result=lifeStoryAction(s,'life-story-open',{id:'contact'},api);assert.equal(result.ok,true,result.message);assert.ok(s.lifeStory.pending);}else{s.paused=false;s.story.nextAt=0;storyTick(s,{},1);assert.equal(s.story.pending,null);assert.equal(s.event,null);const offer=storyView(s).offers[0];assert.ok(offer,'The prepared history supports an actual optional scene');const opened=act(s,'story-open',{id:offer.id,eventKey:offer.eventKey});assert.equal(opened.ok,true,opened.message);assert.ok(s.story.pending);assert.ok(s.event);}
  const past={story:copy(s.story.records),personal:copy(s.lifeStory.records),spent:s.stats.spent,biomass:at(s,'hollow').biomass};
  const result=s.version>=19?act(s,'life-finale-keep-ending'):action(s,'life-finale-keep-ending',{},api);assert.equal(result.ok,true,result.message);assert.deepEqual(s.ending,ending);assert.equal(s.event,null);assert.equal(s.story.pending,null);assert.equal(s.lifeStory.pending,null);assert.deepEqual(s.story.records,past.story);assert.deepEqual(s.lifeStory.records,past.personal);assert.equal(s.stats.spent,past.spent);assert.equal(at(s,'hollow').biomass,past.biomass);
  assert.deepEqual(restoreStory(copy(s.story),s),s.story);assert.deepEqual(restoreLifeStory(copy(s.lifeStory),s),s.lifeStory);native(s);
  const restored=restoreGame(copy(s));assert.deepEqual(restored.ending,ending);const visits=s.version>=19?act(s,'life-finale-aftermath'):action(s,'life-finale-aftermath',{},api);assert.equal(visits.ok,true,visits.message);assert.ok(s.experienceFinales.aftermath);
 }
});
