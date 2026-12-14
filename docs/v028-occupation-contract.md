# v0.28 continuing occupation contract

## Scope and ownership

This prospective module manages life **after conquest**. It owns no reserve,
census, formation, civic treasury, death receipt, tribute receipt or institution.
Inspection snapshots are dated, non-additive observations of those owners.

- State: `s.coexistenceOccupation`, version 1, neutral creation and missing-state migration.
- Runtime exports: `createCoexistenceOccupation(s)`, `restoreCoexistenceOccupation(raw,s)`,
  `coexistenceOccupationAction(s,action,p,api)`, `coexistenceOccupationTick(s,f,dt,api)`,
  `coexistenceOccupationView(s,api)`, `coexistenceOccupationEffects(s,site,api)`,
  `coexistenceOccupationGuard(s,action,p,api)`.
- Additional pure quote: `coexistenceOccupationActionQuote(s,action,p,api)`.
- Native completion callback: `coexistenceOccupationNativeCompleted(s,j)`.
- All commands use `life-coexistence-occupation-` and an explicit `siteId`.

## Native integration

Required API:

- `nativeQuote(s,action,p)` and `nativeAction(s,action,p)`, preserving the ordinary
  action guards, ownership, current strategy, population reservations and consent.
- `nativeTargetVisible(s,siteId) === true`, fail-closed for command and projection.
- `authorityReason(s,site)` for current direct command.
- `coexistenceOccupationNativeReady: true` only with the completion hook installed.
- Dominion completion invokes `api.coexistenceOccupationNativeCompleted(s,j)`
  **after successful terms/reconciliation mutation and before dropping the job**.
  The callback requires the exact bound job ID, full progress, matching cost,
  timing and terms. Cancellation or a later identical project cannot impersonate it.

The bridge permits `dominion-terms`, `dominion-accept`, `dominion-reconcile`,
`dominion-consume`; `life-incorporation-feed`, `life-incorporation-incorporate`;
and `life-hunger-policy-quota`, `-relief`, `-enforce`, `-end-quota`, `-breach-quota`.

Apply `effects.industryMultiplier` exactly once to the same industry calculation
used by both player and civic production shares. Add `effects.biomassDemand` to
locally payable biomass upkeep and `effects.serviceDemand` to service energy.
Expose the **actually paid** administration biomass rate as
`f.siteRates[siteId].coexistenceOccupationUpkeep`, and expose forecast-era
`dominionUpkeepDemand` alongside paid `dominionUpkeep`; this module observes those
rates and never debits reserves itself. No new levy or government income exists.

Call module tick after the native Dominion, incorporation and quota ticks so it
can recognize their outcomes. Call the pure guard before module dispatch and
native quote if desired; it never calls nativeQuote and cannot recurse. No new
autonomous veto is installed: existing civic escape, service, quota-survival,
custody and consent owners keep their decisions.

## Consequence chains

1. **The concealed return.** Fund an exact 30-biomass, 45-second native terms
   administration to inspect the occupied office. Its completion callback records
   the actual local population, industry, quota arrears, supplied administration
   deficit and sustainable quota allowance. No report appears on funding,
   elapsed time alone, cancelled work, or unrelated identical terms.
2. **Clerks demand protection.** Generous services, local administration and 15%
   extraction cost native terms work, native service upkeep, a real supplied
   garrison, and 0.04 biomass/s plus 0.5 energy of continuing administration.
   Collaborating clerks restore the occupation output multiplier from 0.78 to
   1.0. Losing provision or the garrison causes neglect; after 60 unsupported
   seconds the multiplier is 0.6. Protection never removes occupation or grants
   civic consent, labor consent or personal custody permissions.
3. **Durable coercion.** Steady services, central command and 65% extraction are
   separate paid terms. They sustain 0.9 industry efficiency and earn the
   timetable scene only after 90 supplied administration seconds. This is stable
   coercive government, not consent.
4. **The quota consumes its future.** A restrained quota uses native treasury
   transfers. Excess quotas use native industry damage and real arrears;
   enforcement costs 40, seizes available civic funds and damages industry 3%.
   Relief forgives existing debt without moving material. Funding is not active
   quota evidence: the module follows the exact funded history event and waits
   for native terms completion, distinguishing same-time cancellation/refiling
   by cumulative native administration spending.
5. **A meal or continuing subjects.** Limited feeding reserves at most 10% of
   the current population per full 420-second feeding cycle and leaves productive
   survivors. Each batch needs confirmation. Larger feeding is a separately
   reviewed action that removes proportionate native industry alongside the
   killed people. The module never automates another feeding batch. Native
   quota survival promises must expire or be explicitly breached first.
6. **Life in custody.** Native compulsory incorporation preserves the existing
   census and creates native support obligations. The prose preserves origin,
   captivity and absence of labor consent; no duplicate residents are counted.
7. **Returning control.** Paid native reconciliation must restore the prior
   civic owner. Independent access then permits a proposal, native counteroffer,
   explicit acceptance, compensation, and supplied completion. This production
   share cannot be confused with occupation tribute or permission to feed.
8. **No next return.** Native finite ground consumption processes at most 1,200
   existing stock, records remaining resident destruction in life-account,
   removes industry, and ends future living tribute. Resident deaths do not
   create extra food biomass.

## View contract

`{visible,sites,history}`; each site has `id`, `siteId`, `siteName`, boolean
`current`, `description`, `summary`, `narrative:[{id,title,text}]`,
`metrics:[{label,value}]`, `actions`, `jobs`, `history`.

Actions contain `{id,action,payload,label,ok,reason,cost,duration,confirmation}`.
The plain confirmation string must be shown before adding `confirm:true` to a
destructive command. Read-only view/quote calls do not enroll occupations,
record observations, initialize native owners, spend, or update counters.
Unavailable local knowledge removes live metrics, narrative, jobs and actions;
only previously issued commitments are projected. A reconquest is a new epoch
and cannot inherit the old inspection, protection, or limited-feeding authority.

## Persistence and verification

Missing legacy state is neutral. Explicit inspection can prospectively enroll
an existing occupation; elapsed migration never reconstructs earlier consent,
inspection or payment. Every restore enforces exact shapes, bounded lists and
IDs, chronology, native job identities and costs, finite inspection arithmetic,
completion references, and exact finite-consumption death receipts. A native
cancellation immediately before save may leave a funding record awaiting
reconciliation; restore retains it without awarding completion, and the next
tick marks it interrupted. Original
native owners restore first. Ending freezes actions, tick and native callback.

Focused test command:

```
timeout 90s node --test tests/coexistence-occupation.test.js
```

The focused harness runs real Dominion, quota and incorporation commands. Until
native integration is cherry-picked, it invokes the completion callback on the
original completed Dominion job and supplies the forecast administration debit.
This tests the module contract, not final engine dispatch/UI. Engine forecast,
save/restore and browser route acceptance belong to the coherent integrated
checkpoint; no full historical suite or browser run was used here.
