import {createFoodVulnerability,addFoodCondition,foodConditionRecord} from '../src/food-vulnerability.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {planetaryKnowledgeQuote,planetaryKnowledgeAction,planetaryKnowledgeTick,planetaryKnowledgeView,planetarySensoryChannels,planetaryCapabilityReceipts,validatePlanetaryKnowledge} from '../src/planetary-knowledge.js';
import {planetaryKnowledgePanel,planetaryKnowledgeQuotePanel} from '../src/planetary-knowledge-ui.js';
import {planetaryWarRoute,recordPlanetaryWarObservation,restorePlanetaryWar} from '../src/planetary-war.js';
import {damagePlanetaryCombatTissue,planetaryCombatReservation,planetaryMetabolismProof,restorePlanetaryMetabolism} from '../src/planetary-metabolism.js';
import {act,restoreGame,quotePlanetaryInvasion} from '../src/engine.js';
import {hiveGeneticSources,hiveMutationsAction,restoreHiveMutations} from '../src/hive-mutations.js';
const path=new URL('./fixtures/planetary-mind-v045/earned-supported-half-billion-v1.json.gz.b64',import.meta.url);
function earned(){const bytes=gunzipSync(Buffer.from(fs.readFileSync(path,'utf8'),'base64'));assert.equal(createHash('sha256').update(bytes).digest('hex'),'360c869d82a56b5c9330f17a2e3bbd58d49547179e49972e7637bfd50841fdb5');return JSON.parse(bytes);}
const api={planetaryWarRoute,recordPlanetaryWarObservation};
function run(s,seconds){for(let at=0;at<seconds;at+=.25){s.elapsed+=.25;planetaryKnowledgeTick(s,.25,api);}}
function finished(s,id,max=600){for(let i=0;i<max*4;i++){const r=s.planetaryWar.knowledge.records.find(r=>r.id===id);if(!['outbound','survey','returning'].includes(r.status))return r;run(s,.25);}throw Error('Bounded local segment did not terminate');}
// Authored exhausted-ammunition boundary: actual existing supply is spent, never deleted or granted.
function quiet(s,id){for(const f of s.planetaryWar.formations.filter(f=>f.theaterId===id)){s.planetaryWar.expendedSupplyUnits+=f.supplyUnits;f.supplyUnits=0;}return s;}
const params={sourceTheaterId:'as_south',targetTheaterId:'as_south',question:'supply',depth:'quick',infiltrationKg:1000,fuelKg:0};
const near=(a,b)=>assert(Math.abs(a-b)<.1,`${a} != ${b}`);
test('earned local quote is read-only, bounded in range, and uses actual learned supplied senses',()=>{
 const s=earned(),before=JSON.stringify(s),q=planetaryKnowledgeQuote(s,'planetary-knowledge-recon',params,api);assert(q.ok,q.reason);assert.equal(q.channel.available,true);assert(q.minimumFuel>0);assert.equal(JSON.stringify(s),before);
 assert.equal(planetaryKnowledgeQuote(s,'planetary-knowledge-recon',{...params,targetTheaterId:'na_us'},api).ok,false);
 assert.equal(planetaryKnowledgeQuote(s,'planetary-knowledge-recon',{...params,fuelKg:.01},api).ok,false);
 assert.equal(planetarySensoryChannels(s,'as_south').channels.find(c=>c.id==='chemical').available,true);
 const missing=structuredClone(s);missing.discoveries=missing.discoveries.filter(id=>id!=='thermal_symbiosis');assert.equal(planetarySensoryChannels(missing,'as_south').channels.find(c=>c.id==='heat').available,false);
 missing.planetaryMetabolism.nodes.as_south.fuelKg=0;assert(planetarySensoryChannels(missing,'as_south').channels.every(c=>!c.available));
 const shallow=structuredClone(s);shallow.hiveMutations.learned=shallow.hiveMutations.learned.filter(x=>x.id!=='abyssal_frames');assert.equal(planetarySensoryChannels(shallow,'ocn_indian').channels.find(c=>c.id==='pressure').available,false);
});
test('actual returned local recon spends reserved fuel, grants no territory/site sweep, and leaves exact native owners valid',()=>{
 const s=quiet(earned(),'as_south'),body=s.planetaryMetabolism.nodes.as_south,tissue=body.roles.infiltration,fuel=body.fuelKg,names=s.sites.map(x=>[x.id,x.discovered]),areas=Object.values(s.planetaryTheaters.theaters).map(t=>t.controlledAreaKm2);
 const q=planetaryKnowledgeQuote(s,'planetary-knowledge-recon',params,api),start=planetaryKnowledgeAction(s,'planetary-knowledge-recon',params,api);assert(start.ok);near(body.roles.infiltration,tissue-1000);near(body.fuelKg,fuel-q.fuelKg);assert.equal(planetaryKnowledgeView(s).records[0].report,undefined);
 const r=finished(s,start.id);assert.equal(r.status,'completed');assert.equal(r.report.confidence,'single-local-estimate');assert.match(r.report.estimate,/brief|cannot separate/);near(body.roles.infiltration,tissue);assert(body.fuelKg<fuel);assert.deepEqual(s.sites.map(x=>[x.id,x.discovered]),names);assert.deepEqual(Object.values(s.planetaryTheaters.theaters).map(t=>t.controlledAreaKm2),areas);
 assert.doesNotThrow(()=>validatePlanetaryKnowledge(s.planetaryWar.knowledge,s));assert.deepEqual(restorePlanetaryMetabolism(s.planetaryMetabolism,s),s.planetaryMetabolism);assert.deepEqual(restorePlanetaryWar(s.planetaryWar,s),s.planetaryWar);assert(planetaryMetabolismProof(s).conserved);
 const view=JSON.stringify(planetaryKnowledgeView(s));assert(!view.includes('materielUnits'));assert(!view.includes('equipmentUnits'));assert.match(view,/Exact enemy inventories/);
});
test('deeper purpose costs more exposed time/fuel and improves only local uncertainty; historical reports become stale',()=>{
 const s=quiet(earned(),'as_south'),a=planetaryKnowledgeQuote(s,'planetary-knowledge-recon',params,api),b=planetaryKnowledgeQuote(s,'planetary-knowledge-recon',{...params,depth:'deep'},api);assert(b.surveySeconds>a.surveySeconds);assert(b.minimumFuel>a.minimumFuel);
 const start=planetaryKnowledgeAction(s,'planetary-knowledge-recon',{...params,depth:'deep'},api),r=finished(s,start.id);assert.equal(r.report.confidence,'repeated-local-estimate');assert.match(r.report.estimate,/productive|production|reserves|supply base/);s.elapsed+=601;assert(planetaryKnowledgeView(s).records[0].report.stale);
});
test('recall ends only after actual return and grants no incomplete report',()=>{
 const s=earned(),start=planetaryKnowledgeAction(s,'planetary-knowledge-recon',{...params,targetTheaterId:'as_west'},api);assert(start.ok,start.reason);run(s,3);assert.equal(planetaryKnowledgeAction(s,'planetary-knowledge-recall',{id:start.id},api).ok,true);const r=s.planetaryWar.knowledge.records[0];assert.equal(r.status,'returning');assert.equal(r.report,null);assert(planetaryCombatReservation(s,r.reservationId).status==='reserved');finished(s,start.id,1800);assert.equal(r.status,'recalled');assert.equal(planetaryKnowledgeView(s).records[0].report,undefined);assert.doesNotThrow(()=>validatePlanetaryKnowledge(s.planetaryWar.knowledge,s));
});
test('a costly finite capability sample becomes existing genetic evidence only on return; no food or learned trait granted',()=>{
 const s=quiet(earned(),'af_central'),p={sourceTheaterId:'af_east_south',targetTheaterId:'af_central',sourceId:'forest-soil',infiltrationKg:1000,fuelKg:0},target=s.planetaryTheaters.theaters.af_central,stock=target.stockKg,totals=structuredClone(s.planetaryMetabolism.totals),learned=structuredClone(s.hiveMutations.learned),start=planetaryKnowledgeAction(s,'planetary-knowledge-sample',p,api);assert(start.ok,start.reason);assert.equal(planetaryCapabilityReceipts(s,'soil').length,0);
 for(let i=0;i<2400&&s.planetaryWar.knowledge.records[0].status!=='returning';i++)run(s,.25);const r=s.planetaryWar.knowledge.records[0];assert.equal(r.status,'returning');assert(r.sample.amountKg>=3);assert.equal(planetaryCapabilityReceipts(s,'soil').length,0);finished(s,start.id);assert.equal(r.status,'completed');assert.equal(planetaryCapabilityReceipts(s,'soil').length,1);assert(hiveGeneticSources(s,'soil').some(x=>x.kind==='planetary-expedition'&&x.id===r.id));assert.deepEqual(s.hiveMutations.learned,learned);
 near(stock-target.stockKg,r.sample.amountKg);near(s.planetaryMetabolism.totals.ecologyInputKg-totals.ecologyInputKg,r.sample.amountKg);near(s.planetaryMetabolism.totals.wasteKg-totals.wasteKg,r.sample.amountKg);assert(planetaryMetabolismProof(s).conserved);assert.doesNotThrow(()=>validatePlanetaryKnowledge(s.planetaryWar.knowledge,s));assert.deepEqual(restorePlanetaryMetabolism(s.planetaryMetabolism,s),s.planetaryMetabolism);
 assert.equal(planetaryKnowledgeQuote(s,'planetary-knowledge-sample',p,api).ok,false,'no repeat sample grind');
 const laboratory=s.sites.find(t=>t.id==='hollow'),beforeStudy=laboratory.biomass;assert(hiveMutationsAction(s,'hive-mutation',{id:'buried-nodes',siteId:'hollow'}).ok);assert.equal(beforeStudy-laboratory.biomass,3600);assert.equal(s.hiveMutations.jobs.at(-1).source.kind,'planetary-expedition');assert.deepEqual(restoreHiveMutations(s.hiveMutations,s),s.hiveMutations);const forged=structuredClone(s.hiveMutations);forged.jobs.at(-1).startedAt=r.startedAt;assert.throws(()=>restoreHiveMutations(forged,s),'research cannot precede actual return');
});
test('authored hostile branch pays defender supply/fuel for tissue loss rather than causing free omniscient damage',()=>{
 const s=earned(),f=s.planetaryWar.formations.find(f=>f.status==='active'&&f.equipmentUnits>0&&f.supplyUnits>0&&f.fuelUnits>0);assert(f,'earned source has a supplied formation');f.theaterId='as_south';// Explicit authored relocation isolates local contact risk, not earned progress.
 const before={supply:f.supplyUnits,fuel:f.fuelUnits,lost:s.planetaryMetabolism.totals.tissueLostKg},start=planetaryKnowledgeAction(s,'planetary-knowledge-recon',{...params,depth:'deep'},api);assert(start.ok);run(s,2);assert(f.supplyUnits<before.supply);assert(f.fuelUnits<before.fuel);assert(s.planetaryMetabolism.totals.tissueLostKg>before.lost);assert(planetaryMetabolismProof(s).conserved);
});
test('strict optional ledger rejects forged source, timeline, route, escrow and premature receipt',()=>{
 const s=earned();planetaryKnowledgeAction(s,'planetary-knowledge-recon',params,api);const raw=s.planetaryWar.knowledge;assert.doesNotThrow(()=>validatePlanetaryKnowledge(undefined,s));
 for(const patch of [r=>r.records[0].route.distanceKm=50,r=>r.records[0].initialTissueKg=10,r=>r.records[0].reservationId='missing',r=>r.records[0].status='completed',r=>r.records[0].endedAt=s.elapsed+1,r=>r.records[0].sourceId='invented',r=>r.records[0].bogus=true]){const copy=structuredClone(raw);patch(copy);assert.throws(()=>validatePlanetaryKnowledge(copy,s));}
});
test('UI offers question/depth, existing secure-route alternative and native quote consequences without direct purchases',()=>{
 const s=earned(),v=planetaryKnowledgeView(s),html=planetaryKnowledgePanel(v,'af_central');assert.match(html,/data-invasion-review/);assert.match(html,/Question to answer/);assert.match(html,/Repeated close reading/);assert.match(html,/Capability over bulk biomass/);assert.match(html,/ordinary secured-ground sample/);assert.match(html,/blindspot/);assert.doesNotMatch(html,/data-action="planetary-knowledge-/);
 const q=planetaryKnowledgeQuote(s,'planetary-knowledge-recon',params,api),preview=planetaryKnowledgeQuotePanel(q);assert.match(preview,/Exclusive tissue/);assert.match(preview,/no distant fuel/);assert.match(preview,/No territory, captives or named-site sweep/);
});

test('unchanged earned geological checkpoint public reviewed knowledge command preserves exact current-save owners',()=>{
 const file=new URL('./fixtures/planetary-mind-v045/earned-geological-anchors-progress-v1.json.gz.b64',import.meta.url),s=restoreGame(JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(file,'utf8'),'base64'))));s.paused=true;
 assert.equal(s.elapsed,38432.5);const p={sourceTheaterId:'sa_southern',targetTheaterId:'sa_southern',question:'supply',depth:'quick',infiltrationKg:1000,fuelKg:2},before=structuredClone(s),q=quotePlanetaryInvasion(s,'planetary-knowledge-recon',p);assert(q.ok,q.reason);assert.deepEqual(s,before);assert(act(s,'planetary-knowledge-recon',p).ok);assert.equal(s.elapsed,before.elapsed);assert.equal(s.paused,true);assert.deepEqual(restoreGame(structuredClone(s)),s);assert.equal(s.planetaryWar.knowledge.records[0].report,null);
});


