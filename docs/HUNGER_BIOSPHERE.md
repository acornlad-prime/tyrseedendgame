# v0.23 biosphere and planetary surface budget

## Boundaries

`hunger-biosphere.js` owns `s.hungerBiosphere`, a bounded ecological ledger. It never owns spendable material, awards biomass, edits site population, kills residents, supplies a force, transfers authority, or pays for a project. Existing material transactions and population systems remain authoritative.

The initial named Earth sites have explicit, disjoint sampled footprints from `EARTH_SITES`. They are not whole countries. Native habitat, alien living terrain, and barren/built ground partition each footprint. Native habitat function is measured against the local authored starting habitat fraction, so a quarry is not mislabeled a pristine forest.

`EARTH_DOMAINS` explicitly partitions the remaining land and ocean. Together, local footprints and domain remainders cover a scenario budget of 149 million km² of land and 361 million km² of ocean. These coarse budgets are an explicit game abstraction, not a surveyed ecological forecast. Unsurveyed domain habitat remains unknown in aggregates. Emptying a local gateway never consumes a continent.

## Local integration

- Fresh state: `createHungerBiosphere(s)` after sites and legacy ecological ledgers exist.
- Restore: `restoreHungerBiosphere(raw, s)` after mobility, dominion, regional development, and swarm receipts restore. Missing old state reads actual extant scars, records no fictional past harvesting, and emits no retrospective warnings. It does not rewrite population or material.
- Action routing: `hungerBiosphereAction(s, action, payload, api)` recognizes `life-hunger-ecology-assess`. This is advice only; it cannot reset ecological damage.
- Tick: `hungerBiosphereTick(s, forecast, dt, api)` after actual ordinary gathering, swarm/mobility/dominion work, and service updates. It tracks each elapsed interval once. The forecast gathering and regeneration fields must be the actual settled allocator quantities, not requested capacity.
- Successful manual gather: `hungerBiosphereRecordHarvest(s, site, actualAmount)` after the real stock transfer. Do not call this for ordinary allocator gathering as well.
- View/history: `hungerBiosphereView(s, api)` and `hungerBiosphereHistory(s)` are read-only and fog-aware.
- The panel export is `hungerBiospherePanel(state, view, {escape, num, actionButton})`. CSS classes for the surface bands are `biosphere-surface`, `biosphere-native`, `biosphere-alien`, and `biosphere-barren`.

### Economic hooks and avoiding duplicate damage

`hungerBiosphereEffects(s, site)` returns:

- `gatherMultiplier`: an incremental ratio to the existing mobility capacity factor.
- `regenMultiplier`: an incremental ratio to the existing mobility regeneration factor times the original regional ecological condition. Ordinary strip damage alone therefore returns 1, not a second strip penalty.
- `regionalEcologyCeiling`: use the minimum of this ceiling and existing regional ecology in the existing regional local/source condition, food/water links and industry calculations.
- `nativeSupportMultiplier`: apply once to local supported housing capacity. It is bounded between 0.15 and 1, not an immediate resident death effect.
- `industryMultiplier`: 1 intentionally. Existing regional conditions and their links are authoritative; there is no parallel global food or industry tax.

Recommended root integration: keep the original `regionalDevelopmentEffects(...).regenMultiplier` based on the original regional ecology, and apply the incremental biosphere regeneration multiplier once in the central allocator. If the regional regeneration formula is changed to use the biosphere ceiling instead, do not also apply the biosphere regeneration ratio. Do not multiply damage into the same regeneration path twice.

Passing `api.regionalDevelopmentEffects` into the view displays actual integrated supported space, including existing water/food dependencies. Without it the view labels the ecological housing estimate from the local budget.

