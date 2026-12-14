import {deprecatedPathsEnabled} from './deprecated-paths.js';
import {currentContactName,contactUnavailableReason} from './narrative-cohesion.js';
import {distributedBodyOperatingCount} from './distributed-body.js';
import { BOND_DEFINITIONS, BOND_VISITS, BOND_CONNECTIONS, at, daughter, living, central, home, bondActorName } from './experience-bonds-content.js';
import { siblingMaintenanceFactor, syncSibling } from './sibling.js';
import { territorialAccess, daughterAt, agreementAccess } from './governance.js';
export { BOND_DEFINITIONS, BOND_VISITS, BOND_CONNECTIONS } from './experience-bonds-content.js';
export const EXPERIENCE_BONDS_VERSION=2;
const MAX=1e12, ok=(message='')=>({ok:true,message}),bad=message=>({ok:false,message});
const definition=id=>BOND_DEFINITIONS.find(d=>d.id===id);
const state=s=>s.experienceBonds||(s.experienceBonds=createExperienceBonds(s));
export function createExperienceBonds(s={}){return {version:2,startedAt:s.elapsed||0,selected:null,records:[]};}
const records=s=>s.experienceBonds?.records||[];
const rows=s=>[
 ...(s.projects||[]).map(p=>({family:'core',id:p.id,p})),
 ...(s.governance?.agreements||[]).map(p=>({family:'agreement',id:p.id,p})),
 ...(s.institutions?.projects||[]).map(p=>({family:'institution',id:p.id,p})),
 ...(s.civicCommitments?.pledges||[]).map(p=>({family:'pledge',id:p.id,p})),
 ...(s.regionalDevelopment?.projects||[]).map(p=>({family:'regional',id:p.id,p})),
 ...(s.federation?.records||[]).map(p=>({family:'federation',id:p.id,p})),
 ...(s.daughterPlans?.records||[]).map(p=>({family:'daughterplan',id:p.id,p})),
 ...(s.lifeWorld?.jobs||[]).map(p=>({family:'world',id:p.id,p})),
];
const partner=s=>(s.campaign.daughters||[]).reduce((n,d)=>n+(d.spent||0),0)+Object.values(s.campaign.factions||{}).reduce((n,b)=>n+(b.spent||0),0)+(s.sibling?.spent||0);
const held=s=>(s.civicCommitments?.pledges||[]).reduce((n,p)=>n+p.held,0);
const snapshot=s=>({player:s.stats.spent,partner:partner(s),held:held(s),ids:new Set(rows(s).map(x=>`${x.family}:${x.id}`))});
const family=action=>({'institution-pledge':'pledge','joint-pledge':'pledge','institution-sponsor':'institution','joint-project':'agreement','daughter-compact':'agreement','regional-development-start':'regional','federation-propose':'federation','daughter-plan':'daughterplan','life-world-capability':'world','sibling-pact':'core'}[action]||'instant');
function receipt(s,cmd,before) {
 const type=family(cmd.action),row=rows(s).find(x=>x.family===type&&!before.ids.has(`${x.family}:${x.id}`));
 return {action:cmd.action,family:type,id:row?.id||null,target:cmd.payload.id||cmd.payload.kind||null,sourceId:cmd.payload.sourceId||(['joint-project','daughter-compact'].includes(cmd.action)?home(s)?.id:cmd.payload.siteId)||home(s)?.id||null,playerPaid:Math.max(0,s.stats.spent-before.player),partnerPaid:Math.max(0,partner(s)-before.partner),partnerHeld:Math.max(0,held(s)-before.held),fundedAt:type==='federation'?null:s.elapsed,effect:null,before:null,after:null,benefit:null};
}
const unavailable=(s,t)=>{
 if(['ilya','sora'].includes(t.actorId)&&!currentContactName(s))return contactUnavailableReason(s);
 const site=at(s,t.siteId),d=daughter(s,t.actorId);
 if(t.id==='room-name'&&!(distributedBodyOperatingCount(s,site,'cortex')||distributedBodyOperatingCount(s,site,'deepcortex')))return 'The named nerve chamber is no longer installed. Its old visit cannot name a replacement.';
 if(!site||site.ruined||site.health<=0)return 'The original place no longer supports this meeting. Its unfinished account remains.';
 if(d&&(!living(d)||!site.owned||!d.holdings.includes(site.id)))return `${d.name} no longer holds this living meeting place. No replacement voice or answer is invented.`;
 if(t.actorId==='ilya'&&s.flags.visitorLost)return 'Ilya did not return. Sora is a different person; this meeting cannot silently replace its speaker.';
 if(t.actorId==='sora'&&!s.flags.visitorLost)return 'This account has no basis for a visit from Sora.';
 if(t.actorId==='mara'&&(s.campaign.city.status==='consumed'||!site.population))return 'Leth has no surviving assembly here. Mara can remain in its archive, but cannot give a new answer.';
 if(t.actorId==='sibling'&&(s.sibling?.fused||site.owner!=='sibling'||!s.sibling.holdings.includes(site.id)))return 'Bracken no longer holds this independent meeting place. The former border conversation remains unfinished.';
 if(s.campaign.factions[t.actorId]&&(site.owner!==t.actorId||site.population<=0)&&t.id!=='water-precedent')return 'The named civic community no longer governs this place. Its old invitation grants no new consent.';
 if(definition(t.id).kind==='connection') {
  const now=definition(t.id).bind(s);
  if(!now||now.actorId!==t.actorId||now.siteId!==t.siteId||JSON.stringify(now.evidence)!==JSON.stringify(t.evidence))return 'The earlier evidence remains in the account, but its present consent, supporting asset or named route no longer supports this offer.';
 }
 return '';
};
function eligibility(s,d){
 if(records(s).some(r=>r.id===d.id))return {available:false,reason:'This bounded visit is already in the account.',context:null};
 if(s.campaign.act<d.minAct)return {available:false,reason:`This conversation belongs to Act ${d.minAct}.`,context:null};
 const context=d.bind(s);
 if(!context||!at(s,context.siteId)||!context.actorId)return {available:false,reason:d.kind==='connection'?'The actual earlier choice and a surviving participant are still required.':'Its actual people and meeting place have not yet entered this life.',context:null};
 if(context.evidence&&context.evidence.time+90>s.elapsed)return {available:false,reason:'Let ninety simulated seconds pass before returning to this earlier choice.',context:null};
 return {available:true,reason:'',context};
}
function daughterSupportReason(s,t,amount,api={}) {
 const d=daughter(s,t.actorId),site=at(s,t.siteId);
 if(!living(d)||daughterAt(s,site)?.id!==d.id||site.ruined||site.health<=0)return 'The volunteering daughter must still own this living holding.';
 if(d.loyalty<70||d.grievance>20)return 'She withholds this extra contribution until loyalty is at least 70 and grievance at most 20.';
 if(d.project||s.fleet?.jobs.some(j=>j.actorId===d.id)||s.federation?.records.some(r=>r.daughterId===d.id&&['funding','building','returning'].includes(r.status)))return 'She will finish her own existing funded undertaking before offering this extra work.';
 if(site.owner&&(!territorialAccess(s,site)||site.administration==='rule'))return 'Her offer cannot replace the local civic owner’s consent.';
 if(d.holdings.some(id=>{const x=at(s,id);return x?.owned&&(x.biomass<Math.max(80,x.reserve||0)||x.health<.65||x.brownout>30);}))return 'She protects every one of her own bodies before volunteering extra resources.';
 if(site.biomass<Math.max(80,site.reserve||0)+amount)return `Her actual local surplus must cover ${amount} while retaining at least ${Math.max(80,site.reserve||0)} biomass.`;
 const rate=api.forecast?.(s)?.siteRates?.[site.id];
 if(!rate||(rate.maintenanceFactor??0)<.999||(rate.service??0)<.999)return 'Her local maintenance and service must actually be supplied.';
 return '';
}
function maintenanceReason(s,t,m,api={}) {
 const site=at(s,t.siteId),d=daughter(s,m.actorId),bank=s.campaign.factions[m.actorId];
 if(d){const reason=daughterSupportReason(s,t,m.amount,api);if(reason)return reason;}
 else {
  if(!bank||!central(s,site))return 'The repair needs an actual commanded living body, not a lost or daughter-owned reserve.';
  const water=t.id==='water-precedent';
  if(water){const a=s.governance.agreements.find(a=>a.id===t.evidence?.id);if(a?.kind!=='water-service'||a.status!=='active'||!a.siteIds.includes(site.id)||at(s,'city')?.owner!=='cities'||!at(s,'city')?.population)return 'Saint Orison’s real water-source agreement and civic community must survive.';}
  else if(site.owner!==m.actorId||site.population<=0||site.industry<=0||site.administration==='rule'||!territorialAccess(s,site))return 'The paying institution needs its actual inhabited industry and continuing consent here, without forced rule.';
  if(bank.relation<45)return 'The institution withholds this voluntary repair below 45 relations.';
  if(bank.project||s.institutions?.projects.some(p=>p.actorId===m.actorId&&p.status==='building'))return 'The institution will finish its existing funded work before committing another repair.';
  if(bank.biomass+1e-8<m.amount+40)return `The ${m.actorId} treasury needs ${m.amount} biomass and must retain its own 40-biomass reserve.`;
  const rate=api.forecast?.(s)?.siteRates?.[site.id];
  if(!rate||(rate.maintenanceFactor??0)<.999||(rate.service??0)<.999)return 'Restore actual local maintenance and service before the visiting crew can use this body’s repair systems.';
 }
 if((m.actorId==='renewal'||m.field==='ecology')&&s.campaign.policies.feed==='consume')return 'The volunteer will not fund living-ground restoration during destructive feeding.';
 const value=m.field==='health'?site.health:s.regionalDevelopment?.regions?.[site.id]?.[m.field];
 if(!Number.isFinite(value)||value>=1-1e-8)return `This place has no actual ${m.field} damage to repair.`;
 return '';
}
function cofundReason(s,t,c) {
 const bank=s.campaign.factions[c.cofund.actorId],site=at(s,t.siteId);
 if(!bank||!central(s,site)||site.owner!==c.cofund.actorId||site.population<=0||site.industry<=0||site.administration==='rule'||!territorialAccess(s,site))return 'The extra grant requires the donor’s actual consenting, inhabited local industry and your commanded share here.';
 if(bank.relation<45)return 'The institution withholds its extra share below 45 relations.';
 if(c.command.payload.siteId!==site.id)return 'The earned contribution is restricted to this exact local worksite.';
 if(bank.biomass<c.cofund.amount+40)return 'The institution cannot fund the extra contribution while retaining its own reserve.';
 return '';
}
function provisionReason(s,t,c,api) {
 const reason=daughterSupportReason(s,t,c.provision.amount,api);if(reason)return reason;
 const g=s.forces.groups.find(g=>g.id===t.otherId);
 if(!g||g.actorId!=='player'||g.location.kind!=='site'||g.location.siteId!==t.siteId||g.biomass+c.provision.amount>1000)return 'The originally named player group must be stationed here with room for all forty provisions.';
 return '';
}
function surveyReason(s,t,c) {
 const source=at(s,t.siteId),target=at(s,t.otherId);
 if(!s.sibling.pact||s.sibling.fused||s.sibling.relation<45||!s.sibling.holdings.includes(source?.id)||source.owner!=='sibling'||source.owned||source.ruined||!source.organs.heart||!distributedBodyOperatingCount(s,source,'cortex'))return 'Bracken needs its actual independent listening body, current pact and at least 45 relations.';
 if(s.sibling.project)return 'Bracken is finishing an already-funded project before compiling this survey.';
 if(source.biomass<c.survey.amount+Math.max(80,source.reserve||0)||siblingMaintenanceFactor(s,source.id)<.999)return 'Bracken must preserve eighty biomass and maintain its own body before paying for the survey.';
 if(!target||target.discovered||target.act===5||(target.act||1)>s.campaign.act||!source.neighbors.includes(target.id)||!s.sibling.knownSites.includes(target.id))return 'Only the bound undiscovered neighbor already known to Bracken can be shared.';
 return '';
}
function execute(s,cmd,api) {
 if(!api.command)return bad('The ordinary command gateway is unavailable.');
 if(Object.hasOwn(cmd.payload,'siteId')&&!at(s,cmd.payload.siteId)||Object.hasOwn(cmd.payload,'sourceId')&&!at(s,cmd.payload.sourceId))return bad('A surviving named funding place is required.');
 return api.command(s,cmd.action,cmd.payload)||bad('This ordinary command is unavailable.');
}
function maintenance(s,t,m){
 const site=at(s,t.siteId),d=daughter(s,m.actorId),bank=d?site:s.campaign.factions[m.actorId],target=m.field==='health'?site:s.regionalDevelopment.regions[site.id],before=target[m.field];
 bank.biomass-=m.amount;if(d)d.spent+=m.amount;else bank.spent+=m.amount;target[m.field]=Math.min(1,before+m.repair);
 return {action:d?'daughter-maintenance':'civic-maintenance',family:'maintenance',id:null,target:m.actorId,sourceId:site.id,playerPaid:0,partnerPaid:m.amount,partnerHeld:0,fundedAt:s.elapsed,effect:m.field,before,after:target[m.field],benefit:null};
}
function applyChoice(s,t,c,api) {
 let reason=c.maintenance?maintenanceReason(s,t,c.maintenance,api):c.cofund?cofundReason(s,t,c):c.provision?provisionReason(s,t,c,api):c.survey?surveyReason(s,t,c):'';
 if(reason)return {...bad(reason),receipt:null};
 if(c.maintenance)return {...ok(),receipt:maintenance(s,t,c.maintenance)};
 if(c.provision){const d=daughter(s,t.actorId),site=at(s,t.siteId),g=s.forces.groups.find(g=>g.id===t.otherId),before=g.biomass;site.biomass-=c.provision.amount;d.spent+=c.provision.amount;g.biomass+=c.provision.amount;return {...ok(),receipt:{action:'daughter-provision',family:'provision',id:g.id,target:d.id,sourceId:site.id,playerPaid:0,partnerPaid:c.provision.amount,partnerHeld:0,fundedAt:s.elapsed,effect:'biomass',before,after:g.biomass,benefit:null}};}
 if(c.survey){const source=at(s,t.siteId),target=at(s,t.otherId);source.biomass-=c.survey.amount;s.sibling.spent+=c.survey.amount;syncSibling(s);target.discovered=true;return {...ok(),receipt:{action:'sibling-survey',family:'survey',id:null,target:target.id,sourceId:source.id,playerPaid:0,partnerPaid:c.survey.amount,partnerHeld:0,fundedAt:s.elapsed,effect:'discovered',before:0,after:1,benefit:null}};}
 if(!c.command)return {...ok(),receipt:null};
 const before=snapshot(s);
 if(c.cofund){const bank=s.campaign.factions[c.cofund.actorId];bank.biomass-=c.cofund.amount;bank.spent+=c.cofund.amount;at(s,t.siteId).biomass+=c.cofund.amount;s.stats.gathered+=c.cofund.amount;s.totalGathered+=c.cofund.amount;}
 const result=execute(s,c.command,api);if(!result.ok)return {...result,receipt:null};
 if(c.cofund&&s.campaign.factions[c.cofund.actorId].biomass<40-1e-8)return {...bad('The ordinary matching share and extra grant together would exhaust the donor’s protected reserve.'),receipt:null};
 const paid=receipt(s,c.command,before);if(c.cofund)paid.benefit={kind:'cofund',actorId:c.cofund.actorId,siteId:t.siteId,amount:c.cofund.amount};
 return {...result,receipt:paid};
}
function transactChoice(s,t,c,api) {
 let trial;try{trial=applyChoice(structuredClone(s),t,c,api);}catch(error){return {...bad('The proposed material transaction could not be validated; nothing was spent.'),receipt:null};}if(!trial.ok)return trial;
 const before=structuredClone(s);
 try{const result=applyChoice(s,t,c,api);if(result.ok)return result;for(const key of Object.keys(s))delete s[key];Object.assign(s,before);return result;}
 catch(error){for(const key of Object.keys(s))delete s[key];Object.assign(s,before);return {...bad('The paired material transaction did not finish; all game state was restored.'),receipt:null};}
}
function options(s,t,api,preview=false){
 if(unavailable(s,t))return [{id:'archive',label:'Retain the interruption without inventing an answer',description:'No resources, living person or earlier rights are restored.',command:null,disabledReason:''}];
 return definition(t.id).choices(s,t).map(c=>{let reason='';if(preview){try{const result=applyChoice(structuredClone(s),t,c,api);reason=result.ok?'':result.message;}catch(error){reason='The proposed material transaction could not be validated; nothing was spent.';}}return {...c,disabledReason:reason};});
}
export function experienceBondsAction(s,action,p={},api={}) {
 if(!action.startsWith('life-bond-'))return null;
 const b=state(s);
 if(action==='life-bond-close'){b.selected=null;return ok('The conversation stays available. Time and your other work are unchanged.');}
 if(s.ending||s.event||s.lifeStory?.pending)return bad('Finish or defer the current campaign decision before visiting someone.');
 if(action==='life-bond-open') {
  const d=definition(p.id);if(!d)return bad('Unknown relationship visit.');const e=eligibility(s,d);if(!e.available)return bad(e.reason);
  b.selected={id:d.id,...e.context,openedAt:s.elapsed};return ok();
 }
 if(action==='life-bond-fund') {
  const r=b.records.find(r=>r.id===p.id),receipt=r?.receipt;
  if(!r||receipt?.family!=='federation'||receipt.fundedAt!==null)return bad('No unfunded named proposal remains for this visit.');
  if(unavailable(s,r))return bad(unavailable(s,r));
  const row=s.federation.records.find(x=>x.id===receipt.id);if(!row||row.status!=='offered'||row.daughterId!==r.actorId||row.siteId!==r.siteId)return bad('The same daughter’s original offer is no longer awaiting acceptance.');
  const before=snapshot(s),result=execute(s,{action:'federation-accept',payload:{id:row.id}},api);if(!result.ok)return result;
  receipt.playerPaid+=Math.max(0,s.stats.spent-before.player);receipt.partnerPaid+=Math.max(0,partner(s)-before.partner);receipt.fundedAt=s.elapsed;
  return ok('The named owners committed their own shares. Material still has to travel and work still has to finish.');
 }
 if(action!=='life-bond-choice')return bad('Unknown relationship instruction.');
 const t=b.selected;if(!t)return bad('Open an available visit first.');
 if(records(s).some(r=>r.id===t.id))return bad('This visit has already been answered.');
 const c=options(s,t,api).find(c=>`${t.id}:${c.id}`===p.id);if(!c)return bad('That answer does not belong to this visit.');
 if(c.disabledReason)return bad(c.disabledReason);
 const result=transactChoice(s,t,c,api);if(!result.ok)return result;const paid=result.receipt;
 const r={id:t.id,siteId:t.siteId,actorId:t.actorId,otherId:t.otherId,evidence:t.evidence,openedAt:t.openedAt,time:s.elapsed,choiceId:c.id,receipt:paid};
 b.records.push(r);b.selected=null;
 api.note?.(s,`${definition(t.id).title}: ${c.label}.${paid?` Actual committed shares: you ${Math.floor(paid.playerPaid-(paid.benefit?.amount||0))}, other owner ${Math.floor(paid.partnerPaid)} biomass${paid.partnerHeld?`; ${Math.floor(paid.partnerHeld)} civic biomass earmarked`:''}.`:''}`,'story');
 return ok(c.maintenance?'The voluntary, fully funded repair changed the actual local condition.':c.command?'The ordinary command and its real ownership account are retained.':'The small encounter remains part of this life.');
}
/** Availability is computed on demand. Quiet life never creates a modal, pauses
 * time, or treats elapsed time as another person’s decision. */
