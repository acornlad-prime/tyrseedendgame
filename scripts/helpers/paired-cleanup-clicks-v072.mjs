/** One earned, actually completed Qatar episode in each unmodified browser build.
 * Browser interactions are counted by the parent harness, never inferred here.
 * Native time controls are separate from gameplay setup/review/commit controls.
 */
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const CLEANUP_CASE = Object.freeze({
 inputSha256:'095c90b11b28bb51091a09881e7585dc4d33eaf0ef352b255123e3a37d13fbd3',
 theaterId:'as_west',siteId:'saltfront',sourceKeys:['named:saltfront'],
 people:3700000,sourceKg:50000,garrisonKg:1000000000,
 objective:'Resolve the known Qatar source: consume its 50,000 kg finite ecological stock and explicitly authorized 3,700,000 ordinary residents, finish this local work, and preserve the inherited stationed garrison.',
 endpoint:'Qatar recorded and executable stock, resident, displaced and captive pools are zero; 3,700,000 people consumed; 50,000 kg withdrawn; no new pending local duty; original 1,000,000,000 kg garrison remains stationed and supplied; staged authorization stopped.',
 strategy:'Unmodified v0.67.1 uses its working manual capture, feeding and processing controls; current uses its working bounded staged order. Existing valid browser defaults are retained, with no gratuitous edits, cancellation or reopening. Different actual force/fuel costs and native durations are disclosed.',
});
const T=CLEANUP_CASE.theaterId,S=CLEANUP_CASE.siteId;
const active=o=>['deploying','fighting','custody','returning'].includes(o?.status);
const copy=x=>structuredClone(x);
const json=x=>JSON.parse(JSON.stringify(x));
const sum=xs=>xs.reduce((n,x)=>n+(x||0),0);
export async function cleanupRuntime(runtimeRoot){
 const module=name=>import(pathToFileURL(resolve(runtimeRoot,'src',name+'.js')));
 const [engine,theaters,metabolism,war,living]=await Promise.all(['engine','planetary-theaters','planetary-metabolism','planetary-war','living-planet'].map(module));
 return {engine,theaters,metabolism,war,living};
}
export function cleanupSnapshot(state,api){
 const named=api.theaters.planetaryTheaterNamedSites(state,T).find(x=>x.siteId===S);
 assert(named,'The earned Qatar native owner must exist');
 const body=state.planetaryMetabolism.nodes[T],garrison=api.metabolism.planetaryNamedGarrison(state,S);
 const operations=state.planetaryWar.assaults.filter(o=>o.sourceTheaterId===T&&o.strongholdSiteId===S);
 const pending=operations.filter(active).map(o=>({kind:o.kind,id:o.id,status:o.status,capturedPeople:o.capturedPeople,requestedPeople:o.requestedPeople}));
 const harvest=body.standingHarvest,processing=body.processingOrder;
 if(harvest?.sourceSiteId===S&&harvest.enabled&&harvest.limitKg>harvest.processedKg)pending.push({kind:'feeding',remainingKg:harvest.limitKg-harvest.processedKg});
 if(processing?.sourceSiteId===S&&processing.requestedPeople>processing.processedPeople)pending.push({kind:'processing',remainingPeople:processing.requestedPeople-processing.processedPeople});
 if(garrison.reservationId&&(!garrison.arrived||garrison.returnAt!==null))pending.push({kind:'garrison-transit',reservationId:garrison.reservationId,returnAt:garrison.returnAt});
 if(garrison.pendingSupplyKg>0)pending.push({kind:'garrison-supply',remainingKg:garrison.pendingSupplyKg});
 return {elapsed:state.elapsed,paused:state.paused,source:{siteId:S,theaterId:T,name:named.name,controlled:named.controlled,population:named.population,displaced:named.displaced,captured:named.captured,consumed:named.consumed,stockKg:named.feedstockKg,executableStockKg:api.living.livingPlanetAvailableFeedstock(state,S),withdrawnKg:named.withdrawnKg,protectedPeople:named.protectedPopulation},namedLedger:copy(state.planetaryTheaters.namedSites[S]),garrison,operations:copy(operations),pending,body:{reserveKg:body.reserveKg,fuelKg:body.fuelKg,roles:copy(body.roles),standingHarvest:copy(harvest),processingOrder:copy(processing)},controller:{enabled:!!state.planetaryInvasion.harvestOrder.enabled,stopping:!!state.planetaryInvasion.harvestOrder.stopping,scope:copy(state.planetaryInvasion.harvestOrder.scope??null),nodes:copy(state.planetaryInvasion.harvestOrder.nodes),receipts:copy(state.planetaryInvasion.harvestOrder.lastReceipts||[])}};
}
export function assertCleanupInitial(snapshot){
 assert.equal(snapshot.paused,true);
 assert.deepEqual(snapshot.source,{siteId:S,theaterId:T,name:'Qatar desalination region',controlled:true,population:3700000,displaced:0,captured:0,consumed:0,stockKg:50000,executableStockKg:50000,withdrawnKg:0,protectedPeople:0});
 assert.equal(snapshot.garrison.defenseKg,CLEANUP_CASE.garrisonKg);
 assert.equal(snapshot.garrison.reservationId,'planetary-combat-1809');
 assert(snapshot.garrison.arrived&&snapshot.garrison.supplied);
 assert.equal(snapshot.garrison.returnAt,null);
 assert.deepEqual(snapshot.pending,[]);
 assert.equal(snapshot.controller.enabled,false);
 assert.equal(snapshot.controller.stopping,false);
}
export function assertCleanupEndpoint(initial,terminal){
 assert.equal(terminal.paused,true);
 for(const key of ['population','displaced','captured','stockKg','executableStockKg','protectedPeople'])assert.equal(terminal.source[key],0,`Actual Qatar ${key} must be zero`);
 assert.equal(terminal.source.controlled,true);
 assert.equal(terminal.source.consumed-initial.source.consumed,CLEANUP_CASE.people);
 assert.equal(terminal.source.withdrawnKg-initial.source.withdrawnKg,CLEANUP_CASE.sourceKg);
 assert.equal(terminal.namedLedger.flows.population.capture-initial.namedLedger.flows.population.capture,CLEANUP_CASE.people);
 assert.equal(terminal.namedLedger.flows.captured.consume-initial.namedLedger.flows.captured.consume,CLEANUP_CASE.people);
 assert.deepEqual(terminal.pending,[],'Capture, processing and feeding must actually finish');
 for(const key of ['reservationId','defenseKg','arrivalAt','returnAt'])assert.equal(terminal.garrison[key],initial.garrison[key],`Inherited garrison ${key} is preserved`);
 assert(terminal.garrison.arrived&&terminal.garrison.supplied);
 assert(terminal.garrison.fuelKg<initial.garrison.fuelKg,'Stationed garrison actually pays upkeep');
 assert.equal(terminal.controller.enabled,false);
 assert.equal(terminal.controller.stopping,false);
}
export function cleanupAccounting(before,after,initial,terminal,api){
 const initialIds=new Set(before.planetaryMetabolism.reservations.map(r=>r.id));
 const reservations=after.planetaryMetabolism.reservations.filter(r=>r.sourceTheaterId===T&&!initialIds.has(r.id)).map(r=>({id:r.id,operationId:r.operationId,status:r.status,initialKg:r.initialKg,actualFuelSpentKg:r.fuelSpentKg,tissueLostKg:r.lostKg,remainingTissueKg:sum([r.assaultKg,r.infiltrationKg,r.defenseKg]),remainingFuelKg:r.fuelKg}));
 const oldOpIds=new Set(initial.operations.map(o=>o.id));
 assert.equal(reservations.length,1,'Only the actual new Qatar capture reservation is added');
 const captures=terminal.operations.filter(o=>!oldOpIds.has(o.id)&&o.kind==='roundup').map(o=>({id:o.id,status:o.status,requestedPeople:o.requestedPeople,capturedPeople:o.capturedPeople,defenseKg:o.initialMassKg,carriedFuelKg:o.initialFuelKg,reservationId:o.reservationId,initialCommitment:copy(o.initialCommitment??null)}));
 const proof=api.metabolism.planetaryMetabolismProof(after,{planetaryWarHarvestAccess:api.war.planetaryWarHarvestAccess},{displayRequest:{kind:'theater',theaterId:T}});
 assert(proof.conserved,'Own-version native material proof must conserve mass');
 const restored=api.engine.restoreGame(json(after)),restoredSnapshot=cleanupSnapshot(restored,api);
 assert.deepEqual(restoredSnapshot.source,terminal.source,'Supported restore retains the completed canonical source');
 assert.deepEqual(restoredSnapshot.namedLedger,terminal.namedLedger,'Supported restore retains exact person/source ledger');
 assert.deepEqual(restoredSnapshot.garrison,terminal.garrison,'Supported restore retains the original garrison');
 return {captures,newLocalReservations:reservations,newLocalActualFuelSpentKg:sum(reservations.map(r=>r.actualFuelSpentKg)),newLocalTissueLostKg:sum(reservations.map(r=>r.tissueLostKg)),inheritedGarrisonFuelSpentKg:initial.garrison.fuelKg-terminal.garrison.fuelKg,bodyReserveDeltaKg:terminal.body.reserveKg-initial.body.reserveKg,bodyFuelDeltaKg:terminal.body.fuelKg-initial.body.fuelKg,globalNativeTotalsDelta:Object.fromEntries(Object.keys(after.planetaryMetabolism.totals).map(k=>[k,after.planetaryMetabolism.totals[k]-before.planetaryMetabolism.totals[k]])),materialProof:{conserved:proof.conserved,inputKg:proof.inputKg,heldKg:proof.heldKg,spentKg:proof.spentKg,balanceErrorKg:proof.balanceErrorKg},canonicalRestore:true,scope:'Force and carried fuel are actual commitments, not all burned fuel. Reserved unused fuel returns on settlement. Global deltas include concurrent world upkeep/work and are not attributed wholly to Qatar. Different strategies and native durations have different real bills.'};
}
export async function runCleanupCase(c,row){
 const {stage,open,reviewForm,ready}=await import('./paired-phase-clicks-v071.mjs');
 assert(['before','after'].includes(c.arm));
 assert.equal(row.input.sha256,CLEANUP_CASE.inputSha256,'Both arms use the exact immutable earned Qatar input');
 assert.deepEqual(row.input.assistance,[]);
 const api=await cleanupRuntime(c.runtimeRoot),p=c.page,before=await c.readState(),initial=cleanupSnapshot(before,api);
 assertCleanupInitial(initial);
 const observations=[],commandsAtStart=c.commands.length,waitsAtStart=c.waits.length;
 const navigate=async()=>{const tab=p.locator('.navigation [data-tab="operations"]');if(!await tab.evaluate(e=>e.classList.contains('active')||e.getAttribute('aria-current')==='page'||e.getAttribute('aria-selected')==='true')){await tab.click();await ready(p);}const select=p.locator('[data-invasion-theater]');if(await select.inputValue()!==T){await select.selectOption(T);await ready(p);}};
 const named=()=>p.locator('[data-key="invasion-named-'+S+'"]');
 const captureReview=async(label,preview)=>{await c.capture(label+'-consequences',preview);await c.capture(label+'-commit-controls',preview.locator('.invasion-quote-actions'));};
 const commit=async(preview,action,expected)=>{const button=preview.locator(`.invasion-quote-actions [data-action="${action}"]`);assert(await button.isEnabled(),`Actual ${action} UI commitment is available`);const payload=JSON.parse(await button.getAttribute('data-life-payload'));assert.deepEqual(payload,expected,'Only the reviewed exact source and payment are committed');return c.nativeCommit(button,{action,payload});};
 const wait=async(seconds,label)=>{await c.wait({targetRef:'observed-threat',maxSeconds:seconds});const saved=await c.readState(),last=saved.advanceUntil.last;assert.equal(saved.advanceUntil.active,null);assert.equal(last.status,'budget','This is a real bounded time slice, not an invented completion condition');assert.equal(last.endedAt-last.startedAt,seconds);observations.push({surface:'Actual public Advance-until result',label,nativeSeconds:seconds,stoppedFor:last.status,condition:copy(last.condition)});return saved;};
 await stage(c,'locate Qatar cleanup objective');await navigate();
 if(c.arm==='before'){
  const stageQuote=api.engine.quotePlanetaryInvasion(copy(before),'planetary-invasion-cleanup-start',{theaterId:T,sourceKeys:CLEANUP_CASE.sourceKeys,commitment:'resupply',confirm:true});
  assert.equal(stageQuote.ok,false,'Exact baseline genuinely requires its supported manual route');
  observations.push({surface:'Exact baseline native quote',constraint:'Staged cleanup unavailable; supported manual route remains playable',reason:stageQuote.reason,attemptedUICommit:false});
  await stage(c,'review and capture Qatar residents',1);await open(c,named());await c.capture('qatar-original-native-accounts',named());
  const form=p.locator('[data-invasion-form-id="roundup-named-saltfront-population"]');await open(c,form);
  const base=JSON.parse(await form.getAttribute('data-invasion-base'));
  assert.deepEqual(base,{sourceTheaterId:T,targetTheaterId:T,strongholdSiteId:S,peopleSource:'population'});
  const fields={};for(const key of ['people','defenseKg','fuelKg'])fields[key]=Number(await form.locator(`[data-invasion-field="${key}"]`).inputValue());
  assert.equal(fields.people,CLEANUP_CASE.people);assert(fields.defenseKg>=CLEANUP_CASE.people*20&&fields.defenseKg<=initial.body.roles.defense*.5);assert(fields.fuelKg>0&&fields.fuelKg<=initial.body.fuelKg*.1);
  observations.push({surface:'Shipped manual capture defaults',fields,fieldEdits:0,reason:'Keep already-valid player defaults instead of padding the manual path with exact-value edits. The historical terminal and historical smaller fuel pack are not used.'});
  let preview=await reviewForm(c,'roundup-named-saltfront-population');await captureReview('manual-capture',preview);await commit(preview,'planetary-roundup',{...base,...fields});
  await stage(c,'review and feed exact Qatar source',2);preview=await reviewForm(c,'harvest-named-saltfront');await captureReview('manual-finite-feeding',preview);await commit(preview,'planetary-metabolism-harvest',{theaterId:T,siteId:S,confirm:true,commitment:'resupply',maxSourceKg:CLEANUP_CASE.sourceKg});
  const custody=cleanupSnapshot(await wait(.25,'Manual capture and finite feeding'),api);
  assert.equal(custody.source.population,0);assert.equal(custody.source.captured,CLEANUP_CASE.people);assert.equal(custody.source.consumed,0);assert.equal(custody.source.stockKg,0);assert(custody.operations.some(o=>o.status==='custody'),'Captives are actually alive in paid custody before processing');
  await stage(c,'review and process completed Qatar custody',3);await navigate();preview=await reviewForm(c,'process-named-saltfront');await captureReview('manual-captive-processing',preview);await commit(preview,'planetary-metabolism-process',{theaterId:T,siteId:S,confirm:true,people:CLEANUP_CASE.people});
  await wait(.25,'Manual powered processing and custody settlement');
 }else{
  await stage(c,'review and stage exact Qatar source',1);
  const form=p.locator('[data-invasion-form-id="regional-cleanup-as_west"]');await open(c,form);
  assert.deepEqual(JSON.parse(await form.getAttribute('data-invasion-base')),{theaterId:T,sourceKeys:CLEANUP_CASE.sourceKeys,confirm:true});
  await c.capture('staged-exact-source-list',form.locator('xpath=..'));
  const preview=await reviewForm(c,'regional-cleanup-as_west');await captureReview('staged-regional-cleanup',preview);await commit(preview,'planetary-invasion-cleanup-start',{theaterId:T,sourceKeys:CLEANUP_CASE.sourceKeys,confirm:true,commitment:'resupply'});
  const staged=cleanupSnapshot(await c.readState(),api);assert.equal(staged.controller.enabled,true);assert.deepEqual(staged.controller.scope,{theaterId:T,sourceKeys:CLEANUP_CASE.sourceKeys});assert.deepEqual(staged.source,initial.source,'Staging itself does not resolve people or source');
  const complete=cleanupSnapshot(await wait(10.5,'Paid staged capture, finite feeding and captive processing'),api);
  for(const key of ['population','displaced','captured','stockKg','executableStockKg'])assert.equal(complete.source[key],0);
  assert.equal(complete.source.consumed,CLEANUP_CASE.people);assert.deepEqual(complete.pending,[]);
  await stage(c,'inspect completed source and end regional authorization',2);await navigate();const status=p.locator('[data-key="regional-cleanup-status"]');await open(c,status);await c.capture('staged-actual-source-completion',status);
  const stop=p.locator('.invasion-harvest-stop [data-action="planetary-invasion-harvest-stop"]');await open(c,stop);await c.capture('staged-stop-completed-authorization',stop.locator('xpath=..'));
  await c.nativeCommit(stop,{action:'planetary-invasion-harvest-stop',payload:{}});
 }
 const after=await c.readState(),terminal=cleanupSnapshot(after,api);assertCleanupEndpoint(initial,terminal);
 const nativeSeconds=terminal.elapsed-initial.elapsed;assert.equal(nativeSeconds,c.arm==='before'?.5:10.5);
 const accounting=cleanupAccounting(before,after,initial,terminal,api);
 const choices=c.arm==='before'?[{action:'planetary-roundup',label:'Capture the 3,700,000 eligible Qatar residents alive under paid custody'},{action:'planetary-metabolism-harvest',label:'Consume only the 50,000 kg known Qatar ecological source into local reserves and fuel'},{action:'planetary-metabolism-process',label:'Kill and process this exact completed 3,700,000-person captive pool'}]:[{action:'planetary-invasion-cleanup-start',label:'Authorize the combined bounded Qatar source/capture/processing objective under the current custody policy'}];
 await stage(c,'inspect actual final Qatar native accounts',c.arm==='before'?4:2);
 if(c.arm==='before'){await navigate();await open(c,named());await c.capture('qatar-final-native-accounts',named());}
 else await c.capture('qatar-final-stopped-native-accounts',p.locator('[data-key="regional-cleanup-status"]'));
 assert.equal((await c.readState()).elapsed,after.elapsed,'Evidence inspection cannot advance native time');
 return {objective:CLEANUP_CASE.objective,endpoint:CLEANUP_CASE.endpoint,strategy:c.arm==='before'?'manual-shipped-defaults':'staged-known-source',observations,objectiveReached:true,initial,terminal,accounting,nativeSeconds,nativeMicrosteps:nativeSeconds/.25,realChoices:choices.length,choices,gameplayCommandCount:c.commands.length-commandsAtStart,administrativeTerminationCount:c.arm==='after'?1:0,gameplayCommands:copy(c.commands.slice(commandsAtStart)),nativeWaits:copy(c.waits.slice(waitsAtStart)),failedAttempts:0,cancellationNecessary:c.arm==='after',cancellationReason:c.arm==='after'?'End the actual still-enabled standing authorization after its exact source and paid work finish; never cancel/reopen for QA.':null,scope:'One new earned browser episode per arm. UI commits and the public native clock advance the same active browser state without intermediate import, terminal splicing, grants, manual completion or hidden source changes. This compares interaction burden and actual outcomes, not human play time or identical costs.'};
}
