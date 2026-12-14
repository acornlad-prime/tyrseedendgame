import test from 'node:test';import assert from 'node:assert/strict';
import {departureStrategyInput,departureStrategyBranch,SOURCE} from './fixtures/departure-strategy-v069/scenario.js';
import {fixture,buildAll} from './fixtures/planetary-awakening-authored-v045.js';
import {planetaryAwakeningAction as act,planetaryAwakeningQuote as quote,planetaryAwakeningProof as proof,planetaryAwakeningAttentionDemands,restorePlanetaryAwakening as restore} from '../src/planetary-awakening.js';
import {DEPARTURE_PREPARATION as C,departurePreparationProof,departurePreparationDemands,departurePreparationCapability,departurePreparationView,validDeparturePreparation} from '../src/planetary-departure-preparation.js';
import {planetaryWarAction,planetaryWarActionQuote,restorePlanetaryWar} from '../src/planetary-war.js';
import {planetaryCombatReservation} from '../src/planetary-metabolism.js';
import {planetaryDeparturePreparationPanel,planetaryHuntEquipmentReview} from '../src/planetary-departure-ui.js';
const close=(a,b)=>assert(Math.abs(a-b)<=Math.max(1e-5,Math.abs(a)*1e-9),`${a} != ${b}`),prepare=(f,kind='navigation',id=SOURCE)=>f.act('planetary-awakening-prepare',{theaterId:id,kind,confirm:true});
const input=departureStrategyInput(),record=f=>f.s.planetaryAwakening.preparation?.[0];
function valid(f){assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);if(f.s.planetaryWar)assert.deepEqual(restorePlanetaryWar(f.s.planetaryWar,f.s),f.s.planetaryWar);}
function action(f,kind){const p={sourceTheaterId:SOURCE,targetTheaterId:SOURCE,assaultKg:1000,defenseKg:C.guardKg,fuelKg:Math.max(1e7,C.guardKg*.05),serviceSeconds:180,confirm:true};const name=kind==='custody'?'planetary-roundup':'planetary-assault',payload=kind==='custody'?{...p,people:100}:kind==='road'?{...p,operationMode:'cut-route',transitFormationId:input.formationId}:{...p,operationMode:'hold-corridor',corridorId:input.linkId},q=planetaryWarActionQuote(f.s,name,payload,f.api);if(q.minimumFuel>payload.fuelKg)payload.fuelKg=Math.ceil(q.minimumFuel);return planetaryWarAction(f.s,name,payload,f.api);}
const humanTotal=s=>Object.values(s.planetaryTheaters.theaters).reduce((a,t)=>a+t.population+t.displaced+t.captured+t.consumed+t.killed+t.incorporated,0);

test('same witnessed window: launch growth, custody, road interception and artery guard change real outcomes',()=>{
 const branches=Object.fromEntries(['prepare','custody','road','artery'].map(k=>[k,departureStrategyBranch(input)]));
 const initialPeople=humanTotal(input.state),before=JSON.stringify(input.state);
 for(const [kind,f]of Object.entries(branches)){
  assert((kind==='prepare'?prepare(f):action(f,kind)).ok,kind);
  assert.equal(kind==='prepare'?planetaryWarActionQuote(f.s,'planetary-roundup',{sourceTheaterId:SOURCE,defenseKg:C.guardKg,fuelKg:Math.max(1e7,C.guardKg*.05),people:100},f.api).ok:quote(f.s,'planetary-awakening-prepare',{theaterId:SOURCE,kind:'navigation'},f.api).ok,false,'the same exclusive guard tissue cannot fund both choices');
  f.advance(180);valid(f);close(humanTotal(f.s),initialPeople);
 }
 assert.equal(record(branches.prepare).status,'ready');assert.equal(branches.prepare.s.planetaryTheaters.theaters[SOURCE].captured,0);
 assert.equal(branches.custody.s.planetaryTheaters.theaters[SOURCE].captured,100);assert.equal(record(branches.custody),undefined);
 const formation=f=>f.s.planetaryWar.formations.find(r=>r.id===input.formationId);
 assert.equal(formation(branches.road).status,'moving');assert(formation(branches.road).transitPeople>0);assert.equal(formation(branches.prepare).status,'active');assert.equal(formation(branches.prepare).transitPeople,0);assert.equal(formation(branches.prepare).evacuated,100);
 const route=f=>f.s.planetaryMetabolism.links.find(l=>l.id===input.linkId);
 assert(route(branches.prepare).construction.lostKg>0);assert.equal(route(branches.artery).construction.lostKg,0);
 const strike=branches.artery.s.planetaryWar.events.find(e=>e.kind==='corridor-strike-held');assert(strike?.lostKg>0);assert.equal(strike.remainingStrikeKg,0);assert(branches.artery.s.planetaryWar.assaults.some(o=>o.corridorId===input.linkId&&o.lostKg>=strike.lostKg));
 assert.equal(proof(branches.prepare.s,branches.prepare.api).world.ready,false,'the world gate remains unresolved');assert.equal(JSON.stringify(input.state),before,'shared input is immutable');
});

