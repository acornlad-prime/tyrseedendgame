# v0.28 body, regional disagreement and ecological aftermath

## Integration

Exports from `src/coexistence-body.js`:

- `createCoexistenceBody(s)` creates version 1 observational state at the present clock. It has no inherited care, form, repair, consent, material or population.
- `restoreCoexistenceBody(raw,s)` strictly validates the current schema and referenced native receipts. Legacy migration must call create explicitly. Missing current-schema state is an error.
- `coexistenceBodyAction(s,action,p,api)` handles only `life-coexistence-body-` actions; other actions return null. Commands reject ended worlds, disconnected targets, foreign command and unexpected payload fields.
- `coexistenceBodyTick(s,f,dt,api)` observes fulfilled native work after body, regional-development, environmental-service, swarm, biosphere and Living Planet ticks. Duplicate elapsed intervals do nothing. Observation gaps are rebased, not replayed.
- `coexistenceBodyView(s,api)` is a pure `{visible,sites,history}` projection. Only `api.nativeTargetVisible(s,id)===true` sites/history are disclosed. All rows have `current:true`; unavailable locations are omitted. Controls are generated only for the selected site.
- `coexistenceBodyEffects(s,site,api)` returns neutral defaults for `gatherMultiplier`, `projectMultiplier`, `relocationMultiplier`, `maintenance`, `supply`, `defense`, `transport`. Merge once with native body effects: multiply multiplier fields, add additive fields. Do not invoke a forecast from this function. Established local effects continue without a current observer.
- `coexistenceBodyGuard(s,action,p,api)` returns a blocking reason or an empty string. It neither mutates nor calls forecasts. Feed this into action checks and native destructive work reasons.

Required API: `command`, `nativeTargetVisible`; `forecast` when rebuilding a body with residents or continuing service promises. Existing native quote dependencies (`authorityReason`, `projectReason`, attention/space helpers and other native-owner callbacks) are passed through. `coexistenceBodyEffectsConnected:true` and `coexistenceBodyGuards:true` acknowledge real integration before granting coordination choices.

The module owns only `s.coexistenceBody`. Every biomass debit, civic contribution, source reservation, refund, construction timer, support payment, ecological repair and conversion is executed by its existing native owner. Composite restoration packages run against a detached candidate; a refused component commits nothing. Their exact native receipts are saved as references. No second biomass, ecological or population ledger exists.

## Body commitments

The four forms reuse paid native layouts and awake physical prerequisites:

| Form | Native paid layout | Additional eligibility |
| --- | --- | --- |
| Dispersed marine | exchange-mesh | Coastal/marine habitat and maintained swimming passage; native healthy neighboring heart and two-way transit |
| Rooted continental | deep-roots | Terrestrial catchment |
| Mobile consuming | folded-caravan | An awake feeder/reef/extractor/refinery beside the native mobile nursery and transport support |
| Inhabited landscape | living-sanctuary | Native actual-resident and heart/support checks |

Native layout benefits, costs and weaknesses are applied only by `lifeBodyEffects`. The new commitment layer does **not** add duplicate finished-form multipliers or capital. It adds gameplay beyond the earlier convenience body plans:

1. New reconstruction and dismantling expose the local body for the entire unfinished native job: gathering ×0.5, ordinary construction ×0.65, defense −3. A pause, power shortage or lost attention prolongs this exposure.
2. Crossing between named forms requires paid dismantling followed by separately paid construction, including crossing different native tendency slots. There is no instant shape toggle.
3. Resident and active/breached service dependents require before/after native forecasts. If either local maintenance coverage or service coverage would worsen, the atomic start is refused. Replacement supply, resolution of the promise or real resettlement is needed first. Native resident/dependency bypass charges remain part of construction.
4. Successful dismantling records a persistent former-form trace referencing both native construction and removal receipts. Returning to a former form costs new construction.
5. Cancellation routes through the native unworked-share refund. It cannot refund completed work, transplant capital or erase earlier traces.

Actions: `specialize {siteId,id,confirm:true}`, `dismantle {siteId,confirm:true}`, `cancel-form {siteId,confirm:true}`. These expose confirmation strings with temporary weakness and refund consequences. Form choice never creates organs, residents or a route.

## Regional self-disagreement

An awake regional cortex/deep cortex/relay can form a local priority from the last 300 observed seconds:

- Care: at least 15 seconds of actual paid habitat/environmental service around a current local population. Multiple simultaneous services cannot count more than one care-second per elapsed second.
- Predation: at least 20 material units actually withdrawn beyond fulfilled local regeneration, or destructively consumed through existing stripping, dominion, swarm or civilian-feeding receipts. Pending within-day regeneration is included to avoid falsely classifying normal renewal as predation.
- Both: mixed local habits.

