import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {planetaryWorldPanel,planetaryWorldMap,planetSelection,planetNumber,planetMass,PLANET_MAP_LAYERS} from '../src/planetary-world-ui.js';
const region=(overrides={})=>({id:'site:delta',siteId:'delta',name:'Delta coast',continent:'Asia',latitude:20,longitude:90,areaKm2:100000,population:10000000,discovered:true,physicalAreaKm2:100,servedPopulation:2000000,ecologicalAlteredKm2:120,networkHealth:.8,...overrides});
const view=(overrides={})=>({planetaryScale:{available:true,regions:[region()],districts:[],links:[],controls:[],events:[],totals:{currentEarthPopulation:8000000000,servedPopulation:2000000,physicalAreaKm2:100,ecologicalAlteredKm2:120},...overrides}});
test('Earth workspace is progressive and projected, not an opening dashboard',()=>{
 assert.equal(planetaryWorldPanel({}), '');assert.equal(planetaryWorldPanel(view({available:false})), '');
 const html=planetaryWorldPanel(view());assert.match(html,/Earth is changing/);assert.match(html,/8 billion/);assert.match(html,/20% of residents/);assert.match(html,/Actual tissue, not political territory/);
});
test('supplied population share names its Earth denominator, not all humanity',()=>{
 const v=view({totals:{population:8000000,servedPopulation:2000000}});
 const before=JSON.stringify(v),html=planetaryWorldPanel(v);
 assert.match(html,/<dt>People supplied<\/dt><dd><span class="planet-metric-value">2 million<\/span><small>25% of Earth’s population<\/small>/);
 assert.match(html,/<dt>Earth population<\/dt><dd><span class="planet-metric-value">8 million<\/span>/);
 assert.doesNotMatch(html,/of humanity/);
 assert.equal(JSON.stringify(v),before);
});
test('unknown regions never expose live footprint, stores, services or commitments',()=>{
 const r=region({discovered:false,physicalAreaKm2:987654,servedPopulation:1234567});
 const html=planetaryWorldPanel(view({regions:[r],controls:[{action:'secret-control',payload:{regionId:r.id},label:'secret-button',quote:{ok:true}}]}));
 assert.match(html,/Public geography only/);assert.match(html,/Scenario baseline/);assert.doesNotMatch(html,/987654|1234567|secret-button|secret-control|data-area-km2/);
});
test('actual km² determines symbol area; ownership does not fill a continent',()=>{
 const one=planetaryWorldMap({regions:[region({physicalAreaKm2:1})]});
 const hundred=planetaryWorldMap({regions:[region({physicalAreaKm2:100})]});
 const fill=html=>Number(html.match(/data-fill-area="([^"]+)"/)[1]);
 assert.ok(Math.abs(fill(hundred)/fill(one)-100)<.0001);
 assert.doesNotMatch(planetaryWorldMap({regions:[region({physicalAreaKm2:0,controlledPopulation:10000000})]}),/data-area-km2/);
});
test('native commitments preserve payload, upfront cost and blocked quote',()=>{
 const controls=[{action:'planetary-scale-seed',payload:{regionId:'site:delta',role:'cultivation',mode:'cooperation'},label:'Grow food network',quote:{ok:true,costKg:2000000}},{action:'planetary-scale-seed',payload:{regionId:'site:delta',role:'industry'},label:'Industrial tissue',quote:{ok:false,reason:'Needs a lawful foothold'}}];
 const html=planetaryWorldPanel(view({controls}));assert.match(html,/2 kt upfront/);assert.match(html,/data-action="planetary-scale-seed"/);assert.match(html,/&quot;mode&quot;:&quot;cooperation&quot;/);assert.match(html,/Needs a lawful foothold/);assert.match(html,/disabled aria-disabled="true">Establish industrial tissue/);
});
test('all untrusted names, event text and quote strings are escaped',()=>{
 const html=planetaryWorldPanel(view({regions:[region({name:'<img src=x onerror=alert(1)>'})],events:[{text:'<script>bad()</script>'}]}));
 assert.doesNotMatch(html,/<img|<script/);assert.match(html,/&lt;img/);assert.match(html,/&lt;script/);
});
test('selection validates projected IDs without mutating view or local input',()=>{
 const v=view(),before=JSON.stringify(v),s={layer:'tissue',selectedRegionId:null};
 assert.deepEqual(planetSelection(s,'region','secret',v),s);assert.equal(planetSelection(s,'layer','services',v).layer,'services');assert.equal(planetSelection(s,'region','site:delta',v).selectedRegionId,'site:delta');assert.equal(s.layer,'tissue');assert.equal(JSON.stringify(v),before);
});
test('connection status is actual and unreported endpoints do not leak links',()=>{
 const a=region(),b=region({id:'site:other',longitude:-160,name:'Other coast'}),links=[{id:'route',fromId:a.id,toId:b.id,active:false,reason:'Blockade',capacityKgPerSecond:200}];
 assert.match(planetaryWorldMap({regions:[a,b],links}),/is-blocked[^]*Blockade/);
 assert.doesNotMatch(planetaryWorldMap({regions:[a,{...b,discovered:false}],links}),/data-link-id/);
});
test('invalid and missing numeric observations remain unreported',()=>{
 for(const n of [null,undefined,NaN,Infinity,-1]){assert.equal(planetNumber(n),'Not reported');assert.equal(planetMass(n),'Not reported');}
 const html=planetaryWorldPanel(view({regions:[region({population:0,networkHealth:null,servedPopulation:null})]}));assert.doesNotMatch(html,/NaN|Infinity/);
});
test('growth capital is not falsely presented as an upfront charge',()=>{
 const html=planetaryWorldPanel(view({controls:[{action:'planetary-scale-grow',regionId:'site:delta',payload:{districtId:'d',targetAreaKm2:100},label:'Grow',quote:{ok:true,cost:50000000,payAsGrown:true}}]}));
 assert.match(html,/50 kt paid progressively as tissue grows/);assert.doesNotMatch(html,/50 kt upfront/);
});
test('human response, political authority and causal news remain separate from flesh',()=>{
 const v=view();v.planetaryCivilization={regions:[{regionId:'site:delta',independent:true,dependence:.2,resistance:.1,trust:.6,fear:.3,shortage:.05,controlledPopulation:0,agreement:{status:'active',inspection:true,withdrawal:true},controls:[]}],blocs:[{name:'Independent neighbours',purpose:'Protect refusal',members:['site:delta']}],events:[{at:20,kind:'food-shock',regionId:'site:delta',text:'Neighbouring trade was interrupted.'}]};
 const html=planetaryWorldPanel(v,{layer:'authority'});assert.match(html,/0 under your authority/);assert.match(html,/Negotiated dependence/);assert.match(html,/Independent inspection/);assert.match(html,/Right to leave/);assert.match(html,/Neighbouring trade was interrupted/);assert.match(html,/Independent neighbours/);
});
test('regional landscape grows from real area and coercion alone changes its treatment',()=>{
 const peaceful=planetaryWorldPanel(view({districts:[{id:'d',regionId:'site:delta',mode:'service',role:'cultivation',areaKm2:100}]}));
 const hostile=planetaryWorldPanel(view({districts:[{id:'d',regionId:'site:delta',mode:'occupation',role:'defense',areaKm2:100}]}));
 assert.match(peaceful,/planet-landscape[^"]*is-cooperative/);assert.doesNotMatch(peaceful,/class="planet-landscape-teeth"/);assert.match(hostile,/planet-landscape[^"]*is-coercive/);assert.match(hostile,/class="planet-landscape-teeth"/);assert.match(peaceful,/data-physical-area-km2="100"/);assert.match(peaceful,/Equivalent compact extent: 10 km on each side/);
});
test('paid artery design is not falsely shown as operating capacity',()=>{
 const a=region(),b=region({id:'site:other',name:'Receiving coast',longitude:120});
 const v=view({regions:[a,b],links:[{id:'artery',fromId:a.id,toId:b.id,active:true,health:1,capacityKgPerSecond:0,designCapacityKgPerSecond:100000,throughput:0,distanceKm:1500}]});
 const html=planetaryWorldPanel(v);assert.match(html,/Waiting for endpoint circulation/);assert.match(html,/Paid design capacity/);assert.match(html,/100 t\/s/);assert.match(html,/No usable endpoint circulation capacity/);assert.match(html,/planet-link is-blocked/);
});
test('independent and negotiating civic accounts render without assuming a ratified treaty',()=>{
 for(const agreement of [null,{status:'negotiating',inspection:true,withdrawal:true}]){
  const v=view();v.planetaryCivilization={regions:[{regionId:'site:delta',independent:true,agreement,controlledPopulation:0,trust:50,fear:0}],events:[],blocs:[]};
  const html=planetaryWorldPanel(v);assert.match(html,agreement?/Negotiations in progress/:/Independent society/);assert.match(html,/50 \/ 100/);
 }
});
test('incorporated living people and deaths remain distinct, with actual rights',()=>{
 const v=view();v.planetaryScale.totals.livingCohorts=[{regionId:'site:delta',population:12000,deaths:5,mode:'voluntary',rights:'consented incorporation',unsupportedSeconds:3},{regionId:'site:delta',population:0,deaths:4000,mode:'fatal',unsupportedSeconds:0}];
 const html=planetaryWorldPanel(v);assert.match(html,/Consenting incorporation/);assert.match(html,/12,000/);assert.match(html,/Deaths in this cohort/);assert.match(html,/Fatal absorption/);assert.match(html,/dead, not passengers/);assert.match(html,/consented incorporation/);
});

