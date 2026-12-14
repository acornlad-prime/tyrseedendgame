import { validatePassengerPortraitArchives } from './passenger-portrait-identity.js';
import { MIND_TERMS } from './hunger-minds-content.js';
import { nativeNamedHouseholdPopulation, householdSurvivingCensusAfterBodyLoss, validateNamedHouseholdIdentity, namedHouseholdPlanetaryCaptureLocation, validateNamedHouseholdPlanetaryCaptures } from './named-household-identity.js';
import {cohortPortraitSeat,cohortPortraitReservationReason} from './cohort-portrait-reservations.js';
import { hungerMindsHouseholdLocation, restoreHungerMinds } from './hunger-minds.js';
import { retainedHouseholdReserved, retainedHouseholdTransfer } from './hunger-minds-continuity.js';
import { ORGANS } from './content.js';
import { anatomyBuildReason } from './anatomy.js';
import { daughterAt } from './governance.js';
import { descendantPolicy } from './descendants.js';
import { SOCIETY_FAMILIES, SOCIETY_PROJECTS, SOCIETY_REVIEW_SECONDS as INTERVAL, SOCIETY_TIME_NOTE } from './evolution-society-content.js';
const EPS=1e-7, MAX_PAIRS=128, MAX_PROJECTS=256;
const at=(s,id)=>s.sites.find(t=>t.id===id),mind=(s,id)=>s.campaign.daughters.find(d=>d.id===id),definition=id=>SOCIETY_FAMILIES.find(d=>d.id===id);
const ok=(message='',extra={})=>({ok:true,message,...extra}),bad=message=>({ok:false,message});
const floor=t=>Math.max(80,t?.reserve||0),live=d=>d?.status==='independent';
const own=(s,id,t)=>live(mind(s,id))&&t?.owned&&!t.ruined&&t.health>0&&daughterAt(s,t)?.id===id;
const roots=(s,id)=>(mind(s,id)?.holdings||[]).map(x=>at(s,x)).filter(t=>own(s,id,t));
const alive=(s,id)=>roots(s,id).some(t=>t.core||t.organs.heart||t.organs.stellar_heart);
const adjacent=(s,a,b)=>roots(s,a).flatMap(source=>roots(s,b).filter(target=>source.neighbors.includes(target.id)&&target.neighbors.includes(source.id)).map(target=>({source,target})));
const fresh=(s,id)=>s.evolutionSociety.pairs.find(p=>p.id===id);
const pairName=(s,p)=>`${mind(s,p.aId)?.name||p.aId} and ${mind(s,p.bId)?.name||p.bId}`;
/** Portraits share positions in an already paid civic journey. Cancelled or
 * unlocated portraits keep their historical positions; seats are never recycled. */
