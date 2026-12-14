/** Strict immutable earned-derived handoff loader; never reconstructs a run. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame} from '../../src/engine.js';
const root=new URL('../../tests/fixtures/campaign-cohesion-v1/',import.meta.url);
const hash=x=>createHash('sha256').update(x).digest('hex');
export function loadCampaignCohesionCheckpoint(id){
 const manifest=JSON.parse(readFileSync(new URL('manifest.json',root)));assert.equal(manifest.format,'lh-campaign-cohesion-v1');assert.equal(manifest.kind,'earned-derived');assert.deepEqual(manifest.assistance,[]);assert.equal(manifest.unchangedSingleSourceRun,false);
 for(const report of manifest.reports){assert(/^[a-z-]+\.json$/.test(report.file));assert.equal(hash(readFileSync(new URL(report.file,root))),report.sha256);}
 const entry=manifest.checkpoints.find(c=>c.id===id);assert(entry,`Unknown campaign cohesion checkpoint ${id}`);assert(/^[a-z-]+\.json\.gz\.b64$/.test(entry.file));
 const archive=readFileSync(new URL(entry.file,root));assert.equal(hash(archive),entry.archiveSha256);const bytes=gunzipSync(Buffer.from(archive.toString().trim(),'base64'));assert.equal(hash(bytes),entry.stateSha256);
 const raw=JSON.parse(bytes),state=restoreGame(raw);assert.deepEqual(state,raw);assert.equal(state.elapsed,entry.nativeSeconds);assert.equal(state.version,entry.saveVersion);
 return {state,manifest,entry,provenance:{kind:'earned-derived',assistance:[],sourceFingerprint:entry.sourceFingerprint,stateSha256:entry.stateSha256,origin:manifest.origin,runtimeRepair:manifest.runtimeRepair,unchangedSingleSourceRun:false}};
}
