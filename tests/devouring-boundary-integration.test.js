/** Authored, materially funded boundaries; not an earned campaign. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,restoreGame,step} from '../src/engine.js';
import {forcesTick,restoreForces} from '../src/forces.js';
import {createSwarmWarfareEngineFixture} from './helpers/swarm-warfare-engine-fixture.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
const nativeAccounts=s=>structuredClone({sites:s.sites,stats:s.stats,forces:s.forces,hungerSwarm:s.hungerSwarm,hungerDomains:s.hungerDomains,planetaryScale:s.planetaryScale,domainUnification:s.domainUnification});
const isolatedApi={militaryStrategy:()=>null};
const tickForces=(s,n)=>{for(let i=0;i<n*4;i++){s.elapsed+=.25;forcesTick(s,{},.25,isolatedApi);}};

test('A15: actual secure battle needs its garrison; removing paid bodies loses authority and cannot consume residents',()=>{
 const {state:s,payload}=createSwarmWarfareEngineFixture(),target=at(s,payload.siteId),population=target.population,industry=target.industry;
 assert.equal(act(s,'policy-authority',{id:'rule'}).ok,true);
 const start=act(s,'operation',{kind:'secure',sourceId:payload.sourceId,siteId:target.id,groupIds:payload.groupIds,support:1000,withdrawAt:.2});assert.equal(start.ok,true,start.message);
 const op=s.forces.operations.at(-1);for(let i=0;i<240&&op.status!=='won';i++)tickForces(s,1);assert.equal(op.status,'won');assert.equal(target.owned,true);assert.equal(target.population,population);assert.equal(target.industry,industry);assert(s.forces.occupations.some(o=>o.siteId===target.id));assert(s.forces.groups.some(g=>g.location.kind==='site'&&g.location.siteId===target.id));assert.deepEqual(restoreForces(structuredClone(s.forces),s),s.forces);
 for(const id of payload.groupIds){const g=s.forces.groups.find(g=>g.id===id);if(g){const moved=act(s,'group-move',{groupId:id,siteId:payload.sourceId});assert.equal(moved.ok,true,moved.message);}}
 tickForces(s,60);assert.equal(s.forces.groups.some(g=>g.actorId==='player'&&g.location.kind==='site'&&g.location.siteId===target.id),false);
 let before=nativeAccounts(s),attempt=act(s,'life-hunger-swarm-harvest',{siteId:target.id,confirm:true});assert.equal(attempt.ok,false);assert.match(attempt.message,/ready|garrison|supplied/);assert.deepEqual(nativeAccounts(s),before);
 for(let i=0;i<900&&target.owned;i++)tickForces(s,1);
 assert.equal(target.owned,false);assert.equal(target.owner,'cities');assert.equal(target.population,population);assert.equal(target.industry,industry);assert.equal(s.forces.occupations.some(o=>o.siteId===target.id),false);
 before=nativeAccounts(s);attempt=act(s,'life-hunger-swarm-harvest',{siteId:target.id,confirm:true});assert.equal(attempt.ok,false);assert.match(attempt.message,/actual command|surviving tissue/i);assert.deepEqual(nativeAccounts(s),before);assert.equal(s.hungerSwarm.losses.length,0);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});

import {addGroup,launchOperation} from '../src/forces.js';
import {dispatchHumanCoalition,humanCoalitionLogisticsTick,restoreHumanCoalitionLogistics} from '../src/human-coalition-logistics.js';
import {quoteHungerDomainCivicAid,debitHungerDomainCivicAid,returnHungerDomainCivicAid,validateHungerDomainCivicAidLinks,restoreHungerDomains} from '../src/hunger-domains.js';

test('A21: actual hostile interception loses nonzero domain-funded cargo; only its surviving return is refunded once',()=>{
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=4;for(const t of s.sites)t.discovered=true;
 const source=s.campaign.factions.combine,receiver=s.campaign.factions.directorate,domain=s.hungerDomains.domains.europe;source.knownSites.push('plateau','foundry');let consent=true;
 // Authored deployed hostile support, debited body capital and actual paid
 // secure operation. No mock cargo-loss or refund callback is used.
 at(s,'plateau').lineage=true;s.late.mother.biomass=5000;s.late.mother.spent=70;s.late.mother.biomass-=70;
 const enemy=addGroup(s,{actorId:'mother',formId:'warden',capital:[70],siteId:'plateau',biomass:0});
 const a={militaryStrategy:()=>null,humanCoalitionAllies:(s,a,b)=>consent&&['combine','directorate'].includes(a)&&['combine','directorate'].includes(b),quoteHungerDomainCivicAid:(s,p)=>quoteHungerDomainCivicAid(s,p,a),debitHungerDomainCivicAid:(s,p)=>debitHungerDomainCivicAid(s,p,a),returnHungerDomainCivicAid};
 const hostile=launchOperation(s,{actorId:'mother',kind:'secure',sourceId:'plateau',siteId:'foundry',groupIds:[enemy.id],support:100},a);assert.equal(hostile.ok,true,hostile.message);
 for(let i=0;i<300&&enemy.location.kind==='travel';i++){s.elapsed+=.25;forcesTick(s,{},.25,a);}assert.equal(enemy.location.siteId,'foundry');assert.equal(s.forces.operations.at(-1).status,'fighting');assert.deepEqual(restoreForces(structuredClone(s.forces),s),s.forces);
 const initial=domain.civicReserve,bank=source.biomass,received=receiver.biomass,p={coalitionId:'authored-attrition-aid',actorId:'combine',receivingActorId:'directorate',sourceId:'foundry',targetId:'plateau',kind:'aid',amount:60,fundingDomainId:'europe'};
 const r=dispatchHumanCoalition(s,p,a);assert.equal(r.ok,true,r.reason);const j=s.humanCoalitionLogistics.shipments.at(-1);assert.equal(initial-domain.civicReserve,j.cost);assert.equal(source.biomass,bank);assert.equal(receiver.biomass,received);
 const move=dt=>{s.elapsed+=dt;humanCoalitionLogisticsTick(s,{},dt,a);};move(5);assert(j.lost>0&&j.lost<60);assert.equal(j.cargo+j.lost,60);assert.equal(j.refund,0);assert.equal(receiver.biomass,received);
 consent=false;move(1);assert.equal(j.status,'returning');const beforeReturn=domain.civicReserve;assert.equal(beforeReturn,initial-j.cost);move(4);assert.equal(j.status,'returning');assert.equal(domain.civicReserve,beforeReturn);move(1);assert.equal(j.status,'returned');assert(j.refund>0&&j.refund<60);assert(Math.abs(j.refund+j.lost-60)<1e-8);assert(Math.abs(domain.civicReserve-(initial-j.charterCost-j.lost))<1e-6);assert.equal(source.biomass,bank);assert.equal(receiver.biomass,received);
 validateHungerDomainCivicAidLinks(s);assert.deepEqual(restoreHumanCoalitionLogistics(structuredClone(s.humanCoalitionLogistics),s),s.humanCoalitionLogistics);assert.deepEqual(restoreHungerDomains(structuredClone(s.hungerDomains),s),s.hungerDomains);
 const end=domain.civicReserve;assert.equal(returnHungerDomainCivicAid(s,{receiptId:j.fundingId,shipmentId:j.id,amount:j.refund}).ok,false);move(100);assert.equal(domain.civicReserve,end);assert.equal(receiver.biomass,received);
});


import {loadCampaignCheckpoint} from '../scripts/helpers/campaign-checkpoint-catalog.mjs';
import {domainUnificationReserved,domainUnificationPopulation} from '../src/domain-unification.js';
import {hungerDomainsIdentityBoundaryReason} from '../src/hunger-domains.js';
import {earthDomainForState} from '../src/earth-setting.js';

test('A17: a real paid regional identity commitment refuses a second destructive source ledger without changing either owner',()=>{
 const {state:s,provenance}=loadCampaignCheckpoint('interlocking-domain-authored');assert.equal(provenance.kind,'authored');
 const bank=s.planetaryScale.districts.find(d=>d.id==='district-1'),domain=s.hungerDomains.domains.asia,gateway=at(s,'granary'),population=domain.population,namedPopulation=gateway.population;
 const petitionBank=bank.biomass,r=act(s,'domain-unification-petition',{domainId:'asia',districtId:bank.id,count:1000,agreementId:'civilization-1'});assert.equal(r.ok,true,r.message);assert.equal(petitionBank-bank.biomass,300);assert.equal(s.domainUnification.decisions.length,0);
 for(let i=0;i<20&&!s.domainUnification.decisions.length;i++)step(s,.25);assert.equal(s.domainUnification.decisions.length,1);assert.equal(domain.population,population);assert.equal(gateway.population,namedPopulation);
 const decision=s.domainUnification.decisions[0],beforeWork=bank.biomass,unify=act(s,'domain-unification-unify',{domainId:'asia',districtId:bank.id,count:1000,mode:'voluntary',decisionId:decision.id,confirm:true});assert.equal(unify.ok,true,unify.message);assert.equal(beforeWork-bank.biomass,2100);assert.equal(domainUnificationReserved(s,'asia'),1000);assert.equal(domain.population,population);
 const footprint=earthDomainForState(s,'asia').areaKm2;
 assert.match(hungerDomainsIdentityBoundaryReason(s,{domainId:'asia',mode:'harvest',targetArea:footprint},{domainUnificationReserved,domainUnificationPopulation}),/reserved by an exact identity/);
 const refuse=()=>{const before=nativeAccounts(s),r=act(s,'life-hunger-domain-start',{domainId:'asia',siteId:'granary',mode:'harvest',areaKm2:.1,groupIds:[],confirm:true});assert.equal(r.ok,false);assert.match(r.message,/Regional anatomy.*second destructive tract ledger/);assert.deepEqual(nativeAccounts(s),before);assert.equal(s.hungerDomains.jobs.length,0);};refuse();assert.deepEqual(restoreGame(structuredClone(s)),s);
 const j=s.domainUnification.jobs.at(-1),start=s.elapsed;while(j.status==='building'&&s.elapsed-start<60)step(s,.25);assert.equal(j.status,'complete',j.reason);assert.equal(domainUnificationReserved(s,'asia'),0);assert.equal(domainUnificationPopulation(s,'asia'),1000);assert.equal(domain.population,population-1000);assert.equal(gateway.population,namedPopulation);assert.equal(s.lifeAccount.receipts.filter(r=>r.sourceSystem==='domain-unification'&&r.outcome==='consumed').length,0);refuse();assert.deepEqual(restoreGame(structuredClone(s)),s);
});
