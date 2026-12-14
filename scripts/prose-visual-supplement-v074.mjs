/** Missing screenshot regions only. Never replay the accepted 18-case recipe. */
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import http from 'node:http';
import {proseSamplesV074} from './prose-browser-v074.mjs';
import {hash,proveProseDeltaV074,proseIdentityV074} from './verify-prose-release-v074.mjs';
import {restoreGame} from '../src/engine.js';
import {earthText} from '../src/earth-setting.js';
const require=createRequire(import.meta.url);
const repositoryPath=p=>{assert(typeof p==='string'&&!p.startsWith('/')&&!p.split('/').includes('..'),'Repository-relative evidence path');return p;};
export async function runVisualSupplementV074(planPath,out,{preflightOnly=false}={}){
 const ci=process.env.GITHUB_ACTIONS==='true';
 assert(ci||process.argv.includes('--cloud-local')||preflightOnly,'Use genuine CI or explicit cloud-local execution');
 if(ci){assert.equal(process.env.GITHUB_REF,'refs/heads/development/connected-pacing-v043');assert.equal(process.env.GITHUB_REPOSITORY,'acornlad-prime/tyrseedendgame');assert.match(process.env.GITHUB_RUN_ID||'',/^\d+$/);assert.equal(process.env.GITHUB_SHA,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim());}
 repositoryPath(planPath);repositoryPath(out);
 const planRaw=await readFile(planPath),plan=JSON.parse(planRaw);
 assert.equal(plan.kind,'prose-v074-missing-visual-regions');
 assert.deepEqual(plan.regions.map(r=>({sampleId:r.sampleId,width:r.width,region:r.region,selector:r.selector,targetCount:r.targetCount||1})),[
  {sampleId:'earth-life-wave',width:390,region:'target',selector:'.living-earth-story-moment > p:nth-of-type(n+3):nth-of-type(-n+5)',targetCount:3},
  {sampleId:'hunger-politics',width:390,region:'target',selector:'[data-key="hunger-strategy-cultivation"]',targetCount:1},
 ],'Only the two authorized missing mobile prose regions');
 const originalPath=repositoryPath(plan.originalReport),originalRaw=await readFile(originalPath),original=JSON.parse(originalRaw);
 assert.equal(hash(originalRaw),plan.originalReportSha256);
 assert.equal(original.passed,true);assert.equal(original.checks.length,18);assert(original.checks.every(c=>c.passed));
 const identity=await proseIdentityV074(),proof=await proveProseDeltaV074();assert.deepEqual(identity,original.identity);assert.deepEqual(proof,original.proof);
 const originals=new Map(),originalDir=dirname(originalPath);
 for(const c of original.checks)for(const f of c.artifacts){const path=join(originalDir,repositoryPath(f.path)),raw=await readFile(path);assert.equal(hash(raw),f.sha256);originals.set(path,f.sha256);}
 const samples=new Map(proseSamplesV074().map(s=>[s.id,s]));
 const seen=new Set();for(const r of plan.regions){assert(['top','bottom','target'].includes(r.region));if(r.region==='target')assert(typeof r.selector==='string'&&r.selector.length>0);assert([390,1440].includes(r.width));assert(samples.get(r.sampleId)?.html,'Only requested native HTML renderer samples are supported');assert(typeof r.reason==='string'&&r.reason.length>0);assert(['failed','unreached'].includes(r.visualDisposition));const id=r.sampleId+'-'+r.width+'-'+r.region;assert(!seen.has(id));seen.add(id);assert(original.checks.some(c=>c.id===r.sampleId+'-'+r.width));}
 if(preflightOnly)return {kind:'prose-visual-supplement-preflight-v074',passed:true,browserExecuted:false,plannedChecks:2,viewport:{width:390,height:844},identity,originalReportSha256:hash(originalRaw),originalArtifactsVerified:originals.size,planSha256:hash(planRaw)};
 try{await access(out);throw Error('Never overwrite supplement evidence');}catch(e){if(e.code!=='ENOENT')throw e;}await mkdir(out,{recursive:true});
 const {chromium}=require('playwright');
 const execution={environment:ci?'github-actions':'cloud-local',runId:ci?process.env.GITHUB_RUN_ID:null,runUrl:ci?'https://github.com/acornlad-prime/tyrseedendgame/actions/runs/'+process.env.GITHUB_RUN_ID:null,commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),ref:ci?process.env.GITHUB_REF:null,nodeVersion:process.version,playwrightVersion:require('playwright/package.json').version,executablePath:ci?chromium.executablePath():'/usr/bin/chromium'};
 execution.browserBinarySha256=hash(await readFile(ci?execution.executablePath:'/usr/lib/chromium/chromium'));if(!ci)execution.launcherSha256=hash(await readFile('/usr/bin/chromium'));
 execution.launcher={path:'scripts/hidden-bodies-browser-v054.mjs',sha256:hash(await readFile('scripts/hidden-bodies-browser-v054.mjs')),historicalJob:ci?'desktop-v054-final-copy':null,historicalArtifact:ci?'v054-final-copy':null,note:'Historical job/artifact labels only; actual scope is the two v0.74 mobile prose regions, not v0.54 desktop acceptance.'};
 const report={kind:'prose-visual-supplement-v074',passed:false,campaignAcceptance:false,nativeSeconds:0,execution,identity,proofSha256:hash(JSON.stringify(proof)),scriptSha256:hash(await readFile(new URL(import.meta.url))),plan:{path:planPath,sha256:hash(planRaw),...plan},original:{path:originalPath,sha256:hash(originalRaw),execution:original.execution,artifactCount:originals.size,artifactsPreserved:false},textDisposition:'All original 18 passed exact-text checks retained unchanged; not rerun as acceptance. Only explicitly failed/unreached visual regions captured.',checks:[],errors:[]};
 const persist=()=>writeFile(join(out,'result.json'),JSON.stringify(report,null,2)+'\n');await persist();
 const root=resolve('dist');const server=http.createServer(async(req,res)=>{try{let p=resolve(root,'.'+new URL(req.url,'http://local').pathname);assert(p===root||p.startsWith(root+'/'));if(p===root)p=join(p,'index.html');res.writeHead(200,{'Content-Type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'application/octet-stream','Cache-Control':'no-store'});res.end(await readFile(p));}catch{res.writeHead(404);res.end();}});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:execution.executablePath,...(ci?{}:{args:['--no-sandbox']})});execution.browserVersion=browser.version();
  const groups=new Map();for(const r of plan.regions){const id=r.sampleId+'-'+r.width;groups.set(id,[...(groups.get(id)||[]),r]);}
  for(const [id,regions]of groups){
   const sample=samples.get(regions[0].sampleId),width=regions[0].width,prior=original.checks.find(c=>c.id===id);
   const inputPath=join(originalDir,id+'-input.json'),inputRaw=await readFile(inputPath),state=JSON.parse(inputRaw);assert.equal(state.paused,true);assert.deepEqual(restoreGame(state),state);
   const sampleRaw=await readFile(join(originalDir,id+'-authored-sample.json'));assert.deepEqual(JSON.parse(sampleRaw),JSON.parse(JSON.stringify(sample)),'Authored sample unchanged');
   assert.equal(await readFile(join(originalDir,id+'-renderer.html'),'utf8'),sample.html);
   const context=await browser.newContext({viewport:{width,height:width===390?844:1000},isMobile:width===390,hasTouch:width===390,reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(20000);
   page.on('pageerror',e=>report.errors.push(id+': '+e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(id+': '+m.text());});
   await context.addInitScript(s=>localStorage.setItem('the-long-hunger:v1',JSON.stringify(s)),state);await page.goto('http://127.0.0.1:'+server.address().port+'/');
   const dialog=page.getByRole('dialog',{name:earthText(sample.title),exact:true});await dialog.waitFor({state:'visible'});
   await dialog.evaluate((node,html)=>{node.innerHTML='<p>AUTHORED READ-ONLY RENDERER QA. NO CAMPAIGN PROGRESS.</p>'+html;},sample.html);
   for(const detail of await dialog.locator('details').all())if(await detail.getAttribute('open')===null)await detail.locator(':scope > summary').click();
   for(const r of regions){
    const c={id:id+'-'+r.region,passed:false,region:r.region,priorVisualDisposition:r.visualDisposition,reason:r.reason,priorTextDisposition:'passed-retained',targetSelector:r.selector||null,priorCheckId:id,priorArtifact:prior.artifacts.find(f=>f.path===id+'-'+(r.region==='top'?'top':'choices')+'.png'),authoredReadOnly:true,input:{path:inputPath,sha256:hash(inputRaw)},renderer:{source:sample.source,name:sample.renderer,authoredId:sample.authoredId,htmlSha256:hash(sample.html)},elapsedBefore:state.elapsed,choiceExecutions:0,artifacts:[]};report.checks.push(c);await persist();
    await dialog.evaluate((node,{region,selector})=>{document.activeElement?.blur();window.scrollTo(0,0);let top=region==='top'?0:node.scrollHeight;if(region==='target'){const target=node.querySelector(selector);if(!target)throw Error('Missing authorized target '+selector);top=node.scrollTop+target.getBoundingClientRect().top-node.getBoundingClientRect().top-16;}node.scrollTo({left:0,top,behavior:'instant'});},r);
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    c.geometry=await dialog.evaluate(node=>({scrollTop:node.scrollTop,scrollHeight:node.scrollHeight,clientHeight:node.clientHeight,scrollLeft:node.scrollLeft,scrollWidth:node.scrollWidth,clientWidth:node.clientWidth,rect:node.getBoundingClientRect().toJSON()}));
    if(r.region==='top')assert(c.geometry.scrollTop<=1);else if(r.region==='bottom')assert(c.geometry.scrollHeight-c.geometry.clientHeight-c.geometry.scrollTop<=2);
    if(r.region==='target'){
     c.targetGeometry=await dialog.locator(r.selector).evaluateAll(nodes=>{if(!nodes.length)throw Error('Missing target region');const rects=nodes.map(n=>n.getBoundingClientRect());return {count:nodes.length,rect:{top:Math.min(...rects.map(r=>r.top)),bottom:Math.max(...rects.map(r=>r.bottom)),left:Math.min(...rects.map(r=>r.left)),right:Math.max(...rects.map(r=>r.right))},text:nodes.map(n=>n.innerText).join('\n\n')};});
     assert.equal(c.targetGeometry.count,r.targetCount||1);
     const t=c.targetGeometry.rect,d=c.geometry.rect;assert(t.top>=Math.max(0,d.top)&&t.bottom<=Math.min(width===390?844:1000,d.bottom),'Complete requested changed region must fit within the original viewport');
    }
    assert(c.geometry.scrollWidth<=c.geometry.clientWidth+1,'No horizontal clipped prose');
    const path=c.id+'.png',raw=await page.screenshot({fullPage:true});await writeFile(join(out,path),raw);c.artifacts.push({path,sha256:hash(raw),provenance:'new '+execution.environment+' missing-region capture'});
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));c.elapsedAfter=saved.elapsed;assert.equal(c.elapsedAfter,c.elapsedBefore);assert.equal(saved.paused,true);assert.deepEqual(report.errors,[]);c.passed=true;await persist();
   }
   await context.close();
  }
  assert.deepEqual(await proseIdentityV074(),identity);assert.deepEqual(await proveProseDeltaV074(),proof);assert.equal(hash(await readFile(originalPath)),plan.originalReportSha256);for(const [path,digest]of originals)assert.equal(hash(await readFile(path)),digest);report.original.artifactsPreserved=true;report.passed=true;
 }catch(e){report.errors.push(e.stack);throw e;}finally{await persist();await browser?.close();await new Promise(ok=>server.close(ok));}
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const plan=process.argv.find(x=>x.startsWith('--plan='))?.slice(7),out=process.argv.find(x=>x.startsWith('--out='))?.slice(6);assert(plan&&out,'Provide explicit authorized --plan and unique --out');console.log(JSON.stringify(await runVisualSupplementV074(plan,out),null,2));}
