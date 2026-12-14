# v0.19 earned campaign acceptance

The bounded `scripts/life-campaign-acceptance.mjs` driver starts a real game or
continues an explicitly named earned checkpoint. Every world mutation uses the
public `act` and `step` gateways. It never grants resources, anatomy, discoveries,
ownership, proof records or victory flags. This is an active automated player,
not a human pacing benchmark.

The opening is adapted from `report-diverse-routes.mjs`; inheritance uses the
maintained `continueInheritanceJourney` helper. A scoped opt-in story policy
answers legal new encounters rather than blanket-declining them. It also pays
for birthplace choices/callbacks, mixed body specializations, situated discoveries
and capabilities, continuing political policies, dilemmas, signature planning,
and a bounded reserve standing order. It records the actual personal closing
response after inheritance.

## Run and resume

- Fresh marine Partnership: `node scripts/life-campaign-acceptance.mjs --origin marsh --configuration partnership --output /tmp/lh-life-marsh-partnership`
- Fresh industrial Dominion: replace origin with `quarry` and configuration with `dominion`.
- Fresh inhabited-rural Commonwealth: use `reservoir` and `commonwealth`.
- Earned continuation: add `--checkpoint /absolute/path/to/earned-checkpoint.json`.
- A stellar-stage checkpoint resumes with `--resume-stage stellar`.
- Mother alternatives: `--resolution separate|bargain|join|resist|replace`.
- Commissioned opening only: `--opening-only`.

The script writes a compact report, an earned state, a commissioned opening and
600-second progress checkpoints beside the selected `/tmp` output prefix. It
checks material/body invariants and exact native restoration at milestones and
at completion. Checkpoint provenance is carried forward: a migrated schema-17
continuation is never described as a fresh v0.19 life. A stopped state is evidence
of a blocker, not acceptance. No schema fields may be patched to make it load.

Fresh opening limits: 4,000 simulated seconds for the regional phase and 20,000
total for stellar commissioning, with a 1,200-second structural-stall guard.
Inheritance is limited to 18,000 additional simulated seconds; `--max-seconds`
can lower or raise that explicit diagnostic bound. Checkpoints should be reused
after localized fixes rather than replaying complete openings.

Prepared recovery/signature-project integrations have separate evidence and are
not counted as earned full campaigns.

## Verified results — 18 October 2026

Independent `life-campaign-audit.mjs --require-matrix` acceptance passed eight
completed routes. All terminal states restore exactly and satisfy finite-resource,
paid-capital, territory and creature-ledger invariants.

Four configuration routes derive from three fresh schema-18 lives:

- Marine Partnership: 13,854.5 simulated seconds, Partnership qualified.
- Industrial Dominion: 17,086.25 seconds, Dominion qualified.
- Inhabited-rural Commonwealth: 15,585.25 seconds, Partnership + Commonwealth.
- Marine Host branch: 14,094.5 seconds, Host + Partnership. This branches from the
  same genuinely earned marine commissioned opening, rather than inventing a
  fourth fresh start. The retained civic projects explain its hybrid outcome.

The other four routes are honestly labeled schema-17 earned-checkpoint
continuations with the new expansion exercised after migration:

- Mother bargain: 11,360 seconds; paid autonomy compact, actual delivery.
- Mother join: 11,360 seconds; paid belonging compact, actual delivery.
- Mother resist: 14,570 seconds; real opposed and repelled attack.
- Mother replace: 14,500 seconds; actual First Appetite control and Mother defeat.

The four fresh-origin configuration routes provide separate inheritance. Thus
all five Mother resolutions are backed by completed earned lives. The earlier
migrated Host run also passed but is excluded from the primary eight-route matrix.

Across that matrix: all nine world discoveries; paid sun-fan, exchange-mesh,
fortress-ring and brood-foundry arrangements (all four body tendencies); 29
unique authored story scenes. The rural route completed all six relationship
arcs with four recorded encounters each. Paid civic gifts, infrastructure work,
origin choices and callbacks, policy costs/claims, bounded standing orders and
personal closing responses remain in the native histories. No prepared scenario
is included in these campaign counts.

### Exact findings and checkpoint-based corrections

1. Fresh marine, industrial and rural stellar arrivals exposed a sibling fleet
   job progressing one simulation quantum before its recorded start. The engine
   correction makes work honor its real age; the validator was not relaxed.
   Marine/industrial continued from the last valid earned checkpoints. Rural's
   only retained checkpoint already contained the defect, so only that opening
   was replayed. Failed states were preserved without editing their ledgers.
2. The maintained inheritance helper grows reserve nerves/armor at Hollow. A
   non-Hollow origin had kept that remote reserve at 120, blocking an expensive
   bulwark. The driver now uses ordinary reserve/supply actions to fund the
   already-earned body; the industrial route resumed from its checkpoint.
3. Recurring Commonwealth seed grants really import material every 120 seconds,
   interrupting the 240-second independent-metabolism proof. The rural player
   explicitly paused the funded policy after 880 biomass in grants. Its claims
   remain recorded, and all three daughters then proved their own metabolism.
4. A blocked high-priority infrastructure offer can recur while correspondence
   remains ready. The active driver now revisits those relationships through
   the public Life-panel open action, reaching their actual later callbacks.

### Reproduction and evidence

`scripts/life-campaign-audit.mjs` accepts report paths and verifies their paired
`-state.json` files, native restoration, political configuration, physical Mother
outcome and closing response. `--require-matrix` requires four configurations
from at least three fresh-origin histories, five Mother outcomes and six complete
relationship arcs. It computes SHA-256 hashes for each original evidence file.

The final audit is `/tmp/lh-life-final-audit.json`. Primary report prefixes:
`lh-life-marsh-correspondence`, `lh-life-quarry-dominion-funded`,
`lh-life-reservoir-commonwealth-independent`, `lh-life-marsh-host`, and
`lh-life-mother-{bargain,join,resist,replace}`. Reports/checkpoints stay in `/tmp`;
large simulation saves are not committed. The scoped driver tests pass 2/2.
Prepared recovery/signature integrations and browser/aggregate acceptance remain
separately owned and are not asserted by this report.
