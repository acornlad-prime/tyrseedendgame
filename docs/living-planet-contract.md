# Living Planet foundation: ownership and integration contract

Status: implemented and focused-tested as an isolated module. Native engine,
regional, human-evidence, UI and save wiring is a separate integration task.
This document does not claim the full approved Living Earth expansion is finished.

## Authoritative owners

- `site.feedstock` is the sole local harvestable source. Existing mobility,
  Dominion and Swarm escrows/receipts retain their own material and destruction.
- `hungerDomains.domains[id].stock` owns the disjoint continental/ocean remainder.
  A named gateway is never another copy of that remainder.
- `hungerBiosphere` retains native habitat/conversion, irreversible scars and its
  existing evidence. The new layer cannot reset those records.
- `regionalDevelopment` owns infrastructure, housing, existing service projects,
  actual migrations and growth. Settlement/cohort/institution/casualty systems
  retain all located people. A shortage or capacity exposure is **not** a death.
- Existing faction banks own their material. A civic provision allocation removes
  actual kg from that bank into an explicitly civic-owned store. A human actor's
  next plan sees the remaining bank, so the same kg cannot fund both commitments.
  Stores are neither player reserve nor living tissue.

All existing Earth 2040 site IDs are retained. Offworld IDs are excluded. Local
Mid-Atlantic habitat has the marine food-web profile. The separate global ocean
remainder has no invented island residents, and its stock remains the domain
owner's stock. Domain pool observations are available only after an actual domain
survey; domain extraction/expedition production still uses its existing owner.

## Ecological functions and productive capital

Each existing named catchment has five bounded functional pools: native producers,
animal food web, detritus function, soil/substrate and water cycle. Each is 0..1,
not a material balance, species census, extra land parcel, or cashable resource.
Marine/polar/dryland/temperate profiles have different recovery rates. Marine
substrate is seafloor/benthic function, not farmland.

Only actual supplied gathering and regeneration receipts produce net draw:

    pressure = max(0, gathered - regenerated) / originalSourceStock
               * policyPressure * biomePressure

Pressure reduces producers, animals, soil and water. Animal recovery depends on
remaining producers; producer recovery depends on soil/water/detritus function.
Detritus is a recycling-function index and never credits biomass. Paid maintained
habitat care supports capacity recovery. Neither passive recovery nor care creates
material; the existing central regeneration allocator remains the only producer
of regenerated local feedstock.

Native pools and productive quality are capped by the existing biosphere's native
integrity. Permanent diversity loss never decreases. Existing stripped/converted
surface cannot be restored by this module. Derived productive quality is the
bounded weighted producer/soil/water/animal function. Incremental gathering is
computed as `(0.15 + 0.85 * quality) / (0.15 + 0.85 * nativeIntegrity)`; regeneration
uses `quality / nativeIntegrity`. Thus the same old biosphere scar is not multiplied
in a second time. Food, water and supported habitat use equivalent incremental
ceilings. Exposed effects must be wired to actual native output/support exactly once.

Policies trade current output for productive source reserve:

| Policy | Gathering capacity | Protected initial-source fraction | Pressure |
|---|---:|---:|---:|
| Ordinary | 1.00 | 0.00 | 1.00 |
| Bounded surplus | 0.85 | 0.18 | 0.75 |
| Native refuge | 0.55 | 0.40 | 0.45 |
| Overdraw | 1.15 | 0.00 | 1.50 |

The floor is reduced by extant native integrity. `livingPlanetAvailableFeedstock`
returns `max(0, actualFeedstock - max(existingProtectedFloor, policyFloor))`.
Overlapping protected floors are **max**, never summed. Already debited construction
escrow is not subtracted twice. An increased capacity still cannot exceed actual
remaining feedstock, power, transport or an external harvest prohibition.

## Concrete settlement needs and provisions

Native regional food/water/housing coverage remains the baseline. The coarse
food requirement is an explicit scenario assumption of 0.6 kg provision material
per actual resident per world day. This is an aggregate fictional provision
budget, not a full diet, a scientific food model or a newly simulated food market.
Existing native production coverage is read; it is not credited as another kg
balance. Only paid emergency provision material is held and consumed here.

- Allocate: subtract kg from the actual civic bank; add the same kg to its local
  provision store. This is a transfer, not expenditure, income or gathering.
- Issue: subtract only the lesser of remaining stock and actual uncovered need;
  record that kg as civic expenditure. The issue grants only its paid coverage
  share for the next60 active seconds. No negative store or free full-city ration.
- Trade: remove an exact quantity from the source store into a bounded native
  shipment. Charge 2 kg setup work to the player's consenting source body.
  Shipment and destination are explicitly bound to their original civic owners.
- Freight: only a discovered neighboring reciprocal link between rooted,
  maintained consenting endpoints. Each step competes for the **same** edge budget
  as other freight, capped at 2 kg/s. It does not teleport, create capacity, jump
  several links, bypass fighting or silently transfer an old civic claim.
- Arrival: subtract transit kg and add exactly the same kg to the target store.
  Changed ownership or access suspends the shipment with the old material intact.

Conservation invariants:

    store.funded + store.imported = store.stock + store.spent + store.exported
    total historical exports = total historical imports + current transit kg
    bank + all stores + all transit changes only by actual issue/other owner spend

