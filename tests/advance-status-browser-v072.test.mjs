import test from 'node:test';
import assert from 'node:assert/strict';
import {assertMinimalStatusEndpoint,assertDiagnosticMessageDelta} from '../scripts/advance-status-browser-v072.mjs';
const before={elapsed:463.5,projects:[{id:'p10',progress:13.75}]};
const historical={elapsed:463.75,paused:true,projects:[],sites:[{id:'hollow',organs:{feeder:1}}],ledger:{paid:18},advanceUntil:{active:null,last:{status:'blocked'}}};
const after={...structuredClone(historical),advanceUntil:{active:null,last:{status:'condition',message:'The organ is built.'}}};
test('minimal proof accepts only the same actual endpoint after the final quarter-step',()=>{
 assert.doesNotThrow(()=>assertMinimalStatusEndpoint(before,after,historical));
 for(const change of [{elapsed:464},{ledger:{paid:0}},{projects:[{id:'p10',progress:14}]},{paused:false},{advanceUntil:historical.advanceUntil}])assert.throws(()=>assertMinimalStatusEndpoint(before,{...structuredClone(after),...change},historical));
});

test('final copy reconstructs the unchanged diagnostic module and rejects any extra source delta',async()=>{
 const {readFile}=await import('node:fs/promises'),{createHash}=await import('node:crypto');
 const old=await readFile('docs/qa/release-v072/wait-status-diagnostic/focused-evidence/source/src/advance-until.js');
 const digest=createHash('sha256').update(old).digest('hex');
 const changed=Buffer.from(old.toString().replace('The selected paid organ growth completed.','The organ is built.'));
 assert.equal(assertDiagnosticMessageDelta(changed,digest).oldMessage,'The selected paid organ growth completed.');
 assert.throws(()=>assertDiagnosticMessageDelta(Buffer.concat([changed,Buffer.from(' ')]),digest));
 assert.throws(()=>assertDiagnosticMessageDelta(old,digest));
});
