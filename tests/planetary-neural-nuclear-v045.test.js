import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlanetaryMetabolism,consumePlanetaryLocalFuel,takePlanetaryConstructionCapacity} from '../src/planetary-metabolism.js';
import {createPlanetaryWar,recordPlanetaryWarObservation} from '../src/planetary-war.js';
import {createPlanetaryNuclear,planetaryNuclearTick,planetaryNuclearActionQuote,restorePlanetaryNuclear} from '../src/planetary-nuclear.js';
import {PLANETARY_NUCLEAR_RULES as R} from '../src/planetary-nuclear-content.js';
import {planetaryNeuralSupportAction,planetaryNeuralSupportTick,planetaryNeuralSupportStatus,planetaryNeuralSupportProof,planetaryNeuralRetainedAtHolder,planetaryNeuralPhysicalHeldKg,transferPlanetaryNeural,restorePlanetaryNeuralSupport} from '../src/planetary-neural-support.js';
import {createPlanetaryNeuralHarvest,planetaryNeuralHarvestProof,damagePlanetaryNeuralMeld} from '../src/planetary-neural-harvest.js';
import {planetaryCognitionComponents} from '../src/planetary-cognition.js';

const A='eu_atlantic',B='eu_central',MOBILE='mobile:evacuated';
const close=(actual,expected,message)=>assert.ok(Math.abs(actual-expected)<=Math.max(1e-6,Math.abs(expected)*1e-10),`${message}: ${actual} != ${expected}`);
const physicalNeural=(s,id)=>{const q=planetaryNeuralSupportStatus(s,id,api);return q.matureKg+q.developingKg+q.supportKg+q.grownKg+q.developingSupportKg+q.developingGrownKg;};
const capacity=(s,id)=>{const graph=planetaryCognitionComponents(s,api);return graph.components[graph.byHolder[id]].attentionSupply;};
const api={consumePlanetaryLocalFuel,takePlanetaryConstructionCapacity,recordPlanetaryWarObservation,planetaryMetabolismOperationalArteries:()=>[],planetaryNeuralTransferAccess:()=>true,planetaryNeuralHolder:(_s,id)=>id===MOBILE?{available:true,kind:'mobile',operatingFactor:1}:null,consumePlanetaryNeuralHolderFuel:(_s,_id,amountKg)=>({amountKg}),
 // Geographic casualty/ecology owners are outside this authored neural-damage
 // scenario. They grant no matter, identities, work or strategic ammunition.
 transferPlanetaryTheaterPeople:()=>({people:0}),withdrawPlanetaryTheaterMaterial:()=>({amountKg:0})};
function node(id){return {theaterId:id,roles:{assault:1e9,infiltration:1e9,feeding:1e9,freight:1e9,defense:1e9,synapse:1e9},reserveKg:1e11,fuelKg:1e11,operatingFactor:1,commitment:'hold',fuelSpentKg:0,broods:[],growth:{lostKg:0},createdAt:0,expressions:[]};}
function retained(s,id,kg,pendingKg=0){s.planetaryNeuralHarvest.nodes[id]={theaterId:id,siteId:null,matureKg:kg,broods:pendingKg?[{id:'authored-retained-brood',kg:pendingKg,workKg:0,createdAt:s.elapsed,readyAt:s.elapsed+135}]:[],sourcePeople:(kg+pendingKg)/45,inputKg:kg+pendingKg,maturedTotalKg:kg,lostKg:0,immatureLostKg:0,matureLostKg:0,maturationWorkKg:kg*2,discardedWorkKg:0,maintenanceFuelKg:0,workFuelKg:kg*.016,maintenanceEnergy:0,workEnergy:0,maintainedSeconds:0,operatingFactor:1,sources:{},createdAt:0,lastReason:''};}
function supportStep(s,seconds){s.elapsed+=seconds;s.planetaryMetabolism.work={at:s.elapsed,seconds,byTheater:Object.fromEntries([A,B].map(id=>[id,{freightKg:1e11,synapseKg:1e11}]))};planetaryNeuralSupportTick(s,seconds,api);}
function grow(s,kind,amountKg){const out=planetaryNeuralSupportAction(s,`planetary-neural-${kind}-grow`,{holderId:A,amountKg},api);assert.ok(out.ok,out.reason);return out;}
function fixture(){
 // Authored functional starting state, not earned campaign progress. All new
 // support/cortex material below uses real reserve exports and paid native work.
 const s={elapsed:1000,sites:[],stats:{lost:0},lifeAccount:{receipts:[],sourceRanges:[]},planetaryTheaters:{theaters:Object.fromEntries([A,B].map(id=>[id,{id,initialPopulation:1e8,population:0,initialAreaKm2:1e6,controlledAreaKm2:1e4,stockKg:0}]))}};
 s.planetaryMetabolism=createPlanetaryMetabolism(s);for(const id of [A,B])s.planetaryMetabolism.nodes[id]=node(id);s.planetaryNeuralHarvest=createPlanetaryNeuralHarvest(s);s.planetaryWar=createPlanetaryWar(s);
 grow(s,'support',4e8);grow(s,'cortex',6e8);supportStep(s,900);
 retained(s,A,4500,90);retained(s,B,900);
 assert.ok(transferPlanetaryNeural(s,{fromId:A,toId:MOBILE,retainedKg:2250,supportKg:1e6},api).ok);
 assert.ok(transferPlanetaryNeural(s,{fromId:B,toId:A,retainedKg:900},api).ok);
 grow(s,'support',2e6);grow(s,'cortex',3e6);supportStep(s,1);
 return s;
}

