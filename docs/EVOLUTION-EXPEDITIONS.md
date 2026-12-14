# Persistent expeditions: integration contract

This is one persistent state machine, with four bounded authored routes. Each
route has a chosen actual player force group, one paid kit, optional independently
consenting remote daughter witness, paid preparation, three linked encounters,
and a real powered return. It is not a set of instantaneous reward buttons.

## Modules and lifecycle

- State: `s.evolutionExpeditions`.
- `createEvolutionExpeditions(s)` creates empty version-1 history.
- `restoreEvolutionExpeditions(raw, s, legacy)` validates native receipts. Restore
  after forces, governance, lifeWorld and experienceWorld. Prior schemas use
  `legacy=true` and receive no new evidence, parties, material or actors.
- `evolutionExpeditionsAction(s, action, payload, campaignApi)` handles the
  `life-expedition-` prefix. Use the normal engine command gate and sync after it.
- `evolutionExpeditionsTick(s, forecast, dt, campaignApi)` belongs after ordinary
  force maintenance. It never simulates progress without allocated work rates.
- `evolutionExpeditionsView(s, campaignApi, forecast)` is pure. Attach as
  `view.evolutionExpeditions`.
- `evolutionExpeditionsPanel(s, view, helpers)` is the existing HTML life-panel
  pattern. Put it in Life/World; it returns an empty string until an earned route
  or existing record exists. It uses ordinary `data-life-payload` buttons.
- `evolutionExpeditionsHistory(s)` contributes factual ending callbacks.

## Exact shared attention and energy allocation

`evolutionExpeditionsWork(s)` returns current work with `id`, `siteId`, `name`,
`energy`, `attention`, `progress`, `duration`, and `startedAt`. It includes paid
preparation, encounter legs, and physical returns. Waiting at an encounter holds
the actual party reservation but uses no project-work attention or energy; normal
force maintenance still applies.

Register these jobs alongside the existing experience-world work in all three
places: `usedAttention`, forecast attention allocation, and per-site `runJobs`.
Use `evolutionExpeditionsProjectReason(s, job, campaignApi)` for its reason.
Return rates as `forecast.evolutionExpeditionsRates[job.id] = { rate, reason }`.
Missing rates mean zero progress, never an independent free-work fallback.
Include work in project waits / milestone tracking where other Life jobs appear.

The work's payer is its named site. Entry, kit and pack are debited up front.
Chosen legs spend only that finite pack. Returns use up to ten remaining supplies
and 35 seconds of allocated work. No remote reserve can silently fund it.

## Exact physical force reservation hook

No new force-reservation kind is needed. Every live expedition uses the existing
`exploration` kind, a one-element `groupIds` array, and the exact launch source.
It remains reserved through encounters and return, not merely preparation.

Add this expected row to `validateForceReservationLinks(s)` before its count
check, for every record whose status is one of `preparing`, `encounter`,
`working`, `returning`:

```js
for (const r of s.evolutionExpeditions?.records || []) {
  if (!['preparing', 'encounter', 'working', 'returning'].includes(r.status)) continue;
  expected.push({
    id: r.reservationId, kind: 'exploration', jobId: r.id,
    siteId: r.siteId, sourceId: r.siteId,
    controllerId: 'player', actorId: 'player',
    groupIds: [r.groupId], initialCapital: r.initialCapital,
  });
}
```

Existing force rules already prevent moving, supplying, refitting, embarking,
project-assigning or reusing the reserved group. The expedition doesn't fabricate
an actor or interstellar vessel: routes are interiors of their exact region. The
orbital route uses the existing Equatorial Ascension tether within that gateway.
Explicit casualty choices remove capital from the actual selected force group,
maintain proportional adaptation investment, record losses, and update creature
counts. Losing the last body ends the expedition without a return payout.

## Daughter consent and site transition hooks

The optional daughter is a *remote witness*, never a duplicated traveling body.
She must be a living existing mind with an actual nerve-bearing holding, an active
transit compact, a connected route, at least 60 loyalty, at most 35 grievance, and
no paid project or other reserved undertaking. Her own holding immediately
receives 24 real biomass from the launching source. She keeps that compensation
if she later withdraws; loss of consent starts a physical retreat.

- Include `evolutionExpeditionsMindBusy(s, id)` in the shared
  `campaignApi.daughterPlansMindBusy` aggregator, preventing autonomous daughter
  projects while she witnesses.
- Gate competing starts and authority changes for this mind: daughter recall,
  independence, new daughter plans, federation/peer-aid/voyage or fleet commitments,
  and new descendant-society projects. Avoid checking this busy guard for the
  expedition's own continuing work, for which its internal consent check applies.
- `evolutionExpeditionsSiteBusy(s, id)` is true for the actual support and witness
  holding while live. Include it in voluntary pack-up/relocation/withdrawal rules
  that already check paid commitments; compulsory site losses remain possible.
- `evolutionExpeditionsLostSite(s, id)` can be called in the engine's actual site
  loss path, before other systems remove the root. A support loss settles the pack
  as lost; a witness-site loss begins retreat. Tick has matching safety checks.

## Finite matter and consequences

`evolutionExpeditionsHeldMaterial(s)` is pack supplies plus physical recovered
cargo on live expeditions. It is material already debited from the source, not
spendable biomass or an additional income rate. Include in any global held-cargo
accounting display, but do not add it to spendable site reserves.

The optional recovery choices use ordinary deliberate-consumption restrictions:
alien digestion and mineral metabolism, consume policy, no actual inhabitants or
civic industry, real land permission, no conflicting stripping job, and existing
protected-stock floors. Each route can be attempted only once. Actual feedstock
is debited at completion; its 80% yield is carried in the expedition, recorded in
`mobility.stripped` and in gathered totals. It is certified into the existing
harvest provenance ledger only when physically delivered to the original source.
Loss of the source or last body loses that cargo. No empty room licenses consuming
an inhabited orbital gateway. No narrative creates a dormant mind, resident,
organ, technology, harvest deposit or independent reserve.

The non-consuming routes return concrete authored evidence and a lead into the
existing paid `life-world-research` command. Existing discoveries, their normal
costs, cognition/source checks and paid anatomy remain authoritative. Preparation
kits, prior encounter flags, actual body form and consenting witness all change
usable routes. Healing choices spend real pack supplies on the same actual body.

## Prepared browser acceptance

`scripts/helpers/evolution-expeditions-fixture.mjs` exports
`prepareEvolutionExpeditionsFixture({ routeId, witness, native, bodies })`.
Default route is `abandoned_nursery`, two actual Farwalkers and no witness.
`native` defaults to true and checks a full integrated native-schema round trip.
This is explicitly **prepared scenario setup, not earned campaign evidence**.
The staged anatomy/material and chapter progression are labeled as such; prerequisite
research and surveys use their actual paid subsystem actions and persistent receipts.

Suggested browser flow: import its default save, open Life/World, expand the
expedition setup, choose a visible body/kit button, unpause or wait through shared
work, choose the first encounter, export/reload mid-leg, retreat, and verify one
physical return and one supply refund. A second scenario with `witness:true`
checks the actual named daughter's compensation and remote presence. The default
witness nursery scenario has the real marsh–hollow edge, not a fabricated route.

## Verification

`node --test tests/evolution-expeditions.test.js` is the focused subsystem suite.
It covers all four full routes, gates, actual bodies/kit choices, consent,
compensation, shared allocation, interrupted and immediate retreats, body fatalities,
adaptations, finite salvage and provenance, civilian/industry restrictions,
source loss, ordinary paid research dispatch, strict native tamper rejection,
pure views, escaping, and hiding later encounters.
