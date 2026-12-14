/** Bounded earned native continuation: returned recon, not fabricated report fixtures. */
import assert from 'node:assert/strict';
import {act,step,restoreGame,quotePlanetaryInvasion} from '../../src/engine.js';
import {planetaryReturnedFinding} from '../../src/planetary-knowledge.js';
import {loadDepthInput,DEPTH_OWNERS} from './planetary-depth-browser-checkpoint.mjs';
import {stateHash} from './planetary-mind-browser-checkpoint.mjs';
export const CONNECTED_OWNERS=DEPTH_OWNERS;
export async function prepareConnectedFixture(){
 const input=await loadDepthInput(),s=restoreGame(structuredClone(input.state)),initialElapsed=s.elapsed;
 const payload={sourceTheaterId:'as_south',targetTheaterId:'as_south',question:'supply',depth:'quick',infiltrationKg:1000,fuelKg:100};
 const q=quotePlanetaryInvasion(s,'planetary-knowledge-recon',payload);assert(q?.ok,q?.reason);const result=act(s,'planetary-knowledge-recon',payload);assert(result?.ok,result?.reason);
 const journal=[{action:'planetary-knowledge-recon',payload,quote:q,result,elapsed:s.elapsed}];s.paused=false;s.speed=1;
 let steps=0,finding;
 while(!(finding=planetaryReturnedFinding(s,'as_south','supply'))&&s.elapsed-initialElapsed<60){const before=s.elapsed;step(s,.25);steps++;assert.equal(s.elapsed,before+.25,'Native continuation interrupted; do not force-resume');}
 assert(finding?.available&&!finding.stale,'Paid reconnaissance did not actually return a useful finding within60native seconds');s.paused=true;assert.deepEqual(restoreGame(structuredClone(s)),s);
 const raid={sourceTheaterId:'as_south',targetTheaterId:'as_south',linkId:'',operationMode:'extracting-raid',objective:'industry',assaultKg:10000000,infiltrationKg:0,defenseKg:1000000,fuelKg:5000000,areaKm2:.1,confirm:true,reconId:finding.id};
 const supply={theaterId:'as_south',confirm:true,recipeId:'supply-feed',linkId:'planetary-artery-727',targetTheaterId:'as_china',reconId:'',reconQuestion:'',repairKg:0,securedAreaKm2:0,areaKm2:0,assaultKg:0,infiltrationKg:0,defenseKg:0,assaultFuelKg:0,cargoKg:1,harvestKg:1,fuelBudgetKg:1e12,deadlineSeconds:1800};
 const orders=[{name:'returned-intel-raid',theaterId:'as_south',formId:'operational-extracting-raid-as_south',action:'planetary-assault',payload:raid},{name:'supply-feed-recipe',theaterId:'as_south',formId:'outcome-start-supply-feed-as_south',action:'planetary-outcome-start',payload:supply}];
 for(const o of orders){const branch=restoreGame(structuredClone(s)),quote=quotePlanetaryInvasion(branch,o.action,o.payload);assert(quote?.ok,`${o.name}: ${quote?.reason}`);const result=act(branch,o.action,o.payload);assert(result?.ok,result?.reason);assert.deepEqual(restoreGame(structuredClone(branch)),branch);o.quote=quote;o.expectedAfterSha256=stateHash(branch);}
 return {state:s,orders,finding,provenance:{input:input.provenance,initialElapsed,nativeSeconds:s.elapsed-initialElapsed,nativeMicrosteps:steps,stepSeconds:.25,journal,grants:[],controls:['unpause','speed1','pause'],derivedStateSha256:stateHash(s),scope:'One actually paid quick local reconnaissance returned via full native engine steps; existing background work retained. Browser commits are separate paused branches, not completed campaigns.'}};
}
export function validateConnectedReport(r,{build,provenance,orders,scriptSha256,helperSha256}={}){
 if(scriptSha256)assert.equal(r.scriptSha256,scriptSha256);if(helperSha256)assert.equal(r.helperSha256,helperSha256);if(orders)for(const [i,o]of orders.entries()){assert.equal(r.orders[i]?.action,o.action);assert.deepEqual(r.orders[i]?.payload,o.payload);assert.deepEqual(r.orders[i]?.quote,o.quote);assert.equal(r.orders[i]?.afterSha256,o.expectedAfterSha256);}
 assert.equal(r.kind,'planetary-connected-v048');assert.equal(r.passed,true);assert.equal(r.ciExecution,true);assert.equal(r.campaignAcceptance,false);assert.equal(r.fullOperationCompletion,false);assert.deepEqual(r.errors,[]);if(build)assert.deepEqual(r.build,build);if(provenance)assert.deepEqual(r.provenance,provenance);assert(r.provenance.nativeSeconds>0&&r.provenance.nativeSeconds<=60);assert.deepEqual(r.provenance.grants,[]);
 assert.deepEqual(r.orders.map(o=>o.name),['returned-intel-raid','supply-feed-recipe']);for(const o of r.orders){assert(o.passed&&o.nativeCommandEquality&&o.reloadVerified);assert.equal(o.width,1440);assert.match(o.screenshotSha256,/^[a-f0-9]{64}$/);assert.deepEqual(o.ownersVerified,CONNECTED_OWNERS);}for(const k of ['scriptSha256','helperSha256'])assert.match(r[k],/^[a-f0-9]{64}$/);return true;
}