export function residentPortraitReservations(s,journeyId) {
 return [...(s.evolutionSociety?.households||[]).filter(h=>h.journey?.id===journeyId).map(h=>({kind:'household',id:h.id,after:h.journey.after,count:2})),...(s.earthObservers?.people||[]).filter(p=>p.journey?.id===journeyId).map(p=>({kind:'observer',id:p.id,after:p.journey.after,count:1}))];
}
export function residentPortraitReservationEnd(s,journeyId) {
 const j=s.campaignResidents?.journeys.find(j=>j.id===journeyId);return Math.max(j?.moved||0,...residentPortraitReservations(s,journeyId).map(r=>r.after+r.count));
}
export function residentPortraitReservationReason(s,journeyId) {
 const j=s.campaignResidents?.journeys.find(j=>j.id===journeyId),rs=residentPortraitReservations(s,journeyId).sort((a,b)=>a.after-b.after);let end=0;
 for(const r of rs){if(!j||!Number.isSafeInteger(r.after)||r.after<end||r.after+r.count>j.planned)return 'Named travelers overlap or exceed the funded journey’s places.';end=r.after+r.count;}return '';
}
const activeAid=r=>['moving','returning'].includes(r.status);
const history=(s,kind,subjectId,text,referenceId=null)=>{const x=s.evolutionSociety;x.history.push({time:s.elapsed,kind,subjectId,text,referenceId});x.history=x.history.slice(-160);};
const rememberMind=(s,d,text)=>{d.history.push({time:s.elapsed,text});d.history=d.history.slice(-40);};
export function createEvolutionSociety(s={}){return {version:1,startedAt:s.elapsed||0,clock:0,serial:0,households:[],pairs:[],projects:[],history:[]};}
function represented(s,o){const t=at(s,o.siteId);return Math.max(0,(t?.population||0)-(s.settlements?.cohorts||[]).filter(c=>c.location==='site'&&c.siteId===o.siteId&&c.civicId!==o.civicId).reduce((n,c)=>n+c.count,0));}
function enrollHomes(s){
 for(const d of SOCIETY_FAMILIES){if(s.evolutionSociety.households.some(h=>h.id===d.id))continue;
  const o=s.campaignResidents?.organizations.find(o=>o.id===d.organizationId),t=o&&at(s,o.siteId);if(!o||!t?.discovered||t.ruined||represented(s,o)<2)continue;
  const cohort=(s.settlements?.cohorts||[]).find(c=>c.location==='site'&&c.siteId===t.id&&c.civicId===d.civicId&&cohortPortraitSeat(s,c.id,2)!==null);
  if(!cohort&&(t.population-(s.settlements?.cohorts||[]).filter(c=>c.location==='site'&&c.siteId===t.id).reduce((n,c)=>n+c.count,0)-nativeNamedHouseholdPopulation(s,t)-(s.earthObservers?.people||[]).filter(p=>!p.cohort&&p.siteId===t.id&&p.status==='corresponding').length)<2)continue;
  const h={id:d.id,organizationId:o.id,originId:t.id,siteId:t.id,cohortId:cohort?.id||null,formedAt:s.elapsed,status:'home',generation:'shared',entries:[],last:null,journey:null};
  if(cohort)h.cohortSeat=cohortPortraitSeat(s,cohort.id,2);
  s.evolutionSociety.households.push(h);history(s,'household',h.id,`${d.elder} and ${d.younger} are met at ${t.name}. They belong to its existing population.`);
 }
}
function actualLocation(s,h){
 const custody=namedHouseholdPlanetaryCaptureLocation(h);if(custody)return custody;
 const retained=hungerMindsHouseholdLocation(s,h);if(retained)return retained;
 if(householdSurvivingCensusAfterBodyLoss(s,h))return {status:'home',siteId:h.siteId,reason:'The local organism was destroyed, but the unchanged resident census still contains this household. No human death or arrival occurred.'};
 if(['lost','unlocated'].includes(h.status))return {status:h.status,siteId:h.siteId,reason:h.status==='lost'?'The recorded household was lost with its actual home or passenger cohort.':'The census no longer supports locating this household. No arrival or death is invented.'};
 if(h.cohortId){const c=s.settlements?.cohorts.find(c=>c.id===h.cohortId);if(!c||c.count<2)return {status:'unlocated',siteId:h.siteId,reason:'The original passenger record no longer locates both household members together.'};if(c.location==='lost')return {status:'lost',siteId:h.siteId,reason:'Their actual passenger cohort is recorded lost.'};if(c.location==='ark')return {status:'aboard',siteId:null,reason:'Both remain inside the original located passenger cohort aboard its actual vessel.'};const t=at(s,c.siteId);if((t?.ruined||t?.health<=0&&t?.owned)&&!(t?.population>=c.count))return {status:'unlocated',siteId:c.siteId,reason:'The damaged body no longer locates the surviving passenger census. No person death is inferred from tissue loss.'};if(t?.population>=2)return {status:'home',siteId:c.siteId,reason:''};return {status:'unlocated',siteId:c.siteId,reason:'The passenger record and actual local census no longer support this address.'};}
 if(h.journey){const j=s.campaignResidents?.journeys.find(j=>j.id===h.journey.id);if(j&&j.moved>=h.journey.after+2){const t=at(s,j.targetId);if(t?.population>=2&&!t.ruined)return {status:'home',siteId:t.id,reason:'Their two places have arrived through the paid civic population transfer.'};return {status:t?.ruined?'lost':'unlocated',siteId:j.targetId,reason:'The destination no longer supports their recorded arrival.'};}if(j&&j.moved>h.journey.after)return {status:'unlocated',siteId:h.siteId,reason:'The interrupted installment does not locate both family members together. No reunion is invented.'};}
 const knownLoss=(s.hungerSwarm?.losses||[]).find(l=>l.siteId===h.siteId&&l.time>=h.formedAt&&l.population>0);if(knownLoss)return {status:'unlocated',siteId:h.siteId,reason:'Their community suffered recorded casualties, but no member-specific disposition locates this household.'};
 const t=at(s,h.siteId);if(t?.ruined&&!(t.population>=2))return {status:'unlocated',siteId:h.siteId,reason:'The ruined local body does not establish a household death or departure; its census needs reconciliation.'};if(!t||t.population<2)return {status:'unlocated',siteId:h.siteId,reason:'No located departure identifies where this household went. Their account stays unfinished.'};return {status:'home',siteId:h.siteId,reason:''};
}
function conditions(s,h,f={}){const location=actualLocation(s,h),t=at(s,location.siteId),d=definition(h.id),r=t&&f.siteRates?.[t.id],o=s.campaignResidents?.organizations.find(o=>o.id===h.organizationId);const ecology=s.regionalDevelopment?.regions?.[t?.id]?.ecology??1,extraction=s.dominion?.regions?.[t?.id]?.extraction??0;
 const service=t?.owned?(r?.service??0):1,health=t?.owned?t.health:1,attack=(s.forces?.operations||[]).some(x=>['moving','fighting','holding'].includes(x.status)&&x.targetId===t?.id&&x.kind!=='defend'&&x.actorId!==d.civicId);
 const badLocal=location.status!=='home'||service<.95||health<.8||attack||d.id==='garden-house'&&(ecology<.6||t?.owned&&s.campaign.policies.feed==='consume')||d.id==='shift-house'&&extraction>35;
 const project=(s.institutions?.projects||[]).find(p=>p.siteId===t?.id&&p.kind===d.project&&p.status==='active');
 const agreement=(s.campaignResidents?.agreements||[]).find(a=>a.organizationId===h.organizationId&&a.siteId===t?.id&&a.status==='honored');
 return {...location,service,health,ecology,extraction,attack,bad:badLocal,evidenceId:project?.id||agreement?.id||null,representative:o?.representative??0};
}
function addEntry(s,h,id,title,text,evidenceId=null){if(h.entries.some(e=>e.id===id))return false;h.entries.push({id,title,text,time:s.elapsed,siteId:h.siteId,evidenceId});history(s,'family-entry',h.id,`${title}: ${text}`,evidenceId);return true;}
function observeHomes(s,f){for(const h of s.evolutionSociety.households){const now=conditions(s,h,f),previous=h.last;if(h.status!==now.status||h.siteId!==now.siteId){const old=h.siteId;h.status=now.status;h.siteId=now.siteId;history(s,'whereabouts',h.id,now.reason||(now.status==='home'?`The original passenger record locates the household at ${at(s,now.siteId)?.name}, after ${at(s,old)?.name||'its voyage'}.`:'Their location changed in the real passenger record.'),h.cohortId||h.journey?.id||null);}
 if(now.status==='home'&&h.entries.some(e=>e.id==='meet')){
  const d=definition(h.id);
  if(now.bad&&now.status==='home')addEntry(s,h,'strain','The work comes home',`${d.trouble} Their local service is ${Math.round(now.service*100)}%, shelter ${Math.round(now.health*100)}%${d.id==='garden-house'?`, ecology ${Math.round(now.ecology*100)}%`:''}.`);
  if(!now.bad&&h.entries.some(e=>e.id==='strain')&&now.evidenceId)addEntry(s,h,'recovery','What the repair changed',d.recovery,now.evidenceId);
  if(previous?.representative===0&&now.representative===1)addEntry(s,h,'council','A different person at the meeting','The constituency has actually replaced its delegate. The family keeps its earlier promises in the book and asks the new delegate to read them.');
  if(now.status==='home'&&h.siteId!==h.originId)addEntry(s,h,'arrival','The same cup at another table',`${d.keepsake} reaches ${at(s,h.siteId)?.name} with the located household. They have a real destination and still have to learn its routines.`,h.cohortId||h.journey?.id||retainedHouseholdTransfer(s.hungerMinds,h,s.elapsed)?.id||null);
  if(['lost','unlocated'].includes(now.status))addEntry(s,h,'interrupted','An unfinished household book',now.reason);
 }
 h.last={time:s.elapsed,...now};
}}
function pairDispute(s,p){if(!alive(s,p.aId)||!alive(s,p.bId))return 'An original mind no longer has independent living command.';if(!adjacent(s,p.aId,p.bId).length)return 'Their surviving bodies no longer share a direct border.';const a=mind(s,p.aId),b=mind(s,p.bId);if(a.grievance>65||b.grievance>65)return `${a.grievance>65?a.name:b.name} withdraws from extra commitments while her own grievances remain unresolved.`;
 if(a.project?.kind==='expand'&&b.project?.kind==='expand'&&a.project.target===b.project.target)return `Both actual paid expansion plans name ${at(s,a.project.target)?.name}. Neither can grant the other’s land rights.`;
 if(adjacent(s,p.aId,p.bId).some(({source,target})=>descendantPolicy(s,a,source)==='consume'&&b.mandate==='shelter'||descendantPolicy(s,b,target)==='consume'&&a.mandate==='shelter'))return 'One neighbor is committed to shelter while the other consumes finite ground. A shared family does not settle that disagreement.';
 const rival=s.campaignRivals?.pairs.find(r=>[r.aId,r.bId].includes(p.aId)&&[r.aId,r.bId].includes(p.bId));return rival?.status==='dispute'?rival.reason:'';
}
function enrollPairs(s){const ds=s.campaign.daughters.filter(d=>live(d)&&alive(s,d.id));for(let i=0;i<ds.length;i++)for(let j=i+1;j<ds.length;j++){const [a,b]=[ds[i],ds[j]].sort((a,b)=>a.id.localeCompare(b.id));if(s.evolutionSociety.pairs.length>=MAX_PAIRS||!adjacent(s,a.id,b.id).length||s.evolutionSociety.pairs.some(p=>p.aId===a.id&&p.bId===b.id))continue;const p={id:`society-pair-${++s.evolutionSociety.serial}`,aId:a.id,bId:b.id,metAt:s.elapsed,status:'neighbors',reason:'',heard:[],projects:[],aidIds:[],lastProposalAt:null};s.evolutionSociety.pairs.push(p);history(s,'neighbors',p.id,`${a.name} and ${b.name} exchange return addresses across an actual border. The correspondence is theirs; your family account now has a conversation you did not begin.`);}}
const matches=(d,m)=>d?.project?.kind==='build'&&d.project.target===m.organId&&d.project.siteId===m.siteId&&d.project.cost===m.cost&&d.project.duration===m.duration&&d.decisions===m.decision;
function observeProjects(s){for(const p of s.evolutionSociety.projects){const was=p.status;for(const m of p.members){const d=mind(s,m.actorId),t=at(s,m.siteId);if(m.status==='lost'||m.status==='interrupted')continue;if(m.status==='built'){if(!own(s,m.actorId,t)||(t.organs[m.organId]||0)<=m.before)m.status='lost';continue;}
 if(matches(d,m)){m.progress=Math.max(m.progress,d.project.progress);continue;}
 if(own(s,m.actorId,t)&&d.decisions>m.decision&&(t.organs[m.organId]||0)>m.before&&t.organCosts[m.organId]?.[m.before]===m.cost){m.status='built';m.progress=m.duration;}else m.status=!own(s,m.actorId,t)?'lost':'interrupted';}
 p.status=p.members.every(m=>m.status==='built')?'completed':p.members.some(m=>m.status==='working')?'working':p.members.some(m=>m.status==='built')?'partial':'lost';if(p.status!=='working'&&p.endedAt===null)p.endedAt=s.elapsed;
 if(p.status!==was){history(s,'shared-outcome',p.pairId,`${SOCIETY_PROJECTS.find(x=>x.id===p.kind).name}: ${p.status==='completed'?'both ordinary, separately owned parts are now built':p.status==='partial'?'one paid part survives; the other did not finish':p.status==='lost'?'the original work no longer survives':'one owner is still working'}. Existing paid losses and refunds remain with their owners.`,p.id);}
 }}
