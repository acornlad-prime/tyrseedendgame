# Use-based development and planetary undertakings

Scope: A7/A8 foundation. Five native discoveries, ten rebuildable local tradeoffs,
and five three-stage undertakings. Fictional strategic alien anatomy only.
There is no separate resource bank, development work queue, population census,
territory owner, free unlock, extra alien arrival or playable inheritance.

## Owners and integration order

- `engine` / `origins`: ordinary discovery payment, knowledge, work, attention,
  project IDs, completion, cancellation and provenance.
- Native local biomass / stats: all expenditure, reserve floors and refunds.
- `lifeBody` / `distributedBody`: installed anatomy, paid arrangements, awake
  counts and retained native work records. This module never edits those owners.
- `regionalDevelopment` / `hungerServices`: actually built, maintained civic
  works and their original independent funding shares.
- `civicPowers`: shared-asset receipt, original owners and rights, supplied
  Dominion charter and exact protected exit. References grant no new authority.
- `hungerDomains`: finite disjoint remainder tracts, field capital, upkeep and
  consequences. Named atlas site footprints remain separate from remainder land.
- `fleet` / `settlements`: actual vessels, passages, voluntary cohorts, locations,
  destination arrival and census changes.
- This module: durable source proofs, installed **new paid coordination tissue**,
  references to ordinary native work and prospective continuing restrictions.

Initialize `s.planetaryDevelopment = createPlanetaryDevelopment(s)`. Restore all
native owners and ordinary projects first, then `restorePlanetaryDevelopment`.
An absent legacy property creates an empty record at the current elapsed time.
The outer new-save schema must require the property; null/partial current data
is rejected. Missing legacy state is also rejected if new patterns or new native
work are already present without their prospective receipt. Migration grants no
completed new work and fabricates no history.

## Native research

Add `PLANETARY_DEVELOPMENT_DISCOVERIES` to engine and origins static definition
collections. To avoid a runtime import cycle, origins should import **only** the
content module and obtain the runtime quote through
`api.planetaryDevelopmentDiscoveryPlan(s, id)`.

`planetaryDevelopmentDiscoveryPlan` is pure. Its route is the already supported
`innovate-laboratory`, category `INNOVATE`, and its ordinary source rows are only
`{kind:'site',id,label}`. Costs and durations are `ceil(base * 1.2)`, attention is
`base + 1`, and energy is authored. Thus the ordinary no-runtime-api provenance
price validation remains compatible. Quantitative evidence is additional data:

- metabolism: one actual region's harvested and regenerated material counters;
- resilience: a currently maintained, paid reconstruction/soil-recovery project;
- coordination: an operating civic joint with two original paid owners;
- compatibility: 120 actual service-seconds, paid upkeep and processed output at
  an inhabited native place;
- mobility: the durable exact funded voluntary departure described below.

Awake commanded cognition is required. Knowledge alone has no output multiplier.
After the ordinary research owner pays and inserts its new project, call
`planetaryDevelopmentRecordResearch(s, project, plan)` immediately. Its exact
source proof is captured prospectively and remains portable after source loss.
On research completion, first let the original owner add the discovery, then
call `planetaryDevelopmentComplete`. Failed or cancelled research grants nothing.

## Ordinary paid project kinds

Register the following ordinary project kinds and authored targets:

- `planetary-adaptation`: `PLANETARY_NATIVE_PROJECTS` rows with that kind.
- `planetary-undertaking`: rows with that kind; target IDs are
  `undertaking_id:1`, `:2`, `:3`.

Route `planetary-development-*` to `planetaryDevelopmentAction`. Supply the usual
`api.start`, `api.projectReason`, `api.authorityReason`, plus
`api.planetaryDevelopmentNativeReady = true` **only after** native kind validation,
work, lifecycle and material readers are installed. All work remains in
`s.projects`. The ordinary native attention/energy allocator is the only source
of progress. No additional module tick or wall-clock progression is needed.

Actions and quotes:

- `planetary-development-adapt`: `{id,siteId}`. Pays full new local cost while
  retaining the reserve floor. One arrangement per axis/site. Rebuilding stops
  the old advantage while ordinary work runs; its paid capital remains until
  completion. Completion retires the old cost once as lost material.
- `planetary-development-undertake`: `{id,siteId,contributors:[{family,id}]}`.
  Uses the next stage and exact native references. Later stages preserve every
  earlier contribution. No constituent asset or civic treasury is charged twice.
- `planetary-development-retire`: `{id}`. Explicitly decommissions installed new
  tissue without refund. An undertaking retirement retires all dependent stages.
  Cancel its unfinished native work first. Original independent assets,
  passengers, titles, promises and contracts remain untouched.

`planetaryDevelopmentQuote` is read-only and re-evaluated by each command. It
requires an exact native support preview. Supply
`api.planetaryDevelopmentImpact(s, proposal)` returning
`{before:{maintenanceFactor,service},after:{maintenanceFactor,service},reason?}`.
Both fields must be finite fractions. `serviceRequired:false` is allowed only
when actual native obligation demand is zero. Any worsened support blocks the
change. Use `planetaryDevelopmentCandidate(s,proposal)` for a pure hypothetical
state in this explicit preview. Never forecast from an effects helper.

The preview is repeated at completion. Call
`planetaryDevelopmentProjectReason(s,p,api)` before work and before completion;
call `planetaryDevelopmentComplete` before accepting/removing completed work.
Requeue the same funded project on `!ok`; do not drop its capital or refund it.
Completion returns null for unrelated native work. It never advances work,
removes the project, debits biomass or adds a discovery itself.

Before the native cancel/loss owner removes unfinished work, call
`planetaryDevelopmentCancel(s,p,lost)`. The native owner alone refunds or loses
its unspent work. On loss of a site call `planetaryDevelopmentLoseSite`; it
idempotently loses this module's **installed** capital only. Native projects
still belong to their original loss owner.

