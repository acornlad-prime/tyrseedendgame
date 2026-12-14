import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame,act} from '../src/engine.js';
import {motherAction,motherTick,motherView,motherHasSupport,motherKnows,motherOperationSupport,motherFleetFoundReason,motherFleetFound,restoreMotherEconomy} from '../src/mother.js';
import {MOTHER_RECOVERY,createMotherStrategy} from '../src/mother-strategy.js';
import {motherPanel} from '../src/mother-ui.js';
import {recruitForActor,launchOperation} from '../src/forces.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),copy=structuredClone;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const api={note(){},recruit:recruitForActor,launchOperation,motherHasSupport,motherKnows,motherOperationSupport};
const forecast={siteRates:{pelagos:{maintenanceFactor:1},cinderbelt:{maintenanceFactor:1}}};
function base(){const s=createGame();s.campaign.act=5;s.late.mother.stage='demands';s.discoveries.push('lineage_memory');Object.assign(at(s,'pelagos'),{owned:true,discovered:true,biomass:4000});s.selectedSite='pelagos';return s;}
function run(s,n,hooks=api,f=forecast){for(let i=0;i<n;i++){s.elapsed++;s.late.mother.elapsed++;motherTick(s,f,1,hooks);}}
function proposal(s=base()){for(let i=0;i<2000&&!s.lineage.strategy.proposal;i++)run(s,1);assert.ok(s.lineage.strategy.proposal);return s;}
function command(s,action,p={},hooks=api){const result=motherAction(s,action,p,hooks);assert.equal(result.ok,true,result.message);return result;}
function native(s){assert.deepEqual(restoreMotherEconomy(copy(s.lineage),s),s.lineage);near(s.late.mother.biomass,5000+s.late.mother.paid+s.late.mother.earned-s.late.mother.spent);}

test('Mother pays sequential surveys and her own ancestral recovery, then chooses another material goal',()=>{
 const s=base();run(s,600);const q=s.lineage.strategy,j=q.project;assert.equal(j.kind,'survey');assert.equal(j.cost,90);assert.equal(j.progress,0);assert.equal(motherKnows(s,j.targetId),false);assert.equal(q.spent,90);
 run(s,89);assert.equal(motherKnows(s,j.targetId),false);run(s,1);assert.equal(motherKnows(s,j.targetId),true);assert.equal(q.project,null);native(s);
 for(let i=0;i<2400&&q.discoveries.length<2;i++)run(s,1);
 assert.deepEqual(q.discoveries.slice(0,2),['mobility','closed_ecologies']);assert.ok(q.spent>=90+MOTHER_RECOVERY[0].cost+MOTHER_RECOVERY[1].cost);assert.ok(q.completed>=4);native(s);
 const before=copy(s);motherView(s,api,forecast);motherView(s,api,forecast);assert.deepEqual(s,before,'view grants no patterns, supply or progress');
});

test('source loss destroys a funded discovery without granting knowledge and replans elsewhere',()=>{
 const s=base();run(s,600);const q=s.lineage.strategy,j=copy(q.project),lost=s.late.mother.lost;at(s,j.sourceId).owned=true;run(s,1);
 assert.equal(q.project,null);assert.equal(q.lost,j.cost);assert.ok(s.late.mother.lost>=lost+j.cost);assert.equal(motherKnows(s,j.targetId),false);run(s,120);assert.ok(q.project);assert.notEqual(q.project.sourceId,j.sourceId);assert.notEqual(q.project.id,j.id);native(s);
});

test('silence and declined peaceful supply proposals consume Mother’s own bids without forcing war',()=>{
 const s=proposal(),q=s.lineage.strategy,first=q.proposal.id;command(s,'mother-decline-supply');assert.equal(q.proposal,null);assert.equal(s.late.mother.opposed,false);run(s,930);assert.ok(q.proposal);assert.notEqual(q.proposal.id,first);
 run(s,360);assert.equal(q.proposal,null);assert.ok(q.failed>=2);assert.equal(s.forces.operations.filter(o=>o.actorId==='mother').length,0);assert.equal(s.late.mother.opposed,false);native(s);
});

