# Direct player-memory backup

The game offers Show / copy save independently of downloads. Save to GitHub is also implemented, using a local same-origin bridge and **ordinary authenticated Git**, not the stopped `github.update_file` route or GitHub Contents API. No credential is embedded in the game, copied into source, or created by this feature.

## Public game and setup

GitHub Pages is static: it cannot run ordinary Git or reuse the assistant's GitHub connection. Its Save to GitHub dialog explains setup instead of claiming that a button has uploaded anything. It never contacts localhost from Pages or requests cross-origin/private-network permission.

On a computer with Node.js 22+, Git, and an already working repository sign-in:

1. Keep an up-to-date source checkout of this project.
2. Create or select a **separate clean backup checkout** of `https://github.com/acornlad-prime/tyrseedendgame.git`. Do not use a checkout with ongoing edits.
3. From the source checkout, run:

   ```sh
   node scripts/github-save-server.mjs --backup-checkout /absolute/path/to/clean-backup --github-cli
   ```

   `--github-cli` uses `gh auth git-credential` per command without changing global credentials. Omit it if ordinary Git already has an authorized credential helper. If authentication needs creating or expanding, stop and obtain the required user authorization; this script does not sign in or mint credentials.
4. Copy the full text from **Settings → Show / copy save** in the public game. Open the printed loopback `/backup` address, paste the text, and choose **Review GitHub backup**, then **Save this memory**. This path does not require a downloaded file, import the snapshot into a simulator, or change browser save storage.
5. Keep the terminal open until the dialog says it has read back the exact bytes. The receipt links to the immutable GitHub commit and shows its SHA-256 checksum.

The bridge also serves the game at `/`. If playing there, its Save to GitHub button works directly. The loopback game has separate browser storage from Pages; it will not silently access a life stored on the public origin. `--dist` serves an existing built game instead of source. `--port 4174` selects the loopback port; the bind address is always `127.0.0.1`.

## Destination and recovery

- Fixed repository: `acornlad-prime/tyrseedendgame`.
- Fixed existing branch: `development/connected-pacing-v043`. No new remote branch, force-push, main update, or deployment.
- Current memory: `player-saves/manual/latest.json`.
- Original damaged memory: `player-saves/manual/original-memory.txt`, preserving its UTF-8 text without repair or normalization. Choose the original-memory box on the paste page. Pasted recovery text also requires the source checksum shown by Show / copy original, so clipboard normalization is detected before upload. Alternatively select its existing file; the bridge preserves its UTF-8 BOM and line endings. Manual textarea edits can normalize line endings and will fail a mismatched source checksum.
- Anyone who can read this repository can read the saved game and its player-entered names. The dialog discloses this before sending. Previous versions remain in Git history.
- Identical remote content is verified without another commit or push. New snapshots use a detached temporary worktree; the supplied checkout's current files and HEAD are unchanged. Ordinary local Git raw-object/index/tree commands bypass text conversion and clean filters. Exact index bytes, commit bytes and the single changed path are checked before any push. Tags, mirror mode and submodule pushes are explicitly disabled, regardless of local Git configuration. Commit messages have no checkpoint workflow marker.
- If upload outcome is uncertain, the bridge persists a pending receipt under the backup checkout's ignored `.qa/github-save-bridge/` and retains its commit locally. The dialog offers **Check previous upload**, which reads GitHub without pushing another copy. A restarted bridge can continue verification. Never repeat an uncertain upload manually.
- If another change reaches the branch first, the normal fast-forward push can be rejected. No force-push or automatic overwrite retry occurs. A verified unsuccessful upload can be retried by the user. Existing browser memory is untouched.

## Security boundary

The server accepts only its exact `127.0.0.1:port` Host, rejects cross-origin and cross-site API requests, supplies no CORS allowance, and requires a fresh process nonce plus same-origin Origin on writes. It exposes only approved game assets, not repository internals, scripts, or credentials. It has a 64 MiB UTF-8 snapshot limit, validates current-save shape, and keeps damaged-original recovery separate. The browser and backend independently compare SHA-256 after remote readback. Existing credentials stay in Git's authorized helper.

A browser dialog close does not cancel a Git push already started. Reopen the dialog and use pending-upload verification when required. A terminal/network interruption is not reported as success. A new hosted authentication service or lasting credential grant is separate setup, not part of this implementation.

## Focused validation

Run only these affected checks, not the full historical campaign suite:

```sh
timeout 90 node --test tests/github-save-git.test.js tests/github-save-server.test.js tests/github-save-client.test.js tests/github-save-page.test.js
```

The Git tests use a disposable local bare repository with the network transport replaced. They exercise real Git commit, fast-forward push, remote fetch/readback, history, duplicates, failure and restart recovery. Regressions cover BOM/CRLF under autocrlf, tracked/global text attributes, clean filters, working-tree encoding, pre-push index/commit mismatch rejection, and local tag/mirror/submodule-push configuration. They do **not** claim a live GitHub upload or GitHub sign-in. Server tests cover origin/nonce/Host, static-file isolation, current/original input including BOM and CRLF, paste-page assets, and HTTP failure cases. A companion save-export browser recipe is supplied for Settings, recovery text and the standalone backup page. It has not completed in this workspace; see `qa/save-transfer-2026-11-05.md`. This feature changes persistence UI, not gameplay rules, and needs no campaign continuation or old-save sweep.
