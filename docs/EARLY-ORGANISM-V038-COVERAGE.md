# Early organism v0.38 coverage audit

Audit of the shared implementation on 2026-10-23. This is a source and focused-test audit, not a completed 60–90 minute campaign or deployment certificate. “Reused” means existing authoritative machinery remains responsible, not a newly simulated duplicate. Later fixes and browser results must be appended with their actual evidence.

## 1. Five overlapping phases and opening duration
- **Reused:** microbial origin stages and the regional campaign, rather than a replacement progression system.
- **New:** reactive cellular competition, emerged local feeding, prepared human contact and predation provide the five intended activities across those stages.
- **Evidence:** `cellular-habitat.js`, `microbial-origin.js`, `local-habitat.js`, `first-contact.js`.
- **Gap:** a normal-speed first opening lasting 60–90 engaging minutes is not established. Local jobs last 12–30 seconds and the first search 240 seconds; those constants do not prove pacing. Do not add delay just to meet the target. Validate decision density and time to contact in an actual opening.

## 2. Eight to twelve finite glacier locations
- **New:** eight connected places, sheltered sediment through coastal detritus, with finite shares totaling the original source budget. Surveys reveal them before connection; cold routes require retained protection, heat or insulation.
- **Evidence:** `LOCAL_PATCHES`, `budget`, `choice`, `localHabitatView` in `local-habitat.js`.
- **Tested:** depletion, cold-route alternatives, discovery before purchase, parent severing.
- **Implemented follow-through:** several connected sources can operate simultaneously through a shared circulation budget; suspended/exhausted sources release their share to the others. Per-source extraction and trace rows remain attributable. **Limit:** geography is a fixed authored graph, not procedural terrain.

## 3. Source, extraction, transport, digestion, usable biomass and energy
- **New:** capped extraction from simultaneous active sources, shared connection transport, held gut material, metabolic yield and cumulative waste. Extraction debits the real site's finite feedstock; only assimilation credits spendable biomass.
- **Reused:** engine reserve, energy supply/maintenance, construction and gathered/spent totals.
- **Evidence:** `localHabitatQuote`, `localHabitatHarvest`, `localHabitatUpkeep`; engine `operatingQuoteAt` and forecast pass upkeep into `bodyOperatingQuote` and maintenance factor into digestion.
- **Tested:** mass conservation, no terrain debit for external meal, no double credit, power-limited processing, thermal maintenance. `physicalScaleView` now includes current node/organ capital, active construction, consumed refit/repair work, one-use prepared hunt capital, and separate nonspendable `heldFoodKg`; it never includes gut contents in available food.
- **Fixed and tested:** regional held-food processing retains upkeep until empty, checks living-body ownership/health and receives the engine maintenance factor. A focused regression confirms zero power or a dead body stops processing without destroying held food.

## 4. Distinct metabolic commitments
- **New:** mixed and thermal cellular strategies plus four adult metabolic tissues. Adult switches consume real biomass and a construction interval; oxygen, retention, throughput, heat traces and upkeep differ.
- **Evidence:** `CELL_METABOLISMS`, `cellularRates`, `LOCAL_METABOLISMS`, local `capacities` and `choice`.
- **Tested:** mixed oxygen fallback, heat effects, paid delayed refit and thermal energy burden.
- **Implemented follow-through:** oxygen delivered by the actual active connected network determines processing. Broken/suspended oxygen routes reduce aerobic performance to its low fallback, while mixed tissue retains a substantial fermentation fallback. **Limit:** selection remains one installed metabolic strategy, not arbitrary independent metabolic organs.

## 5. Incorporation grants usable capabilities
- **Reused/deepened:** neighboring cells and paid adaptation choices. Capability labels expose cold protection, detritus digestion, linked pockets and light assistance.
- **Evidence:** `cellularCapabilities`; local capacity modifiers and cold-route checks use retained traits rather than descriptive text alone.
- **Tested:** digestive adaptation improves actual processing; branching geometry improves transport; protective membrane opens cold paths.
- **Limit:** incorporation is not a branching organ-genome editor. It preserves existing paid adaptation semantics and finite neighbor material.

## 6. Connected anatomy and recoverable damage
- **New:** living parent routes govern downstream supply. Sever/reclaim disconnect routes; reclaim returns half retained investment once. Repair restores connection health. Human search can seal an exposed branch, interrupting downstream extraction without deleting food.
- **Evidence:** local recursive `connected`, `choice`, `localHabitatAction`; `firstHuntThreatenedBranch`, `firstHuntSearchDamage`.
- **Tested:** downstream stop, one-time reclaim, no targeting detached routes, unchanged material ledger on search damage.
- **New follow-through:** paid bypasses connect an outer route directly to the core and survive failure of its former upstream branch. Local digestive/transport/protective upgrades can be reclaimed for half investment once, reducing capacity and upkeep while preserving the gut. Tests cover bypass connectivity, map links, restore and reclaim accounting. **Limit:** these are fixed core bypasses, not arbitrary graph editing or spatially placed individual organs.

