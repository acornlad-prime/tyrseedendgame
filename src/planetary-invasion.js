import {planetaryFootholdIntentQuote,planetaryFootholdIntentAction,planetaryFootholdIntentView,restorePlanetaryFootholdIntent} from './planetary-foothold-intent.js';
import {planetaryNamedPreparation} from './planetary-named-preparation.js';
import {planetaryLocalReceipts} from './planetary-local-receipts.js';
import {planetaryStarterBudget} from './planetary-starter-budget.js';
import {planetaryRegionalCleanupPlan,planetaryRegionalCleanupAccess} from './planetary-harvest-command.js';
import {mindContinuityCoordinates} from './mind-continuity.js';
import {fixedAnatomyMass} from './planetary-frontier.js';
import {selectedDisplayTheater,selectedTheaterDetailsScope} from './display-projection.js';
import {planetaryFrontierView} from './planetary-metabolism.js';
import {planetaryOutcomePlansView} from './planetary-outcome-plans.js';
import {planetaryNews} from './planetary-news.js';
export {planetaryNews} from './planetary-news.js';
import {planetaryParallelOpportunities} from './planetary-opportunities.js';
import {createPlanetaryNuclear} from './planetary-nuclear.js';
import {augmentPlanetaryCognitionQuote} from './planetary-cognition-preview.js';
import {planetaryLunarAction,planetaryLunarQuote,planetaryLunarView} from './planetary-lunar.js';
import {planetaryAwakeningAction,planetaryAwakeningQuote,planetaryAwakeningView,planetaryAwakeningObjective,planetaryAwakeningProof} from './planetary-awakening.js';
import {planetarySubstrateAction,planetarySubstrateQuote,planetarySubstrateView,planetarySubstrateProof} from './planetary-substrate.js';
import {planetaryNeuralSupportQuote,planetaryNeuralSupportAction,planetaryNeuralSupportView} from './planetary-neural-support.js';
import {planetaryCustodyPolicyQuote,planetaryCustodyPolicyAction,planetaryCustodyPolicyView,planetaryCustodyDisposition} from './planetary-custody-policy.js';
import {planetaryCognitionQuote,planetaryCognitionAction,planetaryCognitionView} from './planetary-cognition.js';
import {planetaryNeuralHarvestQuote,planetaryNeuralHarvestAction,planetaryNeuralHarvestView,planetaryNeuralHarvestProof} from './planetary-neural-harvest.js';
import {householdIndependentMembers} from './named-household-identity.js';
import {lifeAccountView} from './life-account.js';
import {hungerDomainsPlanetaryExportQuote,hungerDomainsExportPlanetaryFront} from './hunger-domains.js';
import {planetaryHarvestMaintenance,createPlanetaryHarvestOrder,planetaryHarvestOrderQuote,planetaryHarvestOrderAction,planetaryHarvestOrderTick,planetaryHarvestOrderView,restorePlanetaryHarvestOrder} from './planetary-harvest-command.js';
/** Campaign orchestration. Material, people and war remain owned by their native
 * modules. This owner holds only explicitly exported next-invasion vessels. */
import {PLANETARY_THEATERS} from './planetary-theater-content.js';
import {ensurePlanetaryTheaters,planetaryTheatersView,planetaryTheaterNamedSites,planetaryNativeRemainderView,planetaryWorldRemainderProof,planetaryWorldSourceExhaustion} from './planetary-theaters.js';
import {planetaryProfileRequirements,createPlanetaryMetabolism,planetaryMetabolismQuote,planetaryMetabolismAction,planetaryMetabolismProof,planetaryMetabolismSiteTheater,exportPlanetaryMetabolismQuote,exportPlanetaryMetabolismMaterial,planetaryNamedGarrison,planetaryNamedGarrisonQuote,reservePlanetaryNamedGarrison,releasePlanetaryNamedGarrison,takePlanetaryConstructionCapacity,resupplyPlanetaryNamedGarrison,planetaryNamedGarrisonResupplyQuote,planetaryNamedGarrisonReleaseQuote} from './planetary-metabolism.js';
import {PLANETARY_SWARM_PROFILES,PLANETARY_SWARM_ROLE_DEFINITIONS,PLANETARY_METABOLISM,planetaryInvasionCradleMaturity} from './planetary-metabolism-content.js';
import {createPlanetaryWar,planetaryWarActionQuote,planetaryWarAction,planetaryWarView,planetaryWarDefeatProof,planetaryWarCaptureCapacity} from './planetary-war.js';
const n=x=>Number.isFinite(x)?Math.max(0,x):0,rows=x=>Array.isArray(x)?x:[],sum=(a,k)=>a.reduce((v,r)=>v+n(typeof k==='function'?k(r):r[k]),0),now=s=>n(s.elapsed);
const good=x=>({ok:true,...x}),bad=reason=>({ok:false,reason});
const inhabited=['africa','asia','europe','north_america','south_america','oceania'];
const capabilityNames={'forest-digestion':'Forest digestion','arid-dormancy':'Arid dormancy','marine-circulation':'Marine circulation','armored-assault':'Armored assault','distributed-synapse':'Distributed synapse','radiation-repair':'Stress-response repair tissue','buried-nodes':'Buried command nodes','sacrificial-layers':'Sacrificial thermal layers'};
export function planetaryInvasionEntryPlan(s,api={}){
 const reason=s.ending?'This life has already ended.':(s.campaign?.act||1)<4?'Continue the existing regional campaign into Act IV.':!s.discoveries?.includes('planetary_metabolism')?'Learn The circulation of a living world in Patterns first.':null;
 if(reason)return {reason,fronts:[],requirements:[],researchNeeded:!s.discoveries?.includes('planetary_metabolism')};
 if(s.planetaryInvasion||Object.keys(s.planetaryMetabolism?.nodes||{}).length)return {reason:null,fronts:[],requirements:[]};
 // Read the original owner and exact import quote without reserving material.
 const candidate={...s,planetaryTheaters:{theaters:Object.fromEntries(PLANETARY_THEATERS.map(t=>[t.id,{domainId:t.domainId}]))},planetaryMetabolism:createPlanetaryMetabolism(s)};
 const bridge={...api,hungerDomainsPlanetaryExportQuote,hungerDomainsExportPlanetaryFront},fronts=[];
 const profiles=PLANETARY_SWARM_PROFILES.map(p=>({...p,requirements:planetaryProfileRequirements(s,p.id)})).sort((a,b)=>a.requirements.filter(r=>!r.learned).length-b.requirements.filter(r=>!r.learned).length);
 for(const j of rows(s.hungerDomains?.jobs)){
  const theaterId=planetaryMetabolismSiteTheater(s,j.siteId,j.domainId);if(!theaterId)continue;
  const transfer=hungerDomainsPlanetaryExportQuote(candidate,j.id,{capitalKg:j.frontCapital,fuelKg:j.remoteFuel,theaterId});
  const front={jobId:j.id,siteId:j.siteId,name:s.sites.find(t=>t.id===j.siteId)?.name||'Existing gateway',domain:j.domainId.replaceAll('_',' '),capitalKg:n(j.frontCapital),fuelKg:n(j.remoteFuel),transferable:!!transfer.ok,reason:transfer.reason||transfer.message||''};fronts.push(front);
  for(const profile of profiles)if(planetaryMetabolismQuote(candidate,'planetary-metabolism-import-front',{theaterId,jobId:j.id,capitalKg:j.frontCapital,fuelKg:j.remoteFuel,profile:profile.id},bridge)?.ok)return {reason:null,fronts,requirements:profile.requirements,profileName:profile.name,siteId:j.siteId};
 }
 const ready=fronts.find(f=>f.transferable),chosen=profiles[0],missing=chosen.requirements.filter(r=>!r.learned);
 return {fronts,requirements:chosen.requirements,profileName:chosen.name,siteId:ready?.siteId||fronts[0]?.siteId,reason:ready&&missing.length?`Your paid front at ${ready.name} can transfer. Learn these genetic patterns first: ${missing.map(r=>r.name).join(', ')}. Study them in Organism → Feeding → Genetics & specialized bodies; expressing extra bodies is a separate purchase.`:fronts.length?`${fronts[0].name}: ${fronts[0].reason}`:'Finish and supply a consuming regional field front in Operations → Continental fronts. Its paid mature tissue and retained fuel will transfer, not the harvested food returned to your gateway.'};
}
export function planetaryInvasionBeginReason(s,api={}){return planetaryInvasionEntryPlan(s,api).reason;}

