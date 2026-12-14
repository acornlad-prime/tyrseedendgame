# Late-game bounded wait targets

Implemented source slice, not browser acceptance or publication. No live
campaign is resumed. The existing 0.25-second native step, 30-second progress
stall limit, 7,200-second maximum budget, paused restoration and all decision,
observed-threat, knowledge and selected-loss stops are unchanged.

## Native owner scopes

- **Paid planetary organ development:** selects an existing stage, physical
  source and original component creation time. Actual paid work and biological
  age must both mature the surviving component. Work-ready tissue is labeled
  separately from biological maturity. A paused/reclaimed organ, empty organ
  fuel pool, unsupported construction, new repair cohort, tissue injury or
  fractured scaffold stops the wait. No organ is bought, repaired or resupplied
  by waiting.
- **Neural plan preparation:** selects the exact retained plan ID. Completion
  requires its native active status and all 30 paid preparation seconds.
  Idle/paused plans expose their owner reason. Completion means preparation,
  not free continuing work or attention.
- **Territorial operations and capture duties:** selects the exact operation
  ID and its exclusively reserved body. Only a retained `won` record with an
  actual end time completes the condition. Withdrawal, defeat and disappearance
  never count. Custody requires an explicit disposition decision unless an
  already committed processing order matches the exact custody source. Waiting
  never chooses, processes or releases captives on its own. Its native owner
  performs any previously ordered processing and releases guards afterward.

All late targets fail closed without the current-knowledge hook. The engine
requires the paying and target regions to be supplied and connected to the
current command component, plus current knowledge of any named site. Raw
unobserved owner data is neither a selectable condition nor an after-summary.
The paid operation record establishes player ownership; another actor's row
is rejected. This conservative scope excludes remote operations whose target
has no currently connected regional body.

## Coverage and provenance

`tests/late-wait-v066.test.js` is a reusable authored owner-boundary scenario:
14 cases exercise native organ and neural preparation, conserved native capture
and separately ordered processing, work versus age, blockers, damage, new
repair cohorts, terminal outcomes, disappearance, decisions, warnings and
knowledge loss. Its initial abundant banks and knowledge are explicitly
authored. The numeric work-ready boundary is separately authored and does not
claim earned work. Native runs use quarter-second steps; selected work and
completion are never granted by the test runner.

`tests/late-wait-checkpoint-v066.test.js` uses only the immutable current export
`artifacts/browser-checkpoints/sha256/095c90b11b28bb51091a09881e7585dc4d33eaf0ef352b255123e3a37d13fbd3/save.json`.
Its SHA-256 equals the path hash. Each case creates its own in-memory branch.
One real, newly paid West Asian feint finishes through 120 native quarter-steps
(30 game seconds), spends fuel, returns its allocation and grants no territory.
Other cases verify inert exact active-wait restoration/cancellation and the
current source/actor knowledge gate. Both initial and resulting saves roundtrip
through the full native restorer. The input is unchanged. These are regression
branches from an earned input, not adopted campaign progress or broad pacing
measurements.

## Catalog integration recommendation

Merge `tests/late-wait-v066-coverage.json` into the central maintenance mapping
for `src/late-wait.js`, `src/advance-until.js` and the narrow engine admission
hook. Preserve unrelated existing module mappings. The parent owns that shared
catalog; this slice does not edit it concurrently.

## Deliberate remaining gaps

- Neural tissue broods and standalone processing orders do not retain a unique
  completed job record suitable for safe bounded-wait attribution. Their
  disappearance is not treated as completion. Add native per-job receipts
  before offering those targets.
- New repair-cohort development is not an organ target. It interrupts an
  existing original-organ condition for a fresh review.
- Regional rebuilds remain outside this slice. The separate follow-up in
  `LATE-WAIT-FINALE-v066.md` implements vessel cradles, current cortical
  coherence and modern hunt phases while preserving their decisions.
- Browser selection, review, cancel/resume and reload acceptance still need the
  parent's coherent release checkpoint. No per-worker build or browser pass
  is claimed here.

## Focused verification

Final affected batch: 49 passed, zero failed or skipped, using an external
90-second timeout with the two new suites plus `advance-until-v059`,
`bounded-advance-worker` and `bounded-wait-clock-clarity`. Syntax checks for
all three changed source modules and `git diff --check` passed. The helper's
existing esbuild import uses the shared installed dependencies; no build or
browser was launched by this worker. The parent performs the central build
and shared catalog merge after integration.


Recovery correction: historical organ construction factors and neural
paused/idle telemetry no longer permanently refuse a new wait after actual
support returns. Admission reads current native proof, exact retained source,
work demand and attention without changing the clock or paying work. See
`LATE-WAIT-FINALE-v066.md` for the five focused recovery regressions and final
70-case directly affected check result.
