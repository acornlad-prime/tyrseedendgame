import {vesselDisplayName,vesselDisplayText} from './vessel-display-ui.js';
import {formatMass} from './physical-scale.js';
import {activityImportance} from './activity.js';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clock=t=>Number.isFinite(t)?`${Math.floor(t/3600)}h ${Math.floor(t%3600/60)}m ${Math.floor(t%60)}s`:'Time not recorded';
export const CHRONICLE_PAGE_SIZE=30;
/** Transit receipts are useful history, not new milestones on every repeated trip.
 * Restrict this override to native departure/ordinary-arrival wording. Loss,
 * hostile holding, warnings and other story outcomes keep their importance. */
export function chronicleImportance(entry){
 if(entry?.tone==='warning')return 'important';
 if(entry?.receipt)return 'routine';
 const text=String(entry?.text||'');
 const vessel='(?:ark|(?:Inhabited ark|Harvest carrier|Brood vessel)(?: (?:vessel-)?\\d+)?)';
 const departure=new RegExp(`^The ${vessel} departs (?:from .+ for|for) .+\\. [\\d,.]+ biomass is committed to the passage\\.$`);
 const arrival=new RegExp(`^The ${vessel} reaches .+\\. Arrival is a new responsibility, not an ending\\.$`);
 return departure.test(text)||arrival.test(text)?'routine':activityImportance(entry);
}

/** Render existing received transport ledger rows, never attribute an unnamed log to a vessel. */
export function chronicleFleetReceipts({fleetHistory=[],vessels=[],sites=[]}={}){
 const known=new Map(vessels.map(v=>[v.id,v])),places=new Map(sites.filter(s=>s.discovered!==false).map(s=>[s.id,s.name]));
 return fleetHistory.flatMap(h=>{
  const vessel=known.get(h.vesselId);if(!vessel||h.actorId!=='player')return [];
  const name=vesselDisplayName(vessel),place=places.get(h.targetId)||places.get(h.siteId)||'a place not in the received map',amount=formatMass(h.amount),labels={
   arrived:`${name} arrived at ${place}. Arrival does not itself unload cargo.`,
   unloaded:`${name} unloaded ${amount} of usable biomass reserve at ${place}. Later orders may have spent it.`,
   loaded:`${name} loaded ${amount} of usable biomass reserve at ${place}. The material is aboard, not still in shore stock.`,
   departed:`${name} departed for ${place}; ${amount} of biomass was spent on the passage.`,
   lost:`${name} was lost; the recorded material loss was ${amount}. See the received loss account for any recorded passenger consequences.`,
   'construction-cancelled':`${name} construction was cancelled; ${amount} was returned to its original port.`,
   'construction-lost':`${name} construction was lost at ${place}; ${amount} of paid anatomy was lost.`,
   retreated:`${name} began returning toward ${place}. ${amount} of unused passage fuel was recovered aboard; material stays aboard until a separate unload.`,
  };
  if(!labels[h.kind])return [];
  return [{id:'receipt-'+h.id,time:h.time,text:labels[h.kind],tone:['lost','construction-lost'].includes(h.kind)?'warning':'receipt',vesselId:h.vesselId,siteId:places.has(h.targetId)?h.targetId:h.siteId,receipt:true}];
 });
}

