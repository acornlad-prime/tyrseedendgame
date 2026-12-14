import {loadBrowserTailResume,loadCompletedBrowserEvidence} from './helpers/browser-tail-resume.mjs';
import {loadSwarmWarfareBrowserFixtures,swarmWarfareInterface} from './helpers/swarm-warfare-browser-fixtures.mjs';
// Lean combined release UI gate. Run in the authorized CI browser runner after build.
// Bounded prepared acceptance scenarios at desktop and mobile widths; not campaign evidence.
// Browser interaction is visible UI/import/export only; Node loads versioned prepared fixtures.
// The current contract owns this runner; obsolete campaign fixture suites are opt-in.
import assert from 'node:assert/strict';
import {loadReleaseUiFixtures} from './helpers/release-ui-fixture-store.mjs';
import {BROWSER_SCENARIOS} from './helpers/release-ui-fixture-construction.mjs';
import {publicCommandPayloadMatches} from './helpers/public-command-matching.mjs';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {attachBrowserDiagnostics} from './helpers/browser-diagnostics.mjs';
import {restoreGame,act,getView} from '../src/engine.js';
import {expectedHumanCooperationOutcome,seaPassengerBrowserFixture} from './helpers/human-cooperation-browser-fixtures.mjs';
import {expectedContestedOutcome} from './helpers/contested-browser-fixtures.mjs';
import {expectedCoexistenceOutcome} from './helpers/coexistence-browser-fixtures.mjs';
import {expectedEarthPressureOutcome} from './helpers/earth-pressure-browser-fixtures.mjs';
import {expectedRepairAction,repairSupport} from './helpers/v031-repair-browser-fixtures.mjs';
import {stellarContinuationFixture,expectedStellarAction,assertRestrictedStellar,assertStellarTitle,stellarSite,STELLAR_CONSENT_BROWSER_SCENARIO} from './helpers/stellar-consent-browser-fixtures.mjs';
import {expectedPlanetaryAction} from './helpers/planetary-browser-fixtures.mjs';
import {planetNumber,PLANET_MAP_LAYERS} from '../src/planetary-world-ui.js';
import {formatMass,formatMassRate,physicalScaleView} from '../src/physical-scale.js';
import {HUNGER_SAVE_VERSION,HUNGER_BROWSER_SCENARIOS,verifyHungerOutcome,readPublishedV22,verifyPublishedV22Migration,readEarnedStellarOpening,readEarnedStellarSource} from './helpers/hunger-browser-fixtures.mjs';
const require=createRequire(import.meta.url),output='browser-results',widths=[1440,390];
const scenarioLabels=[...(await readFile(new URL(import.meta.url),'utf8')).matchAll(/await check\(page,'([^']+)'/g)].map(match=>match[1]);
const resumeMode=process.env.BROWSER_RESUME_MODE||'none';
const resumeEvidence=loadBrowserTailResume({root:process.cwd(),labels:scenarioLabels,mode:resumeMode==='completed-evidence'?'stellar-desktop-tail':resumeMode});
const inheritedChecks=resumeEvidence?.inheritedChecks||[];

await mkdir(output,{recursive:true});
if(resumeEvidence)await writeFile(`${output}/resume-evidence.json`,JSON.stringify(resumeEvidence,null,2));
const release=JSON.parse(await readFile('package.json','utf8')).version;
if(resumeMode==='completed-evidence'){
 const evidence=loadCompletedBrowserEvidence({root:process.cwd(),labels:scenarioLabels,resumeEvidence});
 await writeFile(`${output}/result.json`,JSON.stringify({passed:true,release,browserChecksRun:false,verifiedPriorBrowserEvidence:true,evidence},null,2));
 console.log('Verified all 66 prior browser checks against unchanged runtime/cache inputs. No browser checks or optional pacing were rerun.');
 process.exit(0);
}

let fixtures,preflight,published,earnedStellar;
try{
  published=readPublishedV22();earnedStellar=readEarnedStellarOpening();
  ({fixtures,preflight}=loadReleaseUiFixtures());
}catch(error){await writeFile(`${output}/result.json`,JSON.stringify({passed:false,stage:'fixture-preflight',message:error.message,stack:error.stack,browserChecksRun:false,campaignAcceptance:false},null,2));throw error;}

const warfareFixtures=loadSwarmWarfareBrowserFixtures();
await writeFile(`${output}/warfare-fixture-preflight.json`,JSON.stringify({preparedFixtures:true,browserChecksRun:false,campaignAcceptance:false,states:Object.values(warfareFixtures).map(f=>({id:f.id,stateSha256:f.stateSha256,sourceCommit:f.sourceCommit,provenance:f.provenance}))},null,2));
for(const [id,f]of Object.entries(warfareFixtures))await writeFile(`${output}/prepared-warfare-${id}.json`,JSON.stringify(f.state));
for(const [id,f]of Object.entries(fixtures))await writeFile(`${output}/prepared-${id}.json`,JSON.stringify(f.state));
// Import the original schema22 source through the UI; compare with the current native schema afterward.
await writeFile(`${output}/earned-v023-stellar-opening-source.json`,JSON.stringify(readEarnedStellarSource()));
await writeFile(`${output}/hunger-fixture-preflight.json`,JSON.stringify(preflight,null,2));
// Exercise later cached continuation transformations before any browser starts.
// These use the same arguments as the UI scenarios, without construction or ticking.
stellarContinuationFixture(fixtures.stellarInspected,fixtures.stellarExtension,preflight.neutralOwnerCompatibility?.stellarExtension);
for(const id of ['cooperationSeaInTransit','cooperationSeaArrived'])
  seaPassengerBrowserFixture(fixtures[id],{arrived:id==='cooperationSeaArrived'});
if(process.argv.includes('--fixtures-only')){console.log('Versioned UI fixture contracts passed; no prerequisite construction or browser checks were run.');process.exit(0);}
await readFile('dist/index.html','utf8'); // Fail before launching if build is missing.
const {chromium}=await import('playwright');
const server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:'4187'},stdio:['ignore','pipe','inherit']});
const ready=new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error(`Server exited ${code}`)));setTimeout(()=>reject(Error('Server startup exceeded 10 seconds')),10000).unref();});
let browser,activePage,activeStage='startup';const completedChecks=[],errors=[],accessibility=[],pacing=[],deferredPacing=[];
async function check(page,label,width,work){if(inheritedChecks.some(check=>check.label===label&&check.width===width))return;activePage=page;activeStage=`${label}-${width}`;await work();await noOverflow(page,label,width);assert.deepEqual(errors,[],`Browser console/runtime errors after ${label}/${width}`);completedChecks.push({label,width});}
async function noOverflow(page,label,width){assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`${label} overflows at ${width}px`);}
async function openDetails(details){
  await details.waitFor({state:'attached'});
  assert.equal(await details.count(),1,'Disclosure must be unambiguous');
  if(await details.getAttribute('open')===null)await details.locator(':scope > summary').click();
  assert.notEqual(await details.getAttribute('open'),null);
  // Native toggle dispatch renders lazy bodies after the open attribute changes.
  // Wait for the real body, not a guessed delay or a forced hidden control.
  if(await details.getAttribute('data-lazy-disclosure')!==null)
    await details.locator(':scope > :not(summary):not(.compact-section-body):not(.card-grid), :scope > .compact-section-body > *, :scope > .card-grid > *').first().waitFor({state:'attached'});
}
async function settings(page){if(await page.getByRole('dialog',{name:'Settings',exact:true}).count())return;await page.getByRole('button',{name:'Settings and saves',exact:true}).click();await page.getByRole('dialog',{name:'Settings',exact:true}).waitFor();}
async function waitForWorldReport(page){
  await page.locator('#app[aria-busy="false"]').waitFor({state:'attached'});
  await page.locator('main.workspace:not([inert])').waitFor({state:'visible'});
  await page.locator('#world-report-status[data-message="World report current."]').waitFor({state:'visible'});
}
async function importMemory(page,path,{ending=false}={}){
  await settings(page);const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Import memory',exact:true}).click();await(await chooser).setFiles(path);
  if(ending)await page.getByRole('button',{name:/^Preserve this life/}).waitFor();else await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
  assert.equal(await page.getByRole('dialog',{name:'Memory recovery',exact:true}).count(),0);
  if(!ending)await waitForWorldReport(page);
}
async function importPrepared(page,id){await importMemory(page,`${output}/prepared-${id}.json`);}
async function exportMemory(page,label,{ending=false}={}){
  if(!ending){await waitForWorldReport(page);await settings(page);}const pending=page.waitForEvent('download');
  await page.getByRole('button',{name:ending?/^Preserve this life/:'Export memory',exact:!ending}).click();
  const path=`${output}/${label}.json`;await(await pending).saveAs(path);const raw=JSON.parse(await readFile(path,'utf8'));
  assert.equal(raw.version,HUNGER_SAVE_VERSION);assert.deepEqual(restoreGame(structuredClone(raw)),raw,`${label}: exact native round trip`);
  if(!ending)await page.getByRole('button',{name:'Close settings',exact:true}).click();return raw;
}
// Observation only: the public save is the clock; DOM text explains an event
// interruption. This deliberately imposes no throughput or speed threshold.
async function observeStellarPacing(page,width,before){
  const readVisibleClock=()=>page.evaluate(()=>({
    time:document.querySelector('.top-time')?.innerText||'',
    pauseControl:document.querySelector('button[data-action="pause"]')?.getAttribute('aria-label')||'',
    dialogs:[...document.querySelectorAll('[role="dialog"]')].filter(el=>el.getClientRects().length).map(el=>({title:el.getAttribute('aria-label'),text:el.innerText})),
  }));
  await page.getByRole('button',{name:'10×',exact:true}).click();
  const sample={width,requestedSpeed:10,requestedWallSeconds:6,startElapsed:before.elapsed,startedAt:new Date().toISOString()};
  const started=performance.now();await page.getByRole('button',{name:'Resume',exact:true}).click();
  await page.waitForTimeout(6000);
  let visible=await readVisibleClock();
  sample.observationWallSeconds=(performance.now()-started)/1000;
  sample.visibleBeforeStop=visible;sample.status='observation complete; stopping through public control';
  pacing.push(sample);
  const record=()=>writeFile(`${output}/pacing.json`,JSON.stringify({observationalOnly:true,speedThreshold:null,samples:pacing},null,2));
  await record();
  if(!visible.dialogs.length&&visible.pauseControl==='Pause'){
    // An event may arrive between reading the control and clicking it. Never
    // force a click through its overlay or answer a choice for this measurement.
    try{await page.getByRole('button',{name:'Pause',exact:true}).click({timeout:12000});}
    catch(error){
      visible=await readVisibleClock();sample.visibleAfterStopError=visible;
      if(!visible.dialogs.length&&visible.pauseControl!=='Resume'){
        sample.status='public pause interaction failed while no paused state was observed';sample.stopError=error.message;
        await record();throw error;
      }
    }
  }
  sample.observedWallSeconds=(performance.now()-started)/1000;
  sample.visibleAtStop=await readVisibleClock();sample.publicRecoveryAction=null;
  sample.interrupted=sample.visibleAtStop.dialogs.length>0||visible.dialogs.length>0||visible.pauseControl==='Resume';
  sample.status=sample.interrupted?'interrupted by a visible event or automatic pause':'manually paused after observation';
  await record();
  if(sample.visibleAtStop.dialogs.length){
    const defer=page.getByRole('dialog').getByRole('button',{name:/^Set (?:this question aside without answering|aside and return to the world)$/i});
    if(await defer.count()===1){sample.publicRecoveryAction=await defer.innerText();await defer.click();}
    else if(!await page.getByRole('button',{name:/^Preserve this life/}).count()){
      sample.status='interrupted: export blocked by an event with no public defer control';await record();
      throw Error('Pacing observation was interrupted by an event that cannot be deferred for a public export; see pacing.json');
    }
  }
  const ending=await page.getByRole('button',{name:/^Preserve this life/}).count()>0;
  const after=await exportMemory(page,`earned-stellar-pacing-${width}`,{ending});
  sample.endElapsed=after.elapsed;sample.simulatedSecondsAdvanced=after.elapsed-before.elapsed;
  sample.simulatedSecondsPerWallSecond=sample.simulatedSecondsAdvanced/sample.observedWallSeconds;
  sample.exportFile=`earned-stellar-pacing-${width}.json`;await record();
}
async function reloadAndCompare(page,label,expected,{ending=false}={}){
  if(!ending){await settings(page);await page.getByRole('button',{name:'Save now',exact:true}).click();await page.getByRole('button',{name:'Close settings',exact:true}).click();}
  await page.reload({waitUntil:'networkidle'});
  if(ending)await page.getByRole('button',{name:/^Preserve this life/}).waitFor();else await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
  assert.deepEqual(await exportMemory(page,`${label}-reload`,{ending}),expected,`${label}: browser persistence must preserve the entire paused native state`);
}
async function lifeSection(page,section){await page.locator('nav [data-tab="life"]').click();await openDetails(page.locator(`[data-key="life-section-${section}"]`));}
async function commandButton(page,action,payload,options={}){
  // Read public control attributes only. Missing or ambiguous commands fail.
  await page.locator(`button[data-action="${action}"]`).first().waitFor({state:'attached'});
  const matches=[];for(const button of await page.locator(`button[data-action="${action}"]`).all()){
    const candidate=JSON.parse(await button.getAttribute('data-life-payload')||await button.getAttribute('data-regional-payload')||'{}');
    if(publicCommandPayloadMatches(candidate,payload,options))matches.push(button);
  }
  assert.equal(matches.length,1,`${action}: exactly one matching public control`);return matches[0];
}
async function revealControl(button){
  // Commands and read-only previews share the same progressive disclosures.
  // Open real summaries; never force a hidden click or mutate game state.
  await button.waitFor({state:'attached'});
  for(const details of await button.locator('xpath=ancestor::details').all())await openDetails(details);
}
async function revealCommand(page,action,payload){
  await revealControl(await commandButton(page,action,payload));
}
async function visibleMindPreview(page,action){
  const anatomy=page.locator('#body-arrangements > details');
  if(await anatomy.count())await openDetails(anatomy);
  const button=page.locator(`[data-mind-preview="${action}"]`);
  await button.waitFor({state:'attached'});
  assert.equal(await button.count(),1,`${action}: exactly one continuity preview`);
  await revealControl(button);
  assert(await button.isVisible(),`${action}: preview is actually revealed`);
  assert(await button.isEnabled(),`${action}: preview is enabled`);
  await button.click();
}
async function visibleCommand(page,action,payload){
  const button=await commandButton(page,action,payload);
  assert(await button.isVisible(),`${action}: control is actually revealed`);assert(await button.isEnabled(),`${action}: control is enabled`);assert((await button.innerText()).trim());await button.click();
}
// Optional body arrangements remain reachable through ordinary navigation;
// missing prerequisites are not an urgent broken-body commitment.
async function progressiveNavigation(page,width){
  assert.equal(fixtures.mode.state.lifeBody.layouts.length,0,'This scenario has no installed arrangement');
  assert.equal(fixtures.mode.state.lifeBody.jobs.length,0,'This scenario has not funded restructuring');
  await page.locator('nav [data-tab="chronicle"]').click();
  const guidance=page.getByRole('region',{name:'What needs you now',exact:true});
  assert.equal(await guidance.getByRole('button',{name:'Review body plan',exact:true}).count(),0,'Unchosen optional arrangements must not create urgent review prompts');
  assert.equal(await guidance.locator('[data-key^="guidance-body:"]').count(),0,'Missing optional anatomy is not a blocked commitment');
  await page.locator('nav [data-tab="body"]').click();
  const target=page.locator('#living-world-body-plans'),details=target.locator('[data-key="living-world-details-body"]');
  await target.waitFor({state:'visible'});
  assert(await target.isVisible(),'Organism navigation reaches the real Body arrangements destination');
  assert.equal(await target.locator('.living-world-notice').count(),0,'Optional catalog has no repeated urgency banner');
  assert.match(await details.locator(':scope > summary').innerText(),/Body arrangements.*4 optional/i,'All four known but unselected arrangements are labeled optional, not current');
  await openDetails(details);
  assert.notEqual(await details.getAttribute('open'),null,'Normal disclosure opens the body catalog');
  assert(await details.locator('button[data-action]').count()>0,'The reached panel contains actual engine controls');
  assert(await details.getByRole('button',{name:'Arrange as Fan',exact:true}).isVisible(),'The Fan retains its explicit optional action');
  assert.match(await details.innerText(),/Net power: \+3\/s/i);
  const rect=await target.boundingBox();assert(rect&&rect.width>=Math.min(280,width-70),'Body destination remains readable');
  await noOverflow(page,'progressive body navigation',width);
  await target.screenshot({path:`${output}/progressive-body-${width}.png`});
  assert.deepEqual(await exportMemory(page,`progressive-navigation-${width}`),fixtures.mode.state,'Read-only catalog navigation preserves the paused save');
}
async function landscapeContrasts(page,width){
  const masks={};
  for(const [label,id] of [['intact','mode'],['depleted','depleted'],['alien','warnings']]){
    await importPrepared(page,id);await page.locator('nav [data-tab="map"]').click();
    await page.locator('[data-scroll-target="territory-environment"]').click();
    const panel=page.getByRole('region',{name:'Selected area landscape',exact:true});await panel.waitFor();
    assert.match(await panel.innerText(),/Native.*Stripped bare.*Alien tissue/is);
    assert.match(await panel.innerText(),/Naturally bare|Ice \/ rock/i);
    assert(await panel.getByText('Area, resources and control',{exact:true}).isVisible(),'Detailed measurements have a readable disclosure');
    assert.match(await panel.textContent(),/The scene shows this catchment/i);
    // Installed glyphs have their own accessible image labels; measure the
    // one landscape SVG, not every descendant image in the cutaway.
    const scene=panel.locator('svg.living-area-scene');assert.equal(await scene.count(),1);
    const box=await scene.boundingBox();
    const local=fixtures[id].state.sites.find(site=>site.id===fixtures[id].state.selectedSite);
    const installed=[...(local.core?[['core',1]]:[]),...Object.entries(local.organs).filter(([,count])=>count>0)];
    const glyphs=await scene.locator('[data-installed-count]').evaluateAll(nodes=>nodes.map(node=>[node.getAttribute('data-key').replace('anatomy-',''),Number(node.getAttribute('data-installed-count'))]));
    assert.deepEqual(glyphs,installed.slice(0,8),`${label}: cutaway shows installed counts with bounded aggregation`);
    assert.equal(await scene.locator('[data-key^="asset-organ-"]').count(),0,'No duplicate generic organ funnels appear on the surface');
    assert(await panel.locator('.living-anatomy-key').isVisible(),'The complete installed anatomy legend remains visible');
    assert.match(await panel.innerText(),/not a placement mechanic/i);
    assert(box&&box.width>=Math.min(280,width-70)&&box.height>=100,`${label}: mobile scene remains readable`);
    masks[label]=Object.fromEntries(await Promise.all(['native','depleted','alien'].map(async kind=>[kind,await scene.locator(`[data-key="terrain-${kind}"]`).getAttribute('d')])));
    for(const key of await panel.locator('.living-key').all())assert(await key.isVisible(),`${label}: legend is visible`);
    assert.equal(await panel.getAttribute('data-paused'),'true');
    assert(await panel.locator('.living-vein').evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).animationName==='none')),'Reduced motion is honored');
    await noOverflow(page,`landscape ${label}`,width);await panel.screenshot({path:`${output}/landscape-${label}-${width}.png`});
    if(label==='alien'){
      await page.locator('.workspace-footer').scrollIntoViewIfNeeded();
      assert.doesNotMatch(await page.locator('.lower-grid').innerText(),/Nothing is growing|Your attention is yours/,'Paid conversion must remain represented in the work queue');
      const knownWork=await page.locator('.lower-grid button[data-action="wait-project"]').all();
      const hungerWork=[];for(const button of knownWork){const payload=JSON.parse(await button.getAttribute('data-life-payload')||'{}');if(payload.id?.startsWith('hunger:'))hungerWork.push(button);}
      assert(hungerWork.length>0,'The actual hunger commitment keeps an owner-qualified wait control in known paid work');
      assert(await hungerWork[0].isVisible(),'The hunger commitment is visible in the current work list');
      const shell=await page.locator('.status-shell').boundingBox(),nav=await page.locator('.navigation').boundingBox(),resources=await page.getByRole('region',{name:'Resources',exact:true}).boundingBox();
      assert(shell&&Math.abs(shell.y)<2,'Time and status shell remains at the viewport top');
      assert(resources&&resources.y>=0&&resources.y+resources.height<=shell.height+2,'Resource totals remain visible while scrolling');
      assert(nav&&nav.y>=shell.height-2&&nav.y<page.viewportSize().height,'Navigation remains visible below the status shell');
      await page.screenshot({path:`${output}/persistent-navigation-${width}.png`});
      await page.locator('[data-scroll-target="territory-environment"]').click();
      const destination=await page.locator('#territory-environment').boundingBox();
      assert(destination&&destination.y>=shell.height-2,'Section jump is not hidden behind persistent status');
    }
  }
  assert.equal(masks.intact.alien,'');assert.equal(masks.intact.depleted,'');
  assert(masks.depleted.depleted.length>0);assert.equal(masks.depleted.alien,'');
  assert(masks.alien.alien.length>0);assert.notEqual(masks.alien.native,masks.intact.native);
  assert.notEqual(masks.depleted.depleted,masks.alien.depleted,'Destructive harvesting and conversion have distinct geometry');
}
// Native additions stay in the same lean scenario groups; no policy matrix.
async function localLifePanel(page,kind){
  await page.locator('nav [data-tab="life"]').click();
  const section=page.locator(kind==='paths'?'#life-paths-section':'#life-world-incorporation');
  await openDetails(section.locator(':scope > details'));
  return section.locator(`[data-key="hunger-${kind==='paths'?'paths':'incorporation'}"]`);
}
async function selectPlace(page,id){
  await page.locator('nav [data-tab="body"]').click();
  await page.locator('#build-site').selectOption(id);await waitForWorldReport(page);
}
async function nativeLocalPath(page,width){
  activeStage=`v025-native-path-${width}`;
  await importPrepared(page,'nativePath');const f=fixtures.nativePath,path=f.state.hungerPaths.journeys.at(-1);
  const panel=await localLifePanel(page,'paths');assert(await panel.locator(`[data-key="${path.id}"]`).isVisible());
  await visibleCommand(page,f.action,f.payload);const paid=await exportMemory(page,`native-path-${width}`);verifyHungerOutcome('native path',f,paid);
  assert(paid.hungerPaths.journeys.at(-1).receipt,'A path choice references actual paid native work');
  await selectPlace(page,'hollow');const away=await localLifePanel(page,'paths');
  assert.equal(await away.locator(`[data-key="${path.id}"]`).count(),0,'Remote path actions are not rendered at this body');
  const returnLink=page.locator(`#life-paths-section [data-inspect-site="${path.siteId}"]`);
  assert(await returnLink.isVisible(),'Remote commitment has a real place link');await returnLink.click();
  await page.locator(`[data-key="hunger-paths"] [data-key="${path.id}"]`).waitFor({state:'visible'});
  assert.notEqual(await page.locator('#life-paths-section > details').getAttribute('open'),null,'Place link reopens its local disclosure');
  assert(await page.locator(`[data-key="hunger-paths"] [data-key="${path.id}"]`).isVisible());
  assert.deepEqual(await exportMemory(page,`native-path-navigation-${width}`),paid,'Place inspection preserves the full paid native state');
  await panel.screenshot({path:`${output}/native-path-${width}.png`});await noOverflow(page,'native local path',width);
}
async function bodyInspection(page,width){
  await importPrepared(page,'nativeSupported');const expected=fixtures.nativeSupported.state;
  await page.locator('[data-scroll-target="body-shape"]').click();
  const tabs=page.getByRole('tablist',{name:'Inspect this body',exact:true});await tabs.waitFor({state:'visible'});
  assert.deepEqual(await tabs.getByRole('tab').allTextContents(),['Landscape','Interior','Size & stores']);
  const panel=page.locator('#body-inspection-content');
  const selected=async(id)=>{
    activeStage=`v025-body-${id}-${width}`;
    assert.equal(await tabs.locator('[aria-selected="true"]').count(),1);
    assert.equal(await page.locator(`[data-body-inspection="${id}"]`).getAttribute('aria-selected'),'true');
    assert.equal(await panel.getAttribute('aria-labelledby'),`body-inspection-${id}`);
    assert.equal(await page.getByRole('tabpanel').count(),1);await noOverflow(page,`body ${id}`,width);
  };
  await tabs.getByRole('tab',{name:'Landscape',exact:true}).click();await selected('landscape');
  assert(await panel.getByRole('region',{name:'Selected area landscape',exact:true}).isVisible());
  assert.equal(await panel.locator('.body-cutaway-scene,[data-key="physical-scale"]').count(),0);
  await page.keyboard.press('ArrowRight');await selected('interior');
  assert.equal(await page.locator('[data-body-inspection="interior"]').evaluate(el=>el===document.activeElement),true);
  const interior=panel.getByRole('region',{name:'Inside the selected body',exact:true});assert(await interior.isVisible());
  assert.equal(await interior.locator('.body-cutaway-scene [data-key="cut-continuing"]').count(),1,'Actual supported people have a continuing-life chamber');
  assert.match(await interior.innerText(),/10 supported incorporated people|10 incorporated people have active support/i);
  assert.equal(await panel.locator('[data-key="physical-scale"]').count(),0);
  const scene=await interior.locator('.body-cutaway-scene').boundingBox();assert(scene&&scene.width>=Math.min(280,width-70));
  if(width===390)assert(await interior.getByRole('list',{name:'Installed anatomy legend',exact:true}).isVisible());
  await page.waitForFunction(()=>!document.querySelector('#toast')?.classList.contains('visible'),null,{timeout:5000});
  await interior.screenshot({path:`${output}/body-interior-${width}.png`});await audit(page,'native body interior',width);
  await tabs.locator('[data-body-inspection="interior"]').press('End');await selected('stores');
  assert(await panel.locator('[data-key="physical-scale"]').isVisible());assert.equal(await panel.locator('.body-cutaway-scene').count(),0);
  await panel.screenshot({path:`${output}/body-stores-${width}.png`});
  await tabs.locator('[data-body-inspection="stores"]').press('Home');await selected('landscape');
  await page.locator('.workspace-footer').scrollIntoViewIfNeeded();
  const shell=await page.locator('.status-shell').boundingBox(),nav=await page.locator('.navigation').boundingBox();
  assert(shell&&Math.abs(shell.y)<2,'Status remains pinned during body inspection');
  assert(nav&&nav.y>=shell.height-2&&nav.y<page.viewportSize().height,'Navigation remains visible below the status shell');
  await page.screenshot({path:`${output}/body-sticky-navigation-${width}.png`});
  await page.locator('[data-scroll-target="body-shape"]').click();
  const destination=await page.locator('#body-shape').boundingBox();assert(destination&&destination.y>=shell.height-2,'Body jump clears the persistent status');
  await tabs.getByRole('tab',{name:'Interior',exact:true}).click();
  await openDetails(panel.locator('[data-key^="body-cutaway-details-"]'));
  await panel.locator('[data-section="life-world-incorporation"]').click();
  await page.locator(`[data-key="${expected.hungerIncorporation.batches[0].id}"]`).waitFor({state:'visible'});
  assert.notEqual(await page.locator('#life-world-incorporation > details').getAttribute('open'),null,'Interior support link reveals the real local group');
  assert(await page.locator(`[data-key="${expected.hungerIncorporation.batches[0].id}"]`).isVisible());
  assert.deepEqual(await exportMemory(page,`body-inspection-${width}`),expected,'All body subviews and support links are display-only');
}
async function nativeLocalPeople(page,width){
  for(const id of ['nativePetition','nativeIncorporation','nativeFeeding']){
    activeStage=`v025-${id}-${width}`;
    await importPrepared(page,id);const f=fixtures[id],panel=await localLifePanel(page,'people');
    const summary=id==='nativeFeeding'?/^Forced custody/:/^Offer continuing life at /;
    await openDetails(panel.locator('details').filter({has:page.locator('summary').filter({hasText:summary})}).first());
    await visibleCommand(page,f.action,f.payload);const saved=await exportMemory(page,`${id}-${width}`);verifyHungerOutcome(id,f,saved);
    assert.equal(saved.sites.find(s=>s.id===f.payload.siteId).population,f.state.sites.find(s=>s.id===f.payload.siteId).population,'Paid setup does not duplicate or prematurely consume residents');
    if(id==='nativeFeeding'){assert.equal(saved.hungerIncorporation.jobs.at(-1).yielded,0);await reloadAndCompare(page,`native-feeding-${width}`,saved);}
    await page.screenshot({path:`${output}/${id}-${width}.png`});await noOverflow(page,id,width);
  }
  await importPrepared(page,'nativeSupported');const f=fixtures.nativeSupported.state,batch=f.hungerIncorporation.batches[0];
  const local=await localLifePanel(page,'people');assert(await local.locator(`[data-key="${batch.id}"]`).isVisible());
  await selectPlace(page,'marsh');const away=await localLifePanel(page,'people');
  assert.equal(await away.locator(`[data-key="${batch.id}"]`).count(),0,'Another place cannot show this group as its own');
  const remoteButtons=await away.locator('button[data-life-payload]').evaluateAll(nodes=>nodes.map(n=>JSON.parse(n.dataset.lifePayload)));
  assert.equal(remoteButtons.some(p=>p.batchId===batch.id||p.siteId===batch.siteId),false,'Current-place controls cannot act on a remote group');
  const returnLink=away.locator(`[data-site="${batch.siteId}"]`).first();assert(await returnLink.isVisible());await returnLink.click();
  await page.locator(`[data-key="hunger-incorporation"] [data-key="${batch.id}"]`).waitFor({state:'visible'});
  assert.notEqual(await page.locator('#life-world-incorporation > details').getAttribute('open'),null);
  assert(await page.locator(`[data-key="hunger-incorporation"] [data-key="${batch.id}"]`).isVisible());
  await page.locator('[data-key="hunger-incorporation"]').screenshot({path:`${output}/native-supported-${width}.png`});
  assert.deepEqual(await exportMemory(page,`native-supported-navigation-${width}`),f,'Current-place links preserve living groups and their paid records');
}
async function plainLifeAccount(page,width){
  for(const id of ['nativeSupported','nativeFed']){
    activeStage=`v025-account-${id}-${width}`;
    await importPrepared(page,id);await page.locator('nav [data-tab="chronicle"]').click();
    const account=page.locator('[data-key="life-account"]');assert.equal(await account.count(),1,'Chronicle renders one life account');
    assert(await account.getByRole('heading',{name:'What your life has changed',exact:true}).isVisible());
    const summary=account.locator('.life-account-summary');assert(await summary.isVisible());
    assert.match(await summary.innerText(),/People consumed.*Incorporated residents alive.*Food recovered from people/is);
    if(id==='nativeSupported')assert.match(await summary.innerText(),/Incorporated residents alive:\s*10 people/i);
    else{assert.match(await summary.innerText(),/People consumed.*100 people/is);assert.match(await summary.innerText(),/Food recovered from people:\s*2,500 kg/i);}
    for(const key of ['life-account-details','life-account-evidence'])assert.equal(await account.locator(`[data-key="${key}"]`).getAttribute('open'),null,'Technical detail starts collapsed');
    assert.doesNotMatch(await account.innerText(),/Source:|incorporation-job-|hungerIncorporation|sourceSystem|eventId/,'The default summary uses ordinary labels');
    await page.locator('#toast.visible').waitFor({state:'hidden'});
  await account.screenshot({path:`${output}/account-${id}-${width}.png`});
    await openDetails(account.locator('[data-key="life-account-evidence"]'));assert.match(await account.innerText(),/Source:/);
    await account.locator('[data-key="life-account-evidence"] > summary').click();
    assert.deepEqual(await exportMemory(page,`account-${id}-${width}`),fixtures[id].state,'Reading and expanding evidence changes no ledger');
    await noOverflow(page,`plain account ${id}`,width);
  }
}
async function paidScenario(page,id,{section='politics',controlScope}={}){
  await importPrepared(page,id);await lifeSection(page,section);
  // Distinct panels intentionally expose some of the same native commands.
  // Select the scenario's declared disclosure, never the first global match.
  const controls=controlScope?page.locator(controlScope):page;
  if(controlScope)await openDetails(controls);
  const f=fixtures[id];await revealCommand(controls,f.action,f.payload);await visibleCommand(controls,f.action,f.payload);const saved=await exportMemory(page,`${id}-${page.viewportSize().width}`);verifyHungerOutcome(id,f,saved);return saved;
}
// v0.27 uses only visible progressive controls. The browser imports the
// prepared native owners; no engine function or hidden state is called in-page.
async function earthPressureNativeInterface(page,width){
  const cases=[
    ['pressureCampaign','operations','operations-predatory-campaigns',{siteId:fixtures.pressureCampaign.payload.siteId,sourceId:fixtures.pressureCampaign.payload.sourceId}],
    ['pressurePolitics','relations','governance-earth-politics',{id:fixtures.pressurePolitics.payload.id}],
    ['pressureInterior','life','life-world-incorporation',{batchId:fixtures.pressureInterior.payload.batchId}],
  ];
  for(const [id,tab,section,identity]of cases){
    const fixture=fixtures[id];await importPrepared(page,id);await page.locator(`nav [data-tab="${tab}"]`).click();
    await page.locator(`[data-scroll-target="${section}"]`).click();
    await revealCommand(page,fixture.action,identity);
    const control=await commandButton(page,fixture.action,identity);
    assert.deepEqual(JSON.parse(await control.getAttribute('data-life-payload')),fixture.payload,`${id}: exact reviewed native payload`);
    assert(await control.isEnabled(),`${id}: paid native choice enabled`);
    const panel=id==='pressureCampaign'?page.locator('#predatory-campaign-local'):id==='pressurePolitics'?page.locator('#earth-politics-local'):page.locator('#predatory-interior-life');
    assert(await panel.isVisible());const text=await panel.innerText();
    if(id==='pressureCampaign'){assert.match(text,/One community, a sequence of choices/);assert.match(text,/80/);}
    if(id==='pressurePolitics'){assert(text.includes(fixture.groupName));assert.match(text,/Cost: 18/);}
    if(id==='pressureInterior'){assert.match(text,/4 alive/);assert.match(text,/Refusing forced labor/);await openDetails(panel.locator('details:has(> summary:text-is("Attempts to leave · 1"))'));assert((await panel.innerText()).includes(fixture.rescueReason),'Actual rescue blocker is represented');}
    if(fixture.confirmation){
      const declined=page.waitForEvent('dialog');const first=visibleCommand(page,fixture.action,identity);const warning=await declined;assert.equal(warning.message(),fixture.confirmation);await warning.dismiss();await first;
      assert.deepEqual(await exportMemory(page,`${id}-declined-${width}`),fixture.state,`${id}: declining changes no native owner`);
      await revealCommand(page,fixture.action,identity);
      const accepted=page.waitForEvent('dialog');const clicked=visibleCommand(page,fixture.action,identity);const confirm=await accepted;assert.equal(confirm.message(),fixture.confirmation);await confirm.accept();await clicked;
    }else await visibleCommand(page,fixture.action,identity);
    const expected=expectedEarthPressureOutcome(fixture),saved=await exportMemory(page,`${id}-${width}`);
    assert.deepEqual(saved,expected,`${id}: visible choice changes exactly the real native owners`);
    await reloadAndCompare(page,`${id}-${width}`,saved);
    await page.locator(`nav [data-tab="${tab}"]`).click();await page.locator(`[data-scroll-target="${section}"]`).click();
    await noOverflow(page,id,width);await page.screenshot({path:`${output}/${id}-${width}.png`,fullPage:true});await audit(page,id,width);
  }
}

