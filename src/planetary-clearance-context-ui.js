const rows=x=>Array.isArray(x)?x:[];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const active=o=>['deploying','fighting','returning','custody'].includes(o.status);
const prepare=(id,form,label,values)=>`<button type="button" class="small-button secondary" data-invasion-prepare="${esc(form)}" data-invasion-theater-id="${esc(id)}" data-invasion-values="${esc(JSON.stringify(values))}">${esc(label)}</button>`;

/** Returned knowledge and our own exact orders only. No enemy account lookup,
 * speculative native quote, command or inference from local formation count. */
export function planetaryClearanceContext(v,t){
 const c=t?.clearance;if(!c)return null;
 const q=c.startOffer?.quote,reason=q?(q.ok===false?q.reason||q.message:''):c.lastReason||'';
 const globalProductiveGate=/productive (national )?front|national productive/.test(reason||'');
 const occupied=rows(v.operations).find(o=>o.kind==='assault'&&active(o)&&o.sourceTheaterId===t.id&&o.targetTheaterId===t.id);
 const findings=(v.knowledge?.visible?rows(v.knowledge.findings):[]).filter(f=>f.question==='supply'&&rows(v.theaters).some(x=>x.id===f.targetTheaterId));
 const local=findings.find(f=>f.targetTheaterId===t.id&&f.available===true&&f.stale===false&&f.signal==='productive-activity');
 const raid=!!local&&t.tissueKg>0&&rows(t.operational?.modes).some(m=>m.id==='extracting-raid')&&!occupied;
 return {globalProductiveGate,occupied,findings,local,raid,canRecon:!!v.knowledge?.visible&&rows(v.knowledge?.holders).some(h=>h.id===t.id),located:rows(t.pursuitTargets).length};
}

export function planetaryClearanceContextPanel(v,t){
 const m=planetaryClearanceContext(v,t);if(!m||!m.globalProductiveGate&&!m.occupied&&!m.located)return '';
 const name=id=>rows(v.theaters).find(x=>x.id===id)?.name||'Reported theater';
 const occupying=m.occupied?(()=>{const o=m.occupied,site=rows(t.namedSites).find(s=>s.siteId===o.strongholdSiteId&&s.discovered),formationIndex=rows(t.pursuitTargets).findIndex(f=>f.id===o.targetFormationId),nativeIndex=rows(t.nativePursuitTargets).findIndex(f=>(f.groupId||f.id)===o.targetNativeGroupId),target=site?site.name:formationIndex>=0?`Formation ${formationIndex+1} · ${t.pursuitTargets[formationIndex].operationName||'observed field force'}`:nativeIndex>=0?`${t.nativePursuitTargets[nativeIndex].siteName||'Known contact'} · observed group ${nativeIndex+1}`:o.objective==='pursuit'?'an observed field formation':name(o.targetTheaterId);
  return `<p><strong>Local approach already assigned:</strong> ${esc(name(o.sourceTheaterId))} → ${esc(name(o.targetTheaterId))}; ${esc(o.objective==='pursuit'?'formation pursuit':'assault')} at ${esc(target)} (${esc(o.status)}). A second assault, including a raid or named conquest on this same approach, must wait for the current duty to resolve. <button type="button" class="small-button secondary" data-invasion-open="${esc(o.sourceTheaterId)}" data-section="invasion-operation-${esc(o.id)}">Inspect the assigned operation</button></p>`;})():'';
 const findings=m.findings.length?`<details data-key="clearance-supply-findings-${esc(t.id)}"><summary>Returned supply clues · ${m.findings.length}</summary>${m.findings.map(f=>`<p><strong>${esc(name(f.targetTheaterId))}:</strong> ${esc(f.estimate||'No supply estimate was returned.')} ${Number.isFinite(f.ageSeconds)?`${Math.floor(Math.max(0,f.ageSeconds))} native seconds old; `:''}${esc(f.confidence||'confidence unreported')}${f.stale?'; historical, recheck before ordering':''}${!f.available?'; observation channel unavailable':''}. ${esc(f.unknown||'Exact inventories and later changes remain unknown.')}</p>`).join('')}</details>`:'<p>No returned supply clue is reported. The global prerequisite does not reveal which local base or hidden stock still survives.</p>';
 const raid=m.raid?`<p>${prepare(t.id,'operational-extracting-raid-'+t.id,'Inspect local supply-raid review',{targetTheaterId:t.id,reconId:m.local.id})} This returned observation supports inspecting the existing non-conquest raid. The current native review decides eligibility and cost; it does not establish continuing supply, affordability or success. A raid grants no ground or captives.</p>`:'';
 const recon=m.canRecon?`<p>${prepare(t.id,'knowledge-recon-'+t.id,'Inspect paid supply reconnaissance',{targetTheaterId:t.id,question:'supply'})} A separately paid survey returns dated evidence, not an enemy reserve inventory.</p>`:'';
 return `<section class="invasion-known-dependency" aria-label="Standing pursuit prerequisite and known supply"><p>${m.globalProductiveGate?'<strong>Global standing-pursuit prerequisite:</strong> national productive fronts must collapse. This does not establish a productive base in the selected theater.':'<strong>Local formations are separate from national production.</strong>'} ${m.located?`${m.located} arrived local formation${m.located===1?' is':'s are'} reported; that count alone does not locate its support base. `:''}Manual pursuit remains a separate paid choice under its current approach, tissue and fuel gates.</p>${occupying}${findings}${raid}${recon}<p>Territorial “Break military production” requires positive unheld frontage; it is not the remedy for fully controlled ground. <button type="button" class="small-button secondary" data-tab="operations" data-section="planetary-remaining-work">Inspect reported work across Earth</button> Known observations are not a complete blocker list or proof that a theater is finished.</p></section>`;
}
