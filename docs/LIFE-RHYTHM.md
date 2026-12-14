# A life in motion: v0.19 workstream E

## Implementation and integration contract

`src/life-rhythm.js` owns only `s.lifeRhythm`. Import its five required hooks in the engine:

- `createLifeRhythm(s)` after the ordinary world/campaign is created.
- `lifeRhythmAction(s, action, payload, api)` for the `life-rhythm-` prefix. Handle `life-rhythm-coda` before the ending guard; it is a personal closing response, never a simulation command.
- `lifeRhythmTick(s, forecast, dt, api)` after ordinary world/story checks. A pending ordinary event, pending personal scene, pause, or ending prevents all automation. No full view, forecast call, whole-state clone, or catch-up loop is performed by the tick.
- `lifeRhythmView(s, api, forecast)` as `view.lifeRhythm`.
- `restoreLifeRhythm(raw.lifeRhythm, s, legacy)` after the ordinary collections and ending restore. Native schema 18 is strict; older saves receive five disabled orders and no replayed history or work.

`api` is the existing campaign API plus `command(s, action, payload)`, which must be the canonical ordinary command dispatcher. All payments, ownership tests, population moves, work creation, travel, landings and consequences happen there. The module never writes banks, anatomy, populations, policies, treaties or permissions itself.

`src/life-rhythm-ui.js` exports `lifeRhythmPanel(s, overallView, helpers)` and `lifeRhythmCodaPanel(s, overallView)`. They use the shared `data-life-form` and escaped-JSON `data-life-payload` event conventions. Add `src/life-rhythm.css` to the existing stylesheet list. The optional third helpers argument is not needed by these self-contained, escaped renderers.

A transition is `{act, at, title, body, seen}` in `s.lifeRhythm.transition`. The view returns it only until `life-rhythm-transition-dismiss`. It records actual state when an act changes and never advances, delays or reverses an unlock. Existing story decisions take priority. The optional cue is `feedback.cue('transition', {id: 'life-rhythm-act-' + act})`, emitted once on the actual act change.

The existing `feedback.setWorld` accepts two additional optional plain-data fields: `act` (1–5) and `maintenanceStrain` (0–1, from real present maintenance deficits). Later acts lengthen the existing phrase by 150 ms per act and slightly change its body register; strain softens the existing pulse. It does not start a second soundscape. Audio stays independently optional, off by default, gesture-gated, wall-clock-limited and stopped while paused/hidden. Existing reduced-motion control suppresses the new transition animation; an additional media-query fallback also covers first paint.

## The five orders are executable, bounded instructions

All begin disabled and retain a named source, local reserve, priority, run allowance, gross command debit budget, current phase, pause reason and bounded history. Every five simulation seconds each can issue at most one ordinary command. A large `dt` does not run missed purchases. Later orders observe resources left by earlier orders. Limits are per order; reset is explicit and does not refund anything. Disabled orders leave existing settings and paid work intact.

1. **Reserve protection:** raises the chosen body's reserve to the explicit supported floor, raises enabled nursery purchase floors at that same body, and enables the ordinary remote supply request. It cannot guarantee a floor against manual spending or existing upkeep. Each settings command consumes one run; this is explicit in the editor.
2. **Maintenance:** configures the existing repair supply purpose, local floor and remote supply request. The engine's existing healing spends actual material and uses real local power. An energy deficit remains a visible blocker; biomass is never described as power.
3. **Reconstruction:** starts the ordinary 180-biomass local reconstruction only above the floor. The explicitly named civic partner must still be the site's owner; ordinary validation requires their consent and their actual 80-biomass share. Existing construction prevents duplicates. No treaty, owner, policy or political bargain changes automatically.
4. **Evacuation:** supports two deliberately distinct manifests. Named mobile groups take ordinary adjacent movements, including exact carried passage provision, to a healthy commanded destination. Alternatively, an exact full set of already-embarked voluntary passenger cohort IDs can travel on a named player-owned vessel to a healthy, viable, lawful stellar root, then use the normal 150-biomass settlement. Every cohort's actual consent, vessel, capacity and civic access are rechecked. The current embark command does not accept an exact cohort selector, so embarkation is an explicit manual prerequisite; the order explains this and continues after it is met. No residents are invented, forced aboard, given a civic charter or moved to an arbitrary terrestrial site. No branch is auto-abandoned. Losing the departure body after a valid departure does not block a lawful arrival.
5. **Routine transport:** a named unoccupied-passenger vessel loads real cargo plus protected fuel, departs, unloads only above its reserve and return provision, and returns. Every leg uses the ordinary fleet command. One run is one completed round trip. The module does not install an unbounded second fleet repeat route. Existing convoys/repeat routes conflict explicitly. Voyage fuel and loading count toward the gross command debit limit; continued operating upkeep remains the ordinary system's obligation outside that limit. A manually diverted journey pauses for review instead of guessing a new route.

