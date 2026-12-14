import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame,act,quotePlanetaryInvasion} from '../src/engine.js';
import {planetaryExternalExportSlots,planetaryExportCompactionPlan,archivedPlanetaryExportKg} from '../src/planetary-export-history.js';
import {exportPlanetaryMetabolismQuote,planetaryMetabolismProof} from '../src/planetary-metabolism.js';
import {planetaryAwakeningAction,planetaryAwakeningTick,restorePlanetaryAwakening} from '../src/planetary-awakening.js';
import {fixture} from './fixtures/planetary-awakening-authored-v045.js';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const payload={stageId:'circulation',architecture:'central',confirm:true,source0:'ocn_s_atlantic',source1:'ocn_s_pacific',source2:'ocn_indian'};
function earned(id){return JSON.parse(fs.readFileSync(new URL(`../artifacts/v054-continuous/${id}/checkpoint.json`,import.meta.url))).state;}
function ready(){const raw=earned('186-actual-indian-construction-support');assert.equal(hash(raw),'82394875c88a477f6d0b02e614c66156ca9e6b73dd8c9082ca357e152339a252');const s=restoreGame(raw);assert.deepEqual(s,raw);return s;}
function commit(){const s=ready();assert(act(s,'planetary-awakening-commit',payload).ok);return s;}
const near=(a,b)=>assert(Math.abs(a-b)<=Math.max(1e-5,Math.abs(a)*1e-10),`${a} != ${b}`);
test('actual full175 quote stays read-only and materially unfunded commitment debits nothing',()=>{
 const s=restoreGame(earned('175-actual-planetary-cognition-maturation')),before=structuredClone(s);assert.equal(s.planetaryMetabolism.exports.length,256);assert(planetaryExternalExportSlots(s)>=3);const q=quotePlanetaryInvasion(s,'planetary-awakening-commit',payload);assert.equal(q.ok,false);assert.match(q.reason,/maintenance buffer/);assert.equal(act(s,'planetary-awakening-commit',payload).ok,false);assert.deepEqual(s,before);
});
test('actual funded186 commits three sources atomically after bounded settled-payment compaction',()=>{
 const s=ready(),before=structuredClone(s),q=quotePlanetaryInvasion(s,'planetary-awakening-commit',payload);assert(q.ok,q.reason);assert.deepEqual(s,before);assert.equal(planetaryExportCompactionPlan(s).neural.length,253);
 assert(act(s,'planetary-awakening-commit',payload).ok);assert.equal(s.planetaryMetabolism.exports.length,6);assert.equal(s.planetaryMetabolism.exportHistory.neural.throughSerial,253);assert.deepEqual(s.planetaryNeuralSupport,before.planetaryNeuralSupport);assert.deepEqual(s.planetaryMetabolism.exports.filter(r=>r.purpose==='native-body-supply'),before.planetaryMetabolism.exports.filter(r=>r.purpose==='native-body-supply'));
 for(const id of [payload.source0,payload.source1,payload.source2])near(before.planetaryMetabolism.nodes[id].reserveKg-s.planetaryMetabolism.nodes[id].reserveKg,2.0096e12);
 near(archivedPlanetaryExportKg(s),before.planetaryNeuralSupport.totals.inputKg);assert(planetaryMetabolismProof(s).conserved);assert.deepEqual(restoreGame(s),s);
 const bad=structuredClone(s);bad.planetaryMetabolism.exports.push({...before.planetaryMetabolism.exports[0]});assert.throws(()=>restoreGame(bad));assert.equal(exportPlanetaryMetabolismQuote(s,'ocn_s_pacific',{receiptId:'neural-support:1',purpose:'neural-support:support',amountKg:1000}).ok,false);
});
test('more than256 real paid exports retain bounded donor and organ histories with exact current save proof',()=>{
 const s=commit(),id='ocn_s_pacific',before=structuredClone(s),anatomy=s.planetaryAwakening.pools[id].receipts[0];
 for(let i=0;i<400;i++){const out=act(s,'planetary-awakening-resupply',{theaterId:id,amountKg:1e6});assert(out.ok,out.reason);if(i%100===99)assert.deepEqual(restoreGame(s),s);}
 assert(s.planetaryMetabolism.exports.length<192);assert(s.planetaryAwakening.pools[id].receipts.length<192);const h=s.planetaryMetabolism.exportHistory.awakeningFuel[id];assert(h.count>256);assert.deepEqual(s.planetaryAwakening.pools[id].fuelReceiptHistory,h);assert.deepEqual(s.planetaryAwakening.pools[id].receipts.find(r=>r.id===anatomy.id),anatomy);near(before.planetaryMetabolism.nodes[id].reserveKg-s.planetaryMetabolism.nodes[id].reserveKg,400e6);near(s.planetaryAwakening.pools[id].inputKg-before.planetaryAwakening.pools[id].inputKg,400e6);assert(planetaryMetabolismProof(s).conserved);assert.deepEqual(restoreGame(s),s);
 assert.equal(exportPlanetaryMetabolismQuote(s,id,{receiptId:`awakening:${h.throughSerial}:fuel:${id}`,purpose:'planetary-awakening:fuel',amountKg:1e6}).ok,false);
 for(const mutate of [x=>delete x.planetaryAwakening,x=>delete x.planetaryAwakening.pools[id].fuelReceiptHistory,x=>x.planetaryAwakening.pools[id].fuelReceiptHistory.amountKg*=2,x=>x.planetaryMetabolism.exportHistory.awakeningFuel[id].theaterId='ocn_indian',x=>x.planetaryMetabolism.exportHistory.awakeningFuel[id].lastAt=x.elapsed+1]){const b=structuredClone(s);mutate(b);assert.throws(()=>restoreGame(b));}
});
test('archived neural proof rejects missing owner, changed totals, forged age and serial replay coverage',()=>{
 const s=commit();for(const mutate of [x=>delete x.planetaryNeuralSupport,x=>x.planetaryMetabolism.exportHistory.awakeningFuel=true,x=>x.planetaryMetabolism.exportHistory.neural.records[0].amountKg*=2,x=>x.planetaryMetabolism.exportHistory.neural.records[0].lastAt=x.elapsed,x=>x.planetaryMetabolism.exportHistory.neural.throughSerial++,x=>x.planetaryMetabolism.exportHistory.neural.records[0].theaterId='not-a-real-source',x=>x.planetaryNeuralSupport.serial--]){const b=structuredClone(s);mutate(b);assert.throws(()=>restoreGame(b));}
});
test('actual175 aged payments with genuinely unfinished work compact without maturing or altering any existing brood',()=>{
 const s=restoreGame(earned('175-actual-planetary-cognition-maturation')),first=s.planetaryMetabolism.exports.find(r=>r.id==='neural-support:1'),originalAt=first.at;
 assert(planetaryExportCompactionPlan(s).remove.has(first.id));first.at=s.elapsed;assert.equal(planetaryExportCompactionPlan(s).neural.length,0,'A young first payment prevents advancing the serial prefix');first.at=originalAt;
 const prior=Object.values(s.planetaryNeuralSupport.holders).flatMap(r=>r.broods).map(b=>structuredClone(b)),plan=planetaryExportCompactionPlan(s);assert.equal(prior.length,64);assert(prior.some(b=>plan.remove.has('neural-support:'+b.id.split('-').at(-1))&&b.workKg<b.kg*4));const matured=s.planetaryNeuralSupport.totals.maturedKg,work=s.planetaryNeuralSupport.totals.workKg,lost=s.planetaryNeuralSupport.totals.lostKg;
 const out=act(s,'planetary-neural-support-grow',{holderId:'ocn_southern',amountKg:1000});assert(out.ok,out.reason);assert.equal(s.planetaryMetabolism.exportHistory.neural.throughSerial,242);const after=Object.values(s.planetaryNeuralSupport.holders).flatMap(r=>r.broods);for(const b of prior)assert.deepEqual(after.find(x=>x.id===b.id),b);assert.equal(after.length,65);assert.equal(s.planetaryNeuralSupport.totals.maturedKg,matured);assert.equal(s.planetaryNeuralSupport.totals.workKg,work);assert.equal(s.planetaryNeuralSupport.totals.lostKg,lost);assert.deepEqual(restoreGame(s),s);
});
test('authored automatic-maintenance receipt remains exact even when older than compacted manual fuel payments',()=>{
 const f=fixture();assert(planetaryAwakeningAction(f.s,'planetary-awakening-commit',{stageId:'circulation',confirm:true},f.api).ok);f.advance(181);const id=Object.keys(f.s.planetaryAwakening.pools)[0],p=f.s.planetaryAwakening.pools[id];p.fuelSpentKg+=p.fuelKg;p.fuelKg=0;assert(planetaryAwakeningAction(f.s,'planetary-awakening-maintain',{enabled:true},f.api).ok);f.advance(1);const receiptId=f.s.planetaryAwakening.maintenance.lastResults.find(r=>r.theaterId===id).receiptId,receipt=structuredClone(p.receipts.find(r=>r.id===receiptId));assert(receipt);
 for(let i=0;i<300;i++)assert(planetaryAwakeningAction(f.s,'planetary-awakening-resupply',{theaterId:id,amountKg:1e6},f.api).ok);
 assert.deepEqual(p.receipts.find(r=>r.id===receiptId),receipt);assert.deepEqual(restorePlanetaryAwakening(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);assert(f.s.planetaryMetabolism.exportHistory.awakeningFuel[id].throughSerial>Number(receiptId.split(':')[1]));f.advance(11);assert(!f.s.planetaryAwakening.maintenance.lastResults.some(r=>r.receiptId===receiptId));assert.deepEqual(restorePlanetaryAwakening(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
});
