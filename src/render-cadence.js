// Automatic refreshes leave a quiet interval after expensive synchronous work.
// Explicit input-driven renders bypass this scheduler and remain immediate.
export function createRenderCadence({intervalMs=450,clock=()=>performance.now()}={}){
 let completedAt=0;
 return {
  runIfDue(now,render){
   if(now-completedAt<=intervalMs)return false;
   render();
   completedAt=clock();
   return true;
  },
 };
}
