# v0.20 connected experience acceptance

## What this demonstrates

The public-engine player in `scripts/experience-campaign-acceptance.mjs` and the
prepared integration suite in `tests/experience-integrated-scenarios.test.js`
exercise ordinary `act` and quarter-second `step` transitions. This is active
player acceptance, not a measurement of human pacing.

There are three deliberately separate kinds of evidence:

1. A fresh schema-19 life earns its shore plan, actual anatomy and changed body
   description, then cancels a second plan while its already-paid project finishes.
2. Verified schema-18 v0.19 earned checkpoints continue through new paid world,
   relationship, challenge and Mother-resolution work. No reserves, research,
   actors, clocks, anatomy or ending conditions are injected into these runs.
3. Explicitly **PREPARED** tests supply their starting anatomy, reserves,
   knowledge, access and optional people/vessel. Every subsequent commitment,
   refund, journey, research result, birth and completion uses the public engine.
   They establish branch mechanics, not an earned campaign history.

These are branched continuations of actual earlier lives, not five complete fresh
v0.20 campaigns. The original source files and failed states are kept unchanged.
Invalid saves are never repaired or normalized by this driver.

## Execution and native-save checks

`PublicCampaign` records every public command with payload, result, elapsed time,
and before/after material accounting. Bounded time transitions explicitly record
their purpose. Checkpoints include exact byte SHA-256, elapsed time and source
provenance. Each checkpoint runs resource invariants, exact native roundtrip and
view-purity checks. Expected refusals must leave the entire state unchanged.

The report audit verifies every saved checkpoint's byte hash, strict restoration,
resource invariants and timestamp, and recursively verifies original source-file
hashes. Its required matrix distinguishes staged completions from preserved old
endings and rejects a report that used `life-finale-keep-ending` as a new finale.

The player answers actual events and explicitly defers optional correspondence.
It does not suppress actors or timers. It preserves a due Mother provision
compact through actual public payments, and supplies an escort from a real local
store. These are logged costs, not exceptions to the simulation.

```sh
node --test --test-reporter=spec tests/experience-integrated-scenarios.test.js
node scripts/experience-campaign-acceptance.mjs --scenario fresh --output /tmp/lh-experience-earned-fresh
node scripts/experience-campaign-acceptance.mjs --scenario world \
  --checkpoint /tmp/lh-life-marsh-correspondence-opening.json \
  --output /tmp/lh-experience-earned-marsh
node scripts/experience-campaign-acceptance.mjs --scenario world \
  --checkpoint /tmp/lh-life-quarry-dominion-funded-opening.json \
  --mystery cooling_machine --dilemma gallery_meal --mode consume \
  --output /tmp/lh-experience-earned-quarry
node scripts/experience-campaign-acceptance.mjs --scenario bonds \
  --checkpoint /tmp/lh-life-reservoir-commonwealth-independent-opening.json \
  --output /tmp/lh-experience-final-bonds-consenting
```

Challenge scenarios are `partnership`, `dominion` and `commonwealth`; Mother
scenarios use `--scenario finale --resolution separate|resist|join|bargain|replace`.
`--scenario legacy` visits an already-earned old ending without pretending to
execute new stages. `--scenario audit --reports <comma-separated report paths>
--require-matrix --output <prefix>` verifies the completed matrix. Logs and native
states are external evidence files; they are not synthetic repository fixtures.

## Earned public flows

- Fresh opening: finite local hand-feeding, approved shore construction, actual
  research and installed tissue, phenotype change, then explicit cancellation of
  a second plan. Already committed ordinary work survives cancellation.
- Marsh: pay for observation, cancel after actual partial work with proportional
  refund, investigate again, research and install the solo interpretation,
  preserve the reed source and its 600-stock floor, and pay ongoing service.
- Quarry: the same paid/cancelled survey path, actual cooling interpretation,
  then explicit destructive feeding and finite stripping: 600 source stock,
  30-biomass fee, 480 actual yield. Duplicate eating and later preservation refuse.
- Reciprocity: the undamaged first daughter honestly refuses an unnecessary
  repair. The second daughter already has a watershed, so her genuinely new
  grid costs 200+120. A 60-biomass transit compact lets an existing warden travel
  to her holding. Ordinary supply cannot requisition her stock; her earned
  voluntary offer instead pays 40 from her store into that group, with no player
  charge. Her independence remains intact. Separately, incoming 80-biomass aid
  is funded by the first daughter and physically delivered.
