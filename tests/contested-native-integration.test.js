// Prepared engine boundaries complement the earned release playthrough.
// Fixture anatomy and reserves are explicit; every new action uses public act().
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame as createNativeGame,restoreGame,getView,act,step,SAVE_VERSION,ORGANS} from '../src/engine.js';
import {CONTESTED_OWNER_KEYS} from '../src/contested-planet.js';
import {experienceFinalesHandoff} from '../src/experience-finales.js';
import {EARTH_LEGACY_CENSUS_PROFILE} from '../src/earth-setting.js';
// v0.29 native behavior stays covered at its frozen scale; v0.30 has separate fresh-profile engine proofs.
const createGame=(origin='hollow',options={})=>createNativeGame(origin,{...options,earthCensusProfile:EARTH_LEGACY_CENSUS_PROFILE});
const copy=structuredClone;
const nativeMatter=s=>({stats:copy(s.stats),gathered:s.totalGathered,sites:s.sites.map(t=>({id:t.id,biomass:t.biomass,feedstock:t.feedstock,population:t.population,organs:copy(t.organs),costs:copy(t.organCosts)})),factions:copy(s.campaign.factions),groups:copy(s.forces.groups),livingPlanet:copy(s.livingPlanet)});

test('current schema retains four contested owners and schema29 migration is prospective and materially neutral',()=>{
 assert.ok(SAVE_VERSION>=30);
 const fresh=createGame(),legacy=copy(fresh);legacy.version=29;legacy.elapsed=12;
 for(const key of CONTESTED_OWNER_KEYS)delete legacy[key];
 const matter=nativeMatter(legacy),loaded=restoreGame(legacy);
 assert.equal(loaded.version,SAVE_VERSION);assert.deepEqual(nativeMatter(loaded),matter);
 for(const key of CONTESTED_OWNER_KEYS){
  assert.equal(loaded[key].createdAt,12,key);assert.deepEqual(restoreGame(copy(loaded))[key],loaded[key],key);
  const absent=copy(loaded);delete absent[key];assert.throws(()=>restoreGame(absent),key);
  const fabricated=copy(loaded);fabricated[key].fabricated=true;assert.throws(()=>restoreGame(fabricated),key);
 }
 assert.deepEqual(restoreGame(copy(fresh)),fresh);
});

test('all four new views are pure, current-only projections and public commands reach guarded owners',()=>{
 const s=createGame('hollow',{initializeMicrobial:false}),before=copy(s),v=getView(s,{includePlanning:false});
 assert.deepEqual(s,before);
 for(const key of CONTESTED_OWNER_KEYS){assert(Object.hasOwn(v,key),key);assert.equal(typeof v[key].visible,'boolean',key);assert(Array.isArray(v[key].sites),key);}
 for(const family of ['freight','body','politics','strategy']){
  const state=copy(s),r=act(s,`contested-${family}-unknown`,{siteId:'hollow'});
  assert.equal(r.ok,false,family);assert.deepEqual(s,state,`${family} refuses without changes`);
 }
});

test('completed historical life migrates neutrally and cannot gain posthumous contested work',()=>{
 const raw=JSON.parse(readFileSync(new URL('./fixtures/published-v22-completed-life.json',import.meta.url)));
 const s=restoreGame(raw),before=copy(s),ending=copy(s.ending);
 getView(s,{includePlanning:false});step(s,90);assert.deepEqual(s,before);
 for(const family of ['freight','body','politics','strategy']){
  const r=act(s,`contested-${family}-unknown`,{siteId:s.selectedSite});assert.equal(r.ok,false,family);assert.deepEqual(s.ending,ending);
  for(const key of CONTESTED_OWNER_KEYS)assert.deepEqual(s[key],before[key],key);
 }
 assert.deepEqual(restoreGame(copy(s)),s);
});

