import {createPredatoryGrowth,predatoryGrowthAction,tickPredatoryGrowth} from '../src/predatory-growth.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createCommunityHunting,tickCommunityHunting,communityHuntingAction,communityHuntingEventChoice,communityHuntingView,restoreCommunityHunting,communityHuntingPreparedCapital,communityHuntingLocalEvidence,communityHuntingCustodyOutcome,COMMUNITY_HUNT_TERMS} from '../src/community-hunting.js';
import {communityHuntAvailable,communityHuntCapture,communityHuntProcess,communityHuntRelease,communityHuntLivingPopulation,communityHuntLedgerTick,communityHuntRescueOptions,communityHuntProcessReason,communityHuntReleaseReason,restoreCommunityHuntLedger} from '../src/community-hunt-ledger.js';
import {createLocalHabitat,startLocalHabitat} from '../src/local-habitat.js';
import {createLifeAccount} from '../src/life-account.js';

// Authored, bounded module scenarios. No claim of earned campaign/pacing evidence.
function fixture({multi=false, supplies=4000, known=false}={}) {
  const s={elapsed:0,biomass:2000,totalGathered:0,exposure:0,stance:'conceal',flags:{},stats:{spent:0,gathered:0},microbialOrigin:{version:4,stage:'emerged',siteId:'hollow',cellular:{metabolism:'mixed',adaptation:null}},campaign:{act:1,factions:{}},actors:{cities:{supplies},renewal:{supplies:4000},directorate:{supplies:80,assault:0,investigation:0,defeated:false,knownSites:[]}},event:null,log:[],sites:[
    {id:'hollow',name:'First body',owned:true,owner:null,discovered:true,health:1,biomass:2000,population:0,feedstock:1000,organs:{feeder:8,senses:1},neighbors:['city']},
    {id:'city',name:'Research community',owned:false,owner:'cities',discovered:known,health:1,biomass:0,population:180,feedstock:1000,organs:{},neighbors:['hollow']},
  ]};
  if(multi)s.sites.push({id:'second',name:'Second body',owned:true,owner:null,discovered:true,health:1,biomass:2000,population:0,feedstock:1000,organs:{feeder:8,senses:1},neighbors:['village']},{id:'village',name:'Other community',owned:false,owner:'renewal',discovered:true,health:1,biomass:0,population:30,feedstock:1000,organs:{},neighbors:['second']});
  s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);s.lifeAccount=createLifeAccount(s);s.communityHunting=createCommunityHunting(s);return s;
}
function api(s, overrides={}) {
  const bodyContexts=Object.fromEntries(s.sites.filter(t=>t.owned).map(t=>[t.id,{harvest:0,traceRate:0,powerFactor:1}]));
  return {bodyContexts,available:communityHuntAvailable,capture:communityHuntCapture,process:communityHuntProcess,release:communityHuntRelease,processReason:communityHuntProcessReason,releaseReason:communityHuntReleaseReason,rescueOptions:communityHuntRescueOptions,note(s,text){s.log.push(text);},event(s,id,eyebrow,title,body,choices,extra){s.event={id,eyebrow,title,body,choices,...extra};},...overrides};
}
function tick(s,n=1,a=api(s)){for(let i=0;i<n;i++){s.elapsed++;tickCommunityHunting(s,1,a);}}
function offered(s,a=api(s)){tick(s,1,a);return s.communityHunting.cases.find(c=>!c.external&&c.status==='opportunity');}
function act(s,c,id,a=api(s),extra={}){return communityHuntingAction(s,'community-hunt',{caseId:c.id,id,...extra},a);}
function prep(s,c,a=api(s)){assert.equal(act(s,c,'direct',a).ok,true);tick(s,60,a);assert.equal(c.method,'direct');}
function contact(s,c,a=api(s)){a={...a,bodyContexts:{...a.bodyContexts,[c.bodySiteId]:{harvest:1,traceRate:.04,powerFactor:1}}};let limit=200;while(c.status==='opportunity'&&limit-->0)tick(s,1,a);assert.equal(c.status,'contact');assert.equal(s.event.caseId,c.id);return a;}
function choose(s,id,a=api(s)){const r=communityHuntingEventChoice(s,id,a);if(r?.ok)s.event=null;return r;}
function exact(s){assert.deepEqual(restoreCommunityHunting(s.communityHunting,s),s.communityHunting);if(s.communityHuntLedger)assert.deepEqual(restoreCommunityHuntLedger(s.communityHuntLedger,s),s.communityHuntLedger);}
function hunt(s,id='capture'){const c=offered(s);prep(s,c);contact(s,c);assert.equal(choose(s,id).ok,true);return c;}
function clean(s,c){while(c.evidence.feeding>0||c.evidence.residue>0)assert.equal(act(s,c,'purge').ok,true);}
function cold(s,c){clean(s,c);tick(s,c.checkInSeconds);assert.equal(c.status,'search');tick(s,180);assert.equal(c.status,'cold');}

