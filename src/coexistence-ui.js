/** Render only the received v0.28 projections. This module never reads owner
 * state, quotes work, or sends a command while inspecting a place. */
import {compactSections} from './compact-navigation-ui.js';
import {pressureEscape as e, pressureRows as rows, pressureNumber as n, pressureTime as time, pressureParagraphs as paragraphs, pressureAmount as amount, pressureReason, pressureCost} from './earth-pressure-ui.js';

const domains = {
  cities: {key:'coexistenceCities',title:'Living with this city',tab:'map',section:'territory-coexistence-cities'},
  body: {key:'coexistenceBody',title:'Local form & recovery',tab:'body',section:'body-coexistence'},
  occupation: {key:'coexistenceOccupation',title:'Keeping a place under control',tab:'operations',section:'operations-coexistence'},
  lives: {key:'coexistenceLives',title:'People you know here',tab:'life',section:'life-coexistence-lives'},
};
const projection = (view, domain) => view?.[domains[domain].key]?.visible === true ? view[domains[domain].key] : null;
const siteId = row => row?.siteId || row?.id;
const local = (s, p) => rows(p?.sites).find(row => siteId(row) === s.selectedSite);
const text = value => typeof value === 'string' ? value : '';
const durationText = seconds => seconds < 60 ? `${amount(seconds)} seconds` : `${Math.floor(seconds/60)} min${seconds%60?` ${amount(seconds%60)} seconds`:''}`;
const active = row => !['completed','cancelled','fulfilled','withdrawn','closed','ended','failed'].includes(row.status);

/** Reuse the shared confirmation handler; a confirmation is never pre-granted
 * by a rendered payload. Native action handlers still revalidate every click. */
export function coexistenceAction(row) {
  if (!row) return '';
  const payload = row.payload && typeof row.payload === 'object' && !Array.isArray(row.payload) ? {...row.payload} : null;
  const requiresConfirmation = !!row.requiresConfirmation || payload?.confirm === true;
  if (payload) delete payload.confirm;
  const checked={...row,payload,requiresConfirmation,ok:row.ok===true},reason=pressureReason(checked),cost=pressureCost(checked);
  const confirmation=typeof row.confirmation==='string'&&row.confirmation.trim()?row.confirmation:'';
  return `<div class="earth-pressure-action"><button type="button" class="small-button secondary" data-action="${e(row.action)}" data-life-payload="${e(JSON.stringify(payload||{}))}"${confirmation?` data-pressure-confirm="${e(confirmation)}"`:''}${reason?` disabled aria-disabled="true" title="${e(reason)}"`:''}>${e(row.label||'Review this choice')}</button>${cost?`<p class="earth-pressure-cost">Cost: ${e(cost)}</p>`:''}${row.civicCost>0?`<p class="earth-pressure-cost">Civic funding: ${amount(row.civicCost)} kg.</p>`:''}${row.partnerCost>0?`<p class="earth-pressure-cost">Partner funding: ${amount(row.partnerCost)} kg.</p>`:''}${row.committed>0?`<p class="earth-pressure-cost">Supplies committed: ${amount(row.committed)} kg.</p>`:''}${row.upkeep>0?`<p class="earth-pressure-cost">Ongoing cost: ${amount(row.upkeep)} kg per second.</p>`:''}${row.duration>0?`<p>Required work: ${durationText(row.duration)}.</p>`:''}${reason?`<p class="blocked-reason">${e(reason)}</p>`:''}${confirmation?`<p class="earth-pressure-consequence">${e(confirmation)}</p>`:''}</div>`;
}

function actions(list, key) {
  const all = rows(list).filter(row => row && row.hidden !== true);
  if (!all.length) return '';
  const ordinary = all.filter(row => row.ok === true && !row.confirmation && !row.requiresConfirmation && !row.payload?.confirm);
  const primary = (ordinary.length ? ordinary : all).slice(0,2);
  const alternatives = all.filter(row => !primary.includes(row));
  return `<div class="coexistence-next" aria-label="Next choices here">${primary.map(coexistenceAction).join('')}</div>${alternatives.length?`<details class="coexistence-alternatives" data-key="${e(key)}-alternatives"><summary>Other local choices · ${alternatives.length}</summary><div class="coexistence-choice-list">${alternatives.map(coexistenceAction).join('')}</div></details>`:''}`;
}

