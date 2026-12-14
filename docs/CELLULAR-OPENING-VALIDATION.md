# Cellular opening validation

## Scope and reproducibility

`node scripts/cellular-opening-playthrough.mjs --policy=surface --output=artifacts/cellular-opening/<new-version>` exercises only the beginning: the microscopic opening, first feeder, senses, cortex and first encounter. This is not a whole campaign or ending test. All commands are public engine actions; time advances only through native 0.25-second steps. No resources, population, completed projects, speed multipliers or manual feeding pulses are granted. Unknown options, reused output directories, unhandled encounters and stalled simulation stop the run instead of silently changing the scenario.

Policies compare surface/aerobic, brine/fermentation, digest and leave outcomes. Decisions use actual public availability and affordability, with compact geometry in response to exposed-film drying. Every attempted action and its exact native time is recorded in `journal.jsonl`; `summary.json` separates successful decision times, native duration, CPU time, wall time, worst decision-free interval and conservation error. Decision counts include paid stage starts and first-organ decisions, so they must not be represented as counts of distinct novel mechanics.

Outputs are immutable per run: source and runner SHA-256 manifests, exact starting commit, assistance classification, stage boundaries and first-organ/encounter saves. Use a new directory after any runtime or policy revision. Do not overwrite an earlier result to make a tuning iteration look validated. A source manifest records the actual files, not just the Git commit, because concurrent uncommitted integration may differ from HEAD.

## Focused checks

`timeout 40s node --test tests/cellular-opening-depth.test.js`

The module segments test native conservation through paid body growth, fermentation waste, refit capital, finite exhausted pockets, encounter exclusivity, invalid input, malformed saves, retained adult benefits/upkeep and their dilution. Module inputs are explicitly authored minimum worlds, not independent engine campaign evidence.

`tests/fixtures/cellular-opening/earned-v2-cell.json` is a real pre-change v2 cell: `createGame('hollow')`, public thaw, 48 native microsteps, no assistance. Its adjacent provenance file pins the exact bytes, action and source hashes. Restoration must not silently give it v3 ecological choices or mutate its balance. It must continue sensing through native engine ticks and roundtrip.

## Current coverage limits

Browser rendering and click acceptance are separate from simulation acceptance. The cloud CI browser scenario loads earned cellular and adult boundaries; native runs do not launch a browser. Cached importer compatibility and deployment remain release-level gates. No broad full campaign or canceled route is reconstructed here.

A faster successful run is not evidence of a deeper opening. Review the exact choice timeline and longest idle window before accepting pacing. Initial v3 iterations are retained in their own artifact directories; a later schema or tuning change invalidates their applicability to the changed runtime, not their historical provenance.

## Observed tuning iterations

The initial iteration (`v3-*-01`, not final-schema fixtures) reached the first three organs and encounter in 400–524 native seconds. Paid differentiation and the revised ecology (`v3-*-02`) changed that to:

- Surface/aerobic/incorporate: body 278s, first organs + encounter 441s; 15 successful decisions; longest decision-free interval 88s.
- Brine/ferment/cluster/incorporate: body 316s, completion 506s; 16 decisions; longest interval 113s.
- Surface/branch/digest, responding to drying: body 265s, completion 428s; 16 decisions; longest interval 88s.
- Sheltered fermentation/leave: body 443s, completion 665s; 14 decisions; longest interval 144s.

All were earned with native quarter-second steps and no assistance. CPU time was 7.5–9.7 seconds per path. Exact decision timelines are in each run's summary and journal. These results show real policy differences, not a uniform 12–18-minute opening. The longest idle period remains between the final paid body start and first feeder affordability. Efficient routes must not be represented as slower or more decision-dense than the evidence shows. Any subsequent runtime change requires a fresh bounded run or explicit compatibility-only distinction.

## Adopted bounded checkpoints and final evidence

The dedicated catalog is `tests/fixtures/cellular-opening/catalog.json`. It preserves the real v2 cell plus two small earned v3 boundaries: a fresh awakened cell and an exploratory first feeder. Their exact bytes and source provenance are hashed; the focused test verifies full native restore equality and a second save roundtrip. The exploratory checkpoint genuinely incorporates structures in all three patches and retains only the final light-assisted functional slot. This is not a fixture bundle rebuilt from later campaign prerequisites.

`docs/qa/cellular-pacing-20261022.json` preserves all five successful policy summaries, exact decision timelines and separate source/runner fingerprints. The exploratory path finishes at 473 native seconds with 20 successful decisions: shelter incorporation at 53s; brine movement/fermentation/compact geometry at 54/55/56s; replacement incorporation at 59s; drying response by moving toward the less salty lit surface at 140s; light-assisted metabolism at 142s and replacement incorporation at 150s. The body emerges at 309s, feeder at 361s, first encounter at 432.5s and cortex at 473s. Optional exploration therefore adds real choices and a different retained body, not an artificial compulsory delay.

The quiet leave policy still has a genuine 144-second decision-free interval, from its final body start at 393s to first-feeder purchase at 537s. Samples show affordable relocation/metabolism choices while body growth continues. After emergence at 443s, new cellular refits/encounters are locked; exposed feeding effort and concealment remain available. The policy intentionally declines exposed effort, so this is an observed waiting-policy gap, not proof that the UI offers no action. No unnecessary toggles were added to inflate decision counts. Availability samples enumerate controls, not a recommendation that every alternative improves the chosen strategy.