Samples are bounded ten-second buckets; these are evidence, never spendable stock. Old saves, skipped intervals, secret sites and elapsed time alone do not manufacture evidence. A caring branch and a hungry branch, or one mixed branch, produce unresolved friction: construction ×0.8 and freight −1.

`coordinate {siteId,mode}` offers:

- `autonomy`: a protective branch gathers ×0.55, constructs ×0.8, gains one freight and costs 0.4 energy/s; a hungry branch gathers ×1.1, loses one defense and costs 0.4 energy/s.
- `negotiate`: care must already be demonstrated here. Discussion gathers ×0.65, constructs ×0.6 and costs one energy/s. It completes after 60 **additional** fulfilled care-seconds with full local maintenance and service, yielding an accord: gathering ×0.8, construction ×0.95, freight +1, maintenance +0.3. Time while unfunded does not qualify.
- `force`, requiring `confirm:true`: suppresses this internal limit, costs three energy/s and slows construction 30%. It does not remove any civic guard or create resident assent.

Care/mixed autonomy, negotiation and accord refuse destructive native commands at that site. Global consumption is checked against **all** protected sites irrespective of selected site. Entering restraint refuses active consume/strip policy and existing destructive escrow; the player must change the policy or cancel that work first.

Guard action mapping: `mobility-strip`, `dominion-consume`, `life-hunger-swarm-{convert,harvest,assimilate,breach}`, `life-hunger-marine-{convert,harvest}`, `life-incorporation-feed`, `life-hunger-domain-start` in harvest/convert mode, `life-planet-policy` with strip, and global `policy-feed` with consume. Native ongoing owners should use equivalent mappings. This internal control never supersedes local institutions, independent minds or other native protections.

## Ecological aftermath

These are mid-campaign damaged-site decisions, not extra work after an ending. `restore {siteId,id}` builds one atomically funded native package:

- `old-habitat`: regional reconstruction (180 local +80 civic biomass, 150 work seconds), habitat care (30 local when not already enabled), and refuge harvest policy. Repair improves the existing regional ecological/infrastructure account; continuing care and source-reserve limits use Living Planet. The outcome requires 30 fulfilled care-seconds **after** observed repair completion.
- `climate-resilient`: the same joint reconstruction plus water-treatment tissue (110 local, 80 work seconds) and balanced harvest policy. Water support is the existing +0.15 service benefit with ongoing power/material needs. Requires 30 supplied water-service seconds after both constructions finish.
- `alien-productive`, requiring `confirm:true`: the existing finite swarm conversion job, with existing strategy, foothold, anatomy, authority, protections and source checks. This control refuses a site containing population or industry. Existing conversion reserves source material once, processes it over time and records irreversible habitat replacement. Thirty maintained terrain seconds after conversion establish the outcome.

None revives extinct diversity or erases permanent losses. Discovered ecological damage does not confer civic permission or a treasury. Missing civic partners, absent source matter, missing marine anatomy, incompatible protections and exhausted ecological space remain meaningful blockers.

`cancel-restoration {siteId,confirm:true}` ends its exact active native projects and returns only their ordinary unworked shares. Completed alien terrain cannot be unconverted. Habitat-care and harvest policies remain separate and are explicitly described as continuing. `care {siteId}` directly funds the existing native habitat-care owner.

## UI and history

Site rows: `{id,siteId,siteName,current,summary,description,descriptions,jobs,metrics,actions}`. Jobs expose only name/status/reason/progress/duration and their stable reference. Actions carry `{action,payload,label,ok,reason,cost,duration,confirmation}`, with optional `civicCost` in biomass kg. The UI must add `confirm:true` only after the confirmation flow. Read-only views do not start quotes by executing native commands.

History is bounded to 120 rows `{id,siteId,at,kind,subjectId,text}`. Kinds include form-started/completed/lost, coordination/accord and restoration-started/completed/interrupted. Completed restoration scenes follow fulfilled work and service; they are not rewards for clicking a policy.

## Focused verification

`timeout 45s node --test tests/coexistence-body.test.js`

Tests use declared prepared anatomy and call the existing native command/tick owners. They cover material conservation, paid elapsed reconstruction, transition weakness, formerly paid forms, dependency protection, cancellation/replay, all four forms, care/predation provenance, global/local guards, persistent forced-unity cost, negotiation service requirements, atomic restoration failure, distinct water/refuge effects, finite alien conversion and irreversible aftermath, visibility, no ended mutation, strict receipt/schema rejection, duplicate ticks and observation gaps. This focused module verification is not a full campaign or browser acceptance claim.