test('A02 real nearby source can remain anonymous; no arbitrary distant population or fabricated source',()=>{
  const s=fixture(),before=s.sites[1].population,c=offered(s);assert.equal(c.communityId,'city');assert.equal(c.count,1);assert.equal(s.sites[1].population,before);const v=communityHuntingView(s);assert.equal(v.communities[0].name,'Nearby station');assert.equal(v.communities[0].population,null);exact(s);
  const far=fixture();far.sites[0].neighbors=[];assert.equal(offered(far),undefined);assert.equal(far.communityHunting.communities.length,0);
  const none=fixture();none.sites[1].population=0;assert.equal(offered(none),undefined);
});

test('A02 legacy evasion imports one historical external case without population or food replay',()=>{
  const s=fixture();s.elapsed=100;s.firstContact={siteId:'hollow',phase:'evaded',startedAt:10,resolvedAt:60,choice:'attack',suppliesCommitted:40,hunt:{evidence:{feeding:0,residue:0,witness:0}}};s.communityHunting=createCommunityHunting(s);const before={population:s.sites[1].population,gut:s.localHabitat.gutKg,receipts:s.lifeAccount.receipts.length};tick(s);const old=s.communityHunting.cases[0];assert.equal(old.external,true);assert.equal(old.missing,1);assert.deepEqual({population:s.sites[1].population,gut:s.localHabitat.gutKg,receipts:s.lifeAccount.receipts.length},before);tick(s,46);assert.equal(s.communityHunting.cases.filter(c=>c.external).length,1);assert.ok(s.communityHunting.cases.some(c=>!c.external));exact(s);
});

test('A07 late paid preparation remains a legal exact save at contact and cannot complete while decision is paused',()=>{
  const s=fixture(),c=offered(s),a=api(s,{bodyContexts:{hollow:{harvest:1,traceRate:.04,powerFactor:1}}});tick(s,79,a);assert.equal(c.remaining,1);assert.equal(act(s,c,'direct').ok,true);const spent=s.stats.spent;exact(s);tick(s,1,a);assert.equal(c.status,'contact');assert.equal(c.preparation.remaining,29);assert.equal(communityHuntingPreparedCapital(s).constructionKg,10);exact(s);assert.equal(choose(s,'capture').ok,false);assert.equal(s.stats.spent,spent);assert.equal(choose(s,'withdraw').ok,true);assert.equal(c.capitalState,'lost');assert.equal(communityHuntingPreparedCapital(s).totalKg,0);assert.equal(communityHuntingPreparedCapital(s).lostKg,10);exact(s);
});

test('A07 prepared capital is construction, then tissue, then spent exactly once on capture',()=>{
  const s=fixture(),c=offered(s);assert.equal(act(s,c,'direct').ok,true);assert.equal(communityHuntingPreparedCapital(s).constructionKg,10);tick(s,30);assert.equal(communityHuntingPreparedCapital(s).tissueKg,10);contact(s,c);exact(s);assert.equal(choose(s,'capture').ok,true);assert.equal(s.sites[1].population,179);assert.equal(communityHuntLivingPopulation(s),1);assert.equal(s.localHabitat.gutKg,0);assert.equal(communityHuntingPreparedCapital(s).totalKg,0);assert.equal(communityHuntingPreparedCapital(s).consumedKg,10);exact(s);s.event={id:'community-hunt',caseId:c.id,bodySiteId:c.bodySiteId};assert.equal(choose(s,'capture').ok,false);assert.equal(s.sites[1].population,179);s.event=null;
});

test('A03 body-local cold case reopens on fresh evidence without erasing missing people or refunding a search',()=>{
  const s=fixture(),c=hunt(s);cold(s,c);const paid=c.suppliesCommitted;assert.equal(paid,40);assert.equal(c.missing,1);assert.equal(c.locationKnown,false);const bodyBefore=s.sites[0].biomass;assert.equal(communityHuntingLocalEvidence(s,{kind:'flush',nodeId:s.localHabitat.nodes[0].id,kg:12},api(s)),true);assert.equal(s.sites[0].biomass,bodyBefore);tick(s);assert.equal(c.status,'report');tick(s);assert.equal(c.status,'search');assert.equal(c.suppliesCommitted,80);assert.equal(c.reopenCount,1);assert.equal(c.missing,1);exact(s);
});

