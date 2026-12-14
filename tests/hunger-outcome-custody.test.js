import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hungerPlanetaryOutcome} from '../src/hunger-outcomes.js';
import {communityHuntLedgerTick,communityHuntCapture,communityHuntRelease,communityHuntProcess,restoreCommunityHuntLedger} from '../src/community-hunt-ledger.js';

// Authored native-ledger branches, not earned planetary campaign evidence.
const fixture=()=>{const s=JSON.parse(readFileSync('tests/fixtures/early-organism/earned-v1/decision-boundary.json'));s.communityHunting={cases:[]};return s;};
function capture(s){
 const c={id:`community-hunt-${s.communityHunting.cases.length+1}`,communityId:'city',bodySiteId:s.localHabitat.siteId,count:1,external:false,outcome:null};
 s.communityHunting.cases.push(c);const result=communityHuntCapture(s,{caseId:c.id,...c});assert.ok(result.ok,result.message);c.outcome='captured';return c;
}
const outcome=s=>hungerPlanetaryOutcome(s);
const totalCheck=v=>assert.equal(v.population,v.namedPopulation+v.inTransitPopulation+v.custodyPopulation);

test('native community capture preserves outcome population; release returns it and processing records the only loss',()=>{
 const s=fixture(),initial=outcome(s),c=capture(s),held=outcome(s);
 assert.equal(held.population,initial.population);assert.equal(held.namedPopulation,initial.namedPopulation-1);
 assert.equal(held.custodyPopulation,1);assert.equal(held.communityCustodyPopulation,1);assert.equal(held.raidCustodyPopulation,0);
 assert.equal(held.subjectPopulation,initial.subjectPopulation);totalCheck(held);
 const reopened=JSON.parse(JSON.stringify(s));reopened.communityHuntLedger=restoreCommunityHuntLedger(reopened.communityHuntLedger,reopened);
 assert.deepEqual(outcome(reopened),held,'read/restore never repeats a debit or drops living custody');
 const returned=communityHuntRelease(s,{caseId:c.id});assert.ok(returned.ok);if(returned.pending){s.elapsed+=60;communityHuntLedgerTick(s,60,{onReleased:()=>c.outcome='released'});}else c.outcome='released';
 assert.equal(outcome(s).population,initial.population);assert.equal(outcome(s).custodyPopulation,0);
 const second=capture(s);assert.ok(communityHuntProcess(s,{caseId:second.id}).ok);second.outcome='processed';
 const consumed=outcome(s);assert.equal(consumed.population,initial.population-1);assert.equal(consumed.custodyPopulation,0);
 assert.equal(s.lifeAccount.receipts.at(-1).people,1);totalCheck(consumed);
});

test('strategic raid captives count by named origin through return, custody and rescue transport, not current holder',()=>{
 const s=fixture(),initial=outcome(s),source=s.sites.find(t=>t.id==='city');source.population-=3;
 const r={targetId:'city',remaining:3,status:'returning',location:{kind:'travel',from:'city',to:'hollow'}};s.swarmRaids={records:[r]};
 for(const status of ['returning','held','processing','stranded','rescuing']){
  r.status=status;r.location=status==='held'?{kind:'site',siteId:'not-an-earth-site'}:{kind:'travel',from:'city',to:'not-an-earth-site'};
  const v=outcome(s);assert.equal(v.population,initial.population);assert.equal(v.raidCustodyPopulation,3);assert.equal(v.custodyPopulation,3);totalCheck(v);
 }
 r.remaining=0;r.status='released';source.population+=3;
 assert.equal(outcome(s).population,initial.population);assert.equal(outcome(s).custodyPopulation,0);
});

test('custody has a named-Earth origin scope and never imports the unlocated external first visitor',()=>{
 const s=fixture(),initial=outcome(s);
 s.swarmRaids={records:[{targetId:'city',remaining:2},{targetId:'offworld',remaining:7},{targetId:'first-visitor',remaining:9},{targetId:'city',remaining:0,processed:10}]};
 s.communityHuntLedger={records:[{communityId:'coast',remaining:3},{communityId:'offworld',remaining:11},{communityId:'first-visitor',remaining:13},{communityId:'city',remaining:0,released:2}]};
 s.visitorCustody={sourceId:'first-visitor',siteId:'hollow',people:1,state:'held'};
 const v=outcome(s);assert.equal(v.population,initial.population+5);assert.equal(v.custodyPopulation,5);
 assert.equal(v.raidCustodyPopulation,2);assert.equal(v.communityCustodyPopulation,3);assert.equal(v.subjectPopulation,initial.subjectPopulation);totalCheck(v);
 delete s.visitorCustody;assert.deepEqual(outcome(s),v);
});

test('capturing residents cannot improve the Dominion denominator or turn captive people into subjects',()=>{
 const s=fixture();for(const t of s.sites)t.population=0;
 const city=s.sites.find(t=>t.id==='city'),coast=s.sites.find(t=>t.id==='coast');city.population=21;coast.population=79;coast.health=1;
 s.forces.occupations=[{actorId:'player',siteId:'coast'}];
 const forecast={siteRates:{coast:{service:1},city:{service:1}}},read=()=>hungerPlanetaryOutcome(s,{},forecast);
 assert.equal(read().subjectFraction,.79);capture(s);
 assert.equal(read().population,100);assert.equal(read().subjectPopulation,79);assert.equal(read().subjectFraction,.79);
 s.forces.occupations.push({actorId:'player',siteId:'city'});
 assert.equal(read().subjectPopulation,99);assert.equal(read().subjectFraction,.99,'the captive is not supplied occupied population');
});

test('civic passengers and both custody owners remain separate non-overlapping denominator terms',()=>{
 const s=fixture(),initial=outcome(s);
 s.institutions.passengerManifests=[{status:'travelling',count:4},{status:'arrived',count:9}];
 s.swarmRaids={records:[{targetId:'city',remaining:2}]};s.communityHuntLedger={records:[{communityId:'coast',remaining:3}]};
 const frozen=JSON.stringify(s),v=outcome(s);assert.equal(v.population,initial.population+9);
 assert.equal(v.inTransitPopulation,4);assert.equal(v.custodyPopulation,5);assert.equal(v.namedPopulation,initial.namedPopulation);
 totalCheck(v);assert.equal(JSON.stringify(s),frozen,'projection must never mutate native owners');
});
