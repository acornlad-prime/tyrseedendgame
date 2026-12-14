import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createGame,restoreGame} from '../src/engine.js';
const root=fileURLToPath(new URL('../',import.meta.url)),script=join(root,'scripts/benchmark-safe-playtest.mjs');
const hash=x=>createHash('sha256').update(x).digest('hex');
test('benchmark preserves source, writes exact-restorable diagnostic evidence and refuses output reuse',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lh-bounded-benchmark-'));
 try{
  const input=join(dir,'input.json'),output=join(dir,'output'),bytes=JSON.stringify(createGame())+'\n';writeFileSync(input,bytes);
  // Both sides intentionally use the same handler: verifies tool safety, not speed.
  const args=[script,root,input,output,'.5','1'];
  const first=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',timeout:15000});assert.equal(first.status,0,first.stderr);
  const reportBytes=readFileSync(join(output,'report.json')),report=JSON.parse(reportBytes),terminal=readFileSync(join(output,'terminal-diagnostic.json'));
  assert.equal(readFileSync(input,'utf8'),bytes);assert.equal(readFileSync(join(output,'source-input.json'),'utf8'),bytes);
  assert.equal(report.status,'verified-local-diagnostic');assert.equal(report.remoteBackupVerified,false);assert.equal(report.input.sha256,hash(bytes));
  assert.equal(report.terminal.sha256,hash(terminal));assert(report.exactPairedFullStateAndOutcomeEquality&&report.exactTerminalRestore);
  assert(report.rows.every(r=>r.nativeSeconds===.5&&r.ownerCalls===2&&r.stopStatus==='budget'));
  const state=JSON.parse(terminal);assert.deepEqual(restoreGame(state),state);
  const second=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',timeout:15000});assert.notEqual(second.status,0);assert.match(second.stderr,/EEXIST/);
  assert.deepEqual(readFileSync(join(output,'report.json')),reportBytes);assert.deepEqual(readFileSync(join(output,'terminal-diagnostic.json')),terminal);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('invalid native budgets fail before creating any output',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lh-bounded-invalid-'));
 try{
  for(const budget of ['.3','31','NaN']){
   const output=join(dir,budget),r=spawnSync(process.execPath,[script,root,'nonexistent.json',output,budget,'1'],{cwd:root,encoding:'utf8',timeout:15000});
   assert.notEqual(r.status,0);assert.match(r.stderr,/Native budget/);assert.equal(existsSync(output),false);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
