import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame} from '../src/engine.js';
import {createHumanFront,humanFrontAlarm,humanFrontTick,humanFrontIncome,humanFrontBudget,humanFrontCanSpend,humanFrontRecruitReason,humanFrontStrategy,humanFrontRetreatReason,restoreHumanFront,humanFrontView} from '../src/sustainable-human-front.js';
import {campaignGeography,humanTheaterDoctrine,observedHumanPriorities,observedOrganTarget} from '../src/campaign-strategy.js';
import {earthSiteForState} from '../src/earth-setting.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
function ready(){const s=createGame();s.event=null;s.campaign.act=4;s.elapsed=30;for(const b of Object.values(s.campaign.factions)){b.biomass=300;b.spent=0;b.earned=0;}return s;}
function harm(s,{actorId='combine',siteId='foundry',witnessId='foundry',people=10000,kind='devouring',amount=0}={}){const e={id:`human-${++s.humanAgendas.serial}`,actorId,siteId,witnessId,occurredAt:s.elapsed,observedAt:s.elapsed,kind,people,amount,source:{system:'authored-test',id:'attack-1',event:'observed'}};s.humanAgendas.evidence.push(e);return e;}
function tick(s,n){s.elapsed+=n;humanFrontTick(s,n);}

test('a paid major witnessed warning reaches surviving distant offices after real delay without anatomy knowledge',()=>{
 const s=ready(),e=harm(s),b=s.campaign.factions.combine,pop=s.sites.map(t=>t.population),known=structuredClone(s.campaign.factions.cities.knownCapabilities);
 humanFrontTick(s,30);assert.equal(s.humanAgendas.front.broadcasts.length,1);assert.equal(b.biomass,294);assert.equal(b.spent,6);
 assert.equal(humanFrontAlarm(s,'cities','metropolis').reported,false);tick(s,44);assert.equal(humanFrontAlarm(s,'cities','metropolis').reported,false);tick(s,1);
 assert.equal(humanFrontAlarm(s,'cities','metropolis').level,2);assert.equal(humanFrontAlarm(s,'cities','metropolis').local,false);assert.deepEqual(s.campaign.factions.cities.knownCapabilities,known);assert.deepEqual(s.sites.map(t=>t.population),pop);
 assert.ok(s.campaign.factions.cities.knownSites.includes(e.siteId));assert.equal(s.humanAgendas.evidence.filter(e=>e.actorId==='cities').length,0,'a public report is not a fabricated local witness');
 assert.deepEqual(restoreHumanFront(s.humanAgendas.front,s),s.humanAgendas.front);
});

test('no warning from hidden/unwitnessed harm, small incidents, dead offices or an empty sender treasury',()=>{
 for(const variant of ['none','small','source-lost','broke']){const s=ready();if(variant!=='none')harm(s,{people:variant==='small'?1:10000});if(variant==='source-lost')at(s,'foundry').population=0;if(variant==='broke')s.campaign.factions.combine.biomass=0;humanFrontTick(s,30);assert.equal(s.humanAgendas.front.broadcasts.length,0,variant);}
});

test('multiple witnesses do not buy duplicate worldwide reports and reload cannot accelerate arrival',()=>{
 const s=ready(),e=harm(s);s.humanAgendas.evidence.push({...structuredClone(e),id:'human-2',actorId:'directorate',witnessId:'plateau'});s.humanAgendas.serial=2;humanFrontTick(s,30);assert.equal(s.humanAgendas.front.broadcasts.length,1);
 const early=structuredClone(s.humanAgendas.front);early.broadcasts[0].status='delivered';early.broadcasts[0].deliveredAt=s.elapsed;assert.throws(()=>restoreHumanFront(early,s),/malformed/);
 tick(s,45);const forged=structuredClone(s.humanAgendas.front);forged.broadcasts[0].cost=0;assert.throws(()=>restoreHumanFront(forged,s),/malformed/);
});

test('mobilization is productive supply, reduces with workforce loss and shuts off at the reserve cap or after industrial defeat',()=>{
 const s=ready();harm(s);const t=at(s,'foundry');for(const x of s.sites)if(x.owner==='combine'&&x!==t)x.industry=0;
 const initial=earthSiteForState(s,t.id).population;t.population=initial;t.industry=12;
 const base=.006*t.industry,full=humanFrontIncome(s,'combine',base,10);assert.ok(full>base*10);
 t.population=initial/2;assert.equal(humanFrontIncome(s,'combine',base/2,10),full/2);
 t.population=0;assert.equal(humanFrontIncome(s,'combine',0,10),0);t.population=initial;t.industry=0;assert.equal(humanFrontIncome(s,'combine',0,10),0);
 t.industry=12;t.administration='rule';assert.equal(humanFrontIncome(s,'combine',base,10),base*10,'occupation does not mobilize independent production');delete t.administration;
 s.campaign.factions.combine.biomass=1e6;assert.equal(humanFrontIncome(s,'combine',base,10),base*10,'emergency production is capped, never confiscates existing reserves');
});

