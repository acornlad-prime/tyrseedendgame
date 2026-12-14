import test from 'node:test';import assert from 'node:assert/strict';import {createGame,getView,act,step,restoreGame} from '../src/engine.js';
import {resolveSupplementalStory} from './helpers/story-driver.js';
const command=(s,a,p={})=>{const r=act(s,a,p);assert.equal(r.ok,true,`${a}: ${r.message}`);};
const until=(s,predicate)=>{for(let i=0;i<1200&&!predicate();i++){resolveSupplementalStory(s);if(s.event?.id==='encounter')command(s,'choice',{id:'observe'});if(s.event?.id==='echo')command(s,'choice',{id:'listen'});step(s,.25);}assert.ok(predicate(),'Public opening actions must complete within the bounded scenario');};
for(const [origin,feeds] of [['hollow',2],['marsh',0],['quarry',0],['reservoir',3]])test(`${origin} guidance uses actual local stock and reaches automatic feeding through public actions`,()=>{const s=createGame(origin),before=structuredClone(s),v=getView(s);assert.deepEqual(s,before);assert.equal(v.objective.target,18);assert.equal(v.objective.progress,Math.min(s.biomass,18));assert.match(v.objective.description,feeds===0?/already have enough/:feeds===2?/Feed twice/:/Feed 3 times/);for(let i=0;i<feeds;i++)command(s,'feed');assert.match(getView(s).objective.description,/already have enough/);command(s,'build',{id:'feeder',siteId:s.selectedSite});assert.match(getView(s).objective.title,/is growing/);step(s,15);assert.equal(s.organs.feeder,1);assert.ok(getView(s).biomassRate>0);assert.deepEqual(restoreGame(structuredClone(s)),s);});
for(const origin of ['marsh','quarry'])test(`${origin} guidance requests paid local power when its temporary birthplace energy falls`,()=>{
 const s=createGame(origin);command(s,'build',{id:'feeder',siteId:s.selectedSite});step(s,15);
 while(s.biomass<35)command(s,'feed');command(s,'build',{id:'senses',siteId:s.selectedSite});until(s,()=>s.organs.senses===1);
 const boosted=getView(s);assert.match(boosted.objective.description,/nerve chamber/);
 // The new marine tide and industrial waste heat genuinely power this smaller
 // body. Wait through their natural change instead of removing the origin bonus.
 until(s,()=>s.elapsed>=(origin==='marsh'?45:120));
 const v=getView(s);assert.ok(v.siteRates[origin].supply<boosted.siteRates[origin].supply);
 assert.equal(v.objective.title,'Make room for more thought');assert.match(v.objective.description,/collector crown/);
 while(s.biomass<28)command(s,'feed');const stock=s.biomass,spent=s.stats.spent;
 command(s,'build',{id:'collector',siteId:s.selectedSite});assert.equal(stock-s.biomass,28);assert.equal(s.stats.spent-spent,28);
 assert.match(getView(s).objective.title,/is growing/);until(s,()=>s.organs.collector===1);
 assert.match(getView(s).objective.description,/nerve chamber/);assert.deepEqual(restoreGame(structuredClone(s)),s);
});

test('a life with no surviving root still renders its ending and preserves the memory',()=>{const s=createGame();s.actors.directorate.assault=.25;s.actors.directorate.knownSites=['hollow'];step(s,.25);command(s,'choice',{id:'withdraw'});assert.equal(s.ending.kind,'extinction');const before=structuredClone(s);assert.match(getView(s).objective.description,/Preserve this memory/);assert.deepEqual(s,before);assert.deepEqual(restoreGame(structuredClone(s)),s);});
