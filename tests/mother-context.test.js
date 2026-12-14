import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,getView,restoreGame,DISCOVERIES} from '../src/engine.js';
import {motherCompactOffers,motherAction,motherTick,motherView,restoreMotherEconomy} from '../src/mother.js';
import {newDaughter,governanceAction,governanceTick} from '../src/governance.js';
import {addGroup} from '../src/forces.js';
import {anatomy,run} from './helpers/mobility-fixture.js';
const at=(s,id)=>s.sites.find(t=>t.id===id),copy=structuredClone;
const api={note(){},home:s=>at(s,'hollow')};
const price=s=>motherCompactOffers(s).offers[1].amount;
function base(){const s=createGame();s.campaign.act=5;s.late.mother.stage='demands';s.discoveries.push('lineage_memory');Object.assign(at(s,'pelagos'),{owned:true,discovered:true,biomass:4000});s.selectedSite='pelagos';return s;}
function combat(s,actor='player',count=10,siteId='pelagos'){return addGroup(s,{actorId:actor,formId:'warden',capital:Array(count).fill(70),siteId,biomass:count*3});}
function daughter(s){const t=at(s,'marsh');Object.assign(t,{owned:true,discovered:true,biomass:1000,health:1});const d=newDaughter(s,'daughter-1',t);s.campaign.daughters.push(d);at(s,'hollow').biomass=3000;return d;}
function command(s,action,p={}){const r=motherAction(s,action,p,api);assert.equal(r.ok,true,r.message);}
function tick(s,n){for(let i=0;i<n;i++){s.elapsed++;motherTick(s,{siteRates:{pelagos:{maintenanceFactor:1}}},1,api);}}

test('stellar leverage requires ready paid combat bodies with carried supply, not labels or distant bodies',()=>{
 const s=base();s.campaign.path='dominion';s.campaign.policies.mind='commonwealth';assert.equal(price(s),100);
 const g=combat(s);assert.equal(price(s),75);g.biomass=29;assert.equal(price(s),100);g.biomass=30;g.readiness=.49;assert.equal(price(s),100);g.readiness=1;g.location.siteId='hollow';assert.equal(price(s),100);g.location={kind:'ark'};assert.equal(price(s),100);g.location={kind:'site',siteId:'pelagos'};
 const enemy=combat(s,'mother',10,'cradle');assert.equal(price(s),100);enemy.capital.push(...Array(10).fill(70));enemy.biomass=60;assert.equal(price(s),125);enemy.actorId='daughter-1';assert.equal(price(s),75,'another mind’s troops never count as Mother or player command');
});

test('daughter presence earns nothing; completed paid shared work earns a discount, and breaches have a material repair path',()=>{
 const s=base(),d=daughter(s);d.status='independent';assert.equal(price(s),100);
 const result=governanceAction(s,'joint-project',{id:'joint-grid',siteId:'marsh',partnerId:d.id},api);assert.equal(result.ok,true,result.message);assert.equal(price(s),100,'a paid promise is not completed work');
 s.elapsed+=180;governanceTick(s,{siteRates:{marsh:{governanceFactor:1,service:1}}},180,api);
 const a=s.governance.agreements.find(a=>a.kind==='joint-project');assert.ok(a.asset);assert.equal(price(s),75);
 a.status='breached';a.breach='Unpaid services';assert.equal(price(s),150);const before=at(s,'hollow').biomass,reserve=at(s,'marsh').biomass;
 assert.equal(governanceAction(s,'agreement-compensate',{id:a.id},api).ok,true);assert.equal(at(s,'hollow').biomass,before-a.terms.compensation);assert.equal(at(s,'marsh').biomass,reserve+a.terms.compensation);assert.equal(price(s),75);
 d.grievance=65;assert.equal(price(s),150);assert.equal(governanceAction(s,'daughter-gift',{id:d.id,amount:300},api).ok,true);assert.equal(price(s),75);a.asset.lost=true;assert.equal(price(s),100);
});

