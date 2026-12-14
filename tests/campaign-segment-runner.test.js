import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,advanceRealtime,realtimeStepSeconds,restoreGame,quotePlanetaryDevelopment} from '../src/engine.js';
import {runSegment,checkpointEnvelope,restoreSegmentCheckpoint} from '../scripts/helpers/campaign-segment-runner.mjs';
import {anatomy} from './helpers/mobility-fixture.js';
import {planetaryDevelopmentComplete} from '../src/planetary-development.js';
function fake({advance,act:action,clock=()=>0}={}) {
  const state={elapsed:0,paused:false,projects:[],ending:null};const calls=[];let saved;
  const runtime={canAdvance:s=>!s.paused&&!s.decision,blocked:s=>!!s.decision,validate:()=>{},act:(s,a,p)=>{calls.push(a);return action?.(s,a,p) || {ok:true};},advance:s=>{s.elapsed+=.25;advance?.(s);}};
  return {state,calls,run:plan=>runSegment(state,plan,{runtime,now:clock,onCheckpoint:(s,r)=>{saved={state:structuredClone(s),report:r};}}),saved:()=>saved};
}
test('stops on decision at first native boundary, never executes later commands',()=>{
  const f=fake({advance:s=>{s.decision=true;}}),r=f.run({actions:[{action:'later',at:.25}],maxSteps:10});
  assert.equal(r.report.reason,'decision');assert.equal(r.report.steps,1);assert.deepEqual(f.calls,[]);assert.equal(f.saved().state.elapsed,.25);
});
test('checks milestones between commands at the same instant',()=>{
  const f=fake({act:s=>{s.target=true;return {ok:true};}}),r=f.run({actions:[{action:'first'},{action:'must-not-run'}],milestones:[{id:'target',path:'target',equals:true}]});
  assert.equal(r.report.reason,'milestone');assert.deepEqual(f.calls,['first']);assert.equal(r.report.steps,0);
});
test('ending wins before action or milestone and failure always checkpoints',()=>{
  const f=fake();f.state.ending={kind:'extinction'};assert.equal(f.run({actions:[{action:'no'}]}).report.reason,'ending');assert.deepEqual(f.calls,[]);
  const g=fake({act:()=>({ok:false,message:'Blocked'})});assert.equal(g.run({actions:[{action:'bad'}]}).report.reason,'failure');assert.equal(g.saved().report.steps,0);
});
test('expected rejection is explicit and does not continue a script',()=>{
  const f=fake({act:()=>({ok:false})});assert.equal(f.run({actions:[{action:'reject',expectedOk:false},{action:'never'}]}).report.reason,'expected-rejection');assert.deepEqual(f.calls,['reject']);
});
test('pending initial decision requires explicit guarded response',()=>{
  const f=fake({act:s=>{s.decision=false;return {ok:true};}});f.state.decision=true;
  assert.equal(f.run({actions:[{action:'answer'}]}).report.reason,'decision');
  const r=f.run({allowInitialDecisionAction:true,stopAfterActions:true,actions:[{action:'answer',when:{path:'decision',equals:true}}]});assert.equal(r.report.reason,'script-complete');assert.equal(r.report.steps,0);
});
test('fake-clock wall budget, finite steps and watchdog are independent',()=>{
  let clock=0;const f=fake({clock:()=>clock,advance:()=>{clock+=10;}});assert.equal(f.run({maxWallMs:15}).report.steps,2);
  const g=fake();assert.equal(g.run({maxSteps:3}).report.steps,3);
  const h=fake();assert.equal(h.run({watchdogSteps:2}).report.reason,'stalled');assert.equal(h.saved().report.steps,2);
});
test('paid work progress prevents false watchdog while elapsed alone does not',()=>{
  const f=fake({advance:s=>{s.projects[0].progress+=.25;}});f.state.projects=[{id:'paid',progress:0}];const r=f.run({maxSteps:5,watchdogSteps:1});assert.equal(r.report.reason,'budget');assert.equal(r.report.steps,5);
});
test('exceptions checkpoint and arbitrary time commands are rejected before mutation',()=>{
  const f=fake({advance:()=>{throw new Error('Native fault');}});assert.equal(f.run({}).report.reason,'exception');assert(f.saved());
  assert.throws(()=>fake().run({actions:[{action:'next'}]}),/bypass/);assert.throws(()=>fake().run({maxSteps:Infinity}),/finite/);
});
test('pacing rejects assistance requests and assisted checkpoint ancestry',()=>{
  const state=createGame();assert.throws(()=>runSegment(state,{actions:[{action:'build',assist:{maxGrant:1}}]},{mode:'pacing'}),/refuses/);
  assert.throws(()=>runSegment(state,{}, {mode:'pacing',assistance:{externalInputs:[{}]}}),/refuses/);
});
test('native 10x speed still advances exactly one quarter-second and preserves state/order',()=>{
  const state=createGame();assert.equal(act(state,'life-microbe-start',{id:'thaw'}).ok,true);assert.equal(act(state,'speed',{value:10}).ok,true);
  const expected=structuredClone(state);for(let i=0;i<4;i++)advanceRealtime(expected,realtimeStepSeconds(expected));
  const r=runSegment(state,{maxSimSeconds:1,maxSteps:4,watchdogSteps:10});assert.equal(r.report.steps,4);assert.equal(r.report.simulatedSeconds,1);assert.deepEqual(state,expected);
  const envelope=checkpointEnvelope(state,{id:'native-short'},r.report,r.assistance);assert.deepEqual(restoreSegmentCheckpoint(envelope).state,state);
  envelope.state.elapsed++;assert.throws(()=>restoreSegmentCheckpoint(envelope));
});
test('native thaw milestone stops precisely without a later scripted action',()=>{
  const state=createGame();const r=runSegment(state,{actions:[{action:'life-microbe-start',payload:{id:'thaw'}},{action:'not-a-command',at:12}],milestones:[{id:'cell',path:'microbialOrigin.stage',equals:'cell'}],maxSimSeconds:13,maxSteps:52});
  assert.equal(r.report.reason,'milestone');assert.equal(r.report.elapsed,12);assert.equal(r.report.actionsExecuted,1);assert.equal(r.report.fullViewCalls,0);
});
test('scenario conjunction never passes on pre-satisfied auxiliary invariant',()=>{
  const f=fake({act:s=>{s.declined=true;return {ok:true};}});f.state.noLoss=0;
  const r=f.run({actions:[{action:'decline'}],milestonesMode:'all',requireActionsComplete:true,milestones:[{id:'declined',path:'declined',equals:true},{id:'no-loss',path:'noLoss',equals:0}]});
  assert.equal(r.report.reason,'milestone');assert.deepEqual(f.calls,['decline']);
  const g=fake();g.state.arrived=1000000;g.state.loss=1;
  assert.notEqual(g.run({milestonesMode:'all',milestones:[{id:'arrival',path:'arrived',equals:1000000},{id:'no-loss',path:'loss',equals:0}],maxSteps:1}).report.reason,'milestone');
});
test('pacing rejects provenance-labeled assistance even if ledger omitted',()=>{
  assert.throws(()=>runSegment(createGame(),{},{mode:'pacing',provenance:{kind:'assisted'}}),/refuses/);
});

