# Bounded wait Pause presentation correction

CI run 42279114793 exercised the v0.67.1 earned-copy browser recipe. Both returning-hunt and coherence cases saved the exact paused active condition after Pause, but the visible controls remained “Currently advancing” / “Pause this advance”. The two subsequent budget cases were not reached. This was a presentation failure, not evidence of continued native simulation.

The control-first deferred paint path previously repainted an unchanged report only when a new projection object existed. Ending the transient `waitingFor` driver does not necessarily change already-paused game state or projection identity. Pause therefore needs an explicit deferred workspace repaint.

`afterControlPaint` now coalesces an optional repaint request through the existing two animation frames and zero-delay task. Only the active-wait Pause branch requests it. Hidden-page requests retain that intent for the existing visibility refresh. Ordinary unchanged-report refresh stays cheap; navigation keeps its extra visible frame. There are no native command, timer, resource, wait-condition or worker-adoption changes.

The focused `bounded-wait-pause-paint-v0671.test.js` executes the actual extracted Pause branch and deferred painter with an unchanged report and paused condition. It verifies stale controls before the feedback frames, Resume after settling, exact unchanged state, coalescing, hidden-page recovery, and unchanged report/navigation scheduling. These are authored presentation regression checks. Browser acceptance remains pending the failed/unreached-only CI continuation; earlier passing browser checks are not relabeled as new runs.
