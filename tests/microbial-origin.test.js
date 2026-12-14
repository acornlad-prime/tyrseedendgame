import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMicrobialOrigin, restoreMicrobialOrigin, microbialOriginAction,
  microbialOriginTick, microbialOriginView, microbialOriginGather,
  microbialOriginHistory, microbialOriginReason, microbialOriginAdult,
} from '../src/microbial-origin.js';

const clone = x => structuredClone(x);
const close = (a,b,relative=1e-8) => assert.ok(Math.abs(a-b) <= Math.max(Math.abs(a),Math.abs(b),1e-30)*relative,`${a} approximately ${b}`);
function life(id = 'hollow', amount = 12) {
  const s = { elapsed:0, selectedSite:id, origins:{id}, biomass:amount, totalGathered:0, exposure:0,
    stats:{gathered:0,spent:0,lost:0}, campaign:{daughters:[]}, projects:[], discoveries:[],
    sites:[{id,name:'An Antarctic ice sample',owned:true,core:true,biomass:amount,feedstock:2000,baseEnergy:8,health:1,organs:{feeder:0}}], log:[] };
  s.microbialOrigin=createMicrobialOrigin(s); /* Explicit historical grandfathered-v2 economy. Current v4 ecology and physiology are exercised separately. */ s.microbialOrigin.version=2;s.microbialOrigin.economy.grandfathered=true;delete s.microbialOrigin.cellular;delete s.microbialOrigin.physiology;return s;
}
const f = s => ({siteRates:{[s.microbialOrigin.siteId]:{supply:s.sites[0].baseEnergy,used:1,maintenance:1,maintenanceDeficit:s.sites[0].baseEnergy<1?1-s.sites[0].baseEnergy:0}}});
function tick(s, seconds=.25) { for(let n=0;n<Math.round(seconds/.25);n++){s.elapsed+=.25;microbialOriginTick(s,f(s),.25);} }
function start(s,id) { const result=microbialOriginAction(s,'life-microbe-start',{id}); assert.equal(result.ok,true,result.message); }
function finishJob(s) { for(let i=0;s.microbialOrigin.jobs.some(j=>j.status==='building')&&i<5000;i++)tick(s); }
function awake(s) { start(s,'thaw');finishJob(s); }
function runOpening(s, route='thaw') {
  const records=[];
  while(!microbialOriginAdult(s)&&s.elapsed<800){
    const m=s.microbialOrigin;
    if(m.stage!=='frozen'&&!m.surveyed)assert.equal(microbialOriginAction(s,'life-microbe-sense').ok,true);
    if(!m.jobs.some(j=>j.status==='building')){
      const id=m.stage==='frozen'?'thaw':m.stage==='cell'?`colony-${route}`:m.stage==='colony'?'habitat':m.stage==='habitat'?'tissue':'emerge';
      const result=microbialOriginAction(s,'life-microbe-start',{id});
      if(result.ok)records.push({id,at:s.elapsed,food:s.sites[0].biomass,body:m.seedLivingMassKg+m.investedLivingMassKg});
    }
    tick(s);
  }
  assert.equal(microbialOriginAdult(s),true,JSON.stringify(records));return records;
}
test('new life begins as ten picograms with nanogram reserves and no grown anatomy',()=>{
  const s=life();assert.equal(s.microbialOrigin.stage,'frozen');assert.equal(s.microbialOrigin.seedLivingMassKg,1e-14);assert.equal(s.biomass,1.2e-11);assert.equal(s.sites[0].organs.feeder,0);assert.equal(s.microbialOrigin.investedLivingMassKg,0);assert.equal(s.sites[0].feedstock,2000);assert.throws(()=>createMicrobialOrigin(s));
  assert.equal(microbialOriginReason(s,'feed'),'');assert.match(microbialOriginReason(s,'build'),/microscopic/);assert.match(microbialOriginReason(s,'life-politics-start'),/microscopic/);
  close(life('marsh',18).biomass,1.8e-11);close(life('quarry',36).biomass,3.6e-11);close(life('reservoir',9).biomass,9e-12);
});
test('external thaw grants no material and needs a real decision',()=>{
  const s=life(),before=clone(s);tick(s,10);assert.equal(s.microbialOrigin.stage,'frozen');assert.equal(s.sites[0].biomass,before.sites[0].biomass);assert.equal(s.totalGathered,0);
  assert.equal(microbialOriginGather(s).ok,false);start(s,'thaw');finishJob(s);assert.equal(s.microbialOrigin.stage,'cell');assert.equal(s.sites[0].biomass,before.sites[0].biomass);assert.equal(s.microbialOrigin.investedLivingMassKg,0);assert.equal(s.microbialOrigin.history.length,1);
});
test('paid adaptations use the sole physical ledger and never add anatomy, sites or claims',()=>{
  const s=life(),organs=clone(s.sites[0].organs),initialFood=s.biomass;awake(s);start(s,'colony-thaw');close(s.biomass,initialFood-4e-12);close(s.stats.spent,4e-12);assert.equal(s.microbialOrigin.investedLivingMassKg,0,'unfinished growth is escrow, not living tissue');
  finishJob(s);assert.equal(s.microbialOrigin.stage,'colony');assert.ok(s.microbialOrigin.investedLivingMassKg>=4e-12);assert.deepEqual(s.sites[0].organs,organs);assert.equal(s.sites.length,1);
  close(initialFood+s.stats.gathered,s.biomass+s.stats.spent);close(s.microbialOrigin.investedLivingMassKg,s.microbialOrigin.automaticGrowthKg+4e-12);
});
test('all three adaptations reach a real paid macroscopic body in a few minutes without feed clicking',()=>{
  for(const route of ['thaw','marine','station']){
    const s=life('reservoir',9);runOpening(s,route);
    assert.ok(s.elapsed>=180&&s.elapsed<=360,`${route}: ${s.elapsed}s`);assert.ok(s.microbialOrigin.investedLivingMassKg>=1);assert.equal(s.microbialOrigin.routeId,route);assert.equal(s.sites[0].organs.feeder,0);assert.equal(s.microbialOrigin.jobs.length,5);assert.equal(s.microbialOrigin.history.length,6);
    assert.ok(s.biomass>=18,'first real feeding organ is affordable from actual gathered food');close(9e-12+s.stats.gathered,s.biomass+s.stats.spent);assert.equal(microbialOriginHistory(s).length,5);assert.equal(microbialOriginReason(s,'build'),'');assert.deepEqual(restoreMicrobialOrigin(clone(s.microbialOrigin),s),s.microbialOrigin);
  }
});
test('intake is limited by the actual living mass and local energy, with no free minimum',()=>{
  const s=life();awake(s);let v=microbialOriginView(s,f(s));close(v.intakeKgPerSecond,1e-14*.8);
  const before=s.stats.gathered;tick(s);close(s.stats.gathered-before,1e-14*.8*.25);
  const reserve=s.biomass,body=s.microbialOrigin.investedLivingMassKg;s.sites[0].baseEnergy=1;tick(s,10);assert.equal(s.biomass,reserve);assert.equal(s.microbialOrigin.investedLivingMassKg,body);
});
test('empty initial food is recoverable through paid biological uptake instead of a free top-up',()=>{
  const s=life('reservoir',0);awake(s);const result=microbialOriginAction(s,'life-microbe-start',{id:'colony-thaw'});assert.equal(result.ok,false);
  tick(s,30);assert.ok(s.biomass>=4e-12);assert.ok(s.stats.gathered>0);start(s,'colony-thaw');
});
test('feeding pulses are mass-bounded, finite and rate limited',()=>{
  const s=life();awake(s);const body=s.microbialOrigin.seedLivingMassKg;assert.equal(microbialOriginGather(s).ok,true);close(s.stats.gathered,body*.8*2);
  const before=clone(s);assert.equal(microbialOriginGather(s).ok,false);assert.deepEqual(s,before);tick(s,8);assert.equal(microbialOriginGather(s).ok,true);
  s.sites[0].feedstock=1e-16;const finiteStart=s.totalGathered;tick(s,2);assert.ok(s.sites[0].feedstock>=0&&s.sites[0].feedstock<1e-16);assert.ok(s.totalGathered-finiteStart<=1.00001e-16);s.sites[0].feedstock=0;const stop=s.totalGathered;tick(s,50);assert.equal(s.totalGathered,stop);assert.equal(microbialOriginGather(s).ok,false);
});
test('job and basal intake share a single spare-energy budget',()=>{
  const s=life();awake(s);s.sites[0].baseEnergy=1.6;start(s,'colony-station');const old=s.microbialOrigin.jobs.at(-1).progress;tick(s,1);
  close(s.microbialOrigin.jobs.at(-1).progress-old,.5);const v=microbialOriginView(s,f(s));close(v.energyDemand,1.2);close(v.energyUsed,.6);
});
test('a richer film requires a sensed route and failed decisions are atomic',()=>{
  const s=life();awake(s);start(s,'colony-thaw');finishJob(s);tick(s,35);const before=clone(s);
  assert.equal(microbialOriginAction(s,'life-microbe-start',{id:'habitat'}).ok,false);assert.deepEqual(s,before);assert.equal(microbialOriginAction(s,'life-microbe-sense').ok,true);tick(s,8);start(s,'habitat');
  const busy=clone(s);assert.equal(microbialOriginAction(s,'life-microbe-start',{id:'habitat'}).ok,false);assert.deepEqual(s,busy);assert.equal(microbialOriginAction(s,'unrelated'),null);assert.equal(microbialOriginAction(s,'life-microbe-unknown').ok,false);
});
test('basal feeding remains useful after emergence, then yields to an actually installed feeder',()=>{
  const s=life();runOpening(s);const before=s.biomass;tick(s,1);assert.ok(s.biomass>before);close(s.biomass-before,.55);s.sites[0].organs.feeder=1;const stop=s.biomass;tick(s,5);assert.equal(s.biomass,stop);assert.equal(microbialOriginGather(s),null);
});
test('views and history do not mutate state or expose an imagined adult anatomy',()=>{
  const s=life();awake(s);const before=clone(s),v=microbialOriginView(s,f(s));assert.deepEqual(s,before);assert.equal(v.active,true);assert.equal(v.visible,false);assert.equal(v.stageName,'One awakened cell');assert.equal(v.bodyMassKg,1e-14);assert.ok(v.options.every(o=>o.from==='cell'));v.history[0].text='changed';assert.deepEqual(s,before);
});
test('legacy restoration preserves every old resource and does not invent frozen memories',()=>{
  const s=life();delete s.microbialOrigin;s.elapsed=500;s.biomass=200;s.sites[0].biomass=200;const before=clone(s),m=restoreMicrobialOrigin(undefined,s,true);assert.deepEqual(s,before);assert.equal(m.legacy,true);assert.equal(m.stage,'emerged');assert.equal(m.investedLivingMassKg,0);assert.equal(m.seedLivingMassKg,0);assert.equal(m.jobs.length,0);assert.equal(m.history.length,0);s.microbialOrigin=m;assert.deepEqual(restoreMicrobialOrigin(clone(m),s),m);assert.deepEqual(microbialOriginHistory(s),[]);assert.throws(()=>restoreMicrobialOrigin(undefined,s));
});
test('strict native restoration rejects free capital, forged stages and contradictory histories',()=>{
  const s=life();runOpening(s);const mutations=[r=>r.extra=1,r=>delete r.version,r=>r.seedLivingMassKg=1,r=>r.automaticGrowthKg=0,r=>r.investedLivingMassKg+=1,r=>r.stage='cell',r=>r.jobs[2].cost=0,r=>r.jobs[2].duration=1,r=>r.jobs[2].startedAt=-1,r=>r.jobs[2].completedAt=1,r=>r.jobs[2].energy=0,r=>r.history[0].paid=1,r=>r.history[0].text='Imaginary past',r=>r.history[1].id='fake',r=>r.routeId='station',r=>r.surveyed=false,r=>r.siteId='elsewhere',r=>r.gatheredKg=Infinity,r=>r.nextSipAt=s.elapsed+100,r=>r.jobs.push(clone(r.jobs[0]))];
  for(const mutate of mutations){const raw=clone(s.microbialOrigin);mutate(raw);assert.throws(()=>restoreMicrobialOrigin(raw,s),String(mutate));}
});
test('every in-progress quarter-second state survives native restoration',()=>{
  const s=life();start(s,'thaw');for(let i=0;i<40;i++){tick(s);assert.deepEqual(restoreMicrobialOrigin(clone(s.microbialOrigin),s),s.microbialOrigin);}finishJob(s);start(s,'colony-marine');for(let i=0;i<100;i++){tick(s);assert.deepEqual(restoreMicrobialOrigin(clone(s.microbialOrigin),s),s.microbialOrigin);}
});
test('lost, ended and third-party-controlled sample cannot grant food or growth',()=>{
  for(const change of [s=>s.sites[0].owned=false,s=>s.sites[0].owner='sibling',s=>s.sites[0].ruined=true,s=>s.ending={kind:'extinction'},s=>s.event={id:'choice'}]){const s=life();awake(s);change(s);const before=clone(s);assert.equal(microbialOriginAction(s,'life-microbe-start',{id:'colony-thaw'}).ok,false);microbialOriginTick(s,f(s),1);assert.deepEqual(s,before);}
});

test('native microscopic saves cannot smuggle in organs or unpaid active construction',()=>{
  const s=life();awake(s);start(s,'colony-thaw');const native=clone(s.microbialOrigin);
  s.stats.spent=0;assert.throws(()=>restoreMicrobialOrigin(native,s));s.stats.spent=4e-12;
  s.sites[0].organs.feeder=1;assert.throws(()=>restoreMicrobialOrigin(native,s));s.sites[0].organs.feeder=0;
  s.projects.push({kind:'build'});assert.throws(()=>restoreMicrobialOrigin(native,s));s.projects=[];
  s.discoveries.push('sovereignty');assert.throws(()=>restoreMicrobialOrigin(native,s));
});

