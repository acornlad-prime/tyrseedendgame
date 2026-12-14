import { territorialAccess, daughterAt, agreementAccess, JOINT_PROJECTS } from './governance.js';
import { LEGACY_ARCS, LEGACY_SCENES, legacyAt as at, legacyMind as mind, legacyLiving as living, legacyLetterBody, legacyOpening } from './campaign-legacy-content.js';
export { LEGACY_ARCS, LEGACY_SCENES } from './campaign-legacy-content.js';
const DELAY=60, MAX_PEOPLE=512, MAX_RECORDS=MAX_PEOPLE*12, EPS=1e-7;
const ok=(message='')=>({ok:true,message}),bad=message=>({ok:false,message});
const records=s=>s.campaignLegacy?.records||[];
const own=(s,d)=>d?.holdings.map(id=>at(s,id)).find(x=>x?.owned&&!x.ruined&&x.health>0&&daughterAt(s,x)?.id===d.id);
const home=s=>s.sites.find(x=>x.owned&&!x.ruined&&x.health>0&&x.core&&!daughterAt(s,x))||s.sites.find(x=>x.owned&&!x.ruined&&x.health>0&&(x.organs.heart||x.organs.stellar_heart)&&!daughterAt(s,x));
const person=(s,id)=>s.campaignLegacy?.people.find(p=>p.daughterId===id);
const prior=(s,id,index)=>records(s).find(r=>r.daughterId===id&&r.index===index);
const personalRecords=(s,id)=>records(s).filter(r=>r.daughterId===id);
const activeCompact=(s,id)=>s.governance?.agreements.find(a=>a.kind==='daughter-compact'&&a.status==='active'&&a.participants.includes(id));
const policy=s=>({feed:s.campaign.policies.feed,mind:s.campaign.policies.mind,authority:s.campaign.policies.authority});
function observe(s,d){const b=s.descendants?.records.find(r=>r.daughterId===d.id),site=own(s,d);return site?{daughterId:d.id,siteId:b?.siteId||site.id,originId:b?.id||null,observedAt:s.elapsed||0,mandate:d.mandate,status:d.status,...policy(s)}:null;}
export function createCampaignLegacy(s={}){return {version:1,serial:0,page:0,startedAt:s.elapsed||0,selected:null,people:(s.campaign?.daughters||[]).filter(living).map(d=>observe(s,d)).filter(Boolean).slice(0,MAX_PEOPLE),records:[]};}
export function campaignLegacyTick(s,f={},dt=0,api={}){
 if(!s.campaignLegacy||s.ending||!Number.isFinite(dt)||dt<=0)return;
 const known=new Set(s.campaignLegacy.people.map(p=>p.daughterId));
 for(const d of s.campaign.daughters)if(living(d)&&!known.has(d.id)&&s.campaignLegacy.people.length<MAX_PEOPLE){const p=observe(s,d);if(p){s.campaignLegacy.people.push(p);known.add(d.id);}}
}
function workStatus(s,r){
 const x=r?.receipt;if(!x)return {settled:true,status:r?.choiceId==='archive'?'interrupted':'remembered',text:r?.choiceId==='archive'?'The original voice or place could not continue. No replacement or revived body was supplied.':'The correspondence remains in this family’s own account.'};
 if(x.kind==='repair')return {settled:true,status:'paid',text:`${mind(s,x.actorId)?.name||x.actorId} spent ${x.ownerPaid} of her own local biomass at ${at(s,x.siteId)?.name||x.siteId}. Health rose from ${Math.round(x.beforeHealth*100)}% to ${Math.round(x.afterHealth*100)}%; later injury remains possible.`};
 if(x.kind==='agreement'){
  const a=s.governance?.agreements.find(a=>a.id===x.referenceId);if(!a)return {settled:true,status:'unavailable',text:'The named agreement is unavailable; no success is inferred.'};
  const complete=!!a.asset&&!a.asset.lost&&a.project?.progress>=a.project?.duration,settled=complete||a.status!=='active';
  return {settled,status:a.asset?.lost?'lost':a.status==='active'?(complete?'working':'building'):a.status,text:`${at(s,x.siteId)?.name||x.siteId}: ${x.targetId==='watershed'?'the watershed':'the shared grid'} received ${x.playerPaid} from you and ${x.ownerPaid} from ${mind(s,x.actorId)?.name||x.actorId}. ${a.asset?.lost?'Its installed asset was lost.':a.status!=='active'?`Its agreement is ${a.status}; the history does not restore its service.`:complete?'The paid shared asset is built; continuing service still depends on maintenance.':`Construction is ${Math.floor((a.project?.progress||0)/Math.max(1,a.project?.duration||1)*100)}% complete.`}`};
 }
 if(x.kind==='federation'){
  const a=s.federation?.records.find(a=>a.id===x.referenceId),settled=!!a&&['active','completed','cancelled','lost','declined','ended'].includes(a.status),delivered=a?.contributions.reduce((n,c)=>n+c.delivered,0)||0;
  return {settled,status:a?.status||'unavailable',text:`${x.targetId==='trade'?'The reciprocal supply route':'The eighty-biomass shipment'} between ${at(s,x.sourceId)?.name||x.sourceId} and ${at(s,x.siteId)?.name||x.siteId} is ${a?.status||'unavailable'}. You committed ${x.playerPaid}; ${mind(s,x.actorId)?.name||x.actorId} committed ${x.ownerPaid}.${a?.kind==='aid'?` ${Math.floor(delivered)} biomass is recorded as delivered.`:''} Freight, consumed work, returns and losses remain in the ordinary owner accounts.`};
 }
 const d=mind(s,x.actorId),place=at(s,x.siteId)?.name||x.siteId;
 const text=x.action==='daughter-gift'?`${x.playerPaid} biomass was paid from ${at(s,x.sourceId)?.name||x.sourceId} into ${d?.name||x.actorId}’s own reserve at ${place}.`:x.action==='daughter-independence'?`Her independence was recognized. Inherited transit and contributions ended; her actual bodies and stocks remained hers.`:x.action==='recall'?`She consented to integration for 80 paid biomass. Her identity remains; current status is ${d?.status||'unavailable'}.`:x.action==='daughter-compact'?`A negotiated transit and contribution compact was paid with 60 biomass. It did not transfer command over her body.`:x.action.startsWith('mandate-')?`Her actual mandate changed from the earlier ${r.mandate} instruction to ${x.targetId}. The ordinary redirection and its grievance remain in her own history.`:x.action==='policy-feed'?`Your actual feeding policy changed to ${x.targetId}, with the ordinary production, land and political consequences.`:x.action==='agreement-compensate'?`The original breached agreement received ${x.playerPaid} paid compensation; its earlier breach remains in the record.`:`The named agreement ended. Unused shares follow its ordinary settlement; completed capital is not awarded twice.`;
 return {settled:true,status:'recorded',text};
}
function nextLetter(s,p,rs=personalRecords(s,p.daughterId)){
 const last=rs.at(-1),index=rs.length;
 if(index>=12||last?.choiceId==='archive')return {index,available:false,reason:last?.choiceId==='archive'?'This correspondence ended at a recorded interruption.':'All four family arcs are in the account.'};
 const readyAt=last?last.time+DELAY:p.observedAt+30;
 if(s.elapsed<readyAt)return {index,available:false,reason:`Let ${Math.ceil(readyAt-s.elapsed)} simulated seconds pass before this next letter.`};
 const d=mind(s,p.daughterId);
 // The closing letters and the repayment question cannot claim unfinished work.
 if(living(d)&&[2,5,8,10,11].includes(index)&&last&&!workStatus(s,last).settled)return {index,available:false,reason:'The previous named undertaking must actually finish, end, or be lost before this account can describe its result.'};
 return {index,available:true,reason:''};
}
function bind(s,p,index){
 const d=mind(s,p.daughterId),site=own(s,d)||at(s,p.siteId),other=s.campaign.daughters.find(x=>x.id!==d.id&&living(x)&&own(s,x));
 const oldObligation=prior(s,d.id,9),peer=index>=10&&oldObligation?.otherId?mind(s,oldObligation.otherId):other,peerSite=index>=10&&oldObligation?.otherSiteId?at(s,oldObligation.otherSiteId):own(s,peer);
 const work=prior(s,d.id,1),agreementId=work?.receipt?.kind==='agreement'?work.receipt.referenceId:null;
 return {id:`legacy-letter-${s.campaignLegacy.serial+1}`,daughterId:d.id,index,siteId:site.id,sourceId:home(s)?.id||null,otherId:peer?.id||null,otherSiteId:peerSite?.id||null,agreementId,compactId:activeCompact(s,d.id)?.id||null,openedAt:s.elapsed,status:d.status,mandate:d.mandate,...policy(s),predecessorId:prior(s,d.id,index-1)?.id||null};
}
function unavailable(s,t){
 const d=mind(s,t.daughterId),site=at(s,t.siteId);
 if(!living(d))return d?.status==='integrated'?'She has already consented to integration. This separate address can be archived, but the correspondence cannot create another autonomous body.':'Her independent continuation is lost. Her identity and earlier letters remain; no new living answer can be supplied.';
 if(!site?.owned||site.ruined||site.health<=0||daughterAt(s,site)?.id!==d.id)return 'She no longer holds this particular living address. Close the letter to seek her actual surviving holding, or archive the interruption. No place is silently substituted.';
 return '';
}
const choice=(id,label,description,op=null)=>({id,label,description,op});
const command=(action,payload)=>({kind:'command',action,payload});
const gift=(t,amount=60,id='endow')=>choice(id,`Give her ${amount} biomass without buying a right`,`Your primary heart pays ${amount}; it becomes her property at this named holding. Her existing authority and mandate remain unchanged.`,command('daughter-gift',{id:t.daughterId,amount}));
const recognize=t=>choice('recognize','Recognize her independent boundary','End inherited central transit and contributions. Her paid anatomy, reserves and commitments stay hers; this creates no new body.',command('daughter-independence',{id:t.daughterId}));
const joint=(t,kind,id=kind)=>{const d=JOINT_PROJECTS.find(x=>x.id===kind);return choice(id,`Fund ${d.name.toLowerCase()} together`,`You pay ${d.playerCost}; she pays ${d.partnerCost} from her own reserve. ${d.duration} seconds of supplied work and continuing ordinary service are still required.`,command('joint-project',{id:kind,siteId:t.siteId,partnerId:t.daughterId}));};
const federation=(t,id,kind='aid',direction='out',peer=false)=>choice(id,kind==='trade'?'Each fund a reciprocal supply station':direction==='in'?'Accept her finite eighty-biomass return shipment':peer?'Send eighty of yours to the named sister':'Send eighty of yours to her',kind==='trade'?'Each owner pays 80 into their own located commitment. Shared transport, construction, local power and consent are required.':`${direction==='in'?'She':'You'} pays 80 from the named actual reserve, keeping the ordinary survival floor. It must travel over existing consenting routes before the recipient can use it.`,{kind:'federation',payload:{kind,direction,daughterId:peer?t.otherId:t.daughterId,siteId:peer?t.otherSiteId:t.siteId,sourceId:t.sourceId}});
function choices(s,t){
 if(unavailable(s,t))return [choice('archive','Retain the interruption in her own history','This closes the unfinished correspondence. No actor, resource, right or lost asset is restored.')];
 if(LEGACY_SCENES[t.index].closing)return [choice('remember','Keep the actual result in this family’s account','Record this completed exchange and its real outcome. No payment, body, loyalty increase or material reward is created.')];
 const voice=prior(s,t.daughterId,0),first=prior(s,t.daughterId,1),promise=prior(s,t.daughterId,3),obligation=prior(s,t.daughterId,9),a=t.agreementId&&s.governance.agreements.find(x=>x.id===t.agreementId),preferred=t.mandate==='expand'?'joint-grid':'watershed';
 switch(t.index){
 case 0:return [...(t.status==='entrusted'?[recognize(t)]:t.compactId?[choice('withdraw','Keep her free boundary and end the old compact','End the named transit and contribution agreement while preserving her existing independence.',command('agreement-terminate',{id:t.compactId}))]:[choice('compact','Ask for a negotiated passage between your homes','Pay her 60 biomass for an ordinary transit and contribution compact. She remains independent and can refuse the terms.',command('daughter-compact',{id:t.daughterId}))]),gift(t),...(t.status==='entrusted'?[choice('redirect',`Ask her to take a ${t.mandate==='expand'?'cultivate':'expand'} mandate instead`,'This is a real redirection. Ordinary refusal, loss of loyalty and grievance apply; independent minds cannot be redirected.',command(`mandate-${t.mandate==='expand'?'cultivate':'expand'}`,{id:t.daughterId}))]:[])];
 case 1:return [joint(t,preferred),joint(t,preferred==='watershed'?'joint-grid':'watershed'),...(voice&&['recognize','endow'].includes(voice.choiceId)?[choice('repair','Accept her own local tissue-repair proposal','She pays 40 from protected surplus to repair up to 20% actual damage here. Trust, full maintenance and her existing commitments govern consent. No lost anatomy regrows.',{kind:'repair'})]:[])];
 case 3:return [gift(t,120,'support'),...(t.feed!=='cultivate'?[choice('cultivate','Accept her demand for cultivated feeding','Actually change your global feeding policy to cultivate. Production, ecology and the other people’s responses follow the normal rules.',command('policy-feed',{id:'cultivate'}))]:[]),...(a?.status==='breached'?[choice('compensate','Pay the original breach compensation',`Pay the original agreement’s ${a.terms.compensation} biomass compensation to its actual partner. Its past breach remains.`,command('agreement-compensate',{id:a.id}))]:[]),...(a&&['active','breached'].includes(a.status)?[choice('release','Release the disputed shared agreement','End its continuing service. Unspent shares return only to their actual owners under the original agreement.',command('agreement-terminate',{id:a.id}))]:[])];
 case 4:return [promise?.choiceId==='release'?joint(t,first?.receipt?.targetId==='watershed'?'joint-grid':'watershed','alternate'):federation(t,'exchange','trade'),federation(t,'aid')];
 case 6:return [...(t.status==='entrusted'?[recognize(t),gift(t,120,'hold')]:[...(t.compactId?[choice('withdraw','Keep independence and end the transit compact','End inherited or negotiated central passage and contribution rights. Her independent body remains hers.',command('agreement-terminate',{id:t.compactId}))]:[choice('compact','Negotiate a paid transit compact','Pay 60 biomass into her property for limited agreed transit and contributions. She stays independent.',command('daughter-compact',{id:t.daughterId}))]),choice('recall','Ask for voluntary integration','She must freely consent under the ordinary high-trust conditions. You pay 80 and command changes over her surviving bodies; her identity stays in the history.',command('recall',{id:t.daughterId})),gift(t,120,'hold')])];
 case 7:return [...(t.status==='entrusted'?[recognize(t)]:!t.compactId?[choice('compact','Agree paid passage between separate homes','Pay the ordinary 60 biomass concession. Her independent government retains command.',command('daughter-compact',{id:t.daughterId}))]:[]),federation(t,'return','aid','in'),gift(t)];
 case 9:return [...(t.otherId?[federation(t,'sister-aid','aid','out',true)]:[federation(t,'elder-aid','aid','in')]),federation(t,'self-aid')];
 case 10:return [federation(t,'repay','aid','in'),federation(t,'forward','aid','out',!!t.otherId)];
 default:return [];
 }
}
function repairReason(s,t,api,f){
 const d=mind(s,t.daughterId),site=at(s,t.siteId);
 if(d.loyalty<70||d.grievance>20)return 'She withholds her voluntary repair below 70 loyalty or above 20 grievance.';
 if(d.project||s.fleet?.jobs.some(j=>j.actorId===d.id)||s.federation?.records.some(r=>r.daughterId===d.id&&['funding','building','returning'].includes(r.status))||s.daughterPlans?.records.some(r=>r.daughterId===d.id&&r.status==='building'))return 'She will finish her existing funded undertaking before volunteering additional work.';
 if(d.holdings.some(id=>{const x=at(s,id);return x?.owned&&(x.biomass<Math.max(80,x.reserve||0)||x.health<.65||x.brownout>30);}))return 'She must protect all her surviving bodies and their survival reserves first.';
 if(site.biomass+EPS<Math.max(80,site.reserve||0)+40)return `Her own local body needs forty surplus biomass beyond its ${Math.max(80,site.reserve||0)} protected reserve.`;
 if(site.health>=1-EPS)return 'This living body has no actual tissue damage to repair.';
 if(site.owner&&(!territorialAccess(s,site)||site.administration==='rule'))return 'Her consent cannot replace the local civic owner’s consent.';
 const r=(f||api.forecast?.(s))?.siteRates?.[site.id];
 if(!r||(r.maintenanceFactor??0)<.999||(r.service??0)<.999)return 'Her actual local maintenance and service must be fully supplied.';
 return '';
}
function execute(s,t,c,api={},f=null){
 if(!c.op)return {...ok(),receipt:null};
 if(unavailable(s,t))return bad(unavailable(s,t));
 if(t.sourceId!==home(s)?.id)return bad('Your primary funding heart changed. Close and reopen this letter to name the current real source.');
 const op=c.op,d=mind(s,t.daughterId),source=at(s,t.sourceId),site=at(s,t.siteId);
 if(op.kind==='repair'){
  const reason=repairReason(s,t,api,f);if(reason)return bad(reason);
  const beforeHealth=site.health;site.biomass-=40;d.spent+=40;s.stats.spent+=40;site.health=Math.min(1,site.health+.2);
  return {...ok(),receipt:{kind:'repair',action:'daughter-local-repair',referenceId:null,actorId:d.id,targetId:'health',sourceId:site.id,siteId:site.id,amount:40,playerPaid:0,ownerPaid:40,beforeStatus:d.status,afterStatus:d.status,beforeHealth,afterHealth:site.health}};
 }
 if(!api.command)return bad('The ordinary command gateway is unavailable.');
 const actorId=op.kind==='federation'?op.payload.daughterId:d.id,actor=mind(s,actorId),actorSite=op.kind==='federation'?at(s,op.payload.siteId):site;
 if(!actor||!actorSite||daughterAt(s,actorSite)?.id!==actorId)return bad('The named actual daughter and her original holding must still consent. No sister or reserve is substituted.');
 if(t.index===10&&c.id==='repay'){
  const previous=prior(s,t.daughterId,9),row=s.federation?.records.find(x=>x.id===previous?.receipt?.referenceId);
  if(previous?.choiceId==='sister-aid'&&(row?.status!=='completed'||row.contributions.reduce((n,x)=>n+x.delivered,0)<80-EPS))return bad('Her promised repayment is conditional on the named sister actually receiving all eighty biomass. An interrupted shipment did not earn that offer.');
 }
 if(op.action==='joint-project'){const amount=JOINT_PROJECTS.find(x=>x.id===op.payload.id).partnerCost;if(actorSite.biomass+EPS<amount+Math.max(80,actorSite.reserve||0)||actor.holdings.some(id=>{const x=at(s,id);return x?.owned&&(x.biomass<Math.max(80,x.reserve||0)||x.health<.65||x.brownout>30);}))return bad('She protects all her own bodies and retains her survival reserve before funding this joint family project.');}
 const beforeStatus=actor.status,playerBefore=s.stats.spent,ownerBefore=actor.spent;
 let result,referenceId=null,kind='command',action,targetId,amount=0;
 if(op.kind==='federation'){
  result=api.command(s,'federation-propose',op.payload);if(!result?.ok)return result||bad('The proposal could not be made.');
  referenceId=result.proposalId||s.federation.records.at(-1)?.id;
  result=api.command(s,'federation-accept',{id:referenceId});if(!result?.ok)return result||bad('The named owners could not fund this proposal.');
  kind='federation';action='federation-accept';targetId=op.payload.kind;amount=80;
 }else{
  action=op.action;targetId=action==='joint-project'?op.payload.id:action==='policy-feed'?op.payload.id:action.startsWith('mandate-')?action.slice(8):actorId;
  const ids=new Set(s.governance.agreements.map(x=>x.id));
  result=api.command(s,action,op.payload);if(!result?.ok)return result||bad('The ordinary command was refused.');
  if(action==='joint-project'){kind='agreement';referenceId=s.governance.agreements.find(x=>!ids.has(x.id))?.id;}
  else if(action==='daughter-compact')referenceId=s.governance.agreements.find(x=>!ids.has(x.id))?.id||null;
  else if(action.startsWith('agreement-'))referenceId=op.payload.id;
  amount=op.payload.amount||0;
 }
 return {...ok(),receipt:{kind,action,referenceId,actorId,targetId,sourceId:source.id,siteId:actorSite.id,amount,playerPaid:Math.max(0,s.stats.spent-playerBefore),ownerPaid:Math.max(0,mind(s,actorId).spent-ownerBefore),beforeStatus,afterStatus:mind(s,actorId).status,beforeHealth:null,afterHealth:null}};
}
function transact(s,t,c,api){
 let trial;try{trial=execute(structuredClone(s),t,c,api);}catch{return bad('The proposed family commitment could not be validated. Nothing was spent.');}if(!trial.ok)return trial;
 const before=structuredClone(s);
 try{const result=execute(s,t,c,api);if(result.ok)return result;for(const k of Object.keys(s))delete s[k];Object.assign(s,before);return result;}
 catch{for(const k of Object.keys(s))delete s[k];Object.assign(s,before);return bad('The paired family commitment did not finish. The game state was restored.');}
}
export function campaignLegacyAction(s,action,p={},api={}){
 if(!action.startsWith('life-legacy-'))return null;
 if(!s.campaignLegacy)return bad('The family correspondence account is unavailable.');
 if(action==='life-legacy-page'){const pages=Math.max(1,Math.ceil(s.campaignLegacy.people.length/12));if(!Number.isInteger(p.page)||p.page<0||p.page>=pages)return bad('Choose an existing family address page.');s.campaignLegacy.page=p.page;return ok();}
 if(action==='life-legacy-close'){s.campaignLegacy.selected=null;return ok('The letter remains available; time and other work are unchanged.');}
 if(s.ending)return bad('This life has ended. Its family account remains readable.');
 if(s.event||s.lifeStory?.pending)return bad('Finish or defer the current campaign decision before answering a family letter.');
 if(action==='life-legacy-open'){
  const p0=person(s,p.daughterId);if(!p0)return bad('No actual daughter has entered this family account.');const next=nextLetter(s,p0);if(!next.available)return bad(next.reason);
  const t=bind(s,p0,next.index);s.campaignLegacy.serial++;s.campaignLegacy.selected=t;return ok();
 }
 if(action!=='life-legacy-choice')return bad('Unknown family correspondence instruction.');
 const t=s.campaignLegacy.selected;if(!t||t.id!==p.id)return bad('That answer belongs to a different or already closed letter.');
 if(personalRecords(s,t.daughterId).length!==t.index)return bad('This stage was already answered.');
 const c=choices(s,t).find(c=>c.id===p.choiceId);if(!c)return bad('This answer does not belong to her current letter.');
 if(t.index%3===2&&!unavailable(s,t)&&!workStatus(s,prior(s,t.daughterId,t.index-1)).settled)return bad('The real undertaking is still unfinished; this letter cannot claim its outcome.');
 const result=transact(s,t,c,api);if(!result.ok)return result;
 const r={...t,time:s.elapsed,choiceId:c.id,receipt:result.receipt};s.campaignLegacy.records.push(r);s.campaignLegacy.selected=null;
 api.note?.(s,`${mind(s,t.daughterId)?.name||t.daughterId} — ${LEGACY_SCENES[t.index].title}: ${c.label}.`,'story');
 return ok(c.op?'The actual owners, costs and rights remain in the ordinary world and this family’s account.':'The letter is kept without inventing a material reward.');
}
function selectedView(s,t,api,f){
 const p=person(s,t.daughterId),before=prior(s,t.daughterId,t.index-1),account=workStatus(s,before),outcome=({working:'The shared work is now built at the place you named.',active:'The shared route is working.',completed:'The named shipment has arrived.',lost:'The undertaking was lost; remembering it did not bring it back.',cancelled:'That undertaking ended before it could deliver what was promised.',ended:'The undertaking ended, and its old rights stayed ended.',breached:'The earlier agreement could no longer keep its terms.',paid:'Her own reserve became living repair in her own body.',recorded:'The choice you made is already part of her daily life.',interrupted:'The correspondence could not continue at its original address.'})[account.status]||'What happened remains in the account, including what was left unfinished.';
 return {...structuredClone(t),...LEGACY_SCENES[t.index],name:mind(s,t.daughterId)?.name||t.daughterId,siteName:at(s,t.siteId)?.name||t.siteId,body:unavailable(s,t)||legacyLetterBody(s,p,t,outcome),account:before?account.text:null,choices:choices(s,t).map(c=>{
  let reason='';if(c.op)try{const r=execute(structuredClone(s),t,c,api,f);if(!r.ok)reason=r.message;}catch{reason='This material commitment cannot currently be validated.';}
  return {id:c.id,label:c.label,description:c.description,disabledReason:reason};
 })};
}
export function campaignLegacyHistory(s){return records(s).slice(-96).map(r=>({id:r.id,actorId:r.daughterId,otherId:r.otherId,siteId:r.siteId,time:r.time,arc:LEGACY_SCENES[r.index].arc,title:LEGACY_SCENES[r.index].title,stage:r.index%3+1,choiceId:r.choiceId,receipt:r.receipt?structuredClone(r.receipt):null,...workStatus(s,r)}));}
export function campaignLegacyEpilogue(s){
 const byActor=new Map();for(const r of records(s)){if(!byActor.has(r.daughterId))byActor.set(r.daughterId,[]);byActor.get(r.daughterId).push(r);}
 return (s.campaignLegacy?.people||[]).filter(p=>byActor.has(p.daughterId)).slice(-16).map(p=>{
  const rs=byActor.get(p.daughterId),d=mind(s,p.daughterId),last=rs.at(-1),b=s.descendants?.records.find(x=>x.id===p.originId),arcs=LEGACY_ARCS.filter((_,i)=>rs.some(r=>r.index===i*3+2&&r.choiceId==='remember')).map(a=>a.name.toLowerCase());
  return `${d?.name||p.daughterId}, ${b?'born through a paid material founding':'an entrusted daughter with her own prior identity'} at ${at(s,p.siteId)?.name||p.siteId}, remains ${d?.status||'unavailable'}. ${arcs.length?`Her account completed ${arcs.join('; ')}.`:`${rs.length} family letters remain, with unfinished questions kept unfinished.`} ${last.choiceId==='archive'?'The correspondence ended at an actual interruption. ':''}${workStatus(s,[...rs].reverse().find(r=>r.receipt)||last).text}`;
 });
}
export function campaignLegacyView(s,api={},f=null){
 if(!s.campaignLegacy)return null;
 const byActor=new Map();for(const r of records(s)){if(!byActor.has(r.daughterId))byActor.set(r.daughterId,[]);byActor.get(r.daughterId).push(r);}
 const people=s.campaignLegacy.people.map(p=>{const rs=byActor.get(p.daughterId)||[],next=nextLetter(s,p,rs),d=mind(s,p.daughterId);return {daughterId:p.daughterId,name:d?.name||p.daughterId,origin:p.originId?'Paid material birth':'Entrusted existing body',siteName:at(s,p.siteId)?.name||p.siteId,status:d?.status||'unavailable',letters:rs.length,title:LEGACY_SCENES[next.index]?.title||'A completed family account',available:next.available&&!s.ending&&!s.event&&!s.lifeStory?.pending,reason:next.reason,originText:legacyOpening(s,p)};});
 const pageCount=Math.max(1,Math.ceil(people.length/12)),page=Math.min(s.campaignLegacy.page,pageCount-1);
 return {selected:s.campaignLegacy.selected?selectedView(s,s.campaignLegacy.selected,api,f):null,people:people.slice(page*12,page*12+12),page,pageCount,peopleCount:people.length,availableCount:people.filter(p=>p.available).length,recordCount:records(s).length,records:campaignLegacyHistory(s).slice(-12).reverse(),endings:campaignLegacyEpilogue(s)};
}

