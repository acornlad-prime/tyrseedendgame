import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreReleaseUiFixtureState} from '../scripts/helpers/release-ui-fixture-store.mjs';
import {stellarContinuationFixture,expectedStellarAction} from '../scripts/helpers/stellar-consent-browser-fixtures.mjs';
const hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
function pair(){
 const bundle=JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('./fixtures/release-ui-v1/snapshots.json.gz.b64',import.meta.url),'utf8'),'base64')));
 const a=bundle.fixtures.stellarInspected,b=bundle.fixtures.stellarExtension;
 const previous={...a,state:restoreReleaseUiFixtureState(a).state},restored=restoreReleaseUiFixtureState(b);
 return {previous,successor:{...b,state:restored.state},compatibility:restored.compatibility};
}
test('actual cached stellar continuation accepts neutral opening defaults without altering original',()=>{
 const p=pair(),before=structuredClone(p);
 const continuation=stellarContinuationFixture(p.previous,p.successor,p.compatibility);
 assert.deepEqual(continuation.state,expectedStellarAction(p.previous));assert.deepEqual(p,before);
});
test('continuation rejects changed opening fields, unlisted owners and earned-resource drift',()=>{
 for(const mutate of [
  p=>{p.successor.state.openingGuidance.dismissed=true;},
  p=>{p.compatibility.owners.push('stats');},
  p=>{p.successor.state.sites[0].biomass++;},
  p=>{p.successor.state.encounterConsumption={deaths:1};},
  p=>{p.successor.state.predatoryGrowth.spentKg=1;}
 ]){
  const p=pair();mutate(p);p.compatibility.restoredStateSha256=hash(p.successor.state);
  assert.throws(()=>stellarContinuationFixture(p.previous,p.successor,p.compatibility));
 }
});
