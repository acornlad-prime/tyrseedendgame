# Bounded continental operations

`hunger-domains.js` owns actual paid commitments in the disjoint continental/ocean remainder definitions in `EARTH_DOMAINS`. It never promotes a small named-site footprint to a continent. It does not add an Antarctic origin.

## Integration

Register `['hungerDomains','Domains','life-hunger-domain-',domains]` in the shared `hunger.js` registry. Render `hungerDomainsPanel(s, view, helpers)` from `hunger-domains-ui.js` in the life panel. Existing `.hunger-panel` styles suffice.

The module exports create/restore/action/tick/view/history, `hungerDomainsWork`, `hungerDomainsWorkReason`, `hungerDomainsBiomassDemand`, `hungerDomainsServiceDemand`, `hungerDomainsSpaceReserved`, `hungerDomainsQualification`, `hungerDomainsHeldMaterial`, `hungerDomainsLostSite` and `hungerDomainsVesselBusy`.

The shared allocator owns `f.hungerDomainsRates[job.id].rate` and the actual locally debited `f.siteRates[gatewayId].hungerDomainsUpkeep`. Site `maintenanceFactor` and `service` must both be supplied. Work consumes shared attention and power. No private free work allocator is created.

The optional pure `api.hungerDomainSovereigntyReason(s, {domainId, siteId, mode, targetArea})` rejects a new destructive/coercive action or suspends subsequent forward work. Returning remains permitted. Pass the campaign API to the view and `hungerDomainsQualification(s, api)` so maritime and sovereignty context is available.

`api.hungerMarineAccess(s, gateway)?.passage` permits an actual maintained native swimming nursery/raft. Without it, sea/cross-continent/Antarctic reach requires an actual built idle player vessel physically at the gateway or a completed active pressure-balanced lung asset and worldroot there. A discovered neighbor never qualifies. Losing passage pauses work and cargo return. All `vesselId` support is rechecked every tick; `hungerDomainsVesselBusy` can additionally block conflicting vessel assignment.

Call `hungerDomainsLostSite` immediately before destructive ownership loss if using an engine loss hook; the tick independently catches original-source loss. Public-service loss suspends a compact rather than confiscating human sovereignty.

### Save order and force linkage

Restore sites/governance and real forces first, then biosphere, then the generic hunger registry's domain state. Restore validates ecology receipts against `s.hungerBiosphere.domains`. Run `validateForceReservationLinks` only after all job owners have restored.

The marine/force worker is adding the following exact entries to force reservation link validation. Each live `s.hungerDomains.jobs` record with status `survey`, `foothold`, `working` or `returning` owns:

- id: job.reservationId
- kind: exploration
- jobId: job.id
- siteId and sourceId: job.siteId
- controllerId and actorId: player
- groupIds: job.groupIds
- initialCapital: job.initialCapital

Groups are real located gateway expedition/staging commitments, not fabricated remote army entities. They remain unavailable through return. The existing `reservedForceClash` helper supports only daughter reintegration, so this module uses a narrow explicit domain-resistance clash against those real reserved bodies. It lowers readiness and removes paid body capital at the casualty threshold; changed/missing groups interrupt the operation. No fictitious national military groups or treasury funds are created.

## Physical and geographic accounting

One material unit is one kilogram wet organic material. The native recovery budget is an explicit scenario assumption of 1,000 kg of recoverable substrate per native km², not the total weight of all organisms on Earth. The civic budget is 0.1 kg of already-produced organic goods per scenario resident, never flesh or money converted into food. Both finite budgets exclude named site geography/population. Initial named populations come from immutable site definitions, including the Antarctic research hub’s 180 personnel, not their mutable save counts.

Campaign work compresses long field seasons. No promise is made that continent-scale transport happens in literal real-world seconds.

