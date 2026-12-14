import {bodyCutawayView} from '../src/body-cutaway.js';
import {approachAccountView} from '../src/approach-account.js';
import {predatoryCampaignEvidence} from '../src/predatory-campaign.js';
import {createGame,restoreGame,act,step} from '../src/engine.js';
import {createHumanAgendas,observeHumanAgendas} from '../src/human-agendas.js';
import {earthPressureStoryTick,earthPressureStoryAction,earthPressureStoryView} from '../src/earth-pressure-story.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createCommunityHunting,tickCommunityHunting,communityHuntingAction,communityHuntingEventChoice,communityHuntingCustodyOutcome,restoreCommunityHunting,communityHuntingView,communityHuntingPreparedCapital} from '../src/community-hunting.js';
import {communityHuntAvailable,communityHuntCapture,communityHuntProcess,communityHuntRelease,communityHuntLedgerTick,communityHuntLedgerView,restoreCommunityHuntLedger,communityHuntLivingPopulation} from '../src/community-hunt-ledger.js';
import {createLocalHabitat,startLocalHabitat,restoreLocalHabitat} from '../src/local-habitat.js';
import {createLifeAccount,restoreLifeAccount,lifeAccountView,recordLifeAccountOutcome} from '../src/life-account.js';
import {compactResolvedCommunityHunts,isArchivedCommunityHunt} from '../src/community-hunt-archive.js';

// Authored native module boundary, not an earned pacing fixture. Hunts, paid
// searches, custody, returns and digestion use their actual owners. The response
// adapter below represents a paid, completed, already-pruned native operation;
// real operation funding/combat/routes are covered by campaign-response-engine.
function fixture(){const s={elapsed:0,biomass:1e6,totalGathered:0,exposure:0,stance:'balanced',flags:{},stats:{spent:0,gathered:0},microbialOrigin:{version:4,stage:'emerged',siteId:'body',cellular:{metabolism:'mixed',adaptation:null}},campaign:{act:1,factions:{cities:{biomass:1e6,spent:0}}},actors:{cities:{supplies:1e6}},forces:{serial:0,operations:[]},event:null,sites:[{id:'body',name:'Body',owned:true,owner:null,discovered:true,health:1,biomass:1e6,population:0,feedstock:1e6,organs:{feeder:8,senses:1},neighbors:['city']},{id:'city',name:'Community',owned:false,owner:'cities',discovered:true,health:1,population:100000,feedstock:1e6,organs:{},neighbors:['body']}]};s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);s.lifeAccount=createLifeAccount(s);s.communityHunting=createCommunityHunting(s);return s;}
const quiet=new WeakSet();
function api(s){return {bodyContexts:{[s.communityHunting.originBodySiteId]:{harvest:quiet.has(s)?0:1,traceRate:quiet.has(s)?0:.04,powerFactor:1}},available:communityHuntAvailable,capture:communityHuntCapture,process:communityHuntProcess,release:communityHuntRelease,event(s,id,a,b,c,d,extra){s.event={id,...extra};},located(s,c){if(s.communityHunting.armedResponses.some(r=>r.caseId===c.id))return;const cost=40,actor=s.campaign.factions.cities;actor.biomass-=cost;actor.spent+=cost;s.communityHunting.armedResponses.push({caseId:c.id,bodySiteId:c.bodySiteId,sourceId:c.communityId,actorId:c.sourceOwnerId,cost,at:s.elapsed,status:'completed',operationId:`o${++s.forces.serial}`});}};}
function tick(s,n=1){for(let i=0;i<n;i++){s.elapsed++;communityHuntLedgerTick(s,1,{onReleased:(state,r)=>communityHuntingCustodyOutcome(state,r.caseId,'released',api(state))});tickCommunityHunting(s,1,api(s));}}
function hunt(s,outcome='processed'){let c=s.communityHunting.cases.find(c=>c.status==='opportunity');let guard=300;while(!c&&guard-->0){tick(s);c=s.communityHunting.cases.find(c=>c.status==='opportunity');}assert.ok(c);const id=c.id;if(outcome!=='witness'){quiet.add(s);if(c.protections.trap){assert.ok(communityHuntingAction(s,'community-hunt',{caseId:id,id:'survey'},api(s)).ok);tick(s,20);}assert.ok(communityHuntingAction(s,'community-hunt',{caseId:id,id:'direct'},api(s)).ok);tick(s,30);quiet.delete(s);}guard=150;while(c.status!=='contact'&&guard-->0)tick(s);assert.equal(c.status,'contact');{const result=communityHuntingEventChoice(s,outcome==='witness'?'display':['released','held'].includes(outcome)?'capture':'attack',api(s));assert.ok(result.ok,`${id}: ${result.message}`);}s.event=null;if(outcome==='held')return id;if(outcome==='released'){assert.ok(communityHuntingAction(s,'community-hunt',{caseId:id,id:'release'},api(s)).ok);}guard=300;while(s.communityHunting.cases.find(c=>c.id===id)?.status!=='located'&&guard-->0)tick(s);assert.equal(s.communityHunting.cases.find(c=>c.id===id)?.status,'located');return id;}
function restore(s){const r=structuredClone(s);r.lifeAccount=restoreLifeAccount(r.lifeAccount,r);r.localHabitat=restoreLocalHabitat(r.localHabitat,r);r.communityHunting=restoreCommunityHunting(r.communityHunting,r);r.communityHuntLedger=restoreCommunityHuntLedger(r.communityHuntLedger,r);return r;}
const metrics=s=>Object.fromEntries(lifeAccountView(s).groups.flatMap(g=>g.metrics).map(m=>[m.id,m.value]));
const retainedSnapshot=s=>({population:s.sites.map(t=>t.population),gut:s.localHabitat.gutKg,input:s.localHabitat.communityInputKg,stats:{...s.stats},banks:structuredClone([s.actors,s.campaign.factions]),capital:communityHuntingPreparedCapital(s),metrics:metrics(s),missing:communityHuntingView(s).communities[0].missing,cases:communityHuntingView(s).communities[0].caseCount});
let cached;
function history(){if(!cached){const s=fixture();for(let i=0;i<70;i++)hunt(s,['processed','released','witness'][i%3]);cached=s;}return structuredClone(cached);}

