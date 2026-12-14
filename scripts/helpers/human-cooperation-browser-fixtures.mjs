// Prepared native-boundary scenarios, not earned playthroughs or pacing evidence.
// Only starting geography/anatomy, access, treasuries and paid standing formations
// are prepared. Threats, refuge construction, admission, travel, aid and safeguards
// below run through public act/step. Never insert evidence or finished receipts.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,act,step,getView,restoreGame,ORGANS,CREATURES} from '../../src/engine.js';
import {createAccessAgreement} from '../../src/governance.js';
import {addGroup,launchOperation} from '../../src/forces.js';
import {paidGroup} from '../../tests/helpers/force-fixtures.js';
import {resolveSupplementalStory} from '../../tests/helpers/story-driver.js';
import {humanCoalitionAction,humanCoalitionsPanel,humanCoalitionOperationsPanel} from '../../src/human-coalitions-ui.js';

export const cooperationSite=(s,id)=>s.sites.find(t=>t.id===id);
export const cooperationPopulation=s=>s.sites.reduce((n,t)=>n+t.population,0)+(s.institutions.passengerManifests||[]).filter(m=>m.status==='travelling').reduce((n,m)=>n+m.count,0);
export function cooperationCommand(s,action,payload={}){
  const result=act(s,action,payload);assert(result.ok,`${action}: ${result.message||result.reason}`);return result;
}
// These treaties are explicitly prepared access, not a newly earned grant.
function preparedAccess(s,actorId){const civic=s.civicPowers;delete s.civicPowers;createAccessAgreement(s,actorId);s.civicPowers=civic;}
export function preparedHumanCooperation({depletedActor=null,standingGuard=false}={}){
  const s=createGame('hollow',{initializeMicrobial:false});
  s.campaign.act=4;s.campaign.policies.authority='rule';s.flags.encounter=true;
  s.event=null;s.lifeStory.pending=null;s.trust=100;
  s.discoveries.push(...['rooting','language','sovereignty','defense'].filter(id=>!s.discoveries.includes(id)));
  for(const id of ['hollow','plateau','uplands','southern']){
    const t=cooperationSite(s,id);Object.assign(t,{owned:true,discovered:true,biomass:10000,reserve:100});
    for(const [id,n]of Object.entries({heart:1,collector:4,cortex:3,senses:1,conduit:1})){
      t.organs[id]=n;t.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));
    }
  }
  for(const t of s.sites)if(t.act<5)t.discovered=true;
  for(const f of Object.values(s.campaign.factions)){f.biomass=30000;f.relation=70;}
  preparedAccess(s,'directorate');preparedAccess(s,'renewal');
  const capital=CREATURES.find(d=>d.id==='warden').cost;
  for(const [actorId,siteId]of [['cities','coast'],['renewal','floodplain'],['combine','foundry'],['directorate','plateau']])for(let i=0;i<8;i++){
    const bank=s.campaign.factions[actorId];bank.biomass-=capital+10;bank.spent+=capital+10;
    addGroup(s,{actorId,formId:'warden',siteId,capital:[capital],biomass:10,readiness:1});
  }
  if(standingGuard){
    const groups=s.forces.groups.filter(g=>g.actorId==='renewal'&&g.location.siteId==='floodplain');
    const before=s.campaign.factions.renewal.biomass;
    const result=launchOperation(s,{actorId:'renewal',kind:'defend',sourceId:'floodplain',siteId:'floodplain',groupIds:groups.map(g=>g.id),support:100});
    assert(result.ok,result.message);assert.equal(before-s.campaign.factions.renewal.biomass,100);
  }
  if(depletedActor)s.campaign.factions[depletedActor].biomass=0;
  s.selectedSite='plateau';cooperationCommand(s,'speed',{value:1});
  assert.equal(s.earthCensusProfile,'earth-2040-v030');
  assert.equal(cooperationSite(s,'foundry').population,5000000);
  assert.equal(cooperationSite(s,'floodplain').population,4200000);
  assert.equal(s.humanCoalitions.coalitions.length,0);assert.equal(s.humanAgendas.evidence.length,0);
  assert.deepEqual(restoreGame(structuredClone(s)),s,'Prepared input must be a current, exact valid save.');
  return s;
}
export function witnessPaidThreat(s,{sourceId='plateau',siteId='foundry'}={}){
  const initial=s.humanAgendas.evidence.length,source=cooperationSite(s,sourceId);
  const g=paidGroup(s,'warden',sourceId,{fundingSiteId:sourceId,biomass:10});
  const reserve=source.biomass;
  const result=cooperationCommand(s,'operation',{kind:'secure',sourceId,siteId,groupIds:[g.id],support:100});
  const operation=s.forces.operations.find(o=>o.id===result.operationId);
  assert.equal(source.biomass,reserve-100,'The public threat commits actual located supply.');
  assert.equal(operation.initialCapital,CREATURES.find(d=>d.id==='warden').cost);
  const evidence=s.humanAgendas.evidence.slice(initial).filter(e=>e.source.system==='operation'&&e.source.id===operation.id);
  assert(evidence.length>=2,'At least two actual local institutions witness the new paid deployment.');
  assert(evidence.every(e=>e.kind==='military-threat'&&e.people===0&&e.siteId===siteId));
  cooperationCommand(s,'operation-withdraw',{id:operation.id});
  assert.equal(operation.status,'withdrawn');
  return {operationId:operation.id,evidenceIds:evidence.map(e=>e.id),sourceId,siteId};
}
function resolveMoments(s){
  resolveSupplementalStory(s);
  if(s.earthPressureStory?.pending)cooperationCommand(s,'earth-pressure-story-defer');
  if(s.event){
    const ids=[...new Set(['listen','wait','bargain','stand','consider','continue',...s.event.choices.map(c=>c.id)])];
    let result;for(const id of ids){if(!s.event.choices.some(c=>c.id===id))continue;result=act(s,'choice',{id});if(result.ok)break;}
    assert(result?.ok,`Resolve ${s.event?.id||'moment'}: ${result?.message}`);
  }
  if(s.paused)cooperationCommand(s,'pause');
}
export function advanceHumanCooperation(s,seconds,{until=null}={}){
  const end=s.elapsed+seconds;
  while(s.elapsed<end&&!until?.(s)){
    resolveMoments(s);const before=s.elapsed;step(s,.25);
    assert(!s.ending,'The focused cooperation scenario must remain alive.');
    assert(s.elapsed>before||s.event||s.lifeStory?.pending||s.earthPressureStory?.pending,'Public simulation cannot silently stall.');
  }
  resolveMoments(s);return s;
}
export function cooperationSnapshot(s){
  const raw=JSON.parse(JSON.stringify(s));assert.deepEqual(restoreGame(structuredClone(raw)),raw,'Current native cooperation must restore exactly.');
  const before=structuredClone(raw);getView(raw,{includePlanning:false});assert.deepEqual(raw,before,'Public projection must not mutate native owners.');
  return raw;
}
export function prepareLandCooperation(){
  const s=preparedHumanCooperation(),population=cooperationPopulation(s);
  const player=cooperationSite(s,'plateau').biomass,civic=s.campaign.factions.directorate.biomass;
  cooperationCommand(s,'institution-sponsor',{id:'protected_refuge',siteId:'plateau'});
  const refuge=s.institutions.projects.find(p=>p.siteId==='plateau'&&p.kind==='protected_refuge');
  assert.equal(refuge.status,'building');assert.equal(player-cooperationSite(s,'plateau').biomass,refuge.paid.player);
  assert.equal(civic-s.campaign.factions.directorate.biomass,refuge.paid.institution);
  const sourceProof=witnessPaidThreat(s);
  advanceHumanCooperation(s,170,{until:x=>x.humanCoalitions.admissions.some(a=>a.sourceId==='foundry'&&a.targetId==='plateau')});
  const admission=s.humanCoalitions.admissions.find(a=>a.sourceId==='foundry'&&a.targetId==='plateau');
  assert(admission,'An active paid refuge must receive an autonomously signed admission.');
  advanceHumanCooperation(s,.25);assert.equal(refuge.status,'active');assert(refuge.upkeepPaid>0);assert.equal(admission.receivingActorId,'directorate');
  return {state:s,sourceProof,population,admissionId:admission.id,refugeId:refuge.id};
}
export function prepareSeaCooperation({standingGuard=false}={}){
  const s=preparedHumanCooperation({standingGuard}),population=cooperationPopulation(s);
  const startingGuard=s.forces.operations.find(o=>o.actorId==='renewal'&&o.sourceId==='floodplain');
  const startingGroups=startingGuard?structuredClone(s.forces.groups.filter(g=>startingGuard.groupIds.includes(g.id))):[];
  const sourceProof=witnessPaidThreat(s,{sourceId:'uplands',siteId:'coast'});
  advanceHumanCooperation(s,700,{until:x=>x.humanCoalitionLogistics.shipments.some(j=>j.kind==='passengers'&&j.status==='travelling')});
  const j=s.humanCoalitionLogistics.shipments.find(j=>j.kind==='passengers');
  assert(j,'The coalition must launch an actual paid passenger charter.');assert.equal(j.mode,'sea');
  assert.equal(j.sourceId,'coast');assert.equal(j.targetId,'floodplain');assert(j.passengers>0&&j.cost>0&&j.charterSpent>0);
  assert.equal(cooperationPopulation(s),population,'People aboard remain in the global native census.');
  return {state:s,sourceProof,population,shipmentId:j.id,manifestId:j.manifestId,admissionId:j.admissionId,startingGuardId:startingGuard?.id,startingGroups};
}
export function prepareHinterlandCooperation(){
  const s=preparedHumanCooperation({depletedActor:'combine'}),population=cooperationPopulation(s);
  const reserves=Object.fromEntries(Object.entries(s.hungerDomains.domains).map(([id,d])=>[id,d.civicReserve]));
  const sourceProof=witnessPaidThreat(s);
  advanceHumanCooperation(s,120,{until:x=>x.humanCoalitionLogistics.shipments.some(j=>j.fundingKind==='hinterland'&&j.status==='travelling')});
  const j=s.humanCoalitionLogistics.shipments.find(j=>j.fundingKind==='hinterland');
  assert(j,'Low independent civic funds must summon a bounded, actually debited hinterland package.');
  assert(s.hungerDomains.domains[j.fundingDomainId].civicReserve<reserves[j.fundingDomainId]);
  assert.equal(j.delivered,0);assert.equal(j.cargo,j.initialCargo);assert.equal(j.cost,j.initialCargo+j.charterSpent);
  return {state:s,sourceProof,population,shipmentId:j.id,fundingId:j.fundingId,fundingDomainId:j.fundingDomainId};
}
const fingerprint=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
function browserSnapshot(s){if(!s.paused)cooperationCommand(s,'pause');return cooperationSnapshot(s);}
export function expectedHumanCooperationOutcome(fixture){
  const s=structuredClone(fixture.state),before=s.humanAgendas.contracts.length;
  const site=cooperationSite(s,fixture.payload.siteId),actor=s.campaign.factions[fixture.payload.actorId],player=site.biomass,civic=actor.biomass;
  cooperationCommand(s,fixture.action,structuredClone(fixture.payload));
  assert.equal(s.humanAgendas.contracts.length,before+1);assert.equal(player-site.biomass,45);assert.equal(civic-actor.biomass,18);
  assert.equal(s.elapsed,fixture.state.elapsed);return cooperationSnapshot(s);
}
export function prepareHumanCooperationBrowserFixtures(){
  const land=prepareLandCooperation();land.state.selectedSite='plateau';
  const state=browserSnapshot(land.state),view=getView(state,{includePlanning:false}),choice=view.humanCoalitions.actions.find(a=>a.ok&&a.siteId==='plateau');
  assert(choice,'A real paid safeguard choice must be visible and enabled.');
  assert.match(humanCoalitionsPanel(state,view),/data-action="life-coalition-safeguard"/);
  assert.doesNotMatch(humanCoalitionAction(choice),/ disabled aria-disabled/);
  const safeguard={state,tab:'relations',panelLabel:'Human survival agreements',action:choice.action,payload:structuredClone(choice.payload),playerCost:45,civicCost:18,sourceProof:land.sourceProof,preparedFixture:true,fullCampaign:false,checkpointSha256:fingerprint(state)};
  const expected=expectedHumanCooperationOutcome(safeguard);safeguard.expectedContractId=expected.humanAgendas.contracts.at(-1).id;
  const sea=prepareSeaCooperation();sea.state.selectedSite='coast';
  const inTransit=browserSnapshot(sea.state),j=inTransit.humanCoalitionLogistics.shipments.find(j=>j.id===sea.shipmentId),projection=getView(inTransit,{includePlanning:false});
  assert(projection.humanCoalitionLogistics.some(row=>row.id===j.id&&row.status==='travelling'));
  assert.match(humanCoalitionOperationsPanel(inTransit,projection),/No completed arrival is recorded/);
  const seaInTransit={state:inTransit,tab:'operations',panelLabel:'Human aid and refuge movements',shipmentId:j.id,manifestId:j.manifestId,admissionId:j.admissionId,sourceProof:sea.sourceProof,preparedFixture:true,fullCampaign:false,checkpointSha256:fingerprint(inTransit)};
  cooperationCommand(sea.state,'pause');advanceHumanCooperation(sea.state,j.duration+1,{until:s=>s.humanCoalitionLogistics.shipments.find(x=>x.id===j.id).status==='arrived'});
  assert.equal(sea.state.humanCoalitionLogistics.shipments.find(x=>x.id===j.id).status,'arrived');
  const arrived=browserSnapshot(sea.state),arrivedView=getView(arrived,{includePlanning:false});
  assert(arrivedView.humanCoalitions.agreements.some(a=>a.id===j.admissionId&&a.arrivedPopulation===j.passengers));
  assert.match(humanCoalitionOperationsPanel(arrived,arrivedView),/people actually arrived/);
  return {safeguard,seaInTransit,seaArrived:{...seaInTransit,state:arrived,checkpointSha256:fingerprint(arrived)}};
}

// Resolve the existing paid passenger journey, not a stale ordinal aid-shipment
// label. This changes only harness metadata, never the cached native state.
export function seaPassengerBrowserFixture(fixture,{arrived=false}={}){
 const status=arrived?'arrived':'travelling';
 const candidates=fixture.state.humanCoalitionLogistics.shipments.filter(j=>j.kind==='passengers'&&j.mode==='sea'&&j.status===status&&j.passengers>0&&j.manifestId&&j.admissionId);
 assert.equal(candidates.length,1,`Exactly one cached ${status} sea passenger journey`);
 const j=candidates[0],manifest=fixture.state.institutions.passengerManifests.find(m=>m.id===j.manifestId);
 assert(manifest);assert.equal(manifest.status,j.status);assert.equal(manifest.count,j.passengers);
 assert(fixture.state.humanCoalitions.admissions.some(a=>a.id===j.admissionId));
 return {...fixture,shipmentId:j.id,manifestId:j.manifestId,admissionId:j.admissionId};
}
