// Prepared interface inputs for the narrow release gate. These are NOT earned campaign evidence.
// State is prepared in Node, never injected or mutated inside a browser page.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {livingAreaView} from '../../src/living-area.js';
import {physicalScaleView} from '../../src/physical-scale.js';
import {act,createGame,step,getView,restoreGame,DISCOVERIES,SAVE_VERSION} from '../../src/engine.js';
import {PLANETARY_DEVELOPMENT_DISCOVERIES} from '../../src/planetary-development-content.js';
import {anatomy,site,run} from '../../tests/helpers/mobility-fixture.js';

export const HUNGER_SAVE_VERSION=SAVE_VERSION;
export const HUNGER_BROWSER_SCENARIOS=Object.freeze([
  'Real fresh microscopic opening: visible thaw, speed, pause, next event, paid adaptation and sensed habitat',
  'Real in-progress microscopic save, export and browser reload; plain physical masses and no advanced menus',
  'Prepared adult: visible paid feeding choice with exact local debit',
  'Prepared completed feeding: visible paid government choice with exact local debit',
  'Prepared completed pair: paid mode/service, native local path, three body inspection tabs, keyboard and sticky navigation',
  'Prepared invasion: visible paid foothold with actual source reserve',
  'Prepared landscapes and human accounts; paid local incorporation and feeding; plain Chronicle Account and collapsed evidence',
  'Prepared marine transport: reserve an existing body and actual fuel/provisions/founding cargo',
  'Prepared physically arrived marine body: disembark and retain exact landed cargo across reload',
  'Migrated earned v0.23 stellar opening: separate living tissue, carried food, manifest and commissioning remain readable',
  'Prepared original body: visible separation, dated report, exact save/reload and lawful reunion',
  'Earned coastal cooperation: readable regional correspondence, enforceable shore promise and exact reload',
  'Prepared Earth pressure: paid staged campaign, witnessed civic response and actual incorporated community resistance/release with exact reload',
  'Ecologically earned regional encounter: visible paid care, exact ongoing costs and native promise save/reload',
  'Prepared coexistence: paid city, body reconstruction, occupation inspection and recurring human scene with exact save/reload',
  'Prepared contested systems: visible paid freight, cognition, human doctrine and theater commitments with exact native export/reload',
  'Authentic published v0.22 completed life: preserve matter and history through migration and native export/reload',
]);
export function hungerCommand(s,action,payload={}){const r=act(s,action,payload);assert.equal(r.ok,true,`${action}: ${r.message}`);return r;}
export function nativeHungerSnapshot(s){
  s.paused=true;hungerCommand(s,'speed',{value:s.speed});
  assert.equal(s.event,null,'Prepared native inputs must not hide an unanswered event');
  assert.equal(s.lifeStory.pending,null);
  const raw=JSON.parse(JSON.stringify(s));assert.equal(raw.version,HUNGER_SAVE_VERSION);
  assert.deepEqual(restoreGame(structuredClone(raw)),raw,'Prepared native save restores without repair');return raw;
}
function advanceUntil(s,predicate,label,maxSeconds=900){
  const deadline=s.elapsed+maxSeconds;s.paused=false;s.speed=1;
  for(let n=0;!predicate(s)&&s.elapsed<deadline&&!s.ending&&n<maxSeconds*4;n++){s.paused=false;run(s,.5);}
  assert(predicate(s),`${label} did not finish by ${s.elapsed}s: ${JSON.stringify({event:s.event?.id,pending:s.lifeStory?.pending,jobs:s.hungerMarine?.structures,passages:s.hungerMarine?.passages})}`);s.paused=true;return s;
}
function completedPolicy(s,kind,id){hungerCommand(s,`life-hunger-policy-${kind}`,{id,sourceId:s.selectedSite});advanceUntil(s,x=>!x.hungerSovereignty.pending,`${kind} ${id}`);return nativeHungerSnapshot(s);}
function completedMarine(s,kind){hungerCommand(s,'life-hunger-marine-build',{kind,siteId:s.selectedSite});advanceUntil(s,x=>x.hungerMarine.structures.some(j=>j.kind===kind&&j.status==='active'),kind);}
function adultScenario(){
  const s=createGame();
  // Earn only the microscopic opening through the ordinary engine. Adult
  // economy/anatomy below are explicitly staged, not attributed to this play.
  while(s.microbialOrigin.stage!=='emerged'&&s.elapsed<600){
    const m=s.microbialOrigin;
    if(m.stage!=='frozen'&&!m.surveyed)hungerCommand(s,'life-microbe-sense');
    if(!m.jobs.some(j=>j.status==='building'))act(s,'life-microbe-start',{id:{frozen:'thaw',cell:'colony-thaw',colony:'habitat',habitat:'tissue',tissue:'emerge'}[m.stage]});
    step(s,.25);
  }
  assert.equal(s.microbialOrigin.stage,'emerged');
  s.campaign.act=4;s.campaign.path='partnership';s.campaign.city.status='aided';s.actors.directorate.defeated=true;
  s.flags={...s.flags,encounter:true,echo:true,pactOffered:true};
  // These interface cases do not earn the new evidence-backed research.
  const paidResearch=new Set(PLANETARY_DEVELOPMENT_DISCOVERIES.map(d=>d.id));
  s.discoveries=DISCOVERIES.filter(d=>!paidResearch.has(d.id)).map(d=>d.id);
  assert.equal(s.planetaryDevelopment.research.length,0);
  for(const id of ['hollow','marsh','coast']){
    Object.assign(site(s,id),{owned:true,discovered:true,owner:null,health:1,biomass:20000,reserve:80});
    anatomy(s,id,id==='coast'?{cortex:3,solar:2,feeder:1,senses:1,nursery:1}:{cortex:1,solar:1,feeder:1,senses:1});
  }
  s.selectedSite='coast';hungerCommand(s,'speed',{value:1});run(s,1);
  return nativeHungerSnapshot(s);
}
const scenario=(state,action,payload)=>({state:nativeHungerSnapshot(state),action,payload});
export function prepareHungerBrowserFixtures(){
  const adult=adultScenario(),feedingReady=completedPolicy(structuredClone(adult),'strategy','cultivation');
  const pairReady=completedPolicy(structuredClone(feedingReady),'government','unified');
  const invasion=completedPolicy(structuredClone(pairReady),'strategy','conversion');
  // The integrated marine gate must be present, not silently skipped.
  assert(invasion.hungerMarine,'v0.23 marine engine integration is required');
  completedMarine(invasion,'osmotic-skin');
  const warnings=structuredClone(invasion);
  hungerCommand(warnings,'life-hunger-swarm-foothold',{siteId:'coast'});
  advanceUntil(warnings,s=>s.hungerSwarm.jobs.at(-1)?.status==='complete','digestive foothold');
  hungerCommand(warnings,'life-hunger-swarm-convert',{siteId:'coast'});
  // A warning can arrive at 3.5% conversion, before this visual case's 5%
  // coverage threshold. Continue actual paid conversion; never paint extra area.
  advanceUntil(warnings,s=>s.hungerResponse.demands.some(d=>d.status==='warning')&&livingAreaView(s).fractions.alien>.05,'paid institutional warning and visible local conversion',600);
  const depleted=structuredClone(adult);
  // Explicitly staged destruction receipt, not a played harvest or earned route.
  const removed=site(depleted,'coast').feedstock;site(depleted,'coast').feedstock=0;
  depleted.mobility.stripped.coast={consumed:removed,yielded:removed*.8,lostStock:0};
  site(depleted,'coast').biomass+=removed*.8;depleted.totalGathered+=removed*.8;
  const marine=structuredClone(adult);completedMarine(marine,'osmotic-skin');completedMarine(marine,'swimming-nursery');
  // The receiving territory is deliberately prepared as unclaimed, not won.
  Object.assign(site(marine,'archipelago'),{owner:null,owned:false,discovered:false});
  const existing=new Set(marine.forces.groups.map(g=>g.id));hungerCommand(marine,'creature',{id:'scout',siteId:'coast'});
  advanceUntil(marine,s=>s.forces.groups.some(g=>!existing.has(g.id)&&g.actorId==='player'&&g.formId==='scout'),'paid marine scout');
  const group=marine.forces.groups.find(g=>!existing.has(g.id)&&g.actorId==='player'&&g.formId==='scout');
  const passage={sourceId:'coast',targetId:'archipelago',groupId:group.id};
  const delivered=structuredClone(marine);hungerCommand(delivered,'life-hunger-marine-passage',passage);
  advanceUntil(delivered,s=>s.hungerMarine.passages.at(-1)?.status==='delivered','physical marine arrival',1200);
  assert.equal(delivered.hungerMarine.passages.at(-1).cargo,110);assert.equal(site(delivered,'archipelago').owned,false);
  return {
    feeding:scenario(adult,'life-hunger-policy-strategy',{id:'cultivation',sourceId:'coast'}),
    government:scenario(feedingReady,'life-hunger-policy-government',{id:'unified',sourceId:'coast'}),
    mode:scenario(pairReady,'life-hunger-policy-pairing',{id:'cultivation-unified',choice:'deep-roots',sourceId:'coast'}),
    service:scenario(structuredClone(pairReady),'life-hunger-service-build',{kind:'carbon',siteId:'coast'}),
    swarm:scenario(invasion,'life-hunger-swarm-foothold',{siteId:'coast'}),
    warnings:{state:nativeHungerSnapshot(warnings)},
    depleted:{state:nativeHungerSnapshot(depleted)},
    marine:scenario(marine,'life-hunger-marine-passage',passage),
    landed:scenario(delivered,'life-hunger-marine-disembark',{id:delivered.hungerMarine.passages.at(-1).id}),
  };
}
export function expectedHungerOutcome(fixture){const s=structuredClone(fixture.state);hungerCommand(s,fixture.action,fixture.payload);return nativeHungerSnapshot(s);}
export function verifyHungerOutcome(id,fixture,actual){
  const expected=expectedHungerOutcome(fixture);assert.deepEqual(actual,expected,`${id}: visible dispatch must match exact reserves, work, cargo and history`);
  assert.equal(actual.elapsed,fixture.state.elapsed,`${id}: a paused prepared interaction cannot claim an earned campaign`);
  assert.deepEqual(restoreGame(structuredClone(actual)),actual,`${id}: native export/reload`);return expected;
}
export function readPublishedV22(){
  const json=readFileSync(new URL('../../tests/fixtures/published-v22-completed-life.json',import.meta.url));
  assert.equal(createHash('sha256').update(json).digest('hex'),'f6656c61099a01cec2834f6d36fe611bc7bfafc96d261878d245b0c6a12547f3','Published v0.22 provenance');
  return JSON.parse(json);
}
export function verifyPublishedV22Migration(raw=readPublishedV22(),actual=restoreGame(structuredClone(raw))){
  assert.equal(raw.version,21,'Published v0.22 uses schema 21');assert.equal(actual.version,HUNGER_SAVE_VERSION);
  for(const key of ['elapsed','totalGathered','stats','projects','discoveries','log','ending'])assert.deepEqual(actual[key],raw[key],`Legacy ${key} remains actual`);
  for(const before of raw.sites){const after=site(actual,before.id);for(const key of ['biomass','feedstock','organs','organCosts','population','industry','owned'])assert.deepEqual(after[key],before[key],`Legacy ${before.id} ${key}`);}
  assert.equal(actual.microbialOrigin.legacy,true);assert.deepEqual(actual.microbialOrigin.jobs,[]);assert.deepEqual(actual.microbialOrigin.history,[]);
  assert.deepEqual(actual.hungerServices.jobs,[]);assert.deepEqual(actual.hungerSwarm.jobs,[]);assert.deepEqual(actual.hungerMarine.passages,[]);
  assert.deepEqual(restoreGame(structuredClone(actual)),actual);return actual;
}
export function verifyHungerBrowserFixtures(fixtures){
  for(const [id,fixture]of Object.entries(fixtures)){
    assert.deepEqual(restoreGame(structuredClone(fixture.state)),fixture.state);
    if(!fixture.action)continue;
    const after=verifyHungerOutcome(id,fixture,expectedHungerOutcome(fixture)),before=fixture.state;
    if(id==='landed'){
      const j=after.hungerMarine.passages.at(-1);assert.equal(j.status,'landed');assert.equal(j.cargo,110);assert.equal(site(after,'archipelago').owned,false);
      assert.equal(after.forces.reservations.some(r=>r.id===j.reservationId),false);assert.deepEqual(after.stats,before.stats);
    }else{
      const paid=site(before,'coast').biomass-site(after,'coast').biomass;assert(paid>0,`${id} must spend actual local material`);
      if(id==='feeding')assert.equal(paid,90);if(id==='service')assert.equal(paid,180);if(id==='swarm')assert.equal(paid,70);if(id==='mode')assert.equal(paid,25);
      if(id==='marine'){const j=after.hungerMarine.passages.at(-1);assert.equal(paid,j.cost);assert.equal(j.cargo,110);assert.equal(j.status,'preparing');assert.equal(site(after,'archipelago').discovered,false);assert(after.forces.reservations.some(r=>r.id===j.reservationId));}
    }
  }
  assert(getView(fixtures.warnings.state,{includePlanning:false}).hungerResponse.factions.some(f=>f.reports.some(r=>r.demand?.status==='warning')));
  assert(fixtures.warnings.state.earthObservers.records.some(r=>r.id==='field-body'));
  const intact=livingAreaView(fixtures.mode.state),depleted=livingAreaView(fixtures.depleted.state),alien=livingAreaView(fixtures.warnings.state);
  assert.equal(intact.fractions.alien,0);assert.equal(intact.fractions.depleted,0);
  assert(depleted.fractions.depleted>.25);assert.equal(depleted.fractions.alien,0);
  assert(alien.fractions.alien>.05);assert.notEqual(alien.masks.native,intact.masks.native);
  verifyPublishedV22Migration();return{passed:true,release:JSON.parse(readFileSync(new URL('../../package.json',import.meta.url),'utf8')).version,saveVersion:HUNGER_SAVE_VERSION,preparedFixtures:true,browserChecksRun:false,campaignAcceptance:false,scenarios:HUNGER_BROWSER_SCENARIOS};
}

