import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
import {restoreGame,act,step} from '../src/engine.js';import {loseSiteGroups} from '../src/forces.js';
function input(){const raw=gunzipSync(fs.readFileSync('docs/qa/v054-composite-receipt-input/state.json.gz'));const proof=JSON.parse(fs.readFileSync('docs/qa/v054-composite-receipt-input/provenance.json'));assert.equal(createHash('sha256').update(raw).digest('hex'),proof.stateSha256);return restoreGame(JSON.parse(raw));}
function tick(s){if(s.paused)assert(act(s,'pause').ok);step(s,.25);}
function exact(s){assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),JSON.parse(JSON.stringify(s)));}
test('actual continuous composite carries dated recon over paid native route to supplied receiver',()=>{
 const s=input(),g=s.forces.groups.find(g=>g.hiddenSourceId),b=s.hiddenBodies.bodies.find(b=>b.id===g.hiddenSourceId),r=b.receipts[0];assert.equal(s.elapsed,2333.5);assert.equal(r.receivedAt,null);const original=structuredClone(r);exact(s);
 assert.equal(act(s,'group-move',{groupId:g.id,siteId:'quarry'}).ok,true);assert.equal(g.location.kind,'travel');exact(s);
 for(let i=0;i<400&&g.location.kind==='travel';i++){assert.equal(r.receivedAt,null);tick(s);}tick(s);
 assert.equal(g.location.siteId,'quarry');assert.ok(r.receivedAt>s.elapsed-1);assert.equal(r.delivery.via,'connection');assert.equal(r.at,original.at);assert.equal(r.expiresAt,original.expiresAt);assert.ok(r.expiresAt<r.receivedAt,'late arrival does not rejuvenate stale intelligence');assert.deepEqual(r.details,original.details);exact(s);
});
test('destroying actual carrier before return cannot disclose its unreceived observation',()=>{
 const s=input(),b=s.hiddenBodies.bodies[0];loseSiteGroups(s,'city');assert.equal(s.forces.groups.some(g=>g.hiddenSourceId===b.id),false);tick(s);assert.equal(b.receipts[0].receivedAt,null);exact(s);
});
