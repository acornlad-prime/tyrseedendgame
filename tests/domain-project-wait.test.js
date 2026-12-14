import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, act, getView, DISCOVERIES} from '../src/engine.js';
import {createAccessAgreement} from '../src/governance.js';
import {fleetAction, fleetQuote, fleetTick, fleetVessels, vesselById, loseVessel} from '../src/fleet.js';
import {federationTick} from '../src/federation.js';
import {federationPortConsent} from '../src/federation-voyages.js';
import {regionalDevelopmentTick} from '../src/regional-development.js';
import {findWaitTarget, waitableProjects, selectedWaitBlocker, waitTargetProgressed, selectedWaitTransition, selectedWaitOutcome, importantWaitSnapshot, importantWaitChange} from '../src/project-wait.js';
import {anatomy, site} from './helpers/governance-fixture.js';
import {storyTick} from '../src/story.js';
import {lifeStoryTick} from '../src/life-story.js';
import {resolveSupplementalStory} from './helpers/story-driver.js';

const api={fleetAction,fleetQuote,fleetVessels,fleetPortConsent:federationPortConsent};
const command=(s,action,p={})=>{const result=act(s,action,p);assert.equal(result.ok,true,result.message);return result;};
function settleNarrative(s){
 // Domain-only fixture work can make both narrative systems due. Surface and
 // defer their ordinary offers before testing the next physical microstep.
 const paused=s.paused;s.paused=false;storyTick(s,getView(s),0);resolveSupplementalStory(s);
 lifeStoryTick(s,getView(s),0);resolveSupplementalStory(s);s.paused=paused;
}
function ready(){
 const s=createGame();s.campaign.act=4;s.campaign.city.status='aided';
 s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;
 s.discoveries=DISCOVERIES.map(d=>d.id);
 for(const id of ['hollow','quarry','reservoir','marsh']){
  Object.assign(site(s,id),{owned:true,discovered:true,biomass:6000,reserve:80});
  anatomy(s,id,{heart:1,collector:3,cortex:2,...(['quarry','reservoir'].includes(id)?{mobile_nursery:1,conduit:3}:{nursery:1})});
 }
 return s;
}
function daughter(s,siteId='marsh'){
 const d={id:'daughter-1',name:'Aster',siteId,status:'independent',holdings:[siteId],mandate:'expand',loyalty:80,contributed:0,project:null,decisions:0,discoveries:[...s.discoveries],grievance:0,secession:0,earned:0,spent:0,lost:0,history:[]};
 s.campaign.daughters.push(d);return d;
}
function ground(kind='trade',extra={}){
 const s=ready(),d=daughter(s);
 const result=command(s,'federation-propose',{kind,daughterId:d.id,sourceId:'hollow',siteId:d.siteId,...extra});
 const r=s.federation.records.find(r=>r.id===result.proposalId);
 return {s,d,r,ref:`federation:${r.id}`};
}
function regional(){
 const s=ready();for(const p of s.sites)if(p.act!==5)p.discovered=true;
 Object.assign(site(s,'granary'),{owned:true,biomass:2000});anatomy(s,'granary',{heart:1,collector:3,cortex:2});
 for(const [id,b]of Object.entries(s.campaign.factions)){b.relation=60;b.biomass=2000;createAccessAgreement(s,id);}
 command(s,'regional-development-start',{id:'granary_canals',siteId:'granary'});
 const p=s.regionalDevelopment.projects.at(-1);return {s,p,ref:`regional-development:${p.id}`};
}
function jointVoyage(){
 const s=ready(),d=daughter(s,'reservoir');site(s,'ridge').discovered=true;
 const own=command(s,'fleet-build',{role:'carrier',siteId:'quarry'});
 const other=fleetAction(s,'fleet-build',{actorId:d.id,role:'ark',siteId:d.siteId},api);assert.equal(other.ok,true,other.message);
 // Both hulls are paid through their real commands and completed by their own
 // domain tick. This isolates selected waiting from unrelated campaign AI.
 s.elapsed+=420;fleetTick(s,{fleetRates:Object.fromEntries(s.fleet.jobs.map(j=>[j.id,{rate:1}]))},420,api);
 const pv=vesselById(s,own.vesselId),dv=vesselById(s,other.vesselId);
 for(const [v,actorId]of [[pv,'player'],[dv,d.id]])assert.equal(fleetAction(s,'fleet-load',{actorId,vesselId:v.id,amount:900,reserve:80},api).ok,true);
 const result=command(s,'federation-voyage-propose',{daughterId:d.id,playerVesselId:pv.id,daughterVesselId:dv.id,targetId:'ridge'});
 const r=s.federation.voyages.find(r=>r.id===result.proposalId);
 return {s,d,pv,dv,r,ref:`federation-voyage:${r.id}`};
}

