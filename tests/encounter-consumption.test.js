import test from 'node:test';
import assert from 'node:assert/strict';
import {createLifeAccount,restoreLifeAccount,lifeAccountView} from '../src/life-account.js';
import {consumeEncounterVisitor,restoreEncounterConsumption,encounterConsumptionView} from '../src/encounter-consumption.js';
const fixture=()=>{const s={elapsed:40,flags:{encounter:true},sites:[{id:'hollow',owned:true,health:1,biomass:12,population:0,feedstock:100}],totalGathered:65,stats:{gathered:65},hungerIncorporation:{jobs:[],feedSeries:[]}};s.lifeAccount=createLifeAccount({...s,elapsed:0});return s;};
const metrics=s=>Object.fromEntries(lifeAccountView(s).groups.flatMap(g=>g.metrics).map(m=>[m.id,m.value]));
test('visitor is consumed atomically, not invented as local resident or ground food',()=>{
 const s=fixture(),t=s.sites[0];assert.equal(consumeEncounterVisitor(s,t).ok,true);
 assert.equal(t.biomass,57);assert.equal(t.feedstock,100);assert.equal(t.population,0);assert.equal(s.totalGathered,110);assert.equal(s.stats.gathered,110);
 assert.equal(metrics(s).losses,1);assert.equal(metrics(s).consumed,1);assert.equal(metrics(s)['recovered-food'],45);assert.equal(metrics(s)['captive-living'],0);
 assert.equal(s.lifeAccount.receipts.length,1);assert.equal(encounterConsumptionView(s).siteId,'hollow');
 const snapshot=JSON.stringify(s);assert.equal(consumeEncounterVisitor(s,t).ok,false);assert.equal(JSON.stringify(s),snapshot);
 const restored=JSON.parse(snapshot);restored.lifeAccount=restoreLifeAccount(restored.lifeAccount,restored);restored.encounterConsumption=restoreEncounterConsumption(restored.encounterConsumption,restored);
 assert.equal(consumeEncounterVisitor(restored,restored.sites[0]).ok,false);assert.equal(JSON.stringify(restored),snapshot);assert.equal(metrics(restored).consumed,1);
});
test('failed account record changes no population, food or event marker',()=>{
 const s=fixture();s.lifeAccount.recordingStartedAt=50;const before=JSON.stringify(s);assert.equal(consumeEncounterVisitor(s,s.sites[0]).ok,false);assert.equal(JSON.stringify(s),before);
});
test('legacy visitor death is acknowledged with unknown time/place and no re-credit',()=>{
 const s=fixture();s.flags.visitorLost=true;const before=s.sites[0].biomass;s.encounterConsumption=restoreEncounterConsumption(undefined,s);
 assert.equal(s.encounterConsumption.at,null);assert.equal(s.encounterConsumption.siteId,null);assert.equal(s.lifeAccount.receipts.length,0);
 assert.equal(metrics(s).losses,1);assert.equal(metrics(s).consumed,1);assert.equal(metrics(s)['recovered-food'],45);assert.equal(s.sites[0].biomass,before);
 assert.equal(consumeEncounterVisitor(s,s.sites[0]).ok,false);const again=restoreEncounterConsumption(JSON.parse(JSON.stringify(s.encounterConsumption)),s);assert.deepEqual(again,s.encounterConsumption);
});
test('forged or contradictory consumption provenance fails closed',()=>{
 const s=fixture();consumeEncounterVisitor(s,s.sites[0]);for(const patch of [{yieldedKg:90},{people:2},{at:1},{siteId:'unknown'},{legacy:true}])assert.throws(()=>restoreEncounterConsumption({...s.encounterConsumption,...patch},s));
 s.flags.visitorLost=false;assert.throws(()=>restoreEncounterConsumption(s.encounterConsumption,s));
});
