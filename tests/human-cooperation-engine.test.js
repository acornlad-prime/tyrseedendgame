import test from 'node:test';
import assert from 'node:assert/strict';
import {getView,restoreGame} from '../src/engine.js';
import {humanCoalitionStandingGuardQuote} from '../src/forces.js';
import {wireHumanCooperationApi} from '../src/human-cooperation.js';
import {cooperationSite,cooperationPopulation,cooperationSnapshot,advanceHumanCooperation,prepareLandCooperation,prepareSeaCooperation,prepareHinterlandCooperation,expectedHumanCooperationOutcome} from '../scripts/helpers/human-cooperation-browser-fixtures.mjs';

// Prepared mechanics acceptance only. These are not the three earned campaign
// paths, and none of their evidence, admissions or terminal receipts is injected.
test('public witnessed threat funds a native cross-authority land refuge and exact resident arrival',()=>{
  const f=prepareLandCooperation(),s=f.state;
  const view=getView(s,{includePlanning:false}),choice=view.humanCoalitions.actions.find(a=>a.ok&&a.siteId==='plateau');
  assert(choice,'The real safeguard command and cost quote are exposed.');
  expectedHumanCooperationOutcome({state:cooperationSnapshot(s),action:choice.action,payload:choice.payload});
  advanceHumanCooperation(s,330,{until:x=>x.humanCoalitions.admissions.find(a=>a.id===f.admissionId).moved>0});
  const admission=s.humanCoalitions.admissions.find(a=>a.id===f.admissionId);
  assert(admission.moved>0,'A signed funded land admission must make actual native progress.');
  const plan=s.humanAgendas.plans.find(p=>p.id===admission.nativeId);
  assert(plan&&plan.cost>0&&plan.status==='preparing');assert.equal(admission.moved,plan.movedPopulation);
  assert.equal(admission.paid,admission.moved*admission.feePerPerson);assert.equal(cooperationPopulation(s),f.population);
  cooperationSnapshot(s);
  advanceHumanCooperation(s,plan.duration+1,{until:x=>x.humanAgendas.plans.find(p=>p.id===plan.id).status==='completed'});
  assert.equal(plan.status,'completed');assert.equal(admission.moved,plan.plannedPopulation);assert.equal(cooperationPopulation(s),f.population);
  assert(s.settlements.cohorts.some(c=>c.siteId==='plateau'&&c.civicId==='combine'));
  const saved=cooperationSnapshot(s),forged=structuredClone(saved);forged.humanCoalitions.admissions.find(a=>a.id===admission.id).moved++;
  assert.throws(()=>restoreGame(forged));assert.equal(cooperationSite(s,'plateau').owner,'directorate');assert.equal(cooperationSite(s,'foundry').owner,'combine');
});

