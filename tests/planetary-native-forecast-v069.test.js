import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryCognitionCommitmentForecast as forecast,planetaryCognitionAttention,planetaryCognitionView,createPlanetaryCognition} from '../src/planetary-cognition.js';
import {createPlanetaryMetabolism,planetaryMetabolismOperationalArteries,planetaryFrontierAttentionDemands} from '../src/planetary-metabolism.js';
import {planetaryNeuralSupportQuote} from '../src/planetary-neural-support.js';
import {planetaryAwakeningAttentionDemands} from '../src/planetary-awakening.js';
import {planetaryLunarWorkloads,planetaryLunarNeuralHolder,createPlanetaryLunar} from '../src/planetary-lunar.js';
import {planetaryPaidProjects,planetaryPaidShadow,finishPaidProject} from '../src/planetary-paid-projects.js';
import {renderCommittedProjectForecast} from '../src/planetary-neural-planning-ui.js';
import {planetaryCommittedProjectForecast} from '../src/planetary-committed-forecast.js';
import {PLANETARY_FORECAST_LIMITS} from '../src/planetary-native-forecast.js';
import {PLANETARY_AWAKENING as A} from '../src/planetary-awakening-content.js';
const LEFT='eu_atlantic',RIGHT='eu_central',ISOLATED='as_south';
const body=id=>({theaterId:id,roles:{assault:0,infiltration:0,feeding:1e5,freight:1e5,defense:0,synapse:1e5},reserveKg:1e9,fuelKg:1e9,operatingFactor:1,commitment:'expand',workPriority:'growth',broods:[],expressions:[],fixedAnatomy:[],standingHarvest:{enabled:true,limitKg:1e9,processedKg:0},reclaimOrder:null});
const neural=(id,e)=>({id,supportKg:e*20000,grownKg:e*30000,operatingFactor:1,mode:'full',broods:[],retained:[],knowledge:[]});
/** Authored native-owner checkpoint, not an earned campaign or time advance. */
export function paidNetworkScenario(){
 const s={elapsed:1000,sites:[],stats:{lost:0},lifeAccount:{receipts:[],sourceRanges:[]},coordination:{attentionOrder:[]}};s.planetaryMetabolism=createPlanetaryMetabolism(s);for(const id of [LEFT,RIGHT,ISOLATED])s.planetaryMetabolism.nodes[id]=body(id);
 s.planetaryTheaters={theaters:Object.fromEntries([LEFT,RIGHT,ISOLATED].map(id=>[id,{stockKg:1e9,controlledAreaKm2:100,consumedAreaKm2:0,convertedAreaKm2:0}]))};
 s.planetaryNeuralSupport={holders:{[LEFT]:neural(LEFT,1),[RIGHT]:neural(RIGHT,1),[ISOLATED]:neural(ISOLATED,1000)}};
 s.planetaryNeuralSupport.holders[LEFT].broods.push({id:'cortex-later',kind:'grown',kg:300000,workKg:1000,createdAt:1000,readyAt:1900},{id:'support-later',kind:'support',kg:200000,workKg:0,createdAt:1000,readyAt:1300});
 s.planetaryMetabolism.nodes[RIGHT].broods.push({id:'front-before-cortex',roles:{feeding:2e6},workKg:0,readyAt:1200});
 s.planetaryMetabolism.links.push({id:'paid-bridge',fromId:LEFT,toId:RIGHT,enabled:true,capitalKg:0,designCapitalKg:0,health:0,distanceKm:100,constructionBroods:[{id:'artery-first',kind:'growth',payerTheaterId:LEFT,capitalKg:10000,workKg:0,createdAt:1000,readyAt:1100}]});
 s.planetaryCognition=createPlanetaryCognition(s);return s;
}
export function paidNetworkApi(){const a={planetaryNeuralMeldStatus:()=>({nodes:[]}),planetaryNeuralHolder:planetaryLunarNeuralHolder,planetaryCognitionExternalDemands:s=>[...planetaryFrontierAttentionDemands(s),...planetaryAwakeningAttentionDemands(s),...planetaryLunarWorkloads(s).filter(r=>r.active)]};a.planetaryMetabolismOperationalArteries=s=>planetaryMetabolismOperationalArteries(s,a);return a;}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);

