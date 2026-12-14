# v0.72 paid organ-build wait result

## Defect and narrow change

Official paired run `42360488982` completed paid `work:project:p10` in both early-feeding branches. Each paid build began at 449.75 and ended at 463.75 with one feeder, no remaining project, and the real completion log. The earlier reserve wait took 103.75 seconds; all 117.75 native seconds remain valid. The displayed wait result was nevertheless `blocked / The selected target is no longer currently known.`

`engine.advanceTargetKnown` resolves an ordinary work reference through the active project list. Native completion removes that record. The post-step bounded-wait knowledge check therefore treated successful removal as lost knowledge before considering its outcome.

Only `src/advance-until.js` changes at runtime, relative to coherent parent `eb45ec2`. It retains an ephemeral, single-quarter-step proof for an already known ordinary `build` project:

- The exact selected project object reaches its real paid duration and its ID disappears from the active list.
- Its original site's exact organ count and paid-cost ledger gain the completed work. Concurrent same-site/same-organ builds are matched in native project order. Existing costs must remain unchanged.
- Current knowledge and authority for that original site still pass after the step.
- Real decision/ending, incomplete native quarter-step, new observed warning and existing loss checks retain precedence. Completion at the exact budget boundary succeeds without another step.

A same-name completion log elsewhere is not proof. Missing, cancelled, replaced, unknown, unsupported or unrelated work cannot enter this success branch. Non-build work is deliberately unchanged: colonization and reabsorption can disappear without success, so no general disappearance-to-completion shortcut is added.

No engine, project costs, native scheduler, simulation work, saved schema, baseline build or historical wait summary changes. No new progress or material is granted. Completed work still has no invented after-metric or delta. The initial diagnostic result was `condition / The selected paid organ growth completed.` The final release uses the shorter text documented below.

## Reusable focused scenario

`tests/advance-project-completion-v072.test.js` contains authored owner boundaries, explicitly not earned campaign inputs. They cover positive completion, simultaneous paid builds, exact costs, unknown/invalid/cancelled/missing/replaced work, cross-site same-name collision, conservative non-build outcomes, actual scope loss, retained support blockers, interruption priority, time limit, stall, pause, restore and inert historical results. `maintenance.json` maps this scenario to the changed module. Existing late targets, marine preparation and clock intent remain covered by the directly affected tests below.

The optional exact native scenario takes an existing paid state via `LH_V072_PAID_PROJECT_CHECKPOINT`, an optional immutable comparison terminal via `LH_V072_PAIRED_TERMINAL`, and an output receipt path via `LH_V072_DIAGNOSTIC_OUTPUT`. It does not generate, mutate or migrate an earned fixture. A diagnostic-derived penultimate state is saved beside the receipt for the smallest changed-status browser check.

## Separate changed-behavior native proof

One authorized diagnostic copy ran 56 native quarter-steps from 449.75 to 463.75. It is separate from, and does not replace, the original paired 117.75-second measurement. No resource grant or new build/payment command was made. It passed full exact restore at input, terminal and saved penultimate boundary. Every terminal state field outside `advanceUntil` equals the original paired current-build failure state exactly.

- Original paid input `early-feeding--after--command-0-after.json`: SHA-256 `daa1687c190097572d219f4ac82b909a9aa91a37304ef3cb857573738b373de3`.
- Original terminal `early-feeding--after--failure-state.json`: SHA-256 `b0e8f21dbbd0fd1c532e4b5a629ba41d7c435de79576a19daf9a5cb17c577986`. Its original `blocked` result remains unchanged.
- Changed runtime module: SHA-256 `0a69a3cdbc95f7188e3b229203fad455e305b154a1f5f29f009e503ad6ac7be0`.
- Diagnostic terminal state (compact JSON, no newline): SHA-256 `4ce2e190fd479872653e636ac44b18d087e030fa33c02be964d556c6bb3a26f4`.
- Diagnostic-derived `result.pre-final.json`: elapsed 463.5, original p10 progress 13.75, active wait paused, 0.25 native seconds remaining; exact file SHA-256 `5ba37e7ec26f0430fb7f2776990768bfc04473f961bc8908aa7f868c9becf1e9`.

The integration worker owns archiving the diagnostic receipt/state and the official browser amendment. That amendment needs only to import the exact penultimate state, explicitly resume its saved condition, and show the final quarter-step with the correct completion label, one feeder and paused time. It must label this input as diagnostic-derived, not as an original paired-run capture.

## Verification and evidence limits

Passed focused runs:

- `timeout 60s node --test tests/advance-project-completion-v072.test.js tests/advance-until-v059.test.js tests/bounded-advance-worker.test.js`
- `timeout 90s node --test tests/bounded-wait-clock-clarity.test.js tests/late-wait-v066.test.js tests/late-wait-finale-v066.test.js`
- The exact paid p10 test, separately and once, selected by `--test-name-pattern='exact paid p10 diagnostic'` with the three diagnostic environment variables above.
- `node --check src/advance-until.js` and `git diff --check`.

The adjacent run initially failed one helper import because this new worktree lacked `esbuild`. Reusing the already installed matching dependency resolved it; only that failed test was rerun. No browser launched. The focused suite without explicit input skips the optional native diagnostic instead of repeating it. Before the runtime change, the authored positive completion and paused-resume cases reproduced the false `blocked` status.

Not run here: full historical suite, fresh campaign, broad fixture migration, browser, release build, workflow, backup or publication. The official browser result and final integration build remain separate gates.

Unrelated paired screenshots, commands and native outcomes can be retained with explicit source composition: this source delta cannot change reserve, arrival, threat, late-work or non-build transitions. For selected ordinary builds it adds read-only proof during existing steps and changes only the success result after verified completion. The exact diagnostic terminal comparison demonstrates this for p10. Historical blocked-status screenshots remain truthful evidence of the older defect and must not be relabeled as corrected behavior.

## Final player-facing wording

The final release says “The organ is built.” The original 14-second diagnostic and 76-test receipt retain their original module and longer success message. The exact one-literal reverse replacement reconstructs that diagnostic module; the separate final quarter-second browser proof exercises the final wording.

## Final browser proof

[Official run 42366741711](https://github.com/acornlad-prime/tyrseedendgame/actions/runs/42366741711) passed on final source `46e8a130…`. The [raw result](qa/release-v072/status-browser/result.json), original before/after pixels and actual trusted Resume event prove exactly 463.5 → 463.75, the completed feeder, paused clock and visible “Condition reached / The organ is built.” Every non-wait state field equals the original historical terminal. No original paired interval was replayed.
