import test from 'node:test';
import assert from 'node:assert/strict';
import {createSocietyScenario} from './helpers/evolution-society-fixture.js';
import {restoreEvolutionSociety,evolutionSocietyTick,evolutionSocietyView} from '../src/evolution-society.js';
import {namedHouseholdPlanetaryCaptureQuote,namedHouseholdPlanetaryCaptureCommit,namedHouseholdPlanetaryCustodyOutcome,namedHouseholdPlanetaryCaptureLocation,validateNamedHouseholdPlanetaryCaptures,nativeNamedHouseholdPopulation} from '../src/named-household-identity.js';
import {ensurePlanetaryTheaters,controlPlanetaryNamedSite,transferPlanetaryNamedPeople,planetaryWorldRemainderProof,restorePlanetaryTheaters} from '../src/planetary-theaters.js';
import {createPlanetaryMetabolism} from '../src/planetary-metabolism.js';
import {restoreLifeAccount,lifeAccountView,recordLifeAccountOutcome} from '../src/life-account.js';

// Explicitly authored focused identity checkpoint, not an earned campaign or a
// garrison affordability test. Native roundup work/escrow has its war scenario.
function fixture(population=2){
 const s=createSocietyScenario({pairs:false}),t=s.sites.find(t=>t.id==='foundry');
 Object.assign(t,{owned:true,discovered:true,ruined:false,health:1,owner:null,administration:'rule',population});
 assert(s.evolutionSociety.households.some(h=>h.id==='shift-house'));Object.assign(s.evolutionSociety.households.find(h=>h.id==='shift-house'),{status:'home',siteId:'foundry',last:null});
 s.discoveries.push('planetary_metabolism');assert(ensurePlanetaryTheaters(s).ok);assert(controlPlanetaryNamedSite(s,t.id,{theaterId:'eu_central',operationId:'authored-paid-conquest'}).ok);
 s.planetaryMetabolism??=createPlanetaryMetabolism(s);s.planetaryMetabolism.reservations.push({id:'authored-garrison',operationId:'authored-garrison',sourceTheaterId:'eu_central',targetTheaterId:'eu_central',status:'reserved',garrisonSiteId:'foundry',garrisonArrivalAt:s.elapsed,garrisonReturnAt:null,garrisonSupply:null,defenseKg:10000,fuelKg:1000,armorFactor:1});
 return s;
}
const selection={householdId:'shift-house',siteId:'foundry',memberIds:['elder','younger']};
const household=s=>s.evolutionSociety.households.find(h=>h.id==='shift-house');
const owner=s=>s.planetaryTheaters.namedSites.foundry;
const move=(s,count,kind,extra={})=>transferPlanetaryNamedPeople(s,'foundry',count,{kind,source:kind==='capture'?'population':'captured',...extra});
function capture(s){const result=move(s,2,'capture',selection);assert(result.ok,result.message);assert.equal(result.people,2);return household(s);}
function valid(s){assert(validateNamedHouseholdPlanetaryCaptures(s));assert.deepEqual(restoreEvolutionSociety(s.evolutionSociety,s),s.evolutionSociety);assert.deepEqual(restoreLifeAccount(s.lifeAccount,s),s.lifeAccount);assert.deepEqual(restorePlanetaryTheaters(s.planetaryTheaters,s),s.planetaryTheaters);}

test('named conquest permits exact living custody without meeting or personhood research; census debits once and no food appears',()=>{
 const s=fixture();s.discoveries=[];assert.equal(household(s).entries.length,0);const t=s.sites.find(t=>t.id==='foundry'),biomass=t.biomass,before=planetaryWorldRemainderProof(s).totals.independentEarthAndTransitPeople;
 assert(namedHouseholdPlanetaryCaptureQuote(s,selection).ok);assert.equal(move(s,2,'capture').people,0,'Anonymous capture still excludes protected people.');
 const h=capture(s);assert.equal(t.population,0);assert.equal(owner(s).captured,2);assert.equal(t.biomass,biomass);assert.equal(h.status,'captured');assert.equal(nativeNamedHouseholdPopulation(s,'foundry'),0);assert.equal(h.planetaryCapture.captureEnd-h.planetaryCapture.captureStart,2);assert.equal(planetaryWorldRemainderProof(s).totals.independentEarthAndTransitPeople,before,'Custody remains alive and is counted only in the geographic owner.');
 assert.equal(move(s,2,'capture',selection).ok,false);assert.equal(t.population,0);assert.equal(owner(s).captured,2);assert.equal(evolutionSocietyView(s).households.find(h=>h.id==='shift-house').choices.length,0);valid(s);
});

