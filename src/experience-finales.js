/** Authored late undertakings. Ordinary systems own every body, payment and right.
 * This module records exact new work; it never awards a configuration, teleports
 * cargo, manufactures an enemy, or substitutes a scene clock for that work. */
import { sourceLotDetail } from './harvest-provenance.js';
import { territorialAccess, daughterAt, agreementAccess } from './governance.js';
import { motherCanBerth, motherResolutionReason } from './mother.js';
import { takeLots, fleetRecord, reconcileLots } from './fleet-state.js';

export const FINALE_CHALLENGES = Object.freeze([
  {id:'host',name:'The last feeding ground',description:'Before the source exhausts its remaining feedstock, take a living ark to another viable home with an embodied escort and 600 biomass newly loaded for the journey.'},
  {id:'dominion',name:'Three places speak at once',description:'Meet three different local demands: generous services in a thirsty region, retained production in a depleted one, and a maintained authority relay at a command junction. Pay each settlement and keep the three regions connected.'},
  {id:'partnership',name:'Keep both shores alive',description:'Arrange separate contributions from the civic partners in two inhabited regions. Complete new waterworks in one and a shared grid in the other, then keep both services operating together.'},
  {id:'commonwealth',name:'A boundary with three voices',description:'Invite two independent descendants to a new border watch. Each must consent, pay for her defenders and retain their command. Supply the common boundary while leaving their bodies under their ownership.'},
]);
const RESOLUTIONS={
  separate:{name:'Carry the next beginning',description:'Prepare new provisions and an escort, carry them on a voyage to another refuge, then land them and sustain the home they protect.'},
  resist:{name:'The watch you choose to keep',description:'Grow defensive anatomy at one home. Commit formations and 160 biomass to its boundary watch while continuing to sustain a second home.'},
  join:{name:'Arrive with something to give',description:'Load 300 fresh biomass and carry it to the agreed lineage port. Hand it over there while maintaining your own home and the compact.'},
  bargain:{name:'The agreement’s first difficult day',description:'Jointly fund new waterworks with a consenting civic partner, fulfill Mother’s clause, and keep the protected society functioning independently.'},
  replace:{name:'The nursery after victory',description:'Rebuild the captured First Appetite with paid collecting tissue, feeding tissue and a nursery. Sustain the conquered place as a living home under your command.'},
};
const at=(s,id)=>s.sites.find(t=>t.id===id),vessel=(s,id)=>s.fleet?.vessels.find(v=>v.id===id),mind=(s,id)=>s.campaign.daughters.find(d=>d.id===id);
const own=(s,t)=>!!t?.owned&&!daughterAt(s,t)&&t.owner!=='sibling';
const viable=t=>!!t?.owned&&!t.ruined&&t.health>=.9&&(t.core||t.organs?.heart||t.organs?.stellar_heart);
const good=(message='')=>({ok:true,message}),bad=message=>({ok:false,message});
const active=r=>r&&['planning','active'].includes(r.status);
const number=(n,min=0,max=1e12)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const note=(s,api,text,tone='story')=>api.note?.(s,text,tone);
const rec=(r,step)=>r.receipts.find(x=>x.step===step);
const command=(s,api,action,p)=>api.command?api.command(s,action,p):bad('The ordinary command interface is unavailable.');
const all=s=>[...(s.experienceFinales?.challenges||[]),...(s.experienceFinales?.resolution?[s.experienceFinales.resolution]:[])];
const selected=(s,id)=>all(s).find(r=>r.id===id);
const terms=[{service:'generous',extraction:15,autonomy:'local'},{service:'steady',extraction:0,autonomy:'local'},{service:'generous',extraction:35,autonomy:'command'}];
export function createExperienceFinales(s){return {version:1,serial:0,challenges:[],resolution:null,aftermath:null,legacyProjectIds:[],legacyCompleted:!!s?.ending};}
function blank(s,kind,scope){return {id:`life-finale-${++s.experienceFinales.serial}`,kind,scope,status:'planning',sourceId:null,targetId:null,siteIds:[],actorIds:[],vesselId:null,startedAt:s.elapsed,endedAt:null,stage:0,service:0,delivered:0,cursor:s.fleet?.serial||0,sourceStock:0,receipts:[],reason:'',pendingEnding:null};}
function healthy(s,id,f,{home=false}={}){
 const t=at(s,id),q=f?.siteRates?.[id];
 if(!t?.owned||t.ruined||t.health<.9)return `Restore the living body at ${t?.name||'the named place'}.`;
 if(!q||(q.maintenanceFactor||0)<.999||(q.service||0)<.999||(q.fuelFactor||0)<.999)return `Supply maintenance, fuel and every existing service at ${t.name}.`;
 if(t.biomass<120)return `Keep a real 120-biomass reserve at ${t.name}.`;
 const net=Number.isFinite(q.biomassRate)?q.biomassRate:(q.gather||0)-['fuel','arkSupply','healing','settlementUpkeep','dominionUpkeep','lifeWorldUpkeep','experienceWorldUpkeep','campaignFrontiersUpkeep','lifePoliticsUpkeep'].reduce((n,key)=>n+(q[key]||0),0);
 if(home&&(!viable(t)||net<.25))return `Restore a viable heart and at least 0.25 net local biomass/s at ${t.name}.`;
 return '';
}
function startReason(s,r,p,api){
 if(s.ending)return 'This completed life permits final visits, not new material undertakings.';
 if(s.campaign.act<4)return 'Reach the living world before undertaking this challenge.';
 const source=at(s,p.sourceId),target=at(s,p.targetId),third=at(s,p.thirdId),v=vessel(s,p.vesselId);
 const count=['dominion','commonwealth'].includes(r.kind)?3:['bargain','replace'].includes(r.kind)?1:2;
 if(count===1&&(p.targetId||p.thirdId)||count===2&&p.thirdId||!['host','separate','join'].includes(r.kind)&&p.vesselId)return 'Use only the named places and bodies required by this exact undertaking.';
 if(r.scope==='challenge'&&r.kind==='dominion'){
  const sites=[source,target,third];if(new Set(sites.map(t=>t?.id)).size!==3||sites.some(t=>!own(s,t)||!(s.forces?.occupations||[]).some(o=>o.siteId===t.id&&o.actorId==='player')))return 'Choose three distinct occupied regions that you actually command.';
  if(sites.some(t=>t.act===5)||sites.some(t=>!api.route?.(s,source.id,t.id)))return 'Connect the three terrestrial occupations through real permitted supply routes.';
 }else if(r.scope==='challenge'&&r.kind==='partnership'||r.kind==='bargain'){
  const sites=r.kind==='bargain'?[source]:[source,target];
  if(sites.some(t=>!own(s,t)||!t.population||t.administration==='rule'||!s.campaign.factions[t.owner]||!territorialAccess(s,t)||s.campaign.factions[t.owner].relation<20))return 'Choose inhabited civic places with their actual institution’s active access agreement and at least 20 relation.';
  if(r.kind==='partnership'&&source.id===target.id)return 'The joint response needs two different inhabited places.';
 }else if(r.kind==='commonwealth'){
  if(!own(s,source))return 'Name your own funding body.';
  const ds=[daughterAt(s,target),daughterAt(s,third)];
  if(ds.some(d=>d?.status!=='independent'||!s.descendants?.records.some(x=>x.daughterId===d.id))||ds[0].id===ds[1].id)return 'Choose two different materially founded descendants who still own their bodies independently.';
 }else if(r.kind==='host'||r.kind==='separate'||r.kind==='join'){
  if(!own(s,source)||!v?.body.built||v.ownerId!=='player'||v.controllerId!=='player'||v.role==='carrier'||v.body.capital<2200||v.body.voyage||v.body.location!==source.id)return 'Bring your own inhabited ark or brood vessel, with at least 2,200 embodied biomass, to the named source.';
  if(!target?.discovered||source.id===target.id)return 'Choose a different known destination.';
  if(r.kind==='join'){if(target.id!==s.lineage?.compact?.recipientId||!motherCanBerth(s,target.id))return 'Name the actual agreed lineage port with live berth consent.';}
  else if(!own(s,target)||!viable(target)||target.act!==5||target.lineage)return 'Choose another viable, independently held stellar home outside Mother’s holdings.';
  if(r.kind==='host'&&(!(source.feedstock>0)||source.feedstock>6000))return 'Choose a feeding ground that is actually depleting, with 1–6,000 finite feedstock remaining. The challenge uses that existing stock without adding or removing any.';
 }else if(r.kind==='resist'){
  if(!own(s,source)||!own(s,target)||source.id===target.id||source.act!==5||target.act!==5||!viable(source)||!viable(target))return 'Name two different viable stellar homes under your command.';
 }else if(r.kind==='replace'){
  if(source?.id!=='cradle'||!own(s,source))return 'The actual captured First Appetite is the place to rebuild.';
 }
 if(r.scope==='resolution'&&['join','bargain'].includes(r.kind)){const reason=motherResolutionReason(s,r.kind);if(reason)return reason;}
 return '';
}
function configure(s,r,p,api){
 if(r.status!=='planning')return bad('Cancel this undertaking before selecting different places or participants. Its current scope is already recorded.');
 const reason=startReason(s,r,p,api);if(reason)return bad(reason);
 r.sourceId=p.sourceId;r.targetId=p.targetId||null;r.vesselId=p.vesselId||null;
 r.siteIds=[...new Set([p.sourceId,p.targetId,p.thirdId].filter(id=>at(s,id)))];
 r.actorIds=r.kind==='commonwealth'?r.siteIds.slice(1).map(id=>daughterAt(s,id).id):r.kind==='partnership'||r.kind==='bargain'?r.siteIds.map(id=>at(s,id)?.owner).filter(id=>s.campaign.factions[id]):[];
 r.actorIds=[...new Set(r.actorIds)];
 r.status='active';if(r.scope==='resolution')s.paused=false;r.startedAt=s.elapsed;r.cursor=s.fleet?.serial||0;r.sourceStock=at(s,r.sourceId).feedstock;
 note(s,api,`${title(r)} begins at ${at(s,r.sourceId).name}. All new work uses actual reserves, routes and continuing consent.`);
 return good('The undertaking is named. Its first real commitment is ready.');
}
function title(r){return (r.scope==='challenge'?FINALE_CHALLENGES.find(x=>x.id===r.kind):RESOLUTIONS[r.kind])?.name||r.kind;}
function addReceipt(s,r,step,kind,refId,siteId,target='',amount=0,baseline=0,actorId='player'){const x={step,kind,refId,siteId,target,amount,baseline,actorId,finished:false,completedAt:null,requestedAt:s.elapsed};r.receipts.push(x);return x;}
function build(s,r,step,id,siteId,api){
 if(rec(r,step))return bad('This work is already underway or recorded. Wait for it or cancel through its ordinary project controls.');
 const baseline=at(s,siteId)?.organs[id]||0,ids=new Set(s.projects.map(j=>j.id)),result=command(s,api,'build',{id,siteId});
 if(result.ok){const j=s.projects.find(j=>!ids.has(j.id)&&j.kind==='build'&&j.siteId===siteId&&j.target===id);if(j)addReceipt(s,r,step,'build',j.id,siteId,id,j.cost,baseline);}
 return result;
}
function joint(s,r,step,id,siteId,api){
 if(rec(r,step))return bad('The joint commitment is already recorded. Use the agreement’s own controls for cancellation and any compensation.');
 const ids=new Set(s.governance.agreements.map(a=>a.id)),partnerId=at(s,siteId)?.owner,result=command(s,api,'joint-project',{id,siteId,partnerId});
 if(result.ok){const a=s.governance.agreements.find(a=>!ids.has(a.id));if(a)addReceipt(s,r,step,'joint',a.id,siteId,id,a.contributions.reduce((n,c)=>n+c.amount,0),0,partnerId);}
 return result;
}
function federation(s,r,step,siteId,api){
 let receipt=rec(r,step),row=receipt&&s.federation.records.find(x=>x.id===receipt.refId);
 if(!receipt){const daughterId=daughterAt(s,siteId)?.id,result=command(s,api,'federation-propose',{kind:'security',sourceId:r.sourceId,siteId,daughterId});if(!result.ok)return result;row=s.federation.records.find(x=>x.id===result.proposalId);if(!row)return bad('The named proposal was not created.');receipt=addReceipt(s,r,step,'federation',row.id,siteId,'security',0,0,daughterId);}
 if(row?.status!=='offered')return bad('This proposal has already been funded or ended. Use federation controls, which preserve each participant’s ownership.');
 const result=command(s,api,'federation-accept',{id:row.id});if(result.ok)receipt.amount=row.contributions.reduce((n,c)=>n+c.amount,0);return result;
}
function government(s,r,index,api){
 const step=`terms-${index}`;if(rec(r,step))return bad('This exact local settlement is already funded.');
 const siteId=r.siteIds[index],ids=new Set(s.dominion.jobs.map(j=>j.id)),baseline=s.dominion.regions[siteId]?.termsAt??-1,result=command(s,api,'dominion-terms',{siteId,terms:terms[index]});
 if(result.ok){const j=s.dominion.jobs.find(j=>!ids.has(j.id));if(j)addReceipt(s,r,step,'government',j.id,siteId,String(index),j.cost,baseline);}
 return result;
}
function defense(s,r,p,api){
 if(rec(r,'defense'))return bad('A real operation already carries this watch. Use Operations to withdraw if needed.');
 const groupIds=p.groupIds||[p.groupId].filter(Boolean);if(!Array.isArray(groupIds)||!groupIds.length)return bad('Choose your own actual formations at the defended home.');
 const result=command(s,api,'operation',{kind:'defend',sourceId:r.sourceId,siteId:r.sourceId,groupIds,support:160,withdrawAt:.35});
 if(result.ok)addReceipt(s,r,'defense','defense',result.operationId,r.sourceId,'defend',160);return result;
}
function mobileCommand(s,r,p,api){
 const v=vessel(s,r.vesselId);if(!v?.body.built||v.controllerId!=='player'||v.ownerId!=='player')return bad('The exact participating vessel is lost or no longer yours to command.');
 if(p.step==='load'){
  if(v.body.location!==r.sourceId||v.body.voyage)return bad('Load new provision at the named source, before departure.');
  const amount=r.kind==='join'?600:1000,before=v.totals.loaded,result=command(s,api,'fleet-load',{vesselId:v.id,amount,reserve:120});
  if(result.ok){const receipt=rec(r,'load')||addReceipt(s,r,'load','cargo',v.id,r.sourceId,'load');receipt.amount+=Math.max(0,v.totals.loaded-before);receipt.finished=receipt.amount>=(r.kind==='join'?300:600);if(receipt.finished)receipt.completedAt??=s.elapsed;}
  return result;
 }
 if(p.step==='sail')return command(s,api,'fleet-voyage',{vesselId:v.id,targetId:p.targetId||r.targetId});
 if(p.step==='unload'){
  if(v.body.location!==r.targetId||v.body.voyage)return bad('Arrive at the named refuge before unloading.');
  return command(s,api,'fleet-unload',{vesselId:v.id,amount:600,reserve:300});
 }
 if(p.step==='embark'||p.step==='disembark'){
  if(p.step==='embark'&&rec(r,'escort'))return bad('The participating escort is already named.');
  const g=s.forces.groups.find(g=>g.id===(p.step==='embark'?p.groupId:rec(r,'escort')?.refId));
  if(!g||g.actorId!=='player'||!g.capital.length||g.capital.reduce((n,c)=>n+c,0)<70)return bad('Choose a real player-owned escort with at least 70 embodied biomass.');
  if(v.body.location!==(p.step==='embark'?r.sourceId:r.targetId)||v.body.voyage)return bad('Bring this vessel to the named source or refuge first.');
  const chosen=command(s,api,'fleet-select',{vesselId:v.id});if(!chosen.ok)return chosen;
  const result=command(s,api,p.step==='embark'?'group-embark':'group-disembark',{groupId:g.id});
  if(result.ok&&p.step==='embark')addReceipt(s,r,'escort','escort',g.id,r.sourceId,'escort',g.capital.reduce((n,c)=>n+c,0));
  return result;
 }
 if(p.step==='handover'){
  if(rec(r,'handover'))return bad('This exact contribution was already handed over.');
  const c=s.lineage?.compact;if(r.kind!=='join'||c?.status!=='active'||c.kind!=='join'||c.recipientId!==r.targetId||!motherCanBerth(s,r.targetId)||v.body.voyage||v.body.location!==r.targetId)return bad('Bring the promised vessel to the actual port under the still-active belonging compact.');
  reconcileLots(v);
  const amount=Math.min(300,v.lots.filter(l=>l.sourceId===r.sourceId&&l.loadedAt>=r.startedAt).reduce((n,l)=>n+l.amount,0));
  if(amount<300||v.body.biomass<600)return bad('Retain 300 biomass newly carried from the source for Mother, plus 300 biomass aboard to sustain your own continuation.');
  // Use the same receipt arithmetic as ordinary Mother provision transfers.
  v.lots.sort((a,b)=>Number(b.sourceId===r.sourceId&&b.loadedAt>=r.startedAt)-Number(a.sourceId===r.sourceId&&a.loadedAt>=r.startedAt));
  const lots=takeLots(v,300);v.body.biomass-=300;s.stats.spent+=300;s.late.mother.biomass+=300;s.late.mother.earned+=300;s.lineage.received+=300;
  fleetRecord(s,'finale-contribution',v,{targetId:r.targetId,amount:300,detail:{sourceLots:lots.map(sourceLotDetail)}});
  const receipt=addReceipt(s,r,'handover','payment',v.id,r.targetId,'mother-contribution',300);receipt.finished=true;receipt.completedAt=s.elapsed;
  note(s,api,'Transfer 300 carried biomass from the ark to Mother’s port. Keep the rest of your provisions aboard and continue meeting the compact’s other obligations.');return good();
 }
 return bad('Choose a concrete loading, escort or passage action.');
}
function work(s,r,p,api){
 if(r.status!=='active')return bad('Name and begin an active undertaking first.');
 if(s.ending)return bad('The completed world is read-only.');
 if(['host','separate','join'].includes(r.kind))return mobileCommand(s,r,p,api);
 if(r.kind==='dominion'){const i=Number(p.step?.replace('terms-',''));return Number.isInteger(i)&&i>=0&&i<3?government(s,r,i,api):bad('Choose one of the three named local demands.');}
 if(r.kind==='partnership')return p.step==='water'?joint(s,r,'water','watershed',r.sourceId,api):p.step==='grid'?joint(s,r,'grid','joint-grid',r.targetId,api):bad('Choose the named waterworks or grid.');
 if(r.kind==='commonwealth')return p.step==='watch-1'?federation(s,r,'watch-1',r.siteIds[1],api):p.step==='watch-2'?federation(s,r,'watch-2',r.siteIds[2],api):bad('Choose one participating descendant’s exact watch.');
 if(r.kind==='resist')return p.step==='wall'?build(s,r,'wall',s.discoveries.includes('loadbearing_memory')?'bulwark':'shell',r.sourceId,api):p.step==='defense'?defense(s,r,p,api):bad('Choose the new wall or the funded watch.');
 if(r.kind==='bargain'){
  if(p.step==='water')return joint(s,r,'water','watershed',r.sourceId,api);
  if(p.step==='clause'){
   if(rec(r,'clause'))return bad('This undertaking already records its fulfilled provision installment.');
   const c=s.lineage?.compact;if(c?.terms.id!=='provision')return bad('This compact requires living stewardship. It is checked continuously and cannot be satisfied by substituting a payment.');
   const before=c.deliveries,result=command(s,api,'mother-clause-pay',{siteId:p.paymentSiteId||s.late.outcome?.siteId});
   if(result.ok&&c.deliveries>before){const x=addReceipt(s,r,'clause','payment','compact',c.recipientId,'provision',c.terms.amount,before);x.finished=true;x.completedAt=s.elapsed;}return result;
  }
 }
 if(r.kind==='replace'&&['collector','feeder','nursery'].includes(p.step))return build(s,r,p.step,p.step,r.sourceId,api);
 return bad('This undertaking has no such work step.');
}
export function experienceFinalesProjectCompleted(s,p){
 if(p?.kind!=='build')return;
 for(const r of all(s).filter(active))for(const x of r.receipts)if(x.kind==='build'&&x.refId===p.id&&x.siteId===p.siteId&&x.target===p.target&&x.amount===p.cost){x.completedAt=s.elapsed;x.finished=true;}
}
function updateReceipts(s,r,f={}){
 for(const x of r.receipts){
  if(x.kind==='build')x.finished=x.completedAt!==null&&!s.projects.some(j=>j.id===x.refId)&&(at(s,x.siteId)?.organs[x.target]||0)>x.baseline;
  if(x.kind==='government'){const t=s.dominion?.regions[x.siteId],expected=terms[Number(x.target)];x.finished=(x.completedAt!==null||!!f.dominionRates?.[x.refId]&&!s.dominion.jobs.some(j=>j.id===x.refId))&&!!t&&t.termsAt!==null&&t.termsAt>x.baseline&&t.termsAt>=x.requestedAt&&Object.entries(expected).every(([k,v])=>t[k]===v);}
  if(x.kind==='joint'){const a=s.governance?.agreements.find(a=>a.id===x.refId);x.finished=!!a&&a.status==='active'&&!a.arrears&&!!a.asset&&!a.asset.lost&&a.project?.progress>=a.project.duration&&a.contributions.every(c=>c.amount-c.refunded>0);}
  if(x.kind==='federation'){const a=s.federation?.records.find(a=>a.id===x.refId);x.finished=!!a&&['active','completed'].includes(a.status)&&!a.arrears&&a.consents.player&&a.consents.daughter&&a.groupIds.length>=2&&a.groupIds.every(id=>s.forces.groups.some(g=>g.id===id&&g.capital.length&&g.readiness>=.5&&g.location.kind==='site'&&((g.actorId==='player'&&g.location.siteId===r.sourceId)||(g.actorId===x.actorId&&g.location.siteId===x.siteId))));}
  if(x.kind==='defense'){const o=s.forces?.operations.find(o=>o.id===x.refId);x.finished=o?.status==='won';}
  if(x.kind==='escort'){const g=s.forces?.groups.find(g=>g.id===x.refId);x.finished=!!g&&g.actorId==='player'&&g.capital.length>0&&g.readiness>=.35&&g.location.kind==='site'&&g.location.siteId===r.targetId;}
  if(x.finished)x.completedAt??=s.elapsed;
 }
 for(const e of s.fleet?.history||[]){const serial=Number(String(e.id).match(/(\d+)$/)?.[1]||0);if(serial<=r.cursor)continue;
  if(e.kind==='unloaded'&&e.vesselId===r.vesselId&&(e.targetId||e.siteId)===r.targetId&&e.time>=r.startedAt)r.delivered+=Math.max(0,(e.detail?.sourceLots||[]).filter(l=>l.siteId===r.sourceId&&l.loadedAt>=r.startedAt).reduce((n,l)=>n+l.amount,0));
  r.cursor=Math.max(r.cursor,serial);
 }
}
function pressure(s,r,api,f){
 if(r.kind==='host'&&at(s,r.sourceId)?.feedstock<=0)return 'The actual feeding ground exhausted before this migration was secured.';
 if(['host','separate','join'].includes(r.kind)){
  const v=vessel(s,r.vesselId);if(!v?.body.built||v.ownerId!=='player'||v.controllerId!=='player')return 'The participating vessel was lost or its command changed.';
  const g=rec(r,'escort');if(g&&!s.forces.groups.some(x=>x.id===g.refId&&x.actorId==='player'&&x.capital.length))return 'The embodied escort was lost or is no longer under your command.';
  if(!own(s,at(s,r.sourceId)))return 'The source body is no longer yours to sustain.';
 }
 if(r.kind==='dominion'){
  if(r.siteIds.some(id=>!own(s,at(s,id))||!s.forces.occupations.some(o=>o.actorId==='player'&&o.siteId===id)))return 'One of the three occupations no longer belongs to your network.';
  if(r.siteIds.some(id=>!api.route?.(s,r.sourceId,id)))return 'Restore the real permitted supply connections between all three competing regions.';
 }
 if(['partnership','bargain'].includes(r.kind)){
  for(const id of r.kind==='bargain'?[r.sourceId]:r.siteIds){const t=at(s,id);if(!own(s,t)||!t.population||t.administration==='rule'||!r.actorIds.includes(t.owner)||!territorialAccess(s,t)||(s.campaign.factions[t.owner]?.relation||0)<20)return `The civic partner at ${t?.name||id} no longer consents to this joint response.`;}
 }
 if(r.kind==='commonwealth')for(const id of r.actorIds){const d=mind(s,id);if(d?.status!=='independent'||d.loyalty<60||d.grievance>35||!r.siteIds.some(siteId=>daughterAt(s,siteId)?.id===id))return `${d?.name||'A participating descendant'} no longer freely assents while retaining her independent body.`;}
 if(r.scope==='resolution'&&['join','bargain','replace'].includes(r.kind)){const reason=motherResolutionReason(s,r.kind);if(reason)return reason;}
 const maintained=r.kind==='join'?[r.sourceId]:r.kind==='host'||r.kind==='separate'?[r.targetId]:r.siteIds;
 for(const id of maintained){const reason=healthy(s,id,f,{home:['host','separate','replace'].includes(r.kind)});if(reason)return reason;}
 return '';
}
function requirements(s,r){
 const done=step=>!!rec(r,step)?.finished,rows=[];const add=(id,label,met)=>rows.push({id,label,met:!!met});
 if(['host','separate'].includes(r.kind)){add('load','Load at least 600 new biomass at the named source',done('load'));add('cargo',`Actually unload 600 source biomass at the refuge (${Math.floor(r.delivered)} delivered)`,r.delivered>=600-1e-7);add('escort','Carry and disembark the newly named living escort at the refuge',done('escort'));}
 if(r.kind==='join'){add('load','Assemble at least 300 new source biomass',done('load'));add('handover','Carry and hand over 300 biomass at the agreed lineage port',done('handover'));}
 if(r.kind==='dominion')r.siteIds.forEach((id,i)=>add(`terms-${i}`,`${at(s,id)?.name}: ${['generous services with 15% extraction','steady services with no extraction','generous command-junction services at 35% extraction'][i]}`,done(`terms-${i}`)));
 if(r.kind==='partnership'){add('water','New jointly paid waterworks at the first inhabited region',done('water'));add('grid','New jointly paid grid at the second inhabited region',done('grid'));}
 if(r.kind==='commonwealth'){add('watch-1','First independent descendant’s newly paid border watch',done('watch-1'));add('watch-2','Second independent descendant’s newly paid border watch',done('watch-2'));}
 if(r.kind==='resist'){add('wall','New paid defensive anatomy at the named home',done('wall'));add('defense','Complete the exact funded 160-biomass defense operation',done('defense'));}
 if(r.kind==='bargain'){add('water','Complete the newly funded joint civic waterworks',done('water'));add('clause',s.lineage?.compact?.terms.id==='provision'?'Pay a new provision installment under the exact compact':'Keep the accepted stewardship clause in effect',s.lineage?.compact?.terms.id==='provision'?done('clause'):s.lineage?.compact?.status==='active'&&!s.lineage.compact.arrears);}
 if(r.kind==='replace')for(const id of ['collector','feeder','nursery'])add(id,`Grow new paid ${id} tissue at the captured First Appetite`,done(id));
 return rows;
}
function startAftermath(s,r=null){
 const ids=[s.late?.outcome?.siteId,r?.targetId,r?.sourceId,...(r?.siteIds||[]),s.origins?.id||'hollow',...(s.campaign.daughters||[]).filter(d=>d.status==='independent').slice(0,1).map(d=>d.siteId)].filter(id=>at(s,id)?.discovered);
 s.experienceFinales.aftermath={siteIds:[...new Set(ids)].slice(0,4),visited:[],selectedId:null,choice:null,finished:false};s.paused=true;s._carry=0;
}
function finish(s,r,api){r.status='completed';r.endedAt=s.elapsed;r.reason='The completed, paid work continues to function, and its participants retain their rights.';note(s,api,`${title(r)} is fulfilled. Its shipped provision, installed anatomy and living agreements remain part of the world.`);if(r.scope==='resolution')startAftermath(s,r);}
export function experienceFinalesTick(s,f,dt,api={}){
 if(!s.experienceFinales||s.ending||experienceFinalesInAftermath(s)||!number(dt,0,300)||dt<=0)return;
 for(const r of all(s).filter(r=>r.status==='active')){
  updateReceipts(s,r,f);r.reason=pressure(s,r,api,f);
  if(r.kind==='host'&&at(s,r.sourceId)?.feedstock<=0){r.status='failed';r.endedAt=s.elapsed;r.service=0;note(s,api,r.reason,'warning');continue;}
  const req=requirements(s,r);r.stage=req.filter(q=>q.met).length;
  const provedAt=Math.max(r.startedAt,...r.receipts.map(x=>x.completedAt??r.startedAt));
  r.service=!r.reason&&req.every(q=>q.met)?Math.max(0,Math.min(60,r.service+dt,s.elapsed-provedAt)):0;
  if(r.service>=60)finish(s,r,api);
 }
}
/** Call only after the ordinary ending has already been earned and constructed. */
export function experienceFinalesHandoff(s,project={}){
 const x=s.experienceFinales;if(!x||s.ending?.kind!=='inheritance'||x.resolution||x.legacyCompleted||x.legacyProjectIds.includes(project.id))return false;
 const kind=s.late?.outcome?.resolution;if(!RESOLUTIONS[kind])return false;
 const r=blank(s,kind,'resolution');r.pendingEnding={...s.ending};x.resolution=r;s.ending=null;s.paused=true;s._carry=0;return true;
}
export const experienceFinalesInAftermath=s=>!!s.experienceFinales?.resolution?.pendingEnding&&s.experienceFinales.resolution.status==='completed'&&!!s.experienceFinales.aftermath&&!s.experienceFinales.aftermath.finished;
export function experienceFinalesAllowsEndedAction(action){return ['life-finale-keep-ending','life-finale-aftermath','life-finale-visit','life-finale-personal','life-finale-end','life-finale-inspect'].includes(action);}
function endOriginal(s){
 const r=s.experienceFinales?.resolution;
 if(r?.pendingEnding){
  // A terminal result sets unanswered prompts aside; it never answers them,
  // records a choice, pays for it, or reverses their earlier consequences.
  s.ending={...r.pendingEnding};r.pendingEnding=null;s.event=null;
  if(s.story)s.story.pending=null;if(s.lifeStory)s.lifeStory.pending=null;
 }
 s.paused=true;s._carry=0;
}
export function experienceFinalesAction(s,action,p={},api={}){
 if(!action.startsWith('life-finale-'))return null;
 if(!s.experienceFinales)s.experienceFinales=createExperienceFinales(s);const x=s.experienceFinales;
 if(s.ending&&!experienceFinalesAllowsEndedAction(action))return bad('This life has ended. Final visits cannot change its material world.');
 if(experienceFinalesInAftermath(s)&&!experienceFinalesAllowsEndedAction(action)&&action!=='life-finale-keep-ending')return bad('Complete the final visits or keep the earned ending before leaving this quiet moment.');
 if(action==='life-finale-inspect'){const t=at(s,p.siteId);if(!t?.discovered)return bad('Choose a known real place.');s.selectedSite=t.id;return good();}
 if(action==='life-finale-start'){
  if(!FINALE_CHALLENGES.some(d=>d.id===p.kind))return bad('Choose one of the four strategic undertakings.');
  if(x.challenges.some(r=>r.kind===p.kind&&(active(r)||r.status==='completed')))return bad('This undertaking is already active or fulfilled. Its work cannot be awarded twice.');
  if(x.challenges.length>=40)return bad('The bounded record of undertakings is full. Existing work and endings remain available.');
  const draft={kind:p.kind,scope:'challenge'},reason=startReason(s,draft,p,api);if(reason)return bad(reason);
  const r=blank(s,p.kind,'challenge');x.challenges.push(r);return configure(s,r,p,api);
 }
 if(action==='life-finale-configure'){const r=selected(s,p.id);return r?configure(s,r,p,api):bad('Choose the pending resolution.');}
 if(action==='life-finale-work'){const r=selected(s,p.id);return r?work(s,r,p,api):bad('Choose a recorded undertaking.');}
 if(action==='life-finale-cancel'){
  const r=selected(s,p.id);if(!active(r))return bad('This undertaking is no longer active.');r.status='abandoned';r.endedAt=s.elapsed;r.reason='You set this undertaking aside. Its paid projects, vessels and agreements remain at their actual locations.';
  note(s,api,r.reason);return good('End this optional undertaking. Cancel projects or recall bodies separately with their ordinary controls.');
 }
 if(action==='life-finale-keep-ending'){
  const r=x.resolution;if(!r?.pendingEnding)return bad('There is no already-earned ending waiting.');if(active(r)){r.status='abandoned';r.endedAt=s.elapsed;r.reason=s.ending?.kind==='extinction'?'The optional continuation failed. You keep the ending already earned; any bodies or lives lost afterward remain lost.':'You kept the earned ending. The additional undertaking remains unfulfilled in the account.';}
  endOriginal(s);return good('Retain the ending already earned, leaving unfinished new work recorded as unfinished.');
 }
 if(action==='life-finale-aftermath'){
  if(!s.ending&&!x.resolution?.pendingEnding)return bad('Earn an ending before taking final visits.');
  if(x.resolution?.pendingEnding&&x.resolution.status!=='completed')return bad('Complete the additional undertaking or keep the original earned ending first.');
  if(!x.aftermath)startAftermath(s,x.resolution);return good();
 }
 const a=x.aftermath;
 if(action==='life-finale-visit'){
  if(!a||a.finished||!a.siteIds.includes(p.siteId))return bad('Choose one of the real places in these final visits.');
  a.selectedId=p.siteId;if(!a.visited.includes(p.siteId))a.visited.push(p.siteId);s.selectedSite=p.siteId;return good();
 }
 if(action==='life-finale-personal'){
  if(!a||a.finished||a.choice||a.visited.length<Math.min(2,a.siteIds.length)||!['listen','name','quiet'].includes(p.choice))return bad('Visit two surviving places, then choose one small way to leave this moment.');
  a.choice=p.choice;return good();
 }
 if(action==='life-finale-end'){
  if(!a||!a.choice)return bad('Make the small personal choice after the final visits.');a.finished=true;endOriginal(s);return good();
 }
 return bad('This final-visit action is not available.');
}
function placeReport(s,id){
 const t=at(s,id);if(!t)return '';
 const d=daughterAt(s,t),cohorts=(s.settlements?.cohorts||[]).filter(c=>c.location==='site'&&c.siteId===id),owner=d?`${d.name} retains her own ${d.status} decisions`:t.owner?s.campaign.factions[t.owner]?.name||t.owner:t.owned?'your living body remains here':'no body under your command remains here';
 return `${t.name}: ${owner}. ${t.ruined?'The lost ground is still lost.':`${Math.floor(t.population||0).toLocaleString('en-US')} residents, ${Math.floor(t.biomass||0)} local biomass, ${Math.round((t.health||0)*100)}% body health.`}${cohorts.length?` ${cohorts.reduce((n,c)=>n+c.count,0).toLocaleString('en-US')} recorded passengers actually settled here.`:''}`;
}
function rowView(s,r,api,f){
 const requirementsNow=requirements(s,r),v=vessel(s,r.vesselId);
 return {...structuredClone(r),name:title(r),description:r.scope==='challenge'?FINALE_CHALLENGES.find(d=>d.id===r.kind).description:RESOLUTIONS[r.kind].description,sourceName:at(s,r.sourceId)?.name||'',targetName:at(s,r.targetId)?.name||'',requirements:requirementsNow,reason:r.status==='active'?pressure(s,r,api,f):r.reason,sourceFeedstock:at(s,r.sourceId)?.feedstock||0,exhaustionSeconds:r.kind==='host'?(f.siteRates?.[r.sourceId]?.gather||0)>(f.siteRates?.[r.sourceId]?.regen||0)?at(s,r.sourceId).feedstock/(f.siteRates[r.sourceId].gather-(f.siteRates[r.sourceId].regen||0)):null:null,vesselName:v?`${v.role} ${v.id}`:'',neighbors:(v&&!v.body.voyage?at(s,v.body.location)?.neighbors||[]:[]).map(id=>at(s,id)).filter(t=>t?.discovered).map(t=>({id:t.id,name:t.name})),groups:(s.forces?.groups||[]).filter(g=>g.actorId==='player'&&g.capital.length&&g.location.kind==='site'&&g.location.siteId===r.sourceId&&!g.operationId).map(g=>({id:g.id,name:`${g.formId} ${g.id} · ${Math.floor(g.capital.reduce((n,c)=>n+c,0))} embodied biomass`})),termSites:r.siteIds.map(id=>({id,name:at(s,id)?.name||id})),clause:s.lineage?.compact?.terms?.id||null};
}
export function experienceFinalesView(s,api={},f={}){
 const x=s.experienceFinales||createExperienceFinales(s),a=x.aftermath;
 return {available:s.campaign.act>=4||!!s.ending,challenges:x.challenges.map(r=>rowView(s,r,api,f)),definitions:FINALE_CHALLENGES.map(d=>({...d,already:x.challenges.some(r=>r.kind===d.id&&(active(r)||r.status==='completed'))})),resolution:x.resolution?rowView(s,x.resolution,api,f):null,ended:!!s.ending,quiet:experienceFinalesInAftermath(s),canVisit:!!s.ending&&!a,aftermath:a?{...structuredClone(a),places:a.siteIds.map(id=>({id,name:at(s,id)?.name||id,report:placeReport(s,id)})),response:a.choice==='listen'?'You stay to hear this living place. The people and minds here retain their own rights while you listen.':a.choice==='name'?`You leave ${s.name||'your name'} in your own account of this place. It gives you no title over another mind.`:a.choice==='quiet'?'You leave a quiet space in the account, carrying no new claim over the living and no recovery of those lost.':''}:null,sites:s.sites.filter(t=>t.discovered).map(t=>({id:t.id,name:t.name,owner:daughterAt(s,t)?.name||s.campaign.factions[t.owner]?.name||(t.owned?'Your body':'Unheld')})),vessels:(s.fleet?.vessels||[]).filter(v=>v.body.built&&v.controllerId==='player'&&v.ownerId==='player'&&v.role!=='carrier').map(v=>({id:v.id,name:`${v.role} ${v.id} at ${at(s,v.body.location)?.name||'unknown shore'}`})),hybrid:x.challenges.filter(r=>active(r)).length>1};
}
export function experienceFinalesHistory(s){
 const rows=all(s).filter(r=>!active(r)).map(r=>`${title(r)} ${r.status==='completed'?'was fulfilled through new paid work':r.status==='failed'?'failed against its actual material pressure':'was left unfinished'}${r.sourceId?` at ${at(s,r.sourceId)?.name||r.sourceId}`:''}${r.delivered?`, with ${Math.floor(r.delivered)} new source biomass actually delivered`:''}. ${r.status==='completed'?'Its remaining bodies and agreements retain their actual owners.':'The ending does not turn an unfinished attempt into success.'}`);
 const a=s.experienceFinales?.aftermath;if(a?.choice)rows.push(`The final visits returned attention to ${a.visited.map(id=>at(s,id)?.name||id).join(' and ')}. The last small choice was ${a.choice==='listen'?'to listen':a.choice==='name'?'to leave a name in the personal account':'to leave a quiet space'}.`);return rows;
}