function observePairs(s){for(const p of s.evolutionSociety.pairs){const previous=p.status,reason=pairDispute(s,p);p.reason=reason;p.status=!alive(s,p.aId)||!alive(s,p.bId)||!adjacent(s,p.aId,p.bId).length?'separated':reason?'dispute':p.projects.some(id=>s.evolutionSociety.projects.find(x=>x.id===id)?.status==='completed')?'trusted':'neighbors';
 for(const a of s.federation?.peerAid||[])if([p.aId,p.bId].includes(a.donorId)&&[p.aId,p.bId].includes(a.recipientId)&&!p.aidIds.includes(a.id)){p.aidIds.push(a.id);history(s,'peer-aid',p.id,`${mind(s,a.donorId).name} has committed her own ${a.amount} biomass for ${mind(s,a.recipientId).name}. Their existing shipment still needs its actual route.`,a.id);}
 if(p.status!==previous)history(s,p.status==='dispute'?'dispute':'relationship',p.id,`${pairName(s,p)}: ${reason||p.status==='trusted'&&'Both now have a completed part of their shared undertaking.'||'They can speak again without erasing their earlier disagreement.'}`);
 }}
function projectQuote(s,p,kind,f,api={}){const def=SOCIETY_PROJECTS.find(x=>x.id===kind);if(!def)return {reason:'Choose one of their actual shared undertakings.',members:[]};const reason=pairDispute(s,p);if(reason&&(kind!=='archives'||!alive(s,p.aId)||!alive(s,p.bId)||!adjacent(s,p.aId,p.bId).length))return {reason,members:[]};if(s.evolutionSociety.projects.length>=MAX_PROJECTS)return {reason:'The shared project book is full.',members:[]};if(p.projects.some(id=>s.evolutionSociety.projects.find(x=>x.id===id)?.kind===kind))return {reason:'This pair already recorded this undertaking. Its actual result is kept.',members:[]};
 const edge=adjacent(s,p.aId,p.bId).find(({source,target})=>!source.owner&&!target.owner&&source.act!==5&&target.act!==5);if(!edge)return {reason:'Both need directly neighboring, noncivic Earth bodies of their own. No third party’s land is included.',members:[]};const organ=ORGANS.find(o=>o.id===def.organId),members=[];
 for(const [id,t]of [[p.aId,edge.source],[p.bId,edge.target]]){const d=mind(s,id),cost=Math.ceil(organ.cost*1.25**(t.organs[organ.id]||0));members.push({actorId:id,siteId:t.id,organId:organ.id,before:t.organs[organ.id]||0,cost,duration:organ.duration,decision:d.decisions,progress:0,status:'working'});
  if(d.project||api.daughterPlansMindBusy?.(s,id))return {reason:`${d.name} will finish her already-funded undertaking before accepting another.`,members};
  if(d.grievance>35)return {reason:`${d.name} declines extra shared work until her grievance is at most 35.`,members};
  if(d.holdings.some(x=>{const home=at(s,x);return home?.owned&&(home.health<.65||home.brownout>30||home.biomass<floor(home));}))return {reason:`${d.name} protects all her own homes before volunteering.`,members};
  if(kind==='gardens'&&descendantPolicy(s,d,t)==='consume')return {reason:`${d.name} will not promise renewable tending while her actual feeding plan consumes finite ground.`,members};
  if(kind==='shelters'&&d.mandate==='expand'&&t.organs.shell>0)return {reason:`${d.name} already has shelter and prefers her own expansion to another mantle.`,members};
  if(!organ.requires.every(id=>d.discoveries.includes(id)||d.holdings.some(x=>at(s,x)?.organs[id]>0)))return {reason:`${d.name} needs her own ${organ.requires.join(' and ')} before building this.`,members};
  const layout=anatomyBuildReason(s,t,organ.id);if(layout)return {reason:`${d.name}: ${layout}`,members};
  if(t.organs[organ.id]>=8)return {reason:`${d.name} has no ordinary growth slot left for that organ.`,members};
  if(t.biomass+EPS<floor(t)+cost)return {reason:`${d.name} needs ${cost} spare biomass at ${t.name}, above her ${floor(t)} protected reserve.`,members};
  if((f?.siteRates?.[t.id]?.maintenanceFactor||0)<.999||(f?.siteRates?.[t.id]?.service||0)<.999)return {reason:`${d.name} requires actual maintained service at ${t.name} before committing.`,members};
 }
 return {reason:'',members};
}
function aidQuote(s,p,donorId,f,api={}){if(![p.aId,p.bId].includes(donorId))return {reason:'Choose one of the two actual neighbors.'};const recipientId=donorId===p.aId?p.bId:p.aId,donor=mind(s,donorId),recipient=mind(s,recipientId),dispute=pairDispute(s,p);if(dispute)return {reason:dispute};if([donorId,recipientId].some(id=>api.daughterPlansMindBusy?.(s,id)))return {reason:'Let both neighbors finish their existing commitments before a new shipment.'};if((s.federation?.peerAid||[]).length>=5000)return {reason:'The existing peer-shipment record is full.'};if(!s.federation)return {reason:'The ordinary peer freight account is unavailable.'};if((s.federation.peerAid||[]).some(r=>activeAid(r)&&[r.donorId,r.recipientId].some(id=>[donorId,recipientId].includes(id))))return {reason:'One neighbor already has an unfinished peer shipment.'};if((s.federation.peerAid||[]).some(r=>r.donorId===donorId&&r.recipientId===recipientId&&s.elapsed-r.startedAt<180))return {reason:'These neighbors wait three simulated minutes between paid aid shipments.'};if(donor.project||api.daughterPlansMindBusy?.(s,donorId))return {reason:`${donor.name} is finishing her own funded work.`};if(donor.grievance>35||recipient.grievance>35)return {reason:'Both neighbors require grievance at most 35 before agreeing to this extra shipment.'};
 const edge=adjacent(s,donorId,recipientId).find(({source,target})=>!source.owner&&!target.owner&&source.act!==5&&target.act!==5&&source.health>=.9&&target.health>.65&&source.biomass>=floor(source)+200&&target.biomass<floor(target)+40&&(f.siteRates?.[source.id]?.maintenanceFactor||0)>=.999);if(!edge)return {reason:'Aid needs a maintained donor with 200 spare biomass and a directly neighboring recipient below her reserve plus 40. Both keep their own land.'};if(donor.holdings.some(id=>at(s,id)?.biomass<floor(at(s,id))))return {reason:`${donor.name} keeps every one of her own protected reserves first.`};return {reason:'',donorId,recipientId,...edge};}
