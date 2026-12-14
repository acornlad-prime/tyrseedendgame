/** Human institutions have interests, finite accounts and separate knowledge. */
export const HUMAN_AGENDA_ACTORS = Object.freeze({
  directorate: Object.freeze({ name: 'Civil-protection directorate', interest: 'Defend routes and refuges where people can still refuse your demands.', restraintSeconds: 360, preferredPlan: 'protect', alternative: 'protected_refuge', groups: 2, support: 70, withdrawAt: .6 }),
  cities: Object.freeze({ name: 'Municipal assemblies', interest: 'Keep residents supplied without depending on you, and keep a route open if they need to leave.', restraintSeconds: 240, preferredPlan: 'evacuate', alternative: 'civic_utilities', groups: 1, support: 50, withdrawAt: .75 }),
  combine: Object.freeze({ name: 'Industrial councils', interest: 'Keep workers producing and freight moving without placing either at one organism’s mercy.', restraintSeconds: 240, preferredPlan: 'alternative', alternative: 'alternative_factory', groups: 2, support: 60, withdrawAt: .5 }),
  renewal: Object.freeze({ name: 'Habitat custodians', interest: 'Protect the native ground and independent communities your appetite could turn into material.', restraintSeconds: 300, preferredPlan: 'inspect', alternative: 'independent_habitat', groups: 1, support: 40, withdrawAt: .8 }),
});
export const HUMAN_AGENDA_RULES = Object.freeze({ evidenceLimit: 4096, contractLimit: 128, planLimit: 256, historyLimit: 160, decisionInterval: 30, contractCost: 45, firstInspectionCost: 18, inspectionRate: .04, supportLimit: 60, evidenceLifetime: 180, atrocityRestitutionSeconds: 600, coercionRestitutionSeconds: 300 });
export const HUMAN_AGENDA_PLANS = Object.freeze({
  inspect: Object.freeze({ name: 'Independent inspection', cost: 18, duration: 60, description: 'Local inspectors record the threat they can witness and date their findings. Their payment buys no view of distant anatomy or hidden reserves.' }),
  alternative: Object.freeze({ name: 'Independent service alternative', cost: 24, duration: 60, description: 'Pay for the plan. The civic institution must then use its remaining treasury to buy the independent asset at its usual price.' }),
  evacuate: Object.freeze({ name: 'A funded civilian route', cost: 90, duration: 120, description: 'Fund one reciprocal route to a neighbor for residents available to travel. The convoy stops if the destination becomes dangerous or closes.' }),
  protect: Object.freeze({ name: 'Protective coordination', cost: 30, duration: 60, description: 'Fund local protection planning. Forces already paid for still require supplies, a valid route and authority to follow the order.' }),
  reclaim: Object.freeze({ name: 'Reclaim the known holding', cost: 40, duration: 90, description: 'Plan a campaign to recover the institution’s observed lost home. Forces must be funded separately; unknown places are not authorized targets.' }),
});
export const HUMAN_EVIDENCE_VOICES = Object.freeze({
  'military-threat': 'Hostile formations with paid support are approaching the observed place. Preparations are warranted, but no death has been established by this report.',
  devouring: 'This receipt names people who were eaten. Later public works will enter the account beside their deaths, without cancelling them.',
  death: 'People lived here before this dated loss. Keep their names when describing the living surface that came afterward.',
  custody: 'These people remain alive in compulsory custody. They need continued support and have not chosen their confinement.',
  conversion: 'The receipt covers this living conversion only. Later labor, custody and other people’s choices require their own consent.',
  displacement: 'The movement record names the home these people left. They arrived alive; the costs of leaving remain in their account.',
  release: 'The people held by force have been released from compulsory custody. Keep the earlier coercion in their history.',
  ecological: 'Surveyed native ground was consumed or replaced. Compensation may address the loss, but cannot bring that community back.',
});