async function contestedInterface(page,width){
  for(const id of ['contestedFreight','contestedBody','contestedPolitics','contestedStrategy']){
    activeStage=`${id}-${width}`;
    const f=fixtures[id];assert(f,`${id}: prepared native contract exists`);await importPrepared(page,id);
    await page.locator(`nav [data-tab="${f.tab}"]`).click();
    await page.locator(`[data-scroll-target="${f.section}"]`).click();
    const panel=page.locator(`#${f.section}`);assert(await panel.isVisible(),`${id}: current choices are reachable`);
    await revealCommand(page,f.action,f.payload);
    await panel.screenshot({path:`${output}/${id}-choice-${width}.png`});
    if(f.confirmation){
      const pending=page.waitForEvent('dialog'),clicked=visibleCommand(page,f.action,f.payload),dialog=await pending;
      assert.equal(dialog.message(),f.confirmation);await dialog.accept();await clicked;
    }else await visibleCommand(page,f.action,f.payload);
    const saved=await exportMemory(page,`${id}-${width}`);
    assert.deepEqual(saved,expectedContestedOutcome(f),`${id}: visible choice matches actual paid native effect`);
    await reloadAndCompare(page,`${id}-${width}`,saved);
    await page.locator(`nav [data-tab="${f.tab}"]`).click();
    await page.locator(`[data-scroll-target="${f.section}"]`).click();
    await noOverflow(page,id,width);await page.locator(`#${f.section}`).screenshot({path:`${output}/${id}-result-${width}.png`});await audit(page,id,width);
  }
}

