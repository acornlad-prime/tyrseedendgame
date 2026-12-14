# Generational correspondence

The new `campaign-legacy` module gives each actual daughter a bounded, linked family account. It does not create actors. Paid descendants bind the existing founding record and its original body; entrusted daughters bind their existing identity and the body where this account first observed them.

## Four three-letter arcs

1. **A voice of her own:** a claim on her future; her own water/power drawing or, after a respectful first answer, her own finite tissue-repair offer; a letter about what actually happened.
2. **The promise under strain:** a dispute shaped by parent feeding/government and her mandate; compensation, a changed policy, a real gift or the termination of a named agreement; a new reciprocal route, alternate project or supply parcel; the actual result.
3. **The distance between hearts:** recognition, a negotiated boundary, continued entrusted authority or a genuinely consented integration; paid passage, a finite return parcel or an unrestricted endowment; what returning actually meant. Integration ends the separate correspondence rather than recreating another autonomous daughter.
4. **What one generation owes another:** help for an actually existing named sister, or an intergenerational exchange when no sister exists; a finite return or onward journey; a final account that preserves the different owners. A sister-support repayment offer requires the original eighty biomass to have actually arrived.

Letters are separated by simulated time. Closing letters wait for the actual named paid work to complete, end or be lost. They do not block time, create modal decisions, or assign affinity rewards. The reading panel keeps prose separate from collapsed costs, consent checks and accounting. Every family is reachable through twelve-address pagination.

## Actual consequences

Ordinary validated commands handle:

- Daughter gifts, independence, redirection, negotiated compact and voluntary integration
- Global feeding-policy concessions
- Joint grid/watershed commitments, breach compensation and termination
- Paired federation proposal/acceptance for actual aid freight or reciprocal stations

The one direct local operation is a voluntary daughter-owned repair: forty biomass from her actual holding repairs up to 0.2 existing tissue-health damage. It requires a respectful prior answer, current trust, full local maintenance/service, no conflicting funded work and the survival reserves of all her own bodies. It cannot replace anatomy, territory, inhabitants or a lost mind.

A joint family project additionally protects her existing survival reserve. Each ordinary commitment retains its own source, target, owner, funded shares, work and continuing rights. There is no new treasury, population pool, upkeep system or periodic reward.

Proposal and acceptance are preflighted and committed atomically. A refused or throwing command cannot leak a payment, proposal, grievance or other state mutation. Stale replies bind a unique opened-letter ID and cannot answer another daughter’s letter.

## Engine integration contract

State field: `s.campaignLegacy`.

Exports from `src/campaign-legacy.js`:

- `createCampaignLegacy(s)`
- `restoreCampaignLegacy(raw, s, legacy = false)`
- `campaignLegacyAction(s, action, payload, api)`
- `campaignLegacyTick(s, forecast, dt, api)`
- `campaignLegacyView(s, api, forecast)`
- `campaignLegacyHistory(s)`
- `campaignLegacyEpilogue(s)`

Panel export: `campaignLegacyPanel(s, view, helpers)` from `src/campaign-legacy-ui.js`; accepts the shared view containing `campaignLegacy` or its own view directly. Include `src/campaign-legacy.css`. Actions use `life-legacy-` and the existing `data-life-payload` convention.

Required API: `command(state, action, payload)`, `forecast(state)` for local repair validation, and optional `note`. All other authority remains in ordinary commands. No attention, upkeep, effects or loss hook is required. Register/restore after daughters, descendants, governance and federation have been restored. Tick after ordinary ownership/birth changes; it only observes newly existing daughters. Current native root schema must include this field. Legacy root saves initialize an empty correspondence record at their current simulation time and get no retrospective achievements or material rewards.

Histories and references survive later loss, integration, cancelled freight and terminated agreements. Restoring receipts checks canonical scene/choice identity, ordered stages/times, actual actor/body/founding references, ordinary paid agreement/federation references and exact paid amounts. Aged authentic public agreement histories may have rolled over; their stable paid owner records remain the source of truth.

## Bounds

- Up to 512 existing minds, twelve staged records per mind; no silent disposal of their obligations
- One selected letter and at most four command previews
- Twelve paginated addresses and twelve recent history cards per render
- History API returns at most 96 recent records; ending summary returns at most sixteen observed families
- View functions do not mutate state or advance work

## Focused verification

Run `node --test tests/campaign-legacy.test.js`.

The focused suite exercises real paid founding, entrusted identity, rights and policy changes, own-reserve protection, local repair, exact shared invoices, completed and interrupted freight, sister identity binding, conditional repayment, voluntary integration, unreversed loss, stale replies, atomic failures, escaping, pagination, pure views and adversarial native saves. It uses prepared capital/maintenance fixtures and ordinary mutation implementations rather than claiming a complete fresh campaign.
