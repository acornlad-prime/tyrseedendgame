import {revealRegionalWorkTarget,regionalWorkDisclosures} from './planetary-work-ui.js';
import {diplomacyAccessPanel} from './diplomacy-preview-ui.js';
import {quoteSiteOrder} from './engine.js';
import {territoryStatusPanel} from './territory-status-ui.js';
import {fleetStopOutcome} from './fleet-stop-outcome-ui.js';
import {vesselDisplayText} from './vessel-display-ui.js';
import {patternsWorkspace} from './patterns-workspace-ui.js';
import {chronicleWorkspacePanel,bindChronicleWorkspace} from './chronicle-workspace-ui.js';
import './patterns-workspace.css';
import './chronicle-workspace.css';
import './comprehension-workspace.css';
import {commandReceiptPostIds,captureCommandReceipt,receiptMarkup} from './command-receipt.js';
import {createReportWatchdog,reportStatusText} from './report-recovery.js';
import {invasionFormSignature,invasionReviewMatches,invalidateInvasionReview} from './invasion-review-binding.js';
import {displayRequestSignature,displayReplyMatches,displayNeedsRefresh} from './display-request.js';
import {displayCanAdvanceUnpaused} from './display-state.js';
import {foodVulnerabilityPanel} from './food-vulnerability-ui.js';
import {quoteFoodManagement} from './engine.js';
import './food-vulnerability.css';
import {forceSequenceFormPayload,forceFormationPayload,forceCoordinationReviewPanel} from './forces-coordination-ui.js';
import {quoteForceCoordination} from './engine.js';
import {planetaryRouteWindowsPanel} from './planetary-route-windows-ui.js';
import {quotePlanetaryRouteWindow} from './engine.js';
import{campaignCommandOverview}from'./campaign-command-overview.js';
import{campaignCommandOverviewPanel}from'./campaign-command-overview-ui.js';
import{feedingExpressionPlan}from'./feeding-expression-planner.js';
import{feedingExpressionPanel}from'./feeding-expression-ui.js';
import {colonyCommandView} from './colony-command-view.js';
import {colonyCommandPanel,bindColonyCommand} from './colony-command-ui.js';
import {colonyDoctrinesPanel,bindColonyDoctrines} from './colony-doctrines-ui.js';
import {advanceUntilPanel,bindAdvanceUntil} from './advance-until-ui.js';
import {STARTING_SCENARIOS} from './starting-scenarios.js';
import {quoteColonyDoctrine,quoteColonyPlan,quoteAdvanceUntil} from './engine.js';
import {colonyFieldsPanel,bindColonyFields} from './colony-fields-ui.js';
import {colonyHumanResponsePanel,bindColonyHumanResponse} from './colony-human-response-ui.js';
import {quoteColonyField,quoteColonyHuman} from './engine.js';
import {createBiologicalCueTracker} from './biological-cues.js';
import {bodyFlowView} from './body-flow.js';
import {bodyFlowPanel,bindBodyFlow} from './body-flow-ui.js';
import {campaignMemoryView} from './campaign-memory.js';
import {campaignMemoryPanel,bindCampaignMemory} from './campaign-memory-ui.js';
import {environmentStage,environmentSoundContext,planetaryFeedbackContext} from './environment-stages.js';
import {environmentStagePanel} from './environment-stages-ui.js';
import {ENVIRONMENT_ART_MANIFEST} from './environment-art-manifest.js';
import {gameArtworkFor} from './game-art-ui.js';
import {gameActionIcon} from './game-art-icons.js';
import {mountWorldNews} from './world-news-ui.js';
import {hiddenBodiesPanel} from './hidden-bodies-ui.js';
import {installMicrobialHelp,restoreMicrobialHelp} from './microbial-help-ui.js';
import {isPrimaryStoryId} from './story.js';
import {primaryPlan} from './deprecated-paths.js';
import {syncBiologicalRouteForms} from './planetary-frontier-ui.js';
import {planetaryEndingHistoryPanel} from './planetary-ending-history.js';
import {planetaryOperationResourceHeader,nativeBodyResourceHeader,formatWorkAttention} from './planetary-operation-status.js';
import {planetaryAwakeningBody,planetaryHuntAccount} from './planetary-awakening-ui.js';
import {planetaryInvasionPanel,planetaryInvasionFormPayload,planetaryNuclearWarnings,planetaryInvasionPrepareExistingForm} from './planetary-invasion-ui.js';
import {quotePlanetaryInvasion} from './engine.js';
import {hiveMutationsPanel} from './hive-mutations-ui.js';
import {hiveCommandPanel} from './hive-command-ui.js';
import {campaignCommandPanel,campaignCommandFormPayload,syncCampaignCommandForms} from './campaign-command-ui.js';
import {predatoryFinalePanel} from './predatory-finale-ui.js';
import {communityHuntingPanel} from './community-hunting-ui.js';
import {predatoryGrowthPanel} from './predatory-growth-ui.js';
import {bodyOrganSelection,bodyOrganPicker,bodyOrganQuote,bodyStatusPanel,bodyWorkspaceTools} from './body-workspace-ui.js';
import {localOrganismPanel,preferredLocalInspection,localNeuralMeldPanel} from './local-organism-ui.js';
import {markOpeningLesson} from './opening-guidance.js';
import {openingLessonMarkup,detectionStrip,openingResourceAccount} from './opening-guidance-ui.js';
import {quoteCampaignCommand,quoteSwarmRaid,quoteSwarmRaidProcessing,quoteLivingBodyMolt,quoteFeedingFront} from './engine.js';
import {livingBodyNetworkPanel,livingOrganismPanel,livingOrganismCrisesPanel} from './living-organism-ui.js';
import {domainUnificationPanel} from './domain-unification-ui.js';
import {migrationCampaignPanel} from './migration-campaign-ui.js';
import {cooperationProgrammesPanel} from './cooperation-programmes-ui.js';
import {dominionCampaignsPanel} from './dominion-campaigns-ui.js';
import {hungerUnificationPanel} from './hunger-unification-ui.js';
import {approachAccountPanel} from './approach-account-ui.js';
import {lazyDetails} from './lazy-details-ui.js';
import {recordUiTiming,timeUiWork,formatUiTimings} from './ui-performance.js';
import {createResponseCapture} from './ui-response-capture.js';
import {createRenderCadence} from './render-cadence.js';
import {createRealtimeClock} from './realtime-clock.js';
import {clockControls,createBoundedClockIntent} from './clock-controls.js';
import {createReceiptPaintBarrier} from './receipt-paint-barrier.js';
import {createInvasionDraftStore} from './invasion-drafts.js';
import {reviewInvasionAmount} from './invasion-amount-review.js';
import {serializeStoredSnapshot,writeStoredSnapshot} from './save-serialization.js';
import {openSaveExportDialog} from './save-export-ui.js';
import {openGitHubSaveDialog} from './github-save-ui.js';
import {engagementPanel,engagementNotice} from './engagement-ui.js';
import {planetaryWorldPanel,planetSelection} from './planetary-world-ui.js';
import {horizonsControls} from './horizons-ui.js';
import {fleetPanel} from './fleet-ui.js';
import {humanCoalitionsPanel,humanCoalitionsNotice,humanCoalitionOperationsPanel,humanCoalitionOperationsNotice} from './human-coalitions-ui.js';
import {contestedSections,contestedRecordSections,contestedNavigation} from './contested-ui.js';
import {coexistenceSections,coexistenceRecordSections,coexistenceNavigation} from './coexistence-ui.js';
import {localLifePlansPanel,localStandingOrdersPanel,localEnvironmentalServicesPanel,localActiveExpeditionsPanel} from './knowledge-local-life-ui.js';
import {knowledgeDominionPanel} from './knowledge-dominion-ui.js';
import {currentLocalBodyControls,currentLocalStrategicControls} from './current-local-controls-ui.js';
import {knowledgeEarthContext,knowledgeEnvironmentPanel,knowledgeResponsePanel,knowledgeMovementPanel} from './knowledge-territory-ui.js';
import {knowledgeDescendantsPanel,knowledgeMotherPanel,receivedLateView} from './knowledge-lineage-ui.js';
import {knowledgeAmbitionsPanel,knowledgeDomainsPanel,localContinuingLifeView} from './knowledge-life-ui.js';
import {conflictRecoveryPanel,conflictRuinsPanel,parseConflictPreview} from './living-conflict-ui.js';
import {knowledgePolicyPanel} from './knowledge-policy-ui.js';
import {planetaryDevelopmentPanel,planetaryUndertakingPanel,parsePlanetaryPreview} from './planetary-development-ui.js';
import {mindContinuityPanel} from './mind-continuity-ui.js';
import {knownPlanningState,presentationSites,presentationLogs,presentationProjects,presentationWaitTargets,currentPlace,knownNumber,knownNetworkNotice,knowledgeReportPanel,knowledgeActorsPanel,knowledgeForcesPanel,knowledgeWorkPanel} from './knowledge-presentation-ui.js';
import {livingInteriorPanel} from './living-interior-ui.js';
import {civicPowersPanel,civicEntryRequestPanel} from './civic-powers-ui.js';
import {distributedBodyPanel,distributedOrganControls} from './distributed-body-ui.js';
import {livingPlanetPanel} from './living-planet-ui.js';
import {humanAgendasPanel} from './human-agendas-ui.js';
import {livingEarthStoryPanel,livingEarthStoryMoment,livingEarthStoryAftermathPanel} from './living-earth-story-ui.js';
import {earthPoliticsPanel,earthPoliticsTerritoryPanel,earthPoliticsNotice} from './earth-politics-ui.js';
import {predatoryCampaignPanel,predatoryCampaignTerritoryPanel,predatoryCommunityPanel,predatoryCampaignRecordPanel,predatoryCampaignNotice} from './predatory-campaign-ui.js';
import {earthPressureStoryPanel,earthPressureStoryMoment,earthPressureStoryRecordPanel,earthPressureStoryNotice} from './earth-pressure-story-ui.js';
import {bodyCutawayPanel} from './body-cutaway-ui.js';
import {campaignBodyHistoryPanel} from './campaign-body-history-ui.js';
import {hungerPathsPanel} from './hunger-paths-ui.js';
import {hungerIncorporationPanel} from './hunger-incorporation-ui.js';
import {lifeAccountPanel} from './life-account-ui.js';
import {encounteredLivingWorldView,encounteredBodyPlansView,encounteredOceanView} from './living-world-guidance.js';
import {livingWorldGuidancePanel,progressiveLivingWorldSection,openLivingWorldSection} from './living-world-guidance-ui.js';
import {livingAreaPanel} from './living-area-ui.js';
import {bodyPlansPanel} from './body-plans-ui.js';
import {hungerCommunitiesPanel} from './hunger-communities-ui.js';
import {hungerMindsPanel} from './hunger-minds-ui.js';
import {hungerAmbitionsPanel} from './hunger-ambitions-ui.js';
import {hungerOceanPanel} from './hunger-ocean-ui.js';
import {hungerDomainsPanel} from './hunger-domains-ui.js';
import {hungerMarinePanel,hungerMarineTransportPanel} from './hunger-marine-ui.js';
import {microbialOriginAdult} from './microbial-origin.js';
import {livingStage} from './origin-stage-ui.js';
import {bodyMoment} from './origin-moments.js';
import {mountOriginScene,sceneModel} from './origin-scene.js';
import {microbialOriginPanel,microbialOriginMemory,microbialRetainedTemplate,adultFilmSummary} from './microbial-origin-ui.js';
import {parseCellularAllocation} from './cellular-allocation-input.js';
import {quotePhysiology} from './cellular-physiology.js';
import {formatMass,formatMassRate,physicalScaleView} from './physical-scale.js';
import {massMarkup,physicalScalePanel} from './physical-scale-ui.js';
import {hungerSovereigntyPanel} from './hunger-sovereignty-ui.js';
import {hungerSwarmPanel} from './hunger-swarm-ui.js';
import {hungerBiospherePanel} from './hunger-biosphere-ui.js';
import {hungerResponsePanel} from './hunger-response-ui.js';
import {earthObserversPanel} from './earth-observers-ui.js';
import {earthSettingPanel,earthSiteContextPanel} from './earth-ui.js';
import {earthText,EARTH_SETTING,EARTH_POLITIES} from './earth-setting.js';
import {hungerServicesPanel} from './hunger-services-ui.js';
import { evolutionAftermathReplacesLegacyPanels } from './evolution-aftermath.js';
import { evolutionRegionsSiteDescription } from './evolution-regions.js';
import { evolutionBodyPanel } from './evolution-body-ui.js';
import { evolutionExpeditionsPanel } from './evolution-expeditions-ui.js';
import { evolutionMotherPanel } from './evolution-mother-ui.js';
import { evolutionAftermathPanel } from './evolution-aftermath-ui.js';
import { unfoldingState, progressiveView, visiblePlanningPlans, firstGrowthHint } from './progressive-ui.js';
import { campaignStoriesPanel, CAMPAIGN_SECTIONS } from './campaign-stories-ui.js';
import { experiencePlansPanel } from './experience-plans-ui.js';
import { experienceWorldPanel } from './experience-world-ui.js';
import { experienceBondsPanel } from './experience-bonds-ui.js';
import { experienceFinalesPanel } from './experience-finales-ui.js';
import { experienceBodySpecimen, experienceBodyKey } from './experience-body-ui.js';
import { lifeBodyPanel } from './life-body-ui.js';
import { lifeStoryPanel, lifeStoryMoment } from './life-story-ui.js';
import { lifePoliticsPanel } from './life-politics-ui.js';
import { lifeWorldPanel } from './life-world-ui.js';
import { lifeRhythmPanel, lifeRhythmCodaPanel } from './life-rhythm-ui.js';
import { patchDOM } from './dom-patch.js';
import { revealPlanningTarget } from './planning-navigation.js';
import { contextualMovementPanel } from './contextual-movement-ui.js';
import { activityGroups } from './activity.js';
import { waitableProjects } from './project-wait.js';
import { federationPanel } from './federation-ui.js';
import { planningPanel, actionPlanSummary, planningGoalState } from './planning-ui.js';
import { regionalDevelopmentPanel } from './regional-development-ui.js';
import { sectionNavigation } from './navigation-ui.js';
import { compactSections, compactWorkNotice, revealSectionTarget, bindPersistentShell } from './compact-navigation-ui.js';
import { createPreferences, createFeedback } from './preferences.js';
import { preferencesMarkup, bindPreferenceControls, createModalFocus } from './preferences-ui.js';
import { originPicker, discoveryProvenance } from './origins-ui.js';
import { identityNamingForm } from './identity-ui.js';
import { storyChronicle, storyOffersPanel, storyDecisionControls } from './story-ui.js';
import { endingBody, endingLedger } from './epilogue.js';
import { anatomyPanel, anatomyOrganNote } from './anatomy-ui.js';
import { coordinationPanel } from './coordination-ui.js';
import { productionPanel } from './production-ui.js';
import { regionalMobilityPanel } from './regional-mobility-ui.js';
import { strategicOperationsPanel } from './strategic-operations-ui.js';
import { daughterPlansPanel } from './daughter-plans-ui.js';
import { institutionsPanel } from './institutions-ui.js';
import { configurationsPanel } from './configurations-ui.js';
import { dominionPanel } from './dominion-ui.js';
import { siblingCompetitionPanel } from './sibling-ui.js';
import { earthView } from './earth-view.js';
import { earthMapOverlay, earthDetailPanel } from './earth-ui.js';
import { ENGINE_BUILD, createGame, adoptSimulationSnapshot, finishBrowserNext, realtimeStepSeconds, canAdvanceRealtime, act, quoteDistributedBody, quoteMindContinuity, quotePlanetaryDevelopment, livingConflictNativeQuote, restoreGame, ORGANS, DISCOVERIES, LOCAL_RESERVES } from './engine.js?v=20261024-pacing43';
import { renderOrganism, renderMap, icon } from './visuals.js';
import { campaignPanel } from './campaign-ui.js';
import { latePanel } from './late-ui.js';
import { forcesPanel } from './forces-ui.js';
import { WORLD_SITES, STAR_SYSTEMS, BLOCS } from './world-content.js';

const RELEASE_VERSION = document.querySelector('meta[name="game-release"]')?.content;
const RELEASE_LABEL = RELEASE_VERSION ? `v${RELEASE_VERSION}` : 'development build';
const SAVE_KEY = 'the-long-hunger:v1';
const MAX_IMPORT_BYTES = 64 * 1024 * 1024;
const app = document.querySelector('#app');
installMicrobialHelp(app);
const modalRoot = document.querySelector('#modal-root');
const persistentShell = bindPersistentShell(document, window,{onMeasure:(duration,reason)=>recordUiTiming('sticky-measure',duration,{reason})});
const preferences=createPreferences(),feedback=createFeedback(preferences);
let transportOutcome=null;
let knownNavigation=null,newNavigation=[],knownPatterns=null,completedPatterns=[];
let chronicleSelection={};
let territoryInspectionGroupId='';
let campaignMemorySelection={},biologicalCueTracker=null;
const preferenceControls=bindPreferenceControls({preferences,feedback,onChange:()=>render(),onOpenSettings:showSettings});
const modalFocus=createModalFocus({background:app,returnFocus:()=>document.querySelector('[data-ui="settings"]')});
let feedbackLogId=0,feedbackEvent=null,feedbackAct=null;
const escape = value => earthText(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const numberFormats=new Map();
const num = (value, decimals = 0) => {
 let format=numberFormats.get(decimals);
 if(!format){format=new Intl.NumberFormat('en-US',{maximumFractionDigits:decimals});if(numberFormats.size<32)numberFormats.set(decimals,format);}
 return format.format(Number(value||0));
};
const time = value => `${String(Math.floor((value || 0) / 60)).padStart(2,'0')}:${String(Math.floor((value || 0) % 60)).padStart(2,'0')}`;
const percent = (value, total) => Math.max(0, Math.min(100, (Number(value) || 0) / (Number(total) || 1) * 100));
let localInspectionId=null,localOrganInspectionId=null,communityInspectionId=null,campaignInspectionId=null;
let invasionSelection=null,invasionPreview=null,routeWindowPreview=null;
const operationsPriorities=new Map();
let colonyPatchSelection=null,colonyPreview=null,colonyHumanPreview=null;
let foodManagementPreview=null,foodManagementSelection=null;
let feedingExpressionSelection=null,campaignOverviewSelection={},forceSequencePreview=null;
let colonyNetworkLayers={},colonyCommandSelection=null,colonyPlanResults=null,colonyPlanCacheAt=null,colonyPlanCacheSite=null,colonyPlanCacheState=null,colonyPlanPreview=null,colonyDoctrinePreview=null,advanceUntilPreview=null,selectedScenario='glacier';
let deprecatedView='life';
let state, currentView, tab = 'body', mapMode = 'basin', settings = false, help = false, resetConfirm = false, earthInspect=false;
let recovery=null,startupMemory=null,choosingOrigin=false,selectedOrigin='hollow';
let modalKey = '', previousPaused = false, saveStatus = 'Memory preserved', toastTimer, lastSave = 0;
let bodyInspection='landscape',planetPanel='ecology';
let bodyWorkspaceSelections={};
function bodyWorkspaceSelection(){return bodyWorkspaceSelections[state.selectedSite]||={tool:currentView?.localHabitat?.active&&currentView.localHabitat.siteId===state.selectedSite?'ground':'growth',category:'all',organId:null};}
function navigateBodyWorkspace({key,section}={}){
  if(key||section)expandedDisclosures.add('grown-details');
  const selection=bodyWorkspaceSelection();
  if(key?.startsWith('build:')){selection.tool='growth';selection.category='all';selection.organId=key.slice(6);}
  else if(section==='opening-organ-choices')selection.tool='growth';
  else if(section==='opening-feeding-strategy'||section==='hive-mutations'||section?.startsWith('hive-mutation-'))selection.tool='feeding';
  else if(section==='local-organism-panel')selection.tool='ground';
  else if(section==='body-shape')selection.tool='shape';
}
let tutorialId=null;
let interiorSelection={siteId:null,sceneId:'overview'};
let planetarySelection={layer:'field',selectedRegionId:null};
let planetaryChangePreview=null,previewSite=null,conflictPreview=null,conflictDraft={};
let bodyChangePreview=null,mindChangePreview=null,instinctDrafts={};
let specimenCache={key:null,html:''},mapCache={key:null,html:''};
let fleetRouteDraft={};
const expandedDisclosures=new Set();
let dominionDraft={},planningSelection=null,waitingFor=null,waitSelection='',waitingNotice='',campaignSection='crises';
let nextAdvance=null,nextAdvanceState=null;
const boundedClockIntent=createBoundedClockIntent();
function liveClockControls(){return clockControls(state,{nextAdvance,waitingFor,blocked:!!state.event||!!state.ending||settings||help||!!recovery||choosingOrigin});}
let productionDraft={siteId:'',formId:'',desired:1,reserve:120},strategicDraft={siteId:'',counts:{},reserve:120};
let operationDraft={kind:'defend',siteId:'',sourceId:'',groupIds:[],support:40,withdrawAt:.65},groupRoutes={},forceDisplay={filter:'all',limit:24};
function specimenDrawing(key,view){if(specimenCache.key!==key)specimenCache={key,html:experienceBodySpecimen(state,view)};return specimenCache.html;}
function campaignMapProjection(view){if(view?.presentation?.partial)return null;const m=view?.campaignTheaters;return m?.visible?{selectedFrontId:campaignInspectionId,theaters:(m.theaters||[]).map(t=>({id:t.id,name:t.name,scale:t.scale,fronts:(t.fronts||[]).map(f=>({id:f.id,name:f.name,sourceId:f.sourceId,targetId:f.targetId,domainId:f.domainId,status:f.status,reason:f.reason,supplySiteIds:f.supplySiteIds,activeOrders:f.activeOrders,domainJobs:(f.domainJobs||[]).map(j=>({id:j.id,status:j.status,effective:j.effective,maintainedSeconds:j.maintainedSeconds,affectedArea:j.affectedArea,frontCapital:j.frontCapital})),opposition:(f.opposition||[]).map(o=>({id:o.id,status:o.status,groupCount:o.groupCount,strengthKnown:o.strengthKnown,supplyKnown:o.supplyKnown,supplied:o.supplied,observedSiteIds:o.observedSiteIds}))}))}))}:null;}
function mapDrawing(key,sites,forces,governance){key+=currentView?.campaignBodyHistory?.signature||'';if(mapCache.key!==key)mapCache={key,html:renderMap(currentView?.presentation?{sites,selectedSite:state.selectedSite,campaignTheatersView:campaignMapProjection(currentView),campaignBodyHistoryView:currentView?.campaignBodyHistory,forceView:{groups:(currentView.presentation.forces||[]).map(f=>({...f,location:{kind:'site',siteId:f.siteId||f.location?.siteId}}))}}:{...state,sites,forceView:forces,governanceView:governance,regionalDevelopmentView:currentView?.regionalDevelopment,campaignTheatersView:campaignMapProjection(currentView),campaignBodyHistoryView:currentView?.campaignBodyHistory})};return mapCache.html;}
const basinIds = new Set(['hollow','marsh','quarry','reservoir','city','ridge']);
const worldIds = new Set(WORLD_SITES.map(site=>site.id));
const stellarIds = new Set(STAR_SYSTEMS.map(site=>site.id));
const campaignActs = ['Germination','Rooting','Revelation','The Living World','Inheritance'];
let pauseAfterResponseCapture=true;
const responseCapture=createResponseCapture({document,performance,requestAnimationFrame:callback=>requestAnimationFrame(callback),cancelAnimationFrame:id=>cancelAnimationFrame(id),setTimeout:(callback,ms)=>setTimeout(callback,ms),clearTimeout:id=>clearTimeout(id),PerformanceObserver:window.PerformanceObserver,onComplete:()=>{if(pauseAfterResponseCapture&&!document.hidden&&!settings&&!help&&!recovery&&!choosingOrigin&&!waitingFor&&!nextAdvance&&canAdvanceRealtime(state))command('pause');},readClock:()=>({elapsed:state.elapsed,speed:state.speed,active:!document.hidden&&!settings&&!help&&!recovery&&!choosingOrigin&&!waitingFor&&!nextAdvance&&canAdvanceRealtime(state)}),onChange:()=>{const report=document.getElementById('ui-response-report');if(report)report.textContent=responseCapture.report();}});
function siteGovernance(site){return currentView?.governance?.sites?.find(s=>s.id===site?.id);}
function localAuthorityReason(site){return siteGovernance(site)?.authorityReason||'';}
function locationMap(site){return stellarIds.has(site?.id)?'stellar':worldIds.has(site?.id)?'world':'basin';}
function sitesOnMap(mode=mapMode){const act=Number(state.campaign?.act)||1;return presentationSites(state,currentView).filter(site=>(site.act||1)<=act&&(mode==='stellar'?stellarIds:mode==='world'?worldIds:basinIds).has(site.id));}
function changeMap(mode){earthInspect=false;mapMode=mode;const locations=sitesOnMap();if(!locations.some(site=>site.id===state.selectedSite))state.selectedSite=(locations.find(site=>site.owned)||locations.find(site=>site.discovered)||locations[0])?.id||state.selectedSite;}
try {
  startupMemory = localStorage.getItem(SAVE_KEY);
  state = startupMemory !== null ? restoreGame(JSON.parse(startupMemory)) : createGame();
  choosingOrigin=startupMemory===null;if(choosingOrigin)state.paused=true;
  if (!state || !Array.isArray(state.sites)) throw new Error('Invalid save');
} catch(error) {
  state=createGame();
  if(startupMemory!==null){recovery={raw:startupMemory,error:error.message||'This memory could not be restored.'};state.paused=true;saveStatus='Original memory preserved';}
  else {saveStatus='Browser storage unavailable';choosingOrigin=true;state.paused=true;}
}

if(state.paused)boundedClockIntent.hold(state);
feedbackLogId=state.log.at(-1)?.id||0;feedbackEvent=state.event?.id||null;

function toast(message) {
  const el = document.querySelector('#toast');
  el.textContent = message;
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), 3200);
}
let savedIdleStamp=null,publishedNativeRevision=0,simulationBuild='not received',projectionBuild='not received';
function idleSaveStamp(){
 return [state,projectionEpoch,publishedNativeRevision,state.elapsed,state.serial,state._carry,state.paused,state.speed,state.selectedSite,state.name];
}
function automaticSaveUnchanged(){
 if(!savedIdleStamp)return false;
 return idleSaveStamp().every((value,index)=>Object.is(value,savedIdleStamp[index]));
}
function saveGame(notify = false) {
  if(choosingOrigin)return;
  if(recovery){if(notify)toast('Your original memory is preserved. Resolve recovery before saving.');return;}
  try { timeUiWork('save',()=>{const serialized=timeUiWork('save-serialize',()=>serializeStoredSnapshot(state));timeUiWork('save-storage-write',()=>writeStoredSnapshot(localStorage,SAVE_KEY,serialized,()=>JSON.stringify(state)),{chars:serialized.length});}); saveStatus = 'Memory preserved'; savedIdleStamp=idleSaveStamp(); if (notify) toast('Your memory is preserved.'); }
  catch { saveStatus = 'Save unavailable — export a copy'; if (notify) toast('Browser storage is unavailable. Export a save from Settings.'); }
}
function updateNextStatus(){
  for(const button of document.querySelectorAll('.time-controls [data-action="next"]')){
    const label=nextAdvance?'Stop advancing':'Advance to the next event';
    button.title=label;button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(!!nextAdvance));
  }
  let notice=document.getElementById('next-progress-status');
  if(!nextAdvance){notice?.remove();updateProjectionStatus();return;}
  if(!notice){
    notice=document.createElement('section');notice.id='next-progress-status';notice.className='panel stopped-projects';notice.setAttribute('role','status');
    const title=document.createElement('strong'),description=document.createElement('p'),stop=document.createElement('button');
    title.textContent='Advancing through the world';
    description.textContent='Detailed panels show the last snapshot. Navigation refreshes them; decisions and completion refresh automatically. Press Space to stop.';
    stop.className='small-button secondary';stop.dataset.action='next';stop.textContent='Stop advancing';
    notice.append(title,description,stop);app.before(notice);
  }
  const title=notice.querySelector('strong'),label=`Advancing through the world · ${time(state.elapsed)}`;
  if(title.textContent!==label)title.textContent=label;
  const clock=document.querySelector('.top-time span:last-child'),displayTime=time(state.elapsed);if(clock&&clock.textContent!==displayTime)clock.textContent=displayTime;
  updateProjectionStatus();
}
function stopNext(){
  if(!nextAdvance)return;
  const published=nextAdvance.started;
  discardNativeWork();
  if(published&&state===nextAdvanceState)timeUiWork('next-finalize',()=>finishBrowserNext(state));
  projectionEpoch++;nextAdvance=null;nextAdvanceState=null;state.paused=true;realtimeClock.reset();updateNextStatus();
}
let controlFeedbackPending=false,deferredControlSave=false,deferredControlRefresh=false,deferredControlRepaint=false;
// Priority is scoped to one explicit paid command, never an elapsed-only report.
// Owed realtime seconds keep accumulating; no clock reset or native step is lost.
let commandReportPriority=null,commandReceiptAuthority=null,commandReceiptEpoch=-1,commandReceiptPaintBarrier=null,receiptTickerHeight=0;
function positionCommandReceipt(){const receipt=document.getElementById('native-command-receipt');if(!receipt)return;const bottom=`${Math.max(20,receiptTickerHeight+12)}px`;if(receipt.style.bottom!==bottom)receipt.style.bottom=bottom;}
function releaseCommandReceiptPaint(){commandReceiptPaintBarrier?.release();commandReceiptPaintBarrier=null;}
function showCommandReceipt(receipt){
 if(!receipt)return;
 timeUiWork('receipt-dom',()=>{
  let slot=document.getElementById('native-command-receipt-slot');
  if(!slot){slot=document.createElement('div');slot.id='native-command-receipt-slot';app.before(slot);}
  slot.hidden=!!modalRoot.firstElementChild;slot.inert=slot.hidden;
  slot.innerHTML=receiptMarkup(receipt);slot.firstElementChild.dataset.nativeReceipt=JSON.stringify(receipt);
  commandReceiptAuthority=state;commandReceiptEpoch=projectionEpoch;
 },{startedAt:performance.now()});positionCommandReceipt();
 releaseCommandReceiptPaint();commandReceiptPaintBarrier=createReceiptPaintBarrier();
}

