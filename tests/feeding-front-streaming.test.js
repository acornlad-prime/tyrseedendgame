import test from 'node:test';
import assert from 'node:assert/strict';
import {act,restoreGame} from '../src/engine.js';
import {nativeBodyFixture,advanceNativeBody,atBody} from './helpers/living-organism-native-body-fixture.js';
const start=s=>{const r=act(s,'feeding-front-start',{siteId:'marsh',receiverId:'marsh',plan:'rapid',organId:'conduit',confirm:true});assert.equal(r.ok,true,r.message);return s.feedingFronts.plans.at(-1);};
test('actual early output builds useful anatomy while the remaining source stays pausable and restores exactly',()=>{
 const s=nativeBodyFixture(),before=atBody(s,'marsh').organs.conduit,p=start(s),j=s.hungerSwarm.jobs.at(-1);
 advanceNativeBody(s,()=>p.status==='finishing-source',70);
 assert.equal(j.status,'building');assert(j.yielded>=p.goal);assert(p.completedAt<p.startedAt+j.duration);
 assert.equal(atBody(s,'marsh').organs.conduit,before+1);assert.equal(p.endedAt,null);assert(p.growthCost>0);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
 assert.equal(act(s,'feeding-front-pause',{id:p.id}).ok,true);const processed=j.processed;
 advanceNativeBody(s,()=>s.elapsed>=p.completedAt+4,6);assert.equal(j.processed,processed);
 assert.equal(act(s,'feeding-front-resume',{id:p.id}).ok,true);
 advanceNativeBody(s,()=>p.status==='completed',110);
 assert.equal(j.status,'complete');assert(p.endedAt>p.completedAt);assert.equal(atBody(s,'marsh').organs.conduit,before+1);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('cancelling after early installation returns only remaining source, never refunds the installed organ',()=>{
 const s=nativeBodyFixture(),p=start(s),j=s.hungerSwarm.jobs.at(-1);
 advanceNativeBody(s,()=>p.status==='finishing-source',70);
 const t=atBody(s,'marsh'),source=t.feedstock,remaining=j.stock-j.processed,bank=t.biomass,organs=t.organs.conduit,sourceRefund=j.cost*(1-j.progress/j.duration),spent=s.stats.spent;
 assert.equal(act(s,'feeding-front-cancel',{id:p.id}).ok,true);
 assert.equal(p.status,'cancelled');assert.equal(j.status,'cancelled');assert.equal(t.feedstock,source+remaining);
 assert.equal(t.biomass,bank+sourceRefund);assert.equal(s.stats.spent,spent);assert.equal(t.organs.conduit,organs);assert(p.completedAt<=p.endedAt);
 assert.deepEqual(restoreGame(structuredClone(s)),s);
 const bad=structuredClone(s);bad.feedingFronts.plans[0].completedAt=bad.feedingFronts.plans[0].growthStartedAt-1;
 assert.throws(()=>restoreGame(bad));
});
