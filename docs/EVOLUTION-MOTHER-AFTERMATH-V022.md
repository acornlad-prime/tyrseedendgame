# Lifelong Mother and the bounded aftermath (v0.22)

## Scope and ownership

This stream owns `evolution-mother*`, `evolution-aftermath*`, dedicated tests and a scenario helper. It does not change `engine.js`, save schema, the existing Mother's strategy/economy, or global UI navigation. Root registers the interfaces below in schema 21.

### Mother across the life

Six progressive encounters begin with the seed's useful feeding/power instructions, then revisit a second appetite, the people omitted by the inherited map, the actual sender's expenditure, contradictory accounts of interventions/provision, and the relationship between grown minds. The first three occur before stellar contact. The early guidance explicitly comes from inherited memory, not impossible early interstellar material delivery.

Each encounter captures its real site, population, health, feedstock, player spending, Mother's spending/earning/loss, interventions, prior supply work, and contact history at the time it appears. Later losses or choices do not rewrite that evidence or replace Ilya with a retroactive Sora. A single unresolved encounter is visible at once; older encounters fold into history. Answers confer no free power or diplomatic permission.

- Early feeding, collector and shell exercises call the ordinary `build` gateway and preserve its exact project ID and paid cost. Normal knowledge, space, supply and attention requirements apply. Repeated exercises do not create duplicate work. A cancelled project is not described as completed.
- After actual late contact, a known supported original lineage port may provide one **120 biomass advance** to a directly controlled adjacent stellar body. Mother pays 120 from `late.mother.biomass` and increments `spent`. The recipient's real reserve receives 120; player gathered totals use the same accounting convention as existing lineage compensation.
- The player owes exactly **150 biomass**, returned once from an adjacent directly controlled stellar reserve to the same supported port. It increases Mother earned income and `lineage.received`, and decrements the actual payer while increasing player spending. It does not count as the separate 500-biomass contribution threshold or diplomatic installment. No interest growth, deadline, confiscation, inherited daughter debt, remote routing or second treasury is introduced.
- Continuing kinship needs the final encounter, an actual 500-biomass prior contribution, an honored active compact, no unpaid personal advance, and paid reciprocal history (a returned advance or completed strategy work). Personal separation needs a currently qualified independent stellar home or a recorded earned separation/resistance. Neither personal choice cancels compacts or changes another mind's authority.

`motherHasSupport` and `motherOwnsPort` check the real existing assets. New non-original lineage anchors intentionally cannot lend from the global Mother's treasury through this feature; those sites have separate ordinary local banks.

## Three decisions after the ending

The aftermath starts only with a real `s.ending`, never a pending optional ending. It is turn-based and needs **no tick exception**. `evolutionAftermathTick` is deliberately a no-op. Global elapsed, projects, production, travel, war, demographics and autonomous plans stay frozen.

1. Visit one of up to six real discovered places. This is an attention visit, never invented physical travel. The place shows its ending-time population, ownership, reserve, health and recorded depletion.
2. Address one actual recorded obligation. Exact eligible obligations include the personal advance, an existing provision clause, a breached civic settlement, unfinished paid construction, a real federation commitment, embarked passengers, retained stripping damage, body damage, or an actual settlement's continuing service. A clean ledger does not manufacture a debt for dramatic effect.
3. Choose a route-specific personal legacy. Migration, Commonwealth, consumption, partnership, dominion, lineage and extinction have different questions and answers. These never rewrite previously chosen inheritance instructions, award qualifications, revive people or assign obligations to descendants.

The only material handlers are:

- Personal advance: `evolutionMotherRepay` with its full current route/ownership/balance checks.
- A captured exact existing provision installment: ordinary `motherAction(..., 'mother-clause-pay', {sourceKind:'site', siteId, recipientId})`. It uses the existing amount, delivery window and recipient. No ark, unbounded amount or repeated prepayment is accepted.
- Existing civic settlement breach compensation: ordinary `settlementAction(..., 'settlement-compensate', {id})`. The real institution must still assent and its original residents must still be present. 100 biomass goes to its actual treasury. Compensation does not fabricate construction or sustained service.

Every other obligation can only be kept honestly unfinished. Extinction permits no material payment. After answering one obligation there is no second payment. Leaving the sequence keeps previous payments but does not invent answers. Starting, replaying, changing the captured ending or resuming simulation is rejected.

### Original ending and rendered ledger

At start, retain:

- `archive.ending`: exact original `s.ending`
- `archive.outcome`: exact original `s.late.outcome` (or null)
- `archive.elapsed`: the frozen world time
- `archive.account`: exact `{body, ledger}` returned by `api.endingAccount(s)` **before any aftermath mutation**

Root must supply `endingAccount` using its actual original ending-body / ledger renderers and render this archived account once the aftermath starts. Both strings are bounded to 200,000 characters and are immutable thereafter. A missing callback yields explicit null only for standalone module fixtures; the module does not fabricate a rendered ledger. New actions appear separately in `evolutionAftermathHistory` and its panel, so a repaid debt does not silently change the original epilogue's account of the debt at the ending.

## Root integration contract

Register state creation and restoration after ordinary Mother, settlements, governance and late outcomes:

```js
s.evolutionMother = createEvolutionMother(s);
s.evolutionAftermath = createEvolutionAftermath(s);
// For native schema 21, absent/invalid records reject. Prior schema 20 passes legacy=true.
s.evolutionMother = restoreEvolutionMother(raw.evolutionMother, s, legacy);
s.evolutionAftermath = restoreEvolutionAftermath(raw.evolutionAftermath, s, legacy);
```