- Partnership: two different new joint assets. The actual civic partners start
  short of their shares, so ordinary gifts, cooldowns and earmarks fund them.
  Watershed costs 150+100; grid costs 200+120; actual construction precedes a
  further 60 seconds of sustained service.
- Dominion: cancel the earlier ordinary pending finale publicly, fund three
  distinct local terms at 30 each, finish their actual 45-second work and maintain
  a further full 60-second service minute. Completion of this undertaking does
  not assert that all separate live Dominion qualification conditions hold.

### Five genuinely new staged Mother resolutions

Each resolution uses its own newly paid ordinary 900-biomass, 180-second
inheritance project before the staged handoff. Bargain, separate and join first
publicly cancel their old pending project and receive its exact 400-biomass
unfinished-work refund. Replace and resist have no old pending project to cancel.
The earlier paid-handoff journals and strict snapshots remain the sources for
focused replay after receipt validation was strengthened.

| Resolution | Additional new physical work after the handoff |
| --- | --- |
| Replace | New collector 35, feeder 23 and nursery 70 at the actual cradle; actual completion callbacks; 60 supplied seconds |
| Resist | New wall 320, real provisioned defensive operation 160 using commanded colossi, surviving supplied homes; 60 supported seconds |
| Bargain | New watershed 150+100, genuinely new compact provision installment 75, living agreement; 60 supported seconds |
| Separate | Load 1,000 new source biomass, pay for a new 70-capital warden, supply and embark it, pay actual passage, FIFO-unload enough new source stock, disembark, sustain refuge for 60 seconds |
| Join | Discover the treaty port through three real reconnaissance passages, return to the commanded source, load actual new surplus, pay the final passage and transfer 300 actual cargo to Mother; 60 supported seconds |

Every new ending then visits two actual surviving places, chooses a personal
response, ends with the exact previously earned pending ending, and records a
coda. These final visits change no physical sites or elapsed time.

Five separate old terminal saves also pass final visits. Their original endings,
physical sites, material statistics, fleet, lineage and elapsed time remain exact;
`legacyCompleted` is true and no staged resolution is created. They are explicitly
excluded from the count of new staged outcomes.

## Prepared integration and negative coverage

The integration suite labels each prepared case in its test name and factory.
It covers the connected plan/body/world/room path; all three survey approaches;
real scout/envoy reservations; cancellation and exact refunds; paid interpretation
and upkeep; finite consumption interruption; reciprocal funding; all four late
challenges; abandoned commitments; actual independent births and security watches;
a fully provisioned Host voyage; and Host failure from ordinary exhaustion of its
actual last stock. Native restoration is checked at paid intermediate stages.

The nursery plan deliberately reaches a real structural-support blocker. It
stays paused without spending until the player builds a paid conduit and explicitly
reapproves. Commonwealth preparation likewise pays for extra support before
public differentiation. Existing autonomous security offers are openly declined
before creating the new authored watch; they are not overwritten.

The focused authored suites separately cover the full world catalogue, twelve
connection definitions and all five finale alternatives. Prepared coverage must
not be described as extra earned campaigns.

Strict negative checks reject forged plan costs, world costs or progress,
invented asset-job links, invented relationship actors and a missing native finale
module. Public negative cases cover duplicate commitments, reserved body movement,
repeat funding, irreversible consumption, insufficient live prerequisites and
starting a new challenge after a completed ending.

## Limits and defects found

- The verified earned Commonwealth source has three genuinely independent
  descendants with mobile nurseries, but no ground nurseries for the two new
  security watches. The current autonomous development path does not add those
  ground nurseries. The driver records the real refusal rather than commandeering
  daughters or granting anatomy. The prepared birth-and-watch test covers the
  complete mechanic. Host is also a prepared challenge here, not an earned Host
  continuation.
- The earned Dominion replay exposed historical `challenged: true` paired with a
  reset challenge clock, which strict restoration rejected. The production fix
  preserves completed historical proof while leaving current supply qualification
  independent. The unchanged failed snapshot remains invalid; replay starts from
  the valid earlier source.
- The earned Join handover exposed fleet `sourceLots` written with `sourceId`
  instead of its canonical `siteId`. The production fix is verified by the real
  earned cargo handover and whole-save roundtrip.
