import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {createHash} from 'node:crypto';
import {getView} from '../src/engine.js';
import {planetaryParallelWorkPanel,planetaryInvasionPanel} from '../src/planetary-invasion-ui.js';
import {planetaryHuntAccount} from '../src/planetary-awakening-ui.js';
function earned(name){const p=new URL(`./fixtures/planetary-mind-v045/${name}`,import.meta.url),data=zlib.gunzipSync(Buffer.from(fs.readFileSync(new URL(p+'.json.gz.b64'),'utf8'),'base64')),m=JSON.parse(fs.readFileSync(new URL(p+'-manifest.json'),'utf8'));assert.equal(createHash('sha256').update(data).digest('hex'),m.stateSha256);assert.equal(m.kind,'earned-unassisted-continuation');return JSON.parse(data);}
test('earned geological work exposes committed-only conditional critical path without stepping or spending',()=>{
 const s=earned('earned-geological-anchors-progress-v1'),before=JSON.stringify(s),v=getView(s,{includePlanning:false}).planetaryInvasion,path=v.parallelWork.criticalPath;
 assert.equal(JSON.stringify(s),before);assert.ok(path.length>0);assert.ok(path.every(p=>p.seconds>0&&p.remainingRawKg>0&&p.minimumWorkFuelKg>0));assert.ok(path.every(p=>path[0].seconds>=p.seconds));
 const html=planetaryParallelWorkPanel(v);assert.match(html,/Current paid construction critical path/);assert.match(html,/not the time to finish Earth/);assert.match(html,/Only already-paid plants/);assert.match(html,/Future harvesting and deliveries are not counted/);assert.match(html,/Transport priority reduces growth allocation/);
 const finished=getView(earned('earned-geological-anchors-complete-v1'),{includePlanning:false}).planetaryInvasion;assert.equal(finished.parallelWork.criticalPath.length,0);
});
test('public productive-front blocker explains dependency and fills existing industry objective without hidden names',()=>{
 const s=earned('earned-geological-anchors-progress-v1'),v=getView(s,{includePlanning:false}).planetaryInvasion,t=v.theaters.find(t=>t.tissueKg>0);t.clearance={enabled:false,lastReason:'A productive national front survives again; new final-front clearance commitments pause.',startOffer:{payload:{},quote:{ok:false,reason:'Standing final-front clearance becomes available after national productive fronts collapse.'}}};t.namedSites.push({siteId:'secret',name:'Unseen secret factory',discovered:false,industry:1e9});
 const html=planetaryInvasionPanel(v,{selectedId:t.id});assert.match(html,/Known replenishment dependency/);assert.match(html,/Repeated formation pursuit does not itself destroy/);assert.match(html,/Inspect the existing industrial-supply objective/);assert.doesNotMatch(html,/Unseen secret factory/);
 t.clearance.startOffer.quote={ok:true};t.clearance.lastReason='Standing pursuit running';t.pursuitTargets=[{id:'observed',supplied:false}];const observed=planetaryInvasionPanel(v,{selectedId:t.id});assert.match(observed,/empty carried packs do not prove that base is gone/);assert.match(observed,/0 currently carry usable supply/);assert.doesNotMatch(observed,/Unseen secret factory/);
 t.pursuitTargets=[];assert.doesNotMatch(planetaryInvasionPanel(v,{selectedId:t.id}),/Known replenishment dependency/);
});
test('earned 900-second clearance boundary shows the visible supply dependency without revealing hidden stocks',()=>{
 const s=earned('earned-standing-clearance-v1'),before=JSON.stringify(s),v=getView(s,{includePlanning:false}).planetaryInvasion,t=v.theaters.find(t=>t.id==='af_central');assert.equal(s.elapsed,45042.5);assert.ok(t.pursuitTargets.length>0);assert.equal(t.pursuitTargets.filter(f=>f.supplied).length,0);
 const html=planetaryInvasionPanel(v,{selectedId:t.id});assert.match(html,/empty carried packs do not prove that base is gone/);assert.match(html,/Inspect the existing industrial-supply objective/);assert.equal(JSON.stringify(s),before);
});
test('authored hunt receipt distinguishes paid loans, losses, non-food cargo and no post-ending promise',()=>{
 const h={observed:true,completed:true,target:{lostMineralKg:27e8,lostWaterKg:135e7,lostCarbonKg:45e7},cargo:{mineralKg:33e8,waterKg:165e7,carbonKg:55e7},sorties:[{loans:[{initialKg:48e9,returnedKg:36e9,lostKg:12e9,initialFuelKg:144e8,spentFuelKg:4e9,returnedFuelKg:104e8}]}]},before=JSON.stringify(h),html=planetaryHuntAccount(h);
 assert.equal(JSON.stringify(h),before);assert.match(html,/Proof of reach, not profitable feeding/);assert.match(html,/Committed fuel is not the same as fuel burned/);assert.match(html,/Permanently scattered target matter/);assert.match(html,/None is edible biomass/);assert.match(html,/not simulated after this ending/);assert.match(html,/48 Mt/);assert.match(html,/12 Mt/);
 assert.equal(planetaryHuntAccount(null),'');const pending=planetaryHuntAccount({observed:true,completed:false,sorties:[],target:{},cargo:{}});assert.match(pending,/aims to test/);assert.match(pending,/has not yet proved/);assert.doesNotMatch(pending,/The demonstrated capability/);
});