test('resolved hunts compact core, custody and death receipts together without replaying people, material, budgets or memory',()=>{
 const s=history();assert.ok(s.communityHunting.resolvedArchive);assert.equal(s.communityHunting.resolvedArchive.buckets[0].cases,5);assert.equal(s.communityHunting.cases.filter(c=>c.status==='located').length,65);assert.equal(s.communityHunting.armedResponses.length,65);assert.equal(s.communityHuntLedger.records.length,44);assert.equal(s.lifeAccount.receipts.filter(r=>r.sourceSystem==='community-hunts').length,23);
 const before=retainedSnapshot(s);assert.deepEqual(restore(s),s);assert.deepEqual(retainedSnapshot(restore(s)),before);assert.equal(metrics(s).losses+communityHuntLivingPopulation(s)+s.sites.reduce((n,t)=>n+t.population,0),100000);assert.equal(metrics(s)['community-raw-input'],s.localHabitat.communityInputKg);assert.equal(communityHuntLedgerView(s).processed,metrics(s).consumed);assert.equal(communityHuntLedgerView(s).released,metrics(s)['community-releases']);assert.equal(communityHuntingView(s).history.archivedResolved,5);assert.ok(communityHuntingView(s).communities[0].witnesses>0);
 const unchanged=JSON.stringify(s);assert.equal(compactResolvedCommunityHunts(s),0);assert.equal(JSON.stringify(s),unchanged);
});

test('archived identities cannot be captured, credited or resurrected, while strict cross-owner aggregate tampering fails',()=>{
 const s=history(),id='community-hunt-4';assert.equal(isArchivedCommunityHunt(s,id),true);const before=JSON.stringify(s);assert.equal(communityHuntCapture(s,{caseId:id,communityId:'city',bodySiteId:'body',count:1}).ok,false);assert.equal(recordLifeAccountOutcome(s,{sourceSystem:'community-hunts',sourceId:id,eventId:'consumed',at:s.elapsed,siteId:'body',domainId:null,outcome:'consumed',people:1,coercive:true,legacyLossRef:null}).ok,false);assert.equal(JSON.stringify(s),before);
 for(const mutate of [r=>r.communityHunting.resolvedArchive.ranges[0][1]++,r=>r.communityHunting.resolvedArchive.buckets[0].missing++,r=>r.communityHunting.resolvedArchive.buckets[0].spentKg++,r=>r.communityHunting.resolvedArchive.buckets[0].funding[0].cost++,r=>r.communityHuntLedger.resolvedArchive.buckets[0].rawInputKg+=45,r=>r.lifeAccount.resolvedArchive.buckets[0].people++,r=>delete r.communityHunting.resolvedArchive,r=>delete r.communityHuntLedger.resolvedArchive,r=>delete r.lifeAccount.resolvedArchive,r=>r.communityHunting.cases[0].id=id,r=>r.communityHunting.communities[0].knownBodySiteIds=[]]){const r=structuredClone(s);mutate(r);assert.throws(()=>restore(r));}
});

