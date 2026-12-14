/** Connected v0.21 lives. Material authority stays with ordinary simulation commands. */
import { createCampaignLegacy, restoreCampaignLegacy, campaignLegacyAction, campaignLegacyTick, campaignLegacyView, campaignLegacyHistory } from './campaign-legacy.js';
import { createCampaignRivals, restoreCampaignRivals, campaignRivalsAction, campaignRivalsView, campaignRivalsHistory } from './campaign-rivals.js';
import { createCampaignFrontiers, restoreCampaignFrontiers, campaignFrontiersAction, campaignFrontiersTick, campaignFrontiersView, campaignFrontiersHistory } from './campaign-frontiers.js';
import { createCampaignResidents, restoreCampaignResidents, campaignResidentsAction, campaignResidentsTick, campaignResidentsView, campaignResidentsHistory } from './campaign-residents.js';
import { createCampaignCrises, restoreCampaignCrises, campaignCrisesAction, campaignCrisesTick, campaignCrisesView, campaignCrisesHistory } from './campaign-crises.js';

const systems = [
  ['campaignLegacy', 'life-legacy-', createCampaignLegacy, restoreCampaignLegacy, campaignLegacyAction, campaignLegacyView, campaignLegacyHistory],
  ['campaignRivals', 'life-rivals-', createCampaignRivals, restoreCampaignRivals, campaignRivalsAction, campaignRivalsView, campaignRivalsHistory],
  ['campaignFrontiers', 'life-frontier-', createCampaignFrontiers, restoreCampaignFrontiers, campaignFrontiersAction, campaignFrontiersView, campaignFrontiersHistory],
  ['campaignResidents', 'life-resident-', createCampaignResidents, restoreCampaignResidents, campaignResidentsAction, campaignResidentsView, campaignResidentsHistory],
  ['campaignCrises', 'life-crisis-', createCampaignCrises, restoreCampaignCrises, campaignCrisesAction, campaignCrisesView, campaignCrisesHistory],
];
export function createCampaignStories(s) {
  for (const [key,, create] of systems) s[key] = create(s);
}
export function restoreCampaignStories(raw, s, legacy = false) {
  for (const [key,,, restore] of systems) s[key] = restore(raw[key], s, legacy);
}
export function campaignStoriesView(s, api, forecast) {
  return Object.fromEntries(systems.map(([key,,,,, view]) => [key, view(s, api, forecast)]));
}
export function campaignStoriesAction(s, action, payload, api) {
  const system = systems.find(([, prefix]) => action.startsWith(prefix));
  return system ? system[4](s, action, payload, api) || {ok:false, message:'This opportunity is not available.'} : null;
}
export function campaignStoriesTick(s, forecast, dt, api) {
  // Rival agenda review runs before the existing actor planners in the root engine.
  campaignFrontiersTick(s, forecast, dt, api);
  campaignResidentsTick(s, forecast, dt, api);
  campaignLegacyTick(s, forecast, dt, api);
  campaignCrisesTick(s, forecast, dt, api);
}
export function campaignStoriesHistory(s) {
  return Object.fromEntries(systems.map(([key,,,,,, history]) => [key, history(s)]));
}
