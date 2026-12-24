// Browser and accessibility gate for the current game. Run after `npm run build`.
//
//   npm run test:browser                 every check, desktop and phone widths
//   BROWSER_WIDTH=390 BROWSER_PART=1/2   one width, first half (CI runs all four side by side)
//   BROWSER_ONLY=screens-mature          debugging; never reports the gate as passed
//
// Checks use what a player can see: buttons, imports, exports, reloads. Expected
// results come from the engine in Node. Prepared saves are interface inputs, not
// evidence that a campaign was played. Every check gets its own fresh page, and a
// failure never stops the others, so one run reports everything that is broken.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {restoreGame,act,SAVE_VERSION} from '../src/engine.js';
import {attachBrowserDiagnostics} from './helpers/browser-diagnostics.mjs';
import {publicCommandPayloadMatches} from './helpers/public-command-matching.mjs';
import {loadReleaseUiFixtures} from './helpers/release-ui-fixture-store.mjs';
import {readEarnedStellarSource,readEarnedStellarOpening,readPublishedV22,verifyPublishedV22Migration} from './helpers/hunger-browser-fixtures.mjs';

import {eatenGroundLife,firstHumanLife} from './helpers/opening-lives.mjs';
const require=createRequire(import.meta.url),widths=[1440,390],output=process.env.BROWSER_OUTPUT||'browser-results';
const selectedWidths=process.env.BROWSER_WIDTH?widths.filter(w=>w===Number(process.env.BROWSER_WIDTH)):widths;
assert(selectedWidths.length,'BROWSER_WIDTH must be 1440 or 390');
const {fixtures}=loadReleaseUiFixtures();

// Paid commands on supported screens: saved state -> where a player finds it.
const ACTIONS={
 contestedBody:{tab:'body'},repairHabitat:{tab:'body'},contestedFreight:{tab:'map'},
 pressureCampaign:{tab:'operations'},contestedStrategy:{tab:'operations'},landed:{tab:'horizons'},
 planetaryGrowth:{tab:'planet',layer:'tissue'},planetaryStarved:{tab:'planet',layer:'tissue'},
 planetaryMigrationOrder:{tab:'planet',layer:'migration'},planetaryMigrationTransit:{tab:'planet',layer:'migration'},
};
// Retired routes behind the opt-in "Lesser paths" menu. Unsupported as campaign
// choices, but old saves still hold these obligations, so they must keep working.
const LESSER_ACTIONS={
 swarm:'life',pressureInterior:'life',coexistenceLives:'life',
 pressurePolitics:'relations',contestedPolitics:'relations',stellarSafeguard:'relations',stellarInspected:'relations',
 stellarEntry:'horizons',stellarBerth:'horizons',
};
// One saved state per stage of the campaign: every tab is opened and audited.
const SCREENS={adult:'feeding',converting:'warnings',war:'contestedStrategy',mature:'planetaryMature',stellar:'stellarRoot'};
const LESSER_VIEWS=['life','relations','horizons','body','map','operations'];

const clone=value=>JSON.parse(JSON.stringify(value));
// Load through restoreGame like the real game: systems share objects (a vessel and
// its cargo), and a plain copy would silently separate them.
function native(state,action,payload={}){const next=restoreGame(clone(state)),result=act(next,action,payload);assert(result.ok,`${action}: ${result.message||result.reason}`);return clone(next);}
function nativeFixture(state,f){return native(state,f.action,{...f.payload,...(f.confirmation?{confirm:true}:{})});}