test('hold, strict reload and paid resume keep tissue and work',()=>{
 const f=departureStrategyBranch(input);assert(prepare(f).ok);f.advance(30);const r=record(f),work=r.workKg,reserve=f.s.planetaryMetabolism.nodes[SOURCE].reserveKg,exports=f.s.planetaryMetabolism.exports.length;assert(work>0);
 assert(f.act('planetary-awakening-prepare-stop',{id:r.id}).ok);assert.equal(r.status,'held');assert.equal(planetaryCombatReservation(f.s,r.reservationId).status,'settled');valid(f);
 assert(f.act('planetary-awakening-prepare-resume',{id:r.id,confirm:true}).ok);assert.equal(r.workKg,work);assert.equal(f.s.planetaryMetabolism.nodes[SOURCE].reserveKg,reserve);assert.equal(f.s.planetaryMetabolism.exports.length,exports);assert.equal(r.guardReservations.length,2);f.advance(150);assert.equal(r.status,'ready');valid(f);
});

test('pending decisions stop automation, preserve the pending owner, and never capture people',()=>{
 const f=departureStrategyBranch(input),before=f.s.planetaryTheaters.theaters[SOURCE].captured;assert(prepare(f).ok);f.s.lifeStory.pending={id:'authored-pending-boundary'};const pending=structuredClone(f.s.lifeStory.pending);f.advance(.25);assert.equal(record(f).status,'held');assert.deepEqual(f.s.lifeStory.pending,pending);assert.equal(f.s.planetaryTheaters.theaters[SOURCE].captured,before);assert.equal(f.act('planetary-awakening-prepare-resume',{id:record(f).id,confirm:true}).ok,false);assert.equal(departurePreparationDemands(f.s).length,0);valid(f);
});

test('unfunded attention runs out its paid guard window without completing work or inventing capability',()=>{
 const f=departureStrategyBranch(input);assert(prepare(f).ok);f.s._attention=0;f.advance(C.guardSeconds);assert.equal(record(f).status,'held');assert.equal(record(f).workKg,0);assert.equal(record(f).readyAt,null);assert(record(f).fuelSpentKg>0);assert.equal(planetaryCombatReservation(f.s,record(f).reservationId).status,'settled');valid(f);
});

function huntFixture(kind){const f=fixture();buildAll(f);const id=f.s.planetaryAwakening.stages.find(r=>r.id==='predation').components[0].theaterId;f.s.planetaryMetabolism.nodes[id].roles.defense=C.guardKg;f.act=(a,p)=>act(f.s,a,p,f.api);if(kind){assert(prepare(f,kind,id).ok);f.advance(180,.25);assert.equal(record(f).status,'ready');}return {...f,id};}
function hunt(f){assert(f.act('planetary-awakening-hunt',{tactic:'envelop',confirm:true}).ok);f.advance(600,.25);assert.equal(f.s.planetaryAwakening.hunt.sorties[0].status,'staging');valid(f);assert(f.act('planetary-awakening-hunt-commit',{}).ok);f.advance(121,.25);valid(f);f.advance(601,.25);valid(f);return f.s.planetaryAwakening.hunt.sorties[0];}
test('navigation and armor physically travel, spend fuel and change actual paid guidance versus surviving hunt tissue',()=>{
 const navigation=huntFixture('navigation'),armor=huntFixture('armor'),plain=huntFixture(),a=hunt(navigation),b=hunt(armor),c=hunt(plain),loan=(r,id)=>r.loans.find(l=>l.theaterId===id);
 assert.equal(a.status,'returned');assert.equal(record(navigation).status,'returned');assert(record(navigation).fuelSpentKg>0);assert(record(navigation).encounterLossKg>0);
 close(loan(a,navigation.id).paidWorkKg,loan(c,plain.id).paidWorkKg*.75);close(loan(b,armor.id).lostKg,loan(c,plain.id).lostKg*.5);assert(loan(b,armor.id).returnedKg>loan(a,navigation.id).returnedKg);assert.equal(a.guidanceQuality,b.guidanceQuality);assert.equal(record(armor).launchedAt,b.startedAt);assert.equal(record(armor).returnedAt,b.endedAt);
});

