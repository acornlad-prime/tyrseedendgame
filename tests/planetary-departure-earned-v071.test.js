import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {restoreGame,quotePlanetaryInvasion} from '../src/engine.js';
import {departurePreparationProof,departurePreparationCapability} from '../src/planetary-departure-preparation.js';
import {planetaryAwakeningHuntProof} from '../src/planetary-awakening-hunt.js';
import {DEPARTURE_EARNED_SCENARIO as scenario} from './fixtures/departure-earned-v071/scenario.js';
const root='docs/qa/departure-earned-v071',sha=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
const read=p=>JSON.parse(readFileSync(p)),near=(a,b)=>assert(Math.abs(a-b)<=Math.max(1e-7,Math.max(a,b)*1e-10)),reports=()=>readdirSync(root).filter(x=>existsSync(join(root,x,'result.json'))).map(x=>({dir:join(root,x),...read(join(root,x,'result.json'))}));
function endpoint(phase){const r=reports().find(x=>x.phase===phase&&x.completed);assert(r,`Missing completed ${phase} evidence`);const receipt=r.checkpoints.at(-1),bytes=readFileSync(join(r.dir,receipt.path)),e=JSON.parse(gunzipSync(bytes));assert.equal(sha(bytes),receipt.sha256);assert.equal(sha(e.state),receipt.stateSha256);assert.equal(e.stateSha256,receipt.stateSha256);return {r,s:e.state};}

test('unchanged earned input, versioned instrumentation, immediate trace and measured native timing remain explicit',()=>{
 assert.equal(sha(readFileSync(`artifacts/browser-checkpoints/sha256/${scenario.inputSha256}/save.json`)),scenario.inputSha256);
 for(const r of reports()){
  assert.equal(r.provenance.inputSha256,scenario.inputSha256);assert.deepEqual(r.provenance.assistance,[]);assert.equal(r.provenance.nativeMicrostepSeconds,.25);assert.equal(r.provenance.speed,1);assert.equal(r.nativeSeconds,r.steps*.25);
  assert.equal(sha(readFileSync(join(r.dir,'executed-instrument.mjs'))),r.provenance.instrumentSha256);assert.equal(sha(readFileSync(join(r.dir,'executed-scenario.js'))),r.provenance.scenarioSha256);assert.equal(read(join(r.dir,'source-manifest.json')).sha256,r.provenance.sourceSha256);
  assert.equal(r.metrics.humanClicks,null);assert.equal(r.metrics.humanEngagement,null);assert(r.computeMs>=r.timings.nativeMs);
  const events=readFileSync(join(r.dir,'trace.jsonl'),'utf8').trim().split('\n').map(JSON.parse);assert(events.length>0);assert.equal(events.at(-1).kind,'stop');assert.equal(events.at(-1).reason,r.reason);
 }
});

test('paid continental fold actually completes once, returns guards, conserves its owner and round-trips the full earned save',()=>{
 const {r,s}=endpoint('prepare'),p=s.planetaryAwakening.preparation[0];assert.equal(r.phaseNativeSeconds,680);assert.equal(p.status,'ready');assert.equal(p.suppliedSeconds,180);near(p.workKg,320e9);assert.equal(p.receipt.amountKg,176e9);assert.equal(p.guardReservations.length,1);assert.equal(s.planetaryMetabolism.reservations.find(x=>x.id===p.reservationId).status,'settled');assert(p.fuelSpentKg>0);assert(departurePreparationProof(s).conserved);assert.deepEqual(restoreGame(structuredClone(s)),s);assert.equal(departurePreparationCapability(p).guidanceFactor,.75);
});

test('equipped hunting anatomy physically reaches the explicit capture decision with its exact paid fold',()=>{
 const {r,s}=endpoint('outbound'),h=s.planetaryAwakening.hunt.sorties[0],p=s.planetaryAwakening.preparation[0];assert.equal(r.phaseNativeSeconds,600);assert.equal(h.status,'staging');assert.equal(s.paused,true);assert.equal(h.encounter.committedAt,null);assert.equal(h.encounter.contactAt,h.startedAt+600);assert.equal(h.loans.find(x=>x.theaterId===p.theaterId).preparationId,p.id);assert.equal(p.sortieId,h.id);assert.equal(p.status,'deployed');assert(planetaryAwakeningHuntProof(s).conserved);assert.deepEqual(restoreGame(structuredClone(s)),s);assert(quotePlanetaryInvasion(s,'planetary-awakening-hunt-commit',{focus:'balanced'}).ok);
});

