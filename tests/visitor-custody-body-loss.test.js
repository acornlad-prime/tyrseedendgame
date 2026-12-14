import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {captureEncounterVisitor,visitorCustodyAction,visitorCustodyBodyLost,visitorCustodyReason,visitorCustodyView,restoreVisitorCustody} from '../src/visitor-custody.js';
import {firstContactCustodyOutcome,restoreFirstContact} from '../src/first-contact.js';
import {consumeEncounterVisitor} from '../src/encounter-consumption.js';
import {lifeAccountView} from '../src/life-account.js';

// Authored ambush/loss branches of an immutable earned checkpoint. These verify
// owner boundaries and replay safety, not an earned defeat or recovery campaign.
function held(){
 const s=JSON.parse(readFileSync('tests/fixtures/early-organism/earned-v1/decision-boundary.json'));
 const h=s.firstContact.hunt,body=s.sites.find(t=>t.id===s.firstContact.siteId);
 Object.assign(h,{observed:true,method:'ambush',preparation:null});
 h.actions.push({id:'observe',at:s.elapsed-60,costKg:0},{id:'ambush',at:s.elapsed-30,costKg:6});
 h.spentKg+=6;s.stats.spent+=6;body.biomass-=6;
 const result=captureEncounterVisitor(s,body);assert.ok(result.ok,result.message);
 Object.assign(s.firstContact,{choice:'capture',phase:'report',resolvedAt:s.elapsed});h.evidence.missing=1;
 s.event=null;s.paused=false;
 return s;
}
const body=s=>s.sites.find(t=>t.id===s.visitorCustody.siteId);
const balances=s=>({population:s.sites.map(t=>[t.id,t.population]),habitat:structuredClone(s.localHabitat),account:structuredClone(s.lifeAccount),consumption:s.encounterConsumption,reserves:s.sites.map(t=>t.biomass),gathered:s.totalGathered});
const metrics=s=>Object.fromEntries(lifeAccountView(s).groups.flatMap(g=>g.metrics).map(m=>[m.id,m.value]));
const lose=s=>Object.assign(body(s),{owned:false,ruined:true,health:0});
const restore=s=>{const next=JSON.parse(JSON.stringify(s));next.firstContact=restoreFirstContact(next.firstContact,next);next.visitorCustody=restoreVisitorCustody(next.visitorCustody,next);return next;};

for(const survivor of [true,false])test(`body loss releases the external visitor alive with ${survivor?'another heart surviving':'last-heart extinction'}`,()=>{
 const s=held();
 if(survivor){const other=s.sites.find(t=>t.id!==body(s).id);Object.assign(other,{owned:true,ruined:false,health:1});other.organs.heart=1;}
 lose(s);if(!survivor){s.ending={kind:'extinction'};s.paused=true;}
 const before=balances(s),keys=Object.keys(s.visitorCustody),ending=structuredClone(s.ending);let outcomes=0,notes=0;
 const api={onOutcome:(state,outcome)=>{outcomes++;assert.equal(outcome,'released');firstContactCustodyOutcome(state,outcome);},note:()=>notes++};
 const result=visitorCustodyBodyLost(s,body(s).id,api);assert.ok(result.ok,result.message);
 assert.equal(s.visitorCustody.state,'released');assert.equal(s.visitorCustody.resolvedAt,s.elapsed);
 assert.deepEqual(Object.keys(s.visitorCustody),keys,'no schema inflation of legacy custody records');
 assert.deepEqual(balances(s),before);assert.deepEqual(s.ending,ending);
 assert.equal(metrics(s)['captive-living'],0);assert.equal(metrics(s).losses,0);
 assert.equal(visitorCustodyView(s).releasedPeople,1);assert.equal(s.firstContact.choice,'display');
 assert.equal(s.firstContact.hunt.evidence.missing,0);assert.equal(s.firstContact.hunt.evidence.witness,1);
 assert.ok(s.actors.directorate.knownSites.includes(body(s).id));assert.equal(outcomes,1);assert.equal(notes,1);
 const reopened=restore(s);assert.deepEqual(reopened,s);
 const frozen=JSON.stringify(reopened);
 assert.equal(visitorCustodyBodyLost(reopened,body(s).id,api),null);
 assert.equal(visitorCustodyAction(reopened,'visitor-custody',{id:'release'},api).ok,false);
 assert.equal(visitorCustodyAction(reopened,'visitor-custody',{id:'process'},api).ok,false);
 assert.equal(consumeEncounterVisitor(reopened,body(reopened)).ok,false);
 assert.equal(JSON.stringify(reopened),frozen);assert.equal(outcomes,1);assert.equal(notes,1);
});