async function coexistenceInterface(page,width){
  for(const id of ['coexistenceCity','coexistenceBody','coexistenceOccupation','coexistenceLives']){
    activeStage=`${id}-${width}`;
    const f=fixtures[id];await importPrepared(page,id);
    assert((await page.locator('.workspace-footer').innerText()).toLowerCase().includes(`v${release.split('.').slice(0,2).join('.')}`),'Visible version matches the accepted build');
    await page.locator(`nav [data-tab="${f.tab}"]`).click();
    await page.locator(`[data-scroll-target="${f.section}"]`).click();
    const target=page.locator(`#${f.section}`);assert(await target.isVisible(),`${id}: native panel reached`);
    if(f.sceneTitle)assert(await target.getByText(f.sceneTitle,{exact:false}).count()>0,`${id}: earned scene is rendered`);
    await revealCommand(page,f.action,f.payload);
    if(f.sceneTitle)await page.locator(`#${f.section}`).screenshot({path:`${output}/${id}-scene-${width}.png`});
    if(f.confirmation){
      const pending=page.waitForEvent('dialog'),clicked=visibleCommand(page,f.action,f.payload),dialog=await pending;
      assert.equal(dialog.message(),f.confirmation);await dialog.accept();await clicked;
    }else await visibleCommand(page,f.action,f.payload);
    const saved=await exportMemory(page,`${id}-${width}`);
    assert.deepEqual(saved,expectedCoexistenceOutcome(f),`${id}: UI pays and records exactly the native command`);
    await reloadAndCompare(page,id+`-${width}`,saved);
    await page.locator(`nav [data-tab="${f.tab}"]`).click();
    await page.locator(`[data-scroll-target="${f.section}"]`).click();
    await noOverflow(page,id,width);await page.screenshot({path:`${output}/${id}-${width}.png`,fullPage:true});await audit(page,id,width);
  }
}

