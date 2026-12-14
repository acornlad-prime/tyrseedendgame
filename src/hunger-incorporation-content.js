/** Fictional alien game balance, never a biological mass conversion model. */
export const INCORPORATION_TERMS = Object.freeze({
  maximum: 10, limit: 256, consentLifetime: 300, grace: 60,
  upkeepPerPerson: .01, servicePerPerson: .2, spacePerPerson: 1,
  petition: { cost: 20, duration: 30, energy: 1, attention: 1 },
  incorporate: { cost: 100, duration: 90, energy: 3, attention: 2 },
  feed: { cost: 60, duration: 90, energy: 4, attention: 2 },
  coordinate: { cost: 24, duration: 30, energy: 2, attention: 1 },
  evacuate: { cost: 80, duration: 40, energy: 2, attention: 1 },
  yieldPerPerson: 25, feedMaximum: 1000, peoplePerProcessingUnit: 100,
});
export const INCORPORATION_RULES = "Incorporated civilians remain alive in the local census. Their support must be paid, and incorporation assigns them neither labor nor military service automatically. Each civic decision applies to one bounded cohort. Forced custody and destructive feeding are coercive acts. After actual processing, feeding yields 25 fictional game biomass units per person. That figure is game balance, not a measure of human biological mass.";
