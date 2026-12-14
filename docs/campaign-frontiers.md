# Local futures: integration and verification

Ten existing places gain mutually exclusive local ways of living, followed by a later choice after 180 actually supported seconds. All four starts, two continental ecologies, and four authored offworld destinations are represented. There are 20 initial choices and 20 place-specific later responses.

The module does not create or move population, anatomy, feedstock, civic reserves, discoveries, vessels, or territorial permissions. It pays construction from the exact local biomass reserve. Its operational consequences are local gathering multipliers, power, ecological regeneration where geology permits it, civic-industry multipliers, defense, protected feedstock, and reserved terrain space. Costs continue in local biomass and ordinary service energy.

## Files

- `src/campaign-frontiers-content.js`: place identities, choices, numeric terms, and later reactions
- `src/campaign-frontiers.js`: state, receipts, pure limits/effects/view, actions, and shared-forecast settlement
- `src/campaign-frontiers-ui.js` / `.css`: progressively disclosed, escaped cards; selected place and unanswered later questions open first
- `tests/campaign-frontiers.test.js`: focused module coverage

## Integration contract

Store the result of `createCampaignFrontiers(s)` at `s.campaignFrontiers`. Native schema-20 saves use `restoreCampaignFrontiers(raw,s,false)`; legacy schema-19 saves use the `legacy=true` branch, which creates only empty choices. All module data is strictly validated and cloned.

- `campaignFrontiersAction(s,action,p,api)` handles `life-frontier-commit` and `life-frontier-develop` with `{id: regionId, choiceId}`; `life-frontier-cancel` with `{id: jobId}`; `life-frontier-withdraw` with `{id: regionId}`. Other prefixes return null.
- `campaignFrontiersWork(s)` gives building jobs with `id`, `siteId`, `energy`, and `attention` for the same attention allocation and local energy pass as other paid work.
- `campaignFrontiersProjectReason(s,job,api)` gives the continuing-work blocker. Supply `f.campaignFrontiersRates[job.id]={rate,reason}` from the shared work allocator.
- `campaignFrontiersBiomassDemand(s,site)` is local biomass per second. Allocate from opening stock before transfers, deduct exactly once in the engine, include it in biomass-rate and total upkeep reporting, and pass the prepaid rate as `f.siteRates[site.id].campaignFrontiersUpkeep`.
- `campaignFrontiersServiceDemand(s,site)` adds local service-energy demand to the existing obligation/service fraction. It includes recoverable suspended commitments so they can resume.
- `campaignFrontiersEffects(s,site)` returns `{supply,defense,regen,gatherMultiplier,industryMultiplier}`. Add the first three; multiply existing gathering capacity and industry by the latter two. Defaults are 0/1. Positive effects require successful prior service and current authority. Finite quarry, lunar, and Cinder choices never generate regeneration.
- `campaignFrontiersProtectedStock(s,site)` reserves a floor of the existing feedstock. Combine with other protected-floor hooks using **max**, not sum, and use the same combined floor for gathering and diagnostics. No second material reserve exists.
- `campaignFrontiersSpaceReserved(s,site)` is terrain room occupied by actual paid pending or completed commitments, including later work. Add it to shared anatomy reservations so building, moving, refitting, and quote UI see the same physical constraint. Suspension does not release a habitat's physical footprint.
- Expose `api.frontierSpaceReason(s,site,extraSpace)` or `api.anatomyLayout(s,site)` / `api.anatomyView(s,site)` with `.space.free`. Starting local work checks the common layout before paying. Do not subtract frontier reservations a second time if anatomy already includes them.
- `campaignFrontiersLandUseReason(s,site,purpose)` blocks `consume`, `strip`, or `conversion` while a protected commitment survives. The explicit withdrawal action forfeits capital and the future choice before freeing the floor. Also wire this through ordinary stripping rights, including continued old jobs where appropriate.
- `campaignFrontiersTick(s,f,dt,api)` runs once after normal resource accounting. It never debits prepaid upkeep again, fabricates missing allocations, or grants work time before its start. A bounded last-tick timestamp prevents duplicate or unelapsed ticks from replaying support and reactions. It needs ordinary `.service` and `.maintenanceFactor` site rates as well as the named upkeep rate.
- `campaignFrontiersView(s,api,f)` is pure and bounded. Add it as `view.campaignFrontiers`. Render with `campaignFrontiersPanel(s,view,helpers)` and load the module CSS. Buttons use existing `data-life-payload` handling.
- `campaignFrontiersHistory(s)` is bounded, derived evidence with `{kind,id,siteId,at,text}`. It includes actual choices, mature reactions, and completed later responses.

The module imports only its own static content. Anatomy and governance can import its pure hooks without creating a module cycle.

## Important edge behavior

- Civic choices require current actual residents, the named council, ongoing access and non-hostile relations. Direct rule does not substitute for civic consent. Reservoir water choices also recognize the existing water-service agreement.
- Another mind's holdings and reserves cannot fund local work. A territory-owner change loses the commitment rather than silently transferring its benefits.
- Native save validation verifies bounded identities, definitions, payments, work progress, completion times, cancellations, losses, parent/development links, and maturity evidence.
- Old direct stripping is recognized from the shared stripping ledger. Reserving stock into a stripping job suspends a habitat; cancelling before processing can restore it. Actual ground destruction permanently loses the paid habitat. Ordinary regrowth cannot resurrect it.
- Withdrawal releases the floor and space, loses committed capital once, and does not unlock the other initial choice for repeated bonuses.
- Pelagos reactions refer to the younger mind only if actually contacted and to settlers only from real passenger cohorts. Cinder has no invented human miners. Lunar and Vesper use their authored actual societies.
- Depleted finite ground can retain a paid shelter, but no gathering multiplier can produce material from zero feedstock.

## Focused verification

Run `node --test tests/campaign-frontiers.test.js`. The isolated tests cover all 20 initial commitments, one later response at every place, shared work/time/upkeep, pending space and protected ground, cancellation, loss, civic rights, offworld truth, native-save tampering, migration, and pure escaped UI. They do not constitute an integrated engine or browser pass; the parent integration must verify shared forecast accounting, anatomical limits, ordinary stripping gates, and final UI placement.
