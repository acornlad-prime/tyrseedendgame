import {daughterAt,territorialAccess} from './governance.js';
import {civicPowersBoundaryReason} from './civic-powers-access.js';
import {livingConflictLinkReason} from './living-conflict-links.js';
import {marineRouteEffects} from './hunger-marine.js';
import {hungerPathsTreasuryFloor} from './hunger-paths.js';
import {institutionResidentProjectQuote,INSTITUTION_PROJECTS,institutionOperatingSupply} from './institutions.js';
import {LIVING_PLANET_TERMS} from './living-planet-content.js';
import {CONTESTED_FREIGHT_RULES as R,CONTESTED_FREIGHT_RATES as RATES,CONTESTED_FREIGHT_PASSAGES as PASSAGES,CONTESTED_FREIGHT_PRODUCTS as PRODUCTS,CONTESTED_FREIGHT_STANDARDS as STANDARDS,CONTESTED_FREIGHT_ALTERNATIVES as ALTERNATIVES,CONTESTED_FREIGHT_SCENES as SCENES} from './contested-freight-content.js';
const PREFIX='contested-freight-',EPS=1e-8;
const rows=x=>Array.isArray(x)?x:[];
const at=(s,id)=>rows(s.sites).find(t=>t.id===(id?.id||id));
const amount=x=>Number.isFinite(x)?Math.max(0,x):0;
const time=s=>amount(s.elapsed);
const model=s=>s.contestedFreight;
const current=(s,id,api)=>!!at(s,id)?.discovered&&api.nativeTargetVisible?.(s,id)===true;
const floor=t=>Math.max(R.localFloor,amount(t?.reserve));
const store=(s,id)=>s.livingPlanet?.settlements?.[id];
const account=(s,id)=>rows(model(s)?.agreements).find(a=>a.id===id);
const market=(s,id)=>rows(model(s)?.markets).find(a=>a.id===id);
const product=m=>PRODUCTS.find(d=>d.id===m?.product);
const standard=m=>STANDARDS.find(d=>d.id===m?.standard);
function outputAvailable(s,t,api){const output=api.industryAt?.(s,t),rate=output?.civicId===t?.owner?amount(output.civic):0;return Math.max(0,rate-sum(rows(model(s)?.agreements).filter(a=>a.kind==='provisions'&&a.siteId===t?.id&&!['ended','defaulted'].includes(a.status)),'rate'));}
function suggestedRate(s,t,kind,api){return kind==='recovery'?.5:RATES.filter(r=>r<=Math.min(.5,outputAvailable(s,t,api))+EPS).at(-1)||RATES[0];}
const live=a=>a.status!=='ended';
const sum=(xs,key)=>xs.reduce((n,x)=>n+amount(key?x[key]:x),0);
const no=reason=>({ok:false,reason,message:reason});
const yes=(message='',rest={})=>({ok:true,reason:'',message,...rest});
function civicFloor(s,id){return Math.max(R.civicFloor,...rows(s.sites).filter(t=>t.owner===id).map(t=>amount(hungerPathsTreasuryFloor(s,t))));}
function bankReport(s,t){const bank=s.campaign?.factions?.[t?.owner],balance=amount(bank?.biomass),reserve=bank?civicFloor(s,t.owner):0;return {balance,reserve,spendable:Math.max(0,balance-reserve)};}
function suggestedGrant(s,t){const b=bankReport(s,t);return Math.min(500,Math.max(25,Math.ceil((b.reserve+300-b.balance)/25)*25));}
function fundingWarning(s,t){const b=bankReport(s,t);return ` The civic treasury holds ${b.balance.toFixed(1)} kg; ${b.reserve} kg is protected for emergencies.${b.spendable<=EPS?' It has no spendable funds. A local treasury grant or another funded supplier is needed before this contract can operate.':''}`;}
function ownReason(s,t,api){
 if(!t?.owned||t.ruined||!(t.health>0)||t.owner==='sibling'||daughterAt(s,t))return 'Use a surviving body under your current command.';
 if(typeof api.authorityReason!=='function')return 'Local authority cannot currently be verified.';
 return api.authorityReason(s,t)||'';
}
function civicReason(s,t,passage,api){
 const why=ownReason(s,t,api);if(why)return why;
 if(!(t.population>0)||!s.campaign?.factions?.[t.owner]||!store(s,t.id))return 'A surviving community with a provision store must receive this delivery.';
 const occupation=rows(s.forces?.occupations).some(o=>o.siteId===t.id);
 if(passage==='inspected'&&(occupation||t.administration==='rule'||!territorialAccess(s,t)||s.campaign.factions[t.owner].relation<20))return 'Open inspection needs current independent civic access. Occupation is not consent.';
 if(passage==='levy'&&!territorialAccess(s,t)&&!['rule','tribute'].includes(t.administration))return 'Paid passage still needs an access agreement or established tribute authority.';
 const boundary=civicPowersBoundaryReason(s,{siteId:t.id,actorId:t.owner,purpose:'trade'});if(boundary)return boundary;
 const c=store(s,t.id);if(c.civicId!==null&&c.civicId!==t.owner)return 'The existing store retains another civic owner; a contract cannot seize it.';
 return '';
}
function edgeReason(s,a,b,api){
 if(!a||!b||!rows(a.neighbors).includes(b.id)||!rows(b.neighbors).includes(a.id))return 'The path must follow existing two-way connections.';
 const why=ownReason(s,a,api)||ownReason(s,b,api)||livingConflictLinkReason(s,a.id,b.id);if(why)return why;
 if(marineRouteEffects(s,a,b).blocked)return 'The ocean passage is unavailable.';
 for(const t of [a,b]){const restriction=api.contestedStrategyAccessReason?.(s,{actorId:'player',siteId:t.id,purpose:'trade'});if(restriction)return restriction;}
 return '';
}
function findPath(s,from,to,api,viaId=null){
 if(typeof api.route!=='function')return null;
 const first=api.route(s,from,viaId||to),second=viaId?api.route(s,viaId,to):null;
 const path=viaId&&first&&second?[...first,...second.slice(1)]:!viaId?first:null;
 if(!Array.isArray(path)||path.length<2||path.length>12||path[0]!==from||path.at(-1)!==to||new Set(path).size!==path.length)return null;
 return path.some((id,i)=>i&&edgeReason(s,at(s,path[i-1]),at(s,id),api))?null:[...path];
}
function agreementReason(s,a,api){
 const source=at(s,a.siteId),target=at(s,a.targetId);
 if((source?.owner||null)!==a.sourceOwner||(target?.owner||null)!==a.targetOwner)return 'The original source or destination authority changed. This agreement is held.';
 if(a.passage==='closed')return 'Commercial passage is closed for this agreement.';
 let why=ownReason(s,source,api)||ownReason(s,target,api);if(why)return why;
 if(a.kind==='provisions')why=civicReason(s,source,a.passage,api)||civicReason(s,target,a.passage,api);
 else if(source.population>0||source.owner&&s.campaign?.factions?.[source.owner])why='Recovery can move only your own stock from a source without a living civic claim.';
 if(why)return why;
 for(let i=1;i<a.path.length;i++){why=edgeReason(s,at(s,a.path[i-1]),at(s,a.path[i]),api);if(why)return why;}
 return '';
}
function marketReason(s,m,api){
 const t=at(s,m.siteId);if(t?.owner!==m.civicId)return 'The original industrial customer no longer holds this place.';
 return civicReason(s,t,m.standard==='compatible'?'inspected':'levy',api)||civicPowersBoundaryReason(s,{siteId:t.id,actorId:m.civicId,purpose:'service'});
}
function alternative(s,m){
 const exact=rows(s.institutions?.projects).find(p=>p.id===m.alternativeId);if(exact)return exact;
 // A response-funded replacement is already a real institutional asset. Bind
 // its exact native result read-only; never mint a parallel plant or output.
 const demand=rows(model(s)?.markets).filter(x=>x.siteId===m.siteId&&x.civicId===m.civicId&&live(x)).reduce((n,x)=>n+(product(x)?.energy||0),0);
 for(const c of rows(s.planetaryResponseNetwork?.commitments).filter(c=>c.kind==='alternative'&&c.actorId===m.civicId&&c.sourceId===m.siteId)){
  const n=rows(s.humanAgendas?.plans).find(n=>n.id===c.nativeId&&n.kind==='alternative'&&n.actorId===c.actorId&&n.sourceId===c.sourceId&&n.cost===c.cost&&n.startedAt===c.startedAt&&['committed','completed'].includes(n.status));
  const p=n&&rows(s.institutions?.projects).find(p=>p.id===n.resultId);
  if(p&&p.actorId===m.civicId&&p.siteId===m.siteId&&p.kind===ALTERNATIVES[m.civicId]&&!p.joint&&p.startedAt>=m.startedAt&&p.startedAt>=n.startedAt&&p.paid?.institution>0&&institutionOperatingSupply(s,p)+EPS>=demand)return p;
 }
 return null;
}
function independent(s,m){const p=alternative(s,m),d=INSTITUTION_PROJECTS.find(d=>d.id===p?.kind);return !!(p&&d&&p.actorId===m.civicId&&p.siteId===m.siteId&&p.status==='active'&&p.progress>=d.duration&&p.upkeepPaid>0&&p.arrears===0&&p.uptime>0);}
function log(s,record,kind,text,api){const m=model(s);m.history.push({id:`contested-freight-event-${++m.serial}`,siteId:record.siteId,at:time(s),kind,text});m.history=m.history.slice(-R.history);if(current(s,record.siteId,api))api.note?.(s,text,['default','held'].includes(kind)?'warning':'story');}
export const createContestedFreight=(s={})=>({version:R.version,createdAt:time(s),lastTickAt:time(s),serial:0,priority:'need',agreements:[],markets:[],grants:[],history:[]});
function base(s,p,api){const a=account(s,p.id),m=market(s,p.id),t=at(s,p.siteId||a?.siteId||m?.siteId);let why=!model(s)?'The dispatch account is unavailable.':s.ending?'This life has ended; its deliveries remain recorded.':s.event||s.lifeStory?.pending||s.livingEarthStory?.pending?'Resolve the current direct decision first.':(s.campaign?.act||1)<3?'Continental agreements have not opened yet.':!current(s,t?.id,api)?'Obtain a current local report before changing this commitment.':ownReason(s,t,api);if(!why&&(api.contestedFreightConnected!==true||api.contestedFreightEffectsConnected!==true))why='Transport and service accounts are not currently available.';if(!why&&p.siteId&&(a||m)&&(a||m).siteId!==p.siteId)why='This account belongs to another source.';return {a,m,t,why};}
export function contestedFreightActionQuote(s,action,p={},api={}){
 if(typeof action!=='string'||!action.startsWith(PREFIX))return null;
 const kind=action.slice(PREFIX.length),{a,m,t,why}=base(s,p,api);let reason=why,cost=0,duration=0,confirmation=null,extra={};
 if(!reason){
  if(kind==='grant'){
   const bank=s.campaign?.factions?.[t.owner],value=p.amount??suggestedGrant(s,t);
   if(!bank||!(t.population>0))reason='Only the surviving local civic community can receive this treasury grant.';
   else if(!Number.isFinite(value)||value<=0||value>1000)reason='Choose a positive local treasury grant of at most 1,000 kg.';
   else if(model(s).grants.length>=R.grantLimit)reason='No more treasury grants can be recorded in this life.';
   cost=Number.isFinite(value)?value:0;extra={grantAmount:value,payer:t.name,reserve:floor(t),description:`Transfer ${value} kg from this body to the local community’s shared treasury. Its council keeps control and may also fund its other commitments. This does not erase missed deliveries or buy consent.${fundingWarning(s,t)}`};
  }else if(kind==='agree'){
   const target=at(s,p.targetId),cargo=p.kind||'provisions',passage=p.passage||'inspected',rate=p.rate??suggestedRate(s,t,cargo,api),buffer=p.buffer??60;
   if(!['provisions','recovery'].includes(cargo)||!['inspected','levy'].includes(passage)||!RATES.includes(rate)||![30,60,120].includes(buffer))reason='Choose one of the stated cargo, passage, rate and buffer terms.';
   else if(rows(model(s).agreements).length>=R.limit)reason='Dispatch cannot take on another delivery account.';
   else if(!target||target.id===t.id||!current(s,target.id,api))reason='Choose a different currently reported receiving place.';
   else if(rows(model(s).agreements).some(a=>live(a)&&a.siteId===t.id&&a.targetId===target.id&&a.kind===cargo))reason='This source already has a live agreement with that customer.';
   else if(cargo==='provisions')reason=civicReason(s,t,passage,api)||civicReason(s,target,passage,api)||(!(typeof api.industryAt==='function')?'The source workshop has not reported its available output.':'');
   else if(t.population>0||t.owner&&s.campaign?.factions?.[t.owner]||api.home?.(s)?.id===t.id)reason='Recover only your own existing material from an empty outlying body with no civic claim.';
   if(!reason&&cargo==='recovery'&&passage==='levy'&&!s.campaign?.factions?.[target?.owner])reason='No civic authority is collecting tolls at that destination. Use inspected recovery between empty bodies.';
   if(!reason)reason=api.contestedPoliticsCorridorReason?.(s,t.id,target.id,'trade')||'';
   const path=!reason?findPath(s,t.id,target.id,api,p.viaId):null;if(!reason&&!path)reason='Restore a supplied route to this destination first.';
   const availableOutput=cargo==='provisions'?outputAvailable(s,t,api):0;
   cost=R.setup;extra={path,terms:{kind:cargo,passage,rate,buffer},capacity:`${rate} kg/s promised${cargo==='provisions'?`; ${availableOutput.toFixed(3)} kg/s unpromised source output`:''}`,reserve:floor(t),description:cargo==='recovery'?'Move remaining stock from this outlying body. Dispatch stops at its protected reserve.':`Keep ${R.sourceBuffer} kg in the source community’s store. The receiving community keeps up to ${buffer} kg against shortages.${rate>availableOutput+EPS?' This promise exceeds current unpromised output; keep the source store funded or it can default.':''}${fundingWarning(s,t)}`};
  }else if(kind==='priority'){
   if(!['need','reliability'].includes(p.policy)||p.policy===model(s).priority)reason='Choose a changed standing shortage priority.';
  }else if(['corridor','reroute','resume','end'].includes(kind)&&a){
   if(a.status==='ended')reason='This delivery agreement has already ended.';
   else if(kind==='corridor'){if(!PASSAGES.some(x=>x.id===p.passage)||p.passage===a.passage)reason='Choose changed passage terms.';else if(p.passage!=='closed')reason=agreementReason(s,{...a,passage:p.passage},api);if(p.passage==='closed'){confirmation='Closing this commercial route stops deliveries and may cause a recorded default.';}}
   else if(kind==='reroute'){const path=findPath(s,a.siteId,a.targetId,api,p.viaId);if(!path)reason='There is no currently permitted physical route through that place.';else if(JSON.stringify(path)===JSON.stringify(a.path))reason='That is already this agreement’s physical path.';extra.path=path;cost=R.reroute;}
   else if(kind==='resume'){if(a.status!=='defaulted')reason='Only a defaulted delivery needs paid reopening.';else reason=agreementReason(s,a,api);cost=R.resume;}
   else {confirmation='End this delivery promise. Earlier delivered material and recorded shortages remain; no stock is refunded.';}
  }else if(kind==='market'){
   const d=PRODUCTS.find(x=>x.id===p.product),standardDef=STANDARDS.find(x=>x.id===p.standard);
   if(!d||!standardDef)reason='Choose a known industrial service and a compatibility standard.';
   else if(model(s).markets.length>=R.limit||model(s).markets.some(m=>live(m)&&m.siteId===t.id))reason='There is already a workshop under contract here, or no more customer accounts can be opened.';
   else if(!(t.industry>0))reason='Industrial customers must still be working here.';
   else reason=civicReason(s,t,p.standard==='compatible'?'inspected':'levy',api)||api.contestedPoliticsCorridorReason?.(s,t.id,t.id,'trade')||'';
   cost=standardDef?.cost||0;duration=standardDef?.duration||0;extra={upkeep:d?.upkeep||0,payer:'This body',reserve:floor(t),description:d?`${d.description} Customers pay ${d.fee} kg/s while the service runs. ${standardDef?.description||''}${fundingWarning(s,t)}`:''};
   if(p.standard==='dependent')confirmation='Alien-dependent work replaces part of the existing industrial shift. If service fails, that dependent share is idle until a paid conversion or maintained independent substitute.';
  }else if(['convert','alternative','market-end'].includes(kind)&&m){
   if(m.status==='ended')reason='This industrial contract has already ended.';
   else if(kind==='convert'){if(m.standard!=='dependent'||m.conversion)reason='This workshop is compatible already or has conversion work under way.';cost=36;duration=45;}
   else if(kind==='alternative'){
    if(m.alternativeId&&['building','active','suspended'].includes(alternative(s,m)?.status))reason='The council is already building or maintaining this replacement.';
    else if(typeof api.institutionResidentProject!=='function')reason='The council cannot currently arrange independent construction.';
    else{const q=institutionResidentProjectQuote(s,m.civicId,ALTERNATIVES[m.civicId],m.siteId,api);reason=q.reason;extra={nativeProject:ALTERNATIVES[m.civicId],civicCost:q.institutionCost};duration=q.duration;}
   }else if(m.standard==='dependent'&&m.serviceSeconds>0&&!independent(s,m))reason='Convert the dependent line or finish and maintain its independent replacement before withdrawing service.';
   else confirmation='End this paid industrial service. Its customer payments and extra industrial output stop; existing construction costs remain spent.';
  }else reason='Choose an existing delivery or workshop and a supported instruction.';
 }
 if(!reason&&t.biomass+EPS<cost+floor(t))reason=`Keep ${floor(t)} kg in the source body after paying ${cost} kg.`;
 return {action,payload:kind==='grant'?{...structuredClone(p),amount:extra.grantAmount}:kind==='agree'&&extra.terms?{...structuredClone(p),...extra.terms}:structuredClone(p),label:kind,ok:!reason,reason:reason||'',message:reason||'',cost,duration,confirmation,...extra};
}
export function contestedFreightAction(s,action,p={},api={}){
 const q=contestedFreightActionQuote(s,action,p,api);if(!q)return null;if(!q.ok)return q;if(q.confirmation&&p.confirm!==true)return no(q.confirmation);
 const kind=action.slice(PREFIX.length),{a,m,t}=base(s,p,api),state=model(s);
 if(kind==='alternative'){
  const before=new Set(rows(s.institutions?.projects).map(p=>p.id));const result=api.institutionResidentProject(s,m.civicId,q.nativeProject,m.siteId);
  if(!result?.ok)return result||no('The council did not accept this construction.');
  const receipt=rows(s.institutions?.projects).find(p=>!before.has(p.id)&&p.siteId===m.siteId&&p.actorId===m.civicId&&p.kind===q.nativeProject);
  if(!receipt)throw new Error('Independent freight workshop requires its exact native project receipt.');
  m.alternativeId=receipt.id;log(s,m,'alternative',SCENES.alternative,api);return yes('The customer’s council has paid for its replacement plant.',{id:m.id,projectId:receipt.id});
 }
 if(q.cost){t.biomass-=q.cost;s.stats.spent+=q.cost;}
 let record=a||m||{siteId:t.id};
 if(kind==='grant'){const bank=s.campaign.factions[t.owner];record={id:`contested-freight-grant-${++state.serial}`,siteId:t.id,civicId:t.owner,at:time(s),amount:q.cost,sourceBefore:t.biomass+q.cost,sourceAfter:t.biomass,bankBefore:bank.biomass,bankAfter:bank.biomass+q.cost};bank.biomass+=q.cost;bank.earned=amount(bank.earned)+q.cost;state.grants.push(record);
 }else if(kind==='agree'){
  record={id:`contested-freight-agreement-${++state.serial}`,siteId:t.id,targetId:p.targetId,sourceOwner:t.owner||null,targetOwner:at(s,p.targetId).owner||null,...q.terms,path:q.path,status:'active',startedAt:time(s),endedAt:null,setupPaid:q.cost,extraPaid:0,reroutes:0,reopenings:0,delivered:0,funded:0,tollPaid:0,shortageSeconds:0,missed:0,defaults:0,lastDeliveryAt:null,reason:'',archived:{delivered:0,funded:0,tollPaid:0},receipts:[]};state.agreements.push(record);
 }else if(kind==='priority')state.priority=p.policy;
 else if(kind==='corridor'){a.passage=p.passage;a.status=p.passage==='closed'?'held':a.status;a.reason=p.passage==='closed'?'Commercial passage is closed for this agreement.':'';}
 else if(kind==='reroute'){a.path=q.path;a.extraPaid+=q.cost;a.reroutes++;}
 else if(kind==='resume'){a.status='active';a.shortageSeconds=0;a.reason='';a.extraPaid+=q.cost;a.reopenings++;}
 else if(kind==='end'){a.status='ended';a.endedAt=time(s);a.reason='The delivery promise ended with notice.';}
 else if(kind==='market'){
  record={id:`contested-freight-market-${++state.serial}`,siteId:t.id,civicId:t.owner,product:p.product,standard:p.standard,status:'building',startedAt:time(s),endedAt:null,setupPaid:q.cost,buildDuration:q.duration,progress:0,paidUpkeep:0,customerPaid:0,serviceSeconds:0,dependentSeconds:0,heldSeconds:0,funded:false,lastServedAt:null,reason:'',conversion:null,alternativeId:null};state.markets.push(record);
 }else if(kind==='convert'){m.conversion={startedAt:time(s),cost:q.cost,duration:q.duration,progress:0,completedAt:null};}
 else if(kind==='market-end'){m.status='ended';m.endedAt=time(s);m.funded=false;m.reason='The customer contract ended with notice.';}
 log(s,record,kind,kind==='agree'?(record.kind==='recovery'?SCENES.recovery:SCENES.first):kind==='market'?SCENES[p.standard]:kind==='grant'?`${t.name}: ${q.cost} kg has left this body for the community treasury. The council retains control; earlier missed deliveries remain on the account.`:kind==='priority'?(p.policy==='need'?'Dispatch now serves the deeper measured shortage first.':'Dispatch now serves the oldest delivery promise first.'):`${t.name}: ${kind==='convert'?'paid conversion to human-compatible tools has begun':kind==='reroute'?'the delivery follows its newly paid physical path':kind==='resume'?'dispatch has reopened the defaulted promise':kind==='end'||kind==='market-end'?'the contract has ended with notice':'commercial passage terms have changed'}.`,api);
 return yes('The commitment is recorded.',{id:record.id});
}
const expense=r=>sum(['fuel','arkSupply','healing','settlementUpkeep','dominionUpkeep','lifeWorldUpkeep','experienceWorldUpkeep','campaignFrontiersUpkeep','evolutionRegionsUpkeep','coexistenceOccupationUpkeep','hungerUpkeepTotal','lifePoliticsUpkeep','civicPowersUpkeep'].map(k=>r?.[k]));
function ordered(s){const list=rows(model(s)?.agreements).filter(a=>!['ended','defaulted'].includes(a.status));return list.sort((a,b)=>model(s).priority==='need'?(amount(store(s,b.targetId)?.lastCycle?.shortage)-amount(store(s,a.targetId)?.lastCycle?.shortage)||a.startedAt-b.startedAt||Number(a.id.split('-').at(-1))-Number(b.id.split('-').at(-1))):a.startedAt-b.startedAt||Number(a.id.split('-').at(-1))-Number(b.id.split('-').at(-1)));}
/** Pure forecast except for reserving the caller's shared edge-capacity map.
 * The returned source reservation is subtracted by the native ordinary-export
 * allocator. Neither output promises nor forecast rows create material. */
