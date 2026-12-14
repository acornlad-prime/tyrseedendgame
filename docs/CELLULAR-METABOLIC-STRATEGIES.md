# Cellular metabolic strategies

## Implemented behavior

The existing finite patch, physiology and food ledgers remain authoritative. No second food inventory, elapsed-time reward or population grant was added. The old aerobic, fermentation and light-assisted formulas remain unchanged.

- A colony can pay for a reserve fermentation pathway. It interpolates oxygen-fed retention and fermentation retention with current oxygen, requires more maintenance and energy, and sacrifices peak feeding speed for low-oxygen resilience. Incorporating the brine structure improves only its fermented share.
- A living film can pay for heat-producing tissue. It retains 64% of extracted food and sends the remainder through the existing metabolic-waste ledger. It spends 1.45 times the metabolic energy, increases oxygen-dependent intake, accelerates local oxygen/waste exchange 2.2 times, and generates stronger trace/exposure. It does not mint source material or replenish an exhausted patch.
- Choice previews quote the current environment using the same pure rate function as actual feeding.
- The rate view exposes extracted food, metabolic waste, assimilation, maintenance, committed growth and net reserve as one balanced flow. Shortage explanations identify source, oxygen, waste, transport, energy or maintenance with existing counterplay.
- Retained capabilities are derived from existing adaptation, metabolism and geometry, not persisted as another editable flag. The adult integration API exposes these to the connected-feeding system. Actual adult route gating is owned by that integration, not established by the microscopic tests.

## Content-to-test mapping and reusable segments

`tests/cellular-metabolic-strategies.test.js` provides bounded, deterministic native microstep segments. `fresh`, `colony` and `habitat` establish independent reusable module boundaries through public opening commands at quarter-second steps, without food or growth assistance. They are reconstructed small module inputs, not immutable archived campaign saves.

- `src/cellular-ecology.js`: paid mixed and thermal commitments, stage gates, environment-specific pure choice previews, retained digestive capability and rejected forged early action.
- `src/cellular-habitat.js`: thermal oxygen exchange and existing metabolic-waste recording; exact restore of the resulting state.
- `src/microbial-origin.js`: balanced food-flow view, thermal exposure, explicit exhausted-source counterplay and no food generation.
- `src/cellular-physiology.js`: unchanged; its directly affected focused suite verifies maintenance, tissue allocation, remodeling and adult carryover.

The low-oxygen comparisons are explicitly authored environmental probes branched from the public-command module states. They are not earned low-oxygen campaign or pacing evidence. No claim is made that a particular metabolism always wins: actual reserves, local oxygen, waste and energy determine the outcome.

## Validation and remaining acceptance

Executed in the cloud: the new six tests plus cellular ecology, reactive habitat, physiology and adult integration, 38/38 passing before concurrent adult feeding integration. A subsequent combined run passed 37/38: the old adult yield assertion at `cellular-adult-integration.test.js:29` expected unrestricted organ output rather than new connected-source throughput. Parent integration owns updating that directly affected assertion; all six new metabolic tests still pass. No full suite or browser launch. Saved state shapes were not expanded; existing strict action replay and roundtrip assertions remain enforced.

Coverage gaps: source-pinned archived mixed/thermal campaign boundaries, unassisted comparative pacing, rendered choice readability, and grown route capability use require the parent release integration. Do not label these module probes a fresh campaign or a completed browser playthrough.

## Connected adult source integration

`tests/local-habitat.test.js` uses a clearly authored 100 kg source/100 kg reserve body boundary, not an earned campaign. Bounded quarter-second segments cover source-to-gut-to-reserve conservation, finite depletion, held external meals, paid discovery/connections and three cold-route counters, severed-parent supply failure, non-duplicating reclamation, concurrent feeding/refit work, waste flushing with exposure, regional gut drainage, strict malformed-save checks and fresh/absent-field oldsave restoration.

The directly affected `cellular-adult-integration.test.js` now starts local feeding before comparing forecast against a native tick. It retains both real cellular capacity and maintenance multiplier assertions, and also checks that usable output is limited by source transport and actual digestion rather than assuming unrestricted organ yield. These two files initially passed 12/12 before an additional restore-hardening regression was added after finding accepted forged job and investment data. Parent integration owns that validator fix.

Final combined focused result after parent validator repair: **51/51 passing** (13 connected-habitat, 2 adult integration and 36 microscopic tests), approximately 1.24 seconds. Additional tests prove retained digestive/branch anatomy modifies real processing/transport, power availability scales gut processing and thermal tissue has higher actual upkeep. Forged job IDs, unpaid investment and invented reclaim counters are rejected. This supersedes the intermediate 37/38 and pending-regression statuses above; it does not fill the separately listed campaign/browser/pacing gaps.