function afterControlPaint({save=false,refresh=false,navigation=false,repaint=false}={}){
 deferredControlSave ||= save;deferredControlRefresh ||= refresh;deferredControlRepaint ||= repaint;
 if(controlFeedbackPending)return;
 controlFeedbackPending=true;
 // Let immediate labels/modal removal reach a frame before serialization,
 // snapshot cloning or a replacement page competes with that feedback.
 const settle=()=>setTimeout(()=>{
  const saveRequested=deferredControlSave,refreshRequested=deferredControlRefresh,repaintRequested=deferredControlRepaint;
  controlFeedbackPending=false;deferredControlSave=false;deferredControlRefresh=false;deferredControlRepaint=false;
  if(saveRequested)saveGame();
  if(!document.hidden){
   // Closing Settings may uncover an unchanged native decision or ending.
   if(refreshRequested)renderModal();
   // Transient wait controls can change without changing native state or report identity.
   render(repaintRequested||!!(refreshRequested&&displayProjection&&displayProjection!==lastPaintedProjection));
  }else{deferredControlRefresh ||= refreshRequested||repaintRequested;deferredControlRepaint ||= repaintRequested;}
 },0);
 // A whole workspace needs its first layout plus two visible frames before a
 // completed background report may replace it. Simple control labels retain
 // their existing two-frame priority; neither path drops a report or native step.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(navigation)requestAnimationFrame(settle);else settle();}));
}
function updateMicrobeSpecializationPreview(form=document.querySelector('[data-microbe-specialization]')){
 if(!form)return;
 const target=form.querySelector('[data-microbe-specialization-preview]');
 const parsed=parseCellularAllocation(new FormData(form));
 const originSite=state.sites.find(t=>t.id===state.microbialOrigin?.siteId);
 const quote=parsed.ok?quotePhysiology(state.microbialOrigin,'custom',originSite?.biomass||0,parsed.shares):parsed;
 if(target)target.textContent=quote.ok?('Remodeling costs '+formatMass(quote.costKg)+' of stored food and '+quote.duration+' seconds. Existing tissue keeps working until replacement is ready.'):(quote.message||quote.reason);
}
let originScene=null;
const foodGained=before=>{const gained=(state.sites.find(t=>t.id===state.selectedSite)?.biomass||0)-before;return gained>0?`+${formatMass(gained,{significantDigits:2})}`:'';};
function command(action, payload = {}) {
  const admissionStarted=performance.now();
  if(action==='world-news-read'&&!recovery&&!choosingOrigin){discardNativeWork();projectionEpoch++;const result=act(state,action,payload);if(result.ok)saveGame();return result;}
  const controlNavigation=['pause','speed'].includes(action)&&!nextAdvance&&!waitingFor&&projectionPaintable();
  if(!['pause','speed'].includes(action))controlNavigationFrame=null;
  if(choosingOrigin)return {ok:false,message:'Choose a birthplace first.'};
  if(recovery)return {ok:false,message:'Resolve memory recovery before continuing.'};
  if(projectionFailure){toast('World report unavailable. Retry the report or export memory before continuing.');return {ok:false};}
  if(!['pause','speed','next','name'].includes(action)&&(!displayProjection||displayProjection.meta.authority!==state||displayProjection.meta.siteId!==state.selectedSite||(action==='choice'&&displayProjection.meta.boundary!==projectionBoundary()))){
    toast('Updating this location or decision. Try again when its report is ready.');render();return {ok:false,message:'A current contextual report is required.'};
  }
  if(action==='planetary-sector-post'&&!projectionMatches(displayProjection?.meta)){toast('The last order is being reported. Wait for its current controls before reviewing another order.');return {ok:false,message:'A current order report is required.'};}
  if(nextAdvance){
    stopNext();
    if(action==='pause'||action==='next'){afterControlPaint({save:true});toast('Advance stopped.');return {ok:true};}
  }
  if(['pause','speed','next','wait-project'].includes(action))realtimeClock.reset();
  if(action==='next'){
    if(waitingFor){waitingFor=null;state.paused=true;}
    bodyChangePreview=null;mindChangePreview=null;planetaryChangePreview=null;conflictPreview=null;
    discardNativeWork();projectionEpoch++;waitingNotice='';boundedClockIntent.hold(state);nextAdvance={payload,token:++nativeSerial,started:false};nextAdvanceState=state;
    updateNextStatus();return {ok:true};
  }
  if(action!=='wait-project')waitingNotice='';
  if(waitingFor&&action==='pause'){const saved=waitingFor.action==='advance-until-step';discardNativeWork();waitingFor=null;state.paused=true;realtimeClock.reset();waitingNotice=saved?'Bounded advance paused. Resume its saved condition explicitly.':'Selected wait stopped. Time remains paused.';afterControlPaint({save:true,refresh:true,repaint:true});return {ok:true,message:waitingNotice};}
  if(waitingFor&&action!=='wait-project'){waitingFor=null;state.paused=true;}
  bodyChangePreview=null;mindChangePreview=null;planetaryChangePreview=null;conflictPreview=null;
  discardNativeWork();projectionEpoch++;
  const priorPostIds=action==='planetary-sector-post'?timeUiWork('receipt-prior-ids',()=>commandReceiptPostIds(state),{startedAt:performance.now()}):null;
  const foodBefore=selectedSite()?.biomass||0,fromCreature=!!document.activeElement?.closest?.('.living-choices');
  const result = timeUiWork('native-action',()=>act(state, action, payload),{action});
  boundedClockIntent.afterCommand(state,action,result);
  if(result?.ok&&action==='planetary-sector-post'){
    commandReportPriority={authority:state,epoch:projectionEpoch};
    showCommandReceipt(timeUiWork('receipt-capture',()=>captureCommandReceipt(state,action,payload,result,{priorPostIds}),{startedAt:performance.now()}));
  }
  if(result?.ok&&action.startsWith('fleet-')&&action!=='fleet-order-stop')transportOutcome=null;
  if(result?.ok&&action==='fleet-order-stop'){const vessel=state.fleet?.vessels?.find(v=>v.id===payload.vesselId);transportOutcome=fleetStopOutcome(vessel,presentationSites(state,currentView),state.elapsed);}
  if(result?.ok&&action.startsWith('planetary-'))invasionPreview=null;
  if(result?.ok&&!['pause','speed'].includes(action)){colonyPlanResults=null;colonyPlanPreview=null;}
  if(controlNavigation&&result?.ok&&canAdvanceRealtime({...state,paused:false})&&displayCanAdvanceUnpaused(displayProjection.state))controlNavigationFrame={frame:displayProjection,epoch:projectionEpoch,refreshAfter:performance.now()+projectionQuietMs};
  // Authority controls must not wait for saving or an in-flight world report.
  updateProjectionStatus();
  if(action.startsWith('earth-pressure-story-'))modalKey=null;
  if(action.startsWith('life-')||action.startsWith('story-')||action.startsWith('living-earth-story-'))modalKey=null;
  if (result && !result.ok) toast(result.message || 'You cannot do that yet.');
  else if(action==='feed'&&result?.ok&&!microbialOriginAdult(state))originScene?.feed(foodGained(foodBefore));
  else if (result?.message&&!(fromCreature&&result.ok)) toast(result.message);
  if(['pause','speed'].includes(action))afterControlPaint({save:true});
  else {
    // Preserve the complete committed authority before cloning a report input.
    // Parallel projection allocation competed with synchronous save allocation;
    // both remain same-turn work, but storage no longer shares that CPU burst.
    saveGame();
    if(commandReportPriority?.authority===state&&commandReportPriority.epoch===projectionEpoch){projectionWanted=true;dispatchProjection();}
    render();
  }
  if(action==='planetary-sector-post')recordUiTiming('command-admission',performance.now()-admissionStarted,{action,startedAt:admissionStarted});
  return result;
}
function actionButton(label, action, id, reason, extra = '', cls = '') {
  return `<button class="small-button ${cls}" data-action="${action}" ${id ? `data-id="${escape(id)}"` : ''} ${extra} ${reason ? `disabled title="${escape(reason)}"` : ''}>${gameActionIcon(action,{id})}${label}</button>${reason?`<span class="disabled-action-reason">${escape(reason)}</span>`:''}`;
}
function siteSelect() {
  return `<select class="site-picker" aria-label="Build location" id="build-site">${presentationSites(state,currentView).filter(s=>s.owned&&(!currentView?.presentation||s.information?.current&&s.information?.status==='direct')).map(s=>`<option value="${escape(s.id)}" ${state.selectedSite===s.id?'selected':''}>${escape(s.name)}${localAuthorityReason(s)?` · ${escape(siteGovernance(s)?.controllerName)}`:''}</option>`).join('')}</select>`;
}
function selectedSite() { const received=currentView?.presentation?.selectedSite;return received?.id===state.selectedSite?received:state.sites.find(s=>s.id===state.selectedSite)||state.sites[0]; }
function siteActionMarkup(view,site){
  if(site.owned)return actionButton((localAuthorityReason(site)?'Inspect her anatomy ':'Tend this body ')+icon('arrow',13),'tend',site.id,null,'','wide-button');
  const kind=site.discovered?'colonize':'explore',action=view.siteActions?.[site.id]?.[kind];
  return actionButton(`${kind==='explore'?'Explore':'Establish a root'} · ${action?.cost||0} bm` ,kind,null,action?.disabledReason,`data-site="${site.id}"`,'wide-button')+`<p class="blocked-reason">${escape(action?.disabledReason||'Material is reserved at your primary heart.')}</p>`+actionPlanSummary(view,`${kind}:${site.id}`);
}
function organCards(view) {
  const site=selectedSite(),selection=bodyWorkspaceSelection();
  const available=new Set(visiblePlanningPlans(state,view,planningSelection).map(p=>p.key));
  const organs=(view.organs||ORGANS).filter(o=>available.has(`build:${o.id}`)||site.organs?.[o.id]);
  const model=bodyOrganSelection(organs,site.organs,selection),o=model.organ;
  selection.category=model.category;selection.organId=model.organId;
  if(!o)return bodyOrganPicker(model,site.organs);
  const owned=site.organs?.[o.id]||0,plan=view.uiPlanSource===view.planning&&view.uiPlanIndex?view.uiPlanIndex.get(`build:${o.id}`):view.planning?.plans.find(p=>p.key===`build:${o.id}`);
  const locked=o.disabledReason&&!String(o.disabledReason).toLowerCase().includes('biomass');
  const growing=state.projects.filter(p=>p.kind==='build'&&p.siteId===site.id&&p.target===o.id);
  const growthStatus=growing.length?`<p role="status">${growing.length} ${escape(o.name)} already paid and growing here. Review its current work in this body's summary or Operations. The price below buys another organ.</p>`:owned?'<p>Already installed here. The quote below is for one additional organ.</p>':'';
  return `${bodyOrganPicker(model,site.organs)}<div id="body-organ-detail" class="organ-list" role="region" aria-label="Selected organ" tabindex="-1"><article class="organ-card ${locked?'locked':''}" data-key="organ-${o.id}">
    <div class="organ-heading"><span class="organ-icon">${icon(o.id,19)}</span><h3>${escape(o.name)}</h3><span class="organ-count">${num(owned)} here</span></div>
    <div class="organ-effect">${escape(o.effect||o.subtitle||'Passive anatomy')}</div>
    ${growthStatus}${bodyOrganQuote(o,plan)}
    <div class="organ-primary-action">${actionButton(`${icon('plus',11)} ${growing.length||owned?'Grow another':'Grow'}`,'build',o.id,o.disabledReason,`data-site="${escape(site.id)}" aria-label="Grow ${escape(o.name)}"`)}${o.disabledReason?`<p class="blocked-reason">${escape(o.disabledReason)}</p>`:'<p>Paid from this body. Shared work may slow construction.</p>'}</div>
    ${gameArtworkFor('organ',{organId:o.id,site,knownOrgans:organs})}
    <p class="organ-description">${escape(o.description)}</p>${o.regen>0?`<button class="small-button secondary" data-tab="operations" data-section="feeding-policy" data-inspect-site="${escape(site.id)}">Review feeding policy and regeneration</button>`:''}${anatomyOrganNote(o,{escape,num})}${actionPlanSummary(view,`build:${o.id}`)}
    ${distributedOrganControls(state,view,o.id,bodyChangePreview)}
    ${owned?`<button class="reabsorb-button" data-action="reabsorb" data-id="${o.id}" data-site="${escape(site.id)}" ${localAuthorityReason(site)?`disabled title="${escape(localAuthorityReason(site))}"`:''}>Review reabsorbing one organ</button>`:''}
  </article></div>`;
}
function civicProjects() {
  const descendants=(currentView?.descendants?.jobs||[]).map(job=>({id:job.id,name:`Found a mind at ${job.siteName}`,progress:job.progress,duration:job.duration,reason:job.reason||job.siteName,cancelAction:'descendant-cancel',cancelReason:job.cancelReason,cancelDescription:job.cancelDescription}));
  const settlements=(currentView?.settlements?.programs||[]).filter(program=>program.status==='building').map(program=>({id:program.id,name:`Collective settlement at ${program.siteName}`,progress:program.progress,duration:1,reason:program.reason||`${program.partnerName} · ${num(program.workRate,2)} work/s`,cancelAction:'settlement-cancel',cancelReason:program.cancelReason,cancelDescription:program.cancelDescription}));
  return [...descendants,...settlements];
}
function projectList() {
  if(currentView?.presentation?.work||currentView?.presentation?.partial)return knowledgeWorkPanel(state,currentView);
  const mobileJobs=currentView?.mobility?.jobs||[];
  const civicJobs=civicProjects();
  const otherJobs=waitableProjects(state).filter(job=>!['project','mobility','descendant','settlement'].includes(job.ref.split(':')[0]));
  const otherHtml=otherJobs.map(job=>{const rate=currentView?.hungerRates?.[job.record?.id],reason=rate?.reason||job.reason;return `<div class="project-row" data-key="other-project-${escape(job.ref)}"><div class="project-top">${escape(job.name)}<span>${Math.floor(percent(job.progress,job.duration))}%</span></div><div class="progress-track"><i style="width:${percent(job.progress,job.duration)}%"></i></div><p class="project-note">${escape(reason||(state.paused?'Paused. Resume time to continue.':'Keep its local support available.'))}</p></div>`;}).join('');
  if (!state.projects.length&&!mobileJobs.length&&!civicJobs.length) return otherHtml||'<p class="empty-state">No projects are underway.</p>';
  return state.projects.map((p,index)=>`<div class="project-row" data-key="project-${p.id}">${gameArtworkFor('process',{kind:'brood',report:{job:p},site:state.sites.find(s=>s.id===p.siteId)})}<div class="project-top">${escape(p.name)}<span>${Math.floor(percent(p.progress,p.duration))}%</span><button data-action="project-priority" data-id="${escape(p.id)}" data-direction="up" aria-label="Raise priority of ${escape(p.name)}" ${index===0?"disabled":""}>↑</button><button data-action="project-priority" data-id="${escape(p.id)}" data-direction="down" aria-label="Lower priority of ${escape(p.name)}" ${index===state.projects.length-1?"disabled":""}>↓</button><button title="Cancel project and recover unspent material" aria-label="Cancel ${escape(p.name)}" data-action="cancel" data-id="${escape(p.id)}">${icon('close',12)}</button></div><div class="progress-track"><i style="width:${percent(p.progress,p.duration)}%"></i></div><p class="project-note">${escape(p.blockedReason || (p.siteId ? state.sites.find(s=>s.id===p.siteId)?.name : 'Distributed thought') || 'Taking shape')}</p></div>`).join('')+mobileJobs.map(job=>`<div class="project-row" data-key="mobile-project-${escape(job.id)}"><div class="project-top">${escape(job.name)}<span>${Math.floor(percent(job.progress,job.duration))}%</span><button title="${escape(job.cancelReason||job.cancelDescription||'Cancel this work')}" aria-label="Cancel ${escape(job.name)}" data-action="mobility-cancel" data-id="${escape(job.id)}" ${job.cancelReason?'disabled':''}>${icon('close',12)}</button></div><div class="progress-track"><i style="width:${percent(job.progress,job.duration)}%"></i></div><p class="project-note">${escape(job.reason||job.siteName)}</p></div>`).join('')+civicJobs.map(job=>`<div class="project-row" data-key="civic-project-${escape(job.id)}"><div class="project-top">${escape(job.name)}<span>${Math.floor(percent(job.progress,job.duration))}%</span><button title="${escape(job.cancelReason||job.cancelDescription||'Cancel this work')}" aria-label="Cancel ${escape(job.name)}" data-action="${job.cancelAction}" data-id="${escape(job.id)}" ${job.cancelReason?'disabled':''}>${icon('close',12)}</button></div><div class="progress-track"><i style="width:${percent(job.progress,job.duration)}%"></i></div><p class="project-note">${escape(job.reason)}</p></div>`).join('')+otherHtml;
}
function logList(limit = 4,entries=activityGroups(presentationLogs(state,currentView)).important) {
  return [...entries].reverse().slice(0,limit).map(l=>`<li class="log-entry ${escape(l.tone || '')}" data-key="log-${l.id}"><time>${time(l.time)}</time><span>${escape(vesselDisplayText(l.text,receivedLateView(currentView)?.fleet?.vessels||[]))}</span></li>`).join('');
}
function knownWaitTargets(){return presentationWaitTargets(state,currentView)??waitableProjects(state);}
function advanceUntilControls(){return currentView?.advanceUntil?lazyDetails('advance-until-controls','Advance to a chosen condition',()=>advanceUntilPanel(currentView.advanceUntil,{preview:advanceUntilPreview,running:waitingFor?.action==='advance-until-step'}),{expanded:expandedDisclosures,className:'bounded-advance-controls'}):'';}
function waitControls(){
  const targets=knownWaitTargets();if(!targets.length&&!waitingFor)return '';
  if(waitingFor)return `<div class="project-wait" role="status"><span>Waiting for ${escape(waitingFor.name)}. Important events and stopped work interrupt.</span><button class="small-button secondary" data-ui="wait-stop">Stop waiting</button></div>`;
  const selected=targets.some(p=>p.ref===waitSelection)?waitSelection:targets[0]?.ref;
  return `<div class="project-wait"><label for="wait-project">Wait for a selected project</label><select id="wait-project">${targets.map(p=>`<option value="${escape(p.ref)}"${p.ref===selected?' selected':''}>${escape(p.name)}</option>`).join('')}</select><button class="small-button secondary" data-ui="wait-start" data-wait-ref="${escape(selected)}">Wait for this work</button><small>Critical events and stopped work interrupt. Routine activity does not.</small></div>`;
}
function routineLog(limit=250){const rows=activityGroups(presentationLogs(state,currentView)).routine;return rows.length?`<details class="routine-activity" data-key="routine-activity"><summary>Routine activity · ${rows.length}</summary><ul class="log-list">${logList(limit,rows)}</ul></details>`:'';}
function lowerPanels() {
  return `<div class="lower-grid"><section class="panel log-preview"><div class="panel-head"><span class="panel-title">The inner voice</span><button class="eyebrow" data-tab="chronicle" style="color:var(--green)">All memories ${icon('arrow',12)}</button></div><details class="compact-log" data-key="compact-inner-voice"><summary>Recent memories</summary><ul class="log-list">${logList(5)}</ul>${routineLog(20)}</details></section><section class="panel"><div class="panel-head"><span class="panel-title">Taking shape</span><span class="eyebrow">${currentView?.presentation?presentationProjects(state,currentView).length:waitableProjects(state).length} known commitments</span></div>${waitControls()}${advanceUntilControls()}${projectList()}</section></div>`;
}
function selectedEnvironment(view,paused=state.paused){
 const site=view.presentation?.selectedSite||(!view.presentation?selectedSite():null);
 if(!site||view.presentation&&site.information?.current!==true)return null;
 const rate=view.siteRates?.[site.id]||{},habitat=state.localHabitat?.siteId===site.id?state.localHabitat:null;
 const source=habitat?{siteId:site.id,initialStockKg:habitat.initialStockKg,stockKg:site.feedstock}:null;
 return environmentStage({site,source,hiddenBodies:view.hiddenBodies?.bodies||[],rate:rate.localHabitat?.extractionKgPerSecond??rate.gather??0,paused});
}
function selectedEnvironmentPanel(view){
 const site=view.presentation?.selectedSite||(!view.presentation?selectedSite():null);
 return environmentStagePanel(selectedEnvironment(view),{assets:ENVIRONMENT_ART_MANIFEST,intactMarkup:gameArtworkFor('environment',{site})});
}
function colonyPlanProjection(authority,frame){const current=colonyPlanCacheState===authority&&frame.meta.authority===authority&&colonyPlanCacheAt===authority.elapsed&&frame.state.elapsed===authority.elapsed&&colonyPlanCacheSite===authority.selectedSite&&frame.state.selectedSite===authority.selectedSite;return {results:current?colonyPlanResults:null,stale:!!colonyPlanResults&&!current};}
function foodManagementPanel(view,{siteId=null,theaterId=null}={}){
 const m=view.foodVulnerability;if(!m)return '';const targets=(m.targets||[]).filter(t=>siteId?t.siteId===siteId:theaterId?t.theaterId===theaterId:false),keys=new Set(targets.map(t=>t.key));
 const filtered={...m,targets,symptoms:(m.symptoms||[]).filter(r=>keys.has(r.digestorId))};let review='';
 if(foodManagementPreview&&keys.has(foodManagementPreview.payload.key)){const {action,payload}=foodManagementPreview,q=quoteFoodManagement(state,action,payload);review=`<section class="panel food-management-review" tabindex="-1" aria-label="Food management review"><h3>${escape(q.name||'Review food management')}</h3><p>${escape(q.description||q.reason||q.message)}</p>${q.ok?`<p>Up-front cost: ${formatMass(q.costKg||0)}${q.duration?` · ${num(q.duration)} seconds of allocated work`:''}</p><button class="small-button" data-food-commit>Confirm this order</button>`:''}<button class="small-button" data-food-close>Close</button></section>`;}
 return foodVulnerabilityPanel(filtered,{selectedKey:foodManagementSelection})+review;
}
function optionalColonyGuidance(view,site,patches){
 if(state.openingGuidance?.dismissed)return '';const seen=new Set(state.openingGuidance?.seen||[]),raw=patches.length&&!seen.has('colony-flow'),stages=(view.forces?.groups||[]).some(g=>g.actorId==='player'&&g.location?.siteId===site.id)&&!seen.has('staged-orders');
 if(!raw&&!stages)return '';return `<aside class="panel colony-next-step"><h3>Two ways to reduce repeated orders</h3>${raw?`<p><strong>Give patches different jobs.</strong> A collecting patch can hold a finite raw meal, send it along a paid local connection, and let a supplied digestive patch process it. Raw food cannot fund growth until digestion finishes.</p><button class="small-button" data-colony-guidance="colony-flow" data-guide-site="${escape(site.id)}">Set up collection and digestion</button>`:''}${stages?`<p><strong>Give a sequence of orders.</strong> Choose a group, set its spending limits, then order its journey and work. It stops when a step cannot proceed. Spent food and finished work stay spent.</p><button class="small-button" data-colony-guidance="staged-orders" data-guide-site="${escape(site.id)}">Inspect staged orders</button>`:''}<button class="small-button" data-colony-guidance-dismiss>Dismiss these tips</button></aside>`;
}
function selectedColonyPanels(view){
 const site=view.presentation?.selectedSite;
 if(!site?.information?.current||!site.owned||site.ruined||!(site.health>0)||!microbialOriginAdult(state))return '';
 const habitats=(view.colonyFields?.habitats||[]).filter(h=>h.sites.includes(site.id));
 const patches=(view.colonyFields?.patches||[]).filter(p=>p.siteId===site.id);
 const allowFounding=habitats.length>0&&!localAuthorityReason(site);
 const network=(patches.length||allowFounding)?lazyDetails('selected-colony-'+site.id,'Colonial branches · '+patches.filter(p=>!p.abandoned).length+' local patches',()=>colonyFieldsPanel(view.colonyFields,{site,allowFounding,selectedPatchId:colonyPatchSelection,preview:colonyPreview?.siteId===site.id?colonyPreview:null,paused:state.paused,elapsed:state.elapsed,networkLayer:colonyNetworkLayers[site.id]||'activity'}),{expanded:expandedDisclosures,className:'panel colony-workspace-disclosure'}):'';
 const responses=view.colonyHumanResponse?.visible?lazyDetails('colony-human-response','Observed responses & local interventions',()=>colonyHumanResponsePanel(view.colonyHumanResponse,{preview:colonyHumanPreview}),{expanded:expandedDisclosures,className:'panel colony-workspace-disclosure'}):'';
 const commandModel=colonyCommandView(view,{siteId:site.id,patchId:colonyCommandSelection||colonyPatchSelection,planResults:view.uiColonyPlanCache?.results||null,workContext:view.colonyWorkContext?.[site.id]});
 if(view.uiColonyPlanCache?.stale)commandModel.note+=' The earlier comparison is stale because the authoritative state, time or selected site changed. Compare again for current quotes.';
 const inbox=commandModel.visible?lazyDetails('colony-command-'+site.id,'Decisions & complete plans · '+commandModel.groups.length+' recorded causes',()=>colonyCommandPanel(commandModel,{preview:colonyPlanPreview?.siteId===site.id?colonyPlanPreview:null}),{expanded:expandedDisclosures,className:'panel colony-workspace-disclosure'}):'';
 const doctrines=patches.some(p=>!p.abandoned)?lazyDetails('colony-doctrines-'+site.id,'Bounded colony doctrines',()=>colonyDoctrinesPanel(view.colonyDoctrines,{site,patches,preview:colonyDoctrinePreview?.payload?.siteId===site.id?colonyDoctrinePreview:null}),{expanded:expandedDisclosures,className:'panel colony-workspace-disclosure'}):'';
 return optionalColonyGuidance(view,site,patches)+network+inbox+doctrines+responses+foodManagementPanel(view,{siteId:site.id});
}
const organTotal=site=>Object.values(site?.organs||{}).reduce((a,b)=>a+Number(b),0);
// While the body is new, the creature and its next choice are the page.
function livingFirst(view){return tab==='body'&&currentPlace(view)&&(!microbialOriginAdult(state)?!!view.microbialOrigin&&!view.microbialOrigin.legacy:!!bodyMoment(state,view));}
function bodyView(view) {
  if(!livingFirst(view))return bodyWorkspaceView(view);
  const grown=microbialOriginAdult(state),stage=livingStage(state,view,{grown}),details=()=>bodyWorkspaceView(view);
  return stage+(grown&&organTotal(selectedSite())>6?details():lazyDetails(grown?'grown-details':'origin-details',grown?'Look closer: anatomy, feeding ground and everything else':'Look closer: conditions, tissues and every other choice',details,{expanded:expandedDisclosures,className:'origin-details'}));
}
function bodyWorkspaceView(view) {
  if(!currentPlace(view))return contestedSections(state,view,'body')+deprecatedCoexistence(view,'body')+knowledgeReportPanel(state,view)+mindContinuityPanel(state,view,mindChangePreview)+lowerPanels();
  if(!microbialOriginAdult(state))return microbialOriginPanel(state,view,{escape,num});
  const unlocked=unfoldingState(knownPlanningState(state,view),view),site=selectedSite(),selection=bodyWorkspaceSelection();
  const plans=visiblePlanningPlans(state,view,planningSelection),goal=plans.find(p=>p.key===(planningSelection||view.planning?.defaultKey))||plans.find(p=>p.key===view.planning?.defaultKey)||(view.planning?.campaignGoal?null:plans[0]);
  const count=Object.values(site.organs||{}).reduce((a,b)=>a+Number(b),0);
  const originalFilm=state.microbialOrigin&&!state.microbialOrigin.legacy&&state.microbialOrigin.siteId===state.selectedSite&&!site.organs?.feeder;
  const localBody=!!view.localHabitat?.active&&view.localHabitat.siteId===state.selectedSite;
  const earlyFilm=originalFilm&&state.microbialOrigin.version===4&&!localBody;
  const feedReason=localAuthorityReason(site)||(originalFilm?view.microbialOrigin?.feedReason:'');
  const pulseAmount=originalFilm?2*(view.microbialRates?.intakeKgPerSecond||0):3;
  const tools=bodyWorkspaceTools({predatory:!!view.predatoryGrowth,local:localBody,film:originalFilm,selected:selection.tool});selection.tool=tools.tool;
  let content='';
  if(tools.tool==='growth')content=`<section id="opening-organ-choices" class="growth-panel" tabindex="-1"><div class="body-context-heading"><h3>${localAuthorityReason(site)?'Her local anatomy':'Grow your body'}</h3><span>One organ, one local commitment</span></div>${organCards(view)}${!localBody&&!site.organs?.feeder?`<div class="body-original-feeding"><button class="feed-button" data-action="feed" ${feedReason?`disabled title="${escape(feedReason)}"`:''}>${icon('feed',19)} Draw food <span>up to ${formatMass(pulseAmount)}</span></button><p>${escape(feedReason||firstGrowthHint(state,view))}</p>${earlyFilm&&!feedReason?adultFilmSummary(state,view):''}</div>`:''}</section>`;
  else if(tools.tool==='feeding')content=`${predatoryGrowthPanel(view.predatoryGrowth,{selection,compact:true})}${lazyDetails('feeding-expression-'+site.id,'Feed, learn, express · plan a genetic adaptation',()=>feedingExpressionPanel(feedingExpressionPlan(view,{mutationId:feedingExpressionSelection})),{expanded:expandedDisclosures,className:'panel colony-workspace-disclosure'})}${hiveMutationsPanel(view.hiveMutations)}${originalFilm?`<section id="opening-feeding-strategy" class="opening-feeding-controls" data-key="opening-feeding-controls" tabindex="-1">${microbialRetainedTemplate(state,view,{compact:true})}${microbialOriginMemory(state,view)}</section>`:''}`;
  else if(tools.tool==='ground'){localInspectionId=preferredLocalInspection(view.localHabitat,localInspectionId)?.id||null;content=localOrganismPanel(state,view,localInspectionId,localOrganInspectionId,{compact:true,omitNeuralMeld:true});}
  else {
    const anatomyKey=experienceBodyKey(state,view);
    content=`<section id="body-shape" tabindex="-1"><div id="body-shape-preview" class="anatomy-panel"><div class="panel-head"><span class="panel-title">Your anatomy · ${escape(site.name)}</span><span class="live-status"><i class="status-dot"></i>${state.paused?'DORMANT':'ALIVE'}</span></div><div class="anatomy-stage"><div class="art-holder" data-static-key="${escape(anatomyKey)}" style="height:100%;width:100%;display:contents">${specimenDrawing(anatomyKey,view)}</div></div><div class="anatomy-footer"><span>${num(count)} ORGANS HERE</span><span>EXPOSURE ${num(state.exposure)}%</span></div></div>${bodyInspectionPanel(view,unlocked)}</section>`;
  }
  return `<section id="body-workspace" class="panel body-workspace${earlyFilm?' early-film-body':''}" data-body-workspace data-key="body-workspace"><div data-key="body-status-slot">${bodyStatusPanel(site,view,{sitePicker:siteSelect(),authority:localAuthorityReason(site),goal,goalLifecycle:goal?planningGoalState(state,view,goal):null,projects:presentationProjects(state,view),tools:tools.html})}</div>${localNeuralMeldPanel(state,view)}<div id="body-workspace-content" tabindex="-1" data-key="body-workspace-content-${tools.tool}">${content}</div></section>${selectedColonyPanels(view)}${communityHuntingPanel(state,view,communityInspectionId)}${hiddenBodiesPanel(view.hiddenBodies)}${bodyFurtherSections(view,unlocked)}${openingResourceAccount(state,view)}${lowerPanels()}`;
}
// Only the selected inspection is rendered. Switching views is UI state, never
// a command, an extra forecast, or an implied change to installed anatomy.
function bodyInspectionPanel(view, unlocked) {
  const choices=[['landscape','Landscape'],['interior','Interior'],['stores','Size & stores']];
  const selected=choices.some(([id])=>id===bodyInspection)?bodyInspection:'landscape';
  const helpers={escape,num,icon,actionButton};
  const interior=selected==='interior'?livingInteriorPanel(state,view,interiorSelection):null;
  if(interior)interiorSelection=interior.selection; // Ephemeral UI selection only.
  const content=selected==='stores'&&(view.presentation?.partial||view.presentation&&state.sites.filter(t=>t.owned).length>view.presentation.known.ownedCount)?knownNetworkNotice(view)+knowledgeReportPanel(state,view):selected==='landscape'?selectedEnvironmentPanel(view)+livingAreaPanel(state,view,helpers):selected==='interior'?bodyFlowPanel(bodyFlowView(state,view,state.selectedSite))+interior.html:campaignBodyHistoryPanel(view.campaignBodyHistory)+physicalScalePanel(state,view,helpers)+(unlocked.anatomy?anatomyPanel(state,view,helpers):'')+gameArtworkFor('transition',{kind:'multicellular',state})+microbialOriginMemory(state,view);
  return `<div class="body-inspection" data-key="body-inspection"><div class="body-inspection-tabs" role="tablist" aria-label="Inspect this body">${choices.map(([id,label])=>`<button type="button" role="tab" id="body-inspection-${id}" data-body-inspection="${id}" aria-selected="${id===selected}" aria-controls="body-inspection-content" tabindex="${id===selected?0:-1}">${label}</button>`).join('')}</div><div id="body-inspection-content" role="tabpanel" aria-labelledby="body-inspection-${selected}" tabindex="0" data-key="body-inspection-content-${selected}">${content||'<p class="body-inspection-empty">No installed interior anatomy is recorded at this place.</p>'}</div></div>`;
}

