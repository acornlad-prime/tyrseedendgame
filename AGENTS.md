# Long Hunger development

## Testing

- During edits, run only the focused tests for the changed module and a small directly affected integration set.
- Do not run `npm test`, `node --test tests/*.test.js`, or the full historical suite as a routine validation step. The user explicitly requested that testing be pared back.
- Use an external timeout and immediate output for potentially long tests. Fresh full-campaign runs require a specific purpose; default to the committed genuine earned-continuation launcher for migration/ending checks.
- Old fixtures that fail before reaching the changed behavior are not a reason to spend hours migrating unrelated tests. Report the exact distinction and continue the requested feature work.
- Run combined browser/save/route acceptance at coherent release checkpoints. The subsequently authorized v0.45 acceptance may run the bounded recipe once in this cloud workspace using its installed Chromium, with explicit cloud-local provenance, exact source/build/input hashes and actual screenshot/timing evidence. This is not the user’s desktop and must not invent CI identifiers. Reuse accepted evidence rather than rerunning completed checks solely for a CI label. Pending workflow-permission expansion remains a separate external gate; local QA does not authorize pushing blocked workflow changes.

## Work ownership and delivery

- Use ONE permanent remote test/development branch: `development/connected-pacing-v043`. Reuse it for later work despite its historical version name; never create a release-specific development or check branch. Publish reviewed coherent heads to `main`. Agree disjoint file ownership before parallel edits; local worktrees do not authorize additional remote branches.
- Preserve authoritative material and population ledgers. New features must change actual behavior and costs; a displayed flag or disabled action is not completed gameplay.
- Keep UI copy plain, progressive and compact. Avoid technical source identifiers in primary player-facing text.
- Commit coherent work frequently so source checkpoints can be backed up. Separate authored, implemented, integrated, exercised and published status.
- The approved full expansion is in docs/LIVING-EARTH-EXPANSION.md; current gaps are in docs/LIVING-EARTH-PROGRESS.md. Do not stop after a single milestone while approved work remains.

## Campaign test maintenance (standing requirement)

- Every new or changed gameplay system must add or update its reusable checkpoint/segment scenario and content-to-test mapping in the campaign testing catalog. If no existing scenario applies, add one or document a specific coverage gap; never silently imply coverage.
- During feature iteration, run affected checkpoint-to-milestone segments, not full fresh campaigns. Reuse immutable versioned starting states and branch into separate output directories. Preserve hashes, source/version provenance, and whether a checkpoint is earned, assisted, or authored.
- Keep functional and pacing modes separate. Functional tests may use explicitly recorded exact-deficit resource assistance, but never grant population, consent, completed construction, travel, support windows or endings. Unassisted pacing checks must reject assistance and report native elapsed time separately from compute time.
- Advance native simulation without real-time sleeps or per-tick UI rendering; stop at decisions, requested milestones, failures, stalled progress, or explicit budgets. Do not skip native microsteps or assume larger time jumps preserve the rules.
- Update fixture compatibility deliberately when content changes; do not automatically reconstruct campaigns on a normal test run. Run construction/provenance checks separately from UI and functional regression checks.
- Old-save migration and broad cached-import sweeps are optional, not release gates. The user explicitly removed the mandatory 52-save compatibility sweep on 23 October 2026. Validate only the fixtures and current-save flows actually used by the changed feature and focused browser scenario. Do not reconstruct old campaigns or repeat broad compatibility checks to publish unrelated UI or pacing work. New automatic dialogs and changed timed actions must be reflected in the specific scenario that exercises them.
- Preserve safe checkpoints on termination. Surface the exact blocker instead of repeatedly retrying failed actions or continuing a stalled run. Independent native scenario outputs may run concurrently only within a bounded resource budget; they do not require additional GitHub branches.
- All testing for this project is cloud-only unless the user explicitly changes that instruction. Do not resume a canceled campaign without permission.
- For GitHub backups use supported ordinary file/tree-content uploads. Do not call the create_blob function. Preserve existing approval requirements; do not reroute unresolved approval gates.

## Current development direction (21 October 2026)

