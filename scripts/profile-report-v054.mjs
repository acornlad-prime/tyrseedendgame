/** Bounded pure-view CPU diagnostic; not a browser latency or throughput test.
 * node scripts/profile-report-v054.mjs [source-root] [output-prefix]
 * Run baseline and candidate in fresh processes on the same machine.
 */
import inspector from 'node:inspector';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]||'.'),out=resolve(process.argv[3]||'/tmp/v054-report-profile');
const load=p=>import(pathToFileURL(join(root,p)).href);
const {createBiologicalScenario}=await load('scripts/helpers/v050-biological-scenario.mjs');
const {getView}=await load('src/engine.js');
const state=createBiologicalScenario().state,before=JSON.stringify(state),hash=x=>createHash('sha256').update(x).digest('hex');
const readHashes=()=>Object.fromEntries(readdirSync(join(root,'src')).filter(p=>p.endsWith('.js')).sort().map(p=>[p,hash(readFileSync(join(root,'src',p)))]));
const sourceHashes=readHashes();
for(let i=0;i<3;i++)getView(state);
const session=new inspector.Session();session.connect();
const post=(method)=>new Promise((res,rej)=>session.post(method,(e,r)=>e?rej(e):res(r)));
await post('Profiler.enable');await post('Profiler.start');const samples=[];
for(let i=0;i<15;i++){const phases=[],start=performance.now();getView(state,{profile:(phase,ms)=>phases.push({phase,ms})});samples.push({ms:performance.now()-start,phases});}
const {profile}=await post('Profiler.stop');session.disconnect();
assert.equal(JSON.stringify(state),before,'projection must not change authority');
const sorted=samples.map(s=>s.ms).sort((a,b)=>a-b),report={kind:'pure synchronous projection CPU; not browser acceptance',sourceRoot:root,sourceHashes,sourceUnchanged:JSON.stringify(sourceHashes)===JSON.stringify(readHashes()),fixture:'v050 createBiologicalScenario paid native actions',stateSha256:hash(before),warmups:3,count:15,node:process.version,medianMs:sorted[7],minMs:sorted[0],maxMs:sorted.at(-1),stateUnchanged:true,samples};
writeFileSync(out+'.json',JSON.stringify(report,null,2));writeFileSync(out+'.cpuprofile',JSON.stringify(profile));console.log(JSON.stringify({output:out,medianMs:report.medianMs,minMs:report.minMs,maxMs:report.maxMs,stateSha256:report.stateSha256}));
