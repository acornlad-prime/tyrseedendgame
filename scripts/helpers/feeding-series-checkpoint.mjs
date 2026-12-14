/** Explicit native-schema branch of byte-preserved earned v0.23 Dominion.
 * No gameplay time, people, anatomy, occupation victory or consent is granted. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame} from '../../src/engine.js';
const hash=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
export function feedingSeriesCheckpoint(){
 const path=new URL('../../tests/fixtures/earned-v023/dominion-inheritance-latest.json.gz.b64',import.meta.url),bytes=readFileSync(path),raw=gunzipSync(Buffer.from(bytes.toString(),'base64'));
 assert.equal(hash(bytes),'c5895e12f723dc5f2b6fb0094d456071b0755a48786fa4a24e94edfef0285c7b');
 assert.equal(hash(raw),'98fbad0508a23e2086d23dce4cef1474c1bde3abb21f309497fdd2393b3cc5f5');
 const original=JSON.parse(raw),state=restoreGame(original),restoredHash=hash(state);
 state.selectedSite='coast'; // Ordinary interface selection only.
 assert.deepEqual(restoreGame(structuredClone(state)),state);
 return {state,provenance:{kind:'earned-derived',source:'tests/fixtures/earned-v023/dominion-inheritance-latest.json.gz.b64',sourceArchiveSha256:hash(bytes),sourceBytesSha256:hash(raw),sourceStateSha256:hash(original),restoredStateSha256:restoredHash,branchStateSha256:hash(state),claim:'Historical earned body and actual occupations, explicit current native schema migration and Coast UI selection only. Not a freshly earned current-runtime campaign or pacing result.'}};
}
