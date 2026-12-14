import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,restoreGame} from '../src/engine.js';
import {createMotherEconomy,motherTick,motherAction,motherView,motherHasSupport,motherOperationSupport,motherKnows,motherCapability,motherResolutionReason,motherCanBerth,motherProjectAt,motherDisrupt,restoreMotherEconomy} from '../src/mother.js';
import {motherPanel} from '../src/mother-ui.js';
import {restoreLate} from '../src/late.js';
import {addGroup,launchOperation} from '../src/forces.js';
import {anatomy,run as runGame} from './helpers/mobility-fixture.js';
import {paidGroup} from './helpers/force-fixtures.js';
const at=(s,id)=>s.sites.find(x=>x.id===id),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const copy=x=>structuredClone(x);
const api={note(){}};
function mature(){const s=createGame();s.campaign.act=5;s.late.mother.stage='demands';s.discoveries.push('lineage_memory');return s;}
function run(s,seconds){for(let i=0;i<seconds;i++){s.elapsed++;motherTick(s,{siteRates:{pelagos:{maintenanceFactor:1}}},1,api);}}
function port(s){const p=at(s,'pelagos');Object.assign(p,{owned:true,discovered:true,biomass:2000});s.selectedSite=p.id;return p;}
function native(s){return restoreMotherEconomy(copy(s.lineage),s,false);}

test('Mother pays timed asset commitments from the existing reserve and earns only actual feedstock',()=>{
 const s=mature(),opening=at(s,'rendezvous').feedstock+at(s,'cradle').feedstock;
 assert.deepEqual(s.lineage,createMotherEconomy());run(s,29);assert.equal(s.lineage.jobs.length,0);near(s.late.mother.biomass,5000);
 run(s,1);assert.equal(s.lineage.jobs.length,2);near(s.lineage.invested,360);near(s.late.mother.biomass,4640);assert.equal(s.lineage.sites.flatMap(x=>x.assets).length,0);
 run(s,90);assert.equal(s.lineage.sites.flatMap(x=>x.assets).length,2);near(s.late.mother.earned,0);
 run(s,420);const m=s.late.mother;assert.equal(s.lineage.sites.flatMap(x=>x.assets).length,6);assert.ok(m.earned>0);assert.equal(motherHasSupport(s,'cradle'),true);
 near(opening-at(s,'rendezvous').feedstock-at(s,'cradle').feedstock,m.earned);near(m.biomass,5000+m.paid+m.earned-m.spent);assert.deepEqual(native(s),s.lineage);
 const before=copy(s);for(let i=0;i<3;i++)motherView(s);assert.deepEqual(s,before,'view does not build or harvest');
});

test('local finite feedstock and local power bound output, construction and military support',()=>{
 const s=mature();run(s,540);const p=at(s,'rendezvous');p.feedstock=.3;const old=s.late.mother.earned,other=at(s,'cradle');other.feedstock=0;run(s,1);near(s.late.mother.earned-old,.3);near(p.feedstock,0);
 p.feedstock=100;p.energy=0;const earned=s.late.mother.earned;run(s,20);near(s.late.mother.earned,earned);assert.equal(motherHasSupport(s,p.id),false);
 const fresh=mature();at(fresh,'rendezvous').energy=0;run(fresh,120);assert.equal(motherProjectAt(fresh,'rendezvous').progress,0);assert.ok(motherProjectAt(fresh,'cradle').progress>=0);
});

test('capturing real assets removes production/support permanently without replenishing the treasury',()=>{
 const s=mature();run(s,540);const p=at(s,'rendezvous'),row=s.lineage.sites.find(x=>x.siteId===p.id),capital=row.assets.reduce((n,a)=>n+a.capital,0);
 const before=s.late.mother.biomass;Object.assign(p,{owned:true,discovered:true,administration:'rule'});assert.equal(motherHasSupport(s,p.id),false);run(s,1);
 assert.ok(row.assets.every(x=>x.status==='captured'));near(s.lineage.lost,capital);near(s.late.mother.lost,capital);assert.ok(s.late.mother.biomass<before+3);
 const jobs=s.lineage.invested;Object.assign(p,{owned:false,ruined:false});run(s,120);assert.equal(motherHasSupport(s,p.id),false);assert.ok(row.assets.every(x=>x.status==='captured'));near(s.lineage.invested,jobs);assert.deepEqual(native(s),s.lineage);
});

