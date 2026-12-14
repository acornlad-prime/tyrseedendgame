# Paths integration (v0.25 candidate)

## Scope and files

`hunger-paths.js` owns an optional, bounded ledger of promises and references to ordinary native work. `hunger-paths-ui.js` renders it. The separately authored `hunger-paths-content.js` supplies all sixteen pairing voices and three stages. It introduces no material bank, progress allocator, automatic reward, global multiplier, ending gate, or all-path checklist.

Commit this module after the content, Life Account, and Incorporation modules. Tests import real Life Account and Incorporation APIs; the production Paths runtime receives the latter optionally through the engine API.

## Required root hooks

1. In the generic Hunger systems registry import this module and register `['hungerPaths', 'Paths', 'life-path-', paths]` **after native systems including Incorporation**. Its generic create/action/tick/view/history/restore names match the registry. No Work, ServiceDemand, SpaceReserved, or BiomassDemand exports are needed: native ledgers already own all costs and work.
2. Save/restore `hungerPaths`, using the current release schema boundary for legacy migration. `restoreHungerPaths(raw,s,true)` deliberately returns an empty record. Do not reconstruct accomplishments from old government labels, elapsed time, or prior assets. Restore the native ledgers before Paths so exact receipts can be validated.
3. Call `hungerPathsReason(s,action,p)` in the ordinary command preflight, not only in the `life-path-` dispatcher. This is necessary for pledged-site consumption/stripping protection. It is pure and does not import Paths into sovereignty, avoiding a module cycle. Keep the guard active after a policy change.
4. Expose `hungerPathsTreasuryFloor(s,siteId)` through the existing API. In native sovereignty `tributeTick`, max this value with the existing operating-mode treasury floor before `remit`. This ensures automatic collection honors a promise as well as manually requested quota/enforce commands. The callback is zero for unrelated sites, successor owners, ended occupations, or withdrawn promises. Independent third-party depletion causes recorded interruption; it is not blocked globally and creates no money.
5. Engine API dependencies: `command(s,action,p)`, `home(s)`, optional `authorityReason(s,site)`, normal native frontier/service/force APIs, `hungerIncorporationView(s,api)`, and current `hungerIncorporationFeedQuote(s,site,count)`. Extraction renewal reads native paid-service repairSeconds/sustained-occupation evidence; no user-supplied frame can complete it.
6. Render `hungerPathsPanel(s,view,helpers)` using the normal delegated `data-life-payload` event handler. Coercive actions have an explicit expanded review/confirmation; normal path choices never supply coercion confirmation unless that exact choice is clicked.
7. Run Paths tick after ordinary costs, service output, civic work, quota remittance, fleet movements, incorporation support, and daughter decisions. Tick is an observer with no elapsed-time achievement loop.

## Three-stage model

- Stage 1 (index 0): actual current pair and selected lawful local body open a situation. Local population, industry, feedstock, reserve and authority are captured in its opening. No fee and no achievement.
- Stage 2 (index 1): a native paid job or transfer is bound by identity. Civic extraction can first create an unpaid offer; exact counterterms are shown before a separate accept. Incorporation must fund its real petition and receive the institution's actual bounded, expiring decision.
- Stage 3 (index 2): receipt-specific evidence establishes the consequence. The promise continues to depend on its supporting asset/right. Losing support causes `interrupted`, preserves the earned history, and asks for explicit repair/renewal or withdrawal.

All prior paid work continues under its native system after a policy change. An unfunded earlier situation cannot start new work until its pair is current again. Withdrawing a path pledge never silently terminates a service, refunds an asset, changes a treaty, releases a prisoner, or deletes people. Actual quota and daughter-compact withdrawal are separate explicit native choices.

## Mechanical matrix