test('A09 multiple physical bodies advance only their own routes and evidence',()=>{
  const s=fixture({multi:true}),a=api(s);tick(s,2,a);const first=s.communityHunting.cases.find(c=>c.bodySiteId==='hollow'),second=s.communityHunting.cases.find(c=>c.bodySiteId==='second');assert.ok(first&&second);const prior=first.remaining;
  s.stance='balanced';a.bodyContexts.second={harvest:1,traceRate:.04,powerFactor:1};tick(s,10,a);assert.equal(first.remaining,prior);assert.equal(first.evidence.feeding,0);assert.ok(second.remaining<80);assert.ok(second.evidence.feeding>0);assert.equal(communityHuntingView(s).opportunities.length,2);exact(s);
});

test('A09 route or source authority loss cancels only the affected routine and retains exact paid loss',()=>{
  for(const change of [s=>s.sites[0].neighbors=[],s=>s.sites[1].owner='renewal',s=>s.sites[1].owned=true,s=>s.sites[1].population=0]){
    const s=fixture({multi:true}),c=offered(s);prep(s,c);const paid=s.stats.spent,people=s.sites[1].population;change(s);tick(s);assert.equal(c.status,'closed');assert.equal(c.outcome,'avoided');assert.equal(c.capitalState,'lost');assert.equal(s.stats.spent,paid);assert.equal(s.sites[1].population,change.toString().includes('population=0')?0:people);assert.ok(s.communityHunting.cases.some(c=>c.bodySiteId==='second'&&c.status==='opportunity'));exact(s);
  }
});

test('A09 unavailable body context cannot monopolize other communities or silently refund preparation',()=>{
  const s=fixture({multi:true}),c=offered(s);prep(s,c);const a=api(s);delete a.bodyContexts.hollow;tick(s,60,a);assert.equal(c.status,'closed');assert.equal(c.capitalState,'lost');assert.match(c.blockedReason,/unavailable/);assert.ok(s.communityHunting.cases.some(c=>c.bodySiteId==='second'&&c.status==='opportunity'));exact(s);
});

test('A09 authority and route guards are rechecked before spending and stale arrival capture',()=>{
  const s=fixture(),c=offered(s),before=structuredClone(s);assert.equal(act(s,c,'direct',api(s,{authorityReason:()=> 'This mind is independent.'})).ok,false);assert.deepEqual(s,before);prep(s,c);contact(s,c);s.sites[0].neighbors=[];assert.equal(choose(s,'capture').ok,false);assert.equal(choose(s,'display').ok,false);assert.equal(choose(s,'withdraw').ok,true);assert.equal(s.sites[1].population,180);exact(s);
});

test('A10 real source treasury pays search and persistent precautions once, not an unrelated community',()=>{
  const s=fixture({multi:true}),c=hunt(s);clean(s,c);tick(s,c.checkInSeconds);const q=s.communityHunting.communities.find(q=>q.id==='city'),other=s.communityHunting.communities.find(q=>q.id==='village');assert.equal(q.suppliesSpent,60);assert.equal(q.protections.buddy,true);assert.equal(q.protections.checkIns,true);assert.equal(other.suppliesSpent,0);assert.equal(other.threat,0);assert.equal(other.knowledge,'none');const paid=q.suppliesSpent;tick(s,10);assert.equal(q.suppliesSpent,paid);exact(s);
});

test('A10 danger cannot create free searches or invent a missing budget',()=>{
  const s=fixture({supplies:0}),c=hunt(s);tick(s,c.checkInSeconds);const q=s.communityHunting.communities[0];assert.equal(q.threat,1);assert.equal(q.knowledge,'unusual');assert.equal(q.suppliesSpent,0);assert.equal(c.status,'report');assert.equal(c.locationKnown,false);assert.equal(communityHuntingView(s).communities[0].capacity.canSearch,false);tick(s,100);assert.ok(s.communityHunting.cases.some(r=>r!==c&&r.status==='opportunity'),'unfunded old report cannot indefinitely block necessary routines');exact(s);
});

test('A10 direct preparation needs local operating tendrils and allocated power; buddy protection affects count and price',()=>{
  const s=fixture(),c=hunt(s);cold(s,c);const next=s.communityHunting.cases.find(r=>r!==c&&r.status==='opportunity');assert.equal(next.count,2);assert.equal(next.checkInSeconds,15);assert.equal(act(s,next,'direct').ok,true);assert.equal(next.capitalKg,17);const a=api(s);a.bodyContexts.hollow.powerFactor=0;tick(s,10,a);assert.equal(next.preparation.remaining,38);s.distributedBody={sleepers:[{siteId:'hollow',organId:'feeder',amount:8}]};a.bodyContexts.hollow.powerFactor=1;tick(s,10,a);assert.equal(next.preparation.remaining,38);s.distributedBody.sleepers=[];tick(s,38,a);assert.equal(next.capitalState,'ready');exact(s);
});