test('contesting one exact funded project destroys its commitment, with no retargeting',()=>{
 const s=mature();run(s,30);const job=motherProjectAt(s,'rendezvous'),balance=s.late.mother.biomass;
 assert.ok(motherDisrupt(s,job.id,api));near(s.late.mother.biomass,balance);near(s.late.mother.lost,job.cost);assert.equal(motherProjectAt(s,'rendezvous',job.id),null);assert.equal(motherDisrupt(s,job.id,api),false);
 run(s,30);const replacement=motherProjectAt(s,'rendezvous');assert.ok(replacement);assert.notEqual(replacement.id,job.id);near(s.lineage.invested,360+job.cost);assert.deepEqual(native(s),s.lineage);
});

test('Mother learns nearby witnessed bodies, not another institution’s global reports',()=>{
 const s=mature();port(s);s.campaign.factions.cities.knownSites.push('pelagos');run(s,1);assert.equal(motherKnows(s,'pelagos'),false);
 Object.assign(s.late.ark,{built:true,launched:true,location:'pelagos'});run(s,1);assert.equal(motherKnows(s,'pelagos'),true);assert.equal(motherKnows(s,'hollow'),false);
 const view=motherView(s);assert.equal(view.sites.length,0,'undiscovered Mother holdings expose no exact asset/feedstock records');at(s,'rendezvous').discovered=true;assert.equal(motherView(s).sites.length,1);
});

test('an arrived funded Mother intervention defeated before any conquest progress counts as actual resistance',()=>{
 const s=mature();s.campaign.path='partnership';s.campaign.city.status='aided';s.actors.directorate.defeated=true;
 s.flags={encounter:true,echo:true,pactOffered:true};run(s,540);s.late.mother.elapsed=s.elapsed;
 assert.equal(act(s,'mother-oppose').ok,true);
 const p=port(s);anatomy(s,p.id,{heart:1,collector:1,solar:1});
 at(s,'hollow').biomass=5000;paidGroup(s,'colossus',p.id,{count:4});
 let operation=null,arrived=false;
 for(let elapsed=0;elapsed<400;elapsed++){
  runGame(s,1);operation ||= s.forces.operations.find(o=>o.actorId==='mother');
  if(!operation)continue;
  if(operation.status==='moving'){
   near(s.late.mother.repelled,0);near(operation.losses,0);
   assert.ok(operation.support>0,'the paid expedition has actual passage supply');
  }
  if(operation.status==='fighting'){
   arrived=true;assert.ok(operation.support>0);
   assert.ok(operation.groupIds.every(id=>s.forces.groups.some(g=>g.id===id&&g.location.kind==='site'&&g.location.siteId===p.id)), 'combat begins only after the assigned bodies physically arrive');
  }
  if(!['moving','fighting','holding'].includes(operation.status))break;
 }
 assert.ok(arrived,'the intervention actually reached the defended home');
 assert.equal(operation?.status,'lost');near(operation.progress,0);near(operation.losses,900);
 assert.equal(operation.reason,'No assigned body remains.');assert.equal(p.owned,true);
 near(s.late.mother.repelled,1,'a perfect defense is resistance even when the invader never gains occupation progress');
 near(s.late.mother.biomass,5000+s.late.mother.paid+s.late.mother.earned-s.late.mother.spent);
 assert.deepEqual(restoreGame(copy(s)),s);
});

test('material transfers require an actual stellar route and cannot take an independent mind’s reserve',()=>{
 const s=mature(),m=s.late.mother;at(s,'hollow').biomass=5000;const original=copy(s);assert.equal(motherAction(s,'mother-pay',{},api).ok,false);assert.deepEqual(s,original);
 const p=port(s);s.campaign.daughters.push({id:'daughter-test',name:'Aster',status:'independent',siteId:p.id,holdings:[p.id]});assert.equal(motherAction(s,'mother-pay',{},api).ok,false);near(p.biomass,2000);
 s.campaign.daughters=[];assert.equal(act(s,'mother-pay').ok,true);near(p.biomass,1500);near(m.biomass,5500);near(m.paid,500);assert.equal(s.lineage.initialized,true);assert.deepEqual(restoreGame(copy(s)),s,'a payment before the first tick is a valid native save');
});

