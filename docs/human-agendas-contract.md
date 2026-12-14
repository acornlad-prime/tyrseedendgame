# Human evidence, safeguards and funded agendas

Foundation API owned by `human-agendas.js`; native population, institutions, forces, ecology, industry and treasuries remain authoritative. This module owns prospective witness records, bounded human plans, and explicit local safeguards. It never creates people, formations, or a second currency.

## Engine contract

- `createHumanAgendas(s)` creates `s.humanAgendas` and captures native receipt cursors. Existing events, agreements and reputation are not rewritten or invented.
- `restoreHumanAgendas(raw, s)` runs after lifeAccount, incorporation, Minds, institutions, forces and campaign state. Missing state starts prospective recording at the restored elapsed time.
- `observeHumanAgendas(s, api)` runs after successful source actions and after source ticks. It reads only newly appended native receipts/decisions and resolves actual local civilian or adjacent exposed observers. Known map coordinates alone are not witnesses. Call after—not during—the source transaction.
- `humanAgendasTick(s, forecast, dt, api)` observes, then advances funded work and contract inspections once per actual elapsed interval. Run after native source systems and before force AI selection when practical.
- `humanAgendasAction(s, action, payload, api)` handles `life-human-contract-open`, `life-human-contract-close`, `life-human-contract-cooperate`, `life-human-contract-support`, and `life-human-plan-start`.
- `humanAgendaDecisionReason(s, action, payload)` must be checked before player destructive/coercive commands, including native commitment routes. Explicitly closing the safeguard permits future actions, but ends cooperation and retains the broken promise. Never put this gate on pre-existing governance agreements.
- `humanAgendaAccess(s, actorId, siteId, purpose='local-works')` grants only the named site/purpose after an explicit earned cooperation decision. Native sovereignty, daughter authority, occupation, construction-space and other safety checks still apply. Add this narrow permission alongside existing native access, not in place of it.
- `humanAgendaStrategy(s, actorId)` supplies a paid, known-target defensive/reclaiming request to existing force AI. Native group recruitment, operation validation, supply and losses remain authoritative; there is no direct military mutation.
- `humanAgendaReputation(s,actorId,siteId?)`, `humanAgendaInformation(s,actorId,siteId?)`, `humanAgendasView(s,api)` expose distinct trust, fear, dependence/compliance and attributable proof. Trust is a derived contract record, never a transferable balance.

## Native callbacks

`api.institutionResidentProject(s,actorId,kind,siteId,api)` starts a native independently financed institution and returns `{ok,projectId,message}`. `api.transferPopulation(s,sourceId,targetId,count)` performs the existing exact civic census transfer. `api.authorityReason(s,site)` retains native player authority. `api.livingPlanetEvidence(s,siteId,{actorId})` may add observed shortage/dependence, never remote knowledge. `api.note` is optional.

## Material design

Each actor finances plans from `campaign.factions[actorId].biomass` and increments the same bank's `spent`. Plan preparation needs functioning unoccupied civic industry at a known nearby source. Independent alternatives pay the native project's full cost in addition to preparatory work. Evacuations transfer existing unreserved people along reciprocal safe local routes. Protective/reclaiming plans wait for native paid forces and never spawn them. One active plan per actor and strict global history limits bound work.

A local safeguard requires surviving independent civic government, language, an actually paid maintained civic institution, a real nearby player funding body, and funds for an initial independent inspection. It promises no civilian feeding, forced custody, destructive conversion or destructive extraction at this named place. Those limits are enforceable command guards. The public right to refuse is not inferred from fear, dependence, a treaty toggle or gifts.

A contract earns proof only while the institution is maintained, actual local inspection remains possible, no coercive custody/occupation remains, and civic inspection upkeep is paid. New observed atrocities breach promises. Historical witnessed atrocities require substantially more verified restraint; they remain visible permanently. A finite recovery path exists through ending coercion, real safeguards and sustained inspections. Cooperation grants scoped local works access; a further explicit request can transfer a bounded support allocation from the same real civic treasury into the named player body. Payments alone never earn trust.

## Migration and ownership

Source cursors prevent retrospective witness logs, including events sharing a migration timestamp. Existing access agreements retain their original effect. Unknown old deeds stay unknown; existing native coercive custody still blocks new voluntary safeguards without fabricating a past witness. Strict restore validates bounded shapes, real source references, proof duration, funding totals and linked results. Native record pruning may remove ended project/operation details; active links must remain present.

## Severe-history interpretation and durable source streams

The ordinary verification period is 240–360 seconds by actor. Witnessed deaths add 600 seconds and coercive living custody adds 300, but these are minimum operating evidence requirements, never a redemption clock. Proof after harm additionally requires:

