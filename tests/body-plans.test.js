import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, getView, act, restoreGame } from '../src/engine.js';
import { bodyPlansView, bodyPlansAction } from '../src/body-plans.js';
import { bodyPlansPanel } from '../src/body-plans-ui.js';
import { lifeBodyView, lifeBodyEffects, lifeBodyTick } from '../src/life-body.js';
const at = (s,id='hollow') => s.sites.find(t=>t.id===id);
const nativeApi = { command: act, bodyPlanOrganQuote: (s,id,siteId) => getView({...s,selectedSite:siteId}).organs.find(o=>o.id===id), bodyPlanSpecializationQuote: (s,id,siteId) => lifeBodyView({...s,selectedSite:siteId},{attention:()=>100,usedAttention:()=>0}).options.find(o=>o.id===id) };
function install(s,id,n,siteId='hollow') { const site=at(s,siteId);site.organs[id]=n;site.organCosts[id]=Array(n).fill(100); }
function ready() { const s=createGame("hollow",{initializeMicrobial:false});s.event=null;at(s).biomass=5000;install(s,'cortex',2);install(s,'heart',2);return s; }
const action=(s,id='fan',siteId='hollow',api=nativeApi)=>bodyPlansAction(s,'life-world-body-plan-build',{id,siteId,maxCost:10000},api);