test('capture requires whole exact independent membership, native control and arrived supplied garrison',()=>{
 for(const edit of [s=>s.planetaryMetabolism.reservations[0].garrisonArrivalAt=s.elapsed+1,s=>s.planetaryMetabolism.reservations[0].fuelKg=0,s=>owner(s).controlled=false,s=>s.sites.find(t=>t.id==='foundry').owner='sibling',s=>household(s).journey={id:'actual-departure',after:0},s=>household(s).cohortId='passenger-1',s=>household(s).unifications=[{members:['elder']}],s=>s.hungerMinds.people.push({id:'mind-shift-house',householdId:'shift-house',status:'active'}),s=>s.hungerUnification.jobs.push({sourceHouseholdId:'shift-house',status:'building'}),s=>s.regionalTransport.orders.push({fromId:'site:foundry',loading:{people:2}})]){
  const s=fixture();edit(s);const before=structuredClone(s);assert.equal(namedHouseholdPlanetaryCaptureQuote(s,selection).ok,false);assert.equal(move(s,2,'capture',selection).ok,false);assert.deepEqual(s,before);
 }
 const s=fixture();for(const memberIds of [[],['elder'],['elder','elder'],['elder','invented']])assert.equal(namedHouseholdPlanetaryCaptureQuote(s,{...selection,memberIds}).ok,false);assert.equal(move(s,1,'capture',selection).ok,false);
});

test('partial native processing assigns exact identities without another census debit or automatic second death',()=>{
 const s=fixture();capture(s);const t=s.sites.find(t=>t.id==='foundry'),biomass=t.biomass;
 s.elapsed+=.25;assert.equal(move(s,1,'consume').people,1);assert.equal(household(s).status,'captured');assert.deepEqual(household(s).planetaryCapture.dispositions.map(d=>[d.memberId,d.kind,d.exitCursor]),[['elder','consume',1]]);assert.equal(owner(s).captured,1);assert.equal(t.population,0);assert.equal(t.biomass,biomass,'The geography/identity bridge never awards food; metabolism owns recovery.');valid(s);
 s.elapsed+=.25;assert.equal(move(s,1,'consume').people,1);assert.equal(household(s).status,'consumed');assert.equal(owner(s).captured,0);assert.equal(owner(s).consumed,2);assert.equal(t.population,0);assert.equal(nativeNamedHouseholdPopulation(s,t),0);const metrics=lifeAccountView(s).groups[0].metrics;assert.equal(metrics.find(m=>m.id==='consumed').value,2);assert.equal(metrics.find(m=>m.id==='losses').value,2);valid(s);
 s.elapsed+=30;evolutionSocietyTick(s,{},30,{});assert.equal(household(s).status,'consumed');assert.match(namedHouseholdPlanetaryCaptureLocation(household(s)).reason,/history/);valid(s);
});

test('FIFO identity slots use every captured departure, not only prior consumption, and release remains living census',()=>{
 const s=fixture(12);assert.equal(move(s,10,'capture').people,10);assert.equal(move(s,3,'consume').people,3);assert.equal(move(s,2,'kill').people,2);assert.equal(move(s,5,'evacuate').people,5);assert.equal(owner(s).captured,0);capture(s);assert.equal(household(s).planetaryCapture.captureStart,10);
 s.elapsed+=.25;assert.equal(move(s,1,'consume').people,1);assert.equal(household(s).planetaryCapture.dispositions[0].exitCursor,11);assert.equal(household(s).planetaryCapture.dispositions[0].sourceCursor,4);
 const destination=s.sites.find(t=>t.id==='metropolis'),before=destination.population;s.elapsed+=.25;assert.equal(move(s,1,'evacuate',{targetSiteId:'metropolis'}).people,1);assert.equal(destination.population,before+1);assert.equal(household(s).status,'unlocated');assert.equal(household(s).planetaryCapture.dispositions[1].exitCursor,12);assert.equal(household(s).planetaryCapture.dispositions[1].targetSiteId,'metropolis');assert.equal(owner(s).captured,0);valid(s);
});