export function contestedFreightForecast(s,budgets,capacity,siteRates,dt=.25,api={}){
 const result={at:time(s),dt,moves:[],biomassReserved:{}};
 if(!model(s)||s.ending||!Number.isFinite(dt)||dt<=0||api.contestedFreightConnected!==true)return result;
 const sourceUsed=new Map(),outputUsed=new Map(),targetUsed=new Map(),bankUsed=new Map(),localUsed=new Map();
 for(const a of ordered(s)){
  const source=at(s,a.siteId),target=at(s,a.targetId);let reason=agreementReason(s,a,api),wanted=0,delivered=0,funded=0,toll=0;
  const sourceRate=siteRates[a.siteId],targetRate=siteRates[a.targetId],recovery=a.kind==='recovery';
  const availableTarget=Math.max(0,(recovery?floor(target)+a.buffer:a.buffer)-(recovery?amount(target?.biomass):amount(store(s,a.targetId)?.provisionStock))-(targetUsed.get(`${a.kind}:${a.targetId}`)||0));
  wanted=Math.min(a.rate*dt,availableTarget);
  if(!reason&&a.path.some(id=>(siteRates[id]?.maintenanceFactor||0)<.75))reason='Maintained transport is not available along the whole path.';
  const edges=a.path.slice(1).map((id,i)=>[a.path[i],id].sort().join(':'));
  if(!reason&&wanted>EPS){
   for(const edge of edges)if(!budgets.has(edge)){const [x,y]=edge.split(':').map(id=>at(s,id));budgets.set(edge,Math.max(0,amount(capacity(x,y))));}
   const fraction=a.passage==='inspected'?R.inspectionCapacity:1;
   const routeCapacity=Math.min(...edges.map(edge=>amount(budgets.get(edge))))*dt*fraction;
   const localAvailable=Math.max(0,source.biomass-floor(source)-expense(sourceRate)*dt-(localUsed.get(source.id)||0));
   let stockAvailable,outputAvailable=0;
   if(recovery)stockAvailable=localAvailable;
   else{
    stockAvailable=Math.max(0,store(s,source.id).provisionStock-R.sourceBuffer-(sourceUsed.get(source.id)||0));
    const native=api.industryAt?.(s,source),nativeRate=native?.civicId===a.sourceOwner?amount(native.civic):0;
    const bank=s.campaign.factions[a.sourceOwner];
    outputAvailable=Math.max(0,Math.min(nativeRate*dt-(outputUsed.get(source.id)||0),bank.biomass-civicFloor(s,a.sourceOwner)-(bankUsed.get(a.sourceOwner)||0)));
   }
   const tollCapacity=a.passage==='levy'?localAvailable/(R.toll+(recovery?1:0)):Infinity;
   delivered=Math.max(0,Math.min(wanted,routeCapacity,stockAvailable+outputAvailable,tollCapacity));
   funded=recovery?0:Math.max(0,delivered-stockAvailable);toll=a.passage==='levy'?delivered*R.toll:0;
   if(delivered>EPS){
    for(const edge of edges)budgets.set(edge,Math.max(0,budgets.get(edge)-delivered/dt/fraction));
    sourceUsed.set(source.id,(sourceUsed.get(source.id)||0)+delivered-funded);outputUsed.set(source.id,(outputUsed.get(source.id)||0)+funded);
    bankUsed.set(a.sourceOwner,(bankUsed.get(a.sourceOwner)||0)+funded);targetUsed.set(`${a.kind}:${target.id}`,(targetUsed.get(`${a.kind}:${target.id}`)||0)+delivered);
    localUsed.set(source.id,(localUsed.get(source.id)||0)+(recovery?delivered:0)+toll);
    result.biomassReserved[source.id]=(localUsed.get(source.id)||0)/dt;
   }
   if(delivered+EPS<wanted)reason=routeCapacity+EPS<wanted?'The shared connection cannot carry the full promised rate.':stockAvailable+outputAvailable+EPS<wanted?'The source has too little stock or available industrial output.':'The source body cannot pay passage while keeping its protected reserve.';
  }
  result.moves.push({id:a.id,fromId:a.siteId,toId:a.targetId,kind:a.kind,path:[...a.path],amount:delivered,funded,toll,wanted,reason});
 }
 return result;
}
function addReceipt(a,atTime,amountMoved,funded,toll){
 const last=a.receipts.at(-1);if(last&&Math.floor(last.at/10)===Math.floor(atTime/10)){last.at=atTime;last.amount+=amountMoved;last.funded+=funded;last.toll+=toll;}
 else a.receipts.push({at:atTime,amount:amountMoved,funded,toll});
 while(a.receipts.length>24){const r=a.receipts.shift();a.archived.delivered+=r.amount;a.archived.funded+=r.funded;a.archived.tollPaid+=r.toll;}
}
function settleFreight(s,f,dt,api){
 const forecast=f.contestedFreight;
 if(!forecast||forecast.at+dt<time(s)-EPS||forecast.at>time(s)+EPS||forecast.dt+EPS<dt||!Array.isArray(forecast.moves))return;
 const seen=new Set();
 for(const row of forecast.moves){
  const a=account(s,row.id);if(!a||seen.has(a.id)||['ended','defaulted'].includes(a.status)||row.fromId!==a.siteId||row.toId!==a.targetId||row.kind!==a.kind||JSON.stringify(row.path)!==JSON.stringify(a.path))continue;seen.add(a.id);
  if(!['amount','funded','toll','wanted'].every(k=>Number.isFinite(row[k])&&row[k]>=0)||row.funded>row.amount+EPS||row.amount>a.rate*dt+EPS)continue;
  const source=at(s,a.siteId),target=at(s,a.targetId),reason=agreementReason(s,a,api);let moved=0,funded=0,toll=0;
  const oldStatus=a.status;
  if(!reason&&row.amount>EPS){
   const recovery=a.kind==='recovery',from=store(s,a.siteId),to=store(s,a.targetId),bank=s.campaign?.factions?.[a.sourceOwner],receiver=s.campaign?.factions?.[a.targetOwner];
   const localAvailable=Math.max(0,source.biomass-floor(source));
   const sourceAvailable=recovery?localAvailable:Math.max(0,from.provisionStock-R.sourceBuffer)+Math.min(row.funded,Math.max(0,bank.biomass-civicFloor(s,a.sourceOwner)));
   const targetAvailable=Math.max(0,(recovery?floor(target)+a.buffer:a.buffer)-(recovery?target.biomass:to.provisionStock));
   const tollRate=a.passage==='levy'?R.toll:0;
   if(!tollRate||receiver)moved=Math.min(row.amount,sourceAvailable,targetAvailable,tollRate?localAvailable/(tollRate+(recovery?1:0)):Infinity);
   if(moved>EPS){
    toll=moved*tollRate;
    if(recovery){source.biomass-=moved;target.biomass+=moved;}
    else{
     funded=Math.max(0,moved-Math.max(0,from.provisionStock-R.sourceBuffer));bank.biomass-=funded;
     from.civicId=a.sourceOwner;from.provisionFunded+=funded;from.provisionStock+=funded-moved;from.exported+=moved;
     to.civicId=a.targetOwner;to.provisionStock+=moved;to.imported+=moved;
    }
    if(toll){source.biomass-=toll;receiver.biomass+=toll;}
    a.delivered+=moved;a.funded+=funded;a.tollPaid+=toll;a.lastDeliveryAt=time(s);addReceipt(a,time(s),moved,funded,toll);
   }
  }
  const missed=Math.max(0,row.wanted-moved);a.missed+=missed;
  if(missed>EPS){a.shortageSeconds=Math.min(R.defaultSeconds,a.shortageSeconds+dt);a.status='held';a.reason=reason||row.reason||'Source funds or room in the receiving store changed after dispatch.';}
  else{a.shortageSeconds=0;a.status='active';a.reason=row.wanted<=EPS?'The receiving buffer is full; no load is required.':'';}
  if(a.shortageSeconds+EPS>=R.defaultSeconds){a.status='defaulted';a.defaults++;a.reason='The promise has missed ninety supplied seconds. Repair the cause and pay to reopen dispatch.';log(s,a,'default',SCENES.defaulted,api);}
  else if(oldStatus!==a.status&&a.status==='held')log(s,a,'held',SCENES.held,api);
 }
}
export function contestedFreightServiceDemand(s,site){const id=site?.id||site;return sum(rows(model(s)?.markets).filter(m=>m.siteId===id&&live(m)).map(m=>product(m)?.energy));}
export function contestedFreightEffects(s,site,api={}){
 const t=at(s,site);let industryMultiplier=1;
 for(const m of rows(model(s)?.markets).filter(m=>m.siteId===t?.id&&live(m))){
  if(t.owner!==m.civicId||!(t.population>0)||!(t.industry>0))continue;
  const d=product(m),st=standard(m),paid=m.funded&&m.status==='active'&&m.lastServedAt!==null&&time(s)-m.lastServedAt<=.250001&&!marketReason(s,m,api);
  if(paid)industryMultiplier+=(m.standard==='compatible'?d.compatibleGain:d.dependentGain)-st.displacement;
  else if(m.standard==='dependent'&&m.serviceSeconds>0&&!independent(s,m))industryMultiplier-=st.displacement;
 }
 return {industryMultiplier:Math.max(.5,industryMultiplier)};
}
export function contestedFreightTick(s,f={},dt=0,api={}){
 const state=model(s);if(!state||s.ending||s.event||!Number.isFinite(dt)||dt<=0||time(s)<=state.lastTickAt+EPS)return;
 const span=Math.min(dt,time(s)-state.lastTickAt);state.lastTickAt=time(s);
 settleFreight(s,f,span,api);
 for(const m of state.markets.filter(live)){
  const t=at(s,m.siteId),d=product(m),bank=s.campaign?.factions?.[m.civicId];let why=marketReason(s,m,api);
  const supplied=(f.siteRates?.[t?.id]?.maintenanceFactor||0)>=.999&&(f.siteRates?.[t?.id]?.service||0)>=.999;
  m.funded=false;
  if(!why&&!supplied)why='The workshop lacks the power and service it needs.';
  if(!why&&t.biomass-floor(t)+EPS<d.upkeep*span)why='The source body cannot pay workshop upkeep while keeping its protected reserve.';
  if(!why){t.biomass-=d.upkeep*span;s.stats.spent+=d.upkeep*span;m.paidUpkeep+=d.upkeep*span;}
  if(m.status==='building'){
   if(!why)m.progress=Math.min(m.buildDuration,m.progress+span);
   m.reason=why;
   if(m.progress+EPS>=m.buildDuration){m.progress=m.buildDuration;m.status='active';log(s,m,'built',`${t.name}: the ${d.name.toLowerCase()} is built. Customers pay when the service is running.`,api);}
   continue;
  }
  if(m.conversion&&!m.conversion.completedAt&&!why){m.conversion.progress=Math.min(m.conversion.duration,m.conversion.progress+span);if(m.conversion.progress+EPS>=m.conversion.duration){m.conversion.progress=m.conversion.duration;m.conversion.completedAt=time(s);m.standard='compatible';log(s,m,'converted',`${t.name}: paid conversion restored human-compatible tools and ended the stranded-work risk.`,api);}}
  const fee=d.fee*span;
  if(!why&&bank.biomass-civicFloor(s,m.civicId)+EPS<fee)why='The customer cannot pay without spending its emergency reserve.';
  if(!why){
   bank.biomass-=fee;bank.spent=amount(bank.spent)+fee;t.biomass+=fee;m.customerPaid+=fee;m.serviceSeconds+=span;m.lastServedAt=time(s);m.funded=true;m.status='active';m.heldSeconds=0;
   if(m.standard==='dependent')m.dependentSeconds+=span;
  }else{m.status='held';m.heldSeconds+=span;}
  m.reason=why;
 }
}
// Decision summaries are current-report projections only. They neither earmark
// a council's treasury nor make a promise about its future independent spending.
function actionRow(s,kind,p,label,api){
 const q=contestedFreightActionQuote(s,`${PREFIX}${kind}`,p,api),row={...q,label};
 const {t,a,m}=base(s,p,api);if(!t||!current(s,t.id,api))return row;
 const bank=bankReport(s,t),kg=value=>`${Number(value.toFixed(4))} kg`,funds={label:'Civic funds now',value:`${kg(bank.spendable)} above emergency reserve (shared)`};
 if(q.cost>0)row.payer=t.name;
 if(kind==='grant'&&Number.isFinite(q.grantAmount)){
  const after=Math.max(0,bank.balance+q.grantAmount-bank.reserve);
  row.commitment={summary:'The local council owns this grant and can spend it on its other priorities.',facts:[{label:'Recipient',value:`Community treasury at ${t.name}`},{label:'Spendable after grant',value:`${kg(after)} above emergency reserve (shared)`}],warning:after<=EPS?'This grant still leaves no spendable civic funds. It will not restart customer payments by itself.':'',details:'This is an unrestricted transfer, not a delivery budget. Earlier defaults remain recorded, and the grant buys no inspection rights or consent.'};
 }else if(kind==='market'){
  const d=PRODUCTS.find(x=>x.id===p.product);if(!d)return row;
  const available=Math.max(0,t.biomass-floor(t)-q.cost),buildingUpkeep=d.upkeep*q.duration;
  row.upkeepPayer='Your body';
  row.commitment={facts:[{label:'Customer pays your body',value:`${d.fee} kg per second of service`},funds],requirement:p.standard==='compatible'?'Independent civic inspection rights, continuing power and body upkeep. Paying a toll does not grant inspection rights.':'Existing civic access or tribute authority, continuing power and body upkeep.',warning:bank.spendable<=EPS?'The customer has no spendable funds. Paying for construction will not fund its service payments.':available+EPS<buildingUpkeep?`Only ${kg(available)} remains above your body’s reserve after setup; construction alone needs ${kg(buildingUpkeep)} more upkeep.`:'',details:'Your body pays upkeep during construction and service. Customer fees begin only when the workshop operates. The shared civic balance also funds the council’s other commitments; it is not a guaranteed service duration.'};
 }else if(kind==='agree'||kind==='resume'||kind==='reroute'||kind==='corridor'&&p.passage!=='closed'){
  const cargo=q.terms?.kind||a?.kind,passage=q.terms?.passage||p.passage||a?.passage;
  if(!cargo)return row;
  const stock=Math.max(0,amount(store(s,t.id)?.provisionStock)-R.sourceBuffer);
  row.commitment={facts:[{label:cargo==='provisions'?'Cargo funding':'Cargo owner',value:cargo==='provisions'?'Source civic treasury: 1 kg per new kg supplied':'Your source body’s existing stock'},...(cargo==='provisions'?[funds]:[]),...(passage==='levy'?[{label:'Ongoing toll · your body',value:`${R.toll} kg per kg delivered`}]:[])],requirement:passage==='inspected'&&cargo==='provisions'?'Independent civic inspection rights at both ends and a maintained route.':passage==='levy'?'Existing civic access or tribute authority and a maintained route.':'A maintained route and the source body’s protected reserve.',warning:cargo==='provisions'&&bank.spendable<=EPS?`No civic funds for new cargo. ${kg(stock)} of existing source stock is available above its delivery buffer.`:'',details:passage==='inspected'?`Inspection leaves ${R.inspectionCapacity*100}% of reserved transport capacity for cargo. The source community keeps ${R.sourceBuffer} kg in its store; only received goods count as delivery.`:'The toll comes from your body; it does not fund the source community’s cargo or grant independent inspection rights.'};
 }else if(kind==='convert'&&m){
  const reason=civicReason(s,t,'inspected',api);
  row.commitment={requirement:'Compatible service needs independent civic inspection rights after conversion. Paying a toll does not grant them.',warning:reason?`Conversion will not resolve this service blocker: ${reason}`:'',details:'Existing workshop upkeep and customer fees continue under their ordinary conditions. Conversion does not refund earlier spending or erase stranded-work history.'};
 }
 return row;
}
export function contestedFreightView(s,api={}){
 const state=model(s),visible=!!state&&(s.campaign?.act||1)>=3;
 if(!visible)return {visible:false,sites:[],history:[]};
 const sites=rows(s.sites).filter(t=>t.discovered&&(t.act||1)<=s.campaign.act&&t.act!==5&&(t.owned||state.agreements.some(a=>[a.siteId,a.targetId].includes(t.id))||state.markets.some(m=>m.siteId===t.id))).map(t=>{
  if(!current(s,t.id,api))return {id:t.id,siteId:t.id,siteName:t.name,current:false,summary:'A current freight report is unavailable.',description:'Delivery accounts and industrial customer conditions are not visible through an old report.',metrics:[],jobs:[],actions:[]};
  const agreements=state.agreements.filter(a=>a.siteId===t.id),markets=state.markets.filter(m=>m.siteId===t.id),incoming=state.agreements.filter(a=>a.targetId===t.id&&live(a));
  const actions=[],jobs=[],impacts=[];
  const bank=bankReport(s,t);
  if(t.population>0&&s.campaign?.factions?.[t.owner]&&bank.spendable<30){actions.push(actionRow(s,'grant',{siteId:t.id,amount:suggestedGrant(s,t)},'Fund the community treasury',api));actions.push(actionRow(s,'grant',{siteId:t.id,amount:1000},'Make a larger community grant',api));}
  if(t.population>0&&s.campaign?.factions?.[t.owner]&&bank.spendable<=EPS)impacts.push({label:'The customer cannot currently pay',description:`The shared civic treasury holds ${bank.balance.toFixed(1)} kg against a ${bank.reserve} kg emergency reserve. Workshop construction alone will not fund customer payments or outgoing provisions. A treasury grant uses this body’s surplus; the council still decides how to spend it.`,urgent:true});
  for(const a of [...agreements,...incoming].filter(a=>['held','defaulted'].includes(a.status))){
   if(!current(s,a.siteId,api)||!current(s,a.targetId,api))continue;const target=at(s,a.targetId);
   impacts.push({label:`${target.name} is waiting`,description:`The ${a.status==='defaulted'?'defaulted':'held'} delivery from ${at(s,a.siteId).name} has left ${a.missed.toFixed(2)} kg undelivered. ${a.kind==='provisions'?`The receiving community has ${amount(store(s,target.id)?.provisionStock).toFixed(2)} kg in its provision store.`:`Its body has ${amount(target.biomass).toFixed(2)} kg remaining.`} ${a.reason}`,urgent:true,tab:'map',section:'territory-contested-freight',siteId:target.id});
   for(const plan of rows(s.contestedStrategy?.operations).filter(p=>p.receiptId===a.id&&['staging','approach','objective','hold','recovery','withdrawing'].includes(p.status)&&current(s,p.sourceId,api)&&current(s,p.targetId,api)))impacts.push({label:`${plan.objective==='relief'?'Relief':'Escort'} forces still need these deliveries`,description:`The plan protecting ${at(s,plan.targetId).name} needs received supplies to finish. ${Math.max(0,(plan.receiptGoal||0)-(a.delivered-(plan.receiptBaseline||0))).toFixed(2)} kg of its delivery objective remains. A blocked promise can keep the assigned forces committed.`,urgent:true,tab:'operations',section:'operations-contested-strategy',siteId:plan.sourceId});
  }
  for(const a of agreements.filter(live)){
   if(a.status==='defaulted')actions.push(actionRow(s,'resume',{siteId:t.id,id:a.id},'Reopen dispatch',api));
   const path=findPath(s,a.siteId,a.targetId,api);if(path&&JSON.stringify(path)!==JSON.stringify(a.path))actions.push(actionRow(s,'reroute',{siteId:t.id,id:a.id},'Pay for an open route',api));
   for(const via of rows(s.sites).filter(v=>v.id!==t.id&&v.id!==a.targetId&&current(s,v.id,api))){const candidate=findPath(s,a.siteId,a.targetId,api,via.id);if(candidate&&JSON.stringify(candidate)!==JSON.stringify(a.path)){actions.push(actionRow(s,'reroute',{siteId:t.id,id:a.id,viaId:via.id},`Reroute through ${via.name}`,api));break;}}
   actions.push(actionRow(s,'corridor',{siteId:t.id,id:a.id,passage:a.passage==='closed'?'inspected':'closed'},a.passage==='closed'?'Reopen inspected passage':'Close commercial passage',api));
   if(a.kind==='provisions'&&a.passage!=='closed')actions.push(actionRow(s,'corridor',{siteId:t.id,id:a.id,passage:a.passage==='inspected'?'levy':'inspected'},a.passage==='inspected'?'Negotiate paid passage':'Restore open inspection',api));
   actions.push(actionRow(s,'end',{siteId:t.id,id:a.id},'End delivery with notice',api));
   jobs.push({id:a.id,name:`Delivery to ${at(s,a.targetId)?.name||'the receiving place'}`,status:a.status,reason:a.reason,progress:a.delivered,duration:null});
  }
  for(const m of markets.filter(live)){
   if(m.standard==='dependent'&&!m.conversion)actions.push(actionRow(s,'convert',{siteId:t.id,id:m.id},'Pay for compatible tools',api));
   if(!m.alternativeId||!['building','active','suspended'].includes(alternative(s,m)?.status))actions.push(actionRow(s,'alternative',{siteId:t.id,id:m.id},'Let the customer fund a substitute',api));
   actions.push(actionRow(s,'market-end',{siteId:t.id,id:m.id},'End the workshop contract',api));
   jobs.push({id:m.id,name:product(m).name,status:m.status,reason:m.reason,progress:m.progress,duration:m.buildDuration});
   if(m.conversion&&!m.conversion.completedAt)jobs.push({id:`${m.id}-conversion`,name:'Conversion to compatible tools',status:m.reason?'held':'building',reason:m.reason,progress:m.conversion.progress,duration:m.conversion.duration});
  }
  if(t.owned){
   const candidates=rows(s.sites).filter(x=>x.id!==t.id&&x.owned&&current(s,x.id,api)&&rows(t.neighbors).includes(x.id));
   for(const target of candidates.slice(0,4)){
    const kind=t.population>0?'provisions':'recovery',passage=t.administration==='rule'||t.administration==='tribute'?'levy':'inspected';
    actions.push(actionRow(s,'agree',{siteId:t.id,targetId:target.id,kind,passage,rate:suggestedRate(s,t,kind,api),buffer:60},`Promise ${kind==='recovery'?'recovery stock':'provisions'} to ${target.name}`,api));
   }
   if(t.population>0&&t.industry>0&&!markets.some(live))for(const d of PRODUCTS)for(const st of STANDARDS)actions.push(actionRow(s,'market',{siteId:t.id,product:d.id,standard:st.id},`${d.name}: ${st.name.toLowerCase()}`,api));
   actions.push(actionRow(s,'priority',{siteId:t.id,policy:state.priority==='need'?'reliability':'need'},state.priority==='need'?'Keep older delivery promises first':'Serve deeper shortages first',api));
  }
  const troubled=agreements.find(a=>a.status==='defaulted')||agreements.find(a=>a.status==='held'),dependent=markets.find(m=>m.standard==='dependent'&&live(m));
  const description=troubled?SCENES[troubled.status==='defaulted'?'defaulted':'held']:dependent?SCENES.dependent:markets.some(live)?SCENES.compatible:agreements.some(live)?SCENES.working:SCENES.first;
  return {id:t.id,siteId:t.id,siteName:t.name,current:true,summary:`${agreements.filter(live).length} outgoing promises · ${incoming.length} incoming · ${markets.filter(live).length} workshops`,description,
   metrics:[{label:'Civic treasury available above its reserve',value:bank.spendable},{label:'Local treasury grants',value:sum(state.grants.filter(g=>g.siteId===t.id),'amount')},{label:'Existing civic provision buffer',value:amount(store(s,t.id)?.provisionStock)},{label:'Actually delivered from here',value:sum(agreements,'delivered')},{label:'Actual customer payments',value:sum(markets,'customerPaid')},{label:'Local industrial output',value:`${Math.round(contestedFreightEffects(s,t,api).industryMultiplier*100)}%`},{label:'Standing shortage priority',value:state.priority==='need'?'Deeper measured shortage':'Older promise'}],jobs,actions,
   agreements:agreements.map(a=>({id:a.id,name:`${at(s,a.targetId)?.name||'Receiving place'}: ${a.kind==='recovery'?'recovery stock':'provisions'}`,status:a.status,description:`${a.rate} kg/s toward a ${a.buffer} kg buffer. ${PASSAGES.find(p=>p.id===a.passage).description} ${a.reason}`,delivered:a.delivered,shortage:a.missed,defaults:a.defaults,path:a.path.map(id=>at(s,id)?.name||'Unreported connection').join(' → ')})),
   markets:markets.map(m=>({id:m.id,name:product(m).name,status:m.status,description:`${standard(m).description} Upkeep ${product(m).upkeep} kg/s from this body; ${product(m).fee} kg/s from the customer while service is running. ${m.reason}`,serviceSeconds:m.serviceSeconds,customerPaid:m.customerPaid,displacedWork:standard(m).displacement*t.industry,alternative:alternative(s,m)?.status||(m.alternativeId?'Construction report unavailable':'Not funded')})),
   impacts:[...impacts,{label:'One shared connection',description:'Evacuations and protected reserves come first. Promised loads take the next transport slots, ahead of ordinary exports to your main body.'},{label:'Community stores',description:'Cargo comes from the civic store or its workshops’ paid output. Receiving communities keep control of their provisions.'},...(dependent?[{label:'Dependent work',description:'A service failure idles the displaced share of existing industry until compatible conversion or a maintained independent substitute.'}]:[])]};
 });
 return {visible:true,sites,history:state.history.filter(h=>current(s,h.siteId,api)).map(h=>({...h}))};
}
export function restoreContestedFreight(raw,s={}){
 if(raw===undefined)return createContestedFreight(s);
 const fail=()=>{throw new Error('Contested freight memory is malformed.');};
 const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
 const num=(x,max=1e12)=>{if(!Number.isFinite(x)||x<0||x>max+EPS)fail();};
 const integer=(x,max=1e9)=>{num(x,max);if(!Number.isSafeInteger(x))fail();};
 const equal=(x,y)=>{if(Math.abs(x-y)>EPS*Math.max(1,Math.abs(x),Math.abs(y)))fail();};
 const string=(x,max=1500)=>{if(typeof x!=='string'||x.length>max)fail();};
 const known=id=>id===null||!!s.campaign?.factions?.[id];
 const timestamp=x=>num(x,time(s));
 const ids=new Set();
 const id=(value,type)=>{const serial=Number(value?.match(new RegExp(`^contested-freight-${type}-([1-9]\\d*)$`))?.[1]);if(!serial||serial>raw.serial||ids.has(value))fail();ids.add(value);return serial;};
 if(raw?.version===1){shape(raw,Object.keys(createContestedFreight(s)).filter(k=>k!=='grants'));raw={...structuredClone(raw),version:R.version,grants:[]};}
 shape(raw,Object.keys(createContestedFreight(s)));if(raw.version!==R.version||!['need','reliability'].includes(raw.priority))fail();
 integer(raw.serial);timestamp(raw.createdAt);timestamp(raw.lastTickAt);if(raw.lastTickAt<raw.createdAt)fail();
 if(!Array.isArray(raw.agreements)||raw.agreements.length>R.limit||!Array.isArray(raw.markets)||raw.markets.length>R.limit||!Array.isArray(raw.grants)||raw.grants.length>R.grantLimit||!Array.isArray(raw.history)||raw.history.length>R.history)fail();
 let spent=0;const nativeExports=new Map(),nativeImports=new Map(),nativeFunded=new Map(),activePairs=new Set(),activeMarkets=new Set(),customerSpending=new Map();
 const granted=new Map();
 for(const g of raw.grants){shape(g,['id','siteId','civicId','at','amount','sourceBefore','sourceAfter','bankBefore','bankAfter']);id(g.id,'grant');if(!at(s,g.siteId)||!known(g.civicId)||!g.civicId)fail();timestamp(g.at);if(g.at<raw.createdAt||g.at>raw.lastTickAt)fail();num(g.amount,1000);if(g.amount<=0)fail();for(const k of ['sourceBefore','sourceAfter','bankBefore','bankAfter'])num(g[k]);equal(g.sourceBefore-g.sourceAfter,g.amount);equal(g.bankAfter-g.bankBefore,g.amount);if(g.sourceAfter<R.localFloor-EPS)fail();spent+=g.amount;granted.set(g.civicId,(granted.get(g.civicId)||0)+g.amount);}
 for(const [civicId,value]of granted)num(value,amount(s.campaign.factions[civicId]?.earned));
 for(const a of raw.agreements){
  shape(a,['id','siteId','targetId','sourceOwner','targetOwner','kind','passage','rate','buffer','path','status','startedAt','endedAt','setupPaid','extraPaid','reroutes','reopenings','delivered','funded','tollPaid','shortageSeconds','missed','defaults','lastDeliveryAt','reason','archived','receipts']);id(a.id,'agreement');
  if(!at(s,a.siteId)||!at(s,a.targetId)||a.siteId===a.targetId||!known(a.sourceOwner)||!known(a.targetOwner)||!['provisions','recovery'].includes(a.kind)||!PASSAGES.some(x=>x.id===a.passage)||!RATES.includes(a.rate)||![30,60,120].includes(a.buffer)||!['active','held','defaulted','ended'].includes(a.status))fail();
  if(a.kind==='provisions'&&(!a.sourceOwner||!a.targetOwner||!store(s,a.siteId)||!store(s,a.targetId)))fail();
  if(!Array.isArray(a.path)||a.path.length<2||a.path.length>12||new Set(a.path).size!==a.path.length||a.path[0]!==a.siteId||a.path.at(-1)!==a.targetId||a.path.some((v,i)=>!at(s,v)||i&&(!rows(at(s,v).neighbors).includes(a.path[i-1])||!rows(at(s,a.path[i-1]).neighbors).includes(v))))fail();
  timestamp(a.startedAt);if(a.startedAt<raw.createdAt||a.startedAt>raw.lastTickAt)fail();
  if(a.endedAt!==null){timestamp(a.endedAt);if(a.endedAt<a.startedAt||a.status!=='ended')fail();}else if(a.status==='ended')fail();
  if(a.setupPaid!==R.setup)fail();num(a.extraPaid);equal(a.extraPaid/2,Math.round(a.extraPaid/2));integer(a.defaults);integer(a.reroutes);integer(a.reopenings,a.defaults);equal(a.extraPaid,a.reroutes*R.reroute+a.reopenings*R.resume);num(a.defaults*R.defaultSeconds,raw.lastTickAt-a.startedAt);num(a.shortageSeconds,R.defaultSeconds);num(a.delivered,(raw.lastTickAt-a.startedAt)*a.rate);num(a.funded,a.delivered);num(a.tollPaid,a.delivered*R.toll);num(a.missed,(raw.lastTickAt-a.startedAt)*a.rate);string(a.reason);
  if(a.delivered+a.missed>(raw.lastTickAt-a.startedAt)*a.rate+EPS||a.status==='defaulted'&&(a.defaults<1||a.shortageSeconds<R.defaultSeconds-EPS))fail();
  if(a.kind==='recovery'&&a.funded!==0)fail();
  if(a.lastDeliveryAt!==null){timestamp(a.lastDeliveryAt);if(a.lastDeliveryAt<a.startedAt||a.lastDeliveryAt>raw.lastTickAt||a.delivered<=0)fail();}else if(a.delivered>0)fail();
  shape(a.archived,['delivered','funded','tollPaid']);num(a.archived.delivered,a.delivered);num(a.archived.funded,a.archived.delivered);num(a.archived.tollPaid,a.archived.delivered*R.toll);
  if(!Array.isArray(a.receipts)||a.receipts.length>24)fail();let last=a.startedAt;
  for(const r of a.receipts){shape(r,['at','amount','funded','toll']);timestamp(r.at);if(r.at<last||r.at>raw.lastTickAt)fail();last=r.at;num(r.amount,a.delivered);num(r.funded,r.amount);num(r.toll,r.amount*R.toll);if(r.amount<=0)fail();}
  equal(a.delivered,a.archived.delivered+sum(a.receipts,'amount'));equal(a.funded,a.archived.funded+sum(a.receipts,'funded'));equal(a.tollPaid,a.archived.tollPaid+sum(a.receipts,'toll'));
  if(a.receipts.length&&a.receipts.at(-1).at!==a.lastDeliveryAt||a.archived.delivered>0&&a.receipts.length!==24)fail();
  if(a.kind==='provisions'){nativeExports.set(a.siteId,(nativeExports.get(a.siteId)||0)+a.delivered);nativeImports.set(a.targetId,(nativeImports.get(a.targetId)||0)+a.delivered);nativeFunded.set(a.siteId,(nativeFunded.get(a.siteId)||0)+a.funded);}
  const pair=`${a.siteId}:${a.targetId}:${a.kind}`;if(live(a)){if(activePairs.has(pair))fail();activePairs.add(pair);}spent+=a.setupPaid+a.extraPaid;
 }
 for(const [siteId,value]of nativeExports)num(value,store(s,siteId).exported);for(const [siteId,value]of nativeImports)num(value,store(s,siteId).imported);for(const [siteId,value]of nativeFunded)num(value,store(s,siteId).provisionFunded);
 for(const m of raw.markets){
  shape(m,['id','siteId','civicId','product','standard','status','startedAt','endedAt','setupPaid','buildDuration','progress','paidUpkeep','customerPaid','serviceSeconds','dependentSeconds','heldSeconds','funded','lastServedAt','reason','conversion','alternativeId']);id(m.id,'market');
  if(!at(s,m.siteId)||!known(m.civicId)||!m.civicId||!product(m)||!standard(m)||!['building','active','held','ended'].includes(m.status)||typeof m.funded!=='boolean')fail();
  timestamp(m.startedAt);if(m.startedAt<raw.createdAt||m.startedAt>raw.lastTickAt)fail();
  const original=m.conversion?'dependent':m.standard,st=STANDARDS.find(x=>x.id===original),d=product(m),life=raw.lastTickAt-m.startedAt;
  if(m.setupPaid!==st.cost||m.buildDuration!==st.duration)fail();num(m.progress,m.buildDuration);num(m.progress,life);
  if(m.status!=='building'&&m.status!=='ended'&&m.progress!==m.buildDuration||m.status==='building'&&m.progress>=m.buildDuration||m.funded&&m.status!=='active')fail();
  if(m.endedAt!==null){timestamp(m.endedAt);if(m.endedAt<m.startedAt||m.status!=='ended'||m.funded)fail();}else if(m.status==='ended')fail();
  num(m.paidUpkeep,life*d.upkeep);num(m.serviceSeconds,Math.max(0,life-m.buildDuration));num(m.dependentSeconds,m.serviceSeconds);num(m.heldSeconds,life);num(m.customerPaid,amount(s.campaign.factions[m.civicId]?.spent));equal(m.customerPaid,m.serviceSeconds*d.fee);customerSpending.set(m.civicId,(customerSpending.get(m.civicId)||0)+m.customerPaid);
  if(m.funded&&m.lastServedAt!==raw.lastTickAt)fail();
  if(m.paidUpkeep+EPS<(m.progress+m.serviceSeconds)*d.upkeep)fail();
  if(m.lastServedAt!==null){timestamp(m.lastServedAt);if(m.lastServedAt<m.startedAt+m.buildDuration||m.lastServedAt>raw.lastTickAt||m.serviceSeconds<=0)fail();}else if(m.serviceSeconds>0||m.funded)fail();
  string(m.reason);spent+=m.setupPaid+m.paidUpkeep;
  if(m.conversion!==null){const c=m.conversion;shape(c,['startedAt','cost','duration','progress','completedAt']);timestamp(c.startedAt);if(c.startedAt<m.startedAt||c.cost!==36||c.duration!==45)fail();num(c.progress,c.duration);num(c.progress,raw.lastTickAt-c.startedAt);if(c.completedAt!==null){timestamp(c.completedAt);if(c.completedAt<c.startedAt+c.duration||c.progress!==c.duration||m.standard!=='compatible')fail();}else if(m.standard!=='dependent'||c.progress>=c.duration)fail();spent+=c.cost;}
  if(m.alternativeId!==null){const p=rows(s.institutions?.projects).find(p=>p.id===m.alternativeId);if(!p||p.siteId!==m.siteId||p.actorId!==m.civicId||p.kind!==ALTERNATIVES[m.civicId]||p.startedAt<m.startedAt)fail();}
  if(live(m)){if(activeMarkets.has(m.siteId))fail();activeMarkets.add(m.siteId);}
 }
 for(const [actorId,value]of customerSpending)num(value,amount(s.campaign.factions[actorId]?.spent));
 num(spent,amount(s.stats?.spent));let lastTime=raw.createdAt,lastSerial=0;
 for(const h of raw.history){shape(h,['id','siteId','at','kind','text']);const serial=id(h.id,'event');if(serial<=lastSerial||!at(s,h.siteId)||!['grant','agree','priority','corridor','reroute','resume','end','market','convert','alternative','market-end','built','converted','default','held'].includes(h.kind))fail();timestamp(h.at);if(h.at<lastTime||h.at>raw.lastTickAt)fail();lastTime=h.at;lastSerial=serial;string(h.text);}
 if(raw.serial!==lastSerial)fail();
 return structuredClone(raw);
}
