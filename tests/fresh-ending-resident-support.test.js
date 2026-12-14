// Explicitly prepared launch fixture, not fresh campaign evidence. After setup,
// landing, construction and service are changed only by public actions/time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, act, step, getView, DISCOVERIES, ORGANS } from '../src/engine.js';
import { settlementHabitatCapacity, settlementSupportFraction } from '../src/settlement.js';
import { maintainFreshStellarHome } from '../scripts/helpers/fresh-ending-driver.mjs';
function fixture() {
 const s=createGame('marsh',{initializeMicrobial:false});
 s.campaign.act=5;s.discoveries=DISCOVERIES.map(x=>x.id);s.event=null;s.lifeStory.pending=null;s.selectedSite='cinderbelt';
 const t=s.sites.find(t=>t.id==='cinderbelt');Object.assign(t,{owned:true,discovered:true,health:1,biomass:15000,reserve:120});
 for(const [id,n]of Object.entries({heart:1,solar:3,reef:5,cortex:6,deepcortex:1,mobile_nursery:1})) {t.organs[id]=n;t.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}
 Object.assign(s.late.ark,{built:true,capital:2200,siteId:t.id,location:t.id,biomass:2000,passengers:100000});
 s.settlements.serial=1;s.settlements.cohorts.push({id:'passenger-1',count:100000,originId:'metropolis',civicId:'directorate',consent:'voluntary',location:'ark',vesselId:'vessel-1',siteId:null,embarkedAt:0,settledAt:null});
 const city=s.sites.find(t=>t.id==='metropolis');city.population-=100000;s.campaign.city.population=city.population;
 return s;
}
test('driver funds completed awake housing; carried supply alone is not resident service',()=>{
 const s=fixture(),t=s.sites.find(t=>t.id==='cinderbelt'),calls=[];
 const command=(a,p={})=>{const r=act(s,a,p);assert(r.ok,`${a}: ${r.message}`);calls.push(a);return r;};
 command('settle-passengers');
 const d={state:s,row:{ending:'separate'},record:{progress:{}},at:id=>s.sites.find(t=>t.id===id),view:()=>getView(s,{includePlanning:false}),command,
 ensure(id,count,siteId){const at=this.at(siteId);if((at.organs[id]||0)>=count)return true;if(!s.projects.some(p=>p.kind==='build'&&p.target===id&&p.siteId===siteId))command('build',{id,siteId});return false;}};
 assert.equal(settlementHabitatCapacity(s,t),0);assert.equal(settlementSupportFraction(s,t,d.view().siteRates[t.id]),0);
 const before=t.biomass;maintainFreshStellarHome(d,t.id);
 assert(calls.includes('build'));assert.equal(before-t.biomass,400);assert.equal(settlementHabitatCapacity(s,t),0);
 for(let i=0;i<250&&settlementHabitatCapacity(s,t)<100000;i++){
  if(s.event)command('choice',{id:s.event.choices.find(c=>c.id==='wait')?.id||s.event.choices[0].id});
  if(s.lifeStory.pending)command('life-story-defer');
  if(s.paused)command('pause');step(s,1);
 }
 assert.equal(settlementHabitatCapacity(s,t),100000);assert.equal(settlementSupportFraction(s,t,d.view().siteRates[t.id]),1);
 assert.equal(s.settlements.cohorts[0].count,100000);assert(!calls.includes('body-sleep'));
});
