import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,getView,step} from '../src/engine.js';
import {microbialAdultEffects} from '../src/microbial-origin.js';
import {startLocalHabitat} from '../src/local-habitat.js';
import {TISSUE_PLANS} from '../src/cellular-physiology.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<Math.max(1e-10,Math.abs(b)*1e-7),String(a)+' != '+String(b));
function authored(plan){
 const s=createGame(),m=s.microbialOrigin,t=s.sites.find(t=>t.id===m.siteId);
 m.stage='emerged';m.investedLivingMassKg=1;m.emergedAt=0;
 m.physiology.plan=plan;m.physiology.shares=[...TISSUE_PLANS[plan].shares];
 m.physiology.workKg=[.5,.5,.5,.5];m.physiology.processedKg=2;
 t.biomass=100;t.organs.feeder=1;t.organCosts.feeder=[18];s.organs.feeder=1;s.biomass=100;s.paused=false;
 // This authored adult must initialize the same finite feeding owner as emergence.
 startLocalHabitat(s);
 return {s,m,t};
}
test('adult paid cellular template affects real local harvest and upkeep, not only its view',()=>{
 const {s,t}=authored('digestive'),q=microbialAdultEffects(s,t.id),plain=structuredClone(s);
 delete plain.microbialOrigin.physiology;plain.microbialOrigin.version=3;
 const v=getView(s,{includePlanning:false}),base=getView(plain,{includePlanning:false});
 close(v.siteRates[t.id].capacity,base.siteRates[t.id].capacity*q.intakeMultiplier);
 close(v.siteRates[t.id].maintenance,base.siteRates[t.id].maintenance*q.maintenanceMultiplier);
 const before=t.biomass;step(s,.25);close(t.biomass-before,v.siteRates[t.id].biomassRate*.25);
});
test('protective tissue reduces original-body traces, not the fixed consequences of harming a visitor',()=>{
 const a=authored('protective'),b=authored('digestive');
 a.s.exposure=10;b.s.exposure=10;
 const beforeA=a.s.exposure,beforeB=b.s.exposure;
 step(a.s,.25);step(b.s,.25);
 assert.ok(a.s.exposure-beforeA<b.s.exposure-beforeB);
 assert.equal(microbialAdultEffects(a.s,'unrelated-site').exposureMultiplier??1,1);
});
test('specialized senses create a real longer warning window at the original body',()=>{
 const {s,t}=authored('sensory');
 t.organs.senses=1;t.organCosts.senses=[24];s.organs.senses=1;
 s.actors.directorate.investigation=.25;s.actors.directorate.supplies=120;s.exposure=35;
 const expected=Math.min(156,120*(microbialAdultEffects(s,t.id).sensoryMultiplier??1));
 step(s,.25);
 close(s.actors.directorate.assault,expected);
 assert.ok(s.actors.directorate.assault>120);
});
