# Planetary operations and remaining-work view

Implemented as a read-only presentation module in `src/planetary-operations-ui.js`, based on `PLAYTHROUGH-UI-PACING-FINDINGS-2026-11-06.md`. This adds no simulation owner, resource, completion flag, purchase, automatic order or new save field.

## What the view distinguishes

- Coarse-theater source and living pools, discovered named-ground accounts, unlocated contact counts and earlier regional remainders remain separate. A region repeated at several theaters appears once. Hidden names and hidden quantities are not exposed.
- Native source-readiness proof, including accepted numerical residue, remains authoritative. Zero coarse population is not presented as global completion; the native Earth-and-transit count is shown separately when supplied.
- Named conquest, traveling/returning garrisons, supplied access, protected residents, living custody and explicit processing are different states. Navigation opens existing reviews or native local people, rather than committing a decision.
- Paid field growth, bounded membrane directions, standing harvest, custody, processing, neural development, arteries, cargo, mineral preparation and vessel development remain distinct. Deferred frontier detail is explicitly unknown, not zero work. Pending cargo is not spendable reserve.
- The selected local preparation chain identifies arrived versus immature anatomy, missing working roles and already-paid replacements, spendable reserve versus native stock, actual component attention, and the current bounded growth state. It does not recommend new cognition solely from a disconnected route.
- Planetary stages distinguish unfunded, developing, preserved, reclaiming, damaged and currently functioning anatomy. Guidance links to the existing stage, hunt and integration sections and repeats native blockers. Preserved organs require an explicit current review before resuming.
- Global lists use the existing lazy disclosure mechanism. Closed lists keep their counts without rendering every account on each live update. Navigation explicitly says that it does not pause running time.

## Integration contract

The release coordinator owns the shared UI hook:

1. Import `planetaryOperationsPanel` from `./planetary-operations-ui.js` into `src/planetary-invasion-ui.js`.
2. In the active `planetaryInvasionPanel` template, render `planetaryOperationsPanel(v,t.id,{expanded})` immediately after `planetaryWorkSummary(v,t.id,{supportControls})`.
3. The finale clarity module supplies the `awakening-stage-{id}`, `planetary-awakening-hunt` and `planetary-awakening-integration` section anchors. The existing `planetary-awakening` section handles final readiness.

The module's existing-form buttons supply an empty values object, so navigation cannot overwrite retained edited amounts. Native review and explicit commitment remain separate.

## Focused validation and catalog mapping

`timeout 60s node --test tests/planetary-operations-ui.test.js` passes 13 checks. These exercise owner-scope separation, regional deduplication, unknown-site privacy, named/garrison/processing transitions, paid and deferred work, numerical-residue readiness, stage/preservation/support guidance, current local budget/component scope, escaped navigation-only output and lazy rendering.

The final native-projection check loads the repository's immutable `tests/fixtures/planetary-invasion-v044/earned-pre-promotion-v1.json.gz.b64`, restores it, uses the public invasion-begin command, renders the new read-only panel and verifies whole-state identity afterward. No native time advances and no resource assistance is applied. This is a bounded display integration check from an existing checkpoint, not fresh campaign, late-game pacing, browser or ending evidence. The small late-game combinations are explicitly authored projection boundaries.

Catalog entry for `src/planetary-operations-ui.js`:

- Focused test: `tests/planetary-operations-ui.test.js`.
- Exemption reason: Read-only operations planning and navigation are tested at authored late-game projection boundaries and the immutable pre-promotion checkpoint after the public invasion-begin command, with whole-state identity and no native advancement. The tests cover distinct coarse/named/regional scopes, hidden names, native residue readiness, paid/deferred work, garrison/processing states, local component budgets, stage preservation and lazy rendering. They do not certify a fresh earned late-game campaign, browser navigation, pacing or an ending.
- Add this focused test to the existing `src/planetary-invasion-ui.js` mapping when integrating the hook.

A separately run, unchanged `tests/planetary-stage-guidance.test.js` passes four checks and fails its pre-existing authored physical-scale fixture at line 37 (`100 !== 150`, unfinished artery/fleet anatomy). That test does not import the new module and was reproduced independently before any shared UI integration. It is not repaired or treated as a new operations failure.

Final integrated build, actual navigation/browser checks, source checkpoint publication and external verification belong to the coordinated release. None is claimed by the module-only check.
