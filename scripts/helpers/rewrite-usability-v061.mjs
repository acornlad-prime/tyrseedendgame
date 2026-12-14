import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {sha256, json, owners} from '../verify-gameplay-v061.mjs';
import {restoreGame, act} from '../../src/engine.js';

export const ready = page => page.waitForFunction(() => document.querySelector('#world-report-status')?.dataset.message === 'World report current.' && document.querySelector('#app')?.getAttribute('aria-busy') === 'false');
export async function lessons(page) {
  for (let i = 0; i < 8; i++) {
    const button = page.locator('[data-ui="tutorial-continue"]');
    if (!await button.isVisible()) break;
    await button.click();
  }
  await ready(page);
}
export const save = page => page.locator('.saved[data-ui="save"]').evaluate(button => {
  button.click();
  return JSON.parse(localStorage.getItem('the-long-hunger:v1'));
});
export async function load(page, url, path) {
  await page.goto(url, {waitUntil:'networkidle'});
  await page.locator('[data-ui="begin-life"]').click();
  await lessons(page);
  if (path) {
    await page.getByRole('button', {name:'Settings and saves', exact:true}).click();
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', {name:'Import memory', exact:true}).click();
    await (await chooser).setFiles(resolve(path));
    await page.getByRole('button', {name:'Close settings', exact:true}).waitFor({state:'hidden'});
    await lessons(page);
  }
  await ready(page);
}
export async function openDetails(locator) {
  for (const parent of await locator.locator('xpath=ancestor::details').all()) {
    if (!await parent.evaluate(e => e.open)) await parent.locator(':scope > summary').click();
  }
  if (await locator.evaluate(e => e.tagName === 'DETAILS' && !e.open)) await locator.locator(':scope > summary').click();
}
export async function openingInputs(out) {
  const catalog = JSON.parse(await readFile('tests/fixtures/cellular-opening/reactive-catalog.json'));
  const inputs = [{id:'fresh', path:null, provenance:'Actual new life through Begin life; no fixture injection.'}];
  for (const id of ['early-colony','specialist-mid-remodel']) {
    const row = catalog.checkpoints.find(row => row.id === `earned-v4-${id}-20261022`);
    assert(row && row.kind === 'earned');
    const bytes = await readFile(row.path), proof = await readFile(row.provenancePath);
    assert.equal(sha256(bytes), row.sha256);
    assert.equal(sha256(proof), row.provenanceSha256);
    assert.deepEqual(JSON.parse(proof).assistance, []);
    const state = json(restoreGame(JSON.parse(bytes)));
    // A paused copy of the earned immutable input is used for layout, not pacing.
    state.paused = true;
    const path = join(out, `opening-${id}-input.json`);
    await writeFile(path, JSON.stringify(state));
    inputs.push({id,path,state,sourcePath:row.path,sourceSha256:row.sha256,provenancePath:row.provenancePath,provenanceSha256:row.provenanceSha256,normalizedSha256:sha256(JSON.stringify(state)),normalization:'Supported current restore; paused=true only. No material, knowledge or time grants.'});
  }
  return inputs;
}
async function layout(page) {
  await page.evaluate(() => { window.scrollTo(0,0); });
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => {
    const selectors = {next:'.micro-next-decision',currentWork:'.micro-current-work',roleFlow:'.micro-role-flow',remodel:'.micro-remodel-job',priority:'[data-key="micro-allocation"]',specialize:'[data-key="micro-specialize"]'};
    const rect = el => {if (!el) return null; const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,width:r.width,height:r.height,visible:!!el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden',text:el.innerText};};
    const panels=Object.fromEntries(Object.entries(selectors).map(([name,selector])=>[name,rect(document.querySelector(selector))]));
    const primary=document.querySelector('.micro-next-decision button:not([disabled]),.micro-next-decision a,.micro-options button:not([disabled])');
    return {viewport:{width:innerWidth,height:innerHeight},documentHeight:document.documentElement.scrollHeight,scrollScreens:Math.max(0,(document.documentElement.scrollHeight-innerHeight)/innerHeight),horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1,panels,primary:rect(primary),visibleText:document.body.innerText};
  });
}
export async function runOpeningUsability({browser,baseline,currentUrl,out,persist,retained}) {
  const inputs=await openingInputs(out),checks=[...(retained?.checks||[])],failures=[],artifacts=[...(retained?.artifacts||[])];
  for (const input of inputs) for (const source of ['before','after']) {
    const label=`opening-${input.id}-${source}`;if(checks.some(c=>c.name===label))continue;const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'}),page=await context.newPage();
    page.setDefaultTimeout(15000);
    try {
      await load(page,source==='before'?'http://127.0.0.1:4198':currentUrl,input.path);
      if(input.id==='fresh'&&!(await save(page)).paused){await page.locator('.time-controls [data-action="pause"]').click();await ready(page);}
      const initial=await save(page);
      if(input.state)assert.deepEqual(owners(initial),owners(input.state),'Layout import preserves native authority');
      const measured=await layout(page);
      const path=label+'.png';await page.screenshot({path:join(out,path),fullPage:false});artifacts.push({kind:'screenshot',path,sha256:sha256(await readFile(join(out,path)))});
      const full=label+'-full.png';await page.screenshot({path:join(out,full),fullPage:true});artifacts.push({kind:'screenshot',path:full,sha256:sha256(await readFile(join(out,full)))});
      const assertions=[];
      if(source==='after') {
        assert(!measured.horizontalOverflow,'No horizontal scrolling');
        const next=measured.panels.next;if(input.id!=='fresh'){assert(next?.visible,'Next decision is visible without disclosure');assert(next.top>=0&&next.top<768,'Next useful decision begins within initial desktop viewport');}
        if(measured.primary)assert(measured.primary.bottom<=768,'Primary next-action control requires no scrolling');
        if(input.id!=='fresh'){assert(measured.panels.roleFlow?.visible,'Input/output and tissue role explanation is exposed');assert.match(measured.panels.roleFlow.text,/food/i);}
        assertions.push('Next decision and primary control fit the initial 1366×768 viewport; input/output role explanation is exposed.');
        if(input.id==='specialist-mid-remodel') {
          assert(measured.panels.currentWork?.visible,'Remodeling current-work status is always visible');
          assert(measured.panels.currentWork.top>=0&&measured.panels.currentWork.bottom<=768,'Active work status fits viewport');
          assert.match(measured.panels.currentWork.text,/remodel/i);
          assertions.push('Actual earned remodeling remains visible above the fold, independent of pressure advice.');
        }
        if(input.id==='early-colony') {
          assert.match(measured.panels.next.text,/Next growth: Reach the richer film/);assert.match(measured.panels.next.text,/food reserve is still too small/);
          const compare=page.locator('.micro-role-flow [data-micro-open="micro-specialize"]');
          assert.equal(await compare.count(),1,'Visible tissue-role explanation links to real remodeling controls');
          {
            await compare.click();await ready(page);
            const target=page.locator('[data-key="micro-specialize"]');assert(await target.evaluate(e=>e.open));
            assert(await target.evaluate(e=>e.contains(document.activeElement)||e===document.activeElement),'Jump focuses the opened real controls');
            assertions.push('Visible role-comparison link opens nested remodeling controls and moves keyboard focus there; next growth displays its exact food blocker.');
          }
        }
        await page.getByRole('button',{name:'Settings and saves',exact:true}).click();
        assert((await save(page)).paused,'Settings pauses');
        await page.getByRole('button',{name:'Close settings',exact:true}).click();await ready(page);
        assert((await save(page)).paused,'Closing settings does not silently resume');
        const after=await save(page);assert.deepEqual(owners(after),owners(initial),'Read-only help/navigation leaves materials/time/knowledge unchanged');
        await page.reload({waitUntil:'networkidle'});await lessons(page);
        assert.deepEqual(owners(await save(page)),owners(after),'Current save reload is exact');
        assertions.push('Settings close remains paused and current-save reload preserves authority.');
        if(input.id==='fresh') {
          const button=page.locator('.micro-options [data-action="life-microbe-start"]:not([disabled])').first();
          const payload=JSON.parse(await button.getAttribute('data-life-payload')),expected=restoreGame(json(await save(page)));
          assert(act(expected,'life-microbe-start',payload).ok);await button.click();await ready(page);
          assert.deepEqual(owners(await save(page)),owners(expected),'Fresh thaw commits the exact actual native command');
          const work=await layout(page);assert(work.panels.currentWork?.visible&&work.panels.currentWork.bottom<=768,'Actual thaw progress is visible without scrolling');
          const path='opening-fresh-thaw-active.png';await page.screenshot({path:join(out,path)});artifacts.push({kind:'screenshot',path,sha256:sha256(await readFile(join(out,path)))});
          assertions.push('Fresh thaw action commits exact native work and exposes its active status above the fold.');
        }
      }
      checks.push({name:label,source,inputId:input.id,passed:true,layout:measured,assertions});
    } catch(error) {
      failures.push({name:label,error:String(error.stack||error)});
      try {const path=label+'-failure.png';await page.screenshot({path:join(out,path)});artifacts.push({kind:'screenshot',path,sha256:sha256(await readFile(join(out,path)))});await writeFile(join(out,label+'-failure.txt'),await page.locator('body').innerText());}catch{}
    } finally {await context.close();await persist?.({checks,failures,artifacts});}
  }
  const comparison=inputs.map(input=>{const before=checks.find(x=>x.inputId===input.id&&x.source==='before')?.layout,after=checks.find(x=>x.inputId===input.id&&x.source==='after')?.layout;return {inputId:input.id,beforeHeight:before?.documentHeight,afterHeight:after?.documentHeight,beforeScreens:before?.scrollScreens,afterScreens:after?.scrollScreens,nextTopBefore:before?.panels.next?.top,nextTopAfter:after?.panels.next?.top};});
  return {passed:failures.length===0&&checks.length===6,checks,failures,comparison,artifacts,inputs:inputs.map(({state,...input})=>input)};
}

