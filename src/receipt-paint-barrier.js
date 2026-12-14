// Let committed receipt pixels reach the browser before a completed full report
// replaces the workspace. No authority, saving, or simulation work is deferred.
export function createReceiptPaintBarrier({frame=callback=>requestAnimationFrame(callback),cancelFrame=id=>cancelAnimationFrame(id),task=callback=>setTimeout(callback,0),cancelTask=id=>clearTimeout(id)}={}){
 let pending=true,frameId=null,taskId=null,resolve;
 const promise=new Promise(done=>{resolve=done;});
 const release=()=>{if(!pending)return;pending=false;if(frameId!==null)cancelFrame(frameId);if(taskId!==null)cancelTask(taskId);resolve();};
 frameId=frame(()=>{if(!pending)return;frameId=frame(()=>{if(!pending)return;frameId=null;taskId=task(release);});});
 return Object.freeze({promise,release,get pending(){return pending;}});
}
