import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,ORGANS} from '../src/engine.js';
import {newDaughter,governanceAction,DAUGHTER_PATTERNS} from '../src/governance.js';
import {createHungerAmbitions,restoreHungerAmbitions,hungerAmbitionsTick,hungerAmbitionsAction,hungerAmbitionsView,hungerAmbitionGoals,hungerAmbitionsHistory} from '../src/hunger-ambitions.js';
import {hungerAmbitionsPanel} from '../src/hunger-ambitions-ui.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),rec=(s,d)=>s.hungerAmbitions.lives.find(r=>r.actorId===d.id);
function seed(s,id,mandate='cultivate'){
 const t=at(s,id);Object.assign(t,{owned:true,owner:null,discovered:true,ruined:false,health:1,biomass:1000});t.organs.heart=1;t.organs.feeder=2;
 const d=newDaughter(s,`daughter-${id}`,t);Object.assign(d,{status:'independent',mandate,discoveries:['ecology','coordination','propagation','defense'],earned:1000});s.campaign.daughters.push(d);return d;
}
function fixture(){const s=createGame();s.elapsed=1000;s.campaign.act=4;s.hungerAmbitions=createHungerAmbitions(s);const d=seed(s,'ridge','shelter');return {s,d};}
const tick=s=>{s.elapsed+=1;hungerAmbitionsTick(s,{},1);};
function begin(s,d,kind,target){const t=at(s,d.holdings[0]),def=kind==='build'?ORGANS.find(o=>o.id===target):DAUGHTER_PATTERNS.find(o=>o.id===target),cost=kind==='expand'?200:kind==='build'?Math.ceil(def.cost*1.25**t.organs[target]):def.cost,duration=kind==='expand'?100:def.duration;t.biomass-=cost;d.spent+=cost;d.project={kind,target,siteId:t.id,cost,duration,progress:0};tick(s);}
function finish(s,d,success=true){const p=d.project;if(success){if(p.kind==='build')at(s,p.siteId).organs[p.target]++;else if(p.kind==='research')d.discoveries.push(p.target);else {const t=at(s,p.target);Object.assign(t,{owned:true,owner:null,health:1,ruined:false});t.organs.heart=1;d.holdings.push(t.id);}}d.project=null;d.decisions++;tick(s);}
const hooks=s=>({command:(state,action,p)=>governanceAction(state,action,p,{home:()=>at(s,'hollow'),note(){}})});

