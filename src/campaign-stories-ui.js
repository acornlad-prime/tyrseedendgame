import { evolutionRegionsPanel } from './evolution-regions-ui.js';
import { evolutionSocietyPanel } from './evolution-society-ui.js';
import { evolutionConflictsPanel } from './evolution-conflicts-ui.js';
import { availableCampaignIds } from './progressive-ui.js';
import { campaignLegacyPanel } from './campaign-legacy-ui.js';
import { campaignRivalsPanel } from './campaign-rivals-ui.js';
import { campaignFrontiersPanel } from './campaign-frontiers-ui.js';
import { campaignResidentsPanel } from './campaign-residents-ui.js';
import { campaignCrisesPanel } from './campaign-crises-ui.js';

export const CAMPAIGN_SECTIONS = [
  ['crises', 'Unfinished situations', campaignCrisesPanel],
  ['legacy', 'Generations', campaignLegacyPanel],
  ['rivals', 'Other lives', campaignRivalsPanel],
  ['frontiers', 'Places to inhabit', campaignFrontiersPanel],
  ['residents', 'Those who live here', campaignResidentsPanel],
];
const safe = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function availableCampaignSections(s, view) {
  const ids = availableCampaignIds(s, view);
  return CAMPAIGN_SECTIONS.filter(([id]) => ids.includes(id));
}
function connectedSection(id,s,v,h){
  if(id==='frontiers')return evolutionRegionsPanel(s,v,h);
  if(id==='residents')return evolutionSocietyPanel(s,v,h,'residents');
  if(id==='legacy')return evolutionSocietyPanel(s,v,h,'descendants');
  if(id==='crises')return evolutionConflictsPanel(s,v,h);
  return '';
}
export function campaignStoriesPanel(s, view, helpers = {}, section = 'crises') {
  const e = helpers.escape || safe;
  const sections = availableCampaignSections(s, view);
  if (!sections.length) return '';
  const selected = sections.find(([id]) => id === section) || sections[0];
  const originalIds=availableCampaignIds(s,{...view,evolutionRegions:null,evolutionSociety:null,evolutionConflicts:null});
  return `<section class="campaign-stories panel" aria-label="Lives and places" data-key="campaign-stories"><div class="panel-head"><h2>Lives and places</h2></div><p>Follow a situation, visit another mind, or listen to the people making a home beside you.</p>${sections.length > 1 ? `<div class="campaign-section-nav" aria-label="Choose lives and places section">${sections.map(([id,label]) => `<button class="small-button secondary" data-ui="campaign-section" data-id="${id}" aria-pressed="${id === selected[0]}" aria-controls="campaign-section-content">${e(label)}</button>`).join('')}</div>` : ''}<div id="campaign-section-content" data-key="campaign-section-content" role="region" aria-label="${e(selected[1])}">${originalIds.includes(selected[0])?selected[2](s, selected[0]==='residents'?{...view,campaignResidents:{...view.campaignResidents,available:true}}:view, helpers):''}${connectedSection(selected[0],s,view,helpers)}</div></section>`;
}