test('A11 exact body knowledge retries funding hook without global omniscience and exposes actual armed receipt',()=>{
  const s=fixture({multi:true}),c=offered(s);prep(s,c);contact(s,c);const a=api(s,{located(state,row){const m=state.communityHunting,d=state.actors.directorate;if(m.armedResponses.some(r=>r.caseId===row.id)||d.supplies<30)return;d.supplies-=30;d.assault=150;m.armedCaseId=row.id;m.armedTargetId=row.bodySiteId;m.armedResponses.push({caseId:row.id,bodySiteId:row.bodySiteId,actorId:'directorate',cost:30,at:state.elapsed,status:'committed'});}});s.actors.directorate.supplies=0;assert.equal(choose(s,'display',a).ok,true);assert.equal(c.locationKnown,true);assert.equal(s.communityHunting.armedResponses.length,0);s.actors.directorate.supplies=30;tick(s,1,a);assert.equal(s.communityHunting.armedResponses.length,1);assert.equal(s.communityHunting.armedTargetId,'hollow');tick(s,2,a);assert.equal(s.communityHunting.armedResponses.length,1);const view=communityHuntingView(s);assert.match(view.communities.find(q=>q.id==='city').responseLabel,/armed response/);assert.equal(view.communities.find(q=>q.id==='village').knowledge,'none');assert.equal(view.armedResponses[0].remaining,150);exact(s);
});

test('custody pending return does not publish a witness or return people until actual arrival',()=>{
  const s=fixture(),c=hunt(s);const result=act(s,c,'release');assert.equal(result.ok,true);if(result.pending){assert.equal(c.outcome,'captured');assert.equal(c.evidence.witness,0);s.elapsed+=60;communityHuntLedgerTick(s,60,{onReleased:(state,r)=>communityHuntingCustodyOutcome(state,r.caseId,'released',api(state))});}assert.equal(c.outcome,'released');assert.equal(c.missing,0);assert.equal(c.evidence.witness,1);assert.equal(s.sites[1].population,180);assert.equal(communityHuntLivingPopulation(s),0);exact(s);
});

test('disposal before an encounter leaves physical body evidence without fake people, food, or discovered sites',()=>{
  const s=fixture(),before=structuredClone({population:s.sites[1].population,biomass:s.sites[0].biomass,gut:s.localHabitat.gutKg});assert.equal(communityHuntingLocalEvidence(s,{kind:'sever',nodeId:s.localHabitat.nodes[0].id,kg:10}),true);const c=offered(s);assert.equal(c.evidence.residue,3.5);assert.equal(c.locationKnown,false);assert.equal(s.sites[1].discovered,false);assert.deepEqual({population:s.sites[1].population,biomass:s.sites[0].biomass,gut:s.localHabitat.gutKg},before);exact(s);
});

test('settlement handoff names only actual discovered target/source and never launches an abstract raid',()=>{
  const hidden=fixture();offered(hidden);assert.equal(communityHuntingView(hidden).escalation.action,null);const s=fixture({known:true});offered(s);const e=communityHuntingView(s).escalation;assert.equal(e.action,'community-hunt-raid-review');assert.deepEqual(e.payload,{sourceId:'hollow',siteId:'city'});assert.equal(s.sites[1].population,180);assert.equal(s.stats.spent,0);assert.match(e.readinessReason,/supplied formations/);
});

test('bounded avoided history preserves paid summaries and never compacts missing/custody identities',()=>{
  const s=fixture(),held=hunt(s);tick(s,held.checkInSeconds+180);assert.equal(held.status,'located');for(let i=0;i<40;i++){const c=s.communityHunting.cases.find(c=>c.status==='opportunity');assert.ok(c);prep(s,c);contact(s,c);assert.equal(choose(s,'withdraw').ok,true);tick(s,110);}assert.equal(s.communityHunting.cases.find(c=>c.id===held.id),held);assert.equal(held.missing,1);assert.equal(s.communityHunting.archive.avoidedCases,8);assert.ok(s.communityHunting.archive.spentKg>0);assert.equal(s.communityHunting.cases.filter(c=>c.outcome==='avoided').length,32);assert.ok(communityHuntingPreparedCapital(s).lostKg>=40*17);exact(s);
});

test('strict restore rejects forged capital, lost paid summaries, changed witness evidence and duplicate active body routes',()=>{
  const s=fixture(),c=offered(s);prep(s,c);exact(s);for(const mutate of [m=>m.cases[0].capitalKg++,m=>m.cases[0].capitalState='consumed',m=>m.archive.spentKg++,m=>m.cases[0].evidence.witness=1,m=>m.cases[0].sourceOwnerId='',m=>m.cases[0].routePath=['city','hollow']]){const raw=structuredClone(s.communityHunting);mutate(raw);assert.throws(()=>restoreCommunityHunting(raw,s));}
});

