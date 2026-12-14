import test from 'node:test';
import assert from 'node:assert/strict';
import { createMicrobialOrigin, microbialOriginAction as action, microbialOriginRates as rates, microbialOriginTick as tick, microbialOriginView as view, restoreMicrobialOrigin as restore, microbialAdultEffects } from '../src/microbial-origin.js';
import { createCellularPhysiology, physiologyRates, physiologyAdultEffects } from '../src/cellular-physiology.js';
const fresh=()=>{const s={elapsed:0,totalGathered:0,exposure:0,stats:{gathered:0,spent:0},origins:{id:'hollow'},sites:[{id:'hollow',owned:true,health:1,biomass:12,feedstock:2200,baseEnergy:4,organs:{}}]};s.microbialOrigin=createMicrobialOrigin(s);return s;};
const step=(s,n)=>{for(let t=0;t<n;t+=.25){const r=rates(s);s.elapsed+=.25;tick(s,{microbialRates:r},.25);}};
const act=(s,k,id,extra={})=>{const r=action(s,`life-microbe-${k}`,{id,...extra});assert.ok(r.ok,r.message);return r;};
const next=(s,id)=>{for(let n=0;view(s).options.find(o=>o.id===id)?.reason;n++){assert.ok(n<8000,`bounded ${id}`);step(s,.25);}act(s,'start',id);while(s.microbialOrigin.jobs.some(j=>j.status==='building'))step(s,.25);};
const colony=()=>{const s=fresh();next(s,'thaw');act(s,'sense');step(s,10);next(s,'colony-thaw');return s;};
test('fresh v4 specialization pays material and refits concurrently without click spam',()=>{
 const s=colony();step(s,20);const m=s.microbialOrigin,site=s.sites[0],before=site.biomass,body=m.investedLivingMassKg,quote=view(s).physiology.choices.find(x=>x.id==='digestive');
 act(s,'specialize','digestive');assert.equal(site.biomass,before-quote.costKg);assert.equal(m.investedLivingMassKg,body);assert.equal(action(s,'life-microbe-specialize',{id:'sensory'}).ok,false);
 assert.deepEqual(restore(m,s),m);step(s,25);assert.equal(m.physiology.plan,'digestive');assert.equal(view(s).physiology.tissues.reduce((n,x)=>n+x.share,0),1);assert.deepEqual(restore(m,s),m);
});
test('custom allocation must conserve whole body and costs depend on moved tissue',()=>{
 const s=colony();step(s,20);const before=s.sites[0].biomass;
 assert.equal(action(s,'life-microbe-specialize',{id:'custom',shares:[.7,.7,.7,.7]}).ok,false);assert.equal(s.sites[0].biomass,before);
 act(s,'specialize','custom',{shares:[.4,.3,.2,.1]});step(s,25);assert.deepEqual(s.microbialOrigin.physiology.shares,[.4,.3,.2,.1]);assert.deepEqual(restore(s.microbialOrigin,s),s.microbialOrigin);
});
test('exchange and circulation tradeoffs use competing tissue shares',()=>{
 const m={stage:'tissue',seedLivingMassKg:0,investedLivingMassKg:.1,cellular:{geometry:'branch'},physiology:createCellularPhysiology()};
 m.physiology.shares=[.6,.1,.2,.1];const weak=physiologyRates(m);m.physiology.shares=[.3,.4,.2,.1];const strong=physiologyRates(m);
 assert.ok(strong.transportSupport>weak.transportSupport);assert.ok(strong.energyMultiplier>weak.energyMultiplier);assert.ok(strong.upkeepKgPerSecond>weak.upkeepKgPerSecond);
});
test('paid adult template remains material subset and useful after first feeder',()=>{
 const m={seedLivingMassKg:0,investedLivingMassKg:1,cellular:{structuralMassKg:.1},physiology:createCellularPhysiology()};
 m.physiology.shares=[.55,.25,.12,.08];m.physiology.workKg=[1,1,1,1];m.physiology.processedKg=4;
 const early=physiologyAdultEffects(m),adult=physiologyAdultEffects(m,18);assert.equal(early.intakeMultiplier,adult.intakeMultiplier);assert.equal(adult.templateMassKg,19.1);assert.ok(adult.intakeMultiplier>1.2);assert.ok(adult.maintenanceMultiplier>1);
});
test('empty pockets and balanced early body cannot grind preparedness by waiting',()=>{
 const s=colony();step(s,100);assert.equal(s.microbialOrigin.physiology.processedKg,0);act(s,'specialize','sensory');step(s,25);s.sites[0].feedstock=0;const before=structuredClone(s.microbialOrigin.physiology.workKg);step(s,100);assert.deepEqual(s.microbialOrigin.physiology.workKg,before);
});
test('forged refit material and impossible preparedness are rejected',()=>{
 const s=colony();step(s,20);act(s,'specialize','protective');for(const mutate of [p=>p.spentKg=1,p=>p.jobs[0].cost=0,p=>p.shares=[1,0,0,0],p=>p.processedKg=1]){const raw=structuredClone(s.microbialOrigin);mutate(raw.physiology);assert.throws(()=>restore(raw,s),/malformed/);}
});

test('authored starvation pauses committed growth and refit while legacy behavior is untouched',()=>{
 const s=colony();step(s,100);act(s,'specialize','sensory');act(s,'start','habitat');s.sites[0].biomass=0;s.sites[0].feedstock=0;
 const m=s.microbialOrigin,job=m.jobs.at(-1),refit=m.physiology.jobs.at(-1),before=[job.progress,refit.progress,m.automaticGrowthKg];
 assert.equal(rates(s).upkeepSupport,0);step(s,2);assert.deepEqual([job.progress,refit.progress,m.automaticGrowthKg],before);
});

test('authored reserve exhaustion recovers automatically by resting without food pulses',()=>{
 const s=colony();next(s,'habitat');act(s,'allocation','growth');step(s,180);s.sites[0].biomass=0;
 act(s,'allocation','rest');const m=s.microbialOrigin,growth=m.automaticGrowthKg,source=s.sites[0].feedstock;
 assert.ok(rates(s).biomassRate>0);step(s,30);assert.ok(s.sites[0].biomass>0);assert.ok(s.sites[0].feedstock<source);assert.equal(m.automaticGrowthKg,growth);
 assert.deepEqual(restore(m,s),m);
});
test('tissue refits progress alongside committed stage growth',()=>{
 const s=colony();step(s,100);act(s,'start','habitat');act(s,'specialize','transport');step(s,5);
 assert.ok(s.microbialOrigin.jobs.at(-1).progress>0);assert.ok(s.microbialOrigin.physiology.jobs.at(-1).progress>0);
 assert.deepEqual(restore(s.microbialOrigin,s),s.microbialOrigin);
});
