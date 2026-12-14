import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planetaryRegionalWork,planetaryOrganWork,regionalWorkState} from '../src/planetary-regional-work.js';
import {planetaryWorkAction,planetaryOrganWorkCard,regionalWorkDisclosures,revealRegionalWorkTarget} from '../src/planetary-work-ui.js';
import {planetaryDecisionModel,planetaryDecisionPanel} from '../src/planetary-operations-ui.js';
import {planetaryInvasionPanel,planetaryInvasionPrepareExistingForm} from '../src/planetary-invasion-ui.js';

// Authored read-only reports, not campaign states or earned outcomes.
const theater=(id='a',extra={})=>({id,name:id==='a'?'Atlantic':'Congo',domainId:'shared',roles:{feeding:100,freight:100,synapse:100},tissueKg:300,immatureKg:0,fuelKg:500,reserveKg:1000,health:1,attentionWorkFactor:1,namedSites:[],stockKg:0,population:0,captured:0,displaced:0,...extra});
const view=(extra={})=>({active:true,visible:true,elapsed:100,theaters:[theater()],profiles:[],roles:[],links:[],operations:[],shipments:[],...extra});
const component=(extra={})=>({theaterId:'a',targetKg:100,livingKg:100,matureKg:0,workKg:50,workFactor:.25,ageFactor:.5,startedAt:10,mature:false,operating:{factor:0,physical:1,attention:1,connection:1,constructionFactor:1,reason:'Only surviving mature tissue supplies capacity.'},...extra});
const awakening=(c=component(),extra={})=>({visible:true,elapsed:100,stages:[{id:'cortex',mode:'active',complete:false,components:[c]}],offers:[],sources:[{id:'a',fuelKg:20}],maintenance:{sources:[{theaterId:'a',fuelKg:20,rateKgPerSecond:1}]},...extra});

