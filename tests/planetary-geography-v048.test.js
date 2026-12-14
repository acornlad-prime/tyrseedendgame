import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,resupply} from './fixtures/planetary-awakening-authored-v045.js';
import {planetaryAwakeningAction as act,planetaryAwakeningQuote as quote,planetaryAwakeningProof as proof,restorePlanetaryAwakening as restore,damagePlanetaryAwakening as damage} from '../src/planetary-awakening.js';
import {planetaryGeographyView,planetaryGatewayService,planetaryGatewayWorkFactor,planetaryCorridorStatus,PLANETARY_ORGAN_CORRIDORS,validPlanetaryGeography} from '../src/planetary-geography.js';
import {planetaryGeographyPanel} from '../src/planetary-geography-ui.js';
const close=(a,b)=>assert(Math.abs(a-b)<=Math.max(1e-5,Math.abs(b)*1e-10),`${a} != ${b}`);
function authored(){const f=fixture();f.s.sites=[{id:'foundry',name:'Named foundry',discovered:true,population:1000,industry:1,feedstock:1e6,organs:{},owned:false}];f.s.planetaryTheaters={theaters:{},namedSites:{foundry:{controlled:true,controlOrigin:'planetary'}}};f.s.planetaryMetabolism.nodes.eu_central.roles.defense=10000;f.s.planetaryMetabolism.nodes.eu_central.reserveKg=1e12;return f;}
function command(f,action,p){const result=act(f.s,action,{...p,confirm:true},f.api);assert(result.ok,result.reason);return result;}
function build(f,id,sources){command(f,'planetary-awakening-commit',{stageId:id,architecture:'central',...(sources?{sources}:{})});f.advance(181);resupply(f);}
function routes(f){const edges=new Map();for(const r of PLANETARY_ORGAN_CORRIDORS)for(let i=1;i<r.path.length;i++){const pair=[r.path[i-1],r.path[i]],key=pair.slice().sort().join(':');if(!edges.has(key))edges.set(key,{id:key,fromId:pair[0],toId:pair[1],enabled:true,capitalKg:1000000,distanceKm:1000});}f.s.planetaryMetabolism.links=[...edges.values()];for(const b of Object.values(f.s.planetaryMetabolism.nodes))b.roles.defense=1e12;}

function scenario(route=null){const f=authored();build(f,'circulation');build(f,'cortex',['eu_atlantic']);routes(f);command(f,'planetary-awakening-commit',{stageId:'senses',architecture:'central',sources:['af_north','as_south','eu_atlantic','na_us','sa_southern','oc_australia']});if(route)command(f,'planetary-awakening-corridor',{corridorId:route});f.s._attention=.5;return f;}
const component=f=>f.s.planetaryAwakening.stages.find(r=>r.id==='senses').components.find(c=>c.theaterId==='as_south');
const workFuel=f=>f.s.planetaryAwakening.pools.as_south.workFuelKg;
test('direct corridor buys actual paid construction throughput, protected trades speed for reduced observed damage',()=>{
 const baseline=scenario(),direct=scenario('monsoon-direct'),protectedRoute=scenario('monsoon-sheltered');
 for(const f of [baseline,direct,protectedRoute]){f.beforeFuel=workFuel(f);f.advance(10);assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);}
 close(component(direct).workKg,component(baseline).workKg*1.2);close(component(protectedRoute).workKg,component(baseline).workKg*.85);
 for(const f of [baseline,direct,protectedRoute])close(workFuel(f)-f.beforeFuel,component(f).workKg*.008);
 const losses=[baseline,direct,protectedRoute].map(f=>damage(f.s,'as_south',1e18,'observed-strike',{exposureFraction:.1}).lostKg);close(losses[1],losses[0]*1.25);close(losses[2],losses[0]*.5);
});
test('direct throughput is capped by shared work and cannot pay excess at the completion boundary',()=>{
 const baseline=scenario(),direct=scenario('monsoon-direct');for(const f of [baseline,direct]){f.s._work=100;f.advance(1);assert(component(f).workKg<=100);assert(proof(f.s,f.api).conserved);}close(component(direct).workKg,component(baseline).workKg);
 const f=scenario('monsoon-direct'),c=component(f),pool=f.s.planetaryAwakening.pools.as_south;c.workKg=c.livingKg*2-1;pool.workKg+=c.workKg;pool.workFuelKg+=c.workKg*.008;f.s.planetaryMetabolism.nodes.as_south.fuelSpentKg+=c.workKg*.008;const before=workFuel(f);f.advance(2,2);assert.equal(c.workKg,c.livingKg*2);close(workFuel(f)-before,.008);
});
test('legacy unfinished no-selection owner restores exactly and retains baseline future behavior; selected legacy gets no retrospective grant',()=>{
 const f=scenario(),before=structuredClone(f.s.planetaryAwakening);assert.equal(Object.hasOwn(before,'geography'),false);assert.deepEqual(restore(before,f.s,f.api),before);assert.equal(Object.hasOwn(f.s.planetaryAwakening,'geography'),false);f.advance(1);assert(component(f).workKg>0);assert.equal(Object.hasOwn(f.s.planetaryAwakening,'geography'),false);
 const d=scenario('monsoon-direct'),raw=structuredClone(d.s.planetaryAwakening);assert.deepEqual(restore(raw,d.s,d.api),raw);assert.equal(component(d).workKg,0);assert.match(planetaryGeographyPanel(planetaryGeographyView(d.s)),/120% baseline paid construction/);assert.match(planetaryGeographyPanel(planetaryGeographyView(f.s)),/Unselected: existing dynamic connectivity/);
 const edge=d.s.planetaryMetabolism.links.find(l=>[l.fromId,l.toId].includes('as_west')&&[l.fromId,l.toId].includes('as_south'));edge.enabled=false;d.advance(1);assert.equal(component(d).workKg,0);
});

test('direct passage finishes attention-limited construction earlier without bypassing biological age',()=>{
 const baseline=scenario(),direct=scenario('monsoon-direct'),protectedRoute=scenario('monsoon-sheltered');for(const f of [baseline,direct,protectedRoute])f.advance(310);
 assert.equal(component(direct).status,'mature');assert.equal(component(baseline).status,'developing');assert.equal(component(protectedRoute).status,'developing');
 const early=scenario('monsoon-direct');early.s._attention=1;early.advance(151);assert.equal(component(early).workKg,component(early).livingKg*2);assert.equal(component(early).status,'developing');
});
