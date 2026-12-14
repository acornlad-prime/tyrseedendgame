# v0.29 freight and industrial customers

## Implemented domain checkpoint

Owned source: `contested-freight.js`, content, focused tests and fixture. Shared native hooks belong to the integration owner. The domain is implemented, module-exercised, integrated through public engine actions, and exercised on genuine cooperative and Dominion continuations. Browser and release acceptance remain separate. Earlier checkpoint counts below record the sequence of verification; the latest focused module result is 22/22.

Exports: create/restore, Action/ActionQuote, Forecast, Tick, View, Effects and ServiceDemand, all prefixed `contestedFreight` (create/restore use `ContestedFreight`). Public actions use `contested-freight-` exclusively. State is prospective `s.contestedFreight`, internal version 2; missing legacy state creates no contracts, output or resources. Version-1 migration adds only an empty grant-receipt list.

## Native bridge

- `contestedFreightForecast(s,budgets,edgeCapacity,siteRates,dt,api)` runs after native reserve filling, evacuation/strategic movements, federation freight and Living Planet freight, before discretionary body exports. Its only mutation is reservation of the caller's shared edge-capacity map.
- Return is `{at,dt,moves,biomassReserved}`. Each move is `{id,fromId,toId,kind,path,amount,funded,toll,wanted,reason}`. `biomassReserved[siteId]` is a per-second rate removed from ordinary export spendable stock. The result is `f.contestedFreight`.
- `contestedFreightTick` runs immediately after native Living Planet tick. It consumes that one forecast only once, clamps to then-current native stores/banks/protected reserves and records only actual moved material. Intervening native costs can leave unused reserved transport, never overdraft material.
- `contestedFreightServiceDemand` adds the actual workshop energy requirement exactly once to the native service obligation. `contestedFreightEffects(...).industryMultiplier` multiplies existing native industrial output once in combined institution effects. Effects never mint independent industrial revenue.
- API flags: `contestedFreightConnected:true`, `contestedFreightEffectsConnected:true`. API needs native authority/current-report checks, native route, native `industryAt(s,site)` returning `{civic,civicId}`, home, `institutionResidentProject`. Political and strategy callbacks only narrow permission. No helper calls forecast recursively.
- `contestedPoliticsCorridorReason` applies to NEW commercial promises/workshops only. `contestedStrategyAccessReason(s,{actorId:'player',siteId,purpose:'trade'})` narrows commercial paths throughout their lives. None of these gates removes native protected exit/care rights.
- Retain every `markets[].alternativeId` native institutional receipt even after terminal-project pruning. No other external receipt references require pinning.

## Material and operational loops

Persistent provision promises reserve actual source provisions or at most current native civic industrial output paid from that same existing civic bank. Funds become the source's existing `provisionFunded`; source exported and destination imported increment equally. No new cargo inventory, treasury, people or fake reward exists. Existing civic owner claims survive contracts and source turnover holds delivery.

Inspected passage consumes 15% additional reserved transport overhead. Paid passage uses full throughput and transfers 0.08 kg per delivered kilogram from the actual source body to the destination civic bank. Closed passage holds this agreement only. Native reserve filling and evacuations retain priority. Multiple promises share edge budgets, source output and bank budgets. Need-first vs oldest-first changes which customer actually receives scarce supply. Receiving buffer targets stop unnecessary deliveries; ninety continuously short seconds default a promise; paid reopening retains old missed-load evidence.

Recovery moves only existing material from an empty outlying player body without a surviving civic claim. Its reservation reduces native ordinary exports; the tick debits source and credits destination directly. It never turns lost people into cargo. Physical paths are remembered and cannot invent edges. Paid rerouting selects a current valid native route, optionally via a named current place.

Water and materials workshops have actual surviving native industrial customers, paid setup, supplied construction time, paid local upkeep, native service demand and real customer-bank payments. Human-compatible tools yield less extra existing production but preserve an exit. Alien-dependent tools yield more and displace 9% of existing work, which becomes idle on service failure. Paid timed conversion or an actual maintained independent native project resolves that stranded work. Merely selecting an alternative starts real institutional funding and construction; it does not confer completion.

Held/ended/defaulted states and exact totals remain inspectable. Ongoing work never progresses through ending, duplicate timestamps, missing supply or unpaid upkeep. Current-report views expose compact accounts and authored consequences; unreported sites reveal identity and unavailable-report copy only. Views and quotes are pure.

## First checkpoint verification and limits

Focused command: `timeout 60s node --test tests/contested-freight.test.js`.

18 module cases cover native material conservation and Living Planet restore, shared capacity and source-output limits, paid toll transfers, buffer stop rules, stale forecasts/current-bank clamps, default/reopen, current-report hiding and endings, paid workshop construction/maintenance, dependent work and compatible conversion, native independent construction receipts, hostile malformed saves, political/strategy narrowing, empty-body recovery and competing shortage priorities.

