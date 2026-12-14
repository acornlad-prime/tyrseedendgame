# Bounded campaign testing

Use existing versioned, hashed catalog checkpoints to exercise the changed transition, not a new whole campaign. The canceled Migration playthrough is not resumed by this toolkit. The catalog's mass-arrival case only inspects a separate pre-existing authored receipt.

## Run one transition

```
timeout 30s npm run test:segment -- --scenario=proposal-decline --output=/tmp/lh-proposal-unique
```

The output directory must not exist. The CLI writes an atomic initial checkpoint, ordered native-command events, and an atomic terminal checkpoint/report. `--checkpoint=ID --plan=/path/plan.json` selects another bounded script. `--resume=/path/checkpoint.json.gz --plan=/path/plan.json` explicitly forks a prior segment into a new output; it never resumes automatically or overwrites a source. This is not a replacement campaign captain.

Independent scenario queue (default one process; maximum two):

```
timeout 45s node scripts/campaign-segments.mjs --scenarios=proposal-decline,stellar-consent-extension --jobs=2 --output=/tmp/lh-independent-unique
```

Each process owns its own state, plan and output files. Batch subprocesses have a 130-second kill limit; each segment also has a maximum 120-second wall budget. A kill preserves the last atomic checkpoint but may leave later journal entries; those entries are never automatically replayed. A synchronous native action cannot be preempted inside its call, so use an external timeout too.

## Plans and boundaries

Plans contain explicit `actions: [{at: 0, action: 'public-action', payload: {}}]`, `milestones: [{id, path, equals}]`, optional `progressPaths`, and finite budgets `maxSimSeconds`, `maxSteps`, `maxWallMs`, `watchdogSteps`, `maxActions`. Predicate alternatives are `gte` and `includes`. Action offsets are simulated seconds relative to the input checkpoint, once each, ordered ascending. `when` adds an exact predicate precondition. `expectedOk: false` asserts an intentional native rejection and ends the segment.

Default milestones stop on any requested achievement. Catalog scenarios explicitly use `milestonesMode: 'all'` and `requireActionsComplete: true`: all named receipts and invariants must hold and the full scripted action sequence must have executed. This avoids a pre-existing no-loss invariant falsely passing a decline scenario. `stopAfterActions: true` ends an action-only script. Terminal results distinguish milestone, script-complete, expected-rejection, decision, ending, budget, stalled, failure and exception; a decision or budget is incomplete, not a pass. Reports separate the stop reason from `completedExpected`. CLI exit codes are 0 only when the declared milestone/action contract is satisfied, 3 for incomplete boundaries (including an ending that bypassed the requested goal), and 2 for failure/exception/stall. An ending alone is not proof of the requested ending.

The runner checks before and after every native command and every single native 0.25-second microstep, using the engine's own single-step realtime API. Native speed and existing fractional carry are respected, not multiplied twice. `next` and `wait-project` are rejected because they hide multiple ticks. No giant dt, walltime sleep, automatic choices, flag injections, or per-step full `getView` occurs. An initial paused save needs an explicit `pause` action. A named initial decision may be answered only with `allowInitialDecisionAction: true` plus a matching first-action `when` guard; subsequent decisions always stop.

The watchdog observes paid project/microbial progress plus requested narrow state paths, not elapsed time. Add the relevant progress path for other active work; otherwise the conservative watchdog may stop a legitimate long wait early. It diagnoses, never fabricates progress. Every normal failure/exception attempts strict resource validation and exact native save/restore before its terminal checkpoint. An invalid native state cannot be saved as validated; the prior atomic checkpoint remains.

## Evidence and assistance

Default `functional` mode makes no earned-affordability or pacing claim. `pacing` rejects any assistance request, inherited assistance ledger or assistance-labeled provenance. Unassisted authored checkpoints can measure local timing, but cannot prove fresh earned campaign pacing. Reports retain source kind and original provenance, execution revision, exact runtime/helper source fingerprint and plan hash. Content revisions are detected, not hidden by automatic fixture rebuilding.

Optional `assist: {maxGrant: 100}` is intentionally narrow: only the public `planetary-development-adapt` and `planetary-development-undertake` quote families are supported. It computes the exact quoted local biomass shortfall including the protected reserve, requires the funded quote to succeed on an isolated clone, then uses the existing audited grant helper. Unsupported actions and non-economic blockers fail closed. Native construction, population, consent, discoveries, travel, event order and ending requirements are untouched. Grants remain separately ledgered external test inputs, not earned income. Assistance is opt-in and never applies in pacing mode.

## Focused verification

```
timeout 45s npm run test:segments:unit
timeout 45s node scripts/benchmark-campaign-segment.mjs
```

The committed `docs/qa/campaign-segments/small-run-overhead.json` measures three independent two-second microscopic segments. It compares direct native stepping, the runner including final validation, and an intentionally full-view-per-step baseline with identical final states. Narrow observation is inexpensive; strict checkpoint validation still costs time. These noisy machine-specific observations do not establish a late-game or full-campaign speed multiplier. Keep broader release/browser acceptance separate.
