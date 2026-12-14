import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,restoreGame} from '../src/engine.js';
import {createAccessAgreement,governanceAction} from '../src/governance.js';
import {dominionAction,dominionTick} from '../src/dominion.js';
import {launchOperation,recruitForActor} from '../src/forces.js';
import {motherAction,motherTick,motherView,motherCompactOffers,motherCanBerth,motherHasSupport,motherKnows,motherOperationSupport,motherResolutionReason,restoreMotherEconomy} from '../src/mother.js';
import {run as runGame} from './helpers/mobility-fixture.js';
import {motherPanel} from '../src/mother-ui.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),copy=structuredClone;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const api={note(){}};
function base(){const s=createGame();s.campaign.act=5;s.late.mother.stage='demands';s.discoveries.push('lineage_memory');Object.assign(at(s,'pelagos'),{owned:true,discovered:true,biomass:4000});s.selectedSite='pelagos';return s;}
const service={siteRates:{pelagos:{maintenanceFactor:1},metropolis:{service:1,maintenanceFactor:1,dominionUpkeep:.05}}};
function run(s,seconds,f=service,hooks=api){for(let i=0;i<seconds;i++){s.elapsed++;s.late.mother.elapsed++;motherTick(s,f,1,hooks);}}
function command(s,action,p={}){const r=motherAction(s,action,p,api);assert.equal(r.ok,true,r.message);return r;}
function terms(s,next){const t=at(s,'metropolis');const r=dominionAction(s,'dominion-terms',{siteId:t.id,terms:next},api);assert.equal(r.ok,true,r.message);if(r.offerId){const accepted=dominionAction(s,'dominion-accept',{id:r.offerId},api);assert.equal(accepted.ok,true,accepted.message);}const job=s.dominion.jobs.at(-1);s.elapsed+=job.duration;dominionTick(s,{...service,dominionRates:{[job.id]:{rate:1}}},job.duration,api);assert.equal(s.dominion.jobs.length,0);}
function accord(s){const t=at(s,'metropolis');Object.assign(t,{owned:true,discovered:true,biomass:1000,health:1});createAccessAgreement(s,t.owner);terms(s,{service:'steady',extraction:15,autonomy:'independent'});return t;}
function ratify(s,p={}){command(s,'mother-pay');command(s,'mother-parley',p);run(s,120);assert.equal(s.lineage.compact.status,'active');return s.lineage.compact;}
function native(s){return restoreMotherEconomy(copy(s.lineage),s,false);}

test('contrasting Earth production yields a real protection offer or a larger routed provision demand',()=>{
 const cooperative=base(),earth=accord(cooperative),offer=motherCompactOffers(cooperative);
 assert.equal(offer.defaultId,'stewardship');assert.equal(offer.offers[0].earthSiteId,earth.id);assert.equal(offer.offers[1].amount,100);
 const coercive=base(),occupied=accord(coercive);occupied.administration='rule';coercive.forces.occupations.push({siteId:occupied.id,actorId:'player',previousOwner:occupied.owner,resistance:0,establishedAt:coercive.elapsed});
 const demand=motherCompactOffers(coercive);assert.equal(demand.defaultId,'provision');assert.equal(demand.offers[1].amount,200);assert.match(demand.offers[0].reason,/refuses/);
 command(coercive,'mother-pay');const before=copy(coercive);assert.equal(motherAction(coercive,'mother-parley',{kind:'stewardship',targetId:occupied.id},api).ok,false);assert.deepEqual(coercive,before);
 command(coercive,'mother-parley',{kind:'provision'});assert.equal(coercive.lineage.negotiation.terms.amount,200);
 assert.equal(cooperative.dominion.regions[earth.id].extraction,15,'Mother does not rewrite the partner’s existing productive share');
});

test('new negotiations require explicit clause acceptance instead of silently imposing a default',()=>{
 const s=base();command(s,'mother-pay');const before=copy(s),result=motherAction(s,'mother-parley',{},api);assert.equal(result.ok,false);assert.match(result.message,/concrete/);assert.deepEqual(s,before);
});