function localPathsPanel(view) {
  const paths=view.hungerPaths;if(!paths?.visible)return '';
  const locations=new Map((state.hungerPaths?.journeys||[]).map(row=>[row.id,row.siteId]));
  const local=paths.journeys.filter(row=>locations.get(row.id)===state.selectedSite);
  const elsewhere=paths.journeys.filter(row=>locations.get(row.id)!==state.selectedSite);
  const otherPlaces=[...new Map(elsewhere.map(row=>[locations.get(row.id),row])).entries()].filter(([id])=>id&&state.sites.some(t=>t.id===id&&t.discovered&&(t.act||1)<=state.campaign.act));
  const notice=compactWorkNotice(local.filter(row=>row.status==='interrupted'));
  const localView={...view,hungerPaths:{...paths,journeys:local}};
  return `${notice?`<p class="compact-work-notice">${escape(notice)}</p>`:''}${lazyDetails(`local-paths-details-${state.selectedSite}`,`Paths at ${escape(selectedSite().name)}${local.length?` · ${local.length} recorded undertakings`:''}`,()=>hungerPathsPanel(state,localView,{escape,num,icon,actionButton}),{expanded:expandedDisclosures})}${otherPlaces.length?`<div class="local-life-elsewhere"><p>Recorded commitments at other places</p>${otherPlaces.map(([id,row])=>`<button type="button" class="small-button secondary" data-tab="life" data-section="life-paths-section" data-inspect-site="${escape(id)}">${escape(row.siteName)} · ${elsewhere.filter(r=>locations.get(r.id)===id).length}</button>`).join('')}</div>`:''}`;
}

function localIncorporationPanel(view) {
  const v=view.hungerIncorporation;if(!v?.visible)return '';
  const work=(v.jobs||[]).filter(j=>j.siteId===state.selectedSite&&j.status==='building');
  const notice=compactWorkNotice(work);
  const suspended=(v.batches||[]).filter(b=>b.siteId===state.selectedSite&&b.status==='suspended');
  return `${notice?`<p class="compact-work-notice">${escape(notice)}</p>`:''}${suspended.length?'<p class="blocked-reason">Living support is failing here. Review the surviving groups and their remaining support reserve.</p>':''}${lazyDetails(`local-incorporation-details-${state.selectedSite}`,`Living groups at ${escape(selectedSite().name)}`,()=>hungerIncorporationPanel(state,view,{escape,num,icon,actionButton}),{expanded:expandedDisclosures})}`;
}

function bodyFurtherSections(view, unlocked) {
  const coexistence=contestedSections(state,view,'body')+deprecatedCoexistence(view,'body');
  if(view.presentation?.partial)return coexistence+compactSections([{id:'body-arrangements',title:'Local anatomy and instructions',html:()=>livingBodyNetworkPanel(view,state.selectedSite)+planetaryDevelopmentPanel(state,view)+distributedBodyPanel(state,view,bodyChangePreview,instinctDrafts[state.selectedSite]||{})+mindContinuityPanel(state,view,mindChangePreview)+currentLocalBodyControls(state,view,{escape,num,icon,actionButton})},{id:'body-construction',title:'Construction plans',html:()=>localLifePlansPanel(state,view,{escape,num,icon,actionButton})}],'Organism sections',expandedDisclosures,{mobileShortcuts:false});
  const helpers={escape,num,icon,actionButton};
  const bodyWork=[...(view.lifeBody?.jobs||[]),...(view.lifeBody?.options||[]).filter(row=>row.installed&&(row.activeReason||row.renewalNeeded)),...(view.evolutionBody?.jobs||[]),...(view.evolutionBody?.active?[{...view.evolutionBody.active,installed:true}]:[])];
  return `${coexistence}${view.livingWorldGuidance?.sections.some(x=>x.system==='body')?`<section id="living-world-body-plans">${progressiveLivingWorldSection(state,view,'body',bodyPlansPanel(state,encounteredBodyPlansView(state,view)))}</section>`:''}${compactSections([
    {id:'body-arrangements',title:'Living anatomy & senses',notice:compactWorkNotice(bodyWork),html:()=>livingBodyNetworkPanel(view,state.selectedSite)+planetaryDevelopmentPanel(state,view)+mindContinuityPanel(state,view,mindChangePreview)+distributedBodyPanel(state,view,bodyChangePreview,instinctDrafts[state.selectedSite]||{})+(unlocked.anatomy?lifeBodyPanel(state,view,helpers):'')+evolutionBodyPanel(state,view,helpers)},
    {id:'body-construction',title:'Construction plans',visible:!!(unlocked.construction&&view.experiencePlans?.plans),notice:compactWorkNotice(view.experiencePlans?.plans||[]),html:()=>unlocked.construction?experiencePlansPanel(state,view,helpers):''},
    {id:'body-supply',title:'Relocation & work priorities',visible:!!(view.regionalMobility?.available||view.regionalMobility?.jobs?.length||unlocked.coordination&&view.coordination),notice:compactWorkNotice(view.regionalMobility?.jobs||[]),html:()=>regionalMobilityPanel(state,view,helpers)+(unlocked.coordination?coordinationPanel(state,view,helpers):'')},
  ],'Organism sections',expandedDisclosures,{mobileShortcuts:false})}`;
}
function coordinatedSequenceReview(view){if(!forceSequencePreview||forceSequencePreview.siteId!==state.selectedSite||!view.presentation?.selectedSite?.information?.current)return '';const {action,payload}=forceSequencePreview,quote=quoteForceCoordination(state,action,payload);return forceCoordinationReviewPanel({action,payload,quote},{escape,num,actionButton});}

function operationsView(view) {
  const overview=lazyDetails('campaign-command-overview','Across the colony · causes, dependencies and responses',()=>campaignCommandOverviewPanel(campaignCommandOverview(view),campaignOverviewSelection),{expanded:expandedDisclosures,className:'panel colony-workspace-disclosure'});
  if(!view.planetaryInvasion?.active)return '<p class="screen-task-note">Review an order before paying. An accepted staged sequence advances automatically only while its next stage meets the stated conditions; a blocked stage waits. Separate suggested campaigns require a new order.</p>'+overview+regionalOperationsView(view);
  const supportControls=`${view.foodVulnerability?.targets?.some(t=>t.theaterId===invasionSelection)?'<button class="small-button secondary" data-tab="operations" data-section="operation-food-condition">Food condition</button>':''}${view.planetaryRouteWindows?'<button class="small-button secondary" data-tab="operations" data-section="operation-passage-conditions">Passage conditions</button>':''}`;
  return planetaryInvasionPanel(view.planetaryInvasion,{selectedId:invasionSelection,operationsPriority:operationsPriorities.get(invasionSelection)||null,preview:invasionPreview,showWarnings:false,expanded:expandedDisclosures,supportControls})+overview+'<section id="operation-food-condition">'+foodManagementPanel(view,{theaterId:invasionSelection})+'</section><section id="operation-passage-conditions">'+lazyDetails('passage-windows','Passage conditions · choose when to cross',()=>planetaryRouteWindowsPanel(view.planetaryRouteWindows,{preview:routeWindowPreview}),{expanded:expandedDisclosures,className:'panel colony-workspace-disclosure'})+'</section>'+lazyDetails('planetary-local-controls','Local bodies and earlier commitments',()=>`<p>The planetary invasion is the main devouring campaign. Earlier local controls remain available here. Regional fallback endings are in Lesser paths.</p>${regionalOperationsView({...view,planetaryInvasion:null})}`,{expanded:expandedDisclosures,className:'panel'});
}
// Explicit links into earlier local work must reveal the lazy fallback before
// its target is located; ordinary planetary navigation keeps it collapsed.
function revealRequestedRegionalOperations(target,navigation={}){
 if(!currentView?.planetaryInvasion?.active)return;
 if(target.dataset.campaignInspect||target.dataset.operationSite||navigation.key||(navigation.section&&!['planetary-invasion','invasion-nuclear-response','shared-attention-priorities','invasion-command-route','invasion-orders-start','operation-food-condition','operation-passage-conditions'].includes(navigation.section)))expandedDisclosures.add('planetary-local-controls');
}
function regionalOperationsView(view) {
  const coexistence=lazyDetails('feeding-policy-details','Feeding policy · current strategy, paid changes and recovery',()=>`<section id="feeding-policy">${view.presentation?knowledgePolicyPanel(state,view):hungerSovereigntyPanel(state,view,{escape,num,icon,actionButton})}</section>`,{expanded:expandedDisclosures,className:'panel'})+lazyDetails('diplomacy-access-details','Agreements · entry, extraction and required Envoys',()=>diplomacyAccessPanel(state,view,{escape,actionButton}),{expanded:expandedDisclosures,className:'panel'})+lazyDetails('continental-fronts-details','Continental expeditions · anatomy, access and paid front preparation',()=>hungerDomainsPanel(state,view,{escape,num,icon,actionButton}),{expanded:expandedDisclosures,className:'panel'})+planetaryInvasionPanel(view.planetaryInvasion,{selectedId:invasionSelection,operationsPriority:operationsPriorities.get(invasionSelection)||null,preview:invasionPreview,showWarnings:false,expanded:expandedDisclosures})+hiveCommandPanel(view.hiveCommand)+campaignCommandPanel(state,view,campaignInspectionId)+humanCoalitionOperationsNotice(state,view)+humanCoalitionOperationsPanel(state,view)+contestedSections(state,view,'operations')+deprecatedCoexistence(view,'operations');
  if(view.presentation&&!currentPlace(view))return coexistence+knowledgeReportPanel(state,view)+conflictRecoveryPanel(state,{...view,strategicOperations:view.presentation.localControls?.strategicOperations??null},{conflictPreview,conflictDraft})+knowledgeForcesPanel(view)+predatoryCampaignPanel(state,view)+lowerPanels();
  
  const helpers={escape,num,icon,actionButton};
  if(view.presentation){
    const ids=new Set((view.presentation.forces||[]).filter(g=>g.actorId==='player'&&g.information?.current).map(g=>g.id));
    const direct=new Set((view.presentation.mapSites||[]).filter(t=>t.information?.current&&t.information.status==='direct').map(t=>t.id));
    const localForces={...view.forces,groups:(view.forces?.groups||[]).filter(g=>ids.has(g.id)),operations:(view.forces?.operations||[]).filter(o=>o.actorId==='player'&&direct.has(o.sourceId)),sites:(view.forces?.sites||[]).filter(t=>direct.has(t.id)),occupations:(view.forces?.occupations||[]).filter(t=>direct.has(t.siteId||t.id)),sourceOptions:(view.forces?.sourceOptions||[]).filter(t=>direct.has(t.id))};
    const production=view.production?{...view.production,sites:view.production.sites.filter(t=>direct.has(t.id)),orders:view.production.orders.filter(o=>direct.has(o.siteId)),options:view.production.options.filter(o=>direct.has(o.siteId))}:null;
    const coordination=view.coordination?{...view.coordination,supply:(view.coordination.supply||[]).filter(t=>direct.has(t.id))}:null;
    const localView={...view,forces:localForces,production,coordination,strategicOperations:view.presentation.localControls?.strategicOperations??null};
    return coexistence+forcesPanel(knownPlanningState(state,view),localView,helpers,operationDraft,groupRoutes,forceDisplay)+coordinatedSequenceReview(view)+compactSections([
      {id:'operations-predatory-campaigns',title:'Staged local campaigns',notice:predatoryCampaignNotice(state,view),html:predatoryCampaignPanel(state,view)},
      {id:'operations-objectives',title:'Objectives & recovery',html:currentLocalStrategicControls(state,view,helpers)+conflictRecoveryPanel(state,localView,{...helpers,conflictPreview,conflictDraft})},{id:'operations-observed',title:'Received formations',html:knowledgeForcesPanel(view)},
      {id:'operations-production',title:'Standing brood orders',html:productionPanel(state,localView,helpers,productionDraft)},
      {id:'operations-priorities',title:'Work & supply priorities',html:coordinationPanel(state,localView,helpers)},
    ],'Operations sections')+lowerPanels();
  }
  return `${coexistence}${forcesPanel(state,view,helpers,operationDraft,groupRoutes,forceDisplay)}${coordinatedSequenceReview(view)}${compactSections([
    {id:'operations-predatory-campaigns',title:'Staged local campaigns',notice:predatoryCampaignNotice(state,view),html:predatoryCampaignPanel(state,view)},
    {id:'operations-movement',title:'Local movement & provisions',html:contextualMovementPanel(state,view,groupRoutes)},
    {id:'operations-objectives',title:'Connection, protection & withdrawal',notice:compactWorkNotice(view.strategicOperations?.jobs||[]),html:strategicOperationsPanel(state,view,helpers)},
    {id:'operations-production',title:'Standing brood orders',notice:compactWorkNotice(view.production?.orders||[]),html:productionPanel(state,view,helpers,productionDraft)},
    {id:'operations-priorities',title:'Work & supply priorities',html:coordinationPanel(state,view,helpers)},
  ],'Operations sections')}${lowerPanels()}`;
}
function knownLocalTerritoryControls(view){
 if(!currentPlace(view))return '';
 const site=state.sites.find(t=>t.id===state.selectedSite),u=unfoldingState(knownPlanningState(state,view),view);if(!site?.owned)return '';
 const supply=u.logistics?`<details id="territory-supply" class="panel"><summary>Food reserve & shipments</summary><label for="site-reserve">Keep food here</label><select id="site-reserve" aria-label="Keep food here (kg)">${[...new Set([...LOCAL_RESERVES.filter(n=>state.campaign.act>=4||n<=500),site.reserve])].sort((a,b)=>a-b).map(n=>`<option value="${n}"${site.reserve===n?' selected':''}>${n} kg</option>`).join('')}</select>${actionButton(site.importPriority?'Stop priority supply':'Request supply','supply',null,'',`data-site="${escape(site.id)}" aria-pressed="${!!site.importPriority}"`)}</details>`:'';
 const creatures=view.creatures?.length?`<details class="panel"><summary>Grow independent bodies here</summary><p>These bodies begin here and carry their own supplies.</p><div class="card-grid">${view.creatures.map(c=>`<article class="discovery-card"><h3>${escape(c.name)}</h3><p>${escape(c.description)}</p><p>${formatMass(c.cost)}</p>${actionButton('Grow here','creature',c.id,c.disabledReason,`data-site="${escape(site.id)}"`)}${c.disabledReason?`<p class="blocked-reason">${escape(c.disabledReason)}</p>`:''}</article>`).join('')}</div><button class="small-button secondary" data-tab="operations">Give orders</button></details>`:'';
 return supply+creatures;
}
function knowledgeTerritoryView(view){
 const p=view.presentation,site=p.selectedSite,locations=sitesOnMap(),act=state.campaign.act;
 const knownSites=(p.mapSites||[]).filter(t=>(t.act||1)<=act);
const mapKey='received-'+mapMode+state.selectedSite+JSON.stringify(locations.map(t=>[t.id,t.x,t.y,t.discovered,t.owned,t.owner,t.organs,t.structures]))+JSON.stringify(p.forces||[])+JSON.stringify(campaignMapProjection(view))+(view.campaignBodyHistory?.signature||'');
 const selector=`<label for="territory-site">Inspect location</label><select class="site-picker" id="territory-site">${knownSites.map((t,i)=>`<option value="${escape(t.id)}"${t.id===state.selectedSite?' selected':''}>${escape(t.discovered?t.name:`Unknown region ${i+1}`)}</option>`).join('')}</select>`;
 const map=`<section class="panel"><h2>Received geography</h2><div class="faction-actions" role="group" aria-label="Map scale">${[['basin','Birthplace'],...(act>=3?[['world','Earth']]:[]),...(act>=5?[['stellar','Beyond Earth']]:[])].map(([id,name])=>`<button class="small-button secondary" data-ui="${id}" aria-pressed="${mapMode===id}">${name}</button>`).join('')}</div><div class="map-stage" data-static-key="${escape(mapKey)}">${mapDrawing(mapKey,locations)}</div><p class="knowledge-dateline">The map shows what you last knew. Older reports may no longer describe what is there.</p></section>`;
 let detail=knowledgeReportPanel(state,view);
 if(currentPlace(view)&&site){const rate=view.siteRates?.[site.id];detail=`<section class="panel knowledge-panel"><h2>${escape(site.name)}</h2><p>Your body here</p>${selectedEnvironmentPanel(view)}<dl class="living-earth-metrics"><div><dt>Body reserve</dt><dd>${knownNumber(site.biomass)} kg</dd></div><div><dt>Ground food (unabsorbed)</dt><dd>${knownNumber(site.feedstock)} kg</dd></div><div><dt>Power used / supplied</dt><dd>${knownNumber(rate?.used)} / ${knownNumber(rate?.supply)}</dd></div><div><dt>Health</dt><dd>${Number.isFinite(site.health)?knownNumber(site.health*100)+'%':'Not received'}</dd></div></dl><p class="territory-supply-summary">${rate?.connected===true?'Connected to the home reserve network.':rate?.connected===false?'Disconnected: distant stores cannot be spent here.':'Current supply connection not reported.'} ${Number.isFinite(rate?.importRate)?`Projected reserve-target supply from home ${formatMassRate(rate.importRate)} in game time (excludes other bodies’ exports into home; paused time moves no food).`:''} ${rate?.supplyReason?escape(rate.supplyReason):''}${Number.isFinite(rate?.survivalWindow)?` Power-failure survival estimate ${num(rate.survivalWindow)} game seconds at current conditions.`:''}</p><p>Knowing the way is only the start. Check the route and local supplies before sending an order.</p>${siteActionMarkup(view,site)}</section>`;}
 detail=detail.replace('</h2>',`</h2>${territoryStatusPanel(view,{selectedGroupId:territoryInspectionGroupId,mass:formatMass,rate:formatMassRate})}`);
 const q=!currentPlace(view)&&site?view.siteActions?.[site.id]?.[site.discovered?'colonize':'explore']:null;
 const contact=q&&!site.owned?`<section class="panel">${actionButton(`${site.discovered?'Review establishing a root':'Explore'} · ${formatMass(q.cost)}`,site.discovered?'colonize':'explore',null,q.disabledReason,`data-site="${escape(site.id)}"`)}${q.disabledReason?`<p class="blocked-reason">${escape(q.disabledReason)}</p>`:''}</section>`:'';
 const environment=knowledgeEnvironmentPanel(state,view,{escape,num,actionButton});
 const local=currentPlace(view)?compactSections([{id:'territory-earth-pressure',title:'Human demands & local objectives',html:earthPoliticsTerritoryPanel(state,view)+predatoryCampaignTerritoryPanel(state,view)},{id:'territory-environment',title:'Living area & environment',html:environment},{id:'territory-living-planet',title:'Food web & civic provisions',html:livingPlanetPanel(state,readOnlyEcologyView(view),{escape,num},planetPanel)},{id:'territory-civic-projects',title:'Shared assets & owners',html:()=>deprecatedOptionalPanel(()=>civicPowersPanel(state,view,'projects'))},{id:'territory-conflict-ruins',title:'Observed damage & recovery',html:conflictRuinsPanel(state,view)},{id:'territory-planetary',title:'Shared geographic undertakings',html:()=>deprecatedOptionalPanel(()=>planetaryUndertakingPanel(state,view))},{id:'territory-development',title:'Paid regional infrastructure',html:()=>deprecatedOptionalPanel(()=>regionalDevelopmentPanel(state,view,{escape,num,actionButton}))}],'Territory sections'):compactSections([{id:'territory-earth-pressure',title:'Human demands & local objectives',html:earthPoliticsTerritoryPanel(state,view)+predatoryCampaignTerritoryPanel(state,view)},{id:'territory-environment',title:'Living area & environment',html:environment},{id:'territory-conflict-ruins',title:'Observed damage & recovery',html:conflictRuinsPanel(state,view)}],'Territory sections');
 return `${knownNetworkNotice(view)}<div class="main-grid">${map}<div>${selector}${detail}${contact}${mindContinuityPanel(state,view,mindChangePreview)}</div></div>${openingResourceAccount(state,view)}${knowledgeEarthContext(state,view,{escape,num})}${contestedSections(state,view,'map')}${deprecatedCoexistence(view,'map')}${knowledgeResponsePanel(state,view)}${local}${knowledgeMovementPanel(state,view,groupRoutes)}${knownLocalTerritoryControls(view)}${lowerPanels()}`;
}

function territoryView(view) {
  if(view.presentation)return knowledgeTerritoryView(view);
  const unlocked=unfoldingState(knownPlanningState(state,view),view);
  const earth=mapMode==='stellar'?earthView(state,view):null;
  if(earthInspect&&earth)return earthDetailPanel(earth,{escape,num});
  const site = selectedSite();
  const rate = view.siteRates?.[site.id];
  const act = Number(view.campaign?.act || view.phase)||1;
  const locations = sitesOnMap();
  const available = state.sites.filter(s=>(s.act||1)<=act);
  const known = site.discovered || site.owned;
  const authorityReason = localAuthorityReason(site);
  const owner = BLOCS.find(bloc=>bloc.id===site.owner)?.name || (site.owner==='sibling'?'Bracken':site.lineage?'The older lineage':'No external claim');
  const mapKey = mapMode+JSON.stringify(view.regionalDevelopment?.connections)+JSON.stringify(view.regionalDevelopment?.regions.map(r=>[r.siteId,Math.floor(r.shortage*100),Math.floor(r.infrastructure*100)]))+JSON.stringify(earth)+JSON.stringify(locations.map(s=>[s.id,s.owned,s.discovered,s.organs,s.neighbors,s.owner,s.structures]))+state.selectedSite+JSON.stringify(state.late?.ark)+JSON.stringify(view.forces?.groups?.map(g=>[g.id,g.actorId,g.count,g.location]))+JSON.stringify(view.forces?.operations?.map(o=>[o.id,o.status,o.targetId]))+JSON.stringify(view.governance?.sites?.map(s=>[s.id,s.controllerId,s.controllerName,s.status]))+JSON.stringify(campaignMapProjection(view))+(view.campaignBodyHistory?.signature||'');
  const mapTitle = mapMode==='world'?'Earth corridors (schematic)':mapMode==='stellar'?'Beyond the birthplace':EARTH_SETTING.startingRegion;
  const mapSwitch = act>=3?`<div class="faction-actions" style="padding:0 20px 16px" role="group" aria-label="Map scale">${[['basin','Birthplace'],['world','Earth'],...(act>=5?[['stellar','Beyond Earth']]:[])].map(([id,label])=>`<button class="small-button ${mapMode===id?'':'secondary'}" data-ui="${id}" aria-pressed="${mapMode===id}">${label}</button>`).join('')}</div>`:'';
  const selector = `<select class="site-picker" id="territory-site" aria-label="Inspect location" style="max-width:100%;width:100%">${available.map((location,i)=>`<option value="${escape(location.id)}" ${location.id===site.id?'selected':''}>${escape(location.discovered||location.owned?location.name:`Unknown ${location.act>=5?'destination':'region'} ${i+1}`)}</option>`).join('')}</select>`;
  return `${earthSettingPanel(state,{escape,num})}<div class="main-grid"><section class="panel anatomy-panel"><div class="panel-head"><span class="panel-title">${mapTitle}</span><span class="eyebrow">${locations.filter(s=>s.discovered||s.owned).length} / ${locations.length} sensed</span></div>${mapSwitch}${earth?'<button class="small-button secondary" data-ui="inspect-earth">Inspect Earth and its regions</button>':''}<div class="map-stage" data-static-key="${escape(mapKey)}">${earth?mapDrawing(mapKey,locations,view.forces,view.governance).replace('</svg>',earthMapOverlay(earth)+'</svg>'):mapDrawing(mapKey,locations,view.forces,view.governance)}</div><div class="map-legend"><span><i class="status-dot"></i>Your body</span>${view.governance?.daughters?.some(d=>d.controls)?'<span class="map-autonomy-key">◈ Autonomous holdings</span>':''}<span>◌ Unrooted</span><span>· Beyond your senses</span>${view.forces?.groups?.length?'<span class="force-marker-key">◇ Living groups</span>':''}</div><p class="panel-description">${mapMode==='world'?'Your first hollow remains in the basin. Follow its roads into a world with owners, obligations, and room to grow.':mapMode==='stellar'?'Every destination needs a body that can survive there. Earth and all its earlier lives remain behind the ascent.':'Select a place to sense its resources, reach into it, or tend your anatomy.'}</p></section><section class="panel"><div class="panel-head"><span class="panel-title">${authorityReason?'Autonomous territory':site.owned?'Living territory':site.discovered?'Unfamiliar ground':'Beyond your senses'}</span>${icon('map',16)}</div><div class="site-detail">${selector}<div class="eyebrow" style="margin-top:18px">${escape(known?site.trait||'Regional site':'Beyond your senses')}</div><h2>${escape(known?site.name:'An indistinct sensation')}</h2><p>${escape(known?site.description:'Something moves beyond your reach. Grow sensory tissue and send a scout to learn what waits here.')}</p>${known?gameArtworkFor('environment',{site}):''}${known?earthSiteContextPanel(site,state,{escape,num}):''}${known&&evolutionRegionsSiteDescription(state,site)?`<p class="regional-consequence">${escape(evolutionRegionsSiteDescription(state,site))}</p>`:''}
    ${known?`<div class="site-quick-stats"><span>Body reserve <strong>${formatMass(site.biomass)}</strong></span>${rate?`<span>Power <strong>${num(rate.used,1)} / ${num(rate.supply,1)}</strong></span><span>Health <strong>${num(site.health*100)}%</strong></span>`:''}</div>`:''}
    <div class="site-immediate-actions">${authorityReason?`<div class="site-authority-note">${escape(authorityReason)}<div class="faction-actions" style="margin-top:10px"><button class="small-button secondary" data-tab="relations" data-inspect-site="${escape(site.id)}">Speak with her ${icon('arrow',13)}</button></div></div>`:''}${siteActionMarkup(view,site)}</div>
    <details id="territory-supply" class="site-accounting" data-key="site-accounting-${escape(site.id)}"><summary>Local resources, ownership & supply</summary><div class="stat-list"><div class="stat-line"><span>Control</span><strong>${escape(site.owned?siteGovernance(site)?.controllerName||'Your anatomy':known?'Unrooted':'Unknown')}</strong></div>${known?`${site.owner?`<div class="stat-line"><span>Who controls this place</span><strong>${escape(owner)}</strong></div>`:''}${site.population?`<div class="stat-line"><span>Population</span><strong>${num(site.population)}</strong></div>`:''}${site.industry?`<div class="stat-line"><span>Industry</span><strong>${num(site.industry,1)}</strong></div>`:''}<div class="stat-line"><span>${authorityReason?'Her biomass here':'Local biomass'}</span><strong>${formatMass(site.biomass)}</strong></div><div class="stat-line"><span>Food left in the ground</span><strong>${formatMass(site.feedstock)}</strong></div><div class="stat-line"><span>Installed organs</span><strong>${Object.values(site.organs || {}).reduce((a,b)=>a+b,0)}</strong></div>${rate?`<div class="stat-line"><span>Gathering now / capacity</span><strong>${formatMassRate(rate.gather)} / ${formatMassRate(rate.capacity)}</strong></div><div class="stat-line"><span>Local energy</span><strong>${num(rate.used,1)} / ${num(rate.supply,1)}</strong></div><div class="stat-line"><span>Body health</span><strong>${num(site.health*100)}%</strong></div><div class="stat-line"><span>Biomass upkeep</span><strong>${num(rate.fuel+rate.arkSupply+rate.healing+rate.settlementUpkeep+rate.dominionUpkeep+(rate.lifeWorldUpkeep||0)+(rate.experienceWorldUpkeep||0)+(rate.campaignFrontiersUpkeep||0)+(rate.evolutionRegionsUpkeep||0)+(rate.hungerUpkeepTotal||0)+(rate.lifePoliticsUpkeep||0),2)} bm/s</strong></div>${rate.survivalWindow!==null?`<div class="stat-line"><span>Power failure survival</span><strong>${num(rate.survivalWindow)} seconds</strong></div>`:''}${unlocked.logistics?`<div class="stat-line"><span>Projected reserve-target supply from home (not other bodies’ exports into home)</span><strong>${formatMassRate(rate.importRate)}</strong></div>${rate.supplyRoute?`<div class="stat-line"><span>Supply route</span><strong>${rate.supplyRoute.map(id=>escape(state.sites.find(x=>x.id===id)?.name||id)).join(" → ")}</strong></div>`:""}${rate.supplyReason?`<p class="governance-note">${escape(rate.supplyReason)}</p>`:""}<div class="stat-line"><span>${authorityReason?'Agreed contribution':'Exporting home'}</span><strong>${formatMassRate(rate.transfer)}</strong></div><div class="stat-line"><span>Local reserve</span><select class="site-picker" id="site-reserve" aria-label="Keep food here (kg)" aria-label="Local supply reserve" ${authorityReason?`disabled title="${escape(authorityReason)}"`:''}>${[...new Set([...LOCAL_RESERVES.filter(n=>act>=4||n<=500),site.reserve])].sort((a,b)=>a-b).map(n=>`<option value="${n}" ${site.reserve===n?'selected':''}>${n} biomass</option>`).join('')}</select></div>`:''}`:''}${site.owned&&unlocked.logistics?`<div class="stat-line"><span>Supply priority</span>${actionButton(site.importPriority?'Stop priority supply':'Request supply','supply',null,authorityReason,`data-site="${escape(site.id)}" aria-pressed="${!!site.importPriority}"`)}</div>`:''}`:''}</div></details>

    <p class="blocked-reason" style="margin-top:14px">${escape(authorityReason || rate?.limitation || (site.owned?unlocked.logistics?'Organs use power at this location. Request shipments to bring biomass here, or let this body send its surplus home. Routes and conduits limit how much can move.':'Organs use the food and power at this location. Feeding tendrils gather biomass; collector crowns supply energy.':site.discovered?site.owner?'Review existing access in Lesser paths before rooting here. A treaty preserves the existing institution and its obligations.':'A new root reserves biomass and attention. Build a heart to make it a viable refuge.':'Scouts reveal neighboring places. Check Patterns to develop your reach.'))}</p></div></section></div>
    ${contestedSections(state,view,'map')}${deprecatedCoexistence(view,'map')}${hungerResponsePanel(state,view,{escape,num,actionButton})}${compactSections([
      {id:'territory-earth-pressure',title:'Human demands & local objectives',html:earthPoliticsTerritoryPanel(state,view)+predatoryCampaignTerritoryPanel(state,view)},
      {id:'territory-civic-projects',title:'Shared assets & owners',html:()=>deprecatedOptionalPanel(()=>civicPowersPanel(state,view,'projects'))},
      {id:'territory-living-planet',title:'Food web & civic provisions',html:livingPlanetPanel(state,readOnlyEcologyView(view),{escape,num},planetPanel)},
      {id:'territory-environment',title:'Living area & environment',html:livingAreaPanel(state,view,{escape})+hungerBiospherePanel(state,view,{escape,num,actionButton})},
      {id:'territory-development',title:'Regional services & development',notice:compactWorkNotice((view.regionalDevelopment?.projects||[]).filter(row=>row.siteId===site.id||row.path?.includes(site.id))),html:()=>deprecatedOptionalPanel(()=>regionalDevelopmentPanel(state,view,{escape,num,actionButton}))},
    ],'Territory sections')}${contextualMovementPanel(state,view,groupRoutes)}${view.creatures?.length?`<div class="territory-forces-link"><div><div class="section-label">Grow bodies at ${escape(known?site.name:'this unknown location')}</div><p>Independent bodies begin here and carry their own supply.</p></div><button class="small-button secondary" data-tab="operations">Give orders ${icon('arrow',13)}</button></div><div class="card-grid">${(view.creatures||[]).map(c=>`<article class="discovery-card"><div class="discovery-top">${icon(c.id,24)}<span class="category">${num((view.forces?.groups||[]).filter(g=>g.player&&g.formId===c.id&&g.location?.kind==='site'&&g.location.siteId===site.id).reduce((n,g)=>n+(g.count||1),0))} HERE</span></div><h3>${escape(c.name)}</h3><p>${escape(c.description)}</p>${actionPlanSummary(view,`creature:${c.id}`)}<div class="organ-bottom"><span class="organ-cost">${formatMass(c.cost)}</span>${actionButton('Grow here','creature',c.id,c.disabledReason,`data-site="${escape(site.id)}"`)}</div><div class="blocked-reason">${escape(c.disabledReason||'')}</div></article>`).join('')}</div>`:''}${lowerPanels()}`;
}
function patternsView(view) {
 const exhausted=Object.entries(view.siteRates||{}).filter(([,r])=>r.localHabitat&&r.localHabitat.extractionKgPerSecond<=0&&r.localHabitat.limitation).map(([id,r])=>({id,r,site:presentationSites(state,view).find(t=>t.id===id&&t.owned&&(!t.information||t.information.current))})).filter(x=>x.site);
 const foodNotice=exhausted.length?`<aside class="screen-work-summary" role="status"><strong>Food supply needs attention</strong>${exhausted.map(({id,r,site})=>`<p>${escape(site.name)}: ${escape(r.localHabitat.limitation)} <button class="small-button secondary" data-tab="body" data-inspect-site="${escape(id)}" data-section="local-organism-panel">Inspect feeding routes and regional integration</button></p>`).join('')}</aside>`:'';
 return foodNotice+patternsWorkspace(state,view,{planningSelection,expandedDisclosures,discoveryProvenance,actionPlanSummary,num,fallbackDiscoveries:DISCOVERIES})+lowerPanels();
}