test('returning or lost expedition material never leaks into generic harvest evidence; genuine harvest remains valid',()=>{
 const s=quiet(earned(),'af_central'),p={sourceTheaterId:'af_east_south',targetTheaterId:'af_central',sourceId:'forest-soil',infiltrationKg:1000,fuelKg:0};
 assert(planetaryKnowledgeAction(s,'planetary-knowledge-sample',p,api).ok);for(let i=0;i<2400&&s.planetaryWar.knowledge.records[0].status!=='returning';i++)run(s,.25);const r=s.planetaryWar.knowledge.records[0];assert.equal(r.status,'returning');
 const check=()=>{
  assert.equal(planetaryCapabilityReceipts(s,'soil').length,0);
  assert(hiveGeneticSources(s,'soil').some(x=>x.kind==='planetary-sample'||x.kind==='planetary-harvest'),'genuine prior ordinary access still qualifies');
  // Explicit authored read-only source-eligibility boundary, not an earned save:
  // only expedition sample mass, then expedition plus 3kg genuine harvest.
  const onlySample=structuredClone(s);onlySample.planetaryMetabolism.samples=onlySample.planetaryMetabolism.samples.filter(x=>x.theaterId!=='af_central');onlySample.planetaryTheaters.theaters.af_central.harvestedKg=r.sample.amountKg;
  assert(!hiveGeneticSources(onlySample,'soil').some(x=>x.kind==='planetary-harvest'&&x.id==='af_central'));
  onlySample.planetaryTheaters.theaters.af_central.harvestedKg+=3;
  assert(hiveGeneticSources(onlySample,'soil').some(x=>x.kind==='planetary-harvest'&&x.id==='af_central'));
  assert.deepEqual(restorePlanetaryWar(s.planetaryWar,s),s.planetaryWar);assert.deepEqual(restorePlanetaryMetabolism(s.planetaryMetabolism,s),s.planetaryMetabolism);assert(planetaryMetabolismProof(s).conserved);
 };
 check();const escrow=planetaryCombatReservation(s,r.reservationId);assert(damagePlanetaryCombatTissue(s,r.reservationId,{infiltrationKg:escrow.infiltrationKg}).ok);run(s,.25);assert.equal(r.status,'lost');check();
});


