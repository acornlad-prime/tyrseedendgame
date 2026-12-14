# Bounded growth limits and hold guidance

This follow-up diagnoses existing native behavior; it does not change prices,
authorizations, simulation priority or automatic stopping rules.

The selected frontier now separates exhausted work-fuel, tissue, source and time
caps from access, full support, local maintenance fuel and shared work. A
watershed may still need source area after its material target is funded. Local
reserve funding and source absorption are different paths. In particular, the
existing owner can commit reserve into immature tissue after its approved work
fuel is exhausted; the panel warns rather than silently authorizing more fuel.

Already-paid construction work uses the actual passage multiplier for living
connections and counts only the selected frontier's batches. Biological time
and in-flight matter are separate. Hold remains a reviewed native action; it
stops extension and new rear resorption, removes the controller's active demand,
and preserves anatomy, local money and cargo. Before predicting new tissue,
the diagnosis accounts for the owner’s existing reserve-to-fuel maintenance
top-up, so the same reserve cannot be promised twice. Existing paid work may continue
within its original fuel/time limits. No refund, teleport or automatic hold is
introduced.

## Verification

- `tests/planetary-frontier-limits-v066.test.js`: nine authored pure projection
  and rendered component checks, including simultaneous caps, source versus
  reserve, native reserve-to-maintenance top-up, passage work factors, hold/transit and biological waiting.
- `tests/planetary-frontier-v050.test.js`: all 18 focused native module checks
  pass. The new bounded test reaches the actual one-kilogram work-fuel cap,
  verifies the reason and explicit hold, unchanged funds/anatomy at hold,
  absence of new extension afterward, conservation and exact native restore.
- Combined: 27/27 passed. No campaign was resumed or reconstructed. These are
  authored owner scenarios, not earned campaign pacing or browser acceptance.
- The integrated browser remains unavailable as recorded in
  `PLAYTEST-IMPROVEMENTS-v066.md`. No browser acceptance is claimed here.

## Mapping

Map `src/planetary-frontier-limits.js`, `src/planetary-frontier-ui.js` and the
frontier changes in `src/planetary-metabolism.js` to the two tests above. The new
helper is a pure projection; the only owner mutation added is explanatory text
in the existing reason field when native absorption is zero. Authoritative
hold, cap and ledger semantics remain covered by the owner tests.