test('paid artery joins only its actual endpoints before cortex; intermediate shortage survives the completed comparison',()=>{
 const s=paidNetworkScenario(),api=paidNetworkApi(),before=JSON.stringify(s),f=forecast(s,LEFT,api),artery=f.stages.find(p=>p.projectId.startsWith('artery:')),front=f.stages.find(p=>p.projectId.startsWith('body:'));
 assert.deepEqual(f.current.holderIds,[LEFT]);assert.ok(artery.holderIds.includes(RIGHT));assert.ok(!artery.holderIds.includes(ISOLATED));assert.equal(artery.capacity,4);assert.ok(artery.links.find(l=>l.id==='paid-bridge').capacityKgPerSecond>0);assert.ok(front.shortfall>0);assert.ok(f.completed.capacity>front.capacity);assert.ok(f.foreseeableBottleneck.shortfall>=front.shortfall);assert.equal(f.completionSeconds,null);assert.equal(JSON.stringify(s),before);
});
test('disabled, unfunded and blocked routes cannot acquire future connectivity',()=>{
 for(const variant of ['disabled','unpaid','blockaded']){const s=paidNetworkScenario(),api=paidNetworkApi(),l=s.planetaryMetabolism.links[0];if(variant==='disabled')l.enabled=false;if(variant==='unpaid')l.constructionBroods=[];if(variant==='blockaded')api.planetaryWarArteryAccess=()=>({loadingFactor:0,travelFactor:0,repairFactor:0});const f=forecast(s,LEFT,api);assert.ok(!f.completed.holderIds.includes(RIGHT),variant);assert.ok(!f.completed.holderIds.includes(ISOLATED));}
});
test('shared queue dependencies, separate work gates and non-monotonic local demand are explicit',()=>{
 const s=paidNetworkScenario(),api=paidNetworkApi();s.planetaryMetabolism.nodes[LEFT].fixedAnatomy=[{id:'membrane',kind:'membrane',form:'thin',targetKind:'theater',targetId:LEFT,capitalKg:0,broods:[{id:'rooted',capitalKg:1e6,workKg:0,readyAt:1250}]}];const before=JSON.stringify(s),f=forecast(s,LEFT,api),support=f.stages.find(q=>q.projectId==='neural:'+LEFT+':support-later');assert.deepEqual(support.requiredEarlierWork,['neural:'+LEFT+':cortex-later']);assert.equal(support.notBeforeSeconds,300);assert.equal(support.completionSeconds,null);assert.ok(f.stages.some(q=>q.gate==='work'));assert.ok(f.stages.some((q,i)=>i&&q.demand<f.stages[i-1].demand));assert.ok(f.queues[0].remainingWorkKg>1e6);assert.equal(JSON.stringify(s),before);
});
test('retained, fixed, separate organ repair cohorts and lunar orders use their native workload owners',()=>{
 const s=paidNetworkScenario(),api=paidNetworkApi();s.planetaryNeuralHarvest={nodes:{[LEFT]:{matureKg:0,operatingFactor:1,broods:[{id:'retained',kg:45,workKg:0,readyAt:1150}]}}};s.planetaryAwakening={architecture:'central',integration:{enabled:true,mode:'parallel'},stages:[{id:'cortex',mode:'active',components:[{theaterId:LEFT,livingKg:12000,targetKg:12000,workKg:20000,startedAt:0,operatingFactor:1,pendingRepair:{livingKg:2000,workKg:0,startedAt:1000}}]}],pools:{[LEFT]:{fuelKg:1e9}}};
 const p=planetaryPaidProjects(s),repair=p.find(p=>p.id.endsWith(':repair'));assert.equal(repair.paidKg,2000);assert.ok(p.some(p=>p.kind==='retained'));const x=planetaryPaidShadow(s);finishPaidProject(x,repair);assert.equal(x.planetaryAwakening.stages[0].components[0].livingKg,12000);assert.equal(x.planetaryAwakening.stages[0].components[0].workKg,20000+2000*A.workPerKg);const f=forecast(s,LEFT,api);assert.ok(f.completed.rows.some(r=>r.id==='awakening:integration:'+LEFT));close(f.completed.demand,f.completed.rows.reduce((a,b)=>a+b.demand,0));
});
test('repair, paired growth and holding work expose real native quotes and distinct costs/effects',()=>{
 const s=paidNetworkScenario(),api=paidNetworkApi(),l=s.planetaryMetabolism.links[0];l.constructionBroods=[];l.designCapitalKg=10000;s.planetaryNeuralSupport.holders[LEFT].broods=[];s.planetaryNeuralSupport.holders[RIGHT]=neural(RIGHT,100);s.planetaryMetabolism.nodes[LEFT].roles.feeding=1e7;
 const before=JSON.stringify(s),f=forecast(s,LEFT,api),repair=f.alternatives.find(a=>a.id==='reconnect:paid-bridge'),growth=f.alternatives.find(a=>a.id==='grow-pair'),hold=f.alternatives.find(a=>a.id==='hold-feeding');assert.ok(repair.available,repair.orders[0].quote.reason);assert.equal(repair.costKg,10000);assert.ok(repair.outcome.holderIds.includes(RIGHT));assert.ok(growth.available);assert.ok(growth.costKg>repair.costKg);assert.ok(hold.available);assert.equal(hold.costKg,0);assert.ok(hold.outcome.demand<f.completed.demand);assert.ok(hold.forgoneSourceKg>0);assert.ok(!f.completed.holderIds.includes(RIGHT));assert.equal(JSON.stringify(s),before);
 const html=renderCommittedProjectForecast(f);assert.match(html,/data-invasion-review=/);assert.match(html,/planetary-metabolism-repair/);assert.match(html,/Review this choice/);assert.doesNotMatch(html,/data-action=/);
});
test('a pair quotes the second order against the first order’s remaining reserve',()=>{
 const s=paidNetworkScenario(),api=paidNetworkApi();s.planetaryMetabolism.links=[];s.planetaryNeuralSupport.holders[LEFT].broods=[];s.planetaryMetabolism.nodes[LEFT].reserveKg=45000;const f=forecast(s,LEFT,api),pair=f.alternatives.find(a=>a.id==='grow-pair');assert.ok(pair);assert.equal(pair.available,false);assert.ok(pair.orders.some(o=>!o.quote.ok));
});
test('native work/tick and closed views never evaluate project scenarios; open selected pages are bounded and fresh',()=>{
 const s=paidNetworkScenario(),api=paidNetworkApi();let reads=0;const original=api.planetaryCognitionExternalDemands;api.planetaryCognitionExternalDemands=x=>{reads++;return original(x);};
 planetaryCognitionAttention(s,{},api);const oneRead=reads;assert.equal(oneRead,1);const request={tab:'operations',theaterId:LEFT,openSections:[]},closed=planetaryCognitionView(s,api,{displayRequest:request});assert.deepEqual(closed.commitmentForecasts,{});
 for(let i=0;i<30;i++)s.planetaryMetabolism.nodes[LEFT].broods.push({id:'extra-'+i,roles:{feeding:1000},workKg:0,readyAt:1300+i});
 const before=JSON.stringify(s);reads=0;const f=forecast(s,LEFT,api,{page:2});assert.equal(f.page,2);assert.ok(f.stages.length<=3*PLANETARY_FORECAST_LIMITS.detailedProjects);assert.ok(f.uninspectedGateCount>0);assert.ok(reads<50);const pageIds=f.stages.map(p=>p.projectId);assert.ok(pageIds.includes('body:'+LEFT+':extra-24'));
 const open=planetaryCognitionView(s,api,{displayRequest:{...request,openSections:['neural-support-'+LEFT,'paid-forecast-page-'+LEFT+'-2']}});assert.equal(open.commitmentForecasts[LEFT].page,2);assert.equal(planetaryCommittedProjectForecast({cognition:open},LEFT).native,true);assert.equal(JSON.stringify(s),before);s.planetaryMetabolism.links[0].enabled=false;assert.ok(!forecast(s,LEFT,api).completed.holderIds.includes(RIGHT));
});
test('paid lunar construction exposes new sector demand and waits for the real relay signal gate',()=>{
 const s=paidNetworkScenario(),api=paidNetworkApi();s.planetaryMetabolism.links=[];s.planetaryNeuralSupport.holders[LEFT].broods=[];s.planetaryLunar=createPlanetaryLunar(s,LEFT);const m=s.planetaryLunar;m.moon.arrived=true;m.moon.operatingFactor=1;m.moon.stocks.fuelKg=1e15;m.assets=[{id:'existing-works',location:'moon',kind:'works',organicKg:1e8,supportKg:1e8,solarMineralKg:1e8}];s.planetaryNeuralSupport.holders['lunar:mantle']=neural('lunar:mantle',1e9);
 m.orders=[{id:'relay',status:'working',kind:'build',buildKind:'relay',location:'moon',readyAt:1100,requiredWorkKg:10000,workKg:0,sectorId:null,recipe:{organicKg:1000,mineralKg:1000,waterKg:1000,supportKg:100,solarMineralKg:100},materials:{organicKg:1000,mineralKg:1000,waterKg:1000,fuelKg:0}},{id:'sector',status:'working',kind:'build',buildKind:'sector',location:'moon',readyAt:1200,requiredWorkKg:20000,workKg:0,sectorId:'near-belt',recipe:{organicKg:1000,mineralKg:1000,waterKg:1000,supportKg:100,surfaceAreaKm2:15171999.6},materials:{organicKg:1000,mineralKg:1000,waterKg:1000,fuelKg:0}}];
 const before=JSON.stringify(s),f=forecast(s,LEFT,api),relay=f.stages.find(p=>p.projectId==='lunar:relay'),signal=f.stages.find(p=>p.projectId==='lunar-signal:relay');assert.ok(relay);assert.ok(!relay.holderIds.includes('lunar:mantle'));assert.ok(signal.holderIds.includes('lunar:mantle'));assert.equal(signal.notBeforeSeconds,130);assert.ok(f.completed.rows.some(r=>r.id==='sector'&&r.category==='operations'));assert.ok(f.completed.demand>signal.demand);assert.equal(JSON.stringify(s),before);
});
test('a paid arterial lining refit restores its native throughput without creating capital',()=>{
 const s=paidNetworkScenario(),api=paidNetworkApi(),l=s.planetaryMetabolism.links[0];l.capitalKg=l.designCapitalKg=10000;l.constructionBroods=[];l.lumen={theaterId:LEFT,organization:{mode:'general',job:{mode:'sheathed',requiredWorkKg:100,workKg:0,suppliedSeconds:10}}};const before=JSON.stringify(s),f=forecast(s,LEFT,api),stage=f.stages.find(p=>p.projectId==='lumen:paid-bridge');assert.ok(stage);assert.equal(f.projects.find(p=>p.kind==='lumen').suppliedSecondsRemaining,50);assert.ok(stage.links[0].capacityKgPerSecond>planetaryMetabolismOperationalArteries(s,api)[0].capacityKgPerSecond);assert.equal(JSON.stringify(s),before);
});
test('full service is only a ceiling; unavailable fuel or a resting mode does not become free capacity',()=>{
 const s=paidNetworkScenario(),api=paidNetworkApi();s.planetaryMetabolism.links=[];s.planetaryMetabolism.nodes[LEFT].fuelKg=0;s.planetaryNeuralSupport.holders[LEFT].operatingFactor=.4;s.planetaryNeuralSupport.holders[LEFT].mode='rest';const before=JSON.stringify(s),f=forecast(s,LEFT,api),fuel=f.alternatives.find(a=>a.id==='restore-fuel');assert.equal(f.current.capacity,0);assert.equal(f.completed.capacity,0);assert.ok(f.completed.fullServiceCapacity>0);assert.ok(fuel.costKg>0);assert.ok(fuel.available);assert.ok(fuel.outcome.capacity>0);assert.ok(fuel.outcome.capacity<f.completed.fullServiceCapacity);assert.equal(JSON.stringify(s),before);
});
test('new departure work stays in the local attention forecast, with an actual held alternative and finite guard window',()=>{
 const s=paidNetworkScenario(),api=paidNetworkApi();s.planetaryMetabolism.links=[];s.planetaryNeuralSupport.holders[LEFT].broods=[];s.planetaryAwakening={stages:[],integration:{enabled:false,mode:'parallel'},preparation:[{id:'nursery',theaterId:LEFT,kind:'navigation',tier:'scout',guardKg:8e6,status:'building',initialKg:4e9,livingKg:4e9,fuelKg:4e8,workKg:0,workFuelKg:0,suppliedSeconds:0,guardStartedAt:s.elapsed,reservationId:'guards',guardReservations:['guards']}],pools:{}};s.planetaryMetabolism.reservations=[{id:'guards',sourceTheaterId:LEFT,status:'reserved',defenseKg:8e6,fuelKg:100000}];
 const before=JSON.stringify(s),f=forecast(s,LEFT,api),p=f.projects.find(p=>p.kind==='departure'),hold=f.alternatives.find(a=>a.id==='hold-departure:nursery');assert.ok(p);assert.equal(p.remainingWorkKg,8e9);assert.ok(f.current.demand>f.completed.demand);assert.ok(hold.available);assert.ok(hold.currentOutcome.demand<f.current.demand);assert.equal(JSON.stringify(s),before);
 s.planetaryAwakening.preparation[0].guardStartedAt-=100;const blocked=forecast(s,LEFT,api);assert.ok(blocked.projects.find(p=>p.kind==='departure').blocked);assert.ok(!blocked.stages.some(p=>p.projectId==='departure:nursery'));assert.equal(blocked.completed.demand,blocked.current.demand);
});
test('an artery’s already-worked portion can connect before its remaining construction completes',()=>{
 const s=paidNetworkScenario(),api=paidNetworkApi();s.planetaryMetabolism.links[0].constructionBroods[0].workKg=10000;const before=JSON.stringify(s),f=forecast(s,LEFT,api),first=f.stages.find(p=>p.projectId.startsWith('artery:')&&p.gate==='partial'),full=f.stages.find(p=>p.projectId.startsWith('artery:')&&p.gate==='mature');assert.ok(first);assert.ok(first.holderIds.includes(RIGHT));assert.equal(first.requiredWorkKg,0);assert.equal(first.remainingWorkKg,10000);assert.ok(full.links[0].capacityKgPerSecond>=first.links[0].capacityKgPerSecond);assert.equal(JSON.stringify(s),before);
});

