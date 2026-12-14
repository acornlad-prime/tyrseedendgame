import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createGame,restoreGame,act as nativeAct} from '../src/engine.js';
import {advanceUntilAction as act,advanceUntilQuote as quote,advanceUntilView,restoreAdvanceUntil} from '../src/advance-until.js';
import {advanceUntilPanel} from '../src/advance-until-ui.js';
import {selectCampaignScenarios} from '../scripts/helpers/campaign-checkpoint-catalog.mjs';

// Authored owner boundary, not an earned checkpoint. Only the callback changes
// work, tissue or material; the wait wrapper must preserve those exact changes.
function boundary({duration=.5}={}){
 const s=createGame('hollow'),site=s.sites.find(t=>t.id==='hollow');
 const p={id:'wait-status-project',kind:'build',target:'feeder',name:'Feeding tendrils',siteId:site.id,cost:18,progress:0,duration};
 s.projects.push(p);let known=true,calls=0;const warnings=[];
 const api={observedThreats:()=>warnings,targetKnown:(state,target)=>{
  const id=target.siteId||state.projects.find(p=>'work:project:'+p.id===target.ref)?.siteId;
  const owner=state.sites.find(t=>t.id===id);return known&&!!owner?.owned&&!owner.ruined;
 },stepQuarter:state=>{
  calls++;state.elapsed+=.25;const project=state.projects.find(q=>q.id===p.id);if(!project)return;
  project.progress=Math.min(project.duration,project.progress+.25);site.biomass-=.125;
  if(project.progress>=project.duration){state.projects=state.projects.filter(q=>q!==project);site.organs.feeder++;site.organCosts.feeder.push(project.cost);state.log.push({id:++state.serial,time:state.elapsed,text:`${project.name} is complete.`,tone:'story'});}
 }};
 const payload={kind:'completion',ref:'work:project:'+p.id,maxSeconds:60};
 return {s,site,p,api,payload,warnings,get calls(){return calls;},hide:()=>{known=false;},start:()=>{const r=act(s,'advance-until-start',payload,api);assert(r.ok,r.reason);return r;},next:()=>act(s,'advance-until-step',{},api)};
}
const assertStopped=(f,r,status)=>{assert.equal(r.summary.status,status);assert.equal(r.completed,status==='condition');assert.equal(f.s.paused,true);assert.equal(f.s.advanceUntil.active,null);assert.deepEqual(restoreAdvanceUntil(f.s.advanceUntil,f.s),f.s.advanceUntil);};

test('known exact build completes once from native work and its exact paid anatomy ledger',()=>{
 const f=boundary(),bank=f.site.biomass;f.start();assert(f.next().waiting);const r=f.next();assertStopped(f,r,'condition');
 assert.equal(f.calls,2);assert.equal(f.s.elapsed,.5);assert.equal(f.site.biomass,bank-.25);assert.equal(f.site.organs.feeder,1);assert.deepEqual(f.site.organCosts.feeder,[18]);assert.equal(f.s.projects.length,0);
 assert.deepEqual(r.summary.before,{remainingWork:.5});assert.deepEqual(r.summary.after,{});assert.deepEqual(r.summary.deltas,{});
 assert.match(advanceUntilPanel(advanceUntilView(f.s,f.api)),/Condition reached/);
 const before=structuredClone(f.s);assert.equal(f.next().ok,false);assert.deepEqual(f.s,before);
});

test('unknown and invalid targets never admit a wait or mutate material/time',()=>{
 for(const kind of ['unknown','invalid']){const f=boundary();if(kind==='unknown')f.hide();else f.payload.ref='work:project:missing';const before=structuredClone(f.s);assert.equal(quote(f.s,f.payload,f.api).ok,false);assert.equal(act(f.s,'advance-until-start',f.payload,f.api).ok,false);assert.deepEqual(f.s,before);assert.equal(f.calls,0);}
});

