import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {restoreGame,quotePlanetaryInvasion} from '../src/engine.js';
import {planetaryKnowledgeAction as action,planetaryKnowledgeQuote as quote,planetaryKnowledgeTick as tick,planetaryKnowledgeView,planetaryCapabilityReceipts,planetaryExpeditionSampledKg,validatePlanetaryKnowledge} from '../src/planetary-knowledge.js';
import {planetaryWarRoute} from '../src/planetary-war.js';
import {planetaryMetabolismAction,planetaryMetabolismQuote,planetaryCombatReservation,damagePlanetaryCombatTissue,planetaryMetabolismProof} from '../src/planetary-metabolism.js';
import {hiveGeneticSources} from '../src/hive-mutations.js';
import {planetaryKnowledgePanel,planetaryKnowledgeBootstrapGuidance} from '../src/planetary-knowledge-ui.js';
const p={sourceTheaterId:'an_refuges',targetTheaterId:'ocn_southern',sourceId:'southern-abyssal-web',infiltrationKg:1012,fuelKg:0,depth:'deep',question:'site'};
const checkpoint=()=>JSON.parse(fs.readFileSync(new URL('../artifacts/v054-continuous/047-reviewed-final-source-bridge/checkpoint.json',import.meta.url))).state;
// Isolated owner-contract diagnostics, NOT an earned continuation: the attention
// collaborator is a declared test double. Material, paid refit, travel, losses,
// native stock, escrow and save validators are real. The canonical same-life
// runner separately owns unassisted cognition -> return -> research -> crossing.
const api={planetaryWarRoute,planetaryCognitionAttention:s=>({components:[{holderIds:['an_refuges'],capacity:20,demand:0}],rowFactors:Object.fromEntries((s.planetaryWar.knowledge?.records||[]).map(r=>[r.id,1]))})};
function fixture(){const s=checkpoint();const q=planetaryMetabolismAction(s,'planetary-metabolism-allocate',{theaterId:'an_refuges',profile:'infiltration'});assert(q.ok,q.reason);return s;}
function runUntil(s,id,status,max=900){for(let i=0;i<max*4;i++){const r=s.planetaryWar.knowledge.records.find(r=>r.id===id);if(r.status===status)return r;s.elapsed+=.25;tick(s,.25,api);}assert.fail('Bounded owner segment did not reach '+status);}
const near=(a,b)=>assert(Math.abs(a-b)<.001,`${a} != ${b}`);
test('actual founder exposes the adjacent probe before allocation; native attention remains required',()=>{
 const s=checkpoint(),before=structuredClone(s),v=planetaryKnowledgeView(s),html=planetaryKnowledgePanel(v,'an_refuges');assert(v.sources.some(x=>x.id===p.sourceId));assert.match(planetaryKnowledgeBootstrapGuidance(v,'an_refuges'),/Grow the missing infiltration anatomy from actual local reserve/);assert.match(html,/Need marine circulation/);assert.match(html,/Reserve 1,012 kg/);assert.match(html,/data-invasion-form="planetary-knowledge-sample"/);
 assert.equal(quotePlanetaryInvasion(s,'planetary-knowledge-sample',p).ok,false);assert.deepEqual(s,before);
 const absent=structuredClone(s);delete absent.planetaryMetabolism.nodes.an_refuges;assert(!planetaryKnowledgeView(absent).sources.some(x=>x.id===p.sourceId));
});
test('only exact small adjacent sampling probe bypasses marine expression; quotes never mutate',()=>{
 const s=fixture(),before=structuredClone(s),q=quote(s,'planetary-knowledge-sample',p,api);assert(q.ok,q.reason);assert(q.route.distanceKm>0);assert(q.route.travelSeconds>0);assert.equal(q.pressureKitKg,12);assert.equal(q.infiltrationKg,1012);assert.equal(q.surveySeconds,180);assert.equal(q.attentionDemand,planetaryKnowledgeView(s).bootstrapAttentionDemand);
 for(const change of [{infiltrationKg:1000},{infiltrationKg:1013},{targetTheaterId:'ocn_n_atlantic',sourceId:'abyssal-web'},{linkId:'invented'}])assert.equal(quote(s,'planetary-knowledge-sample',{...p,...change},api).ok,false);
 assert.equal(quote(s,'planetary-knowledge-recon',p,api).ok,false);assert.equal(planetaryWarRoute(s,'an_refuges','ocn_southern').ok,false);assert.equal(planetaryMetabolismQuote(s,'planetary-metabolism-link',{fromId:'an_refuges',toId:'ocn_southern'}).ok,false);assert.equal(planetaryMetabolismQuote(s,'planetary-metabolism-found',{fromId:'an_refuges',linkId:'invented'}).ok,false);assert.deepEqual(s,before);
});
test('paid probe consumes shell once, finite analysis is waste, only actual return exposes evidence and save restores exactly',()=>{
 const s=fixture(),body=s.planetaryMetabolism.nodes.an_refuges,before={tissue:body.roles.infiltration,fuel:body.fuelKg,stock:s.planetaryTheaters.theaters.ocn_southern.stockKg,waste:s.planetaryMetabolism.totals.wasteKg,area:s.planetaryTheaters.theaters.ocn_southern.controlledAreaKm2},q=quote(s,'planetary-knowledge-sample',p,api),started=action(s,'planetary-knowledge-sample',p,api);assert(started.ok,started.reason);
 const e=planetaryCombatReservation(s,started.reservationId);assert.equal(e.infiltrationKg,1000);assert.equal(e.lostKg,12);near(body.roles.infiltration,before.tissue-1012);near(body.fuelKg,before.fuel-q.fuelKg);assert.equal(planetaryCapabilityReceipts(s,'deep').length,0);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const r=runUntil(s,started.id,'returning');assert(r.sample);assert.equal(planetaryCapabilityReceipts(s,'deep').length,0);assert.equal(hiveGeneticSources(s,'deep').length,0);near(s.planetaryMetabolism.totals.wasteKg-before.waste,r.sample.amountKg);assert.equal(planetaryExpeditionSampledKg(s,'ocn_southern'),r.sample.amountKg);assert.deepEqual(restoreGame(structuredClone(s)),s);
 runUntil(s,started.id,'completed');assert.equal(planetaryCapabilityReceipts(s,'deep')[0].sourceId,p.sourceId);assert(hiveGeneticSources(s,'deep').some(x=>x.kind==='planetary-expedition'));near(body.roles.infiltration,before.tissue-12);assert(body.fuelKg<before.fuel);assert.equal(s.planetaryTheaters.theaters.ocn_southern.controlledAreaKm2,before.area);assert.equal(body.expressions.length,0);assert.equal(planetaryWarRoute(s,'an_refuges','ocn_southern').ok,false);assert.doesNotThrow(()=>validatePlanetaryKnowledge(s.planetaryWar.knowledge,s));assert.deepEqual(restoreGame(structuredClone(s)),s);assert(planetaryMetabolismProof(s).conserved);
 for(let i=0;i<33;i++){const a=action(s,'planetary-knowledge-recon',{sourceTheaterId:'an_refuges',targetTheaterId:'an_refuges',infiltrationKg:1000,fuelKg:0},api);assert(a.ok,a.reason);runUntil(s,a.id,'completed');}assert.equal(s.planetaryWar.knowledge.archive.capabilities[0].sourceId,p.sourceId);assert(s.planetaryWar.knowledge.archive.sampledKg[p.sourceId]>0);assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('recall and destruction after collection never award genetics',()=>{
 for(const afterCollection of [false,true]){const s=fixture(),started=action(s,'planetary-knowledge-sample',p,api);assert(started.ok);if(afterCollection){runUntil(s,started.id,'returning');const e=planetaryCombatReservation(s,started.reservationId);damagePlanetaryCombatTissue(s,e.id,{infiltrationKg:e.infiltrationKg});runUntil(s,started.id,'lost');assert(planetaryExpeditionSampledKg(s,'ocn_southern')>=3-1e-6);}else{assert(action(s,'planetary-knowledge-recall',{id:started.id},api).ok);assert.deepEqual(restoreGame(structuredClone(s)),s);runUntil(s,started.id,'recalled');}assert.equal(planetaryCapabilityReceipts(s,'deep').length,0);assert.equal(hiveGeneticSources(s,'deep').length,0);assert.deepEqual(restoreGame(structuredClone(s)),s);assert(planetaryMetabolismProof(s).conserved);}
});

test('active paid probe labels already committed attention, not another admission requirement',()=>{
 const s=JSON.parse(fs.readFileSync(new URL('../artifacts/v054-continuous/057-paid-pressure-probe-desktop/checkpoint.json',import.meta.url))).state,before=structuredClone(s),v=planetaryKnowledgeView(s),html=planetaryKnowledgeBootstrapGuidance(v,'an_refuges');
 assert.match(html,/attention workload is already committed in this component/);assert.doesNotMatch(html,/requires .*free attention/);assert.match(html,/survivors must return/);assert.deepEqual(s,before);
});
