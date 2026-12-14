# The Long Hunger v0.40: predatory campaign depth

## What changed

1. **The opening is a working predator, not a passive resource tap.** Buried feeding webs, living prey sieves, bait crowns and toothed ground have different finite-prey requirements, trace, energy and carrying limits. The same tissue can feed, stalk, haul, defend or conceal itself, never maximize all five at once. Prepared hunts use actual people, custody, travel, failure and investigation. Refits cost real material and recover only half the old anatomy.
2. **The food jump was real and is fixed.** Previously, crossing Act I to Act II disabled the original gut's yield, circulation, source and maintenance limits, silently switching to raw intake. The same earned post-hunt body changed from 0.1713 to 0.7016 kg/s without new organs. It now remains at 0.1713 kg/s across Act I/II/III. A deliberate 120 kg, 40-powered-second integration lets paid regional anatomy feed the same gut from the territory's finite stock. Existing reserves are not deleted.
3. **Raiding, occupied infrastructure and feeding territory have different advantages.** Ten captives cost 8 kg mobile digestion fuel versus a 60 kg center batch, but the mobile organ ties up 180 kg capital and stays exposed; at 100 captives the mobile fuel is 80 kg against that same 60 kg center batch. These comparisons exclude travel, forces, upkeep and losses. Killing or evacuating workers now reduces actual industry and occupied-port benefits. A lone surviving resident no longer runs an entire region's factories.
4. **Continental growth needs corresponding anatomy.** New destructive fronts require 50 kg maintained field tissue per km² instead of 5, plus area-scaled establishing tissue and provisions. The third comparable European stripping expedition fell from 2,219 km² and 288,550 kg returned for a 372 kg dispatch to 29.29 km² and 3,808 kg returned for 433 kg. It took 655 native seconds instead of 1,926: the fix limits runaway reach, not by making the player wait longer. Existing paid fronts retain their historical terms.
5. **Humans change plans based on what they actually learn.** The same funded coastal force evacuates civilians without an observed artery, then funds and launches an actual sever operation when a second-endpoint witness exposes a consequential route. Exposed final bodies can draw a paid strike instead. Observed bridges and downstream supply anatomy matter; hidden or stale intelligence cannot guide the response. Existing budgets, formations, travel and committed targets remain authoritative. Defeated troops do not respawn.
6. **Ordinary devouring victories no longer require every domain at 80%.** A dispersal seed, larger founding colony or enduring terrestrial network needs real maintained reach and retained front anatomy, then paid construction, delivered provisions and two chosen supporting hearts. The seed requires 100 km² and 5 tonnes of operating front tissue; the colony 300 km² and 15 tonnes; the rooted network 1,000 km² and 50 tonnes. Each needs meaningful fronts in two domains, not tiny survey flags. Severed support interrupts maturation, consumes preservation food and loses progress. Larger brood investment changes the material that actually departs. Optional total harvest remains separate; other paths remain playable.
7. **Your body and places retain visible consequences.** The existing body inspector and map show installed anatomy, measured material flow, source depletion, digestion, reserves, scars and remembered places. Logical supply arcs are not claimed as geographic footprint. New controls use progressive disclosures rather than duplicate menus; the premature regional-integration option is hidden until relevant.

## Balance and engagement findings

Early earned saves already had meaningful acquisition time, so opening food rates and basic-organ prices were not blindly nerfed. In a bounded 120-second, no-grant observation of earned opening checkpoints, free source-gradient choices were immediately available, source/gut flow changed visibly during surveys, and several 8 kg infrastructure choices became affordable around 60 seconds in the first-feeder checkpoint. A connected body could afford web/lure/sieve/jaws around 40/50/60/80 seconds. This is a short opening observation, not a whole-campaign pacing claim.

The web and sieve now have real different intake ceilings and maintenance. A pre-existing gut backlog can briefly make their usable output equal after refitting; the UI and balance probe separate captured backlog from sustainable new intake. Higher tiers scale capital, upkeep and capacity together: a tier-six sieve holds 3,810 kg paid anatomy, caps intake at 115.2 kg/s and needs 41.6 energy/s before other body costs. Gut, prey and freight can still be tighter bottlenecks.

Six authored geography/strategy configurations completed 36 native expeditions with finite receipts and nonnegative reserves. These are controlled module-boundary comparisons, not earned campaigns. The late comparison intentionally starts with assigned finite anatomy and supplies, and its geography-only marine stub is disclosed. Separate native tests enforce real passage and force ownership.

