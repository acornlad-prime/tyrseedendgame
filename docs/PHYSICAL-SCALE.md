# Physical mass and size

The canonical simulation unit is fixed: **1 material unit = 1 kg of wet organic material**. pg/ng/µg/mg/g/kg/t are display prefixes, never stage-specific exchange rates. No old bank, paid capital, saved value or history is rewritten by presentation. Older memories retain their original numerical balances and recorded anatomy; missing historical starting-body mass is not invented.

New microscopic starts must create genuinely microscopic reserves and a separate, explicit seed body. `microbialOrigin.seedLivingMassKg` and `investedLivingMassKg` are the only opening-body inputs. Completed, paid growth belongs in invested living mass; active jobs remain separately committed construction. The presentation layer does not grant material, change growth, or recalculate those ledgers.

## Integration

- `formatMass(kg, {signed, significantDigits})`: fixed kg to suitable physical prefix, including picograms and nanograms.
- `formatMassRate(kgPerSecond, options)`: same units per campaign second.
- `physicalScaleView(state)`: read-only ownership-aware tissue, food, committed construction, work reserve and independent territory counts.
- `physicalScalePanel(state, view, helpers)`: short size comparison and distinct living tissue/food totals, with explanation behind a disclosure.
- `massText(text)`: converts only explicitly numeric `biomass`/`bm` prose. Use for authored reasons and notifications, never saves or commands.
- `massMarkup(html)`: render-boundary fallback for text nodes. Leaves tags, command attributes, numeric form values, URLs and script/style/textarea content unchanged. Direct numeric interpolation remains preferable, because it avoids rounding before formatting.

Keep number-input values in kg and label them `(kg)`. Display prefixes must not change the entered unit or the command payload. Mass helpers do not format energy, attention, people, time, cargo counts, percentages, or land area.

## What the size means

The size illustration is the diameter of the recorded living tissue if gathered into one compact sphere at approximately water density (1,000 kg/m³). It is an intuitive volume comparison, not literal organism geometry. Actual tissue can be dispersed between roots, organs, groups and vessels. Atlas area remains a separate represented territorial footprint, never bodily area inferred from a site claim.

Living tissue uses paid, surviving capital: organ cost arrays, installed tissue, separately constructed living infrastructure, actual force capital, vessel hulls and packed/transplanting organs. Food is the sum of actual owned site banks, vessel cargo, carried supply and distinct held food escrows. Unfinished construction is a separate category and provides no completed anatomy early. Work spending, research, consumed upkeep, historical totals, passengers and native/ecological area are not living mass.

Known aliases are deliberately counted once: `late.ark` is a fleet vessel; ship hold totals include food, organs and formations already enumerated; reservation initial-capital fields and withdrawal manifests refer to existing bodies; force adaptation investment is already included in force capital; `structures` and `infrastructureCost` are the same site assets. Marine passage current cargo/fuel/provision (including landed cargo) are distinct from initial snapshots and transferred force supplies. Domain job field capital is counted once; domain-level totals and converted-capital subtotals are aliases. Actual remote fuel, packs and return cargo remain food, while territorial extent and native stock remain outside the body. Completed job records do not add another copy of their installed asset.

This is a size/readability account of recorded material, not a new global spendable bank or a full conservation proof. Permission and funding checks continue to use actual existing local banks. Unrecorded historical tissue is not reconstructed from body counts or cumulative spending.

## Display audit

Root integration must directly format `app.js` resource HUD (food and rate), Feed quantity, local biomass/ground food, local gather/capacity/upkeep/import/export rates, organ/creature prices, local reserve option labels, action quotes, final gathered total, and authored tooltip/notification text. Keep numeric option values unchanged.

`fleet-ui.js`, `forces-ui.js`, `planning-ui.js`: direct mass/rate interpolation for cargo capacity, hull/tissue capital, carried supplies, freight/provisions, local/ship floors, construction, refits, transaction shares and upkeep. Label numeric freight inputs in kg.

Direct mass/rate interpolation also covers production, regional mobility, strategic operations, contextual movement, late progression, Mother, sibling, federation, daughter plans, dominion, institutions and regional development. The outer fallback still handles their authored prose. The complete audit is:

- `production-ui.js`: purchase prices, local balances, reserve floors; numeric reserve inputs need kg labels.
- `regional-mobility-ui.js`, `strategic-operations-ui.js`, `contextual-movement-ui.js`: original/packed tissue, costs/refunds, evacuation material and reserve input labels.
- `late-ui.js`, `mother-ui.js`, `sibling-ui.js`, `federation-ui.js`, `daughter-plans-ui.js`: hull and reserve balances, fees, compensation, contributions and escrow. Several amounts are bare numbers and need direct helpers rather than inference.
- `earth-ui.js`, `hunger-biosphere-ui.js`: food/capital material quantities only. Do not format populations, percentages, ecological surface or km² as mass.
- `dominion-ui.js`, `institutions-ui.js`, `regional-development-ui.js`: paid fees, refunds, support and compensation; industry/development are not mass.
- `life-body-ui.js`, `evolution-body-ui.js`, `hunger-swarm-ui.js`: growth, refit and mode costs; completion rates and energy remain unchanged.
- `life-world-ui.js`, `experience-world-ui.js`, `campaign-frontiers-ui.js`, `evolution-regions-ui.js`, `hunger-services-ui.js`: food withdrawals/costs/upkeep. Service outputs already have distinct units (water m³, stored CO₂ tonnes, contained contaminants) and must retain them.
- `evolution-expeditions-ui.js`, `evolution-conflicts-ui.js`, `evolution-mother-ui.js`, `evolution-society-ui.js`: paid supply, actual cargo, tissue loss and refunds.
- `experience-plans-ui.js`, `campaign-crises-ui.js`, `campaign-residents-ui.js`, `campaign-rivals-ui.js`, `campaign-ui.js`, `life-politics-ui.js`, `experience-finales-ui.js`, `evolution-aftermath-ui.js`: authored material costs and retained historical prose.

Validation uses `node --test tests/physical-scale.test.js` plus the focused suites for directly changed display modules. This does not claim an exhaustive campaign run or live browser verification.