test('accepted levy is snapshotted before circumstances change, moves exact stock and roundtrips',()=>{
 const s=base(),g=combat(s);command(s,'mother-pay');command(s,'mother-parley',{kind:'provision'});assert.equal(s.lineage.negotiation.terms.amount,75);
 g.readiness=0;assert.equal(price(s),100);assert.deepEqual(restoreMotherEconomy(copy(s.lineage),s),s.lineage);tick(s,120);assert.equal(s.lineage.compact.terms.amount,75);
 const p=at(s,'pelagos'),stock=p.biomass,mother=s.late.mother.biomass;command(s,'mother-clause-pay');assert.equal(p.biomass,stock-75);assert.equal(s.late.mother.biomass,mother+75);assert.equal(s.lineage.received,75);assert.deepEqual(restoreMotherEconomy(copy(s.lineage),s),s.lineage);
 command(s,'mother-parley',{kind:'provision'});assert.equal(s.lineage.negotiation.terms.amount,100);assert.equal(s.lineage.compact.terms.amount,75);tick(s,120);assert.equal(s.lineage.compact.terms.amount,100);
 for(const amount of [0,49,76,301]){const raw=copy(s.lineage);raw.compact.terms.amount=amount;assert.throws(()=>restoreMotherEconomy(raw,s));}
});

test('earned stellar proof is required and UI price matches acceptance and exact full save resume',()=>{
 const s=base();s.campaign.path='partnership';s.campaign.city.status='aided';s.actors.directorate.defeated=true;s.flags={encounter:true,echo:true,pactOffered:true};s.discoveries=DISCOVERIES.map(d=>d.id);
 anatomy(s,'hollow',{cortex:3,solar:1});anatomy(s,'pelagos',{heart:1,cortex:1,nursery:1,reef:1,solar:1});for(const f of Object.values(s.campaign.factions))f.cooldown=10000;
 assert.equal(getView(s).late.mother.offers.offers[1].amount,100);run(s,240);assert.equal(getView(s).late.mother.offers.context.independentHome,true);assert.equal(getView(s).late.mother.offers.offers[1].amount,75);
 assert.equal(act(s,'mother-pay').ok,true);const thin=copy(s);at(thin,'pelagos').biomass=200;assert.equal(getView(thin).late.mother.offers.offers[1].amount,75);assert.equal(act(thin,'mother-parley',{kind:'provision'}).ok,true);assert.equal(thin.lineage.negotiation.terms.amount,75,'the negotiation fee cannot reprice the accepted clause');assert.equal(getView(thin).late.mother.offers.context.independentHome,false);assert.deepEqual(restoreGame(copy(thin)),thin);assert.equal(act(s,'mother-parley',{kind:'provision'}).ok,true);assert.equal(s.lineage.negotiation.terms.amount,75);assert.deepEqual(restoreGame(copy(s)),s);
 run(s,120);assert.equal(s.lineage.compact.terms.amount,75);assert.equal(act(s,'mother-clause-pay').ok,true);assert.equal(s.lineage.received,75);assert.deepEqual(restoreGame(copy(s)),s);
 anatomy(s,'pelagos',{reef:0});assert.equal(getView(s).late.mother.offers.context.independentHome,false);assert.equal(s.lineage.compact.terms.amount,75,'loss of present proof does not retroactively rewrite consent');
});

test('stacked favorable context is bounded and offer inspection cannot alter reserves or rights',()=>{
 const s=base(),d=daughter(s);d.status='independent';governanceAction(s,'joint-project',{id:'joint-grid',siteId:'marsh',partnerId:d.id},api);s.elapsed=180;governanceTick(s,{siteRates:{marsh:{governanceFactor:1,service:1}}},180,api);combat(s);
 const before=copy(s);assert.equal(price(s),50);assert.equal(price(s),50);assert.deepEqual(s,before);
});


test('Mother view reuses one supplied forecast and quote for all offer reasons',()=>{
 const s=base();s.late.mother.paid=1000;s.late.commissioning.records.pelagos={progress:240,produced:120,qualifiedAt:240};
 const f={siteRates:{pelagos:{maintenanceFactor:1}}},seen=[],hooks={...api,commissioning:(state,site,forecast)=>{seen.push(forecast);assert.equal(state,s);assert.equal(site.id,'pelagos');return {qualified:true};}};
 const before=copy(s),view=motherView(s,hooks,f);assert.deepEqual(seen,[f],'one quote reuses the supplied physical forecast, without per-reason recomputation');assert.equal(view.offers.offers[1].amount,75);assert.equal(view.offerReasons.length,2);assert.deepEqual(s,before);
 seen.length=0;const rejected=motherAction(s,'mother-parley',{},hooks);assert.equal(rejected.ok,false);assert.match(rejected.message,/concrete/);assert.deepEqual(seen,[],'a missing clause cannot cause an unused qualification calculation');assert.deepEqual(s,before);
});
