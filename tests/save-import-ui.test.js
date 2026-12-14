import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const app=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const limitDeclaration=app.match(/const MAX_IMPORT_BYTES = 64 \* 1024 \* 1024;/)?.[0];
const guard=app.match(/if\(file\.size>MAX_IMPORT_BYTES\)throw new Error\('This memory exceeds the 64 MiB import limit\. Your current life is unchanged\.'\);/)?.[0];

test('save importer has an explicit exact 64 MiB bound and actionable error copy',()=>{
 assert.ok(limitDeclaration,'The supported byte bound is explicit, not a decimal MB approximation');
 assert.ok(guard,'Oversized files explain the exact bound and preservation of the current life');
 assert.equal(runInNewContext(`${limitDeclaration} MAX_IMPORT_BYTES`),67_108_864);
 assert.doesNotMatch(app,/file\.size>2000000/);
});

test('size guard permits supported histories and the exact boundary, rejecting one extra byte without reading it',()=>{
 assert.ok(limitDeclaration&&guard);
 for(const size of [4_500_001,64*1024*1024])assert.equal(runInNewContext(`${limitDeclaration} ${guard} true`,{file:{size}}),true);
 assert.throws(()=>runInNewContext(`${limitDeclaration} ${guard}`,{file:{size:64*1024*1024+1}}),error=>error.message==='This memory exceeds the 64 MiB import limit. Your current life is unchanged.');
});

test('static import ordering rejects oversize before reading and validates before replacing the current life',()=>{
 const handler=app.slice(app.indexOf("document.querySelector('#import-file').addEventListener('change'"),app.indexOf("document.addEventListener('keydown'"));
 const sizeAt=handler.indexOf('if(file.size>MAX_IMPORT_BYTES)'),readAt=handler.indexOf('restoreGame(JSON.parse(await file.text()))'),validAt=handler.indexOf("if(!candidate||!Array.isArray(candidate.sites))"),adoptAt=handler.indexOf('state=candidate;');
 assert.ok(sizeAt>=0&&sizeAt<readAt&&readAt<validAt&&validAt<adoptAt);
 assert.match(handler,/catch\(error\)\{toast\(error\.message/);
 assert.doesNotMatch(handler,/state=createGame|state\s*=\s*null/);
});
