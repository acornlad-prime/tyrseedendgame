# v0.21 — Lives with consequences

Approved 18 October 2026, 23:23 UTC: the narrative pass and all five proposed expansions. The starting point is published v0.20, source `4282d0de93a2091ccf1943e69710544f59448a86`, with the live existing save verified. GitHub upload and Pages publication remain authorized.

## Goal

Make the campaign feel like a connected life: people develop distinct voices, minds pursue their own purposes, places impose different choices, and consequences return through relationships. Preserve the working simulation and make it easier to understand. No disconnected award buttons or invented material achievements.

## Work inventory

1. **Narrative cohesion.** Edit the existing campaign for distinct Ilya/Sora, Mara, variant Bracken and Mother voices. Conditional callbacks reflect death, consumption, rights and kept/broken promises. Remove repeated lessons and bookkeeping from dialogue. Build Mother's motives toward meaningful answers; lead each ending with relationship, cost and inheritance, keeping its full factual history in a disclosure.
2. **Generational stories.** Four three-stage arcs per eligible actual daughter/descendant: voice, inheritance/promise, boundaries, and obligations between minds. Distinguish materially founded descendants from entrusted bodies. Choices change actual paid commitments, rights or consent; later stages wait for the resulting world.
3. **Rival lives.** Three long-term purposes for Bracken and real independent offspring: refuge, outward settlement and shared memory. Visible goals affect existing paid actor planning; outcomes alter priorities. Relationships allow bounded reciprocal help from actual surplus. No duplicate AI economy or fictional extra seedlings.
4. **Distinct places.** Deepen starting environments, Earth regions and offworld destinations with distinctive society/ecology arcs, mutually consequential ways to inhabit them, and later reactions. Local costs, finite habitat stock, space, production and maintenance feed the shared simulation.
5. **Internal politics.** Resident constituencies organize around services, work, representation, shelter and departure. Government forms change available negotiation and coercion. Strikes affect actual production; departures use real population/cohort journeys. Institutions pay for their own commitments from their own reserves.
6. **Middle-game crises.** Six three-stage branching situations connect existing characters and systems across Acts II–IV, with later consequences. Optional correspondence remains nonmodal. Only genuine physical urgency warrants a deadline; paid work must complete before its success is narrated.

## Integration contract

Root save advances to schema20. The existing schema19 and older worlds migrate with empty new histories, never fabricated completed arcs. New states are `campaignLegacy`, `campaignRivals`, `campaignFrontiers`, `campaignResidents`, and `campaignCrises`.

Each module exports create/restore/action/tick/view/history functions and a progressive interface panel. Common action prefixes are `life-legacy-`, `life-rivals-`, `life-frontier-`, `life-resident-`, `life-crisis-`. Views are pure. Ordinary command validation remains authoritative for consent, funding, anatomy, journeys and population. Specialized effects participate in shared allocation/upkeep instead of a parallel resource ledger.

Rival agenda updates precede the existing actor planners; all reviews/commitments are bounded. Existing paid work remains the sole owner of its construction/economic consequences. Other modules can read each other's stable history but must not form import cycles or depend on an optional new feature to start.

Root owns shared engine, save lifecycle, shared effects/allocation, primary navigation, ending disclosures and combined acceptance. Workstreams own isolated modules and small coordinated hooks.

## Delivery sequence

- [x] Scope and ownership established; v0.20 published and actual live save preserved.
- [x] Narrative pass and five systems implemented with visible controls.
- [x] Shared simulation, UI, history and save integration complete.
- [x] Short connected scenarios exercise the new choices and consequences.
- [x] Desktop/mobile interface and prior-save migration verified.
- [x] GitHub source checkpoints preserved; main/Pages publication verified.

## Validation and backups

Use relevant focused checks while developing. Routine CI is change-aware; the full thousand-test suite is an explicit manual decision, not a milestone ritual. One combined interface pass after integration; only rerun affected checks for corrections. Track actual causes when a gate fails. Label prepared fixtures separately from earned campaign evidence. Do not call an implemented module a completed player experience until it is integrated.

Commit and back up meaningful checkpoints to a development branch, including incomplete work clearly labeled as such. Keep main playable; publish the combined release once its relevant gates pass. Record intentional placeholders and unresolved design decisions rather than silently cutting scope.


