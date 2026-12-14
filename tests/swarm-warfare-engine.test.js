import {validateInterlockingCheckpointCompatibility} from '../scripts/helpers/interlocking-checkpoint-compatibility.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { recruitForActor } from '../src/forces.js';
import { livingConflictPrepareHuman } from '../src/living-conflict.js';
import { act, restoreGame, step } from '../src/engine.js';
import { createSwarmWarfareEngineFixture, advanceSwarmWarfareUntil as until } from './helpers/swarm-warfare-engine-fixture.js';
const clone = structuredClone;
function cached(key) { const root=new URL('./fixtures/swarm-warfare-v1/',import.meta.url), manifest=JSON.parse(readFileSync(new URL('manifest.json',root))), raw=gunzipSync(Buffer.from(readFileSync(new URL('snapshots.json.gz.b64',root),'utf8').trim(),'base64')); assert.equal(createHash('sha256').update(raw).digest('hex'),manifest.decodedSha256);const s=JSON.parse(raw)[key]; const restored=restoreGame(clone(s));validateInterlockingCheckpointCompatibility(s,restored);assert.deepEqual(restoreGame(clone(restored)),restored);return restored; }
const site = (s,id) => s.sites.find(t => t.id === id);
function nextStepProof(s) { const restored=restoreGame(clone(s)); assert.deepEqual(restored,s); step(s,.25); step(restored,.25); assert.deepEqual(restored,s); }
test('first native raid creates authentic witnessed custody and exact-restorable processing',()=>{
  const {state:s,payload}=createSwarmWarfareEngineFixture();
  assert.deepEqual(restoreGame(clone(s)),s); assert.equal(s.humanAgendas.evidence.length,0); assert.equal(s.livingConflict.plans.length,0);
  const launched=act(s,'swarm-raid-start',payload); assert.equal(launched.ok,true,launched.message);
  const raid=s.swarmRaids.records.find(r=>r.id===launched.raidId);
  until(s,()=>raid.status==='returning',180); assert.equal(raid.captured,60); assert.equal(raid.processed,0);
  const evidence=s.humanAgendas.evidence.find(e=>e.kind==='custody'&&e.source?.system==='swarm-raid'&&e.source.id===raid.id);
  assert.ok(evidence,'native capture must create the first genuine local custody receipt'); assert.ok(raid.custodyObservations.some(o=>`observed:${o.id}`===evidence.source.event));
  nextStepProof(s); until(s,()=>raid.status==='held',80);
  const held=clone(s), processing=restoreGame(clone(held)), stock=site(processing,'hollow').biomass;
  const begun=act(processing,'swarm-raid-process',{raidId:raid.id}); assert.equal(begun.ok,true,begun.message);
  assert.equal(site(processing,'hollow').biomass,stock-60); nextStepProof(processing); assert.equal(processing.swarmRaids.jobs[0].status,'building'); assert.equal(processing.swarmRaids.records[0].processed,0);
  if(process.env.SWARM_WARFARE_EXPORT==='1') { writeFileSync('/tmp/swarm-held-probe.json',JSON.stringify(held)); writeFileSync('/tmp/swarm-warfare-active.json',JSON.stringify(processing)); }
  if(process.env.SWARM_WARFARE_REGENERATE==='1') {
  for(const id of payload.groupIds){const moved=act(s,'group-move',{groupId:id,siteId:'quarry'});assert.equal(moved.ok,true,moved.message);}
  until(s,()=>s.livingConflict.objectives.some(j=>j.kind==='rescue'&&j.status==='active'),400);
    finishRescue(s);
  }
});
function finishRescue(s) {
  const raid=s.swarmRaids.records[0];
  const objective=s.livingConflict.objectives.find(j=>j.kind==='rescue'&&j.status==='active'), preparation=s.livingConflict.plans.find(p=>p.id===objective.adaptationId), operation=s.forces.operations.find(o=>o.id===objective.operationIds[0]);
  assert.equal(preparation.cost,30); assert.equal(preparation.progress,preparation.duration); assert.equal(preparation.status,'committed'); assert.ok(s.humanAgendas.evidence.some(e=>e.id===preparation.evidenceId&&e.kind==='custody')); if(process.env.SWARM_WARFARE_EXPORT==='1')writeFileSync('/tmp/swarm-rescue-active.json',JSON.stringify(s)); assert.equal(operation.status,'moving'); assert.equal(operation.initialSupport,50); nextStepProof(s);
  until(s,()=>raid.status==='rescuing'||objective.status==='interrupted',250); assert.equal(raid.status,'rescuing',objective.reason); assert.equal(operation.status,'won'); assert.equal(objective.moved,60); assert.equal(raid.rescued,0); assert.equal(raid.processed,0); assert.equal(raid.remaining,60);
  nextStepProof(s); const receiving=site(s,raid.rescue.receivingSiteId), census=receiving.population;
  until(s,()=>raid.status==='rescued',100); assert.equal(receiving.population,census+60); assert.equal(raid.rescued,60); assert.equal(raid.remaining,0); assert.equal(raid.processed,0); assert.equal(s.swarmRaids.totals.yielded,0); nextStepProof(s);
}
test('cached genuinely autonomous human response completes paid native battle and escorted census return',()=>finishRescue(cached('rescue')));

test('public engine distinguishes precision removal from clearance retained mass and charges real regrowth',()=>{
  const base=cached('boundary');
  for(const kind of ['strike','clearance']) {
    const s=restoreGame(clone(base));
    for(let i=0;i<3;i++)assert.ok(recruitForActor(s,'cities',site(s,'marsh'),'warden'));
    const e=s.livingConflict.observations.filter(e=>e.actorId==='cities'&&e.siteId==='hollow').at(-1);
    const prep=livingConflictPrepareHuman(s,{actorId:'cities',kind,observationId:e.id,sourceId:'marsh'});assert.equal(prep.ok,true,prep.message);
    until(s,()=>s.livingConflict.objectives.length>0,150); const j=s.livingConflict.objectives[0];
    until(s,()=>s.forces.operations.find(o=>o.id===j.operationIds[0]).status==='fighting',80);
    if(kind==='clearance'&&process.env.SWARM_WARFARE_EXPORT==='1')writeFileSync('/tmp/swarm-clearance-visible.json',JSON.stringify(s));
    until(s,()=>j.status!=='active',220);assert.equal(j.status,'completed',JSON.stringify({kind,j,plans:s.livingConflict.plans,observations:s.livingConflict.observations.filter(e=>e.actorId==='cities'&&e.siteId==='hollow')}));
    const ruins=s.livingConflict.ruins.filter(r=>r.sourceKind==='organ');assert.equal(ruins.length,kind==='clearance'?2:1);
    for(const r of ruins)assert.ok(Math.abs(r.remaining-r.removed*(kind==='clearance'?.1:.35))<1e-8,JSON.stringify(r));
    nextStepProof(s);
    if(kind==='clearance') {
      const ruin=ruins.find(r=>r.organId==='feeder'), before=site(s,'hollow').organCosts.feeder.length;
      const restored=act(s,'life-conflict-restore',{id:ruin.id});assert.equal(restored.ok,true,restored.message);
      until(s,()=>s.livingConflict.work.some(w=>w.ruinId===ruin.id&&w.status==='completed'),180);
      assert.equal(site(s,'hollow').organCosts.feeder.length,before+1);assert.equal(ruin.remaining,0);nextStepProof(s);
    }
  }
});
