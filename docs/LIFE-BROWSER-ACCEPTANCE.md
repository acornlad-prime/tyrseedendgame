# v0.19 browser acceptance

This gate extends every existing browser-smoke assertion. It covers visible controls at 1440 × 900 and 390 × 900, with reduced motion, overflow checks, screenshots and axe WCAG 2/2.1/2.2 AA checks. It uses the standard static build and imports/exports through Settings. The page never receives injected game state or direct engine calls.

## Evidence boundaries

- `prepared-v019-life-ui.json` is an explicitly prepared, paused economy/anatomy scenario. Its correspondence is reset to an unanswered opportunity and its gift cooldown is staged. It proves interface dispatch and accounting, not earned progression.
- `prepared-ending-ui.json` is the existing prepared legacy terminal outcome. Choosing the personal coda does not establish an earned Mother resolution or configuration qualification.
- `tests/fixtures/published-v18-paid-growth.json` is the preserved published v0.18 input, using save schema 17. The release under test is v0.19 and exports schema 18. It is not a backwards projection of a new save.
- `fixture-preflight.json` explicitly reports `browserChecksRun: false` and `campaignAcceptance: false`. Pure render/command checks are not browser evidence. Only a successful real browser run writes a passing `result.json` with `browserChecksRun: true`.

## Added interaction checks

1. Open Life and its progressive-disclosure shortcuts. Check commitments, all five order presets, nine discoveries, eight ambitions, four political lives and eight continuing policies.
2. Switch local, planetary and stellar living-anatomy scales. Inspect actual SVG nodes with Enter and Space; verify selected IDs in exported memory and inspect dependency text.
3. Submit an exact transport standing order with explicit source, destination, vessel, protected shore/aboard reserves, amount, run count and budget. Check every saved field. Leave an unsaved change, reopen, enable/disable while paused and reload. No voyage or spending may be invented by configuration.
4. Open the first contact correspondence from Life. Check keyboard focus, preserve the unanswered modal across reload, then defer without a payment or completed encounter. Reimport the prepared alternative and double-click the paid choice; one 60-biomass transfer and one record must result.
5. Double-click a new-world discovery, verify one 75-biomass local debit and one unstarted job, then cancel. Check one local refund, no learned discovery, and available research controls afterward.
6. Fund a Host planning assembly once, revise its harvest policy twice, resolve its paid dilemma once, inspect the ordinary operation form, and reload the exact political ledger. Planning must not fabricate any physical milestone.
7. Choose a personal closing response after the existing named ending checks. Double-clicking may record only one response; the ending, outcome, physical sites and elapsed time remain unchanged. Reload retains the response and removes the choice buttons.
8. Import the actual v0.18 memory. Preserve physical sites, organs, projects, stats, forces, fleet, governance and elapsed time. Do not impose new birthplace conditions, grant new discoveries or story history, invent political claims, or enable standing orders. Recheck after reload.

## Running

- `node --test tests/life-browser-contracts.test.js`: browser-free native-save, command and rendered-control contracts.
- `npm run build && node scripts/browser-smoke.mjs --fixtures-only`: complete old/new prepared-fixture preflight and authentic published-save migration, without launching a browser.
- `npm run test:browser`: actual desktop/mobile browser gate in a Playwright-capable CI executor, after building. Preserve `browser-results/` artifacts on failure and success.

The authoring executor cannot launch Playwright under its sandbox restriction. No browser installation, launch workaround, or browser-pass claim is part of the local contract validation.
