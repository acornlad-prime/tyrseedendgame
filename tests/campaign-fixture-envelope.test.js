import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {validateEnvelope} from '../scripts/helpers/release-ui-fixture-store.mjs';
const dir=new URL('./fixtures/release-ui-v1/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',dir))),bundle=JSON.parse(gunzipSync(Buffer.from(readFileSync(new URL('snapshots.json.gz.b64',dir),'utf8'),'base64')));
test('immutable schema32 UI envelope explicitly admits current34 importer without modifying archive',()=>{
 assert.equal(manifest.saveVersion,32);const before=JSON.stringify({manifest,bundle});assert.equal(validateEnvelope(manifest,bundle,{saveVersion:34}),bundle);assert.equal(JSON.stringify({manifest,bundle}),before);
});
test('fixture envelope does not silently admit future schemas or unsupported migrations',()=>{
 assert.throws(()=>validateEnvelope({...manifest,saveVersion:35},bundle,{saveVersion:34}),/save version/);
 assert.throws(()=>validateEnvelope(manifest,bundle,{saveVersion:35}),/save version/);
});