test('four orientations retain bounded distinct personal arcs and ordinary paid goals',()=>{
 const {s,d}=fixture(),b=seed(s,'quarry','expand'),c=seed(s,'marsh'),e=seed(s,'reservoir');tick(s);
 assert.deepEqual(s.hungerAmbitions.lives.map(r=>r.orientation),['refuge-builder','horizon-seeker','witness','willing-unifier']);
 assert.equal(hungerAmbitionGoals(s,d.id).goals[1].id,'feeder');assert.equal(hungerAmbitionGoals(s,b.id).expand,true);assert.equal(hungerAmbitionGoals(s,c.id).goals[1].id,'cortex');assert.equal(hungerAmbitionGoals(s,e.id).goals[1].id,'conduit');
 assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
});
test('concrete completion advances to a later objective then stops asking, without assets or bank grants',()=>{
 const {s,d}=fixture();tick(s);const orientation=rec(s,d).orientation,before=at(s,'ridge').biomass;
 begin(s,d,'build','feeder');finish(s,d);assert.equal(rec(s,d).phase,1);assert.equal(rec(s,d).orientation,orientation);assert.equal(hungerAmbitionGoals(s,d.id).goals[1].id,'shell');
 begin(s,d,'build','shell');finish(s,d);assert.equal(rec(s,d).phase,2);assert.equal(rec(s,d).status,'fulfilled');assert.equal(at(s,'ridge').biomass,before-d.spent);assert.equal(d.status,'independent');assert.equal(hungerAmbitionGoals(s,d.id),null);
 const count=rec(s,d).history.length;for(let i=0;i<100;i++)tick(s);assert.equal(rec(s,d).history.length,count);assert.equal(hungerAmbitionsView(s).lives[0].choices.length,0);assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
});
test('failure changes objective to a smaller paid fallback and never refunds from the observer',()=>{
 const {s,d}=fixture();d.mandate='expand';tick(s);begin(s,d,'build','cortex');const before=at(s,'ridge').biomass;finish(s,d,false);
 assert.equal(rec(s,d).recovering,true);assert.equal(rec(s,d).orientation,'horizon-seeker');assert.equal(hungerAmbitionGoals(s,d.id).goals[1].id,'feeder');assert.equal(at(s,'ridge').biomass,before);
 begin(s,d,'build','feeder');finish(s,d);assert.equal(rec(s,d).phase,1);assert.match(rec(s,d).history.at(-1).text,/smaller recovery base/);assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
});
test('one reserve cannot honor both gifts without paying both real costs; refusal preserves unrelated rights',()=>{
 const {s,d}=fixture(),b=seed(s,'quarry','expand');tick(s);const home=at(s,'hollow');home.biomass=180;const api=hooks(s),before=at(s,'ridge').biomass;
 const respond=(actor,id)=>hungerAmbitionsAction(s,'life-world-ambition-respond',{actorId:actor.id,phase:0,id},api);
 assert.equal(respond(d,'support').ok,true);assert.equal(home.biomass,60);assert.equal(at(s,'ridge').biomass,before+120);assert.equal(respond(b,'support').ok,false);assert.equal(rec(s,b).responses.length,0);
 home.biomass+=120;assert.equal(respond(b,'support').ok,true);assert.equal(home.biomass,60);assert.equal(d.status,'independent');assert.equal(b.status,'independent');assert.equal(respond(b,'support').ok,false);
 assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
 const {s:other,d:child}=fixture();tick(other);const original=structuredClone(other.governance);assert.equal(hungerAmbitionsAction(other,'life-world-ambition-respond',{actorId:child.id,phase:0,id:'decline'},{}).ok,true);assert.deepEqual(other.governance,original);assert.equal(child.status,'independent');assert.deepEqual(hungerAmbitionsView(other,hooks(other)).lives[0].choices.find(c=>c.id==='support').disabledReason,'This answer is already recorded.');
});
test('negotiated delay ends on a real outcome, not elapsed time, and does not stop already-paid work',()=>{
 const {s,d}=fixture(),b=seed(s,'quarry','expand');tick(s);const c=s.hungerAmbitions.conflicts[0];
 assert.equal(hungerAmbitionsAction(s,'life-world-ambition-delay',{id:c.id,actorId:b.id}).ok,true);assert.deepEqual(hungerAmbitionGoals(s,b.id).goals,[]);
 s.elapsed+=100000;hungerAmbitionsTick(s,{},100000);assert.ok(rec(s,b).delay);assert.equal(hungerAmbitionsAction(s,'life-world-ambition-delay',{id:c.id,actorId:d.id}).ok,false);
 begin(s,d,'build','feeder');finish(s,d);assert.equal(rec(s,b).delay,null);assert.equal(hungerAmbitionGoals(s,b.id).expand,true);assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
});
test('competing second hearts name one real reachable ground and never create duplicate territory',()=>{
 const {s,d}=fixture();d.mandate='expand';seed(s,'quarry');seed(s,'marsh');seed(s,'reservoir');const other=seed(s,'uplands','expand');const target=at(s,'archipelago');Object.assign(target,{owned:false,owner:null,discovered:true,population:0,industry:0,lineage:null});at(s,'ridge').neighbors.push(target.id);at(s,'uplands').neighbors.push(target.id);tick(s);
 const dispute=s.hungerAmbitions.conflicts.find(c=>c.kind==='route'&&[c.aId,c.bId].includes(other.id));assert.ok(dispute);assert.equal(dispute.targetId,target.id);
 const before=structuredClone(target);hungerAmbitionsAction(s,'life-world-ambition-delay',{id:dispute.id,actorId:other.id});assert.deepEqual(target,before);begin(s,d,'expand',target.id);finish(s,d);assert.equal(other.holdings.includes(target.id),false);assert.equal(d.holdings.includes(target.id),true);assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
});
test('ownership loss retains the person without observer succession or work effects',()=>{
 const {s,d}=fixture();tick(s);begin(s,d,'build','feeder');const before=at(s,'ridge').biomass;d.status='integrated';tick(s);assert.equal(rec(s,d).status,'retained');assert.equal(hungerAmbitionGoals(s,d.id),null);assert.equal(at(s,'ridge').biomass,before);assert.equal(hungerAmbitionsView(s).lives[0].choices.length,0);assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
});
test('views escape names, disclose source/cost/consequences and have no modal or mutations',()=>{
 const {s,d}=fixture();d.name='<img src=x>';tick(s);const before=structuredClone(s);const html=hungerAmbitionsPanel(s,hungerAmbitionsView(s,hooks(s)));assert.match(html,/&lt;img/);assert.ok(!html.includes('<img'));assert.match(html,/120 biomass/);assert.match(html,/life-world-ambition-respond/);assert.match(html,/What brought her here/);assert.deepEqual(s,before);assert.match(hungerAmbitionsHistory(s)[0],/Refuge-builder/);
});
test('legacy saves invent no past and malformed native actors, gifts, phases, links or projects fail',()=>{
 const {s,d}=fixture();tick(s);assert.deepEqual(restoreHungerAmbitions(undefined,s,true).lives,[]);assert.throws(()=>restoreHungerAmbitions(undefined,s));
 const original=structuredClone(s.hungerAmbitions);for(const edit of [x=>x.extra=1,x=>x.lives[0].actorId='ghost',x=>x.lives[0].phase=2,x=>x.lives[0].goal.count=-1,x=>x.lives[0].goal.proof='invented',x=>x.lives[0].startedAt=s.elapsed+1,x=>x.lives[0].evidence.damaged.push('ghost'),x=>x.lives[0].responses.push({phase:0,id:'support',time:s.elapsed,cost:999,agreementId:null})]){const bad=structuredClone(original);edit(bad);assert.throws(()=>restoreHungerAmbitions(bad,s));}
 begin(s,d,'build','feeder');const bad=structuredClone(s.hungerAmbitions);bad.lives[0].current.cost++;assert.throws(()=>restoreHungerAmbitions(bad,s));
});

