# v0.23 feeding and political arrangements

## Current choices, not earned endings

`s.hungerSovereignty` holds one `strategy` and one `government`. Both are initially null. Historical configurations remain in their existing evidence ledgers. A strategy/government change consumes local biomass above the protected reserve, takes supplied simulation time, and does not change any population, daughter, title, fleet, agreement or earlier achievement. The old choice operates until completion. Cancellation returns only the unworked part to the original body; abandonment returns nothing.

Legacy restore describes actual non-default feeding policy (`cultivate` / `consume`), with unknown adoption date, no invented expenditure or historical record. Government is adopted only when supported by surviving actual subjects, civic access or independent member consent. `mixed` and unsupported historical labels stay uncommitted.

All 16 feeding/government combinations are available when their physical prerequisites exist. `HUNGER_PAIRINGS` gives each a distinct identity and two paid operating modes with ongoing local power, metabolism, habitat or treasury-reserve tradeoffs. A mode applies only to its actual participating class of body. Independent daughters never receive a parent's metabolic order. An incompatible or missing local participant suspends the relevant benefit rather than rewriting ownership.

## Core integration contract

Imports:

- `createHungerSovereignty()`
- `restoreHungerSovereignty(raw, state, legacy = false)`
- `hungerSovereigntyAction(state, action, payload, api)`
- `hungerSovereigntyReason(state, action, payload, api)`
- `hungerSovereigntyEffects(state, site)`
- `hungerSovereigntyTick(state, forecast, dt, api)`
- `hungerSovereigntyView(state, api, forecast)`
- `hungerSovereigntyEvidence(state)` and `hungerSovereigntyHistory(state)`
- `HUNGER_STRATEGIES`, `HUNGER_GOVERNMENTS`, `HUNGER_PAIRINGS`, `HUNGER_FEEDING_CYCLE`
- UI: `hungerSovereigntyPanel(state, view, {escape, num, actionButton})`

The action prefix is `life-hunger-policy-`. Suffixes and payloads:

- `strategy` / `government`: `{id, sourceId}`
- `cancel` / `abandon`: `{}`
- `pairing`: `{id: pairingId, choice: modeId, sourceId}`
- `quota`: `{siteId, amount}` (whole 1–500 biomass)
- `relief`: `{siteId, amount}` (positive actual arrears to forgive)
- `enforce`, `end-quota`, `breach-quota`: `{siteId}`

`api.note` is optional; `api.authorityReason` is honored for paying sources. The pure action guard also accepts ordinary engine actions and returns an empty string unless this current policy adds a factual conflict. Put it before dispatch, and call it for ongoing destructive swarm work. It prevents old free dropdowns from overwriting a paid current policy, enforces actual Partnership/Commonwealth member rights, and disallows eating the last Dominion subject while retaining Dominion government. Unrelated outside targets are not morally locked.

## Single forecast and conserved industry

`hungerSovereigntyEffects` is pure and returns:

- `feedPolicy`: null, `mixed`, `cultivate` or `consume`; use it before the existing native feeding multipliers, keeping existing local land-use checks.
- `gatherMultiplier`, `regenMultiplier`, `maintenanceMultiplier`: multiply the existing matching quantities once.
- `serviceDemand`: add to existing local energy obligations. Includes 1 energy at a pending transition or quota-administration source.
- `industryTransferShare`: a fraction of an occupied productive host's **existing civic remainder**. Start with one `dominionIndustry` quote. Transfer `quote.civic * share` from `civic` to `player`; preserve `total` exactly. Use this same adjusted quote for both controlled income and faction income. Never independently increase player income without subtracting civic output. Negotiated extraction keeps its exact agreed terms.
- `reason`: localized diagnostic text.

Call the tick after canonical forecast income is applied. It records actual `forecast.controlledIncome[siteId] * dt` while parasitism is current, as cumulative `parasiticTaken[siteId]`. Missing flow supplies no historical proof. Policy transition progress uses the minimum of `siteRates[source].service` and `maintenanceFactor`; tick never reapplies forecast metabolism or industrial output.

## Devouring Dominion's feeding cycle

Conversion + Dominion preserves a mixed metabolism in surviving occupied subject regions while converting other permitted ground. A quota requires a real occupied productive community, its existing civic treasury, and a paid provisioned garrison. Funding costs 30 local biomass and takes 45 supplied seconds. Its first payment is due one feeding cycle after completion.

A feeding cycle is seven campaign days compressed to 420 simulation seconds; this abstraction does not change other narrative clocks. Existing ordinary industrial terms continue separately. Due payments debit the existing civic treasury and credit the occupied body's biomass. Default protection leaves 80 civic biomass; specific pairing modes preserve 160 or leave only 40. No parallel bank or free matter exists.

Shortfalls remain exact arrears. Missed cycles increase resistance by 3 and lower civic relations by 2. Collection exceeding 35% of the body's baseline gross weekly industry reduces its actual industry (up to 10% per cycle), with political consequences. Enforcement costs 40 local biomass, takes only actual remaining treasury, reduces industry 3%, raises resistance 10 and lowers relations 8. Relief forgives a chosen part of recorded debt without creating material.

Collection pauses if the original subject, occupation epoch, civic title, garrison, services or current Dominion government disappears. Old receipts and debt remain. Quotas can end without deleting unpaid balances. A compliant community retains its promised survival through the current feeding cycle. Explicit betrayal costs 60 local biomass, resistance +20 and relations -25; other treaty/member rights and the last-subject rule still apply.

## Validation and verification

Native restore uses exact shapes, known IDs, finite numeric bounds, real sites/actors, chronological records, cumulative financial conservation, authentic transition costs/durations, and bounded histories (80 transitions, 24 quota events per site). It does not infer paid capital from a label.

Focused tests: `node --test tests/hunger-sovereignty.test.js`. They cover all 16 actually funded combinations, alternate mode effects, source/consent loss, actual host receipts, treasury conservation, overextraction, arrears, relief, betrayal, legacy migration, native corruption, bounded histories, pure escaped UI, and ended-game atomic rejection. Full-suite/browser verification belongs to integration.
