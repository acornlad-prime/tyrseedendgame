# Sector stock and area precision repair

Source base: `0138339585b46af80667f6459e28eb0a47f938d0`. Isolated cloud checkout; no live game mutation, exported state edits, reconstructed progression, or external push.

## Exact failures

The immutable 1406:41 browser export is 3,479,203 bytes, SHA-256 `0108a6d8a8db0c0fb5cb85c37b54a01153127f2d986de83897352b6ffa985bde`. Original source rejects it with `Sector location or outcome proof is invalid.`

1. China coast stock is zero. Baseline 4,612,387,998,214.285 kg minus cumulative outflow 4,612,387,998,213.576 kg yields 0.708984375 kg. The old result-scale comparison permits only 0.000001 kg near zero. The subtraction's operands are trillions of kilograms. The new stock-only comparison uses the existing 1e-10 relative tolerance against the maximum of stock, baseline and outflow (461.2387998214285 kg here). It does not adjust any value. Tests reject 1,000 kg changes independently to stock, baseline or outflow, invalid numbers, owner mismatch, and small-scale deficits.
2. Once that proof is fixed, China interior consumed and harvested area both equal -7.105427357601002e-15 km², with zero baseline. Material slicing computed a proportional portion, credited the minimum with areaLeft, then subtracted the uncapped portion. A rounded-up portion left a negative residue that subsequent zero-take sectors received. Original-source authored reproduction with area 9/7 and kg 123456789.123 produces -2.220446049250313e-16 km² in both untouched later sectors. The fix caps portion before subtraction, preserving total allocation and preventing negative future writes.

Legacy restore accepts only matching negative consumed/harvested or converted/new-converted pairs with exactly zero corresponding baseline and magnitude at most Number.EPSILON * max(1, initialAreaKm2). This is one floating-point relative rounding unit of the sector's finite area (7.843108207339358e-10 km² for this interior sector), much tighter than the existing 1e-6 absolute area comparison. It is not a general negative-number allowance. Tests reject materially negative 1e-6 km², mismatched pair, nonzero baseline and negative population. All saved values, including the old tiny negatives, remain unchanged.

The prior 1392:44 export is 3,462,509 bytes, SHA-256 `217ce6c824dfaf2eae5bffd31c32ccadb61f878293a5bce44f9946e7b4f10c9a`; its coast stock was 765,881,503,278.9517 kg and interior consumed area zero. Neither failure is an Australia geography endpoint issue.

## Verification

Commands in the isolated checkout:

```sh
SECTOR_STOCK_1392=/opt/codex/downloads/e79c02e8-60b1-4138-867e-faea07d8f06f/fac314de-62b8-41f9-999c-d704bf370c13 \
SECTOR_STOCK_1406=/opt/codex/downloads/e79c02e8-60b1-4138-867e-faea07d8f06f/c75a6a74-36b0-4a4e-9046-165b6e23186d \
timeout 90s node --test tests/planetary-sector-stock-precision-v065.test.js tests/planetary-sector-asset-precision-v065.test.js
timeout 90s node --test tests/planetary-sectors-v061.test.js tests/planetary-sectors-ui-v061.test.js
timeout 90s npm run build
```

- Stock/area and directly neighboring asset precision: 10/10 passed; no skipped exact inputs. After strengthening whole-state and metabolism assertions, stock/area subset rerun: 7/7 passed.
- Directly affected sector and sector UI regressions: 15/15 passed.
- Both exact recent exports restore with the entire returned state deeply equal to the input, native metabolism proof conserved, and another full JSON roundtrip exactly equal. Input objects remain unchanged.
- Build passed, asset fingerprint `4fb72d07279435cf`.
- No broad historical suite or fresh campaign run. Browser integration, live continuation and GitHub publication are separate parent-owned steps.