export function experienceBondsTick(s,f={},dt=0,api={}){
 for(const r of records(s))if(r.receipt?.family==='federation'&&r.receipt.fundedAt===null){
  const p=s.federation?.records.find(p=>p.id===r.receipt.id);
  if(p?.acceptedAt!==null&&p?.acceptedAt!==undefined&&p.daughterId===r.actorId&&p.siteId===r.siteId&&p.consents.player){r.receipt.fundedAt=p.acceptedAt;r.receipt.playerPaid=p.contributions.filter(c=>c.actorId==='player').reduce((n,c)=>n+c.amount,0);r.receipt.partnerPaid=p.contributions.filter(c=>c.actorId!=='player').reduce((n,c)=>n+c.amount,0);}
 }
}
export function experienceBondsReceiptStatus(s,r){
 const x=r.receipt;if(!x)return {status:r.choiceId==='archive'?'interrupted':'remembered',text:r.choiceId==='archive'?'The original participant or place could not continue.':'A small encounter, without a new material claim.'};
 if(x.family==='provision')return {status:'completed',text:`${bondActorName(s,r)} paid ${x.partnerPaid} from ${at(s,x.sourceId)?.name||x.sourceId} into the actual local group ${x.id}. Its carried provisions rose from ${x.before} to ${x.after}; no body or ownership changed.`};
 if(x.family==='survey')return {status:'completed',text:`Bracken spent ${x.partnerPaid} of its own biomass to reveal its known neighbor ${at(s,x.target)?.name||x.target}. No territory, anatomy or material was awarded there.`};
 if(x.family==='maintenance')return {status:'completed',text:`${x.target} paid ${x.partnerPaid}; ${x.effect} at ${at(s,r.siteId)?.name||r.siteId} changed from ${Math.round(x.before*100)}% to ${Math.round(x.after*100)}% at this visit. Later damage remains possible.`};
 if(x.family==='instant')return {status:'recorded',text:`The actual ${x.action.replaceAll('-',' ')} changed the ordinary world. Player payment: ${x.playerPaid}. Other owner’s payment: ${x.partnerPaid}.`};
 const p=rows(s).find(row=>row.family===x.family&&row.id===x.id)?.p;
 const backing=x.benefit?` ${x.benefit.actorId} additionally paid ${x.benefit.amount} toward your share; net player contribution ${x.playerPaid-x.benefit.amount}.`:'';
 if(!p)return {status:'unverified',text:'The original material record is no longer retained. No completion is inferred.'};
 if(x.family==='pledge')return {status:p.status==='saving'?'earmarked':p.status==='committed'?'committed':'released',text:`The named ${p.actorId} pledge is ${p.status}; ${Math.floor(p.held)} of ${p.amount} biomass remains held. A pledge is not completed work.`};
 if(x.family==='federation')return {status:p.status,text:`The ${p.kind} is ${p.status}. Player paid ${p.contributions.filter(c=>c.actorId==='player').reduce((n,c)=>n+c.amount,0)}; ${bondActorName(s,r)} paid ${p.contributions.filter(c=>c.actorId!=='player').reduce((n,c)=>n+c.amount,0)}. ${p.reason||'Only physically delivered material can serve its recipient.'}`};
 if(x.family==='agreement')return {status:p.asset&&p.status==='active'?'active':p.status==='active'&&p.project?'building':p.status,text:`The original agreement is ${p.status}${p.asset?`; its ${p.asset.kind} asset is present`:p.project?'; its paid asset is still building':''}. Both parties retain the recorded contributions.`};
 return {status:p.status||'building',text:`The paid ${p.kind||p.target} is ${p.status||'building'}. It keeps its own completion, cancellation, loss and continuing-service rules.${backing}`};
}
function recordView(s,r,api={}) {
 const d=definition(r.id),c=d.choices(s,r).find(c=>c.id===r.choiceId),status=experienceBondsReceiptStatus(s,r);
 let fundReason='';if(r.receipt?.family==='federation'&&r.receipt.fundedAt===null){fundReason=unavailable(s,r);if(!fundReason){const test=execute(structuredClone(s),{action:'federation-accept',payload:{id:r.receipt.id}},api);fundReason=test.ok?'':test.message;}}
 return {...structuredClone(r),title:d.title,kind:d.kind,actorName:bondActorName(s,r),siteName:at(s,r.siteId)?.name||r.siteId,choice:c?.label||(r.choiceId==='archive'?'Retain the interruption':r.choiceId),status:status.status,result:status.text,canFund:r.receipt?.family==='federation'&&r.receipt.fundedAt===null,fundReason};
}
export function experienceBondsView(s,api={},f={}) {
 if(!s.experienceBonds)return null;
 const b=s.experienceBonds,t=b.selected,d=t&&definition(t.id);
 const selected=t?{...structuredClone(t),title:d.title,kind:d.kind,actorName:bondActorName(s,t),siteName:at(s,t.siteId)?.name||t.siteId,body:unavailable(s,t)||d.body(s,t),choices:options(s,t,api,true).map(c=>({id:`${t.id}:${c.id}`,label:c.label,description:c.description,disabledReason:c.disabledReason}))}:null;
 return {selected,totalVisits:BOND_VISITS.length,totalConnections:BOND_CONNECTIONS.length,visits:(deprecatedPathsEnabled(s)?BOND_DEFINITIONS:[]).map(d=>{const e=eligibility(s,d);return {id:d.id,kind:d.kind,title:d.title,available:e.available&&!s.ending&&!s.event&&!s.lifeStory?.pending,reason:e.reason,experienced:records(s).some(r=>r.id===d.id),actorName:e.context?bondActorName(s,e.context):'',siteName:e.context?at(s,e.context.siteId)?.name||'':''};}),records:records(s).map(r=>recordView(s,r,api)).reverse(),chambers:records(s).filter(r=>r.id==='room-name'&&r.choiceId!=='archive').map(r=>({siteId:r.siteId,name:r.choiceId==='rain'?'Room for Rain':'Patient Chamber',present:central(s,at(s,r.siteId))&&!!(at(s,r.siteId).organs.cortex||at(s,r.siteId).organs.deepcortex)}))};
}
export function experienceBondsEpilogue(s){return records(s).map(r=>`${definition(r.id).title} — ${bondActorName(s,r)} at ${at(s,r.siteId)?.name||r.siteId}: ${experienceBondsReceiptStatus(s,r).text}`);}
export function experienceBondsHistory(s){return records(s).map(r=>({id:r.id,kind:definition(r.id).kind,actorId:r.actorId,siteId:r.siteId,choiceId:r.choiceId,time:r.time,evidence:structuredClone(r.evidence),receipt:r.receipt?structuredClone(r.receipt):null,...experienceBondsReceiptStatus(s,r)}));}

