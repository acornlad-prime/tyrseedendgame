/** Earned checkpoint plus explicit paid biological orders. No state/resource grants. */
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {restoreGame,act,quotePlanetaryInvasion} from '../../src/engine.js';
const source='tests/fixtures/planetary-mind-v045/earned-supported-half-billion-v1';
const hash=x=>createHash('sha256').update(x).digest('hex');
export function biologicalActivity(s){
 const nodes=Object.values(s.planetaryMetabolism?.nodes||{}),countStatus=xs=>Object.fromEntries([...new Set(xs.map(x=>x.status))].map(k=>[k,xs.filter(x=>x.status===k).length]));
 return {elapsed:s.elapsed,fronts:countStatus(nodes.map(n=>n.frontier).filter(Boolean)),fixedCohorts:nodes.reduce((a,n)=>a+(n.fixedAnatomy?.length||0),0),fixedMatureKg:nodes.reduce((a,n)=>a+(n.fixedAnatomy||[]).reduce((v,x)=>v+x.capitalKg,0),0),fixedDevelopingKg:nodes.reduce((a,n)=>a+(n.fixedAnatomy||[]).flatMap(x=>x.broods).reduce((v,x)=>v+x.capitalKg,0),0),perfusionInFlightKg:nodes.reduce((a,n)=>a+(n.frontier?.perfusion?.cohorts||[]).reduce((v,x)=>v+x.amountKg,0),0),perfusionSentKg:nodes.reduce((a,n)=>a+(n.frontier?.perfusion?.sentKg||0),0),perfusionDeliveredKg:nodes.reduce((a,n)=>a+(n.frontier?.perfusion?.deliveredKg||0),0),biologicalPassages:(s.planetaryMetabolism?.links||[]).filter(l=>l.passageId&&l.passageId!=='surface').map(l=>({id:l.id,passageId:l.passageId,matureKg:l.capitalKg,developingKg:l.constructionBroods.reduce((a,b)=>a+b.capitalKg,0)}))};
}
export function createBiologicalScenario(){
 const bytes=gunzipSync(Buffer.from(fs.readFileSync(new URL('../../'+source+'.json.gz.b64',import.meta.url),'utf8'),'base64')),manifest=JSON.parse(fs.readFileSync(new URL('../../'+source+'-manifest.json',import.meta.url),'utf8'));assert.equal(hash(bytes),manifest.stateSha256);
 const state=restoreGame(JSON.parse(bytes));state.paused=true;state.speed=1;const inputState=structuredClone(state),before=biologicalActivity(state),commands=[];
 const command=(action,payload)=>{const q=quotePlanetaryInvasion(state,action,payload);assert(q?.ok,`${action}: ${q?.reason}`);const result=act(state,action,payload);assert(result?.ok,`${action}: ${result?.reason}`);commands.push({action,payload,quote:q,result});};
 const id='sa_amazon',rear=state.planetaryMetabolism.nodes.sa_southern;
 command('planetary-frontier-start',{theaterId:id,form:'thin',goal:{kind:'watershed',id,amount:100000},sourceKgCap:1e12,tissueKgCap:1e11,fuelKgCap:1e10,reserveFloorKg:1e8,deadlineSeconds:1800,confirm:true});
 command('planetary-frontier-relocate',{theaterId:id,fromId:'sa_southern',path:['planetary-artery-6'],role:'assault',amountKg:Math.min(1e10,rear.roles.assault*.05),leaveKg:rear.roles.assault*.9,confirm:true});
 command('planetary-frontier-build',{theaterId:id,kind:'fold',targetKind:'theater',targetId:id,amountKg:10000000,confirm:true});
 command('planetary-metabolism-link',{fromId:'as_south',toId:'ocn_indian',passageId:'submerged',capitalKg:1000000000,confirm:true});
 assert.deepEqual(restoreGame(structuredClone(state)),state);
 return {state,inputState,commands,before,activity:biologicalActivity(state),provenance:{kind:'immutable earned checkpoint plus paid native biological orders',source,sourceSha256:hash(bytes),sourceElapsed:before.elapsed,grants:[],limits:'One supplied frontier, one fixed fold under development, one actual perfusion commitment and one submerged passage under development. Naturally finishing activity is not prolonged; not a maximum-concurrency or full-campaign claim.'}};
}
