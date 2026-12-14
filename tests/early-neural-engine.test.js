import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act,step,getView,restoreGame} from '../src/engine.js';
import {planetaryNeuralHarvestProof} from '../src/planetary-neural-harvest.js';

// Authored ambush branch from an existing native decision boundary. This tests
// integration contracts, not earned campaign progression or affordability.
function captive(){const s=restoreGame(JSON.parse(readFileSync('tests/fixtures/early-organism/earned-v1/decision-boundary.json'))),h=s.firstContact.hunt;
 h.observed=true;h.method='ambush';h.preparation=null;h.actions.push({id:'observe',at:s.elapsed-60,costKg:0},{id:'ambush',at:s.elapsed-30,costKg:6});h.spentKg+=6;s.stats.spent+=6;s.sites.find(t=>t.id===s.firstContact.siteId).biomass-=6;
 assert.equal(act(s,'choice',{id:'attack'}).ok,true);return s;
}
test('early visitor offers a distinct paid neural path without food or a new attention currency',()=>{
 const s=captive(),gut=s.localHabitat.gutKg,initialAttention=getView(s,{includePlanning:false}).attentionCapacity;
 assert(s.event.choices.some(c=>c.id==='retain-neural'));
 const result=act(s,'choice',{id:'retain-neural'});assert(result.ok,result.reason||result.message);
 assert.equal(s.visitorCustody.state,'incorporated');assert.equal(s.event,null);assert.equal(s.firstContact.choice,'capture');assert.equal(s.firstContact.hunt.evidence.missing,1);
 assert.equal(s.localHabitat.gutKg,gut);assert.equal(s.encounterConsumption,null);assert.equal(Boolean(s.flags.visitorLost),false);
 assert.equal(planetaryNeuralHarvestProof(s).inputKg,45);assert.equal(planetaryNeuralHarvestProof(s).foodCreditedKg,0);
 assert.equal(getView(s,{includePlanning:false}).attentionCapacity,initialAttention,'Immature tissue grants no attention.');
 assert.deepEqual(restoreGame(structuredClone(s)),s);
 for(let i=0;i<500;i++){const before=s.elapsed;step(s,.25);if(s.elapsed===before)break;}
 const v=getView(s,{includePlanning:false}),rate=v.siteRates?.[s.firstContact.siteId];
 assert(v.neuralHarvest.nodes.some(n=>n.siteId===s.firstContact.siteId&&n.matureKg===45));
 assert.equal(v.attentionCapacity,initialAttention+2,'One actual supplied mature person-equivalent adds two shared attention.');
 assert.equal(planetaryNeuralHarvestProof(s).workKg,90);
 assert.equal(planetaryNeuralHarvestProof(s).workEnergy,45);
 if(rate){assert(rate.neuralHarvest.upkeepEnergyUsed>=0);assert(rate.neuralHarvest.energyUsed>=0);assert(rate.used<=rate.supply+1e-7);}
 assert(planetaryNeuralHarvestProof(s).conserved);assert.deepEqual(restoreGame(structuredClone(s)),s);
});
test('digesting the same captured visitor cannot later be converted into free brain tissue',()=>{
 const s=captive();assert(act(s,'choice',{id:'process'}).ok);const before=JSON.stringify(s);
 assert.equal(act(s,'planetary-neural-harvest-local',{source:'visitor',confirm:true}).ok,false);
 assert.equal(JSON.stringify(s),before);assert.equal(planetaryNeuralHarvestProof(s).inputKg,0);
});