## Verification

- 235 directly affected integrated checks passed in one bounded run. Separate finale validation includes 22 focused checks covering paid native construction, provisions, route interruption, exact conservation, seed and colony departure, rooted outcomes and corrupted saves.
- All 52 immutable cached UI inputs restore under schema 35; original fixture bytes remain unchanged. Existing domain jobs migrate with frozen legacy economic terms.
- Reusable prepared final-act network was built with 405 seconds of actual marine passage work after explicitly itemized authored setup. Both endings then completed 180 seconds of paid construction and 240 seconds of native maturation with real routes, power and service, and exact save restoration. No ending progress was granted.
- That prepared late checkpoint continued its old harvest during passage preparation and crossed the old total-harvest threshold. Separate below-80% boundary checks prove the new capability gate does not require global cleanup; do not confuse those two evidence classes.
- Browser/build identity, screenshot review, deployment and final measured timings are recorded in the release appendix after completion.

## Remaining limitations

This is not a fresh, human-paced complete campaign playthrough. The long-run feel of optional total harvest and all alternative-path pacing has not been re-certified. Five pre-existing catalog source files are absent; they were not reconstructed during this focused release. Four historical domain-scaling fixtures stop at outdated marine access before exercising the changed behavior. These are recorded coverage gaps, not clean passes.

## Traceability

- Opening/capacity: `GROWTH-BALANCE-v040.md`, `predatory-growth*.test.js`, local-habitat and community-hunting checks.
- Strategies/geography/reactions: `qa/campaign-strategy-v040/README.md`, native-comparison receipts, campaign-strategy and living-conflict checks.
- Final act: `PREDATORY-FINALE-v040-VALIDATION.md`, reusable `predatory-finale-v040` fixture, paid-start catalog segment.
- Body/history: `CAMPAIGN-BODY-HISTORY-v040.md`, campaign-body-history checks.
- Exact desktop/mobile acceptance: `qa/campaign-browser.json` after release verification.

## Final frozen native evidence

The final cached-network replay completed both endings on an unchanged source fingerprint, c7dd73e16cf451878ceaf247c7eebe9a97bc816ed9ee78914049d3473bd9633b, in 67.8 seconds combined compute. Each ending used 180 native seconds construction and 240 native seconds maturation. The 405-second passage setup was not reconstructed.

Source-stable performance sampling measured a 48-front, nine-operation scenario at 8.33 ms native-tick p95 over 240 samples; full-view p95 was 106.8 ms. A separate eight-sample swarm case included a 105.1 ms cold outlier, versus an 11.7 ms median, so its small-sample p95 missed the 50 ms target. These are cloud CPU measurements, not browser latency, frame rate or a promise about a user's device.

## Browser review and final UI correction

The first candidate passed both bounded desktop/mobile recipes and produced 42 screenshots. Visual review then caught a real presentation defect: a body receiving imported food could display zero local production as zero total net food, alongside an incorrect no-food warning. The final correction separates local production, incoming/outgoing supplies and actual projected reserve change, and explicitly labels rates while paused. This changes projection/copy only, not simulation resource accounting. Fifteen focused growth/native checks passed after that correction; all 52 cached UI imports and the final static build passed again. The final native ending replay above precedes this read-model-only correction and is not represented as a later replay.

The final runtime source SHA-256 is 381c519e88146db6333a3aca6df6ea6619ed595ff0fa0d1700ebcde64d063493; shipped assets are b0004fbcfa6b2a1ec2c4edea190311586d3c6d5c1313054d68f7602f585ad41f. All 68 changed tracked files matched the candidate GitHub tree byte-for-byte before the final browser check.

Mobile has no detected horizontal overflow in the exercised contexts. The expanded body page still requires substantial vertical scrolling; compact disclosures improve the new controls but do not solve the entire mobile page. That remains a UI improvement opportunity, not a claim of a fully compact mobile redesign.

Final browser acceptance combines 14 successful community-hunting checks from run 40042703879 with 28 successful campaign-command checks from run 40043098292. The second run corrected only a stale expected refit phrase in the test; it did not repeat the already-passing community recipe. Both original reports are preserved, and the verifier confirms identical runtime, assets, fixtures, helper and build-tool identity. All 42 actual screenshots were reviewed at 390 px and 1440 px. The corrected mobile inspector shows 0 local production plus 0.8 kg/s incoming supply equals 0.8 kg/s projected net, without the false no-food warning. No blocking captured layout defect remains.
