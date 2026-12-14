/** Diagnostic paired scenario: immutable earned input plus recorded, paid public commands. No source grants. */
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {restoreGame,act,quotePlanetaryInvasion} from '../../src/engine.js';
const source=new URL('../../tests/fixtures/planetary-mind-v045/earned-geological-anchors-progress-v1',import.meta.url);
const rows=x=>Object.values(x||{});
export function describeActivity(s){
 const m=s.planetaryMetabolism,war=s.planetaryWar;
 const statuses=a=>Object.fromEntries([...new Set((a||[]).map(x=>x.status))].map(k=>[k,a.filter(x=>x.status===k).length]));
 return {elapsed:s.elapsed,background:{fieldBodies:rows(m?.nodes).length,standingHarvests:rows(m?.nodes).filter(x=>x.standingHarvest?.enabled).length,processingOrders:rows(m?.nodes).filter(x=>x.processingOrder).length,reclaimOrders:rows(m?.nodes).filter(x=>x.reclaimOrder?.status==='working').length,cognitionPlans:statuses(s.planetaryCognition?.plans),majorStages:(s.planetaryAwakening?.stages||[]).map(x=>({id:x.id,mode:x.mode,components:statuses(x.components)})),majorPools:rows(s.planetaryAwakening?.pools).length},operationStatuses:statuses(war?.assaults),knowledgeStatuses:statuses(war?.knowledge?.records),outcomeStatuses:statuses(s.planetaryCognition?.outcomePlans?.plans),reservedEscrows:(m?.reservations||[]).filter(x=>x.status==='reserved').length,activeSurges:rows(m?.nodes).filter(x=>x.physiology?.surge?.endsAt>s.elapsed).length,triagePolicies:rows(m?.nodes).filter(x=>x.physiology).map(x=>({theaterId:x.theaterId,policy:x.physiology.triage})),fieldBroods:rows(m?.nodes).reduce((n,x)=>n+x.broods.length,0),arteryBroods:(m?.links||[]).reduce((n,x)=>n+x.constructionBroods.length,0),shipments:statuses(m?.shipments)};
}
export function makeAuditPair(){
 const bytes=gunzipSync(Buffer.from(fs.readFileSync(new URL(source+'.json.gz.b64'),'utf8'),'base64')),manifest=JSON.parse(fs.readFileSync(new URL(source+'-manifest.json'),'utf8')),sha=createHash('sha256').update(bytes).digest('hex');assert.equal(sha,manifest.stateSha256);
 const baseline=restoreGame(JSON.parse(bytes)),active=restoreGame(JSON.parse(bytes));
 // Both branches share identical measurement controls. Baseline retains all earned ongoing work.
 for(const s of [baseline,active]){s.paused=false;s.speed=1;}
 const actions=[],before=describeActivity(active);
 function command(action,payload){const q=quotePlanetaryInvasion(active,action,payload);const entry={action,payload,quote:{ok:!!q?.ok,reason:q?.reason||null,costKg:q?.costKg??null,fuelKg:q?.fuelKg??null}};if(q?.ok)entry.result=act(active,action,payload);actions.push(entry);return !!entry.result?.ok;}
 const id='af_east_south',b=active.planetaryMetabolism.nodes[id];
 command('planetary-assault',{sourceTheaterId:id,targetTheaterId:id,operationMode:'physical-feint',assaultKg:1000000,defenseKg:200000,infiltrationKg:0,fuelKg:1000000,areaKm2:.1,serviceSeconds:600});
 command('planetary-knowledge-recon',{sourceTheaterId:'as_south',targetTheaterId:'as_south',question:'supply',depth:'deep',infiltrationKg:1000,fuelKg:100});
 command('planetary-outcome-start',{theaterId:id,targetTheaterId:'af_north',linkId:'planetary-artery-529',areaKm2:1,assaultKg:b.roles.assault*.01,infiltrationKg:0,defenseKg:b.roles.defense*.01,assaultFuelKg:b.fuelKg*.001,cargoKg:1000,harvestKg:10000,fuelBudgetKg:b.fuelKg*.01,deadlineSeconds:3600,confirm:true});
 command('planetary-metabolism-triage',{theaterId:id,policy:'coordination'});
 command('planetary-metabolism-grow',{theaterId:id,role:'defense',amountKg:1000000});
 command('planetary-metabolism-surge',{theaterId:id,target:'maturation',seconds:60,confirm:true});
 command('planetary-metabolism-repair',{theaterId:id,linkId:'planetary-artery-529',amountKg:1000000000});
 const l=active.planetaryMetabolism.links.find(x=>x.constructionBroods.length&&[x.fromId,x.toId].includes(id));
 if(l)command('planetary-metabolism-artery-development',{theaterId:id,linkId:l.id,mode:'protected'});
 assert.deepEqual(restoreGame(structuredClone(active)),active);
 return {baseline,active,actions,before,after:describeActivity(active),provenance:{kind:'earned snapshot plus diagnostic paid native actions',scenarioVersion:2,matchedBaselineNote:'Original eight-command workload; recon source/target changed from unsupported sa_southern to connected as_south on BOTH baseline and candidate. Original v047 helper preserved unchanged.',source:'earned-geological-anchors-progress-v1',stateSha256:sha,sourceElapsed:before.elapsed,grants:[],baseline:'Matched earned snapshot without additional commands; existing work retained',limits:'Surge expires after 60 native seconds; recon can finish; feint is capped at 600 service seconds. Count actual completion, never renew automatically.'}};
}
export function createAuditScenario({active=true}={}){const pair=makeAuditPair();return{state:active?pair.active:pair.baseline,provenance:pair.provenance,actions:active?pair.actions:[],activity:describeActivity(active?pair.active:pair.baseline)};}
export const countActive=describeActivity;

export function createActiveAuditScenario(){const p=makeAuditPair();p.baseline.paused=true;p.active.paused=true;return {...p,idle:p.baseline,commands:p.actions};}
export const activityCounts=describeActivity;
