// Prepared native UI snapshots, not earned campaigns. Initial capital, bodies,
// civic permission and local observations are staged and explicitly labelled.
// Every user-visible transition is dispatched through the public act gateway.
import assert from 'node:assert/strict';
import {createGame,act,getView,restoreGame,DISCOVERIES} from '../../src/engine.js';
import {anatomy,site} from '../../tests/helpers/mobility-fixture.js';
import {newDaughter,createDaughterCompact,createAccessAgreement,createWaterServiceAgreement} from '../../src/governance.js';
import {createCampaignLegacy} from '../../src/campaign-legacy.js';
import {createCampaignRivals,campaignRivalsTick} from '../../src/campaign-rivals.js';
import {campaignResidentsTick} from '../../src/campaign-residents.js';
import {campaignStoriesPanel,availableCampaignSections} from '../../src/campaign-stories-ui.js';
import {visiblePlanningPlans} from '../../src/progressive-ui.js';
import {endingBody,endingLedger} from '../../src/epilogue.js';

export const CAMPAIGN_BROWSER_SCENARIOS=Object.freeze([
 'Prepared family address: read, put down, reopen and give actual local biomass; export/reload retains the letter',
 'Prepared independent daughter: offer one conserved reserve gift; the exact response cannot be paid twice after reload',
 'Prepared first hollow: fund one local way of living; export/reload preserves unfinished work without a free outcome',
 'Prepared resident petition: hear and authorize a real tissue-preservation policy; reload retains a promise, not fulfilled service',
 'Prepared water dispute: reconsider the branch, then relocate the real source with exact compensation; reload keeps operating proof pending',
 'Authentic published v0.20 completed life: migrate without invented campaign history; emotional ending and factual account remain accessible',
]);
export const CAMPAIGN_SYSTEMS=Object.freeze(['campaignLegacy','campaignRivals','campaignFrontiers','campaignResidents','campaignCrises']);
const copy=structuredClone;
export function campaignCommand(s,action,p={}){const r=act(s,action,p);assert.equal(r.ok,true,`${action}: ${r.message}`);return r;}
export function checkCampaignNative(s){
 s.paused=true;campaignCommand(s,'speed',{value:s.speed});
 const json=JSON.parse(JSON.stringify(s));assert.equal(json.version,21);
 assert.deepEqual(restoreGame(copy(json)),json,'Prepared campaign input must survive exact native restoration');return json;
}
function prepared(){
 const s=createGame();s.elapsed=1000;s.campaign.act=4;s.campaign.path='partnership';s.campaign.city.status='aided';s.discoveries=DISCOVERIES.map(d=>d.id);
 s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;s.story.nextAt=s.elapsed+1500;
 Object.assign(s.identity,{communication:60,unlockedAt:60,moment:'deferred'});
 site(s,'hollow').biomass=3000;anatomy(s,'hollow',{collector:2,cortex:2,senses:1,solar:2});
 return s;
}
function daughterFixture(independent=false){
 const s=prepared();Object.assign(site(s,'marsh'),{owned:true,discovered:true,owner:null,biomass:1000,reserve:80});anatomy(s,'marsh',{heart:1,collector:2,cortex:1,senses:1,solar:2});
 const d=newDaughter(s,'daughter-ui',site(s,'marsh'));s.campaign.daughters.push(d);createDaughterCompact(s,d);
 if(independent){campaignCommand(s,'daughter-independence',{id:d.id});s.campaignRivals=createCampaignRivals(s);s.elapsed+=30;campaignRivalsTick(s,getView(s,{includePlanning:false}),30,{note(){}});}
 else{s.campaignLegacy=createCampaignLegacy(s);s.elapsed+=31;}
 return checkCampaignNative(s);
}
function residentFixture(){
 const s=prepared();Object.assign(site(s,'metropolis'),{owned:true,discovered:true,biomass:3000,reserve:80,health:.7});anatomy(s,'metropolis',{heart:1,collector:3,cortex:2,solar:2});
 s.campaign.factions.cities.relation=60;s.campaign.factions.cities.biomass=3000;createAccessAgreement(s,'cities');
 // Two cadence-bound observations of actual damaged shelter establish a petition.
 // No elapsed simulation or independently earned council history is claimed.
 for(let n=0;n<2;n++){s.elapsed+=30;campaignResidentsTick(s,getView(s,{includePlanning:false}),30,{command:act});}
 return checkCampaignNative(s);
}
function crisisFixture(){
 const s=prepared();Object.assign(site(s,'quarry'),{owned:true,discovered:true,biomass:3000});anatomy(s,'quarry',{heart:1,collector:2,cortex:2,solar:2});
 site(s,'city').discovered=true;s.campaign.factions.cities.relation=70;s.campaign.factions.cities.biomass=3000;createAccessAgreement(s,'cities');createWaterServiceAgreement(s,'hollow');
 return checkCampaignNative(s);
}
export function prepareCampaignBrowserFixtures(){
 const frontiers=prepared();anatomy(frontiers,'hollow',{collector:1,cortex:1,senses:0,solar:0});frontiers.campaign.policies.feed='mixed';
 return {legacy:daughterFixture(),rivals:daughterFixture(true),frontiers:checkCampaignNative(frontiers),residents:residentFixture(),crises:crisisFixture()};
}
// Late planning is inspected only after its chapter/capability has been revealed.
// These paid-anatomy ledgers are explicitly prepared; no flight is claimed.
export function prepareCampaignPlanningFixtures(){
 const build=prepared();build.discoveries=['language'];
 const navigation=copy(build);Object.assign(site(navigation,'orbital'),{owned:true,discovered:true,biomass:3000});
 anatomy(navigation,'orbital',{heart:1,ark:1,cortex:2,solar:2});navigation.selectedSite='orbital';
 for(const [state,key]of [[build,'build:ark'],[navigation,'research:stellar_navigation']]){
  const v=getView(state);assert(visiblePlanningPlans(state,v).some(p=>p.key===key),`The prepared chapter reveals ${key}`);
  assert(v.planning.plans.find(p=>p.key==='build:carrier_gate').blocked,'Dependency inspection cannot grant a missing pattern');
 }
 return {build:checkCampaignNative(build),navigation:checkCampaignNative(navigation)};
}
export function verifyCampaignOutcome(section,before,after){
 assert.equal(after.elapsed,before.elapsed,'These focused UI actions do not run time');
 const home=s=>site(s,'hollow').biomass,own=s=>site(s,'marsh').biomass;
 if(section==='legacy'){
  assert.equal(after.campaignLegacy.records.length,1);assert.equal(after.campaignLegacy.records[0].choiceId,'endow');assert.equal(after.campaignLegacy.records[0].receipt.playerPaid,60);
  assert.equal(home(after),home(before)-60);assert.equal(own(after),own(before)+60);assert.equal(after.campaign.daughters[0].status,'entrusted');
 }
 if(section==='rivals'){
  const r=after.campaignRivals.lives.find(r=>r.actorId==='daughter-ui');assert.equal(r.responses.length,1);assert.equal(r.responses[0].action,'daughter-gift');
  assert.equal(home(after),home(before)-60);assert.equal(own(after),own(before)+60);assert.equal(after.campaign.daughters[0].status,'independent');
 }
 if(section==='frontiers'){
  const job=after.campaignFrontiers.jobs[0];assert(job);assert.equal(job.cost,24);assert.equal(job.progress,0);assert.equal(home(after),home(before)-24);
  assert.equal(after.campaignFrontiers.records.first_rooms.status,'building');assert.deepEqual(after.organs,before.organs);
 }
 if(section==='residents'){
  const a=after.campaignResidents.agreements[0];assert(a);assert.equal(a.status,'watching');assert.equal(a.choice,'trial');assert.equal(a.paidObserved,0);assert.equal(a.proof,0);
  assert.equal(after.lifePolitics.policies.preservation.targetId,'metropolis');assert.equal(after.lifePolitics.policies.preservation.choice,'tissue');assert.deepEqual(after.sites,before.sites);
 }
 if(section==='crises'){
  const arc=after.campaignCrises.arcs.find(t=>t.id==='water-source'),agreement=after.governance.agreements.find(a=>a.id===arc.evidenceId);
  assert.equal(arc.branch,'relocate');assert.equal(arc.status,'working');assert.equal(arc.serviceSeconds,0);assert.equal(arc.receipts.length,1);assert.equal(arc.receipts[0].paid,100);
  assert.equal(agreement.siteIds[0],arc.otherId);assert.equal(site(after,arc.otherId).biomass,site(before,arc.otherId).biomass-100);
  assert.equal(after.campaign.factions.cities.biomass,before.campaign.factions.cities.biomass+100);
 }
 assert.deepEqual(restoreGame(copy(after)),after);
}
export function verifyCampaignBrowserContracts(fixtures){
 for(const [section,original]of Object.entries(fixtures)){
  const s=copy(original),view=getView(s,{includePlanning:false}),html=campaignStoriesPanel(s,view,{},section);
  const available=availableCampaignSections(s,view);assert(available.some(([id])=>id===section),'The prepared situation is actually relevant');
  assert.equal((html.match(/aria-pressed="true"/g)||[]).length,available.length>1?1:0);assert.equal((html.match(/data-ui="campaign-section"/g)||[]).length,available.length>1?available.length:0);
  assert.deepEqual(s,original,'Panel rendering is pure');
  if(section==='legacy'){
   campaignCommand(s,'life-legacy-open',{daughterId:'daughter-ui'});assert.equal(s.event,null);campaignCommand(s,'life-legacy-close');assert.equal(s.campaignLegacy.records.length,0);
   campaignCommand(s,'life-legacy-open',{daughterId:'daughter-ui'});const p={id:s.campaignLegacy.selected.id,choiceId:'endow'};campaignCommand(s,'life-legacy-choice',p);assert.equal(act(s,'life-legacy-choice',p).ok,false);
  }
  if(section==='rivals'){
   const r=view.campaignRivals.lives.find(r=>r.actorId==='daughter-ui'),option=r.choices.find(c=>c.id==='support'),p={actorId:r.actorId,id:option.id,token:option.token};
   campaignCommand(s,'life-rivals-respond',p);assert.equal(act(s,'life-rivals-respond',p).ok,false);
  }
  if(section==='frontiers'){
   const p={id:'first_rooms',choiceId:'quiet_core'};campaignCommand(s,'life-frontier-commit',p);assert.equal(act(s,'life-frontier-commit',p).ok,false);
  }
  if(section==='residents'){
   const p={organizationId:'assembly',issueId:'work'};assert.equal(view.campaignResidents.organizations.find(o=>o.id==='assembly').issues.find(i=>i.id==='work').status,'petition');
   campaignCommand(s,'life-resident-hear',p);const n=s.campaignResidents.history.length;campaignCommand(s,'life-resident-hear',p);assert.equal(s.campaignResidents.history.length,n);
   campaignCommand(s,'life-resident-respond',{...p,choice:'trial'});assert.equal(act(s,'life-resident-respond',{...p,choice:'trial'}).ok,false);
  }
  if(section==='crises'){
   campaignCommand(s,'life-crisis-open',{id:'water-source'});campaignCommand(s,'life-crisis-branch',{id:'water-source',branch:'deepen'});campaignCommand(s,'life-crisis-reconsider',{id:'water-source'});
   assert.equal(s.projects.length,0);campaignCommand(s,'life-crisis-branch',{id:'water-source',branch:'relocate'});campaignCommand(s,'life-crisis-commit',{id:'water-source'});assert.equal(act(s,'life-crisis-commit',{id:'water-source'}).ok,false);
   assert.match(campaignStoriesPanel(s,getView(s,{includePlanning:false}),{},section),/role="status">Work or service is still underway: 0 seconds of service recorded/);
  }
  verifyCampaignOutcome(section,original,s);checkCampaignNative(s);
 }
 return {passed:true,preparedFixtures:true,browserChecksRun:false,campaignAcceptance:false,release:'0.21.0',saveVersion:21,scenarios:CAMPAIGN_BROWSER_SCENARIOS};
}
export function verifyPublishedCampaignMigration(raw,migrated=restoreGame(copy(raw))){
 assert.equal(raw.version,19,'The actual published v0.20 completed life uses schema 19');assert(raw.ending);assert.equal(migrated.version,21);
 for(const key of Object.keys(raw).filter(k=>k!=='version'))assert.deepEqual(migrated[key],raw[key],`Published completed life preserves ${key}`);
 assert.deepEqual(migrated.campaignLegacy.records,[]);assert.deepEqual(migrated.campaignRivals.lives,[]);assert.deepEqual(migrated.campaignFrontiers.jobs,[]);
 assert(Object.values(migrated.campaignFrontiers.records).every(r=>r.status==='uncommitted'&&r.choiceId===null&&r.upkeepPaid===0&&r.supportedSeconds===0));assert.deepEqual(migrated.campaignResidents.organizations,[]);assert.deepEqual(migrated.campaignResidents.agreements,[]);assert.deepEqual(migrated.campaignCrises.arcs,[]);
 assert(endingBody(migrated).length>100);assert(endingLedger(migrated).length>100);assert.deepEqual(restoreGame(copy(migrated)),migrated);
 return {passed:true,fromRelease:'0.20.0',fromSchema:19,toSchema:21,browserChecksRun:false,campaignAcceptance:false};
}