- Inaugural fronts are 0.001–0.1 km². Later destructive reach is bounded by maintained field mass at 5 kg per new km² and never exceeds 10% of a domain in one operation. Dominion uses a sparse administration network at 0.1 kg of maintained network per new km², plus a separately paid 0.1 kg/km² seed, real reserved military bodies and ongoing resistance. Political reach does not replace the native ecology.
- Stewardship is a sparse monitoring/negotiation network rather than replacement ecology. Its reach uses 0.001 kg of already-maintained network per km², with a separately paid 0.1 kg/km² seed. The independent governments/custodians provide the actual land authority. The initial operation is still at most 0.1 km².
- Each operation pays locally for survey, foothold and finite provisions. Destructive operations also escrow initial metabolic fuel equal to 20% of their paid seed mass, so even a sparse Antarctic inaugural front can remain maintained. Seed tissue only becomes established front mass after completing the foothold.
- Actual destructive work is additionally capped by maintained field mass throughput. No advance/offer changes area, population or native stock.
- Harvest: 40% of consumed substrate becomes immobile field network, 20% becomes remote metabolic fuel, 20% becomes cargo and 20% becomes metabolic waste.
- Alien conversion: 60% becomes immobile field tissue, 20% becomes remote metabolic fuel, 20% becomes waste. It yields no cargo.
- Human losses are a separate integer person ledger and never enter a biomass calculation. Destructive outcomes need explicit confirmation. Native habitat change calls the biosphere's delta-area API once per actual incremental work.
- Tribute and stewardship preserve native habitat and human population. They can spend each tract's one-time civic goods once: half becomes field network and half becomes remote cargo. Stewardship requires a real envoy, language, an unoccupied lawful gateway, and an actual paid environmental service with at least 120 seconds of delivered performance. After the funded negotiation, `agreementAt` records its bounded local compact. These plural actors are not a uniform world government.
- Remote fuel is finite. Maintained destructive field tissue burns 0.00003 kg/kg per campaign second. Local coordination still needs allocated power/upkeep. Fuel depletion makes the network ineffective for further reach.
- Cargo stays at source until a separately funded return leg completes; duration includes actual throughput proportional to existing paid field transport mass. Gateway, route or force loss cannot teleport it into a new bank.
- Resolved tracts are disjoint. Ending, relinquishing or losing a front never resets their stock, inhabitants or ecological damage.
- Successive fronts reuse one 8-slot gateway terminal per domain. Separate domains still need separate terminals; offshore field tissue is counted remotely rather than repeatedly packed into the same port.
- The receipt ledger retains up to 1,024 jobs, including losses and abandonments. It never deletes old ecological or material receipts to make room. This bounded cap allows over 900 failed commitments beyond the audited full successful routes.

### Body-mass integration without duplication

Use job-level fields only. For jobs not `lost`/`abandoned`, `frontCapital` is embodied field tissue, and `remoteFuel + supplies + cargo` are held organic stores. A live unestablished `seed` is paid construction mass until `seedEstablished` becomes true. Existing real group body/carried supply accounting remains elsewhere.

`domains[id].frontCapital` is the sum/alias of job frontCapital. `convertedCapital` is a subset, not a second body. Never add these aliases to job-level body mass. Delivered cargo is already in the paying gateway bank. `initialFuel` is an input receipt already represented in `remoteFuel`, `fuelSpent` and `fuelLost`; do not count it again.

Domain ledger version 2 includes this paid initial fuel. Version 1 receipts migrate with zero additional fuel and unchanged historic cost. Migration grants no material and does not revive an exhausted old field.

## Endings and evidence

`hungerDomainsQualification(s, api)` is a pure, meaningful threshold hook:

- `planetaryHarvest`: at least 80% of each of all eight remainder domains actually harvested or converted.
- `planetaryDominion`: at least 80% of every populated remainder domain in currently effective tribute jurisdictions with at least 120 seconds of verified maintained administration.
- `planetaryCoexistence`: at least 80% of each remainder domain in effective maintained custodial compacts, with no destructive domain area.

These are only remainder predicates. Root ending qualification must separately check named-site outcomes, surviving populations and existing ending commitments. None declares every nation wholly owned. Historical area and living population remain visible even if an administration ceases to qualify.

Human-response logic can inspect actual job domain/site/mode, affectedArea, residentsLost, agreementAt, status and effective fields. Domain records expose aggregate consumedArea, convertedArea, tributeArea, stewardArea, surviving population and lost population. A gateway observer must not be granted universal intelligence merely because these private engine fields exist.

## Focused tests

Run `node --test tests/hunger-domains.test.js tests/hunger-domain-scaling.test.js`. The 20 focused tests cover tiny initial fronts, real force reservation/loss, unpaid-work suspension, genuine material growth, finite stock, explicit personal losses, cargo return, lawful stewardship, distinct tribute, maritime restrictions, replay idempotency, pure sovereignty checks and strict save validation, reusable gateway terminals, legacy fuel migration and bounded full-remainder scaling diagnostics. See [the scaling audit](HUNGER_DOMAIN_SCALING.md) for its prepared-fixture limits and measured cost/time. Do not run the full suite during integration unless separately requested.
