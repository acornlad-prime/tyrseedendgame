const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const numeric=v=>Number.isFinite(v);
/** Read only received place facts and the same current-player-force boundary as knowledgeMovementPanel. */
export function territoryStatusPanel(view,{selectedGroupId='',mass=v=>`${v} kg`,rate=v=>`${v} kg/s`}={}){
 const p=view.presentation,site=p?.selectedSite;if(!site)return '';
 const info=site.information||{},current=p.selectedDetail==='current'&&site.owned===true&&info.current===true,observed=site.discovered&&info.status!=='unknown';
 const observation=!observed?(site.discovered?'Location known; no local observation received':'Unobserved'):info.current?'Current observation':numeric(info.age)?`Dated report · ${Math.ceil(info.age)} game seconds old`:'Dated report';
 const occupation=!observed?'Control unknown':site.owned===true?(site.ruined?'Your rooted body · ruined':'Your rooted body'):site.owned===false?'No rooted body of yours reported here':'Rooted-body presence not reported';
 // A report can be current through a scout without authorizing private body budgets.
 const r=current?view.siteRates?.[site.id]:null;
 const economy=current&&view.predatoryGrowth?.siteId===site.id&&view.predatoryGrowth.economy?.forecastAvailable?view.predatoryGrowth.economy:null;
 const connection=r?.connected===true?'Home network connected':r?.connected===false?'Home network disconnected':'Connection not received';
 const supply=!r?'Current supply not received':[
  numeric(economy?.incomingKgPerSecond)?`${rate(economy.incomingKgPerSecond)} projected incoming network transfers`:null,
  numeric(economy?.outgoingKgPerSecond)?`${rate(economy.outgoingKgPerSecond)} projected outgoing network transfers`:null,
  numeric(site.biomass)?`${mass(site.biomass)} local reserve`:null,
  numeric(r.importRate)?`${rate(r.importRate)} projected reserve-target supply from home`:null,
  r.maintenanceDeficit>0?'Maintenance power shortage':numeric(r.maintenanceDeficit)?'Maintenance power covered':null,
  numeric(r.fuelFactor)&&r.fuelFactor<1?'Fuel-limited':null,
 ].filter(Boolean).join(' · ')||'Current supply not received';
 const maintenanceStatus=!r?'Not received':r.maintenanceDeficit>0?'Maintenance shortage':numeric(r.fuelFactor)&&r.fuelFactor<1?'Fuel-limited':numeric(r.maintenanceDeficit)?'Maintenance covered':'See supply forecast';
 const supplyStatus=numeric(economy?.incomingKgPerSecond)?`${rate(economy.incomingKgPerSecond)} in; ${maintenanceStatus}`:maintenanceStatus;
 const known=new Set((p.forces||[]).filter(g=>g.actorId==='player'&&g.information?.current===true).map(g=>g.id));
 const available=(view.forces?.groups||[]).filter(g=>known.has(g.id)&&g.player);
 const names=new Map((p.mapSites||[]).filter(t=>t.discovered===true&&t.information?.status!=='unknown').map(t=>[t.id,t.name]));
 const knownPlace=id=>names.get(id)||'unreported place';
 const optionBase=g=>`${g.name||'Known formation'} — ${g.location?.kind==='site'?knownPlace(g.location.siteId):g.location?.kind==='travel'?`travelling ${knownPlace(g.location.from)} → ${knownPlace(g.location.to)}`:'aboard / location not reported'}`;
 const buckets=new Map(),labels=new Map();for(const g of available){const base=optionBase(g);if(!buckets.has(base))buckets.set(base,[]);buckets.get(base).push(g);}
 for(const [base,group] of buckets){group.sort((a,b)=>String(a.id).localeCompare(String(b.id)));group.forEach((g,i)=>labels.set(g.id,group.length>1?`${base} · ${i+1} of ${group.length}`:base));}
 const optionLabel=g=>labels.get(g.id);
 const selected=available.filter(g=>g.id===selectedGroupId);
 const nearby=available.some(g=>g.location?.kind==='site'&&(g.location.siteId===site.id||(site.neighbors||[]).includes(g.location.siteId))||g.location?.kind==='travel'&&(g.location.from===site.id||g.location.to===site.id));
 let reach='Not established: no currently reported formation selected.';
 if(selected.length===1){const g=selected[0],dest=g.destinations?.find(d=>d.id===site.id),name=g.name||'Selected formation';
  reach=g.location?.kind==='travel'?`${name}: travelling; no new overland move quote.`:g.location?.kind==='site'&&g.location.siteId===site.id?`${name}: already here.`:dest?`${name}: ${dest.disabledReason||'can move here now under the current quote.'}`:`${name}: no current adjacent movement quote for this place. Exploration, sea or stellar travel may need separate controls.`;
 }
 return `<section class="territory-place-status" aria-label="Selected place status"><dl class="living-earth-metrics" style="grid-template-columns:repeat(2,minmax(0,1fr));font-size:12px;margin:6px 0;gap:6px 8px"><div style="padding:3px 0;margin:0;min-height:0"><dt style="font-size:11px;line-height:1.25;margin:0">Observed</dt><dd style="font-size:13px;line-height:1.3;margin:2px 0 0">${esc(observation)}</dd></div><div style="padding:3px 0;margin:0;min-height:0"><dt style="font-size:11px;line-height:1.25;margin:0">Occupied</dt><dd style="font-size:13px;line-height:1.3;margin:2px 0 0">${esc(occupation)}</dd></div><div style="padding:3px 0;margin:0;min-height:0"><dt style="font-size:11px;line-height:1.25;margin:0">Connected</dt><dd style="font-size:13px;line-height:1.3;margin:2px 0 0">${esc(connection)}</dd></div><div style="padding:3px 0;margin:0;min-height:0"><dt style="font-size:11px;line-height:1.25;margin:0">Supplied (forecast)</dt><dd style="font-size:13px;line-height:1.3;margin:2px 0 0">${esc(supplyStatus)}</dd></div></dl><label style="font-size:12px;line-height:1.3;display:block;margin:4px 0" for="territory-inspection-group">Inspect route for<select id="territory-inspection-group" style="width:100%;max-width:100%;font-size:12px;padding:4px;min-height:28px"><option value="">No formation selected</option>${available.map(g=>`<option value="${esc(g.id)}"${g.id===selectedGroupId?' selected':''}>${esc(optionLabel(g))}</option>`).join('')}</select></label><p style="font-size:12px;margin:6px 0"><strong>Reachability:</strong> ${esc(reach)}</p>${nearby?'<button class="planning-link" data-tab="map" data-section="contextual-movement">Inspect movement controls below →</button>':''}<details><summary>Supply forecast & map key</summary><p>${esc(supply)}</p><p>Choose a currently reported formation above, then inspect another place to compare its actual route. This inspection does not issue an order, change your Operations draft or move the formation. Known geography means you know a location exists; it does not supply a local observation or private facts. Observed means seen, not occupied. Occupied means a rooted body is reported here, not that a travelling formation can enter. Connected means a home reserve-network route, not guaranteed incoming food. Supplied summarizes projected incoming transfers and maintenance coverage, with stored local reserve shown separately—not a promise based on connection. Reachable depends on the chosen formation’s actual movement quote; adjacency alone is insufficient.</p><p>Reserve-target supply from home is a forecast per game second, not all incoming transfers: it excludes other bodies’ exports into home. While paused, no food moves; projected supply applies when time resumes. Zero reserve-target supply does not imply starvation: local feeding, other network transfers or reserves may sustain a body. Unknown and dated reports do not establish current safety or access.</p></details></section>`;
}
