import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/world-news-ui.js',import.meta.url),'utf8');
// Exercise the actual delegated handler, not a second implementation. A browser
// commits a search change on blur after pointerdown, before the result click.
const handler=source.match(/const filter=(e=>\{[^\n]+?\});dialog\.addEventListener\('input',filter\)/)?.[1];
assert(handler);
const control=(name,value)=>({hasAttribute:key=>key===`data-news-${name}`,value,checked:value});
test('blur after live search preserves the result button receiving the pending click',()=>{
 const archive={query:'',topic:'',place:'',unread:false,page:4};let result={},rebuilds=0;
 const filter=Function('archive','updateArchive',`return (${handler})`)(archive,()=>{result={};rebuilds++;});
 const target=control('query','Water debt');filter({type:'input',target});assert.equal(rebuilds,1);assert.equal(archive.page,0);
 const pointerDownTarget=result;filter({type:'change',target});assert.equal(result,pointerDownTarget,'Blur must not replace the clicked result');assert.equal(rebuilds,1);
 target.value='Meter debt';filter({type:'input',target});assert.equal(rebuilds,2);assert.notEqual(result,pointerDownTarget);
});
test('select and checkbox input/change pairs update once while each new filter still applies',()=>{
 const archive={query:'',topic:'',place:'',unread:false,page:2};let rebuilds=0;const filter=Function('archive','updateArchive',`return (${handler})`)(archive,()=>rebuilds++);
 for(const [name,value] of [['topic','Politics'],['place','Chennai'],['unread',true]]){const target=control(name,value);filter({type:'input',target});filter({type:'change',target});}
 assert.equal(rebuilds,3);assert.equal(archive.topic,'Politics');assert.equal(archive.place,'Chennai');assert.equal(archive.unread,true);
});
