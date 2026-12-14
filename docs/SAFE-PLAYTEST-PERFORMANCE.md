# Faster bounded playtesting without skipping native rules

## Change and safety boundary

The browser's bounded advance previously published a complete state after every
single quarter-second native action. Each request cloned the full state into and
out of the simulation worker, then awaited another animation frame. Realtime
simulation already amortized publication across a bounded native batch.

`src/cooperative-simulation.js` now applies the same maximum of eight native
quarter-steps and a 160 ms publication budget to `advance-until-step`. It still
calls the ordinary action separately for every quarter-step. Decisions, newly
observed threats, selected-body losses, completion, stalled work and chosen time
budgets are checked by that unchanged native owner each time. Any stop result
ends the batch immediately. There are no larger time jumps or automatic choices.

The worker yields an event-loop task after each action so Pause, Stop, navigation
or replacement authority can discard speculative work before the next action.
A discarded batch publishes no state. Main-thread authority/epoch checks remain
unchanged. An individual native action remains indivisible, so 160 ms is checked
after an action, not a hard preemption guarantee. The number of native seconds
between accepted publications is at most two. Existing `wait-project`, `next`,
realtime debt and one-use realtime receipt behavior are unchanged.

## Reusable diagnostic

Run from the candidate source checkout, with a separate unchanged baseline:

```sh
timeout 90s node scripts/benchmark-safe-playtest.mjs \
  /path/to/unchanged-checkout \
  docs/qa/v059-command-inputs/earned.json \
  /path/to/new-diagnostic-output 2 3
```

The last arguments are native seconds and paired sample count. Native duration is
limited to 30 seconds in quarter-second increments, samples to seven, and each
sample has a 30-second wall watchdog. Use an external timeout as well. Inputs can
be raw JSON saves or `.json.gz` envelopes with a `state` field. Inputs with an open
decision, ending or active bounded advance are refused; the native admission
checks also reject other pending decisions. Unknown interruptions stop, never
choose a response. A stop reason is recorded separately from time completion.

This compares the baseline and candidate **worker schedulers against the same
current engine** to isolate publication behavior. It warms each independently,
alternates paired order, compares complete terminal states and native outcomes,
and checks exact current-version JSON restore. It records input, runtime,
baseline-handler, candidate-handler and benchmark hashes. It reports native
owner compute, two structured-clone directions, scheduling/other overhead,
serialization and restore separately. Native phase timings may be inclusive and
must not be summed as independent work. CPU and wall measurements are separate.

It is a Node diagnostic, not an actual browser worker/render/input benchmark,
earned campaign progression or a GitHub upload test. Its initial cold restore
measurement is not directly comparable with warmed terminal restore samples.
Original checkpoint manifests remain the authority for earned/authored status;
a filename, successful restore or diagnostic result does not certify provenance.

## Checkpoint handling

The output directory must be new. Before running measured work, the tool retains
the exact source bytes and an exact-restorable diagnostic initial snapshot, with
a durable initial report. After each verified pair it retains a terminal
diagnostic snapshot. Writes are flushed and atomically renamed. Interrupted work
therefore leaves the initial or last completed diagnostic snapshot, never a
partially overwritten live save. These forks are not adopted into live play.

Normal browser playtesting still uses the ordinary Download save action and then
`scripts/backup-browser-checkpoint.py` with that exact completed download. See
`docs/VERIFIED-BROWSER-CHECKPOINTS.md`. Keep restore validation and the remote
byte-verification receipt separate. The benchmark deliberately reports
`remoteBackupVerified: false`; neither its snapshots nor a successful push alone
justify a backed-up claim. No changes were made to the remote verification gate.

## Measured local result, 6 November 2026

Three paired, warmed two-native-second samples per input, using Node in the cloud
workspace. Raw reports are `docs/qa/safe-playtest-2026-11-06/early.json` and
`late.json`. Each pair reached the same native budget stop, complete final state
and exact-restorable save. All sixteen quarter-step calls per pair still ran.

- Existing early input at 807 seconds, 198,420 bytes: eight full-state
  publications became one. Median diagnostic wall time was 55.5 → 36.9 ms.
  Median incoming/outgoing clone costs were 11.0/13.1 → 1.6/1.6 ms.
- Existing late input at 24,167.25 seconds, 3,219,676 bytes: eight publications
  became two under the 160 ms budget. Median diagnostic wall time was
  497.6 → 392.8 ms. Median clone costs were 108.9/112.1 → 28.7/30.8 ms.
- Native-owner median time was **not improved**: early 31.6 → 33.1 ms;
  late 277.1 → 331.9 ms in these samples. This change reduces repeated
  cloning/publication, not the computational cost of the engine's rules.
- Restore remains a separate check: late warmed median 107.3 → 105.4 ms.
  No claim of restore acceleration, whole-browser speedup, end-to-end backup
  acceleration or universal late-game performance is made.

The full initial/terminal diagnostic snapshots remain in the separately created
local output directories; the committed reports retain their hashes. They are
not presented as remotely verified campaign backups. These measurements pin the
runtime hash in their reports and do not certify a later integrated source head.

## Focused regression and content mapping

```sh
timeout 90s node --test \
  tests/bounded-advance-worker.test.js \
  tests/safe-playtest-benchmark.test.js \
  tests/advance-until-v059.test.js \
  tests/cooperative-simulation-v061.test.js \
  tests/realtime-worker-replies-v049.test.js
```

`src/cooperative-simulation.js` maps to the authored bounded-owner fixture in
`tests/bounded-advance-worker.test.js`: exact quarter-steps, all stop-result
classes, call/time caps, queued and midbatch cancellation, later fresh authority,
no inappropriate realtime receipt reuse, strict JSON restore and serial native
equivalence. The tool tests verify preserved source bytes, durable save/report
hashes, refused output reuse and invalid budgets. Existing owner/realtime tests
cover unchanged stop rules and native debt semantics. This focused set passes
34 tests; no full historical suite is claimed.

Reusable input boundaries for diagnostics are
`docs/qa/v059-command-inputs/earned.json` (hash
`f16742f82c0f23c56f6f028d2d3f8d3cc3b85b2a3065fa9f0bab3a7c7c5aa6c7`)
and `docs/qa/performance-v061-trace/trace-input.json` (hash
`df650bb8e013e0960f82bc275918e0f8114bed29772eddf95513011b44c90d5a`).
These use independent copies, not a fresh campaign or the canceled Migration
playthrough. Integrated browser start/stop/pause/reload behavior and actual
browser throughput remain separate acceptance checks, not inferred from Node.
