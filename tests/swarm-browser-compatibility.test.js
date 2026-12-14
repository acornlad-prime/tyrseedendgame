import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {loadSwarmWarfareBrowserFixtures,restoreSwarmWarfareBrowserFixture} from '../scripts/helpers/swarm-warfare-browser-fixtures.mjs';
const hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const read=()=>JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('./fixtures/swarm-warfare-v1/before.json.gz.b64',import.meta.url),'utf8').trim(),'base64')));
test('all three cached warfare inputs restore strictly without altering original evidence',()=>{
 const original=read(),before=structuredClone(original);
 const fixtures=loadSwarmWarfareBrowserFixtures();
 for(const f of Object.values(fixtures)){
  assert.equal(f.compatibility.sourceStateSha256,f.stateSha256);
  assert.equal(f.compatibility.restoredStateSha256,hash(f.state));
  assert(f.compatibility.additions.includes('openingGuidance'));
  assert.equal(f.state.encounterConsumption,null);
 }
 restoreSwarmWarfareBrowserFixture(original,'before');assert.deepEqual(original,before);
});
test('warfare importer rejects altered source checksum and present malformed opening fields',()=>{
 const forged=read();forged.state.biomass++;assert.throws(()=>restoreSwarmWarfareBrowserFixture(forged,'before'),/checksum/);
 const malformed=read();malformed.state.openingGuidance={version:1,seen:['invented-lesson'],dismissed:false};malformed.stateSha256=hash(malformed.state);
 assert.throws(()=>restoreSwarmWarfareBrowserFixture(malformed,'before'),/Checkpoint differs/);
});
