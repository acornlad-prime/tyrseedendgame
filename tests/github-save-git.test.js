import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createGitBackup,GITHUB_REPOSITORY,GITHUB_BRANCH,hashSave} from '../scripts/github-save-git.mjs';
const exec=promisify(execFile),remoteUrl=`https://github.com/${GITHUB_REPOSITORY}.git`;
async function fixture(t){
 const root=await mkdtemp(path.join(tmpdir(),'lh-git-test-'));t.after(()=>rm(root,{recursive:true,force:true}));
 const source=path.join(root,'source'),remote=path.join(root,'remote.git'),checkout=path.join(root,'backup');await mkdir(source);
 const git=async(args,cwd=source)=>(await exec('git',['-c','core.hooksPath=/dev/null',...args],{cwd,encoding:'utf8',timeout:10000})).stdout;
 await git(['init','--initial-branch',GITHUB_BRANCH]);await writeFile(path.join(source,'README.md'),'Fixture only\n');await writeFile(path.join(source,'.gitignore'),'.qa/\n');await git(['add','.']);await git(['-c','user.name=Test','-c','user.email=test@example.invalid','commit','-m','Fixture']);
 await git(['clone','--bare',source,remote]);await git(['clone',remote,checkout]);await git(['remote','set-url','origin',remoteUrl],checkout);
 let failPush=false,loseReadback=false,pushed=false,pushes=0,holdPush;
 const runGit=async(args,{cwd=checkout}={})=>{
  const operation=args.find(arg=>arg==='push'||arg==='fetch');
  if(operation==='push'){pushes++;if(holdPush)await holdPush;if(failPush)throw Error('simulated push failure');}
  if(operation==='fetch'&&loseReadback&&pushed)throw Error('simulated readback offline');
  const out=await git(['-c',`url.${remote}.insteadOf=${remoteUrl}`,...args].slice(operation?0:2),cwd);
  if(operation==='push')pushed=true;return out;
 };
 return {root,checkout,remote,git,runGit,backup:createGitBackup({checkout,runGit}),get pushes(){return pushes;},set failPush(value){failPush=value;},set loseReadback(value){loseReadback=value;},set holdPush(value){holdPush=value;}};
}
const memory=JSON.stringify({sites:[],elapsed:12,name:'Earth 🌍 — café',history:['<script>not executable</script>']});

