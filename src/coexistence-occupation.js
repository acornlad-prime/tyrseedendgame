import { regionalOccupationSupport } from './region-scale.js';
import { hungerIncorporationFeedQuote } from './hunger-incorporation.js';
import { COEXISTENCE_OCCUPATION_RULES as R, COEXISTENCE_OCCUPATION_TERMS as TERMS, COEXISTENCE_OCCUPATION_SCENES as SCENES, COEXISTENCE_OCCUPATION_LABELS as LABELS } from './coexistence-occupation-content.js';

const PREFIX='life-coexistence-occupation-';
const rows=x=>Array.isArray(x)?x:[];
const now=s=>s.elapsed||0;
const copy=x=>structuredClone(x);
const at=(s,id)=>rows(s.sites).find(t=>t.id===(id?.id||id));
const model=s=>s.coexistenceOccupation;
const records=s=>rows(model(s)?.sites);
const occupation=(s,id)=>rows(s.forces?.occupations).find(o=>o.siteId===id&&o.actorId==='player');
const dominionJobs=s=>rows(s.dominion?.jobs);
const incorporationJobs=s=>rows(s.hungerIncorporation?.jobs);
const terms=(s,id)=>s.dominion?.regions?.[id];
const tribute=(s,id)=>s.hungerSovereignty?.tributes?.[id];
const latest=(s,id)=>records(s).filter(r=>r.siteId===id).at(-1);
const epoch=(s,r)=>{const o=occupation(s,r.siteId);return !!o&&o.establishedAt===r.occupationAt&&o.previousOwner===r.civicId;};
const visible=(s,id,api)=>!!at(s,id)?.discovered&&api.nativeTargetVisible?.(s,id)===true;
const live=(s,r)=>epoch(s,r)&&at(s,r.siteId)?.owned&&!at(s,r.siteId)?.ruined&&at(s,r.siteId)?.health>0;
const no=reason=>({ok:false,reason,message:reason});
const sameTerms=(a,b)=>!!a&&!!b&&['service','extraction','autonomy'].every(k=>a[k]===b[k]);
const jobKinds=new Set(['inspect','protect','administer','reconcile','accept','consume','feed-sparing','feed-ruin','incorporate']);
const termKinds=new Set(['inspect','protect','administer','accept']);
const destructive=new Set(['feed-sparing','feed-ruin','incorporate','consume','enforce','breach-quota']);
const economicKinds=new Set(['quota','relief','enforce','end-quota','breach-quota']);
const histories=new Set(['opened','inspection-clear','inspection-shortage','protection-working','protection-interrupted','administration-stable','quota-strain','productive-loss','authority-lost',...Object.keys(LABELS).flatMap(k=>[`${k}-funded`,`${k}-completed`,`${k}-interrupted`])]);
export const createCoexistenceOccupation=(s={})=>({version:1,serial:0,createdAt:now(s),lastTickAt:now(s),sites:[]});

