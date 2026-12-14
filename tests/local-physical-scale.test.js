import test from 'node:test';
import assert from 'node:assert/strict';
import {physicalScaleView} from '../src/physical-scale.js';
function fixture(){return {sites:[{id:'ice',owned:true,health:1,biomass:40}],flags:{},localHabitat:{started:true,siteId:'ice',gutKg:45,nodes:[{investmentKg:8},{investmentKg:15}],organs:{digestion:1,transport:2,insulation:1},job:null}};}
test('local retained capital and gut are separate from spendable reserves and historical expense',()=>{
 const s=fixture();s.localHabitat.spentKg=999;s.localHabitat.wasteKg=88;const v=physicalScaleView(s);
 assert.equal(v.body.adaptedTissue,63);assert.equal(v.heldFoodKg,45);assert.equal(v.availableFoodKg,40);assert.equal(v.storedFoodKg,40);assert.equal(v.livingMassKg,63);
});
test('construction moves once from committed local work into retained anatomy',()=>{
 const s=fixture(),before=physicalScaleView(s);s.localHabitat.job={kind:'organ',costKg:12,progress:10,duration:20};
 assert.equal(physicalScaleView(s).constructionMassKg,12);assert.equal(physicalScaleView(s).livingMassKg,before.livingMassKg);
 s.localHabitat.job=null;s.localHabitat.organs.digestion++;
 assert.equal(physicalScaleView(s).constructionMassKg,0);assert.equal(physicalScaleView(s).livingMassKg,before.livingMassKg+12);
});
test('remodeling and repair are consumed work, not new body capital',()=>{
 for(const kind of ['metabolism','repair']){const s=fixture();s.localHabitat.job={kind,costKg:10,progress:5,duration:10};const v=physicalScaleView(s);assert.equal(v.body.adaptedTissue,63);assert.equal(v.constructionMassKg,0);assert.equal(v.workReserveKg,5);s.localHabitat.job=null;assert.equal(physicalScaleView(s).workReserveKg,0);}
});
test('prepared hunt capital becomes one-use anatomy then is consumed on attack',()=>{
 const s=fixture();s.firstContact={version:2,siteId:'ice',choice:null,hunt:{preparation:{id:'ambush'},method:null,actions:[{id:'ambush',costKg:6}]}};
 let v=physicalScaleView(s);assert.equal(v.constructionMassKg,6);assert.equal(v.body.adaptedTissue,63);
 s.firstContact.hunt.preparation=null;s.firstContact.hunt.method='ambush';v=physicalScaleView(s);assert.equal(v.constructionMassKg,0);assert.equal(v.body.adaptedTissue,69);
 s.firstContact.choice='attack';s.flags.visitorLost=true;v=physicalScaleView(s);assert.equal(v.body.adaptedTissue,63);assert.equal(v.heldFoodKg,45);
});
test('lost holder has no commanded local capital or held food; legacy remains zero',()=>{
 const s=fixture();s.sites[0].ruined=true;const v=physicalScaleView(s);assert.equal(v.heldFoodKg,0);assert.equal(v.body.adaptedTissue,0);
 assert.equal(physicalScaleView({}).heldFoodKg,0);
});
test('community preparation counts paid construction then ready tissue, never historical consumption or loss',()=>{
 const s=fixture();s.communityHunting={cases:[{id:'community-hunt-1',external:false,bodySiteId:'ice',status:'opportunity',capitalKg:16,capitalState:'preparing'}]};let v=physicalScaleView(s);assert.equal(v.constructionMassKg,16);assert.equal(v.body.adaptedTissue,63);s.communityHunting.cases[0].capitalState='ready';v=physicalScaleView(s);assert.equal(v.constructionMassKg,0);assert.equal(v.body.adaptedTissue,79);for(const state of ['consumed','lost']){s.communityHunting.cases[0].capitalState=state;assert.equal(physicalScaleView(s).body.adaptedTissue,63);assert.equal(physicalScaleView(s).constructionMassKg,0);}
});
