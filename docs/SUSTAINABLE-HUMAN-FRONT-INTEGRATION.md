# Sustainable human front integration

The human observer owns `humanAgendas.front`; creation, tick, restore and local UI are already wired in this branch. No new top-level save owner is needed. The ordinary faction bank remains the only treasury. `humanFrontIncome` returns conventional human supply-equivalent output from staffed independent industry, not alien biomass harvested from people, and does not itself post income.

## Campaign income

Import `humanFrontIncome` from `./sustainable-human-front.js` in `campaign.js`.

In the Act III+ faction loop, keep the existing entire rate expression and its civic/occupied ownership rules, but replace `const income = (EXISTING_RATE) * dt` with `const income = humanFrontIncome(s, b.id, (EXISTING_RATE), dt)`. Keep the following existing `faction.biomass += income; faction.earned += income;` unchanged. Do not wrap the pre-Act-III research-station income.

## Native formations

Import `humanFrontRecruitReason`, `humanFrontCanSpend`, `humanFrontStrategy`, `humanFrontRetreatReason`, and `humanFrontCurrentOperation` in `forces.js`. Do not edit `adaptationReason`, which has a separate owner.

1. In `recruit`, immediately after declaring `bank` and `d`, insert `if (humanFrontRecruitReason(s, actorId, source, d.cost)) return null;`. Existing costs, spending and `addGroup` remain authoritative.
2. In the `tickAI` faction loop, compute `const proposed = humanFrontStrategy(s, b.id, api.militaryStrategy?.(s, b.id, api));`, and replace the one-worldwide-operation lookup with `const current = humanFrontCurrentOperation(s, b.id, proposed);`. This permits at most three separately paid fronts, and only local defenses may open alongside a different operation. Immediately after `if (current) {`, evaluate `const retreat = humanFrontRetreatReason(s, current); if (retreat) { conclude(s, current, 'withdrawn', api, retreat, true); continue; }`. This uses the existing physical return/loss owner.
3. Reuse `proposed` as the `next` strategy and the ordinary `plan` becomes `redirected || proposed`. This avoids changing the desired front halfway through one decision. Legacy fallback remains unchanged when the strategy API is absent.
4. After `options` is constructed, before `operationReason`, add `if (!humanFrontCanSpend(s, b.id, options.support, {commitment:true})) continue;`. Generic human operations retain a reserve; exact living-conflict operations have the same guard in their source owner. Mother/sibling/player paths are unaffected.

## Civil projects

The existing `civic-finance.js` already protects permanent operating costs and refuses structurally unaffordable new upkeep. Keep that behavior; emergency mobilization must not be treated as permanent civilian income.

In `institutions.js`, import `humanFrontCanSpend`, then after computing `terms` in `institutionResidentProjectQuote` add `if (!reason && !humanFrontCanSpend(s, actorId, terms.cost)) reason = 'Retain the operating reserve and already promised military or civilian supply before starting another independent asset.';`. No upkeep or explicit joint sponsorship changes are needed.

## Verification scope

Focused module tests exercise workforce loss, reserve recovery, paid broadcasts, no hidden intelligence, region-specific objectives, paid rescue/clearance and safe native withdrawal. Campaign-level hooks above must still be exercised after integration. No browser acceptance, publication, full-campaign pacing, national demographic realism, or new free armies are claimed.

## Receipt-backed strategic readiness and consequential opposition

The extension keeps a lower strategic mobilization floor after the 900-second tactical warning expires, only for confirmed actual harm. An unfulfilled military threat expires normally. Standing concerns pin their exact paid broadcast receipts; aggregate archived spending cannot authenticate invented delivery. A newer delivered native inspected-cooperation report resolves the old concern. Those resolution receipts and their paid parent chain survive report compaction. Hidden current damage does not reactivate a remote alarm without another actual report. No tactical observation, anatomy target, budget or force location is refreshed by strategic memory.

Exterior force observations now count physically visible bodies and nominal power. Native human preparations request paid overmatch and carried supply against that observed defense, not against hidden total biomass. A source unable to support the required bounded formation refuses the assault. Newly witnessed reinforcement closes the obsolete preparation without refund. Safe native standing guards can join available new formations, but only through the existing exact release authority. Visible stronger defense thus changes the human objective; leaving a supply junction thin can lose the route even while the spreading body's reserve remains ample.

Reproduction:
- `timeout 30s node scripts/human-front-interdiction-scenario.mjs`: authored native-owner functional fixture. Two paid alien defenders at a witnessed supply junction face eleven separately treasury-paid human bodies. Native travel/combat severs the actual artery in 200 seconds, kills the two defenders, isolates the dependent front with 98,825 kg still present, and pauses its instruction. The independent front remains active. Eight visible alien defenders instead cause a refusal before spending. This is not a full-engine or earned campaign.
- `timeout 30s node scripts/human-front-native-controllers.mjs`: immutable authored-v1 checkpoint through native campaign income/front/forces controllers at 0.25 seconds for 900 seconds. The unrelated city decision is explicitly deferred beyond this segment. At second600 the native material-loss owner removes two actual human bodies; the surviving source subsequently pays for new replacement IDs. After removing independent workforce in a separate counterfactual, native income is zero. Source/checkpoint hashes are printed. This runner requires the parent integration hooks in campaign.js and forces.js; it intentionally does not emulate them locally.
- `timeout 60s node --test tests/sustainable-human-front.test.js tests/living-conflict.test.js tests/human-front-interdiction.test.js tests/campaign-theaters.test.js` exercises the new boundaries. The A19 fixture now authors 400 starting station residents so its two paid guards and separate sortie fit actual staffing. No production guard was weakened.

Coverage boundary: the original immutable checkpoint is preserved byte-for-byte. The combat scenario is an explicitly authored native-owner test fixture, not an immutable earned save. Whole-engine autonomous offensive pacing and long-run report saturation remain outside these bounded checks; the combined browser/release owner handles its selected current-save acceptance.

Parent native force hook: successful non-player `sever`, `organ`, and `clearance` operations should set the existing `conclude()` return branch, preserving the actual carried supply and existing physical return journey. Do not include rescue here: its cohort owner must first commit recovery while the won formation is still at the target. Returning bodies count against source recruitment capacity.

With the parent sabotage-return hook integrated, run `timeout 30s node scripts/human-front-interdiction-scenario.mjs --verify-return`. The strict extension verified all eleven survivors physically returned in 30 native seconds, retained 770 kg of actual capital, consumed carried supply, received no treasury refund, and blocked excess recruitment while returning. The test's smaller-capacity counterfactual is cloned and never alters the continuing combat state.
