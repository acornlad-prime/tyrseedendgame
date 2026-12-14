import test from 'node:test';
import assert from 'node:assert/strict';
import {backupPage,backupPageScript} from '../scripts/github-save-page.mjs';
test('bridge paste page provides direct backup without import, download or game storage writes',()=>{assert.match(backupPage,/textarea id="memory"/);assert.match(backupPage,/does not import the memory/);assert.match(backupPageScript,/openGitHubSaveDialog\(\{saveText:text,original/);assert.doesNotMatch(backupPageScript,/localStorage|restoreGame|createObjectURL|\.click\(\)/);assert.match(backupPageScript,/JSON\.parse\(text\)/);assert.match(backupPage,/script type="module" src="\/bridge\/backup-page.js"/);});

import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';
function pastePage(){
 const nodes=Object.fromEntries(['review','memory','notice','original','source-checksum','memory-file'].map(id=>[id,{value:'',textContent:'',disabled:false,checked:false,handlers:{},addEventListener(type,handler){this.handlers[type]=handler;},focus(){}}]));
 const dialogs=[];runInNewContext(backupPageScript.replace(/^import[^\n]+\n/,''),{document:{getElementById:id=>nodes[id]},openGitHubSaveDialog:options=>{dialogs.push(options);return {addEventListener(){}};},TextEncoder,TextDecoder,crypto:webcrypto});
 const emit=(id,type,extra={})=>nodes[id].handlers[type]({target:nodes[id],...extra});
 return {nodes,dialogs,emit};
}
const file=text=>({size:new TextEncoder().encode(text).byteLength,arrayBuffer:async()=>new TextEncoder().encode(text).buffer});
test('replacement file invalidates previous snapshot before failed or oversized reads',async()=>{
 const f=pastePage();f.nodes.original.checked=true;f.nodes['memory-file'].files=[file('\ufeffold\r\n')];await f.emit('memory-file','change');await f.emit('review','click');assert.equal(f.dialogs[0].saveText,'\ufeffold\r\n');
 f.nodes['memory-file'].files=[{size:64*1024*1024+1,arrayBuffer:async()=>{throw Error('must not read oversized file');}}];await f.emit('memory-file','change');assert.equal(f.nodes.memory.value,'');await f.emit('review','click');assert.equal(f.dialogs.length,1);assert.match(f.nodes.notice.textContent,/Paste your complete memory first/);
 f.nodes['memory-file'].files=[{size:2,arrayBuffer:async()=>{throw Error('file unreadable');}}];await f.emit('memory-file','change');assert.match(f.nodes.notice.textContent,/file unreadable/);await f.emit('review','click');assert.equal(f.dialogs.length,1);
});
test('pending file disables Review and cannot overwrite a newer paste',async()=>{
 const f=pastePage();let resolve;f.nodes['memory-file'].files=[{size:10,arrayBuffer:()=>new Promise(done=>{resolve=done;})}];const reading=f.emit('memory-file','change');assert.equal(f.nodes.review.disabled,true);await f.emit('review','click');assert.equal(f.dialogs.length,0);
 const current=JSON.stringify({sites:[],elapsed:22});let prevented=false;f.emit('memory','paste',{clipboardData:{getData:()=>current},preventDefault(){prevented=true;}});assert(prevented);assert.equal(f.nodes.review.disabled,false);resolve(new TextEncoder().encode('stale file').buffer);await reading;assert.equal(f.nodes.memory.value,current);await f.emit('review','click');assert.equal(f.dialogs[0].saveText,current);
});
