import test from 'node:test';
import {BROWSER_SCENARIOS} from '../scripts/helpers/release-ui-fixture-construction.mjs';
import {loadReleaseUiFixtures} from '../scripts/helpers/release-ui-fixture-store.mjs';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,copyFileSync,cpSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {EventEmitter} from 'node:events';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {STELLAR_CONSENT_BROWSER_SCENARIO} from '../scripts/helpers/stellar-consent-browser-fixtures.mjs';
import {attachBrowserDiagnostics} from '../scripts/helpers/browser-diagnostics.mjs';
import {createGame,getView,restoreGame} from '../src/engine.js';
import {microbialOriginPanel} from '../src/microbial-origin-ui.js';
import {hungerSovereigntyPanel} from '../src/hunger-sovereignty-ui.js';
import {hungerServicesPanel} from '../src/hunger-services-ui.js';
import {hungerSwarmPanel} from '../src/hunger-swarm-ui.js';
import {hungerMarinePanel} from '../src/hunger-marine-ui.js';
import {hungerResponsePanel} from '../src/hunger-response-ui.js';
import {earthObserversPanel} from '../src/earth-observers-ui.js';
import {earthSettingPanel} from '../src/earth-ui.js';
import {physicalScalePanel} from '../src/physical-scale-ui.js';
import {HUNGER_BROWSER_SCENARIOS,prepareHungerBrowserFixtures,verifyHungerBrowserFixtures,verifyHungerOutcome,expectedHungerOutcome,readPublishedV22,verifyPublishedV22Migration,readEarnedStellarOpening} from '../scripts/helpers/hunger-browser-fixtures.mjs';
let prepared;
const fixtures=()=>{if(!prepared){const bundle=loadReleaseUiFixtures();prepared=Object.fromEntries(bundle.groups.base.map(id=>[id,bundle.fixtures[id]]));}return prepared;};
const view=s=>getView(s,{includePlanning:false});

