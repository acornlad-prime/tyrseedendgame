# Body cutaway: read-only selected-site projection

## Root integration

Import `bodyCutawayView` from `src/body-cutaway.js`, `bodyCutawayPanel` from `src/body-cutaway-ui.js`, and include `src/body-cutaway.css` through the existing stylesheet/build path.

The renderer accepts `bodyCutawayPanel(state, view)` using the existing `getView` output, whose top-level `siteRates` already contains the actual forecast. Optionally compute `view.bodyCutaway = bodyCutawayView(state, view)` once alongside `livingAreaView`. A nested `{forecast:{siteRates}}` is also supported for callers with an explicit forecast. Missing maintenance information is shown as unmeasured, never assumed fully supplied.

Place it in the existing Body/selected-site inspection stack near the shape/landscape display. Do not mount a duplicate instance for the same site: stable SVG definition IDs are site-specific. There are no event listeners, mutation hooks, new balances, or restore steps. Existing delegated `data-tab`, `data-section`, and `data-inspect-site` navigation handles native keyboard-operable buttons. The life-support destination is `life / life-world-minds`.

## Source ownership

- `sites[].organs` and `core` determine installed anatomical cavities. Known organ definitions supply labels. Pending `projects` of the existing build/megaproject/molt/unpack kinds only contribute the funded-growth count; they do not create installed chambers.
- Microscopic-origin stages before `emerged`, undiscovered/future sites, and places with no remaining installed anatomy/core produce no interior panel. A huge census does not unlock interior complexity.
- `health`, `ruined` and `lifeBody.scars` own damage and scar evidence. Branch-loss scars remain history; they never reconstitute abandoned organs. Empty abandoned sites are not drawn as a current inhabited body.
- `feedstock` is local remaining food; `biomass` is the existing local reserve. `siteRates[siteId].maintenanceFactor` is actual shared maintenance coverage. No rates or debits are simulated here.
- `hungerMinds.people` records count once by record identity, at the current physical `siteId`, only for `active` and `suspended` status. Building support, archives and irreversible lost continuity are excluded.
- The incorporation module's actual implementation uses `hungerIncorporation.batches[].status` equal to **`supported`**, `suspended`, or `lost` (the initial handoff used “active” colloquially). Supported/suspended records contribute current `count`, never the initial enrollment job's count; `coercive` owns custody. Lost/pending/remote records contribute nothing. Source-module migration/validation remains authoritative.
- These two populations are separate source-owned identities and are already census subsets. The component does not sum them with `site.population`, infer them from census totals, depict ordinary passenger cohorts as bodily occupants, or treat residents' companions as additional retained Minds. Current source modules already exclude passenger households and reserved incorporation sources from double enrollment.
- The local census is displayed separately, explicitly including these subsets where recorded. It is not labeled as the exact outdoor population, since household companions, ordinary passengers and other owners have their own physical-location contracts.

## Visual and narrative contract

The diagram is a stable schematic section, not an area, capacity, anatomical-volume, or population-size measurement. One fixed position per installed anatomical family keeps local geometry stable across ticks; organ counts are exact in the text list. The image does not grow one SVG node per person or per organ. Only real installed families appear. The pumping chamber follows actual core/reserve-heart presence, and its branches appear only toward actual associated cavities. A lit continuing-life niche represents existing support, with explicit active versus suspended text, not invented human figures or characters.

The visual direction uses one layered tissue silhouette, irregular folded spaces, branching nerve tissue, arched nursery cavities, a ribbed material tunnel and lit inhabited niches. External leaders avoid internal text overlap. Retained-life support is a distinct cavity rather than assumed occupancy of every surrounding settlement.

“Scientific reading” and “Human perspective” are present-tense observations, not invented witness quotations. They respond to the actual selected feeding policy, health, maintenance and living-support/custody status. They do not grant benefits, invent a past, or infer consent from support.

There is no ambient animation. Global pause and reduced-motion preferences additionally disable any future CSS animation inside the section. The SVG has a title/description, and the installed-part list and support counts remain normal text with native details/buttons. The component fits its container; mobile font sizes stay readable in text outside the illustration. Below 600px, diagram labels/leaders are hidden and a normal-size HTML legend lists actual installed organ names/counts, core/reserve hearts and separate supported/suspended survivors. No information depends on tiny scaled SVG labels. Final mobile/screen-reader/navigation validation belongs to the integrated browser gate.

## Verification

`node --test tests/body-cutaway.test.js tests/living-area.test.js` covers pure deterministic output, actual support statuses/current survivor counts, remote/lost/pending exclusions, census/passenger separation, coerced custody, paid-versus-pending anatomy, microscopic/hidden-site gates, unknown versus actual maintenance, local damage/scars, all feeding routes, escaping, bounded nodes and native navigation. SVG previews are synthetic visual fixtures, not earned progression evidence. No local browser was launched; raster previews use Inkscape's SVG export. Root owns combined engine/UI wiring, earned continuations, real browser acceptance and publication.