## 7. Environmental consequences and recovery
- **New:** cellular oxygen consumption/replenishment, waste exchange, finite prey/competitor/predator pools, trace-driven threat, shelter/geometry defenses. Adult sources deplete; waste slows digestion and can damage outer connections; flushing restores local throughput but leaves evidence.
- **Evidence:** `tickCellularHabitat`, `cellularHabitatFeed`, local `capacities`, `localHabitatHarvest`, flush action.
- **Tested:** cellular bounded accounting and dynamics; adult depletion/flush/damage recovery ingredients.
- **Limits:** each adult source has an authored oxygen property, but the oxygen actually delivered changes with active routes and connection health. Adult competition does not duplicate the cellular predator simulation. Exhaustion with no reserve and no reclaimable tissue still needs an earned-play recovery/death audit.

## 8. Physical evidence versus human knowledge and response
- **New:** local feeding trail/residue, persistent missing-person record, precise witness knowledge, funded scheduled search. Flushed waste and detached tissue create named local residue.
- **Reused:** directorate supplies, known sites, investigation and assault clocks, life-account death receipt.
- **Fixed in this audit:** approach reads extraction rather than digestion output; physical evidence continues accumulating during report/search, once per native response tick; global-exposure-only investigation is suppressed while the matching v2 opening response owns the first body. Mature/legacy investigation remains unchanged.
- **Tests:** local evidence can locate a body with global exposure zero; cleanup cannot erase a death/witness; trace continuation has a direct regression.
- **Implemented follow-through:** persistent per-outlet feeding/residue rows survive movement, aggregate for the existing UI, and reconcile strictly on restore. Burial targets one selected/explicit outlet; search targets a reachable evidenced branch rather than arbitrary high base exposure. Untouched historical hunt records without outlet rows remain valid.

## 9. Meaningful stealth
- **New/reused:** conceal sacrifices intake, reverses approach and sheds trail; paid residue burial, a one-use false trail and retained sensing provide distinct counters. Decoy adds 60 seconds to an existing funded search without refunding it.
- **Evidence:** `firstHuntReason`, `firstHuntAction`, `tickFirstHunt`, `firstHuntEscaped`; existing stance production effects.
- **Tested:** anatomy-aware preparation, persistent witness, paid cleanup, one-use decoy.
- **Gap:** balance of stealth versus early growth needs normal-speed validation. The code's available counters are not proof that all sensible opening builds can afford them.

## 10. Prepared first hunt with real loss and delayed digestion
- **New:** study route then commit 6 kg/one feeder to ambush, or commit 10 kg/two feeders to direct strike. Preparation needs native time and operating anatomy. Letting an unprepared visitor go permits a later approach rather than permanently closing predation.
- **Reused:** one authoritative death/consumption receipt, duplicate prevention, trust/exposure consequences.
- **New material handling:** 45 kg raw recoverable visitor material enters the gut once, not spendable reserve; assimilation loses the selected metabolic waste fraction.
- **Tested:** two preparation approaches, sleeping-organ pause, unaffordable rejection, alive return, receipt-independent material conservation.
- **Implemented follow-through:** a prepared ambush also supports living capture through visitor-custody. Held people are missing, not dead or food; processing alone creates the death/material receipt, and release preserves life but reveals location. The visitor was never a local resident, so resident totals remain unchanged. Custody owns living captive accounting; first contact owns human knowledge and response, without resetting paid search clocks.

## 11. Search aftermath tests earlier anatomy
- **New:** advance warning identifies the most exposed connected outer branch. A successful search seals it; existing repair or switching to an intact route restores intake. A clean local trail avoids damage.
- **Reused:** subsequent armed assault compares real defense and can destroy the identified body; another actual heart permits survival, and legacy bargain remains available.
- **Tested:** damage and warning, repeat resolution cannot damage twice, no extra human death or biomass creation.
- **Limit:** no separate local defender organ counter to inspection sealing. The implemented choices are clean/divert, sacrifice exposure route, repair, then existing defense/relocation. Availability of second hearts before the first attack requires playthrough confirmation.

## 12. Contextual tutorial and direct prose
- **Reused:** persisted opening lessons and automatic pause, decisions and detection strip.
- **New:** explicit source/connection/digestion explanations, costs, disabled reasons, preparation warnings, physical aftermath and human-record explanations.
- **Evidence:** `opening-guidance.js`, `opening-guidance-ui.js`, `local-organism-ui.js`, first-contact v2 view.
- **Implemented follow-through:** `openingLessonMarkup` overrides first-organs, first-senses and first-contact for local lives to teach the local graph, flow bottlenecks, hunt preparation, evidence and delayed digestion. Historical lives keep their existing lessons. **Limit:** these instructions still require browser comprehension testing, not only render assertions.

## 13. Unified desktop and useful mobile interface
- **New:** clickable local map sources and installed-function anatomy open a shared context pane without silently changing feeding or spending material. Simultaneous-source controls, source costs and blocked reasons share that workspace; native organ controls remain in the canonical build list. Living custody has explicit process/release/hold decisions and native consequences. Mobile ordering and supplementary disclosure reduce scroll burden.
- **Evidence:** `local-organism-ui.js`, `app.js` local-body branch, associated styles; first-contact v2 UI.
- **Tested:** pure render contracts, unknown content hidden, only installed anatomy depicted, one canonical dispatch and no decorative duplicate local body.
- **Gaps:** browser visual/interaction acceptance is not supplied by these tests. The SVG is a schematic, not bespoke organ illustration. Failed connections are represented as unavailable links rather than a detailed damage animation.

