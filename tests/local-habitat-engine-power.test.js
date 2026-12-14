/** A39 authored power boundaries, not an earned opening or pacing claim.
 * Work is committed through public actions; recovery reabsorbs real paid anatomy. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,getView,step,restoreGame} from '../src/engine.js';
import {createLocalHabitat,startLocalHabitat,tickLocalHabitat,localHabitatQuote,localHabitatHarvest} from '../src/local-habitat.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const command=(s,a,p)=>{const r=act(s,a,p);assert.ok(r.ok,r.message);return r;};
const fresh=()=>{
 const s=createGame('hollow',{initializeMicrobial:false});
 s.localHabitat=createLocalHabitat(s);startLocalHabitat(s);
 const t=s.sites.find(t=>t.id===s.selectedSite);t.biomass=300;
 s.event=null;s.lifeStory.pending=null;s.paused=false;
 return {s,t};
};
const invalidate=s=>command(s,'stance',{id:s.stance});
const exact=s=>assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),JSON.parse(JSON.stringify(s)));

test('A39 native ordinary and local work stop when maintenance exhausts supply, then resume after native reabsorption restores residual power',()=>{
 const {s,t}=fresh();
 // Explicit authored installed consumers, with paid material history. Native
 // base energy is unchanged, so this physical boundary survives save restore.
 for(const [id,count,cost] of [['cortex',3,55],['nursery',2,70],['shell',1,45]]){t.organs[id]=count;t.organCosts[id]=Array(count).fill(cost);s.stats.spent+=count*cost;}
 command(s,'build',{id:'feeder',siteId:t.id});command(s,'local-habitat',{kind:'organ',id:'digestion'});
 const ordinary=s.projects[0],local=s.localHabitat.job;
 const v=getView(s),r=v.siteRates[t.id];
 assert.ok(r.supply<r.maintenance);assert.ok(r.maintenanceFactor>0,'Maintenance is partially funded, but no residual project energy exists');
 assert.equal(v.projectRates[ordinary.id].rate,0);assert.equal(r.localHabitatWork.rate,0);
 assert.equal(r.localHabitatWork.energyDemand,1);assert.equal(r.localHabitatWork.energyUsed,0);
 close(r.demand,r.maintenance+ordinary.energy+1);close(r.used,r.supply);
 assert.match(v.localHabitat.job.reason,/1 energy after existing growth/);assert.equal(v.localHabitat.job.rate,0);
 step(s,.25);assert.equal(ordinary.progress,0);assert.equal(local.progress,0);exact(s);
 const recovered=s.stats.recovered;for(const id of ['cortex','nursery','shell'])command(s,'reabsorb',{id,siteId:t.id});
 assert.ok(s.projects.filter(p=>p.kind==='reabsorb').every(p=>p.energy===0));
 for(let i=0;i<64&&s.projects.some(p=>p.kind==='reabsorb');i++){step(s,.25);assert.equal(s.event,null);}
 assert.equal(s.projects.some(p=>p.kind==='reabsorb'),false,'Native reabsorption must finish before maintenance falls');
 assert.equal(t.organs.cortex,2);assert.equal(t.organs.nursery,1);assert.equal(t.organs.shell,0);close(s.stats.recovered-recovered,(55+70+45)*.6);
 assert.equal(ordinary.progress,0);assert.equal(local.progress,0);
 const restored=getView(s),work=restored.siteRates[t.id].localHabitatWork;assert.equal(restored.projectRates[ordinary.id].rate,1);assert.ok(work.rate>0&&work.rate<1,'Only the actual residual power reaches local work');
 step(s,.25);close(ordinary.progress,.25);close(local.progress,.25*work.rate);assert.equal(s.localHabitat.organs.digestion,0);exact(s);
});

test('A39 local work takes only residual project energy and contributes its one demand exactly once',()=>{
 const {s,t}=fresh();command(s,'build',{id:'feeder',siteId:t.id});const ordinary=s.projects[0],without=getView(s).siteRates[t.id];assert.equal(without.localHabitatWork,null);
 command(s,'local-habitat',{kind:'organ',id:'digestion'});const withJob=getView(s).siteRates[t.id];close(withJob.demand-without.demand,1);close(withJob.used-without.used,1);
 t.baseEnergy=withJob.maintenance+ordinary.energy+.25;invalidate(s);
 const v=getView(s),r=v.siteRates[t.id];assert.equal(v.projectRates[ordinary.id].rate,1);close(r.localHabitatWork.rate,.25);close(r.localHabitatWork.energyUsed,.25);close(r.used,r.supply);close(r.demand,r.maintenance+ordinary.energy+1);
 const paid=t.biomass;step(s,.25);close(ordinary.progress,.25);close(s.localHabitat.job.progress,.0625);close(t.biomass,paid);
});

test('A39 explicit workPower is separate from maintenance-powered digestion and legacy power-only callers remain supported',()=>{
 const {s,t}=fresh();command(s,'local-habitat',{kind:'organ',id:'digestion'});s.campaign.act=2;
 // Authored conserved organic input only for this standalone compatibility branch.
 s.localHabitat.externalInputKg=45;s.localHabitat.gutKg=45;
 const paid=t.biomass;tickLocalHabitat(s,1,{power:1,workPower:0});localHabitatHarvest(s,t,localHabitatQuote(s,t,0,1,1),1);assert.equal(s.localHabitat.job.progress,0);assert.ok(s.localHabitat.gutKg<45);assert.ok(t.biomass>paid);
 const gut=s.localHabitat.gutKg;tickLocalHabitat(s,1,{power:0,workPower:.5});close(s.localHabitat.job.progress,.5);close(s.localHabitat.gutKg,gut);
 tickLocalHabitat(s,1,{power:.25});close(s.localHabitat.job.progress,.75);
 tickLocalHabitat(s,1,{power:1,workPower:NaN});close(s.localHabitat.job.progress,.75);
});