test('cutaway CSS is linked directly and survives nested content-addressed builds',()=>{
  const root=new URL('../',import.meta.url),index=readFileSync(new URL('index.html',root),'utf8');
  const links=html=>[...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/g)].map(m=>m[1]);
  const sourceLinks=links(index);
  assert.equal(sourceLinks.filter(h=>h.endsWith('/body-cutaway.css')).length,1,'The cutaway has one direct stylesheet link');
  assert(sourceLinks.indexOf('./src/body-cutaway.css')<sourceLinks.indexOf('./src/styles.css'),'Preserve the former import cascade order');
  // axe copies CSS rules into a document-level style element during its audit.
  // Relative imports there would request /body-cutaway.css rather than assets/…/body-cutaway.css.
  for(const href of sourceLinks){
    const css=readFileSync(new URL(href,root),'utf8');
    for(const [,url]of css.matchAll(/@import\s+(?:url\(\s*)?["']([^"']+)["']/g))assert.match(url,/^https?:\/\//,`${href}: local styles must be direct links, not audit-relative imports`);
  }
  const directory=mkdtempSync(join(tmpdir(),'long-hunger-cutaway-assets-'));
  try{
    mkdirSync(join(directory,'scripts'));copyFileSync(new URL('scripts/build.mjs',root),join(directory,'scripts/build.mjs'));
    for(const file of ['index.html','favicon.svg'])copyFileSync(new URL(file,root),join(directory,file));
    cpSync(new URL('src',root),join(directory,'src'),{recursive:true});
    execFileSync(process.execPath,['scripts/build.mjs'],{cwd:directory,stdio:'pipe'});
    const builtLinks=links(readFileSync(join(directory,'dist/index.html'),'utf8'));
    assert.equal(builtLinks.length,sourceLinks.length);
    for(const [i,href]of builtLinks.entries()){
      assert.match(href,/^\.\/assets\/[a-f0-9]{16}\/[a-z-]+\.css$/);
      assert.match(new URL(href,'https://example.test/tyrseedendgame/index.html').pathname,/^\/tyrseedendgame\/assets\/[a-f0-9]{16}\//);
      assert.equal(readFileSync(join(directory,'dist',href),'utf8'),readFileSync(new URL(sourceLinks[i],root),'utf8'));
    }
  }finally{rmSync(directory,{recursive:true,force:true});}
});

test('browser diagnostics retain resource URL, HTTP status, scenario and transport failures',()=>{
  const page=new EventEmitter();page.url=()=> 'http://127.0.0.1:4187/';
  const errors=[];let stage='native-body-inspection-390';attachBrowserDiagnostics(page,{width:390,errors,stage:()=>stage});
  const url='http://127.0.0.1:4187/body-cutaway.css',request={url:()=>url,method:()=> 'GET',resourceType:()=> 'stylesheet',failure:()=>({errorText:'net::ERR_CONNECTION_RESET'})};
  page.emit('console',{type:()=> 'error',text:()=> 'Failed to load resource',location:()=>({url,lineNumber:0,columnNumber:0})});
  page.emit('response',{url:()=>url,status:()=>404,statusText:()=> 'Not Found',request:()=>request});
  page.emit('response',{url:()=>url,status:()=>200});
  stage='earned-stellar-readability-390';page.emit('requestfailed',request);page.emit('pageerror',Error('Runtime failure'));
  assert.equal(errors.length,4);assert.equal(errors[0].url,url);assert.equal(errors[0].stage,'native-body-inspection-390');
  assert.equal(errors[1].status,404);assert.equal(errors[1].url,url);assert.equal(errors[1].resourceType,'stylesheet');assert.equal(errors[1].method,'GET');
  assert.equal(errors[2].message,'net::ERR_CONNECTION_RESET');assert.equal(errors[2].stage,stage);assert.equal(errors[3].message,'Runtime failure');
  assert(errors.every(error=>error.width===390&&error.pageUrl===page.url()));
});

test('lean gate preserves seventeen scenarios plus three native cooperation, three repair, eight planetary, one stellar consent and one cached warfare smoke at precisely two widths',()=>{
  assert.equal(HUNGER_BROWSER_SCENARIOS.length,17);
  assert.match(HUNGER_BROWSER_SCENARIOS[12],/paid staged campaign.*civic response.*community resistance\/release/);
  assert.match(HUNGER_BROWSER_SCENARIOS[13],/regional encounter.*paid care.*promise save\/reload/);
  const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
  assert.match(source,/widths=\[1440,390\]/);
  assert.equal((source.match(/await check\(page,/g)||[]).length,33);
  const scenarios=BROWSER_SCENARIOS;
  assert.equal(scenarios.length,32);assert.deepEqual(scenarios.filter(s=>!s.startsWith('Prepared native ')&&!s.startsWith('Prepared repair:')&&!s.startsWith('Prepared stellar consent:')&&!s.startsWith('Prepared planetary:')),HUNGER_BROWSER_SCENARIOS);
  assert.equal(scenarios.filter(s=>s.startsWith('Prepared native ')).length,3);
  assert.equal(scenarios.filter(s=>s.startsWith('Prepared planetary:')).length,8);
  assert.equal(scenarios.filter(s=>s===STELLAR_CONSENT_BROWSER_SCENARIO).length,1);
  for(const group of ['prepared-human-cooperation-safeguard','prepared-human-cooperation-sea-in-transit','prepared-human-cooperation-sea-arrived'])assert.equal(source.split(`await check(page,'${group}',`).length-1,1,`${group}: exactly one bounded scenario group`);
  assert.match(source,/expectedHumanCooperationOutcome/);
  assert.doesNotMatch(source,/prepare\w*Fixtures\(/);
  assert.match(source,/loadReleaseUiFixtures\(\)/);
  assert.match(readFileSync(new URL('../scripts/helpers/release-ui-fixture-construction.mjs',import.meta.url),'utf8'),/humanCooperation=\{passed:true,preparedFixtures:true,browserChecksRun:false,fullCampaign:false/);
  assert.match(source,/scenarios:BROWSER_SCENARIOS,completedChecks/);
  for(const group of ['earth-pressure-native-ui','earth-pressure-regional-ui','coexistence-paid-actions-and-stories','contested-connected-paid-actions'])assert.equal(source.split(`await check(page,'${group}',`).length-1,1,`${group}: exactly one bounded scenario group`);
  assert.doesNotMatch(source,/localStorage|sessionStorage|addInitScript|setContent|import\(['"]\.\/src|window\.state/);
  assert.match(source,/filechooser/);assert.match(source,/waitForEvent\('download'\)/);
  assert.match(source,/browserChecksRun:false|preflight/);
});

test('fresh microscopic renderer exposes real mass and paid growth, never adult commands',()=>{
  const s=createGame(),html=microbialOriginPanel(s,view(s));
  assert.match(html,/Living body/);assert.match(html,/Stored food/);assert.match(html,/10 pg/);assert.match(html,/12 ng/);
  assert.match(html,/life-microbe-start/);assert.doesNotMatch(html,/data-action="(?:build|life-hunger-policy-|fleet-)/);
  assert.equal(s.microbialOrigin.legacy,false);assert.equal(s.microbialOrigin.jobs.length,0);
});

test('prepared native actions debit actual reserves and preserve exact shared ledgers',()=>{
  const f=fixtures();for(const[id,scenario]of Object.entries(f))if(scenario.action)verifyHungerOutcome(id,scenario,expectedHungerOutcome(scenario));
  for(const scenario of Object.values(f))assert.deepEqual(restoreGame(structuredClone(scenario.state)),scenario.state);
});

test('prepared feeding, government, mode, service and swarm each have visible dispatch controls',()=>{
  const f=fixtures();
  for(const[id,render]of [['feeding',hungerSovereigntyPanel],['government',hungerSovereigntyPanel],['mode',hungerSovereigntyPanel],['service',hungerServicesPanel],['swarm',hungerSwarmPanel]]){
    const html=render(f[id].state,view(f[id].state));assert(html.includes(`data-action="${f[id].action}"`),id);
    assert(html.includes('data-life-payload='),id);
  }
  assert.match(hungerSovereigntyPanel(f.mode.state,view(f.mode.state)),/The Root Garden/);
});

test('prepared physical marine passage and actual landed cargo cannot become free ownership',()=>{
  const f=fixtures(),before=f.marine.state,after=expectedHungerOutcome(f.marine),j=after.hungerMarine.passages.at(-1);
  assert.equal(j.status,'preparing');assert.equal(j.cargo,110);assert.equal(before.sites.find(t=>t.id==='coast').biomass-after.sites.find(t=>t.id==='coast').biomass,j.cost);
  const arrived=f.landed.state.hungerMarine.passages.at(-1);assert.equal(arrived.status,'delivered');assert.equal(arrived.cargo,110);
  const landed=expectedHungerOutcome(f.landed);assert.equal(landed.hungerMarine.passages.at(-1).status,'landed');assert.equal(landed.hungerMarine.passages.at(-1).cargo,110);assert.equal(landed.sites.find(t=>t.id==='archipelago').owned,false);
  assert.match(hungerMarinePanel(f.landed.state,view(f.landed.state)),/Disembark for local diplomacy/);
});

test('biosphere warning, scientist and geographic map are grounded in prepared actual evidence',()=>{
  const s=fixtures().warnings.state,v=view(s);
  assert(s.hungerResponse.demands.some(d=>d.status==='warning'));assert(s.hungerResponse.reports.some(r=>r.paid>0&&r.evidence));
  assert(s.hungerSwarm.jobs.some(j=>j.kind==='convert'&&j.processed>0));assert.match(hungerResponsePanel(s,v),/Last paid report/);
  assert.match(earthObserversPanel(v),/Scientist log/);assert.match(earthSettingPanel(s),/Earth geographic locator/);
});

test('authentic published v0.22 save migrates with unchanged actual matter and history',()=>{
  const legacy=readPublishedV22();assert.equal(legacy.version,21);assert(legacy.ending);assert(legacy.elapsed>0);
  const migrated=verifyPublishedV22Migration(legacy);assert.equal(migrated.microbialOrigin.legacy,true);
  assert.equal(verifyHungerBrowserFixtures(fixtures()).browserChecksRun,false,'Node contracts must never claim browser execution');
});

test('single compressed earned stellar checkpoint has no blocking modal and honest late mass',()=>{
  const s=readEarnedStellarOpening(),html=physicalScalePanel(s);
  assert.equal(s.ending,null);assert.equal(s.event,null);assert.equal(s.lifeStory.pending,null);
  assert.match(html,/Living tissue/);assert.match(html,/Stored food and carried reserves/);
  assert.match(html,/data-mass="living"/);assert.match(html,/data-mass="stored"/);assert.doesNotMatch(html,/data-mass="construction"/);
  assert.match(html,/21.4 t/);assert.match(html,/256 t/);
});

test('continuity browser previews open actual ancestor disclosures before visible clicks',async()=>{
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
 const helpers=source.slice(source.indexOf('async function revealControl('),source.indexOf('async function visibleCommand('));
 const actions=[];let open=false,anatomyOpen=false,hasAnatomy=true;
 const anatomy={count:async()=>Number(hasAnatomy)},disclosure={};
 const button={waitFor:async options=>{assert.equal(options.state,'attached');assert(!hasAnatomy||anatomyOpen,'Lazy anatomy must render before the preview is inspected');},count:async()=>1,locator:selector=>{assert.equal(selector,'xpath=ancestor::details');return {all:async()=>[disclosure]};},isVisible:async()=>open,isEnabled:async()=>true,click:async()=>{assert(open);actions.push('preview');}};
 const page={locator:selector=>{if(selector==='#body-arrangements > details')return anatomy;assert.match(selector,/data-mind-preview="mind-(isolate|reunite)"/);return button;}};
 const run=new Function('assert','openDetails',`${helpers};return visibleMindPreview;`)(assert,async d=>{if(d===anatomy){anatomyOpen=true;actions.push('anatomy-summary');return;}assert.equal(d,disclosure);open=true;actions.push('summary');});
 for(const action of ['mind-isolate','mind-reunite']){open=false;anatomyOpen=false;hasAnatomy=action==='mind-isolate';await run(page,action);}
 assert.deepEqual(actions,['anatomy-summary','summary','preview','summary','preview']);
 assert.match(source,/await visibleMindPreview\(page,'mind-isolate'\)/);assert.match(source,/await visibleMindPreview\(page,'mind-reunite'\)/);
 assert.match(source,/assert.deepEqual\(isolated,expected/);assert.match(source,/Visible separation changes only the native command outcome/);assert.match(source,/Reunion retains actual capital and exact local history/);
 assert.doesNotMatch(helpers,/force:true|\.evaluate\(/);
});

test('optional pacing uses ordinary bounded pause and preserves evidence before interaction',async()=>{
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
 const helper=source.slice(source.indexOf('async function observeStellarPacing('),source.indexOf('async function reloadAndCompare('));
 assert.match(helper,/click\(\{timeout:12000\}\)/);assert.doesNotMatch(helper,/timeout:1000\b|force:true/);
 for(const outcome of ['clicked','auto-paused','still-running','dialog']){
  const records=[],samples=[];let reads=0,stopAttempted=false,deferred=false;
  const stopped={time:'1:00',pauseControl:'Resume',dialogs:[]};
  const running={time:'1:00',pauseControl:'Pause',dialogs:[]};
  const dialog={...running,dialogs:[{title:'Decision',text:'Question'}]};
  const page={
   evaluate:async()=>++reads===1?running:outcome==='still-running'?running:outcome==='dialog'&&!deferred?dialog:stopped,
   waitForTimeout:async ms=>assert.equal(ms,6000),
   getByRole:(role,options)=>{
    if(role==='dialog')return {getByRole:()=>({count:async()=>1,innerText:async()=>'Set this question aside without answering',click:async()=>{deferred=true;}})};
    assert.equal(role,'button');
    if(options.name instanceof RegExp)return {count:async()=>0};
    return {click:async args=>{
     if(options.name==='Pause'){
      stopAttempted=true;assert.equal(args.timeout,12000);assert(records.length>0,'Observation is recorded before the stop interaction');
      assert.equal(records[0].samples[0].visibleBeforeStop.pauseControl,'Pause');
      assert(Number.isFinite(records[0].samples[0].observationWallSeconds));
      if(outcome!=='clicked')throw Error('pause timed out');
     }
    }};
   },
  };
  const observe=new Function('performance','pacing','writeFile','output','exportMemory',`${helper};return observeStellarPacing;`)(
   {now:()=>7000},samples,async(path,data)=>records.push(JSON.parse(data)),'evidence',async()=>({elapsed:42}));
  if(outcome==='still-running'){
   await assert.rejects(observe(page,1440,{elapsed:40}),/pause timed out/);
   assert.equal(records.at(-1).samples[0].stopError,'pause timed out');
  }else{
   await observe(page,1440,{elapsed:40});assert.equal(samples[0].endElapsed,42);
   assert.equal(samples[0].interrupted,outcome!=='clicked');
  }
  assert(stopAttempted);
 }
});

test('optional pacing is deferred until both widths finish all required interface checks',()=>{
 const source=readFileSync(new URL('../scripts/hunger-browser-smoke.mjs',import.meta.url),'utf8');
 const mandatoryStart=source.indexOf('for(const width of widths)');
 const deferredStart=source.indexOf('for(const {width,before} of deferredPacing)');
 const mandatory=source.slice(mandatoryStart,deferredStart);
 assert(mandatoryStart>0&&deferredStart>mandatoryStart);
 assert.match(mandatory,/deferredPacing.push\(\{width,before:expected\}\)/);
 assert.doesNotMatch(mandatory,/await observeStellarPacing/);
 assert.match(mandatory,/prepared-planetary-migration-arrival/);
 assert.match(mandatory,/published-v022-migration/);
 assert.equal((mandatory.match(/await check\(page,/g)||[]).length,33,'All 33 scenarios remain in the two-width loop');
 assert.match(mandatory,/mandatory-checks.json/);
 assert.match(source.slice(deferredStart),/optional-stellar-pacing-\$\{width\}/);
 assert.match(source.slice(deferredStart),/await observeStellarPacing\(page,width,before\)/);
});
