import test from 'node:test';
import assert from 'node:assert/strict';
import {polygonArea,SPREAD_OUTLINE,planetarySpreadFootprint,planetarySpreadVignette} from '../src/planetary-spread-art.js';
test('irregular silhouette conserves the replaced ellipse area, including microscopic footprints',()=>{
 assert(Math.abs(polygonArea(SPREAD_OUTLINE)-Math.PI)<1e-14);
 for(const [rx,ry] of [[1,1],[12,3],[1e-8,2e-8]]){
  const markup=planetarySpreadFootprint({id:'area',x:10,y:20,rx,ry});
  assert.match(markup,new RegExp(`data-equivalent-area="${Math.PI*rx*ry}"`));
  assert(markup.includes(`scale(${rx} ${ry})`));
  assert(Math.abs(polygonArea(SPREAD_OUTLINE.map(([x,y])=>[x*rx,y*ry]))/(Math.PI*rx*ry)-1)<1e-14);
 }
});
test('zero, negative, unknown and nonfinite coverage draws no anatomy',()=>{
 for(const rx of [0,-1,undefined,NaN,Infinity])assert.equal(planetarySpreadFootprint({id:'empty',rx,ry:1}),'');
 assert.equal(planetarySpreadFootprint({id:'empty',rx:1,ry:0}),'');
});
test('living and scar material are different bounded static vector drawings',()=>{
 const options={id:'r',x:3,y:4,rx:8,ry:2},living=planetarySpreadFootprint(options),scar=planetarySpreadFootprint({...options,kind:'scar'});
 assert.notEqual(living,scar);assert.match(living,/planet-spread-living/);assert.match(scar,/planet-spread-scar/);
 for(const svg of [living,scar]){assert((svg.match(/<path/g)||[]).length<12);assert.doesNotMatch(svg,/<circle|<ellipse|<animate|<image|<script/);assert.match(svg,/clip-path=/);}
});
test('caller-scoped definitions are deterministic, escaped and do not mutate inputs',()=>{
 const input={id:'earth:<"&',x:1,y:2,rx:3,ry:4,label:'<bad>"&'},before=JSON.stringify(input),a=planetarySpreadFootprint(input);
 assert.equal(a,planetarySpreadFootprint(input));assert.equal(JSON.stringify(input),before);assert.match(a,/&lt;bad&gt;&quot;&amp;/);assert.doesNotMatch(a,/<bad>/);
 const ids=s=>[...s.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert(ids(a).every(id=>!ids(planetarySpreadFootprint({...input,id:'another'})).includes(id)));
});
test('enlarged material view states illustrative scope and never implies people or all damage is feeding',()=>{
 const svg=planetarySpreadVignette({id:'detail',kind:'scar',title:'<Lost ground>',detail:'Actual record'});
 assert.match(svg,/not geographic coverage/);assert.match(svg,/other recorded habitat destruction/);assert.match(svg,/&lt;Lost ground&gt;/);assert.doesNotMatch(svg,/person|resident|survivor/);
 assert.equal(planetarySpreadVignette({}), '');
});

import {geographicRegionGeometry,geographicCoverage,geographicSpreadSvg,geographicRegionZoom} from '../src/planetary-spread-art.js';
import {PLANET_COASTLINES,planetaryWorldMap} from '../src/planetary-world-ui.js';
const projection=(lon,lat)=>[40+(lon+180)*880/360,25+(90-lat)*440/180];
const africa={id:'domain:africa',name:'Africa',longitude:20,latitude:2,areaKm2:30e6};
test('coastline masks conserve proportional shares without a visible minimum',()=>{
 const g=geographicRegionGeometry(africa,PLANET_COASTLINES,projection);
 assert(g.area>0);assert.equal(g.ocean,false);
 for(const fraction of [0,1e-9,.001,.2,.9,1]){
  const c=geographicCoverage(g,fraction);
  assert(Math.abs(c.area/g.area-fraction)<1e-12);
 }
 assert.equal(geographicCoverage(g,0).polygons.length,0);
 const html=geographicSpreadSvg({id:'af',region:africa,geometry:g,value:.001});
 assert.match(html,/data-coverage-fraction="3.3333333333333335e-11"/);
 assert.doesNotMatch(html,/<animate|<image|<script/);
});
test('ocean masks subtract coastline land; local masks do not invent continent coverage',()=>{
 const ocean=geographicRegionGeometry({id:'ocn_indian',longitude:80,latitude:-20,initialAreaKm2:70e6},PLANET_COASTLINES,projection);
 assert(ocean.ocean);assert(ocean.holes.length>0);
 assert(ocean.area<ocean.polygons.reduce((n,p)=>n+polygonArea(p),0));
 assert(Math.abs(geographicCoverage(ocean,.25).area/ocean.area-.25)<1e-12);
 const local=geographicRegionGeometry({id:'site:example',longitude:20,latitude:2,areaKm2:100},PLANET_COASTLINES,projection);
 assert(local.area<geographicRegionGeometry(africa,PLANET_COASTLINES,projection).area/10000);
});
test('geographic fill and selected zoom use separate IDs, exact values and explicit scope',()=>{
 const geometry=geographicRegionGeometry(africa,PLANET_COASTLINES,projection),args={id:'map',region:africa,geometry,value:300000,controlFraction:.9,contested:true};
 const before=JSON.stringify(args),html=geographicSpreadSvg(args)+geographicRegionZoom(args);
 assert.equal(JSON.stringify(args),before);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
 assert.match(html,/data-area-km2="300000"/);assert.match(html,/not a surveyed creep front/);assert.match(html,/Gold dashes/);
 for(const status of [{discovered:false},{discovered:true,information:{status:'stale'}}]){
  const output=planetaryWorldMap({regions:[{...africa,physicalAreaKm2:987654,...status}]});
  assert.doesNotMatch(output,/987654|data-region-mask/);
 }
});

import {geographicRenderContext} from '../src/planetary-spread-art.js';
test('request-local SVG reuse preserves area values and resets all definitions next render',()=>{
 const g=geographicRegionGeometry(africa,PLANET_COASTLINES,projection);
 const render=()=>{const context=geographicRenderContext('shared');return geographicSpreadSvg({id:'scar',region:africa,geometry:g,value:100,kind:'scar',context})+geographicSpreadSvg({id:'live',region:africa,geometry:g,value:200,context});};
 const shared=render();assert.equal(shared,render());
 const ids=[...shared.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
 const references=[...shared.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]);assert(references.every(id=>ids.includes(id)));
 assert.equal(ids.filter(id=>id.endsWith('-outline')).length,1);
 assert.equal(ids.filter(id=>id.endsWith('-surface')).length,1);
 const standalone=geographicSpreadSvg({id:'live',region:africa,geometry:g,value:200});
 for(const attr of ['data-area-km2','data-coverage-fraction','data-mask-area','data-fill-area']){
  const pattern=new RegExp(attr+'="([^"]+)"','g'),values=[...shared.matchAll(pattern)].map(x=>x[1]);assert.equal(values.at(-1),[...standalone.matchAll(pattern)][0][1]);
 }
});
