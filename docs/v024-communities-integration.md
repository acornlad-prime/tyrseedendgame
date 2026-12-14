# v0.24 Communities integration

## Registry / lifecycle

Register `['hungerCommunities','Communities','life-world-community-',communities]` in `src/hunger.js`, importing `* as communities from './hunger-communities.js'`. Register after Services and Sovereignty. `createHungerCommunities(s)`, `restoreHungerCommunities(raw,s,legacy)`, `hungerCommunitiesAction`, `Tick`, `View`, `History`, `Work`, `WorkReason`, `SpaceReserved`, and `Effects` are exported using the normal full `hungerCommunities…` names.

Restore requires the existing hungerServices, hungerSovereignty, campaignResidents, dominion, and campaign factions already restored. Evolution household records are only read for present-tense portraits, not validation. Native outer schema 23 should restore this module strictly; prior schema <=22 must pass `legacy=true` for this module alone. Do not pass legacy=true to all existing hunger modules, which would discard v22 records. Legacy initialization has no invented commitments, dependence, or receipts.

The aggregate work allocator supplies the existing `f.hungerRates`, already accepted directly by this module. A dedicated alias `f.hungerCommunitiesRates` is optional. No additional allocator, upkeep bank, population, or currency exists. The normal registry `hungerSpaceReserved` sums the real fallback/inspection footprint. `hungerRecord` currently searches jobs/structures/passages; adding `.arcs` makes optional central record lookup work. Work itself returns named copies with `status:'building'`, so it does not depend on that lookup.

Import `hungerCommunitiesPanel` from `hunger-communities-ui.js` into the app and render it with the same `(s,view,{escape})` signature as other hunger panels. All commands use `data-life-payload` and `life-world-community-`.

## Actual industry effect: exactly one hook

Import `hungerCommunitiesEffects` in engine.js. At the end of the existing `combinedInstitutionEffects(...).industryMultiplier` product (currently campaignFrontiers × campaignResidents × evolutionRegions), multiply once by `hungerCommunitiesEffects(s,site).industryMultiplier`. This feeds the existing dominionIndustry production total, player/civic split, and real banks. Do not also multiply in dominionIndustry or the income settlement.

Effects: fallback 1.05; dependent roster 1.10; unresolved dispute .85; offer/building/withdrawn/suspended 1. Multiple distinct local arrangements multiply. No gain creates residents, ownership or a parallel output balance. Continuing power/maintenance is tested in the module tick; real supporting service, access, ownership and occupation epoch are also checked directly by the effect getter. Existing service tick must precede Communities, as the registry order above does.

## Content and evidence

Three chains: water night-valve book, industrial lunch tin, transport return-address board. Each has a funded work roster, fresh-delivery dependence, public inspection versus restricted testimony, a renewed fallback/dependent/notice decision, and a later cross-chain hearing. Delays are actual delivery gates, not idle timers. Finite containment can exhaust before another gate; explicit withdrawal with notice is available for any funded stage, including unfinished work. The independent supporting service remains under its original controls.

Water/industry evidence references actual hungerServices jobs and processed/paidUpkeep receipts. Transport references actual paid civic journey arrivals at the receiving site. Every initial receipt ID and quantity is validated against those ledgers. Transport does not pretend a cargo voyage moved passengers. Native restoration checks stage/choice chronology, costs against stats.spent, progress time, source bounds, space, and quota-account conservation; history is bounded to 120 entries.

Households refer to the existing water-house, shift-house and refuge-house only while the real household is `home` at that site. Lost or moved portraits are not duplicated or resurrected. Existing local resident delegates are reused, including replacements. Where no such organization is at the site, named administrative roles provide a local official without adding census entries. Investigations retain the official's name at the time.

Occupied variants display quota forecasts from actual existing industry, and copied investigated receipts. Relief/enforcement delegates to hungerSovereigntyAction and its exact authority, reserve, garrison, protection, bank and damage rules; it does not implement its own treasury transfer. An investigation never collects a forecast. Changing occupation epoch suspends the old arrangement, preserving its history and the actual quota's arrears.

## Verification / known boundaries

Run `node --test tests/hunger-communities.test.js` (focused module tests only). Parent integration must test outer schema23 restore and rendering, real allocator operation, and exactly-once industry settlement.

This slice deliberately does not create new transport simulation or census entries, does not guarantee a chain at every site, and adds no gate to old valid endings. A third transport delivery must be arranged through existing civic journey controls; a completed one-shot journey is not repeatedly counted. There is one chain of each type per site, bounded at 90 chains overall. Replacement occupations suspend rather than inherit old undertakings; re-chartering that exact old chain is not included.

## Player-facing follow-up

Direct community purchases use the displayed local cost, without an additional protected/export-reserve floor. If supplied, `api.projectReason(s,cost,t,slots)` checks ordinary project prerequisites for funded choices (one attention slot for the initial roster, zero for later immediate decisions). Notice needs only its own solvency/authority checks so an unsupported service can be closed. Existing Sovereignty enforcement reserve rules are unchanged.

The main panel now uses human stage names and recurring chain-specific testimony; numeric effects, receipt counts, progress and blocked reasons live in local-account details. Public reporting and scientific certification diverge after published versus restricted inspections; labor and meeting-room viewpoints return after the outcome. These are situated witnesses attached to the same access/space decisions, not independent belief factions or opinion meters.
