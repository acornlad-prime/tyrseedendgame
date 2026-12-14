import test from 'node:test';
import assert from 'node:assert/strict';
import {biologicalPassagePicker,biologicalPassageStatus,syncBiologicalRouteForms} from '../src/planetary-frontier-ui.js';
import {planetaryInvasionFormPayload} from '../src/planetary-invasion-ui.js';
const row=(id,toId)=>({id,fromId:'source',toId,passageId:'burrow',name:'Paid burrow',operational:true,exposure:{entranceObserved:false,interior:'unknown'}});
test('physical passage control names actual link, target and observed uncertainty',()=>{
 const html=biologicalPassagePicker([row('one','a'),row('two','b')],'source',{targetId:'a'});
 assert.match(html,/value="one"/);assert.doesNotMatch(html,/value="two"/);assert.match(html,/Ordinary geographic approach/);assert.match(html,/data-biological-destination="a"/);
 const status=biologicalPassageStatus(row('one','a'));assert.match(status,/not recorded as observed/);assert.match(status,/Enemy knowledge/);assert.match(status,/interior not mapped/);assert.doesNotMatch(status,/guaranteed|invulnerable/);
});
test('changed destination clears incompatible passage without selecting another',()=>{
 const a={value:'one',dataset:{biologicalDestination:'a'},disabled:false},b={value:'two',dataset:{biologicalDestination:'b'},disabled:false},empty={value:'',dataset:{},disabled:false};
 const form={dataset:{invasionBase:'{}'},querySelector:()=>({value:'b'})};const select={value:'one',options:[empty,a,b],selectedOptions:[a],closest:()=>form};
 syncBiologicalRouteForms({querySelectorAll:()=>[select]});assert.equal(a.disabled,true);assert.equal(b.disabled,false);assert.equal(select.value,'');
});
function draft(action,base,fields){const form={dataset:{invasionForm:action,invasionBase:JSON.stringify(base),invasionFormId:'front'},querySelectorAll:()=>fields.map(([key,value,type='text'])=>({dataset:{invasionField:key},value,type}))};return planetaryInvasionFormPayload({closest:()=>form});}
test('frontier goal fields submit exact nested native parameters, not UI-only aliases',()=>{
 const d=draft('planetary-frontier-start',{theaterId:'source',confirm:true},[['goalKind','watershed'],['goalId','source'],['goalAmountKg','10000','number'],['sourceKgCap','20000','number']]);
 assert.deepEqual(d.payload,{theaterId:'source',confirm:true,goal:{kind:'watershed',id:'source',amount:10000},sourceKgCap:20000});
});
test('continuous relocation submits selected actual path, never an invented destination credit',()=>{
 const d=draft('planetary-frontier-relocate',{theaterId:'front',confirm:true},[['perfusionPath','["one","two"]'],['fromId','rear'],['amountKg','100','number']]);
 assert.deepEqual(d.payload.path,['one','two']);assert.equal(d.payload.amountKg,100);assert.equal(d.payload.perfusionPath,undefined);
 assert.throws(()=>draft('planetary-frontier-relocate',{},[['perfusionPath','not-json']]));
});

