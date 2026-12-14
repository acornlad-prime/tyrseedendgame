import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGame as createMicroscopicGame,act,step,getView,restoreGame,SAVE_VERSION} from '../src/engine.js';
const createGame=(id,options={})=>createMicroscopicGame(id,{...options,initializeMicrobial:false});
const slices=['experiencePlans','experienceWorld','experienceBonds','experienceFinales'];
const copy=s=>structuredClone(s);
test('all four origins expose bounded pure experience views and strict current native schema',()=>{
 for(const id of ['hollow','marsh','quarry','reservoir']){
  const s=createGame(id),before=copy(s),v=getView(s,{includePlanning:false});
  assert.equal(s.version,SAVE_VERSION);for(const key of slices)assert.ok(v[key],key);
  assert.deepEqual(s,before);assert.deepEqual(restoreGame(copy(s)),s);
  step(s,.25);assert.deepEqual(restoreGame(copy(s)),s);
 }
});
test('actual v0.19 paid growth migrates with exactly the same matter, elapsed work and historical accomplishments',()=>{
 const raw=JSON.parse(readFileSync(new URL('./fixtures/published-v19-paid-growth.json',import.meta.url)));
 assert.equal(raw.version,18);assert.ok(raw.projects.length);
 const s=restoreGame(copy(raw));assert.equal(s.version,SAVE_VERSION);
 for(const key of ['stats','projects','elapsed','totalGathered','discoveries','lifeBody','lifeWorld','lifePolitics','lifeRhythm'])assert.deepEqual(s[key],raw[key],key);
 for(const old of raw.sites){const now=s.sites.find(t=>t.id===old.id);for(const key of ['biomass','feedstock','population','owner','organs','organCosts','health','structures'])assert.deepEqual(now[key],old[key],`${old.id}/${key}`);}
 assert.deepEqual(s.lifeStory.records,raw.lifeStory.records);assert.deepEqual(s.lifeStory.pending,raw.lifeStory.pending);
 for(const key of slices)assert.ok(s[key],key);assert.deepEqual(restoreGame(copy(s)),s);
});
test('native memories must retain every new experience system',()=>{
 for(const key of slices){const raw=copy(createGame());delete raw[key];assert.throws(()=>restoreGame(raw),key);}
});
test('ended worlds reject new construction, consumption and political commitments',()=>{
 const s=createGame();s.ending={kind:'extinction',title:'Prepared terminal fixture',body:'No material continuation is authorized.'};s.paused=true;
 for(const [action,p] of [['life-plan-approve',{}],['life-explore-start',{}],['life-bond-choose',{}],['life-body-start',{id:'sun-fan'}],['life-world-callback',{id:'origin_commons'}],['life-politics-start',{path:'host'}]]){
  const before=copy(s),r=act(s,action,p);assert.equal(r.ok,false,action);assert.deepEqual(s,before,action);
 }
 assert.equal(act(s,'life-rhythm-coda',{id:'remember'}).ok,true);
 assert.deepEqual(restoreGame(copy(s)),s);
});