test('explicit capture causes real finite cargo, irreversible losses, and the same paid refit returns physically',()=>{
 const {s}=endpoint('return'),h=s.planetaryAwakening.hunt.sorties[0],p=s.planetaryAwakening.preparation[0];
 assert.equal(h.status,'returned');assert.equal(h.encounter.committedAt,h.encounter.contactAt);assert.equal(h.interceptionElapsedSeconds,240);assert(h.intercepted&&h.guidanceQuality>0&&h.guidanceQuality<1);assert.equal(h.endedAt-h.startedAt,1440);assert.equal(p.status,'returned');assert.equal(p.returnedAt,h.endedAt);assert(p.encounterLossKg>0);assert(p.fuelSpentKg>0);assert.equal(h.loans.find(x=>x.theaterId==='sa_amazon').preparationId,p.id);assert(h.loans.every(l=>l.livingKg===0&&l.returnedKg>0&&l.lostKg>0));assert(planetaryAwakeningHuntProof(s).conserved);assert(departurePreparationProof(s).conserved);
 for(const key of ['Mineral','Water','Carbon']){assert.equal(s.planetaryAwakening.hunt.target['remaining'+key+'Kg'],0);near(s.planetaryAwakening.hunt.target[key.toLowerCase()+'Kg'],s.planetaryAwakening.hunt.target['lost'+key+'Kg']+s.planetaryAwakening.hunt.cargo[key.toLowerCase()+'Kg']);}
 assert.deepEqual(restoreGame(structuredClone(s)),s);
 const trace=readFileSync(join(root,'capture-1/trace.jsonl'),'utf8').trim().split('\n').map(JSON.parse);assert(trace.some(e=>e.kind==='command'&&e.action==='planetary-awakening-hunt-commit'&&e.payload.focus==='balanced'&&e.result.ok));
});

test('the meaningful preparation interval exposes genuine concurrent paid choices without executing counterfactual commands',()=>{
 const evidence=read(join(root,'overlap-options.json'));assert(evidence.unchanged);assert.equal(evidence.elapsed,113362);assert.equal(evidence.quotes.length,3);assert(evidence.quotes.every(x=>x.quote.ok&&x.payload.assaultKg>0&&x.payload.fuelKg>0));
});

test('actual remaining-world consequences are complete, not a bypassed final-act gate',()=>{
 const {r,s}=endpoint('world');assert.equal(r.phaseNativeSeconds,311);assert.equal(s.ending,null);assert(quotePlanetaryInvasion(s,'planetary-awakening-integrate',{mode:'sequential',confirm:true}).ok);assert.equal(quotePlanetaryInvasion(s,'planetary-awakening-finish').ok,false);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const trace=readFileSync(join(r.dir,'trace.jsonl'),'utf8').trim().split('\n').map(JSON.parse),view=trace.filter(e=>e.kind==='review').at(-1).awake;
 assert(view.world.ready);assert(view.world.sourceExhaustion.complete);assert.equal(view.world.populationOutcomes.independentEarthAndTransitPeople,0);assert.equal(view.world.populationOutcomes.documentedConsumedPeople,9143674577);assert.equal(view.world.populationOutcomes.documentedOtherDeaths,56325423);
});

test('native readiness includes real integration, all world gates and conserved anatomy before the explicit ending',()=>{
 const {r,s}=endpoint('integrate');assert.equal(r.phaseNativeSeconds,848);assert.equal(s.ending,null);assert.equal(s.planetaryAwakening.integration.activeSeconds,180);assert(s.planetaryAwakening.integration.lastFactor>.5);const q=quotePlanetaryInvasion(s,'planetary-awakening-finish');assert(q.ok);assert(q.proof.ready&&q.proof.conserved&&q.proof.world.ready&&q.proof.hunt.completed&&q.proof.preparation.conserved);assert.deepEqual(q.proof.blockers,[]);assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('actual canonical ending is committed at the same native boundary and retains paid preparation, real hunt and population history',()=>{
 const {r,s}=endpoint('finish'),ready=endpoint('integrate').s;assert.equal(r.nativeSeconds,0);assert.equal(s.elapsed,ready.elapsed);assert.equal(s.ending.kind,'planetary-organism');assert.equal(s.ending.at,116641);assert.equal(s.paused,true);assert.equal(s.ending.planetary.departurePreparation.records[0].status,'returned');assert.equal(s.ending.planetary.firstHunt.sorties[0].status,'returned');assert(s.ending.planetary.firstHunt.sorties[0].intercepted);assert.equal(s.ending.planetary.populationOutcomes.independentEarthAndTransitPeople,0);assert.deepEqual(restoreGame(structuredClone(s)),s);
 const events=readFileSync(join(r.dir,'trace.jsonl'),'utf8').trim().split('\n').map(JSON.parse);assert.equal(events.filter(e=>e.kind==='command'&&e.action==='planetary-awakening-finish'&&e.payload.confirm===true&&e.result.ok).length,1);
});
