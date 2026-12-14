#!/usr/bin/env node
/** Bounded earned continuation, not a fixture author. All game mutations use
 * act() or native step(.25). Run only after genuine organized planetary resistance is broken:
 * timeout --signal=TERM --kill-after=30s 330s node scripts/planetary-world-harvest-probe.mjs \
 *   --start=artifacts/planetary-invasion-v044/earned-global-03/final.json \
 *   --output=artifacts/planetary-invasion-v044/earned-world-harvest-01 --seconds=3600 --wall=300
 * A budget stop is resumable, never success. No identity decisions are automated.
 * Preserve parent summaries/manifests beside checkpoints. Never overwrite output.
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {sourceManifest, sha256} from './reactive-opening-playthrough.mjs';
import {act, step, getView, restoreGame, quotePlanetaryInvasion} from '../src/engine.js';
import {PLANETARY_THEATERS} from '../src/planetary-theater-content.js';
import {PLANETARY_METABOLISM as M, PLANETARY_SWARM_PROFILES} from '../src/planetary-metabolism-content.js';
import {planetaryMetabolismReserveFloor, planetaryMetabolismProtection} from '../src/planetary-metabolism.js';
import {householdIndependentMembers} from '../src/named-household-identity.js';
import {planetaryTheaterNamedSites} from '../src/planetary-theaters.js';

const inhabited=['africa','asia','europe','north_america','south_america','oceania'];
const byId=new Map(PLANETARY_THEATERS.map(t=>[t.id,t]));
const sum=xs=>xs.reduce((a,b)=>a+b,0), mass=r=>sum(Object.values(r?.roles||{}));
const immature=r=>sum((r?.broods||[]).map(mass));
const active=o=>['deploying','fighting','custody','returning'].includes(o.status);
const decode=(file,bytes=fs.readFileSync(file))=>file.endsWith('.gz.b64')?gunzipSync(Buffer.from(bytes.toString().trim(),'base64')):bytes;
const readJSON=p=>JSON.parse(fs.readFileSync(p));
function parentEvidence(start, raw) {
 const summaryPath=path.join(path.dirname(start),'summary.json');
 const manifestPath=start.replace(/\.json(?:\.gz\.b64)?$/,'-manifest.json');
 const evidencePath=fs.existsSync(summaryPath)?summaryPath:manifestPath;
 assert(fs.existsSync(evidencePath),'A recorded earned parent summary or checkpoint manifest is required.');
 const evidence=readJSON(evidencePath);
 for(const key of ['resourceGrants','bodyGrants','authorityGrants'])assert(Array.isArray(evidence[key])&&evidence[key].length===0,`Parent must explicitly declare empty ${key}.`);
 assert.equal(evidence.endingCleared,false,'An ending-cleared checkpoint is not an earned continuation.');
 if(evidence.assistance)assert.deepEqual(evidence.assistance,[]);
 if(evidence.finalSha256)assert.equal(evidence.finalSha256,sha256(raw),'Parent final checkpoint hash differs.');
 if(evidence.finalNativeSeconds!==undefined)assert.equal(evidence.finalNativeSeconds,JSON.parse(raw).elapsed,'Parent elapsed time differs.');
 if(evidence.sha256&&evidencePath===manifestPath)assert.equal(evidence.sha256,sha256(raw),'Immutable source manifest differs.');
 return {path:start,sha256:sha256(raw),evidencePath,evidenceSha256:sha256(fs.readFileSync(evidencePath)),declaredKind:evidence.kind||'unassisted continuation with recorded parent',parentSource:evidence.start||evidence.source||null,parentSourceSha256:evidence.sourceSha256||null,parentSourceFingerprint:evidence.sourceFingerprint||null,finalHashVerified:!!evidence.finalSha256||evidencePath===manifestPath,limitation:evidence.finalSha256||evidencePath===manifestPath?null:'Legacy parent summary has no final hash; its no-grant declarations and native time are checked, and this exact input is hashed. Earlier ancestry is not re-executed.'};
}

export function runWorldHarvestProbe(options={}) {
 const start=options.start,output=options.output;
 assert(start&&output,'Pass explicit --start and new --output paths.');
 const seconds=Number(options.seconds??1800),wallSeconds=Number(options.wall??180),reviewSeconds=10;
 assert(Number.isFinite(seconds)&&seconds>0&&seconds<=14400,'Native budget must be 0 < seconds <= 14400.');
 assert(Number.isFinite(wallSeconds)&&wallSeconds>0&&wallSeconds<=600,'Wall budget must be 0 < wall <= 600.');
 assert(!fs.existsSync(output),'Use a new immutable output directory.');
 const raw=decode(start),parent=parentEvidence(start,raw),sourceFiles=sourceManifest(),sourceFingerprint=sha256(JSON.stringify(sourceFiles));
 const s=restoreGame(JSON.parse(raw)),started=s.elapsed,wall=Date.now(),cpu=process.cpuUsage();
 fs.mkdirSync(output,{recursive:true});
 const write=(name,value)=>fs.writeFileSync(path.join(output,name),typeof value==='string'?value:JSON.stringify(value,null,2));
 const journal=(kind,data)=>fs.appendFileSync(path.join(output,'journal.jsonl'),JSON.stringify({kind,at:s.elapsed,...data})+'\n');
 const commands=[],observations=[],rejectedQuotes=[],failures=[],checkpoints=[];
 const rejectedSeen=new Set(),commandFailures=[];
 let reason='native budget reached',interrupted=null,nextReview=s.elapsed,lastControllerReview=-1,lastProgressAt=s.elapsed,lastProgress=null;
 let fleetPlan=[],lastProof=null,policyReserveHold=null;
 const provenance={kind:'earned-unassisted-continuation',parent,nativeStepSeconds:.25,resourceGrants:[],bodyGrants:[],authorityGrants:[],endingCleared:false,sourceFiles,sourceFingerprint,runnerSha256:sha256(fs.readFileSync(fileURLToPath(import.meta.url))),gitCommit:execFileSync('git',['rev-parse','HEAD']).toString().trim(),randomness:'Native engine randomness is not overridden.',policy:{worldHarvest:'Native standing controller only; confirm:true after organized planetary resistance is broken. Remaining native stragglers require paid clearance.',founding:'Actual adjacent paid founders; never raw seeding or imports.',fleet:'Three inhabited continents, each at least 10% of actual target; paid local reserves, native shared maturation, proof-only launch.',identities:'No household, incorporation, passenger or identity outcomes are selected.',events:'Stop at story decisions. Optional life-story memories may be deferred.'},budgets:{seconds,wallSeconds,reviewSeconds}};
 write('provenance.json',provenance);
 function checkpoint(name){const bytes=JSON.stringify(s);write(`${name}.json`,bytes);const entry={name,sha256:sha256(bytes),at:s.elapsed};checkpoints.push(entry);write('checkpoints.json',checkpoints);return entry;}
 function command(action,p={},why='',quote=null){const result=act(s,action,p),entry={at:s.elapsed,action,p,why,quote,result};journal('command',entry);if(!result?.ok){commandFailures.push(entry);throw Error(`${action}: ${result?.reason||result?.message||'native command failed'}`);}commands.push(entry);return result;}
 function quote(action,p={}){return quotePlanetaryInvasion(s,action,p);}
 function attempt(action,p,why){const q=quote(action,p);if(!q?.ok){const key=JSON.stringify([action,p.theaterId||p.fromId||p.linkId||p.strongholdSiteId,q?.reason||q?.message]);if(!rejectedSeen.has(key)){rejectedSeen.add(key);const entry={at:s.elapsed,action,p,why,quote:q};rejectedQuotes.push(entry);journal('rejected-quote',entry);}return false;}command(action,p,why,q);return true;}
 const nodes=()=>Object.values(s.planetaryMetabolism.nodes);
 const node=id=>s.planetaryMetabolism.nodes[id];
 const inFlight=(id,kind)=>s.planetaryMetabolism.shipments.some(sh=>sh.toId===id&&sh.status==='travelling'&&(!kind||sh.kind===kind));
 const localOperation=id=>s.planetaryWar.assaults.some(o=>o.sourceTheaterId===id&&active(o));
 const upkeep=r=>(mass(r)+immature(r)+(r.reclaimOrder?.status==='working'?r.reclaimOrder.remainingKg:0))*M.upkeepFuelKgPerTissueKgSecond*(r.expressions.some(e=>e.id==='armored-assault')?1.2:1)*(r.expressions.some(e=>e.id==='arid-dormancy')&&r.commitment==='hold'?.5:1)*planetaryMetabolismProtection(s,r.theaterId).upkeepFactor;
 const campaignView=()=>getView(s,{includePlanning:false}).planetaryInvasion;
 const routeUpkeep=id=>sum(s.planetaryMetabolism.links.filter(l=>l.enabled&&l.fromId===id).map(l=>l.capitalKg*M.linkUpkeepFuelPerKgSecond));
 const pendingArteryKg=l=>sum((l.constructionBroods||[]).map(b=>b.capitalKg));
 const pendingArteryWork=id=>sum(s.planetaryMetabolism.links.flatMap(l=>(l.constructionBroods||[]).filter(b=>b.payerTheaterId===id).map(b=>Math.max(0,b.capitalKg*M.maturationWorkPerKg-b.workKg))));
 // Investment must preserve maintenance. Maintenance itself may spend the entire
 // real maintenance pack: a reserve floor is not a prohibition on using its fuel.
 const safeReserve=r=>Math.max(0,r.reserveKg-planetaryMetabolismReserveFloor(s,r.theaterId)-Math.max(0,(upkeep(r)+routeUpkeep(r.theaterId))*600-r.fuelKg)-pendingArteryWork(r.theaterId)*M.processingFuelKgPerRawKg-(policyReserveHold?.theaterId===r.theaterId?policyReserveHold.amountKg:0));
 function fuel(r,required=0){const demand=upkeep(r)+routeUpkeep(r.theaterId),threshold=Math.max(required+demand*120,demand*180),target=Math.max(required+demand*180,demand*300);if(r.fuelKg>=threshold)return true;const amountKg=Math.min(r.reserveKg,Math.max(0,target-r.fuelKg));if(amountKg>0)attempt('planetary-metabolism-refuel',{theaterId:r.theaterId,amountKg},'Spend the actual maintenance reserve on field fuel, including its protected pack when needed. No reserve is invented or locked away while tissue starves.');return r.fuelKg>=required+demand*120;}
 function express(r,capability){if(r.expressions.some(e=>e.id===capability)||!s.hiveMutations.learned.some(g=>g.id===capability))return;if(!fuel(r,mass(r)*.02))return;attempt('planetary-metabolism-adapt',{theaterId:r.theaterId,capability},'Pay the local expression cost for an already earned capability; knowledge is not installed anatomy.');}
 function controllerReceipt(){const h=s.planetaryInvasion.harvestOrder;if(h.reviewCount===lastControllerReview)return;lastControllerReview=h.reviewCount;journal('native-controller-review',{reviewCount:h.reviewCount,counters:h.counters,lastReason:h.lastReason,reasons:h.lastReasons,receipts:h.lastReceipts,receiptScope:'Native owner exposes its latest 16 receipts; all cumulative action counters and every explicit runner command are recorded.'});}
 function identityEvidence(p){return {householdConsumptionHandoff:{runner:'scripts/planetary-household-aftermath-probe.mjs',policy:'devour-protected-households-through-native-custody',prerequisite:'Finish ordinary independent residents, captives, displaced people and native passengers first. The explicit household runner must select exact identities, pay native capture and processing, then preserve their source receipts.',targets:(s.evolutionSociety?.households||[]).filter(h=>['home','divided'].includes(h.status)&&!h.cohortId&&!h.journey&&householdIndependentMembers(h).length).map(h=>{const named=p.remainder.named.sites.find(t=>t.siteId===h.siteId),payload={theaterId:named?.theaterId,siteId:h.siteId,householdId:h.id,memberIds:householdIndependentMembers(h),defenseKg:1000,fuelKg:1000};return {householdId:h.id,siteId:h.siteId,memberIds:payload.memberIds,action:'planetary-roundup',payload,quote:quote('planetary-roundup',payload)};})},totals:p.remainder.otherLivingOwners.totals,owners:p.remainder.otherLivingOwners.rows.filter(r=>['unresolved-earth','unresolved-transit','unlocated-living'].includes(r.classification)),protectedCohorts:p.remainder.protectedCohorts,named:p.remainder.named.sites.filter(r=>r.protectedPopulation>0),native:p.remainder.nativeRemainders.filter(r=>r.protectedPopulation>0||r.disabledReason||r.activeFrontIds.length||r.identityReserved||r.loadingPeople),statement:'These are exact surviving source owners or census subsets, not grants, deaths, consumption or extra populations. No protected identity was resolved by this runner.'};}
 function observe(){const v=campaignView(),p=v.proof,h=v.harvestOrder;assert(p.body.conserved,'Actual material ledger no longer reconciles.');lastProof=p;
  const o={at:s.elapsed,attention:v.cognition?.attention,nuclear:{warnings:v.nuclear?.warnings||[],responses:v.nuclear?.responses||[],fallout:v.nuclear?.fallout||[]},policyPrerequisites:{reasons:h.reasons,pendingNativeSupplies:p.body.shipments.filter(sh=>sh.kind==='native-body-supply'&&sh.status==='travelling'),underfundedNativeBodies:p.body.nodes.flatMap(r=>(r.siteSupplyTargets||[]).filter(t=>{const site=s.sites.find(x=>x.id===t.siteId);return site?.owned&&site.biomass<site.reserve;}).map(t=>({theaterId:r.theaterId,...t})))},warDefeated:p.war.defeated,remainingStockKg:p.remainder.totals.nativeStockKg,remainingPeople:p.remainder.totals.independentEarthAndTransitPeople,protectedHouseholdPeople:p.remainder.otherLivingOwners.totals.protectedIndependentHouseholdPeople,ecologyInputKg:p.body.ecologyInputKg,personInputKg:p.body.personInputKg,tissueKg:p.body.tissueKg,immatureKg:p.body.immatureKg,continents:p.continents,launchContinents:p.launchContinents,fleetKg:p.fleetKg,fleetTargetKg:p.fleetTargetKg,matureKg:p.matureKg,matureTargetKg:p.matureTargetKg,ready:p.ready,blockers:p.blockers,harvest:{enabled:h.enabled,reviewCount:h.reviewCount,counters:h.counters,remainingStockKg:h.remainingStockKg,remainingPeople:h.remainingPeople,reasons:h.reasons},nodes:p.body.nodes.map(r=>({id:r.theaterId,tissueKg:r.tissueKg,immatureKg:r.immatureKg,reclaimingKg:r.reclaimingKg,reclaimedKg:r.reclaimedKg,reclaimOrder:r.reclaimOrder,workFactor:r.workFactor,attentionWorkFactor:r.attentionWorkFactor,nuclearWorkFactor:r.nuclearWorkFactor,upkeepFuelKgPerSecond:r.upkeepFuelKgPerSecond,reserveKg:r.reserveKg,fuelKg:r.fuelKg,operatingFactor:r.operatingFactor,maintainedCoverageKm2:r.maintainedCoverageKm2,processingRateKgPerSecond:r.processingRateKgPerSecond,remainingMaturationWorkKg:r.remainingMaturationWorkKg,reason:r.lastReason})),shipments:s.planetaryMetabolism.shipments.filter(sh=>sh.status==='travelling').map(sh=>({id:sh.id,fromId:sh.fromId,toId:sh.toId,kind:sh.kind,amountKg:sh.amountKg,loadedKg:sh.loadedKg,travelRemainingSeconds:sh.travelRemainingSeconds})),arteryConstruction:s.planetaryMetabolism.links.filter(l=>pendingArteryKg(l)>0).map(l=>({id:l.id,activeCapitalKg:l.capitalKg,pendingCapitalKg:pendingArteryKg(l),broods:(l.constructionBroods||[]).map(b=>({id:b.id,payerTheaterId:b.payerTheaterId,capitalKg:b.capitalKg,workKg:b.workKg,readyAt:b.readyAt}))})),operations:s.planetaryWar.assaults.filter(active).map(o=>({id:o.id,status:o.status,kind:o.kind,reason:o.reason,progressKm2:o.progressKm2,capturedPeople:o.capturedPeople,travelProgressSeconds:o.travelProgressSeconds})),conserved:p.body.conserved};observations.push(o);journal('observation',o);
  const critical=criticalSupply(p),relevantShipments=o.shipments.filter(sh=>critical.has(sh.toId)||sh.kind==='native-body-supply'),progress=JSON.stringify([Math.floor(p.body.ecologyInputKg),p.body.personInputKg,Math.floor(p.body.maturedKg),Math.floor(p.matureKg),relevantShipments,o.operations,p.continents.map(c=>[c.domainId,c.areaKm2>=1e6]),o.arteryConstruction,o.nodes.filter(r=>r.reclaimOrder?.status==='working').map(r=>[r.id,r.reclaimOrder.processedKg,r.reclaimOrder.remainingKg]),Math.floor(p.fleetKg),s.planetaryInvasion.cradles.map(c=>[c.theaterId,node(c.theaterId)?.operatingFactor>=.999])]);if(progress!==lastProgress){lastProgress=progress;lastProgressAt=s.elapsed;}return {p,h,v};
 }
 function chooseFleetPlan(p){const cradles=s.planetaryInvasion.cradles,existing=new Set(cradles.map(c=>byId.get(c.theaterId).domainId).filter(id=>inhabited.includes(id)));
  const ranked=inhabited.map(domainId=>{const actual=cradles.filter(c=>byId.get(c.theaterId).domainId===domainId),cradleTheaterIds=[...new Set(actual.map(c=>c.theaterId))],paidAt=id=>sum(actual.filter(c=>c.theaterId===id).map(c=>c.structureKg+c.fuelKg));
   // Existing paid cradles are immutable physical locations, not replaceable by
   // whichever local node happens to have the largest reserve on a resumed run.
   const fixed=cradleTheaterIds.map(node).filter(Boolean).sort((a,b)=>paidAt(b.theaterId)-paidAt(a.theaterId)),candidates=nodes().filter(r=>byId.get(r.theaterId).domainId===domainId&&mass(r)>1000).sort((a,b)=>safeReserve(b)-safeReserve(a)||mass(b)-mass(a)),r=fixed[0]||candidates[0];
   return {domainId,theaterId:r?.theaterId,cradleTheaterIds,score:r?safeReserve(r):-1,existing:existing.has(domainId)};}).filter(r=>r.theaterId).sort((a,b)=>Number(b.existing)-Number(a.existing)||b.score-a.score);
  return ranked.slice(0,Math.max(3,existing.size)).map(r=>({...r,minimumKg:p.fleetTargetKg*.1+1,targetKg:p.fleetTargetKg*.1+1}));
 }
 function criticalSupply(p){const ids=new Set(s.planetaryInvasion.cradles.map(c=>c.theaterId));
  for(const t of PLANETARY_THEATERS){const a=s.planetaryTheaters.theaters[t.id],named=planetaryTheaterNamedSites(s,t.id);if((!p.sourceExhaustion?.theaterComplete&&a.stockKg>1)||a.population+a.captured+a.displaced>0||named.some(x=>x.feedstockKg>1||x.population+x.captured+x.displaced>0))ids.add(t.id);}
  for(const domainId of inhabited){const choices=p.body.nodes.filter(r=>byId.get(r.theaterId).domainId===domainId&&r.thinCoverageKm2>=1e6&&r.tissueKg>=5e11).sort((a,b)=>Number(b.operatingFactor>=.999)-Number(a.operatingFactor>=.999)||a.upkeepFuelKgPerSecond-b.upkeepFuelKgPerSecond);if(choices[0])ids.add(choices[0].theaterId);}
  for(const l of s.planetaryMetabolism.links)for(const b of l.constructionBroods||[])ids.add(b.payerTheaterId);
  return ids;
 }
 function linkFor(fromId,toId){return s.planetaryMetabolism.links.find(l=>[l.fromId,l.toId].includes(fromId)&&[l.fromId,l.toId].includes(toId));}
 function ensureLink(r,toId,cargoKg){if(byId.get(r.theaterId).domainId==='ocean'||byId.get(toId).domainId==='ocean')express(r,'marine-circulation');let l=linkFor(r.theaterId,toId);
  if(!l){const capitalKg=Math.min(safeReserve(r)*.15,Math.max(1000,cargoKg*.15));if(capitalKg<1000||!fuel(r,capitalKg*M.maturationWorkPerKg*M.processingFuelKgPerRawKg))return null;if(!attempt('planetary-metabolism-link',{fromId:r.theaterId,toId,capitalKg},'Fund a real adjacent artery from local reserve; wait for its native biological maturation and shared work.'))return null;l=linkFor(r.theaterId,toId);}
  if(!l.enabled)return null;
  const pending=pendingArteryKg(l),desired=Math.max(l.designCapitalKg,cargoKg*Math.max(1,l.distanceKm/1000)/(M.linkCapacityPerKgSecond*300)),amountKg=Math.min(safeReserve(r)*.2,Math.max(0,desired-l.capitalKg-pending));
  // An already paid upgrade is not missing capacity. Finish its actual work
  // before considering another enlargement, and never count it as usable yet.
  if(pending<=0&&amountKg>Math.max(1,l.capitalKg*.1)&&fuel(r,amountKg*M.maturationWorkPerKg*M.processingFuelKgPerRawKg))attempt('planetary-metabolism-repair',{linkId:l.id,theaterId:r.theaterId,amountKg},'Queue one paid repair or enlargement; existing mature capacity remains distinct from pending anatomy.');return l.capitalKg>0?l:null;
 }
 function repairRoutes(p){const critical=criticalSupply(p);for(const l of s.planetaryMetabolism.links){const waiting=s.planetaryMetabolism.shipments.filter(sh=>sh.linkId===l.id&&sh.status==='travelling'),unloaded=sum(waiting.map(sh=>Math.max(0,sh.amountKg-sh.loadedKg))),useful=waiting.length||critical.has(l.fromId)&&critical.has(l.toId);if(!useful||pendingArteryKg(l)>0)continue;const payer=[node(l.fromId),node(l.toId)].filter(Boolean).sort((a,b)=>safeReserve(b)-safeReserve(a))[0];if(!payer)continue;if(l.capitalKg<l.designCapitalKg*.9||unloaded>1)ensureLink(payer,l.fromId===payer.theaterId?l.toId:l.fromId,unloaded);}}
 function manageAttentionAndWarnings(v,p){const warnings=v.nuclear?.warnings||[],warned=new Set(warnings.map(w=>w.targetTheaterId));
  for(const warning of warnings){if((s.planetaryNuclear?.responses||[]).some(r=>r.strikeId===warning.id&&r.status==='active'))continue;const r=node(warning.targetTheaterId);if(!r)continue;
   for(const response of ['disperse','intercept']){const offer=(warning.responseOffers||[]).find(o=>o.response===response);if(!offer)continue;const payload={...offer.payload};let q=quote(offer.action,payload);if(!q?.ok&&payload.fuelKg>r.fuelKg&&payload.defenseKg<=r.roles.defense&&fuel(r,payload.fuelKg))q=quote(offer.action,payload);if(q?.ok){command(offer.action,payload,'Answer this actual public strategic warning using its native quoted boundary tissue and fuel. Dispersal slows work; interception is limited protection, never immunity.',q);break;}attempt(offer.action,payload,'Surface the exact unpaid warning response requirement without inventing anatomy, supply or immunity.');}
  }
  const critical=criticalSupply(p);
  for(const row of v.cognition?.nodes||[]){const id=row.theaterId,r=node(id),processing=r.processingOrder&&r.processingOrder.processedPeople<r.processingOrder.requestedPeople,reclaim=r.reclaimOrder?.status==='working'||critical.has(id)&&r.fuelKg+r.reserveKg<upkeep(r)*300,construction=pendingArteryWork(id)>0||immature(r)>0||s.planetaryInvasion.cradles.some(c=>c.theaterId===id&&c.maturedKg<c.structureKg),transport=s.planetaryMetabolism.shipments.some(sh=>sh.fromId===id&&sh.status==='travelling'),mode=warned.has(id)||reclaim||construction||localOperation(id)?'focused':processing||r.standingHarvest?.enabled||transport?'routine':'instinct';
   if(row.focusMode!==mode)attempt('planetary-cognition-focus',{theaterId:id,mode},'Share the existing native attention pool with active capture, reclamation, paid construction and freight; quiet bodies use simpler instincts. No brain tissue or attention is granted.');
   // Public conquest no longer benefits from costly concealment throughput loss.
   // Preserve idle paid preparations: they consume no attention until needed.
   for(const plan of row.plans||[])if(plan.status!=='idle'&&['covert-feeding','deceptive-feint'].includes(plan.kind)&&!warned.has(id)&&!localOperation(id))attempt('planetary-cognition-cancel',{planId:plan.id},'Stop an obsolete active concealment tactic after organized conquest. Previous preparation and fuel remain spent; no hidden military information is used.');
  }
 }
 function recoverPolicyReserve(p,h){policyReserveHold=null;
  // Recover only the named bank explicitly blocking the native policy review.
  // Fuel is not cargo reserve: the latter must also cover its native floor.
  const site=s.sites.find(t=>t.owned&&t.discovered&&t.biomass<t.reserve&&(h.reasons||[]).some(r=>r.reason?.startsWith(t.name+':')));if(!site)return;
  const body=p.body.nodes.find(r=>(r.siteSupplyTargets||[]).some(t=>t.siteId===site.id)),r=body&&node(body.theaterId);if(!r||s.planetaryMetabolism.shipments.some(sh=>sh.kind==='native-body-supply'&&sh.siteId===site.id&&sh.status==='travelling'))return;
  const payload={theaterId:r.theaterId,siteId:site.id,amountKg:Math.max(500,site.reserve+500-site.biomass)},q=quote('planetary-metabolism-supply-site',payload),reserveFloorKg=planetaryMetabolismReserveFloor(s,r.theaterId),shortfallKg=Math.max(0,reserveFloorKg+payload.amountKg-r.reserveKg);
  policyReserveHold={theaterId:r.theaterId,amountKg:payload.amountKg};if(q.ok||!shortfallKg||!q.reason?.includes('actual local reserve above the theater maintenance buffer'))return;
  journal('native-policy-reserve-prerequisite',{siteId:site.id,payload,quote:q,reserveFloorKg,shortfallKg,fieldFuelKg:r.fuelKg});
  if(inFlight(r.theaterId,'reserve'))return;if(r.reclaimOrder?.status==='working'&&r.reclaimOrder.remainingKg*M.reclaimReserveYield>=shortfallKg)return r.theaterId;
  if(!localOperation(r.theaterId)&&r.reclaimOrder?.status!=='working'){
   const amountKg=(shortfallKg+Math.max(1,shortfallKg*1e-9))/M.reclaimReserveYield;
   for(const role of ['assault','defense','infiltration'].sort((a,b)=>r.roles[b]-r.roles[a])){if(amountKg>r.roles[role]-1000)continue;const request={theaterId:r.theaterId,role,amountKg,confirm:true},reclaim=quote('planetary-metabolism-reclaim',request);if(reclaim.ok&&reclaim.coverageLostKm2===0&&reclaim.estimatedFuelAfterKg>0){command('planetary-metabolism-reclaim',request,'Recover only this explicit native policy cargo reserve shortfall through paid local surplus tissue, without reducing physical coverage. The standing controller still owns delivery and policy.',reclaim);return r.theaterId;}}
  }
  const donors=byId.get(r.theaterId).neighborIds.map(node).filter(Boolean).sort((a,b)=>safeReserve(b)-safeReserve(a));for(const donor of donors){const amountKg=Math.min(shortfallKg,Math.max(0,safeReserve(donor)));if(amountKg<1)continue;const link=ensureLink(donor,r.theaterId,amountKg);if(link&&fuel(donor,amountKg*link.distanceKm*M.freightFuelPerKgKm)&&attempt('planetary-metabolism-ship',{linkId:link.id,fromId:donor.theaterId,kind:'reserve',amountKg},'Carry real adjacent reserve for the exact named native policy prerequisite, including its actual theater maintenance floor. Existing field fuel is not spendable cargo.'))return;}
 }
 function reclaimExhaustedTissue(p,policyRecoveryTheater){const critical=criticalSupply(p);for(const plan of fleetPlan)critical.add(plan.theaterId);for(const r of nodes()){
   const fleetWork=sum(s.planetaryInvasion.cradles.filter(c=>c.theaterId===r.theaterId).map(c=>Math.max(0,c.structureKg-c.maturedKg))),cradleSupplied=fleetWork>0&&r.operatingFactor>=.999&&r.fuelKg>=(upkeep(r)+routeUpkeep(r.theaterId))*300+fleetWork*M.processingFuelKgPerRawKg;
   if(cradleSupplied&&r.theaterId!==policyRecoveryTheater){if(r.reclaimOrder?.status==='working')attempt('planetary-metabolism-cancel-reclaim',{theaterId:r.theaterId},'Return only unfinished reclaim tissue through the native cancellation command so this adequately supplied paid cradle can finish. Already processed tissue and costs stay spent.');continue;}
   if(localOperation(r.theaterId)||r.reclaimOrder?.status==='working')continue;
   const id=r.theaterId,continent=byId.get(id).domainId,body=p.body.nodes.find(b=>b.theaterId===id),theater=s.planetaryTheaters.theaters[id],named=planetaryTheaterNamedSites(s,id),exhausted=theater.stockKg<=1&&theater.population+theater.captured+theater.displaced===0&&!named.some(t=>t.feedstockKg>1||t.availablePopulation+t.captured+t.displaced>0),starving=r.fuelKg+safeReserve(r)<=upkeep(r)*300;
   // Finished oceans are not permanent maintenance sinks. Repeated real batches
   // retire their surplus while retaining useful processing/route anatomy.
   const retainedKg=critical.has(id)?5.1e11:1e9;if(!starving&&!(exhausted&&mass(r)>retainedKg*2))continue;
   const continentBodies=p.body.nodes.filter(b=>byId.get(b.theaterId).domainId===continent),physicalCoverage=sum(continentBodies.map(b=>Math.min(b.reachKm2,mass(node(b.theaterId))/M.densityKgPerKm2))),maintainedCoverage=sum(continentBodies.map(b=>{const live=node(b.theaterId);return live.maintainedSeconds>=120&&live.operatingFactor>=.999?Math.min(b.reachKm2,mass(live)/M.densityKgPerKm2):0;})),busySupport=!exhausted||pendingArteryWork(id)>0||immature(r)>0||s.planetaryInvasion.cradles.some(c=>c.theaterId===id&&c.maturedKg<c.structureKg)||s.planetaryMetabolism.shipments.some(sh=>(sh.fromId===id||sh.toId===id)&&sh.status==='travelling');
   const combat=['assault','infiltration','defense'].sort((a,b)=>r.roles[b]-r.roles[a]),support=busySupport?[]:['feeding','freight','synapse'].sort((a,b)=>r.roles[b]-r.roles[a]);
   for(const role of [...combat,...support]){const amountKg=Math.min(r.roles[role]*.5,Math.max(0,mass(r)-retainedKg),Math.max(0,r.roles[role]-1e6));if(amountKg<1e6)continue;const payload={theaterId:id,role,amountKg,confirm:true},q=quote('planetary-metabolism-reclaim',payload);
    if(!q?.ok||!(q.estimatedFuelAfterKg>0))continue;
    if(inhabited.includes(continent)){
     // A supply outage is not a lack of physical coverage. Preserve the actual
     // coverage anatomy, and never remove already qualified continental proof.
     const physicalAfter=physicalCoverage-q.coverageLostKm2,maintainedAfter=maintainedCoverage-(body?.maintainedCoverageKm2>0?q.coverageLostKm2:0);
     if(q.coverageLostKm2>0&&(physicalAfter<Math.min(1e6,physicalCoverage)||maintainedCoverage>=1e6&&maintainedAfter<1e6))continue;
    }
    command('planetary-metabolism-reclaim',payload,'Retire surplus mature anatomy through actual retained processing, in repeatable bounded batches. Preserve physical continental coverage, existing maintained proof and working launch routes; recover only native paid tissue yields.',q);break;
   }
  }}
 function maintainBodies(p,policyRecoveryTheater){reclaimExhaustedTissue(p,policyRecoveryTheater);for(const r of nodes()){if(!mass(r))continue;const id=r.theaterId;fuel(r,pendingArteryWork(id)*M.processingFuelKgPerRawKg);const needsSupport=['feeding','freight','synapse','defense'].some(role=>r.roles[role]<mass(r)*.03),reclaimed=r.reclamation?.processedKg>0;if(needsSupport&&!reclaimed&&!localOperation(id)&&r.reclaimOrder?.status!=='working')attempt('planetary-metabolism-allocate',{theaterId:id,profile:'balanced'},'Restore concurrent feeding, transport, command and boundary roles by a paid refit of surviving actual tissue.');
   if(byId.get(id).domainId==='ocean'||byId.get(id).neighborIds.some(n=>byId.get(n).domainId==='ocean'))express(r,'marine-circulation');
   if(/forest/.test(byId.get(id).ecology))express(r,'forest-digestion');express(r,'distributed-synapse');
   const priority=pendingArteryWork(id)>0?'growth':s.planetaryMetabolism.shipments.some(sh=>sh.fromId===id&&sh.status==='travelling')?'transport':immature(r)>0?'growth':'feeding';if(r.workPriority!==priority)attempt('planetary-metabolism-priority',{theaterId:id,priority},'Allocate the existing shared work budget; maturation, freight and vessels never receive duplicated capacity.');
   // Exact blocked native policy banks, garrisons and paid small cargo are owned
   // by the standing controller. Do not blanket-top-up sites or manually clear grams.
   const unknown=planetaryTheaterNamedSites(s,id).filter(t=>!t.discovered);if(unknown.length&&!localOperation(id)){if(r.roles.infiltration<1000&&!r.broods.some(b=>b.roles.infiltration>0))attempt('planetary-metabolism-grow',{theaterId:id,role:'infiltration',amountKg:1000},'Pay for a small real scouting brood; survey waits for native maturation.');if(r.roles.infiltration>=1000){const p={theaterId:id,infiltrationKg:1000,fuelKg:Math.min(r.fuelKg*.1,100000)},q=quote('planetary-recon',p);if(q?.ok)attempt('planetary-recon',{...p,fuelKg:Math.max(q.minimumFuel*1.2,1)},'Locate actual unknown contacts through paid outward and return travel.');else attempt('planetary-recon',p,'Report the native survey blocker without inventing contact knowledge.');}}
   const contact=planetaryTheaterNamedSites(s,id).find(t=>t.discovered&&!t.controlled);if(contact&&!localOperation(id)){const payload={sourceTheaterId:id,targetTheaterId:id,strongholdSiteId:contact.siteId,assaultKg:r.roles.assault*.5,infiltrationKg:r.roles.infiltration*.5,defenseKg:r.roles.defense*.25,fuelKg:Math.max(0,r.fuelKg-(upkeep(r)+routeUpkeep(id))*300),objective:s.sites.find(x=>x.id===contact.siteId)?.owner?'industry':'territory'},q=quote('planetary-assault',payload);if(q?.ok)attempt('planetary-assault',{...payload,fuelKg:Math.min(payload.fuelKg,q.minimumFuel*1.25)},'Secure this actual named ground with a paid native assault while retaining most local tissue.');else attempt('planetary-assault',payload,'Record the exact surviving named-conquest blocker.');}
  }
 }
 function reinforce(p){const champions=new Map(inhabited.map(domainId=>[domainId,nodes().filter(r=>byId.get(r.theaterId).domainId===domainId).sort((a,b)=>mass(b)-mass(a))[0]?.theaterId]));
  for(const t of PLANETARY_THEATERS){const r=node(t.id),theater=s.planetaryTheaters.theaters[t.id],stock=theater.stockKg,coverage=p.continents.find(c=>c.domainId===t.domainId)?.areaKm2||0,champion=champions.get(t.domainId)===t.id;
   const retained=p.remainder.nativeRemainders.find(x=>x.domainId===t.domainId),named=planetaryTheaterNamedSites(s,t.id),needsSource=stock>1||theater.population+theater.captured+theater.displaced>0||named.some(x=>x.feedstockKg>1||x.availablePopulation+x.captured+x.displaced>0)||retained&&(retained.stockKg>1||retained.availablePopulation+retained.captured+retained.displaced>0);
   if(!needsSource&&!(champion&&coverage<1e6)&&!fleetPlan.some(x=>x.theaterId===t.id))continue;
   const wanted=champion&&coverage<1e6?5.1e11:Math.min(5e11,Math.max(1e6,stock*.0005));if(mass(r)+immature(r)>=wanted*.8||inFlight(t.id,'tissue'))continue;
   const donors=t.neighborIds.map(node).filter(d=>d&&mass(d)>Math.max(1e7,mass(r)*4)&&!localOperation(d.theaterId)).sort((a,b)=>mass(b)-mass(a));const donor=donors[0];if(!donor)continue;
   const profile=PLANETARY_SWARM_PROFILES.find(x=>x.id==='balanced'),exact=Math.min(...Object.entries(profile.roles).filter(([,v])=>v>0).map(([role,v])=>donor.roles[role]/v));
   const capitalKg=Math.min(wanted-mass(r)-immature(r),mass(donor)*.1,exact*.5);if(capitalKg<1e6)continue;const reserveKg=Math.min(safeReserve(donor)*.1,capitalKg*.1),l=ensureLink(donor,t.id,capitalKg*1.3);if(!l)continue;
   const travel=l.distanceKm/M.linkTravelKmPerSecond,carriedFuelKg=capitalKg*M.upkeepFuelKgPerTissueKgSecond*(travel+2700),cargo=capitalKg+carriedFuelKg+reserveKg;fuel(donor,carriedFuelKg+cargo*l.distanceKm*M.freightFuelPerKgKm);
   attempt('planetary-metabolism-found',{linkId:l.id,fromId:donor.theaterId,capitalKg,profile:'balanced',fuelKg:carriedFuelKg,reserveKg},'Reinforce missing, destroyed or insufficient local bodies with actual neighboring mature anatomy, loaded freight and paid travel maintenance.');
  }
 }
 function supplyAndFleet(p){if(fleetPlan.length<3)fleetPlan=chooseFleetPlan(p);const critical=criticalSupply(p),cradleIds=new Set(s.planetaryInvasion.cradles.map(c=>c.theaterId));
  // Recovery precedes new fleet investment, and cannot silently move an old cradle.
  // Exhausted oceans are not an endless sink for the last continental launch funds.
  const recovery=nodes().filter(r=>critical.has(r.theaterId)&&mass(r)>0).sort((a,b)=>Number(cradleIds.has(b.theaterId))-Number(cradleIds.has(a.theaterId)));
  for(const r of recovery){const demand=upkeep(r)+routeUpkeep(r.theaterId);fuel(r);if(r.fuelKg+r.reserveKg>demand*300||inFlight(r.theaterId))continue;const donors=byId.get(r.theaterId).neighborIds.map(node).filter(Boolean).sort((a,b)=>safeReserve(b)-safeReserve(a)),d=donors[0];if(!d)continue;const amountKg=Math.min(safeReserve(d)*.2,Math.max(0,demand*600-r.fuelKg-r.reserveKg));if(amountKg<1)continue;const l=ensureLink(d,r.theaterId,amountKg);if(l&&fuel(d,amountKg*l.distanceKm*M.freightFuelPerKgKm))attempt('planetary-metabolism-ship',{linkId:l.id,fromId:d.theaterId,kind:'reserve',amountKg},'Send bounded actual maintenance reserve to an existing cradle, remaining source, coverage body or paid construction endpoint.');}
  const paidIn=domainId=>sum(s.planetaryInvasion.cradles.filter(c=>byId.get(c.theaterId).domainId===domainId).map(c=>c.structureKg+c.fuelKg)),total=()=>sum(s.planetaryInvasion.cradles.map(c=>c.structureKg+c.fuelKg));
  function buy(r,need){if(!r||r.operatingFactor<.999||need<1)return false;let amountKg=Math.min(Math.max(1e6,need),safeReserve(r)/(1+.7*M.processingFuelKgPerRawKg));if(amountKg<1e6)return false;if(!fuel(r,amountKg*.7*M.processingFuelKgPerRawKg))return false;amountKg=Math.min(amountKg,safeReserve(r));if(amountKg<1e6)return false;return attempt('planetary-invasion-grow-fleet',{theaterId:r.theaterId,amountKg},'Fund the actual remaining fleet from supplied local reserve, preserving native maintenance and paid maturation fuel. Three continental minima are separate from the total target; equal thirds are not required.');}
  for(const plan of fleetPlan){const need=Math.max(0,plan.minimumKg-paidIn(plan.domainId));if(need<=1)continue;const choices=[node(plan.theaterId),...nodes().filter(r=>byId.get(r.theaterId).domainId===plan.domainId&&r.theaterId!==plan.theaterId).sort((a,b)=>safeReserve(b)-safeReserve(a))].filter(Boolean);for(const r of choices){const left=Math.max(0,plan.minimumKg-paidIn(plan.domainId));if(left<=1)break;buy(r,left);}}
  if(inhabited.filter(id=>paidIn(id)>=p.fleetTargetKg*.1).length>=3){const fundedDomains=new Set(s.planetaryInvasion.cradles.map(c=>byId.get(c.theaterId).domainId)),choices=nodes().filter(r=>inhabited.includes(byId.get(r.theaterId).domainId)&&r.operatingFactor>=.999).sort((a,b)=>Number(cradleIds.has(b.theaterId))-Number(cradleIds.has(a.theaterId))||Number(fundedDomains.has(byId.get(b.theaterId).domainId))-Number(fundedDomains.has(byId.get(a.theaterId).domainId))||safeReserve(b)-safeReserve(a));for(const r of choices){const left=Math.max(0,p.fleetTargetKg-total());if(left<=Math.max(1,p.fleetTargetKg*1e-10))break;buy(r,left);}}
 }
 const stopSignal=signal=>{interrupted=signal;};process.on('SIGTERM',stopSignal);process.on('SIGINT',stopSignal);
 try {
  assert.equal(s.ending,null,'Never clear or repurpose a terminal ending.');assert(s.planetaryInvasion&&s.planetaryMetabolism&&s.planetaryWar,'Continue an existing planetary invasion.');
  checkpoint('start');let {p,v}=observe();assert(p.war.organizedPlanetaryResistanceBroken??p.war.defeated,`Entry refused: organized resistance is not defeated. ${p.war.reason}`);
  fleetPlan=chooseFleetPlan(p);const harvestQuote=quote('planetary-invasion-harvest-start',{commitment:'resupply',confirm:true});
  write('plan.json',{at:s.elapsed,war:p.war,harvestQuote,fleetTargetKg:p.fleetTargetKg,fleetPlan:fleetPlan.map(r=>({...r,quote:quote('planetary-invasion-grow-fleet',{theaterId:r.theaterId,amountKg:r.targetKg})})),identityEvidence:identityEvidence(p),costRules:{sourcePolicy:'The native standing controller quotes and applies only its existing consumption-policy owner. Rejections remain blockers.',harvest:'Use resupply for new orders: 60% reserve, 25% fuel, 15% waste; existing paid expansion orders retain their commitment.',fleet:'70% structure, 30% fuel. Maturation consumes unspent local freight/synapse work and 0.008 fuel/kg. Maintain actual existing cradle locations; after three continental 10% minima, fund the remaining total wherever actual supplied local reserve is available.',body:'Paid neighboring balanced founders retain at least half each role and a travel/maintenance pack.',coverage:'Each inhabited continent still needs one million maintained km²; actual 500,000 kg/km², supplied for at least 120 native seconds.'}});
  while(s.elapsed-started<seconds&&Date.now()-wall<wallSeconds*1000){
   if(interrupted){reason=`interrupted by ${interrupted}; actual checkpoint preserved`;break;}
   if(s.event)throw Error(`Native story decision ${s.event.id} requires an explicit policy; no choice selected.`);
   if(s.lifeStory?.pending)command('life-story-defer',{},'Defer the optional memory without choosing an identity or story outcome.');
   if(s.ending){assert.equal(s.ending.kind,'planetary-devouring');reason='earned planetary devouring launch complete';break;}
   if(s.elapsed>=nextReview){
    ({p,v}=observe());if(!(p.war.organizedPlanetaryResistanceBroken??p.war.defeated))throw Error(`Organized resistance returned: ${p.war.reason}`);
    if(!s.planetaryInvasion.harvestOrder.enabled)assert(attempt('planetary-invasion-harvest-start',{commitment:'resupply',confirm:true},'Authorize native world cleanup only after actual organized resistance is defeated. Protected identities remain untouched.'),'Native world-harvest authorization is blocked.');
    manageAttentionAndWarnings(v,p);const policyRecoveryTheater=recoverPolicyReserve(p,v.harvestOrder);maintainBodies(p,policyRecoveryTheater);repairRoutes(p);reinforce(p);supplyAndFleet(p);
    const current=campaignView().proof;
    if(current.ready){const launchQuote=quote('planetary-invasion-launch',{});assert(launchQuote.ok,'Ready proof must also pass the current native launch quote.');const preLaunch=checkpoint('pre-launch');write('pre-launch-proof.json',current);write('pre-launch-manifest.json',{kind:provenance.kind,sha256:preLaunch.sha256,at:s.elapsed,sourceFingerprint,sourceFiles,runnerSha256:provenance.runnerSha256,parent,resourceGrants:[],bodyGrants:[],authorityGrants:[],endingCleared:false,launchQuote});command('planetary-invasion-launch',{},'Launch only after preserving an immutable actual ready checkpoint and its native proof; no ending is cleared or recreated.',launchQuote);reason='earned planetary devouring launch complete';observe();break;}
    const identity=identityEvidence(current),remaining=current.remainder,eligiblePeople=remaining.theaters.population+remaining.theaters.captured+remaining.theaters.displaced+remaining.named.independentPopulation+remaining.named.captured+remaining.named.displaced+sum(remaining.nativeRemainders.map(r=>r.availablePopulation+r.captured+r.displaced)),onlyProtected=current.sourceExhaustion.complete&&remaining.totals.independentEarthAndTransitPeople>0&&eligiblePeople===0;
    if(onlyProtected){write('identity-blockers.json',identity);reason='blocked: remaining independent identities or passenger owners require an explicit native outcome; no identity decision was selected';break;}
    if(s.elapsed-lastProgressAt>=240){reason='blocked: no material, anatomy, freight, combat, coverage or fleet progress for 240 native seconds';break;}
    nextReview=s.elapsed+reviewSeconds;
   }
   if(s.speed!==1)command('speed',{value:1},'Use exact native 0.25-second advancement, independent of the saved display speed.');if(s.paused)command('pause',{},'Resume ordinary native simulation without skipping any microstep.');const before=s.elapsed;step(s,.25);controllerReceipt();assert(Math.abs(s.elapsed-before-.25)<1e-7,'Native advancement stopped or changed its exact 0.25-second step; preserve the decision or blocker.');
  }
  if(Date.now()-wall>=wallSeconds*1000&&!s.ending&&!interrupted&&!reason.startsWith('blocked:'))reason='wall budget reached; unfinished actual checkpoint preserved';
 } catch(e){reason=`blocked: ${e.message}`;failures.push({message:e.message,stack:e.stack});}
 finally {
  process.off('SIGTERM',stopSignal);process.off('SIGINT',stopSignal);
  try{observe();}catch(e){failures.push({message:`Final proof: ${e.message}`});}
  const final=checkpoint('final');let exactRestore=false;try{assert.deepEqual(restoreGame(JSON.parse(fs.readFileSync(path.join(output,'final.json')))),s);exactRestore=true;}catch(e){failures.push({message:`Final exact restoration: ${e.message}`});}
  const sourceFilesAtEnd=sourceManifest(),sourceStable=sha256(JSON.stringify(sourceFilesAtEnd))===sourceFingerprint;if(!sourceStable)failures.push({message:'Source changed during the run; preserve this evidence, but it is not final-runtime acceptance.'});
  if(lastProof){write('proof.json',lastProof);write('identity-blockers.json',identityEvidence(lastProof));}
  const used=process.cpuUsage(cpu),summary={stage:'world-harvest',kind:provenance.kind,start,parent,sourceFiles,sourceFingerprint,sourceSha256:sha256(raw),runnerSha256:provenance.runnerSha256,finalSha256:final.sha256,sourceStable,sourceFilesAtEnd:sourceStable?undefined:sourceFilesAtEnd,initialNativeSeconds:started,finalNativeSeconds:s.elapsed,nativeSeconds:s.elapsed-started,computeSeconds:(Date.now()-wall)/1000,cpuSeconds:(used.user+used.system)/1e6,resourceGrants:[],bodyGrants:[],authorityGrants:[],endingCleared:false,exactRestore,reason,commands,rejectedQuotes,commandFailures,observations,checkpoints,failures,fleetPlan,ending:s.ending,complete:s.ending?.kind==='planetary-devouring',protectedIdentityDecisions:[]};write('summary.json',summary);
  console.log(JSON.stringify({output,reason,nativeSeconds:summary.nativeSeconds,computeSeconds:summary.computeSeconds,commands:commands.length,complete:summary.complete,exactRestore,sourceStable,finalSha256:final.sha256,last:observations.at(-1)},null,2));return summary;
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const args=Object.fromEntries(process.argv.slice(2).map(arg=>{assert(arg.startsWith('--')&&arg.includes('='),'Arguments use --name=value.');const i=arg.indexOf('=');return [arg.slice(2,i),arg.slice(i+1)];}));
 for(const key of Object.keys(args))assert(['start','output','seconds','wall'].includes(key),`Unknown argument ${key}`);
 const result=runWorldHarvestProbe(args);if(result.failures.length||result.reason.startsWith('blocked:'))process.exitCode=1;
}