function create(s){const source=sum(Object.values(s.planetaryTheaters?.theaters||{}),'initialStockKg');return {version:2,fleetMilestoneAt:null,expeditionTransfers:[],startedAt:now(s),serial:0,initialSourceKg:source,fleetTargetKg:Math.max(1e12,source*.01),cradles:[],history:[],harvestOrder:createPlanetaryHarvestOrder(s),launchedAt:null};}
// Engine callbacks reuse this proof only inside a synchronous immutable read.
// Standalone callers and native mutations always compute a fresh account.
const readInvasionProof=(s,api)=>api.readPlanetaryInvasionProof?.(s)??planetaryInvasionProof(s,api);
export function planetaryInvasionProof(s,api={},options={}){
 const world=options.world||planetaryTheatersView(s),body=planetaryMetabolismProof(s,api,options),war=planetaryWarDefeatProof(s),m=s.planetaryInvasion;
 const continents=inhabited.map(domainId=>({domainId,areaKm2:sum(body.nodes.filter(r=>PLANETARY_THEATERS.find(d=>d.id===r.theaterId)?.domainId===domainId),'maintainedCoverageKm2')}));
 const named=planetaryTheaterNamedSites(s),namedIndependent=sum(named,'availablePopulation'),namedCaptives=sum(named,'captured'),namedStock=sum(named,'feedstockKg');
 const remainder=(api.planetaryWorldRemainderProof||planetaryWorldRemainderProof)(s);
 const sourceExhaustion=planetaryWorldSourceExhaustion(s,remainder);
 const cradles=rows(m?.cradles).map(c=>({...c,...planetaryInvasionCradleMaturity(s,c)})),fleetKg=sum(cradles,'structureKg')+sum(cradles,'fuelKg'),matureKg=sum(cradles,r=>Math.min(r.structureKg,n(r.maturedKg))),matureTarget=sum(cradles,'structureKg');
 const blockers=[];if(!m)blockers.push('Open the planetary invasion first.');if(!war.defeated)blockers.push(war.reason);
 const missingContinents=continents.filter(c=>c.areaKm2<1000000-1e-6);if(missingContinents.length)blockers.push('Maintain at least one million km² of real thin tissue on each inhabited continent, not only sparse reach.');
 if(!sourceExhaustion.theaterComplete)blockers.push('Secured ecological sources still need actual supplied harvesting.');if(n(remainder.totals?.independentEarthAndTransitPeople)>0)blockers.push('Independent Earth residents, captives, displaced people or unfinished passenger journeys still have unresolved living outcomes.');
 if(namedStock>1)blockers.push('Named contact grounds retain organic matter. Resolve preservation policies before the complete devouring harvest.');if(n(remainder.totals?.nativeRemainderStockKg)>1)blockers.push('Earlier regional scopes retain actual native matter. Resolve their commitments and feed the released reserve explicitly.');
 const metrics=lifeAccountView(s).groups.find(g=>g.id==='people')?.metrics||[],metric=id=>metrics.find(m=>m.id===id)?.value;
 const neuralProof=planetaryNeuralHarvestProof(s);
 const populationOutcomes={historicalNeuralIdentityEndedPeople:neuralProof.historicalIdentityEndedPeople,livingNeuralTissueEquivalentPeople:neuralProof.livingIdentityEndedEquivalentPeople,lostNeuralTissueEquivalentPeople:neuralProof.lostRetainedEquivalentPeople,documentedConsumedPeople:metric('consumed'),documentedOtherDeaths:Math.max(0,n(metric('losses'))-n(metric('consumed'))),independentEarthAndTransitPeople:n(remainder.totals?.independentEarthAndTransitPeople),captives:n(remainder.totals?.captured),displaced:n(remainder.totals?.displaced),incorporatedLivingPeople:n(remainder.otherLivingOwners?.totals?.incorporatedLivingPeople),identityEndedHiveLives:sum(rows(remainder.otherLivingOwners?.rows).filter(r=>['hungerUnification.tissues','domainUnification.tissues','planetaryNeuralHarvest.nodes','planetaryNeuralSupport.holders'].includes(r.owner)),'count'),trackedEarthEscapees:n(remainder.otherLivingOwners?.totals?.escapedOffworldPeople),coverage:'Documented unique outcomes from the native life account; historical aliases are not added again. Offworld escapees count tracked journeys, not every authored extraterrestrial settlement.'};
 const launchContinents=inhabited.filter(id=>sum(cradles.filter(c=>PLANETARY_THEATERS.find(t=>t.id===c.theaterId)?.domainId===id),c=>c.structureKg+c.fuelKg)>=n(m?.fleetTargetKg)*.1);if(launchContinents.length<3)blockers.push('Fund substantial launch cradles on at least three inhabited continents, each holding at least 10% of the fleet target.');
 if(fleetKg+Math.max(1,n(m?.fleetTargetKg)*1e-10)<n(m?.fleetTargetKg))blockers.push('Grow the next-invasion vessels from actual local harvested reserves.');if(matureKg+Math.max(1,matureTarget*1e-10)<matureTarget)blockers.push('The paid vessels need biological development for at least 120 seconds and actual local freight and synaptic construction work.');
 if(cradles.filter(c=>!rows(m?.expeditionTransfers).some(e=>e.cradleId===c.id)).some(c=>!body.nodes.some(r=>r.theaterId===c.theaterId&&r.operatingFactor>=.999)))blockers.push('Every launch cradle needs a currently supplied living body.');
 return {world,body,war,remainder,sourceExhaustion,populationOutcomes,survivors:remainder.otherLivingOwners?.totals||{},consumedPeople:Math.round(n(body.personInputKg)/45),continents,launchContinents,cradles,fleetKg,fleetTargetKg:n(m?.fleetTargetKg),matureKg,matureTargetKg:matureTarget,blockers,ready:!!m&&!blockers.length};
}
export function planetaryLunarCradleQuote(s,p={}){
 if(s.ending||!s.planetaryInvasion)return bad('Use a living planetary campaign.');const c=s.planetaryInvasion.cradles.find(c=>c.id===p.cradleId);if(!c||rows(s.planetaryInvasion.expeditionTransfers).some(e=>e.cradleId===c.id))return bad('Select an existing untransferred invasion cradle.');const maturity=planetaryInvasionCradleMaturity(s,c),body=s.planetaryMetabolism?.nodes?.[c.theaterId];if(maturity.maturedKg<c.structureKg-Math.max(1,c.structureKg*1e-10)||!body||body.operatingFactor<.999||!(body.fuelKg>0))return bad('Complete and supply this actual biological vessel before transferring it.');return good({cradleId:c.id,theaterId:c.theaterId,structureKg:c.structureKg,fuelKg:c.fuelKg,createdAt:c.createdAt});
}
export function transferPlanetaryLunarCradle(s,p={}){
 const q=planetaryLunarCradleQuote(s,p);if(!q.ok)return q;if(!/^lunar-expedition-[1-9][0-9]*$/.test(p.expeditionId)||rows(s.planetaryInvasion.expeditionTransfers).some(e=>e.expeditionId===p.expeditionId))return bad('Use a unique actual lunar expedition holder.');const m=s.planetaryInvasion;m.version=2;m.fleetMilestoneAt??=null;m.expeditionTransfers??=[];const receipt={id:`cradle-transfer:${q.cradleId}`,cradleId:q.cradleId,expeditionId:p.expeditionId,theaterId:q.theaterId,structureKg:q.structureKg,fuelKg:q.fuelKg,at:now(s)};m.expeditionTransfers.push(receipt);return good({...q,receipt:structuredClone(receipt)});
}
export function planetaryAwakeningWorldProof(s,api={},proof=null){
 const p=proof||readInvasionProof(s,api),blockers=[];if(!s.planetaryInvasion)blockers.push('Open the existing planetary campaign.');if(!p.war.defeated)blockers.push(p.war.reason||'Organized resistance remains.');if(!p.sourceExhaustion.complete)blockers.push('The finite Earth harvest has unresolved accessible sources.');if(n(p.remainder.totals?.independentEarthAndTransitPeople)>0)blockers.push('Independent Earth residents or passenger journeys still need actual outcomes.');return {ready:!blockers.length,blockers,reason:blockers[0]||'',populationOutcomes:p.populationOutcomes,sourceExhaustion:p.sourceExhaustion};
}
export function planetaryInvasionObjective(s,api={},proof=null){
 if(!s.planetaryInvasion)return {title:'Earth is the prey',description:'Your regional infestation is a beginning. Open the planetary invasion in Operations, carry existing anatomy into its actual local theater, and build the supplied fronts that can break national resistance.'};
 const p=proof||readInvasionProof(s,api),nodes=p.body.nodes;
 if(!nodes.length)return {title:'Extend the existing organism',description:'Import a completed paid field front into its actual local theater. Raw reserves are not mature anatomy; earlier obligations must finish before existing tissue can move. Later bodies travel over paid arteries.'};
 const heldContinents=p.continents.filter(c=>c.areaKm2>0).length;
 if(heldContinents<2)return {title:'Establish fronts on two inhabited continents',description:`Maintained fronts: ${heldContinents} of 2 inhabited continents. Ocean basins and Antarctica do not count toward this continental goal. Carry real anatomy over a paid route, secure feeding ground, and sustain the new local body.`};
 if(!p.war.defeated)return {title:'Break organized planetary resistance',description:'Surviving nations still manufacture, reinforce and defend. Attack productive corridors or isolate supplied formations while your other bodies feed and protect circulation.'};
 if(!p.sourceExhaustion.theaterComplete||p.world.population+p.world.captured+p.world.displaced>0)return {title:'Feed the conquered world',description:'The organized front is broken. Standing harvest and explicit processing orders can now finish actual finite sources while you repair arteries and assemble the next invasion.'};
 return planetaryAwakeningObjective(s,api);
}
export function planetaryInvasionQuote(s,action,p={},api={}){return augmentPlanetaryCognitionQuote(s,action,p,planetaryInvasionNativeQuote(s,action,p,api),api);}
function planetaryInvasionNativeQuote(s,action,p={},api={}){
 if(action.startsWith('planetary-foothold-'))return planetaryFootholdIntentQuote(s,action,p,api);
 if(action.startsWith('planetary-lunar-'))return planetaryLunarQuote(s,action,p,api);
 if(action==='planetary-awakening-finish')return planetaryOrganismFinishQuote(s,api);
 if(action.startsWith('planetary-awakening-'))return planetaryAwakeningQuote(s,action,p,api);if(action.startsWith('planetary-substrate-'))return planetarySubstrateQuote(s,action,p,api);
 if(action==='planetary-invasion-custody-policy')return planetaryCustodyPolicyQuote(s,action,p);
 if(['planetary-neural-support-grow','planetary-neural-cortex-grow','planetary-neural-support-mode'].includes(action))return planetaryNeuralSupportQuote(s,action,p,api);

 const cognition=(action.startsWith('planetary-cognition-')||action.startsWith('planetary-outcome-'))?planetaryCognitionQuote(s,action,p,api):null;if(cognition)return cognition;const neural=planetaryNeuralHarvestQuote(s,action,p,api);if(neural)return neural;
 const harvest=planetaryHarvestOrderQuote(s,action,p,api);if(harvest)return harvest;
 if(action==='planetary-invasion-begin')return planetaryInvasionBeginReason(s,api)?bad(planetaryInvasionBeginReason(s,api)):good({name:'Open the planetary invasion',description:'Partition only the current uncommitted world. Existing bodies, people, losses and paid commitments remain with their original owners.'});
 if(action.startsWith('planetary-metabolism-')||action.startsWith('planetary-frontier-'))return planetaryMetabolismQuote(s,action,p,api);
 if(action.startsWith('planetary-knowledge-')||action.startsWith('planetary-clearance-')||action.startsWith('planetary-nuclear-')||action.startsWith('planetary-sector-')||['planetary-assault','planetary-withdraw','planetary-roundup','planetary-recon'].includes(action))return planetaryWarActionQuote(s,action,p,api);
 if(!action.startsWith('planetary-invasion-'))return null;if(!s.planetaryInvasion||s.ending)return bad('This living planetary invasion is unavailable.');
 if(action==='planetary-invasion-garrison')return planetaryNamedGarrisonQuote(s,p.theaterId,p);
 if(action==='planetary-invasion-release-garrison')return planetaryNamedGarrisonReleaseQuote(s,p.siteId);
 if(action==='planetary-invasion-resupply-garrison')return planetaryNamedGarrisonResupplyQuote(s,p.siteId,p.amountKg);
 if(action==='planetary-invasion-grow-fleet'){
  const m=s.planetaryInvasion,amountKg=p.amountKg,receiptId=`invasion-vessel-${m.serial+1}`;
  if(!Number.isFinite(amountKg)||amountKg<1e6)return bad('Commit at least one million kilograms to a physically substantial invasion vessel.');
  if(m.cradles.length>=128)return bad('Refine the existing bounded fleet before adding another cradle.');
  const q=exportPlanetaryMetabolismQuote(s,p.theaterId,{amountKg,receiptId,purpose:'next-invasion-vessel'});if(!q.ok)return q;
  return good({...q,name:'Grow next-invasion vessels',costKg:amountKg,structureKg:amountKg*.7,fuelKg:amountKg*.3,maturationSeconds:PLANETARY_METABOLISM.maturationSeconds,readyAt:now(s)+PLANETARY_METABOLISM.maturationSeconds,description:'70% becomes paid vessel anatomy and 30% launch fuel. At least 120 seconds of biological development and paid local freight/synaptic work are both required; they proceed in parallel.'});
 }
 if(action==='planetary-invasion-launch'){if(s.planetaryInvasion.fleetMilestoneAt!==null&&s.planetaryInvasion.fleetMilestoneAt!==undefined)return bad('The first invasion-wave milestone is already complete.');const proof=planetaryInvasionProof(s,api);return proof.ready?good({name:'Confirm first invasion-wave readiness',proof}):bad(proof.blockers.join(' '));}
 return bad('Unknown planetary campaign order.');
}
// One canonical terminal account, shared by the actual launch and current-save
// restoration. A supplied proof is computed by this owner, never imported data.
export function planetaryInvasionEnding(s,api={},proof=planetaryInvasionProof(s,api)){
 if(!proof.ready)throw new Error('The planetary ending is not backed by the surviving native owners.');
 return {kind:'planetary-devouring',title:'Earth feeds the next invasion',body:`Organized human resistance on Earth has been broken. The accessible planetary harvest has passed through your supplied bodies, and the first next-invasion wave now leaves a physically transformed Earth behind. The remaining Earth body and its finite supply stay here; the harvest does not sustain it forever. ${Math.floor(n(proof.survivors.escapedOffworldPeople)).toLocaleString('en-US')} tracked evacuees escaped Earth; ${Math.floor(n(proof.populationOutcomes.identityEndedHiveLives)).toLocaleString('en-US')} people have lost their independent identities to the hive; surviving tissue is not the return of those people. ${Math.floor(Math.max(0,n(proof.survivors.incorporatedLivingPeople)-n(proof.populationOutcomes.identityEndedHiveLives))).toLocaleString('en-US')} other living incorporation outcomes remain recorded under their original terms. None is counted as consumption.`,at:s.planetaryInvasion.launchedAt??now(s),planetary:{fleetKg:proof.fleetKg,retainedEarthFieldTissueKg:proof.body.tissueKg+proof.body.combatTissueKg+proof.body.arteryTissueKg+planetaryNeuralHarvestView(s,api).matureKg,retainedEarthFieldReserveKg:proof.body.localReserveKg,retainedEarthFieldFuelKg:proof.body.fieldFuelKg,retainedUnfinishedFieldKg:proof.body.immatureKg+proof.body.arteryConstructionKg+planetaryNeuralHarvestView(s,api).developingKg,populationOutcomes:structuredClone(proof.populationOutcomes),physicalAreaKm2:proof.body.maintainedCoverageKm2,consumedPeople:proof.consumedPeople,ecologyInputKg:proof.body.ecologyInputKg,survivors:structuredClone(proof.survivors)}};
}

