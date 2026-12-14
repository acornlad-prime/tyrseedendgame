import {openSync,closeSync,writeFileSync,unlinkSync,mkdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
// Never infer a dead writer from a host PID: execution sessions may be isolated.
// A stale lock needs explicit verification that its owning session has ended.
export function acquireFreshPathLock(output){
 mkdirSync(output,{recursive:true});const path=join(output,'.active-run.lock'),token=randomUUID();let fd;
 try{fd=openSync(path,'wx');}catch(error){if(error.code==='EEXIST')throw new Error(`This fresh life already has an execution lock: ${path}. Wait for its owning execution session to finish; do not launch a concurrent resume.`);throw error;}
 writeFileSync(fd,JSON.stringify({token,pid:process.pid,createdAt:new Date().toISOString()})+'\n');closeSync(fd);
 let released=false;
 return ()=>{if(released)return;released=true;try{if(JSON.parse(readFileSync(path,'utf8')).token===token)unlinkSync(path);}catch(error){if(error.code!=='ENOENT')throw error;}};
}