/** Only supplied received logs and known place names are searched. Never reconstruct history. */
export function chronicleResults(logs,selection={}, {sites=[],vessels=[],fleetHistory=[]}={}){
 const query=String(selection.query||'').trim().toLocaleLowerCase(),type=selection.type||'all',place=selection.place||'';
 const rows=[...logs,...chronicleFleetReceipts({sites,vessels,fleetHistory})].map((entry,index)=>({entry,index,importance:chronicleImportance(entry),places:sites.filter(s=>s.id===entry.siteId||(s.name&&String(entry.text||'').includes(s.name)))})).filter(r=>(type==='all'||type===r.importance||type===r.entry.tone)&&(!place||r.places.some(s=>s.id===place))&&(!query||`${r.entry.text||''} ${vesselDisplayText(r.entry.text,vessels)} ${r.entry.vesselId||''} ${r.places.map(s=>s.name).join(' ')}`.toLocaleLowerCase().includes(query))).sort((a,b)=>(b.entry.time||0)-(a.entry.time||0)||b.index-a.index);
 const pages=Math.max(1,Math.ceil(rows.length/CHRONICLE_PAGE_SIZE)),page=Math.max(0,Math.min(pages-1,Math.floor(Number(selection.page)||0)));
 return {rows:rows.slice(page*CHRONICLE_PAGE_SIZE,(page+1)*CHRONICLE_PAGE_SIZE),total:rows.length,pages,page};
}
export function chronicleWorkspacePanel(logs,selection={},context={}){
 const {sites=[],vessels=[]}=context,r=chronicleResults(logs,selection,context),option=(value,label,current)=>`<option value="${e(value)}"${value===current?' selected':''}>${e(label)}</option>`;
 return `<section class="panel chronicle-workspace" data-key="chronicle-workspace" aria-label="Search received history"><h2>Find a memory</h2><p>${logs.length} remembered events, plus transport receipts. Decisions still waiting for you remain in their action panels.</p><form data-chronicle-search><label>Search all retained events <input type="search" name="query" value="${e(selection.query||'')}" placeholder="Place, vessel or event words"></label><button class="small-button secondary" type="submit">Search</button></form><div class="chronicle-filters"><label>Event type <select data-chronicle-field="type">${[['all','All events'],['important','Important'],['routine','Routine activity'],['warning','Warnings'],['story','Story and milestones']].map(([v,l])=>option(v,l,selection.type||'all')).join('')}</select></label><label>Place named in record <select data-chronicle-field="place">${option('','All places',selection.place||'')}${sites.filter(s=>s.id===selection.place||logs.some(l=>l.siteId===s.id||s.name&&String(l.text||'').includes(s.name))).map(s=>option(s.id,s.name,selection.place)).join('')}</select></label><button type="button" class="small-button secondary" data-chronicle-reset>Clear filters</button></div><p role="status">${r.total} matching records · Page ${r.page+1} of ${r.pages} · newest first</p><nav class="chronicle-pages" aria-label="History pages"><button type="button" class="small-button secondary" data-chronicle-page="${r.page-1}" ${r.page===0?'disabled':''}>Newer</button><span>${r.page+1} / ${r.pages}</span><button type="button" class="small-button secondary" data-chronicle-page="${r.page+1}" ${r.page+1>=r.pages?'disabled':''}>Older</button></nav><ul class="log-list">${r.rows.map(({entry:l,index,importance,places})=>{
 const vessel=vessels.find(v=>v.id===l.vesselId||new RegExp(`\\b${String(v.id).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`).test(l.text||''));
 const unnamed=/\bthe ark\b/i.test(l.text||'')&&!vessel&&!l.vesselId;
 return `<li class="log-entry chronicle-record ${importance==='routine'?'is-routine':'is-important'}" data-key="chronicle-log-${e(l.id??index)}"><time>${clock(l.time)}</time><div><span class="eyebrow">${l.receipt?'Transport receipt':importance==='routine'?'Routine activity':'Important record'}${l.tone==='warning'?' · Historical warning':''}</span><p>${e(vesselDisplayText(l.text,vessels))}</p>${vessel?`<p>Vessel: ${e(vesselDisplayName(vessel))}</p>${vessel.controllerId==='player'?`<button type="button" class="small-button secondary" data-chronicle-vessel="${e(vessel.id)}">Inspect ${e(vesselDisplayName(vessel))} in Transport</button>`:''}`:l.vesselId?`<p>Vessel identity is recorded, but its display name is not available here.</p>`:unnamed?'<p class="chronicle-provenance">Vessel identity was not recorded in this entry.</p>':''}${places.map(s=>`<button type="button" class="small-button secondary" data-tab="map" data-inspect-site="${e(s.id)}">Inspect ${e(s.name)}</button>`).join('')}</div></li>`;
 }).join('')||'<li>No remembered events match. Clear the filters or try another word.</li>'}</ul><nav class="chronicle-pages" aria-label="History pages"><button type="button" class="small-button secondary" data-chronicle-page="${r.page-1}" ${r.page===0?'disabled':''}>Newer</button><span>${r.page+1} / ${r.pages}</span><button type="button" class="small-button secondary" data-chronicle-page="${r.page+1}" ${r.page+1>=r.pages?'disabled':''}>Older</button></nav><p>Search covers every retained entry. Place links open the place as you know it now.</p></section>`;
}
export function bindChronicleWorkspace(root,{onChange=()=>{}}={}){
 const submit=event=>{const form=event.target.closest?.('[data-chronicle-search]');if(!form)return;event.preventDefault();onChange({query:form.querySelector('[name="query"]').value,page:0});};
 const change=event=>{const field=event.target.dataset?.chronicleField;if(['type','place'].includes(field))onChange({[field]:event.target.value,page:0});};
 const click=event=>{const button=event.target.closest?.('[data-chronicle-page],[data-chronicle-reset]');if(!button||button.disabled)return;if(button.hasAttribute('data-chronicle-reset'))onChange({query:'',type:'all',place:'',page:0});else{const page=Number(button.dataset.chroniclePage);if(Number.isSafeInteger(page)&&page>=0)onChange({page});}};
 root.addEventListener('submit',submit);root.addEventListener('change',change);root.addEventListener('click',click);
 return ()=>{root.removeEventListener('submit',submit);root.removeEventListener('change',change);root.removeEventListener('click',click);};
}
