import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {sha256} from '../verify-gameplay-v061.mjs';
import {load,ready,save,openDetails} from './rewrite-usability-v061.mjs';
export {load,ready,save,openDetails};
let captureResume=null;
/** Current release may retain explicitly verified earlier checks. No old function is rerun. */
export function configureCaptureResume(value){captureResume=value;}
export async function captureSession({browser,url,out,build,name,path,provenance,prior=null,retainedPrefix='',rerunIds=[]}){
 const retained=captureResume?.sessions?.find(s=>s.name===name);const retainedRun=captureResume?.runId||'41722513555';
 if(retained){prior={...retained,screens:[]};rerunIds=[...rerunIds,...(captureResume.rerunIds?.[name]||[])];}
 if(retained&&retained.checks.every(c=>c.executed&&!rerunIds.includes(c.id))){
  const kept={...retained,screens:[],retainedFrom:retainedRun,retainedEvidenceRoot:`retained/${retained.group}/`,checks:[]};
  return {report:kept,check:async id=>{const old=retained.checks.find(c=>c.id===id&&c.executed);assert(old,'Cannot retain an unseen check');kept.checks.push({...old,retainedFrom:retainedRun,retainedEvidenceRoot:`retained/${retained.group}/`});},finish:async()=>kept};
 }
 await mkdir(out,{recursive:true});const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(12000);
 const report={name,provenance,checks:[],screens:(prior?.screens||[]).map(x=>({...x,png:retainedPrefix+x.png,data:retainedPrefix+x.data,retainedFrom:retainedRun})),artifacts:[],errors:[],priorAttempt:prior?{runId:retainedRun,originalChecks:prior.checks}:null};
 page.on('pageerror',e=>report.errors.push(e.message));
 const persist=()=>writeFile(join(out,name+'-result.json'),JSON.stringify(report,null,2)+'\n');
 const put=async(label,value)=>{const path=name+'--'+label+'.json',bytes=JSON.stringify(value);await writeFile(join(out,path),bytes);report.artifacts.push({path,sha256:sha256(bytes)});return path;};
 const capture=async(label)=>{await page.evaluate(()=>document.fonts.ready);const data=await page.evaluate(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right}};return {scrollY,text:document.body.innerText,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1,focus:{tag:document.activeElement?.tagName,id:document.activeElement?.id,text:document.activeElement?.innerText?.slice(0,200)},headings:[...document.querySelectorAll('h1,h2,h3,h4,summary')].filter(e=>e.getClientRects().length).map(e=>({text:e.innerText,rect:rect(e)})),controls:[...document.querySelectorAll('button,input,select')].filter(e=>e.getClientRects().length).map(e=>({text:e.innerText||e.getAttribute('aria-label')||'',value:e.value,disabled:e.disabled,dataset:{...e.dataset},rect:rect(e)}))}});const png=name+'--'+label+'.png';await page.screenshot({path:join(out,png)});report.artifacts.push({path:png,sha256:sha256(await readFile(join(out,png)))});report.screens.push({id:name+'--'+label,png,data:await put(label,data),horizontalOverflow:data.horizontalOverflow});await persist();return data;};
 const check=async(id,fn)=>{const old=prior?.checks?.find(c=>c.id===id&&c.executed);if(old&&!rerunIds.includes(id)){report.checks.push({...old,retainedFrom:retainedRun,retainedEvidenceRoot:retained?`retained/${retained.group}/`:retainedPrefix});await persist();return;}try{const result=await fn();report.checks.push({id,executed:true,...result});}catch(e){report.checks.push({id,executed:false,error:String(e.stack||e)});await capture(id+'-failure').catch(()=>{});}await persist();};
 const nav=async tab=>{await page.locator(`.navigation [data-tab="${tab}"]`).click();await ready(page);};
 const detail=async(selector,label)=>{const l=page.locator(selector).first();if(!await l.count())return {available:false,selector};await openDetails(l);await ready(page);await l.scrollIntoViewIfNeeded();await capture(label);return {available:true,text:await l.innerText()};};
 await load(page,url,path);assert.equal(await page.locator('meta[name="game-release"]').getAttribute('content'),build.release);report.inputPath=await put('input',await save(page));await persist();
 return {page,report,put,capture,check,nav,detail,finish:async()=>{report.terminalPath=await put('terminal',await save(page));await persist();await context.close();return report;}};
}
