// Independent expected defaults for authentic pre-policy checkpoint assertions.
// Compare every old field unchanged; these migrations authorize no new spending.
import assert from 'node:assert/strict';
export function expectedLivingPlanetV2(raw) {
  assert([1, 2].includes(raw.version));
  const expected = structuredClone(raw);
  if (raw.version === 1) {
    expected.version = 2;
    for (const settlement of Object.values(expected.settlements)) Object.assign(settlement,
      {rationPolicy: 'need', rationOwnerId: null, standingPlan: null});
  }
  return expected;
}
export function expectedCivicPowersV2(raw) {
  assert([1, 2].includes(raw.version));
  const expected = structuredClone(raw);
  if (raw.version === 1) {
    expected.version = 2;
    expected.emergencies = [];
    expected.decisions = expected.decisions.map(d => ({...d, emergencyId: null}));
  }
  return expected;
}
export function expectedEarthObserversV4(raw) {
  assert([3, 4].includes(raw.version));
  const expected = structuredClone(raw);
  if (raw.version === 3) {
    expected.version = 4;
    expected.people = expected.people.map(person => ({...person, cohort: null}));
  }
  return expected;
}