/** Rebuild bounded, explicitly shaped state. Saved prose cannot create commands. */
export function restoreExperienceFinales(raw,s,legacy=false){
 const fail=()=>{throw new Error('Invalid playable finale record.');},fresh=createExperienceFinales(s);
 if(legacy){fresh.legacyProjectIds=(s.projects||[]).filter(p=>p.kind==='finale').map(p=>p.id);return fresh;}
 const shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o))||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();};
 const num=(n,min=0,max=1e12)=>{if(!number(n,min,max))fail();return n;},integer=(n,min=0,max=100000)=>{num(n,min,max);if(!Number.isSafeInteger(n))fail();return n;};
 const str=(v,max=2000)=>{if(typeof v!=='string'||v.length>max)fail();return v;},choice=(v,choices)=>{if(!choices.includes(v))fail();return v;};
 const bool=v=>{if(typeof v!=='boolean')fail();return v;},site=(id,nullable=false)=>{if(nullable&&id===null)return id;if(typeof id!=='string'||!at(s,id))fail();return id;};
 const list=(xs,max=100)=>{if(!Array.isArray(xs)||xs.length>max)fail();return xs;},unique=xs=>{if(new Set(xs).size!==xs.length)fail();return xs;};
 shape(raw,Object.keys(fresh));if(raw.version!==1)fail();fresh.serial=integer(raw.serial);fresh.legacyCompleted=bool(raw.legacyCompleted);
 fresh.legacyProjectIds=unique(list(raw.legacyProjectIds,30).map(id=>str(id,100)));
 const ids=new Set();
 const restoreRow=(r,scope)=>{
  const rowKeys='id kind scope status sourceId targetId siteIds actorIds vesselId startedAt endedAt stage service delivered cursor sourceStock receipts reason pendingEnding'.split(' ');shape(r,rowKeys);
  if(!/^life-finale-[1-9]\d*$/.test(r.id)||Number(r.id.slice(12))>fresh.serial||ids.has(r.id)||r.scope!==scope)fail();ids.add(r.id);
  choice(r.kind,scope==='challenge'?FINALE_CHALLENGES.map(d=>d.id):Object.keys(RESOLUTIONS));choice(r.status,['planning','active','completed','abandoned','failed']);
  site(r.sourceId,true);site(r.targetId,true);unique(list(r.siteIds,3).map(id=>site(id)));unique(list(r.actorIds,3).map(id=>{if(!mind(s,id)&&!s.campaign.factions[id])fail();return id;}));
  if(r.vesselId!==null&&(!/^vessel-[1-9]\d*$/.test(r.vesselId)||!vessel(s,r.vesselId)))fail();
  num(r.startedAt,0,s.elapsed);if(r.endedAt!==null)num(r.endedAt,r.startedAt,s.elapsed);if(active(r)!==(r.endedAt===null))fail();
  integer(r.stage,0,8);num(r.service,0,Math.min(60,s.elapsed-r.startedAt));num(r.delivered,0,1e9);integer(r.cursor,0,s.fleet?.serial||0);num(r.sourceStock);str(r.reason);
  if(r.status!=='planning'&&r.sourceId===null&&r.status!=='abandoned')fail();
  if(r.status==='planning'&&(r.sourceId||r.targetId||r.siteIds.length||r.actorIds.length||r.vesselId||r.receipts.length||r.delivered||r.service||r.stage))fail();
  if(r.status==='completed'&&r.service!==60)fail();if(r.sourceId&&!r.siteIds.includes(r.sourceId)||r.targetId&&!r.siteIds.includes(r.targetId))fail();
  if(r.pendingEnding!==null){shape(r.pendingEnding,['kind','title','body']);if(scope!=='resolution'||r.pendingEnding.kind!=='inheritance'||s.late?.outcome?.resolution!==r.kind)fail();str(r.pendingEnding.title,500);str(r.pendingEnding.body,10000);}
  const expected={host:{load:'cargo',escort:'escort'},separate:{load:'cargo',escort:'escort'},join:{load:'cargo',handover:'payment'},dominion:{'terms-0':'government','terms-1':'government','terms-2':'government'},partnership:{water:'joint',grid:'joint'},commonwealth:{'watch-1':'federation','watch-2':'federation'},resist:{wall:'build',defense:'defense'},bargain:{water:'joint',clause:'payment'},replace:{collector:'build',feeder:'build',nursery:'build'}}[r.kind];
  const steps=new Set();list(r.receipts,20).forEach(x=>{
   shape(x,'step kind refId siteId target amount baseline actorId finished completedAt requestedAt'.split(' '));
   if(steps.has(x.step)||expected[x.step]!==x.kind)fail();steps.add(x.step);str(x.step,40);choice(x.kind,['build','government','joint','federation','defense','payment','cargo','escort']);str(x.refId,100);site(x.siteId);str(x.target,100);str(x.actorId,100);num(x.amount,0,1e9);num(x.baseline,-1,1e9);bool(x.finished);num(x.requestedAt,r.startedAt,s.elapsed);if(x.completedAt!==null)num(x.completedAt,x.requestedAt,s.elapsed);if(x.finished&&x.completedAt===null)fail();
   const patterns={build:/^p[1-9]\d*$/,government:/^dominion-[1-9]\d*$/,joint:/^agreement-[1-9]\d*$/,federation:/^federation-[1-9]\d*$/,defense:/^o[1-9]\d*$/,cargo:/^vessel-[1-9]\d*$/,escort:/^g[1-9]\d*$/};if(patterns[x.kind]&&!patterns[x.kind].test(x.refId))fail();
   if(x.kind==='cargo'&&x.refId!==r.vesselId||x.kind==='payment'&&!['compact',r.vesselId].includes(x.refId))fail();
   if(x.kind==='government'&&!['0','1','2'].includes(x.target))fail();
   if(x.kind==='joint'&&!['watershed','joint-grid'].includes(x.target)||x.kind==='federation'&&x.target!=='security')fail();
   if(x.kind==='government'&&x.amount!==30||x.kind==='defense'&&x.amount!==160||x.kind==='joint'&&x.amount!==(x.target==='watershed'?250:320)||x.kind==='federation'&&![0,160].includes(x.amount)||x.kind==='escort'&&x.amount<70||x.kind==='build'&&x.amount<=0)fail();
   if(x.kind==='build'&&!['collector','feeder','nursery','bulwark','shell'].includes(x.target))fail();
  });
  if(r.stage>Object.keys(expected).length+(['host','separate'].includes(r.kind)?1:0))fail();
  if(r.status==='completed'){if(r.endedAt<r.startedAt+60-1e-7||r.receipts.some(x=>x.completedAt!==null&&x.completedAt>r.endedAt-60+1e-7))fail();if(r.stage!==(r.kind==='bargain'?2:Object.keys(expected).length+(['host','separate'].includes(r.kind)?1:0)))fail();const stewardship=r.kind==='bargain'&&['stewardship','legacy'].includes(s.lineage?.compact?.terms?.id);const mandatory=Object.keys(expected).filter(step=>!(stewardship&&step==='clause'&&!r.receipts.some(x=>x.step==='clause')));if(mandatory.some(step=>!r.receipts.some(x=>x.step===step&&x.finished)))fail();if(['host','separate'].includes(r.kind)&&r.delivered<600-1e-7)fail();}
  if(r.sourceId){
   const count=['dominion','commonwealth'].includes(r.kind)?3:['bargain','replace'].includes(r.kind)?1:2;
   if(r.siteIds.length!==count||r.siteIds[0]!==r.sourceId||(count>1?r.targetId!==r.siteIds[1]:r.targetId!==null))fail();
   const mobile=['host','separate','join'].includes(r.kind);if(mobile!==!!r.vesselId)fail();
   if(r.kind==='replace'&&r.sourceId!=='cradle')fail();
   if(r.kind==='commonwealth'&&(r.actorIds.length!==2||r.actorIds.some(id=>!s.descendants?.records.some(d=>d.daughterId===id))))fail();
   if(['partnership','bargain'].includes(r.kind)){if(r.actorIds.length<1||r.actorIds.length>count||r.actorIds.some(id=>!s.campaign.factions[id]))fail();}
   else if(r.kind!=='commonwealth'&&r.actorIds.length)fail();
  }
  for(const x of r.receipts){
   if(!['joint','federation'].includes(x.kind)&&x.actorId!=='player')fail();
   if(x.kind==='build'&&(r.kind==='replace'?x.target!==x.step:!['shell','bulwark'].includes(x.target)))fail();
   if(x.kind==='joint'&&(x.target!==(x.step==='water'?'watershed':'joint-grid')||x.siteId!==(x.step==='water'?r.sourceId:r.targetId)))fail();
   if(x.kind==='defense'&&x.target!=='defend'||x.kind==='escort'&&x.target!=='escort')fail();
   if(!r.siteIds.includes(x.siteId)&&!(x.kind==='payment'&&x.step==='clause'&&s.lineage?.sites.some(t=>t.siteId===x.siteId)))fail();
   if(x.kind==='build'){
    if(Number(x.refId.slice(1))>s.serial||!Number.isSafeInteger(x.baseline)||x.baseline<0||x.siteId!==r.sourceId)fail();
    const job=s.projects.find(j=>j.id===x.refId);if(job&&(job.kind!=='build'||job.target!==x.target||job.siteId!==x.siteId||job.cost!==x.amount||x.finished))fail();
    if(x.finished&&!at(s,x.siteId).organCosts[x.target]?.includes(x.amount)&&s.stats.lost+s.stats.recovered<x.amount-1e-7)fail();
   }
   if(x.kind==='government'){
    const index=Number(x.target),region=s.dominion?.regions[x.siteId],job=s.dominion?.jobs.find(j=>j.id===x.refId);
    if(Number(x.refId.slice(9))>(s.dominion?.serial||0)||x.step!==`terms-${index}`||x.siteId!==r.siteIds[index])fail();
    if(job&&(job.kind!=='terms'||job.siteId!==x.siteId||job.cost!==30||job.startedAt!==x.requestedAt||x.finished))fail();
    if(x.finished&&(!region||region.termsAt===null||region.termsAt<x.requestedAt||region.termsAt<=x.baseline))fail();
   }
   if(x.kind==='joint'){
    const a=s.governance?.agreements.find(a=>a.id===x.refId);if(!a||a.kind!=='joint-project'||!a.siteIds.includes(x.siteId)||a.project?.kind!==x.target||a.project.siteId!==x.siteId||a.project.cost!==x.amount||!a.participants.includes(x.actorId)||!r.actorIds.includes(x.actorId))fail();
    if(x.finished&&(!a.asset||a.asset.capital!==x.amount||a.project.progress<a.project.duration))fail();
   }
   if(x.kind==='federation'){
    const a=s.federation?.records.find(a=>a.id===x.refId),index=x.step==='watch-1'?0:1;if(!a||a.kind!=='security'||a.sourceId!==r.sourceId||a.siteId!==r.siteIds[index+1]||a.daughterId!==r.actorIds[index]||x.actorId!==a.daughterId||a.createdAt!==x.requestedAt)fail();
    if(x.amount!==a.contributions.reduce((n,c)=>n+c.amount,0)||x.finished&&(a.capital!==160||a.progress<a.duration||a.groupIds.length!==2))fail();
   }
   if(x.kind==='defense'){
    const op=s.forces?.operations.find(o=>o.id===x.refId),serial=Number(x.refId.slice(1));if(serial>(s.forces?.serial||0)||x.siteId!==r.sourceId)fail();
    if(op&&(op.actorId!=='player'||op.kind!=='defend'||op.sourceId!==r.sourceId||op.targetId!==r.sourceId||op.initialSupport!==160||op.startedAt!==x.requestedAt||x.finished&&op.status!=='won'))fail();
    if(!op&&!(s.forces?.operations.length>=40&&s.forces.operations.every(o=>Number(o.id.slice(1))>serial)))fail();
   }
   if(x.kind==='cargo'){const v=vessel(s,x.refId);if(x.siteId!==r.sourceId||x.target!=='load'||x.amount>v.totals.loaded+1e-7||x.finished&&x.amount<(r.kind==='join'?300:600))fail();}
   if(x.kind==='escort'){if(x.siteId!==r.sourceId||Number(x.refId.slice(1))>(s.forces?.serial||0))fail();}
   if(x.kind==='payment'){
    if(x.step==='handover'){if(x.refId!==r.vesselId||x.siteId!==r.targetId||x.amount!==300||x.target!=='mother-contribution'||(s.lineage?.received||0)<300)fail();const events=s.fleet?.history||[];if(!events.some(e=>e.kind==='finale-contribution'&&e.vesselId===x.refId&&e.targetId===x.siteId&&e.time===x.requestedAt&&e.amount===300)&&!(events.length>=300&&events[0].time>x.requestedAt))fail();}
    else if(x.step==='clause'){if(x.refId!=='compact'||x.target!=='provision'||x.amount<50||x.amount>300||x.amount%25||s.lineage.received<x.amount)fail();}
   }
  }
  if(r.delivered>(vessel(s,r.vesselId)?.totals.delivered||0)+1e-7)fail();
  if(r.kind==='host'&&r.sourceId&&!(r.sourceStock>0&&r.sourceStock<=6000))fail();
  return structuredClone(r);
 };
 fresh.challenges=list(raw.challenges,40).map(r=>restoreRow(r,'challenge'));fresh.resolution=raw.resolution===null?null:restoreRow(raw.resolution,'resolution');
 for(const d of FINALE_CHALLENGES)if(fresh.challenges.filter(r=>r.kind===d.id&&(active(r)||r.status==='completed')).length>1)fail();
 if(raw.aftermath!==null){const a=raw.aftermath;shape(a,['siteIds','visited','selectedId','choice','finished']);unique(list(a.siteIds,4).map(id=>site(id)));unique(list(a.visited,4).map(id=>{if(!a.siteIds.includes(id))fail();return id;}));site(a.selectedId,true);if(a.selectedId!==null&&!a.visited.includes(a.selectedId))fail();if(a.choice!==null){choice(a.choice,['listen','name','quiet']);if(a.visited.length<Math.min(2,a.siteIds.length))fail();}bool(a.finished);if(a.finished&&!a.choice)fail();fresh.aftermath=structuredClone(a);}
 return fresh;
}
