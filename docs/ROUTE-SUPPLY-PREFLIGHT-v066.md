# Route supply and arrival preflight

Shipping, founding and retreat reviews now separate departure fuel burned from
fuel removed as cargo. They show the sender's remaining field fuel after both
debits, its maintenance-only runway, the destination's current field fuel and
runway, and the native total queue/loading/travel estimate. A destination whose
current fuel runs out before that estimate receives an explicit warning and a
pointer to separately paid local refuel or earlier delivery. The sender also
warns when its current bill exceeds fuel held for the quoted route duration;
exhaustion may interrupt loading or route support.

Primary artery upkeep is already in the canonical sender bill and is never
added again. Conditional receiver fallback is disclosed separately. Neither
incoming fuel nor carried-tissue fuel becomes current destination stock. Work,
losses, weather, damage and changing allocations can shorten the comparison.
For moving tissue, the sender's rate is explicitly its current pre-departure
bill, not a recalculated guarantee after anatomy leaves. Unknown quotes/bills
produce no fabricated ETA or safe-runway result.

No transport, maintenance, combat, role allocation or save rule changes.

## Verification

- Five pure/read-only `planetary-route-preflight-v066.test.js` checks and all 12
  shared `planetary-preflight-v066.test.js` checks pass.
- Four selected native metabolism tests pass: paid freight and interdiction,
  severed-route repair, physical founding, and a new quoted fuel-debit test.
  The new test constructs a paid route and founding journey, compares preflight
  with the real shipment debit, verifies no destination credit on commitment,
  and checks native conservation and exact owner restore.
- These are authored owner scenarios, not earned campaign or browser acceptance.
  No live campaign was loaded or continued. Browser acceptance remains blocked.
- Map the new `src/planetary-route-preflight.js` and shared preflight view to
  these tests. The changed native test imports the canonical local bill; native
  source modules themselves are unchanged by this slice.
