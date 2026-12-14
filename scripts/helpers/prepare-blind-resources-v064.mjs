/** Explicit one-time preparation, never imported/run by browser acceptance. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {restoreGame,getView,act,advanceRealtime,realtimeStepSeconds} from '../../src/engine.js';
const dir='docs/qa/blind-play-v064/inputs/resources',source='docs/qa/blind-play-v064/inputs/original-save.json';
const hash=b=>createHash('sha256').update(b).digest('hex'),raw=readFileSync(source);
assert.equal(hash(raw),'c6f5095caa7dad4a53b1a98a56cb5e36c90e290a88dea93bb4e16855835cdbc6');
mkdirSync(dir,{recursive:true});const sources=Object.fromEntries(['src/engine.js','src/local-habitat.js','src/food-regeneration-status.js','src/hunger-sovereignty.js','src/forces.js'].map(p=>[p,hash(readFileSync(p))]));
function branch(name,commands,seconds,done){
 const s=restoreGame(JSON.parse(raw)),journal=[];const perform=(action,payload={})=>{const at=s.elapsed,r=act(s,action,payload);assert.ok(r.ok,r.message);journal.push({at,action,payload});};
 for(const [a,p] of commands)perform(a,p);assert(s.paused);perform('pause');const start=s.elapsed;let steps=0;
 while(!done(s)&&s.elapsed-start<seconds){assert(!s.event&&!s.ending&&!s.lifeStory?.pending,'Stop at actual decisions');const at=s.elapsed;advanceRealtime(s,realtimeStepSeconds(s));assert(s.elapsed>at,'Native work stalled');steps++;}
 assert(done(s),'Bounded native milestone not reached');if(!s.paused)perform('pause');
 const value=JSON.stringify(s);assert.deepEqual(restoreGame(JSON.parse(value)),JSON.parse(value));
 const path=`${dir}/${name}.json`;writeFileSync(path,value);
 const v=getView(s),meta={kind:'native-public-action-continuation-of-user-earned-export',browserEarned:false,assistance:[],source,sourceSha256:hash(raw),path,sha256:hash(value),sourceFiles:sources,journal,nativeElapsedStart:start,nativeElapsedEnd:s.elapsed,nativeSteps:steps,stop:'Requested native milestone; paused',exactRestore:true,sites:Object.fromEntries(['hollow','ridge','city'].map(id=>{const t=s.sites.find(t=>t.id===id),r=v.siteRates[id];return[id,{feedstock:t.feedstock,biomass:t.biomass,organs:t.organs,regen:r.regen,supply:r.supply,maintenance:r.maintenance,service:r.service,serviceDemand:r.serviceDemand}]}))};
 writeFileSync(`${dir}/${name}-provenance.json`,JSON.stringify(meta,null,2)+'\n');return meta;
}
const cultivation=branch('cultivation-paid',[['reserve',{siteId:'ridge',value:40}],['life-hunger-policy-strategy',{sourceId:'ridge',id:'cultivation'}]],61,s=>!s.hungerSovereignty.pending);
assert(cultivation.sites.hollow.regen>0&&cultivation.sites.ridge.regen>0);
const frei=branch('frei-collector-recovered',[['cancel',{id:'p663'}],['group-move',{groupId:'g2',siteId:'ridge'}],['group-move',{groupId:'g47',siteId:'ridge'}]],130,s=>!s.projects.some(p=>p.id==='p665'));
assert.equal(frei.sites.city.organs.collector,1);
console.log(JSON.stringify({cultivation:{path:cultivation.path,elapsed:cultivation.nativeElapsedEnd},frei:{path:frei.path,elapsed:frei.nativeElapsedEnd}}));