test('continental and scout departure forecasts use the paid record and remain independent of integration demand',()=>{
 for(const [tier,initialKg,guardKg,attentionDemand,guardSeconds]of [['continental',160e9,40e9,16e9,720],['scout',4e9,8e6,400e6,240]]){
  const s=paidNetworkScenario(),api=paidNetworkApi();s.planetaryMetabolism.links=[];s.planetaryNeuralSupport.holders[LEFT].broods=[];
  const record={id:'scaled-nursery',theaterId:LEFT,kind:'navigation',tier,guardKg,status:'building',initialKg,livingKg:initialKg,fuelKg:initialKg*.1,workKg:initialKg*.5,workFuelKg:initialKg*.5*.008,suppliedSeconds:45,guardStartedAt:s.elapsed,reservationId:'scaled-guards',guardReservations:['scaled-guards']};
  s.planetaryAwakening={architecture:'central',stages:[{id:'cortex',mode:'active',components:[{theaterId:LEFT,livingKg:1000,targetKg:1000,workKg:2000,startedAt:0,operatingFactor:1}]}],integration:{enabled:true,mode:'parallel'},preparation:[record],pools:{[LEFT]:{fuelKg:1e9}}};
  s.planetaryMetabolism.reservations=[{id:'scaled-guards',sourceTheaterId:LEFT,status:'reserved',assaultKg:0,infiltrationKg:0,defenseKg:guardKg*.75,fuelKg:guardKg*.00003*guardSeconds*1.2}];
  const before=JSON.stringify(s),f=forecast(s,LEFT,api),p=f.projects.find(p=>p.kind==='departure');assert.equal(p.tier,tier);assert.equal(p.requiredWorkKg,initialKg*2);assert.equal(p.remainingWorkKg,initialKg*1.5);assert.equal(p.remainingWorkFuelKg,initialKg*1.5*.008);assert.equal(p.requiredGuardKg,guardKg);assert.equal(p.currentAttentionDemand,attentionDemand);assert.equal(p.suppliedSecondsRemaining,135);assert.equal(p.guardWindowSecondsRemaining,guardSeconds);
  const currentRow=f.current.rows.find(r=>r.id==='awakening:preparation:'+LEFT);assert.equal(currentRow.demand,attentionDemand);assert.ok(!f.completed.rows.some(r=>r.id==='awakening:preparation:'+LEFT));const demand=(q,id)=>q.rows.find(r=>r.id===id)?.demand||0;close(demand(f.current,'awakening:integration:'+LEFT),demand(f.completed,'awakening:integration:'+LEFT));close(f.current.demand-f.completed.demand,attentionDemand-(demand(f.completed,'body:'+LEFT)-demand(f.current,'body:'+LEFT)));
  const shadow=planetaryPaidShadow(s),project=planetaryPaidProjects(s).find(p=>p.kind==='departure');finishPaidProject(shadow,project);const finished=shadow.planetaryAwakening.preparation[0];assert.equal(finished.workKg,initialKg*2);assert.equal(finished.workFuelKg,initialKg*2*.008);assert.equal(finished.suppliedSeconds,180);assert.equal(finished.status,'ready');assert.equal(shadow.planetaryMetabolism.nodes[LEFT].roles.defense,s.planetaryMetabolism.nodes[LEFT].roles.defense+guardKg*.75);assert.equal(shadow.planetaryMetabolism.nodes[LEFT].fuelKg,s.planetaryMetabolism.nodes[LEFT].fuelKg);assert.equal(JSON.stringify(s),before);
  record.status='held';const held=forecast(s,LEFT,api);assert.ok(held.projects.find(p=>p.kind==='departure').held);assert.ok(!held.stages.some(p=>p.projectId==='departure:scaled-nursery'));assert.equal(JSON.stringify(s.planetaryAwakening.preparation[0]),JSON.stringify(record));
 }
});

