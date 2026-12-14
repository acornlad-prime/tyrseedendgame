import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,getView,restoreGame} from '../src/engine.js';
import {createAccessAgreement} from '../src/governance.js';
import {strategicAction,strategicTick,strategicJobReason} from '../src/strategic-operations.js';
import {anatomy} from './helpers/mobility-fixture.js';
const api={attention:()=>30,usedAttention:()=>0};
const at=(s,id)=>s.sites.find(t=>t.id===id);
function fixture(){
  const s=createGame();s.campaign.act=4;s.discoveries.push('rooting','mobility');
  for(const id of ['caldera','orbital'])Object.assign(at(s,id),{owned:true,discovered:true,biomass:1000,health:1});
  anatomy(s,'caldera',{heart:1,feeder:1});anatomy(s,'orbital',{heart:1});
  s.campaign.factions.directorate.relation=50;createAccessAgreement(s,'directorate');
  at(s,'hollow').biomass=1000;
  return s;
}
const payload={sourceId:'caldera',targetId:'orbital',manifest:['feeder'],reserve:20,confirm:true};
test('withdrawal manifest refuses unpaid civic land consent atomically, while people-free reserve travel needs no infrastructure permit',()=>{
  const s=fixture(),before=structuredClone(s),r=strategicAction(s,'strategic-withdrawal',payload,api);
  assert.equal(r.ok,false);assert.match(r.message,/approve this infrastructure/);assert.deepEqual(s,before);
  assert.equal(strategicAction(s,'strategic-withdrawal',{...payload,manifest:[]},api).ok,true);
});
test('expired consent exposes the pending organ blocker without mutating escrow; paid renewal resumes the same manifest',()=>{
  const s=fixture();assert.equal(act(s,'land-permission',{siteId:'orbital',purpose:'infrastructure'}).ok,true);
  assert.equal(strategicAction(s,'strategic-withdrawal',payload,api).ok,true);
  const job=s.strategicOperations.jobs[0],permit=s.governance.agreements.find(a=>a.kind==='land-permission');
  permit.status='completed';permit.elapsed=600;s.elapsed=600;
  const before=structuredClone(s);
  assert.match(strategicJobReason(s,job,api),/approve this infrastructure/);
  assert.match(getView(s).strategicOperations.jobs[0].reason,/approve this infrastructure/);
  assert.deepEqual(s,before,'view/quote never releases escrow or reservations');
  strategicTick(s,{strategicRates:{[job.id]:{rate:1}}},1,api);
  assert.equal(job.manifest[0].status,'pending');assert.equal(job.progress,0);assert.equal(job.delivered,0);
  const fee=job.feeEscrow;
  assert.equal(act(s,'land-permission',{siteId:'orbital',purpose:'infrastructure'}).ok,true);
  assert.equal(strategicJobReason(s,job,api),'');
  strategicTick(s,{strategicRates:{[job.id]:{rate:1}}},1,api);
  assert.equal(job.id,before.strategicOperations.jobs[0].id);assert.equal(job.manifest[0].status,'moving');assert.equal(job.feeEscrow,0);
  assert.equal(s.regionalMobility.jobs[0].fee,fee);
  assert.equal(act(s,'speed',{value:s.speed}).ok,true); // Public dispatcher synchronizes anatomy after the focused subsystem tick.
  assert.deepEqual(restoreGame(structuredClone(s)),s);
});
