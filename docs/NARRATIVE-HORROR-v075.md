# v0.75: The world becomes a body

Status: source implementation and independent narrative review accepted. 136 focused checks pass. Build, bounded browser acceptance and publication are separate release gates.

## Direction

The foreground narrative is the creature and the planet's response. Earlier cooperative, civic and relationship paths remain deprecated. This expansion does not restore those paths or introduce a substitute companion. Named people appear as witnesses, workers, researchers and officials within the human reporting, not as a relationship progression system.

The horror comes from ordinary records meeting an increasingly unfamiliar physical reality: an evacuation list, a survey drawing, a successful defense, an impossible scale of anatomy. Documentary unease, multiple human perspectives and cosmic scale are craft references, not borrowed scenes or copied language. Competent responses and partial successes matter; the world does not become frightening merely because everyone behaves foolishly.

## Authored scope

The implemented batch contains 240 standalone reports, 24 new three-installment reporting chains with two alternative conclusions (96 authored texts), and 60 short creature passages. Counts refer to distinct authored bodies, not runtime mirrors or location substitutions. One completed chain publishes three texts, not both conclusions.

The existing 400 standalone world/response pieces, 48 older arc texts and three food reports are retained. New standalone source lives in `content/news/horror-reports-a-v075.json` and `horror-reports-b-v075.json`; `scripts/horror-news-catalog-v075.mjs` deterministically verifies and packages it. New chains live in `content/news/horror-arcs-v075.json`, mirrored by `src/horror-news-arcs-content.js`. Creature passages live in `src/creature-horror-content.js`.

## Actual integration

- Existing reactive pools interleave old and new reports after the original first entry. The new catalog is not hidden behind exhaustion of all older pieces. Article IDs still publish at most once per life and the standalone per-evidence budget remains three.
- New chains advance only on compatible, distinct later native evidence in the same actual theater. Where the story requires a specific locality or event kind, metadata enforces it. A delayed newspaper does not reorder the underlying event chronology. A timer or another newspaper article cannot manufacture the next event.
- Twelve new chains use dated archival testimony and can continue through another surviving publisher. Twelve require the exact opening reporter to remain viable before a recurring live subject can appear again. A surviving continental census does not substitute for a destroyed named office.
- Legacy arc shapes, text and branch semantics are retained. New causal histories carry an explicit proof discriminator and validate their dates, geography, sequence, branch and text.
- Creature passages are a read-only projection of already validated native owners. They enter the existing organism-record display through `causalBodyNarrative`, with at most three new rows at once. Urgent present conditions outrank old milestones; stable source identities select a passage without a random or timer-driven story event.
- Past reports remain immutable. A destroyed publisher removes a report from current news without erasing its historical text. News does not add organism intelligence or change population, material, military strength or geography.

## Truth boundaries

Departure is not arrival. A missing person is not a documented death. Territorial loss does not prove total consumption. Capture, consumption and identity-ending incorporation remain different outcomes. Observed cortex does not prove retained human minds, and grown cortex has no human past. Nuclear detonation is not proof of victory. A strike on the creature's feeding or arterial tissue is not automatically a human supply shortage.

Creature prose distinguishes current condition from history. Cumulative arterial loss does not prove an unrepaired present wound. A returned hunting sortie can have been recalled without reaching its target. Repair passages cite the actual repair receipt and date. No lunar return is invented: the current lunar owner supports departure and arrival, while return passages refer to the separately recorded outward hunt. Unknown or disconnected tissue supplies no invented present sensation.

## Verification and limits

The final source inventory is in [source acceptance](qa/narrative-v075/source-acceptance.json). The 136 affected news, body, archive, save, source-adapter and release-harness checks pass, with no failures. Eight changed runtime modules pass syntax checking; their content-to-test mappings have no missing entries. The [independent review](qa/narrative-v075/independent-review.md) read all 396 new bodies and the final archival continuity corrections.

Authored source-shaped boundaries can demonstrate report eligibility and rejection, chain branches, strict restoration, archive behavior and nonmutation. They do not demonstrate that every article appeared in an earned campaign or that all branches occurred in a single life. Native source-adapter regressions and a complete anomaly/discovery/feeding projection remain distinct from fresh campaign or pacing evidence. No full campaign is required or claimed for this content batch.

A separate historical checkpoint-catalog diagnostic has five failures: four old fixture neutrality/restore expectations and one stale warfare-scenario selection expectation. All five reproduce on untouched v0.74 parent commit `da6a636a`; the comparison and original logs are preserved in [baseline comparison](qa/narrative-v075/catalog-baseline-comparison.json). No historical fixture was rebuilt or silently migrated.

Bounded desktop/mobile rendering, exact source/build verification and live deployment must be recorded separately before this document claims publication.