test('v1 frozen draft preparation migrates without replaying costs or changing a held person',()=>{
  const s=fixture(),c=hunt(s),raw=structuredClone(s.communityHunting),spent=s.stats.spent,pop=s.sites[1].population;raw.version=1;delete raw.archive;delete raw.localEvidence;for(const r of raw.cases)for(const key of ['sourceOwnerId','routePath','unavailableSeconds','blockedReason','capitalKg','capitalState','capitalEndedAt'])delete r[key];const restored=restoreCommunityHunting(raw,s);assert.equal(restored.version,2);assert.equal(restored.cases[0].capitalState,'consumed');assert.equal(restored.cases[0].outcome,'captured');assert.equal(s.stats.spent,spent);assert.equal(s.sites[1].population,pop);
});

test('A10 repeated real losses fund escorts and traps once and change the next actual group requirements',()=>{
  const s=fixture();const first=hunt(s,'attack');tick(s,first.checkInSeconds+180);let q=s.communityHunting.communities[0];
  const second=s.communityHunting.cases.find(c=>c.status==='opportunity');assert.equal(second.count,2);prep(s,second);contact(s,second);assert.equal(choose(s,'attack').ok,true);tick(s,second.checkInSeconds+180);assert.equal(q.threat,3);assert.equal(q.protections.escort,true);
  const third=s.communityHunting.cases.find(c=>c.status==='opportunity');assert.equal(third.count,3);assert.equal(third.protections.escort,true);prep(s,third);contact(s,third);assert.equal(choose(s,'attack').ok,true);tick(s,third.checkInSeconds+180);assert.equal(q.threat,6);assert.equal(q.protections.trap,true);
  const fourth=s.communityHunting.cases.find(c=>c.status==='opportunity');assert.equal(fourth.protections.trap,true);assert.equal(fourth.count,3);assert.equal(act(s,fourth,'survey').ok,true);tick(s,20);assert.equal(fourth.surveyed,true);prep(s,fourth);contact(s,fourth);assert.equal(choose(s,'capture').ok,true);assert.equal(s.sites[1].population,171);assert.equal(s.lifeAccount.receipts.length,3);assert.equal(s.localHabitat.communityInputKg,270);for(const id of ['checkIns','buddy','escort','trap'])assert.equal(q.funding.filter(f=>f.kind===id).length,1);exact(s);
});

test('A10 unprobed funded trap prevents capture, without consuming ready capital or touching people',()=>{
  const s=fixture();for(let i=0;i<3;i++){const prior=i===0?offered(s):s.communityHunting.cases.find(c=>c.status==='opportunity');prep(s,prior);contact(s,prior);assert.equal(choose(s,'attack').ok,true);tick(s,prior.checkInSeconds+180);}const c=s.communityHunting.cases.find(c=>c.status==='opportunity');assert.equal(c.protections.trap,true);prep(s,c);contact(s,c);const before={people:s.sites[1].population,capital:communityHuntingPreparedCapital(s).totalKg};assert.equal(choose(s,'capture').ok,false);assert.deepEqual({people:s.sites[1].population,capital:communityHuntingPreparedCapital(s).totalKg},before);assert.equal(choose(s,'withdraw').ok,true);exact(s);
});

test('A11 native source force receipt binds one actual operation and ignores unrelated Directorate defeat',()=>{
  const s=fixture(),c=offered(s);prep(s,c);contact(s,c);s.actors.directorate.defeated=true;assert.equal(choose(s,'display').ok,true);
  s.forces={serial:1,operations:[{id:'o1',actorId:'cities',sourceId:'city',targetId:'hollow',startedAt:s.elapsed,status:'moving',duration:120,progress:12}]};
  s.communityHunting.armedResponses.push({caseId:c.id,bodySiteId:'hollow',sourceId:'city',actorId:'cities',cost:110,at:s.elapsed,status:'committed',operationId:'o1'});exact(s);const view=communityHuntingView(s);assert.equal(view.armedResponses[0].phase,'moving');assert.equal(view.armedResponses[0].remaining,108);assert.match(view.communities[0].responseLabel,/moving/);
  const bad=structuredClone(s.communityHunting);bad.armedResponses[0].sourceId='hollow';assert.throws(()=>restoreCommunityHunting(bad,s));s.communityHunting.armedResponses[0].status='completed';s.forces.operations=[];exact(s);
});

test('A09 paid preparation loss is irreversible, counted once, and does not resurrect if the body returns',()=>{
  const s=fixture(),c=offered(s);prep(s,c);s.sites[0].health=0;tick(s);assert.equal(c.capitalState,'lost');assert.equal(s.stats.lost,10);const paid=s.stats.spent;s.sites[0].health=1;tick(s,5);assert.equal(s.stats.lost,10);assert.equal(s.stats.spent,paid);assert.equal(communityHuntingPreparedCapital(s).totalKg,0);exact(s);
});

