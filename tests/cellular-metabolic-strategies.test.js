import test from 'node:test';
import assert from 'node:assert/strict';
import {createMicrobialOrigin,microbialOriginAction,microbialOriginRates,microbialOriginTick,microbialOriginView,restoreMicrobialOrigin,microbialAdultEffects} from '../src/microbial-origin.js';
import {cellularRates,cellularView,cellularCapabilities} from '../src/cellular-ecology.js';
const fresh=()=>{const s={elapsed:0,totalGathered:0,exposure:0,stats:{gathered:0,spent:0},origins:{id:'hollow'},sites:[{id:'hollow',owned:true,health:1,biomass:12,feedstock:2200,baseEnergy:4,organs:{}}]};s.microbialOrigin=createMicrobialOrigin(s);return s;};
const tick=(s,n)=>{for(let t=0;t<n;t+=.25){const r=microbialOriginRates(s);s.elapsed+=.25;microbialOriginTick(s,{microbialRates:r},.25);}};
const act=(s,k,id)=>{const r=microbialOriginAction(s,`life-microbe-${k}`,{id});assert.ok(r.ok,r.message);return r;};
const next=(s,id)=>{let budget=8000;while(microbialOriginView(s).options.find(o=>o.id===id)?.reason){assert.ok(budget-->0,`No native progress to ${id}`);tick(s,.25);}act(s,'start',id);while(s.microbialOrigin.jobs.some(j=>j.status==='building')){assert.ok(budget-->0);tick(s,.25);}};
const colony=()=>{const s=fresh();next(s,'thaw');act(s,'sense');tick(s,10);next(s,'colony-thaw');tick(s,20);return s;};
const habitat=()=>{const s=colony();next(s,'habitat');tick(s,10);return s;};
const near=(a,b)=>assert.ok(Math.abs(a-b)<=Math.max(Math.abs(a),Math.abs(b),1e-30)*1e-8,`${a} != ${b}`);

test('mixed metabolism is paid resilience, not a free high-output toggle',()=>{
 const s=colony(),m=s.microbialOrigin,site=s.sites[0],quote=cellularView(m,site.feedstock,site.biomass).metabolisms.find(x=>x.id==='mixed');
 const before=site.biomass;act(s,'metabolism','mixed');near(before-site.biomass,quote.costKg);assert.ok(quote.costKg>0);
 const low=structuredClone(m);low.cellular.habitat.patches.shelter.oxygen=0;
 const aerobic=structuredClone(low);aerobic.cellular.metabolism='aerobic';
 assert.ok(cellularRates(low,100).intakeMultiplier>cellularRates(aerobic,100).intakeMultiplier);
 assert.equal(cellularRates(low,100).yield,.72);assert.ok(cellularRates(low,100).energyMultiplier>1);
 low.cellular.habitat.patches.shelter.oxygen=1;aerobic.cellular.habitat.patches.shelter.oxygen=1;
 assert.ok(cellularRates(low,100).intakeMultiplier<cellularRates(aerobic,100).intakeMultiplier);
 tick(s,20);assert.deepEqual(restoreMicrobialOrigin(m,s),m);
});

test('thermal tissue changes native food, waste, flow and exposure and round trips',()=>{
 const s=habitat(),m=s.microbialOrigin,site=s.sites[0];act(s,'metabolism','thermal');
 assert.equal(cellularRates(m,site.feedstock).yield,.64);assert.equal(cellularRates(m,site.feedstock).energyMultiplier,1.45);
 const cold=structuredClone(s);cold.microbialOrigin.cellular.metabolism='aerobic';
 // Authored environment probe only; complete earned state is retained separately below.
 m.cellular.habitat.patches.shelter.oxygen=.1;cold.microbialOrigin.cellular.habitat.patches.shelter.oxygen=.1;
 act(s,'allocation','rest');act(cold,'allocation','rest');tick(s,3);tick(cold,3);
 assert.ok(m.cellular.habitat.patches.shelter.oxygen>cold.microbialOrigin.cellular.habitat.patches.shelter.oxygen);
 assert.ok(m.cellular.habitat.metabolicWasteKg>0);
 assert.deepEqual(restoreMicrobialOrigin(m,s),m);
 const heat=structuredClone(m),plain=structuredClone(m);heat.stage='tissue';plain.stage='tissue';plain.cellular.metabolism='aerobic';
 const a={...s,microbialOrigin:heat},b={...s,microbialOrigin:plain};a.microbialOrigin.economy.allocation='reserve';b.microbialOrigin.economy.allocation='reserve';
 assert.ok(microbialOriginRates(a).exposurePerSecond>microbialOriginRates(b).exposurePerSecond);
});

test('new metabolic anatomy is stage gated and forged early commitments are rejected',()=>{
 const s=fresh();next(s,'thaw');assert.equal(microbialOriginAction(s,'life-microbe-metabolism',{id:'mixed'}).ok,false);assert.equal(microbialOriginAction(s,'life-microbe-metabolism',{id:'thermal'}).ok,false);
 const h=habitat();act(h,'metabolism','thermal');const bad=structuredClone(h.microbialOrigin);bad.cellular.actions.at(-1).stage='cell';assert.throws(()=>restoreMicrobialOrigin(bad,h),/malformed/);
});

test('metabolism previews are pure quotes of the selected environment and actual food flow balances',()=>{
 const s=habitat(),before=structuredClone(s),m=s.microbialOrigin,site=s.sites[0],v=cellularView(m,site.feedstock,site.biomass);
 for(const q of v.metabolisms){const candidate={...m,cellular:{...m.cellular,metabolism:q.id}};assert.deepEqual(q.preview,cellularRates(candidate,site.feedstock));}
 assert.deepEqual(s,before);act(s,'metabolism','mixed');const r=microbialOriginRates(s),f=r.foodFlow;
 near(f.extractedKgPerSecond,f.metabolicWasteKgPerSecond+f.assimilatedKgPerSecond);
 near(f.assimilatedKgPerSecond,f.upkeepKgPerSecond+f.growthKgPerSecond+f.netReserveKgPerSecond);
});

test('retained digestive capability supports the fermented share and does not grant free material',()=>{
 const s=colony();act(s,'move','brine');tick(s,10);act(s,'encounter','incorporate');act(s,'metabolism','mixed');
 const m=s.microbialOrigin,p=m.cellular.habitat.patches.brine;p.oxygen=0;
 assert.equal(cellularRates(m,s.sites[0].feedstock).yield,.82);
 assert.ok(cellularCapabilities(m).some(c=>c.id==='detritus-digestion'));
 assert.ok(cellularCapabilities(m).some(c=>c.id==='low-oxygen'));
 tick(s,10);assert.deepEqual(restoreMicrobialOrigin(m,s),m);
});

test('an exhausted pocket is explained with counterplay rather than a silent zero rate',()=>{
 const s=habitat();s.sites[0].feedstock=0;const r=microbialOriginRates(s);
 assert.equal(r.intakeKgPerSecond,0);assert.ok(r.limitingFactors.some(x=>x.id==='source'));
 const before=s.microbialOrigin.gatheredKg;tick(s,10);assert.equal(s.microbialOrigin.gatheredKg,before);
});