test('treasury recovery can finance multiple waves without free formations and reserves protect already promised support',()=>{
 const s=ready();harm(s);const b=s.campaign.factions.combine;b.biomass=60;const reserve=humanFrontBudget(s,'combine').reserve;assert.equal(humanFrontCanSpend(s,'combine',70),false);
 const people=s.sites.map(t=>t.population),groups=s.forces.groups.length,opening=b.biomass;let total=0;
 for(let i=0;i<1200;i++){const income=humanFrontIncome(s,'combine',.12,1);b.biomass+=income;b.earned+=income;total+=income;s.elapsed++;}
 assert.ok(b.biomass>opening+150);assert.equal(b.earned,total);assert.equal(s.forces.groups.length,groups);assert.deepEqual(s.sites.map(t=>t.population),people);
 b.biomass=reserve+100;s.livingConflict.plans.push({actorId:'combine',kind:'strike',status:'ready'});assert.equal(humanFrontCanSpend(s,'combine',70),false);assert.equal(humanFrontCanSpend(s,'combine',60,{commitment:true}),true);
});

test('workforce capacity prevents recruitment after destruction and rejects unsupported excess formations',()=>{
 const s=ready(),t=at(s,'foundry');s.campaign.factions.combine.biomass=10000;t.population=1;t.industry=10;
 s.forces.groups.push({actorId:'combine',capital:[70],location:{kind:'site',siteId:t.id}});assert.match(humanFrontRecruitReason(s,'combine',t,70),/workforce/);
 t.population=0;assert.match(humanFrontRecruitReason(s,'combine',t,70),/No surviving/);
});

test('remote alarm prepares existing local defense but does not invent an offensive target or force',()=>{
 const s=ready();harm(s);humanFrontTick(s,30);tick(s,45);const before=structuredClone(s),strategy=humanFrontStrategy(s,'cities',null);
 assert.equal(strategy.kind,'defend');assert.equal(strategy.sourceId,strategy.targetId);assert.equal(at(s,strategy.sourceId).owner,'cities');assert.deepEqual(s,before);
 const o={actorId:'combine',kind:'organ',status:'fighting',sourceId:'foundry',startedAt:s.elapsed-200,progress:10,duration:120,losses:20,initialCapital:70,support:60,initialSupport:70};assert.match(humanFrontRetreatReason(s,o),/without reaching/);
 o.losses=0;o.support=2;assert.match(humanFrontRetreatReason(s,o),/remaining carried supply/);
});

test('continents change target policy and actual retreat choices rather than only income multipliers',()=>{
 const s=ready(),e={capabilities:['feeder','conduit','shell'],targets:[{organId:'conduit'},{organId:'feeder'},{organId:'mobile_nursery'}],connections:[{toId:'a'}]};
 assert.equal(observedHumanPriorities(s,'directorate',{...e,siteId:'foundry'},{harmful:true})[0],'protection');
 assert.equal(observedHumanPriorities(s,'directorate',{...e,siteId:'forest'},{harmful:true})[0],'evacuation');
 assert.equal(observedHumanPriorities(s,'directorate',{...e,siteId:'shield'},{harmful:true})[0],'interdict');
 assert.equal(observedOrganTarget({...e,siteId:'shield'},s).organId,'mobile_nursery');assert.equal(observedOrganTarget({...e,siteId:'forest'},s).organId,'feeder');
 assert.ok(humanTheaterDoctrine(s,'desert').withdrawAt>humanTheaterDoctrine(s,'foundry').withdrawAt);
 assert.equal(campaignGeography(s,'archipelago').doctrine.maritime,true);
});

test('new-game front roundtrip and prospective missing-owner migration do not manufacture historical warnings',()=>{
 const s=createGame(),restored=restoreGame(structuredClone(s));assert.deepEqual(restored.humanAgendas.front,s.humanAgendas.front);
 const r=ready();harm(r);delete r.humanAgendas.front;r.humanAgendas.front=createHumanFront(r);tick(r,30);assert.equal(r.humanAgendas.front.broadcasts.length,0);assert.deepEqual(restoreHumanFront(r.humanAgendas.front,r),r.humanAgendas.front);
 at(r,'foundry').discovered=true;r.selectedSite='foundry';const v=humanFrontView(r);assert.match(v.explanation,/not replaced for free/);assert.ok(!Object.hasOwn(v,'treasury'));
});

test('worldwide preparation can fund separate local fronts, with a three-duty bound and no remote assault permission',async()=>{
 const {humanFrontCurrentOperation}=await import('../src/sustainable-human-front.js');
 const s=ready();harm(s);humanFrontTick(s,30);tick(s,45);
 const first=humanFrontStrategy(s,'cities',{kind:'defend',sourceId:'coast',targetId:'coast',desiredGroups:1,support:40});
 s.forces.operations.push({actorId:'cities',sourceId:first.sourceId,targetId:first.targetId,kind:'defend',status:'holding'});
 const second=humanFrontStrategy(s,'cities',{kind:'defend',sourceId:first.sourceId,targetId:first.targetId,desiredGroups:1,support:40});
 assert.notEqual(second.sourceId,first.sourceId);assert.equal(humanFrontCurrentOperation(s,'cities',second),null);
 assert.ok(humanFrontCurrentOperation(s,'cities',{...second,kind:'secure'}),'remote reports cannot open another speculative assault');
 s.forces.operations.push({actorId:'cities',sourceId:'a',targetId:'a',kind:'defend',status:'holding'},{actorId:'cities',sourceId:'b',targetId:'b',kind:'defend',status:'holding'});
 assert.ok(humanFrontCurrentOperation(s,'cities',second),'three live duties retain the bounded network capacity');
});

