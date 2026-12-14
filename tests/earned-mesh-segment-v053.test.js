import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame} from '../src/engine.js';
const hash=x=>createHash('sha256').update(x).digest('hex');
function load(stem){const receipt=JSON.parse(readFileSync(`docs/qa/${stem}.json`)),d=receipt.derivedState,archive=readFileSync(d.path);assert.equal(hash(archive),d.archiveSha256);const bytes=gunzipSync(Buffer.from(archive.toString(),'base64'));assert.equal(hash(bytes),d.stateSha256);const state=JSON.parse(bytes);assert.deepEqual(restoreGame(structuredClone(state)),state);assert.deepEqual(receipt.assistance,[]);assert(receipt.sourceStable);return {receipt,state};}
test('earned early mesh fixture keeps paid design and later paid local expression',()=>{const {receipt:r,state:s}=load('v053-earned-mesh-early-segment');assert.equal(s.elapsed,560);assert(s.microbialOrigin.physiology.jobs.some(j=>j.to==='predatory'&&j.status==='completed'));const b=s.predatoryGrowth.bodies.find(x=>x.siteId==='hollow');assert.equal(b.form,'mesh');assert.equal(b.capitalKg,42);assert.equal(b.job,null);assert(r.decisions.some(x=>x.action==='life-microbe-specialize'&&x.payload.id==='predatory'));assert(r.decisions.some(x=>x.action==='predatory-growth'&&x.alternatives[0].costKg===42));});
test('matched earned branches expose inefficient prefunding rather than presenting it as required',()=>{const early=load('v053-earned-mesh-early-segment'),prefund=load('v053-earned-mesh-segment');assert.equal(early.receipt.parent.sha256,prefund.receipt.parent.sha256);assert.equal(early.receipt.sourceFingerprint,prefund.receipt.sourceFingerprint);assert.equal(prefund.state.elapsed-early.state.elapsed,385);assert.equal(early.receipt.nativeSeconds,271);assert.equal(prefund.receipt.nativeSeconds,656);});
