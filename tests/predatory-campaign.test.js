import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {HUMAN_AGENDA_ACTORS} from '../src/human-agendas-content.js';
import {paidGroup} from './helpers/force-fixtures.js';
import * as force from '../src/forces.js';
import * as conflict from '../src/living-conflict.js';
import * as incorporation from '../src/hunger-incorporation.js';
import {recordLifeAccountOutcome} from '../src/life-account.js';
import * as dominion from '../src/dominion.js';
import * as sovereignty from '../src/hunger-sovereignty.js';
import {createPredatoryCampaign, predatoryCampaignActionQuote as quote, predatoryCampaignAction as action, predatoryCampaignTick as tick, predatoryCampaignView as view, predatoryCampaignEvidence as evidence, predatoryCampaignStage as stage, restorePredatoryCampaign as restore} from '../src/predatory-campaign.js';
const at=(s,id)=>s.sites.find(t=>t.id===id);
const clone=structuredClone;
const freeze=x=>{if(x && typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
function fixture() {
  const s=createGame();s.elapsed=1;s.campaign.act=3;s.discoveries.push('rooting','sovereignty','language');s.campaign.policies.authority='rule';
  Object.assign(s.hungerSovereignty,{strategy:'conversion',government:'unified'});
  for(const id of ['hollow','marsh','reservoir'])Object.assign(at(s,id),{discovered:true,health:1,biomass:50000,feedstock:10000,population:100,industry:10,organs:{feeder:1,cortex:1},organCosts:{feeder:[15],cortex:[45]},neighbors:id==='hollow'?['marsh']:id==='marsh'?['hollow','reservoir']:['marsh']});
  Object.assign(at(s,'hollow'),{owned:true,owner:null});
  for(const id of ['marsh','reservoir'])Object.assign(at(s,id),{owned:false,owner:'cities'});
  s.campaign.factions.cities.knownSites=['hollow','marsh','reservoir'];s.campaign.factions.cities.biomass=5000;
  s.campaign.factions.cities.relation=60;s.campaign.factions.cities.treaty=true;
  s.predatoryCampaign=createPredatoryCampaign(s);s.selectedSite='hollow';
  s.livingConflict=conflict.createLivingConflict(s);
  s.testGroup=paidGroup(s,'warden','hollow',{fundingSiteId:'hollow',count:10,biomass:500}).id;
  s.assaultGroup=paidGroup(s,'warden','hollow',{fundingSiteId:'hollow',count:10,biomass:500}).id;
  return s;
}
function api(overrides={}) {
  const a={attention:()=>100,usedAttention:()=>0,authorityReason:()=>'',livingConflictObjectiveReason:()=>'',nativeTargetVisible:()=>true,recordLifeAccountOutcome,
    livingConflictOperationReason:conflict.livingConflictOperationReason,livingConflictResolveOperation:conflict.livingConflictResolveOperation,livingConflictConnectionReason:conflict.livingConflictConnectionReason,
    ...overrides};
  a.nativeQuote=(s,act,p)=>{
    if(act.startsWith('life-conflict-'))return conflict.livingConflictQuote(s,act.slice('life-conflict-'.length),p,a);
    if(act==='operation'){const q=force.validateOperation(s,p,a);return {...q,cost:p.support};}
    if(act==='group-move')return force.validateGroupMove(s,p.id,p.siteId,a);
    if(act.startsWith('life-incorporation-'))return incorporation.hungerIncorporationActionQuote(s,act,p,a);
    if(act==='dominion-terms')return dominion.dominionTermsActionQuote(s,act,p,a);
    if(act.startsWith('life-hunger-policy-')){const reason=sovereignty.hungerSovereigntyReason(s,act,p,a);return {ok:!reason,reason,cost:30};}
    return {ok:false,reason:'No owner for this test action.'};
  };
  a.nativeAction=(s,act,p)=>{
    if(act.startsWith('life-conflict-'))return conflict.livingConflictAction(s,act,p,a);
    if(['operation','group-move'].includes(act))return force.forcesAction(s,act,p,a);
    if(act.startsWith('life-incorporation-'))return incorporation.hungerIncorporationAction(s,act,p,a);
    if(act==='dominion-terms')return dominion.dominionAction(s,act,p,a);
    return sovereignty.hungerSovereigntyAction(s,act,p,a);
  };
  return a;
}
const act=(s,k,p,a=api())=>action(s,`life-predatory-${k}`,p,a);
function begin(s,a=api()) {
  const p={siteId:'marsh',sourceId:'hollow',connectionId:'reservoir',groupIds:[s.testGroup],support:1000};
  const r=act(s,'begin',p,a);assert(r.ok,r.message);return s.predatoryCampaign.campaigns[0];
}
function militaryStep(s,seconds,a=api()) {
  for(let i=0;i<seconds;i++) {s.elapsed++;const f={operationAttentionAvailable:100,siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{maintenanceFactor:1,service:1}]))};force.forcesTick(s,f,1,a);conflict.livingConflictTick(s,f,1,a);tick(s,f,1,a);}
}
function conquer(s,a=api()) {
  const c=begin(s,a);militaryStep(s,180,a);assert.equal(stage(s,c),'defenses');
  assert(act(s,'assault',{id:c.id,sourceId:'hollow',groupIds:[s.assaultGroup],support:1000},a).ok);militaryStep(s,180,a);assert.equal(stage(s,c),'decision');
  return c;
}
function supportStep(s,seconds,a=api()) {
  s.elapsed+=seconds;
  const f={siteRates:Object.fromEntries(s.sites.map(t=>[t.id,{service:1,maintenanceFactor:1,hungerIncorporationUpkeep:incorporation.hungerIncorporationBiomassDemand(s,t)}])),hungerRates:Object.fromEntries(s.hungerIncorporation.jobs.map(j=>[j.id,{rate:1}])),dominionRates:Object.fromEntries(s.dominion.jobs.map(j=>[j.id,{rate:1}]))};
  incorporation.hungerIncorporationTick(s,f,seconds,a);dominion.dominionTick(s,f,seconds,a);sovereignty.hungerSovereigntyTick(s,f,seconds,a);tick(s,f,seconds,a);
}

