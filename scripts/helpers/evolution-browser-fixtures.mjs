// Focused, prepared v0.22 interface contracts. No earned whole-campaign claim.
// Factories belong to their subsystem workers; this file only selects actions
// and verifies the ordinary engine/native-save boundary used by the browser.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act,createGame,getView,restoreGame,ORGANS,SAVE_VERSION} from '../../src/engine.js';
import {restoreMicrobialOrigin,microbialOriginAdult} from '../../src/microbial-origin.js';
import {endingBody,endingLedger} from '../../src/epilogue.js';
import {preparedEvolutionBodyFixture} from './evolution-body-fixture.mjs';
import {preparedRegionalConsequences} from '../../tests/helpers/evolution-regions-fixture.js';
import {createSocietyScenario} from '../../tests/helpers/evolution-society-fixture.js';
import {prepareEvolutionExpeditionsFixture} from './evolution-expeditions-fixture.mjs';
import {prepareMotherPresence,preparePublishedAftermath} from '../../tests/helpers/evolution-mother-aftermath-fixtures.js';
import {prepareConflictState,paidEnemy,discoverConflicts,conflictApi} from '../../tests/helpers/evolution-conflicts-fixtures.js';
import {launchOperation} from '../../src/forces.js';
import {evolutionExpeditionsPanel} from '../../src/evolution-expeditions-ui.js';
import {evolutionMotherPanel} from '../../src/evolution-mother-ui.js';
import {evolutionAftermathPanel} from '../../src/evolution-aftermath-ui.js';
import {evolutionConflictsPanel} from '../../src/evolution-conflicts-ui.js';
import {evolutionBodyPanel} from '../../src/evolution-body-ui.js';
import {evolutionRegionsPanel} from '../../src/evolution-regions-ui.js';
import {evolutionSocietyResidentsPanel,evolutionSocietyDescendantsPanel} from '../../src/evolution-society-ui.js';

export const EVOLUTION_SYSTEMS=Object.freeze(['evolutionBody','evolutionRegions','evolutionExpeditions','evolutionSociety','evolutionMother','evolutionConflicts','evolutionAftermath']);
export const EVOLUTION_BROWSER_SCENARIOS=Object.freeze([
 'Embodied senses: pay to reshape an actual wetland body; unfinished paid work survives export/reload',
 'Regional consequences: fund one downstream response to observed upstream damage with exact local cost',
 'Persistent expeditions: select an actual party, pay preparation, reserve that exact body and order a physical retreat',
 'Recurring residents: meet one located household and remember its earlier years without inventing population or elapsed generations',
 'Descendant society: two real independent neighbors each pay their own share of one shared undertaking',
 'Mother throughout life: remembered encounters lead to a bounded advance and actual repayment',
 'Limited conflicts: hear exact demands and pay for a negotiated pause without inventing victory',
 'Playable aftermath: visit a real place, acknowledge an unfinished obligation and choose a legacy without changing the original ending',
 'Authentic published v0.21 completed life: schema20 migrates with no invented connected-world history',
]);
const clone=structuredClone;
const at=(s,id)=>s.sites.find(t=>t.id===id);
const near=(a,b,label)=>assert(Math.abs(a-b)<1e-7,`${label}: ${a} versus ${b}`);
export function evolutionCommand(s,action,payload={}){const r=act(s,action,payload);assert.equal(r.ok,true,`${action}: ${r.message}`);return r;}
function native(s){
 // These explicitly prepared v0.22 scenarios predate microscopic starts. Use
 // the native legacy-adult initializer, without inventing paid origin history.
 // The preserved published ending is already migrated and stays untouched.
 if(!microbialOriginAdult(s)){
  assert.equal(s.microbialOrigin.stage,'frozen');assert.deepEqual(s.microbialOrigin.jobs,[]);
  s.microbialOrigin=restoreMicrobialOrigin(undefined,s,true);
 }
 assert(microbialOriginAdult(s),'Connected-world prepared inputs are adult lives');
 assert.equal(s.event,null,'Prepared UI inputs have no unanswered blocking event');s.paused=true;evolutionCommand(s,'speed',{value:s.speed});
 const json=JSON.parse(JSON.stringify(s));assert.equal(json.version,SAVE_VERSION);
 assert.deepEqual(restoreGame(clone(json)),json,'Prepared connected-world save must restore exactly');return json;
}
const step=(action,payload,extra={})=>({action,payload,...extra});
const renderers={body:evolutionBodyPanel,regions:evolutionRegionsPanel,residents:evolutionSocietyResidentsPanel,descendants:evolutionSocietyDescendantsPanel,expeditions:evolutionExpeditionsPanel,mother:evolutionMotherPanel,conflicts:evolutionConflictsPanel,aftermath:evolutionAftermathPanel};
export function renderEvolutionScenario(id,state){return renderers[id](state,getView(state,{includePlanning:false}),{});}
/** Prepared regional confrontation. The old plateau-to-uplands shortcut now
 * crosses an ocean. Stage a paid nursery at the neighboring European foundry;
 * the existing opposing treasury still pays for its bodies and real operation. */
