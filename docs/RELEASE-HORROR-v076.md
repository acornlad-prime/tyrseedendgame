# v0.76 release checklist

The expansion adds 480 standalone reports, 48 investigations with 192 installment texts, and 120 anatomical continuations attached to 60 existing stable body records. The 792 new texts do not revive deprecated companion/civic progression. Counts are authored inventory, not browser or publication claims.

Current status: all 792 new texts independently reviewed; frozen source accepted with 178/178 directly affected checks passing. Frozen source/content verification, deterministic build and the 16-case preflight pass. The first direct GitHub CI attempt passed all 16 browser cases in 43.5 seconds, with 72 screenshots and no runtime errors. Both release-verifier entrypoints pass. Independent review accepts all 72 screenshots and 220 evidence artifacts with no blocking defect. Published at main `d0fa5b20ae6022c59fc871739ada8af99e5f3965`; Pages run `42422472598` succeeded. All 22 checked live files match the accepted build exactly. The publication receipt is `docs/qa/horror-release-v076/publication-receipt.json`. The source acceptance receipt is `docs/qa/narrative-v076/source-acceptance.json`; the preflight identity is `docs/qa/horror-release-v076/preflight-identity.json`.

## Evidence boundaries

- Authoring: the four reporting JSON batches, investigation JSON/runtime definitions and body continuation source are independently reviewed before freeze.
- Packaging: `scripts/horror-news-catalog-v076.mjs` checks deterministic mirrors; `scripts/horror-content-audit-v076.mjs` audits exact counts, distinctness, stable identities and inventory hashes.
- Integration: focused news, causal-chain, body projection and release-gate tests cover changed behavior and safeguards.
- Rendering: sixteen desktop/phone authored finite cases exercise the shipped renderers and current news-save roundtrip. All three installments of each tested ending are actually visited and independently captured. This is not an earned campaign.
- Publication: exact frozen source/build/recipe identity, real GitHub CI execution, independently reviewed screenshots, remote-head verification, evidence-only promotion and live deployment verification remain required.

The detailed recipe and resume contract are in [the v0.76 acceptance README](qa/horror-release-v076/README.md). v0.75 sources, recipes and accepted evidence remain intact; their acceptance is not reused to satisfy the new release.