/** One canonical, compressed genuine-play checkpoint. Never remove a blocking
 * event or ending to expose a screen; this earned checkpoint has neither. */
export function readEarnedStellarSource(){
  const json=gunzipSync(Buffer.from(readFileSync(new URL('../../tests/fixtures/earned-v23-stellar-opening.json.gz.b64',import.meta.url),'utf8'),'base64'));
  assert.equal(createHash('sha256').update(json).digest('hex'),'ba532c206f4635382ecfea4e3adb93d2d3b03a7363e7693c1f1c4c570830af8b','Canonical earned checkpoint provenance');
  const source=JSON.parse(json);assert.equal(source.version,22,'Original earned v0.23 source uses schema 22');
  assert.equal(source.ending,null);assert.equal(source.event,null);assert.equal(source.lifeStory.pending,null);
  return source;
}
export function readEarnedStellarOpening(){
  const source=readEarnedStellarSource();
  const s=restoreGame(structuredClone(source));assert.equal(s.version,HUNGER_SAVE_VERSION);assert.equal(s.elapsed,10850);
  for(const key of ['elapsed','totalGathered','stats','projects','discoveries','log','ending'])assert.deepEqual(s[key],source[key],`Earned migration preserves ${key}`);
  for(const before of source.sites){const after=site(s,before.id);for(const key of ['biomass','feedstock','organs','organCosts','population','industry','owned'])assert.deepEqual(after[key],before[key],`Earned migration preserves ${before.id} ${key}`);}
  assert.equal(s.ending,null);assert.equal(s.event,null);assert.equal(s.lifeStory.pending,null);
  assert.equal(s.campaign.act,5);assert.equal(s.selectedSite,'cinderbelt');assert.equal(s.late.ark.location,'cinderbelt');
  assert.equal(s.microbialOrigin.legacy,false);assert.equal(s.microbialOrigin.stage,'emerged');
  assert(s.hungerMarine.passages.some(j=>['delivered','landed','used','unloaded'].includes(j.status)));
  assert.deepEqual(restoreGame(structuredClone(s)),s,'Earned stellar checkpoint restores exactly');
  assert.equal(s.late.commissioning.records.cinderbelt.qualifiedAt,s.elapsed);
  const mass=physicalScaleView(s);assert.equal(mass.livingMassKg,21365);assert.equal(mass.constructionMassKg,0);assert(mass.storedFoodKg>250000);
  return s;
}