test('ordinary Git push reads back exact Unicode, keeps checkout clean, reuses stable path and deduplicates',async t=>{
 const f=await fixture(t),before=(await f.git(['rev-parse','HEAD'],f.checkout)).trim();
 const result=await f.backup.save(memory);assert(result.verified);assert.equal(result.sha256,hashSave(memory));assert.equal(result.path,'player-saves/manual/latest.json');assert.equal(await f.git(['--git-dir',f.remote,'show',`${GITHUB_BRANCH}:${result.path}`]),memory);assert.equal((await f.git(['status','--porcelain'],f.checkout)).trim(),'');assert.equal((await f.git(['rev-parse','HEAD'],f.checkout)).trim(),before);assert.equal(f.pushes,1);
 const same=await f.backup.save(memory);assert(same.verified);assert.equal(f.pushes,1,'Identical saves do not create another commit or push');
 const changed=await f.backup.save(memory.replace('12','13'));assert(changed.verified);assert.equal(f.pushes,2);assert.equal(await f.git(['--git-dir',f.remote,'show',`${result.commit}:${result.path}`]),memory,'Earlier exact backup remains in history');
});
test('damaged original memory is preserved verbatim in a separate path',async t=>{const f=await fixture(t),raw='broken {"name":"🌍"\n';const result=await f.backup.save(raw,'original');assert.equal(result.path,'player-saves/manual/original-memory.txt');assert.equal(await f.git(['--git-dir',f.remote,'show',`${result.commit}:${result.path}`]),raw);});
test('wrong repository and dirty source are rejected before pushing',async t=>{const f=await fixture(t);await writeFile(path.join(f.checkout,'unrelated.txt'),'work');await assert.rejects(f.backup.save(memory),{code:'dirty_checkout'});await rm(path.join(f.checkout,'unrelated.txt'));await f.git(['remote','set-url','origin','https://github.com/other/project.git'],f.checkout);await assert.rejects(f.backup.save(memory),{code:'wrong_repository'});assert.equal(f.pushes,0);});
test('definite rejected push stays failed and a user retry can recover',async t=>{const f=await fixture(t);f.failPush=true;await assert.rejects(f.backup.save(memory),error=>error.code==='push_rejected'&&!error.uncertain);assert.equal((await f.backup.status()).pending,null);f.failPush=false;assert((await f.backup.save(memory)).verified);});
test('uncertain readback persists across restart and rechecks without duplicate push',async t=>{const f=await fixture(t);f.loseReadback=true;await assert.rejects(f.backup.save(memory),error=>error.code==='unconfirmed'&&error.uncertain);assert((await f.backup.status()).pending);const restarted=createGitBackup({checkout:f.checkout,runGit:f.runGit});await assert.rejects(restarted.save(memory),error=>error.uncertain);assert.equal(f.pushes,1);f.loseReadback=false;const receipt=await restarted.recheck();assert(receipt.verified);assert.equal(receipt.sha256,hashSave(memory));assert.equal(f.pushes,1);assert.equal((await restarted.status()).pending,null);});
test('overlapping saves are refused instead of creating competing commits',async t=>{const f=await fixture(t);let release;f.holdPush=new Promise(resolve=>{release=resolve;});const first=f.backup.save(memory);for(let waits=0;!f.pushes&&waits<500;waits++)await new Promise(resolve=>setTimeout(resolve,10));assert.equal(f.pushes,1,'First save reached push within five seconds');await assert.rejects(f.backup.save(memory),{code:'busy'});release();assert((await first).verified);assert.equal(f.pushes,1);});
test('original CRLF and BOM survive autocrlf and tracked text attributes before push',async t=>{
 const f=await fixture(t),raw='\ufeffbroken\r\nEarth 🌍\r\n';
 await f.git(['config','core.autocrlf','true'],f.checkout);
 await writeFile(path.join(f.root,'source','.gitattributes'),'player-saves/manual/*.txt text eol=lf\n');
 await f.git(['add','.gitattributes']);await f.git(['-c','user.name=Test','-c','user.email=test@example.invalid','commit','-m','Text normalization fixture']);await f.git(['push',f.remote,`HEAD:refs/heads/${GITHUB_BRANCH}`]);
 const result=await f.backup.save(raw,'original');assert(result.verified);assert.equal(await f.git(['--git-dir',f.remote,'show',`${result.commit}:${result.path}`]),raw);assert.equal(result.sha256,hashSave(raw));assert.equal(f.pushes,1);
});
test('raw backup bypasses tracked clean filters and working-tree encoding without executing them',async t=>{
 const f=await fixture(t),raw='\ufeffArchive 🌍\r\nkeep these bytes\r\n',marker=path.join(f.root,'filter-ran'),filter=path.join(f.root,'corrupt-filter.mjs');
 await writeFile(filter,`import {writeFileSync} from 'node:fs';writeFileSync(${JSON.stringify(marker)},'ran');process.stdin.resume();process.stdin.on('end',()=>process.stdout.write('CHANGED BY CLEAN FILTER\\n'));`);
 await f.git(['config','filter.archive-corrupt.clean',`${process.execPath} ${filter}`],f.checkout);await f.git(['config','filter.archive-corrupt.required','true'],f.checkout);
 await writeFile(path.join(f.root,'source','.gitattributes'),'player-saves/manual/*.txt text eol=lf filter=archive-corrupt working-tree-encoding=UTF-16LE\n');
 await f.git(['add','.gitattributes']);await f.git(['-c','user.name=Test','-c','user.email=test@example.invalid','commit','-m','Archive conversion fixture']);await f.git(['push',f.remote,`HEAD:refs/heads/${GITHUB_BRANCH}`]);
 const result=await f.backup.save(raw,'original');assert(result.verified);assert.equal(await f.git(['--git-dir',f.remote,'show',`${result.commit}:${result.path}`]),raw);await assert.rejects(readFile(marker),{code:'ENOENT'});assert.equal(f.pushes,1);
});
test('raw backup also bypasses global attributes and saves the exact canonical Git blob',async t=>{
 const f=await fixture(t),raw='global attributes\r\n🌍\r\n',attributes=path.join(f.root,'global-attributes');
 await writeFile(attributes,'player-saves/manual/*.txt text eol=lf working-tree-encoding=UTF-16LE\n');await f.git(['config','core.attributesFile',attributes],f.checkout);await f.git(['config','core.autocrlf','true'],f.checkout);
 const result=await f.backup.save(raw,'original');assert(result.verified);assert.equal(await f.git(['--git-dir',f.remote,'show',`${result.commit}:${result.path}`]),raw);assert.equal(f.pushes,1);
});
test('a mismatched staged snapshot is rejected before commit, pending receipt or push',async t=>{
 const f=await fixture(t),savePath='player-saves/manual/original-memory.txt';let commits=0;
 const runGit=async(args,options)=>{if(args.includes('commit-tree'))commits++;const result=await f.runGit(args,options);if(args[0]==='update-index'){await writeFile(path.join(options.cwd,savePath),'tampered\n');const wrong=(await f.runGit(['hash-object','-w','--no-filters','--',savePath],options)).trim();await f.runGit(['update-index','--add','--cacheinfo','100644',wrong,savePath],options);}return result;};
 const backup=createGitBackup({checkout:f.checkout,runGit});await assert.rejects(backup.save('original\r\n','original'),{code:'local_verification_failed'});assert.equal(commits,0);assert.equal(f.pushes,0);assert.equal((await backup.status()).pending,null);
});
test('a mismatched committed snapshot is rejected before pending receipt or push',async t=>{
 const f=await fixture(t),savePath='player-saves/manual/original-memory.txt';let corruptAfterCommit=false;
 const runGit=async(args,options)=>{const result=await f.runGit(args,options);if(args.includes('commit-tree'))corruptAfterCommit=true;if(corruptAfterCommit&&args[0]==='show'&&args[1]?.endsWith(':'+savePath))return 'mismatched committed readback\n';return result;};
 const backup=createGitBackup({checkout:f.checkout,runGit});await assert.rejects(backup.save('original\r\n','original'),{code:'local_verification_failed'});assert.equal(f.pushes,0);assert.equal((await backup.status()).pending,null);
});
test('save push overrides tag-following and mirror configuration and writes only its fixed branch',async t=>{
 const f=await fixture(t);await f.git(['config','push.followTags','true'],f.checkout);await f.git(['config','remote.origin.mirror','true'],f.checkout);await f.git(['config','push.recurseSubmodules','on-demand'],f.checkout);
 await f.git(['-c','user.name=Test','-c','user.email=test@example.invalid','tag','-a','unrelated-private-tag','-m','Do not publish this local tag'],f.checkout);
 const result=await f.backup.save(memory);assert(result.verified);assert.equal((await f.git(['--git-dir',f.remote,'for-each-ref','--format=%(refname)','refs/tags'])).trim(),'');assert.equal((await f.git(['--git-dir',f.remote,'for-each-ref','--format=%(refname)','refs/heads'])).trim(),`refs/heads/${GITHUB_BRANCH}`);assert.equal(f.pushes,1);
});
