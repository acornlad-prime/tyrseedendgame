import test from 'node:test';
import assert from 'node:assert/strict';
import {CREATURE_V077_HORROR_PASSAGES as oldCreature} from '../src/creature-horror-v077-content.js';
import {CREATURE_V078_HORROR_PASSAGES as creature} from '../src/creature-horror-v078-content.js';
import {WORLD_GEOPOLITICS_V077_ARTICLES as oldArticles,WORLD_GEOPOLITICS_V077_INDEX as oldIndex} from '../src/world-geopolitics-v077-content.js';
import {WORLD_GEOPOLITICS_V078_ARTICLES as articles,WORLD_GEOPOLITICS_V078_INDEX as index,GEOPOLITICS_V078_RETIRED_INDEX as retired} from '../src/world-geopolitics-v078-content.js';

test('eighteen creature revisions preserve all sixty native passage and variant identities',()=>{
 assert.equal(creature.length,60);assert.equal(creature.filter(p=>p.contentId.includes('v078')).length,18);
 assert.deepEqual(creature.map(p=>[p.id,p.trigger,p.variant]),oldCreature.map(p=>[p.id,p.trigger,p.variant]));
 for(const p of creature){const old=oldCreature.find(a=>a.id===p.id);if(p.contentId.includes('v078')){assert.notEqual(p.body,old.body);assert(p.body.length>140&&p.body.length<650);}else assert.equal(p,old);}
 assert.equal(new Set(creature.map(p=>p.body)).size,60);
});
test('twelve political revisions replace slots without expanding the active publication budget or their evidence gates',()=>{
 assert.equal(articles.length,31);assert.equal(index.length,31);assert.equal(retired.length,12);
 assert.equal(new Set(articles.map(a=>a.id)).size,31);
 for(const [i,a] of articles.entries()){
  const old=oldArticles[i],row=index[i],previous=oldIndex[i];
  if(a.priorArticleId){
   assert.equal(a.priorArticleId,old.id);assert.equal(a.id,old.id.replace('G077','G078'));assert.notEqual(a.body,old.body);
   const {id,priorArticleId,headline,body,...gates}=a;const {id:oldId,headline:oldHeadline,body:oldBody,...oldGates}=old;assert.deepEqual(gates,oldGates);
   const {id:indexId,priorArticleId:priorId,...indexGates}=row;const {id:previousId,...previousGates}=previous;assert.deepEqual(indexGates,previousGates);
   assert.equal(priorId,previousId);assert.equal(indexId,a.id);assert(retired.some(r=>r.id===old.id));
  }else{assert.equal(a,old);assert.equal(row,previous);}
  assert(a.body.length>450&&a.body.length<5000);if(a.trigger==='world')assert.doesNotMatch(a.body,/organism|cortex|feeding edge|biological border/i);
 }
});