function receivedOwnerPanels(view){
 const p=view.presentation;if(!p)return '';
 const helpers={escape,num:(v,d)=>Number.isFinite(v)?num(v,d):'Not shared',icon,actionButton};
 const cityKnown=(p.mapSites||[]).some(t=>t.id==='metropolis'&&t.information?.current);
 const received={...view,campaign:p.campaign?{...p.campaign,city:cityKnown?p.campaign.city:null}:null,governance:p.governance,institutions:p.institutions,federation:p.federation,descendants:null};
 const known=knownPlanningState(state,view);
 return compactSections([
   {id:'governance-earth-politics',title:'Human groups & demands',notice:earthPoliticsNotice(state,view),html:earthPoliticsPanel(state,view)},
   {id:'governance-terms',title:'Local civic terms',html:knowledgeDominionPanel(state,view,helpers,dominionDraft)},
   {id:'governance-campaign',title:'Agreements & other minds',html:campaignPanel(known,received,helpers)+knowledgeDescendantsPanel(state,view)},
   {id:'governance-federation',title:'Shared commitments',html:federationPanel(known,received,helpers)},
   {id:'governance-institutions',title:'Local institutions',html:institutionsPanel(known,received,helpers)},
 ],'Agreements and institutions');
}
function displayedDominionTerms(siteId){
 const terms={};for(const input of document.querySelectorAll('[data-dominion-site][data-dominion-field]')){const field=input.dataset.dominionField;if(input.dataset.dominionSite!==siteId||!['service','extraction','autonomy'].includes(field))continue;terms[field]=field==='extraction'?Number(input.value):input.value;}return terms;
}
function receivedDiplomacyControls(view){
 if(!view.presentation||!currentPlace(view))return '';
 const resolutions=!state.campaign.path?(view.resolutions||[]):[];
 return `<section class="panel"><h2>Reach out</h2><div class="faction-actions">${actionButton('Reveal yourself','reveal')}${actionButton('Prepare defenses · 40 kg','defend',null,view.planning?.plans.find(p=>p.key==='defend:defend')?.blocked)}${actionButton('Seek public recognition','recognize',null,view.campaign?.recognitionReason)}${actionButton('Offer useful supplies','trade')}</div>${resolutions.length?`<details><summary>Regional undertakings</summary>${resolutions.map(r=>`<article><h3>${escape(r.name)}</h3><p>${escape(r.description)}</p>${actionButton('Begin','resolve',r.id,r.disabledReason)}${r.disabledReason?`<p>${escape(r.disabledReason)}</p>`:''}</article>`).join('')}</details>`:''}</section>`;
}
function othersView(view) {
  const contested=humanCoalitionsNotice(state,view)+humanCoalitionsPanel(state,view)+contestedSections(state,view,'relations');
  if(view.presentation)return contested+knowledgeActorsPanel(view)+receivedDiplomacyControls(view)+receivedOwnerPanels(view)+(currentPlace(view)?civicPowersPanel(state,view):civicEntryRequestPanel(state,view))+humanAgendasPanel(state,view,{escape,num})+mindContinuityPanel(state,view,mindChangePreview)+lowerPanels();
  const directorate=state.actors?.directorate||{}, cities=state.actors?.cities||{};
  const act=Number(view.campaign?.act || view.phase)||1;
  return `${contested}${!state.campaign?.path?`<div class="faction-grid"><section class="panel faction-card"><div class="faction-icon">${icon('shell',33)}</div><div class="eyebrow">The outside world</div><h2>${escape(EARTH_POLITIES.directorate.name)}</h2><p>They have survived this world by learning what threatens it. Now, they are learning about you.</p><div class="stat-list"><div class="stat-line"><span>Awareness</span><strong>${escape(directorate.awareness===true?'Confirmed':directorate.awareness===false?'Unaware':directorate.awareness||'Unaware')}</strong></div><div class="stat-line"><span>Pressure</span><strong>${num(directorate.pressure)}%</strong></div><div class="stat-line"><span>Current operation</span><strong>${escape(view.nextThreat?.label||view.nextThreat?.name||(typeof view.nextThreat==='string'?view.nextThreat:directorate.defeated?'Withdrawn':directorate.assault?'Assault preparation':directorate.investigation?'Investigation':'Watching'))}</strong></div></div><div class="faction-actions">${actionButton('Reveal yourself','reveal',null,directorate.awareness===true?'Your existence is already known':null)}${actionButton('Prepare defenses · 40 bm','defend',null,view.planning?.plans.find(p=>p.key==='defend:defend')?.blocked)}${actionButton('Seek public recognition','recognize',null,view.campaign?.recognitionReason)}</div><p class="blocked-reason">Exposure invites investigation. Shells and wardens protect your sites; a second heart preserves your mind.</p>${actionPlanSummary(view,'defend:defend')}</section>
    <section class="panel faction-card"><div class="faction-icon">${icon('envoy',33)}</div><div class="eyebrow">A possible understanding</div><h2>${escape(EARTH_POLITIES.cities.name)}</h2><p>Beyond the reservoir, people need clean water. You need somewhere to grow. Perhaps these are parts of the same answer.</p><div class="stat-list"><div class="stat-line"><span>Trust</span><strong>${num(state.trust)}</strong></div><div class="stat-line"><span>Agreement</span><strong>${cities.pact?'Water for shelter':'None'}</strong></div><div class="stat-line"><span>Service sustained</span><strong>${time(cities.pactUptime)}</strong></div></div><div class="faction-actions">${actionButton(cities.pact?'Supply the cities':'Offer a useful gift','trade')}</div><p class="blocked-reason">Understanding their language opens a lasting agreement. Keeping it requires a functioning metabolism.</p></section></div>`:''}${!state.campaign?.path&&act>=2?`<div class="section-label">Make your regional emergence</div><p>These are concrete undertakings that open the wider world. Your feeding strategy and government remain separate choices in Political life.</p><div class="resolution-grid">${(view.resolutions||[]).map((r,i)=>`<article class="panel resolution-card"><div class="eyebrow">0${i+1} / A possible future</div><h3>${escape(r.name)}</h3><p>${escape(r.description)}</p>${actionPlanSummary(view,`resolve:${r.id}`)}${actionButton('Begin '+icon('arrow',13),'resolve',r.id,r.disabledReason,'','wide-button')}<div class="blocked-reason">${escape(r.disabledReason || `${num(r.cost)} biomass committed to your future`)}</div></article>`).join('')}</div>`:''}${compactSections([{id:'governance-earth-politics',title:'Human groups & demands',notice:earthPoliticsNotice(state,view),html:earthPoliticsPanel(state,view)}],'Human groups')}${sectionNavigation([{id:'governance-civic-powers',title:'Local rights & delegated powers',html:civicPowersPanel(state,view)},{id:'governance-human-agendas',title:'Human plans & safeguards',html:humanAgendasPanel(state,view,{escape,num})},{id:'governance-campaign',title:'World and daughters',html:act>=3||view.governance?.daughters?.length?campaignPanel(state,view,{escape,num,icon,actionButton}):''},{id:'governance-terms',title:'Territory terms',html:dominionPanel(state,view,{escape,num,icon,actionButton},dominionDraft)},{id:'governance-federation',title:'Commonwealth',html:federationPanel(state,view,{escape,num,icon,actionButton})},{id:'governance-institutions',title:'Civic projects',html:institutionsPanel(state,view,{escape,num,icon,actionButton})},{id:'governance-alternatives',title:'Daughter alternatives',html:daughterPlansPanel(state,view,{escape,num,icon,actionButton})},{id:'governance-bracken',title:'Bracken',html:siblingCompetitionPanel(view.sibling,{escape,num,icon,actionButton})},{id:'governance-descendants',title:'Descendants',html:unfoldingState(knownPlanningState(state,view),view).descendants?latePanel(state,{...view,late:null},{escape,num,icon,actionButton}):''}])}
${lowerPanels()}`;
}
const titles = {
  body:['Grow and operate your body','Build organs, inspect their function, and balance food and energy.'],
  planet:['Earth · choose where to concentrate','Compare known regions here. Use Territory for local ground and Operations for paid orders.'],
  map:['Explore and spread','Inspect nearby resources, threats, routes and places to grow.'],
  discoveries:['Develop new capabilities','Use your nervous system to discover patterns and unlock new anatomy.'],
  relations:['Human responses','Review who knows about you, their demands and their operations.'],
  horizons:['Living transport','Move actual bodies, supplies and passengers along paid routes.'],
  operations:['Operations · direct paid work','Choose the acting front, review its local supplies, then commit an order. Game, native and simulation seconds all measure game time—not wall-clock time.'],
  life:['The human front','People in your path, resistance, custody and the consequences of feeding.'],
  lesser:['Lesser paths — deprecated / unsupported','Older optional routes, separated from the supported devouring campaign.'],
  chronicle:['Your history and consequences','Review events, people lost, food recovered and completed work.']
};

function regionalCorrespondence(view,historyOnly=false) {
  const v=view.livingEarthStory;if(!v?.visible)return '';
  if(historyOnly)return (v.records||[]).length?lazyDetails('living-earth-history',`Regional correspondence · ${v.records.length} recorded encounters`,()=>livingEarthStoryPanel(state,{...view,livingEarthStory:{...v,arrivals:[],campaigns:[],promises:[]}}, {escape,num,icon,actionButton}),{expanded:expandedDisclosures,className:'living-earth-history'}):'';
  const sourceLocations=new Map((state.livingEarthStory?.arrivals||[]).map(a=>[a.sceneId,a.siteId]));
  const location=a=>a.siteId||sourceLocations.get(a.id);
  const local=(v.arrivals||[]).filter(a=>location(a)===state.selectedSite);
  const other=(v.arrivals||[]).filter(a=>location(a)!==state.selectedSite&&state.sites.some(t=>t.id===location(a)&&t.discovered&&(t.act||1)<=state.campaign.act));
  const localView={...view,livingEarthStory:{...v,arrivals:local,records:[],promises:(v.promises||[]).filter(p=>p.siteId===state.selectedSite),campaigns:(v.campaigns||[]).filter(c=>c.siteIds?.includes(state.selectedSite))}};
  return lazyDetails(`living-earth-correspondence-${state.selectedSite}`,`Regional correspondence at ${escape(selectedSite().name)} · ${local.length} waiting`,()=>`${livingEarthStoryPanel(state,localView,{escape,num,icon,actionButton})}${other.length?`<details><summary>Encounters at other known places · ${other.length}</summary>${other.map(a=>`<button type="button" class="small-button secondary" data-tab="life" data-section="life-regional-correspondence" data-inspect-site="${escape(location(a))}">${escape(a.siteName)} · ${escape(a.title)}</button>`).join('')}</details>`:''}<button type="button" class="small-button secondary" data-tab="chronicle">Read the recorded regional account</button>`,{expanded:expandedDisclosures,className:'living-earth-correspondence'});
}

function approachPanels(view){return livingOrganismCrisesPanel(view)+livingOrganismPanel(view)+domainUnificationPanel(state,view,{escape,num})+migrationCampaignPanel(state,view)+cooperationProgrammesPanel(view.cooperationProgrammes)+dominionCampaignsPanel(state,view,{escape,num,icon,actionButton})+hungerUnificationPanel(state,view,{escape,num,icon,actionButton});}

function legacyLifeView(view){
  const coexistence=coexistenceSections(state,view,'life');
  if(!currentPlace(view))return `<div id="life-engagement">${engagementPanel(state,view)}</div>`+coexistence+approachPanels(view)+knowledgeReportPanel(state,view)+mindContinuityPanel(state,view,mindChangePreview)+humanAgendasPanel(state,view,{escape,num})+earthPressureStoryPanel(state,view)+predatoryCommunityPanel(state,view)+lowerPanels();
  if(view.presentation?.partial){const local=localContinuingLifeView(state,view);return coexistence+approachPanels(view)+knownNetworkNotice(view)+mindContinuityPanel(state,view,mindChangePreview)+compactSections([
    {id:'life-engagement',title:'Undertakings and promises',html:engagementPanel(state,view)},
    {id:'life-world-minds',title:'People within this body',html:()=>hungerMindsPanel(state,local,{escape,num})},
    {id:'life-paths-section',title:'Paths here',html:()=>localPathsPanel(local)},
    {id:'life-world-incorporation',title:'Living groups here',html:()=>predatoryCommunityPanel(state,view)+localIncorporationPanel(local)},
    {id:'life-politics-section',title:'Feeding & government',html:()=>knowledgePolicyPanel(state,view)},
    {id:'life-regional-correspondence',title:'Regional correspondence',notice:earthPressureStoryNotice(state,view),html:()=>earthPressureStoryPanel(state,view)+regionalCorrespondence(view)},
  
    {id:'life-rhythm',title:'Commitments',html:()=>localStandingOrdersPanel(state,view,{escape,num,icon,actionButton})},
    {id:'life-world',title:'Local services & expeditions',html:()=>localEnvironmentalServicesPanel(state,view,{escape,num,icon,actionButton})+localActiveExpeditionsPanel(state,view,{escape,num,icon,actionButton})},
  ],'Life sections',expandedDisclosures)+knowledgeWorkPanel(state,view)+lowerPanels();}
  const helpers={escape,num,icon,actionButton},waiting=waitControls(),unlocked=unfoldingState(knownPlanningState(state,view),view);
  const campaign=campaignStoriesPanel(state,view,helpers,campaignSection),motherAvailable=!!view.evolutionMother?.available;
  const sections=[
    {id:'life-engagement',label:'Undertakings and promises',html:engagementPanel(state,view)},
    {id:'life-interlocking-approaches',label:'Connected undertakings',html:approachPanels(view)},
    {id:'life-regional-correspondence',label:'Regional correspondence',html:earthPressureStoryPanel(state,view)+(view.livingEarthStory?.visible?regionalCorrespondence(view):'')},
    {id:'life-earth-observers',label:'Human accounts',html:earthObserversPanel(view,helpers)},
    {id:'life-campaigns',label:'Lives and places',html:campaign},
    {id:'life-world-communities',label:'Communities',html:progressiveLivingWorldSection(state,view,'communities',()=>hungerCommunitiesPanel(state,view,helpers))},
    {id:'life-world-minds',label:'People within',html:progressiveLivingWorldSection(state,view,'minds',()=>hungerMindsPanel(state,encounteredLivingWorldView(state,view),helpers))},
    {id:'life-paths-section',className:'local-life-feature',label:'Paths',html:localPathsPanel(view)},
    {id:'life-world-incorporation',className:'local-life-feature',label:'Living groups',html:predatoryCommunityPanel(state,view)+localIncorporationPanel(view)},
    {id:'life-world-ambitions',label:'Her own future',html:progressiveLivingWorldSection(state,view,'ambitions',()=>view.presentation?knowledgeAmbitionsPanel(state,view):hungerAmbitionsPanel(state,view,helpers))},
    {id:'life-world-ocean',label:'Ocean frontiers',html:progressiveLivingWorldSection(state,view,'ocean',()=>hungerOceanPanel(state,encounteredOceanView(state,view),helpers))},
    {id:'life-rhythm',label:'Commitments',html:lifeRhythmPanel(state,view,helpers)},
    {id:'life-story',label:'People and situations',html:unlocked.stories||motherAvailable?lazyDetails('life-section-story',`People, relationships and situations · ${view.lifeStory?.experienced||0} encounters`,()=>storyOffersPanel(view,helpers)+lifeStoryPanel(state,view,helpers)+experienceBondsPanel(state,view,helpers)+evolutionMotherPanel(state,view,helpers),{expanded:expandedDisclosures,className:'life-section'}):''},
    {id:'life-politics-section',label:'Political life',html:unlocked.politics||state.campaign.act>=2?lazyDetails('life-section-politics','Political lives and signature undertakings',()=>(view.presentation?knowledgePolicyPanel(state,view):hungerSovereigntyPanel(state,view,helpers))+lifePoliticsPanel(state,view,helpers),{expanded:expandedDisclosures,className:'life-section'}):''},
    {id:'life-world',label:unlocked.world?'The wider world':'Your birthplace',html:lazyDetails('life-section-world',unlocked.world?'Exploration, appetite and the wider world':'Your birthplace and the first discoveries',()=>lifeWorldPanel(state,view,helpers)+experienceWorldPanel(state,view,helpers)+evolutionExpeditionsPanel(state,view,helpers)+hungerMarinePanel(state,view,helpers)+hungerServicesPanel(state,view,helpers)+hungerSwarmPanel(state,view,helpers)+(view.presentation?knowledgeDomainsPanel(state,view):hungerDomainsPanel(state,view,helpers)),{expanded:expandedDisclosures,className:'life-section'})},
  ];
  return `${coexistence}<div id="life-wait-controls">${waiting?`<section class="panel life-work-wait" aria-label="Wait for selected work">${waiting}</section>`:''}</div><div class="life-navigation section-shortcuts" aria-label="Life sections">${sections.filter(section=>section.html).map(section=>`<button class="small-button secondary" data-scroll-target="${section.id}">${section.label}</button>`).join('')}<button class="small-button secondary" data-tab="body">Living anatomy</button></div>${sections.map(section=>`<div id="${section.id}"${section.html&&section.className?` class="${section.className}"`:""}>${section.html}</div>`).join('')}`;
}
function horizonsView(view){
 const p=view.presentation,helpers={escape,num,icon,actionButton};
 const complete=!p?.partial&&currentPlace(view);
 const controls=horizonsControls(state,view,helpers);
 return `<section class="panel" style="padding:18px"><div class="panel-head"><span class="panel-title">Construction site</span>${siteSelect()}</div></section>${!currentPlace(view)?knowledgeReportPanel(state,view):''}${controls}${knowledgeMotherPanel(state,view)}${complete?experienceFinalesPanel(state,view,helpers)+configurationsPanel(state,view,helpers):''}${lowerPanels()}`;
}
function deprecatedOptionalPanel(render){return tab==='lesser'&&state.deprecatedPathsEnabled===true?render():'';}
function deprecatedCoexistence(view,area){
 return tab==='lesser'&&state.deprecatedPathsEnabled===true?coexistenceSections(state,view,area):'';
}
function deprecatedPathsView(view){
 const warning='<section class="panel" aria-label="Deprecated paths"><h2>Lesser paths — deprecated / unsupported</h2><p>The devouring swarm is the supported campaign. These older coexistence, political and lineage paths are retained for access to prior saves, not maintained as equal campaign choices. Their existing people, obligations and history are not erased.</p>';
 if(state.deprecatedPathsEnabled!==true)return warning+'<p>Optional offers are off. Opening this menu does not enable them.</p><button data-action="deprecated-paths-toggle" data-life-payload="{&quot;enabled&quot;:true}">Enable unsupported paths</button></section>';
 const controls='<button data-action="deprecated-paths-toggle" data-life-payload="{&quot;enabled&quot;:false}">Disable optional offers and close these controls</button></section>';
 const choices=[['life','Older Life'],['relations','Older Others'],['horizons','Older Horizons'],['body','Coexistence anatomy'],['map','Coexistence places'],['operations','Older occupation and fallback endings']];
 const menu='<nav class="section-shortcuts" aria-label="Unsupported path sections">'+choices.map(([id,label])=>'<button class="small-button secondary" data-deprecated-view="'+id+'" aria-pressed="'+(deprecatedView===id)+'">'+label+'</button>').join('')+'</nav>';
 const body=deprecatedView==='life'?legacyLifeView(view):deprecatedView==='relations'?othersView(view):deprecatedView==='horizons'?horizonsView(view):coexistenceSections(state,view,deprecatedView)+(deprecatedView==='operations'?predatoryFinalePanel(view.predatoryFinale):'')+(deprecatedView==='map'?civicPowersPanel(state,view,'projects')+planetaryUndertakingPanel(state,view)+livingPlanetPanel(state,view,{escape,num},planetPanel)+regionalDevelopmentPanel(state,view,{escape,num,actionButton}):'');
 const purposes={life:'Older Life contains legacy personal, social and political development. These optional systems do not advance the supported devouring campaign.',relations:'Older Others contains legacy diplomacy, agreements and relationships with other minds. Inspect existing obligations here; enabling this menu does not grant consent or erase commitments.',horizons:'Older Horizons contains legacy migration, descendants and lineage endings. Current supported vessel cargo and routes remain in the main Transport screen.',body:'Coexistence anatomy contains legacy shared-living body arrangements.',map:'Coexistence places contains legacy civic and regional shared-living projects.',operations:'Older occupation and fallback endings contains retained legacy orders and endings; these are not required for the supported campaign.'};
 return warning+controls+menu+`<section class="panel" data-key="optional-purpose"><h2>${escape(choices.find(([id])=>id===deprecatedView)?.[1]||'Optional controls')}</h2><p>${escape(purposes[deprecatedView]||'')}</p></section>`+body;
}
function readOnlyEcologyView(view){
 return view.livingPlanet?{...view,livingPlanet:{...view.livingPlanet,controls:[],settlementControls:[]}}:view;
}
function readOnlyHumanView(view){
 return {...view,
  earthPolitics:view.earthPolitics?{...view.earthPolitics,sites:(view.earthPolitics.sites||[]).map(site=>({...site,constituencies:(site.constituencies||[]).map(group=>({...group,actions:[]}))}))}:view.earthPolitics,
  humanCoalitions:view.humanCoalitions?{...view.humanCoalitions,actions:[]}:view.humanCoalitions,
  humanAgendas:view.humanAgendas?{...view.humanAgendas,offers:[]}:view.humanAgendas};
}
function readOnlyReportMarkup(html){
 return html.replace(/<button\b[^>]*\bdata-action=[^>]*>[\s\S]*?<\/button>/g,'');
}
function primaryNarrativeView(view){
 const life=view.lifeStory,body=row=>row?.threadId==='body-recovery';
 return {...view,story:view.story?{...view.story,primary:true,offers:(view.story.offers||[]).filter(row=>isPrimaryStoryId(row.id))}:view.story,lifeStory:life?{...life,primary:true,pending:body(life.pending)?life.pending:null,reader:body(life.reader)?life.reader:null,attention:(life.attention||[]).filter(body),threads:(life.threads||[]).filter(row=>row.id==='body-recovery'),records:(life.records||[]).filter(body),scars:(life.scars||[]).filter(body),rhythm:life.rhythm}:life};
}
function primaryNarrativePanel(view){
 const current=primaryNarrativeView(view),life=current.lifeStory,helpers={escape,num,icon,actionButton};
 return '<section id="primary-narrative" aria-label="The devouring body’s unfolding story">'+storyOffersPanel(current,helpers)+(life&&((life.attention||[]).length||(life.records||[]).length||life.reader||(life.threads||[]).some(t=>t.available||t.stage>0))?lifeStoryPanel(state,current,helpers):'')+'</section>';
}
function humanFrontView(view){
 const helpers={escape,num,icon,actionButton},local=view.presentation?.partial?localContinuingLifeView(state,view):view,reported=readOnlyHumanView(view);
 const exodus=!state.campaign?.path?(view.resolutions||[]).find(r=>r.id==='exodus'):null;
 const transition=exodus?'<section class="panel"><h2>Extend the devouring campaign</h2><p>'+escape(exodus.description)+'</p>'+actionPlanSummary(view,'resolve:exodus')+actionButton('Begin the wandering body','resolve','exodus',exodus.disabledReason)+'</section>':'';
 const notice=humanCoalitionsNotice(state,reported),site=currentPlace(view)?selectedSite():null;
 const context=`<section class="panel screen-work-summary"><h2>${site?escape(site.name):'Received human reports'}</h2><p>Known responses and consequences only. No report does not mean no threat.</p>${site?`${siteSelect()} <button class="small-button secondary" data-tab="map" data-inspect-site="${escape(site.id)}">Inspect local ground</button> <button class="small-button secondary" data-tab="operations" data-operation-site="${escape(site.id)}">Review a paid response</button>`:''}${notice?`<p>${escape(notice)}</p>`:''}</section>`;
 return context+compactSections([
 {id:'human-current-responses',title:'Current human groups and responses',html:humanCoalitionsPanel(state,reported,{navigationTab:'life'})+knowledgeActorsPanel(view),open:true},
 {id:'human-plans',title:'Institutions, pressure and plans',html:earthPoliticsPanel(state,reported)+readOnlyReportMarkup(humanAgendasPanel(state,reported,{escape,num}))},
 {id:'human-local-encounters',title:'Local people and available responses',html:predatoryCommunityPanel(state,view)+(currentPlace(view)&&!view.presentation?.partial?hungerSwarmPanel(state,local,helpers):'')+transition},
 {id:'human-recorded-consequences',title:'Observed consequences and correspondence',html:earthPressureStoryRecordPanel(state,view)+regionalCorrespondence(view,true)+earthObserversPanel(view,helpers)+knowledgeReportPanel(state,view)},
 ],'Human front tasks')+`<p><button class="small-button secondary" data-tab="chronicle" data-section="primary-narrative">Read the body’s unfolding story</button></p>`+lowerPanels();
}

