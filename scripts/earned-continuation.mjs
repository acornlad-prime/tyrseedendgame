import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {INCOMPLETE_EXIT_CODE,readEarnedCheckpoint,writeEarnedCheckpoint} from './helpers/earned-continuation-checkpoint.mjs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {restoreGame,getView} from '../src/engine.js';
import {continueInheritanceJourney} from '../tests/helpers/inheritance-player.js';
import {emitEarned} from '../tests/helpers/earned-progress.js';
const name=process.argv[2];
const option=key=>process.argv.slice(3).find(arg=>arg.startsWith(`--${key}=`))?.slice(key.length+3);
for(const arg of process.argv.slice(3))assert.match(arg,/^--(?:checkpoint|max-seconds|snapshot-seconds)=.+$/,`Unknown option: ${arg}`);
const checkpointPath=option('checkpoint')?resolve(option('checkpoint')):null;
const maxSeconds=Number(option('max-seconds')||90),snapshotSeconds=Number(option('snapshot-seconds')||30);
assert(Number.isFinite(maxSeconds)&&maxSeconds>0,'Use a positive --max-seconds chunk');
assert(Number.isFinite(snapshotSeconds)&&snapshotSeconds>0,'Use a positive --snapshot-seconds interval');
assert.ok(['cooperative','dominion','unified'].includes(name));
const fixtureRoot = new URL('../tests/fixtures/earned-v023/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json',fixtureRoot),'utf8'));
const fixture = manifest.fixtures.find(f => f.branch === name);
const source = new URL(fixture.file,fixtureRoot);
const bytes = gunzipSync(Buffer.from(readFileSync(source,'utf8'),'base64'));
assert.equal(createHash('sha256').update(bytes).digest('hex'),fixture.sha256,'Original checkpoint bytes must match provenance');
const raw=JSON.parse(bytes),start=performance.now();
assert.equal(raw.ending,null);assert.equal(raw.late.outcome,null);assert.equal(raw.microbialOrigin.legacy,false);
const provenance=Object.freeze({branch:name,file:fixture.file,sha256:fixture.sha256,openingElapsed:raw.elapsed});
assert.equal(raw.elapsed,fixture.elapsed,'Original elapsed time must match fixture provenance');
if(checkpointPath){const local=relative(fileURLToPath(fixtureRoot),checkpointPath);assert(local.startsWith('../')||isAbsolute(local),'Checkpoints must not overwrite the immutable fixture directory');}
const resumed=!!checkpointPath&&existsSync(checkpointPath);
const opening={state:resumed?readEarnedCheckpoint(checkpointPath,provenance,restoreGame).state:restoreGame(raw)};
assert.deepEqual(restoreGame(structuredClone(opening.state)),opening.state);
const chunkOpeningElapsed=opening.state.elapsed;
const saveSnapshot=checkpointPath?state=>{writeEarnedCheckpoint(checkpointPath,state,provenance,restoreGame);emitEarned({branch:name,checkpoint:checkpointPath,completed:false,elapsed:state.elapsed,simulatedSeconds:state.elapsed-provenance.openingElapsed});}:undefined;
saveSnapshot?.(opening.state);
emitEarned({branch:name,method:'migrated earned near-end continuation',source:source.pathname,sha256:createHash('sha256').update(bytes).digest('hex'),openingElapsed:provenance.openingElapsed,chunkOpeningElapsed,resumed,maxSeconds,snapshotSeconds});
const result=continueInheritanceJourney(opening,{resolution:'separate',dominion:name==='dominion',expectedConfiguration:name==='unified'?'host':undefined,inheritanceInstructions:name==='cooperative'?undefined:{priority:'consume',natives:'rule',autonomy:'bound'},maxSeconds,snapshotSeconds,onSnapshot:saveSnapshot,onProgress:r=>emitEarned({branch:name,elapsed:r.elapsed,configurations:r.configurations,blockers:r.blockers})});
if(!result.completed){
  const report={branch:name,completed:false,provenance,checkpoint:checkpointPath,elapsed:result.state.elapsed,simulatedSeconds:result.state.elapsed-provenance.openingElapsed,chunkSimulatedSeconds:result.state.elapsed-chunkOpeningElapsed,wallSeconds:(performance.now()-start)/1000,nativeReloadExact:true,blockers:result.report.blockers,timings:result.timings};
  assert.deepEqual(restoreGame(structuredClone(result.state)),result.state);
  if(process.env.LONG_HUNGER_EARNED_REPORT_DIR)writeFileSync(process.env.LONG_HUNGER_EARNED_REPORT_DIR+'/'+name+'-report.json',JSON.stringify(report,null,2));
  emitEarned(report);process.exitCode=INCOMPLETE_EXIT_CODE;
}else{
    const s = result.state, view = getView(s);
    assert.equal(s.ending.kind, 'inheritance');
    assert.equal(s.late.outcome.resolution, 'separate');
    assert.equal(s.late.outcome.legacy, false);
    assert.equal(s.microbialOrigin.legacy, false);
    assert.equal(s.microbialOrigin.jobs.filter(j => j.status === 'completed').length, 5);
    assert.ok(s.hungerMarine.passages.filter(p => p.status === 'used').length >= 4);
    assert.deepEqual(restoreGame(structuredClone(s)), s);
    if (name === 'cooperative') {
      assert.deepEqual(s.late.outcome.configurations, ['partnership']);
      assert.equal(s.hungerSovereignty.strategy, 'cultivation');
      assert.equal(s.hungerSovereignty.government, 'partnership');
      assert.ok(s.hungerServices.jobs.some(j => j.kind === 'water' && j.serviceSeconds >= 120 && j.processed > 0));
      assert.ok(s.settlements.programs.some(p => p.siteId === 'cinderbelt'));
    } else {
      assert.deepEqual(s.late.outcome.inheritance, { priority: 'consume', natives: 'rule', autonomy: 'bound' });
      assert.equal(s.hungerSovereignty.strategy, 'conversion');
      assert.equal(s.hungerSovereignty.government, name);
      assert.equal(view.hungerSwarm.qualification.qualified, true);
      const domain = s.hungerDomains.jobs.find(j => j.domainId === 'south_america' && j.mode === (name === 'dominion' ? 'tribute' : 'convert'));
      assert.equal(domain.status, 'completed');
      assert.ok(domain.affectedArea >= .1 - 1e-7);
      assert.ok(domain.initialCapital > 0 && domain.cost > 330 && domain.returnProgress > 0);
      if (name === 'dominion') {
        assert.ok(s.late.outcome.configurations.includes('dominion'));
        assert.equal(view.configurations.dominion.qualified, true);
        for (const id of ['coast', 'floodplain', 'granary']) {
          assert.ok(s.hungerSovereignty.tributes[id].paid >= 1);
          assert.ok(s.hungerSovereignty.tributes[id].cycles >= 1);
          assert.ok(s.sites.find(t => t.id === id).population > 0);
        }
        assert.equal(domain.residentsLost, 0);
        assert.ok(domain.tributeTaken > 0 && domain.cargoDelivered > 0);
      } else {
        assert.deepEqual(s.late.outcome.configurations, ['host']);
        assert.equal(s.settlements.programs.length, 0, 'pure conversion needs no cooperative settlement');
        assert.ok(s.hungerSwarm.losses.some(l => l.population > 0));
        assert.ok(domain.materialConsumed > 0 && domain.convertedCapital > 0);
      }
    }

if(checkpointPath)writeEarnedCheckpoint(checkpointPath,s,provenance,restoreGame,{completed:true});
const report={branch:name,completed:true,provenance,checkpoint:checkpointPath,configurations:s.late.outcome.configurations,wallSeconds:(performance.now()-start)/1000,simulatedSeconds:s.elapsed-provenance.openingElapsed,chunkSimulatedSeconds:s.elapsed-chunkOpeningElapsed,elapsed:s.elapsed,nativeReloadExact:true,timings:result.timings};
if (process.env.LONG_HUNGER_EARNED_REPORT_DIR) writeFileSync(process.env.LONG_HUNGER_EARNED_REPORT_DIR+'/'+name+'-report.json',JSON.stringify(report,null,2));
emitEarned(report);

}
