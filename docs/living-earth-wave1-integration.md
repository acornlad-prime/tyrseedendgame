# Living Earth Wave 1 native integration

Integration base: v0.25 candidate `d320300`. Module contracts remain authoritative for their own state and exports.

## Native ownership map

- Engine manual `feed` owns its feedstock debit and material credit. Report the actual successful amount to Living Planet once, alongside the existing Biosphere report.
- Engine automatic gathering owns its feedstock debit and material credit. Living Planet reads the allocated `siteRates.gather` in its tick; do not additionally call its manual report hook.
- Forecast bounds actual gathering by the Living Planet available-feedstock quote after the existing protected habitat floor. Apply each ecology effect once to native capacity/regeneration; no separate material production.
- Native Dominion industry quote owns the common civic/player production total. Apply the regional industry modifier before splitting this one output; do not grant another civic income in a module tick.
- Native opening-reserve allocation funds Living Planet upkeep; module tick consumes the paid rate without another debit. Existing service allocation remains authoritative for energy delivery.
- Living Planet provision buffers are explicit escrow paid from existing civic accounts. Their imports and exports move the same material; held escrow enters physical material accounting once.
- Human plans spend existing campaign faction accounts. Advance agenda inspections and plans after native systems and regional outcomes. Existing military/institution spending runs first; plans reserve only the actual remaining treasury and may wait when it is insufficient. A ready paid agenda supplies the following native force-AI decision, without direct force mutation. Actor evidence records prospective observed outcomes rather than global omniscience or recreated history.
- Regional food/water/housing/industry modifiers enter the public regional-effects owner once. The module receives the unmodified base quote, preventing recursive shortages. Expiring food coverage is backed by actual daily provision consumption and changes support through one incremental ratio.
- Native command preflight runs new trust/story guards before dispatch. Any delayed gated commitment must recheck its relevant guard at completion. Render uses narrow read-only quotes, never cloned command execution.
- Story state owns scene availability and presentation only. Story choices dispatch authoritative native commands; failed commands grant no story completion or resources. Story tick follows native/regional/human outcomes.

## Save contract

Wave 1 uses outer schema 25, retaining explicit acceptance of schema 24 and all older versions. Native owners restore before Living Planet, Human Agendas and Living Earth Story. Old saves receive present-time baselines and empty prospective history; existing v0.25 Account, Incorporation, Paths and all earlier records remain intact. Current-schema saves require complete strict module state.

## Bounded proof plan

Actual native manual/automatic gathering, ecology depletion/regen, paid care without duplicate debit, civic escrow and industry conservation, actor plan budget funding, earned trust gate, duplicate outcome suppression, current reload and authentic schema24 migration. No full campaign run at this development checkpoint.

## Status

Eleven focused real-engine proofs passed together in 34.5 seconds under a 75-second external timeout: the six conservation/migration cases, actual paid civic trust and one-time aid, scoped paid project progress and suspension on withdrawal, native casualty witness and actor-funded inspection/reload, shared-edge freight, actual depletion, and an authored stop-work choice with pause/guard/reload. Fixtures are explicitly prepared and unearned; the schema24 fixture alone was emitted by the unchanged v0.25 engine. No full campaign was run.

This checkpoint wires the current story framework, not a claim that every choice in all 48 scenes is executable. Remaining typed native adapters and their read-only feasibility quotes are tracked by the framework owner; unavailable adapters remain visibly disabled. Existing v0.25 candidate/public branches remain untouched.

Focused module/physical regression initially passed 90 of 91 cases. Story follow-up `ba2012a` reconciled the final-content discovery fixture and added exact fate-variant coverage; all 14 focused story cases then passed (the other 78 module/physical cases had passed unchanged). Independent Earth-setting then engine imports, shared native syntax, and whitespace checks pass.