test('missing or cancelled project before a step cannot be declared complete or advance time',()=>{
 for(const cancellation of [false,true]){const f=boundary();f.start();f.s.projects=[];if(cancellation)f.s.log.push({id:++f.s.serial,time:f.s.elapsed,text:'Feeding tendrils cancelled.',tone:'normal'});const before=structuredClone(f.s);const r=f.next();assertStopped(f,r,'blocked');assert.equal(f.calls,0);assert.equal(f.s.elapsed,before.elapsed);assert.equal(f.site.biomass,before.sites[0].biomass);}
});

test('disappearance, stale or unrelated receipt and incomplete work do not prove completion',()=>{
 for(const caseId of ['disappearance','stale','unrelated','incomplete']){
  const f=boundary({duration:.25});if(caseId==='stale')f.s.log.push({id:++f.s.serial,time:.25,text:'Feeding tendrils is complete.',tone:'story'});
  f.api.stepQuarter=s=>{s.elapsed+=.25;f.p.progress=caseId==='incomplete'?0:f.p.duration;s.projects=[];if(['unrelated','incomplete'].includes(caseId))s.log.push({id:++s.serial,time:s.elapsed,text:caseId==='unrelated'?'Sensory tissue is complete.':'Feeding tendrils is complete.',tone:'story'});};
  f.start();const r=f.next();assertStopped(f,r,'blocked');assert.deepEqual(r.summary.after,{});assert.equal(f.site.organs.feeder,0);
 }
});

test('same-name completion elsewhere and non-build early exit cannot certify the selected project',()=>{
 for(const kind of ['build','reabsorb','colonize']){const f=boundary({duration:.25});f.p.kind=kind;const other=f.s.sites.find(t=>t.id==='marsh');
  f.api.stepQuarter=s=>{s.elapsed+=.25;f.p.progress=f.p.duration;s.projects=[];other.organs.feeder++;other.organCosts.feeder.push(18);s.log.push({id:++s.serial,time:s.elapsed,text:'Feeding tendrils is complete.',tone:'story'});};
  f.start();assertStopped(f,f.next(),'blocked');assert.equal(f.site.organs.feeder,0);assert.equal(other.organs.feeder,1);
 }
});

test('simultaneous same-site builds match their original identity, count and ordered paid costs',()=>{
 const f=boundary({duration:.25}),second={...f.p,id:'another-paid-build',cost:23};f.s.projects.push(second);
 f.api.stepQuarter=s=>{s.elapsed+=.25;for(const p of s.projects){p.progress=p.duration;f.site.organs.feeder++;f.site.organCosts.feeder.push(p.cost);}s.projects=[];};
 f.start();assertStopped(f,f.next(),'condition');assert.equal(f.site.organs.feeder,2);assert.deepEqual(f.site.organCosts.feeder,[18,23]);
});

test('anatomy ledger mismatches and same-id replacement work never become success',()=>{
 for(const kind of ['cost','count','prefix','replacement']){const f=boundary({duration:.25});f.site.organs.feeder=1;f.site.organCosts.feeder=[17];const step=f.api.stepQuarter;
  f.api.stepQuarter=s=>{step(s);if(kind==='cost')f.site.organCosts.feeder[1]=19;else if(kind==='count')f.site.organs.feeder++;else if(kind==='prefix')f.site.organCosts.feeder[0]=16;else s.projects.push({...f.p,progress:0});};
  f.payload.maxSeconds=.25;f.start();assertStopped(f,f.next(),kind==='replacement'?'budget':'blocked');
 }
});

test('actual completion still fails closed after lost current knowledge or ownership',()=>{
 for(const kind of ['knowledge','ownership','ruined']){const f=boundary({duration:.25}),step=f.api.stepQuarter;f.api.stepQuarter=s=>{step(s);if(kind==='knowledge')f.hide();else if(kind==='ownership')f.site.owned=false;else f.site.ruined=true;};f.start();const r=f.next();assertStopped(f,r,'blocked');assert.match(r.message,/no longer currently known/);assert.equal(f.site.organs.feeder,1);assert.deepEqual(r.summary.after,{});assert.equal(f.s.elapsed,.25);}
});

