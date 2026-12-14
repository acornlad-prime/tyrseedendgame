import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as native from '../src/engine.js';
import {LIFE_STORY_SCENES} from '../src/life-story-content.js';
import {anatomy,site} from './helpers/governance-fixture.js';

// This is a deliberately prepared unit fixture, never campaign evidence.
function fixture(){
 const s=native.createGame('hollow',{initializeMicrobial:false});
 s.campaign.act=2;s.campaign.city.status='aided';s.flags={encounter:true,echo:true,pactOffered:true};
 s.actors.directorate.defeated=true;s.discoveries=['language','rooting'];
 for(const id of ['hollow','marsh','quarry']){
  Object.assign(site(s,id),{owned:true,discovered:true,biomass:3000,reserve:240,importPriority:id!=='hollow'});
  anatomy(s,id,{heart:id==='hollow'?0:1,cortex:3,collector:5,feeder:2,conduit:2});
 }
 return s;
}

test('forecast-local reuse matches the uncached native calculation across paid work and every fixed step',async()=>{
 // Keep a wholly separate module graph: the engine wires callbacks into some
 // native modules. Sharing that graph would weaken the reference comparison.
 const dir=mkdtempSync(join(tmpdir(),'hunger-uncached-reference-'));
 try{
  cpSync(new URL('../src',import.meta.url),join(dir,'src'),{recursive:true});
  writeFileSync(join(dir,'package.json'),' {"type":"module"} ');
  const path=join(dir,'src','engine.js'),source=readFileSync(path,'utf8');
  const cached='const jobsFor=read=>{if(!workLists.has(read))workLists.set(read,read(s));return workLists.get(read);};';
  assert.ok(source.includes(cached),'the reference must disable the tested work-list reuse');
  const reference=source.replace(cached,'const jobsFor=read=>read(s);')
   .replace('gather=Math.min(capacity,gatherEnergy,feedstockBound)','gather=Math.min(capacity,gatherEnergy,livingPlanetAvailableFeedstock(s,site,protectedHabitatStock(s,site))/DT)');
  writeFileSync(path,reference);
  const storyPath=join(dir,'src','life-story-content.js');
  writeFileSync(storyPath,readFileSync(storyPath,'utf8').replace('amountFormatter.format(Number(n))',"Number(n).toLocaleString('en-US',{maximumFractionDigits:3})"));
  const old=await import(pathToFileURL(path));
  const oldStories=await import(pathToFileURL(storyPath));
  // Exercise actual formatted regional and institutional costs, including the
  // fractional upkeep and thousands separators in both census profiles.
  for(const earthCensusProfile of ['earth-v029','earth-2040-v030']){
   const storyState=native.createGame('hollow',{initializeMicrobial:false,earthCensusProfile});storyState.campaign.act=4;
   for(const [id,siteId] of [['granary-response','granary'],['saltfront-response','saltfront'],['meridian-response','meridian'],['works-recovery-response','granary'],['civic-cooperation-response','metropolis']]){
    const context={siteId,partnerId:'cities',branch:'local'};
    assert.deepEqual(LIFE_STORY_SCENES.find(x=>x.id===id).choices(storyState,context),oldStories.LIFE_STORY_SCENES.find(x=>x.id===id).choices(storyState,context),`${earthCensusProfile}: ${id} numeric copy`);
   }
  }
  const a=fixture(),b=structuredClone(a),options={includePlanning:false};
  const compare=label=>{
   assert.deepEqual(a,b,`${label}: authoritative state`);
   const opening=structuredClone(a);
   assert.deepEqual(native.getView(a,options),old.getView(b,options),`${label}: native view`);
   assert.deepEqual(a,opening,`${label}: optimized reads remain pure`);
   assert.deepEqual(b,opening,`${label}: reference reads remain pure`);
  };
  const command=(action,payload)=>{
   const result=native.act(a,action,payload);assert.equal(result.ok,true,result.message);
   assert.deepEqual(result,old.act(b,action,payload));compare(action);
  };
  compare('opening');
  command('build',{id:'feeder',siteId:'hollow'});
  command('build',{id:'collector',siteId:'marsh'});
  command('cancel',{id:a.projects[0].id});
  command('body-sleep',{siteId:'quarry',organId:'feeder'});
  command('life-hunger-policy-strategy',{id:'cultivation',sourceId:'hollow'});
  // Sixteen separate physical updates exercise refilling mutable projections;
  // no cache may leak a pre-command allocation into the next native fixed step.
  for(let i=0;i<16;i++){native.step(a,.25);old.step(b,.25);assert.deepEqual(a,b,`fixed step ${i+1}`);}
  assert.equal(a.elapsed,4);compare('after native fixed steps');
  command('life-hunger-policy-cancel',{});
 }finally{rmSync(dir,{recursive:true,force:true});}
});