// The browser only imports, navigates, clicks and exports. All native expected
// results are computed here in Node, never by reaching into the running page.
async function humanCooperationPanel(page,fixture){
  await page.locator(`nav [data-tab="${fixture.tab}"]`).click();
  const panel=page.getByRole('region',{name:fixture.panelLabel,exact:true});
  await panel.waitFor();assert(await panel.isVisible(),'Human cooperation has a visible native destination');return panel;
}
async function humanCooperationSafeguard(page,width){
  const id='cooperationSafeguard',f=fixtures[id];await importPrepared(page,id);
  const panel=await humanCooperationPanel(page,f);await revealCommand(page,f.action,f.payload);
  const control=await commandButton(page,f.action,f.payload);
  assert.deepEqual(JSON.parse(await control.getAttribute('data-life-payload')),f.payload,'Safeguard sends the exact source-owned quote');
  assert.equal(await control.getAttribute('data-pressure-confirm'),null,'This quoted safeguard has no invented confirmation');
  assert.match(await control.locator('..').innerText(),/45 kg from your local reserve \+ 18 kg from the inspecting institution/);
  assert.match(await panel.innerText(),/earlier deaths or coercion remain recorded/i);
  await panel.screenshot({path:`${output}/${id}-choice-${width}.png`});
  await visibleCommand(page,f.action,f.payload);
  const saved=await exportMemory(page,`${id}-${width}`),expected=expectedHumanCooperationOutcome(f);
  assert.deepEqual(saved,expected,'Visible safeguard pays both real owners and preserves every other native ledger');
  const contract=saved.humanAgendas.contracts.find(c=>c.id===f.expectedContractId);
  assert(contract);assert.equal(contract.playerPaid,f.playerCost);assert.equal(contract.inspectionPaid,f.civicCost);
  assert.equal(contract.status,'probation');assert.equal(contract.verifiedSeconds,0,'Payment alone does not invent earned trust');
  await reloadAndCompare(page,`${id}-${width}`,saved);await humanCooperationPanel(page,f);
  const receipt=page.locator(`[data-key="human-contract-${contract.id}"]`);await revealControl(receipt);
  assert(await receipt.isVisible(),'The paid safeguard remains inspectable after reload');
  assert.match(await receipt.innerText(),/Local safeguard · probation/);assert.match(await receipt.innerText(),/0 sec of .* under funded independent inspection/);
  await receipt.screenshot({path:`${output}/${id}-result-${width}.png`});await audit(page,id,width);
}
async function humanCooperationSea(page,width,id){
  const f=seaPassengerBrowserFixture(fixtures[id],{arrived:id==='cooperationSeaArrived'}),s=f.state,view=getView(s,{includePlanning:false});
  const native=s.humanCoalitionLogistics.shipments.find(j=>j.id===f.shipmentId),manifest=s.institutions.passengerManifests.find(m=>m.id===f.manifestId);
  const received=view.humanCoalitionLogistics.find(j=>j.id===f.shipmentId),admission=view.humanCoalitions.agreements.find(a=>a.id===f.admissionId);
  assert(native&&manifest&&received&&admission);assert.equal(native.mode,'sea');assert.equal(manifest.status,native.status);assert.equal(manifest.count,native.passengers);
  const arrived=id==='cooperationSeaArrived',count=native.passengers.toLocaleString('en-US');
  assert.equal(native.status,arrived?'arrived':'travelling');assert.equal(admission.arrivedPopulation,arrived?native.passengers:0);
  await importPrepared(page,id);const panel=await humanCooperationPanel(page,f);
  const shipment=panel.locator(`[data-key="coalition-shipment-${f.shipmentId}"]`);await revealControl(shipment);
  assert(await shipment.isVisible(),'The exact native passenger journey is visibly reachable');
  assert.equal((await shipment.locator('.human-coalition-status').innerText()).trim(),arrived?'Arrived':'In transit');
  const text=await shipment.innerText();assert(text.includes(`${received.sourceName} → ${received.targetName} · Sea passage`));
  if(arrived){
    assert(text.includes(`${count} people actually arrived at ${received.targetName}.`));
    assert.doesNotMatch(text,/No completed arrival is recorded|Passage progress:/);
  }else{
    assert(text.includes(`${count} people on the recorded manifest. No completed arrival is recorded.`));
    assert.match(text,/Passage progress: .*Arrival is recorded separately/s);
    assert.doesNotMatch(text,/people actually arrived/);
  }
  await openDetails(shipment.locator(`[data-key="coalition-shipment-${f.shipmentId}-receipt"]`));
  const receipt=await shipment.innerText();assert(receipt.includes(received.fundingLabel));assert(receipt.includes(received.authorityLabel));
  assert(receipt.includes(`Total committed: ${native.cost.toLocaleString('en-US')} kg`));
  const agreement=panel.locator(`[data-key="coalition-admission-${f.admissionId}"]`);await revealControl(agreement);
  assert(await agreement.isVisible());assert((await agreement.innerText()).includes(`${admission.arrivedPopulation.toLocaleString('en-US')} people actually arrived · ${count} departed`));
  assert.match(await agreement.innerText(),/original civic identity.*receiving authority keeps its own refuge/s);
  await noOverflow(page,id,width);await panel.screenshot({path:`${output}/${id}-${width}.png`});await audit(page,id,width);
  const saved=await exportMemory(page,`${id}-${width}`);assert.deepEqual(saved,s,'Inspecting paid transport, arrival and authority changes no native owner');
  await reloadAndCompare(page,`${id}-${width}`,saved);
}

