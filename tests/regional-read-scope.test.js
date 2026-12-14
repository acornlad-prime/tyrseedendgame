import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as native from '../src/engine.js';

// Prepared unit fixture, not evidence of campaign progression.
test('regional view reuse equals uncached reads and expires across mutations and native steps',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'hunger-regional-reference-'));
 try{
  cpSync(new URL('../src',import.meta.url),join(dir,'src'),{recursive:true});
  writeFileSync(join(dir,'package.json'),'{"type":"module"}');
  const path=join(dir,'src','engine.js');let source=readFileSync(path,'utf8');
  const pairs=[
   ["return api===campaignApi?readValue(s,`dominionIndustry:${t?.id}`,()=>computeDominionIndustry(s,t,api)):computeDominionIndustry(s,t,api);","return computeDominionIndustry(s,t,api);"],
   ["const regionalRead=s=>readValue(s,'planetaryScaleRegions',()=>planetaryScaleRegions(s));",'const regionalRead=s=>planetaryScaleRegions(s);'],
   ["const jurisdictionRead=s=>readValue(s,'planetaryScaleJurisdictions',()=>planetaryScaleJurisdictions(s));",'const jurisdictionRead=s=>planetaryScaleJurisdictions(s);'],
   ['readValue(s,`regionalRights:${id}:${mode}`,()=>planetaryCivilizationOperatingRights(s,id,mode,campaignApi))','planetaryCivilizationOperatingRights(s,id,mode,campaignApi)'],
   ['readValue(s,`regionalAccess:${id}:${mode}`,()=>planetaryCivilizationAccess(s,id,mode,campaignApi))','planetaryCivilizationAccess(s,id,mode,campaignApi)'],
  ];
  for(const [cached,uncached]of pairs){assert.ok(source.includes(cached));source=source.replace(cached,uncached);}
  writeFileSync(path,source);const reference=await import(pathToFileURL(path));
  const a=native.createGame('hollow',{initializeMicrobial:false});a.campaign.act=4;
  const granary=a.sites.find(t=>t.id==='granary');
  Object.assign(granary,{owned:true,discovered:true,health:1,biomass:20000});
  const b=structuredClone(a);
  const compare=label=>{
   const opening=structuredClone(a);assert.deepEqual(a,b);
   assert.deepEqual(native.getView(a),reference.getView(b),`${label}: complete view including planning`);
   assert.deepEqual(a,opening,`${label}: reads do not mutate state`);assert.deepEqual(b,opening);
  };
  compare('initial');
  for(const mutation of [s=>s.sites.find(t=>t.id==='granary').owned=false,s=>s.sites.find(t=>t.id==='granary').health=.2,s=>s.sites.find(t=>t.id==='granary').owned=true,s=>s.sites.find(t=>t.id==='granary').industry*=2]){
   mutation(a);mutation(b);compare('same elapsed mutable jurisdiction');
  }
  assert.deepEqual(native.act(a,'stance',{id:'growth'}),reference.act(b,'stance',{id:'growth'}));compare('public command');
  for(let i=0;i<4;i++){native.step(a,.25);reference.step(b,.25);assert.deepEqual(a,b,`fixed step ${i}`);}
  compare('after fixed steps');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
