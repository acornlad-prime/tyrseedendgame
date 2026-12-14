import {formatMass} from './physical-scale.js';

const rows=x=>Array.isArray(x)?x:[];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mass=x=>Number.isFinite(x)?formatMass(x):'unrecorded';
const number=x=>Number.isFinite(x)?x.toLocaleString('en-US',{maximumFractionDigits:3}):'unrecorded';
const roleName=k=>({feeding:'feeding',freight:'freight',synapse:'synaptic',assault:'assault',defense:'boundary',infiltration:'infiltration'}[k]||'role');
const clock=x=>Number.isFinite(x)?`${Math.floor(x/60)}:${String(Math.floor(x%60)).padStart(2,'0')}`:'unrecorded time';
const ownTime=r=>r.timeKind==='as-of'?`Started ${clock(r.firstAt)}; account as of ${clock(r.lastAt)}`:r.firstAt!==r.lastAt?`${clock(r.firstAt)}–${clock(r.lastAt)}`:clock(r.lastAt);
function outcome(r){
 if(r.kind==='refit')return `${mass(r.movedKg)} reshaped into ${r.profileName}; ${mass(r.fuelKg)} refit fuel paid. No tissue was lost in this refit.`;
 if(r.kind==='ground')return `${number(Math.abs(r.areaKm2))} km² ${r.areaKm2<0?'removed from':'added to'} secured ground. This is control, not consumed source or physical body area.`;
 if(r.kind==='source-loss')return `${mass(r.amountKg)} finite source destroyed${r.areaKm2===null?'':` across ${number(r.areaKm2)} km²`}; this was not harvested into reserves.`;
 if(r.kind==='route-loss')return `${mass(r.lostKg)} artery tissue and ${mass(r.cargoLostKg)} carried material lost. These are separate losses on this route.`;
 if(r.kind==='operation')return `${r.status}: ${mass(r.initialMassKg)} tissue originally assigned; ${mass(r.lostKg)} cumulative tissue loss and ${mass(r.fuelSpentKg)} fuel spent. ${r.active?'The order remains assigned; its commitment is not a completed outcome.':'This account records an ended operation.'} Exact injury causes and individual injury times are not recorded in this operation total.`;
 if(r.kind==='reservation')return `${mass(r.assignedKg)} surviving tissue remains exclusively assigned, outside local working roles. ${mass(r.lostKg)} cumulative reservation loss; ${mass(r.fuelSpentKg)} fuel spent. Reservation totals do not separate injury causes.`;
 if(r.kind==='shipment')return `${r.status}: ${mass(r.assignedKg)} surviving tissue${r.active?' is carried, not working at either endpoint':' in the retained shipment account'}. ${mass(r.cargoLostKg)} cumulative cargo loss may include carried fuel and reserve, not just tissue. ${r.active?'Arrival is not complete.':'This is the recorded shipment status.'}`;
 return `${mass(r.lostKg)} actual local tissue lost. ${r.causeKnown?'':'The retained record does not establish its cause. '}${r.category==='fuel-support'?'Current fuel is not evidence of the fuel available when this injury occurred.':''}`;
}
function detail(r){
 if(r.kind==='refit')return Object.entries(r.roleDelta||{}).filter(([,kg])=>kg!==0).map(([k,kg])=>`${roleName(k)} ${kg>0?'+':'−'}${mass(Math.abs(kg))}`).join('; ');
 if(r.kind==='loss')return [...Object.entries(r.roles||{}).map(([k,kg])=>`${mass(kg)} ${roleName(k)}`),...(r.immatureKg>0?[`${mass(r.immatureKg)} developing`]:[]),...(r.reclaimKg>0?[`${mass(r.reclaimKg)} awaiting reclamation`]:[]),...(r.fixedLostKg>0?[`${mass(r.fixedLostKg)} fixed membrane`]:[])].join('; ')||'No role-level breakdown was retained.';
 if(r.kind==='route-loss')return `Active artery: ${mass(r.activeLostKg)}. Developing artery: ${mass(r.constructionLostKg)}.`;
 return '';
}
function inspect(v,r){
 const c=r.context,id=r.theaterId,button=(label,attributes)=>`<button type="button" class="small-button secondary" ${attributes}>${esc(label)}</button>`;
 if(c?.kind==='allocation')return button('Review current allocation',`data-invasion-prepare="allocate-${esc(id)}" data-invasion-theater-id="${esc(id)}" data-invasion-values="{}"`);
 if(c?.kind==='source')return button('Review current source access',`data-invasion-prepare="harvest-${esc(id)}" data-invasion-theater-id="${esc(id)}" data-invasion-values="{}"`);
 if(c?.kind==='route'&&rows(v.links).some(l=>l.id===c.id))return button('Inspect this route',`data-invasion-open="${esc(id)}" data-section="invasion-command-route"`);
 if(c?.kind==='operation'&&rows(v.operations).some(o=>o.id===c.id))return button('Inspect this operation',`data-invasion-open="${esc(id)}" data-section="invasion-operation-${esc(c.id)}"`);
 if(c?.kind==='shipment'&&rows(v.shipments).some(sh=>sh.id===c.id&&sh.status==='travelling'))return button('Inspect this shipment',`data-invasion-open="${esc(id)}" data-section="invasion-shipment-${esc(c.id)}"`);
 return button('Inspect current body',`data-invasion-open="${esc(id)}" data-section="invasion-body-status-${esc(id)}"`);
}

