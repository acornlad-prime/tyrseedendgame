# Final-act presentation repairs

## Scope

This change addresses the earned playthrough findings in `PLAYTHROUGH-UI-PACING-FINDINGS-2026-11-06.md`, especially the 1904:17–1951:03 hunt and integration sequence. It changes presentation, not the completed campaign or its physical rules.

- The hunt begins with its current phase, native phase progress and next action. The illustration is an optional disclosure, below the operational account.
- Outbound arrival, paid surface probing, explicit capture, return travel and completed return are separate states. A staged encounter says that waiting alone will not begin capture.
- Elapsed encounter time, effective guidance, supported probing/travel work and the last native support sample are named separately. The support sample retains the phase-transition caveat; remaining supported work is not a guaranteed arrival time.
- Current deployed anatomy, actual tissue loss, fuel burned, cargo still aboard and cargo already returned are separate amounts. Full guidance does not imply a lossless hunt or a completed return.
- Launch reviews show actual existing tissue/fuel loans and both equivalent and raw attention units. Their secondary details show travel, conditional yield/loss and each continental source's loan. Probe, capture, recall and jettison reviews keep ongoing costs and consequences visible. Redundant launch offers are omitted while one hunt is already deployed.
- Integration says it is waiting for the deployed hunt, ahead of its detailed signed pressure account. After return it distinguishes unfinished integration, current support and readiness for the explicit ending commitment.
- Ridge source controls disclose that uncommitted choices reset after reload. The current source choices and payments still require their existing native review.
- Stable section anchors are `planetary-awakening`, `awakening-stage-{stage}`, `planetary-awakening-hunt` and `planetary-awakening-integration`.

The only native-owner edit rounds two percentage interpolations in the hunt quote's description. The numeric capture and loss fractions, source debits, attention, timers, native microsteps, ledgers, save schema and ending gates are unchanged.

## Reusable focused boundary

`tests/planetary-finale-clarity-v066.test.js` uses an explicitly authored owner-boundary scenario with six already-mature ridge components. It is not an earned campaign checkpoint and does not reconstruct or advance the user's campaign. Native hunt commands launch, probe, capture, recall and return. Each simulation step is 0.25 game seconds. The test's source-work adapter charges the requested work fuel; the native hunt owner retains the travel, anatomy, cargo and loss accounts.

The bounded scenario checks outbound progress, automatic paused contact, half-supported probing, explicit capture, partial guidance, full-quality capture with real losses, physically returning cargo and final delivery. It verifies hunt material conservation and exact hunt-owner restoration at the intermediate boundaries. A second branch verifies repeated recall cannot reset return progress and that a no-capture return is not labeled a successful hunt. Render calls are checked for input mutation.

Presentation tests separately cover quote values/units, conditional results, probing cost, expected integration wait, readiness versus actual ending and all navigation anchors. This is native owner plus renderer coverage, not full-engine earned play, performance evidence or browser acceptance.

## Checks

Passed:

- `timeout 45s node --test tests/planetary-finale-clarity-v066.test.js tests/planetary-organization-ui-v058.test.js tests/late-process-ui-v052.test.js`: 20/20.
- `timeout 45s node --test --test-name-pattern='authored hunt receipt' tests/planetary-critical-path-v046.test.js`: 1/1.
- `timeout 45s node --test --test-name-pattern='hunt return and final Earth|new core reader, hidden body, geological works and hunt integrations' tests/game-art-ui-v056.test.js`: 2/2.
- Syntax checks for both UI modules and `git diff --check`.

The exploratory whole `game-art-ui-v056.test.js` run was not green: 14 passed and 2 failed. One depended on a fixture omitted from the sparse worktree. The other expected an app-owned `group-supply` glyph and reproduced unchanged on the original `490f33d` checkout. Neither failure exercised the altered hunt presentation. No unrelated fixture migration or glyph repair was undertaken.

A Chromium static-component check could not start in this command sandbox: `process_singleton_posix.cc` reported `socket() failed: Operation not permitted`. No screenshot or browser pass is claimed. Integrated desktop/mobile layout, native review interactions and release build remain coordinator checks. No full historical suite, full campaign, canceled campaign, source backup or deployment was run by this slice.

## Content-to-test mapping for integration

Add this exact focused test and this document to the mappings for:

- `src/planetary-awakening-ui.js`
- `src/planetary-organization-ui.js`
- `src/planetary-awakening-hunt.js`

The first two are presentation-only coverage; the third changes description formatting only and additionally verifies the numeric `captureFraction` remains `0.55`. Existing broader gameplay mappings remain intact. Browser acceptance and earned continuation are separate and must not be inferred from these tests.
