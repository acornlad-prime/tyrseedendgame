import assert from 'node:assert/strict';

/** Use inside the approved CI browser harness after a public-UI import and pause.
 * No browser launch, state injection, simulation advancement or save mutation.
 * phase: colony or early-emerged. Return measured evidence for the CI report. */
export async function auditMobileOpening(page, phase) {
  assert.ok(['colony','early-emerged'].includes(phase),'Known mobile opening phase');
  const evidence=await page.evaluate(phase=>{
    const box=el=>{if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x,y:r.y+scrollY,width:r.width,height:r.height};};
    const visible=el=>!!el && !el.closest('details:not([open])') && el.getClientRects().length>0 && getComputedStyle(el).visibility!=='hidden';
    const target=phase==='colony'?'.micro-immediate-actions button,.micro-priorities button,.micro-options button':'.early-film-links button,.early-film-body .organ-bottom button,.adult-film-choices button';
    const controls=[...document.querySelectorAll(target)].map(el=>({label:el.textContent.trim(),height:box(el).height,visible:visible(el),fontSize:parseFloat(getComputedStyle(el).fontSize)}));
    const data={phase,width:innerWidth,viewportHeight:innerHeight,largeText:document.documentElement.dataset.textSize==='large',documentHeight:document.documentElement.scrollHeight,horizontalOverflow:document.documentElement.scrollWidth>innerWidth+2,controls};
    if(phase==='colony'){
      const resources=document.querySelector('.micro-resources'),situation=document.querySelector('[data-key="micro-situation"]'),actions=document.querySelector('.micro-immediate-actions');
      Object.assign(data,{resources:box(resources),situation:box(situation),actions:box(actions),tissue:box(document.querySelector('[data-key="micro-tissue"]')),resourceColumns:getComputedStyle(resources.querySelector('dl')).gridTemplateColumns.split(' ').length,pressureColumns:getComputedStyle(document.querySelector('.micro-live-readings')).gridTemplateColumns.split(' ').length,tissueColumns:getComputedStyle(document.querySelector('.micro-tissue-ledger')).gridTemplateColumns.split(' ').length,livePressureVisible:visible(situation),feedControls:document.querySelectorAll('[data-action="life-microbe-feed"]').length});
    } else {
      const rows=[...document.querySelectorAll('.film-comparison-row')],shortcuts=document.querySelector('.compact-section-nav-mobile-redundant');
      Object.assign(data,{anatomyStage:box(document.querySelector('.early-film-body .anatomy-stage')),firstOrgan:box(document.querySelector('.early-film-body .organ-card')),decisions:box(document.querySelector('.early-film-decisions')),quoteRows:rows.map(el=>({box:box(el),columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,visible:visible(el),metrics:el.querySelectorAll('[data-film-quote] > span').length})),shortcutsVisible:visible(shortcuts),inspectionDestinations:['body-shape','body-arrangements'].map(id=>!!document.getElementById(id))});
    }
    return data;
  },phase);
  assert.equal(evidence.horizontalOverflow,false,`${phase}: no horizontal overflow`);
  for(const c of evidence.controls){assert.equal(c.visible,true,`${phase}: ${c.label} remains visible`);assert.ok(c.height>=43.5,`${phase}: ${c.label} is at least 44px tall (measured ${c.height}px; font ${c.fontSize}px)`);assert.ok(c.fontSize>=12.9,`${phase}: ${c.label} has readable type (measured ${c.fontSize}px)`);}
  if(phase==='colony'){
    assert.ok(evidence.resources.y<evidence.situation.y,'Food and reserve precede decisions');
    assert.ok(evidence.actions.y<evidence.situation.y,'Immediate actions precede long pressure explanations');
    assert.ok(evidence.actions.y<evidence.tissue.y,'Immediate actions precede tissue reference');
    assert.equal(evidence.livePressureVisible,true,'Live pressure is not folded away');
    assert.equal(evidence.feedControls,1,'One canonical food-pulse control');
    if(evidence.width===390&&!evidence.largeText&&evidence.viewportHeight>=800){
      assert.ok(evidence.resources.y+evidence.resources.height<=evidence.viewportHeight,'Colony resources fit in the initial mobile screen');
      assert.ok(evidence.actions.y+evidence.actions.height<=evidence.viewportHeight,`Colony immediate actions fit in the initial mobile screen (bottom ${evidence.actions.y+evidence.actions.height}px / ${evidence.viewportHeight}px)`);
    }
    if(evidence.width<=650)for(const key of ['resourceColumns','pressureColumns','tissueColumns'])assert.equal(evidence[key],evidence.width<360||evidence.largeText?1:2,key);
  } else {
    assert.equal(evidence.quoteRows.length,5,'All five meaningful feeding choices remain');
    for(const row of evidence.quoteRows){assert.equal(row.visible,true);assert.equal(row.metrics,3);if(evidence.width<=650)assert.equal(row.columns,evidence.width<360||evidence.largeText?1:2);}
    assert.ok(evidence.firstOrgan.y<evidence.decisions.y,'Organs precede feeding comparisons');
    if(evidence.width<=650)assert.ok(evidence.anatomyStage.height<=141,'Compact 140px anatomy preview');
    if(evidence.width<=760){assert.equal(evidence.shortcutsVisible,false,'No duplicate mobile inspection menu');assert.ok(evidence.inspectionDestinations.every(Boolean),'Inspection destinations retained');}
    // Public keyboard navigation into the actual section, not simulated commands.
    const link=page.locator('.early-film-links [data-scroll-target="opening-organ-choices"]');
    await link.focus();await page.keyboard.press('Enter');
    evidence.keyboardTarget=await page.evaluate(()=>document.activeElement?.id);
    assert.equal(evidence.keyboardTarget,'opening-organ-choices','Keyboard jump focuses organ choices');
  }
  return evidence;
}