test('replaced, expired and exhausted goals cannot finish unpaid work, but their worked portion still matures',()=>{
 for(const owner of ['artery','fixed'])for(const limit of ['replaced','expired','exhausted'])for(const workedKg of [0,10000,20000]){
  const s=paidNetworkScenario(),api=paidNetworkApi(),r=s.planetaryMetabolism.nodes[LEFT],l=s.planetaryMetabolism.links[0];s.planetaryNeuralSupport.holders[LEFT].broods=[];r.fixedAnatomy=[{id:'bounded-anatomy',kind:'membrane',form:'thin',targetKind:'theater',targetId:LEFT,goalBound:true,capitalKg:0,broods:owner==='fixed'?[{id:'bounded-brood',capitalKg:10000,workKg:workedKg,readyAt:1100}]:[]}];
  r.frontier={id:'bounded-goal',anatomyId:'bounded-anatomy',goal:{kind:'connection',id:l.id},status:'held',fuelKgCap:160,fuelSpentKg:limit==='exhausted'?160:0,deadlineAt:limit==='expired'?s.elapsed:2000};
  if(owner==='artery'){l.constructionBroods[0].workKg=workedKg;l.constructionBroods[0].frontierId=limit==='replaced'?'previous-goal':'bounded-goal';}else{l.constructionBroods=[];if(limit==='replaced')r.frontier.anatomyId='replacement-anatomy';}
  const before=JSON.stringify(s),p=planetaryPaidProjects(s,api).find(p=>p.kind===(owner==='fixed'?'anatomy':owner)),x=planetaryPaidShadow(s),result=finishPaidProject(x,p);assert.equal(result.workedKg,0,owner+' '+limit);assert.equal(result.maturedKg,workedKg/2);assert.equal(result.remainingPaidKg,10000-workedKg/2);assert.equal(x.planetaryMetabolism.nodes[LEFT].frontier.fuelSpentKg,r.frontier.fuelSpentKg);if(limit==='replaced')assert.equal(p.held,true);
  const f=forecast(s,LEFT,api),view=f.projects.find(q=>q.id===p.id);assert.equal(view.forecastRemainingPaidKg,10000-workedKg/2);if(owner==='artery')assert.equal(f.completed.holderIds.includes(RIGHT),workedKg>0);if(workedKg===0)assert.ok(!f.stages.some(q=>q.projectId===p.id));else assert.ok(f.stages.some(q=>q.projectId===p.id));assert.equal(JSON.stringify(s),before);
 }
});