test('regional paid summary includes omitted organ components even when no field brood exists',()=>{
 const v=view({awakening:awakening()}),before=structuredClone(v),m=planetaryDecisionModel(v,'a'),html=planetaryDecisionPanel(v,'a');
 assert.equal(m.work.length,1);assert.equal(m.work[0].id,'organ:cortex:a');assert.equal(m.work[0].construction.remainingKg,150);
 assert.match(html,/1 local paid commitment/);assert.match(html,/150 shared work-kg remaining/);assert.doesNotMatch(html,/No paid commitment|0 kg developing tissue/);assert.deepEqual(v,before);
});
test('a healthy construction snapshot does not invent current per-job progress',()=>{
 const v=view({awakening:awakening(),theaters:[theater('a',{immatureKg:100,maturingWorkKg:20,remainingMaturationWorkKg:180,maturationRateKgPerSecond:0,broods:[{id:'b',readyAt:200}]})]});
 const work=planetaryRegionalWork(v);assert.equal(work.find(w=>w.kind==='field').status,'Progress not reported');assert.equal(work.find(w=>w.kind==='field').priority,'decision');
 assert.equal(work.find(w=>w.kind==='awakening').priority,'decision');assert.doesNotMatch(work.find(w=>w.kind==='field').reason,/No work was recorded/);
 v.theaters[0].maturingWorkKg=200;v.theaters[0].remainingMaturationWorkKg=0;assert.equal(planetaryRegionalWork(v).find(w=>w.kind==='field').status,'Growing');
});
test('mature 40% organ separates surviving maturity, operating capacity and needed repair',()=>{
 const c=component({livingKg:40,matureKg:40,mature:true,workKg:80,ageFactor:1,startedAt:0,operating:{factor:.4,physical:1,attention:1,connection:1,constructionFactor:1,reason:'Surviving mature tissue supplies reduced capacity.'}}),a=awakening(c,{elapsed:500,offers:[{id:'cortex'}]}),row=planetaryOrganWork(c,a.stages[0],a),html=planetaryOrganWorkCard(c,a.stages[0],a);
 assert.equal(row.status,'Working at 40%');assert.equal(row.priority,'decision');assert.equal(row.target.formId,'awakening-build-cortex');assert.match(html,/Biologically mature/);assert.match(html,/40% working capacity/);assert.match(html,/id="awakening-component-cortex-a"/);
});
test('fuel, connection and attention blockers target the actual organ remedy',()=>{
 for(const [change,expected,form,section] of [
  [{fuel:0},'Waiting for fuel','awakening-fuel-a',null],
  [{connection:0},'Disconnected',null,'invasion-command-route'],
  [{attention:0},'Insufficient attention',null,'invasion-command-route'],
 ]){const c=component(),a=awakening(c);if(change.fuel===0)a.maintenance.sources[0].fuelKg=0;Object.assign(c.operating,change);const row=planetaryOrganWork(c,a.stages[0],a);assert.equal(row.status,expected);assert.equal(row.priority,'blocked');if(form)assert.equal(row.target.formId,form);if(section)assert.equal(row.target.section,section);}
});
test('a developing repair retains its own biological clock and does not remature the old tissue',()=>{
 const c=component({mature:true,livingKg:100,matureKg:80,startedAt:0,ageFactor:.9,pendingRepairKg:20,pendingRepairWorkKg:10,pendingRepairAgeFactor:.2,pendingRepairMature:false}),a=awakening(c,{elapsed:500});
 const row=planetaryOrganWork(c,a.stages[0],a);assert.equal(row.mature,false);assert.equal(row.construction.biologicalSeconds,144);assert.equal(row.repairKg,20);assert.equal(row.repairWorkKg,10);
 assert.match(planetaryOrganWorkCard(c,a.stages[0],a),/Older surviving tissue keeps its maturity/);
});
test('disconnected artery work belongs to its payer rather than always the first endpoint',()=>{
 const l={id:'ab',fromId:'a',toId:'b',enabled:false,health:.5,capitalKg:50,pendingCapitalKg:30,constructionWorkKg:20,remainingConstructionWorkKg:40,constructionRateKgPerSecond:0,constructionBroods:[{id:'ba',payerTheaterId:'a',capitalKg:10,workKg:5,readyAt:220},{id:'bb',payerTheaterId:'b',capitalKg:20,workKg:15,readyAt:250}]};
 const v=view({theaters:[theater(),theater('b')],links:[l]}),m=planetaryDecisionModel(v,'b'),r=m.work.find(w=>w.kind==='artery');
 assert.equal(r.id,'artery:ab:b');assert.equal(r.status,'Disconnected');assert.deepEqual(r.cohortIds,['bb']);assert.equal(r.construction.requiredKg,40);assert.equal(r.construction.doneKg,15);assert.equal(r.construction.biologicalSeconds,150);assert.equal(r.target.section,'invasion-artery-ab');assert.equal(r.target.theaterId,'b');
 assert(!m.work.some(w=>w.id==='artery:ab:a'));assert.equal(m.stop,r.reason);
});
test('a newly purchased artery is developing, not falsely severed because active capital is zero',()=>{
 const v=view({links:[{id:'ab',fromId:'a',toId:'b',enabled:true,designCapitalKg:0,health:0,capitalKg:0,pendingCapitalKg:10,constructionWorkKg:20,remainingConstructionWorkKg:0,constructionRateKgPerSecond:0,constructionBroods:[{id:'ba',payerTheaterId:'a',capitalKg:10,workKg:20,readyAt:220}]}]});
 const r=planetaryRegionalWork(v)[0];assert.equal(r.status,'Growing');assert.equal(r.construction.biologicalSeconds,120);
});
test('stalled ordered feeding and captive processing do not enter Already progressing',()=>{
 const v=view({theaters:[theater('a',{stockKg:200,processingRateKgPerSecond:0,standingHarvest:{enabled:true,processedKg:20,limitKg:100},processingOrder:{requestedPeople:10,processedPeople:2},harvestAccess:{ok:false,reason:'The held source is exhausted.'}})]});
 const m=planetaryDecisionModel(v,'a');for(const r of m.work){assert.equal(r.priority,'blocked');assert.notEqual(r.status,'Ordered');}assert(m.entries.find(r=>r.id==='source:a').priority==='blocked');
 const jobs=m.work;assert.equal(jobs.find(r=>r.kind==='feeding').target.formId,'assault-a');assert.equal(jobs.find(r=>r.kind==='processing').target.formId,'process-a');
});
test('an aggregate body processing rate does not prove both simultaneous orders are progressing',()=>{
 const v=view({theaters:[theater('a',{processingRateKgPerSecond:20,standingHarvest:{enabled:true,processedKg:20,limitKg:100},processingOrder:{requestedPeople:10,processedPeople:2}})]});
 const rs=planetaryRegionalWork(v);assert(rs.every(r=>r.priority==='decision'));assert(rs.every(r=>r.status==='Sharing processing work'));
});
test('named, earlier-region and coarse source actions remain distinct; no undiscovered source leaks',()=>{
 const t=theater('a',{nativeRemainder:{domainId:'shared',name:'Old Africa',stockKg:40,captured:3},namedSites:[{siteId:'secret',discovered:false,name:'Hidden place',population:12345678},{siteId:'town',discovered:true,name:'Town',controlled:true,feedstockKg:1,captured:2,garrison:{reservationId:'guard',arrived:true,supplied:true}}],captured:4});
 const html=planetaryDecisionPanel(view({theaters:[t]}),'a');for(const target of ['process-a','process-remainder-a','process-named-town'])assert.ok(html.includes(`data-invasion-prepare="${target}"`));assert.doesNotMatch(html,/Hidden place|12345678|12,345,678|secret/);
});
test('regional duplicate source is one account; already ordered regional feeding points to its job',()=>{
 const r={domainId:'shared',stockKg:10},v=view({theaters:[theater('a',{nativeRemainder:r,standingHarvest:{enabled:true,sourceDomainId:'shared',limitKg:10,processedKg:1},processingRateKgPerSecond:0}),theater('b',{nativeRemainder:r})]});
 const m=planetaryDecisionModel(v,'a');assert.equal(m.entries.filter(e=>e.id==='regional:shared').length,1);assert.match(m.entries.find(e=>e.id==='regional:shared').action,/invasion-feeding-order-a-regional-shared/);
});
test('cargo keeps an exact owner, both affected regions, and its real wait reason',()=>{
 const v=view({theaters:[theater(),theater('b')],shipments:[{id:'cargo',fromId:'a',toId:'b',status:'travelling',transportPhase:'loading',remainingLoadingKg:50,loadingCapacityKgPerSecond:0,transportReason:'No loading capacity.',amountKg:100}]});
 const r=planetaryDecisionModel(v,'b').work[0];assert.equal(r.id,'shipment:cargo');assert.equal(r.priority,'blocked');assert.equal(r.target.section,'invasion-shipment-cargo');assert.equal(r.target.theaterId,'a');
});
test('paid substrate orders and their critical-path estimate do not become duplicate jobs',()=>{
 const v=view({parallelWork:{criticalPath:[{theaterId:'a',remainingRawKg:200,seconds:100}]},substrate:{nodes:[{theaterId:'a',paused:true,orders:[{id:'ore',status:'working',requestedKg:200,processedKg:20,stopAction:{id:'stop-ore'}}],projects:[{id:'plant',status:'working',units:1,requiredWorkKg:100,workKg:40,readyAt:200}]}]}});
 const rs=planetaryRegionalWork(v);assert.equal(rs.length,2);assert(rs.every(r=>r.priority==='blocked'));assert.equal(rs.find(r=>r.kind==='substrate-order').target.formId,'substrate-a-stop-ore');assert.equal(rs.find(r=>r.kind==='substrate-project').construction.remainingKg,60);
});
test('every paid row has an exact action or an explicit missing-control reason, never generic orders-start',()=>{
 const v=view({theaters:[theater('a',{constructionCommitments:[{owner:'cognition',name:'Strategic plans'}]})],operations:[{id:'raid',kind:'assault',sourceTheaterId:'a',targetTheaterId:'b',status:'fighting'}],neuralSupport:{holders:[{id:'unknown-holder',developingGrownKg:10}]},awakening:awakening()});
 for(const r of planetaryRegionalWork(v)){assert.ok(r.id);assert.ok(r.target.formId||r.target.section||r.target.siteId||r.target.unavailable);assert.notEqual(r.target.section,'invasion-orders-start');}assert.match(planetaryWorkAction(planetaryRegionalWork(v).find(r=>r.kind==='support').target),/no reported local control/);
});
test('exact navigation reveals keyed disclosures and forms without overwriting edits',()=>{
 const outer={tagName:'DETAILS',open:false,parentElement:null},form={dataset:{invasionFormId:'priority-a'},parentElement:outer,scrollIntoView(){this.scrolled=true},focus(){this.focused=true}},root={getElementById(){return null},querySelectorAll(){return [form]}};
 assert.equal(revealRegionalWorkTarget(root,'priority-a'),form);assert.equal(outer.open,true);assert.equal(form.focused,true);assert.equal(revealRegionalWorkTarget(root,'missing'),null);
 const field={type:'number',dataset:{invasionField:'amountKg'},value:'123.456',tagName:'INPUT'};form.querySelectorAll=selector=>selector==='[data-invasion-field]'?[field]:[];form.querySelector=()=>null;
 assert.equal(planetaryInvasionPrepareExistingForm(root,'priority-a',{}),true);assert.equal(field.value,'123.456');
 assert.deepEqual(regionalWorkDisclosures('b','invasion-artery-ab'),['manual-front-b']);assert(regionalWorkDisclosures('a','invasion-shipment-cargo').includes('invasion-theater-account'));
});
test('main screen has one decision summary and direct paid anchors, with no automatic orders',()=>{
 const v=view({theaters:[theater('a',{broods:[{id:'b',readyAt:180}],immatureKg:20,maturingWorkKg:10,remainingMaturationWorkKg:30})]});
 const html=planetaryInvasionPanel(v,{selectedId:'a',expanded:new Set()});assert.equal((html.match(/class="operations-decision"/g)||[]).length,1);assert.doesNotMatch(html,/· orders and supply<\/h2>/);assert.match(html,/data-invasion-prepare="priority-a"/);
 const panel=planetaryDecisionPanel(v,'a');assert.doesNotMatch(panel,/data-action=|data-invasion-review=/);
});
test('forecast parent opens lazily and named page switches update only disclosure state',()=>{
 const app=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8'),ui=fs.readFileSync(new URL('../src/planetary-invasion-ui.js',import.meta.url),'utf8');
 assert.match(ui,/data-lazy-disclosure="neural-support-/);assert.match(app,/paid-forecast-page-/);assert.match(app,/expandedDisclosures.delete\(peer.dataset.key\)/);
 const handler=app.slice(app.indexOf("document.addEventListener('toggle'"),app.indexOf("document.addEventListener('click'",app.indexOf("document.addEventListener('toggle'")));assert.doesNotMatch(handler,/command\(|state.paused=/);
});
test('an actually advancing partial-factor job is constrained rather than falsely stopped',()=>{
 const st=regionalWorkState({attention:.4,rate:10,operating:.4,working:true});assert.equal(st.status,'Working at 40%');assert.equal(st.priority,'progressing');assert.equal(st.constraint,'Insufficient attention');
 const stopped=regionalWorkState({attention:0,rate:0,remainingWork:10});assert.equal(stopped.priority,'blocked');assert.equal(stopped.status,'Insufficient attention');
});

test('a fueled active column waiting on shared passage work is blocked, not Already progressing',()=>{
 const reason='Waiting for actual shared passage aperture/loading work; the paid column has not departed.';
 for(const status of ['deploying','returning'])for(const operatingFactor of [1,.4]){
  const v=view({theaters:[theater(),theater('b')],operations:[{id:'column',kind:'assault',status,sourceTheaterId:'a',targetTheaterId:'b',allocation:{fuelKg:200},operatingFactor,travelProgressSeconds:75,progressKm2:2,reason}]});
  const before=structuredClone(v),m=planetaryDecisionModel(v,'b'),r=m.work.find(w=>w.id==='operation:column'),html=planetaryDecisionPanel(v,'b');
  assert.equal(r.status,'Blocked');assert.equal(r.priority,'blocked');assert.equal(r.reason,reason);assert.equal(m.stop,reason);
  assert.equal(r.target.section,'invasion-operation-column');assert.equal(r.target.theaterId,'a');
  assert.match(html,/Already progressing \(0\)/);assert.match(html,/data-section="invasion-operation-column"/);assert.deepEqual(v,before);
 }
});
test('active operation phases and cumulative totals alone never establish current progress',()=>{
 for(const status of ['deploying','preparing','fighting','custody','returning']){
  const v=view({operations:[{id:'column',kind:'assault',status,sourceTheaterId:'a',targetTheaterId:'a',allocation:{fuelKg:200},travelProgressSeconds:75,progressKm2:2,capturedPeople:10}]});
  const r=planetaryRegionalWork(v).find(w=>w.id==='operation:column');
  assert.equal(r.status,'Progress not reported');assert.equal(r.priority,'decision');
  v.operations[0].allocation.fuelKg=0;assert.equal(planetaryRegionalWork(v)[0].status,'Waiting for fuel');
 }
});