test('cold cases, living custody, unresolved returns and still-retained native operations stay exact',()=>{
 const s=history();
 // Prevent normal retirement while ten more native witness cycles finish.
 s.forces.operations=s.communityHunting.armedResponses.map(r=>({id:r.operationId,status:'withdrawn'}));
 for(let i=0;i<10;i++)hunt(s,'witness');
 const processed=s.communityHunting.cases.find(c=>c.outcome==='processed'&&c.status==='located'),released=s.communityHunting.cases.find(c=>c.outcome==='released'&&c.status==='located'),witness=s.communityHunting.cases.find(c=>c.outcome==='witness'&&c.status==='located');
 // Policy-only authored boundaries: no tick is allowed to reopen the cold case.
 processed.status='cold';processed.locationKnown=false;released.outcome='captured';
 const retainedOp=s.communityHunting.armedResponses.find(r=>r.caseId===witness.id).operationId;s.forces.operations=[{id:retainedOp,status:'withdrawn'}];
 const pinned=structuredClone([processed,released,witness]);assert.ok(compactResolvedCommunityHunts(s)>0);
 for(const c of pinned)assert.deepEqual(s.communityHunting.cases.find(r=>r.id===c.id),c);
 assert.ok(s.communityHuntLedger.records.some(r=>r.caseId===released.id));
});

test('old v2 core and v1 custody shapes remain unchanged until the first eligible compaction',()=>{
 const s=fixture();hunt(s);assert.equal(Object.hasOwn(s.communityHunting,'resolvedArchive'),false);assert.equal(Object.hasOwn(s.communityHuntLedger,'resolvedArchive'),false);assert.equal(Object.hasOwn(s.lifeAccount,'resolvedArchive'),false);assert.deepEqual(restore(s),s);
});

test('A33 nine thousand further resolved hunts stay bounded, preserve exact totals and allow the next capture',()=>{
 // Explicit authored long-history boundary: clone one legal preparation/search
 // timeline and debit its stated costs. Every repeated capture and consumption
 // still runs through the real population, custody, food and death transaction.
 const s=history(),template=structuredClone(s.communityHunting.cases.find(c=>c.outcome==='processed'&&c.status==='located')),initial=metrics(s),population=s.sites[1].population,oldCases=communityHuntingView(s).history.total;
 s.sites.push({id:'other',name:'Remote body',owned:true,owner:null,discovered:true,health:1,biomass:1e6,population:0,feedstock:0,organs:{feeder:8,senses:1},neighbors:['city']});s.sites[1].neighbors.push('other');s.communityHunting.communities[0].knownBodySiteIds.push('other');
 const start=performance.now();let maximum=0;
 for(let i=0;i<9000;i++){
  const c=structuredClone(template),delta=s.elapsed+1-c.createdAt;c.id=`community-hunt-${++s.communityHunting.serial}`;for(const k of ['createdAt','choiceAt','coldAt','capitalEndedAt'])if(c[k]!==null)c[k]+=delta;for(const a of c.actions)a.at+=delta;for(const r of c.searches){r.startedAt+=delta;r.endedAt+=delta;}s.elapsed=Math.max(c.choiceAt,...c.searches.map(r=>r.endedAt));c.outcome=null;if(i%2){c.bodySiteId='other';c.routePath=['other','city'];}s.communityHunting.cases.push(c);
  const q=s.communityHunting.communities[0];q.opportunities++;s.stats.spent+=c.spentKg;s.sites.find(t=>t.id===c.bodySiteId).biomass-=c.spentKg;s.communityHunting.spentKg+=c.spentKg;
  for(const r of c.searches){q.suppliesSpent+=r.cost;s.actors.cities.supplies-=r.cost;q.funding.push({at:r.startedAt,kind:'search',cost:r.cost,actorId:r.actorId,budget:r.budget,caseId:c.id});}
  assert.ok(communityHuntCapture(s,{caseId:c.id,communityId:c.communityId,bodySiteId:c.bodySiteId,count:c.count}).ok);c.outcome='captured';assert.ok(communityHuntProcess(s,{caseId:c.id}).ok);c.outcome='processed';api(s).located(s,c);
  maximum=Math.max(maximum,s.communityHunting.cases.length);if(i%100===99)compactResolvedCommunityHunts(s);
 }
 assert.ok(maximum<=167);assert.equal(s.communityHunting.resolvedArchive.ranges.length,3,'one live opportunity splits the bounded complement, not nine thousand IDs');assert.equal(s.communityHunting.resolvedArchive.buckets.length,2);assert.equal(s.communityHuntLedger.resolvedArchive.buckets.length,2);assert.equal(s.lifeAccount.resolvedArchive.buckets.length,2);assert.equal(s.communityHunting.cases.length,67);assert.equal(s.communityHuntLedger.records.length,66);assert.equal(s.lifeAccount.receipts.length,66);assert.equal(metrics(s).consumed-initial.consumed,9000*template.count);assert.equal(population-s.sites[1].population,9000*template.count);assert.equal(communityHuntingView(s).history.total,oldCases+9000);assert.equal(metrics(s)['community-raw-input'],s.localHabitat.communityInputKg+s.communityHuntLedger.digestion[0].inputKg);assert.deepEqual(restore(s),s);
 const serialized=JSON.stringify(s);assert.ok(serialized.length<200000,`bounded save has ${serialized.length} characters`);const next=s.communityHunting.cases.find(c=>c.outcome===null);assert.ok(next);assert.ok(communityHuntCapture(s,{caseId:next.id,communityId:next.communityId,bodySiteId:next.bodySiteId,count:next.count}).ok);assert.ok(performance.now()-start<15000,'bounded retention work must not scale with discarded lifetime cases');
});


