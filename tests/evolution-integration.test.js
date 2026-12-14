import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame, act, step, getView, restoreGame} from '../src/engine.js';
import {prepareEvolutionExpeditionsFixture} from '../scripts/helpers/evolution-expeditions-fixture.mjs';
import {preparedRegionalConsequences} from './helpers/evolution-regions-fixture.js';
import {unfoldingState} from '../src/progressive-ui.js';
import {endingBody,endingLedger} from '../src/epilogue.js';
import {JOINT_PROJECTS} from '../src/governance.js';
const systems=['evolutionBody','evolutionRegions','evolutionExpeditions','evolutionSociety','evolutionMother','evolutionAftermath','evolutionConflicts'];
const copy=structuredClone;
test('connected-world states initialize at each birthplace and remain pure across native round trips',()=>{
 for(const origin of ['hollow','marsh','quarry','reservoir']){
  const s=createGame(origin),before=copy(s),v=getView(s,{includePlanning:false});
  assert.equal(s.version,21);
  for(const key of systems){assert.ok(s[key],key);assert.ok(v[key],key);}
  assert.deepEqual(s,before);
  assert.deepEqual(restoreGame(copy(s)),s);
  step(s,1);assert.deepEqual(restoreGame(copy(s)),s);
 }
});
test('actual published v0.21 life migrates without changing prior achievements or material history',()=>{
 const raw=JSON.parse(readFileSync(new URL('./fixtures/published-v21-completed-life.json',import.meta.url)));
 assert.equal(raw.version,20);assert.ok(raw.ending);
 const s=restoreGame(copy(raw));assert.equal(s.version,21);
 for(const key of ['ending','sites','elapsed','stats','totalGathered','projects','discoveries','late','fleet','campaign','descendants','settlements','lifeStory','experienceBonds','experienceFinales','campaignLegacy','campaignRivals','campaignFrontiers','campaignResidents','campaignCrises'])assert.deepEqual(s[key],raw[key],key);
 for(const key of systems)assert.ok(s[key],key);
 assert.deepEqual(restoreGame(copy(s)),s);
});
test('native connected-world saves require all new subsystem records',()=>{
 for(const key of systems){const raw=createGame();delete raw[key];assert.throws(()=>restoreGame(raw),key);}
});
test('a finished life rejects unrelated new commands without changing its record',()=>{
 const s=restoreGame(JSON.parse(readFileSync(new URL('./fixtures/published-v21-completed-life.json',import.meta.url))));
 for(const action of ['life-evolve-body-start','life-evolve-region-start','life-expedition-launch','life-society-choose','life-mother-presence-choose','life-conflict-choose']){
  const before=copy(s);assert.equal(act(s,action,{}).ok,false,action);assert.deepEqual(s,before,action);
 }
});

test('fresh navigation does not mistake empty expedition offers for progress',()=>{
 const s=createGame(),v=getView(s,{includePlanning:false});assert.equal(v.evolutionExpeditions.available.length,0);assert.equal(unfoldingState(s,v).life,false);
});
function expeditionOption(s,witness=true){const offer=getView(s,{includePlanning:false}).evolutionExpeditions.available[0];const option=offer.options.find(o=>!o.disabledReason&&!!o.participantId===witness);assert.ok(option,'An actual available party');return {id:offer.id,...option};}
test('actual reserved expedition saves restore and witness commitments are mutually exclusive',()=>{
 const s=prepareEvolutionExpeditionsFixture({witness:true}),p=expeditionOption(s);
 assert.equal(act(s,'life-expedition-start',p).ok,true);assert.deepEqual(restoreGame(copy(s)),s);
 const d=s.campaign.daughters.find(d=>d.id===p.participantId);
 for(const [action,payload]of [['recall',{id:d.id}],['daughter-independence',{id:d.id}],['joint-project',{id:JOINT_PROJECTS[0].id,siteId:d.siteId,partnerId:d.id}]]){const before=copy(s);assert.equal(act(s,action,payload).ok,false);assert.deepEqual(s,before);}
 const opposite=prepareEvolutionExpeditionsFixture({witness:true}),d2=opposite.campaign.daughters[0];
 assert.equal(act(opposite,'joint-project',{id:JOINT_PROJECTS[0].id,siteId:d2.siteId,partnerId:d2.id}).ok,true);
 const offer=getView(opposite,{includePlanning:false}).evolutionExpeditions.available[0];assert(offer.witnesses.find(w=>w.id===d2.id).disabledReason);assert(!offer.options.some(o=>o.participantId===d2.id&&!o.disabledReason));
});
test('regional upkeep is debited once and exact allocated work advances in the main simulation',()=>{
 const s=preparedRegionalConsequences({active:true}),j=s.evolutionRegions.jobs.find(j=>j.completedAt!==null);assert.ok(j);
 const beforePaid=j.upkeepPaid;s.paused=false;s.event=null;s.lifeStory.pending=null;
 const f=getView(s,{includePlanning:false}),rate=f.siteRates[j.siteId].evolutionRegionsUpkeep;
 const before=s.elapsed;step(s,.25);assert.equal(s.elapsed,before+.25);assert(Math.abs(j.upkeepPaid-beforePaid-rate*.25)<1e-7);assert.deepEqual(restoreGame(copy(s)),s);
});
test('the optional aftermath seals the exact displayed account and cannot reopen competing codas',()=>{
 const s=restoreGame(JSON.parse(readFileSync(new URL('./fixtures/published-v21-completed-life.json',import.meta.url)))),body=endingBody(s),ledger=endingLedger(s),elapsed=s.elapsed;
 assert.equal(act(s,'life-aftermath-start').ok,true);assert.deepEqual(s.evolutionAftermath.archive.account,{body,ledger});
 const place=s.evolutionAftermath.places[0];assert.equal(act(s,'life-aftermath-visit',{siteId:place.siteId}).ok,true);
 assert.equal(act(s,'life-rhythm-coda',{id:'remember'}).ok,false);assert.equal(endingBody(s),body);assert.equal(endingLedger(s),ledger);
 step(s,60);assert.equal(s.elapsed,elapsed);assert.deepEqual(restoreGame(copy(s)),s);
});

test('aftermath archive compares record values rather than imported property order',()=>{
 const s=restoreGame(JSON.parse(readFileSync(new URL('./fixtures/published-v21-completed-life.json',import.meta.url))));
 assert.equal(act(s,'life-aftermath-start').ok,true);
 s.evolutionAftermath.archive.ending=Object.fromEntries(Object.entries(s.evolutionAftermath.archive.ending).reverse());
 s.evolutionAftermath.archive.outcome=Object.fromEntries(Object.entries(s.evolutionAftermath.archive.outcome).reverse());
 assert.deepEqual(restoreGame(copy(s)),s);
});
