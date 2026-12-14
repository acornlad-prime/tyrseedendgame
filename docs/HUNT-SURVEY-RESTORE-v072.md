# v0.72 earned hunt-survey restore

## Defect and bounded change

On parent `7fb54548216c943e2c107d40c48d4dedcf31849e`, the unchanged earned survey-complete terminal below fails both the hunt validator and full `restoreGame` with `Invalid planetary hunting encounter or source/material journey.` The focused positive regression was run before the fix and failed at this exact hunt boundary.

The native survey accumulated `287999999.9999933` work-kg while its sixty supplied seconds and surviving tissue imply a lower bound of `288000000`. The difference is approximately `0.0000067` kg. Its six source-loan work receipts total `288000000.00000155`, and the surrounding validator already accepts their floating-point difference using its conserved-owner `near` comparison.

Only the minimum survey-work comparison now uses that existing tolerance: `max(1e-7, max(recorded, required) * 1e-10)`. At this boundary it is `0.0288` kg, one ten-billionth of the required work. A `0.0576` kg shortfall, a one-kilogram shortfall and larger deficits are rejected. This is validation only: no work, time, source payment, fuel, tissue, people, reveal, or capture is added or rewritten. The upper bound against total paid work, all source-owner checks and all time/reveal/material rules are unchanged.

## Immutable earned boundary and provenance

- Terminal: `docs/qa/decision-pass-v069/after/final-hunt/terminal.json.gz`.
- Compressed SHA-256: `6e33768d4e3ae1c369a30e9ee1c09f736775fe2033ee5725c587fe2f6acac8c7`.
- Decompressed state SHA-256: `68209642d35f19f3739b203f55a9914dc9f6ddf6147939da6f886215658f8509`.
- Existing provenance: `docs/qa/decision-pass-v069/after/final-hunt/result.json` binds both terminal hashes, runtime fingerprint `d48b6fcbac7717d445f8303f54a112a093e2a8605bae36ed9aa4536919684e9b`, empty assistance, 347 whole-engine quarter-second steps, and the survey decision stop.
- Original input: `artifacts/browser-checkpoints/sha256/888f92a8c1ee8fa67df7c7535e6b5e4d6aa0fbdd0d56b9ed5aaf9e65ff35af20/save.json`, with that same SHA-256. Its adjacent `manifest.json` SHA-256 is `81729191e474c265d3dac4f70802bc53b06943aff5c5c094b9b04a2a89d188f7`.
- Historical continuation: elapsed `114873.5` to `114960.25`, or `86.75` native seconds. The new test does not rerun it or relabel it as v0.72 play. All original files and the historical baseline remain untouched.

## Reusable checkpoint/content mapping

`src/planetary-awakening-hunt.js` minimum paid-survey restore validation maps to `tests/planetary-hunt-survey-restore-v072.test.js`. It loads the immutable boundary above, verifies source/provenance hashes, performs exact hunt/full-save restore plus JSON round-trip, and asserts unchanged awakening, metabolism, theater/population and war owners. Negative branches are explicitly authored clones of that earned state, not additional earned checkpoints:

- Underpaid survey outside the bounded tolerance, including zero work.
- Survey/total/source-loan disagreement.
- Counterfeit work balanced inside the hunt but absent from its real source pools: the hunt subtotal check accepts the internally coherent forgery, and full owner validation rejects it.
- Negative/nonfinite work and time values, over-sixty survey time, future or premature contact/commitment, false reveal, invented focus and unearned jettison.
- Created tissue, carried fuel, target material or cargo.

The integration owner adds this test and document to the shared campaign maintenance/catalog mapping. No campaign replay, new simulation grant or broad save-compatibility sweep is required for this restore-only scenario. Browser comparison and publication are separate integration work, not claimed by these tests.

## Checks on 7 November 2026 (cloud-local)

Passed: `timeout 40s node --test tests/planetary-hunt-survey-restore-v072.test.js tests/planetary-encounters-v058.test.js` — 10/10, approximately 3.3 seconds. The existing encounter tests include native paid survey, capture, return, zero-work stalling and invalid receipt rejection.

Additional bounded diagnostics found pre-existing obsolete expectations, reproduced unchanged on the pristine parent:

- `planetary-awakening-hunt-guidance-v045.test.js`: 3/15 pass, 12 fail on both parent and fixed source. Most assume reaching immediately enters interception, rather than the later native staging/commit decision; the others rely on that obsolete fixture or strict decimal display equality. They do not exercise the earned completed-survey regression. No fixture migration was attempted.
- `planetary-finale-clarity-v066.test.js`: 3/5 pass on both parent and fixed source. Native hunt/probe/return checks pass; two old prose expectations fail (`Readiness is not the ending` and `2B equivalents = 4B attention`). This fix changes no prose or rendering.

No full suite, fresh campaign, historical input edit, remote branch, backup or publication was performed by this change.
