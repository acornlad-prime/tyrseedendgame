import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,getView,act,DISCOVERIES} from '../src/engine.js';
import {anatomy,site} from './helpers/mobility-fixture.js';
import {paidHarvestDelivery} from './helpers/configuration-fixture.js';

function crowded(){
 const s=createGame();s.campaign.act=4;s.discoveries=DISCOVERIES.map(d=>d.id);
 const t=site(s,'hollow');t.biomass=100000;t.baseEnergy=200;
 // 104 occupied space in 108 real capacity, matching the diagnosed plateau.
 anatomy(s,'hollow',{conduit:12,feeder:8,collector:4,senses:1,cortex:1,solar:2,reef:3,deepcortex:2});
 return s;
}
test('near-empty regenerating ground names feedstock, not power, as the actual harvest bound',()=>{
 const s=createGame();anatomy(s,'hollow',{feeder:3});const t=site(s,'hollow');t.feedstock=.03;t.baseEnergy=20;
 const before=structuredClone(s),r=getView(s).siteRates.hollow;
 assert.equal(r.gather,.12);assert.ok(r.capacity>r.gather);assert.match(r.limitation,/limited by local feedstock; regeneration/);assert.doesNotMatch(r.limitation,/limited by local energy/);assert.deepEqual(s,before);
});
test('harvest diagnosis separates energy, both binding constraints, and nonregenerating depletion',()=>{
 const s=createGame();anatomy(s,'hollow',{feeder:3});const t=site(s,'hollow');t.baseEnergy=3.2;
 assert.match(getView(s).siteRates.hollow.limitation,/limited by local energy/);
 t.feedstock=.025;assert.match(getView(s).siteRates.hollow.limitation,/feedstock and energy/);
 t.baseEnergy=20;t.regen=0;t.feedstock=.03;assert.match(getView(s).siteRates.hollow.limitation,/no current regeneration/);
 t.feedstock=100;assert.equal(getView(s).siteRates.hollow.limitation,'');
});
test('crowded late body shows actual capacity, conduit limit and an actually available paid relay',()=>{
 const s=crowded(),before=structuredClone(s),v=getView(s);
 assert.equal(v.objective.title,'Make a home that can depart');assert.equal(v.objective.target,2);assert.match(v.objective.description,/reach the orbital nursery in Horizons/);
 assert.equal(v.anatomy.space.used,104);assert.equal(v.anatomy.space.capacity,108);
 assert.match(v.objective.description,/more body space/);assert.match(v.objective.description,/Space 104\/108/);
 assert.match(v.objective.description,/twelve-conduit limit/);assert.match(v.objective.description,/paid Continental nerve relay fits/);
 assert.deepEqual(s,before);const result=act(s,'build',{id:'relay',siteId:'hollow'});assert.equal(result.ok,true,result.message);
 assert.equal(getView(s).anatomy.space.capacity,108,'a paid pending relay still grants no capacity');
 assert.match(getView(s).objective.description,/Finish the already paid/);
});
test('capacity guidance never presents unknown support or unaffordable construction as ready',()=>{
 const s=crowded();s.discoveries=s.discoveries.filter(id=>id!=='living_transit');
 assert.doesNotMatch(getView(s).objective.description,/Continental nerve relay fits/);
 s.discoveries=DISCOVERIES.map(d=>d.id);site(s,'hollow').biomass=0;s.biomass=0;
 const v=getView(s);assert.match(v.objective.description,/paid Continental nerve relay fits/);
 assert.ok(v.organs.find(o=>o.id==='relay').disabledReason);assert.ok(v.objective.description.includes(v.organs.find(o=>o.id==='relay').disabledReason));
 assert.doesNotMatch(v.objective.description,/Grow it in Organism/);
});
test('ordinary roomy late bodies retain campaign direction and ending guidance takes precedence',()=>{
 const s=createGame();s.campaign.act=4;assert.equal(getView(s).objective.title,'Make a home that can depart');
 s.campaign.act=5;assert.equal(getView(s).objective.title,'Choose an inheritance');
 const crowdedState=crowded();crowdedState.ending={title:'Finished',kind:'inheritance'};
 assert.match(getView(crowdedState).objective.description,/Preserve this memory/);
});

test('ready Act V inheritance remains the objective while an established selected body is full',()=>{
 const s=crowded();s.campaign.act=5;s.elapsed=1000;
 const star=site(s,'cinderbelt');Object.assign(star,{owned:true,discovered:true,biomass:10000,baseEnergy:100,health:1});
 anatomy(s,'cinderbelt',{heart:1,cortex:4,reef:2,solar:2,void_nursery:1});
 Object.assign(s.late.ark,{built:true,capital:2200,siteId:'orbital',launched:true,location:'cinderbelt',voyage:null,biomass:2000});
 paidHarvestDelivery(s,'cinderbelt');
 s.late.commissioning.records.cinderbelt={progress:240,produced:120,qualifiedAt:900};
 const before=structuredClone(s),v=getView(s);
 assert.equal(v.late.finales.find(f=>f.id==='separate').disabledReason,'');
 assert.ok(v.organs.some(o=>/more body space/.test(o.disabledReason)),'an optional organ is physically blocked at the selected established body');
 assert.equal(v.objective.title,'Choose an inheritance');assert.match(v.objective.description,/answer Mother/);
 assert.doesNotMatch(v.objective.description,/capacity|conduit|body space/);assert.deepEqual(s,before);
});
