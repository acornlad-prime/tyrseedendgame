# Residents who act

This expansion gives existing inhabitants local organizations. It does not add a parallel population, approval currency, treasury, or general-purpose transport system.

## Four situated constituencies

- The Hearth Assembly represents an actual inhabited Free Cities home. Its water/shelter petition, council representation dispute and departure/security request evolve independently.
- The Joined Shifts speaks for the people operating an actual Combine industrial region. Unsafe service and excessive extraction can stop non-essential shifts, reducing the same industrial pool to 65% before its unchanged ownership split.
- The Root-Space Commons represents Renewal's inhabited ground. Measured harvest and actual ecological recovery matter; a paid label cannot restore consumed habitat.
- The Refuge Custodians represents real Directorate refuge residents. Healthy shelter, retained custody and a viable next refuge have different tradeoffs from factory or garden demands.

A constituency chooses a known populated home, preferring one with a living player root. Other civic cohorts at that home are excluded from its represented count. Recorded arrivals keep their origin and consent. Residents do not organize at unseen places, and an empty home does not spawn another population.

## Everyday political differences

- Host: destructive feeding and an actual harvest pulse can prompt local ecological refusal. Measured harvest is the existing locally funded policy, with its actual throughput and recovery costs.
- Dominion: occupying forces can impose ninety seconds of resumed shifts only while a paid, provisioned garrison and the ordinary funded inspector policy remain. Resistance rises by eight. Petitions, civic title and the distinction between force and agreement survive.
- Partnership: the ordinary government negotiation produces a real civic counteroffer. Its service, extraction, autonomy and compensation are shown before separately funding it. Ninety observed seconds of working local conditions are needed to honor an undertaking.
- Commonwealth: a daughter-host controls her own body. A resident delegation can request an ordinary 80-biomass aid offer from a named parent reserve, then separately fund the exact consenting proposal. The existing federation freight ledger transports it; nothing credits her reserve before delivery and the parent does not acquire her decisions.
- Self-governing civic councils can commission their own institution's existing assets or fund bounded neighboring departures. They use their own actual treasury and retain the paid asset's normal ownership/upkeep rules.

Residents inspect their own local conditions every thirty simulation seconds. Persistent problems raise petitions, then stoppages; observed improvements can close a petition without inventing a promise. Kept and failed undertakings change the next mandate. After repeated force/failure and a full term, the constituency can replace its delegate. Only local observations inform this behavior.

## Undertakings

Hearing a delegate is idempotent and free. Responses call ordinary policy or government commands. A counteroffer is not automatically accepted. Existing government controls can ratify the same offer and the resident record recognizes it. Redirecting a globally scoped policy does not attribute its later payments elsewhere to the old local undertaking.

The agreement record preserves the actual site, operation, proposal/policy epoch, observed payments, inspection proof and terminal outcome. Withdrawing the resident undertaking does not silently cancel separately funded construction, rewrite ownership, or refund an existing policy's spending.

## Bounded voluntary departure

A council's neighboring civic journey is a narrow physical operation tied to an unresolved local resident petition:

- Reciprocal Earth neighbors only, same civic owner at both ends, no occupation or autonomous mind whose transit consent would need a different agreement.
- Both endpoints are checked on each installment, including actual hostile operations, destination shelter, population capacity and authority.
- Ninety biomass funds a 120-second passage, at most 100,000 available residents. Explicit co-funding debits 36 at the exact local player reserve (above its protected floor) and 54 from the actual civic treasury. Independent councils pay all 90 from their treasury.
- Every movement uses the existing `transferCivicPopulation` service through `api.transferPopulation`, including its exact native/cohort count, shared site population, city mirror, voluntary consent and protected collective commitments.
- People remain at the source until an installment arrives. There is no intermediate duplicate population count. Blocked installments preserve both locations. Releasing the remaining passage keeps the already-spent planning/passage fee spent and never recalls earlier arrivals.
- At most one live journey per constituency; at most two autonomous departures and two council-directed assets per constituency. The whole resident ledger is bounded to 48 journeys, 120 undertakings and 24 explicit daughter relief offers.
- Distant, differently governed or protected routes remain readable requests. Ordinary inhabited ships and their existing consent/manifest rules are required for other passages.

`campaignResidentsWork(s)` exposes live journeys by exact ID, source/destination, status, progress, duration and blocker. It is a read-only waiting descriptor, not a second simulator.

## Integration contract

State: `s.campaignResidents`.

Required exports: `createCampaignResidents`, `restoreCampaignResidents`, `campaignResidentsAction`, `campaignResidentsTick`, `campaignResidentsView`, `campaignResidentsHistory` and UI `campaignResidentsPanel`.

Additional hooks:

- `campaignResidentsEffects(s, site)` returns `{industryMultiplier}`. Multiply it into the existing local industrial total before its civic/player ownership split. It applies to the actual represented workers on either civic or player-rooted ground, never a second income stream.
- `campaignResidentsWork(s)` returns only live physical journeys, each with a 120-second duration.
- `institutionResidentProject` is a narrow institutions.js entry point into existing `startProject(..., joint=false)`. It checks the exact civic owner, actual unoccupied site, absence of another mind's command, and continued access beside a player root. It rejects evacuation and foreign projects.

Action prefix: `life-resident-`. The panel uses the existing `data-life-form` / `data-life-payload` routing. It is nonmodal and never pauses the simulation. CSS is in `campaign-residents.css`.

Native restoration rejects wrong shapes, unknown actors/sites/choices, invalid funding, duplicate jobs, impossible arrival/proof timing, wrong crossreferences and invented kept/broken counts. Lost sites and interrupted journeys remain valid history; restoration never replays spending or population movement. Legacy schema 19 initializes an empty record with no invented historical acts.

## Focused verification

`node --test tests/campaign-residents.test.js`

31 tests cover real population-based organization, all twelve issue types, bounded observations, distinct industrial effects, ordinary material commands/counteroffers, exact policy attribution, promise timing, force without consent, four paid same-owner civic routes, conservation/reload/interruption/cancellation, source/destination war, protected and unknown-consent cohorts, independent treasury investment, bounded self-government, Commonwealth freight, ownership loss, pure escaped nonmodal UI and strict malformed-save rejection.

The parent integration owns engine routing, forecast multiplier, save schema, common Life/history presentation and browser/full-suite verification.
