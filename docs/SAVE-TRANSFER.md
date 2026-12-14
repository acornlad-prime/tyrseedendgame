# Copy a complete memory without downloads

Open Settings and choose **Show / copy save**. The dialog takes one fixed snapshot. It does not import a save or change the current life. Settings keeps time paused as before.

- **Copy whole save** sends all JSON to the clipboard, regardless of the displayed part.
- If clipboard access fails, use **Select shown text**, then your device's Copy command.
- Large saves initially show 16,384-character parts. Copy every part in order and join them without adding labels, spaces or newlines between parts. Each part is only a fragment of the JSON.
- **Show the whole save at once** exposes the entire text if your device can handle it.
- Under **Check your copied save**, paste the complete assembled copy. A successful check compares every character, not just whether the JSON parses. The text is never imported.
- Or choose **Check a saved file** for a byte-for-byte check. This preserves verification of originals with BOM or CRLF line endings that text boxes may normalize.
- **Transfer details** gives the filename, UTF-8 byte count and SHA-256. A hash unavailable in a browser does not disable the exact-copy check.

An ordinary download now says it was *requested*, not that a file was saved. If the download connection fails, keep the existing game session open and use the copy route.

If an original contains invalid Unicode, UTF-8 conversion cannot preserve it exactly. The dialog keeps its original text visible for diagnosis, warns about the loss and withholds a source checksum or an exact-file success claim. Keep that session open while arranging recovery.

On the recovery screen, **Show / copy original** preserves the original stored text, including malformed JSON. A successful copy check proves the text matches, not that a broken original is repaired. Do not reset or import over a valuable session to troubleshoot export.

Save to GitHub is a separate route using the local backup helper; see its setup instructions. The static hosted game cannot borrow the assistant's GitHub authentication.

## Focused verification

`timeout 60s node --test tests/save-export.test.js tests/save-export-ui.test.js tests/save-import-ui.test.js tests/save-serialization-v061.test.js`

The transfer tests cover immutable snapshots, Unicode, multi-megabyte saves, chunk reassembly, SHA-256, truncation and valid-but-changed JSON rejection, malformed recovery text, unavailable clipboard access and legacy selection cleanup. The browser smoke script uses disposable local data, never campaign checkpoints.

After building, the focused real-browser recipe is `timeout 180s node scripts/save-export-browser-smoke.mjs`. Its GitHub page scenario uses a synthetic receipt only, without an external upload. Git transport/readback has separate tests.
