// A snapshot is taken once. Nothing here reads or writes browser storage,
// restores a campaign, or changes the simulation while a transfer is open.
export const SAVE_EXPORT_CHUNK_CHARS = 16_384;

export function createSaveExport({state, saveText, filename} = {}) {
  const text = saveText === undefined ? JSON.stringify(state, null, 2) : saveText;
  if (typeof text !== 'string' || !text.length) throw new Error('No memory text is available.');
  const encoded = new TextEncoder().encode(text);
  // TextEncoder silently replaces unpaired UTF-16 surrogates. Such originals
  // remain available as text, but must never get an exact-UTF-8-file assurance.
  const utf8Exact = new TextDecoder('utf-8', {ignoreBOM: true}).decode(encoded) === text;
  let jsonValid = true;
  try { JSON.parse(text); } catch { jsonValid = false; }
  return Object.freeze({
    text,
    filename: filename || `the-long-hunger-${Math.floor(state?.elapsed || 0)}.json`,
    chars: text.length,
    bytes: encoded.byteLength,
    utf8Exact,
    jsonValid,
  });
}

export async function saveExportSha256(text, crypto = globalThis.crypto) {
  if (!crypto?.subtle?.digest) return null;
  const encoded = new TextEncoder().encode(text);
  if (new TextDecoder('utf-8', {ignoreBOM: true}).decode(encoded) !== text) return null;
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function saveExportChunks(text, size = SAVE_EXPORT_CHUNK_CHARS) {
  if (!Number.isInteger(size) || size < 2) throw new Error('A transfer part must hold at least two characters.');
  const ranges = [];
  for (let start = 0; start < text.length;) {
    let end = Math.min(start + size, text.length);
    // Never split an emoji/supplementary character into invalid UTF-16 parts.
    if (end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1]) && /[\uDC00-\uDFFF]/.test(text[end])) end--;
    ranges.push(Object.freeze({start, end}));
    start = end;
  }
  return Object.freeze(ranges);
}

export function verifySaveExport(snapshot, copiedText) {
  if (typeof copiedText !== 'string' || copiedText !== snapshot.text) return {
    ok: false,
    message: 'This copy is incomplete or changed. Copy every part in order without adding separators, then check again.',
  };
  return {
    ok: true,
    message: !snapshot.utf8Exact
      ? 'Verified: copied text matches every original text unit. The original contains invalid Unicode and cannot be saved as UTF-8 unchanged.'
      : snapshot.jsonValid
      ? 'Verified: the complete JSON matches this snapshot exactly.'
      : 'Verified: the original text matches exactly. The original is not valid JSON and still needs repair.',
  };
}

export function verifySaveExportBytes(snapshot, bytes) {
  if (!snapshot.utf8Exact) return {ok: false, message: 'The original contains invalid Unicode. A UTF-8 file cannot preserve it exactly. Keep the original text for recovery.'};
  const expected = new TextEncoder().encode(snapshot.text);
  const actual = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const ok = expected.length === actual.length && expected.every((byte, index) => byte === actual[index]);
  return {ok, message: ok
    ? snapshot.jsonValid ? 'Verified: the complete JSON file matches this snapshot byte for byte.' : 'Verified: the original file matches byte for byte. The original is not valid JSON and still needs repair.'
    : 'This file is incomplete or changed. Its bytes do not match this snapshot.'};
}

export async function copySaveExportText(text, {navigator = globalThis.navigator, document = globalThis.document, canFallback = () => true} = {}) {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* Clipboard denial must leave the visible, selectable copy usable. */ }
  if (!canFallback() || !document?.execCommand) return false;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.setAttribute('aria-label', 'Memory clipboard copy');
  field.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;';
  // Put the temporary field inside an open dialog so native inertness and the
  // app's focus trap cannot redirect selection to the Settings underneath it.
  const host = document.querySelector('dialog[open]') || document.body;
  const previous = document.activeElement;
  host.append(field);
  try {
    field.focus(); field.select();
    return document.execCommand('copy') === true;
  } catch { return false; }
  finally { field.remove(); previous?.focus?.({preventScroll: true}); }
}
