import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,getView,restoreGame,ORGANS} from '../src/engine.js';
import {findWaitTarget,selectedWaitBlocker,selectedWaitOutcome} from '../src/project-wait.js';
import {hungerSovereigntyTick,hungerSovereigntyEffects} from '../src/hunger-sovereignty.js';
import {advanceUntilAction} from '../src/advance-until.js';
import {knowledgeWorkPanel,presentationWaitTargets} from '../src/knowledge-presentation-ui.js';
const at=(s,id='hollow')=>s.sites.find(t=>t.id===id);
// Explicit authored support boundary. The policy is then paid and advanced by
// its real command/clock owners; no completed transition is supplied.
function fixture(){
 const s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=2;s.flags={encounter:true,echo:true,pactOffered:true};s.actors.directorate.defeated=true;
 at(s).biomass=1000;return s;
}
function fund(s,id='conversion',kind='strategy',sourceId='hollow'){
 const before=at(s,sourceId).biomass,r=act(s,'life-hunger-policy-'+kind,{id,sourceId});assert(r.ok,r.message);
 const p=s.hungerSovereignty.pending;assert.equal(at(s,sourceId).biomass,before-p.cost);return 'policy:'+p.id;
}
test('paid Total conversion appears in native, received and selectable work without a second allocation',()=>{
 const s=fixture(),ref=fund(s),p=s.hungerSovereignty.pending,before=structuredClone(s),v=getView(s,{includePlanning:false}),row=v.presentation.work.find(w=>w.ref===ref);
 assert.match(findWaitTarget(s,ref).name,/Total conversion transition at Collins Glacier core/);
 assert.equal(row.cost,160);assert.equal(row.progress,0);assert.equal(row.duration,120);assert.equal(row.unit,'supplied seconds');assert.equal(row.siteId,p.sourceId);assert.equal(row.wait.ref,ref);assert.equal(row.wait.reason,'');assert.equal(row.cancel.action,'life-hunger-policy-cancel');
 assert(presentationWaitTargets(s,v).some(w=>w.ref===ref));const html=knowledgeWorkPanel(s,v);assert.match(html,/Total conversion transition/);assert.match(html,/160 kg committed/);assert.match(html,/Wait for this work/);assert.equal(hungerSovereigntyEffects(s,at(s)).serviceDemand,1);assert.deepEqual(s,before,'all projections remain read-only');
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
test('selected policy wait follows all 120 native supplied seconds and charges no duplicate commitment',()=>{
 const s=fixture(),ref=fund(s),paid=s.hungerSovereignty.committed,target=findWaitTarget(s,ref);s.paused=true;
 const first=act(s,'wait-project',{id:ref,seconds:.25});assert.equal(first.waiting,true);assert.equal(s.elapsed,.25);assert.equal(s.hungerSovereignty.pending.progress,.25);assert.equal(s.hungerSovereignty.strategy,null);
 const final=act(s,'wait-project',{id:ref,seconds:120});assert.equal(final.completed,true);assert.equal(final.interrupted,false);assert.equal(s.elapsed,120);assert.equal(s.paused,true);assert.equal(s.hungerSovereignty.pending,null);assert.equal(s.hungerSovereignty.strategy,'conversion');assert.equal(s.hungerSovereignty.committed,paid);assert.equal(s.hungerSovereignty.history.length,1);assert.equal(findWaitTarget(s,ref),undefined);assert.equal(selectedWaitOutcome(s,target).completed,true);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
test('zero service stops before time; partial service remains waitable and lost authority stops',()=>{
 const s=fixture(),ref=fund(s),target=findWaitTarget(s,ref),before=s.elapsed;
 assert.equal(selectedWaitBlocker(s,target,{siteRates:{hollow:{service:.2,maintenanceFactor:.5}}}),'');
 at(s).baseEnergy=0;const v=getView(s,{includePlanning:false});assert.match(v.presentation.work.find(w=>w.ref===ref).wait.reason,/maintenance and service energy/);const r=act(s,'wait-project',{id:ref,seconds:30});assert.equal(r.interrupted,true);assert.equal(s.elapsed,before);assert.equal(s.hungerSovereignty.pending.progress,0);
 at(s).owned=false;assert.match(selectedWaitBlocker(s,target,{siteRates:{hollow:{service:1,maintenanceFactor:1}}}),/lawful command/);
});
test('cancellation/abandonment remain terminal failures rather than successful policy adoption',()=>{
 for(const action of ['life-hunger-policy-cancel','life-hunger-policy-abandon']){
  const s=fixture(),ref=fund(s),target=findWaitTarget(s,ref);assert(act(s,action).ok);const outcome=selectedWaitOutcome(s,target);
  assert.equal(outcome.completed,false);assert.equal(outcome.interrupted,true);assert.match(outcome.message,/previous policy remains in force/);assert.equal(s.hungerSovereignty.strategy,null);assert.equal(findWaitTarget(s,ref),undefined);
 }
});
test('government transitions use the same exact paid source and retained result',()=>{
 const s=fixture(),ref=fund(s,'unified','government'),target=findWaitTarget(s,ref);assert.match(target.name,/Unified Mind/);assert.equal(target.duration,75);assert.equal(target.record.cost,100);assert.equal(target.siteId,'hollow');
 s.elapsed+=75;hungerSovereigntyTick(s,{siteRates:{hollow:{service:1,maintenanceFactor:1}}},75);assert.equal(selectedWaitOutcome(s,target).completed,true);assert.equal(s.hungerSovereignty.government,'unified');
});
test('bounded policy completion checks its real retained receipt, not disappearance alone',()=>{
 const s=fixture(),ref=fund(s),p=s.hungerSovereignty.pending;for(let i=0;i<479;i++){s.elapsed+=.25;hungerSovereigntyTick(s,{siteRates:{hollow:{service:1,maintenanceFactor:1}}},.25);}
 const api={observedThreats:()=>[],stepQuarter:s=>{s.elapsed+=.25;hungerSovereigntyTick(s,{siteRates:{hollow:{service:1,maintenanceFactor:1}}},.25);}};
 assert(advanceUntilAction(s,'advance-until-start',{kind:'completion',ref:'work:'+ref,maxSeconds:1},api).ok);const result=advanceUntilAction(s,'advance-until-step',{},api);assert.equal(result.summary.status,'condition');assert.match(result.message,/new policy is now in force/);assert.equal(p.progress,120);assert.equal(s.elapsed,120);
});
test('separated paying body preserves only its known commitment, not live work or actionable waits',()=>{
 const s=fixture();Object.assign(at(s,'marsh'),{owned:true,discovered:true,biomass:1000,baseEnergy:30});for(const id of ['hollow','marsh']){at(s,id).organs.cortex=1;at(s,id).organCosts.cortex=[ORGANS.find(o=>o.id==='cortex').cost];}s.discoveries.push('rooting');
 const ref=fund(s,'conversion','strategy','marsh'),isolate=act(s,'mind-isolate',{siteId:'marsh'});assert(isolate.ok,isolate.message);
 const v=getView(s,{includePlanning:false}),row=v.presentation.work.find(w=>w.ref===ref);assert(row);assert.equal(row.progress,null);assert.equal(row.information.current,false);assert(row.wait.reason);assert(row.cancel.reason);assert(!presentationWaitTargets(s,v).some(w=>w.ref===ref));
});
