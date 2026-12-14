import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import test from 'node:test';
import assert from 'node:assert/strict';
import {detectionStrip} from '../src/opening-guidance-ui.js';
import {physicalScaleView} from '../src/physical-scale.js';
import {createGame,act,restoreGame} from '../src/engine.js';
// Authored projection boundaries, not earned campaign evidence.
test('global invasion reporting does not reuse a secret local exposure reading',()=>{
 const html=detectionStrip({exposure:0},{planetaryInvasion:{active:true,theaters:[{alarm:20},{alarm:0}],proof:{war:{suppliedFormations:[{},{}]}}}});
 assert.match(html,/Planetary response: confirmed invasion/);assert.match(html,/1 theaters alerted · 2 supplied formations/);assert.doesNotMatch(html,/Human detection:|Not located/);assert.match(html,/earlier exposure reading/);
});
test('immature planetary tissue is held construction, not functional living mass',()=>{
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});const before=physicalScaleView(s);
 s.planetaryMetabolism={nodes:{test:{roles:{feeding:100},reserveKg:20,fuelKg:10,broods:[{roles:{feeding:60,freight:40}}]}}};
 const after=physicalScaleView(s);assert.equal(after.livingMassKg-before.livingMassKg,100);assert.equal(after.constructionMassKg-before.constructionMassKg,100);assert.equal(after.storedFoodKg-before.storedFoodKg,30);
});
test('native domain policy accepts actual supplied strategic authority without inventing a gateway front',()=>{
 const s=restoreGame(JSON.parse(gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-invasion-v044/earned-pre-promotion-v1.json.gz.b64',import.meta.url),'utf8').trim(),'base64'))));assert(act(s,'planetary-invasion-begin').ok);s.livingPlanet.domains.south_america.policy='opportunistic';
 const t=s.planetaryTheaters.theaters.sa_southern;t.controlledAreaKm2=1;s.sites.find(t=>t.id==='hollow').biomass=500;
 s.planetaryMetabolism.nodes.sa_southern={theaterId:'sa_southern',roles:{feeding:1000},fuelKg:30,operatingFactor:1};
 const result=act(s,'life-planet-domain-policy',{siteId:'hollow',domainId:'south_america',policy:'strip'});
 assert.equal(result.ok,true,result.message);assert.equal(s.livingPlanet.domains.south_america.policy,'strip');
});
test('a declined civic appeal ends repeated interruptions without conquest or material rewards',()=>{
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false});
 s.event={id:'city_crisis',choices:[]};s.campaign.city.status='unresolved';s.paused=true;
 const census=s.sites.map(t=>({id:t.id,population:t.population,biomass:t.biomass,owned:t.owned})),spent=s.stats.spent;
 const r=act(s,'choice',{id:'refuse'});assert.equal(r.ok,true,r.message);assert.equal(s.campaign.city.status,'refused');assert.equal(s.event,null);assert.equal(s.paused,false);assert.equal(s.stats.spent,spent);assert.deepEqual(s.sites.map(t=>({id:t.id,population:t.population,biomass:t.biomass,owned:t.owned})),census);
 assert.equal(restoreGame(JSON.parse(JSON.stringify(s))).campaign.city.status,'refused');
});

test('unfinished arteries and fleet anatomy remain construction rather than active living mass',()=>{
 const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false}),before=physicalScaleView(s);
 s.planetaryMetabolism={nodes:{},links:[{capitalKg:100,constructionBroods:[{capitalKg:70}]}]};
 s.planetaryInvasion={cradles:[{structureKg:200,maturedKg:50,fuelKg:30}]};
 const after=physicalScaleView(s);assert.equal(after.livingMassKg-before.livingMassKg,150);assert.equal(after.constructionMassKg-before.constructionMassKg,220);assert.equal(after.storedFoodKg-before.storedFoodKg,30);
});
