/** Prospective display memory. Never a material holder, reward, census or sensor. */
const rows=x=>Array.isArray(x)?x:[],finite=x=>Number.isFinite(x)&&x>=0,now=s=>s.elapsed||0;
const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x),copy=x=>structuredClone(x);
export const CAMPAIGN_MEMORY_LIMITS=Object.freeze({snapshots:512,events:256,regions:128,eventSeconds:5,snapshotSeconds:60,cursorIds:1024});
const L=CAMPAIGN_MEMORY_LIMITS;
const sources=['molt','feeding','assault','recon','custody','ruin','hidden','people','armor'];
const valueKeys=['population','feedstockKg','reserveKg','fuelKg','tissueKg','health','areaKm2','physicalAreaKm2','controlledAreaKm2','consumedAreaKm2','ecologicalAlteredKm2'];
const metricKeys=['paidKg','refundKg','sourceCapitalKg','deliveredKg','growthKg','committedKg','lostKg','fuelSpentKg','securedKm2','capturedPeople','returnedSampleKg','people','rawInputKg','removedKg','retainedKg','irreversibleKg','deadHosts','releasedHosts','capitalBeforeKg','capitalAfterKg'];
const safeText=(x,max=200)=>typeof x==='string'&&x.length>0&&x.length<=max;
const regionKey=(kind,id)=>`${kind}:${id}`;
const regionAllowed=(s,key)=>typeof key==='string'&&(key.startsWith('site:')?rows(s.sites).some(t=>key===regionKey('site',t.id)):key.startsWith('theater:')?!!s.planetaryTheaters?.theaters?.[key.slice(8)]:false);
export function createCampaignMemory(s={}){const t=now(s);return {version:1,coverageStartedAt:t,nextEventAt:t,nextSnapshotAt:t,serial:0,snapshots:[],events:[],cursors:Object.fromEntries(sources.map(k=>[k,{at:t,ids:[]} ])),archive:{snapshots:0,events:0,throughAt:null}};}
function projection(s,api,kind,id){if(kind==='site'){const t=rows(s.sites).find(t=>t.id===id);return t&&api.projectSite?.(t);}return api.projectRegion?.(id)||null;}
const current=p=>p?.discovered===true&&p.information?.current===true&&!['unknown','stale'].includes(p.information.status)&&finite(p.information.observedAt)&&finite(p.information.receivedAt);
function snapshot(s,p,kind,id){
 if(!p?.discovered||!safeText(p.name)||!finite(p.information?.observedAt)||!finite(p.information?.receivedAt))return null;
 const info=p.information;if(info.observedAt>info.receivedAt||info.receivedAt>now(s))return null;
 const raw={population:p.population,feedstockKg:p.feedstockKg??p.feedstock,reserveKg:p.reserveKg??p.biomass,fuelKg:p.fuelKg,tissueKg:p.tissueKg,health:p.health,areaKm2:p.areaKm2,physicalAreaKm2:p.physicalAreaKm2,controlledAreaKm2:p.controlledAreaKm2,consumedAreaKm2:p.consumedAreaKm2,ecologicalAlteredKm2:p.ecologicalAlteredKm2};
 return {id:0,regionId:regionKey(kind,id),name:p.name,recordedAt:now(s),observedAt:info.observedAt,receivedAt:info.receivedAt,current:info.current===true,owned:typeof p.owned==='boolean'?p.owned:null,ruined:typeof p.ruined==='boolean'?p.ruined:null,values:Object.fromEntries(valueKeys.map(k=>[k,finite(raw[k])?raw[k]:null]))};
}
const metrics=o=>Object.fromEntries(Object.entries(o).filter(([k,v])=>metricKeys.includes(k)&&finite(v)));
const requiredMetrics={molt:['paidKg','refundKg','sourceCapitalKg'],feeding:['deliveredKg','growthKg'],assault:['committedKg','lostKg','fuelSpentKg','securedKm2','capturedPeople'],recon:['committedKg'],custody:['people','rawInputKg'],ruin:['removedKg','retainedKg','irreversibleKg'],hidden:['people','lostKg','deadHosts','releasedHosts'],people:['people'],armor:['retainedKg','paidKg','capitalBeforeKg','capitalAfterKg']};
const kinds={molt:['completed','cancelled','lost'],feeding:['completed','cancelled','lost','discarded'],assault:['won','withdrawn','defeated'],recon:['completed','recalled','lost'],custody:['processed','released','incorporated'],ruin:['branch','organ','infrastructure','group','supply'],hidden:['emerged','destroyed','abandoned','purged'],people:['destroyed','consumed','unified-living','captured-living','evacuated'],armor:['cast']};
function candidates(s,after=null){const recent=(source,at,id)=>!after||at>after[source].at||at===after[source].at&&!after[source].ids.includes(id),personAllowed=r=>['planetary-theaters','planetary-named','planetary-remainder'].includes(r.sourceSystem);const personEvents=[...rows(s.lifeAccount?.receipts).filter(r=>personAllowed(r)&&recent('people',r.at,`${r.sourceSystem}:${r.sourceId}:${r.eventId}`)),...rows(s.lifeAccount?.sourceRanges).filter(r=>personAllowed(r)&&recent('people',r.lastAt,`${r.sourceSystem}:${r.sourceId}:${r.kind}-${r.endCursor}`)).map(r=>({...r,at:r.lastAt,people:r.lastPeople,eventId:r.kind+'-'+r.endCursor}))];return {
 armor:rows(s.forces?.molting?.shells).filter(r=>recent('armor',r.createdAt,r.id)).map(r=>({sourceId:r.id,at:r.createdAt,regionId:regionKey('site',r.siteId),readRegion:regionKey('site',r.siteId),kind:'cast',subject:'armor',detail:r.groupId,metrics:metrics({retainedKg:r.kg,paidKg:r.pulseFuelKg,capitalBeforeKg:r.capitalBeforeKg,capitalAfterKg:r.capitalAfterKg})})),
 molt:rows(s.livingBodyNetwork?.jobs).filter(r=>recent('molt',r.endedAt,r.id)&&['completed','cancelled','lost'].includes(r.status)).map(r=>({sourceId:r.id,at:r.endedAt,regionId:regionKey('site',r.siteId),readRegion:regionKey('site',r.siteId),kind:r.status,subject:r.target,detail:r.fromOrganId,metrics:metrics({paidKg:r.cost,refundKg:r.refund,sourceCapitalKg:r.sourceCapital})})),
 feeding:rows(s.feedingFronts?.plans).filter(r=>recent('feeding',r.endedAt,r.id)&&['completed','cancelled','lost','discarded'].includes(r.status)).map(r=>({sourceId:r.id,at:r.endedAt,regionId:regionKey('site',r.receiverId),readRegion:regionKey('site',r.receiverId),kind:r.status,subject:r.organId,detail:r.siteId,metrics:metrics({deliveredKg:r.delivered,growthKg:r.growthCost})})),
 assault:rows(s.planetaryWar?.assaults).filter(r=>recent('assault',r.endedAt,r.id)&&['won','withdrawn','defeated'].includes(r.status)).map(r=>({sourceId:r.id,at:r.endedAt,regionId:regionKey('theater',r.targetTheaterId),readRegion:regionKey('theater',r.sourceTheaterId),kind:r.status,subject:r.objective,detail:r.kind,metrics:metrics({committedKg:r.initialMassKg,lostKg:r.lostKg,fuelSpentKg:r.fuelSpentKg,securedKm2:r.securedAreaKm2,capturedPeople:r.capturedPeople})})),
 recon:rows(s.planetaryWar?.knowledge?.records).filter(r=>recent('recon',r.endedAt,r.id)&&['completed','recalled','lost'].includes(r.status)).map(r=>({sourceId:r.id,at:r.endedAt,regionId:regionKey('theater',r.targetTheaterId),readRegion:regionKey('theater',r.sourceTheaterId),kind:r.status,subject:r.kind,detail:r.question,metrics:metrics({committedKg:r.initialTissueKg,returnedSampleKg:r.status==='completed'?r.sample?.amountKg:undefined})})),
 custody:rows(s.communityHuntLedger?.records).filter(r=>recent('custody',r.resolvedAt,r.caseId)&&finite(r.resolvedAt)&&r.remaining===0).map(r=>({sourceId:r.caseId,at:r.resolvedAt,regionId:regionKey('site',r.state==='released'?(r.releaseDestinationId||r.bodySiteId):(r.hiddenResolvedSiteId||r.bodySiteId)),readRegion:regionKey('site',r.state==='released'?(r.releaseDestinationId||r.bodySiteId):(r.hiddenResolvedSiteId||r.bodySiteId)),kind:r.state,subject:'people',detail:r.communityId,metrics:metrics({people:r.count,rawInputKg:r.rawInputKg})})),
 ruin:rows(s.livingConflict?.ruins).filter(r=>r.ownerId==='player'&&recent('ruin',r.occurredAt,r.id)).map(r=>({sourceId:r.id,at:r.occurredAt,regionId:regionKey('site',r.siteId),readRegion:regionKey('site',r.siteId),kind:r.sourceKind,subject:r.organId||r.sourceKind,detail:r.sourceId,metrics:metrics({removedKg:r.removed,retainedKg:r.retained,irreversibleKg:r.irreversible})})),
 people:personEvents.map(r=>{const key=r.siteId?'site:'+r.siteId:'theater:'+r.sourceId.split('.')[0];return {sourceId:`${r.sourceSystem}:${r.sourceId}:${r.eventId}`,at:r.at,regionId:key,readRegion:key,kind:r.outcome,subject:'people',detail:r.sourceSystem,metrics:metrics({people:r.people})};}),
 hidden:rows(s.hiddenBodies?.bodies).filter(r=>finite(r.endedAt)&&recent('hidden',r.endedAt,r.id)).map(r=>({sourceId:r.id,at:r.endedAt,regionId:regionKey('site',r.locationSiteId),readRegion:regionKey('site',r.locationSiteId),kind:r.status,subject:r.hostFate,detail:r.mode,metrics:metrics({people:r.hostCount,lostKg:r.lostKg,deadHosts:r.hostFate==='consumed'?r.hostCount:0,releasedHosts:r.hostFate==='released'?r.hostCount:0})}))
 };}
