import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareFreshUnifiedHostCargo,advanceFreshPath,advanceFreshUnifiedMigratoryPassage,advanceFreshUnifiedResidentLanding,waitFreshUnifiedHostCommissioning,waiveFreshUnifiedRefugeIncome,prepareFreshUnifiedEscort} from '../scripts/helpers/fresh-unified-adapter.mjs';
function fixture(){const t={id:'cinderbelt'},v={id:'vessel-1',body:{location:t.id,biomass:4000,voyage:null},lots:[{sourceId:t.id,amount:4000}]};const calls=[],d={state:{configurations:{hostDeliveries:[]},fleet:{harvestReserves:{}},hungerSwarm:{jobs:[]}},record:{progress:{}},at:()=>t,command:(action,payload)=>{calls.push({action,payload});if(action==='life-hunger-swarm-harvest')d.state.hungerSwarm.jobs.push({id:'fresh-harvest',kind:'harvest',siteId:t.id,status:'building'});return {ok:true};}};return {d,v,calls};}
test('old ordinary cargo is actually unloaded, not relabeled',()=>{const {d,v,calls}=fixture();assert.deepEqual(prepareFreshUnifiedHostCargo(d,v),{working:true});assert.deepEqual(calls,[{action:'fleet-unload',payload:{vesselId:v.id,amount:4000,reserve:0}}]);assert.equal(v.lots[0].harvestedAmount,undefined);});
test('one real finite harvest is requested and its actual job bound',()=>{const {d,v,calls}=fixture();v.body.biomass=0;prepareFreshUnifiedHostCargo(d,v);assert.equal(calls[0].action,'life-hunger-swarm-harvest');assert.equal(d.record.progress.hostCargoPreparation.jobId,'fresh-harvest');prepareFreshUnifiedHostCargo(d,v);assert.equal(calls.length,1);});
test('completed but spent harvest blocks rather than repeats',()=>{const {d,v,calls}=fixture();v.body.biomass=0;d.record.progress.hostCargoPreparation={jobId:'spent'};d.state.hungerSwarm.jobs=[{id:'spent',status:'complete'}];assert.match(prepareFreshUnifiedHostCargo(d,v).blocked,/certified biomass/);assert.equal(calls.length,0);});
test('certified shore lots trigger ordinary paid load',()=>{const {d,v,calls}=fixture();v.body.biomass=0;d.state.fleet.harvestReserves.cinderbelt={lots:[{sourceId:'cinderbelt',amount:1200}]};prepareFreshUnifiedHostCargo(d,v);assert.deepEqual(calls,[{action:'fleet-load',payload:{vesselId:v.id,amount:4000,reserve:500}}]);});
test('front certified cargo is preserved while topping up',()=>{const {d,v,calls}=fixture();v.body.biomass=1500;v.lots=[{sourceId:'cinderbelt',amount:1500,harvestedAmount:1500}];prepareFreshUnifiedHostCargo(d,v);assert.deepEqual(calls,[{action:'fleet-load',payload:{vesselId:v.id,amount:2500,reserve:500}}]);v.body.biomass=4000;assert.equal(prepareFreshUnifiedHostCargo(d,v),null);});
test('actual delivered proof prevents another harvest after returning',()=>{const {d,v,calls}=fixture();d.state.configurations.hostDeliveries=[{sourceId:'cinderbelt',targetId:'lunar_refuge',amount:300}];assert.equal(prepareFreshUnifiedHostCargo(d,v),null);assert.equal(calls.length,0);});
test('voyaging or off-source ships are not manipulated',()=>{const {d,v,calls}=fixture();v.body.voyage={to:'lunar_refuge'};assert.equal(prepareFreshUnifiedHostCargo(d,v),null);v.body.voyage=null;v.body.location='lunar_refuge';assert.equal(prepareFreshUnifiedHostCargo(d,v),null);assert.equal(calls.length,0);});

test('paused completed resolution advances final visits without elapsed time',()=>{
 const calls=[],a={siteIds:['cinderbelt','lunar_refuge'],visited:[],choice:null,finished:false};
 const d={row:{ending:'separate',strategy:'migratory',government:'unified'},state:{elapsed:25000,paused:true,ending:{kind:'inheritance'},late:{outcome:{resolution:'separate'}},experienceFinales:{resolution:{status:'completed'},aftermath:a}},record:{progress:{lastThink:25000}},command:(action,payload)=>{calls.push({action,payload});if(action==='life-finale-visit')a.visited.push(payload.siteId);if(action==='life-finale-personal')a.choice=payload.choice;if(action==='life-finale-end')a.finished=true;return{ok:true};},milestone:()=>{}};
 for(let i=0;i<4;i++)advanceFreshPath(d);
 assert.deepEqual(calls.map(c=>c.action),['life-finale-visit','life-finale-visit','life-finale-personal','life-finale-end']);
 assert.equal(d.state.elapsed,25000);assert.equal(d.state.paused,true);assert.equal(advanceFreshPath(d).completed,true);
});

test('passenger journey binds only the genuinely loaded and escorted Separate passage',()=>{
 const calls=[],r={kind:'separate',status:'active',sourceId:'lunar_refuge',targetId:'cinderbelt',vesselId:'vessel-1',receipts:[]},v={id:'vessel-1',body:{location:'lunar_refuge',voyage:null}};
 const d={row:{strategy:'migratory',id:'migratory-unified'},state:{experienceFinales:{resolution:r},fleet:{vessels:[v]},hungerPaths:{journeys:[]}},command:(action,payload)=>{calls.push({action,payload});return{ok:true};}};
 assert.equal(advanceFreshUnifiedMigratoryPassage(d),null);
 r.receipts=[{step:'load',finished:true},{step:'escort'}];advanceFreshUnifiedMigratoryPassage(d);
 assert.deepEqual(calls[0],{action:'life-path-open',payload:{pairId:'migratory-unified',siteId:'lunar_refuge'}});
 d.state.hungerPaths.journeys.push({id:'path-1',pairId:'migratory-unified',siteId:'lunar_refuge'});advanceFreshUnifiedMigratoryPassage(d);
 assert.deepEqual(calls[1],{action:'life-path-choose',payload:{id:'path-1',choice:'voyage:vessel-1:cinderbelt'}});
 v.body.voyage={};assert.equal(advanceFreshUnifiedMigratoryPassage(d),null);assert.equal(calls.length,2);
});