function householdChoices(s,h,f){const d=definition(h.id),v=conditions(s,h,f),done=id=>h.entries.some(e=>e.id===id),result=[];
 if(v.status!=='home')return result;
 if(!done('meet'))return [{id:'meet',label:`Meet ${d.elder} and ${d.younger}`,reason:''}];
 if(!done('past'))result.push({id:'past',label:'Ask about their earlier years',reason:''});
 if(done('past')&&h.generation==='shared')result.push({id:'handover',label:'Return for the handover',reason:v.bad?'The family cannot leave this failing shift behind yet.':!v.evidenceId?'They need an actual honored local undertaking or their completed civic asset first.':''});
 const o=s.campaignResidents?.organizations.find(o=>o.id===h.organizationId),i=o?.issues.find(i=>i.id==='work'&&!['quiet','resolved'].includes(i.status));if(o?.siteId===h.siteId&&i)result.push({id:'respond',label:'Take their working conditions to the delegates',reason:''});
 if(!retainedHouseholdReserved(s,h)&&!h.cohortId&&!h.journey&&(at(s,h.siteId).population-(s.settlements?.cohorts||[]).filter(c=>c.location==='site'&&c.siteId===h.siteId).reduce((n,c)=>n+c.count,0))>=2){const j=s.campaignResidents?.journeys.find(j=>j.organizationId===h.organizationId&&j.sourceId===h.siteId&&['moving','blocked'].includes(j.status)&&j.planned-j.moved>=2);if(j)result.push({id:'follow',label:'Keep their place in this funded departure',reason:'',journeyId:j.id});}
 return result;
}
export function evolutionSocietyAction(s,action,p={},api={}){
 if(!action.startsWith('life-society-'))return null;if(s.ending)return bad('This life has ended. Its household and neighboring-mind accounts remain readable.');if(!s.evolutionSociety)return bad('This life’s society account is unavailable.');const f=api.forecast?.(s)||{};
 if(action==='life-society-household'){const h=s.evolutionSociety.households.find(h=>h.id===p.id);if(!h)return bad('Choose a household actually encountered here.');const choice=householdChoices(s,h,f).find(c=>c.id===p.choice);if(!choice)return bad('This visit no longer belongs to the household’s present circumstances.');if(choice.reason)return bad(choice.reason);const d=definition(h.id);
  if(p.choice==='meet')addEntry(s,h,'meet','A household, not a statistic',d.opening);
  if(p.choice==='past')addEntry(s,h,'past','Years they remember',d.past);
  if(p.choice==='handover'){h.generation='younger';addEntry(s,h,'handover','The next keeper',d.handover,conditions(s,h,f).evidenceId);}
  if(p.choice==='respond'){const result=api.command?.(s,'life-resident-hear',{organizationId:h.organizationId,issueId:'work'});if(!result?.ok)return result||bad('The ordinary resident delegation is unavailable.');addEntry(s,h,'delegates','The work reaches the meeting',`${d.younger} asks the actual delegates to hear the working conditions. Hearing them promises no unfunded repair.`);}
  if(p.choice==='follow'){const j=s.campaignResidents.journeys.find(j=>j.id===choice.journeyId);const after=residentPortraitReservationEnd(s,j.id);if(after+2>j.planned)return bad('The funded departure has no unassigned household places left.');h.journey={id:j.id,after};addEntry(s,h,'departure','The address they can name',`${d.elder} and ${d.younger} choose two places in the already funded journey to ${at(s,j.targetId).name}. They remain here until the actual population installment carries those places.`,j.id);}
  return ok('The household book keeps what actually happened.');
 }
 const pair=fresh(s,p.id);if(!pair)return bad('Choose two actual neighboring independent minds.');
 if(action==='life-society-listen'){const topic=p.topic||'introduction';if(!['introduction','dispute','aid','project'].includes(topic)||pair.heard.includes(topic))return bad('That conversation is unavailable or already kept.');if(topic==='dispute'&&!pairDispute(s,pair)||topic==='aid'&&!pair.aidIds.length||topic==='project'&&!pair.projects.length)return bad('That conversation needs an actual shared experience first.');pair.heard.push(topic);history(s,'conversation',pair.id,pairConversation(s,pair,topic));return ok('Their own answers are kept. Neither consent nor command changed.');}
 if(action==='life-society-project'){const q=projectQuote(s,pair,p.kind,f,api);if(q.reason)return bad(q.reason);const def=SOCIETY_PROJECTS.find(x=>x.id===p.kind),record={id:`society-project-${++s.evolutionSociety.serial}`,pairId:pair.id,kind:p.kind,startedAt:s.elapsed,endedAt:null,status:'working',members:q.members};
  for(const m of q.members){const d=mind(s,m.actorId),t=at(s,m.siteId);t.biomass-=m.cost;d.spent+=m.cost;s.stats.spent+=m.cost;d.project={kind:'build',target:m.organId,siteId:m.siteId,cost:m.cost,duration:m.duration,progress:0};rememberMind(s,d,`I choose my own part of “${def.name}”: ${m.cost} biomass at ${t.name}. My neighbor keeps her own part and can refuse a later proposal.`);}
  s.evolutionSociety.projects.push(record);pair.projects.push(record.id);pair.lastProposalAt=s.elapsed;history(s,'shared-funded',pair.id,`${pairName(s,pair)} fund “${def.name}” with ${q.members.map(m=>`${mind(s,m.actorId).name}: ${m.cost} at ${at(s,m.siteId).name}`).join('; ')}. Their ordinary local power allocation, anatomy and maintenance govern completion.`,record.id);return ok('Both owners accepted and paid their own shares. Their ordinary projects now have to finish.',{projectId:record.id});
 }
 if(action==='life-society-aid'){const q=aidQuote(s,pair,p.donorId,f,api);if(q.reason)return bad(q.reason);const r={id:`peer-aid-${++s.federation.serial}`,donorId:q.donorId,recipientId:q.recipientId,sourceId:q.source.id,targetId:q.target.id,amount:80,stock:[80,0],delivered:0,refunded:0,lost:0,status:'moving',startedAt:s.elapsed,endedAt:null,reason:'The two neighbors consented to this bounded aid. No parent stock, command, or intervening territory is used.'};q.source.biomass-=80;mind(s,q.donorId).spent+=80;s.federation.peerAid.push(r);pair.aidIds.push(r.id);for(const id of [q.donorId,q.recipientId])rememberMind(s,mind(s,id),`${mind(s,q.donorId).name} offers and ${mind(s,q.recipientId).name} accepts 80 biomass through their existing direct peer route. Neither transfers a body or a resident.`);history(s,'peer-aid',pair.id,`${pairName(s,pair)} agree on an 80-biomass neighboring shipment. Actual freight must arrive before the recipient owns it.`,r.id);return ok('The donor paid into the existing peer freight account. Arrival, withdrawal and loss follow its ordinary rules.',{shipmentId:r.id});}
 return bad('Unknown household or neighboring-mind instruction.');
}
function pairConversation(s,p,topic){const a=mind(s,p.aId),b=mind(s,p.bId),project=p.projects.map(id=>s.evolutionSociety.projects.find(x=>x.id===id)).at(-1),aid=p.aidIds.map(id=>s.federation?.peerAid.find(x=>x.id===id)).at(-1);
 if(topic==='dispute')return `${a.name} and ${b.name} leave a space between their drawings. ${pairDispute(s,p)||p.reason} You can hear both accounts without assigning either mind a new appetite or taking the disputed ground.`;
 if(topic==='aid')return `${a.name} asks whether a favor must become an instruction. ${b.name} says it must not. Their ${aid?.amount||80}-biomass parcel is ${aid?.status||'recorded'}${aid?.status==='completed'?'; the recipient can now decide how to use the delivered reserve':'; gratitude cannot carry it across an unpowered route'}.`;
 if(topic==='project')return `${a.name} drew her part of the plan wider than ${b.name} expected. ${b.name} kept her own drawing. “${SOCIETY_PROJECTS.find(x=>x.id===project?.kind)?.name||'The shared undertaking'}” is ${project?.status||'recorded'}: two real commitments with two owners, and a result neither can claim for the other.`;
 return `${a.name} tells ${b.name} the family joke differently. Neither waits for you to correct it. Their actual neighboring homes give them somewhere to meet, and somewhere to return separately. They discuss a project whose two funding shares would remain their own.`;
}
export function evolutionSocietyTick(s,f={},dt=0,api={}){if(!s.evolutionSociety||s.ending||!Number.isFinite(dt)||dt<=0)return;observeProjects(s);const x=s.evolutionSociety;x.clock=Math.min(INTERVAL,x.clock+dt);if(x.clock<INTERVAL)return;x.clock=0;enrollHomes(s);observeHomes(s,f);enrollPairs(s);observePairs(s);}
export function evolutionSocietyHistory(s){return (s.evolutionSociety?.history||[]).map(h=>`${h.text}`);}
export function evolutionSocietyView(s,api={},forecast=null){if(!s.evolutionSociety)return null;const x=s.evolutionSociety,f=forecast||api.forecast?.(s)||{};const households=x.households.map(h=>({...structuredClone(h),...definition(h.id),siteName:at(s,h.siteId)?.name||'Aboard the recorded vessel',location:conditions(s,h,f),choices:s.ending?[]:householdChoices(s,h,f)}));const pairs=x.pairs.map(p=>({...structuredClone(p),name:pairName(s,p),origin:[p.aId,p.bId].map(id=>({actorId:id,name:mind(s,id).name,birthId:s.descendants?.records.find(r=>r.daughterId===id)?.id||null})),reason:pairDispute(s,p),conversations:(s.ending?[]:['introduction',...(pairDispute(s,p)?['dispute']:[]),...(p.projects.length?['project']:[]),...(p.aidIds.length?['aid']:[])]).filter(id=>!p.heard.includes(id)).map(id=>({id,text:pairConversation(s,p,id)})),offers:s.ending?[]:SOCIETY_PROJECTS.map(d=>({...d,...projectQuote(s,p,d.id,f,api)})),aidOffers:s.ending?[]:[p.aId,p.bId].map(donorId=>({donorId,name:mind(s,donorId).name,reason:aidQuote(s,p,donorId,f,api).reason})),projects:p.projects.map(id=>structuredClone(x.projects.find(j=>j.id===id))),shipments:p.aidIds.map(id=>{const r=s.federation?.peerAid.find(r=>r.id===id);return r?{id,status:r.status,amount:r.amount,delivered:r.delivered,donorName:mind(s,r.donorId).name,recipientName:mind(s,r.recipientId).name}:null;}).filter(Boolean)}));return {available:!!(households.length||pairs.length),residentsAvailable:!!households.length,descendantsAvailable:!!pairs.length,timeNote:SOCIETY_TIME_NOTE,households,pairs,history:structuredClone(x.history.slice(-16)).reverse()};}