test('fleet construction waits use paid hull progress and hide autonomous builds',()=>{
 const s=ready(),own=command(s,'fleet-build',{role:'carrier',siteId:'quarry'}),d=daughter(s,'reservoir');
 const other=fleetAction(s,'fleet-build',{actorId:d.id,role:'ark',siteId:d.siteId},api);assert.equal(other.ok,true,other.message);
 const ref=`fleet:${own.jobId}`,target=findWaitTarget(s,ref),paid=s.stats.spent,opening=structuredClone(s);
 assert.match(target.name,/Harvest carrier.*quarry/i);assert.equal(target.progress,0);assert.equal(target.duration,180);
 assert.equal(waitableProjects(s).some(p=>p.ref===`fleet:${other.jobId}`),false);
 assert.equal(selectedWaitBlocker(s,target,getView(s)), '');assert.deepEqual(s,opening,'inspection is read-only');
 s.paused=true;const result=command(s,'wait-project',{id:ref,seconds:.25});
 assert.equal(result.waiting,true);assert.equal(findWaitTarget(s,ref).progress,.25);assert.equal(s.stats.spent,paid);assert.equal(s.paused,true);
});

test('fleet waits stop before time advances for canonical nursery or energy blockers',()=>{
 const s=ready(),job=command(s,'fleet-build',{role:'carrier',siteId:'quarry'}),ref=`fleet:${job.jobId}`;
 anatomy(s,'quarry',{mobile_nursery:0});const elapsed=s.elapsed;
 const result=command(s,'wait-project',{id:ref});assert.equal(result.interrupted,true);assert.match(result.message,/nursery|brood/);assert.equal(s.elapsed,elapsed);
 anatomy(s,'quarry',{mobile_nursery:1,collector:0});
 const f=getView(s),reason=f.fleetRates[job.jobId].reason;assert.ok(reason);
 assert.equal(selectedWaitBlocker(s,findWaitTarget(s,ref),f),reason);
 assert.equal(command(s,'wait-project',{id:ref}).interrupted,true);assert.equal(s.elapsed,elapsed);
});

test('fleet disappearance distinguishes a completed hull from cancelled construction',()=>{
 const s=ready(),job=command(s,'fleet-build',{role:'carrier',siteId:'quarry'}),target=findWaitTarget(s,`fleet:${job.jobId}`);
 s.elapsed+=180;fleetTick(s,{fleetRates:{[job.jobId]:{rate:1}}},180,api);
 assert.equal(findWaitTarget(s,target.ref),undefined);assert.equal(selectedWaitOutcome(s,target).completed,true);
 const next=command(s,'fleet-build',{role:'carrier',siteId:'quarry'}),cancelled=findWaitTarget(s,`fleet:${next.jobId}`);
 command(s,'fleet-cancel-build',{id:next.jobId});
 assert.equal(selectedWaitOutcome(s,cancelled).completed,false);assert.equal(selectedWaitOutcome(s,cancelled).interrupted,true);
});

test('regional waits expose the funded charter and finish at construction, not ongoing service',()=>{
 const {s,p,ref}=regional(),target=findWaitTarget(s,ref),paid=structuredClone(p.paid),opening=structuredClone(s);
 assert.match(target.name,/nine river canals/);assert.equal(target.progress,p.progress);assert.equal(target.duration,p.duration);
 assert.equal(selectedWaitBlocker(s,target,getView(s)),'');assert.deepEqual(s,opening);
 s.elapsed+=p.duration;regionalDevelopmentTick(s,getView(s),p.duration);
 assert.equal(p.status,'active');assert.equal(findWaitTarget(s,ref),undefined);assert.equal(selectedWaitOutcome(s,target).completed,true);assert.deepEqual(p.paid,paid);
 p.status='suspended';assert.equal(findWaitTarget(s,ref),undefined);assert.equal(selectedWaitOutcome(s,target).completed,true);
});

