// Explicitly unearned historical access for tests of downstream behavior.
// This stages an exact local agreement, never an earned cooperation contract.
import assert from 'node:assert/strict';
import {createAccessAgreement} from '../../src/governance.js';
export function prepareScopedCivicAccess(s, actorId, siteIds) {
  assert(siteIds.length > 0);
  for (const id of siteIds) assert.equal(s.sites.find(t => t.id === id)?.owner, actorId);
  const powers = s.civicPowers;
  let agreement;
  try { delete s.civicPowers; agreement = createAccessAgreement(s, actorId); }
  finally { s.civicPowers = powers; }
  assert(agreement);
  agreement.siteIds = [...new Set(siteIds)];
  return agreement;
}