test('empty prospective migration is neutral, strict and detached',()=>{
  const s=fixture(),before=clone(s);const r=restore(undefined,s,true);assert.deepEqual(r,createPredatoryCampaign(s));assert.deepEqual(s,before);assert.throws(()=>restore(undefined,s));
  assert.deepEqual(restore(clone(s.predatoryCampaign),s),s.predatoryCampaign);
  for(const mutate of [r=>r.extra=1,r=>r.version=99,r=>r.serial=1,r=>r.createdAt=-1,r=>r.nextReviewAt=1e20]){const raw=clone(r);mutate(raw);assert.throws(()=>restore(raw,s));}
});

test('campaign preview is pure and dispatch reserves real force supply without inventing a victory',()=>{
  const s=fixture(),a=api(),before=clone(s),p={siteId:'marsh',sourceId:'hollow',connectionId:'reservoir',groupIds:[s.testGroup],support:1000};
  const q=quote(freeze(clone(s)),'life-predatory-begin',freeze(p),a);assert(q.ok,q.reason);assert.deepEqual(s,before);
  const c=begin(s,a);assert.equal(at(s,'hollow').biomass,before.sites.find(t=>t.id==='hollow').biomass-1000);assert.equal(at(s,'marsh').owner,'cities');assert.equal(stage(s,c),'isolation');assert.equal(s.lifeAccount.receipts.length,0);
  assert.equal(act(s,'feed',{id:c.id,count:10,confirm:true},a).ok,false);assert.deepEqual(restore(clone(s.predatoryCampaign),s),s.predatoryCampaign);
});

