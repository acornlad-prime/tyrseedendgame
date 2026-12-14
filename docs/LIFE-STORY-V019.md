# v0.19 continuing relationships and situations

## Delivered corpus

This workstream adds 60 uniquely identified scenes, counted once:

- Six recurring relationships with four encounters each: the first human contact (Ilya, or Sora carrying Ilya's absence), Speaker Mara Venn and her civic archive, the first daughter, a separately bound second daughter, Bracken, and Mother.
- Twelve situated three-stage sequences: a visible signal, a materially branching response, and an evidence-gated callback.
- Three infrastructure/ecology problems: Granary canals versus soil commons; Saltfront refit versus Leth catchments; Meridian rail versus a living-road alternative.
- Three political disputes: compensated land permission versus alternative anatomy; daughter grievance concessions versus independence; civic payment versus an access treaty.
- Three cooperative opportunities: watershed versus grid; municipal services versus shared watershed; lineage delivery versus autonomy talks.
- Three recovery sequences: existing tissue damage; an actually breached agreement; failed funded work or existing regional infrastructure/ecological damage.

The response choices invoke the ordinary command gateway. There is no additional material bank or narrative permission layer. The existing commands enforce named reserves, costs, work time, local anatomy capacity, current consent, autonomous owners, routes and ongoing services. A failed command does not advance the scene or add a successful receipt.

A return scene observes the named paid project or actual changed rights. An installed collector is not considered tissue recovery until actual health improves. Cancelled, destroyed, disrupted or abandoned work produces an interrupted account, not a success. A completed civic replacement has its own continuing upkeep and owners. No scripted timer creates unavoidable destruction.

## Recurrence and identity

The first and second daughters bind the first and second stable daughter IDs. They never collapse to whichever daughter is currently available. Competing allocations send the parcel to only the named owner. A lost daughter or absent Bracken receives an archive exit rather than new dialogue. A consumed Leth is represented by preserved assembly records; no living reply from Mara is invented. Ilya's absence continues to be named when Sora carries the correspondence.

The original authored-story records remain available and are not counted again as these encounters. Current personal names, daughter founding records, city status, actual prior choices and payments enter the new correspondence. Scene callbacks retain places, paid tradeoffs and unresolved work across changes of scale.

## Physiology support

Each of the eight body specializations has two distinct situated support contexts. These use the body workstream's existing paid `life-body-maneuver` command:

| Arrangement | Situated contexts | Actual advantage and tradeoff |
| --- | --- | --- |
| Sun fan | Tissue recovery; shared service | Local energy window, exposed defense |
| Deep roots | Granary; failed-work recovery | Faster actual feedstock regeneration, reduced harvest |
| Exchange mesh | Meridian; agreement recovery | Real shared-route capacity, reduced gathering/growth |
| Living sanctuary | Tissue recovery; civic cooperation | Existing local life-support energy, slower growth/gathering |
| Fortress ring | Failed-work recovery; disputed land | Actual defense when an incoming hostile operation exists, stopped harvesting/slower growth |
| Reserve vault | Tissue recovery; failed-work recovery | Paid repair of surviving tissue, extra support/slower growth |
| Brood foundry | Tissue recovery; alternative land footprint | Faster ordinary paid anatomy construction, less power/gathering |
| Folded caravan | Meridian; failed-work recovery | Real freight and packing/installation capacity, weaker defense/static growth |

A support offer requires a real installed layout at the affected place or a physically adjacent body. The ordinary maneuver command revalidates authority, physical anatomy, support and payment. It never advances the narrative response or certifies a completed project. The player may defer the question to let time run.

## Integration contract

New modules only:

- `src/life-story-content.js`: canonical authorship and live bindings.
- `src/life-story.js`: state, dispatch, scheduling, bounded quotes, observations, strict restoration and optional epilogue lines.
- `src/life-story-ui.js`: Life section and pending modal body.

Hooks:

- `s.lifeStory = createLifeStory(s)`
- `lifeStoryAction(s, action, payload, api)` handles the `life-story-` action prefix.
- `lifeStoryTick(s, forecast, dt, api)` runs after ordinary campaign events.
- `lifeStoryView(s, api, forecast)` becomes `view.lifeStory`.
- `restoreLifeStory(raw.lifeStory, s, legacy)` runs after core/campaign/governance restoration.
- `lifeStoryPanel(s, overallView, helpers)` renders the Life panel.
- `lifeStoryMoment(s, overallView, helpers)` renders only the pending question inside the root's modal.
- `lifeStoryEpilogue(s)` returns actual encountered-history lines for the root epilogue.

The required API is `command(s, action, payload)` using the ordinary state-only action dispatcher; `note` is optional. The module temporarily clears only its own pending pointer around a normal command. It never clears a campaign `s.event`, impersonates another owner, or edits resources to bypass a command. Quoting clones the state only for the currently pending scene's at most three choices, never for all thread cards or ticks.

The root must pause/intercept next and project waiting on `s.lifeStory.pending`, handle `data-action` plus escaped JSON `data-life-payload`, and permit the life-story action prefix through the pending guard. The pending shape contains stable `id`, `threadId`, `stage`, `openedAt`; its public view includes title/body/choices with live disabled reasons. Defer leaves the game paused and resumable, retains the open question, records no encounter, and sets a three-minute simulation cooldown.

## Persistence and verification

Native schema restoration rejects unknown fields, noncanonical scene IDs, duplicate/unstaged encounters, invalid actor/site bindings, impossible paid harmless choices, mismatched receipt family, target, source or identifier, and forged current project contributions. Receipts contain no saved prose. Derived descriptions are rebuilt from ordinary simulation records. In particular, lineage receiving ports are validated as sites rather than actor identities. Old missing state receives no retroactively claimed encounters, gifts, repairs or scars.

Focused verification: `node --test tests/life-story.test.js` (25 tests). It covers material choices, source/owner conservation, all infrastructure alternatives, separately paid cooperation, both breached-agreement outcomes, actual healing versus installed anatomy, cancelled recovery, dead actors, native/legacy and pending restoration, receipt tampering, pure bounded previews, escaped UI controls, specialty command dispatch, and epilogue honesty. The physiology support dispatch test uses a narrow command double; integrated body behavior and browser/modal navigation remain the root integration's acceptance responsibility. No full campaign was run by this workstream.
