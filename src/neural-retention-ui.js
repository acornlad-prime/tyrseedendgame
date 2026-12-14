/** Render the shared-attention quote. Forecasts stay separate from current use. */
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attention=value=>Number(value).toLocaleString('en-US',{maximumSignificantDigits:4});
export function neuralAttentionPotentialPreview(quote){
 const p=quote?.attentionPotential;
 if(!p||![p.currentAttentionSupply,p.potentialAttentionSupply,p.marginalAttention].every(Number.isFinite))return '';
 const queued=Number.isFinite(p.queuedPotentialAttentionSupply)&&p.queuedPotentialAttentionSupply!==p.currentAttentionSupply;
 const conditions=Array.isArray(p.conditions)?p.conditions.join(' '):p.conditions;
 return `<div class="neural-attention-preview"><h4>Attention after development</h4><ul><li>Working now: ${attention(p.currentAttentionSupply)} attention.</li>${queued?`<li>Already paid, once mature and supplied: ${attention(p.queuedPotentialAttentionSupply)}.</li>`:''}<li>This batch can add ${attention(p.marginalAttention)}, bringing this connected body to ${attention(p.potentialAttentionSupply)}.</li><li>${p.connectedNow?'Connected to central command':'Disconnected from central command'}${p.suppliedNow===null?' · supply not yet established':p.suppliedNow?' · supplied':' · needs supply'}.</li></ul><p>Developing tissue becomes useful when mature and supplied. Its support draws food away from feeding, defense and reserves.</p><details><summary>How this forecast works</summary><p>${esc(conditions||'Full use requires completed development, paid maintenance and connection to the shared organism.')}</p><p>Disconnected tissue serves its own body. These figures describe the existing attention supply.</p></details></div>`;
}
