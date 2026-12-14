import test from 'node:test';
import assert from 'node:assert/strict';
import {act,step,restoreGame,quoteLivingBodyMolt,quoteFeedingFront,getView} from '../src/engine.js';
import {distributedBodyOperatingCount} from '../src/distributed-body.js';
import {bodyOperatingQuote} from '../src/body-operation.js';
import {nativeBodyFixture,atBody,advanceNativeBody} from './helpers/living-organism-native-body-fixture.js';
const call=(s,a,p)=>{const r=act(s,a,p);assert.equal(r.ok,true,`${a}: ${r.message||r.reason}`);return r;};
test('public paid molt interrupts real source output, completes allocated native work and reloads exactly',()=>{
 const s=nativeBodyFixture(),t=atBody(s),p={siteId:t.id,fromOrganId:'feeder',organId:'conduit',confirm:true};
 const q=quoteLivingBodyMolt(s,p);assert.equal(q.ok,true,q.reason);const bank=t.biomass,capital=t.organCosts.feeder.at(-1),before=t.organs.conduit;
 call(s,'living-body-molt',p);const j=s.livingBodyNetwork.jobs.at(-1);assert.equal(t.biomass,bank-q.cost);assert.equal(distributedBodyOperatingCount(s,t,'feeder'),1);assert.equal(t.organs.feeder,2);assert.equal(bodyOperatingQuote(s,t).organMaintenance>0,true);
 step(s,.25);assert.ok(j.progress>0);assert.deepEqual(restoreGame(structuredClone(s)),s);
 advanceNativeBody(s,()=>j.status==='completed',90);assert.equal(t.organs.feeder,1);assert.equal(t.organs.conduit,before+1);assert.equal(t.organCosts.conduit.at(-1),capital+j.cost);assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('public remote feeding front uses actual freight and real paid completed growth',()=>{
 const s=nativeBodyFixture(),source=atBody(s,'marsh'),home=atBody(s),p={siteId:'marsh',receiverId:'hollow',plan:'rapid',organId:'conduit',confirm:true};
 const q=quoteFeedingFront(s,p);assert.equal(q.ok,true,q.reason);const before=home.organs.conduit,stock=source.feedstock;call(s,'feeding-front-start',p);const front=s.feedingFronts.plans.at(-1),j=s.hungerSwarm.jobs.find(j=>j.id===front.nativeJobId);assert.equal(source.feedstock,stock-j.stock);assert.equal(front.delivered,0);
 advanceNativeBody(s,()=>j.status==='complete',150);assert.equal(j.status,'complete');assert.ok(front.delivered<=j.yielded);assert.ok(front.deliveryTicks>0,'Native bank transfer hook must record real delivery.');
 advanceNativeBody(s,()=>front.status==='completed',180);assert.ok(front.deliveryTicks>0);assert.ok(front.growthCost>0);assert.equal(home.organs.conduit,before+1);assert.ok(front.completedAt<front.endedAt,'Installed growth must be useful while the remaining source finishes.');const restored=restoreGame(structuredClone(s));assert.deepEqual(restored,s);assert.deepEqual(restored.feedingFronts,s.feedingFronts);assert.deepEqual(restored.hungerSwarm,s.hungerSwarm);
});
test('public discard cannot regenerate destroyed reserved biosphere stock or credit food',()=>{
 const s=nativeBodyFixture(),source=atBody(s,'marsh');call(s,'feeding-front-start',{siteId:'marsh',receiverId:'hollow',plan:'rapid',organId:'conduit',confirm:true});const front=s.feedingFronts.plans.at(-1),j=s.hungerSwarm.jobs.at(-1);advanceNativeBody(s,()=>j.progress>=1,5);const bank=source.biomass,stock=source.feedstock,processed=j.processed;
 call(s,'feeding-front-discard',{id:front.id,confirm:true});assert.equal(source.biomass,bank);assert.equal(source.feedstock,stock);assert.equal(j.lostStock,j.stock-processed);const frozenLost=j.lostStock;
 advanceNativeBody(s,()=>s.elapsed>=10,15);assert.equal(j.lostStock,frozenLost);assert.ok(source.feedstock<=stock+1e-7,'Destruction must reduce the permanent regeneration ceiling.');const restored=restoreGame(structuredClone(s));assert.deepEqual(restored,s);assert.deepEqual(restored.feedingFronts,s.feedingFronts);assert.deepEqual(restored.hungerSwarm,s.hungerSwarm);
});