test('public fresh-profile sea response preserves the actual passenger census across exact travelling and arrived saves',()=>{
  const f=prepareSeaCooperation({standingGuard:true}),s=f.state,j=s.humanCoalitionLogistics.shipments.find(j=>j.id===f.shipmentId);
  const manifest=s.institutions.passengerManifests.find(m=>m.id===j.manifestId),admission=s.humanCoalitions.admissions.find(a=>a.id===j.admissionId);
  assert.equal(manifest.status,'travelling');assert.equal(manifest.count,j.passengers);assert.equal(admission.moved,j.passengers);assert.equal(admission.paid,j.passengers*admission.feePerPerson);
  assert.equal(getView(s,{includePlanning:false}).humanCoalitions.agreements.find(a=>a.id===admission.id).arrivedPopulation,0);
  const protection=s.forces.operations.find(o=>o.coalitionId&&o.actorId==='renewal'&&o.hostActorId==='cities'&&o.sourceId==='floodplain'&&o.targetId==='coast');
  assert(protection,'The actual warden force must be recognized as capable of allied defense.');
  const prior=s.forces.operations.find(o=>o.id===f.startingGuardId);
  const retained=f.startingGroups.reduce((n,g)=>n+s.forces.groups.find(x=>x.id===g.id).biomass,0);
  const expectedRetained=f.startingGroups.reduce((n,g)=>n+g.biomass,0)+prior.initialSupport-(protection.startedAt-prior.startedAt)*f.startingGroups.length*(.005+.008*.8);
  assert(Math.abs(retained-expectedRetained)<1e-6,'Every unused kilogram from the old paid guard remains with its actual surviving formations.');
  const api=wireHumanCooperationApi({}),beforeQuote=structuredClone(s);
  for(const p of [
    {coalitionId:'unrelated',actorId:'renewal',receivingActorId:'cities',sourceId:'floodplain',targetId:'coast',kind:'defend'},
    {coalitionId:protection.coalitionId,actorId:'renewal',receivingActorId:'directorate',sourceId:'floodplain',targetId:'coast',kind:'defend'},
    {coalitionId:protection.coalitionId,actorId:'renewal',receivingActorId:'cities',sourceId:'floodplain',targetId:'metropolis',kind:'defend'},
  ])assert.equal(humanCoalitionStandingGuardQuote(s,p,api).ok,false,'Unrelated coalitions, authorities and theaters cannot reassign a guard.');
  assert.deepEqual(s,beforeQuote,'Rejected native guard preflight is strictly read-only.');
  const transit=cooperationSnapshot(s),beforeTarget=cooperationSite(s,j.targetId).population;
  advanceHumanCooperation(s,j.duration+1,{until:x=>x.humanCoalitionLogistics.shipments.find(y=>y.id===j.id).status==='arrived'});
  assert.equal(j.status,'arrived',j.reason);assert.equal(manifest.status,'arrived');assert.equal(cooperationSite(s,j.targetId).population,beforeTarget+j.passengers);
  assert.equal(cooperationPopulation(s),f.population);assert.equal(cooperationSite(s,j.targetId).owner,'renewal');
  assert.equal(getView(s,{includePlanning:false}).humanCoalitions.agreements.find(a=>a.id===admission.id).arrivedPopulation,j.passengers);
  const allied=s.forces.operations.find(o=>o.coalitionId&&o.actorId==='renewal'&&o.hostActorId==='cities'&&o.sourceId==='floodplain'&&o.targetId==='coast');
  assert(allied,'An actual paid allied defense must take the ocean route to the independent host.');
  assert(allied.conventionalTransport?.cost>0&&allied.initialSupport>0);
  const old=s.forces.operations.find(o=>o.id===f.startingGuardId);assert.equal(old.status,'withdrawn');assert.equal(old.support,0);
  assert.match(old.reason,/same paid standing guard/);assert.equal(old.initialSupport,100);
  assert(allied.groupIds.every(id=>old.groupIds.includes(id)),'The new duty uses the same surviving native formations.');
  for(const initial of f.startingGroups){const actual=s.forces.groups.find(g=>g.id===initial.id);assert(actual);assert.equal(actual.actorId,'renewal');assert.deepEqual(actual.capital,initial.capital);}
  advanceHumanCooperation(s,allied.duration+(allied.conventionalTransport?.duration||0)+1,{until:x=>x.forces.operations.find(o=>o.id===allied.id).status==='won'});
  assert.equal(allied.status,'won',allied.reason);assert.equal(cooperationSite(s,'coast').owner,'cities');assert.equal(cooperationSite(s,'coast').owned,false);
  assert.equal(s.forces.occupations.some(o=>o.siteId==='coast'),false);assert.equal(cooperationPopulation(s),f.population);
  const contribution=s.humanCoalitions.contributions.find(r=>r.nativeSystem==='forces'&&r.nativeId===allied.id);
  assert.equal(contribution.cost,allied.initialSupport+allied.conventionalTransport.cost);
  cooperationSnapshot(s);const forged=structuredClone(transit);forged.institutions.passengerManifests.find(m=>m.id===manifest.id).count++;
  assert.throws(()=>restoreGame(forged));
  const wrongHost=structuredClone(transit);wrongHost.forces.operations.find(o=>o.id===protection.id).hostActorId='directorate';assert.throws(()=>restoreGame(wrongHost));
});

test('public fresh-profile hinterland relief debits its finite native reserve and pays the treasury only on arrival',()=>{
  const f=prepareHinterlandCooperation(),s=f.state,j=s.humanCoalitionLogistics.shipments.find(j=>j.id===f.shipmentId);
  const reserve=s.hungerDomains.domains[f.fundingDomainId].civicReserve;
  cooperationSnapshot(s);
  advanceHumanCooperation(s,j.duration-.25);assert.equal(j.status,'travelling');assert.equal(j.delivered,0);
  const before=s.campaign.factions[j.receivingActorId].earned;
  advanceHumanCooperation(s,.25);assert.equal(j.status,'arrived',j.reason);assert.equal(j.delivered,j.initialCargo);assert.equal(j.cargo,0);
  assert(s.campaign.factions[j.receivingActorId].earned-before>=j.initialCargo-1e-6);
  assert.equal(s.hungerDomains.domains[f.fundingDomainId].civicReserve,reserve);assert.equal(cooperationPopulation(s),f.population);
  const saved=cooperationSnapshot(s),forged=structuredClone(saved);forged.humanCoalitions.contributions=forged.humanCoalitions.contributions.filter(r=>r.nativeId!==j.id);
  assert.throws(()=>restoreGame(forged));
});
