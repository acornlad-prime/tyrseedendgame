# Mobile opening flow, v0.37

## Scope

Presentation-only changes in `src/microbial-origin-ui.js`, `src/microbial-origin.css`, `src/compact-navigation-ui.js`, and narrow organism markup in `src/app.js`. No feeding rates, costs, action payloads, save ledgers, or simulation timing are changed by this work.

- Current food, net reserve, living mass and intake precede cellular decisions. Tissue-growth rate remains visible and explicitly paid from intake.
- Sense and Draw food have one canonical immediate control each, directly after the food account and before the longer pressure account. Existing growth choices, living pressures, jobs and priority choices are not placed in new disclosures.
- At 390px, pressure and tissue readings use two columns. Below 360px, and with the large-text preference on narrow screens, comparisons fall back to one column.
- The early organism anatomy preview is 140px rather than 220px on narrow screens. A short actual net-food/organ-cost account replaces the repeated narrative hint, with keyboard-operable jumps to organ and feeding comparisons.
- All five original-film choices retain food, trace and energy effects in visible action/consequence rows. Explanations and history can fold; the choices cannot.
- The duplicate mobile Organism inspection shortcut menu is omitted visually. All destinations, native disclosures and active-work notices remain mounted.
- First-contact warnings can navigate through the existing public tab routing to `opening-organ-choices`, or to `opening-feeding-strategy` while the original film still supplies food. Cross-tab buttons use `data-tab="body"` with `data-section`, not `data-scroll-target`.

## Measured baseline and structural comparison

Existing v0.36 screenshot evidence:

- Run 39864365129, `390-sensed-colony.png`: 390 × 8,329 pixels.
- Run 39865656528, `390-early-emerged.png`: 390 × 4,862 pixels.

Rendering the same immutable earned colony fixture through old and new UI gives 25 action controls in both cases, with identical action/payload sets. The adult feeding comparison gives five action controls before and after, again with identical action/payload sets. Its five rows retain three simultaneous metrics each. Extra disclosures contain only explanations, not additional hidden gameplay choices.

These are structural comparisons, not measured new page-height claims. Fresh CI screenshots and layout reports are required for actual height comparisons; fixtures, expanded disclosures and viewport must match before comparing total page height.

## Focused checks

`timeout 60s node --test tests/mobile-opening-ui.test.js tests/cellular-opening-ui.test.js tests/cellular-decision-ui.test.js tests/adult-film-ui.test.js`

37 tests pass. New checks exercise actual renderer outputs from earned fixtures, canonical actions, unchanged state, visible food/trace/energy comparisons, truthful queued-work/organ-cost text, retained destinations and responsive contracts. These are not substitutes for browser layout or accessibility checks.

`node --check src/microbial-origin-ui.js`, `node --check src/app.js`, `node --check src/compact-navigation-ui.js`, and `node --check scripts/helpers/mobile-opening-audit.mjs` pass.

## CI-only checkpoint mapping

Reusable browser helper: `scripts/helpers/mobile-opening-audit.mjs`, export `auditMobileOpening(page, phase)`.

- `phase="colony"`: import `earned-v4-early-colony-20261022` through the public UI, pause, inspect food/pressure/action ordering, 2×2 readings at 390px, visible current choices, 44px targets and horizontal overflow. The existing sensed-colony flow also exercises the canonical Sense control before it disappears.
- `phase="early-emerged"`: import `earned-v4-early-emerged-20261022` through the public UI, pause, inspect the 140px anatomy preview, all five visible comparisons, three metrics per row, organ ordering, retained inspection destinations and real keyboard jump/focus.
- Optional 320px or large-text continuation: same saved states and helper verify one-column fallback without changing simulation state.

The helper launches no browser, injects no game state and grants no resources. It returns measured page/section heights and boxes for the approved contact-browser report. It does not reinterpret old browser evidence as new evidence.

## First CI correction

Run 39871701635 failed the first mobile layout stage before any contact-gameplay segment. The global `#app` small-button rule won over the component target height. The correction uses a scoped `#app` selector that enforces 44px for all microscopic and early-organism buttons, including disabled choices. Failure diagnostics now include measured height and font size.

The same visual review found the duplicate outer introduction and origin narrative delayed the food control. On the active microscopic Organism page, the mobile outer heading is now omitted; the card still identifies stage and location. Food and actions immediately follow that identity. Origin narrative and emergence stages move to an explanation disclosure; frozen opening guidance is retained. Actual pressure warnings, recovery advice, meters, trends, growth costs and every choice remain visible. At 390 × 844, the browser helper now also requires resources and the immediate action to fit the initial screen. The successful retry below verifies this expectation from measured layout, rather than a static-CSS assumption.

The apparent blank top space in the failed full-page image included the original footprint of sticky controls captured after scrolling. The browser owner is normalizing scroll position before each screenshot to make the initial viewport review reliable.

## Accepted mobile browser evidence

CI run **39873761602** passed all four bounded browser segments and 13 audits against the frozen receiving runtime. The mobile review inspected all nine `390-*.png` images from that artifact top to bottom at native-width crops. No persistent clipping, overlapping action targets or hidden critical warning was found.

The paired colony comparison uses the same earned checkpoint (`f3fad5ba51f0a9c508c27728784895a0d951c92db9787d0696f54a23ac3a37ba`), 390 × 844 viewport and open nearby-patches disclosure on both releases:

- Total document height: 8,454 → 6,770px, 19.92% shorter.
- Food account starts at y7,482 → y297; it now fits in the initial viewport.
- Immediate food action starts at y8,226 → y492, measured 44px tall.
- Next growth decision starts at y1,636 → y1,045.
- Ongoing Trace nearby life priority starts at y2,046 → y1,407. This already-surveyed checkpoint does not measure the initial Sense action.
- Neither release has horizontal overflow in the paired state. The original 25 action/payload pairs remain intact.

The early adult screenshot confirms the compact anatomy, visible organ prices, all five three-metric comparisons, keyboard focus at organ choices and retained inspection destinations. It is not a paired same-run adult height benchmark.

First-human mobile warning images visibly retain the death/yield account, search countdown, concealment's 38% organ-food cost, location-known state and defense action as appropriate. Warning shell plus navigation leaves 461px (55%) of the viewport usable for the missing-person report and 486px for search. The evaded state clears the obsolete active warning. Reload preserves the current search account.

Some captures include the ordinary transient import/save-success toast over a small area of copy in the initial viewport. This was recorded as a screenshot limitation, not treated as an unobstructed image or a persistent layout defect. The early-first-feeder anatomy and later full campaign layout are outside this compact-opening change.
