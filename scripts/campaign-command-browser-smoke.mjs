#!/usr/bin/env node
// CI-only bounded A30/A31 and v0.40 interface checks. Cached inputs are AUTHORED.
// The fresh 1× cell check is unassisted but is not long-form campaign pacing.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import {restoreGame,getView,act,quoteCampaignCommand} from '../src/engine.js';
import {campaignCommandInput} from '../src/campaign-command-ui.js';
import {restoreReleaseUiFixtureState} from './helpers/release-ui-fixture-store.mjs';

const preflightOnly=process.argv.includes('--preflight-only');
assert.ok(process.argv.slice(2).every(a=>a==='--preflight-only'),'Unknown argument');
if(!preflightOnly&&!process.env.CI)throw Error('Browser launch is CI-only. Use --preflight-only for targeted fixture validation.');
const output='browser-results/campaign-command';await mkdir(output,{recursive:true});
const sha=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
const report={kind:'bounded-interface-acceptance',campaignAcceptance:false,normalSpeedCampaign:false,checks:[],errors:[],latencies:[],gitCommit:process.env.GITHUB_SHA||null,provenance:{strategic:'Immutable authored native UI fixtures, with public commands only. No new resource, population, travel, completion, consent or ending grants.',opening:'A fresh normal-speed cell interaction is unassisted. Its brief timing sample is not a full opening or engagement claim.'}};
const fixtures={},commands={};
let browser,server,page,timer;
try{
 const dir='tests/fixtures/release-ui-v1',manifest=JSON.parse(await readFile(`${dir}/manifest.json`)),encoded=await readFile(`${dir}/snapshots.json.gz.b64`,'utf8');
 assert.equal(sha(encoded),manifest.archiveSha256,'Immutable archive hash');const bundle=JSON.parse(gunzipSync(Buffer.from(encoded,'base64')));assert.equal(sha(bundle),manifest.bundleSha256,'Immutable bundle hash');
 report.provenance.bundleSha256=manifest.bundleSha256;report.provenance.sourceFixtures={};
 for(const id of ['swarm','pressureCampaign']){
  const f=bundle.fixtures[id];assert.equal(sha(f),manifest.fixtures[id],`${id}: exact immutable fixture`);
  const restored=restoreReleaseUiFixtureState(f,id);const s=restored.state;
  assert.equal(s.paused,true);assert.equal(s.event,null);assert.equal(s.lifeStory.pending,null);
  assert.deepEqual(restoreGame(structuredClone(s)),s,`${id}: exact current native round trip`);
  fixtures[id]=s;report.provenance.sourceFixtures[id]={sha256:sha(f.state),compatibility:restored.compatibility,kind:manifest.provenance.fixtureOrigins[id]};
 }
 function formCommand(spec,overrides={}){
  assert.ok(spec,'Exact native command form is supplied');const entries=[];
  for(const f of spec.fields){let value=overrides[f.name]??f.value??f.name.split('.').reduce((o,k)=>o?.[k],spec.payload);
   if(f.type==='checkboxes'){for(const id of value||[])entries.push([f.name,String(id)]);}
   else if(f.type==='checkbox'){if(value)entries.push([f.name,'on']);}
   else entries.push([f.name,f.type==='json-select'&&typeof value!=='string'?JSON.stringify(value):String(value??'')]);
  }
  const parsed=campaignCommandInput(spec,entries);assert.ok(parsed.ok,parsed.message);return {...parsed,formId:spec.id,entries};
 }
 const campaign=structuredClone(fixtures.pressureCampaign),view=getView(campaign),create=formCommand(view.campaignTheaters.commandForms.find(f=>f.action==='campaign-theater-create'),{name:'Bounded northern campaign'});
 commands.create=create;const beforeReserve=campaign.biomass;assert.equal(act(campaign,create.action,create.payload).ok,true);assert.equal(campaign.biomass,beforeReserve,'Scope creates no resources and spends no fictitious capital');
 fixtures.namedScope=structuredClone(campaign);
 const addSpec=getView(campaign).campaignTheaters.commandForms.find(f=>f.action==='campaign-theater-add-front'&&f.payload.sourceId===campaign.selectedSite),target=view.campaignTheaters.createOffers.find(a=>!a.disabledReason).payload.targetId;
 const add=formCommand(addSpec,{name:'Actual northern route',targetId:target});commands.add=add;assert.equal(act(campaign,add.action,add.payload).ok,true);
 const front=getView(campaign).campaignTheaters.theaters.flatMap(t=>t.fronts).at(-1);assert.ok(front);
 const order=formCommand(front.commandForms.find(f=>f.payload.kind==='operation'),{budgetKg:80,maxRuns:2,maxSeconds:600});const quote=quoteCampaignCommand(campaign,order.action,order.payload);assert.ok(quote.ok,quote.message||quote.reason);order.cost=quote.costKg;commands.order=order;commands.frontId=front.id;
 fixtures.scope=structuredClone(campaign);const started=act(campaign,order.action,order.payload);assert.ok(started.ok,started.message);
 assert.equal(campaign.campaignTheaters.orders.length,1);commands.orderId=campaign.campaignTheaters.orders[0].id;
 assert.equal(campaign.campaignTheaters.orders[0].runs,1);assert.ok(campaign.campaignTheaters.orders[0].receipts[0].id,'Instruction has a real native commitment');
 fixtures.order=campaign;
 const multi=structuredClone(fixtures.swarm),offers=getView(multi).campaignTheaters.createOffers.filter(a=>!a.disabledReason).slice(0,2);assert.equal(offers.length,2);
 // Dense interface boundary, not 48 wars: every front is accepted by the public
 // scope/add-front owner against unchanged, already-known physical geography.
 for(let i=0;i<16;i++){
  const a=offers[i%offers.length],created=act(multi,a.action,{...a.payload,name:`Bounded scope ${i+1}`});assert.ok(created.ok,created.message);
  const targets=multi.sites.filter(t=>t.discovered&&t.id!==a.payload.targetId).slice(0,2);assert.equal(targets.length,2);
  for(const target of targets){const added=act(multi,'campaign-theater-add-front',{theaterId:created.id,name:`${target.name} approach ${i+1}`,sourceId:a.payload.sourceId,targetId:target.id,supplySiteIds:a.payload.supplySiteIds||[a.payload.sourceId]});assert.ok(added.ok,added.message);}
 }
 assert.equal(multi.campaignTheaters.theaters.length,16);assert.equal(multi.campaignTheaters.theaters.flatMap(t=>t.fronts).length,48);
 assert.deepEqual(multi.sites,fixtures.swarm.sites,'Dense scope setup grants no bodies, people, food, tissue or geography');assert.deepEqual(multi.forces,fixtures.swarm.forces,'Dense scope setup grants no armies or operations');fixtures.multi=multi;
 report.provenance.denseBoundary={scopes:16,fronts:48,source:'swarm',setup:'Public scope and add-front commands only; no new active wars or resource grants.'};
 // Reuse the exact cached boundaries. These prove controls and native accounting,
 // not an earned opening, completed morphology, or earned finale eligibility.
 const network=getView(fixtures.pressureCampaign,{includePlanning:false}).campaignBodyHistory;
 assert.ok(network?.visible&&network.selected&&network.flows.length,'Prepared pressure boundary has actual native material circulation');
 const expansion=getView(fixtures.swarm,{includePlanning:false}),morph=expansion.predatoryGrowth?.choices.find(q=>q.id==='web'&&!q.reason);
 assert.ok(morph,'Prepared swarm boundary can pay for a real feeding surface');
 assert.ok(new Set(expansion.predatoryGrowth.choices.map(q=>q.capacityKgPerSecond)).size>1,'Alternative forms have distinct native capacities');
 assert.ok(expansion.predatoryFinale?.visible&&expansion.predatoryFinale.options.every(q=>q.reason),'Prepared swarm is not a free finale-ready state');
 commands.morph={action:'predatory-growth',payload:{kind:'form',id:morph.id,siteId:morph.siteId},costKg:morph.costKg};
 report.provenance.expansionBoundary={network:'pressureCampaign: installed organs, birthplace and native positive transfers',morphology:'swarm: one paid public refit command; no completion grant',finale:'swarm: actual unmet heart/support prerequisites stay disabled',kind:'authored cached interface boundaries, not campaign completion or pacing evidence'};
 for(const [id,s]of Object.entries(fixtures)){assert.deepEqual(restoreGame(structuredClone(s)),s,`${id}: exact boundary restore`);await writeFile(`${output}/${id}.json`,JSON.stringify(s));}
 report.provenance.boundaryHashes=Object.fromEntries(Object.entries(fixtures).map(([id,s])=>[id,sha(s)]));report.commands=commands;
 await writeFile(`${output}/preflight.json`,JSON.stringify({...report,preflightPassed:true,browserChecksRun:false},null,2));
 if(preflightOnly){console.log('Targeted campaign command fixtures passed. No browser launched.');process.exit(0);}
 const build=JSON.parse(await readFile('dist/build-manifest.json'));report.sourceSha256=build.sourceSha256;report.release=build.release;report.recipeSha256=sha(await readFile(new URL(import.meta.url)));
 const {chromium}=await import('playwright');const port=4196;
 timer=setTimeout(()=>{console.error('Campaign command browser acceptance exceeded 180 seconds');process.exit(1);},180000);timer.unref();
 server=spawn(process.execPath,['scripts/serve.mjs','--dist'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(Error(`Server exited ${code}`)));setTimeout(()=>reject(Error('Server startup exceeded ten seconds')),10000).unref();});
 browser=await chromium.launch({headless:true});
 const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1')));
 const ready=async p=>{await p.locator('#app[aria-busy="false"]').waitFor();await p.locator('main.workspace:not([inert])').waitFor();};
 const pause=async p=>{if(await p.locator('[data-action="pause"]').getAttribute('aria-label')==='Pause')await p.locator('[data-action="pause"]').click();await p.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.paused===true);};
 const open=async locator=>{if(await locator.getAttribute('open')===null)await locator.locator(':scope > summary').click();};
 async function importState(p,id){await p.getByRole('button',{name:'Settings and saves',exact:true}).click();const chooser=p.waitForEvent('filechooser');await p.getByRole('button',{name:'Import memory',exact:true}).click();await(await chooser).setFiles(`${output}/${id}.json`);await p.waitForFunction(expected=>JSON.stringify(JSON.parse(localStorage.getItem('the-long-hunger:v1')))===JSON.stringify(expected),fixtures[id]);await ready(p);assert.deepEqual(await saved(p),fixtures[id]);await p.locator('[data-tab="operations"]').first().click();await p.locator('#campaign-command').waitFor();}
 async function nativeButton(p,command){const buttons=p.locator(`#campaign-command [data-action="${command.action}"]`);for(let i=0;i<await buttons.count();i++){const b=buttons.nth(i);if(JSON.stringify(JSON.parse(await b.getAttribute('data-life-payload')))==JSON.stringify(command.payload)&&await b.isVisible())return b;}throw Error(`Visible exact native action not found: ${command.action}`);}
 async function fillForm(p,command,section){
  await open(section);const workspace=section.locator('.campaign-form-workspace');const picker=workspace.locator('[data-campaign-form-choice]');if(await picker.count())await picker.selectOption(command.formId);
  const form=workspace.locator(`[data-campaign-form-id="${command.formId}"]`);await form.waitFor({state:'visible'});
  const entries=new Map();for(const [name,value]of command.entries){if(!entries.has(name))entries.set(name,[]);entries.get(name).push(value);}
  for(const [name,values]of entries){const controls=form.locator(`[name="${name}"]`);if(!(await controls.count()))throw Error(`Native field missing: ${name}`);const first=controls.first(),type=await first.getAttribute('type'),tag=await first.evaluate(n=>n.tagName);
   if(type==='checkbox'){for(let i=0;i<await controls.count();i++){const c=controls.nth(i);if(!await c.isDisabled())await c.setChecked(values.includes(await c.getAttribute('value')||'on'));}}
   else if(tag==='SELECT')await first.selectOption(values[0]);else await first.fill(values[0]);
  }
  return form;
 }
 async function check(p,name,width){assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,`${name}/${width}: overflow`);assert.deepEqual(report.errors,[]);await p.screenshot({path:`${output}/${name}-${width}.png`,fullPage:true});report.checks.push({name,width});}
 async function checkExpansion(p,width){
  await importState(p,'pressureCampaign');const original=await saved(p),expected=getView(original,{includePlanning:false}).campaignBodyHistory;
  await p.locator('[data-tab="body"]').first().click();await open(p.locator('[data-key="body-shape-details"]'));await p.locator('[data-body-inspection="stores"]').click();
  const foodPanel=p.locator('.predatory-growth');assert.match(await foodPanel.innerText(),/Local food production/);assert.doesNotMatch(await foodPanel.innerText(),/No usable food is arriving/);
  const panel=p.locator('.campaign-body-history');await panel.waitFor({state:'visible'});assert.equal(await panel.count(),1,'One canonical living-network inspector');
  assert.match(await panel.innerText(),/Local food[\s\S]*Usable reserve[\s\S]*Incoming \/ outgoing/);
  const reserve=await panel.locator('dl > div').filter({has:p.locator('dt',{hasText:'Usable reserve'})}).locator('dd').innerText();
  assert.equal(Number(reserve.replace(/[^0-9.\-]/g,'')),Number(expected.selected.biomass.toFixed(2)),'Inspector reserve comes from the selected native body, not global total');
  await open(panel.locator('details'));assert.match(await panel.innerText(),/Your first body grew here/);assert.deepEqual(await saved(p),original,'Network inspection grants no material or history');await check(p,'v040-native-network-inspector',width);
  await panel.locator('[data-tab="map"]').click();const map=p.locator('.lh-map');await map.waitFor({state:'visible'});
  const links=await map.locator('.lh-body-flow').evaluateAll(nodes=>nodes.map(n=>({from:n.dataset.bodyFrom,to:n.dataset.bodyTo,paused:n.classList.contains('paused')})));
  assert.ok(links.length,'Actual circulation appears on the birthplace map');for(const link of links){assert.ok(expected.flows.some(f=>f.from===link.from&&f.to===link.to&&f.rate>0));assert.equal(link.paused,true);}
  assert.ok(await map.locator('.lh-body-anatomy').count()>0);assert.deepEqual(await saved(p),original);await check(p,'v040-installed-anatomy-and-measured-flow',width);
  await importState(p,'swarm');const pre=await saved(p),v=getView(pre,{includePlanning:false});
  const finale=p.locator('.predatory-finale');await finale.waitFor({state:'visible'});assert.equal(await finale.count(),1);assert.match(await finale.innerText(),/without clearing every region/);
  const starts=finale.locator('[data-action="predatory-finale-start"]');assert.equal(await starts.count(),v.predatoryFinale.options.length);for(let i=0;i<await starts.count();i++)assert.equal(await starts.nth(i).isDisabled(),true,'Cached anatomy cannot bypass final-body prerequisites');
  assert.deepEqual(await saved(p),pre);await check(p,'v040-final-undertaking-native-guards',width);
  await p.locator('[data-tab="body"]').first().click();const anatomy=p.locator('.predatory-growth');await anatomy.waitFor({state:'visible'});assert.equal(await anatomy.count(),1);
  await check(p,'v040-compact-predatory-anatomy',width);
  await open(anatomy.locator('[data-key="predatory-form-choices"]'));
  const choices=anatomy.locator('[data-action="predatory-growth"][data-kind="form"]');assert.equal(await choices.count(),v.predatoryGrowth.choices.length);assert.match(await anatomy.innerText(),/buried feeding web[\s\S]*living prey sieve[\s\S]*bait crown[\s\S]*toothed ground/i);
  await check(p,'v040-distinct-predatory-choices',width);
  const baseline=pre.sites.find(t=>t.id===commands.morph.payload.siteId),modeled=structuredClone(pre);assert.equal(act(modeled,commands.morph.action,commands.morph.payload).ok,true);
  await anatomy.locator(`[data-action="predatory-growth"][data-kind="form"][data-id="${commands.morph.payload.id}"]`).click();
  await p.waitForFunction(id=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.predatoryGrowth?.bodies?.some(b=>b.siteId===id&&b.job),commands.morph.payload.siteId);
  const after=await saved(p),body=after.predatoryGrowth.bodies.find(b=>b.siteId===baseline.id);assert.equal(body.job.costKg,commands.morph.costKg);assert.equal(body.job.progress,0);assert.equal(after.sites.find(t=>t.id===baseline.id).biomass,baseline.biomass-commands.morph.costKg);assert.deepEqual(after.predatoryGrowth,modeled.predatoryGrowth);assert.equal(after.paused,true);assert.deepEqual(after.sites.map(t=>t.population),pre.sites.map(t=>t.population),'Refitting cannot invent or consume people');
  assert.match(await anatomy.innerText(),/Tissue refit has [0-9]+ seconds of powered work remaining/);await check(p,'v040-paid-predatory-refit',width);
 }
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:width===390?844:1000},reducedMotion:'reduce'});page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>report.errors.push(e.message));page.on('console',e=>{if(e.type()==='error')report.errors.push(e.text());});
  await page.goto(`http://127.0.0.1:${port}`,{waitUntil:'networkidle'});await page.locator('[data-ui="begin-life"]').click();await page.locator('[data-ui="tutorial-continue"]').waitFor();assert.match(await page.getByRole('dialog').innerText(),/Cell-stage hazards remove growth/);await page.locator('[data-ui="tutorial-continue"]').click();await ready(page);await pause(page);await page.locator('[data-action="speed"][data-value="1"]').click();
  const fresh=await saved(page);assert.equal(fresh.speed,1);assert.equal(fresh.microbialOrigin.stage,'frozen');const startButton=page.locator('[data-action="life-microbe-start"]:not([disabled])').first();assert.match(await startButton.locator('..').innerText(),/No food needed[\s\S]*12s/,'Actual affordable starting choice displays its native cost and duration');assert.match(await page.locator('.micro-resources').innerText(),/Net food kept[\s\S]*Food intake/,'Current food rates are visible before committing');await startButton.focus();await startButton.press('Enter');await page.waitForFunction(()=>!!JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.microbialOrigin?.jobs?.some(j=>j.status==='building'));
  const started=await saved(page),wall=performance.now();assert.equal(started.microbialOrigin.jobs[0].cost,0);assert.equal(started.microbialOrigin.jobs[0].duration,12);assert.equal(started.biomass,fresh.biomass,'Free thaw does not grant stored food');await page.locator('[data-action="pause"]').click();await page.waitForFunction(at=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.elapsed>=at+2,started.elapsed,{timeout:12000});await pause(page);const progressed=await saved(page);assert.equal(progressed.speed,1);assert.ok(progressed.microbialOrigin.jobs[0].progress>started.microbialOrigin.jobs[0].progress);assert.ok(progressed.elapsed-started.elapsed<8,'Bounded ordinary-speed sample');report.latencies.push({action:'unassisted-fresh-cell-one-times',width,nativeSeconds:progressed.elapsed-started.elapsed,wallMilliseconds:performance.now()-wall,scope:'Brief interaction only; not long-form pacing'});await check(page,'fresh-unassisted-one-times',width);
  await importState(page,'pressureCampaign');assert.match(await page.locator('#campaign-command').innerText(),/Living people held[\s\S]*People consumed/);assert.equal(await page.locator('#campaign-command').evaluate(n=>['fixed','sticky'].includes(getComputedStyle(n).position)),false);const initial=await saved(page);const createForm=await fillForm(page,commands.create,page.locator('[data-key="campaign-manage-fronts"]'));await createForm.getByRole('button',{name:'Review exact native command',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.campaignTheaters?.theaters.length===1);const scoped=await saved(page);assert.equal(scoped.biomass,initial.biomass);assert.deepEqual(scoped.sites,initial.sites,'Scope grants no forces, food, people or title');await check(page,'native-command-scope',width);
  const addForm=await fillForm(page,commands.add,page.locator('[data-key="campaign-manage-fronts"]'));await addForm.getByRole('button',{name:'Review exact native command',exact:true}).click();await page.waitForFunction(id=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.campaignTheaters?.theaters.flatMap(t=>t.fronts).some(f=>f.id===id),commands.frontId);const added=await saved(page);assert.deepEqual(added.campaignTheaters.theaters[0].fronts[0].supplySiteIds,commands.add.payload.supplySiteIds);assert.equal(added.campaignTheaters.theaters[0].fronts[0].targetId,commands.add.payload.targetId);await check(page,'actual-add-front-and-supply-route',width);
  await importState(page,'scope');const frontPage=page.locator(`[data-campaign-front="${commands.frontId}"]`);const orderForm=await fillForm(page,commands.order,frontPage.locator(`[data-key="campaign-custom-command-${commands.frontId}"]`));assert.equal(await orderForm.locator('[name="maxRuns"]').inputValue(),'2');assert.equal(await orderForm.locator('[name="budgetKg"]').inputValue(),'80');const beforeApproval=await saved(page);const cancelledApproval=page.waitForEvent('dialog');const firstReview=orderForm.getByRole('button',{name:'Review exact native command',exact:true}).click();const declined=await cancelledApproval;assert.match(declined.message(),/80 kg[\s\S]*2 runs/);await declined.dismiss();await firstReview;assert.deepEqual(await saved(page),beforeApproval,'Canceling exact quote review spends nothing');assert.equal(await orderForm.locator('[name="maxRuns"]').inputValue(),'2');await page.getByRole('button',{name:'Settings and saves',exact:true}).click();await page.keyboard.press('Escape');await ready(page);assert.equal(await orderForm.locator('[name="budgetKg"]').inputValue(),'80','Editable bounded terms survive a paused repaint');const commitAt=performance.now();const approval=page.waitForEvent('dialog');const click=orderForm.getByRole('button',{name:'Review exact native command',exact:true}).click();const confirm=await approval;assert.match(confirm.message(),/80 kg[\s\S]*2 runs/);await confirm.accept();await click;await page.waitForFunction(id=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.campaignTheaters?.orders.some(o=>o.id===id),commands.orderId);await ready(page);await page.locator(`[data-campaign-order="${commands.orderId}"]`).waitFor({state:'visible'});report.latencies.push({action:'native-bounded-order',width,wallMilliseconds:performance.now()-commitAt,scope:'Public command through exact confirmation, saved native receipt and visible order card'});const ordered=await saved(page);assert.equal(ordered.campaignTheaters.orders[0].receipts[0].id,fixtures.order.campaignTheaters.orders[0].receipts[0].id);assert.equal(ordered.campaignTheaters.orders[0].committedKg,commands.order.cost);assert.equal(ordered.campaignTheaters.orders[0].maxRuns,2);assert.equal(ordered.campaignTheaters.orders[0].budgetKg,80);assert.equal(ordered.paused,true);await check(page,'actual-paid-order-and-reserve',width);
  const orderCard=page.locator(`[data-campaign-order="${commands.orderId}"]`);await orderCard.locator('[data-action="campaign-order-pause"]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.campaignTheaters?.orders[0]?.status==='paused');const paused=await saved(page);await page.getByRole('button',{name:'Settings and saves',exact:true}).click();await page.keyboard.press('Escape');await ready(page);assert.deepEqual(await saved(page),paused);await page.reload({waitUntil:'networkidle'});await ready(page);assert.deepEqual(await saved(page),paused);await page.locator('[data-tab="operations"]').first().click();await page.locator(`[data-campaign-order="${commands.orderId}"] [data-action="campaign-order-cancel"]`).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))?.campaignTheaters?.orders[0]?.status==='cancelled');const cancelled=await saved(page);assert.equal(cancelled.campaignTheaters.orders[0].runs,1);assert.equal(cancelled.campaignTheaters.orders[0].committedKg,paused.campaignTheaters.orders[0].committedKg);assert.deepEqual(restoreGame(structuredClone(cancelled)),cancelled);await check(page,'pause-save-reopen-cancel',width);
  await importState(page,'multi');const before=await saved(page),ids=before.campaignTheaters.theaters.flatMap(t=>t.fronts).map(f=>f.id);assert.equal(ids.length,48);const frontPicker=page.locator('[data-key="campaign-front-picker"]');await open(frontPicker);await frontPicker.locator(`[data-campaign-inspect="${ids[1]}"]`).focus();const inspectAt=performance.now();await frontPicker.locator(`[data-campaign-inspect="${ids[1]}"]`).press('Enter');await ready(page);await page.locator(`[data-campaign-front="${ids[1]}"]`).waitFor({state:'visible'});report.latencies.push({action:'dense-48-front-panel-selection',width,wallMilliseconds:performance.now()-inspectAt,scope:'Keyboard selection until the actual selected front is visible'});if(await frontPicker.getAttribute('open')!==null)await frontPicker.locator(':scope > summary').click();assert.equal(await page.locator('[data-campaign-front]').count(),1);assert.equal(await page.locator(`[data-campaign-front="${ids[1]}"]`).count(),1);assert.deepEqual(await saved(page),before,'Front inspection is not a simulation command');await open(page.locator('[data-key="campaign-scope-explanation"]'));assert.match(await page.locator('#campaign-command').innerText(),/not a whole-Earth harvest|smaller continuation/i);await check(page,'multiple-fronts-one-context',width);
  await page.locator('[data-tab="map"]').first().click();await page.locator('[data-ui="world"]').click();const mapBadge=page.locator(`.lh-map .lh-campaign-badge[data-campaign-inspect="${ids[1]}"]`).first();await mapBadge.waitFor({state:'visible'});await page.locator('.lh-map [data-campaign-count="48"]').waitFor({state:'visible'});assert.ok(await page.locator('.lh-map .lh-campaign-badge').count()<=6,'Dense map has at most one selected badge and one aggregate per actual place');assert.match(await mapBadge.getAttribute('aria-label'),/Open this front in Campaign command/);await check(page,'known-campaign-map-projection',width);await mapBadge.focus();const mapInspectAt=performance.now();await mapBadge.press('Space');await ready(page);await page.locator(`#campaign-command [data-campaign-front="${ids[1]}"]`).waitFor({state:'visible'});report.latencies.push({action:'dense-48-map-to-front-selection',width,wallMilliseconds:performance.now()-mapInspectAt,scope:'Projected map badge until the same native front is visible'});assert.equal(await page.locator('#campaign-command [data-campaign-front]').count(),1);assert.deepEqual(await saved(page),before,'Map front inspection does not mutate the campaign');await check(page,'map-to-same-command-front',width);await checkExpansion(page,width);await context.close();
 }
 report.passed=true;
}catch(error){report.passed=false;report.failure={message:error.message,stack:error.stack};if(page){await page.screenshot({path:`${output}/failure.png`,fullPage:true}).catch(()=>{});await writeFile(`${output}/failure-state.json`,JSON.stringify(await page.evaluate(()=>JSON.parse(localStorage.getItem('the-long-hunger:v1'))).catch(()=>null),null,2));}throw error;
}finally{clearTimeout(timer);await writeFile(`${output}/result.json`,JSON.stringify(report,null,2));await browser?.close();server?.kill();}