function transportView(view){
 const known=knownPlanningState(state,view),p=view.presentation,projected=receivedLateView(view);
 const local=p?{...known,sites:known.sites.map(t=>({...t,owned:!!t.owned&&t.information?.current===true&&t.information.status==='direct'}))}:state;
 return `${transportOutcome?`<section class="panel screen-work-summary transport-command-outcome" role="status"><strong>${escape(transportOutcome.title)}</strong><p>Command accepted at ${time(transportOutcome.at)} game time. ${escape(transportOutcome.detail)}</p><button class="small-button secondary" data-ui="dismiss-transport-outcome">Dismiss result</button></section>`:''}`+hungerMarineTransportPanel(state,view,{escape,num,icon,actionButton})+contextualMovementPanel(state,view,groupRoutes)+fleetPanel(local,projected,{escape,num,actionButton})+openingResourceAccount(state,view)+lowerPanels();
}
function requestedGameTab(request,section='',primary=false){
 if(primary)return request;
 if(request==='operations'&&section==='predatory-finale'){deprecatedView='operations';return 'lesser';}
 if(tab==='lesser'&&state.deprecatedPathsEnabled===true&&['life','relations','horizons'].includes(request)){deprecatedView=request;return 'lesser';}
 if(request==='relations'&&['governance-earth-politics','governance-human-agendas'].includes(section))return 'life';
 if(request==='relations'){deprecatedView='relations';return 'lesser';}
 if(request==='life'&&/life-(engagement|paths|interlocking|world-ambitions|story|politics)/.test(section)){deprecatedView='life';return 'lesser';}
 return request;
}
function encounterReceipt(view){
 const r=view.encounterConsumption;
 if(!r||!state.flags?.visitorLost)return '';
 return `<details class="opening-account encounter-receipt" data-key="encounter-receipt"><summary>Encounter outcome: 1 person consumed · ${formatMass(r.yieldedKg??45)} recovered</summary><p>One human died and was consumed. ${formatMass(r.yieldedKg??45)} was recovered from their body, not from the local ground. This was recorded once; reopening this account gives no additional food.</p><p>${escape(r.historyNote||'The visitor was not a local resident or a captive. Their death is recorded separately from damage to your anatomy.')}</p><button class="planning-link" data-tab="chronicle">Inspect the life account →</button></details>`;
}
function planetaryContinuityNotice(view){
 const r=view.planetaryContinuity;if(!r)return '';
 return '<section class="panel" role="status" aria-label="Surviving planetary command"><h2>The earlier hearts are gone. Thought continues.</h2><p>Supplied planetary cognition remains at '+escape(r.name||'the surviving body')+'. This is the same organism, not a new body or a restored person. Lost tissue and knowledge stay lost; disconnected components have not been joined.</p><button class="small-button" data-continuity-open="'+escape(r.holderId)+'" data-continuity-kind="'+escape(r.kind)+'">Command the surviving planetary body</button></section>';
}
function primaryCampaignView(view){
 if(tab==='lesser'||!microbialOriginAdult(state)||state.ending)return view;
 const plans=view.planning?.plans?.filter(primaryPlan),hasPrimary=Object.hasOwn(view.planning||{},'primaryDefaultKey'),key=hasPrimary?view.planning.primaryDefaultKey:view.planning?.defaultKey,planning=plans?{...view.planning,plans,defaultKey:plans.some(p=>p.key===key)?key:hasPrimary?null:(plans.find(p=>p.key==='resolve:exodus'&&!p.complete)||plans.find(p=>!p.complete))?.key||null,campaignGoal:hasPrimary?view.planning.primaryCampaignGoal:view.planning.campaignGoal}:view.planning;
 const campaign=view.devouringCampaign,eligible=a=>a.action!=='resolve'||a.payload?.id==='exodus';
 return {...view,planning,objective:view.presentation?.partial?view.objective:campaign?.objective||view.objective,devouringCampaign:campaign?{...campaign,actions:campaign.actions?.filter(eligible),actionGroups:campaign.actionGroups?.map(g=>({...g,actions:g.actions.filter(eligible)})).filter(g=>g.actions.length)}:campaign};
}
function renderMarkup(view) {
  view=primaryCampaignView(view);
  const coexistence=coexistenceNavigation(view),contested=contestedNavigation(view),clockControl=liveClockControls();
  const unlocked=view.displayNavigation?.version===1?view.displayNavigation:unfoldingState(knownPlanningState(state,view),view);
  const nav=[['body','Organism','body'],['map','Territory','map'],['discoveries','Patterns','discoveries'],...((unlocked.relations||unlocked.life||view.earthPolitics?.visible||view.humanAgendas?.visible||view.predatoryCampaign?.communities?.length)?[['life','Human front','relations']]:[]),['chronicle','Chronicle','chronicle'],['lesser','Lesser paths','seed']];
  const phase=Number(view.campaign?.act || view.phase)||1;
  const objective={...((view.presentation?.partial?{title:'Keep the known bodies supplied',description:'Unreported holdings are excluded from this current account.',progress:0,target:1}:view.objective)||{title:'Become self-sustaining',description:'Feed, then grow your first feeder.',progress:0,target:1})};
  if(unlocked.horizons)nav.splice(4,0,['horizons','Transport','seed']);
  if(unlocked.operations||contested.operations||view.predatoryCampaign?.targets?.length||view.predatoryCampaign?.campaigns?.length)nav.splice(2,0,['operations','Operations','operations']);
  if(view.planetaryScale?.available)nav.splice(2,0,['planet','Earth','map']);
  if(!microbialOriginAdult(state)){nav.splice(0,nav.length,['body','Organism','body'],['chronicle','Chronicle','chronicle']);}
  // A new body meets one idea at a time: each screen waits until it has something to show.
  const early=microbialOriginAdult(state)&&!state.ending&&!!bodyMoment(state,view),organs=early?selectedSite()?.organs||{}:{},met=!early||state.event?.id==='community-hunt'||(state.communityHunting?.cases||[]).some(c=>c.outcome);
  const ready={map:!early||organs.senses>0||organTotal(selectedSite())>3,discoveries:!early||organs.cortex>0||state.discoveries?.length>0,life:met,lesser:!early||state.deprecatedPathsEnabled===true};
  for(let i=nav.length-1;i>=0;i--)if(ready[nav[i][0]]===false&&tab!==nav[i][0])nav.splice(i,1);
  if(!nav.some(([id])=>id===tab))tab='body';
  if(knownNavigation){for(const [id,label] of nav)if(!knownNavigation.has(id))newNavigation.push({id,label,reason:early&&id==='map'?'You can hear far enough to wonder what is out there.':early&&id==='discoveries'?'You can hold on to what you learn.':early&&id==='life'?'You have met one of them.':!knownNavigation.has('map')&&microbialOriginAdult(state)?'Your body has emerged beyond its first tissue.':id==='planet'?'A regional Earth account is now available.':id==='horizons'?(view.fleet?.vessels?.some(v=>v.body?.built)?'A built vessel can now be inspected.':'Your campaign has reached mobile expansion.'):id==='operations'?'Your observed anatomy or forces now support operation planning.':'Newly available reports and capabilities can be inspected here.'});}knownNavigation=new Set(nav.map(([id])=>id));
  if(knownPatterns){for(const id of state.discoveries||[])if(!knownPatterns.has(id))completedPatterns.push(id);}knownPatterns=new Set(state.discoveries||[]);
  const occupied=view.presentation?view.presentation.known?.ownedCount:view.ownedCount??state.sites.filter(s=>s.owned).length;
  const known=view.presentation?.known;
  const shownBiomass=known?known.biomass:state.biomass,shownRate=known?known.biomassRate:view.biomassRate,shownSupply=known?known.energySupply:view.energySupply,shownUsed=known?known.energyUsed:view.energyUsed??view.energyDemand,shownAttention=known?known.attentionCapacity:view.attentionCapacity,shownAttentionUsed=known?known.attentionUsed:view.attentionUsed;
  const shownOrgans=known?typeof known.organs==='number'?known.organs:known.organs?Object.values(known.organs).reduce((a,b)=>a+b,0):'?' :Object.values(state.organs).reduce((a,b)=>a+b,0);
  const creatureFirst=livingFirst(view);
  return `<div class="status-shell" data-key="status-shell"><header class="topbar"><div class="brand"><span class="brand-icon">${icon('seed',33)}</span>THE LONG HUNGER</div><div class="edition">A GAME OF APPETITE & INHERITANCE</div><div class="top-time"><span><i class="status-dot"></i>${clockControl.status}</span><span>${time(state.elapsed)}</span></div><div class="time-controls" aria-label="Simulation speed"><button data-action="pause" aria-label="${clockControl.label}" title="${clockControl.label} (Space)" class="${clockControl.paused?'active':''}">${icon(clockControl.paused?'play':'pause',13)}</button>${[1,3,10].map(v=>`<button data-action="speed" data-value="${v}" class="${state.speed===v?'active':''}" aria-pressed="${state.speed===v}">${v}×</button>`).join('')}<button data-action="next" title="${nextAdvance?'Stop advancing':'Advance to the next event'}" aria-label="${nextAdvance?'Stop advancing':'Advance to the next event'}" aria-pressed="${!!nextAdvance}">${icon('chevron',13)}</button></div><button class="icon-button" data-ui="sound" title="${preferences.get().sound?'Mute sound cues':'Enable sound cues'}" aria-label="${preferences.get().sound?'Mute sound cues':'Enable sound cues'}">${icon(preferences.get().sound?'volume':'muted',17)}</button><button class="small-button secondary global-help" data-ui="help" aria-label="Help">Help</button><button class="icon-button" data-ui="settings" title="Settings and saves" aria-label="Settings and saves">${icon('settings',17)}</button></header>${!microbialOriginAdult(state)||creatureFirst&&!organs.cortex?'':tab==='planet'?'<section class="resources earth-scope-header" aria-label="Earth overview scope"><div class="resource"><div><strong>Earth overview · compare regions</strong><small class="resource-scope">Regional accounts are shown with the selected region below. They are not a shared spending pool; each paid order names its local payer.</small></div><button class="small-button secondary" data-tab="operations">Review paid orders</button></div></section>':view.planetaryInvasion?.active?(!['operations','planet'].includes(tab)?nativeBodyResourceHeader(currentPlace(view)?selectedSite():null,view,{icon}):planetaryOperationResourceHeader(view.planetaryInvasion,invasionSelection,{icon})):`<section class="resources" aria-label="Resources"><div class="resource"><div class="resource-icon">${icon('seed',20)}</div><div><span class="resource-label" title="${view.planetaryInvasion?.active?'Food held by coordinated native bodies only. Planetary theater reserves and fuel are shown in Operations.':'Combined received stores across your bodies. Each action spends only its named local payer’s reserve.'}">${view.planetaryInvasion?.active?'Native-body food':'All received body stores'}</span><div class="resource-value">${Number.isFinite(shownBiomass)?formatMass(shownBiomass):'Not received'}</div></div><span class="resource-change ${shownRate<0?'warning':''}">${Number.isFinite(shownRate)&&shownRate>=0?'+':''}${Number.isFinite(shownRate)?formatMassRate(shownRate):'Not received'}</span></div><div class="resource"><div class="resource-icon energy">${icon('collector',20)}</div><div><span class="resource-label" title="${view.planetaryInvasion?.active?'Coordinated native-body power only; planetary metabolism uses its own paid tissue and fuel accounts in Operations.':'Power being used / power available. This is not stored energy.'}">${view.planetaryInvasion?.active?'Native-body power':'Energy used / available'}</span><div class="resource-value">${knownNumber(shownUsed)} <small>/ ${knownNumber(shownSupply)}</small></div></div><span class="resource-change ${(shownUsed>shownSupply)?'warning':'neutral'}">${Number.isFinite(shownUsed)&&Number.isFinite(shownSupply)?shownUsed>shownSupply?'limited':'allocated use':'not received'}</span></div><div class="resource"><div class="resource-icon attention">${icon('cortex',20)}</div><div><span class="resource-label" title="${view.planetaryInvasion?.active?'Shared attention for body work, biological research and planetary fronts. Supplied brain melds expand capacity; overextension reduces effectiveness.':'Cognitive capacity for simultaneous work, not human attention.'}">${view.planetaryInvasion?.active?'Hive attention':'Work attention'}</span><div class="resource-value">${knownNumber(shownAttentionUsed)} <small>/ ${knownNumber(shownAttention)}</small></div></div><span class="resource-change neutral">${Number.isFinite(shownAttention)&&Number.isFinite(shownAttentionUsed)?formatWorkAttention(Math.max(0,shownAttention-shownAttentionUsed)):'Not received'} free</span></div></section>`}</div>${detectionStrip(state,view)}
  <div class="layout"><aside class="sidebar"><div class="identity"><div class="eyebrow">An emerging self</div><h2>${escape(state.name||'The unnamed')}</h2><small><i class="status-dot"></i>${state.ending?'A FUTURE CHOSEN':'SEED / 001'}</small></div><nav class="navigation" aria-label="Game sections">${nav.map(([id,label,ic])=>`<button class="nav-button ${tab===id?'active':''}" data-tab="${id}" ${tab===id?'aria-current="page"':''} title="${label}" aria-label="${label}">${icon(ic,19)}<span>${label}</span><span class="nav-count">${id==='body'?String(shownOrgans).padStart(2,'0'):id==='map'?(Number.isFinite(occupied)?String(occupied):'?').padStart(2,'0'):id==='discoveries'?String(state.discoveries.length).padStart(2,'0'):id==='relations'?(phase>=3?'04':'02'):''}</span></button>`).join('')}</nav><div class="sidebar-progress"><div class="eyebrow">A LIFE IN FIVE ACTS</div><div class="phase-steps">${[1,2,3,4,5].map(v=>`<i role="img" class="${phase>=v?'on':''}" title="${v<=phase?`Act ${v}: ${campaignActs[v-1]}`:'A chapter still to unfold'}" aria-label="${v<=phase?`Act ${v}: ${campaignActs[v-1]}`:'A chapter still to unfold'}${phase===v?' — current':''}"></i>`).join('')}</div><p>First, survive.<br>Then, become.</p><button class="saved" data-ui="save" title="Save now">${icon('save',12)}${escape(saveStatus)}</button><button class="saved" data-ui="help" style="margin-top:17px">${icon('senses',12)}Help · how to play</button></div></aside>
  <main class="workspace${tab==='body'&&!microbialOriginAdult(state)&&state.microbialOrigin?.stage!=='frozen'?' micro-opening-workspace':''}${creatureFirst?' living-first':''}" data-key="workspace-${tab}">${planetaryContinuityNotice(view)}${planetaryNuclearWarnings(view.planetaryInvasion)}<div data-key="living-world-guidance-slot">${state.deprecatedPathsEnabled===true&&tab==='lesser'&&!view.presentation?.partial&&currentPlace(view)?livingWorldGuidancePanel(state,view):''}${knownNetworkNotice(view)}</div><div class="page-heading"><div class="heading-copy"><div class="eyebrow">${escape(view.phaseLabel||'Act I · Germination')}</div><h1>${!microbialOriginAdult(state)?'A life beneath the ice.':tab==='body'&&occupied>1?'Choose and operate a body':titles[tab][0]}</h1><p class="subtitle">${!microbialOriginAdult(state)?'A microscopic beginning in Antarctica, 2040.':titles[tab][1]}</p></div>${(view.planning||view.planningSummary)&&microbialOriginAdult(state)?'':`<div class="objective"><div class="eyebrow">Current milestone</div><h3>${escape(objective.title)}</h3><p>${escape(objective.description)}</p><div class="objective-bar"><div style="width:${percent(objective.progress,objective.target)}%"></div></div></div>`}</div>

  ${completedPatterns.length?`<aside class="screen-unlock pattern-completed" role="status"><strong>Pattern learned: ${escape((view.discoveries||DISCOVERIES).find(d=>d.id===completedPatterns.at(-1))?.name||'New knowledge')}</strong> · Learning is complete; using it may require separate paid work. <button class="small-button secondary" data-pattern-complete="${escape(completedPatterns.at(-1))}">See where to use it →</button><button class="small-button secondary" data-ui="dismiss-pattern-completion">Dismiss</button></aside>`:''}${newNavigation.length?`<aside class="screen-unlock" role="status">Now available: ${newNavigation.slice(0,1).map(({id,label,reason})=>`<button class="small-button secondary" data-tab="${id}">${escape(label)}</button> — ${escape(reason)} ${escape(titles[id][1])}`).join("")}${newNavigation.length>1?`<details><summary>${newNavigation.length-1} other new screens</summary>${newNavigation.slice(1).map(({id,label,reason})=>`<p><button class="small-button secondary" data-tab="${id}">${escape(label)}</button> — ${escape(reason)} ${escape(titles[id][1])}</p>`).join("")}</details>`:''}<button class="small-button secondary" data-ui="dismiss-unlocks">Got it</button></aside>`:''}${['body','map','horizons','planet','operations','chronicle','lesser'].includes(tab)?'':openingResourceAccount(state,view)}${encounterReceipt(view)}${engagementNotice(state,view)}${waitingNotice?`<section class="panel stopped-projects" role="status"><strong>Waiting stopped</strong><p>${escape(waitingNotice)}</p>${waitingNotice.includes('sea journey')?'<button class="small-button secondary" data-tab="horizons" data-section="marine-transport">Follow sea journey</button>':''}</section>`:''}${!view.presentation?.partial&&state.projects.some(p=>view.projectRates[p.id]?.rate===0)?`<section class="panel stopped-projects"><strong>Paid work needs attention</strong>${state.projects.filter(p=>view.projectRates[p.id]?.rate===0).map(p=>`<p><strong>${escape(presentationSites(state,view).find(t=>t.id===p.siteId)?.name||'Reported work site')}</strong> · ${escape(p.name)}: ${escape(view.projectRates[p.id].reason||'No local work capacity')} <button class="small-button secondary" data-tab="body" data-inspect-site="${escape(p.siteId)}">Inspect this body's work</button></p>`).join('')}</section>`:''}
  ${tab==='planet'?planetaryWorldPanel(view,planetarySelection):tab==='lesser'?deprecatedPathsView(view):tab==='life'?humanFrontView(view):tab==='body'?bodyView(view):tab==='map'?territoryView(view):tab==='discoveries'?patternsView(view):tab==='relations'?othersView(view):tab==='operations'?operationsView(view):tab==='horizons'?transportView(view):`${chronicleWorkspacePanel(presentationLogs(state,view),chronicleSelection,{sites:presentationSites(state,view),vessels:receivedLateView(view).fleet?.vessels||[],fleetHistory:receivedLateView(view).fleet?.history||[]})}${lazyDetails('chronicle-narrative','Stories, body memories and world news',()=>`${campaignMemoryPanel(campaignMemoryView(state,campaignMemorySelection))}<section class="panel"><h2>World news journal</h2><p>Published headlines and complete articles, including stories you missed.</p><button class="small-button secondary" data-open-world-journal>Read world news</button></section>${primaryNarrativePanel(view)}${contestedRecordSections(state,view)}${coexistenceRecordSections(state,view)}${view.presentation?.partial?'':lifeAccountPanel(state,view)}${approachAccountPanel(view)}${predatoryCampaignRecordPanel(state,view)}${earthPressureStoryRecordPanel(state,view)}${regionalCorrespondence(view,true)}${storyChronicle(view,{escape,num})}`,{expanded:expandedDisclosures,className:'panel'})}`}
  ${microbialOriginAdult(state)&&currentPlace(view)&&!view.presentation?.partial&&(tab!=='body'||expandedDisclosures.has('goal-disclosure'))?planningPanel(state,view,planningSelection,{expanded:expandedDisclosures.has('goal-disclosure'),secondary:tab==='lesser'}):''}
  ${microbialOriginAdult(state)?`<div class="metabolism"><span>METABOLIC PRIORITY <span style="color:var(--muted)">/ ${escape(view.stanceDescription||'Choose how your body spends its strength.')}</span></span><div class="stance-buttons">${[['balanced','Balance'],['growth','Growth'],['conceal','Concealment']].map(([id,label])=>`<button data-action="stance" data-id="${id}" class="${state.stance===id?'active':''}" aria-pressed="${state.stance===id}">${label}</button>`).join('')}</div></div>`:''}
  <footer class="workspace-footer"><span>THE LONG HUNGER <span style="color:#46523b">/</span> AN UNFOLDING LIFE · ${escape(RELEASE_LABEL)}</span><span>Even the vast begins somewhere.</span></footer></main></div>`;
}

const invasionDraftStore=createInvasionDraftStore();
let lastMarkup='';
let renderedState=null,renderedElapsed=null,renderedSaveStatus=null;
let projectionEpoch=0,projectionSerial=0,projectionFlight=null,projectionWanted=false;
let controlNavigationFrame=null,lastPaintedProjection=null;
let projectionWorker=null,projectionFailure='',displayProjection=null,projectionCompletedAt=0,projectionQuietMs=1500;
const reportWatchdog=createReportWatchdog(meta=>{if(projectionFlight===meta)failProjection('No report reply arrived within 30 seconds');});
const afterProjection=[];
let nativeWorker=null,nativeFlight=null,nativeSerial=0,nativeReceipt=null;
function discardNativeWork(){
  nativeReceipt=null;
  // Keep the physical flight occupied until its reply: cancellation rejects
  // adoption immediately but must not queue unbounded replacement slices.
  if(nativeFlight?.cancelled)return;
  if(nativeFlight)nativeFlight.cancelled=true;
  nativeWorker?.postMessage({kind:'discard'});
}
function nativeSliceMatches(meta){
  if(meta.cancelled||meta.authority!==state||meta.epoch!==projectionEpoch||meta.boundary!==projectionBoundary()||document.hidden||settings||help||recovery||choosingOrigin)return false;
  if(meta.kind==='next')return nextAdvance===meta.next&&nextAdvanceState===state;
  if(meta.kind==='wait')return waitingFor===meta.wait&&!nextAdvance;
  return !nextAdvance&&!waitingFor&&canAdvanceRealtime(state)&&realtimeClock.available().generation===meta.clockGeneration;
}
function failNativeSlice(message){
  discardNativeWork();nativeWorker?.terminate();nativeWorker=null;nativeFlight=null;
  failProjection(`Simulation worker: ${message}`);
}
function ensureNativeWorker(){
    if(!nativeWorker){
      nativeWorker=new Worker(new URL('./simulation-worker.js?v=20261024-pacing43',import.meta.url),{type:'module'});
      nativeWorker.onerror=event=>{event.preventDefault();failNativeSlice(event.message||'Could not run a native slice.');};
      nativeWorker.onmessage=({data})=>{
        if(data.kind==='ready'){simulationBuild=data.engineBuild||'unversioned';return;}
        const meta=nativeFlight;if(!meta||meta.id!==data.id)return;
        nativeFlight=null;simulationBuild=data.engineBuild||'unversioned';
        recordUiTiming('simulation-roundtrip',performance.now()-meta.sentAt,{action:meta.kind});
        if(Number.isFinite(data.nativeMs))recordUiTiming('simulation-native-step',data.nativeMs,{action:meta.kind,reason:data.steps?`${data.steps} native microsteps`:undefined});
        for(const row of data.phases||[])if(typeof row.phase==='string'&&Number.isFinite(row.ms))recordUiTiming('simulation-part',row.ms,{reason:row.phase});
        if(!nativeSliceMatches(meta)){nativeReceipt=null;return;}
        if(data.cancelled){nativeReceipt=null;return;}
        if(data.error){failNativeSlice(data.error);return;}
        // A whole structured-clone graph is adopted at once. Keep root identity
        // for display epochs, preserve aliases, and invalidate native read caches.
        const selection=state.selectedSite;
        if(meta.kind==='realtime'&&!realtimeClock.consume(data.consumed,meta.clockGeneration)){nativeReceipt=null;return;}
        timeUiWork('simulation-adopt',()=>adoptSimulationSnapshot(state,data.state));
        publishedNativeRevision++;
        if(selection!==meta.siteId)state.selectedSite=selection;
        // Only an adopted publication can authorize reuse on the next request.
        nativeReceipt=meta.kind==='realtime'?{id:data.id,authority:state,epoch:projectionEpoch,clockGeneration:meta.clockGeneration,boundary:projectionBoundary(),speed:state.speed}:null;
        if(meta.kind==='next'){
          meta.next.started=true;
          if(data.done){
            nextAdvance=null;nextAdvanceState=null;realtimeClock.reset();updateNextStatus();
            toast(data.result?.message||'Advance stopped.');saveGame();render();
          }else updateNextStatus();
        }else if(meta.kind==='wait'){
          const result=data.result;
          if(!result?.ok||!result.waiting){
            const marineDeparture=state.hungerMarine?.passages?.some(p=>meta.wait.id==='hunger:'+p.id&&p.status==='travelling');
            waitingFor=null;state.paused=true;
            waitingNotice=marineDeparture?'Preparation finished. The paid sea journey is still travelling. Follow the actual journey in Transport.':currentView?.presentation?.partial?(result?.completed?'Selected work finished. Time remains paused.':'Waiting stopped. Time remains paused. Check the received work account.'):(result?.message||'Waiting stopped.')+' Time remains paused.';
            toast(currentView?.presentation?.partial?'Waiting stopped.':result?.message||'Waiting stopped.');saveGame();render();
          }
        }
        observeRealtimeClock();updateProjectionStatus();
        // An accepted realtime reply is already a browser event-loop turn.
        // Send the next owed slice now instead of idling until another paint;
        // the worker remains asynchronous and the usual debt/control guards
        // still reject paused, cancelled or stale work. No extra time is owed.
        if(meta.kind==='realtime')dispatchNativeSlice();
      };
    }
}
let nativeWarmupRequested=false;
function warmNativeWorker(){
 if(nativeWarmupRequested||nativeWorker||!state.paused||document.hidden)return;
 nativeWarmupRequested=true;
 setTimeout(()=>{
  if(nativeWorker||!state.paused||document.hidden)return;
  try{ensureNativeWorker();}catch(error){failNativeSlice(error?.message||'Could not prepare native simulation.');}
 },250);
}
function dispatchNativeSlice(){
  if(nativeFlight||controlFeedbackPending)return;
  if(commandReportPriority&&(commandReportPriority.authority!==state||commandReportPriority.epoch!==projectionEpoch))commandReportPriority=null;
  if(commandReportPriority){dispatchProjection();return;}
  // A display worker reads an isolated snapshot, not native authority. Let its
  // bounded single flight run alongside the single native flight; reports no
  // longer stop owed simulation work. Each owner retains its own backpressure.
  dispatchProjection();
  let kind,seconds=0,clockGeneration=null;
  if(nextAdvance)kind='next';
  else if(waitingFor)kind='wait';
  else {
    if(!canAdvanceRealtime(state))return;
    const clock=realtimeClock.available();seconds=clock.seconds;clockGeneration=clock.generation;
    if(seconds<realtimeStepSeconds(state))return;
    kind='realtime';
  }
  try{
    ensureNativeWorker();
    const meta={id:++nativeSerial,kind,authority:state,epoch:projectionEpoch,boundary:projectionBoundary(),siteId:state.selectedSite,clockGeneration,next:nextAdvance,wait:waitingFor,sentAt:performance.now()};
    nativeFlight=meta;
    const request={id:meta.id,kind,seconds,selectedSite:state.selectedSite};
    if(kind==='next'){
      nativeReceipt=null;
      request.token=nextAdvance.token;request.payload=nextAdvance.payload;
      if(!nextAdvance.started)request.state=state;
    }else {
      const reuse=nativeReceipt;
      nativeReceipt=null; // A receipt is consumed by one request, never replayed.
      if(kind==='realtime'&&reuse?.authority===state&&reuse.epoch===projectionEpoch&&reuse.clockGeneration===clockGeneration&&reuse.boundary===projectionBoundary()&&reuse.speed===state.speed)request.acceptedId=reuse.id;
      else request.state=state;
      if(kind==='wait'){request.waitId=waitingFor.id;request.waitAction=waitingFor.action||'wait-project';}
    }
    timeUiWork('simulation-post',()=>nativeWorker.postMessage(request),{action:kind});
  }catch(error){failNativeSlice(error?.message||'Could not start native simulation.');}
}