Dispatch `evolutionMotherAction` on `life-mother-presence-*` and `evolutionAftermathAction` on `life-aftermath-*`. Both return null outside their prefix. Root's existing `api.command`, `api.note`, `api.forecast`, and `api.commissioning` are sufficient for Mother and existing payment checks; add `api.endingAccount` as above.

Call `evolutionMotherTick(s, preTickForecast, dt, api)` after the ordinary lifecycle tick. It observes facts and opens an encounter without pausing mandatory story flow, allocating work, or producing resources. It returns immediately for ended games. No extra production/demand hook is needed. Use both subsystem History functions only in the appropriate live / post-ending history, preserving the archived ending account.

Views follow `evolutionMotherView(s, api, forecast)` / `evolutionAftermathView(s, api, forecast)` and expose `available`. Panels accept `(s, view, helpers)` (helpers optional/unused), return empty when irrelevant, use the existing `data-action` / `data-life-payload` convention and escape dynamic values. Put Mother inside **Life → People and situations**, not a new top-level tab. Put aftermath inside the **ending modal**. Import `evolution-mother.css` and `evolution-aftermath.css`.

Exact ended-action allowlist is exported as `evolutionAftermathAllowsEndedAction(action)`:

```text
life-aftermath-start
life-aftermath-visit
life-aftermath-obligation
life-aftermath-legacy
life-aftermath-leave
```

The Mother action prefix is **not** allowed after ending. Only the internal bounded repayment call can settle the named old advance. Do not broaden the normal engine allowlist to `build`, `next`, `mother-clause-pay`, `settlement-compensate`, or arbitrary `life-*` actions.

### One coherent ending UI

Use `evolutionAftermathBlocksOtherEndingAction(s, action)` at the beginning of the public action gateway. Once the new sequence starts it blocks old `life-finale-aftermath`, `life-finale-visit`, `life-finale-personal`, `life-finale-end`, and `life-rhythm-coda` choices, including after the new sequence is completed or left. It never blocks the existing `life-finale-keep-ending` escape from an optional material undertaking.

Use `evolutionAftermathReplacesLegacyPanels(s)` (also `view.replacesLegacyPanels`) to replace both old final-visit and coda-choice panels with this one panel. It is true only after a real ending, with no previously chosen legacy personal answer, or after this new aftermath has started. Existing already-chosen final visits/codas stay preserved through the old read-only presentation; the new start rejects them. A retained old visit list with no personal choice may coexist unchanged, but its choice controls must be hidden when this new panel owns the ending. Pending-ending material undertakings remain on their old path until the real ending is kept.

## Focused verification

```sh
node --test tests/evolution-mother.test.js tests/evolution-aftermath.test.js
```

The tests cover:

- Six progressive scenes, pure views, frozen evidence and properly escaped HTML.
- Ordinary early paid construction, requirements, cancellation and replay denial.
- Mother's real finite supply route, treasury conservation, fixed repayment, loss of support, lost command, existing native Mother/whole-base-game ledger validation.
- Earned relationship requirements and native-state corruption rejection.
- All seven aftermath routes and the exact ended-action allowlist.
- Personal repayment, ordinary provision accounting and original consent-checked settlement compensation.
- Insufficient reserves, replay denial, extinction, immutable original ending, frozen simulation, original rendered-ledger capture, and old coda/visit compatibility.
- A complete three-step continuation using the **unmodified published completed-life JSON** rather than manufacturing a new ending. This fixture retains an active paid collective settlement whose continuing care is a real obligation. It has archived Host/Partnership qualifications but lacks newer retained stripping provenance; no depleted source or missing residents are invented.

Payment and relationship edge cases use explicitly prepared fixtures. The civic compensation test pays and moves real passengers through ordinary load, voyage and settlement commands before preparing a service-breach condition. These tests do not claim a newly earned start-to-end campaign run.

## Reproducible browser acceptance scenarios

`tests/helpers/evolution-mother-aftermath-fixtures.js` exports:

- `prepareMotherPresence()`: explicitly prepared late setting with six actual funded Mother assets produced through 540 ordinary Mother tick seconds, a supplied known lineage port, an adjacent commanded player body, and the sender encounter ready. It provides an enabled 120-for-150 aid choice. This is a prepared UI demonstration, not a naturally earned life.
- `preparePublishedAftermath(raw)`: runs ordinary `restoreGame(raw)` on the passed published JSON and creates missing new records. It never edits the earned ending, resources, population or prior choices.

After cherry-picking and schema integration, generate separate test saves without touching the user's live localStorage:

```sh
node --input-type=module <<'JS'
import {readFileSync, writeFileSync} from 'node:fs';
import {prepareMotherPresence, preparePublishedAftermath} from './tests/helpers/evolution-mother-aftermath-fixtures.js';
const raw=JSON.parse(readFileSync('tests/fixtures/published-v20-completed-life.json','utf8'));
writeFileSync('/tmp/lh-v022-mother-presence.json',JSON.stringify(prepareMotherPresence()));
writeFileSync('/tmp/lh-v022-after-earned-life.json',JSON.stringify(preparePublishedAftermath(raw)));
JS
```

Mother acceptance: open People and situations, open “Ask for help you can actually use,” receive 120, verify the exact changed local/Mother balances and the one fixed 150 obligation, repay, then reload and verify no second loan/payment is possible.

Aftermath acceptance: load the completed-life scenario, retain the ending's displayed body and ledger, start the short aftermath, visit a real place, retain the actual collective service obligation, choose one route-specific legacy, then reload. The original ending and ledger must be byte-for-byte unchanged. Repeat on a separate prepared Mother save ending with an unpaid advance to verify a real payment is shown only in the post-ending account. Preserve the user's active save throughout; no scenario script writes it.