## 14. No padded waits; safe fast-forward; honest validation
- **Reused:** native microstep Next/Wait paths stop for events and world decisions. Local jobs appear as waitable projects; costs and commitments are real.
- **Evidence:** engine `nextSteps`, project adapter, app wait controls, local job progress.
- **Implemented and tested follow-through:** `advanceMilestones` includes local jobs and hunt preparation; local work is waitable. `tests/local-fast-forward.test.js` exercises Next stopping at actual 20-second organ work and 30-second hunt preparation boundaries, not the five-minute cap. Instant resource grants may test late boundaries but cannot certify opening pacing. No normal-speed 60–90 minute run is claimed here.

## 15. Reuse, regression coverage, compatibility, checkpoints and publish
- **Reused:** old v1 first contact and old lives without localHabitat remain on their prior contracts. Restore validators enforce native material and action histories. Other paths remain present.
- **Tested during this audit:** 49 tests passed across local-habitat, first-hunt, local-organism-ui, cellular-metabolic-strategies and cellular-reactive-habitat. After trace integration, first-hunt separately passed 13 tests. Earlier selected legacy first-contact run passed 9. These overlap and must not be summed into a unique total.
- **Outstanding release evidence:** complete engine boundary regression, actual opening browser check, new checkpoint/catalog fingerprint updates, verified remote revision and live deployment. Historical earned checkpoints are historical evidence, not v0.38 playthroughs.

## Final release status and bounded checks

The parent reports 77 focused tests passing after the full-scope follow-through. Importer and build verification are running; this audit does not turn those pending checks into passes. Earlier counts below describe earlier source checkpoints and overlap; do not add them together.

Implemented and directly inspected:
- simultaneous finite sources under shared circulation, per-source extraction and evidence;
- delivered oxygen loss, weaker aerobic fallback and meaningful mixed fallback;
- actual node/tissue capital, remaining construction/work and nonspendable held food;
- paid bypasses, local organ reclaim, power-limited digestion after regional transition;
- persistent outlet evidence and selective cleanup, evidence-based inspection targets;
- live capture with process/release/hold decisions and authoritative death/material transitions;
- map/source/organ inspection using one context pane;
- contextual tutorial and integrated Next completion-stop tests.

Remaining release checks are evidence, not additional feature scope: finish the current importer/build checks, run the planned desktop/mobile browser acceptance against the finalized revision, verify the checkpoint catalog matches that revision, and verify remote/live publication.

### Pacing remains unproven
The approved 60–90 minute first-human-contact target is not met by a measured new opening in this audit. The prior optimized route was approximately 16 minutes according to the parent’s existing run report; that is not proof of the duration of this expanded route. Do not label accelerated or authored boundary tests as normal playthroughs. No extra timers were added to stretch the result. Measure time to first meaningful choices, local expansion, first contact and its aftermath, along with idle stretches, before making a pacing claim.

### Focused evidence history
- 49 tests passed in the initial five-module audit (local habitat, hunt, local UI, cellular metabolism and reactive habitat).
- 2 authored engine boundary tests verified held digestion does not create an approach and physical extraction is attributed once.
- 30 local-habitat/hunt tests covered bypass, reclaim, regional power, branch damage and related accounting at that checkpoint.
- 5 dedicated physical-scale tests verified local capital, committed work, held food and hunt preparation without duplication.
- 21 hunt/engine plus 9 selected legacy tests passed after persistent outlet evidence and custody response integration.
- The later parent-reported 77 focused passes include further integration. These counts overlap and are not an aggregate suite total.

These are module and authored boundary checks. Historical earned saves remain historical evidence, not newly earned v0.38 campaigns. Browser acceptance, deployment identity and long-form pacing require their own recorded results.

## Completed release acceptance, 2026-10-23
- Focused integration: 79/79 passed, then the additional sticky-header UI regression passed in the 14/14 UI set (80 distinct current tests across the selected integration set).
- Build and cached save import checks passed. Six matched-runtime hunt checkpoints import exactly; targeted outlet cleanup evades the same search that locates the naive policy.
- Browser run 39932984488 passed 14 authored desktop/mobile checks at 1440/390 pixels, zero page errors and no horizontal overflow. All 14 screenshots reviewed. Measured action-to-saved-state samples: 61–98 ms, not a general framerate benchmark.
- Initial browser run exposed import synchronization and map hit-target issues; fixed. Visual review also fixed the oversized pinned preparation block.
- Complete evidence and exact source/recipe hashes: docs/qa/early-organism-browser.json. Publication reuses this evidence instead of repeating a broad campaign suite.
- Remaining design limits: schematic anatomy, fixed graph with paid core bypasses, whole-body metabolism strategies with mixed fallback, long mobile pages and dense action descriptions. No normal-speed 60–90 minute campaign claim.
