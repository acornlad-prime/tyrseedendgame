import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreGame} from '../src/engine.js';
import {restoreHumanAgendas} from '../src/human-agendas.js';
const fixture=()=>restoreGame(JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-invasion-v044/earned-pre-promotion-v1.json.gz.b64',import.meta.url),'utf8').trim(),'base64'))));
// Authored terminal boundary from an existing earned funded native operation.
test('funded human agenda retains history after its last assigned group is destroyed',()=>{
 const s=fixture(),p=s.humanAgendas.plans.find(p=>p.kind==='protect'&&p.resultId&&s.forces.operations.some(o=>o.id===p.resultId));assert(p);
 const o=s.forces.operations.find(o=>o.id===p.resultId);assert(o.initialCapital>0&&o.initialSupport>0);
 o.groupIds=[];o.losses=o.initialCapital;o.status='lost';o.reason='No assigned body remains.';p.status='interrupted';p.endedAt=s.elapsed;
 assert.doesNotThrow(()=>restoreHumanAgendas(s.humanAgendas,s));
 o.status='holding';assert.throws(()=>restoreHumanAgendas(s.humanAgendas,s),/malformed/);
 o.status='lost';o.losses=o.initialCapital/2;assert.throws(()=>restoreHumanAgendas(s.humanAgendas,s),/malformed/);
 o.status='withdrawn';o.losses=0;assert.doesNotThrow(()=>restoreHumanAgendas(s.humanAgendas,s));assert.equal(o.losses,0,'Later extinction must not become a fabricated loss of the earlier withdrawn duty.');
});

// Authored numeric boundary, not an earned material or completion grant.
import {planetaryWorldSourceExhaustion} from '../src/planetary-theaters.js';
test('planetary exhaustion retains trace matter and rejects substantive unfinished sources',()=>{
 const s={planetaryTheaters:{theaters:{a:{initialStockKg:5e14,stockKg:.75},b:{initialStockKg:4e14,stockKg:.6}}}},proof={named:{feedstockKg:0},totals:{nativeRemainderStockKg:.1}},before=structuredClone(s);
 assert(planetaryWorldSourceExhaustion(s,proof).complete);assert.deepEqual(s,before);
 s.planetaryTheaters.theaters.a.stockKg=100;assert.equal(planetaryWorldSourceExhaustion(s,proof).complete,false);
 s.planetaryTheaters.theaters.a.stockKg=.75;proof.named.feedstockKg=2;assert.equal(planetaryWorldSourceExhaustion(s,proof).complete,false);
});

import {restoreDominion} from '../src/dominion.js';
test('native government history preserves a defeated sibling as prior owner without inventing a faction',()=>{
 const s=fixture(),raw=structuredClone(s.dominion),id=Object.keys(raw.regions)[0];assert(id);
 raw.regions[id].previousOwner='sibling';
 const restored=restoreDominion(raw,s);assert.equal(restored.regions[id].previousOwner,'sibling');
 assert.equal(s.campaign.factions.sibling,undefined);
 raw.regions[id].previousOwner='invented-owner';assert.throws(()=>restoreDominion(raw,s));
});