test('regional consent withdrawal and cancellation cannot look like completed service',()=>{
 const {s,p,ref}=regional(),target=findWaitTarget(s,ref),elapsed=s.elapsed;
 s.campaign.factions[p.partnerId].relation=0;
 const result=command(s,'wait-project',{id:ref});assert.equal(result.interrupted,true);assert.match(result.message,/withdrawn.*access|trust/);assert.equal(s.elapsed,elapsed);
 command(s,'regional-development-cancel',{id:p.id});
 assert.equal(findWaitTarget(s,ref),undefined);assert.equal(selectedWaitOutcome(s,target).completed,false);assert.match(selectedWaitOutcome(s,target).message,/cancelled/);
});

test('federation waits require mutual consent and account for every construction site',()=>{
 const {s,r,ref}=ground();assert.equal(findWaitTarget(s,ref),undefined);
 command(s,'federation-accept',{id:r.id});const funding=findWaitTarget(s,ref);
 assert.equal(funding.status,'funding');assert.equal(selectedWaitBlocker(s,funding,getView(s)), '');
 s.elapsed+=.25;federationTick(s,getView(s),.25,api);const building=findWaitTarget(s,ref);
 assert.equal(building.status,'building');assert.equal(waitTargetProgressed(funding,building),true);
 assert.equal(building.progress,r.progress);assert.equal(building.duration,r.duration);
 const forecast=getView(s),local=`${r.id}:${r.sourceId}`,remote=`${r.id}:${r.siteId}`;
 assert.equal(forecast.federationRates[local].rate,1);assert.equal(forecast.federationRates[remote].rate,1);
 forecast.federationRates[remote]={rate:0,reason:'Partner construction lacks local power.'};
 assert.equal(selectedWaitBlocker(s,building,forecast),'Partner construction lacks local power.');
 forecast.federationRates[remote]={rate:.2,reason:'Limited local energy'};assert.equal(selectedWaitBlocker(s,building,forecast),'');
 delete forecast.federationRates[remote];assert.match(selectedWaitBlocker(s,building,forecast),/no operating capacity/);
});

test('federation aid waits follow real packet movement and stop for unavailable freight',()=>{
 const {s,r,ref}=ground('aid',{sourceId:'quarry'});command(s,'federation-accept',{id:r.id});
 const before=findWaitTarget(s,ref),f=getView(s);assert.ok(f.federationFreight.some(m=>m.id===r.id));
 const opening=structuredClone(s);assert.equal(selectedWaitBlocker(s,before,f),'');assert.deepEqual(s,opening);
 assert.match(selectedWaitBlocker(s,before,{...f,federationFreight:[]}),/transport capacity/);
 s.elapsed+=.25;federationTick(s,f,.25,api);const after=findWaitTarget(s,ref);
 assert.equal(r.progress,0,'shipment does not invent construction seconds');assert.ok(after.progress>before.progress);assert.equal(waitTargetProgressed(before,after),true);
 assert.deepEqual(s.federation.records[0].contributions[0].path,['quarry','hollow','marsh']);
});

test('federation return waits track refunds and distinguish withdrawal from successful construction',()=>{
 const {s,r,ref}=ground('aid');command(s,'federation-accept',{id:r.id});const undertaking=findWaitTarget(s,ref);
 s.elapsed+=.25;federationTick(s,getView(s),.25,api);command(s,'federation-cancel',{id:r.id});
 const returning=findWaitTarget(s,ref);assert.equal(returning.status,'returning');assert.match(selectedWaitTransition(undertaking,returning),/return/i);
 assert.equal(selectedWaitBlocker(s,returning,getView(s)), '');
 // Advance a real bounded refund tick; all remaining stock is close to home.
 for(let i=0;i<4&&r.status==='returning';i++){s.elapsed+=.25;federationTick(s,getView(s),.25,api);}
 assert.equal(r.status,'cancelled');assert.equal(findWaitTarget(s,ref),undefined);
 assert.equal(selectedWaitOutcome(s,undertaking).completed,false);
 assert.equal(selectedWaitOutcome(s,returning).completed,true);assert.match(selectedWaitOutcome(s,returning).message,/contributions.*return.*cancelled/);
});

