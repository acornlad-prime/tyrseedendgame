# Installed planetary organ maintenance

The Earth panel keeps its existing aggregate manual “Review 1,800 seconds of source-local organ supply” action and adds a separate, explicit “Maintain installed planetary organs” toggle. It starts off. Enabling only authorizes future bounded maintenance; it does not immediately debit material, repair tissue or erase past losses. Disabling is reversible, leaves already purchased dedicated fuel in place and refunds no consumed fuel.

## One source-local budget

`planetaryAwakeningMaintenance` is the read-only projection for manual supply, standing review and presentation. Resident living organ mass uses the existing `PLANETARY_AWAKENING.upkeepPerKgSecond`; active organs pay full upkeep, local life-preservation and reclamation pay their existing quarter rate. Deployed hunt loans remain outside resident upkeep. Mode changes and returned/lost anatomy are reflected at the next ordinary review, not cached at authorization.

Every ten native seconds while enabled, only sources below 180 seconds of current-mode dedicated organ fuel receive a native supply quote. The target is 1,800 seconds. Each source transfers at most its exact target shortfall and actual spendable local reserve. A poor source cannot veto other funded sources. A partly funded source receives only its actual paid quantity; the review records the remaining shortfall rather than claiming complete supply. A funded high pool receives no quote or new receipt. Global pause stops native time and reviews as usual.

The reserve protected at each source is:

`max(native planetaryMetabolismReserveFloor, 180 × planetaryLocalFuelMaintenance.fullHolderFuelKgPerSecond − actual shared body fuel, 0)`.

The canonical full-holder bill already includes field anatomy, neural support and retained minds, mature primary arteries and installed/developing substrate machinery. Thus the field bill is not added twice. Existing shared fuel offsets its own missing pack once; dedicated organ fuel, deployed/carried fuel and source-local recovered organ tissue never count as shared fuel or spendable native reserve. Conditional incoming-artery fallback and new work can still consume additional shared fuel; this is a maintenance floor, not a guarantee against arbitrary future commitments. The feature does not itself refuel or repair those separate owners.

All payments use the existing `planetary-awakening-resupply` action and the native metabolism export quote/action. The source reserve debit, dedicated pool input and fuel credit use the same exact amount and receipt. Native global account capacity remains authoritative; running out of receipt capacity is visibly blocked, never silently expanded. No-op and blocked reviews add no export receipts. The existing aggregate manual action remains an all-payers commitment, and now uses the same current-mode budget and shared-floor protection; independently affordable standing maintenance never depends on that aggregate quote.

## Presentation and saved state

The always-visible Earth support section shows maintenance on/off, current-mode total rate, shortest source runway, and strong named low/empty-pool warnings above the anatomical workspace. It reports blocked payers and partial actual payments, keeps the manual alternative, and explains the separate shared and dedicated stores. The detailed ledger uses those same projected rates, including local/reclaim modes, rather than a duplicated full-rate constant.

The awakening owner has one optional `maintenance` record: enabled flag, next/last review times, review count and bounded latest source results. Successful results link the exact existing native export receipt and amount. Restoration validates the exact record shape, finite bounded times, distinct existing source IDs, real paid receipt identity/time/quantity and nonnegative requested/paid amounts. A missing record stays absent on exact old-save restore and is read as off. There is no schema-version bump or broad save migration.

## Focused evidence

`tests/planetary-organ-maintenance-v045.test.js` uses the reusable authored awakening fixture for exact local debit, protected shared maintenance, mixed current modes, partial/empty payers, bounded receipts, reversible disabling, warnings and strict restoration. Authored fuel depletion is explicitly booked as already spent dedicated fuel; it is not earned pacing.

The same test hash-verifies and exactly restores the immutable earned 48,472.5-second canonical-upkeep boundary, enables the new option without changing balances, advances one native quarter-second, and restores the result exactly. Existing losses can only stay or increase. This is a narrow opt-in checkpoint branch, not new earned campaign completion.

Separately, the existing actual 49,762.5-second `world-harvest-36/final.json` was inspected read-only during development. It had 124 native export receipts and nine organ sources at approximately 780 seconds of current-mode fuel. Its total recorded organ loss was 621,487,651,502.8341 kg; none is refunded. The live runtime and checkpoint were not edited or advanced by this feature worker.

Browser acceptance, extended earned opt-in continuation, future export-ledger exhaustion during a complete campaign, deployment and publication remain separate checks. This patch creates no browser run, campaign driver or alternate ledger.
