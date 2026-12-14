import { CREATURES } from './content.js';
import { LATE_CREATURES } from './late-content.js';
import { earthSiteForState } from './earth-setting.js';
import { regionalOccupationSupport } from './region-scale.js';
import { dominionOccupation, dominionIndustry, dominionBiomassDemand, dominionProtectedPassageReason } from './dominion.js';
import { DOMINION_JURISDICTION_NAMES as NAMES, DOMINION_CAMPAIGN_METHODS as METHODS, DOMINION_CAMPAIGN_TERMS as TERMS, DOMINION_CAMPAIGN_STAGES as STAGES } from './dominion-campaigns-content.js';
const PREFIX='jurisdiction-', rows=x=>Array.isArray(x)?x:[], at=(s,id)=>rows(s.sites).find(t=>t.id===id), now=s=>s.elapsed||0;
const bad=reason=>({ok:false,reason,message:reason}), owned=(s,t)=>t?.owned&&!t.ruined&&t.health>0&&t.owner!=='sibling'&&!rows(s.campaign?.daughters).some(d=>['entrusted','independent'].includes(d.status||'entrusted')&&rows(d.holdings||[d.siteId]).includes(t.id));
const visible=(s,id,api)=>!!at(s,id)?.discovered&&api.nativeTargetVisible?.(s,id)===true;
const campaigns=s=>rows(s.dominionCampaigns?.campaigns), record=(s,id)=>campaigns(s).find(c=>c.id===id);
const operation=(s,id)=>rows(s.forces?.operations).find(o=>o.id===id);
const active=o=>['moving','fighting','holding'].includes(o?.status);
const same=(a,b)=>!!a&&!!b&&['service','extraction','autonomy'].every(k=>a[k]===b[k]);
const population=(s,t)=>Math.max(0,t?.population||0);
export const createDominionCampaigns=(s={})=>({version:1,serial:0,createdAt:now(s),lastTickAt:now(s),campaigns:[]});
/** No extra persons or authority are created by grouping these disjoint sites. */
export function dominionJurisdictions(s){
 const result=new Map();
 for(const t of rows(s.sites))for(const id of earthSiteForState(s,t.id)?.authorityIds||[]){if(!NAMES[id])continue;if(!result.has(id))result.set(id,{authorityId:id,name:NAMES[id],siteIds:[]});result.get(id).siteIds.push(t.id);}
 return [...result.values()].map(j=>({...j,scope:'Only the represented holdings; not sovereignty over unmodeled national territory.'}));
}
function protectedDeparture(s,id){
 const region=`site:${id}`;
 return rows(s.regionalTransport?.orders).some(o=>o.kind==='evacuate'&&(o.fromId===region||o.toId===region)&&!['cancelled','complete','completed'].includes(o.status))||rows(s.regionalTransport?.voyages).some(v=>(v.fromId===region||v.toId===region)&&v.people>0)||rows(s.settlements?.programs).some(p=>p.siteId===id&&['building','active','breached'].includes(p.status));
}
function campaignGuard(s,c,p,api){
 if(s.ending)return 'This life has ended.';
 if(s.event||s.lifeStory?.pending)return 'Resolve the current decision first.';
 if(!s.dominionCampaigns)return 'The jurisdiction campaign record is unavailable.';
 if(!api.nativeAction||!api.nativeQuote)return 'The native campaign controls are unavailable.';
 if(c?.abandonedAt!==null&&c)return 'This campaign was withdrawn. Its existing occupations and service obligations remain.';
 if(p.siteId&&(!c?.siteIds.includes(p.siteId)||!visible(s,p.siteId,api)))return 'Choose a represented holding with a current local report.';
 return '';
}
const stageWon=(s,c,kind)=>c.bindings.some(b=>b.kind===kind&&b.family==='operation'&&operation(s,b.nativeId)?.status==='won');
const pending=(s,c,id)=>c.bindings.some(b=>b.siteId===id&&(b.family==='operation'?active(operation(s,b.nativeId)):b.status==='funded'&&rows(s.dominion?.jobs).some(j=>j.id===b.nativeId)));
function administrativeReceipt(s,c,id){return c.bindings.filter(b=>b.siteId===id&&b.family==='dominion'&&b.status==='completed'&&['protected','command','accept'].includes(b.kind)&&same(s.dominion?.regions?.[id],b.terms)&&(b.kind==='accept'?!dominionOccupation(s,id):dominionOccupation(s,id)?.establishedAt===b.occupationAt)).at(-1);}
function supplied(s,t,f){
 const r=f?.siteRates?.[t.id],terms=s.dominion?.regions?.[t.id],o=dominionOccupation(s,t),quota=s.hungerSovereignty?.tributes?.[t.id],administration=rows(s.coexistenceOccupation?.sites).filter(a=>a.siteId===t.id&&a.occupationAt===o?.establishedAt).at(-1);
 return owned(s,t)&&population(s,t)>0&&t.industry>0&&t.health>=.8&&r?.service>=.999&&r.maintenanceFactor>=.999&&(r.dominionUpkeep??r.dominionSupport??0)+1e-9>=dominionBiomassDemand(s,t)&&!terms?.serviceBreached&&!(quota?.active&&quota.arrears>0)&&!(administration?.neglectSeconds>=60)&&(!o||o.resistance<=60&&regionalOccupationSupport(s,t).supplied);
}
function standing(s,c,f){
 if(c.abandonedAt!==null)return {stage:'abandoned',reason:'Withdrawal does not release native occupations, cancel paid work, or erase civilian obligations.'};
 if(!stageWon(s,c,'staging'))return {stage:'staging',reason:'The paid defense interval at the actual staging body must finish; it does not capture the destination.'};
 if(c.method==='isolation'&&!stageWon(s,c,'isolation'))return {stage:'isolation',reason:'Disrupt a real committed project at the approach with supplied native combat. No project means this method cannot proceed; change strategy.'};
 const approach=at(s,c.approachId);
 if(population(s,approach)>0&&!dominionOccupation(s,approach)&&!administrativeReceipt(s,c,approach.id))return {stage:'approach',reason:'Secure the named approach. A port does not grant the rest of a country.'};
 for(const id of c.siteIds){const t=at(s,id);if(population(s,t)<=0)continue;if(!dominionOccupation(s,t)&&!administrativeReceipt(s,c,id))return {stage:'expansion',reason:'Independent represented holdings still retain authority. Existing external institutions and other national territory remain outside this campaign.'};}
 const inhabited=c.siteIds.filter(id=>population(s,at(s,id))>0);
 if(!inhabited.length)return {stage:'interrupted',reason:'No independently living local subjects remain. Tissue, stored assets and surviving external institutions are not a governed tax base.'};
 if(inhabited.some(id=>!administrativeReceipt(s,c,id)))return {stage:'administration',reason:'Choose protected local rule, direct command, or paid restoration followed by a genuinely accepted civic concession at each surviving holding.'};
 if(inhabited.some(id=>!supplied(s,at(s,id),f)))return {stage:'interrupted',reason:'Supply, garrison, productive work, or current services are interrupted. Lower extraction, repair damage, provision bodies, or negotiate restoration; previous work remains recorded.'};
 return {stage:c.sustained>=180?'settled':'continuity',reason:c.sustained>=180?'The represented administrations currently sustain their obligations. Coercion is not consent.':'Maintain all represented services together for 180 supplied seconds; completed construction alone is insufficient.'};
}
function specFor(s,c,kind,p){
 if(kind==='advance'){
  if(c.method==='isolation'&&!stageWon(s,c,'isolation'))return {action:'operation',payload:{kind:'contest',sourceId:p.sourceId,siteId:c.approachId,groupIds:p.groupIds,support:p.support??120},binding:'isolation'};
  if(c.method==='submission')return {action:'dominion-appropriate',payload:{siteId:p.siteId,confirm:p.confirm===true},binding:'capture'};
  return {action:'operation',payload:{kind:'secure',sourceId:p.sourceId,siteId:p.siteId,groupIds:p.groupIds,support:p.support??120},binding:'capture'};
 }
 const occupationAction=(nativeKind,payload,binding=kind)=>({action:`life-coexistence-occupation-${nativeKind}`,payload:{siteId:p.siteId,...payload},binding});
 if(kind==='administer')return occupationAction(({protected:'protect',command:'administer',restoration:'reconcile'})[p.mode],{},p.mode);
 if(kind==='negotiate')return occupationAction('negotiate',{});
 if(kind==='accept')return occupationAction('accept',{offerId:p.offerId});
 if(kind==='repair')return {action:'dominion-repair',payload:{siteId:p.siteId},binding:'repair'};
 if(kind==='inspect')return occupationAction('inspect',{});
 if(['quota','relief','enforce','end-quota'].includes(kind))return occupationAction(kind,{amount:p.amount,confirm:p.confirm===true});
 return null;
}
export function dominionCampaignsActionQuote(s,action,p={},api={}){
 if(typeof action!=='string'||!action.startsWith(PREFIX))return null;
 const kind=action.slice(PREFIX.length),c=record(s,p.id);let reason=campaignGuard(s,c,p,api),spec=null,jurisdiction=null;
 if(!reason&&kind==='open'){
  jurisdiction=dominionJurisdictions(s).find(j=>j.authorityId===p.authorityId);
  if(!jurisdiction||!jurisdiction.siteIds.includes(p.approachId)||!visible(s,p.approachId,api))reason='Choose an actual national authority and its currently observed represented approach.';
  else if(!METHODS[p.method])reason='Choose supplied conquest, real-project isolation, or coerced submission.';
  else if(campaigns(s).length>=32||campaigns(s).some(c=>c.authorityId===p.authorityId&&c.abandonedAt===null))reason='This authority already has an open campaign, or the bounded campaign record is full.';
  else if(!owned(s,at(s,p.sourceId))||!visible(s,p.sourceId,api))reason='Choose a supplied, currently observed staging body under your own command.';
  else if(p.confirm!==true)reason='Explicitly confirm the coercive campaign. Civilian consent and national sovereignty are not awarded.';
  else spec={action:'operation',payload:{kind:'defend',siteId:p.sourceId,sourceId:p.sourceId,groupIds:p.groupIds,support:p.support??120},binding:'staging'};
 }else if(!reason){
  if(!c)reason='Choose an existing jurisdiction campaign.';
  else if(kind==='abandon'){if(p.confirm!==true)reason='Confirm withdrawing the campaign plan; existing occupations and obligations will remain.';else if(c.bindings.some(b=>b.family==='operation'?active(operation(s,b.nativeId)):b.status==='funded'&&rows(s.dominion?.jobs).some(j=>j.id===b.nativeId)))reason='Withdraw active native operations and finish or cancel funded work first.';}
  else if(kind==='stage'){
   if(stageWon(s,c,'staging'))reason='The staging defense is already complete; allocate forces to the actual approach.';
   else if(c.bindings.some(b=>b.kind==='staging'&&active(operation(s,b.nativeId))))reason='Finish or withdraw the existing staging operation first.';
   else if(!owned(s,at(s,p.sourceId))||!visible(s,p.sourceId,api))reason='Choose an actual currently observed staging body under your own command.';
   else if(c.bindings.length>=128)reason='The bounded campaign commitment record is full.';
   else spec={action:'operation',payload:{kind:'defend',siteId:p.sourceId,sourceId:p.sourceId,groupIds:p.groupIds,support:p.support??120},binding:'staging'};
  }
  else if(kind==='method'){if(!METHODS[p.method])reason='Choose a supported campaign method.';}
  else if(c.bindings.length>=128)reason='This campaign’s bounded commitment record is full.';
  else if(!p.siteId||!c.siteIds.includes(p.siteId))reason='Choose one of this campaign’s actual represented holdings.';
  else if(pending(s,c,p.siteId))reason='Finish or cancel this holding’s exact native commitment first.';
  else if(kind==='advance'&&!stageWon(s,c,'staging'))reason='Complete the actual supplied staging defense first.';
  else if(kind==='advance'&&p.confirm!==true)reason='Explicitly confirm this coercive operation.';
  else if(kind==='advance'&&dominionProtectedPassageReason(s,p.siteId))reason='An existing civilian passage or settlement commitment is protected. Complete it or use its lawful withdrawal process; this campaign has no seizure bypass.';
  else if(kind==='advance'&&p.siteId!==c.approachId&&!dominionOccupation(s,c.approachId))reason='Secure and retain the actual approach before expanding.';
  else if(kind==='advance'&&c.method==='isolation'&&!stageWon(s,c,'isolation')&&p.siteId!==c.approachId)reason='The isolation operation belongs to the named approach.';
  else if(kind==='administer'&&!TERMS[p.mode])reason='Choose protected local administration, direct command, or restoration.';
  else if(['administer','inspect','repair','quota','relief','enforce','end-quota'].includes(kind)&&!dominionOccupation(s,p.siteId))reason='This instruction requires an actual local occupation.';
  else if(['negotiate','accept'].includes(kind)&&dominionOccupation(s,p.siteId))reason='Complete paid restoration before requesting free civic agreement.';
  else if(kind==='accept'&&!rows(s.dominion?.offers).some(o=>o.id===p.offerId&&o.siteId===p.siteId))reason='Choose the exact offer from this holding’s independent civic authority.';
  else if(kind==='enforce'&&p.confirm!==true)reason='Confirm paid coercive collection and the native production damage.';
  else if(!['abandon','method'].includes(kind)){spec=specFor(s,c,kind,p);if(!spec)reason='Choose a supported jurisdiction instruction.';}
 }
 const native=!reason&&spec?api.nativeQuote(s,spec.action,spec.payload):null;
 if(!reason&&spec&&!native?.ok)reason=native?.reason||native?.message||'This action is unavailable.';
 return {ok:!reason,reason,message:reason,kind,campaignId:c?.id||null,jurisdiction,nativeAction:spec?.action||null,nativePayload:spec?.payload||null,binding:spec?.binding||null,cost:native?.cost||0,duration:native?.duration||0};
}
export function dominionCampaignsAction(s,action,p={},api={}){
 const q=dominionCampaignsActionQuote(s,action,p,api);if(!q||!q.ok)return q;
 let c=record(s,p.id);
 if(q.kind==='abandon'){c.abandonedAt=now(s);c.sustained=0;return {ok:true,message:'The campaign plan is withdrawn. No people, assets, occupations or service obligations were removed.'};}
 if(q.kind==='method'){c.method=p.method;return {ok:true,message:'Future operations use the new method. Existing paid commitments and protected passages are unchanged.'};}
 const before=new Set(rows(s.dominion?.jobs).map(j=>j.id));
 const result=api.nativeAction(s,q.nativeAction,q.nativePayload);if(!result?.ok)return result||bad('The action could not be carried out.');
 if(q.kind==='open'){
  c={id:`jurisdiction-${++s.dominionCampaigns.serial}`,authorityId:p.authorityId,siteIds:[...q.jurisdiction.siteIds],approachId:p.approachId,sourceId:p.sourceId,method:p.method,startedAt:now(s),lastReviewedAt:now(s),abandonedAt:null,sustained:0,bindings:[]};s.dominionCampaigns.campaigns.push(c);
 }
 if(q.kind==='stage')c.sourceId=p.sourceId;
 const job=rows(s.dominion?.jobs).find(j=>!before.has(j.id));
 if(q.nativeAction==='operation'){
  if(!result.operationId)throw new Error('Jurisdiction work requires the native operation receipt.');
  c.bindings.push({kind:q.binding,family:'operation',nativeId:result.operationId,siteId:q.nativePayload.siteId,startedAt:now(s),completedAt:null,status:'funded',terms:null,occupationAt:null,cost:q.cost});
 }else if(job)c.bindings.push({kind:q.binding,family:'dominion',nativeId:job.id,siteId:job.siteId,startedAt:job.startedAt,completedAt:null,status:'funded',occupationAt:job.occupationAt,terms:['protected','command','accept','inspect'].includes(q.binding)?{...job.terms}:null,cost:job.cost});
 // Offers and quota state remain wholly native. Their current state is read in the account.
 return {...result,campaignId:c.id};
}
export function dominionCampaignsNativeCompleted(s,j){
 if(j.progress+1e-7<j.duration)return;
 for(const c of campaigns(s))for(const b of c.bindings)if(b.family==='dominion'&&b.nativeId===j.id&&b.status==='funded'&&b.siteId===j.siteId&&b.startedAt===j.startedAt&&b.cost===j.cost){b.status='completed';b.completedAt=now(s);}
}
export function dominionCampaignsPinnedOperations(s){return campaigns(s).flatMap(c=>c.bindings.filter(b=>b.family==='operation').map(b=>b.nativeId));}
export function dominionCampaignsTick(s,f={},dt=0,api={}){
 const m=s.dominionCampaigns;if(!m||s.ending||!(dt>0)||now(s)<=m.lastTickAt)return;
 const seconds=Math.min(dt,now(s)-m.lastTickAt);m.lastTickAt=now(s);
 for(const c of campaigns(s)){
  for(const b of c.bindings){if(b.family==='operation'){const o=operation(s,b.nativeId);if(o&&!active(o)&&b.status==='funded'){b.status=o.status==='won'?'completed':'interrupted';b.completedAt=o.endedAt??now(s);}}else if(b.status==='funded'&&!rows(s.dominion?.jobs).some(j=>j.id===b.nativeId)){b.status='interrupted';b.completedAt=now(s);}}
  const prior=standing(s,c,f),duration=Math.min(seconds,Math.max(0,now(s)-c.lastReviewedAt));c.lastReviewedAt=now(s);
  // No retroactive proof from same-tick construction or an unchanged old save.
  const justFinished=c.bindings.some(b=>b.completedAt===now(s));
  c.sustained=['continuity','settled'].includes(prior.stage)&&!justFinished?Math.min(180,c.sustained+duration):0;
 }
}
function siteAccount(s,c,id,f,api){
 const t=at(s,id);if(!visible(s,id,api))return {siteId:id,known:false,name:'Unreceived holding',reason:'Renew current local knowledge.'};
 const o=dominionOccupation(s,t),r=s.dominion?.regions?.[id],industry=dominionIndustry(s,t,api),independentPopulation=population(s,t),receipt=administrativeReceipt(s,c,id);
 return {siteId:id,known:true,name:t.name,authorityIds:[...(earthSiteForState(s,id)?.authorityIds||[])],independentPopulation,occupiedPopulation:o?independentPopulation:0,autonomousPopulation:!o&&receipt?independentPopulation:0,mode:o?(r?.autonomy==='command'?'command':'protected-local'):'independent',coercive:!!o,governed:!!receipt&&independentPopulation>0,supplied:supplied(s,t,f),garrison:o?regionalOccupationSupport(s,t):null,industry,quota:s.hungerSovereignty?.tributes?.[id]?{amount:s.hungerSovereignty.tributes[id].amount,arrears:s.hungerSovereignty.tributes[id].arrears,active:s.hungerSovereignty.tributes[id].active}:null,infrastructure:s.regionalDevelopment?.regions?.[id]?.infrastructure??null,netOperatingRate:Number.isFinite(f?.siteRates?.[id]?.biomassRate)?f.siteRates[id].biomassRate+(f.controlledIncome?.[id]||0)+(f.siteRates[id].importRate||0)-(f.siteRates[id].transfer||0):null,protectedDeparture:protectedDeparture(s,id),serviceArrears:r?.serviceArrears||0,opposition:rows(s.earthPolitics?.demands).filter(d=>d.siteId===id).map(d=>({id:d.id,role:d.role,actorId:d.actorId,observedAt:d.lastObservedAt})),externalResponses:rows(s.earthPolitics?.responses).filter(r=>rows(s.earthPolitics?.demands).some(d=>d.id===r.demandId&&d.siteId===id)).map(r=>({id:r.id,kind:r.kind||'communicated response',actorId:r.actorId,status:'recorded',observedAt:r.createdAt})),reason:independentPopulation<=0?'No independent local tax base remains; surviving assets and external institutions retain their own ledgers.':o?'This is coercive administration, not free consent.':'An independent authority retains the right to refuse.'};
}
export function dominionCampaignsEndingAccount(s,f={},api={}){
 const entries=campaigns(s).map(c=>{const sites=c.siteIds.map(id=>siteAccount(s,c,id,f,api)),known=sites.every(t=>t.known),status=standing(s,c,f),suppliedSites=sites.filter(t=>t.supplied).length;return {id:c.id,authorityId:c.authorityId,name:NAMES[c.authorityId],scope:'Represented holdings only; no claim over unmodeled country, external institutions, or offsite assets.',outcome:!known?'unreceived':status.stage==='abandoned'?'withdrawn':status.stage!=='settled'?'fragmented':sites.every(t=>!t.coercive)?'negotiated-devolution':sites.some(t=>t.mode==='command')?'costly-command-state':'tributary-system',stage:known?status.stage:'unreceived',reason:known?status.reason:'Current jurisdiction conditions have not been received.',suppliedSites,operatingBalance:sites.every(t=>t.known&&t.netOperatingRate!==null)?sites.reduce((n,t)=>n+t.netOperatingRate,0):null,representedSites:c.siteIds.length,occupiedPopulation:sites.reduce((n,t)=>n+(t.occupiedPopulation||0),0),autonomousPopulation:sites.reduce((n,t)=>n+(t.autonomousPopulation||0),0),sites};});
 return {jurisdictions:entries,qualified:entries.some(e=>e.stage==='settled'),summary:entries.length?entries.map(e=>`${e.name}: ${e.stage==='unreceived'?'current reports unavailable':`${e.outcome.replaceAll('-',' ')}; ${e.suppliedSites}/${e.representedSites} supplied represented holdings, ${e.occupiedPopulation.toLocaleString('en-US')} occupied subjects and ${e.autonomousPopulation.toLocaleString('en-US')} independently administered residents${e.operatingBalance===null?'; operating balance unreceived':e.operatingBalance<0?'; reserves declining under current allocations':'; nonnegative current operating balance'}`}.`).join(' ')+' These are represented holdings, not sovereignty over unmodeled countries. Unified tissue is not an autonomous tax base; native service, quota and passage duties remain.':'No jurisdiction campaign has established an imperial settlement.'};
}
const combatForms=new Set([...CREATURES,...LATE_CREATURES].filter(f=>f.defense>0||f.id==='warden').map(f=>f.id));
function freeGroups(s,id){return rows(s.forces?.groups).filter(g=>g.actorId==='player'&&combatForms.has(g.formId)&&g.location?.kind==='site'&&g.location.siteId===id&&!g.operationId&&g.readiness>=.75&&g.biomass>0&&!rows(s.forces?.reservations).some(r=>r.groupIds.includes(g.id))&&!rows(s.forces?.refits).some(r=>r.groupId===g.id)&&!rows(s.projects).some(r=>r.groupId===g.id));}
function campaignActions(s,c,api){
 const actions=[],add=(label,kind,p,confirmation=null)=>{const q=dominionCampaignsActionQuote(s,PREFIX+kind,p,api);actions.push({label,action:PREFIX+kind,payload:p,ok:q?.ok===true,reason:q?.reason||'',cost:q?.cost||0,duration:q?.duration||0,confirmation});};
 if(!stageWon(s,c,'staging')){const source=at(s,c.sourceId),gs=freeGroups(s,c.sourceId);add('Fund another real staging defense','stage',{id:c.id,sourceId:source?.id||s.selectedSite,groupIds:gs.slice(0,1).map(g=>g.id),support:120});}
 const coercion='This supplied operation imposes control, not consent. Existing passage rights cannot be seized by this command.';
 for(const id of c.siteIds){if(!visible(s,id,api))continue;const t=at(s,id),p={id:c.id,siteId:id},o=dominionOccupation(s,t),name=t.name;
  if(!o&&!administrativeReceipt(s,c,id)){
   const source=rows(s.sites).find(t=>t.id===c.sourceId&&owned(s,t)&&(t.id===id||rows(t.neighbors).includes(id)))||rows(s.sites).find(t=>owned(s,t)&&visible(s,t.id,api)&&(t.id===id||rows(t.neighbors).includes(id))&&freeGroups(s,t.id).length);
   const groups=freeGroups(s,source?.id),selected=groups[0]?[groups[0].id]:[];
   add(`${name}: commit one formation from ${source?.name||'a supplied staging body'}`,'advance',{...p,sourceId:source?.id||c.sourceId,groupIds:selected,support:120,confirm:true},coercion);
   if(groups.length>1&&c.method!=='submission')add(`${name}: commit all ${groups.length} free formations; existing garrisons may weaken`,'advance',{...p,sourceId:source.id,groupIds:groups.map(g=>g.id),support:Math.min(2000,Math.max(120,groups.length*40)),confirm:true},coercion);
  }
  if(o){
   add(`${name}: inspect the service and quota return`,'inspect',p);
   add(`${name}: protected local administration, 15% extraction`,'administer',{...p,mode:'protected'});
   add(`${name}: direct command, 65% extraction`,'administer',{...p,mode:'command'},'Impose central command over this real occupation. Reliable services do not create free consent.');
   add(`${name}: restore civic authority with compensation`,'administer',{...p,mode:'restoration'});
   add(`${name}: repair damaged infrastructure`,'repair',p);
   const q=s.hungerSovereignty?.tributes?.[id],amount=Math.max(1,Math.min(500,Math.floor(t.industry*.006*420*.15)));
   add(`${name}: fund a restrained ${amount} kg cycle quota`,'quota',{...p,amount});
   if(q?.arrears>0){add(`${name}: forgive recorded arrears`,'relief',{...p,amount:q.arrears});add(`${name}: enforce actual arrears, damaging production`,'enforce',{...p,confirm:true},'Pay for coercive collection from the real civic treasury. Native enforcement permanently damages industry and raises resistance.');}
   if(q?.active||q?.pending)add(`${name}: end future quotas`,'end-quota',p);
  }else if(c.bindings.some(b=>b.siteId===id&&b.kind==='restoration'&&b.status==='completed')){
   add(`${name}: propose independent extraction terms`,'negotiate',p);
   const offer=rows(s.dominion?.offers).find(o=>o.siteId===id&&o.status==='offered');if(offer)add(`${name}: accept this exact independent counteroffer`,'accept',{...p,offerId:offer.id});
  }
 }
 for(const method of Object.keys(METHODS))if(method!==c.method)add(`Change future approach: ${METHODS[method]}`,'method',{id:c.id,method});
 add('Withdraw campaign plan; keep existing duties','abandon',{id:c.id,confirm:true},'Withdraw only this campaign plan. Existing native occupations, paid commitments and civilian duties remain.');
 return actions;
}
export function dominionCampaignsView(s,api={},f={}){
 const ending=dominionCampaignsEndingAccount(s,f,api),available=dominionJurisdictions(s).filter(j=>j.siteIds.some(id=>visible(s,id,api))).map(j=>({...j,siteIds:j.siteIds.filter(id=>visible(s,id,api))}));
 const opening=[];
 for(const j of available){if(campaigns(s).some(c=>c.authorityId===j.authorityId&&c.abandonedAt===null))continue;const approachId=j.siteIds.find(id=>population(s,at(s,id))>0);if(!approachId)continue;const target=at(s,approachId),source=rows(s.sites).find(t=>t.id===s.selectedSite&&owned(s,t)&&visible(s,t.id,api)&&(t.id===approachId||rows(t.neighbors).includes(approachId)))||rows(s.sites).find(t=>owned(s,t)&&visible(s,t.id,api)&&(t.id===approachId||rows(t.neighbors).includes(approachId))&&freeGroups(s,t.id).length);if(!source)continue;
  const groupIds=freeGroups(s,source.id).slice(0,1).map(g=>g.id);
  for(const method of Object.keys(METHODS)){const payload={authorityId:j.authorityId,sourceId:source.id,approachId,method,groupIds,support:120,confirm:true},q=dominionCampaignsActionQuote(s,PREFIX+'open',payload,api);opening.push({label:`${j.name}: ${METHODS[method]} from ${source.name} toward ${target.name}`,action:PREFIX+'open',payload,ok:q.ok,reason:q.reason,cost:q.cost,duration:q.duration,confirmation:'Commit one actual formation and 120 kg of field provision to a staging defense. This coercive campaign covers represented holdings only, never the entire national population.'});}
 }
 return {available,opening,methods:METHODS,campaigns:campaigns(s).map(c=>{const e=ending.jurisdictions.find(e=>e.id===c.id);return {...e,method:c.method,sourceId:c.sourceId,approachId:c.approachId,stageName:STAGES[e.stage],sustained:e.stage==='unreceived'?null:c.sustained,bindings:c.bindings.map(b=>({...b,terms:b.terms?{...b.terms}:null})),actions:c.abandonedAt===null?campaignActions(s,c,api):[]};}),ending};
}