test('an old stranded held save remains exact and permits release, never processing',()=>{
 const s=held();lose(s);const reopened=restore(s);assert.deepEqual(reopened,s);
 assert.match(visitorCustodyReason(reopened,'process'),/survive/);assert.equal(visitorCustodyReason(reopened,'release'),'');
 const before=balances(reopened);
 assert.ok(visitorCustodyAction(reopened,'visitor-custody',{id:'release'},{onOutcome:firstContactCustodyOutcome}).ok);
 assert.deepEqual(balances(reopened),before);assert.deepEqual(restore(reopened),reopened);
});

test('unrelated body-loss notifications and missing or resolved custody are inert',()=>{
 const s=held(),before=JSON.stringify(s);let calls=0;
 assert.equal(visitorCustodyBodyLost(s,'another-body',{onOutcome:()=>calls++}),null);assert.equal(JSON.stringify(s),before);
 assert.equal(visitorCustodyBodyLost({},'hollow'),null);assert.equal(calls,0);
 assert.ok(visitorCustodyAction(s,'visitor-custody',{id:'process'}).ok);
 const consumed=JSON.stringify(s);assert.equal(visitorCustodyBodyLost(s,body(s).id,{onOutcome:()=>calls++}),null);
 assert.equal(JSON.stringify(s),consumed);assert.equal(calls,0);
});

test('rescue reports a witness without restarting an already funded search',()=>{
 const s=held();s.firstContact.phase='search';s.firstContact.suppliesCommitted=40;s.actors.directorate.investigation=75;
 const supplies=s.actors.directorate.supplies;lose(s);
 visitorCustodyBodyLost(s,body(s).id,{onOutcome:firstContactCustodyOutcome});
 assert.equal(s.actors.directorate.investigation,75);assert.equal(s.actors.directorate.supplies,supplies);
 assert.equal(s.firstContact.phase,'search');assert.equal(s.firstContact.suppliesCommitted,40);
});

for(const survivor of [true,false])test(`A37 actual engine loss hook resolves first visitor with ${survivor?'a surviving reserve heart':'final extinction'}`,async()=>{
 const {act,restoreGame}=await import('../src/engine.js');const s=restoreGame(held()),holder=body(s),people=s.sites.reduce((n,t)=>n+t.population,0),deathCount=s.lifeAccount.receipts.length;
 // Explicit authored military-loss boundary, never claimed as an earned assault.
 if(survivor){const reserve=s.sites.find(t=>t.id==='quarry');reserve.owned=true;reserve.discovered=true;reserve.health=1;reserve.ruined=false;reserve.organs.heart=1;reserve.organCosts.heart=[100];}
 s.event={id:'assault',siteId:holder.id,strength:1e9,eyebrow:'Owner test',title:'Authored body loss',body:'Native defeat transaction',choices:[{id:'withdraw',label:'Withdraw',description:'Sacrifice this body.'}]};s.paused=true;
 const r=act(s,'choice',{id:'withdraw'});assert.ok(r.ok,r.message);assert.equal(s.visitorCustody.state,'released');assert.equal(holder.ruined,true);assert.equal(s.lifeAccount.receipts.length,deathCount);assert.equal(s.encounterConsumption,null);assert.equal(s.localHabitat.externalInputKg,0);assert.equal(s.localHabitat.gutKg,0);assert.equal(s.sites.reduce((n,t)=>n+t.population,0),people);assert.equal(!!s.ending,!survivor);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),JSON.parse(JSON.stringify(s)));
});
test('destroying the one-use visitor restraint records its paid capital loss once',()=>{const s=held(),prior=s.stats.lost;visitorCustodyBodyLost(s,body(s).id);assert.equal(s.stats.lost,prior+6);visitorCustodyBodyLost(s,body(s).id);assert.equal(s.stats.lost,prior+6);});
