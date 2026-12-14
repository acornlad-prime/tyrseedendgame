import {hungerDomainsPanel} from './hunger-domains-ui.js';
// Reached choices survive the information boundary; private current inventories
// and independent minds' work progress are not substitutes for received reports.
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>Number.isFinite(v)?v.toLocaleString('en-US',{maximumFractionDigits:1}):'Unknown';
const button=(label,action,payload,reason='')=>`<button class="small-button" data-action="${e(action)}" data-life-payload="${e(JSON.stringify(payload))}"${reason?` disabled title="${e(reason)}"`:''}>${e(label)}</button>${reason?`<p class="blocked-reason">${e(reason)}</p>`:''}`;
export function knowledgeAmbitionsPanel(s,view){
 const v=view.hungerAmbitions;if(!v?.available)return '';
 const lives=(v.lives||[]).filter(r=>r.choices?.length||r.history?.length);
 const payoff=v.payoff;
 return `<section class="panel knowledge-panel"><h2>Their own futures</h2><p>Shared requests and remembered conversations.</p>${lives.map(r=>`<details><summary>${e(r.name)} · ${e(r.orientationName)}</summary><p>${e(r.boundary)}</p>${r.choices.map(c=>`<p>${e(c.consequence)}</p>${button(c.label,'life-world-ambition-respond',{actorId:r.actorId,phase:r.phase,id:c.id},c.disabledReason)}`).join('')}<details><summary>Recorded conversations</summary>${r.history.map(h=>`<p>${e(h.text)}</p>`).join('')}</details></details>`).join('')}${payoff?`<details><summary>${e(payoff.name)} · a continuing promise</summary>${payoff.history.map(text=>`<p>${e(text)}</p>`).join('')}${payoff.status==='offered'?payoff.choices.map(c=>`<p>${e(c.detail)}</p><p>${n(c.cost)} kg from ${e(c.sourceName)}</p>${button(c.label,'life-world-ambition-payoff',{actorId:payoff.actorId,id:c.id,maxCost:c.cost},c.reason)}`).join(''):payoff.choice==='delay'?button('Release the wait; keep the unmet promise recorded','life-world-ambition-payoff',{actorId:payoff.actorId,id:'resume'}):''}</details>`:''}${(v.conflicts||[]).filter(c=>c.active&&!c.resolution).map(c=>`<details><summary>${e(c.name)}</summary><p>${e(c.body)}</p>${(c.choices||[]).map(o=>button(o.label,'life-world-ambition-delay',{id:c.id,actorId:o.actorId},o.disabledReason)).join('')}</details>`).join('')}</section>`;
}
export function knowledgeDomainsPanel(s,view){
 const v=view.hungerDomains;if(!v?.visible)return '';
 const direct=new Set((view.presentation?.mapSites||[]).filter(t=>t.information?.current&&t.information.status==='direct').map(t=>t.id));
 const jobs=(v.jobs||[]).filter(j=>direct.has(j.siteId));
 // Native command quotes and own field receipts stay available through the
 // information boundary. Independent inventories remain withheld by the shared renderer.
 const ids=new Set(jobs.map(j=>j.id));
 return hungerDomainsPanel(s,{...view,hungerDomains:{...v,jobs,transports:(v.transports||[]).filter(r=>ids.has(r.jobId)||direct.has(r.siteId)),domains:(v.domains||[]).map(d=>({...d,offers:(d.offers||[]).filter(o=>direct.has(o.siteId))}))}},{knowledgeLimited:true});
}
export function localContinuingLifeView(s,view){
 const selected=s.selectedSite,local=x=>x.siteId===selected,copy=(key,fields)=>view[key]?{...view[key],...Object.fromEntries(fields.filter(f=>Array.isArray(view[key][f])).map(f=>[f,view[key][f].filter(local)]))}:view[key];
 return {...view,hungerMinds:copy('hungerMinds',['people','offers','jobs']),hungerIncorporation:copy('hungerIncorporation',['jobs','batches','decisions'])};
}
