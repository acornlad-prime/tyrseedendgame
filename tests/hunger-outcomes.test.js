import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,restoreGame} from '../src/engine.js';import {EARTH_DOMAINS,EARTH_SITES} from '../src/earth-setting.js';import {hungerPlanetaryOutcome} from '../src/hunger-outcomes.js';
import {lateComplete} from '../src/late.js';
import {endingBody,endingLedger} from '../src/epilogue.js';
import {evolutionAftermathAction,evolutionAftermathView,restoreEvolutionAftermath} from '../src/evolution-aftermath.js';
test('planetary remainder harvest never substitutes for named native habitats',()=>{const s=createGame();for(const d of EARTH_DOMAINS)s.hungerDomains.domains[d.id].consumedArea=d.areaKm2*.81;const result=hungerPlanetaryOutcome(s);assert.equal(result.domains.planetaryHarvest,true);assert.equal(result.harvest,false);assert.equal(result.name,null);});
test('named habitat and explicit remainder evidence jointly support a planetary harvest',()=>{const s=createGame();for(const d of EARTH_DOMAINS)s.hungerDomains.domains[d.id].consumedArea=d.areaKm2*.81;for(const t of s.sites.filter(t=>EARTH_SITES[t.id]))s.mobility.stripped[t.id]={consumed:Math.max(600,t.feedstock),yielded:0,lostStock:0};const r=hungerPlanetaryOutcome(s);assert.equal(r.harvest,true);assert.ok(r.nativeLossFraction>=.8);assert.match(r.description,/Surviving residents/);assert.equal(r.dominion,false);assert.equal(r.coexistence,false);});
test('a fresh life has no planetary achievement or invented loss',()=>{const s=createGame(),before=structuredClone(s),r=hungerPlanetaryOutcome(s);assert.equal(r.harvest,false);assert.equal(r.dominion,false);assert.equal(r.coexistence,false);assert.equal(r.nativeLossFraction,0);assert.deepEqual(s,before);});

