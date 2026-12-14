# v0.48 corridor tradeoff correction

Unselected geography remains the existing dynamic-connectivity baseline: 100% work and exposure, no new route requirement or payment. Old saves are not migrated and unfinished organs are not stranded. Absence of the optional geography owner round-trips exactly.

A selected operational direct corridor now requests up to 120% baseline **construction** throughput through the existing shared native work/fuel owner. It consumes the same work-kg and fuel per completed tissue; it does not multiply material, mature organ capacity, cognition or free work. Rate-limited construction can complete earlier and therefore avoid some waiting upkeep. Shared-work shortages still cap the benefit. The existing minimum biological age remains binding. Selection requires all actual supplied artery legs and the actual cortical anchor. Severance still stops work; exposure remains 125% of baseline.

A protected corridor retains 85% baseline work and 50% external exposure, contingent on its actual boundary tissue and supplied route. Actual staffed gateway service retains its separate paid, population-dependent local-work effect; this correction does not bypass or duplicate it.

Existing selected direct saves acquire the new prospective construction rate, but restore does not grant historical work or change stored material. Existing protected and unselected saves retain their previous future behavior. UI and explicit-review quotes distinguish construction throughput from mature capacity and explain all three baseline comparisons.

## Focused evidence

`tests/planetary-geography-v048.test.js` uses the existing explicitly authored development fixture and already-paid route links, not a campaign replay:

- Direct actual paid work is 1.20× baseline; protected is 0.85×; work fuel remains 0.008 kg per work-kg. Identical observed damage budgets yield 1.25× and 0.5× losses respectively.
- With shared work exhausted, direct gains nothing; the final one work-kg remains exactly capped even in a two-second tick.
- Legacy absent owner and selected owner restore exactly; no retrospective work appears. A severed selected direct route stops construction.
- Under 50% attention, direct anatomy is mature by 310 native seconds while baseline and protected anatomy remain developing. With full attention, direct completes work by 151 seconds but is still developing until its biological minimum age.

Four new tests plus the seven v0.47 geography tests and 15 existing damage/maintenance regressions: **26 passed, 0 failed**. Immutable earned boundary regressions remain included. Final integrated browser review and publication belong to the release lead.
