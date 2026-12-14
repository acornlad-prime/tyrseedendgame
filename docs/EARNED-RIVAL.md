# Earned Bracken territorial compromise

Verified on the v0.17 source tree, 2026-10-18. This closes the earlier gap between observing an autonomous funded claim and exercising a public player response through its material outcome.

## Reproduce

```sh
LONG_HUNGER_RIVAL=1 node --test tests/rival-campaign.test.js
```

The acceptance test is opt-in (routine `npm test` skips it). Observed runtime: about 16 seconds. It starts at `createGame` through the existing partnership public-action campaign, uses the same active-player continental development, and stops that driver at the first real rival plan. The optional `stopWhen` observer in `campaign-player.js` leaves existing callers unchanged. The isolated `rival-campaign-player.js` then uses only public choices, feed actions, and elapsed time to finish this claim. No production edits, injected reserves, synthetic discoveries, fabricated ownership, spawned actors, or forced plans are used.

## Observed result

- At 2956 simulated seconds Bracken has one actual holding, Uplands, and no rival plan. Its pre-existing envoy is g28.
- At 2957 seconds it funds rival-1, Uplands → Archipelago. The named source reserve pays exactly 240 biomass, net of 2.277 earned biomass and 3 biomass loaded into the existing envoy for passage. Of that carried supply, 0.01 has already been consumed; the sibling spent ledger increases by 240.01.
- Public `sibling-rival-compromise` succeeds at 2957. Neither territory changes hands on acceptance. A public competing `colonize` action is rejected with the explicit promised-refuge reason and no state mutation or charge.
- The envoy travels physically, becomes reserved for the claim, and supplies actual construction. At 3047 seconds the driver saves and resumes a plan with 60 completed work seconds.
- At 3167 seconds the plan completes: Archipelago remains Bracken's, with its new heart and 164 biomass of actual capital. The other 76 of the committed 240 is recorded as material loss; no refund occurs.
- Uplands then passes to central ownership with 3,558.8782500000907 surviving biomass recorded as ceded stock and its intact 394 capital. It is still Bracken-owned immediately before completion. Bracken's holdings become exactly Archipelago. Envoy g28 remains Bracken's at Archipelago, and its reservation is released.
- Native saves round-trip exactly at funded claim, accepted promise, in-progress reserved construction, and completed transfer. The resumed in-progress branch is byte-for-structure identical to an uninterrupted continuation at the outcome.

The run ends at 3167 seconds, below its hard 4500-second simulation bound, with no ark built and no ending. It does not continue through stellar play or the finale.

## Scope

This is one genuinely earned compromise branch, not evidence for a second earned opposition branch, arbitrary seeds, all rival personalities, or human play pacing. The driver remains deliberately active and feeds owned sites each simulated second. Mechanism fixtures in `sibling-rival.test.js` separately cover opposition, renunciation, conflicting roots, source loss, and malformed saves; they are not presented as earned campaign evidence here.
