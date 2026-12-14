import { distributedBodyOperatingCount } from './distributed-body.js';
import { expeditionMindBusy } from './evolution-reservations.js';
import { activeDaughters, daughterAt, agreementAccess } from './governance.js';

const at=(s,id)=>s.sites.find(x=>x.id===id),mind=(s,id)=>s.campaign.daughters.find(x=>x.id===id);
const voyages=s=>s.federation?.voyages||[];
const vessel=(s,id,api={})=>(api.fleetVessels?.(s)||s.fleet?.vessels||[]).find(v=>v.id===id);
const pending=r=>['offered','sailing','landing','returning'].includes(r.status);
const paid=r=>['sailing','landing','returning'].includes(r.status);
const good=(message='',extra={})=>({ok:true,message,...extra}),bad=message=>({ok:false,message});
const floor=x=>Math.max(80,x?.reserve||0);
const clearShore=(s,site)=>!!site&&!site.owned&&!site.owner&&!site.population&&!site.industry&&!site.lineage&&!s.lineage?.strategy?.holdings?.includes(site.id);
const defaultApi=(s,api)=>({...api,fleetPortConsent:(state,actor,site,purpose,amount,id)=>federationPortConsent(state,actor,site,purpose,amount,id)||api.fleetPortConsent?.(state,actor,site,purpose,amount,id)});
export function federationPortConsent(s,actorId,siteId,purpose,amount=0,vesselId=null) {
  // A narrowly named gift is permission to unload, never to load, take title,
  // carry someone else's people, or redirect the recipient's vessel.
  return voyages(s).some(r=>['sailing','landing','completed','returning'].includes(r.status)&&r.consents.player&&r.consents.daughter&&r.targetId===siteId&&actorId==='player'&&
    (purpose==='berth'&&(clearShore(s,at(s,siteId))||daughterAt(s,siteId)?.id===r.daughterId)||purpose==='unload'&&daughterAt(s,siteId)?.id===r.daughterId&&r.status==='landing'&&vesselId===r.playerVesselId&&Number.isFinite(amount)&&amount>0&&amount<=80-r.paid.delivered+1e-7));
}
function actorConsent(s,r) {
  const d=mind(s,r.daughterId);
  if(!d||d.status!=='independent')return 'The participating daughter must hold her own independent decision rights.';
  if(d.loyalty<60||d.grievance>35)return `${d.name} refuses this voyage until trust and grievances are repaired.`;
  if(d.holdings.some(id=>at(s,id)?.owned&&(at(s,id).health<.65||at(s,id).brownout>30||at(s,id).biomass<floor(at(s,id)))))return `${d.name} keeps her vessel available while one of her own bodies lacks its survival reserve or support.`;
  return '';
}
function passageQuotes(s,r,api={}) {
  const target=at(s,r.targetId),pv=vessel(s,r.playerVesselId,api),dv=vessel(s,r.daughterVesselId,api);
  if(!target||!pv||!dv||!api.fleetQuote)return null;
  const previewApi={...api,fleetPortConsent:(state,actor,id,purpose,amount,vesselId)=>actor==='player'&&id===target.id&&purpose==='berth'&&clearShore(state,target)||api.fleetPortConsent?.(state,actor,id,purpose,amount,vesselId)};
  return {player:api.fleetQuote(s,'fleet-voyage',{actorId:'player',vesselId:pv.id,targetId:target.id},previewApi),daughter:api.fleetQuote(s,'fleet-voyage',{actorId:r.daughterId,vesselId:dv.id,targetId:target.id},api)};
}
/** Exact located owner costs consumed by both acceptance and the planner. */
export function federationVoyageQuote(s,r,api={}) {
  const reason=federationVoyageReason(s,r,api),passages=passageQuotes(s,r,api),shares=[];
  for(const [key,actorId,vesselId,contribution]of [['player','player',r.playerVesselId,80],['daughter',r.daughterId,r.daughterVesselId,200]]) {
    const v=vessel(s,vesselId,api),q=passages?.[key];if(!v||!q)continue;
    const passage=Number(q.cost)||0,upkeep=Number(q.upkeep)||0,duration=Number(q.duration)||0,provisions=upkeep*duration,amount=passage+provisions+contribution,reserve=80;
    shares.push({actorId,vesselId,sourceId:v.body.location,targetId:r.targetId,sourceName:at(s,v.body.location)?.name||v.body.location,available:v.body.biomass,passage,duration,upkeep,provisions,contribution,amount,reserve,required:amount+reserve,shortfall:Math.max(0,amount+reserve-v.body.biomass),reason:q.reason||''});
  }
  return {reason,shares,player:passages?.player||null,daughter:passages?.daughter||null,playerNeed:shares.find(x=>x.actorId==='player')?.required??null,daughterNeed:shares.find(x=>x.actorId===r.daughterId)?.required??null,dependencies:[{kind:'actor',id:r.daughterId},{kind:'vessel',id:r.playerVesselId},{kind:'vessel',id:r.daughterVesselId},{kind:'site',id:r.targetId}],energy:0,attention:0};
}
export function federationVoyageReason(s,r,api={}) {
  if(!paid(r)&&expeditionMindBusy(s,r.daughterId))return 'Let her finish witnessing the expedition before committing her vessel.';
  if(!api.fleetAction||!api.fleetQuote||!s.fleet)return 'Owned fleet commands are not available.';
  if(s.campaign.act<4)return 'Reach the living-world era before negotiating a fleet expedition.';
  const consent=actorConsent(s,r);if(consent)return consent;
  if(mind(s,r.daughterId)?.project?.kind==='expand')return 'She will finish her already paid ground expansion before committing this fleet expedition.';
  if(s.campaign.daughters.some(d=>d.project?.kind==='expand'&&d.project.target===r.targetId)||s.projects.some(p=>p.kind==='colonize'&&p.target===r.targetId))return 'A real paid ground expansion already names this shore. Wait for that commitment to finish or be withdrawn.';
  if(voyages(s).some(x=>x.id!==r.id&&paid(x)&&x.targetId===r.targetId))return 'Another paid joint expedition already names this landing shore.';
  if((s.federation?.peerAid||[]).some(x=>x.donorId===r.daughterId&&x.status==='moving'))return 'She will deliver or return her already promised neighboring aid before committing her fleet.';
  if((s.federation?.records||[]).some(x=>x.daughterId===r.daughterId&&['funding','building','returning'].includes(x.status)))return 'She will finish or return her already funded ground undertaking before committing her fleet.';
  const target=at(s,r.targetId),pv=vessel(s,r.playerVesselId,api),dv=vessel(s,r.daughterVesselId,api);
  if(!target?.discovered||target.owned||target.owner||target.population||target.industry||target.lineage)return 'The joint landing needs a known, genuinely unclaimed shore.';
  if(!pv?.body.built||!dv?.body.built||pv.ownerId!=='player'||pv.controllerId!=='player'||dv.ownerId!==r.daughterId||dv.controllerId!==r.daughterId||dv.role==='carrier')return 'Name your own operational vessel and her own inhabited ark or brood vessel. Neither may be under another controller.';
  if(pv.id===dv.id||pv.body.voyage||dv.body.voyage)return 'Both distinct vessels must be at port before accepting new passage.';
  if(s.fleet.convoys.some(c=>c.vesselIds.includes(pv.id)||c.vesselIds.includes(dv.id))||s.fleet.orders.some(o=>o.vesselId===pv.id||o.vesselId===dv.id))return 'Finish or detach existing convoy and repeat-route commitments before a new joint expedition.';
  if(voyages(s).some(x=>x.id!==r.id&&paid(x)&&[x.playerVesselId,x.daughterVesselId].some(id=>[pv.id,dv.id].includes(id))))return 'One of these vessels is already committed to another independent undertaking.';
  if(!at(s,pv.body.location)?.neighbors.includes(target.id)||!at(s,dv.body.location)?.neighbors.includes(target.id))return 'Each vessel needs its own actual neighboring passage to the same landing shore.';
  const {player:q1,daughter:q2}=passageQuotes(s,r,api);
  if(q1.reason||q2.reason)return q1.reason||q2.reason;
  const parentNeed=q1.cost+q1.duration*q1.upkeep+160,daughterNeed=q2.cost+q2.duration*q2.upkeep+280;
  if(pv.body.biomass+1e-7<parentNeed)return `Your named vessel needs ${Math.ceil(parentNeed)} carried biomass: passage, upkeep, the agreed 80 gift and 80 protected reserve.`;
  if(dv.body.biomass+1e-7<daughterNeed)return `${mind(s,r.daughterId).name} retains 80 carried reserve after her own passage, upkeep and real 200-biomass founding; her named vessel needs ${Math.ceil(daughterNeed)}.`;
  return '';
}
function propose(s,p,api) {
  const draft={id:'preview',daughterId:p.daughterId,playerVesselId:p.playerVesselId,daughterVesselId:p.daughterVesselId,targetId:p.targetId},reason=federationVoyageReason(s,draft,api);if(reason)return bad(reason);
  if(voyages(s).some(r=>pending(r)&&r.daughterId===p.daughterId))return bad('Her existing fleet proposal or voyage must be settled first.');
  const pv=vessel(s,p.playerVesselId,api),dv=vessel(s,p.daughterVesselId,api),r={...draft,id:`federation-voyage-${++s.federation.serial}`,playerOriginId:pv.body.location,daughterOriginId:dv.body.location,createdAt:s.elapsed,acceptedAt:null,endedAt:null,status:'offered',consents:{player:false,daughter:true},paid:{playerPassage:0,daughterPassage:0,foundation:0,delivered:0},reason:''};
  s.federation.voyages.push(r);return good('Both owners offer the exact vessels, passage and landing contribution.',{proposalId:r.id});
}
function accept(s,r,api) {
  if(!r||r.status!=='offered')return bad('Choose an offered fleet expedition.');
  const reason=federationVoyageReason(s,r,api);if(reason)return bad(reason);
  const pv=vessel(s,r.playerVesselId,api),dv=vessel(s,r.daughterVesselId,api),beforeParent=pv.body.biomass,beforeDaughter=dv.body.biomass;
  r.consents.player=true;r.acceptedAt=s.elapsed;r.status='sailing';
  // Both quotes have passed against the same opening state. Separate commands
  // keep separate title, manifests, upkeep and the right to withdraw.
  const daughterResult=api.fleetAction(s,'fleet-voyage',{actorId:r.daughterId,vesselId:dv.id,targetId:r.targetId},api);
  if(!daughterResult.ok){r.status='offered';r.consents.player=false;r.acceptedAt=null;return daughterResult;}
  r.paid.daughterPassage=beforeDaughter-dv.body.biomass;
  const parentResult=api.fleetAction(s,'fleet-voyage',{actorId:'player',vesselId:pv.id,targetId:r.targetId},api);
  r.paid.playerPassage=beforeParent-pv.body.biomass;
  if(!parentResult.ok){r.reason=`Her paid vessel has departed; your vessel could not depart: ${parentResult.message} Withdraw the undertaking or dispatch your named vessel along its agreed passage.`;return good(r.reason);}
  api.note?.(s,`${mind(s,r.daughterId).name} and you launch the two named vessels toward ${at(s,r.targetId).name}. Both pay their own passage; neither surrenders command.`,'story');
  return good('Both paid vessels depart under their separate owners.');
}
function withdraw(s,r,api,reason='The joint fleet undertaking is withdrawn.') {
  if(!r||!pending(r))return bad('This fleet undertaking has already ended.');
  if(r.status==='offered'){r.status='declined';r.endedAt=s.elapsed;r.reason=reason;return good(reason);}
  r.status='returning';r.reason=reason;
  for(const [actorId,id]of [['player',r.playerVesselId],[r.daughterId,r.daughterVesselId]]) {
    const v=vessel(s,id,api);if(!v?.body.built||v.controllerId!==actorId)continue;
    if(v.body.voyage&&v.body.voyage.from!==v.body.voyage.to){const result=api.fleetAction(s,'fleet-retreat',{actorId,vesselId:id},api);if(!result.ok)r.reason+=` ${result.message}`;}
  }
  return good('Each owner withdraws its own travelling vessel along its real elapsed route. Already landed ships remain at their actual shore.');
}
export function federationVoyagesAction(s,action,p={},api={}) {
  if(!['federation-voyage-propose','federation-voyage-accept','federation-voyage-decline','federation-voyage-withdraw'].includes(action))return null;
  if(p.actorId&&p.actorId!=='player')return bad('A daughter must assent to her own ship contribution.');
  const scoped=defaultApi(s,api),r=voyages(s).find(r=>r.id===p.id);
  if(action==='federation-voyage-propose')return propose(s,p,scoped);
  if(action==='federation-voyage-accept')return accept(s,r,scoped);
  return withdraw(s,r,scoped);
}
export function federationVoyagesTick(s,f,dt,api={}) {
  if(!api.fleetAction)return;const scoped=defaultApi(s,api);
  for(const r of voyages(s).filter(paid)) {
    const pv=vessel(s,r.playerVesselId,api),dv=vessel(s,r.daughterVesselId,api);
    if(!pv?.body.built||!dv?.body.built){r.status='lost';r.endedAt=s.elapsed;r.reason='One committed vessel was lost. The survivor keeps its own cargo, people, title and voyage.';continue;}
    if(pv.ownerId!=='player'||pv.controllerId!=='player'||dv.ownerId!==r.daughterId||dv.controllerId!==r.daughterId){withdraw(s,r,scoped,'A named vessel changed command or ownership; no further contribution is authorized.');}
    if(r.status==='returning'){if(!pv.body.voyage&&!dv.body.voyage){r.status='cancelled';r.endedAt=s.elapsed;}continue;}
    const consent=actorConsent(s,r);if(consent){withdraw(s,r,scoped,consent);continue;}
    if(!clearShore(s,at(s,r.targetId))&&daughterAt(s,r.targetId)?.id!==r.daughterId){withdraw(s,r,scoped,'The promised unclaimed shore changed authority. Both owners keep their existing bodies and return.');continue;}
    if(pv.body.voyage||dv.body.voyage)continue;
    if(pv.body.location!==r.targetId||dv.body.location!==r.targetId){r.reason='A named vessel is away from the agreed destination. No cargo or authority moves remotely.';continue;}
    r.status='landing';const target=at(s,r.targetId);
    if(!r.paid.foundation) {
      if(target.owned||target.owner||target.population||target.industry||target.lineage){withdraw(s,r,scoped,'Another commitment has claimed the shore. The owners refuse to appropriate it.');continue;}
      const result=api.fleetAction(s,'fleet-found',{actorId:r.daughterId,vesselId:dv.id},scoped);
      if(!result.ok){r.reason=result.message;continue;}r.paid.foundation=200;
    }
    if(daughterAt(s,r.targetId)?.id!==r.daughterId){withdraw(s,r,scoped,'The funded destination no longer belongs to the consenting daughter.');continue;}
    const amount=80-r.paid.delivered;
    if(amount>1e-7) {
      if(pv.body.biomass<amount+80){r.reason='Keep the promised cargo plus your vessel’s protected 80 reserve before unloading.';continue;}
      const before=pv.body.biomass,result=api.fleetAction(s,'fleet-unload',{actorId:'player',vesselId:pv.id,siteId:r.targetId,amount,reserve:80},scoped);
      if(!result.ok){r.reason=result.message;continue;}const moved=before-pv.body.biomass;r.paid.delivered+=moved;mind(s,r.daughterId).earned+=moved;s.stats.spent+=moved;
    }
    if(r.paid.delivered+1e-7>=80){r.status='completed';r.endedAt=s.elapsed;r.reason='The daughter founded her paid body; your agreed cargo arrived at her actual shore. Both vessels retain their own command.';api.note?.(s,`${mind(s,r.daughterId).name} establishes ${target.name} through the joint expedition. Your 80-biomass contribution is ashore; both ships remain independently owned.`,'story');}
  }
}
/** Her own paid fleet ambitions are independent of the UI inspection vessel. */
export function federationFleetAmbition(s,d,f,api={}) {
  if(!api.fleetAction||!api.fleetQuote||!['mobility','closed_ecologies','ark_design','void_adaptation'].every(id=>d.discoveries.includes(id))||d.status!=='independent'||d.mandate!=='expand'||d.project||d.loyalty<60||d.grievance>35)return '';
  const source=d.holdings.map(id=>at(s,id)).filter(x=>x?.owned&&x.health>=.9&&distributedBodyOperatingCount(s,x,'mobile_nursery')&&(f.siteRates?.[x.id]?.maintenanceFactor||0)>=.999).sort((a,b)=>b.biomass-a.biomass)[0];if(!source)return '';
  const existing=(api.fleetVessels(s,d.id)||[]).find(v=>v.controllerId===d.id&&v.role!=='carrier'&&(v.body.built||s.fleet.jobs.some(j=>j.vesselId===v.id)));
  if(!existing) {
    const p={actorId:d.id,siteId:source.id,role:'ark',reserve:floor(source)+500},q=api.fleetQuote(s,'fleet-build',p,api);
    if(q.reason)return `I am preserving ${floor(source)+500} local biomass while considering my own inhabited ark. ${q.reason}`;
    const result=api.fleetAction(s,'fleet-build',p,api);return result.ok?'I have paid for my own inhabited ark. Its body and future commands remain mine.':result.message;
  }
  if(existing.body.built&&!existing.body.voyage&&existing.body.location===source.id&&existing.body.biomass<800) {
    const result=api.fleetAction(s,'fleet-load',{actorId:d.id,vesselId:existing.id,siteId:source.id,amount:800-existing.body.biomass,reserve:floor(source)+200},api);
    return result.ok?'I am provisioning my own ark from my own shore, keeping my body’s reserve protected.':result.message;
  }
  return '';
}
export function federationVoyagesView(s,api={}) {
  const options=[];
  if(api.fleetVessels&&api.fleetQuote)for(const d of activeDaughters(s).filter(d=>d.status==='independent'))for(const pv of api.fleetVessels(s,'player').filter(v=>v.body.built&&v.controllerId==='player'))for(const dv of api.fleetVessels(s,d.id).filter(v=>v.body.built&&v.controllerId===d.id&&v.role!=='carrier'))for(const target of s.sites.filter(x=>x.discovered&&!x.owned&&!x.owner&&!x.population&&!x.industry&&!x.lineage&&at(s,pv.body.location)?.neighbors.includes(x.id)&&at(s,dv.body.location)?.neighbors.includes(x.id))) {
    const r={id:'preview',daughterId:d.id,playerVesselId:pv.id,daughterVesselId:dv.id,targetId:target.id};
    const quote=federationVoyageQuote(s,r,api);
    options.push({...r,daughterName:d.name,targetName:target.name,playerOriginId:pv.body.location,daughterOriginId:dv.body.location,playerOrigin:at(s,pv.body.location).name,daughterOrigin:at(s,dv.body.location).name,reason:quote.reason,quote});
  }
  return {options,records:voyages(s).map(r=>({...structuredClone(r),daughterName:mind(s,r.daughterId)?.name||r.daughterId,targetName:at(s,r.targetId)?.name,quote:r.status==='offered'?federationVoyageQuote(s,r,api):null,acceptReason:r.status==='offered'?federationVoyageReason(s,r,api):''}))};
}
export function restoreFederationVoyages(raw,s,serial,legacy=false) {
  if(raw===undefined&&legacy)return [];const fail=()=>{throw new Error('Invalid independently owned fleet agreement.');};
  const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
  const num=(x,max=1e12)=>{if(!Number.isFinite(x)||x<0||x>max)fail();};
  if(!Array.isArray(raw)||raw.length>5000)fail();const ids=new Set(),committed=new Set();
  for(const r of raw) {
    shape(r,'id daughterId playerVesselId daughterVesselId targetId playerOriginId daughterOriginId createdAt acceptedAt endedAt status consents paid reason'.split(' '));
    const pv=vessel(s,r.playerVesselId),dv=vessel(s,r.daughterVesselId),target=at(s,r.targetId);
    if(!/^federation-voyage-[1-9]\d*$/.test(r.id)||Number(r.id.slice(18))>serial||ids.has(r.id)||!mind(s,r.daughterId)||!pv||!dv||pv.id===dv.id||!target||!at(s,r.playerOriginId)?.neighbors.includes(target.id)||!at(s,r.daughterOriginId)?.neighbors.includes(target.id)||!['offered','sailing','landing','returning','completed','declined','cancelled','lost'].includes(r.status)||typeof r.reason!=='string'||r.reason.length>3000)fail();ids.add(r.id);
    shape(r.consents,['player','daughter']);if(typeof r.consents.player!=='boolean'||r.consents.daughter!==true)fail();
    shape(r.paid,['playerPassage','daughterPassage','foundation','delivered']);for(const v of Object.values(r.paid))num(v,220);if(![0,200].includes(r.paid.foundation)||r.paid.delivered>80||r.paid.delivered&&!r.paid.foundation)fail();
    num(r.createdAt,s.elapsed);for(const k of ['acceptedAt','endedAt'])if(r[k]!==null){num(r[k],s.elapsed);if(r[k]<r.createdAt)fail();}
    if(r.consents.player!==(r.acceptedAt!==null)||pending(r)&&r.endedAt!==null||!pending(r)&&r.endedAt===null)fail();
    if(['offered','declined'].includes(r.status)&&(r.acceptedAt!==null||Object.values(r.paid).some(Boolean)))fail();
    if(r.status==='completed'&&(r.paid.foundation!==200||r.paid.delivered!==80||!r.paid.playerPassage||!r.paid.daughterPassage))fail();
    if(paid(r)){if(committed.has(pv.id)||committed.has(dv.id))fail();committed.add(pv.id);committed.add(dv.id);}
  }
  return structuredClone(raw);
}
