# Narrative pass: hunger, attachment, responsibility, inheritance

## Scope and contracts

- 85 authored campaign decisions retained, with identical canonical event IDs, choice IDs, mechanical effects, material costs and eligibility. A mechanics fingerprint regression locks this contract.
- 23 campaign bodies and 5 outcomes now use 28 read-only conditional passages in `narrative-cohesion.js`; three consequence bodies move their factual accounting into a separate historical-record disclosure.
- All 24 encounters in the six existing continuing relationship arcs are rewritten. The 12 existing situations retain their branching mechanics and factual receipts; callbacks separate the human aftermath from the work/payment record, and several dispute/recovery signals are edited.
- 24 of the 30 existing quiet-visit/earned-return bodies are rewritten. Visit, connection and receipt IDs remain unchanged.
- No new story state, save shape, timer, resource grant, consent bypass, or achievement. Root integrates new expansion histories separately.

## Arc decisions

Ilya's warmth and awkward jokes gradually become intimacy with someone who remembers the small creature. Sora begins with Ilya's absence, moves through exact testimony and cautious physical distance, then volunteers an ordinary memory of the person who died. She can become close without becoming Ilya or supplying forgiveness.

Bracken's Consumer appetite argues for timely strength and the cost of waiting. The Cultivator values a second season. The Wanderer wants a route it controls; the Loyalist wants to answer the lineage with provisions of its own. The cultivation option remains valid for a Consumer encounter, but is explicitly disagreement rather than assent to advice the Consumer never gave.

Mara's initial roof/landlord scene remains a beginning. Continuing scenes move through night-shift labor, emergency delegation, losing a vote, accepting a decision she dislikes, and the return of ordinary civic disputes. Consumed Leth is represented only through preserved records; evacuation is not retold as continued habitation at Leth.

Mother's appetite begins as an inherited way to survive the cold. Her demands have dependents behind them; obedience offers shared protection and relief from solitary responsibility. Predation has a recognizable survival argument without erasing the people it uses. The question about who explained her hunger receives three distinct later callbacks: leaving a question, defending a purpose, or keeping the pause. A callback requires the actual earlier decision.

Daughter relationships move from first attachment to gifts, disagreement, authority and the discomfort of a life with its own center. They remain bound to the same IDs. The two preexisting arcs retain distinct allocations and priorities; the new generational expansion owns additional arc state.

## Ending presentation

`endingBody(state)` is the short first page: opening, defining relationship, irreversible cost, answer to Mother, prepared inheritance. `endingPortrait(state)` exposes those selected parts for review. Relationship selection counts actual encounters across the existing story systems, while retained status distinguishes living, lost, voluntarily integrated and coerced daughters.

`endingLedger(state)` is the full paragraph-separated factual history, including all existing expansion histories and the distinction between intended inheritance and actual births. Nothing is removed from `rememberedLife`. Root places this under “The full account of this life” and adds the five new expansion histories there.

`storyView.pending.evidence`, offers' evidence and historical records' evidence are view-only factual strings. Root renders pending evidence under “Historical record”; the story correspondence UI already renders the same disclosure. The canonical persisted event has no additional field. Continuing-life receipts are exposed separately under “Work and payment record.”

## Regression coverage and limits

Focused tests cover the unchanged mechanical fingerprint; all conditional token variants; bound historical contact identity; interruption instead of speaker substitution; Consumer/Cultivator differences; all four Bracken beliefs; Mara's archive branch; Mother's three callbacks and five resolutions; raw-ID/payment separation; canonical evidence restoration; defining-relationship selection; irreversible loss, coercion and displacement; intended versus actual birth; and read-only rendering.

The preexisting story, consequence, UI, continuing-life, bonds, epilogue, life-engine, life-rhythm and sibling-rival focused suites also run. No full `npm test` is used. Browser verification belongs to root's integrated build: this branch intentionally does not modify `app.js` or the engine.

Remaining editorial scope: institution-specific strategic mechanics still use precise operational prose in descriptions and ledgers. Those receipts are deliberately preserved. The first-page relationship selection is deterministic rather than a new player preference or save field; all other relationships remain in the full account.