function savedOperation(s,r){
 const p=(action,payload)=>command(action,payload),fed=(direction='out',kind='aid',peer=false)=>({kind:'federation',payload:{kind,direction,daughterId:peer?r.otherId:r.daughterId,siteId:peer?r.otherSiteId:r.siteId,sourceId:r.sourceId}}),giftOp=amount=>p('daughter-gift',{id:r.daughterId,amount}),recognition=p('daughter-independence',{id:r.daughterId});
 if(r.choiceId==='archive')return null;
 if(r.index%3===2)return r.choiceId==='remember'?null:undefined;
 switch(r.index){
 case 0:return ({recognize:r.status==='entrusted'?recognition:undefined,compact:r.status==='independent'&&!r.compactId?p('daughter-compact',{id:r.daughterId}):undefined,withdraw:r.status==='independent'&&r.compactId?p('agreement-terminate',{id:r.compactId}):undefined,endow:giftOp(60),redirect:r.status==='entrusted'?p(`mandate-${r.mandate==='expand'?'cultivate':'expand'}`,{id:r.daughterId}):undefined})[r.choiceId];
 case 1:if(['watershed','joint-grid'].includes(r.choiceId))return p('joint-project',{id:r.choiceId,siteId:r.siteId,partnerId:r.daughterId});return r.choiceId==='repair'&&['recognize','endow'].includes(prior(s,r.daughterId,0)?.choiceId)?{kind:'repair'}:undefined;
 case 3:return ({support:giftOp(120),cultivate:r.feed!=='cultivate'?p('policy-feed',{id:'cultivate'}):undefined,compensate:r.agreementId?p('agreement-compensate',{id:r.agreementId}):undefined,release:r.agreementId?p('agreement-terminate',{id:r.agreementId}):undefined})[r.choiceId];
 case 4:{const release=prior(s,r.daughterId,3)?.choiceId==='release',first=prior(s,r.daughterId,1);return ({alternate:release?p('joint-project',{id:first?.receipt?.targetId==='watershed'?'joint-grid':'watershed',siteId:r.siteId,partnerId:r.daughterId}):undefined,exchange:!release?fed('out','trade'):undefined,aid:fed()})[r.choiceId];}
 case 6:return ({recognize:r.status==='entrusted'?recognition:undefined,hold:giftOp(120),compact:r.status==='independent'&&!r.compactId?p('daughter-compact',{id:r.daughterId}):undefined,withdraw:r.status==='independent'&&r.compactId?p('agreement-terminate',{id:r.compactId}):undefined,recall:r.status==='independent'?p('recall',{id:r.daughterId}):undefined})[r.choiceId];
 case 7:return ({recognize:r.status==='entrusted'?recognition:undefined,compact:r.status==='independent'&&!r.compactId?p('daughter-compact',{id:r.daughterId}):undefined,return:fed('in'),endow:giftOp(60)})[r.choiceId];
 case 9:return ({'sister-aid':r.otherId?fed('out','aid',true):undefined,'elder-aid':!r.otherId?fed('in'):undefined,'self-aid':fed()})[r.choiceId];
 case 10:return ({repay:fed('in'),forward:fed('out','aid',!!r.otherId)})[r.choiceId];
 default:return undefined;
 }
}
/** Native receipts are checked against actual paid owner records. Historical
 * references survive later integration, withdrawn rights and destroyed bodies. */
