// A report owns a read-only snapshot. A missing reply must not hold its controls
// forever; recovery discards the worker, never rolls back the native world.
export function createReportWatchdog(onTimeout,{timeoutMs=30000,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 let flight=null,timer=null;
 const clear=meta=>{if(meta&&meta!==flight)return false;if(timer!==null)clearTimer(timer);timer=null;flight=null;return true;};
 return {
  arm(meta){clear();flight=meta;timer=setTimer(()=>{if(flight!==meta)return;timer=null;flight=null;onTimeout(meta);},timeoutMs);},
  clear,
 };
}
export function reportStatusText({failure='',hasReport=false,current=false,reportTheater='',selectedTheater='',reportTime='',currentTime=''}={}){
 const scope=reportTheater?` Last report: ${reportTheater}.${selectedTheater&&selectedTheater!==reportTheater?` Requested: ${selectedTheater}.`:''}`:'';
 if(failure)return `World report unavailable: ${failure}. Simulation is paused.${scope} Retry the report without changing your saved world, or export memory.`;
 if(!hasReport)return 'Preparing your world report…';
 if(!current)return `Updating this world report…${scope} Order controls wait for the matching report.`;
 return reportTime!==currentTime?`Report at ${reportTime}. Current time ${currentTime}; actions are checked against the current world.`:'World report current.';
}
