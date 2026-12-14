/** Bounded earned-derived inputs and inspection-only browser checks. No grants,
 * consumption, retention, treaty purchases, browser launch or CI launch here. */
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile,access} from 'node:fs/promises';
import {join} from 'node:path';
import {act,step,restoreGame,getView} from '../../src/engine.js';
import {fingerprintFiles} from '../build.mjs';
import {sha256} from '../verify-gameplay-v061.mjs';
import {captureSession,ready,save,openDetails} from './comprehension-capture-v063.mjs';
const clone = s => JSON.parse(JSON.stringify(s));
const hash = s => sha256(JSON.stringify(s));
const DEFAULT_INPUTS = 'docs/qa/blind-play-v064/inputs/encounters';

export async function prepareBlindEncounterInputs({out=DEFAULT_INPUTS}={}) {
 await mkdir(out,{recursive:true});const manifestPath=join(out,'manifest.json');
 try{await access(manifestPath);throw Error('Retain existing encounter inputs; do not repeat successful preparation.');}catch(e){if(e.code!=='ENOENT')throw e;}
 const sourcePath='tests/fixtures/early-organism/earned-hunt-v2-targeted/aftermath.json';
 const catalogPath='tests/fixtures/early-organism/earned-hunt-v2-targeted/catalog.json';
 const bytes=await readFile(sourcePath),catalogBytes=await readFile(catalogPath),catalog=JSON.parse(catalogBytes),entry=catalog.checkpoints.find(r=>r.id==='aftermath');
 assert.equal(sha256(bytes),entry.sha256);assert.deepEqual(entry.assistance,[]);
 const source=await fingerprintFiles('src'),initial=restoreGame(JSON.parse(bytes)),rows=[];
 const origin={kind:'earned-source-current-native-continuation',sourcePath,sha256:sha256(bytes),catalogPath,catalogSha256:sha256(catalogBytes),sourceFingerprint:entry.sourceFingerprint,currentSourceSha256:source.sha256,assistance:[],scope:'Existing earned first-hunt aftermath, with native paid preparation and one nonlethal capture. Not browser-earned; no new consumption, retention, resource or population grants.'};
 function session(state){const s=restoreGame(clone(state)),start=s.elapsed,wall=performance.now(),commands=[];let ticks=0;
  const command=(action,payload={})=>{const before=hash(s),result=act(s,action,payload);assert(result.ok,`${action}: ${result.reason||result.message}`);commands.push({at:s.elapsed,action,payload,result,beforeSha256:before,afterSha256:hash(s)});return result;};
  const advance=()=>{assert(s.elapsed-start<500,'500 native-second encounter preparation budget');assert(performance.now()-wall<75000,'75 compute-second encounter preparation budget');assert(!s.event&&!s.ending,'Stop at the actual decision');if(s.lifeStory?.pending)command('life-story-defer');if(s.paused)command('pause');const before=s.elapsed;step(s,.25);assert.equal(s.elapsed,before+.25);ticks++;};
  const pause=()=>{if(!s.paused)command('pause');};
  return {s,command,advance,pause,summary:()=>({startElapsed:start,endElapsed:s.elapsed,nativeSeconds:s.elapsed-start,quarterSteps:ticks,wallSeconds:(performance.now()-wall)/1000,commands:clone(commands),assistance:[]})};
 }
 const put=async(id,h,parent=origin)=>{h.pause();const state=clone(h.s),restored=clone(restoreGame(state));assert.deepEqual(restored,state,'Prepared boundary restores without repair');const filename=id+'.json',data=JSON.stringify(state);await writeFile(join(out,filename),data);const row={id,path:join(out,filename),sha256:sha256(data),origin:parent,preparation:h.summary(),elapsed:state.elapsed};rows.push(row);return row;};
 const h=session(initial);h.command('build',{id:'feeder',siteId:'hollow'});
 let opportunity=null,prepared=false,exposed=false,opportunityRow;
 while(!h.s.event){const c=h.s.communityHunting?.cases.find(c=>!c.external&&c.status==='opportunity');
  if(c&&!opportunity){opportunity=clone(h.s);opportunityRow=await put('route-before-study',h);}
  if(c&&!prepared){const result=act(restoreGame(clone(h.s)),'community-hunt',{id:'direct',caseId:c.id});if(result.ok){h.command('community-hunt',{id:'direct',caseId:c.id});prepared=true;}}
  if(c?.method&&!exposed){h.command('stance',{id:'balanced'});exposed=true;}
  h.advance();
 }
 assert.equal(h.s.event.id,'community-hunt');assert(prepared);await put('prepared-contact',h);h.command('choice',{id:'capture'});
 const held=h.s.communityHunting.cases.find(c=>!c.external&&c.outcome==='captured');assert(held);assert.equal(held.outcome,'captured');assert.equal(h.s.encounterConsumption?.at,initial.encounterConsumption?.at);await put('held-before-processing',h);
 assert(opportunity&&opportunityRow);const unprepared=session(opportunity);unprepared.command('stance',{id:'balanced'});while(!unprepared.s.event)unprepared.advance();assert.equal(unprepared.s.event.id,'community-hunt');const atContact=unprepared.s.communityHunting.cases.find(c=>c.id===unprepared.s.event.caseId);assert.equal(atContact.method,null);await put('unprepared-contact',unprepared,{...origin,parentPath:opportunityRow.path,parentSha256:opportunityRow.sha256});
 const manifest={kind:'blind-encounter-inputs-v064',origin,inputs:rows,assistance:[],sourceAtEnd:(await fingerprintFiles('src')).sha256};await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');return manifest;
}