test('maintained federation service leaves the picker after the real build completes',()=>{
 const {s,r,ref}=ground();command(s,'federation-accept',{id:r.id});
 s.elapsed+=.25;federationTick(s,getView(s),.25,api);const target=findWaitTarget(s,ref),paid=s.stats.spent;
 s.elapsed+=r.duration;federationTick(s,getView(s),r.duration,api);
 assert.equal(r.status,'active');assert.equal(findWaitTarget(s,ref),undefined);assert.equal(selectedWaitOutcome(s,target).completed,true);assert.equal(s.stats.spent,paid);
});

test('joint voyage waits track both named ships across arrival and real landing',()=>{
 const {s,r,pv,dv,ref}=jointVoyage();assert.equal(findWaitTarget(s,ref),undefined);
 command(s,'federation-voyage-accept',{id:r.id});const before=findWaitTarget(s,ref),selected=s.fleet.selectedVesselId;
 assert.equal(before.progress,0);assert.equal(before.duration,180);assert.equal(selectedWaitBlocker(s,before,getView(s),api),'');
 const opening=structuredClone(s);waitableProjects(s);assert.deepEqual(s,opening);
 s.elapsed+=90;fleetTick(s,getView(s),90,api);const arrived=findWaitTarget(s,ref);
 assert.equal(pv.body.location,'ridge');assert.equal(dv.body.location,'ridge');assert.equal(waitTargetProgressed(before,arrived),true);
 assert.equal(selectedWaitBlocker(s,arrived,getView(s),api),'');
 s.elapsed+=.25;federationTick(s,getView(s),.25,api);
 assert.equal(r.status,'completed');assert.equal(r.paid.foundation,200);assert.equal(r.paid.delivered,80);assert.equal(findWaitTarget(s,ref),undefined);
 assert.equal(selectedWaitOutcome(s,before).completed,true);assert.equal(s.fleet.selectedVesselId,selected);
});

test('joint voyage withdrawal stays selectable through its paid physical return',()=>{
 const {s,r,pv,dv,ref}=jointVoyage();command(s,'federation-voyage-accept',{id:r.id});const undertaking=findWaitTarget(s,ref);
 s.elapsed+=2;fleetTick(s,getView(s),2,api);command(s,'federation-voyage-withdraw',{id:r.id});
 const returning=findWaitTarget(s,ref);assert.equal(returning.status,'returning');assert.equal(returning.duration,4);assert.match(selectedWaitTransition(undertaking,returning),/withdrawn/);
 assert.equal(selectedWaitBlocker(s,returning,getView(s),api),'');
 s.elapsed+=2;fleetTick(s,getView(s),2,api);const arrived=findWaitTarget(s,ref);assert.equal(waitTargetProgressed(returning,arrived),true);
 s.elapsed+=.25;federationTick(s,getView(s),.25,api);assert.equal(r.status,'cancelled');
 assert.equal(pv.body.location,'quarry');assert.equal(dv.body.location,'reservoir');assert.equal(selectedWaitOutcome(s,undertaking).completed,false);
 assert.equal(selectedWaitOutcome(s,returning).completed,true);assert.match(selectedWaitOutcome(s,returning).message,/vessels.*return.*cancelled/);
});

test('joint landing waits surface real cargo shortages and can resume after replenishment',()=>{
 const {s,r,pv,dv,d,ref}=jointVoyage();command(s,'federation-voyage-accept',{id:r.id});
 s.elapsed+=90;fleetTick(s,getView(s),90,api);pv.body.biomass=100;
 const stopped=findWaitTarget(s,ref);assert.match(selectedWaitBlocker(s,stopped,getView(s),api),/protected 80 reserve/);
 s.elapsed+=.25;federationTick(s,getView(s),.25,api);assert.equal(r.status,'landing');assert.equal(r.paid.foundation,200);assert.equal(r.paid.delivered,0);
 assert.equal(fleetAction(s,'fleet-unload',{actorId:d.id,vesselId:dv.id,amount:Math.max(80,site(s,'ridge').reserve)-site(s,'ridge').biomass,reserve:80},api).ok,true);
 pv.body.biomass=200;assert.equal(selectedWaitBlocker(s,findWaitTarget(s,ref),getView(s),api),'','a stale stored reason must not prevent resumption');
 s.elapsed+=.25;federationTick(s,getView(s),.25,api);assert.equal(r.status,'completed',r.reason);
});


