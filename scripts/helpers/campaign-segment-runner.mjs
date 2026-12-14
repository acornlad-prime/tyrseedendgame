/** Bounded test-only native segments. No captain, story policy, or full view projection. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {act, advanceRealtime, realtimeStepSeconds, canAdvanceRealtime, restoreGame, SAVE_VERSION, quotePlanetaryDevelopment} from '../../src/engine.js';
import {resourceInvariants} from '../../tests/helpers/campaign-player.js';
import {grantSiteBiomass, VALIDATION_MODE} from './resource-assisted-continuation.mjs';
export const SEGMENT_FORMAT = 'long-hunger-campaign-segment';
export const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function readPath(state, path) {
  assert(typeof path === 'string' && /^[A-Za-z0-9_.:-]+$/.test(path), 'Use a bounded state path');
  assert(!path.split('.').some(p => ['__proto__','prototype','constructor'].includes(p)));
  return path.split('.').reduce((value, key) => value?.[key], state);
}
export function matches(state, predicate) {
  const value = readPath(state, predicate.path);
  if (Object.hasOwn(predicate, 'equals')) return JSON.stringify(value) === JSON.stringify(predicate.equals);
  if (Object.hasOwn(predicate, 'gte')) return typeof value === 'number' && value >= predicate.gte;
  if (Object.hasOwn(predicate, 'includes')) return Array.isArray(value) && value.includes(predicate.includes);
  throw new Error('Milestone needs equals, gte, or includes');
}
export function observeSegment(state, progressPaths = []) {
  // Only relevant paid work and requested narrow paths. Elapsed time alone is not progress.
  return JSON.stringify({stage: state.microbialOrigin?.stage, projects: state.projects?.map(p => [p.id,p.progress,p.blockedReason]), microbial: state.microbialOrigin?.jobs?.map(p => [p.id,p.progress,p.status]), selected: progressPaths.map(p => readPath(state,p))});
}
const native = {
  act, blocked: s => !canAdvanceRealtime({...s,paused:false}), advance: s => advanceRealtime(s,realtimeStepSeconds(s)), canAdvance: canAdvanceRealtime,
  validate: s => { resourceInvariants(s); assert.deepEqual(restoreGame(structuredClone(s)),s,'Checkpoint must round-trip without repair'); }
};
/** Only this explicitly supported quote family can receive exact economic deficits. */
export function assistExactDeficit(state, instruction, ledger, log) {
  assert(['planetary-development-adapt','planetary-development-undertake'].includes(instruction.action),'No assistance for unquoted actions');
  const q = quotePlanetaryDevelopment(state,instruction.action,instruction.payload || {});
  const site = state.sites.find(s => s.id === q?.siteId);
  assert(site && Number.isFinite(q.cost) && q.cost >= 0,'Native quote must name a local cost');
  const amount = Math.max(0,q.cost + Math.max(0,site.reserve || 0) - site.biomass);
  if (!amount) return;
  assert(Number.isFinite(instruction.assist.maxGrant) && amount <= instruction.assist.maxGrant,'Exact deficit exceeds assistance cap');
  // Prove the same native quote becomes legal without changing any rights or receipts.
  const probe = structuredClone(state); const t = probe.sites.find(s => s.id === site.id);
  t.biomass += amount; probe.biomass += amount;
  const funded = quotePlanetaryDevelopment(probe,instruction.action,instruction.payload || {});
  assert(funded.ok,`Non-economic blocker cannot be assisted: ${funded.reason}`);
  return grantSiteBiomass({state,record:{validationMode:VALIDATION_MODE,assistance:ledger},log,save(){}}, {siteId:site.id,amount,reason:`Exact quoted deficit for ${instruction.action}; native work still required`});
}
export function checkpointEnvelope(state, provenance, report, assistance) {
  native.validate(state);
  return {format:SEGMENT_FORMAT,version:1,saveVersion:SAVE_VERSION,provenance,validationMode:report.mode === 'pacing' ? 'unassisted-pacing-segment-not-full-campaign' : 'functional-segment-not-earned-pacing',stateSha256:hash(state),state,report,assistance};
}
export function restoreSegmentCheckpoint(record) {
  assert.equal(record.format,SEGMENT_FORMAT); assert.equal(record.version,1); assert.equal(record.saveVersion,SAVE_VERSION);
  assert.equal(record.stateSha256,hash(record.state)); native.validate(record.state);
  return {state:structuredClone(record.state),provenance:record.provenance,assistance:record.assistance,validationMode:record.validationMode};
}
export function runSegment(state, plan = {}, {mode='functional',runtime=native,now=()=>performance.now(),onCheckpoint=()=>{},onEvent=()=>{},assistance: priorAssistance, provenance = {kind:"unspecified"}, sourceValidationMode = ""} = {}) {
  assert(['functional','pacing'].includes(mode));
  const actions = structuredClone(plan.actions || []), milestones = plan.milestones || [];
  const limits = {maxSimSeconds:plan.maxSimSeconds ?? 30,maxSteps:plan.maxSteps ?? 120,maxWallMs:plan.maxWallMs ?? 10000,watchdogSteps:plan.watchdogSteps ?? 80,maxActions:plan.maxActions ?? 100};
  for (const [key,value] of Object.entries(limits)) assert(Number.isFinite(value) && value > 0,`Positive finite ${key} required`);
  assert(limits.maxSteps <= 240000 && limits.maxActions <= 10000 && limits.maxWallMs <= 120000,'Segment exceeds hard safety cap');
  assert(actions.length <= limits.maxActions);
  for (const a of actions) { assert(typeof a.action === 'string'); assert(!['next','wait-project'].includes(a.action),'Time advancing commands bypass segment boundaries'); assert(Number.isFinite(a.at ?? 0) && (a.at ?? 0) >= 0); }
  assert(actions.every((a,i) => !i || (a.at ?? 0) >= (actions[i-1].at ?? 0)),'Actions must be time ordered');
  assert(mode !== 'pacing' || (!actions.some(a=>a.assist) && !(priorAssistance?.externalInputs?.length) && !/(resource-assisted|fixture-assisted|"kind":"assisted")/.test(JSON.stringify(provenance)+sourceValidationMode)),'Pacing refuses assisted inputs');
  const assistance = structuredClone(priorAssistance || {externalInputs:[],totalExternalBiomass:0});
  const start = now(), initialElapsed = state.elapsed; let steps=0,index=0,stagnant=0,reason,detail;
  let observation=observeSegment(state,plan.progressPaths), nativeMs=0,actionMs=0,observationMs=0;
  const events=[];
  const emit=(kind,data)=>{const e={sequence:events.length+1,elapsed:state.elapsed,kind,detail:data};events.push(e);onEvent(e);};
  function boundary() {
    if(state.ending) return ['ending',state.ending];
    const matched=milestones.filter(p=>matches(state,p));
    if(matched.length && (plan.milestonesMode !== 'all' || matched.length === milestones.length) && (!plan.requireActionsComplete || index === actions.length)) return ['milestone',matched.map(p=>p.id)];
    // Use the engine's complete gate, including all supplemental decision owners.
    const initialDecisionAction = steps===0 && index===0 && plan.allowInitialDecisionAction===true && actions[0]?.when && (actions[0].at ?? 0)===0 && matches(state,actions[0].when);
    if((runtime.blocked ? runtime.blocked(state) : !runtime.canAdvance(state) && !state.paused) && !initialDecisionAction) return ['decision', 'native decision or aftermath'];
    if(state.paused) {
      // An explicitly scheduled initial resume is allowed, never an implicit unpause.
      if(!initialDecisionAction && !(steps===0 && index===0 && actions[0]?.action==='pause' && (actions[0].at ?? 0)===0)) return ['decision','paused'];
    }
    if(plan.stopAfterActions && index === actions.length) return ['script-complete',null];
    if(steps >= limits.maxSteps || state.elapsed-initialElapsed+.25 > limits.maxSimSeconds+1e-8 || now()-start >= limits.maxWallMs) return ['budget',limits];
    if(stagnant >= limits.watchdogSteps) return ['stalled',{unchangedSteps:stagnant,progressPaths:plan.progressPaths || []}];
    return null;
  }
  try {
    while(!reason) {
      const stop=boundary(); if(stop){[reason,detail]=stop;break;}
      const instruction=actions[index];
      if(instruction && (instruction.at ?? 0) <= state.elapsed-initialElapsed+1e-8) {
        if(instruction.when && !matches(state,instruction.when)){reason='failure';detail='Scripted action precondition not met';break;}
        if(instruction.assist) assistExactDeficit(state,instruction,assistance,(kind,data)=>emit(kind,data));
        const t=now(),before=state.elapsed,result=runtime.act(state,instruction.action,instruction.payload || {}); actionMs+=now()-t;index++;
        emit('action',{action:instruction.action,payload:instruction.payload || {},result});
        assert.equal(state.elapsed,before,'Scripted actions may not advance time internally');
        if(instruction.expectedOk === false){reason=result?.ok ? 'failure' : 'expected-rejection';detail=result;break;}
        if(!result?.ok){reason='failure';detail=result;break;}
        continue;
      }
      const before=state.elapsed,t=now(); runtime.advance(state);nativeMs+=now()-t;steps++;
      assert(state.elapsed-before <= .25+1e-8,'Native advance exceeded one microstep');
      const observedAt=now(),next=observeSegment(state,plan.progressPaths);observationMs+=now()-observedAt;
      stagnant=next===observation?stagnant+1:0; observation=next;
    }
  } catch(error) {reason='exception';detail={message:error.message};}
  const finalMatches=milestones.filter(p=>matches(state,p));
  const goalReached=finalMatches.length>0 && (plan.milestonesMode !== 'all' || finalMatches.length===milestones.length);
  const actionsSatisfied=!plan.requireActionsComplete || index===actions.length;
  const completedExpected=actionsSatisfied && (milestones.length ? goalReached && ['milestone','ending'].includes(reason) : ['script-complete','expected-rejection'].includes(reason));
  const report={mode,completedExpected,sourceKind:provenance.kind || "unspecified",evidenceScope:mode === "pacing" ? "Unassisted local timing only; source provenance retained, not earned full-campaign pacing" : "Functional only; not earned affordability or full-campaign pacing",reason,detail,steps,actionsExecuted:index,actionsRemaining:actions.length-index,initialElapsed,elapsed:state.elapsed,simulatedSeconds:state.elapsed-initialElapsed,wallMs:now()-start,timings:{nativeMs,actionMs,observationMs},fullViewCalls:0,assisted:assistance.externalInputs.length>0};
  // Always preserve the last native boundary, including failure and exceptions.
  runtime.validate(state); emit('stop',{reason,detail}); onCheckpoint(state,report,assistance);
  return {state,report,assistance,events};
}
