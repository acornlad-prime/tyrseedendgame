# v0.28 progress

2026-10-19 20:29 UTC: initial implementation of all four owners, interface and schema 29 engine hooks merged. Focused native integration has passed; full browser release and final cross-owner acceptance remain pending. Public page is still v0.27.

| Work | Implemented | Integrated | Exercised | Published |
| --- | --- | --- | --- | --- |
| Cities, independence, promises | Yes | Yes | Focused native + release gate | Yes |
| Body specialization, dissent, aftermath | Yes | Yes | Focused native + release gate | Yes |
| Occupation administration | Yes | Yes | Focused native + release gate | Yes |
| Recurring human lives | Yes | Yes | Focused native + release gate | Yes |
| Progressive UI | Yes | Yes | Focused native + release gate | Yes |
| Engine and save migration | Yes | Yes | Focused native + release gate | Yes |

Decisions and scope substitutions must be recorded here, with any remaining gaps stated plainly.

## Recorded adaptations and known checks

- Younger-person arc follows an established younger adult through actual work handovers, not invented childhood or elapsed years. Harbor shifts can speak collectively where no individual dockworker is established.
- Initial UI has 37 focused checks passed; Body13 and Occupation20 focused checks passed. Integration47 focused checks passed. These counts overlap, and do not imply a complete campaign playthrough.
- Cities13 current and CivicPowers32 adjacent checks passed in the owner worktree; final fix commit pending merge. An unrelated old institutions-quote fixture fails before city code because its handbuilt access record lacks siteIds. It is not counted as a pass or being broadly migrated.
- Narrative copy is being revised to remove developer-facing accounting language from human scenes.

## Release candidate, 20:43 UTC

All eight features are integrated, including final prose and native civic-work admission fix. Focused genuine allocator scenarios completed independent provision, promises, body reconstruction, occupation inspection, scientist service, internal accord, habitat aftercare and safe withdrawal with strict reloads. A bounded static review found historical correspondence incorrectly tied to a cohort’s current address; a focused paid-evacuation regression now passes after the historical-source validation fix. All 24 Lives tests pass.

The local browser-fixture preflight passed for all four new owners and the existing representative scenarios; no local browser was launched. Source build passed. The release gate is bounded to 11 current/native/save/UI suites and 16 browser scenario groups at two widths. Public deployment remains pending. Local view samples showed no material earned-save slowdown (115.8 ms versus 128.1 ms baseline); these are read-only samples, not human pacing certification.

## Published 20:49 UTC

Runtime commit 3de119565ec324d075b3fb52779dc7dd742374d9 (local 504c7fb), schema 29. GitHub run 39321847142 passed 152 current release checks in 33.44 seconds, 32 interface scenario groups at 1440/390 widths, and deployment. Public page served accepted assets/ca0578a1a721b810. Browser evidence artifact 12219869411 includes all four new owner controls, paid outcomes, exact save/reload, no runtime errors and no audited accessibility violations. Root inspected city mobile and Lives desktop screenshots.

A presentation follow-up corrects the footer version label and a few remaining technical city descriptions. No simulation rules changed. It also captures the new inline story before its choice, in addition to the already verified outcome.

### Presentation follow-up check selection

Run 39323041389 did not deploy: the default app-change selector selected legacy source-slice and handbuilt fixtures (211 passed, 11 failed), including the obsolete assertion that the footer must remain v0.27 and mocks missing current renderer dependencies. The accepted v0.28 game remains live. The shared app selector now explicitly uses current composition, navigation, native smoke and browser-contract checks, while retaining the full representative browser gate for every app edit. Obsolete fixtures remain available for explicit historical-suite maintenance; they are not silently reported as passing. The version assertion is updated to the package version and the browser now checks the displayed footer too.

Run 39323898993 exposed the same legacy fanout through the shared browser runner itself: 54 checks passed and one obsolete evolution fixture failed before its assertions. The runner now has the same explicit current-contract selection as the shared app. The retry uses the existing browser-only release mode, which rejects runtime changes and still runs real desktop/mobile acceptance before deployment.

## Final presentation deployed, 21:11 UTC

Run 39324977407 passed its bounded browser-contract checks, all 32 desktop/mobile scenario groups, and deployment. Accepted runtime commit: abb0c61aaffa7b53186e890e626df73a6f8112af; public assets: 98e11b9061297f1f. The public app now includes the correct v0.28 footer. Artifact 12222385868 preserves the inline scientist scene before a choice as well as paid outcomes. Root inspected the narrow-screen story: readable text, costs and unavailable-choice explanation fit without horizontal overflow.

The intermediate browser assertion failed only because rendered CSS uppercased V0.28; the check now compares case-insensitively. No simulation rule or save logic changed during presentation retries.

A preserved public-browser schema 28 export at elapsed 11518.5, ending “Begin beyond her reach,” was restored through schema 29. Every preexisting state field was unchanged after removing the four neutral new owners and version field; current-schema roundtrip was exact. This was an offline check of the preserved export, not a live browser reset or change to the player’s life.

All eight approved additions are implemented, integrated and published. No remaining release blocker. Full branch-by-branch campaign pacing remains outside the bounded verification claim.