// Prepared evidence isolates the ending handoff; this is not an earned campaign.
function endingFixture(mode,{supplied=true}={}){
 const s=createGame(),forecast={siteRates:{}},api={hungerMarineAccess:()=>({passage:true})};
 s.campaign.act=5;s.discoveries.push('seedcraft','language');s.late.mother.opposed=true;s.late.mother.repelled=1;
 for(const id of ['cinderbelt','pelagos']){const t=s.sites.find(t=>t.id===id);t.owned=true;t.health=1;t.organs.stellar_heart=1;t.organs.void_nursery=1;}
 for(const t of s.sites.filter(t=>EARTH_SITES[t.id])){
  t.owned=true;t.discovered=true;t.health=1;t.owner=null;
  forecast.siteRates[t.id]={service:supplied?1:0};
  if(mode==='harvest')s.mobility.stripped[t.id]={consumed:Math.max(600,t.feedstock),yielded:0,lostStock:0};
  if(mode==='tribute'){t.administration='rule';s.forces.occupations.push({actorId:'player',siteId:t.id});}
  if(mode==='steward')s.hungerServices.jobs.push({siteId:t.id,kind:'water',status:'active',serviceSeconds:120,processed:1,released:0});
 }
 for(const d of EARTH_DOMAINS){
  if(mode==='harvest')s.hungerDomains.domains[d.id].consumedArea=d.areaKm2*.81;
  else s.hungerDomains.jobs.push({id:`proof-${d.id}`,domainId:d.id,siteId:d.gatewaySiteIds[0],ownerAtStart:null,mode,status:'completed',effective:true,maintainedSeconds:120,affectedArea:d.areaKm2*.81,targetArea:d.areaKm2*.81,residentsLost:0,cargoDelivered:0,convertedCapital:0,bodyLoss:0});
 }
 api.configurations=()=>({ready:true,qualified:['host'],planetary:hungerPlanetaryOutcome(s,api,forecast)});
 return {s,api,forecast,finish:()=>lateComplete(s,{kind:'finale',target:'resist',siteId:'cinderbelt'},api)};
}
for(const [mode,name]of [['harvest','A world remade by hunger'],['tribute','A tributary Earth'],['steward','An inhabited planetary compact']]){
 test(`${mode} planetary evidence reaches the real ending portrait and ledger as frozen text`,()=>{
  const {s,api,forecast,finish}=endingFixture(mode),proof=api.configurations().planetary;
  assert.equal(proof.name,name);assert.equal(finish(),true);
  const paragraph=`Earth at this ending: ${name}. ${proof.description}`;
  assert.ok(s.ending.body.endsWith(paragraph));assert.ok(endingBody(s).includes(paragraph));assert.ok(endingLedger(s).includes(paragraph));
  for(const rate of Object.values(forecast.siteRates))rate.service=0;
  for(const j of s.hungerDomains.jobs)j.effective=false;
  assert.ok(endingBody(s).includes(paragraph),'later missing live supply must not rewrite the captured outcome');
  // Existing ending.body serialization needs no new save key or migration.
  const native=createGame();native.ending=structuredClone(s.ending);
  const restored=restoreGame(JSON.parse(JSON.stringify(native)));
  assert.equal(restored.ending.body,native.ending.body);assert.ok(endingBody(restored).includes(paragraph));
 });
}
test('unsupplied Dominion cannot gain a planetary ending from later supply or an old save',()=>{
 const {s,api,forecast,finish}=endingFixture('tribute',{supplied:false});
 assert.equal(api.configurations().planetary.dominion,false);assert.equal(finish(),true);
 for(const rate of Object.values(forecast.siteRates))rate.service=1;
 assert.equal(api.configurations().planetary.dominion,true);
 assert.doesNotMatch(endingBody(s),/Earth at this ending:|A tributary Earth/);assert.doesNotMatch(endingLedger(s),/Earth at this ending:|A tributary Earth/);
 s.ending.body='A historical inheritance without a recorded planetary assessment.';
 assert.doesNotMatch(endingBody(s),/Earth at this ending:|A tributary Earth/);
});
function aftermathFixture(government='dominion',configurations=['host','dominion']){
 const s=createGame();s.ending={kind:'inheritance',title:'Prepared inheritance',body:'A focused route fixture.'};
 s.late.outcome={resolution:'separate',siteId:'hollow',configurations,configuration:{feed:'consume',authority:government==='dominion'?'rule':'negotiated',mind:'central'}};s.hungerSovereignty.government=government;
 return s;
}
test('new aftermaths preserve a qualified current Dominion identity beside its Host evidence',()=>{
 for(const [government,qualifications,expected]of [['dominion',['host','dominion'],'dominion'],['dominion',['host'],'consumption'],['unified',['host','dominion'],'consumption']]){
  const s=aftermathFixture(government,qualifications);assert.equal(evolutionAftermathAction(s,'life-aftermath-start').ok,true);
  assert.equal(s.evolutionAftermath.route,expected);assert.deepEqual(restoreEvolutionAftermath(structuredClone(s.evolutionAftermath),s),s.evolutionAftermath);
  if(expected==='dominion'){
   assert.match(evolutionAftermathView(s).body,/people who were not asked/);
   const raw=structuredClone(s.evolutionAftermath);s.hungerSovereignty.government=null;
   assert.deepEqual(restoreEvolutionAftermath(raw,s),raw,'native restore loads aftermath before the hunger ledger');
  }
 }
});
test('already-started legacy hybrid aftermaths retain their old route and completed choices on restore',()=>{
 const s=aftermathFixture(null);assert.equal(evolutionAftermathAction(s,'life-aftermath-start').ok,true);assert.equal(s.evolutionAftermath.route,'consumption');
 // This is the route a pre-fix current Dominion save selected for the same two qualifications.
 s.hungerSovereignty.government='dominion';
 for(const phase of ['active','completed']){
  if(phase==='completed'){
   assert.equal(evolutionAftermathAction(s,'life-aftermath-visit',{siteId:s.evolutionAftermath.places[0].siteId}).ok,true);
   const obligation=s.evolutionAftermath.obligations[0];assert.equal(evolutionAftermathAction(s,'life-aftermath-obligation',{id:obligation?.id||'none',choice:'retain'}).ok,true);
   assert.equal(evolutionAftermathAction(s,'life-aftermath-legacy',{choice:'source'}).ok,true);
  }
  const raw=structuredClone(s.evolutionAftermath);assert.deepEqual(restoreEvolutionAftermath(raw,s),raw);
  assert.equal(evolutionAftermathView(s).route,'consumption');assert.equal(evolutionAftermathAction(s,'life-aftermath-start').ok,false);
  raw.route='migration';assert.throws(()=>restoreEvolutionAftermath(raw,s),/Invalid bounded aftermath/);
 }
});