`livingPlanetHeldMaterial` returns stores plus in-transit material once. Physical
presentation must list it as civic-held provision material, outside player food,
body mass and player-controlled totals. Civic allocated material may not be
refunded into a player's bank or counted as newly gathered material.

Allocations require the actual civic owner, maintained independent access,
relation >=20, no occupation/direct rule, and the strictest existing protected
civic floor across that owner's holdings (at least160 kg). Existing pledges are
already outside the spendable bank. Quotes are recomputed on apply; changed bank,
time, owner, store, floor or consent makes a quote stale without mutation.

Water/treatment dependence reads actually maintained native services. Only an
actually completed/effective existing independent water project reduces the
measured dependence. A planned flag gives no service or trust benefit. Plans
reference `granary_commons`, `granary_canals`, `civic_catchments`, `saltfront_refit`,
`meridian_rail`, or `reconstruct`; they do not duplicate native construction.
Autonomous plan selection/execution belongs to the separate human-agenda owner.
Shortage/dependence days and dated daily receipts persist; no people are generated,
killed, moved, healed or assimilated by this layer.

## Exact integration surface

- Initialize `s.livingPlanet = createLivingPlanet(s)` after native owners.
- Restore with `restoreLivingPlanet(raw.livingPlanet,s)` **after** biosphere,
  domains, Swarm, regional, services and civic owners. Outer legacy schema may use
  missing raw to create a neutral current-time state. Current schema must reject
  missing state rather than treating tampering as migration.
- Add `livingPlanetBiomassDemand` and `livingPlanetServiceDemand` to the existing
  shared allocator. Enabled habitat care costs30 kg setup,0.02 kg/s upkeep and1
  service energy. Upkeep is debited by the central allocator only.
- Add `livingPlanetEffects.gatherMultiplier/regenMultiplier` once to native
  gathering capacity/regeneration. Use `livingPlanetAvailableFeedstock` for both
  ordinary/manual gathering, passing the old protected floor.
- After an actual manual native source debit, call `livingPlanetRecordHarvest`.
  Do **not** call it for automatic harvesting, which is recorded from forecast.
- Native regional wrapper calls `livingPlanetEffects(s,site,baseResult)` and applies new food/water/housing/industry factors once,
  and recalculates shortage. All existing consumers (migration, industry, support)
  then receive the same actual regional result. `foodCoverageFloor` is a bounded
  paid provision issue valid only until `lastCycle.coverageUntil`: current native
  food coverage plus issued kg / current requirement, never a stale production
  claim. Set food to max(ecological food, that floor), and apply only the resulting
  provision support ratio to native industry/housing. Zero housing remains zero.
  Changed civic ownership ends that issued support. Do not multiply Dominion income
  again: its native total/player/civic split already consumes regional industry.
- Pass the unmodified native `baseRegionalDevelopmentEffects` into tick. This
  avoids recursively feeding this layer's own shortage back into its baseline.
- Call `livingPlanetFreight(s,budgets,edgeCapacity,siteRates,dt)` after other
  existing freight reservations and before later discretionary transfers; keep
  the returned moves in `f.livingPlanetFreight`.
- Call `livingPlanetTick(s,f,dt,api)` after actual material allocation/native
  biosphere/service/domain updates and before human observation. It reads actual
  `f.siteRates[id].gather/regen/livingPlanetUpkeep/service/maintenanceFactor` and
  applies freight exactly once. No upkeep is charged again in tick.
- Action gateway: `life-planet-policy`, `life-planet-care`, `life-planet-provision`,
  `life-planet-trade`, `life-planet-plan`. `Preflight` is pure; `Apply` revalidates a
  quote; `Action` combines them. External story/safeguard gates still take priority.

## Clock and observation

One world day is60 active simulation seconds. Continuous fulfilled harvest and
paid-care receipts are accumulated; daily food-web/settlement work is a bounded
operator. A no-time/duplicate tick is inert. `skippedSeconds` records intervals
when the layer was not run (including microbial development); their current
forecast is never replayed into the past. A large same-forecast catch-up is capped
at64 days per call. If it returns pending time, consume that backlog using the
same actual forecast before replacing it with a new one. Its target persists as
`catchupUntil`. Ordinary engine calls are0.25 seconds and cannot reach this cap.

`livingPlanetEvidence(s,siteId,{actorId})` returns only the named local facts.
Actor callers must independently establish their observation authority; merely
passing an actor ID is not permission to expose facts to that actor. Ordinary
views retain fog. `shortage` and `dependence` are null until measured, with a stable
`planet-day-N:siteId` receipt, source population, time, food/water coverage, actual
provisions consumed and exact paid/service fractions. Views and quotes never tick,
fund, restore, explore or fabricate earlier events.

## Focused verification

`node --test tests/living-planet.test.js` covers native-owner conservation,
productive/refuge/overdraw effects, animal/producers recovery, irreversible
conversion, exact daily subdivision, duplicate/skipped clock handling, bounded
catch-up, genuinely paid care, civic floors/consent, finite provision use, stale
quotes, shared-capacity timed freight, owner-change suspension, existing-project
planning, marine-domain separation, fog, legacy initialization and strict schema
rejection. These checks do not substitute for integrated earned-campaign,
browser, save-continuity or balance acceptance.
