import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {act,getView,restoreGame,step} from '../src/engine.js';
import {forceRecoveryPanel} from '../src/forces-recovery-ui.js';
import {formatMass} from '../src/physical-scale.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const manifest=JSON.parse(read('docs/qa/v061-gameplay-inputs/manifest.json'));
const helpers={escape:x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),num:(x,d=0)=>Number(x).toFixed(d),actionButton:(label,action,id,reason,attrs='')=>`<button data-action="${action}" ${attrs}${reason?' disabled':''}>${label}</button>`};
const show=s=>forceRecoveryPanel(getView(s,{includePlanning:false}),helpers);
const last=s=>s.forces.recovery.jobs.at(-1);
function input(id){
 const entry=manifest.entries.find(x=>x.id===id),text=read(entry.path);
 assert.equal(createHash('sha256').update(text).digest('hex'),entry.sha256);
 // These accepted inputs use authored capacity followed by actual native work,
 // not a fabricated completed job or an earned full glacier campaign.
 assert.equal(entry.provenance.kind,'authored-capacity-native-continuation');
 return {state:restoreGame(JSON.parse(text)),selected:entry.selected};
}
function start(s,selected){const result=act(s,selected.action,selected.payload);assert(result.ok,result.message);return last(s);}
function stop(s){const result=act(s,'force-recovery-stop',{id:last(s).id});assert(result.ok,result.message);return last(s);}
function advance(s,predicate,seconds=120){
 if(s.paused)assert(act(s,'pause').ok);
 for(let i=0;i<seconds*4&&!predicate();i++){
  assert(!s.event&&!s.lifeStory?.pending,'Stop at an unexpected decision; never auto-select it.');
  step(s,.25);
 }
 assert(predicate(),'Bounded native continuation did not reach the requested stage.');
}

test('accepted completed reunion remains visible without offers, remains or active work',()=>{
 const s=restoreGame(JSON.parse(read('docs/qa/v061-browser-third/brood-reunion-after.json'))),before=JSON.stringify(s),html=show(s);
 assert.equal(last(s).status,'completed');assert.equal(last(s).initialCapitalKg,189);
 assert.match(html,/data-key="recovery-results"/);assert.match(html,/Brood reunion · completed/);
 assert.match(html,/Split siblings joined; separate orders ended/);assert.match(html,/1.89 kg reunion fuel spent/);
 assert.match(html,/189 kg body tissue assigned at the start, not a surviving-body total/);
 assert.match(html,/Final body-loss totals are not recorded here/);assert.doesNotMatch(html,/data-action="force-recovery-stop"/);
 assert.doesNotMatch(html,/<details[^>]*\bopen\b/);assert.equal(JSON.stringify(s),before);
});

test('accepted completed recovery separates native yield, waste, work fuel and current remains',()=>{
 const s=restoreGame(JSON.parse(read('docs/qa/v061-browser-third/battlefield-recovery-after.json'))),before=JSON.stringify(s),html=show(s);
 assert.equal(last(s).recoveredKg,39);assert.equal(last(s).wasteKg,13);
 assert.match(html,/Battlefield recovery · completed/);assert.match(html,/Frei–Escudero research hub → Fildes moraine/);
 assert.match(html,/52 kg processed → 39 kg usable reserve delivered at Fildes moraine, 13 kg lost in processing/);
 assert.match(html,/Recorded work fuel: 2.8 kg spent \(1.04 kg pulse, 200 g collection, 1.56 kg processing\)/);
 assert.match(html,/Ordinary upkeep and passage fuel are separate/);assert.match(html,/60 kg currently unclaimed dead tissue/);
 assert.match(html,/order receipts, not current stocks/);assert.match(html,/No bodies or raw cargo remain reserved to this order/);
 assert.doesNotMatch(html,/data-action="force-recovery-stop"/);assert.equal(JSON.stringify(s),before);
});

test('native collection stop leaves a receipt, current ground custody and a paid recovery option',()=>{
 const {state:s,selected}=input('battlefield-recovery');start(s,selected);
 const active=show(s);assert.match(active,/52 kg raw tissue reserved on the ground.*not aboard yet/);
 assert.match(active,/Stopping releases 52 kg reserved raw tissue on the ground/);assert.match(active,/Still assigned: 278 kg body tissue/);
 const j=stop(s),html=show(s);assert.equal(j.status,'cancelled');assert.equal(j.returnedRawKg,52);
 assert.match(html,/Battlefield recovery · cancelled/);assert.match(html,/Remaining work was stopped/);
 assert.match(html,/52 kg was left as unclaimed raw tissue during this order/);assert.match(html,/112 kg currently unclaimed dead tissue/);
 assert.match(html,/does not record where each portion was left or whether it has since been collected/);
 assert.match(html,/data-action="battlefield-recover"/);assert.doesNotMatch(html,/data-action="force-recovery-stop"/);
 assert(!act(s,'force-recovery-stop',{id:j.id}).ok,'A repeated stop must not create another outcome.');
 assert.equal(s.forces.recovery.jobs.length,1);
 start(s,selected);const restarted=show(s);
 assert(restarted.indexOf('data-key="recovery-active-')<restarted.indexOf('data-key="recovery-results"'),'Active commitments stay above old outcomes.');
 assert.match(restarted,/60 kg currently unclaimed dead tissue/);
 assert.match(restarted,/52 kg was left as unclaimed raw tissue during this order/,'Historical returned raw is not relabelled as current availability.');
});

