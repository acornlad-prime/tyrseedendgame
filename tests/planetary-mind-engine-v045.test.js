import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {act,getView,restoreGame,step} from '../src/engine.js';
import {planetaryNeuralSupportProof} from '../src/planetary-neural-support.js';
import {planetaryNeuralHarvestProof} from '../src/planetary-neural-harvest.js';
import {planetaryAwakeningWorldProof} from '../src/planetary-invasion.js';
import {planetaryLunarProof} from '../src/planetary-lunar.js';

// Actual engine integration from the immutable, unassisted, pre-terminal
// continuation. No state grants, terminal clearing, supplied API callbacks or
// fake native work budgets are used here. Each branch advances at most one
// ordinary 0.25-second microstep and does not replay the historical campaign.
// A completed planetary-organism ending and lunar neural arrival are NOT
// covered: the authored owner fixture lacks the engine's real world, substrate,
// cognition and transport owners. Those positive boundaries need a later
// genuine continuation; these rejection cases do not stand in for that proof.
const fixtureUrl=new URL('./fixtures/planetary-invasion-v044/earned-nuclear-attention-v1.json.gz.b64',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('./fixtures/planetary-invasion-v044/earned-nuclear-attention-v1-manifest.json',import.meta.url),'utf8'));
const fixtureBytes=gunzipSync(Buffer.from(readFileSync(fixtureUrl,'utf8'),'base64'));
const source=JSON.parse(fixtureBytes);
const HOLDER='an_refuges';
const snapshot=s=>JSON.parse(JSON.stringify(s));
const fixture=()=>restoreGame(structuredClone(source));
const close=(actual,expected,label)=>assert.ok(Math.abs(actual-expected)<=Math.max(1e-6,Math.abs(expected)*1e-10),`${label}: ${actual} != ${expected}`);
const command=(s,action,p={})=>{const result=act(s,action,p);assert.equal(result?.ok,true,result?.reason||result?.message||action);return result;};
function oneNativeStep(s){
 const elapsed=s.elapsed;assert.equal(s.paused,false,'The immutable checkpoint is runnable without clearing a decision.');assert.equal(s.ending,null);
 step(s,.25/s.speed);assert.equal(s.elapsed,elapsed+.25,'Advance exactly one ordinary native microstep.');
}
function paidNeuralBranch(){
 const s=fixture();command(s,'planetary-neural-support-grow',{holderId:HOLDER,amountKg:20000});command(s,'planetary-neural-cortex-grow',{holderId:HOLDER,amountKg:30000});return s;
}

test('engine integration begins at the hash-verified genuine living continuation',()=>{
 assert.equal(createHash('sha256').update(fixtureBytes).digest('hex'),manifest.stateSha256);
 assert.equal(manifest.kind,'earned-development-continuation');assert.equal(manifest.exactRestore,true);assert.equal(manifest.endingCleared,false);
 for(const key of ['resourceGrants','bodyGrants','authorityGrants'])assert.deepEqual(manifest[key],[]);
 const s=fixture();assert.equal(s.elapsed,manifest.finalNativeSeconds);assert.equal(s.ending,null);assert.ok(s.planetaryNeuralHarvest);
 assert.ok(Object.values(s.planetaryTheaters.theaters).some(t=>t.population>0));
 assert.equal(planetaryNeuralHarvestProof(s).historicalIdentityEndedPeople,70000);
});

