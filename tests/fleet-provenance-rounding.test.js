import test from 'node:test';
import assert from 'node:assert/strict';
import {createFleet,emptyVesselBody,fleetRecord,reconcileLots,takeLots} from '../src/fleet-state.js';
import {certifyHostUnload,sourceLotDetail} from '../src/harvest-provenance.js';
import {restoreFleet,validateHarvestProvenance} from '../src/fleet-save.js';

const sourceId='cinderbelt',targetId='lunar_refuge';
function fixture(amount,harvestedAmount=amount){
  const body={...emptyVesselBody(),built:true,capital:2200,siteId:sourceId,location:targetId,biomass:amount};
  const target={id:targetId,act:5,owned:true,health:1,organs:{heart:1}};
  const s={elapsed:15435,sites:[{id:sourceId},target],campaign:{factions:{},daughters:[]},late:{ark:body},mobility:{stripped:{[sourceId]:{yielded:harvestedAmount}}},fleet:createFleet(body)};
  const v=s.fleet.vessels[0];
  v.lots=[{sourceId,amount,loadedAt:14760,harvestSourceId:sourceId,harvestedAmount}];
  return {s,v,target};
}
function roundtrip(s){
  const raw=structuredClone(s),expected=structuredClone(s.fleet);
  restoreFleet(raw.fleet,raw);
  validateHarvestProvenance(raw);
  assert.deepEqual(raw.fleet,expected);
  return raw;
}
function assertBounded(lots){for(const l of lots){assert.ok(l.harvestedAmount>=0);assert.ok(l.harvestedAmount<=l.amount);if(l.hostCreditAmount!==undefined)assert.ok(l.hostCreditAmount<=l.harvestedAmount);}}

test('native harvest split bounds the exact earned unload fraction and once-only Host credit',()=>{
  const amount=1354.9718200003663,part=990.679999999993;
  const {s,v,target}=fixture(amount);
  roundtrip(s);
  const lots=certifyHostUnload(s,v,target,takeLots(v,part));
  v.body.biomass-=part;
  v.totals.unloaded+=part;
  fleetRecord(s,'unloaded',v,{targetId,amount:part,detail:{sourceLots:lots.map(sourceLotDetail)}});
  const row=s.fleet.history.at(-1).detail.sourceLots[0];
  assert.equal(row.amount,part);
  assert.equal(row.harvestedAmount,part);
  assert.equal(row.hostCreditAmount,part);
  assert.equal(s.fleet.harvestCredits[sourceId],part);
  assert.equal(v.lots[0].harvestedAmount,amount-part);
  assert.equal(v.lots[0].harvestedAmount+row.hostCreditAmount,amount);
  assertBounded([...v.lots,row]);
  roundtrip(s);
  for(const field of ['harvestedAmount','hostCreditAmount']){
    const forged=structuredClone(s),lot=forged.fleet.history.at(-1).detail.sourceLots[0];
    lot[field]=part+Number.EPSILON*part;
    assert.throws(()=>restoreFleet(forged.fleet,forged),/fleet memory is malformed/,'even a rounding-sized forged receipt remains invalid');
  }
});

test('native consumption reconciliation bounds remaining harvest without creating certification',()=>{
  const {s,v}=fixture(.113);
  v.body.biomass-=.08249;
  reconcileLots(v);
  assertBounded(v.lots);
  assert.equal(v.lots[0].amount,v.body.biomass);
  assert.equal(v.lots[0].harvestedAmount,v.body.biomass);
  roundtrip(s);
});

test('partial, complete and repeated splits preserve bounded finite source accounting',()=>{
  for(const fraction of [0,.1,.73,1]){
    const {v}=fixture(1354.9718200003663,1354.9718200003663*fraction);
    const initial=v.lots[0].harvestedAmount;
    let transferred=0;
    for(const amount of [990.679999999993,17.031,200,1000]){
      const part=Math.min(amount,v.body.biomass),lots=takeLots(v,part);
      v.body.biomass-=part;
      assertBounded([...lots,...v.lots]);
      transferred+=lots.reduce((n,l)=>n+l.harvestedAmount,0);
      const total=transferred+v.lots.reduce((n,l)=>n+l.harvestedAmount,0);
      assert.ok(Math.abs(total-initial)<1e-10);
    }
    assert.equal(v.lots.length,0);
    assert.equal(v.body.biomass,0);
  }
});
