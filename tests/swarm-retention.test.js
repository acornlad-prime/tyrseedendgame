/** Authored512 boundary, not a long or earned campaign. No archive fixture is
 * rewritten and no resource assistance is used after the initial boundary. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/engine.js';
import { createHungerSwarm,hungerSwarmAction,hungerSwarmTick,hungerSwarmWork,hungerSwarmLostSite,restoreHungerSwarm,compactHungerSwarm } from '../src/hunger-swarm.js';
import { swarmArchivedPathProcessed } from '../src/hunger-swarm-retention.js';
import { lifeAccountView } from '../src/life-account.js';
const api={attention:()=>100,usedAttention:()=>0};
function boundary(){
 const s=createGame('marsh',{initializeLife:false,initializeMicrobial:false});s.event=null;s.lifeStory.pending=null;s.hungerSovereignty.strategy='conversion';s.discoveries.push('rooting','defense');s.hungerSwarm=createHungerSwarm(s);const t=s.sites.find(t=>t.id==='marsh');Object.assign(t,{owned:true,discovered:true,owner:null,health:1,biomass:100000});Object.assign(t.organs,{feeder:2,cortex:2,nursery:1});
 assert.equal(hungerSwarmAction(s,'life-hunger-swarm-harvest',{siteId:t.id},api).ok,true);s.elapsed=.25;hungerSwarmTick(s,{hungerSwarmRates:{[s.hungerSwarm.jobs[0].id]:{rate:1}},siteRates:{}},.25,api);assert.equal(hungerSwarmAction(s,'life-hunger-swarm-cancel',{id:s.hungerSwarm.jobs[0].id},api).ok,true);
 const m=s.hungerSwarm,template=structuredClone(m.jobs[0]),territory=m.territories[0],e=m.encounters[0];m.jobs=Array.from({length:512},(_,i)=>({...structuredClone(template),id:`life-hunger-swarm-${i+1}`,startedAt:i*2,endedAt:i*2+.25}));m.serial=512;s.elapsed=1025;m.lastTickAt=1025;
 territory.harvestStock=template.processed*512;territory.consumedStock=territory.harvestStock;territory.yielded=template.yielded*512;e.amount=territory.consumedStock;e.firstAt=.25;e.lastAt=1022.25;e.jobIds=m.jobs.map(j=>j.id);
 s.stats.spent=template.cost*512;s.stats.recovered=template.refund*512;s.stats.lost=(template.cost-template.refund)*512;
 return s;
}
const material=s=>({sites:structuredClone(s.sites),stats:structuredClone(s.stats),territories:structuredClone(s.hungerSwarm.territories),account:lifeAccountView(s).groups.find(g=>g.id==='materials').metrics.map(m=>({...m,value:typeof m.value==='number'?Math.round(m.value*1e8)/1e8:m.value}))});
test('native512 boundary retires material detail, preserves exact external and active receipts, then admits513',()=>{
 const s=boundary(),m=s.hungerSwarm;assert.deepEqual(restoreHungerSwarm(m,s),m);
 s.feedingFronts={plans:[{nativeJobId:m.jobs[0].id}]};s.livingEarthStory={records:[{receipt:{family:'swarm',id:m.jobs[1].id}}]};s.hungerPaths={journeys:[{id:'path-1',receipt:{siteId:'marsh',startedAt:0,system:'swarm',id:m.jobs[2].id}}]};
 const active=m.jobs.at(-1);active.status='building';active.endedAt=null;active.refund=0;const before=material(s),work=structuredClone(hungerSwarmWork(s));compactHungerSwarm(s);
 assert.equal(m.version,2);assert.equal(m.jobs.length,68);assert.equal(m.serial,512);assert.equal(m.archive.sites[0].count,444);assert.deepEqual(material(s),before);assert.deepEqual(hungerSwarmWork(s),work);assert.deepEqual(restoreHungerSwarm(m,s),m);
 for(const id of ['life-hunger-swarm-1','life-hunger-swarm-2','life-hunger-swarm-3','life-hunger-swarm-512'])assert(m.jobs.some(j=>j.id===id));
 const p=s.hungerPaths.journeys[0];assert.equal(swarmArchivedPathProcessed(s,p)+m.jobs.reduce((n,j)=>n+j.processed,0),before.territories[0].consumedStock);
 assert.equal(hungerSwarmAction(s,'life-hunger-swarm-cancel',{id:active.id},api).ok,true);assert.equal(hungerSwarmAction(s,'life-hunger-swarm-harvest',{siteId:'marsh'},api).ok,true);assert.equal(m.jobs.at(-1).id,'life-hunger-swarm-513');assert.deepEqual(restoreHungerSwarm(m,s),m);
 const reloaded=structuredClone(s);reloaded.hungerSwarm=restoreHungerSwarm(m,reloaded);const forecast={hungerSwarmRates:{'life-hunger-swarm-513':{rate:1}},siteRates:{}};s.elapsed+=.25;reloaded.elapsed+=.25;hungerSwarmTick(s,forecast,.25,api);hungerSwarmTick(reloaded,forecast,.25,api);assert.deepEqual(reloaded.hungerSwarm,s.hungerSwarm);assert.deepEqual(material(reloaded),material(s));
});
test('native archive rejects malformed counts, missing material, impossible yields, IDs and encounter provenance',()=>{
 const s=boundary();compactHungerSwarm(s);assert.deepEqual(restoreHungerSwarm(s.hungerSwarm,s),s.hungerSwarm);
 for(const edit of [m=>m.serial++,m=>m.archive.sites[0].count++,m=>m.archive.sites[0].harvested++,m=>m.archive.sites[0].yielded++,m=>m.encounters[0].archivedAmount++,m=>m.jobs[1].id=m.jobs[0].id,m=>m.archive.sites[0].cost=-1,m=>m.encounters[0].thresholdAt=s.elapsed+1]){const raw=structuredClone(s.hungerSwarm);edit(raw);assert.throws(()=>restoreHungerSwarm(raw,s));}
 const old=boundary();old.hungerSwarm.jobs[0].yielded++;assert.throws(()=>restoreHungerSwarm(old.hungerSwarm,old));
});
test('compacted conversion still proves paid nursery and encountered evolution without restoring spendable stock',()=>{
 const s=boundary();s.elapsed=0;s.hungerSwarm=createHungerSwarm(s);const t=s.sites.find(t=>t.id==='marsh');t.feedstock=3000;
 const run=kind=>{const result=hungerSwarmAction(s,`life-hunger-swarm-${kind}`,{siteId:'marsh',traitId:kind==='evolve'?'tidal-fold':undefined},api);assert.equal(result.ok,true,result.message);const j=s.hungerSwarm.jobs.at(-1);s.elapsed+=j.duration;const rate={hungerSwarmRates:{[j.id]:{rate:1}},siteRates:{marsh:{maintenanceFactor:1,hungerSwarmUpkeep:.075}}};hungerSwarmTick(s,rate,j.duration,api);assert.equal(j.status,'complete',j.reason);return j;};
 run('foothold');const source=run('convert'),m=s.hungerSwarm,r=m.territories[0],fraction=r.converted/source.processed,foot=m.jobs[0];
 m.jobs=[foot,...Array.from({length:400},(_,i)=>({...structuredClone(source),id:`life-hunger-swarm-${i+2}`,stock:1,processed:1,yielded:.7,startedAt:60+i*120,endedAt:180+i*120}))];m.serial=401;s.elapsed=48060;m.lastTickAt=s.elapsed;r.convertedStock=400;r.harvestStock=0;r.consumedStock=400;r.yielded=280;r.converted=400*fraction;const e=m.encounters[0];e.amount=400;e.firstAt=180;e.lastAt=48060;e.jobIds=m.jobs.slice(1).map(j=>j.id);
 assert.deepEqual(restoreHungerSwarm(m,s),m);const bank=t.biomass,feedstock=t.feedstock;compactHungerSwarm(s);assert.equal(t.biomass,bank);assert.equal(t.feedstock,feedstock);assert(m.archive.sites[0].converted>=300);assert.deepEqual(restoreHungerSwarm(m,s),m);
 run('nursery');run('evolve');assert.equal(m.traits[0].traitId,'tidal-fold');assert.deepEqual(restoreHungerSwarm(m,s),m);
 const bad=structuredClone(m);bad.archive.sites[0].convertedProofAt=s.elapsed+1;assert.throws(()=>restoreHungerSwarm(bad,s));
 // A second authored boundary puts the now-lost trait beyond recent detail.
 hungerSwarmLostSite(s,'marsh',api);const lost=r.lostCapital,traits=structuredClone(m.traits),at=s.elapsed;
 for(let i=0;i<128;i++)m.jobs.push({id:`life-hunger-swarm-${++m.serial}`,kind:'harvest',siteId:'marsh',cost:40,duration:100,energy:3,attention:1,stock:1,yield:.85,traitId:null,progress:0,processed:0,yielded:0,refund:40,lostStock:0,status:'cancelled',startedAt:at+i,endedAt:at+i,ownerAtStart:null,occupationAt:null,populationAtStart:t.population||0,protectionIds:[],reason:'Authored cancelled boundary'});
 s.elapsed+=128;m.lastTickAt=s.elapsed;assert.deepEqual(restoreHungerSwarm(m,s),m);compactHungerSwarm(s);assert.equal(r.lostCapital,lost);assert.equal(m.traits.length,0);assert.equal(m.archive.sites[0].lostCapital,traits[0].capital);assert.deepEqual(restoreHungerSwarm(m,s),m);

});