import {planetaryFrontierPanel,biologicalFrontierQuotePanel} from '../src/planetary-frontier-ui.js';
test('one selected front shows native ownership and goal-specific controls without global inventory claims',()=>{
 const t={id:'source',name:'Local source'};const v={roles:[{id:'feeding',name:'Feeding'}],frontier:{forms:{thin:{name:'Thin membrane'},thick:{name:'Thick membrane'}},nodes:[{theaterId:'source',mobileTissueKg:1000,fixedTissueKg:100,fixedImmatureKg:50,sourceKg:2000,availableReserveKg:500,availableFuelKg:100,upkeepFuelKgPerSecond:1,frontier:null,fixedAnatomy:[],paths:[],positionTargets:[{id:'known',name:'Known shore',controlled:false}],connectionTargets:[{id:'link',name:'Living neighbor',capitalKg:10}],suggestion:{sourceKgCap:1000,tissueKgCap:550,fuelKgCap:10,deadlineSeconds:600,reserveFloorKg:20,goalAmount:.01}}]}};
 const html=planetaryFrontierPanel(v,t);assert.match(html,/Mobile mature anatomy/);assert.match(html,/Fixed living anatomy/);assert.match(html,/not secured/);assert.match(html,/value="thin"/);assert.match(html,/value="thick"/);assert.match(html,/Source area to absorb and hold, km²/);assert.match(html,/useful mature artery tissue target/i);assert.match(html,/data-invasion-field="anatomyTarget"/);assert.doesNotMatch(html,/frontier-relocate/);assert.match(html,/not the whole organism/);
 assert.equal(planetaryFrontierPanel(v,{id:'elsewhere'}),'');
});
test('watershed quote describes area rather than inventing kilograms or zero-work completion',()=>{
 const html=biologicalFrontierQuotePanel({ok:true,goal:{kind:'watershed',amount:2},amountKg:0,maturationSeconds:120,workKg:0,sourceKgCap:100,tissueKgCap:55,fuelKgCap:1,reserveFloorKg:10},'planetary-frontier-start');
 assert.match(html,/2 km²/);assert.doesNotMatch(html,/0 kg paid work/);assert.doesNotMatch(html,/guaranteed|instant completion/);
});
test('fixed placement and perfusion route selectors submit exact native target identities',()=>{
 const a=draft('planetary-frontier-build',{theaterId:'front'},[['anatomyTarget','{"targetKind":"link","targetId":"real-link"}'],['kind','fold'],['amountKg','1000','number']]);
 assert.deepEqual(a.payload,{theaterId:'front',targetKind:'link',targetId:'real-link',kind:'fold',amountKg:1000});
 const b=draft('planetary-frontier-relocate',{theaterId:'front'},[['perfusionRoute','{"fromId":"rear","path":["real-link"]}']]);assert.equal(b.payload.fromId,'rear');assert.deepEqual(b.payload.path,['real-link']);assert.equal(b.payload.perfusionRoute,undefined);
});

test('passage construction preserves its real receiving endpoint and morphology',()=>{
 const q=draft('planetary-metabolism-link',{fromId:'source'},[['passageChoice','{"toId":"neighbor","passageId":"burrow"}'],['capitalKg','1000','number']]);
 assert.deepEqual(q.payload,{fromId:'source',toId:'neighbor',passageId:'burrow',capitalKg:1000});
});

test('perfusion native suggestion follows selected path while explicit overrides remain exact',()=>{
 const route=JSON.stringify({fromId:'rear',path:['paid'],role:'assault',amountKg:250,leaveKg:500});
 const suggested=draft('planetary-frontier-relocate',{theaterId:'front'},[['perfusionRoute',route],['perfusionAllocation','suggested'],['role','feeding'],['amountKg','999','number'],['leaveKg','1','number']]);
 assert.equal(suggested.payload.role,'assault');assert.equal(suggested.payload.amountKg,250);assert.equal(suggested.payload.leaveKg,500);assert.equal(suggested.payload.perfusionAllocation,undefined);
 const exact=draft('planetary-frontier-relocate',{theaterId:'front'},[['perfusionRoute',route],['perfusionAllocation','exact'],['role','feeding'],['amountKg','100','number'],['leaveKg','50','number']]);assert.equal(exact.payload.role,'feeding');assert.equal(exact.payload.amountKg,100);assert.equal(exact.payload.leaveKg,50);
});

test('timed fixed reclamation describes eventual return and exposes hold resume cancel',()=>{
 const q=biologicalFrontierQuotePanel({ok:true,kind:'reclaim',amountKg:1000,returnedKg:550,minimumSeconds:300},'planetary-frontier-reclaim');assert.match(q,/timed reclamation/);assert.match(q,/not immediately/);assert.match(q,/300 native seconds/);assert.doesNotMatch(q,/bounded partial action/);
 const node={theaterId:'front',fixedAnatomy:[],paths:[],frontier:null,fixedReclaim:{status:'working',initialKg:1000,remainingKg:900,processedKg:100,lostKg:0,fuelSpentKg:1},sourceAccessReason:'Restore actual secured ground.'};const v={roles:[],frontier:{forms:{},nodes:[node]}};
 const html=planetaryFrontierPanel(v,{id:'front',name:'Front'});assert.match(html,/planetary-frontier-reclaim-hold/);assert.match(html,/planetary-frontier-reclaim-cancel/);assert.match(html,/Restore actual secured ground/);node.fixedReclaim.status='held';assert.match(planetaryFrontierPanel(v,{id:'front'}),/planetary-frontier-reclaim-resume/);
});

