# Regional cleanup staging and source-sized setup

Implemented from the v0.66 integrated head `19e5f07`. This is a new explicit balance rule and a scoped extension of the existing standing-harvest coordinator, not a correction to previously invalid accounting. No live campaign was resumed, edited, reconstructed or given resources.

## Actual changes

- The selected theater has a staged known-source list with native feeding setup/work-fuel estimates, access blockers, protected-person counts, and pointers to existing local reviews. Unknown contacts are counted without revealing names or stock. Gross source is not promised reserve yield. Conquest, garrison, capture, upkeep, later supply and currently blocked feeding are explicitly excluded from the partial feeding subtotal.
- The existing global organized-resistance gate remains intact. Before that gate passes, the planner exposes ordinary explicit local reviews. Afterward, the player can authorize only the listed source keys in one theater instead of the existing world-wide order. The existing coordinator still pays native actions one at a time, every ten native seconds. No new material owner, instant travel, free tissue, capture, consumption, discovery or territorial outcome is introduced.
- Regional authorization stores the exact known source list. Future discoveries and other theaters do not join it. It does not invoke global preservation-policy changes. Existing custody policy applies; protected identities and preserving source remain separate decisions. Story decisions pause new commitments. Existing conflicting orders outside the list block coordination rather than being replaced. Stop uses the native owned-order cancellation and real return journeys.
- New finite feeding setup uses the entire remaining source, not the requested cap. Let B be the old mobile-body setup fee, S the source kg and P the body's unmodified native processing capacity per second. New setup is `min(B, max(0.1 kg, B × min(1, S/(30×P))))`. The floor never raises the previous fee of a tiny body. Bulk sources keep their original fee. Setup pricing does not reserve additional anatomy or grant extra throughput; its tissue figure is a cost basis for deploying the smaller feeding line.
- The actual native commitment burns this fee from the same local fuel account. Whole-body upkeep, the existing 30-second start margin, source access, shared work, processing fuel, actual digestion yield and every conservation ledger are unchanged. New setup never refunds a previously paid fee. Splitting a source pays the same first setup against its full remainder and another positive fee for subsequent replacement orders.

## Exact current checkpoints

The existing, immutable inputs remain at their original tracked paths:

- `artifacts/browser-checkpoints/sha256/bf66a6b4c57c03a1d80fd28d1054e864e3d813127e357cf625ad65708976bf50/save.json`: earned 1874:20 export, 4,564,559 bytes. China has 2.169039934873581 kg executable source. New setup is 0.17378792870037169 kg rather than the old 2,892,529,688.180505 kg mobile-body fee. Processing needs another 0.01735231947898865 kg fuel. The existing 2,603,276,719.3624544 kg start-maintenance margin remains required, not charged as setup. One native metabolism microstep consumes exactly the source and restores exactly. Splitting into 1 kg plus the remainder pays 0.2737879287003717 kg total setup and cannot duplicate source.
- `artifacts/browser-checkpoints/sha256/095c90b11b28bb51091a09881e7585dc4d33eaf0ef352b255123e3a37d13fbd3/save.json`: earned 1889:21 export, 4,622,621 bytes. Saltfront's 50,000 kg named source quotes 172.01123316611648 kg setup instead of the old 259,930,624.80470425 kg fee; 400 kg processing fuel is separate. Its exact arrived garrison and local affordability gates remain. The regional planner displays before global resistance is broken, but standing execution stays unavailable. The remaining coarse numerical traces still refuse new harvest.

Both input hashes are asserted and restore without mutation before tests. Mutating checks use separate disposable in-memory copies, with no campaign continuation or ending claim. New output preserves native full-save roundtrip and metabolism conservation.

## Reusable focused coverage

