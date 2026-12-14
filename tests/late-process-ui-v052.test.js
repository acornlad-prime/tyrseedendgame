import test from 'node:test';
import assert from 'node:assert/strict';
import {neuralMeldSchematic} from '../src/planetary-invasion-ui.js';
import {planetaryFrontierPanel,biologicalPassageStatus} from '../src/planetary-frontier-ui.js';
test('a connected retained meld without effective paid human support does not claim attention',()=>{
 const base={matureKg:4500,developingKg:0,connected:true,operatingFactor:1,effectiveHumanRetainedEquivalentMinds:0,effectiveGrownEquivalentMinds:100};
 assert.doesNotMatch(neuralMeldSchematic(base),/Its supplied folds contribute/);
 assert.match(neuralMeldSchematic(base),/physical connection alone is not usable neural support/);
 assert.match(neuralMeldSchematic({...base,effectiveHumanRetainedEquivalentMinds:1}),/Its supplied folds contribute/);
 assert.doesNotMatch(neuralMeldSchematic({...base,connected:false,effectiveHumanRetainedEquivalentMinds:1}),/Its supplied folds contribute/);
});
test('front stocks and delayed relocation endpoints are visible without opening comparison',()=>{
 const t={id:'front',name:'Leading body'},v={elapsed:100,theaters:[t,{id:'rear',name:'Rear body'}],frontier:{forms:[],nodes:[{theaterId:'front',mobileTissueKg:10,fixedTissueKg:2,fixedImmatureKg:1,sourceKg:100,availableReserveKg:30,availableFuelKg:4,upkeepFuelKgPerSecond:.01,fixedAnatomy:[],frontier:{status:'active',reason:'Paid work',deadlineAt:160,perfusion:{fromId:'rear',cohorts:[{amountKg:2}],rearPolicy:'retain'}},paths:[]}]}};
 const html=planetaryFrontierPanel(v,t,{expanded:new Set()});assert.match(html,/Local spendable reserve/);assert.match(html,/Rear body → Leading body/);assert.match(html,/expires in 60 native seconds/);assert.match(html,/spending stop, not a completion ETA/);assert.match(html,/cannot use in-flight matter/);
});
test('passage readiness never promises that every cargo or assault can pass',()=>assert.match(biologicalPassageStatus({passageId:'burrow',name:'Burrow'}),/not a cargo or assault guarantee/));
import {planetaryBodyProcess} from '../src/planetary-invasion-ui.js';
import {planetaryIntegrationTrend,planetaryOrganSupportDetail} from '../src/planetary-awakening-ui.js';
test('selected body connects actual source, local roles and aggregate work without invented edible income',()=>{
 const html=planetaryBodyProcess({id:'a',name:'Body A',processingCapacityKgPerSecond:2,processingExplanation:{sampledAt:10,measuredAt:9.75,measuredIntervalSeconds:.25,accountedProcessingWorkKgPerSecond:1,combinedWorkFactor:.5,capacity:{nominalKgPerSecond:4,effectiveRoleMassKg:{feeding:100,freight:10},roleCapsKgPerSecond:{feeding:8,freight:4},limitingRoles:['freight']},orders:{ecological:{enabled:true,remainingKg:50}},note:'Recorded work is not edible reserve income.'}});
 for(const text of ['Body A','ecological matter','local circulation','same work','not edible reserve income','0.25 native seconds'])assert(html.includes(text),text);
});
test('integration displays last measured signed coherence, not a completion promise',()=>{
 for(const [factor,label] of [[1,'Positive'],[.5,'stalled'],[.25,'Negative']])assert.match(planetaryIntegrationTrend({integration:{enabled:true,activeSeconds:10,lastFactor:factor,mode:'parallel',measuredAt:5}}),new RegExp(label));
 assert.match(planetaryIntegrationTrend({integration:{enabled:true,lastFactor:1,mode:'sequential'}}),/0.25 integration units/);
 assert.match(planetaryIntegrationTrend({integration:{enabled:true,lastFactor:.2}}),/not a promise/);
});
test('situated organ details keep dedicated fuel and local reserve distinct',()=>{
 const html=planetaryOrganSupportDetail({theaterId:'a',operating:{physical:.5,attention:.3,connection:1,reason:'Local circulation short'}},{sources:[{id:'a',name:'Coastal body',fuelKg:20,reserveKg:40}],maintenance:{sources:[{theaterId:'a',rateKgPerSecond:2,runwaySeconds:10}]}});
 for(const text of ['Coastal body','50%','30%','separate accounts','10 native seconds','not additive'])assert(html.includes(text),text);
});
import {planetaryHuntAccount} from '../src/planetary-awakening-ui.js';
test('integration bounds and reset factors do not invent measured loss or progress',()=>{
 assert.match(planetaryIntegrationTrend({integration:{enabled:true,activeSeconds:0,lastFactor:0}}),/Held at zero/);
 assert.match(planetaryIntegrationTrend({integration:{enabled:true,activeSeconds:180,requiredSeconds:180,lastFactor:1}}),/target reached/);
 assert.match(planetaryIntegrationTrend({integration:{enabled:true,activeSeconds:0,lastFactor:0}}),/resets the recorded factor/);
});
test('a hunt phase transition cannot relabel the previous step factor as current guidance',()=>{
 const html=planetaryHuntAccount({observed:true,active:{status:'intercepting'},progress:{lastFactor:.5},mobileOrganicKg:10,mobileFuelKg:2,sorties:[],cargo:{},target:{}});
 assert.match(html,/Currently away/);assert.match(html,/just-completed phase/);assert.doesNotMatch(html,/Recorded paid guidance factor/);
});