// ---- what a player does -----------------------------------------------------
const ready=async page=>{
 await page.locator('#app[aria-busy="false"]').waitFor({state:'attached'});
 await page.locator('main.workspace:not([inert])').waitFor({state:'visible'});
};
const openTab=async(page,tab)=>{await page.locator(`nav.navigation [data-tab="${tab}"]`).click();await page.locator(`main[data-key="workspace-${tab}"]`).waitFor();await ready(page);};
async function settings(page){await page.getByRole('button',{name:'Settings and saves',exact:true}).click();await page.getByRole('dialog',{name:'Settings',exact:true}).waitFor();}
async function begin(page){await page.getByRole('button',{name:'Begin this life',exact:true}).click();await page.locator('.living-stage').waitFor();}
async function importSave(page,state,{ending=false}={}){
 await settings(page);const chooser=page.waitForEvent('filechooser');
 await page.getByRole('button',{name:'Import memory',exact:true}).click();
 await(await chooser).setFiles({name:'memory.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(state))});
 if(ending)await page.getByRole('button',{name:/^Preserve this life/}).waitFor();
 else{await page.getByRole('button',{name:'Resume',exact:true}).waitFor();await ready(page);}
 assert.equal(await page.getByRole('dialog',{name:'Memory recovery',exact:true}).count(),0,'The save was rejected');
}
async function exportSave(page,{ending=false}={}){
 if(!ending)await settings(page);const pending=page.waitForEvent('download');
 await page.getByRole('button',{name:ending?/^Preserve this life/:'Export memory',exact:!ending}).click();
 const raw=JSON.parse(await readFile(await(await pending).path(),'utf8'));
 assert.equal(raw.version,SAVE_VERSION);assert.deepEqual(clone(restoreGame(clone(raw))),raw,'An exported save must load again without repair');
 if(!ending)await page.getByRole('button',{name:'Close settings',exact:true}).click();
 return raw;
}
async function reloadKeeps(page,expected,options={}){
 if(!options.ending){await settings(page);await page.getByRole('button',{name:'Save now',exact:true}).click();await page.getByRole('button',{name:'Close settings',exact:true}).click();}
 await page.reload({waitUntil:'networkidle'});
 if(options.ending)await page.getByRole('button',{name:/^Preserve this life/}).waitFor();
 else{await page.getByRole('button',{name:'Resume',exact:true}).waitFor();await ready(page);}
 assert.deepEqual(await exportSave(page,options),expected,'Reloading the page must keep the whole life');
}
/** Open every disclosure in the workspace, including ones that render lazily. */
async function openEverything(page){
 for(let round=0;round<8;round++){
  const opened=await page.evaluate(()=>{const closed=[...document.querySelectorAll('main details:not([open])')];for(const d of closed)d.open=true;return closed.length;});
  if(!opened)return;
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));await ready(page);
 }
}
async function noOverflow(page,where){assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`${where} is wider than the screen`);}
async function audit(page,where,width){
 if(!await page.evaluate(()=>!!window.axe))await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 const violations=await page.evaluate(async()=>(await window.axe.run(document,{resultTypes:['violations'],runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.map(n=>({target:n.target.join(' '),summary:n.failureSummary}))})));
 accessibility.push({where,width,violations});
}
async function findCommand(page,{action,payload={}}){
 await page.locator(`main button[data-action="${action}"]`).first().waitFor({state:'attached'});
 const matches=[];
 for(const button of await page.locator(`main button[data-action="${action}"]`).all()){
  const data=await button.evaluate(b=>({...b.dataset}));
  const sent=data.lifePayload||data.regionalPayload;
  if(sent?publicCommandPayloadMatches(JSON.parse(sent),payload,{}):Object.entries(payload).every(([key,value])=>String(data[key==='siteId'?'site':key]??value)===String(value)))matches.push(button);
 }
 assert(matches.length>0,`${action}: no button on this screen sends the expected order`);
 return matches[0];
}
async function openLesser(page,view){
 await openTab(page,'lesser');
 const enable=page.getByRole('button',{name:'Enable unsupported paths',exact:true});
 if(await enable.count()){await enable.click();await ready(page);}
 if(view){await page.locator(`[data-deprecated-view="${view}"]`).click();await page.locator(`[data-deprecated-view="${view}"][aria-pressed="true"]`).waitFor();await ready(page);}
}
async function paidAction(page,width,id,go,before){
 const f=fixtures[id];await importSave(page,f.state);await go();await openEverything(page);
 const button=await findCommand(page,f);await button.scrollIntoViewIfNeeded();
 assert(await button.isVisible(),`${f.action} is not visible`);assert(await button.isEnabled(),`${f.action} is disabled`);
 const warnings=[];page.on('dialog',dialog=>{warnings.push(dialog.message());return dialog.accept();});
 await button.click();
 if(f.confirmation)assert.deepEqual(warnings,[f.confirmation],'The player is warned about the consequences first');
 const saved=await exportSave(page);
 assert.deepEqual(saved,nativeFixture(before(clone(f.state)),f),`${id}: the button must do exactly what the engine says it does`);
 await audit(page,`after ${id}`,width);await noOverflow(page,id);await reloadKeeps(page,saved);
}
async function visitScreens(page,state,name,width){
 await importSave(page,state);const tabs=await page.locator('nav.navigation [data-tab]').evaluateAll(nodes=>nodes.map(n=>n.dataset.tab));
 assert(tabs.includes('body')&&tabs.includes('chronicle'));
 for(const tab of tabs){
  await openTab(page,tab);await openEverything(page);
  assert((await page.locator('main.workspace').innerText()).trim().length>80,`${tab} is empty`);
  await noOverflow(page,`${name} ${tab}`);await audit(page,`${name}: ${tab}`,width);
  await page.screenshot({path:`${output}/${name}-${tab}-${width}.png`});
 }
 assert.deepEqual(await exportSave(page),clone(state),'Reading screens must not change the life');
}

