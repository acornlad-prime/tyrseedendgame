import {gameArtworkFor} from './game-art-ui.js';
import {gameArtIcon,gameActionIcon} from './game-art-icons.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=x=>Number.isFinite(x)?Number(x.toFixed(2)).toLocaleString():'—';
const button=(action,p,label,reason='')=>`<button data-action="${esc(action)}" data-life-payload="${esc(JSON.stringify(p||{}))}"${reason?' disabled':''} title="${esc(reason)}">${gameActionIcon(action,p,18)}${esc(label)}</button>${reason?`<small>${esc(reason)}</small>`:''}`;
function node(v,row){
 const q=row.quote,j=row.job,e=row.expressionOffer;
 const state=row.learned?'Learned':j?'Studying':q.sources.length?'Genetic source accessible':'Find genetic source';
 const parents=row.parents.length?`<p>From ${row.parents.map(p=>`${esc(p.name)}${p.learned?' ✓':''}`).join(' + ')}.</p>`:'';
 const source=row.learned&&row.learnedFrom?`<p>Learned from ${esc(row.learnedFrom.label)}. This knowledge remains after the original source is gone.</p>`:q.source?`<p>Genetic access: ${esc(q.source.label)}. No new feeding or custody action is implied.</p>`:`<p>${esc(q.acquisition?.detail||'')}</p>${q.acquisition?.action?button(q.acquisition.action,q.acquisition.payload,q.acquisition.label):''}`;
 const study=row.learned?'':j?`<p role="status">${n(j.progress)} / ${n(j.duration)} supplied seconds at ${n(j.rate*100)}% work rate.</p><progress aria-label="${esc(row.name)} study" max="${j.duration}" value="${j.progress}"></progress>${button('hive-mutation',{kind:'cancel',id:row.id,siteId:j.siteId},'Stop study; recover half the unworked material')}`:`<p>${n(q.costKg)} kg experimentation from ${esc(v.siteName||'the selected body')} · ${q.duration} supplied seconds. Tissue expression costs extra.</p>${button('hive-mutation',{kind:'learn',id:row.id,siteId:v.siteId},q.name,q.reason)}`;
 const expression=row.learned?`<p>${esc(e.description||'')}</p>${e.action?button(e.action,e.payload,`${e.name}${e.costKg?' · '+n(e.costKg)+' kg':''}`,e.reason):`<p>${esc(e.reason||e.description)}</p>`}`:'';
 return `<details id="hive-mutation-${esc(row.id)}" class="hive-mutation-node" data-key="hive-mutation-${esc(row.id)}"><summary>${gameArtIcon(row.id,24)}<span>${esc(row.name)} · ${esc(state)}</span></summary>${gameArtworkFor('organ',{mutation:row})}<p>${esc(row.description)}</p>${parents}${source}${study}${expression}</details>`;
}
export function hiveMutationsPanel(v){
 if(!v)return '';
 const groups=v.broods.length?`<details data-key="hive-current-bodies"><summary>${v.broods.reduce((n,g)=>n+g.count,0)} mobile bodies working together</summary><ul>${v.broods.map(g=>`<li>${g.count} ${esc(g.name)} · ${esc(g.location||'In passage')} · ${n(g.capitalKg)} kg paid tissue${g.assigned?' · assigned to work':''}${g.adaptation?' · '+esc(g.adaptation):''}</li>`).join('')}</ul><p>Move, supply or assign each group through Mobile bodies. A working group cannot also be used for a second commitment.</p></details>`:'';
 return `<section id="hive-mutations" class="panel hive-mutations" aria-label="Genetics and specialized bodies"><h3>Genetics & specialized bodies</h3><p>${esc(v.description)}</p><p>${v.learnedCount} learned patterns · ${n(v.pendingKg)} kg in paid experiments. All studies share the selected body’s Projects power priority.</p>${Object.entries(v.branches).map(([id,name])=>`<details data-key="hive-branch-${esc(id)}"><summary>${esc(name)}</summary>${v.nodes.filter(row=>row.branch===id).map(row=>node(v,row)).join('')}</details>`).join('')}${groups}</section>`;
}
