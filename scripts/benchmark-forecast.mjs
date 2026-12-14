// Compare a supplied exported memory against a separate, unchanged checkout.
// No state is written, no clock is skipped, and no browser is launched.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [savePath,baselinePath]=process.argv.slice(2);
if(!savePath||!baselinePath)throw new Error('Usage: node scripts/benchmark-forecast.mjs <memory.json> <baseline-checkout>');
const sourceURL=new URL('../src/engine.js',import.meta.url);
const engines={};
for(const [label,url] of [['baseline',pathToFileURL(resolve(baselinePath,'src/engine.js'))],['current',sourceURL]]){
  // Expose the private allocator only in this benchmark module. Its original
  // imports and production implementation are otherwise left unchanged.
  const source=readFileSync(url,'utf8').replace(/from\s+(['"])(\.\/[^'"]+)\1/g,(_,quote,path)=>`from ${quote}${new URL(path,url)}${quote}`)+'\nexport {forecast};';
  engines[label]=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
}
const raw=JSON.parse(readFileSync(savePath,'utf8'));
const states=Object.fromEntries(Object.entries(engines).map(([name,e])=>[name,e.restoreGame(raw)]));
assert.deepEqual(states.current,states.baseline);
assert.deepEqual(engines.current.forecast(states.current),engines.baseline.forecast(states.baseline));
for(const includePlanning of [false,true])assert.deepEqual(engines.current.getView(states.current,{includePlanning}),engines.baseline.getView(states.baseline,{includePlanning}));
const initial=structuredClone(states);
for(let i=0;i<300;i++)for(const [name,e] of Object.entries(engines))e.forecast(states[name]);
assert.deepEqual(states,initial,'benchmark forecasts must not mutate either state');
const samples=[];
for(let i=0;i<12;i++)for(const name of i%2?['current','baseline']:['baseline','current']){
  const cpu=process.cpuUsage(),start=performance.now();
  for(let j=0;j<100;j++)engines[name].forecast(states[name]);
  samples.push({name,wallMs:performance.now()-start,cpuMs:Object.values(process.cpuUsage(cpu)).reduce((a,b)=>a+b,0)/1000});
}
const median=values=>{const a=values.sort((a,b)=>a-b);return(a[5]+a[6])/2;};
for(const name of Object.keys(engines)){
  const rows=samples.filter(row=>row.name===name);
  console.log(JSON.stringify({name,forecastsPerSample:100,medianWallMs:median(rows.map(r=>r.wallMs)),medianCpuMs:median(rows.map(r=>r.cpuMs)),samples:rows}));
}