import {biologicalBattlefieldBuildChoices} from '../src/planetary-frontier-ui.js';
import {fixture as authoredWarFixture,seed as seedAuthoredBody} from './fixtures/planetary-war-v047/authored.js';
import {planetaryFrontierQuote} from '../src/planetary-metabolism.js';
import {recordPlanetaryWarObservation,planetaryWarTick,planetaryHumanOperation,planetaryWarObservedTransitTargets} from '../src/planetary-war.js';
test('actual witnessed departure produces an adhesive UI payload accepted by native quote',()=>{
 const s=authoredWarFixture(),id='sa_southern',to='sa_amazon';seedAuthoredBody(s);recordPlanetaryWarObservation(s,{theaterId:id,kind:'attack',sourceId:'authored-ui-observation',swarmMassKg:1e6});s.elapsed+=.25;planetaryWarTick(s,.25,{});
 const formation=s.planetaryWar.formations.find(f=>f.theaterId===id);assert(formation);const move=planetaryHumanOperation(s,formation.id,'evacuate',{targetTheaterId:to,people:100},{});assert(move.ok,move.reason);
 const t={id,name:'Southern front',neighborIds:[to],observedTransitTargets:planetaryWarObservedTransitTargets(s,id)},choices=biologicalBattlefieldBuildChoices(t,{connectionTargets:[]});
 const adhesive=choices.find(c=>c.kind==='adhesive');assert.equal(adhesive.targets.length,1);const payload=draft('planetary-frontier-build',{theaterId:id,kind:adhesive.kind,confirm:true},[['anatomyTarget',adhesive.targets[0].id],['amountKg','10000','number']]).payload;
 assert.equal(payload.targetId,to);assert.equal(payload.targetKind,'theater');const q=planetaryFrontierQuote(s,'planetary-frontier-build',payload,{});assert(q.ok,q.reason);
 delete formation.playerObservedDepartureAt;t.observedTransitTargets=planetaryWarObservedTransitTargets(s,id);assert.equal(biologicalBattlefieldBuildChoices(t,{connectionTargets:[]}).find(c=>c.kind==='adhesive').targets.length,0);
 assert(choices.find(c=>c.kind==='contractile').targets.every(x=>JSON.parse(x.id).targetId===id));
});
test('reclamation preview preserves the real protection of surviving unprocessed anatomy',()=>{
 const html=biologicalFrontierQuotePanel({ok:true,kind:'reclaim',amountKg:100,returnedKg:55,minimumSeconds:10},'planetary-frontier-reclaim');assert.match(html,/remains exposed and protective/);assert.match(html,/reserved against another reclamation or relocation/);assert.doesNotMatch(html,/stops protecting|unavailable to both protection/);
});

test('rear policy is explicit and whole-body native suggestion does not overwrite withdrawal choice',()=>{
 const route=JSON.stringify({fromId:'rear',path:['paid'],role:'all',amountKg:250,leaveKg:500});
 const d=draft('planetary-frontier-relocate',{theaterId:'front'},[['perfusionRoute',route],['perfusionAllocation','suggested'],['rearPolicy','withdraw'],['role','feeding'],['amountKg','1','number'],['leaveKg','1','number']]);
 assert.equal(d.payload.role,'all');assert.equal(d.payload.rearPolicy,'withdraw');assert.equal(d.payload.amountKg,250);assert.equal(d.payload.leaveKg,500);
 const q=biologicalFrontierQuotePanel({ok:true,kind:'relocate',role:'all',rearPolicy:'withdraw',amountKg:250,leaveKg:500,path:['paid'],reserveYieldKg:137.5,netResorptionFuelKg:60,wasteKg:12.5,resorptionWorkKg:5000,minimumTransitSeconds:30,departureKgCap:750,departureFuelCap:100,rearReserveLeftKg:25},'planetary-frontier-relocate');
 assert.match(q,/proportionally across the rear mobile body/);assert.match(q,/blocked final departure is not completed withdrawal/);assert.match(q,/resident people are not moved/);assert.match(q,/Historical secured-area records remain/);assert.match(q,/without surviving local tissue/);assert.match(q,/excluding shared loading queues/);
});
test('rear withdrawal status distinguishes blocked support from actual arrival',()=>{
 const node={theaterId:'front',fixedAnatomy:[],paths:[],frontier:{status:'active',perfusion:{rearPolicy:'withdraw',retreatState:'blocked',cohorts:[]}}},v={roles:[],frontier:{forms:{},nodes:[node]}};
 const blocked=planetaryFrontierPanel(v,{id:'front',name:'Front'});assert.match(blocked,/Final rear withdrawal: blocked/);assert.match(blocked,/Not complete: surviving support remains/);
 node.frontier.perfusion.retreatState='withdrawn';const arrived=planetaryFrontierPanel(v,{id:'front'});assert.match(arrived,/surviving mobile support has actually arrived/);assert.match(arrived,/Historical secured-area records remain, but no rear occupation/);
});