export function restoreDominionCampaigns(raw,s){
 if(raw===undefined)return createDominionCampaigns(s);
 const fail=()=>{throw new Error('Invalid jurisdiction campaign ledger.');},shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();},number=(n,max=now(s))=>{if(!Number.isFinite(n)||n<0||n>max)fail();};
 shape(raw,['version','serial','createdAt','lastTickAt','campaigns']);if(raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||!Array.isArray(raw.campaigns)||raw.campaigns.length>32)fail();number(raw.createdAt);number(raw.lastTickAt);if(raw.lastTickAt<raw.createdAt)fail();
 const ids=new Set(),nativeIds=new Set();
 for(const c of raw.campaigns){shape(c,['id','authorityId','siteIds','approachId','sourceId','method','startedAt','lastReviewedAt','abandonedAt','sustained','bindings']);const j=dominionJurisdictions(s).find(j=>j.authorityId===c.authorityId);if(!j||JSON.stringify(j.siteIds)!==JSON.stringify(c.siteIds)||!c.siteIds.includes(c.approachId)||!at(s,c.sourceId)||!METHODS[c.method]||!/^jurisdiction-[1-9]\d*$/.test(c.id)||+c.id.slice(13)>raw.serial||ids.has(c.id)||!Array.isArray(c.bindings)||c.bindings.length>128)fail();ids.add(c.id);number(c.startedAt);number(c.lastReviewedAt);number(c.sustained,180);if(c.startedAt<raw.createdAt||c.lastReviewedAt<c.startedAt||c.sustained>c.lastReviewedAt-c.startedAt)fail();if(c.abandonedAt!==null)number(c.abandonedAt);
  if(!c.bindings.some(b=>b.kind==='staging'&&b.family==='operation'))fail();
  for(const b of c.bindings){shape(b,['kind','family','nativeId','siteId','startedAt','completedAt','status','terms','occupationAt','cost']);if(!['staging','isolation','capture','protected','command','restoration','accept','repair','inspect'].includes(b.kind)||!['operation','dominion'].includes(b.family)||!['funded','completed','interrupted'].includes(b.status)||typeof b.nativeId!=='string'||nativeIds.has(b.nativeId)||!(c.siteIds.includes(b.siteId)||b.kind==='staging'&&!!at(s,b.siteId)))fail();nativeIds.add(b.nativeId);number(b.startedAt);if(b.occupationAt!==null)number(b.occupationAt,b.startedAt);number(b.cost,1e12);if(b.startedAt<c.startedAt)fail();if(b.completedAt!==null){number(b.completedAt);if(b.completedAt<b.startedAt)fail();}if((b.status==='funded')!==(b.completedAt===null))fail();if(b.terms!==null){shape(b.terms,['service','extraction','autonomy']);if(!['basic','steady','generous'].includes(b.terms.service)||![0,15,35,65].includes(b.terms.extraction)||!['command','local','independent'].includes(b.terms.autonomy))fail();}
   if(b.family==='operation'){const o=operation(s,b.nativeId);if(!o||o.actorId!=='player'||o.targetId!==b.siteId||o.startedAt!==b.startedAt||o.initialSupport!==b.cost||b.kind==='staging'&&o.kind!=='defend'||b.kind==='isolation'&&o.kind!=='contest'||b.kind==='capture'&&o.kind!=='secure')fail();}
   else if(b.status==='funded'){const j=rows(s.dominion?.jobs).find(j=>j.id===b.nativeId);if(!j||j.siteId!==b.siteId||j.startedAt!==b.startedAt||j.cost!==b.cost||b.terms&&!same(j.terms,b.terms))fail();}
  }
 }
 return structuredClone(raw);
}