test('authored supported neural target: paid physical matter, witnessed finite strike, canonical loss and attention',()=>{
 const s=fixture();assert.equal(s.planetaryWar.observations.length,0,'No surviving local/coastal witness means no magically discovered neural target.');
 const expected=4e8-1e6+6e8+2e6+3e6+4500-2250+900+90;
 const unknown=structuredClone(s);unknown.planetaryTheaters.theaters[A].population=1e8;unknown.planetaryWar.accounts[A].observedMassKg=1e12;unknown.planetaryNuclear=createPlanetaryNuclear(unknown);unknown.elapsed++;planetaryNuclearTick(unknown,1,api);assert.equal(unknown.planetaryNuclear.strikes.length,0,'An existential alarm without a current sourced target does not reveal the hidden neural holder.');
 assert.equal(physicalNeural(s,A),expected);assert.equal(planetaryNeuralPhysicalHeldKg(s,A),expected);assert.equal(planetaryNeuralRetainedAtHolder(s,B).matureKg,0,'Received retained matter is not still physically held by its historical source.');
 s.planetaryTheaters.theaters[A].population=1e8;supportStep(s,1);
 const observation=s.planetaryWar.observations.find(o=>o.kind==='neural'&&o.theaterId===A);
 assert.ok(observation,'Actual exposed paid neural infrastructure needs a sourced witness observation.');
 assert.equal(observation.swarmMassKg,expected,'The sighting counts mature/pending support, cortex and retained kilograms once.');assert.ok(observation.sourceId);assert.ok(observation.witnessTheaterIds.includes(A));
 s.planetaryNuclear=createPlanetaryNuclear(s);s.elapsed++;planetaryNuclearTick(s,1,api);
 const strike=s.planetaryNuclear.strikes[0];assert.ok(strike);assert.equal(strike.targetClass,'neural');assert.equal(strike.targetTheaterId,A);assert.equal(strike.observationId,observation.id);assert.equal(strike.observedMassKg,expected);
 const arsenal=s.planetaryNuclear.arsenals[A];assert.equal(arsenal.remainingSalvos,arsenal.initialSalvos-1);assert.equal(arsenal.committedSalvos,1);
 const response=planetaryNuclearActionQuote(s,'planetary-nuclear-respond',{warningId:strike.id,response:'disperse',defenseKg:1e8,fuelKg:1e9},api);assert.ok(response.ok,response.reason);assert.equal(response.neuralBasisKg,expected);
 const before={physical:physicalNeural(s,A),capacity:capacity(s,A),support:planetaryNeuralSupportProof(s),retained:planetaryNeuralHarvestProof(s),mobile:JSON.stringify(s.planetaryNeuralSupport.holders[MOBILE]),history:JSON.stringify(s.lifeAccount),sources:Object.fromEntries(Object.entries(s.planetaryNeuralHarvest.nodes).map(([id,r])=>[id,r.sourcePeople]))};
 assert.ok(before.capacity>0);assert.ok(before.support.conserved);assert.ok(before.retained.conserved);
 // Only the requested strategic warning advances; no campaign or global war loop.
 const immediateDamage=[];const strikeApi={...api,damagePlanetaryNeuralMeld:(state,id,lossKg,sourceId)=>{const result=damagePlanetaryNeuralMeld(state,id,lossKg,sourceId);if(sourceId===strike.id)immediateDamage.push(result.lostKg);return result;}};
 s.elapsed=strike.impactAt;planetaryNuclearTick(s,R.preparationSeconds+R.flightSeconds,strikeApi);
 assert.equal(strike.status,'detonated');assert.ok(strike.neuralLostKg>1e8,'Large real support/cortex anatomy, not its 45 kg-equivalent projection, takes the bounded hit.');
 close(strike.neuralLostKg,immediateDamage.reduce((a,b)=>a+b,0),'Strike loss is exactly actual owner damage, including support/cortex and received retained tissue');
 assert.ok(strike.neuralLostKg<=R.blastBudgetKg+R.thermalBudgetKg);assert.ok(strike.blastLostKg<=R.blastBudgetKg);assert.ok(strike.thermalLostKg<=R.thermalBudgetKg);
 // Fallout runs during the same tick, so its later owner losses must remain
 // separate from the immediate strike record. Reconcile the exact damage calls.
 const supportAfter=planetaryNeuralSupportProof(s),retainedAfter=planetaryNeuralHarvestProof(s),allNeuralLoss=supportAfter.lostKg-before.support.lostKg+retainedAfter.lostKg-before.retained.lostKg;
 close(before.physical-physicalNeural(s,A),allNeuralLoss,'Canonical physical loss');assert.ok(allNeuralLoss>=strike.neuralLostKg);assert.ok(allNeuralLoss-strike.neuralLostKg<=s.planetaryNuclear.fallout[A].injuryKg+1e-6);
 assert.equal(JSON.stringify(s.planetaryNeuralSupport.holders[MOBILE]),before.mobile,'Moved-away tissue is untouched by its source theater strike.');
 assert.ok(s.planetaryNeuralHarvest.nodes[B].lostKg>0,'The canonical original owner records loss of retained tissue struck at its receiving holder.');
 assert.ok(supportAfter.conserved);assert.ok(retainedAfter.conserved);assert.equal(retainedAfter.historicalIdentityEndedPeople,before.retained.historicalIdentityEndedPeople);assert.equal(supportAfter.humanIdentitiesCreated,0);assert.equal(JSON.stringify(s.lifeAccount),before.history);
 assert.deepEqual(Object.fromEntries(Object.entries(s.planetaryNeuralHarvest.nodes).map(([id,r])=>[id,r.sourcePeople])),before.sources);
 supportStep(s,1);const afterCapacity=capacity(s,A);assert.ok(afterCapacity>0&&afterCapacity<before.capacity,'Supplied surviving tissue resumes at reduced real attention, not a synthetic permanent-collapse bonus.');
 close(afterCapacity/before.capacity,physicalNeural(s,A)/before.physical,'Proportional surviving supported computation');
 assert.equal(arsenal.launchedSalvos,1);assert.equal(arsenal.committedSalvos,0);assert.equal(arsenal.initialSalvos,arsenal.remainingSalvos+arsenal.committedSalvos+arsenal.launchedSalvos+arsenal.destroyedSalvos);assert.equal(s.planetaryNuclear.strikes.length,1);
 assert.ok(restorePlanetaryNeuralSupport(s.planetaryNeuralSupport,s));assert.ok(restorePlanetaryNuclear(s.planetaryNuclear,s));
});