test('provision installments move exact existing stock over a real route and cannot be paid infinitely ahead',()=>{
 const s=base(),c=ratify(s,{kind:'provision'}),p=at(s,'pelagos');const opening={player:p.biomass,mother:s.late.mother.biomass,earned:s.late.mother.earned,spent:s.stats.spent,harvested:s.lineage.harvested};
 command(s,'mother-clause-pay');near(p.biomass,opening.player-100);near(s.late.mother.biomass,opening.mother+100);near(s.late.mother.earned,opening.earned+100);near(s.stats.spent,opening.spent+100);near(s.lineage.received,100);near(s.lineage.harvested,opening.harvested);near(s.late.mother.paid,500);
 assert.equal(c.deliveries,1);assert.equal(c.nextDueAt,c.ratifiedAt+1200);const before=copy(s);assert.equal(motherAction(s,'mother-clause-pay',{},api).ok,false);assert.deepEqual(s,before);
 run(s,600);command(s,'mother-clause-pay');near(s.lineage.received,200);assert.equal(c.status,'active');assert.equal(motherCanBerth(s,c.recipientId),true);near(s.late.mother.biomass,5000+s.late.mother.paid+s.late.mother.earned-s.late.mother.spent);assert.deepEqual(native(s),s.lineage);
});

test('a clause cannot draw from Earth, a travelling ark, another port, or an independent daughter',()=>{
 const s=base(),c=ratify(s,{kind:'provision'}),p=at(s,'pelagos');s.selectedSite='hollow';at(s,'hollow').biomass=5000;
 let before=copy(s);assert.equal(motherAction(s,'mother-clause-pay',{},api).ok,false);assert.deepEqual(s,before);
 s.selectedSite=p.id;s.campaign.daughters.push({id:'daughter-test',name:'Sable',status:'independent',siteId:p.id,holdings:[p.id]});before=copy(s);assert.equal(motherAction(s,'mother-clause-pay',{},api).ok,false);assert.deepEqual(s,before);
 Object.assign(s.late.ark,{built:true,launched:true,location:'cinderbelt',biomass:1000});before=copy(s);assert.equal(motherAction(s,'mother-clause-pay',{sourceKind:'ark'},api).ok,false);assert.deepEqual(s,before);
 s.late.ark.location=p.id;s.late.ark.voyage={from:p.id,to:'cinderbelt'};before=copy(s);assert.equal(motherAction(s,'mother-clause-pay',{sourceKind:'ark'},api).ok,false);assert.deepEqual(s,before);
 s.late.ark.voyage=null;const daughterReserve=p.biomass;command(s,'mother-clause-pay',{sourceKind:'ark'});near(s.late.ark.biomass,900);near(p.biomass,daughterReserve);assert.equal(c.status,'active');
});

test('missed deliveries warn fairly, pause inheritance, revoke access, and only then enable paid interventions',()=>{
 const s=base(),c=ratify(s,{kind:'provision'}),notes=[];const hooks={note:(s,text)=>notes.push(text),recruit:recruitForActor,launchOperation,motherHasSupport,motherKnows,motherOperationSupport};
 run(s,600,service,hooks);assert.equal(c.status,'active');assert.equal(s.late.mother.opposed,false);assert.equal(s.forces.operations.filter(o=>o.actorId==='mother').length,0);
 run(s,1,service,hooks);assert.match(notes.at(-1),/119 seconds/);assert.ok(motherResolutionReason(s,'bargain'));assert.equal(motherCanBerth(s,c.recipientId),true);
 run(s,118,service,hooks);assert.equal(c.status,'active');near(c.arrears,119);
 run(s,1,service,hooks);assert.equal(c.status,'breached');assert.equal(s.late.mother.opposed,true);assert.equal(s.late.mother.parley,false);assert.equal(motherCanBerth(s,c.recipientId),false);assert.match(c.breach,/overdue/);
 const stock=at(s,'pelagos').biomass;run(s,100,service,hooks);const operation=s.forces.operations.find(o=>o.actorId==='mother');assert.ok(operation,'a functioning nursery funds real troops and commits an actual adjacent route');assert.equal(operation.sourceId,c.recipientId);assert.equal(operation.targetId,'pelagos');assert.ok(operation.initialCapital>0&&operation.initialSupport>0);near(at(s,'pelagos').biomass,stock,'breach does not confiscate the promised material');near(s.late.mother.biomass,5000+s.late.mother.paid+s.late.mother.earned-s.late.mother.spent);assert.deepEqual(native(s),s.lineage);
});

