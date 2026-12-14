import { appendFileSync } from 'node:fs';
const started = performance.now(), cpuStart = process.cpuUsage(), states = new WeakMap();
export function emitEarned(detail) {
  const cpu = process.cpuUsage(cpuStart);
  const line = JSON.stringify({wallSeconds:(performance.now()-started)/1000,cpuSeconds:(cpu.user+cpu.system)/1e6,...detail});
  process.stderr.write(line+'\n');
  if (process.env.LONG_HUNGER_EARNED_LOG) appendFileSync(process.env.LONG_HUNGER_EARNED_LOG,line+'\n');
}
export function guardEarned(state, stage, detail={}) {
  if (process.env.LONG_HUNGER_EARNED_GUARD !== '1') return;
  let record = states.get(state);
  if(!record || record.stage !== stage) {record={stage,last:state.elapsed,stale:0,wall:0};states.set(state,record);}
  if(record.last===state.elapsed)record.stale++;else{record.stale=0;record.last=state.elapsed;}
  const now=performance.now();
  if(record.stale>16 || now-record.wall>10000) {
    record.wall=now;
    const report={stage,elapsed:state.elapsed,paused:state.paused,event:state.event?.id,pending:state.lifeStory?.pending,ending:state.ending,staleIterations:record.stale,...detail};
    emitEarned(report);
    if(record.stale>16) throw new Error('Earned campaign stopped advancing: '+JSON.stringify(report));
  }
}