test('paid parley keeps opposition until sustained ratification and grants no independent daughter or territory',()=>{
 const s=mature(),p=port(s);motherAction(s,'mother-pay',{},api);motherAction(s,'mother-oppose',{},api);
 assert.equal(motherAction(s,'mother-parley',{kind:'provision'},api).ok,true);near(p.biomass,1350);assert.equal(s.late.mother.opposed,true);assert.equal(s.late.mother.parley,false);
 run(s,119);assert.equal(s.late.mother.opposed,true);run(s,1);assert.equal(s.late.mother.parley,true);assert.equal(s.late.mother.opposed,false);assert.equal(s.lineage.compact.kind,'autonomy');assert.equal(motherCanBerth(s,'rendezvous'),true);assert.equal(at(s,'rendezvous').owned,false);
 assert.equal(motherResolutionReason(s,'bargain'),'');assert.ok(motherResolutionReason(s,'join'));assert.match(motherView(s).rights,/Existing daughters/);assert.deepEqual(native(s),s.lineage);
});

test('lost authority or a departing ark pauses funded talks; opposition cannot be erased for free',()=>{
 const s=mature(),p=port(s);motherAction(s,'mother-pay',{},api);motherAction(s,'mother-oppose',{},api);motherAction(s,'mother-parley',{kind:'provision'},api);run(s,20);
 s.campaign.daughters.push({id:'daughter-test',name:'Aster',status:'independent',siteId:p.id,holdings:[p.id]});run(s,150);near(s.lineage.negotiation.progress,20);assert.equal(s.late.mother.opposed,true);assert.equal(motherAction(s,'mother-cancel-talks',{},api).ok,false);
 s.campaign.daughters=[];const before=p.biomass;assert.equal(motherAction(s,'mother-cancel-talks',{},api).ok,true);near(p.biomass-before,125);assert.equal(s.late.mother.parley,false);assert.equal(s.late.mother.opposed,true);
});

test('delivery uses a sufficiently stocked ark when the new local root has too little material',()=>{
 const s=mature(),p=port(s);p.biomass=54;Object.assign(s.late.ark,{built:true,capital:2200,siteId:'orbital',location:p.id,biomass:2000,launched:true});
 assert.equal(motherAction(s,'mother-pay',{},api).ok,true);near(p.biomass,54);near(s.late.ark.biomass,1500);
 assert.equal(motherAction(s,'mother-parley',{kind:'provision'},api).ok,true);assert.equal(s.lineage.negotiation.sourceKind,'ark');near(s.late.ark.biomass,1350);
});

test('talk cancellation respects the entire ark hold and lost talks can be abandoned without seizing another mind',()=>{
 const s=mature(),p=port(s);p.biomass=54;Object.assign(s.late.ark,{built:true,capital:2200,siteId:'orbital',location:p.id,biomass:6000,launched:true});
 motherAction(s,'mother-pay',{},api);motherAction(s,'mother-parley',{kind:'provision'},api);
 // Existing paid carried anatomy fills the exact space left by the commitment.
 at(s,'hollow').biomass=1000;at(s,'hollow').biomass-=650;s.stats.spent+=450;
 addGroup(s,{actorId:'player',formId:'colossus',capital:[450],biomass:200,location:{kind:'ark'}});
 const before=copy(s);assert.equal(motherAction(s,'mother-cancel-talks',{},api).ok,false);assert.deepEqual(s,before);
 s.late.ark.location='cinderbelt';assert.equal(motherAction(s,'mother-abandon-talks',{},api).ok,true);assert.equal(s.lineage.negotiation,null);near(s.late.ark.biomass,5350);near(s.stats.lost,150);
});