test('A33 read model is bounded while retaining every missing record and all paid histories in owner state',()=>{
  const s=fixture(),c=hunt(s);cold(s,c);const model=structuredClone(c);s.communityHunting.cases=[];s.communityHunting.communities[0].funding=[];
  // Explicit synthetic dense projection probe, not a saved/earned campaign.
  for(let i=1;i<=4000;i++)s.communityHunting.cases.push({...structuredClone(model),id:`community-hunt-${i}`,status:'cold',outcome:'processed'});
  const start=performance.now(),v=communityHuntingView(s),duration=performance.now()-start;assert.equal(v.cases.length,COMMUNITY_HUNT_TERMS.visibleHistory);assert.equal(v.history.missingRecords,4000);assert.equal(v.history.omitted,4000-COMMUNITY_HUNT_TERMS.visibleHistory);assert.equal(s.communityHunting.cases.length,4000);assert.ok(duration<1000,`bounded read projection took ${duration}ms`);
});


test('A11 terminal native responses stop pinning operations without rearming the same case',()=>{
  for(const terminal of ['won','lost','withdrawn']){
    const s=fixture(),c=offered(s);contact(s,c);assert.equal(choose(s,'display').ok,true);
    s.forces={serial:1,operations:[{id:'o1',actorId:'cities',sourceId:'city',targetId:'hollow',startedAt:s.elapsed,status:terminal,duration:120,progress:120}]};
    s.communityHunting.armedResponses.push({caseId:c.id,bodySiteId:'hollow',sourceId:'city',actorId:'cities',cost:110,at:s.elapsed,status:'committed',operationId:'o1'});
    let calls=0;tick(s,1,api(s,{located(){calls++;}}));assert.equal(s.communityHunting.armedResponses[0].status,'completed');assert.equal(calls,0);s.forces.operations=[];exact(s);
  }
});

test('A09 an alternate intact route cannot rescue a preparation on its ruined original path',()=>{
  const s=fixture({known:true});s.sites.push({id:'crossing',name:'Old crossing',discovered:true,neighbors:['city']},{id:'detour',name:'Other crossing',discovered:true,neighbors:['city']});s.sites[0].neighbors=['crossing','detour'];s.communityHunting=createCommunityHunting(s);const c=offered(s);assert.deepEqual(c.routePath,['hollow','crossing','city']);prep(s,c);s.sites.find(t=>t.id==='crossing').ruined=true;tick(s);assert.equal(c.outcome,'avoided');assert.equal(c.capitalState,'lost');exact(s);
});

test('custody view exposes real return travel and native options without revealing a hidden destination',()=>{
  const s=fixture(),c=hunt(s);let v=communityHuntingView(s,api(s)).cases.find(r=>r.id===c.id);const option=v.rescueOptions.find(o=>o.siteId==='city');assert.equal(option.name,'Nearby station');assert.deepEqual(option.payload,{id:'release',caseId:c.id,destinationId:'city'});assert.equal(option.action,'community-hunt');assert.equal(communityHuntingAction(s,option.action,option.payload,api(s)).pending,true);v=communityHuntingView(s,api(s)).cases.find(r=>r.id===c.id);assert.equal(v.custodyStatus,'travelling');assert.equal(v.returnJourney.remaining,option.duration);assert.equal(v.releaseDestination.arrived,false);assert.equal(v.rescueOptions.length,0);assert.match(v.outcomeLabel,/not restored/);assert.equal(s.sites[1].population,179);exact(s);
  s.elapsed+=60;communityHuntLedgerTick(s,60,{onReleased:(state,r)=>communityHuntingCustodyOutcome(state,r.caseId,'released',api(state))});v=communityHuntingView(s,api(s)).cases.find(r=>r.id===c.id);assert.equal(v.releaseDestination.arrived,true);assert.equal(v.custodyStatus,'released');assert.equal(v.returnJourney.remaining,0);exact(s);
});

test('survivors at another actual destination do not remotely clear home missing records or locate the body there',()=>{
  const s=fixture(),c=hunt(s);s.sites.push({id:'refuge',name:'Other settlement',owner:'renewal',population:10,owned:false,discovered:true,neighbors:['hollow'],organs:{}});s.sites[0].neighbors.push('refuge');assert.equal(act(s,c,'release',api(s),{destinationId:'refuge'}).pending,true);s.elapsed+=60;communityHuntLedgerTick(s,60,{onReleased:(state,r)=>communityHuntingCustodyOutcome(state,r.caseId,'released',api(state))});assert.equal(c.outcome,'released');assert.equal(c.missing,1);assert.equal(c.evidence.witness,0);assert.equal(c.locationKnown,false);assert.equal(s.sites[1].population,179);assert.equal(s.sites.find(t=>t.id==='refuge').population,11);const home=s.communityHunting.communities.find(q=>q.id==='city'),receiver=s.communityHunting.communities.find(q=>q.id==='refuge');assert.deepEqual(home.knownBodySiteIds,[]);assert.deepEqual(receiver.knownBodySiteIds,['hollow']);assert.match(communityHuntingView(s,api(s)).cases.find(r=>r.id===c.id).outcomeLabel,/still missing/);exact(s);
});