test('an interrupted observation saves before reconciliation and repeated ordinary project keys stay distinct',()=>{
 const {s,d}=fixture();tick(s);begin(s,d,'build','feeder');d.project=null;assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);tick(s);
 // The real planner does not increment decisions on every cancellation.
 begin(s,d,'build','feeder');finish(s,d);const refs=rec(s,d).outcomes.map(o=>o.refId);assert.equal(new Set(refs).size,refs.length);assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
});
test('a real compact gets a strict retained agreement reference without purchasing independent command',()=>{
 const {s,d}=fixture();tick(s);at(s,'hollow').biomass=200;const a=hungerAmbitionsAction(s,'life-world-ambition-respond',{actorId:d.id,phase:0,id:'compact'},hooks(s));assert.equal(a.ok,true);assert.equal(d.status,'independent');assert.ok(rec(s,d).responses[0].agreementId);assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
 const bad=structuredClone(s.hungerAmbitions);bad.lives[0].responses[0].agreementId='invented';assert.throws(()=>restoreHungerAmbitions(bad,s));
});

test('completed undertakings suspend when their actual assets or maintenance disappear',()=>{
 const {s,d}=fixture();tick(s);begin(s,d,'build','feeder');finish(s,d);begin(s,d,'build','shell');finish(s,d);const t=at(s,'ridge');
 const count=t.organs.shell;t.organs.shell=0;tick(s);assert.equal(rec(s,d).status,'suspended');assert.match(hungerAmbitionsView(s).lives[0].reason,/no longer survives/);assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
 t.organs.shell=count;tick(s);assert.equal(rec(s,d).status,'fulfilled');hungerAmbitionsTick(s,{siteRates:{ridge:{maintenanceFactor:0}}},1);assert.equal(rec(s,d).status,'suspended');assert.equal(hungerAmbitionGoals(s,d.id),null);
});