test('public paid support, grown cortex and custody policy share native work and survive a current-save roundtrip',()=>{
 const s=fixture(),before={reserve:s.planetaryMetabolism.nodes[HOLDER].reserveKg,exports:s.planetaryMetabolism.exports.length,life:snapshot(s.lifeAccount),neural:snapshot(s.planetaryNeuralHarvest),people:snapshot(s.planetaryTheaters)};
 command(s,'planetary-invasion-custody-policy',{mode:'fraction',fraction:.5,confirm:true});
 command(s,'planetary-invasion-custody-policy',{theaterId:HOLDER,mode:'capacity',targetEquivalents:1,confirm:true});
 const support=command(s,'planetary-neural-support-grow',{holderId:HOLDER,amountKg:20000});
 const cortex=command(s,'planetary-neural-cortex-grow',{holderId:HOLDER,amountKg:30000});
 close(before.reserve-s.planetaryMetabolism.nodes[HOLDER].reserveKg,50000,'Exact source reserve debit');
 assert.equal(s.planetaryMetabolism.exports.length,before.exports+2);
 assert.deepEqual(s.planetaryMetabolism.exports.slice(-2).map(e=>({id:e.id,theaterId:e.theaterId,amountKg:e.amountKg,purpose:e.purpose})),[
  {id:support.receiptId,theaterId:HOLDER,amountKg:20000,purpose:'neural-support:support'},
  {id:cortex.receiptId,theaterId:HOLDER,amountKg:30000,purpose:'neural-support:grown'},
 ]);
 assert.deepEqual(s.lifeAccount,before.life,'Construction and custody preferences create no identity outcome.');
 assert.deepEqual(s.planetaryNeuralHarvest,before.neural);assert.deepEqual(s.planetaryTheaters,before.people);
 assert.equal(support.marginalAttention,0,'Support without a brain grants no attention.');assert.equal(cortex.marginalAttention,2,'The complementary paid orders forecast one equivalent, conditionally.');
 const pre=restoreGame(snapshot(s));assert.deepEqual(pre.planetaryNeuralSupport,s.planetaryNeuralSupport);assert.deepEqual(pre.planetaryCustodyPolicy,s.planetaryCustodyPolicy);
 oneNativeStep(s);
 const h=s.planetaryNeuralSupport.holders[HOLDER],proof=planetaryNeuralSupportProof(s);
 assert.equal(h.supportKg,0);assert.equal(h.grownKg,0);assert.equal(h.broods.length,2,'Native shared work cannot bypass biological time.');
 assert.equal(proof.workKg,200000);assert.equal(proof.workFuelKg,1600);close(proof.maintenanceFuelKg,.375,'Real first-step upkeep');
 assert.equal(proof.heldKg,50000);assert.equal(proof.inputKg,50000);assert.equal(proof.maturedKg,0);assert.equal(proof.humanIdentitiesCreated,0);assert.ok(proof.conserved);
 assert.equal(planetaryNeuralHarvestProof(s).historicalIdentityEndedPeople,70000);
 // One UI projection at the boundary, never a full view for every microstep.
 const view=getView(s).planetaryInvasion,shown=view.neuralSupport.holders.find(h=>h.id===HOLDER);
 assert.equal(shown.developingSupportKg,20000);assert.equal(shown.developingGrownKg,30000);assert.equal(shown.effectiveEquivalentMinds,0);
 assert.equal(view.custodyPolicy.default.fraction,.5);assert.equal(view.custodyPolicy.theaters[HOLDER].targetEquivalents,1);
 const restored=restoreGame(snapshot(s));
 for(const key of ['planetaryNeuralSupport','planetaryCustodyPolicy','planetaryNeuralHarvest','planetaryMetabolism','planetaryTheaters','lifeAccount'])assert.deepEqual(restored[key],s[key],`${key} survives current JSON export/import`);
});

test('engine restore rejects missing paid neural ownership, altered material and premature maturity',()=>{
 const s=paidNeuralBranch();oneNativeStep(s);const saved=snapshot(s);
 const mutations=[
  ['missing owner',raw=>{delete raw.planetaryNeuralSupport;}],
  ['null owner',raw=>{raw.planetaryNeuralSupport=null;}],
  ['extra support',raw=>{raw.planetaryNeuralSupport.holders[HOLDER].supportKg+=1;}],
  ['changed source export',raw=>{raw.planetaryMetabolism.exports.find(e=>e.purpose==='neural-support:support').amountKg+=1;}],
  ['premature maturity',raw=>{const h=raw.planetaryNeuralSupport.holders[HOLDER];h.supportKg=20000;h.broods=h.broods.filter(b=>b.kind!=='support');raw.planetaryNeuralSupport.totals.maturedKg=20000;}],
 ];
 for(const [label,mutate]of mutations){const raw=structuredClone(saved);mutate(raw);assert.throws(()=>restoreGame(raw),undefined,label);}
});

test('public custody policy requires confirmation and an actual local holder; malformed imports fail',()=>{
 const s=fixture(),life=snapshot(s.lifeAccount),people=snapshot(s.planetaryTheaters);
 assert.equal(act(s,'planetary-invasion-custody-policy',{mode:'fraction',fraction:1}).ok,false);
 assert.equal(act(s,'planetary-invasion-custody-policy',{theaterId:'invented-body',mode:'food',confirm:true}).ok,false);
 assert.equal(s.planetaryCustodyPolicy,undefined);
 command(s,'planetary-invasion-custody-policy',{mode:'fraction',fraction:1,confirm:true});
 command(s,'planetary-invasion-custody-policy',{theaterId:HOLDER,mode:'food',confirm:true});
 assert.deepEqual(s.lifeAccount,life);assert.deepEqual(s.planetaryTheaters,people);
 const raw=snapshot(s);raw.planetaryCustodyPolicy.default.fraction=2;assert.throws(()=>restoreGame(raw),/Invalid planetary custody preference/);
});

