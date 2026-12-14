import {projectPre16Evidence} from './helpers/legacy-evidence-projection.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,getView,restoreGame} from '../src/engine.js';
import {createCoordination,restoreCoordination,coordinationAction,coordinationView,orderedSupplySites,supplyTarget,concealmentAttention} from '../src/coordination.js';
import {preparedRegion,delegatedRegion,anatomy,site,command,waitForIdleMind} from './helpers/governance-fixture.js';
import {paidGroup} from './helpers/force-fixtures.js';
import {step} from './helpers/story-driver.js';
import {coordinationPanel} from '../src/coordination-ui.js';
const copy=s=>structuredClone(s);
function promote(s,pool,id){const key=pool==='attention'?'attentionOrder':'workOrder';while(s.coordination[key][0]!==id)command(s,'coordination-move',{pool,id,direction:'up'});}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} versus ${b}`);
test('work priorities trade actual gathering against paid construction without repricing either',()=>{
 const s=createGame('marsh');command(s,'build',{id:'feeder'});step(s,14);
 // Let the real marine tide fall: at high tide both activities have enough power.
 step(s,45-s.elapsed);assert.equal(s.elapsed,45);for(let i=0;i<10;i++)command(s,'feed');command(s,'build',{id:'collector'});
 const p=s.projects[0],initial=getView(s),bank=s.biomass,cost=p.cost;
 near(initial.siteRates.marsh.supply,1.75);assert.equal(initial.siteRates.marsh.gather,0);promote(s,'power','gathering');const f=getView(s);
 assert.ok(f.siteRates.marsh.gather>0);assert.ok(f.projectRates[p.id].rate<initial.projectRates[p.id].rate-1e-7);assert.equal(s.biomass,bank);assert.equal(p.cost,cost);
 step(s,.25);near(s.biomass-bank,f.siteRates.marsh.gather*.25);near(p.progress,f.projectRates[p.id].rate*.25);assert.deepEqual(restoreGame(copy(s)),s);
});
test('high marine tide supplies gathering and construction without a false priority tradeoff',()=>{
 const s=createGame('marsh');command(s,'build',{id:'feeder'});step(s,14);
 for(let i=0;i<10;i++)command(s,'feed');command(s,'build',{id:'collector'});
 const p=s.projects[0],initial=getView(s),bank=s.biomass,paid=s.stats.spent;
 near(initial.siteRates.marsh.supply,4.25);near(initial.siteRates.marsh.gather,initial.siteRates.marsh.capacity);near(initial.projectRates[p.id].rate,1);
 promote(s,'power','gathering');const f=getView(s);
 near(f.siteRates.marsh.gather,initial.siteRates.marsh.gather);near(f.projectRates[p.id].rate,1);
 assert.equal(s.biomass,bank);assert.equal(s.stats.spent,paid);assert.equal(p.progress,0);
 step(s,.25);near(s.biomass-bank,f.siteRates.marsh.gather*.25);near(p.progress,.25);assert.deepEqual(restoreGame(copy(s)),s);
});
test('queue ordering reallocates lost attention without duplicating capital or progress',()=>{
 const s=preparedRegion();command(s,'build',{id:'feeder',siteId:'hollow'});command(s,'build',{id:'feeder',siteId:'hollow'});const [a,b]=s.projects;anatomy(s,'hollow',{cortex:0});anatomy(s,'marsh',{cortex:0});
 assert.ok(getView(s).projectRates[a.id].rate>0);assert.equal(getView(s).projectRates[b.id].rate,0);const bank=s.biomass;
 command(s,'project-priority',{id:b.id,direction:'up'});assert.ok(getView(s).projectRates[b.id].rate>0);assert.equal(getView(s).projectRates[a.id].rate,0);assert.equal(s.biomass,bank);assert.equal(a.progress+b.progress,0);
 const before=copy(s);assert.equal(act(s,'project-priority',{id:b.id,direction:'up'}).ok,false);assert.deepEqual(s,before);assert.deepEqual(restoreGame(copy(s)),s);
});
test('prioritizing operations reserves real attention ahead of discretionary projects',()=>{
 const s=preparedRegion();anatomy(s,'hollow',{cortex:2});anatomy(s,'marsh',{cortex:0});const g=paidGroup(s,'warden','hollow',{biomass:30});
 command(s,'build',{id:'feeder',siteId:'hollow'});command(s,'build',{id:'feeder',siteId:'hollow'});command(s,'operation',{kind:'defend',siteId:'hollow',sourceId:'hollow',groupIds:[g.id],support:40,withdrawAt:.5});
 anatomy(s,'hollow',{cortex:1});const old=getView(s);assert.equal(old.operationAttentionAvailable,1);const bank=s.biomass;
 promote(s,'attention','operations');const f=getView(s);assert.equal(f.operationAttentionAvailable,2);assert.equal(Object.values(f.projectRates).filter(r=>r.rate>0).length,1);assert.equal(s.biomass,bank);step(s,.25);assert.ok(s.forces.operations[0].progress>0);assert.deepEqual(restoreGame(copy(s)),s);
});
test('player power ordering cannot override an autonomous daughter metabolism',()=>{
 const {state:s,mind}=delegatedRegion();waitForIdleMind(s,mind);command(s,'daughter-independence',{id:mind.id});const before=copy(getView(s).siteRates.marsh);promote(s,'power','gathering');assert.deepEqual(getView(s).siteRates.marsh,before);assert.deepEqual(restoreGame(copy(s)),s);
});
test('legacy coordination defaults restore without costs and malformed priority permutations are rejected',()=>{
 const old=createGame();old.version=11;delete old.coordination;const migrated=restoreGame(projectPre16Evidence(old));assert.deepEqual(migrated.coordination,createCoordination());assert.equal(migrated.biomass,old.biomass);
 const bad=createCoordination();bad.attentionOrder[1]=bad.attentionOrder[0];assert.throws(()=>restoreCoordination(bad));
 const s=createGame(),before=copy(s);getView(s);const markup=coordinationPanel(s,getView(s),{escape:x=>String(x),actionButton:()=>'<button>Move</button>'});assert.match(markup,/autonomous mind/);assert.deepEqual(s,before);
});
test('supply feedback identifies the actual shared connection and predicts its executed transfer',()=>{
 const s=preparedRegion();command(s,'reserve',{siteId:'marsh',value:3000});command(s,'supply',{siteId:'marsh'});const f=getView(s),before=site(s,'marsh').biomass;
 assert.deepEqual(f.siteRates.marsh.supplyRoute,['hollow','marsh']);assert.match(f.siteRates.marsh.supplyReason,/Shared connection/);assert.equal(f.siteRates.marsh.importRate,.8);assert.equal(f.logisticsLinks.find(e=>e.ids.includes('marsh')).used,.8);step(s,.25);near(site(s,'marsh').biomass-before,.2);
});

test('v12 priority migration preserves permutations and strictly validates native supply policy',()=>{
 const old={version:1,attentionOrder:createCoordination().attentionOrder.filter(id=>id!=='concealment').reverse(),workOrder:createCoordination().workOrder.reverse()};
 const restored=restoreCoordination(old,false,['hollow','marsh'],true);
 assert.deepEqual(restored.attentionOrder,[...old.attentionOrder,'concealment']);assert.deepEqual(restored.workOrder,old.workOrder);assert.equal(restored.elaborateConcealment,false);assert.deepEqual(restored.supplyOrder,[]);
 restored.supplyOrder=['marsh','hollow'];restored.supplyPurposes.marsh='repair';assert.deepEqual(restoreCoordination(restored,false,['hollow','marsh']),restored);
 for(const mutation of [c=>c.supplyOrder.push('marsh'),c=>c.supplyOrder.push('unknown'),c=>c.supplyPurposes.marsh='magic',c=>c.supplyPurposes.unknown='repair',c=>c.elaborateConcealment=1,c=>c.extra=true,c=>c.version=1]){const bad=copy(restored);mutation(bad);assert.throws(()=>restoreCoordination(bad,false,['hollow','marsh']));}
 assert.throws(()=>restoreCoordination(old));
});
test('local supply ranking and purpose changes preserve material and reject other minds',()=>{
 const s=preparedRegion(),bank=s.biomass,stock=site(s,'marsh').biomass;
 assert.equal(coordinationAction(s,'supply-priority',{siteId:'marsh',direction:'up'}).ok,true);
 assert.deepEqual(orderedSupplySites(s,[site(s),site(s,'marsh')]).map(row=>row.id),['marsh','hollow']);
 assert.equal(coordinationAction(s,'supply-purpose',{siteId:'marsh',purpose:'repair'}).ok,true);
 assert.equal(s.biomass,bank);assert.equal(site(s,'marsh').biomass,stock);
 const before=copy(s);assert.equal(coordinationAction(s,'supply-purpose',{siteId:'marsh',purpose:'magic'}).ok,false);assert.deepEqual(s,before);
 s.campaign.daughters.push({id:'mind-test',name:'Other',status:'independent',holdings:['marsh']});
 const independent=copy(s);assert.equal(coordinationAction(s,'supply-priority',{siteId:'marsh',direction:'down'}).ok,false);assert.equal(coordinationAction(s,'supply-purpose',{siteId:'marsh',purpose:'construction'}).ok,false);assert.deepEqual(s,independent);assert.equal(coordinationView(s).supply.some(row=>row.id==='marsh'),false);
});
test('repair and brood supply targets reflect existing needs without paying twice or changing state',()=>{
 const s=preparedRegion(),local=site(s,'marsh'),api={creatureQuote:()=>({cost:70,disabledReason:''})};local.health=.5;
 coordinationAction(s,'supply-purpose',{siteId:'marsh',purpose:'repair'});assert.equal(supplyTarget(s,local,api).target,250);
 coordinationAction(s,'supply-purpose',{siteId:'marsh',purpose:'construction'});
 s.production.orders.push({id:'production-1',siteId:'marsh',formId:'warden',desired:1,reserve:300,enabled:true});
 let before=copy(s);assert.equal(supplyTarget(s,local,api).target,370);assert.deepEqual(s,before);
 s.projects.push({id:'paid',kind:'creature',target:'warden',siteId:'marsh',cost:70});before=copy(s);assert.equal(supplyTarget(s,local,api).target,240);assert.match(supplyTarget(s,local,api).reason,/Already-paid/);assert.deepEqual(s,before);
});
test('optional concealment policy is inactive by default and its controls are wired with typed payloads',()=>{
 const s=preparedRegion();assert.equal(concealmentAttention(s),0);const before=copy(s);
 const markup=coordinationPanel(s,{coordination:coordinationView(s)},{escape:x=>String(x),actionButton:(label,action,id,reason,attrs)=>`<button data-action="${action}" data-id="${id}" ${attrs}>${label}</button>`});
 assert.match(markup,/data-action="supply-purpose"/);assert.match(markup,/data-purpose="repair"/);assert.match(markup,/data-action="elaborate-concealment"/);assert.deepEqual(s,before);
 assert.equal(coordinationAction(s,'elaborate-concealment').ok,true);assert.equal(concealmentAttention(s),1);assert.equal(s.stance,before.stance);assert.equal(s.biomass,before.biomass);
});
test('ranked destinations compete for one actual shared edge budget and forecast matches transfer',()=>{
 const s=preparedRegion();Object.assign(site(s,'reservoir'),{owned:true,discovered:true,biomass:0,reserve:3000});
 command(s,'reserve',{siteId:'marsh',value:3000});command(s,'supply',{siteId:'marsh'});command(s,'supply',{siteId:'reservoir'});
 const initial=getView(s);assert.equal(initial.siteRates.marsh.importRate,.8);assert.equal(initial.siteRates.reservoir.importRate,0);
 command(s,'supply-priority',{siteId:'reservoir',direction:'up'});const f=getView(s);
 assert.equal(f.siteRates.reservoir.importRate,.8);assert.equal(f.siteRates.marsh.importRate,0);assert.equal(f.logisticsLinks.find(edge=>edge.ids.includes('hollow')&&edge.ids.includes('marsh')).used,.8);
 const stock=site(s,'reservoir').biomass;step(s,.25);near(site(s,'reservoir').biomass-stock,.2);assert.deepEqual(restoreGame(copy(s)),s);
});
test('repair supply retains material above the ordinary reserve for real healing',()=>{
 const s=preparedRegion(),local=site(s,'marsh');local.health=.5;local.biomass=local.reserve+5;command(s,'supply',{siteId:'marsh'});
 const base=getView(s);assert.ok(base.siteRates.marsh.transfer>0);
 command(s,'supply-purpose',{siteId:'marsh',purpose:'repair'});const f=getView(s);assert.equal(f.siteRates.marsh.supplyTarget,local.reserve+10);assert.equal(f.siteRates.marsh.transfer,0);assert.equal(f.siteRates.marsh.importRate,.8);
 const health=local.health,biomass=local.biomass;step(s,.25);assert.ok(local.health>health);near(local.biomass-biomass,(f.siteRates.marsh.biomassRate+f.siteRates.marsh.importRate)*.25);assert.deepEqual(restoreGame(copy(s)),s);
});
test('elaborate concealment changes exposure only with an actually allocated attention slot',()=>{
 const s=preparedRegion();s.exposure=10;command(s,'stance',{id:'conceal'});command(s,'build',{id:'feeder',siteId:'hollow'});anatomy(s,'hollow',{cortex:0});anatomy(s,'marsh',{cortex:0});
 const basic=copy(s);command(s,'elaborate-concealment');assert.equal(getView(s).concealmentActive,false);const waiting=copy(s);step(basic,.25);step(waiting,.25);near(waiting.exposure,basic.exposure);near(basic.exposure,10-.045*.25);
 promote(s,'attention','concealment');const f=getView(s);assert.equal(f.concealmentActive,true);assert.equal(f.projectRates[s.projects[0].id].rate,0);const exposed=s.exposure;step(s,.25);near(s.exposure,exposed-(.045+.03)*.25);assert.deepEqual(restoreGame(copy(s)),s);
});
test('brood supply uses ordinary live quote and switches off its extra target after payment',()=>{
 const s=preparedRegion(),local=site(s,'marsh');s.discoveries.push('defense');local.biomass=300;
 command(s,'production-add',{siteId:'marsh',formId:'warden',desired:1,reserve:300});command(s,'supply',{siteId:'marsh'});command(s,'supply-purpose',{siteId:'marsh',purpose:'construction'});
 const before=copy(s),f=getView(s);assert.equal(f.siteRates.marsh.supplyTarget,370);assert.equal(f.siteRates.marsh.transfer,0);assert.equal(f.siteRates.marsh.importRate,.8);assert.deepEqual(s,before);
 command(s,'creature',{siteId:'marsh',id:'warden'});assert.equal(s.projects[0].cost,70);assert.equal(getView(s).siteRates.marsh.supplyTarget,local.reserve);assert.deepEqual(restoreGame(copy(s)),s);
});
test('schema12 saves retain custom priorities while new policy fields migrate inactive',()=>{
 const s=preparedRegion();promote(s,'power','gathering');promote(s,'attention','operations');const legacy=copy(s);legacy.version=12;legacy.coordination={version:1,attentionOrder:legacy.coordination.attentionOrder.filter(id=>id!=='concealment'),workOrder:legacy.coordination.workOrder};
 const restored=restoreGame(projectPre16Evidence(legacy));assert.deepEqual(restored.coordination.workOrder,s.coordination.workOrder);assert.equal(restored.coordination.attentionOrder[0],'operations');assert.equal(restored.coordination.elaborateConcealment,false);assert.deepEqual(restored.coordination.supplyOrder,[]);assert.deepEqual(restored.coordination.supplyPurposes,{});assert.equal(restored.biomass,s.biomass);
});
