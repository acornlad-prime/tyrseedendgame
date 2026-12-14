/** Bounded rights over existing people, reserves and places. No parallel map. */
export const CIVIC_POWER_LIMITS = Object.freeze({ charters: 64, institutions: 128, decisions: 256, joints: 128, history: 160, emergencies: 64, zonesPerCharter: 5, members: 4, cycle: 120 });
export const CIVIC_EMERGENCY = Object.freeze({ cost: 20, duration: 120, budget: 200, decisions: 1 });
export const CIVIC_ZONE_MODES = Object.freeze(['public', 'escorted', 'resident', 'restricted', 'closed']);
export const CIVIC_ZONE_TYPES = Object.freeze({
  threshold: { name: 'Public threshold', mode: 'public', purposes: ['visit', 'trade', 'service'] },
  homes: { name: 'Resident quarter', mode: 'resident', purposes: ['residence', 'care', 'exit'] },
  gallery: { name: 'Inspection gallery', mode: 'escorted', purposes: ['inspection', 'service'] },
  core: { name: 'Vital tissue boundary', mode: 'restricted', purposes: ['maintenance'] },
  passage: { name: 'Protected way out', mode: 'public', purposes: ['exit', 'transit'] },
});
export const CIVIC_INSTITUTIONS = Object.freeze({
  council: { name: 'Residents’ council', cost: 20, capacity: 1, priorities: ['utilities', 'independent-works'], remit: "Residents may request funding for a civic asset. They remain a separate population, with a treasury of their own." },
  science: { name: 'Scientific institute', cost: 25, capacity: 1, priorities: ['safeguard'], remit: "Local observers may pay to establish an independent inspection. Inspectors can see only the anatomy within their access, not hidden or distant tissue." },
  transport: { name: 'Transport cooperative', cost: 20, capacity: 1, priorities: ['corridor', 'departure'], remit: "Pay for a corridor or arrange a neighboring departure for a population represented in the world." },
  military: { name: 'Local military command', cost: 25, capacity: 1, priorities: ['protect'], remit: "Assign your existing supplied formations to defend this place. The assignment cannot raise new bodies or take command of another owner's forces." },
  daughters: { name: 'Daughter assembly', cost: 30, capacity: 1, priorities: ['shared-grid', 'watershed'], remit: "Independent members decide on a jointly funded asset. Each contributing owner retains a veto and the right to withdraw." },
  coordination: { name: 'Central coordination chamber', cost: 15, capacity: 2, priorities: ['repair', 'reserve', 'construction'], remit: "Set priorities within the local supply account. Its available attention, power and freight capacity remain the same." },
});
const feeding = {
  cultivation: { cost: 40, upkeep: .03, gather: .9, quota: 120, extraction: 35, promise: "Keep the garden's productive native ground intact. End this charter before ordering stripping or destructive harvest." },
  parasitism: { cost: 45, upkeep: .04, gather: .9, quota: 100, extraction: 35, promise: "Leave the host's productive population and industry intact. Your appetite must stay within the agreed share and outside the protected civic reserve." },
  migratory: { cost: 50, upkeep: .035, gather: .95, quota: 100, extraction: 35, promise: "Keep the departure corridor open and settle continuing local duties before moving the body that supports it." },
  conversion: { cost: 60, upkeep: .05, gather: .8, quota: 80, extraction: 15, promise: "Leave inhabited and civic ground outside conversion. Even where your feeding surrounds it, residents retain authority over their own lives." },
};
const governments = {
  unified: { name: 'Unified coordination', extraCost: 0, extraction: 35, promise: "Limit central orders to the organism's own capacity. Civic institutions and daughters outside that ownership keep their rights." },
  dominion: { name: 'Occupied protection charter', extraCost: 15, extraction: 35, promise: "Supply a garrison to maintain the protection promised in return for limited quotas. If that protection fails, existing resistance grows. Compliance with the quota does not confer trust." },
  partnership: { name: 'Bilateral civic charter', extraCost: 20, extraction: 15, promise: "Preserve each party's inspection, service and withdrawal rights for as long as this agreement applies." },
  commonwealth: { name: 'Independent assembly charter', extraCost: 25, extraction: 0, promise: "Let independent owners vote on shared priorities while retaining the right to refuse payments. A majority decision gives no claim on a dissenting member's reserve." },
};
export const CIVIC_BARGAINS = Object.freeze(Object.fromEntries(Object.entries(feeding).flatMap(([strategy, f]) => Object.entries(governments).map(([government, g]) => [`${strategy}-${government}`, Object.freeze({ id: `${strategy}-${government}`, strategy, government, name: `${g.name}: ${strategy}`, setupCost: f.cost + g.extraCost, upkeep: f.upkeep, energy: .5, gatherMultiplier: f.gather, quotaCeiling: f.quota, extractionCeiling: Math.min(f.extraction, g.extraction), promise: `${f.promise} ${g.promise}` })]))));
