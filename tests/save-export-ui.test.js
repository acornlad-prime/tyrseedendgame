// Lightweight DOM-contract checks, not a substitute for real-browser layout,
// focus, clipboard permissions, or the committed browser smoke recipe.
import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {openSaveExportDialog} from '../src/save-export-ui.js';

class Element extends EventTarget {
  constructor(doc){super();this.doc=doc;this.style={};this.value='';this.checked=false;this.disabled=false;this.hidden=false;this.textContent='';this.attributes={};this.elements=new Map();}
  setAttribute(key,value){this.attributes[key]=value;}
  set innerHTML(html){this.markup=html;for(const [,key] of html.matchAll(/\b(data-save-export-[a-z-]+)(?:[\s=>])/g))this.elements.set(`[${key}]`,new Element(this.doc));}
  querySelector(selector){return this.elements.get(selector);}
  append(element){element.parent=this;this.doc.appended.push(element);}
  remove(){this.removed=true;this.open=false;}
  showModal(){this.open=true;}
  close(){this.open=false;this.dispatchEvent(new Event('close'));}
  focus(){this.doc.activeElement=this;}
  select(){this.selectionStart=0;this.selectionEnd=this.value.length;}
  click(){if(!this.disabled)this.dispatchEvent(new Event('click'));}
}
function documentFor(clipboard){
  const doc={appended:[],activeElement:null,defaultView:{crypto:webcrypto,navigator:{clipboard}}};
  doc.createElement=()=>new Element(doc);doc.body=new Element(doc);
  doc.querySelector=()=>doc.appended.find(element=>element.open);
  return doc;
}
const change=element=>element.dispatchEvent(new Event('change'));
const settle=()=>new Promise(resolve=>setImmediate(resolve));

test('large dialog shows bounded parts but Copy whole save sends every character',async()=>{
  let copied;
  const document=documentFor({writeText:async text=>{copied=text;}});
  const text=JSON.stringify({history:'🌱'.repeat(90_000),end:true});
  const dialog=openSaveExportDialog({document,saveText:text}),q=key=>dialog.querySelector(`[data-save-export-${key}]`);
  assert.equal(dialog.open,true);
  assert.equal(q('whole').checked,false);
  assert.ok(q('text').value.length<=16_384);
  q('copy-all').click();await settle();
  assert.equal(copied,text);
  assert.match(q('status').textContent,/whole save sent to the clipboard/);
  q('part').value=q('part').max;change(q('part'));
  assert.ok(q('text').value.endsWith('"end":true}'));
  q('copy-shown').click();await settle();assert.equal(copied,q('text').value);
  q('whole').checked=true;change(q('whole'));assert.equal(q('text').value,text);
  q('check').value=text.slice(0,-1);q('verify').click();assert.match(q('verification').textContent,/incomplete/);
  q('check').value=text;q('verify').click();assert.match(q('verification').textContent,/complete JSON matches/);
  q('close').click();assert.equal(dialog.removed,true);
});

test('clipboard denial leaves manual selection available and close prevents a late fallback',async()=>{
  let rejectCopy;
  const document=documentFor({writeText:()=>new Promise((resolve,reject)=>{rejectCopy=reject;})});
  let legacyCalls=0;document.execCommand=()=>{legacyCalls++;return false;};
  const dialog=openSaveExportDialog({document,saveText:'{"ok":true}'}),q=key=>dialog.querySelector(`[data-save-export-${key}]`);
  q('copy-all').click();assert.equal(q('copy-all').disabled,true);
  q('copy-all').click();
  rejectCopy(Error('Denied'));await settle();
  assert.equal(legacyCalls,1);assert.match(q('status').textContent,/Clipboard access is unavailable/);
  q('select').click();assert.equal(q('text').selectionEnd,q('text').value.length);
  q('copy-all').click();q('close').click();rejectCopy(Error('Denied'));await settle();
  assert.equal(legacyCalls,1,'No focus/selection fallback after dismissal');
});

test('recovery warns accurately and file verification rejects changed bytes without importing',async()=>{
  const document=documentFor(),text='\uFEFF{\r\n"broken":🌱';
  const dialog=openSaveExportDialog({document,saveText:text}),q=key=>dialog.querySelector(`[data-save-export-${key}]`);
  assert.match(q('validity').textContent,/not valid JSON/);
  assert.match(q('validity').textContent,/special line endings/);
  const bytes=new TextEncoder().encode(text);
  q('check-file').files=[{size:bytes.length,arrayBuffer:async()=>bytes.buffer}];change(q('check-file'));await settle();
  assert.match(q('verification').textContent,/original file matches byte for byte/);
  const changed=bytes.slice();changed[changed.length-1]++;
  q('check-file').files=[{size:bytes.length,arrayBuffer:async()=>changed.buffer}];change(q('check-file'));await settle();
  assert.match(q('verification').textContent,/do not match/);
  let read=false;q('check-file').files=[{size:bytes.length-1,arrayBuffer:async()=>{read=true;}}];change(q('check-file'));await settle();
  assert.equal(read,false);assert.match(q('verification').textContent,/different byte count/);
  dialog.close();
});

test('newer pasted check wins over a pending file check',async()=>{
  const document=documentFor(),text='{"ok":true}';
  const dialog=openSaveExportDialog({document,saveText:text}),q=key=>dialog.querySelector(`[data-save-export-${key}]`);
  let resolveFile;q('check-file').files=[{size:text.length,arrayBuffer:()=>new Promise(resolve=>{resolveFile=resolve;})}];change(q('check-file'));
  q('check').value='wrong';q('verify').click();
  resolveFile(new TextEncoder().encode(text).buffer);await settle();
  assert.match(q('verification').textContent,/incomplete or changed/);
  dialog.close();
});

test('invalid Unicode remains shown but lossy files are never reported as exact originals',async()=>{
  const document=documentFor(),text='broken \uD800';
  const dialog=openSaveExportDialog({document,saveText:text}),q=key=>dialog.querySelector(`[data-save-export-${key}]`);
  assert.equal(q('text').value,text);
  assert.match(q('validity').textContent,/invalid Unicode/);
  assert.match(q('hash').textContent,/UTF-8 would change/);
  assert.doesNotMatch(q('summary').textContent,/UTF-8 bytes/);
  let read=false;
  q('check-file').files=[{size:new TextEncoder().encode(text).length,arrayBuffer:async()=>{read=true;return new TextEncoder().encode(text).buffer;}}];
  change(q('check-file'));await settle();
  assert.equal(read,false);
  assert.match(q('verification').textContent,/cannot preserve it exactly/);
  dialog.close();
});
