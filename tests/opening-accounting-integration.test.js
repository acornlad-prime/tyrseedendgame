import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,getView,act,step,restoreGame} from '../src/engine.js';
const metrics=s=>Object.fromEntries(getView(s,{includePlanning:false}).lifeAccount.groups.flatMap(g=>g.metrics).map(m=>[m.id,m.value]));
const close=(a,b)=>assert.ok(Math.abs(a-b)<Math.max(1e-23,Math.abs(b)*1e-7),`${a} != ${b}`);
test('native encounter updates global living population and survives save/reload/replay',()=>{
 const s=createGame('hollow',{initializeMicrobial:false}),site=s.sites.find(t=>t.id==='hollow');
 const population=getView(s,{includePlanning:false}).planetaryScale.totals.population,before=site.biomass,stock=site.feedstock,residents=site.population;
 // Authored decision checkpoint only. No simulated campaign or population aid.
 s.event={id:'encounter',choices:[{id:'attack'}]};assert.equal(act(s,'choice',{id:'attack'}).ok,true);
 const v=getView(s,{includePlanning:false});assert.equal(v.planetaryScale.totals.population,population-1);assert.equal(v.planetaryScale.totals.unlocatedEncounterDeaths,1);
 assert.equal(v.encounterConsumption.yieldedKg,45);assert.equal(site.biomass,before+45);assert.equal(site.population,residents);assert.equal(site.feedstock,stock);assert.equal(metrics(s).losses,1);
 const next=restoreGame(JSON.parse(JSON.stringify(s)));assert.equal(metrics(next).consumed,1);assert.equal(metrics(next)['recovered-food'],45);assert.equal(getView(next,{includePlanning:false}).planetaryScale.totals.population,population-1);
 next.event={id:'encounter',choices:[{id:'attack'}]};const saved=JSON.stringify(next);assert.equal(act(next,'choice',{id:'attack'}).ok,false);assert.equal(next.sites.find(t=>t.id==='hollow').biomass,before+45);assert.equal(next.event.id,'encounter');assert.equal(next.trust,s.trust);assert.equal(next.exposure,s.exposure);
});
test('native restore acknowledges old visitorLost without invented site, time or food',()=>{
 const s=createGame('hollow',{initializeMicrobial:false});s.flags.visitorLost=true;delete s.encounterConsumption;const before=s.sites[0].biomass;
 const next=restoreGame(JSON.parse(JSON.stringify(s)));assert.equal(next.sites[0].biomass,before);assert.equal(next.encounterConsumption.legacy,true);assert.equal(next.encounterConsumption.at,null);assert.equal(next.encounterConsumption.siteId,null);assert.equal(next.lifeAccount.receipts.length,0);assert.equal(metrics(next).consumed,1);assert.equal(metrics(next).losses,1);
 const again=restoreGame(JSON.parse(JSON.stringify(next)));assert.deepEqual(again.encounterConsumption,next.encounterConsumption);assert.equal(again.sites[0].biomass,before);
});
test('microscopic rates are identical in native tick, full view and lean known header',()=>{
 const s=createGame();assert.equal(act(s,'life-microbe-start',{id:'thaw'}).ok,true);s.paused=false;step(s,12);assert.equal(s.microbialOrigin.stage,'cell');
 const lean=getView(s,{includePlanning:false}),full=getView(s),rate=lean.microbialRates;
 close(lean.biomassRate,rate.biomassRate);close(lean.presentation.known.biomassRate,rate.biomassRate);close(lean.siteRates.hollow.biomassRate,rate.biomassRate);close(full.biomassRate,lean.biomassRate);close(full.presentation.known.energyUsed,lean.energyUsed);close(lean.microbialOrigin.energyUsed,rate.energyUsed);
 const before=s.sites.find(t=>t.id==='hollow').biomass;step(s,.25);close(s.sites.find(t=>t.id==='hollow').biomass-before,rate.biomassRate*.25);
});
test('authored emerged source checkpoint accounts fallback once and feeder retires it',()=>{
 const s=createGame(),site=s.sites.find(t=>t.id==='hollow');s.microbialOrigin.stage='emerged';s.microbialOrigin.seedLivingMassKg=1;site.biomass=12;
 const v=getView(s,{includePlanning:false});assert.ok(v.microbialRates.intakeKgPerSecond>0);close(v.biomassRate,v.presentation.known.biomassRate);close(v.siteRates.hollow.biomassRate,v.biomassRate);
 s.paused=false;const before=site.biomass;step(s,.25);close(site.biomass-before,v.biomassRate*.25);
 site.organs.feeder=1;const feeder=getView(s,{includePlanning:false});assert.equal(feeder.microbialRates.biomassRate,0);assert.equal(feeder.microbialRates.energyUsed,0);assert.ok(feeder.siteRates.hollow.gather>0);close(feeder.biomassRate,feeder.presentation.known.biomassRate);
});

test('native current threat remains visible when assault countdown becomes a decision',()=>{const s=createGame('hollow',{initializeMicrobial:false});s.actors.directorate.assault=0;s.event={id:'assault',siteId:'hollow',strength:5,choices:[]};assert.equal(getView(s,{includePlanning:false}).nextThreat.label,'Armed team at your body');});
