# Invasive swarm: core and integration contract

This is a fictional game system, implemented as an extension of the existing local economy and forces. It does not establish a parallel population, army, vessel, currency, or command hierarchy.

## Playable loop

1. Discover and reach actual ground. Civic holdings need the ordinary occupation; autonomous daughters need the existing supplied armed reintegration operation. A policy choice does not transfer ownership.
2. Build actual feeders and local nerve tissue. Pay 70 local biomass and 60 seconds of allocated work for a digestive foothold.
3. Choose conversion (60 biomass, 120 seconds, up to 1,800 actual feedstock, 70% local yield) or harvest (40 biomass, 100 seconds, up to 1,800 actual feedstock, 85% local yield). Harvest needs no foothold and creates no living terrain. Conversion never processes more than the authored footprint's total amount across the entire life.
4. Conversion preserves actual residents and civic industry. Dominion can maintain occupied enclaves and enforce the separate sovereignty module's material quotas. Conversion never counts those residents again as bonus feedstock.
5. After 300 local feedstock actually converts, an existing ordinary brood nursery can receive a paid connected upgrade (140 biomass, 100 seconds). Maintained tissue speeds ordinary paid creature growth by 25%. Growth buttons call the existing creature dispatcher; normal research, costs, terrain and capacity remain authoritative.
6. Pay to incubate forms earned from actual wet, mineral, canopy, stellar or explicitly destroyed civic encounters. Each body has two slots. Installed forms require local energy and biomass upkeep; suspended forms retain their drawbacks. Shedding a form is paid and loses its original capital.
7. Spend actual resulting local biomass on ordinary bodies, transport and fleet construction. Harvest provenance is recorded before each exact local output. Existing shore/cargo provenance machinery owns physical shipment and Host qualification.

Breach and population destruction are separate explicit actions. The former costs 60 biomass and 60 seconds, retires the exact named local protections, loses protected habitat/shared/settlement capital and records broken agreements and hostility. The latter costs 120 biomass and 180 seconds, requires a real supplied local garrison, and records the actual remaining population, industry and located passenger cohorts lost. Population is changed only on supplied completion; arrivals after the original order interrupt it. Cancelling before completion preserves the remaining community. There is no free body award or population-to-biomass multiplier.

## Required engine hooks

Initialize `s.hungerSwarm = createHungerSwarm(s)`. Persist it in the native schema and restore with `restoreHungerSwarm(raw, s, legacy)` after forces, settlements and core site state are restored. Legacy initialization creates empty records only.

