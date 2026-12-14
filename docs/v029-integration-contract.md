# v0.29 A Contested Planet: shared integration contract

## Ownership and state

The integration owner exclusively edits `engine.js`, shared native authority/resource bridges, save schema integration and registry, and integration tests. Domain owners exclusively edit their new `contested-{freight,body,politics,strategy}.js` modules, optional matching content modules, tests and domain documentation. UI owns its new renderer/styles and app mounting. Coordinate changes to pre-existing native owners before editing them.

State fields are `s.contestedFreight`, `s.contestedBody`, `s.contestedPolitics`, `s.contestedStrategy`. Each owner exports `createContestedNAME(s)`, `restoreContestedNAME(raw,s)`, `contestedNAMEAction(s,action,p,api)`, `contestedNAMETick(s,f,dt,api)`, `contestedNAMEView(s,api)`. Exports use PascalCase NAME (Freight/Body/Politics/Strategy). Optional pure `contestedNAMEEffects(s,site,api)` and `contestedNAMEGuard(s,action,p,api)` must be agreed with integration owner. New public commands have only `contested-freight-`, `contested-body-`, `contested-politics-`, `contested-strategy-` prefixes. Unrelated commands return null.

Save version advances from 29 to 30; release version is v0.29. Saves through version 29 initialize prospective neutral owners at the current elapsed clock. Current version requires all four states and strict restore validation. Missing history grants no resources, infrastructure, assent, work, environmental consequences or victory. Restore checks finite bounded values, native references, duplicate identifiers and elapsed time. Ending and duplicate ticks cannot restart work or replay charges.

## Native ledgers and hooks

All resources, population, force formations, infrastructure and authority remain in their existing ledgers. New owners may hold bounded evidence, exact native receipt references, paid route/cognition/strategy contracts and conserved escrow, but never parallel economies. Do not mint freight, replace native industrial revenue, copy population or independently spend the same freight capacity. Native projects complete through native owners. Demand native authority, local access, physical supply, awake anatomy and fulfilled service as appropriate; declarations alone never grant completion.

All domain actions pass the ordinary engine guard. Existing `campaignApi` is provided: `command`, `nativeQuote`, `nativeAction`, `nativeTargetVisible`, `authorityReason`, `projectReason`, `forecast`, `note`, `home`, `owned`, `route`, `defenseAt`, `militaryStrategy`, `forceReservationReason`, `reserveForceGroups`, `reservedForceStatus`, `releaseForceGroups`, `launchOperation`, plus existing native helpers. Request additional hooks with exact purpose/signature. Avoid recursive forecast inside effects/guards or forecast-consumed helpers. New guard hooks narrow existing permission, never grant authority.

The engine invokes new ticks once per actual 0.25-second step after existing native work, conflict, institutions, politics, body, Living Planet and coexistence owners have processed fulfilled work. `f` is that step's native forecast, not a new invented budget; newly dispatched work begins on later actual steps. Native integration may move an agreed owner earlier when required to reserve a shared budget. Report duplicate-budget risk early.

Effects are neutral until the owner has paid and physically established their prerequisites. Request exact additive/multiplicative keys and where they must act. Integration will connect each effect once at its real consumer. Forecast-visible costs must be deducted once by the step, or explicitly owned/charged once by the new owner, never both.

## View and UI

Each new projection is available as `view.contestedFreight`, `view.contestedBody`, `view.contestedPolitics`, `view.contestedStrategy`, with `{visible,sites,history}`. Follow v0.28 compact presentation: site rows `{id,siteId,siteName,current,summary,description,metrics,jobs,actions}`. Current must be a strict boolean; expose only observed places and facts. Controls appear only on selected current sites. Views/quotes are pure and do not execute candidate native commands.

Actions: `{action,payload,label,ok,reason,cost,duration,confirmation}`, optional partner/civic cost, upkeep and costLabel. Engine handlers must revalidate at commit time. Irreversible choices require explicit `confirm:true`; descriptions identify real costs and consequences. Jobs: `{id,name,status,reason,progress,duration}`. History: bounded `{id,siteId,at,kind,text}` using current-report gating. Owner-specific extra current-site fields are allowed; coordinate their presentation with UI owner.

## Verification and delivery

Only bounded focused tests. No routine full historical suite and no local browser. Module tests prove pure views, strict restore, stale/foreign/ended denial, real payments, supplied elapsed work, duplicate-action/tick safety and genuine consequences. Integration tests prove each public command reaches its owner, migration starts neutral, resource ledgers remain conserved and native effects actually change behavior. Commit coherent domain work; report commit, tests, native bridge needs and concrete gaps. Integration cherry-picks domain commits; root merges the combined branch and handles package, CI and publication.