test('replacement depends on actual productive/intervention capacity rather than emptying a bank',()=>{
 const s=mature();run(s,540);s.late.mother.opposed=true;at(s,'cradle').owned=true;at(s,'cradle').administration='rule';s.late.mother.biomass=0;
 assert.match(motherResolutionReason(s,'replace'),/remaining productive/);at(s,'rendezvous').owned=true;run(s,1);s.late.mother.biomass=5000;
 assert.equal(motherCapability(s).defeated,true);assert.equal(motherResolutionReason(s,'replace'),'');
 s.forces.groups.push({actorId:'mother',formId:'colossus',capital:[450]});assert.equal(motherCapability(s).defeated,false);assert.ok(motherResolutionReason(s,'replace'));
});

test('native saves reject invented capital, duplicate projects, income and invalid loss ledgers',()=>{
 const s=mature();run(s,180);for(const change of [raw=>raw.invested++,raw=>raw.harvested++,raw=>raw.lost++,raw=>raw.jobs.push(copy(raw.jobs[0])),raw=>raw.sites[0].assets[0].capital++]){const raw=copy(s.lineage);change(raw);assert.throws(()=>restoreMotherEconomy(raw,s,false));}
 const old=copy(s.late);delete old.mother.earned;delete old.mother.lost;old.mother.biomass=5000+old.mother.paid-old.mother.spent;const legacy=restoreLate(old,s,{legacyMother:true});near(legacy.mother.earned,0);near(legacy.mother.lost,0);
});

test('legacy migration creates no capital and preserves actual berths and committed finales',()=>{
 const s=mature();s.late.mother.parley=true;Object.assign(s.late.ark,{built:true,location:'rendezvous'});s.projects.push({id:'paid-final',kind:'finale',target:'bargain'});
 const original=s.late.mother.biomass;s.lineage=restoreMotherEconomy(null,s,true);near(s.late.mother.biomass,original);assert.deepEqual(s.lineage.sites,[]);assert.deepEqual(s.lineage.jobs,[]);assert.equal(motherCanBerth(s,'rendezvous'),true);assert.equal(motherResolutionReason(s,'bargain'),'');
 s.projects=[];assert.ok(motherResolutionReason(s,'bargain'),'a cancelled historical commitment cannot authorize a fresh free finale');
});

test('legacy paid military commitments retain their actual supply without granting new recruitment support',()=>{
 const s=mature();s.elapsed=500;s.late.mother.elapsed=500;s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;
 const p=port(s);s.campaign.factions.cities.knownSites.push(p.id);
 s.late.mother.biomass-=450;s.late.mother.spent+=450;const g=addGroup(s,{actorId:'mother',formId:'colossus',capital:[450],siteId:'rendezvous'});
 const started=launchOperation(s,{actorId:'mother',kind:'secure',sourceId:'rendezvous',siteId:p.id,groupIds:[g.id],support:60},{});assert.equal(started.ok,true);
 const raw=copy(s);raw.version=8;delete raw.lineage;delete raw.institutions;delete raw.late.mother.earned;delete raw.late.mother.lost;
 const restored=restoreGame(raw),op=restored.forces.operations.find(o=>o.id===started.operationId);assert.equal(motherHasSupport(restored,'rendezvous'),false);assert.equal(motherOperationSupport(restored,op),true);assert.deepEqual(restored.lineage.legacyOperations,[op.id]);
 assert.deepEqual(restoreGame(copy(restored)),restored);assert.equal(restored.lineage.invested,0);near(restored.late.mother.biomass,4490);
 op.status='withdrawn';assert.equal(motherOperationSupport(restored,op),false,'a finished commitment cannot finance another operation');
});

test('the Mother panel is pure, shows actual projects and negotiated rights, and escapes content',()=>{
 const s=mature();run(s,30);at(s,'rendezvous').discovered=true;at(s,'rendezvous').name='<script>bad</script>';
 const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),helpers={escape,num:(n,p=0)=>n.toFixed(p),icon:()=>'',actionButton:(label)=>`<button>${escape(label)}</button>`};
 const before=copy(s),view={late:{mother:{...s.late.mother,...motherView(s)}}},html=motherPanel(s,view,helpers);assert.match(html,/Local construction/);assert.match(html,/Existing daughters/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);assert.deepEqual(s,before);
});
