# Versioned release UI inputs

The ordinary `npm run test:browser` gate imports committed ready-made native
snapshots. It does not play prerequisite campaigns or silently regenerate saves.
The visible UI actions, exact native-outcome comparisons, exports/reloads, and
desktop/mobile scenario coverage are unchanged. A browser pass is still required
at the normal release checkpoint; a fixture check is not a browser or campaign pass.

## Quick checks

- `npm run fixtures:ui:check` checks archive and per-fixture hashes, save schema,
  source compatibility, native restore, existing paid-action contracts and
  migration/service invariants. It never constructs prerequisites.
- `node scripts/hunger-browser-smoke.mjs --fixtures-only` also writes ready-made
  imports under ignored `browser-results/`, without opening a browser.
- After intentional runtime, harness, helper or release changes, run
  `npm run fixtures:ui:revalidate`. This checks existing snapshots against the
  current engine and refreshes only `compatibility.json`. Commit that attestation
  with the source change. It does not rewrite construction provenance or saves.
  An invariant failure requires investigation, not a blind compatibility bypass.

## Explicit construction coverage

- `npm run test:fixtures:construction` runs the original prerequisite builders,
  then compares their complete states and metadata with the committed snapshots.
  This is an explicit, potentially slow native test, not part of each UI run.
- `npm run fixtures:ui:generate` intentionally replaces the fixture bundle after
  a schema change, revised scenario or legitimate native-construction change.
  Review the manifest and run the quick check afterward. Use an external timeout
  (for example `timeout 15m npm run fixtures:ui:generate`), and retain stage timings.
  Completed stages are checkpointed under ignored `.qa/`, keyed by the source
  fingerprint. If interrupted, `npm run fixtures:ui:generate -- --resume` reuses
  only checksum-verified completed stages for those exact inputs. Do not delete
  the checkpoints or repeat completed prerequisites after a timeout. A source
  change deliberately invalidates resumability. Do not run construction merely
  because CSS or navigation changed.

## Provenance and scope

`tests/fixtures/release-ui-v1/` contains a compressed JSON bundle, an immutable
construction manifest and a separate source-compatibility attestation. Complete
fixture objects preserve action payloads, source proofs, population censuses,
checkpoint hashes and setup descriptions, not just game state. SHA-256 binds the
archive, decoded bundle and each fixture. Manifest format and native save schema
are independently versioned. Source fingerprints are content-based, so a
cherry-pick does not invalidate unchanged sources.

These are test inputs, not proof of a fresh earned campaign. Most are deliberately
prepared native scenarios; the regional correspondence case derives from the
existing committed canonical cooperation regression checkpoint and is labeled
separately. Existing original v0.22 and earned v0.23 migration inputs remain
separate, with their original provenance checks. Do not add player saves,
development playthrough journals or newly collected campaign checkpoints here.

Missing, altered or obsolete bundles fail before browser startup. No command
silently treats stale fixtures as compatible, and no successful fixture check
claims browser checks or full-campaign acceptance.

## Initial adopted bundle and native normalization

The initial bundle adopts 52 already-persisted prepared states from CI run
39643694363. That UI run failed at navigation; its states are not browser-pass
proof. Original state-byte hashes are recorded. Action and display metadata was
authored from the fixture definitions and current public projections, then checked
against native contracts; it was not present in those original CI artifacts.

If an intentional runtime normalization changes otherwise valid native saves,
`npm run fixtures:ui:migrate` uses `restoreGame` explicitly and reruns invariants.
It retains the prior archive and manifest under `origins/<bundle hash>/` and records
per-state before/after hashes, source fingerprint and migration method. It never
modifies the original provenance or claims the normalized inputs were newly
constructed. Review changes, then commit the new bundle and attestation. A failed
invariant is a blocker, not permission to remove the check.
