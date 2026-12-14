// Bounded CI acceptance only: no legacy campaign fixture construction.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {restoreGame} from '../src/engine.js';
import {prepareEngagementBrowserFixture,engagementPreflight,delegation} from './helpers/engagement-browser-fixture.mjs';
import {attachBrowserDiagnostics} from './helpers/browser-diagnostics.mjs';
const output='browser-results';await mkdir(output,{recursive:true});
const began=performance.now(),preflight=engagementPreflight();
const fixture=`${output}/engagement-input.json`;await writeFile(fixture,JSON.stringify(prepareEngagementBrowserFixture()));
const report={kind:'prepared-engagement-UI-not-campaign',preparationMs:performance.now()-began,preflight,checks:[],errors:[]};
console.log(JSON.stringify({stage:'fixture-ready',...report}));
if(process.argv.includes('--fixtures-only'))process.exit(0);
if(!process.env.CI)throw Error('Run this browser acceptance through the approved GitHub CI workflow, not locally.');
const {chromium}=await import('playwright');
const server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:'4187'},stdio:['ignore','pipe','inherit']});
let browser;
async function settings(page){if(!await page.getByRole('dialog',{name:'Settings',exact:true}).count())await page.getByRole('button',{name:'Settings and saves',exact:true}).click();}
async function exported(page,label){
 await settings(page);const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Export memory',exact:true}).click();
 const file=`${output}/${label}.json`;await(await pending).saveAs(file);const s=JSON.parse(await readFile(file,'utf8'));
 assert.deepEqual(restoreGame(structuredClone(s)),s);await page.getByRole('button',{name:'Close settings',exact:true}).click();return s;
}
async function reveal(locator){for(const details of await locator.locator('xpath=ancestor::details').all())if(!await details.evaluate(d=>d.open))await details.locator(':scope > summary').click();}
async function command(page,action,payload){
 const matches=[];for(const b of await page.locator(`.engagement-panel button[data-action="${action}"]`).all())if(JSON.stringify(JSON.parse(await b.getAttribute('data-life-payload')))==JSON.stringify(payload))matches.push(b);
 assert.equal(matches.length,1,`Unique contextual ${action}`);await reveal(matches[0]);await matches[0].click();
}
async function pause(page){const p=page.getByRole('button',{name:'Pause',exact:true});if(await p.count())await p.click();await page.getByRole('button',{name:'Resume',exact:true}).waitFor();}
try{
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',c=>reject(Error(`Server exited ${c}`)));setTimeout(()=>reject(Error('Server startup timeout')),10000).unref();});
 browser=await chromium.launch();
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:900},acceptDownloads:true}),page=await context.newPage();page.setDefaultTimeout(20000);
  let stage='import';attachBrowserDiagnostics(page,{width,errors:report.errors,stage:()=>stage});
  try{
   await page.goto('http://127.0.0.1:4187',{waitUntil:'networkidle'});await settings(page);
   const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Import memory',exact:true}).click();await(await chooser).setFiles(fixture);
   await page.getByRole('button',{name:'Resume',exact:true}).waitFor();
   await page.locator('nav [data-tab="life"]').click();
   stage='delegation';await command(page,'life-engagement-start',delegation);
   await page.getByRole('region',{name:'Undertaking needs a decision',exact:true}).waitFor();
   const terms=await exported(page,`terms-${width}`),o=terms.planetaryEngagement.operations[0];
   assert.equal(o.status,'terms');assert(terms.paused);assert.equal(o.stageSeconds,0);
   await page.screenshot({path:`${output}/terms-${width}.png`,fullPage:true});
   await page.getByRole('button',{name:'Resume',exact:true}).click();
   assert.equal((await exported(page,`blocked-resume-${width}`)).elapsed,terms.elapsed,'Terms must stop time until answered');
   stage='paid-pilot';await command(page,'life-engagement-choose',{id:o.id,choice:'pilot'});await command(page,'life-engagement-choose',{id:o.id,choice:'supply'});await pause(page);
   const pilot=await exported(page,`pilot-${width}`),agreement=pilot.planetaryCivilization.agreements.find(a=>a.id===pilot.planetaryEngagement.operations[0].agreementId);
   assert.equal(agreement.paid,preflight.charterCost);assert.equal(agreement.kind,'service');assert.equal(pilot.planetaryEngagement.operations[0].targetPeople,50);
   assert(pilot.sites.find(s=>s.id==='granary').biomass<terms.sites.find(s=>s.id==='granary').biomass,'Native paid choice reduces the actual reserve');
   stage='contextual-intervention';const panel=page.getByRole('region',{name:'Undertakings and promises',exact:true});await reveal(panel);
   assert.match(await panel.innerText(),/Ways to advance this undertaking/);
   await command(page,preflight.action,preflight.payload);
   const built=await exported(page,`intervention-${width}`),job=built.campaignFrontiers.jobs.at(-1);
   assert.equal(job.cost,preflight.interventionCost);assert.equal(job.status,'building');assert.equal(job.progress,0);
   assert.equal(pilot.sites.find(s=>s.id==='granary').biomass-built.sites.find(s=>s.id==='granary').biomass,job.cost,'Exact local intervention debit while paused');
   assert.equal(built.planetaryEngagement.operations[0].status,'implementation');
   stage='resume-save-reload';await page.getByRole('button',{name:'Resume',exact:true}).click();await page.getByRole('button',{name:'Pause',exact:true}).waitFor();await pause(page);
   const saved=await exported(page,`saved-${width}`);await settings(page);await page.getByRole('button',{name:'Save now',exact:true}).click();await page.getByRole('button',{name:'Close settings',exact:true}).click();
   await page.reload({waitUntil:'networkidle'});await page.getByRole('button',{name:'Resume',exact:true}).waitFor();assert.deepEqual(await exported(page,`reloaded-${width}`),saved);
   await page.locator('nav [data-tab="life"]').click();await reveal(page.getByRole('region',{name:'Undertakings and promises',exact:true}));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,'No horizontal overflow');
   await page.screenshot({path:`${output}/engagement-${width}.png`,fullPage:true});
   report.checks.push({width,passed:['real-delegation','terms-block-time','paid-pilot','contextual-native-intervention','pause-resume','exact-save-reload','no-overflow'],charterPaid:agreement.paid,interventionPaid:job.cost});
  }catch(error){await page.screenshot({path:`${output}/failure-${width}.png`,fullPage:true}).catch(()=>{});await writeFile(`${output}/failure-${width}.html`,await page.content());throw error;}
  finally{await context.close();}
 }
 assert.deepEqual(report.errors,[],'No runtime, console, or resource errors');
}catch(error){report.failure=error.stack;process.exitCode=1;}
finally{await browser?.close();server.kill();report.wallMs=performance.now()-began;await writeFile(`${output}/engagement-result.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