// One bounded consent scenario at both widths. Imports between long native
// travel/construction/inspection stages are explicit, not uninterrupted play.
async function stellarConsentInterface(page,width){
  const entry=fixtures.stellarEntry;await importPrepared(page,'stellarEntry');
  await page.locator('nav [data-tab="horizons"]').click();
  await revealCommand(page,entry.action,entry.payload);
  const request=await commandButton(page,entry.action,entry.payload);
  assert.match(await request.innerText(),/Request a scoped service landing/);
  assert.deepEqual(JSON.parse(await request.getAttribute('data-life-payload')),entry.payload);
  await page.waitForFunction(()=>!document.querySelector('#toast')?.classList.contains('visible'),null,{timeout:5000});
  await request.locator('..').screenshot({path:`${output}/stellar-entry-request-${width}.png`});
  await visibleCommand(page,entry.action,entry.payload);
  const requested=await exportMemory(page,`stellar-entry-${width}`);assert.deepEqual(requested,expectedStellarAction(entry));assertRestrictedStellar(requested);
  assert.equal(stellarSite(requested).owned,false,'Consent is not a free root');assert.equal(stellarSite(requested).discovered,false,'Contact reveals no interior');
  await reloadAndCompare(page,`stellar-entry-${width}`,requested);

  // Native prepared berth retains the same restricted request. The actual UI
  // pays the last ordinary 200 kg loading increment and begins normal passage.
  const berth=fixtures.stellarBerth;await importPrepared(page,'stellarBerth');await page.locator('nav [data-tab="horizons"]').click();
  const load=page.getByRole('button',{name:'Load biomass · up to 200 kg',exact:true});await revealControl(load);assert(await load.isVisible());assert(await load.isEnabled());await load.click();
  const loaded=await exportMemory(page,`stellar-berth-load-${width}`);assert.deepEqual(loaded,expectedStellarAction(berth));assert.equal(loaded.late.ark.biomass,2500);
  const voyage=page.locator('[data-key="voyage-lunar_refuge"]').getByRole('button',{name:'Begin the voyage',exact:true});await revealControl(voyage);assert(await voyage.isVisible());assert(await voyage.isEnabled());await voyage.click();
  const sailing=await exportMemory(page,`stellar-voyage-${width}`);assert.deepEqual(sailing,expectedStellarAction({state:loaded},'voyage',{id:'lunar_refuge'}));assert.equal(sailing.late.ark.voyage.to,'lunar_refuge');assert(sailing.late.ark.biomass<loaded.late.ark.biomass,'The UI pays real passage fuel');await reloadAndCompare(page,`stellar-voyage-${width}`,sailing);

  // Prepared arrival is reached by native travel and a paid 200 kg living root.
  await importPrepared(page,'stellarRoot');await page.locator('nav [data-tab="relations"]').click();
  const extension=stellarContinuationFixture(fixtures.stellarInspected,fixtures.stellarExtension,preflight.neutralOwnerCompatibility?.stellarExtension);
  await revealCommand(page,extension.action,extension.payload);assert.equal(await(await commandButton(page,extension.action,extension.payload)).isEnabled(),false,'A service root has no full treaty');
  const rights=page.getByRole('region',{name:'Local civic rights',exact:true});assert(await rights.isVisible());assert.match(await rights.innerText(),/Service footholds, local works and inspection only\. No population movement or general command/);
  await page.waitForFunction(()=>!document.querySelector('#toast')?.classList.contains('visible'),null,{timeout:5000});
  await rights.screenshot({path:`${output}/stellar-restricted-root-${width}.png`});
  const rooted=await exportMemory(page,`stellar-restricted-root-${width}`);assert.deepEqual(rooted,fixtures.stellarRoot.state);assertRestrictedStellar(rooted);
  assert(rooted.fleet.history.some(e=>e.kind==='founded'&&e.siteId==='lunar_refuge'&&e.amount===200));
  await page.locator('nav [data-tab="horizons"]').click();const embark=page.locator('button[data-action="ark-load"][data-id="people"]');await revealControl(embark);assert.equal(await embark.count(),1,'Exactly one native passenger loading control');assert.match(await embark.innerText(),/^Embark passengers · (?:[\d,]+|—) people$/);assert(await embark.isVisible());assert.equal(await embark.isEnabled(),false,'Restricted entry cannot load the original residents');

  // Construction and unloading were native prepared work; this click funds
  // the actual named institution's inspection from the exact local source.
  const safeguard=fixtures.stellarSafeguard;await importPrepared(page,'stellarSafeguard');await page.locator('nav [data-tab="relations"]').click();await revealCommand(page,safeguard.action,safeguard.payload);
  const fund=await commandButton(page,safeguard.action,safeguard.payload);assert.deepEqual(JSON.parse(await fund.getAttribute('data-life-payload')),safeguard.payload);assert.match(await fund.locator('..').innerText(),/45 kg.*18 kg.*6 min/s);
  await visibleCommand(page,safeguard.action,safeguard.payload);
  const probation=await exportMemory(page,`stellar-funded-inspection-${width}`);assert.deepEqual(probation,expectedStellarAction(safeguard));assert.deepEqual(probation,fixtures.stellarProbation.state);assertRestrictedStellar(probation);
  const cooperate=fixtures.stellarProbation;await revealCommand(page,cooperate.action,cooperate.payload);assert.equal(await(await commandButton(page,cooperate.action,cooperate.payload)).isEnabled(),false,'Paid inspection cannot instantly invent cooperation');await reloadAndCompare(page,`stellar-funded-inspection-${width}`,probation);

  // This checkpoint earns at least 360 native supplied seconds, then requires
  // explicit visible cooperation and a separate exact-region 100 kg payment.
  const inspected=fixtures.stellarInspected;await importPrepared(page,'stellarInspected');await page.locator('nav [data-tab="relations"]').click();await revealCommand(page,inspected.action,inspected.payload);await visibleCommand(page,inspected.action,inspected.payload);
  const agreed=await exportMemory(page,`stellar-cooperation-${width}`);assert.deepEqual(agreed,expectedStellarAction(inspected));assert.deepEqual(agreed,extension.state);assertRestrictedStellar(agreed);
  await revealCommand(page,extension.action,extension.payload);const extend=await commandButton(page,extension.action,extension.payload);
  assert.deepEqual(JSON.parse(await extend.getAttribute('data-life-payload')),extension.payload);assert.match(await extend.locator('..').innerText(),/Your reserve at The Far-Side Refuge: 100 kg/);
  await page.waitForFunction(()=>!document.querySelector('#toast')?.classList.contains('visible'),null,{timeout:5000});
  await extend.locator('..').screenshot({path:`${output}/stellar-exact-extension-${width}.png`});await visibleCommand(page,extension.action,extension.payload);
  const extended=await exportMemory(page,`stellar-extended-${width}`);assert.deepEqual(extended,expectedStellarAction(extension));assert.equal(stellarSite(agreed).biomass-stellarSite(extended).biomass,100);assert.deepEqual(extended.governance.agreements[0].siteIds,['orbital','lunar_refuge']);assertStellarTitle(extended);
  assert.equal(await page.locator('button[data-action="agreement-extend"]').count(),0,'Already granted scope cannot be charged again');assert.deepEqual(await exportMemory(page,`stellar-extension-repeat-${width}`),extended);
  await reloadAndCompare(page,`stellar-extended-${width}`,extended);await page.locator('nav [data-tab="relations"]').click();assert.equal(await page.locator('button[data-action="agreement-extend"]').count(),0);
  // Waive only this agreement's future income, never its exact local rights.
  const agreement=extended.governance.agreements[0],waiver=page.locator(`button[data-action="agreement-waive-payment"][data-id="${agreement.id}"]`);await revealControl(waiver);assert.equal(await waiver.count(),1);assert(await waiver.isEnabled());assert.match(await waiver.locator('..').locator('..').innerText(),/permanently waive future biomass payments/);await waiver.click();
  const waived=await exportMemory(page,`stellar-payment-waived-${width}`);assert.deepEqual(waived,expectedStellarAction({state:extended},'agreement-waive-payment',{id:agreement.id}));assert.equal(waived.governance.agreements[0].terms.paymentRate,0);assert.deepEqual(waived.governance.agreements[0].rights,agreement.rights);assert.deepEqual(waived.governance.agreements[0].siteIds,agreement.siteIds);assert.equal(waived.governance.agreements[0].terms.energy,agreement.terms.energy);assert.equal(stellarSite(waived).biomass,stellarSite(extended).biomass);assert.deepEqual(waived.late.commissioning,extended.late.commissioning);assertStellarTitle(waived);assert(await waiver.isDisabled());
  await reloadAndCompare(page,`stellar-payment-waived-${width}`,waived);await page.locator('nav [data-tab="relations"]').click();await revealControl(waiver);assert(await waiver.isDisabled());await page.waitForFunction(()=>!document.querySelector('#toast')?.classList.contains('visible'),null,{timeout:5000});await waiver.locator('..').locator('..').screenshot({path:`${output}/stellar-payment-waiver-${width}.png`});await audit(page,'stellar-civic-consent',width);
}

async function repairBulkInterface(page,width){
  const f=fixtures.repairBulk;await importPrepared(page,'repairBulk');await page.locator('nav [data-tab="map"]').click();
  const panel=page.locator('[data-key="regional-offer-granary_canals"]');await revealControl(panel);assert(await panel.isVisible());
  const text=await panel.innerText();assert(text.includes(`missing ${f.quote.support.amount} kg`));assert(text.includes(`${f.quote.support.total} kg`));assert.match(text,/gift buys no authority; any civic refund stays theirs/);
  const button=panel.locator('button[data-action="regional-development-start"][data-amount]');assert.equal(await button.getAttribute('data-amount'),String(f.payload.amount));assert.equal(await button.getAttribute('data-reserve'),String(f.payload.reserve));assert(await button.isEnabled());
  await panel.screenshot({path:`${output}/repair-bulk-quote-${width}.png`});await button.click();
  const saved=await exportMemory(page,`repair-bulk-paid-${width}`);assert.deepEqual(saved,expectedRepairAction(f));
  await page.locator('nav [data-tab="map"]').click();await revealControl(panel);
  for(const repeat of await panel.locator('button[data-action="regional-development-start"]').all())assert(await repeat.isDisabled(),'A funded intervention cannot charge a second civic gift');
  assert.deepEqual(await exportMemory(page,`repair-bulk-repeat-${width}`),saved);await reloadAndCompare(page,`repair-bulk-paid-${width}`,saved);
}

