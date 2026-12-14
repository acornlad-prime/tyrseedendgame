#!/usr/bin/env node
// Current-build comprehension evidence. Same player checklist; imported stages are not a full campaign.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {restoreGame,act} from '../src/engine.js';
import {loadInputs,owners} from './verify-gameplay-v061.mjs';
import {openingInputs,load,ready,openDetails,save} from './helpers/rewrite-usability-v061.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function runUiComprehensionSweep({browser,url,out,build}){
 assert.equal(process.env.GITHUB_ACTIONS,'true','Use existing authorized cloud CI only');
 await mkdir(out,{recursive:true});
 const manifest=JSON.parse(await readFile('dist/build-manifest.json'));
 assert.equal(manifest.assetPath,build.assetPath,'Capture exact acceptance build');
 const report={kind:'ui-comprehension-v062-sweep',acceptance:false,sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),build:manifest,runId:process.env.GITHUB_RUN_ID,url,viewport:{width:1366,height:768},scope:'Visible-game screen evidence using exact current build served inside authorized cloud CI. Earned/authored imported states cover later screens; NOT blind whole-campaign proof. No native simulation performance/replay suite.',screens:[],transitions:[],nativeActions:[],states:[],errors:[],dialogs:[]};
 const persist=()=>writeFile(join(out,'audit.json'),JSON.stringify(report,null,2)+'\n');await persist();

 try{
  report.browser=browser.version();
  const prepared=await loadInputs();const opening=await openingInputs(out);
  const emergedPath='tests/fixtures/cellular-opening/earned-v4-early-emerged-20261022.json';
  const emerged=restoreGame(JSON.parse(await readFile(emergedPath)));emerged.paused=true;
  const emergedOut=join(out,'emerged-input.json');await writeFile(emergedOut,JSON.stringify(emerged));
  const states=[...opening.map(x=>({...x,id:x.id==='fresh'?'fresh':x.id})),{id:'emerged',path:emergedOut,provenance:'Earned v4 emerged checkpoint, supported restore and paused only.',sourcePath:emergedPath},...['colony-guidance','battlefield-recovery','sector-post'].map(id=>({id,path:prepared.fixtures[id].path,provenance:prepared.fixtures[id].provenance}))];
  for(const stage of states){
   const context=await browser.newContext({viewport:report.viewport,reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(12000);
   const stageRecord={id:stage.id,path:stage.path||null,provenance:stage.provenance||stage.sourcePath,navigation:[],complete:false};report.states.push(stageRecord);
   page.on('pageerror',e=>report.errors.push({stage:stage.id,type:'browser-runtime',message:e.message}));
   page.on('dialog',async d=>{report.dialogs.push({stage:stage.id,type:d.type(),message:d.message(),action:'dismissed to avoid committing an unreviewed order'});await d.dismiss();});
   const capture=async(label,meta={})=>{
    await page.evaluate(()=>window.scrollTo(0,0));await page.evaluate(()=>document.fonts.ready);
    const id=`${stage.id}--${label}`,v=await page.evaluate(()=>{
     const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
     const r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height};};
     return {title:document.title,reportStatus:document.querySelector('#world-report-status')?.textContent,documentHeight:document.documentElement.scrollHeight,viewportHeight:innerHeight,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1,text:document.body.innerText,headings:[...document.querySelectorAll('h1,h2,h3,h4')].filter(visible).map(e=>({text:e.innerText,rect:r(e)})),controls:[...document.querySelectorAll('button,input,select,a,summary')].filter(visible).map(e=>({tag:e.tagName,text:e.innerText||e.getAttribute('aria-label')||e.getAttribute('title')||'',ariaLabel:e.getAttribute('aria-label'),title:e.getAttribute('title'),disabled:e.disabled||false,value:e.value??null,type:e.type||null,dataset:{...e.dataset},rect:r(e)})),closedDisclosures:[...document.querySelectorAll('details:not([open])')].filter(visible).map(e=>({key:e.dataset.key||'',summary:e.querySelector(':scope >summary')?.innerText||'',rect:r(e)}))};
    });
    const first=id+'.png',full=id+'--full.png',text=id+'.txt',data=id+'.json';
    await page.screenshot({path:join(out,first)});
    let fullCaptured=true;if(v.documentHeight<=20000&&/default|review|inspection|destination|result/.test(label))await page.screenshot({path:join(out,full),fullPage:true});else fullCaptured=false;
    await writeFile(join(out,text),v.text);await writeFile(join(out,data),JSON.stringify(v,null,2));
    report.screens.push({id,state:stage.id,label,...meta,documentHeight:v.documentHeight,extraScrollScreens:Math.max(0,(v.documentHeight-768)/768),horizontalOverflow:v.horizontalOverflow,firstViewport:first,fullPage:fullCaptured?full:null,fullPageOmission:fullCaptured?null:'Full-page image omitted for auxiliary interaction or document over20,000px; first viewport, full visible text and control positions retained.',text,data,sha256:hash(await readFile(join(out,first)))});await persist();
   };
   const navigate=async tab=>{await page.locator(`.navigation [data-tab="${tab}"]`).click();await ready(page);await page.waitForTimeout(80);};
   const inspect=async(label,fn)=>{try{const evidence=await fn();report.transitions.push({state:stage.id,label,completed:true,...(evidence?{evidence}:{})});}catch(e){report.transitions.push({state:stage.id,label,completed:false,unverified:/absent at this actual checkpoint|Screen not exposed|Disclosure absent/.test(e.message),error:String(e.message)});}await persist();};
   try{
    if(stage.id==='fresh'){
     await page.goto(report.url,{waitUntil:'networkidle'});assert.equal(await page.locator('meta[name="game-release"]').getAttribute('content'),build.release);
     const loaded=await page.evaluate(()=>[...document.scripts].map(x=>x.src));assert(loaded.some(x=>x.includes('/'+build.assetPath+'/')));
     await capture('origin-picker');await page.locator('[data-ui="begin-life"]').click();
     if(await page.locator('[data-ui="tutorial-continue"]').isVisible())await capture('first-lesson');
     for(let i=0;i<8&&await page.locator('[data-ui="tutorial-continue"]').isVisible();i++)await page.locator('[data-ui="tutorial-continue"]').click();
     await ready(page);const pause=page.locator('.time-controls [data-action="pause"]');if(await pause.getAttribute('aria-label')!=='Resume'){
      const running=await page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.paused===false);if(running){await pause.click();await ready(page);}
     }
    }else await load(page,report.url,stage.path);
    stageRecord.navigation=await page.locator('.navigation [data-tab]').evaluateAll(es=>es.map(e=>({id:e.dataset.tab,label:e.getAttribute('aria-label')||e.innerText})));
    // Each stage uses exactly the main tabs it exposes; no unlock grants.
    const wanted=stage.id==='sector-post'?stageRecord.navigation.map(x=>x.id):stage.id==='colony-guidance'?['body','map','operations','discoveries','life','horizons','chronicle']:stage.id==='battlefield-recovery'?['body','operations','life']:stage.id==='emerged'?['body','map','discoveries']:['body','chronicle'];
    for(const tab of wanted){
     if(!stageRecord.navigation.some(x=>x.id===tab)){report.transitions.push({state:stage.id,label:`tab-${tab}`,completed:false,reason:'Screen not exposed in this actual checkpoint.'});continue;}
     await inspect(`tab-${tab}`,async()=>{await navigate(tab);await capture(tab+'-default');
      // One representative expansion per screen records discoverability without changing game state.
      const details=await page.locator('main.workspace details:not([open]) > summary').evaluateAll(es=>es.filter(e=>!!e.getClientRects().length).sort((a,b)=>{const score=e=>/ongoing work|bounded operations|supply|sector|cargo|fleet|known patterns|prerequisite|routine|memory|account/i.test(e.innerText)?1:0;return score(b)-score(a);}).slice(0,1).map(e=>({key:e.parentElement.dataset.key,text:e.innerText})));
      for(const d of details){if(!d.key)continue;await inspect(`${tab}-disclosure-${d.key}`,async()=>{const l=page.locator(`details[data-key="${d.key}"]`).first();await openDetails(l);await ready(page);await capture(tab+'-open-'+d.key.replace(/[^a-zA-Z0-9_-]/g,'_'),{interaction:'Opened visible disclosure via its summary',disclosure:d.text});await l.locator(':scope >summary').click();await ready(page);});}
     });
    }
    if(['emerged','colony-guidance'].includes(stage.id))await inspect('human-warning-response-destination',async()=>{await navigate('body');const b=page.getByRole('button',{name:'Review human responses →',exact:true});if(!await b.count())throw Error('Warning CTA absent at this actual checkpoint');await capture('human-warning-before');await b.click();await ready(page);assert(await page.locator('.navigation [data-tab="life"].active').count(),'Human warning goes to Human front');await capture('human-warning-destination');});
    if(['colony-guidance','sector-post'].includes(stage.id)){
     await inspect('body-tools',async()=>{await navigate('body');const ids=await page.locator('[data-body-tool]').evaluateAll(es=>es.map(e=>e.dataset.bodyTool));for(const id of ids){await page.locator(`[data-body-tool="${id}"]`).click();await ready(page);await capture('body-tool-'+id);if(id==='shape'){const views=await page.locator('[data-body-inspection]').evaluateAll(es=>es.map(e=>e.dataset.bodyInspection));for(const view of views){await page.locator(`[data-body-inspection="${view}"]`).click();await ready(page);await capture('body-inspection-'+view);}}}});
     await inspect('world-news-journal-and-search',async()=>{const b=page.locator('[data-news-journal]').first();if(!await b.count())throw Error('News journal control absent');await b.click();await capture('world-news-journal');const query=page.locator('[data-news-query]');await query.fill('supply');await capture('world-news-search-supply');await page.locator('[data-news-close]').click();await ready(page);});
    }
    if(stage.id==='sector-post')await inspect('earth-layer-controls',async()=>{await navigate('planet');const layers=await page.locator('button[data-layer]').evaluateAll(es=>es.filter(e=>!!e.getClientRects().length).map(e=>e.dataset.layer));for(const id of layers.slice(0,5)){await page.locator(`button[data-layer="${id}"]`).first().click();await ready(page);await capture('earth-layer-'+id);}});
    if(stage.id==='fresh'||stage.id==='colony-guidance'||stage.id==='sector-post'){
     await inspect('settings',async()=>{const before=await save(page);await page.getByRole('button',{name:'Settings and saves',exact:true}).click();await capture('settings');await page.getByRole('button',{name:'Close settings',exact:true}).click();await ready(page);const after=await save(page);assert.equal(after.paused,before.paused,'Closing Settings keeps the prior paused state');assert.equal(after.elapsed,before.elapsed,'Paused Settings visit advances no time');assert.deepEqual(owners(after),owners(before));await capture('settings-closed');return {pausedBefore:before.paused,pausedAfter:after.paused,elapsedBefore:before.elapsed,elapsedAfter:after.elapsed,selectedBodyBefore:before.selectedSite,selectedBodyAfter:after.selectedSite};});
     await inspect('in-game-help',async()=>{await page.locator('[data-ui="help"]').first().click();await capture('help');for(let i=0;i<8&&await page.locator('[data-ui="tutorial-continue"]').isVisible();i++)await page.locator('[data-ui="tutorial-continue"]').click();await ready(page);});
    }
    if(stage.id==='fresh')await inspect('start-thaw-and-feedback',async()=>{await navigate('body');const b=page.locator('.micro-options [data-action="life-microbe-start"]:not([disabled])').first();await b.click();await ready(page);await capture('thaw-active-feedback');});
    if(stage.id==='sector-post'){
     await inspect('urgent-warning-remedy-destination',async()=>{
      await navigate('body');const response=page.locator('[data-key="global-strategic-warnings"] [data-invasion-open]').first();
      assert(await response.count(),'Known late warning response exists');const target=await response.getAttribute('data-invasion-open');const before=await save(page);
      await response.click();await ready(page);assert.equal(await page.locator('[data-invasion-theater]').inputValue(),target);assert(await page.locator('#invasion-nuclear-response,[data-key="invasion-nuclear-response"]').first().count(),'Response controls exist');
      assert.deepEqual(owners(await save(page)),owners(before));await capture('warning-remedy-destination');
     });
     await inspect('operation-draft-location-preserved',async()=>{
      await navigate('operations');const select=page.locator('[data-invasion-theater]'),ids=await select.locator('option').evaluateAll(es=>es.map(e=>e.value));const chosen=prepared.fixtures['sector-post'].selected.theaterId,other=ids.find(id=>id!==chosen);assert(other);
      await select.selectOption(chosen);await ready(page);const before=await save(page),account=page.locator('[data-key="invasion-theater-account"]');await openDetails(account);await ready(page);
      const field=page.locator(`[data-invasion-form-id="reclaim-${chosen}"] [data-invasion-field="amountKg"]`);await openDetails(field);await field.fill('1234');await field.dispatchEvent('change');
      await select.selectOption(other);await ready(page);await capture('draft-other-location');await select.selectOption(chosen);await ready(page);await openDetails(account);await ready(page);await openDetails(field);assert.equal(await field.inputValue(),'1234','Draft stays with its original location');
      const after=await save(page);assert.deepEqual(owners(after),owners(before),'Draft and location inspection spend nothing');await capture('draft-original-location');return {sourceTheater:chosen,otherTheater:other,field:'amountKg',draftBefore:'1234',draftAfter:await field.inputValue(),elapsedBefore:before.elapsed,elapsedAfter:after.elapsed,selectedBodyBefore:before.selectedSite,selectedBodyAfter:after.selectedSite,screens:['draft-other-location','draft-original-location']};
     });
     await inspect('pattern-use-navigation',async()=>{
      await navigate('discoveries');const known=page.locator('[data-key="known-patterns"]');if(!await known.count())throw Error('Learned pattern use controls absent at this actual checkpoint');await openDetails(known);await ready(page);
      const use=known.locator('button[data-tab]').first();await use.waitFor({state:'visible',timeout:5000});const destination=await use.getAttribute('data-tab'),before=await save(page);await capture('patterns-use-offered');await use.click();await ready(page);
      assert(await page.locator(`.navigation [data-tab="${destination}"].active`).count(),'Use link opens named screen');assert.deepEqual(owners(await save(page)),owners(before));await capture('patterns-use-destination');
     });
     await navigate('operations');
     for(const key of ['invasion-theater-account','invasion-map-overview','manual-front-'+(await page.locator('[data-invasion-theater]').inputValue())])await inspect('operation-detail-'+key,async()=>{const l=page.locator(`details[data-key="${key}"]`).first();if(!await l.count())throw Error('Disclosure absent at this checkpoint');await openDetails(l);await ready(page);await capture('operations-detail-'+key);});
     await inspect('paid-order-review-without-commit',async()=>{const b=page.locator('[data-invasion-review]:not([disabled])').filter({hasText:/Review/}).first();await openDetails(b);await b.click();await ready(page);await capture('operations-review');});
    }
    if(stage.id==='sector-post'){
     await inspect('chronicle-search-filter-pagination',async()=>{
      await navigate('chronicle');const history=page.locator('[data-key="chronicle-workspace"]');
      await history.waitFor({state:'visible'});assert(await history.locator('.chronicle-record').count()<=30);
      const before=await save(page);await history.locator('[data-chronicle-field="type"]').selectOption('routine');await ready(page);await capture('chronicle-routine-filter');
      await history.locator('[data-chronicle-reset]').click();await ready(page);
      const older=history.getByRole('button',{name:'Older',exact:true}).first();if(await older.isEnabled()){await older.click();await ready(page);await capture('chronicle-page-two');}
      await history.locator('[name="query"]').fill('supply');await history.locator('[data-chronicle-search] button').click();await ready(page);await capture('chronicle-search-supply');
      await history.locator('[data-chronicle-reset]').click();await ready(page);assert.deepEqual(await save(page),before,'History navigation never consumes or drops native records');
     });
     await inspect('current-save-reload',async()=>{const before=await save(page);await page.reload({waitUntil:'networkidle'});await ready(page);assert.deepEqual(await save(page),before,'Current paused save reload preserves authoritative state');await capture('current-save-reloaded');});
    }
    if(stage.id==='sector-post')await inspect('transport-stop-material-fate',async()=>{
     await navigate('horizons');const button=page.locator('[data-action="fleet-order-stop"]:not([disabled])').first();assert(await button.count(),'Actual repeat transport available');
     const vesselId=await button.getAttribute('data-vessel-id'),before=await save(page),expected=restoreGame(structuredClone(before));assert(act(expected,'fleet-order-stop',{vesselId}).ok);await capture('transport-stop-before');
     await button.click();await ready(page);await capture('transport-stop-result');const after=await save(page);assert.deepEqual(owners(after),owners(JSON.parse(JSON.stringify(expected))),'Stop applies exactly once without destroying cargo or cancelling passage');
     const beforePath='transport-stop-before.json',afterPath='transport-stop-after.json';await writeFile(join(out,beforePath),JSON.stringify(before));await writeFile(join(out,afterPath),JSON.stringify(after));report.nativeActions.push({action:'fleet-order-stop',payload:{vesselId},beforePath,afterPath});return {vesselId,orderCountBefore:before.fleet.orders.filter(o=>o.vesselId===vesselId).length,orderCountAfter:after.fleet.orders.filter(o=>o.vesselId===vesselId).length,screens:['transport-stop-before','transport-stop-result']};
    });
    stageRecord.complete=true;
   }catch(e){stageRecord.error=String(e.stack||e);report.errors.push({stage:stage.id,type:'stage',message:String(e.message)});try{await capture('failure-context');}catch{}}
   finally{await context.close();await persist();}
  }
  report.complete=true;report.interactionPassed=report.errors.length===0&&report.transitions.every(t=>t.completed||t.unverified||t.reason==='Screen not exposed in this actual checkpoint.');report.scopeLimitations=['Screens are reviewed in imported checkpoints as labeled, not a blind continuous playthrough.','No external documentation is shown to player-facing reviewers; source is used only to select checkpoints and locate controls.','Only representative disclosures/reviews exercised; absent/unreached conditional states remain unverified.'];await persist();console.log(JSON.stringify({auditComplete:true,acceptance:false,screens:report.screens.length,errors:report.errors.length,runId:report.runId}));
 }finally{await persist();} return report;
}
