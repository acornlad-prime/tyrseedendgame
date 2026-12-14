# v0.20: situated mysteries and consequential appetite

This workstream extends the existing world rather than adding another resource ledger. All material is paid from an actual commanded local reserve, or transferred from it to an existing named civic treasury. Survey completion is evidence, never a free ordinary discovery, organ, population, vessel, or treaty.

## Six bounded mysteries, twelve readings

Every source has two authored physical readings. Birthplace selects a stable variant; no generated dialogue, arbitrary world simulation, random save rerolls, or server-side dialogue service is used. Until an investigation completes, the view exposes only the shared question and stakes, not the hidden reading or its options.

| Source | Mystery | First reading | Second reading |
|---|---|---|---|
| Glasswater marsh | The reed that breathes twice | A pressure lattice: independent five-power lung or Renewal-controlled breathing commons | A warning nursery: defensive mantle or regenerative nursery |
| White quarry | The machine still cooling | Surviving thermal return: seven-power organ or shared cooling gallery | A loaded foundation: seven-defense mantle or shared protected gallery |
| Northwater | The pressure missing at dawn | Overlooked headrace: independent pressure lung or civic water loop | Spawning channel: productive filter body or farmers’ return channel |
| Listening ridge | The signal under the carrier | Living echo: harmonic scar mantle or joint shielded station | Human warning schedule: independent relay or ten-defense Directorate watch |
| Unlit Archipelago | The islands answering late | Delayed tidal circuit: staggered lungs or pilots’ refuge | Exchanging root mats: regenerative refuge body or departure nursery |
| Sable Trench | The trench that holds its breath | Pressure-locked chimney: isolated ten-power organ or pressure commons | Migrating reef: eleven-defense ballast mantle or maintained reef boundary |

Each has three paid approaches:

- Observe: 24 local biomass, 60 work-seconds, 1 local power, 1 attention; local listening tissue and cognition. It establishes a physical reading, with no consent or construction discount.
- Scout: 42 biomass, 35 seconds, 1.5 power, 1 attention; reserve an actual ready local Farwalker through the existing force reservation system. Exposure +3. Completed measured evidence reduces this source’s later installation by exactly 20 biomass.
- Negotiated survey: 64 biomass, 50 seconds, 1.2 power, 1 attention; a real local envoy is reserved, language and an active non-hostile civic access agreement are required. Exactly 32 of the 64 transfers to that institution’s existing treasury. Its testimony opens the shared alternative.

Every completed response needs an independently earned existing `lifeWorld` discovery, separately paid timed construction, and real local maintenance. The shared response transfers one quarter of its cost to its named partner, gives +8 relation on completion, remains under that partner’s consent, and stops under destructive feeding, loss of access, hostility, or loss of a functioning institution. Independent responses add four exposure and create no treaty. One permanent response per source; cancelled unbuilt work can be retried. Paid body maps, ecology, thermal dependence, water service and allied warning infrastructure give materially distinct alternatives.

## Four appetite dilemmas

The warm reedbed, last cooling gallery, pilots’ abandoned refuge, and deep reef each offer a unique lasting service, or an actual finite meal. Preserving costs 100–245 local biomass plus work and continuing upkeep; useful effects range from local power and defense to 1.4 feedstock regeneration/s. Their capital and protected material cannot also fund immediate growth or departure.

A paid preservation commitment derives a 600-feedstock floor in the site’s existing stock. The engine excludes that floor from ordinary gathering and manual feeding. It does not remove, duplicate or escrow those units into a second bank. Explicit stripping can break the commitment. Current services stop as soon as the stripping operation reserves the source; actual processed ground permanently destroys its unique installations, records their capital loss once and releases the floor. Explicit non-strip depletion below the floor likewise destroys the source. Cancelling a meal before any processing can restore a preserved service and its floor; partial processing cannot be undone by regrowth.

