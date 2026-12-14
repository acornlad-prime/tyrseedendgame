/** Explicit authored branch of an immutable release checkpoint, not earned
 * travel or a resumed Migration campaign. This helper never advances time. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame} from '../../src/engine.js';
const hash=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
export function migrationHostCheckpoint(){
 const path=new URL('../../tests/fixtures/release-ui-v1/snapshots.json.gz.b64',import.meta.url),bytes=readFileSync(path),bundle=JSON.parse(gunzipSync(Buffer.from(bytes.toString(),'base64')));
 assert.equal(hash(bytes),'2ed68fdcf95744a19f8e614649ab309da0968a9a834939d4a76d8e214d5af987');
 const original=bundle.fixtures.stellarInspected.state;
 assert.equal(hash(original),'605674c605baccc163627b949b5bcc7bf0e1076b2be07776b3403c2ad2a1e8ab');
 const state=restoreGame(structuredClone(original)),at=id=>state.sites.find(t=>t.id===id);
 // These are declared authored boundary edits, not actions in the tested segment.
 // No census, consent, built anatomy, bank, support duration or time is changed.
 state.late.ark.location='pelagos';at('pelagos').discovered=true;at('rendezvous').discovered=true;
 return {state,action:'migration-host-homes',payload:{siteId:'rendezvous'},provenance:{kind:'authored',sourceFixture:'stellarInspected',sourceArchiveSha256:hash(bytes),sourceStateSha256:hash(original),branchStateSha256:hash(state),changes:['Existing ark is authored at adjacent pelagos before the segment.','Pelagos and rendezvous contact is authored as received before the segment.','Native restore supplies only schema defaults; no full campaign or prior voyage is claimed.'],claim:'Paid hosted-receiving construction regression input, not earned travel, route completion, or pacing evidence.'}};
}
