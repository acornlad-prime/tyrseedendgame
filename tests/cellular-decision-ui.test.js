import test from 'node:test';
import assert from 'node:assert/strict';
import { cellularTissuePanel, cellularMaturityPanel, cellularSituation, cellularNetwork, cellularOpeningPanel, microbialOriginGraphic, microbialRetainedTemplate } from '../src/microbial-origin-ui.js';
import {createCellularPhysiology,physiologyView} from '../src/cellular-physiology.js';
import {createCellularEcology,cellularView} from '../src/cellular-ecology.js';
import {openingLesson} from '../src/opening-guidance.js';
function fixture(){
 const m={version:4,stage:'tissue',siteId:'hollow',surveyed:true,seedLivingMassKg:.1,investedLivingMassKg:2,automaticGrowthKg:1,physiology:createCellularPhysiology(),cellular:createCellularEcology(),jobs:[]};
 return {m,v:{stage:'tissue',stageName:'Visible tissue',span:'Body scale',bodyMassKg:2.1,physiology:physiologyView(m,20),cellular:cellularView(m,100,20)}};
}
test('tissue ledger uses real mass and shares; remodeling costs and custom allocation are explicit',()=>{
 const {v}=fixture(),h=cellularTissuePanel(v);
 assert.match(h,/735 g · 35%/);assert.match(h,/525 g · 25%/);assert.match(h,/replacement waste/);assert.match(h,/20 seconds/);assert.match(h,/data-microbe-specialization/);
 for(const role of ['digestion','transport','protection','sensing'])assert.match(h,new RegExp(`name="${role}" min="5" max="70"`));
 assert.match(h,/life-microbe-specialize/);assert.match(h,/More stored food or energy alone cannot fix this limit/);
 assert.doesNotMatch(h,/NaN|undefined/);
});
test('remodeling remains visible and custom submit disabled until finished',()=>{
 const {v}=fixture();v.physiology.job={cost:.02,progress:6,duration:20,remaining:14};
 const h=cellularTissuePanel(v);assert.match(h,/14 seconds of work remaining/);assert.match(h,/20 g food committed/);assert.match(h,/aria-label="Tissue remodeling progress"/);assert.match(h,/type="submit" class="small-button secondary" disabled/);
});
test('maturity compares early emergence with useful work and never promises an idle buff',()=>{
 const {v}=fixture();const h=cellularMaturityPanel(v);assert.match(h,/Emerge sooner/);assert.match(h,/Stay and develop/);assert.match(h,/does not train specialization/);assert.match(h,/4 kg/);assert.match(h,/If you emerge now/);assert.match(h,/energy maintenance/);assert.match(h,/Staying is optional/);
});
test('network only draws actual links and never exposes unknown population mass',()=>{
 const {v}=fixture();Object.assign(v.cellular,{version:2,connections:[{from:'shelter',to:'surface',flowKgPerSecond:.002}],neighbors:[{patch:'brine',known:false,preyKg:123456,status:'hidden'}, {patch:'shelter',known:true,preyKg:.002,competitorKg:.001,predatorKg:0,status:'Independent'}]});
 const h=cellularNetwork(v);assert.equal((h.match(/class="micro-network-link"/g)||[]).length,1);assert.match(h,/Waste transport/);assert.match(h,/2 g\/s/);assert.match(h,/prey 2 g/);assert.match(h,/Population and activity are unknown/);assert.doesNotMatch(h,/123456|hidden/);
});
test('unknown patch cards do not leak food, oxygen or salinity measurements',()=>{
 const {v}=fixture();v.cellular.version=2;v.cellular.patches[1]={...v.cellular.patches[1],known:false,accessibleKg:987654};
 const h=cellularOpeningPanel(v);assert.match(h,/Conditions and living populations are unknown/);assert.doesNotMatch(h,/987/);
});
test('live pressures are escaped and meaningful units remain visible',()=>{
 const {v}=fixture();Object.assign(v.cellular,{version:2,trace:.4,threat:.3,warnings:[{cause:'<img>',consequence:'Food is slowed.',response:'Move or remodel.'}]});const h=cellularSituation(v);assert.match(h,/Food is slowed/);assert.match(h,/Move or remodel/);assert.match(h,/40 \/ 100/);assert.match(h,/not a probability/);assert.doesNotMatch(h,/<img>/);
});
test('silhouette records actual tissue proportions as well as shape',()=>{
 const {v}=fixture();v.cellular.geometry='cluster';const h=microbialOriginGraphic(v);assert.match(h,/data-shape="cluster"/);assert.match(h,/micro-allocation-overlay/);assert.match(h,/Digestion 35%/);
});
test('retained template is visible without a history foldout and stays at its own body',()=>{
 const {m,v}=fixture();m.stage='emerged';v.stage='emerged';const s={microbialOrigin:m,selectedSite:'hollow',sites:[{id:'hollow',owned:true,health:1,organCosts:{}}]};const h=microbialRetainedTemplate(s,{microbialOrigin:v});assert.match(h,/Current effects at this body/);assert.match(h,/energy maintenance/);assert.match(h,/responding to humans/);assert.doesNotMatch(h,/<details/);s.selectedSite='elsewhere';assert.equal(microbialRetainedTemplate(s,{microbialOrigin:v}),'');
});
test('new tutorial explains persistent consequences without changing older guidance',()=>{
 assert.match(openingLesson({microbialOrigin:{version:4}},'awakening').steps.join(' '),/oxygen, waste and nearby life/);
 assert.match(openingLesson({microbialOrigin:{version:4}},'first-contact').steps.join(' '),/retained protective and sensory tissue/);
 assert.doesNotMatch(openingLesson({microbialOrigin:{version:3}},'awakening').steps.join(' '),/balanced tissue/);
});
test('stalled reserve warns that paid escapes need a bridge rather than idle waiting',()=>{
 const {v}=fixture();v.cellular.version=2;v.cellular.upkeepSupport=.5;v.cellular.patches[2].known=true;v.storedFoodKg=0;v.rates={biomassRate:0};v.feedReason='';const h=cellularSituation(v);assert.match(h,/Waiting will not fund a move/);assert.match(h,/Rest lowers upkeep/);assert.match(h,/Lit runoff surface costs/);assert.match(h,/may still not cover upkeep/);
});
test('actual trends retain mass and index units, signs and current flow direction',async()=>{
 const {cellularTrendText}=await import('../src/microbial-origin-ui.js');
 const h=cellularTrendText({foodKgPerSecond:-.002,oxygenPerSecond:.001,wasteKgPerSecond:.003,tracePerSecond:-.00001});
 assert.match(h,/Patch food: ↓ Falling −2 g\/s/);assert.match(h,/Oxygen: ↑ Rising \+0.1 points\/s/);assert.match(h,/Waste: ↑ Rising \+3 g\/s/);assert.match(h,/Traces: ↓ Falling −0.001 points\/s/);assert.match(h,/not a forecast/);assert.equal(cellularTrendText(null),'');
});
test('new priorities explain free recovery and ongoing sensing without another survey',async()=>{
 const {microbialOriginPanel}=await import('../src/microbial-origin-ui.js');const {v}=fixture();Object.assign(v,{active:true,siteName:'Ice',scale:'Body scale',description:'',allocation:'rest',allocations:[{id:'reserve',name:'Store food'},{id:'rest',name:'Rest and recover'},{id:'sense',name:'Sense'}],foodSource:{name:'Local food',accessibleKg:3},surveyed:true,canSense:false,options:[],rates:{biomassRate:0},storedFoodKg:1,intakeKgPerSecond:.01,access:'sheltered'});
 const h=microbialOriginPanel({},v);assert.match(h,/reduce upkeep to 8%/);assert.match(h,/Trace nearby life/);assert.doesNotMatch(h,/data-action="life-microbe-sense"/);assert.equal((h.match(/data-action="life-microbe-allocation"/g)||[]).length,4);assert.doesNotMatch(h,/undefined|NaN/);
});
test('new supporting tissue copy uses allocation, not legacy automatic-growth percentages',()=>{
 const {v}=fixture();v.stage='habitat';v.cellular.differentiationRequiredKg=.01;v.cellular.differentiatedMassKg=0;const h=cellularOpeningPanel(v);assert.match(h,/transport share plus half the protective share/);assert.doesNotMatch(h,/60% of automatic tissue growth|80% of automatic tissue growth|50% of automatic tissue growth/);
});
