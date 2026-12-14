import test from 'node:test';
import assert from 'node:assert/strict';
import {regionalRegenerationAllowed,foodRegenerationStatus,regenerationOrganCopy} from '../src/food-regeneration-status.js';

test('only the paid integrated source leaves microscopic finite-source gating',()=>{
 const site={id:'hollow'},s={localHabitat:{siteId:'hollow',territorialIntegrated:false}};
 assert.equal(regionalRegenerationAllowed(s,site,{}),false);
 s.localHabitat.territorialIntegrated=true;
 assert.equal(regionalRegenerationAllowed(s,site,{}),true);
 assert.equal(regionalRegenerationAllowed(s,{id:'other'},{}),false);
 assert.equal(regionalRegenerationAllowed(s,{id:'other'},null),true);
});
test('reef copy distinguishes consume, finite source and actual regional regeneration',()=>{
 const s={localHabitat:{siteId:'hollow',territorialIntegrated:false}},site={id:'hollow'};
 const consume=foodRegenerationStatus(s,site,{feedPolicy:'consume',regen:0,localHabitat:{}});
 assert.match(consume.reason,/Consumption policy disables/);assert.match(consume.guidance,/paid Cultivation/);
 const finite=foodRegenerationStatus(s,site,{feedPolicy:'cultivate',regen:0,localHabitat:{}});
 assert.match(finite.reason,/finite microscopic pockets/);
 s.localHabitat.territorialIntegrated=true;
 const regional=foodRegenerationStatus(s,site,{feedPolicy:'cultivate',regen:1.7,localHabitat:{}});
 assert.equal(regional.regenerationKgPerSecond,1.7);assert.equal(regional.blocked,false);
 assert.match(regional.guidance,/not stored food/);
 const copy=regenerationOrganCopy({regen:1.2,rate:1.6,description:'Living roots.'},{regeneration:consume});
 assert.match(copy.subtitle,/conditional/);assert.match(copy.description,/disables all/);
 assert.deepEqual(regenerationOrganCopy({rate:1.6}),{});
});