test('real isolation cuts one connection and native assault separately captures a surviving community',()=>{
  const s=fixture(),a=api(),c=conquer(s,a);assert.equal(s.livingConflict.cuts[0].objectiveId,c.isolationId);assert(['severed','repaired'].includes(s.livingConflict.cuts[0].status));assert.equal(conflict.livingConflictConnectionReason(s,'hollow','marsh'),'');assert.equal(at(s,'marsh').population,100);assert.equal(at(s,'marsh').industry,10);assert.equal(s.forces.occupations.find(o=>o.siteId==='marsh').previousOwner,'cities');assert.deepEqual(restore(clone(s.predatoryCampaign),s),s.predatoryCampaign);
  assert.equal(act(s,'assault',{id:c.id,sourceId:'hollow',groupIds:[s.assaultGroup],support:40},a).ok,false);
});

test('completed feeding uses one actual population/industry debit and one actual food receipt',()=>{
  const s=fixture(),a=api(),c=conquer(s,a),t=at(s,'marsh'),pop=t.population,stock=t.biomass;
  assert(act(s,'feed',{id:c.id,count:10,confirm:true},a).ok);assert.equal(t.population,pop);assert.equal(t.biomass,stock-80);assert.equal(stage(s,c),'processing');
  supportStep(s,90,a);assert.equal(t.population,pop-10);assert.equal(t.industry,9);assert.equal(t.biomass,stock-80+250);assert.equal(evidence(s,'marsh').consumed,10);assert.equal(evidence(s,'marsh').food,250);assert.equal(stage(s,c),'aftermath');assert.equal(view(s,a).campaigns[0].actions.some(a=>a.id==='feed'),true);
  const n=s.lifeAccount.receipts.length;supportStep(s,90,a);assert.equal(s.lifeAccount.receipts.length,n);assert.deepEqual(restore(clone(s.predatoryCampaign),s),s.predatoryCampaign);
});

test('living incorporation, custody release and paid exit retain exactly the existing people',()=>{
  const s=fixture(),a=api(),c=conquer(s,a);assert(act(s,'incorporate',{id:c.id,count:10,confirm:true},a).ok);supportStep(s,90,a);
  const b=s.hungerIncorporation.batches[0];assert.equal(at(s,'marsh').population,100);assert.equal(evidence(s,'marsh').alive,10);assert.equal(evidence(s,'marsh').converted,10);assert.equal(stage(s,c),'interior');assert.equal(view(s,a).communities[0].coercive,true);assert.equal(view(s,a).communities[0].loyalty.includes(HUMAN_AGENDA_ACTORS.cities.name),true);assert.equal(view(s,a).communities[0].loyalty.includes('remains cities.'),false);
  const before=s.sites.reduce((n,t)=>n+t.population,0);assert(act(s,'release',{batchId:b.id},a).ok);assert.equal(b.coercive,false);assert.equal(evidence(s,'marsh').releasedAlive,10);assert.equal(at(s,'marsh').population,100);
  Object.assign(at(s,'reservoir'),{owned:true,administration:'negotiated'});s.campaign.factions.cities.relation=70;s.campaign.factions.cities.treaty=true;s.governance.agreements.push({kind:'access',status:'active',participants:['player','cities'],siteIds:['reservoir']});s.institutions.projects.push({id:'civic-home',siteId:'reservoir',actorId:'cities',joint:true,status:'active',arrears:0});
  {const r=act(s,'evacuate',{batchId:b.id,targetId:'reservoir'},a);assert(r.ok,r.message);}supportStep(s,40,a);assert.equal(s.hungerIncorporation.batches[0].siteId,'reservoir');assert.equal(at(s,'marsh').population,90);assert.equal(at(s,'reservoir').population,110);assert.equal(s.sites.reduce((n,t)=>n+t.population,0),before);assert.equal(evidence(s,'marsh').evacuated,10);assert.equal(evidence(s,'reservoir').alive,10);assert.deepEqual(restore(clone(s.predatoryCampaign),s),s.predatoryCampaign);
});

