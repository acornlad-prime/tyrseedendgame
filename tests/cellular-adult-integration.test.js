import { startLocalHabitat } from '../src/local-habitat.js';
import { createCellularEcology } from '../src/cellular-ecology.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, getView, step } from '../src/engine.js';
import { microbialAdultEffects } from '../src/microbial-origin.js';
import { physicalScaleView } from '../src/physical-scale.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<Math.max(1e-12,Math.abs(b)*1e-8),`${a} != ${b}`);
function authoredBody(){
 // Authored unit fixture, not a played campaign or an earned checkpoint.
 const s=createGame(), m=s.microbialOrigin, site=s.sites.find(t=>t.id===m.siteId);
 m.version=3;delete m.physiology;m.cellular=createCellularEcology(); // Explicit authored legacy v3 body.
 m.stage='emerged';m.emergedAt=0;m.investedLivingMassKg=1;
 m.cellular.adaptation='ferment';m.cellular.adaptedMassKg=.12;m.cellular.structuralMassKg=.02;
 site.biomass=10;site.organs.feeder=1;site.organCosts.feeder=[18];s.organs.feeder=1;s.biomass=10;
 return {s,m,site};
}
test('retained cellular material is counted once in the physical body ledger',()=>{
 const {s,m}=authoredBody(), v=physicalScaleView(s);
 close(v.body.origin,m.seedLivingMassKg+m.investedLivingMassKg+m.cellular.structuralMassKg);
 close(v.body.organs,18);
});
test('adult organ yield and maintenance use the actual local retained-tissue effects',()=>{
 const {s,m,site}=authoredBody(),effects=microbialAdultEffects(s,site.id);
 startLocalHabitat(s); // Establish source limits before comparing forecast with the next native tick.
 const baseline=structuredClone(s);delete baseline.microbialOrigin.cellular;baseline.microbialOrigin.version=2;
 const before=getView(baseline,{includePlanning:false}),after=getView(s,{includePlanning:false});
 close(after.siteRates[site.id].capacity,before.siteRates[site.id].capacity*effects.intakeMultiplier);
 close(after.siteRates[site.id].maintenance,before.siteRates[site.id].maintenance*effects.maintenanceMultiplier);
 const food=after.siteRates[site.id].localHabitat;
 assert.ok(food);assert.ok(food.extractionKgPerSecond<=food.transportKgPerSecond);
 assert.ok(food.digestionKgPerSecond<=food.digestionCapacity);
 close(after.siteRates[site.id].gather,food.digestionKgPerSecond*food.yield);
 close(after.biomassRate,after.presentation.known.biomassRate);
 const stock=site.biomass;s.paused=false;step(s,.25);close(site.biomass-stock,after.siteRates[site.id].biomassRate*.25);
 assert.equal(microbialAdultEffects(s,'not-the-birthplace').intakeMultiplier,1);
});
