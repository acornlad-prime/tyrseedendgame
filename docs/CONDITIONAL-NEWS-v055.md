# v0.55 conditional world news

Status: published as v0.55.0. Editorial/native and desktop pixel reviews accepted; all 15 browser checks and exact source/build release verification passed.

## Content and player experience

The authored catalog contains 200 ordinary-world pieces and 200 reactions to the organism: 28,362 body words in total. Each pool contains 50 expanded articles (100–180 body words) and 150 briefs (35–65 words). Headlines and regional substitutions are not counted as extra stories. The JSON catalog retains editorial conditions alongside the prose; the small runtime index contains only eligibility metadata.

Ordinary pieces establish fictional civic events in the game's 2040 setting: elections and coalition compromises, labor and industrial policy, borders, climate adaptation, culture, science, domestic life and unequal access. These events do not alter simulated money, population, military strength or material. They do not require a separate museum, parliament or newspaper simulation. They do require the named locality and relevant regions to remain viable. The current regional model is deliberately conservative: a continental loss can suppress ordinary stories in otherwise unmodeled cities. This is not a claim of street-level geography.

Reactive pieces require an actual human observation, delivered report, witnessed custody, inspection, or participating human operation. A hidden capability purchase alone never authorizes an article. A reported missed return establishes missing people, not death or the organism's location. Ocean reporting uses an actual coastal witness or participating formation's origin, not imaginary ocean residents. Exposed captive processing can freeze a direct report only after the real person debit, with an active supplied local human feeding patrol and its fresh harvest contact (or an existing same-site civic observer), a surviving publishing origin, and no concealed/covert operation. A single observed debit of at least 100,000 people also qualifies as catastrophe evidence; the system does not infer accumulated deaths from unobserved earlier work. Reporting about a lost place can survive through a real external reporting source. Every reactive entry declares whether its prose requires people at the event location: 132 local-premise articles do, while 68 external-response/aftermath articles can report from elsewhere. An inhabited event site is not interchangeable with a surviving publisher. Known named communities use their own census; anonymous regional events require surviving population and unconsumed ground. Named reporting outlets have explicit publisher-region restrictions. These rules also remove contradicted current headlines without erasing their original archived wording.

## Publication and reading

- First ordinary story becomes eligible at 10 game seconds; subsequent ordinary issues are spaced by 120 game seconds. Reaction checks use a separate 30-game-second cadence.
- Reactive topics rotate rather than draining one category. Each exact evidence receipt can support at most three articles. Every catalog ID publishes at most once per life.
- The headline rotates every 12 wall-clock seconds, independent of the selected simulation speed. Hover, keyboard focus, manual pause and reduced-motion preference stop automatic rotation.
- Clicking a headline opens the complete article and stops ordinary advancement, next-event advance and project waiting. Closing the reader does not automatically resume the life.
- Every published article, not just clicked articles, is saved to the World news journal in Chronicle. A report's ID, full text, source, evidence time, publication time and read state are shared across ticker, reader and archive.
- A contradicted or expired report leaves the current ticker. Its dated archival text is not silently rewritten. Current headlines expire after 300 game seconds; pending source observations expire after 1,800 game seconds.
- News is reader-facing reporting from the human world, not new intelligence delivered to an organism without language or contact.

## Persistence and cost

Old saves without this owner start an empty publication history at their current native time; they do not invent past news. The history is bounded by the 400 unique catalog IDs. Public battle-observation receipts are separately bounded to 128. Ordinary native quartersteps use only the next-publication timestamp guard; prose is not scanned every tick. The report projection exposes a compact count/unread/current-ID summary, while article text remains in the saved owner and static catalog.

## Acceptance boundaries

Focused checks cover condition truth, exact publisher and source families, reachable metadata, narrative lengths and uniqueness, ordinary-region suppression, read state, old-save defaults, and immutable archived text. Reachability diagnostics use explicitly authored owner-shaped evidence; they do not claim all 400 stories occurred in one earned campaign.

Desktop inputs comprise a real 140-second fresh opening, a public read-state derivative, and a separately earned v0.54 terminal state with explicitly authored historical news only. That last input tests suppression/archive behavior; it is not a new campaign or ending claim. The browser checks selected 1×/10× headline dwell while native time is paused; those checks are not active simulation-speed measurements.

The completed paired synchronous comparison measures the news delta against the sealed v0.54 source on the same earned state, including separately declared 100- and 400-article authored-history stress cases. It does not replace or relabel the previous browser performance evidence. Parent review accepted the actual ticker, Amazon reaction reader, and unseen-article journal screenshots from run 40550473344. That run passed 13 checks before a case-sensitive test expectation rejected the existing uppercase “PUBLISHED” label; stale-archive and reduced-motion acceptance then passed in run 40552918990, preserving the original 13 checks without rerunning them. The two-check resume took 23.684 seconds. No runtime correction was required for that test mismatch. The existing release verifier accepted all 15 exact-source checks; evidence is preserved in `docs/qa/world-news-v055/`.

The same-input comparison against v0.54 used 10 cold and 10 warm reads per arm for each of three cases (empty news, authored 100 articles, authored 400 articles), plus 100 actual native quartersteps per arm. Native tick median was 23.068 → 23.810 ms; p95 was 35.752 → 32.802 ms. Combined warm getView/view-JSON/save-JSON medians were 193.76 → 185.11 ms (empty), 185.11 → 180.32 ms (100), and 163.58 → 161.85 ms (400). At the cap, save serialization was 7.70 → 10.15 ms. The small mixed-direction differences are not evidence of a general speedup. These are synchronous diagnostics, not browser latency, FPS, or sustained 10× certification. All non-news authoritative owners remained equal through the native comparison. The earlier pre-locality sample is preserved with its original source and is not substituted for these final results. See `docs/qa/v055-news-inputs/impact.json`.

## Publication

v0.55.0 is live at <https://acornlad-prime.github.io/tyrseedendgame/>. Main was fast-forwarded to `c1a6aadcd22be6a4a396d6abf68e0779d63a8b6f`; deployment `40555310863` passed build, completed-evidence verification and Pages deployment. Fifteen live files match the sealed build byte-for-byte, including the index and manifest, ticker/reader/catalog/index, app, both workers/shared chunk and affected native owners. `docs/qa/live-v055-verification.json` records the exact hashes and time. This receipt is backed up on the development branch without triggering another unchanged deployment.