Integration remains pending at this checkpoint. The prepared fixture now disables the microbial opening explicitly, gives every installed organ its native cost ledger, marks historical policy provenance as legacy, stays within native cooldown bounds and passes strict native game restore before new actions. The paid detour case now reopens recovery over the existing marsh–reservoir–ridge–quarry route after the marsh–hollow connection is severed. Native ordinary-export contention and integrated action/save roundtrips remain for combined-engine tests. No broad historical suite or local browser was run.

Checkpoint follow-up: the shortage-priority case now uses opposing real Delhi–farm-district deliveries over the same scarce existing connection. It does not invent marine passage or a new settlement. All 18 focused cases pass.

Further edge proof: foreign-source account actions are atomic denials; authority turnover holds the promised customer; a disrupted independently funded substitute can be funded again and records the new exact receipt. Mixed recovery/provision target capacity is kept distinct, and simultaneous older promises use numeric record order.

## Integrated seam and sustainable offers

The integration owner has exercised public engine `act`/`step` and strict-save roundtrips: actual source civic production funds delivered provisions; the shared freight map is consumed; supplied 40-second workshop construction completes; paid service/fees change native industrial output. Its five targeted seam cases passed before the latest offer tuning. Browser and combined route acceptance remain separate.

Generated/default promises now select a small rate tier from the source's currently unpromised civic output. A farm district producing about 0.065 kg/s offers 0.05 kg/s, rather than an automatically unsustainable 0.5 kg/s promise. The quote returns this exact rate in its payload, shows available output, receiving buffer and protected source reserve, and warns about deliberate higher promises backed by prepaid stores. Supported rates are 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5 and 1 kg/s. A 100-second supplied fixture at native-scale 0.0648 kg/s delivers its promised 5 kg without default. All 19 focused module cases pass.

## Earned-campaign recovery: civic treasury starvation

The genuine cooperative continuation exposed the difference between nominal industrial output and spendable customer funds: the Cities treasury held about 0.08 kg while older commitments consumed its income. A workshop was built but could not charge a fee above the 160 kg protected floor; an unbacked delivery defaulted with no receipt. Prepared rich-bank fixtures did not exercise this condition.

`contested-freight-grant {siteId,amount}` now explicitly transfers 1–1,000 kg of the selected body's surplus to that place's current surviving civic owner. Suggested grants are bounded at 500 kg and aim to restore its protected treasury floor plus 300 kg of working capital. The council keeps the money and may fund other obligations; the action does not buy consent or erase defaults. It follows the native diplomatic-gift convention: body biomass decreases and player spent increases; the same existing faction biomass and earned increase. Total physical material is conserved. Native construction, upkeep, emergency floors and delivery costs are unchanged.

Workshop/delivery quotes show the current civic balance and protected floor before setup is paid. The low-fund view offers a grant first and states the consequence plainly. Held/defaulted route impacts identify only currently observed receiving stores, remaining buffer, missed loads and active relief/escort plans tied to the exact freight receipt; links go directly to freight and theater-plan sections.

Internal state version 2 adds bounded exact grant receipts. Strict version-1 migration adds an empty grants array and changes no money/history. Restore verifies transfer arithmetic, source minimum reserve, known civic/site references, times, duplicate IDs and aggregate grant amounts against both native player spending and faction earnings. The 22 focused tests include zero-bank recovery, conserved transfer, retained default/missed-load evidence, paid reopening, active customer payments, malformed grants, neutral migration and current-report-only cross-system impacts. Genuine continuing-engine acceptance is delegated to integration/root against the unmodified earned saves.

Genuine Dominion follow-through: the first 450 kg grant funded two existing 120 kg water/service programs, three 18 kg investigations and 24 kg alternative planning, leaving the route held again. An explicit additional 1,000 kg grant then sustained the full 60-second observed interval: 1.5 kg further delivery, active route, no new missed load/default, and a funded civic bank. Old defaults and 5.4125 kg missed remained. The normal UI now offers both its smaller suggested grant and an explicit 1,000 kg larger grant, each fully priced; shared civic use remains visible. No fee waiver or circular subsidy was added.

Genuine cooperative follow-through: the earned continuation paid an explicit 1,000 kg grant and the existing reopening cost, then ran 60 simulated seconds. Freight delivered 3.0 kg and remained active; the workshop supplied 60 seconds of service and collected 3.3 kg in actual customer fees. The Cities treasury retained 585.116 kg. The previous default and 4.5 kg of missed loads remained. The resulting saved game passed strict restore through the current integrated native engine. These observed intervals establish funded recovery on both earned routes; they do not promise indefinite treasury solvency or remove later autonomous civic spending.
