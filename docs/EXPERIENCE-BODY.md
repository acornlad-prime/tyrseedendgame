# Visible embodiment (v0.20)

The organism is now a read-only phenotype of the selected real place. The prominent specimen and anatomical atlas share the same bounded SVG tissue rather than separate global-organ and diagram identities. There is no new economic model, save field, organ inventory, owner, resident pool or sound engine.

## What changes visibly

- Installed collectors grow veined membrane fans; the opened-fan arrangement spreads them wider and its paid maneuver opens them further.
- Installed armor grows mineral plates around a compact knot. The fortress ring interlocks them; the remembered vault encloses an actual reserve heart.
- Actual residents occupy a dark cavity with warm settlement windows. A sanctuary widens its chamber. Local resident inspection is situated inside that site's tissue, rather than represented by a city floating below it. Discovered civic cities with no body remain outside living tissue.
- Real nurseries grow pods. Mobile nurseries add folded fins; the caravan and foundry arrangements change their spacing and movement. Packed cargo never produces working tissue on a vessel.
- Actual vessels have separate hulls, inhabited holds only when carrying residents, and travel wakes only during a real voyage. Existing route/progress coordinates are retained.
- Feeding organs grow roots and conduits show arteries. Mixed organ choices retain mixed physical forms instead of selecting a mutually exclusive class.
- Existing `lifeBody.scars` supply stable wound, lost-branch and restructuring marks. Each mark is keyed to its durable scar/site identity, so healing, restoring and zooming do not randomize it.
- The asymmetric gold first-heart seal always identifies the original location. It remains a memory mark after loss or heart relocation, with explicit text distinguishing remembrance from a surviving heart. The Earth representation contains its observed regions with their own settlements and scar marks.

## Integration

`src/experience-body.js` derives only presentation data. It exports `experienceBodyView(state, lifeBodyView)` and `experienceBodySpecimenModel(state, view)`; no create, restore, tick or action hooks are needed.

`src/experience-body-ui.js` exports:

- `experienceBodySpecimen(state, view)`: replacement SVG for the prominent specimen. Pass the current engine view so active/dormant arrangements are accurate.
- `experienceBodyKey(state, view)`: use for both the specimen cache and the enclosing `data-static-key`. It includes selected location, actual anatomy, owners, health, residents, layouts, maneuvers, scars, first-heart identity and pause state. It excludes ordinary resource/clock ticks.

In `app.js`, replace the existing global-organ-only key and cached `renderOrganism(state)` call with these exports. The root integration owns this change. The existing `lifeBodyPanel` enriches its own atlas internally. All existing anatomy inspection actions, native alternative buttons and keyboard event handling remain in use.

`life-body.css` imports `experience-body.css`, so its existing stylesheet link includes both the hero and atlas styles. No external assets, font download, raster image, SVG filter, JS animation loop or audio allocation is introduced.

## Accessibility and rendering bounds

The specimen provides an SVG title and description covering actual place, anatomy, residents, scars and origin. The atlas keeps focusable labelled inspection controls and its equivalent native button index. Existing high-contrast and large-text settings are supported.

Gentle membrane, pod, heart and voyage motion requires both device and application permission. Paused worlds, pending moments, endings and lost tissue have static forms. Reduced motion removes animations and transitions while retaining the static visual information.

Organ counts change bounded representative texture: at most seven collector membranes, eight root paths, eight armor plates and five pods per body. Local exact counts remain on organ buttons. Earth has at most 24 compressed observed-region markers; every actual region remains available in the dependency list. Existing site and route inventories bound the graph. The extreme-count specimen contract remains below 160 paths and 30 KB.

## Verification

Focused command:

    node --test tests/experience-body.test.js tests/life-body.test.js tests/life-browser-contracts.test.js

These cover selected-site anatomy versus aggregates/cargo, four visibly different forms, layouts/maneuvers, scars after healing and clone restoration, first-heart identity at all scales, actual damage observation, situated residents, unrooted civic cities, real vessel motion, escaping, hidden geography, read-only purity, inspection contracts, cache invalidation, bounded SVG, reduced motion and existing native anatomy/browser-fixture contracts.

Generate deterministic preview pages for an authorized browser or CI:

    node scripts/preview-experience-body.mjs .qa/experience-body

The generator writes collector, armored, inhabited, mobile, healed-scars, planetary and stellar examples. They are explicitly prepared visual fixtures, not native saved games or earned campaign evidence. It never opens a browser or touches the existing live save. Browser screenshots, measured layout review and full campaign acceptance remain separate from these focused contracts.
