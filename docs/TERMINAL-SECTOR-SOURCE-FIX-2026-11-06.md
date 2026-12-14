# Finite terminal sector source: 6 November 2026

Implemented in an isolated checkout of 260adb01e1a7d8e242ca0398b5aff00fa326d882. No campaign file, live checkout, browser state, or remote branch was changed by this work.

## Observed defect and scope

The China coarse source held 2.169039934873581 kg. Its sector partition held 0 / 0.22025609016418457 / 2.442703515291214 kg. The tiny remaining controlled area was instead in the zero-stock coastal sector. Independent accumulated subtraction left these still-valid ledgers out of alignment near depletion. The ordinary per-sector minimum of stock and remaining-area density was therefore zero, despite a supplied, fully secured source and an admitted paid standing order.

The existing aggregate terminal predicate did not apply: this was not a frozen positive stock offset, and the aggregate remainder was slightly larger than its strict surface threshold. Merely removing the sector stock cap would debit area beyond a sector's existing partition bound. Clamping the canonical area debit would instead break the authoritative theater kg-to-area conservation identity. Neither approach is used.

## Changes

- `planetarySectorTerminalSource` proves all sectors fully secured and terminal within their existing stock/area reconciliation rules. It retains selected-source scope and checks that the exact canonical area debit fits the existing partition proof. It creates no stock or area, resets no balances, and changes no restore tolerance.
- Controlled availability and actual sector debit use this same proof. Actual stock is removed only from selected sectors. For this terminal case, the canonical area debit is allocated separately within existing partition bounds, because the rounded kg and area residuals can be in different sectors. Historical counters are not rewritten.
- The theater terminal access path admits the proved sector case only with valid canonical theater/native source arithmetic and full theater control. Actual withdrawals remain capped by requested kg, selected sector stock, theater stock, and available unprotected native stock. Normal partial-control and bulk harvesting are unchanged.
- Paid setup, upkeep, processing work, fuel, output partition, and receipts remain the existing native metabolism code. A currently paid stalled order resumes without replacing it or charging setup again.

## Inputs and provenance

Immutable export 1869:38.25: SHA-256 `416def32eaf85d7babeecf34237d28ec06939f316053f483aa61e4981f4c7178`.

Immutable export 1874:20: 4,564,559 bytes, SHA-256 `bf66a6b4c57c03a1d80fd28d1054e864e3d813127e357cf625ad65708976bf50`.

All mutations occurred only in disposable in-memory test copies, never imported into the game. The 1874 input's existing active harvest completed on one native quarter-second metabolism step, debiting exactly 2.169039934873581 kg. The order's original start and setup charge were preserved. Both inputs passed unchanged full restore, JSON roundtrip and metabolism conservation before the test; paid output passed these again afterward. Direct source-debit tests do not claim a metabolism outcome, because their callers intentionally do not credit biomass.

The reusable test includes authored numerical unit boundaries, explicitly not earned progression. Optional exact inputs are supplied with `TERMINAL_SECTOR_EXPORT` and verified using `TERMINAL_SECTOR_SHA256`. Input paths are environment-specific; copies are not checked into this patch. Browser acceptance remains a separate integration step.

## Focused validation

- `TERMINAL_SECTOR_EXPORT=<exact-export> TERMINAL_SECTOR_SHA256=<sha-above> timeout 45s node --test tests/planetary-sector-terminal-source-v065.test.js`: 6 pass on the 1874 export. Four initial cases also passed on the 1869 export; the later active-order test is applicable to the 1874 export.
- `timeout 45s node --test tests/planetary-sector-stock-precision-v065.test.js tests/planetary-sector-stock-owner-precision-v065.test.js tests/planetary-sectors-v061.test.js`: 21 pass, 4 optional historical-export tests skipped.
- `timeout 45s node --test --test-name-pattern='terminal real stock|sub-ulp terminal' tests/planetary-theaters.test.js`: 2 pass.
- `node scripts/check-campaign-content.mjs src/planetary-sectors.js src/planetary-theaters.js`: no unmapped source, focused authored/exact-input exemption recorded.
- `timeout 60s npm run build`: pass, release 0.65.0, asset fingerprint `ab73fab0ecacfa85`.
- `git diff --check`: pass.