Editing an underway route is blocked until it is disabled and explicitly reset at port. This preserves the authority attached to the actual passengers and cargo. Reset itself moves nothing. A vessel cannot belong to two enabled presets.

## Unified work view and closing encounter

The read-only work view brings together paid projects, existing agreements, maintained regional/civic services, daughter offers, local survival problems, policy obligations, body/world jobs, independent observed ambitions and open personal threads. It includes optional `lifeBody`, `lifeStory`, `lifePolitics` and `lifeWorld` fields without requiring those modules to be present. It uses current records rather than hidden autonomous intentions or a recursive whole-world scan.

`personalClosingEncounter(s)` in `epilogue.js` adds a short explicitly remembered encounter, separate from the exhaustive existing account. It selects actual named history: Ilya's first water or recorded absence, a named daughter and her actual status, a located cohort, Leth's recorded outcome or Bracken's difference. It does not invent a living reunion, forgiveness, consensus or recovered loss. Three nonmaterial closing responses are available once, after the outcome, and their selected response survives native restoration. The full existing epilogue remains intact.

## Pacing review: implemented changes and scoped follow-on findings

This pass does not inflate timers or assert measured human enjoyment.

- **Implemented:** one state-specific chapter card per actual act change, rather than generic repeat exposition. Act II names living hearts; III names the actual public cause/path; IV names real active daughters; V distinguishes a departure/in-progress voyage from arrival. A migration begins at its current act without replaying old transitions.
- **Implemented:** reserve/repair settings and repeat logistics no longer require the same per-body/per-trip instructions once their explicit bounded order is enabled. The unified list reduces tab hunting without turning obligations into a global resource pool.
- **Implemented:** the opening opportunity warning repeats the evidence-backed local bootstrap distinction: a feeder costs 18 local biomass, while a collector creates power. It appears only at relevant owned underfunded bodies with feedstock and no feeder. It offers real local feeding or incoming supply, never remote magical spending.
- **Unlock order verified:** `campaignTick` opens II at two hearts and IV on `continental` research while in III; Revelation opens III through a recorded public cause. `lateAction` opens V on the first departure toward a stellar destination, not on colony completion. These are distinct physical milestones. Retain that distinction in headings and goals; do not label departing as an independently functioning home.
- **Known repetition:** the existing low-input pacing report measured 96 paid anatomy builds and 26 research starts on one route to the first commissioned offworld home. Those are real distinct costs, not evidence that the global timers need to be longer. Most reserve/supply and transport repeat input is now covered; automated new anatomy/research remains intentionally outside these orders because it changes the body layout and strategic path.
- **Next narrowly scoped UI change:** when a user is at the twelve-conduit cap and the next selected organ is blocked by body space, offer the existing paid continental relay plan when known and physically fitting. The prior action-only pacing record shows this precise recovery mattered. Do not auto-grow it: a layout may have insufficient space even for the relay.
- **Next wait integration:** route `wait-project`/next-decision through all new body/world jobs and interrupt for a newly pending personal scene or a genuinely changed obligation. Repeated standing-order “target met” checks and unchanged blocked reasons should not interrupt. The rhythm history emits only changed status or actually issued commands and does not write routine notes into the global log.
- **Human validation still required:** first-time comprehension of the five-order editor, gross budget versus upkeep, destination/consent prerequisites, long research chains, emotional effect of the coda, and actual full-campaign pacing. Automated tests establish conservation and legal execution, not those experiential outcomes.

## Focused verification

Run:

```sh
node --test tests/life-rhythm.test.js tests/life-rhythm-feedback.test.js tests/preferences.test.js tests/epilogue.test.js
```

Tests cover disabled migration, strict native reconstruction, actual command effects, reserves and budgets, ordering/cadence, pause/event/story/ending gates, nonplayer authority, paid civic reconstruction, ordinary group movement, a real fleet round trip, consenting passenger evacuation and settlement, exact/missing manifests, preserved origin loss, read-only combined views, escaping, chapter presentation, coda choice persistence, optional existing audio and inherited audio/accessibility regressions. Fleet scenarios use the existing labeled paid-capital fixture and real ordinary movement ticks; they are not an earned whole-campaign acceptance run. Root integration and browser checks remain the parent workstream's responsibility.
