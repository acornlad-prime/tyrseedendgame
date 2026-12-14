# Exact native validation and byte-verified backup

This opt-in combined command validates a completed browser download against the
current checkout's native engine, then invokes the unchanged
`backup-browser-checkpoint.py` gate **once at most**. It preserves both outcomes in
one durable local receipt. It does not run a browser, touch browser storage, advance
a campaign, change a save, or certify earned provenance or end-to-end playability.

## One command

From the intended current source checkout:

```sh
python scripts/validate-and-backup-browser-checkpoint.py /path/to/download.json \
  --source 'Browser URL and export context, without secrets' \
  --spool /existing/persistent/workspace/spool \
  --gh-config-dir /existing/authorized/gh-config
```

Use verified executor-local paths. The tool does not create, inspect, print or copy
credentials. Existing permission gates still apply. An optional
`--expected-sha256 HASH` pins the independently captured browser snapshot. Without
it, the proof concerns the supplied file, not whether the right download was chosen.

The source must be the checkout whose native behavior is intended for this save.
The native receipt records the Git HEAD when available and an actual file-content
fingerprint over `src/**` and `package.json`. HEAD alone is not proof of the executed
source: uncommitted source changes are included in the fingerprint. Source is hashed
before runtime import and after validation; a changed runtime fails the check.
The combined receipt also pins the wrapper, native validator and backup gate hashes.

## Exact identity, not repair

The wrapper first fsyncs an unchanged byte copy to its unique
`validated-checkpoint-*/export.json` and durably records its SHA-256 and byte count.
Native validation uses that copy, requires the current save schema and checks:

1. Native `restoreGame` on a detached clone equals the original parsed JSON exactly.
2. JSON serialization and parsing of that restored state preserves exact identity.
3. Native restoration of the JSON roundtrip again equals the original parsed state.
4. Elapsed time, preserved input bytes and runtime fingerprint remain unchanged.

No grant, migration, pause toggle, normalization or simulation tick is performed.
JSON identity is parsed-state identity; the byte-backup proof separately preserves
the original file's formatting, whitespace and line endings. This is a native save
compatibility check, not browser acceptance or provenance validation.

The existing backup gate receives the same preserved file with the SHA-256 made
mandatory. Its independent remote readback hash/byte count and native receipt must
match the wrapper snapshot. The original gate and remote manifest still correctly
say `restoreValidated: false`; native validation belongs only to the combined local
receipt and never changes that gate's existing backup-only meaning.

## Receipt and exit contract

Read the complete `validated-checkpoint-*/receipt.json`, also printed on stdout:

- `native`: exact restore/JSON checks, input hash/bytes, runtime fingerprint and
  source commit, or the specific failed stage/error.
- `backup`: the original gate receipt, including verified remote commit/path/link,
  SHA-256/bytes and its own child spool. This is independent of native validity.
- `cacheCleanup`: independent cache result. The wrapper never removes evidence or
  caches itself. Only the existing gate may clean its own verified disposable caches.
- `restoreValidated`: true only when native identity passed for these bytes.
- `earnedValidated: false` and `simulationAdvanced: false`: always.

Only **exit 0 plus top-level `status: "verified"`** means all three requirements
passed: native identity, byte-verified remote backup and completed cache cleanup.
Do not infer earned progression or general playability from this status.

Other statuses always exit nonzero:

- `native-validation-failed`: no backup was attempted by default. Original bytes
  remain available even for malformed JSON or an obsolete/invalid save.
- `backup-unverified`: native may have passed, but remote backup is unverified.
  A timeout/readback failure can follow a successful write. Do not retry blindly.
- `cache-cleanup-incomplete`: remote bytes **are verified**; inspect `backup` for
  the exact proof. Cache cleanup failed separately. Do not call the write unverified.
- `forensic-backup-verified`: explicitly requested forensic backup succeeded while
  exact native identity failed. This is never a restore success or exit 0.
- `incomplete`: inspect the failed stage and nested outcomes. Before invoking the
  backup gate the wrapper durably records `backup.status: "in_progress"` with
  `outcome: "uncertain-if-interrupted"`. An interruption or receipt failure can
  leave that marker even after a remote write; preserve child spools and reconcile
  remote state before any authorized rerun. No automatic write retry occurs.

If receipt persistence itself fails, stdout reports `receiptPersistence: "failed"`
and the evidence directory when available; this is not a durable success claim.
Preserve the download and all spool evidence. Native validation has a bounded
60-second timeout, adjustable with `--native-timeout SECONDS`; there are no real-time
simulation sleeps or whole-campaign runs.

## Explicit forensic fallback

If the exact save cannot pass native identity and its original bytes are useful
recovery material, explicitly add `--forensic-backup` to the combined command. The
existing gate still enforces its recognizable save-object/JSON and expected hash
checks; the flag cannot bypass them, repository restrictions, or permissions.
The combined receipt retains the failed native result and sets
`forensicFallbackUsed: true`. An expected snapshot hash mismatch always stops before
backup, even with this flag. The standalone backup-only workflow remains unchanged;
see [Verified browser checkpoint backups](VERIFIED-BROWSER-CHECKPOINTS.md).

The combined receipt is retained locally, not silently uploaded as a second remote
write. The existing immutable save/manifest backup is the only remote operation.

## Focused verification and coverage mapping

```sh
timeout 90s python tests/validate-and-backup-browser-checkpoint.test.py
timeout 90s python tests/backup-browser-checkpoint.test.py
```

The combined suite uses an explicitly authored fresh native constructor snapshot
with zero ticks, temporary local bare remotes and mocked failure boundaries. It
covers unchanged bytes/source attribution, exact native and JSON identity,
normalization/migration rejection, explicit forensic fallback, malformed inputs,
wrong hash/receipt, native timeout, missing runtime, push/readback uncertainty,
cache failure, interruption and disk failure. No immutable fixture is rewritten or
materialized broadly. No GitHub, browser, full build or campaign is run.

Mapping recommendation: classify these two scripts as checkpoint-tooling, outside
`src/` gameplay content. Map their behavior to the focused combined suite above and
the unchanged backup suite. No gameplay scenario or earned segment is newly covered.
An actual downloaded save should receive its own combined receipt when this command
is adopted into an already authorized backup workflow; do not infer that operational
check from the offline tests.
