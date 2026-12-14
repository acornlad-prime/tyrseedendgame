import test from 'node:test';
import assert from 'node:assert/strict';
import {COMMUNITY_CHAINS} from '../src/hunger-communities-content.js';
import {LIVING_EARTH_CAMPAIGNS} from '../src/living-earth-story-content.js';
import {EARTH_OBSERVATIONS} from '../src/earth-observers.js';

test('working civic services permit disgust and practical refusal rather than unanimous welcome',()=>{
 const water=COMMUNITY_CHAINS.find(c=>c.id==='water');
 assert.match(water.opening,/disgust/);
 assert.match(water.backupTestimony,/working fallback/);
 assert.match(water.exclusive,/narrowed their choice/);
 const news=EARTH_OBSERVATIONS.find(d=>d.id==='service-water');
 assert.match(news.body,/Some households still recoil/);
 assert.match(news.body,/affordable alternative/);
 assert.equal(news.proof({hungerServices:{jobs:[]}}),null);
});
test('voluntary support variants retain unease while custody and fatality stay distinct',()=>{
 for(const c of LIVING_EARTH_CAMPAIGNS){
  const v=c.variants;
  assert.match(v.voluntaryLiving.requiredProof.join(' '),/affirmative decision/);
  assert.match(v.coerciveLiving.requiredProof.join(' '),/unresolved forced custody/);
  assert.match(v.fatalConsumption.requiredProof.join(' '),/actual victims/);
  assert.doesNotMatch(v.voluntaryLiving.text,/everyone.*(happy|welcome)|universally accepted/);
 }
 assert.match(LIVING_EARTH_CAMPAIGNS.find(c=>c.id==='delta-evacuation').variants.voluntaryLiving.text,/somewhere to live/);
 assert.match(LIVING_EARTH_CAMPAIGNS.find(c=>c.id==='pacific-crossing').variants.voluntaryLiving.text,/departure that has not been arranged/);
});