test('the compaction commit itself leaves exact food, populations, memory, capital and every bank unchanged',()=>{
 const s=history();s.forces.operations=s.communityHunting.armedResponses.map(r=>({id:r.operationId,status:'withdrawn'}));for(let i=0;i<9;i++)hunt(s,['processed','released','witness'][i%3]);s.forces.operations=[];const before=retainedSnapshot(s),count=s.communityHunting.cases.length;assert.ok(compactResolvedCommunityHunts(s)>0);assert.ok(s.communityHunting.cases.length<count);assert.deepEqual(retainedSnapshot(s),before);assert.deepEqual(restore(s),s);
});


test('full engine restore preserves an active regional promise, rebases observer cursors and detects later native harm',()=>{
 // Authored physical setup, never an earned campaign claim. The subsequent
 // cases, civic debits, native care, story decisions and harm are real actions.
 const s=createGame('hollow',{initializeMicrobial:false});s.event=null;s.paused=false;s.flags.encounter=true;s.discoveries.push('language');s.campaign.act=2;
 const body=s.sites.find(t=>t.id==='city'),source=s.sites.find(t=>t.id==='quarry');Object.assign(body,{owned:true,owner:null,discovered:true,population:0,health:1,biomass:1e6});Object.assign(source,{owned:false,owner:'cities',discovered:true,population:100000,health:1,industry:10});
 for(const [id,n,cost]of [['feeder',8,30],['senses',1,20],['collector',8,30],['heart',1,100]]){body.organs[id]=n;body.organCosts[id]=Array(n).fill(cost);}s.campaign.factions.cities.biomass=1e6;s.communityHunting=createCommunityHunting({...s,microbialOrigin:{siteId:'city'}});
 assert.equal(s.communityHunting.originCommunityId,'quarry');for(let i=0;i<70;i++)hunt(s,'processed');const heldId=hunt(s,'held');
 // Explicit legacy observation boundary: prospective observer initialization
 // starts at the real current cursor, not a fabricated claim to old witnessing.
 s.humanAgendas=createHumanAgendas(s);const command=(a,p)=>{const r=act(s,a,p);assert.ok(r.ok,r.message);return r;};
 command('life-planet-care',{siteId:'city',enabled:true});
 const advance=n=>{for(let i=0;i<n*4;i++){if(s.lifeStory?.pending)command('life-story-defer');s.paused=false;step(s,.25);assert.equal(s.event,null);}};advance(1);
 const storyApi={command:(state,a,p)=>act(state,a,p)},decide=(scene,choice)=>{earthPressureStoryTick(s,{},1,storyApi);command('earth-pressure-story-open',{id:scene});command('earth-pressure-story-choice',{id:choice,option:choice});};
 decide('pressure-antarctic-01','record');advance(61);decide('pressure-antarctic-02','stop');
 const p=s.earthPressureStory.commitments[0];assert.equal(p.status,'active');assert.ok(s.communityHunting.resolvedArchive.buckets[0].cases>0);assert.equal(p.afterReceipt,s.lifeAccount.receipts.length);assert.equal(s.humanAgendas.cursors.life,s.lifeAccount.receipts.length);
 const plain=x=>JSON.parse(JSON.stringify(x));assert.deepEqual(restoreGame(plain(s)),plain(s));
 command('community-hunt',{id:'process',caseId:heldId});
 // No fabricated occurrence time: this authoritative receipt is after the
 // promise's rebased cursor. The native observer and promise owners consume it.
 observeHumanAgendas(s);earthPressureStoryTick(s,{},.25,storyApi);assert.equal(s.earthPressureStory.commitments[0].status,'failed');assert.match(s.earthPressureStory.commitments[0].reason,/population-loss/);assert.deepEqual(restoreGame(plain(s)),plain(s));
});

