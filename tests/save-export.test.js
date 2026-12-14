import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash, webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createSaveExport, saveExportSha256, saveExportChunks, verifySaveExport, verifySaveExportBytes, copySaveExportText} from '../src/save-export.js';

test('snapshot is complete JSON without changing state, and does not follow later state changes', async () => {
  const state = {elapsed:67.5, name:'🌱 <memory> Æ', nested:{history:['first', 'last']}};
  const before = structuredClone(state), snapshot = createSaveExport({state});
  assert.deepEqual(state, before);
  assert.deepEqual(JSON.parse(snapshot.text), before);
  assert.equal(snapshot.filename, 'the-long-hunger-67.json');
  assert.equal(snapshot.bytes, Buffer.byteLength(snapshot.text));
  assert.ok(snapshot.bytes > snapshot.chars);
  assert.equal(await saveExportSha256(snapshot.text, webcrypto), createHash('sha256').update(snapshot.text).digest('hex'));
  state.nested.history.push('later');
  assert.deepEqual(JSON.parse(snapshot.text), before);
  assert.equal(Object.isFrozen(snapshot), true);
});

test('large saves are never truncated, including surrogate pairs across part boundaries', async () => {
  const text = JSON.stringify({elapsed:67739, history:('a'.repeat(16_370)+'🌱\n').repeat(340), tail:'THE END'});
  const snapshot = createSaveExport({saveText:text});
  assert.ok(snapshot.bytes > 5 * 1024 * 1024);
  const ranges = saveExportChunks(text);
  const parts = ranges.map(({start,end}) => text.slice(start,end));
  assert.equal(parts.join(''), text);
  assert.ok(parts.every(part => part.length <= 16_384));
  assert.ok(parts.every(part => !/[\uD800-\uDBFF]$/.test(part) && !/^[\uDC00-\uDFFF]/.test(part)));
  assert.equal(verifySaveExport(snapshot, parts.join('')).ok, true);
  assert.equal(verifySaveExport(snapshot, parts.slice(0,-1).join('')).ok, false);
  assert.equal(verifySaveExport(snapshot, parts.join('\n')).ok, false);
  assert.equal(await saveExportSha256(text, webcrypto), createHash('sha256').update(Buffer.concat(parts.map(part => Buffer.from(part)))).digest('hex'));
  const exactPairBoundary = saveExportChunks('a🌱b', 2);
  assert.deepEqual(exactPairBoundary.map(({start,end}) => 'a🌱b'.slice(start,end)), ['a','🌱','b']);
  assert.throws(() => saveExportChunks(text, 1));
});

test('original recovery text is preserved verbatim even when malformed', () => {
  const text = ' {"history": "broken 🌱';
  const snapshot = createSaveExport({saveText:text, filename:'original.json'});
  assert.equal(snapshot.text, text);
  assert.equal(snapshot.jsonValid, false);
  assert.equal(snapshot.filename, 'original.json');
  assert.equal(verifySaveExport(snapshot,text).ok, true);
  assert.match(verifySaveExport(snapshot,text).message,/not valid JSON/);
  assert.equal(verifySaveExport(snapshot,text.trim()).ok, false);
  assert.throws(() => createSaveExport({saveText:''}));
});

test('verification rejects changed valid JSON and additions, not only parse errors', () => {
  const snapshot = createSaveExport({saveText:'{"elapsed":30,"complete":true}'});
  for (const changed of [snapshot.text.slice(0,-1),snapshot.text+' ',snapshot.text.replace('30','31'),null]) assert.equal(verifySaveExport(snapshot,changed).ok,false);
  assert.match(verifySaveExport(snapshot,snapshot.text).message,/complete JSON/);
});

test('hash unavailability does not prevent exact-copy verification', async () => {
  assert.equal(await saveExportSha256('{}',{}), null);
  assert.equal(verifySaveExport(createSaveExport({saveText:'{}'}),'{}').ok,true);
});

