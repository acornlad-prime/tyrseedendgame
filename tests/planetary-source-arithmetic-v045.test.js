import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
import {beginPlanetarySourceArithmetic,addPlanetarySourceAmount,planetarySourceArithmeticValid} from '../src/planetary-source-arithmetic.js';
import {restoreGame,step} from '../src/engine.js';
const path=new URL('./fixtures/planetary-mind-v045/earned-retention-eleven-million-v1.json.gz.b64',import.meta.url);
const raw=JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(path,'utf8'),'base64')));
test('unchanged earned material account restores within its documented accumulation bound',()=>{
 const before=JSON.stringify(raw),s=restoreGame(structuredClone(raw));assert.deepEqual(s,raw);assert.equal(JSON.stringify(raw),before);
 const r=s.planetaryTheaters.theaters.ocn_n_pacific;assert.equal(r.stockKg+r.withdrawnKg-r.initialStockKg,2.40625);
 const fake=structuredClone(raw);fake.planetaryTheaters.theaters.ocn_n_pacific.stockKg+=1e6;assert.throws(()=>restoreGame(fake),/Planetary theater memory/);
});
test('future compensated accumulation freezes historical error instead of enlarging its allowance',()=>{
 const r=structuredClone(raw.planetaryTheaters.theaters.ocn_n_pacific);beginPlanetarySourceArithmetic(r);const offsets=structuredClone(r.arithmetic.offsets),epoch=r.arithmetic.startEvent,density=r.initialStockKg/r.initialAreaKm2;
 for(let i=0;i<100000;i++){const kg=1234567.8912345;addPlanetarySourceAmount(r,'withdrawnKg',kg);addPlanetarySourceAmount(r,'harvestedKg',kg);addPlanetarySourceAmount(r,'stockKg',-kg);addPlanetarySourceAmount(r,'consumedAreaKm2',kg/density);r.materialEvents++;}
 assert.ok(planetarySourceArithmeticValid(r));assert.deepEqual(r.arithmetic.offsets,offsets);assert.equal(r.arithmetic.startEvent,epoch);
 r.stockKg+=1000;assert.equal(planetarySourceArithmeticValid(r),false);r.arithmetic.offsets.stockKg+=1000;assert.equal(planetarySourceArithmeticValid(r),false);
});
test('forged large event counts do not create an unbounded numerical allowance',()=>{
 const r=structuredClone(raw.planetaryTheaters.theaters.ocn_n_pacific);r.materialEvents=1e12;r.stockKg+=1e6;assert.equal(planetarySourceArithmeticValid(r),false);
});
test('the next ordinary earned microstep preserves exact current save and source compensation',()=>{
 const s=restoreGame(structuredClone(raw)),at=s.elapsed;step(s,.25/s.speed);assert.equal(s.elapsed,at+.25);assert.ok(Object.values(s.planetaryTheaters.theaters).some(r=>r.arithmetic));assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
