import {formatMass} from './physical-scale.js';
import {formatNativeDuration} from './planetary-operation-status.js';
import {planetaryOrganWork} from './planetary-regional-work.js';
const rows=x=>Array.isArray(x)?x:[],n=x=>Number.isFinite(x)?Math.max(0,x):0;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>n(x).toLocaleString('en-US',{maximumFractionDigits:1}),mass=x=>formatMass(n(x));
export function planetaryWorkAction(a){
 if(!a)return '<small>No control is reported for this work.</small>';
 if(a.unavailable)return `<small class="blocked-reason">${esc(a.unavailable)}</small>`;
 if(a.siteId)return `<button type="button" class="small-button secondary" data-tab="${esc(a.tab||'body')}" data-inspect-site="${esc(a.siteId)}">${esc(a.label)}</button>`;
 if(a.formId)return `<button type="button" class="small-button secondary" data-invasion-prepare="${esc(a.formId)}" data-invasion-theater-id="${esc(a.theaterId)}" data-invasion-values="${esc(JSON.stringify(a.values||{}))}">${esc(a.label)}</button>`;
 if(!a.section)return '<small>No exact control is reported for this work.</small>';
 return `<button type="button" class="small-button secondary" ${a.theaterId?`data-invasion-open="${esc(a.theaterId)}"`:'data-tab="operations"'} data-section="${esc(a.section)}" data-work-disclosures="${esc(JSON.stringify(a.disclosures||[]))}">${esc(a.label||'Inspect this work')}</button>`;
}
export function planetaryWorkProgress(row,{details=true}={}){
 const c=row.construction,s=row.supply,work=c?.remainingKg===null?'Work amount not reported':c?`${Number.isFinite(c.doneKg)?num(c.doneKg)+' done · ':''}${num(c.remainingKg)} shared work-kg remaining`:null;
 const age=row.mature?'Mature':c?.biologicalSeconds===0?'Minimum age reached':Number.isFinite(c?.biologicalSeconds)?`${formatNativeDuration(c.biologicalSeconds)} minimum growth time left`:'Age not reported';
 const compact=c?`<dl class="operations-development"><div><dt>Construction</dt><dd>${esc(work)}</dd>${c.requiredKg>0?`<progress value="${n(c.doneKg)}" max="${c.requiredKg}" aria-label="Construction completed"></progress>`:''}</div><div><dt>Biological maturity</dt><dd>${esc(age)}</dd></div>${row.operatingFactor!==undefined&&row.operatingFactor!==null?`<div><dt>Operating supply</dt><dd>${num(row.operatingFactor*100)}% working capacity</dd></div>`:''}</dl>`:'';
 const supply=s?`<p>${Number.isFinite(s.fuelKg)?`${esc(mass(s.fuelKg))} fuel here. `:''}${Number.isFinite(s.remainingWorkFuelKg)?`${esc(mass(s.remainingWorkFuelKg))} further construction fuel. `:''}${Number.isFinite(s.maintenanceKgPerSecond)?`${esc(mass(s.maintenanceKgPerSecond))}/s current maintenance. `:''}${esc(s.scope||'')}</p>`:'';
 const queue=rows(row.queue).length?`<p><strong>Sharing construction:</strong> ${rows(row.queue).map(esc).join('; ')}. Feeding, field growth and loading also draw on this body.</p>`:'';
 const repair=row.repairKg>0?`<p>New repair: ${esc(mass(row.repairKg))}. ${Number.isFinite(row.repairWorkKg)?num(row.repairWorkKg)+' work-kg completed. ':''}${Number.isFinite(row.repairBiologicalFactor)?num(row.repairBiologicalFactor*100)+'% of biological growth. ':''}Older surviving tissue keeps its maturity.</p>`:'';
 const scaffold=row.scaffoldDamagedKg>0?`<p>${esc(mass(row.scaffoldDamagedKg))} fractured crust still needs reconstruction. Its mineral mass remains in place.</p>`:'';
 const explanation=supply+queue+repair+scaffold;
 return compact+(explanation?(details?`<details data-key="work-details-${esc(row.id)}"><summary>Fuel, shared work and repair</summary>${explanation}</details>`:explanation):'');
}
export function planetaryWorkCard(row,{id=null}={}){
 return `<article class="regional-work-card is-${esc(row.priority)}" ${id?`id="${esc(id)}"`:''} data-work-owner="${esc(row.id)}"><header><strong>${esc(row.title)}</strong><span class="work-state">${esc(row.status)}</span></header><p>${esc(row.detail)}</p>${row.reason?`<p class="work-diagnosis">${esc(row.reason)}</p>`:''}${planetaryWorkProgress(row)}<div class="screen-work-links">${planetaryWorkAction(row.target)}${row.inspect&&JSON.stringify(row.inspect)!==JSON.stringify(row.target)?planetaryWorkAction(row.inspect):''}</div></article>`;
}
export function planetaryOrganWorkCard(component,stage,awakeningView,{regionWork=[]}={}){
 const id=`organ:${stage.id}:${component.theaterId}`,row=rows(regionWork).find(r=>r.id===id)||planetaryOrganWork(component,stage,awakeningView);
 return planetaryWorkCard(row,{id:`awakening-component-${stage.id}-${component.theaterId}`});
}
/** data-key destinations retain native disclosures. No command, field reset,
 * history mutation or time change occurs when this resolver is used. */
export function revealRegionalWorkTarget(root,key){
 const target=root.getElementById?.(key)||[...root.querySelectorAll('[data-key],[data-invasion-form-id]')].find(el=>el.dataset.key===key||el.dataset.invasionFormId===key);
 if(!target)return null;
 for(let p=target;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 target.scrollIntoView?.({behavior:'instant',block:'start'});target.tabIndex=-1;target.focus?.({preventScroll:true});return target;
}
export function regionalWorkDisclosures(theaterId,section,extra=[]){
 const result=new Set(rows(extra));
 if(section?.startsWith('invasion-artery-')||section?.startsWith('frontier-'))result.add('manual-front-'+theaterId);
 if(/^invasion-(operation|shipment|body-status|feeding-order|development|reclamation)-/.test(section||''))result.add('invasion-theater-account');
 if(section==='invasion-command-route')result.add('selected-front-reference');
 if(section?.startsWith('awakening-component-')){const kind=section.slice('awakening-component-'.length).split('-')[0];result.add('awakening-stage-'+kind);}
 if(section?.startsWith('planetary-substrate-'))result.add('invasion-substrate-'+theaterId);
 return [...result];
}