function metrics(list) {
  const known = rows(list).filter(row => row && typeof row.label === 'string');
  return known.length ? `<dl class="coexistence-metrics">${known.map(row=>`<div><dt>${e(row.label)}</dt><dd>${e(Number.isFinite(row.value)?amount(row.value):text(row.value)||'Not received')}</dd></div>`).join('')}</dl>` : '';
}
function jobs(list) {
  const work = rows(list).filter(active);
  return work.length ? `<div class="coexistence-work" aria-label="Work still underway">${work.map(row=>`<article data-key="coexistence-work-${e(row.id||row.name)}"><h4>${e(row.name||row.title||'Local work')}</h4><p>${e(row.status||'Underway')}${row.reason?`: ${e(row.reason)}`:''}</p>${Number.isFinite(row.progress)&&Number.isFinite(row.duration)&&row.duration>0?`<p>${n(Math.min(100,Math.max(0,row.progress/row.duration*100)))}% complete · ${time(row.duration)} of work required.</p>`:''}</article>`).join('')}</div>` : '';
}
function datedRecords(list) {
  return rows(list).slice(-12).reverse().map(row=>`<article class="coexistence-record" data-key="coexistence-record-${e(row.id||row.at||row.time)}"><p class="knowledge-dateline">${time(row.at??row.time)}${row.siteName?` · ${e(row.siteName)}`:''}${row.status?` · ${e(row.status)}`:''}</p>${row.title?`<h4>${e(row.title)}</h4>`:''}${paragraphs(row.text||row.summary||row.outcome||row.description||row.label||'A local change was recorded.')}${row.choice?`<p>${e(row.choice)}</p>`:''}</article>`).join('');
}
function history(list, key, title='Earlier changes here') {
  return rows(list).length ? `<details class="coexistence-history" data-key="${e(key)}-history"><summary>${e(title)} · ${list.length} recorded</summary><p>Showing the latest ${Math.min(12,list.length)} dated records.</p>${datedRecords(list)}</details>` : '';
}
function placeLinks(s, p, domain) {
  const target=domains[domain],other=rows(p?.sites).filter(row=>siteId(row)&&siteId(row)!==s.selectedSite&&row.siteName);
  if (!other.length) return '';
  const waiting=row=>domain==='lives'&&row.current===true?rows(row.scenes).filter(scene=>scene.ready===true).length:0;
  const total=other.reduce((sum,row)=>sum+waiting(row),0);
  return `<details class="coexistence-elsewhere" data-key="${target.section}-elsewhere"${total?' open':''}><summary>Other known places · ${other.length}${total?` · ${total} conversations waiting`:''}</summary><div class="coexistence-place-links">${other.map(row=>`<button type="button" class="small-button secondary" data-tab="${target.tab}" data-section="${target.section}" data-inspect-site="${e(siteId(row))}">${e(row.siteName)}${waiting(row)?` · ${waiting(row)} waiting`:''}</button>`).join('')}</div></details>`;
}
function narrative(row, key) {
  const entries=[...rows(row.narrative),...rows(row.descriptions).map(value=>typeof value==='string'?{text:value}:value),...(row.scene?[row.scene]:[])].filter(value=>value&&(value.text||value.body||value.description));
  return entries.length ? `<details class="coexistence-observations" data-key="${e(key)}-observations"><summary>What life here is like</summary>${entries.map(value=>`<article>${value.title?`<h4>${e(value.title)}</h4>`:''}${paragraphs(value.text||value.body||value.description)}</article>`).join('')}</details>` : '';
}
function promises(list, key) {
  return rows(list).map(row=>`<article class="coexistence-promise" data-key="${e(key)}-promise-${e(row.id)}"><h4>${e(row.name||row.label||'A continuing promise')}</h4><p>${e(row.status||'Status not received')}${row.reason?`: ${e(row.reason)}`:''}</p>${paragraphs(row.description)}${actions(row.actions,`${key}-promise-${row.id}`)}</article>`).join('');
}
function localLedger(row, key) {
  const content=metrics(row.metrics)+promises(row.promises,key)+(row.independence?`<article><h4>${e(row.independence.name||'Independent provision')}</h4><p>${e(row.independence.status||'Status not received')}</p>${paragraphs(row.independence.description)}</article>`:'');
  return content ? `<details class="coexistence-ledger" data-key="${e(key)}-ledger"><summary>Local account & commitments</summary>${content}</details>` : '';
}

/** Ordinary controls stay local; other places receive navigation links only. */
export function coexistencePanel(s, view, domain) {
  const config=domains[domain];if(!config)return '';
  const p=projection(view,domain);if(!p)return '';
  const row=local(s,p),elsewhere=placeLinks(s,p,domain);if(!row&&!elsewhere)return '';
  const key=`${config.section}-${s.selectedSite}`;
  const localHistory=rows(row?.history).length?row.history:rows(p.history).filter(item=>item.siteId===s.selectedSite);
  return `<section class="panel coexistence-panel" aria-label="${e(config.title)}">${row?`<div class="coexistence-heading"><h3>${e(row.siteName||'This known place')}</h3>${row.current!==true?'<span class="knowledge-dateline">Current report needed</span>':''}</div>${paragraphs(row.description)}${row.current===true?`${row.summary?`<p class="coexistence-summary">${e(row.summary)}</p>`:''}${jobs(row.jobs)}${actions(row.actions,key)}${narrative(row,key)}${localLedger(row,key)}${history(localHistory,key)}`:''}`:''}${elsewhere}</section>`;
}

