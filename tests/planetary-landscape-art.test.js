import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryLandscapeFacts,planetaryLandscapeSvg,regionalLandscape} from '../src/planetary-landscape-art.js';
const region={id:'domain:asia',name:'Asian continental bioregions',discovered:true,physicalAreaKm2:1100,areaKm2:44150000,population:4880000000,servedPopulation:100000000};
const districts=[{mode:'service',role:'circulation',areaKm2:1000},{mode:'service',role:'cognition',areaKm2:100}];
test('regional artwork uses actual footprint and keeps exact geographic fraction separate',()=>{
 const f=planetaryLandscapeFacts(region,districts);assert.equal(f.area,1100);assert.equal(f.footprintShare,1100/44150000);assert.equal(f.scale,'regional-network');
 const html=regionalLandscape(region,districts);assert.match(html,/data-physical-area-km2="1100"/);assert.match(html,/44,150,000 km²/);assert.match(html,new RegExp('width:'+(1100/44150000*100).toString().replaceAll('.','\\.')+'%'));assert.match(html,/Material impression, not a coverage map/);
});
test('a paid seed stays a local organ rather than a coast-spanning network',()=>{
 const r={...region,physicalAreaKm2:.001,servedPopulation:0},ds=[{mode:'service',role:'cultivation',areaKm2:.001}];
 const svg=planetaryLandscapeSvg(r,ds);assert.match(svg,/data-landscape-scale="local-organ"/);assert.match(svg,/data-landscape-form="local-organ"/);assert.doesNotMatch(svg,/data-landscape-form="regional-network"|arterial-skin|cognition-node|human-service-access/);
 assert.equal(planetaryLandscapeFacts(r,ds).footprintShare,.001/44150000);
});
test('service infrastructure is alien but inhabited, without coerced faces or teeth',()=>{
 const svg=planetaryLandscapeSvg(region,districts);assert.match(svg,/data-landscape-treatment="cooperative"/);assert.match(svg,/human-settlements/);assert.match(svg,/people-and-road/);assert.match(svg,/human-service-access/);assert.match(svg,/cognition-node/);assert.doesNotMatch(svg,/planet-landscape-face|planet-landscape-teeth|coercive-aggregate/);
});
test('occupation adds embedded faces, mouths and coercive aggregates',()=>{
 const svg=planetaryLandscapeSvg(region,districts.map(d=>({...d,mode:'occupation'})));assert.match(svg,/data-landscape-treatment="coercive"/);assert.match(svg,/planet-landscape-face/);assert.match(svg,/planet-landscape-teeth/);assert.match(svg,/coercive-aggregate/);assert.doesNotMatch(svg,/human-service-access/);
});
test('conversion alone is not coerced, but actual forced survivors change the treatment',()=>{
 const ds=districts.map(d=>({...d,mode:'conversion'}));assert.equal(planetaryLandscapeFacts(region,ds).treatment,'cooperative');
 assert.equal(planetaryLandscapeFacts(region,ds,[{regionId:region.id,mode:'voluntary',population:500}]).treatment,'cooperative');
 assert.equal(planetaryLandscapeFacts(region,ds,[{regionId:region.id,mode:'forced',population:500}]).treatment,'mixed');
 assert.equal(planetaryLandscapeFacts(region,ds,[{regionId:'elsewhere',mode:'forced',population:500}]).treatment,'cooperative');
});
test('no scene invents human inhabitants, unreported tissue or occupied zero-area organs',()=>{
 assert.doesNotMatch(planetaryLandscapeSvg({...region,population:0,servedPopulation:0},districts),/human-settlements|people-and-road|human-service-access/);
 for(const patch of [{discovered:false},{information:{current:false}},{physicalAreaKm2:null}])assert.equal(regionalLandscape({...region,...patch},districts),'');
 assert.equal(planetaryLandscapeFacts(region,[...districts,{mode:'occupation',role:'defense',areaKm2:0}]).treatment,'cooperative');
 assert.doesNotMatch(planetaryLandscapeSvg({...region,physicalAreaKm2:0},[]),/data-landscape-form=/);
});
test('art is deterministic, escaped and read-only',()=>{
 const r={...region,name:'<script>bad</script>'},before=JSON.stringify([r,districts]);const a=regionalLandscape(r,districts);assert.equal(a,regionalLandscape(r,districts));assert.doesNotMatch(a,/<script>/);assert.match(a,/&lt;script&gt;/);assert.equal(JSON.stringify([r,districts]),before);
});