test('still-existing work that becomes unknown is not treated as disappeared completion',()=>{
 const f=boundary(),step=f.api.stepQuarter;f.api.stepQuarter=s=>{step(s);f.hide();};f.start();const r=f.next();assertStopped(f,r,'blocked');assert.equal(f.s.projects[0],f.p);assert.equal(f.p.progress,.25);assert.equal(f.site.organs.feeder,0);
});

test('project retained for a genuine support blocker is not complete despite full progress',()=>{
 const f=boundary({duration:.25});f.api.stepQuarter=s=>{s.elapsed+=.25;f.p.progress=f.p.duration;f.p.blockedReason='Original support is unavailable.';};f.payload.maxSeconds=.25;f.start();const r=f.next();assertStopped(f,r,'budget');assert.equal(f.s.projects[0],f.p);assert.equal(f.site.organs.feeder,0);
});

test('decision, new threat and incomplete native quarter-step take precedence over completion',()=>{
 for(const kind of ['decision','ending','threat','clock']){const f=boundary({duration:.25}),step=f.api.stepQuarter;f.api.stepQuarter=s=>{step(s);if(kind==='decision')s.event={id:'needs-choice'};else if(kind==='ending')s.ending={kind:'extinction'};else if(kind==='threat')f.warnings.push({id:'new-warning',message:'A newly observed threat.'});else s.elapsed-=.125;};f.start();assertStopped(f,f.next(),kind==='clock'?'blocked':kind==='ending'?'decision':kind);assert.equal(f.site.organs.feeder,1);assert.equal(f.calls,1);}
});

test('cancel, budget, paused restore and stall retain bounded time and paid work',()=>{
 const cancelled=boundary();cancelled.start();assertStopped(cancelled,act(cancelled.s,'advance-until-cancel',{},cancelled.api),'cancelled');assert.equal(cancelled.calls,0);assert.equal(cancelled.s.projects[0],cancelled.p);
 const budget=boundary();budget.payload.maxSeconds=.25;budget.start();assertStopped(budget,budget.next(),'budget');assert.equal(budget.calls,1);assert.equal(budget.p.progress,.25);
 const resumed=boundary();resumed.start();assert(resumed.next().waiting);resumed.s.advanceUntil=restoreAdvanceUntil(JSON.parse(JSON.stringify(resumed.s.advanceUntil)),resumed.s);assert.equal(resumed.s.paused,true);assert.equal(resumed.calls,1);assertStopped(resumed,resumed.next(),'condition');assert.equal(resumed.s.elapsed,.5);
 const stalled=boundary();stalled.api.stepQuarter=s=>{s.elapsed+=.25;};stalled.start();let r;for(let i=0;i<120;i++)r=stalled.next();assertStopped(stalled,r,'blocked');assert.match(r.message,/no progress for 30 game seconds/);assert.equal(stalled.s.elapsed,30);assert.equal(stalled.p.progress,0);
});

test('missing knowledge callback and an already stopped historical summary never acquire success',()=>{
 const f=boundary({duration:.25});f.start();delete f.api.targetKnown;assertStopped(f,f.next(),'ended');
 const historical=boundary();historical.start();historical.s.projects=[];assertStopped(historical,historical.next(),'blocked');const saved=structuredClone(historical.s);assert.equal(historical.next().ok,false);assert.deepEqual(historical.s,saved);
});

test('ordinary project mapping selects this reusable owner boundary without a broad campaign',()=>{
 const selection=selectCampaignScenarios(['src/advance-until.js']);assert.deepEqual(selection.unmapped,[]);assert(selection.focusedTests.includes('tests/advance-project-completion-v072.test.js'));
});

