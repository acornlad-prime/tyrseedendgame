# v0.20 browser acceptance

This extends `scripts/browser-smoke.mjs`; it does not replace the earlier game,
Life, logistics, migration, accessibility, selected-wait or ending assertions.
Both desktop (1440 × 900) and mobile (390 × 900) run the same visible controls.

## Evidence boundaries

- These are **prepared native interface fixtures**, not an earned campaign.
  Starting economies, ownership, installed organs, a preexisting water agreement,
  injury and the terminal outcome are explicitly staged. Every input must survive
  exact JSON/native restoration before the browser starts.
- Transitions use the public `act()` gateway in the browser-free preflight, then
  visible import, form, button, time/wait and export controls in Playwright.
  The browser never injects engine state, writes a fake save into local storage,
  or marks a job complete with page JavaScript.
- `node scripts/browser-smoke.mjs --fixtures-only` and
  `node --test tests/experience-browser-contracts.test.js` are browser-free
  contracts. Their output explicitly says `browserChecksRun: false` and
  `campaignAcceptance: false`. A passing contract is not browser evidence.
- Actual Playwright runs belong to the already authorized GitHub Actions browser
  job. The local browser launch restriction is respected; no alternate launcher,
  executable or browser service is used to bypass it.
- The release gate still rejects any JavaScript/HTTP failure or WCAG A/AA axe
  violation. A failure retains the current stage, completed stages, visible
  failure text and screenshot in `browser-results/result.json`.

## New visible flows

1. **Construction plans:** open the three goal presets, create the exact named
   shore draft (18 lifetime gross biomass, 41 construction reserve, 67 research
   reserve), interrupt an unsaved edit, submit an edit, approve the exact limits,
   and reload that approval. Advance through the ordinary time control to the
   real 18-biomass feeder payment. Pause future instructions without cancelling
   the paid project, then export and reload the exact plan and receipt.
2. **Earlier personal correspondence:** open the old returned-bottle letter
   while the world is running. Reading leaves time running and opens no modal.
   Explicitly open its decision, reload it unanswered, defer with no answer or
   payment, immediately reopen, and answer once. The existing Life gate also
   covers nonmodal newer correspondence, explicit modal decisions, focus,
   pending reload, cooldown reopening and one paid repeated-click gift.
3. **Embodied anatomy:** import seven native shapes into the actual game and
   capture their prominent specimens: small first body, collecting membranes,
   armor, inhabited cavities, mobile brood anatomy, wounded tissue, and healed
   tissue retaining the identical located scar. Check actual surface marks,
   remembered first heart, paused motion and horizontal overflow. Existing Life
   coverage continues to inspect local/planetary/stellar scales using Enter and
   Space. The gallery has unique SVG IDs and linked current build styles.
4. **Situated mystery:** show the unresolved reed mystery without its answer or
   response options. Pay 24 from the actual marsh, reject the duplicate action,
   cancel once and recover exactly the unspent 24. Start again and use selected
   project waiting through 60 real simulated work-seconds. Check completed paid
   evidence, revealed interpretation, no free knowledge/anatomy/assets, and
   reload. The mystery panel is captured and accessibility-audited.
5. **Appetite:** show the finite-meal warning (600 feedstock, 480 eventual yield,
   30 fee and lost reedbed service), then explicitly commit the meal. Verify one
   ordinary stripping job, one 600-stock reservation, one actual local fee, no
   instant yield, and native reload. This UI scenario claims the commitment,
   not a completed harvest or successful voyage.
6. **Reciprocity:** read and close a quiet visit without recording it. Reopen the
   Cities' water-source repair and accept it once. Verify the Cities' own
   treasury pays 32, the player reserve is unchanged, actual health rises from
   0.70 to 0.82, and the named receipt survives reload. Its prepared water
   agreement is disclosed; the visit itself uses actual public commands.
7. **Final visits:** use the explicitly prepared terminal outcome already used
   by the named-epilogue gate. Begin aftermath, require two real place visits,
   make one small personal choice, finish and reload. Material world, fleet,
   elapsed time, ending and prior personal coda are unchanged. This verifies
   aftermath interaction; it does not earn an ending or qualify a configuration.
8. **Published migration:** import the authentic checked-in
   `tests/fixtures/published-v19-paid-growth.json`, whose actual schema is 18.
   Preserve paid work, local capital, institutions, Life state and owned fleet;
   add no approved plan, paid investigation, reciprocal visit or completed
   undertaking. Export current schema 19, reload, and recheck the invariants.

## Build and artifacts

Run the normal build before the actual browser command:

```sh
npm run build
npm run test:browser
```

The browser script writes `dist/experience-body-preview.html` **before** starting
its static server. Styles are relative links into the exact content-addressed
asset directory extracted from `dist/index.html`; it neither points at source
files outside the served root nor rebuilds against a different asset hash.
The preview's computed body stroke is checked in the browser so an unstyled
screenshot cannot count as passing evidence.

Artifacts remain bounded: the seven specimen crops at each width, two gallery
captures, selected new panel crops, relevant JSON exports, fixture preflight,
accessibility report and the aggregate result. No videos or continuous traces
are generated. All preexisting browser screenshots remain intact.