export function planetaryOrganismEnding(s,api={}){
 const a=planetaryAwakeningProof(s,api),p=planetaryInvasionProof(s,api),neural=planetaryNeuralSupportView(s,api),geology=planetarySubstrateProof(s);
 if(!a.ready||!a.conserved||!neural.conserved||!geology.conserved)throw Error('Earth has not completed its supported anatomical transformation and actual first hunt.');
 const holders=neural.holders||[],sumValue=key=>holders.reduce((v,r)=>v+n(r[key]),0);
 return {kind:'planetary-organism',title:'The world opens its eyes',at:now(s),body:'The oceans circulate through a single living body. Continental rock anchors its muscles; the senses spread across Earth turn together toward the dark. The first hunting appendages have returned with water, carbon and mineral from a real intercepted object. Earth is no longer the ground beneath the swarm. Earth is the predator. Its thought still depends on living neural tissue, circulation and finite energy. The human losses recorded along that growth are not reversed by its completion. Recorded escape and survival do not become a victory chorus. Beyond this transformed world, the next prey has yet to be chosen.',planetary:{physicalAreaKm2:p.body.maintainedCoverageKm2,ecologyInputKg:p.body.ecologyInputKg,populationOutcomes:structuredClone(p.populationOutcomes),survivors:structuredClone(p.survivors),fieldTissueKg:p.body.tissueKg+p.body.combatTissueKg+p.body.arteryTissueKg,fieldReserveKg:p.body.localReserveKg,fieldFuelKg:p.body.fieldFuelKg,invasionFleetKg:p.fleetKg,earthOrganicOrganKg:a.structureKg,earthMineralScaffoldKg:a.mineralScaffoldKg,earthStructuralWaterKg:a.structuralWaterKg,organFuelKg:a.fuelKg,organReserveKg:a.recoverableKg,neuralAnatomyKg:neural.heldKg,retainedHumanEquivalentMinds:sumValue('humanRetainedEquivalentMinds'),grownEquivalentMinds:sumValue('grownEquivalentMinds'),effectiveEquivalentMinds:sumValue('effectiveEquivalentMinds'),architecture:a.architecture,integrationMode:a.integration.mode,...(a.preparation.records.length?{departurePreparation:structuredClone(a.preparation)}:{}),firstHunt:{target:structuredClone(a.hunt.target),cargo:structuredClone(a.hunt.cargo),sorties:a.hunt.sorties.map(r=>({id:r.id,tactic:r.tactic,status:r.status,intercepted:r.intercepted,recalled:r.recalled,startedAt:r.startedAt,endedAt:r.endedAt}))},luna:a.lunar?{active:!!a.lunar.active,optional:true}:null}};
}
function planetaryOrganismFinishQuote(s,api={}){
 if(s.ending)return bad('This life has already ended.');const proof=planetaryAwakeningProof(s,api);
 return proof.ready?good({name:'Let Earth look outward',description:'Complete this life as the actual supported predatory Earth. The first hunt has returned; Luna and a departing fleet are optional extensions, not substitutes for this planetary body.',proof}):bad(proof.blockers[0]||'Complete the supported planetary body and its first hunt.');
}
export function planetaryInvasionAction(s,action,p={},api={}){
 if(action.startsWith('planetary-foothold-'))return planetaryFootholdIntentAction(s,action,p,api);
 if(action.startsWith('planetary-lunar-'))return planetaryLunarAction(s,action,p,api);
 if(action==='planetary-awakening-finish'){const q=planetaryOrganismFinishQuote(s,api);if(!q.ok)return q;if(p.confirm!==true)return bad('Confirm this life ending as the predatory Earth.');s.ending=planetaryOrganismEnding(s,api);s.paused=true;return good({message:s.ending.title});}
 if(action.startsWith('planetary-awakening-'))return planetaryAwakeningAction(s,action,p,api);if(action.startsWith('planetary-substrate-'))return planetarySubstrateAction(s,action,p,api);
 if(action==='planetary-invasion-custody-policy')return planetaryCustodyPolicyAction(s,action,p);
 if(['planetary-neural-support-grow','planetary-neural-cortex-grow','planetary-neural-support-mode'].includes(action))return planetaryNeuralSupportAction(s,action,p,api);

 if((action.startsWith('planetary-cognition-')||action.startsWith('planetary-outcome-')))return planetaryCognitionAction(s,action,p,api);if(action.startsWith('planetary-neural-'))return planetaryNeuralHarvestAction(s,action,p,api);
 if(['planetary-invasion-harvest-start','planetary-invasion-harvest-stop','planetary-invasion-cleanup-start'].includes(action))return planetaryHarvestOrderAction(s,action,p,api);
 const q=planetaryInvasionQuote(s,action,p,api);if(!q||!q.ok)return q;
 if(action.startsWith('planetary-metabolism-')||action.startsWith('planetary-frontier-'))return planetaryMetabolismAction(s,action,p,api);
 if(action.startsWith('planetary-knowledge-')||action.startsWith('planetary-clearance-')||action.startsWith('planetary-nuclear-')||action.startsWith('planetary-sector-')||['planetary-assault','planetary-withdraw','planetary-roundup','planetary-recon'].includes(action))return planetaryWarAction(s,action,p,api);
 if(action==='planetary-invasion-begin'){const r=ensurePlanetaryTheaters(s);if(!r.ok)return r;s.planetaryMetabolism??=createPlanetaryMetabolism(s);s.planetaryWar??=createPlanetaryWar(s);s.planetaryNuclear??=createPlanetaryNuclear(s);s.planetaryInvasion??=create(s);return good({message:'The current Earth opens into situated national fronts. Your earlier infestation and its obligations remain.'});}
 if(action==='planetary-invasion-garrison')return reservePlanetaryNamedGarrison(s,p.theaterId,p,`invasion-garrison-${++s.planetaryInvasion.serial}`);
 if(action==='planetary-invasion-release-garrison')return releasePlanetaryNamedGarrison(s,p.siteId);
 if(action==='planetary-invasion-resupply-garrison')return resupplyPlanetaryNamedGarrison(s,p.siteId,p.amountKg);
 if(action==='planetary-invasion-grow-fleet'){const m=s.planetaryInvasion,r=exportPlanetaryMetabolismMaterial(s,q.theaterId,q);if(!r.ok)return r;m.serial++;m.cradles.push({id:q.receiptId,theaterId:q.theaterId,structureKg:q.structureKg,fuelKg:q.fuelKg,maturedKg:0,createdAt:now(s),lastReason:'The vessel needs at least 120 seconds of biological development plus paid local freight and synaptic construction work.'});return good({message:'Actual local reserves are now held in the next-invasion fleet.'});}
 if(action==='planetary-invasion-launch'){const m=s.planetaryInvasion;m.version=2;m.expeditionTransfers??=[];m.fleetMilestoneAt??=now(s);return good({message:'The first invasion wave is ready. Earth remains alive; its planetary transformation and optional lunar extension continue.'});}
 return bad('This order has no campaign owner.');
}
export function planetaryInvasionTick(s,dt,api={}){const m=s.planetaryInvasion;if(!m||s.ending)return;planetaryHarvestOrderTick(s,dt,api);for(const c of m.cradles){if(rows(m.expeditionTransfers).some(e=>e.cradleId===c.id))continue;const r=s.planetaryMetabolism?.nodes?.[c.theaterId];if(!r||r.operatingFactor<.999){c.lastReason='The launch cradle needs supplied living anatomy.';continue;}const remaining=Math.max(0,c.structureKg-c.maturedKg),result=(api.takePlanetaryConstructionCapacity||takePlanetaryConstructionCapacity)(s,c.theaterId,remaining,dt);c.maturedKg+=n(result?.amountKg);const readiness=planetaryInvasionCradleMaturity(s,c);c.lastReason=readiness.maturedKg>=c.structureKg?'Mature and waiting for the planetary harvest.':readiness.workedKg>=c.structureKg?`Construction work is paid; biological development needs ${Math.ceil(readiness.readinessRemainingSeconds)} more seconds.`:result?.amountKg>0?'Paid freight and synaptic construction work proceeds alongside biological development.':result?.reason||'Feeding and shipments currently occupy the local freight and synaptic capacity.';}}
export const PLANETARY_COMMAND_ROUTE_LIMITS=Object.freeze({repairCandidates:4,quotes:8});
/** Read-only command diagnosis, not another connectivity or repair owner.
 * Components and operational edges come from the same canonical native read.
 * Quote only destroyed, unqueued direct-home crossings, once per actual link. */
