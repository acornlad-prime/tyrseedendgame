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

