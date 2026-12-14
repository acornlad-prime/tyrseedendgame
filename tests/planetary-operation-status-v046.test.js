import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {restoreGame,getView} from '../src/engine.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planetaryOperationStatus,planetaryOperationResourceHeader,formatWorkAttention} from '../src/planetary-operation-status.js';
import {planetarySelectedFrontSummary,planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
const fixture=()=>({visible:true,active:true,objective:{title:'Known fronts'},theaters:[{id:'local',name:'Local shore',tissueKg:1000,reserveKg:9000,availableReserveKg:7000,fuelKg:720,localFuelMaintenance:{fullHolderFuelKgPerSecond:2,maintenanceRunwaySeconds:360,conditionalArteryFallbackFuelKgPerSecond:1},roles:{}},{id:'distant',name:'Distant shore',tissueKg:1000,reserveKg:1e12,fuelKg:1e9,roles:{}}],cognition:{attention:{homeComponentId:'home',components:[{id:'local-only',holderIds:['local'],capacity:12,demand:20},{id:'home',holderIds:['distant'],capacity:1e9,demand:1}]}},profiles:[],roles:[],links:[],shipments:[]});
test('selected local status never merges remote stores or disconnected attention',()=>{
 const v=fixture(),s=planetaryOperationStatus(v,'local');
 assert.equal(s.availableReserveKg,7000);assert.equal(s.fuelKg,720);assert.equal(s.shortfall,8);assert.equal(s.freeAttention,0);assert.equal(s.connectedToHome,false);
 const html=planetaryOperationResourceHeader(v,'local');assert.match(html,/7 t/);assert.match(html,/720 kg/);assert.match(html,/6 game min/);assert.match(html,/Isolated component · 8 short/);assert.doesNotMatch(html,/1 Gt|1,000,000,000/);
 assert.equal(planetaryOperationStatus(v,'distant').connectedToHome,true);
 assert.equal(planetaryOperationStatus(v,'missing').theater.id,'local');
});
test('scope and fallback are explicit; unknown measurements stay unknown',()=>{
 const v=fixture(),summary=planetarySelectedFrontSummary(v,v.theaters[0]);
 assert.match(summary,/Only this front’s actual reserve and fuel/);assert.match(summary,/isolated from central command/);assert.match(summary,/before work and conditional incoming-artery fallback/);assert.match(summary,/data-invasion-prepare="fuel-local"/);
 delete v.cognition;delete v.theaters[0].localFuelMaintenance;delete v.theaters[0].fuelKg;
 const html=planetaryOperationResourceHeader(v,'local');assert.match(html,/Not reported/);assert.match(html,/Not received/);assert.match(html,/Connection not reported/);assert.match(html,/—/);
});
test('large free attention is formatted without fractional dust',()=>{
 assert.equal(formatWorkAttention(909777612.3322301),'909.8M');assert.equal(formatWorkAttention(8.25),'8.25');assert.equal(formatWorkAttention(NaN),'Not received');
 const source=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8');assert.match(source,/formatWorkAttention\(Math.max\(0,shownAttention-shownAttentionUsed\)\)/);assert.match(source,/planetaryOperationResourceHeader\(view.planetaryInvasion,invasionSelection/);
});
test('shipment preview puts actionable summary before expandable accounting',()=>{
 const v=fixture();v.links=[{id:'l',fromId:'local',toId:'distant',capitalKg:1000,health:1,distanceKm:1,capacityKgPerSecond:10,reverseCapacityKgPerSecond:10}];
 const html=planetaryInvasionPanel(v,{selectedId:'local',preview:{action:'planetary-metabolism-ship',payload:{linkId:'l',fromId:'local',amountKg:1e6},quote:{ok:true,toId:'distant',amountKg:1e6,costKg:8720,duration:366,loadingCapacityKgPerSecond:10000,loadingSeconds:100,travelSeconds:266,arteryAccess:{blocked:false,loadingFactor:1,travelFactor:1}}}});
 assert.match(html,/1 kt → Distant shore · 8.72 t departure fuel · ETA 6.1 game min · route open/);
 assert(html.indexOf('Commit this order')<html.indexOf('Costs, loading and consequences'));
 assert.match(html,/Transport time and bottleneck/);assert.match(html,/data-key="invasion-map-overview"/);assert.match(html,/data-key="invasion-theater-account"/);
 assert(html.indexOf('Commitments at this front')<html.indexOf('Local anatomy, ground and ongoing work'));
 assert.match(fs.readFileSync(new URL('../src/planetary-invasion.css',import.meta.url),'utf8'),/\.invasion-workspace\{grid-template-columns:minmax\(0,1fr\)\}/);
});

test('earned supported boundary projects exact holder accounts without a campaign tick',()=>{
 const bytes=gunzipSync(Buffer.from(fs.readFileSync(new URL('./fixtures/planetary-mind-v045/earned-supported-half-billion-v1.json.gz.b64',import.meta.url),'utf8').trim(),'base64'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'360c869d82a56b5c9330f17a2e3bbd58d49547179e49972e7637bfd50841fdb5');
 const state=restoreGame(JSON.parse(bytes)),elapsed=state.elapsed,v=getView(state).planetaryInvasion;
 const t=v.theaters.find(t=>t.tissueKg>0),status=planetaryOperationStatus(v,t.id);
 assert.equal(status.availableReserveKg,t.availableReserveKg??t.reserveKg);assert.equal(status.fuelKg,t.fuelKg);assert.ok(status.component);assert.ok(status.component.holderIds.includes(t.id));assert.equal(state.elapsed,elapsed);
 const html=planetaryOperationResourceHeader(v,t.id);assert.match(html,/Selected planetary front resources/);assert.doesNotMatch(html,/NaN|undefined|909777612\.3322301/);
});