// ---- the checks -------------------------------------------------------------
const checks=[];const check=(label,work)=>checks.push({label,work});
const choose=(page,label)=>page.locator('.living-choice:not([disabled])',{hasText:label}).click({timeout:60000});
const painted=page=>page.locator('.living-scene canvas').evaluate(async canvas=>{await new Promise(done=>setTimeout(done,300));const {data}=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);const seen=new Set();for(let i=0;i<data.length;i+=4096)seen.add(data[i]+','+data[i+1]+','+data[i+2]);return seen.size;});
check('opening',async(page,width)=>{
 await page.getByRole('button',{name:'Begin this life',exact:true}).waitFor();await audit(page,'opening: title',width);await noOverflow(page,'title');
 await page.locator('.origin-elsewhere>summary').click();await page.locator('[data-origin="marsh"]').waitFor();await audit(page,'opening: other beginnings',width);await noOverflow(page,'other beginnings');
 await page.getByRole('button',{name:'Begin this life',exact:true}).click();await page.locator('.living-stage').waitFor();
 assert.equal(await page.getByRole('dialog').count(),0,'Nothing stands between beginning and playing');
 assert(await painted(page)>8,'The creature is drawn');await audit(page,'opening: first cell',width);
 const wake=page.locator('.living-choice',{hasText:'Wake'}),box=await wake.boundingBox();assert(box.y+box.height<=page.viewportSize().height,'The first choice is visible without scrolling');
 assert.deepEqual(await page.locator('nav.navigation [data-tab]').evaluateAll(nodes=>nodes.map(n=>n.dataset.tab)),['body','chronicle'],'A single cell has no empire screens');
 await page.getByRole('button',{name:'10×',exact:true}).click();
 await choose(page,'Wake');await choose(page,'Taste the water');await choose(page,'Hide in the ice');
 await page.locator('.living-stage[data-moment="feeding"]').waitFor({timeout:60000});await audit(page,'opening: colony',width);
 const food=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')).microbialOrigin.nextSipAt);
 const before=await food();await page.locator('.living-feed[aria-disabled="false"]').click({timeout:30000});assert(await food()>before,'Gulping feeds the creature');
 await page.getByRole('button',{name:'Pause',exact:true}).click();await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
 await openEverything(page);await page.getByRole('region',{name:'Your microscopic beginning',exact:true}).waitFor();await audit(page,'opening: look closer',width);
 await noOverflow(page,'opening');await page.screenshot({path:`${output}/opening-${width}.png`});
 const life=await exportSave(page),m=life.microbialOrigin;
 assert.equal(m.surveyed,true);assert.equal(m.jobs[0].status,'completed');assert(m.jobs.length>=2,'Growth was ordered');
 assert(life.stats.spent>=m.jobs[1].cost&&m.jobs[1].cost>0,'Growth is paid for with stored food');
 await reloadKeeps(page,life);
});
check('first-human',async(page,width)=>{
 const life=firstHumanLife();await begin(page);await settings(page);const chooser=page.waitForEvent('filechooser');
 await page.getByRole('button',{name:'Import memory',exact:true}).click();await(await chooser).setFiles({name:'memory.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(life))});
 const visit=page.getByRole('dialog',{name:'It is looking back.',exact:true});await visit.waitFor();
 assert(!/NaN|undefined/.test(await page.locator('body').innerText()),'Every number on screen is real');await audit(page,'first human',width);await noOverflow(page,'first human');await page.screenshot({path:`${output}/first-human-${width}.png`});
 assert.equal(await visit.locator('.choice:not([disabled])').count(),4,'Every answer to the first human is possible');
 await visit.locator('[data-id="capture"]').click();await visit.waitFor({state:'hidden'});await page.locator('.living-stage[data-moment="held"]').waitFor();
 await audit(page,'someone held',width);await noOverflow(page,'someone held');await page.screenshot({path:`${output}/held-${width}.png`});
 await choose(page,'Digest it');await page.locator('.living-stage[data-moment="feast"]').waitFor();
 const pause=page.getByRole('button',{name:'Pause',exact:true});if(await pause.count())await pause.click();await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
 const fed=await exportSave(page);assert.equal(fed.communityHunting.cases[0].outcome,'processed');assert(fed.localHabitat.gutKg>40,'The meal is in the gut');await reloadKeeps(page,fed);
 // Every kind of button on the creature's own card must do what it says, not only the ones that build organs.
 const gut=page.locator('.living-choice',{hasText:'Grow more gut'});await gut.click();
 const growing=await exportSave(page);assert.equal(growing.localHabitat.job?.id,'digestion','Growing more gut starts real work');
 assert(!/NaN|undefined/.test(await page.locator('body').innerText()),'Every number on screen is real');
});
check('eaten-ground',async(page,width)=>{
 const life=eatenGroundLife();await begin(page);await importSave(page,life);await page.locator('.living-stage[data-moment="spent"]').waitFor();await audit(page,'eaten ground',width);await noOverflow(page,'eaten ground');
 await page.locator('.living-choice:not([disabled])').first().click();const searching=await exportSave(page);
 assert.equal(searching.localHabitat.job?.kind,'survey','Following a scent starts a real search');
});
check('keyboard',async page=>{
 await begin(page);await importSave(page,fixtures.feeding.state);
 const map=page.locator('nav.navigation [data-tab="map"]');await map.focus();await page.keyboard.press('Enter');
 await page.locator('main[data-key="workspace-map"]').waitFor();await ready(page);
 assert.equal(await page.locator('nav.navigation [data-tab="map"]').evaluate(el=>el===document.activeElement),true,'Changing screen keeps keyboard focus');
 await settings(page);await page.keyboard.press('Escape');await page.getByRole('dialog',{name:'Settings',exact:true}).waitFor({state:'hidden'});
});
for(const [name,id] of Object.entries(SCREENS))check(`screens-${name}`,async(page,width)=>{await begin(page);await visitScreens(page,fixtures[id].state,name,width);});
check('screens-lesser-paths',async(page,width)=>{
 const {state}=fixtures.planetaryMature;await begin(page);await importSave(page,state);await openTab(page,'lesser');
 assert.deepEqual(await exportSave(page),clone(state),'Opening the menu does not switch retired paths on');
 for(const view of LESSER_VIEWS){await openLesser(page,view);await openEverything(page);await noOverflow(page,`lesser ${view}`);await audit(page,`lesser paths: ${view}`,width);}
 assert.deepEqual(await exportSave(page),native(state,'deprecated-paths-toggle',{enabled:true}));
});
for(const [id,{tab,layer}] of Object.entries(ACTIONS))check(`action-${id}`,async(page,width)=>{
 await begin(page);
 await paidAction(page,width,id,async()=>{
  await openTab(page,tab);if(!layer)return;
  await page.locator(`button[data-ui="planetary-region"][data-region-id="${fixtures[id].selectedRegionId||'site:granary'}"]`).first().click();await ready(page);
  await page.locator(`[data-ui="planetary-layer"][data-layer="${layer}"]`).click();await ready(page);
 },state=>state);
});
for(const [id,view] of Object.entries(LESSER_ACTIONS))check(`lesser-action-${id}`,async(page,width)=>{
 await begin(page);await paidAction(page,width,id,()=>openLesser(page,view),state=>native(state,'deprecated-paths-toggle',{enabled:true}));
});
check('separated-body',async(page,width)=>{
 await begin(page);let expected=clone(fixtures.continuity.state);await importSave(page,expected);
 for(const action of ['mind-isolate','mind-reunite']){
  await openTab(page,'body');await openEverything(page);await page.locator(`[data-mind-preview="${action}"]`).click();
  await(await findCommand(page,{action,payload:{siteId:'marsh'}})).click();expected=native(expected,action,{siteId:'marsh'});
  if(action==='mind-isolate')assert.equal(await page.getByRole('region',{name:'Received place report',exact:true}).getAttribute('data-knowledge-status'),'report');
  assert.deepEqual(await exportSave(page),expected);await reloadKeeps(page,expected);await audit(page,action,width);
 }
});
check('old-save-v022-completed-life',async(page,width)=>{
 const published=readPublishedV22();await begin(page);await importSave(page,published,{ending:true});
 const saved=await exportSave(page,{ending:true});verifyPublishedV22Migration(published,saved);await audit(page,'completed v0.22 life',width);await reloadKeeps(page,saved,{ending:true});
});
check('old-save-v023-stellar-life',async(page,width)=>{
 await begin(page);await importSave(page,readEarnedStellarSource());
 const expected=clone(readEarnedStellarOpening());expected.paused=true;
 assert.deepEqual(await exportSave(page),expected,'An old save keeps its material and history');await audit(page,'v0.23 stellar life',width);await reloadKeeps(page,expected);
});

// ---- runner -----------------------------------------------------------------
const [part,parts]=(process.env.BROWSER_PART||'1/1').split('/').map(Number);
assert(Number.isInteger(part)&&Number.isInteger(parts)&&part>=1&&part<=parts,'BROWSER_PART must look like 1/2');
const only=process.env.BROWSER_ONLY?.split(','),selected=checks.filter((c,i)=>i%parts===part-1&&(!only||only.includes(c.label)));
const release=JSON.parse(await readFile('package.json','utf8')).version,accessibility=[],passed=[],failures=[];
await mkdir(output,{recursive:true});await readFile('dist/index.html','utf8');
const {chromium}=await import('playwright');
const server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const origin=await new Promise((resolve,reject)=>{server.stdout.once('data',line=>resolve(String(line).match(/http:\/\/[\d.:]+/)[0]));server.once('exit',code=>reject(Error(`Server exited ${code}`)));setTimeout(()=>reject(Error('Server startup exceeded 10 seconds')),10000).unref();});
 browser=await chromium.launch({headless:true});
 for(const width of selectedWidths)for(const {label,work} of selected){
  const started=performance.now(),errors=[],firstAudit=accessibility.length;
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',acceptDownloads:true}),page=await context.newPage();
  page.setDefaultTimeout(20000);attachBrowserDiagnostics(page,{width,errors,stage:()=>label});
  try{
   await page.goto(origin,{waitUntil:'networkidle'});await work(page,width);
   assert.deepEqual(errors,[],'Browser errors');
   const found=accessibility.slice(firstAudit).flatMap(a=>a.violations.map(v=>`${a.where}: ${v.id} (${v.nodes.length}) ${v.nodes.slice(0,3).map(n=>n.target).join(' ; ')}`));
   assert.equal(found.length,0,`Accessibility problems:\n${found.join('\n')}`);
   passed.push({label,width});console.log(`ok     ${label} ${width}px ${((performance.now()-started)/1000).toFixed(1)}s`);
  }catch(error){
   const failure={label,width,message:error.message,stack:error.stack,browserErrors:errors};failures.push(failure);
   try{await page.screenshot({path:`${output}/failure-${label}-${width}.png`,fullPage:true});failure.visibleText=await page.locator('body').innerText();}catch(e){failure.evidenceError=e.message;}
   console.log(`FAILED ${label} ${width}px ${((performance.now()-started)/1000).toFixed(1)}s\n       ${error.message.slice(0,1200).replace(/\n/g,'\n       ')}`);
  }
  await context.close();
 }
}finally{
 await browser?.close();server.kill();
 await writeFile(`${output}/accessibility.json`,JSON.stringify(accessibility,null,2));
 await writeFile(`${output}/result.json`,JSON.stringify({passed:!failures.length&&!only&&passed.length===selected.length*selectedWidths.length,release,widths:selectedWidths,part:`${part}/${parts}`,partial:!!only,checks:passed,failures},null,2));
}
console.log(`${release}: ${passed.length} passed, ${failures.length} failed, ${accessibility.length} accessibility audits.`);
if(failures.length||!passed.length)process.exitCode=1;
if(only){console.log('BROWSER_ONLY was set: the full gate did not run.');process.exitCode=1;}