test('a major paid attack warning propagates before casualties, without inventing deaths',()=>{
 const s=ready();harm(s,{kind:'military-threat',people:0,amount:100});humanFrontTick(s,30);tick(s,45);assert.equal(humanFrontAlarm(s,'renewal','forest').level,2);assert.equal(s.humanAgendas.front.broadcasts[0].people,0);
});

test('confirmed unresolved harm retains strategic readiness, not stale anatomy or permanent alarm from a threat',()=>{
 const s=ready();harm(s);humanFrontTick(s,30);tick(s,45);tick(s,1000);
 const a=humanFrontAlarm(s,'cities','metropolis');assert.equal(a.level,1);assert.equal(a.persistent,true);assert.equal(a.reported,false);assert.deepEqual(a.reportIds,[]);assert.deepEqual(a.methods,[]);
 assert.deepEqual(restoreHumanFront(s.humanAgendas.front,s),s.humanAgendas.front);
 const before=JSON.stringify(s.livingConflict);assert.ok(humanFrontIncome(s,'cities',1,1)>1);assert.equal(JSON.stringify(s.livingConflict),before);
 // A restored site is not remotely known safe until an actual report arrives.
 s.humanAgendas.evidence.push({id:'repair-local',actorId:'combine',siteId:'foundry',kind:'working-cooperation',observedAt:s.elapsed,people:0,amount:0});
 assert.equal(humanFrontAlarm(s,'combine').persistent,false);assert.equal(humanFrontAlarm(s,'cities').persistent,true);
 s.planetaryResponseNetwork.reports.push({id:'repair-delivered',actorId:'cities',siteId:'foundry',kind:'working-cooperation',observedAt:s.elapsed,receivedAt:s.elapsed});
 assert.equal(humanFrontAlarm(s,'cities').persistent,false);
 s.elapsed++;harm(s,{actorId:'cities',witnessId:'metropolis',kind:'military-threat',people:0,amount:100});tick(s,1000);
 assert.equal(humanFrontAlarm(s,'cities').level,0,'a later unfulfilled threat must not resurrect resolved historical harm');
});

test('a pure threat expires and standing readiness requires genuine paid receipt provenance',()=>{
 const s=ready();harm(s,{kind:'military-threat',people:0,amount:100});humanFrontTick(s,30);tick(s,45);tick(s,1000);assert.equal(humanFrontAlarm(s,'renewal').level,0);assert.equal(s.humanAgendas.front.standing.length,0);
 const r=ready();harm(r);humanFrontTick(r,30);tick(r,45);const forged=structuredClone(r.humanAgendas.front);forged.standing[0].receivedAt=31;assert.throws(()=>restoreHumanFront(forged,r),/malformed/);
 const legacy=structuredClone(r.humanAgendas.front);delete legacy.standing;legacy.version=1;const migrated=restoreHumanFront(legacy,r);assert.equal(migrated.version,2);assert.ok(migrated.standing.length);assert.equal(migrated.broadcasts[0].cost,6);
});

test('resolved reports survive compaction and hidden current damage cannot refresh remote knowledge',async()=>{
 const {compactPlanetaryResponseNetwork}=await import('../src/planetary-response-network.js');
 const s=ready();harm(s);humanFrontTick(s,30);tick(s,45);tick(s,1000);
 s.planetaryResponseNetwork.reports.push({id:'repair-delivered',actorId:'cities',siteId:'foundry',kind:'working-cooperation',observedAt:s.elapsed,receivedAt:s.elapsed});
 assert.equal(humanFrontAlarm(s,'cities').persistent,false);at(s,'foundry').ruined=true;
 assert.equal(humanFrontAlarm(s,'cities').persistent,false,'remote authorities did not receive new harm');
 s.elapsed+=1000;for(let i=0;i<130;i++)s.planetaryResponseNetwork.reports.push({id:`old-${i}`,actorId:'renewal',siteId:'forest',kind:'death',observedAt:1,receivedAt:1});compactPlanetaryResponseNetwork(s);
 assert.ok(s.planetaryResponseNetwork.reports.some(r=>r.id==='repair-delivered'));assert.equal(humanFrontAlarm(s,'cities').persistent,false);
 at(s,'hollow').discovered=true;assert.doesNotMatch(humanFrontView(s,'hollow').alarm,/Standing preparedness/,'unrelated ownerless territory must not reveal other actors private alarms');
 const forged=structuredClone(s.humanAgendas.front);forged.archivedSpent.combine=6;forged.broadcasts=[];assert.throws(()=>restoreHumanFront(forged,s),/malformed/,'aggregate expense is not an authentic delivered receipt');
});