export function restoreCampaignLegacy(raw,s,legacy=false){
 if(legacy)return createCampaignLegacy(s);
 const fail=()=>{throw new Error('Invalid generational correspondence account.');};
 const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
 const array=(x,max)=>{if(!Array.isArray(x)||x.length>max||Object.keys(x).length!==x.length)fail();};
 const num=(x,min=0,max=s.elapsed)=>{if(!Number.isFinite(x)||x<min||x>max)fail();};
 const enumeration=(x,values)=>{if(!values.includes(x))fail();};
 const moods=x=>{enumeration(x.mandate,['cultivate','expand','shelter']);enumeration(x.status,['entrusted','independent','integrated','lost']);enumeration(x.feed,['cultivate','mixed','consume']);enumeration(x.mind,['central','commonwealth']);enumeration(x.authority,['negotiated','tribute','rule']);};
 shape(raw,['version','serial','page','startedAt','selected','people','records']);if(!Number.isInteger(raw.page)||raw.page<0||raw.page>42)fail();if(raw.version!==1||!Number.isInteger(raw.serial)||raw.serial<0||raw.serial>1e9)fail();num(raw.startedAt);array(raw.people,MAX_PEOPLE);array(raw.records,MAX_RECORDS);if(raw.page>=Math.max(1,Math.ceil(raw.people.length/12)))fail();
 const ids=new Set(),context={...s,campaignLegacy:raw};
 const historic=(a,time,text=null)=>!!a?.history?.some(h=>h.time===time&&(text===null||h.text===text))||!!(a?.history?.length>=30&&a.history[0].time>time);
 for(const p of raw.people){
  shape(p,['daughterId','siteId','originId','observedAt','mandate','status','feed','mind','authority']);if(ids.has(p.daughterId)||!mind(s,p.daughterId)||!at(s,p.siteId))fail();ids.add(p.daughterId);num(p.observedAt,raw.startedAt);moods(p);if(!['entrusted','independent'].includes(p.status))fail();
  const b=s.descendants?.records.find(x=>x.daughterId===p.daughterId);if(p.originId===null){if(b)fail();}else if(!b||p.originId!==b.id||p.siteId!==b.siteId||b.bornAt>p.observedAt)fail();
 }
 const letterKeys=['id','daughterId','index','siteId','sourceId','otherId','otherSiteId','agreementId','compactId','openedAt','status','mandate','feed','mind','authority','predecessorId'];
 let previousNumber=0,previousTime=raw.startedAt;const seen=new Set(),counts=new Map(),lastByActor=new Map(),paidRepairs=new Map(),gifts=new Map();let directPlayerPaid=0;
 const validateLetter=t=>{
  if(typeof t.id!=='string'||!/^legacy-letter-[1-9]\d*$/.test(t.id))fail();const n=Number(t.id.slice(14));if(n>raw.serial||n<=previousNumber||seen.has(t.id))fail();seen.add(t.id);previousNumber=n;
  if(!ids.has(t.daughterId)||!at(s,t.siteId)||t.sourceId!==null&&!at(s,t.sourceId)||!Number.isInteger(t.index)||t.index<0||t.index>=12)fail();
  if(t.otherId===null){if(t.otherSiteId!==null)fail();}else if(t.otherId===t.daughterId||!mind(s,t.otherId)||!at(s,t.otherSiteId))fail();
  moods(t);num(t.openedAt,raw.startedAt);const p=raw.people.find(p=>p.daughterId===t.daughterId),last=lastByActor.get(t.daughterId),expected=counts.get(t.daughterId)||0;
  if(t.index!==expected||t.predecessorId!==(last?.id||null)||last?.choiceId==='archive'||t.openedAt<(last?last.time+DELAY:p.observedAt+30)-EPS)fail();
  const first=prior(context,t.daughterId,1),expectedAgreement=t.index>1&&first?.receipt?.kind==='agreement'?first.receipt.referenceId:null;
  if(t.agreementId!==expectedAgreement)fail();
  if(t.agreementId!==null&&!s.governance?.agreements.some(a=>a.id===t.agreementId&&a.kind==='joint-project'&&a.participants.includes(t.daughterId)))fail();
  if(t.compactId!==null&&!s.governance?.agreements.some(a=>a.id===t.compactId&&a.kind==='daughter-compact'&&a.participants.includes(t.daughterId)))fail();
  if(t.index>=10){const earlier=prior(context,t.daughterId,9);if(earlier?.otherId&&(t.otherId!==earlier.otherId||t.otherSiteId!==earlier.otherSiteId))fail();}
 };
 for(const r of raw.records){
  shape(r,[...letterKeys,'time','choiceId','receipt']);validateLetter(r);num(r.time,r.openedAt);if(r.time<previousTime)fail();previousTime=r.time;
  if(typeof r.choiceId!=='string')fail();const op=savedOperation(context,r);if(op===undefined)fail();
  if(!op){if(r.receipt!==null)fail();}else{
   if(!['entrusted','independent'].includes(r.status)||!r.sourceId)fail();
   const x=r.receipt;shape(x,['kind','action','referenceId','actorId','targetId','sourceId','siteId','amount','playerPaid','ownerPaid','beforeStatus','afterStatus','beforeHealth','afterHealth']);
   for(const key of ['amount','playerPaid','ownerPaid'])num(x[key],0,1e9);enumeration(x.beforeStatus,['entrusted','independent']);enumeration(x.afterStatus,['entrusted','independent','integrated']);
   const actorId=op.kind==='federation'?op.payload.daughterId:r.daughterId,siteId=op.kind==='federation'?op.payload.siteId:r.siteId;
   if(x.actorId!==actorId||x.siteId!==siteId||x.sourceId!==(op.kind==='repair'?r.siteId:r.sourceId))fail();
   if(op.kind==='repair'){
    if(x.kind!=='repair'||x.action!=='daughter-local-repair'||x.referenceId!==null||x.targetId!=='health'||x.amount!==40||x.playerPaid!==0||x.ownerPaid!==40||x.beforeStatus!==x.afterStatus)fail();
    num(x.beforeHealth,0,1-EPS);num(x.afterHealth,0,1);if(Math.abs(x.afterHealth-Math.min(1,x.beforeHealth+.2))>EPS)fail();paidRepairs.set(actorId,(paidRepairs.get(actorId)||0)+40);
   }else{
    if(x.beforeHealth!==null||x.afterHealth!==null)fail();
    if(op.kind==='federation'){
     const a=s.federation?.records.find(a=>a.id===x.referenceId),p=op.payload,playerPaid=p.kind==='trade'||p.direction==='out'?80:0,ownerPaid=p.kind==='trade'||p.direction==='in'?80:0;
     if(x.kind!=='federation'||x.action!=='federation-accept'||x.targetId!==p.kind||x.amount!==80||x.playerPaid!==playerPaid||x.ownerPaid!==ownerPaid||x.beforeStatus!==x.afterStatus||!a||a.daughterId!==actorId||a.sourceId!==r.sourceId||a.siteId!==siteId||a.kind!==p.kind||a.direction!==p.direction||a.parentId!==null||a.createdAt!==r.time||a.acceptedAt!==r.time||!a.consents.player||!a.consents.daughter)fail();
     if(a.contributions.filter(c=>c.actorId==='player').reduce((n,c)=>n+c.amount,0)!==playerPaid||a.contributions.filter(c=>c.actorId===actorId).reduce((n,c)=>n+c.amount,0)!==ownerPaid)fail();
     if(r.index===10&&r.choiceId==='repay'&&prior(context,r.daughterId,9)?.choiceId==='sister-aid'){const old=s.federation.records.find(a=>a.id===prior(context,r.daughterId,9).receipt.referenceId);if(old?.status!=='completed'||old.contributions.reduce((n,c)=>n+c.delivered,0)<80-EPS)fail();}
    }else if(op.action==='joint-project'){
     const def=JOINT_PROJECTS.find(d=>d.id===op.payload.id),a=s.governance?.agreements.find(a=>a.id===x.referenceId);
     if(x.kind!=='agreement'||x.action!=='joint-project'||x.targetId!==def.id||x.amount!==0||x.playerPaid!==def.playerCost||x.ownerPaid!==def.partnerCost||x.beforeStatus!==x.afterStatus||!a||a.kind!=='joint-project'||a.participants[1]!==actorId||!a.siteIds.includes(siteId)||a.project?.kind!==def.id||a.project.siteId!==siteId||!historic(a,r.time))fail();
     if(a.contributions.find(c=>c.actorId==='player')?.amount!==x.playerPaid||a.contributions.find(c=>c.actorId===actorId)?.amount!==x.ownerPaid||a.contributions.find(c=>c.actorId==='player')?.siteId!==r.sourceId||a.contributions.find(c=>c.actorId===actorId)?.siteId!==siteId)fail();
    }else{
     const action=op.action,targetId=action==='policy-feed'?op.payload.id:action.startsWith('mandate-')?action.slice(8):actorId;
     let expectedPaid=action==='daughter-gift'?op.payload.amount:action==='recall'?80:action==='daughter-compact'?60:0;
     const a=x.referenceId&&s.governance?.agreements.find(a=>a.id===x.referenceId);
     if(action==='agreement-compensate'){if(!a||a.id!==r.agreementId||!historic(a,r.time,'The agreed compensation is paid; the participants resume their terms.'))fail();expectedPaid=a.terms.compensation;}
     if(action==='agreement-terminate'&&(!a||a.id!==(r.choiceId==='withdraw'?r.compactId:r.agreementId)))fail();
     if(action==='daughter-compact'&&(!a||a.kind!=='daughter-compact'||a.participants[1]!==actorId||!historic(a,r.time)))fail();
     if(!['agreement-compensate','agreement-terminate','daughter-compact'].includes(action)&&x.referenceId!==null)fail();
     if(x.kind!=='command'||x.action!==action||x.targetId!==targetId||x.amount!==(op.payload.amount||0)||x.playerPaid!==expectedPaid||x.ownerPaid!==0)fail();
     if(action==='daughter-independence'){if(x.beforeStatus!=='entrusted'||x.afterStatus!=='independent')fail();}else if(action==='recall'){if(x.afterStatus!=='integrated')fail();}else if(x.beforeStatus!==x.afterStatus)fail();
     if(action==='daughter-gift'||action==='daughter-compact'||action==='agreement-compensate')gifts.set(actorId,(gifts.get(actorId)||0)+expectedPaid);
     directPlayerPaid+=expectedPaid;
    }
   }
  }
  counts.set(r.daughterId,r.index+1);lastByActor.set(r.daughterId,r);
 }
 if(raw.selected!==null){shape(raw.selected,letterKeys);validateLetter(raw.selected);}
 for(const [id,amount]of paidRepairs)if((mind(s,id).spent||0)+EPS<amount)fail();
 for(const [id,amount]of gifts)if((mind(s,id).earned||0)+EPS<amount)fail();
 if(s.stats.spent+EPS<directPlayerPaid)fail();
 return structuredClone(raw);
}