- Dispatch `hungerSwarmAction(s, action, payload, api)` for `life-hunger-swarm-*` actions.
- Include `hungerSwarmWork(s)` in existing shared attention/energy allocation. Jobs expose `id`, `siteId`, `cost`, `duration`, `energy`, `attention`, `progress`, `status`. Call `hungerSwarmWorkReason` (alias `hungerSwarmProjectReason`) when allocating.
- Store allocated work in `f.hungerSwarmRates[job.id] = {rate, reason}`. Rates are clamped 0–1 and absence means no work. Apply ordinary project/creature rate multipliers centrally, not by inventing a second worker pool.
- Include `hungerSwarmEffects(s,site)` exactly once. Add `maintenance`, `defense`, `transport`; multiply `gatherMultiplier`, `projectMultiplier`, and creature-only `creatureMultiplier`. Terrain bonuses require paid, active, physically supported local infrastructure. Installed tissue still costs energy during service suspension.
- Include `hungerSwarmBiomassDemand(s,site)` in the ordinary local biomass budget. The engine debits actual upkeep once and returns the allocated rate as `f.siteRates[site.id].hungerSwarmUpkeep`. The swarm tick records the already-paid allocation; it never debits it a second time. Maintenance factor must be supplied via the existing `siteRates` field.
- Run `hungerSwarmTick(s,f,dt,api)` after advancing `s.elapsed`. `lastTickAt` prevents duplicate interval output. New infrastructure cannot retrospectively earn upkeep/service for its own construction interval.
- `api.recordHarvestOutput(s,site,amount)` is called immediately before the exact actual local biomass credit. Wire to the existing provenance helper. Do not separately award the same credit in engine tick.
- `hungerSwarmLandBusy` locks concurrent stripping, Dominion consumption, relocation, delegation and destructive reshaping at that site. A job reserves its finite feedstock by subtracting once at start. Add `hungerSwarmReservedFeedstock` to cap/regrowth/accounting calculations so reserved material cannot regenerate a duplicate reserve. Do not subtract escrow again.
- Call `hungerSwarmLostSite` when original control/body is lost, before its remaining local reserve is erased. Unprocessed escrow is lost, never refunded to a new owner. Processed output/provenance and irreversible ecological evidence remain.
- `api.hungerSovereigntyReason(s,action,payload,api)` optionally enforces target-local political commitments on starts and continuing work. Conversion strategy is required when the new sovereignty state is present. There is no blanket government moral restriction in this module.
- `api.hungerResponseActionReason(s,{kind,siteId})` optionally enforces meaningful physical interruption. A neighboring defensive posture alone should not block locally supplied digestion.
- `api.command` provides existing creature and daughter-plan dispatch. `api.creatureQuote` exposes real ordinary prices/blockers. Existing `authorityReason`, `projectReason`, `attention`, `usedAttention`, `descendantsSiteBusy`, `evolutionBodyBusy` guards are honored.

## Read models and endings

- `hungerSwarmView(s,api,f)` and `hungerSwarmPanel(s,view,helpers)` provide native Life controls and explanations. Root attaches the panel and forwards the existing `data-life-payload` format.
- `hungerSwarmHistory(s)` supplies factual ending evidence including real paid conversion, maintained tissue, broken protections, population/cohort losses and incorporated forms.
- `hungerSwarmQualification(s,f)` returns `qualified`, labeled `proof`, maintained/nursery/conquered site IDs, total converted/output, encounter kinds, maintained traits, recorded residents lost, physically delivered migration credit and maintained stellar sites.
- Proof requires 1,800 finite ground converted, three sites each with at least 300 converted stock maintained for 120 uninterrupted supplied seconds, two connected nurseries, one real held occupation/reintegrated holding, two actually consumed environment categories and one paid maintained trait. It requires no civic alliance, passenger embarkation or collective settlement. Proof is not a magic win button; the parent ending system decides how it contributes to independently earned final paths.
- Actual on-site combat interrupts sustained proof; service/maintenance failure resets it. Historical conversion and deaths remain historical even if the territory later falls.

Per-site biosphere contract: `s.hungerSwarm.territories` is an array. Each row contains `siteId`, exact cumulative `convertedStock`, `harvestStock`, `consumedStock` (their sum), `lostStock` (escrow lost on takeover), `yielded`, `residentsLost`, and `converted = convertedStock / authored feedstock`. This fraction represents that authored location, not an entire planet. Other fields identify paid foothold/nursery receipts, service, status and capital losses. `hungerSwarmConvertedFraction` is a pure helper.

Explicit human losses: `s.hungerSwarm.losses` contains `{jobId, siteId, population, industry, cohortIds, time}`. `residentsLost` is the exact cumulative sum. No records are trimmed. Cohortless household narratives should consult these known losses instead of inferring an unrecorded evacuation from a zero local census.

## Verification completed in this branch

`node --test tests/hunger-swarm.test.js`: 19 focused prepared-scenario tests pass. Coverage includes allocation and upkeep, finite conservation, provenance ordering, repeated clicks/ticks, cancellation, loss/recolonization, actual control and garrisons, slot limits, encounter evidence, explicit population loss, promises, ongoing interruption, strict restoration, ordinary-command delegation and no-cooperation qualification. These are focused subsystem scenarios, not a claim of a naturally earned complete campaign or browser acceptance. Root owns final engine integration, campaign run, browser QA and release.