test('finite access earmarks exact compensation and competes with the home’s real feedstock',()=>{
 const s=proposal(),q=s.lineage.strategy,t=at(s,q.proposal.siteId),opening={stock:t.biomass,feed:t.feedstock,mother:s.late.mother.biomass,spent:q.spent};
 command(s,'mother-supply-access');near(s.late.mother.biomass,opening.mother-200);near(t.biomass,opening.stock);near(q.contract.escrow,120);assert.equal(q.contract.capital,80);native(s);
 run(s,100);near(t.feedstock,opening.feed-100);near(t.biomass,opening.stock+20);near(q.harvested,100);near(q.contract.escrow,100);near(q.contract.paid,20);near(q.contract.upkeep,8);native(s);
 const before=s.late.mother.biomass;command(s,'mother-withdraw-access');assert.equal(q.contract,null);near(s.late.mother.biomass,before+100);near(q.spent,opening.spent+100+8+(q.project?.cost||0));assert.equal(s.late.mother.opposed,false);native(s);
});

test('depletion and absent support cannot create concession income and ownership change returns only unpaid escrow',()=>{
 const s=proposal(),q=s.lineage.strategy,t=at(s,q.proposal.siteId);command(s,'mother-supply-access');t.feedstock=2;run(s,10);near(q.harvested,2);near(q.contract.paid,.4);
 const reserve=t.biomass,mother=s.late.mother.biomass,escrow=q.contract.escrow;const mind={id:'daughter-home',name:'Aster',status:'independent',siteId:t.id,holdings:[t.id]};s.campaign.daughters.push(mind);run(s,1);
 assert.equal(q.contract,null);near(t.biomass,reserve);assert.ok(s.late.mother.biomass>=mother+escrow-1);assert.equal(q.harvested,2);assert.deepEqual(s.campaign.daughters[0],mind);native(s);
});

test('routed provision preserves the feeding ground and uses a real source rather than Earth reserves',()=>{
 const s=proposal(),q=s.lineage.strategy,t=at(s,q.proposal.siteId),feed=t.feedstock,stock=t.biomass,mother=s.late.mother.biomass;
 const before=copy(s);assert.equal(motherAction(s,'mother-supply-deliver',{siteId:'hollow',sourceKind:'site'},api).ok,false);assert.deepEqual(s,before);
 command(s,'mother-supply-deliver');near(t.biomass,stock-250);near(t.feedstock,feed);near(s.late.mother.biomass,mother+250);near(q.received,250);assert.equal(q.boundaries[0].until,s.elapsed+900);assert.equal(s.lineage.compact,null);native(s);
});

test('mutual boundaries cost both sides, require ongoing supported work, and expire without touching compacts',()=>{
 const s=proposal(),q=s.lineage.strategy,t=at(s,q.proposal.siteId),stock=t.biomass,mother=s.late.mother.biomass;command(s,'mother-boundary');near(t.biomass,stock-150);near(s.late.mother.biomass,mother-150);assert.equal(q.contract.kind,'boundary');
 run(s,119);near(q.contract.progress,119);assert.equal(q.boundaries.length,0);run(s,30,api,{siteRates:{}});near(q.contract.progress,119);run(s,1);assert.equal(q.contract,null);assert.equal(q.boundaries[0].kind,'boundary');assert.equal(q.boundaries[0].until,s.elapsed+1800);native(s);
 run(s,500);assert.equal(q.proposal,null);assert.equal(s.lineage.compact,null);assert.equal(s.late.mother.opposed,false);native(s);
});

test('accepted compact clauses are never rewritten by continuing strategy, including legacy terms',()=>{
 const s=base();command(s,'mother-pay');command(s,'mother-parley',{kind:'provision'});run(s,120);const terms=copy(s.lineage.compact.terms);command(s,'mother-clause-pay');run(s,700);
 assert.deepEqual(s.lineage.compact.terms,terms);assert.equal(s.lineage.strategy.proposal,null);assert.ok(s.lineage.strategy.spent>0);assert.equal(s.lineage.compact.status,'active');native(s);
});

test('old economy saves acquire no strategy capital, discoveries, pending claims or new compact obligations',()=>{
 const s=base();run(s,540);const raw=copy(s.lineage),money=s.late.mother.biomass;raw.version=2;delete raw.strategy;
 const restored=restoreMotherEconomy(raw,s);assert.deepEqual(restored.strategy,createMotherStrategy());near(s.late.mother.biomass,money);assert.deepEqual(restored.sites,s.lineage.sites);assert.equal(restored.compact,null);
});

test('native strategy memories reject free patterns, invented compensation, forged paths and missing state',()=>{
 const s=proposal();command(s,'mother-supply-access');run(s,20);native(s);
 for(const change of [r=>r.strategy.discoveries.push('seedcraft'),r=>r.strategy.contract.escrow++,r=>r.strategy.contract.paid++,r=>r.strategy.harvested++,r=>r.strategy.received+=250,r=>r.strategy.contract.sourceId='cradle',r=>delete r.strategy]){const raw=copy(s.lineage);change(raw);assert.throws(()=>restoreMotherEconomy(raw,s));}
});

