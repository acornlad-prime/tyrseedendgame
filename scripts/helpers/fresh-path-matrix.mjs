import { HUNGER_PAIRINGS } from '../../src/hunger-sovereignty-content.js';

// One independent createGame life for every authored feeding/government pair.
// Endings are coverage allocations, not claims of compatibility or reachability.
const allocations = {
  'cultivation-unified': ['separate', 'protect'],
  'cultivation-dominion': ['resist', 'guarantee'],
  'cultivation-partnership': ['bargain', 'guarantee'],
  'cultivation-commonwealth': ['resist', 'protect'],
  'parasitism-unified': ['join', 'terms-15'],
  'parasitism-dominion': ['join', 'quota-20'],
  'parasitism-partnership': ['bargain', 'terms-35'],
  'parasitism-commonwealth': ['separate', 'support'],
  'migratory-unified': ['separate', 'voyage'],
  'migratory-dominion': ['resist', 'return-body'],
  'migratory-partnership': ['separate', 'voyage'],
  'migratory-commonwealth': ['separate', 'return-body'],
  'conversion-unified': ['replace', 'ground'],
  'conversion-dominion': ['replace', 'forced'],
  'conversion-partnership': ['bargain', 'petition'],
  'conversion-commonwealth': ['separate', 'ground'],
};
export const FRESH_PATH_MATRIX = Object.freeze(Object.values(HUNGER_PAIRINGS).map(pair => Object.freeze({
  id: pair.id, name: pair.name, strategy: pair.strategy, government: pair.government,
  origin: 'hollow', microbialRoute: 'marine', regionalResolution: pair.government === 'dominion' ? 'dominion' : pair.strategy === 'migratory' ? 'exodus' : 'partnership',
  configuration: pair.government === 'unified' ? 'host' : pair.government,
  ending: allocations[pair.id][0], journeyChoice: allocations[pair.id][1],
  stances: Object.freeze(pair.choices.map(choice => choice.id)),
})));
export function pathRow(id) {
  const row = FRESH_PATH_MATRIX.find(row => row.id === id);
  if (!row) throw new Error(`Unknown fresh path: ${id}`);
  return row;
}
export function assessPath(row, state, evidence = {}) {
  const journeys = (state.hungerPaths?.journeys || []).filter(j => j.pairId === row.id && j.receipt && Number.isFinite(j.fulfilledAt));
  const paidStances = row.stances.filter(choice => (evidence.stances || []).some(r => r.pairId === row.id && r.choice === choice && r.paid >= 25 && r.observedSeconds > 0));
  const resolution = state.experienceFinales?.resolution;
  const endingEarned = state.ending?.kind === 'inheritance' && state.late?.outcome?.resolution === row.ending;
  const stagedEnding = resolution?.kind === row.ending && resolution.status === 'completed' && resolution.pendingEnding === null;
  const configuration = state.late?.outcome?.configurations?.includes(row.configuration) === true;
  const policy = state.hungerSovereignty?.strategy === row.strategy && state.hungerSovereignty?.government === row.government;
  const missing = [];
  if (!journeys.length) missing.push('No earned native-receipt journey for this pair.');
  if (paidStances.length !== row.stances.length) missing.push('Both paid stances have not been observed through elapsed simulation time.');
  if (!policy) missing.push('The target feeding and governance pair is not current.');
  if (!configuration) missing.push(`The sealed ending does not record qualified ${row.configuration}.`);
  if (!endingEarned) missing.push(`The allocated ${row.ending} inheritance is not terminal.`);
  if (!stagedEnding) missing.push('The additional playable resolution is not completed and sealed.');
  return { complete: missing.length === 0, missing, journeyIds: journeys.map(j => j.id), paidStances, endingEarned, stagedEnding, configuration, policy };
}
export function matrixCoverage(reports) {
  const rows = FRESH_PATH_MATRIX.map(row => {
    const report = reports.find(r => r.rowId === row.id);
    return { id: row.id, status: report?.assessment?.complete === true && report?.provenance?.kind === 'independent-fresh-createGame' ? 'completed' : report?.status === 'completed' ? 'incomplete' : report?.status || 'pending', missing: report?.assessment?.missing || ['No fresh run report.'] };
  });
  return { expected: rows.length, completed: rows.filter(r => r.status === 'completed').length, rows };
}
