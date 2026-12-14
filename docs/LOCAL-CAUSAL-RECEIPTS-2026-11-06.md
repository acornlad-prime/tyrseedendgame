# Local causal receipts

## Implemented scope

The selected local body has a compact recent-change report beside its current work. It separates actual injury, completed role reshaping, lost secured ground, scorched finite source, and still-assigned field operations or tissue shipments. Current fuel, missing working roles and source-access status are explicitly present conditions, not evidence of an earlier cause.

A new optional `planetaryMetabolism.localReceipts` diagnostic journal records only outcomes already applied by native owners:

- `damagePlanetaryNodeTissue`: actual role, developing, reclamation and membrane-spillover losses, exact source reference, native time and unique diagnostic identity.
- Successful `allocate` action: before/after role masses, actual moved mass, destination profile and paid refit fuel. No-op or refused actions add nothing.

The journal never pays, grants, repairs, reallocates, advances time or claims material. It uses its own serial, retains at most 96 entries, and merges only adjacent same-source injury samples within a 60-native-second span. Different causes and intervening same-body refits remain separate. Entries contain first/last occurrence time and sample count rather than pretending a merged interval is a single strike.

Restore accepts the optional journal only after strict structural, identity, time, amount, role and profile checks. Retained damage and refit fuel cannot exceed authoritative lifetime loss/burn totals. Old saves with no journal remain byte-for-byte structurally unchanged under the metabolism restore; their absent history is not reconstructed. This is diagnostic provenance, not a new material ledger or cryptographic proof of a save's authorship.

## Existing evidence and limits

The projection first uses exact native outcomes. It also reads retained feeding/artery interdiction events, geographic control/scorch receipts, and the player's own operation/reservation/shipment accounts. A feeding attack already captured by the new journal is not presented a second time from its older war event. Own cumulative operation losses remain explicitly unattributed by injury cause and time. Operation commitment, travel and completion are distinct.

War events have no native unique IDs. Their UI keys are deterministic bounded projections, explicitly not fabricated native receipt IDs. Native local/geographic/operation IDs remain available in the secondary receipt detail. Unknown source IDs are not converted into invented causes. Raw attack identifiers, human formation names/stocks/orders and private observation records are never projected. Source labels for recognized maintenance, strain, counterattack and feeding-interdiction paths come from the native outcome source argument, not a current enemy lookup.

This does not reconstruct the historical West Africa 291 kt → 87.4 kt interval. Only whatever original receipts survive in that save can explain it. Independent fixed-anatomy damage, other supply losses and discarded history can remain absent; the panel says so. Current ample fuel cannot disprove earlier starvation, nor can missing feeding roles establish an attack. Event rows can overlap cumulative operation accounts and must not be added into a new loss total.

## Shared integration hooks

The coordinator owns shared view/UI changes:

1. Import `planetaryLocalReceipts` from `./planetary-local-receipts.js` in `src/planetary-invasion.js`.
2. After theater rows are fully built and enriched, before returning the invasion view, set the selected detailed row's `t.localReceipts = planetaryLocalReceipts(s,t.id,{current:t})`. For deferred rows use `null`; on a full unscoped view either populate all requested detailed rows or only the selected row consistently with the UI contract. The projection is read-only and does not call expensive native quotes or advance simulation.
3. Import `planetaryLocalReceiptsPanel` from `./planetary-local-receipts-ui.js` in `src/planetary-invasion-ui.js`. Render `${planetaryLocalReceiptsPanel(v,t.id)}` directly after the top `planetaryWorkSummary(...)`, before the long work/reference disclosures. This keeps it near the visible stalled-work reason and avoids duplicate DOM IDs. Do not render a second copy in `bodyStatus`.
4. Give each existing field-operation article `id="invasion-operation-${esc(o.id)}"` and `tabindex="-1"`; give each existing shipment article `id="invasion-shipment-${esc(sh.id)}"` and `tabindex="-1"` using the loop's actual shipment variable. The UI emits the existing `data-invasion-open`/`data-section` navigation only when the exact operation/shipment exists in the current projected view. Archived entries fall back to current body context. Existing `invasion-body-status-<theater>` and allocation/harvest review controls are reused. Route receipts navigate to existing route context, without submitting repair.
5. Add the catalog mapping below using the coordinator-owned catalog files. Include the module and test paths in source/build fingerprints through the normal build, not a worker-specific build.

## Focused checks and catalog mapping

`tests/planetary-local-receipts.test.js` is a reusable authored module checkpoint/segment. The fixture explicitly debits a local source for an existing mature legacy body, restores it through the native owner, and exercises paid refit, exact injury, native maintenance shortage, later paid refuel, real geographic control/scorch, bounded retention, projection, and strict restore. It does not claim an earned campaign or grant completed current construction.

Map:

- `src/planetary-local-receipt-journal.js` and metabolism allocation action, node injury and restore hooks → journal/native conservation and restore scenarios in `tests/planetary-local-receipts.test.js`, plus directly affected tests in `tests/planetary-metabolism.test.js`.
- `src/planetary-local-receipts.js` → existing-record provenance, no-snapshot-inference, hidden-information, duplicate suppression and own-operation-account scenarios in the same test.
- `src/planetary-local-receipts-ui.js` and coordinator shared hooks → compact-render, escaping, stale-theater rejection and exact context navigation checks in that test, followed by coordinator integration/browser coverage.

Commands:

- `timeout 60s node --test tests/planetary-local-receipts.test.js`
- `timeout 60s node --test --test-name-pattern='allocation|combat escrow|starvation|strict current-save|immature damage|reclaim damage|injuries|maintenance continuity|complete support destruction|earlier earned' tests/planetary-metabolism.test.js`

Coverage gap: no earned playthrough, live save, browser rendering or browser-navigation acceptance was run in this worker. The coordinator should add the selected receipt panel and exact operation/shipment navigation to the next bounded current-checkpoint browser scenario. This is not a new full-campaign gate.

## Worker verification result

- Receipt suite: 17/17 passed.
- Directly affected metabolism selection above: 15/15 passed, re-run after the final mutation hook.
- A broader metabolism-module check passed 84 of 85 tests. The untouched assertion at `tests/planetary-metabolism.test.js:320` still expects `Paid warned dispersal.` although the unchanged base work-reason function now reports the strongest current factor (`persistent contamination (30% factor)`). That assertion is outside these changes; it is not represented as passing.
- `tests/planetary-interdiction-learning-v058.test.js` could not load its intentionally sparse-excluded `tests/fixtures/planetary-war-v047/authored.js`. No fixture was reconstructed or copied and that suite did not run.
- Module syntax and `git diff --check` passed. No per-worker build, browser, live campaign, remote upload or deployment was performed.
