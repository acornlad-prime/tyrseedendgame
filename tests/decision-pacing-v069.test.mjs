import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync}from'node:fs';
import {administrativeCounts,summarizePacing,loadPacingInput,PACING_INPUTS} from '../scripts/decision-pacing-v069.mjs';
test('earned phases verify exact source and provenance bytes without continuation',()=>{const m=JSON.parse(readFileSync(PACING_INPUTS));assert.equal(m.entries.length,6);for(const e of m.entries){const s=loadPacingInput(e);assert(Number.isFinite(s.elapsed));assert.equal(s.ending,null);assert.deepEqual(e.assistance,[]);assert(e.budgets.maxNativeSeconds>=120);}});
test('command burden counts only actual issued intent events, not ticks or machine reviews',()=>{assert.deepEqual(administrativeCounts([{kind:'review'},{kind:'quote'},{kind:'native-tick'},{kind:'paid-command',intent:'feed'},{kind:'paid-command',intent:'feed'},{kind:'paid-command',intent:'move'}]),{reviews:1,quotes:1,paidCommands:3,repeatedSameIntentCommands:1,humanClicks:null,definition:'Actual script review/quote/command events, grouped by declared objective. Native microsteps and automatic owner reviews are not player clicks.'});});
test('explicit budget is censored, not a zero-second successful choice',()=>{const m=summarizePacing([],{reason:'compute-budget',nativeSeconds:240});assert.equal(m.firstMeaningfulBoundaryNativeSeconds,null);assert(m.rightCensored);assert.equal(m.censorReason,'compute-budget');assert.equal(m.observedNativeSeconds,240);});
test('a real initial blocking choice differs from an unmeasured horizon',()=>{const m=summarizePacing([{kind:'decision-boundary',nativeSeconds:0,decision:'Choose a new source'}],{reason:'known-initial-decision',nativeSeconds:0});assert.equal(m.firstMeaningfulBoundaryNativeSeconds,0);assert.equal(m.rightCensored,false);assert.equal(m.hiddenConstraintHumanMetric,null);});
test('assisted input cannot be relabeled as earned timing',()=>{const e=JSON.parse(readFileSync(PACING_INPUTS)).entries[0];assert.throws(()=>loadPacingInput({...e,assistance:[{kg:1}]}));assert.throws(()=>loadPacingInput({...e,kind:'authored'}));assert.throws(()=>loadPacingInput({...e,sha256:'0'.repeat(64)}));});
test('continental decision evidence proves an initially forbidden shipment becomes legal',()=>{const r=JSON.parse(readFileSync('docs/qa/decision-pass-v069/artery-baseline/result.json'));assert.equal(r.initialShipmentQuote.ok,false);assert.equal(r.repairQuote.ok,true);assert.equal(r.repairQuote.costKg,2000000);assert.equal(r.terminalShipmentQuote.ok,true);assert.equal(r.nativeSeconds,127.25);assert.equal(r.metrics.firstMeaningfulBoundaryNativeSeconds,127.25);assert.equal(r.events.filter(e=>e.kind==='paid-command').length,1);assert.equal(r.events.some(e=>e.kind==='paid-command'&&e.action==='planetary-metabolism-ship'),false);});
test('paid cortex maturity is explicitly classified as readiness rather than a new choice',()=>{const r=JSON.parse(readFileSync('docs/qa/decision-pass-v069/cortex-baseline/result.json'));assert(r.before.capacity.capacity>r.before.capacity.demand);assert.equal(r.nativeSeconds,674);assert.equal(r.metrics.reachedMeaningfulBoundary,false);assert.equal(r.metrics.firstMeaningfulBoundaryNativeSeconds,null);assert(r.classificationCorrection.nativeTimingAndStateArtifactsUnchanged);});

test('integration maturity actually unlocks the final quote without issuing an ending',()=>{
 const r=JSON.parse(readFileSync('docs/qa/decision-pass-v069/integration-baseline-choice.json'));
 assert.equal(r.stepsRun,0);assert.equal(r.commandsIssued,0);assert.deepEqual(r.assistance,[]);
 assert.equal(r.observations[0].quote.ok,false);assert.equal(r.observations[1].quote.ok,true);
 assert.equal(r.observations[1].nativeElapsed-r.observations[0].nativeElapsed,247.5);
});
test('per-phase assessment has an explicit denominator and preserves UI visibility limits',()=>{
 const r=JSON.parse(readFileSync('docs/qa/decision-pass-v069/constraints-baseline/result.json'));
 assert.equal(r.phases.length,7);assert.equal(r.denominator.constraintOpportunities,6);assert.equal(r.denominator.setbackOpportunities,3);
 assert.equal(r.denominator.repeatedSameIntentCommands,0);assert.equal(r.humanClicks,null);assert.equal(r.humanStudy,false);
 assert.equal(r.phases.find(p=>p.id==='final-cleanup').defaultHeadlineReportsNoStop,true);
 assert.equal(r.phases.find(p=>p.id==='final-hunt').constraintOpportunities,0);
 for(const p of r.phases){assert(p.waiting);assert(p.exposure);assert(p.evidence.operationalReview.sha256);assert.equal(p.pixelVisibilityVerified,false);}
});

test('paired final-source comparison preserves actual choices and phase constraint evidence',async()=>{
 const {compareDecisionPacing}=await import('../scripts/compare-decision-pacing-v069.mjs');
 const root='docs/qa/decision-pass-v069/',r=compareDecisionPacing(root+'baseline/result.json',root+'after/result.json',{arteryBeforePath:root+'artery-baseline/result.json',arteryAfterPath:root+'artery-after/result.json',constraintsBeforePath:root+'constraints-baseline/result.json',constraintsAfterPath:root+'constraints-after/result.json'});
 assert.deepEqual(r.coverageGaps,[]);assert.equal(r.continentalChoice.firstBoundaryDeltaSeconds,0);
 for(const phase of r.phases){assert.equal(phase.firstBoundaryDeltaSeconds,phase.id==='continental-growth'?null:0);assert(phase.operationalAssessment);assert.equal(phase.after.administration.repeatedSameIntentCommands,0);}
 assert.equal(r.operational.before.denominator.constraintOpportunities,6);assert.equal(r.operational.after.denominator.constraintOpportunities,6);
});
