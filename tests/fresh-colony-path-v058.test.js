import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyFreshColonyJournal} from '../scripts/fresh-colony-path-v058.mjs';
const path='docs/qa/v058-fresh-path/colony-004/';
const saved=JSON.parse(readFileSync(path+'checkpoint.json'));
test('genuine fresh colony proof begins at public origin and pays the complete local path',()=>{
 assert.deepEqual(verifyFreshColonyJournal(saved.records),saved.proof);
 assert.equal(saved.records[0].createdBy,'public createGame');
 assert.equal(saved.records.some(r=>r.kind==='development-source-boundary'),false);
 assert.deepEqual(saved.assistance,[]);
 const commands=saved.records.filter(r=>r.kind==='command');
 assert.equal(commands.filter(r=>r.action==='colony-found').length,2);
 assert.equal(commands.filter(r=>r.action==='colony-link').length,1);
 assert.equal(commands.filter(r=>r.action==='colony-harvest').length,1);
 assert(commands.some(r=>r.action==='choice'&&r.payload.id==='withdraw'));
 assert(commands.every(r=>r.result.ok));
 const c=saved.state.colonyFields;
 assert.equal(c.totals.importedKg,12);assert.equal(c.totals.harvestedKg,1);
 assert.equal(c.harvestedBySite.hollow,1);assert.equal(saved.state.localHabitat.colonyExportKg,1);
 assert.equal(c.patches.length,2);assert(c.patches.every(p=>p.job===null));
 const held=c.patches.reduce((a,p)=>a+Object.values(p.anatomy).reduce((x,y)=>x+y,0)+p.links.reduce((x,l)=>x+l.tissueKg,0)+p.reserveKg,0);
 assert(Math.abs(held+c.totals.wasteKg-13)<1e-9);
 assert.equal(saved.state.paused,true);assert.equal(saved.state.elapsed,807);
});
test('journal verification rejects altered continuity and missing records',()=>{
 const changed=structuredClone(saved.records);changed[1].beforeSha256='forged';assert.throws(()=>verifyFreshColonyJournal(changed));
 const skipped=structuredClone(saved.records);skipped.splice(12,1);assert.throws(()=>verifyFreshColonyJournal(skipped));
});