Reversible injury grows from real net ordinary harvesting, weighted by local native habitat. Surplus actual regeneration, observed improvements from existing funded regional repairs, and `api.hungerServicesEffects(s, site).nativeRecovery` recover reversible injury only. The service hook consumes an actual maintained effect; it does not fund care or create matter. Persistent overharvesting, recorded stripping, consumed ground and actual ruins leave permanent scars. Lost native diversity stays recorded when habitat function recovers. The diversity index is a local ecological index, not a census of global species extinctions.

### Swarm receipt contract

Read-only input: `s.hungerSwarm.territories`, either an array of rows or a site-ID keyed object. Each relevant row supplies:

- `siteId`
- `converted`: absolute surface fraction in `[0,1]`
- `consumedStock`: cumulative actual processed finite matter
- `convertedStock`: the portion processed into living alien terrain
- `harvestStock`: the portion deliberately harvested without conversion
- `lostStock`: reserved matter physically lost before processing, counted as a barren scar but never yielded biomass

Explicit split counters are preferred. The compatibility fallback calculates converted stock as `min(consumedStock, converted * authoredFeedstock)` and harvest as the remainder. Conversion is not also counted as barren harvesting. The module never writes swarm receipts or adds them to mobility/dominion receipts.

### Human observation contract

`hungerBiosphereEvidence(s, siteId, options)` returns `null` for unmodeled/offworld locations. Ordinary callers must see the site. A human-response caller that has already verified its own observer range and authority can pass `{actorId}`, `{observerId}`, or `{includeUndiscovered:true}` without revealing anything to the player.

The finite evidence result is `{siteId, observedLocation:{siteId,name}, severity, cause, nativeFraction, nativeIntegrity, alienFraction, barrenFraction, permanentLoss, biodiversityLoss, harvestedStock, destructiveStock, convertedStock, observedAt}`. Fractions and severity are bounded 0–1. `cause` is `intact`, `alien-conversion`, `destructive-harvest`, `ruin`, `overharvest`, or `regional-damage`. It contains no invented casualty count.

## Separately paid planetary expeditions

Each domain state is exactly `{surveyedAt, consumedArea, convertedArea, lastChangedAt}`. The initial survey timestamp is null, and both cumulative area counters are zero.

- `surveyHungerBiosphereDomain(s, domainId, api)` is called only after a separately paid survey completes. It requires the late-game act and a known geographic gateway, and is idempotent. Gateway discovery itself does not invoke it.
- `recordDomainChange(s, domainId, {consumedArea, convertedArea}, api)` accepts **delta km² of newly affected, mutually disjoint surface** after an actual funded expedition does that work. It requires a completed survey, rejects nonfinite/negative/over-budget input without mutation, and never awards material. The operation owner must guarantee exactly-once completion and call this hook once for each settled area delta.
- `hungerBiosphereDomainView(s, domainId)` exposes remaining unaffected area for operation planning. Unsurveyed ecological amounts and population exposure are null.

The expedition module must own and validate all real reserve spending, allocated energy/attention, force supply, travel, access, material provenance and settlement losses. This ecological helper is not a player action and is not proof that an expedition was paid. Domain changes do not spread to other domains or named sites.

Domain native area equals the authored native fraction times the still-unaffected surface. Converted surface is alien habitat; consumed surface is barren. Repeated operations cannot exceed the finite area. Domain habitat loss is permanent in this release; there is no free restoration or automatic expansion.

Domain scenario populations are explicitly fictional 2040 remainder budgets, subtracting authored initial site populations once. Capacity at risk is potential exposure, not a casualty/migration record; it is displayed separately from real named-site residents. The module never changes either a site population or an expedition casualty ledger.

## Verification

Focused test command: `node --test tests/hunger-biosphere.test.js`.

The tests cover area partition and geographic scope; fog/actor observation; actual and sustainable harvesting; manual gather/duplicate ticks; strip/dominion/swarm receipt deduplication; irreversible ruins and diversity; maintained paid recovery; no material/population mutation; safe old-state initialization; strict bounded schemas; escaped read-only UI; separately surveyed finite domains; full planetary area partition; and rejection of invented/overdrawn domain changes.
