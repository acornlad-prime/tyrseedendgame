// Bounded timings of real UI work, not a benchmark or a simulation driver.
// Records only phase names, durations, tab/action names and markup size.
const samples=[];
let notices=0;
export function recordUiTiming(phase,duration,context={}){
 const row={phase,ms:Math.round(duration*10)/10,...context};
 samples.push(row);if(samples.length>120)samples.shift();
 if(duration>=100&&['paint-total','native-action','save','save-serialize','save-storage-write'].includes(phase)&&notices<20){
  notices++;console.info('[LH performance]',JSON.stringify(row));
 }
}
export function timeUiWork(phase,work,context={}){
 const start=performance.now();
 try{return work();}finally{recordUiTiming(phase,performance.now()-start,context);}
}
// Copies only: reading diagnostics cannot mutate game or timing state.
window.longHungerPerformance=Object.freeze({read:()=>samples.map(row=>({...row}))});

export function formatUiTimings(){
 return samples.slice(-80).map(row=>`${row.phase}${row.tab?` [${row.tab}]`:''}${row.action?` [${row.action}]`:''}${row.reason?` [${row.reason}]`:''}: ${row.ms} ms${row.chars?` (${row.chars} characters)`:''}`).join('\n')||'No timings recorded yet.';
}