async function residentSupportPanel(page,expected){
  await page.locator('nav [data-tab="horizons"]').click();
  const panel=page.locator('[data-key="resident-support-cinderbelt"]');await revealControl(panel);assert(await panel.isVisible());
  const row=label=>panel.locator('.stat-line').filter({has:page.locator('span',{hasText:label})}).locator('strong');
  const projection=repairSupport(expected);
  assert.equal(await row('Residents / habitat places').innerText(),`${projection.population.toLocaleString('en-US')} / ${projection.habitatCapacity.toLocaleString('en-US')}`);
  assert.equal(await row('Without habitat').innerText(),projection.unhousedPopulation.toLocaleString('en-US'));
  assert.equal(await row('Material supplied / required').innerText(),`${formatMassRate(projection.suppliedBiomass)} / ${formatMassRate(projection.serviceBiomass)}`);
  assert.equal(await row('Residents without full support').innerText(),projection.unsupportedPopulation.toLocaleString('en-US'));
  return panel;
}
async function repairLandingInterface(page,width){
  const f=fixtures.repairLanding;await importPrepared(page,'repairLanding');await page.locator('nav [data-tab="horizons"]').click();
  const button=page.locator('button[data-action="ark-settle"]');await revealControl(button);
  assert.match(await button.innerText(),/150/);assert(await button.isEnabled());await button.click();
  const expected=expectedRepairAction(f),saved=await exportMemory(page,`repair-landing-${width}`);assert.deepEqual(saved,expected);
  const panel=await residentSupportPanel(page,expected);assert.match(await page.locator('[data-key="resident-support"]').innerText(),/150 kg landing fee pays for arrival, not housing/);
  assert(await page.locator('button[data-action="ark-settle"]').isDisabled(),'The same passengers cannot be landed or charged twice');
  await panel.screenshot({path:`${output}/repair-landing-${width}.png`});await reloadAndCompare(page,`repair-landing-${width}`,saved);await residentSupportPanel(page,saved);
}
async function repairSupportInterface(page,width){
  const f=fixtures.repairHabitat;await importPrepared(page,'repairHabitat');await residentSupportPanel(page,f.state);
  await page.locator('nav [data-tab="body"]').click();const grow=page.locator('button[data-action="build"][data-id="canopy_organ"][data-site="cinderbelt"]');await revealControl(grow);
  assert(await grow.isEnabled());assert.match(await grow.locator('xpath=ancestor::*[contains(@class,"organ-card")][1]').innerText(),/400 kg/);await grow.click();
  const expected=expectedRepairAction(f),building=await exportMemory(page,`repair-canopy-paid-${width}`);assert.deepEqual(building,expected);await residentSupportPanel(page,building);
  await reloadAndCompare(page,`repair-canopy-paid-${width}`,building);
  // Separate prepared checkpoint: 145 actual native seconds completed this paid
  // construction. This import is not an in-browser or fresh campaign completion.
  await importPrepared(page,'repairHoused');await residentSupportPanel(page,fixtures.repairHoused.state);assert.deepEqual(await exportMemory(page,`repair-housed-consequence-${width}`),fixtures.repairHoused.state,'The completed fixture retains actual tissue strain and exact residents');
  const supply=fixtures.repairSupply;await importPrepared(page,'repairSupply');const shortage=await residentSupportPanel(page,supply.state);
  await shortage.screenshot({path:`${output}/repair-capacity-without-supplies-${width}.png`});
  const unload=page.locator('button[data-action="ark-unload"]:not([data-amount])');await revealControl(unload);assert(await unload.isEnabled());assert.match(await unload.innerText(),/200/);await unload.click();
  const supplied=expectedRepairAction(supply),saved=await exportMemory(page,`repair-supplies-paid-${width}`);assert.deepEqual(saved,supplied);
  const restored=await residentSupportPanel(page,saved);await restored.screenshot({path:`${output}/repair-supplies-restored-${width}.png`});await audit(page,'repair-support',width);
  await reloadAndCompare(page,`repair-supplies-paid-${width}`,saved);await residentSupportPanel(page,saved);
}

async function earthPressureRegionalInterface(page,width){
  const id='pressureRegional',fixture=fixtures[id];await importPrepared(page,id);
  await page.locator('nav [data-tab="life"]').click();await page.locator('[data-scroll-target="life-regional-correspondence"]').click();
  await revealCommand(page,'earth-pressure-story-open',{id:fixture.openingId});await visibleCommand(page,'earth-pressure-story-open',{id:fixture.openingId});
  const moment=page.getByRole('region',{name:fixture.title,exact:true});await moment.waitFor({state:'visible'});assert(await moment.isVisible());
  assert.match(await moment.innerText(),/Cost: 30 kg/);assert.match(await moment.innerText(),/Ongoing cost: 0.02 kg per second/);assert.match(await moment.innerText(),/Required work: 2 min/);
  const choice=await commandButton(page,fixture.action,fixture.payload);assert.deepEqual(JSON.parse(await choice.getAttribute('data-life-payload')),fixture.payload);assert.equal(await choice.getAttribute('data-pressure-confirm'),null,'This reversible care quote requires no invented confirmation');
  await noOverflow(page,'regional encounter costs',width);await moment.screenshot({path:`${output}/pressureRegional-encounter-${width}.png`});
  await visibleCommand(page,fixture.action,fixture.payload);
  const expected=expectedEarthPressureOutcome(fixture),saved=await exportMemory(page,`${id}-${width}`);assert.deepEqual(saved,expected,'Regional care pays the exact quoted 30 kg and records the real promise');
  await reloadAndCompare(page,`${id}-${width}`,saved);await page.locator('nav [data-tab="life"]').click();await page.locator('[data-scroll-target="life-regional-correspondence"]').click();
  const panel=page.locator('#earth-pressure-correspondence');assert(await panel.isVisible());assert.match(await panel.innerText(),/Paid so far: 0 kg of 2.4 kg required/);assert.match(await panel.innerText(),/Ongoing cost: 0.02 kg per second/);
  await noOverflow(page,id,width);await panel.screenshot({path:`${output}/${id}-${width}.png`});await audit(page,id,width);
}

async function planetaryInterface(page,width,id){
  const fixture=fixtures[id];await importPrepared(page,id);
  await page.locator('nav [data-tab="planet"]').click();
  const panel=page.locator('.planetary-world-panel');await panel.waitFor();
  assert.deepEqual(await panel.locator('[data-ui="planetary-layer"]').evaluateAll(buttons=>buttons.map(button=>({id:button.dataset.layer,name:button.textContent.trim()}))),PLANET_MAP_LAYERS.map(({id,name})=>({id,name})));
  for(const {id:layer} of PLANET_MAP_LAYERS){
    const button=panel.locator(`[data-ui="planetary-layer"][data-layer="${layer}"]`);
    await button.focus();await button.press('Enter');assert.equal(await button.getAttribute('aria-pressed'),'true');
  }
  const region=panel.locator('button[data-ui="planetary-region"][data-region-id="site:granary"]').first();
  await region.focus();await region.press('Enter');assert.equal(await region.getAttribute('aria-pressed'),'true');
  await panel.locator('[data-ui="planetary-layer"][data-layer="tissue"]').click();
  await page.screenshot({path:`${output}/${id}-before-${width}.png`,fullPage:true});
  const button=await commandButton(page,fixture.action,fixture.payload);await revealControl(button);
  assert.equal(await button.isEnabled(),true);assert.deepEqual(JSON.parse(await button.getAttribute('data-life-payload')),fixture.payload);
  await button.click();const expected=expectedPlanetaryAction(fixture),saved=await exportMemory(page,`${id}-${width}`);
  assert.deepEqual(saved,expected,'Earth controls must execute the exact reviewed native action.');
  if(id==='planetarySeed'){
    const before=fixture.state.sites.find(t=>t.id==='granary'),after=saved.sites.find(t=>t.id==='granary');
    assert.equal(before.biomass-after.biomass,1500);assert.equal(saved.planetaryScale.districts[0].capitalKg,500);
    assert.equal(saved.planetaryScale.districts[0].servedPopulation,0);
  }else{
    assert.equal(saved.planetaryScale.districts[0].targetAreaKm2,.01);
    assert.equal(saved.planetaryScale.districts[0].areaKm2,fixture.state.planetaryScale.districts[0].areaKm2);
  }
  await reloadAndCompare(page,`${id}-${width}`,saved);
  await page.locator('nav [data-tab="planet"]').click();
  await page.screenshot({path:`${output}/${id}-after-${width}.png`,fullPage:true});await audit(page,id,width);
}

async function planetaryMatureInterface(page,width,id){
  const fixture=fixtures[id];await importPrepared(page,id);await page.locator('nav [data-tab="planet"]').click();
  const panel=page.locator('.planetary-world-panel');await panel.waitFor();
  const selected=panel.locator(`button[data-ui="planetary-region"][data-region-id="domain:asia"]`).first();
  await selected.focus();await selected.press('Enter');assert.equal(await selected.getAttribute('aria-pressed'),'true');
  await panel.locator('[data-ui="planetary-layer"][data-layer="services"]').click();
  const before=await exportMemory(page,`${id}-before-${width}`);assert.deepEqual(before,fixture.state);
  const total=fixture.nativeRegions.reduce((n,r)=>n+r.servedPopulation,0);
  assert.equal(await panel.locator('.planet-world-metrics .planet-metric').filter({hasText:'People supplied'}).locator('.planet-metric-value').innerText(),planetNumber(total));
  assert.match(await panel.locator('.planet-world-metrics').innerText(),/of Earth’s population/);
  const receiver=fixture.nativeRegions.find(r=>r.id==='domain:asia');
  const landscape=panel.locator('.planet-region-detail figure[data-physical-area-km2]');
  assert.equal(Number(await landscape.getAttribute('data-physical-area-km2')),fixture.state.planetaryScale.districts.filter(d=>d.regionId===receiver.id).reduce((n,d)=>n+d.areaKm2,0));
  assert.equal(await landscape.locator('svg').getAttribute('data-landscape-scale'),'regional-network');
  assert.equal(await landscape.locator('svg').getAttribute('data-landscape-treatment'),'cooperative');
  assert.equal(await landscape.locator('.planet-landscape-face,.planet-landscape-teeth').count(),0);
  assert.equal(await landscape.locator('[data-landscape-anchor=human-settlements]').count(),1);
  assert(id==='planetaryStarved'?receiver.servedPopulation<1000000:receiver.servedPopulation>=90000000);
  const account=panel.locator('[data-service-reliance-region="domain:asia"]');
  assert(await account.isVisible());
  const retirements=fixture.state.livingPlanet.humanServices.substitutions.filter(r=>r.regionId==='domain:asia');
  const relief=fixture.state.livingPlanet.humanServices.orders.filter(r=>r.targetRegionId==='domain:asia');
  const shown=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
  const metric=async(label,value)=>assert.equal(await account.locator('.planet-metric').filter({has:page.locator('dt',{hasText:new RegExp(`^${label}$`)})}).locator('dd').innerText(),shown(value));
  await metric('Still reliant on your essential food',retirements.reduce((n,r)=>n+r.people-r.restoredPeople,0));
  await metric('Historically commissioned residents',retirements.reduce((n,r)=>n+r.people,0));
  await metric('Domestic food capacity restored for',retirements.reduce((n,r)=>n+r.restoredPeople,0));
  await metric('People currently receiving human relief',relief.reduce((n,r)=>n+r.suppliedPopulation,0));
  assert(retirements.length>0,'This prepared scenario must exercise an actual completed paid changeover.');
  for(const receipt of retirements)assert(await account.locator(`[data-service-changeover-id="${receipt.receiptId}"]`).isVisible());
  for(const order of relief)assert(await account.locator(`[data-human-relief-order="${order.id}"]`).isVisible());
  if(id!=='planetaryMature')assert(relief.length>0,'Outage cases must expose actual human relief, not just explanatory copy.');
  await page.locator('#toast.visible').waitFor({state:'hidden'});
  await account.screenshot({path:`${output}/${id}-reliance-${width}.png`});
  await page.keyboard.press('Control+Home');
  await page.screenshot({path:`${output}/${id}-services-${width}.png`,fullPage:true});
  await panel.locator(`button[data-ui="planetary-region"][data-region-id="${fixture.selectedRegionId}"]`).first().click();
  await panel.locator('[data-ui="planetary-layer"][data-layer="tissue"]').click();
  const button=await commandButton(page,fixture.action,fixture.payload);await revealControl(button);assert(await button.isEnabled());
  await button.click();const saved=await exportMemory(page,`${id}-${width}`);assert.deepEqual(saved,expectedPlanetaryAction(fixture));
  if(id==='planetaryStarved')assert.equal(saved.planetaryScale.priming[0].amount,1000000);
  else assert.equal(saved.planetaryScale.links[0].active,false);
  await reloadAndCompare(page,`${id}-${width}`,saved);await page.locator('nav [data-tab="planet"]').click();
  await page.screenshot({path:`${output}/${id}-action-${width}.png`,fullPage:true});await audit(page,id,width);
}