- Complete the approved batch in docs/LIVING-ORGANISM-SYSTEMS.md across all existing approaches, including its linked crises, before narrowing future feature work.
- After that batch, focus new development on the devouring swarm. Keep every other approach playable; preserve fixes and compatibility, but do not expand those paths without a new user instruction.
- Run relevant code/unit/integration checks before pushing. The GitHub release gate is build plus bounded cached-save browser acceptance and deployment, not a repeated broad code-suite gate. Preserve explicit optional diagnostic tooling.
- For uploads use GitHub Contents API file create/update operations. Do not use create_blob, create_tree, or tree entries with a type:blob payload. Prefer stable checkpoint paths with recoverable Git history. Do not delete immutable archived fixtures or break their references to obtain stable paths; preserve provenance deliberately.

## Latest upload-method restriction (24 October 2026)

- The subsequently approved GitHub CLI sign-in now supports ordinary authenticated Git. Use a separate clean backup checkout, verify the exact repository and current remote head, snapshot only coherent intended files, and push fast-forward to the existing permanent branch. Use the approved per-command credential helper without copying or printing credential files, changing global credentials, force-pushing, or including authentication storage in any source/archive. Development continues independently while the backup worker owns that external operation.

- The user explicitly stopped use of `github.update_file` for future backups after the completed approval-delayed operation. Do not use that method again or silently fall back to it. Inspect an already-authorized alternative such as existing authenticated ordinary Git push, without creating credentials, expanding persistent access, or bypassing any pending/denied action. Keep the same permanent branch. If no permitted route exists, report that exact limitation while local development continues. This latest restriction overrides older Contents API method guidance below; completed backups remain valid.

## Permanent branch workflow (24 October 2026)

- A pending or approval-blocked backup must not freeze independent development. Before a potentially blocking upload, preserve local checkpoints and assign any independent coding, focused checks or earned continuation to a worker. Pause only the affected external operation; never duplicate an uncertain write, bypass its gate, or launch a second copy of a running campaign. The lead must report the exact upload status while unaffected work continues. This records the user's explicit correction on 24 October 2026.
- Back up approved source and checkpoints on `development/connected-pacing-v043`, the one permanent test branch. Do not ask again for ordinary approved uploads. Respect actual tool gates and never promise that an external approval system cannot prompt.
- Trigger one bounded browser check by an ordinary push to that same branch through `.github/workflows/checkpoint.yml`, only after the complete source, earned fixtures and assertions are reconciled. Upload the batch through the approved ordinary authenticated Git fast-forward workflow without a marker; verify the remote files and relevant native preflight first. Only the final coherent checkpoint commit message starts with `[lh-checkpoint] ` (for example, `[lh-checkpoint] v0.45 earned desktop ready`). Never use the prefix on intermediate per-file writes, routine backups or evidence-only updates. Unmarked pushes create skipped workflow entries, run no build/browser jobs, and cannot cancel a live checkpoint.
- Keep the same permanent-branch PR open for review and publication. Do not close/reopen it to trigger future checks: the unchanged `pages.yml` still reacts to PR opening/reopening, which would duplicate the marked-push check. Explicit workflow dispatch with `checks: campaign-browser` remains an intentional fallback, not a second run for the same checkpoint. Preserve the user's failed/unreached-only resume restriction rather than repeating completed checks. Do not create another branch.
- The additive checkpoint workflow uses the same build/browser job bodies and exact pushed source SHA, has separate concurrency, and has no deployment job. Leave the accepted `pages.yml` bytes unchanged while promoting its source/build-locked release evidence. Main continues using that existing verifier/deploy path without repeating acceptance. Prepare any later changes to accepted workflow or recipe fingerprints before their own future evidence checkpoint, never silently reuse mismatched evidence.
- Preserve the completed source/build-locked browser evidence on that branch, then fast-forward `main` after verifying its expected head and unrelated changes. Main verifies that evidence and deploys without rerunning the browser. Do not delete existing branches without instruction.

## Browser export backup completion gate (6 November 2026)

- After a completed browser save download, run `scripts/backup-browser-checkpoint.py` using that exact local file and the existing authorized Git credentials. See `docs/VERIFIED-BROWSER-CHECKPOINTS.md`. This is the normal assistant-side backup workflow; the user should not have to inspect GitHub manually.
- Only exit 0 with `status: "verified"` permits a backed-up claim. Preserve the receipt's remote commit, path, SHA-256 and byte count. A successful push alone is insufficient. On any failure retain the download/spool, report the blocker, and do not claim completion or blindly repeat an uncertain write.
- The gate adds immutable content-addressed exports to the existing permanent branch and independently fetches remote bytes. It does not advance campaigns or certify restore compatibility. Never conflate byte-verified backup with a playable/earned checkpoint; continue separate applicable restore checks.