test('a productive Dominion branch funds terms and quota; elapsed flags do not produce tribute',()=>{
  const s=fixture(),a=api(),c=conquer(s,a);s.hungerSovereignty.government='dominion';const t=at(s,'marsh'),before=t.biomass;
  assert(act(s,'preserve',{id:c.id},a).ok);assert.equal(t.biomass,before-30);assert.equal(stage(s,c),'administering');assert.equal(act(s,'quota',{id:c.id,amount:25},a).ok,false);
  supportStep(s,45,a);assert(act(s,'quota',{id:c.id,amount:25},a).ok);assert.equal(stage(s,c),'administering');assert.equal(s.hungerSovereignty.tributes.marsh.paid,0);supportStep(s,45,a);assert.equal(stage(s,c),'tributary');
  const bank=s.campaign.factions.cities,treasury=bank.biomass;supportStep(s,420,a);assert.equal(bank.biomass,treasury-25);assert.equal(s.hungerSovereignty.tributes.marsh.paid,25);assert.equal(t.population,100);assert.equal(evidence(s,'marsh').consumed,0);assert.deepEqual(restore(clone(s.predatoryCampaign),s),s.predatoryCampaign);
});

test('forged references, extra counts and false native completions are rejected',()=>{
  const s=fixture(),a=api(),c=conquer(s,a);assert(act(s,'feed',{id:c.id,count:10,confirm:true},a).ok);supportStep(s,90,a);
  for(const change of [r=>r.campaigns[0].population=100,r=>r.campaigns[0].assaultId='missing',r=>r.campaigns[0].isolationId='missing',r=>r.campaigns[0].bindings[0].nativeId='missing',r=>r.campaigns[0].bindings[0].at++,r=>r.campaigns[0].decision='preserve',r=>r.campaigns.push(clone(r.campaigns[0])),r=>r.campaigns[0].history.push({kind:'feed-completed',at:s.elapsed,referenceId:'not-real',reason:''})]){const raw=clone(s.predatoryCampaign);change(raw);assert.throws(()=>restore(raw,s));}
});

test('current invisible foreign state is not leaked through stages, stats, histories or targets',()=>{
  const s=fixture(),a=api(),c=conquer(s,a),hidden=api({nativeTargetVisible:(_s,id)=>id==='hollow'}),before=clone(s);
  const v=view(freeze(clone(s)),hidden);assert.equal(v.targets.length,0);assert.equal(v.campaigns[0].stage,'unreceived');assert.equal(v.campaigns[0].stats,null);assert.equal(v.campaigns[0].actions.length,0);assert(v.campaigns[0].history.every(e=>e.kind.endsWith('-committed')));assert.equal(v.communities.length,0);assert.deepEqual(s,before);assert.equal(quote(s,'life-predatory-feed',{id:c.id,count:10,confirm:true},hidden).ok,false);
});

test('denied bridge calls, absent campaigns and missing local proof remain mutation-free',()=>{
  const s=fixture(),before=clone(s),a=api();
  for(const [k,p] of [['assault',{id:'missing'}],['feed',{id:'missing',count:10,confirm:true}],['release',{batchId:'missing'}],['unsupported',{}],['begin',{siteId:'marsh',sourceId:'hollow',connectionId:'hollow',groupIds:[s.testGroup]}]])assert.equal(act(s,k,p,a).ok,false);
  assert.deepEqual(s,before);assert.equal(action(s,'unrelated',{},a),null);assert.equal(quote(s,'life-predatory-begin',{siteId:'marsh',sourceId:'hollow',connectionId:'reservoir',groupIds:[s.testGroup]},{}).ok,false);
});