test('engine cannot discard paid geological works by omitting their owner from a current save',()=>{
 const s=fixture(),reserve=s.planetaryMetabolism.nodes[HOLDER].reserveKg;
 const order=command(s,'planetary-substrate-install',{theaterId:HOLDER});
 close(reserve-s.planetaryMetabolism.nodes[HOLDER].reserveKg,order.organicKg,'Real refinery tissue debit');
 assert.equal(order.organicKg,1e8);assert.equal(order.purpose,'geological-refining-body');
 assert.ok(s.planetaryMetabolism.exports.some(e=>e.id===order.receiptId&&e.amountKg===order.organicKg));
 oneNativeStep(s);const saved=snapshot(s),restored=restoreGame(saved);assert.deepEqual(restored.planetarySubstrate,s.planetarySubstrate);
 for(const remove of [raw=>{delete raw.planetarySubstrate;},raw=>{raw.planetarySubstrate=null;}]){
  const bad=structuredClone(saved);remove(bad);assert.throws(()=>restoreGame(bad),'A missing or null owner cannot erase actual exported refinery tissue.');
 }
});

test('genuine unfinished Earth cannot finish or import an invented planetary-organism terminal account',()=>{
 const s=fixture(),before=snapshot(s),world=planetaryAwakeningWorldProof(s);
 assert.equal(world.ready,false);assert.ok(world.populationOutcomes.independentEarthAndTransitPeople>0);assert.equal(world.sourceExhaustion.complete,false);
 const result=act(s,'planetary-awakening-finish',{confirm:true});assert.equal(result.ok,false);assert.match(result.reason,/paid circulatory basin/);assert.deepEqual(s,before);
 // This is a negative forged-ending case, not a completed or edited real ending.
 const raw=snapshot(s);raw.ending={kind:'planetary-organism',title:'The world opens its eyes',body:'Unbacked terminal claim.',at:raw.elapsed,planetary:{earthOrganicOrganKg:1}};
 assert.throws(()=>restoreGame(raw),/supported anatomical transformation and actual first hunt/);assert.equal(s.ending,null);
});

test('optional lunar public cargo debit is exact and an immature real cradle cannot be adopted',()=>{
 const s=fixture(),sourceReserve=s.planetaryMetabolism.nodes[HOLDER].reserveKg,refuge=snapshot(s.sites.find(t=>t.id==='lunar_refuge'));
 command(s,'planetary-invasion-grow-fleet',{theaterId:HOLDER,amountKg:1e9});
 command(s,'planetary-lunar-begin',{theaterId:HOLDER});
 command(s,'planetary-lunar-import',{organicKg:1e9,fuelKg:1e9});
 close(sourceReserve-s.planetaryMetabolism.nodes[HOLDER].reserveKg,3e9,'Paid hull and separately held cargo');
 const cradle=s.planetaryInvasion.cradles[0];assert.equal(cradle.structureKg,7e8);assert.equal(cradle.fuelKg,3e8);
 assert.deepEqual(s.planetaryLunar.earth.stocks,{organicKg:1e9,mineralKg:0,waterKg:0,fuelKg:1e9});
 const before=snapshot(s);const rejected=act(s,'planetary-lunar-expedition',{cradleId:cradle.id,organicKg:1e6});
 assert.equal(rejected.ok,false);assert.match(rejected.reason,/Complete and supply this actual biological vessel/);assert.deepEqual(s,before,'Failed adoption is atomic.');
 assert.equal(s.planetaryLunar.expeditions.length,0);assert.equal(s.planetaryInvasion.expeditionTransfers?.length||0,0);assert.ok(planetaryLunarProof(s).conserved);
 assert.deepEqual(s.sites.find(t=>t.id==='lunar_refuge'),refuge,'The existing claim and its finite people/feedstock remain untouched.');
 oneNativeStep(s);assert.equal(act(s,'planetary-lunar-expedition',{cradleId:cradle.id,organicKg:1e6}).ok,false,'A paid construction step does not skip cradle maturation.');
 const saved=snapshot(s),restored=restoreGame(saved);for(const key of ['planetaryLunar','planetaryInvasion','planetaryMetabolism'])assert.deepEqual(restored[key],s[key]);
 for(const remove of [raw=>{delete raw.planetaryLunar;},raw=>{raw.planetaryLunar=null;}]){
  const bad=structuredClone(saved);remove(bad);assert.throws(()=>restoreGame(bad),'The separately paid lunar cargo remains owned, even before an expedition exists.');
 }
});