test('one bounded fuel cap is shared across fixed and artery broods, including cumulative pages and branches',()=>{
 for(const first of ['artery','fixed']){
  const s=paidNetworkScenario(),api=paidNetworkApi(),r=s.planetaryMetabolism.nodes[LEFT],l=s.planetaryMetabolism.links[0];s.planetaryNeuralSupport.holders[LEFT].broods=[];s.planetaryMetabolism.nodes[RIGHT].broods=[];
  r.frontier={id:'bounded-goal',anatomyId:'bounded-anatomy',goal:{kind:'connection',id:l.id},status:'held',fuelKgCap:80,fuelSpentKg:0,deadlineAt:2000};
  r.fixedAnatomy=[{id:'bounded-anatomy',kind:'membrane',form:'thin',targetKind:'theater',targetId:LEFT,goalBound:true,capitalKg:0,broods:[{id:'rooted-limited',capitalKg:10000,workKg:0,readyAt:first==='fixed'?1050:1500}]}];
  l.constructionBroods=Array.from({length:14},(_,i)=>({id:'limited-'+i,kind:'growth',payerTheaterId:LEFT,frontierId:'bounded-goal',capitalKg:10000,workKg:0,readyAt:1100+i}));
  const before=JSON.stringify(s),projects=planetaryPaidProjects(s,api).filter(p=>['artery','anatomy'].includes(p.kind)),x=planetaryPaidShadow(s);let matured=0,worked=0;
  for(const p of [...projects].sort((a,b)=>a.readyAt-b.readyAt)){const result=finishPaidProject(x,p);matured+=result.maturedKg;worked+=result.workedKg;}
  assert.equal(worked,10000);assert.equal(matured,5000);assert.equal(x.planetaryMetabolism.nodes[LEFT].frontier.fuelSpentKg,80);assert.equal(x.planetaryMetabolism.links[0].capitalKg,first==='artery'?5000:0);assert.equal(x.planetaryMetabolism.nodes[LEFT].fixedAnatomy[0].capitalKg,first==='fixed'?5000:0);
  const f=forecast(s,LEFT,api),later=forecast(s,LEFT,api,{page:1});assert.equal(f.pageCount,2);assert.deepEqual(f.completed,later.completed);assert.deepEqual(f.projects.map(p=>p.forecastRemainingPaidKg),later.projects.map(p=>p.forecastRemainingPaidKg));assert.equal(f.projects.reduce((sum,p)=>sum+p.forecastRemainingPaidKg,0),145000);assert.equal(f.completed.holderIds.includes(RIGHT),first==='artery');assert.ok(f.stages.some(p=>p.remainingWorkKg>0));assert.ok(later.nextCompletions.every(p=>p.remainingWorkKg===10000));assert.equal(JSON.stringify(s),before);
 }
});