1. Every known surviving coerced person is actually free under independent civic authority. A release flag while the person remains under occupation is insufficient.
2. A currently safe reciprocal neighboring route reaches another independent civic home.
3. A new independently financed civic safeguard has received at least 60 seconds of real maintained native uptime after the harm, or an actual paid native/human-plan evacuation has delivered residents after the harm. Old assets, gifts and a treasury balance alone do not count.
4. The maintained named institution and enforceable prohibition on further destructive extraction, civilian feeding and coercion continue to hold.

After witnessed death, derived trust is capped at 35/100 and cooperation is explicitly a **limited pragmatic agreement**. After coercion it is capped at 60/100 and is **cautious local cooperation**. Fear, actual loss counts and source testimony persist. A material new arrangement can unlock paid local civic works without asserting that people have forgiven consumption. `humanAgendaRestitutionEvidence` supplies the source-backed next step. Every paid proof interval retains its restitution reference and exit, so save validation cannot manufacture those qualitative safeguards from a timer.

`humanAgendaReputation.dependence` is null until actual actor-visible Living Planet measurements exist. Its coverage is explicitly prospective observed evidence only.

Domain casualty streams and growing ecological reports use one witness series per actor/native source. Source cursor gaps without an actual observer are excluded from the witnessed count. The series keeps first/latest cursors and observation dates; new increments can breach a later promise without expanding the record every quarter-second. Terminal outcomes are observed even if the life ends. The boundedness tests cover 6,000 casualty increments and 1,000 updated ecological reports.

The exact dangerous aliases include `mobility-strip`, `life-planet-policy` with `strip`, occupied-community `life-hunger-swarm-assimilate`, `life-hunger-swarm-breach`, and the `city_crisis` consume/claim choice (always targeting metropolis, regardless of funding source). Existing in-flight destructive source jobs prevent opening a conflicting safeguard. Completed source work does not create a permanent gateway softlock.

## Dated story support adapter

Inject `api.livingEarthStoryCommitmentSources(s)` into observation, creation and restoration. The new signatures are `createHumanAgendas(s, api={})` and `restoreHumanAgendas(raw, s, api={})`; restore Story before Human. This avoids a Human/Story import cycle. Story owns its native decisions and the 120-second support review. Its immutable concluded rows contain `id, sceneId, siteId, nativeFamily, nativeId, status, createdAt, occurredAt, reviewAt, baselinePaid, requiredPaid, paidObserved, reason, casualtyRefs`. Human cross-checks the actual promise, decision receipt, native target and paid upkeep. Acceptance and reserve targets are not paid fulfillment.

`cursors.story` is either null until the selector is available, or `{startedAt, seen:[{id,status,at,observedAt}]}` with at most128 source IDs. A null `observedAt` marks an existing migration baseline, not a witness. Old saves and late callback initialization baseline concluded sources without inventing retrospective knowledge. Every newly scanned terminal source is consumed once even if nobody could observe it, so gaining contact later does not reveal unseen old outcomes. Source observation still needs each actor's actual local civilians or exposed neighboring civic institution; map knowledge is insufficient, and a veil blocks adjacent outsiders.

Evidence uses source system `story-commitment` and the exact story ID/status. Its kind is `support-kept`, `support-broken`, or `support-withdrawn`; `people` remains zero and `amount` is exact additional native upkeep. The original dated source retains the target and shortfall. Casualty references are not duplicated: the native life-account observer remains responsible for actual deaths. Information selectors expose the testimony and the three separately named commitment counts.

Paid fulfillment adds evidence but no trust points, inspection credit, restitution, access or money. It cannot replace freedom, independent services, a safe exit, or severe-history restrictions. A locally witnessed breach/withdrawal ends only that actor's new Human safeguard at the named site. Other sites and old native treaties are unchanged. Reaching cooperation again requires an explicit new safeguard and fresh real paid inspections; the earlier broken undertaking stays visible. Broken support alone is not an atrocity or a military-plan trigger.

## Ongoing plan history without a lifetime stop

`plans` retains recent detail (normally256 records), all active plans, every evacuation named by contract restitution proof, and the latest completed evacuation per actor/source for future substantive restitution. Unreferenced terminal detail is compacted into `planArchive`: one row per durable harmful evidence ID, with exact `{evidenceId,outcomes:{planKind:'completed'|'interrupted'},movedPopulation}`. The archive has at most the existing4096 evidence rows and at most five known funded kinds per row. It creates no source evidence or funds. The256 detail window no longer prevents new autonomous or explicit plans.

An archived threat/kind remains spent and cannot fund the same plan twice. `humanAgendaPlanTotals(s,actorId?,siteId?)`, also exposed as `planHistory` by information/view selectors, derives exact funded, spent, completed, interrupted, movedPopulation and archived totals across both stores. Native actor spending is checked against retained and archived costs on restore; known outcome kinds, exact evidence references, duplicate plans, population bounds, serial accounting and retained restitution links are validated. Existing saves gain an empty archive. The bounded synthetic tests run300 paid plans, preserve260+ plan evacuations and referenced historical proof, and reject archive tampering without a full campaign run.