test('a stewardship clause binds the named consenting industry and actual paid service, with a repair window',()=>{
 const s=base(),earth=accord(s),c=ratify(s,{kind:'stewardship',targetId:earth.id});assert.equal(c.terms.id,'stewardship');run(s,700);near(c.arrears,0);assert.equal(c.status,'active');near(s.lineage.received,0);
 const unpowered={siteRates:{pelagos:{maintenanceFactor:1},metropolis:{service:0,maintenanceFactor:0,dominionUpkeep:0}}};run(s,80,unpowered);near(c.arrears,80);assert.equal(c.status,'active');run(s,1);near(c.arrears,0);
 const agreement=s.governance.agreements.find(a=>a.kind==='access'&&a.participants.includes(earth.owner));assert.equal(governanceAction(s,'agreement-terminate',{id:agreement.id},api).ok,true);run(s,119);assert.equal(c.status,'active');run(s,1);assert.equal(c.status,'breached');assert.match(c.breach,/has not consented/);assert.equal(motherCanBerth(s,c.recipientId),false);assert.equal(agreement.status,'terminated','Mother reacts to the ended consent instead of silently restoring it');assert.deepEqual(native(s),s.lineage);
});

test('counteroffers require another funded negotiation and preserve the old obligation until ratification',()=>{
 const s=base();accord(s);const old=ratify(s,{kind:'stewardship'}),before=at(s,'pelagos').biomass;
 command(s,'mother-parley',{kind:'provision'});near(at(s,'pelagos').biomass,before-150);assert.equal(s.lineage.compact,old);run(s,119);assert.equal(s.lineage.compact,old);run(s,1);assert.notEqual(s.lineage.compact,old);assert.equal(s.lineage.compact.terms.id,'provision');assert.equal(s.lineage.compact.nextDueAt,s.elapsed+600);assert.equal(s.late.mother.parley,true);assert.deepEqual(native(s),s.lineage);
});

test('neither a proposal nor a breach can promise an independent mind or inherit its local reserve',()=>{
 const s=base(),earth=accord(s);command(s,'mother-pay');s.campaign.daughters.push({id:'daughter-earth',name:'Aster',status:'independent',siteId:earth.id,holdings:[earth.id]});
 for(const p of [{kind:'stewardship',targetId:earth.id},{kind:'descendants',targetId:'daughter-earth'}]){const before=copy(s);assert.equal(motherAction(s,'mother-parley',p,api).ok,false);assert.deepEqual(s,before);}
 const daughter=copy(s.campaign.daughters[0]),reserve=earth.biomass;command(s,'mother-parley',{kind:'provision'});run(s,120);command(s,'mother-oppose');assert.equal(s.lineage.compact.status,'breached');assert.deepEqual(s.campaign.daughters[0],daughter);near(earth.biomass,reserve);
});

test('schema-one compacts and in-flight talks explicitly retain legacy terms without invented deliveries',()=>{
 for(const completed of [false,true]){
  const s=base();command(s,'mother-pay');command(s,'mother-parley',{kind:'provision'});run(s,completed?120:20);
  const raw=copy(s.lineage);raw.version=1;delete raw.received;delete raw.legacyClauses;
  if(raw.compact){for(const key of ['terms','nextDueAt','deliveries','arrears','breach'])delete raw.compact[key];}
  if(raw.negotiation)delete raw.negotiation.terms;
  const reserve=s.late.mother.biomass;assert.throws(()=>restoreMotherEconomy(raw,s,false));s.lineage=restoreMotherEconomy(raw,s,false,api,{legacyTerms:true});near(s.late.mother.biomass,reserve);near(s.lineage.received,0);assert.equal((s.lineage.compact||s.lineage.negotiation).terms.id,'legacy');assert.equal(s.lineage.legacyClauses.length,1);assert.deepEqual(native(s),s.lineage);
  run(s,1000);assert.equal(s.lineage.compact.status,'active');assert.equal(s.lineage.compact.terms.id,'legacy');assert.equal(s.lineage.compact.nextDueAt,null);assert.equal(s.late.mother.parley,true);assert.deepEqual(native(s),s.lineage);
 }
});