async function planetaryMigrationInterface(page,width,id){
  const fixture=fixtures[id];await importPrepared(page,id);await page.locator('nav [data-tab="planet"]').click();
  const panel=page.locator('.planetary-world-panel');await panel.waitFor();
  await panel.locator(`button[data-ui="planetary-region"][data-region-id="${fixture.selectedRegionId}"]`).first().click();
  await panel.locator('[data-ui="planetary-layer"][data-layer="migration"]').click();
  const transport=panel.locator('.regional-transport');assert(await transport.isVisible());
  assert.deepEqual(await exportMemory(page,`${id}-before-${width}`),fixture.state);
  if(id==='planetaryMigrationTransit'){assert.equal(fixture.census.aboard,1000000);assert.equal(fixture.census.arrived,0);assert.match(await transport.innerText(),/1,000,000 people currently in transit/);}
  if(id==='planetaryMigrationArrival'){assert.equal(fixture.census.arrived,1000000);assert.equal(fixture.census.aboard,0);assert.match(await transport.innerText(),/1,000,000 \/ 1,000,000 people arrived/);}
  await page.locator('#toast.visible').waitFor({state:'hidden'});await page.keyboard.press('Control+Home');
  await page.screenshot({path:`${output}/${id}-manifest-${width}.png`,fullPage:true});
  let saved=fixture.state;
  if(fixture.action){
    const button=await commandButton(transport,fixture.action,fixture.payload,{exact:true});await revealControl(button);assert(await button.isEnabled());await button.click();
    saved=await exportMemory(page,`${id}-${width}`);assert.deepEqual(saved,expectedPlanetaryAction(fixture));
    if(id==='planetaryMigrationOrder'){assert.equal(saved.regionalTransport.orders.length,1);assert.equal(saved.regionalTransport.orders[0].delivered,0);}
    else assert.equal(saved.regionalTransport.voyages.reduce((n,v)=>n+v.people,0),1000000,'Stopping future departures must not erase actual passengers.');
  }
  await reloadAndCompare(page,`${id}-${width}`,saved);await page.locator('nav [data-tab="planet"]').click();await audit(page,id,width);
}

