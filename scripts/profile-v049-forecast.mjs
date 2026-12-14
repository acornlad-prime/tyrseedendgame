/** Isolate computeForecast only against a supplied baseline checkout; no production debug exports. */
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [baselineArg,candidateArg='.',output='/tmp/v049-forecast-isolation.json']=process.argv.slice(2);
assert(baselineArg,'Usage: node scripts/profile-v049-forecast.mjs BASELINE_ROOT [CANDIDATE_ROOT] [REPORT]');
const baseline=resolve(baselineArg),candidate=resolve(candidateArg),scratch=mkdtempSync(join(tmpdir(),'lh-forecast-'));
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const segment=s=>{const start=s.indexOf('function computeForecast('),end=s.indexOf('\nfunction lateCapacityObjective(',start);assert(start>=0&&end>start);return{start,end,text:s.slice(start,end)};};
try{
 const old=readFileSync(join(baseline,'src/engine.js'),'utf8'),next=readFileSync(join(candidate,'src/engine.js'),'utf8'),a=segment(old),b=segment(next);
 const sources={before:old,after:old.slice(0,a.start)+b.text+old.slice(a.end)},engines={};
 for(const mode of ['before','after']){
  const root=join(scratch,mode);cpSync(join(baseline,'src'),join(root,'src'),{recursive:true});writeFileSync(join(root,'package.json'),'{"type":"module"}');
  writeFileSync(join(root,'src/engine.js'),sources[mode]+'\nexport {forecast as diagnosticForecast};\n');
  engines[mode]=await import(pathToFileURL(join(root,'src/engine.js')));
 }
 const {makeAuditPair}=await import(pathToFileURL(join(baseline,'scripts/helpers/v048-active-audit-scenario.mjs'))),seed=makeAuditPair().active,rows=[];
 for(const engine of Object.values(engines))for(let i=0;i<4;i++)engine.diagnosticForecast(seed);
 for(let round=0;round<3;round++)for(const mode of round%2?['after','before']:['before','after']){
  const state=structuredClone(seed),start=performance.now();let value;
  for(let i=0;i<120;i++)value=engines[mode].diagnosticForecast(state);
  rows.push({round,mode,ms:performance.now()-start,forecastSha:hash(value),stateSha:hash(state)});
 }
 assert.equal(new Set(rows.map(r=>r.forecastSha)).size,1);assert.equal(new Set(rows.map(r=>r.stateSha)).size,1);
 const states=[structuredClone(seed),structuredClone(seed)];
 for(let i=0;i<120;i++){engines.before.step(states[0],.25);engines.after.step(states[1],.25);assert.deepEqual(states[0],states[1]);}
 for(const s of states){s.sites[0].biomass=0;s.sites[0].health=.5;}
 assert.deepEqual(engines.before.diagnosticForecast(states[0]),engines.after.diagnosticForecast(states[1]));
 assert.deepEqual(engines.before.getView(states[0]),engines.after.getView(states[1]));
 const report={scope:'Only candidate computeForecast transplanted into baseline runtime. Same earned-derived eight-command seed, three alternating120-read samples. Exact every-quarterstep state equality over120steps plus changed-health/fuel forecast and full-view equality. Diagnostic export exists only in disposable copies. Not whole-engine/browser throughput.',measuredAt:new Date().toISOString(),baseline,candidate,engineSourceSha256:Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,hash(v)])),rows,nativeStateSha:hash(states[0])};
 writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,rows},null,2));
}finally{rmSync(scratch,{recursive:true,force:true});}
