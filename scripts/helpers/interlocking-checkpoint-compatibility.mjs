import {createPredatoryGrowth} from '../../src/predatory-growth.js';
import {restoreOpeningGuidance} from '../../src/opening-guidance.js';
import {createSwarmRaids} from '../../src/swarm-raids.js';
import {createLivingBodyNetwork} from '../../src/living-body-network.js';
import {createFeedingFronts} from '../../src/feeding-fronts.js';
import {createOrganismPaths} from '../../src/organism-paths.js';
import {createPlanetaryResponseNetwork} from '../../src/planetary-response-network.js';
import {createDomainUnification} from '../../src/domain-unification.js';
import assert from 'node:assert/strict';
import {createMigrationCampaign} from '../../src/migration-campaign.js';
import {createCooperationProgrammes} from '../../src/cooperation-programmes.js';
import {createDominionCampaigns} from '../../src/dominion-campaigns.js';
import {createHungerUnification} from '../../src/hunger-unification.js';
export const INTERLOCKING_NEUTRAL_OWNERS=Object.freeze({domainUnification:createDomainUnification,migrationCampaign:createMigrationCampaign,cooperationProgrammes:createCooperationProgrammes,dominionCampaigns:createDominionCampaigns,hungerUnification:createHungerUnification});
export const LIVING_ORGANISM_NEUTRAL_OWNERS=Object.freeze({livingBodyNetwork:createLivingBodyNetwork,feedingFronts:createFeedingFronts,organismPaths:createOrganismPaths,planetaryResponseNetwork:createPlanetaryResponseNetwork});
export const PREDATORY_NEUTRAL_OWNERS=Object.freeze({predatoryGrowth:createPredatoryGrowth});
export const OPENING_NEUTRAL_OWNERS=Object.freeze({encounterConsumption:()=>null,openingGuidance:s=>restoreOpeningGuidance(undefined,s)});
/** Explicit additive compatibility only. Existing fields, including present
 * malformed owners, never become eligible for normalization. */
export function validateInterlockingCheckpointCompatibility(original,restored) {
 const expected=structuredClone(original),added=[];
 if(original.microbialOrigin?.version===1 && restored.microbialOrigin?.version===2 && !Object.hasOwn(original.microbialOrigin,'economy')){
  const migrated={...structuredClone(original.microbialOrigin),version:2,economy:{allocation:'reserve',access:'sheltered',grandfathered:true,sensedSeconds:original.microbialOrigin.surveyed?8:0,pocketUsedKg:0}};
  assert.deepEqual(restored.microbialOrigin,migrated,'Legacy microbial migration must preserve every earned field and add only grandfathered economy defaults');
  expected.microbialOrigin=migrated;added.push('microbial-origin-1-to-2');
 }

 if([3,4].includes(original.hungerDomains?.version)&&restored.hungerDomains?.version===5){
  const migrated=structuredClone(original.hungerDomains);migrated.version=5;migrated.stockProfile='compressed-v040';migrated.transports=[];
  for(const job of migrated.jobs){if(original.hungerDomains.version===3)job.balanceProfile='legacy';job.seedRefunded=0;job.fuelRefunded=0;}
  assert.deepEqual(restored.hungerDomains,migrated,'Existing continental stock and paid terms must not be refilled by the new wet-organic profile');
  expected.hungerDomains=migrated;added.push('hunger-domains-to-5-preserved-stock');
 }

 if(original.version===32&&[33,34,35].includes(restored.version)){expected.version=restored.version;if(!Object.hasOwn(original,'swarmRaids')){const neutral=createSwarmRaids();assert.deepEqual(restored.swarmRaids,neutral,'Legacy custody must be strictly empty, never inferred from historic losses');expected.swarmRaids=neutral;added.push('swarmRaids');}added.push(`save-schema-32-to-${restored.version}`);}
 if([33,34].includes(original.version)&&[34,35].includes(restored.version)&&restored.version>original.version){expected.version=restored.version;added.push(`save-schema-${original.version}-to-${restored.version}`);}
 for(const [key,create] of Object.entries({...INTERLOCKING_NEUTRAL_OWNERS,...LIVING_ORGANISM_NEUTRAL_OWNERS,...OPENING_NEUTRAL_OWNERS,...(restored.version>=35?PREDATORY_NEUTRAL_OWNERS:{})})) {
  if(Object.hasOwn(original,key))continue;
  const neutral=create(restored);
  assert.deepEqual(restored[key],neutral,`Absent ${key} did not restore to its strictly neutral native default`);
  expected[key]=neutral;added.push(key);
 }
 assert.deepEqual(restored,expected,'Checkpoint differs beyond the explicitly supported neutral interlocking owners');
 return added;
}
