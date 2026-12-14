# Verified browser checkpoint backups

Run the assistant-side gate after every completed browser save export, before calling
that checkpoint backed up. It makes the commit, pushes it, downloads the remote
content into an independent object database, and compares exact bytes and SHA-256.
The user does not need to look up the file on GitHub.

This is an assistant workflow, not a background browser uploader. It does not start
or advance campaigns, read browser storage, or export the game for you. The browser
must first finish its ordinary Download save action; pass that exact downloaded
file, not text reconstructed from screenshots or a selected fragment.

## One command

From the source checkout, using the existing authorized GitHub CLI sign-in:

```sh
mkdir -p /workspace/scratch/fdd83f03dfdd/verified-checkpoint-spool
python scripts/backup-browser-checkpoint.py /path/to/completed/download.json \
  --source 'Browser page URL and short export context, without secrets' \
  --spool /workspace/scratch/fdd83f03dfdd/verified-checkpoint-spool \
  --gh-config-dir /workspace/scratch/fdd83f03dfdd/.gh-auth-private
```

The workspace and existing credential-directory paths above describe this cloud
workspace, not a portable default. Supply verified paths for another executor.
Never read, print, copy, commit or create credential files. If an independent
snapshot hash was captured, add `--expected-sha256 HASH` to reject a wrong download.
Without that option the gate proves the supplied file's remote byte identity, not
that the operator chose the correct browser snapshot.

## Success contract

Only exit code 0 **and** JSON `status: "verified"` mean backed up. The output and
spool `receipt.json` contain the exact remote commit, content-addressed path, byte
count, SHA-256 and commit-pinned GitHub link. Preserve the receipt with the task
record. The spool contains an unchanged copy of the export even if the network
fails later. After verification it also retains the exact remote manifest. The
export, manifest and receipt are flushed to disk before cache cleanup. No success is emitted merely because a push returned successfully.

A byte-verified backup is not proof that the game can restore it. The receipt says
`restoreValidated: false` deliberately. Keep restoration/migration checks separate;
do not call a save playable or earned based solely on this receipt. Invalid saves
can still be valuable forensic recovery material.

## Failure contract

A nonzero exit and `unverified` means do not claim remote backup success. If remote
verification succeeded but disposable cache cleanup failed, the receipt instead
retains `status: "verified"`, records `cacheCleanup: "incomplete"` and the cleanup
error, and the command still exits nonzero. Report that distinction explicitly. Keep the
original download and spool, report the failed operation, and continue independent
work. There is no automatic write retry. A push timeout or readback error may mean
the write already happened. A later explicitly permitted rerun first fetches the
remote and detects the same hash path, verifying it without a duplicate commit.
Honor actual authorization denials; do not reroute them through this script.

The tool allows only `acornlad-prime/tyrseedendgame` and always targets the existing
`development/connected-pacing-v043` branch. It never force-pushes, creates another
remote branch, resets a checkout, deploys, changes workflows, or uses the marked
checkpoint CI commit prefix. Concurrency is handled by ordinary fast-forward push
rejection. Coordinate writers; rerun from the new remote state only after checking
the previous outcome. Existing trees are preserved and checkpoints use immutable
SHA-256 directories. Identical exports are idempotent; different exports retain
both saves. No retention deletion is performed automatically.

Bare partial fetches and index/tree edits avoid checking out the large repository.
Use persistent workspace storage for `--spool`, not the small `/tmp` volume. Each successful run automatically removes only its own `writer.git` and
`remote-verifier.git` caches after durably recording remote verification and
checking the preserved export hash, size and manifest. The export, manifest and
receipt are never deleted. Failed, uncertain or interrupted runs retain all
evidence, including caches. The tool never scans or prunes other runs. Unexpected
cache symlinks or mismatched evidence block cleanup. Thus normal successful
checkpoints retain only small recovery artifacts rather than hundreds of megabytes
of reproducible Git objects per checkpoint. No background watcher or credential
service is installed.

## Focused verification

```sh
timeout 90s python tests/backup-browser-checkpoint.test.py
```

The offline suite creates temporary local bare remotes. It checks exact byte
preservation, retention, retry idempotency, invalid input/hash/remote rejection,
push rejection, unavailable verification, and corrupt readback. Local test mode
cannot target a network URL. It does not touch the active campaign or GitHub.