function remember(s,r,kind,bindingId=null){
 if(r.history.length>=R.historyLimit||r.history.some(h=>h.kind===kind&&h.bindingId===bindingId))return;
 r.history.push({kind,at:now(s),bindingId});
}
function enroll(s,t){
 const o=occupation(s,t.id),old=latest(s,t.id);if(old&&epoch(s,old))return old;
 const r={id:`occupation-${++model(s).serial}`,siteId:t.id,civicId:o.previousOwner,occupationAt:o.establishedAt,openedAt:now(s),lastReviewedAt:now(s),neglectSeconds:0,stableSeconds:0,upkeepPaid:0,bindings:[],inspections:[],history:[]};
 model(s).sites.push(r);remember(s,r,'opened');return r;
}
function garrison(s,id){return regionalOccupationSupport(s,at(s,id)).supplied;}
function latestCompleted(r,kinds){return r.bindings.filter(b=>kinds.includes(b.kind)&&b.status==='completed').at(-1);}
function administrativeMode(s,r){
 const last=latestCompleted(r,['protect','administer']),actual=terms(s,r.siteId);
 return last&&sameTerms(actual,last.terms)&&actual.termsAt>=last.completedAt?last.kind:null;
}
function protectedNow(s,r){return live(s,r)&&administrativeMode(s,r)==='protect'&&garrison(s,r.siteId)&&r.neglectSeconds<R.neglectThreshold;}
/** Only the forecast pays this demand. This module never adjusts any reserve. */
export function coexistenceOccupationEffects(s,site,api={}){
 const id=site?.id||site,r=latest(s,id),neutral={industryMultiplier:1,biomassDemand:0,serviceDemand:0};
 if(!r||!live(s,r)||!(at(s,id).population>0)||!(at(s,id).industry>0))return neutral;
 const mode=administrativeMode(s,r);
 return {industryMultiplier:r.neglectSeconds>=R.neglectThreshold?R.neglectedIndustry:mode==='protect'&&garrison(s,id)?R.protectedIndustry:mode==='administer'?R.administeredIndustry:R.unprotectedIndustry,biomassDemand:R.administrationBiomass,serviceDemand:R.administrationEnergy};
}
function snapshot(s,r){
 const t=at(s,r.siteId),q=tribute(s,r.siteId),d=terms(s,r.siteId);
 return {population:t.population,industry:t.industry,quota:q?.active?q.amount:0,arrears:q?.arrears||0,serviceArrears:d?.serviceArrears||0,neglectSeconds:r.neglectSeconds,sustainableQuota:t.industry*.006*R.feedingCycle*.35,protected:protectedNow(s,r)};
}
const short=snap=>snap.arrears>0||snap.serviceArrears>0||snap.neglectSeconds>=R.neglectThreshold||snap.quota>snap.sustainableQuota+1e-7;
function currentInspection(s,r){return r?.inspections.at(-1)||null;}
function authority(s,t,api){
 if(!t?.owned||t.ruined||!(t.health>0))return 'Keep a surviving local body under your direct command.';
 return api.authorityReason?.(s,t)||'';
}
/** Pure and non-recursive; native consent, civilian safety and autonomous exits remain native-owned. */
export function coexistenceOccupationGuard(s,action,p={},api={}){
 if(typeof action!=='string'||!action.startsWith(PREFIX))return '';
 if(!model(s))return 'The continuing occupation record is unavailable.';
 if(s.ending)return 'This life has ended.';
 if(s.event||s.lifeStory?.pending)return 'Resolve the current moment before changing this occupation.';
 const t=at(s,p.siteId);if(!visible(s,t?.id,api))return 'Obtain current local knowledge before changing this administration.';
 return authority(s,t,api);
}
function nativeSpec(s,kind,p,r){
 const id=p.siteId,d=terms(s,id),o=occupation(s,id);
 if(kind==='inspect')return {action:'dominion-terms',payload:{siteId:id,terms:{service:d?.service||'steady',extraction:d?.extraction??35,autonomy:d?.autonomy==='command'?'command':'local'}}};
 if(['protect','administer','negotiate'].includes(kind))return {action:'dominion-terms',payload:{siteId:id,terms:copy(TERMS[kind])}};
 if(kind==='reconcile'||kind==='consume')return {action:`dominion-${kind}`,payload:{siteId:id,...(kind==='consume'?{confirm:p.confirm===true}:{})}};
 if(kind==='accept')return {action:'dominion-accept',payload:{id:p.offerId}};
 if(economicKinds.has(kind))return {action:`life-hunger-policy-${kind}`,payload:{siteId:id,...(['quota','relief'].includes(kind)?{amount:p.amount}:{})}};
 if(['feed-sparing','feed-ruin','incorporate'].includes(kind))return {action:kind==='incorporate'?'life-incorporation-incorporate':'life-incorporation-feed',payload:{siteId:id,count:p.count,confirm:p.confirm===true,...(kind==='incorporate'?{mode:'forced'}:{})}};
 return null;
}
export function coexistenceOccupationActionQuote(s,action,p={},api={}){
 if(typeof action!=='string'||!action.startsWith(PREFIX))return null;
 const kind=action.slice(PREFIX.length),t=at(s,p.siteId),o=occupation(s,p.siteId),latestRecord=latest(s,p.siteId),r=o&&latestRecord&&!epoch(s,latestRecord)?null:latestRecord;
 let reason=coexistenceOccupationGuard(s,action,p,api),spec=null,native=null;
 if(!reason&&!Object.hasOwn(LABELS,kind))reason='Choose a supported occupation instruction.';
 if(!reason&&(!api.nativeQuote||!api.nativeAction))reason='The local command controls are unavailable.';
 if(!reason&&['inspect','protect','administer','reconcile','accept','consume'].includes(kind)&&api.coexistenceOccupationNativeReady!==true)reason='The administration cannot confirm completed work right now.';
 if(!reason&&!['negotiate','accept'].includes(kind)&&(!o||!s.campaign?.factions?.[o.previousOwner]||!t.population))reason='Retain control of this inhabited civic community first.';
 if(!reason&&['negotiate','accept'].includes(kind)&&(!r||o||t.owner!==r.civicId))reason='Complete reconciliation and return control to this community first.';
 if(!reason&&(!r||o&&!epoch(s,r))&&records(s).length>=R.siteLimit)reason='This life’s bounded occupation record is full.';
 if(!reason&&r&&r.bindings.length>=R.bindingLimit)reason='This administration’s bounded commitment record is full.';
 if(!reason&&kind==='inspect'&&r?.inspections.length>=R.inspectionLimit)reason='This administration already retains the maximum number of paid inspections.';
 if(!reason&&destructive.has(kind)&&p.confirm!==true)reason='Review and explicitly confirm the coercion, deaths or broken survival promise.';
 if(!reason&&['quota','feed-sparing','feed-ruin'].includes(kind)&&(!r||!currentInspection(s,r)))reason='Complete a paid local inspection before setting a feeding demand.';
 if(!reason&&kind==='feed-sparing'){
   const cap=Math.floor(t.population*R.feedingFraction);
   if(!Number.isSafeInteger(p.count)||p.count<1||p.count>cap||t.population-p.count<1||!(t.industry>0))reason='A limited feeding batch may remove at most one tenth of the current residents and must leave productive survivors.';
   const last=r.bindings.filter(b=>b.kind==='feed-sparing'&&b.status!=='interrupted').at(-1);
   if(!reason&&last&&now(s)<last.startedAt+R.feedingCycle)reason='Wait a complete feeding cycle before another limited batch. Larger consumption remains a separate reviewed choice.';
 }
 if(!reason&&kind==='feed-ruin'&&(!Number.isSafeInteger(p.count)||p.count<=Math.floor(t.population*R.feedingFraction)))reason='Review a batch larger than the limited one-tenth feeding allowance.';
 if(!reason&&kind==='accept'&&!rows(s.dominion?.offers).some(o=>o.id===p.offerId&&o.siteId===p.siteId&&o.civicId===r.civicId))reason='Choose this community’s exact current civic offer.';
 if(!reason){spec=nativeSpec(s,kind,p,r);native=spec?api.nativeQuote(s,spec.action,spec.payload):null;if(!native?.ok)reason=native?.reason||native?.message||'The responsible authority cannot authorize this exact commitment.';}
 return {ok:!reason,reason,message:reason,kind,siteId:p.siteId||null,cost:native?.cost??0,duration:native?.duration??0,nativeAction:spec?.action||null,nativePayload:spec?copy(spec.payload):null,native:native?copy(native):null};
}
export function coexistenceOccupationAction(s,action,p={},api={}){
 const q=coexistenceOccupationActionQuote(s,action,p,api);if(!q||!q.ok)return q;
 const previous=latest(s,p.siteId),before=new Set([...dominionJobs(s),...incorporationJobs(s)].map(j=>j.id));
 const result=api.nativeAction(s,q.nativeAction,q.nativePayload);if(!result?.ok)return result||no('The responsible authority rejected the command.');
 const r=previous&&(!occupation(s,p.siteId)||epoch(s,previous))?previous:enroll(s,at(s,p.siteId));
 if(jobKinds.has(q.kind)){
   const native=([...dominionJobs(s),...incorporationJobs(s)]).find(j=>!before.has(j.id)&&j.siteId===p.siteId);
   if(!native)throw new Error('An occupation commitment requires its exact paid native job.');
   const b={id:`occupation-work-${++model(s).serial}`,kind:q.kind,nativeId:native.id,startedAt:now(s),completedAt:null,status:'funded',cost:native.cost,duration:native.duration,terms:termKinds.has(q.kind)?copy(native.terms):null,count:native.count||0,amount:0};
   r.bindings.push(b);remember(s,r,`${q.kind}-funded`,b.id);
 }else{
   const b={id:`occupation-work-${++model(s).serial}`,kind:q.kind,nativeId:q.kind==='negotiate'?result.offerId:q.kind==='quota'?`${p.siteId}:${tribute(s,p.siteId).workPaid}`:p.siteId,startedAt:now(s),completedAt:q.kind==='quota'?null:now(s),status:q.kind==='quota'?'funded':'completed',cost:q.cost,duration:q.duration,terms:q.kind==='negotiate'?copy(q.nativePayload.terms):null,count:0,amount:p.amount||0};
   r.bindings.push(b);remember(s,r,`${q.kind}-funded`,b.id);
 }
 return {...result,occupationId:r.id};
}
/** Called only by Dominion's successful native completion, before it drops its job.
 * The receipt stores that work's identity and timing, never a second material ledger. */