test('active index consumers rebase without skipping future harm and exact external evidence remains pinned',()=>{
 const s=history();s.forces.operations=s.communityHunting.armedResponses.map(r=>({id:r.operationId,status:'withdrawn'}));for(let i=0;i<9;i++)hunt(s,'processed');s.forces.operations=[];
 const pin=s.communityHunting.cases.find(c=>c.id==='community-hunt-10'),count=s.lifeAccount.receipts.length;
 // Authored exact consumer boundary: native schema/dispatch is separately
 // exercised by the full-engine promise test. These are real cursor semantics.
 s.humanAgendas={cursors:{life:count},evidence:[{source:{system:'life',id:`community-hunts:${pin.id}`,event:'consumed'}}]};
 s.earthObservers={people:[{status:'unlocated',receiptCursor:count,entries:[{sourceId:pin.id}]}]};
 s.livingEarthStory={promises:[{status:'active',siteId:'body',afterReceipt:count}]};
 s.earthPressureStory={commitments:[{status:'active',siteId:'body',afterReceipt:count}]};
 const before=s.lifeAccount.receipts.map(e=>e.sourceId);assert.ok(compactResolvedCommunityHunts(s)>0);const after=s.lifeAccount.receipts.map(e=>e.sourceId),removed=before.length-after.length;assert.ok(removed>0);assert.ok(s.communityHunting.cases.some(c=>c.id===pin.id));assert.ok(after.includes(pin.id));
 for(const n of [s.humanAgendas.cursors.life,s.earthObservers.people[0].receiptCursor,s.livingEarthStory.promises[0].afterReceipt,s.earthPressureStory.commitments[0].afterReceipt])assert.equal(n,count-removed);
 const next=s.communityHunting.cases.find(c=>c.outcome===null);assert.ok(communityHuntCapture(s,{caseId:next.id,communityId:next.communityId,bodySiteId:next.bodySiteId,count:next.count}).ok);next.outcome='captured';assert.ok(communityHuntProcess(s,{caseId:next.id}).ok);next.outcome='processed';
 assert.equal(s.lifeAccount.receipts.slice(s.humanAgendas.cursors.life)[0].sourceId,next.id);assert.equal(s.lifeAccount.receipts.slice(s.earthPressureStory.commitments[0].afterReceipt)[0].sourceId,next.id);
});

test('unobserved receipts and active native path/progress windows are never compressed as generic history',()=>{
 const s=history();s.forces.operations=s.communityHunting.armedResponses.map(r=>({id:r.operationId,status:'withdrawn'}));for(let i=0;i<9;i++)hunt(s,'processed');s.forces.operations=[];
 s.humanAgendas={cursors:{life:0},evidence:[]};const before=JSON.stringify(s.lifeAccount.receipts),pending=s.communityHunting.cases.filter(c=>c.outcome==='processed').map(c=>c.id);compactResolvedCommunityHunts(s);assert.equal(JSON.stringify(s.lifeAccount.receipts),before);for(const id of pending)assert.ok(s.communityHunting.cases.some(c=>c.id===id));
 s.humanAgendas.cursors.life=s.lifeAccount.receipts.length;s.elapsed+=61;s.hungerPaths={journeys:[{siteId:'body',receipt:{siteId:'body',system:'incorporation',startedAt:0}}]};assert.equal(compactResolvedCommunityHunts(s),0);
 s.hungerPaths.journeys=[];s.elapsed+=61;s.predatoryCampaign={campaigns:[{siteId:'body',startedAt:0}]};assert.equal(compactResolvedCommunityHunts(s),0);
 s.predatoryCampaign.campaigns=[];s.elapsed+=61;assert.ok(compactResolvedCommunityHunts(s)>0);
});


test('all-time local harm projections include archived victims without adding living people',()=>{
 const s=history(),consumed=metrics(s).consumed;assert.equal(bodyCutawayView(s,{},'body').identityLosses,consumed);assert.equal(predatoryCampaignEvidence(s,'body').consumed,consumed);const view={presentation:{mapSites:[{id:'body',information:{current:true}}]},planetaryScale:{regions:[{id:'site:body',siteId:'body'}]}};assert.equal(approachAccountView(s,view).identityRegions['site:body'].identityDeaths,consumed);
});
