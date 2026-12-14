#!/usr/bin/env node
/** CI-only UI acceptance. No injected game state, grants, private commands or clocks.
 * Fresh controls cover thaw/access; later segments import unchanged earned saves.
 * Run after build and opening-playthrough.mjs, with Playwright installed in CI. */
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
if(!process.env.CI) throw Error('This browser acceptance runs only in the approved CI environment.');
const dir=resolve('browser-results/opening'), earned=resolve(process.env.OPENING_CHECKPOINT_DIR||'artifacts/opening/quiet-earned-ci');
const port=Number(process.env.OPENING_BROWSER_PORT||4177), base=`http://127.0.0.1:${port}`;
const report={startedAt:new Date().toISOString(),status:'running',segments:[],errors:[],coverageGaps:['The fresh browser segment stops after initial colony/access choices. Later segments use unchanged native-earned checkpoints, not a continuous browser playthrough.','No full campaign, ending or pacing claim.']};
let browser,server,lastPage,timer;
const hash=b=>createHash('sha256').update(b).digest('hex');
await mkdir(dir,{recursive:true});
const capture=async(page,name)=>page.screenshot({path:resolve(dir,`${name}.png`),fullPage:true,timeout:5000});
const paint=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
async function visible(page,selector){await page.locator(selector).first().waitFor({state:'visible',timeout:15000});}
async function newPage(){const context=await browser.newContext({viewport:{width:1440,height:1050},reducedMotion:'reduce'});const page=await context.newPage();lastPage=page;page.setDefaultTimeout(15000);page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});await page.goto(base,{waitUntil:'networkidle'});return page;}
async function begin(page){await visible(page,'[data-ui="begin-life"]');await page.locator('[data-ui="begin-life"]').click();await visible(page,'[data-ui="tutorial-continue"]');}
async function lessons(page,expected){
 const titles=[];
 if(expected)await visible(page,'[data-ui="tutorial-continue"]');
 for(let i=0;i<5;i++){
  await paint(page);
  if(!await page.locator('[data-ui="tutorial-continue"]').isVisible())break;
  const title=await page.locator('[role="dialog"] h2').innerText();
  assert.ok(!titles.includes(title),`Repeated automatic lesson: ${title}`);titles.push(title);
  const pausedSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));
  assert.equal(pausedSave.paused,true,'Tutorial did not persist a paused world');
  const clock=pausedSave.elapsed;
  // Observe rendering frames without injecting time or a simulation command.
  await page.evaluate(()=>new Promise(resolve=>{let n=0;function frame(){if(++n===12)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);}));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')).elapsed),clock,'Saved native time changed under tutorial');
  await page.locator('[data-ui="tutorial-continue"]').click();
 }
 if(expected)assert.ok(titles.includes(expected),`Missing lesson ${expected}: ${titles.join(', ')}`);
 return titles;
}
async function resume(page){const button=page.locator('[data-action="pause"]');if(await button.getAttribute('aria-label')==='Resume')await button.click();}
async function pause(page){const button=page.locator('[data-action="pause"]');if(await button.getAttribute('aria-label')==='Pause')await button.click();}
async function settings(page){await page.locator('[data-ui="settings"]').click();await visible(page,'[data-ui="import"]');}
async function importCheckpoint(page,name,manifest){
 const row=manifest.find(x=>x.name===name);assert.ok(row,`Missing earned checkpoint ${name}`);
 const path=resolve(earned,`${name}.json`),bytes=await readFile(path);
 assert.equal(hash(bytes),row.sha256,`Checkpoint hash mismatch: ${name}`);assert.equal(row.kind,'earned');assert.deepEqual(row.assistance,[]);
 await settings(page);
 const chooser=page.waitForEvent('filechooser');await page.locator('[data-ui="import"]').click();await(await chooser).setFiles(path);
 await page.locator('[data-ui="import"]').waitFor({state:'hidden'});
 return {name,sha256:row.sha256,nativeElapsed:row.nativeElapsed,state:JSON.parse(bytes)};
}
async function run(){
 const provenance=JSON.parse(await readFile(resolve(earned,'provenance.json')));
 assert.equal(provenance.kind,'earned');assert.deepEqual(provenance.assistance,[]);
 const manifest=JSON.parse(await readFile(resolve(earned,'checkpoints.json')));
 report.provenance={gitCommit:provenance.gitCommit,sourceManifestSha256:hash(JSON.stringify(provenance.sourceFiles)),directory:earned};
 server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{server.stdout.on('data',b=>{if(String(b).includes('Local:'))resolve();});server.once('error',reject);server.once('exit',code=>reject(Error(`Server exited ${code}`)));});
 browser=await chromium.launch({headless:true});
 const fresh=await newPage();await begin(fresh);await capture(fresh,'01-awakening-lesson');
 const initialLessons=await lessons(fresh,'Find food before you grow');
 await fresh.locator('[data-action="speed"][data-value="10"]').click();await resume(fresh);
 await fresh.locator('[data-key="micro-option-thaw"] [data-action="life-microbe-start"]').click();
 await visible(fresh,'.micro-stage-cell');
 await visible(fresh,'.micro-priorities');assert.match(await fresh.locator('.micro-priorities').innerText(),/accessible here/);
 await fresh.locator('[data-key="micro-option-colony-thaw"] [data-action="life-microbe-start"]').click();
 await fresh.locator('[data-action="life-microbe-sense"]').click();
 await visible(fresh,'[data-action="life-microbe-access"]');
 await fresh.getByRole('button',{name:'Reach exposed runoff',exact:true}).click();
 await fresh.locator('[data-action="life-microbe-access"]:disabled').filter({hasText:'Reach exposed runoff'}).waitFor();
 await fresh.getByRole('button',{name:'Stay sheltered',exact:true}).click();
 await visible(fresh,'.micro-stage-colony');await pause(fresh);await fresh.locator('.sidebar [data-ui="save"]').click();await capture(fresh,'02-earned-colony-access');
 await fresh.reload({waitUntil:'networkidle'});await visible(fresh,'.micro-stage-colony');
 assert.equal(await fresh.locator('[data-ui="tutorial-continue"]').count(),0,'Awakening repeated after reload');
 report.segments.push({id:'fresh-to-colony',status:'passed',lessons:initialLessons,actions:'Birthplace, thaw, sheltered colony, sense gradient, exposed runoff, return to shelter, save/reload. Native 10× rates; no grants.'});
 await fresh.context().close();
 for(const name of ['emerged','firstfeeding','final']){
  const page=await newPage();await begin(page);await lessons(page,'Find food before you grow');
  const checkpoint=await importCheckpoint(page,name,manifest);
  const seen=await lessons(page,'Choose your first organs');
  await page.locator('.sidebar [data-tab="body"], nav [data-tab="body"]').first().click();
  await visible(page,'.resources');const header=await page.locator('.resources').innerText();
  assert.match(header,/Stored food/i);assert.match(header,/Energy used \/ available/i);assert.match(header,/Work attention/i);
  await visible(page,'.detection-strip');await page.locator('.detection-strip > summary').click();assert.match(await page.locator('.detection-strip').innerText(),/Exposure measures traces/);
  await page.locator('[data-key="opening-account"] > summary').click();assert.match(await page.locator('[data-key="opening-account"]').innerText(),/All-body net food rate/);
  await page.locator('[data-key="body-shape-details"] > summary').click();
  await page.locator('[data-body-inspection="landscape"]').click();await visible(page,'.living-anatomy-key');
  const site=checkpoint.state.sites.find(s=>s.id===checkpoint.state.selectedSite);
  const svg=page.locator('.living-area-scene');
  assert.equal(await svg.locator('[data-key="anatomy-core"]').count(),site.core?1:0);
  const glyphs=await svg.locator('[data-installed-count]').evaluateAll(nodes=>nodes.map(n=>({id:n.getAttribute('data-key').replace('anatomy-',''),count:Number(n.getAttribute('data-installed-count'))})));
  assert.equal(glyphs.length,Math.min(8,Number(!!site.core)+Object.values(site.organs).filter(n=>n>0).length),'Installed anatomy missing or invented');
  for(const glyph of glyphs)assert.equal(glyph.count,glyph.id==='core'?1:site.organs[glyph.id]);
  assert.equal(await svg.locator('[data-key^="asset-organ-"]').count(),0);
  assert.match(await page.locator('.living-area-panel').innerText(),/not a placement mechanic/);
  if(name==='firstfeeding'){await visible(page,'[data-key="encounter-receipt"]');assert.match(await page.locator('[data-key="encounter-receipt"]').innerText(),/1 person consumed/);}
  await capture(page,`03-${name}-body`);
  await page.locator('#goal-planner > details > summary').click();await visible(page,'#planning-goal');
  const selected=await page.locator('#planning-goal').inputValue();
  await page.locator('#goal-planner .planning-link[data-tab]').first().click();
  assert.equal(await page.locator('#planning-goal').inputValue(),selected,'Planner selection changed with navigation');
  const territory=page.locator('.sidebar [data-tab="map"]');
  if(await territory.count()){await territory.click();await visible(page,'#planning-goal');assert.equal(await page.locator('#planning-goal').inputValue(),selected,'Planner selection changed on Territory tab');}
  const life=page.locator('.sidebar [data-tab="life"], nav [data-tab="life"]').first();
  let mother='not available';
  if(await life.count()){
   await life.click();const story=page.locator('[data-key="life-section-story"] > summary');
   if(await story.count())await story.click();
   const panel=page.locator('#evolution-mother-panel');
   if(await panel.count()){
    const unanswered=panel.locator('[data-action="life-mother-presence-answer"]');
    if(await unanswered.count()){assert.match(await panel.innerText(),/Personal response only/);assert.match(await panel.innerText(),/do not build, spend biomass or improve production/);mother='response-only distinction visible';}
    else mother='existing response recorded';
    await capture(page,`04-${name}-mother`);
   }
  }
  await settings(page);await page.locator('[role="dialog"] [data-ui="save"]').click();await page.locator('[data-ui="close"]').click();
  await page.reload({waitUntil:'networkidle'});await visible(page,'.resources');await paint(page);
  assert.equal(await page.locator('[data-ui="tutorial-continue"]').count(),0,'Completed adult tutorial repeated on reload');
  await capture(page,`05-${name}-reloaded`);
  report.segments.push({id:`earned-import-${name}`,status:'passed',sha256:checkpoint.sha256,nativeElapsed:checkpoint.nativeElapsed,lessons:seen,installedGlyphs:glyphs,mother});
  await page.context().close();
 }
 assert.deepEqual(report.errors,[],'Browser JavaScript/console errors');report.status='passed';
}
try{await Promise.race([run(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Opening browser acceptance exceeded 230-second wall budget')),230000);})]);}
catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;if(lastPage&&!lastPage.isClosed())await capture(lastPage,'failure').catch(()=>{});}
finally{clearTimeout(timer);await browser?.close().catch(()=>{});server?.kill('SIGTERM');report.finishedAt=new Date().toISOString();await writeFile(resolve(dir,'results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