function readRegion(s,api,key){const i=key.indexOf(':');if(key.startsWith('theater:')&&api.regionCurrent)return api.regionCurrent(key.slice(i+1))===true;const p=projection(s,api,key.slice(0,i),key.slice(i+1));return current(p);}
function trim(m,key,max){const excess=m[key].length-max;if(excess<=0)return;let removed;
 if(key==='snapshots'){
  // Retain each region's first and most recent actual condition. Thin older
  // intermediate records, never invent an average/interpolated historic state.
  const first=new Map(),last=new Map();for(const r of m.snapshots){if(!first.has(r.regionId))first.set(r.regionId,r.id);last.set(r.regionId,r.id);}
  const candidates=m.snapshots.filter(r=>first.get(r.regionId)!==r.id&&last.get(r.regionId)!==r.id),chosen=new Set();for(let i=0;i<candidates.length&&chosen.size<excess;i+=2)chosen.add(candidates[i].id);for(const r of candidates)if(chosen.size<excess)chosen.add(r.id);for(const r of m.snapshots)if(chosen.size<excess&&last.get(r.regionId)!==r.id)chosen.add(r.id);
  removed=m.snapshots.filter(r=>chosen.has(r.id));m.snapshots=m.snapshots.filter(r=>!chosen.has(r.id));
 }else removed=m[key].splice(0,excess);
 m.archive[key]+=removed.length;for(const r of removed)m.archive.throughAt=Math.max(m.archive.throughAt??0,r.recordedAt);
}
/** Called at a native tick/action boundary, never from getView. Callbacks must be
 * received/connected projections, not raw enemy state. Cadence gates precede reads. */
