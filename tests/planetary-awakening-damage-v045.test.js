import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,resupply} from './fixtures/planetary-awakening-authored-v045.js';
import {planetaryAwakeningAction as act,planetaryAwakeningQuote as quote,planetaryAwakeningProof as proof,damagePlanetaryAwakening,restorePlanetaryAwakening as restore} from '../src/planetary-awakening.js';
import {planetaryNeuralSupportTick,planetaryNeuralSupportAction,planetaryNeuralSupportProof} from '../src/planetary-neural-support.js';
import {consumePlanetaryLocalFuel} from '../src/planetary-metabolism.js';
import {damagePlanetaryNeuralMeld} from '../src/planetary-neural-harvest.js';
import {createPlanetaryWar,recordPlanetaryWarObservation,restorePlanetaryWar} from '../src/planetary-war.js';
import {createPlanetaryNuclear,planetaryNuclearTick,planetaryNuclearAction,restorePlanetaryNuclear} from '../src/planetary-nuclear.js';
import {PLANETARY_NUCLEAR_RULES as R} from '../src/planetary-nuclear-content.js';
const A='eu_atlantic',close=(a,b,label='')=>assert.ok(Math.abs(a-b)<=Math.max(.1,Math.abs(b)*1e-9),`${label}: ${a} != ${b}`);
function authored(){
 const f=fixture();
 for(const stageId of ['circulation','cortex','senses','predation']){resupply(f);assert.ok(act(f.s,'planetary-awakening-commit',{stageId,confirm:true,...(stageId==='cortex'?{sources:[A]}:{})},f.api).ok);f.advance(181);}
 resupply(f);const s=f.s;s.sites=[];s.stats={lost:0};
 for(const r of Object.values(s.planetaryMetabolism.nodes))r.growth={lostKg:0};
 s.planetaryTheaters={theaters:{[A]:{id:A,initialPopulation:1e8,population:0,initialAreaKm2:1e6,controlledAreaKm2:1e4,stockKg:0}}};s.planetaryWar=createPlanetaryWar(s);
 f.api={...f.api,consumePlanetaryLocalFuel,recordPlanetaryWarObservation,transferPlanetaryTheaterPeople:()=>({people:0}),withdrawPlanetaryTheaterMaterial:()=>({amountKg:0})};s.planetaryMetabolism.nodes[A].roles.defense=1e12;
 for(const [kind,amountKg] of [['support',4e8],['cortex',6e8]])assert.ok(planetaryNeuralSupportAction(s,`planetary-neural-${kind}-grow`,{holderId:A,amountKg},f.api).ok);f.advance(901);planetaryNeuralSupportTick(s,901,f.api);resupply(f);return f;
}
const components=s=>s.planetaryAwakening.stages.flatMap(r=>r.components);

