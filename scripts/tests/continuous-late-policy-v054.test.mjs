import test from 'node:test';
import assert from 'node:assert/strict';
import {continuousLateDecision as decide} from '../helpers/continuous-late-policy-v054.mjs';
const state=()=>({campaign:{act:3},projects:[],sites:[],hungerDomains:{jobs:[]}});
const offer=(action,id,extra={})=>({action,payload:{id,siteId:'actual-root'},available:true,...extra});
const view=actions=>({devouringCampaign:{actionGroups:[{id:'prepare',actions}]}});
test('does not mutate actual inputs and skips duplicate paid projects',()=>{
 const s=state();s.projects=[{kind:'research',target:'continental'}];
 const v=view([offer('research','continental'),offer('research','modular_bodies')]);const before=structuredClone({s,v});
 assert.equal(decide(s,v).payload.id,'modular_bodies');assert.deepEqual({s,v},before);
});
test('unavailable offers never become actions; unknown blockers stop',()=>{
 const v=view([offer('research','continental',{disabledReason:'Actual attention shortage'})]);
 const d=decide(state(),v);assert.equal(d.milestone,'late-current-constraints-review');assert.equal(d.constraints.offers[0].reason,'Actual attention shortage');
});
test('main ending is distinguished and no ended life is resumed',()=>{
 assert.equal(decide({...state(),ending:{kind:'planetary-organism'}},{}).milestone,'primary-planetary-organism-ending');
 assert.equal(decide({...state(),ending:{kind:'planetary-devouring'}},{}).milestone,'native-ending-not-primary');
});
test('imports use only actual completed front ID and native theater, current quote',()=>{
 const s=state();s.campaign.act=4;s.hungerDomains.jobs=[{id:'actual-job',status:'completed',effective:true,frontCapital:12345,remoteFuel:4321}];
 const v={planetaryInvasion:{active:true,proof:{body:{nodes:[]}},fronts:[{id:'actual-job',theaterIds:['actual-theater']}]}},seen=[];
 const d=decide(s,v,{quote:(_s,a,p)=>{seen.push({a,p});return {ok:a==='planetary-metabolism-import-front'};}});
 assert.equal(d.action,'planetary-metabolism-import-front');assert.deepEqual(d.payload,{jobId:'actual-job',theaterId:'actual-theater',capitalKg:12345,fuelKg:4321,profile:'balanced'});assert.equal(d.desktop,true);
 assert(!seen.some(x=>x.a==='planetary-invasion-launch'));
});
test('paid body review cannot be bypassed by generic planetary readiness',()=>{
 const d=decide(state(),{planetaryInvasion:{active:true,finale:{ready:true},proof:{body:{nodes:[{theaterId:'actual'}]}}}},{quote:()=>({ok:false,reason:'Actual first hunt incomplete'})});
 assert.equal(d.milestone,'planetary-native-body-review');assert.equal(d.action,undefined);
});
test('required planetary roles use current genetic evidence quotes, not biomass alone',()=>{
 const s=state(),v={hiveMutations:{nodes:[{id:'jaws',learned:false,quote:{kind:'learn',id:'jaws',siteId:'actual-root',reason:'Obtain accessible animal sources first.'}},{id:'crawler',learned:false,quote:{kind:'learn',id:'crawler',siteId:'actual-root',reason:''}}]}};
 const before=structuredClone({s,v}),d=decide(s,v);
 assert.deepEqual(d.payload,{kind:'learn',id:'crawler',siteId:'actual-root'});assert.deepEqual({s,v},before);
 v.hiveMutations.nodes[1].job={progress:0};assert.equal(decide(s,v).action,undefined);
});
test('completed retained front does not trigger a second tract loop',()=>{
 const s=state();s.campaign.act=4;s.hungerDomains.jobs=[{id:'actual',status:'completed',frontCapital:1}];
 const d=decide(s,{devouringCampaign:{actionGroups:[{id:'continental',actions:[{action:'life-hunger-domain-start',available:true,payload:{mode:'convert'}}]}]}});
 assert.equal(d.milestone,'late-current-constraints-review');
});
test('terminal command retains the explicit confirmation required by native UI/action',()=>{
 const d=decide(state(),{planetaryInvasion:{active:true}},{quote:()=>({ok:true})});
 assert.equal(d.action,'planetary-awakening-finish');assert.deepEqual(d.payload,{confirm:true});assert.equal(d.desktop,true);
});

