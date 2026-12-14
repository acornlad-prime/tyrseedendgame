export function hungerCommunitiesPanel(s,view,h={}){
 const m=view.hungerCommunities;if(!m?.visible)return '';
 const e=h.escape||((x)=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))),n=x=>Number(x||0).toFixed(1);
 const button=(label,action,p,reason='')=>`<button class="action-button" data-action="${action}" data-life-payload="${e(JSON.stringify(p))}"${reason?' disabled':''}>${e(label)}</button>`;
 return `<section class="panel hunger-panel" data-key="hunger-communities"><h2>Communities</h2><p>Your services are becoming part of other people’s working lives. They want to know who will keep the old skills, who can inspect your work, and what happens if you leave.</p>
 ${!m.arcs.length?'<p>As clean water reaches homes, factory lines reopen, and travelers arrive, their communities will bring requests of their own.</p>':''}
 ${m.arcs.map(a=>`<article data-key="${e(a.id)}"><h3>${e(a.name)} · ${e(a.siteName)}</h3>
 <p>${e(a.official)}${a.occupation?' · under occupation':''}${a.family?` · ${e(a.family.names)}`:''}</p>
 <p><strong>${e(a.stageName)}</strong></p><p>${e(a.body)}</p>
 ${a.testimony?`<p>${['monitoring','redevelopment'].includes(a.stage)?'Earlier testimony: ':''}${e(a.testimony)}</p>`:''}
 ${a.reason&&a.stage!=='withdrawn'?'<p>This arrangement is waiting for its support to be restored. See the local account for what is missing.</p>':''}
 ${a.choices.map(c=>button(`${c.name} · ${c.cost} biomass`,'life-world-community-choice',{id:a.id,choice:c.id},c.reason)).join('')}
 <details><summary>Costs, progress and local account</summary>
 <p>${n(a.observed)} ${e(a.unit)} reported. ${a.space} terrain reserved.</p>
 ${a.stage==='building'?`<p>${n(a.progress)} / ${a.duration} supplied work seconds; 1 energy and 1 attention.</p>`:''}
 ${a.plan&&!a.completionAvailable&&!['monitoring','redevelopment'].includes(a.stage)?'<p>A fallback roster supports 5% more local industry; a dependent roster supports 10%. While terms are disputed, industry runs at 85%. Service failure stops the ordinary bonus; prepaid civic emergency shifts can briefly support 5%. Authority loss stops both.</p>':''}
 ${!a.completionAvailable&&['observing','review','settled'].includes(a.stage)&&!a.callback?`<p>The next review follows another ${n(a.nextEvidence)} ${e(a.unit)}. The stewards are waiting for deliveries to judge.</p>`:''}
 ${a.reason?`<p class="disabled-reason">${e(a.reason)}</p>`:''}
 ${a.choices.map(c=>`<p>${e(c.name)}: ${c.cost} biomass from ${e(a.siteName)}${c.space?`; ${c.space} terrain for this provision`:''}.${c.reason?` ${e(c.reason)}`:''}</p>`).join('')}
 </details>
 ${a.plan&&!['withdrawn','monitoring','redevelopment'].includes(a.stage)?`<p>During an actual outage, emergency shifts can preserve the roster’s 5% contribution to existing industry. New civic fallback purchases include a 20-biomass relief allowance. An exclusive roster must also pay 20 biomass to train emergency staff. Relief puts 20 biomass into the civic treasury; shifts spend 0.1 per second, for at most 200 seconds. Other civic spending can exhaust the same funds first.</p>${button(`Fund emergency civic shifts · ${a.reliefCost} biomass`,'life-world-community-outage-relief',{id:a.id},a.reliefReason)}${a.relief?`<p>${n(a.relief.spent)} of the 20-biomass spending allowance used.</p>`:''}`:''}
 ${(a.plan||['monitoring','redevelopment'].includes(a.stage))&&a.stage!=='withdrawn'?`<details><summary>Withdraw with notice</summary><p>10 local biomass delivers notice to the people relying on you. Work already funded is not refunded. Closing this arrangement leaves the supporting service running until you choose to end it separately.</p>${button('Close this arrangement · 10 biomass','life-world-community-withdraw',{id:a.id},a.withdrawReason)}${a.withdrawReason?`<p class="disabled-reason">${e(a.withdrawReason)}</p>`:''}</details>`:''}
 ${a.quota?`<details><summary>The administrator’s quota inquiry</summary><p>${e(a.official)} has the payment records from earlier officeholders. ${n(a.quota.paid)} paid; ${n(a.quota.arrears)} still owed. Civic treasury: ${n(a.quota.treasury)} biomass.</p><p>At current output, the civic share would produce ${n(a.quota.forecast)} biomass next feeding cycle before other spending. Your quota is ${n(a.quota.amount)}. The administrator asks how the town should cover both.</p>
 ${button('Investigate the account','life-world-community-investigate',{id:a.id},a.reason)}${a.reason?`<p class="disabled-reason">${e(a.reason)}</p>`:''}
 ${button('Forgive the unpaid balance','life-world-community-relief',{id:a.id},a.quota.reliefReason||(!a.investigations.length?'Investigate the account first.':''))}
 ${button('Enforce the quota · 40 biomass','life-world-community-enforce',{id:a.id},a.quota.enforceReason||(!a.investigations.length?'Investigate the account first.':''))}
 ${!a.investigations.length?'<p>Investigate the account before choosing relief or enforcement.</p>':''}${a.quota.reliefReason?`<p>Relief: ${e(a.quota.reliefReason)}</p>`:''}${a.quota.enforceReason?`<p>Enforcement: ${e(a.quota.enforceReason)}</p>`:''}</details>`:''}
 </article>`).join('')}
 <details><summary>Earlier testimony</summary>${m.history.map(x=>`<p>${e(x.text)}</p>`).join('')}</details></section>`;
}
