import {lazyDetails} from './lazy-details-ui.js';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const payload=p=>escape(JSON.stringify(p));
const button=(label,action,p={},disabled=false)=>`<button type="button" class="small-button secondary" data-action="${action}" data-life-payload="${payload(p)}"${disabled?' disabled':''}>${escape(label)}</button>`;
const input=(o,name,label,type='number',extra='')=>`<label for="${o.id}-${name}">${escape(label)}<input id="${o.id}-${name}" name="${name}" type="${type}" value="${escape(Array.isArray(o[name])?o[name].join(', '):o[name])}" ${extra}></label>`;
function select(o,name,label,rows,blank=false){return `<label for="${o.id}-${name}">${escape(label)}<select id="${o.id}-${name}" name="${name}">${blank?`<option value=""${!o[name]?' selected':''}>Choose explicitly</option>`:''}${rows.map(x=>`<option value="${escape(x.id)}"${x.id===o[name]?' selected':''}>${escape(x.name)}</option>`).join('')}</select></label>`;}
function orderCard(o,r,expanded){
  const moving=['transport','evacuation'].includes(o.kind);
  return lazyDetails(o.id,`${escape(o.name)} · ${escape(o.status)}`,()=>`<p>${escape(o.description)}</p><p class="blocked-reason">${escape(o.preview||o.reason)}</p>
    <form data-life-form="life-rhythm-configure" class="life-rhythm-form"><input type="hidden" name="id" value="${escape(o.id)}">
    ${select(o,'siteId','Which body',r.sites)}
    ${select(o,'reserve','Biomass to keep here',r.reserves.map(n=>({id:n,name:String(n)})))}
    ${input(o,'maxRuns','Maximum actions','number','min="1" max="1000" step="1" required')}
    ${input(o,'budget','Total spending limit (biomass)','number','min="0" max="1000000000" step="1" required')}
    ${o.kind==='reconstruction'?select(o,'partnerId','Exact civic reconstruction partner',r.partners,true):''}
    ${moving?`${select(o,'targetId','Named destination',r.sites,true)}${select(o,'vesselId',o.kind==='evacuation'?'Vessel for civilian evacuation (optional)':'Named supply vessel',r.vessels,true)}${input(o,'vesselReserve','Protected biomass aboard','number','min="0" max="1000000000" step="1" required')}`:''}
    ${o.kind==='transport'?input(o,'amount','Biomass delivered per round trip','number','min="1" max="1000000000" step="1" required'):''}
    ${o.kind==='evacuation'?`${input(o,'threshold','Evacuate at or below body health (0–1)','number','min="0" max="1" step="0.05" required')}${input(o,'groupIds','Mobile group IDs, separated by commas','text')}${input(o,'cohortIds','Exact embarked passenger IDs, separated by commas','text')}<p class="life-rhythm-help">Choose either mobile groups or an exact full passenger manifest. Civilian embarkation happens manually in Operations, using its normal consent checks. This order may then pay for passage and the 150-biomass lawful settlement. It does not abandon the source or choose a civic charter.</p><p class="life-rhythm-help">${escape(r.groups.map(x=>x.name).join('; ')||'No mobile groups.')}</p><p class="life-rhythm-help">${escape(r.cohorts.map(x=>x.name).join('; ')||'No recorded passenger cohorts.')}</p>`:''}
    <button type="submit" class="small-button">Save this order</button></form>
    <p>${o.runs} / ${o.maxRuns} runs · ${o.spent.toFixed(1)} / ${o.budget} gross biomass debited · ${escape(o.phase)}. Continuing upkeep remains real and is outside the command budget.</p>
    <div class="life-rhythm-actions">${button(o.enabled?'Disable':'Enable','life-rhythm-toggle',{id:o.id})}${button('Earlier','life-rhythm-move',{id:o.id,direction:'up'},o.first)}${button('Later','life-rhythm-move',{id:o.id,direction:'down'},o.last)}${button('Reset allowance / route','life-rhythm-reset',{id:o.id},o.enabled)}</div>`,{expanded,className:'life-rhythm-order'});
}
export function lifeRhythmCodaPanel(s,view){
  const c=(view?.lifeRhythm||view)?.coda;if(!c)return '';
  return `<section class="life-rhythm-coda"><h3>${escape(c.title)}</h3>${c.body.split('\n\n').map(p=>`<p>${escape(p)}</p>`).join('')}${c.choice?`<p>${escape(c.response)}</p>`:`<div class="life-rhythm-actions">${c.choices.map(x=>button(x.label,'life-rhythm-coda',{id:x.id})).join('')}</div>`}</section>`;
}
export function lifeRhythmPanel(s,view){
  const r=view.lifeRhythm||view;if(!r?.orders)return '';
  const list=(title,rows)=>!rows.length?'':`<section class="life-rhythm-list"><h3>${escape(title)} · ${rows.length}</h3>${rows.length?`<ul>${rows.map(x=>`<li><strong>${escape(x.title)}</strong><p>${escape(x.detail)}</p>${x.waitRef?button('Wait for this work','wait-project',{id:x.waitRef}):''}</li>`).join('')}</ul>`:'<p class="empty-state">Nothing recorded here right now.</p>'}</section>`;
  const transition=r.transition?`<section class="life-rhythm-transition" data-key="life-rhythm-act-${r.transition.act}" aria-label="Act transition"><span class="eyebrow">Act ${r.transition.act}</span><h3>${escape(r.transition.title)}</h3><p>${escape(r.transition.body)}</p>${button('Continue this life','life-rhythm-transition-dismiss')}</section>`:'';
  const coda=lifeRhythmCodaPanel(s,r);
  return `<section class="panel life-rhythm-panel" id="life-rhythm-panel" data-key="life-rhythm-panel"><span class="eyebrow">The work that continues</span><h2>A life in motion</h2>${transition}${coda}<div class="life-rhythm-overview">${list('Active commitments',r.commitments)}${list('Opportunities',r.opportunities)}${list('Unresolved situations',r.situations)}</div>${r.orders.length?lazyDetails('life-rhythm-orders',`${r.orders.length} available standing order${r.orders.length===1?'':'s'}`,()=>`<p>These orders start off. Choose a location, spending limit and action limit before turning one on. Each order checks every ${r.interval} game seconds and can take one allowed action at a time. Turn it off to stop new actions. Work already paid for keeps going.</p><p>The biomass you protect is a limit for this order; you can still spend it yourself. Reset gives the order a fresh allowance. It does not refund earlier spending.</p>${r.orders.map(o=>orderCard(o,r,view.uiDisclosures)).join('')}`,{expanded:view.uiDisclosures,className:'life-rhythm-orders'}):''}${lazyDetails('life-rhythm-history',`Recent order history · ${r.history.length}`,()=>`<ol>${r.history.slice().reverse().map(h=>`<li><time>${Math.floor(h.time)}s</time> ${escape(h.orderId?.replace('life-rhythm-','')||h.kind)}: ${escape(h.detail)}</li>`).join('')}</ol>`,{expanded:view.uiDisclosures,className:'life-rhythm-history'})}</section>`;
}
