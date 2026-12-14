# Report and order-control reliability

Implemented from the report stall, lost selections and stale amount quote findings in `PLAYTHROUGH-UI-PACING-FINDINGS-2026-11-06.md`.

## Changes

- Every read-only report flight has a 30-second deadline. A missing reply stops speculative simulation work and pauses the current authoritative world. The visible **Retry world report** control discards the failed worker and requests a fresh report from that same world. It never imports, reconstructs, rolls back or repeats a paid command.
- Failed and stale reports name the original reported theater and the newly requested theater separately. Order controls remain blocked on report failure; retry and export remain outside the blocked workspace. Old worker replies/errors cannot invalidate a replacement worker.
- An already committed sector-post receipt remains a commitment receipt if its detailed report fails. Its status explicitly distinguishes report recovery from a second order, then marks the detailed report updated only after the matching report paints.
- Keyed sibling matching preserves live form/control nodes when report rows are inserted or reordered. A focused native selector is not patched underneath its open picker. Deferred option updates retry through the ordinary render cadence after focus leaves, including while paused. Explicit same-source form drafts are restored after live patches as well as lazy remounts; imports still clear them.
- An order review is bound to its actual source, raw edited fields and exact quoted payload. Relevant input/source changes immediately dismiss the old preview. Confirmation checks the current form again, so an old, dismissed or repeated commit cannot reuse the previous quote. Native command validation still owns spending and all gameplay rules.
- Drafts remain session-only, not saved orders or reservations. No accounting, costs, simulation steps or save schema changed.

## Focused verification

Final focused run: 44 tests passed, zero failures or skips. `node --check src/app.js` and `git diff --check` passed. The static build passed; its final asset fingerprint is recorded with the local commit report.

Reusable regressions:

- `tests/report-recovery-v066.test.js`: deterministic deadlines, canceled/stale timers, stale theater labeling, same-world retry, duplicate retry guard, receipt/report distinction and app wiring.
- `tests/invasion-review-binding-v066.test.js`: exact edited quantity and source, mismatched payload, missing/dismissed form and unrelated edits.
- `tests/dom-patch.test.js`: inserted/reordered keyed controls, retained live numeric edits, focused native selector deferral and later patch.
- `tests/invasion-drafts-v061.test.js`: lazy and live draft restoration, import/source isolation, unavailable options, no write to a focused native picker.
- Existing directly affected command receipt, receipt paint barrier, command report priority, report scheduling and maximum-review tests retain the native cost and receipt contracts. Sector receipt integration uses the immutable prepared `docs/qa/gameplay-v061/input-sector-post.json` on a disposable state copy, not a live or newly earned campaign.

The focused real-browser harness is `scripts/report-controls-browser-check.mjs`. It serves only a temporary DOM scenario, imports the production UI modules, uses a temporary isolated Chromium profile and checks a 20 Mt edit, source persistence, review binding, focused selector preservation and real report timers. It does not load a campaign or advance simulation.

Browser execution was attempted in this cloud workspace but Chromium could not start: `process_singleton_posix.cc: socket() failed: Operation not permitted`, including the requested sandbox escalation. No browser check ran. The harness is prepared for a permitted cloud browser environment; it is not browser acceptance evidence. Native/unit results and build validation are separate from this gap.

Content mapping obligation: these are UI/report scheduling changes with explicit focused-test exemptions, not a new native gameplay segment or earned pacing claim. Add the exact source modules and tests above to `tests/fixtures/campaign-checkpoints/maintenance.json` during coordinated integration. No broad historical suite, new full campaign, desktop test or deployment is part of this slice.