function preparedLocalNurseryConflict(){
 const s=prepareConflictState(),target=at(s,'foundry');
 Object.assign(target,{owned:true,discovered:true,health:1,biomass:4000});
 for(const id of ['heart','collector','nursery','cortex'])if(!target.organs[id]){
  const cost=ORGANS.find(row=>row.id===id).cost;target.organs[id]=1;target.organCosts[id]=[cost];target.biomass-=cost;s.stats.spent+=cost;
 }
 const group=paidEnemy(s,'directorate','plateau');
 s.campaign.factions.directorate.knownSites.push(target.id);s.campaign.factions.directorate.relation=-20;
 const launched=launchOperation(s,{actorId:'directorate',kind:'secure',sourceId:'plateau',siteId:target.id,groupIds:[group.id],support:80,withdrawAt:.4},conflictApi);
 assert.equal(launched.ok,true,launched.message);discoverConflicts(s);s.selectedSite=target.id;return s;
}
export function prepareEvolutionBrowserFixtures(){
 const body=native(preparedEvolutionBodyFixture('choice'));
 const regions=native(preparedRegionalConsequences({respond:false}));
 const residents=native(createSocietyScenario({pairs:false}));
 const descendants=native(createSocietyScenario({residents:false}));
 const expeditions=native(prepareEvolutionExpeditionsFixture({native:false}));
 const expeditionRoute=getView(expeditions,{includePlanning:false}).evolutionExpeditions.available.find(r=>r.id==='abandoned_nursery');
 const expeditionOption=expeditionRoute.options.find(o=>!o.disabledReason&&!o.participantId);assert(expeditionOption,'A visible actual body/kit must be able to pay');
 const mother=native(prepareMotherPresence());
 const conflicts=native(preparedLocalNurseryConflict()),claim=conflicts.evolutionConflicts.records.find(c=>c.kind==='nursery');assert(claim);
 const published=JSON.parse(readFileSync(new URL('../../tests/fixtures/published-v21-completed-life.json',import.meta.url),'utf8'));
 const aftermath=native(preparePublishedAftermath(clone(published)));
 const afterStart=clone(aftermath);evolutionCommand(afterStart,'life-aftermath-start');
 const afterView=getView(afterStart,{includePlanning:false}).evolutionAftermath,place=afterView.places[0],obligation=afterView.obligations.find(o=>o.id==='service:settlement-2')||afterView.obligations[0];
 assert(place,'A final visit requires an actual retained place');assert(obligation,'The actual published life retains an unfinished obligation');
 const afterVisit=clone(afterStart);evolutionCommand(afterVisit,'life-aftermath-visit',{siteId:place.siteId});evolutionCommand(afterVisit,'life-aftermath-obligation',{id:obligation.id,choice:'retain'});
 const finalChoice=getView(afterVisit,{includePlanning:false}).evolutionAftermath.choices.find(c=>c.id==='source');assert(finalChoice,'Published Host qualification supplies the actual source legacy');
 return {
  body:{state:body,tab:'body',panel:'[data-key="evolution-body"]',steps:[step('life-evolve-body-start',{id:'estuary-skin',siteId:'marsh',peerId:null},{repeat:true})]},
  expeditions:{state:expeditions,lifeSection:'life-world',panel:'[data-key="evolution-expeditions"]',steps:[step('life-expedition-start',{id:expeditionRoute.id,groupId:expeditionOption.groupId,kitId:expeditionOption.kitId,participantId:expeditionOption.participantId},{summary:'Choose the body, preparation and optional witness',repeat:true,checkpoint:'preparing'}),step('life-expedition-retreat',{id:'life-expedition-1'},{repeat:true})]},
  regions:{state:regions,section:'frontiers',panel:'[data-key="evolution-regions"]',steps:[step('life-evolve-region-respond',{id:'glasswater_watershed',responseId:'northwater_silt_screens'},{disclosure:'[data-key="evolution-region-glasswater_watershed"]',repeat:true})]},
  residents:{state:residents,section:'residents',panel:'#life-society-residents',steps:[step('life-society-household',{id:'water-house',choice:'meet'}),step('life-society-household',{id:'water-house',choice:'past'},{repeat:true})]},
  mother:{state:mother,lifeSection:'life-story',panel:'#evolution-mother-panel',steps:[step('life-mother-presence-advance',{sourceId:'rendezvous',siteId:'pelagos'},{summary:'Ask for help you can actually use',repeat:true,checkpoint:'advance-owed'}),step('life-mother-presence-repay',{siteId:'pelagos'},{summary:'Review the 150-biomass repayment',repeat:true})]},
  conflicts:{state:conflicts,section:'crises',panel:'#life-conflicts',steps:[step('life-conflict-hear',{id:claim.id},{keyboard:true}),step('life-conflict-parley',{id:claim.id},{summary:'Ask the commander for a local pause',repeat:true})]},
  aftermath:{state:aftermath,panel:'[data-key="evolution-aftermath-panel"]',steps:[step('life-aftermath-start',{}),step('life-aftermath-visit',{siteId:place.siteId},{keyboard:true,checkpoint:'visited'}),step('life-aftermath-obligation',{id:obligation.id,choice:'retain'},{summary:obligation.title}),step('life-aftermath-legacy',{choice:finalChoice.id},{repeat:true})]},
  descendants:{state:descendants,section:'legacy',panel:'#life-society-descendants',steps:[step('life-society-project',{id:descendants.evolutionSociety.pairs[0].id,kind:'shelters'},{summary:'Propose shared work or support',repeat:true})]},
 };
}
export function expectedEvolutionOutcome(scenario){const s=clone(scenario.state);for(const {action,payload}of scenario.steps)evolutionCommand(s,action,payload);return s;}
export function verifyEvolutionCheckpoint(id,scenario,actual,stepCount=scenario.steps.length){
 const expected=expectedEvolutionOutcome({...scenario,steps:scenario.steps.slice(0,stepCount)});
 assert.deepEqual(actual,expected,`${id}: visible actions must match exact engine state, reserves, receipts and history`);
 assert.deepEqual(restoreGame(clone(actual)),actual,`${id}: native save round trip`);return expected;
}
export function verifyEvolutionOutcome(id,scenario,actual){
 const expected=verifyEvolutionCheckpoint(id,scenario,actual),before=scenario.state;
 assert.equal(actual.elapsed,before.elapsed,`${id}: prepared UI actions never simulate an earned campaign`);
 if(id==='body'){
  const job=actual.evolutionBody.jobs.at(-1);assert.equal(job.status,'building');assert.equal(job.progress,0);assert(job.cost>0);assert.equal(actual.evolutionBody.bodies.length,0);
  near(at(actual,'marsh').biomass,at(before,'marsh').biomass-job.cost,'Only the actual local body pays');
  assert.deepEqual(actual.sites.map(t=>t.organs),before.sites.map(t=>t.organs));
 }
 if(id==='regions'){
  const job=actual.evolutionRegions.jobs.at(-1);assert.equal(job.status,'building');assert.equal(job.progress,0);assert.equal(job.cost,80);
  near(at(actual,'reservoir').biomass,at(before,'reservoir').biomass-80,'Actual downstream reserve pays');
  assert.deepEqual(actual.sites.map(t=>t.population),before.sites.map(t=>t.population));
 }
 if(id==='residents'){
  const h=actual.evolutionSociety.households.find(h=>h.id==='water-house');assert.deepEqual(h.entries.map(e=>e.id),['meet','past']);assert.equal(h.generation,'shared');
  assert.deepEqual(actual.sites,before.sites);assert.deepEqual(actual.stats,before.stats);
 }
 if(id==='expeditions'){
  const record=actual.evolutionExpeditions.records[0];assert.equal(actual.evolutionExpeditions.records.length,1);assert.equal(record.status,'returning');assert.equal(record.steps.length,0);assert(record.cost>0);assert.equal(record.refunded,0);
  near(at(actual,record.siteId).biomass,at(before,record.siteId).biomass-record.cost,'Preparation actually debits its source and retreat does not teleport a refund');
  const reservation=actual.forces.reservations.find(r=>r.id===record.reservationId);assert(reservation);assert.equal(reservation.jobId,record.id);assert.deepEqual(reservation.groupIds,[record.groupId]);
  assert.deepEqual(actual.forces.groups.find(g=>g.id===record.groupId).capital,before.forces.groups.find(g=>g.id===record.groupId).capital);
 }
 if(id==='mother'){
  near(at(actual,'pelagos').biomass,at(before,'pelagos').biomass-30,'120 received and 150 actually returned');
  assert.notEqual(actual.evolutionMother.advance.repaidAt,null);
 }
 if(id==='conflicts'){
  const c=actual.evolutionConflicts.records.find(c=>c.kind==='nursery');assert.equal(c.approach,'truce');assert.equal(c.truceUntil,before.elapsed+180);assert.notEqual(c.status,'settled');
  near(at(actual,'hollow').biomass,at(before,'hollow').biomass-60,'Primary heart pays negotiated compensation');
  near(actual.campaign.factions.directorate.biomass,before.campaign.factions.directorate.biomass+60,'Actual opposing treasury receives compensation');
  assert.equal(actual.forces.operations.find(o=>o.id===c.evidenceId).status,'withdrawn');
  assert.deepEqual(actual.sites.map(t=>[t.id,t.owner,t.population]),before.sites.map(t=>[t.id,t.owner,t.population]));
  assert.equal(actual.stats.assaultsSurvived,before.stats.assaultsSurvived);
 }
 if(id==='aftermath'){
  assert.equal(actual.evolutionAftermath.status,'completed');assert(actual.evolutionAftermath.visit);assert.equal(actual.evolutionAftermath.response.choice,'retain');assert(actual.evolutionAftermath.legacy);
  for(const key of ['ending','sites','fleet','stats','elapsed'])assert.deepEqual(actual[key],before[key],`Final attention choices preserve original ${key}`);
  assert.deepEqual(actual.late.outcome,before.late.outcome);
 }
 if(id==='descendants'){
  const j=actual.evolutionSociety.projects.at(-1);assert.equal(j.status,'working');assert.equal(j.members.length,2);
  for(const m of j.members){assert.equal(m.cost,45);assert.equal(m.progress,0);near(at(actual,m.siteId).biomass,at(before,m.siteId).biomass-45,'Each independent mind pays its own share');assert.equal(actual.campaign.daughters.find(d=>d.id===m.actorId).project.cost,45);}
  near(at(actual,'hollow').biomass,at(before,'hollow').biomass,'Parent reserve does not pay independent shares');
 }
 return expected;
}
export function verifyEvolutionBrowserContracts(fixtures){
 for(const [id,scenario]of Object.entries(fixtures)){
  const s=clone(scenario.state),before=clone(s),html=renderEvolutionScenario(id,s);
  assert(html.length>0,`${id}: the prepared panel is relevant`);assert.deepEqual(s,before,`${id}: view and panel are pure`);
  for(const command of scenario.steps){
   const current=renderEvolutionScenario(id,s),decode=x=>x.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
   const controls=[...current.matchAll(/<button[^>]*data-action="([^"]+)"[^>]*data-life-payload="([^"]+)"[^>]*>/g)].filter(m=>m[1]===command.action&&decode(m[2])===JSON.stringify(command.payload));
   assert.equal(controls.length,1,`${id}: the next exact payload has one native control`);assert(!controls[0][0].includes(' disabled'),`${id}: the actual integrated forecast enables this action`);
   evolutionCommand(s,command.action,command.payload);
   if(command.repeat){const once=clone(s),r=act(s,command.action,command.payload);assert.equal(r.ok,false,`${id}: repeated action is rejected`);assert.deepEqual(s,once,`${id}: repeated action must not debit again`);}
  }
  verifyEvolutionOutcome(id,scenario,s);
 }
 return {passed:true,preparedFixtures:true,browserChecksRun:false,campaignAcceptance:false,release:'0.22.0',saveVersion:23,scenarios:EVOLUTION_BROWSER_SCENARIOS};
}
export function verifyPublishedEvolutionMigration(raw,migrated=restoreGame(clone(raw))){
 assert.equal(raw.version,20,'Actual published v0.21 used schema20');assert(raw.ending,'Use the preserved published completed life');assert.equal(migrated.version,SAVE_VERSION);
 const fresh=createGame();
 // Current releases reconstruct authored geography from the catalogue. Saved
 // balances, ownership, people, anatomy, costs and historical prose are not
 // catalogue fields and must remain byte-for-byte equivalent after parsing.
 const definitionFields=['name','description','trait','purpose','access','x','y','areaKm2','biome','continent','ecosystem','jurisdiction','latitude','localAuthority','longitude','nativeFraction','representedArea','scale','terrestrial','populationScope'];
 const expectedSites=raw.sites.map(saved=>{
  const definition=fresh.sites.find(site=>site.id===saved.id),expected=clone(saved);assert(definition);
  for(const field of definitionFields){if(Object.hasOwn(definition,field))expected[field]=clone(definition[field]);else delete expected[field];}
  return expected;
 });
 assert.deepEqual(migrated.sites,expectedSites,'Published v0.21 preserves every dynamic site field and uses current authored geography');
 for(const key of Object.keys(raw).filter(k=>!['version','sites'].includes(k)))assert.deepEqual(migrated[key],raw[key],`Published v0.21 preserves ${key}`);
 for(const key of EVOLUTION_SYSTEMS){assert(migrated[key],`${key} initialized`);for(const [field,value]of Object.entries(migrated[key]))if(Array.isArray(value))assert.deepEqual(value,[],`${key}.${field}: no invented history on migration`);}
 assert.deepEqual(migrated.evolutionBody,fresh.evolutionBody);
 // A current renderer adds the explicitly legacy-derived policy label and uses
 // current place names. With those presentation inputs restored, every old
 // ending paragraph/ledger entry must still be identical; new systems cannot
 // smuggle in invented achievements. The stored ending was checked above.
 assert.deepEqual(migrated.hungerSovereignty.history,[]);assert.deepEqual(migrated.hungerSovereignty.tributes,{});
 for(const field of ['strategy','government'])if(migrated.hungerSovereignty[field])assert.equal(migrated.hungerSovereignty[`${field}Origin`],'legacy');
 const historicalPresentation={...migrated,sites:raw.sites,hungerSovereignty:raw.hungerSovereignty};
 assert.equal(endingBody(historicalPresentation),endingBody(raw));assert.equal(endingLedger(historicalPresentation),endingLedger(raw));
 assert.deepEqual(restoreGame(clone(migrated)),migrated);
 return {passed:true,fromRelease:'0.21.0',fromSchema:20,toSchema:23,browserChecksRun:false,campaignAcceptance:false};
}