- Untouched version-one bond accounts are accepted only through the explicit
  production migration (empty records and no selection, preserving startedAt).
  The final audit revalidates all five outcomes through that exact migration;
  nonempty old experimental bond histories are never silently upgraded.
- Intermediate experimental schema-19 states made before exact `completedAt`
  receipts were introduced are intentionally rejected. New stages were replayed
  from untouched, strict-valid staged handoffs. No invalid save was normalized.
- Earlier player failures, including a separate-refuge attempt without enough
  escort provision/compact upkeep, remain saved. The successful replay pays the
  missing ordinary obligations. A first bond assertion confused delivered freight
  with construction consumption; the driver now asserts actual delivered 80.

## Exact evidence ledger

Final integration source: `18a4dd2` (including the strict empty-account migration
`2e61fa4`). All five staged outcomes are revalidated on this source, and the earned
differential provision flow uses the new version-two bond account.

The table below records the final audited reports and native state hashes. Source
paths and their complete hashes are embedded in each report and snapshot; the
staged-handoff sources recursively point to their original earned schema-18 life.

All report names below are prefixed `/tmp/lh-experience-` and suffixed `.json`.

| Report | Simulated seconds | Public commands | Final native-state SHA-256 |
| --- | ---: | ---: | --- |
| `earned-fresh` | 218.25 | 187 | `e40e4e88b291f8929adf0f0e44ac66b90828f10a94d4f025a246d7512980d7fb` |
| `earned-marsh` | 224 | 6 | `58209ee48d9721a4daebd7d7e0964d3634fdbc353a5096bc4f75a30c726a8371` |
| `earned-quarry` | 279 | 9 | `0ecf0bbdeedbf19d8d2db523d364b1414ccc290ee49e5f238cad09a1d11c2936` |
| `final-bonds-consenting` | 340 | 21 | `657d26eca5fac601b444334bb51ec3cc8b96bb4ab1d8d4b059a58109ef3e770e` |
| `final-partnership` | 330.25 | 9 | `89cb740efc11f98381daddca32e684834f09265ccfbe941d01316bb09b3642c6` |
| `final-dominion` | 105 | 7 | `951df0dc172725359eccdda148017f3a7919490d83325b4a0402b68f58e2451c` |
| `final-separate` | 346.5 | 19 | `12875c8989d00a0b6d63737f4ab8579c9ff992134f900da10e4ecac97ca348fa` |
| `final-resist` | 240 | 9 | `094559fb69dcd4059b3e5788f90ba2641e0217c3bf8de97d6ab406fb220694f5` |
| `final-join-indexed` | 1020 | 15 | `3f25091b2015ca634510d3fb9769c4300de03c7495da25f01e8ea533753bbd47` |
| `final-bargain` | 240.25 | 12 | `197414f8d940fed655fa7799283f75047fb1443e8cd2e1e9d4dfac6fef2dff76` |
| `final-replace` | 95 | 9 | `47892277c42e6ce9928df78e4c2edb54f683bd18895d3f095d7d3956617d6ec7` |
| `legacy-separate` | 0 | 6 | `a63d1b809f3c79253d35d8544aaa0e15b96dbc51a31a6523164102a8d7ce10ce` |
| `legacy-resist` | 0 | 6 | `d9dddc153a575471c0baad5b2733179460e10541c2ec769703c591e6cfd07406` |
| `legacy-join` | 0 | 6 | `f065f6eb4c2de303263544ad84e875b2ff689dca55f6008f5eaf33cf8050a6fc` |
| `legacy-bargain` | 0 | 6 | `f4e230a48dcdaa2bdeb2807527467729cb21f948c542028e22d8d7a254b5786e` |
| `legacy-replace` | 0 | 6 | `7235a9585de60c3bfe224ffd2e03a4b12f53bd43b1e66677e5e2ae5e12e29a59` |

### Exact loaded sources

All paths are under `/tmp/`. Every listed source byte hash is rechecked by the audit.

