// The bridge uses ordinary Git with existing authentication. It never reads,
// creates, stores or sends a credential to the browser.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,mkdir,readFile,writeFile,rm,lstat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';

export const GITHUB_REPOSITORY = 'acornlad-prime/tyrseedendgame';
export const GITHUB_BRANCH = 'development/connected-pacing-v043';
export const SAVE_PATHS = Object.freeze({current:'player-saves/manual/latest.json',original:'player-saves/manual/original-memory.txt'});
const exec = promisify(execFile);
export const hashSave = text => createHash('sha256').update(text).digest('hex');
const validRemote = url => [`https://github.com/${GITHUB_REPOSITORY}.git`,`https://github.com/${GITHUB_REPOSITORY}`,`git@github.com:${GITHUB_REPOSITORY}.git`].includes(url);
export class BackupError extends Error {
 constructor(message,{code='backup_failed',uncertain=false,commit=null}={}){super(message);this.code=code;this.uncertain=uncertain;this.commit=commit;}
}

export function createGitBackup({checkout,useGitHubCli=false,runGit,stateDirectory}={}) {
 if(!checkout)throw Error('A separate backup checkout is required.');
 checkout=path.resolve(checkout);
 const execute=runGit||(async(args,{cwd=checkout}={})=>{
  const auth=useGitHubCli?['-c','credential.helper=','-c','credential.helper=!gh auth git-credential']:[];
  const {stdout}=await exec('git',[...auth,'-c','core.hooksPath=/dev/null',...args],{cwd,encoding:'utf8',timeout:120_000,maxBuffer:70*1024*1024,env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'}});
  return stdout;
 });
 const git=(args,cwd=checkout)=>execute(args,{cwd});
 const remoteRef=`refs/remotes/origin/${GITHUB_BRANCH}`;
 const storage=path.resolve(stateDirectory||path.join(checkout,'.qa','github-save-bridge'));
 const pendingFile=path.join(storage,'pending.json');
 let busy=false;
 async function pending(){try{return JSON.parse(await readFile(pendingFile,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw new BackupError('The previous backup receipt cannot be read. Check the bridge before saving again.',{code:'pending_unreadable',uncertain:true});}}
 async function validate(){
  const fetchUrl=(await git(['remote','get-url','--all','origin'])).trim();
  const pushUrl=(await git(['remote','get-url','--push','--all','origin'])).trim();
  if(!validRemote(fetchUrl)||!validRemote(pushUrl))throw new BackupError('The backup checkout must point only to acornlad-prime/tyrseedendgame.',{code:'wrong_repository'});
  const root=(await git(['rev-parse','--show-toplevel'])).trim();
  if(path.resolve(root)!==checkout)throw new BackupError('Choose the root of a separate backup checkout.',{code:'wrong_checkout'});
  if((await git(['status','--porcelain'])).trim())throw new BackupError('The backup checkout has local changes. Use a clean, separate checkout so they remain untouched.',{code:'dirty_checkout'});
 }
 async function fetchHead(){await git(['fetch','--no-tags','origin',`refs/heads/${GITHUB_BRANCH}:${remoteRef}`]);return(await git(['rev-parse',remoteRef])).trim();}
 async function verify(record){
  await fetchHead();
  try{await git(['merge-base','--is-ancestor',record.commit,remoteRef]);}catch(error){if(error.code===1)return null;throw error;}
  const recovered=await git(['show',`${record.commit}:${record.path}`]);
  if(hashSave(recovered)!==record.sha256)throw new BackupError('GitHub readback did not match this memory. Keep your local copy.',{code:'verification_mismatch',uncertain:true,commit:record.commit});
  await rm(pendingFile,{force:true});
  return {...record,verified:true,url:`https://github.com/${GITHUB_REPOSITORY}/blob/${record.commit}/${record.path}`};
 }
 async function checkPending(){
  const record=await pending();if(!record)return null;
  try{const result=await verify(record);if(result)return result;await rm(pendingFile,{force:true});return {verified:false,commit:record.commit};}
  catch(error){if(error instanceof BackupError)throw error;throw new BackupError('The previous upload is still unconfirmed. Check its status before trying another save.',{code:'unconfirmed',uncertain:true,commit:record.commit});}
 }
 async function status(){await validate();const record=await pending();return {repository:GITHUB_REPOSITORY,branch:GITHUB_BRANCH,paths:SAVE_PATHS,pending:record?{commit:record.commit,path:record.path,sha256:record.sha256}:null};}
 async function save(text,kind='current'){
  if(busy)throw new BackupError('Another memory is being saved. Wait for its result.',{code:'busy'});
  if(!Object.hasOwn(SAVE_PATHS,kind)||typeof text!=='string'||!text.length)throw new BackupError('This memory is empty or has an invalid type.',{code:'invalid_save'});
  busy=true;let worktree;
  try{
   await validate();
   const old=await pending();if(old){const result=await checkPending();if(result?.verified&&result.sha256===hashSave(text)&&result.path===SAVE_PATHS[kind])return result;}
   const head=await fetchHead(),savePath=SAVE_PATHS[kind],sha256=hashSave(text);
   if((await git(['ls-tree','-r','--name-only',head,'--',savePath])).trim()===savePath){const previous=await git(['show',`${head}:${savePath}`]);if(hashSave(previous)===sha256)return {verified:true,commit:head,path:savePath,sha256,url:`https://github.com/${GITHUB_REPOSITORY}/blob/${head}/${savePath}`};}
   const parent=await mkdtemp(path.join(tmpdir(),'long-hunger-github-'));worktree=path.join(parent,'checkout');
   await git(['worktree','add','--detach',worktree,head]);
   for(const part of ['player-saves','player-saves/manual',savePath]){try{if((await lstat(path.join(worktree,part))).isSymbolicLink())throw new BackupError('The backup path contains a symbolic link. No memory was uploaded.',{code:'unsafe_path'});}catch(error){if(error.code!=='ENOENT')throw error;}}
   await mkdir(path.dirname(path.join(worktree,savePath)),{recursive:true});
   await writeFile(path.join(worktree,savePath),text,'utf8');
   // Snapshot bytes are an archive, not source text. Bypass autocrlf, clean
   // filters, working-tree-encoding and all attributes with ordinary local Git
   // plumbing. Commit the index tree directly: ordinary `git commit` can
   // refresh the worktree index and execute configured clean filters, while
   // a pathspec commit can additionally replace our exact staged bytes.
   const object=(await git(['hash-object','-w','--no-filters','--',savePath],worktree)).trim();
   await git(['update-index','--add','--cacheinfo','100644',object,savePath],worktree);
   if((await git(['diff','--cached','--name-only','-z'],worktree))!==savePath+'\0'||hashSave(await git(['show',`:${savePath}`],worktree))!==sha256)throw new BackupError('The staged backup did not exactly match this memory. Nothing was uploaded.',{code:'local_verification_failed'});
   const tree=(await git(['write-tree'],worktree)).trim();
   const commit=(await git(['-c','user.name=Long Hunger save bridge','-c','user.email=long-hunger-save@users.noreply.github.com','-c','commit.gpgsign=false','commit-tree',tree,'-p',head,'-m',`Preserve player memory (${kind})`],worktree)).trim();
   if((await git(['diff-tree','--no-commit-id','--name-only','-r','-z',head,commit],worktree))!==savePath+'\0'||hashSave(await git(['show',`${commit}:${savePath}`],worktree))!==sha256)throw new BackupError('The committed backup did not exactly match this memory. Nothing was uploaded.',{code:'local_verification_failed'});
   const record={commit,path:savePath,sha256,bytes:Buffer.byteLength(text),savedAt:new Date().toISOString()};
   await mkdir(storage,{recursive:true,mode:0o700});await writeFile(pendingFile,JSON.stringify(record),'utf8');
   // Retain the uncertain commit locally even after worktree cleanup/restart.
   await git(['update-ref','refs/long-hunger-save/pending',commit]);
   let pushError;try{await git(['-c','remote.origin.mirror=false','push','--no-follow-tags','--recurse-submodules=no','origin',`${commit}:refs/heads/${GITHUB_BRANCH}`]);}catch(error){pushError=error;}
   let result;try{result=await verify(record);}catch(error){if(error instanceof BackupError)throw error;throw new BackupError('The upload may have reached GitHub, but readback failed. Keep this dialog open and check its status. Do not repeat the upload yet.',{code:'unconfirmed',uncertain:true,commit});}
   if(result)return result;
   await rm(pendingFile,{force:true});
   throw new BackupError(pushError?'GitHub did not accept this backup. Check the bridge’s existing Git sign-in and branch access, then try again. Your browser memory is unchanged.':'The pushed commit was not found on the development branch. Keep your local memory and check GitHub before trying again.',{code:pushError?'push_rejected':'not_on_branch',commit});
  }catch(error){if(error instanceof BackupError)throw error;throw new BackupError('Git backup could not finish. Check the bridge terminal, existing Git sign-in and network. Your browser memory is unchanged.',{code:'git_failed'});}
  finally{if(worktree){await git(['worktree','remove','--force',worktree]).catch(()=>{});await rm(path.dirname(worktree),{recursive:true,force:true}).catch(()=>{});}busy=false;}
 }
 async function recheck(){if(busy)throw new BackupError('A backup is still running. Wait for its result.',{code:'busy'});busy=true;try{await validate();return await checkPending();}finally{busy=false;}}
 return {status,save,recheck};
}