test('loss of an unselected commanded vessel interrupts while a new completed hull does not',()=>{
 const {s,pv,dv}=jointVoyage(),before=importantWaitSnapshot(s);
 assert.notEqual(s.fleet.selectedVesselId,pv.id);loseVessel(s,pv,{});
 assert.match(importantWaitChange(before,importantWaitSnapshot(s)),new RegExp(`${pv.id}.*lost`));
 const snapshot=importantWaitSnapshot(s);loseVessel(s,dv,{});
 assert.equal(importantWaitChange(snapshot,importantWaitSnapshot(s)),'','unaccepted independent vessel work is not exposed');
 const own=command(s,'fleet-build',{role:'carrier',siteId:'quarry'}),building=importantWaitSnapshot(s);
 s.elapsed+=180;fleetTick(s,{fleetRates:{[own.jobId]:{rate:1}}},180,api);
 assert.equal(importantWaitChange(building,importantWaitSnapshot(s)),'','unrelated construction completion is routine');
});


test('engine waits cross funding into construction and report retained active service as complete',()=>{
 const {s,r,ref}=ground();command(s,'federation-accept',{id:r.id});const paid=s.stats.spent;
 s.paused=true;const initial=command(s,'wait-project',{id:ref,seconds:.5});
 assert.equal(initial.waiting,true,initial.message);assert.equal(r.status,'building');assert.equal(r.progress,.25);assert.equal(s.paused,true);assert.equal(s.stats.spent,paid);
 const remaining=r.duration-r.progress-.25;s.elapsed+=remaining;federationTick(s,getView(s),remaining,api);settleNarrative(s);
 const result=command(s,'wait-project',{id:ref,seconds:.25});
 assert.equal(result.completed,true,result.message);assert.equal(result.interrupted,false);assert.equal(r.status,'active');assert.equal(r.capital,160);assert.deepEqual(r.contributions.map(c=>c.consumed),[80,80]);
});

test('engine interrupts selected work for loss of a second, uninspected commanded hull',()=>{
 const s=ready(),first=command(s,'fleet-build',{role:'carrier',siteId:'quarry'});
 s.elapsed+=180;fleetTick(s,{fleetRates:{[first.jobId]:{rate:1}}},180,api);settleNarrative(s);
 const v=vesselById(s,first.vesselId);v.body.location='ridge';v.body.biomass=0;
 const job=command(s,'fleet-build',{role:'carrier',siteId:'quarry'}),elapsed=s.elapsed;
 const result=command(s,'wait-project',{id:`fleet:${job.jobId}`,seconds:1});
 assert.equal(result.interrupted,true,result.message);assert.match(result.message,new RegExp(`${v.id}.*lost`));assert.equal(s.elapsed,elapsed+.25);
});

test('returning contributions stop immediately when the actual refund source is no longer controlled',()=>{
 const {s,r,ref}=ground('aid');command(s,'federation-accept',{id:r.id});command(s,'federation-cancel',{id:r.id});
 site(s,'hollow').owned=false;
 assert.match(selectedWaitBlocker(s,findWaitTarget(s,ref),{federationFreight:[]}),/transport capacity/);
});

test('repaired joint arrivals resume despite historical blockage and finish through the engine',()=>{
 const {s,r,pv,dv,ref}=jointVoyage();command(s,'federation-voyage-accept',{id:r.id});
 // Interrupt the actual arrivals, then repair access before waiting again.
 site(s,'ridge').owner='cities';s.elapsed+=90;fleetTick(s,getView(s),90,api);
 assert.equal(pv.body.voyage.progress,90);assert.equal(dv.body.voyage.progress,90);
 assert.ok(s.fleet.history.some(h=>h.vesselId===dv.id&&h.kind==='blocked'));
 site(s,'ridge').owner=null;settleNarrative(s);
 assert.equal(selectedWaitBlocker(s,findWaitTarget(s,ref),getView(s),api),'');
 const result=command(s,'wait-project',{id:ref,seconds:.5});
 assert.equal(result.completed,true,result.message);assert.equal(result.interrupted,false);assert.equal(r.status,'completed');
 assert.equal(r.paid.delivered,80);assert.equal(r.paid.foundation,200);
});