/** Read-only, adjacent to current local work. No command, quote, timer, inferred
 * cause or hidden-enemy lookup is triggered by render or inspection controls. */
export function planetaryLocalReceiptsPanel(v,theaterId){
 const t=rows(v?.theaters).find(t=>t.id===theaterId),r=t?.localReceipts;
 if(!t||!r||r.theaterId!==theaterId)return '';
 const name=id=>rows(v.theaters).find(t=>t.id===id)?.name||'Recorded local holder',c=r.current,items=rows(r.items);
 const current=`Now: ${mass(c?.fuelKg)} local fuel${c?.missingRoles?.length?`; missing mature ${c.missingRoles.map(roleName).join(', ')} roles`:''}. ${c?.sourceAccess?c.sourceAccess.ok?'Current source access is open.':`Current source access is blocked. ${c.sourceAccess.reason}`:'Current source-access detail is not reported.'}`;
 const latest=items[0];
 return `<section id="invasion-local-receipts-${esc(theaterId)}" class="invasion-local-receipts" data-key="invasion-local-receipts-${esc(theaterId)}" aria-label="Recent local changes and losses"><h4>Recent local changes · ${esc(t.name)}</h4><p>${esc(current)} These are present conditions, not a diagnosis of past losses.</p>${latest?`<p><strong>${esc(latest.title)}:</strong> ${esc(outcome(latest))}</p>`:'<p>No applicable causal receipt is retained. A smaller body or lost source access alone cannot establish combat, starvation or reassignment.</p>'}<details data-key="invasion-loss-receipts-${esc(theaterId)}"><summary>Inspect retained changes and assignments · ${items.length}${r.retainedCount>items.length?` of ${r.retainedCount}`:''}</summary>${items.map(item=>`<article data-local-receipt="${esc(item.id)}"><h5>${esc(item.title)} · ${esc(ownTime(item))}</h5><p>${esc(outcome(item))}</p>${detail(item)?`<p>${esc(detail(item))}.</p>`:''}<p>Source: ${esc(item.sourceLabel)}. Target: ${esc(name(item.targetTheaterId))}${item.sourceTheaterId&&item.sourceTheaterId!==item.targetTheaterId?`; assigned from ${esc(name(item.sourceTheaterId))}`:''}.</p><small>${item.sourceReceiptId?`Receipt: ${esc(item.sourceReceiptId)}.`:'Retained war outcome; the original event has no unique receipt ID.'} All times are native game elapsed time.</small> ${inspect(v,item)}</article>`).join('')}<p>${esc(r.coverage)} ${r.hasJournal?`Local injury and refit recording began at ${esc(clock(r.recordingSince))}; earlier causes are not reconstructed.`:'This save has no local injury/refit journal. Older damage and reshaping may have no retained causal record.'} Separate fixed-anatomy damage, other supply losses and discarded history may be absent. Operation and reservation totals can overlap event receipts; do not add these rows into a new loss total. No retained receipt does not mean no loss.</p></details></section>`;
}