import {preparedFreightGame} from './helpers/contested-freight-fixtures.js';
import {advanceCoexistence,coexistenceCommand} from './helpers/coexistence-fixtures.js';
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} differs from ${b}`);
const site=(s,id)=>s.sites.find(t=>t.id===id);
function nativeSnapshot(s){coexistenceCommand(s,'speed',{value:1});const raw=JSON.parse(JSON.stringify(s));assert.deepEqual(restoreGame(copy(raw)),raw);return raw;}

test('freight uses actual native output, shared route capacity and conserved provision stores through the engine',()=>{
 const s=preparedFreightGame();nativeSnapshot(s);
 const source=site(s,'granary'),before=source.biomass,spent=s.stats.spent;
 const result=coexistenceCommand(s,'contested-freight-agree',{siteId:source.id,targetId:'metropolis',passage:'inspected',rate:.5,buffer:60});
 const a=s.contestedFreight.agreements.find(a=>a.id===result.id);assert(a);
 near(source.biomass,before-a.setupPaid);near(s.stats.spent,spent+a.setupPaid);nativeSnapshot(s);
 advanceCoexistence(s,2,{until:()=>a.delivered>0});
 assert(a.delivered>0,'The native civic output must fund and deliver actual goods.');
 const from=s.livingPlanet.settlements.granary,to=s.livingPlanet.settlements.metropolis;
 near(from.exported,a.delivered);near(to.imported,a.delivered);near(from.provisionFunded,from.provisionStock+from.provisionSpent+from.exported-from.imported);
 const view=getView(s,{includePlanning:false}),edge=view.logisticsLinks.find(e=>e.ids.includes('granary')&&e.ids.includes('metropolis'));
 assert(edge&&edge.used>0&&edge.used<=edge.capacity+1e-8,'Actual delivery consumes the existing shared connection.');
 const row=view.contestedFreight.sites.find(r=>r.siteId==='granary');assert(row.current&&row.actions.length);nativeSnapshot(s);
});

test('a paid market consumes native service and only maintained work changes real industrial output',()=>{
 const s=preparedFreightGame(),t=site(s,'granary');
 const before=getView(s,{includePlanning:false}),demand=before.siteRates[t.id].serviceDemand,stock=t.biomass;
 const q=before.contestedFreight.sites.find(r=>r.siteId===t.id).actions.find(a=>a.action==='contested-freight-market'&&a.payload.product==='water'&&a.payload.standard==='compatible');
 assert(q?.ok,q?.reason||'Native public view must offer a compatible water workshop.');
 coexistenceCommand(s,q.action,q.payload);near(t.biomass,stock-q.cost);
 near(getView(s,{includePlanning:false}).siteRates[t.id].serviceDemand,demand+1);nativeSnapshot(s);
 advanceCoexistence(s,q.duration+1);
 const market=s.contestedFreight.markets[0];assert.equal(market.status,'active');assert(market.customerPaid>0&&market.paidUpkeep>0);
 const actual=getView(s,{includePlanning:false}),counterfactual=copy(s);counterfactual.contestedFreight.markets=[];
 const ordinary=getView(counterfactual,{includePlanning:false});
 const output=v=>v.dominion.regions.find(r=>r.siteId===t.id).industry;
 assert(output(actual).civic>output(ordinary).civic,'Maintained industrial work changes the existing civic output consumer.');
 near(actual.siteRates[t.id].serviceDemand,ordinary.siteRates[t.id].serviceDemand+1);nativeSnapshot(s);
});

import {preparedContestedBodyNative,preparedContestedWatershedNative} from './fixtures/contested-body-fixture.js';
import {preparedContestedPolitics} from './helpers/contested-politics-browser-fixture.js';
import {preparedContestedStrategyScenario} from './helpers/contested-strategy-fixtures.js';
import {physicalScaleView} from '../src/physical-scale.js';

test('physical thought changes actual work rates and blocks new remote orders while paid local work continues',async()=>{
 const s=await preparedContestedBodyNative(),t=site(s,'marsh'),opening=getView(s,{includePlanning:false}).siteRates.marsh,stock=t.biomass;
 coexistenceCommand(s,'contested-body-mandate',{siteId:t.id,mode:'distributed'});near(t.biomass,stock-12);
 const changed=getView(s,{includePlanning:false}).siteRates.marsh;
 near(changed.capacity,opening.capacity*1.08);near(changed.maintenance,opening.maintenance+.35*.9); // Existing cultivation upkeep modifier applies once.
 const sleep=act(s,'body-sleep',{siteId:t.id,organId:'cortex',amount:2,confirm:true});assert.equal(sleep.ok,false);assert.match(sleep.message,/one awake/);
 coexistenceCommand(s,'build',{siteId:t.id,id:'collector'});const j=s.projects.find(j=>j.siteId===t.id&&j.target==='collector');assert(j);nativeSnapshot(s);
 // Declared physical interruption in a prepared test, not an earned campaign.
 // The mandate and paid native project above were both real public commands.
 t.health=.2;advanceCoexistence(s,2);
 const r=s.contestedBody.mandates.find(r=>r.siteId===t.id);assert.equal(r.status,'disconnected');assert(r.localGathered>0);assert(j.progress>0,'A thought interruption must not cancel already paid local construction.');
 s.selectedSite='hollow'; // Same read-only selection used by the UI.
 for(const [action,payload]of [['build',{siteId:t.id,id:'collector'}],['body-sleep',{siteId:t.id,organId:'feeder',amount:1}],['body-wake',{siteId:t.id,organId:'cortex',amount:1}],['stance',{id:'growth'}],['policy-feed',{id:'consume'}],['policy-authority',{id:'rule'}],['coordination-move',{id:j.id,direction:-1}]]){
  const before=copy(s),result=act(s,action,payload);assert.equal(result.ok,false,action);assert.match(result.message,/nerve route/,action);assert.deepEqual(s,before,action);
 }
 s.selectedSite=t.id;assert.match(getView(s,{includePlanning:false}).organs.find(o=>o.id==='collector').disabledReason,/nerve route/);
 nativeSnapshot(s);
});

test('native finite withdrawal reaches only its downstream pools after the represented river delay',async()=>{
 const s=await preparedContestedWatershedNative(),target='floodplain';
 // Existing regional damage is an explicit initial environmental condition.
 // Raw pools above that native ceiling must not be misattributed to a new pulse.
 s.regionalDevelopment.regions[target].ecology=.7;nativeSnapshot(s);
 coexistenceCommand(s,'contested-body-watershed',{siteId:'foundry',policy:'strip',confirm:true});
 advanceCoexistence(s,16);
 const r=s.contestedBody.watersheds.find(r=>r.linkId==='rhine-outflow'),pulse=s.contestedBody.pulses.find(p=>p.linkId===r.linkId);
 assert(r.withdrawn>0&&pulse?.waterDelta<0,'Only actual harvested native stock creates the downstream pressure.');near(pulse.arrivesAt-pulse.sentAt,60);near(r.appliedWater,0);
 const arrival=pulse.arrivesAt;advanceCoexistence(s,arrival-s.elapsed);
 assert(r.deliveredWater<0&&r.appliedWater<0);assert(Math.abs(r.appliedWater)<=Math.abs(r.deliveredWater)+1e-8,'A pre-existing native ceiling drop is not new upstream damage.');
 assert(s.livingPlanet.regions[target].pools.water<=.7+1e-6,'The actual native water pool obeys its habitat ceiling.');
 nativeSnapshot(s);
});

test('an actual witnessed native operation funds civic inspection from the existing treasury',()=>{
 const s=preparedContestedPolitics(),v=getView(s,{includePlanning:false}),row=v.contestedPolitics.sites.find(r=>r.siteId==='city');
 const q=row.actions.find(a=>a.action==='contested-politics-fund'&&a.ok);assert(q);const initiative=s.contestedPolitics.initiatives.find(i=>i.id===q.payload.id),bank=s.campaign.factions[initiative.actorId],before=bank.biomass,spent=bank.spent;
 coexistenceCommand(s,q.action,q.payload);const id=initiative.receipts.inspect,native=s.humanAgendas.plans.find(p=>p.id===id);assert(native);near(before-bank.biomass,18);near(bank.spent-spent,18);assert.equal(native.evidenceId,initiative.evidenceId);assert.equal(native.cost,18);nativeSnapshot(s);
 advanceCoexistence(s,native.duration+1);assert.equal(native.status,'completed');assert(native.progress>0);assert.equal(initiative.receipts.inspect,id);nativeSnapshot(s);
});

test('one paid theater order reserves native formations, carries escrow once, then launches a real operation',()=>{
 const {s,plan,groupId}=preparedContestedStrategyScenario();nativeSnapshot(s);
 const stock=site(s,plan.sourceId).biomass,spent=s.stats.spent,physical=physicalScaleView(s);
 const result=coexistenceCommand(s,'contested-strategy-plan',plan),j=s.contestedStrategy.operations.find(j=>j.id===result.id);assert(j);near(site(s,plan.sourceId).biomass,stock-plan.budget);near(s.stats.spent-spent,12);
 assert(s.forces.reservations.some(r=>r.id===j.reservationId&&r.kind==='contested-strategy'&&r.groupIds.includes(groupId)));near(physicalScaleView(s).workReserveKg-physical.workReserveKg,128);nativeSnapshot(s);
 const duplicate=act(s,'operation',{kind:'secure',sourceId:plan.sourceId,siteId:plan.targetId,groupIds:[groupId],support:40});assert.equal(duplicate.ok,false);
 advanceCoexistence(s,21);assert.equal(j.status,'approach',j.reason);assert.equal(j.escrowSupport,0);assert.equal(j.reservationId,null);assert.equal(s.forces.reservations.length,0);
 const native=s.forces.operations.find(o=>o.id===j.operationId);assert(native&&native.actorId==='player'&&native.kind==='secure');assert.deepEqual(native.groupIds,plan.groupIds);assert(native.initialSupport>0);nativeSnapshot(s);
 coexistenceCommand(s,'contested-strategy-withdraw',{id:j.id});assert(['withdrawn','recovery','withdrawing'].includes(j.status));assert.equal(native.status,'withdrawn');assert(s.forces.groups.some(g=>g.id===groupId));nativeSnapshot(s);
});

test('downstream replacement pays its existing local reserve and starts actual native service work',async()=>{
 const s=await preparedContestedWatershedNative(),source=site(s,'foundry'),target=site(s,'floodplain');nativeSnapshot(s);
 const q=getView(s,{includePlanning:false}).contestedBody.sites.find(r=>r.siteId===source.id).actions.find(a=>a.action==='contested-body-support'&&a.payload.kind==='water');assert(q?.ok,q?.reason);
 const from=source.biomass,to=target.biomass,spent=s.stats.spent;coexistenceCommand(s,q.action,q.payload);
 near(site(s,source.id).biomass,from);near(site(s,target.id).biomass,to-q.cost);near(s.stats.spent-spent,q.cost);
 const receipt=s.contestedBody.supports[0],native=s.hungerServices.jobs.find(j=>j.id===receipt.nativeId);assert(native&&native.kind==='water'&&native.siteId===target.id);assert.equal(receipt.payerSiteId,target.id);nativeSnapshot(s);
 advanceCoexistence(s,q.duration+1);const completed=s.hungerServices.jobs.find(j=>j.id===receipt.nativeId);assert.equal(completed.status,'active');assert(completed.paidUpkeep>0);nativeSnapshot(s);
});

test('recovery freight and ordinary export share opening source biomass without spending it twice',()=>{
 const s=preparedFreightGame(),source=site(s,'marsh'),target=site(s,'hollow');source.biomass=100.4;target.biomass=80;s.selectedSite=source.id;nativeSnapshot(s);
 coexistenceCommand(s,'contested-freight-agree',{siteId:source.id,targetId:target.id,kind:'recovery',passage:'inspected',rate:1,buffer:60});
 // Resolve the ordinary opening story before measuring one unpaused native tick.
 advanceCoexistence(s,.25);const a=s.contestedFreight.agreements[0];
 const f=getView(s,{includePlanning:false}).siteRates[source.id],opening=source.biomass,delivered=a.delivered;
 s.paused=false;step(s,.25);const actual=a.delivered-delivered;assert(actual>0&&f.transfer>0,'Both real recovery and ordinary export run together.');
 near(source.biomass,opening+f.biomassRate*.25-f.transfer*.25-actual);assert(source.biomass>=source.reserve-1e-7);nativeSnapshot(s);
});

test('peaceful maintained service earns prospective civic doctrine without inventing danger or moving residents',()=>{
 const s=preparedFreightGame(),population=s.sites.reduce((n,t)=>n+(t.population||0),0);
 coexistenceCommand(s,'institution-sponsor',{id:'civic_utilities',siteId:'granary'});advanceCoexistence(s,121);
 const asset=s.institutions.projects.find(p=>p.kind==='civic_utilities'&&p.siteId==='granary');assert(asset?.status==='active'&&asset.upkeepPaid>0);
 const opened=coexistenceCommand(s,'life-human-contract-open',{actorId:'cities',siteId:'granary',sourceId:'granary',institutionId:asset.id}),contract=s.humanAgendas.contracts.find(c=>c.id===opened.contractId);
 advanceCoexistence(s,contract.requiredSeconds+1);coexistenceCommand(s,'life-human-contract-cooperate',{id:contract.id});advanceCoexistence(s,.25);
 const witness=s.humanAgendas.evidence.find(e=>e.kind==='working-cooperation'&&e.source.id===contract.id),initiative=s.contestedPolitics.initiatives.find(i=>i.evidenceId===witness?.id);assert(witness&&initiative);assert.equal(initiative.doctrine,'joint-rescue');assert.equal(witness.amount,contract.requiredSeconds);assert.equal(witness.people,0);
 const row=getView(s,{includePlanning:false}).contestedPolitics.sites.find(r=>r.siteId==='granary'),q=row.actions.find(a=>a.action==='contested-politics-fund'&&a.payload.id===initiative.id&&a.ok);assert(q);coexistenceCommand(s,q.action,q.payload);
 const inspection=s.humanAgendas.plans.find(p=>p.id===initiative.receipts.inspect);assert(inspection&&inspection.cost===18);assert.equal(inspection.evidenceId,witness.id);
 assert.equal(s.sites.reduce((n,t)=>n+(t.population||0),0),population);assert(!s.humanAgendas.evidence.some(e=>['death','devouring','custody','military-threat'].includes(e.kind)));nativeSnapshot(s);
});

test('a powered tribute destination completes carried local terms through the real dominion owner',()=>{
 const {s,plan}=preparedContestedStrategyScenario(),target=site(s,'city'),source=site(s,'quarry');
 // Declared pre-existing, paid civic-host anatomy. The bare six-warden target
 // correctly has insufficient power; this distinct prepared case can supply it.
 target.owned=true;target.administration='negotiated';
 for(const [id,count]of [['collector',3],['heart',1]]){target.organs[id]=count;target.organCosts[id]=Array.from({length:count},(_,n)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**n));const cost=target.organCosts[id].reduce((a,b)=>a+b,0);source.biomass-=cost;s.stats.spent+=cost;}
 source.biomass-=100;target.biomass=100;nativeSnapshot(s);const population=target.population;
 const result=coexistenceCommand(s,'contested-strategy-plan',{...plan,objective:'tribute',budget:240}),j=s.contestedStrategy.operations.find(j=>j.id===result.id);
 advanceCoexistence(s,220,{until:()=>j.status==='completed'});assert.equal(j.status,'completed',j.reason);assert(j.success);assert.equal(j.termsDelivered,30);assert.equal(j.termsPaid,30);assert(j.termsCompletedAt>=j.termsStartedAt+45);assert.equal(s.dominion.regions.city.termsAt,j.termsCompletedAt);assert.equal(s.dominion.regions.city.extraction,35);assert.equal(target.population,population);assert(!s.dominion.jobs.some(n=>n.id===j.termsJobId));nativeSnapshot(s);
});

test('two native inspected civic services ratify a multilateral agreement that limits real extraction',async()=>{
 const s=await preparedContestedWatershedNative();
 for(const [kind,siteId]of [['alternative_factory','foundry'],['independent_habitat','floodplain']])coexistenceCommand(s,'institution-sponsor',{id:kind,siteId});
 advanceCoexistence(s,181);
 for(const [actorId,siteId]of [['combine','foundry'],['renewal','floodplain']]){const asset=s.institutions.projects.find(p=>p.actorId===actorId&&p.siteId===siteId&&p.status==='active');assert(asset?.upkeepPaid>0);coexistenceCommand(s,'life-human-contract-open',{actorId,siteId,sourceId:siteId,institutionId:asset.id});}
 advanceCoexistence(s,Math.max(...s.humanAgendas.contracts.map(c=>c.requiredSeconds))+1);
 for(const c of s.humanAgendas.contracts)coexistenceCommand(s,'life-human-contract-cooperate',{id:c.id});nativeSnapshot(s);
 const result=coexistenceCommand(s,'contested-strategy-propose',{sourceId:'foundry',siteIds:['foundry','floodplain'],actorIds:['combine','renewal']}),a=s.contestedStrategy.settlements.find(a=>a.id===result.id);assert.equal(a.status,'proposed');
 coexistenceCommand(s,'contested-strategy-counteroffer',{id:a.id});const previous=getView(s,{includePlanning:false}),from=site(s,'foundry').biomass,combine=s.campaign.factions.combine.biomass,renewal=s.campaign.factions.renewal.biomass;
 coexistenceCommand(s,'contested-strategy-ratify',{id:a.id});assert.equal(a.status,'active');near(from-site(s,'foundry').biomass,48);near(combine-s.campaign.factions.combine.biomass,6);near(renewal-s.campaign.factions.renewal.biomass,6);
 const current=getView(s,{includePlanning:false});near(current.siteRates.foundry.capacity,previous.siteRates.foundry.capacity*.65);near(current.siteRates.floodplain.capacity,previous.siteRates.floodplain.capacity*.35);
 assert(a.clauses.filter(c=>c.type==='inspection').every(c=>s.humanAgendas.contracts.some(n=>n.id===c.referenceId&&n.cooperationAt!==null)));assert(a.clauses.filter(c=>c.type==='funded-service').every(c=>s.institutions.projects.some(n=>n.id===c.referenceId&&n.upkeepPaid>0)));
 assert.equal(act(s,'life-planet-policy',{siteId:'foundry',policy:'strip'}).ok,false);nativeSnapshot(s);
});

// Only the completion boundary is prepared here; no paid finale is claimed.
test('optional finale planning stays playable while the exact finished-aftermath gate freezes new commitments',()=>{
 const s=preparedFreightGame();s.late.outcome={resolution:'separate',siteId:'pelagos',time:s.elapsed};s.ending={kind:'inheritance',title:'Prepared ending boundary',body:'Prepared gate test'};assert(experienceFinalesHandoff(s,{id:'gate-only'}));
 const actions=()=>getView(s,{includePlanning:false}).contestedFreight.sites.find(r=>r.siteId==='granary').actions;
 const q=actions().find(a=>a.action==='contested-freight-market'&&a.payload.product==='water'&&a.payload.standard==='compatible');assert(q?.ok,q?.reason);assert(act(s,q.action,q.payload).ok,'A pending optional continuation remains playable.');
 s.experienceFinales.resolution.status='completed';s.experienceFinales.aftermath={siteIds:['granary'],visited:[],choice:null,finished:false};
 const before=copy(s);assert(actions().every(a=>!a.ok&&/material campaign is complete/.test(a.reason)));
 for(const family of ['freight','body','politics','strategy']){const r=act(s,`contested-${family}-unknown`,{siteId:'granary'});assert.equal(r.ok,false);assert.match(r.message,/material campaign is complete/);}
 step(s,1);assert.deepEqual(s,before);
});
