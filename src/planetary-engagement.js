import {planetaryCivilizationCohortRemaining} from './civilization-scale.js';
import {campaignFrontiersView} from './campaign-frontiers.js';
// Decisions sit on top of existing regional ledgers. No population, charter or
// material is manufactured by completing a delegation.
export const ENGAGEMENT_POLICIES = Object.freeze({
  balanced: {name:'Balanced network',growth:1,work:1,service:1,upkeep:1,description:'Keep ordinary growth, public service and industry.'},
  expansion: {name:'Expansion priority',growth:1.25,work:.85,service:.75,upkeep:1,description:'Grow 25% faster, but lose 15% industrial throughput and 25% public-service capacity.'},
  continuity: {name:'Public-service priority',growth:.5,work:.9,service:1.15,upkeep:1.1,description:'Provide 15% more service capacity at 10% extra paid upkeep; growth halves and industry loses 10%.'},
  resilience: {name:'Distributed reserves',growth:.75,work:.9,service:1,upkeep:1.2,description:'Keep twice the local growth reserve and repair healthy tissue faster; pay 20% more upkeep, with 25% less growth and 10% less industry.'}
});
const KINDS = Object.freeze({
  cooperation:{name:'Negotiate living infrastructure',institution:'Public-service assembly',charter:'service',brief:'People need your food and medicine, but do not want their country to become an organ. Negotiate what you will actually keep supplying.'},
  dominion:{name:'Administer occupied territory',institution:'Civilian administration',charter:null,brief:'Taking territory does not feed it. Decide how much growth to surrender to public supply while resistance and civilian institutions remain.'},
  conversion:{name:'Negotiate incorporation',institution:'Unjoined residents’ assembly',charter:'conversion',brief:'The choice is made outside the hive. Full assimilation ends autonomous political identity; memories and skills may remain, but absorbed people do not form an opposition party.'},
  migration:{name:'Organize a departure programme',institution:'Departure commission',charter:'evacuation',brief:'The commission wants real transport and receiving shelter, not a promise counted as an evacuation. Those still waiting retain their own interests.'}
});

// Counter-offers change actual target and paid body priorities, not sovereignty.
// The native charter still owns consent, inspection, refusal and withdrawal.
const COUNTEROFFERS = Object.freeze({
 cooperation:{supply:'Keep the service pledge',reserve:'Accept a smaller reserve-backed network',response:"The public-service assembly keeps its independence outside the food negotiations. It offers two scopes for the work: prioritize the current supply, or maintain a smaller network with reserves distributed among it.",duty:'Independent inspection and withdrawal remain mandatory. This agreement does not replace domestic food production or erase the right to refuse.'},
 dominion:{supply:'Prioritize civilian supply',reserve:'Accept narrower reserve-backed administration',response:"The civilian administration names the conquest in its reply and withholds consent to it. It asks you to supply public administration or make a smaller service pledge backed by distributed reserves.",duty:'Neither settlement removes resistance, manufactures control or grants voluntary incorporation. Actual occupation still needs supply and coordination.'},
 conversion:{supply:'Support the proposed consenting cohort',reserve:'Accept a smaller reserve-backed cohort',response:"Before incorporation, the unjoined residents want the consenting cohort defined: either support the group proposed or a smaller one with distributed reserves. They will not treat needing food as agreement to join.",duty:'Only explicitly consenting, still-unjoined participants may join. Full assimilation ends independent identity; no absorbed political faction is created.'},
 migration:{supply:'Support the proposed departure programme',reserve:'Accept smaller reserve-backed staging',response:"The departure commission will enter arrivals in its account only when people arrive. It asks you to support the proposed programme or choose smaller staging with distributed reserves.",duty:'Departure consent, transport queues, receiving permission and shelter still apply. This undertaking counts regional arrivals, not passage off Earth.'}
});
function settlement(o,id){const proposed=Math.max(1,Math.floor(o.targetPeople*(o.negotiation.proposal==='pilot'?.5:1)));return {targetPeople:Math.max(1,Math.floor(proposed*(id==='reserve'?.5:1))),policy:id==='reserve'?'resilience':o.negotiation.proposal==='pilot'?'balanced':'continuity'};}
function unresolvedPromise(s,o){return rows(institution(s,o.regionId)?.promises).some(p=>p.status==='broken');}