test('a blocked living return projects local escape and never labels people as already home',()=>{
  const s=fixture(),c=hunt(s);assert.equal(act(s,c,'release').pending,true);s.sites[0].neighbors=[];s.elapsed++;communityHuntLedgerTick(s,1);let v=communityHuntingView(s,api(s)).cases.find(r=>r.id===c.id);assert.equal(v.custodyStatus,'blocked');assert.equal(v.rescueOptions.length,1);assert.equal(v.rescueOptions[0].localEscape,true);assert.deepEqual(v.rescueOptions[0].payload,{id:'release',caseId:c.id,destinationId:'hollow'});assert.equal(communityHuntingAction(s,v.rescueOptions[0].action,v.rescueOptions[0].payload,api(s)).ok,true);assert.equal(s.sites[0].population,1);assert.equal(s.sites[1].population,179);assert.equal(c.missing,1);assert.equal(c.locationKnown,false);assert.equal(s.communityHunting.communities[0].knownBodySiteIds.length,0);exact(s);
});


test('predatory web, lure and jaws spend real one-use tissue, require committed anatomy and conserve missed catches',()=>{
 for(const method of ['web','lure','jaws']){
  const s=fixture();s.predatoryGrowth=createPredatoryGrowth();s.selectedSite='hollow';
  assert.equal(predatoryGrowthAction(s,'predatory-growth',{kind:'form',id:method}).ok,true);
  for(let i=0;i<24;i++){s.elapsed++;tickPredatoryGrowth(s,1,{siteRates:{hollow:{predatoryGrowthWork:{rate:1}}}});}
  s.elapsed+=10;assert.equal(predatoryGrowthAction(s,'predatory-growth',{kind:'allocation',id:'stalk'}).ok,true);
  const c=offered(s);if(method!=='jaws'){assert.equal(act(s,c,'observe').ok,true);tick(s,20);}
  const before=s.sites[0].biomass;
  assert.equal(act(s,c,method).ok,true);assert.ok(s.sites[0].biomass<before);exact(s);
  const paid=c.capitalKg;assert.ok(paid>=8);tick(s,24);assert.equal(c.method,method);exact(s);
  assert.equal(predatoryGrowthAction(s,'predatory-growth',{kind:'reclaim'}).ok,false);
  contact(s,c);assert.equal(choose(s,'withdraw').ok,true);assert.equal(c.capitalState,'lost');
  assert.equal(s.sites[1].population,180);assert.equal(s.localHabitat.gutKg,0);assert.equal(c.capitalKg,paid);exact(s);
 }
});

test('v053 paid mesh restraint rechecks current support, damaged tissue and awake feeders before actual custody transfer',()=>{
 const s=fixture(),body=s.sites[0];body.organs.feeder=1;
 // Authored retained design; the local mesh and one-use strike below are paid
 // through native actions. No population or custody is authored.
 s.microbialOrigin.physiology={jobs:[{status:'completed',to:'predatory',completedAt:0,cost:.001,massKg:.1}]};
 s.predatoryGrowth=createPredatoryGrowth();assert(predatoryGrowthAction(s,'predatory-growth',{kind:'form',id:'mesh',siteId:body.id}).ok);
 s.elapsed+=24;tickPredatoryGrowth(s,24,{siteRates:{hollow:{predatoryGrowthWork:{rate:1}}}});s.elapsed+=10;assert(predatoryGrowthAction(s,'predatory-growth',{kind:'allocation',id:'stalk',siteId:body.id}).ok);
 let support=1;const a=api(s,{huntingSupportFactor:()=>support}),c=offered(s,a);prep(s,c,a);contact(s,c,a);
 const source=s.sites[1].population,capital=communityHuntingPreparedCapital(s).tissueKg;
 support=0;assert.equal(choose(s,'capture',a).ok,false);assert.equal(s.sites[1].population,source);assert.equal(communityHuntLivingPopulation(s),0);assert.equal(communityHuntingPreparedCapital(s).tissueKg,capital);
 support=.5;assert.equal(choose(s,'capture',a).ok,false,'three anatomical units at half support cannot provide two tendrils');
 support=1;body.health=.5;assert.equal(choose(s,'capture',a).ok,false);body.health=1;
 s.distributedBody={sleepers:[{siteId:body.id,organId:'feeder',amount:1}]};assert.equal(choose(s,'capture',a).ok,false,'sleeping the supporting feeder disables its specialized mesh');s.distributedBody.sleepers=[];
 support=.75;assert(choose(s,'capture',a).ok,'sufficient partial support permits an actual native capture');assert.equal(s.sites[1].population,source-c.count);assert.equal(communityHuntLivingPopulation(s),c.count);assert.equal(communityHuntingPreparedCapital(s).tissueKg,0);exact(s);
});

