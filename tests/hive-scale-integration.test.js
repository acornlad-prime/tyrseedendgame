import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,restoreGame} from '../src/engine.js';
import {restoreLivingPlanet} from '../src/living-planet.js';
import {planetaryWorldMap} from '../src/planetary-world-ui.js';
import {physicalScaleView,formatMass} from '../src/physical-scale.js';
test('large finite domain withdrawal is not erased by a smaller legacy numeric clamp',()=>{const s=createGame(),id=Object.keys(s.hungerDomains.domains).find(id=>s.hungerDomains.domains[id].stock>1e12);assert(id);const owner=s.hungerDomains.domains[id];owner.stock-=1e6;owner.surveyedAt=0;const raw=structuredClone(s.livingPlanet);raw.domains[id].observedWithdrawal=1e6;raw.domains[id].harvested=1e6;assert.deepEqual(restoreLivingPlanet(raw,s),raw);raw.domains[id].observedWithdrawal=2e6;assert.throws(()=>restoreLivingPlanet(raw,s));});
test('regional capital and stores appear once in the commanded physical account',()=>{const s=createGame(),base=physicalScaleView(s),source=s.sites.find(t=>t.owned).id;s.planetaryScale.districts=[{id:'d1',sourceSiteId:source,regionId:'a',capitalKg:5e8,adaptationCapitalKg:5e7,biomass:1e6,adaptationStockKg:2e6,importedKg:1e12,growthKg:5e8},{id:'d2',sourceSiteId:source,regionId:'b',capitalKg:500,biomass:1000}];s.planetaryScale.links=[{fromId:'a',toId:'b',capitalKg:200}];s.planetaryScale.priming=[{sourceDistrictId:'d1',amount:100}];const v=physicalScaleView(s);assert.equal(v.livingMassKg-base.livingMassKg,550000700);assert.equal(v.storedFoodKg-base.storedFoodKg,3001100);s.planetaryScale.districts.push({id:'foreign',sourceSiteId:'missing',regionId:'c',capitalKg:1e10,biomass:1e10});assert.equal(physicalScaleView(s).livingMassKg,v.livingMassKg);});

test('large ordinary shore reserves restore even when carrying a tiny harvest tag',()=>{const s=createGame(),t=s.sites.find(t=>t.owned);t.biomass=2e13;s.biomass=t.biomass;s.fleet.harvestReserves[t.id]={balance:t.biomass,lots:[]};assert.equal(restoreGame(structuredClone(s)).sites.find(x=>x.id===t.id).biomass,2e13);});

test('continental masses use legible physical units without changing stored quantities',()=>{assert.equal(formatMass(5e11),'500 Mt');assert.equal(formatMass(2e12),'2 Gt');assert.equal(formatMass(450),'450 kg');});

test('field map plots paid supplied footprint independently of district area and hides stale reports',()=>{const scale={regions:[{id:'domain:europe',name:'Europe',latitude:50,longitude:10,areaKm2:1e7,discovered:true,fieldPhysicalAreaKm2:800,physicalAreaKm2:2}],links:[]};const html=planetaryWorldMap(scale,{layer:'field'});assert.match(html,/data-area-km2="800"/);assert.doesNotMatch(html,/data-area-km2="2"/);scale.regions[0].information={current:false};assert.doesNotMatch(planetaryWorldMap(scale,{layer:'field'}),/data-area-km2=/);});
