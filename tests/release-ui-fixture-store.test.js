import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SAVE_VERSION,createGame} from '../src/engine.js';
import {restoreReleaseUiFixtureState,FIXTURE_FORMAT,validateEnvelope,assertCompatibility,sha256,sourceFingerprint} from '../scripts/helpers/release-ui-fixture-store.mjs';
function example(){
 const bundle={fixtures:{sample:{state:{version:SAVE_VERSION,paused:true},action:'paid-action',payload:{id:'actual-target'}}}};
 const manifest={format:FIXTURE_FORMAT,kind:'prepared-native-ui',saveVersion:SAVE_VERSION,bundleSha256:sha256(bundle),fixtures:{sample:sha256(bundle.fixtures.sample)}};
 return {bundle,manifest};
}
test('versioned fixture envelope preserves complete metadata, not just saves',()=>{
 const {bundle,manifest}=example();assert.equal(validateEnvelope(manifest,bundle),bundle);
 bundle.fixtures.sample.payload.id='wrong-target';assert.throws(()=>validateEnvelope(manifest,bundle),/checksum mismatch/);
});
test('missing fixtures and metadata tampering cannot pass with only an updated bundle digest',()=>{
 const {bundle,manifest}=example();delete bundle.fixtures.sample;manifest.bundleSha256=sha256(bundle);
 assert.throws(()=>validateEnvelope(manifest,bundle),/Fixture set mismatch/);
 const next=example();next.bundle.fixtures.sample.action='free-action';next.manifest.bundleSha256=sha256(next.bundle);
 assert.throws(()=>validateEnvelope(next.manifest,next.bundle),/metadata\/state checksum mismatch/);
});
test('obsolete schema, unsupported archive format and substituted campaign saves fail closed',()=>{
 for(const [key,value,message]of [['saveVersion',-1,/save version is stale/],['format',999,/Unsupported/],['kind','earned-playthrough',/Never substitute/]]){
  const {manifest,bundle}=example();manifest[key]=value;assert.throws(()=>validateEnvelope(manifest,bundle),message);
 }
});
test('source changes require explicit revalidation, never automatic regeneration',()=>{
 const {manifest}=example(),compatibility={bundleSha256:manifest.bundleSha256,saveVersion:SAVE_VERSION,release:'test',sourceSha256:'original'};
 assert.doesNotThrow(()=>assertCompatibility(manifest,compatibility,{sourceSha256:'original',release:'test'}));
 assert.throws(()=>assertCompatibility(manifest,compatibility,{sourceSha256:'changed',release:'test'}),/fixtures:ui:revalidate/);
 assert.throws(()=>assertCompatibility(manifest,compatibility,{sourceSha256:'original',release:'next'}),/Release changed/);
 assert.throws(()=>assertCompatibility({...manifest,bundleSha256:'another'},compatibility,{sourceSha256:'original',release:'test'}),/different fixture bundle/);
});
test('source fingerprints are deterministic and cover runtime, builders and harness',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lh-fixture-hash-'));
 try{
  for(const sub of ['src','scripts/helpers','tests/helpers'])mkdirSync(join(dir,sub),{recursive:true});
  for(const file of ['src/game.js','scripts/helpers/builder.mjs','tests/helpers/native.js','scripts/hunger-browser-smoke.mjs'])writeFileSync(join(dir,file),'original');
  const initial=sourceFingerprint(dir);assert.equal(sourceFingerprint(dir),initial);
  for(const file of ['src/game.js','scripts/helpers/builder.mjs','tests/helpers/native.js','scripts/hunger-browser-smoke.mjs']){
   writeFileSync(join(dir,file),'changed');assert.notEqual(sourceFingerprint(dir),initial);writeFileSync(join(dir,file),'original');
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('normal UI gate never calls prerequisite builders or regenerates a missing bundle',()=>{
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
 assert.match(source,/loadReleaseUiFixtures\(\)/);assert.doesNotMatch(source,/prepare\w*Fixtures\(|constructReleaseUiFixtures\(|writeReleaseUiFixtures\(/);
 const cli=readFileSync(new URL('../scripts/release-ui-fixtures.mjs',import.meta.url),'utf8');
 assert.match(cli,/command==='verify-construction'/);assert.match(cli,/compareReleaseUiConstruction/);
});

test('explicit construction resume reuses verified stages and detects corrupt checkpoints',async()=>{
 const {cachedConstructionStage}=await import('../scripts/helpers/release-ui-fixture-construction.mjs');
 const directory=mkdtempSync(join(tmpdir(),'lh-fixture-resume-'));let calls=0;
 try{
  const work=()=>{calls++;return {state:{version:SAVE_VERSION},payload:{id:'paid'}};};
  const first=await cachedConstructionStage('paid stage',work,{directory});
  assert.deepEqual(await cachedConstructionStage('paid stage',work,{directory,resume:true}),first);assert.equal(calls,1);
  writeFileSync(join(directory,'paid-stage.json'),JSON.stringify({sha256:'corrupt',result:first}));
  await assert.rejects(cachedConstructionStage('paid stage',work,{directory,resume:true}),/corrupt construction checkpoint/);assert.equal(calls,1);
 }finally{rmSync(directory,{recursive:true,force:true});}
});

const expansionOwners=['livingBodyNetwork','feedingFronts','organismPaths','planetaryResponseNetwork'];
test('UI compatibility retains ordinary exact states and validates original hashes before neutral additions',()=>{
 const state=createGame(),unchanged=restoreReleaseUiFixtureState({state,checkpointSha256:sha256(state)});assert.deepEqual(unchanged.state,state);assert.equal(unchanged.compatibility,null);
 const old=structuredClone(state);for(const key of expansionOwners)delete old[key];const before=structuredClone(old),hash=sha256(old),result=restoreReleaseUiFixtureState({state:old,checkpointSha256:hash});assert.deepEqual(old,before);assert.deepEqual(result.state,state);assert.deepEqual(result.compatibility.owners,expansionOwners);assert.equal(result.compatibility.sourceStateSha256,hash);assert.equal(result.compatibility.restoredStateSha256,sha256(result.state));
 assert.throws(()=>restoreReleaseUiFixtureState({state:old,checkpointSha256:'wrong'}),/source checkpoint hash/);
});
test('UI compatibility rejects unrelated drift, malformed present owners and older missing owners',()=>{
 const drift=createGame();drift.biomass+=3;assert.throws(()=>restoreReleaseUiFixtureState({state:drift}));
 const malformed=createGame();malformed.livingBodyNetwork.jobs=[{forged:true}];assert.throws(()=>restoreReleaseUiFixtureState({state:malformed}));
 const unsupported=createGame();delete unsupported.migrationCampaign;assert.throws(()=>restoreReleaseUiFixtureState({state:unsupported}),/unsupported absent owner/);
});

test("schema32 UI bytes acquire only neutral custody in memory",()=>{const state=createGame(),old=structuredClone(state);old.version=32;delete old.swarmRaids;const before=JSON.stringify(old),hash=sha256(old),result=restoreReleaseUiFixtureState({state:old,checkpointSha256:hash});assert.equal(JSON.stringify(old),before);assert.deepEqual(result.state,state);assert.deepEqual(result.compatibility.owners,[]);assert.deepEqual(result.compatibility.schemaMigration,{from:32,to:33,neutralOwners:["swarmRaids"]});const {manifest,bundle}=example();manifest.saveVersion=32;assert.equal(validateEnvelope(manifest,bundle),bundle);manifest.saveVersion=31;assert.throws(()=>validateEnvelope(manifest,bundle),/save version is stale/);});