test('strict native restore rejects a completed deep report forged onto immediate recall',()=>{
 const s=quiet(earned(),'as_south'),start=planetaryKnowledgeAction(s,'planetary-knowledge-recon',{...params,depth:'deep'},api);assert(start.ok);
 assert(planetaryKnowledgeAction(s,'planetary-knowledge-recall',{id:start.id},api).ok);run(s,.25);const raw=s.planetaryWar.knowledge;assert.equal(raw.records[0].status,'recalled');assert.deepEqual(restorePlanetaryWar(s.planetaryWar,s),s.planetaryWar);
 const actual=quiet(earned(),'as_south'),genuine=planetaryKnowledgeAction(actual,'planetary-knowledge-recon',{...params,depth:'deep'},api),report=structuredClone(finished(actual,genuine.id).report);
 const forged=structuredClone(raw),r=forged.records[0];r.status='completed';r.recalled=false;report.at=s.elapsed;report.expiresAt=s.elapsed+600;r.report=report;
 assert.throws(()=>validatePlanetaryKnowledge(forged,s));const war=structuredClone(s.planetaryWar);war.knowledge=forged;assert.throws(()=>restorePlanetaryWar(war,s));
});

test('finite capability specimen retires its affected source subset without edible yield',()=>{
 const s=quiet(earned(),'af_central'),target=s.planetaryTheaters.theaters.af_central,key='theater:af_central:ecology';s.foodVulnerability=createFoodVulnerability();addFoodCondition(s,key,100,target.stockKg);const before=s.planetaryMetabolism.totals.ecologyInputKg,start=planetaryKnowledgeAction(s,'planetary-knowledge-sample',{sourceTheaterId:'af_east_south',targetTheaterId:'af_central',sourceId:'forest-soil',infiltrationKg:1000,fuelKg:0},api);assert(start.ok,start.reason);const r=finished(s,start.id);assert(r.sample.amountKg>0);near(foodConditionRecord(s,'sources',key).affectedKg,100-r.sample.amountKg);near(s.foodVulnerability.totals.affectedLostKg,r.sample.amountKg);near(s.planetaryMetabolism.totals.ecologyInputKg-before,r.sample.amountKg);assert.equal(s.foodVulnerability.receipts.length,0,'specimen destruction is not digestion');assert(planetaryMetabolismProof(s).conserved);
});
