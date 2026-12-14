// Actual split-brood reunion and local biological battlefield custody.
// Historical combat losses remain gross; only irrecoverable material enters stats.lost.
const sum=a=>a.reduce((n,x)=>n+x,0), no=reason=>({ok:false,reason,message:reason}), yes=message=>({ok:true,message});
const live=j=>!['completed','cancelled','lost'].includes(j.status);
const group=(s,id)=>s.forces.groups.find(g=>g.id===id),site=(s,id)=>s.sites.find(t=>t.id===id);
const local=(g,id)=>g?.location.kind==='site'&&g.location.siteId===id;
export const createForceRecovery=()=>({version:1,serial:0,jobs:[],remains:[],createdKg:0,recoveredKg:0,ruinedKg:0,pulseSpentKg:0,processingSpentKg:0,fieldSpentKg:0,archived:{recoveredKg:0,ruinedKg:0,pulseSpentKg:0,processingSpentKg:0,fieldSpentKg:0}});
export function forceRecoveryWorkDemands(s){return(s.forces?.recovery?.jobs||[]).filter(j=>live(j)&&['reuniting','digesting'].includes(j.status)).map(j=>({id:j.id,siteId:j.status==='digesting'?j.destinationId:j.siteId,attention:.5,energy:1}));}
export function forceRecoveryFieldAttention(s){return (s.forces?.recovery?.jobs||[]).filter(j=>j.status==='collecting').length*.5;}
export function forceRecoveryFieldGroup(s,g){return (s.forces?.recovery?.jobs||[]).some(j=>j.status==='collecting'&&j.groupIds.includes(g.id));}
export function forceRecoveryHeldKg(s){const r=s.forces?.recovery;return r?sum(r.remains.map(x=>x.kg))+sum(r.jobs.map(j=>j.cargoKg)):0;}
export function forceRecoveryReservations(s){return(s.forces?.recovery?.jobs||[]).filter(live).map(j=>({kind:j.kind==='reunion'?'brood-reunion':'battlefield-recovery',jobId:j.id,reservationId:j.reservationId,siteId:j.siteId,groupIds:[...j.groupIds]}));}
function deposit(s,siteId,kg){if(!(kg>0))return;const r=s.forces.recovery;let x=r.remains.find(x=>x.siteId===siteId);if(!x){x={id:`remains-${siteId}`,siteId,kg:0,createdKg:0,firstAt:s.elapsed,lastAt:s.elapsed};r.remains.push(x);}x.kg+=kg;x.createdKg+=kg;x.lastAt=s.elapsed;}
export function captureLocalForceCasualty(s,g,lostKg,armorKg=0){
 if(g.actorId!=='player'||g.hiddenSourceId||g.location.kind!=='site'||!site(s,g.location.siteId))return 0;
 const r=s.forces.recovery ||=createForceRecovery(),held=Math.max(0,lostKg-armorKg)*.8;
 r.createdKg+=held;deposit(s,g.location.siteId,held);return held;
}
function compact(r){while(r.jobs.length>64){const i=r.jobs.findIndex(j=>!live(j));if(i<0)break;const j=r.jobs.splice(i,1)[0];r.archived.recoveredKg+=j.recoveredKg;r.archived.ruinedKg+=j.wasteKg+j.lostCargoKg;r.archived.pulseSpentKg+=j.costKg;r.archived.processingSpentKg+=j.processingFuelKg;r.archived.fieldSpentKg+=j.collectionFuelKg;}}
function rows(s,p){return Array.isArray(p.groupIds)?p.groupIds.map(id=>group(s,id)):[];}
export function forceRecoveryQuote(s,action,p={},api={}){
 const gs=rows(s,p),r=s.forces?.recovery||createForceRecovery();
 if(!['brood-reunite','battlefield-recover'].includes(action))return null;
 if(s.ending||s.event)return no('Resolve the current decision first.');
 if(r.jobs.filter(live).length>=16)return no('Finish or stop an existing recovery commitment first.');
 if(gs.length<2||gs.length>4||gs.some(g=>!g)||new Set(p.groupIds).size!==gs.length)return no('Choose distinct actual groups.');
 const from=site(s,p.siteId),reason=gs.map(g=>api.groupReason?.(s,g)||(!local(g,p.siteId)?'Every assigned body must have arrived at the same place.':'')).find(Boolean);
 if(reason)return no(reason);if(!from?.discovered)return no('Choose a known actual place.');
 if(gs.some(g=>g.hiddenSourceId||g.readiness<.35))return no('Use ready ordinary mobile broods, not host-derived composite bodies.');
 if(action==='brood-reunite'){
  const why=api.nurseryReason?.(s,from);if(why)return no(why);
  if(!gs[0].broodId||gs.some(g=>g.broodId!==gs[0].broodId||g.formId!==gs[0].formId||g.adaptation?.id!==gs[0].adaptation?.id))return no('Reunite split siblings with the same form and material adaptation. Different broods cannot fuse.');
  const count=sum(gs.map(g=>g.capital.length)),food=sum(gs.map(g=>g.biomass)),capitalKg=sum(gs.map(g=>sum(g.capital))),costKg=Math.max(.1,capitalKg*.01);
  if(count>(api.bodyLimit||2000)||food>10000)return no('The combined brood exceeds the actual formation or carried-food limit.');
  if(from.biomass+1e-9<costKg)return no(`Keep ${costKg.toFixed(2)} kg in this nursery for the reunion pulse.`);
  return {ok:true,kind:'reunion',costKg,duration:20,attention:.5,energy:1,capitalKg,foodKg:food,count,readiness:Math.min(...gs.map(g=>g.readiness)),attentionBefore:sum(gs.map(g=>.25+.05*Math.log2(g.capital.length))),attentionAfter:.25+.05*Math.log2(count),groupIds:[...p.groupIds],siteId:p.siteId,destinationId:p.siteId,rawKg:0,warning:'Separate orders are lost. The joined brood takes the lowest surviving readiness; no body heals or regrows. Normal maintenance and shared work still apply.'};
 }
 if(gs.length!==2)return no('Choose one collector and one distinct defensive escort.');
 const [collector,escort]=gs,destination=site(s,p.destinationId),remains=r.remains.find(x=>x.id===p.remainsId&&x.siteId===from.id);
 if(!(api.collectionCapacity?.(collector)>0)||!(api.defense?.(escort)>0))return no('Assign a transport-capable collector first and a defensive escort second.');
 if(!destination)return no('Choose an actual nursery destination.');const why=api.nurseryReason?.(s,destination);if(why)return no(why);
 if(destination.id!==from.id){const why=api.movePairReason?.(s,gs,destination);if(why)return no(why);}
 const rawKg=p.amountKg;if(!Number.isFinite(rawKg)||rawKg<=0||!remains||rawKg>remains.kg+1e-9)return no('Choose a positive load from the actual unclaimed remains.');
 if(rawKg>api.collectionCapacity(collector)+1e-9)return no('This load exceeds the collector’s real carrying capacity.');
 const costKg=Math.max(.1,rawKg*.02),collectionSeconds=20/Math.min(...gs.map(g=>g.readiness)),maintenanceKg=gs.map(g=>.01*api.upkeep(g)*collectionSeconds);if(collector.biomass+1e-9<costKg+.2+maintenanceKg[0]+(destination.id===from.id?0:api.passageReserve(collector)))return no('Provision the collector for its pulse, collection work, current-readiness upkeep and actual return passage.');if(escort.biomass+1e-9<maintenanceKg[1])return no('Provision the escort for its own upkeep throughout collection.');
 return {ok:true,kind:'recovery',costKg,duration:20,attention:.5,energy:1,groupIds:[...p.groupIds],siteId:from.id,destinationId:destination.id,rawKg,remainsId:remains.id,collectionSeconds,collectionMaintenanceKg:sum(maintenanceKg),travelSeconds:destination.id===from.id?0:Math.max(...gs.map(g=>api.travelDuration(g))),expectedReserveKg:rawKg*.75,processingFuelKg:rawKg*.03,collectionFuelKg:.2,warning:'Dead raw tissue is not spendable reserve. Collect, physically return, then process at the nursery. Yield is 75%; processing spends additional local food. Combat and travel risks continue; stopping never refunds paid fuel.'};
}
export function forceRecoveryAction(s,action,p={},api={}){
 const r=s.forces.recovery ||=createForceRecovery();
 if(action==='force-recovery-stop'){
  const j=r.jobs.find(j=>j.id===p.id&&live(j));if(!j)return no('This commitment has already ended.');
  if(j.status==='transporting'){j.stopRequested=true;return yes('Processing cancelled. Bodies finish their current paid physical passage; raw cargo is left at arrival, not refunded or teleported.');}
  finish(s,j,'cancelled',api);return yes('Remaining work stopped. Paid fuel stays spent; held raw tissue remains at its actual place.');
 }
 const q=forceRecoveryQuote(s,action,p,api);if(!q)return null;if(!q.ok)return q;
 const id=`recovery-${r.serial+1}`,reservation=api.reserve(s,{kind:q.kind==='reunion'?'brood-reunion':'battlefield-recovery',jobId:id,siteId:q.siteId,groupIds:q.groupIds});if(!reservation.ok)return reservation;
 r.serial++;const payer=q.kind==='reunion'?site(s,q.siteId):group(s,q.groupIds[0]);payer.biomass-=q.costKg;s.stats.spent+=q.costKg;r.pulseSpentKg+=q.costKg;
 if(q.kind==='recovery')r.remains.find(x=>x.id===q.remainsId).kg-=q.rawKg;
 const j={id,kind:q.kind,groupIds:q.groupIds,siteId:q.siteId,destinationId:q.destinationId,reservationId:reservation.reservationId,status:q.kind==='reunion'?'reuniting':'collecting',startedAt:s.elapsed,endedAt:null,progress:0,duration:20,costKg:q.costKg,cargoKg:q.rawKg,initialRawKg:q.rawKg,processedKg:0,recoveredKg:0,wasteKg:0,processingFuelKg:0,collectionFuelKg:0,stopRequested:false,reason:'',initialReadiness:Math.min(...q.groupIds.map(id=>group(s,id).readiness)),initialCapitalKg:sum(q.groupIds.map(id=>sum(group(s,id).capital))),returnedRawKg:0,lostCargoKg:0};
 r.jobs.push(j);compact(r);return {ok:true,message:q.kind==='reunion'?'Split siblings begin their paid reunion.':'The actual dead tissue is reserved to the collector at this battlefield.',jobId:id};
}
function finish(s,j,status,api,reason=''){
 if(j.cargoKg>0){const g=group(s,j.groupIds[0]);if(j.status==='collecting')deposit(s,j.siteId,j.cargoKg);else if(j.status==='digesting')deposit(s,j.destinationId,j.cargoKg);else if(local(g,j.destinationId))deposit(s,j.destinationId,j.cargoKg);else if(local(g,j.siteId))deposit(s,j.siteId,j.cargoKg);else{s.forces.recovery.ruinedKg+=j.cargoKg;s.stats.lost+=j.cargoKg;j.lostCargoKg+=j.cargoKg;}if(j.status==='collecting'||j.status==='digesting'||g?.location.kind==='site')j.returnedRawKg+=j.cargoKg;j.cargoKg=0;}
 j.status=status;j.endedAt=s.elapsed;j.reason=reason;api.release(s,j.reservationId);
}
export function tickForceRecovery(s,forecast,dt,api={}){
 const r=s.forces?.recovery;if(!r||s.ending||!(dt>0))return;
 for(const j of r.jobs.filter(live)){
  const gs=j.groupIds.map(id=>group(s,id));if(gs[0]?.capital.length&&j.kind==='recovery'&&j.status!=='digesting'&&j.cargoKg>api.collectionCapacity(gs[0])){const excess=j.cargoKg-api.collectionCapacity(gs[0]);j.cargoKg-=excess;if(gs[0].location.kind==='site'){deposit(s,gs[0].location.siteId,excess);j.returnedRawKg+=excess;}else{r.ruinedKg+=excess;s.stats.lost+=excess;j.lostCargoKg+=excess;}j.reason='Reduced surviving carrying capacity forced excess raw tissue to be left or lost along the passage.';}if(j.status==='transporting'&&gs[0]?.capital.length&&gs.slice(1).some(g=>!g||!g.capital.length)){j.stopRequested=true;if(local(gs[0],j.destinationId))finish(s,j,'cancelled',api,'Escort lost; surviving carrier left its raw load at arrival.');continue;}if(gs.some(g=>!g||!g.capital.length)){finish(s,j,'lost',api,'An assigned body was lost; uncarried material stayed at the battlefield, carried material was destroyed.');continue;}
  
  if(j.status==='transporting'){
   if(gs.every(g=>local(g,j.destinationId))){if(j.stopRequested)finish(s,j,'cancelled',api);else{j.status='digesting';j.progress=0;}}continue;
  }
  const location=j.status==='digesting'?j.destinationId:j.siteId;if(gs.some(g=>!local(g,location))){finish(s,j,'cancelled',api,'Assigned bodies left the work site.');continue;}
  if(j.kind==='reunion'||j.status==='digesting'){const why=api.nurseryReason(s,site(s,location));if(why){j.reason=why;continue;}}
  const maintained=gs.every(g=>api.supplied(s,g,forecast,j));const factor=Math.min(1,Math.max(0,(j.status==='collecting'?api.fieldWorkFactor?.(s,j.id,forecast):api.workFactor?.(s,j.id,forecast))||0));
  j.reason=!maintained?'Assigned bodies need actual maintenance.':factor<=0?'Shared attention or work is fully committed elsewhere.':'';if(!maintained||factor<=0)continue;
  let work=dt*factor*Math.min(...gs.map(g=>g.readiness));if(j.status==='collecting'){work=Math.min(work,j.duration-j.progress,gs[0].biomass/.01);const fuel=work*.01;gs[0].biomass-=fuel;j.collectionFuelKg+=fuel;r.fieldSpentKg+=fuel;s.stats.spent+=fuel;if(!(work>0)&&j.progress<j.duration){j.reason='The collector needs carried food for field work.';continue;}}
  if(j.status==='digesting'){
   const bank=site(s,location),raw=Math.min(j.cargoKg,work,bank.biomass/.03);if(!(raw>0)){j.reason='The nursery needs reserve for processing fuel.';continue;}
   const fuel=raw*.03,yieldKg=raw*.75,waste=raw-yieldKg;bank.biomass-=fuel;bank.biomass+=yieldKg;s.stats.spent+=fuel;s.stats.lost+=waste;r.processingSpentKg+=fuel;r.recoveredKg+=yieldKg;r.ruinedKg+=waste;j.processingFuelKg+=fuel;j.processedKg+=raw;j.recoveredKg+=yieldKg;j.wasteKg+=waste;j.cargoKg-=raw;
   if(j.cargoKg<1e-9){j.cargoKg=0;finish(s,j,'completed',api);}continue;
  }
  j.progress=Math.min(j.duration,j.progress+work);if(j.progress<j.duration)continue;
  if(j.kind==='reunion'){
   const target=gs[0];target.capital=gs.flatMap(g=>g.capital);target.biomass=sum(gs.map(g=>g.biomass));target.readiness=Math.min(j.initialReadiness,...gs.map(g=>g.readiness));if(target.adaptation)target.adaptation.investment=sum(gs.map(g=>g.adaptation.investment));
   const removed=new Set(gs.slice(1).map(g=>g.id));s.forces.groups=s.forces.groups.filter(g=>!removed.has(g.id));finish(s,j,'completed',api);continue;
  }
  if(j.siteId===j.destinationId){j.status='digesting';j.progress=0;continue;}
  const to=site(s,j.destinationId),reason=api.movePairReason(s,gs,to,j.reservationId);if(reason){j.reason=reason;continue;}
  // Both routes were revalidated immediately before any move. No time advances between them.
  for(const g of gs){const result=api.move(s,g,to,j.reservationId);if(!result.ok)throw Error('A validated recovery passage refused.');}
  j.status='transporting';j.reason='';
 }
}
export function forceRecoveryView(s,api={}){
 const r=s.forces?.recovery||createForceRecovery(),localGroups=s.forces.groups.filter(g=>g.actorId==='player'&&g.location.kind==='site');
 const offers=[];
 for(const g of localGroups){const sibling=localGroups.find(x=>x.id!==g.id&&x.broodId&&x.broodId===g.broodId&&x.location.siteId===g.location.siteId);if(sibling&&g.id<sibling.id){const p={siteId:g.location.siteId,groupIds:[g.id,sibling.id]};offers.push({action:'brood-reunite',payload:p,quote:forceRecoveryQuote(s,'brood-reunite',p,api)});}}
 for(const x of r.remains.filter(x=>x.kg>0&&site(s,x.siteId)?.discovered)){
  const collectors=localGroups.filter(g=>local(g,x.siteId)&&api.collectionCapacity(g)>0),escorts=localGroups.filter(g=>local(g,x.siteId)&&api.defense(g)>0);
  for(const collector of collectors.slice(0,4))for(const escort of escorts.filter(g=>g.id!==collector.id).slice(0,3))for(const t of s.sites.filter(t=>(t.id===x.siteId||site(s,x.siteId).neighbors.includes(t.id))&&!api.nurseryReason(s,t)).slice(0,3)){
   const p={siteId:x.siteId,destinationId:t.id,groupIds:[collector.id,escort.id],remainsId:x.id,amountKg:Math.min(x.kg,api.collectionCapacity(collector))};offers.push({action:'battlefield-recover',payload:p,quote:forceRecoveryQuote(s,'battlefield-recover',p,api)});
  }
 }
 return {heldRawKg:forceRecoveryHeldKg(s),remains:structuredClone(r.remains.filter(x=>site(s,x.siteId)?.discovered)),jobs:structuredClone(r.jobs.slice(-24)),offers:offers.slice(0,48),groupNames:Object.fromEntries(localGroups.map(g=>[g.id,`${api.groupName?.(g)||g.formId} · ${g.id.slice(1)}`])),siteNames:Object.fromEntries(s.sites.filter(t=>t.discovered).map(t=>[t.id,t.name]))};
}
export function restoreForceRecovery(raw,s){
 if(raw===undefined)return createForceRecovery();
 const fail=()=>{throw Error('The brood reunion and battlefield material memory is malformed.');};
 const shape=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join('|')!==[...keys].sort().join('|'))fail();};
 const num=(v,min=0,max=1e15)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)fail();};
 const base=createForceRecovery();shape(raw,Object.keys(base));if(raw.version!==1||!Number.isInteger(raw.serial)||raw.serial<0)fail();
 for(const k of ['createdKg','recoveredKg','ruinedKg','pulseSpentKg','processingSpentKg','fieldSpentKg'])num(raw[k]);
 shape(raw.archived,['recoveredKg','ruinedKg','pulseSpentKg','processingSpentKg','fieldSpentKg']);for(const v of Object.values(raw.archived))num(v);
 if(!Array.isArray(raw.jobs)||raw.jobs.length>80||!Array.isArray(raw.remains)||raw.remains.length>s.sites.length)fail();
 const seen=new Set();for(const x of raw.remains){shape(x,['id','siteId','kg','createdKg','firstAt','lastAt']);if(!site(s,x.siteId)||x.id!==`remains-${x.siteId}`||seen.has(x.id))fail();seen.add(x.id);num(x.kg);num(x.createdKg,x.kg);num(x.firstAt,0,s.elapsed);num(x.lastAt,x.firstAt,s.elapsed);}
 const reserved=new Set();for(const j of raw.jobs){shape(j,['id','kind','groupIds','siteId','destinationId','reservationId','status','startedAt','endedAt','progress','duration','costKg','cargoKg','initialRawKg','processedKg','recoveredKg','wasteKg','processingFuelKg','collectionFuelKg','stopRequested','reason','initialReadiness','initialCapitalKg','returnedRawKg','lostCargoKg']);
  if(!/^recovery-[1-9]\d*$/.test(j.id)||Number(j.id.slice(9))>raw.serial||seen.has(j.id)||!['reunion','recovery'].includes(j.kind)||!site(s,j.siteId)||!site(s,j.destinationId)||!Array.isArray(j.groupIds)||j.groupIds.length<2||j.groupIds.length>4||new Set(j.groupIds).size!==j.groupIds.length||j.groupIds.some(id=>typeof id!=='string'||!/^g[1-9]\d*$/.test(id)))fail();seen.add(j.id);
  if(!['reuniting','collecting','transporting','digesting','completed','cancelled','lost'].includes(j.status)||typeof j.stopRequested!=='boolean'||typeof j.reason!=='string'||j.reason.length>1000||typeof j.reservationId!=='string')fail();
  num(j.startedAt,0,s.elapsed);if(live(j)){if(j.endedAt!==null)fail();}else num(j.endedAt,j.startedAt,s.elapsed);
  for(const k of ['progress','costKg','cargoKg','initialRawKg','processedKg','recoveredKg','wasteKg','processingFuelKg','collectionFuelKg','initialCapitalKg','returnedRawKg','lostCargoKg'])num(j[k]);num(j.initialReadiness,0,1);if(j.collectionFuelKg>.2+1e-8||j.kind==='reunion'&&j.collectionFuelKg!==0)fail();if(j.status==='collecting'&&Math.abs(j.collectionFuelKg-j.progress*.01)>1e-8)fail();if(j.duration!==20||j.progress>20||j.costKg<.1)fail();
  if(Math.abs(j.processedKg-j.recoveredKg-j.wasteKg)>Math.max(1e-7,j.processedKg*1e-10)||Math.abs(j.processingFuelKg-j.processedKg*.03)>1e-7||Math.abs(j.cargoKg+j.processedKg+j.returnedRawKg+j.lostCargoKg-j.initialRawKg)>1e-7||!live(j)&&j.cargoKg!==0)fail();
  if(Math.abs(j.recoveredKg-j.processedKg*.75)>1e-7||Math.abs(j.wasteKg-j.processedKg*.25)>1e-7||Math.abs(j.costKg-Math.max(.1,j.kind==='reunion'?j.initialCapitalKg*.01:j.initialRawKg*.02))>1e-7)fail();
  if(j.kind==='reunion'&&(j.siteId!==j.destinationId||j.initialRawKg!==0||j.cargoKg!==0||j.processedKg!==0||['collecting','transporting','digesting'].includes(j.status)))fail();
  if(j.kind==='recovery'&&(j.groupIds.length!==2||j.status==='reuniting'||j.initialRawKg<=0||j.destinationId!==j.siteId&&!site(s,j.siteId).neighbors.includes(j.destinationId)))fail();
  if(live(j)){
   const r=s.forces.reservations.find(r=>r.id===j.reservationId);if(!r||Math.abs(r.initialCapital-j.initialCapitalKg)>1e-7||r.jobId!==j.id||r.kind!==(j.kind==='reunion'?'brood-reunion':'battlefield-recovery')||r.siteId!==j.siteId||JSON.stringify(r.groupIds)!==JSON.stringify(j.groupIds))fail();
   for(const id of j.groupIds){if(reserved.has(id))fail();reserved.add(id);const g=group(s,id);if(!g){if(j.status==='transporting'&&j.stopRequested&&id!==j.groupIds[0])continue;fail();}if(g.actorId!=='player'||g.operationId||g.hiddenSourceId)fail();if(j.status==='transporting'){if(!(local(g,j.destinationId)||g.location.kind==='travel'&&g.location.from===j.siteId&&g.location.to===j.destinationId))fail();}else if(!local(g,j.status==='digesting'?j.destinationId:j.siteId))fail();}
   if(j.kind==='reunion'){const gs=j.groupIds.map(id=>group(s,id));if(!gs[0].broodId||gs.some(g=>g.broodId!==gs[0].broodId||g.formId!==gs[0].formId||g.adaptation?.id!==gs[0].adaptation?.id))fail();}
  }
 }
 for(const [key,jobValue] of [['recoveredKg',j=>j.recoveredKg],['ruinedKg',j=>j.wasteKg+j.lostCargoKg],['pulseSpentKg',j=>j.costKg],['processingSpentKg',j=>j.processingFuelKg],['fieldSpentKg',j=>j.collectionFuelKg]])if(Math.abs(raw[key]-raw.archived[key]-sum(raw.jobs.map(jobValue)))>Math.max(1e-7,raw[key]*1e-10))fail();
 const held=sum(raw.remains.map(x=>x.kg))+sum(raw.jobs.map(j=>j.cargoKg));if(Math.abs(raw.createdKg-held-raw.recoveredKg-raw.ruinedKg)>Math.max(1e-6,raw.createdKg*1e-10))fail();
 return structuredClone(raw);
}
