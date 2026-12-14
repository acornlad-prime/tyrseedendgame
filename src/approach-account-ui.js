const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function approachAccountPanel(view) {
 const a=view?.approachAccount;if(!a?.visible)return '';
 return `<section class="panel approach-account" data-key="approach-account"><h3>Tissue, control, dependence and identity</h3><p>${escape(a.scope)}</p><dl class="stat-list">${a.axes.map(x=>`<div class="stat-line"><dt>${escape(x.label)}</dt><dd>${escape(x.value.toLocaleString('en-US',{maximumFractionDigits:2}))} ${escape(x.unit)}<p class="governance-note">${escape(x.note)}</p></dd></div>`).join('')}</dl></section>`;
}