`planetaryDevelopmentHeldMaterial` contains only installed paid tissue. Include
it once in native physical capital. Building costs are already in `s.projects`;
never count them twice. Suspended contributions do not make installed capital
vanish. Explicit retirement/destruction records its loss once.

## Actual capabilities and continuing constraints

Apply `planetaryDevelopmentEffects(s,site)` once at each corresponding native
consumer. These values do not add a second production stream:

- `gatherMultiplier`: rooted existing gathering capacity, before source debit.
- `organMaintenanceMultiplier`: awake organ maintenance only, excluding core,
  residents, independent agreements, fleet and other required service overhead.
- `defenseMultiplier`: actual local player anatomy defense.
- `projectMultiplier`: organ and creature construction only; no faster research,
  civic work, pledges, population movement or this module's own staged work.
- `transportMultiplier`: existing native freight capacity. No new route, free
  freight, vessel, attention or transit rights are created.
- `serviceDemandMultiplier`: existing organism-provided civic-service **energy**
  demand. Never modify food, water, habitation capacity, consent or population.
- `relocationMultiplier`: native paid pack/unpack work, not voyage payment/time.
- `regenMultiplier`: original native renewable recovery, still capped by habitat,
  productive capital, permanent loss and finite source capacity.
- `maintenance`: added upkeep for installed new tissue at its actual payer site.

Missing awake anatomy, consent, original owner, provision or operating source
removes benefits immediately. Existing tissue still needs maintenance. For an
undertaking only its highest currently viable stage supplies its multiplier;
a lower maintained stage remains useful when later contributors fail. The
three stages never multiply one another's reward.

First-stage capabilities are actual bounded effects: ocean freight +10%,
recovery regeneration +10%, tribute defense +10%, departure service-energy demand
-5%, planetary-body awake organ maintenance -5%. Later stages enlarge these
particular effects at higher paid cost and stricter real-source requirements.
Only purpose-relevant named locations receive effects. An unrelated asset cannot
be added merely to spread a stage's bonus to arbitrary geography.

Apply `planetaryDevelopmentHarvestFactor` as an additional native extraction
ceiling. Protective recovery/ocean/tribute commitments persist when benefits are
suspended, until explicitly withdrawn. Add `planetaryDevelopmentDecisionReason`
to the existing global safeguards and recheck delayed destructive completion.
It protects named recovery tracts from conflicting destructive commands, but
never prohibits protected evacuation or another owner's withdrawal.

Human trust, history, forced outcomes and original story promises are never
modified here. `api.planetaryDevelopmentGuard` may forward the original human,
story and civic command guards; their existing engine-level guards remain
mandatory. Withdrawal of this coordination does not withdraw their contracts.

## Durable native contributors and geographic scope

Families: `regional`, `service`, `body`, `joint`, `domain`, `charter`, `vessel`,
`departure`. `planetaryDevelopmentSource` resolves exact IDs read-only. A civic
joint and its underlying native asset share a canonical key and cannot be
counted twice. Original owner IDs, paid capital, sites, native domain area and
quantitative source proof are captured. No majority can spend a dissenting
owner's reserve or silently replace a contributor.

Native regional projects, service records, civic joint rows, domain jobs,
vessel identities and registered body work receipts must remain retained while
referenced. Installed body layouts may disappear on actual retirement: their
completed native `lifeBody.jobs` entry is the durable historical receipt. Do
not prune registered native sources; missing retained records fail strict save
validation instead of manufacturing replacement contributions. Transient human
plan history is not used anywhere.

A transferred/withdrawn/unsupplied source retains its original historical
contribution, while current benefits suspend. Scoped output reports separate
named atlas management footprints from actual native remainder-tract km².
Country labels do not imply control of countries, and the planetary-body title
does not claim whole-Earth coverage. Native domain gateways are checked against
the actual authored atlas.

## Prospective real departures

Immediately after the native fleet owner records a successful `departed` event,
call `planetaryDevelopmentRecordDeparture(s,vesselId,event.id)`. It requires that
exact current event, paid zero-progress voyage, real source/destination, player
ownership/command and voluntary manifest whose distinct cohort counts sum to
the actual passengers aboard. A selected destination, empty hull, coerced
manifest, replayed event or arbitrary summary count cannot create a receipt.

After the exact native `arrived` event call
`planetaryDevelopmentRecordArrival(s,vesselId,event.id)`. It cannot create landing
or change census. Third-stage migration additionally requires each exact cohort
actually landed at its named destination. Each cohort counts once even if more
than one historical voyage transported it. Every contributing departure needs
maintained native support at its original home and reception site; people left
behind keep their original obligations.

Departure and arrival receipts remain valid history after fleet event compaction.
They preserve original voluntary census and civic identities without resurrecting
people, granting current consent, or treating a changed/lost cohort as currently
supported. Missing passengers or lost hulls suspend the current network benefit.

## Presentation and verification

`planetaryDevelopmentView` exposes pure discovery plans, choices, source lists,
installed/native work receipts, exact blockers, scope, departures and material.
Its adaptation quotes intentionally omit the impact hook and expose
`previewRequired:true`; select an explicit choice for an exact forecast. Normal
renders never dispatch commands or recursively forecast every option.

29 focused module tests passed at handoff, including all ten adaptations, all
five first-stage effects, full three-stage ocean progression, native payment and
replacement accounting, source withdrawal, supplied protection, exact departure
and history compaction, strict restores and non-mutating previews. These prepared
fixtures are foundation tests, not an earned campaign, integrated engine/save
acceptance, browser exercise, balance conclusion or publication claim. Shared
engine/UI hooks and release verification remain the integrator's responsibility.