function projectionBoundary(){
  return JSON.stringify([state.paused,canAdvanceRealtime(state),state.event?.id,state.lifeStory?.pending?.id,state.lifeStory?.pending?.sceneId,state.livingEarthStory?.pending?.id,state.earthPressureStory?.pending?.id,state.ending?.kind]);
}
function currentDisplayRequest(){
 return {version:1,tab,siteId:state.selectedSite,theaterId:invasionSelection,
  openSections:[...expandedDisclosures].sort(),expandedDisclosures:[...expandedDisclosures].sort(),
  foodManagementPreview:!!foodManagementPreview,
  selection:{mapMode,earthInspect,bodyInspection,bodyWorkspace:bodyWorkspaceSelections[state.selectedSite]||null,interiorSelection,planetarySelection,planetPanel,campaignSection,deprecatedView,planningSelection},
  drafts:{operationDraft,strategicDraft,fleetRouteDraft}};
}
function projectionContext(){
  const displayRequest=currentDisplayRequest();
  return {authority:state,epoch:projectionEpoch,siteId:state.selectedSite,boundary:projectionBoundary(),drafts:JSON.stringify([operationDraft,strategicDraft,fleetRouteDraft]),displayRequest,requestSignature:displayRequestSignature(displayRequest),snapshotRevision:publishedNativeRevision};
}
function projectionMatches(meta){
  const now=projectionContext();
  return meta.authority===now.authority&&meta.epoch===now.epoch&&meta.siteId===now.siteId&&meta.boundary===now.boundary&&meta.drafts===now.drafts&&meta.requestSignature===now.requestSignature;
}
// A control change still invalidates freshness (its native finalizer may update
// receipts), but need not blank cached navigation while the new report runs.
function projectionPaintable(){
 if(projectionFailure||!displayProjection)return false;
 if(projectionMatches(displayProjection.meta))return true;
 const meta=displayProjection.meta,now=projectionContext();
 const permitted=controlNavigationFrame?.frame===displayProjection&&controlNavigationFrame.epoch===projectionEpoch&&meta.authority===state&&meta.siteId===now.siteId&&meta.drafts===now.drafts&&meta.requestSignature===now.requestSignature&&canAdvanceRealtime({...state,paused:false})&&displayCanAdvanceUnpaused(displayProjection.state);
 if(!permitted)controlNavigationFrame=null;
 return permitted;
}
function updateProjectionStatus(){
  if(commandReceiptAuthority&&(commandReceiptAuthority!==state||commandReceiptEpoch!==projectionEpoch))releaseCommandReceiptPaint();
  if(commandReceiptAuthority&&commandReceiptAuthority!==state){document.getElementById('native-command-receipt-slot')?.remove();commandReceiptAuthority=null;}
  let node=document.getElementById('world-report-status');
  const shown=lastPaintedProjection||displayProjection,shownInvasion=shown?.view.planetaryInvasion;
  const reportTheaterId=shownInvasion?.displayProjection?.theaterId||shown?.meta.displayRequest?.theaterId;
  const theaterName=id=>shownInvasion?.theaters?.find(t=>t.id===id)?.name||'';
  const text=reportStatusText({failure:projectionFailure,hasReport:!!displayProjection,current:!!displayProjection&&projectionMatches(displayProjection.meta),reportTheater:theaterName(reportTheaterId),selectedTheater:theaterName(invasionSelection),reportTime:time(displayProjection?.state.elapsed),currentTime:time(state.elapsed)});
  // Keep one fixed-height strip for the entire session. A fresh/stale report
  // must not move the controls underneath the pointer or keyboard focus. Long
  // reports scroll sideways on phones, so the strip must be keyboard reachable.
  if(!node){node=document.createElement('div');node.id='world-report-status';node.setAttribute('role','status');node.tabIndex=0;app.before(node);}
  const message=text||'World report current.';
  if(node.dataset.message!==message){node.textContent='';node.dataset.message=message;if(projectionFailure){const retry=document.createElement('button');retry.dataset.ui='report-retry';retry.className='small-button';retry.textContent='Retry world report';const button=document.createElement('button');button.dataset.ui='export';button.className='small-button secondary';button.textContent='Export memory';node.append(retry,' ',button,' ');}node.append(message);}
  // Report freshness is a diagnostic: shown when it matters, otherwise only announced.
  const quiet=!projectionFailure&&tab!=='operations';node.classList.toggle('sr-only',quiet);node.tabIndex=quiet?-1:0;
  const busy=String(!!projectionFlight);if(app.getAttribute('aria-busy')!==busy)app.setAttribute('aria-busy',busy);
  const workspace=document.querySelector('main.workspace');
  const workspaceBlocked=!projectionPaintable();
  if(workspace&&workspace.inert!==workspaceBlocked)workspace.inert=workspaceBlocked;
  const save=document.querySelector('.saved[data-ui="save"]');if(save&&save.dataset.reportSaveStatus!==saveStatus){save.innerHTML=`${icon('save',12)}${escape(saveStatus)}`;save.dataset.reportSaveStatus=saveStatus;}
  renderedSaveStatus=saveStatus;
  // Clock and pause controls reflect live authority, not the display snapshot.
  const clock=document.querySelector('.top-time span:last-child'),clockText=time(state.elapsed);if(clock&&clock.textContent!==clockText)clock.textContent=clockText;
  const clockControl=liveClockControls();
  const status=document.querySelector('.top-time span:first-child'),timeStatus=clockControl.status;if(status&&status.textContent!==timeStatus)status.innerHTML=`<i class="status-dot"></i>${timeStatus}`;
  const pause=document.querySelector('.time-controls [data-action="pause"]'),pauseLabel=clockControl.label;
  if(pause&&pause.getAttribute('aria-label')!==pauseLabel){pause.setAttribute('aria-label',pauseLabel);pause.title=pauseLabel+' (Space)';pause.classList.toggle('active',clockControl.paused);pause.innerHTML=icon(clockControl.paused?'play':'pause',13);}
  for(const speed of document.querySelectorAll('.time-controls [data-action="speed"]')){const active=Number(speed.dataset.value)===state.speed;if(speed.classList.contains('active')!==active)speed.classList.toggle('active',active);if(speed.getAttribute('aria-pressed')!==String(active))speed.setAttribute('aria-pressed',String(active));}
  if(pause)responseCapture.ready('pause',pause.getAttribute('aria-label'));
  if(responseCapture.isActive()){const selectedSpeed=document.querySelector('.time-controls [data-action="speed"][aria-pressed="true"]');if(selectedSpeed)responseCapture.ready('speed',Number(selectedSpeed.dataset.value));}
}
function failProjection(message){
  reportWatchdog.clear();releaseCommandReceiptPaint();
  discardNativeWork();
  stopNext();waitingFor=null;state.paused=true;realtimeClock.reset();
  projectionFailure=message;projectionFlight=null;projectionWanted=false;projectionWorker?.terminate();projectionWorker=null;
  const receiptStatus=document.querySelector('[data-command-report-state]');
  if(receiptStatus)receiptStatus.textContent='Order committed. Detailed report unavailable; retrying the report will not repeat this order.';
  updateProjectionStatus();
}
function retryProjection(){
  if(!projectionFailure||recovery||choosingOrigin)return;
  reportWatchdog.clear();releaseCommandReceiptPaint();discardNativeWork();
  projectionWorker?.terminate();projectionWorker=null;projectionFlight=null;
  projectionFailure='';projectionEpoch++;controlNavigationFrame=null;projectionWanted=true;
  state.paused=true;realtimeClock.reset();invasionPreview=null;
  const receiptStatus=document.querySelector('[data-command-report-state]');
  if(receiptStatus)receiptStatus.textContent='Order committed. Retrying its detailed report; the order is not repeated.';
  dispatchProjection();updateProjectionStatus();
}
function dispatchProjection(){
  if(projectionFlight||!projectionWanted||projectionFailure||controlFeedbackPending||document.hidden||settings||help||recovery||choosingOrigin)return;
  // Elapsed-only reports are background work. A slow report must finish and
  // leave a quiet interval, not keep another CPU-heavy report queued forever.
  // Action/site/decision changes bypass this budget through context mismatch.
  // Pure time controls keep the old report explicitly stale. Coalesce their
  // refreshes instead of competing with input/native work after every toggle.
  // The same-site/no-decision gate fails immediately on meaningful changes.
  if(controlNavigationFrame?.frame===displayProjection&&projectionPaintable()&&performance.now()<controlNavigationFrame.refreshAfter)return;
  const elapsedOnly=displayProjection&&projectionMatches(displayProjection.meta);
  if(elapsedOnly&&(nextAdvance||waitingFor||canAdvanceRealtime(state))&&performance.now()-projectionCompletedAt<projectionQuietMs)return;
  projectionWanted=false;
  try{
    if(!projectionWorker){
      projectionWorker=new Worker(new URL('./view-worker.js?v=20261024-pacing43',import.meta.url),{type:'module'});
      const worker=projectionWorker;
      projectionWorker.onerror=event=>{event.preventDefault();if(projectionWorker===worker)failProjection(event.message||'Projection worker failed');};
      projectionWorker.onmessage=async ({data})=>{
        const meta=projectionFlight;if(!meta||data.id!==meta.id||projectionWorker!==worker)return;
        reportWatchdog.clear(meta);
        const receivedAt=performance.now();
        if(commandReceiptPaintBarrier?.pending&&meta.authority===commandReceiptAuthority&&meta.epoch===commandReceiptEpoch)await commandReceiptPaintBarrier.promise;
        if(projectionFlight!==meta)return;
        projectionFlight=null;projectionBuild=data.engineBuild||'unversioned';projectionCompletedAt=performance.now();
        recordUiTiming('projection-roundtrip',receivedAt-meta.sentAt);
        if(performance.now()>receivedAt+1)recordUiTiming('receipt-paint-wait',performance.now()-receivedAt);
        if(Number.isFinite(data.projectionMs)){recordUiTiming('worker-projection',data.projectionMs);projectionQuietMs=Math.max(1500,Math.min(8000,data.projectionMs*2));}
        for(const row of data.phases||[])if(typeof row.phase==='string'&&Number.isFinite(row.ms))recordUiTiming('projection-part',row.ms,{reason:row.phase});
        if(data.error){if(projectionMatches(meta)){failProjection(data.error);return;}projectionWanted=true;dispatchProjection();return;}
        if(projectionMatches(meta)&&displayReplyMatches(meta,data,{revision:publishedNativeRevision,minimumRevision:displayProjection?.meta.authority===state&&displayProjection.meta.epoch===projectionEpoch?displayProjection.meta.snapshotRevision:-1,signature:projectionContext().requestSignature,visible:!document.hidden&&!settings&&!help&&!recovery&&!choosingOrigin})){
          displayProjection={meta,state:data.state,view:data.view,displayStateMode:data.displayStateMode};
          warmNativeWorker();
          if(controlFeedbackPending)deferredControlRefresh=true;
          else if(!settings&&!help&&!recovery&&!choosingOrigin)paintProjection(displayProjection);
          projectionWanted=displayNeedsRefresh(meta,{signature:projectionContext().requestSignature,elapsed:state.elapsed},data.state.elapsed);
        }else projectionWanted=true;
        updateProjectionStatus();projectionCompletedAt=performance.now();dispatchProjection();
      };
    }
    const meta={...projectionContext(),id:++projectionSerial,sentAt:performance.now()};
    projectionFlight=meta;reportWatchdog.arm(meta);
    // postMessage takes an isolated snapshot; the worker never receives authority.
    timeUiWork('snapshot-post',()=>projectionWorker.postMessage({id:meta.id,state,requestSignature:meta.requestSignature,snapshotRevision:meta.snapshotRevision,options:{operationDraft,strategicDraft,fleetRouteDraft,displayRequest:meta.displayRequest}}));
  }catch(error){failProjection(error?.message||'Projection worker could not start');}
  updateProjectionStatus();
}
function afterRender(callback){
  if(projectionPaintable())callback();
  else afterProjection.push({callback,authority:state,siteId:state.selectedSite,tab});
}
function render(inputDriven=true) {
  if(nextAdvance&&(settings||help||recovery||choosingOrigin||waitingFor||state!==nextAdvanceState))stopNext();
  if(nativeReceipt&&(settings||help||recovery||choosingOrigin||waitingFor||nextAdvance||nativeReceipt.authority!==state))discardNativeWork();
  if(nativeFlight&&(settings||help||recovery||choosingOrigin||nativeFlight.authority!==state))discardNativeWork();
  observeRealtimeClock();
  if((settings&&currentView)||help||recovery||choosingOrigin){feedback.setWorld({paused:true});renderModal();preferenceControls.refresh();updateProjectionStatus();return;}
  else if(displayProjection&&displayProjection.meta.boundary!==projectionBoundary()){modalKey='';modalRoot.innerHTML='';modalFocus.sync(null);}
  if(tab==='body'&&currentView&&!currentView.presentation&&!selectedSite().owned)state.selectedSite=state.sites.find(s=>s.owned)?.id||'hollow';
  if(tab==='map'&&((mapMode==='world'&&(state.campaign?.act||1)<3)||(mapMode==='stellar'&&(state.campaign?.act||1)<5)))changeMap('basin');
  if(interiorSelection.siteId!==state.selectedSite)interiorSelection={siteId:state.selectedSite,sceneId:'overview'};
  operationDraft.sourceId=state.selectedSite;
  operationDraft.groupIds=operationDraft.groupIds.filter(id=>(currentView?.presentation?currentView.presentation.forces:state.forces?.groups)?.some(g=>g.id===id&&g.actorId==='player'&&((g.siteId===state.selectedSite||g.location?.kind==='site'&&g.location.siteId===state.selectedSite)||g.location?.kind==='ark'&&state.late?.ark?.built&&!state.late.ark.voyage&&state.late.ark.location===state.selectedSite)&&!g.operationId));
  if(previewSite!==state.selectedSite){conflictPreview=null;planetaryChangePreview=null;mindChangePreview=null;bodyChangePreview=null;previewSite=state.selectedSite;}
  if(inputDriven&&projectionPaintable())paintProjection(displayProjection);
  if(!displayProjection||!projectionMatches(displayProjection.meta)||displayProjection.state.elapsed!==state.elapsed){
    projectionWanted=true;dispatchProjection();
  }
  updateProjectionStatus();
}
function paintProjection(frame){
  const paintStarted=performance.now();
  const authority=state,nativeView=frame.view;
  let paintError=null;
  // All rendering is synchronous and uses this exact state/view pair. Restore
  // authority in finally, before any input, timer, save, or native step can run.
  state=frame.state;
  try{
  const view={...nativeView,uiColonyPlanCache:colonyPlanProjection(authority,frame),uiDisclosures:expandedDisclosures,uiPlanSource:nativeView.planning,uiPlanIndex:new Map((nativeView.planning?.plans||[]).map(plan=>[plan.key,plan])),planetaryDevelopment:nativeView.planetaryDevelopment?{...nativeView.planetaryDevelopment,preview:planetaryChangePreview}:nativeView.planetaryDevelopment};
  if(view.planetaryInvasion)view.planetaryInvasion={...view.planetaryInvasion,paused:authority.paused||!!state.event||!!state.ending||settings||help||!!recovery};
  currentView=view;updateFeedback(view,authority.paused);
  const rawMarkup=timeUiWork('main-markup',()=>renderMarkup(progressiveView(knownPlanningState(state,view),view)),{tab});
  const markup=timeUiWork('mass-markup',()=>massMarkup(rawMarkup),{tab,chars:rawMarkup.length});
  if(markup!==lastMarkup){
    const template=document.createElement('template');timeUiWork('html-parse',()=>{template.innerHTML=`<div id="app">${markup}</div>`;},{tab,chars:markup.length});
    const patched=timeUiWork('dom-patch',()=>patchDOM(app,template.content.firstChild,app),{tab});restoreMicrobialHelp(app);updateMicrobeSpecializationPreview();invasionDraftStore.restore(app,authority,{targetsOnly:true,refresh:true});syncBiologicalRouteForms(app);invasionDraftStore.restore(app,authority,{refresh:true});for(const workspace of app.querySelectorAll('.campaign-form-workspace'))syncCampaignCommandForms(workspace);lastMarkup=patched===false?'':markup;
  }
  const routeQuote=view.fleet?.routeQuote;
  if(routeQuote)document.querySelectorAll('[data-fleet-field]').forEach(input=>{if(input!==document.activeElement){const field=input.dataset.fleetField;input.value=String(field==='reserve'?routeQuote.sourceReserve:routeQuote[field]??'');}});
  const picker=document.querySelector('#build-site');if(picker)picker.value=state.selectedSite;
  const territoryPicker=document.querySelector('#territory-site');if(territoryPicker)territoryPicker.value=state.selectedSite;
  const governancePicker=document.querySelector('#governance-site');if(governancePicker)governancePicker.value=state.selectedSite;
  const descendantPicker=document.querySelector('#descendant-site');if(descendantPicker)descendantPicker.value=state.selectedSite;
  const reservePicker=document.querySelector('#site-reserve');if(reservePicker)reservePicker.value=String(selectedSite().reserve);
  for(const [id,value] of [['operation-source',state.selectedSite],['operation-kind',operationDraft.kind],['operation-target',operationDraft.siteId],['operation-support',operationDraft.support],['operation-withdraw',operationDraft.withdrawAt]]){const input=document.getElementById(id);if(input)input.value=String(value);}
  document.querySelectorAll('[data-group-route]').forEach(input=>{input.value=groupRoutes[input.dataset.groupRoute]||'';});
  timeUiWork('modal-preferences',()=>{const reportState=state;state=authority;try{renderModal();preferenceControls.refresh();}finally{state=reportState;}},{tab});timeUiWork('sticky-layout',()=>persistentShell.refresh(),{tab});
  }catch(error){paintError=error;}finally{state=authority;recordUiTiming('paint-total',performance.now()-paintStarted,{tab});}
  if(paintError){failProjection(paintError?.message||'The world report could not be displayed');return;}
  if(commandReportPriority?.authority===authority&&commandReportPriority.epoch===projectionEpoch&&projectionMatches(frame.meta))commandReportPriority=null;
  if(commandReceiptAuthority===authority&&frame.meta.epoch>=commandReceiptEpoch&&projectionMatches(frame.meta)){const label=document.querySelector('[data-command-report-state]');if(label)label.textContent='Detailed report updated.';positionCommandReceipt();}
  lastPaintedProjection=frame;renderedState=authority;renderedElapsed=frame.state.elapsed;renderedSaveStatus=saveStatus;
  timeUiWork('status-controls',()=>updateNextStatus(),{tab});
  const focusStarted=performance.now();
  while(afterProjection.length){const pending=afterProjection.shift();if(pending.authority===state&&pending.siteId===state.selectedSite&&pending.tab===tab){try{pending.callback();}catch{toast('The report is ready; select the section again to focus it.');}}}
  recordUiTiming('focus-scroll',performance.now()-focusStarted,{tab});
  if(responseCapture.isActive()&&!document.querySelector('main.workspace')?.inert){responseCapture.ready('page',tab);if(frame.state.selectedSite===authority.selectedSite)responseCapture.ready('site',frame.state.selectedSite);}
}
function showSettings() {
  if(!help&&!settings)previousPaused=state.paused||!!waitingFor||!!nextAdvance;
  stopNext();discardNativeWork();waitingFor=null;realtimeClock.reset();
  state.paused=true;settings=true;resetConfirm=false;renderModal();render();
}
function closeModal() {
  if(recovery)return;
  if(!settings&&!help){if(currentView?.earthPressureStory?.pending&&!currentView?.livingEarthStory?.pending&&!state.event&&!state.lifeStory?.pending&&!state.ending){command('earth-pressure-story-defer');return;}if(currentView?.livingEarthStory?.pending&&!state.event&&!state.lifeStory?.pending&&!state.ending)command('living-earth-story-defer');return;}
  settings=false;help=false;tutorialId=null;resetConfirm=false;state.paused=previousPaused;
  realtimeClock.reset();saveGame();
  modalKey='';modalRoot.innerHTML='';modalFocus.sync(null,{restoreFocus:false});observeRealtimeClock();updateProjectionStatus();afterControlPaint({refresh:true});
  document.querySelector('[data-ui="settings"]')?.focus({preventScroll:true});
}
function settingsMarkup() {
  return `<button class="icon-button close" data-ui="close" aria-label="Close settings">${icon('close',18)}</button><div class="eyebrow">An inward moment</div><h2>Your memory endures.</h2><p>Time is paused while Settings is open. Closing returns to your previous paused or running state.</p><p>Work durations are game-time estimates, not real waiting time. Speed changes how quickly game time passes; supply and shared work can delay completion.</p>${identityNamingForm(currentView?.identity,{escape})}<div class="settings-group"><label>Carry this life with you</label><div class="settings-buttons"><button class="small-button" data-ui="save">Save now</button><button class="small-button" data-ui="export">Export memory</button><button class="small-button secondary" data-ui="show-save">Show / copy save</button><button class="small-button secondary" data-ui="github-save">Save to GitHub</button><button class="small-button secondary" data-ui="import">Import memory</button></div><p>Saved automatically in this browser. Export a copy or use Show / copy save if downloads are unavailable. Save to GitHub uses the local backup helper. Time does not pass when the game is closed.</p></div>${preferencesMarkup(preferences.get())}<details class="settings-group"><summary>Responsiveness diagnostics</summary><p>Build: ${ENGINE_BUILD} · simulation: ${simulationBuild} · reports: ${projectionBuild}</p><p>Observe real play for 10 seconds without advancing time for you. Close Settings after starting; it pauses time while open. With the option below checked, normal running time pauses when capture finishes. Only timings, control names, and elapsed-time totals are kept in this tab.</p><label for="response-pause-at-end"><input type="checkbox" id="response-pause-at-end"${pauseAfterResponseCapture?' checked':''}> Pause when capture ends</label><button class="small-button secondary" data-ui="measure-response">Measure next 10 seconds</button><pre id="ui-response-report" style="white-space:pre-wrap;font-size:11px;line-height:1.5">${escape(responseCapture.report())}</pre><p>Recent internal work durations below are not click-to-paint latency.</p><button class="small-button secondary" data-ui="refresh-performance">Refresh timings</button><pre id="ui-performance-report" style="white-space:pre-wrap;font-size:11px;line-height:1.5">${escape(formatUiTimings())}</pre></details><div class="settings-group"><label>A few inherited instincts</label><button class="small-button secondary" data-ui="help">How to play</button><div class="help-keys"><kbd>F</kbd><span>Feed on nearby matter</span><kbd>Space</kbd><span>Pause or resume time</span><kbd>1 2 3</kbd><span>Set speed to 1×, 3×, or 10×</span></div></div><div class="settings-group"><label>Begin again</label>${resetConfirm?`${startingScenarioPicker()}<p style="margin:0 0 13px">This replaces the current life. Export your memory first if you want to keep it.</p><div class="settings-buttons"><button class="small-button danger" data-ui="reset-confirm">Let this life go</button><button class="small-button secondary" data-ui="reset-cancel">Keep living</button></div>`:`<button class="small-button secondary" data-ui="reset">Start a new life</button>`}</div><p class="modal-footnote">The Long Hunger / A living body, distinct paths, continuing lives and an account of what changed.</p>`;
}
function planetaryOrganismAccount(s){
 const p=s.ending.planetary||{},o=p.populationOutcomes||{},cargo=p.firstHunt?.cargo||{},kg=x=>escape(formatMass(x||0)),count=x=>num(x||0,2);
 return `<section id="planetary-organism-ending" class="ending-planetary-account" aria-label="The predatory Earth">${gameArtworkFor('transition',{kind:'ending',state:s})}${planetaryAwakeningBody(currentView?.planetaryInvasion?.awakening||{})}<h3>Earth is the body</h3>${planetaryEndingHistoryPanel(s,{neuralTraces:currentView?.earthObservers?.neuralTraces||[]})}${planetaryHuntAccount(currentView?.planetaryInvasion?.awakening?.hunt||p.firstHunt)}<p><strong>Living planetary organs:</strong> ${kg(p.earthOrganicOrganKg)}. <strong>Anchored geological structure:</strong> ${kg(p.earthMineralScaffoldKg)}. <strong>Structural and cooling water:</strong> ${kg(p.earthStructuralWaterKg)}. Organs spread through the planet; rock and water remain between them.</p><p><strong>Useful supplied cognition:</strong> ${count(p.effectiveEquivalentMinds)} human-equivalent capacity. ${count(p.retainedHumanEquivalentMinds)} current equivalents derive from retained people; ${count(p.grownEquivalentMinds)} are grown computational tissue, not new people or recovered human memories.</p><p><strong>The first hunt returned:</strong> ${kg(cargo.mineralKg)} mineral, ${kg(cargo.waterKg)} water and ${kg(cargo.carbonKg)} carbon. This cargo cannot feed you. The fuel burned and the tissue lost are gone.</p><p><strong>Remaining field reserves:</strong> ${kg(p.fieldReserveKg)}. <strong>Field fuel:</strong> ${kg(p.fieldFuelKg)}. <strong>Organ fuel:</strong> ${kg(p.organFuelKg)}. Thought and movement keep consuming these stores. The body will need another source.</p><details class="ending-ledger"><summary>People, earlier bodies and the continuing fleet</summary><p>${count(o.documentedConsumedPeople)} documented consumption outcomes; ${count(o.documentedOtherDeaths)} other deaths; ${count(o.historicalNeuralIdentityEndedPeople)} historical neural identity ends. ${count(o.independentEarthAndTransitPeople)} independent Earth and transit residents remain; ${count(o.trackedEarthEscapees)} tracked Earth escapees are elsewhere. Current retained tissue is not counted again as a new person.</p><p>Earlier field anatomy: ${kg(p.fieldTissueKg)}, supplied thin footprint: ${count(p.physicalAreaKm2)} km². Paid invasion vessels and their fuel: ${kg(p.invasionFleetKg)}. ${p.luna?.active?'An optional lunar extension has its separate physical source account.':'No lunar conquest was required for Earth to awaken.'}</p></details></section>`;
}
function planetaryEndingAccount(s){
 if(s.ending?.kind==='planetary-organism')return planetaryOrganismAccount(s);
 if(s.ending?.kind!=='planetary-devouring')return '';
 const p=s.ending.planetary,kg=value=>Number.isFinite(value)?escape(formatMass(value)):'Not recorded',count=value=>Number.isFinite(value)?num(value,2):'Not recorded';
 const local=`<details class="ending-ledger" data-key="ending-local-history"><summary>Earlier local-body history</summary><p>${time(s.elapsed)} elapsed. ${s.sites.filter(site=>site.owned).length} owned native sites; ${escape(formatMass(s.totalGathered))} native-body gathered history. These local records are not global territory, the planetary harvest or the departing fleet.</p></details>`;
 if(!p)return `<section id="planetary-ending-account" class="ending-planetary-account" aria-label="Planetary invasion outcome"><p>This memory has no planetary launch record. Only the earlier local history remains.</p></section>${local}`;
 const o=p.populationOutcomes||{},survivors=p.survivors||{},ended=o.identityEndedHiveLives,incorporated=o.incorporatedLivingPeople??survivors.incorporatedLivingPeople,other=Number.isFinite(incorporated)&&Number.isFinite(ended)?Math.max(0,incorporated-ended):undefined;
 return `<section id="planetary-ending-account" class="ending-planetary-account" aria-label="Planetary invasion outcome"><h3>Earth and the departing invasion wave</h3><p><strong>Supplied Earth footprint at launch:</strong> ${count(p.physicalAreaKm2)} km² of maintained thin tissue, not solid flesh or inferred ownership. <strong>Processed ecological source:</strong> ${kg(p.ecologyInputKg)}, not scorched ground or a native bank balance.</p><p><strong>Departing invasion wave:</strong> ${kg(p.fleetKg)} in vessels and launch fuel. <strong>Retained Earth anatomy:</strong> ${kg(p.retainedEarthFieldTissueKg)}. The Earth body does not depart with the fleet.</p><p><strong>Remaining Earth reserve:</strong> ${kg(p.retainedEarthFieldReserveKg)}. <strong>Metabolic fuel:</strong> ${kg(p.retainedEarthFieldFuelKg)}. <strong>Unfinished retained tissue:</strong> ${kg(p.retainedUnfinishedFieldKg)}. These stores are finite.</p><h4>People and retained minds</h4><p><strong>Documented consumption:</strong> ${count(o.documentedConsumedPeople)} people. <strong>Other documented deaths:</strong> ${count(o.documentedOtherDeaths)}.</p><p><strong>Independent Earth and transit residents:</strong> ${count(o.independentEarthAndTransitPeople)}. Living captives (${count(o.captives)}) and displaced survivors (${count(o.displaced)}) are included in that account, not additional population. <strong>Tracked offworld escapees:</strong> ${count(o.trackedEarthEscapees??survivors.escapedOffworldPeople)}.</p><p><strong>Independent identities ended:</strong> ${count(ended)} former people without independent identity. <strong>Other living incorporation outcomes:</strong> ${count(other)}, under their original recorded terms. Neither is counted as consumption.${Number.isFinite(o.livingNeuralTissueEquivalentPeople)?` The unified account includes ${count(o.livingNeuralTissueEquivalentPeople)} living retained-neural tissue equivalents, not independent citizens.`:''}</p>${Number.isFinite(o.historicalNeuralIdentityEndedPeople)?`<p>Historical neural identity ends: ${count(o.historicalNeuralIdentityEndedPeople)}; retained-neural tissue lost: ${count(o.lostNeuralTissueEquivalentPeople)} person-equivalents. Historical identities and present tissue are not added together as surviving people.</p>`:''}</section>${local}`;
}
function endingAftermathPanels(s,view){
 const helpers={escape,num,icon,actionButton};
 if(s.ending?.kind==='planetary-organism')return '';
 if(s.ending?.kind==='planetary-devouring')return lifeRhythmCodaPanel(s,view,helpers);
 return `${evolutionAftermathReplacesLegacyPanels(s)?'':experienceFinalesPanel(s,view,helpers)}${evolutionAftermathPanel(s,view,helpers)}${livingEarthStoryAftermathPanel(s,view,{escape,num})}${evolutionAftermathReplacesLegacyPanels(s)?'':lifeRhythmCodaPanel(s,view,helpers)}`;
}
function deprecatedPendingNotice(){return '<p class="warning">Lesser path — deprecated / unsupported. This saved decision is preserved; opening it does not rewrite your earlier actions.</p>';}
function eventChoiceControls(e){
 const render=original=>{const c=e.id==='encounter'&&original.id==='attack'?{...original,disabledReason:currentView?.firstContactAttackReason||original.disabledReason}:original;return '<button class="choice" data-action="choice" data-id="'+escape(c.id)+'"'+(c.disabledReason?' disabled title="'+escape(c.disabledReason)+'"':'')+'><strong>'+escape(c.label)+'</strong><span>'+escape(c.description)+(c.disabledReason&&c.disabledReason!==c.description?' · '+escape(c.disabledReason):'')+'</span></button>';};
 const secondary=c=>e.id==='assault'&&c.id==='bargain',old=['pact','city_crisis','late_contact','late_demands'].includes(e.id)||(e.id.startsWith('story_')&&!isPrimaryStoryId(e.id));
 return (old?deprecatedPendingNotice():'')+'<div class="choices">'+e.choices.filter(c=>!secondary(c)).map(render).join('')+(e.choices.some(secondary)?'<details class="deprecated-responses"><summary>Lesser responses — deprecated / unsupported</summary>'+e.choices.filter(secondary).map(render).join('')+'</details>':'')+'</div>';
}

let originOptionsOpen=false;
function startingScenarioPicker(){
 const chosen=STARTING_SCENARIOS.find(s=>s.id===selectedScenario)||STARTING_SCENARIOS[0],pressure={glacier:'A frozen cell. Earn the whole body.', 'sheltered-branches':'Feeding surface and transport; limited local intake.', 'brine-mat':'Fast intake and an energy crown; little protection.', 'sample-line':'Senses and concealment; a smaller free reserve.'};
 return `<section class="starting-scenarios" aria-label="Choose starting conditions"><h3>Starting conditions</h3><p class="scenario-intro">Begin with the original cell. Compact-body starts are authored alternatives, not progress earned.</p><div class="scenario-grid">${STARTING_SCENARIOS.map(s=>`<label class="scenario-card${s.id===selectedScenario?' selected':''}"><input type="radio" name="starting-scenario" data-starting-scenario="${escape(s.id)}"${s.id===selectedScenario?' checked':''}><span class="scenario-choice-copy"><strong>${escape(s.name)}</strong><span>${escape(pressure[s.id])}</span></span></label>`).join('')}</div><div class="scenario-selected" aria-label="Selected starting conditions"><span class="scenario-stage">${escape(chosen.stage)}</span>${chosen.initialKg?`<p class="scenario-partition"><strong>${formatMass(chosen.initialKg)} initial biological allocation:</strong> ${formatMass(chosen.organKg)} ${escape(chosen.organ)} + ${formatMass(chosen.patchKg)} colony tissue + ${formatMass(chosen.patchReserveKg)} patch reserve + ${formatMass(chosen.bodyReserveKg)} original-body reserve.</p><p class="scenario-pressure">${escape(chosen.constraint)}</p>`:''}<details class="scenario-background"><summary>About this start</summary><p>${escape(chosen.description)}</p>${chosen.initialKg?'<p>This is a later starting stage, not progress earned in this life. Its habitat is fixed; it grants no scouting, language or unseen human knowledge.</p>':'<p>The original microscopic opening and its four birthplaces are unchanged.</p>'}</details></div>${selectedScenario==='glacier'?originPicker(selectedOrigin,{escape,num}):''}</section>`;
}

function createSelectedLife(){colonyNetworkLayers={};colonyCommandSelection=null;colonyPlanResults=null;colonyPlanPreview=null;colonyDoctrinePreview=null;advanceUntilPreview=null;return selectedScenario==='glacier'?createGame(selectedOrigin):createGame(selectedOrigin,{scenarioId:selectedScenario});}

