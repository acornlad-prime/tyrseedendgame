import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlanetaryWar,planetaryWarResistanceCapacity,planetaryWarDefeatProof} from '../src/planetary-war.js';
const A='eu_atlantic',B='eu_central';
const fixture=()=>{const s={elapsed:100,sites:[],planetaryTheaters:{theaters:Object.fromEntries([A,B].map(id=>[id,{id,population:1e6,initialPopulation:1e6,initialAreaKm2:100,controlledAreaKm2:0}]))}};s.planetaryWar=createPlanetaryWar(s);return s;};
test('local resistance is the exact global capacity slice after immediate economic/territorial changes',()=>{
 const s=fixture();
 const verify=()=>{const before=JSON.stringify(s),p=planetaryWarDefeatProof(s);for(const id of[A,B,'unknown'])assert.deepEqual(planetaryWarResistanceCapacity(s,id),{productive:p.productiveTheaters.includes(id),reserve:p.reserveTheaters.includes(id)});assert.equal(JSON.stringify(s),before);};
 verify();assert.equal(planetaryWarResistanceCapacity(s,A).productive,true);
 s.planetaryTheaters.theaters[A].population=0;verify();assert.deepEqual(planetaryWarResistanceCapacity(s,A),{productive:false,reserve:false});
 s.planetaryTheaters.theaters[A].population=1e6;s.planetaryTheaters.theaters[A].controlledAreaKm2=100;verify();assert.equal(planetaryWarResistanceCapacity(s,A).productive,false);
 s.planetaryTheaters.theaters[A].controlledAreaKm2=0;s.planetaryWar.accounts[A].infrastructureUnits=0;verify();assert.equal(planetaryWarResistanceCapacity(s,A).reserve,false);
 for(const a of Object.values(s.planetaryWar.accounts)){a.materielUnits=0;a.rawMaterialsUnits=0;a.fuelUnits=0;a.refineryFeedUnits=0;}verify();assert.equal(planetaryWarResistanceCapacity(s,B).productive,false);
});