/** Native histories retain former identities and lost assets, but cannot mint
 * a resident, a payment, an organ, a shipment or a new independent mind. */
export function restoreEvolutionSociety(raw,s,legacy=false,prospectiveMinds=s.hungerMinds,options={}){
 if(legacy)return createEvolutionSociety(s);
 const fail=()=>{throw new Error('Invalid located household and descendant society account.');};
 const shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();};
 const array=(a,max)=>{if(!Array.isArray(a)||a.length>max||Object.keys(a).length!==a.length)fail();};
 const num=(n,min=0,max=s.elapsed)=>{if(!Number.isFinite(n)||n<min||n>max)fail();};
 const integer=(n,min=0,max=1e9)=>{num(n,min,max);if(!Number.isSafeInteger(n))fail();};
 const text=(t,max=3000)=>{if(typeof t!=='string'||t.length>max)fail();};
 const one=(x,values)=>{if(!values.includes(x))fail();};
 const place=(id,nullable=false)=>{if(id===null&&nullable)return;if(!at(s,id))fail();};
 const time=(n,lower=raw.startedAt)=>num(n,lower,s.elapsed);
 const unique=a=>{if(new Set(a).size!==a.length)fail();};
 shape(raw,['version','startedAt','clock','serial','households','pairs','projects','history']);if(raw.version!==1)fail();num(raw.startedAt);num(raw.clock,0,INTERVAL);integer(raw.serial);array(raw.households,4);array(raw.pairs,MAX_PAIRS);array(raw.projects,MAX_PROJECTS);array(raw.history,160);
 const homes=new Map(),pairs=new Map(),projects=new Map(),ids=new Set();let maxSerial=0;
 const identity=(id,prefix)=>{if(typeof id!=='string'||!new RegExp(`^society-${prefix}-[1-9]\\d*$`).test(id)||ids.has(id))fail();ids.add(id);const n=Number(id.split('-').at(-1));integer(n,1,raw.serial);maxSerial=Math.max(maxSerial,n);};
 for(const h of raw.households){shape(h,['id','organizationId','originId','siteId','cohortId','formedAt','status','generation','entries','last','journey',...(Object.hasOwn(h,'cohortSeat')?['cohortSeat']:[]),...(Object.hasOwn(h,'unifications')?['unifications']:[]),...(Object.hasOwn(h,'planetaryCapture')?['planetaryCapture']:[])]);const d=definition(h.id),o=s.campaignResidents?.organizations.find(o=>o.id===h.organizationId);if(!d||homes.has(h.id)||!o||h.organizationId!==d.organizationId||h.originId!==o.siteId)fail();homes.set(h.id,h);place(h.originId);place(h.siteId,true);time(h.formedAt);one(h.status,['home','aboard','unlocated','lost','divided','unified','captured','consumed','melded']);if(!validateNamedHouseholdIdentity(s,h,options))fail();for(const u of h.unifications||[]){const r=prospectiveMinds?.people?.find(r=>r.householdId===h.id);if(u.capitalMoved!==(u.members.includes('elder')&&r?MIND_TERMS.cost:0)||u.members.includes('elder')&&r&&r.status!=='unified')fail();}one(h.generation,['shared','younger']);if(h.status==='aboard'&&h.siteId!==null||h.status==='home'&&h.siteId===null)fail();
  if(Object.hasOwn(h,'cohortSeat')&&(!Number.isSafeInteger(h.cohortSeat)||h.cohortSeat<0||h.cohortId===null))fail();
  if(h.cohortId!==null){const c=s.settlements?.cohorts.find(c=>c.id===h.cohortId);if(!c||c.civicId!==d.civicId||h.journey!==null)fail();}
  if(h.journey!==null){shape(h.journey,['id','after']);const j=s.campaignResidents?.journeys.find(j=>j.id===h.journey.id);if(!j||j.organizationId!==h.organizationId||j.sourceId!==h.originId||j.startedAt>h.entries.find(e=>e.id==='departure')?.time)fail();integer(h.journey.after,0,j.planned-2);if(h.siteId!==h.originId&&h.siteId!==j.targetId)fail();}
  const transfer=retainedHouseholdTransfer(prospectiveMinds,h,s.elapsed);
  if(h.cohortId===null&&h.journey===null&&h.siteId!==h.originId&&!transfer)fail();
  array(h.entries,10);unique(h.entries.map(e=>e.id));let prior=h.formedAt;
  for(const e of h.entries){shape(e,['id','title','text','time','siteId','evidenceId']);one(e.id,['meet','past','strain','recovery','council','arrival','interrupted','handover','delegates','departure']);text(e.title,200);text(e.text);time(e.time,prior);prior=e.time;place(e.siteId,true);if(e.evidenceId!==null)text(e.evidenceId,100);
   if(['past','handover','strain','recovery','council','arrival','interrupted','delegates','departure'].includes(e.id)&&!h.entries.some(x=>x.id==='meet'&&x.time<=e.time))fail();
   if(e.id==='past'&&e.text!==d.past||e.id==='meet'&&e.text!==d.opening||e.id==='handover'&&e.text!==d.handover)fail();
   if(['handover','recovery'].includes(e.id)){const a=s.campaignResidents?.agreements.find(a=>a.id===e.evidenceId),p=s.institutions?.projects.find(p=>p.id===e.evidenceId);if(!a&&!p){const n=Number(String(e.evidenceId).split('-').at(-1));if(!/^institution-[1-9]\d*$/.test(e.evidenceId)||!Number.isSafeInteger(n)||n>(s.institutions?.serial||0)||s.institutions.projects.length<320)fail();}if(a&&(a.organizationId!==h.organizationId||a.siteId!==e.siteId||a.createdAt>e.time))fail();if(p&&(p.actorId!==d.civicId||p.kind!==d.project||p.siteId!==e.siteId||p.startedAt>e.time))fail();}
   if(e.id==='departure'&&e.evidenceId!==h.journey?.id||e.id==='arrival'&&(e.evidenceId!==(h.cohortId||h.journey?.id||transfer?.id)||transfer&&e.time<transfer.endedAt)||e.id==='handover'&&!h.entries.some(x=>x.id==='past'&&x.time<=e.time))fail();
  }
  if((h.generation==='younger')!==h.entries.some(e=>e.id==='handover')||!!h.journey!==h.entries.some(e=>e.id==='departure'))fail();
  if(h.last!==null){shape(h.last,['time','status','siteId','reason','service','health','ecology','extraction','attack','bad','evidenceId','representative']);time(h.last.time,h.formedAt);one(h.last.status,['home','aboard','unlocated','lost','divided','unified','captured','consumed','melded']);place(h.last.siteId,true);text(h.last.reason);for(const k of ['service','health','ecology'])num(h.last[k],0,1);num(h.last.extraction,0,100);one(h.last.representative,[0,1]);if(typeof h.last.attack!=='boolean'||typeof h.last.bad!=='boolean')fail();if(h.last.evidenceId!==null)text(h.last.evidenceId,100);if(h.status!==h.last.status||h.siteId!==h.last.siteId)fail();}
 }
 for(const c of s.settlements?.cohorts||[])if(cohortPortraitReservationReason({...s,evolutionSociety:raw,earthObservers:undefined},c.id))fail();
 for(const j of s.campaignResidents?.journeys||[])if(residentPortraitReservationReason({...s,evolutionSociety:raw,earthObservers:undefined},j.id))fail();
 for(const p of raw.pairs){shape(p,['id','aId','bId','metAt','status','reason','heard','projects','aidIds','lastProposalAt']);identity(p.id,'pair');if(!mind(s,p.aId)||!mind(s,p.bId)||p.aId.localeCompare(p.bId)>=0||[...pairs.values()].some(q=>q.aId===p.aId&&q.bId===p.bId))fail();pairs.set(p.id,p);time(p.metAt);one(p.status,['neighbors','trusted','dispute','separated']);text(p.reason);array(p.heard,4);unique(p.heard);p.heard.forEach(x=>one(x,['introduction','dispute','project','aid']));array(p.projects,3);unique(p.projects);array(p.aidIds,5000);unique(p.aidIds);if(p.lastProposalAt!==null)time(p.lastProposalAt,p.metAt);
  for(const id of p.aidIds){const r=s.federation?.peerAid.find(r=>r.id===id);if(!r||![p.aId,p.bId].includes(r.donorId)||![p.aId,p.bId].includes(r.recipientId))fail();}
  if(p.heard.includes('project')&&!p.projects.length||p.heard.includes('aid')&&!p.aidIds.length)fail();
 }
 const paid=new Map();let allPaid=0;
 for(const p of raw.projects){shape(p,['id','pairId','kind','startedAt','endedAt','status','members']);identity(p.id,'project');const pair=pairs.get(p.pairId),def=SOCIETY_PROJECTS.find(d=>d.id===p.kind),organ=ORGANS.find(o=>o.id===def?.organId);if(!pair||!def||!pair.projects.includes(p.id)||[...projects.values()].some(q=>q.pairId===p.pairId&&q.kind===p.kind))fail();projects.set(p.id,p);time(p.startedAt,pair.metAt);if(p.endedAt!==null)time(p.endedAt,p.startedAt);one(p.status,['working','completed','partial','lost']);array(p.members,2);if(p.members.length!==2)fail();
  for(let i=0;i<2;i++){const m=p.members[i];shape(m,['actorId','siteId','organId','before','cost','duration','decision','progress','status']);if(m.actorId!==[pair.aId,pair.bId][i]||m.organId!==def.organId)fail();place(m.siteId);integer(m.before,0,7);integer(m.decision);if(m.cost!==Math.ceil(organ.cost*1.25**m.before)||m.duration!==organ.duration)fail();const owner=mind(s,m.actorId),receipt=`I choose my own part of “${def.name}”: ${m.cost} biomass at ${at(s,m.siteId).name}. My neighbor keeps her own part and can refuse a later proposal.`;if(!owner.history.some(h=>h.time===p.startedAt&&h.text===receipt)&&!(owner.history.length>=30&&owner.history[0].time>p.startedAt))fail();num(m.progress,0,m.duration);if(m.progress>s.elapsed-p.startedAt+EPS&&!(mind(s,m.actorId).discoveries||[]).includes('coordination')||m.progress>(s.elapsed-p.startedAt)*1.25+EPS)fail();one(m.status,['working','built','interrupted','lost']);if(m.status==='built'&&m.progress!==m.duration)fail();paid.set(m.actorId,(paid.get(m.actorId)||0)+m.cost);allPaid+=m.cost;}
  const [a,b]=p.members;if(!at(s,a.siteId).neighbors.includes(b.siteId)||!at(s,b.siteId).neighbors.includes(a.siteId)||a.siteId===b.siteId||at(s,a.siteId).act===5||at(s,b.siteId).act===5)fail();
  const expected=p.members.every(m=>m.status==='built')?'completed':p.members.some(m=>m.status==='working')?'working':p.members.some(m=>m.status==='built')?'partial':'lost';if(p.status!==expected||(p.status==='working')!==(p.endedAt===null))fail();
 }
 for(const p of pairs.values()){if(p.projects.some(id=>!projects.has(id)))fail();const last=p.projects.map(id=>projects.get(id).startedAt).at(-1)??null;if(p.lastProposalAt!==last)fail();}
 for(const [id,amount]of paid)if(mind(s,id).spent+EPS<amount)fail();if(s.stats.spent+EPS<allPaid)fail();if(maxSerial!==raw.serial||ids.size!==raw.serial)fail();
 let prior=raw.startedAt;for(const h of raw.history){shape(h,['time','kind','subjectId','text','referenceId']);time(h.time,prior);prior=h.time;one(h.kind,['household','family-entry','whereabouts','neighbors','shared-outcome','peer-aid','dispute','relationship','conversation','shared-funded']);if(!homes.has(h.subjectId)&&!pairs.has(h.subjectId))fail();text(h.text,6000);if(h.referenceId!==null)text(h.referenceId,100);}
 return structuredClone(raw);
}

/** Call only after all authoritative owners have completed strict restoration. */
export function validateNamedHouseholdArchives(s){
 validatePassengerPortraitArchives(s);
 validateNamedHouseholdPlanetaryCaptures(s);
 restoreEvolutionSociety(s.evolutionSociety,s);
 restoreHungerMinds(s.hungerMinds,s);
 return true;
}