## Agreed native bridges

- Freight forecast runs after federation and Living Planet freight and before discretionary exports. It shares the same per-edge budget map. `f.contestedFreight` carries opening moves and `biomassReserved` rates; discretionary exports subtract those exact reservations. Owner tick immediately follows Living Planet tick and clamps actual payments/transfers to surviving source balances. Civic replenishment debits actual civic banks; it does not mint another copy of industrial output. Market service demand enters ordinary site obligations; its maintained industry multiplier enters the native institutional industrial multiplier exactly once.
- Body effects add maintenance/transport and multiply gathering/work in the combined native body effect. Its command guard runs only at new command/quote boundaries, so installed and already-funded work retains native progression. `contestedBodyEnvironmentalImpact` clamps actual native Living Planet water/soil indices to their native ecological cap and returns applied deltas. These are habitat-function indices, never new material.
- Human planning calls `contestedPoliticsPlanPreference`; its explicit empty choices defer a government rather than silently buy an unrelated plan. Existing funded native plans continue. `contestedPoliticsStrategy` changes actual native formation requests after its paid proof. Exact native civic plans and demonstrated institutional projects are retained while the bounded doctrine ledger references them.
- Strategic staging uses a native `contested-strategy` force reservation. Strict final restore reconciles every staged operation with its exact source, formations, reservation and initial capital. Staged support appears once in the physical committed-work ledger. Terminal native operation receipts remain pinned. Treaty military restrictions reach both new operation checks and ongoing native withdrawal. Commercial restrictions narrow discretionary export paths and player industrial output; civilian care, evacuation and withdrawal are not disabled by a blanket transit rule. Extraction caps multiply real gathering capacity. Genuine native terms completion calls `contestedStrategyNativeCompleted` instead of inferring tribute success from regional state.

The central `contested-planet.js` registry owns only lifecycle dispatch and projections, not resources or simulation decisions. Every current-save owner remains mandatory and all restoration occurs before final physical reservation validation.

## Exercised native boundaries and deliberate limits

The focused engine suite now buys and advances real native construction, civic
inspection, freight, market service and force staging. Prepared anatomy/reserves
are declared test conditions, not evidence of an earned campaign. Separate UI
fixtures perform real public decisions and strictly restore their exact inputs
and outputs; root owns CI browser interaction and the genuine playthrough.

Thought routes gate new command delivery, global policy changes and mandate
reconciliation. Native global attention accounting is deliberately unchanged;
paid local work retains its already-funded attention and supply. Final awake
nerve removal is refused in a mandated body so voluntary sleep cannot prevent
its own recovery. Native injury and physical corridor cuts remain interruptions.

Directional effects update native water/soil pools after their represented
travel delay. The applied delta is measured from the effective native habitat
ceiling, so old habitat loss is never attributed to a new upstream pulse.
Downstream replacement work pays from the actual downstream local reserve;
upstream selection grants no instantaneous donor transfer or new access.

A tribute theater carries the eventual civic terms cost in ordinary native
operation support. Only the exact won secure operation's surviving formations
can unload thirty biomass locally; the native force helper atomically records
that discharge, and ordinary dominion work still spends and completes it.

Newly accepted, fully inspected human cooperation emits one exact native
`working-cooperation` witness. Historical contracts are never scanned into new
conduct. Positive conduct can fund inspection, independent alternatives and
protective readiness, never reclamation or relocation based solely on goodwill.

## Final focused integration checkpoint

The engine suite exercises paid local downstream replacement, same-step recovery
freight plus ordinary export conservation, newly earned peaceful cooperation,
paid civic investigation, powered tribute discharge and completed native terms,
and a two-actor settlement whose real gathering caps change native forecasts.
All fifteen engine cases have passed in bounded focused runs, including exact
optional-finale parity: planning remains playable, completed aftermath freezes
new commitments and their quoted controls. The positive full-engine chains use
declared prepared anatomy and reserves, never completed new work injection.

The strategy owner's fifteen focused cases pass on the combined native bridge.
Additional public-engine relief and rescue scenarios have completed with exact
post-arrival receipts, conserved population and strict saves. The separate escort
scenario is authored for release acceptance but has not yet been run here.
Root owns combined CI/browser acceptance, publication and the separate earned
playthrough. No full historical suite or local browser was run for integration.

Remaining deliberate scope limits: cognition changes new command delivery, not
native global attention pooling; customers draw from one shared civic treasury,
so a grant may fund older autonomous commitments before deliveries; a captured
site still needs real local power, garrison and upkeep to complete civic terms.
No subsidy, synthetic energy, retrospective doctrine or replacement population
is awarded to bypass those constraints.