test('exact assisted native quote funds only local deficit and starts real unpaid-time work',()=>{
  // Reuse authored anatomy and research-receipt setup from the development tests.
  // This prepared prerequisite is not claimed as earned playthrough evidence.
  let s=createGame('hollow',{initializeMicrobial:false});s.campaign.act=3;s.discoveries.push('symbiosis');s.elapsed=1000;
  const home=s.sites.find(t=>t.id==='hollow');Object.assign(home,{biomass:1000,reserve:40,baseEnergy:30});
  anatomy(s,'hollow',{cortex:2,feeder:1,solar:2});
  Object.assign(s.livingPlanet.regions.hollow,{harvested:100,regenerated:20});
  assert.equal(act(s,'research',{id:'experienced_metabolism'}).ok,true);
  const research=s.projects.at(-1);research.progress=research.duration;s.elapsed+=research.duration;
  s.discoveries.push('experienced_metabolism');assert.equal(planetaryDevelopmentComplete(s,research).ok,true);
  s.projects=[];home.biomass=100;s.biomass=100;s=restoreGame(s);
  const payload={siteId:'hollow',id:'patient_metabolism'},quote=quotePlanetaryDevelopment(s,'planetary-development-adapt',payload);
  assert.equal(quote.cost,240);assert.equal(quote.ok,false);
  const before=structuredClone(s),expectedGrant=structuredClone(s);expectedGrant.biomass+=180;expectedGrant.sites.find(t=>t.id==='hollow').biomass+=180;
  let witnessedGrant=false;
  const result=runSegment(s,{actions:[{action:'planetary-development-adapt',payload,assist:{maxGrant:180}}],stopAfterActions:true},{onEvent:e=>{if(e.kind==='external-test-resource-grant'){witnessedGrant=true;assert.deepEqual(s,expectedGrant,'Grant changes only exact local and aggregate biomass');}}});
  assert.equal(witnessedGrant,true);assert.equal(result.report.reason,'script-complete');assert.equal(result.report.steps,0);
  assert.equal(result.assistance.totalExternalBiomass,180);assert.equal(result.assistance.externalInputs.length,1);
  const entry=result.assistance.externalInputs[0];assert.equal(entry.amount,180);assert.equal(entry.beforeBalance,100);assert.equal(entry.afterBalance,280);
  assert.equal(s.sites.find(t=>t.id==='hollow').biomass,40);assert.equal(s.stats.spent-before.stats.spent,240);
  const project=s.projects.at(-1);assert.equal(project.cost,240);assert.equal(project.progress,0);assert.equal(project.duration,110);
  assert.equal(s.planetaryDevelopment.receipts.at(-1).status,'building');assert.equal(s.elapsed,before.elapsed);
  assert.deepEqual(s.sites.map(t=>t.population),before.sites.map(t=>t.population));assert.deepEqual(s.governance,before.governance);
  assert.deepEqual(s.discoveries,before.discoveries);assert.deepEqual(s.fleet,before.fleet);assert.deepEqual(s.ending,before.ending);
  assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('ending boundary is not successful unless the declared goal is actually satisfied',()=>{
  const f=fake({advance:s=>{s.ending={kind:'extinction'};}});
  const r=f.run({milestones:[{id:'inheritance',path:'ending.kind',equals:'inheritance'}]});
  assert.equal(r.report.reason,'ending');assert.equal(r.report.completedExpected,false);
  const g=fake({advance:s=>{s.ending={kind:'inheritance'};}});
  assert.equal(g.run({milestones:[{id:'inheritance',path:'ending.kind',equals:'inheritance'}]}).report.completedExpected,true);
});