function renderModal() {
  const key=choosingOrigin?'origin-choice':recovery?`recovery-${resetConfirm}`:settings?`settings-${resetConfirm}`:help?`help-${tutorialId||'manual'}`:state.event?`event-${state.event.id}`:state.ending?`ending-${state.ending.kind}`:state.lifeStory?.pending?`life-story-${state.lifeStory.pending.id||state.lifeStory.pending.sceneId||'moment'}`:currentView?.livingEarthStory?.pending?`living-earth-story-${currentView.livingEarthStory.pending.id}`:currentView?.earthPressureStory?.pending?`earth-pressure-story-${currentView.earthPressureStory.pending.id}`:'';
  if(key)releaseCommandReceiptPaint();
  const receiptSlot=document.getElementById('native-command-receipt-slot');if(receiptSlot){receiptSlot.hidden=!!key;receiptSlot.inert=!!key;}
  if(key===modalKey)return;
  modalKey=key;
  if(!key){modalRoot.innerHTML='';modalFocus.sync(null);return;}
  let content;
  if(choosingOrigin)content=`<div class="origin-scroll"><div class="origin-scene"><canvas data-origin-scene role="img" aria-label="A single frozen cell"></canvas></div><div class="eyebrow">Antarctica, 2040</div><h2>Something in the ice is about to wake.</h2><p class="origin-line">You are one cell. You are very old. You are hungry.</p><details class="origin-elsewhere"${originOptionsOpen?' open':''}><summary>Begin somewhere else, or as something further along</summary>${startingScenarioPicker()}</details></div><div class="origin-footer"><button class="small-button" data-ui="begin-life">Begin this life ${icon('arrow',16)}</button></div>`;
  else if(recovery)content=`<div class="eyebrow">Your original memory is safe</div><h2>This life needs attention.</h2><p>This saved life could not be restored. Its original contents remain unchanged in this browser. Time and automatic saving are paused.</p><p class="recovery-error">${escape(recovery.error)}</p><div class="settings-buttons" style="margin-top:22px"><button class="small-button" data-ui="export-original">Export original memory</button><button class="small-button secondary" data-ui="show-save">Show / copy original</button><button class="small-button secondary" data-ui="github-save">Save original to GitHub</button><button class="small-button secondary" data-ui="import">Import another memory</button></div><div class="settings-group">${resetConfirm?`${startingScenarioPicker()}<p>Starting a new life will replace the original memory in this browser. Export the original first if you want to keep it.</p><div class="settings-buttons" style="margin-top:14px"><button class="small-button danger" data-ui="recovery-reset-confirm">Replace it with a new life</button><button class="small-button secondary" data-ui="recovery-reset-cancel">Keep the original</button></div>`:`<button class="small-button secondary" data-ui="recovery-new">Start a new life</button>`}</div>`;
  else if(settings)content=settingsMarkup();
  else if(help)content=openingLessonMarkup(state,tutorialId||((state.campaign?.act||1)>=2?'campaign-help':!microbialOriginAdult(state)?'awakening':state.flags?.encounter?'first-contact':state.organs?.senses?'first-senses':'first-organs'));
  else if(state.event){const e=currentView?.currentEvent?.id===state.event.id?currentView.currentEvent:currentView?.story?.pending?.id===state.event.id?currentView.story.pending:state.event;content=`<div class="eyebrow">${escape(e.eyebrow||'A sensation becomes a thought')}</div><div class="modal-symbol">${icon('senses',38)}</div><h2>${escape(e.title)}</h2><p>${escape(e.body)}</p>${e.evidence?`<details data-key="story-evidence"><summary>Historical record</summary><p>${escape(e.evidence)}</p></details>`:''}${e.id==='identity_name'?identityNamingForm(currentView.identity,{escape},{event:true}):''}${eventChoiceControls(e)}${storyDecisionControls(currentView,{escape})}<div class="modal-footnote">TIME IS SUSPENDED. THIS MOMENT IS YOURS.</div>`;}
  else if(state.lifeStory?.pending&&!state.ending){content=(state.lifeStory.pending.threadId==='body-recovery'?'':deprecatedPendingNotice())+lifeStoryMoment(state,currentView,{escape,num,icon,actionButton});}
  else if(currentView?.livingEarthStory?.pending&&!state.ending){content=deprecatedPendingNotice()+livingEarthStoryMoment(state,currentView,{escape,num,icon,actionButton});}
  else if(currentView?.earthPressureStory?.pending&&!state.ending){content=deprecatedPendingNotice()+earthPressureStoryMoment(state,currentView);}
  else {const e=state.ending;content=`<div class="eyebrow">${e.kind==='extinction'?'A life remembered':e.kind==='planetary-organism'?'A world made into a body':e.kind==='planetary-devouring'?'The invasion continues':'A future, chosen'}</div><div class="modal-symbol">${icon('seed',42)}</div><h2>${escape(e.title)}</h2><p>${escape(endingBody(state))}</p>${planetaryEndingAccount(state)}<button type="button" class="small-button secondary" data-open-world-journal>Read the world news archive</button><details class="ending-ledger" data-key="ending-ledger"><summary>The full account of this life</summary><p>${escape(endingLedger(state))}</p></details>${endingAftermathPanels(state,currentView)}${['planetary-devouring','planetary-organism'].includes(e.kind)?'':`<div class="ending-stats"><span>${time(state.elapsed)} lived</span><span>${state.sites.filter(s=>s.owned).length} roots</span><span>${formatMass(state.totalGathered)} gathered</span></div>`}<p>${e.kind==='extinction'?'The body is gone. Its history remains yours to preserve.':e.kind==='planetary-organism'?'The planet itself lives. Its first outward hunt is history; its next prey is not yet chosen.':e.kind==='planetary-devouring'?'The first invasion wave has departed. The retained Earth body and its finite supply remain.':'This life has reached its chosen end. Somewhere beyond this sky, something remembers planting you.'}</p><div class="choices"><button class="choice" data-ui="export"><strong>Preserve this life ${icon('save',14)}</strong><span>Export this life and its history.</span></button><button class="choice" data-ui="settings"><strong>Begin another life ${icon('arrow',14)}</strong><span>Keep a memory, then discover another way to become.</span></button></div>`;}
  modalRoot.innerHTML=`<div class="modal-backdrop"><section class="modal${choosingOrigin?' origin-modal':resetConfirm?' origin-reset-modal':''}" role="dialog" aria-modal="true" aria-label="${choosingOrigin?'Choose a birthplace':recovery?'Memory recovery':settings?'Settings':help?'How to play':escape(state.event?.title||state.ending?.title||currentView?.lifeStory?.pending?.title||currentView?.livingEarthStory?.pending?.title||currentView?.earthPressureStory?.pending?.title||'A new thought')}">${content}</section></div>`;
  preferenceControls.refresh();modalFocus.sync(modalRoot.querySelector('.modal'),{onClose:settings||help?closeModal:undefined});
}
async function toggleSound(event){const enabled=!preferences.get().sound;preferences.set({sound:enabled});if(enabled)await feedback.unlock(event);modalKey='';render();}
function updateFeedback(view,paused=state.paused){
 const aggregate=tab==='planet'||tab==='map'&&earthInspect;
 const planetary=tab==='operations'&&view.planetaryInvasion?.active;
 const selectedFeedback=planetary?planetaryFeedbackContext(view.planetaryInvasion,invasionSelection,paused):{environment:aggregate?null:selectedEnvironment(view,paused),connected:aggregate?null:view.siteRates?.[state.selectedSite]?.connected};
 biologicalCueTracker??=createBiologicalCueTracker(state);
 for(const cue of biologicalCueTracker.update(state,selectedFeedback.environment,{connected:selectedFeedback.connected}))feedback.cue(cue.kind,{id:cue.id,message:cue.message});
 if(view.presentation?.partial){feedback.setWorld({act:state.campaign.act,paused:paused});}
 const living=presentationSites(state,view).filter(site=>site.owned&&(!view.presentation||site.information?.current&&site.information.status==='direct')&&!siteGovernance(site)?.authorityReason&&(view.siteRates?.[site.id]?.maintenanceFactor||0)>=.999);
 feedback.setWorld({environment:planetary?selectedFeedback.sound:environmentSoundContext(selectedFeedback.environment,{growthRate:state.projects.filter(p=>p.siteId===state.selectedSite).reduce((n,p)=>n+(view.projectRates?.[p.id]?.rate||0),0),transferRate:(view.transfers||[]).filter(t=>t.from===state.selectedSite||t.to===state.selectedSite).reduce((n,t)=>n+(t.rate||0),0),strain:view.siteRates?.[state.selectedSite]?.deficitFraction||0}),act:state.campaign.act,maintenanceStrain:Math.max(0,Math.min(1,presentationSites(state,view).filter(x=>x.owned&&(!view.presentation||x.information?.current&&x.information.status==='direct')).reduce((n,x)=>n+(view.siteRates[x.id]?.maintenanceDeficit||0),0)/Math.max(1,presentationSites(state,view).filter(x=>x.owned&&(!view.presentation||x.information?.current&&x.information.status==='direct')).reduce((n,x)=>n+(view.siteRates[x.id]?.maintenance||0),0)))),paused:paused||!!state.event||!!state.lifeStory?.pending||!!state.ending||settings||help||recovery||choosingOrigin,cores:living.filter(x=>x.core).length,hearts:living.reduce((n,x)=>n+(x.organs.heart||0),0),transferRate:view.presentation?.partial?0:view.transferRate||0,industrialRate:living.reduce((n,x)=>n+(view.siteRates[x.id]?.refineryRate||0),0),daughters:(view.presentation?[]:view.governance?.daughters||[]).filter(d=>d.controls).map(d=>({id:d.id,mandate:d.mandate,status:d.status})),stellarHearts:living.reduce((n,x)=>n+(x.organs.stellar_heart||0),0),offworldHomes:living.filter(x=>x.act===5&&(x.organs.heart||x.organs.stellar_heart)).length,arkInTransit:!view.presentation?.partial&&!!state.late?.ark?.voyage});
 if(feedbackAct!==null&&state.campaign.act>feedbackAct)feedback.cue('transition',{id:`life-rhythm-act-${state.campaign.act}`});feedbackAct=state.campaign.act;
 const next=state.event?.id||state.lifeStory?.pending?.id||state.lifeStory?.pending?.sceneId||null;if(next&&next!==feedbackEvent)feedback.cue('decision',{id:`event:${next}:${state.elapsed}`,message:state.event?.title||view.lifeStory?.pending?.title||'A moment needs you'});feedbackEvent=next;
 if(feedbackLogId>state.serial)feedbackLogId=0;const fresh=presentationLogs(state,view).filter(x=>x.id>feedbackLogId),entry=fresh.findLast(x=>x.tone==='warning')||fresh.findLast(x=>/complete|ratified|qualified/i.test(x.text));if(entry)feedback.cue(entry.tone==='warning'?'warning':'completion',{id:`log:${entry.id}`,message:entry.text});feedbackLogId=presentationLogs(state,view).at(-1)?.id||0;
}
// Keep the existing Settings/recovery dialog and its paused state intact while
// a read-only snapshot is shown. The same focus manager owns the nested tool.
function openSaveTool(open) {
  const opener=document.activeElement;
  modalFocus.sync(null,{restoreFocus:false});
  const restore=()=>modalFocus.sync(modalRoot.querySelector('.modal'),{onClose:settings||help?closeModal:undefined,initialFocus:opener});
  try {
    const dialog=open();
    modalFocus.sync(dialog,{onClose:()=>dialog.close()});
    dialog.addEventListener('close',restore,{once:true});
  } catch(error) {restore();toast(error?.message||'This memory could not be prepared. Your current life is unchanged.');}
}
function memoryTransferSnapshot(){
  return recovery?{saveText:recovery.raw,filename:'the-long-hunger-original-memory.json',original:true}:{saveText:JSON.stringify(state,null,2),filename:`the-long-hunger-${Math.floor(state.elapsed)}.json`};
}
function exportSave() {
  if(recovery){exportOriginal();return;}
  const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=url;anchor.download=`the-long-hunger-${Math.floor(state.elapsed)}.json`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Download requested. If no file appears, use Show / copy save in Settings.');
}
function exportOriginal(){
  if(!recovery)return;
  const blob=new Blob([recovery.raw],{type:'application/json'}),url=URL.createObjectURL(blob),anchor=document.createElement('a');
  anchor.href=url;anchor.download='the-long-hunger-original-memory.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Original download requested. If no file appears, use Show / copy original.');
}
// Already-collapsed planner, history and quote disclosures defer body markup. Keep
// their open state across keyed workspace replacements; choices stay native.
document.addEventListener('toggle',event=>{
 const node=event.target;invasionDraftStore.rememberDetail(node,state);const key=node?.dataset?.lazyDisclosure||(/^(invasion-(plans|substrate)-|paid-forecast-page-)/.test(node?.dataset?.key||'')?node.dataset.key:null);
 if(!key||!node.isConnected||expandedDisclosures.has(key)===node.open)return;
 if(node.open){const group=node.getAttribute('name');if(group)for(const peer of document.querySelectorAll('details[name]'))if(peer!==node&&peer.getAttribute('name')===group&&peer.dataset.key)expandedDisclosures.delete(peer.dataset.key);expandedDisclosures.add(key);}else expandedDisclosures.delete(key);
 render();
},true);
document.addEventListener('click',event=>{
  const target=event.target.closest('button,[data-local-organ],[data-invasion-select],[data-campaign-inspect][role="button"],[data-site][role="button"],[data-ui][role="button"]');if(!target)return;
  if(target.dataset.ui==='report-retry'){retryProjection();return;}
  if(target.hasAttribute('data-dismiss-command-receipt')){releaseCommandReceiptPaint();document.getElementById('native-command-receipt-slot')?.remove();commandReceiptAuthority=null;return;}
  if(target.dataset.colonyGuidance){const id=target.dataset.colonyGuidance,siteId=target.dataset.guideSite;command('guidance-acknowledge',{id});if(id==='colony-flow'){tab='body';expandedDisclosures.add('selected-colony-'+siteId);render();afterRender(()=>revealColonyPanel('.colony-fields','button,select,summary'));}else{tab='operations';render();afterRender(()=>revealColonyPanel('.force-coordination','button,select,summary'));}return;}
  if(target.hasAttribute('data-colony-guidance-dismiss')){for(const id of ['colony-flow','staged-orders'])command('guidance-acknowledge',{id});render();return;}
  if(target.dataset.foodAction){try{const payload=JSON.parse(target.dataset.foodPayload),action=target.dataset.foodAction;pauseForColonyReview();foodManagementPreview={action,payload};render();afterRender(()=>{const el=document.querySelector('.food-management-review');el?.scrollIntoView({block:'nearest'});el?.focus();});}catch{toast('This food control has changed. Inspect the current source again.');}return;}
  if(target.hasAttribute('data-food-close')){foodManagementPreview=null;render();return;}
  if(target.hasAttribute('data-food-commit')){if(foodManagementPreview){const {action,payload}=foodManagementPreview,q=quoteFoodManagement(state,action,payload);if(!q.ok){toast(q.reason||q.message);render();return;}const result=command(action,payload);if(result?.ok)foodManagementPreview=null;render();}return;}
  if(target.dataset.invasionPriorities){tab='operations';render();afterRender(()=>revealSectionTarget(document,'shared-attention-priorities'));return;}
  if(target.dataset.continuityOpen){if(target.dataset.continuityKind==='theater')invasionSelection=target.dataset.continuityOpen;invasionPreview=null;tab='operations';render();afterRender(()=>revealSectionTarget(document,'planetary-invasion'));return;}
  if(target.dataset.invasionOpen){let extra=[];try{extra=JSON.parse(target.dataset.workDisclosures||'[]');}catch{}for(const key of regionalWorkDisclosures(target.dataset.invasionOpen,target.dataset.section,extra))expandedDisclosures.add(key);if(!target.dataset.section||target.dataset.section==='invasion-nuclear-response')expandedDisclosures.add('invasion-theater-account');invasionSelection=target.dataset.invasionOpen;invasionPreview=null;earthInspect=false;tab='operations';render();afterRender(()=>{if(!revealRegionalWorkTarget(document,target.dataset.section||'invasion-nuclear-response'))toast('This work has changed. Open its current report before choosing another order.');});return;}
  if(target.dataset.invasionPrepare){try{const formId=target.dataset.invasionPrepare,values=JSON.parse(target.dataset.invasionValues||'{}');invasionSelection=target.dataset.invasionTheaterId;invasionPreview=null;expandedDisclosures.add(`manual-front-${invasionSelection}`);if(/^(priority-|recycle-|withdraw-)/.test(formId))expandedDisclosures.add('invasion-theater-account');if(formId.startsWith('substrate-'))expandedDisclosures.add('invasion-substrate-'+invasionSelection);if(formId.startsWith('operational-'))expandedDisclosures.add(`bounded-operations-${invasionSelection}`);tab='operations';render();afterRender(()=>{if(!planetaryInvasionPrepareExistingForm(document,formId,values))toast('These controls have changed. Inspect the current front and review a fresh order.');else for(const form of document.querySelectorAll('[data-invasion-form-id]'))if(form.dataset.invasionFormId===formId)for(const field of form.querySelectorAll('[data-invasion-field]'))invasionDraftStore.remember(field,state);});}catch{toast('This allocation could not be opened. No commitment was made.');}return;}
  if(target.dataset.invasionSelect){invasionSelection=target.dataset.invasionSelect;invasionPreview=null;render();return;}
  if(target.dataset.invasionDismiss){invasionPreview=null;render();return;}
  if(target.hasAttribute('data-force-formation-review')){try{const draft=forceFormationPayload(target);if(!draft)throw Error('Missing actual formation');pauseForColonyReview();forceSequencePreview={siteId:state.selectedSite,...draft};render();afterRender(()=>document.querySelector('.force-sequence-review')?.focus());}catch{toast('These formation choices could not be reviewed. No order changed.');}return;}
  if(target.hasAttribute('data-coordination-review')){try{const payload=forceSequenceFormPayload(target);if(!payload)throw Error('Missing stages');pauseForColonyReview();forceSequencePreview={siteId:state.selectedSite,action:'force-sequence-start',payload};render();afterRender(()=>document.querySelector('.force-sequence-review')?.focus());}catch{toast('These stage amounts could not be reviewed. No order was issued.');}return;}
  if(target.hasAttribute('data-window-review')||target.hasAttribute('data-window-commit')||target.hasAttribute('data-window-cancel')){
    if(target.hasAttribute('data-window-cancel')){routeWindowPreview=null;render();return;}
    try{const commit=target.hasAttribute('data-window-commit'),draft=JSON.parse(target.getAttribute(commit?'data-window-commit':'data-window-review'));if(draft.action!=='planetary-window-policy')return;pauseForColonyReview();const q=quotePlanetaryRouteWindow(state,draft.action,draft.payload);if(commit){if(!routeWindowPreview||JSON.stringify(routeWindowPreview.payload)!==JSON.stringify(draft.payload)||!q?.ok){toast(q?.reason||'Review the current departure condition first.');return;}command(draft.action,draft.payload);routeWindowPreview=null;render();}else{routeWindowPreview={...draft,quote:q};expandedDisclosures.add('passage-windows');render();afterRender(()=>document.querySelector('.passage-window-review')?.focus());}}catch{toast('This departure condition could not be reviewed. No order changed.');}return;
  }
  if(target.dataset.invasionReview||target.dataset.invasionMaximum){try{const draft=planetaryInvasionFormPayload(target);if(!draft)throw Error('Missing order');const maximumField=target.dataset.invasionMaximum;invasionPreview={...reviewInvasionAmount(draft,(action,payload)=>quotePlanetaryInvasion(state,action,payload),maximumField),at:state.elapsed};if(invasionPreview.maximumField){const field=target.closest('[data-invasion-form]').querySelector(`[data-invasion-field="${invasionPreview.maximumField}"]`);if(field){field.value=String(invasionPreview.payload[invasionPreview.maximumField]);invasionDraftStore.remember(field,state);}}invasionPreview.formSignature=invasionFormSignature(target.closest('[data-invasion-form]'));render();afterRender(()=>{const preview=document.querySelector('.invasion-preview');preview?.scrollIntoView({behavior:'instant',block:'start'});preview?.focus({preventScroll:true});});}catch{toast('This planetary order could not be quoted. No commitment was made.');}return;}
  if(target.dataset.bodyTool){bodyWorkspaceSelection().tool=target.dataset.bodyTool;render();afterRender(()=>{revealSectionTarget(document,'body-workspace-content');(document.querySelector('#body-workspace-content button:not([disabled]), #body-workspace-content select:not([disabled])')||document.getElementById('body-workspace-content'))?.focus({preventScroll:true});});return;}
  if(target.dataset.campaignInspect){campaignInspectionId=target.dataset.campaignInspect;tab='operations';revealRequestedRegionalOperations(target);render();return;}
  if(target.dataset.communityInspect){communityInspectionId=target.dataset.communityInspect;render();return;}
  if(target.dataset.localInspect){localInspectionId=target.dataset.localInspect;localOrganInspectionId=null;render();return;}
  if(target.dataset.localOrgan){event.preventDefault();localOrganInspectionId=target.dataset.localOrgan;render();afterRender(()=>{const inspector=document.getElementById('local-organ-context');if(inspector){inspector.tabIndex=-1;inspector.scrollIntoView({behavior:'instant',block:'start'});inspector.focus({preventScroll:true});}});return;}
  if(target.dataset.conflictPreviewDismiss){conflictPreview=null;render();return;}
  if(target.dataset.conflictPreview){try{const draft=parseConflictPreview(target);if(!draft)throw new Error('Invalid objective');conflictDraft[draft.kind]=draft.payload;conflictPreview={...draft,result:livingConflictNativeQuote(state,draft.kind,draft.payload),time:state.elapsed};render();afterRender(()=>document.querySelector('.conflict-native-preview')?.focus());}catch{toast('This objective preview is unavailable.');}return;}
  if(target.dataset.planetaryPreviewDismiss){planetaryChangePreview=null;render();return;}
  if(target.dataset.planetaryPreview){try{const draft=parsePlanetaryPreview(target);if(!draft)throw new Error('Invalid preview');planetaryChangePreview={...draft,result:quotePlanetaryDevelopment(state,draft.action,draft.payload),time:state.elapsed};render();}catch{toast('This development preview is unavailable.');}return;}
  if(target.dataset.mindDismiss){mindChangePreview=null;render();return;}
  if(target.dataset.mindPreview){try{const action=target.dataset.mindPreview,payload=JSON.parse(target.dataset.reviewPayload||'{}');mindChangePreview={action,payload,result:quoteMindContinuity(state,action,payload)};render();afterRender(()=>revealSectionTarget(document,'mind-change-preview'));}catch{toast('This continuity preview is unavailable.');}return;}
  if(target.dataset.bodyPreviewDismiss){bodyChangePreview=null;render();return;}
  if(target.dataset.bodyReview||target.dataset.instinctReview){
    try{
      const action=target.dataset.instinctReview?'body-instinct':target.dataset.bodyReview;
      let payload=JSON.parse(target.dataset.reviewPayload||'{}');
      if(target.dataset.instinctReview){
        const form=target.closest('.body-instinct-form'),draft=instinctDrafts[state.selectedSite]||{};
        payload={siteId:form.dataset.instinctSite,kind:'care',organId:null,enabled:true,allowanceMode:'once',windowSeconds:0,reserve:100,budget:30,maxRuns:1,sleepBelow:10,wakeAbove:100,...draft};
        for(const input of form.querySelectorAll('[data-instinct-field]'))payload[input.dataset.instinctField]=['kind','organId','allowanceMode'].includes(input.dataset.instinctField)?input.value:Number(input.value);
        if(payload.kind==='care')payload.organId=null;
        if(payload.allowanceMode==='once')payload.windowSeconds=0;
      }
      const result=quoteDistributedBody(state,action,payload);
      bodyChangePreview={action,payload,result,time:state.elapsed};render();
      document.getElementById(`body-preview-${payload.siteId}-${action==='body-instinct'?'arrangement':payload.organId||'arrangement'}`)?.focus({preventScroll:false});
    }catch{toast('This body preview is unavailable. No change was made.');}
    return;
  }
  if(target.dataset.planetPanel){planetPanel=target.dataset.planetPanel;render();afterRender(()=>document.querySelector(`[data-planet-panel="${planetPanel}"]`)?.focus({preventScroll:true}));return;}
  if(target.dataset.bodyInspection){bodyInspection=target.dataset.bodyInspection;render();afterRender(()=>document.getElementById(`body-inspection-${bodyInspection}`)?.focus({preventScroll:true}));return;}
  if(target.dataset.deprecatedView){if(state.deprecatedPathsEnabled===true){deprecatedView=target.dataset.deprecatedView;tab='lesser';render();}return;}
  if(target.hasAttribute('data-campaign-overview-all')){campaignOverviewSelection={...campaignOverviewSelection,showAll:!campaignOverviewSelection.showAll};render();return;}
  if(target.dataset.campaignOverviewRegion){const id=target.dataset.campaignOverviewRegion;if(!currentView?.campaignRegionalCommand?.nodes.some(n=>n.id===id))return;invasionSelection=id;invasionPreview=null;tab='operations';expandedDisclosures.add('manual-front-'+id);expandedDisclosures.add('invasion-theater-account');render();afterRender(()=>revealSectionTarget(document,'invasion-body-status-'+id));return;}
  if(target.dataset.campaignOverviewOpen){const id=target.dataset.campaignOverviewOpen,destination=target.dataset.campaignOverviewDestination;if(!currentView?.presentation?.mapSites?.some(t=>t.id===id&&t.owned&&t.information?.current))return;state.selectedSite=id;tab='body';expandedDisclosures.add(destination);navigateBodyWorkspace({section:'body-shape'});render();afterRender(()=>{const el=document.querySelector(`[data-lazy-disclosure="${destination}"]`)||document.getElementById(destination);if(el){for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;el.scrollIntoView({block:'nearest'});const control=el.querySelector('button,select,summary');control?.focus({preventScroll:true});}});return;}
  if(target.dataset.scrollTarget){const section=target.dataset.scrollTarget;if(['body-shape','opening-organ-choices','opening-feeding-strategy'].includes(section)){navigateBodyWorkspace({section});render();afterRender(()=>revealSectionTarget(document,section));}else{openLivingWorldSection(document,section);revealSectionTarget(document,section);}return;}
  if(target.dataset.patternComplete){const id=target.dataset.patternComplete;if(!state.discoveries.includes(id))return;tab='discoveries';expandedDisclosures.add('known-patterns');completedPatterns=completedPatterns.filter(x=>x!==id);render();afterRender(()=>{const card=document.querySelector(`[data-key="discovery-${CSS.escape(id)}"]`);if(card){card.tabIndex=-1;card.scrollIntoView({behavior:'instant',block:'start'});card.focus({preventScroll:true});}});return;}
  if(target.dataset.chronicleVessel){const vessel=receivedLateView(currentView).fleet?.vessels?.find(v=>v.id===target.dataset.chronicleVessel&&v.controllerId==='player');if(!vessel)return;const result=command('fleet-select',{vesselId:vessel.id});if(result?.ok){tab='horizons';expandedDisclosures.delete('fleet-switch');render();afterRender(()=>{const selected=document.querySelector('[data-key="fleet-current-command"]');if(selected){selected.tabIndex=-1;selected.scrollIntoView({behavior:'instant',block:'start'});selected.focus({preventScroll:true});}});}return;}
  if(target.dataset.tab){if(target.dataset.section==='feeding-policy')expandedDisclosures.add('feeding-policy-details');if(target.dataset.section==='diplomacy-access')expandedDisclosures.add('diplomacy-access-details');if(target.dataset.section==='continental-fronts')expandedDisclosures.add('continental-fronts-details');newNavigation=newNavigation.filter(n=>n.id!==target.dataset.tab);if(target.dataset.section==='operation-passage-conditions')expandedDisclosures.add('passage-windows');if(target.dataset.section==='patterns-known')expandedDisclosures.add('known-patterns');if(target.dataset.section==='invasion-command-route')expandedDisclosures.add('selected-front-reference');if(target.dataset.section==='primary-narrative')expandedDisclosures.add('chronicle-narrative');const navigation={key:target.dataset.planKey,section:target.dataset.section};if(target.dataset.planKey){planningSelection=target.dataset.planKey;if(target.dataset.planKey.startsWith('research:')&&state.discoveries.includes(target.dataset.planKey.slice(9)))expandedDisclosures.add('known-patterns');}earthInspect=false;if(target.dataset.inspectSite)state.selectedSite=target.dataset.inspectSite;if(target.dataset.operationSite){state.selectedSite=target.dataset.operationSite;operationDraft.siteId=target.dataset.operationSite;operationDraft.kind=target.dataset.operationKind||'secure';operationDraft.groupIds=[];}tab=requestedGameTab(target.dataset.tab,navigation.section,!!target.closest('.navigation'));if(tab==='body'){if(!selectedSite()?.owned){state.selectedSite=state.sites.find(t=>t.owned&&!localAuthorityReason(t))?.id||state.sites.find(t=>t.owned)?.id||state.selectedSite;}navigateBodyWorkspace(navigation);}if(tab==='planet'&&target.dataset.regionId)planetarySelection=planetSelection(planetarySelection,'region',target.dataset.regionId,currentView);if(tab==='map')mapMode=locationMap(selectedSite());if(tab==='operations'){revealRequestedRegionalOperations(target,navigation);if(!selectedSite().owned&&!currentView?.coexistenceOccupation?.sites?.some(row=>(row.siteId||row.id)===state.selectedSite&&row.current===true)&&!currentView?.contestedStrategy?.sites?.some(row=>(row.siteId||row.id)===state.selectedSite&&row.current===true)&&!(state.late?.ark?.built&&!state.late.ark.voyage&&state.late.ark.location===state.selectedSite))state.selectedSite=state.sites.find(s=>s.owned)?.id||state.selectedSite;if(!operationDraft.siteId)operationDraft.siteId=state.selectedSite;}if(projectionPaintable())afterControlPaint({refresh:true,navigation:true});render();afterRender(()=>{openLivingWorldSection(document,navigation.section);if(!(navigation.key?revealPlanningTarget(document,navigation):revealSectionTarget(document,navigation.section)))window.scrollTo({top:0,behavior:'instant'});});return;}
  if(target.dataset.site&&!target.dataset.action){const section=target.closest('#life-world-incorporation')?'life-world-incorporation':null;earthInspect=false;state.selectedSite=target.dataset.site;render();if(section)afterRender(()=>revealSectionTarget(document,section));return;}
  const action=target.dataset.action;
  if(action){
    // The creature's own choices carry their whole command; no handler below may reinterpret it.
    if(target.closest('.living-choice')){try{command(action,JSON.parse(target.dataset.lifePayload||'{}'));}catch{toast('That choice could not be read. Nothing changed.');}return;}
    if(action.startsWith('planetary-')&&target.closest('.invasion-preview')){
      let payload;try{payload=JSON.parse(target.dataset.lifePayload||'{}');}catch{return;}
      if(!invasionReviewMatches(invasionPreview,app,action,payload)){invasionPreview=null;document.querySelectorAll('.invasion-preview').forEach(node=>node.remove());toast('The order values changed. Review the current source and amounts again.');return;}
    }
    if(action==='group-split'){const input=target.closest('[data-group-split]')?.querySelector('input[name="split-count"]');if(!input||!input.reportValidity())return;command('group-split',{groupId:target.dataset.group,count:Number(input.value)});return;}
    if(target.dataset.regionalPayload){try{const r=command(action,JSON.parse(target.dataset.regionalPayload));if(action.startsWith('force-')&&r?.ok){forceSequencePreview=null;render();}}catch{toast('This transport order is unavailable.');}return;}
    if(action==='community-hunt-raid-review'){const p=JSON.parse(target.dataset.lifePayload||'{}');if(p.sourceId&&state.sites.some(t=>t.id===p.sourceId&&t.owned))state.selectedSite=p.sourceId;tab='life';render();const form=document.querySelector(`[data-swarm-raid="${CSS.escape(p.sourceId||'')}"]`);if(form){form.closest('details').open=true;if(p.siteId)form.elements.target.value=p.siteId;form.scrollIntoView({block:'center'});}else{toast('Open Raiding and digestion in Human front. First build eligible formations and choose a feeding strategy; the campaign plan lists the actual prerequisites.');}return;}
    if(action==='swarm-raid-review'){const form=target.closest('[data-swarm-raid]');if(!form)return;const p={sourceId:form.dataset.swarmRaid,siteId:form.elements.target.value,groupIds:[...form.querySelectorAll('input[name=group]:checked')].map(x=>x.value),count:Number(form.elements.count.value),support:Number(form.elements.support.value),withdrawAt:Number(form.elements.withdrawAt.value),processingMode:form.elements.processingMode.value,...(form.elements.batchId?.value?{batchId:form.elements.batchId.value}:{})};const q=quoteSwarmRaid(state,p);if(!q.ok){toast(q.reason||q.message);return;}if(window.confirm(`${q.combat?`Current selected strength ${num(q.combat.attack)} versus ${q.combat.oppositionIsEstimate?'estimated':'observed'} opposition ${q.combat.opposition===null?'unknown':num(q.combat.opposition)}. Carried supply lasts about ${q.combat.supplySeconds===null?'unknown':num(q.combat.supplySeconds)} game seconds; automatic withdrawal at ${num(q.combat.withdrawAt*100)}% initial strength. ${q.combat.warning}\n`:''}Commit these actual formations and ${p.support} kg field supply to raid up to ${p.count} living people? Transport capacity is ${q.capacity}. ${p.batchId?`Regional provisions cost another ${q.fleetQuote.cost} kg from the regional bank; the existing paid hulls remain committed through two-way loading and return.`:''} ${p.processingMode==='field'?`A carried processor costs ${q.kitCost} kg separately, consumes fuel and remains exposed at the target. Its output must return physically.`:`Captives must return alive, then a separate paid anatomy-processing order is needed.`} ${q.economics?`If all are consumed and delivered: ${q.economics.grossYield} kg gross output, less ${q.economics.processingCost} kg ${p.processingMode==='field'?'digestion fuel':'base processing cost'}. Travel, formation upkeep, regional industrial processing and losses cost more. Mobile kit capital is recoverable anatomy, not profit.`:''} ${q.supplyWarning||''} Fighting can fail, escorts and cargo can be lost, and humans can attempt rescue. Capturing people gives no immediate biomass.`))command('swarm-raid-start',p);return;}
    if(action==='swarm-raid-review-process'){const p=JSON.parse(target.dataset.lifePayload||'{}'),q=quoteSwarmRaidProcessing(state,p);if(!q.ok){toast(q.reason||q.message);return;}if(window.confirm(`Process ${q.count} living captives at ${q.siteId}? This costs ${q.cost} kg and ${q.regional?`${q.workKg} kg industrial work (about ${q.estimatedSeconds==null?'unavailable':Math.ceil(q.estimatedSeconds)} seconds at current full capacity)`:`${q.duration} allocated work seconds`}, ${q.energy} energy and ${q.attention} attention. Completed processing kills those people irreversibly; biomass is credited only when the work actually completes.`))command('swarm-raid-process',p);return;}
    if(action==='feeding-front-review'){const form=target.closest('[data-feeding-front]');if(!form)return;const p={siteId:form.dataset.feedingFront,plan:form.elements.plan.value,receiverId:form.elements.receiver.value,organId:form.elements.organ.value};const q=quoteFeedingFront(state,p);if(!q.ok){toast(q.reason||q.message);return;}if(window.confirm(`Commission this ${p.plan} front? Source processing costs ${q.sourceCost} kg now${q.sourceWork?`, with ${q.sourceWork} allocated work, ${q.sourceEnergy} energy and ${q.sourceAttention} attention`:``}. Later growth may cost up to ${q.maxCost} kg: maximum source plus growth capital ${q.maximumCapital} kg. ${q.costExplanation} Consumed or destroyed sources cannot be restored by cancelling the plan; delivery is not credited until it actually occurs.`))command('feeding-front-start',{...p,maxCost:q.maxCost,confirm:true});return;}
    if(action==='living-body-review-molt'){const form=target.closest('[data-living-molt]');if(!form)return;const p={siteId:form.dataset.livingMolt,fromOrganId:form.elements.sourceOrgan.value,organId:form.elements.targetOrgan.value};const q=quoteLivingBodyMolt(state,p);if(!q.ok){toast(q.reason||q.message);return;}if(window.confirm(`Commit ${q.cost} kg and ${q.duration} work to this replacement? ${q.interruption} stops operating immediately, while its original tissue still needs upkeep. Existing civilian services and defense may fail until replacement completes.`))command('living-body-molt',{...p,confirm:true});return;}
    if(['predatory-finale-start','predatory-finale-relink'].includes(action)){const payload=JSON.parse(target.dataset.lifePayload||'{}'),ids=[...target.closest('.predatory-finale').querySelectorAll('[data-finale-anchor]')].map(x=>x.value);command(action,{...payload,anchorIds:ids});return;}
    if(action==='local-habitat'){command(action,{kind:target.dataset.kind,id:target.dataset.id});return;}
    if(action==='colonize'){
      let payload={};try{payload=JSON.parse(target.dataset.lifePayload||'{}');}catch{}
      const siteId=payload.siteId||target.dataset.site||state.selectedSite,q=quoteSiteOrder(state,'colonize',siteId);if(!q.ok){toast(q.reason);return;}
      if(window.confirm(`Establish a root at ${q.targetName}?\nCommit ${formatMass(q.cost)} from ${q.payerName}; ${q.duration} supplied game seconds of work. ${q.marineCargo?'Previously paid founding cargo will be used at completion.':'The root will still need food and operating power.'}\nCancel spends nothing.`))command('colonize',{siteId});return;
    }
    if(action.startsWith('life-')||action.startsWith('story-')||target.dataset.lifePayload){try{const payload={...JSON.parse(target.dataset.lifePayload||'{}'),...(target.dataset.id?{id:target.dataset.id}:{})};if(action==='wait-project'){const chosen=knownWaitTargets().find(p=>p.ref===payload.id);if(chosen){waitingNotice='';waitingFor={id:chosen.ref,name:chosen.name};boundedClockIntent.hold(state);state.paused=true;realtimeClock.reset();render();}else toast('This work is no longer active.');}else {if(target.dataset.pressureConfirm){if(!window.confirm(target.dataset.pressureConfirm))return;payload.confirm=true;}command(action,payload);}}catch{toast('These life controls could not be read.');}return;}
    if(action.startsWith('federation-')){try{command(action,JSON.parse(target.dataset.federationPayload||'{}'));}catch{toast('These proposal controls could not be read.');}return;}
    if(action.startsWith('strategic-')){try{const payload=JSON.parse(target.dataset.strategicPayload||'{}');command(action,{...payload,id:target.dataset.id});}catch{toast('These operation controls could not be read.');}return;}
    if(action==='production-add'){command(action,{siteId:target.dataset.site||productionDraft.siteId,formId:target.dataset.form||productionDraft.formId,desired:productionDraft.desired,reserve:productionDraft.reserve});return;}
    if(action==='dominion-terms'){const siteId=target.dataset.site;command(action,{siteId,terms:displayedDominionTerms(siteId)});return;}
    if(['dominion-appropriate','dominion-consume'].includes(action)){
      const warning=action==='dominion-consume'?'Permanently consume this finite ground and destroy its remaining population and industry? Cancellation cannot undo processed ground.':'Break civic consent and appropriate this territory using your supplied garrison? Other agreements and relations may be lost.';
      if(window.confirm(warning))command(action,{siteId:target.dataset.site,confirm:true});return;
    }
    if(action==='reabsorb'){
      const site=state.sites.find(t=>t.id===(target.dataset.site||state.selectedSite)),o=ORGANS.find(o=>o.id===target.dataset.id),capital=site?.organCosts?.[o?.id]?.at(-1)??o?.cost;
      if(o&&window.confirm(`Reabsorb one ${o.name} at ${site.name}?\n15 supplied game seconds. On completion, this organ is removed and 60% of its recorded capital (${formatMass((capital||0)*.6)}) returns here. Its food, power or other function then stops. Cancel spends nothing.`))command(action,{id:o.id,siteId:site.id});return;
    }
    if(action==='tend'){state.selectedSite=target.dataset.id;tab='body';render();return;}
    if(action==='operation'){const result=command(action,{...operationDraft,sourceId:state.selectedSite,groupIds:[...operationDraft.groupIds]});if(result?.ok){operationDraft.groupIds=[];render();}return;}
    if(action==='fleet-select'){const result=command(action,{vesselId:target.dataset.vesselId});if(result?.ok){const roster=document.querySelector('details[data-key="fleet-switch"]');if(roster)roster.open=false;afterRender(()=>{const selected=document.querySelector('[data-key="fleet-current-command"]');selected?.scrollIntoView({behavior:'instant',block:'start'});selected?.querySelector('button:not([disabled])')?.focus({preventScroll:true});});}return;}
    if(action==='fleet-order'){const row=target.closest('.fleet-route'),fields=Object.fromEntries([...row.querySelectorAll('[data-fleet-field]')].map(x=>[x.dataset.fleetField,['targetId','goal'].includes(x.dataset.fleetField)?x.value:Number(x.value)]));command(action,{...fields,vesselId:target.dataset.vesselId,sourceId:target.dataset.sourceId});return;}
    command(action==='ark-settle'?'settle-passengers':action,{id:target.dataset.id,vesselId:target.dataset.vesselId,vesselIds:target.dataset.vesselIds?.split(','),targetVesselId:target.dataset.targetVesselId,cohortId:target.dataset.cohortId,role:target.dataset.role,kind:target.dataset.kind,daughterId:target.dataset.daughterId,replacementId:target.dataset.replacementId,groupIds:target.dataset.groupIds?.split(',').filter(Boolean),sourceId:target.dataset.sourceId,targetId:target.dataset.targetId,routeId:target.dataset.route,pool:target.dataset.pool,direction:target.dataset.direction,adaptationId:target.dataset.adaptation,groupId:target.dataset.group,organId:target.dataset.organ,cargoId:target.dataset.cargo,siteId:action==='group-move'?target.dataset.destination||groupRoutes[target.dataset.group]:target.dataset.site||target.dataset.siteId,partnerId:target.dataset.partner,purpose:target.dataset.purpose,reserve:target.dataset.reserve!==undefined?Number(target.dataset.reserve):undefined,amount:target.dataset.amount?Number(target.dataset.amount):action==='group-supply'?30:undefined,field:target.dataset.field,value:target.dataset.value?Number(target.dataset.value):undefined,confirm:target.dataset.confirm==='true'});return;
  }
  switch(target.dataset.ui){
    case 'planetary-layer': planetarySelection=planetSelection(planetarySelection,'layer',target.dataset.layer,currentView);render();break;
    case 'planetary-region': planetarySelection=planetSelection(planetarySelection,'region',target.dataset.regionId,currentView);render();break;
    case 'campaign-section':if(CAMPAIGN_SECTIONS.some(([id])=>id===target.dataset.id)){campaignSection=target.dataset.id;render();}break;
    case 'wait-stop':discardNativeWork();waitingFor=null;waitingNotice='';state.paused=true;render();break;
    case 'wait-start':{const chosen=knownWaitTargets().find(p=>p.ref===target.dataset.waitRef);if(chosen){waitingNotice='';waitingFor={id:chosen.ref,name:chosen.name};boundedClockIntent.hold(state);state.paused=true;realtimeClock.reset();render();}}break;
    case 'plan-open':expandedDisclosures.add('goal-disclosure');planningSelection=target.dataset.planKey||planningSelection;render();{afterRender(()=>{const planner=document.getElementById('goal-planner');if(!planner)return;planner.querySelector('details').open=true;planner.scrollIntoView({behavior:'instant',block:'start'});planner.focus({preventScroll:true});});}break;
    case 'begin-life':stopNext();discardNativeWork();waitingFor=null;state=createSelectedLife();biologicalCueTracker=null;campaignMemorySelection={};chronicleSelection={};territoryInspectionGroupId='';knownNavigation=null;newNavigation=[];knownPatterns=null;completedPatterns=[];transportOutcome=null;planningSelection=null;bodyWorkspaceSelections={};localInspectionId=null;localOrganInspectionId=null;campaignSection='crises';choosingOrigin=false;tab='body';mapMode='basin';earthInspect=false;saveGame();render();break;
    case 'export-original':exportOriginal();break;
    case 'recovery-new':resetConfirm=true;renderModal();break;
    case 'recovery-reset-cancel':resetConfirm=false;renderModal();break;
    case 'recovery-reset-confirm':stopNext();discardNativeWork();recovery=null;resetConfirm=false;waitingFor=null;state=createSelectedLife();biologicalCueTracker=null;campaignMemorySelection={};chronicleSelection={};territoryInspectionGroupId='';knownNavigation=null;newNavigation=[];knownPatterns=null;completedPatterns=[];transportOutcome=null;planningSelection=null;bodyWorkspaceSelections={};localInspectionId=null;localOrganInspectionId=null;campaignSection='crises';choosingOrigin=false;earthInspect=false;tab='body';mapMode='basin';settings=false;help=false;saveGame();render();toast('A new life begins.');break;
    case 'forces-more':forceDisplay.limit+=24;render();break;
    case 'inspect-earth':mapMode='stellar';earthInspect=true;render();break;
    case 'basin':case 'world':case 'stellar':changeMap(target.dataset.ui);render();break;
    case 'settings':showSettings();break;
    case 'dismiss-transport-outcome':transportOutcome=null;render();break;
    case 'dismiss-pattern-completion':completedPatterns=[];render();break;
    case 'dismiss-unlocks':newNavigation=[];render();break;
    case 'help':if(!settings)previousPaused=state.paused||!!waitingFor||!!nextAdvance;stopNext();discardNativeWork();waitingFor=null;realtimeClock.reset();settings=false;state.paused=true;tutorialId=(state.campaign?.act||1)>=2?'campaign-help':!microbialOriginAdult(state)?'awakening':state.flags?.encounter?'first-contact':state.organs?.senses?'first-senses':'first-organs';markOpeningLesson(state,tutorialId);help=true;saveGame();render();break;
    case 'tutorial-continue':tab=target.dataset.tabTarget||'body';if(tab==='body')bodyWorkspaceSelection().tool=target.dataset.bodyToolTarget||'growth';closeModal();render();afterRender(()=>{const control=document.querySelector(tab==='body'?'.micro-options button, .micro-priorities button, #body-feeding-source, .organ-list button':'#goal-planner');control?.focus({preventScroll:false});});break;
    case 'tutorial-skip':if(state.openingGuidance)state.openingGuidance.dismissed=true;closeModal();render();break;
    case 'close':closeModal();break;
    case 'save':saveGame(true);break;
    case 'measure-response':responseCapture.start();break;
    case 'refresh-performance':{const report=document.getElementById('ui-performance-report');if(report)report.textContent=formatUiTimings();const response=document.getElementById('ui-response-report');if(response)response.textContent=responseCapture.report();}break;
    case 'sound':toggleSound(event);break;
    case 'export':exportSave();break;
    case 'show-save':openSaveTool(()=>openSaveExportDialog(memoryTransferSnapshot()));break;
    case 'github-save':openSaveTool(()=>openGitHubSaveDialog(memoryTransferSnapshot()));break;
    case 'import':document.querySelector('#import-file').click();break;
    case 'reset':resetConfirm=true;renderModal();break;
    case 'reset-cancel':resetConfirm=false;renderModal();break;
    case 'reset-confirm':stopNext();discardNativeWork();waitingFor=null;state=createSelectedLife();biologicalCueTracker=null;campaignMemorySelection={};chronicleSelection={};territoryInspectionGroupId='';knownNavigation=null;newNavigation=[];knownPatterns=null;completedPatterns=[];transportOutcome=null;planningSelection=null;bodyWorkspaceSelections={};localInspectionId=null;localOrganInspectionId=null;campaignSection='crises';choosingOrigin=false;earthInspect=false;tab='body';mapMode='basin';settings=false;help=false;resetConfirm=false;saveGame();render();toast('Warmth above. Hunger within.');break;
  }
});
function updateFleetRouteDraft(input){
  const row=input.closest('.fleet-route');if(!row)return;
  fleetRouteDraft={vesselId:row.dataset.vesselId,sourceId:row.dataset.sourceId,...Object.fromEntries([...row.querySelectorAll('[data-fleet-field]')].map(x=>[x.dataset.fleetField,['targetId','goal'].includes(x.dataset.fleetField)?x.value:Number(x.value)]))};
  render();
}
function rememberConflictDraft(input){
 const form=input.closest('[data-conflict-form]'),button=form?.querySelector('[data-conflict-preview]');
 const draft=button?parseConflictPreview(button):null;if(draft)conflictDraft[draft.kind]=draft.payload;
 conflictPreview=null;document.querySelectorAll('.conflict-native-preview').forEach(node=>node.remove());
}
document.addEventListener('input',event=>{
 if(event.target.matches?.('[data-invasion-field]')){invasionDraftStore.remember(event.target,state);const next=invalidateInvasionReview(invasionPreview,event.target);if(invasionPreview&&!next)document.querySelectorAll('.invasion-preview').forEach(node=>node.remove());invasionPreview=next;}
 const tissueForm=event.target.closest('[data-microbe-specialization]');
 if(tissueForm){updateMicrobeSpecializationPreview(tissueForm);return;}
 if(event.target.dataset.conflictField)rememberConflictDraft(event.target);if(event.target.dataset.instinctField){const input=event.target;instinctDrafts[state.selectedSite]={...(instinctDrafts[state.selectedSite]||{}),[input.dataset.instinctField]:['kind','organId','allowanceMode'].includes(input.dataset.instinctField)?input.value:Number(input.value)};bodyChangePreview=null;document.querySelectorAll('.body-native-preview').forEach(node=>node.remove());}if(event.target.dataset.fleetField)updateFleetRouteDraft(event.target);});