test('definition list metric notes stay inside definitions for assistive technology',()=>{
 const html=planetaryWorldPanel(view());assert.doesNotMatch(html,/<\/dd>\s*<small>/);assert.match(html,/<dd><span class="planet-metric-value">[^]*?<small>Actual tissue, not political territory<\/small><\/dd>/);
});

test('browser layer contract checks every named map layer including feeding grounds',()=>{
 const expected=[['tissue','Living body'],['consumption','Feeding grounds'],['services','Services'],['authority','Authority'],['ecology','Ecology'],['migration','Movement'],['conflict','Pressure']];
 assert.deepEqual(PLANET_MAP_LAYERS.map(({id,name})=>[id,name]),expected);
 for(const [id,name] of expected){
  const selected=planetSelection({layer:'tissue'},'layer',id,view());assert.equal(selected.layer,id);
  const html=planetaryWorldPanel(view(),selected);
  const buttons=[...html.matchAll(/data-ui="planetary-layer" data-layer="([^"]+)" aria-pressed="([^"]+)">([^<]+)<\/button>/g)];
  assert.deepEqual(buttons.map(m=>[m[1],m[3]]),expected);
  assert.deepEqual(buttons.filter(m=>m[2]==='true').map(m=>m[1]),[id]);
 }
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
 const section=source.slice(source.indexOf('async function planetaryInterface('),source.indexOf('async function planetaryMatureInterface('));
 assert.match(section,/PLANET_MAP_LAYERS\.map/);assert.match(section,/for\(const \{id:layer\} of PLANET_MAP_LAYERS\)/);assert.match(section,/button\.press\('Enter'\)/);
 assert.doesNotMatch(section,/\.count\(\),\s*6\)/);
});