test('coerced communities make bounded real escape attempts, never offline cascades or invented survivors',()=>{
  const s=fixture(),a=api(),c=conquer(s,a);assert(act(s,'incorporate',{id:c.id,count:10,confirm:true},a).ok);supportStep(s,90,a);const r=s.predatoryCampaign.communities[0],b=s.hungerIncorporation.batches[0];
  let calls=0;a.nativeCommunityExitQuote=()=>{calls++;return {ok:false,reason:'The real occupation blocks the road.'};};b.civicId='cities';
  const before=clone(s.sites);s.elapsed=r.nextAttemptAt;tick(s,{},120,a);assert.equal(r.attempts.length,1);assert.equal(r.attempts[0].nativeId,null);assert.equal(r.attempts[0].reason,'The real occupation blocks the road.');assert.deepEqual(s.sites,before);
  tick(s,{},120,a);assert.equal(r.attempts.length,1);s.elapsed+=100000;tick(s,{},100000,a);assert.equal(r.attempts.length,1);s.elapsed+=120;tick(s,{},120,a);assert.equal(r.attempts.length,1);s.elapsed+=120;tick(s,{},120,a);assert.equal(r.attempts.length,1);assert.equal(calls,4);assert.deepEqual(s.sites,before);assert.deepEqual(restore(clone(s.predatoryCampaign),s),s.predatoryCampaign);
});


test('one concrete community resistance belongs to its existing cohort and cannot repeat',()=>{
  const s=fixture(),a=api(),c=conquer(s,a);assert(act(s,'incorporate',{id:c.id,count:10,confirm:true},a).ok);let calls=0;
  a.nativeCommunityResistance=(s,{batchId})=>{calls++;const b=s.hungerIncorporation.batches.find(b=>b.id===batchId),o=s.forces.occupations.find(o=>o.siteId===b.siteId);if(b.resistance)return {ok:false};const amount=Math.min(5,100-o.resistance);b.resistance={at:s.elapsed,siteId:b.siteId,occupationAt:o.establishedAt,amount,withdrawnInstitutionId:null};o.resistance+=amount;return {ok:true,nativeId:`${b.id}:resistance`};};
  const before=s.forces.occupations.find(o=>o.siteId==='marsh').resistance;supportStep(s,90,a);const b=s.hungerIncorporation.batches[0];assert.equal(s.forces.occupations.find(o=>o.siteId==='marsh').resistance,before+5);assert.equal(s.predatoryCampaign.communities[0].history.filter(e=>e.kind==='resistance').length,1);supportStep(s,30,a);assert.equal(calls,1);assert.deepEqual(restore(clone(s.predatoryCampaign),s),s.predatoryCampaign);delete b.resistance;assert.throws(()=>restore(clone(s.predatoryCampaign),s));
});

test('a withdrawn isolation can be funded again without erasing its paid history',()=>{
  const s=fixture(),a=api(),c=begin(s,a),first=c.isolationId,op=s.livingConflict.objectives[0].operationIds[0];assert(force.forcesAction(s,'operation-withdraw',{id:op},a).ok);militaryStep(s,60,a);assert.equal(stage(s,c),'interrupted');
  const result=act(s,'isolate',{id:c.id,sourceId:'hollow',groupIds:[s.testGroup],support:1000},a);assert(result.ok,result.message);assert.notEqual(c.isolationId,first);assert.deepEqual(c.isolationIds,[first,c.isolationId]);assert.equal(stage(s,c),'isolation');assert.deepEqual(restore(clone(s.predatoryCampaign),s),s.predatoryCampaign);
});

test('surviving isolation formations physically regroup through the ordinary movement owner',()=>{
  const s=fixture(),a=api(),c=begin(s,a);militaryStep(s,180,a);const g=s.forces.groups.find(g=>g.id===s.testGroup);assert.equal(g.location.siteId,'marsh');
  const result=act(s,'regroup',{id:c.id,groupId:g.id},a);assert(result.ok,result.message);assert.equal(g.location.kind,'travel');assert.equal(g.location.to,'hollow');assert.equal(at(s,'marsh').owner,'cities');militaryStep(s,40,a);assert.equal(g.location.siteId,'hollow');assert.deepEqual(restore(clone(s.predatoryCampaign),s),s.predatoryCampaign);
});