const rows=x=>Array.isArray(x)?x:[], now=s=>s.elapsed||0, finite=x=>Number.isFinite(x)&&x>=0;
const good=(extra={})=>({ok:true,...extra}), bad=message=>({ok:false,message,reason:message});
const active=o=>['contact','terms','counteroffer','implementation','review'].includes(o.status);
const pending=o=>['terms','counteroffer','review'].includes(o.status);
const uncommitted=o=>['contact','terms','counteroffer'].includes(o.status);
const blocksNew=o=>o.status!=='declined';
const region=(s,id,api)=>api.planetaryScaleRegions?.(s).find(r=>r.id===id);
const site=(s,id)=>rows(s.sites).find(t=>t.id===id);
const state=s=>s.planetaryEngagement;
const currentPolicy=(s,id)=>state(s)?.policies[id]||'balanced';
const institution=(s,id)=>state(s)?.institutions.find(i=>i.regionId===id);
const fmt=n=>Math.floor(n).toLocaleString('en-US');
export function createPlanetaryEngagement(){return {version:1,serial:0,lastTickAt:0,operations:[],institutions:[],policies:{},history:[]};}
export function planetaryEngagementPending(s){return rows(state(s)?.operations).some(pending);}
export function planetaryEngagementAttention(s){return rows(state(s)?.operations).filter(active).length;}
export function planetaryEngagementModifiers(s,id){
 const p=ENGAGEMENT_POLICIES[currentPolicy(s,id)],i=institution(s,id);
 // Political memory belongs to the remaining human institution, not the hive.
 const people=id.startsWith('site:')?site(s,id.slice(5))?.population:s.hungerDomains?.domains?.[id.slice(7)]?.population;
 const distrust=people>0&&rows(i?.promises).some(p=>p.status==='broken')?.85:1;
 return {...p,work:p.work*distrust,reserve:p===ENGAGEMENT_POLICIES.resilience?2:1,repair:p===ENGAGEMENT_POLICIES.resilience?2:1};
}
function remember(s,i,text){const entry={at:now(s),text};i.history.push(entry);i.history=i.history.slice(-16);state(s).history.push({regionId:i.regionId,...entry});state(s).history=state(s).history.slice(-60);}
function getInstitution(s,r,kind){let i=institution(s,r.id);if(!i){i={id:`institution-${++state(s).serial}`,regionId:r.id,name:`${r.name} ${KINDS[kind].institution}`,honored:0,broken:0,promises:[],history:[]};state(s).institutions.push(i);}return i;}
function nativePlan(s,o,choice,api){
 const k=KINDS[o.kind],requested=Math.max(1,Math.floor(o.targetPeople*(choice==='pilot'?.5:1)));
 const candidates=k.charter?rows(s.planetaryCivilization?.agreements).filter(a=>a.regionId===o.regionId&&a.kind===k.charter&&['active','negotiating'].includes(a.status)):rows(s.planetaryCivilization?.occupations).filter(a=>a.regionId===o.regionId&&a.status==='active');
 const existing=candidates.find(a=>!['conversion','migration'].includes(o.kind)||planetaryCivilizationCohortRemaining(s,a)>=requested);
 if(existing)return {existing,quote:good({cost:0})};
 const action=k.charter?'civilization-negotiate':'civilization-occupy',payload={regionId:o.regionId,sourceSiteId:o.sourceSiteId,...(k.charter?{kind:k.charter,inspection:true,withdrawal:true,...(k.charter!=='service'?{people:requested}: {})}:{})};
 return {action,payload,quote:api.planetaryCivilizationQuote?.(s,action,payload)||bad('The native regional negotiation service is unavailable.')};
}
function delivered(s,o,r){
 if(o.kind==='cooperation')return r?.servedPopulation||0;
 if(o.kind==='dominion'){const a=rows(s.planetaryCivilization?.occupations).find(a=>a.regionId===o.regionId&&a.status==='active');return Math.min(r?.servedPopulation||0,(r?.population||0)*(a?.control||0));}
 // New settlements count only transfers begun after acceptance under their own
 // charter. An older voyage arriving later is not fresh consent or delivery.
 if(o.negotiation?.settlement&&['conversion','migration'].includes(o.kind)){
  const transfers=rows(s.planetaryScale?.transfers),fresh=transfers.slice(o.baseline);
  if(o.kind==='conversion')return fresh.filter(t=>t.regionId===o.regionId&&t.agreementId===o.agreementId&&t.outcome==='voluntary').reduce((n,t)=>n+(t.livingPopulation||0),0);
  const consent=new Set(rows(s.planetaryCivilization?.migrationReceipts).filter(t=>t.agreementId===o.agreementId).map(t=>t.receiptId.replace(/:consent$/,':departure')));
  const arrivals=new Set(fresh.filter(t=>t.regionId===o.regionId&&t.delta<0&&consent.has(t.id)).map(t=>t.id.replace(/:departure$/,':arrival')));
  return fresh.filter(t=>t.delta>0&&arrivals.has(t.id)).reduce((n,t)=>n+t.delta,0);
 }
 if(o.kind==='conversion')return rows(s.planetaryScale?.transfers).filter(t=>t.regionId===o.regionId&&t.outcome==='voluntary').reduce((n,t)=>n+(t.livingPopulation||0),0);
 return rows(s.regionalTransport?.orders).filter(t=>t.fromId===o.regionId&&t.kind==='evacuate').reduce((n,t)=>n+(t.delivered||0),0);
}
function evidence(s,o,api){const r=region(s,o.regionId,api),actual=delivered(s,o,r),value=(o.kind==='conversion'||o.kind==='migration')&&!o.negotiation?.settlement?Math.max(0,actual-o.baseline):actual;const rights=o.kind==='dominion'?rows(s.planetaryCivilization?.occupations).some(a=>a.regionId===o.regionId&&a.status==='active'):rows(s.planetaryCivilization?.agreements).some(a=>a.id===o.agreementId&&a.regionId===o.regionId&&a.kind===KINDS[o.kind].charter&&a.status==='active');return {value,rights,met:rights&&value+1e-7>=o.targetPeople,description:o.kind==='conversion'?`${fmt(value)} newly incorporated living people; independent identities ended.`:o.kind==='migration'?`${fmt(value)} people actually delivered from this departure region.`:`${fmt(value)} people actually receiving ${o.kind==='dominion'?'supplied administration':'network services'}.`};}
function sourceReason(s,id,api){const t=site(s,id);if(!t?.owned||!t.discovered||t.ruined||t.health<=0)return 'Choose a discovered living body you command.';return api.authorityReason?.(s,t)||'';}
export function planetaryEngagementQuote(s,action,p={},api={}){
 if(!action.startsWith('life-engagement-'))return null;
 if(!state(s))return bad('The regional commitment record is unavailable.');
 if(s.ending)return bad('This life has ended.');
 if((s.campaign?.act||1)<4)return bad('Regional delegations open in the Living World.');
 if(s.event)return bad('Answer the current moment first.');
 if(action==='life-engagement-policy'){
  const r=region(s,p.regionId,api);if(!r?.discovered||!(r.physicalAreaKm2>0))return bad('Grow an actual regional body before assigning its priorities.');
  if(!ENGAGEMENT_POLICIES[p.policy])return bad('Choose a defined regional priority.');
  const why=sourceReason(s,r.sourceSiteId,api);if(why)return bad(why);
  return good({region:r,cost:0});
 }
 if(action==='life-engagement-start'){
  const r=region(s,p.regionId,api);if(!r?.discovered||!(r.population>0)||!KINDS[p.kind])return bad('Choose a contacted, inhabited region and its undertaking.');
  const why=sourceReason(s,p.sourceSiteId||r.sourceSiteId||s.selectedSite,api);if(why)return bad(why);
  if(rows(state(s).operations).some(o=>o.regionId===r.id&&o.kind===p.kind&&blocksNew(o)))return bad('This undertaking already has a recorded history here. Continue or review it instead.');
  if(state(s).operations.length>=64)return bad('The bounded undertaking ledger is full.');
  if(planetaryEngagementAttention(s)>=2)return bad('Two delegations already need your attention. Finish or abandon one first.');
  if((api.attention?.(s)||0)-(api.usedAttention?.(s)||0)<1)return bad('Keep one unit of free shared attention for this delegation.');
  return good({region:r,sourceSiteId:p.sourceSiteId||r.sourceSiteId||s.selectedSite,cost:0});
 }
 const o=state(s).operations.find(o=>o.id===p.id);if(!o)return bad('Choose a recorded undertaking.');
 if(action==='life-engagement-abandon')return active(o)?good({operation:o,cost:0}):bad('This undertaking has concluded.');
 if(action==='life-engagement-review')return o.status==='implementation'?good({operation:o,cost:0}):bad('Only an undertaking in delivery can be reviewed.');
 if(['life-engagement-renegotiate','life-engagement-retire'].includes(action)){
  const promise=institution(s,o.regionId)?.promises.find(p=>p.operationId===o.id);
  if(o.status!=='completed'||!promise||promise.status==='retired')return bad('Choose a current completed undertaking.');
  if(action==='life-engagement-renegotiate'){
   const why=sourceReason(s,o.sourceSiteId,api);if(why)return bad(why);
   if(!evidence(s,o,api).met)return bad('Restore the actual promised outcome before renegotiating its body priority.');
  }
  return good({operation:o,promise,cost:0});
 }
 if(action==='life-engagement-repair'){
  const i=institution(s,o.regionId),promise=i?.promises.find(p=>p.operationId===o.id);
  if(promise?.status!=='broken')return bad('No broken continuing undertaking needs repair.');
  if(!evidence(s,o,api).met||currentPolicy(s,o.regionId)!==o.policy)return bad('Restore the actual promised outcome and agreed body priority first.');
  return good({operation:o,promise,cost:0});
 }
 if(action!=='life-engagement-choose'||!pending(o))return bad('This undertaking has no decision waiting.');
 if(o.status==='terms'){
  const why=sourceReason(s,o.sourceSiteId,api);if(why)return bad(why);
  if(!(region(s,o.regionId,api)?.population>0))return bad('No independent residents remain to negotiate this proposal.');
  if(!['pilot','commit'].includes(p.choice))return bad('Choose a limited pilot or a full commitment.');
  return good({operation:o,cost:0});
 }
 if(o.status==='counteroffer'){
  const why=sourceReason(s,o.sourceSiteId,api);if(why)return bad(why);
  if(!['supply','reserve'].includes(p.choice))return bad('Choose one of the institution’s settlements or abandon the proposal.');
  if(p.choice==='supply'&&unresolvedPromise(s,o))return bad('An unresolved public promise remains here. Restore or explicitly retire it before asking for the larger settlement; the smaller reserve-backed proposal remains available.');
  const terms=settlement(o,p.choice),r=region(s,o.regionId,api);
  if(!r||terms.targetPeople>r.population)return bad('The proposed settlement exceeds the remaining population. Choose a smaller settlement or abandon it; no missing participants will be invented.');
  const plan=nativePlan(s,{...o,targetPeople:terms.targetPeople},'commit',api);if(!plan.quote.ok)return plan.quote;
  return good({operation:o,plan,terms,cost:plan.quote.cost||0});
 }
 if(p.choice==='honor')return evidence(s,o,api).met&&o.supportedSeconds>=60?good({operation:o,cost:0}):bad('Deliver the promised outcome for 60 continuous seconds first.');
 if(p.choice==='extend')return good({operation:o,cost:0});
 if(p.choice==='reduce')return o.revisions<2?good({operation:o,cost:0}):bad('The institution will not accept another reduction. Extend delivery or abandon the undertaking.');
 return bad('Choose to keep the undertaking, extend delivery, or negotiate a smaller promise.');
}
export function planetaryEngagementAction(s,action,p={},api={}){
 const q=planetaryEngagementQuote(s,action,p,api);if(!q||!q.ok)return q;const m=state(s);
 if(action==='life-engagement-policy'){m.policies[p.regionId]=p.policy;api.note?.(s,`${q.region.name}: ${ENGAGEMENT_POLICIES[p.policy].description}`,'story');return good();}
 if(action==='life-engagement-start'){
  const i=getInstitution(s,q.region,p.kind),target=Math.max(1,Math.floor(Math.min(q.region.population*.1,p.kind==='cooperation'||p.kind==='dominion'?10000000:1000000)));
  const o={id:`engagement-${++m.serial}`,regionId:q.region.id,sourceSiteId:q.sourceSiteId,kind:p.kind,negotiation:null,status:'terms',startedAt:now(s),endedAt:null,stageSeconds:0,supportedSeconds:0,reviewMode:'timed',targetPeople:target,baseline:0,policy:'balanced',agreementId:null,revisions:0,reason:''};o.baseline=delivered(s,o,q.region);m.operations.push(o);s.paused=true;remember(s,i,`A delegation opens: ${KINDS[p.kind].name.toLowerCase()}. No population has moved and no new right has been granted.`);return good({id:o.id});
 }
 const o=q.operation,i=institution(s,o.regionId);
 if(action==='life-engagement-abandon'){const proposed=uncommitted(o);o.status=proposed?'declined':'abandoned';o.endedAt=now(s);if(!proposed)i.broken++;remember(s,i,proposed?'You declined an unaccepted proposal. No promise was broken, no consent was granted and no material was spent. You may reopen talks.':'You abandoned an accepted undertaking. Existing charters, residents and paid construction were not erased.');s.paused=planetaryEngagementPending(s)||!!s.event;return good();}
 if(action==='life-engagement-review'){o.status='review';s.paused=true;return good();}
 if(action==='life-engagement-renegotiate'){o.policy=currentPolicy(s,o.regionId);q.promise.status='kept';q.promise.failedSeconds=0;q.promise.text=`Maintain ${fmt(o.targetPeople)} actual outcomes with ${ENGAGEMENT_POLICIES[o.policy].name.toLowerCase()}.`;remember(s,i,'The institution accepted a different body priority because actual promised delivery was maintained. Earlier breaches remain recorded.');return good();}
 if(action==='life-engagement-retire'){q.promise.status='retired';q.promise.failedSeconds=0;remember(s,i,'You explicitly retired the optional public undertaking. Its history remains; native consent, charters, existing residents and ending duties were not withdrawn or erased.');return good();}
 if(action==='life-engagement-repair'){q.promise.status='kept';q.promise.failedSeconds=0;i.honored++;remember(s,i,'Actual delivery and the agreed body priority were restored. The earlier breach remains in the record.');return good();}
 if(o.status==='terms'){
  o.negotiation={proposal:p.choice,settlement:null};o.status='counteroffer';o.stageSeconds=0;
  remember(s,i,`You proposed ${p.choice==='pilot'?'a smaller pilot':'the full undertaking'}. ${COUNTEROFFERS[o.kind].response} No new native agreement has been issued or paid yet.`);
 }else if(o.status==='counteroffer'){
  if(q.plan.action){const result=api.planetaryCivilizationAction?.(s,q.plan.action,q.plan.payload);if(!result?.ok)return result||bad('The native instruction could not be issued.');o.agreementId=result.id||null;}else o.agreementId=q.plan.existing.id;
  o.targetPeople=q.terms.targetPeople;o.negotiation.settlement=p.choice;o.baseline=rows(s.planetaryScale?.transfers).length;
  o.policy=q.terms.policy;m.policies[o.regionId]=o.policy;o.status='implementation';o.stageSeconds=0;o.supportedSeconds=0;
  remember(s,i,`${COUNTEROFFERS[o.kind][p.choice]}: the settlement commits to ${fmt(o.targetPeople)} actual outcomes and ${ENGAGEMENT_POLICIES[o.policy].name.toLowerCase()}. ${COUNTEROFFERS[o.kind].duty}`);
 }else if(p.choice==='honor'){
  o.status='completed';o.endedAt=now(s);i.honored++;i.promises.push({operationId:o.id,text:`Maintain ${fmt(o.targetPeople)} ${o.kind==='conversion'?'living incorporated people':o.kind==='migration'?'documented delivered passengers':'people with actual public supply'} and ${ENGAGEMENT_POLICIES[o.policy].name.toLowerCase()}.`,status:'kept',failedSeconds:0});remember(s,i,'The promised outcome was observed for 60 continuous seconds. Future failures will remain visible.');
 }else{
  if(p.choice==='reduce'){o.targetPeople=Math.max(1,Math.floor(o.targetPeople*.5));o.revisions++;i.broken++;remember(s,i,`The public undertaking was reduced to ${fmt(o.targetPeople)} people. The commission remembers the retreat; no existing population or consent was changed.`);}
  else remember(s,i,'Delivery time was extended. No completion or reward was awarded.');
  o.status='implementation';o.stageSeconds=0;o.supportedSeconds=0;o.reviewMode='delivery';
 }
 s.paused=planetaryEngagementPending(s)||!!s.event;return good();
}
export function planetaryEngagementTick(s,dt,api={}){
 const m=state(s);if(!m||!(dt>0)||m.lastTickAt===now(s))return;m.lastTickAt=now(s);
 for(const o of m.operations.filter(active)){
  if(pending(o))continue;
  const why=sourceReason(s,o.sourceSiteId,api);if(why){o.reason=why;continue;}o.reason='';
  // Attention is reserved in the same central ledger as construction and travel.
  if((api.usedAttention?.(s)||0)>(api.attention?.(s)||0)){o.reason='Other commitments exceed available shared attention.';continue;}
  o.stageSeconds+=dt;
  if(o.status==='contact'&&o.stageSeconds>=20){o.status='terms';o.stageSeconds=0;s.paused=true;api.note?.(s,`${region(s,o.regionId,api)?.name}: the delegation is ready to discuss terms.`,'story');}
  else if(o.status==='implementation'){
   const e=evidence(s,o,api);o.supportedSeconds=e.met&&currentPolicy(s,o.regionId)===o.policy?o.supportedSeconds+dt:0;
   if(o.supportedSeconds>=60||(o.reviewMode!=='delivery'&&o.stageSeconds>=180)){o.status='review';s.paused=true;api.note?.(s,`${region(s,o.regionId,api)?.name}: the institution asks you to review its actual delivery, not its promised capacity.`,'story');}
  }
 }
 for(const i of m.institutions)for(const p of i.promises.filter(p=>p.status==='kept')){
  const o=m.operations.find(o=>o.id===p.operationId),r=region(s,i.regionId,api);if(!o)continue;
  // No human political faction survives full assimilation. The material care
  // proof remains in the existing incorporation ledger, not this institution.
  if(o.kind==='conversion'&&!(r?.population>0)){p.failedSeconds=0;continue;}
  const met=evidence(s,o,api).met&&currentPolicy(s,o.regionId)===o.policy;p.failedSeconds=met?0:p.failedSeconds+dt;
  if(p.failedSeconds>=60){p.status='broken';i.broken++;remember(s,i,'A continuing promise failed for a full minute. Human cooperation with regional industry falls until actual delivery and priority are restored.');api.note?.(s,`${r?.name}: a remembered public promise has been broken.`,'warning');}
 }
}
function choice(s,action,payload,label,consequence,obligation,api){const q=planetaryEngagementQuote(s,action,payload,api);return {id:payload.choice||payload.policy||payload.kind||action,label,action,payload,ok:!!q?.ok,reason:q?.ok?'':q?.message||'Unavailable.',costLabel:q?.cost?`${fmt(q.cost)} kg paid through the existing regional treasury${q.plan?.quote?.duration?`; ${fmt(q.plan.quote.duration)} seconds of native negotiation before access`:''}`:'No new material fee',consequence,obligation};}
// Read existing native quotes, never reproduce their permission or payment rules.
// These are support-site interventions, not claims of instant regional delivery.
function undertakingInterventions(s,o,api,frontiers,evidence){
 if(o.status!=='implementation'||planetaryEngagementPending(s))return null;
 if(evidence.met)return {title:'Ways to advance this undertaking',description:'The actual outcome is currently being delivered. Keep its support and agreed priority stable while the institution verifies it.',choices:[],reason:''};
 const localIds=new Set([o.sourceSiteId,...(o.regionId.startsWith('site:')?[o.regionId.slice(5)]:[])]),candidates=[];
 for(const r of frontiers.regions.filter(r=>localIds.has(r.siteId))){
  for(const [action,options] of [['life-frontier-commit',r.options],['life-frontier-develop',r.developments]])for(const option of options){
   const e=option.effect||{},benefits=[];
   if(e.supply>0)benefits.push(`+${e.supply} local power`);
   if(e.regen>0)benefits.push(`+${e.regen} feedstock renewal/s`);
   if(e.industryMultiplier>1)benefits.push(`civic industry ×${e.industryMultiplier}`);
   if(e.gatherMultiplier>1)benefits.push(`gathering ×${e.gatherMultiplier}`);
   if(o.kind==='dominion'&&e.defense>0)benefits.push(`+${e.defense} local defense`);
   if(!benefits.length)continue;
   const effects=Object.entries(e).filter(([k,v])=>k.endsWith('Multiplier')?v!==1:v!==0).map(([k,v])=>k==='gatherMultiplier'?`gathering ×${v}`:k==='industryMultiplier'?`civic industry ×${v}`:`${v>0?'+':''}${v} ${k==='supply'?'local power':k==='regen'?'feedstock renewal/s':'local defense'}`).join('; ');
   const reason=typeof option.disabledReason==='string'?option.disabledReason:'The native permission check is unavailable.';
   candidates.push({id:`${action}:${r.id}:${option.id}`,label:`${option.name} · ${r.siteName}`,action,payload:{id:r.id,choiceId:option.id},ok:reason==='',reason,
    description:`Support this undertaking's actual body at ${r.siteName}: ${benefits.join(', ')}. This does not itself satisfy the regional population target.`,
    costLabel:`${option.cost} local biomass; ${option.duration} seconds of work, ${option.energy} energy and ${option.attention} shared attention.`,
    consequence:`${option.description} ${effects}.`,obligation:`Continuing cost: ${option.upkeep} biomass/s, ${option.service} service energy; ${option.space} shared terrain space${option.floor?`; preserve ${option.floor} feedstock in the ground`:''}. Existing local rights and native construction rules apply.`});
  }
 }
 candidates.sort((a,b)=>Number(b.ok)-Number(a.ok));
 const jobs=frontiers.jobs.filter(j=>localIds.has(j.siteId));
 return {title:'Ways to advance this undertaking',description:'These are optional, paid actions at its support body, not automatic answers or free progress.',choices:candidates.slice(0,3),reason:candidates.length?'':jobs.length?'Relevant local work is already underway. Its native power, attention and upkeep still determine progress.':'No suitable uncommitted local intervention is currently available here. Regional growth, supplies, transport and existing obligations still need their ordinary controls.'};
}
export function planetaryEngagementView(s,api={}){
 const m=state(s);if(!m)return null;const visible=(s.campaign?.act||1)>=4,rs=api.planetaryScaleRegions?.(s)||[];
 const implementation=m.operations.filter(o=>o.status==='implementation'),localIds=new Set(implementation.flatMap(o=>[o.sourceSiteId,...(o.regionId.startsWith('site:')?[o.regionId.slice(5)]:[])]));
 const frontiers=implementation.length&&!planetaryEngagementPending(s)?campaignFrontiersView(s,api,{}, {siteIds:localIds}):{regions:[],jobs:[]};
 const operations=m.operations.map(o=>{const r=rs.find(r=>r.id===o.regionId),e=evidence(s,o,api),choices=[];
  if(o.status==='terms')for(const c of ['pilot','commit'])choices.push(choice(s,'life-engagement-choose',{id:o.id,choice:c},c==='pilot'?'Propose a smaller inspected pilot':'Propose the full undertaking','The institution will return concrete terms immediately. This proposal spends nothing and grants no access.',`Proposed scale: ${fmt(c==='pilot'?Math.max(1,Math.floor(o.targetPeople*.5)):o.targetPeople)} actual outcomes.`,api));
  if(o.status==='counteroffer')for(const c of ['supply','reserve']){const terms=settlement(o,c);choices.push(choice(s,'life-engagement-choose',{id:o.id,choice:c},COUNTEROFFERS[o.kind][c],`${fmt(terms.targetPeople)} actual outcomes. ${ENGAGEMENT_POLICIES[terms.policy].description}`,COUNTEROFFERS[o.kind].duty,api));}
  if(o.status==='review'){choices.push(choice(s,'life-engagement-choose',{id:o.id,choice:'honor'},'Confirm the delivered undertaking','Free the delegation’s attention; retain a continuing public promise.','Actual performance and body priority remain monitored.',api),choice(s,'life-engagement-choose',{id:o.id,choice:'extend'},'Continue until delivery','Keep working without repeated timer interruptions. Actual delivery still triggers a decision; you may review manually at any time.','One attention remains committed. No reward or completion is awarded.',api),choice(s,'life-engagement-choose',{id:o.id,choice:'reduce'},'Negotiate a smaller undertaking','Halve the future target. The institution remembers the retreat. Existing rights and people are unchanged.','At most two reductions are accepted.',api));}
  if(o.status==='implementation')choices.push(choice(s,'life-engagement-review',{id:o.id},'Review this undertaking now','Pause to reconsider the scope or abandon the undertaking.','Existing rights, people and construction remain unchanged.',api));
  if(o.status==='completed'&&institution(s,o.regionId)?.promises.some(p=>p.operationId===o.id&&p.status!=='retired'))choices.push(choice(s,'life-engagement-renegotiate',{id:o.id},'Renegotiate the body priority','Adopt the current regional priority only if the actual promised outcome is still delivered.','The target and material duties remain; earlier breaches remain recorded.',api),choice(s,'life-engagement-retire',{id:o.id},'Retire this optional undertaking','End this optional promise and its cooperation modifier, recording the withdrawal.','Native charters, consent, residents, life support and ending obligations remain unchanged.',api));
  if(active(o))choices.push(choice(s,'life-engagement-abandon',{id:o.id},uncommitted(o)?'Decline this proposal':'Abandon this undertaking',uncommitted(o)?'Release attention without a broken promise. You can reopen talks later.':'Free attention, but record the broken promise. Existing construction, charters and residents remain.','No population transfer; existing rights remain unchanged.',api));
  if(o.status==='completed'&&institution(s,o.regionId)?.promises.some(p=>p.operationId===o.id&&p.status==='broken'))choices.push(choice(s,'life-engagement-repair',{id:o.id},'Acknowledge restored delivery','Remove the current cooperation penalty only after actual delivery is restored.','The earlier breach stays in institutional memory.',api));
  return {id:o.id,title:KINDS[o.kind].name,siteName:r?.name||o.regionId,stageName:(o.status==='completed'&&institution(s,o.regionId)?.promises.some(p=>p.operationId===o.id&&p.status==='retired'))?'Retired undertaking':{contact:'Making contact',terms:'Propose the undertaking',counteroffer:'Institutional counter-offer',implementation:'Delivering the undertaking',review:'Review actual delivery',completed:'Continuing promise',abandoned:'Abandoned undertaking',declined:'Proposal declined without commitment'}[o.status],status:o.status,awaitingDecision:pending(o),description:o.status==='counteroffer'?`${COUNTEROFFERS[o.kind].response}${unresolvedPromise(s,o)?' This institution remembers an unresolved promise and will currently accept only the smaller reserve-backed settlement.':''}`:`${KINDS[o.kind].brief} ${e.description} Target: ${fmt(o.targetPeople)}.`,progress:o.status==='contact'?o.stageSeconds:o.supportedSeconds,duration:o.status==='contact'?20:['implementation','review','completed'].includes(o.status)?60:0,reason:o.reason,choices,interventions:undertakingInterventions(s,o,api,frontiers,e)};});
 const candidates=rs.filter(r=>r.discovered&&r.population>0&&(r.physicalAreaKm2>0||r.siteId===s.selectedSite)).slice(0,12);
 for(const r of candidates){const kinds=Object.keys(KINDS).filter(kind=>!m.operations.some(o=>o.regionId===r.id&&o.kind===kind&&blocksNew(o)));if(!kinds.length)continue;operations.push({id:`offer:${r.id}`,title:'Open a regional undertaking',siteName:r.name,stageName:'Available delegations',status:'available',awaitingDecision:false,description:`${fmt(r.population)} people live here. Two delegations can proceed alongside physical growth.`,progress:0,duration:0,reason:'',choices:kinds.map(kind=>choice(s,'life-engagement-start',{regionId:r.id,sourceSiteId:r.sourceSiteId||s.selectedSite,kind},KINDS[kind].name,KINDS[kind].brief,'Reserve one shared attention until completion or abandonment.',api))});}
 return {visible,summary:'Negotiate, build and keep promises while your body grows. These undertakings are optional, but their priorities and consequences are real.',pendingDecisions:m.operations.filter(pending).length,attention:{used:planetaryEngagementAttention(s),capacity:2},operations,policies:rs.filter(r=>r.discovered&&r.physicalAreaKm2>0).map(r=>({id:r.id,title:'Regional body priorities',siteName:r.name,currentLabel:ENGAGEMENT_POLICIES[currentPolicy(s,r.id)].name,description:'Changes affect paid tissue growth, local work and actual public-service capacity. Changing a promised priority can break its undertaking.',choices:Object.entries(ENGAGEMENT_POLICIES).map(([id,p])=>choice(s,'life-engagement-policy',{regionId:r.id,policy:id},p.name,p.description,'No new capital is created; all material and upkeep remain paid.',api))})),institutions:m.institutions.map(i=>({id:i.id,name:i.name,stance:!(rs.find(r=>r.id===i.regionId)?.population>0)?'No independent residents remain':i.promises.some(p=>p.status==='broken')?'A broken promise reduces cooperation':i.honored?'Cautious, with an observed record':'Waiting for demonstrated delivery',promises:structuredClone(i.promises),history:structuredClone(i.history)}))};
}
export function restorePlanetaryEngagement(raw,s,api={}){
 if(raw==null)return createPlanetaryEngagement();raw=structuredClone(raw);if(Array.isArray(raw.operations))for(const o of raw.operations)if(o&&typeof o==='object'){if(!Object.hasOwn(o,'reviewMode'))o.reviewMode='timed';if(!Object.hasOwn(o,'negotiation'))o.negotiation=null;}const fail=()=>{throw new Error('Invalid regional undertaking record.');};
 const shape=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))fail();};
 shape(raw,['version','serial','lastTickAt','operations','institutions','policies','history']);
 if(raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||!finite(raw.lastTickAt)||raw.lastTickAt>now(s)||!Array.isArray(raw.operations)||raw.operations.length>64||!Array.isArray(raw.institutions)||raw.institutions.length>64||!Array.isArray(raw.history)||raw.history.length>60||!raw.policies||Array.isArray(raw.policies)||typeof raw.policies!=='object')fail();
 const ids=new Set(),regions=new Set((api.planetaryScaleRegions?.(s)||[]).map(r=>r.id));
 for(const [id,p]of Object.entries(raw.policies))if(!regions.has(id)||!ENGAGEMENT_POLICIES[p])fail();
 for(const o of raw.operations){shape(o,['id','regionId','sourceSiteId','kind','negotiation','status','startedAt','endedAt','stageSeconds','supportedSeconds','reviewMode','targetPeople','baseline','policy','agreementId','revisions','reason']);if(ids.has(o.id)||!/^engagement-\d+$/.test(o.id)||Number(o.id.split('-').at(-1))>raw.serial||!regions.has(o.regionId)||!site(s,o.sourceSiteId)||!KINDS[o.kind]||!['contact','terms','counteroffer','implementation','review','completed','abandoned','declined'].includes(o.status)||!ENGAGEMENT_POLICIES[o.policy]||!['timed','delivery'].includes(o.reviewMode)||!Number.isSafeInteger(o.targetPeople)||o.targetPeople<1||o.targetPeople>10000000||!Number.isSafeInteger(o.revisions)||o.revisions<0||o.revisions>2||['startedAt','stageSeconds','supportedSeconds','baseline'].some(k=>!finite(o[k]))||o.startedAt>now(s)||o.endedAt!==null&&(!finite(o.endedAt)||o.endedAt<o.startedAt||o.endedAt>now(s))||typeof o.reason!=='string'||o.reason.length>2000||o.agreementId!==null&&typeof o.agreementId!=='string')fail();if(blocksNew(o)&&raw.operations.filter(x=>x.regionId===o.regionId&&x.kind===o.kind&&blocksNew(x)).length!==1)fail();if(o.status==='declined'&&(o.agreementId!==null||o.negotiation?.settlement))fail();if(active(o)&&o.endedAt!==null||!active(o)&&o.endedAt===null||o.status==='completed'&&o.supportedSeconds<60||['contact','terms','counteroffer'].includes(o.status)&&o.agreementId!==null)fail();if(o.negotiation?.settlement&&['conversion','migration'].includes(o.kind)&&(!Number.isSafeInteger(o.baseline)||o.baseline>rows(s.planetaryScale?.transfers).length))fail();if(o.negotiation!==null){shape(o.negotiation,['proposal','settlement']);if(!['pilot','commit'].includes(o.negotiation.proposal)||!['supply','reserve',null].includes(o.negotiation.settlement)||['contact','terms'].includes(o.status)||o.status==='counteroffer'&&o.negotiation.settlement!==null||['implementation','review','completed'].includes(o.status)&&o.negotiation.settlement===null)fail();}else if(o.status==='counteroffer')fail();if(['implementation','review','completed'].includes(o.status)){const entries=o.kind==='dominion'?rows(s.planetaryCivilization?.occupations):rows(s.planetaryCivilization?.agreements);if(!entries.some(a=>a.id===o.agreementId&&a.regionId===o.regionId&&(o.kind==='dominion'||a.kind===KINDS[o.kind].charter)))fail();}ids.add(o.id);}
 if(raw.operations.filter(active).length>2)fail();
 const checkHistory=h=>{shape(h,['at','text']);if(!finite(h.at)||h.at>now(s)||typeof h.text!=='string'||h.text.length>2000)fail();};
 for(const i of raw.institutions){shape(i,['id','regionId','name','honored','broken','promises','history']);if(ids.has(i.id)||!/^institution-\d+$/.test(i.id)||Number(i.id.split('-').at(-1))>raw.serial||!regions.has(i.regionId)||typeof i.name!=='string'||i.name.length>300||!Number.isSafeInteger(i.honored)||i.honored<0||!Number.isSafeInteger(i.broken)||i.broken<0||!Array.isArray(i.promises)||i.promises.length>4||!Array.isArray(i.history)||i.history.length>16)fail();ids.add(i.id);for(const h of i.history)checkHistory(h);for(const p of i.promises){shape(p,['operationId','text','status','failedSeconds']);if(!raw.operations.some(o=>o.id===p.operationId&&o.regionId===i.regionId&&o.status==='completed')||typeof p.text!=='string'||p.text.length>2000||!['kept','broken','retired'].includes(p.status)||!finite(p.failedSeconds))fail();}if(new Set(i.promises.map(p=>p.operationId)).size!==i.promises.length)fail();}
 for(const o of raw.operations.filter(o=>o.status==='completed'))if(raw.institutions.flatMap(i=>i.promises).filter(p=>p.operationId===o.id).length!==1)fail();if(new Set(raw.institutions.map(i=>i.regionId)).size!==raw.institutions.length)fail();for(const o of raw.operations)if(!raw.institutions.some(i=>i.regionId===o.regionId))fail();
 for(const h of raw.history){shape(h,['regionId','at','text']);if(!regions.has(h.regionId))fail();checkHistory({at:h.at,text:h.text});}
 for(const o of raw.operations.filter(o=>o.status==='abandoned'&&o.agreementId===null)){
  o.status='declined';const i=raw.institutions.find(i=>i.regionId===o.regionId);i.broken=Math.max(0,i.broken-1);
  const correction={at:now(s),text:'An earlier unaccepted proposal is recorded as declined, not a broken promise. Existing rights and commitments are unchanged.'};
  i.history=[...i.history,correction].slice(-16);raw.history=[...raw.history,{regionId:o.regionId,...correction}].slice(-60);
 }
 return structuredClone(raw);
}
