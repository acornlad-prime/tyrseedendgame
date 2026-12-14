# v0.19 living world: bounded independent plans, origins, discoveries

This workstream adds authored, paid world changes alongside the existing engine. It does not replace civic institutions, territorial rights, military operations, ordinary research, or regional production.

## Content inventory

### Eight independent civic ambitions (24 paid stages)

Each human institution has two fixed three-stage plans. An institution commits its existing `campaign.factions[actorId].biomass`, records the real debit in its existing `spent`, and retains ownership of the result. Stages need an actual lawful industrial worksite. One ambition stage per institution can build at once. No generic planning AI or additional treasury is introduced.

| Institution | Ambition | Three paid stages | Real final effect |
|---|---|---|---|
| Directorate | Continuity without permission | archive; independent life support; distributed keys | 2 local power, 4 defense |
| Directorate | A sky no single mind owns | listening perimeter; interceptor shelters; dispersed command | 1 local power, 7 defense; limited adjacent exposed-site reports |
| Free Cities | Services the councils can keep | pumping survey; second water loop; service commons | 4 local power, 1 defense |
| Free Cities | The right to leave | departure depot; boarding halls; harbor commons | 3 local power, 3 defense; no invented migration or passenger consent |
| Combine | Factories beyond your reach | heat survey; closed loop; independent works | 5 local power, +16% existing industrial capacity |
| Combine | Who owns the next glass | intake survey; desalination loop; water exchange | 4 local power, 1 defense, +12% existing industrial capacity |
| Renewal | The river is not feedstock | native nursery; living channels; custodians | 0.9 local regeneration, 1 defense |
| Renewal | Children who can refuse | independent archive; learning refuge; commons endowment | 2 local power, 0.65 regeneration, 1 defense |

All completed stages require upkeep from the institution's existing treasury. Lost civic ownership or imposed rule destroys the committed assets, records paid losses, and never transfers benefits to the conqueror. Renewal refuses destructive feeding. The actual existing industry pool applies capacity changes, so there is no duplicate income source. All eight plans can finish without a player action when their own sites and reserves remain sufficient.

### Three new-life environment profiles and four compatible IDs

The four existing birthplace IDs, geography, seed budgets, anatomy, and population are retained. No existing save is subjected to new opening constraints.

- `marsh`: a marine/coastal salt estuary. A 45-second rising/falling tide changes actual local energy by ±1.25. Paid opening options preserve the ecological tidal lung or replace it with steady sealed breathing.
- `quarry`: an industrial fringe. Temporary cooling-line waste heat adds one local energy for 120 seconds. Paid options retain a two-energy cooling loop or turn 120 *actual remaining* local feedstock into material once.
- `reservoir`: inhabited rural headwaters serving the farms outside Saint Orison. A shared headrace uses 0.75 ambient energy. Paid return/diversion options affect local regeneration or power and actual civic relations.
- `hollow`: the original forgiving foundation remains unchanged.

In Act III, every birthplace returns as a situated memory and a choice between a paid, maintained commons or working engine at that exact original location. This cannot be purchased from a remote/global reserve. The rural callback remembers return, diversion, or leaving the question unanswered; the coastal and industrial callbacks remember the first landscape and its inhabitants.

### Nine substantial discoveries

Each has a paid, timed local research job, an explicit source, local power and attention, saved provenance, and a distinct usable capability. The existing engine's ordinary discovery whitelist is unchanged: these nine live in the living-world view and its own strict receipt records.

| Source | Discovery | Opens |
|---|---|---|
| REMEMBER | The sea once inside you | paid pressure-balanced lungs at actual water sites |
| REMEMBER | A scar is a remembered body | paid restoration of up to 35% actual rooted health |
| REMEMBER | Before Mother had a name | recognition and first contact with a younger ocean intelligence at Pelagos |
| STUDY | The tide keeps other lives | paid native-water habitat, with real ecological refusal under destructive policy |
| STUDY | The record that can contradict you | accountable mediation: real local payment, specified treasury transfer, relationship consequence |
| STUDY | Heat after the workers leave | paid heat exchange with five local energy and local material upkeep |
| INVENT | An eye that asks permission | council-owned local observatory, dependent on actual civic access |
| INVENT | A promise with material in it | exact local half-funding of an institution's next ambition stage; the institution pays the other half and keeps its asset |
| INVENT | An instruction that can be refused | an independently owned sanctuary for the young mind, or a paid revision of a command already imposed |

