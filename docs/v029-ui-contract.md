# v0.29 compact UI contract

## Scope and destinations

The UI reads the public `view.contestedFreight`, `view.contestedBody`, `view.contestedPolitics`, and `view.contestedStrategy` projections. It never reads their owner state, calls forecasts or action quotes during rendering, or grants permissions. The only state dependency in `contested-ui.js` is `selectedSite`.

The eight systems share four earned sections in existing tabs:

- Territory: Deliveries & industry (`territory-contested-freight`)
- Organism: Thought & downstream effects (`body-contested-body`)
- Others: Human responses & leadership (`relations-contested-politics`)
- Operations: Campaigns & shared agreements (`operations-contested-strategy`)

Chronicle retains bounded, dated histories in four folded sections. No new main tab, modal, sticky resource strip or fresh-life controls are added. Other known places receive navigation links only. The Operations handler preserves a projected current strategy destination even when it is not player-owned; native commands still enforce authority.

## Progressive presentation

An absent or `visible !== true` projection contributes nothing. A local row must have `current === true` before its jobs, actions, metrics, scenes, agreements, consequences or local history appear. Identity and the owner's public description are safe for stale rows. Source modules, rather than UI guesses about campaign acts or raw organs, own the capability reveal.

Sections initially remain folded. A plain current summary or at most three interrupted-work/urgent-effect messages stay outside the fold. The section shortcut opens and focuses the existing destination using the measured sticky-shell offset. Inside, at most two next actions are shown initially, preserving the source ordering of available choices and representing both systems when possible. Confirmation-required next steps keep their full warning. Large alternative menus are split into folded semantic groups of at most eight controls. All remaining choices remain mounted inside a stable disclosure. Three interrupted jobs remain prominent; overflow and ordinary background jobs are folded. Background accounts and history remain folded. Inline scenes show their prose and choices without interrupting the entire game; the first expressly ready/urgent scene starts open.

Disclosures have stable `data-key` values, compatible with the existing DOM patch preservation. Narrow layouts use one action column, wrapping copy, and at least 44px controls. No fixed-height action viewport or horizontal scrolling is introduced.

## Required source schema

Each projection follows `{visible, sites, history}`. Site rows follow `{id, siteId, siteName, current, description, summary, metrics, jobs, actions}`. Metrics use `{label, value}`; only strings and finite numbers render.

Actions retain their exact public `{action, payload, label, ok, reason, cost, duration, confirmation}`. Optional `costLabel`, `currency`, `payer`, `civicCost`, `partnerCost`, `committed`, `upkeep`, `reserve`, `capacity`, `description`, and `recovery` appear adjacent to the button. Numeric reserve is kg; a string can supply a more precise reserve or capacity description. Optional source-owned `prerequisite` and `growth` links show the existing tab/section to bring missing formations or grow local bodies. Missing costs are never shown as zero. Only the four public contested command prefixes are enabled.

Payload `confirm` is removed from HTML. Irreversible actions retain an explicit consequence description and use the existing click confirmation path, which adds `confirm:true` only after acceptance. Missing quotes, unknown permission, malformed payloads or absent required consequence text fail closed. Displayed quotes are not a substitute for commit-time owner revalidation.

Jobs use `{id, name, status, reason, recovery, progress, duration, actions}`. Active blocked/interrupted jobs supply the concise attention account. Work percentages reflect supplied progress and never imply guaranteed wall-clock completion.

## Optional owner-specific account fields

- Freight: `agreements`, `markets`
- Body: `network`, `mandates`, `downstream`
- Politics: `doctrines`, `governments`, `leadership`, `leaders`, `promises`
- Strategy: `plans`, `theaters`, `clauses`, `settlements`, `agreements`

Account entries support readable names, descriptions, summary, status/stage, reason, metrics, terms and standard actions. Government entries can add actor/leader names, government, mandate, continuity and turnover count. Doctrine entries can add paid funding and consequence prose. Network/downstream entries can add delay, time apart, pressure, travelling water/soil change, next arrival and recovery. Nested settlement clauses show each named party/place, extraction and stationed-body limits, notice time and missing proof. Participant replies and named payment metrics remain visible. Funded plans show source/destination, committed and remaining supply, reserve, readiness, withdrawal and time limits. Rescue arrivals remain people rather than kg. Larger local accounts fold individual entries. Put actionable plans/settlements on the selected site row; root-only records are not inferred into a local report.

Current `scenes` / `situations` / `scene` entries support `{id,title,speaker,text|body|description,ready,urgent,reason,actions,consequences}`.

Cross-system `impacts` entries use `{label,description,urgent,tab,section,siteId,linkLabel}`. `consequences` may be an array of strings or the same entries. Render only verified projected consequences, such as blocked deliveries depleting a city's buffer or preventing force replenishment. Optional deep links lead to already-mounted destinations. Urgent impact prose stays in the outside-fold notice.

## Verification and limits

Focused UI tests cover reveal, strict current-report gating, no owner reads, all eight named accounts, action confirmation/cancellation, costs/payers/reserves/capacity/recovery, bounded exceptions, source-owned cross-system links, inline scenes, escaping, dated history, actual app composition under current/partial views, and unowned current strategy navigation. Existing coexistence and compact-navigation tests are the directly affected regression set.

Presentation fixtures establish the UI contract only. Live domain command consequences and save behavior belong to domain/integration tests; final actual-browser screenshots and combined playthrough belong to the release checkpoint. No local browser or historical full suite is used. Custom strategy budget editing requires a stable explicit native preview path; prequoted meaningful plan alternatives are supported without suggesting that unquoted edits are available.

## Browser release fixture seam

`prepareContestedBrowserFixtures()` in `scripts/helpers/contested-browser-fixtures.mjs` asynchronously prepares four explicitly declared scenarios and returns keys `contestedFreight`, `contestedBody`, `contestedPolitics`, `contestedStrategy`. Each has `{state,key,tab,section,action,payload,confirmation,cost}`. The initial anatomy/geography is prepared; the politics scenario uses a real observed troop approach and withdrawal to produce its report. No doctrine, office, investigation or victory is inserted as a completed result.

The browser choices purchase a compatible water workshop (48 kg), a distributed instruction (12 kg), the existing council's investigation (18 civic kg), and a currently available funded conquest plan (140 kg in the initial preflight). The helper reads the actual engine projection, requires the exact rendered action to be enabled, strips pre-authorized confirmation from the rendered payload, checks strict input/output reload, verifies a real account payment and an owner record change, and checks population conservation at the moment of commitment. `expectedContestedOutcome` and `verifyContestedBrowserFixtures` are synchronous. Array payloads, including selected force groups, remain actual arrays; browser command matching must compare their contents, not object identity.

This preflight passed against the integrated schema30 runtime on 2026-10-19. It did not launch a browser, claim screenshots or claim a full campaign. The release runner owns visible import/click/export/reload comparisons and 1440px/390px screenshots.

Separately, read-only rendering passed for all three hash-verified original earned v0.23 continuation saves after current migration, inspecting their saved destination and Hollow without advancing the clock or changing game state. New freight/body/strategy controls render from genuinely reached anatomy; politics correctly remains hidden until a new observed event. This proves migrated earned-save presentation, not a v0.29 earned campaign.
