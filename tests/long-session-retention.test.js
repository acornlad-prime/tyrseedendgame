/** Authored threshold states, not earned campaign progress. Archive bytes are
 * untouched. These checks exercise exact caps without replaying whole lives. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { createFeedingFronts,compactFeedingFronts,restoreFeedingFronts,feedingFrontsAction } from '../src/feeding-fronts.js';
import { compactPlanetaryResponseNetwork,planetaryResponseNetworkTick as tick,planetaryResponseNetworkAction as action,planetaryResponsePlanPreference as preference,restorePlanetaryResponseNetwork as restore,validatePlanetaryResponseNetworkReceipts as validate } from '../src/planetary-response-network.js';
import { responseFixture as fixture,responseApi as api,responseEvidence as event,responseStep as step,responseFund as fund,responsePermission as permission } from './helpers/planetary-response-checkpoint.js';
const must=x=>assert.equal(x?.ok,true,x?.reason||x?.message);
const terminalFront=(id)=>({id:`feeding-front-${id}`,siteId:'hollow',receiverId:'hollow',plan:'managed',organId:'conduit',maxCost:50,goal:50,ownerAtStart:null,receiverOwnerAtStart:null,nativeJobId:null,harvestStart:0,startedAt:0,status:'cancelled',paused:false,processedAt:null,delivered:0,deliveryTicks:0,lastDeliveryAt:null,growthProjectId:null,growthCost:0,growthStartedAt:null,completedAt:null,endedAt:0,reason:'Authored terminal boundary fixture'});
test('legacy128 front history migrates losslessly, preserves active identity, admits front129 and rejects forged gaps',()=>{
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.discoveries.push('rooting');s.elapsed=1;
 const m={version:1,serial:128,lastTickAt:0,plans:Array.from({length:128},(_,i)=>terminalFront(i+1))};m.plans[0].status='processing';m.plans[0].endedAt=null;
 s.feedingFronts=restoreFeedingFronts(m,s);const bad=structuredClone(m);bad.plans[1].id='feeding-front-400';assert.throws(()=>restoreFeedingFronts(bad,s));
 const before=structuredClone({sites:s.sites,stats:s.stats}),active=structuredClone(m.plans[0]);compactFeedingFronts(s);
 assert.equal(s.feedingFronts.version,2);assert.equal(s.feedingFronts.plans.length,33);assert.equal(s.feedingFronts.archive.count,95);assert.equal(s.feedingFronts.archive.cancelled,95);assert.deepEqual(s.feedingFronts.plans[0],active);assert.deepEqual({sites:s.sites,stats:s.stats},before);assert.deepEqual(restoreFeedingFronts(s.feedingFronts,s),s.feedingFronts);
 must(feedingFrontsAction(s,'feeding-front-cancel',{id:active.id},{}));
 const t=s.sites.find(t=>t.id==='hollow');t.organs.feeder=1;t.organCosts.feeder=[1];s.livingPlanet.regions.hollow.policy='balanced';
 const a={bodyPlanOrganQuote:()=>({cost:50,disabledReason:''}),home:()=>t};
 must(feedingFrontsAction(s,'feeding-front-start',{siteId:'hollow',receiverId:'hollow',plan:'managed',organId:'conduit',confirm:true},a));assert.equal(s.feedingFronts.plans.at(-1).id,'feeding-front-129');assert.deepEqual(restoreFeedingFronts(s.feedingFronts,s),s.feedingFronts);
 for(const edit of [x=>x.archive.count++,x=>x.serial++,x=>x.plans[1].id=x.plans[0].id,x=>x.archive.cancelled=-1]){const x=structuredClone(s.feedingFronts);edit(x);assert.throws(()=>restoreFeedingFronts(x,s));}
});
test('full256 stale report register releases capacity with monotonic IDs and cannot regenerate stale observations',()=>{
 const s=fixture();for(let i=0;i<256;i++)event(s);step(s,30);assert.equal(s.planetaryResponseNetwork.reports.length,256);const old=structuredClone(s.planetaryResponseNetwork);assert(validate(s));
 s.elapsed+=181;compactPlanetaryResponseNetwork(s);assert.equal(s.planetaryResponseNetwork.reports.length,0);assert.equal(s.planetaryResponseNetwork.archive.reports,256);assert.equal(s.planetaryResponseNetwork.serial,256);assert(validate(s));
 s.elapsed++;tick(s,{},1,api);assert.equal(s.planetaryResponseNetwork.reports.length,0);event(s);s.elapsed+=30;tick(s,{},1,api);assert.equal(s.planetaryResponseNetwork.reports.length,1);assert.equal(s.planetaryResponseNetwork.reports[0].id,'response-257');assert(validate(s));
 const malformed=structuredClone(s.planetaryResponseNetwork);malformed.archive.reports--;assert.throws(()=>restore(malformed,s));assert.equal(old.reports.length,256);
});
test('transit reserves report capacity and compaction preserves the paid provenance chain through stale arrival',()=>{
 const s=fixture();const e=event(s);step(s,30);permission(s);must(fund(s,e,'inspect'));step(s,60);const r=s.planetaryResponseNetwork.reports[0];
 must(action(s,'planetary-response-share',{actorId:'cities',reportId:r.id,sourceId:'coast',targetId:'foundry',targetActorId:'combine'},api));
 for(let i=0;i<255;i++)event(s);s.elapsed+=1;s.planetaryResponseNetwork.nextReviewAt=s.elapsed;tick(s,{},1,api);assert.equal(s.planetaryResponseNetwork.reports.length,255);assert.equal(s.planetaryResponseNetwork.commitments.at(-1).status,'active');
 s.elapsed+=200;compactPlanetaryResponseNetwork(s);assert(s.planetaryResponseNetwork.reports.some(x=>x.id===r.id));tick(s,{},1,api);
 const c=s.planetaryResponseNetwork.commitments.find(x=>x.kind==='share');assert.equal(c.status,'completed');const child=s.planetaryResponseNetwork.reports.find(x=>x.viaId===c.id);assert(child);assert.equal(child.parentId,r.id);assert(validate(s));
});
test('unaffordable and capacity-full response work releases ordinary planning, while paid active work stays reserved',()=>{
 const s=fixture(),e=event(s);step(s,30);s.campaign.factions.cities.biomass=0;assert.equal(preference(s,'cities',api),null);
 s.campaign.factions.cities.biomass=1000;assert.deepEqual(preference(s,'cities',api),{kinds:[]});must(fund(s,e,'inspect'));s.campaign.factions.cities.biomass=0;assert.deepEqual(preference(s,'cities',api),{kinds:[]});
 const m=s.planetaryResponseNetwork;m.commitments=Array.from({length:128},()=>({...m.commitments[0],status:'completed'}));assert.equal(preference(s,'cities',api),null);
});
test('128 terminal commitments compact to bounded receipts without losing costs or reopening old investigations',()=>{
 const s=fixture(),e=event(s);step(s,30);must(fund(s,e,'inspect'));step(s,60);const m=s.planetaryResponseNetwork,r=m.reports[0],c=m.commitments[0],p=s.humanAgendas.plans[0];
 m.reports=[];m.commitments=[];s.humanAgendas.evidence=[];s.humanAgendas.plans=[];
 for(let i=0;i<128;i++){const evidenceId=`human-${i*2+1}`,nativeId=`human-${i*2+2}`;s.humanAgendas.evidence.push({...structuredClone(e),id:evidenceId});s.humanAgendas.plans.push({...structuredClone(p),id:nativeId,evidenceId});m.reports.push({...r,id:`response-${i*2+1}`,evidenceId});m.commitments.push({...c,id:`response-${i*2+2}`,nativeId});}
 m.serial=256;s.humanAgendas.serial=256;s.elapsed+=181;assert(validate(s));const money=structuredClone(s.campaign.factions),population=s.sites.map(t=>t.population);
 compactPlanetaryResponseNetwork(s);assert.equal(m.commitments.length,32);assert.equal(m.archive.commitments,96);assert.equal(m.archive.spent,96*c.cost);assert.equal(m.reports.length,32);assert(validate(s));assert.deepEqual(s.campaign.factions,money);assert.deepEqual(s.sites.map(t=>t.population),population);
 // Even after the network detail retires, the native owner still rejects paying
 // a second investigation for the same exact evidence.
 assert.equal(api.humanAgendaPlanQuote(s,{actorId:e.actorId,siteId:e.siteId,evidenceId:e.id,kind:'inspect'}).ok,false);
 const next=event(s);s.elapsed+=30;tick(s,{},1,api);must(fund(s,next,'inspect'));assert.equal(m.commitments.at(-1).id,'response-258');assert(validate(s));
 const reloaded=structuredClone(s);reloaded.planetaryResponseNetwork=restore(m,reloaded);compactPlanetaryResponseNetwork(reloaded);compactPlanetaryResponseNetwork(s);assert.deepEqual(reloaded.planetaryResponseNetwork,s.planetaryResponseNetwork);
});
test('32 freight links retire only finished pairs, keeping paid live work and releasing old project pins',()=>{
 const s=fixture();must(api.institutionResidentProject(s,'cities','civic_utilities','coast'));must(api.institutionResidentProject(s,'directorate','protected_refuge','plateau'));
 const [a,b]=s.institutions.projects,m=s.planetaryResponseNetwork;s.institutions.projects=[];m.links=[];m.serial=32;s.elapsed=1000;
 for(let i=0;i<32;i++){const first={...structuredClone(a),id:`authored-project-${i*2+1}`,status:i===0?'building':'active'},second={...structuredClone(b),id:`authored-project-${i*2+2}`,status:'active'};s.institutions.projects.push(first,second);m.links.push({id:`response-${i+1}`,actorId:'combine',sourceId:'foundry',projectId:first.id,otherProjectId:second.id,cost:12,startedAt:0});}
 assert(validate(s));const before=structuredClone(s.institutions.projects),bank=structuredClone(s.campaign.factions);compactPlanetaryResponseNetwork(s);
 assert.equal(m.links.length,9);assert.equal(m.archive.links,23);assert.equal(m.archive.spent,23*12);assert(m.links.some(l=>l.id==='response-1'));assert(!m.links.some(l=>l.id==='response-2'));assert.deepEqual(s.institutions.projects,before);assert.deepEqual(s.campaign.factions,bank);assert(validate(s));
});