test('marsh funding remains paid local work and never assumes delivery or repeats a lot',async()=>{
 const {continuousLateMarshFunding:fund}=await import('../helpers/continuous-late-policy-v054.mjs');
 const s={...state(),sites:[{id:'hollow',owned:true,core:true,feedstock:0,biomass:100,reserve:120},{id:'marsh',owned:true,discovered:true,health:1,feedstock:3600,organs:{cortex:0}}],hungerSwarm:{jobs:[]}};
 const v=view([offer('research','continental',{cost:600,disabledReason:'Needs actual600kg at home'})]);
 const opts={readSiteView:()=>({siteRates:{marsh:{maintenanceFactor:1,supply:11,demand:3}},organs:[{id:'cortex',energy:1.2,disabledReason:''}],hungerSwarm:{options:[{kind:'harvest',energy:3,stock:1800,disabledReason:''}]}})};
 const before=structuredClone(s);assert.deepEqual(fund(s,v,opts).payload,{siteId:'marsh',id:'cortex'});assert.deepEqual(s,before);
 s.sites[1].organs.cortex=1;assert.equal(fund(s,v,opts).action,'life-hunger-swarm-harvest');
 s.hungerSwarm.jobs.push({siteId:'marsh',kind:'harvest',status:'completed'});assert.equal(fund(s,v,opts),null);
 s.hungerSwarm.jobs=[];s.sites[0].biomass=720;assert.equal(fund(s,v,opts),null);
});
test('cartography station requests real freight before local paid sensing',async()=>{
 const {continuousLateCartographyStation:station}=await import('../helpers/continuous-late-policy-v054.mjs');
 const s={...state(),discoveries:[],sites:[{id:'ridge',owned:true,discovered:true,health:1,biomass:0,organs:{}}]},v={discoveries:[{id:'cartography',routes:[{id:'study-field',available:false,candidateSites:[{id:'ridge'}]}]}]};
 const local={organs:[{id:'senses',cost:25,disabledReason:'Needs25kg'}],devouringCampaign:{sourceId:'ridge'},logisticsLinks:[{ids:['quarry','ridge'],capacity:.8}]},opts={readSiteView:()=>local};
 assert.deepEqual(station(s,v,opts).payload,{siteId:'ridge'});s.sites[0].importPriority=true;assert.equal(station(s,v,opts),null);
 local.organs[0].disabledReason='';assert.deepEqual(station(s,v,opts).payload,{siteId:'ridge',id:'senses'});
 s.sites[0].organs.senses=1;assert.equal(station(s,v,opts),null);
});
test('measured research power deficit buys only one additional quoted home collector',async()=>{
 const {continuousLateWorkPower:power}=await import('../helpers/continuous-late-policy-v054.mjs');const s={...state(),selectedSite:'hollow',sites:[{id:'hollow',owned:true,core:true,organs:{collector:1}}],projects:[{kind:'research',siteId:'hollow'}]},v={siteRates:{hollow:{demand:16.4,supply:13,maintenance:10.2,serviceDemand:.2}},organs:[{id:'collector',disabledReason:''}]};
 assert.equal(power(s,v).action,'build');s.sites[0].organs.collector=2;assert.equal(power(s,v),null);
});
test('gateway receiving target is not a grant and lowers before a native dispatch quote',async()=>{
 const {continuousLateRidgePackage:pack}=await import('../helpers/continuous-late-policy-v054.mjs');
 const s={...state(),sites:[{id:'ridge',owned:true,discovered:true,health:1,biomass:120,reserve:120,importPriority:true,organs:{}}]},r={devouringCampaign:{sourceId:'ridge'},hungerDomains:{domains:[{id:'antarctica',offers:[{id:'convert',sizeOffers:[{targetArea:.001,cost:366,fieldSupportEstimate:14}]}]}]},organs:[{id:'collector',cost:28,disabledReason:''}],hungerMarine:{structures:[],offers:[{id:'osmotic-skin',cost:45,disabledReason:''},{id:'swimming-nursery',cost:140,disabledReason:'Needs skin'}]}};
 const before=structuredClone(s);assert.deepEqual(pack(s,r).payload,{siteId:'ridge',value:1000});assert.deepEqual(s,before);
 s.sites[0].reserve=1000;assert.deepEqual(pack(s,r).payload,{siteId:'ridge',id:'collector'});
 s.sites[0].biomass=800;s.sites[0].organs.collector=1;r.hungerMarine.structures=[{siteId:'ridge',kind:'osmotic-skin',status:'active'},{siteId:'ridge',kind:'swimming-nursery',status:'active'}];r.forces={groups:[{id:'g3',player:true,formId:'warden',location:{kind:'site',siteId:'ridge'},readiness:1}]};assert.deepEqual(pack(s,r).payload,{siteId:'ridge',value:120});
});
test('first gateway never draws a second Warden while the chosen one travels',async()=>{
 const {continuousLateRidgePackage:pack}=await import('../helpers/continuous-late-policy-v054.mjs');const s={...state(),sites:[{id:'ridge',owned:true,discovered:true,health:1,biomass:800,reserve:1000,importPriority:true,organs:{collector:1}}]},r={devouringCampaign:{sourceId:'ridge'},hungerDomains:{domains:[{id:'antarctica',offers:[{id:'convert',sizeOffers:[{targetArea:.001,cost:366,fieldSupportEstimate:14}]}]}]},hungerMarine:{structures:[{siteId:'ridge',kind:'osmotic-skin',status:'active'},{siteId:'ridge',kind:'swimming-nursery',status:'active'}]},forces:{groups:[{id:'g3',player:true,formId:'warden',location:{kind:'travel'}},{id:'g4',player:true,formId:'warden',location:{kind:'site',siteId:'hollow'},destinations:[{id:'quarry',disabledReason:''}]}]}};
 assert.equal(pack(s,r).wait,true);assert.equal(pack(s,r).action,undefined);
 r.forces.groups[0].location={kind:'site',siteId:'ridge'};r.forces.groups[0].readiness=1;assert.equal(pack(s,r).action,'reserve');
});
test('legally transferable tiny front is not blindly promoted as a viable first assault',()=>{
 const s={...state(),hungerDomains:{jobs:[{id:'actual-tiny',status:'completed',effective:true,frontCapital:389,remoteFuel:80}]}},v={planetaryInvasion:{visible:true,active:false,beginReason:null}};
 assert.equal(decide(s,v,{quote:()=>({ok:true})}).milestone,'continental-founder-growth-review');
 s.hungerDomains.jobs[0].frontCapital=6100;assert.equal(decide(s,v,{quote:()=>({ok:true})}).action,'planetary-invasion-begin');
});
test('after planetary knowledge generic selected-root nursery is not purchased',()=>{
 const s={...state(),discoveries:['planetary_metabolism']},v=view([offer('build','nursery')]);assert.equal(decide(s,v).action,undefined);
});
test('active real expansion waits before founder viability review',()=>{
 const s={...state(),hungerDomains:{jobs:[{id:'starter',status:'completed',effective:true,frontCapital:389,remoteFuel:80},{id:'expansion',status:'working',effective:true,frontCapital:1000,remoteFuel:200}]}},v={planetaryInvasion:{visible:true,active:false,beginReason:null}};
 assert.equal(decide(s,v).wait,true);
});
