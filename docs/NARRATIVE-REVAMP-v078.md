# v0.78: focused prose revision

## Delivered scope

This is a bounded revision of 30 passages, not a claim to have rewritten the whole game or consumed a million tokens.

- Eighteen creature passages: all three variants for cortex, senses, predation, repair, consumption and incorporation. More attention to physical anatomy, less repetition of abstract material/identity statements. Consumption and incorporation remain retrospective and distinct; no identities, senses, attacks or outcomes are added.
- Twelve geopolitical reports: G077003, 004, 006, 007, 009, 012, 013, 015, 024, 029, 030 and 031 are superseded by corresponding G078 IDs. The concrete decisions concern reconnaissance secrecy, defense procurement and joint command, Pacific reception, Congolese transport, European reception funding, rescue resources and reciprocal North American refuge terms.
- Independent editorial review was applied before final validation, removing author-facing disclaimers and several remaining abstract endings.

The new political positions remain fictional 2040 developments within the worldlines documented in `GLOBAL-POLITICS-V077.md`. This revision did not conduct new current-affairs research. Nothing in these articles is a new diplomatic, transport, population or military simulation effect. Existing receipt gates and geography are copied unchanged.

## Archive and identity

The v0.77 source catalogues are unchanged. Revised news has new article IDs so exact old saved text remains valid. An earlier edition already published in a life suppresses publication of its replacement; an editorial revision cannot supply another report from an old event. Source publication budgets and exact-text validation remain enforced for the retired v0.77 reports. Worldline links continue to identify related reports already published in the same life.

Creature source/passage/variant identities and native dates remain unchanged. Revised `contentId` values distinguish the eighteen new renderings. The other 42 creature passages and 19 geopolitical articles remain unchanged. Active inventory remains 60 creature passages and 31 geopolitical articles.

## Validation

Passed:

- Production build (`npm run build`), release 0.78.0.
- 36 directly affected checks: `tests/prose-v078.test.js`, `tests/creature-horror-v077.test.js`, `tests/world-geopolitics-v077.test.js`, and `tests/news-revamp-v077.test.js`.
- Exact changed-module content-to-test mapping and `git diff --check`.

Limits:

- The cloud-local Chromium launch failed before rendering: `process_singleton_posix.cc: socket() failed: Operation not permitted`. A sanctioned escalation attempt encountered the same restriction. No screenshot, responsive-layout or browser-interaction pass is claimed. `scripts/prose-browser-v078.mjs` contains the focused authored smoke to run when that environment prerequisite is available; it is not production release acceptance.
- An additional run of `tests/campaign-checkpoint-catalog.test.js` had three passes and five failures: proposal, stellar consent, probation and mass-arrival fixture restoration, plus the old warfare scenario-mapping expectation. These failures are outside the revised prose boundaries and were not repaired or certified pre-existing in this task. No old campaigns or immutable fixtures were regenerated.
- No fresh campaign, full historical suite, native pacing run, GitHub browser checkpoint or live deployment was performed for this development backup. Existing v0.77 release acceptance is not reused as v0.78 evidence.

## Usage experiment

The coordinating conversation recorded the baseline at 18:30:05 UTC as **50% used / 50% remaining**. This is an account meter, not a task token count. The final meter will be reported separately after the development backup. Work was directed at the changes above rather than artificial token consumption; no measured million-token claim is made.
