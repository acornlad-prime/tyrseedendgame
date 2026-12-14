/** Earned remaining-world replay. Public actions only; no assistance or time jumps. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,appendFileSync,renameSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {fingerprintFiles,sha256,administration} from './cleanup-progression-v070.mjs';
export const INPUT='artifacts/browser-checkpoints/sha256/bf66a6b4c57c03a1d80fd28d1054e864e3d813127e357cf625ad65708976bf50/save.json';
export const INPUT_SHA='bf66a6b4c57c03a1d80fd28d1054e864e3d813127e357cf625ad65708976bf50';
export const POLICY={id:'world-tail-v070-policy-1',endpoint:'Native first invasion-wave launch quote ready; all named sources and independent people resolved; exact restore and native material/source/population invariants.',microstepSeconds:.25,clock:'Set public 1× control before advancing; realtime input differs from native elapsed at other speeds.',assistance:[],unknownContacts:'All six unknown contacts get paid native reconnaissance. Four absent regions grow 10,000 kg infiltration, retaining their original role mix. Australia waits for its existing paid billion-kg brood. Southern Cone uses existing infiltration. No hidden target is attacked before discovery.',survey:'Use UI half available infiltration and 10% local fuel, at least 1,000 kg infiltration. Larger tissue does not shorten route time.',conquest:'Known unheld sources use UI default assault/infiltration/boundary and 25% fuel. One conquest per theater at a time, in native source order. Bracken uses its actual native owner and paid approach.',garrisons:'Each remaining named source receives a separately paid manual garrison using UI quarter free boundary after artery guards and 5% fuel. They are not owned by the standing cleanup order and are kept supplied through endpoint.',clearance:'Before world harvest, explicitly pursue observed local defenders with 100 times observed capital, at least 1,000 kg assault, capped to half local assault; boundary quarter assault capped to quarter local defense; 25% local fuel.',cleanup:'After organized resistance clears, authorize one resupply world harvest with native controller cadence and exact native subactions. No invented manual review delay. Explicit Antarctic remainder capture and processing uses UI half free boundary and exact one-person pool.',support:'Native marine-circulation is bought at Southeast Asia. Preserve local fuel and existing organs. Stop on an unhandled funding, source-policy, protected identity or story decision.',polling:'Check state after every actual native quarter-step. Player review entries are actionable decisions, not elapsed polling or native controller reviews. Human clicks unknown.'};
const active=o=>['deploying','fighting','custody','returning'].includes(o?.status);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
export async function runWorldTail({runtimeRoot=process.cwd(),inputRoot=process.cwd(),output,maxNativeSeconds=7200,maxComputeMs=600000,resume=null}={}){
 assert(output&&!existsSync(output),'Fresh evidence directory required');assert(maxNativeSeconds<=7200&&maxComputeMs<=600000);mkdirSync(output,{recursive:true});
 const raw=readFileSync(resolve(inputRoot,INPUT));assert.equal(sha256(raw),INPUT_SHA);
 const source={commit:execFileSync('git',['-C',runtimeRoot,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),...fingerprintFiles(resolve(runtimeRoot,'src'))};
 const imp=async f=>import(pathToFileURL(resolve(runtimeRoot,'src',f)));
 const E=await imp('engine.js'),T=await imp('planetary-theaters.js'),M=await imp('planetary-metabolism.js'),W=await imp('planetary-war.js'),S=await imp('planetary-starter-budget.js');
 const prior=resume?JSON.parse(readFileSync(join(resume,'result.json'))):null;
 if(prior){assert.equal(prior.inputSha256,INPUT_SHA);assert.equal(prior.source.sha256,source.sha256);assert.equal(prior.completed,false);}
 const s=E.restoreGame(resume?JSON.parse(gunzipSync(readFileSync(join(resume,'terminal.json.gz')))):JSON.parse(raw));
 const initialElapsed=112460.75,segmentStart=s.elapsed,events=[],t0=performance.now(),timings={nativeMs:0,reviewMs:0,commandMs:0,checkpointMs:0};
 let reason='running',error=null,steps=0,polls=0,lastCheckpoint=0,lastTrace=-Infinity,lastProgress=0,previousSignature=null,launchedOrder=!!s.planetaryInvasion.harvestOrder.enabled,seenReceipts=new Set(),milestones={},initial;
 const elapsed=()=>s.elapsed-initialElapsed,segmentElapsed=()=>s.elapsed-segmentStart;
 const emit=(kind,data={})=>{const row={sequence:events.length+1,kind,nativeSeconds:elapsed(),...data};events.push(row);appendFileSync(join(output,'trace.jsonl'),JSON.stringify(row)+'\n');return row;};
 const atomic=(name,data)=>{writeFileSync(join(output,name+'.tmp'),data);renameSync(join(output,name+'.tmp'),join(output,name));};
 const save=()=>{const t=performance.now();atomic('checkpoint.json.gz',gzipSync(JSON.stringify({kind:'earned-world-tail-v070',inputSha256:INPUT_SHA,sourceSha256:source.sha256,policy:POLICY,assistance:[],state:s})));lastCheckpoint=performance.now();timings.checkpointMs+=lastCheckpoint-t;};
 const snapshot=()=>{const w=T.planetaryWorldRemainderProof(s),war=W.planetaryWarDefeatProof(s);return {elapsed:s.elapsed,world:{totals:w.totals,theaters:w.theaters,named:{population:w.named.population,captured:w.named.captured,displaced:w.named.displaced,feedstockKg:w.named.feedstockKg,protectedPopulation:w.named.protectedPopulation},nativeRemainders:w.nativeRemainders},named:T.planetaryTheaterNamedSites(s).map(x=>({...x,garrison:M.planetaryNamedGarrison(s,x.siteId)})),war,pending:s.planetaryWar.assaults.filter(active).map(o=>({id:o.id,kind:o.kind,status:o.status,sourceTheaterId:o.sourceTheaterId,siteId:o.strongholdSiteId,targetNativeGroupId:o.targetNativeGroupId,progressKm2:o.progressKm2,capturedPeople:o.capturedPeople,travelProgressSeconds:o.travelProgressSeconds,reason:o.reason})),broods:Object.values(s.planetaryMetabolism.nodes).flatMap(b=>b.broods.map(o=>({theaterId:b.theaterId,...o}))),order:{enabled:launchedOrder,reviewCount:s.planetaryInvasion.harvestOrder.reviewCount,counters:s.planetaryInvasion.harvestOrder.counters,lastReason:s.planetaryInvasion.harvestOrder.lastReason,reasons:s.planetaryInvasion.harvestOrder.lastReasons,nodes:s.planetaryInvasion.harvestOrder.nodes}};};
 const review=(label,data={})=>{emit('player-review',{label,...data});};
 const quote=(action,payload)=>{const t=performance.now(),q=E.quotePlanetaryInvasion(s,action,payload);timings.reviewMs+=performance.now()-t;emit('player-quote',{action,payload,quote:q});return q;};
 const command=(action,payload,intent,knownQuote=null)=>{review(intent,{action,payload});const q=knownQuote||quote(action,payload);assert(q?.ok,`${action}: ${q?.reason||q?.message}`);emit('player-intent',{intent,action,payload});const t=performance.now(),before=s.elapsed,r=E.act(s,action,payload);timings.commandMs+=performance.now()-t;emit('player-command',{action,payload,result:r});assert(r?.ok,`${action}: ${r?.message||r?.reason}`);assert.equal(s.elapsed,before);return r;};
 const available=(id)=>{const b=s.planetaryMetabolism.nodes[id],hasArtery=s.planetaryMetabolism.links.some(l=>[l.fromId,l.toId].includes(id));return {...b,arteryGuardKg:hasArtery?b.roles.defense*.5:0};};
 const marker=(id,data={})=>{if(milestones[id]===undefined){milestones[id]=elapsed();emit('milestone',{id,...data});console.log(JSON.stringify({status:'milestone',id,nativeSeconds:elapsed(),computeMs:performance.now()-t0}));}};
 const issued=new Set();
 const strategy=()=>{
  polls++;
  const named=T.planetaryTheaterNamedSites(s);assert(!named.some(x=>x.discovered&&x.protectedPopulation>0),'Protected identities discovered: explicit decision required');
  if(s.event||s.lifeStory?.pending||s.ending)throw new Error('Native story, life or ending decision requires explicit handling: '+JSON.stringify({event:s.event,lifeStory:s.lifeStory?.pending,ending:s.ending}));
  // Prepare actual new tissue without reallocating existing support bodies.
  for(const id of [...new Set(named.filter(x=>!x.discovered).map(x=>x.theaterId))]){
   const b=s.planetaryMetabolism.nodes[id];assert(b,`No arrived local body in ${id}`);
   if(id==='as_southeast'&&!b.expressions.some(x=>x.id==='marine-circulation'))command('planetary-metabolism-adapt',{theaterId:id,capability:'marine-circulation'},'Pay for the local marine survey adaptation');
   const recon=s.planetaryWar.assaults.find(o=>active(o)&&o.kind==='recon'&&o.targetTheaterId===id);if(recon)continue;
   if(b.roles.infiltration<2000){if(!b.broods.some(o=>o.roles.infiltration>0))command('planetary-metabolism-grow',{theaterId:id,role:'infiltration',amountKg:10000},'Grow paid infiltration while preserving existing body roles');continue;}
   command('planetary-recon',{theaterId:id,infiltrationKg:Math.floor(b.roles.infiltration*.5),fuelKg:Math.floor(b.fuelKg*.1)},'Survey one region’s unknown contact grounds with its native default budget');
  }
  if(named.every(x=>x.discovered))marker('all-six-surveys-discovered');
  // Pay garrisons independently, before control when native travel permits it.
  for(const x of named.filter(x=>x.discovered&&(x.population+x.captured+x.displaced>0||x.feedstockKg>1))){
   const g=M.planetaryNamedGarrison(s,x.siteId);if(g.reservationId||g.supplied)continue;
   const b=available(x.theaterId);command('planetary-invasion-garrison',{theaterId:x.theaterId,siteId:x.siteId,defenseKg:Math.floor((b.roles.defense-b.arteryGuardKg)*.25),fuelKg:Math.floor(b.fuelKg*.05)},'Station an independently paid exact-site garrison');
  }
  for(const id of [...new Set(named.filter(x=>x.discovered&&!x.controlled&&(x.population+x.captured+x.displaced>0||x.feedstockKg>1)).map(x=>x.theaterId))]){
   if(s.planetaryWar.assaults.some(o=>active(o)&&o.kind==='assault'&&o.sourceTheaterId===id))continue;
   const x=named.find(x=>x.theaterId===id&&x.discovered&&!x.controlled&&(x.population+x.captured+x.displaced>0||x.feedstockKg>1));
   command('planetary-assault',{sourceTheaterId:id,targetTheaterId:id,strongholdSiteId:x.siteId,objective:'territory',...S.planetaryAssaultStarter(available(id),{includeArea:false})},x.siteId==='abyss'?'Defeat Bracken’s actual Mid-Atlantic local body':'Conquer the discovered named stronghold through native combat');
  }
  const war=W.planetaryWarDefeatProof(s);
  if(war.namedStrongholds.length===0)marker('all-nine-human-strongholds-secured');
  // Named native defenders are real forces, not swept out by a source policy.
  if(!launchedOrder)for(const id of Object.keys(s.planetaryMetabolism.nodes)){
   if(s.planetaryWar.assaults.some(o=>active(o)&&o.kind==='assault'&&o.sourceTheaterId===id))continue;
   const target=W.planetaryWarNativePursuitTargets(s,id).find(x=>!x.committed);if(!target)continue;
   const b=available(id),assaultKg=Math.min(b.roles.assault*.5,Math.max(1000,target.capitalKg*100)),defenseKg=Math.min(b.roles.defense*.25,assaultKg*.25);
   command('planetary-assault',{sourceTheaterId:id,targetTheaterId:id,objective:'pursuit',targetNativeGroupId:target.id,targetSiteId:target.siteId,assaultKg,infiltrationKg:0,defenseKg,fuelKg:Math.floor(b.fuelKg*.25)},'Clear an actually observed local native defender');
  }
  // The native regional remainder contains one real person, not a rounding error.
  const ant=T.planetaryNativeRemainderView(s,'antarctica'),antOps=s.planetaryWar.assaults.filter(o=>active(o)&&o.sourceDomainId==='antarctica');
  if(ant.population>0&&!antOps.length){const b=available('an_refuges'),defenseKg=Math.floor((b.roles.defense-b.arteryGuardKg)*.5);command('planetary-roundup',{theaterId:'an_refuges',sourceTheaterId:'an_refuges',targetTheaterId:'an_refuges',sourceDomainId:'antarctica',peopleSource:'population',people:ant.availablePopulation,defenseKg,fuelKg:Math.floor(b.fuelKg*.1)},'Capture the explicit one-person Antarctic native remainder');}
  if(ant.captured>0&&antOps.some(o=>o.status==='custody')){const b=s.planetaryMetabolism.nodes.an_refuges;if(!b.processingOrder||b.processingOrder.processedPeople>=b.processingOrder.requestedPeople)command('planetary-metabolism-process',{theaterId:'an_refuges',sourceDomainId:'antarctica',people:ant.captured,confirm:true},'Explicitly process the exact Antarctic native custody remainder');}
  if(ant.population+ant.captured+ant.displaced===0)marker('antarctic-person-resolved');
  if(war.organizedPlanetaryResistanceBroken&&!launchedOrder){command('planetary-invasion-harvest-start',{commitment:'resupply',confirm:true},'Authorize actual world cleanup after organized resistance is broken');launchedOrder=true;marker('world-harvest-started');}
  if(war.defeated)marker('all-human-resistance-defeated');
  const abyss=named.find(x=>x.siteId==='abyss');if(abyss.controlled)marker('bracken-holding-secured');if(abyss.controlled&&abyss.feedstockKg<=1)marker('bracken-source-exhausted');
 };
 try{
  atomic('executed-runner.mjs',readFileSync(fileURLToPath(import.meta.url)));atomic('policy.json',JSON.stringify(POLICY,null,2));atomic('initial.json.gz',gzipSync(JSON.stringify(s)));initial=snapshot();emit('provenance',{source,inputSha256:INPUT_SHA,instrumentSha256:sha256(readFileSync(fileURLToPath(import.meta.url))),policy:POLICY,resume:prior?{resultSha256:sha256(readFileSync(join(resume,'result.json'))),terminalSha256:sha256(readFileSync(join(resume,'terminal.json.gz'))),nativeSeconds:prior.nativeSeconds}:null});save();
  while(reason==='running'){
   strategy();
   const current=snapshot(),signature=sha256({named:current.named.map(x=>({id:x.siteId,discovered:x.discovered,controlled:x.controlled,population:x.population,captured:x.captured,stock:x.feedstockKg,garrison:{arrived:x.garrison.arrived}})),pending:current.pending,broods:current.broods,totals:current.world.totals,war:current.war});
   if(signature!==previousSignature){previousSignature=signature;lastProgress=elapsed();}
   if(current.world.totals.independentEarthAndTransitPeople===0&&current.world.named.feedstockKg<=1&&current.war.defeated){const q=quote('planetary-invasion-launch',{confirm:true});if(q.ok){marker('first-wave-quote-ready',{quote:q});reason='completed';break;}emit('endpoint-blocker',{quote:q});throw new Error('All broad source objectives resolved but first-wave quote is blocked: '+q.reason);}
   if(elapsed()-lastProgress>=180){reason='no-objective-progress';emit('blocker',{snapshot:current});break;}
   if(segmentElapsed()+.25>maxNativeSeconds){reason='native-budget';break;}if(performance.now()-t0>=maxComputeMs){reason='compute-budget';break;}
   if(s.speed!==1){const r=E.act(s,'speed',{value:1});emit('control',{action:'speed',payload:{value:1},result:r});assert(r.ok);}
   if(s.paused){const r=E.act(s,'pause');emit('control',{action:'unpause',result:r});assert(r.ok);}
   if(!E.canAdvanceRealtime(s)){reason='native-decision';emit('blocker',{event:s.event,pending:s.lifeStory?.pending,ending:s.ending});break;}
   const before=s.elapsed,t=performance.now(),dt=E.realtimeStepSeconds(s);assert.equal(dt,.25);E.advanceRealtime(s,dt);timings.nativeMs+=performance.now()-t;steps++;assert.equal(s.elapsed-before,.25);
   for(const r of s.planetaryInvasion.harvestOrder.lastReceipts||[]){const key=JSON.stringify(r);if(!seenReceipts.has(key)){seenReceipts.add(key);emit('native-subaction',{receipt:r});}}
   if(elapsed()-lastTrace>=30){emit('progress',{snapshot:snapshot()});lastTrace=elapsed();}
   if(performance.now()-lastCheckpoint>=5000){save();console.log(JSON.stringify({status:'progress',nativeSeconds:elapsed(),computeMs:performance.now()-t0,remainingPeople:current.world.totals.independentEarthAndTransitPeople,namedStockKg:current.world.named.feedstockKg,unknown:current.named.filter(x=>!x.discovered).length,strongholds:current.war.namedStrongholds.length}));}
  }
 }catch(e){reason='exception';error=String(e.stack||e);emit('failure',{error});}
 finally{if(!s.paused){const result=E.act(s,'pause');emit('control',{action:'pause',result});}save();atomic('terminal.json.gz',gzipSync(JSON.stringify(s)));}
 let validation;try{assert.deepEqual(E.restoreGame(JSON.parse(JSON.stringify(s))),s);const proof=M.planetaryMetabolismProof(s,{planetaryWarHarvestAccess:W.planetaryWarHarvestAccess});assert(proof.conserved);validation={exactRestore:true,materialConserved:proof.conserved,inputKg:proof.inputKg,heldKg:proof.heldKg,spentKg:proof.spentKg,balanceErrorKg:proof.balanceErrorKg,world:T.planetaryWorldRemainderProof(s)};}catch(e){validation={error:String(e.stack||e)};error||=validation.error;reason='validation-failure';}
 assert.equal(fingerprintFiles(resolve(runtimeRoot,'src')).sha256,source.sha256,'Source changed during run');assert.equal(sha256(readFileSync(resolve(inputRoot,INPUT))),INPUT_SHA);
 const result={kind:'earned-world-tail-v070',completed:reason==='completed',reason,error,rightCensored:reason!=='completed',inputSha256:INPUT_SHA,source,instrumentSha256:sha256(readFileSync(fileURLToPath(import.meta.url))),policy:POLICY,initialElapsed,segmentStart,terminalElapsed:s.elapsed,nativeSeconds:elapsed(),segmentNativeSeconds:segmentElapsed(),steps,polls,computeMs:performance.now()-t0,timings,limits:{maxNativeSeconds,maxComputeMs},milestones,administration:administration(events),nativeControllerReviewCount:s.planetaryInvasion.harvestOrder.reviewCount-(initial.order.reviewCount||0),initial,terminal:snapshot(),validation,resume:prior?{resultSha256:sha256(readFileSync(join(resume,'result.json'))),priorNativeSeconds:prior.nativeSeconds}:null,assistance:[],humanClicks:null,scope:'Disposable earned continuation from bf66, all remaining contact grounds and sources through actual first invasion-wave quote readiness. Native engine quarter-steps, no browser or sleep. No claim that the live campaign advanced.'};
 atomic('result.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({status:'finished',reason,nativeSeconds:elapsed(),computeMs:result.computeMs,milestones,error}));return result;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const a=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));await runWorldTail({...a,maxNativeSeconds:Number(a.maxNativeSeconds||7200),maxComputeMs:Number(a.maxComputeMs||600000)});}