test('native killed custody is a non-food death and exact capture history cannot be forged or replayed',()=>{
 const s=fixture();capture(s);s.elapsed+=.25;assert.equal(move(s,2,'kill').people,2);assert.equal(household(s).status,'lost');assert.equal(owner(s).consumed,0);assert.equal(owner(s).killed,2);valid(s);
 for(const edit of [c=>household(c).planetaryCapture.captureEnd++,c=>household(c).planetaryCapture.dispositions[0].memberId='younger',c=>household(c).planetaryCapture.dispositions[0].exitCursor=4,c=>household(c).planetaryCapture.dispositions[0].sourceCursor=20,c=>household(c).status='home',c=>c.lifeAccount.sourceRanges=c.lifeAccount.sourceRanges.filter(r=>r.sourceId!=='foundry.kill')]){const c=structuredClone(s);edit(c);assert.throws(()=>validateNamedHouseholdPlanetaryCaptures(c));}
 const before=structuredClone(s);assert.equal(namedHouseholdPlanetaryCaptureCommit(s,{...selection,captureTotal:2}).ok,false);assert.equal(namedHouseholdPlanetaryCustodyOutcome(s,{siteId:'foundry',kind:'kill',count:2}).ok,false);assert.deepEqual(s,before);
});

test('identity commit refuses invented capture evidence and unrelated custody remains a no-op',()=>{
 const s=fixture(),before=structuredClone(s);assert.equal(namedHouseholdPlanetaryCaptureCommit(s,{...selection,captureTotal:2}).ok,false);assert.deepEqual(s,before);assert.equal(namedHouseholdPlanetaryCustodyOutcome(s,{siteId:'metropolis',kind:'consume',count:100}).ok,true);assert.deepEqual(s,before);
});


test('a divided household exposes only its remaining independent member and retains the separate unified identity receipt',()=>{
 // Authored historical unification owner, not a new research or cooperation gate.
 const s=fixture(1),h=household(s),jobId='authored-earlier-unification';h.status='divided';h.unifications=[{jobId,members:['elder'],mode:'forced',time:s.elapsed,capitalMoved:0}];
 s.hungerUnification.jobs.push({id:jobId,kind:'unify',sourceHouseholdId:h.id,sourceMembers:['elder'],siteId:'foundry',coercive:true,status:'complete'});
 assert(recordLifeAccountOutcome(s,{sourceSystem:'unification',sourceId:jobId,eventId:'identity',at:s.elapsed,siteId:'foundry',domainId:null,outcome:'unified-living',people:1,coercive:true,legacyLossRef:null}).ok);
 const identity=structuredClone(h.unifications),q=namedHouseholdPlanetaryCaptureQuote(s,{...selection,memberIds:['younger']});assert(q.ok,q.reason);assert.equal(q.people,1);assert.deepEqual(q.memberIds,['younger']);assert.equal(namedHouseholdPlanetaryCaptureQuote(s,selection).ok,false);assert.equal(namedHouseholdPlanetaryCaptureQuote(s,{...selection,memberIds:['elder']}).ok,false);
 s.elapsed+=.25;assert.equal(move(s,1,'capture',{...selection,memberIds:['younger']}).people,1);assert.equal(owner(s).captured,1);assert.equal(s.sites.find(t=>t.id==='foundry').population,0);assert.deepEqual(household(s).unifications,identity);valid(s);
 s.elapsed+=.25;assert.equal(move(s,1,'consume').people,1);assert.equal(household(s).status,'consumed');assert.deepEqual(household(s).unifications,identity);assert.deepEqual(household(s).planetaryCapture.dispositions.map(d=>d.memberId),['younger']);assert.equal(owner(s).consumed,1);valid(s);
 for(const edit of [c=>household(c).unifications[0].members=['younger'],c=>household(c).unifications[0].time=s.elapsed,c=>c.lifeAccount.receipts=c.lifeAccount.receipts.filter(r=>r.sourceId!==jobId),c=>c.hungerUnification.jobs[0].sourceMembers=['younger']]){const bad=structuredClone(s);edit(bad);assert.throws(()=>validateNamedHouseholdPlanetaryCaptures(bad));}
});
