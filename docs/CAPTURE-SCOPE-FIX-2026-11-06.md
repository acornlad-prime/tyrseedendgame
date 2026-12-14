# Connected-sector capture defect fix

## Scope and source evidence

The capture preview used the whole theater's eligible population. The actual transfer used `planetary-sectors.js`'s `personSlices`, which treated a roundup without a target sector as a coast-only assault. `roundupTick` paid requested person-work fuel before a zero-person source result and retained all accumulated credit, so repeated failed transfers exhausted fuel and caused automatic withdrawal.

The 1333:32 browser export (3,417,082 bytes, SHA-256 `de23a04686861c82997a9ae1d0ce4bc69677afeed38ca3473b443975e49075d3`) contained operation `planetary-assault-2310`. Its 952,770,920-person preview conflicted with zero actual eligible coastal people. The 36,940,803 coastal residents were claimed military personnel; eligible residents were in the river and interior sectors. This information was inspected only to diagnose the authorized defect, not used as hidden gameplay strategy.

## Changes

- A shared connected-held-component source helper now bounds both the theater capture quote and roundup source debit. Local military claims still subtract from each sector; disconnected sectors cannot supply people. No save-schema reconstruction, new population or retroactive reimbursement is introduced. Existing active orders use the same current source resolution on each native tick.
- The synchronous canonical population transaction runs against the prechecked fuel-limited count. Person-work fuel is debited only for its actual successful people. Existing guard upkeep remains charged. Zero/rejected transfers retain any existing custody, or return empty guards with a visible reason. A fuel shortfall after the synchronous precheck fails loudly rather than silently granting work.
- Withdrawal receipts retain the actual operation reason, and the existing consequence report shows it. Historical receipts without a reason retain their old fallback copy.

## Focused reusable scenarios and coverage

Six authored cases in `tests/planetary-war.test.js` cover connected-source/quote agreement, military protection, disconnected residents, zero/rejected/clamped transfers, visible reason propagation, and plain/armored minimum-fuel custody. No earned campaign was authored, reconstructed, overwritten or imported. The maintenance manifest maps the three changed source modules to these focused boundaries. Earned full capture completion and integrated browser acceptance remain explicit coverage gaps for the coordinated continuation, not claims from this module check.

Passing commands:

```
timeout 45s node --test --test-name-pattern='roundup connected-sector|roundup zero-person|roundup rejected|roundup clamped|roundup connected-fix' tests/planetary-war.test.js
# 6 passed

timeout 45s node --test tests/planetary-sectors-v061.test.js
# 14 passed

node scripts/check-campaign-content.mjs src/planetary-war.js src/planetary-sectors.js src/planetary-news.js
# No unmapped source modules; specific documented authored-module exemptions.

timeout 45s node --test --test-name-pattern='catalog keeps|archive substitution|affected selection' tests/campaign-checkpoint-catalog.test.js
# 3 passed

timeout 60s npm run build
# release 0.65.0, assets/fdc0c86c484d95ea, three bundled ESM entries.

git diff --check
```

## Exact export checks (read-only)

Both the 1333:32 export above and the later 1348:32 export (3,420,074 bytes, SHA-256 `6f3e0f82cbc6d45d1dd8bfe24df2037f009182121a44e2ff1146799bd9d7476e`) passed `restoreGame(structuredClone(raw))` deep equality to raw, JSON serialize/parse plus a second full restore deep equality, and `planetaryMetabolismProof(...).conserved` under the fixed source. The proof did not mutate either state. Native floating-point balance errors were 140.359375 kg and 157.21875 kg, respectively, within the existing scale-aware tolerance; no normalization was applied.

A separate disposable in-memory 0.25-second **war-module** tick of the first export captured 2,083,333 people, charged 416,666.6 kg person work plus 150,000 kg guard upkeep, left all 36,940,803 coastal military residents unchanged, and kept the order fighting. War restoration and metabolism conservation passed afterward. This is isolated module diagnostic evidence, not an earned full-engine continuation or browser result. Its result was not written or imported.

## Pre-existing focused-suite failures

The broader name filter below selected 10 existing cases on the unchanged base `5cf34fc`. All 10 already fail there, as well as with the patch:

```
timeout 45s node --test --test-name-pattern='roundup|unfunded custody' tests/planetary-war.test.js
```

Nine hit `Sector materielUnits does not match its finite human owner` at final validation because the old shared fixture exhausts aggregate pilot banks without matching sector debits: controlled-territory custody, unfunded custody, household roundup, and plain/armored fuel-minimum tests at 800, 368.92835358597955, and 4.8 seconds. The tenth, `roundup fuel quote uses actual318 armor and current323 support without altering successful history`, fails the old checkpoint's initial restore deep equality. The six new cases use a narrowly scoped valid source fixture instead of changing unrelated historical fixtures.

`timeout 45s node --test tests/campaign-checkpoint-catalog.test.js` yields the same three passes/five failures on the unchanged base and fixed source. Four old checkpoint cases (proposal, stellar consent, probation, mass-arrival) fail compatibility deep equality with newer neutral owners; `new warfare obligations retain cached scenarios and name narrow native/browser proofs` fails its pre-existing scenarios-nonempty expectation. The relevant read-only mapping/selection checks pass separately. No full suite or broad historical migration was run.

## Delivery boundary

Local source fix and focused validation only. No remote push, live checkout edit, live campaign mutation, browser restart, or import was performed by this worker. Integrate only after the coordinator protects the current native save. No spent fuel or people are retroactively restored by this change.