export function coexistenceOccupationNativeCompleted(s,j){
 if(!model(s)||s.ending||j.progress+1e-7<j.duration)return;
 const r=records(s).find(r=>r.siteId===j.siteId&&r.bindings.some(b=>b.nativeId===j.id&&b.status==='funded'));
 const b=r?.bindings.find(b=>b.nativeId===j.id&&b.status==='funded');
 if(!b||!['inspect','protect','administer','reconcile','accept'].includes(b.kind)||j.startedAt!==b.startedAt||j.cost!==b.cost||j.duration!==b.duration)return;
 if(termKinds.has(b.kind)&&(!sameTerms(j.terms,b.terms)||terms(s,r.siteId)?.termsAt!==now(s)))return;
 if(b.kind==='reconcile'&&(occupation(s,r.siteId)||at(s,r.siteId)?.owner!==r.civicId))return;
 b.status='completed';b.completedAt=now(s);remember(s,r,`${b.kind}-completed`,b.id);
 if(b.kind==='inspect'){
   const observation={bindingId:b.id,at:now(s),...snapshot(s,r)};r.inspections.push(observation);
   remember(s,r,short(observation)?'inspection-shortage':'inspection-clear',b.id);
 }
}
function reconcileBindings(s,r){
 for(const b of r.bindings.filter(b=>b.status==='funded')){
   if(b.kind==='quota'){
     const q=tribute(s,r.siteId),history=rows(q?.history),index=history.findIndex((h,i)=>h.kind==='funded'&&h.time===b.startedAt&&h.amount===b.amount&&`${r.siteId}:${q.workPaid-history.slice(i+1).reduce((sum,e)=>sum+({funded:30,enforced:40,breached:60}[e.kind]||0),0)}`===b.nativeId);
     const outcome=index>=0?q.history.slice(index+1).find(h=>['terms','ended','breached','funded'].includes(h.kind)):null;
     if(outcome?.kind==='terms'&&outcome.amount===b.amount){b.status='completed';b.completedAt=outcome.time;remember(s,r,'quota-completed',b.id);}
     else if(outcome||!q?.pending||q.pending.startedAt!==b.startedAt||q.pending.amount!==b.amount){b.status='interrupted';b.completedAt=now(s);remember(s,r,'quota-interrupted',b.id);}
     continue;
   }
   const incorporation=['feed-sparing','feed-ruin','incorporate'].includes(b.kind);
   const j=(incorporation?incorporationJobs(s):dominionJobs(s)).find(j=>j.id===b.nativeId);
   if(incorporation&&j?.status==='complete'){
     b.status='completed';b.completedAt=j.endedAt;remember(s,r,`${b.kind}-completed`,b.id);
     if(j.kind==='feed'&&j.industryLost>0)remember(s,r,'productive-loss',b.id);
   }else if(b.kind==='consume'&&rows(s.lifeAccount?.receipts).some(e=>e.sourceSystem==='dominion'&&e.sourceId===b.nativeId&&e.siteId===r.siteId&&e.outcome==='destroyed')){
     const receipt=s.lifeAccount.receipts.find(e=>e.sourceSystem==='dominion'&&e.sourceId===b.nativeId&&e.siteId===r.siteId&&e.outcome==='destroyed');
     b.status='completed';b.completedAt=receipt.at;remember(s,r,'consume-completed',b.id);
   }else if(!j||['cancelled','lost'].includes(j.status)){
     b.status='interrupted';b.completedAt=now(s);remember(s,r,`${b.kind}-interrupted`,b.id);
   }
 }
}
export function coexistenceOccupationTick(s,f={},dt=0,api={}){
 const m=model(s);if(!m||s.ending||!(dt>0)||now(s)<=m.lastTickAt)return;
 const seconds=Math.min(dt,now(s)-m.lastTickAt);m.lastTickAt=now(s);
 // Old saves gain no retroactive occupation or paid inspection. New conquests
 // become administrations prospectively; an explicit command may enroll an old one.
 for(const o of rows(s.forces?.occupations))if(o.actorId==='player'&&o.establishedAt>=m.createdAt&&s.campaign?.factions?.[o.previousOwner]&&visible(s,o.siteId,api)&&at(s,o.siteId)?.population>0&&(!latest(s,o.siteId)||!epoch(s,latest(s,o.siteId)))&&records(s).length<R.siteLimit)enroll(s,at(s,o.siteId));
 for(const r of records(s)){
   reconcileBindings(s,r);
   if(!live(s,r)){if(occupation(s,r.siteId)?.establishedAt!==r.occupationAt||!at(s,r.siteId)?.owned)remember(s,r,'authority-lost');continue;}
   const duration=Math.min(seconds,Math.max(0,now(s)-r.lastReviewedAt)),rate=f.siteRates?.[r.siteId],demand=coexistenceOccupationEffects(s,r.siteId,api).biomassDemand;
   const paid=Math.max(0,Math.min(demand,Number.isFinite(rate?.coexistenceOccupationUpkeep)?rate.coexistenceOccupationUpkeep:0));
   r.upkeepPaid+=paid*duration;r.lastReviewedAt=now(s);
   const currentTerms=terms(s,r.siteId),priorTerms=r.bindings.filter(b=>termKinds.has(b.kind)&&b.status==='completed'&&b.completedAt<now(s)).at(-1)?.terms;
   const forecastService=currentTerms?.termsAt===now(s)?priorTerms?.service||'steady':currentTerms?.service||'steady';
   const promisedUpkeep=Number.isFinite(rate?.dominionUpkeepDemand)?rate.dominionUpkeepDemand:({basic:.025,steady:.05,generous:.1})[forecastService];
   const supplied=rate?.service>=.999&&rate?.maintenanceFactor>=.999&&(rate?.dominionUpkeep??rate?.dominionSupport??0)+1e-7>=promisedUpkeep&&paid+1e-7>=demand&&garrison(s,r.siteId);
   r.neglectSeconds=supplied?Math.max(0,r.neglectSeconds-duration):Math.min(R.neglectLimit,r.neglectSeconds+duration);
   // The callback records only this native completion; finish its same-tick
   // observation after the forecast's actual provision has been accounted for.
   for(const inspection of r.inspections.filter(o=>o.at===now(s))){Object.assign(inspection,snapshot(s,r));const event=r.history.find(h=>h.bindingId===inspection.bindingId&&['inspection-shortage','inspection-clear'].includes(h.kind));if(event)event.kind=short(inspection)?'inspection-shortage':'inspection-clear';}
   const mode=administrativeMode(s,r);r.stableSeconds=supplied&&mode==='administer'?Math.min(R.stableSeconds,r.stableSeconds+duration):0;
   if(mode==='protect')remember(s,r,protectedNow(s,r)?'protection-working':'protection-interrupted');
   if(r.stableSeconds>=R.stableSeconds)remember(s,r,'administration-stable');
   const q=tribute(s,r.siteId);if(q?.active&&q.amount>at(s,r.siteId).industry*.006*R.feedingCycle*.35)remember(s,r,'quota-strain');
 }
}
function actionRow(s,kind,p,api,confirmation=null,label=LABELS[kind]){
 const action=PREFIX+kind,q=coexistenceOccupationActionQuote(s,action,p,api);
 return {id:kind,action,payload:copy(p),label,ok:q?.ok===true,reason:q?.reason||'',cost:q?.cost||0,duration:q?.duration||0,confirmation};
}
function actionsFor(s,r,t,api){
 const p={siteId:t.id},actions=[],o=occupation(s,t.id);
 if(o){
   actions.push(actionRow(s,'inspect',p,api));
   if(!r?.inspections.length)return actions;
   actions.push(actionRow(s,'protect',p,api,null,'Fund generous services and protection for the clerks'));
   actions.push(actionRow(s,'administer',p,api,'Fund steady services and central administration claiming 65% of real industrial output. Independent civic consent is not created.'));
   const amount=Math.max(1,Math.min(500,Math.floor(t.industry*.006*R.feedingCycle*.15)));
   actions.push(actionRow(s,'quota',{...p,amount},api,`Pay 30 biomass for a ${amount}-biomass quota each feeding cycle. Collection takes funds from the civic treasury and promises the residents survival.`));
   const q=tribute(s,t.id);
   if(q){
     if(q.arrears>0){actions.push(actionRow(s,'relief',{...p,amount:q.arrears},api));actions.push(actionRow(s,'enforce',{...p,confirm:true},api,'Pay 40 biomass to seize actual arrears. Enforcement removes 3% of industry, raises resistance and worsens relations; it cannot collect money that is not there.'));}
     if(q.active||q.pending)actions.push(actionRow(s,'end-quota',p,api));
     if(q.active||q.protectionUntil>now(s))actions.push(actionRow(s,'breach-quota',{...p,confirm:true},api,'Pay 60 biomass to break this actual survival promise. Resistance rises by 20 and relations fall by 25. Other rights still apply.'));
   }
   const capacity=hungerIncorporationFeedQuote(s,t),limited=Math.min(capacity.maximum,Math.floor(t.population*R.feedingFraction)),large=Math.min(capacity.maximum,Math.max(limited+1,Math.floor(t.population*.5)));
   for(const [kind,count]of [['feed-sparing',limited],['feed-ruin',large]]){
     const quote=hungerIncorporationFeedQuote(s,t,count);
     actions.push(actionRow(s,kind,{...p,count,confirm:true},api,`Irreversibly kill ${count} residents by feeding on them. Pay ${quote.cost} biomass; completed processing yields ${quote.yield} fictional food units and permanently removes ${quote.industryLost.toFixed(2)} industry. Another feeding batch requires another decision.`,`${LABELS[kind]} (${count} residents)`));
   }
   const count=Math.min(10,t.population);
   actions.push(actionRow(s,'incorporate',{...p,count,confirm:true},api,`Pay 100 biomass to hold ${count} actual residents in compulsory living support. They remain in the existing census, require continuing upkeep and have not consented to labor.`));
   actions.push(actionRow(s,'consume',{...p,confirm:true},api,`Pay 80 biomass to process up to 1,200 finite ground stock. Completion destroys all ${t.population} remaining residents and all local industry; resident deaths supply no bonus biomass.`));
   actions.push(actionRow(s,'reconcile',p,api,'Pay 160 biomass, including 100 compensation, to return civic authority. Negotiated access and production terms must then be agreed separately.'));
 }else if(r&&t.owner===r.civicId){
   actions.push(actionRow(s,'negotiate',p,api));
   const offer=rows(s.dominion?.offers).find(o=>o.siteId===t.id&&o.civicId===r.civicId&&o.status==='offered');
   if(offer)actions.push(actionRow(s,'accept',{...p,offerId:offer.id},api,`Accept this exact civic offer: ${offer.terms.extraction}% extraction, ${offer.terms.service} services, ${offer.terms.autonomy} administration. Pay the 30 biomass work fee plus ${offer.compensation} compensation; independent consent and supplied completion remain required.`));
 }
 return actions;
}
function sceneIds(s,r){
 if(!r)return ['registers','concealed'];
 const result=['registers'],has=k=>!!latestCompleted(r,[k]),seen=r.inspections.at(-1);
 if(!seen)result.push('concealed');else result.push(short(seen)?'shortage':'sound');
 if(live(s,r)){
   const mode=administrativeMode(s,r);
   if(mode==='protect')result.push(protectedNow(s,r)?'collaborators':'protectionLost');
   if(r.stableSeconds>=R.stableSeconds)result.push('stable');
   if(seen&&tribute(s,r.siteId)?.active&&tribute(s,r.siteId).amount>at(s,r.siteId).industry*.006*R.feedingCycle*.35)result.push('pressure');
 }
 if(has('feed-sparing'))result.push('sparing');if(has('feed-ruin'))result.push('ruin');if(has('incorporate'))result.push('incorporation');
 if(has('reconcile'))result.push('reconcile');if(has('accept'))result.push('negotiated');if(has('consume'))result.push('consumed');
 return result;
}
const historyText=h=>h.kind==='opened'?'The occupation’s prospective administration record begins.':h.kind==='inspection-shortage'?'Paid inspection revealed an actual shortfall.':h.kind==='inspection-clear'?'Paid inspection found no current shortfall.':h.kind==='productive-loss'?'The people consumed can no longer operate their share of the district’s industry.':h.kind==='protection-working'?'The paid services and supplied garrison were operating.':h.kind==='protection-interrupted'?'The protection undertaking lost its actual provision or garrison.':h.kind==='administration-stable'?'Central administration sustained 90 supplied seconds.':h.kind==='quota-strain'?'The current quota exceeded the district’s sustainable production.':h.kind==='authority-lost'?'This occupation no longer controls the district.':`${LABELS[h.kind.replace(/-(funded|completed|interrupted)$/,'')]||'The commitment'}: ${h.kind.split('-').at(-1)}.`;
export function coexistenceOccupationView(s,api={}){
 if(!model(s))return {visible:false,sites:[],history:[]};
 const ids=[...new Set([...records(s).map(r=>r.siteId),...rows(s.forces?.occupations).filter(o=>o.actorId==='player'&&s.campaign?.factions?.[o.previousOwner]&&visible(s,o.siteId,api)).map(o=>o.siteId)])];
 const sites=ids.map(id=>{
   const t=at(s,id),r=latest(s,id),current=visible(s,id,api),base={id:r?.id||`occupation:${id}`,siteId:id,siteName:t?.name||'Recorded community',current};
   if(!current)return {...base,description:'Issued commitments remain recorded. Restore direct local knowledge before relying on present conditions.',summary:'Current conditions have not been received.',narrative:[],metrics:[],actions:[],jobs:[],history:rows(r?.history).filter(h=>h.kind.endsWith('-funded')).map(h=>({...copy(h),text:historyText(h)}))};
   const relevant=r&&(!occupation(s,id)||epoch(s,r))?r:null,scenes=sceneIds(s,relevant),inspection=relevant?.inspections.at(-1),effects=coexistenceOccupationEffects(s,id,api),history=rows(relevant?.history).filter(h=>inspection||h.kind!=='quota-strain').map(h=>({...copy(h),text:historyText(h)}));
   const metrics=[{label:'Administration upkeep',value:`${effects.biomassDemand} biomass/s and ${effects.serviceDemand} service energy`},{label:'Current authority',value:occupation(s,id)?'Occupation; no independent consent':t?.owner===relevant?.civicId?'Independent civic authority':'No current occupation'}];
   if(inspection){
     metrics.push({label:'Last paid inspection',value:`${inspection.at.toFixed(0)}s`},{label:'Residents at inspection',value:inspection.population},{label:'Industry at inspection',value:inspection.industry.toFixed(2)},{label:'Quota arrears at inspection',value:inspection.arrears.toFixed(2)},{label:'Local output multiplier',value:effects.industryMultiplier.toFixed(2)});
     const paid=tribute(s,id)?.paid||0;metrics.push({label:'Tribute received',value:paid.toFixed(2)});
   }
   return {...base,description:SCENES[scenes[0]].text,summary:SCENES[scenes.at(-1)].text,narrative:scenes.map(id=>({id,...copy(SCENES[id])})),metrics,actions:actionsFor(s,relevant,t,api),jobs:rows(relevant?.bindings).filter(b=>b.status==='funded').map(b=>{const j=b.kind==='quota'?tribute(s,id)?.pending:[...dominionJobs(s),...incorporationJobs(s)].find(j=>j.id===b.nativeId);return {id:b.id,name:LABELS[b.kind],status:j?'funded':'awaiting reconciliation',reason:j?.reason||j?.blockedReason||'',progress:j?.progress||0,duration:b.duration};}),history};
 });
 return {visible:sites.length>0,sites,history:sites.filter(t=>t.current).flatMap(t=>t.history.map(h=>({...h,siteId:t.siteId,siteName:t.siteName}))).sort((a,b)=>a.at-b.at)};
}