/** Strict native data, canonical choices and paid-owner links. Legacy imports
 * begin with an empty account, even if old relationships are already mature. */
export function restoreExperienceBonds(raw,s,legacy=false){
 if(legacy)return createExperienceBonds(s);
 const fail=()=>{throw new Error('Invalid quiet-life relationship memory.');};
 const plain=x=>x&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
 const shape=(x,keys)=>{if(!plain(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
 const number=(x,min=0,max=MAX)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)fail();};
 const site=id=>typeof id==='string'&&!!at(s,id);
 const actor=id=>['ilya','sora','mara','sibling','mother',...Object.keys(s.campaign.factions),...s.campaign.daughters.map(d=>d.id)].includes(id);
 const evidence=e=>{if(e===null)return;shape(e,['family','id','time','choiceId']);if(!['bond','story','agreement','asset','origin','loss','ambition'].includes(e.family)||typeof e.id!=='string'||e.id.length>100||e.choiceId!==null&&(typeof e.choiceId!=='string'||e.choiceId.length>80))fail();number(e.time,0,s.elapsed);};
 shape(raw,['version','startedAt','selected','records']);number(raw.startedAt,0,s.elapsed);if(!Array.isArray(raw.records)||raw.records.length>BOND_DEFINITIONS.length)fail();
 // An untouched pre-release account has no earned receipt to reinterpret. Its
 // original clock survives this explicit zero-reward internal migration.
 if(raw.version===1){if(raw.selected!==null||raw.records.length!==0||Object.keys(raw.records).length!==0)fail();return {version:2,startedAt:raw.startedAt,selected:null,records:[]};}
 if(raw.version!==2)fail();
 const context=(x)=>{if(!definition(x.id)||!site(x.siteId)||!actor(x.actorId)||x.otherId!==null&&!(x.id==='bracken-cultivation'?site(x.otherId):x.id==='sisters-border'?/^g[1-9]\d*$/.test(x.otherId)&&Number(x.otherId.slice(1))<=s.forces.serial:actor(x.otherId)))fail();number(x.openedAt,raw.startedAt,s.elapsed);evidence(x.evidence);if((definition(x.id).kind==='connection')!==(x.evidence!==null))fail();
  if(x.id.startsWith('mara-')||x.id==='shelter-reciprocity'){if(x.actorId!=='mara'||x.siteId!=='metropolis')fail();}
  if(['daughter-advice','daughter-joke','daughter-boundary','daughter-drawing','independent-help'].includes(x.id)&&x.actorId!==s.campaign.daughters[0]?.id)fail();
  if(['second-daughter','sisters-border'].includes(x.id)&&x.actorId!==s.campaign.daughters[1]?.id)fail();
  if(x.id.startsWith('bracken-')&&x.actorId!=='sibling')fail();
  if(['bottle-table','rain-lesson','room-name'].includes(x.id)&&!['ilya','sora'].includes(x.actorId))fail();
  if(x.id==='mother-small-question'&&x.actorId!=='mother')fail();
  const fixed={ 'bottle-witness':'cities','water-precedent':'cities','native-return':'renewal','factory-return':'combine','saltfront-absence':'cities','rail-absence':'cities','harbor-shelter':'cities','council-workshop':'cities','native-survey':'renewal'};
  if(fixed[x.id]&&fixed[x.id]!==x.actorId)fail();
  const expected={ 'bottle-witness':['story','story_returned_bottle','witness'],'shelter-reciprocity':['bond','mara-anniversary','gift'],'independent-help':['bond','daughter-boundary','independence'],'daughter-drawing':['bond','daughter-advice',null],'sisters-border':['bond','second-daughter',null],'bracken-cultivation':['bond','bracken-observation','cultivate'],'factory-return':['origin','origin_cooling',null],'saltfront-absence':['loss','saltfront',null],'rail-absence':['loss','meridian',null],'harbor-shelter':['ambition','open_harbors',null] }[x.id];
  if(expected&&(x.evidence?.family!==expected[0]||x.evidence?.id!==expected[1]||expected[2]!==null&&x.evidence?.choiceId!==expected[2]))fail();
  if(x.evidence){
   if(x.evidence.time+90>x.openedAt)fail();
   if(x.evidence.family==='bond'){const r=raw.records.find(r=>r.id===x.evidence.id);if(!r||r.time!==x.evidence.time||r.choiceId!==x.evidence.choiceId||r.time+90>x.openedAt)fail();}
   if(x.evidence.family==='story'){const r=s.story.records.find(r=>r.eventId===x.evidence.id);if(!r||r.time!==x.evidence.time||r.choiceId!==x.evidence.choiceId)fail();}
   if(['water-precedent','water-after-watershed','repaired-agreement'].includes(x.id)){const a=s.governance.agreements.find(a=>a.id===x.evidence.id);if(x.evidence.family!=='agreement'||!a||a.participants[1]!==x.actorId||x.id==='water-precedent'&&a.kind!=='water-service'||x.id==='water-after-watershed'&&(a.kind!=='joint-project'||a.project?.kind!=='watershed'))fail();}
   if(x.id==='native-return'){const a=s.lifeWorld.assets.find(a=>a.id===x.evidence.id);if(x.evidence.family!=='asset'||!a||a.kind!=='native_habitat')fail();}
  }
 };
 let last=raw.startedAt;const ids=new Set(),paidIds=new Set(),maintenancePaid={};
 for(const r of raw.records){
  shape(r,['id','siteId','actorId','otherId','evidence','openedAt','time','choiceId','receipt']);context(r);if(ids.has(r.id))fail();ids.add(r.id);number(r.time,Math.max(last,r.openedAt),s.elapsed);last=r.time;
  const c=definition(r.id).choices({...s,experienceBonds:raw},r).find(c=>c.id===r.choiceId);if(!c&&r.choiceId!=='archive')fail();
  if(r.evidence?.family==='bond'){const source=raw.records.find(x=>x.id===r.evidence.id);if(!source||source.time!==r.evidence.time||source.choiceId!==r.evidence.choiceId||source.time+90>r.openedAt)fail();}
  if(c?.command||c?.maintenance||c?.provision||c?.survey){const x=r.receipt;shape(x,['action','family','id','target','sourceId','playerPaid','partnerPaid','partnerHeld','fundedAt','effect','before','after','benefit']);if(!site(x.sourceId))fail();for(const k of ['playerPaid','partnerPaid','partnerHeld'])number(x[k]);if(x.fundedAt!==null)number(x.fundedAt,r.time,s.elapsed);
   if(c.maintenance){const m=c.maintenance;maintenancePaid[m.actorId]=(maintenancePaid[m.actorId]||0)+m.amount;if(x.action!==(daughter(s,m.actorId)?'daughter-maintenance':'civic-maintenance')||x.family!=='maintenance'||x.id!==null||x.target!==m.actorId||x.sourceId!==r.siteId||x.playerPaid!==0||x.partnerPaid!==m.amount||x.partnerHeld!==0||x.effect!==m.field||x.fundedAt!==r.time)fail();number(x.before,0,1);number(x.after,0,1);if(x.before>=1||Math.abs(x.after-Math.min(1,x.before+m.repair))>1e-8||x.benefit!==null)fail();}
   else if(c.provision){if(x.action!=='daughter-provision'||x.family!=='provision'||x.id!==r.otherId||x.target!==r.actorId||x.sourceId!==r.siteId||x.playerPaid||x.partnerPaid!==40||x.partnerHeld||x.fundedAt!==r.time||x.effect!=='biomass'||x.benefit!==null)fail();number(x.before,0,960);if(x.after!==x.before+40)fail();maintenancePaid[r.actorId]=(maintenancePaid[r.actorId]||0)+40;}
   else if(c.survey){if(x.action!=='sibling-survey'||x.family!=='survey'||x.id!==null||x.target!==r.otherId||x.sourceId!==r.siteId||x.playerPaid||x.partnerPaid!==30||x.partnerHeld||x.fundedAt!==r.time||x.effect!=='discovered'||x.before!==0||x.after!==1||x.benefit!==null||!at(s,r.siteId).neighbors.includes(r.otherId)||!s.sibling.knownSites.includes(r.otherId))fail();maintenancePaid.sibling=(maintenancePaid.sibling||0)+30;}
   else{if(c.cofund){shape(x.benefit,['kind','actorId','siteId','amount']);if(x.benefit.kind!=='cofund'||x.benefit.actorId!==c.cofund.actorId||x.benefit.siteId!==r.siteId||x.benefit.amount!==c.cofund.amount||x.playerPaid<x.benefit.amount||x.partnerPaid<x.benefit.amount)fail();maintenancePaid[x.benefit.actorId]=(maintenancePaid[x.benefit.actorId]||0)+x.benefit.amount;}else if(x.benefit!==null)fail();if(x.action!==c.command.action||x.family!==family(x.action)||x.target!==(c.command.payload.id||c.command.payload.kind||null)||x.effect!==null||x.before!==null||x.after!==null)fail();if(x.family==='instant'){if(x.id!==null||x.fundedAt!==r.time||x.partnerPaid||x.partnerHeld)fail();const exactCost={'diplomatic-gift':60,'daughter-gift':60,'sibling-gift':60};if(x.playerPaid!==(exactCost[x.action]||0))fail();}
    else{if(typeof x.id!=='string'||paidIds.has(`${x.family}:${x.id}`))fail();paidIds.add(`${x.family}:${x.id}`);const prefix={core:'p',agreement:'agreement-',institution:'institution-',pledge:'pledge-',regional:'regional-',federation:'federation-',daughterplan:'daughter-plan-',world:'life-world-'}[x.family],serial={core:s.serial,agreement:s.governance.serial,institution:s.institutions.serial,pledge:s.civicCommitments.serial,regional:s.regionalDevelopment.serial,federation:s.federation.serial,daughterplan:s.daughterPlans.serial,world:s.lifeWorld.serial}[x.family];if(!prefix||!x.id.startsWith(prefix)||! /^[1-9]\d*$/.test(x.id.slice(prefix.length))||Number(x.id.slice(prefix.length))>serial)fail();const row=rows(s).find(v=>v.family===x.family&&v.id===x.id)?.p;
     if(x.family==='pledge'){if(x.playerPaid||x.partnerPaid||x.fundedAt!==r.time||!row||row.siteId!==r.siteId||row.target!==x.target||x.partnerHeld>row.amount)fail();}
     if(x.family==='federation'){if(!row||row.daughterId!==r.actorId||row.siteId!==r.siteId||row.sourceId!==x.sourceId||row.kind!==x.target)fail();if(x.fundedAt===null&&(x.playerPaid||x.partnerPaid)||x.fundedAt!==null&&row.acceptedAt!==x.fundedAt)fail();if(x.fundedAt!==null){const pp=row.contributions.filter(c=>c.actorId==='player').reduce((n,c)=>n+c.amount,0),op=row.contributions.filter(c=>c.actorId!=='player').reduce((n,c)=>n+c.amount,0);if(pp!==x.playerPaid||op!==x.partnerPaid)fail();}}
     if(row&&['institution','regional'].includes(x.family)&&(row.kind!==x.target||row.siteId!==r.siteId||x.sourceId!==r.siteId||row.paid.player!==x.playerPaid||row.paid.institution!==x.partnerPaid-(x.benefit?.amount||0)))fail();
     if(x.action==='sibling-pact'&&(x.playerPaid!==120||x.partnerPaid||x.partnerHeld||x.fundedAt!==r.time))fail();
     if(x.action==='daughter-compact'&&(x.playerPaid!==60||x.partnerPaid||x.partnerHeld||x.fundedAt!==r.time))fail();
     if(row&&x.family==='world'&&(row.target!==x.target||row.siteId!==x.sourceId||row.cost!==x.playerPaid||x.partnerPaid||x.partnerHeld||row.startedAt!==r.time))fail();
     if(row&&x.family==='daughterplan'&&(row.daughterId!==r.actorId||row.siteId!==r.siteId||row.sourceId!==x.sourceId||row.kind!==x.target||x.playerPaid!==650+(row.civicId?100:0)||x.partnerPaid||x.partnerHeld||row.startedAt!==r.time))fail();
     if(row&&x.family==='agreement'&&(row.participants[1]!==r.actorId&&!(r.actorId==='mara'&&row.participants[1]==='cities')||row.contributions?.length&&(row.contributions.find(c=>c.actorId==='player')?.siteId!==x.sourceId||row.contributions.filter(c=>c.actorId==='player').reduce((n,c)=>n+c.amount,0)!==x.playerPaid||row.contributions.filter(c=>c.actorId!=='player').reduce((n,c)=>n+c.amount,0)!==x.partnerPaid)))fail();
    }
   }
  }else if(r.receipt!==null)fail();
 }
 for(const [actorId,paid]of Object.entries(maintenancePaid))if((s.campaign.factions[actorId]?.spent||daughter(s,actorId)?.spent||(actorId==='sibling'?s.sibling.spent:0)||0)+1e-8<paid)fail();
 if(raw.selected!==null){shape(raw.selected,['id','siteId','actorId','otherId','evidence','openedAt']);context(raw.selected);if(ids.has(raw.selected.id))fail();}
 return structuredClone(raw);
}
