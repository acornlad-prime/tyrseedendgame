import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {restoreGame} from '../src/engine.js';
import {assertHistoricalSchema33Migration} from '../scripts/helpers/reactive-checkpoint-compatibility.mjs';
import {sha256,verifyArchivedV3} from '../scripts/reactive-opening-playthrough.mjs';

test('archived earned v3 cells and first feeder remain byte-pinned and preserve every earned field through schema 34 migration',()=>{
 const archived=verifyArchivedV3();assert.equal(archived.length,2);for(const row of archived){assert.equal(row.fromSaveVersion,33);assert.equal(row.toSaveVersion,34);assert.equal(row.exactRestore,false);assert.equal(row.exactMigratedRoundtrip,true);}
 assert.equal(archived.find(x=>x.id==='earned-v3-cell-20261022').sha256,'aa56ecf51edc38ceb20e53baf530a0828eb1b8d8954898873779cf7d123cbab8');
 assert.equal(archived.find(x=>x.id==='earned-v3-exploratory-feeder-20261022').sha256,'710051bc61170ae70b2755241fefe59c563e6236f6c06e66e44aec95f55bcf48');
});

test('reactive reusable checkpoint hashes, earned provenance and complete save shape remain exact',t=>{
 const catalogPath='tests/fixtures/cellular-opening/reactive-catalog.json';
 assert.ok(existsSync(catalogPath),'The adopted earned v4 catalog must be present');
 const catalog=JSON.parse(readFileSync(catalogPath));assert.ok(catalog.checkpoints.length>=3);
 for(const c of catalog.checkpoints){const bytes=readFileSync(c.path),proofBytes=readFileSync(c.provenancePath),proof=JSON.parse(proofBytes),raw=JSON.parse(bytes);assert.equal(sha256(bytes),c.sha256);assert.equal(sha256(proofBytes),c.provenanceSha256);assert.equal(sha256(readFileSync(c.runnerPath||catalog.archivedRunnerPath)),proof.runnerSha256);assert.equal(proof.kind,'earned');assert.deepEqual(proof.assistance,[]);assert.equal(proof.nativeStepSeconds,.25);assert.equal(proof.parent,null);assert.equal(proof.sourceFingerprint,sha256(JSON.stringify(proof.sourceFiles)));assert.equal(raw.microbialOrigin.version,4);const state=assertHistoricalSchema33Migration(raw,{label:c.id});assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(state))),state);}
});

test('archived opening migration rejects changes beyond the reviewed schema marker',()=>{
 const catalog=JSON.parse(readFileSync('tests/fixtures/cellular-opening/reactive-catalog.json'));
 const raw=JSON.parse(readFileSync(catalog.checkpoints[0].path)),before=structuredClone(raw);
 assert.throws(()=>assertHistoricalSchema33Migration({...raw,version:32}),/reviewed schemas/);
 for(const change of [s=>s.biomass++,s=>s.sites[0].population++,s=>s.elapsed++,s=>s.communityHunting={version:2},s=>s.microbialOrigin.version++]){
  assert.throws(()=>assertHistoricalSchema33Migration(raw,{restore:r=>{const s=restoreGame(r);change(s);return s;}}),/only the 33→34/);
 }
 assert.throws(()=>assertHistoricalSchema33Migration(structuredClone(raw),{restore:r=>{r.elapsed++;return restoreGame(r);}}),/immutable input/);
 assert.deepEqual(raw,before);
});
