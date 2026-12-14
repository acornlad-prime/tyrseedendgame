/** Bounded immutable-copy measurements. Scripted observations, never human click timing. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {gzipSync} from 'node:zlib';
import {fingerprintFiles} from './build.mjs';
import {planetaryDecisionModel} from '../src/planetary-operations-ui.js';
export const INPUTS='docs/qa/decision-pass-v068/inputs.json';
export const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export function decisionSnapshot(view,theaterId='as_west') {
 const m=planetaryDecisionModel(view.planetaryInvasion,theaterId);
 const rows=m?.entries||[];
 // These are surfaced opportunities, not proof that every suggested action is affordable.
 return {opportunities:rows.filter(e=>e.priority==='decision').map(e=>e.title+'|'+e.action).sort(),counts:Object.fromEntries(['decision','progressing','blocked','reconnaissance'].map(p=>[p,rows.filter(e=>e.priority===p).length])),stop:m?.stop||null};
}
export function summarizeTrace(trace) {
 assert(trace.length>0); const first=trace[0];
 const next=trace.slice(1).find(t=>t.snapshot.opportunities.some(k=>!first.snapshot.opportunities.includes(k)));
 return {initialSurfacedOpportunities:first.snapshot.opportunities.length,firstNewOpportunityNativeSeconds:next?next.nativeSeconds:null,timeToNextChoiceCensored:!next,observationHorizonNativeSeconds:trace.at(-1).nativeSeconds,hiddenBlockCount:null,hiddenBlockReason:'Requires human comprehension observation; no synthetic click or inference metric.',repeatedSetupReviews:null,repeatedSetupReason:'No human interaction trace collected.',humanDecisionRate:null};
}
export async function measureDecisionPass({runtimeRoot=process.cwd(),output,maxNativeSeconds=.5}={}) {
 assert(output,'New output directory required');assert(maxNativeSeconds>0&&maxNativeSeconds<=2);
 const engine=await import(pathToFileURL(resolve(runtimeRoot,'src/engine.js')));
 const waits=await import(pathToFileURL(resolve(runtimeRoot,'src/late-wait.js')));
 const manifest=JSON.parse(await readFile(INPUTS)); await mkdir(output); const reports=[];
 const source=await fingerprintFiles(resolve(runtimeRoot,'src'));
 for(const entry of manifest.entries){
  const bytes=await readFile(entry.path);assert.equal(hash(bytes),entry.sha256);
  assert.equal(entry.kind,'immutable-earned-browser-export','No assisted or authored input may claim earned timing');
  const original=JSON.parse(bytes),s=engine.restoreGame(structuredClone(original));
  const restored=JSON.stringify(s);await writeFile(join(output,entry.id+'-initial.json.gz'),gzipSync(restored));
  const start=s.elapsed,wall=performance.now();let nativeComputeMs=0,projectionComputeMs=0;const trace=[];
  const observe=()=>{const t=performance.now(),snapshot=decisionSnapshot(engine.getView(s));projectionComputeMs+=performance.now()-t;trace.push({nativeSeconds:s.elapsed-start,snapshot});};observe();
  let reason='read-only-decision-boundary',steps=0;
  if(entry.prefix){const target=waits.lateWaitTargets(s).find(t=>t.ref.startsWith(entry.prefix));assert(target);
   assert(engine.act(s,'advance-until-start',{kind:'completion',ref:target.ref,maxSeconds:maxNativeSeconds}).ok);
   while(s.advanceUntil.active&&steps<8){const before=s.elapsed,t=performance.now();engine.act(s,'advance-until-step');nativeComputeMs+=performance.now()-t;steps++;assert(s.elapsed-before<=.25000001);observe();if(s.ending)break;}
   reason=s.advanceUntil.last?.status||'step-budget';
  }
  assert(s.paused);assert.equal(s.ending,null);assert.equal(hash(await readFile(entry.path)),entry.sha256);
  await writeFile(join(output,entry.id+'-terminal.json.gz'),gzipSync(JSON.stringify(s)));
  reports.push({id:entry.id,inputSha256:entry.sha256,sourceKind:entry.kind,assistance:[],restoredExactly:isDeepStrictEqual(JSON.parse(restored),original),normalizationChanged:!isDeepStrictEqual(JSON.parse(restored),original),reason,steps,nativeSeconds:s.elapsed-start,computeMs:performance.now()-wall,nativeComputeMs,projectionComputeMs,trace,metrics:summarizeTrace(trace)});
 }
 const result={kind:'decision-pacing-v068',sourceSha256:source.sha256,instrumentSha256:hash(await readFile(fileURLToPath(import.meta.url))),decisionModelSha256:hash(await readFile(new URL('../src/planetary-operations-ui.js',import.meta.url))),inputManifestSha256:hash(await readFile(INPUTS)),scope:'Unassisted bounded disposable earned-save segments with scripted observations. No human decision timing, full playthrough, or resumed live campaign.',reports};
 await writeFile(join(output,'executed-instrument.mjs'),await readFile(fileURLToPath(import.meta.url)));await writeFile(join(output,'executed-decision-model.js'),await readFile(new URL('../src/planetary-operations-ui.js',import.meta.url)));await writeFile(join(output,'result.json'),JSON.stringify(result,null,2));return result;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const a=Object.fromEntries(process.argv.slice(2).map(s=>s.replace(/^--/,'').split('=')));console.log(JSON.stringify(await measureDecisionPass({runtimeRoot:a.runtimeRoot,output:a.output}),null,2));}

/** Authored functional command burden, NOT affordability or human pacing. */
export async function compareAuthoredFoothold({baselineRoot,output}){
 const {fixture,theaterId:id,footholdPayload}=await import('../tests/fixtures/planetary-foothold-v068/authored.js');
 const current=await import('../src/planetary-foothold-intent.js');
 const oldHarvest=await import(pathToFileURL(resolve(baselineRoot,'src/planetary-harvest-command.js')));
 const newHarvest=await import('../src/planetary-harvest-command.js');
 const war=await import('../src/planetary-war.js');const api={planetaryWarHarvestAccess:war.planetaryWarHarvestAccess};
 const oldMet=await import(pathToFileURL(resolve(baselineRoot,'src/planetary-metabolism.js'))),newMet=await import('../src/planetary-metabolism.js');
 const oldNeural=await import(pathToFileURL(resolve(baselineRoot,'src/planetary-neural-support.js')));
 const input=fixture(),bytes=JSON.stringify(input),before=structuredClone(input),after=structuredClone(input);
 const plan={...footholdPayload,profile:'feeding',neuralEquivalents:1,spendCapKg:100000};
 const quoted=current.planetaryFootholdIntentQuote(after,'planetary-foothold-start',plan,api);assert(quoted.ok,quoted.reason);
 const commands=[['planetary-metabolism-allocate',{theaterId:id,profile:'feeding'}],['planetary-metabolism-harvest',{theaterId:id,maxSourceKg:1000,commitment:'resupply',confirm:true}],['planetary-neural-support-grow',{theaterId:id,amountKg:20000}],['planetary-neural-cortex-grow',{theaterId:id,amountKg:30000}]];
 const cleanupPayload={theaterId:id,sourceKeys:[`theater:${id}`],confirm:true};
 const oldCleanup=oldHarvest.planetaryHarvestOrderQuote(structuredClone(input),'planetary-invasion-cleanup-start',cleanupPayload,api),newCleanup=newHarvest.planetaryHarvestOrderQuote(structuredClone(input),'planetary-invasion-cleanup-start',cleanupPayload,api);
 assert.equal(oldCleanup.ok,false);assert.equal(newCleanup.ok,true);assert.equal(war.planetaryWarDefeatProof(input).organizedPlanetaryResistanceBroken,false);
 assert(current.planetaryFootholdIntentAction(after,'planetary-foothold-start',plan,api).ok);const started=performance.now();
 for(const [action,payload] of commands){before.elapsed+=.25;after.elapsed+=.25;const result=action.startsWith('planetary-neural')?oldNeural.planetaryNeuralSupportAction(before,action,payload,api):oldMet.planetaryMetabolismAction(before,action,payload,api);assert(result.ok,result.reason);current.planetaryFootholdIntentTick(after,.25,api);oldMet.planetaryMetabolismTick(before,{},.25,api);newMet.planetaryMetabolismTick(after,{},.25,api);}
 const summary=s=>({reserveKg:s.planetaryMetabolism.nodes[id].reserveKg,fuelKg:s.planetaryMetabolism.nodes[id].fuelKg,processedKg:s.planetaryMetabolism.nodes[id].standingHarvest.processedKg,broods:s.planetaryNeuralSupport.holders[id].broods});
 assert.deepEqual(summary(before),summary(after),'Automation must issue the same paid native stages, not free completion');
 const result={kind:'authored-functional-command-comparison',inputSha256:hash(bytes),assistedAuthored:true,nativeSeconds:1,microsteps:4,computeMs:performance.now()-started,baselineSourceSha256:(await fingerprintFiles(resolve(baselineRoot,'src'))).sha256,currentSourceSha256:(await fingerprintFiles('src')).sha256,issuedPlayerIntentCommands:{manualBefore:4,stagedAfter:1},issuedNativeOwnerCommands:{manualBefore:4,stagedAfter:after.planetaryInvasion.footholdIntent.receipts.length},samePaidOutcome:true,cleanup:{before:{ok:oldCleanup.ok,reason:oldCleanup.reason},after:{ok:newCleanup.ok},farResistanceSurvives:true},humanDecisionTiming:null,scope:'Identical authored input and four quarter-second owner ticks. Command counts measure scripted setup burden only. No earned affordability, full-engine pacing or human cognition claim.'};
 await mkdir(output);await writeFile(join(output,'input.json'),bytes);await writeFile(join(output,'result.json'),JSON.stringify(result,null,2));return result;
}