test('closed living-front controls defer markup while status stays current; opening uses fresh values',()=>{
 const t={id:'front',name:'Front'},node={theaterId:'front',mobileTissueKg:1000,sourceKg:2000,fixedAnatomy:[],positionTargets:[],connectionTargets:[],paths:[{fromId:'rear',path:['link'],name:'Rear',role:'all',amountKg:100,leaveKg:500}],availableReserveKg:1000,frontier:{status:'active',reason:'The actual current reason'},suggestion:{sourceKgCap:1000,tissueKgCap:550,fuelKgCap:10,deadlineSeconds:600,reserveFloorKg:20,goalAmount:.01}},v={roles:[],frontier:{forms:{thin:{name:'Thin membrane'},thick:{name:'Thick membrane'}},nodes:[node]}},expanded=new Set();
 const closed=planetaryFrontierPanel(v,t,{expanded});assert.match(closed,/The actual current reason/);assert.match(closed,/data-lazy-disclosure="frontier-watershed-front"/);assert.match(closed,/data-lazy-disclosure="frontier-anatomy-front"/);assert.match(closed,/data-lazy-disclosure="frontier-perfusion-front"/);assert.doesNotMatch(closed,/data-invasion-field="goalAmountKg"|data-invasion-field="perfusionRoute"|data-invasion-field="anatomyTarget"/);
 expanded.add('frontier-watershed-front');node.suggestion.goalAmount=7;const opened=planetaryFrontierPanel(v,t,{expanded});assert.match(opened,/data-invasion-field="goalAmountKg" value="7"/);assert.doesNotMatch(opened,/data-invasion-field="perfusionRoute"/);
 expanded.add('frontier-anatomy-front');const anatomy=planetaryFrontierPanel(v,t,{expanded});assert.match(anatomy,/data-lazy-disclosure="fixed-build-fold-front"/);assert.doesNotMatch(anatomy,/data-invasion-field="anatomyTarget"/);
 expanded.add('fixed-build-fold-front');expanded.add('frontier-perfusion-front');const all=planetaryFrontierPanel(v,t,{expanded});assert.match(all,/data-invasion-form-id="frontier-build-fold-front"/);assert.match(all,/data-invasion-field="perfusionRoute"/);
 expanded.clear();assert.doesNotMatch(planetaryFrontierPanel(v,t,{expanded}),/data-invasion-field="goalAmountKg"/);assert.match(planetaryFrontierPanel(v,t),/data-invasion-field="goalAmountKg"/,'pure callers remain eager');
});

import {planetaryIntakeQuotePreview,planetaryRouteQuotePreview} from '../src/planetary-invasion-ui.js';
test('artery construction route length never becomes an invented zero-second cargo journey',()=>{
 const html=planetaryRouteQuotePreview({distanceKm:4794},'planetary-metabolism-link');assert.match(html,/4,794 km/);assert.match(html,/Cargo loading and travel are separate orders/);assert.doesNotMatch(html,/0 native seconds/);
 assert.match(planetaryRouteQuotePreview({distanceKm:50,travelSeconds:12},'planetary-assault'),/12 native seconds/);assert.match(planetaryRouteQuotePreview({distanceKm:0,travelSeconds:0},'planetary-assault'),/0 native seconds/);assert.doesNotMatch(planetaryRouteQuotePreview({distanceKm:50},'planetary-assault'),/0 native seconds/);
});
test('prepared intake quote uses structured material nouns and formatted physical amounts',()=>{
 const v={awakening:{geography:{gateways:[{id:'metropolis',service:{stock:{material:'mineralKg',preparation:'Previously separated material.',purpose:'Structural support, not food.'}}}]}}};
 const html=planetaryIntakeQuotePreview({gatewayId:'metropolis',replacementKg:150000,fuelKg:1800,intakeKg:1000,maturationSeconds:300},v);assert.match(html,/structural minerals/);assert.match(html,/biological development/);assert.match(html,/Structural support, not food/);assert.doesNotMatch(html,/mineralKg|150000kg|and300native/);
 assert.match(planetaryIntakeQuotePreview({intakeKg:0},{}),/Hold further biological intake/);
});
