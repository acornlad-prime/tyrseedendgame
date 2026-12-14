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
test('gateway reservation no longer grants worker work bonuses or burns idle service fuel',()=>{
 const f=authored(),before=f.s.planetaryMetabolism.nodes.eu_central.reserveKg,p={gatewayId:'foundry',mode:'preserve'},q=quote(f.s,'planetary-awakening-gateway',p,f.api);assert(q.ok,q.reason);command(f,'planetary-awakening-gateway',p);close(before-f.s.planetaryMetabolism.nodes.eu_central.reserveKg,q.amountKg);assert.equal(planetaryGatewayWorkFactor(f.s,'eu_central'),1);
 const g=f.s.planetaryAwakening.geography.gateways.foundry;f.advance(10);close(g.spentKg,0);assert(validPlanetaryGeography(f.s,f.s.planetaryAwakening.geography));assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
 f.s.sites[0].population=0;assert.equal(planetaryGatewayWorkFactor(f.s,'eu_central'),1);f.s.sites[0].population=1000;f.s.planetaryMetabolism.nodes.eu_central.roles.defense=0;assert.equal(planetaryGatewayWorkFactor(f.s,'eu_central'),1);f.s.planetaryMetabolism.nodes.eu_central.roles.defense=10000;f.s.sites[0].industry=0;assert.equal(planetaryGatewayWorkFactor(f.s,'eu_central'),1);f.s.sites[0].industry=1;f.s.planetaryTheaters.namedSites.foundry.controlled=false;assert.equal(planetaryGatewayWorkFactor(f.s,'eu_central'),1);
});
test('replacement requires exact paid tissue, native work and biological time before removing workforce dependency',()=>{
 const f=authored();command(f,'planetary-awakening-gateway',{gatewayId:'foundry',mode:'preserve'});const before=f.s.planetaryMetabolism.nodes.eu_central.reserveKg;command(f,'planetary-awakening-gateway',{gatewayId:'foundry',mode:'replace'});close(before-f.s.planetaryMetabolism.nodes.eu_central.reserveKg,101200);assert.equal(quote(f.s,'planetary-awakening-gateway',{gatewayId:'foundry',mode:'replacement'},f.api).ok,false);
 f.s._work=0;f.advance(301);assert.equal(planetaryGatewayService(f.s,'foundry').mature,false);f.s._work=1e16;f.advance(300);assert.equal(planetaryGatewayService(f.s,'foundry').mature,true);command(f,'planetary-awakening-gateway',{gatewayId:'foundry',mode:'replacement'});const g=f.s.planetaryAwakening.geography.gateways.foundry;f.s.sites[0].population=0;assert.equal(planetaryGatewayWorkFactor(f.s,'eu_central'),1);close(g.workKg,200000);close(g.workFuelKg,1600);assert(validPlanetaryGeography(f.s,f.s.planetaryAwakening.geography));
 const corrupted=structuredClone(f.s.planetaryAwakening.geography);corrupted.gateways.foundry.replacementKg+=1;assert.equal(validPlanetaryGeography(f.s,corrupted),false);
});
test('chosen paid corridor governs actual organ work; severing it does not silently choose an intact bypass',()=>{
 const f=authored();build(f,'circulation');build(f,'cortex',['eu_atlantic']);build(f,'senses',['af_north','as_south','eu_atlantic','na_us','sa_southern','oc_australia']);routes(f);const target=()=>proof(f.s,f.api).stages.find(r=>r.id==='senses').components.find(c=>c.theaterId==='as_south');const baseline=target().operating.factor;
 command(f,'planetary-awakening-corridor',{corridorId:'monsoon-direct'});close(target().operating.factor,baseline);const direct=f.s.planetaryMetabolism.links.find(l=>[l.fromId,l.toId].includes('as_west')&&[l.fromId,l.toId].includes('as_south'));direct.enabled=false;assert.equal(target().operating.factor,0);assert.match(target().operating.reason,/chosen geographic corridor/);
 assert(planetaryCorridorStatus(f.s,PLANETARY_ORGAN_CORRIDORS.find(r=>r.id==='monsoon-sheltered')).operational);command(f,'planetary-awakening-corridor',{corridorId:'monsoon-sheltered'});close(target().operating.factor,baseline*.85);assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);f.s.planetaryMetabolism.nodes.ocn_indian.roles.defense=0;assert.equal(target().operating.factor,0);
});
test('protected major growth pays local fuel, waits for sheath and preserves loss ledgers under actual damage',()=>{
 const f=authored();command(f,'planetary-awakening-commit',{stageId:'circulation'});const stage=f.s.planetaryAwakening.stages[0],c=stage.components[0],pool=f.s.planetaryAwakening.pools[c.theaterId],before=pool.fuelKg;
 command(f,'planetary-awakening-development',{stageId:'circulation',mode:'protected'});close(before-pool.fuelKg,c.livingKg*.002);const copy=structuredClone(f.s);const a=damage(f.s,c.theaterId,1e15,'observed-test',{exposureFraction:.1});close(a.lostKg,copy.planetaryAwakening.stages[0].components[0].livingKg*.1);assert(proof(f.s,f.api).conserved);
 f.advance(31);const mass=c.livingKg;const b=damage(f.s,c.theaterId,1e15,'observed-test-2',{exposureFraction:.1});close(b.lostKg,mass*.05);assert(proof(f.s,f.api).conserved);assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
 const slower=authored();command(slower,'planetary-awakening-commit',{stageId:'circulation'});command(slower,'planetary-awakening-development',{stageId:'circulation',mode:'protected'});slower.advance(181);assert.equal(proof(slower.s,slower.api).stages[0].complete,false);
});
test('original transition delegates exact guarded native order and preserves identity without inventing planetary material',()=>{
 const f=authored();f.s.microbialOrigin={siteId:'foundry'};f.s.sites[0].owned=true;f.s.sites[0].organs={feeder:1};let calls=0;f.api.quoteOriginalBodyOrder=(s,p)=>({ok:true,siteId:'foundry',cost:7,duration:15});f.api.actOriginalBodyOrder=(s,p)=>{calls++;return {ok:true,projectId:'native-real-project'};};const before=JSON.stringify(f.s.sites);command(f,'planetary-awakening-original',{mode:'reclaim',organId:'feeder'});assert.equal(calls,1);assert.equal(JSON.stringify(f.s.sites),before);assert.equal(f.s.planetaryAwakening.geography.receipts.length,0);assert(validPlanetaryGeography(f.s,f.s.planetaryAwakening.geography));const ui=planetaryGeographyPanel(planetaryGeographyView(f.s));assert.match(ui,/Sleeping one organ does not conceal the whole body/);assert.match(ui,/native safety guards/);
});

