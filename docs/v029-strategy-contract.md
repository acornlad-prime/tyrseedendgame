# v029 theater operations and multilateral settlements

Checkpoint: authored, implemented and integrated. Fifteen focused owner tests pass with the real force/terms bridges. Public-engine staging, launch, withdrawal, powered tribute and paid multilateral ratification are exercised by the integration owner. Separate bounded public-engine relief and rescue checks completed against real post-arrival freight and located voluntary population transfers, then passed strict JSON restoration. The dedicated escort native case is authored but has not been separately exercised by this owner. An earned Dominion conquest save also restores at elapsed 16920 with completed objective, unchanged spending and unchanged population. The release gate and publication are owned by the root integrator.

## Ownership and exports

`contested-strategy.js` and its content module own only bounded theater orchestration, paid staging escrow, concrete multilateral terms and exact receipt references. Existing forces, civic institutions, freight, population, governance, industry and diplomatic ledgers remain authoritative.

Exports: `createContestedStrategy`, `restoreContestedStrategy`, `contestedStrategyAction`, `contestedStrategyActionQuote`, `contestedStrategyTick`, `contestedStrategyView`, `contestedStrategyHeldMaterial`, `contestedStrategyOperationReason`, `contestedStrategyAccessReason`, `contestedStrategyEffects`, `contestedStrategyGuard`, `contestedStrategyNativeCompleted`.

## Operation contract

Public `contested-strategy-plan` accepts objective (`relief`, `escort`, `rescue`, `conquest`, `tribute`), sourceId, targetId, real groupIds, budget, reserve, withdrawAt, minReadiness, maxSeconds, holdSeconds and optional exact receiptId. Conquest and tribute require confirm:true. Twelve biomass pays twenty seconds of staging once. Remaining operational support stays in conserved escrow until the existing forces owner launches. Tribute includes thirty biomass within the carried operational support. After victory, a trusted force-owner discharge transfers thirty from surviving formations at the captured target into local stock, and the ordinary terms project consumes it. If surviving stores cannot cover it, the objective fails; nothing teleports or creates a new reserve.

The reserved kind is `contested-strategy`, with jobId equal to plan id and source/site equal to the real staging source. Only `status === 'staging'` owns a reservation. Its support is counted by `contestedStrategyHeldMaterial`. The native force-reservation link validator checks exact reservationId/groupIds/sourceId/initialCapital. Native operations referenced by plans must remain pinned against journal pruning. Plans retain original committed group IDs, while linkage validates the native operation’s ordered surviving IDs after its casualty cleanup; a genuinely missing dead formation is never recreated just to satisfy restoration.

Stages are staging, approach, objective, hold, recovery and terminal completed/withdrawn. Native travel, supplies, readiness, combat, return and population remain the only outcomes. The wrapper cannot mint formations or infer civilian losses from tissue damage. Every bounded plan proceeds automatically after its one paid staging order. Withdrawal and source reserve/readiness conditions are checked each step. Relief and escort reference exact freight provisions deliveries; rescue references a funded existing civic evacuation. Tribute requires the completion callback from the exact paid native dominion terms project. Its quote discloses that destination power must support stationed bodies, steady services and one work energy, with separately funded growth if required. Live waiting reasons come from the actual dominion forecast, and the plan links to the destination’s power/growth controls; payment and conquest alone do not complete tribute.

## Settlement contract

Public actions: propose, counteroffer, ratify, remedy, withdraw-settlement, decline. A package names the player plus two or three real surviving independent civic actors and one to six observed Earth sites. Each actor responds separately. Revised extraction/military limits depend on its interests and existing witnessed harm. The meeting costs twelve source biomass; ratification costs twenty-four plus twelve per civic participant, and six from each participant’s actual unpledged treasury using `payCivicShare`.

Each actor demands concrete transit, extraction, protected-people, inspection, military-limit, funded-service and dispute clauses. Transit binds an existing territorial permission; inspection and service bind exact existing paid receipts and current fulfilled operation. Ratification cannot create missing authority, service or trust. Protection and military limits constrain ordinary commands and ongoing native attacks/work. Extraction is consumed once as a multiplier of existing gathering; it also limits new extraction policy. Commercial suspension applies only after breach notice. Care, inspections and departures are never closed by this owner. No sanctions spawn an army.

Clause breaches are separate and persistent. Restored work plus a real sixty-biomass diplomatic delivery remedies one clause, leaving other breaches and all earlier conduct intact. Withdrawal preserves protection for thirty seconds. Inspection/service institution references and operation/convoy references must be pinned by native pruning.

## Integration hooks

- Existing native force reservation bridge supports kind contested-strategy.
- New and ongoing native operations call OperationReason; native conclusion owns any withdrawal.
- Command guard and continuing destructive work call Guard, a pure synchronous function.
- Freight and discretionary commercial output call AccessReason with actorId, siteId and purpose trade/production. Do not globally close governance.canTransit because that would interrupt protected evacuation.
- Gathering applies `Effects(...).extractionMultiplier` once.
- Native forces expose `contestedStrategyDischarge(s,{planId,operationId,amount:30})`; it checks the exact live tribute/won secure operation, matching groups, location and finite real cargo, debits those groups, credits their destination, and sets termsDelivered=30 once. No spent/gathered mutation.
- Native dominion complete calls `contestedStrategyNativeCompleted(s,'terms',job)` after actual completion.
- Normal integration tick follows native fulfilled work. Duplicate timestamps and endings do not replay charges.
- Legacy schemas initialize at current elapsed clock with no retrospective work or consent. Current restore is exact and rejects unknown keys, malformed clocks, mismatched native receipts and forged escrow/proof. The preceding development checkpoint may omit termsDelivered only when all terms job/payment timestamps and amounts are empty; restoration adds zero without charging, inferring a delivery or mutating the saved input. Paid or otherwise malformed records do not qualify.

## UI

View has visible/sites/history plus operations/settlements and a pure composer schema. Current site rows contain standard actions/jobs and nested plans/settlements/clauses. Actions disclose both local payers, budget/reserve/readiness/withdrawal/time/hold limits, receipt purpose and confirmation consequences. Prefilled balanced, cautious and determined choices with distinct formations and limits are supplied; editable composer previews must call the pure quote and revalidate on commit.
