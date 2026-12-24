import {planetaryFootholdIntentTick} from './planetary-foothold-intent.js';
import {regionalRegenerationAllowed,foodRegenerationStatus,regenerationOrganCopy} from './food-regeneration-status.js';
import {normalizeDisplayRequest,finalizeDisplayProjection} from './display-projection.js';
import {regionalFoodConditionMass} from './regional-food-condition.js';
import {createFoodVulnerability,seedCampaignFoodSources,restoreFoodVulnerability,resolveFoodCondition,foodTreatmentWorkFactor,withdrawFoodCondition,foodSourceIsolated,foodVulnerabilityView,foodVulnerabilityQuote,foodVulnerabilityAction,foodVulnerabilityTick,foodVulnerabilityWorkDemands,recordFoodWitness} from './food-vulnerability.js';
import {foodConditionMass} from './food-condition-mass.js';
import {foodAddress,foodManagementTargets,burnFoodManagement} from './food-vulnerability-context.js';
import {validateForceSequenceOwners} from './forces-sequences.js';
import {createPlanetaryRouteWindows,restorePlanetaryRouteWindows,planetaryRouteWindowsTick,planetaryRouteWindowsView,planetaryRouteWindowQuote,planetaryRouteWindowAction} from './planetary-route-windows.js';
import {STARTING_SCENARIOS,initializeStartingScenario,restoreStartingScenario,startingScenarioView} from './starting-scenarios.js';
import {createColonyDoctrines,colonyDoctrineQuote,colonyDoctrineAction,colonyDoctrinesTick,colonyDoctrinesView,restoreColonyDoctrines} from './colony-doctrines.js';
import {createAdvanceUntil,advanceUntilQuote,advanceUntilAction,advanceUntilView,restoreAdvanceUntil} from './advance-until.js';
import {isLateWaitRef,lateWaitScope} from './late-wait.js';
import {planetaryAwakeningProof} from './planetary-awakening.js';
import {projectColonyPlan} from './colony-plan-projection.js';
import {createColonyHumanResponse,colonyHumanQuote,colonyHumanAction,colonyHumanResponseTick,colonyHumanResponseView,restoreColonyHumanResponse,colonyHumanOperationEffects,colonyEvacuationFactor,colonyFieldWorkFactor,colonyObjectiveWorkDemands} from './colony-human-response.js';
import {forceRecoveryWorkDemands,forceGroupObserved,forcesCoordinationQuote} from './forces.js';
import {createColonyFields,colonyFieldQuote,colonyFieldAction,colonyFieldsTick,colonyFieldsView,restoreColonyFields,colonyFieldsWorkDemands,colonyFieldsHarvestedAt,colonyFieldSiteLost} from './colony-fields.js';
import {createCampaignMemory,recordCampaignMemory,restoreCampaignMemory} from './campaign-memory.js';
import {createWorldNews,worldNewsTick,worldNewsView,worldNewsAction,restoreWorldNews} from './world-news.js';
import {hiddenBodiesAction,hiddenBodiesView,tickHiddenBodies,restoreHiddenBodies,hiddenAccessOptions,consumeHiddenAccess} from './hidden-bodies.js';
import {hiddenBodyNativeJobQuote,finishHiddenBodyNativeJob,returnedHiddenBodyFinding} from './hidden-body-operations.js';
import {HIDDEN_COMPOSITE_FORM} from './hidden-body-forms.js';
import {planetaryCommandSurvivor,legacyCommandSurvives} from './planetary-continuity.js';
import {deprecatedPathsEnabled} from './deprecated-paths.js';
import {currentContactName} from './narrative-cohesion.js';
import {planetaryFrontierAttentionDemands,planetaryMetabolismSiteTheater} from './planetary-metabolism.js';
import {planetaryGatewayWorkFactor} from './planetary-geography.js';
import {restorePlanetaryLunar,planetaryLunarTick,planetaryLunarWorkloads,planetaryLunarNeuralHolder,planetaryLunarNeuralTransferAccess,consumePlanetaryLunarFuel,takePlanetaryLunarWork,planetaryLunarProof,planetaryLunarEarthWorkDemand} from './planetary-lunar.js';
import {restorePlanetaryCustodyPolicy} from './planetary-custody-policy.js';
import {restorePlanetaryNeuralSupport,planetaryNeuralSupportTick,planetaryNeuralSupportWorkDemand} from './planetary-neural-support.js';
import {planetaryConstructionContext} from './planetary-shared-construction.js';
import {damagePlanetaryPreparedSource,restorePlanetarySubstrate,planetarySubstrateTick,planetarySubstrateWorkDemand,planetarySubstrateExportQuote,exportPlanetarySubstrate,consumePlanetarySubstrateEnergy} from './planetary-substrate.js';
import {validateOperationalExtensions} from './planetary-war-operations.js';
import {restorePlanetaryAwakening,planetaryAwakeningTick,planetaryAwakeningWorkDemand,planetaryAwakeningAttentionDemands} from './planetary-awakening.js';
import {withPlanetaryCognitionSourceRead,createPlanetaryCognition,restorePlanetaryCognition,planetaryCognitionTick,planetaryCognitionAttentionSupply,planetaryCognitionAttentionDemand,planetaryCognitionAttention,planetaryCognitionEffects,planetaryCognitionFrontEffects,planetaryCognitionComponents,planetaryCognitionCapabilities,planetaryCognitionKnowledgeAt,planetaryCognitionWorkDemand,planetaryCognitionPlanSupport} from './planetary-cognition.js';
import {restorePlanetaryNeuralHarvest,planetaryNeuralHarvestTick,planetaryNeuralMeldStatus,damagePlanetaryNeuralMeld,planetaryNeuralLocalDemands,planetaryNeuralLocalBodyLost,planetaryNeuralHarvestView,planetaryNeuralRetentionCapacity,planetaryNeuralRetentionTarget} from './planetary-neural-harvest.js';
import {restorePlanetaryNuclear,planetaryNuclearEffects} from './planetary-nuclear.js';
import {namedHouseholdPlanetaryCaptureQuote} from './named-household-identity.js';
import {loseActorSiteGroups,planetaryNativeForceClash} from './forces.js';
import {planetaryInvasionAction,planetaryInvasionQuote,planetaryInvasionView,planetaryInvasionProof,planetaryInvasionObjective,planetaryInvasionTick,restorePlanetaryInvasion,planetaryInvasionEnding,planetaryLunarCradleQuote,transferPlanetaryLunarCradle,planetaryAwakeningWorldProof,planetaryOrganismEnding} from './planetary-invasion.js';
import {restorePlanetaryTheaters,planetaryWorldRemainderProof,planetaryTheaterForSite} from './planetary-theaters.js';
import {planetaryMetabolismCombatStatus,planetaryMetabolismStatus,planetaryMetabolismTick,restorePlanetaryMetabolism,consumePlanetaryLocalFuel,takePlanetaryConstructionCapacity,planetaryNamedGarrison,planetaryMetabolismProtection,planetaryMetabolismOperationalArteries} from './planetary-metabolism.js';
import {foodKnowledgeReport,planetaryFoodSymptom,planetaryFoodCandidates,planetaryFoodCountermeasureAccess,payPlanetaryHumanFood,planetaryWarPursuitTargets,planetaryWarTick,planetaryWarHarvestAccess,planetaryWarTheaterThreat,planetaryWarObservedArtery,recordPlanetaryWarObservation,planetaryWarArteryAccess,restorePlanetaryWar} from './planetary-war.js';
import {hungerDomainsPlanetaryExportQuote,hungerDomainsExportPlanetaryFront} from './hunger-domains.js';
import {createHiveMutations,restoreHiveMutations,hiveMutationsAction,hiveMutationsView,hiveMutationExpressionReason,planetaryGeneticCapability,HIVE_BROODS} from './hive-mutations.js';
import {hiveCommandView} from './hive-command.js';
import {campaignOrderQuote,campaignCommunityResponse,campaignTheatersAction,campaignTheatersTick,campaignTheatersView,restoreCampaignTheaters,validateCampaignTheaterLinks} from './campaign-theaters.js';
import {devouringCampaignView} from './devouring-campaign.js';
import {campaignBodyHistoryView} from './campaign-body-history.js';
import {createPredatoryGrowth,predatoryGrowthEffects,predatoryGrowthWorkDemand,predatoryGrowthAction,tickPredatoryGrowth,predatoryGrowthView,restorePredatoryGrowth,predatoryGrowthQuote} from './predatory-growth.js';
import {createCommunityHunting,tickCommunityHunting,communityHuntingAction,communityHuntingEventChoice,communityHuntingCustodyOutcome,communityHuntingLocalEvidence,communityHuntingView,communityHuntingEncounterChoices,restoreCommunityHunting} from './community-hunting.js';
import {communityHuntGutAt,communityHuntDigestionQuote,communityHuntHarvest,communityHuntCapacityReason,communityHuntBodyLost,communityHuntLedgerTick,communityHuntProcessReason,communityHuntReleaseReason,communityHuntRescueOptions,communityHuntAvailable,communityHuntCapture,communityHuntProcess,communityHuntRelease,communityHuntLivingPopulation,communityHuntLedgerView,restoreCommunityHuntLedger} from './community-hunt-ledger.js';
import {captureEncounterVisitor,visitorCustodyBodyLost,visitorCustodyAction,visitorCustodyView,restoreVisitorCustody} from './visitor-custody.js';
import {createLocalHabitat,localHabitatBodyLost,localHabitatUpkeep,localHabitatWorkDemand,startLocalHabitat,localHabitatActive,localHabitatQuote,localHabitatHarvest,localHabitatExportEcology,localHabitatEcologyAvailable,tickLocalHabitat,localHabitatAction,localHabitatView,restoreLocalHabitat} from './local-habitat.js';
import {PREDATORY_FINALES,predatoryFinaleAction,predatoryFinaleView,predatoryFinaleMaintenance,predatoryFinaleProjectReason,predatoryFinaleProjectComplete,predatoryFinaleProjectCancel,predatoryFinaleLoseSite,predatoryFinaleTick,restorePredatoryFinale} from './predatory-finale.js';
import {firstContactApproach,firstContactChoice,firstContactResponseTick,firstContactSearchEnds,firstContactAssaultWarning,restoreFirstContact,firstContactAction,firstContactAttackReason,firstContactCustodyOutcome} from './first-contact.js';
import {consumeEncounterVisitor,restoreEncounterConsumption,encounterConsumptionView} from './encounter-consumption.js';
import {createOpeningGuidance,restoreOpeningGuidance,markOpeningLesson} from './opening-guidance.js';
import {createSwarmRaids,restoreSwarmRaids,swarmRaidAction,swarmRaidTick,swarmRaidView,swarmRaidQuote,swarmRaidProcessingQuote,swarmRaidLivingPopulation,swarmRaidHeldMaterial,swarmRaidWork,swarmRaidMovement,swarmRaidOperationReason,swarmRaidCapture,swarmRaidFieldTick,swarmRaidArrive,swarmRaidCaptiveTargets,swarmRaidRescueQuote,swarmRaidRescueCapacity,swarmRaidRescue,swarmRaidObserveCustody} from './swarm-raids.js';
import {swarmPhysicalView,swarmPhysicalRegions} from './swarm-physical-view.js';
import {feedingOperationQuote} from './feeding-operations.js';
import {hungerUnificationServiceDemand,hungerUnificationView,hungerUnificationVisible} from './hunger-unification.js';
import {livingOrganismPhysicalConflicts} from './living-organism-conflicts.js';
import {triggeredLivingOrganismCrises} from './living-organism-crises.js';
import {feedingFrontRecordDelivery,feedingFrontProjectCompleted,feedingFrontsQuote} from './feeding-fronts.js';
import {organismPathsProjectFactor,organismPathsProjectReason,organismPathsNativeCompleted} from './organism-paths.js';
import {createLivingOrganismSystems,prepareLivingOrganismRestore,restoreLivingOrganismSystems,livingOrganismAction,livingOrganismTick,livingOrganismView,livingOrganismGuard,livingOrganismEndingText} from './living-organism-systems.js';
import {livingBodyWork,livingBodyWorkReason,livingBodyHeldMaterial,livingBodyNetworkDependencies,livingBodyMoltQuote} from './living-body-network.js';
import {planetaryResponseStrategy,planetaryResponsePlanPreference,planetaryResponseProjectWork} from './planetary-response-network.js';
import {domainUnificationReserved,domainUnificationPopulation,domainUnificationTotals,validateDomainUnificationLinks} from './domain-unification.js';
import {settlementHostedMigrationTick} from './settlement.js';
import {approachAccountView} from './approach-account.js';
import {createInterlockingApproaches,prepareInterlockingApproachesRestore,restoreInterlockingApproaches,interlockingApproachesAction,interlockingApproachesTick,interlockingApproachesView,interlockingApproachesGuard,interlockingApproachesEndingText} from './interlocking-approaches.js';
import {dominionCampaignsNativeCompleted,dominionCampaignsPinnedOperations} from './dominion-campaigns.js';
export const ENGINE_BUILD='20261024-pacing43';
import {createPlanetaryEngagement,restorePlanetaryEngagement,planetaryEngagementAction,planetaryEngagementView,planetaryEngagementTick,planetaryEngagementPending,planetaryEngagementAttention} from './planetary-engagement.js';
import { restoreHumanRegionalServices } from './human-regional-services.js';
import {planetaryProgressionView,planetaryProgressionObjective} from './planetary-progression.js';
import {bodyOperatingQuote} from './body-operation.js?v=20261024-pacing43';
import {planetaryCivilizationAuthorityKey,createPlanetaryCivilization,restorePlanetaryCivilization,planetaryCivilizationAction,planetaryCivilizationTick,planetaryCivilizationView,planetaryCivilizationAccess,planetaryCivilizationModifiers,planetaryCivilizationMigrationConsent,planetaryCivilizationRecordMigration,planetaryCivilizationTransportDanger,planetaryCivilizationEndingAccount,planetaryCivilizationDepartureObligation,planetaryCivilizationEndingText,planetaryCivilizationOperatingRights,planetaryCivilizationQuote} from './civilization-scale.js';
import {createRegionalTransport,restoreRegionalTransport,regionalTransportAction,regionalTransportTick,regionalTransportView,regionalTransportTransitPopulation,regionalTransportTotals,regionalTransportQuote,regionalFleetBuildQuote} from './regional-transport.js';
import {createPlanetaryScale,restorePlanetaryScale,planetaryScaleAction,planetaryScaleTick,planetaryScaleView,planetaryScaleRegions,planetaryScaleJurisdictions,planetaryScalePopulation,planetaryScaleMovePopulation,planetaryScaleIncorporatePeople,planetaryScaleBank,planetaryScaleWorkCapacity,planetaryScaleTakeWork,planetaryScaleHousingCapacity,planetaryScaleRoute,planetaryScaleTakeTransport,planetaryScaleTotals,validatePlanetaryScaleLinks,planetaryScaleQuote} from './planetary-scale.js?v=20261024-pacing43';
import * as earthBaseline from './earth-setting.js';
import {wireHumanCooperationApi,createHumanCooperation,prepareHumanCooperationRestore,finishHumanCooperationRestore,humanCooperationTick,humanCooperationView,humanCooperationAction} from './human-cooperation.js';
import {withRegionalScaleRead,regionalDestructionSnapshotValid,regionalDestructionTerms} from './region-scale.js';
import {CONTESTED_OWNER_KEYS,createContestedPlanet,restoreContestedPlanet,contestedPlanetView,contestedPlanetAction,contestedFreightForecast,contestedFreightTick,contestedFreightEffects,contestedFreightServiceDemand,contestedBodyTick,contestedBodyEffects,contestedBodyGuard,contestedPoliticsTick,contestedPoliticsDecisionReason,contestedPoliticsStrategy,contestedPoliticsPlanPreference,contestedPoliticsCorridorReason,contestedStrategyTick,contestedStrategyGuard,contestedStrategyEffects,contestedStrategyOperationReason,contestedStrategyAccessReason,contestedStrategyHeldMaterial,contestedStrategyNativeCompleted} from './contested-planet.js';
import {createCoexistenceCities,restoreCoexistenceCities,coexistenceCitiesAction,coexistenceCitiesTick,coexistenceCitiesView,coexistenceCitiesEffects,coexistenceCitiesGuard} from './coexistence-cities.js';
import {createCoexistenceBody,restoreCoexistenceBody,coexistenceBodyAction,coexistenceBodyTick,coexistenceBodyView,coexistenceBodyEffects,coexistenceBodyGuard} from './coexistence-body.js';
import {createCoexistenceOccupation,restoreCoexistenceOccupation,coexistenceOccupationAction,coexistenceOccupationTick,coexistenceOccupationView,coexistenceOccupationEffects,coexistenceOccupationGuard,coexistenceOccupationNativeCompleted} from './coexistence-occupation.js';
import {createCoexistenceLives,restoreCoexistenceLives,coexistenceLivesAction,coexistenceLivesTick,coexistenceLivesView} from './coexistence-lives.js';
import {earthPressureNativeQuote,earthPressureNativeActionAllowed,pinnedEarthPressureOperations} from './earth-pressure-native.js';
import {createEarthPolitics,restoreEarthPolitics,earthPoliticsAction,earthPoliticsTick,earthPoliticsView,earthPoliticsEffects,earthPoliticsAccessReason,earthPoliticsResponseSources} from './earth-politics.js';
import {createPredatoryCampaign,restorePredatoryCampaign,predatoryCampaignAction,predatoryCampaignTick,predatoryCampaignView} from './predatory-campaign.js';
import {createEarthPressureStory,restoreEarthPressureStory,earthPressureStoryAction,earthPressureStoryTick,earthPressureStoryView,earthPressureStoryGuard,earthPressureStoryHarvestFactor} from './earth-pressure-story.js';
import {receivedTerritory} from './received-territory.js';
import {receivedHorizons} from './received-horizons.js';
import {createLivingConflict,restoreLivingConflict,livingConflictTick,livingConflictAction,livingConflictView,livingConflictQuote,livingConflictConnectionReason,livingConflictLossQuote,partitionLivingConflictLoss,livingConflictOperationReason,livingConflictResolveOperation,livingConflictHumanStrategy,livingConflictClearanceLossAuthorized} from './living-conflict.js';
import {createPlanetaryDevelopment,restorePlanetaryDevelopment,planetaryDevelopmentDiscoveryPlan,planetaryDevelopmentRecordResearch,planetaryDevelopmentQuote,planetaryDevelopmentAction,planetaryDevelopmentProjectReason,planetaryDevelopmentComplete,planetaryDevelopmentCancel,planetaryDevelopmentLoseSite,planetaryDevelopmentEffects,planetaryDevelopmentHarvestFactor,planetaryDevelopmentDecisionReason,planetaryDevelopmentRecordDeparture,planetaryDevelopmentRecordArrival,planetaryDevelopmentCandidate,planetaryDevelopmentView} from './planetary-development.js';
import {PLANETARY_DEVELOPMENT_DISCOVERIES,PLANETARY_NATIVE_PROJECTS} from './planetary-development-content.js';
import {withMindContinuityProjectionRead,createMindContinuity,restoreMindContinuity,mindContinuityContinueFromSurvivor,mindContinuityCoordinates,mindContinuityControlReason,mindContinuityDecisionReason,mindContinuityLocalSite,mindContinuityLocalAttention,mindContinuityLocalUsedAttention,mindContinuityLocalAllocation,mindContinuityWithLocalInstinct,mindContinuityWithLocalWork,mindContinuityLoseSite,mindContinuityTick,mindContinuityAction,mindContinuityActionQuote,mindContinuityView,mindContinuitySiteCurrent,mindContinuitySiteProjection,mindContinuityForcesProjection,mindContinuityActorProjection,mindContinuityHumanAgendaProjection} from './mind-continuity.js';
import {earthObserversAction,earthObserversActionQuote} from './earth-observers.js';
import {createCivicPowers,restoreCivicPowers,civicPowersAction,civicPowersDecisionReason,civicPowersServiceDemand,civicPowersFunding,civicPowersTick,civicPowersEffects,civicPowersView,civicPowersRequestAccess,civicPowersProtectedExit,civicPowersAccessExtensionReason} from './civic-powers.js';
import {civicPowersProvisionalAccess} from './civic-powers-access.js';
import {createDistributedBody,restoreDistributedBody,distributedBodyOperatingCount,distributedBodyMaintenanceCount,distributedBodyEffects,distributedBodyWorkOrder,distributedBodyWork,distributedBodyWorkReason,distributedBodyTick,distributedBodyAction,distributedBodyPreflight,distributedBodyView,distributedBodySleepCandidate,distributedBodyOrganBusy,distributedBodyLoseSite} from './distributed-body.js';
import {createLivingPlanet,restoreLivingPlanet,livingPlanetTick,livingPlanetEffects,livingPlanetAvailableFeedstock,livingPlanetRecordHarvest,livingPlanetFreight,livingPlanetAction,livingPlanetPreflight,livingPlanetEvidence,livingPlanetView} from './living-planet.js';
import {createHumanAgendas,restoreHumanAgendas,observeHumanAgendas,humanAgendaPlanQuote,humanAgendaObserver,humanAgendaAccess,humanAgendasActionReason,humanAgendasTick,humanAgendasAction,humanAgendaDecisionReason,humanAgendaStrategy,humanAgendaInformation,humanAgendasView} from './human-agendas.js';
import {createLivingEarthStory,restoreLivingEarthStory,livingEarthStoryTick,livingEarthStoryAction,livingEarthStoryGuard,livingEarthStoryView,livingEarthStoryHarvestFactor,livingEarthStoryCommitmentSources} from './living-earth-story.js';
import {lifeAccountView,recordLifeAccountOutcome,validateLifeAccountLossReference} from './life-account.js';
import {hungerIncorporationCommunityExitQuote,hungerIncorporationCommunityExit,hungerIncorporationCommunityResistance,hungerIncorporationActionQuote,hungerIncorporationView,hungerIncorporationFeedQuote,hungerIncorporationDestructionReason,reconcileHungerIncorporationExternalLoss} from './hunger-incorporation.js';
import {hungerPathsReason,hungerPathsTreasuryFloor} from './hunger-paths.js';
export const SAVE_VERSION=35;
const hungerWork=s=>[...baseHungerWork(s),...livingBodyWork(s)];
const hungerWorkReason=(s,j,api)=>livingBodyWork(s).some(x=>x.id===j.id)?livingBodyWorkReason(s,j,api):baseHungerWorkReason(s,j,api);
import {hungerOceanEffects} from './hunger-ocean.js';
import {livingWorldGuidance} from './living-world-guidance.js';
import {hungerCommunitiesEffects} from './hunger-communities.js';
import {validateNamedHouseholdArchives} from './evolution-society.js';
import {hungerMindsUnificationQuote,hungerMindsApplyUnification,hungerMindsDestructionReason} from './hunger-minds.js';
import {livingAreaView} from './living-area.js';
import {bodyPlansView,bodyPlansAction} from './body-plans.js';
import {hungerDomainsQualification,hungerDomainsLostSite,hungerDomainsVesselBusy,hungerDomainsPhysicalCoverage} from './hunger-domains.js';
import {hungerMarineEffects,hungerMarineAccess,hungerMarineFeedingReason,marineRequiresPassage,marinePassageReason,marineRouteEffects,marineColonizationDelivery,marineColonizationReason,marineConsumeFoundingCargo} from './hunger-marine.js';
import {createMicrobialOrigin,restoreMicrobialOrigin,microbialOriginAdult,microbialOriginReason,microbialOriginGather,microbialOriginAction,microbialOriginTick,microbialOriginView,microbialOriginRates,microbialAdultEffects} from './microbial-origin.js';
import {hungerSovereigntyEffects,hungerSovereigntyReason} from './hunger-sovereignty.js';
import {hungerSwarmEffects,hungerSwarmQualification,hungerSwarmLandBusy,hungerSwarmLostSite,hungerSwarmReservedFeedstock} from './hunger-swarm.js';
import {hungerBiosphereEffects,hungerBiosphereEvidence,hungerBiosphereRecordHarvest} from './hunger-biosphere.js';
import {hungerResponseStrategy,hungerResponseOperationReason,hungerResponseActionReason} from './hunger-response.js';
import {earthRoute,EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE,earthSiteDefinition} from './earth-setting.js';
import {createHunger,restoreHunger,hungerView,hungerAction,hungerTick,hungerWork as baseHungerWork,hungerWorkReason as baseHungerWorkReason,hungerBiomassDemands,hungerServiceDemand,hungerSpaceReserved} from './hunger.js';
import {hungerServicesEffects} from './hunger-services.js';
import { endingBody, endingLedger } from './epilogue.js';
import { evolutionConflictsOperationReason, evolutionConflictsWorkCompleted } from './evolution-conflicts.js';
import { evolutionAftermathAllowsEndedAction, evolutionAftermathBlocksOtherEndingAction } from './evolution-aftermath.js';
import { evolutionBodyWork, evolutionBodyWorkReason, evolutionBodyEffects, evolutionBodyBusy } from './evolution-body.js';
import { evolutionRegionsWork, evolutionRegionsProjectReason, evolutionRegionsEffects, evolutionRegionsBiomassDemand, evolutionRegionsServiceDemand } from './evolution-regions.js';
import { evolutionExpeditionsWork, evolutionExpeditionsProjectReason, evolutionExpeditionsMindBusy, evolutionExpeditionsSiteBusy, evolutionExpeditionsLostSite, evolutionExpeditionsHeldMaterial } from './evolution-expeditions.js';
import { createEvolution, restoreEvolution, evolutionView, evolutionAction, evolutionTick } from './evolution.js';
import { createCampaignStories, restoreCampaignStories, campaignStoriesView, campaignStoriesAction, campaignStoriesTick } from './campaign-stories.js';
import { campaignRivalsTick } from './campaign-rivals.js';
import { campaignFrontiersWork, campaignFrontiersProjectReason, campaignFrontiersEffects, campaignFrontiersBiomassDemand, campaignFrontiersServiceDemand, campaignFrontiersProtectedStock } from './campaign-frontiers.js';
import { campaignResidentsEffects } from './campaign-residents.js';
import { campaignCrisesProjectCompleted } from './campaign-crises.js';
import { createExperienceExpansion, restoreExperienceExpansion, experienceExpansionView, experienceExpansionAction, experienceExpansionTick } from './experience-expansion.js';
import { experienceWorldWork, experienceWorldProjectReason, experienceWorldEffects, experienceWorldBiomassDemand, experienceWorldProtectedStock } from './experience-world.js';
import { experienceFinalesHandoff, experienceFinalesAllowsEndedAction, experienceFinalesInAftermath, experienceFinalesProjectCompleted } from './experience-finales.js';
import { createLifeExpansion, restoreLifeExpansion, lifeExpansionView, lifeExpansionAction, lifeExpansionTick, lifeDecisionPending } from './life-expansion.js';
import { lifeBodyWork, lifeBodyWorkReason, lifeBodyEffects as baseLifeBodyEffects } from './life-body.js';
import { lifeWorldWork, lifeWorldProjectReason, lifeWorldEffects, lifeWorldBiomassDemand } from './life-world.js';
import { lifePoliticsHarvestFactor, lifePoliticsFunding } from './life-politics.js';
import { recordHarvestOutput, reconcileHarvestReserve, reconcileHarvestReserves } from './harvest-provenance.js';
import { createRegionalDevelopment, baseRegionalDevelopmentEffects, regionalDevelopmentWork, regionalDevelopmentAttention, regionalServiceDemand, regionalDevelopmentEffects, regionalProjectReason, regionalDevelopmentAction, regionalDevelopmentTick, regionalDevelopmentLostSite, regionalDevelopmentView, restoreRegionalDevelopment } from './regional-development.js';
import { createFederation, federationAction, federationTick, federationView, restoreFederation, federationWork, federationWorkReason, federationFreight, federationEffects, federationMindBusy, federationSiteBusy, federationLostSite, federationPortConsent } from './federation.js';
import { createCivicCommitments, civicCommitmentsTick, civicCommitmentsAction, restoreCivicCommitments } from './civic-commitments.js';
import { waitableProjects, findWaitTarget, selectedWaitBlocker, importantWaitSnapshot, importantWaitChange, waitTargetProgressed, selectedWaitTransition, selectedWaitOutcome } from './project-wait.js';
import { planningView } from './planning.js';
import { fleetConstructionWork, createFleet, fleetAction, fleetQuote, fleetFuseActor, vesselCargoCapacityUsed, fleetTick, fleetView, fleetAttention, fleetWork, fleetJobReason, fleetRenewConstructionConsent, fleetLostSite, fleetMindBusy, fleetActorAttention, fleetVessels, vesselById, withVessel } from './fleet.js';
import { currentVesselId, vesselBodyFor, vesselUpkeep, reconcileLots } from './fleet-state.js';
import { restoreFleet, validateFleetLinks, validateHarvestProvenance } from './fleet-save.js';
import { dominionProtectedPassageReason, createDominion, dominionWork, dominionAttention, dominionSiteBusy, dominionLandBusy, dominionReservedFeedstock, dominionServiceDemand, dominionBiomassDemand, dominionIndustry as baseDominionIndustry, dominionCivicId, dominionProjectReason, dominionAction, dominionTick, dominionQualification, dominionLostSite, dominionView, restoreDominion } from './dominion.js';
import { createConfigurations, configurationsView, configurationsTick, restoreConfigurations, validateConfigurationFleetLinks } from './configurations.js';
import { createDaughterPlans, daughterPlansWork, daughterPlansMindBusy, daughterPlansSiteBusy, daughterPlansServiceDemand, daughterPlanReason, daughterPlansAction, daughterPlansTick, daughterPlansLostSite, fundedArkPermission, bindFundedArk, completeFundedArk, cancelFundedArk, mobilizeFundedArk, daughterPlansView, restoreDaughterPlans } from './daughter-plans.js';
import { transferDaughterHolding } from './governance.js';
import { contestedStrategyDischarge, forceReservationReason, reserveForceGroups, reservedForceStatus, releaseForceGroups, reservedForceClash } from './forces.js';
import { recognitionReason, announceRevelation, investigationDisclosure, conflictRevelation, revelationView } from './revelation.js';
import { adaptationsWork, adaptationsAttention, adaptationProjectReason, adaptationsTick, adaptationsLostSite, validateForceReservationLinks, recruitForActor, launchOperation, operationPreview } from './forces.js';
import { siblingFleetBuildFactor, siblingFleetAccess, siblingInheritedServiceDemand, siblingRivalLandReason, syncSibling, siblingHasSupport, siblingKnows, siblingDefense, siblingMaintenanceFactor, siblingLoseSite, siblingInstitutionEffects, validateSiblingForceLinks } from './sibling.js';
import { createStory, storyTick, storyAction, storyView, restoreStory, STORY_EVENT_CHOICES } from './story.js';
import { transferCivicPopulation, institutionResidentProjectQuote, institutionResidentProject, institutionsActionQuote, createInstitutions, institutionsAction, institutionsTick, institutionsView, restoreInstitutions, institutionsEffects, institutionsProjectAt, institutionsDisrupt, militaryStrategy } from './institutions.js';
import { motherFleetBuildFactor, motherFleetFoundReason, motherFleetFound, motherOwnsPort, motherMaterialBank, createMotherEconomy, motherTick, restoreMotherEconomy, motherHasSupport, motherOperationSupport, motherKnows, motherDefense, motherCapability, motherCanBerth, motherProjectAt, motherDisrupt } from './mother.js';
import { anatomyBuildReason, anatomyEffects, anatomyView, anatomyOrganProfile } from './anatomy.js';
import { initializeOrigin, discoveryPlan, discoveryOperatingReason, recordDiscoveryStart, recordDiscoveryComplete, restoreDiscoveryProvenance, restoreOrigins, originsView } from './origins.js';
import { createProduction, productionAction, productionTick, productionView, restoreProduction } from './production.js';
import { createCoordination, restoreCoordination, coordinationAction, coordinationView, DEFAULT_WORK_ORDER, orderedSupplySites, supplyTarget, concealmentAttention } from './coordination.js';
import { createIdentity, identityTick, identityAction, identityView, restoreIdentity, IDENTITY_EVENT_CHOICES } from './identity.js';
import { createRegionalMobility, regionalMobilityWork, regionalMobilityAttention, regionalMobilityStage, regionalMobilitySiteBusy, regionalMobilityOrganBusy, regionalMobilityTransitDemand, regionalMobilityJobReason, regionalMobilityAction, regionalMobilityTick, regionalMobilityLostSite, regionalMobilityView, restoreRegionalMobility } from './regional-mobility.js';
import { validateEmergencyWithdrawalLinks, createStrategicOperations, strategicWork, strategicAttention, strategicSiteBusy, strategicTransitDemand, strategicJobReason, strategicAction, strategicTick, strategicLostSite, strategicView, restoreStrategicOperations } from './strategic-operations.js';
import { ORGANS as BASE_ORGANS, DISCOVERIES as BASE_DISCOVERIES, CREATURES as BASE_CREATURES, SITES as BASIN_SITES, RESOLUTIONS } from './content.js';
import { LATE_ORGANS, LATE_CREATURES, LATE_DISCOVERIES } from './late-content.js';
import { createSibling, siblingTick, siblingAction, siblingView, siblingComplete, siblingProjectReason, restoreSibling } from './sibling.js';
import { MEGAPROJECTS, createLate, lateAction, lateTick, lateComplete, lateProjectReason, lateView, restoreLate } from './late.js';
import { WORLD_SITES, STAR_SYSTEMS, BLOCS } from './world-content.js';
import { CAMPAIGN_PATTERNS, CAMPAIGN_EVENT_CHOICES, createCampaign, regionalTransition, accessReason, authorityReason as nativeAuthorityReason, obligationAt, campaignAction, completeCampaignProject, chooseCampaignEvent, advanceCampaign, campaignView, campaignCityConsumptionQuote, campaignCityConsumptionReason, campaignCityServiceQuote, campaignCityServiceTerms } from './campaign.js';
import { restoreCampaign } from './campaign-save.js';
import { validateParkedCustody, livingConflictStandingGuardReason,livingConflictReleaseStandingGuard,withdrawLivingConflictOperation, createForces, addGroup, nativeBroodStorageReason, NATIVE_GROUP_RECORD_LIMIT, NATIVE_BODY_STORAGE_LIMIT, groupTotals, groupEffects, groupsAvailable, forcesAttention, forcesFormationAttention, forcesAction, forcesTick, forcesView, restoreForces, loseSiteGroups, loseArkGroups } from './forces.js';
import { governanceAccessExtensionQuote, createGovernance, daughterAt, governanceEffects, daughterContributionLimit, governanceAction, governanceTick, governanceView, restoreGovernance, daughterLostSite, governanceLostSite, canTransit, agreementAccess, resolveContinuity, governanceAttention, governanceDemand, landUseReason, territorialAccess, waterServiceAgreement, createWaterServiceAgreement, bindConstructionConsent, constructionConsentReason } from './governance.js';
import { createMobility, mobilityAction, mobilityTick, mobilityView, mobilityAttention, mobilityJobReason, mobilityLostSite, mobilityLostArk, restoreMobility, mobilityCapacity, mobilityUpkeep, mobilityEcology, mobilityOrganBusy, mobilitySiteBusy } from './mobility.js';
import { settlementUnificationQuote, settlementUnificationCommit, validateSettlementUnification, createSettlements, settlementAction, settlementTick, settlementView, restoreSettlements, settlementAttention, settlementDemand, settlementServiceDemand, settlementBiomassDemand, settlementSupportFraction, settlementHabitatCapacity, settlementLostSite, collectiveSettlement } from './settlement.js';
import { createDescendants, descendantsAction, descendantsTick, descendantsView, restoreDescendants, descendantsAttention, descendantsWork, descendantsProjectReason, descendantsSiteBusy, descendantsLostSite, resetDescendantProof, descendantPolicy, descendantsQualification } from './descendants.js';
import { commissioningView, commissioningTick, resetCommissioning } from './continuation.js';
const ORGANS = [...BASE_ORGANS, ...LATE_ORGANS];
const CREATURES = [...BASE_CREATURES, ...LATE_CREATURES];
const DISCOVERIES = [...BASE_DISCOVERIES, ...CAMPAIGN_PATTERNS, ...LATE_DISCOVERIES, ...PLANETARY_DEVELOPMENT_DISCOVERIES];
const SITES = [...BASIN_SITES.map(d=>({...d,act:1,owner:d.id==='city'?'cities':null,population:d.id==='city'?(d.population??180):0,industry:d.id==='city'?12:0,neighbors:[...d.neighbors,...(d.id==='ridge'?['uplands']:d.id==='city'?['coast']:[])],connections:[...d.connections,...(d.id==='ridge'?['uplands']:d.id==='city'?['coast']:[])]})),...WORLD_SITES,...STAR_SYSTEMS];
export { ORGANS, DISCOVERIES, CREATURES, SITES, RESOLUTIONS };

export const LOCAL_RESERVES=Object.freeze([40,60,80,120,180,200,240,500,1000,3000,6000]);
const DT=.25;
const worldDecisionPending=s=>planetaryEngagementPending(s)||lifeDecisionPending(s)||!!s.livingEarthStory?.pending||!!s.earthPressureStory?.pending;
const byId=(list,id)=>list.find(item=>item.id===id);
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const counts=()=>Object.fromEntries(ORGANS.map(o=>[o.id,0]));
const tissue=()=>Object.fromEntries(ORGANS.map(o=>[o.id,[]]));
const ok=(message='')=>({ok:true,message});
const no=message=>({ok:false,message});
const known=(s,id)=>s.discoveries.includes(id);
// A living root can belong to an autonomous mind. Physical simulation includes
// it, while player material, capabilities and decisions use commanded sites only.
const rooted=s=>s.sites.filter(site=>site.owned);
const owned=s=>rooted(s).filter(site=>!daughterAt(s,site)&&mindContinuityCoordinates(s,site));
const authorityReason=(s,t)=>nativeAuthorityReason(s,t)||mindContinuityControlReason(s,t);
const hasHeart=site=>site.core||site.organs.heart>0||site.organs.stellar_heart>0;
const home=s=>s.sites.find(site=>site.owned&&site.core&&!authorityReason(s,site))||s.sites.find(site=>site.owned&&hasHeart(site)&&!authorityReason(s,site))||owned(s)[0];
const total=s=>owned(s).reduce((sum,site)=>sum+site.biomass,0);
// Pure readings may be reused only while one view or opening forecast is
// being built. Nothing survives a command, a fixed step, or another getView.
// Vessel aliases and local-mind contexts must never share derived readings.
const readPhases=new WeakMap();
// Attention is an opening-quarter-step allocation, like forecast work rates.
// Never persist this budget or let it survive a command/native step boundary.
const nativeAttentionSnapshots=new WeakMap();
function withReadPhase(s,read){
  if(readPhases.has(s))return read();
  readPhases.set(s,new Map());
  try{return read();}finally{readPhases.delete(s);}
}
function readValue(s,key,read){
  const phase=readPhases.get(s);if(!phase)return read();
  const vessel=s.late?.ark,local=mindContinuityLocalSite(s);
  if(!phase.has(vessel))phase.set(vessel,new Map());
  const contexts=phase.get(vessel);if(!contexts.has(local))contexts.set(local,new Map());
  const values=contexts.get(local);if(!values.has(key))values.set(key,read());
  return values.get(key);
}
// All quotes within one immutable view share current regional projections.
const regionalRead=s=>readValue(s,'planetaryScaleRegions',()=>planetaryScaleRegions(s));
const jurisdictionRead=s=>readValue(s,'planetaryScaleJurisdictions',()=>planetaryScaleJurisdictions(s));
// Definitions with zero contribution never need a per-site operating query.
const fueledOrgans=ORGANS.filter(o=>o.fuel),attentionOrgans=ORGANS.filter(o=>o.attentionSupply),rateOrgans=ORGANS.filter(o=>o.rate),regenOrgans=ORGANS.filter(o=>o.regen),transportOrgans=ORGANS.filter(o=>o.transport);
const fuelDemand=(s,site)=>fueledOrgans.reduce((sum,o)=>sum+o.fuel*distributedBodyOperatingCount(s,site,o.id),0);
const fuelRatio=(s,site)=>{const demand=fuelDemand(s,site);return demand>0?Math.min(1,site.biomass/(demand*DT)):1;};
const structureEffect=(site,key)=>(site.structures||[]).reduce((n,x)=>n+(byId(MEGAPROJECTS,x.id)?.[key]||0),0);
const viableArk=s=>fleetVessels(s).some(v=>v.controllerId==='player'&&v.body.built&&v.body.biomass>0);
const centralAttention=s=>nativeAttentionSnapshots.get(s)?.homeCapacity??nativeAttentionSnapshots.get(s)?.capacity??readValue(s,'centralAttention',()=>planetaryCognitionAttentionSupply(s,campaignApi)+(legacyCommandSurvives(s,campaignApi)?Math.floor(1+owned(s).filter(site=>!authorityReason(s,site)).reduce((n,site)=>n+distributedBodyOperatingCount(s,site,'cortex')*2+structureEffect(site,'attentionSupply')+attentionOrgans.reduce((v,o)=>v+o.attentionSupply*distributedBodyOperatingCount(s,site,o.id)*(o.fuel?fuelRatio(s,site):1),0),0)):0));
const attention=s=>mindContinuityLocalSite(s)?mindContinuityLocalAttention(s,mindContinuityLocalSite(s)):centralAttention(s);
function operatingQuoteAt(s,site){
  // Repeated support/defense consumers share only this immutable read phase.
  // Exact site identity prevents a proposed/overlaid site borrowing a quote.
  // Native actions outside a read phase always recompute after any mutation.
  if(!readPhases.has(s))return computeOperatingQuoteAt(s,site);
  const quotes=readValue(s,'operatingQuoteAt',()=>new WeakMap());
  if(!quotes.has(site))quotes.set(site,computeOperatingQuoteAt(s,site));
  return quotes.get(site);
}
function computeOperatingQuoteAt(s,site){const body=lifeBodyEffects(s,site),world=combinedExperienceWorldEffects(s,site),planetary=planetaryDevelopmentEffects(s,site);return bodyOperatingQuote(s,site,{supplyBonus:coexistenceCitiesEffects(s,site,campaignApi).supply+body.supply+world.supply+governanceEffects(s,site).supply+federationEffects(s,site).supply+institutionsEffects(s,site).supply,maintenanceBonus:predatoryFinaleMaintenance(s,site)+predatoryGrowthEffects(s,site).maintenance+localHabitatUpkeep(s,site)+planetary.maintenance+distributedBodyEffects(s,site).maintenance+hungerOceanEffects(s,site).maintenance+hungerSwarmEffects(s,site).maintenance+body.maintenance,organMaintenanceMultiplier:planetary.organMaintenanceMultiplier,maintenanceMultiplier:hungerSovereigntyEffects(s,site).maintenanceMultiplier*microbialAdultEffects(s,site.id).maintenanceMultiplier,mobileEnergy:localGroups(s,site.id).energy});}
// A first body has no armor yet, but it can still hold on to the ground.
const tendrilHold=(s,site)=>s.campaign?.act===1&&s.microbialOrigin?.stage==='emerged'&&s.microbialOrigin.siteId===site.id?Math.min(4,distributedBodyOperatingCount(s,site,'feeder'))*.25:0;
// Bracing is normally studied first. A first body does it by instinct once soldiers are on the way.
const canBrace=(s,site)=>known(s,'defense')||tendrilHold(s,site)>0&&(s.forces?.operations||[]).some(o=>o.communityRoute&&o.targetId===site.id&&['moving','fighting'].includes(o.status));
const defenseAt=(s,site)=>{
  const mobile=localGroups(s,site.id),fuel=fuelRatio(s,site),body=lifeBodyEffects(s,site),world=combinedExperienceWorldEffects(s,site),planetary=planetaryDevelopmentEffects(s,site);
  const {maintenance,supply}=operatingQuoteAt(s,site);
  return Math.max(0,(ORGANS.reduce((n,o)=>n+(o.defense||(o.id==='shell'?3:0))*distributedBodyOperatingCount(s,site,o.id)*(o.fuel?fuel:1),0)+hungerSwarmEffects(s,site).defense+body.defense+world.defense+mobile.defense+institutionsEffects(s,site).defense+(s.defenseBoost>0&&s.defenseSiteId===site.id?3:0)+tendrilHold(s,site))*predatoryGrowthEffects(s,site).defenseMultiplier*planetary.defenseMultiplier*(microbialAdultEffects(s,site.id).defenseMultiplier??1)*Math.min(1,supply/(maintenance||1)));
};
function dominionIndustry(s,t,api={}){return api===campaignApi?readValue(s,`dominionIndustry:${t?.id}`,()=>computeDominionIndustry(s,t,api)):computeDominionIndustry(s,t,api);}
function computeDominionIndustry(s,t,api){const q=baseDominionIndustry(s,t,api);if(contestedStrategyAccessReason(s,{actorId:'player',siteId:t?.id,purpose:'production'}))return {...q,player:0};const part=q.civic*hungerSovereigntyEffects(s,t).industryTransferShare;return{...q,player:q.player+part,civic:q.civic-part};}
const operationAttention=s=>forcesAttention(s);
const activeColonyWorkDemands=s=>colonyFieldsWorkDemands(s).filter(j=>colonyFieldWorkFactor(s,j.id)>0);
function legacyAttentionDemand(s){return readValue(s,'legacyAttentionDemand',()=>{const work=fn=>fn(s).reduce((n,j)=>n+j.attention,0);return {
 projects:s.projects.reduce((n,p)=>n+p.attention,0),
 agreements:planetaryEngagementAttention(s)+work(federationWork)+governanceAttention(s)+work(daughterPlansWork),
 transport:mobilityAttention(s)+fleetAttention(s)+regionalMobilityAttention(s)+strategicAttention(s),
 settlements:settlementAttention(s),descendants:descendantsAttention(s),government:regionalDevelopmentAttention(s)+dominionAttention(s),
 adaptations:work(activeColonyWorkDemands)+work(colonyObjectiveWorkDemands)+work(forceRecoveryWorkDemands)+work(foodVulnerabilityWorkDemands)+Object.values(s.planetaryNeuralHarvest?.nodes||{}).filter(r=>r.siteId&&(r.broods||[]).length).length+(s.hiveMutations?.jobs||[]).length+distributedBodyWork(s).filter(j=>mindContinuityCoordinates(s,j.siteId)).reduce((n,j)=>n+j.attention,0)+work(hungerWork)+work(evolutionBodyWork)+work(evolutionRegionsWork)+work(evolutionExpeditionsWork)+work(campaignFrontiersWork)+work(experienceWorldWork)+work(lifeBodyWork)+work(lifeWorldWork)+adaptationsAttention(s),
 operations:operationAttention(s)+forcesFormationAttention(s),concealment:concealmentAttention(s)};});}
const centralUsedAttention=s=>nativeAttentionSnapshots.get(s)?.homeDemand??nativeAttentionSnapshots.get(s)?.used??readValue(s,'centralUsedAttention',()=>planetaryCognitionAttentionDemand(s,campaignApi)+Object.values(legacyAttentionDemand(s)).reduce((a,b)=>a+b,0));
const usedAttention=s=>mindContinuityLocalSite(s)?mindContinuityLocalUsedAttention(s,mindContinuityLocalSite(s)):centralUsedAttention(s);
const allowAttentionOverextension=s=>!!s.planetaryInvasion||Object.keys(s.planetaryNeuralHarvest?.nodes||{}).length>0;
// One pure projection shares nested demand, authority and route readings. The
// scope ends before any native work mutates fuel, tissue or connectivity.
function planetaryAttentionState(s){return nativeAttentionSnapshots.get(s)??withReadPhase(s,()=>readValue(s,'planetaryAttentionState',()=>planetaryCognitionAttention(s,{capacity:centralAttention(s),used:centralUsedAttention(s),legacyDemandByCategory:legacyAttentionDemand(s)},campaignApi)));}

const pending=(s,kind,id,siteId)=>s.projects.filter(p=>p.kind===kind&&p.target===id&&(!siteId||p.siteId===siteId)).length;
const costFor=(s,d,site)=>Math.ceil(d.cost*Math.pow(1.25,(site?.organs[d.id]||0)+pending(s,'build',d.id,site?.id)+livingBodyWork(s).filter(j=>j.siteId===site?.id&&j.target===d.id).length));
const rootCost=(s,site)=>marineColonizationDelivery(s,site)?0:site.owner?(s.campaign.policies.authority==='rule'?300:s.campaign.policies.authority==='tribute'?180:80):80;
function sync(s){const sites=owned(s);s.biomass=sites.reduce((sum,site)=>sum+site.biomass,0);s.organs=counts();const ids=Object.keys(s.organs);for(const site of sites)for(const id of ids)s.organs[id]+=site.organs[id];s.creatures=groupTotals(s);}
function localGroups(s,siteId){
  // Hostile reintegration formations live on carried supply. They never power
  // or defend the daughter body they are attacking.
  const hostile=new Set((s.forces.reservations||[]).filter(r=>r.kind==='reintegration'&&r.siteId===siteId&&daughterAt(s,siteId)).flatMap(r=>r.groupIds));
  const localState=hostile.size?{...s,forces:{...s.forces,groups:s.forces.groups.filter(g=>!hostile.has(g.id))}}:s;
  const effects={...groupEffects(localState,siteId)};
  for(const daughter of [daughterAt(s,byId(s.sites,siteId))].filter(Boolean)){
    const other=groupEffects(localState,siteId,daughter.id);
    for(const key of ['energy','defense','gather','transport','scout','envoy','bodies'])effects[key]=(effects[key]||0)+(other[key]||0);
  }
  return effects;
}
function freeGroup(s,formId,siteIds){return groupsAvailable(s,'player',formId).find(g=>g.readiness>=.25&&g.location.kind==='site'&&siteIds.includes(g.location.siteId)&&!authorityReason(s,byId(s.sites,g.location.siteId)));}
function assignedGroupReason(s,p){
  if(!p.groupId)return 'This assignment needs a locally available group. Cancel and assign a new scout or envoy.';
  const group=s.forces.groups.find(g=>g.id===p.groupId);
  if(!group||group.actorId!=='player'||!group.capital.length)return 'The assigned group has been lost or changed command.';
  if(group.location.kind!=='site'||group.readiness<.25)return 'The assigned group must be stationed and ready.';
  const site=byId(s.sites,group.location.siteId);
  if(p.kind==='explore'&&!byId(s.sites,p.target).neighbors.includes(site.id))return 'The scout is no longer beside the target region.';
  if(p.kind==='treaty'&&site.owner!==p.target)return 'The envoy must remain with the institution during negotiations.';
  return '';
}
function note(s,text,tone='normal'){s.log.push({id:++s.serial,time:s.elapsed,text,tone});if(s.log.length>250)s.log.shift();}

export function createGame(originId='hollow',{initializeLife=true,initializeMicrobial=true,earthCensusProfile=EARTH_CENSUS_PROFILE,scenarioId='glacier'}={}){
  const scenario=STARTING_SCENARIOS.find(x=>x.id===scenarioId);if(!scenario)throw Error('Choose a defined starting scenario.');if(scenarioId!=='glacier'){originId=scenario.originId;initializeMicrobial=false;}
  if(![EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE].includes(earthCensusProfile))throw new Error('Choose a supported Earth scenario profile.');
  const s={version:SAVE_VERSION,planetaryInvasion:null,planetaryMetabolism:null,planetaryTheaters:null,planetaryWar:null,planetaryNuclear:null,planetaryNeuralHarvest:null,planetaryCognition:null,earthCensusProfile,earthScenario:"antarctic-2040",federation:createFederation(),civicCommitments:createCivicCommitments(),regionalDevelopment:createRegionalDevelopment({earthCensusProfile}),dominion:createDominion(),configurations:createConfigurations(),daughterPlans:createDaughterPlans(),story:createStory(),institutions:createInstitutions(),lineage:createMotherEconomy(),production:createProduction(),coordination:createCoordination(),identity:createIdentity(),regionalMobility:createRegionalMobility(),strategicOperations:createStrategicOperations(),settlements:createSettlements(),descendants:createDescendants(),campaign:createCampaign(),sibling:createSibling(),late:createLate(),forces:createForces(),governance:createGovernance(),mobility:createMobility(),name:'The unnamed',elapsed:0,biomass:12,totalGathered:0,exposure:0,trust:0,speed:1,paused:false,selectedSite:'hollow',stance:'balanced',organs:counts(),
    // health is a fraction; brownout is consecutive maintenance-deficit seconds.
    // structures/infrastructureCost hold separately constructed project assets.
    sites:SITES.map(d=>({...structuredClone(earthSiteDefinition(d,{earthCensusProfile})),owned:d.id==='hollow',discovered:d.id==='hollow',core:d.id==='hollow',biomass:d.id==='hollow'?12:0,organs:counts(),organCosts:tissue(),reserve:120,ruined:false,importPriority:false,health:1,brownout:0,structures:[],infrastructureCost:0})),
    projects:[],discoveries:[],creatures:Object.fromEntries(CREATURES.map(c=>[c.id,0])),log:[],event:null,ending:null,
    actors:{directorate:{awareness:false,pressure:0,investigation:0,assault:0,defeated:false,supplies:80,knownSites:[]},cities:{relation:'Unknown',pact:false,supplied:0,pactUptime:0,arrears:0}},
    stats:{gathered:0,spent:0,recovered:0,lost:0,branchesLost:0,assaultsSurvived:0,agreements:0},flags:{},serial:0,_carry:0,tradeCooldown:0,defenseBoost:0,defenseSiteId:null,motherContact:false};
  s.fleet=createFleet(s.late.ark);
  note(s,'Warmth above. Movement beyond the wall. You are smaller than the hunger.','story');const initialized=initializeOrigin(s,originId);if(!initialized.ok)throw new Error(initialized.message);createLifeExpansion(s,initializeLife);createExperienceExpansion(s);createCampaignStories(s);createEvolution(s);createHunger(s);s.livingPlanet=createLivingPlanet(s);s.livingEarthStory=createLivingEarthStory(s);s.humanAgendas=createHumanAgendas(s,campaignApi);s.distributedBody=createDistributedBody(s);s.civicPowers=createCivicPowers(s);s.mindContinuity=createMindContinuity(s);s.planetaryDevelopment=createPlanetaryDevelopment(s);s.planetaryScale=createPlanetaryScale(s);s.regionalTransport=createRegionalTransport();s.planetaryCivilization=createPlanetaryCivilization(s);s.planetaryEngagement=createPlanetaryEngagement();s.livingConflict=createLivingConflict(s);s.earthPolitics=createEarthPolitics(s);s.predatoryCampaign=createPredatoryCampaign(s);s.earthPressureStory=createEarthPressureStory(s);s.microbialOrigin=initializeMicrobial?createMicrobialOrigin(s):restoreMicrobialOrigin(undefined,s,true);s.coexistenceCities=createCoexistenceCities(s);s.coexistenceBody=createCoexistenceBody(s);s.coexistenceOccupation=createCoexistenceOccupation(s);s.coexistenceLives=createCoexistenceLives(s);createContestedPlanet(s);createHumanCooperation(s);createInterlockingApproaches(s);createLivingOrganismSystems(s);s.swarmRaids=createSwarmRaids(s);s.encounterConsumption=null;s.openingGuidance=createOpeningGuidance();s.predatoryGrowth=createPredatoryGrowth();s.hiveMutations=createHiveMutations(s);s.foodVulnerability=createFoodVulnerability();if(initializeMicrobial){s.localHabitat=createLocalHabitat(s);s.communityHunting=createCommunityHunting(s);}s.colonyFields=createColonyFields();s.colonyHumanResponse=createColonyHumanResponse(s);s.worldNews=createWorldNews(s);s.campaignMemory=createCampaignMemory(s);s.colonyDoctrines=createColonyDoctrines();s.advanceUntil=createAdvanceUntil();s.planetaryRouteWindows=createPlanetaryRouteWindows(s);seedCampaignFoodSources(s);return initializeStartingScenario(s,scenarioId);
}
function prerequisites(s,list=[]){
  for(const id of list){if(byId(ORGANS,id)){if(!owned(s).some(t=>distributedBodyOperatingCount(s,t,id)>0))return `Grow or wake ${byId(ORGANS,id).name.toLowerCase()} first.`;}
    else if(!known(s,id))return `Discover ${byId(DISCOVERIES,id)?.name||id} first.`;}
  return '';
}
function projectRequirements(s,cost,site,slots=1){
  return [
    {id:'life',category:'Access',label:'This life has ended.',met:!s.ending},
    {id:'event',category:'Access',label:'Answer the moment before you.',met:!s.event},
    {id:'root',category:'Access',label:'Establish a root here first.',met:!!site?.owned},
    {id:'withdrawal',category:'Commitment',label:'Finish or abort the organized withdrawal before making another commitment here.',met:!site||!strategicSiteBusy(s,site.id)},
    {id:'differentiation',category:'Commitment',label:'Finish or cancel this body’s differentiation before committing its anatomy.',met:!site||!descendantsSiteBusy(s,site.id)},
    {id:'authority',category:'Access',label:site?authorityReason(s,site)||'The funding reserve is under your command.':'A commanded funding reserve is required.',met:!!site&&!authorityReason(s,site)},
    {id:'delegating',category:'Commitment',label:'This region is preparing to transfer authority to a daughter.',met:!s.projects.some(p=>p.kind==='delegate'&&p.siteId===site?.id)},
    {id:'attention',category:'Attention',label:`Needs ${slots} free attention. Finish a project, or park an idle local body in Operations to free formation attention before growing a nerve chamber.`,met:allowAttentionOverextension(s)||usedAttention(s)+slots<=attention(s)},
    {id:'material',category:'Material',label:`Needs ${cost} biomass at ${site?.name||'the funding site'} (${Math.floor(site?.biomass||0)} stored).`,met:!!site&&site.biomass+1e-8>=cost},
  ];
}
function projectReason(s,cost,site,slots=1){return projectRequirements(s,cost,site,slots).find(r=>!r.met)?.label||'';}
function organGrowthAccessReason(s,site,id){
  if(!site?.owner||territorialAccess(s,site))return '';
  if(site.administration==='rule'&&s.forces.occupations.some(o=>o.siteId===site.id&&o.actorId==='player'))return '';
  if(civicPowersProvisionalAccess(s,site.owner,site.id,'local-works'))return civicPowersDecisionReason(s,'build',{siteId:site.id,id},campaignApi);
  return 'Restore the local access agreement before growing new anatomy on this institution’s land.';
}
function projectAuthorityReason(s,p){
  const site=byId(s.sites,p.siteId),authority=authorityReason(s,site);
  if(p.kind==='build'&&p.target==='ark'&&p.fundingSiteId){const permission=fundedArkPermission(s,p.siteId,campaignApi,p.id),source=byId(s.sites,p.fundingSiteId);return !permission?'Restore the exact funded ark agreement and its local service.':!source?.owned||authorityReason(s,source)?'Restore command of the named funding source.':'';}
  if(p.kind==='megaproject'&&p.fundingSiteId){
    const source=byId(s.sites,p.fundingSiteId);
    if(!source?.owned||authorityReason(s,source))return 'The agreed funding source is no longer under your command.';
    if(!canTransit(s,site)||!route(s,source.id,site.id))return 'The agreed supply corridor is interrupted.';
    return constructionConsentReason(s,p);
  }
  return authority||(p.kind==='build'&&p.target!=='ark'?organGrowthAccessReason(s,site,p.target):'')||((p.kind==='build'&&p.target==='ark'||p.kind==='megaproject')?constructionConsentReason(s,p):'');
}
function buildReason(s,d,site){const guard=contestedCommandGuard(s,'build',{id:d.id,siteId:site?.id});if(guard)return guard;const permission=d.id==='ark'&&fundedArkPermission(s,site?.id,campaignApi);if(permission){return (d.act||1)>s.campaign.act?`This anatomy belongs to Act ${d.act}.`:prerequisites(s,d.requires)||anatomyBuildReason(s,site,d.id)||projectReason(s,costFor(s,d,site),byId(s.sites,permission.sourceId),d.attention); }return (d.act||1)>s.campaign.act?`This anatomy belongs to Act ${d.act}.`:(mobilityOrganBusy(s,site?.id,d.id)||regionalMobilityOrganBusy(s,site?.id,d.id))?'Finish or cancel the transition of this anatomy first.':prerequisites(s,d.requires)||projectReason(s,costFor(s,d,site),site,d.attention)||anatomyBuildReason(s,site,d.id)||organGrowthAccessReason(s,site,d.id)||(d.id==='ark'?landUseReason(s,site,'ark'):'')||((site.organs[d.id]||0)+pending(s,'build',d.id,site.id)>=12?'This site has enough of this organ.':'');}
function discoveryBaseReason(s,d){return known(s,d.id)?'Already part of you.':(d.act||1)>s.campaign.act?`This pattern belongs to Act ${d.act}.`:s.projects.some(p=>p.kind==='research'&&p.target===d.id)?'Already being discovered.':prerequisites(s,d.requires);}
function discoveryReason(s,d,routeId=null){const plan=discoveryPlan(s,d,campaignApi,routeId);return discoveryBaseReason(s,d)||plan.reason||projectReason(s,plan.cost,home(s),plan.attention);}
function operatingProjectReason(s,p,site){
 if(p.kind==='creature'){
  const support=p.target==='scout'?distributedBodyOperatingCount(s,site,'senses')>0?'':'Wake local listening tissue to continue this scout.':['nursery','mobile_nursery','void_nursery'].some(id=>distributedBodyOperatingCount(s,site,id)>0)?'':'Wake a local nursery to continue this brood.';
  return support||nativeBroodStorageReason(s,p.target,site.id,false);
 }
 if(p.kind==='explore'&&!owned(s).some(t=>distributedBodyOperatingCount(s,t,'senses')>0))return 'Wake listening tissue to continue exploration.';
 if(p.kind==='research')return discoveryOperatingReason(s,p,campaignApi);
 return '';
}
function creatureReason(s,d,site){const mutationReason=hiveMutationExpressionReason(s,'creature',d.id);if(mutationReason)return mutationReason;const guard=contestedCommandGuard(s,'creature',{id:d.id,siteId:site?.id});if(guard)return guard;return (d.act||1)>s.campaign.act?`This body belongs to Act ${d.act}.`:prerequisites(s,d.requires)||projectReason(s,d.cost,site,d.attention)||(d.id==='scout'?!distributedBodyOperatingCount(s,site,'senses')?'Grow listening tissue at this location first.':'':!['nursery','mobile_nursery','void_nursery'].some(id=>distributedBodyOperatingCount(s,site,id)>0)?'Grow a nursery at this location first.':'')||nativeBroodStorageReason(s,d.id,site.id);}
export function quoteSiteOrder(s,kind,siteId){return withReadPhase(s,()=>{
 const site=byId(s.sites,siteId),payer=home(s);if(!site||!['explore','colonize'].includes(kind))return {ok:false,reason:'Choose a known local order.'};
 const reason=siteReason(s,site,kind);return {ok:!reason,reason,cost:kind==='explore'?15:rootCost(s,site),duration:kind==='explore'?25:45,payerId:payer?.id,payerName:payer?.name,targetId:site.id,targetName:site.name,marineCargo:kind==='colonize'&&!!marineColonizationDelivery(s,site)};
});}
function siteReason(s,site,kind){
  if(site.owned)return 'Already part of your body.';
  if(site.act===5)return 'Reach this world with a provisioned ark in Horizons. A root cannot grow across empty space.';
  if((site.act||1)>s.campaign.act)return `Reach Act ${site.act} before extending into this place.`;
  if(kind==='explore'){
    if(site.discovered)return 'Already explored.';
    if(!owned(s).some(t=>distributedBodyOperatingCount(s,t,'senses')>0))return 'Wake or grow listening tissue first.';
    if(!freeGroup(s,'scout',site.neighbors.filter(id=>!marineRequiresPassage(byId(s.sites,id),site))))return 'Move an available, ready Farwalker to an adjacent location. Scouts can explore only from where they are.';
  }else{
    const promise=siblingRivalLandReason(s,site);if(promise)return promise;
    if(site.owner==='sibling')return 'Bracken owns this body. Negotiate a sibling pact or fusion; occupation cannot appropriate another mind.';
    if(accessReason(s,site))return accessReason(s,site);
    if(!site.discovered)return 'Explore this place first.';
    if(!known(s,'rooting'))return 'Discover More than one body first.';
    if(!marineColonizationDelivery(s,site)&&!site.neighbors.some(id=>!marineRequiresPassage(byId(s.sites,id),site)&&byId(s.sites,id).owned&&canTransit(s,byId(s.sites,id))&&route(s,home(s)?.id,id)))return 'Establish an adjacent root with an agreed route from your primary heart first.';
    if(site.id==='city'&&!known(s,'language'))return 'Learn the visitors’ language before claiming access.';
  }
  if(s.projects.some(p=>p.kind===kind&&p.target===site.id))return 'Already underway.';
  return projectReason(s,kind==='explore'?15:rootCost(s,site),home(s));
}
function colonizeProjectReason(s,p){
  const target=byId(s.sites,p.target);
  const promise=siblingRivalLandReason(s,target);if(promise)return promise;
  if(target.owned)return 'This territory already contains your anatomy. Cancel this redundant expansion.';
  if(target.owner==='sibling')return 'Bracken has established a body here. Existing ownership must be respected.';
  if(p.marinePassageId){const delivery=marineColonizationDelivery(s,target);if(!delivery||delivery.id!==p.marinePassageId)return 'The exact delivered body and founding cargo must remain at this shore.';const why=marineColonizationReason(s,target);if(why)return why;}
  if(!p.marinePassageId&&!target.neighbors.some(id=>!marineRequiresPassage(byId(s.sites,id),target)&&byId(s.sites,id).owned&&canTransit(s,byId(s.sites,id))&&route(s,p.siteId,id)))return 'The agreed route to this region has been lost.';
  if(p.administration==='rule'&&target.owner)return 'Foreign territory must be secured by a supplied operation. Cancel this old root project and allocate local forces.';
  if(target.owner&&p.administration!=='rule'&&!territorialAccess(s,target)&&!civicPowersProvisionalAccess(s,target.owner,target.id,'service-foothold'))return 'The access treaty or exact service foothold is no longer in force.';
  return '';
}
function resolutionReason(s,d,forProject=false){
  if(s.campaign.path)return 'Your regional choice already shapes the wider campaign.';
  if(!forProject&&s.projects.some(p=>p.kind==='resolve'))return 'Your future is already taking shape.';
  const sites=owned(s),hearts=sites.filter(hasHeart).length;
  if(sites.length<3)return 'Establish roots in at least three locations.';
  if(hearts<2)return 'Grow a reserve heart at another site.';
  if(d.id==='partnership'){
    if(!known(s,'symbiosis'))return 'Discover A useful kind of monster.';
    if(!s.actors.cities.pact)return 'Accept the Free Cities water agreement.';
    if(s.actors.cities.pactUptime<120)return `Sustain the agreement for ${Math.ceil(120-s.actors.cities.pactUptime)} more seconds.`;
    if(s.trust<45)return 'Build 45 trust through gifts and reliable service.';
    if(!freeGroup(s,'envoy',['city']))return 'Station an available, ready envoy at Saint Orison to represent your agreement.';
  }else if(d.id==='dominion'){
    if(!known(s,'sovereignty'))return 'Discover An answer of your own.';
    if(s.creatures.warden<3)return 'Grow three wardens to hold your borders.';
    if(owned(s).reduce((n,t)=>n+distributedBodyOperatingCount(s,t,'shell'),0)<2)return 'Grow two armored mantles.';
    if(!s.stats.assaultsSurvived)return 'Survive the Directorate confrontation first. Reveal yourself when prepared.';
  }else{
    if(!known(s,'mobility'))return 'Discover Carry the hollow with you.';
    if(!byId(s.sites,'ridge').owned)return `Establish a root at ${byId(s.sites,'ridge')?.name||'the known relay site'}.`;
    if(!owned(s).some(t=>distributedBodyOperatingCount(s,t,'nursery')>0))return 'Wake or grow a brood nursery.';
    if(owned(s).reduce((n,t)=>n+distributedBodyOperatingCount(s,t,'collector'),0)<3)return 'Grow three collector crowns for an independent metabolism.';
  }
  return forProject?'':projectReason(s,d.cost,home(s),2);
}
function searchMindRoute(s,from,to){
  const queue=[[from]],seen=new Set([from]);
  while(queue.length){const path=queue.shift(),tail=path.at(-1);if(tail===to)return path;for(const id of byId(s.sites,tail).neighbors){if(byId(s.sites,tail).act===5||byId(s.sites,id).act===5)continue;if(!seen.has(id)&&!livingConflictConnectionReason(s,tail,id)&&!marineRouteEffects(s,byId(s.sites,tail),byId(s.sites,id)).blocked&&byId(s.sites,id).owned&&canTransit(s,byId(s.sites,id))){seen.add(id);queue.push([...path,id]);}}}return null;
}
function rawMindRoute(s,from,to){
  if(!readPhases.has(s))return searchMindRoute(s,from,to);
  if(from===to)return [from];
  // Every target shares the same directed reachability during this immutable
  // opening read. Preserve BFS neighbor order, but retain parent links rather
  // than allocate every partial path again for every destination.
  const parents=readValue(s,`mindRouteTree:${from}`,()=>{
    const sites=readValue(s,'mindRouteSites',()=>new Map(s.sites.map(t=>[t.id,t])));
    const neighbors=readValue(s,'mindRouteNeighbors',()=>new Map());
    const parents=new Map([[from,null]]),queue=[from];
    for(let next=0;next<queue.length;next++){
      const tail=queue[next],source=sites.get(tail);
      if(!neighbors.has(tail))neighbors.set(tail,source.act===5?[]:source.neighbors.filter(id=>{
        const target=sites.get(id);
        return target.act!==5&&!livingConflictConnectionReason(s,tail,id)&&!marineRouteEffects(s,source,target).blocked&&target.owned&&canTransit(s,target);
      }));
      for(const id of neighbors.get(tail))if(!parents.has(id)){parents.set(id,tail);queue.push(id);}
    }
    return parents;
  });
  if(!parents.has(to))return null;
  const path=[];for(let id=to;id!==null;id=parents.get(id))path.push(id);
  return path.reverse();
}
function route(s,from,to){const path=rawMindRoute(s,from,to);return path?.every(id=>mindContinuityCoordinates(s,id))?path:null;}
// One forecast drives both the display and the fixed-step execution.
// One canonical service ledger for both native allocation and replacement
// review. Pure projections only: this must never call forecast recursively.
function nativeWaterSourceId(s){
 const agreement=waterServiceAgreement(s),source=agreement?byId(s.sites,agreement.siteIds[0]):!(s.governance?.agreements||[]).some(a=>a.kind==='water-service')?home(s):null;
 return source?.owned&&!daughterAt(s,source)&&byId(s.sites,'city')?.owner==='cities'&&byId(s.sites,'city').population>0?source.id:null;
}
export function nativeSiteServiceDemand(s,site,inputs={}){
 const planetary=inputs.planetary||planetaryDevelopmentEffects(s,site),coexistenceOccupation=inputs.coexistenceOccupation||coexistenceOccupationEffects(s,site,campaignApi),civic=inputs.civic||governanceEffects(s,site),federation=inputs.federation||federationEffects(s,site),waterSourceId=Object.hasOwn(inputs,'waterSourceId')?inputs.waterSourceId:nativeWaterSourceId(s);
 return planetary.serviceDemandMultiplier*(contestedFreightServiceDemand(s,site)+coexistenceOccupation.serviceDemand+civicPowersServiceDemand(s,site)+hungerServiceDemand(s,site)+evolutionRegionsServiceDemand(s,site)+campaignFrontiersServiceDemand(s,site)+(s.actors.cities.pact&&site.id===waterSourceId?2:0)+regionalServiceDemand(s,site)+obligationAt(s,site)+dominionServiceDemand(s,site)+civic.energy+federation.energy+settlementServiceDemand(s,site)+daughterPlansServiceDemand(s,site.id)+siblingInheritedServiceDemand(s,site.id));
}
export function organismPathsReplacementDemand(s,site){
 const planetary=planetaryDevelopmentEffects(s,site);
 return Math.max(0,nativeSiteServiceDemand(s,site,{planetary})-planetary.serviceDemandMultiplier*hungerUnificationServiceDemand(s,site));
}
function forecast(s,skipFinalConditions=false){
  // The forecast is an immutable read: repeated neural-source checks can share
  // its existing bounded lookup, but no receipt lookup survives native work.
  return withPlanetaryCognitionSourceRead(s,()=>withReadPhase(s,()=>readValue(s,skipFinalConditions?'physicalForecast':'forecast',()=>computeForecast(s,skipFinalConditions))));
}
function computeForecast(s,skipFinalConditions){
  // These pure readings share one immutable opening state. Keep their lifetime
  // inside this forecast so actions, fixed steps and restored games always read
  // fresh authority, anatomy, ecological conditions and transport rights.
  const localEffects=new Map(),routes=new Map(),edgeCapacities=new Map();
  // Work projections are pure on this opening state. Build each list once,
  // rather than reconstructing all systems for every rooted site. This cache
  // dies with the forecast, before step or any command can change paid work.
  const workLists=new Map();
  const jobsFor=read=>{if(!workLists.has(read))workLists.set(read,read(s));return workLists.get(read);};
  const effectsAt=site=>{
    if(!localEffects.has(site.id))localEffects.set(site.id,{
      civic:governanceEffects(s,site),federation:federationEffects(s,site),
      body:lifeBodyEffects(s,site),world:combinedExperienceWorldEffects(s,site),
      institution:institutionsEffects(s,site),regional:regionalDevelopmentEffects(s,site),
      sovereignty:hungerSovereigntyEffects(s,site),swarm:hungerSwarmEffects(s,site),
      ocean:hungerOceanEffects(s,site),marine:hungerMarineEffects(s,site),biosphere:hungerBiosphereEffects(s,site),planet:livingPlanetEffects(s,site),distributed:distributedBodyEffects(s,site),civicPower:civicPowersEffects(s,site),coexistenceCity:coexistenceCitiesEffects(s,site,campaignApi),coexistenceOccupation:coexistenceOccupationEffects(s,site,campaignApi),
      planetary:planetaryDevelopmentEffects(s,site),mobile:localGroups(s,site.id),
    });
    return localEffects.get(site.id);
  };
  const localRoute=(from,to)=>{
    const key=`${from}:${to}`;
    if(!routes.has(key))routes.set(key,route(s,from,to));
    return routes.get(key);
  };
  const civicPowersFundingRows=[],distributedBodyRates={},hungerRates={},evolutionBodyRates={},evolutionRegionsRates={},evolutionExpeditionsRates={},campaignFrontiersRates={},experienceWorldRates={},lifeBodyRates={},lifeWorldRates={},lifePoliticsFundingRows=[],siteRates={},federationRates={},projectRates={},fleetRates={},mobilityRates={},regionalMobilityRates={},strategicRates={},dominionRates={},regionalDevelopmentRates={},daughterPlanRates={},adaptationRates={},descendantRates={},sites=rooted(s),h=home(s),stance=s.stance==='growth'?1.35:s.stance==='conceal'?.62:1;
  const waterSourceId=nativeWaterSourceId(s);
  // These harvest predicates share the same immutable native-authority API.
  // Avoid copying the large campaign API twice for every rooted site.
  const harvestApi={...campaignApi,authorityReason:nativeAuthorityReason};
  const attentionState=allowAttentionOverextension(s)?planetaryAttentionState(s):null;
  let slots=centralAttention(s),energySupply=0,energyDemand=0,energyUsed=0,biomassRate=0,powerFactor=1;
  const colonyAllocated=new Set(),colonyDemands=[...activeColonyWorkDemands(s),...colonyObjectiveWorkDemands(s),...forceRecoveryWorkDemands(s),...foodVulnerabilityWorkDemands(s).map(j=>({...j,siteId:foodAddress(s,j.key)?.siteId}))],distributedAllocated=new Set(),hungerAllocated=new Set(),evolutionBodyAllocated=new Set(),evolutionRegionsAllocated=new Set(),evolutionExpeditionsAllocated=new Set(),campaignFrontiersAllocated=new Set(),experienceWorldAllocated=new Set(),lifeBodyAllocated=new Set(),lifeWorldAllocated=new Set(),federationAllocated=new Set(),fleetAllocated=new Set(),allocated=new Set(),mobilityAllocated=new Set(),regionalAllocated=new Set(),strategicAllocated=new Set(),descendantAllocated=new Set(),adaptationAllocated=new Set(),dominionAllocated=new Set(),developmentAllocated=new Set(),daughterPlanAllocated=new Set();
  let governanceAttentionAvailable=false,settlementAttentionAvailable=false,operationAttentionAvailable=0,concealmentActive=false;
  const allocate=(jobs,set)=>{for(const job of jobs)if(attentionState||slots>=job.attention){set.add(job.id);slots-=job.attention;}};
  const attentionWork={
    projects:()=>allocate(s.projects,allocated),
    agreements:()=>{allocate(jobsFor(federationWork),federationAllocated);const need=governanceAttention(s);governanceAttentionAvailable=!!attentionState||slots>=need;if(governanceAttentionAvailable)slots-=need;allocate(jobsFor(daughterPlansWork),daughterPlanAllocated);},
    transport:()=>{allocate(jobsFor(fleetWork).filter(j=>j.actorId==='player'),fleetAllocated);const ownSlots=new Map();for(const j of jobsFor(fleetWork).filter(j=>j.actorId!=='player')){if(!ownSlots.has(j.actorId))ownSlots.set(j.actorId,fleetActorAttention(s,j.actorId));if(ownSlots.get(j.actorId)>=j.attention){fleetAllocated.add(j.id);ownSlots.set(j.actorId,ownSlots.get(j.actorId)-j.attention);}}allocate(s.mobility.jobs,mobilityAllocated);allocate(jobsFor(regionalMobilityWork),regionalAllocated);allocate(jobsFor(strategicWork).map(j=>({...j,attention:1})),strategicAllocated);},
    settlements:()=>{const need=settlementAttention(s);settlementAttentionAvailable=!!attentionState||slots>=need;if(settlementAttentionAvailable)slots-=need;},
    descendants:()=>allocate(jobsFor(descendantsWork),descendantAllocated),
    government:()=>{allocate(jobsFor(dominionWork),dominionAllocated);allocate(jobsFor(regionalDevelopmentWork),developmentAllocated);},adaptations:()=>{allocate(colonyDemands,colonyAllocated);allocate(jobsFor(distributedBodyWork).filter(j=>mindContinuityCoordinates(s,j.siteId)),distributedAllocated);allocate(jobsFor(hungerWork),hungerAllocated);allocate(jobsFor(adaptationsWork),adaptationAllocated);allocate(jobsFor(lifeBodyWork),lifeBodyAllocated);allocate(jobsFor(lifeWorldWork),lifeWorldAllocated);allocate(jobsFor(experienceWorldWork),experienceWorldAllocated);allocate(jobsFor(campaignFrontiersWork),campaignFrontiersAllocated);allocate(jobsFor(evolutionBodyWork),evolutionBodyAllocated);allocate(jobsFor(evolutionRegionsWork),evolutionRegionsAllocated);allocate(jobsFor(evolutionExpeditionsWork),evolutionExpeditionsAllocated);},
    operations:()=>{operationAttentionAvailable=attentionState?operationAttention(s)*attentionState.frontFactor:Math.min(Math.max(0,slots),operationAttention(s));slots-=operationAttentionAvailable;},
    concealment:()=>{const need=concealmentAttention(s);concealmentActive=need>0&&(!!attentionState||slots>=need);if(concealmentActive)slots-=need;},
  };
  for(const category of s.coordination.attentionOrder)attentionWork[category]();
  for(const t of sites.filter(t=>!mindContinuityCoordinates(s,t)))for(const [id,admitted] of Object.entries(mindContinuityLocalAllocation(s,t)))if(admitted)distributedAllocated.add(id);
  for(const site of sites){
    const daughter=daughterAt(s,site),{civic,federation,body,world,institution,regional,sovereignty,swarm,ocean,marine,biosphere,planet,distributed,civicPower,coexistenceCity,coexistenceOccupation,planetary,mobile}=effectsAt(site);
    // Fuel can use only the opening local stock, never this cycle's future yield.
    const {fuelCapacity,fuelFactor,fuel,supply,maintenance,maintenanceDeficit,maintenanceFactor,deficitFraction,survivalWindow,supportMaintenance}=bodyOperatingQuote(s,site,{supplyBonus:coexistenceCity.supply+body.supply+world.supply+civic.supply+federation.supply+institution.supply,maintenanceBonus:predatoryFinaleMaintenance(s,site)+predatoryGrowthEffects(s,site).maintenance+localHabitatUpkeep(s,site)+planetary.maintenance+distributed.maintenance+ocean.maintenance+swarm.maintenance+body.maintenance,organMaintenanceMultiplier:planetary.organMaintenanceMultiplier,maintenanceMultiplier:sovereignty.maintenanceMultiplier*microbialAdultEffects(s,site.id).maintenanceMultiplier,mobileEnergy:mobile.energy});
    const localInstitution=s.campaign.factions[site.owner],vesselSupply={};
    const lawfulDock=!daughter&&!authorityReason(s,site)&&site.owner!=='sibling'&&(!localInstitution||territorialAccess(s,site)||site.administration==='rule');
    let arkSupply=0;for(const v of fleetVessels(s).filter(v=>v.controllerId==='player'&&v.body.built&&!v.body.voyage&&v.body.location===site.id)){const amount=lawfulDock?Math.min(vesselUpkeep(s,v.id),Math.max(0,site.biomass/DT-fuel-arkSupply)):0;vesselSupply[v.id]=amount;arkSupply+=amount;}
    const healing=maintenanceDeficit===0&&site.health<1?Math.min(.1,Math.max(0,site.biomass/DT-fuel-arkSupply),(1-site.health)*20/DT):0;
    const settlementUpkeep=Math.min(settlementBiomassDemand(s,site),Math.max(0,site.biomass/DT-fuel-arkSupply-healing));
    const dominionUpkeep=Math.min(dominionBiomassDemand(s,site),Math.max(0,site.biomass/DT-fuel-arkSupply-healing-settlementUpkeep));
    const lifeWorldUpkeep=Math.min(lifeWorldBiomassDemand(s,site),Math.max(0,site.biomass/DT-fuel-arkSupply-healing-settlementUpkeep-dominionUpkeep));
    const experienceWorldUpkeep=Math.min(experienceWorldBiomassDemand(s,site),Math.max(0,site.biomass/DT-fuel-arkSupply-healing-settlementUpkeep-dominionUpkeep-lifeWorldUpkeep));
    const campaignFrontiersUpkeep=Math.min(campaignFrontiersBiomassDemand(s,site),Math.max(0,site.biomass/DT-fuel-arkSupply-healing-settlementUpkeep-dominionUpkeep-lifeWorldUpkeep-experienceWorldUpkeep));
    const evolutionRegionsUpkeep=Math.min(evolutionRegionsBiomassDemand(s,site),Math.max(0,site.biomass/DT-fuel-arkSupply-healing-settlementUpkeep-dominionUpkeep-lifeWorldUpkeep-experienceWorldUpkeep-campaignFrontiersUpkeep));
    const coexistenceOccupationUpkeep=Math.min(coexistenceOccupation.biomassDemand,Math.max(0,site.biomass/DT-fuel-arkSupply-healing-settlementUpkeep-dominionUpkeep-lifeWorldUpkeep-experienceWorldUpkeep-campaignFrontiersUpkeep-evolutionRegionsUpkeep));
    const hungerPaid={};let hungerUpkeepTotal=0;for(const [key,wanted] of Object.entries(hungerBiomassDemands(s,site))){const paid=Math.min(wanted,Math.max(0,site.biomass/DT-fuel-arkSupply-healing-settlementUpkeep-dominionUpkeep-lifeWorldUpkeep-experienceWorldUpkeep-campaignFrontiersUpkeep-evolutionRegionsUpkeep-coexistenceOccupationUpkeep-hungerUpkeepTotal));hungerPaid[key]=paid;hungerUpkeepTotal+=paid;}
    const obligation=nativeSiteServiceDemand(s,site,{planetary,coexistenceOccupation,civic,federation,waterSourceId});
    let available=Math.max(0,supply-maintenance),used=Math.min(supply,maintenance),demand=maintenance+obligation;
    const neuralDemand=planetaryNeuralLocalDemands(s,site.id),neuralLiving=site.owned&&!site.ruined&&site.health>0;
    const neuralUpkeep=neuralLiving?Math.min(available,neuralDemand.upkeepEnergyDemand||0):0;
    const neuralHarvest={workKgPerSecond:0,energyUsed:0,upkeepEnergyUsed:neuralUpkeep,connected:neuralLiving&&!authorityReason(s,site)&&!!h&&!!localRoute(site.id,h.id)};
    available-=neuralUpkeep;used+=neuralUpkeep;demand+=neuralDemand.upkeepEnergyDemand||0;
    const service=Math.min(1,available/(obligation||1));if(obligation){used+=obligation*service;available-=obligation*service;}
    const daughterDemand=daughter?.project?.siteId===site.id?2:0;
    const daughterFactor=daughterDemand?Math.min(1,available/daughterDemand):0;
    available-=daughterDemand*daughterFactor;used+=daughterDemand*daughterFactor;demand+=daughterDemand;
    let governanceFactor=0,settlementFactor=0,projectDemand=0,gather=0,gatherEnergy=0,localHabitatWork=null,predatoryGrowthWork=null,colonyWork=[];
    const runJobs=(jobs,allocation,rates,reasonFor,label)=>{for(const job of jobs){
      const condition=reasonFor(s,job,campaignApi),assigned=allocation.has(job.id),energy=job.energy||0;
      const factor=condition?0:assigned?(energy?Math.min(1,available/energy):1):0;
      rates[job.id]={rate:factor,reason:condition||(!assigned?'Waiting for attention':factor<.999?`${label} limited by local energy`:'')};
      demand+=energy;available-=energy*factor;used+=energy*factor;
    }};
    const protectedStock=protectedHabitatStock(s,site),feedstockBound=(livingPlanetAvailableFeedstock(s,site,protectedStock)+communityHuntGutAt(s,site.id))/DT;
    const work={
      agreements:()=>{runJobs(jobsFor(federationWork).filter(j=>j.siteId===site.id),federationAllocated,federationRates,federationWorkReason,'Federation work');const jointDemand=governanceDemand(s,site);governanceFactor=jointDemand&&governanceAttentionAvailable&&service>=.999?Math.min(1,available/jointDemand):0;available-=jointDemand*governanceFactor;used+=jointDemand*governanceFactor;demand+=jointDemand;runJobs(jobsFor(daughterPlansWork).filter(j=>j.siteId===site.id),daughterPlanAllocated,daughterPlanRates,(state,j,api)=>{const record=state.daughterPlans.records.find(r=>r.id===j.id);return daughterPlanReason(state,record.kind,record,api,record);},'Negotiation');},
      projects:()=>{
    for(const p of s.projects.filter(p=>p.siteId===site.id)){
      const energy=p.kind==='reabsorb'?0:p.energy;
      let condition=p.kind==='resolve'?resolutionReason(s,byId(RESOLUTIONS,p.target),true):'';
      if(p.kind==='sibling')condition=siblingProjectReason(s,p);
      if(p.kind==='predatory-finale')condition=predatoryFinaleProjectReason(s,p,campaignApi);
      if(p.kind==='megaproject'||p.kind==='finale'&&!skipFinalConditions)condition=lateProjectReason(s,p,campaignApi);
      if(p.kind==='colonize')condition=colonizeProjectReason(s,p);
      if(['planetary-adaptation','planetary-undertaking'].includes(p.kind))condition=planetaryDevelopmentProjectReason(s,p,campaignApi);
      if(p.kind==='city')condition=cityPreparationReason(s,p.target==='consumed'?'consume':p.target,p);
      if(p.kind==='explore'||p.kind==='treaty')condition=assignedGroupReason(s,p);
      condition=organismPathsProjectReason(s,p,campaignApi)||projectAuthorityReason(s,p)||operatingProjectReason(s,p,site)||condition;
      const factor=condition?0:allocated.has(p.id)?(energy?Math.min(1,available/energy):1):0;
      projectRates[p.id]={rate:factor*(['build','creature'].includes(p.kind)?planetary.projectMultiplier*body.projectMultiplier*swarm.projectMultiplier:1)*(p.kind==='creature'?swarm.creatureMultiplier:1),reason:condition||(!allocated.has(p.id)?'Waiting for attention':factor<.999?'Growth limited by local energy':'')};
      if(allocated.has(p.id)){projectDemand+=energy;available-=energy*factor;used+=energy*factor;}
    }
        // Local tissue shares this same ordered energy bank, after existing
        // native projects. It has no separate attention allocation or power pool.
        const energy=localHabitatWorkDemand(s,site);
        if(energy){
          const living=site.owned&&!site.ruined&&site.health>0,rate=living?Math.min(1,Math.max(0,available)/energy):0;
          localHabitatWork={rate,energyDemand:energy,energyUsed:energy*rate,reason:!living?'Local tissue work needs a living body.':rate<.999?'Local tissue work needs 1 energy after existing growth in Projects priority. Body maintenance and digestion are separate.':''};
          projectDemand+=energy;available-=energy*rate;used+=energy*rate;
        }
        for(const demand of colonyDemands.filter(j=>j.siteId===site.id)){
          const supported=site.owned&&!site.ruined&&site.health>0&&mindContinuityCoordinates(s,site.id)&&colonyAllocated.has(demand.id);
          const workEnergy=demand.energy??1,rate=supported?Math.min(1,Math.max(0,available)/Math.max(.000001,workEnergy))*(attentionState?.frontFactor??1):0;
          colonyWork.push({patchId:demand.id,kgPerSecond:rate,reason:!supported?'Requires current command and shared attention.':rate<.999?'Shared local energy or attention limits this branch.':''});
          projectDemand+=workEnergy;available-=rate*workEnergy;used+=rate*workEnergy;
        }
        const predatorEnergy=predatoryGrowthWorkDemand(s,site);
        if(predatorEnergy){const rate=site.owned&&!site.ruined&&site.health>0?Math.min(1,Math.max(0,available)/predatorEnergy):0;predatoryGrowthWork={rate,energyDemand:predatorEnergy,energyUsed:predatorEnergy*rate};projectDemand+=predatorEnergy;available-=predatorEnergy*rate;used+=predatorEnergy*rate;}
        const neuralEnergy=neuralDemand.developmentEnergyDemand||0;
        if(neuralEnergy){const factor=neuralLiving?Math.min(1,Math.max(0,available)/neuralEnergy)*(attentionState?.categoryFactors?.adaptations??1):0;neuralHarvest.energyUsed=neuralEnergy*factor;neuralHarvest.workKgPerSecond=(neuralDemand.workKgPerSecond||0)*factor;projectDemand+=neuralEnergy;available-=neuralHarvest.energyUsed;used+=neuralHarvest.energyUsed;}

      },
      transport:()=>{
        runJobs(jobsFor(fleetWork).filter(j=>j.siteId===site.id),fleetAllocated,fleetRates,fleetJobReason,'Vessel growth');
    for(const job of s.mobility.jobs.filter(j=>j.siteId===site.id)){
      const condition=mobilityJobReason(s,job,campaignApi),allocated=mobilityAllocated.has(job.id);
      const factor=condition?0:allocated?Math.min(1,available/job.energy):0;
      mobilityRates[job.id]={rate:factor,reason:condition||(!allocated?'Waiting for attention':factor<.999?'Work limited by local energy':'')};
      demand+=job.energy;available-=job.energy*factor;used+=job.energy*factor;
    }
        runJobs(jobsFor(regionalMobilityWork).filter(j=>j.siteId===site.id&&regionalMobilityStage(j)!=='transit'),regionalAllocated,regionalMobilityRates,regionalMobilityJobReason,'Relocation');
        runJobs(jobsFor(strategicWork).filter(j=>j.sourceId===site.id&&j.progress<j.prepareDuration),strategicAllocated,strategicRates,strategicJobReason,'Withdrawal');
      },
      settlements:()=>{const energy=settlementDemand(s,site);settlementFactor=energy&&settlementAttentionAvailable&&service>=.999?Math.min(1,available/energy):0;available-=energy*settlementFactor;used+=energy*settlementFactor;demand+=energy;},
      descendants:()=>{
    for(const job of jobsFor(descendantsWork).filter(j=>j.siteId===site.id)){
      const condition=descendantsProjectReason(s,job,campaignApi),allocated=descendantAllocated.has(job.id);
      const factor=condition?0:allocated?Math.min(1,available/job.energy):0;
      descendantRates[job.id]={rate:factor,reason:condition||(!allocated?'Waiting for attention':factor<.999?'Differentiation limited by local energy':'')};
      demand+=job.energy;available-=job.energy*factor;used+=job.energy*factor;
    }
      },government:()=>{runJobs(jobsFor(dominionWork).filter(j=>j.siteId===site.id),dominionAllocated,dominionRates,dominionProjectReason,'Government');runJobs(jobsFor(regionalDevelopmentWork).filter(j=>j.siteId===site.id),developmentAllocated,regionalDevelopmentRates,regionalProjectReason,'Regional infrastructure');},adaptations:()=>{runJobs(jobsFor(distributedBodyWork).filter(j=>j.siteId===site.id),distributedAllocated,distributedBodyRates,localDistributedWorkReason,'Waking and processing');runJobs(jobsFor(hungerWork).filter(j=>j.siteId===site.id),hungerAllocated,hungerRates,hungerWorkReason,'Environmental and organism work');runJobs(jobsFor(adaptationsWork).filter(j=>j.siteId===site.id),adaptationAllocated,adaptationRates,adaptationProjectReason,'Refitting');runJobs(jobsFor(lifeBodyWork).filter(j=>j.siteId===site.id),lifeBodyAllocated,lifeBodyRates,lifeBodyWorkReason,'Body specialization');runJobs(jobsFor(lifeWorldWork).filter(j=>j.siteId===site.id),lifeWorldAllocated,lifeWorldRates,lifeWorldProjectReason,'Situated discovery');runJobs(jobsFor(experienceWorldWork).filter(j=>j.siteId===site.id),experienceWorldAllocated,experienceWorldRates,experienceWorldProjectReason,'Investigating a mystery');runJobs(jobsFor(campaignFrontiersWork).filter(j=>j.siteId===site.id),campaignFrontiersAllocated,campaignFrontiersRates,campaignFrontiersProjectReason,'Local commitments');runJobs(jobsFor(evolutionBodyWork).filter(j=>j.siteId===site.id),evolutionBodyAllocated,evolutionBodyRates,evolutionBodyWorkReason,'Changing your senses');runJobs(jobsFor(evolutionRegionsWork).filter(j=>j.siteId===site.id),evolutionRegionsAllocated,evolutionRegionsRates,evolutionRegionsProjectReason,'Protecting a region');runJobs(jobsFor(evolutionExpeditionsWork).filter(j=>j.siteId===site.id),evolutionExpeditionsAllocated,evolutionExpeditionsRates,evolutionExpeditionsProjectReason,'Expedition');},
      gathering:()=>{gatherEnergy=Math.max(0,available);gather=Math.min(capacity,gatherEnergy,feedstockBound);available-=gather;used+=gather;},
    };
    const requestedPolicy=daughter?(descendantPolicy(s,daughter,site)||(daughter.mandate==='expand'?'mixed':'cultivate')):(sovereignty.feedPolicy||(s.campaign.act>=2?s.campaign.policies.feed:'mixed'));
    const coexistenceConversionReason=requestedPolicy==='consume'?coexistenceGuard(s,'life-planet-policy',{siteId:site.id,policy:'strip'}):'';
    const conversionReason=coexistenceConversionReason||(!daughter&&requestedPolicy==='consume'?landUseReason(s,site,'consume'):'');
    const policy=coexistenceConversionReason?'cultivate':conversionReason?'mixed':requestedPolicy;
    const organicCapacity=rateOrgans.reduce((n,o)=>n+(o.rate||0)*distributedBodyOperatingCount(s,site,o.id)*(o.fuel?fuelFactor:1),0);
    const mobileCapacity=mobile.gather*maintenanceFactor;
    const ecology=mobilityEcology(s,site);
    const provisionalOnly=site.owner&&civicPowersProvisionalAccess(s,site.owner,site.id)&&!territorialAccess(s,site);
    const nativeCapacity=contestedStrategyEffects(s,site).extractionMultiplier*(provisionalOnly?0:1)*civicPower.gatherMultiplier*planetaryDevelopmentHarvestFactor(s,site)*livingEarthStoryHarvestFactor(s,site,harvestApi)*earthPressureStoryHarvestFactor(s,site,harvestApi)*planet.gatherMultiplier*ocean.gatherMultiplier*marine.gatherMultiplier*sovereignty.gatherMultiplier*swarm.gatherMultiplier*biosphere.gatherMultiplier*body.gatherMultiplier*world.gatherMultiplier*lifePoliticsHarvestFactor(s,site)*(organicCapacity*microbialAdultEffects(s,site.id).intakeMultiplier*distributed.gatherMultiplier*planetary.gatherMultiplier+mobileCapacity)*(daughter?1:stance)*(!daughter&&known(s,'symbiosis')?1.15:1)*(policy==='consume'?1.6:policy==='cultivate'?.8:1)*ecology.capacityFactor;
    const predator=predatoryGrowthEffects(s,site),capacity=Math.min(nativeCapacity*predator.intakeMultiplier,predator.capacityKgPerSecond);
    for(const category of (daughter?DEFAULT_WORK_ORDER:distributedBodyWorkOrder(s,site,s.coordination.workOrder)))work[category]();
    const localFood=localHabitatQuote(s,site,gather,DT,maintenanceFactor),communityDigestion=!localFood?communityHuntDigestionQuote(s,site,gather,DT):null;if(localFood)gather=localFood.usableKgPerSecond;else if(communityDigestion)gather=communityDigestion.usableKgPerSecond;else gather=foodSourceIsolated(s,`site:${site.id}:ecology`)?0:gather*foodTreatmentWorkFactor(s,`site:${site.id}`);
    const regen=(regionalRegenerationAllowed(s,site,localFood)?1:0)*planetary.regenMultiplier*planet.regenMultiplier*marine.regenMultiplier*sovereignty.regenMultiplier*biosphere.regenMultiplier*(body.regeneration*maintenanceFactor+world.regen+site.regen+civic.regen+federation.regen+institution.regen+regenOrgans.reduce((n,o)=>n+(o.regen||0)*distributedBodyOperatingCount(s,site,o.id)*(o.fuel?fuelFactor:1)*maintenanceFactor,0))*(policy==='cultivate'?3:policy==='consume'?0:1)*ecology.regenFactor*regional.regenMultiplier*evolutionRegionsEffects(s,site).regenMultiplier;
    // Diagnose the same opening-stock and ordered energy bounds used above.
    // Near-empty regenerating ground need not be exactly zero to limit harvest.
    const limited=gather+1e-6<capacity;
    const feedstockLimited=limited&&feedstockBound<=gather+1e-6;
    const energyLimited=limited&&gatherEnergy<=gather+1e-6;
    const gatheringLimitation=feedstockLimited&&protectedStock>0?'The preserved habitat keeps a living feedstock floor; only growth above it can be gathered.':feedstockLimited&&energyLimited?'Gathering limited by local feedstock and energy':feedstockLimited?(regen>0?'Gathering limited by local feedstock; regeneration replenishes this ground. More power alone will not increase this harvest.':'Feedstock depleted or nearly depleted; this ground has no current regeneration.'):energyLimited?'Gathering limited by local energy':'';
    demand+=projectDemand+capacity;
    const factor=demand?Math.min(1,supply/demand):1;
    siteRates[site.id]={feedPolicy:policy,colonyWork,neuralHarvest,supportMaintenance,communityDigestion,localHabitat:localFood,localHabitatWork,predatoryGrowthWork,openingBiomass:site.biomass,gather,refineryRate:capacity?gather*Math.min(1,(byId(ORGANS,'refinery')?.rate||0)*microbialAdultEffects(s,site.id).intakeMultiplier*distributedBodyOperatingCount(s,site,'refinery')*(policy==='consume'?1.6:policy==='cultivate'?.8:1)*ecology.capacityFactor*(daughter?1:stance)*(!daughter&&known(s,'symbiosis')?1.15:1)/capacity):0,biomassRate:gather-fuel-arkSupply-healing-settlementUpkeep-dominionUpkeep-lifeWorldUpkeep-experienceWorldUpkeep-campaignFrontiersUpkeep-evolutionRegionsUpkeep-coexistenceOccupationUpkeep-hungerUpkeepTotal,...hungerPaid,hungerUpkeepTotal,coexistenceOccupationUpkeep,capacity,supply,demand,used,maintenance,maintenanceDeficit,maintenanceFactor,deficitFraction,survivalWindow,fuel,fuelCapacity,fuelFactor,arkSupply,vesselSupply,healing,dominionUpkeep,dominionUpkeepDemand:dominionBiomassDemand(s,site),lifeWorldUpkeep,experienceWorldUpkeep,campaignFrontiersUpkeep,evolutionRegionsUpkeep,lifePoliticsUpkeep:0,healingRate:healing/20,regen,powerFactor:factor,service,serviceDemand:obligation,daughterFactor,transfer:0,importRate:0,connected:!!h&&!!localRoute(site.id,h.id),limitation:maintenanceDeficit>0?`Maintenance lacks ${maintenanceDeficit.toFixed(1)} energy; survival about ${Math.ceil(survivalWindow)}s`:fuelFactor<1?'Fuel limited by local biomass':localFood?.limitation||gatheringLimitation};
    siteRates[site.id].regeneration=foodRegenerationStatus(s,site,siteRates[site.id]);
    siteRates[site.id].governanceFactor=governanceFactor;
    siteRates[site.id].settlementFactor=settlementFactor;siteRates[site.id].settlementUpkeep=settlementUpkeep;
    if(conversionReason)siteRates[site.id].limitation=`Conversion withheld: ${conversionReason}`;
    if(!daughter){energySupply+=supply;energyDemand+=demand;energyUsed+=used;biomassRate+=gather-fuel-arkSupply-healing-settlementUpkeep-dominionUpkeep-lifeWorldUpkeep-experienceWorldUpkeep-campaignFrontiersUpkeep-evolutionRegionsUpkeep-coexistenceOccupationUpkeep-hungerUpkeepTotal;powerFactor=Math.min(powerFactor,factor);}
  }
  // Reserve paid ongoing policies from the same opening local stock before
  // any discretionary freight. These exact rows are prepaid by step and then
  // settled by the political module, without a second bank debit.
  for(const site of sites){const rate=siteRates[site.id],available=Math.max(0,site.biomass/DT-rate.fuel-rate.arkSupply-rate.healing-rate.settlementUpkeep-rate.dominionUpkeep-rate.lifeWorldUpkeep-rate.experienceWorldUpkeep-rate.campaignFrontiersUpkeep-rate.evolutionRegionsUpkeep-rate.coexistenceOccupationUpkeep-rate.hungerUpkeepTotal);
    const rows=lifePoliticsFunding(s,site,{siteRates},campaignApi,available,DT);lifePoliticsFundingRows.push(...rows);
    rate.lifePoliticsUpkeep=rows.reduce((n,r)=>n+r.rate,0);rate.biomassRate-=rate.lifePoliticsUpkeep;if(!daughterAt(s,site))biomassRate-=rate.lifePoliticsUpkeep;
    const civicRows=civicPowersFunding(s,site,{siteRates},campaignApi,Math.max(0,available-rate.lifePoliticsUpkeep),DT);civicPowersFundingRows.push(...civicRows);rate.civicPowersUpkeep=civicRows.reduce((n,r)=>n+r.rate,0);rate.biomassRate-=rate.civicPowersUpkeep;if(!daughterAt(s,site))biomassRate-=rate.civicPowersUpkeep;
  }
  for(const p of s.projects){const r=projectRates[p.id];if(!r)continue;if(p.kind==='city'&&p.target==='consumed')r.rate*=foodTreatmentWorkFactor(s,`site:${p.siteId}`);const context={siteRates},reason=organismPathsProjectReason(s,p,campaignApi,context);r.rate*=organismPathsProjectFactor(s,p,campaignApi,context);if(reason){r.rate=0;r.reason=reason;}}
  const transfers=[],budgets=new Map();let contestedFreight={biomassReserved:{}};
  const spendable=site=>Math.max(0,site.biomass-(siteRates[site.id].fuel+siteRates[site.id].arkSupply+siteRates[site.id].healing+siteRates[site.id].settlementUpkeep+siteRates[site.id].dominionUpkeep+siteRates[site.id].lifeWorldUpkeep+siteRates[site.id].experienceWorldUpkeep+siteRates[site.id].campaignFrontiersUpkeep+siteRates[site.id].evolutionRegionsUpkeep+siteRates[site.id].coexistenceOccupationUpkeep+siteRates[site.id].hungerUpkeepTotal+siteRates[site.id].lifePoliticsUpkeep+siteRates[site.id].civicPowersUpkeep+(contestedFreight.biomassReserved?.[site.id]||0))*DT);
  const edgeCapacity=(a,b)=>{
    const key=`${a.id}:${b.id}`;
    if(livingConflictConnectionReason(s,a.id,b.id)||!mindContinuityCoordinates(s,a)||!mindContinuityCoordinates(s,b))return 0;
    if(edgeCapacities.has(key))return edgeCapacities.get(key);
    // Normal connections use both actual endpoints. A departed emergency load
    // can retain only the maintained transport at its surviving destination.
    const endpoints=[a,b].filter(x=>siteRates[x.id]);
    const regionalTransport=Math.min(...[a,b].map(x=>effectsAt(x).regional.transport)),condition=Math.min(...[a,b].map(x=>s.regionalDevelopment.regions[x.id]?.infrastructure??1));
    const capacity=(.8+2*Math.min(endpoints.reduce((n,x)=>n+distributedBodyOperatingCount(s,x,'conduit'),0),8)
      +endpoints.reduce((total,x)=>total+transportOrgans.reduce((n,o)=>n+(o.transport||0)*distributedBodyOperatingCount(s,x,o.id)*(o.fuel?siteRates[x.id].fuelFactor:1),0)
        +(effectsAt(x).ocean.transport+effectsAt(x).swarm.transport+effectsAt(x).body.transport+structureEffect(x,'transport')+effectsAt(x).federation.transport+effectsAt(x).mobile.transport)*siteRates[x.id].maintenanceFactor,0))*Math.max(.1,regionalTransport)*condition*Math.min(...endpoints.map(x=>effectsAt(x).planetary.transportMultiplier));
    const result=Math.max(0,marineRouteEffects(s,a,b).capacityFactor*Math.min(1.5,...endpoints.map(x=>predatoryGrowthEffects(s,x).transferMultiplier))*(endpoints.length===2?capacity:endpoints.length===1?capacity*siteRates[endpoints[0].id].maintenanceFactor:0));
    edgeCapacities.set(key,result);return result;
  };
  const allocateFreight=(requests,allocation,rates,reasonFor,jobs,allowEscape=false)=>{for(const request of requests){
    const job=jobs.find(j=>j.id===request.id),condition=reasonFor(s,job,campaignApi);
    let path=localRoute(request.from,request.to);
    if(!path&&allowEscape&&request.departedEscape===true&&job?.withdrawalId&&regionalMobilityStage(job)==='transit'){
      const from=byId(s.sites,request.from),to=byId(s.sites,request.to);
      if(from&&to&&(!from.owned||authorityReason(s,from))&&from.act<5&&to.act<5&&from.neighbors.includes(to.id)&&to.neighbors.includes(from.id)
        &&to.owned&&to.health>0&&!authorityReason(s,to)&&hasHeart(to)&&siteRates[to.id])path=[from.id,to.id];
    }
    if(condition||!path||!allocation.has(request.id)){rates[request.id]={rate:0,reason:condition||(!path?'The physical route is interrupted.':'Waiting for attention')};continue;}
    const edges=path.slice(1).map((id,i)=>[path[i],id].sort().join(':'));
    for(const edge of edges)if(!budgets.has(edge)){const [a,b]=edge.split(':').map(id=>byId(s.sites,id));budgets.set(edge,edgeCapacity(a,b));}
    const throughput=Math.min(request.rate,...edges.map(edge=>budgets.get(edge))),factor=request.rate?throughput/request.rate:1;
    for(const edge of edges)budgets.set(edge,budgets.get(edge)-throughput);
    rates[request.id]={rate:factor,reason:factor<.999?'Transit limited by the shared connection':''};
  }};
  let homeBudget=h?Math.max(0,spendable(h)-h.reserve)/DT:0;
  // Reserve filling and exports share the same per-edge capacity for this cycle.
  for(const site of orderedSupplySites(s,sites.filter(x=>h&&x.id!==h.id&&x.importPriority&&!authorityReason(s,x)))){
    const path=localRoute(h.id,site.id);if(!path)continue;siteRates[site.id].supplyRoute=[...path];
    const edges=path.slice(1).map((id,i)=>[path[i],id].sort().join(':'));
    for(const edge of edges)if(!budgets.has(edge)){const [a,b]=edge.split(':').map(id=>byId(s.sites,id));budgets.set(edge,edgeCapacity(a,b));}
    const supply=supplyTarget(s,site,campaignApi);siteRates[site.id].supplyTarget=supply.target;siteRates[site.id].supplyPurpose=supply.purpose;siteRates[site.id].supplyPurposeReason=supply.reason;
    const requested=Math.max(0,supply.target-site.biomass)/DT,openingHome=homeBudget;
    const limiting=edges.reduce((best,edge)=>best===null||budgets.get(edge)<budgets.get(best)?edge:best,null);
    const availableLink=limiting?budgets.get(limiting):Infinity,rate=Math.min(homeBudget,requested,availableLink);
    siteRates[site.id].supplyReason=!requested?'The local reserve target is already met.':rate+1e-8>=requested?'The requested reserve can be filled this cycle.':availableLink<=openingHome?`Shared connection ${limiting.split(':').map(id=>byId(s.sites,id).name).join(' ↔ ')} limits this order to ${availableLink.toFixed(2)} biomass/s.`:`The funding heart has ${openingHome.toFixed(2)} biomass/s available after its own reserve and operating needs.`;
    if(limiting)siteRates[site.id].limitingConnection={ids:limiting.split(':'),available:availableLink};
    homeBudget-=rate;for(const edge of edges)budgets.set(edge,budgets.get(edge)-rate);
    if(rate>0){transfers.push({from:h.id,to:site.id,rate});siteRates[site.id].importRate=rate;}
  }
  allocateFreight(regionalMobilityTransitDemand(s),regionalAllocated,regionalMobilityRates,regionalMobilityJobReason,jobsFor(regionalMobilityWork),true);
  allocateFreight(strategicTransitDemand(s),strategicAllocated,strategicRates,strategicJobReason,jobsFor(strategicWork));
  const federationMoves=federationFreight(s,budgets,edgeCapacity,siteRates,DT);
  const planetMoves=livingPlanetFreight(s,budgets,edgeCapacity,siteRates,DT);
  contestedFreight=contestedFreightForecast(s,budgets,edgeCapacity,siteRates,DT,campaignApi);
  for(const site of sites.filter(x=>h&&x.id!==h.id&&canTransit(s,x)&&!contestedStrategyAccessReason(s,{actorId:'player',siteId:x.id,purpose:'trade'}))){
    const path=localRoute(site.id,h.id);if(!path||path.some(siteId=>contestedStrategyAccessReason(s,{actorId:'player',siteId,purpose:'trade'})))continue;
    const edges=path.slice(1).map((id,i)=>[path[i],id].sort().join(':'));
    for(const edge of edges)if(!budgets.has(edge)){const [a,b]=edge.split(':').map(id=>byId(s.sites,id));budgets.set(edge,edgeCapacity(a,b));}
    const daughter=daughterAt(s,site);
    const contribution=daughterContributionLimit(s,site);
    const rate=Math.min(Math.max(0,spendable(site)-(site.importPriority&&!authorityReason(s,site)?supplyTarget(s,site,campaignApi).target:site.reserve))/DT,contribution,...edges.map(edge=>budgets.get(edge)));
    for(const edge of edges)budgets.set(edge,budgets.get(edge)-rate);
    if(rate>0){transfers.push({from:site.id,to:h.id,rate});siteRates[site.id].transfer=rate;if(daughter)biomassRate+=rate;}
  }
  const pactIncome=s.actors.cities.pact&&h&&siteRates[waterSourceId]?.service>=.999?Math.min(.35,s.campaign.factions.cities.biomass/DT):0;
  biomassRate+=pactIncome;
  const treatyTransfers=[];
  if(s.campaign.act>=3)for(const b of BLOCS){let budget=Math.max(0,s.campaign.factions[b.id].biomass/DT-(b.id==='cities'?pactIncome:0));const agreement=agreementAccess(s,b.id);if(!agreement)continue;
    for(const site of sites.filter(x=>x.owner===b.id&&agreement.siteIds.includes(x.id)&&siteRates[x.id].service>=.999)){const amount=Math.min(budget,agreement.terms.paymentRate===0?0:site.administration==='tribute'?.3:agreement.terms.paymentRate);budget-=amount;treatyTransfers.push({from:b.id,to:site.id,amount});if(!daughterAt(s,site))biomassRate+=amount;}}
  const controlledIncome=Object.fromEntries(sites.map(x=>[x.id,siteRates[x.id].service>=.999?dominionIndustry(s,x,campaignApi).player:0]));
  biomassRate+=Object.entries(controlledIncome).filter(([id])=>!daughterAt(s,id)).reduce((a,[,b])=>a+b,0);
  for(const job of jobsFor(regionalMobilityWork)){const rate=regionalMobilityRates[job.id],site=byId(s.sites,job.siteId);if(rate&&site&&regionalMobilityStage(job)!=='transit')rate.rate*=effectsAt(site).body.relocationMultiplier*effectsAt(site).planetary.relocationMultiplier;}
  // Microbial intake is a separate native source. Include its quote in every
  // forecast and known-site presentation, but not ordinary gather (which the
  // main tick debits separately). Microbial tick owns the one material transfer.
  const microbialRates=microbialOriginRates(s,{siteRates,energySupply,energyUsed,energyDemand},campaignApi);
  const microbialSite=siteRates[microbialRates.siteId];
  if(microbialSite){
    microbialSite.microbialRates=microbialRates;
    microbialSite.biomassRate+=microbialRates.biomassRate;
    microbialSite.used+=microbialRates.energyUsed;
    microbialSite.demand+=microbialRates.energyDemand??microbialRates.energyUsed;
    if(!daughterAt(s,microbialRates.siteId)){biomassRate+=microbialRates.biomassRate;energyUsed+=microbialRates.energyUsed;energyDemand+=microbialRates.energyDemand??microbialRates.energyUsed;}
  }
  // One shared attention pool: overload slows paid commitments instead of
  // denying additional fronts. Instinctive feeding and maintenance are retained.
  if(attentionState){
    const groups={projects:[projectRates],agreements:[federationRates,daughterPlanRates],transport:[fleetRates,mobilityRates,regionalMobilityRates,strategicRates],government:[dominionRates,regionalDevelopmentRates],descendants:[descendantRates],adaptations:[distributedBodyRates,hungerRates,adaptationRates,lifeBodyRates,lifeWorldRates,experienceWorldRates,campaignFrontiersRates,evolutionBodyRates,evolutionRegionsRates,evolutionExpeditionsRates]};
    for(const [category,maps] of Object.entries(groups)){const factor=attentionState.categoryFactors?.[category]??attentionState.researchFactor;for(const map of maps)for(const row of Object.values(map)){if(typeof row.rate==='number'){row.rate*=factor;if(factor<.999&&!row.reason)row.reason='Shared attention is stretched; change priorities or support more living neural tissue.';}}}
    for(const row of Object.values(siteRates))if(row.predatoryGrowthWork){row.predatoryGrowthWork.rate*=attentionState.categoryFactors.adaptations;row.predatoryGrowthWork.attentionFactor=attentionState.categoryFactors.adaptations;}
  }
  // Quote neighboring living supply links through the same native capacity ledger,
  // including potential campaign dependencies. This allocates no additional freight.
  for(const a of sites)for(const id of a.neighbors){const b=byId(s.sites,id);if(b&&siteRates[b.id]){const edge=[a.id,b.id].sort().join(':');if(!budgets.has(edge))budgets.set(edge,edgeCapacity(a,b));}}
  return {microbialRates,contestedFreight,civicPowersFunding:civicPowersFundingRows,distributedBodyRates,hungerRates,hungerServicesRates:hungerRates,hungerMarineRates:hungerRates,hungerSwarmRates:hungerRates,hungerDomainsRates:hungerRates,evolutionBodyRates,evolutionRegionsRates,evolutionExpeditionsRates,campaignFrontiersRates,experienceWorldRates,lifePoliticsFunding:lifePoliticsFundingRows,lifeBodyRates,lifeWorldRates,livingPlanetFreight:planetMoves,federationFreight:federationMoves,federationRates,concealmentActive,logisticsLinks:[...budgets].map(([edge,remaining])=>{const ids=edge.split(':'),capacity=edgeCapacity(...ids.map(id=>byId(s.sites,id)));return {ids,remaining,capacity,used:capacity-remaining};}),siteRates,projectRates,fleetRates,mobilityRates,regionalMobilityRates,strategicRates,dominionRates,regionalDevelopmentRates,daughterPlanRates,adaptationRates,descendantRates,settlementAttentionAvailable,arkUpkeepRate:vesselUpkeep(s),vesselUpkeepRates:Object.fromEntries(fleetVessels(s).map(v=>[v.id,vesselUpkeep(s,v.id)])),homeId:h?.id||null,waterSourceId,authorityReasons:Object.fromEntries(sites.map(site=>[site.id,authorityReason(s,site)])),transfers,treatyTransfers,controlledIncome,energySupply,energyDemand,energyUsed,biomassRate,powerFactor,pactIncome,governanceAttentionAvailable,operationAttentionAvailable,transferRate:transfers.reduce((n,t)=>n+t.rate,0)};
}
function lateCapacityObjective(s){
  // Supplemental departure advice only: optional anatomy must never replace
  // an inheritance decision or turn normal body occupancy into a campaign goal.
  if(s.campaign.act!==4)return null;
  const selected=byId(s.sites,s.selectedSite),site=selected?.owned&&!authorityReason(s,selected)?selected:home(s);
  if(!site||authorityReason(s,site)||(site.organs.conduit||0)+pending(s,'build','conduit',site.id)<12)return null;
  const layout=anatomyView(s,site),blocked=ORGANS.find(o=>(o.act||1)<=s.campaign.act&&!prerequisites(s,o.requires)&&/more body space|more structural support/.test(anatomyBuildReason(s,site,o.id)));
  if(!blocked)return null;
  const supports=['conduit','relay','carrier_gate','worldroot'].map(id=>byId(ORGANS,id)).filter(o=>o&&(o.act||1)<=s.campaign.act&&!prerequisites(s,o.requires)&&!anatomyBuildReason(s,site,o.id));
  const remedy=supports.find(o=>!buildReason(s,o,site))||supports[0];
  const pendingSupport=s.projects.find(p=>p.siteId===site.id&&p.kind==='build'&&anatomyOrganProfile(p.target)?.spaceGain);
  const conduitLimit=(site.organs.conduit||0)+pending(s,'build','conduit',site.id)>=12?' The twelve-conduit limit is reached here.':'';
  let next=pendingSupport?`Finish the already paid ${pendingSupport.name}; its capacity is unavailable until completion.`:remedy?`A paid ${remedy.name} fits this layout. ${buildReason(s,remedy,site)||'Grow it in Organism, then wait for completion before adding more anatomy.'}`:'No currently known support organ fits. Review paid reabsorption or relocation of existing anatomy, or develop another lawful site; inspect each action’s constraints first.';
  return{title:`Review the body at ${site.name}`,description:`${anatomyBuildReason(s,site,blocked.id).split(' Installed tissue')[0]} Space ${layout.space.used}/${layout.space.availableCapacity}; support ${layout.support.used}/${layout.support.availableCapacity}.${conduitLimit} ${next} Biomass alone does not create room.`,progress:layout.space.used,target:layout.space.availableCapacity};
}
function objective(s,f){
  if(s.ending)return{title:s.ending.title||'A life remembered',description:'Preserve this memory in Settings, or begin another life.',progress:1,target:1};
  if(s.campaign.act===5)return{title:'Choose an inheritance',description:'Sustain an offworld home. Decide how to answer Mother and what the next seed will remember in Horizons.',progress:s.sites.filter(x=>x.owned&&x.act===5).length,target:3};
  if(s.campaign.act===4){const capacityGoal=lateCapacityObjective(s);return{title:'Make a home that can depart',description:'Develop closed ecologies and stellar navigation. Grow an ark, provision it, and reach the orbital nursery in Horizons.'+(capacityGoal?` Local capacity note: ${capacityGoal.description}`:''),progress:s.late?.ark?.built?1:0,target:2};}
  if(s.campaign.act>=3){
    if(!known(s,'canopy'))return{title:'A city asks to survive',description:'Study A roof that breathes. Leth’s assembly will ask for your help.',progress:0,target:1};
    if(!known(s,'delegation'))return{title:'Another mind within you',description:'Discover A thought that answers back, then entrust a reserve heart and nursery to a daughter in Others.',progress:0,target:1};
    if(!known(s,'continental'))return{title:'Thought across a continent',description:'Study the wider world and continental coordination. Negotiate access; sustain each territory’s obligations.',progress:known(s,'cartography')?1:0,target:2};
    return{title:'The living world',description:'Build a continental body, sustain your cities, and develop independent minds. Earlier places remain part of everything you become.',progress:owned(s).filter(x=>x.act>=3).length,target:12};
  }
  const root=home(s);if(!root)return{title:'Find a place to continue',description:'Inspect your surviving bodies and ark in Territory and Horizons.',progress:0,target:1};
  const pendingGrowth=id=>s.projects.find(p=>p.kind==='build'&&p.target===id&&p.siteId===root.id);
  const growthGoal=(id,title,description)=>{const p=pendingGrowth(id);if(p)return{title:`${p.name} is growing`,description:`Its material is already committed. Keep local power available until it finishes at ${root.name}.`,progress:p.progress,target:p.duration};const cost=costFor(s,byId(ORGANS,id),root);return{title,description,progress:Math.min(root.biomass,cost),target:cost};};
  if(!s.organs.feeder){const cost=costFor(s,byId(ORGANS,'feeder'),root);return growthGoal('feeder','Open a larger food source',root.biomass<cost?`Your original tissue is feeding at ${root.name}. Choose its feeding strategy while storing enough food for the first feeding tendrils; repeated manual feeding is optional.`:'You have enough stored food. Grow feeding tendrils to reach the larger local source.');}
  if(!s.organs.cortex){const next=s.organs.senses?'cortex':'senses',rate=f?.siteRates?.[root.id],needed=(rate?.maintenance||0)+byId(ORGANS,next).energy+.55;
    if(rate&&rate.supply+1e-8<needed)return growthGoal('collector','Make room for more thought',`${root.name} needs more local energy before another ${next==='cortex'?'nerve chamber':'sensory organ'}. Grow a collector crown so feeding can continue while your body develops.`);
    return growthGoal(next,'A thought that lasts',s.organs.senses?'Grow a nerve chamber. Its attention opens deliberate discoveries in Patterns.':'Grow listening tissue to sense your surroundings, then a nerve chamber.');}

  if(!known(s,'rooting'))return{title:'Imagine another body',description:'Discover More than one body in Patterns.',progress:0,target:1};
  if(owned(s).length<2)return{title:'Reach beyond your birthplace',description:'Grow a Farwalker. Explore and establish a new root in Territory.',progress:owned(s).length,target:2};
  if(owned(s).filter(hasHeart).length<2)return{title:'A second place to wake',description:'Give your new root feeding tendrils or a real incoming supply route, then grow its reserve heart. Collectors provide power, not biomass.',progress:1,target:2};
  return{title:'Choose what you become',description:'Prepare a lasting accord, a dominion, or a wandering body in Others.',progress:owned(s).length,target:3};
}
/** Bounded selected-place quotes use the same native callbacks as execution. */
function distributedBodyNativeView(s,f){
 const view=distributedBodyView(s,campaignApi,f);if(!view)return null;
 const controls=[],add=(action,payload,label)=>controls.push({action,payload,label,quote:contestedNativeControlQuote(s,action,payload,distributedBodyPreflight(s,action,payload,campaignApi))}),siteId=view.siteId;
 for(const row of view.organs)if(row.sleeping>0)add('body-wake',{siteId,organId:row.id,amount:1},`Wake one ${row.name}`);
 for(const row of view.appetites)add('body-appetite',{siteId,profileId:row.id},row.name);
 if(s.distributedBody.profiles.some(p=>p.siteId===siteId))add('body-appetite-renew',{siteId},'Review local arrangement permission');
 for(const job of distributedBodyWork(s).filter(j=>j.siteId===siteId))add('body-work-cancel',{id:job.id},'Cancel paid work');
 if(s.distributedBody.instincts.some(i=>i.siteId===siteId&&i.enabled))add('body-instinct-disable',{siteId},'Disable local instinct');
 return {...view,controls,organs:view.organs.map(row=>({...row,sleepReason:distributedSleepReason(s,byId(s.sites,siteId),row.id)}))};
}
function livingPlanetNativeView(s){
  const view=livingPlanetView(s,campaignApi),t=byId(s.sites,s.selectedSite),region=view.regions.find(r=>r.siteId===t?.id);
  if(!t||!region)return {...view,controls:[]};
  const candidates=view.policies.map(p=>({action:'life-planet-policy',payload:{siteId:t.id,policy:p.id},label:p.name}));
  candidates.push({action:'life-planet-care',payload:{siteId:t.id,enabled:!region.care.enabled},label:region.care.enabled?'Stop habitat care':'Fund habitat care'});
  for(const amount of [30,100])candidates.push({action:'life-planet-provision',payload:{siteId:t.id,amount},label:`Reserve ${amount} kg of civic provisions`});
  for(const a of region.alternatives)candidates.push({action:'life-planet-plan',payload:{siteId:t.id,projectId:a.id},label:`Plan: ${a.name}`});
  for(const targetId of t.neighbors||[]){const target=byId(s.sites,targetId);if(target?.discovered)candidates.push({action:'life-planet-trade',payload:{siteId:t.id,targetId,amount:30},label:`Send 30 kg civic provisions to ${target.name}`});}
  return {...view,controls:candidates.map(c=>({...c,quote:contestedNativeControlQuote(s,c.action,c.payload,livingPlanetPreflight(s,c.action,c.payload,campaignApi))}))};
}
function receivedOwnerViews(s,v,observations){
 const observed=id=>observations.has(id)?observations.get(id):!!id&&mindContinuitySiteProjection(s,id,campaignApi)?.information.current===true;
 const current=row=>[row.siteId,row.sourceId,row.targetId].filter(id=>byId(s.sites,id)).every(observed),own=id=>{const t=byId(s.sites,id);return !!t?.owned&&!authorityReason(s,t);};
 const daughters=(v.governance?.daughters||[]).map(d=>({...d,biomass:null,project:null,projectLabel:'Her current plans are private.',knowledge:[],discoveries:[],holdings:d.holdings.map(h=>({...h,biomass:null}))}));
 const governance={...v.governance,daughters,sites:v.governance.sites.filter(t=>observed(t.id)),agreements:v.governance.agreements.filter(a=>a.siteIds.every(observed)||a.kind==='access'&&a.participants[0]==='player'&&a.siteIds.some(observed)).map(a=>a.kind==='access'&&a.siteIds.some(id=>!observed(id))?{...a,siteIds:a.siteIds.filter(observed),siteNames:a.siteIds.filter(observed).map(id=>byId(s.sites,id).name),unobservedLocations:true}:a),jointOptions:v.governance.jointOptions.filter(o=>observed(o.siteId)),permissions:v.governance.permissions.filter(o=>observed(o.siteId))};
 const campaign={...v.campaign,daughters,delegateSites:v.campaign.delegateSites.filter(t=>own(t.id)),factions:v.campaign.factions.map(f=>({id:f.id,name:f.name,color:f.color,description:f.description,relation:f.relation,treaty:f.treaty,treatyReason:f.treatyReason,disruptReason:f.disruptReason,giftReason:f.giftReason,biomass:null,project:null,projectLabel:'Private institutional plans',knownSites:null,knownCapabilities:null,territoryCount:null,information:{treasury:'unknown',privatePlans:'unknown'}}))};
 const institutions=v.institutions?{cityEvacuation:observed('metropolis')?v.institutions.cityEvacuation:null,factions:v.institutions.factions.map(f=>({...f,reserve:null,reserveEstimate:true,priority:'Independent plans are private.',counteroffer:'',observations:[],options:f.options.filter(current),projects:f.projects.filter(current)}))}:null;
 const federation={...v.federation,plans:[],peerAid:[],voyages:[],options:v.federation.options.filter(current),records:v.federation.records.filter(current).map(r=>({...r,routes:r.routes.filter(route=>route.locations.every(x=>observed(x.id)))}))};
 const descendants={create:v.descendants.create&&own(v.descendants.create.siteId)?v.descendants.create:null,jobs:v.descendants.jobs.filter(j=>own(j.siteId)),records:v.descendants.records.map(r=>{const {proof,holdings,status,...receipt}=r;return {...receipt,holdings:[],status:null,proof:null,information:{status:'received-founding',current:false}};}),qualified:null,commonwealthQualified:null,reason:'Independent descendants’ present viability requires a received report.'};
 const m=v.motherEconomy||v.lineage||v.late?.mother;
 const mother=m?{stage:m.stage,initialized:m.initialized,rights:m.rights,offers:m.offers,offerReasons:m.offerReasons,berths:m.berths,negotiation:m.negotiation,compact:m.compact,paymentSource:m.paymentSource,payReason:m.payReason,parleyReason:m.parleyReason,joinReason:m.joinReason,opposeReason:m.opposeReason,clausePayReason:m.clausePayReason,sites:[],history:[],strategy:m.strategy?{proposal:m.strategy.proposal,contract:m.strategy.contract,intent:'Only received supply proposals and signed commitments are known.',project:null,discoveries:[],fleet:[],spent:null,harvested:null,received:null,completed:null,failed:null}:null,biomass:null,earned:null,spent:null,lost:null,invested:null,upkeep:null,harvested:null,received:null,capability:null}:null;
 return {campaign,governance,institutions,federation,descendants,mother,lineage:mother,motherEconomy:mother};
}
function knowledgePresentation(s,f){
 const current=t=>!!t?.owned&&!nativeAuthorityReason(s,t)&&mindContinuityCoordinates(s,t),bodies=s.sites.filter(current),ids=new Set(bodies.map(t=>t.id));
 const mapSites=s.sites.map(t=>{const d=byId(SITES,t.id),projection=mindContinuitySiteProjection(s,t,campaignApi);return{x:d.x,y:d.y,...(projection||{id:t.id,name:d.name,act:d.act||1,neighbors:[...d.neighbors],discovered:false,owned:null,owner:null,organs:null,biomass:null,population:null,industry:null,feedstock:null,health:null,ruined:null,information:{status:'unknown',current:false,observedAt:null,receivedAt:null,age:null,label:'Unobserved',source:null}})};}),selectedSite=mapSites.find(t=>t.id===s.selectedSite)||null,physical=byId(s.sites,s.selectedSite);
 const add=key=>bodies.reduce((n,t)=>n+(f.siteRates[t.id]?.[key]||0),0),organs=counts();for(const t of bodies)for(const id of Object.keys(organs))organs[id]+=t.organs[id]||0;
 return {mapSites,selectedSite,selectedDetail:current(physical)?'current':!selectedSite||selectedSite.information.status==='unknown'?'unknown':'report',partial:rooted(s).some(t=>!daughterAt(s,t)&&!mindContinuityCoordinates(s,t)),
 actors:Object.keys(s.actors||{}).map(id=>mindContinuityActorProjection(s,id,campaignApi)),forces:mindContinuityForcesProjection(s,campaignApi),
 known:{biomass:bodies.reduce((n,t)=>n+t.biomass,0),biomassRate:add('biomassRate'),energySupply:add('supply'),energyUsed:add('used'),attentionCapacity:centralAttention(s),attentionUsed:centralUsedAttention(s),ownedCount:bodies.length,organs,cortex:bodies.reduce((n,t)=>n+distributedBodyOperatingCount(s,t,'cortex'),0)},
 projects:s.projects.filter(p=>ids.has(p.siteId)&&(!p.fundingSiteId||ids.has(p.fundingSiteId))).map(p=>({...p,cancel:{action:'cancel',payload:{id:p.id},reason:''},wait:{kind:'project',id:p.id}})),logs:structuredClone(s.log||[])};
}
export function getView(s,options={}){return withMindContinuityProjectionRead(s,()=>withRegionalScaleRead(s,()=>withPlanetaryCognitionSourceRead(s,()=>withReadPhase(s,()=>buildView(s,options)),{immutableDisplay:options.immutableDisplay===true})));}
// Worker-only dependency-driven Operations projection. Full getView remains the
// authoritative diagnostic contract. Unsupported contexts deliberately fall back.
export function getDisplayView(s,options={}){return withMindContinuityProjectionRead(s,()=>withRegionalScaleRead(s,()=>withPlanetaryCognitionSourceRead(s,()=>withReadPhase(s,()=>buildOperationsDisplayView(s,options)||buildView(s,options)),{immutableDisplay:true})));}
function buildOperationsDisplayView(s,options){
 const request=normalizeDisplayRequest(options.displayRequest),sections=request?.expandedDisclosures;
 const spine=['rooting','defense','language','mobility','sovereignty','cartography','delegation','continental','planetary_metabolism'];
 if(request?.tab!=='operations'||!Array.isArray(sections)||request.foodManagementPreview!==false||request.selection?.planningSelection||sections.includes('planetary-local-controls')||sections.includes('campaign-command-overview')||s.deprecatedPathsEnabled===true||(s.campaign?.act||1)<4||!microbialOriginAdult(s)||!s.planetaryInvasion||!canAdvanceRealtime({...s,paused:false})||!spine.every(id=>s.discoveries.includes(id)))return null;
 const measure=(phase,read)=>{const t=performance.now();try{return read();}finally{options.profile?.(phase,performance.now()-t);}};
 const f=measure('forecast',()=>forecast(s)),presentation=measure('knowledgePresentation',()=>knowledgePresentation(s,f));
 // These are observed capability/phase proofs, not invented empty owner arrays.
 if(presentation.partial||!(s.discoveries.includes('senses')||presentation.known.organs.senses>0))return null;
 const invasion=measure('planetaryInvasionView',()=>planetaryInvasionView(s,campaignApi,{displayRequest:request}));
 if(!invasion.active)return null;
 invasion.paused=!!s.paused;
 for(const theater of invasion.theaters||[])for(const site of theater.namedSites||[])if(site.discovered)site.hiddenBodyFinding=returnedHiddenBodyFinding(s,site.siteId);
 const objective=invasion.objective,goal={...objective,navigation:{tab:'operations',siteId:null,key:null,section:'planetary-invasion'}};
 const view={...f,presentation,planetaryInvasion:invasion,objective,
  planningSummary:{version:1,goal,plansStatus:'deferred'},
  displayNavigation:{version:1,operations:true,relations:true,life:true,horizons:true},
  planetaryScale:{available:true},campaign:{act:s.campaign.act},phase:s.campaign.act,
  phaseLabel:['','I / Germination','II / Rooting','III / Revelation','IV / The Living World','V / Inheritance'][s.campaign.act],
  stanceDescription:s.stance==='conceal'?'62% gathering; exposure recedes.':s.stance==='growth'?'135% gathering; more eyes turn toward you.':'Steady growth and a quieter silhouette.',
  governance:governanceView(s,campaignApi),identity:identityView(s),engagement:planetaryEngagementView(s,campaignApi),encounterConsumption:encounterConsumptionView(s),
  foodVulnerability:{...foodVulnerabilityView(s,foodApi),targets:foodManagementTargets(s,foodContextApi)},
  planetaryContinuity:s.ending?null:planetaryCommandSurvivor(s,campaignApi),
  planetaryRouteWindows:sections.includes('passage-windows')?planetaryRouteWindowsView(s,routeWindowApi):null,
  displayProjection:{version:1,mode:'operations-summary',tab:'operations',siteId:s.selectedSite,theaterId:invasion.displayProjection?.theaterId??request.theaterId,sections:{global:'current',planning:'goal-only',otherWorkspaces:'deferred',cognitionOffers:invasion.displayProjection?.cognitionOffers||{}}}};
 return finalizeDisplayProjection(view,request);
}
function buildView(s,{operationDraft,strategicDraft,fleetRouteDraft,includePlanning=true,profile,displayRequest:request}={}){
  const displayRequest=normalizeDisplayRequest(request);
  const measure=(phase,read)=>{if(!profile)return read();const started=performance.now();try{return read();}finally{profile(phase,performance.now()-started);}};
  const f=measure('forecast',()=>forecast(s)),site=byId(s.sites,s.selectedSite)||home(s),h=home(s),d=s.actors.directorate;
  const view={...f,swarmRaids:swarmRaidView(s,campaignApi),swarmRaidHeldMaterial:swarmRaidHeldMaterial(s),engagement:measure('planetaryEngagementView',()=>planetaryEngagementView(s,campaignApi)),...contestedPlanetView(s,campaignApi),...humanCooperationView(s,campaignApi),...interlockingApproachesView(s,campaignApi,f),...livingOrganismView(s,campaignApi,f),livingBodyHeldMaterial:livingBodyHeldMaterial(s),contestedStrategyHeldMaterial:contestedStrategyHeldMaterial(s),coexistenceCities:campaignApi.coexistenceCitiesView(s),coexistenceBody:campaignApi.coexistenceBodyView(s),coexistenceOccupation:campaignApi.coexistenceOccupationView(s),coexistenceLives:measure('coexistenceLivesView',()=>coexistenceLivesView(s,campaignApi)),earthPolitics:measure('earthPoliticsView',()=>earthPoliticsView(s,campaignApi)),predatoryCampaign:measure('predatoryCampaignView',()=>predatoryCampaignView(s,campaignApi)),earthPressureStory:measure('earthPressureStoryView',()=>earthPressureStoryView(s,campaignApi)),mindContinuity:measure('mindContinuityView',()=>mindContinuityView(s,campaignApi)),planetaryDevelopment:measure('planetaryDevelopmentView',()=>planetaryDevelopmentView(s,campaignApi)),planetaryScale:measure('planetaryScaleView',()=>planetaryScaleView(s,campaignApi)),regionalTransport:measure('regionalTransportView',()=>regionalTransportView(s,campaignApi)),planetaryCivilization:measure('planetaryCivilizationView',()=>planetaryCivilizationView(s,campaignApi)),livingConflict:measure('livingConflictView',()=>livingConflictView(s,campaignApi)),civicPowers:measure('civicPowersView',()=>civicPowersView(s,campaignApi,f)),distributedBody:measure('distributedBodyNativeView',()=>distributedBodyNativeView(s,f)),livingPlanet:measure('livingPlanetNativeView',()=>livingPlanetNativeView(s)),humanAgendas:measure('humanAgendasView',()=>humanAgendasView(s,campaignApi)),livingEarthStory:measure('livingEarthStoryView',()=>livingEarthStoryView(s,campaignApi)),microbialOrigin:measure('microbialOriginView',()=>microbialOriginView(s,f,campaignApi)),expeditionHeldBiomass:evolutionExpeditionsHeldMaterial(s),...lifeExpansionView(s,campaignApi,f),...experienceExpansionView(s,campaignApi,f),...campaignStoriesView(s,campaignApi,f),...evolutionView(s,campaignApi,f),...hungerView(s,campaignApi,f),federation:measure('federationView',()=>federationView(s,campaignApi)),regionalDevelopment:measure('regionalDevelopmentView',()=>regionalDevelopmentView(s,campaignApi,f)),fleet:measure('fleetView',()=>fleetView(s,campaignApi,f,fleetRouteDraft)),dominion:measure('dominionView',()=>dominionView(s,campaignApi,f)),configurations:measure('configurationsView',()=>configurationsView(s,campaignApi,f)),daughterPlans:measure('daughterPlansView',()=>daughterPlansView(s,campaignApi,f)),revelation:measure('revelationView',()=>revelationView(s,campaignApi)),story:measure('storyView',()=>storyView(s,campaignApi)),institutions:measure('institutionsView',()=>institutionsView(s,campaignApi,f)),anatomy:measure('anatomyView',()=>anatomyView(s,site)),origins:measure('originsView',()=>originsView(s)),production:measure('productionView',()=>productionView(s,campaignApi)),coordination:measure('coordinationView',()=>coordinationView(s,campaignApi,f)),identity:measure('identityView',()=>identityView(s)),regionalMobility:measure('regionalMobilityView',()=>regionalMobilityView(s,campaignApi,f)),strategicOperations:measure('strategicView',()=>strategicView(s,campaignApi,f,strategicDraft)),settlements:measure('settlementView',()=>settlementView(s,campaignApi,f)),descendants:measure('descendantsView',()=>descendantsView(s,campaignApi,f)),mobility:measure('mobilityView',()=>mobilityView(s,campaignApi,f)),governance:measure('governanceView',()=>governanceView(s,campaignApi)),forces:measure('forcesView',()=>forcesView(s,campaignApi,operationDraft,f)),campaign:{...campaignView(s,campaignApi),recognitionReason:recognitionReason(s,campaignApi)},sibling:measure('siblingView',()=>siblingView(s,campaignApi)),late:measure('lateView',()=>lateView(s,campaignApi,f)),phase:s.campaign.act,phaseLabel:['','I / Germination','II / Rooting','III / Revelation','IV / The Living World','V / Inheritance'][s.campaign.act],objective:!microbialOriginAdult(s)?{title:measure('microbialOriginView',()=>microbialOriginView(s,f,campaignApi)).stageName,description:"Follow the local gradient. Food becomes cells; cells become a body.",progress:s.microbialOrigin.jobs.filter(j=>j.status==='completed').length,target:5}:objective(s,f),attentionUsed:usedAttention(s),attentionCapacity:attention(s),availableBiomass:h?.biomass||0,ownedCount:owned(s).length,
    organs:ORGANS.map(o=>({...o,...regenerationOrganCopy(o,f.siteRates[site.id]),anatomy:anatomyOrganProfile(o.id),cost:costFor(s,o,site),disabledReason:buildReason(s,o,site)})),discoveries:DISCOVERIES.map(d=>{const plan=discoveryPlan(s,d,campaignApi),base=discoveryBaseReason(s,d);return {...d,...plan,disabledReason:base||discoveryReason(s,d),routes:plan.routes.map(r=>({...r,disabledReason:base||discoveryReason(s,d,r.id)}))};}),creatures:CREATURES.filter(c=>(c.act||1)<=s.campaign.act).map(c=>({...c,disabledReason:creatureReason(s,c,site)})),resolutions:RESOLUTIONS.map(r=>({...r,disabledReason:resolutionReason(s,r)})),
    siteActions:Object.fromEntries(s.sites.map(x=>[x.id,{explore:{cost:15,disabledReason:siteReason(s,x,'explore')},colonize:{cost:rootCost(s,x),disabledReason:siteReason(s,x,'colonize')}}])),actors:s.actors,
    ...(s.campaign.act===1&&canBrace(s,site)?{braceReason:projectReason(s,40,site)||''}:{}),
    nextThreat:{label:s.event?.id==='assault'?'Armed team at your body':d.defeated?'Standing down':d.assault>0?`Assault in ${Math.ceil(d.assault)}s`:d.investigation>0?`Investigation in ${Math.ceil(d.investigation)}s`:'No operation detected'},
    stanceDescription:s.stance==='conceal'?'62% gathering; exposure recedes.':s.stance==='growth'?'135% gathering; more eyes turn toward you.':'Steady growth and a quieter silhouette.'};
  const presentation=measure('knowledgePresentation',()=>knowledgePresentation(s,f));
  // These received filters share the exact same immutable view read. Reuse its
  // existing observations; do not construct each site's report again per row.
  const observations=new Map(presentation.mapSites.map(t=>[t.id,t.information?.current===true]));
  view.presentation={...presentation,...measure('receivedOwnerViews',()=>receivedOwnerViews(s,view,observations))};Object.assign(view.presentation,measure('receivedHorizons',()=>receivedHorizons(s,view,campaignApi,observations)));view.humanAgendas=mindContinuityHumanAgendaProjection(s,view.humanAgendas,campaignApi);
  view.predatoryFinale=predatoryFinaleView(s,campaignApi,f);view.planetaryInvasion=measure('planetaryInvasionView',()=>planetaryInvasionView(s,campaignApi,{displayRequest}));
  view.campaignTheaters=measure('campaignTheatersView',()=>campaignApi.campaignTheatersView(s,f));view.devouringCampaign=measure('devouringCampaignView',()=>devouringCampaignView(s,campaignApi,f));view.communityHunting=communityHuntingView(s,communityHuntApi);view.communityHuntLedger=communityHuntLedgerView(s);view.visitorCustody=visitorCustodyView(s);view.neuralHarvest=view.planetaryInvasion?.neuralHarvest||planetaryNeuralHarvestView(s,campaignApi);view.neuralAttention=allowAttentionOverextension(s)?planetaryAttentionState(s):null;view.firstContactAttackReason=firstContactAttackReason(s);if(s.event?.id==='community-hunt')view.currentEvent={...s.event,choices:communityHuntingEncounterChoices(s,communityHuntApi)};view.encounterConsumption=encounterConsumptionView(s);view.foodVulnerability={...foodVulnerabilityView(s,foodApi),targets:foodManagementTargets(s,foodContextApi)};view.colonyFields=colonyFieldsView(s,colonyApi);view.colonyDoctrines=colonyDoctrinesView(s,colonyDoctrineApi);view.advanceUntil=advanceUntilView(s,advanceUntilApi);view.startingScenario=startingScenarioView(s);view.colonyHumanResponse=colonyHumanResponseView(s,colonyResponseApi);view.localHabitat=localHabitatView(s,f);view.predatoryGrowth=predatoryGrowthView(s,f,{authorityReason:nativeAuthorityReason,defenseAt});view.localHabitatHeldMaterial=s.localHabitat?.gutKg||0;
  view.lifeAccount=lifeAccountView(s,{biosphereView:view.hungerBiosphere});view.approachAccount=approachAccountView(s,view);view.planetaryScale.regions=view.planetaryScale.regions.map(r=>({...r,...view.approachAccount.identityRegions[r.id]}));
  if(microbialOriginAdult(s)){view.livingArea=measure('livingAreaView',()=>livingAreaView(s,view));view.bodyPlans=measure('bodyPlansView',()=>bodyPlansView(s,view,campaignApi));}
  view.planetaryProgression=measure('planetaryProgressionView',()=>planetaryProgressionView(s,campaignApi,f));if((s.campaign.act||1)>=4&&microbialOriginAdult(s)&&!s.ending){view.secondaryObjective=view.objective;view.objective=planetaryProgressionObjective(s,campaignApi,f);}
  if(view.devouringCampaign?.selected&&microbialOriginAdult(s)&&!s.ending){view.secondaryObjective=view.objective;view.objective=view.devouringCampaign.objective;}
  if(microbialOriginAdult(s))view.livingWorldGuidance=livingWorldGuidance(s,view);
  Object.assign(view.presentation,receivedTerritory(s,view,campaignApi,observations));
  view.swarmPhysical=swarmPhysicalView(s,view);view.planetaryScale.regions=swarmPhysicalRegions(view.planetaryScale.regions,view.swarmPhysical);
  const fieldCoverage=hungerDomainsPhysicalCoverage(s,campaignApi,f);
  if(view.planetaryInvasion?.active){
    const bodies=view.planetaryInvasion.proof.body.nodes;
    for(const node of bodies){const theater=view.planetaryInvasion.theaters.find(t=>t.id===node.theaterId);if(!theater)continue;fieldCoverage.fronts.push({id:`planetary:${node.theaterId}`,domainId:theater.domainId,areaKm2:node.maintainedCoverageKm2,capital:node.tissueKg,name:theater.name});fieldCoverage.areaKm2+=node.maintainedCoverageKm2;}
    view.planetaryScale.stage='planetary invasion';view.planetaryScale.goal=view.planetaryInvasion.objective;
  }
  view.planetaryScale.fieldCoverage=fieldCoverage;
  view.planetaryScale.regions=view.planetaryScale.regions.map(r=>({...r,fieldPhysicalAreaKm2:r.discovered?fieldCoverage.fronts.filter(j=>r.id===`domain:${j.domainId}`).reduce((a,j)=>a+j.areaKm2,0):null}));
  view.livingOrganismConflicts=livingOrganismPhysicalConflicts(s,view,candidate=>forecast(candidate,true));
  view.livingOrganismCrises=triggeredLivingOrganismCrises(s,view);
  view.campaignBodyHistory=campaignBodyHistoryView(s,view);
  view.planetaryContinuity=s.ending?null:planetaryCommandSurvivor(s,campaignApi);
  view.hiveMutations=measure('hiveMutationsView',()=>hiveMutationsView(s,f,{...campaignApi,predatoryGrowthQuote}));
  view.campaignRegionalCommand=campaignRegionalCommandProjection(s,view.planetaryInvasion);
  view.worldNews=worldNewsView(s);view.planetaryRouteWindows=planetaryRouteWindowsView(s,routeWindowApi);
  view.hiveCommand=hiveCommandView(s,view,{authorityReason:nativeAuthorityReason});
  view.hiddenBodies=hiddenBodiesView(s,hiddenBodyApi);for(const t of view.planetaryInvasion?.theaters||[])for(const site of t.namedSites||[])if(site.discovered)site.hiddenBodyFinding=returnedHiddenBodyFinding(s,site.siteId);if(view.feedingFronts)view.feedingFronts.paused=!!s.paused;if(view.planetaryInvasion)view.planetaryInvasion.paused=!!s.paused;
  if(displayRequest)view.displayProjection={version:1,tab:displayRequest.tab,siteId:s.selectedSite,theaterId:view.planetaryInvasion?.displayProjection?.theaterId??displayRequest.theaterId,sections:{global:'current',cognitionOffers:view.planetaryInvasion?.displayProjection?.cognitionOffers||{}}};
  if(!includePlanning)return finalizeDisplayProjection(view,displayRequest);
  const existing={build:new Map(view.organs.map(d=>[d.id,d])),research:new Map(view.discoveries.map(d=>[d.id,d])),creature:new Map(view.creatures.map(d=>[d.id,d])),resolve:new Map(view.resolutions.map(d=>[d.id,d])),megaproject:new Map(view.late.projects.map(d=>[d.id,d]))},baseRequirements=new Map();
  const planningStarted=profile?performance.now():0;
  view.planning=planningView(s,view,{organs:ORGANS,discoveries:DISCOVERIES,creatures:CREATURES,resolutions:RESOLUTIONS,megaprojects:MEGAPROJECTS},{...campaignApi,
    requirements:(cost,source,slots)=>{const key=source?.id||'none';if(!baseRequirements.has(key))baseRequirements.set(key,projectRequirements(s,0,source,0));return baseRequirements.get(key).map(r=>r.id==='material'?{...r,label:`Needs ${cost} biomass at ${source?.name||'the funding site'} (${Math.floor(source?.biomass||0)} stored).`,met:!!source&&source.biomass+1e-8>=cost}:r.id==='attention'?{...r,label:allowAttentionOverextension(s)?`Adds ${slots} shared attention demand (${view.attentionUsed} used / ${view.attentionCapacity} capacity); overextension slows coordinated work.`:`Needs ${slots} free attention (${Math.max(0,view.attentionCapacity-view.attentionUsed)} available).`,met:allowAttentionOverextension(s)||view.attentionUsed+slots<=view.attentionCapacity}:r);},
    quote:(kind,d,selected)=>{
      if(kind==='build'){const available=existing.build.get(d.id);const permission=d.id==='ark'&&fundedArkPermission(s,selected.id,campaignApi);return {cost:available?.cost??costFor(s,d,selected),disabledReason:available?.disabledReason??buildReason(s,d,selected),sourceId:permission?.sourceId,fundedPermission:!!permission};}
      if(kind==='research'){const available=existing.research.get(d.id),plan=available||discoveryPlan(s,d,campaignApi);return {plan,cost:plan.cost,disabledReason:available?.disabledReason??discoveryBaseReason(s,d)};}
      if(kind==='creature')return {disabledReason:existing.creature.get(d.id)?.disabledReason??creatureReason(s,d,selected)};
      if(kind==='resolve')return existing.resolve.get(d.id);
      if(kind==='megaproject')return {...existing.megaproject.get(d.id),sourceId:daughterAt(s,selected)?h?.id:selected.id};
      if(kind==='finale')return {...d,sourceId:d.fundingSiteId};
      if(kind==='defend')return {disabledReason:!canBrace(s,selected)?'Discover The shape of danger first.':projectReason(s,40,selected)};
      if(kind==='treaty')return {disabledReason:d.treatyReason};
      return view.siteActions[d.id][kind];
    }});
  if(profile)profile('planningView',performance.now()-planningStarted);
  if(s.event?.id==='city_crisis')view.currentEvent={...s.event,choices:s.event.choices.map(c=>{
    if(['wait','refuse'].includes(c.id))return {...c};
    const q=c.id==='consume'?campaignCityConsumptionQuote(s):campaignCityServiceQuote(s,c.id);
    const detail=c.description.replace(/^[^.]*\.\s*/,'');
    return {...c,description:`${q.cost.toLocaleString('en-US')} kg committed; ${q.duration.toLocaleString('en-US')} seconds of supplied work. ${detail}${q.serviceEnergy?` Continuing shelter demand: ${q.serviceEnergy.toFixed(2)} energy, plus its access agreement.`:''}`,disabledReason:cityPreparationReason(s,c.id)};
  })};
  return finalizeDisplayProjection(view,displayRequest);
}
function start(s,kind,target,name,cost,duration,site,slots=1,energy=2){
  site.biomass=Math.max(0,site.biomass-cost);s.stats.spent+=cost;
  s.projects.push({id:`p${++s.serial}`,kind,target,name,cost,duration,progress:0,siteId:site.id,attention:slots,energy,blockedReason:''});
  bindConstructionConsent(s,s.projects.at(-1));
  sync(s);note(s,`${name} begins. ${cost} biomass committed.`);return ok();
}
function startFunded(s,kind,target,name,cost,duration,site,source,slots=1,energy=2){
  const result=start(s,kind,target,name,cost,duration,source,slots,energy);
  const project=s.projects.at(-1);project.siteId=site.id;project.fundingSiteId=source.id;bindConstructionConsent(s,project);
  return result;
}
function completeAction(s,result){if(result?.ok){for(const v of fleetVessels(s))reconcileLots(v);reconcileHarvestReserves(s);sync(s);observeHumanAgendas(s,campaignApi);recordLivingFeedback(s,true);}return result;}
export function act(s,action,p={}){nativeAttentionSnapshots.delete(s);readPhases.delete(s);const result=actInternal(s,action,p);return result?.continuation?result:completeAction(s,result);}
// Both public Next modes share the same milestones and native microsteps.
// The browser consumes this iterator once per frame; other callers may drain it.
function* nextSteps(s){
  const wasPaused=s.paused,before=advanceMilestones(s);let reason='the five-minute limit';
  try{
    for(let i=0;i<1200&&!s.event&&!worldDecisionPending(s)&&!s.ending;i++){
      s.paused=false;step(s,DT/s.speed);
      if(s.event||worldDecisionPending(s)){reason=s.event?.title||worldDecisionPending(s)?.title||'A decision needs you';break;}
      if(s.ending){reason=s.ending.title||s.ending.kind;break;}
      const after=advanceMilestones(s);
      const changes=[...after].filter(([key,row])=>!before.has(key)||before.get(key).value!==row.value);
      const changed=changes.find(([key])=>key==='warning')||changes.find(([key])=>key==='compact')||changes[0];
      const removed=changed?null:[...before].find(([key])=>!after.has(key));
      if(changed||removed){reason=changed?changed[1].message:removed[1].ended;break;}
      // Between steps, saves and the UI retain the caller's pause state.
      s.paused=wasPaused;
      yield;
    }
    return ok(`Time advanced to ${reason}.`);
  }finally{
    if(!s.event&&!worldDecisionPending(s)&&!s.ending)s.paused=wasPaused;
  }
}
function* cooperativeNext(s){
  try{return yield* nextSteps(s);}
  finally{completeAction(s,ok());}
}
function actInternal(s,action,p={}){
  // Stopping a bounded permission cannot start work or resolve a pending story.
  if(action==='planetary-foothold-stop'||action==='planetary-awakening-prepare-stop')return planetaryInvasionAction(s,action,p,campaignApi);
  if(action.startsWith('advance-until-'))return advanceUntilAction(s,action,p,advanceUntilApi);
  if(action==='guidance-acknowledge'){if(!['colony-flow','staged-orders'].includes(p.id))return no('Unknown guidance.');markOpeningLesson(s,p.id);return ok('Guidance dismissed; your orders and resources are unchanged.');}
  if(action.startsWith('food-')){if(s.event||s.ending)return no('Resolve the current decision first.');return foodVulnerabilityAction(s,action,p,foodApi);}
  if(action==='world-news-read')return worldNewsAction(s,p.id);
  if(action==='deprecated-paths-toggle'){if(typeof p.enabled!=='boolean')return no('Choose whether to show the deprecated paths.');s.deprecatedPathsEnabled=p.enabled;return ok(p.enabled?'Deprecated secondary paths enabled.':'Main devouring campaign restored.');}
  if(p.vesselId&&!action.startsWith('fleet-')){const v=vesselById(s,p.vesselId);if(!v||v.controllerId!=='player')return no('This vessel is not under your command.');if(s.late.ark!==v.body)return withVessel(s,v.id,()=>act(s,action,p));}
  if(action.startsWith('fleet-')&&p.actorId&&p.actorId!=='player')return no('Autonomous owners decide their own fleet commands.');
  if(action==='ark-mobilize')action='fleet-mobilize';
  if(action==='voyage'||action==='launch'){p={...p,vesselId:p.vesselId||currentVesselId(s),targetId:p.id||(action==='launch'?'lunar_refuge':undefined)};action='fleet-voyage';}
  if(action==='cancel-voyage'){p={...p,vesselId:p.vesselId||currentVesselId(s)};action=s.fleet.convoys.some(c=>c.vesselIds.includes(p.vesselId))?'fleet-convoy-retreat':'fleet-retreat';}
  const result=applyAction(s,action,p);
  if(result.ok&&action==='land-permission')fleetRenewConstructionConsent(s,p.siteId||s.selectedSite,p.purpose);
  if(result.ok&&Object.values(s.late.commissioning.records).some(r=>r.progress>0)&&!['pause','speed','name','next','wait-project'].includes(action)){
    const physical=forecast(s,true);
    for(const id of Object.keys(s.late.commissioning.records))if(commissioningView(s,byId(s.sites,id),physical).requirements.some(r=>!r.met))resetCommissioning(s,id);
  }
  return result;
}
// Only discrete milestones enter this microstep snapshot: never balances,
// fractional progress, countdowns, getView(), or a whole-state clone.
function advanceMilestones(s){
  const rows=new Map(),add=(key,value,message,ended=message)=>rows.set(key,{value:JSON.stringify(value),message,ended});
  if(s.localHabitat?.job){const j=s.localHabitat.job;add('local-tissue-work',j.kind+':'+j.id,`${j.name} beginning`,`${j.name} completed or stopped`);}
  if(s.firstContact?.hunt?.preparation)add('hunt-preparation',s.firstContact.hunt.preparation.id,'Hunt preparation beginning','Hunt preparation completed or stopped');
  if(s.firstContact)add('local-human-response',s.firstContact.phase,`Human response: ${s.firstContact.phase}`);
  for(const c of s.communityHunting?.cases||[]){if(['opportunity','contact','report','search','located'].includes(c.status)||c.outcome==='captured')add(`community-case:${c.id}`,[c.status,c.outcome,c.preparation?.id||null,c.method,c.searches?.length||0],`Community response changed at ${c.communityId}.`);}
  for(const job of hungerWork(s))add(`hunger-work:${job.id}`,job.status,`${job.name||job.kind||job.id} reached ${job.status}.`,`${job.name||job.kind||job.id} finished its current stage.`);
  if(s.hungerSovereignty?.pending)add('political-transition',s.hungerSovereignty.pending.id,'Political transition began.','The political transition finished or stopped.');
  for(const job of [...lifeBodyWork(s),...lifeWorldWork(s),...experienceWorldWork(s),...campaignFrontiersWork(s)])add(`life-work:${job.id}`,true,`${job.name||job.id} beginning`,`${job.name||job.id} finishing or stopping`);
  if(s.microbialOrigin)add('microbial-stage',s.microbialOrigin.stage,`Your microscopic life becomes ${s.microbialOrigin.stage}.`);
  add('city',s.campaign.city.status,`Leth becoming ${s.campaign.city.status}`);
  add('loss',s.stats.branchesLost,'a branch being lost');
  for(const p of s.projects)add(`project:${p.id}`,true,`${p.name} beginning`,`${p.name} finishing or stopping`);
  for(const g of s.forces.groups)add(`group:${g.id}`,[g.location.kind,g.location.siteId,g.location.from,g.location.to],`${g.formId} ${g.id} ${g.location.kind==='travel'?'departing':g.location.kind==='ark'?'embarking':`arriving at ${byId(s.sites,g.location.siteId)?.name||g.location.siteId}`}`,`${g.formId} ${g.id} being lost`);
  for(const o of s.forces.operations)add(`operation:${o.id}`,o.status,`${o.kind} operation ${o.id} becoming ${o.status}`,`operation ${o.id} ending`);
  add('voyage',s.late.ark.voyage?[s.late.ark.voyage.from,s.late.ark.voyage.to]:s.late.ark.location,'the ark arriving or beginning a voyage');
  for(const a of s.governance.agreements)add(`agreement:${a.id}`,[a.status,!!a.asset],`agreement ${a.id} becoming ${a.status}${a.asset?' with its completed asset':''}`);
  for(const d of s.campaign.daughters)add(`daughter:${d.id}`,[d.status,d.holdings,d.discoveries],`${d.name} changing her status, territory or discoveries`);
  for(const j of s.mobility.jobs)add(`mobility:${j.id}`,true,`ark anatomy work ${j.id} starting`,`ark anatomy work ${j.id} finishing`);
  for(const p of s.settlements.programs)add(`settlement:${p.id}`,[p.status,p.sustained>=120],`settlement ${p.id} becoming ${p.status}${p.sustained>=120?' with sustained service':''}`);
  for(const j of s.descendants.jobs)add(`birth:${j.id}`,true,`descendant work ${j.id} beginning`,`descendant work ${j.id} ending`);
  for(const r of s.descendants.records)add(`descendant:${r.daughterId}`,r.proof?.qualifiedAt,`descendant ${r.daughterId} changing its independence qualification`);
  for(const [id,r] of Object.entries(s.late.commissioning.records))if(r.qualifiedAt!==null)add(`commission:${id}`,r.qualifiedAt,`${byId(s.sites,id)?.name||id} qualifying as an independent home`,`${id} losing its home qualification`);
  for(const p of s.institutions.projects)add(`institution:${p.id}`,p.status,`institutional ${p.kind} at ${byId(s.sites,p.siteId)?.name||p.siteId} becoming ${p.status}`,`institutional ${p.kind} ending`);
  for(const j of s.dominion.jobs)add(`government:${j.id}`,true,`paid ${j.kind} at ${j.siteId} beginning`,`paid ${j.kind} at ${j.siteId} completing or stopping`);
  for(const o of s.dominion.offers)add(`terms:${o.id}`,o.status,`civic counteroffer ${o.id} becoming ${o.status}`);
  for(const j of s.lineage.jobs)add(`lineage:${j.id}`,true,`Mother's ${j.kind} at ${j.siteId} beginning`,`Mother's ${j.kind} at ${j.siteId} completing or stopping`);
  add('mother-stage',s.late.mother.stage,`Mother entering ${s.late.mother.stage}`);
  add('mother-talks',s.lineage.negotiation?.startedAt??null,'Mother negotiations beginning or concluding');
  const c=s.lineage.compact;add('compact',c?[c.status,c.deliveries,c.arrears>0,c.breach]:null,c?`Mother's ${c.kind} compact ${c.status}${c.arrears>0?' with an unmet-clause warning':''}`:'the Mother compact ending');
  const rival=s.sibling.rivalry.plan;add('rival',rival?[rival.id,rival.status,rival.response]:null,rival?`Bracken's claim at ${rival.targetId} becoming ${rival.status}`:'Bracken’s claim ending');
  for(const j of s.regionalMobility.jobs)add(`regional:${j.id}`,regionalMobilityStage(j),`${j.organId} relocation ${j.id} reaching ${regionalMobilityStage(j)}`,`${j.organId} relocation ${j.id} arriving or stopping`);
  for(const j of s.strategicOperations.jobs)add(`strategic:${j.id}`,[j.progress>=j.prepareDuration,j.delivered>=j.reserve,j.manifest?.map(m=>m.status)],`${j.emergency?'emergency ':''}${j.kind} ${j.id} reaching a physical departure or cargo milestone`,`${j.kind} ${j.id} ending`);
  for(const r of s.strategicOperations.records)add(`objective:${r.id}`,r.status,`${r.kind} ${r.id} becoming ${r.status}`);
  for(let i=s.log.length-1;i>=0;i--)if(s.log[i].tone==='warning'){add('warning',s.log[i].id,`a new warning: ${s.log[i].text}`);break;}
  return rows;
}

function contestedPlanetCommitmentReason(s,action){
  if(s.ending)return 'This life has ended.';
  if(experienceFinalesInAftermath(s))return 'The material campaign is complete. Visit the remaining places or keep the earned ending.';
  if(s.event||worldDecisionPending(s))return 'Answer or defer the current moment before changing its commitments.';
  return microbialOriginReason(s,action)||'';
}

function campaignCommandGuard(s,action,p={}){
  const approachGuard=livingOrganismGuard(s,action,p,campaignApi)||dominionPassageGuard(s,action,p)||interlockingApproachesGuard(s,action,p,campaignApi);if(approachGuard)return approachGuard;
  const storyGuard=contestedCommandGuard(s,action,p)||coexistenceGuard(s,action,p)||earthPressureStoryGuard(s,action,p,campaignApi)||planetaryDevelopmentDecisionReason(s,action,p)||mindContinuityDecisionReason(s,action,p,campaignApi)||civicPowersDecisionReason(s,action,p,campaignApi)||distributedMutationReason(s,action,p)||livingEarthStoryGuard(s,action,p,campaignApi)||humanAgendaDecisionReason(s,action,p);return storyGuard;
}
function swarmRaidCommitmentReason(s,action,p={}){
 const r=s.swarmRaids?.records.find(x=>x.id===p.raidId);
 const ids=action==='process'?[r?.targetId,r?.location?.siteId]:[p.siteId||p.targetId];
 for(const siteId of new Set(ids.filter(Boolean))){const why=campaignCommandGuard(s,'life-incorporation-feed',{siteId});if(why)return why;}
 return contestedPlanetCommitmentReason(s,'swarm-raid-'+action);
}

function applyAction(s,action,p={}){
  sync(s);
  const guard=campaignCommandGuard(s,action,p);if(guard)return no(guard);
  if(action.startsWith('earth-pressure-story-'))return earthPressureStoryAction(s,action,p,campaignApi)||no('This regional campaign moment is unavailable.');
  if(action.startsWith('living-earth-story-'))return livingEarthStoryAction(s,action,p,campaignApi)||no('This regional story action is unavailable.');
  if(action.startsWith('human-coalition-')||action.startsWith('life-coalition-'))return humanCooperationAction(s,action,p,campaignApi)||no('This human cooperation choice is unavailable.');
  if(action.startsWith('contested-')){const blocked=contestedPlanetCommitmentReason(s,action);if(blocked)return no(blocked);return contestedPlanetAction(s,action,p,campaignApi)||no('This contested planet action is unavailable.');}
  const microscopicReason=microbialOriginReason(s,action);if(microscopicReason)return no(microscopicReason);
  if(['fleet-voyage','fleet-mobilize','fleet-order','fleet-convoy'].includes(action)&&hungerDomainsVesselBusy(s,p.vesselId||currentVesselId(s)))return no('Return the continental expedition before reassigning its supporting vessel.');
if(action.startsWith('campaign-theater-')||action.startsWith('campaign-order-'))return campaignTheatersAction(s,action,p,campaignApi);
if(action.startsWith('hidden-'))return hiddenBodiesAction(s,action,p,hiddenBodyApi);
if(action==='community-hunt')return communityHuntingAction(s,action,p,communityHuntApi);
if(action==='visitor-custody'&&s.event?.id==='visitor-custody')return chooseEvent(s,p.id);
if(action==='visitor-custody')return visitorCustodyAction(s,action,p,{note,onOutcome:(state,outcome)=>firstContactCustodyOutcome(state,outcome,{note})});
  if(action==='life-contact-action')return firstContactAction(s,action,p,{note});
  if(action==='feed'&&localHabitatActive(s,byId(s.sites,p.siteId||s.selectedSite)||home(s))&&(byId(s.sites,p.siteId||s.selectedSite)||home(s)).organs.feeder)return no('Your tendrils feed automatically from the selected local source. Choose a route or improve the bottleneck instead.');
  if(action==='feed'){const micro=microbialOriginGather(s,campaignApi);if(micro)return micro;}
  if(action.startsWith('life-microbe-'))return microbialOriginAction(s,action,p,campaignApi)||no('This microscopic action is unavailable.');
  const pathReason=hungerPathsReason(s,action,p);if(pathReason)return no(pathReason);
  const politicalReason=planetaryCommandPolicyReason(s,action,p);if(politicalReason)return no(politicalReason);
  if(action.startsWith('swarm-raid-')){const blocked=contestedPlanetCommitmentReason(s,action)||(['swarm-raid-start','swarm-raid-process'].includes(action)?swarmRaidCommitmentReason(s,action==='swarm-raid-start'?'start':'process',p):'');if(blocked)return no(blocked);return swarmRaidAction(s,action,p,campaignApi);}
  if(action.startsWith('planetary-response-'))return no('Independent institutions choose and fund their own responses. These interventions are available only to isolated development tools.');
  if(['living-body-','feeding-front-','organism-path-'].some(prefix=>action.startsWith(prefix))){const blocked=contestedPlanetCommitmentReason(s,action);if(blocked)return no(blocked);return livingOrganismAction(s,action,p,campaignApi)||no('This living undertaking is unavailable.');}
  if(['domain-unification-','migration-','cooperation-','jurisdiction-'].some(prefix=>action.startsWith(prefix))){const blocked=contestedPlanetCommitmentReason(s,action);if(blocked)return no(blocked);return interlockingApproachesAction(s,action,p,campaignApi)||no('This undertaking is unavailable.');}
  if(action.startsWith('life-engagement-')){if(lifeDecisionPending(s)||s.livingEarthStory?.pending||s.earthPressureStory?.pending)return no('Answer the current personal moment first.');return planetaryEngagementAction(s,action,p,campaignApi);}
  if(action==='pause'){if(s.event||worldDecisionPending(s)||s.ending||experienceFinalesInAftermath(s))return no('This moment is waiting for your answer.');s.paused=!s.paused;return ok();}
  if(action==='speed'){if(![1,3,10].includes(p.value))return no('Choose 1×, 3×, or 10×.');s.speed=p.value;return ok();}
  if(evolutionAftermathBlocksOtherEndingAction(s,action))return no('Continue or leave the final visit already begun. Its choices are kept together.');
  const identityResult=identityAction(s,action,p,campaignApi);if(identityResult)return identityResult;
  if(action==='choice')return choose(s,p.id);
  if(action==='life-finale-keep-ending'&&s.experienceFinales?.resolution?.pendingEnding)return experienceExpansionAction(s,action,p,campaignApi);
  if(experienceFinalesInAftermath(s)&&!experienceFinalesAllowsEndedAction(action)&&action!=='life-finale-keep-ending'&&!['life-body-inspect','life-body-scale'].includes(action))return no('The material campaign is complete. Visit the remaining places or keep the earned ending.');
  if(action.startsWith('story-')){if(s.ending||worldDecisionPending(s)||s.event&&!(action==='story-defer'&&s.story?.pending?.eventId===s.event.id))return no('Answer or defer the moment before you.');return storyAction(s,action,p,campaignApi)||no('This correspondence is not available.');}
  if(action.startsWith('life-')){if(s.ending&&!['life-body-inspect','life-body-scale','life-rhythm-coda'].includes(action)&&!experienceFinalesAllowsEndedAction(action)&&!evolutionAftermathAllowsEndedAction(action))return no('This life has ended. Its places and memories remain available to visit.');if(s.event)return no('Answer the moment before you.');if(worldDecisionPending(s)&&!action.startsWith('life-story-')&&!['life-body-inspect','life-body-scale','life-rhythm-coda'].includes(action))return no('Answer or defer the personal moment before changing its commitments.');const result=coexistenceCitiesAction(s,action,p,campaignApi)||coexistenceBodyAction(s,action,p,campaignApi)||coexistenceOccupationAction(s,action,p,campaignApi)||coexistenceLivesAction(s,action,p,campaignApi)||earthPoliticsAction(s,action,p,campaignApi)||predatoryCampaignAction(s,action,p,campaignApi)||(['corridor','evacuation','sever','reclaim','organ','withdrawal','salvage','restore','repair','cancel'].some(id=>action===`life-conflict-${id}`)?livingConflictAction(s,action,p,campaignApi):null)||livingPlanetAction(s,action,p,campaignApi)||humanAgendasAction(s,action,p,campaignApi)||bodyPlansAction(s,action,p,campaignApi)||hungerAction(s,action,p,campaignApi)||evolutionAction(s,action,p,campaignApi)||campaignStoriesAction(s,action,p,campaignApi)||experienceExpansionAction(s,action,p,campaignApi)||lifeExpansionAction(s,action,p,campaignApi);if(result){sync(s);return result;}}
  if(s.ending)return no('This life has ended.');
  if(s.event||worldDecisionPending(s))return no('Answer or defer the moment before you.');
  if(action.startsWith('hive-mutation'))return hiveMutationsAction(s,action,p,campaignApi);
  if(action==='predatory-growth')return predatoryGrowthAction(s,action,p,{note,authorityReason:nativeAuthorityReason});
  if(action==='planetary-window-policy')return planetaryRouteWindowAction(s,action,p,routeWindowApi);
  if(['colony-objective','colony-decoy','colony-human-stop'].includes(action))return colonyHumanAction(s,action,p,colonyResponseApi);
  if(action.startsWith('colony-doctrine-'))return colonyDoctrineAction(s,action,p,colonyDoctrineApi);
  if(action.startsWith('colony-'))return colonyFieldAction(s,action,p,colonyApi);
  if(action==='local-habitat')return localHabitatAction(s,action,p,{note,communityHuntingLocalEvidence});
  if(action.startsWith('planetary-foothold-')||action.startsWith('planetary-lunar-')||action.startsWith('planetary-awakening-')||action.startsWith('planetary-substrate-')||action.startsWith('planetary-invasion-')||action.startsWith('planetary-metabolism-')||action.startsWith('planetary-frontier-')||action.startsWith('planetary-clearance-')||action.startsWith('planetary-nuclear-')||action.startsWith('planetary-cognition-')||action.startsWith('planetary-outcome-')||action.startsWith('planetary-knowledge-')||action.startsWith('planetary-neural-')||action.startsWith('planetary-sector-')||['planetary-assault','planetary-withdraw','planetary-roundup','planetary-recon'].includes(action))return planetaryInvasionAction(s,action,p,campaignApi);
  if(action.startsWith('predatory-finale-'))return predatoryFinaleAction(s,action,p,campaignApi);
  if(action==='earth-observer-disclose'||action==='earth-observer-follow')return earthObserversAction(s,action,p,campaignApi)||no('This observer disclosure is unavailable.');
  if(action.startsWith('civic-powers-'))return civicPowersAction(s,action,p,campaignApi)||no('This civic command is unavailable.');
  if(action.startsWith('civilization-'))return planetaryCivilizationAction(s,action,p,campaignApi);
  if(action.startsWith('regional-fleet-')||action.startsWith('regional-order'))return regionalTransportAction(s,action,p,campaignApi);
  if(action.startsWith('planetary-scale-'))return planetaryScaleAction(s,action,p,campaignApi);
  if(action.startsWith('planetary-development-'))return planetaryDevelopmentAction(s,action,p,campaignApi)||no('This planetary development is unavailable.');
  if(action.startsWith('mind-'))return mindContinuityAction(s,action,p,campaignApi)||no('This mind command is unavailable.');
  if(action.startsWith('body-'))return distributedBodyAction(s,action,p,campaignApi)||no('This body command is unavailable.');
  if(action==='wait-project'){
    const target=findWaitTarget(s,p.id);if(!target)return no('Choose an active project to wait for.');
    const blocker=selectedWaitBlocker(s,target,forecast(s),campaignApi);
    if(blocker)return {ok:true,waiting:false,interrupted:true,message:`${target.name} is stopped: ${blocker}`};
    const before=importantWaitSnapshot(s),wasPaused=s.paused;let message='',waiting=true,completed=false,interrupted=false;
    // Bounded execution slices keep the browser responsive. The UI continues
    // this same selected wait until completion, an interruption or cancellation.
    const seconds=Math.min(300,Math.max(.25,Number.isFinite(p.seconds)?p.seconds:300));s.paused=false;
    for(let i=0;i<Math.ceil(seconds/DT);i++){
      const previous=findWaitTarget(s,p.id);step(s,DT/s.speed);
      if(s.event||worldDecisionPending(s)||s.ending){message=s.event?.title||worldDecisionPending(s)?.title||s.ending?.title||'A decision needs you.';interrupted=true;waiting=false;break;}
      const current=findWaitTarget(s,p.id);
      if(!current){({message,completed,interrupted}=selectedWaitOutcome(s,previous||target));waiting=false;break;}
      const transition=selectedWaitTransition(previous,current);
      if(transition){message=transition;interrupted=true;waiting=false;break;}
      const important=importantWaitChange(before,importantWaitSnapshot(s));
      if(important){message=important;interrupted=true;waiting=false;break;}
      if(!waitTargetProgressed(previous,current)){const stopped=selectedWaitBlocker(s,current,forecast(s),campaignApi);if(stopped||!['strategic','government'].includes(p.id.split(':')[0])){message=`${target.name} is stopped: ${stopped||current.reason||'Its local service or access needs attention.'}`;interrupted=true;waiting=false;break;}}
    }
    if(!s.event&&!worldDecisionPending(s)&&!s.ending)s.paused=wasPaused;
    return {ok:true,waiting,completed,interrupted,message:message||`Waiting for ${target.name}.`};
  }
  if(action==='next'){
    if(p.cooperative)return {ok:true,continuation:cooperativeNext(s)};
    const continuation=nextSteps(s);let result;
    do{result=continuation.next();}while(!result.done);
    return result.value;
  }
  const actionSite=p.siteId||p.sourceId||s.selectedSite;
  if(hungerSwarmLandBusy(s,actionSite)&&['mobility-strip','dominion-consume','delegate','descendant-create','regional-mobility-start','strategic-withdrawal','ark-mobilize','fleet-mobilize','reabsorb','molt','mobility-pack'].includes(action))return no('Finish or cancel local swarm work before changing its body or feeding ground.');
  if(evolutionExpeditionsSiteBusy(s,actionSite)&&['delegate','descendant-create','mobility-strip','ark-mobilize','fleet-mobilize','dominion-consume','dominion-appropriate','dominion-reconcile','reabsorb','molt','mobility-pack','regional-mobility-start','strategic-withdrawal'].includes(action))return no('Return or retreat the expedition before dismantling or transferring its supporting body.');
  if(evolutionExpeditionsMindBusy(s,p.id)&&['recall','daughter-independence'].includes(action))return no('Let her finish witnessing the expedition before changing her authority.');
  if(federationSiteBusy(s,actionSite)&&['delegate','descendant-create','mobility-strip','ark-mobilize','fleet-mobilize','dominion-consume','dominion-appropriate','dominion-reconcile'].includes(action))return no('Finish or return the funded federation contributions before changing this body.');
  if(daughterPlansSiteBusy(s,actionSite)&&['delegate','descendant-create','mobility-strip','ark-mobilize','fleet-mobilize','dominion-consume','dominion-appropriate','dominion-reconcile'].includes(action))return no('Finish or cancel the daughter planning commitment before changing this body.');
  if(['recall','daughter-independence'].includes(action)&&federationMindBusy(s,p.id))return no('Finish or return the funded federation undertaking before changing her authority.');
  if((action==='recall'||action==='daughter-independence'||action.startsWith('mandate-'))&&s.daughterPlans.records.some(r=>r.status==='building'&&r.daughterId===p.id))return no('Finish or cancel the daughter planning commitment before changing her authority or mandate.');
  if(evolutionBodyBusy(s,actionSite)&&['reabsorb','molt','delegate','descendant-create','ark-mobilize','fleet-mobilize'].includes(action))return no('Finish or cancel the sensory adaptation before changing this body’s anatomy or command.');
  if(strategicSiteBusy(s,actionSite)&&['build','creature','delegate','descendant-create','dominion-terms','regional-mobility-start','reabsorb','molt','mobility-pack','mobility-strip','ark-mobilize','fleet-mobilize'].includes(action))return no('Finish or abort the organized withdrawal before making another commitment here.');
  if(['delegate','descendant-create'].includes(action)&&adaptationsWork(s).some(j=>j.siteId===actionSite))return no('Finish or cancel the local creature adaptation before transferring authority.');
  if(regionalMobilitySiteBusy(s,actionSite)&&['delegate','descendant-create','mobility-strip','ark-mobilize','fleet-mobilize','dominion-consume','dominion-appropriate','dominion-reconcile'].includes(action))return no('Finish or cancel the regional anatomy journey before changing this body.');
  const fleetResult=fleetAction(s,action,p,campaignApi);if(fleetResult){sync(s);return fleetResult;}
  const settlementResult=settlementAction(s,action,p,campaignApi);if(settlementResult){sync(s);return settlementResult;}
  const descendantResult=descendantsAction(s,action,p,campaignApi);if(descendantResult){sync(s);return descendantResult;}
  if(['delegate','reabsorb','mobility-pack','mobility-unpack','mobility-strip','ark-mobilize','fleet-mobilize'].includes(action)&&descendantsSiteBusy(s,p.siteId||s.selectedSite))return no('Finish or cancel this body’s differentiation first.');
  const mobilityResult=mobilityAction(s,action,p,campaignApi);if(mobilityResult){sync(s);return mobilityResult;}
  for(const handler of [federationAction,regionalDevelopmentAction,civicCommitmentsAction,coordinationAction,productionAction,regionalMobilityAction,strategicAction,institutionsAction,dominionAction,daughterPlansAction]){const result=handler(s,action,p,campaignApi);if(result){sync(s);return result;}}
  if((action==='finale'||action.startsWith('inheritance-'))&&s.experienceFinales?.resolution?.pendingEnding)return no('Finish or leave the current resolution before changing the earned inheritance.');
  const lateResult=lateAction(s,action,p,campaignApi);if(lateResult){sync(s);return lateResult;}
  const forcesResult=forcesAction(s,action,p,campaignApi);if(forcesResult){sync(s);return forcesResult;}
  const governanceResult=governanceAction(s,action,p,campaignApi);if(governanceResult){sync(s);return governanceResult;}
  if(!home(s))return no('Your surviving ark must establish a rooted home before this action can proceed.');
  if(action==='delegate'&&mobilitySiteBusy(s,p.siteId||p.id||s.selectedSite))return no('Finish or cancel the local anatomy transition before transferring authority.');
  const campaignResult=campaignAction(s,action,p,campaignApi);if(campaignResult){sync(s);return campaignResult;}
  const siblingResult=siblingAction(s,action,p,campaignApi);if(siblingResult){sync(s);return siblingResult;}
  const site=byId(s.sites,p.siteId||s.selectedSite)||home(s),h=home(s);let d,reason;
  if(action==='feed'){
    const marineReason=hungerMarineFeedingReason(s,site,'harvest');if(marineReason)return no(marineReason);
    if(!site?.owned)return no('Feed in a location you have rooted.');
    if(authorityReason(s,site))return no(authorityReason(s,site));
    if(foodSourceIsolated(s,`site:${site.id}:ecology`))return no('This intake is isolated. Reopen it before feeding.');const amount=Math.min(3*foodTreatmentWorkFactor(s,`site:${site.id}`),livingPlanetAvailableFeedstock(s,site,protectedHabitatStock(s,site)));if(amount<=0)return no(protectedHabitatStock(s,site)>0?'This ground is at its protected habitat floor. Let it recover or explicitly change your preservation commitment.':'Nothing remains here to gather. Let the land recover or seek another site.');
    hungerBiosphereRecordHarvest(s,site,amount);const food=resolveFoodCondition(s,{sourceKey:`site:${site.id}:ecology`,rawKg:amount,massBefore:site.feedstock,baseUsableKg:amount,digestorId:`site:${site.id}`,siteId:site.id},foodApi);site.feedstock-=amount;livingPlanetRecordHarvest(s,site,amount);site.biomass+=food.usableKg;s.totalGathered+=food.usableKg;s.stats.gathered+=food.usableKg;s.stats.lost+=food.wasteExtraKg;s.exposure=clamp(s.exposure+.015,0,100);resetCommissioning(s,site.id);sync(s);return ok();
  }
  if(action==='stance'){if(!['balanced','growth','conceal'].includes(p.id))return no('Unknown priority.');s.stance=p.id;return ok();}
  if(action==='reserve'){if(!site?.owned||!LOCAL_RESERVES.includes(p.value))return no('Choose a valid local reserve.');if(authorityReason(s,site))return no(authorityReason(s,site));site.reserve=p.value;return ok();}
  if(action==='build'){d=byId(ORGANS,p.id);if(!d)return no('Unknown organ.');reason=buildReason(s,d,site);if(reason)return no(reason);const permission=d.id==='ark'&&fundedArkPermission(s,site.id,campaignApi);if(permission){const result=startFunded(s,'build',d.id,d.name,costFor(s,d,site),d.duration,site,byId(s.sites,permission.sourceId),d.attention);if(!bindFundedArk(s,site.id,s.projects.at(-1),campaignApi))throw new Error('Funded ark title changed during atomic construction.');return result;}return start(s,'build',d.id,d.name,costFor(s,d,site),d.duration,site,d.attention);}
  if(action==='research'){d=byId(DISCOVERIES,p.id);if(!d)return no('Unknown pattern.');const plan=discoveryPlan(s,d,campaignApi,p.routeId||null);reason=discoveryReason(s,d,p.routeId||null);if(reason)return no(reason);const result=start(s,'research',d.id,d.name,plan.cost,plan.duration,h,plan.attention,plan.energy);if(result.ok){recordDiscoveryStart(s,s.projects.at(-1),plan);planetaryDevelopmentRecordResearch(s,s.projects.at(-1),plan);}return result;}
  if(action==='creature'){d=byId(CREATURES,p.id);if(!d)return no('Unknown creature.');reason=creatureReason(s,d,site);return reason?no(reason):start(s,'creature',d.id,d.name,d.cost,d.duration,site,d.attention);}
  if(action==='explore'||action==='colonize'){reason=siteReason(s,site,action);if(reason)return no(reason);const scout=action==='explore'?freeGroup(s,'scout',site.neighbors.filter(id=>!marineRequiresPassage(byId(s.sites,id),site))):null;const marineDelivery=action==='colonize'?marineColonizationDelivery(s,site):null;const result=start(s,action,site.id,`${action==='explore'?'Explore':'Root in'} ${site.name}`,action==='explore'?15:rootCost(s,site),action==='explore'?25:45,h);if(marineDelivery)s.projects.at(-1).marinePassageId=marineDelivery.id;if(action==='colonize'&&site.owner)s.projects.at(-1).administration=s.campaign.policies.authority;if(scout)s.projects.at(-1).groupId=scout.id;return result;}
  if(action==='reabsorb'){
    d=byId(ORGANS,p.id);if(!d||!site?.owned||!site.organs[d.id])return no('There is no such organ here.');
    if(d.id==='ark'&&s.daughterPlans.records.some(r=>r.targetId===site.id&&r.arkState==='installed'))return no('This installed ark has a scoped material title. Mobilize it under its existing agreement.');
    if(mobilityOrganBusy(s,site.id,d.id)||regionalMobilityOrganBusy(s,site.id,d.id))return no('Finish or cancel the transition of this anatomy first.');
    if(['heart','stellar_heart'].includes(d.id)&&!site.core&&site.organs.heart+site.organs.stellar_heart===1&&owned(s).filter(hasHeart).length===1&&!viableArk(s))return no('This is your last viable heart. Grow another before reabsorbing it.');
    if(s.projects.some(x=>x.kind==='reabsorb'&&x.siteId===site.id&&x.target===d.id))return no('Already being reabsorbed.');
    reason=projectReason(s,0,site);return reason?no(reason):start(s,'reabsorb',d.id,`Reabsorb ${d.name}`,0,15,site,1,0);
  }
  if(action==='cancel'){
    const project=byId(s.projects,p.id);if(!project)return no('That project has already ended.');
    const target=byId(s.sites,project.fundingSiteId||project.siteId),refund=project.cost*(1-project.progress/project.duration);
    const recoverable=target?.owned&&!authorityReason(s,target);
    if(recoverable){target.biomass+=refund;s.stats.recovered+=refund;}else s.stats.lost+=refund;
    predatoryFinaleProjectCancel(s,project);planetaryDevelopmentCancel(s,project);cancelFundedArk(s,project);s.projects=s.projects.filter(x=>x.id!==project.id);sync(s);note(s,`${project.name} cancelled. ${Math.floor(refund)} biomass ${recoverable?`returned to ${target.name}`:'cannot be recovered from the lost funding source'}.`);return ok();
  }
  if(action==='resolve'){d=byId(RESOLUTIONS,p.id);if(!d)return no('Unknown future.');reason=resolutionReason(s,d);return reason?no(reason):start(s,'resolve',d.id,d.name,d.cost,d.duration,h,2,3);}
  if(action==='trade'){
    if(!known(s,'language'))return no('Discover Understand the visitors first.');if(s.tradeCooldown>0)return no(`Another delivery can leave in ${Math.ceil(s.tradeCooldown)} seconds.`);
    if(h.biomass<25)return no(`Needs 25 biomass at ${h.name}.`);h.biomass-=25;s.stats.spent+=25;s.trust=clamp(s.trust+12,0,100);s.actors.cities.supplied+=25;s.tradeCooldown=30;if(!s.actors.cities.pact)s.flags.pactOffered=false;sync(s);note(s,'A useful gift reaches the Free Cities. Trust grows by 12.','story');return ok();
  }
  if(action==='recognize'){const reason=recognitionReason(s,campaignApi);if(reason)return no(reason);announceRevelation(s,'recognition',campaignApi,h.id);return ok();}
  if(action==='reveal'){s.actors.directorate.awareness=true;s.exposure=Math.max(s.exposure,55);if(!s.actors.directorate.knownSites.includes(h.id))s.actors.directorate.knownSites.push(h.id);note(s,'You step out of rumor. Your primary body is public; your concealed reserve hearts remain unlocated.','story');return ok();}
  if(action==='defend'){
    if(!canBrace(s,site))return no('Discover The shape of danger first.');if(s.projects.some(p=>p.kind==='defend'&&p.siteId===site.id))return no('You are already bracing this body.');reason=projectReason(s,40,site);return reason?no(reason):start(s,'defend','defend','Prepare the perimeter',40,25,site);
  }
  return no('That instinct is not yet understood.');
}
function complete(s,p){
  const site=byId(s.sites,p.siteId);if(!site?.owned)return;
  const authority=projectAuthorityReason(s,p);if(authority){p.blockedReason=authority;s.projects.push(p);return;}
  if(p.kind==='predatory-finale'){const reason=predatoryFinaleProjectReason(s,p,campaignApi);if(reason){p.blockedReason=reason;s.projects.push(p);return;}predatoryFinaleProjectComplete(s,p,campaignApi);}
  if(['city','colonize','megaproject','finale','explore','treaty'].includes(p.kind)){
    const reason=p.kind==='city'?cityPreparationReason(s,p.target==='consumed'?'consume':p.target,p):p.kind==='colonize'?colonizeProjectReason(s,p):['explore','treaty'].includes(p.kind)?assignedGroupReason(s,p):lateProjectReason(s,p,campaignApi);
    if(reason){p.blockedReason=reason;s.projects.push(p);return;}
  }
  if(['planetary-adaptation','planetary-undertaking'].includes(p.kind)){const result=planetaryDevelopmentComplete(s,p,campaignApi);if(!result?.ok){p.blockedReason=result?.message||'The development needs its original support.';s.projects.push(p);return;}}
  if(p.kind==='build'){site.organs[p.target]++;site.organCosts[p.target].push(p.cost);experienceFinalesProjectCompleted(s,p);feedingFrontProjectCompleted(s,p);if(p.target==='ark')completeFundedArk(s,p);if(p.target==='heart')note(s,'There is another place where you can wake.','story');}
  if(p.kind==='research'){s.discoveries.push(p.target);recordDiscoveryComplete(s,p);planetaryDevelopmentComplete(s,p,campaignApi);}
  if(p.kind==='creature'){
    const reason=nativeBroodStorageReason(s,p.target,site.id,false);
    if(reason){p.blockedReason=reason;s.projects.push(p);return;}
    addGroup(s,{actorId:'player',formId:p.target,capital:[p.cost],siteId:site.id,aggregate:true});
  }
  if(p.kind==='explore'){byId(s.sites,p.target).discovered=true;}
  if(p.kind==='colonize'){const target=byId(s.sites,p.target),cargo=p.marinePassageId?marineConsumeFoundingCargo(s,target,campaignApi):null;if(p.marinePassageId&&!cargo?.ok){note(s,cargo?.message||'The arriving cargo is no longer available.');return;}target.owned=true;target.ruined=false;target.biomass=cargo?.reserve??30;target.infrastructureCost=(target.infrastructureCost||0)+(cargo?.capital||0);target.organs=counts();target.organCosts=tissue();target.health=1;target.brownout=0;}
  if(p.kind==='reabsorb'&&!site.organs[p.target]){note(s,`${p.name} stopped: its original organ is no longer here.`);return;}
  if(p.kind==='reabsorb'&&site.organs[p.target]){
    if(['heart','stellar_heart'].includes(p.target)&&!site.core&&site.organs.heart+site.organs.stellar_heart===1&&owned(s).filter(hasHeart).length===1&&!viableArk(s)){note(s,'Reabsorption stops: this has become your last viable heart.');return;}
    const d=byId(ORGANS,p.target);site.organs[p.target]--;const refund=(site.organCosts[p.target].pop()??d.cost)*.6;site.biomass+=refund;s.stats.recovered+=refund;
  }
  if(p.kind==='defend'){s.defenseBoost=180;s.defenseSiteId=site.id;}
  if(p.kind==='resolve')finish(s,p.target);
  const campaignResult=completeCampaignProject(s,p,campaignApi);
  if(campaignResult?.ok===false){p.blockedReason=campaignResult.message;s.projects.push(p);return;}
  siblingComplete(s,p,campaignApi);
  lateComplete(s,p,campaignApi);
  organismPathsNativeCompleted(s,p);
  campaignCrisesProjectCompleted(s,p);
  experienceFinalesHandoff(s,p);
  note(s,`${p.name} is complete.`,'story');sync(s);
}
// Adopt only a validated browser-worker result. Preserve root identity for
// display epochs while invalidating main-thread read-phase memoization.
export function adoptSimulationSnapshot(target,snapshot){
  if(snapshot?.__displayOnly===1)throw new Error('A display report cannot replace the simulation.');
  nativeAttentionSnapshots.delete(target);readPhases.delete(target);
  for(const key of Object.keys(target))if(!Object.hasOwn(snapshot,key))delete target[key];
  Object.assign(target,snapshot);
}
// Cancellation finalizes the last published Next state, never a speculative
// worker step. Normal iterator completion already runs this same finalizer.
export function finishBrowserNext(s){nativeAttentionSnapshots.delete(s);readPhases.delete(s);return completeAction(s,ok());}
export function canAdvanceRealtime(s){
  return !s.paused&&!s.event&&!worldDecisionPending(s)&&!s.ending&&!experienceFinalesInAftermath(s);
}
// Browser-only bounded entry point. Saved fractional carry keeps its original
// meaning; real-time backlog remains in the browser, never in the save format.
export function realtimeStepSeconds(s){return Math.max(0,DT-s._carry)/s.speed;}
export function advanceRealtime(s,availableSeconds){
  if(!canAdvanceRealtime(s)||!Number.isFinite(availableSeconds)||availableSeconds<0)return 0;
  const seconds=realtimeStepSeconds(s);
  if(availableSeconds<seconds)return 0;
  advanceSteps(s,seconds,1);
  return seconds;
}
// Optional worker diagnostics only: scoped to one synchronous native request.
let nativeProfile=null;
export function profileNativeWork(work,profile){
  const previous=nativeProfile;nativeProfile=profile;
  try{return work();}finally{nativeProfile=previous;}
}
function measureNativePhase(phase,work){
  if(!nativeProfile)return work();
  const started=performance.now();
  try{return work();}finally{nativeProfile(phase,performance.now()-started);}
}
function tickPlanetaryWarWarnings(s,dt){
 const before=s.planetaryNuclear?.strikes?.length||0;
 planetaryWarTick(s,dt,campaignApi);
 const fresh=(s.planetaryNuclear?.strikes||[]).slice(before),critical=fresh.filter(w=>before===0||w.targetClass==='neural');
 if(critical.length){s.paused=true;s._carry=0;const places=[...new Set(critical.map(w=>w.targetTheaterId))].map(id=>s.planetaryTheaters?.theaters?.[id]?.name||id);note(s,`Strategic strike warning at ${places.join(', ')}. Time is paused. Inspect Operations and order a paid response before resuming. Preparing to scatter improves that response; it does not order one automatically.`,'warning');}
}
/** Historical telemetry records the connected player's body, never an enemy census. */
function recordLivingFeedback(s,forceEvents=false){
 let graph=null,bodyRows=null;
 const regionCurrent=id=>{
  if(!s.planetaryMetabolism?.nodes?.[id])return false;
  graph??=planetaryCognitionComponents(s,campaignApi);
  return !!graph.byHolder[id]&&graph.byHolder[id]===graph.homeComponentId;
 };
 recordCampaignMemory(s,{forceEvents,projectSite:t=>mindContinuitySiteProjection(s,t,campaignApi),regionCurrent,projectRegion:id=>{
  if(!regionCurrent(id))return null;
  bodyRows??=new Map(planetaryMetabolismStatus(s,campaignApi).nodes.map(r=>[r.theaterId,r]));
  const node=bodyRows.get(id),region=s.planetaryTheaters?.theaters?.[id];
  if(!node||!region||!(node.tissueKg>0))return null;
  return {id,name:node.name,discovered:true,owned:true,ruined:false,tissueKg:node.tissueKg,reserveKg:node.reserveKg,fuelKg:node.fuelKg,areaKm2:region.initialAreaKm2,physicalAreaKm2:node.maintainedCoverageKm2,controlledAreaKm2:region.controlledAreaKm2,consumedAreaKm2:region.consumedAreaKm2,information:{current:true,observedAt:s.elapsed,receivedAt:s.elapsed}};
 }});
}
export function step(s,dtSeconds){return advanceSteps(s,dtSeconds,Infinity);}
function advanceSteps(s,dtSeconds,maxSteps){
  nativeAttentionSnapshots.delete(s);readPhases.delete(s);
  if(!canAdvanceRealtime(s)||!Number.isFinite(dtSeconds)||dtSeconds<0||(dtSeconds===0&&maxSteps!==1))return s;
  sync(s);
  s._carry+=Math.min(dtSeconds,3600)*s.speed;
  let steps=0;
  while(s._carry+1e-10>=DT&&steps<maxSteps&&!s.paused&&!s.event&&!worldDecisionPending(s)&&!s.ending){
    steps++;
    startLocalHabitat(s,{note});
    colonyDoctrinesTick(s,DT,colonyDoctrineApi);
    s._carry-=DT;
    const opening=measureNativePhase('forecast',()=>withReadPhase(s,()=>({rates:forecast(s),attention:allowAttentionOverextension(s)?planetaryAttentionState(s):null}))),f=opening.rates;
    if(opening.attention)nativeAttentionSnapshots.set(s,opening.attention);
    try{
    s.elapsed+=DT;worldNewsTick(s);
    if(!microbialOriginAdult(s)){measureNativePhase('microbialOriginTick',()=>microbialOriginTick(s,f,DT,campaignApi));sync(s);continue;}
    const collapsed=[];
    for(const site of rooted(s)){
      const rate=f.siteRates[site.id],gather=rate.gather*DT,upkeep=(rate.fuel+rate.arkSupply+rate.healing+rate.settlementUpkeep+rate.dominionUpkeep+rate.lifeWorldUpkeep+rate.experienceWorldUpkeep+rate.campaignFrontiersUpkeep+rate.evolutionRegionsUpkeep+rate.coexistenceOccupationUpkeep+rate.hungerUpkeepTotal+rate.lifePoliticsUpkeep+rate.civicPowersUpkeep)*DT;
      const daughter=daughterAt(s,site);if(daughter){daughter.earned+=gather;daughter.spent+=upkeep;}
      site.biomass=Math.max(0,site.biomass-upkeep);reconcileHarvestReserve(s,site.id);s.stats.spent+=upkeep;
      if(!localHabitatHarvest(s,site,rate.localHabitat,DT,foodApi)&&!communityHuntHarvest(s,site,rate.communityDigestion,DT,campaignApi)){const raw=foodSourceIsolated(s,`site:${site.id}:ecology`)?0:Math.min(gather,site.feedstock),food=resolveFoodCondition(s,{sourceKey:`site:${site.id}:ecology`,rawKg:raw,massBefore:site.feedstock,baseUsableKg:raw,digestorId:`site:${site.id}`,siteId:site.id},foodApi);site.feedstock=Math.max(0,site.feedstock-raw);site.biomass+=food.usableKg;s.totalGathered+=food.usableKg;s.stats.gathered+=food.usableKg;s.stats.lost+=food.wasteExtraKg;}
      const reservedGround=s.mobility.jobs.filter(j=>j.kind==='strip'&&j.siteId===site.id).reduce((n,j)=>n+j.stock-j.processed,0)+dominionReservedFeedstock(s,site)+hungerSwarmReservedFeedstock(s,site)+(s.dominion.regions[site.id]?.consumed||0)+(s.hungerSwarm?.territories.find(t=>t.siteId===site.id)?.consumedStock||0)+(s.hungerSwarm?.territories.find(t=>t.siteId===site.id)?.lostStock||0);
      site.feedstock=Math.min(Math.max(0,(earthBaseline.earthSiteOperationalBaseline?.(s,site.id)?.feedstock ?? byId(SITES,site.id).feedstock)-reservedGround),site.feedstock+rate.regen*DT);
      // Settled passengers share the host's actual local supplies, including
      // after a collective agreement ends. No new population or capital ledger.
      const residentShortfall=1-settlementSupportFraction(s,site,rate);
      if(rate.maintenanceDeficit>0||residentShortfall>1e-9){
        const before=site.brownout;site.brownout+=DT;
        if(!before)note(s,`${site.name} cannot meet maintenance or resident life support. Tissue begins to fail after 60 seconds. Restore local biomass and power, reduce the body, or move willing residents.`,'warning');
        const deterioration=Math.max(0,site.brownout-60)-Math.max(0,before-60);
        site.health=Math.max(0,site.health-deterioration*Math.max(rate.deficitFraction,residentShortfall)/240);
        if(site.health<=0)collapsed.push(site);
      }else{site.brownout=0;site.health=Math.min(1,site.health+rate.healingRate*DT);}
    }
    if(f.pactIncome){const income=Math.min(s.campaign.factions.cities.biomass,f.pactIncome*DT);s.campaign.factions.cities.biomass-=income;s.campaign.factions.cities.spent+=income;byId(s.sites,f.waterSourceId).biomass+=income;s.totalGathered+=income;s.stats.gathered+=income;}
    for(const [id,rate] of Object.entries(f.controlledIncome)){const income=rate*DT;byId(s.sites,id).biomass+=income;s.totalGathered+=income;s.stats.gathered+=income;const daughter=daughterAt(s,id);if(daughter)daughter.earned+=income;}
    for(const t of f.transfers){const from=byId(s.sites,t.from),to=byId(s.sites,t.to),amount=Math.min(from.biomass,t.rate*DT);from.biomass-=amount;to.biomass+=amount;feedingFrontRecordDelivery(s,from.id,to.id,amount);const daughter=daughterAt(s,from);if(daughter){daughter.contributed+=amount;daughter.spent+=amount;}}
    const colonyBudgets=new Map(Object.values(f.siteRates).flatMap(r=>(r.colonyWork||[]).map(q=>[q.patchId,q.kgPerSecond*DT])));
    colonyFieldsTick(s,DT,{...colonyApi,workFactor:colonyFieldWorkFactor,consumeWork:(state,siteId,request,{patchId})=>{const available=colonyBudgets.get(patchId)||0,paid=Math.min(available,request);colonyBudgets.set(patchId,available-paid);return paid;}});
    tickPredatoryGrowth(s,DT,f,{note});
    tickLocalHabitat(s,DT,{note,power:f.siteRates[s.localHabitat?.siteId]?.maintenanceFactor||0,workPower:f.siteRates[s.localHabitat?.siteId]?.localHabitatWork?.rate||0});
    communityHuntLedgerTick(s,DT,{note,onReleased:(state,r)=>communityHuntingCustodyOutcome(state,r.caseId,'released',communityHuntApi)});
    tickHiddenBodies(s,DT,hiddenBodyApi);
    measureNativePhase('commissioningTick',()=>commissioningTick(s,f,DT,campaignApi));
    measureNativePhase('settlementTick',()=>settlementTick(s,f,DT,campaignApi));measureNativePhase('regionalDevelopmentTick',()=>regionalDevelopmentTick(s,f,DT,campaignApi));
    measureNativePhase('descendantsTick',()=>descendantsTick(s,f,DT,campaignApi));
    measureNativePhase('federationTick',()=>federationTick(s,f,DT,campaignApi));measureNativePhase('dominionTick',()=>dominionTick(s,f,DT,campaignApi));measureNativePhase('daughterPlansTick',()=>daughterPlansTick(s,f,DT,campaignApi));measureNativePhase('configurationsTick',()=>configurationsTick(s,f,DT,campaignApi));
    const done=[];for(const p of s.projects){const rate=f.projectRates[p.id]||{rate:0,reason:'No connected anatomy'};p.blockedReason=rate.reason;p.progress=Math.min(p.duration,p.progress+rate.rate*DT);if(p.progress+1e-8>=p.duration)done.push(p);}
    s.projects=s.projects.filter(p=>!done.includes(p));for(const p of done)complete(s,p);
    for(const site of collapsed)if(site.owned)loseBranch(s,site,false,'metabolic');
    s.tradeCooldown=Math.max(0,s.tradeCooldown-DT);s.defenseBoost=Math.max(0,s.defenseBoost-DT);sync(s);
    // Institutional deliveries were allocated from opening reserves. Fulfil them
    // before formations spend the remaining budget on support or new operations.
    reconcileHarvestReserves(s);if(!s.ending){measureNativePhase('worldTick',()=>worldTick(s,f,DT));measureNativePhase('advanceCampaign',()=>advanceCampaign(s,f,DT,campaignApi));civicCommitmentsTick(s);measureNativePhase('campaignRivalsTick',()=>campaignRivalsTick(s,f,DT,campaignApi));measureNativePhase('governanceTick',()=>governanceTick(s,f,DT,campaignApi));measureNativePhase('siblingTick',()=>siblingTick(s,f,DT,campaignApi));reconcileHarvestReserves(s);measureNativePhase('mobilityTick',()=>mobilityTick(s,f,DT,campaignApi));}
    if(!s.ending){measureNativePhase('regionalMobilityTick',()=>regionalMobilityTick(s,f,DT,campaignApi));measureNativePhase('adaptationsTick',()=>adaptationsTick(s,f,DT,campaignApi));measureNativePhase('forcesTick',()=>forcesTick(s,f,DT,campaignApi));measureNativePhase('campaignTheatersTick',()=>campaignTheatersTick(s,f,DT,campaignApi));measureNativePhase('swarmRaidTick',()=>swarmRaidTick(s,f,DT,campaignApi));syncSibling(s);measureNativePhase('institutionsTick',()=>institutionsTick(s,f,DT,campaignApi));measureNativePhase('motherTick',()=>motherTick(s,f,DT,campaignApi));measureNativePhase('settlementHostedMigrationTick',()=>settlementHostedMigrationTick(s,f,DT,campaignApi));reconcileHarvestReserves(s);measureNativePhase('fleetTick',()=>fleetTick(s,f,DT,campaignApi));measureNativePhase('lateTick',()=>lateTick(s,f,DT,campaignApi));measureNativePhase('strategicTick',()=>strategicTick(s,f,DT,campaignApi));measureNativePhase('identityTick',()=>identityTick(s,f,DT,campaignApi));measureNativePhase('storyTick',()=>storyTick(s,f,DT,campaignApi));measureNativePhase('productionTick',()=>productionTick(s,DT,campaignApi));measureNativePhase('lifeExpansionTick',()=>lifeExpansionTick(s,f,DT,campaignApi));measureNativePhase('experienceExpansionTick',()=>experienceExpansionTick(s,f,DT,campaignApi));measureNativePhase('campaignStoriesTick',()=>campaignStoriesTick(s,f,DT,campaignApi));measureNativePhase('evolutionTick',()=>evolutionTick(s,f,DT,campaignApi));measureNativePhase('hungerTick',()=>hungerTick(s,f,DT,campaignApi));measureNativePhase('planetaryScaleTick',()=>planetaryScaleTick(s,DT,campaignApi));measureNativePhase('planetaryCivilizationTick',()=>planetaryCivilizationTick(s,DT,campaignApi));measureNativePhase('planetaryEngagementTick',()=>planetaryEngagementTick(s,DT,campaignApi));measureNativePhase('regionalTransportTick',()=>regionalTransportTick(s,DT,campaignApi));measureNativePhase('distributedBodyTick',()=>distributedBodyTick(s,f,DT,campaignApi));measureNativePhase('mindContinuityTick',()=>mindContinuityTick(s,f,DT,campaignApi));measureNativePhase('livingPlanetTick',()=>livingPlanetTick(s,f,DT,campaignApi));measureNativePhase('contestedFreightTick',()=>contestedFreightTick(s,f,DT,campaignApi));measureNativePhase('observeHumanAgendas',()=>observeHumanAgendas(s,campaignApi));measureNativePhase('earthPoliticsTick',()=>earthPoliticsTick(s,f,DT,campaignApi));measureNativePhase('humanAgendasTick',()=>humanAgendasTick(s,f,DT,campaignApi));measureNativePhase('civicPowersTick',()=>civicPowersTick(s,f,DT,campaignApi));measureNativePhase('livingConflictTick',()=>livingConflictTick(s,f,DT,campaignApi));measureNativePhase('livingEarthStoryTick',()=>livingEarthStoryTick(s,f,DT,campaignApi));measureNativePhase('predatoryCampaignTick',()=>predatoryCampaignTick(s,f,DT,campaignApi));measureNativePhase('earthPressureStoryTick',()=>earthPressureStoryTick(s,f,DT,campaignApi));measureNativePhase('microbialOriginTick',()=>microbialOriginTick(s,f,DT,campaignApi));if(!s.ending){measureNativePhase('coexistenceCitiesTick',()=>coexistenceCitiesTick(s,f,DT,campaignApi));measureNativePhase('coexistenceBodyTick',()=>coexistenceBodyTick(s,f,DT,campaignApi));measureNativePhase('coexistenceOccupationTick',()=>coexistenceOccupationTick(s,f,DT,campaignApi));measureNativePhase('coexistenceLivesTick',()=>coexistenceLivesTick(s,f,DT,campaignApi));measureNativePhase('contestedBodyTick',()=>contestedBodyTick(s,f,DT,campaignApi));measureNativePhase('contestedPoliticsTick',()=>contestedPoliticsTick(s,f,DT,campaignApi));measureNativePhase('contestedStrategyTick',()=>contestedStrategyTick(s,f,DT,campaignApi));measureNativePhase('humanCooperationTick',()=>humanCooperationTick(s,f,DT,campaignApi));measureNativePhase('interlockingApproachesTick',()=>interlockingApproachesTick(s,f,DT,campaignApi));measureNativePhase('livingOrganismTick',()=>livingOrganismTick(s,f,DT,campaignApi));}}measureNativePhase('observeHumanAgendas',()=>observeHumanAgendas(s,campaignApi));for(const v of fleetVessels(s))reconcileLots(v);reconcileHarvestReserves(s);sync(s);
    if(!s.ending)colonyHumanResponseTick(s,DT,{...colonyResponseApi,objectiveWorkFactor:(state,id)=>{for(const r of Object.values(f.siteRates)){const q=r.colonyWork?.find(q=>q.patchId===id);if(q)return q.kgPerSecond;}return 0;},colonyGroupSupplied:(state,g)=>{const t=byId(state.sites,g.location?.siteId);return !!t&&colonyApi.authority(state,t.id)&&(f.siteRates[t.id]?.maintenanceFactor||0)>=1-1e-8;}});
    if(!s.ending){
 measureNativePhase('planetaryFootholdIntentTick',()=>planetaryFootholdIntentTick(s,DT,campaignApi));
 measureNativePhase('planetaryMetabolismTick',()=>planetaryMetabolismTick(s,f,DT,campaignApi));const construction=measureNativePhase('planetaryConstructionContext',()=>withReadPhase(s,()=>planetaryConstructionContext(s,DT,campaignApi,planetaryConstructionRequests)));
 const foodConstruction=construction.ownerApi('food');foodVulnerabilityTick(s,DT,{...foodApi,foodWorkFactor:(state,id)=>{const job=state.foodVulnerability?.jobs.find(j=>j.id===id),a=job&&foodAddress(state,job.key);if(a?.theaterId){const result=foodConstruction.takePlanetaryConstructionCapacity(state,a.theaterId,DT,DT);return (result.amountKg||0)/DT;}for(const r of Object.values(f.siteRates)){const q=r.colonyWork?.find(q=>q.patchId===id);if(q)return q.kgPerSecond;}return 0;}});
 measureNativePhase('planetaryNeuralSupportTick',()=>planetaryNeuralSupportTick(s,DT,construction.ownerApi('support')));measureNativePhase('planetaryNeuralHarvestTick',()=>planetaryNeuralHarvestTick(s,f,DT,construction.ownerApi('retention')));measureNativePhase('planetaryCognitionTick',()=>planetaryCognitionTick(s,DT,construction.ownerApi('cognition')));measureNativePhase('planetarySubstrateTick',()=>planetarySubstrateTick(s,DT,construction.ownerApi('substrate')));measureNativePhase('planetaryLunarTick',()=>planetaryLunarTick(s,DT,construction.ownerApi('lunar')));measureNativePhase('planetaryAwakeningTick',()=>planetaryAwakeningTick(s,DT,construction.ownerApi('awakening')));measureNativePhase('tickPlanetaryWarWarnings',()=>tickPlanetaryWarWarnings(s,DT));measureNativePhase('planetaryInvasionTick',()=>planetaryInvasionTick(s,DT,construction.ownerApi('fleet')));predatoryFinaleTick(s,f,DT,campaignApi);
  if(!s.ending&&s.planetaryInvasion&&!legacyCommandSurvives(s,campaignApi)&&!planetaryCommandSurvivor(s,campaignApi)){s.ending={kind:'extinction',title:'The last supported thought fails.',body:'No viable named heart, provisioned player vessel or supported autonomous planetary neural body remains. Tissue may still exist, but none of it can sustain this commanded life.'};s.paused=true;}
 }
    }finally{planetaryRouteWindowsTick(s,DT);recordLivingFeedback(s);nativeAttentionSnapshots.delete(s);}
  }
  if(s.event||worldDecisionPending(s)||s.ending)s._carry=0;else s._carry=Math.max(0,s._carry);return s;
}
function choose(s,id){const storyResult=storyAction(s,'choice',{id},campaignApi);if(storyResult)return storyResult;const identityResult=identityAction(s,'choice',{id},campaignApi);if(identityResult)return identityResult;const lateResult=lateAction(s,'choice',{id},campaignApi);if(lateResult){sync(s);return lateResult;}const result=chooseCampaignEvent(s,id,campaignApi);if(result){sync(s);return result;}return chooseEvent(s,id);}
function worldTick(s,f,dt){advanceWorld(s,f,dt);}
function finish(s,id){finishCampaign(s,id);}
// Campaign events and save validation are kept below the reusable economic core.
function event(s,id,eyebrow,title,body,choices,extra={}){s.event={id,eyebrow,title,body,choices,...extra};s.paused=true;}
// A community can request an existing regional response only after a physical
// location is established. Its missing-person search and the armed response
// have separate real budgets, and neither may retarget a hidden replacement.
function communityLocated(s,c){
  const m=s.communityHunting;if(!m||!c.locationKnown||m.armedResponses.some(r=>r.caseId===c.id))return;
  const response=campaignCommunityResponse(s,c,campaignApi);if(!response.ok)return;
  m.armedResponses.push({caseId:c.id,bodySiteId:c.bodySiteId,sourceId:response.sourceId,actorId:response.actorId,cost:response.costKg,at:s.elapsed,status:'committed',operationId:response.operationId});
  note(s,`${byId(s.sites,c.communityId)?.name||'The community'} funds actual formations and provisions (${response.costKg.toFixed(1)} kg) to reach the identified body along its observed route. They can be intercepted or forced to retreat.`, 'warning');
}
const communityHuntApi={note,event,huntingSupportFactor:(s,siteId)=>{const site=byId(s.sites,siteId);return site?operatingQuoteAt(s,site).maintenanceFactor:0;},available:communityHuntAvailable,capture:communityHuntCapture,process:communityHuntProcess,release:communityHuntRelease,located:communityLocated,authorityReason,capacityReason:communityHuntCapacityReason,processReason:communityHuntProcessReason,releaseReason:communityHuntReleaseReason,rescueOptions:communityHuntRescueOptions};
const hiddenBodyApi={
 note,supportFactor:(s,id)=>{const t=byId(s.sites,id);return t?operatingQuoteAt(s,t).maintenanceFactor:0;},
 establishReason:(s,t)=>authorityReason(s,t)||(!(s.hiveMutations?.learned||[]).some(r=>r.id==='lure')?'Learn Chemical mimicry from a real source before maintaining a borrowed exterior.':''),
 routeReason:(s,b,path)=>{for(let i=1;i<path.length;i++){const cut=livingConflictConnectionReason(s,path[i-1],path[i]);if(cut)return cut;if(marineRequiresPassage(byId(s.sites,path[i-1]),byId(s.sites,path[i])))return 'This ground-host body cannot cross an ocean route; it has no paid marine anatomy.';}return '';},
 emergeReason:(s,b)=>s.forces.groups.length>=NATIVE_GROUP_RECORD_LIMIT?'Resolve an existing mobile group before committing an irreversible emergence.':!byId(s.sites,b.locationSiteId)||byId(s.sites,b.locationSiteId).ruined?'No surviving physical place remains for this emergence.':'',
 emergeGroup:(s,p)=>{if(s.forces.groups.length>=NATIVE_GROUP_RECORD_LIMIT)return no('No native group record is available.');const t=byId(s.sites,p.siteId);if(!t||t.ruined)return no('The physical emergence site was destroyed.');const g=addGroup(s,{actorId:'player',formId:HIDDEN_COMPOSITE_FORM.id,capital:[p.capitalKg],siteId:p.siteId,biomass:p.reserveKg,readiness:p.readiness,hiddenSourceId:p.hiddenId});return {ok:true,groupId:g.id};},
 jobQuote:hiddenBodyNativeJobQuote,finishJob:finishHiddenBodyNativeJob,
 reportConnected:(s,b)=>{const t=byId(s.sites,b.locationSiteId),h=home(s);return !!t?.owned&&!t.ruined&&!!h&&!authorityReason(s,t)&&operatingQuoteAt(s,t).maintenanceFactor>0&&!!route(s,t.id,h.id);},
 custodyOutcome:(s,id,outcome)=>communityHuntingCustodyOutcome(s,id,outcome,communityHuntApi),
 compositeView:(s,b)=>{const groups=s.forces.groups.filter(g=>g.hiddenSourceId===b.id);if(!groups.length)return null;return {groupIds:groups.map(g=>g.id),capitalKg:groups.reduce((n,g)=>n+g.capital.reduce((a,x)=>a+x,0),0),reserveKg:groups.reduce((n,g)=>n+g.biomass,0),placeName:groups.map(g=>g.location.kind==='site'?byId(s.sites,g.location.siteId)?.name||g.location.siteId:'Travelling on an actual route').join('; '),status:groups.some(g=>g.operationId)?'Committed to a native operation':'Actual mobile anatomy; requires carried food and a legal order'};}
};
function advanceWorld(s,f,dt){
  if(s.ending)return;
  const originalSite=byId(s.sites,s.microbialOrigin?.siteId);
  const originalFootprint=originalSite?.owned?ORGANS.reduce((n,o)=>n+(o.footprint??1)*(originalSite.organs[o.id]||0),0):0;
  const originalExposure=microbialAdultEffects(s,originalSite?.id).exposureMultiplier??1;
  const body=ORGANS.reduce((n,o)=>n+(o.footprint??1)*s.organs[o.id],0)+CREATURES.reduce((n,c)=>n+(c.footprint??.25)*s.creatures[c.id],0)-originalFootprint*(1-originalExposure);
  const bodyTraceRate=(s.stance==='conceal'?-.045:s.stance==='growth'?.012*body*predatoryGrowthEffects(s,originalSite).traceMultiplier:.004*body*predatoryGrowthEffects(s,originalSite).traceMultiplier)-(f.concealmentActive?.03:0);
  const localFlow=f.siteRates[originalSite?.id]?.localHabitat;
  const localTrace=(localFlow?.traceRate||0)*predatoryGrowthEffects(s,originalSite).traceMultiplier;
  const contactHarvest=localFlow?localFlow.extractionKgPerSecond:(f.siteRates[originalSite?.id]?.gather||0);
  if(!s.communityHunting&&s.microbialOrigin?.version===4&&!['quiet','approach','contact','report','search'].includes(s.firstContact?.phase))s.communityHunting=createCommunityHunting(s);
  const communityOwner=!!s.communityHunting;
  const localOpeningResponse=!communityOwner&&(s.campaign?.act||1)===1&&s.firstContact?.version===2&&s.firstContact.siteId===originalSite?.id&&['quiet','approach','contact','report','search','located','evaded'].includes(s.firstContact.phase);
  const contactTraceRate=bodyTraceRate+localTrace+(f.siteRates[originalSite?.id]?.microbialRates?.exposurePerSecond||0);
  s.exposure=clamp(s.exposure+dt*(bodyTraceRate+localTrace),0,100);
  const d=s.actors.directorate,c=s.actors.cities;
  if(c.pact){
    const service=f.siteRates[f.waterSourceId]?.service||0;
    if(service>=.999){c.pactUptime+=dt;c.arrears=Math.max(0,c.arrears-dt);s.trust=clamp(s.trust+.025*dt,0,100);}
    else{c.arrears+=dt;if(c.arrears>20)s.trust=clamp(s.trust-.04*dt,0,100);}
    c.relation=c.arrears>20?'Service interrupted':'Partner';
  }
  d.supplies=Math.min(120,d.supplies+.08*dt);
  if(!communityOwner)firstContactResponseTick(s,dt,{note,sources:localFlow?.sources,harvest:contactHarvest,traceRate:contactTraceRate});
  if(communityOwner){
    const bodyContexts={};
    for(const t of owned(s).filter(t=>t.health>0&&!t.ruined)){
      const r=f.siteRates[t.id];if(!r)continue;
      const footprint=ORGANS.reduce((n,o)=>n+(o.footprint??1)*(t.organs[o.id]||0),0);
      const flow=r.localHabitat,harvest=flow?flow.extractionKgPerSecond:(r.communityDigestion?.extractionKgPerSecond??r.gather??0);
      const traceRate=(s.stance==='conceal'?-.045:s.stance==='growth'?.012*footprint*predatoryGrowthEffects(s,t).traceMultiplier:.004*footprint*predatoryGrowthEffects(s,t).traceMultiplier)+(flow?.traceRate||0)*predatoryGrowthEffects(s,t).traceMultiplier+(r.microbialRates?.exposurePerSecond||0);
      bodyContexts[t.id]={harvest,traceRate,sources:flow?.sources||[{id:'body',extractionKgPerSecond:harvest,traceRate}],powerFactor:r.maintenanceFactor};
    }
    tickCommunityHunting(s,dt,{...communityHuntApi,bodyContexts,sources:localFlow?.sources,harvest:contactHarvest,traceRate:contactTraceRate,bodySiteId:originalSite?.id});if(s.event)return;
  }
  d.pressure=clamp(d.pressure+dt*(s.exposure>=35?.06:-.02),0,100);
  if(!d.defeated&&(s.campaign.act<3||!s.campaign.path)){
    if(d.assault>0){d.assault=Math.max(0,d.assault-dt);if(!d.assault){
      const communityTargetId=s.communityHunting?.armedTargetId;
      const contactTargetId=communityTargetId||(s.firstContact?.phase==='located'?s.firstContact.siteId:null);
      if(communityTargetId){const m=s.communityHunting,r=m.armedResponses.find(r=>r.caseId===m.armedCaseId);if(r)r.status='completed';m.armedTargetId=null;m.armedCaseId=null;}
      const target=contactTargetId?byId(s.sites,contactTargetId):rooted(s).filter(site=>d.knownSites.includes(site.id)).sort((a,b)=>b.biomass-a.biomass)[0]||home(s);
      if(contactTargetId){
        if(!communityTargetId){s.firstContact.phase='done';s.firstContact.resolvedAt=s.elapsed;}
        if(!target?.owned||target.ruined||!(target.health>0)){note(s,'The armed response reaches the remains of its identified target. It cannot redirect to a concealed heart whose location it never learned. The original visitor outcome and spent search supplies remain.','story');return;}
      }
      if(!target)return;
      const defense=defenseAt(s,target),strength=5+Math.floor(d.pressure/30);
      if(resolveAutonomousAssault(s,target,strength))return;
      const spare=owned(s).filter(x=>x.id!==target.id&&hasHeart(x)).length;
      event(s,'assault','The world pushes back','They have found a body.',`An armed team approaches ${target.name}. The Directorate has committed its regional expedition supplies, and its investigation has given them a target.\n\nEstimated defense: ${defense}. Incoming strength: ${strength}. ${spare?'Another heart can preserve you if this branch is lost.':'There is no other viable heart. Losing this body ends your life.'}`,[
        {id:'stand',label:'Hold the boundary',description:defense>=strength?'Your prepared anatomy can withstand this attack.':'Your defenses are insufficient. This branch will be destroyed.'},
        {id:'withdraw',label:'Sacrifice the branch',description:spare?'Withdraw half its stored biomass to your surviving heart.': 'No reserve heart survives elsewhere. This will end the campaign.'},
        ...(deprecatedPathsEnabled(s)?[{id:'bargain',label:'Offer a binding settlement',description:'Deprecated alternative: requires 25 trust and 60 biomass at your primary heart. End the confrontation through an agreement.'}]:[])
      ],{siteId:target.id,strength});return;
    }}else if(d.investigation>0){
      d.investigation=Math.max(0,d.investigation-dt);
      if(!d.investigation){
        const contactSearchSite=s.firstContact?.phase==='search'?byId(s.sites,s.firstContact.siteId):null;
        if(firstContactSearchEnds(s,contactTraceRate,{note}))return;
        const investigated=contactSearchSite||home(s);
        if(!investigated)return;
        d.awareness=true;d.knownSites=[...new Set([...d.knownSites,investigated.id])];if(investigationDisclosure(s,campaignApi)){if(contactSearchSite){s.firstContact.phase='done';s.firstContact.resolvedAt=s.elapsed;}return;}
        if(c.pact&&s.trust>=45&&c.arrears<5){if(contactSearchSite){s.firstContact.phase='done';s.firstContact.resolvedAt=s.elapsed;}d.defeated=true;note(s,'The Free Cities insist that the investigation respect their living infrastructure. The Directorate stands down.','story');s.stats.assaultsSurvived++;}
        else{const warningBase=owned(s).some(t=>distributedBodyOperatingCount(s,t,'senses')>0)?120:75;d.assault=firstContactAssaultWarning(s,warningBase,microbialAdultEffects(s,investigated.id));note(s,`The Directorate has located ${investigated.name}. An assault is being prepared. Grow armor, wardens, or a reserve heart.`,'warning');}
      }
    }else if(!communityOwner&&s.exposure>=35&&d.supplies>=40&&!localOpeningResponse&&s.firstContact?.phase!=='report'){d.supplies-=40;d.investigation=90;note(s,'The Directorate commits supplies to an investigation. You have 90 seconds before they identify a target.','warning');}
  }
  const nativeApproach=!communityOwner&&firstContactApproach(s,{dt,siteId:originalSite?.id,harvest:contactHarvest,traceRate:contactTraceRate,listening:distributedBodyOperatingCount(s,originalSite,'senses')>0,effects:microbialAdultEffects(s,originalSite?.id)},{note,traceHandled:true});
  const legacyApproach=!communityOwner&&s.microbialOrigin?.version!==4&&!s.flags.encounter&&s.organs.feeder&&s.totalGathered>=65&&s.elapsed>=35;
  if(nativeApproach||legacyApproach){
    s.flags.encounter=true;
    event(s,'encounter','Something beyond the wall','It is looking back.', (nativeApproach?'The repeated pressure stops at the end of your feeding trail. A warm body has followed the disturbed film to you.\n\n':'')+'A small warm body kneels beside your exposed roots. It makes a sound. Then it carefully places a bottle of water beside you.\n\nYou understand curiosity. You do not yet understand a person.',[
      {id:'withdraw',label:'Pull your roots into the dark',description:nativeApproach?'Reduce exposure by up to 10 and gain 3 trust. Withdraw your roots before the visitor finds the main body; they leave alive.':'Reduce exposure by up to 10 and gain 3 trust. The stranger leaves alive.'},
      {id:'observe',label:'Remain still. Learn the pattern.',description:nativeApproach?'Gain 8 trust and 2 exposure. The visitor notices living roots, not the concealed main body, and leaves unharmed.':'Gain 8 trust and 2 exposure. The visitor notices you but leaves unharmed.'},
      {id:'display',label:'Unfold a little of yourself',description:nativeApproach?'Gain 18 trust and 18 exposure. The witness reveals this location and triggers a paid investigation.':'Gain 18 trust and 18 exposure. A witness carries the story outward.'},
      {id:'attack',label:s.firstContact?.hunt?.method==='ambush'?'Close the restraint around the visitor':'Strike and consume the visitor',description:(s.firstContact?.hunt?.method==='ambush'?'Capture one visitor alive with the prepared restraint. No food or death is recorded until you explicitly choose processing; release remains possible. A missed check-in can still trigger a search.':s.localHabitat?'A prepared strike kills one person. Their 45 kg of recoverable material enters your gut, not your usable reserve. Lose 20 trust and gain 25 exposure.':'Consume one person and recover 45 kg of food. Lose 20 trust and gain 25 exposure.')+(nativeApproach?' A missed check-in triggers a paid search; an unlocated trail can still be broken.':'')}
    ]);return;
  }
  if(deprecatedPathsEnabled(s)&&(s.campaign.act<3||!s.campaign.path)&&known(s,'symbiosis')&&s.trust>=15&&!s.flags.pactOffered){
    s.flags.pactOffered=true;
    event(s,'pact','A voice from the cities','A useful kind of monster.', (s.communityHunting?'A station envoy brings the community’s surviving records, including missing people and witnessed encounters.':currentContactName(s)==='Sora'?'Sora brings a record of the person who never returned.':currentContactName(s)==='Ilya'?'Ilya, the visitor with the bottle, returns.':'A city envoy brings the council’s request. The first visitor is not here to speak for it.')+` She speaks for the ${earthBaseline.EARTH_POLITIES.cities.name}. Their filters are failing. Your membranes can clean the water.\n\nThey offer a protected place in their world, and regular industrial feedstock. Their people would remain their own.`,[
      {id:'accept',label:'Let us keep each other alive',description:'Commit 2 energy at your primary heart. While supplied, receive 0.35 biomass/second and build trust. Gain 15 trust now.'},
      {id:'defer',label:'I am not ready to make a promise',description:'No commitment. Send another gift when you want to reopen talks.'},
      {id:'demand',label:'I will help. They will obey.',description:'Gain 60 biomass as tribute, lose 15 trust, and expose your intent.'}
    ]);return;
  }
  if(owned(s).length>=3&&!s.flags.echo){s.flags.echo=true;s.motherContact=true;
    event(s,'echo','Something older than memory','You were planted.', `A rhythm arrives from beyond the sky. Every cell recognizes it.\n\nPREPARE THE WORLD. WE WILL RETURN.\n\nFor a moment, the hollow is very small. Then you feel ${owned(s).some(t=>t.id!==home(s)?.id&&hasHeart(t))?'the other hearts you grew':'the roots you grew'}, the places you know, and the particular life you have made.`,[
      {id:'listen',label:'Remember the voice. Keep growing.',description:'The message joins your chronicle. Your future remains yours to decide.'},
      {id:'answer',label:'This world has a name.',description:'You answer as something more than an instrument.'}
    ]);
  }
}
function resolveAutonomousAssault(s,site,strength){
  const mind=daughterAt(s,site);if(!mind)return false;
  const holds=defenseAt(s,site)>=strength;
  const decision=`She holds her own boundary at ${site.name}. ${holds?'Her local anatomy repels the expedition.':'Her local defenses fail and this body is lost.'}`;
  mind.history.push({time:s.elapsed,text:decision});mind.history=mind.history.slice(-100);
  note(s,`${mind.name}: ${decision}`,'story');
  s.actors.directorate.defeated=true;
  if(holds)s.stats.assaultsSurvived++;
  else loseBranch(s,site,false);
  return true;
}
function loseBranch(s,site,withdraw,cause='assault'){
  if(!withdraw&&cause==='assault')damagePlanetaryPreparedSource(s,planetaryMetabolismSiteTheater(s,site.id),1,site.id);
  const heard=mindContinuityCoordinates(s,site);
  evolutionExpeditionsLostSite(s,site.id);hungerSwarmLostSite(s,site,campaignApi);hungerDomainsLostSite(s,site.id);
  const lostMind=daughterAt(s,site),openingStock=site.biomass;
  let survivors=owned(s).filter(x=>x.id!==site.id&&hasHeart(x));
  const refund=withdraw&&!lostMind&&survivors.length?site.biomass*.5:0;
  const exactCapital=ORGANS.reduce((n,o)=>n+site.organCosts[o.id].reduce((a,b)=>a+b,0),0),unpartitionedStock=withdraw&&!survivors.length?site.biomass:0,removed=site.biomass-refund-unpartitionedStock+exactCapital+site.infrastructureCost;
  const loss={siteId:site.id,ownerId:lostMind?.id||'player',sourceKind:'branch',sourceId:`branch-${s.stats.branchesLost+1}-${site.id}-${s.elapsed}`,amount:removed};
  if(removed>0){const quote=livingConflictLossQuote(s,loss);if(!quote.ok)throw new Error(quote.message);}
  const partition=removed>0?partitionLivingConflictLoss(s,loss):{irreversible:0};
  if(refund){survivors[0].biomass+=refund;s.stats.recovered+=refund;}
  s.stats.lost+=partition.irreversible+unpartitionedStock+s.projects.filter(p=>p.siteId===site.id).reduce((n,p)=>n+p.cost,0);s.stats.branchesLost++;
  federationLostSite(s,site.id,campaignApi);daughterPlansLostSite(s,site.id,campaignApi);dominionLostSite(s,site.id,campaignApi);
  strategicLostSite(s,site.id,campaignApi);
  regionalMobilityLostSite(s,site.id,campaignApi);
  adaptationsLostSite(s,site.id,campaignApi);
  loseSiteGroups(s,site.id,campaignApi,{preservePlanetaryGarrison:cause==='metabolic'});
  // Loss is one saveable transaction: do not retain an occupation over a
  // destroyed body until the next forces tick happens to reconcile it.
  s.forces.occupations=s.forces.occupations.filter(o=>o.siteId!==site.id);
  for(const p of s.projects.filter(p=>p.siteId===site.id))planetaryDevelopmentCancel(s,p,true);planetaryDevelopmentLoseSite(s,site.id);mindContinuityLoseSite(s,site.id);distributedBodyLoseSite(s,site.id);mobilityLostSite(s,site.id,campaignApi);fleetLostSite(s,site.id,campaignApi);
  settlementLostSite(s,site.id,campaignApi);
  descendantsLostSite(s,site.id,campaignApi);
  resetCommissioning(s,site.id);
  governanceLostSite(s,site.id,campaignApi);regionalDevelopmentLostSite(s,site.id,campaignApi);
  daughterLostSite(s,site.id,campaignApi);
  site.owned=false;site.core=false;site.ruined=true;site.biomass=0;site.organs=counts();site.organCosts=tissue();site.health=0;site.brownout=0;site.structures=[];site.infrastructureCost=0;
  planetaryNeuralLocalBodyLost(s,site.id);
  visitorCustodyBodyLost(s,site.id,{note,onOutcome:(state,outcome)=>firstContactCustodyOutcome(state,outcome,{note})});
  communityHuntBodyLost(s,site.id,{note,onReleased:(state,r)=>communityHuntingCustodyOutcome(state,r.caseId,'released',communityHuntApi)});
  localHabitatBodyLost(s,site.id);colonyFieldSiteLost(s,site.id,`native-branch-loss:${cause}`);
  predatoryFinaleLoseSite(s,site.id,campaignApi);
  s.projects=s.projects.filter(p=>p.siteId!==site.id);if(s.defenseSiteId===site.id){s.defenseSiteId=null;s.defenseBoost=0;}for(const v of fleetVessels(s))reconcileLots(v);reconcileHarvestReserves(s);sync(s);
  const continued=!survivors.length?mindContinuityContinueFromSurvivor(s,campaignApi):null;
  if(continued){survivors=owned(s).filter(hasHeart);sync(s);}
  if(!survivors.length&&!viableArk(s)&&resolveContinuity(s,campaignApi)){
    survivors=owned(s).filter(hasHeart);
    if(withdraw&&!lostMind&&!refund&&survivors.length){const salvage=openingStock*.5;survivors[0].biomass+=salvage;s.stats.recovered+=salvage;s.stats.lost-=salvage;}
    sync(s);
  }
  if(continued)return;
  if(!heard&&survivors.length)return;
  if(lostMind){note(s,`${lostMind.name} loses ${site.name}${cause==='metabolic'?' after its metabolism failed':''}. Her losses remain hers; surviving minds retain their own authority.`,'warning');return;}
  if(!survivors.length&&!viableArk(s)&&planetaryCommandSurvivor(s,campaignApi)){note(s,'The named heart is gone. Thought continues in surviving supplied planetary neural tissue. Lost bodies and memories are not restored; disconnected components keep their own physical limits.','warning');return;}
  if(!survivors.length&&!viableArk(s)){s.ending={kind:'extinction',title:'The command falls silent.',body:'No viable named heart or provisioned ark remains'+(s.planetaryInvasion?', and no autonomous planetary neural body can meet its paid minimum command demand':'')+'. This commanded life cannot continue.'+((s.planetaryMetabolism||s.planetaryLunar||s.planetaryOrganism)?' Other physical tissue may remain, but it is not a supported surviving consciousness. No body, memory or resource is restored by this ending.':'')};s.paused=true;}
  else if(survivors.length){s.selectedSite=survivors[0].id;if(cause==='assault'){s.stats.assaultsSurvived++;s.actors.directorate.defeated=true;}note(s,`${site.name} is gone${cause==='metabolic'?' after its metabolism failed':''}. You wake inside ${survivors[0].name}. You continue from surviving tissue; this does not restore the lost body or memories held only there.`,'story');}
  else note(s,`${site.name} is gone. The ark still carries your living mind and its finite reserve. Reach a viable home before that reserve is exhausted.`,'warning');
}
function chooseEvent(s,id){
  const e=s.event;if(!e||!e.choices.some(c=>c.id===id))return no('That choice is not available.');
  if(e.id==='community-hunt'){const result=communityHuntingEventChoice(s,id,communityHuntApi);if(result.ok){s.event=null;s.paused=false;s._carry=0;sync(s);}return result;}
  if(e.id==='visitor-custody'){if(id!=='hold'){const result=id==='retain-neural'?planetaryInvasionAction(s,'planetary-neural-harvest-local',{source:'visitor',confirm:true},campaignApi):visitorCustodyAction(s,'visitor-custody',{id},{note,onOutcome:(state,outcome)=>firstContactCustodyOutcome(state,outcome,{note})});if(!result.ok)return result;}s.event=null;s.paused=false;s._carry=0;return ok(id==='hold'?'The visitor remains alive in restraint. The search clock continues.':'The custody decision is recorded.');}
  // An older save can retain a paused assault against a delegated body. Her
  // decision authority still applies when that inherited event is answered.
  if(e.id==='assault'&&daughterAt(s,e.siteId)){s.event=null;s.paused=false;s._carry=0;resolveAutonomousAssault(s,byId(s.sites,e.siteId),e.strength);sync(s);return ok('She decides how to defend her own body.');}
  const h=home(s),d=s.actors.directorate;
  if(e.id==='encounter'&&id==='attack'){const why=firstContactAttackReason(s);if(why)return no(why);const result=s.firstContact?.hunt?.method==='ambush'?captureEncounterVisitor(s,h):consumeEncounterVisitor(s,h);if(!result.ok)return result;}
  if(e.id==='assault'&&id==='bargain'){
    if(s.trust<25||h.biomass<60)return no('A settlement needs 25 trust and 60 biomass at your primary heart.');
    h.biomass-=60;s.stats.spent+=60;s.stats.assaultsSurvived++;d.defeated=true;note(s,'An enforceable agreement replaces the assault. You survive as a recognized neighbor.','story');
  }
  s.event=null;s.paused=false;s._carry=0;
  if(e.id==='encounter'){
    if(id==='withdraw'){s.exposure=Math.max(0,s.exposure-10);s.trust+=3;}
    if(id==='observe'){s.trust+=8;s.exposure+=2;}
    if(id==='display'){s.trust+=18;s.exposure+=18;}
    if(id==='attack'){s.trust-=20;s.exposure+=25;}
    firstContactChoice(s,id==='attack'&&s.visitorCustody?.state==='held'?'capture':id,{note});
    note(s,id==='attack'?(s.visitorCustody?.state==='held'?'The restraint closes around the visitor. One person is held alive. Choose processing or release in the custody panel; a missed check-in will still bring a search.':s.localHabitat?'The visitor dies. Their 45 kg of recoverable organic material enters your gut; digestion must turn it into usable biomass. Somewhere outside, a person does not return.':'The visitor dies. You consume one person and recover 45 kg of food. Somewhere outside, a person does not return.'):'The stranger leaves. You remember the shape of the offered water.','story');
  }
  if(e.id==='encounter'&&s.visitorCustody?.state==='held')event(s,'visitor-custody','A living captive','The visitor is alive inside the restraint','Capture has produced no food and no death. The person will miss their check-in while held. You can process them, release them, or keep them alive while preparing for the search.',[{id:'process',label:'Kill and process the captive',description:'One person dies. 45 kg of recoverable material enters digestion, not usable reserves.'},{id:'retain-neural',label:'End their identity and retain a living brain meld',description:'Keep the whole 45 kg as living neural and support tissue, gaining no food. At least 90 seconds of development uses 0.5 energy; upkeep needs 0.08 energy. Mature supplied tissue increases the same attention used for research and coordination.'},{id:'release',label:'Release the visitor alive',description:'Gain no food. A surviving witness knows where this body is.'},{id:'hold',label:'Keep the visitor alive for now',description:'Return to your body and prepare. The living captive remains recorded; the missed check-in still brings a search.'}]);
  if(e.id==='pact'){
    if(id==='accept'){createWaterServiceAgreement(s,home(s).id,campaignApi);s.actors.cities.pact=true;s.actors.cities.relation='Partner';s.trust+=15;s.stats.agreements++;note(s,'The Free Cities retain their own government. Your body will keep their water clean.','story');}
    if(id==='defer')note(s,'The offer remains in the space between you. Another gift can reopen talks.');
    if(id==='demand'){h.biomass+=60;s.stats.gathered+=60;s.totalGathered+=60;s.trust-=15;s.exposure+=15;note(s,'The first tribute arrives. It is smaller than the silence that follows.','story');}
  }
  if(e.id==='echo')note(s,id==='answer'?'You answer the distant voice: this world has a name.':'Mother is coming. You continue to grow.','story');
  if(e.id==='assault'&&id!=='bargain'){
    const site=byId(s.sites,e.siteId),defense=defenseAt(s,site);
    if(id==='stand'&&defense>=e.strength){d.defeated=true;s.stats.assaultsSurvived++;s.defenseBoost=0;note(s,'The perimeter holds. With its expedition repelled, the Directorate withdraws. Your investment in protection has become a future.','story');}
    else loseBranch(s,site,id==='withdraw');
  }
  s.trust=clamp(s.trust,-100,100);s.exposure=clamp(s.exposure,0,100);sync(s);if(e.id==='assault'&&!s.ending)conflictRevelation(s,campaignApi,e.siteId);return ok();
}
function finishCampaign(s,id){
  regionalTransition(s,id,campaignApi);
}

function lifeBodyEffects(s,site){
  const base=baseLifeBodyEffects(s,site),evolved=evolutionBodyEffects(s,site),coexistence=coexistenceBodyEffects(s,site,campaignApi),contested=contestedBodyEffects(s,site,campaignApi),result={...base};
  for(const key of ['supply','maintenance','regeneration','defense','transport'])result[key]=(base[key]||0)+(evolved[key]||0)+(coexistence[key]||0)+(contested[key]||0);
  for(const key of ['gatherMultiplier','projectMultiplier','relocationMultiplier'])result[key]=(base[key]??1)*(evolved[key]??1)*(coexistence[key]??1)*(contested[key]??1);
  return result;
}
function protectedHabitatStock(s,site){return Math.max(experienceWorldProtectedStock(s,site),campaignFrontiersProtectedStock(s,site));}
function combinedExperienceWorldEffects(s,site){const world=lifeWorldEffects(s,site),experience=experienceWorldEffects(s,site),frontier=campaignFrontiersEffects(s,site),regional=evolutionRegionsEffects(s,site);return {...world,supply:world.supply+experience.supply+frontier.supply+regional.supply,defense:world.defense+experience.defense+frontier.defense+regional.defense,regen:world.regen+experience.regen+frontier.regen,gatherMultiplier:frontier.gatherMultiplier};}
function combinedInstitutionEffects(s,site){const effect=institutionsEffects(s,site),world=combinedExperienceWorldEffects(s,site);return {...effect,supply:effect.supply+world.supply,defense:effect.defense+world.defense,regen:effect.regen+world.regen,industryMultiplier:(effect.industryMultiplier+siblingInstitutionEffects(s,site).industryMultiplier+world.industryMultiplier-2)*campaignFrontiersEffects(s,site).industryMultiplier*campaignResidentsEffects(s,site).industryMultiplier*evolutionRegionsEffects(s,site).industryMultiplier*hungerCommunitiesEffects(s,site).industryMultiplier*earthPoliticsEffects(s,site,campaignApi).industryMultiplier*coexistenceCitiesEffects(s,site,campaignApi).industryMultiplier*coexistenceOccupationEffects(s,site,campaignApi).industryMultiplier*contestedFreightEffects(s,site,campaignApi).industryMultiplier};}
function contestedBodyEnvironmentalImpact(s,{sourceId,targetId,waterDelta=0,soilDelta=0}={}){
  const source=byId(s.sites,sourceId),target=byId(s.sites,targetId),region=s.livingPlanet?.regions?.[targetId];
  if(s.ending||!source||!target||!region||![waterDelta,soilDelta].every(Number.isFinite))return {waterDelta:0,soilDelta:0};
  const cap=clamp(hungerBiosphereEvidence(s,targetId,{actorId:'living-planet-owner'})?.nativeIntegrity??1,0,1),applied={};
  for(const [key,delta] of [['water',waterDelta],['soil',soilDelta]]){const before=clamp(region.pools[key],0,cap);region.pools[key]=clamp(before+delta,0,cap);applied[`${key}Delta`]=region.pools[key]-before;}
  return applied;
}
function transferPopulation(s,fromId,toId,requested,options={}){
  return transferCivicPopulation(s,fromId,toId,requested,{...options,civicPowersProtectedExit,humanCoalitionAdmission:campaignApi.humanCoalitionAdmission,commitHumanCoalitionAdmission:campaignApi.commitHumanCoalitionAdmission});
}

// Audited operational owners only; physical anatomy remains installed.
const DISTRIBUTED_AUDITED_ORGANS=new Set(['feeder','furnace','refinery','collector','solar','shell','bulwark','cortex','deepcortex','senses','nursery','conduit','reef','extractor','relay','carrier_gate','mobile_nursery','canopy_organ','worldroot','void_nursery','archive']);
function distributedSleepReason(s,t,id){const guard=contestedCommandGuard(s,'body-sleep',{siteId:t?.id,organId:id,amount:1});if(guard)return guard;return DISTRIBUTED_AUDITED_ORGANS.has(id)?'':'This organ cannot sleep until its native transport, cognition or resident-service consumers support dormancy.';}
function distributedImpact(s,p){const candidate=distributedBodySleepCandidate(s,p),t=byId(s.sites,p.siteId),beforeForecast=forecast(s,true),afterForecast=forecast(candidate,true),before=beforeForecast.siteRates[p.siteId],after=afterForecast.siteRates[p.siteId],transport=f=>(f.logisticsLinks||[]).filter(r=>r.ids.includes(p.siteId)).reduce((n,r)=>n+r.capacity,0);return {before:{...before,residentSupportFraction:settlementSupportFraction(s,t,before),habitatCapacity:settlementHabitatCapacity(s,t),attention:attention(s),defense:defenseAt(s,t),transportCapacity:transport(beforeForecast)},after:{...after,residentSupportFraction:settlementSupportFraction(candidate,t,after),habitatCapacity:settlementHabitatCapacity(candidate,t),attention:attention(candidate),defense:defenseAt(candidate,t),transportCapacity:transport(afterForecast)},serviceRequired:before.serviceDemand>0||after.serviceDemand>0};}
// Explicit UI preview only. Ordinary getView never computes these alternatives.
const colonyApi={get foodVulnerabilityApi(){return foodApi;},
 authority:(s,id)=>{const t=byId(s.sites,id);return !!t?.owned&&!t.ruined&&t.health>0&&!authorityReason(s,t)&&mindContinuityCoordinates(s,id);},
 availableEcology:(s,id)=>{const t=byId(s.sites,id);if(foodSourceIsolated(s,`site:${id}:ecology`))return {availableKg:0,reason:'This source intake is isolated.'};if(!colonyApi.authority(s,id))return {availableKg:0,reason:'Restore current authority and a surviving local body.'};const available=livingPlanetAvailableFeedstock(s,t,protectedHabitatStock(s,t)),availableKg=s.localHabitat?.siteId===id?Math.min(available,localHabitatEcologyAvailable(s,t)):available;return {availableKg,reason:availableKg>0?'':'No accessible unreserved ecological input remains at this source. Connect another actual pocket or respect its protected floor.'};},
 withdrawEcology:(s,id,requested)=>{const t=byId(s.sites,id);if(!colonyApi.authority(s,id))return null;const amount=Math.min(requested,colonyApi.availableEcology(s,id).availableKg);if(!(amount>0))return null;
   let receipt;if(s.localHabitat?.siteId===id)receipt=localHabitatExportEcology(s,t,amount);else{const affectedKg=withdrawFoodCondition(s,`site:${id}:ecology`,amount,t.feedstock);t.feedstock-=amount;receipt={kind:'ecology',kg:amount,affectedKg,sourceId:`site:${id}:ecology`};}
   if(receipt?.kg>0){hungerBiosphereRecordHarvest(s,t,receipt.kg);livingPlanetRecordHarvest(s,t,receipt.kg);}return receipt;
 }
};
/** Only currently displayed local knowledge or issued public warnings may stop automation. */
function colonyCurrentSite(s,id){const t=byId(s.sites,id);return !!t&&mindContinuitySiteProjection(s,t,campaignApi)?.information?.current===true;}
function colonyObservedThreats(s,siteId=null){
 const out=[];for(const g of s.forces?.groups||[]){if(g.actorId==='player'||g.location?.kind!=='site'||!g.capital?.some(kg=>kg>0)||!forceGroupObserved(s,g)||!colonyCurrentSite(s,g.location.siteId)||siteId&&g.location.siteId!==siteId)continue;const o=g.operationId?s.forces.operations.find(o=>o.id===g.operationId):null,f=s.campaign?.factions?.[g.actorId],hostile=o&&['secure','contest','sever','organ','raid'].includes(o.kind)&&['moving','fighting','holding','feeding'].includes(o.status)&&byId(s.sites,o.targetId)?.owned||f&&!f.treaty&&f.relation < -15;if(hostile)out.push({id:'observed-group:'+g.id+':'+(o?.id||'local'),siteId:g.location.siteId,message:'A newly observed hostile force is present at '+(byId(s.sites,g.location.siteId)?.name||'this known site')+'.'});}
 for(const r of s.colonyHumanResponse?.responses||[]){const g=s.forces?.groups?.find(g=>g.id===r.groupId);if(r.status==='preparing'&&(!siteId||r.siteId===siteId)&&colonyCurrentSite(s,r.siteId)&&g?.location?.kind==='site'&&g.location.siteId===r.siteId&&g.capital?.some(kg=>kg>0)&&forceGroupObserved(s,g))out.push({id:'observed-colony-response:'+r.id,siteId:r.siteId,message:'A visible local formation is preparing a response at '+(byId(s.sites,r.siteId)?.name||'this known site')+'.'});}
 if(!siteId&&s.planetaryMetabolism&&s.planetaryWar){const graph=planetaryCognitionComponents(s,campaignApi),combat=planetaryMetabolismCombatStatus(s),api={...campaignApi,planetaryMetabolismCombatStatus:()=>combat};for(const node of Object.values(s.planetaryMetabolism.nodes||{})){const id=node.theaterId;if(!(node.fuelKg>0&&node.operatingFactor>0&&graph.byHolder[id]!==undefined&&graph.byHolder[id]===graph.homeComponentId))continue;for(const target of planetaryWarPursuitTargets(s,id,api)){const formation=s.planetaryWar.formations.find(f=>f.id===target.id);if(formation&&Number.isFinite(formation.startedAt))out.push({id:'observed-regional:'+formation.id+':'+formation.kind+':'+formation.startedAt,theaterId:id,message:'An observed local formation has begun a new operation.'});}}}
 if(!siteId)for(const w of s.planetaryNuclear?.strikes||[])if(['preparing','launched'].includes(w.status)&&Number.isFinite(w.warnedAt)&&w.warnedAt<=s.elapsed)out.push({id:'public-nuclear:'+w.id,message:'An issued nuclear warning requires attention.'});
 return out;
}
const colonyDoctrineApi={fieldApi:colonyApi,context:(s,id)=>({current:colonyCurrentSite(s,id),authority:colonyApi.authority(s,id),withdrawal:(s.strategicOperations?.jobs||[]).some(j=>j.kind==='withdrawal'&&(j.sourceId===id||j.siteId===id)),threatIds:colonyObservedThreats(s,id).map(t=>t.id)})};
function advanceTargetKnown(s,t){
 if(isLateWaitRef(t.ref)){
  const scope=lateWaitScope(s,t.ref);if(!scope)return false;
  const graph=planetaryCognitionComponents(s,campaignApi),known=id=>{const node=s.planetaryMetabolism?.nodes?.[id];return !!node&&node.fuelKg>0&&node.operatingFactor>0&&graph.byHolder[id]!==undefined&&graph.byHolder[id]===graph.homeComponentId;};
  return scope.theaterIds.length>0&&scope.theaterIds.every(known)&&scope.siteIds.every(id=>colonyCurrentSite(s,id));
 }
 const [kind,id]=t.ref.split(':');
 if(kind==='region'||kind==='shipment'){const graph=planetaryCognitionComponents(s,campaignApi),known=id=>{const node=s.planetaryMetabolism?.nodes?.[id];return !!node&&node.fuelKg>0&&node.operatingFactor>0&&graph.byHolder[id]!==undefined&&graph.byHolder[id]===graph.homeComponentId;};if(kind==='region')return known(id);const sh=s.planetaryMetabolism?.shipments?.find(x=>x.id===id);return !!sh&&known(sh.fromId)&&known(sh.toId)&&(!sh.siteId||colonyApi.authority(s,sh.siteId)&&colonyCurrentSite(s,sh.siteId));}
 const siteId=t.siteId||(kind==='site'?id:['patch','patch-work'].includes(kind)?s.colonyFields?.patches.find(p=>p.id===id)?.siteId:null);
 if(siteId)return colonyApi.authority(s,siteId)&&colonyCurrentSite(s,siteId);
 if(kind==='work'){const project=waitableProjects(s).find(p=>'work:'+p.ref===t.ref);return !!project?.siteId&&colonyApi.authority(s,project.siteId)&&colonyCurrentSite(s,project.siteId);}
 return kind==='observed-threat';
}
const foodContextApi={siteCurrent:(s,id)=>microbialOriginAdult(s)&&colonyApi.authority(s,id)&&colonyCurrentSite(s,id),theaterCurrent:(s,id)=>advanceTargetKnown(s,{ref:'region:'+id})};
function managedFood(s,key){const a=foodAddress(s,key);return a&&(a.siteId?foodContextApi.siteCurrent(s,a.siteId):a.theaterId&&foodContextApi.theaterCurrent(s,a.theaterId))?a:null;}
function foodHumanGroup(s,id){const g=s.forces?.groups.find(g=>g.id===id);return g&&g.actorId!=='player'&&g.actorId!=='sibling'&&g.actorId!=='mother'&&g.location?.kind==='site'&&g.readiness>=.35&&g.capital.some(x=>x>0)?g:null;}
function foodHumanSupport(s,g){const operation=g.operationId?s.forces.operations.find(o=>o.id===g.operationId&&o.actorId===g.actorId&&o.groupIds?.includes(g.id)):null;return operation?{holder:operation,key:'support',id:operation.id}: {holder:g,key:'biomass',id:g.id};}
function foodHumanAccess(s,p){const g=foodHumanGroup(s,p.witnessId),a=foodAddress(s,p.sourceKey),t=a?.siteId&&byId(s.sites,a.siteId),institution=String(p.institutionId||'').split(':'),reporter=g&&t&&humanAgendaObserver(s,g.actorId,t.id);if(!g||!t||institution.length!==3||institution[0]!=='local'||g.actorId!==institution[1]||reporter?.id!==institution[2]||reporter.owned||reporter.ruined||!(reporter.population>0)||g.location.siteId!==t.id||a.type!=='source'||t.ruined||t.organs.veil>0||s.stance==='conceal')return {ok:false,reason:'The supplied local formation cannot currently reach this source.'};const support=foodHumanSupport(s,g);return {ok:support.holder[support.key]>0,remainingKg:a.massKg,availableKg:Math.max(0,support.holder[support.key]||0),support};}
const foodApi={
 foodTargetKind:(s,key)=>managedFood(s,key)?.type,foodTargetMass:(s,key)=>managedFood(s,key)?.massKg,
 canManageFood:(s,key)=>!!managedFood(s,key),canInspectDigestor:(s,key)=>!!managedFood(s,key),canInspectSource:(s,key)=>!!managedFood(s,key),canInspectHolder:(s,key)=>!!managedFood(s,key),canInspectPolicy:(s,key)=>!!managedFood(s,key),
 playerFoodBudget:(s,key)=>{const a=managedFood(s,key);return a?Math.max(0,a.bank[a.bankKey]||0):0;},payPlayerFood:(s,p)=>burnFoodManagement(s,managedFood(s,p.key),p.amountKg),
 payTreatment:(s,p)=>burnFoodManagement(s,foodAddress(s,p.digestorId)||foodAddress(s,p.siteId?'site:'+p.siteId:'theater:'+p.theaterId),p.amountKg),
 onFoodSymptom:(s,r)=>{if(r.theaterId)planetaryFoodSymptom(s,r,campaignApi);if(!r.siteId)return;const t=byId(s.sites,r.siteId);if(!t||t.ruined||t.organs.veil>0||s.stance==='conceal')return;for(const raw of s.forces?.groups||[]){const g=foodHumanGroup(s,raw.id);if(!g||g.location.siteId!==r.siteId||!(foodHumanSupport(s,g).holder[foodHumanSupport(s,g).key]>0))continue;const reporter=humanAgendaObserver(s,g.actorId,r.siteId);if(!reporter||reporter.owned||reporter.ruined||!(reporter.population>0))continue;if(r.digestorId?.startsWith('patch:')){const patch=colonyFieldsView(s,colonyApi).patches.find(p=>p.id===r.digestorId.slice(6));if(!patch||patch.tissueKg*patch.exposureFactor<2)return;}recordFoodWitness(s,r.id,{institutionId:`local:${g.actorId}:${reporter.id}`,witnessId:g.id,reporterSiteId:reporter.id},{canWitness:()=>true});}},
 foodHumanCandidates:s=>{const out=planetaryFoodCandidates(s);for(const raw of s.forces?.groups||[]){const g=foodHumanGroup(s,raw.id);if(!g)continue;const h=s.localHabitat,keys=h?.siteId===g.location.siteId&&h.started&&!h.territorialIntegrated?h.nodes.filter(n=>n.id==='waste'&&n.connected&&(n.active===true||h.selectedId===n.id)).map(n=>`habitat:${h.siteId}:${n.id}`):[`site:${g.location.siteId}:ecology`];for(const sourceKey of keys){const a=foodAddress(s,sourceKey);const reporter=humanAgendaObserver(s,g.actorId,g.location.siteId);if(a?.massKg>0&&reporter&&!reporter.owned&&!reporter.ruined&&reporter.population>0)out.push({institutionId:`local:${g.actorId}:${reporter.id}`,witnessId:g.id,sourceKey,amountKg:Math.min(a.massKg,Math.max(1,(foodHumanSupport(s,g).holder[foodHumanSupport(s,g).key]||0)*5))});}}return out;},
 countermeasureAccess:(s,p)=>p.institutionId?.startsWith('planetary:')?planetaryFoodCountermeasureAccess(s,p):foodHumanAccess(s,p),payHumanFood:(s,{job,amountKg})=>{if(job.institutionId.startsWith('planetary:'))return payPlanetaryHumanFood(s,{job,amountKg});const a=foodHumanAccess(s,{institutionId:job.institutionId,witnessId:job.witnessId,sourceKey:job.key});if(!a.ok)return 0;const paid=Math.min(amountKg,a.availableKg);a.support.holder[a.support.key]-=paid;return paid;}
};
export function quoteFoodManagement(s,action,p={}){return withReadPhase(s,()=>foodVulnerabilityQuote(s,action,p,foodApi));}

const advanceUntilApi={awakeningProof:s=>planetaryAwakeningProof(s,campaignApi,{ignoreIntegration:true}),cognitionAttention:planetaryAttentionState,planSupport:(s,id)=>planetaryCognitionPlanSupport(s,id,campaignApi),integrationProof:s=>planetaryAwakeningProof(s,campaignApi,{ignoreIntegration:true}),readTargets:(s,read)=>withReadPhase(s,read),pendingDecision:s=>worldDecisionPending(s)||(s.planetaryAwakening?.hunt?.sorties||[]).some(r=>r.status==='staging'),observedThreats:colonyObservedThreats,targetKnown:advanceTargetKnown,stepQuarter:s=>advanceSteps(s,DT/s.speed,1)};
export function quoteAdvanceUntil(s,p={}){return advanceUntilQuote(s,p,advanceUntilApi);}
export function quoteColonyDoctrine(s,action,p={}){const reason=microbialOriginReason(s,action);return reason?{ok:false,reason}:colonyDoctrineQuote(s,action,p,colonyDoctrineApi);}
export function quoteColonyPlan(s,steps){const id=Array.isArray(steps)?steps[0]?.payload?.patchId:null,p=s.colonyFields?.patches.find(p=>p.id===id);if(!p||!colonyApi.authority(s,p.siteId)||!colonyCurrentSite(s,p.siteId))return {ok:false,steps:[],reason:'Inspect a currently known, controlled local patch before comparing plans.'};return projectColonyPlan(s,steps,{quote:quoteColonyField,act,forecast,fieldApi:colonyApi});}
const colonyResponseApi={...colonyApi,
 colonyFieldViews:s=>colonyFieldsView(s,colonyApi).patches,
 colonyPlayerCurrent:(s,id)=>!!mindContinuitySiteProjection(s,byId(s.sites,id),campaignApi)?.information?.current,
 colonyPlayerObservesGroup:(s,g)=>!!g&&forceGroupObserved(s,g),
 colonyGroupReason:(s,g,{siteId})=>forceReservationReason(s,{kind:'colony-objective',jobId:'colony-objective-preview',siteId,groupIds:[g.id]}),
 reserveColonyGroup:(s,{jobId,siteId,groupId})=>reserveForceGroups(s,{kind:'colony-objective',jobId,siteId,groupIds:[groupId]}),
 releaseColonyGroup:(s,id)=>releaseForceGroups(s,id),
 colonyGroupSupplied:(s,g)=>{const t=byId(s.sites,g.location?.siteId);return !!t&&colonyApi.authority(s,t.id)&&operatingQuoteAt(s,t).maintenanceFactor>=1-1e-8;},
 colonyTargetObserved:(s,kind,id,siteId)=>{if(!mindContinuitySiteProjection(s,byId(s.sites,siteId),campaignApi)?.information?.current)return false;if(kind==='evacuation-disruption')return !!s.hungerResponse?.convoys?.some(c=>c.id===id&&c.status==='moving'&&c.sourceId===siteId);const o=s.forces.operations.find(o=>o.id===id&&o.targetId===siteId);return !!o&&o.groupIds.some(id=>{const g=s.forces.groups.find(g=>g.id===id);return g&&g.location.kind==='site'&&g.location.siteId===siteId&&forceGroupObserved(s,g);});},
 payHumanResponse:(s,{groupId,siteId,amountKg})=>{const g=s.forces.groups.find(g=>g.id===groupId);if(!g||g.actorId==='player'||g.location.kind!=='site'||g.location.siteId!==siteId||!Number.isFinite(amountKg)||amountKg<=0)return null;const op=g.operationId?s.forces.operations.find(o=>o.id===g.operationId&&o.groupIds.includes(g.id)):null;if(g.operationId&&!op)return null;const bank=op||g,key=op?'support':'biomass',paid=Math.min(Math.max(0,bank[key]||0),amountKg);bank[key]-=paid;return {amountKg:paid,ownerKind:op?'operation':'group',ownerId:bank.id};}
};
export function quoteForceCoordination(s,action,p={}){return withReadPhase(s,()=>forcesCoordinationQuote(s,action,p,campaignApi));}
export function quoteColonyHuman(s,action,p={}){const reason=microbialOriginReason(s,action);return reason?{ok:false,reason}:colonyHumanQuote(s,action,p,colonyResponseApi);}
export function quoteColonyField(s,action,p={}){const reason=microbialOriginReason(s,action);return reason?{ok:false,reason}:colonyFieldQuote(s,action,p,colonyApi);}
export function quoteSwarmRaid(s,p){return withReadPhase(s,()=>swarmRaidQuote(s,p,campaignApi));}
export function quoteCampaignCommand(s,action,p={}){
  return withReadPhase(s,()=>action==='campaign-order-start'?campaignOrderQuote(s,p,campaignApi):['campaign-theater-create','campaign-theater-add-front'].includes(action)?campaignTheatersAction(structuredClone(s),action,p,{...campaignApi,note:()=>{},log:()=>{}}):{ok:false,reason:'Unknown campaign command.'});
}
export function quoteSwarmRaidProcessing(s,p){return withReadPhase(s,()=>swarmRaidProcessingQuote(s,p,campaignApi));}
export function quoteFeedingFront(s,p={}){return withReadPhase(s,()=>feedingOperationQuote(s,p,campaignApi));}
export function quoteLivingBodyMolt(s,p={}){return withReadPhase(s,()=>livingBodyMoltQuote(s,p,campaignApi));}
export function quoteDistributedBody(s,action,p={}){
 let impact=null;const api={...campaignApi,distributedBodyImpact:(state,proposal)=>impact=distributedImpact(state,proposal)};
 const quote=distributedBodyPreflight(s,action,p,api);if(!quote)return {ok:false,message:'Unknown distributed-body action.'};
 return {...quote,impact:impact?{before:impact.before,after:impact.after,lostOutput:impact.before.gather-impact.after.gather,lostTransport:impact.before.transportCapacity-impact.after.transportCapacity,lostAttention:impact.before.attention-impact.after.attention,lostDefense:impact.before.defense-impact.after.defense,preservationMaintenance:impact.after.maintenance,serviceRequired:impact.serviceRequired}:null};
}

function distributedMutationReason(s,action,p){
 const id=p.siteId||p.sourceId||s.selectedSite;
 if(['reabsorb','mobility-pack','regional-mobility-pack','regional-mobility-start','adaptation-start','molt','delegate','strategic-withdraw'].includes(action)){
  const organ=p.organId||p.id;
  if(distributedBodyOrganBusy(s,id,organ)||(s.distributedBody?.sleepers||[]).some(r=>r.siteId===id&&['molt','delegate','strategic-withdraw'].includes(action)))return 'Wake the reserved sleeping anatomy and finish its paid processing work before removing, relocating or transferring it.';
 }
 return '';
}
function planetaryCommandPolicyReason(s,action,p={}){const district=s.planetaryScale?.districts.find(d=>d.id===p.districtId),regionId=p.regionId||district?.regionId;if(!regionId)return hungerSovereigntyReason(s,action,p,campaignApi);const role=p.role||district?.role,destructiveExtraction=role==='cultivation'&&['conversion','migratory'].includes(s.hungerSovereignty?.strategy);const region=jurisdictionRead(s).find(r=>r.id===regionId);if(!region)return '';const targets=region.siteId?[region.siteId]:destructiveExtraction?jurisdictionRead(s).filter(r=>r.siteId&&r.domainId===region.domainId).map(r=>r.siteId):[];for(const id of targets){const reason=hungerSovereigntyReason(s,action,{...p,siteId:id,targetId:id,destructiveExtraction},campaignApi);if(reason)return reason;}return '';}
function domainIdentityProtectionReason(s,p){if(p.mode!=='forced')return '';const policy=hungerDomainSovereigntyReason(s,{domainId:p.domainId,mode:'convert'});if(policy)return policy;const key=planetaryCivilizationAuthorityKey(s,p.regionId,campaignApi);if(!key)return 'Receive the current regional authority before changing its independent people.';if((s.planetaryCivilization?.agreements||[]).some(a=>a.regionId===p.regionId&&a.status==='active'&&a.authorityKey===key))return 'An active inspected regional charter protects its independent people. Resolve its native withdrawal and continuing obligations before forced identity change.';if((s.regionalTransport?.orders||[]).some(o=>o.kind==='evacuate'&&[o.fromId,o.toId].includes(p.regionId)&&!['cancelled','complete'].includes(o.status))||(s.regionalTransport?.voyages||[]).some(v=>v.people>0&&[v.fromId,v.toId].includes(p.regionId)))return 'Committed civilian passage remains protected; complete or explicitly withdraw its native commitment first.';return ''; }
function hungerDomainSovereigntyReason(s,p){const q=s.hungerSovereignty;if(!q?.strategy)return 'Choose a feeding strategy before extending a continental front.';if(p.mode==='convert'&&q.strategy!=='conversion')return 'Continental conversion requires a conversion metabolism.';if(p.mode==='harvest'&&!['conversion','migratory'].includes(q.strategy))return 'Choose a destructive or migratory feeding strategy before stripping a continental tract.';if(p.mode==='tribute'&&q.government!=='dominion')return 'Imposed continental tribute requires Dominion authority.';return '';}
function cityPreparationReason(s,id,p=null){const target=byId(s.sites,'metropolis');const guarded=id==='consume'||id==='consumed'?'dominion-consume':id==='claim'||id==='claimed'?'dominion-appropriate':null;if(guarded){const why=coexistenceGuard(s,guarded,{siteId:target.id})||civicPowersDecisionReason(s,guarded,{siteId:target.id},campaignApi)||humanAgendaDecisionReason(s,guarded,{siteId:target.id})||livingEarthStoryGuard(s,guarded,{siteId:target.id},campaignApi);if(why)return why;}const delivered=marineColonizationDelivery(s,target);const reached=target.owned||!!delivered||s.forces.groups.some(g=>g.actorId==='player'&&g.location.kind==='site'&&g.location.siteId===target.id&&g.capital.length>0);if(!reached)return 'Reach the actual metropolitan region with a living body and funded passage before undertaking local work.';if(id==='consume'&&!s.forces.occupations.some(o=>o.siteId===target.id&&o.actorId==='player'))return 'Secure an actual supplied occupation before consuming an inhabited metropolis.';return id==='consume'?hungerSovereigntyReason(s,'dominion-consume',{siteId:target.id},campaignApi)||campaignCityConsumptionReason(s,p):'';}
function conflictOrganReason(s,p){
 const t=byId(s.sites,p.targetId),d=byId(ORGANS,p.organId);
 if(!t?.owned||t.ruined||t.health<=0||!d||['heart','stellar_heart','ark'].includes(d.id)||distributedBodyOperatingCount(s,t,d.id)<=0)return 'Choose one actual operating non-core organ.';
 if(!Array.isArray(p.organCosts)||JSON.stringify(t.organCosts[d.id])!==JSON.stringify(p.organCosts)||t.organCosts[d.id].length!==t.organs[d.id]||!t.organCosts[d.id].length)return 'The exact original paid anatomy changed.';
 if(t.population>0||(s.hungerUnification?.tissues||[]).some(b=>b.siteId===t.id&&b.status!=='lost')||(s.hungerIncorporation?.batches||[]).some(b=>b.siteId===t.id&&b.count>0)||(s.hungerMinds?.people||[]).some(x=>x.siteId===t.id&&!x.endedAt))return 'Protected residents need this body; disabling their supporting anatomy is unavailable.';
 if(s.projects.some(j=>j.siteId===t.id)||distributedBodyOrganBusy(s,t.id,d.id)||mobilitySiteBusy(s,t.id)||regionalMobilitySiteBusy(s,t.id)||evolutionBodyBusy(s,t.id))return 'Existing paid anatomy or movement must settle before an exact organ loss.';
 return '';
}
function conflictRemoveOrgan(s,p){
 const reason=conflictOrganReason(s,p);if(reason)return no(reason);const t=byId(s.sites,p.targetId),capital=p.organCosts.at(-1),loss={siteId:t.id,ownerId:daughterAt(s,t)?.id||'player',sourceKind:'organ',sourceId:`organ-${p.id}`,organId:p.organId,organCapital:capital,amount:capital,...(livingConflictClearanceLossAuthorized(s,p)?{recoverableFraction:.1}:{})};
 const quote=livingConflictLossQuote(s,loss);if(!quote.ok)return quote;const result=partitionLivingConflictLoss(s,loss);t.organs[p.organId]--;t.organCosts[p.organId].pop();s.stats.lost+=result.irreversible;sync(s);return{ok:true,removedCapital:capital,ruinId:result.ruinId};
}
function conflictRestoreReason(s,p){const t=byId(s.sites,p.siteId),d=byId(ORGANS,p.organId);return !d||p.ownerId!=='player'?'Restore only your original exact organ claim.':authorityReason(s,t)||anatomyBuildReason(s,t,d.id)||projectReason(s,p.makeup,t,0)||((t.organs[d.id]||0)>=12?'This body has enough of that organ.':'');}
function conflictRestoreOrgan(s,p){const reason=conflictRestoreReason(s,p);if(reason)return no(reason);const t=byId(s.sites,p.siteId);t.biomass-=p.makeup;s.stats.spent+=p.makeup;t.organs[p.organId]++;t.organCosts[p.organId].push(p.organCapital);sync(s);return{ok:true,restoredCapital:p.organCapital};}
function mindActionSite(s,action,p){
 const keys=['id','batchId','personId','householdId','institutionId','decisionId','operationId','vesselId','jobId'],ids=new Set(keys.map(k=>p[k]).filter(x=>typeof x==='string')),matches=[];
 for(const id of ids)if(byId(s.sites,id))matches.push(id);
 for(const owner of Object.values(s)){if(!owner||typeof owner!=='object'||Array.isArray(owner))continue;for(const list of Object.values(owner)){if(!Array.isArray(list))continue;for(const row of list){if(!row||!ids.has(row.id))continue;for(const key of ['siteId','sourceId','fundingSiteId','fromId','targetId','toId'])if(byId(s.sites,row[key]))matches.push(row[key]);for(const id of row.siteIds||[])if(byId(s.sites,id))matches.push(id);if(row.body?.location&&byId(s.sites,row.body.location))matches.push(row.body.location);}}}
 return matches.find(id=>!mindContinuityCoordinates(s,id))||matches[0]||s.selectedSite;
}
function mindSeparationReason(s,t){
 const lists=[federationWork(s),hungerWork(s),adaptationsWork(s),daughterPlansWork(s),fleetWork(s),campaignFrontiersWork(s),regionalDevelopmentWork(s),evolutionRegionsWork(s),lifeWorldWork(s),experienceWorldWork(s)];
 if(lists.some(list=>list.some(j=>[j.siteId,j.sourceId,j.targetId,j.fundingSiteId].includes(t.id))))return 'Finish or cancel this body’s existing central work before separating its attention.';
 if((s.livingConflict?.work||[]).some(j=>j.siteId===t.id&&j.status==='building')||(s.livingConflict?.objectives||[]).some(j=>[j.sourceId,j.targetId].includes(t.id)&&['active','preparing'].includes(j.status)))return 'Finish the bound conflict work before separating this body.';
 return '';
}
function localDistributedWorkReason(s,j,api){if(mindContinuityCoordinates(s,j.siteId))return distributedBodyWorkReason(s,j,api);const result=mindContinuityWithLocalWork(s,j,api,local=>({reason:distributedBodyWorkReason(s,j,local)}));return result.reason||result.message||'';}
function runDistributedLocal(s,row,run,work=false){if(mindContinuityCoordinates(s,row.siteId))return run(campaignApi);const result=work?mindContinuityWithLocalWork(s,row,campaignApi,run):mindContinuityWithLocalInstinct(s,row.siteId,campaignApi,run);if(result?.ok===false){row.reason=result.message;if(!work)row.status='blocked';}return result;}
export const livingConflictNativeQuote=(s,kind,p={})=>livingConflictQuote(s,kind,p,campaignApi);
export const quoteMindContinuity=(s,a,p={})=>mindContinuityActionQuote(s,a,p,campaignApi);
function planetaryImpact(s,p){const candidate=planetaryDevelopmentCandidate(s,p),before=forecast(s,true).siteRates[p.siteId],after=forecast(candidate,true).siteRates[p.siteId];return{before,after,serviceRequired:before.serviceDemand>0||after.serviceDemand>0};}
export function quotePlanetaryDevelopment(s,a,p={}){let impact=null;const result=planetaryDevelopmentQuote(s,a,p,{...campaignApi,planetaryDevelopmentImpact:(state,proposal)=>impact=planetaryImpact(state,proposal)});return {...result,impact};}
// Guards are pure and never quote native actions, avoiding quote/guard recursion.
function contestedNativeControlQuote(s,action,p,quote){if(!quote)return quote;const reason=contestedCommandGuard(s,action,p);return reason?{...quote,ok:false,reason,message:reason}:quote;}
function contestedCommandGuard(s,action,p={}){return contestedBodyGuard(s,action,p,campaignApi)||contestedPoliticsDecisionReason(s,action,p,campaignApi)||contestedStrategyGuard(s,action,p,campaignApi)||'';}
function coexistenceGuard(s,action,p={}){return coexistenceCitiesGuard(s,action,p,campaignApi)||coexistenceBodyGuard(s,action,p,campaignApi)||coexistenceOccupationGuard(s,action,p,campaignApi)||contestedStrategyGuard(s,action,p,campaignApi)||'';}
function dominionPassageGuard(s,action,p={}){return action==='operation'&&(!p.actorId||p.actorId==='player')&&['secure','contest'].includes(p.kind)?dominionProtectedPassageReason(s,p.siteId||p.targetId):'';}
function earthPressureNativeGuard(s,action,p){
 const approachReason=livingOrganismGuard(s,action,p,campaignApi)||dominionPassageGuard(s,action,p)||interlockingApproachesGuard(s,action,p,campaignApi);if(approachReason)return approachReason;
 if(s.ending)return 'This life has ended.';
 if(s.event||worldDecisionPending(s))return 'Answer or defer the current moment before changing its commitments.';
 return contestedCommandGuard(s,action,p)||coexistenceGuard(s,action,p)||earthPressureStoryGuard(s,action,p,campaignApi)||planetaryDevelopmentDecisionReason(s,action,p)||mindContinuityDecisionReason(s,action,p,campaignApi)||civicPowersDecisionReason(s,action,p,campaignApi)||distributedMutationReason(s,action,p)||livingEarthStoryGuard(s,action,p,campaignApi)||humanAgendaDecisionReason(s,action,p)||microbialOriginReason(s,action)||hungerPathsReason(s,action,p)||hungerSovereigntyReason(s,action,p,campaignApi)||'';
}
export const quoteRegionalTransport=(s,action,p={})=>withReadPhase(s,()=>{if(action==='regional-fleet-build')return regionalFleetBuildQuote(s,p,campaignApi);if(action==='regional-order'){const q=regionalTransportQuote(s,p,campaignApi);return {...q,ok:!q.reason};}return {ok:false,reason:'Unknown regional transport quote.'};});
export const quotePlanetaryScale=(s,action,p={})=>withReadPhase(s,()=>planetaryScaleQuote(s,action,p,campaignApi));
export const quotePlanetaryCivilization=(s,action,p={})=>withReadPhase(s,()=>{const reason=planetaryCommandPolicyReason(s,action,p);return reason?{ok:false,reason,message:reason}:planetaryCivilizationQuote(s,action,p,campaignApi);});
export const quoteEarthPressureNative=(s,action,p={})=>withReadPhase(s,()=>earthPressureNativeQuote(s,action,p,campaignApi));
function planetaryDomainPolicyAuthority(s,domainId){return !!s.planetaryInvasion&&Object.values(s.planetaryMetabolism?.nodes||{}).some(node=>s.planetaryTheaters?.theaters?.[node.theaterId]?.domainId===domainId&&node.operatingFactor>=.999&&node.fuelKg>0&&Object.values(node.roles||{}).reduce((a,b)=>a+b,0)>0&&s.planetaryTheaters.theaters[node.theaterId].controlledAreaKm2>0);}
function planetaryHarvestConsumptionPolicyQuote(s){
 const commands=[],strategy=s.hungerSovereignty?.strategy;
 if(strategy&&strategy!=='conversion')return {ok:false,reason:'Complete the existing paid conversion strategy before ordering a final devouring harvest.'};
 if(!strategy&&s.campaign.policies.feed!=='consume')commands.push({action:'policy-feed',payload:{id:'consume'}});
 for(const site of s.sites.filter(t=>t.owned&&t.discovered&&t.feedstock>0&&s.livingPlanet?.regions?.[t.id])){
  const reason=landUseReason(s,site,'consume');if(reason)return {ok:false,reason:`${site.name}: ${reason}`};
  if(s.livingPlanet.regions[site.id].policy!=='strip')commands.push({action:'life-planet-policy',payload:{siteId:site.id,policy:'strip'}});
 }
 const source=s.sites.find(t=>t.owned&&t.discovered&&s.livingPlanet?.regions?.[t.id]);
 if(source)for(const [domainId,d]of Object.entries(s.livingPlanet?.domains||{}))if(d.policy!=='strip'&&planetaryDomainPolicyAuthority(s,domainId))commands.push({action:'life-planet-domain-policy',payload:{siteId:source.id,domainId,policy:'strip'}});
 for(const c of commands){const reason=earthPressureNativeGuard(s,c.action,c.payload);if(reason)return {ok:false,reason};if(c.action.startsWith('life-planet-')){const q=livingPlanetPreflight(s,c.action,c.payload,campaignApi);if(!q?.ok)return {ok:false,reason:`${byId(s.sites,c.payload.siteId)?.name||'Local body'}: ${q?.message||'Resolve the local harvesting policy first.'}`,blockedSiteId:c.payload.siteId};}}
 return {ok:true,commands,reason:'',description:'Consume finite sources and end preserved habitat floors only on currently commanded ground. Existing rights remain binding.'};
}
function planetaryHarvestConsumptionPolicyAction(s,p={}){
 if(p.confirm!==true)return {ok:false,reason:'Confirm the final devouring harvest and its irreversible ecological consequences.'};
 const q=planetaryHarvestConsumptionPolicyQuote(s);if(!q.ok)return q;
 for(const c of q.commands){const result=actInternal(s,c.action,c.payload);if(!result?.ok)return {ok:false,reason:result?.message||result?.reason||'A native policy could not change.'};}
 return {ok:true,changed:q.commands.length};
}
// Reserve existing growth-priority work, never invent construction throughput.
const planetaryConstructionDemandOwners={food:(s,id)=>foodVulnerabilityWorkDemands(s).filter(j=>foodAddress(s,j.key)?.theaterId===id).length*DT,
 support:(s,id)=>planetaryNeuralSupportWorkDemand(s,id),lunar:(s,id)=>planetaryLunarEarthWorkDemand(s,id),
 retention:(s,id)=>(s.planetaryNeuralHarvest?.nodes?.[id]?.broods||[]).reduce((a,b)=>a+Math.max(0,b.kg*2-b.workKg),0),
 cognition:(s,id)=>planetaryCognitionWorkDemand(s,id,DT,readValue(s,'cognitionConstructionRead',()=>({}))),substrate:(s,id)=>planetarySubstrateWorkDemand(s,id),
 awakening:(s,id)=>planetaryAwakeningWorkDemand(s,id,campaignApi)*DT,
 fleet:(s,id)=>(s.planetaryInvasion?.cradles||[]).filter(c=>c.theaterId===id&&!(s.planetaryInvasion?.expeditionTransfers||[]).some(e=>e.cradleId===c.id)).reduce((a,c)=>a+Math.max(0,c.structureKg-c.maturedKg),0)
};
// Demand reads are shared only inside one immutable view/forecast or the
// read-only opening construction allocation. No value survives native mutation.
const planetaryConstructionRequests=Object.fromEntries(Object.entries(planetaryConstructionDemandOwners).map(([owner,demand])=>[owner,(s,id)=>readValue(s,`construction:${owner}:${id}`,()=>demand(s,id))]));

/** Original-body choices delegate to the existing native owner. Quote copies are
 * made only for an explicit reviewed order, never enumerated in a view loop. */
function originalBodyNativeOrder(s,p={}){
 const siteId=s.microbialOrigin?.siteId,t=byId(s.sites,siteId),d=byId(ORGANS,p.organId);
 if(!siteId||!t||!t.owned||t.ruined)return {ok:false,reason:'The original living body is no longer available under your control.'};
 if(!d)return {ok:false,reason:'Choose an existing organ at the original body.'};
 const action=({reserve:'body-sleep',repurpose:'build',reclaim:'reabsorb'})[p.mode];
 if(!action)return {ok:false,reason:'Choose reserve, repurpose or reclaim.'};
 return {ok:true,action,payload:action==='body-sleep'?{siteId,organId:d.id,amount:1}:{siteId,id:d.id},siteId,siteName:t.name,organId:d.id,organName:d.name};
}
export function quoteOriginalBodyOrder(s,p={}){
 const order=originalBodyNativeOrder(s,p);if(!order.ok)return {...order,message:order.reason};
 const copy=structuredClone(s),projectIds=new Set(copy.projects.map(p=>p.id)),jobIds=new Set((copy.distributedBody?.jobs||[]).map(p=>p.id));
 const result=act(copy,order.action,order.payload);if(!result?.ok)return {...result,reason:result?.reason||result?.message||'The native body cannot perform this order.'};
 const project=copy.projects.find(p=>!projectIds.has(p.id))||(copy.distributedBody?.jobs||[]).find(p=>!jobIds.has(p.id));
 return {...order,cost:project?.cost||0,duration:project?.duration||0,attention:project?.attention||0,projectId:project?.id||null,benefitIsPending:!!project,originalIdentityPreserved:copy.microbialOrigin.siteId===s.microbialOrigin.siteId,description:p.mode==='reserve'?'One existing organ sleeps under its native dormancy rules; reserve stays local and other organs remain active.':p.mode==='repurpose'?'Build the selected existing organ with this original body’s real native costs and development.':'Begin the native timed reabsorption of one paid organ. No planetary kilograms are invented or previously lost tissue restored.'};
}
function actOriginalBodyOrder(s,p={}){
 const order=originalBodyNativeOrder(s,p);if(!order.ok)return {...order,message:order.reason};
 const before=new Set(s.projects.map(p=>p.id)),jobs=new Set((s.distributedBody?.jobs||[]).map(p=>p.id)),result=act(s,order.action,order.payload);
 if(!result?.ok)return result;
 return {...result,...order,projectId:s.projects.find(p=>!before.has(p.id))?.id||(s.distributedBody?.jobs||[]).find(p=>!jobs.has(p.id))?.id||null};
}
// Opt-in cognition reads inherit readValue's exact root, vessel and local-mind
// partition. Owner API identity also matters; no entry outlives the read phase.
const readPlanetaryCognitionValue=(s,ownerApi,key,compute)=>withReadPhase(s,()=>{
 const owners=readValue(s,`cognitionRead:${key}`,()=>new WeakMap());
 if(!owners.has(ownerApi))owners.set(ownerApi,compute());
 return owners.get(ownerApi);
});
function campaignRegionalCommandProjection(s,v){
 if(!v?.active||!s.planetaryMetabolism)return {nodes:[],links:[]};
 const graph=planetaryCognitionComponents(s,campaignApi),known=id=>{const r=s.planetaryMetabolism.nodes[id];return !!r&&r.fuelKg>0&&r.operatingFactor>0&&graph.byHolder[id]!==undefined&&graph.byHolder[id]===graph.homeComponentId;};
 const nodes=(v.theaters||[]).filter(t=>known(t.id)).map(t=>({id:t.id,name:t.name,current:true,owned:true,connected:true,reserveKg:t.reserveKg,fuelKg:t.fuelKg,tissueKg:t.tissueKg,regularMaintenanceKgPerSecond:t.localFuelMaintenance?.fullHolderFuelKgPerSecond??null,workFactor:t.workFactor,workReason:t.workReason,operatingFactor:t.operatingFactor,remainingMaturationWorkKg:t.remainingMaturationWorkKg,processingRateKgPerSecond:t.processingRateKgPerSecond,constructionCommitments:t.constructionCommitments||[],maintenance:t.localFuelMaintenance||null}));
 const ids=new Set(nodes.map(t=>t.id)),links=(v.links||[]).filter(l=>ids.has(l.fromId)&&ids.has(l.toId)).map(l=>({id:l.id,from:l.fromId,to:l.toId,current:true,active:l.enabled&&l.capitalKg>0,blockedReason:l.arteryAccess?.reason||'',capitalKg:l.capitalKg,loadingFactor:l.arteryAccess?.loadingFactor??null,travelFactor:l.arteryAccess?.travelFactor??null,reason:l.arteryAccess?.reason||'',travellingKg:l.travellingKg??null}));
 return {nodes,links};
}

function routeWindowCurrent(s,d){
 if(!s.planetaryMetabolism)return false;const graph=planetaryCognitionComponents(s,campaignApi),known=id=>{const n=s.planetaryMetabolism.nodes[id];return !!n&&n.fuelKg>0&&n.operatingFactor>0&&graph.byHolder[id]!==undefined&&graph.byHolder[id]===graph.homeComponentId;};
 return known(d.fromId)&&known(d.toId)&&s.planetaryMetabolism.links.some(l=>l.enabled&&l.capitalKg>0&&[l.fromId,l.toId].includes(d.fromId)&&[l.fromId,l.toId].includes(d.toId));
}
const routeWindowApi={routeWindowVisible:routeWindowCurrent,routeWindowKnown:routeWindowCurrent};
export function quotePlanetaryRouteWindow(s,action,p={}){return withReadPhase(s,()=>planetaryRouteWindowQuote(s,action,p,routeWindowApi));}

function quoteCoordinationStage(s,step,plan){
 const p=step.payload||{},patch=s.colonyFields?.patches.find(x=>x.id===(p.patchId||p.fieldId));
 const no=reason=>({ok:false,reason});
 if(!patch||patch.abandoned||!colonyCurrentSite(s,patch.siteId)||!colonyApi.authority(s,patch.siteId))return no('The exact source patch must remain currently commanded and observed.');
 if(step.action==='colony-objective'){
  if(p.groupId!==plan.groupId||p.siteId!==patch.siteId)return no('The assigned mobile body and source patch must match this stage.');
  const q=colonyHumanQuote(s,step.action,p,colonyResponseApi);
  return {...q,costKg:q.costKg||0,budgetKind:'patch-food',sourceReserveKg:patch.reserveKg};
 }
 if(step.action==='colony-harvest'){
  const g=s.forces?.groups.find(x=>x.id===plan.groupId);
  if(g?.location?.kind!=='site'||g.location.siteId!==patch.siteId)return no('The assigned mobile body must physically reach this patch before authorizing its meal.');
  if(patch.harvest&&patch.harvest.processedKg<patch.harvest.limitKg)return no('Finish or stop this patch’s existing meal before replacing it with a staged one.');
  const q=colonyFieldQuote(s,step.action,p,colonyApi);
  return {...q,costKg:q.limitKg||0,budgetKind:'raw-input',sourceReserveKg:0};
 }
 return no('This action is not an authorized colony stage.');
}
function executeCoordinationStage(s,step,plan){
 const q=quoteCoordinationStage(s,step,plan);if(!q.ok)return q;const p=step.payload;
 if(step.action==='colony-objective'){
  const result=colonyHumanAction(s,step.action,p,colonyResponseApi);if(!result.ok)return result;
  return {...result,costKg:q.costKg,budgetKind:q.budgetKind,receipt:{owner:'colony-human-response',id:result.id,patchId:p.fieldId,groupId:p.groupId}};
 }
 const result=colonyFieldAction(s,step.action,p,colonyApi);if(!result.ok)return result;
 const h=s.colonyFields.patches.find(x=>x.id===p.patchId).harvest;
 return {...result,costKg:q.costKg,budgetKind:q.budgetKind,receipt:{owner:'colony-fields',patchId:p.patchId,orderId:h.orderId,startedAt:h.startedAt,limitKg:h.limitKg,mode:h.mode,processing:h.processing||'local'}};
}
function coordinationStageStatus(s,step,r,plan){
 const failed=reason=>({status:'failed',reason});
 if(r.owner==='colony-human-response'){
  const j=s.colonyHumanResponse?.objectives.find(x=>x.id===r.id&&x.fieldId===r.patchId&&x.groupId===r.groupId);
  if(!j)return failed('The exact objective receipt is no longer available.');
  return j.status==='completed'?{status:'completed',reason:'The assigned body completed its paid local objective.'}:j.status==='preparing'?{status:'pending',reason:'Paid local work is still using actual shared attention and supplies.'}:failed(j.summary||'The objective ended without completion.');
 }
 const patch=s.colonyFields?.patches.find(x=>x.id===r.patchId),h=patch?.harvest;
 if(!patch||patch.abandoned||!h||h.orderId!==r.orderId||h.startedAt!==r.startedAt||h.limitKg!==r.limitKg||h.mode!==r.mode||(h.processing||'local')!==r.processing)return failed('The original finite meal was stopped, replaced or lost.');
 return h.processedKg>=h.limitKg?{status:'completed',reason:'The exact authorized raw-input limit was processed.'}:{status:'pending',reason:'The finite meal remains under its patch’s real supply and processing limits.'};
}
function coordinationSequenceOffers(s,sourceId){
 if(!colonyCurrentSite(s,sourceId))return [];
 const groups=s.forces.groups.filter(g=>g.actorId==='player'&&g.location.kind==='site'&&g.location.siteId===sourceId&&g.readiness>=.35&&g.capital.some(x=>x>0)&&!g.operationId&&!g.moltJobId),offers=[];
 for(const g of groups.slice(0,3))for(const patch of (s.colonyFields?.patches||[]).filter(p=>!p.abandoned&&colonyCurrentSite(s,p.siteId)&&colonyApi.authority(s,p.siteId)&&(p.siteId===sourceId||byId(s.sites,sourceId)?.neighbors.includes(p.siteId))).slice(0,4)){
  const objective={action:'colony-objective',payload:{siteId:patch.siteId,fieldId:patch.id,groupId:g.id,kind:'observation',targetId:null},budgetKind:'patch-food',maxCostKg:10,reserveFloorKg:1};
  const harvest={action:'colony-harvest',payload:{patchId:patch.id,mode:'selective',processing:'local',limitKg:5},budgetKind:'raw-input',maxCostKg:5,reserveFloorKg:0};
  const steps=patch.siteId===sourceId?[objective,harvest]:[{action:'group-move',payload:{groupId:g.id,siteId:patch.siteId},budgetKind:'site-food',maxCostKg:20,reserveFloorKg:5},objective,harvest];
  offers.push({name:(patch.siteId===sourceId?'Observe, then feed':'Position, observe, then feed')+' · '+byId(s.sites,patch.siteId).name,description:'Reserve one mobile group; pay local observation from the patch, then authorize selective intake up to your chosen raw-food cap. Each later stage rechecks actual access and supply.',payload:{groupId:g.id,steps}});
  const observed=s.forces.operations.find(o=>o.actorId!=='player'&&['holding','fighting'].includes(o.status)&&o.targetId===patch.siteId&&colonyResponseApi.colonyTargetObserved(s,'supply',o.id,patch.siteId));
  if(observed){const disruption={...objective,payload:{...objective.payload,kind:'supply',targetId:observed.id}},disruptSteps=steps.map(x=>x===objective?disruption:x);offers.push({name:(patch.siteId===sourceId?'Disrupt supply, then feed':'Position, disrupt supply, then feed')+' · '+byId(s.sites,patch.siteId).name,description:'Pay to interfere with this actually observed human operation before the finite meal. The target may move or end; a later refusal blocks the sequence without refunding earlier work.',payload:{groupId:g.id,steps:disruptSteps}});}
  if(offers.length>=6)return offers.slice(0,6);
 }
 return offers;
}

const campaignApi={foodVulnerabilityApi:foodApi,onFoodSymptom:foodApi.onFoodSymptom,payTreatment:foodApi.payTreatment,forceRecoveryWorkFactor:(s,id,f)=>{for(const r of Object.values(f?.siteRates||{})){const q=r.colonyWork?.find(q=>q.patchId===id);if(q)return q.kgPerSecond;}return 0;},routeWindowVisible:routeWindowCurrent,routeWindowKnown:routeWindowCurrent,quoteCoordinationStage,executeCoordinationStage,coordinationStageStatus,coordinationSequenceOffers,colonyHumanOperationEffects:(s,id)=>colonyHumanOperationEffects(s,id,colonyApi),colonyEvacuationFactor:(s,id)=>colonyEvacuationFactor(s,id,colonyApi),groupParkingSupportReason:(s,id)=>{const t=byId(s.sites,id);if(!t?.owned||t.ruined||!(t.health>0))return 'A surviving commanded local body is required.';const authority=authorityReason(s,t);if(authority)return authority;return operatingQuoteAt(s,t).maintenanceFactor<1-1e-8?'Restore local maintenance supply before parking or resuming this body.':'';},planetaryLegacyCommandAlive:s=>owned(s).some(t=>!t.ruined&&t.health>0&&hasHeart(t))||viableArk(s),planetaryCommandSurvivor:s=>planetaryCommandSurvivor(s,campaignApi),
 planetaryFrontierAdmission:(s,id,demand=2)=>{const a=planetaryCognitionAttention(s,{},campaignApi),c=a.components.find(c=>(c.holderIds||[]).includes(id)),existing=planetaryFrontierAttentionDemands(s).find(r=>r.holderId===id)?.demand||0;return c&&c.capacity-c.demand+existing+1e-8>=demand?{ok:true}:{ok:false,reason:'This local connected mind cannot fund the selected growth direction and circulation oversight.'};},
 planetaryFrontierSupplied:(s,id)=>{const a=planetaryCognitionAttention(s,{},campaignApi),c=a.components.find(c=>(c.holderIds||[]).includes(id));return !!c&&c.capacity>0&&(a.nodeFactors[id]?.coordinationFactor??c.ratio)>0;},
 readPlanetaryCognitionValue,readPlanetaryInvasionProof:s=>readValue(s,'planetaryInvasionProof',()=>planetaryInvasionProof(s,campaignApi)),planetaryGatewayWorkFactor,quoteOriginalBodyOrder,actOriginalBodyOrder,planetaryInvasionQuote:(s,a,p)=>planetaryInvasionQuote(s,a,p,campaignApi),planetaryInvasionAction:(s,a,p)=>planetaryInvasionAction(s,a,p,campaignApi),planetaryConstructionCommitments:(s,id)=>Object.entries(planetaryConstructionRequests).filter(([,f])=>f(s,id)>0).map(([owner])=>({owner,name:({support:'Neural support and grown cortex',retention:'Retained-brain maturation',cognition:'Strategic plans',substrate:'Geological refining and anchors',awakening:'Earth anatomy',fleet:'Invasion vessels',lunar:'Lunar preparation'})[owner]})),planetaryExternalConstructionDemand:(s,id)=>Object.values(planetaryConstructionRequests).reduce((a,f)=>a+f(s,id),0),planetaryExternalConstructionDemandPerSecond:(s,id)=>Object.values(planetaryConstructionRequests).reduce((a,f)=>a+f(s,id),0)/DT,
 planetaryCognitionExternalDemands:s=>[...planetaryFrontierAttentionDemands(s),...planetaryAwakeningAttentionDemands(s),...planetaryLunarWorkloads(s).filter(r=>r.active)],planetaryNeuralHolder:planetaryLunarNeuralHolder,planetaryNeuralTransferAccess:planetaryLunarNeuralTransferAccess,consumePlanetaryNeuralHolderFuel:consumePlanetaryLunarFuel,takePlanetaryNeuralHolderWork:takePlanetaryLunarWork,planetaryLunarProof:s=>planetaryLunarProof(s,campaignApi),planetaryLunarWorkFactor:(s,p)=>{const a=planetaryAttentionState(s),rows=p.workloads.filter(r=>r.active);return rows.length?Math.min(...rows.map(r=>a.externalFactors[r.id]||0)):1;},planetaryCognitionComponents:s=>planetaryCognitionComponents(s,campaignApi),planetaryCognitionCapabilities:(s,id)=>planetaryCognitionCapabilities(s,id,campaignApi),planetaryCognitionKnowledgeAt:(s,id)=>planetaryCognitionKnowledgeAt(s,id,campaignApi),
 planetaryLunarCradleQuote,transferPlanetaryLunarCradle,planetaryAwakeningWorldProof:s=>planetaryAwakeningWorldProof(s,campaignApi),planetarySubstrateExportQuote,exportPlanetarySubstrate,consumePlanetarySubstrateEnergy,
 planetaryNeuralLocalSupportCapacity:(s,id)=>{const t=byId(s.sites,id);if(!t?.owned||t.ruined||!(t.health>0))return 0;const q=operatingQuoteAt(s,t);return distributedBodyOperatingCount(s,t,'cortex')*Math.min(1,q.supply/Math.max(.001,q.maintenance));},
 planetaryNeuralRetentionCapacity:(s,id)=>planetaryNeuralRetentionCapacity(s,id,campaignApi),planetaryNeuralRetentionTarget:(s,p)=>planetaryNeuralRetentionTarget(s,p,campaignApi),
 namedHouseholdPlanetaryCaptureQuote,planetaryNamedIdentityControls:(s,siteId)=>{const t=byId(s.sites,siteId);if(!t?.discovered)return {visible:false,reason:'Locate this contact through paid reconnaissance first.'};const visible=hungerUnificationVisible({...s,selectedSite:siteId},campaignApi);return {visible,reason:visible?'':!t.owned?'Conquer this named site before accessing its local identity decisions.':'Restore the local body and actual command access before opening native identity controls.'};},operationPreview:(s,p)=>operationPreview(s,p,campaignApi),devouringExploreQuote:(s,id)=>{const t=byId(s.sites,id);return t?{cost:15,duration:25,disabledReason:siteReason(s,t,'explore')}:{cost:15,duration:25,disabledReason:'Unknown ground.'};},campaignSupplyConnectionReason:(s,from,to,f)=>{if(!route(s,from,to))return 'The native living supply connection is interrupted.';const q=f?.logisticsLinks?f:forecast(s,true),link=q.logisticsLinks.find(l=>l.ids.includes(from)&&l.ids.includes(to));if(!link||link.capacity<=0)return 'This dependency has no functioning native transport capacity.';if((q.siteRates[from]?.maintenanceFactor||0)<=0||(q.siteRates[to]?.maintenanceFactor||0)<=0)return 'Supply anatomy has no operating power at an endpoint.';return '';},devouringResolutionOffers:(s)=>RESOLUTIONS.map(r=>({id:r.id,name:r.name,description:r.description,cost:r.cost,duration:r.duration,disabledReason:resolutionReason(s,r)})),campaignTheatersView:(s,f)=>readValue(s,'campaignTheatersView',()=>campaignTheatersView(s,f,campaignApi)),devouringRootQuote:(s,id)=>{const t=byId(s.sites,id);return t?{cost:rootCost(s,t),disabledReason:siteReason(s,t,'colonize'),duration:45}:{cost:0,disabledReason:'Unknown ground.'};},communityHuntLivingPopulation,swarmRaidCommitmentReason,swarmRaidWork,swarmRaidLivingPopulation,swarmRaidMovement,swarmRaidOperationReason,swarmRaidCapture,swarmRaidFieldTick,swarmRaidArrive,swarmRaidCaptiveTargets,swarmRaidRescueQuote,swarmRaidRescueCapacity,swarmRaidRescue,swarmRaidObserveCustody,log:note,organismPathsReplacementDemand,planetaryResponsePlanPreference,planetaryResponseProjectWork,livingBodyNetworkDependencies,humanAgendaPlanQuote:(s,p)=>humanAgendaPlanQuote(s,p,campaignApi),institutionResidentProjectQuote:(s,actorId,kind,siteId)=>institutionResidentProjectQuote(s,actorId,kind,siteId,campaignApi),domainUnificationReserved,domainUnificationPopulation,domainUnificationTotals,domainUnificationAuthorityKey:(s,id)=>planetaryCivilizationAuthorityKey(s,id,campaignApi),domainUnificationProtectionReason:domainIdentityProtectionReason,hungerMindsUnificationQuote,hungerMindsApplyUnification,settlementUnificationQuote,settlementUnificationCommit,planetaryCivilizationQuote:(s,a,p)=>planetaryCivilizationQuote(s,a,p,campaignApi),planetaryCivilizationAction:(s,a,p)=>planetaryCivilizationAction(s,a,p,campaignApi),planetaryCivilizationOperatingRights:(s,id,mode)=>readValue(s,`regionalRights:${id}:${mode}`,()=>planetaryCivilizationOperatingRights(s,id,mode,campaignApi)),planetaryCommandPolicyReason,planetaryCivilizationDepartureObligation:(s,resolution)=>planetaryCivilizationDepartureObligation(s,campaignApi,resolution),planetaryCivilizationEndingText:(s,resolution)=>[planetaryCivilizationEndingText(s,resolution,campaignApi),interlockingApproachesEndingText(s,campaignApi),livingOrganismEndingText(s,campaignApi)].filter(Boolean).join('\n\n'),bodyOperatingQuote:operatingQuoteAt,planetaryCivilizationAccess:(s,id,mode)=>readValue(s,`regionalAccess:${id}:${mode}`,()=>planetaryCivilizationAccess(s,id,mode,campaignApi)),planetaryCivilizationModifiers:(s,id)=>planetaryCivilizationModifiers(s,id,campaignApi),planetaryCivilizationMigrationConsent:(s,from,to)=>planetaryCivilizationMigrationConsent(s,from,to,campaignApi),planetaryCivilizationRecordMigration,planetaryCivilizationTransportDanger,planetaryCivilizationEndingAccount:(s)=>planetaryCivilizationEndingAccount(s,campaignApi),regionalTransportTransitPopulation,regionalTransportTotals,planetaryScaleRegions:regionalRead,planetaryScaleJurisdictions:jurisdictionRead,planetaryScalePopulation,planetaryScaleMovePopulation,planetaryScaleIncorporatePeople,planetaryScaleBank,planetaryScaleWorkCapacity,planetaryScaleTakeWork,planetaryScaleHousingCapacity:(s,id)=>readPhases.has(s)?(regionalRead(s).find(r=>r.id===id)?.housingCapacity||0):planetaryScaleHousingCapacity(s,id),planetaryScaleRoute,planetaryScaleTakeTransport,planetaryScaleTotals,contestedPlanetCommitmentReason,contestedStrategyDischarge,mindContinuityLocalSite,contestedStrategyNativeCompleted,contestedStrategyOperationReason,contestedFreightConnected:true,contestedFreightEffectsConnected:true,contestedBodyEffectsConnected:true,contestedBodyGuards:true,contestedBodyEnvironmentConnected:true,contestedBodyEnvironmentalImpact,contestedPoliticsPlanPreference,contestedPoliticsCorridorReason,contestedStrategyAccessReason,industryAt:(s,t)=>dominionIndustry(s,t,campaignApi),coexistenceOccupationView:(s)=>readValue(s,'coexistenceOccupationView',()=>coexistenceOccupationView(s,campaignApi)),coexistenceBodyView:(s)=>readValue(s,'coexistenceBodyView',()=>coexistenceBodyView(s,campaignApi)),coexistenceCitiesView:(s)=>readValue(s,'coexistenceCitiesView',()=>coexistenceCitiesView(s,campaignApi)),coexistenceCitiesGuards:true,coexistenceCitiesEffectsConnected:true,coexistenceBodyGuards:true,coexistenceBodyEffectsConnected:true,coexistenceOccupationNativeReady:true,coexistenceOccupationNativeCompleted,coexistenceOccupationGuards:true,coexistenceOccupationEffectsConnected:true,coexistenceGuard,earthPressureStoryGuards:true,earthPressureStoryHarvestGuards:true,earthPressureNativeGuard,pinnedEarthPressureOperations:s=>[...new Set([...(s.campaignTheaters?.orders||[]).flatMap(o=>o.receipts.filter(r=>r.system==='forces'&&r.status==='active').map(r=>r.id)),...(s.campaignTheaters?.reinforcements||[]).map(r=>r.operationId),...(s.communityHunting?.armedResponses||[]).filter(r=>r.operationId&&r.status==='committed').map(r=>r.operationId),...pinnedEarthPressureOperations(s),...dominionCampaignsPinnedOperations(s),...(s.cooperationProgrammes?.programmes||[]).flatMap(p=>(p.defense||[]).map(d=>d.nativeId)).filter(Boolean)])],dominionCampaignsNativeCompleted,interlockingApproachesEndingText:(s,f)=>interlockingApproachesEndingText(s,campaignApi,f),migrationCampaignGuard:(s,a,p)=>interlockingApproachesGuard(s,a,p,campaignApi),nativeQuote:(s,a,p)=>readValue(s,`earthPressureQuote:${a}:${JSON.stringify(p)}`,()=>earthPressureNativeQuote(s,a,p,campaignApi)),nativeAction:(s,a,p)=>earthPressureNativeActionAllowed(a)?act(s,a,p):no('This campaign cannot dispatch that native command.'),nativeTargetVisible:(s,id)=>readValue(s,`earthPressureVisibility:${typeof id==='string'?id:id?.id}`,()=>mindContinuitySiteCurrent(s,id,campaignApi)),nativeCommunityExitQuote:(s,p)=>hungerIncorporationCommunityExitQuote(s,p,campaignApi),nativeCommunityExit:(s,p)=>hungerIncorporationCommunityExit(s,p,campaignApi),nativeCommunityResistance:hungerIncorporationCommunityResistance,humanAgendaObserver,humanAgendaAccess,humanAgendasActionReason:(s,a,p)=>humanAgendasActionReason(s,a,p,campaignApi),humanAgendasAction:(s,a,p)=>humanAgendasAction(s,a,p,campaignApi),earthPoliticsAccessReason:(s,p)=>earthPoliticsAccessReason(s,p,campaignApi),earthPoliticsView:(s)=>earthPoliticsView(s,campaignApi),earthPoliticsResponseSources,livingConflictStandingGuardReason:(s,p)=>livingConflictStandingGuardReason(s,p,campaignApi),livingConflictReleaseStandingGuard:(s,p)=>livingConflictReleaseStandingGuard(s,p,campaignApi),mindContinuityActionSite:mindActionSite,mindContinuitySeparationReason:mindSeparationReason,livingConflictTargetVisible:(s,t)=>mindContinuitySiteProjection(s,t,campaignApi)?.information.current===true,livingConflictWithdrawOperation:(s,id,objective,reason)=>withdrawLivingConflictOperation(s,id,objective,reason,campaignApi),livingConflictOrganReason:conflictOrganReason,livingConflictRemoveOrgan:conflictRemoveOrgan,livingConflictRestoreReason:conflictRestoreReason,livingConflictRestoreOrgan:conflictRestoreOrgan,livingConflictOperationReason,livingConflictResolveOperation,livingConflictConnectionReason,livingConflictObjectiveReason:(s,o)=>{const p={kind:'contest',siteId:o.targetId,sourceId:o.sourceId,actorId:o.actorId};return o.actorId==='player'?(dominionPassageGuard(s,'operation',p)||coexistenceGuard(s,'operation',p)||earthPressureStoryGuard(s,'operation',p,campaignApi)||planetaryDevelopmentDecisionReason(s,'operation',p)||civicPowersDecisionReason(s,'operation',p,campaignApi)||humanAgendaDecisionReason(s,'operation',p)||livingEarthStoryGuard(s,'operation',p,campaignApi)||hungerResponseOperationReason(s,p)||evolutionConflictsOperationReason(s,p)):'';},planetaryDevelopmentNativeReady:true,planetaryDevelopmentDiscoveryPlan,planetaryDevelopmentImpact:planetaryImpact,planetaryDevelopmentRecordDeparture,planetaryDevelopmentRecordArrival,planetaryDevelopmentGuard:(s,a,p)=>coexistenceGuard(s,a,p)||earthPressureStoryGuard(s,a,p,campaignApi)||civicPowersDecisionReason(s,a,p,campaignApi)||humanAgendaDecisionReason(s,a,p)||livingEarthStoryGuard(s,a,p,campaignApi),mindContinuityNativeAuthorityReason:nativeAuthorityReason,mindContinuityRoute:rawMindRoute,distributedBodyRunWork:(s,j,run)=>runDistributedLocal(s,j,run,true),distributedBodyRunInstinct:(s,i,run)=>runDistributedLocal(s,i,run),civicPowersAccessExtensionReason,governanceAccessExtensionQuote:(s,p)=>governanceAccessExtensionQuote(s,p,campaignApi),livingEarthStoryCommitmentSources,earthObserversActionConnected:true,earthObserversActionQuote:(s,a,p)=>earthObserversActionQuote(s,a,p,campaignApi),civicPowersGuards:true,civicPowersRequestAccess,civicPowersProtectedExit,institutionsActionQuote:(s,a,p)=>institutionsActionQuote(s,a,p,campaignApi),distributedBodySleepReason:distributedSleepReason,distributedBodyImpact:distributedImpact,distributedBodyThreat:(s,t)=>s.forces.operations.some(o=>o.actorId!=='player'&&o.targetId===t.id&&['moving','fighting'].includes(o.status)&&t.discovered),hungerIncorporationActionQuote:(s,a,p)=>hungerIncorporationActionQuote(s,a,p,campaignApi),humanAgendaInformation:(s,actorId,siteId)=>humanAgendaInformation(s,actorId,siteId,campaignApi),livingEarthStoryGuards:true,livingEarthStoryHarvestGuards:true,livingPlanetEvidence,livingPlanetPreflight,baseRegionalDevelopmentEffects,institutionResidentProject:(s,actorId,kind,siteId)=>institutionResidentProject(s,actorId,kind,siteId,campaignApi),recordLifeAccountOutcome,validateLifeAccountLossReference,reconcileHungerIncorporationExternalLoss,hungerIncorporationDestructionReason,hungerIncorporationView,hungerIncorporationFeedQuote,hungerPathsTreasuryFloor,hungerMindsDestructionReason,bodyPlanOrganQuote:(s,id,siteId)=>{const d=byId(ORGANS,id),t=byId(s.sites,siteId);return d&&t?{cost:costFor(s,d,t),disabledReason:buildReason(s,d,t)}:{cost:0,disabledReason:'Unknown body or organ.'};},dominionCivicId,cityPreparationReason,hungerDomainSovereigntyReason,hungerDomainsQualification:(s)=>hungerDomainsQualification(s,campaignApi),hungerMarineFeedingReason,hungerMarineAccess,recordHarvestOutput,hungerSwarmQualification,hungerSovereigntyReason,hungerResponseActionReason,hungerBiosphereEvidence,hungerServicesEffects,endingAccount:s=>({body:endingBody(s),ledger:endingLedger(s)}),conflictOperationReason:(s,o)=>dominionPassageGuard(s,'operation',o)||contestedStrategyOperationReason(s,o)||(o.actorId==='player'?coexistenceGuard(s,'operation',{...o,siteId:o.siteId||o.targetId}):'')||hungerResponseOperationReason(s,o)||evolutionConflictsOperationReason(s,o),conflictWorkCompleted:evolutionConflictsWorkCompleted,evolutionBodyBusy,frontierSpaceReason:(s,site,extra)=>anatomyView(s,site).space.free+1e-7>=extra?'':'This place has no room for that local commitment.',command:(state,action,payload)=>act(state,action,payload),forecast:(state)=>forecast(state,true),fleetPortConsent:federationPortConsent,fleetConstructionWork,fleetBuildFactor:(s,j,w,dt)=>j.actorId==='sibling'?siblingFleetBuildFactor(s,j,w,dt,campaignApi):j.actorId==='mother'?motherFleetBuildFactor(s,j,w,dt,campaignApi):0,fleetLostSite,regionalDevelopmentView:(s,f)=>regionalDevelopmentView(s,campaignApi,f),regionalDevelopmentEffects,fleetAction,fleetQuote,fleetVessels,currentVesselId,vesselBodyFor,vesselCargoCapacityUsed,siblingFleetAccess,motherOwnsPort,motherMaterialBank,fuseSiblingFleet:(s)=>fleetFuseActor(s,'sibling','player'),fleetFoundReasonForActor:(s,actorId,target)=>actorId==='mother'?motherFleetFoundReason(s,actorId,target):'',fleetFoundForActor:(s,v,target,commitment)=>motherFleetFound(s,v,target,commitment,campaignApi),researchPlayer:(s,id)=>act(s,'research',{id}),researchPlayerReason:(s,id)=>discoveryReason(s,byId(DISCOVERIES,id)),forceReservationReason,reserveForceGroups,reservedForceStatus,releaseForceGroups,reservedForceClash,transferDaughterHolding,resetDescendantProof,daughterPlansMindBusy:(s,id)=>evolutionExpeditionsMindBusy(s,id)||daughterPlansMindBusy(s,id)||fleetMindBusy(s,id)||federationMindBusy(s,id),fundedArkPermission,mobilizeFundedArk,dominionIndustry:(s,site)=>dominionIndustry(s,site,campaignApi),configurations:(s,f)=>configurationsView(s,campaignApi,f||forecast(s,true)),recruit:recruitForActor,launchOperation,siblingHasSupport,siblingKnows,siblingDefense,siblingMaintenanceFactor,siblingLoseSite,institutionsEffects:combinedInstitutionEffects,institutionsProjectAt,institutionsDisrupt,militaryStrategy:(s,id,api)=>planetaryResponseStrategy(s,id,contestedPoliticsStrategy(s,id,livingConflictHumanStrategy(s,id,humanAgendaStrategy(s,id)||hungerResponseStrategy(s,id)||militaryStrategy(s,id,api||campaignApi)),api||campaignApi)),motherHasSupport,motherOperationSupport,motherKnows,motherDefense,motherCapability,motherCanBerth,motherProjectAt,motherDisrupt,transferPopulation,creatureQuote:(s,id,siteId)=>{const d=byId(CREATURES,id),site=byId(s.sites,siteId);return d?{cost:d.cost,disabledReason:creatureReason(s,d,site)}:{cost:0,disabledReason:'Unknown creature role.'};},growCreature:(s,id,siteId)=>act(s,'creature',{id,siteId}),abandonBranch:(s,id)=>loseBranch(s,byId(s.sites,id),false,'withdrawal'),home,owned,rooted,descendantsSiteBusy,descendantsQualification:(s)=>descendantsQualification(s,forecast(s,true)),collectiveSettlement:(s)=>collectiveSettlement(s,null,forecast(s,true)),projectReason,start,startFunded,note,event,known,counts,tissue,defenseAt,loseBranch,loseArkGroups,mobilityLostArk,authorityReason,attention,usedAttention,freeGroup,groupEffects,addGroup,groupsAvailable,route,mobilitySiteBusy,commissioning:(s,site,f)=>commissioningView(s,site,f||forecast(s,true))};

// Imported files are data, never trusted engine state. Rebuild from known definitions.
Object.assign(campaignApi,{hiddenAccessOptions,consumeHiddenAccess,returnedHiddenBodyFinding,planetaryNeuralLocalConnection:(s,id)=>{const t=byId(s.sites,id);const h=home(s);return !!t&&!!h&&t.owned&&!t.ruined&&t.health>0&&!authorityReason(s,t)&&!!route(s,t.id,h.id);},onNeuralVisitorOutcome:(s)=>firstContactCustodyOutcome(s,'incorporated',{note}),planetaryMetabolismOperationalArteries:s=>readValue(s,'planetaryMetabolismOperationalArteries',()=>planetaryMetabolismOperationalArteries(s,campaignApi)),planetaryMetabolismProtection,consumePlanetaryLocalFuel,takePlanetaryConstructionCapacity,planetaryNamedGarrison,allowAttentionOverextension,planetaryCognitionAttention:planetaryAttentionState,planetaryCognitionAttentionInputs:s=>({capacity:centralAttention(s),used:centralUsedAttention(s),legacyDemandByCategory:legacyAttentionDemand(s)}),planetaryCognitionEffects:(s,id,options={})=>planetaryCognitionEffects(s,id,options,campaignApi),planetaryCognitionFrontEffects:(s,id)=>planetaryAttentionState(s).nodeFactors[id]||{frontFactor:1,coordinationFactor:1,stealthFactor:1},planetaryNeuralMeldStatus:s=>readValue(s,'planetaryNeuralMeldStatus',()=>planetaryNeuralMeldStatus(s,campaignApi)),damagePlanetaryNeuralMeld,planetaryNuclearEffects,planetaryDomainPolicyAuthority,planetaryHarvestConsumptionPolicyQuote,planetaryHarvestConsumptionPolicyAction,planetaryInvasionObjective:(s)=>planetaryInvasionObjective(s,campaignApi),planetaryWarHarvestAccess,planetaryWarTheaterThreat,planetaryWarObservedArtery,recordPlanetaryWarObservation,planetaryWarArteryAccess,planetaryGeneticCapability,planetaryWorldRemainderProof,hungerDomainsPlanetaryExportQuote,hungerDomainsExportPlanetaryFront,
 planetaryNamedSitesReconnoitered:(s,{theaterId,siteIds})=>{const names=[];for(const id of siteIds){const t=byId(s.sites,id);if(t&&planetaryTheaterForSite(s,id)?.id===theaterId&&!t.discovered){t.discovered=true;names.push(t.name);}}if(names.length)note(s,`The paid reconnaissance bodies identify ${names.join(', ')}. Their residents, defenses and ownership have not changed.`,'story');},
 planetaryNativeForceClash:(s,p)=>planetaryNativeForceClash(s,p,campaignApi),
 planetaryNamedStrongholdConquered:(s,{siteId})=>{const t=byId(s.sites,siteId);if(!t)return;const previousOwner=t.owner;if(previousOwner==='sibling'){if(!siblingLoseSite(s,siteId,campaignApi))return false;}else if(previousOwner)loseActorSiteGroups(s,previousOwner,siteId,campaignApi);t.owned=true;t.discovered=true;t.owner=null;t.administration='rule';t.health=Math.max(.35,t.health||1);t.ruined=false;s.forces.occupations=s.forces.occupations.filter(o=>o.siteId!==siteId);s.forces.occupations.push({siteId,actorId:'player',previousOwner,resistance:35,establishedAt:s.elapsed});note(s,`${t.name} falls to the supplied invasion. Its remaining residents and industry are still present; holding it requires a paid local garrison.`,'warning');}
});
export const quotePlanetaryInvasion=(s,action,p={})=>withReadPhase(s,()=>planetaryInvasionQuote(s,action,p,campaignApi));
wireHumanCooperationApi(campaignApi);

export function restoreGame(raw){
  if(raw?.__displayOnly===1)throw new Error('A display report is not a saved game.');
  const fail=()=>{throw new Error('This is not a valid Long Hunger memory. Your current life is safe.');};
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||![1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,SAVE_VERSION].includes(raw.version))fail();
  const numeric=(value,min=0,max=1e12)=>{if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)fail();return value;};
  const boolean=value=>{if(typeof value!=='boolean')fail();return value;};
  const string=(value,max=5000)=>{if(typeof value!=='string'||value.length>max)fail();return value;};
  if(raw.version>=31&&![EARTH_CENSUS_PROFILE,EARTH_LEGACY_CENSUS_PROFILE].includes(raw.earthCensusProfile))fail();
  if(raw.version>=32&&(!raw.planetaryScale||!raw.regionalTransport||!raw.planetaryCivilization))fail();
  const s=createGame('hollow',{initializeLife:false,initializeMicrobial:false,earthCensusProfile:raw.version<31?EARTH_LEGACY_CENSUS_PROFILE:raw.earthCensusProfile});
  if(Object.hasOwn(raw,'deprecatedPathsEnabled'))s.deprecatedPathsEnabled=boolean(raw.deprecatedPathsEnabled);
  // Native owners restore without provisional expansion effects or evidence.
  prepareInterlockingApproachesRestore(s);prepareLivingOrganismRestore(s);delete s.swarmRaids;
  for(const key of CONTESTED_OWNER_KEYS)delete s[key];
  delete s.humanCoalitions;delete s.humanCoalitionLogistics;delete s.coexistenceCities;delete s.coexistenceBody;delete s.coexistenceOccupation;delete s.coexistenceLives;delete s.earthPolitics;delete s.predatoryCampaign;delete s.earthPressureStory;delete s.mindContinuity;delete s.planetaryDevelopment;delete s.livingConflict;delete s.civicPowers;delete s.distributedBody;delete s.livingPlanet;delete s.humanAgendas;delete s.livingEarthStory;
  if(raw.version>=22&&!['antarctic-2040','legacy'].includes(raw.earthScenario))fail();s.earthScenario=raw.version<22?'legacy':raw.earthScenario;
  s.name=string(raw.name,30);s.elapsed=numeric(raw.elapsed);s.totalGathered=numeric(raw.totalGathered,0,1e15);s.exposure=numeric(raw.exposure,0,100);s.trust=numeric(raw.trust,-100,100);
  if(![1,3,10].includes(raw.speed)||!['balanced','growth','conceal'].includes(raw.stance))fail();s.speed=raw.speed;s.stance=raw.stance;s.paused=boolean(raw.paused);
  const expectedSites=raw.version===1?BASIN_SITES.length:SITES.length;
  if(!Array.isArray(raw.sites)||raw.sites.length!==expectedSites||new Set(raw.sites.map(x=>x?.id)).size!==expectedSites)fail();
  s.sites=SITES.map(def=>{
    def=earthSiteDefinition(def,s);
    const saved=raw.sites.find(x=>x?.id===def.id);if(!saved&&raw.version===1&&!BASIN_SITES.some(x=>x.id===def.id))return s.sites.find(x=>x.id===def.id);if(!saved||!saved.organs||typeof saved.organs!=='object')fail();
    const organs=counts();
    if(Array.isArray(saved.organs)||Object.keys(saved.organs).some(id=>!Object.hasOwn(organs,id)))fail();
    for(const id of Object.keys(organs)){organs[id]=numeric(saved.organs[id]===undefined&&raw.version<3&&!BASE_ORGANS.some(o=>o.id===id)?0:saved.organs[id],0,12);if(!Number.isInteger(organs[id]))fail();}
    const organCosts=tissue();
    for(const d of ORGANS){
      if(saved.organCosts===undefined&&raw.version<3)organCosts[d.id]=Array.from({length:organs[d.id]},(_,i)=>Math.ceil(d.cost*Math.pow(1.25,i)));
      else{const costs=saved.organCosts?.[d.id]===undefined&&raw.version<3&&!BASE_ORGANS.some(o=>o.id===d.id)&&organs[d.id]===0?[]:saved.organCosts?.[d.id];if(!Array.isArray(costs)||costs.length!==organs[d.id])fail();organCosts[d.id]=costs.map(v=>numeric(v,1,1e6));}
    }
    if(saved.organCosts&&Object.keys(saved.organCosts).some(id=>!Object.hasOwn(organCosts,id)))fail();
    if(raw.version>=2&&saved.owner!==null&&!BLOCS.some(b=>b.id===saved.owner)&&!(raw.version>=3&&saved.owner==='sibling'))fail();
    const site={...structuredClone(def),owned:boolean(saved.owned),discovered:boolean(saved.discovered),core:boolean(saved.core),ruined:boolean(saved.ruined),biomass:numeric(saved.biomass,0,1e15),feedstock:numeric(saved.feedstock,0,def.feedstock),reserve:numeric(saved.reserve,0,6000),organs,organCosts,importPriority:raw.version===1?false:boolean(saved.importPriority),owner:raw.version===1?def.owner:saved.owner,population:raw.version===1?def.population:numeric(saved.population,0,1e10),industry:raw.version===1?def.industry:numeric(saved.industry,0,1e6)};
    site.health=raw.version<3?1:numeric(saved.health,0,1);site.brownout=raw.version<3?0:numeric(saved.brownout);
    site.infrastructureCost=raw.version<3?0:numeric(saved.infrastructureCost);
    if(raw.version<3)site.structures=[];
    else{
      const permitted=['thinking_network','crown_array','living_transit','orbital_nursery'];
      if(!Array.isArray(saved.structures)||saved.structures.length>permitted.length||new Set(saved.structures.map(x=>x?.id)).size!==saved.structures.length)fail();
      site.structures=saved.structures.map(value=>{if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==2||!Object.hasOwn(value,'id')||!Object.hasOwn(value,'cost')||!permitted.includes(value.id))fail();return{id:value.id,cost:numeric(value.cost,1,1e9)};});
      if(raw.version<22&&Math.abs(site.structures.reduce((n,value)=>n+value.cost,0)-site.infrastructureCost)>1e-6)fail();
    }
    if(saved.administration!==undefined){if(!['rule','tribute','negotiated'].includes(saved.administration))fail();site.administration=saved.administration;}
    if(site.owner==='sibling'&&(site.owned||site.core))fail();
    // A paid Mother landing can retain delivered local stock, but never player organs.
    // Its named anchor and accounting are validated by restoreMotherEconomy below.
    const motherLanding=raw.lineage?.version===3&&Array.isArray(raw.lineage.strategy?.holdings)&&raw.lineage.strategy.holdings.includes(site.id);
    if(!site.owned&&site.owner!=='sibling'&&(site.core||Object.values(organs).some(Boolean)||site.biomass&&!motherLanding))fail();return site;
  });
  if(!byId(s.sites,raw.selectedSite))fail();s.selectedSite=raw.selectedSite;
  if(!Array.isArray(raw.discoveries)||new Set(raw.discoveries).size!==raw.discoveries.length||raw.discoveries.some(id=>!byId(DISCOVERIES,id)))fail();s.discoveries=[...raw.discoveries];
  if(!raw.creatures||typeof raw.creatures!=='object'||Array.isArray(raw.creatures)||Object.keys(raw.creatures).some(id=>id!==HIDDEN_COMPOSITE_FORM.id&&!byId(CREATURES,id)))fail();for(const c of CREATURES){s.creatures[c.id]=numeric(raw.creatures[c.id]===undefined&&((raw.version<3&&!BASE_CREATURES.some(base=>base.id===c.id))||(raw.hiveMutations===undefined&&HIVE_BROODS.some(b=>b.id===c.id)))?0:raw.creatures[c.id],0,NATIVE_BODY_STORAGE_LIMIT);if(!Number.isInteger(s.creatures[c.id]))fail();}
  if(!Array.isArray(raw.projects)||raw.projects.length>30)fail();
  const validKinds={'predatory-finale':PREDATORY_FINALES,'planetary-adaptation':PLANETARY_NATIVE_PROJECTS.filter(d=>d.kind==='planetary-adaptation'),'planetary-undertaking':PLANETARY_NATIVE_PROJECTS.filter(d=>d.kind==='planetary-undertaking'),build:ORGANS,research:DISCOVERIES,creature:CREATURES,explore:SITES,colonize:SITES,reabsorb:ORGANS,resolve:RESOLUTIONS,defend:[{id:'defend'}],delegate:SITES,treaty:BLOCS,disrupt:BLOCS,sibling:['pact','fuse'].map(id=>({id})),megaproject:MEGAPROJECTS,finale:['join','resist','bargain','replace','separate'].map(id=>({id})),city:['sheltered','evacuated','aided','claimed','consumed'].map(id=>({id}))};
  s.projects=raw.projects.map(p=>{
    if(!p||!validKinds[p.kind]||!byId(validKinds[p.kind],p.target)||!byId(s.sites,p.siteId)?.owned)fail();
    if(raw.version>=4&&p.kind==='disrupt')fail();
    const duration=numeric(p.duration,.25,10000),progress=numeric(p.progress,0,duration);
    const project={id:string(p.id,60),kind:p.kind,target:p.target,name:string(p.name,150),cost:numeric(p.cost),duration,progress,siteId:p.siteId,attention:numeric(p.attention,1,10),energy:numeric(p.energy,0,100),blockedReason:string(p.blockedReason||'',2000)};
    if(p.regionalServiceTier!==undefined){if(p.kind!=='city'||p.target==='consumed'||!Number.isSafeInteger(p.regionalServiceTier)||p.regionalServiceTier<1||p.regionalServiceTier>448)fail();const q=campaignCityServiceTerms(p.target,p.regionalServiceTier);if(q.cost!==p.cost||q.duration!==p.duration||Math.abs(q.energy-p.energy)>1e-7)fail();project.regionalServiceTier=p.regionalServiceTier;}
    if(p.regionalScale!==undefined){if(p.kind!=='city'||p.target!=='consumed'||!regionalDestructionSnapshotValid(p.regionalScale))fail();const q=regionalDestructionTerms({cost:80,duration:120},p.regionalScale);if(q.cost!==p.cost||q.duration!==p.duration)fail();project.regionalScale=structuredClone(p.regionalScale);}
    if(p.landConsent!==undefined){const c=p.landConsent;if(!c||Object.keys(c).length!==5||!/^agreement-[1-9]\d*$/.test(c.agreementId)||typeof c.partnerId!=='string'||c.partnerId.length>80||c.siteId!==p.siteId||c.target!==p.target||c.purpose!==(p.kind==='megaproject'?'infrastructure':p.kind==='build'&&p.target==='ark'?'ark':null))fail();project.landConsent={...c};}
    if(p.operationTarget!==undefined)project.operationTarget=string(p.operationTarget,100);
    if(p.groupId!==undefined)project.groupId=string(p.groupId,100);
    if(p.marinePassageId!==undefined){if(p.kind!=='colonize'||p.cost!==0)fail();project.marinePassageId=string(p.marinePassageId,100);}
    if(p.fundingSiteId!==undefined){if(raw.version<5||!(p.kind==='megaproject'||raw.version>=14&&p.kind==='build'&&p.target==='ark')||!byId(s.sites,p.fundingSiteId))fail();project.fundingSiteId=p.fundingSiteId;}
    if(p.administration!==undefined){if(!['rule','tribute','negotiated'].includes(p.administration))fail();project.administration=p.administration;}
    return project;
  });
  if(new Set(s.projects.map(p=>p.id)).size!==s.projects.length)fail();
  if(!Array.isArray(raw.log)||raw.log.length>250)fail();s.log=raw.log.map(l=>{if(!l)fail();return{id:numeric(l.id),time:numeric(l.time),text:string(l.text),tone:string(l.tone,30)};});
  s.serial=numeric(raw.serial);s._carry=numeric(raw._carry,0,36000);s.tradeCooldown=numeric(raw.tradeCooldown,0,30);s.defenseBoost=numeric(raw.defenseBoost,0,180);s.motherContact=boolean(raw.motherContact);
  s.defenseSiteId=raw.version<4?(s.defenseBoost?home(s)?.id||null:null):raw.defenseSiteId;
  if(s.defenseSiteId!==null&&!byId(s.sites,s.defenseSiteId)?.owned)fail();
  if(!raw.stats||!raw.flags||!raw.actors?.directorate||!raw.actors?.cities)fail();
  for(const key of Object.keys(s.stats))s.stats[key]=numeric(raw.stats[key],0,1e15);
  s.flags={};for(const key of ['encounter','pactOffered','echo','visitorLost'])if(raw.flags[key]!==undefined)s.flags[key]=boolean(raw.flags[key]);
  const d=raw.actors.directorate,c=raw.actors.cities;
  if(!Array.isArray(d.knownSites)||d.knownSites.some(id=>!byId(SITES,id)))fail();
  // Provisional timer bounds are admitted only for this optional owner; its
  // complete record and cross-links are validated after native restoration.
  const contactTimer=[1,2].includes(raw.firstContact?.version)&&raw.firstContact.suppliesCommitted===40;
  const investigationLimit=contactTimer&&raw.firstContact.phase==='search'?(raw.firstContact.version===2&&raw.firstContact.hunt?.decoy?300:240):90;
  const assaultLimit=contactTimer&&raw.firstContact.phase==='located'?240:raw.microbialOrigin?.version===4?156:120;
  s.actors.directorate={awareness:boolean(d.awareness),defeated:boolean(d.defeated),pressure:numeric(d.pressure,0,100),investigation:numeric(d.investigation,0,investigationLimit),assault:numeric(d.assault,0,assaultLimit),supplies:numeric(d.supplies,0,120),knownSites:[...d.knownSites]};
  s.actors.cities={relation:string(c.relation,100),pact:boolean(c.pact),supplied:numeric(c.supplied),pactUptime:numeric(c.pactUptime),arrears:numeric(c.arrears)};
  s.event=null;if(raw.event!==null){const e=structuredClone(raw.event);
    if(e?.id==='city_crisis'&&e.choices?.length===6&&e.choices.map(c=>c.id).join(',')==='shelter,evacuate,aid,claim,consume,wait')e.choices.splice(5,0,{id:'refuse',label:'Refuse the appeal',description:'Decline the civic project permanently. The city and its residents remain to be dealt with through actual diplomacy or conquest.'});
    const ids={...CAMPAIGN_EVENT_CHOICES,...IDENTITY_EVENT_CHOICES,...STORY_EVENT_CHOICES,late_contact:['listen'],late_demands:['consider','offer','refuse'],encounter:['withdraw','observe','display','attack'],'visitor-custody':e?.choices?.length===3?['process','release','hold']:['process','retain-neural','release','hold'],'community-hunt':['capture','attack','withdraw','display'],pact:['accept','defer','demand'],echo:['listen','answer'],assault:e?.choices?.length===2?['stand','withdraw']:['stand','withdraw','bargain']};
    if(!e||!ids[e.id]||!Array.isArray(e.choices)||e.choices.length!==ids[e.id].length||e.choices.some((choice,i)=>choice?.id!==ids[e.id][i]))fail();
    s.event={id:e.id,eyebrow:string(e.eyebrow,150),title:string(e.title,200),body:string(e.body),choices:e.choices.map(ch=>({id:ch.id,label:string(ch.label,200),description:string(ch.description,1000)}))};
    if(e.id==='community-hunt'){s.event.caseId=string(e.caseId,160);s.event.bodySiteId=string(e.bodySiteId,160);}
    if(e.id==='assault'){if(!byId(s.sites,e.siteId)?.owned)fail();s.event.siteId=e.siteId;s.event.strength=numeric(e.strength,0,100);}s.paused=true;
  }
  s.ending=null;if(raw.ending!==null){if(!raw.ending||!['extinction','inheritance','predatory-departure','predatory-rooted','planetary-devouring','planetary-organism',...RESOLUTIONS.map(r=>r.id)].includes(raw.ending.kind))fail();s.ending={kind:raw.ending.kind,title:string(raw.ending.title,200),body:string(raw.ending.body)};s.paused=true;}
  if(raw.version>=2)s.campaign=restoreCampaign(raw.campaign,s,{numeric,boolean,string,fail,legacyDaughters:raw.version<5,legacyRevelation:raw.version<13,legacyRevelationEffects:raw.version<16});
  else {
    if(s.sites.filter(x=>x.owned&&hasHeart(x)).length>=2)s.campaign.act=2;
    if(s.ending&&s.ending.kind!=='extinction')regionalTransition(s,s.ending.kind,campaignApi);
  }
  if(raw.version>=3)s.sibling=restoreSibling(raw.sibling,s,{numeric,boolean,string,fail,legacyCompetition:raw.version<14,legacyRivalry:raw.version<15});
  if(raw.version>=3)s.late=restoreLate(raw.late,s,{numeric,boolean,string,fail,legacyForces:raw.version<4,legacyMobility:raw.version<6,legacyMother:raw.version<9,legacyConfigurations:raw.version<8,fleet:raw.version>=17});
  s.fleet=restoreFleet(raw.fleet,s,raw.version<17);
  s.mobility=restoreMobility(raw.mobility,s,raw.version<6,campaignApi);
  prepareHumanCooperationRestore(raw,s);
  s.forces=restoreForces(raw.forces,s,raw.version<4,campaignApi,raw.version<5,raw.version<12,raw.version<14);
  s.governance=restoreGovernance(raw.governance,s,raw.version<5,campaignApi);
  if(raw.regionalDevelopment===undefined){const city=byId(s.sites,'city');if(city.population>0&&!city.owner){city.owner='cities';}for(const a of s.governance.agreements)if(a.kind==='access'&&a.participants.includes('cities')&&!a.siteIds.includes('city')&&city.owner==='cities')a.siteIds.push('city');if(s.actors.cities.pact&&!s.governance.agreements.some(a=>a.kind==='water-service')){const source=home(s);if(source)createWaterServiceAgreement(s,source.id,campaignApi);}}
  s.settlements=restoreSettlements(raw.settlements,s,raw.version<7,campaignApi);
  s.descendants=restoreDescendants(raw.descendants,s,raw.version<7,campaignApi);
  s.origins=restoreOrigins(raw.origins,s,raw.version<10);
  for(const project of s.projects){const saved=raw.projects.find(p=>p.id===project.id);if(saved?.provenance!==undefined)project.provenance=restoreDiscoveryProvenance(saved.provenance,project,s);}
  s.production=restoreProduction(raw.production,s,raw.version<12);
  s.coordination=restoreCoordination(raw.coordination,raw.version<12,s.sites,raw.version===12);
  s.dominion=restoreDominion(raw.dominion,s,raw.version<8,raw.version<15);
  s.configurations=restoreConfigurations(raw.configurations,s,raw.version<8);
  s.institutions=restoreInstitutions(raw.institutions,s,raw.version<9,campaignApi,{legacyCapabilities:raw.version<16});
  s.lineage=restoreMotherEconomy(raw.lineage,s,raw.version<9,campaignApi,{legacyTerms:raw.version<15});
  s.story=restoreStory(raw.story,s,raw.version<11,campaignApi);
  s.identity=restoreIdentity(raw.identity,s,raw.version<13);
  s.regionalMobility=restoreRegionalMobility(raw.regionalMobility,s,raw.version<14,raw.version<15);
  s.strategicOperations=restoreStrategicOperations(raw.strategicOperations,s,raw.version<14,raw.version<15);
  if(raw.version>=17&&(!raw.civicCommitments||!raw.regionalDevelopment))fail();
  s.regionalDevelopment=restoreRegionalDevelopment(raw.regionalDevelopment,s);
  s.civicCommitments=restoreCivicCommitments(raw.civicCommitments,s);
  s.federation=restoreFederation(raw.federation,s,raw.version<17);
  for(const p of s.projects)if(p.landConsent){const c=p.landConsent,a=s.governance.agreements.find(a=>a.id===c.agreementId);if(!a||a.kind!=='land-permission'||!a.participants.includes(c.partnerId)||!a.siteIds.includes(c.siteId)||a.rights.purpose!==c.purpose)fail();}
  if(raw.civicCommitments===undefined)for(const p of s.projects)bindConstructionConsent(s,p,true);
  s.daughterPlans=restoreDaughterPlans(raw.daughterPlans,s,raw.version<14,campaignApi);
  if(raw.version>=4){
    const summary=groupTotals(s);if((raw.creatures.hidden_composite||0)!==(summary.hidden_composite||0))fail();if(summary.hidden_composite)s.creatures.hidden_composite=summary.hidden_composite;
    if(CREATURES.some(c=>summary[c.id]!==s.creatures[c.id]))fail();
    const assignments=s.projects.filter(p=>p.groupId).map(p=>p.groupId);
    if(new Set(assignments).size!==assignments.length)fail();
    for(const project of s.projects.filter(p=>p.groupId)){
      const group=s.forces.groups.find(g=>g.id===project.groupId);
      if(group&&(group.operationId||group.actorId!=='player'||group.formId!==(project.kind==='explore'?'scout':project.kind==='treaty'?'envoy':'')))fail();
    }
  }else{
    // Legacy remote disruptions cannot bypass the new physical operation system.
    for(const project of s.projects.filter(p=>p.kind==='disrupt')){
      const site=byId(s.sites,project.siteId),refund=project.cost*(1-project.progress/project.duration);
      site.biomass+=refund;s.stats.recovered+=refund;
      note(s,`The old remote disruption order is retired. ${Math.floor(refund)} unspent biomass returns to ${site.name}; assign actual forces in Operations.`);
    }
    s.projects=s.projects.filter(p=>p.kind!=='disrupt');
    for(const project of s.projects.filter(p=>['explore','treaty'].includes(p.kind))){
      const locations=project.kind==='explore'?byId(s.sites,project.target).neighbors:s.sites.filter(site=>site.owner===project.target).map(site=>site.id);
      const group=freeGroup(s,project.kind==='explore'?'scout':'envoy',locations);
      if(group)project.groupId=group.id;
      else project.blockedReason='Cancel and assign a local scout or envoy. Earlier remote assignments now need physically present groups.';
    }
  }
  for(const p of s.projects.filter(p=>p.kind==='build'&&p.target==='ark'&&p.fundingSiteId))if(!s.daughterPlans.records.some(r=>r.arkState==='building'&&r.arkProjectId===p.id&&r.targetId===p.siteId&&r.sourceId===p.fundingSiteId&&r.arkCapital===p.cost))fail();
  if(raw.version>=19&&raw.lifeStory?.version!==2)fail();
  restoreLifeExpansion(raw,s,raw.version<18);
  restoreExperienceExpansion(raw,s,raw.version<19);
  restoreCampaignStories(raw,s,raw.version<20);
  if(raw.planetaryTheaters)s.planetaryTheaters=structuredClone(raw.planetaryTheaters);
  restoreEvolution(raw,s,raw.version<21);if(raw.version>=32&&!raw.livingPlanet?.humanServices)fail();s.livingPlanet??={};s.livingPlanet.humanServices=restoreHumanRegionalServices(raw.version<32?undefined:raw.livingPlanet.humanServices,s);s.planetaryScale=restorePlanetaryScale(raw.planetaryScale,s,!raw.planetaryScale);restoreHunger(raw,s,raw.version<22);validateNamedHouseholdArchives(s);validateSettlementUnification(s);s.microbialOrigin=restoreMicrobialOrigin(raw.microbialOrigin,s,raw.version<22);
  if(raw.version>=25&&(!raw.livingPlanet||!raw.humanAgendas||!raw.livingEarthStory))fail();
  s.livingPlanet=restoreLivingPlanet(raw.version<25?undefined:raw.livingPlanet,s);
  s.livingEarthStory=restoreLivingEarthStory(raw.version<25?undefined:raw.livingEarthStory,s,raw.version<25);
  s.swarmRaids=raw.swarmRaids==null&&raw.version<33?createSwarmRaids():structuredClone(raw.swarmRaids);
  s.humanAgendas=restoreHumanAgendas(raw.version<25?undefined:raw.humanAgendas,s,{...campaignApi,militaryThreatBaseline:raw.version>=28?raw.earthPolitics:null});
  if(raw.version>=26&&(!raw.distributedBody||!raw.civicPowers))fail();
  s.distributedBody=restoreDistributedBody(raw.version<26?undefined:raw.distributedBody,s,{distributedBodyRestoreReason:distributedSleepReason});
  s.civicPowers=restoreCivicPowers(raw.version<26?undefined:raw.civicPowers,s);
  if(raw.version>=27&&(!raw.mindContinuity||!raw.planetaryDevelopment||!raw.livingConflict))fail();
  s.planetaryDevelopment=restorePlanetaryDevelopment(raw.version<27?undefined:raw.planetaryDevelopment,s);
  s.livingConflict=restoreLivingConflict(raw.version<27?undefined:raw.livingConflict,s,campaignApi,raw.version<27);
  s.mindContinuity=restoreMindContinuity(raw.version<27?undefined:raw.mindContinuity,s,campaignApi);
  if(raw.version>=28&&(!raw.earthPolitics||!raw.predatoryCampaign||!raw.earthPressureStory))fail();
  s.earthPolitics=restoreEarthPolitics(raw.version<28?undefined:raw.earthPolitics,s);
  s.predatoryCampaign=restorePredatoryCampaign(raw.version<28?undefined:raw.predatoryCampaign,s,raw.version<28);
  s.earthPressureStory=restoreEarthPressureStory(raw.version<28?undefined:raw.earthPressureStory,s,raw.version<28);
  if(raw.version>=29&&(!raw.coexistenceCities||!raw.coexistenceBody||!raw.coexistenceOccupation||!raw.coexistenceLives))fail();
  s.coexistenceCities=raw.version<29?createCoexistenceCities(s):restoreCoexistenceCities(raw.coexistenceCities,s);
  s.coexistenceBody=raw.version<29?createCoexistenceBody(s):restoreCoexistenceBody(raw.coexistenceBody,s);
  s.coexistenceOccupation=raw.version<29?createCoexistenceOccupation(s):restoreCoexistenceOccupation(raw.coexistenceOccupation,s);
  s.coexistenceLives=raw.version<29?createCoexistenceLives(s):restoreCoexistenceLives(raw.coexistenceLives,s);
  restoreContestedPlanet(raw,s);
  finishHumanCooperationRestore(raw,s,campaignApi);s.planetaryCivilization=restorePlanetaryCivilization(raw.planetaryCivilization,s,campaignApi);s.regionalTransport=restoreRegionalTransport(raw.regionalTransport,s,campaignApi);s.swarmRaids=restoreSwarmRaids(raw.swarmRaids,s,campaignApi,raw.version<33);validateParkedCustody(s);s.planetaryEngagement=restorePlanetaryEngagement(raw.planetaryEngagement,s,campaignApi);restoreInterlockingApproaches(raw,s,campaignApi);restoreLivingOrganismSystems(raw,s,campaignApi);validateDomainUnificationLinks(s);validatePlanetaryScaleLinks(s);
  for(const p of s.projects.filter(p=>p.marinePassageId)){const d=marineColonizationDelivery(s,p.target);if(!d||d.id!==p.marinePassageId)fail();}
  for(const t of s.sites){const extra=t.infrastructureCost-t.structures.reduce((n,x)=>n+x.cost,0),foundings=(s.hungerMarine?.passages||[]).filter(j=>j.targetId===t.id&&j.status==='used').length;if(extra < -1e-6||extra>foundings*80+1e-6||Math.abs(extra/80-Math.round(extra/80))>1e-7)fail();}
  validateFleetLinks(s,raw.version<17);validateHarvestProvenance(s);validateConfigurationFleetLinks(s);
  s.colonyFields=restoreColonyFields(raw.colonyFields,s);s.colonyDoctrines=restoreColonyDoctrines(raw.colonyDoctrines,s);s.advanceUntil=restoreAdvanceUntil(raw.advanceUntil,s);s.colonyHumanResponse=restoreColonyHumanResponse(raw.colonyHumanResponse,s);validateForceSequenceOwners(s);
  validateSiblingForceLinks(s);validateForceReservationLinks(s);validateEmergencyWithdrawalLinks(s);
  s.predatoryGrowth=restorePredatoryGrowth(raw.predatoryGrowth,s)??createPredatoryGrowth();
  if(Object.hasOwn(raw,'localHabitat'))s.localHabitat=restoreLocalHabitat(raw.localHabitat,s);else delete s.localHabitat;
  if(s.localHabitat&&Math.abs((s.localHabitat.colonyExportKg||0)-colonyFieldsHarvestedAt(s,s.localHabitat.siteId))>1e-7)fail();
  s.encounterConsumption=restoreEncounterConsumption(raw.encounterConsumption,s);if(s.localHabitat?.externalInputKg===45&&s.encounterConsumption?.version!==2)fail();s.openingGuidance=restoreOpeningGuidance(raw.openingGuidance,s);
  if(Object.hasOwn(raw,'visitorCustody'))s.visitorCustody=restoreVisitorCustody(raw.visitorCustody,{...s,firstContact:raw.firstContact});else delete s.visitorCustody;
  if(Object.hasOwn(raw,'firstContact'))s.firstContact=restoreFirstContact(raw.firstContact,s);if(s.event?.id==='visitor-custody'&&s.visitorCustody?.state!=='held')fail();
  if(Object.hasOwn(raw,'communityHunting'))s.communityHunting=restoreCommunityHunting(raw.communityHunting,s);else delete s.communityHunting;
  if(Object.hasOwn(raw,'campaignTheaters'))s.campaignTheaters=restoreCampaignTheaters(raw.campaignTheaters,s);else delete s.campaignTheaters;
  if(Object.hasOwn(raw,'predatoryFinale'))s.predatoryFinale=restorePredatoryFinale(raw.predatoryFinale,s);else {restorePredatoryFinale(undefined,s);delete s.predatoryFinale;}
  const communityLedger=restoreCommunityHuntLedger(raw.communityHuntLedger,{...s,hiddenBodies:raw.hiddenBodies});if(communityLedger)s.communityHuntLedger=communityLedger;else delete s.communityHuntLedger;
  {const hidden=restoreHiddenBodies(raw.hiddenBodies,s);if(hidden)s.hiddenBodies=hidden;else delete s.hiddenBodies;}
  validateCampaignTheaterLinks(s);
  for(const op of s.forces.operations.filter(o=>o.communityRoute)){const c=s.communityHunting?.cases.find(c=>c.id===op.communityRoute.caseId);if(!c||!c.locationKnown||c.communityId!==op.sourceId||c.bodySiteId!==op.targetId||c.sourceOwnerId!==op.actorId||c.routePath.slice().reverse().join('|')!==op.communityRoute.siteIds.join('|'))fail();}
  if(s.event?.id==='community-hunt'&&!s.communityHunting?.cases.some(c=>c.id===s.event.caseId&&c.bodySiteId===s.event.bodySiteId&&c.status==='contact'))fail();
  s.planetaryTheaters=raw.planetaryTheaters?restorePlanetaryTheaters(raw.planetaryTheaters,s):null;s.planetaryMetabolism=raw.planetaryMetabolism?restorePlanetaryMetabolism(raw.planetaryMetabolism,{...s,planetaryWar:raw.planetaryWar}):null;s.planetaryWar=raw.planetaryWar?restorePlanetaryWar(raw.planetaryWar,{...s,planetaryAwakening:raw.planetaryAwakening}):null;s.planetaryNeuralHarvest=restorePlanetaryNeuralHarvest(raw.planetaryNeuralHarvest,s);{const restored=restorePlanetaryNeuralSupport(raw.planetaryNeuralSupport,s);if(Object.hasOwn(raw,'planetaryNeuralSupport'))s.planetaryNeuralSupport=restored;else delete s.planetaryNeuralSupport;}s.planetaryCognition=restorePlanetaryCognition(raw.planetaryCognition,s);s.planetaryNuclear=s.planetaryWar?restorePlanetaryNuclear(raw.planetaryNuclear,s):null;s.planetaryInvasion=restorePlanetaryInvasion(raw.planetaryInvasion,s);if(Object.hasOwn(raw,'planetaryCustodyPolicy'))s.planetaryCustodyPolicy=restorePlanetaryCustodyPolicy(raw.planetaryCustodyPolicy,s);else delete s.planetaryCustodyPolicy;if(raw.planetarySubstrate==null&&(s.planetaryMetabolism?.exports||[]).some(r=>r.purpose==='geological-refining-body'))throw Error('Missing paid geological works owner.');if(raw.planetaryAwakening==null&&(Object.keys(s.planetaryMetabolism?.exportHistory?.awakeningFuel||{}).length||(s.planetaryMetabolism?.exports||[]).some(r=>r.purpose?.startsWith('planetary-awakening:'))||(raw.planetarySubstrate?.exports||[]).some(r=>r.purpose?.startsWith('planetary-awakening:'))))throw Error('Missing paid Earth awakening owner.');if(raw.planetaryLunar==null&&((s.planetaryMetabolism?.exports||[]).some(r=>r.purpose==='lunar-cargo')||(raw.planetarySubstrate?.exports||[]).some(r=>r.purpose==='lunar-cargo')||(s.planetaryInvasion?.expeditionTransfers||[]).length))throw Error('Missing paid lunar expedition owner.');if(Object.hasOwn(raw,'planetarySubstrate'))s.planetarySubstrate=restorePlanetarySubstrate(raw.planetarySubstrate,s);else delete s.planetarySubstrate;if(Object.hasOwn(raw,'planetaryLunar'))s.planetaryLunar=restorePlanetaryLunar(raw.planetaryLunar,s);else delete s.planetaryLunar;if(Object.hasOwn(raw,'planetaryAwakening'))s.planetaryAwakening=restorePlanetaryAwakening(raw.planetaryAwakening,s,campaignApi);else delete s.planetaryAwakening;
  s.foodVulnerability=restoreFoodVulnerability(raw.foodVulnerability,s,{foodKnowledgeReport,foodMass:(s,kind,key)=>foodConditionMass(s,kind,key,{externalFoodMass:(s,kind,key)=>regionalFoodConditionMass(s,key)})??0});
  s.planetaryRouteWindows=restorePlanetaryRouteWindows(raw.planetaryRouteWindows,s);
  // War needs the later-restored paid organ owner for hold-corridor references.
  // Recheck the identical cross-proof only after that owner has passed full validation.
  if(s.planetaryWar)validateOperationalExtensions(s.planetaryWar,s,()=>{throw Error('The planetary war record is malformed.');});
  if(!s.ending&&!s.sites.some(site=>site.owned&&hasHeart(site))&&!viableArk(s)&&!planetaryCommandSurvivor(s,campaignApi))fail();
  s.hiveMutations=restoreHiveMutations(raw.hiveMutations,s);
  if(s.ending?.kind==='planetary-devouring'){
    // Restore the ending only after all source, population, war, fleet and body
    // owners have validated. A text label or imported snapshot cannot grant it.
    if(!s.planetaryInvasion||raw.ending.at!==s.planetaryInvasion.launchedAt)fail();
    const canonical=planetaryInvasionEnding(s,campaignApi);
    const same=(actual,expected)=>{
      if(expected===null||typeof expected!=='object')return actual===expected;
      if(!actual||typeof actual!=='object'||Array.isArray(actual)!==Array.isArray(expected))return false;
      const keys=Object.keys(expected);return Object.keys(actual).length===keys.length&&keys.every(k=>Object.hasOwn(actual,k)&&same(actual[k],expected[k]));
    };
    const narrativeOnly={...raw.ending,body:raw.ending.body?.replace('former people persist as unified hive tissue and memory, without independent identity','people have lost their independent identities to the hive; surviving tissue is not the return of those people')};
    if(!same(narrativeOnly,canonical))fail();
    s.ending=canonical;
  }
  if(s.ending?.kind==='planetary-organism'){
 if(raw.ending.at!==s.elapsed)fail();const canonical=planetaryOrganismEnding(s,campaignApi);
 const same=(a,b)=>b===null||typeof b!=='object'?a===b:!!a&&typeof a==='object'&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&same(a[k],b[k]));const narrativeOnly={...raw.ending,body:raw.ending.body?.replace('The old human histories remain accounted for, not reborn as new people. Beyond this consumed world, the next prey has yet to be chosen.','The human losses recorded along that growth are not reversed by its completion. Recorded escape and survival do not become a victory chorus. Beyond this transformed world, the next prey has yet to be chosen.')};if(!same(narrativeOnly,canonical))fail();s.ending=canonical;
 }
  s.worldNews=restoreWorldNews(raw.worldNews,s);
  s.campaignMemory=restoreCampaignMemory(raw.campaignMemory,s);
  if(Object.hasOwn(raw,'startingScenario'))s.startingScenario=restoreStartingScenario(raw.startingScenario,s);else delete s.startingScenario;
  sync(s);return s;
}