export function planetaryCommandRoutesView(s,attention,links,api={}){
 const result={byComponent:{},quoteCount:0,repairCandidateCount:0},home=attention?.homeComponentId;
 if(!home)return result;
 const membership=new Map();for(const c of rows(attention.components))for(const id of rows(c.holderIds))membership.set(id,c.id);
 const isolated=new Set(rows(attention.components).filter(c=>c.id!==home&&rows(c.holderIds).some(id=>s.planetaryMetabolism?.nodes?.[id])).map(c=>c.id));
 if(!isolated.size)return result;
 const physical=new Map(rows(links).map(l=>[l.id,l]));
 for(const edge of rows(api.planetaryMetabolismOperationalArteries?.(s))){
  const from=membership.get(edge.fromId),to=membership.get(edge.toId),componentId=from===home?to:to===home?from:null,l=physical.get(edge.id);
  if(edge.operational||!l||!isolated.has(componentId))continue;
  const route={linkId:l.id,fromId:l.fromId,toId:l.toId,reason:edge.reason||'This paid artery is not currently operational.',pendingCapitalKg:n(l.pendingCapitalKg),constructionReason:l.constructionReason||'',repair:null,repairReason:''};
  (result.byComponent[componentId]??=[]).push(route);
  // Pending tissue already has a paid development path. Intact but starved or
  // blockaded arteries need their native supply/access remedy, not more tissue.
  if(route.pendingCapitalKg>0||!l.enabled||n(l.capitalKg)>0||!(n(l.designCapitalKg)>0)||result.repairCandidateCount>=PLANETARY_COMMAND_ROUTE_LIMITS.repairCandidates)continue;
  result.repairCandidateCount++;
  const payers=from===home?[l.fromId,l.toId]:[l.toId,l.fromId];
  for(const theaterId of payers){
   if(result.quoteCount>=PLANETARY_COMMAND_ROUTE_LIMITS.quotes)break;
   result.quoteCount++;
   // Omitted amount asks the native owner for its exact unpaid repair deficit.
   const q=planetaryMetabolismQuote(s,'planetary-metabolism-repair',{linkId:l.id,theaterId},api);
   if(q?.ok&&q.repairKg>0&&q.growthKg===0){route.repair={theaterId:q.theaterId,amountKg:q.amountKg};route.repairReason='';break;}
   route.repairReason=q?.reason||q?.message||'No paid repair is currently available at either endpoint.';
  }
 }
 return result;
}
export function planetaryInvasionView(s,api={}, {displayRequest=null}={}){
 const visible=(s.campaign?.act||1)>=4||!!s.planetaryInvasion;if(!s.planetaryInvasion){const entry=planetaryInvasionEntryPlan(s,api);entry.fronts=entry.fronts.map(f=>mindContinuityCoordinates(s,f.siteId)?f:{...f,capitalKg:null,fuelKg:null,transferable:false,reason:'Restore contact with the gateway to inspect its current retained anatomy and fuel.'});return {visible,active:false,beginReason:entry.reason,entry,objective:planetaryInvasionObjective(s,api)};}
 // The objective and displayed account describe this same immutable read.
 const sources=rows(s.sites).filter(t=>t.owned&&!t.dormant&&!t.ruined).map(t=>({id:t.id,name:t.name,theaterIds:[planetaryMetabolismSiteTheater(s,t.id)].filter(Boolean)}));
 const fronts=rows(s.hungerDomains?.jobs).filter(j=>j.seedEstablished&&j.frontCapital>0).map(j=>({id:j.id,name:`${s.sites.find(t=>t.id===j.siteId)?.name||'Existing body'} · ${j.domainId.replaceAll('_',' ')} paid front`,theaterIds:[planetaryMetabolismSiteTheater(s,j.siteId,j.domainId)].filter(Boolean)}));
 const scoped=selectedTheaterDetailsScope(displayRequest),world=scoped?planetaryTheatersView(s):null;
 const selectedId=scoped?selectedDisplayTheater(world.theaters.map(t=>{const r=s.planetaryMetabolism?.nodes?.[t.id];return {...t,tissueKg:sum(Object.values(r?.roles||{}),x=>x)+fixedAnatomyMass(r),immatureKg:sum(rows(r?.broods).flatMap(b=>Object.values(b.roles||{})),x=>x)};}),fronts,displayRequest.theaterId)?.id:null;
 const scopedRequest=scoped?{...displayRequest,theaterId:selectedId}:displayRequest;
 // Partial display proof is uncached: native/full proof readers must never
 // observe deferred controls through the authoritative cache key.
 const p=scoped?planetaryInvasionProof(s,api,{displayRequest:scopedRequest,world}):readInvasionProof(s,api),objective=planetaryInvasionObjective(s,api,p),byNode=new Map(p.body.nodes.map(r=>[r.theaterId,r]));
 const theaterId=displayRequest?selectedDisplayTheater(p.world.theaters.map(t=>({...t,tissueKg:n(byNode.get(t.id)?.tissueKg),immatureKg:n(byNode.get(t.id)?.immatureKg)})),fronts,displayRequest.theaterId)?.id:null,detail=id=>!scoped||id===theaterId;
 const reportProofs=scoped?{state:s,war:p.war,remainder:!api.planetaryWorldRemainderProof||api.planetaryWorldRemainderProof===planetaryWorldRemainderProof?p.remainder:null}:null;
 const war=planetaryWarView(s,api,{displayRequest:displayRequest?{...displayRequest,theaterId}:null,proofs:reportProofs}),byWar=new Map(war.theaters.map(r=>[r.theaterId,r]));
 const awakeningApi=scoped?{...api,planetaryAwakeningWorldProof:state=>state===s?planetaryAwakeningWorldProof(s,api,p):planetaryAwakeningWorldProof(state,api)}:api;
 const householdCaptures=site=>!site.discovered?[]:rows(s.evolutionSociety?.households).filter(h=>h.siteId===site.siteId&&['home','divided'].includes(h.status)&&!h.cohortId&&!h.journey).map(h=>{const memberIds=householdIndependentMembers(h),selection={householdId:h.id,siteId:site.siteId,memberIds},q=api.namedHouseholdPlanetaryCaptureQuote?.(s,selection);return {...selection,people:memberIds.length,ok:!!q?.ok,reason:q?.reason||q?.message||(!q?'Native household capture is unavailable.':'')};}).filter(h=>h.people>0);
 const theaters=p.world.theaters.map(t=>{const r=byNode.get(t.id),w=byWar.get(t.id);return {...r,...t,...(scoped?{detailsStatus:detail(t.id)?'current':'deferred'}:{}),localFuelMaintenance:r?planetaryHarvestMaintenance(s,t.id,r):null,starterBudget:detail(t.id)?planetaryStarterBudget(s,t.id,api):null,nativeRemainder:{...planetaryNativeRemainderView(s,t.domainId),captureCapacity:detail(t.id)?Object.fromEntries(['population','displaced'].map(source=>[source,planetaryWarCaptureCapacity(s,t.id,{sourceDomainId:t.domainId,source})])):null},captureCapacity:detail(t.id)?Object.fromEntries(['population','displaced'].map(source=>[source,planetaryWarCaptureCapacity(s,t.id,{source})])):null,constructionCommitments:api.planetaryConstructionCommitments?.(s,t.id)||[],tissueKg:n(r?.tissueKg),reserveKg:n(r?.reserveKg),fuelKg:n(r?.fuelKg),roles:r?.roles||{},physicalAreaKm2:n(r?.maintainedCoverageKm2),fighting:war.assaults.some(o=>o.targetTheaterId===t.id&&o.kind==='assault'&&o.status==='fighting'),resistanceBroken:!!w?.resistanceBroken,sectors:w?.sectors||null,sectorPosts:detail(t.id)?w?.sectorPosts||[]:null,clearance:w?.clearance||null,operational:w?.operational||null,passages:detail(t.id)?w?.passages||[]:null,passageOptions:detail(t.id)?w?.passageOptions||[]:null,observedTransitTargets:detail(t.id)?w?.observedTransitTargets||[]:null,pursuitTargets:detail(t.id)?w?.pursuitTargets||[]:null,nativePursuitTargets:detail(t.id)?w?.nativePursuitTargets||[]:null,nativeStrongholds:detail(t.id)?w?.nativeStrongholds||[]:null,unheldContacts:detail(t.id)?w?.unheldContacts||[]:null,consumedPeople:t.consumed,reason:r?.lastReason||'No paid field body is present.',alarm:n(w?.alarm),humanDescription:w?`${Math.round(w.mobilizedPersonnel).toLocaleString('en-US')} mobilized personnel; ${Math.round(w.fieldMaterielUnits).toLocaleString('en-US')} deployed materiel units. Conventional industry and equipment are not edible biomass.`:'',namedSites:planetaryTheaterNamedSites(s,t.id).map(site=>({...site,nativePreparation:detail(t.id)&&site.discovered&&site.controlled?planetaryNamedPreparation(s,site.siteId,api):null,householdCaptures:detail(t.id)?householdCaptures(site):null,identityControls:detail(t.id)?api.planetaryNamedIdentityControls?.(s,site.siteId)||{visible:false,reason:'Native identity controls are unavailable in this projection.'}:null,garrison:planetaryNamedGarrison(s,site.siteId),captureCapacity:detail(t.id)?Object.fromEntries(['population','displaced'].map(source=>[source,planetaryWarCaptureCapacity(s,t.id,{siteId:site.siteId,source})])):null}))};});
 // Prospective support choices use actual reserved living custody, never population
 // that has not been captured, already-consumed identities or generic food.
 for(const t of theaters){
  if(!detail(t.id)){t.neuralCustodyBatches=null;continue;}
  t.neuralCustodyBatches=[];
  if(t.processingOrder&&t.processingOrder.processedPeople<t.processingOrder.requestedPeople)continue;
  const pools=[{id:t.id,label:t.name,owner:t},...t.namedSites.filter(x=>x.discovered&&x.controlled&&x.garrison?.supplied).map(x=>({id:x.siteId,label:x.name,owner:x}))];
  if(t.standingHarvest?.sourceDomainId===t.domainId)pools.push({id:'domain:'+t.domainId,label:t.nativeRemainder.name||'Current regional custody',owner:t.nativeRemainder});
  for(const pool of pools){if(!(pool.owner.captured>0))continue;const choice=planetaryCustodyDisposition(s,t.id,pool.owner,api);if(choice.reservePeople>0)t.neuralCustodyBatches.push({sourceId:pool.id,label:pool.label,reservedPeople:choice.reservePeople});}
 }
 for(const t of theaters)t.localReceipts=detail(t.id)?planetaryLocalReceipts(s,t.id,{current:t}):null;
 const cognition=planetaryCognitionView(s,api,displayRequest?{displayRequest:{...displayRequest,theaterId}}:{});cognition.commandRoutes=planetaryCommandRoutesView(s,cognition.attention,p.body.links,api);
 return {...(displayRequest?{displayProjection:{version:1,theaterId,cognitionOffers:Object.fromEntries(cognition.nodes.map(n=>[n.theaterId,n.offersStatus]))}}:{}),visible,active:true,footholdIntent:planetaryFootholdIntentView(s),frontier:planetaryFrontierView(s,api,{displayRequest:scopedRequest}),outcomePlans:planetaryOutcomePlansView(s),parallelWork:planetaryParallelOpportunities(s,theaters,api),lunar:planetaryLunarView(s,api),awakening:planetaryAwakeningView(s,awakeningApi,{displayRequest:scopedRequest}),substrate:planetarySubstrateView(s,api,displayRequest?{displayRequest:{...displayRequest,theaterId}}:{}),neuralSupport:planetaryNeuralSupportView(s,api),custodyPolicy:planetaryCustodyPolicyView(s),cognition,neuralHarvest:planetaryNeuralHarvestView(s,api),nuclear:war.nuclear,knowledge:war.knowledge,elapsed:now(s),objective,harvestOrder:planetaryHarvestOrderView(s,api,reportProofs),cleanupPlan:!s.planetaryInvasion.harvestOrder?.enabled&&!s.planetaryInvasion.harvestOrder?.stopping&&byNode.has(theaterId)?{...planetaryRegionalCleanupPlan(s,theaterId,api),startReason:planetaryRegionalCleanupAccess(s,theaterId,api).reason}:null,theaters,sources,fronts,profiles:PLANETARY_SWARM_PROFILES,roles:Object.entries(PLANETARY_SWARM_ROLE_DEFINITIONS).map(([id,r])=>({id,...r})),capabilities:Object.entries(capabilityNames).map(([id,name])=>({id,name})),totals:{tissueKg:p.body.tissueKg+p.body.combatTissueKg,physicalAreaKm2:p.body.maintainedCoverageKm2,harvestedKg:p.body.ecologyInputKg,population:n(p.remainder.totals?.independentEarthAndTransitPeople)},links:p.body.links,operations:war.assaults,shipments:p.body.shipments,proof:p,finale:{milestoneAt:s.planetaryInvasion.fleetMilestoneAt??null,survivors:p.survivors,populationOutcomes:p.populationOutcomes,targetKg:p.fleetTargetKg,paidKg:p.fleetKg,matureKg:p.matureKg,blockers:p.blockers,cradles:p.cradles,ready:p.ready},news:planetaryNews(s)};
}
export function restorePlanetaryInvasion(raw,s){if(raw==null)return null;const fail=()=>{throw new Error('Invalid planetary invasion account.');};if(![1,2].includes(raw.version)||!s.planetaryTheaters||!s.planetaryMetabolism||!s.planetaryWar||!Array.isArray(raw.cradles)||raw.cradles.length>128)fail();const m=structuredClone(raw),originalSource=sum(Object.values(s.planetaryTheaters.theaters),'initialStockKg');if(m.launchedAt!==null&&(!Number.isFinite(m.launchedAt)||m.launchedAt<m.startedAt||m.launchedAt!==now(s)||s.ending?.kind!=='planetary-devouring'))fail();if(s.ending?.kind==='planetary-devouring'&&m.launchedAt===null)fail();if(Math.abs(m.initialSourceKg-originalSource)>Math.max(1,originalSource*1e-10))fail();for(const k of ['startedAt','serial','initialSourceKg','fleetTargetKg'])if(!Number.isFinite(m[k])||m[k]<0)fail();if(Math.abs(m.fleetTargetKg-Math.max(1e12,m.initialSourceKg*.01))>Math.max(1,m.fleetTargetKg*1e-10))fail();const ids=new Set();for(const c of m.cradles){if(ids.has(c.id)||!PLANETARY_THEATERS.some(t=>t.id===c.theaterId))fail();ids.add(c.id);for(const k of ['structureKg','fuelKg','maturedKg','createdAt'])if(!Number.isFinite(c[k])||c[k]<0)fail();if(c.maturedKg>c.structureKg+1||Math.abs(c.structureKg*.3-c.fuelKg*.7)>Math.max(1,c.structureKg*1e-10))fail();const e=s.planetaryMetabolism.exports.find(e=>e.id===c.id);if(!e||e.theaterId!==c.theaterId||e.purpose!=='next-invasion-vessel'||c.createdAt!==e.at||c.createdAt>now(s)||Math.abs(e.amountKg-c.structureKg-c.fuelKg)>Math.max(1,e.amountKg*1e-10))fail();}m.harvestOrder=restorePlanetaryHarvestOrder(raw.harvestOrder,s);if(Object.hasOwn(raw,'footholdIntent'))m.footholdIntent=restorePlanetaryFootholdIntent(raw.footholdIntent,s);
 if(m.version===2){if(m.launchedAt!==null||!Array.isArray(m.expeditionTransfers)||m.expeditionTransfers.length>m.cradles.length||!(m.fleetMilestoneAt===null||Number.isFinite(m.fleetMilestoneAt)&&m.fleetMilestoneAt>=m.startedAt&&m.fleetMilestoneAt<=now(s)))fail();const used=new Set(),receivers=new Set();for(const e of m.expeditionTransfers){const c=m.cradles.find(c=>c.id===e.cradleId);if(!c||used.has(c.id)||receivers.has(e.expeditionId)||e.id!==`cradle-transfer:${c.id}`||!/^lunar-expedition-[1-9][0-9]*$/.test(e.expeditionId)||e.theaterId!==c.theaterId||e.structureKg!==c.structureKg||e.fuelKg!==c.fuelKg||!Number.isFinite(e.at)||e.at<c.createdAt+PLANETARY_METABOLISM.maturationSeconds||e.at>now(s)||c.maturedKg<c.structureKg-Math.max(1,c.structureKg*1e-10))fail();used.add(c.id);receivers.add(e.expeditionId);}}else if(m.fleetMilestoneAt!==undefined||m.expeditionTransfers!==undefined)fail();return m;}
