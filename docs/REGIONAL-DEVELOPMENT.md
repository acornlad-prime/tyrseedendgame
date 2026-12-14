# Regional development and civic commitments

The original geography remains authoritative. Regional development adds paid infrastructure and service paths to its existing neighboring regions; it does not invent a second map.

## Located changes

- Granary food, Saltfront water and Meridian freight capacity constrain actual industry and local habitability. Their named interventions offer irrigation or soil commons, existing desalination or independent catchments, and repaired rail or living-road alternatives.
- Every construction records player and civic capital separately. The player pays the exact local reserve; the institution pays its uncommitted treasury. Work shares ordinary attention and local energy.
- A finished asset requires continuing civic consent, supported anatomy, local service energy and actual civic upkeep. A break suspends service immediately and resets accumulated proof. Its built industry, homes and already moved residents remain where they were built or settled.
- Located fighting damages infrastructure. Consumption beyond replenishment degrades ecology; ecology affects actual regrowth. Paid reconstruction repairs the affected region.
- Food, water and infrastructure determine supported housing. Shortages can move actual residents only along lawful neighboring civic routes. Protected and committed passenger cohorts retain their existing provenance and consent rules. People who cannot lawfully leave remain in place and can be counted as displaced.
- A new settlement needs healthy rooted empty ground, known symbiosis, a consenting neighboring institution, and 25,000 uncommitted actual residents. Its paid water, food, housing and industry create a real dependency on maintained services. Established, maintained regions can sustain gradual population growth within supported housing.

## Public commands and presentation

`regional-development-start` accepts `{id, siteId, sourceId?}`. Definitions and costs are exported as `REGIONAL_PROJECTS`. `regional-development-cancel` accepts the persistent project `id`; only unworked capital is refunded, once, to its actual owners.

The Territory panel shows capacity, infrastructure, ecology, supported housing, actual residents, displacement, exact costs, route, continuing upkeep and failure reasons. Map lines distinguish construction, operating service and interruption. Existing living-transit and continental thinking-network anatomy exposes its actual neighboring connections as well.

`regionalDevelopmentView(state, api, forecast)` returns regions, projects, options, connections, migrations and `reciprocalProjects`. The latter contains only currently valid multi-region projects with completed paid work and at least 120 consecutive seconds of maintained service. This is an evidence source for configuration qualification, not a separate badge.

## Persistent record contract

`state.regionalDevelopment` has `version: 1`, a project serial, region records, project records and bounded migration history. Region records contain ecology, infrastructure, housing, shortage, displaced population, migration clock, recorded damage/reconstruction, fractional growth credit and births.

Projects have stable `id`, `kind`, `siteId`, `targetId` (the new settlement's source, otherwise null), `partnerId`, exact neighboring `path`, `status`, work progress/duration, separate paid/refunded shares, start/completion times, consecutive service seconds, arrears, paid upkeep, actual moved population and reason. Status is building, active, suspended, cancelled or destroyed. Migrations record `{fromId, toId, count, reason, at}`. Narrative should use these real outcomes, not invent a completed project from an offer.

## Early city and permission continuity

Fresh Saint Orison has Cities-owned production. Its early water agreement is a normal, scoped `water-service` governance record: named source, two energy of local filtration, and up to 0.35 biomass per second transferred from the Cities treasury. It grants access to Saint Orison only. A lost source cannot silently substitute the current primary heart. `water-service-relocate` explicitly names a healthy commanded replacement and transfers 100 local biomass to the Cities.

Named ark and megaproject construction binds its approval record. Calendar expiry does not revoke already approved paid work. Withdrawn consent or a material authority/scope change pauses that work. A fresh `land-permission` for the same location and purpose explicitly rebinds the same pending job to the new approval, retaining its paid cost and progress. Cancellation remains available for unworked capital.

The civic commitment ledger isolates a pledge's money from ordinary treasury spending; later income fills the reserved share before discretionary projects. Institutional defense remains a maintained assignment, with lower quiet upkeep and ordinary threat-time supply consumption. It may redeploy to defense, but does not turn itself into an unsolicited offensive.

## Migration and verification

Old saves initialize empty regional records. Saved money, industry, anatomy, existing population and paid progress are not rewritten. Old inhabited Saint Orison gains its civic title, and an existing early water promise gains its explicit agreement record. Any newly modeled economic or ecological consequences begin during subsequent simulation.

Focused coverage lives in `regional-development.test.js`, `world-commitments.test.js`, `civic-tradeoffs.test.js`, `legacy-saves.test.js`, and the actual withdrawn/renewed ark case in `stellar.test.js`. Restore rejects forged capital, housing, paths and impossible regional work states.