test('Mother foundation uses carried paid capital, establishes actual control, and grants no free anatomy',()=>{
 const s=base();run(s,720);at(s,'pelagos').owned=false;at(s,'pelagos').biomass=0;const t=at(s,'pelagos'),m=s.late.mother;
 const vessel={ownerId:'mother',controllerId:'mother',body:{built:true,location:t.id,voyage:null,biomass:400}};
 assert.equal(motherFleetFoundReason(s,'mother',t),'');m.biomass-=400;m.spent+=400;const treasury=m.biomass;
 const result=motherFleetFound(s,vessel,t,{capital:200},api);assert.equal(result.ok,true,result.message);vessel.body.biomass-=200;
 near(m.biomass,treasury);assert.equal(!!t.lineage,false);assert.equal(t.owned,false);assert.equal(t.owner,null);assert.ok(s.lineage.strategy.holdings.includes(t.id));assert.equal(motherHasSupport(s,t.id),false);
 const row=s.lineage.sites.find(x=>x.siteId===t.id);assert.deepEqual(row.assets.map(x=>x.kind),['anchor']);assert.equal(row.assets[0].capital,200);assert.match(motherFleetFoundReason(s,'mother',t),/unclaimed/);native(s);
 run(s,30);assert.equal(s.lineage.jobs.some(j=>j.siteId===t.id),false,'a remote treasury cannot fund the new port');
 t.biomass+=vessel.body.biomass;vessel.body.biomass=0;run(s,30);assert.ok(s.lineage.jobs.some(j=>j.siteId===t.id&&j.kind==='collector'));assert.ok(t.biomass<20);assert.equal(motherHasSupport(s,t.id),false);native(s);
 act(s,'speed',{value:s.speed});assert.deepEqual(restoreGame(copy(s)),s,'delivered port stock survives a strict whole-game round trip');
 const missingAnchor=copy(s);missingAnchor.lineage.sites.find(row=>row.siteId===t.id).assets=[];assert.throws(()=>restoreGame(missingAnchor));
 const inventedReserve=copy(s);at(inventedReserve,'cinderbelt').biomass=50;assert.throws(()=>restoreGame(inventedReserve));
 const inventedOrgans=copy(s);at(inventedOrgans,t.id).organs.heart=1;at(inventedOrgans,t.id).organCosts.heart=[100];assert.throws(()=>restoreGame(inventedOrgans));
});

test('ark negotiations retain their committed vessel when UI selection changes',()=>{
 const s=base();at(s,'pelagos').biomass=0;Object.assign(s.late.ark,{built:true,launched:true,location:'pelagos',biomass:2000});
 const original=s.late.ark,other={built:true,launched:true,location:'cinderbelt',biomass:500};let selected='vessel-1';
 const hooks={...api,currentVesselId:()=>selected,vesselBodyFor:(state,id)=>id==='vessel-1'?original:other,vesselCargoCapacityUsed:()=>0};
 command(s,'mother-pay',{},hooks);command(s,'mother-parley',{kind:'provision'},hooks);assert.equal(s.lineage.negotiation.sourceVesselId,'vessel-1');run(s,20,hooks);selected='vessel-2';s.late.ark=other;
 run(s,20,hooks);assert.equal(s.lineage.negotiation.progress,40);const stock=original.biomass;command(s,'mother-cancel-talks',{},hooks);near(original.biomass,stock+100);near(other.biomass,500);native(s);
});

test('strategy panel exposes competing costs, paid work and refusal while escaping all place names',()=>{
 const s=proposal();at(s,'pelagos').name='<script>Ocean</script>';const view={late:{mother:{...s.late.mother,...motherView(s,api,forecast)}}};
 const escape=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const helpers={escape,num:(n,p=0)=>n.toFixed(p),icon:()=>'',actionButton:(label,action,id,reason)=>`<button data-action="${action}">${escape(label)}</button>`};
 const before=copy(s),html=motherPanel(s,view,helpers);assert.match(html,/What Mother intends next/);assert.match(html,/Trade up to 600 feedstock for 120 bm/);assert.match(html,/mother-boundary/);assert.match(html,/Decline this proposal/);assert.match(html,/&lt;script&gt;Ocean/);assert.doesNotMatch(html,/<script>/);assert.deepEqual(s,before);
});