// Optional exact paid input. Run once for changed-behavior evidence, separately
// from the immutable paired result. Never generate or alter an earned fixture.
const paidInput=process.env.LH_V072_PAID_PROJECT_CHECKPOINT;
test('exact paid p10 diagnostic reaches correct completion with no new payment or extra step',{skip:!paidInput},()=>{
 const bytes=readFileSync(paidInput),raw=JSON.parse(bytes),s=restoreGame(raw);assert.deepEqual(s,raw);
 assert.equal(s.elapsed,449.75);assert.equal(s.paused,true);assert.equal(s.advanceUntil.active,null);const p=s.projects.find(p=>p.id==='p10');assert(p);assert.equal(p.kind,'build');assert.equal(p.target,'feeder');assert.equal(p.progress,0);assert.equal(p.duration,14);assert.equal(p.cost,18);
 const oldLast=structuredClone(s.advanceUntil.last),before=structuredClone(s),sourceSha256=createHash('sha256').update(readFileSync(new URL('../src/advance-until.js',import.meta.url))).digest('hex');
 assert(nativeAct(s,'advance-until-start',{kind:'completion',ref:'work:project:p10',maxSeconds:14}).ok);let r,calls=0,penultimate;do{penultimate=structuredClone(s);r=nativeAct(s,'advance-until-step');calls++;assert(calls<=56);}while(r.waiting);
 assert.equal(r.summary.status,'condition');assert.equal(r.completed,true);assert.equal(s.elapsed,463.75);assert.equal(calls,56);assert.equal(s.paused,true);assert.equal(s.projects.length,0);const site=s.sites.find(t=>t.id==='hollow');assert.equal(site.organs.feeder,1);assert.equal(site.organCosts.feeder.at(-1),18);assert.deepEqual(restoreGame(s),s);
 assert.equal(before.advanceUntil.last.status,oldLast.status);assert.match(advanceUntilPanel(advanceUntilView(s)),/Condition reached/);
 const terminalInput=process.env.LH_V072_PAIRED_TERMINAL;let terminalComparison=null;
 if(terminalInput){const terminalBytes=readFileSync(terminalInput),original=JSON.parse(terminalBytes),expected=structuredClone(original),actual=structuredClone(s);delete expected.advanceUntil;delete actual.advanceUntil;assert.deepEqual(actual,expected,'only the bounded-wait result differs from the original paired terminal');assert.equal(original.advanceUntil.last.status,'blocked');terminalComparison={input:terminalInput,sha256:createHash('sha256').update(terminalBytes).digest('hex'),outsideWaitStateEqual:true,originalStatus:original.advanceUntil.last.status};}
 assert.equal(penultimate.elapsed,463.5);assert.equal(penultimate.projects.find(p=>p.id==='p10').progress,13.75);assert.deepEqual(restoreGame(penultimate),penultimate);
 const penultimateBytes=JSON.stringify(penultimate)+'\n',penultimateSha256=createHash('sha256').update(penultimateBytes).digest('hex');
 const report={kind:'separate-changed-behavior-native-diagnostic',input:paidInput,inputSha256:createHash('sha256').update(bytes).digest('hex'),advanceUntilSourceSha256:sourceSha256,startElapsed:before.elapsed,endElapsed:s.elapsed,nativeSeconds:s.elapsed-before.elapsed,quarterSteps:calls,penultimate:{elapsed:penultimate.elapsed,sha256:penultimateSha256,kind:'separate-diagnostic-derived-exact-native-state',remainingNativeSeconds:.25},terminalComparison,summary:r.summary,outputStateSha256:createHash('sha256').update(JSON.stringify(s)).digest('hex'),pairedEvidenceReplaced:false};
 if(process.env.LH_V072_DIAGNOSTIC_OUTPUT){writeFileSync(process.env.LH_V072_DIAGNOSTIC_OUTPUT,JSON.stringify(report,null,2)+'\n');writeFileSync(process.env.LH_V072_DIAGNOSTIC_OUTPUT.replace(/\.json$/,'.pre-final.json'),penultimateBytes);}
});