test('native package debits exact escalating prices and grants no installed organs or effects',()=>{
 const s=ready(), before=structuredClone(s), result=action(s);assert.equal(result.ok,true,result.message);
 const jobs=s.projects.filter(p=>p.kind==='build');assert.deepEqual(jobs.map(j=>j.target),['collector','collector','feeder']);
 const cost=jobs.reduce((n,j)=>n+j.cost,0);assert.equal(cost,28+35+18);assert.equal(at(s).biomass,at(before).biomass-cost);assert.equal(s.stats.spent-before.stats.spent,cost);
 assert.deepEqual(at(s).organs,at(before).organs);assert.deepEqual(lifeBodyEffects(s,'hollow'),lifeBodyEffects(before,'hollow'));assert.equal(s.lifeBody.jobs.length,0);
 assert.equal(Object.hasOwn(s,'bodyPlans'),false);assert.doesNotThrow(()=>restoreGame(structuredClone(s)));
});
test('pending prerequisites are never funded twice, and the view is pure',()=>{
 const s=ready();assert.equal(action(s).ok,true);const before=structuredClone(s),v=bodyPlansView(s,{},nativeApi);assert.deepEqual(s,before);
 assert.equal(v.plans[0].needs[0].pending,2);assert.equal(v.plans[0].needs[0].installed,0);assert.equal(v.plans[0].items.length,0);
 assert.equal(action(s).ok,false);assert.deepEqual(s,before);const html=bodyPlansPanel(s,{bodyPlans:v});assert.match(html,/2 growing/);assert.match(html,/Arranging the body always needs a separate choice from you/);
});
test('later native failure rolls back the entire package including spending and logs',()=>{
 const s=ready();at(s).biomass=50;const before=structuredClone(s);const result=action(s);assert.equal(result.ok,false);assert.match(result.message,/Nothing was spent/);assert.deepEqual(s,before);
});
test('foreign bodies and invalid explicit targets cannot redirect spending to selected home',()=>{
 for(const edit of [s=>at(s).owner='sibling',s=>{s.campaign.daughters.push({id:'daughter-1',name:'Other',holdings:['hollow'],status:'independent'});}]) { const s=ready();edit(s);const before=structuredClone(s);assert.equal(action(s).ok,false);assert.deepEqual(s,before); }
 const s=ready(),before=structuredClone(s);assert.equal(action(s,'fan','unknown').ok,false);assert.deepEqual(s,before);
});
test('explicit target uses its reserve and pending organs despite a different selected site',()=>{
 const s=ready();Object.assign(at(s,'marsh'),{owned:true,discovered:true,biomass:2000,owner:null});install(s,'heart',2,'marsh');install(s,'collector',1,'marsh');s.selectedSite='hollow';const home=at(s).biomass;
 const result=action(s,'fan','marsh');assert.equal(result.ok,true,result.message);assert.ok(s.projects.every(p=>p.siteId==='marsh'));assert.equal(at(s).biomass,home);assert.equal(at(s,'marsh').biomass,2000-35-18);assert.equal(s.selectedSite,'hollow');
});
test('specialization delegates existing action and charges current resident-protection quote exactly once',()=>{
 const s=ready();install(s,'collector',2);install(s,'feeder',1);at(s).population=10000;const calls=[];
 const api={...nativeApi,command:(state,action,p)=>{calls.push({action,p});return act(state,action,p);}};
 const before=at(s).biomass, result=bodyPlansAction(s,'life-world-body-plan-specialize',{id:'fan',siteId:'hollow'},api);assert.equal(result.ok,true,result.message);assert.deepEqual(calls,[{action:'life-body-start',p:{id:'sun-fan',siteId:'hollow'}}]);
 const job=s.lifeBody.jobs[0];assert.equal(at(s).biomass,before-job.cost);assert.ok(job.residentCost>0);s.elapsed+=job.duration;lifeBodyTick(s,{lifeBodyRates:{[job.id]:{rate:1}}},job.duration,api);assert.equal(lifeBodyEffects(s,'hollow').supply,4);
 const old=structuredClone(s);assert.equal(bodyPlansAction(s,'life-world-body-plan-specialize',{id:'fan',siteId:'hollow'},api).ok,false);assert.deepEqual(s,old);
});
test('actual alternatives meet requirements; mesh peers and marine light are real blockers',()=>{
 const s=ready();install(s,'solar',2);install(s,'reef',1);const fan=bodyPlansView(s,{},nativeApi).plans[0];assert.equal(fan.items.length,0);assert.ok(fan.needs.every(n=>n.installed>=n.amount));
 s.discoveries.push('rooting');let old=structuredClone(s);assert.equal(action(s,'mesh').ok,false);assert.deepEqual(s,old);
 Object.assign(at(s,'abyss'),{owned:true,discovered:true,owner:null,health:1,biomass:2000});old=structuredClone(s);const result=action(s,'fan','abyss');assert.equal(result.ok,false);assert.match(result.message,/no sunlight/);assert.deepEqual(s,old);
});
test('Citadel, Caravan and Mesh fund only their real prerequisite organs',()=>{
 for(const [id,expected] of [['citadel',['shell','shell']],['caravan',['mobile_nursery','conduit']],['mesh',['conduit']]]) {
  const s=ready();s.campaign.act=3;s.discoveries.push('defense','rooting','mobility','modular_bodies');
  install(s,'senses',1);install(s,'cortex',2);install(s,'heart',2);at(s).structures.push({id:'living_transit'});
  Object.assign(at(s,'marsh'),{owned:true,discovered:true,owner:null,health:1});install(s,'heart',1,'marsh');
  const result=action(s,id);assert.equal(result.ok,true,`${id}: ${result.message}`);assert.deepEqual(s.projects.filter(p=>p.kind==='build').map(p=>p.target),expected);assert.equal(s.lifeBody.layouts.length,0);
 }
});
test('unknown actions and unmet research are nonmutating, while repeated specialization remains native',()=>{
 const s=ready(),before=structuredClone(s);assert.equal(action(s,'caravan').ok,false);assert.equal(bodyPlansAction(s,'life-world-body-plan-unknown',{id:'fan'},nativeApi).ok,false);assert.equal(bodyPlansAction(s,'unrelated',{},nativeApi),null);assert.deepEqual(s,before);
});
test('preview cost matches the exact native package and carries its reviewed spending ceiling',()=>{
 const s=ready(),v=bodyPlansView(s,getView(s),nativeApi),fan=v.plans[0];assert.equal(fan.constructionCost,81);
 const before=at(s).biomass,result=bodyPlansAction(s,'life-world-body-plan-build',{id:'fan',siteId:'hollow',maxCost:fan.constructionCost},nativeApi);assert.equal(result.ok,true,result.message);assert.equal(before-at(s).biomass,fan.constructionCost);
 assert.match(bodyPlansPanel(s,{bodyPlans:v}),/maxCost&quot;:81/);
});
test('a changed higher quote or missing budget never spends beyond the displayed package',()=>{
 const s=ready();install(s,'collector',1);const v=bodyPlansView(s,getView(s),nativeApi),maxCost=v.plans[0].constructionCost;assert.equal(maxCost,53);
 install(s,'collector',0);const before=structuredClone(s),result=bodyPlansAction(s,'life-world-body-plan-build',{id:'fan',siteId:'hollow',maxCost},nativeApi);assert.equal(result.ok,false);assert.match(result.message,/above the reviewed 53/);assert.deepEqual(s,before);
 for(const value of [undefined,-1,NaN,Infinity,'81']) {assert.equal(bodyPlansAction(s,'life-world-body-plan-build',{id:'fan',siteId:'hollow',maxCost:value},nativeApi).ok,false);assert.deepEqual(s,before);}
});
test('preview reuses lifeBody options without native actions or full-state cloning',()=>{
 const s=ready(),view=getView(s),before=structuredClone(s),clone=globalThis.structuredClone;
 const api={command:()=>assert.fail('preview dispatched a native command'),bodyPlanSpecializationQuote:()=>assert.fail('already rendered specialization recomputed'),bodyPlanOrganQuote:()=>({cost:1,disabledReason:''})};
 try { globalThis.structuredClone=()=>assert.fail('preview cloned the state');const plans=bodyPlansView(s,view,api);assert.equal(plans.plans[0].specializationQuote,view.lifeBody.options.find(o=>o.id==='sun-fan').quote);assert.equal(plans.plans[0].items.length,3); }
 finally {globalThis.structuredClone=clone;}
 assert.deepEqual(s,before);
});
