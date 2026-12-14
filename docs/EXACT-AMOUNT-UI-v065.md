# Exact frontage and source review

## Scope

The source and frontage summaries are intentionally compact, but those rounded summaries cannot safely be copied into an exact order. The feeding form also retained an earlier manually edited cap after the source changed. No current-maximum/reset control existed; clearing a numeric field serialized zero rather than omitting it.

The feeding and standard frontage forms now offer **Review current maximum**. This explicit request omits only the relevant amount from the existing native quote, preserving the selected source, target, sector, objective, tissue, fuel and other fields. Native validation remains authoritative. A successful result replaces only the corresponding UI draft amount and opens the normal review. A failed quote leaves the typed amount unchanged. There is no command dispatch, spending, tick or silent budget refresh.

Successful reviews display the exact JavaScript round-trip decimal for the native source limit or frontage. The maximum review freezes that amount, and any resolved automatic sector, in the confirmation payload. Later changes can make the finite request unavailable, but cannot expand it to a larger maximum. Normal manual review is unchanged. Initial feeding values retain positive fractional kilograms instead of flooring them to zero. Source and frontage input minima now admit positive sub-unit values; native review still rejects zero and negative commitments.

## Files

- `src/invasion-amount-review.js`: UI-only quote adapter and fixed confirmation payload.
- `src/planetary-invasion-ui.js`: explicit review controls, fractional initial source and exact reviewed amounts.
- `src/app.js`: explicit review event, successful draft replacement and existing preview navigation.
- `tests/invasion-amount-review-v065.test.js`: authored in-memory native-quote and UI regressions.

No native validator, amount computation, conservation tolerance, campaign state, save, source account, paid cost, automatic harvest or command dispatch behavior is changed.

## Focused verification

`timeout 60s node --test tests/invasion-amount-review-v065.test.js tests/invasion-drafts-v061.test.js` covers stale edited caps, exact fractional source, tiny frontage, other fronts’ reservations, selected and automatic sectors, changed targets, quote-to-command changes, exact confirmation markup, native fuel/access rejection, repeated review, and preservation of manual values. Tests use authored module boundaries only, without reading saved campaigns or advancing native time.

The changed-module content check records this as a UI-only exception. Existing unrelated app scenarios are retained in the catalog, not claimed as coverage of this repair. A build is performed only in the isolated repair checkout. Browser interaction, integration into the active game and deployment are separate and are not claimed by these checks.

## Verification result

- Exact-amount and draft-preservation suites: 14/14 passed.
- Four directly affected existing invasion UI cases: 4/4 passed (source identity, garrison/blocker rendering, unavailable review).
- Read-only catalog metadata/selection cases: 2/2 passed.
- Changed-source mapping check, JavaScript syntax checks and `git diff --check`: passed.
- Isolated production build: passed. No live build, browser, save or campaign was touched.

No browser visual/interaction acceptance or published/integrated result is claimed. The parent must integrate the source only after its checkpoint/review gate.

Isolated build source SHA-256: `923cfcf4db01e96683636b20710bfc75bf7f767395c84b116950ec93f3eb099e`. Built asset SHA-256: `e130aa002ac82ab762502529562fbac950f79106e6ca2ca51a400f60fa5299e0`. These identify local verification only, not deployment.

## Live integration acceptance

Integrated as 6a15378 after the earned 1190:11 checkpoint passed unchanged native restore, metabolism equality, JSON roundtrip, and independent remote byte verification (9e904a1d). The production browser reloaded paused at exactly 1190:11 with the 9.2 Gt fleet preserved. The frontage control exposed 766.8799999998882 km² in Atlantic Europe; Close and repeated review retained the same fixed amount. The source control replaced a manually typed 1 kg cap with the current exact 26860553424.632744 kg. Neither review issued an order. Both were subsequently explicitly confirmed for paid gameplay. Native simulation and save validators were unchanged.
