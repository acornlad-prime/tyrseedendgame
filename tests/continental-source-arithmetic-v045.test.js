import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame,step} from '../src/engine.js';
import {beginHungerDomainSourceArithmetic,addHungerDomainSourceAmount,hungerDomainSourceArithmeticValid} from '../src/hunger-domain-source-arithmetic.js';
const path=new URL('./fixtures/planetary-mind-v045/earned-retention-hundred-million-developing-v1.json.gz.b64',import.meta.url);
const bytes=gunzipSync(Buffer.from(fs.readFileSync(path,'utf8'),'base64')),raw=JSON.parse(bytes);

test('the exact earned continental boundary restores without rewriting its actual stock or history',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'dea86bd474c94071c909911e5ae3ad42b18add4b9808baf06deb44bc18893fbf');
 assert.equal(raw.elapsed,21443);
 assert.equal(raw.hungerDomains.domains.asia.stock,51012971500091.21);
 const before=JSON.stringify(raw);assert.deepEqual(restoreGame(structuredClone(raw)),raw);assert.equal(JSON.stringify(raw),before);
 for(const domain of Object.values(raw.hungerDomains.domains))assert.equal(domain.stockArithmetic,undefined);
 const forged=structuredClone(raw);forged.hungerDomains.domains.asia.stock+=1e6;
 assert.throws(()=>restoreGame(forged),/Continental operation memory/);
});

test('a real earned microstep freezes existing error and preserves compensation across exact save restoration',()=>{
 const s=restoreGame(structuredClone(raw));step(s,.25/s.speed);
 assert.equal(s.elapsed,21443.25);
 assert.equal(s.hungerDomains.domains.asia.stockArithmetic.offset,-1.4921875);
 assert.equal(s.hungerDomains.domains.asia.stockArithmetic.startEvent,22996);
 assert.ok(hungerDomainSourceArithmeticValid(s,'asia'));
 assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
 for(const mutate of [
  r=>r.stock+=1000,
  r=>r.stockArithmetic.offset+=1000,
  r=>r.stockArithmetic.corrections.stock+=1000,
  r=>r.stockArithmetic.extra=0,
  r=>r.stockArithmetic.corrections.counterfeitReceipt=0,
  r=>r.stockArithmetic.corrections['front:hunger-domain-999:materialConsumed']=0,
 ]){const fake=structuredClone(s);mutate(fake.hungerDomains.domains.asia);assert.throws(()=>restoreGame(fake),/Continental operation memory/);}
});

test('all native source receipt paths remain compensated without an event-growing allowance',()=>{
 // Authored numerical unit state, not a playable or earned campaign fixture.
 const s={hungerDomains:{domains:{d:{initialStock:1e14,stock:1e14}},jobs:[{id:'hunger-domain-1',domainId:'d',materialConsumed:0}]},planetaryScale:{domains:{d:{withdrawnKg:0,renewedKg:0}}},planetaryTheaters:{theaters:{},nativeRemainders:{d:{withdrawnKg:0,materialEvents:0}}}};
 beginHungerDomainSourceArithmetic(s,'d');const original=structuredClone(s.hungerDomains.domains.d.stockArithmetic);
 for(let i=0;i<100000;i++){
  for(const key of ['nativeWithdrawnKg','scaleWithdrawnKg','front:hunger-domain-1:materialConsumed']){
   const kg=1234567.8912345;addHungerDomainSourceAmount(s,'d','stock',-kg);addHungerDomainSourceAmount(s,'d',key,kg);
  }
  const renewed=23456.78912345;addHungerDomainSourceAmount(s,'d','stock',renewed);addHungerDomainSourceAmount(s,'d','scaleRenewedKg',renewed);s.planetaryTheaters.nativeRemainders.d.materialEvents++;
 }
 assert.ok(hungerDomainSourceArithmeticValid(s,'d'));
 assert.equal(s.hungerDomains.domains.d.stockArithmetic.offset,original.offset);
 assert.equal(s.hungerDomains.domains.d.stockArithmetic.startEvent,original.startEvent);
 assert.equal(Object.keys(s.hungerDomains.domains.d.stockArithmetic.corrections).length,5);
 const counterfeit=structuredClone(s);counterfeit.hungerDomains.domains.d.stock+=1000;assert.equal(hungerDomainSourceArithmeticValid(counterfeit,'d'),false);
 // Inflated historical event counts cannot bootstrap a huge legacy tolerance.
 delete counterfeit.hungerDomains.domains.d.stockArithmetic;counterfeit.planetaryTheaters.nativeRemainders.d.materialEvents=1e12;assert.equal(hungerDomainSourceArithmeticValid(counterfeit,'d'),false);
});