| Source file | SHA-256 |
| --- | --- |
| `lh-experience-earned-bargain-earned-staged-handoff.json` | `653d2499a2fb25d98a958406eae4dadb42ac37c32667321ba2009fdc35627261` |
| `lh-experience-earned-join-earned-staged-handoff.json` | `0dfefe5f4d672623a220f4be8a19e6e5aff16e452a3d223bc32b52c0c1f466af` |
| `lh-experience-earned-replace-earned-staged-handoff.json` | `82312a14fe521d4e88fa5ce2d4a0a38875137476065ea1e735736333bdab7d45` |
| `lh-experience-earned-resist-earned-staged-handoff.json` | `bb220532914f2a2c326ac7456fc0fa2950695fcc22384df9a2528db242a19f7d` |
| `lh-experience-earned-separate-earned-staged-handoff.json` | `d712247df1556fb72cf40b64762a924b4984596755defd94b59d94aa785d1320` |
| `lh-life-marsh-correspondence-opening.json` | `329399481fe579ccadd098fba4dfd1c2757ee18e21384b2df2640b071f50e236` |
| `lh-life-marsh-correspondence-state.json` | `166c9b300acaf9e065a80399a76f8a2724dc781acc955e7c46349688f74d88f5` |
| `lh-life-mother-bargain-checkpoint.json` | `87143a7717ed328aa276250a6499eebbfd3023dfbda81495752cf9539c5cb9b4` |
| `lh-life-mother-bargain-state.json` | `79c361ce31e226d24a4e37b05c7f54efcd3ba6e91626c0503e215a43e1717960` |
| `lh-life-mother-join-checkpoint.json` | `61c39474bd1ac0b4ec95a30e42c06919cdc85b4c72fb178371f2608672d82237` |
| `lh-life-mother-join-state.json` | `63d37cb62cecf103e4edbebc178673deb93a5b6abda1dba442196f73db3d94b9` |
| `lh-life-mother-replace-checkpoint.json` | `a7714b2c9064175461d8dcd979fd84df09461a0590e806d307ffd465b4ab020a` |
| `lh-life-mother-replace-state.json` | `55aaa48972b59eb96c2bd19a5eb723adf96397c7acbaf2d941a01b6e90324151` |
| `lh-life-mother-resist-checkpoint.json` | `30f09c14e117a22ba627f248ae39be012b63a24aa2e6fb369be28761d673b609` |
| `lh-life-mother-resist-state.json` | `84601ce6dc5687fa8cef21dde1eacd34462e2286d03fc223b4f9d9f5c1053ac9` |
| `lh-life-quarry-dominion-funded-checkpoint.json` | `fbbb450a0da5153ab1cb09ae87bfb82850ac42eedffc8102bba1d8d68aebd790` |
| `lh-life-quarry-dominion-funded-opening.json` | `ce653cdefc867e9d9ec742f5e87b36f766329d0a4078e61094e08c89f63d8b5f` |
| `lh-life-reservoir-commonwealth-independent-opening.json` | `6a9ff1c1b213deb6974a4cba286e3f9e7fe1b85429eda87e3500583680335497` |

### Preserved execution logs

- `/tmp/lh-experience-integrated-final-v2.log`: 12 connected public-engine cases passed.
- `/tmp/lh-experience-evidence-regression.log`: repeated-place snapshot naming regression passed.
- `/tmp/lh-experience-final-audit.json` and `.log`: complete 16-report matrix, every saved checkpoint, source hashes and all five staged endings.
- `/tmp/lh-experience-final-*.log`: focused final challenge, Mother and reciprocal runs.
- `/tmp/lh-experience-legacy-*.log`: five unchanged old-ending visits.
- `/tmp/lh-experience-earned-*.json`: earlier paid-handoff sources, journals and unchanged failed evidence. In particular, `dominion-occupied-failed-state` and `join-scouted-failed-state` preserve the two discovered production defects.

The Join evidence regression prevents repeat visits to the same named place from
overwriting a preceding snapshot. The final `join-indexed` run retains both
Pelagos visits with different filenames and byte hashes.

To reproduce the complete audit:

```sh
node scripts/experience-campaign-acceptance.mjs --scenario audit \
  --reports "$(printf '%s,' /tmp/lh-experience-earned-{fresh,marsh,quarry}.json /tmp/lh-experience-final-{bonds-consenting,partnership,dominion,separate,resist,join-indexed,bargain,replace}.json /tmp/lh-experience-legacy-{separate,resist,join,bargain,replace}.json)" \
  --require-matrix --output /tmp/lh-experience-final-audit
```