export async function prepareBlindRetentionSupportInput({out=DEFAULT_INPUTS}={}) {
 const manifestPath=join(out,'manifest.json'),proofPath=join(out,'retention-support-proof.json');
 try{await access(proofPath);throw Error('Retain the existing bounded support result; do not repeat it.');}catch(e){if(e.code!=='ENOENT')throw e;}
 const manifest=JSON.parse(await readFile(manifestPath)),input=manifest.inputs.find(r=>r.id==='held-before-processing');assert(input);
 const raw=await readFile(input.path);assert.equal(sha256(raw),input.sha256);const source=await fingerprintFiles('src'),s=restoreGame(JSON.parse(raw)),start=s.elapsed,wall=performance.now(),commands=[];let ticks=0,blocker=null;
 const command=(action,payload={})=>{const before=hash(s),result=act(s,action,payload);assert(result.ok,`${action}: ${result.reason||result.message}`);commands.push({at:s.elapsed,action,payload,result,beforeSha256:before,afterSha256:hash(s)});};
 const advance=()=>{assert(s.elapsed-start<500,'500 native-second support budget');assert(performance.now()-wall<75000,'75 compute-second support budget');assert(!s.event&&!s.lifeStory?.pending&&!s.ending,'Actual decision interrupts support preparation; no decision is bypassed.');if(s.paused)command('pause');const before=s.elapsed;step(s,.25);assert.equal(s.elapsed,before+.25);ticks++;};
 let q;try{
  command('build',{id:'senses',siteId:'hollow'});while(s.projects.some(p=>p.kind==='build'&&p.target==='senses'))advance();
  while(s.sites.find(t=>t.id==='hollow').biomass<55)advance();
  command('build',{id:'cortex',siteId:'hollow'});while(s.projects.some(p=>p.kind==='build'&&p.target==='cortex'))advance();
  for(let i=0;i<8;i++){q=getView(s,{includePlanning:false}).neuralHarvest?.actions?.find(a=>a.source==='community')?.quote;if(q?.people!==undefined)break;advance();}
  assert(q?.people!==undefined,q?.reason||'The actual native retention quote remains unavailable.');
 }catch(e){blocker=String(e.stack||e);}
 if(!s.paused)command('pause');const id=blocker?'retention-support-blocked':'retention-supported',path=join(out,id+'.json'),data=JSON.stringify(s);assert.deepEqual(clone(restoreGame(JSON.parse(data))),clone(s));await writeFile(path,data);
 const row={id,path,sha256:sha256(data),elapsed:s.elapsed,origin:{...manifest.origin,parentPath:input.path,parentSha256:input.sha256,currentSourceSha256:source.sha256,scope:'Bounded real paid listening tissue and nerve chamber, stopped before retention or processing; no grants or bypassed decisions.'},preparation:{startElapsed:start,endElapsed:s.elapsed,nativeSeconds:s.elapsed-start,quarterSteps:ticks,wallSeconds:(performance.now()-wall)/1000,commands,assistance:[]},blocker};
 manifest.inputs.push(row);await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');await writeFile(proofPath,JSON.stringify(row,null,2)+'\n');return row;
}

