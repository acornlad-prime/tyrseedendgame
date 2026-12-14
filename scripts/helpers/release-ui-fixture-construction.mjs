// Explicit prerequisite construction only. Never called by the normal UI gate.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {prepareHumanCooperationBrowserFixtures,expectedHumanCooperationOutcome} from './human-cooperation-browser-fixtures.mjs';
import {prepareLivingEarthBrowserFixtures} from './living-earth-browser-fixtures.mjs';
import {prepareContestedBrowserFixtures,verifyContestedBrowserFixtures,expectedContestedOutcome} from './contested-browser-fixtures.mjs';
import {prepareCoexistenceBrowserFixtures,verifyCoexistenceBrowserFixtures,expectedCoexistenceOutcome} from './coexistence-browser-fixtures.mjs';
import {prepareEarthPressureBrowserFixtures,verifyEarthPressureBrowserFixtures,expectedEarthPressureOutcome} from './earth-pressure-browser-fixtures.mjs';
import {prepareNativeBrowserFixtures,verifyNativeBrowserFixtures} from './native-browser-fixtures.mjs';
import {prepareResidentRepairFixtures,prepareBulkRepairFixture,expectedRepairAction,repairSupport} from './v031-repair-browser-fixtures.mjs';
import {prepareStellarConsentBrowserFixtures,expectedStellarAction,assertRestrictedStellar,assertStellarTitle,stellarSite,STELLAR_CONSENT_BROWSER_SCENARIO} from './stellar-consent-browser-fixtures.mjs';
import {preparePlanetaryBrowserFixtures,expectedPlanetaryAction} from './planetary-browser-fixtures.mjs';
import {preparePlanetaryMatureBrowserFixtures} from './planetary-mature-browser-fixtures.mjs';
import {preparePlanetaryMigrationBrowserStages} from './planetary-migration-browser-stages.mjs';
import {HUNGER_SAVE_VERSION,HUNGER_BROWSER_SCENARIOS,prepareHungerBrowserFixtures,verifyHungerBrowserFixtures,verifyHungerOutcome,readPublishedV22,verifyPublishedV22Migration,readEarnedStellarOpening,readEarnedStellarSource} from './hunger-browser-fixtures.mjs';
export const HUMAN_COOPERATION_BROWSER_SCENARIOS=Object.freeze([
  'Prepared native cooperation: visible paid safeguard, exact dual debit and native export/reload',
  'Prepared native sea dispatch: actual in-transit manifest, zero completed arrivals and exact export/reload',
  'Prepared native sea arrival: actual arrived passengers, retained civic authority and exact export/reload',
]);
export const REPAIR_BROWSER_SCENARIOS=Object.freeze([
  'Prepared repair: exact bulk civic shortfall and total, single real payment and repeat/reload protection',
  'Prepared repair: paid landing preserves people without inventing habitat; exact reload',
  'Prepared repair: paid canopy construction, completed capacity, real supply shortage and paid unloading remedy',
]);
export const PLANETARY_BROWSER_SCENARIOS=Object.freeze([
  'Prepared planetary: six Earth layers and keyboard region selection, actual paid seed and exact reload',
  'Prepared planetary: public growth order changes only the target, not unpaid area or population',
  'Prepared planetary: mature import-dependent hundred-million-person region and actual artery closure',
  'Prepared planetary: actual starved network and paid timed rescue dispatch, not free recovery',
  'Prepared planetary: native recovered services and saved public network controls',
  'Prepared planetary: paid million-person public migration goal dispatch',
  'Prepared planetary: actual million-person manifest and public cancellation without erasing passengers',
  'Prepared planetary: actual million-person arrival, housing and retained population accounts',
]);
export const BROWSER_SCENARIOS=[...HUNGER_BROWSER_SCENARIOS.slice(0,-1),...HUMAN_COOPERATION_BROWSER_SCENARIOS,...REPAIR_BROWSER_SCENARIOS,...PLANETARY_BROWSER_SCENARIOS,STELLAR_CONSENT_BROWSER_SCENARIO,HUNGER_BROWSER_SCENARIOS.at(-1)];