test('file check verifies bytes including original BOM and CRLF that pasted controls may normalize', () => {
  const snapshot = createSaveExport({saveText:'\uFEFF{\r\n  "name": "🌱"\r\n}'});
  const bytes = new TextEncoder().encode(snapshot.text);
  assert.equal(verifySaveExportBytes(snapshot,bytes).ok,true);
  assert.equal(verifySaveExportBytes(snapshot,bytes.buffer).ok,true);
  assert.equal(verifySaveExportBytes(snapshot,new TextEncoder().encode(snapshot.text.replaceAll('\r',''))).ok,false);
  assert.equal(verifySaveExportBytes(snapshot,bytes.slice(1)).ok,false);
  const changed = bytes.slice();changed[changed.length-1]++;
  assert.equal(verifySaveExportBytes(snapshot,changed).ok,false);
});

test('unpaired-surrogate originals never receive lossy UTF-8 checksum or file-match assurances', async () => {
  for(const text of ['broken \uD800','{"name":"\uDC00"}']) {
    const snapshot=createSaveExport({saveText:text});
    assert.equal(snapshot.text,text);
    assert.equal(snapshot.utf8Exact,false);
    const lossy=new TextEncoder().encode(text);
    assert.notEqual(new TextDecoder().decode(lossy),text);
    assert.equal(verifySaveExportBytes(snapshot,lossy).ok,false);
    assert.match(verifySaveExportBytes(snapshot,lossy).message,/cannot preserve it exactly/);
    assert.equal(await saveExportSha256(text,webcrypto),null);
    assert.equal(verifySaveExport(snapshot,text).ok,true);
    assert.match(verifySaveExport(snapshot,text).message,/cannot be saved as UTF-8 unchanged/);
  }
  const generated=createSaveExport({state:{name:'\uD800'}});
  assert.equal(generated.utf8Exact,true,'JSON.stringify safely escapes a state string containing an unpaired surrogate');
});

test('copy uses the whole text and clipboard denial remains recoverable', async () => {
  const text = 'x'.repeat(250_000);
  let copied;
  assert.equal(await copySaveExportText(text,{navigator:{clipboard:{writeText:async value=>{copied=value;}}},document:null}),true);
  assert.equal(copied,text);
  assert.equal(await copySaveExportText(text,{navigator:{clipboard:{writeText:async()=>{throw Error('Denied');}}},document:{}}),false);
});

test('legacy copy uses an in-dialog field and always cleans up without changing saved state', async () => {
  const actions = [], field = {style:{},setAttribute(){},focus(){actions.push('focus');},select(){actions.push('select');},remove(){actions.push('remove');}};
  const doc = {createElement:()=>field,querySelector:()=>({append:()=>actions.push('append-dialog')}),activeElement:{focus:()=>actions.push('restore')},execCommand:command=>{assert.equal(command,'copy');return true;}};
  assert.equal(await copySaveExportText('complete 🌱 text',{navigator:{},document:doc}),true);
  assert.equal(field.value,'complete 🌱 text');
  assert.deepEqual(actions,['append-dialog','focus','select','remove','restore']);
  doc.execCommand=()=>{throw Error('No copy');};
  assert.equal(await copySaveExportText('text',{navigator:{},document:doc}),false);
  assert.deepEqual(actions.slice(-2),['remove','restore']);
});

test('app exposes both transfer routes for settings and untouched recovery originals', () => {
  const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
  assert.equal((source.match(/data-ui="show-save"/g)||[]).length,2);
  assert.equal((source.match(/data-ui="github-save"/g)||[]).length,2);
  assert.match(source,/recovery\?\{saveText:recovery.raw,filename:'the-long-hunger-original-memory.json',original:true\}/);
  assert.match(source,/Download requested\. If no file appears/);
  const helper=readFileSync(new URL('../src/save-export.js',import.meta.url),'utf8');
  assert.doesNotMatch(helper,/localStorage|setItem|restoreGame/);
});
