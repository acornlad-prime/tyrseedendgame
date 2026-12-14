# Indian relay: actual prefix versus whole-horizon guard

Read-only source: `artifacts/planetary-mind-v045/two-worker-fronts-01/final.json`, elapsed 41,072.5, SHA256 `fe3a330089bbd830c597942f7126f566d70dcf4f469a230128c97f432b5e60df`. The rejected 0.2 T Indian → South Asia relay was not paid or dispatched. Source serialization was unchanged by all native reads. No simulation or source edit was performed.

## Exact discrepancy

Indian currently holds 0.946208270589 T field fuel. The native shipment quote succeeds for 0.200 T fuel on artery 328, with 0.001743326976 T transit fuel, 18.796215 seconds loading and 363.193120 seconds travel. Proposed post-debit cash is 0.744464943613 T. Actual full body/neural/artery upkeep is 0.765881780453 B kg/s.

The controller's `protectDonorHorizon` check requires all remaining 1,660 seconds plus a 120-second floor NOW: 1.363269569206 T. This exceeds post-debit fuel by 0.618804625593 T because the check ignores the already-funded intermediate supply dependency. That is a mismatch with the approved staged ledger, not a native inability to fund the outgoing packet.

## Real next funded owner and safe prefix

Incoming shipment 2430 is actual, not hypothetical: Southeast Asia → Indian on artery 341, 1.6 T paid fuel, status travelling, started 41,032.5. At this checkpoint, 0.363686761198 T is loaded. Current capacity gives 135.975611 seconds remaining loading plus 385.698734 seconds travel, projecting arrival 41,594.174345. Its ORIGINAL absolute arrival cap is 41,682.5, leaving 610 seconds from this stopped boundary. No amount from this shipment is added to present Indian fuel.

Post-debit fuel minus 610 seconds full upkeep leaves **0.277277057537 T before receipt**. The 120-second floor is **0.091905813654 T**. All existing Indian tactical plans active for those 610 seconds plus a fresh 30-second preparation allowance cost another **0.000439336772 T**. After that, the exact margin above the 120-second floor remains **0.184931907111 T**. Existing dedicated circulation supply separately lasts approximately 5,620 seconds; no organ renewal is due during this prefix. There are no other Indian debits before 2430: the later 0.3 T relay must still wait for its actual receipt.

South Asia also safely receives this proposed first relay: quoted arrival 41,454.489335, inside its unchanged 41,632.5 cap. Its current fuel after the entire journey and all protected 0.128 T future predation work would still be 0.143944619293 T, versus a 0.037445679511 T 120-second floor, before a small tactical allowance.

## Narrow invariant, not a general relaxation

For this named relay only, replace the whole-horizon requirement with the already-approved receipt-prefix requirement IF all conditions remain true:

- The exact expected incoming job still owns actual shipment 2430, with source Southeast Asia, target Indian, fuel cargo, its original paid amount, correct artery, permitted losses, and status travelling rather than returned/cancelled/lost.
- Its actual remaining loading, route, supply and travel projection still fit the existing 41,682.5 cap. No per-hop or package clock resets.
- Current Indian fuel AFTER the complete proposed outgoing cargo and fee covers full current upkeep through that cap PLUS 120 seconds, all other pre-cap committed fuel costs and the explicit tactical allowance. Incoming cargo is not counted in this present-cash inequality.
- If the incoming owner or route fails, or the original cap is reached without receipt, stop and reprice while the protected source floor remains. Do not mark the incoming job delivered or spend its amount early.
- The later 0.3 T dispatch remains forbidden until actual receipt. Then refresh actual fuel and resume the ordinary whole-horizon check, which the funded 1.6 T receipt is expected to cover. All other donors keep their existing guards.

Preserve the original ledger, actual paid expenditures, current checkpoint and every other bridge deadline. This is a specific bounded prefix already priced in the accepted ledger, not permission to assume any future harvest or generic promised delivery.
