# Life account foundation (v25)

This isolated change has no engine/save/action hooks. It adds pure selectors, an expandable panel, and prospective immutable people-event receipts. It does not implement living conversion or modify population/material.

## Public contract

- `createLifeAccount(s, {legacy})`: fresh version-2 state. Initialize at new-game time with `legacy:false`; absent state in any older save must use `legacy:true`, even when elapsed is zero. Existing source receipts remain available to selectors without copied history.
- `restoreLifeAccount(raw, s)`: strict version1 migration/version2 validation and detached clone; run after swarm/domain and site restoration. It rejects malformed receipts, unknown locations, duplicate identities, chronology errors, missing loss owners, linked counts beyond actual legacy loss totals, and ledger overflow. It cannot prove an unlinked event happened; only authorized source mutation code may record one.
- `recordLifeAccountOutcome(s, event)`: returns `{ok,duplicate}` or `{ok:false,message}`. Exact retries are idempotent; conflicting reuse of an identity fails. Initializes nothing implicitly. It mutates only `s.lifeAccount` after successful full validation.
- `lifeAccountView(s,{biosphereView})`: pure read selector. Pass the existing computed biosphere view to reuse surveyed area totals. Missing ecology remains unknown. No import into the engine graph is needed here.
- `lifeAccountPanel(s,view)`: accepts either the selector result or `{lifeAccount: result}`. Render once beside the existing Life account/ecology content. Four summary metrics; six groups under expandable details.

## Atomic people-event shape

Every key is required. Example:

```
{
  sourceSystem: 'dominion', sourceId: 'consume-42', eventId: 'completion',
  at: s.elapsed, siteId: 'city', domainId: null,
  outcome: 'destroyed', people: actualPopulationRemoved,
  coercive: true, legacyLossRef: null
}
```

Identity is `(sourceSystem,sourceId,eventId)`. Stable event IDs must come from real source transactions, not a fresh random ID on retry. Exactly one of siteId/domainId is populated. People is a positive safe integer. Zero outcomes need no receipt. Supported outcomes: `destroyed`, `consumed`, `converted-living`, `conversion-death`, `evacuated`.

`legacyLossRef` is null for a loss not already represented by swarm/domain owners. If an event is already included in those owners, use `swarm:<jobId>` or `domain:<jobId>`. The source's recorded loss must already include that event. Linked receipts classify an existing death and are not added to the documented-loss sum. Living conversion and evacuation cannot link to death owners. Multiple incremental events may link to one domain job only while their sum does not exceed its actual resident loss.

Perform source population mutation, legacy owner update and receipt recording as one transaction, committing all or none. A failure (including record limit) must prevent population/material mutation, never quietly drop a receipt. For a mutation that needs preflight, prepare it on a detached candidate state, record there, then commit the source transaction and candidate account together. This module cannot roll back source code it does not own.

## Semantics and coverage

- Existing swarm destruction and domain residentsLost are exact documented destructive-loss owners. Cohorts, territory totals, civic reports and history are mirrors, not extra deaths.
- Older Dominion destruction does not retain its population count. Never reconstruct deaths from initial minus current population or parse narrative prose.
- New consumed/living-converted statistics cover only explicit receipts since recording began. A living conversion is an event, not a current surviving converted-person census. A future population owner must supply that separate census.
- Receipt totals do not imply all source hooks are installed. Before release, wire every advertised action or leave the relevant statistic described as prospective/recorded-only.
- Repeat evacuations/conversions can concern the same person; without person/cohort lineage these are event counts, not lifetime unique-person counts.
- Native substrate used in conversion is a subset of processed matter. Neither is a surviving tissue reserve. Domain frontCapital includes convertedCapital, so they must not be added.
- Dominion destructive withdrawal includes lost stock. Mixed operation losses include body and supplies. Labels preserve these distinctions.
- Carbon and contaminants retain their native tonnes units; water uses m³. None is edible biomass.
- Ecological totals are surveyed area only. Natural barren terrain is not automatically player depletion.
- Quota payments, parasitic diversion and domain cargo are distinct source reports. Do not sum these with global gathered to claim feeding.

## Integration checklist

1. Add new-game state and explicit old-save migration, followed by strict restore.
2. Inject selector into existing view builder and panel into one Life location.
3. Hook real destruction/consumption/conversion sources transactionally, preserving current gameplay and ownership guards.
4. Give living assimilation an actual population owner before displaying a current converted census.
5. Add action-level tests for partial work, cancelled work, evacuation before destruction, source loss and save/reload.
6. Expand general statistics only when their authoritative source and coverage are known; avoid summed narrative logs.

Focused validation: `node --test tests/life-account.test.js`.

## External destruction of incorporated cohorts

One source event owns the total deaths. An incorporation component must reference that event; it must not insert a second Account death event. `validateLifeAccountLossReference(s,ref,component)` is a pure helper returning `{ok:true,receipt}` (detached) or `{ok:false,message}`:

- `ref` has exactly `sourceSystem`, `sourceId`, `eventId`.
- `component` has exactly `siteId`, `at`, `people` (the SUM of all cohort allocations for this event).
- The source must be one recorded site death event, at the same place/time, with at least that many people. A zero-person component may support cancellation-only reconciliation.
- The component-owning module must enforce one external-loss record per source identity, validate batch identity and current/original census, and forbid circular self-source reinterpretation. This helper does not replace those checks.
- The Account has no new schema or non-additive event kind. Cohort components remain exclusively in the cohort owner's ledger.
- A linked Account death classification of 5 people within a 20-person legacy owner loss leaves the global documented total at 20. The other 15 are neither removed nor relabeled.

## Incorporation material and current population selectors

The `recovered-food` row sums only `hungerIncorporation.jobs` with `kind:'feed'` and `status:'complete'`, using each job's actual `yielded`. `yieldPerPerson` and `quotedYield` are reviewed historical snapshots owned and validated by Incorporation; selectors never recompute actual output from today's rate. Global gathered, people-death receipts, quoted and unfinished output are not additional food credits.

Current `converted-current` uses supported/suspended batches' surviving `count`. It is already included in site population; do not add it to a global census. Cumulative conversion events stay in Account receipts. Incorporated losses show support-death receipts plus externally linked cohort components as a separately labeled subset, never an addition to total deaths. Completed incorporated evacuations are movement events; survivors remain in the living pool. Missing Incorporation state leaves these module-specific statistics unknown.


## Durable domain ranges (Account schema2)

The outer native save remains24. Account version1 loads explicitly into version2; older outer saves still begin with empty prospective Account and partial historical coverage.

Site events remain exact immutable `receipts` and are never compacted. Their `(sourceSystem,sourceId,eventId)` identities, times, people and outcomes remain available to incorporation source-reference validation. This keeps source casualties and cohort components independently auditable.

Only the native domain source namespace (`domains`, job ID, `residents-N`, linked `domain:<jobId>`, destroyed, coercive, domain location) uses `domainLosses`. One range per job retains:

- Exact baseline and ending native cumulative casualty cursors (`startLoss`, `endLoss`)
- Exact recorded people and number of original source events (`people`, `eventCount`)
- First and latest event times and latest event size (`firstAt`, `lastAt`, `lastPeople`)
- Native job/domain identity, linked loss owner and classification

Each new range extension must equal the source's actual current `residentsLost`, advance the previous cursor by precisely the actual new casualty count, and remain within the source loss total. A nonzero baseline means deaths before this recording interval are not reclassified. Ranges are subsets of native losses, never added again to global deaths. A domain range cannot back a site/cohort loss reference.

The coalesced range deliberately preserves exact totals, source identity, coverage interval and event count instead of retaining every intermediate tick's timestamp and batch size. It is not a cryptographic history or an individually identified casualty roster. Exact latest-event retry remains idempotent. Older already-compacted event replays are rejected, even if their former payload was exact, because that intermediate payload is no longer retained. Conflicting latest replays and any receipt identity overlapping a range are rejected. This is a documented change from version1's per-event retry semantics.

Version1 migration first validates the complete old ledger. It coalesces only canonical per-job sequences whose cumulative cursors are contiguous and whose domain identity is consistent. Every irregular/noncanonical record and every site record stays verbatim. Original event counts and casualty totals are preserved; gaps are never filled from the native total. The input is not mutated. Source-owned native totals still provide historical death coverage independently.

`recordLifeAccountOutcome` validates each new event and uses ephemeral identity/link indexes after a strict initial validation. It does not re-clone/revalidate all prior receipts on each append. Discrete appends clone only the new receipt. Domain writes copy only the bounded range array and maps, leaving prior account/range objects and the immutable site-receipt array unchanged; `hunger-domains.js` can therefore share the old Account with its detached source candidate safely. Reload always performs full strict validation. Indexes are runtime-only, never serialized, and assume prior native receipts are mutated only through the recorder or replaced through strict restore.

Bounds are unchanged for discrete events:8192 exact site/noncanonical receipts; a full discrete ledger still fails closed. Continuous domains instead have at most1024 ranges, matching the existing native domain-job limit, independent of tick count. Current normal source owners are comfortably below the discrete limit:Swarm has512 total jobs, Incorporation256 total jobs plus at most256 support-loss events, Minds at most4 people, and Dominion/city destruction operates on finite sites. Thus repeated domain ticks no longer exhaust Account during normal play. An imported ledger containing thousands of irregular/discrete events, adversarial direct API use, or future unbounded discrete-event systems can still reach8192; no claim of unlimited arbitrary history is made.

Focused stress covers12000 exact domain increments with a mid-run reload,8192 retained site references plus9000 additional domain events, version1 compaction and irregular-gap preservation, altered/duplicate ranges and source identities, current outer-save version1 migration, and over8192 real native domain-source transactions after paid legal field expansion. No aggregate campaign or fresh-campaign acceptance is claimed.