export async function runProjectionNavigation({browser,currentUrl,out,sectorFixture}) {
  const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'}),page=await context.newPage(),artifacts=[];
  page.setDefaultTimeout(15000);
  try {
    const input=join(out,'navigation-input.json');await writeFile(input,JSON.stringify(sectorFixture.state));
    await load(page,currentUrl,input);const before=await save(page);
    // Queue real user navigation without waiting for each expensive report.
    for(const tab of ['operations','body','operations'])await page.locator(`.navigation [data-tab="${tab}"]`).click();
    await ready(page);
    // Settings must retain naming controls even when opened from the compact Operations report.
    const {getView}=await import('../../src/engine.js');
    const {identityNamingForm}=await import('../../src/identity-ui.js');
    const expectedIdentity=await page.evaluate(html=>new DOMParser().parseFromString(html,'text/html').querySelector('[data-key="identity"]').textContent.replace(/\s+/g,' ').trim(),identityNamingForm(getView(restoreGame(before)).identity));
    await page.getByRole('button',{name:'Settings and saves',exact:true}).click();
    const identity=page.locator('[data-key="identity"]');await identity.waitFor({state:'visible'});
    assert.equal(await identity.evaluate(e=>e.textContent.replace(/\s+/g,' ').trim()),expectedIdentity,'Compact Operations Settings preserves exact native naming controls');
    assert((await save(page)).paused,'Settings pauses native simulation');
    assert.deepEqual(owners(await save(page)),owners(before),'Opening Settings changes no native authority');
    await page.getByRole('button',{name:'Close settings',exact:true}).click();await ready(page);
    assert((await save(page)).paused,'Closing Settings preserves prior paused state');
    const select=page.locator('[data-invasion-theater]');
    const ids=await select.locator('option').evaluateAll(rows=>rows.map(x=>x.value));
    assert(ids.length>1);
    const selected=sectorFixture.selected.theaterId,other=ids.find(id=>id!==selected);
    for(const id of [selected,other,selected])await select.selectOption(id);
    await ready(page);assert.equal(await select.inputValue(),selected);
    const reference=getView(restoreGame(before)).planetaryInvasion;
    const {planetaryInvasionPanel}=await import('../../src/planetary-invasion-ui.js');
    const lazyReadOnlyChecks=[];
    for(const key of ['invasion-theater-account','invasion-material-account','planetary-invasion-reports',`bounded-operations-${selected}`,`knowledge-${selected}`,`outcome-plans-${selected}`,'planetary-geography']){
      const expected=await page.evaluate(({html,key})=>new DOMParser().parseFromString(html,'text/html').querySelector(`[data-key="${key}"]`).textContent.replace(/\s+/g,' ').trim(),{html:planetaryInvasionPanel(reference,{selectedId:selected}),key});
      const panel=page.locator(`[data-key="${key}"]`);assert.equal(await panel.count(),1);
      if(await panel.evaluate(e=>e.open))await panel.locator(':scope > summary').click();
      await page.waitForFunction(key=>document.querySelector(`[data-key="${key}"]`)?.children.length===1,key);await ready(page);
      const inspect=()=>panel.evaluate(e=>e.textContent.replace(/\s+/g,' ').trim());
      for(const ancestor of await panel.locator('xpath=ancestor::details').all())if(!await ancestor.evaluate(e=>e.open))await ancestor.locator(':scope > summary').click();
      await panel.locator(':scope > summary').focus();assert(await panel.locator(':scope > summary').evaluate(e=>e===document.activeElement),'Lazy section summary remains keyboard focusable');
      await panel.locator(':scope > summary').press('Enter');
      await page.waitForFunction(({key,expected})=>document.querySelector(`[data-key="${key}"]`)?.textContent.replace(/\s+/g,' ').trim()===expected,{key,expected});await ready(page);assert.equal(await inspect(),expected,'Opened read-only report exactly matches full native view');
      await panel.locator(':scope > summary').click();await page.waitForFunction(key=>document.querySelector(`[data-key="${key}"]`)?.children.length===1,key);await ready(page);
      await panel.locator(':scope > summary').click();await page.waitForFunction(({key,expected})=>document.querySelector(`[data-key="${key}"]`)?.textContent.replace(/\s+/g,' ').trim()===expected,{key,expected});await ready(page);assert.equal(await inspect(),expected,'Reopened report keeps exact content');
      lazyReadOnlyChecks.push({key,textSha256:sha256(expected)});
      await panel.locator(':scope > summary').click();await page.waitForFunction(key=>document.querySelector(`[data-key="${key}"]`)?.children.length===1,key);await ready(page);
    }
    const anatomy=page.locator('[data-key="invasion-theater-account"]');await openDetails(anatomy);await ready(page);
    const reclaim=page.locator(`[data-invasion-form-id="reclaim-${selected}"] [data-invasion-field="amountKg"]`);
    await reclaim.waitFor({state:'attached'});await openDetails(reclaim);await reclaim.fill('1234');
    await anatomy.locator(':scope > summary').click();await page.waitForFunction(()=>document.querySelector('[data-key="invasion-theater-account"]')?.children.length===1);await ready(page);
    await anatomy.locator(':scope > summary').click();await reclaim.waitFor({state:'attached'});await ready(page);await openDetails(reclaim);assert.equal(await reclaim.inputValue(),'1234','Closing lazy anatomy does not discard an entered reclamation draft');
    await anatomy.locator(':scope > summary').click();await ready(page);
    const retainedPreviewChecks=[];
    for(const key of [`knowledge-${selected}`,'planetary-geography']){
      const panel=page.locator(`[data-key="${key}"]`);await openDetails(panel);await ready(page);
      const review=panel.locator(`[data-invasion-review="${key==='planetary-geography'?'gateway-run-coast':`knowledge-recon-${selected}`}"]`);await review.waitFor({state:'attached'});await ready(page);assert(await review.count(),'Earned fixture has the native-eligible review control');await openDetails(review);await review.click();await ready(page);
      const preview=page.locator('.invasion-preview');await preview.waitFor({state:'visible'});
      const exact=await preview.evaluate(e=>e.textContent.replace(/\s+/g,' ').trim());assert(exact.length>40);
      const action=await preview.locator('[data-action]').first().getAttribute('data-action');assert(!await preview.locator('[data-action]').first().isDisabled(),'Immutable earned fixture quote is genuinely eligible, not blocker-only coverage');
      if(key==='planetary-geography'){const stock=reference.awakening.geography.gateways.find(g=>g.id==='coast').service.stock;assert.match(exact,/water/);assert(exact.includes(stock.preparation)&&exact.includes(stock.purpose),'Eligible source intake preview preserves actual material preparation and purpose');}
      await panel.locator(':scope > summary').click();await page.waitForFunction(key=>document.querySelector(`[data-key="${key}"]`)?.children.length===1,key);await ready(page);
      assert.equal(await preview.evaluate(e=>e.textContent.replace(/\s+/g,' ').trim()),exact,'Closing detail preserves exact current retained quote and blockers');
      await panel.locator(':scope > summary').click();await page.waitForFunction(key=>document.querySelector(`[data-key="${key}"]`)?.open===true,key);await review.waitFor({state:'attached'});await ready(page);
      assert.equal(await preview.evaluate(e=>e.textContent.replace(/\s+/g,' ').trim()),exact,'Reopening detail preserves exact retained quote');
      retainedPreviewChecks.push({key,action,textSha256:sha256(exact)});
      await preview.locator('[data-invasion-dismiss]').click();await ready(page);
      await panel.locator(':scope > summary').click();await ready(page);
    }
    const cognitiveChecks=[];
    for(const id of [selected,...reference.cognition.nodes.filter(n=>n.theaterId!==selected&&n.offers.length).map(n=>n.theaterId).slice(0,1)]) {
      await select.selectOption(id);await ready(page);
      const panel=page.locator(`[data-key="invasion-plans-${id}"]`);assert.equal(await panel.count(),1);
      const expectedOffers=reference.cognition.nodes.find(n=>n.theaterId===id)?.offers||[];assert(expectedOffers.length>0,'Reference has actual choices');
      await openDetails(panel);await page.waitForFunction(({id,count})=>document.querySelector(`[data-key="invasion-plans-${id}"]`)?.querySelectorAll('[data-invasion-form="planetary-cognition-plan"]').length===count,{id,count:expectedOffers.length});await ready(page);
      const inspect=()=>panel.locator('[data-invasion-form="planetary-cognition-plan"]').evaluateAll(forms=>forms.map(form=>({name:form.closest('details').querySelector(':scope > summary')?.textContent,disabled:form.querySelector('[data-invasion-review]')?.disabled,reason:form.querySelector('.blocked-reason')?.textContent||''})));
      const expected=expectedOffers.map(o=>({name:o.name,disabled:o.quote?.ok===false,reason:o.quote?.ok===false?o.quote.reason||o.quote.message||'This plan is not currently supported.':''}));
      assert.deepEqual(await inspect(),expected,'Opened selected cognition offers and blockers equal full authoritative reference');
      assert.equal(await panel.locator('.projection-section-loading').count(),0);
      await panel.locator(':scope > summary').click();await page.waitForFunction(id=>document.querySelector(`[data-key="invasion-plans-${id}"]`)?.querySelectorAll('[data-invasion-form="planetary-cognition-plan"]').length===0,id);await ready(page);
      assert.equal(await panel.locator('[data-invasion-form="planetary-cognition-plan"]').count(),0,'Closed scope defers costly offers');
      assert.equal(await panel.locator('.projection-section-loading').count(),1,'Deferred choices are explicitly described, not silently empty');
      await panel.locator(':scope > summary').click();await page.waitForFunction(({id,count})=>document.querySelector(`[data-key="invasion-plans-${id}"]`)?.querySelectorAll('[data-invasion-form="planetary-cognition-plan"]').length===count,{id,count:expectedOffers.length});await ready(page);assert.deepEqual(await inspect(),expected,'Reopen obtains current exact offers');
      cognitiveChecks.push({theaterId:id,offers:expected});
      await panel.locator(':scope > summary').click();await ready(page);
    }
    const {planetarySubstratePanel}=await import('../../src/planetary-substrate-ui.js');
    const substrateChecks=[];
    const substrateIds=reference.substrate.sources.map(s=>s.theaterId).filter(id=>ids.includes(id)).slice(0,2);
    assert.equal(substrateIds.length,2,'Two supplied substrate sources available for selection test');
    for(const id of substrateIds){
      await select.selectOption(id);await ready(page);
      const panel=page.locator(`[data-key="invasion-substrate-${id}"]`);assert.equal(await panel.count(),1);
      const expected=await page.evaluate(html=>new DOMParser().parseFromString(html,'text/html').querySelector('.planetary-substrate').textContent.replace(/\s+/g,' ').trim(),planetarySubstratePanel(reference.substrate,id));
      const waitCurrent=()=>page.waitForFunction(id=>!!document.querySelector(`[data-key="invasion-substrate-${id}"] .planetary-substrate`),id);
      await openDetails(panel);await waitCurrent();await ready(page);
      const actual=()=>panel.locator('.planetary-substrate').evaluate(e=>e.textContent.replace(/\s+/g,' ').trim());
      assert.equal(await actual(),expected,'Selected geological source, amounts, work and all quote text match full native reference');
      await panel.locator(':scope > summary').click();await page.waitForFunction(id=>!document.querySelector(`[data-key="invasion-substrate-${id}"] .planetary-substrate`),id);await ready(page);
      assert.match(await panel.locator('[role="status"]').textContent(),/Loading current mineral-work options/,'Deferred geology is explicit, not zero stock');
      await panel.locator(':scope > summary').click();await waitCurrent();await ready(page);assert.equal(await actual(),expected,'Reopened geological source is current');
      substrateChecks.push({theaterId:id,textSha256:sha256(expected)});
      await panel.locator(':scope > summary').click();await ready(page);
    }
    await select.selectOption(selected);await ready(page);
    const disclosure=page.locator('[data-key="invasion-map-overview"]');
    const toggle=()=>disclosure.locator(':scope > summary').click();
    if(await disclosure.evaluate(e=>e.open))await toggle();await page.waitForFunction(()=>document.querySelector('[data-key="invasion-map-overview"]')?.querySelectorAll('svg').length===0);await ready(page);
    assert.equal(await disclosure.locator('svg').count(),0,'Closed expensive map is deferred, not allocated');
    await toggle();await ready(page);await disclosure.locator('svg').first().waitFor({state:'visible'});
    await toggle();await page.waitForFunction(()=>document.querySelector('[data-key="invasion-map-overview"]')?.querySelectorAll('svg').length===0);await ready(page);assert.equal(await disclosure.locator('svg').count(),0);
    await select.selectOption(other);await ready(page);await toggle();await ready(page);
    assert.equal(await disclosure.locator(`[data-invasion-select="${other}"] .invasion-map-marker`).getAttribute('stroke-width'),'2','Reopened map displays final current selection');
    const known=await disclosure.locator('[data-invasion-select]').evaluateAll(rows=>rows.map(row=>({id:row.dataset.invasionSelect,title:row.querySelector(':scope > title')?.textContent})));
    const {planetaryInvasionMap}=await import('../../src/planetary-invasion-ui.js');
    const expected=await page.evaluate(html=>[...new DOMParser().parseFromString(html,'text/html').querySelectorAll('[data-invasion-select]')].map(row=>({id:row.dataset.invasionSelect,title:row.querySelector(':scope > title')?.textContent})),planetaryInvasionMap(reference,other));
    assert.deepEqual(known,expected,'Selected display retains exact knowledge-filtered map facts');
    await disclosure.scrollIntoViewIfNeeded();const path='navigation-final-map.png';await page.screenshot({path:join(out,path)});artifacts.push({kind:'screenshot',path,sha256:sha256(await readFile(join(out,path)))});
    assert.deepEqual(owners(await save(page)),owners(before),'Rapid report navigation changes no authority');
    await page.getByRole('button',{name:'Settings and saves',exact:true}).click();
    const chooser=page.waitForEvent('filechooser');await page.getByRole('button',{name:'Import memory',exact:true}).click();await(await chooser).setFiles(resolve(input));
    await page.getByRole('button',{name:'Close settings',exact:true}).waitFor({state:'hidden'});await lessons(page);
    assert.deepEqual(owners(await save(page)),owners(sectorFixture.state),'Import replaces the display boundary with exact saved authority');
    await page.reload({waitUntil:'networkidle'});await lessons(page);assert.deepEqual(owners(await save(page)),owners(sectorFixture.state));
    return {passed:true,selected,other,lazyReadOnlyChecks,reclamationDraftPreserved:true,retainedPreviewChecks,cognitiveChecks,substrateChecks,visibleMap:known,artifacts,assertions:['Local anatomy, material account and campaign reports defer closed markup, open by keyboard and reopen with exact full-view text.', 'Settings opened from compact Operations retains exact native identity naming controls, pauses safely, and closes to a current report.', 'Cognition details open, close, defer explicitly and reopen with exact selected-theater offer names and blockers; no hidden foreign offers.', 'Selected mineral-work panels open, defer explicitly on close and reopen with exact native source/stock/work/quote text.', 'Rapid tab/theater changes settle on final selection.','Closed map defers allocation; reopen after selection change uses exact current knowledge-filtered facts.','Navigation preserves native authority; import and reload preserve exact current save.']};
  }catch(error){try{const path='navigation-failure.png';await page.screenshot({path:join(out,path)});artifacts.push({kind:'screenshot',path,sha256:sha256(await readFile(join(out,path)))});await writeFile(join(out,'navigation-failure.txt'),await page.locator('body').innerText());}catch{}return {passed:false,error:String(error.stack||error),artifacts};}
  finally {await context.close();}
}