export async function runBlindEncountersV064({browser,url,out,build}) {
 await mkdir(out,{recursive:true});const inputDir='docs/qa/blind-play-v064/inputs';
 const originalPath=join(inputDir,'original-save.json'),originalManifest=JSON.parse(await readFile(join(inputDir,'manifest.json')));
 const originalBytes=await readFile(originalPath);assert.equal(sha256(originalBytes),originalManifest.save.sha256);
 const prepared=JSON.parse(await readFile(join(DEFAULT_INPUTS,'manifest.json')));
 const report={kind:'blind-encounter-diplomacy-v064',sessions:[],errors:[],build,assistance:[],inspectionOnly:true};
 const branch=async(name,path,provenance,run)=>{let c;try{c=await captureSession({browser,url,out,build,name,path,provenance});await run(c);}catch(e){report.errors.push({branch:name,error:String(e.stack||e)});}finally{if(c){const r=await c.finish();report.sessions.push(r);report.errors.push(...r.errors.map(error=>({branch:name,error})));}}};
 const staged=async(id,run)=>{const row=prepared.inputs.find(r=>r.id===id);assert(row,id);assert.equal(sha256(await readFile(row.path)),row.sha256);return branch(id,row.path,{...row.origin,preparedPath:row.path,preparedSha256:row.sha256,preparation:row.preparation,browserEarned:false},run);};
 const noOutcomeChange=(before,after)=>{assert.equal(after.elapsed,before.elapsed);assert.deepEqual(after.lifeAccount,before.lifeAccount);assert.deepEqual(after.communityHuntLedger,before.communityHuntLedger);assert.deepEqual(after.visitorCustody,before.visitorCustody);assert.deepEqual(after.civicPowers,before.civicPowers);assert.deepEqual(after.projects,before.projects);assert.deepEqual(after.governance,before.governance);};
 await branch('original-limited-entry',originalPath,{kind:'user-earned-blind-export',path:originalPath,sha256:sha256(originalBytes),description:originalManifest.provenance,assistance:[]},async c=>{
  await c.check('current-agreement-on-supported-operations',async()=>{const before=await save(c.page);await c.nav('operations');const disclosure=c.page.locator('details[data-lazy-disclosure="diplomacy-access-details"]');assert.equal(await disclosure.count(),1,'The supported Agreements disclosure must be present');await openDetails(disclosure);await ready(c.page);const panel=c.page.locator('#diplomacy-access');await panel.waitFor({state:'visible'});assert.equal(await panel.count(),1);const card=panel.locator('[data-key="diplomacy-access-renewal"]');await card.scrollIntoViewIfNeeded();await c.capture('limited-service-entry-current-state');assert.match(await card.innerText(),/Limited service entry/);assert.match(await card.innerText(),/Santa Cruz/);await card.locator('summary').click();await ready(c.page);await card.locator('[data-action="treaty"]').scrollIntoViewIfNeeded();await c.capture('envoy-payer-and-extraction-ban-before-payment');const text=await card.innerText();assert.match(text,/ready Envoy/);assert.match(text,/100 kg from Collins Glacier core/);assert.match(text,/no extraction, custody, offensive force, fleet or sovereign command/);noOutcomeChange(before,await save(c.page));return {text,paid:false,rightsUnchanged:true,legacyNavigationUsed:false};});
  await c.check('original-two-person-requirement-before-study',async()=>{const before=await save(c.page);await c.nav('body');const picker=c.page.locator('[data-community-inspect="plateau"]');assert.equal(await picker.count(),1);await picker.click();await ready(c.page);const opportunity=c.page.locator('[data-community-opportunity="community-hunt-25"]');const plan=opportunity.locator('.community-preparation-plan').first();await plan.scrollIntoViewIfNeeded();await c.capture('original-two-person-missing-second-tendril');const text=await plan.innerText();assert.match(text,/Needs: 2 operating feeding tendrils/);assert.match(text,/11 kg total/);assert.match(text,/20s study \+ 33s preparation = 53 supplied seconds/);noOutcomeChange(before,await save(c.page));return {caseId:'community-hunt-25',text,studied:false,paid:false,actualInstalledTendrils:before.sites.find(t=>t.id==='ridge').organs.feeder};});
 });
 await staged('route-before-study',async c=>{await c.check('all-known-prerequisites-before-study',async()=>{const before=await save(c.page);await c.nav('body');const panel=c.page.locator('#community-hunting');await openDetails(panel);const plan=panel.locator('.community-preparation-plan').first();await plan.scrollIntoViewIfNeeded();await c.capture('all-prerequisites-before-study');const text=await plan.innerText();assert.match(text,/operating feeding tendrils/);assert.match(text,/20s study/);assert.match(text,/supplied seconds/);noOutcomeChange(before,await save(c.page));return {text,studied:false,paid:false};});});
 await staged('unprepared-contact',async c=>{await c.check('unprepared-choices-disabled',async()=>{const before=await save(c.page);for(const id of ['capture','attack'])assert(await c.page.locator(`[data-action="choice"][data-id="${id}"]`).isDisabled());await c.capture('disabled-hold-and-process');noOutcomeChange(before,await save(c.page));return {eventId:before.event.id,noChoiceCommitted:true};});});
 await staged('prepared-contact',async c=>{await c.check('direct-processing-capacity-before-decision',async()=>{const before=await save(c.page);const process=c.page.locator('[data-action="choice"][data-id="attack"]');assert(!(await process.isDisabled()));await process.scrollIntoViewIfNeeded();await c.capture('prepared-raw-capacity-before-decision');assert.match(await process.innerText(),/above capacity/);noOutcomeChange(before,await save(c.page));return {noChoiceCommitted:true};});});
 await staged('held-before-processing',async c=>{await c.check('captive-capacity-and-retention-sections',async()=>{const before=await save(c.page);await c.nav('body');const held=before.communityHunting.cases.find(x=>!x.external&&x.outcome==='captured');const card=c.page.locator(`[data-community-case="${held.id}"]`);await openDetails(card);await card.locator('.community-hunt-caution').first().scrollIntoViewIfNeeded();await c.capture('held-raw-tissue-capacity-warning');assert.match(await card.innerText(),/above capacity/);const choice=card.locator('.local-neural-choice');assert.equal(await choice.count(),1);await choice.locator('summary').first().click();await ready(c.page);await choice.scrollIntoViewIfNeeded();await c.capture('retained-mind-outcome-and-requirements');const text=await choice.innerText();assert.match(text,/Permanent outcome/);if(text.includes('Development and ongoing support')){assert.match(text,/Material and commitment/);}else{assert.match(text,/more maintained nerve chambers or dedicated support/);}const forecast=choice.locator('.neural-attention-preview');if(await forecast.count()){await forecast.scrollIntoViewIfNeeded();await c.capture('retained-mind-conditional-attention');assert.match(await forecast.innerText(),/Shared attention forecast/);}noOutcomeChange(before,await save(c.page));return {caseId:held.id,count:held.count,processingCommitted:false,retentionCommitted:false,quoteAvailable:await forecast.count()>0,text};});});
 const supported=prepared.inputs.find(r=>r.id==='retention-supported');
 if(supported)await staged('retention-supported',async c=>{await c.check('funded-retention-requirements-and-forecast',async()=>{const before=await save(c.page);await c.nav('body');const held=before.communityHunting.cases.find(x=>!x.external&&x.outcome==='captured'),choice=c.page.locator(`[data-community-case="${held.id}"] .local-neural-choice`);await openDetails(choice);await ready(c.page);await choice.scrollIntoViewIfNeeded();await c.capture('paid-support-retention-outcome-and-requirements');const text=await choice.innerText();assert.match(text,/Permanent outcome/);assert.match(text,/Material and commitment/);assert.match(text,/Development and ongoing support/);const forecast=choice.locator('.neural-attention-preview');assert.equal(await forecast.count(),1);await forecast.scrollIntoViewIfNeeded();await c.capture('paid-support-retention-conditional-forecast');assert.match(await forecast.innerText(),/Shared attention forecast/);noOutcomeChange(before,await save(c.page));return {actualPaidSupport:true,retentionCommitted:false,processingCommitted:false,text};});});
 else report.coverageGaps=[{check:'funded-retention-requirements-and-forecast',reason:prepared.inputs.find(r=>r.id==='retention-support-blocked')?.blocker||'No supported retained native input is available. No anatomy or readiness was invented.'}];
 assert.equal(sha256(await readFile(originalPath)),originalManifest.save.sha256);await writeFile(join(out,'blind-encounters-result.json'),JSON.stringify(report,null,2)+'\n');return report;
}
