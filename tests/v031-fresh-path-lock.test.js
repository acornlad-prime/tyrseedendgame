import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {acquireFreshPathLock} from '../scripts/helpers/fresh-path-lock.mjs';
test('fresh-life lock prevents concurrent writers without changing first owner',()=>{
 const dir=mkdtempSync(join(tmpdir(),'fresh-lock-'));try{
 const release=acquireFreshPathLock(dir),path=join(dir,'.active-run.lock'),first=readFileSync(path,'utf8');
 assert.throws(()=>acquireFreshPathLock(dir),/owning execution session/);assert.equal(readFileSync(path,'utf8'),first);
 release();release();assert.equal(existsSync(path),false);const next=acquireFreshPathLock(dir);next();
 }finally{rmSync(dir,{recursive:true,force:true});}
});