test('strict new owner rejects forged choices, completion, receipts, guard release and missing owners',()=>{
 const f=huntFixture('navigation');for(const change of [s=>s.planetaryAwakening.preparation[0].kind='armor',s=>s.planetaryAwakening.preparation[0].tier='scout',s=>s.planetaryAwakening.preparation[0].workKg=0,s=>s.planetaryAwakening.preparation[0].fuelKg+=1000,s=>s.planetaryAwakening.preparation[0].guardReservations=[],s=>delete s.planetaryAwakening.preparation,s=>s.planetaryMetabolism.reservations[0].operationId='unpaid']){const s=structuredClone(f.s);change(s);assert.throws(()=>restore(s.planetaryAwakening,s,f.api));}
 const old=fixture();buildAll(old);assert(!Object.hasOwn(old.s.planetaryAwakening,'preparation'));valid(old);
});

test('reviews are inert and name the human and structural stakes before a commitment',()=>{
 const f=departureStrategyBranch(input),before=JSON.stringify(f.s),v=departurePreparationView(f.s,f.api),html=planetaryDeparturePreparationPanel(v,{renderReview:(a,label)=>`<button>${label}</button>`});assert.equal(JSON.stringify(f.s),before);assert.match(html,/same guards/);assert.match(html,/one outward deployment/);assert.match(html,/living custody/);assert.match(html,/witnessed road/);assert.match(html,/growing artery/);assert.match(html,/160 Mt/);assert(v.sources.find(r=>r.theaterId===SOURCE).actions[0].quote.opportunities.length>=2);
});


test('scout costs buy only scout capability and four actual guard commitments bound its nursery',()=>{
 const f=departureStrategyBranch(input),p={theaterId:SOURCE,kind:'navigation',tier:'scout',confirm:true},q=quote(f.s,'planetary-awakening-prepare',p,f.api);assert(q.ok);assert.equal(q.structureKg,4e9);assert.equal(q.guardKg,8e6);assert.equal(q.guardSeconds,240);assert(f.act('planetary-awakening-prepare',p).ok);
 for(let i=1;i<=4;i++){assert.equal(record(f).guardReservations.length,i);assert(f.act('planetary-awakening-prepare-stop',{id:record(f).id}).ok);valid(f);const out=f.act('planetary-awakening-prepare-resume',{id:record(f).id,confirm:true});assert.equal(out.ok,i<4);}
 assert.equal(f.s.planetaryMetabolism.exports.filter(e=>e.id===record(f).id).length,1);
 const ready=departureStrategyBranch(input);assert(ready.act('planetary-awakening-prepare',p).ok);ready.advance(180);assert.equal(record(ready).status,'ready');assert.equal(departurePreparationCapability(record(ready)).guidanceFactor,.95);valid(ready);
});

test('independent preparation workload is added above a dominating integration floor',()=>{
 // Direct demand-function diagnostic only: the integration switch and larger
 // demand floor are authored here, not claimed as earned play or a saved game.
 const f=departureStrategyBranch(input);f.s.planetaryAwakening.integration.enabled=true;f.s.planetaryAwakening.integration.mode='parallel';const before=planetaryAwakeningAttentionDemands(f.s),base=before.reduce((a,r)=>a+r.demand,0);assert(before.some(r=>r.id.startsWith('awakening:integration:')&&r.demand>0));
 assert(prepare(f).ok);const after=planetaryAwakeningAttentionDemands(f.s);close(after.reduce((a,r)=>a+r.demand,0)-base,16e9);close(after.filter(r=>r.id.startsWith('awakening:integration:')).reduce((a,r)=>a+r.demand,0),before.filter(r=>r.id.startsWith('awakening:integration:')).reduce((a,r)=>a+r.demand,0));
});

test('successful capture leaves no target for another nursery; retained physical history stays visible',()=>{
 const f=huntFixture('navigation');hunt(f);const untouched=f.s.planetaryAwakening.stages.find(r=>r.id==='predation').components.find(c=>c.theaterId!==f.id).theaterId,declined=quote(f.s,'planetary-awakening-prepare',{theaterId:untouched,kind:'armor'},f.api);assert.equal(declined.ok,false);assert.match(declined.reason,/No usable outward hunt remains/);assert.equal(departurePreparationView(f.s,f.api).visible,true);
 const plain=huntFixture();hunt(plain);assert.equal(departurePreparationView(plain.s,plain.api).visible,false);
});


test('launch review says unfinished paid folds stay behind and can lose their only useful target',()=>{
 const f=departureStrategyBranch(input);assert(prepare(f).ok);const q=quote(f.s,'planetary-awakening-hunt',{tactic:'envelop'},f.api);assert(q.ok);assert.equal(q.preparations.length,0);assert.equal(q.preparationsLeftBehind.length,1);assert.match(planetaryHuntEquipmentReview(q),/give this hunt no benefit/);assert.match(planetaryHuntEquipmentReview(q),/successful capture exhausts the target/);
});