test('last partial gateway work clamps after time scaling and round-trips after a two-second native tick',()=>{
 const f=authored();command(f,'planetary-awakening-gateway',{gatewayId:'foundry',mode:'preserve'});command(f,'planetary-awakening-gateway',{gatewayId:'foundry',mode:'replace'});
 const g=f.s.planetaryAwakening.geography.gateways.foundry;g.workKg=199999;g.workFuelKg=g.workKg*.008;f.s.planetaryMetabolism.nodes.eu_central.fuelSpentKg=g.workFuelKg;
 const before=g.workFuelKg;f.advance(2,2);assert.equal(g.workKg,200000);close(g.workFuelKg-before,.008);assert(validPlanetaryGeography(f.s,f.s.planetaryAwakening.geography));assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
});
test('restore rejects orphan exported receipts and array-shaped gateway or corridor records',()=>{
 const f=authored();command(f,'planetary-awakening-gateway',{gatewayId:'foundry',mode:'preserve'});const original=f.s.planetaryAwakening.geography;
 const orphan=structuredClone(original);delete orphan.gateways.foundry;assert.equal(validPlanetaryGeography(f.s,orphan),false);
 for(const key of ['gateways','corridors']){const malformed=structuredClone(original);malformed[key]=[];assert.equal(validPlanetaryGeography(f.s,malformed),false);}
 assert(validPlanetaryGeography(f.s,original));assert.deepEqual(restore(f.s.planetaryAwakening,f.s,f.api),f.s.planetaryAwakening);
});
