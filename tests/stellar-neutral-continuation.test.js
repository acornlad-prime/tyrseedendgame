import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';
import {act,restoreGame} from '../src/engine.js';
import {validateEnvelope,restoreReleaseUiFixtureState,sha256} from '../scripts/helpers/release-ui-fixture-store.mjs';
import {stellarContinuationFixture,expectedStellarAction} from '../scripts/helpers/stellar-consent-browser-fixtures.mjs';
function inputs(){const directory=new URL('./fixtures/release-ui-v1/',import.meta.url),manifest=JSON.parse(readFileSync(new URL('manifest.json',directory))),encoded=readFileSync(new URL('snapshots.json.gz.b64',directory),'utf8');assert.equal(sha256(encoded),manifest.archiveSha256);const b=validateEnvelope(manifest,JSON.parse(gunzipSync(Buffer.from(encoded,'base64')))),prepare=id=>{const f=b.fixtures[id],r=restoreReleaseUiFixtureState(f,id);return {fixture:{...f,state:r.state},proof:r.compatibility};};return {before:prepare('stellarInspected'),after:prepare('stellarExtension'),prepare};}
test('continuous cooperation and independently imported successor retain their distinct legitimate initialization histories',()=>{
 const {before,after}=inputs(),original=structuredClone(after.fixture),action=restoreGame(JSON.parse(JSON.stringify(before.fixture.state)));const result=act(action,before.fixture.action,before.fixture.payload);assert.equal(result.ok,true,result.message);assert.deepEqual(action,expectedStellarAction(before.fixture));assert.deepEqual(action.planetaryResponseNetwork.baseline,[]);assert.deepEqual(after.fixture.state.planetaryResponseNetwork.baseline,[{id:'human-2',at:725.25}]);
 const continuation=stellarContinuationFixture(before.fixture,after.fixture,after.proof);assert.deepEqual(continuation.state,action);const wrongBaseline=structuredClone(action);wrongBaseline.planetaryResponseNetwork.baseline=structuredClone(after.fixture.state.planetaryResponseNetwork.baseline);assert.throws(()=>assert.deepEqual(wrongBaseline,continuation.state));assert.deepEqual(after.fixture,original);assert.deepEqual(restoreGame(structuredClone(action)),action);
 const paid=expectedStellarAction(continuation);assert.deepEqual(paid.planetaryResponseNetwork.baseline,[]);assert.deepEqual(restoreGame(structuredClone(paid)),paid);assert.equal(action.sites.find(t=>t.id==='lunar_refuge').biomass-paid.sites.find(t=>t.id==='lunar_refuge').biomass,100);
});
test('continuation rejects original state drift, live owner replacement and absent provenance',()=>{
 const {before,after}=inputs();assert.throws(()=>stellarContinuationFixture(before.fixture,after.fixture,null));assert.throws(()=>stellarContinuationFixture(before.fixture,after.fixture,{...after.proof,owners:after.proof.owners.filter(k=>k!=='planetaryResponseNetwork')}));
 for(const mutate of [s=>s.sites[0].biomass++,s=>s.planetaryResponseNetwork.serial++,s=>s.planetaryResponseNetwork.baseline=[]]){const changed=structuredClone(after.fixture);mutate(changed.state);const proof={...after.proof,restoredStateSha256:sha256(changed.state)};assert.throws(()=>stellarContinuationFixture(before.fixture,changed,proof));}
 const current={...after.fixture,state:expectedStellarAction(before.fixture)};assert.deepEqual(stellarContinuationFixture(before.fixture,current,null).state,current.state);
});

test('the other archived stellar action boundary needs no continuation adjustment',()=>{
 const {prepare}=inputs(),funded=prepare('stellarSafeguard'),probation=prepare('stellarProbation');assert.deepEqual(expectedStellarAction(funded.fixture),probation.fixture.state);
});
