/** Human institutions coordinate existing people and accounts. These limits are
 * bounded commitments, never an additional treasury or a response to body size. */
export const HUMAN_COALITION_RULES = Object.freeze({
  version: 1, decisionInterval: 30, evidenceLimit: 4096, coalitionLimit: 128,
  admissionLimit: 128, contributionLimit: 1024, historyLimit: 96,
  informationCost: 8, treasuryFloor: 35, quietSeconds: 360,
  admissionQuota: 3200000, admissionFee: .0001,
  alarmCommitment: 8, refugeCommitment: 200, mutualCommitment: 320, existentialCommitment: 480,
});
export const HUMAN_COALITION_STAGES = Object.freeze({
  alarm: 'Shared warning', refuge: 'Refuge cooperation', 'mutual-aid': 'Regional mutual aid', existential: 'Joint survival campaign',
});
export const HUMAN_COALITION_REFUGES = Object.freeze({ protected_refuge: 100000, civic_utilities: 75000, independent_habitat: 100000 });
