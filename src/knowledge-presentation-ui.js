import {environmentStage} from './environment-stages.js';
import {environmentStagePanel} from './environment-stages-ui.js';
import {ENVIRONMENT_ART_MANIFEST} from './environment-art-manifest.js';
import {gameArtworkFor} from './game-art-ui.js';
import {ORGANS,CREATURES} from './content.js';
import {EARTH_POLITIES} from './earth-setting.js';
/** This boundary reads received projections only. Native state is still used by
 * command dispatch; it must never be used to fill gaps in a dated report. */
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const knownNumber=v=>Number.isFinite(v)?v.toLocaleString('en-US',{maximumFractionDigits:2}):'Not received';
export const presentationSites=(s,v)=>v?.presentation?v.presentation.mapSites||[]:s.sites;
export const presentationLogs=(s,v)=>v?.presentation?v.presentation.logs||[]:s.log;
export const presentationProjects=(s,v)=>v?.presentation?v.presentation.work??v.presentation.projects??[]:s.projects;
export const currentPlace=v=>!v?.presentation||v.presentation.selectedDetail==='current';
export function informationLabel(info){
 if(!info)return 'No received report';
 const dated=Number.isFinite(info.observedAt)?`Observed ${knownNumber(info.observedAt)}s · received ${knownNumber(info.receivedAt)}s${Number.isFinite(info.age)?` · ${knownNumber(info.age)}s old`:''}`:'No dated observation received';
 return `${info.label||info.status||'Report'} · ${dated}`;
}
const personName=(id,v)=>id==='player'?'You':v?.presentation?.actors?.find(a=>a.id===id)?.name||EARTH_POLITIES[id]?.name||({mother:'Mother',sibling:'Bracken'})[id]||'Another owner';
const organName=id=>ORGANS.find(o=>o.id===id)?.name||'Unidentified tissue';
const forceName=id=>CREATURES.find(o=>o.id===id)?.name||'Observed formation';
const metric=(label,value)=>`<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`;
export function knownNetworkNotice(view){return view?.presentation?.partial?'<p class="knowledge-network-notice" role="status">Some bodies are out of touch. Totals include only those you can currently reach.</p>':'';}
export function knowledgeReportPanel(s,view){
 const p=view?.presentation,t=p?.selectedSite;if(!p)return '';
 const ownMemory=view.mindContinuity?.bodies?.some(b=>b.siteId===s.selectedSite);
 if(!t)return '<section class="panel knowledge-panel"><h2>No recent report</h2><p>You know this place, but have no recent word of its condition.</p></section>';
 const info=t.information||{},known=p.selectedDetail!=='unknown';
 return `<section class="panel knowledge-panel" aria-label="Received place report" data-knowledge-status="${e(p.selectedDetail)}"><h2>${e(t.name||'Unexplored place')}</h2><p class="knowledge-dateline">${e(informationLabel(info))}</p><p>${ownMemory&&p.selectedDetail!=='current'?'You last heard from this body in the report above. Reconnect to send orders and hear what happened there.':p.selectedDetail==='current'?'You can feel and direct this body now.':'This is the latest account you have of this place.'}</p>${known?environmentStagePanel(environmentStage({site:t,paused:true}),{assets:ENVIRONMENT_ART_MANIFEST,intactMarkup:gameArtworkFor('environment',{site:t})}):''}${known?`<dl class="living-earth-metrics">${metric('Reported owner',t.owner?personName(t.owner,view):'Not received')}${metric('Population',knownNumber(t.population))}${metric('Industry',knownNumber(t.industry))}${metric('Reported body reserve',Number.isFinite(t.biomass)?`${knownNumber(t.biomass)} kg`:'Not received')}${metric('Ground food (unabsorbed)',Number.isFinite(t.feedstock)?`${knownNumber(t.feedstock)} kg`:'Not received')}${metric('Tissue health',Number.isFinite(t.health)?`${knownNumber(t.health*100)}%`:'Not received')}${metric('Installed anatomy',t.organs&&typeof t.organs==='object'?Object.entries(t.organs).filter(([,n])=>n>0).map(([id,n])=>`${organName(id)}: ${knownNumber(n)}`).join(', ')||'None recorded':'Not received')}</dl>`:'<p>You have not explored this place yet.</p>'}${(t.forces||[]).length?`<details><summary>Forces in this dated observation</summary>${t.forces.map(f=>`<p>${e(personName(f.actorId,view))} · ${e(forceName(f.formId))} · ${knownNumber(f.count)} recorded. Intent and destination are not disclosed.</p>`).join('')}</details>`:''}<details><summary>About this report</summary><p>Conditions may have changed since it was sent. Missing figures are unknown, not zero. A public sighting does not reveal private stores, plans or anatomy.</p></details></section>`;
}
export function knowledgeActorsPanel(view){
 const actors=view?.presentation?.actors||[];
 return `<section class="panel knowledge-panel"><h2>Word from other minds</h2><p>These are the people and places you have heard from.</p>${actors.filter(a=>a.sites?.length).map(a=>`<details><summary>${e(a.name||personName(a.id,view))} · ${a.sites.length} reported places</summary>${a.sites.map(t=>`<p>${e(t.name)} · ${e(informationLabel(t.information))}</p>`).join('')}<details><summary>What is known</summary><p>These reports describe what was seen or shared. Private stores and plans remain unknown.</p></details></details>`).join('')||'<p>No local account of another owner has been received.</p>'}</section>`;
}
export function knowledgeForcesPanel(view){
 const forces=view?.presentation?.forces||[];
 const place=id=>view.presentation?.mapSites?.find(t=>t.id===id)?.name||'an unreported place';
 return `<section class="panel knowledge-panel"><h2>Observed formations and your journeys</h2>${forces.map(f=>{const travel=f.actorId==='player'&&f.location?.kind==='travel';return `<article><h3>${e(f.name||forceName(f.formId))}</h3><p>${e(personName(f.actorId,view))} · ${knownNumber(f.count)} ${travel?`travelling from ${e(place(f.location.from))} to ${e(place(f.location.to))}`:`at ${e(f.siteName||place(f.siteId||f.location?.siteId))}`}</p>${travel?`<p>${knownNumber(Math.max(0,f.location.duration-f.location.progress))} travel seconds remaining at full supply. Low carried food slows the journey; the destination has not yet reported an arrival.</p><button class="small-button secondary" data-tab="operations">Review your travelling formations</button>`:''}<p class="knowledge-dateline">${e(informationLabel(f.information))}</p></article>`;}).join('')||'<p>No formation report has been received.</p>'}</section>`;
}
const workWaitRef=w=>w?.ref||(w?.id?(String(w.id).includes(':')?w.id:w.kind?`${w.kind}:${w.id}`:null):null);
export function presentationWaitTargets(s,view){
 if(!view?.presentation)return null;
 return presentationProjects(s,view).filter(j=>j.wait&&j.information?.current!==false&&!j.wait.reason&&!j.wait.disabledReason).map(j=>({ref:workWaitRef(j.wait),name:j.name||'Known paid work'})).filter(j=>j.ref&&!j.ref.includes('undefined'));
}
export function knowledgeWorkPanel(s,view){
 const rows=presentationProjects(s,view);
 const current=j=>j.information?.current!==false;
 const control=(j,c,label)=>c?.action?`<button class="small-button secondary" data-action="${e(c.action)}" data-life-payload="${e(JSON.stringify(c.payload))}"${!current(j)||c.reason||c.disabledReason?` disabled title="${e(c.reason||c.disabledReason||'Reconnect to change this work.')}"`:''}>${e(label)}</button>`:'';
 return `<section id="known-work" class="panel knowledge-panel"><h2>Construction and local commitments</h2>${rows.map(j=>{const wait=j.wait,ref=workWaitRef(wait);return `<article data-key="known-work-${e(j.ref||j.id)}"><h3>${e(j.name||'Recorded work')}</h3><p>${current(j)&&Number.isFinite(j.progress)&&Number.isFinite(j.duration)?(j.progressParts||[j]).map(part=>`${knownNumber(part.progress)} / ${knownNumber(part.duration)} ${e(part.unit||part.progressUnit||'progress')}`).join(' · '):'Progress not received'}${current(j)&&j.status?` · ${e(j.status)}`:''}</p>${Number.isFinite(j.cost)?`<p>${knownNumber(j.cost)} kg committed when this work began.</p>`:''}${j.reason?`<p>${e(j.reason)}</p>`:''}${!current(j)?'<p>No recent report. Reconnect to change this work.</p>':''}${control(j,j.cancel,'Cancel this work')}${control(j,j.abandon,'Abandon this commitment')}${(j.controls||[]).map(c=>control(j,c,c.label||'Review this work')).join('')}${ref?`<button class="small-button secondary" data-action="wait-project" data-life-payload="${e(JSON.stringify({id:ref}))}"${!current(j)||wait.reason||wait.disabledReason?` disabled title="${e(wait.reason||wait.disabledReason||'Reconnect before waiting for this work.')}"`:''}>Wait for this work</button>`:''}</article>`;}).join('')||'<p>No local work appears in this report. Check Transport for journeys and repeat deliveries.</p><button class="small-button secondary" data-tab="horizons" data-section="marine-transport">Review passages in Transport</button>'}</section>`;
}
/** Compatibility input only for progressive navigation. Missing anatomy stays
 * absent from capability counting; report renderers still label it unreceived. */
export function knownPlanningState(s,v){
 const p=v?.presentation;if(!p)return s;
 return {...s,biomass:p.known?.biomass??0,organs:typeof p.known?.organs==='object'?p.known.organs:{},sites:(p.mapSites||[]).map(t=>({...t,organs:t.information?.status==='direct'&&t.information.current?t.organs||{}:{},structures:t.information?.status==='direct'&&t.information.current?t.structures||[]:[]})),projects:p.projects||[],log:p.logs||[]};
}