export async function cachedConstructionStage(label,work,{directory,resume=false}={}){
 const filename=directory&&join(directory,label.replace(/[^a-z0-9]+/gi,'-')+'.json');
 const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
 if(resume&&filename&&existsSync(filename)){
  const saved=JSON.parse(readFileSync(filename,'utf8'));assert.equal(saved.sha256,digest(saved.result),`${label}: corrupt construction checkpoint`);
  console.log(`Reusing completed ${label}; no native reconstruction.`);return saved.result;
 }
 console.log(`Preparing ${label}…`);const start=performance.now();const result=await work();
 // Checkpoint each completed stage, even when a later stage exceeds its outer timeout.
 if(filename){mkdirSync(directory,{recursive:true});writeFileSync(filename,JSON.stringify({sha256:digest(result),result}));}
 console.log(`Prepared ${label} in ${((performance.now()-start)/1000).toFixed(2)}s.`);return result;
}
export async function constructReleaseUiFixtures(release,options={}){
 const prepareTimed=(label,work)=>cachedConstructionStage(label,work,options);
  const base=await prepareTimed('base actions',()=>prepareHungerBrowserFixtures());
  const native=await prepareTimed('native local actions',()=>prepareNativeBrowserFixtures(base));
  const pressure=await prepareTimed('Earth pressure',()=>prepareEarthPressureBrowserFixtures());
  const coexistence=await prepareTimed('coexistence',()=>prepareCoexistenceBrowserFixtures());
  const contested=await prepareTimed('contested systems',()=>prepareContestedBrowserFixtures());
  const living=await prepareTimed('living Earth',()=>prepareLivingEarthBrowserFixtures());
  const repairs=await prepareTimed('prepared v0.31 repair acceptance',()=>({...prepareResidentRepairFixtures(),repairBulk:prepareBulkRepairFixture()}));
  const stellarConsent=await prepareTimed('prepared stellar civic consent',()=>prepareStellarConsentBrowserFixtures());
  const planetary=await prepareTimed('prepared planetary public controls',()=>({...preparePlanetaryBrowserFixtures(),...preparePlanetaryMatureBrowserFixtures(),...preparePlanetaryMigrationBrowserStages()}));
  const cooperation=await prepareTimed('prepared native human cooperation',()=>prepareHumanCooperationBrowserFixtures());
  // The helper prepares geography/resources, then earns the threat, paid refuge,
  // signed admission and transport receipts through native commands and time.
  // These bounded interface inputs are not full-campaign/playthrough evidence.
  const humanCooperation={passed:true,preparedFixtures:true,browserChecksRun:false,fullCampaign:false,scenarios:HUMAN_COOPERATION_BROWSER_SCENARIOS,checkpoints:Object.fromEntries(Object.entries(cooperation).map(([id,f])=>[id,{sha256:f.checkpointSha256,sourceProof:f.sourceProof}]))};
  const fixtures={...planetary,...stellarConsent,...repairs,...base,...native,...living,...pressure,...coexistence,...contested,cooperationSafeguard:cooperation.safeguard,cooperationSeaInTransit:cooperation.seaInTransit,cooperationSeaArrived:cooperation.seaArrived};
  const preflight={planetary:{preparedFixtures:true,browserChecksRun:false,fullCampaign:false,scenarios:PLANETARY_BROWSER_SCENARIOS},stellarConsent:{preparedFixtures:true,browserChecksRun:false,fullCampaign:false,scenario:STELLAR_CONSENT_BROWSER_SCENARIO,stages:Object.keys(stellarConsent)},repairAcceptance:{preparedFixtures:true,browserChecksRun:false,fullCampaign:false,scenarios:REPAIR_BROWSER_SCENARIOS},...verifyHungerBrowserFixtures(base),release,scenarios:BROWSER_SCENARIOS,humanCooperation,native:verifyNativeBrowserFixtures(native),earthPressure:verifyEarthPressureBrowserFixtures(pressure),coexistence:verifyCoexistenceBrowserFixtures(coexistence),contested:verifyContestedBrowserFixtures(contested)};

  return {fixtures,preflight,groups:Object.fromEntries(Object.entries({base,native,pressure,coexistence,contested}).map(([k,v])=>[k,Object.keys(v)]))};
}
