import {createSaveExport, saveExportChunks, saveExportSha256, verifySaveExport, verifySaveExportBytes, copySaveExportText} from './save-export.js';

export function openSaveExportDialog(options = {}) {
  const snapshot = createSaveExport(options);
  const doc = options.document || globalThis.document;
  const parts = saveExportChunks(snapshot.text);
  const dialog = doc.createElement('dialog');
  dialog.className = 'save-export-dialog';
  dialog.setAttribute('aria-labelledby', 'save-export-title');
  dialog.innerHTML = `<h2 id="save-export-title">Show / copy memory</h2>
    <p>A fixed copy of this life. Opening or checking it does not import anything.</p>
    <p data-save-export-summary></p>
    <p data-save-export-validity></p>
    <details><summary>Transfer details</summary><p>Use the byte count and SHA-256 to check a saved file outside the game.</p><dl><dt>Filename</dt><dd data-save-export-filename></dd><dt>SHA-256</dt><dd data-save-export-hash>Calculating…</dd></dl></details>
    <div class="save-export-actions"><button type="button" class="small-button" data-save-export-copy-all>Copy whole save</button><button type="button" class="small-button secondary" data-save-export-close>Close</button></div>
    <label class="save-export-whole"><input type="checkbox" data-save-export-whole> Show the whole save at once</label>
    <div data-save-export-parts><p>For large saves, copy these smaller parts in order and join them without spaces, newlines, or labels between them. A part alone is not a complete save.</p><div class="save-export-actions"><button type="button" class="small-button secondary" data-save-export-previous>Previous part</button><label>Part <input type="number" min="1" step="1" value="1" data-save-export-part></label><span data-save-export-part-count></span><button type="button" class="small-button secondary" data-save-export-next>Next part</button></div></div>
    <label for="save-export-text" data-save-export-label>Memory text</label><textarea id="save-export-text" data-save-export-text readonly spellcheck="false" wrap="off"></textarea>
    <div class="save-export-actions"><button type="button" class="small-button secondary" data-save-export-select>Select shown text</button><button type="button" class="small-button secondary" data-save-export-copy-shown>Copy shown text</button></div>
    <p role="status" aria-live="polite" data-save-export-status></p>
    <details><summary>Check your copied save</summary><p>Paste the complete copy here to confirm nothing was cut off, or choose your saved file for a byte-for-byte check. This never replaces your current life.</p><label for="save-export-check">Complete copied JSON or original text</label><textarea id="save-export-check" data-save-export-check spellcheck="false"></textarea><button type="button" class="small-button secondary" data-save-export-verify>Check complete copy</button><p><label for="save-export-check-file">Check a saved file</label> <input id="save-export-check-file" data-save-export-check-file type="file" accept=".json,application/json,text/plain"></p><p role="status" aria-live="polite" data-save-export-verification></p></details>`;
  const q = selector => dialog.querySelector(selector);
  const whole = q('[data-save-export-whole]'), field = q('[data-save-export-text]'), part = q('[data-save-export-part]');
  whole.checked = snapshot.chars <= 128 * 1024;
  part.max = String(parts.length);
  q('[data-save-export-summary]').textContent = `${snapshot.utf8Exact ? `${snapshot.bytes.toLocaleString()} UTF-8 bytes · ` : ''}${snapshot.chars.toLocaleString()} characters · ${parts.length.toLocaleString()} transfer parts.`;
  q('[data-save-export-validity]').textContent = snapshot.jsonValid ? 'The snapshot contains complete JSON. Check your transferred copy below.' : 'The original is not valid JSON. Its exact text is preserved here for recovery; this does not repair it.';
  if(!snapshot.utf8Exact)q('[data-save-export-validity]').textContent = 'This original contains invalid Unicode. Converting it to a UTF-8 file would change it, so no exact-file verification or source checksum is available. The original text is still shown for recovery; keep this session open.';
  if(snapshot.utf8Exact && snapshot.text.includes('\r'))q('[data-save-export-validity]').textContent += ' This original uses special line endings. Manual selection or pasting can change them; use Copy whole save and check the saved file byte for byte.';
  q('[data-save-export-filename]').textContent = snapshot.filename;
  q('[data-save-export-part-count]').textContent = `of ${parts.length.toLocaleString()}`;
  let index = 0, closed = false, copying = false;
  function show() {
    const range = parts[index];
    field.value = whole.checked ? snapshot.text : snapshot.text.slice(range.start, range.end);
    q('[data-save-export-parts]').hidden = whole.checked;
    q('[data-save-export-label]').textContent = whole.checked ? 'Complete memory text' : `Part ${index + 1} of ${parts.length} · characters ${range.start + 1}–${range.end} of ${snapshot.chars}`;
    q('[data-save-export-previous]').disabled = index === 0;
    q('[data-save-export-next]').disabled = index === parts.length - 1;
    part.value = String(index + 1);
    q('[data-save-export-copy-shown]').textContent = whole.checked ? 'Copy shown save' : 'Copy this part';
  }
  async function copy(text, label) {
    if (copying || closed) return;
    copying = true;
    const buttons = [q('[data-save-export-copy-all]'), q('[data-save-export-copy-shown]')];
    buttons.forEach(button => {button.disabled = true;});
    q('[data-save-export-status]').textContent = 'Copying…';
    try {
      const copied = await copySaveExportText(text, {document: doc, navigator: doc.defaultView?.navigator, canFallback: () => !closed});
      if (!closed) q('[data-save-export-status]').textContent = copied
        ? `${label} sent to the clipboard. Paste the complete copy below to verify it.`
        : 'Clipboard access is unavailable. Select the shown text and use your device’s Copy command. Use each part for a large save, then check the complete copy below.';
    } finally { copying = false; buttons.forEach(button => {button.disabled = false;}); }
  }
  whole.addEventListener('change', show);
  part.addEventListener('change', () => {index = Math.max(0, Math.min(parts.length - 1, Math.trunc(Number(part.value) || 1) - 1)); show();});
  q('[data-save-export-previous]').addEventListener('click', () => {index = Math.max(0, index - 1); show();});
  q('[data-save-export-next]').addEventListener('click', () => {index = Math.min(parts.length - 1, index + 1); show();});
  q('[data-save-export-copy-all]').addEventListener('click', () => void copy(snapshot.text, 'The whole save'));
  q('[data-save-export-copy-shown]').addEventListener('click', () => void copy(whole.checked ? snapshot.text : snapshot.text.slice(parts[index].start, parts[index].end), whole.checked ? 'The whole save' : `Part ${index + 1}`));
  q('[data-save-export-select]').addEventListener('click', () => {field.focus(); field.select();});
  q('[data-save-export-verify]').addEventListener('click', () => {fileCheck++; q('[data-save-export-verification]').textContent = verifySaveExport(snapshot, q('[data-save-export-check]').value).message;});
  let fileCheck = 0;
  q('[data-save-export-check-file]').addEventListener('change', async event => {
    const file = event.target.files?.[0], request = ++fileCheck;
    if(!file)return;
    const result = q('[data-save-export-verification]');
    if(!snapshot.utf8Exact){result.textContent = verifySaveExportBytes(snapshot,new Uint8Array()).message;return;}
    if(file.size !== snapshot.bytes){result.textContent = 'This file has a different byte count. It is incomplete or changed.';return;}
    result.textContent = 'Checking the file…';
    try {const bytes = await file.arrayBuffer();if(!closed && request === fileCheck)result.textContent = verifySaveExportBytes(snapshot,bytes).message;}
    catch {if(!closed && request === fileCheck)result.textContent = 'This file could not be read. Your current life is unchanged.';}
  });
  q('[data-save-export-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {closed = true; dialog.remove();}, {once: true});
  show();
  doc.body.append(dialog);
  dialog.showModal();
  if(!snapshot.utf8Exact)q('[data-save-export-hash]').textContent = 'Unavailable: UTF-8 would change this original text.';
  else void saveExportSha256(snapshot.text, doc.defaultView?.crypto).then(hash => {
    if (!closed) q('[data-save-export-hash]').textContent = hash || 'Unavailable in this browser. The complete-copy check still compares every character.';
  }).catch(() => {if (!closed) q('[data-save-export-hash]').textContent = 'Could not calculate a hash. The complete-copy check still compares every character.';});
  return dialog;
}
