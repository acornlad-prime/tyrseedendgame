# The Long Hunger: prose rewrite, v0.73

## Reference and purpose

Ursula K. Le Guin is the named craft reference for this pass. Her discussion of [sentence rhythm and bodily storytelling](https://www.ursulakleguin.com/bvc-navigating-the-ocean-of-story-session-1-part-3) supplies a practical direction: varied sentence length, clear movement, and attention to what a person does and feels. Her [account of cultural encounters in her fiction](https://www.ursulakleguin.com/ursula-on-ursula) also suits a creature learning how other lives are arranged.

The new writing is original to The Long Hunger. No characters, invented worlds, or passages from her fiction are used. This is an author-referenced revision, not a claim that she wrote or endorsed the text.

The previous passes mostly revised controls and explanatory copy. This pass rewrites actual scenes, dialogue, choice outcomes, bodily impressions and endings. It reduces the recurring statement-followed-by-zinger cadence. Some humor remains, especially in Ilya's practical speech, but most scenes end with an action, observation or unanswered question instead of explaining their moral.

## Scope

- All four birthplaces and current microscopic stage descriptions.
- Early anatomy and creature descriptions, selected discoveries and regional resolution descriptions.
- The story catalogue, including daughter relationships, Ilya and Sora, Bracken, Mother and the wider lineage.
- Character callbacks and alternate dialogue keyed to actual history.
- Living-world and Earth-pressure scenes.
- Neural impressions, causal body records and end-of-life prose.
- Planetary awakening anatomy descriptions.

Numeric prices, timing, identifiers, effects, conditions, expression branches and existing historical placeholders are preserved. Historical microscopic milestone strings remain unchanged because saved memories validate against those exact strings. Existing stored narrative records remain historical records; changing the catalogue does not rewrite the player's old choices or events.

Unrelated news articles, every help string, and the entire 590-module text inventory are not claimed as rewritten. The count is source-authored text entries, not browser-wrapped lines. See [inventory method](qa/prose-v073/README.md) and its final summary for reproducible before/after totals.

## Measured rewrite

The pinned v0.72 inventory contains 4,081 longer passages in narrative/content modules (130,374 authored words). Across all source surfaces, 553 existing text entries were rewritten in 12 modules: 534 longer passages, 16 shorter entries and three shortened titles. Zero entries were added or deleted. Touched text contains 21,714 words before and 21,008 after, a reduction of 706 words. Whole-game and narrative-only categories differ; these figures must not be treated as a percentage of all story lines.

The main story catalogue changed 59 bodies and 221 outcomes across 80 of 85 scenes. The world pass changed all 36 Earth-pressure scene bodies, three documentary conditionals, 24 of 48 Living Earth scene bodies spanning all six campaigns, and 21 Life-story passages. Character and ending work supplies the rest. The detailed inventory counts complete text entries, while the structural proof counts individual string/template segments, so its 565 segment changes are not an additional prose total.

## Verification

The final source passes the text-only AST proof, all 15 release-gate tests, syntax checks for the 12 changed runtime modules, whitespace checks, and the v0.73 production build. Independent editorial review passed after correcting conditional custody/failure statements and a two-daughter scene that had accidentally described three correspondents.

Focused regression groups preserve their own logs and scopes. The microscopic model/UI checks passed all 20 tests; the older origins suite has 17 passes and 13 failures, with the identical failed test names reproduced from a clean pinned v0.72 source extraction. Character/cause/ending checks have 29 passes and two reproduced baseline fixture/fingerprint failures; custody/scope/save checks have nine passes and one older planetary-save restoration failure. Story/UI/custody checks have 15 passes and eight reproduced baseline failures. The initial world/life comparison has 27 passes and 35 identical baseline failures; the final Living Earth content check passes all 10 tests. Groups overlap and must not be summed as unique coverage. No full historical suite or fresh campaign was run.

Browser acceptance passed all 12 checks (six authored presentation samples at desktop and mobile widths), with 24 screenshots and no browser errors, in [GitHub Actions run 42400904694](https://github.com/acornlad-prime/tyrseedendgame/actions/runs/42400904694). Independent visual review inspected all 24 original screenshots and found readable prose, accessible final choices, no clipping/overlap and no placeholder leakage. Source/build/recipe/artifact verification passed locally using the same official Node 22.23.4 runtime as CI. The first attempt had no completed checks and failed because the harness expected an untranslated faction name; its evidence and the exact failed/unreached continuation plan are retained. The corrected check asserts complete production-transformed prose, including choice descriptions and costs.

The bounded recipe checks changed presentation only. No choice was executed, no native simulation time passed, and these authored samples are not claimed as earned campaign or ending coverage. [The live game](https://acornlad-prime.github.io/tyrseedendgame/) was published at main commit `35f85ddadf7ebde053e66c5fee8ad406d433f804` by [deployment run 42401702077](https://github.com/acornlad-prime/tyrseedendgame/actions/runs/42401702077). All 19 directly fetched live files match the accepted build, including the index, manifest, entrypoints, shared bundles and all 12 rewritten prose modules. See [live verification receipt](qa/prose-release-v073/live-verification.json).