import {communityHuntPreparationPlan,communityHuntingEncounterChoices} from '../src/community-hunting.js';
import {communityHuntingPanel} from '../src/community-hunting-ui.js';
test('blind-play route preview exposes group anatomy and the full preparation before study',()=>{
 const s=fixture(),c=offered(s);c.count=2;s.sites[0].organs.feeder=1;
 const before=structuredClone(s),plan=communityHuntPreparationPlan(s,c,'ambush',api(s));
 assert.equal(c.observed,false);assert.equal(plan.requiredTendrils,2);assert.equal(plan.costKg,11);assert.equal(plan.studySeconds,20);assert.equal(plan.preparationSeconds,33);assert.equal(plan.totalSeconds,53);
 assert(plan.requirements.some(r=>/2 operating feeding tendrils/.test(r.label)&&!r.met));
 const html=communityHuntingPanel(s,{communityHunting:communityHuntingView(s,api(s))});
 assert.match(html,/11 kg total from First body/);assert.match(html,/20s study \+ 33s preparation = 53 supplied seconds/);assert.match(html,/Needs: 2 operating feeding tendrils/);assert.match(html,/After study:<\/strong> the concealed restraint still needs 2 operating feeding tendrils here, 11 kg from First body, and 53 supplied seconds/);
 assert.deepEqual(s,before);
 c.protections.escort=true;c.protections.trap=true;
 const protectedPlan=communityHuntPreparationPlan(s,c,'ambush',api(s));assert.equal(protectedPlan.requiredTendrils,3);assert.equal(protectedPlan.costKg,21);assert.equal(protectedPlan.totalSeconds,83);
});
test('blind-play unprepared contact disables restraint and processing of a group, including imported choice metadata',()=>{
 const s=fixture(),c=offered(s);c.count=2;contact(s,c);assert.equal(c.method,null);
 for(const id of ['capture','attack'])assert.ok(communityHuntingEncounterChoices(s,api(s)).find(x=>x.id===id).disabledReason);
 for(const choice of s.event.choices)delete choice.disabledReason;
 const before=structuredClone(s),choices=communityHuntingEncounterChoices(s,api(s));
 for(const id of ['capture','attack'])assert.ok(choices.find(x=>x.id===id).disabledReason);
 assert.ok(!choices.find(x=>x.id==='withdraw').disabledReason);assert.deepEqual(s,before);
 for(const id of ['capture','attack'])assert.equal(choose(s,id).ok,false);
 assert.equal(c.outcome,null);assert.deepEqual(s,before,'A refused seizure spends and records nothing');
});
test('unprepared contact with one unguarded person offers the lunge from live state, not from saved choice metadata',()=>{
 const s=fixture(),c=offered(s);contact(s,c);assert.equal(c.count,1);assert.equal(c.method,null);
 for(const choice of s.event.choices)choice.disabledReason='forged';
 for(const id of ['capture','attack'])assert.equal(communityHuntingEncounterChoices(s,api(s)).find(x=>x.id===id).disabledReason,'');
 s.sites[0].organs.feeder=0;for(const choice of s.event.choices)choice.disabledReason='';
 for(const id of ['capture','attack'])assert.ok(communityHuntingEncounterChoices(s,api(s)).find(x=>x.id===id).disabledReason);
 assert.equal(choose(s,'capture').ok,false);assert.equal(c.outcome,null);
});
test('blind-play captive processing warns of exact gut overflow without consuming or changing the capacity rule',()=>{
 const s=fixture(),c=offered(s);prep(s,c);contact(s,c);assert.equal(choose(s,'capture').ok,true);
 const before=structuredClone(s),model=communityHuntingView(s,api(s));const process=model.cases.find(x=>x.id===c.id).actions.find(a=>a.id==='process');
 assert.equal(process.processingPreview.rawKg,45);assert.equal(process.processingPreview.afterKg,s.localHabitat.gutKg+45);assert(process.processingPreview.overflowKg>0);
 assert.match(process.processingPreview.warning,/No tissue is discarded; ordinary intake stops/);assert.deepEqual(s,before);
 assert.match(communityHuntingPanel(s,{communityHunting:model}),/above capacity/);
 assert.equal(act(s,c,'process').ok,true);assert.equal(s.localHabitat.gutKg,before.localHabitat.gutKg+45);
});
