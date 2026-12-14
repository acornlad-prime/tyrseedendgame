#!/usr/bin/env node
/** Bounded earned continuation: explicit protected household capture, then food.
 * No checkpoint grant, direct census edit, research bypass or ending reset.
 * Prepared runner only; the campaign lead chooses and executes the earned input.
 * timeout --signal=TERM --kill-after=30s 330s node scripts/planetary-household-aftermath-probe.mjs \
 *   --start=artifacts/planetary-invasion-v044/earned-artery-crossing-02/final.json \
 *   --output=<new-output-directory> --policy=devour-protected-households-through-native-custody \
 *   --seconds=900 --wall=300
 * Runtime mutations are only public act() and exact native step(.25).
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {act, step, getView, restoreGame, quotePlanetaryInvasion} from '../src/engine.js';
import {PLANETARY_METABOLISM as M} from '../src/planetary-metabolism-content.js';
import {sourceManifest, sha256} from './reactive-opening-playthrough.mjs';

const POLICY='devour-protected-households-through-native-custody';
const MAX_PEOPLE=32, MAX_SITES=16, DEFENSE_KG=1250, FUEL_KG=1000;
const sum=xs=>xs.reduce((a,b)=>a+b,0),clone=x=>structuredClone(x);
const decode=(file,bytes)=>file.endsWith('.gz.b64')?gunzipSync(Buffer.from(bytes.toString().trim(),'base64')):bytes;
const readJSON=file=>JSON.parse(fs.readFileSync(file));
const independentMembers=h=>['elder','younger'].filter(m=>!(h?.unifications||[]).some(u=>u.members.includes(m))&&!(h?.planetaryCapture?.memberIds||[]).includes(m));
const independent=h=>['home','divided'].includes(h.status)&&!h.cohortId&&!h.journey;
function readParent(start,raw){
 const summaryPath=path.join(path.dirname(start),'summary.json'),manifestPath=start.replace(/\.json(?:\.gz\.b64)?$/,'-manifest.json');
 const evidencePath=fs.existsSync(manifestPath)?manifestPath:summaryPath;
 assert(fs.existsSync(evidencePath),'Earned parent summary or immutable checkpoint manifest is required.');
 const evidence=readJSON(evidencePath);
 for(const key of ['resourceGrants','bodyGrants','authorityGrants'])assert(Array.isArray(evidence[key])&&evidence[key].length===0,`Parent must explicitly declare empty ${key}.`);
 assert.equal(evidence.endingCleared,false,'Ending-cleared checkpoints are not earned continuations.');
 if(evidence.assistance!==undefined)assert.deepEqual(evidence.assistance,[],'Parent assistance must be explicitly empty.');
 assert(!/(?:^|[^a-z])(?:assisted|authored|fixture-author)(?:$|[^a-z])/i.test(evidence.kind||''),'Parent must not be an authored or assisted checkpoint.');
 if(evidence.finalSha256)assert.equal(evidence.finalSha256,sha256(raw),'Parent final checkpoint hash differs.');
 if(evidence.finalNativeSeconds!==undefined)assert.equal(evidence.finalNativeSeconds,JSON.parse(raw).elapsed,'Parent native elapsed time differs.');
 if(evidence.sha256&&evidencePath===manifestPath)assert.equal(evidence.sha256,sha256(raw),'Immutable checkpoint manifest hash differs.');
 if(evidence.stage==='household-aftermath')assert.equal(evidence.policy,POLICY,'A resume cannot change the recorded identity policy.');
 return {evidence,parent:{path:start,sha256:sha256(raw),evidencePath,evidenceSha256:sha256(fs.readFileSync(evidencePath)),declaredKind:evidence.kind||'recorded unassisted continuation',parentSource:evidence.start||evidence.source||null,parentSourceSha256:evidence.sourceSha256||null,parentSourceFingerprint:evidence.sourceFingerprint||null,finalHashVerified:!!evidence.finalSha256||!!(evidence.sha256&&evidencePath===manifestPath),limitation:evidence.finalSha256||evidence.sha256?null:'Legacy parent records no final hash. Empty grant declarations and native time are checked; this exact input and its evidence are hashed. Earlier ancestry is not re-executed.'}};
}


export function runHouseholdAftermathProbe(options={}){
 const {start,output}=options;
 assert(start&&output,'Pass explicit --start and new --output paths.');
 assert.equal(options.policy,POLICY,`Pass --policy=${POLICY} explicitly; no identity policy is inferred.`);
 const seconds=Number(options.seconds??900),wallSeconds=Number(options.wall??180),reviewSeconds=5;
 assert(Number.isFinite(seconds)&&seconds>0&&seconds<=3600,'Native budget must be 0 < seconds <= 3600.');
 assert(Number.isFinite(wallSeconds)&&wallSeconds>0&&wallSeconds<=300,'Wall budget must be 0 < wall <= 300.');
 assert(!fs.existsSync(output),'Use a new immutable output directory.');
 const sourceBytes=fs.readFileSync(start),raw=decode(start,sourceBytes),{evidence,parent}=readParent(start,raw);
 const sourceFiles=sourceManifest(),sourceFingerprint=sha256(JSON.stringify(sourceFiles)),runnerSha256=sha256(fs.readFileSync(fileURLToPath(import.meta.url)));
 const s=restoreGame(JSON.parse(raw)),started=s.elapsed,wall=Date.now(),cpu=process.cpuUsage();
 assert.equal(s.ending,null,'Never clear, replace or repurpose a terminal ending.');assert(s.planetaryInvasion,'An already earned planetary invasion is required.');
 fs.mkdirSync(output,{recursive:true});
 const write=(name,value)=>fs.writeFileSync(path.join(output,name),typeof value==='string'?value:JSON.stringify(value,null,2));
 const journal=(kind,data)=>fs.appendFileSync(path.join(output,'journal.jsonl'),JSON.stringify({kind,at:s.elapsed,...data})+'\n');
 const commands=[],observations=[],rejectedQuotes=[],failures=[],checkpoints=[];
 const policyState=evidence.stage==='household-aftermath'?clone(evidence.householdPolicyState):{targets:[],issuedRoundups:[],processingCommands:[],completed:[],initialPersonInputKg:s.planetaryMetabolism.totals.personInputKg};
 assert(policyState&&['targets','issuedRoundups','processingCommands','completed'].every(k=>Array.isArray(policyState[k])),'Resume policy state is missing or belongs to an obsolete policy.');
 policyState.returnedOperations??=[];assert(Array.isArray(policyState.returnedOperations),'Recorded native return receipts are malformed.');
 let reason='native budget reached; unfinished checkpoint preserved',complete=false,interrupted=null,nextReview=s.elapsed,lastProof=null,lastProgress=null,lastProgressAt=s.elapsed;
 const provenance={kind:'earned-unassisted-continuation',stage:'household-aftermath',policy:POLICY,parent,nativeStepSeconds:.25,resourceGrants:[],bodyGrants:[],authorityGrants:[],endingCleared:false,sourceFiles,sourceFingerprint,runnerSha256,gitCommit:execFileSync('git',['rev-parse','HEAD']).toString().trim(),randomness:'Native engine randomness is not overridden.',budgets:{seconds,wallSeconds,reviewSeconds,maxHouseholdPeople:MAX_PEOPLE,maxSites:MAX_SITES,exclusiveCaptureDefenseKg:DEFENSE_KG,captureFuelKg:FUEL_KG},scope:'Only explicitly selected independent native Earth household members at already conquered sites. Ordinary residents, other protected owners and existing cohorts remain at their recorded baseline; the native standing harvest is stopped before advancement. Existing arrived supplied garrisons are required. Paid explicit roundup owns travel and whole selected capture; native metabolism owns processing capacity, fuel, consumption and food. Earlier losses and prior unified identity receipts remain history, never new deaths or duplicated food.'};
 write('provenance.json',provenance);
 function checkpoint(name){const bytes=JSON.stringify(s);write(`${name}.json`,bytes);const entry={name,sha256:sha256(bytes),at:s.elapsed};checkpoints.push(entry);write('checkpoints.json',checkpoints);return entry;}
 function command(action,p={},why='',quote=null){const result=act(s,action,p),entry={at:s.elapsed,action,p,why,quote,result};commands.push(entry);journal('command',entry);assert(result?.ok,`${action}: ${result?.reason||result?.message||'native command failed'}`);return result;}
 function quoted(action,p,why){const q=quotePlanetaryInvasion(s,action,p);if(!q?.ok){rejectedQuotes.push({at:s.elapsed,action,p,quote:q});journal('rejected-quote',{action,p,quote:q});throw Error(`${action}: ${q?.reason||q?.message||'quote unavailable'}`);}return {result:command(action,p,why,q),quote:q};}
 const proof=()=>getView(s,{includePlanning:false}).planetaryInvasion.proof;
 const site=id=>s.sites.find(t=>t.id===id),household=id=>(s.evolutionSociety?.households||[]).find(h=>h.id===id),owner=id=>s.planetaryTheaters.namedSites[id];
 const currentOwners=p=>p.remainder.otherLivingOwners.rows.filter(r=>r.owner==='evolutionSociety.households'&&r.outcome==='protected-independent-household');
 function history(p){return {at:s.elapsed,households:(s.evolutionSociety?.households||[]).map(h=>({nativeRecord:clone(h),nativeOwner:clone(currentOwners(p).find(o=>o.id===h.id)||null),site:site(h.siteId)?{id:h.siteId,name:site(h.siteId).name,act:site(h.siteId).act,population:site(h.siteId).population,ruined:site(h.siteId).ruined,health:site(h.siteId).health}:null,matchingLifeReceipts:clone((s.lifeAccount?.receipts||[]).filter(r=>r.siteId===h.siteId&&r.at>=h.formedAt)),geographicSourceRanges:clone((s.lifeAccount?.sourceRanges||[]).filter(r=>r.sourceSystem==='planetary-named'&&r.siteId===h.siteId))})),statement:'Historical lost labels are not new deaths or attributed food. Captured household identities are a subset of the one geographic captive pool; consumed identities retain history, not independent speakers. Geography follows native Earth classification, not a site identifier.'};}
 function plan(p){
  const owners=currentOwners(p).filter(r=>r.classification==='unresolved-earth');
  if(!policyState.targets.length)for(const row of owners){const h=household(row.id),named=p.remainder.named.sites.find(r=>r.siteId===row.location.siteId);assert(h&&named&&independent(h),`${row.id}: unsupported native location or identity status.`);let t=policyState.targets.find(t=>t.siteId===named.siteId);if(!t){const o=owner(named.siteId);t={siteId:named.siteId,theaterId:named.theaterId,name:named.name,people:0,households:[],baseline:{consumed:o.consumed,killed:o.killed,evacuated:o.evacuated,captureTotal:o.captureTotal}};policyState.targets.push(t);}const members=independentMembers(h);assert.equal(row.count,members.length,'Protected owner and exact membership differ.');t.people+=members.length;t.households.push({id:h.id,members,formedAt:h.formedAt,unifications:clone(h.unifications||[])});}
  assert(policyState.targets.length<=MAX_SITES&&sum(policyState.targets.map(t=>t.people))<=MAX_PEOPLE,'The household-only scope exceeds this bounded runner.');
  if(policyState.censusBaselineVersion!==1){
   assert(policyState.issuedRoundups.length===0&&policyState.processingCommands.length===0&&policyState.completed.length===0,'A partially executed legacy household policy lacks an auditable unselected census baseline; do not reconstruct it.');
   for(const t of policyState.targets){const physical=site(t.siteId),r=owner(t.siteId),named=p.remainder.named.sites.find(n=>n.siteId===t.siteId);assert(physical&&r&&named,`${t.siteId}: native census owner is missing.`);assert.equal(r.consumed,t.baseline.consumed);assert.equal(r.captureTotal,t.baseline.captureTotal);assert(physical.population>=t.people,'Selected household members exceed the actual named census.');Object.assign(t.baseline,{population:physical.population,captured:r.captured,displaced:r.displaced,availablePopulation:named.availablePopulation,protectedPopulation:named.protectedPopulation,cohorts:(s.settlements?.cohorts||[]).filter(c=>c.location==='site'&&c.siteId===t.siteId&&c.count>0).map(c=>({id:c.id,siteId:c.siteId,location:c.location,count:c.count}))});}
   policyState.initialIndependentEarthAndTransitPeople=p.remainder.totals.independentEarthAndTransitPeople;policyState.unselectedIndependentEarthAndTransitPeople=p.remainder.totals.independentEarthAndTransitPeople-sum(policyState.targets.map(t=>t.people));assert(policyState.unselectedIndependentEarthAndTransitPeople>=0);policyState.censusBaselineVersion=1;
  }
 }
 function captureOperation(issued){
  const op=s.planetaryWar.assaults.find(o=>o.id===issued.operationId),h=household(issued.householdId),capture=h?.planetaryCapture;
  if(op){assert(op.householdId===issued.householdId&&op.strongholdSiteId===issued.siteId,'Exact native capture operation differs.');assert.deepEqual(op.memberIds,issued.memberIds);assert(!['withdrawn','defeated'].includes(op.status),`${op.id}: native capture ended ${op.status}: ${op.reason||''}`);if(op.status!=='won')return op;}
  // Transient closed operations may be compacted. Preserve their observed native
  // return evidence, never substitute disappearance for a successful return.
  assert(h?.status==='consumed'&&capture?.siteId===issued.siteId&&capture.theaterId===issued.quote.targetTheaterId&&capture.dispositions.length===issued.memberIds.length,'An archived capture lacks its exact completed native identity outcome.');assert.deepEqual(capture.memberIds,issued.memberIds);
  let receipt=policyState.returnedOperations.find(r=>r.operationId===issued.operationId);
  if(!receipt){const escrow=s.planetaryMetabolism.reservations.find(r=>r.operationId===issued.operationId),won=s.planetaryWar.events.find(e=>e.operationId===issued.operationId&&e.kind==='swarm-won');assert(escrow?.status==='settled'&&escrow.settledTheaterId===issued.quote.targetTheaterId&&Number.isFinite(escrow.endedAt)&&(op?.status==='won'||won&&won.at===escrow.endedAt),'Exact capture operation is absent without proven native victory and paid guard settlement.');assert.equal(escrow.startedAt,issued.at);assert.equal(escrow.initialKg,issued.quote.assaultKg+issued.quote.infiltrationKg+issued.quote.defenseKg+issued.quote.fuelKg);receipt={operationId:issued.operationId,householdId:issued.householdId,siteId:issued.siteId,memberIds:clone(issued.memberIds),observedAt:s.elapsed,operation:clone(op||null),wonEvent:clone(won||null),settlement:clone(escrow),capture:clone(capture)};policyState.returnedOperations.push(receipt);journal('native-capture-return-receipt',receipt);}
  assert.equal(receipt.householdId,issued.householdId);assert.equal(receipt.siteId,issued.siteId);assert.deepEqual(receipt.memberIds,issued.memberIds);assert.deepEqual(receipt.capture,capture,'Completed native identity evidence changed after its recorded guard return.');assert.equal(receipt.settlement.operationId,issued.operationId);assert.equal(receipt.settlement.status,'settled');assert(receipt.operation?.status==='won'||receipt.wonEvent?.kind==='swarm-won','Return evidence contains no native victorious outcome.');
  return op||{id:issued.operationId,status:'won',archived:true,endedAt:receipt.settlement.endedAt,reason:'Closed operation compacted; exact native identity, victory and paid guard settlement remain audited.',returnReceipt:receipt};
 }
 function reconcile(){
  let totalConsumed=0;
  for(const t of policyState.targets){const physical=site(t.siteId),r=owner(t.siteId);assert(physical&&r&&r.controlled&&physical.owned&&physical.discovered&&!physical.ruined&&physical.health>0,`${t.siteId}: actual living named control was lost.`);let resident=0,captured=0,consumed=0,captureCount=0;
   for(const expected of t.households){const h=household(expected.id);assert(h&&h.siteId===t.siteId&&h.formedAt===expected.formedAt,`${expected.id}: original household identity changed.`);assert.deepEqual(h.unifications||[],expected.unifications,`${expected.id}: prior unified identity history changed.`);
    const c=h.planetaryCapture;if(!c){assert(independent(h),`${expected.id}: independently living identity disappeared without explicit custody.`);assert.deepEqual(independentMembers(h),expected.members,`${expected.id}: remaining independent membership changed.`);resident+=expected.members.length;continue;}
    assert.deepEqual(c.memberIds,expected.members,`${expected.id}: capture included a different identity.`);assert.equal(c.siteId,t.siteId);assert.equal(c.theaterId,t.theaterId);assert.equal(c.captureEnd-c.captureStart,expected.members.length);assert(policyState.issuedRoundups.some(a=>a.householdId===h.id),`${expected.id}: unproven pre-existing custody is not adopted.`);
    assert(c.dispositions.every(d=>d.kind==='consume'),`${expected.id}: a non-consumption custody outcome occurred; do not call it food.`);captureCount+=c.memberIds.length;consumed+=c.dispositions.length;captured+=c.memberIds.length-c.dispositions.length;assert.equal(h.status,c.dispositions.length===c.memberIds.length?'consumed':'captured');
    for(const d of c.dispositions){const range=s.lifeAccount.sourceRanges.find(e=>e.sourceSystem==='planetary-named'&&e.sourceId===`${t.siteId}.consume`);assert(range&&range.outcome==='consumed'&&range.people>=d.sourceCursor&&d.at>=range.firstAt&&d.at<=range.lastAt,`${h.id}: exact native consumption source evidence is missing.`);}
    if(c.dispositions.length===c.memberIds.length&&!policyState.completed.some(a=>a.householdId===h.id)){const completed={householdId:h.id,siteId:t.siteId,people:c.memberIds.length,at:s.elapsed,capture:clone(c)};policyState.completed.push(completed);journal('exact-household-consumption',completed);checkpoint(`consumed-${h.id}`);}
   }
   assert.equal(physical.population,t.baseline.population-t.people+resident,`${t.siteId}: unselected residents changed or selected identities were debited twice.`);assert.equal(r.captured,t.baseline.captured+captured,`${t.siteId}: geographic custody differs from baseline plus selected exact members.`);assert.equal(r.displaced,t.baseline.displaced,`${t.siteId}: unselected displacement changed.`);assert.equal(r.captureTotal-t.baseline.captureTotal,captureCount,`${t.siteId}: an unplanned capture occurred.`);assert.equal(r.consumed-t.baseline.consumed,consumed,`${t.siteId}: native consumption differs from exact identities.`);assert.equal(r.killed,t.baseline.killed,`${t.siteId}: non-food deaths changed.`);assert.equal(r.evacuated,t.baseline.evacuated,`${t.siteId}: an unplanned evacuation occurred.`);totalConsumed+=consumed;
  }
  assert.equal(s.planetaryMetabolism.totals.personInputKg-policyState.initialPersonInputKg,totalConsumed*45,'Real planetary person-input material does not match the exact consumed household identities.');
  for(const issued of policyState.issuedRoundups)captureOperation(issued);
  return totalConsumed;
 }
 function exactPublicScope(p){
  const planned=new Set(policyState.targets.flatMap(t=>t.households.map(h=>h.id)));assert(currentOwners(p).every(r=>planned.has(r.id)&&r.classification==='unresolved-earth'),'An unplanned independent household owner remains.');
  const consumed=reconcile();assert.equal(p.remainder.totals.independentEarthAndTransitPeople,policyState.initialIndependentEarthAndTransitPeople-consumed,'A separate living population changed during the household-only continuation.');
  for(const t of policyState.targets){const named=p.remainder.named.sites.find(r=>r.siteId===t.siteId);assert(named&&named.controlled&&named.theaterId===t.theaterId,`${t.siteId}: actual named theater differs.`);assert.equal(named.availablePopulation,t.baseline.availablePopulation,`${t.siteId}: unselected ordinary residents changed.`);const resident=sum(t.households.map(e=>{const h=household(e.id);return independent(h)?independentMembers(h).length:0;}));assert.equal(named.protectedPopulation,t.baseline.protectedPopulation-t.people+resident,`${t.siteId}: another protected native source changed.`);assert.deepEqual((s.settlements?.cohorts||[]).filter(c=>c.location==='site'&&c.siteId===t.siteId&&c.count>0).map(c=>({id:c.id,siteId:c.siteId,location:c.location,count:c.count})),t.baseline.cohorts,`${t.siteId}: an unselected passenger cohort changed.`);}
 }
 function observe(){const p=proof();assert(p.body.conserved,'Actual planetary material ledger does not reconcile.');exactPublicScope(p);lastProof=p;const row={at:s.elapsed,conserved:p.body.conserved,independentEarthAndTransitPeople:p.remainder.totals.independentEarthAndTransitPeople,bodyPersonInputKg:p.body.personInputKg,selectedMaintenance:selectedMaintenancePlan(p),targets:policyState.targets.map(t=>({siteId:t.siteId,population:site(t.siteId).population,captured:owner(t.siteId).captured,consumed:owner(t.siteId).consumed,households:t.households.map(e=>({id:e.id,status:household(e.id).status,capture:clone(household(e.id).planetaryCapture||null)})),operations:policyState.issuedRoundups.filter(a=>a.siteId===t.siteId).map(a=>{const o=captureOperation(a);return {id:o.id,status:o.status,archived:!!o.archived,travelProgressSeconds:o.travelProgressSeconds,captureCredit:o.captureCredit,capturedPeople:o.capturedPeople,returnSeconds:o.returnSeconds,reason:o.reason};}),processing:clone(s.planetaryMetabolism.nodes[t.theaterId].processingOrder)})),populationOutcomes:p.populationOutcomes};observations.push(row);journal('observation',row);const progress=JSON.stringify(row.targets);if(progress!==lastProgress){lastProgress=progress;lastProgressAt=s.elapsed;}return p;}
 function selectedMaintenancePlan(p){const requirements=new Map();
  for(const t of policyState.targets)for(const expected of t.households){const issued=policyState.issuedRoundups.find(a=>a.householdId===expected.id),op=issued?captureOperation(issued):null;if(op?.status==='won')continue;const b=p.body.nodes.find(n=>n.theaterId===t.theaterId);assert(b,`${t.siteId}: selected capture lacks an actual maintenance body.`);const live=s.planetaryMetabolism.nodes[t.theaterId],capture=household(expected.id).planetaryCapture,people=capture?capture.memberIds.length-capture.dispositions.length:expected.members.length;
   let remainingSeconds=60,captureFuelKg=0;
   if(op){const travel=op.route?.travelSeconds||issued.quote.route?.travelSeconds||0;remainingSeconds=op.status==='returning'?Math.max(0,op.returnSeconds-op.travelProgressSeconds):op.status==='custody'?travel+reviewSeconds:Math.max(0,travel-op.travelProgressSeconds)+(issued.quote.captureSeconds||reviewSeconds)+travel;}
   else{captureFuelKg=FUEL_KG;const q=quotePlanetaryInvasion(s,'planetary-roundup',{theaterId:t.theaterId,siteId:t.siteId,householdId:expected.id,memberIds:expected.members,defenseKg:DEFENSE_KG,fuelKg:FUEL_KG});if(q.ok)remainingSeconds=q.duration+(q.route?.travelSeconds||0);}
   const horizonSeconds=Math.max(180,remainingSeconds+120),routeUpkeepKgPerSecond=sum(s.planetaryMetabolism.links.filter(l=>l.enabled&&(l.fromId===t.theaterId||l.toId===t.theaterId)).map(l=>l.capitalKg*M.linkUpkeepFuelPerKgSecond)),upkeepKgPerSecond=b.upkeepFuelKgPerSecond+routeUpkeepKgPerSecond,workFuelKg=people*M.personRawKg*M.processingFuelKgPerRawKg,requiredFuelKg=upkeepKgPerSecond*horizonSeconds+workFuelKg+captureFuelKg,previous=requirements.get(t.theaterId);
   if(!previous||requiredFuelKg>previous.requiredFuelKg)requirements.set(t.theaterId,{theaterId:t.theaterId,siteId:t.siteId,householdId:expected.id,horizonSeconds,upkeepKgPerSecond,workFuelKg,captureFuelKg,requiredFuelKg,currentFuelKg:live.fuelKg,availableReserveKg:live.reserveKg,amountKg:Math.max(0,requiredFuelKg-live.fuelKg)});
  }return [...requirements.values()];
 }
 function maintainSelectedPolicy(p){for(const need of selectedMaintenancePlan(p)){if(need.amountKg<=need.upkeepKgPerSecond*reviewSeconds*3)continue;const payload={theaterId:need.theaterId,amountKg:need.amountKg},q=quotePlanetaryInvasion(s,'planetary-metabolism-refuel',payload);if(!q.ok){const blocker={action:'planetary-metabolism-refuel',payload,quote:q,...need,reserveShortfallKg:Math.max(0,need.amountKg-need.availableReserveKg),requiredRecovery:'Deliver actual reserve or recover real local tissue before resuming this same checkpoint; no unrelated harvest or population outcome was selected.'};write('maintenance-blocker.json',blocker);journal('selected-policy-maintenance-blocker',blocker);throw Error(`${need.theaterId}: selected household maintenance needs ${need.amountKg} kg paid reserve for ${need.horizonSeconds} native seconds; available ${need.availableReserveKg} kg. ${q.reason||q.message}`);}command('planetary-metabolism-refuel',payload,'Pay actual local reserve for selected household processing and the currently quoted capture/guard-return horizon, including real body and adjacent artery maintenance. World harvesting remains stopped.',q);journal('selected-policy-maintenance',need);}}
 function drive(){
  for(const t of policyState.targets){const r=owner(t.siteId),body=s.planetaryMetabolism.nodes[t.theaterId];assert(body,`${t.siteId}: actual paid planetary body is missing.`);
   const selectedCaptured=sum(t.households.map(e=>{const c=household(e.id).planetaryCapture;return c?c.memberIds.length-c.dispositions.length:0;}));
   if(selectedCaptured){assert.equal(t.baseline.captured,0,`${t.siteId}: the native shared captive pool contains earlier unselected captives; exact selected-only processing cannot bypass that owner.`);const order=body.processingOrder;if(order&&order.processedPeople<order.requestedPeople){assert.equal(order.sourceSiteId,t.siteId,'Another live processing commitment owns this body; do not overwrite it.');assert(order.requestedPeople-order.processedPeople<=selectedCaptured,'Existing processing requests more people than this actual custody pool.');return;}
    const p={theaterId:t.theaterId,siteId:t.siteId,people:selectedCaptured,confirm:true},issued=quoted('planetary-metabolism-process',p,'Consume only the exact already-captured identities through native paid feeding, freight, synaptic work and fuel; no direct census edit or destruction-as-food.');policyState.processingCommands.push({at:s.elapsed,...p,quote:clone(issued.quote)});return;
   }
   for(const expected of t.households){if(household(expected.id).planetaryCapture)continue;const previous=policyState.issuedRoundups.find(a=>a.householdId===expected.id);if(previous)return;
    checkpoint(`before-capture-${expected.id}`);const p={theaterId:t.theaterId,siteId:t.siteId,householdId:expected.id,memberIds:[...expected.members],defenseKg:DEFENSE_KG,fuelKg:FUEL_KG},issued=quoted('planetary-roundup',p,'Explicitly capture the exact remaining independent household members. Actual arrived supplied named garrison, separate paid guard tissue, approach travel, capture time and fuel are mandatory; no cooperation or personhood research is required.');assert(issued.result.operationId,'Native roundup did not return its operation ID.');const record={at:s.elapsed,siteId:t.siteId,householdId:expected.id,memberIds:[...expected.members],operationId:issued.result.operationId,quote:clone(issued.quote)};policyState.issuedRoundups.push(record);journal('explicit-household-policy',{policy:POLICY,...record});checkpoint(`capture-ordered-${expected.id}`);return;
   }
  }
 }
 function finished(){return policyState.completed.length===sum(policyState.targets.map(t=>t.households.length))&&policyState.issuedRoundups.every(a=>captureOperation(a).status==='won');}
 function nativeMoment(){assert.equal(s.ending,null,'A terminal outcome occurred; never replace it.');assert(!s.event,`Native decision needs deliberate policy: ${s.event?.id}.`);if(s.lifeStory?.pending)command('life-story-defer',{},'Defer only an optional memory, never select an identity or terminal outcome.');}
 const stopSignal=signal=>{interrupted=signal;};process.on('SIGTERM',stopSignal);process.on('SIGINT',stopSignal);
 try{
  const initial=proof();lastProof=initial;write('initial-household-history.json',history(initial));plan(initial);exactPublicScope(initial);checkpoint('start');write('household-plan.json',policyState);
  if(policyState.targets.length){nativeMoment();if(s.planetaryInvasion.harvestOrder.enabled||s.planetaryInvasion.harvestOrder.stopping)quoted('planetary-invasion-harvest-stop',{},'Stop ordinary standing harvest through its native cancellation owner so unselected residents and material stay separate from this explicit household-only policy.');const selectedOperations=new Set(policyState.issuedRoundups.map(a=>a.operationId));assert(!s.planetaryWar.assaults.some(o=>['deploying','fighting','custody','returning'].includes(o.status)&&!selectedOperations.has(o.id)),'An unrelated living capture or combat journey remains; finish its native return before this selected-only segment.');for(const body of Object.values(s.planetaryMetabolism.nodes)){const o=body.processingOrder;if(o&&o.processedPeople<o.requestedPeople)assert(policyState.processingCommands.some(c=>c.theaterId===body.theaterId&&c.siteId===o.sourceSiteId&&c.at===o.startedAt),'An unrelated active processing order remains; do not mix its material with selected household food.');}}
  if(policyState.targets.length===0){complete=true;reason='No independently living native Earth households remain in scope; previous recorded fates preserved without new actions.';}
  while(!complete&&s.elapsed-started<seconds&&Date.now()-wall<wallSeconds*1000&&!interrupted){
   reconcile();if(finished()){complete=true;reason='Exact households entered paid living custody, were genuinely consumed by native processing, and their exclusive capture guards returned. Identity history, source receipts and real food input reconcile.';break;}nativeMoment();
   if(s.elapsed>=nextReview){const current=observe();maintainSelectedPolicy(current);drive();assert(s.elapsed-lastProgressAt<=120,'Native household capture or processing made no measurable progress for 120 seconds; preserve its exact blocker.');nextReview=s.elapsed+reviewSeconds;}
   if(s.speed!==1)command('speed',{value:1},'Use exact native 0.25-second simulation steps.');if(s.paused)command('pause',{},'Resume native work without skipping its microsteps.');const before=s.elapsed;step(s,.25);assert(Math.abs(s.elapsed-before-.25)<1e-7,'Native advancement stopped or changed its 0.25-second step; preserve the current decision.');
  }
  if(interrupted)reason=`interrupted by ${interrupted}; actual resumable checkpoint preserved`;else if(!complete&&Date.now()-wall>=wallSeconds*1000)reason='wall budget reached; actual unfinished checkpoint preserved';
 }catch(error){reason=`blocked: ${error.message}`;failures.push({message:error.message,stack:error.stack});}
 finally{
  process.off('SIGTERM',stopSignal);process.off('SIGINT',stopSignal);try{observe();}catch(error){failures.push({message:`Final proof: ${error.message}`});}
  const final=checkpoint('final');let exactRestore=false;try{assert.deepEqual(restoreGame(JSON.parse(fs.readFileSync(path.join(output,'final.json')))),s);exactRestore=true;}catch(error){failures.push({message:`Final exact restoration: ${error.message}`});}
  const sourceFilesAtEnd=sourceManifest(),sourceStable=sha256(JSON.stringify(sourceFilesAtEnd))===sourceFingerprint;if(!sourceStable)failures.push({message:'Source changed during execution. This checkpoint is retained but is not final-runtime acceptance.'});
  if(lastProof){write('proof.json',lastProof);write('final-household-history.json',history(lastProof));}
  const used=process.cpuUsage(cpu),summary={stage:'household-aftermath',kind:provenance.kind,policy:POLICY,start,parent,sourceFiles,sourceFingerprint,sourceFilesAtEnd:sourceStable?undefined:sourceFilesAtEnd,sourceStable,sourceSha256:sha256(raw),encodedSourceSha256:sha256(sourceBytes),runnerSha256,finalSha256:final.sha256,initialNativeSeconds:started,finalNativeSeconds:s.elapsed,nativeSeconds:s.elapsed-started,computeSeconds:(Date.now()-wall)/1000,cpuSeconds:(used.user+used.system)/1e6,resourceGrants:[],bodyGrants:[],authorityGrants:[],endingCleared:false,exactRestore,complete:complete&&failures.length===0,reason,commands,rejectedQuotes,observations,checkpoints,failures,householdPolicyState:policyState,ending:s.ending,householdPersonInputKg:s.planetaryMetabolism.totals.personInputKg-policyState.initialPersonInputKg};write('summary.json',summary);
  console.log(JSON.stringify({output,reason,complete:summary.complete,nativeSeconds:summary.nativeSeconds,computeSeconds:summary.computeSeconds,commands:commands.length,exactRestore,sourceStable,finalSha256:final.sha256,targets:policyState.targets,completed:policyState.completed,householdPersonInputKg:summary.householdPersonInputKg},null,2));return summary;
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const args=Object.fromEntries(process.argv.slice(2).map(arg=>{assert(arg.startsWith('--')&&arg.includes('='),'Arguments use --name=value.');const i=arg.indexOf('=');return [arg.slice(2,i),arg.slice(i+1)];}));for(const key of Object.keys(args))assert(['start','output','policy','seconds','wall'].includes(key),`Unknown argument ${key}`);const result=runHouseholdAftermathProbe(args);if(result.failures.length||result.reason.startsWith('blocked:'))process.exitCode=1;
}