- `tests/planetary-regional-cleanup.test.js`: eight authored, sector-aware native owner scenarios. Covers source-size floor and bulk fee, splitting, repeated charges without early yield, source snapshot and discovery, regional scope, skipped global policies, paid garrison delay, story/outside-order stops, cancellation, strict owner restore and UI disclosures. Initial abundant banks and mature anatomy are explicitly authored, not earned pacing.
- `tests/planetary-cleanup-checkpoints.test.js`: four current immutable-checkpoint tests. Covers exact terminal debit and full restore, split-source fees and no repeat harvest, named access/local costs and selected-region plan gating. It reads the two original tracked checkpoint paths above; sparse checkouts must include them.
- Existing `tests/planetary-sector-terminal-source-v065.test.js`: six tests passed with `TERMINAL_SECTOR_EXPORT` set to the bf66a6 input and `TERMINAL_SECTOR_SHA256` to its exact hash. Existing already-paid orders keep their original setup and can finish without replacement.

Final focused validation: 31/31 tests passed across the two new files, `planetary-cognition-preview-v045.test.js` and `planetary-operations-ui.test.js`. A subsequent rerun of the 12 new tests after the final copy/scope refinement also passed. `npm run build` passed with assets `0ccded55ce3d49ad`.

The obsolete `planetary-harvest-command.test.js` fixture fails its precondition because its old global industry-damage setup does not remove China/Australia sector industry. The first failure was reproduced unchanged on `19e5f07`, before this change. Its two untracked historical artifact tests are also unavailable. The older `planetary-terminal-residue-v045.test.js` input fails current awakening restore before reaching harvest behavior. These were not migrated or presented as passing; current immutable exports replace that coverage for this change.

## Remaining scope

The plan does not calculate a guaranteed all-in future conquest/garrison/custody price or fixed completion time. Costs depend on future actual losses, available anatomy, travel, policies and shared work, so the subtotal remains explicitly partial. Unknown contacts and protected identities are not automated. This change does not open pre-defeat standing cleanup, rewrite old fees, fix unrelated old fixtures, prove full fresh-campaign pacing or establish browser acceptance. Final combined browser/release validation remains the release coordinator's separate checkpoint.

## Follow-up: exact regional progress

The read-only standing-order view now carries `regionalProgress` independently of the unchanged world `complete` proof and world totals. It reads only the stored source keys and reports each recorded stock, resident, captive and displaced account. Positive fractions below one kilogram remain nonempty; missing native accounts cannot clear. Protected residents are included once within the resident count, with their existing native identity outcomes or separate decisions explicitly preserved. Strict source-account emptiness is not a claim that protected people should be consumed.

Current feeding/processing orders, paid capture/combat duties, garrison deployment/return/stationing, garrison fuel shipments, listed-site cargo and incoming local-body supply are shown separately. Matching native targets, reservation IDs and shipment destinations determine relevance, not historical command counters. Return time subtracts actual paid travel progress. Loading and remaining travel are separate; arriving material is never presented as a delivered credit. Incoming support for the selected body is labeled as supporting supply rather than attributed to a specific source or this controller's ownership.

The headline distinguishes remaining work/decisions, waiting for native duties, empty listed sources with duties settling, empty listed sources, stopped authorization and cancellation in progress. Empty sources do not auto-stop the order or withdraw paid garrisons. Readout and rendering issue no commands, mutate no balances and change no custody or source-resolution rule. Native control decisions and pending orders remain unchanged.

Focused follow-up coverage adds seven reusable cases to `planetary-regional-cleanup.test.js` and one integration-render case to `planetary-invasion-ui.test.js`. The latter asserts the local exhausted headline can coexist with incomplete world readiness, continued authorization and historical command counts. New authored projection boundaries are explicitly not native outcomes, earned checkpoints, or resumed campaigns. Actual native garrison creation/cancellation also retains owner conservation and exact restore checks. Current immutable checkpoint tests remain unchanged.

Follow-up validation on the isolated `baa985c` base:

- `timeout 45s node --test tests/planetary-regional-cleanup.test.js tests/planetary-cleanup-checkpoints.test.js tests/planetary-operations-ui.test.js`: 32/32 passed.
- `timeout 30s node --test --test-name-pattern='regional status headline' tests/planetary-invasion-ui.test.js`: 1/1 passed, including stopped regional visibility while global resistance remains. The unrelated historical UI cases were not run.
- Final `npm run build` passed with assets `fbed1a6048a4bb7a`. Browser acceptance and integrated-source validation remain separate coordinator steps.
