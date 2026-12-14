import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,restoreGame} from '../src/engine.js';
import {anatomy} from './helpers/mobility-fixture.js';
import {resolveSupplementalStory} from './helpers/story-driver.js';
import {createAccessAgreement} from '../src/governance.js';
const at=(s,id='hollow')=>s.sites.find(x=>x.id===id);
const command=(s,a,p={})=>{const r=act(s,a,p);assert.equal(r.ok,true,r.message);return r;};
function quiet(phase=2){const s=createGame();s.campaign.act=phase;s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;if(phase>=3){s.campaign.path='partnership';s.campaign.city.status='aided';}return s;}
function nextUntil(s,predicate,limit=80){let result;for(let i=0;i<limit&&!predicate();i++){
 // Supplemental personal moments use their public defer action before the next milestone.
 if(!resolveSupplementalStory(s)&&s.event)command(s,'choice',{id:s.event.choices.find(c=>['continue','listen','consider','wait'].includes(c.id))?.id||s.event.choices[0].id});
 if(predicate())break;
 const before=s.elapsed;result=command(s,'next');assert.ok(s.elapsed-before<=300.000001);
 }assert.ok(predicate(),'bounded next-event sequence must reach its milestone');return result;}

test('advance waits for a paid completion rather than fractional work and preserves pause/save',()=>{
 const s=quiet(1);command(s,'feed');command(s,'feed');command(s,'build',{id:'feeder'});const p=s.projects[0],paid=s.stats.spent;s.paused=true;
 const result=command(s,'next');assert.equal(s.projects.length,0);assert.equal(s.elapsed,p.duration);assert.equal(s.stats.spent,paid);assert.equal(s.paused,true);assert.match(result.message,/Feeding tendrils.*finishing/i);assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('advance stops at each actual regional packing, transit and installation boundary',()=>{
 const s=quiet();s.discoveries.push('rooting','mobility');at(s).biomass=1000;Object.assign(at(s,'marsh'),{owned:true,discovered:true,biomass:500});anatomy(s,'hollow',{collector:2,cortex:2});
 command(s,'regional-mobility-start',{organId:'collector',sourceId:'hollow',targetId:'marsh'});const j=s.regionalMobility.jobs[0];
 const packed=command(s,'next');assert.match(packed.message,/relocation.*transit/);assert.equal(j.progress,j.packDuration);assert.ok(s.elapsed>1);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const arrived=command(s,'next');assert.match(arrived.message,/relocation.*installing/);assert.equal(j.progress,j.packDuration+j.travelDuration);assert.equal(at(s,'marsh').organs.collector,0);
 const installed=command(s,'next');assert.match(installed.message,/relocation.*arriving/);assert.equal(s.regionalMobility.jobs.length,0);assert.equal(at(s,'marsh').organs.collector,1);assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('advance notices an institutional paid completion without waiting another five minutes',()=>{
 const s=quiet(3),place=at(s,'metropolis');Object.assign(place,{owned:true,discovered:true});s.selectedSite=place.id;s.campaign.factions.cities.relation=40;createAccessAgreement(s,'cities');
 for(let i=0;i<40;i++)command(s,'feed',{siteId:place.id});
 const start=command(s,'institution-sponsor',{id:'civic_utilities',siteId:place.id});const p=s.institutions.projects.find(p=>p.id===start.projectId);
 assert.ok(p);const result=nextUntil(s,()=>p.status!=='building');assert.equal(p.status,'active');assert.match(result.message,/institutional/);assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('advance stops at a new compact warning and then its actual breach, not every arrears tick',()=>{
 const s=quiet(5);s.discoveries.push('lineage_memory');s.late.mother.stage='demands';Object.assign(at(s,'pelagos'),{owned:true,discovered:true,biomass:4000});anatomy(s,'pelagos',{heart:1,solar:1,cortex:1});s.selectedSite='pelagos';
 command(s,'mother-pay');command(s,'mother-parley',{kind:'provision'});nextUntil(s,()=>!!s.lineage.compact);const c=s.lineage.compact;
 const warning=nextUntil(s,()=>c.arrears>0);assert.match(warning.message,/warning|compact/);assert.ok(c.arrears<=.25);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const before=s.elapsed,breach=nextUntil(s,()=>c.status==='breached');assert.ok(s.elapsed-before>1);assert.match(breach.message,/warning|compact/);assert.equal(c.arrears,120);assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('advance notices an emergency manifest starting and preserves its paid reservation',async()=>{
 const {paidGroup}=await import('./helpers/force-fixtures.js');const {addGroup,launchOperation}=await import('../src/forces.js');
 const s=quiet(3);s.discoveries.push('rooting','mobility');
 for(const id of ['hollow','marsh']){Object.assign(at(s,id),{owned:true,discovered:true,biomass:3000});anatomy(s,id,{collector:2,cortex:2});}anatomy(s,'marsh',{heart:1,feeder:1});
 const guard=paidGroup(s,'warden','marsh',{fundingSiteId:'marsh',count:3,biomass:10});
 paidGroup(s,'scout','marsh',{fundingSiteId:'marsh',biomass:5});
 Object.assign(at(s,'reservoir'),{owner:'directorate',industry:10});const bank=s.campaign.factions.directorate;bank.knownSites.push('marsh');bank.biomass-=70;bank.spent+=70;
 const enemy=addGroup(s,{actorId:'directorate',formId:'warden',capital:[70],siteId:'reservoir',readiness:.6});
 const launched=launchOperation(s,{actorId:'directorate',kind:'secure',sourceId:'reservoir',siteId:'marsh',groupIds:[enemy.id],support:100});assert.equal(launched.ok,true,launched.message);
 command(s,'strategic-withdrawal',{sourceId:'marsh',targetId:'hollow',manifest:['feeder'],reserve:20,rearGuardIds:[guard.id],confirm:true});
 const j=s.strategicOperations.jobs[0];assert.equal(j.emergency,true);const result=nextUntil(s,()=>j.manifest[0].status==='moving');
 assert.match(result.message,/relocation|emergency|withdrawal/);assert.ok(s.elapsed<j.prepareDuration);assert.equal(guard.location.siteId,'marsh');assert.equal(j.manifest[0].capital,18);assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('advance stops when an accepted civic terms commitment actually finishes',()=>{
 const s=quiet(3),place=at(s,'coast');Object.assign(place,{owned:true,discovered:true,biomass:600});s.selectedSite=place.id;s.campaign.factions.cities.relation=60;createAccessAgreement(s,'cities');anatomy(s,'hollow',{cortex:2,collector:2});
 const proposal=command(s,'dominion-terms',{siteId:place.id,terms:{service:'steady',extraction:15,autonomy:'independent'}});command(s,'dominion-accept',{id:proposal.offerId});const offer=s.dominion.offers.find(o=>o.id===proposal.offerId);
 const result=nextUntil(s,()=>offer.status==='completed');assert.match(result.message,/terms|counteroffer/);assert.equal(s.dominion.regions[place.id].extraction,15);assert.deepEqual(restoreGame(structuredClone(s)),s);
});