test('authored located organs share witnessed finite nuclear budgets, conserve matter and repair only paid damage',()=>{
 const f=authored(),s=f.s,cortex=s.planetaryAwakening.stages.find(r=>r.id==='cortex').components[0],ridge=s.planetaryAwakening.stages.find(r=>r.id==='predation').components.find(c=>c.theaterId===A),pool=s.planetaryAwakening.pools[A];
 assert.deepEqual(restore(s.planetaryAwakening,s,f.api),s.planetaryAwakening,'Undamaged optional-field saves round-trip unchanged.');
 planetaryNeuralSupportTick(s,1,f.api);assert.equal(s.planetaryWar.observations.length,0,'No surviving witness means no exposed organ target.');
 s.planetaryWar.accounts[A].observedMassKg=1e15;s.planetaryNuclear=createPlanetaryNuclear(s);s.elapsed++;planetaryNuclearTick(s,1,f.api);assert.equal(s.planetaryNuclear.strikes.length,0,'Alarm alone cannot invent the cortex.');
 s.planetaryTheaters.theaters[A].population=1e8;planetaryNeuralSupportTick(s,1,f.api);const observation=s.planetaryWar.observations[0];assert.equal(observation.kind,'neural');assert.equal(observation.awakeningCortexKg,cortex.livingKg);assert.equal(observation.swarmMassKg,cortex.livingKg+1e9);assert.ok(observation.witnessTheaterIds.includes(A));
 s.elapsed+=15;planetaryNuclearTick(s,15,f.api);const strike=s.planetaryNuclear.strikes[0];assert.equal(strike.targetClass,'neural');assert.equal(strike.observedCortexKg,cortex.livingKg);
 const original=structuredClone(s),before={proof:proof(s,f.api),neural:planetaryNeuralSupportProof(s),pool:structuredClone(pool),cortex:structuredClone(cortex),ridge:structuredClone(ridge),other:JSON.stringify(components(s).filter(c=>c.theaterId!==A))},calls=[];
 const neuralCalls=[],api={...f.api,damagePlanetaryNeuralMeld:(state,id,budget,source)=>{const result=damagePlanetaryNeuralMeld(state,id,budget,source);neuralCalls.push({source,result});return result;},damagePlanetaryAwakening:(state,id,budget,source,options)=>{const result=damagePlanetaryAwakening(state,id,budget,source,options);calls.push({id,budget,source,options,result});return result;}};
 s.elapsed=strike.impactAt;planetaryNuclearTick(s,R.preparationSeconds+R.flightSeconds,api);
 assert.equal(strike.status,'detonated');const immediate=calls.filter(c=>c.source===strike.id),focused=immediate.filter(c=>c.options.cortexOnly);assert.equal(focused.length,2);
 close(focused.reduce((n,c)=>n+c.result.lostKg,0)+strike.neuralLostKg,R.blastBudgetKg*.65+R.thermalBudgetKg*.5,'Known cortex focused hit is not diluted by 30 trillion kg of unrelated field tissue');
 close(strike.organLostKg,immediate.reduce((n,c)=>n+c.result.lostKg,0),'Exact immediate organ owner receipt');
 assert.ok(strike.blastLostKg+strike.arteryLostKg+strike.cargoLostKg+strike.scaffoldDamagedKg<=R.blastBudgetKg+.01);assert.ok(strike.thermalLostKg<=R.thermalBudgetKg+.01);assert.ok(strike.scaffoldDamagedKg>0);close(strike.neuralLostKg,neuralCalls.filter(c=>c.source===strike.id).reduce((n,c)=>n+c.result.lostKg,0));assert.ok(planetaryNeuralSupportProof(s).conserved);close(planetaryNeuralSupportProof(s).lostKg-before.neural.lostKg,neuralCalls.reduce((n,c)=>n+c.result.lostKg,0),'Support/cortex owner loses each kilogram once');
 close(before.proof.structureKg-proof(s,f.api).structureKg,pool.lostKg-before.pool.lostKg,'Organic loss is canonical once');close(pool.retiredWorkKg-before.pool.retiredWorkKg,(pool.lostKg-before.pool.lostKg)*2,'Only destroyed tissue retires its paid work');
 assert.equal(pool.fuelKg,before.pool.fuelKg);assert.equal(pool.reserveKg,before.pool.reserveKg);assert.equal(ridge.mineralKg,before.ridge.mineralKg);assert.equal(ridge.waterKg,before.ridge.waterKg);assert.equal(JSON.stringify(components(s).filter(c=>c.theaterId!==A)),before.other);assert.ok(proof(s,f.api).conserved);
 assert.equal(ridge.scaffoldDamagedKg,strike.scaffoldDamagedKg,'Fallout never fractures additional mineral scaffold');assert.ok(proof(s,f.api).stages.find(r=>r.id==='predation').complete,'Injury does not make surviving mature tissue newborn.');assert.ok(proof(s,f.api).stages.find(r=>r.id==='predation').components.find(c=>c.theaterId===A).operating.factor<1);
 assert.deepEqual(restore(s.planetaryAwakening,s,f.api),s.planetaryAwakening);assert.deepEqual(restorePlanetaryNuclear(s.planetaryNuclear,s),s.planetaryNuclear);assert.ok(restorePlanetaryWar(s.planetaryWar,s));
 for(const mutate of [x=>x.stages.find(r=>r.id==='predation').components.find(c=>c.theaterId===A).scaffoldDamagedKg+=1e6,x=>x.pools[A].retiredWorkKg+=1e6]){const raw=structuredClone(s.planetaryAwakening);mutate(raw);assert.throws(()=>restore(raw,s,f.api));}
 // Radiation repair changes subsequent injury, not the immediate blast/thermal
 // budget or geological damage. Burial still affects its existing blast channel.
 for(const [protection,expected] of [[{radiationRepair:.1},'same'],[{buriedNodes:.5},'lower']]){const trial=structuredClone(original),w=trial.planetaryNuclear.strikes[0];trial.elapsed=w.impactAt;planetaryNuclearTick(trial,90,{...f.api,planetaryMetabolismProtection:()=>protection});if(expected==='same'){close(w.blastLostKg,strike.blastLostKg);close(w.thermalLostKg,strike.thermalLostKg);close(w.scaffoldDamagedKg,strike.scaffoldDamagedKg);assert.ok(trial.planetaryNuclear.fallout[A].injuryKg<s.planetaryNuclear.fallout[A].injuryKg);}else assert.ok(w.blastLostKg+w.scaffoldDamagedKg<strike.blastLostKg+strike.scaffoldDamagedKg);}
 // Actual paid dispersal protects mobile neural/field material, not the fixed
 // planetary mantle. Its focused cortical portion cannot borrow that escape.
 const dispersed=structuredClone(original),dw=dispersed.planetaryNuclear.strikes[0];assert.ok(planetaryNuclearAction(dispersed,'planetary-nuclear-respond',{warningId:dw.id,response:'disperse',defenseKg:1e11,fuelKg:1e14},f.api).ok);const fixedHits=[];dispersed.elapsed=dw.impactAt;planetaryNuclearTick(dispersed,90,{...f.api,damagePlanetaryAwakening:(state,id,budget,source,options)=>{const result=damagePlanetaryAwakening(state,id,budget,source,options);if(source===dw.id&&options.cortexOnly)fixedHits.push(result.lostKg);return result;}});assert.ok(dw.dispersedKg>0);close(fixedHits[0],focused[0].result.lostKg,'Fixed mantle receives no mobile blast-dispersal benefit');assert.ok(dw.neuralLostKg<strike.neuralLostKg);assert.ok(dw.blastLostKg+dw.scaffoldDamagedKg+dw.arteryLostKg+dw.cargoLostKg<=R.blastBudgetKg+.01);
 const away=structuredClone(original);assert.ok(act(away,'planetary-awakening-hunt',{tactic:'fragment',confirm:true},f.api).ok);const loans=JSON.stringify(away.planetaryAwakening.hunt.sorties[0].loans);damagePlanetaryAwakening(away,A,1e6,'authored-local-hit');assert.equal(JSON.stringify(away.planetaryAwakening.hunt.sorties[0].loans),loans,'Already deployed hunting anatomy is not resident collateral.');assert.ok(proof(away,f.api).conserved);assert.deepEqual(restore(away.planetaryAwakening,away,f.api),away.planetaryAwakening);
 // Repair does not re-extract the paid scaffold or erase surviving work. It
 // replaces missing living material, then spends native local freight/synapses.
 const q=quote(s,'planetary-awakening-commit',{stageId:'cortex'},f.api),surviving=cortex.workKg;close(q.components[0].structureKg,before.cortex.livingKg-cortex.livingKg);assert.ok(act(s,'planetary-awakening-commit',{stageId:'cortex',confirm:true},f.api).ok);assert.equal(cortex.workKg,surviving);
 const fractured=ridge.scaffoldDamagedKg;s._work=0;f.advance(1);assert.equal(ridge.scaffoldDamagedKg,fractured,'Waiting grants no geological repair work.');s._work=1e16;resupply(f);f.advance(181);assert.ok(act(s,'planetary-awakening-commit',{stageId:'senses',confirm:true},f.api).ok);resupply(f);f.advance(181);assert.equal(ridge.scaffoldDamagedKg,0);close(ridge.scaffoldRepairWorkKg,fractured*2,'Existing shared work repairs exactly the broken scaffold');assert.equal(ridge.mineralKg,before.ridge.mineralKg);assert.ok(proof(s,f.api).conserved);assert.deepEqual(restore(s.planetaryAwakening,s,f.api),s.planetaryAwakening);
});