Remembering requires living core tissue and cognition. Studying requires a named field source or civic agreement. Inventing requires commanded cognitive capacity, including two distinct roots for distributed observation. Daughter-owned cognition cannot be appropriated. Ongoing research rechecks its exact recorded source, including commanded living tissue, listening apparatus, or civic agreement. Losing that source pauses already paid work. Completed knowledge and its historical provenance survive later source loss.

### The younger intelligence

The late encounter requires the recovered first greeting and an actual commanded root with listening tissue at Pelagos. It does not create free population, vessels, daughter organs, or consent. The player can:

1. Pay for a nursery and teach an inherited purpose. Its five-energy benefit lasts until 180 supported seconds bring a genuine question and refusal.
2. Pay for a protected independent boundary, without claiming command of the child.
3. After inventing open inheritance, endow an independent sanctuary with actual paid assets.
4. Answer an imposed-purpose child's question by paying to revise the covenant. The old power benefit ends; its paid capital is retained within the independent sanctuary.

The child calls the player Mother. The refusal suspends real service. The player's choice is therefore a continuing material relationship as well as an authored scene.

## Integration contract

Only `src/origins.js` existing text is changed by this workstream. All other owned implementation files are new `life-world*.js` modules. The root integration owns engine, app, and campaign changes.

- Create `s.lifeWorld = createLifeWorld(s)` after the original origin initialization. Call `initializeLifeWorld(s)` **only** for fresh games. It adds no bank or relocated capital.
- Route `lifeWorldAction(s, action, payload, api)` for `life-world-*` actions. Other action names return `null`.
- Allocate `lifeWorldWork(s)` using ordinary attention and local energy. Each job has `id`, `siteId`, `attention`, `energy`.
- Use `lifeWorldProjectReason(s, job, api)` during forecasting; write actual allocation into `forecast.lifeWorldRates[id] = {rate, reason}`.
- Add `lifeWorldEffects(s, site).supply`, `.regen`, `.defense`. Combine `.industryMultiplier - 1` with the existing institutional industry modifier, never a new revenue pool. Neutral values are 0/0/0/1.
- `lifeWorldBiomassDemand(s, site)` reports local paid installation upkeep. Forecast reserves/subtracts it and can expose `siteRates.lifeWorldUpkeep`; when `siteRates.lifeWorldUpkeep` exists, the root engine performs its actual debit and the world tick only credits proportional asset receipts. Without that field, standalone simulation self-pays from the exact local reserve. Never debit twice.
- Call `lifeWorldTick(s, forecast, dt, api)` after core state and actual site payments are applied. Prepaid world support is credited without a second debit; standalone self-payment checks actual remaining reserves. Newly completed assets begin maintenance next tick.
- Expose `lifeWorldView(s, api, forecast)` as `view.lifeWorld`. `lifeWorldPanel(s, view, helpers)` renders ordinary buttons with JSON `data-life-payload` and `data-action`. All source strings and payloads are escaped.
- Restore with `restoreLifeWorld(raw.lifeWorld, s, raw.version < 18)` **after** existing sites, origins, campaign, governance, and other normal state. Native schema 18 requires strict records; legacy state receives empty records and no retrospective conditions or earned claims.
- Optional `lifeWorldEvidence(s)` gives other story/body/politics lanes origin, known world patterns, independently completed ambitions, and the young relationship. Other lanes are optional; absence never blocks this module.

## Verification

`node --test tests/life-world.test.js tests/origins.test.js`

The focused suite covers content counts, independent progression, owner-specific payments, no-resource blocking, ownership loss, all three start constraints, finite salvage, source requirements, attention pauses, separate paid construction, upkeep suspension, actual repairs, one-time mediation, civic consent, matched funding, origin callbacks, late teaching/refusal/revision, cancellation/retry, native round trips, malformed receipts and escaped controls.

Root integration still must run the aggregate suite and actual app desktop/mobile checks with its final forecast/UI hooks. The module-only tests deliberately allocate world jobs explicitly; they are not a claim of end-to-end engine acceptance by themselves.
