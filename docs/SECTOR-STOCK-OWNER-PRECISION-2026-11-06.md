# Near-depleted sector/owner stock repair

Source base: `b84341af9cbef8846e288c1c0829b6a458af1132`. Isolated cloud source work only. Original exports and live paused campaign were not changed, normalized, replayed or reconstructed.

## Diagnosis

The 1504:10 export (3,704,957 bytes, SHA-256 `5ff75a95e0e7a25ebea206851848801d2f029c2b90d94a677c71aa90c211358f`) fails the sector `stockKg` aggregate owner comparison for Australia:

- Sector balances: east 0 kg, interior 0 kg, west 0.4986056685447693 kg.
- Theater stock: 0.5512434244155884 kg.
- Absolute mismatch: 0.05263775587081909 kg, versus old 0.000001 kg tolerance.
- Canonical initial stock: 9,626,614,090,322.58 kg; withdrawn stock: 9,626,614,090,322.03 kg.
- Sector baseline/outflow operands: east 2,887,984,227,096.774 / 2,887,984,227,096.5513; interior 3,850,645,636,129.032 / 3,850,645,636,128.996; west 2,887,984,227,096.7744 / 2,887,984,227,096.1826 kg.

The prior 1492:36 export (3,682,418 bytes, SHA-256 `00a8a8421612311d0321fda3e03a2edc49da36321c86b0ddafc496482f11aff6`) already has a larger 0.0601806640625 kg mismatch, but its 388,700,921,899.3209 kg theater stock permits 38.870092189932095 kg result-scale tolerance. The failure appears because the remaining stock approaches zero, not because the discrepancy grew.

`withdrawPlanetaryTheaterMaterial` passes the same debit to the compensated theater stock writer and to the ordinary per-sector subtraction writer. Their independent rounding paths differ. An authored native reproduction makes repeated finite withdrawals from a fresh Australia account, leaving exactly 1 kg in the compensated owner and 0.9629783630371094 kg across sectors. The original aggregate comparison rejects this same mismatch. Native owner conservation arithmetic remains valid. This establishes the numeric mechanism without modifying an earned export or advancing the live game.

## Repair boundary

Only the `stockKg` sector-to-owner comparison uses:

`max(1e-6, max(abs(sectorSum), abs(ownerStock), finiteNonnegative(initialStockKg), finiteNonnegative(withdrawnKg)) * 1e-10)`.

The canonical finite initial and cumulative withdrawn stock retain the physical accounting scale at depletion. This reuses the existing relative precision policy; it does not use an unbounded event count or adjustable sector receipt sum. Here the bound is 962.661409032258 kg. The 0.0526 kg drift is inside it; the regression rejects bound × 1.000001 and a 1,000,000 kg mismatch. All population, area, stock-movement, negative-number and other owner validations remain unchanged. No balance is normalized and no material is created or refunded.

## Focused checks

```sh
SECTOR_OWNER_1492=/opt/codex/downloads/e79c02e8-60b1-4138-867e-faea07d8f06f/5761f178-36d6-48db-a3a4-786bec872e49 \
SECTOR_OWNER_1504=/opt/codex/downloads/e79c02e8-60b1-4138-867e-faea07d8f06f/b8939a95-ecab-4253-91e8-a794fc059ebd \
timeout 90s node --test tests/planetary-sector-stock-owner-precision-v065.test.js

SECTOR_STOCK_1392=/opt/codex/downloads/e79c02e8-60b1-4138-867e-faea07d8f06f/fac314de-62b8-41f9-999c-d704bf370c13 \
SECTOR_STOCK_1406=/opt/codex/downloads/e79c02e8-60b1-4138-867e-faea07d8f06f/c75a6a74-36b0-4a4e-9046-165b6e23186d \
timeout 90s node --test tests/planetary-sector-stock-precision-v065.test.js tests/planetary-sector-asset-precision-v065.test.js tests/planetary-sectors-v061.test.js tests/planetary-sectors-ui-v061.test.js

timeout 90s npm run build
```

Results: new 4/4 and directly affected 25/25 passed, no skipped inputs. Both new exact exports restore with entire state deeply equal to raw input, preserve the input object, pass another full JSON restore roundtrip, and report native metabolism conserved. Build passed with asset fingerprint `d4616a2b0c5361bb`. No broad historical campaign suite. Browser integration, continuation and publication remain separate steps.