Consumption dispatches the existing `mobility-strip` command, unchanged: 600 actual local feedstock, 30 local fee, 120 seconds, 4 power and 2 attention produce 480 actual local biomass, net 450. This is enough for substantial early anatomy or to underwrite the existing 380-biomass ordinary passage after actual cargo loading. It grants neither a vessel nor cargo capacity nor permission to travel. Digestion knowledge, deliberate consumption policy, lawful land use and uninhabited, non-industrial ground remain necessary. The existing `mobility.stripped` damage and `fleet.harvestReserves` cargo provenance are the sole source of harvested output and migration certification. No duplicate reserve or harvest credit is created.

## Integration contract

Owned changes: `src/experience-world*.js`, `src/experience-world.css`, `tests/experience-world.test.js`, this document; narrowly scoped `src/forces.js` changes add the `exploration` reservation kind and validate its exact live job links.

1. Create `s.experienceWorld = createExperienceWorld(s)` after origins and living-world initialization.
2. Restore with `restoreExperienceWorld(raw.experienceWorld, s, raw.version < 19)`, after `lifeWorld`, sites, governance, forces and mobility. Native records are strict. Legacy records contain no retrospective survey, service, meal, historical claim or reward.
3. Route `life-explore-*` through `experienceWorldAction(s, action, payload, api)`. `api.command(s, action, payload)` invokes the existing ordinary command dispatcher. Existing `projectReason`, `authorityReason` and `note` are optional simulation helpers.
4. Add `experienceWorldWork(s)` to the normal attention accounting/allocation, with actual local energy allocation via `experienceWorldProjectReason(s, job, api)`. Forecast results live in `f.experienceWorldRates[job.id] = {rate,reason}`. Jobs cannot progress without allocation, and use an elapsed-age cap so work cannot earn the quantum in which it was created.
5. `experienceWorldEffects(s, site)` returns exactly `{supply, regen, defense}`. Add these through the ordinary local power, regeneration and defense calculations. There is no new production pool or global power source.
6. `experienceWorldBiomassDemand(s, site)` returns maintenance demand. Reserve and debit `f.siteRates[site.id].experienceWorldUpkeep` once in the engine, including transport/spendable budget calculations. The module credits that prepaid receipt without a second debit, and does not charge newly completed assets for the quantum before they existed. Without a prepaid field, focused standalone simulation self-pays from the same local reserve.
7. `experienceWorldProtectedStock(s, site)` returns either zero or the derived 600-stock floor. Subtract it from the feedstock available to ordinary gathering/manual feeding, including corresponding limitation descriptions. Deliberate stripping is allowed to override the preservation commitment.
8. Run `experienceWorldTick(s, forecast, dt, api)` after ordinary site payments and mobility stripping, so meal receipts reflect actual processed matter. No existing mobility logic needs replacement.
9. Publish `experienceWorldView(s, api, f)` as `view.experienceWorld`; render with `experienceWorldPanel(s, view, helpers)` and include the CSS. Escaped `data-life-payload` carries ordinary actions. Hidden variants are absent from both the view and DOM.
10. Add the new building jobs to normal selected-project waiting. Terminal status is `complete`, `cancelled`, or `lost`; no separate wall-clock fast-forward route exists.
11. `experienceWorldHistory(s)` returns concise factual string callbacks for completed evidence, constructed services and actual processed meals. Suspended and lost services are explicitly distinguished from currently available benefits.
12. Call the existing `validateForceReservationLinks(s)` only after the exploration state is restored. Active scout/envoy jobs are backed by exact player-owned local group reservations; cancellation/completion/root loss releases them. Missing paid bodies pause the work, with unspent local cancellation available if its original root is still commanded.

## Verification

`node --test tests/experience-world.test.js tests/life-world.test.js tests/forces.test.js`

The 25 exploration tests cover both readings and all three approaches for all six mysteries (36 complete paths), four preserved sources, all four actual meals, hidden information, local payments, real force reservation and native links, cancelled civic transfers, consent/source/body loss, paid installation effects, maintenance prepayment, floor derivation, actual finite stock and harvest certification, completed/interrupted/zero-processed meals, existing discovery routing, strict schema/provenance tampering, escaping and factual ending callbacks.

The focused suite deliberately supplies explicit project allocation and uses direct fixtures for already-earned world knowledge; it does not claim root engine integration or browser acceptance. Root integration must run aggregate and desktop/mobile checks with final scheduling, upkeep, floor, save-version and UI hooks.
