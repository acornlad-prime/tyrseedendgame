/** v0.48 bounded UI orders on one unchanged earned geological checkpoint. */
import assert from 'node:assert/strict';
import {act,quotePlanetaryInvasion,restoreGame} from '../../src/engine.js';
import {readMindSnapshot,stateHash,MIND_OWNERS} from './planetary-mind-browser-checkpoint.mjs';
export const DEPTH_INPUT=Object.freeze({path:'tests/fixtures/planetary-mind-v045/earned-geological-anchors-progress-v1.json.gz.b64',manifestPath:'tests/fixtures/planetary-mind-v045/earned-geological-anchors-progress-v1-manifest.json',stateSha256:'a6034d5255ec599160d29fadfde1876e17768182ae3d422f7068790b50497ed7'});
export const DEPTH_OWNERS=[...MIND_OWNERS,'distributedBody','projects','microbialOrigin'];
export const DEPTH_ORDERS=[
 {name:'triage',snapshot:'geological',theaterId:'af_east_south',formId:'triage-af_east_south',action:'planetary-metabolism-triage',payload:{theaterId:'af_east_south',policy:'coordination'}},
 {name:'purpose-recon',snapshot:'geological',theaterId:'as_south',formId:'knowledge-recon-as_south',action:'planetary-knowledge-recon',payload:{sourceTheaterId:'as_south',targetTheaterId:'as_south',linkId:'',question:'supply',depth:'quick',infiltrationKg:1000,fuelKg:2}},
 {name:'original-reserve',snapshot:'geological',theaterId:'af_east_south',formId:'original-transition',action:'planetary-awakening-original',payload:{confirm:true,mode:'reserve',organId:'feeder'}},
 {name:'bounded-plan',snapshot:'geological',theaterId:'af_east_south',formId:'outcome-start-af_east_south',action:'planetary-outcome-start',payload:{theaterId:'af_east_south',confirm:true,recipeId:'secure-supply-feed',repairKg:0,securedAreaKm2:0,reconId:'',reconQuestion:'',targetTheaterId:'af_north',linkId:'planetary-artery-529',areaKm2:1,assaultKg:1000000,infiltrationKg:0,defenseKg:200000,assaultFuelKg:1000000,cargoKg:1000000,harvestKg:1000000,fuelBudgetKg:10000000,deadlineSeconds:1800}},
];
export async function loadDepthInput({root=process.cwd()}={}){return readMindSnapshot('geological',DEPTH_INPUT,{root});}
export async function preflightDepthOrders(options={}){
 const input=await loadDepthInput(options),original=stateHash(input.state),results=[];
 for(const o of DEPTH_ORDERS){const s=restoreGame(structuredClone(input.state)),q=quotePlanetaryInvasion(s,o.action,o.payload);assert.equal(q?.ok,true,`${o.name}: ${q?.reason||q?.message}`);assert.equal(act(s,o.action,o.payload)?.ok,true);assert.equal(s.elapsed,input.state.elapsed);assert.equal(s.paused,true);assert.deepEqual(restoreGame(structuredClone(s)),s);results.push({name:o.name,action:o.action,passed:true,afterSha256:stateHash(s)});}
 assert.equal(stateHash(input.state),original);return{passed:true,scope:'Four independent paused public-control branches, no native steps or campaign progress',input:input.provenance,orders:results};
}
export function validateDepthReport(r,{checkExecution,input}={}){
 assert.equal(r?.completed,true);assert.equal(r.campaignProgress,false);assert.equal(r.directSteps,0);assert.deepEqual(r.input,input.provenance);
 assert.deepEqual(r.orders.map(o=>o.name),DEPTH_ORDERS.map(o=>o.name));
 for(const [i,o]of r.orders.entries()){assert.equal(o.passed,true);assert.equal(o.reloadVerified,true);assert.equal(o.nativeCommandEquality,true);assert.equal(o.action,DEPTH_ORDERS[i].action);assert.deepEqual(o.payload,DEPTH_ORDERS[i].payload);assert.equal(o.quote.ok,true);assert.equal(o.elapsedUnchanged,true);assert.deepEqual(o.ownersVerified,DEPTH_OWNERS);assert.match(o.beforeSha256,/^[a-f0-9]{64}$/);assert.match(o.afterSha256,/^[a-f0-9]{64}$/);checkExecution(o.execution);}
 assert.equal(r.screenshot,'campaign-depth-1440.png');assert.match(r.screenshotSha256,/^[a-f0-9]{64}$/);assert.equal(r.width,1440);checkExecution(r.execution);
}
