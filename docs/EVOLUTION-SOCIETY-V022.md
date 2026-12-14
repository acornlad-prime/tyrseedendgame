# Recurring households and descendant society (v0.22)

## Implemented scope

Four authored two-generation households belong to actual resident constituencies: Rhea and Miri (water), Oren and Dara (factory shifts), Nara and Kes (living ground), and Em and Jori (refuge doors and archives). Their books contain introductions, recollections, locally observed strain, actual completed-work callbacks, a handover between already living adult generations, changed civic representation, departure, arrival and interruption. They preserve keepsakes and work-specific disagreements across the scenes.

The older people are already older at first contact. Historical memories deliberately cover earlier human years. Simulation seconds do not become decades, grow children into adults, manufacture births or imply natural deaths. Handover is an existing adult taking over a difficult shift after materially verified relief. The visible time note and each retrospective make this framing explicit.

Named residents never increment a census. A household attaches to one existing civic cohort where possible. Otherwise it stays at its recorded home unless the player records its two places in an already funded civic journey. Only actual moved installments locate those places at the receiving census. There is no independent population-transfer implementation. A destroyed home/cohort stays lost; an unsupported location becomes permanently unlocated rather than inventing a destination, survival or death. Rebuilding does not resurrect a household. An ambiguous partial household transfer does not invent a reunion.

Actual neighboring independent daughters meet each other. Materially founded descendants retain their existing birth reference; formerly entrusted bodies remain distinctly labeled. Three bounded jointly funded undertakings create ordinary paid anatomy at both owners' own sites:

- Two doors that can close: an armored mantle for each neighbor.
- A garden on each side: feeding tendrils for each consenting renewable tending plan.
- Two copies of the story: an independent nerve chamber in each body.

Their own judgments check current grievances, protected reserves at every holding, existing paid commitments, actual rights, local service, knowledge and anatomy limits. An expanding mind with an existing mantle can decline redundant shelter. A consuming mind refuses renewable-tending claims. An archive can be a limited compromise across incompatible appetites, without changing either policy. Listening to a dispute cannot supply assent, change a mandate, or settle contested territory. Each pair can undertake each project once; outcomes retain failed halves and later losses.

Neighbors can propose an 80-biomass aid shipment from a maintained donor's actual surplus to a nearby recipient under reserve pressure. Payment, carried stock, delivery, withdrawal, return and loss use the existing federation peer-aid ledger and freight allocation. The recipient gets nothing before arrival. There are no extra treasury, passive subsidies, free work, free housing or invented population transfers.

## Exact root integration

Files owned by this stream:

- src/evolution-society.js
- src/evolution-society-content.js
- src/evolution-society-ui.js
- src/evolution-society.css
- tests/evolution-society.test.js
- tests/helpers/evolution-society-fixture.js

Lifecycle contract:

- `s.evolutionSociety = createEvolutionSociety(s)`
- `s.evolutionSociety = restoreEvolutionSociety(raw.evolutionSociety, s, raw.version < 21)` after campaign residents, institutions, descendants, federation and ordinary daughter state are restored.
- `evolutionSocietyAction(s, action, payload, campaignApi)` handles only `life-society-*`; other actions return null.
- `evolutionSocietyTick(s, forecast, dt, campaignApi)` observes ordinary work each executed tick and reviews local life every 30 simulated seconds. Prefer after governance, institutions, resident journeys and federation have executed. It does not advance ordinary work itself.
- `evolutionSocietyView(s, campaignApi, forecast)` is pure. It exposes `available`, `residentsAvailable`, `descendantsAvailable`, `households`, `pairs`, `history` and `timeNote`.
- `evolutionSocietyHistory(s)` returns retained narrative strings.
- `evolutionSocietyPanel(s, view, helpers, 'residents')` renders only households in the existing residents destination.
- `evolutionSocietyPanel(s, view, helpers, 'descendants')` renders only pairs in the existing legacy/family destination. Dedicated `evolutionSocietyResidentsPanel` and `evolutionSocietyDescendantsPanel` exports are aliases.
- Include `evolution-society.css` in the existing style entrypoint.