test('native return stop keeps cargo and bodies in transit until arrival, then releases raw',()=>{
 const {state:s,selected}=input('battlefield-recovery');start(s,selected);advance(s,()=>last(s).status==='transporting',40);
 const j=last(s),before=show(s);assert.equal(j.cargoKg,52);
 assert.match(before,/Stopping cancels processing, not the physical passage/);assert.match(before,/52 kg raw load stays with the carrier until arrival at Fildes moraine/);
 stop(s);const pending=show(s);assert.equal(j.status,'transporting');assert.equal(j.cargoKg,52);
 assert.match(pending,/Processing stop requested/);assert.doesNotMatch(pending,/data-action="force-recovery-stop"/);
 advance(s,()=>j.status==='cancelled',60);assert.equal(j.cargoKg,0);assert.equal(j.recoveredKg,0);assert.equal(j.returnedRawKg,52);
 assert.match(show(s),/Fildes moraine: 52 kg currently unclaimed dead tissue/);
});

test('native partial digestion stop distinguishes saved yield, lost material and raw remainder',()=>{
 const {state:s,selected}=input('battlefield-recovery');start(s,selected);advance(s,()=>last(s).status==='digesting',80);
 const j=last(s);advance(s,()=>j.processedKg>=1,4);
 const raw=j.cargoKg,yieldKg=j.recoveredKg,waste=j.wasteKg,html=show(s);
 assert(raw>0&&raw<52);assert(yieldKg>0);assert(waste>0);
 assert(html.includes(`Stopping leaves ${formatMass(raw)} unprocessed raw tissue at Fildes moraine`));
 assert(html.includes(`${formatMass(yieldKg)} already delivered stays in that nursery's reserve, subject to other spending`));
 stop(s);assert.equal(j.status,'cancelled');assert.equal(j.returnedRawKg,raw);assert.equal(j.recoveredKg,yieldKg);assert.equal(j.wasteKg,waste);
 const receipt=show(s);assert(receipt.includes(`${formatMass(raw)} was left as unclaimed raw tissue`));
 assert(receipt.includes(`${formatMass(yieldKg)} usable reserve delivered at Fildes moraine`));
 assert(receipt.includes(`${formatMass(waste)} lost in processing`));
});

test('native repeated reunion cancellation is bounded, newest-first and never claims survivors as initial tissue',()=>{
 const {state:s,selected}=input('brood-reunion');
 for(let i=0;i<8;i++){start(s,selected);stop(s);}
 const html=show(s);assert.match(html,/Recent reunion &amp; recovery results|Recent reunion & recovery results/);
 assert.equal((html.match(/data-key="recovery-result-/g)||[]).length,6);
 assert(html.indexOf('recovery-result-recovery-8')<html.indexOf('recovery-result-recovery-7'));
 assert.doesNotMatch(html,/recovery-result-recovery-[12]"/);assert.match(html,/surviving siblings were not joined by this order/);
 assert.match(html,/not a surviving-body total/);assert.equal(s.forces.recovery.jobs.length,8);
});

test('redacted projection does not reconstruct hidden names, current tissue or food from historical jobs',()=>{
 const {state:s,selected}=input('battlefield-recovery');start(s,selected);
 const view=getView(s,{includePlanning:false});view.forces.groups=[];view.forces.recovery.groupNames={};view.forces.recovery.siteNames={};view.forces.recovery.offers=[];
 const before=JSON.stringify(view),html=forceRecoveryPanel(view,helpers);
 assert.match(html,/current tissue and food totals are not fully available/);assert.match(html,/Recorded place/);
 assert.doesNotMatch(html,/Frei–Escudero|Fildes moraine|Still assigned: 278/);assert.equal(JSON.stringify(view),before);
});

test('cancellation evidence helper retains paused native stages, exact input and replayable journals',async()=>{
 const {mkdtemp,readFile}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path');
 const {prepareComprehensionRecoveryStatesV063,RECOVERY_INPUT_V063}=await import('../scripts/helpers/comprehension-recovery-states-v063.mjs');
 const out=await mkdtemp(join(tmpdir(),'lh-recovery-receipt-test-'));
 const result=await prepareComprehensionRecoveryStatesV063({out});assert(result.passed,result.error);
 assert.equal(result.input.sha256,RECOVERY_INPUT_V063.sha256);assert.equal(result.provenance.kind,'authored-capacity-native-continuation');
 assert.equal(result.browserChecksRun,false);assert.equal(result.nativeStepSeconds,.25);assert(result.nativeElapsedSeconds<=120);
 assert.deepEqual(result.stages.map(x=>x.id),['collecting','transporting','stopRequested','cancelled']);
 for(const stage of result.stages){
  assert(stage.paused&&stage.replayVerified);const bytes=await readFile(join(out,stage.path));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),stage.sha256);
  const commands=await readFile(join(out,stage.journal.path));assert.equal(createHash('sha256').update(commands).digest('hex'),stage.journal.sha256);
  assert.equal(JSON.parse(bytes).forces.recovery.jobs.at(-1).status,stage.status);
 }
 assert.equal(result.stages[2].job.cargoKg,52);assert.equal(result.stages[3].job.returnedRawKg,52);assert.equal(result.stages[3].job.recoveredKg,0);
 assert.match(show(JSON.parse(await readFile(result.statePaths.stopRequested,'utf8'))),/Processing stop requested/);
 assert.match(show(JSON.parse(await readFile(result.statePaths.cancelled,'utf8'))),/Fildes moraine: 52 kg currently unclaimed dead tissue/);
 const blocked=await prepareComprehensionRecoveryStatesV063({out:await mkdtemp(join(tmpdir(),'lh-recovery-budget-test-')),budgetSeconds:.25});
 assert.equal(blocked.passed,false);assert.match(blocked.error,/simulation-time budget/);assert.equal(blocked.nativeElapsedSeconds,.25);assert(blocked.failureState);
});
