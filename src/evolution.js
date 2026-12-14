/** Connected v0.22 systems. Existing commands retain authority over bodies, reserves and consent. */
import { createEvolutionBody, restoreEvolutionBody, evolutionBodyAction, evolutionBodyTick, evolutionBodyView, evolutionBodyHistory } from './evolution-body.js';
import { createEvolutionRegions, restoreEvolutionRegions, evolutionRegionsAction, evolutionRegionsTick, evolutionRegionsView, evolutionRegionsHistory } from './evolution-regions.js';
import { createEvolutionExpeditions, restoreEvolutionExpeditions, evolutionExpeditionsAction, evolutionExpeditionsTick, evolutionExpeditionsView, evolutionExpeditionsHistory } from './evolution-expeditions.js';
import { createEvolutionSociety, restoreEvolutionSociety, evolutionSocietyAction, evolutionSocietyTick, evolutionSocietyView, evolutionSocietyHistory } from './evolution-society.js';
import { createEvolutionMother, restoreEvolutionMother, evolutionMotherAction, evolutionMotherTick, evolutionMotherView, evolutionMotherHistory } from './evolution-mother.js';
import { createEvolutionAftermath, restoreEvolutionAftermath, evolutionAftermathAction, evolutionAftermathTick, evolutionAftermathView, evolutionAftermathHistory } from './evolution-aftermath.js';
import { createEvolutionConflicts, restoreEvolutionConflicts, evolutionConflictsAction, evolutionConflictsTick, evolutionConflictsView, evolutionConflictsHistory } from './evolution-conflicts.js';

const systems = [
  ['evolutionBody', 'life-evolve-body-', createEvolutionBody, restoreEvolutionBody, evolutionBodyAction, evolutionBodyTick, evolutionBodyView, evolutionBodyHistory],
  ['evolutionRegions', 'life-evolve-region-', createEvolutionRegions, restoreEvolutionRegions, evolutionRegionsAction, evolutionRegionsTick, evolutionRegionsView, evolutionRegionsHistory],
  ['evolutionExpeditions', 'life-expedition-', createEvolutionExpeditions, restoreEvolutionExpeditions, evolutionExpeditionsAction, evolutionExpeditionsTick, evolutionExpeditionsView, evolutionExpeditionsHistory],
  ['evolutionSociety', 'life-society-', createEvolutionSociety, restoreEvolutionSociety, evolutionSocietyAction, evolutionSocietyTick, evolutionSocietyView, evolutionSocietyHistory],
  ['evolutionMother', 'life-mother-presence-', createEvolutionMother, restoreEvolutionMother, evolutionMotherAction, evolutionMotherTick, evolutionMotherView, evolutionMotherHistory],
  ['evolutionAftermath', 'life-aftermath-', createEvolutionAftermath, restoreEvolutionAftermath, evolutionAftermathAction, evolutionAftermathTick, evolutionAftermathView, evolutionAftermathHistory],
  ['evolutionConflicts', 'life-conflict-', createEvolutionConflicts, restoreEvolutionConflicts, evolutionConflictsAction, evolutionConflictsTick, evolutionConflictsView, evolutionConflictsHistory],
];
export function createEvolution(s) {
  for (const [key,, create] of systems) s[key] = create(s);
}
export function restoreEvolution(raw, s, legacy = false) {
  for (const [key,,, restore] of systems) s[key] = restore(raw[key], s, legacy, key === 'evolutionSociety' ? raw.hungerMinds : undefined, key === 'evolutionSociety' ? {deferCrossOwnerValidation:true} : undefined);
}
export function evolutionView(s, api, forecast) {
  return Object.fromEntries(systems.map(([key,,,,,, view]) => [key, view(s, api, forecast)]));
}
export function evolutionAction(s, action, payload, api) {
  const system = systems.find(([, prefix]) => action.startsWith(prefix));
  return system ? system[4](s, action, payload, api) || {ok:false, message:'This opportunity is not available.'} : null;
}
export function evolutionTick(s, forecast, dt, api) {
  for (const [key,,,,, tick] of systems) if (key !== 'evolutionAftermath') tick(s, forecast, dt, api);
}
export function evolutionHistory(s) {
  return systems.filter(([key])=>key!=='evolutionAftermath').flatMap(([key, , , , , , , history]) => history(s).map(row => typeof row === 'string' ? row : row.text || (key==='evolutionBody'?`${row.name} at ${row.siteName}: ${row.kind} ${row.status}; ${row.paid} biomass committed${row.refund?`, ${row.refund} returned`:''}.`:null)).filter(Boolean));
}
