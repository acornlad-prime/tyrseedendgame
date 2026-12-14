# Compact settlement policies

This continuation consumes the existing Living Planet cycle, civic provision escrow, regional construction owner and command dispatcher. It creates no production, bank, construction queue, free capital or retroactive payment. All ecology is fictional game state.

## Standing construction authority

`life-planet-plan {siteId, projectId, maxStarts?}` now authorizes a bounded standing plan. The default is one project. `reconstruct` alone permits up to three starts; other listed regional alternatives permit one. The read-only quote contains the current per-start local/civic costs and their separate total authorization ceilings. Arming pays nothing and completes nothing. An old `plannedAlternative` label never grants this permission.

The existing 60-second settlement cycle checks the actual named site and original civic partner, then calls injected `api.command(state, 'regional-development-start', {id,siteId})`. The engine already supplies its full dispatcher and `api.regionalDevelopmentView`; no new native hook is needed. The dispatcher retains story, human trust, civic, continuity and other current safeguards. The regional owner alone debits each actual bank, records paid capital, allocates energy/attention/work, completes infrastructure and supplies ongoing service. Its local construction slot prevents simultaneous duplicate starts. A stopped plan leaves paid construction with that owner.

Standing starts retain the local protected reserve and the stricter of the existing 160 kg civic floor and all applicable Hunger Paths floors for that civic owner. No floor is an additional debit. Gross authorized spending counts every start even if the native owner later refunds a cancelled project. Cancellation cannot refill the allowance. The existing 5,000-row regional retention ceiling also stops automatic starts; paid records must not be discarded to make room.

Current damage, corridor consent, native project requirements, free attention, sufficient material, and story moments can pause starts. Loss of the original body command or a change of civic owner disables the plan rather than transferring permission. `life-planet-plan-stop {siteId}` stops future starts without withdrawing civic money or cancelling a paid project. While the body remains commandable, stopping does not require renewed civic trust or a funded reserve. New authorizations need a new explicit action.

Examples of actual benefit remain the regional owner's effects: completed reconstruction restores 0.35 infrastructure and 0.12 ecology; completed and currently permitted civic catchments improve water service. The compact view checks current regional project permission before describing an alternative as effective. Merely choosing a direction supplies none of those effects.

## Existing food buffer

`life-planet-ration {siteId, policy}` chooses between meeting the measured food shortfall and issuing at most half of the current civic provision store in one cycle. Both use the same measured population and food requirement. The second preserves some actual buffer at the cost of lower current food coverage. It does not reduce residents' requirements, create supply, multiply existing production, or imply a death count.

Only the same current civic owner can issue its existing store. The actual amount issued remains in the existing `provisionSpent` total and expiring coverage record, which the regional food/housing/industry owner already consumes. The rule's civic owner is retained; a successor gets neither its policy nor its stored material silently. Treasury allocation remains a distinct explicit paid transfer. There is no automatic debit of either the player reserve or a civic treasury for food.

## Freight boundaries

Existing `routeReason` calls the pure `civicPowersBoundaryReason` narrowing gate for both endpoints with that endpoint's actual civic owner and purpose `trade`. This applies to new quotes, forecast movements and applied movements. Closed entry suspends the same civic-owned cargo in transit; it neither destroys escrow nor turns a zone rule into territorial permission. The prior conflict-link gate remains. This integration depends on the civic boundary helper from commits `b7ac04f` and `5622dd7`.

## Persistence and UI

Embedded Living Planet version 2 adds the ration rule/owner and nullable standing authorization. Strict version 1 migration fills default rules and no spending permission; old labels, material and history remain unchanged. Current saves validate exact field shapes, authored costs, bounded counts, original partner/site, timestamps, gross sums and each retained native regional project ID. Native regional projects referenced by a standing authorization are durable provenance and must not be pruned. No human-plan history or compactable Living Planet history is used as its funding proof.

`livingPlanetView` adds `rations`, selected `settlementControls`, and per-region current `rationPolicy`/`standingPlan`. The selected-place provisions panel merges these with existing native alternative controls. It shows separate future ceilings, actual committed spending, pause reasons and stop consequences. It remains collapsed under one standing-project section. Report-only and unknown selected places expose neither current figures nor spending buttons. Rendering invokes no actions or forecasts.

## Focused proof coverage

`tests/living-planet-settlements.test.js` uses explicitly prepared current body/access boundaries, not a claimed earned playthrough. It verifies exact separate native debits, actual allocated work and altered infrastructure/water/food outcomes, protected floors, capacity, gross cancelled spending, stop/owner/consent behavior, retained material, strict migration, forged receipts, read-only UI and both freight boundaries. A two-quarter-second native step proof reaches the existing cycle: an authored city moment blocks automatic spending, the ordinary wait choice resolves it, and the next cycle starts through the full native dispatcher. The regional allocator's work is isolated separately; no campaign-length run is needed.