async function audit(page,label,width){
  if(!await page.evaluate(()=>!!window.axe))await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const result=await page.evaluate(async()=>{const r=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));});
  accessibility.push({label,width,violations:result});await writeFile(`${output}/accessibility.json`,JSON.stringify(accessibility,null,2));
}
try{
  await ready;browser=await chromium.launch({headless:true});
  for(const width of widths){
    const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',acceptDownloads:true}),page=await context.newPage();
    activePage=page;activeStage=`opening-${width}`;page.setDefaultTimeout(12000);
    attachBrowserDiagnostics(page,{width,errors,stage:()=>activeStage});
    await page.goto('http://127.0.0.1:4187',{waitUntil:'networkidle'});
    if(resumeEvidence&&width===1440){
      // Setup only, not a new pass: import checks need the settings UI available.
      await page.getByRole('button',{name:'Begin this life',exact:true}).click();
      await page.locator('[data-ui="tutorial-continue"]').click();
    }
    let microscopic;
    await check(page,'real-microscopic-opening',width,async()=>{
      await page.getByRole('button',{name:'Begin this life',exact:true}).click();
      const lesson=page.getByRole('dialog',{name:'How to play',exact:true});await lesson.waitFor();
      await lesson.getByRole('heading',{name:'Find food before you grow',exact:true}).waitFor();
      const lessonSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));
      assert.equal(lessonSave.paused,true,'The automatic awakening lesson pauses native time');
      assert.deepEqual(lessonSave.openingGuidance.seen,['awakening']);
      await lesson.locator('[data-ui="tutorial-continue"]').click();await lesson.waitFor({state:'hidden'});
      await page.getByRole('button',{name:'Pause',exact:true}).click();
      const panel=page.getByRole('region',{name:'Your microscopic beginning',exact:true});await panel.waitFor();
      // innerText includes CSS text-transform, so prose/units match independent of presentation case.
      assert.match(await panel.innerText(),/Antarctica.*2040/i);assert.match(await panel.innerText(),/Living body/i);assert.match(await panel.innerText(),/Stored food/i);assert.match(await panel.innerText(),/\bpg\b/i);assert.match(await panel.innerText(),/\bng\b/i);assert.doesNotMatch(await panel.innerText(),/e[-+]\d+/i);
      assert.deepEqual(await page.locator('nav [data-tab]').evaluateAll(nodes=>nodes.map(n=>n.dataset.tab)),['body','chronicle']);
      assert.doesNotMatch(await page.locator('body').innerText(),/Rhea Sen|Oren Pell|Nara Vale|Em Ro|People within the body/,'A new life has not met future retained people');
      assert.equal(await page.locator('[data-key="living-world-guidance"],.living-world-section').count(),0);
      assert.equal(await page.locator('#goal-planner,[data-action="build"],[data-action^="life-hunger-policy-"]').count(),0);
      assert.equal(await page.locator('[data-body-inspection],.body-cutaway-scene,[data-key="hunger-paths"],[data-key="hunger-incorporation"],[data-action^="life-incorporation-"],[data-action^="life-path-"]').count(),0,'Microscopic life has no future body inspection, civilian or path controls');
      await page.getByRole('button',{name:'10×',exact:true}).click();assert.equal(await page.getByRole('button',{name:'10×',exact:true}).getAttribute('aria-pressed'),'true');
      await visibleCommand(page,'life-microbe-start',{id:'thaw'});await page.getByRole('button',{name:'Advance to the next event',exact:true}).click();
      await panel.getByRole('heading',{name:'One awakened cell',exact:true}).waitFor();await page.getByRole('button',{name:'Sense the nearby gradient',exact:true}).click();
      // Sensing is now eight seconds of real native work, not an instant flag.
      // Finish it before the separately paid colony job whose progress we save.
      await page.getByRole('button',{name:'Resume',exact:true}).click();
      await panel.locator('.micro-sensed').filter({hasText:/Gradient remembered:/i}).waitFor();
      await page.getByRole('button',{name:'Pause',exact:true}).click();
      await visibleCommand(page,'life-microbe-start',{id:'colony-thaw'});
      const progress=page.getByRole('progressbar',{name:'Adaptation progress',exact:true});assert.equal(await progress.getAttribute('aria-valuenow'),'0');
      await page.getByRole('button',{name:'Resume',exact:true}).click();
      await page.waitForFunction(()=>Number(document.querySelector('[role="progressbar"][aria-label="Adaptation progress"]')?.getAttribute('aria-valuenow'))>0);
      await page.getByRole('button',{name:'Pause',exact:true}).click();await page.screenshot({path:`${output}/micro-opening-${width}.png`,fullPage:true});await audit(page,'microscopic',width);
    });
    await check(page,'real-progress-save-export-reload',width,async()=>{
      microscopic=await exportMemory(page,`microscopic-${width}`);const m=microscopic.microbialOrigin;
      assert.equal(m.legacy,false);assert.equal(m.stage,'cell');assert.equal(m.surveyed,true);assert.equal(m.jobs.length,2);assert(m.jobs[1].progress>0&&m.jobs[1].progress<m.jobs[1].duration);assert(m.jobs[1].cost>0);assert(microscopic.stats.spent>=m.jobs[1].cost);
      assert.equal(Object.values(microscopic.organs).reduce((a,b)=>a+b,0),0);
      assert.deepEqual(microscopic.openingGuidance.seen,['awakening']);assert.equal(microscopic.openingGuidance.dismissed,false);
      await reloadAndCompare(page,`microscopic-${width}`,microscopic);
      assert.equal(await page.locator('[data-ui="tutorial-continue"]').count(),0,'The completed awakening lesson must not repeat after reload');
    });
    await check(page,'prepared-paid-feeding',width,()=>paidScenario(page,'feeding',{disclosure:'[data-key="hunger-strategy-choices"]'}));
    await check(page,'prepared-paid-government',width,()=>paidScenario(page,'government',{disclosure:'[data-key="hunger-government-choices"]'}));
    await check(page,'prepared-mode-and-service',width,async()=>{
      await importPrepared(page,'mode');await progressiveNavigation(page,width);
      await paidScenario(page,'mode',{disclosure:'[data-key="hunger-pairing-cultivation-unified"] > details'});
      await paidScenario(page,'service',{section:'world',disclosure:'[data-key="hunger-services"] > details'});
      await page.screenshot({path:`${output}/paid-service-${width}.png`,fullPage:true});
      await nativeLocalPath(page,width);await bodyInspection(page,width);
    });
    await check(page,'prepared-swarm-warfare',width,async()=>swarmWarfareInterface(page,width,{fixtures:warfareFixtures,importMemory,exportMemory,reloadAndCompare,openDetails,revealControl,settings,waitForWorldReport,output}));
    await check(page,'prepared-paid-swarm',width,async()=>{await paidScenario(page,'swarm',{section:'world',controlScope:'[data-key="hunger-swarm-work-options"]'});await page.screenshot({path:`${output}/paid-swarm-${width}.png`,fullPage:true});});
    await check(page,'prepared-earth-warning-scientist',width,async()=>{
      await landscapeContrasts(page,width); // Ends on the prepared alien/warning map.
      const biosphere=page.locator('#hunger-biosphere'),response=page.locator('#hunger-response');assert(await biosphere.isVisible());assert.match(await biosphere.innerText(),/native|Native/i);assert.match(await biosphere.innerText(),/not a death count/i);assert(await response.isVisible());assert.match(await response.innerText(),/paid investigation|Last paid report/i);assert(await response.getByRole('button',{name:/accept limits/}).count()>0);
      await openDetails(page.locator('[data-key="earth-setting"]'));const map=page.getByRole('group',{name:/Earth geographic locator/});await map.waitFor();const box=await map.boundingBox();assert(box&&box.width>=Math.min(300,width-60)&&box.height>=140,`Earth map remains readable at ${width}px`);
      await page.screenshot({path:`${output}/earth-warning-${width}.png`,fullPage:true});await audit(page,'Earth warning',width);
      await page.locator('nav [data-tab="life"]').click();const accounts=page.getByRole('region',{name:'Human observations',exact:true});assert(await accounts.isVisible());assert.match(await accounts.innerText(),/Scientist log/i);assert.match(await accounts.innerText(),/Fictional 2040/i);await accounts.screenshot({path:`${output}/scientists-${width}.png`});
      await nativeLocalPeople(page,width);await plainLifeAccount(page,width);
    });
    await check(page,'prepared-paid-marine-passage',width,async()=>{
      await paidScenario(page,'marine',{section:'world',disclosure:'[data-key="hunger-marine"] > details:has(> summary:text-is("Fund a physical passage"))'});
      assert.match(await page.locator('[data-key="hunger-marine"]').innerText(),/110.*kg.*held cargo/i);await page.screenshot({path:`${output}/marine-passage-${width}.png`,fullPage:true});
    });
    await check(page,'prepared-landed-cargo-reload',width,async()=>{
      const saved=await paidScenario(page,'landed',{section:'world'});assert.match(await page.locator('[data-key="hunger-marine"]').innerText(),/landed/i);await reloadAndCompare(page,`landed-${width}`,saved);
    });
    await check(page,'earned-stellar-readability',width,async()=>{
      await importMemory(page,`${output}/earned-v023-stellar-opening-source.json`);
      assert.equal(await page.getByRole('dialog').count(),0,'The earned checkpoint itself must expose its late page');
      await page.locator('[data-scroll-target="body-shape"]').click();
      await page.getByRole('tab',{name:'Size & stores',exact:true}).click();
      const mass=physicalScaleView(earnedStellar),physical=page.locator('[data-key="physical-scale"]');await physical.waitFor();
      assert.match(await physical.innerText(),/Living tissue/i);assert.match(await physical.innerText(),/Stored food and carried reserves/i);
      assert.equal((await physical.locator('[data-mass="living"]').innerText()).trim().toLowerCase(),formatMass(mass.livingMassKg).toLowerCase());
      assert.equal((await physical.locator('[data-mass="stored"]').innerText()).trim().toLowerCase(),formatMass(mass.storedFoodKg).toLowerCase());
      if(mass.constructionMassKg>0)assert.equal((await physical.locator('[data-mass="construction"]').innerText()).trim().toLowerCase(),formatMass(mass.constructionMassKg).toLowerCase());
      else assert.equal(await physical.locator('[data-mass="construction"]').count(),0,'No unfinished tissue is invented for a completed body');
      await openDetails(physical.locator('details'));assert.match(await physical.innerText(),/not.*territorial footprint|not the area covered by your flesh/i);
      for(const value of await physical.locator('[data-mass]').all()){assert.match(await value.innerText(),/\b(?:kg|t)\b/i);assert(await value.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=14));}
      const box=await physical.boundingBox();assert(box&&box.width>=Math.min(300,width-60),`Earned mass account remains readable at ${width}px`);
      await noOverflow(page,'earned body',width);await physical.screenshot({path:`${output}/earned-stellar-mass-${width}.png`});
      await page.locator('nav [data-tab="horizons"]').click();const manifest=page.locator('#ark-manifest'),commissioning=page.locator('#independent-home-proof');
      await manifest.waitFor();await commissioning.waitFor();
      for(const panel of [manifest,commissioning]){const text=await panel.innerText();assert.match(text,/\b(?:kg|t)\b/i);assert.doesNotMatch(text,/\d(?:\.\d+)?e[+-]\d+/i);const rect=await panel.boundingBox();assert(rect&&rect.width>=Math.min(300,width-60));}
      await manifest.screenshot({path:`${output}/earned-stellar-manifest-${width}.png`});await commissioning.screenshot({path:`${output}/earned-stellar-commissioning-${width}.png`});
      const expected=structuredClone(earnedStellar);expected.paused=true;assert.deepEqual(await exportMemory(page,`earned-stellar-${width}`),expected,'Read-only late-page inspection preserves earned material and history');
      deferredPacing.push({width,before:expected});
    });
    await check(page,'living-earth-separated-body',width,async()=>{
      await importPrepared(page,'continuity');await page.locator('nav [data-tab="body"]').click();
      await visibleMindPreview(page,'mind-isolate');
      await visibleCommand(page,'mind-isolate',{siteId:'marsh'});
      const report=page.getByRole('region',{name:'Received place report',exact:true});
      await report.waitFor();assert.equal(await report.getAttribute('data-knowledge-status'),'report');
      assert.equal(await page.locator('[data-body-review="body-sleep"]').count(),0,'Disconnected anatomy is not commandable through stale UI');
      const isolated=await exportMemory(page,`separated-body-${width}`);
      const expected=structuredClone(fixtures.continuity.state);assert.equal(act(expected,'mind-isolate',{siteId:'marsh'}).ok,true);
      assert.deepEqual(isolated,expected,'Visible separation changes only the native command outcome');
      await reloadAndCompare(page,`separated-body-${width}`,isolated);
      await page.locator('nav [data-tab="body"]').click();
      await visibleMindPreview(page,'mind-reunite');
      await visibleCommand(page,'mind-reunite',{siteId:'marsh'});
      assert.equal(act(expected,'mind-reunite',{siteId:'marsh'}).ok,true);
      assert.deepEqual(await exportMemory(page,`reunited-body-${width}`),expected,'Reunion retains actual capital and exact local history');
      await page.screenshot({path:`${output}/living-earth-continuity-${width}.png`,fullPage:true});
      await audit(page,'Living Earth continuity',width);
    });
    await check(page,'earned-regional-correspondence',width,async()=>{
      await importPrepared(page,'regional');await page.locator('nav [data-tab="life"]').click();
      await openDetails(page.locator('[data-key="living-earth-correspondence-coast"]'));
      await visibleCommand(page,'living-earth-story-open',{id:'le-patagonia-01'});
      const scene=page.locator('.living-earth-story-moment');await scene.waitFor();
      assert.match(await scene.innerText(),/Inés Alarcón/);assert.doesNotMatch(await scene.innerText(),/no identified reply/);
      await scene.screenshot({path:`${output}/earned-harbor-story-${width}.png`});
      await audit(page,'Regional correspondence',width);
      await visibleCommand(page,'living-earth-story-choice',{id:'protect'});
      const expected=structuredClone(fixtures.regional.state);
      assert.equal(act(expected,'living-earth-story-open',{id:'le-patagonia-01'}).ok,true);
      assert.equal(act(expected,'living-earth-story-choice',{id:'protect'}).ok,true);
      const saved=await exportMemory(page,`harbor-promise-${width}`);
      assert.deepEqual(saved,expected,'Visible story commitment follows the same native promise owner');
      assert(saved.livingEarthStory.promises.some(p=>p.sceneId==='le-patagonia-01'&&p.type==='protect-residents'&&p.status==='active'));
      await reloadAndCompare(page,`harbor-promise-${width}`,saved);
    });
    await check(page,'earth-pressure-native-ui',width,()=>earthPressureNativeInterface(page,width));
    await check(page,'earth-pressure-regional-ui',width,()=>earthPressureRegionalInterface(page,width));
    await check(page,'coexistence-paid-actions-and-stories',width,()=>coexistenceInterface(page,width));
    await check(page,'contested-connected-paid-actions',width,()=>contestedInterface(page,width));
    await check(page,'prepared-human-cooperation-safeguard',width,()=>humanCooperationSafeguard(page,width));
    await check(page,'prepared-human-cooperation-sea-in-transit',width,()=>humanCooperationSea(page,width,'cooperationSeaInTransit'));
    await check(page,'prepared-human-cooperation-sea-arrived',width,()=>humanCooperationSea(page,width,'cooperationSeaArrived'));
    await check(page,'prepared-repair-bulk',width,()=>repairBulkInterface(page,width));
    await check(page,'prepared-repair-landing',width,()=>repairLandingInterface(page,width));
    await check(page,'prepared-repair-support',width,()=>repairSupportInterface(page,width));
    await check(page,'prepared-planetary-seed',width,()=>planetaryInterface(page,width,'planetarySeed'));
    await check(page,'prepared-planetary-growth',width,()=>planetaryInterface(page,width,'planetaryGrowth'));
    await check(page,'prepared-planetary-mature',width,()=>planetaryMatureInterface(page,width,'planetaryMature'));
    await check(page,'prepared-planetary-starved',width,()=>planetaryMatureInterface(page,width,'planetaryStarved'));
    await check(page,'prepared-planetary-recovered',width,()=>planetaryMatureInterface(page,width,'planetaryRecovered'));
    await check(page,'prepared-planetary-migration-order',width,()=>planetaryMigrationInterface(page,width,'planetaryMigrationOrder'));
    await check(page,'prepared-planetary-migration-transit',width,()=>planetaryMigrationInterface(page,width,'planetaryMigrationTransit'));
    await check(page,'prepared-planetary-migration-arrival',width,()=>planetaryMigrationInterface(page,width,'planetaryMigrationArrival'));
    await check(page,'prepared-stellar-civic-consent',width,()=>stellarConsentInterface(page,width));
    await check(page,'published-v022-migration',width,async()=>{
      await importMemory(page,'tests/fixtures/published-v22-completed-life.json',{ending:true});const saved=await exportMemory(page,`published-v022-migrated-${width}`,{ending:true});
      verifyPublishedV22Migration(published,saved);const expected=verifyPublishedV22Migration(published);expected.paused=true;assert.deepEqual(saved,expected);await reloadAndCompare(page,`published-v022-${width}`,saved,{ending:true});
      await page.screenshot({path:`${output}/published-v022-${width}.png`,fullPage:true});
    });
    await context.close();
  }
  assert.deepEqual(errors,[],'Browser console/runtime errors');assert.deepEqual(accessibility.flatMap(x=>x.violations.map(v=>`${x.label}/${x.width}: ${v.id}`)),[],'Accessibility violations');
  const combinedChecks=[...inheritedChecks,...completedChecks];
  assert.deepEqual(combinedChecks,widths.flatMap(width=>scenarioLabels.map(label=>({label,width}))),'All mandatory checks must be proven exactly once across prior and current evidence');
  // All 66 mandatory checks run before this optional speed observation. Keep
  // their evidence even if a later measurement cannot stop or export cleanly.
  await writeFile(`${output}/mandatory-checks.json`,JSON.stringify({passed:true,completedChecks,inheritedChecks,combinedChecks,resumeEvidence,browserChecksRun:true,campaignAcceptance:false},null,2));
  if(process.env.BROWSER_OPTIONAL_PACING==='1')for(const {width,before} of deferredPacing){
    const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',acceptDownloads:true}),page=await context.newPage();
    activePage=page;activeStage=`optional-stellar-pacing-${width}`;page.setDefaultTimeout(12000);
    attachBrowserDiagnostics(page,{width,errors,stage:()=>activeStage});
    await page.goto('http://127.0.0.1:4187',{waitUntil:'networkidle'});
    await page.getByRole('button',{name:'Begin this life',exact:true}).click();
    await page.locator('[data-ui="tutorial-continue"]').click();
    await importMemory(page,`${output}/earned-stellar-${width}.json`);
    await observeStellarPacing(page,width,before);await context.close();
  }
  assert.deepEqual(errors,[],'Browser console/runtime errors, including optional observation');
  await writeFile(`${output}/result.json`,JSON.stringify({passed:true,release,saveVersion:HUNGER_SAVE_VERSION,widths,scenarios:BROWSER_SCENARIOS,completedChecks,inheritedChecks,combinedChecks,resumeEvidence,preparedFixtures:true,browserChecksRun:true,campaignAcceptance:false},null,2));
  console.log(`${release}: ${completedChecks.length} new interface checks passed; ${inheritedChecks.length} prior checks retained with verified unchanged runtime/cache inputs.`);
}catch(error){
  const result={passed:false,release,stage:activeStage,message:error.message,stack:error.stack,completedChecks,inheritedChecks,resumeEvidence,runtimeErrors:errors,browserChecksRun:true,campaignAcceptance:false};
  if(activePage&&!activePage.isClosed())try{await activePage.screenshot({path:`${output}/failure-${activeStage}.png`,fullPage:true});result.visibleText=await activePage.locator('body').innerText();}catch(e){result.evidenceError=e.message;}
  await writeFile(`${output}/result.json`,JSON.stringify(result,null,2));throw error;
}finally{
  await writeFile(`${output}/browser-errors.json`,JSON.stringify(errors,null,2));
  await browser?.close();server.kill();
}
