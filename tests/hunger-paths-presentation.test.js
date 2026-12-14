import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {createHungerPaths,hungerPathsAction} from '../src/hunger-paths.js';

test('path opening presents legible quantities without changing actual reserves',()=>{
 const s=createGame();s.campaign.act=4;s.event=null;s.selectedSite='hollow';
 s.hungerPaths=createHungerPaths();s.hungerSovereignty.strategy='conversion';s.hungerSovereignty.government='unified';
 const t=s.sites.find(t=>t.id==='hollow');
 Object.assign(t,{owned:true,discovered:true,health:1,industry:10,owner:null,feedstock:6569.407246490893,biomass:53918.78326012094,population:310000});
 const before={feedstock:t.feedstock,biomass:t.biomass,population:t.population};
 const result=hungerPathsAction(s,'life-path-open',{}, {frontierSpaceReason:()=>'',home:()=>t});
 assert.ok(result.ok,result.message);
 const narrative=s.hungerPaths.journeys.at(-1).history.find(row=>row.kind==='opening').text;
 assert.match(narrative,/6,569\.41 kg of finite feedstock/);
 assert.match(narrative,/53,918\.78 kg stored in your local body/);
 assert.match(narrative,/310,000 residents/);
 assert.doesNotMatch(narrative,/\.\d{3,}/);
 assert.deepEqual({feedstock:t.feedstock,biomass:t.biomass,population:t.population},before);
});