test('retained-only observations use physical local ownership and one bounded latest contact',()=>{
 const s={elapsed:100,sites:[],planetaryTheaters:{theaters:{[A]:{id:A,initialPopulation:1e8,population:1e8,initialAreaKm2:1e6,controlledAreaKm2:1e4}}}};
 s.planetaryMetabolism=createPlanetaryMetabolism(s);s.planetaryMetabolism.nodes[A]=node(A);s.planetaryNeuralHarvest=createPlanetaryNeuralHarvest(s);retained(s,A,45000,45);s.planetaryWar=createPlanetaryWar(s);
 planetaryNeuralSupportTick(s,.25,api);assert.equal(s.planetaryNeuralSupport,undefined,'Observing real retained anatomy does not fabricate a support owner or receipt.');assert.equal(s.planetaryMetabolism.exports.length,0);assert.equal(s.planetaryWar.observations.length,1);assert.equal(s.planetaryWar.observations[0].swarmMassKg,45045);
 const first=s.planetaryWar.observations[0].id;
 for(let i=0;i<100;i++){s.elapsed+=.25;planetaryNeuralSupportTick(s,.25,api);}
 assert.equal(s.planetaryWar.observations.length,1);assert.equal(s.planetaryWar.observations[0].id,first);assert.equal(s.planetaryWar.observations[0].sampleCount,2,'Sightings refresh at most once per 15 native seconds, not once per quarter-second.');
 assert.equal(capacity(s,A),0,'A sighting creates no support, computation or human memories.');
});

test('repeated partial fallout after paid support ticks reduces capacity without zeroing all survivors',()=>{
 const s=fixture();s.planetaryTheaters.theaters[A].population=1e8;supportStep(s,1);s.planetaryNuclear=createPlanetaryNuclear(s);s.planetaryNuclear.nextReviewAt=s.elapsed+1e6;
 s.planetaryNuclear.fallout[A]={theaterId:A,areaKm2:2500,severity:.65,lastAt:s.elapsed,totalDeposited:.65,injuryKg:0};
 for(let i=0;i<20;i++){
  supportStep(s,.25);const before={capacity:capacity(s,A),physical:physicalNeural(s,A),supportLost:planetaryNeuralSupportProof(s).lostKg};planetaryNuclearTick(s,.25,api);
  const after=capacity(s,A);assert.equal(s.planetaryNeuralSupport.holders[A].operatingFactor,1,'Tiny damage after this tick’s paid support must not revoke all surviving service.');assert.ok(after>0&&after<before.capacity);assert.ok(planetaryNeuralSupportProof(s).lostKg>before.supportLost);close(after/before.capacity,physicalNeural(s,A)/before.physical,'Only actual proportional tissue loss reduces supported capacity');
 }
 assert.equal(s.planetaryNuclear.strikes.length,0);assert.ok(planetaryNeuralSupportProof(s).conserved);assert.ok(planetaryNeuralHarvestProof(s).conserved);
 s.planetaryMetabolism.nodes[A].fuelKg=0;supportStep(s,.25);planetaryNuclearTick(s,.25,api);assert.equal(capacity(s,A),0,'Real missing supply still disables surviving computation.');
});
