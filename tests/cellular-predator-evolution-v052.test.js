import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {restoreGame,act,step} from '../src/engine.js';
import {microbialOriginView} from '../src/microbial-origin.js';
import {predatorHuntQuote,startPredatorHunt,tickPredatorHunt,restorePredation} from '../src/cellular-predation.js';
import {physiologyRates} from '../src/cellular-physiology.js';
import {restoreCellularHabitat} from '../src/cellular-habitat.js';
const earned=()=>restoreGame(JSON.parse(fs.readFileSync(new URL('./fixtures/cellular-opening/earned-v4-early-colony-20261022.json',import.meta.url))));
const advance=(s,n)=>{for(let i=0;i<n*4;i++)step(s,.25);};
const close=(a,b)=>assert.ok(Math.abs(a-b)<=Math.max(Math.abs(a),Math.abs(b),1e-30)*1e-8,`${a} != ${b}`);
function adapted(){const s=earned(),before=s.microbialOrigin.physiology.spentKg,result=act(s,'life-microbe-specialize',{id:'predatory'});assert.equal(result.ok,true);assert(result.costKg>0);advance(s,21);assert.equal(s.microbialOrigin.physiology.plan,'predatory');assert(s.microbialOrigin.physiology.spentKg>before);return s;}
test('earned colony pays adaptation then hunt, consumes actual predators, loses real tissue and restores mid/completed work',()=>{
 const s=adapted(),m=s.microbialOrigin,view=microbialOriginView(s),q=view.cellular.predatorHunt,local=m.cellular.habitat.patches[m.cellular.patch],before={pred:local.predatorKg,gathered:m.gatheredKg,digested:m.cellular.habitat.digestedKg,captured:m.cellular.predation?.capturedKg||0};assert(q.ok&&q.favorable);const result=act(s,'life-microbe-hunt',{});assert(result.ok);assert.equal(result.costKg,q.costKg);assert.equal(m.cellular.predation.job.progress,0);assert.deepEqual(restoreGame(structuredClone(s)).microbialOrigin,m);
 for(const action of ['life-microbe-hunt','life-microbe-move','life-microbe-specialize','life-microbe-geometry','life-microbe-metabolism'])assert.equal(act(s,action,{id:'shelter'}).ok,false,action);
 advance(s,12);const out=m.cellular.predation.lastOutcome;assert.equal(out.status,'captured');assert(out.capturedKg>0&&out.capturedKg<=before.pred);assert(out.lostKg>0);assert.equal(m.cellular.predation.job,null);close(m.cellular.predation.capturedKg-before.captured,out.capturedKg);assert(m.gatheredKg>=before.gathered+out.capturedKg);assert(m.cellular.habitat.digestedKg>=before.digested+out.capturedKg);assert.deepEqual(restoreGame(structuredClone(s)).microbialOrigin,m);
});
test('cancel consumes committed food, no reward/refund, and blocks parallel body commitments only while active',()=>{
 const s=adapted(),m=s.microbialOrigin,t=s.sites.find(x=>x.id===m.siteId),before=t.biomass;assert(act(s,'life-microbe-hunt',{}).ok);const paid=m.cellular.predation.job.costKg,after=t.biomass;close(before-after,paid);assert(act(s,'life-microbe-hunt-cancel',{}).ok);assert.equal(t.biomass,after);assert.equal(m.cellular.predation.capturedKg,0);assert.equal(m.cellular.predation.lastOutcome.status,'cancelled');assert.equal(act(s,'life-microbe-hunt-cancel',{}).ok,false);assert.deepEqual(restoreGame(structuredClone(s)).microbialOrigin,m);
});
test('authored damaged attacker can fail: capability follows vulnerable surviving tissue, loss and reward conserve habitat mass',()=>{
 const s=adapted(),m=s.microbialOrigin,c=m.cellular,h=c.habitat,p=h.patches[c.patch];
 // Authored destructive stress, not claimed earned play: transfer real grown tissue
 // to the same native predator/waste owners before issuing the actual attack.
 const damage=m.automaticGrowthKg-1e-18;m.automaticGrowthKg-=damage;m.investedLivingMassKg-=damage;h.tissueConsumedKg+=damage;p.predatorKg+=damage*.8;p.wasteKg+=damage*.2;h.ecologicalWasteKg+=damage*.2;
 const q=predatorHuntQuote(m,Infinity,physiologyRates(m));assert(q.ok&&!q.favorable);assert(q.capabilityKg<=m.automaticGrowthKg*3);const bodyBefore=m.automaticGrowthKg,preyBefore=p.predatorKg;startPredatorHunt(m,q,s.elapsed);c.spentKg+=q.costKg;c.wasteKg+=q.costKg;h.otherWasteKg+=q.costKg;p.wasteKg+=q.costKg;
 const out=tickPredatorHunt(m,12,s.elapsed+12,{powerFactor:1,upkeepSupport:1},physiologyRates(m),1);assert.equal(out.status,'repelled');assert.equal(out.capturedKg,0);assert(out.lostKg>0&&out.lostKg<=bodyBefore);close(p.predatorKg,preyBefore+out.lostKg*.8);assert.deepEqual(restoreCellularHabitat(h,m),h);assert.deepEqual(restorePredation(c.predation,m,s.elapsed+12),c.predation);
});
test('no risk-free fixed-body attack, no exhausted prey reward, unavailable support stalls paid work',()=>{
 const s=adapted(),m=s.microbialOrigin,c=m.cellular,q=predatorHuntQuote(m,Infinity);const body=m.automaticGrowthKg;m.automaticGrowthKg=0;assert.equal(predatorHuntQuote(m,Infinity).ok,false);m.automaticGrowthKg=body;const predators=c.habitat.patches[c.patch].predatorKg;c.habitat.patches[c.patch].predatorKg=0;assert.equal(predatorHuntQuote(m,Infinity).ok,false);c.habitat.patches[c.patch].predatorKg=predators;startPredatorHunt(m,q,s.elapsed);assert.equal(tickPredatorHunt(m,100,s.elapsed+100,{powerFactor:0,upkeepSupport:1},{},1),null);assert.equal(c.predation.job.progress,0);
});
test('ecological forms are stable local archetypes, undiscovered populations reveal no form or biomass',()=>{
 const s=earned(),m=s.microbialOrigin;m.surveyed=false;const v=microbialOriginView(s);assert.equal(v.cellular.localForms,undefined);assert.equal(v.cellular.predatorHunt.known,false);assert.equal(v.cellular.predatorHunt.targetKg,null);assert(v.cellular.neighbors.every(x=>!x.known));for(const p of v.cellular.neighbors.filter(x=>!x.known)){assert.equal(p.forms,undefined);assert.equal(p.predatorKg,undefined);}m.surveyed=true;assert(microbialOriginView(s).cellular.neighbors.every(x=>x.forms?.method));
});
test('hunt restoration rejects invented rewards, unearned design and malformed active commitment',()=>{
 const s=adapted(),m=s.microbialOrigin;assert(act(s,'life-microbe-hunt',{}).ok);for(const change of [x=>x.capturedKg=1,x=>x.job.costKg*=2,x=>x.job.progress=12,x=>x.job.patch='shelter']){const copy=structuredClone(m.cellular.predation);change(copy);assert.throws(()=>restorePredation(copy,m,s.elapsed),/malformed/);}const copy=structuredClone(m);copy.physiology.jobs=[];assert.throws(()=>restorePredation(m.cellular.predation,copy,s.elapsed),/malformed/);
});
test('paid sensory and protective adaptations change actual exposure and sensing rather than grant a free defense flag',()=>{
 for(const id of ['sensory','protective']){const s=earned(),m=s.microbialOrigin,before=physiologyRates(m),result=act(s,'life-microbe-specialize',{id});assert(result.ok&&result.costKg>0);assert.equal(m.physiology.plan,'balanced');advance(s,21);const after=physiologyRates(m);assert.equal(m.physiology.plan,id);if(id==='sensory'){assert(after.sensingMultiplier>before.sensingMultiplier);assert(m.physiology.shares[2]<.25);}if(id==='protective'){assert(after.exposureMultiplier<before.exposureMultiplier);assert(m.physiology.shares[0]<.35);}assert.deepEqual(restoreGame(structuredClone(s)).microbialOrigin,m);}
});