test('the first two different ambitions can contest a genuinely insufficient shared gifting reserve',()=>{
 const {s,d}=fixture(),b=seed(s,'quarry','expand');at(s,'hollow').biomass=150;at(s,'ridge').biomass=60;at(s,'quarry').biomass=60;tick(s);
 const c=s.hungerAmbitions.conflicts.find(c=>c.kind==='priorities');assert.ok(c);assert.notEqual(rec(s,d).orientation,rec(s,b).orientation);
 const before=at(s,'hollow').biomass;assert.equal(hungerAmbitionsAction(s,'life-world-ambition-delay',{id:c.id,actorId:b.id}).ok,true);
 assert.equal(hungerAmbitionGoals(s,b.id).holdDiscretionary,true);assert.equal(at(s,'hollow').biomass,before);assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
});

import { preparedRegion, anatomy, run } from './helpers/governance-fixture.js';
import { act as nativeAct, getView as nativeView, restoreGame } from '../src/engine.js';
function nativeCareScenario(){
 const s=preparedRegion();s.microbialOrigin=createGame('hollow',{initializeMicrobial:false}).microbialOrigin;
 assert.equal(nativeAct(s,'delegate',{siteId:'marsh'}).ok,true);for(let i=0;i<180&&!s.campaign.daughters.length;i++)run(s,1);
 const d=s.campaign.daughters[0];assert.ok(d);s.campaign.act=4;s.event=null;
 Object.assign(at(s,'hollow'),{population:20,biomass:20000});at(s,'marsh').biomass=20000;
 anatomy(s,'hollow',{collector:6,cortex:3,conduit:6});anatomy(s,'marsh',{collector:6,feeder:3,conduit:5});d.loyalty=90;d.grievance=0;
 assert.equal(nativeAct(s,'life-hunger-service-build',{kind:'water',siteId:'hollow'}).ok,true);
 for(let i=0;i<600&&!s.hungerAmbitions.payoff;i++)run(s,1);
 assert.ok(s.hungerAmbitions.payoff,'the actual daughter planner and funded service must reach the follow-through');return {s,d};
}
test('native post-objective payoff offers real bank allocation, paid anatomy and support-evidenced delay with full restores',()=>{
 const {s,d}=nativeCareScenario(),p=s.hungerAmbitions.payoff;assert.equal(rec(s,d).phase,2);assert.ok(d.project);assert.ok(p.serviceId);assert.equal(p.personId,null);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const before=structuredClone(s),view=nativeView(s).hungerAmbitions,html=hungerAmbitionsPanel(s,view);assert.match(html,/Who keeps the lights on/);assert.match(html,/Paid from/);assert.deepEqual(s,before);
 for(const choice of ['gift','delay','reconfigure']){
  const state=structuredClone(s),offer=nativeView(state).hungerAmbitions.payoff.choices.find(c=>c.id===choice);assert.equal(offer.reason,'',offer.reason);const source=at(state,offer.sourceId),opening=source.biomass;
  const result=nativeAct(state,'life-world-ambition-payoff',{actorId:d.id,id:choice,maxCost:offer.cost});assert.equal(result.ok,true,result.message);assert.equal(source.biomass,opening-offer.cost);assert.deepEqual(restoreGame(structuredClone(state)),state);
  if(choice==='gift')assert.equal(at(state,d.holdings[0]).biomass,at(s,d.holdings[0]).biomass+120);
  if(choice==='reconfigure')assert.ok(state.projects.some(j=>j.id===state.hungerAmbitions.payoff.buildId&&j.target==='collector'));
  if(choice==='delay')assert.equal(hungerAmbitionGoals(state,d.id).holdDiscretionary,true);
  run(state,choice==='delay'?125:61);assert.equal(state.hungerAmbitions.payoff.outcome,'supported');assert.deepEqual(restoreGame(structuredClone(state)),state);
 }
 const low=structuredClone(s),old=structuredClone(low);assert.equal(nativeAct(low,'life-world-ambition-payoff',{actorId:d.id,id:'reconfigure',maxCost:0}).ok,false);assert.deepEqual(low,old);
 for(const edit of [p=>p.serviceId='missing',p=>p.actorId='missing',p=>p.project.target='imaginary',p=>p.project.cost=999999,p=>p.baseline.service=1e12,p=>p.choice='gift',p=>p.extra=true]){const broken=structuredClone(s.hungerAmbitions);edit(broken.payoff);assert.throws(()=>restoreHungerAmbitions(broken,s));}
 const combined=structuredClone(s),person={id:'mind-water-house',householdId:'water-house',siteId:'hollow',status:'active',supportedSeconds:10};combined.hungerMinds.people.push(person);combined.hungerAmbitions.payoff.personId=person.id;combined.hungerAmbitions.payoff.baseline.person=10;
 assert.equal(nativeAct(combined,'life-world-ambition-payoff',{actorId:d.id,id:'delay',maxCost:0}).ok,true);const cp=combined.hungerAmbitions.payoff,service=combined.hungerServices.jobs.find(j=>j.id===cp.serviceId);combined.campaign.daughters.find(x=>x.id===d.id).project=null;service.serviceSeconds+=60;combined.elapsed+=60;hungerAmbitionsTick(combined,{},60);assert.equal(cp.status,'watching','water alone cannot stand in for the actual person');person.supportedSeconds+=60;hungerAmbitionsTick(combined,{},1);assert.equal(cp.outcome,'supported');
 const legacy=structuredClone(s.hungerAmbitions);legacy.version=1;delete legacy.payoff;const migrated=restoreHungerAmbitions(legacy,s);assert.equal(migrated.version,2);assert.equal(migrated.payoff,null);assert.deepEqual(migrated.lives,legacy.lives);
});
test('a support wait ignores elapsed time alone, follows real interruption and can be explicitly released',()=>{
 const {s,d}=nativeCareScenario();assert.equal(nativeAct(s,'life-world-ambition-payoff',{actorId:d.id,id:'delay',maxCost:0}).ok,true);
 const p=s.hungerAmbitions.payoff,service=s.hungerServices.jobs.find(j=>j.id===p.serviceId),before=service.serviceSeconds;
 s.elapsed+=100;hungerAmbitionsTick(s,{},100);assert.equal(p.status,'watching');assert.equal(service.serviceSeconds,before);assert.equal(hungerAmbitionGoals(s,d.id).holdDiscretionary,true);
 const released=structuredClone(s);assert.equal(nativeAct(released,'life-world-ambition-payoff',{actorId:d.id,id:'resume'}).ok,true);assert.equal(released.hungerAmbitions.payoff.outcome,'released');assert.equal(hungerAmbitionGoals(released,d.id),null);assert.deepEqual(restoreGame(structuredClone(released)),released);
 service.status='ended';hungerAmbitionsTick(s,{},1);assert.equal(p.outcome,'abandoned');assert.equal(hungerAmbitionGoals(s,d.id),null);assert.deepEqual(restoreHungerAmbitions(s.hungerAmbitions,s),s.hungerAmbitions);
});