document.addEventListener('change',event=>{
 if(event.target.matches?.('.operations-priority input[type="radio"]')){const id=event.target.closest('[data-operations-theater]')?.dataset.operationsTheater,value=event.target.value;if(id&&['decision','progressing','blocked','reconnaissance'].includes(value)){invasionSelection=id;operationsPriorities.set(id,value);}return;}
 if(event.target.matches?.('[data-invasion-field]')){invasionDraftStore.remember(event.target,state);const next=invalidateInvasionReview(invasionPreview,event.target);if(invasionPreview&&!next)document.querySelectorAll('.invasion-preview').forEach(node=>node.remove());invasionPreview=next;}
  if(event.target.matches?.('[data-food-target]')){if(foodManagementSelection===event.target.value)return;foodManagementSelection=event.target.value;foodManagementPreview=null;render();afterRender(()=>{const panel=document.querySelector('[data-food-condition-panel]');if(panel)panel.open=true;panel?.querySelector('[data-food-target]')?.focus({preventScroll:true});});return;}
  if(event.target.matches?.('[data-campaign-overview-site],[data-campaign-overview-priority]')){campaignOverviewSelection={...campaignOverviewSelection,[event.target.matches('[data-campaign-overview-site]')?'siteId':'severity']:event.target.value};render();return;}
  if(event.target.matches?.('[data-feeding-expression-pattern]')){feedingExpressionSelection=event.target.value;render();afterRender(()=>document.querySelector('[data-feeding-expression-pattern]')?.focus({preventScroll:true}));return;}
  if(event.target.closest('[data-campaign-command]')||event.target.matches('[data-campaign-form-choice]')){syncCampaignCommandForms(event.target.closest('.campaign-form-workspace'));return;}
  const input=event.target;
  if(input.matches('[data-invasion-field="targetTheaterId"]'))syncBiologicalRouteForms(input.closest('[data-invasion-form]'));
  if(input.matches('[data-invasion-theater]')){invasionSelection=input.value;invasionPreview=null;render();return;}
  if(input.id==='body-organ-category'){Object.assign(bodyWorkspaceSelection(),{category:input.value,organId:null});render();afterRender(()=>document.getElementById(input.id)?.focus({preventScroll:true}));return;}
  if(input.id==='body-organ-picker'){bodyWorkspaceSelection().organId=input.value;render();afterRender(()=>document.getElementById(input.id)?.focus({preventScroll:true}));return;}
  if(input.id==='body-feeding-source'){localInspectionId=input.value;localOrganInspectionId=null;render();afterRender(()=>document.getElementById(input.id)?.focus({preventScroll:true}));return;}
  if(input.dataset.predatoryChoice){bodyWorkspaceSelection()[input.dataset.predatoryChoice]=input.value;render();afterRender(()=>document.getElementById(input.id)?.focus({preventScroll:true}));return;}
  if(input.id==='response-pause-at-end'){pauseAfterResponseCapture=input.checked;return;}
  if(input.dataset.conflictField){rememberConflictDraft(input);return;}
  if(input.dataset.interiorChoice){interiorSelection={siteId:state.selectedSite,sceneId:input.value};render();afterRender(()=>document.getElementById('interior-scene-choice')?.focus({preventScroll:true}));return;}
  if(input.dataset.instinctField){if(['kind','allowanceMode'].includes(input.dataset.instinctField)){instinctDrafts[state.selectedSite]={...(instinctDrafts[state.selectedSite]||{}),[input.dataset.instinctField]:input.value,...(input.dataset.instinctField==='kind'?{organId:null}:{windowSeconds:currentView?.distributedBody?.windowLimits?.default||300})};render();afterRender(()=>document.querySelector(`[data-instinct-field="${input.dataset.instinctField}"]`)?.focus({preventScroll:true}));}return;}
  if(input.dataset.fleetField){updateFleetRouteDraft(input);return;}
  if(input.id==='wait-project'){waitSelection=input.value;render();return;}
  if(input.id==='planning-goal'){planningSelection=input.value;render();return;}
  if(input.id==='planning-site'){state.selectedSite=input.value;render();return;}
  if(input.dataset.startingScenario){originOptionsOpen=true;selectedScenario=input.dataset.startingScenario;modalKey=null;render();return;}
  if(input.dataset.origin){selectedOrigin=input.dataset.origin;modalRoot.querySelectorAll('.origin-card').forEach(card=>card.classList.toggle('selected',card.querySelector('input')?.checked));return;}
  if(input.dataset.dominionSite){const id=input.dataset.dominionSite;dominionDraft[id]||={};dominionDraft[id][input.dataset.dominionField]=input.dataset.dominionField==='extraction'?Number(input.value):input.value;return;}
  if(input.dataset.productionOrder){command('production-update',{id:input.dataset.productionOrder,[input.dataset.productionField]:Number(input.value)});return;}
  if(input.id.startsWith('production-')){const field={'production-site':'siteId','production-form':'formId','production-desired':'desired','production-reserve':'reserve'}[input.id];if(field){productionDraft[field]=['desired','reserve'].includes(field)?Number(input.value):input.value;render();return;}}
  if(input.dataset.strategicOrgan||input.dataset.strategicReserve||input.dataset.strategicRearguard){if(strategicDraft.siteId!==state.selectedSite)strategicDraft={siteId:state.selectedSite,counts:{},reserve:120};if(input.dataset.strategicOrgan)strategicDraft.counts[input.dataset.strategicOrgan]=Number(input.value);else if(input.dataset.strategicRearguard){const ids=new Set(strategicDraft.rearGuardIds||(currentView?.presentation?currentView.presentation.localControls?.strategicOperations?.selection?.rearGuardIds:currentView?.strategicOperations?.selection?.rearGuardIds)||[]);if(input.checked)ids.add(input.dataset.strategicRearguard);else ids.delete(input.dataset.strategicRearguard);strategicDraft.rearGuardIds=[...ids];}else strategicDraft.reserve=Number(input.value);render();return;}

  if(input.id==='territory-inspection-group'){territoryInspectionGroupId=input.value;render();return;}
  if(input.id==='force-filter'){forceDisplay.filter=input.value;forceDisplay.limit=24;render();return;}
  if(input.id==='operation-source'){state.selectedSite=input.value;operationDraft.groupIds=[];render();return;}
  if(input.id==='operation-kind'){operationDraft.kind=input.value;render();return;}
  if(input.id==='operation-target'){operationDraft.siteId=input.value;render();return;}
  if(input.id==='operation-support'){operationDraft.support=Number(input.value);render();return;}
  if(input.id==='operation-withdraw'){operationDraft.withdrawAt=Number(input.value);render();return;}
  if(input.dataset.operationGroup){operationDraft.groupIds=input.checked?[...new Set([...operationDraft.groupIds,input.dataset.operationGroup])]:operationDraft.groupIds.filter(id=>id!==input.dataset.operationGroup);render();return;}
  if(input.dataset.groupRoute){groupRoutes[input.dataset.groupRoute]=input.value;render();return;}
  if(event.target.id==='build-site'){state.selectedSite=event.target.value;render();}
  if(event.target.id==='territory-site'){earthInspect=false;state.selectedSite=event.target.value;mapMode=locationMap(selectedSite());render();}
  if(event.target.id==='descendant-site'){state.selectedSite=event.target.value;render();return;}
  if(event.target.id==='governance-site'){state.selectedSite=event.target.value;render();}
  if(event.target.id==='site-reserve')command('reserve',{siteId:state.selectedSite,value:Number(event.target.value)});
});
document.addEventListener('submit',event=>{
  if(event.target.matches('[data-campaign-command]')){
    event.preventDefault();const parsed=campaignCommandFormPayload(event.target);
    if(!parsed?.action||parsed.ok===false){toast(parsed?.message||'Choose valid bounded campaign terms.');return;}
    const q=quoteCampaignCommand(state,parsed.action,parsed.payload),quoteStatus=event.target.querySelector('[data-campaign-quote]');if(quoteStatus)quoteStatus.textContent=q?.ok?`Native commitment available. First cost: ${q.costKg??q.cost??0} kg; ${parsed.payload.maxRuns??1} authorized run(s), within the displayed budget and reserve.`:(q?.reason||q?.message||'This native commitment is unavailable.');if(!q?.ok){toast(q?.reason||q?.message||'This native commitment is unavailable.');return;}
    const p=parsed.payload;
    if(parsed.action==='campaign-order-start'&&!window.confirm(`Authorize this bounded campaign instruction? First commitment: ${q.costKg??q.cost??0} kg. Total budget: ${p.budgetKg} kg; protected reserve: ${p.reserveKg} kg; at most ${p.maxRuns} runs over ${p.maxSeconds} native seconds. Route, authority, supply and losses are checked again before each native action. Canceling stops new commitments, not real formations or cargo already travelling. Destructive outcomes cannot be undone.`))return;
    command(parsed.action,p);return;
  }
  if(event.target.matches('[data-microbe-specialization]')){
    event.preventDefault();
    const parsed=parseCellularAllocation(new FormData(event.target));
    if(!parsed.ok){toast(parsed.message);return;}
    const result=command('life-microbe-specialize',{id:'custom',shares:parsed.shares});
    if(!result?.ok)event.target.querySelector('[data-microbe-specialization-preview]')?.focus?.();
    return;
  }

  if(event.target.dataset.lifeForm){event.preventDefault();const payload={};for(const [key,value] of new FormData(event.target)){const input=event.target.elements.namedItem(key);payload[key]=input?.type==='number'?Number(value):value;}command(event.target.dataset.lifeForm,payload);return;}
  if(event.target.id==='name-form'){event.preventDefault();command('name',{name:new FormData(event.target).get('name')});}
});
document.querySelector('#import-file').addEventListener('change',async event=>{
  const file=event.target.files[0];if(!file)return;
  try {
    if(file.size>MAX_IMPORT_BYTES)throw new Error('This memory exceeds the 64 MiB import limit. Your current life is unchanged.');
    const candidate=restoreGame(JSON.parse(await file.text()));
    if(!candidate||!Array.isArray(candidate.sites))throw new Error('This is not a valid memory.');
    stopNext();discardNativeWork();waitingFor=null;state=candidate;biologicalCueTracker=null;campaignMemorySelection={};chronicleSelection={};territoryInspectionGroupId='';knownNavigation=null;newNavigation=[];knownPatterns=null;completedPatterns=[];transportOutcome=null;bodyWorkspaceSelections={};localInspectionId=null;localOrganInspectionId=null;choosingOrigin=false;earthInspect=false;feedbackLogId=state.log.at(-1)?.id||0;feedbackEvent=state.event?.id||null;recovery=null;resetConfirm=false;state.paused=true;boundedClockIntent.hold(state);previousPaused=true;settings=false;help=false;tab='body';mapMode=locationMap(selectedSite());saveGame();render();toast('Memory restored. Resume time when you are ready.');
  }catch(error){toast(error.message || 'This memory could not be read. Your current life is safe.');}
  event.target.value='';
});
document.addEventListener('keydown',event=>{
  if(event.target.matches('[data-body-inspection]')&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const ids=['landscape','interior','stores'],index=ids.indexOf(event.target.dataset.bodyInspection);bodyInspection=event.key==='Home'?ids[0]:event.key==='End'?ids.at(-1):ids[(index+(event.key==='ArrowRight'?1:2))%ids.length];render();afterRender(()=>document.getElementById(`body-inspection-${bodyInspection}`)?.focus({preventScroll:true}));return;}
  if(event.target.matches('[data-life-payload][role="button"],[data-campaign-inspect][role="button"]')&&(event.key==='Enter'||event.key===' ')){event.preventDefault();event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));return;}
  if(modalRoot.firstChild&&event.key==='Tab'){
    const controls=[...modalRoot.querySelectorAll('button:not(:disabled),input,select')];const first=controls[0],last=controls.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  }
  if(event.key==='Escape'){closeModal();return;}
  if(event.target.matches('input,textarea,select')||modalRoot.firstChild)return;
  if(event.target.matches('[data-ui="planetary-region"][role="button"]')&&(event.key==='Enter'||event.key===' ')){event.preventDefault();planetarySelection=planetSelection(planetarySelection,'region',event.target.dataset.regionId,currentView);render();return;}
  if(event.target.matches('[data-ui="inspect-earth"][role="button"]')&&(event.key==='Enter'||event.key===' ')){event.preventDefault();mapMode='stellar';earthInspect=true;render();return;}
  if(event.target.matches('[data-site][role="button"]')&&(event.key==='Enter'||event.key===' ')){event.preventDefault();state.selectedSite=event.target.dataset.site;render();return;}
  if(event.target.closest('button,a,[role="button"]'))return;
  if(event.repeat)return;
  if(event.code==='Space'){event.preventDefault();command('pause');}
  if(event.key.toLowerCase()==='f'){if(currentView?.localHabitat?.active||selectedSite().organs.feeder)toast('Feeding is automatic. Choose a feeding source and develop the limiting tissue.');else feedCreature();}
  if(['1','2','3'].includes(event.key))command('speed',{value:[1,3,10][Number(event.key)-1]});
});
function detachBoundedAdvanceForBackground(){if(waitingFor?.action==='advance-until-step'){waitingFor=null;waitingNotice='Bounded advance paused while this page was away. Resume the saved condition explicitly.';state.paused=true;}}
window.addEventListener('pagehide',()=>{releaseCommandReceiptPaint();stopNext();discardNativeWork();detachBoundedAdvanceForBackground();realtimeClock.reset();saveGame();});
window.addEventListener('pageshow',()=>{realtimeClock.reset();observeRealtimeClock();if(deferredControlRefresh)afterControlPaint({refresh:true});});
document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseCommandReceiptPaint();stopNext();discardNativeWork();detachBoundedAdvanceForBackground();}realtimeClock.reset();observeRealtimeClock();if(document.hidden)saveGame();else if(deferredControlRefresh)afterControlPaint({refresh:true});});
const realtimeClock=createRealtimeClock();
const automaticRender=createRenderCadence();
function observeRealtimeClock(now=performance.now()){
  realtimeClock.observe(now,{active:!projectionFailure&&displayProjection?.meta.authority===state&&!document.hidden&&!settings&&!help&&!recovery&&!choosingOrigin&&!waitingFor&&!nextAdvance&&canAdvanceRealtime(state),speed:state.speed,identity:state});
}
function tick(now) {
  observeRealtimeClock();
  if(!projectionFailure&&displayProjection?.meta.authority===state&&!document.hidden&&!settings&&!help&&!recovery&&!choosingOrigin)dispatchNativeSlice();
  // A native decision/ending can stop time during the step. Clear owed work
  // before displaying it, so choosing later cannot trigger hidden catch-up.
  if(!canAdvanceRealtime(state))observeRealtimeClock();
  // Compare with the last completed render, not with the current pause flag:
  // the final advancing step can open a decision and pause time, and must still
  // be shown once. Paused/blocked/static frames need no full-view recomputation.
  if(!nextAdvance&&!settings&&!help&&!recovery&&!choosingOrigin&&(state!==renderedState||state.elapsed!==renderedElapsed||saveStatus!==renderedSaveStatus||lastMarkup===''&&lastPaintedProjection&&!document.activeElement?.matches('select')))automaticRender.runIfDue(now,()=>render(lastMarkup===''));
  // Retry only an already requested report after its quiet interval, including
  // navigation during Next (which intentionally suppresses automatic paints).
  if(projectionWanted&&!projectionFlight)dispatchProjection();
  if(!controlFeedbackPending&&now-lastSave>5000){if(!automaticSaveUnchanged())saveGame();lastSave=now;}
  requestAnimationFrame(tick);
}
render();requestAnimationFrame(tick);
// A pulse still settling is part of the rhythm, not an error worth a message.
function feedCreature(){const v=currentView?.microbialOrigin;if(choosingOrigin||!v||v.stage==='frozen'||selectedSite()?.organs?.feeder)return;if(state.elapsed<(state.microbialOrigin?.nextSipAt||0)){originScene?.nudge();return;}command('feed');}
originScene=mountOriginScene({root:document,isPaused:()=>!choosingOrigin&&state.paused,getSpeed:()=>choosingOrigin?1:state.speed,onFeed:feedCreature,
  getModel:()=>choosingOrigin?{title:true,stage:0,growth:0,feeding:0,foul:0,air:1,patch:'shelter',metabolism:'aerobic',shape:'film',resting:false,job:0,organs:{},visitor:0,threat:0}:sceneModel(state,currentView)});

document.addEventListener('keydown',event=>{if(['Enter',' '].includes(event.key)&&event.target.matches('[data-invasion-select]')){event.preventDefault();event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});

const worldNewsReader=mountWorldNews({getState:()=>state,read:id=>command('world-news-read',{id}),pause:()=>{stopNext();discardNativeWork();waitingFor=null;waitingNotice='';state.paused=true;realtimeClock.reset();saveGame();afterControlPaint();},blocked:()=>choosingOrigin||!microbialOriginAdult(state)||selectedSite()&&(state.campaign?.act||1)<2&&organTotal(selectedSite())<3||!!recovery||settings||help||!!state.event||!!state.ending});
// The ticker is fixed to bottom:0. Cache its border box during browser layout,
// never force whole-page layout after inserting a paid-command receipt.
const receiptTicker=document.getElementById('world-news-ticker');
receiptTickerHeight=receiptTicker.getBoundingClientRect().height;
const receiptTickerObserver=new ResizeObserver(entries=>{const box=entries[0].borderBoxSize;receiptTickerHeight=(Array.isArray(box)?box[0]:box)?.blockSize??receiptTicker.getBoundingClientRect().height;positionCommandReceipt();});
receiptTickerObserver.observe(receiptTicker,{box:'border-box'});

bindBodyFlow(app,{onInspectOrgan:(siteId,id)=>{if(siteId!==state.selectedSite)return;const selection=bodyWorkspaceSelection();selection.tool='growth';selection.organId=id;selection.category='all';render();}});
bindChronicleWorkspace(app,{onChange:patch=>{chronicleSelection={...chronicleSelection,...patch};render();}});
bindCampaignMemory(app,{onChange:patch=>{campaignMemorySelection={...campaignMemorySelection,...patch};render();},openNews:id=>worldNewsReader.show(id)});

// Drafts are client-only; commit re-quotes the live owner and uses ordinary command dispatch.
bindColonyFields(app,{
 onSelectLayer:(siteId,layer)=>{colonyNetworkLayers[siteId]=layer;},
 onSelectPatch:id=>{colonyPatchSelection=id;colonyPreview=null;render();},
 onReview:(action,payload)=>{colonyPreview={action,payload,siteId:state.selectedSite,quote:quoteColonyField(state,action,payload)};render();},
 onCommit:(action,payload)=>{if(!colonyPreview||colonyPreview.action!==action||JSON.stringify(colonyPreview.payload)!==JSON.stringify(payload))return;const q=quoteColonyField(state,action,payload);if(!q.ok){colonyPreview={...colonyPreview,quote:q};render();return;}colonyPreview=null;command(action,payload);},
 onCancel:()=>{colonyPreview=null;render();}
});
bindColonyHumanResponse(app,{
 onReview:(action,payload)=>{colonyHumanPreview={action,payload,quote:quoteColonyHuman(state,action,payload)};render();},
 onCommit:(action,payload)=>{if(!colonyHumanPreview||colonyHumanPreview.action!==action||JSON.stringify(colonyHumanPreview.payload)!==JSON.stringify(payload))return;const q=quoteColonyHuman(state,action,payload);if(!q.ok){colonyHumanPreview={...colonyHumanPreview,quote:q};render();return;}colonyHumanPreview=null;command(action,payload);},
 onCancel:()=>{colonyHumanPreview=null;render();}
});

function pauseForColonyReview(){stopNext();discardNativeWork();waitingFor=null;waitingNotice='';state.paused=true;realtimeClock.reset();saveGame();}
function refreshColonyPlan(id,steps){const q=quoteColonyPlan(state,steps);return {id,siteId:state.selectedSite,title:'Review complete plan',...q,steps:q.steps||steps};}
function revealColonyPanel(selector,focusSelector){const panel=app.querySelector(selector);if(!panel)return;for(let node=panel;node&&node!==app;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;panel.querySelector(focusSelector)?.focus({preventScroll:true});panel.scrollIntoView({block:'nearest'});}
function revealColonyResponseReview(){revealColonyPanel('.colony-response-review','[data-colony-human-commit]');}
bindColonyCommand(app,{
 onSelect:id=>{colonyCommandSelection=id;colonyPlanResults=null;colonyPlanPreview=null;render();afterRender(()=>revealColonyPanel('.colony-comparison','[data-colony-command-compare]'));},
 onCompare:(patchId,candidates)=>{pauseForColonyReview();colonyCommandSelection=patchId;colonyPlanCacheSite=state.selectedSite;colonyPlanCacheState=state;colonyPlanCacheAt=state.elapsed;colonyPlanResults=Object.fromEntries(candidates.map(c=>[c.id,quoteColonyPlan(state,c.steps)]));colonyPlanPreview=null;render();},
 onReviewPlan:(id,steps)=>{pauseForColonyReview();colonyPlanPreview=refreshColonyPlan(id,steps);render();afterRender(()=>revealColonyPanel('.colony-command-review','[data-colony-command-plan-commit]'));},
 onCommitPlan:(id,steps)=>{if(!colonyPlanPreview||colonyPlanPreview.siteId!==state.selectedSite||colonyPlanPreview.id!==id||JSON.stringify(colonyPlanPreview.steps.map(({action,payload})=>({action,payload})))!==JSON.stringify(steps))return;const q=quoteColonyPlan(state,steps);if(!q.ok){colonyPlanPreview=refreshColonyPlan(id,steps);render();return;}colonyPlanPreview=null;colonyPlanResults=null;let done=0;for(const st of steps){const r=command(st.action,st.payload);if(!r?.ok){toast(`${done} earlier orders remain paid. ${r?.message||r?.reason||'The next order was refused.'}`);return;}done++;}toast(`${done} reviewed orders issued. Actual work and maintenance still apply.`);},
 onReviewResponse:(action,payload)=>{pauseForColonyReview();colonyHumanPreview={action,payload,quote:quoteColonyHuman(state,action,payload)};expandedDisclosures.add('colony-human-response');render();afterRender(revealColonyResponseReview);},
 onCancel:()=>{colonyPlanPreview=null;render();}
});
bindColonyDoctrines(app,{
 onReview:(action,payload)=>{pauseForColonyReview();colonyDoctrinePreview={action,payload,quote:quoteColonyDoctrine(state,action,payload)};render();},
 onCommit:(action,payload)=>{if(!colonyDoctrinePreview||colonyDoctrinePreview.action!==action||JSON.stringify(colonyDoctrinePreview.payload)!==JSON.stringify(payload))return;const q=quoteColonyDoctrine(state,action,payload);if(!q.ok){colonyDoctrinePreview={action,payload,quote:q};render();return;}colonyDoctrinePreview=null;command(action,payload);},
 onCancel:()=>{colonyDoctrinePreview=null;render();}
});
function attachAdvanceUntil(){const a=state.advanceUntil?.active;if(!a)return;stopNext();discardNativeWork();waitingNotice='';state.paused=true;realtimeClock.reset();waitingFor={id:a.ref,name:a.name,action:'advance-until-step'};boundedClockIntent.hold(state);saveGame();render();}
bindAdvanceUntil(app,{
 onStart:payload=>{pauseForColonyReview();advanceUntilPreview={payload,quote:quoteAdvanceUntil(state,payload)};render();},
 onCommit:payload=>{if(!advanceUntilPreview||JSON.stringify(advanceUntilPreview.payload)!==JSON.stringify(payload))return;const q=quoteAdvanceUntil(state,payload);if(!q.ok){advanceUntilPreview={payload,quote:q};render();return;}advanceUntilPreview=null;const r=command('advance-until-start',payload);if(r?.ok&&r.waiting)attachAdvanceUntil();},
 onCancelReview:()=>{advanceUntilPreview=null;render();},
 onPause:()=>command('pause'),
 onStop:()=>{discardNativeWork();waitingFor=null;advanceUntilPreview=null;command('advance-until-cancel',{});},
 onResume:()=>{if(state.event||state.ending||settings||help||recovery||choosingOrigin)return;attachAdvanceUntil();}
});