test('native restoration rejects missing clauses, forged deadlines, free income and unmarked legacy exemptions',()=>{
 const s=base();ratify(s,{kind:'provision'});command(s,'mother-clause-pay');
 for(const change of [r=>delete r.compact.terms,r=>r.compact.nextDueAt++,r=>r.compact.deliveries++,r=>r.received+=100,r=>r.compact.terms.amount=0,r=>r.compact.terms={id:'legacy',earthSiteId:null,amount:0,period:0,grace:0},r=>r.legacyClauses.push('compact:autonomy:120')]){const raw=copy(s.lineage);change(raw);assert.throws(()=>restoreMotherEconomy(raw,s,false));}
 assert.deepEqual(native(s),s.lineage);
});

test('compact views are pure and explain enforceable counteroffers, deadlines, refusal and actual routes',()=>{
 const s=base();accord(s);at(s,'metropolis').name='<script>Earth</script>';ratify(s,{kind:'stewardship'});
 const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');const helpers={escape,num:(n,p=0)=>n.toFixed(p),icon:()=>'',actionButton:(label,action,id,reason,attrs='')=>`<button data-action="${action}" ${attrs}>${escape(label)}</button>`};
 const before=copy(s),view={late:{mother:{...s.late.mother,...motherView(s,api,service)}}},html=motherPanel(s,view,helpers);assert.match(html,/Counteroffer: routed provision/);assert.match(html,/data-kind="provision"/);assert.match(html,/Refuse Mother/);assert.match(html,/&lt;script&gt;Earth&lt;\/script&gt;/);assert.doesNotMatch(html,/<script>/);assert.deepEqual(s,before);
});

test('full engine save/resume retains real installments and their pending deadline',()=>{
 const s=base();s.campaign.path='partnership';s.campaign.city.status='aided';s.actors.directorate.defeated=true;s.flags={encounter:true,echo:true,pactOffered:true};for(const [action,p] of [['mother-pay',{}],['mother-parley',{kind:'provision'}]]){const result=act(s,action,p);assert.equal(result.ok,true,result.message);}
 runGame(s,120);assert.equal(s.lineage.compact?.status,'active');assert.equal(act(s,'mother-clause-pay').ok,true);
 const loaded=restoreGame(copy(s));assert.deepEqual(loaded,s);near(loaded.lineage.received,100);assert.equal(loaded.lineage.compact.nextDueAt,s.lineage.compact.ratifiedAt+1200);
 runGame(loaded,600);assert.equal(act(loaded,'mother-clause-pay').ok,true);near(loaded.lineage.received,200);assert.deepEqual(restoreGame(copy(loaded)),loaded);
});

test('new Mother terms reflect exact recorded Earth coercion without repricing accepted clauses',()=>{
 for(const sourceSystem of ['unification','domain-unification','feeding-series']){
  const s=base(),baseline=motherCompactOffers(s).offers[1].amount;const accepted=ratify(s,{kind:'provision'}),old=copy(accepted.terms);
  const event={sourceSystem,sourceId:'reviewed-source',eventId:'identity',siteId:sourceSystem==='domain-unification'?null:'metropolis',domainId:sourceSystem==='domain-unification'?'asia':null,outcome:sourceSystem==='feeding-series'?'consumed':'unified-living',people:10,coercive:true};
  if(sourceSystem==='unification')s.lifeAccount.receipts.push(event);else(s.lifeAccount.sourceRanges??=[]).push(event);
  const next=motherCompactOffers(s);assert.equal(next.offers[1].amount,baseline+100);assert.match(next.rationale,/forced identity changes or civilian consumption/);assert.deepEqual(accepted.terms,old);
  event.coercive=false;assert.equal(motherCompactOffers(s).offers[1].amount,baseline);assert.deepEqual(accepted.terms,old);
 }
});