Baseline source 260adb0 on a disposable 1874 copy reproduces zero processed, unchanged 2.169039934873581 kg, enabled order, and “The finite ecological source refused this withdrawal.” after a quarter-second metabolism tick. The patched same-order continuation regression fails on that behavior and now passes.

`tests/planetary-terminal-residue-v045.test.js` has six failures before the changed behavior: its shared historical earned fixture fails `restorePlanetaryAwakening` with “situated tissue, exports, work or sustained integration do not reconcile.” The first failing restore was rerun against unchanged live baseline and fails identically. No unrelated fixture migration or full suite was attempted.

## Limits

This fixes only proved fully secured terminal sector residues. It does not make disconnected, partially secured, protected or nonexistent sources harvestable. It does not reconcile arbitrary corrupt accounts or guarantee every possible historical rounding divergence. The named-source quote/commit race diagnosed separately is not changed. No publication or browser integration is claimed by this patch.

## Follow-up: unavailable terminal orders at 1878:33

The next real gameplay checkpoint exposed distinct cases: Amazon, Congo, Andes and Mexico have empty continental sources but tiny recorded theater mirrors; Australia has a positive theater/native trace but zero stock in every sector. The source debit correctly refuses all five. They must not be made into food by creating sector/native stock or crediting unprocessed material.

The follow-up adds a read-only classifier for fully secured terminal surfaces, valid theater/native arithmetic, and a residual within the unchanged per-theater ending resolution. It requires either an exactly empty native source or a proved terminal sector partition with exactly zero total sector stock. Protected or temporarily inaccessible nonempty material does not qualify. Named sources and retained native-source orders are untouched.

Repeat harvest quotes reject these unavailable traces before setup payment. Existing coarse standing orders disable with an explicit recorded-rounding-residue/no-material-harvested reason. Their original limit, processed amount, setup cost, start time, source balances and ledgers remain unchanged. They are stopped, not marked fully processed. No food, tissue or source receipt is created. Normal body maintenance still applies.

Existing ending logic already uses `planetaryWorldSourceExhaustion.theaterComplete`; each of these five balances is below its existing `max(1 kg, 64 * Number.EPSILON * initialStockKg)` threshold. Their combined contribution is also below 1 kg. No ending prerequisite, threshold or source balance was changed. This statement concerns only the five reported traces, not unrelated completion requirements.

Exact input: 4,560,418 bytes, SHA-256 `19603673d167e16121fc85e6c985dcb57a2344ff359a83d440de7c36e7f3ded0`. The five observed sources alone were inspected for diagnosis. The test runs native metabolism on disposable copies and validates full restore and conservation without importing or writing the input.

Follow-up validation:

- `TERMINAL_ORDER_EXPORT=<exact-1878-export> timeout 45s node --test tests/planetary-terminal-order-outcome-v065.test.js`: 6 pass, covering all five cases plus unsecured/bulk/unbalanced/executable denial variants. Each quoted/action rejection leaves all state unchanged. Native tick preserves every relevant source/native/sector balance and processed amount, produces zero added ecology input, and survives full JSON restore.
- Re-run the six `planetary-sector-terminal-source-v065.test.js` tests with the exact 1874 input/hash above: 6 pass. Real executable China source still processes normally and its already-paid order completes.
- `timeout 45s node --test --test-name-pattern='standing paid harvesting|starvation stops powered harvesting' tests/planetary-metabolism.test.js`: 2 pass, preserving normal paid harvest and resumable control/supply failures.
- Mapping and isolated build are required again for the follow-up; no full suite or historical fixture migration.
- Follow-up mapping: no unmapped source. Follow-up build passed with fingerprint `cdc7427328513039` (release 0.65.0); `git diff --check` passed.