/** Native ledgers are restored first. An absent old model is neutral and never
 * creates historical occupations, population, income, inspections or consent. */
export function restoreCoexistenceOccupation(raw,s){
 if(raw===undefined)return createCoexistenceOccupation(s);
 const fail=()=>{throw new Error('Invalid continuing occupation record.');};
 const shape=(v,keys)=>{const names=keys.split(' ');if(!v||Object.getPrototypeOf(v)!==Object.prototype||Object.keys(v).length!==names.length||names.some(k=>!Object.hasOwn(v,k)))fail();};
 const number=(n,max=1e12)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>max)fail();};
 const time=(n,min=0)=>{number(n,now(s));if(n<min)fail();};
 const list=(a,max)=>{if(!Array.isArray(a)||a.length>max)fail();};
 const validTerms=t=>{shape(t,'service extraction autonomy');if(!['basic','steady','generous'].includes(t.service)||![0,15,35,65].includes(t.extraction)||!['command','local','independent'].includes(t.autonomy))fail();};
 shape(raw,'version serial createdAt lastTickAt sites');if(raw.version!==1||!Number.isSafeInteger(raw.serial)||raw.serial<0||raw.serial>1000000)fail();
 time(raw.createdAt);time(raw.lastTickAt,raw.createdAt);list(raw.sites,R.siteLimit);
 const ids=new Set(),epochs=new Set(),nativeIds=new Set();let maximum=0;
 const id=(value,prefix)=>{if(typeof value!=='string'||!new RegExp(`^${prefix}[1-9][0-9]*$`).test(value)||ids.has(value))fail();ids.add(value);const n=Number(value.slice(prefix.length));if(n>raw.serial)fail();maximum=Math.max(maximum,n);};
 for(const r of raw.sites){
   shape(r,'id siteId civicId occupationAt openedAt lastReviewedAt neglectSeconds stableSeconds upkeepPaid bindings inspections history');id(r.id,'occupation-');
   if(!at(s,r.siteId)||!s.campaign?.factions?.[r.civicId])fail();time(r.occupationAt);time(r.openedAt,Math.max(raw.createdAt,r.occupationAt));time(r.lastReviewedAt,r.openedAt);
   const key=`${r.siteId}:${r.occupationAt}`;if(epochs.has(key))fail();epochs.add(key);
   number(r.neglectSeconds,Math.min(R.neglectLimit,now(s)-r.openedAt));number(r.stableSeconds,Math.min(R.stableSeconds,now(s)-r.openedAt));number(r.upkeepPaid,(r.lastReviewedAt-r.openedAt)*R.administrationBiomass+1e-6);
   list(r.bindings,R.bindingLimit);list(r.inspections,R.inspectionLimit);list(r.history,R.historyLimit);
   let previous=r.openedAt;
   for(const b of r.bindings){
     shape(b,'id kind nativeId startedAt completedAt status cost duration terms count amount');id(b.id,'occupation-work-');
     if(!Object.hasOwn(LABELS,b.kind)||!['funded','completed','interrupted'].includes(b.status)||typeof b.nativeId!=='string'||!b.nativeId.length||b.nativeId.length>180)fail();
     time(b.startedAt,previous);previous=b.startedAt;number(b.cost);number(b.duration,10000);number(b.count,1e10);number(b.amount,1e9);if(!Number.isSafeInteger(b.count))fail();
     if(b.status==='funded'){if(b.completedAt!==null)fail();}else time(b.completedAt,b.startedAt);
     if(termKinds.has(b.kind)||b.kind==='negotiate')validTerms(b.terms);else if(b.terms!==null)fail();
     if(['protect','administer','negotiate'].includes(b.kind)&&!sameTerms(b.terms,TERMS[b.kind]))fail();
     if(jobKinds.has(b.kind)){
       if(nativeIds.has(b.nativeId))fail();nativeIds.add(b.nativeId);
       const incorporative=['feed-sparing','feed-ruin','incorporate'].includes(b.kind),j=(incorporative?incorporationJobs(s):dominionJobs(s)).find(j=>j.id===b.nativeId);
       if(j){
         if(j.siteId!==r.siteId||j.startedAt!==b.startedAt||j.cost!==b.cost||j.duration!==b.duration||b.count!==(j.count||0)||b.amount!==0)fail();
         if(incorporative&&j.kind!==(b.kind==='incorporate'?'incorporate':'feed')||!incorporative&&j.kind!==(termKinds.has(b.kind)?'terms':b.kind))fail();
         if(termKinds.has(b.kind)&&!sameTerms(j.terms,b.terms))fail();
         if(b.status==='completed'&&(!incorporative||j.status!=='complete'||j.endedAt!==b.completedAt))fail();
         if(b.status==='interrupted'&&incorporative&&!['cancelled','lost'].includes(j.status))fail();
       }else{
         if(incorporative)fail();
         if(!/^dominion-[1-9][0-9]*$/.test(b.nativeId)||+b.nativeId.slice(9)>(s.dominion?.serial||0))fail();
         if(b.status==='completed'){
           if(b.completedAt+1e-7<b.startedAt+b.duration)fail();
           if(termKinds.has(b.kind)&&(terms(s,r.siteId)?.termsAt??-1)<b.completedAt)fail();
           if(b.kind==='reconcile'&&terms(s,r.siteId)?.previousOwner!==r.civicId)fail();
           if(b.kind==='consume'&&!rows(s.lifeAccount?.receipts).some(e=>e.sourceSystem==='dominion'&&e.sourceId===b.nativeId&&e.siteId===r.siteId&&e.outcome==='destroyed'&&e.at===b.completedAt))fail();
         }
       }
       if(['inspect','protect','administer'].includes(b.kind)&&(b.cost!==30||b.duration!==45||b.count!==0||b.amount!==0))fail();
       if(b.kind==='reconcile'&&(b.cost!==160||b.duration!==120||b.count!==0))fail();
       if(b.kind==='consume'&&(b.cost!==80||b.duration!==180||b.count!==0))fail();if(b.kind==='accept'&&(b.cost<30||b.duration<45||b.count!==0||b.amount!==0||(terms(s,r.siteId)?.compensated||0)+1e-7<b.cost-30&&b.status==='completed'))fail();
     }else{
       if(b.count!==0||b.kind!=='quota'&&(b.status!=='completed'||b.completedAt!==b.startedAt))fail();
       if(economicKinds.has(b.kind)){
         const q=tribute(s,r.siteId);if(!q||q.createdAt>b.startedAt||q.civicId!==r.civicId)fail();if(b.kind==='quota'){const prefix=`${r.siteId}:`,paid=Number(b.nativeId.slice(prefix.length));if(!b.nativeId.startsWith(prefix)||!Number.isSafeInteger(paid)||paid<30||paid>q.workPaid)fail();}else if(b.nativeId!==r.siteId)fail();if(b.kind==='quota'&&b.status==='completed'&&b.completedAt<b.startedAt+45)fail();
         const cost=({quota:30,enforce:40,'breach-quota':60})[b.kind]||0;if(b.cost!==cost||b.duration!==(b.kind==='quota'?45:0)||!['quota','relief'].includes(b.kind)&&b.amount!==0||b.kind==='quota'&&(!Number.isSafeInteger(b.amount)||b.amount<1||b.amount>500)||b.kind==='relief'&&(b.amount<=0||q.forgiven+1e-7<b.amount))fail();
       }else if(b.kind==='negotiate'&&(!/^civic-offer-[1-9][0-9]*$/.test(b.nativeId)||+b.nativeId.slice(12)>(s.dominion?.serial||0)||b.cost!==0||b.amount!==0))fail();
     }
   }
   const inspected=new Set();let inspectedAt=r.openedAt;
   for(const observation of r.inspections){
     shape(observation,'bindingId at population industry quota arrears serviceArrears neglectSeconds sustainableQuota protected');
     const b=r.bindings.find(b=>b.id===observation.bindingId&&b.kind==='inspect'&&b.status==='completed');
     if(!b||b.completedAt!==observation.at||inspected.has(b.id)||typeof observation.protected!=='boolean')fail();inspected.add(b.id);time(observation.at,inspectedAt);inspectedAt=observation.at;
     number(observation.population,1e10);if(!Number.isSafeInteger(observation.population))fail();number(observation.industry);number(observation.quota,500);number(observation.arrears,1e9);number(observation.serviceArrears,120);number(observation.neglectSeconds,120);number(observation.sustainableQuota);
     if(Math.abs(observation.sustainableQuota-observation.industry*.006*R.feedingCycle*.35)>1e-6)fail();if(observation.protected&&!r.bindings.some(b=>b.kind==='protect'&&b.status==='completed'&&b.completedAt<=observation.at))fail();if(observation.quota>0&&(!tribute(s,r.siteId)||tribute(s,r.siteId).createdAt>observation.at))fail();
   }
   if(r.bindings.filter(b=>b.kind==='inspect'&&b.status==='completed').length!==r.inspections.length)fail();if(r.stableSeconds>0&&!r.bindings.some(b=>b.kind==='administer'&&b.status==='completed'&&b.completedAt<=r.lastReviewedAt))fail();
   const historyKeys=new Set();let historyAt=r.openedAt;
   for(const h of r.history){
     shape(h,'kind at bindingId');if(!histories.has(h.kind))fail();time(h.at,historyAt);historyAt=h.at;
     const key=`${h.kind}:${h.bindingId}`;if(historyKeys.has(key))fail();historyKeys.add(key);
     if(h.bindingId!==null){const b=r.bindings.find(b=>b.id===h.bindingId);if(!b)fail();if(h.kind.endsWith('-funded')&&(h.at!==b.startedAt||h.kind!==`${b.kind}-funded`))fail();if(h.kind.endsWith('-completed')&&(b.status!=='completed'||h.at<b.completedAt||h.kind!==`${b.kind}-completed`))fail();if(h.kind.endsWith('-interrupted')&&(b.status!=='interrupted'||h.at<b.startedAt||h.kind!==`${b.kind}-interrupted`))fail();if(['inspection-clear','inspection-shortage'].includes(h.kind)){const o=r.inspections.find(o=>o.bindingId===b.id);if(!o||o.at!==h.at||short(o)!==(h.kind==='inspection-shortage'))fail();}if(h.kind==='productive-loss'&&!['feed-sparing','feed-ruin'].includes(b.kind))fail();}
     else if(h.kind==='opened'&&h.at!==r.openedAt||h.kind.endsWith('-funded')||h.kind.endsWith('-completed')||['inspection-clear','inspection-shortage','productive-loss'].includes(h.kind))fail();
   }
   if(!r.history.some(h=>h.kind==='opened'&&h.bindingId===null))fail();
 }
 if(maximum!==raw.serial)fail();
 return copy(raw);
}
