import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile,readdir,access} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn,execFileSync} from 'node:child_process';
import {sha256} from './verify-gameplay-v061.mjs';
import {followupIdentity,verifyComprehensionV063} from './verify-comprehension-v063.mjs';
import {captureKnownIndustrialDependency,captureActiveWorkRateCaption} from './helpers/comprehension-context-gaps-v063.mjs';
export async function runComprehensionFollowupV063(){
 const build=await followupIdentity();
 if(process.argv.includes('--preflight-only')){console.log(JSON.stringify({passed:true,build,browserChecksRun:false}));return;}
 assert.equal(process.env.GITHUB_ACTIONS,'true');
 const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();assert.equal(sourceCommit,process.env.CAMPAIGN_SOURCE_SHA||process.env.GITHUB_SHA);
 const out='browser-results/ui-comprehension-v063',path=join(out,'result.json');await mkdir(out,{recursive:true});
 try{await access(path);throw Error('Never overwrite a verification attempt');}catch(e){if(e.code!=='ENOENT')throw e;}
 const sealed=[
  ['attempt-41722513555/raw-evidence.tar.gz','245cc6d631a81d43378d84962f2395e7ba64cfa0c0dc12265ba4d487594a7c2c','attempt3/attempt2/retained'],
  ['attempt-41725987389/new-evidence.tar.gz','b00ca5736c648f386f42a9e78eb40aa3455126f5339e50ce1f14a756ef261706','attempt3/attempt2'],
  ['attempt-41730385976/new-evidence.tar.gz','e43aa855b2a9cd0bf66ebbfe652639721a338a876ce3c9d4e9856e9e92a8a91f','attempt3'],
 ];
 for(const [file,hash,destination]of sealed){const archive=join('docs/qa/ui-comprehension-v063',file);assert.equal(sha256(await readFile(archive)),hash);await mkdir(join(out,destination),{recursive:true});execFileSync('tar',['-xzf',archive,'-C',join(out,destination)]);}
 const priorRaw=await readFile(join(out,'attempt3/result.json'));assert.equal(sha256(priorRaw),'1b35e6179404a5f3e38af10337571b622700ca660e7dc5641cdcd361e64ce05e');const prior=JSON.parse(priorRaw);
 assert.equal(prior.passed,false);assert.equal(prior.build.sourceSha256,'2ca7ab8072a3273dd04c5b64ecc2c7a9ef126abff3460f46225b5ff4d4913a97');assert.equal(prior.build.assetSha256,'69b0ba36acac80462a912c50c7afdbdffbc75630a901e459c4d2fba068cc0b17');assert(prior.body.passed);assert(!prior.transportReceipt.errors.length&&prior.transportReceipt.checks.every(c=>c.executed));
 const failed=prior.operationOutcomes.sessions.flatMap(s=>s.checks.filter(c=>!c.executed).map(c=>({session:s.name,id:c.id})));assert.deepEqual(failed,[{session:'earth-dependency-detail',id:'5.4-5.5-known-supply-dependency'}]);
 const r={...prior,passed:false,build,retainedPresentationBoundary:build.retainedPresentationBoundary,execution:{sourceCommit,runId:process.env.GITHUB_RUN_ID,runUrl:`https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${process.env.GITHUB_RUN_ID}`},errors:[],artifacts:[],screens:prior.screens.map(x=>({...x,png:join('attempt3',x.png),data:join('attempt3',x.data),retainedFrom:'41730385976'})),retainedAttempts:[...prior.retainedAttempts.map(x=>({...x,path:join('attempt3',x.path)})),{runId:'41730385976',sourceCommit:prior.execution.sourceCommit,path:'attempt3/result.json',resultSha256:sha256(priorRaw),archiveSha256:sealed[2][1],originalPassed:false,scope:'Only failed industrial-dependency capture and clarified work-rate caption are exercised; every successful interaction and all original failures remain preserved.'}]};
 const persist=()=>writeFile(path,JSON.stringify(r,null,2)+'\n');await persist();let server,browser;
 try{
  server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:'4199'},stdio:['ignore','pipe','pipe']});await new Promise((ok,bad)=>{const t=setTimeout(()=>bad(Error('Server timeout')),8000);server.stdout.once('data',()=>{clearTimeout(t);ok();});server.once('error',bad);});
  const {chromium}=await import('playwright');browser=await chromium.launch({headless:true});r.browser=browser.version();
  r.industry=await captureKnownIndustrialDependency({browser,url:'http://127.0.0.1:4199',out:join(out,'industry-final'),build});
  r.workRate=await captureActiveWorkRateCaption({browser,url:'http://127.0.0.1:4199',out:join(out,'work-rate-final'),build,path:join(out,'attempt3/body-final/body-adult-molt--paid-feeder-to-senses-after.save.json')});
  const check=r.industry.checks.find(c=>c.id==='5.4-5.5-known-supply-dependency');r.operationOutcomes.sessions=r.operationOutcomes.sessions.map(s=>s.name==='earth-dependency-detail'?{...s,checks:s.checks.map(c=>c.id===check.id?{...check,evidenceOrigin:'industry-final',supersedesFailedCapture:'41730385976'}:c)}:s);
  r.screens.push(...r.workRate.screens.map(x=>({...x,png:join('work-rate-final',x.png),data:join('work-rate-final',x.data)})));
  r.screens.push(...r.industry.screens.map(x=>({...x,png:join('industry-final',x.png),data:join('industry-final',x.data)})));
  async function walk(dir,prefix=''){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name),rel=prefix+e.name;if(e.isDirectory())await walk(p,rel+'/');else if(rel!=='result.json')r.artifacts.push({path:rel,sha256:sha256(await readFile(p))});}}await walk(out);
  r.passed=!r.workRate.errors.length&&r.workRate.checks.every(c=>c.executed)&&!r.industry.errors.length&&r.industry.checks.every(c=>c.executed)&&r.operationOutcomes.sessions.every(s=>!s.errors.length&&s.checks.every(c=>c.executed))&&r.screens.every(s=>!s.horizontalOverflow);await persist();assert(r.passed,'Resolve only the failed industrial-dependency capture; keep all evidence');console.log(JSON.stringify(await verifyComprehensionV063({evidencePath:path,acceptanceRun:true})));
 }catch(e){r.errors.push(String(e.stack||e));await persist();throw e;}finally{await browser?.close();server?.kill('SIGTERM');}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await runComprehensionFollowupV063();
