/** Minimal changed-feedback proof. Never replays a paired objective or its paid wait. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import http from 'node:http';
import {fingerprintFiles} from './build.mjs';
import {assertPairedAuditContextV071} from './paired-phase-clicks-ci-v071.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
export const STATUS_INPUT_PLAN='docs/qa/release-v072/wait-status-input.json';
export function assertDiagnosticMessageDelta(raw,priorModuleSha256){
 const source=raw.toString(),oldMessage='The selected paid organ growth completed.',newMessage='The organ is built.';
 const before="return end('condition','"+oldMessage+"');",after="return end('condition','"+newMessage+"');";
 assert.equal(source.split(after).length,2,'Exactly one final success literal');assert(!source.includes(before));
 assert.equal(hash(source.replace(after,before)),priorModuleSha256,'Every original diagnostic module byte is reconstructed');
 return {priorModuleSha256,moduleSha256:hash(raw),oldMessage,newMessage};
}

export function assertMinimalStatusEndpoint(before,after,historical){
 assert.equal(before.elapsed,463.5);assert.equal(after.elapsed,463.75);assert.equal(after.elapsed-before.elapsed,.25);
 assert.equal(before.projects.find(p=>p.id==='p10')?.progress,13.75);
 assert.equal(after.projects.some(p=>p.id==='p10'),false);assert.equal(after.sites.find(s=>s.id==='hollow').organs.feeder,1);
 assert.equal(after.paused,true);assert.equal(after.advanceUntil.active,null);assert.equal(after.advanceUntil.last.status,'condition');
 assert.equal(after.advanceUntil.last.message,'The organ is built.');
 assert.equal(historical.advanceUntil.last.status,'blocked');
 const omitWait=s=>{const t=structuredClone(s);delete t.advanceUntil;return t;};assert.deepEqual(omitWait(after),omitWait(historical),'Every non-wait state field equals original physical terminal');
}
export async function runAdvanceStatusBrowserV072(){
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();assertPairedAuditContextV071({env:process.env,event:JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH)),head});
 const out='browser-results/advance-status-v072';assert(!existsSync(out));await mkdir(out,{recursive:true});
 const planRaw=await readFile(STATUS_INPUT_PLAN),plan=JSON.parse(planRaw);
 assert.equal(plan.kind,'diagnostic-derived-final-quarterstep-status-proof-v072');
 const pinned=async item=>{assert(!item.path.startsWith('/')&&!item.path.split('/').includes('..'));const b=await readFile(item.path);assert.equal(hash(b),item.sha256);return b;};
 const inputRaw=await pinned(plan.input),input=JSON.parse(inputRaw),historical=JSON.parse(await pinned(plan.historicalTerminal)),diagnostic=JSON.parse(await pinned(plan.diagnostic));
 assert.equal(input.elapsed,463.5);assert.equal(input.paused,true);assert.equal(diagnostic.nativeSeconds,14);assert.equal(diagnostic.penultimate.sha256,plan.input.sha256);assert.equal(diagnostic.pairedEvidenceReplaced,false);
 const source=await fingerprintFiles(resolve('src'));assert.equal(source.sha256,plan.sourceSha256);const voiceDelta=assertDiagnosticMessageDelta(await readFile('src/advance-until.js'),diagnostic.advanceUntilSourceSha256);
 const buildRaw=await readFile('dist/build-manifest.json'),build=JSON.parse(buildRaw);assert.equal(build.sourceSha256,source.sha256);assert.equal(build.release,'0.72.0');assert.equal((await fingerprintFiles(resolve('dist',build.assetPath))).sha256,build.assetSha256);
 const result={kind:'minimal-advance-status-browser-v072',passed:false,pairedEvidenceReplaced:false,execution:{environment:'github-actions',commit:head,runId:process.env.GITHUB_RUN_ID,runUrl:`https://github.com/acornlad-prime/tyrseedendgame/actions/runs/${process.env.GITHUB_RUN_ID}`},input:plan.input,diagnostic:plan.diagnostic,planSha256:hash(planRaw),sourceSha256:source.sha256,assetSha256:build.assetSha256,manifestSha256:hash(buildRaw),indexSha256:hash(await readFile('dist/index.html')),scriptSha256:hash(await readFile(import.meta.filename)),voiceDelta,nativeSeconds:null,errors:[],artifacts:[]};
 const put=async(name,data)=>{const b=typeof data==='string'||Buffer.isBuffer(data)?data:JSON.stringify(data,null,2)+'\n';await writeFile(join(out,name),b);result.artifacts.push({path:name,sha256:hash(b)});};
 const persist=()=>writeFile(join(out,'result.json'),JSON.stringify(result,null,2)+'\n');await persist();
 const root=resolve('dist'),server=http.createServer(async(req,res)=>{try{let p=resolve(root,'.'+new URL(req.url,'http://local').pathname);assert(p===root||p.startsWith(root+'/'));if(p===root)p=join(p,'index.html');res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'application/octet-stream','Cache-Control':'no-store'});res.end(await readFile(p));}catch{res.writeHead(404);res.end();}});
 let browser,page;try{await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const {chromium}=await import('playwright');browser=await chromium.launch({headless:true});result.browser=browser.version();page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});page.setDefaultTimeout(10000);page.on('pageerror',e=>result.errors.push(e.message));
 await page.addInitScript(raw=>{localStorage.setItem('the-long-hunger:v1',JSON.stringify(raw));window.__statusEvents=[];document.addEventListener('click',e=>{const t=e.target.closest('button,summary')||e.target;window.__statusEvents.push({trusted:e.isTrusted,text:t.innerText,dataset:{...t.dataset}});},true);},input);
 const ready=()=>page.waitForFunction(()=>document.querySelector('#world-report-status')?.dataset.message==='World report current.'&&document.querySelector('#app')?.getAttribute('aria-busy')==='false');
 const save=()=>page.locator('.saved[data-ui="save"]').evaluate(b=>{b.click();return JSON.parse(localStorage.getItem('the-long-hunger:v1'));});
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'networkidle'});await ready();const initial=await save();assert.deepEqual(initial,input,'Exact diagnostic-derived boundary imported without gameplay change');await put('initial.json',initial);
 const controls=page.locator('[data-key="advance-until-controls"]');await controls.waitFor({state:'attached'});if(!await controls.evaluate(e=>e.open)){await controls.locator(':scope > summary').click();await ready();}const resume=page.locator('[data-advance-until-resume]');await resume.waitFor({state:'attached'});for(const parent of await resume.locator('xpath=ancestor::details').all())if(!await parent.evaluate(e=>e.open)){await parent.locator(':scope > summary').click();await ready();}
 await resume.scrollIntoViewIfNeeded();await put('before.png',await page.screenshot());await resume.click();await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('the-long-hunger:v1')||'null');return s?.elapsed===463.75&&!s.advanceUntil.active;},null,{polling:1000});await ready();const terminal=await save();await put('terminal.json',terminal);assertMinimalStatusEndpoint(initial,terminal,historical);result.nativeSeconds=.25;
 const summary=page.locator('.advance-until-summary');await summary.waitFor({state:'attached'});if(!await summary.evaluate(e=>e.open)){await summary.locator(':scope > summary').click();await ready();}const text=await summary.innerText();assert.match(text,/Condition reached/);assert.match(text,/The organ is built\./);await put('visible-summary.txt',text);await summary.scrollIntoViewIfNeeded();await put('after.png',await page.screenshot());await put('events.json',await page.evaluate(()=>window.__statusEvents));assert.deepEqual(result.errors,[]);result.passed=true;
 }catch(e){result.errors.push(e.stack);if(page){try{await put('failure.png',await page.screenshot());await put('failure-state.json',await page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')||'null')));}catch{}}}finally{await persist();await browser?.close();await new Promise(ok=>server.close(ok));}assert(result.passed,JSON.stringify(result.errors));return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log(JSON.stringify(await runAdvanceStatusBrowserV072()));