export function recordCampaignMemory(s,api={}){
 const m=s.campaignMemory||(s.campaignMemory=createCampaignMemory(s)),t=now(s);
 if(api.forceEvents===true||t>=m.nextEventAt){if(t>=m.nextEventAt)m.nextEventAt=t+L.eventSeconds;const all=candidates(s,m.cursors);
  for(const source of sources){const cursor=m.cursors[source],list=all[source].filter(r=>finite(r.at)&&r.at>=m.coverageStartedAt&&r.at<=t&&safeText(r.sourceId,240)).sort((a,b)=>a.at-b.at||a.sourceId.localeCompare(b.sourceId));
   for(const r of list){if(r.at<cursor.at||r.at===cursor.at&&cursor.ids.includes(r.sourceId))continue;
    if(r.at>cursor.at){cursor.at=r.at;cursor.ids=[];}if(cursor.ids.length>=L.cursorIds)continue;cursor.ids.push(r.sourceId);
    if(!kinds[source].includes(r.kind)||!safeText(r.subject,100)||!safeText(r.detail,240)||requiredMetrics[source].some(k=>!finite(r.metrics[k]))||!regionAllowed(s,r.regionId)||!readRegion(s,api,r.readRegion))continue;
    const {readRegion:_,...receipt}=r;m.events.push({id:++m.serial,source,...receipt,recordedAt:t});
   }
  }trim(m,'events',L.events);
 }
 if(t>=m.nextSnapshotAt){m.nextSnapshotAt=t+L.snapshotSeconds;const incoming=[];
  for(const site of rows(s.sites).slice(0,L.regions)){const r=snapshot(s,api.projectSite?.(site),'site',site.id);if(r)incoming.push(r);}
  for(const id of Object.keys(s.planetaryTheaters?.theaters||{}).slice(0,L.regions)){const r=snapshot(s,api.projectRegion?.(id),'theater',id);if(r)incoming.push(r);}
  for(const r of incoming.slice(0,L.regions)){const last=m.snapshots.findLast(x=>x.regionId===r.regionId),same=last&&last.current===r.current&&last.owned===r.owned&&last.ruined===r.ruined&&JSON.stringify(last.values)===JSON.stringify(r.values);if(same)continue;r.id=++m.serial;m.snapshots.push(r);}trim(m,'snapshots',L.snapshots);
 }
 return m;
}
const fields=(o,keys)=>plain(o)&&Object.keys(o).sort().join('|')===keys.split(' ').sort().join('|');
export function restoreCampaignMemory(raw,s){
 if(raw===undefined)return createCampaignMemory(s);
 const fail=()=>{throw Error('Invalid campaign memory. Start a new life rather than treating an invalid history as current facts.');};
 const time=x=>finite(x)&&x<=now(s),integer=x=>Number.isSafeInteger(x)&&x>=0;
 if(!fields(raw,'version coverageStartedAt nextEventAt nextSnapshotAt serial snapshots events cursors archive')||raw.version!==1||!time(raw.coverageStartedAt)||!integer(raw.serial)||!finite(raw.nextEventAt)||raw.nextEventAt<raw.coverageStartedAt||raw.nextEventAt>now(s)+L.eventSeconds||!finite(raw.nextSnapshotAt)||raw.nextSnapshotAt<raw.coverageStartedAt||raw.nextSnapshotAt>now(s)+L.snapshotSeconds||!Array.isArray(raw.snapshots)||raw.snapshots.length>L.snapshots||!Array.isArray(raw.events)||raw.events.length>L.events||!fields(raw.cursors,sources.join(' '))||!fields(raw.archive,'snapshots events throughAt')||!integer(raw.archive.snapshots)||!integer(raw.archive.events)||raw.archive.throughAt!==null&&!time(raw.archive.throughAt))fail();
 const eventKeys=new Set(),ids=new Set(),check=r=>{if(!integer(r.id)||r.id===0||r.id>raw.serial||ids.has(r.id)||!regionAllowed(s,r.regionId)||!time(r.recordedAt)||r.recordedAt<raw.coverageStartedAt)fail();ids.add(r.id);};
 let prior=raw.coverageStartedAt;for(const r of raw.snapshots){if(!fields(r,'id regionId name recordedAt observedAt receivedAt current owned ruined values')||!safeText(r.name)||!time(r.observedAt)||!time(r.receivedAt)||r.observedAt>r.receivedAt||r.receivedAt>r.recordedAt||typeof r.current!=='boolean'||![null,true,false].includes(r.owned)||![null,true,false].includes(r.ruined)||!fields(r.values,valueKeys.join(' '))||Object.values(r.values).some(v=>v!==null&&(!finite(v)||v>1e24))||r.recordedAt<prior)fail();check(r);prior=r.recordedAt;}
 prior=raw.coverageStartedAt;for(const r of raw.events){if(!fields(r,'id source sourceId at regionId kind subject detail metrics recordedAt')||!sources.includes(r.source)||!safeText(r.sourceId,240)||!time(r.at)||r.at<raw.coverageStartedAt||r.at>r.recordedAt||!kinds[r.source].includes(r.kind)||requiredMetrics[r.source].some(k=>!finite(r.metrics?.[k]))||!safeText(r.subject,100)||!safeText(r.detail,240)||!plain(r.metrics)||Object.keys(r.metrics).some(k=>!metricKeys.includes(k))||Object.values(r.metrics).some(v=>!finite(v)||v>1e24)||r.recordedAt<prior)fail();const key=r.source+':'+r.sourceId+':'+r.at;if(eventKeys.has(key))fail();eventKeys.add(key);check(r);prior=r.recordedAt;}
 for(const c of Object.values(raw.cursors))if(!fields(c,'at ids')||!time(c.at)||c.at<raw.coverageStartedAt||!Array.isArray(c.ids)||c.ids.length>L.cursorIds||new Set(c.ids).size!==c.ids.length||c.ids.some(id=>!safeText(id,240)))fail();
 if(raw.serial!==raw.snapshots.length+raw.events.length+raw.archive.snapshots+raw.archive.events||((raw.archive.events+raw.archive.snapshots>0)!==(raw.archive.throughAt!==null)))fail();
 const native=candidates(s);
 for(const r of raw.events){const c=raw.cursors[r.source];if(r.at>c.at||r.at===c.at&&!c.ids.includes(r.sourceId))fail();const found=native[r.source].find(x=>x.sourceId===r.sourceId&&x.at===r.at);if(found&&['regionId','kind','subject','detail','metrics'].some(k=>JSON.stringify(found[k])!==JSON.stringify(r[k])))fail();}
 // A compacted native row is not required to reappear: the bounded copied receipt
 // remains historical evidence only and can never authorize an action or credit.
 return copy(raw);
}
function publicationRegion(p,key){if(!p.evidence)return false;return key.startsWith('theater:')?p.evidence.theaterId===key.slice(8):p.evidence.eventSiteId===key.slice(5)||p.evidence.proof?.sourceSiteId===key.slice(5);}
function exactLink(p,r){const e=p.evidence;if(!e)return false;return e.id===r.sourceId||e.id===`${e.eventKind}:${r.sourceId}:${r.at}`||e.proof?.receiptId===r.sourceId;}
export function campaignMemoryView(s,{regionId=null,at=null}={}){
 const m=s.campaignMemory;if(!m)return {visible:false};const regions=new Map();for(const r of m.snapshots)regions.set(r.regionId,{id:r.regionId,name:r.name});for(const r of m.events)if(!regions.has(r.regionId))regions.set(r.regionId,{id:r.regionId,name:r.regionId.startsWith('site:')?rows(s.sites).find(t=>'site:'+t.id===r.regionId)?.name||'Recorded place':'Recorded theater'});
 const selected=regions.has(regionId)?regionId:regions.has('site:'+s.selectedSite)?'site:'+s.selectedSite:regions.keys().next().value||null;
 const snapshots=m.snapshots.filter(r=>r.regionId===selected),times=[...new Set([...snapshots.map(r=>r.recordedAt),...m.events.filter(r=>r.regionId===selected).map(r=>r.recordedAt),now(s)])].sort((a,b)=>a-b),chosen=finite(at)?Math.min(at,times.at(-1)??now(s)):times.at(-1)??now(s);
 const snapshotRow=snapshots.findLast(r=>r.recordedAt<=chosen)||null,events=m.events.filter(r=>r.regionId===selected&&r.recordedAt<=chosen).slice(-12).reverse(),pubs=rows(s.worldNews?.publications);
 return {visible:true,coverageStartedAt:m.coverageStartedAt,archive:copy(m.archive),regions:[...regions.values()],regionId:selected,at:chosen,times,snapshot:snapshotRow?copy(snapshotRow):null,previousSnapshot:snapshotRow?copy(snapshots.findLast(r=>r.recordedAt<snapshotRow.recordedAt)||null):null,events:events.map(r=>({...copy(r),publicationIds:pubs.filter(p=>p.publishedAt<=chosen&&exactLink(p,r)).map(p=>p.id)})),news:pubs.filter(p=>p.publishedAt<=chosen&&publicationRegion(p,selected||'')).slice(-8).reverse().map(p=>({id:p.id,headline:p.headline,publishedAt:p.publishedAt})),mapRegions:[...regions.keys()].map(id=>m.snapshots.findLast(r=>r.regionId===id&&r.recordedAt<=chosen)).filter(Boolean).map(copy),historical:true};
}
