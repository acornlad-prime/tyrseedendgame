import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryEnvironmentScene,planetaryPosturePanel,planetaryFlowPanel,planetaryInvasionMap,planetaryThreatModel} from '../src/planetary-invasion-ui.js';
import {processingPostureView} from '../src/processing-postures.js';
import {knowledgeReportPanel} from '../src/knowledge-presentation-ui.js';
const t={id:'af_central',theaterId:'af_central',name:'Congo basin',tissueKg:1000,roles:{feeding:300,freight:200,synapse:100},fuelKg:1000,reserveKg:100,health:1,operatingFactor:1,physicalAreaKm2:2,initialAreaKm2:100,controlledAreaKm2:5,consumedAreaKm2:3,convertedAreaKm2:0,stockKg:97,initialStockKg:100,sourceStockKg:97,commitment:'resupply',processingRateKgPerSecond:2,processingCapacityKgPerSecond:3,standingHarvest:{enabled:true,processedKg:3,limitKg:50},latitude:0,longitude:22,population:100};
test('regional scene animates only actual sole ecological work; missing pause is safely static',()=>{
 assert.match(planetaryEnvironmentScene({paused:false},t),/data-stage="digesting" data-active="true"/);
 assert.match(planetaryEnvironmentScene({},t),/data-stage="digesting" data-active="false"/);
 for(const patch of [{processingOrder:{requestedPeople:2}},{samplingOrder:{}},{frontier:{}},{standingHarvest:{...t.standingHarvest,sourceSiteId:'forest'}}])assert.match(planetaryEnvironmentScene({paused:false},{...t,...patch}),/data-stage="overgrown"/);
});
test('diagram actions prepare exact existing reviewed forms rather than commit resource actions',()=>{
 const html=planetaryFlowPanel({paused:false},t);assert.match(html,/data-body-flow=/);assert.match(html,/data-invasion-prepare="fuel-af_central"/);assert.match(html,/data-invasion-prepare="grow-af_central"/);assert.doesNotMatch(html,/data-action="planetary-metabolism-/);
});
test('posture comparison uses actual native costs and keeps cancel/refit review path',()=>{
 const node={...t,posture:processingPostureView(t,0,.5)};const before=JSON.stringify(node);const html=planetaryPosturePanel(node);assert.equal(JSON.stringify(node),before);
 assert.match(html,/Exposed surfaces/);assert.match(html,/125%/);assert.match(html,/data-invasion-form="planetary-metabolism-posture"/);assert.match(html,/Review actual cost and consequences/);assert.doesNotMatch(html,/heat meter/i);
 const working={...node,posture:{...node.posture,job:{workKg:1,requiredWorkKg:150,suppliedSeconds:2}}};assert.match(planetaryPosturePanel(working),/planetary-metabolism-posture-stop/);
});
test('known site scene cannot synthesize source exhaustion from a zero reported food store',()=>{
 const site={id:'forest',name:'Known forest',discovered:true,population:20,feedstock:0,biomass:0,organs:{},information:{current:true,status:'direct'}};
 const html=knowledgeReportPanel({selectedSite:'forest'},{presentation:{selectedSite:site,selectedDetail:'current'}});assert.match(html,/data-stage="intact"/);assert.doesNotMatch(html,/data-stage="exhausted"/);
 const stale=knowledgeReportPanel({selectedSite:'forest'},{presentation:{selectedSite:{...site,information:{current:false,status:'stale'}},selectedDetail:'stale'}});assert.doesNotMatch(stale,/environment-stage/);
});
test('map highlights real reported short runway without inventing hostile positions',()=>{
 const html=planetaryInvasionMap({elapsed:1,theaters:[{...t,fuelKg:1,upkeepFuelKgPerSecond:1}],links:[],shipments:[]},t.id);
 assert.match(html,/invasion-threat-ring/);assert.match(html,/not hidden enemy locations/);
 const quiet=planetaryInvasionMap({elapsed:1,theaters:[{...t,fuelKg:1000,upkeepFuelKgPerSecond:1}],links:[],shipments:[]},t.id);assert.doesNotMatch(quiet,/class="invasion-threat-ring"/);
});

test('supply threats link the exact source form without granting a payable quote',()=>{
 const v={elapsed:1,theaters:[{...t,fuelKg:1,upkeepFuelKgPerSecond:1},{...t,id:'af_west',theaterId:'af_west',name:'Western body'}],links:[{id:'artery-1',fromId:'af_west',toId:t.id}],shipments:[]};
 const model=planetaryThreatModel(v);const fuel=model.cards.find(c=>c.id==='fuel:'+t.id);assert.equal(fuel.actions[0].action,'prepare-invasion-form');assert.equal(fuel.actions[0].payload.formId,'fuel-'+t.id);assert.equal(fuel.actions[0].available,false);
 const depleted=planetaryThreatModel({...v,theaters:[{...v.theaters[0],sourceStockKg:0},v.theaters[1]]}).cards.find(c=>c.kind==='source');assert.equal(depleted.actions[0].payload.theaterId,'af_west');assert.equal(depleted.actions[0].payload.formId,'ship-artery-1');
});

test('selected-front sound shares landscape proof but distinguishes non-ecological processing',async()=>{
 const {planetaryFeedbackContext}=await import('../src/environment-stages.js');
 const other={...t,id:'ocn_southern',theaterId:'ocn_southern',maturationRateKgPerSecond:4,processingOrder:{requestedPeople:2},connectedToHome:false};
 const view={active:true,theaters:[t,other],fronts:[]},before=JSON.stringify(view);
 const selected=planetaryFeedbackContext(view,other.id,false);
 assert.equal(selected.environment.id,other.id);assert.equal(selected.environment.stage,'overgrown');assert.equal(selected.environment.active,false);
 assert.equal(selected.sound.biome,'marine');assert.equal(selected.sound.processing,true);assert.equal(selected.sound.growing,true);assert.equal(selected.sound.circulating,false);assert.equal(selected.connected,false);
 assert.equal(planetaryFeedbackContext(view,null,false).environment.id,t.id);
 const paused=planetaryFeedbackContext(view,other.id,true);assert.equal(paused.sound.processing,false);assert.equal(paused.sound.growing,false);
 assert.equal(JSON.stringify(view),before);
});
test('app routes Operations and aggregate Earth away from old local sound context',async()=>{
 const {readFile}=await import('node:fs/promises');const app=await readFile(new URL('../src/app.js',import.meta.url),'utf8');
 assert.match(app,/const aggregate=tab==='planet'\|\|tab==='map'&&earthInspect/);
 assert.match(app,/planetaryFeedbackContext\(view\.planetaryInvasion,invasionSelection,paused\)/);
 assert.match(app,/biologicalCueTracker\.update\(state,selectedFeedback\.environment,\{connected:selectedFeedback\.connected\}\)/);
 assert.match(app,/environment:planetary\?selectedFeedback\.sound:environmentSoundContext\(selectedFeedback\.environment/);
});