No new forecast/work/energy/attention hook is needed. A shared project creates two ordinary `daughter.project` build commitments with their existing exact native schema: kind, target, siteId, cost, duration and progress. It deducts each real site reserve, increases its owner’s spent counter, and increases stats.spent, exactly as ordinary daughter construction does. The existing `daughterFactor` power allocation and `governanceTick` perform all work and build the real anatomy. Society only observes outcome/provenance; it never advances progress, awards an organ, refunds construction or counts a loss a second time. Do not add society projects to the central player's work allocator.

Aid creation appends the exact existing native `federation.peerAid` schema and debits the donor site and donor.spent. The existing `peerAidFreight` / `peerAidTick` finish or return the shipment, including viability-proof resets. Do not add a second freight path or tick peer aid twice.

Existing campaign API members used: `forecast`, `command`, and `daughterPlansMindBusy`. The project admission uses the existing mind-busy function for ships, federation and negotiated obligations. The household delegate button invokes ordinary `life-resident-hear`; the actual paid response controls remain beside it in the existing resident UI. `note` is accepted by the lifecycle but society stores its bounded history without forcing a modal or global notification for every visit.

Native restoration strictly validates shapes, identity references, original site/route provenance, temporal bounds, project costs and durations, monotonically allocated IDs, parent-pair links, two distinct owners, receipt markers in the owners' retained ordinary histories, paid counters, located household entries, exact peer-shipment references and terminal project accounting. Old owner history may age out under the ordinary 30–40-entry cap. Old civic project evidence can age out only under the existing 320-entry bounded institution ledger. Migration creates empty new histories at the current elapsed time.

## Prepared UI acceptance scenario

This is a deliberately prepared, unearned scenario. It is not evidence of a campaign organically reaching the conditions. The factory returns a baseline-native-restorable state; it does not invent paid society project history.

```js
import { createSocietyScenario, societyApi, societyForecast } from './tests/helpers/evolution-society-fixture.js';
import { evolutionSocietyAction, evolutionSocietyView } from './src/evolution-society.js';

const state = createSocietyScenario();
// Open the existing residents destination. The Rhea / Miri card offers:
evolutionSocietyAction(state, 'life-society-household', {
  id: 'water-house', choice: 'meet'
}, societyApi);
evolutionSocietyAction(state, 'life-society-household', {
  id: 'water-house', choice: 'past'
}, societyApi);
// Handover remains blocked until actual paid local improvement exists.

// Open the existing family/legacy destination. Marsh and Reservoir hold
// two real independent minds with neighboring bodies and their own reserves.
const pair = state.evolutionSociety.pairs[0];
const result = evolutionSocietyAction(state, 'life-society-project', {
  id: pair.id, kind: 'shelters'
}, societyApi);
if (!result.ok) throw new Error(result.message);
// Both pay 45; neither mantle appears until ordinary governance work runs.
// Root-integrated browser execution must use the actual engine forecast;
// societyForecast is for explicitly supplied focused subsystem scenarios.
const view = evolutionSocietyView(state, societyApi, societyForecast(state));
```

For native browser save injection after root's schema21 integration, serialize the prepared state using the application's existing save envelope and schema version; do not drop evolutionSociety during the import. The root can call its integrated `act` actions instead of the direct module actions. Verify both separate destinations at narrow and desktop widths, expand shared-work details, inspect both real cost shares, reject a repeated commitment, and confirm a high-grievance or under-reserve owner can refuse without any partial debit.

## Focused verification

Run `node --test tests/evolution-society.test.js`.

23 focused checks pass. They cover all four recurring household introductions, bounded remembered generations, actual condition callbacks, paid institution completion, delegate hearing, terminal loss, unknown dispersal, precise passenger tracking, registered civic departure slots, native restoration, real neighboring identities, exact two-owner costs, ordinary power-limited completion, independent refusal, interrupted/lost halves, meaningful disputes, actual peer freight and cancellation, large elapsed steps, pure split panels, escaped strings and corruption rejection. The real civic departure test uses the ordinary paid departure action and population service; three project types also round-trip through the baseline native save after ordinary completion.

This stream has not run the full suite or browser. Root owns the integrated schema21, app destinations, browser pass and publication.