test('actual passenger landing waits for paid habitat instead of inventing support',()=>{
 const calls=[],r={kind:'separate',status:'active',targetId:'cinderbelt',vesselId:'vessel-1',delivered:600};
 const d={row:{strategy:'migratory'},record:{progress:{}},state:{experienceFinales:{resolution:r},fleet:{vessels:[{id:'vessel-1',body:{location:'cinderbelt',passengers:30000,voyage:null}}]}},at:()=>({id:'cinderbelt'}),ensure:(...args)=>{calls.push(args);return false;},command:()=>{throw Error('No premature landing');}};
 assert.deepEqual(advanceFreshUnifiedResidentLanding(d),{working:true});assert.deepEqual(calls,[['canopy_organ',1,'cinderbelt']]);assert.equal(d.record.progress.residentLanding,undefined);
});

test('real Host cargo allows only the native commissioning observation wait',()=>{
 const q={siteId:'lunar_refuge',reason:'Observe this body for 240 more seconds without hand-feeding or imported material.',progress:0,produced:0};
 const d={state:{elapsed:20000,configurations:{hostDeliveries:[{sourceId:'cinderbelt',targetId:'lunar_refuge',amount:837}]}},record:{progress:{endingDriver:{refugeId:'lunar_refuge'}}},view:()=>({late:{commissioning:q},configurations:{host:{qualified:false}}})};
 assert.deepEqual(waitFreshUnifiedHostCommissioning(d),{working:true});assert.equal(d.record.progress.hostCommissioningWait.progress,0);
 q.reason='Operating without imported material is required.';assert.equal(waitFreshUnifiedHostCommissioning(d),null);
 q.reason='Produce 20 more net local biomass.';assert.deepEqual(waitFreshUnifiedHostCommissioning(d),{working:true});
 d.state.configurations.hostDeliveries=[];assert.equal(waitFreshUnifiedHostCommissioning(d),null);
});

test('refuge income waiver uses only the exact active native access agreement and never repeats',()=>{
 const calls=[],a={id:'agreement-7',kind:'access',status:'active',participants:['player','directorate'],siteIds:['orbital','lunar_refuge'],terms:{paymentRate:.15}};
 const d={record:{progress:{endingDriver:{refugeId:'lunar_refuge'}}},state:{governance:{agreements:[a]}},at:()=>({owned:true}),command:(action,payload)=>{calls.push({action,payload});return{ok:true};}};
 assert.deepEqual(waiveFreshUnifiedRefugeIncome(d),{working:true});assert.deepEqual(calls,[{action:'agreement-waive-payment',payload:{id:'agreement-7'}}]);assert.equal(a.terms.paymentRate,.15,'adapter does not edit native terms');
 a.terms.paymentRate=0;assert.equal(waiveFreshUnifiedRefugeIncome(d),null);a.terms.paymentRate=.15;a.siteIds=['orbital'];assert.equal(waiveFreshUnifiedRefugeIncome(d),null);assert.equal(calls.length,1);
});

test('required Separate escort is paid before the source provision load',()=>{
 const calls=[],d={record:{progress:{endingDriver:{resolution:'separate',refugeId:'lunar_refuge'}}},state:{experienceFinales:{resolution:null},fleet:{vessels:[{id:'vessel-1',ownerId:'player',body:{built:true,location:'lunar_refuge',voyage:null}}]},forces:{groups:[]}},at:()=>({id:'lunar_refuge',owned:true,organs:{nursery:1}}),pending:()=>false,command:(action,payload)=>{calls.push({action,payload});return{ok:true};}};
 assert.deepEqual(prepareFreshUnifiedEscort(d),{working:true});assert.deepEqual(calls,[{action:'creature',payload:{id:'warden',siteId:'lunar_refuge'}}]);d.pending=()=>true;assert.equal(prepareFreshUnifiedEscort(d),null);
});

test('observed structural granary deficit uses explicit waiver then reopens actual funded offer',async()=>{
 const {repairFreshUnifiedGranaryFinance}=await import('../scripts/helpers/fresh-unified-adapter.mjs');
 const calls=[],a={id:'actual-city-access',kind:'access',status:'active',participants:['player','cities'],terms:{paymentRate:.15}};
 const d={record:{progress:{},blockers:{fiscal:{message:'The civic owner earns 1.905 but needs 1.950. Renegotiate'}}},state:{elapsed:100,regionalDevelopment:{projects:[]},governance:{agreements:[a]},campaign:{factions:{cities:{biomass:2300}}}},at:()=>({biomass:3060}),command:(action,payload)=>{calls.push({action,payload});return{ok:true};}};
 repairFreshUnifiedGranaryFinance(d);assert.deepEqual(calls[0],{action:'agreement-waive-payment',payload:{id:a.id}});assert.equal(a.terms.paymentRate,.15,'no native state edits');
 a.terms.paymentRate=0;repairFreshUnifiedGranaryFinance(d);assert.deepEqual(calls[1],{action:'life-story-open',payload:{id:'granary'}});repairFreshUnifiedGranaryFinance(d);assert.equal(calls.length,2);
});
