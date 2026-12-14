# The Long Hunger: expanded prose rewrite, v0.74

## Direction

The v0.73 pass was too small for the stated scope. This pass extends the work across authored narrative and player explanations rather than increasing its count with punctuation, generated copies or UI labels.

Ursula K. Le Guin remains a craft reference for sentence rhythm, bodily action and cultural attention. The prose is original to this game. Characters handle letters, check pipes, debate work and decide how close to stand. Consequences emerge from those actions instead of every paragraph ending in an aphorism. Compact mechanical information stays compact.

## Scope and count

The final [canonical inventory](qa/prose-v074/FINAL.md) records incremental and cumulative changes against pinned versions, preserves the original 4,081-site denominator, and lists unchanged passages. Generated JavaScript mirrors of 448 news articles count only once at their authoritative JSON source. Template fragments do not inflate passage totals, and words in affected passages are not presented as individually replaced words.

The final pass changes **2,441 canonical authored sites** relative to v0.73, containing **90,379 before / 86,205 after words**. Together with v0.73, **2,994 sites** have changed. In the original fixed **4,081-site** cohort, **2,854 are changed and 1,227 unchanged (69.93%)**. That cohort includes 300 unchanged developer contracts. No historical site was removed or lost. These are affected-passage word totals, not a count of individually replaced words.

The expanded work covers:

- All 448 world, response and arc news bodies.
- Living-Earth original and later life scenes, pressure scenes, social lives, residents, agendas and coexistence.
- Hunger paths, institutions, minds, ocean life, sovereignty, relations and endings.
- Frontiers, crises, correspondence, bond visits, expeditions, mystery accounts and geography.
- Body development, planetary histories, civic institutions, predatory lineage, Mother and aftermath prose.

It is a substantial expansion, not a claim that every string in the game has been rewritten. The inventory preserves developer contracts, exact save-history matching strings, concise mechanical statements, dynamic readouts and remaining narrative. Some unchanged prose remains a future editorial surface; it is not all reclassified as data to make the percentage look better.

## Verified examples from this pass

### A depleted seam

Source: `src/campaign-frontiers-content.js`, before/after in the campaign editor ledger.

Before: “The last shift is efficient. The exposed seam is still finite, and the machinery cannot eat its own promise.”

After: “The remaining seam passes through the intake quickly. Beneath it, the machinery reaches ground already emptied.”

### An empty habitat

Source: `src/evolution-expeditions-content.js`, before/after in the campaign editor ledger.

Before: “The habitat’s garden is empty. Its logs show a last orderly departure, followed by automatic messages asking the departed residents to report for breakfast.”

After: “No one is tending the habitat garden. Its log records the residents’ orderly departure. After that entry, automatic messages continue calling them to breakfast.”

### A freight promise

Source: `src/contested-freight-content.js`, before/after in the campaign editor ledger.

Before: “The load has a destination before it has a price. The receiving crews ask how much will arrive when your own body is hungry. A promise reserves the same narrow connections used by your other traffic.”

After: “The receiving crew asks what you can deliver when your own body is short of food. Before a price is settled, they check the destination and the connections you would reserve. Other traffic already uses those narrow routes.”

## Preservation and verification

The structural proof compares the full authored/runtime source against v0.73. All executable structure, IDs, costs, numeric values, conditions, choice effects and expression ordering remain exact. Authored placeholders and markup are preserved. Save-history predicates are deliberately unchanged; no validator was weakened to permit an edit. Previously recorded player history is not rewritten.

Independent editorial review checked meaning as well as structure. Its reported corrections include hypothetical harm versus completed harm, an offered project versus funded work, conditional help versus delivered help, and the direction of a debt. The report describes complete reviewed families and sampled coverage without claiming that a second editor read every changed passage.

Focused regression logs retain exact baseline comparisons for old fixture failures. No full historical test suite or fresh campaign was run. Groups overlap and must not be summed into a fictitious unique test total. Final release proof, build, bounded desktop/mobile rendering acceptance and deployment receipts are documented in [release acceptance](qa/prose-release-v074/README.md).

## Release acceptance

The final frozen source passes all 20 release-gate tests, syntax checks for 67 changed runtime modules, the full 69-file prose-only proof and production build. [GitHub Actions acceptance](https://github.com/acornlad-prime/tyrseedendgame/actions/runs/42409021547) passed 18 read-only renderer checks at desktop and mobile widths, with 36 screenshots and zero browser errors. Independent review inspected every image. Two mobile openings were absent from the original captures; [a separate two-region diagnostic](https://github.com/acornlad-prime/tyrseedendgame/actions/runs/42410512138) supplied those missing pixels without replaying accepted checks or altering any original evidence. The two additional images are readable and hash-verified.

These checks validate authored presentation, not paid gameplay, native eligibility or earned endings. No command was executed and no simulation time passed. Relevant focused regression reports separately disclose old fixture failures reproduced on the pinned baseline. [The live game](https://acornlad-prime.github.io/tyrseedendgame/) is published at main commit `f31fe23fd967e2d990a7c736373e8e31b964e8c5` by [Pages run 42411274955](https://github.com/acornlad-prime/tyrseedendgame/actions/runs/42411274955). All 74 directly fetched live files match the accepted build, including all 67 changed runtime modules. The main workflow verified sealed evidence without rerunning browser acceptance. See the [live verification receipt](qa/prose-release-v074/live-verification.json).
