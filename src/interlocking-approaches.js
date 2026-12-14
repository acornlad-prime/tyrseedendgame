import * as domain from './domain-unification.js';
import {hungerUnificationEndingText} from './hunger-unification.js';
/** Campaign composition only. Population, work, money and material stay with
 * their native owners; no parallel campaign economy is introduced here. */
import * as migration from './migration-campaign.js';
import * as cooperation from './cooperation-programmes.js';
import * as dominion from './dominion-campaigns.js';
const systems = [
 ['domainUnification',domain.createDomainUnification,domain.restoreDomainUnification,domain.domainUnificationAction,(s,f,dt,api)=>domain.domainUnificationTick(s,dt,api),domain.domainUnificationView,'domain-unification-'],
 ['migrationCampaign', migration.createMigrationCampaign, migration.restoreMigrationCampaign, migration.migrationCampaignAction, null, migration.migrationCampaignView, 'migration-'],
 ['cooperationProgrammes', cooperation.createCooperationProgrammes, cooperation.restoreCooperationProgrammes, cooperation.cooperationProgrammesAction, cooperation.cooperationProgrammesTick, cooperation.cooperationProgrammesView, 'cooperation-'],
 ['dominionCampaigns', dominion.createDominionCampaigns, dominion.restoreDominionCampaigns, dominion.dominionCampaignsAction, dominion.dominionCampaignsTick, dominion.dominionCampaignsView, 'jurisdiction-'],
];
export function createInterlockingApproaches(s) { for (const [key,create] of systems) s[key]=create(s); }
export function prepareInterlockingApproachesRestore(s) { for (const [key] of systems) delete s[key]; delete s.hungerUnification; }
export function restoreInterlockingApproaches(raw,s,api) { for (const [key,,restore] of systems) s[key]=restore(raw[key],s,api); }
export function interlockingApproachesAction(s,action,p,api) { const owner=systems.find(x=>action.startsWith(x[6])); return owner?owner[3](s,action,p,api):null; }
export function interlockingApproachesTick(s,f,dt,api) { for (const [,,,,tick] of systems) tick?.(s,f,dt,api); }
export function interlockingApproachesView(s,api,f) { return Object.fromEntries(systems.map(([key,,,,,view])=>[key,view(s,api,f)])); }
export function interlockingApproachesGuard(s,action,p,api) { return migration.migrationCampaignGuard(s,action,p,api)||cooperation.cooperationNativeActionReason(s,action,p)||''; }
export function interlockingApproachesEndingText(s,api,f) {
 // An ending may be frozen outside the view phase. Obtain one native forecast
 // only here, never during campaign ticks; all ending owners share that read.
 f=f||((s.migrationCampaign?.waves?.length||s.dominionCampaigns?.campaigns?.length)?api.forecast?.(s):null)||{};
 const endingApi={...api,forecast:()=>f};
 const migrationText=migration.migrationCampaignEndingText(s,endingApi);
 const cooperationText=cooperation.cooperationProgrammesEndingText?.(s,api,f);
 const dominionAccount=dominion.dominionCampaignsEndingAccount(s,f,api);
  const dominionText=typeof dominionAccount==='string'?dominionAccount:[dominionAccount?.summary,...(dominionAccount?.jurisdictions||[]).map(j=>`${j.name}: ${j.outcome}. ${j.suppliedSites} of ${j.representedSites} represented places supplied. ${j.reason||''} ${(j.sites||[]).map(t=>t.known?`${t.name}: ${t.reason||'current administration recorded'}${t.quota?.arrears?`; ${t.quota.arrears} biomass quota arrears`:''}.`:`${t.name}: current conditions unreceived.`).join(' ')}`)].filter(Boolean).join(' ');
 return [...domain.domainUnificationEndingText(s,api),...hungerUnificationEndingText(s),migrationText,cooperationText,dominionText].filter(Boolean).join('\n\n');
}