## Integration checkpoint — 19 October 2026, 00:35 UTC

All six workstreams are merged. The editorial pass revises 23 campaign bodies, five outcomes, 24 continuing relationship scenes and 24 quiet/earned-return scenes while preserving all 85 original scene identities and mechanical effects. Family correspondence has four three-letter arcs per eligible mind. Rivals have three materially funded purposes and adjacent reciprocal aid. Ten places have twenty initial choices and twenty later responses. Four resident constituencies have twelve issues, real production stoppages, civic investments and physical departures. Six middle-game crises have three stages and verified work receipts.

Root integration includes schema20 migration, shared frontier attention/power/upkeep/terrain/feedstock, resident effects on the existing industry split, rival reviews before the existing planners, exact successful-project callbacks, optional work waiting and ending histories. A 144-test focused combined pass finished in 6.64 seconds; eight root initialization/migration checks passed. A separate read-only audit exercised a full frontier commitment/development using the public engine with 285 native round trips. It found one minor aggregate-spending omission for a daughter-funded repair; that was corrected with two focused regressions.

The full source checkpoint at local 33f95b5 was verified on the development branch as 2bb7fbd8e732b8ad4dc59c264b76148264534abb. Later UI/acceptance edits remain development work. Main still runs the verified v0.20 release.

## Additional owner-requested quality pass

On 19 October, 00:22–00:31 UTC, the owner requested a readable, gradually unfolding interface and plain-language explanations. The supplied 1920×1080 screenshot showed four origin choices squeezed into three narrow columns inside a 560px dialog, tiny low-contrast text and a clipped start area. A later quote explained automatic network reserves despite the player having just started and having no shipments.

- [x] Widen the origin picker, use readable summaries and a clear reachable start control; support narrow screens.
- [x] Hide distant goals and mechanics until actual progress makes them relevant, while preserving started work and existing history.
- [x] Show only current costs and practical next steps; keep optional rules under a clear disclosure.
- [x] Review common tooltips, warnings and blockers for plain language and correct context. Do not replace jargon with an equally irrelevant explanation.
- [x] Inspect fresh-start screenshots and exercise early→late reveals in the combined browser check.

Shared helper changes use explicit small dedicated suites instead of importing every dependent campaign test. The measured release selection fell from 81 to 36 files before the interface pass; the selection itself is not a test result.


## Published — 19 October 2026, 01:11 UTC

Published source: `c32b9db7ebc1be9178bd1141305436191d83df10`. Runtime asset directory: `42d5480fbbbc59f6`. [Release run](https://github.com/acornlad-prime/tyrseedendgame/actions/runs/39183612073) passed focused checks, browser checks and Pages deployment. The prior broad changed-file checkpoint ran 691 relevant checks in 84.3 seconds; five outdated prose/schema expectations were corrected and the affected 37 checks passed. Subsequent corrections ran only relevant files, not the full suite.

Final browser evidence contains 52 interaction sequences and 66 accessibility audits with zero reported violations, at 1440 and 390 pixels, plus the 1920-pixel origin layout. Desktop and mobile screenshots were inspected. Fresh navigation/goals hide distant systems; starting costs do not explain nonexistent shipments. The origin picker uses wide cards, concise summaries, larger text and a persistent start control. The copy pass covers fourteen UI modules and retains detailed mechanics behind disclosures.

The five new module flows each exercise a consequence through real interface controls, then export and reload the native state. Existing/new endings preserve their factual ledger in a separate disclosure. An agreement-help link was corrected to the actual relationships screen. Text-only browser assertions were aligned with the revised labels and CSS capitalization; payment, ownership and state assertions remain intact.

The real pre-update Undertow life was exported from the public page before and after deployment. Its ending, sites, elapsed time, statistics, gathered total, late-game state, fleet, campaign, descendants, settlements and previous finale history were exactly preserved. The live footer and script URL matched v0.21 and the exact asset directory; a second reload retained the migrated life. Export SHA-256: `27abceb4f9281e5bb4e9a3593e37907574b1fb012acc2802deb11d44893fabb7`.

The approved narrative, five expansions and subsequent readable/unfolding/plain-language quality pass are complete. This acceptance records implemented and exercised behavior; prepared scenarios remain identified separately from the earned opening and existing live campaign.