function sceneMarkup(scene, key, open) {
  const choices=rows(scene.actions),ready=scene.ready===true;
  return `<details class="coexistence-scene" data-key="${e(key)}-scene-${e(scene.id)}"${open?' open':''}><summary>${e(scene.title||'A conversation here')}${ready?' · Waiting for your answer':''}</summary><div class="coexistence-scene-body">${scene.speaker?`<p class="eyebrow">${e(scene.speaker)}</p>`:''}${scene.identityStatus?`<p class="knowledge-dateline">${e(scene.identityStatus)}</p>`:''}${paragraphs(scene.body)}${scene.reason?`<p class="blocked-reason">${e(scene.reason)}</p>`:''}${choices.length?`<div class="coexistence-scene-choices">${choices.map(choice=>`<article>${choice.description?paragraphs(choice.description):''}${coexistenceAction(choice)}</article>`).join('')}</div>`:''}${scene.consequences?`<p class="coexistence-summary">${e(scene.consequences)}</p>`:''}${rows(scene.memories).length?`<details data-key="${e(key)}-scene-${e(scene.id)}-memories"><summary>What they remember</summary>${scene.memories.map(paragraphs).join('')}</details>`:''}</div></details>`;
}
export function coexistenceLivesPanel(s, view) {
  const p=projection(view,'lives');if(!p)return '';
  const row=local(s,p),elsewhere=placeLinks(s,p,'lives');if(!row&&!elsewhere)return '';
  const scenes=row?.current===true?rows(row.scenes):[],firstReady=scenes.find(scene=>scene.ready===true),key=`life-coexistence-lives-${s.selectedSite}`;
  return `<section class="panel coexistence-panel coexistence-lives" aria-label="People you know here">${row?`<h3>${e(row.siteName||'This known place')}</h3>${paragraphs(row.description)}${row.current!==true?'<p class="knowledge-dateline">A current report is needed before speaking here.</p>':`${scenes.length?`<p class="coexistence-summary">${scenes.filter(scene=>scene.ready===true).length} conversations waiting here.</p>`:''}${scenes.map(scene=>sceneMarkup(scene,key,scene===firstReady)).join('')}${actions(row.actions,key)}${history(rows(row.history).length?row.history:rows(p.history).filter(item=>item.siteId===s.selectedSite),key,'Earlier conversations')}`}`:''}${elsewhere}</section>`;
}
function commitmentsPanel(s, view) {
  const row=local(s,projection(view,'cities'));if(row?.current!==true||!rows(row.promises).length)return '';
  return `<section class="panel coexistence-panel" aria-label="Promises to this place"><h3>${e(row.siteName||'This known place')}</h3>${promises(row.promises,`life-coexistence-promises-${s.selectedSite}`)}<button type="button" class="small-button secondary" data-tab="map" data-section="territory-coexistence-cities" data-inspect-site="${e(s.selectedSite)}">Review the city's choices</button></section>`;
}
export function coexistenceNotice(s, view, domain) {
  const row=local(s,projection(view,domain));if(!row)return '';
  if(row.current!==true)return 'A current report is needed before making changes here.';
  const waiting=domain==='lives'?rows(row.scenes).filter(scene=>scene.ready===true).length:0;
  const work=rows(row.jobs).filter(active).map(job=>`${job.name||job.title||'Local work'}: ${job.reason||job.status||'Underway'}`);
  return [text(row.summary),waiting?`${waiting} conversations waiting for your answer.`:'',...work].filter(Boolean).join('\n');
}
export function coexistenceSections(s, view, area) {
  const selected=area==='body'?['body']:area==='map'?['cities']:area==='operations'?['occupation']:area==='life'?['lives']:[];
  const sections=selected.map(domain=>({id:domains[domain].section,title:domains[domain].title,open:local(s,projection(view,domain))?.current===true,notice:coexistenceNotice(s,view,domain),html:domain==='lives'?coexistenceLivesPanel(s,view):coexistencePanel(s,view,domain)}));
  if(area==='life'){
    const row=local(s,projection(view,'cities'));
    sections.push({id:'life-coexistence-promises',title:'Promises to this place',notice:row?.current===true?rows(row.promises).filter(active).map(p=>`${p.name||p.label||'Continuing promise'} · ${p.status||'Status not received'}`).join('\n'):'',html:commitmentsPanel(s,view)});
  }
  return compactSections(sections,`${area==='map'?'Territory':area==='body'?'Organism':area==='life'?'Life':'Operations'} local choices`);
}
export function coexistenceRecordSections(s, view) {
  return compactSections(Object.entries(domains).map(([domain,config])=>{
    const list=rows(projection(view,domain)?.history);
    return {id:`chronicle-coexistence-${domain}`,title:domain==='lives'?'People remembered':config.title,count:list.length,html:list.length?`<section class="panel coexistence-panel"><p>These are dated observations, not a current account of other places. Showing the latest ${Math.min(12,list.length)}.</p>${datedRecords(list)}</section>`:''};
  }),'Lasting local changes');
}
export function coexistenceNavigation(view) {
  const lives=projection(view,'lives'),cities=projection(view,'cities'),occupation=projection(view,'occupation');
  const waiting=rows(lives?.sites).filter(site=>site.current===true).reduce((sum,site)=>sum+rows(site.scenes).filter(scene=>scene.ready===true).length,0);
  return {life:!!(rows(lives?.sites).length||rows(cities?.sites).some(site=>site.current===true&&rows(site.promises).length)),operations:rows(occupation?.sites).some(site=>site.current===true),waiting};
}
