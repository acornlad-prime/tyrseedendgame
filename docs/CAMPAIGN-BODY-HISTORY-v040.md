# Living network and remembered places: v0.40 integration

This is a read-only projection, not another source of resources, people, damage, territory or consent. No save version or migration is required. Existing life-body landmarks/scars, feeding-front delivery and paid-growth records, and public community cases provide bounded history. Completed or lost native work remains remembered only while its owner retains that record; this view does not invent provenance after archive compaction. Mixed reserve delivery never identifies a particular person as an organ.

## Hooks

- After forecast, presentation and communityHunting projection are available: `view.campaignBodyHistory = campaignBodyHistoryView(s, view)` (import from `campaign-body-history.js`).
- `campaignBodyHistoryPanel(view.campaignBodyHistory)` in the selected-place or body inspection surface. Navigation uses existing `body` and `map` tabs and `data-inspect-site`; no new command dispatch.
- Pass `campaignBodyHistoryView: currentView.campaignBodyHistory` into both renderMap branches and add `.signature` to the map cache key. The renderer already consumes this projection.
- Include `src/campaign-body-history.css` in the established stylesheet pipeline.

The selected inspector distinguishes finite local food, undigested raw prey, usable reserve, measured import/export and recoverable wreckage. Net metabolic rate plus native transfers is explicitly projected, not credited. Functional groups use installed organ counts; overlays shrink/change when organs disappear, retain wounds and birthplace, and never imply that node radius is a territorial footprint. Flow arcs are logical supply transfers, not a claimed geographic route. They exist only for positive native transfer rates. Pause and reduced motion disable animation. Native interruption removes the matching transfer, without disabling unrelated bodies. Population is never inferred from anatomy.

## Test mapping and reusable boundary

`tests/campaign-body-history.test.js` contains an authored reusable two-body boundary with real-owner-shaped material stores, completed feeding-front delivery, paid growth cost, remembered birthplace/wound and active forecast transfer. Branches: live connection, cut transfer, lost source organs, ruined source, hidden remote endpoint, pre-emergence, pause, and dense history. These are projection invariants, not earned gameplay, fresh campaigns, pacing results or a browser run. `tests/campaign-map-ui.test.js` preserves existing front overlays/fog/selection and dense gateway behavior.

Exact maintenance mappings to add for all three new src files and the changed visuals module: focused test `tests/campaign-body-history.test.js`; exemption reason: read-only derived projection with authored native-owner boundary; no save state or command, so no new campaign milestone exists. Existing visuals mapping must be preserved alongside this focused test.

Remaining release-level acceptance owned by integration: render exact final runtime on desktop and 390px mobile through the approved cloud/CI browser path; verify inspector placement, native navigation and map cache refresh. No browser was launched by this worker.

The CI-only `scripts/campaign-command-browser-smoke.mjs` now supplies five v0.40 screenshot checkpoints per 1440px/390px viewport: selected native network stores and birthplace, actual positive circulation and installed anatomy, blocked final undertaking, distinct feeding surfaces, and one paid native refit. It reuses only the immutable authored `pressureCampaign` and `swarm` boundaries. Preflight verifies positive native transfers, differing capacity quotes, actual affordable refit and unmet finale guards; UI checks compare selected reserve to native state, require one canonical panel, forbid horizontal overflow, and compare refit costs/job/person counts to the public engine action. This does not grant morphology completion, finale readiness or campaign milestones. `--preflight-only` validates inputs without launching a browser; screenshots require the release CI run.