| Family | Unified | Dominion | Partnership | Commonwealth |
|---|---|---|---|---|
| Cultivation | Paid carbon habitat protection versus actual public-water guarantee on commanded ground | Same physical choices at the original occupied living subject, with a real 160-biomass civic survival floor | Same physical choices tied to the exact independent civic access agreement and surviving residents | Same physical choices on parent ground adjacent to a separately owned daughter and her continuing transit compact |
| Parasitism | Real occupied or civic host: protected 15%/generous proposal versus larger 35%/steady proposal, native counterterms binding | 30 biomass/45 supplied seconds funds 20 or 100 per-cycle quota; actual first payment and later arrears matter; forgive only real arrears or end collection | Actual institution accepts/counters/refuses extraction and autonomy, with compensation and ongoing services; an independent title can cap the requested share | Transfer 120 from the actual parent heart to daughter reserve; observe her subsequent paid project and surviving result; optionally end the real contribution/transit compact |
| Migration | Paid voyage with actual named passenger cohorts versus a maintained, protected return body | Same alternatives remain tied to original subjects and occupation; a return-body promise protects the civic floor | Same alternatives retain the exact civic access agreement; a passage grants no destination title | Parent-owned vessel and parent return body only; daughter's compact, bodies and vessels remain separately owned |
| Conversion | Finite native ground, real forced living incorporation, civic petition when eligible, or explicitly destructive civilian feeding | Real occupation required for coercive civilian actions; separate uninhabited native ground remains selectable; the last subject's continued status is not invented | Only actual civic petition/consent can authorize living incorporation; finite ground must be outside inhabited homes and all native rights remain binding | Only own parent ground and actual consenting civic pools; daughter's adjacent membership never authorizes using her body or residents |

Native ground conversion requires the ordinary paid foothold first. Marine migration requires an existing paid passenger-capable vessel, actual consenting passenger manifest, sufficient material for passage/life support, and ordinary route rights. Paths does not build or grant these prerequisites.

## Receipt evidence and ongoing consequences

- Carbon: native service build 180 biomass / 120 supplied seconds; at least 30 stored CO₂ units, active maintenance. Water: 110 / 80; at least 300 actual water units with active maintenance. Native upkeep and service power continue. These quantities come from paid output, never elapsed time alone.
- Tributary path: native quota job 30 / 45; first actual remittance after a full feeding cycle, no arrears, original occupation. Arrears cause interruption and enable real relief.
- Host terms: actual funded terms-job identity plus exact completed terms and subsequent native paid-service repairSeconds or sustained occupation. Power on the completion tick alone is insufficient. A counteroffer has no achievement or payment until accepted. Service breach or replacement of terms interrupts.
- Daughter: the gift is not success. A new native project must be observed after the transfer; its surviving knowledge/anatomy must be witnessed under her own authority. Her reserves and work remain hers.
- Passage: original vessel, destination, and exact passenger cohort IDs; require actual arrival and surviving recorded cohorts. No remote credit, invented passengers, or free founding rights.
- Ground: exact native convert job, positive processed stock, surviving active territory.
- Living incorporation: exact completed native incorporation job plus matching positive supported batch. Civic deliberation alone is insufficient. Support failure is interruption; death remains a real native life-account outcome.
- Destructive feeding: exact completed native feed job. Its consumed resident loss cannot count as a living batch. Current native feed quote owns cost, duration and fictional yield.

## Verification and integration cautions

Unit tests cover all content IDs, current-pair/local-authority opening, native payments, no timer-only completion, cross-policy protection, public-service failure and explicit renewal, no mutation from views, strict save corruption rejection, empty legacy migration, scoped treasury floor and independent depletion, actual quota remittance/relief, civic counteroffer/payment/work, daughter reserve/asset ownership, consent-based living batches, irreversible deaths, and actual passenger passage.

Keep `hungerPathsReason` and the tribute floor hook on the main command/tick path. Testing only the panel would miss both. Parent integration must also verify a v0.24 save upgrades with empty Paths and a v0.25 save round-trips native ledgers before this one. Old paid records are not cleared when the current pair changes.
