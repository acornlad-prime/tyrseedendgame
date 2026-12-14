# v0.23 forecast-scoped reuse

Baseline: `9f38987`. Only pure reads inside a single forecast are reused:
per-site effects, directional routes, and directional edge capacities. Nothing
survives the return from the allocator. Each fixed 0.25-second simulation step,
action-triggered forecast, ordinary view, and restored game reads current state.
The execution order, freight budgets, arithmetic, policy checks and save
validators are unchanged.

## Measured result

Node v24.19.0, earned late-game memory at 10,611 simulated seconds, 13 rooted sites.
Input SHA-256: `154260a69547c8988d4892fe7e68dac8376e7094b7d2e93deb9cd4546d6f4d36`.
Other workers were active; wall time and process CPU are both reported. These
are engine measurements, not browser frame-rate or 10× UI acceptance evidence.

- A CPU profile attributed about 54% of raw-step samples to forecast. Repeated
  route/edge calculations and civic quotations were larger costs than the
  biosphere or sovereignty helper alone.
- Isolated allocator: warm 300 forecasts per variant, then alternate order for
  12 samples of 100 calls. Median wall time was **659.6 → 490.6 ms (25.6% less)**;
  process CPU was **697.1 → 508.4 ms (27.1% less)**.
- End-to-end engine: warm both variants with twelve actual 10-second steps,
  then alternate order for seven samples. Median raw 10-second step was
  **440.7 → 412.0 ms wall**, **580.4 → 576.4 ms process CPU**. Every sample
  advanced exactly 10 simulated seconds and stopped on no event. This is a
  modest wall-time improvement; the CPU difference is inconclusive.
- Five non-planning views: 368.4 → 394.0 ms median wall. Five full views:
  196.6 → 195.4 ms. These overlapping/noisy results establish **no full-view
  speedup**. Cold-run comparisons greatly overstated the improvement and are
  deliberately not used as acceptance evidence.

Reproduce the isolated allocator comparison with a separate unchanged checkout
and an exported memory:

```sh
node scripts/benchmark-forecast.mjs memory.json /path/to/baseline-checkout
```

The script exposes the private allocator only in its own in-memory module. It
asserts exact initial allocator/full-view/non-planning-view equivalence and
read-only state before timing. It writes neither the memory nor source files.

## Correctness evidence

The earned memory was separately compared against the unchanged baseline with
strict deep equality for complete state, full views and non-planning views:
initial restore, seven ordinary accepted/rejected action results, eight actual
one-second steps, and the subsequent restored state. No tolerance-based financial
comparison or skipped time was used.

`node --test tests/forecast-scope.test.js tests/hunger-biosphere.test.js tests/hunger-sovereignty.test.js tests/dominion-reconstruction.test.js`
passed **61/61**. New focused tests cover same-time actions, changed ecology,
anatomy and authority, four real fixed steps versus one batched step with views
between, and exact repeatability after restore. Their prepared unit setup is
explicitly not evidence of earned campaign progression.

A separate narrow freight check found three peer-aid and three regional-mobility
integration failures. Each reproduced on the unchanged baseline; the old
fixtures still encounter the microscopic-opening gate. They were not weakened
or repaired by this optimization. No full test-suite pass is claimed.

## Civic quote selection follow-up

Compared independently with forecast-only commit `95bcb2f`. The civic loop now
uses the same occupation → recorded previous owner → current owner precedence
as the output quote to select recipients before doing expensive calculations.
It still quotes each faction at its original point in the loop, after previous
factions' treasury payments, treaty changes and industrial project completions.
Callers that provide no cheap title selector keep the existing API behavior.
On the same earned Act V input, this reduces quotes per civic tick from 120 to
15; it does not change the four factions' updates or the 0.25-second fixed step.

A targeted `advanceCampaign` benchmark warmed each variant with 600 calls, then
alternated order for 12 samples of 200 calls, starting each sample from the same
cloned earned state. Cloning was outside the measured interval. The final
complete states were strictly equal in every paired sample. Median wall time
was **381.3 → 107.3 ms (71.8% less)** and process CPU was **377.4 → 153.1 ms
(59.4% less)**. This benchmark isolates the campaign function; it does not claim
that repeatedly calling that function alone advances a valid full simulation.

The separately warmed full-engine 10-second step was **662.2 → 628.2 ms median
wall**, **789.7 → 851.5 ms process CPU**, with heavily overlapping ranges under
concurrent work. Those full-engine results are inconclusive; only the isolated
function reduction and exact quote-count reduction are established here.

The new civic tests force a limited treasury payment, same-tick treaty
suspension and industry completion to affect later faction quotes, then compare
all state against the original all-sites quoting contract. They also cover
occupied/previous-owner titles, changed titles, Acts I–IV and the API fallback.
All **64/64** focused tests passed when adding
`tests/campaign-income-selection.test.js` to the command above.

A second earned-save baseline comparison additionally passed exact state and
full/non-planning view equality after six successful actions (speed, stance,
reserve, harvesting, priority supply, a paid pairing change), eight one-second
full simulation steps, and restore. That comparison includes the forecast and
civic optimizations together, against untouched `9f38987`.
