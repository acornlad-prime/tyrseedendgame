import {planetaryEngagementPending} from './planetary-engagement.js';
import {planetaryLocalFuelMaintenance} from './planetary-local-fuel-maintenance.js';
import {HUMAN_AGENDA_ACTORS} from './human-agendas-content.js';
import {planetaryCustodyDisposition} from './planetary-custody-policy.js';
import {planetaryNeuralHarvestQuote,planetaryNeuralHarvestAction} from './planetary-neural-harvest.js';
import {earthSiteForState} from './earth-setting.js';
/** Explicit final-act coordination only. All material, anatomy, ground and
 * people remain in the native source, metabolism and war owners. */
import {PLANETARY_THEATERS, planetaryTheaterDefinition} from './planetary-theater-content.js';
import {PLANETARY_METABOLISM as M} from './planetary-metabolism-content.js';
import {PLANETARY_WAR_RULES as W} from './planetary-war-content.js';
import {planetaryTheaterNamedSites, planetaryNativeRemainderView, planetaryWorldRemainderProof, planetaryWorldSourceExhaustion} from './planetary-theaters.js';
import {planetaryMetabolismQuote, planetaryMetabolismAction, planetaryMetabolismStatus, planetaryMetabolismReserveFloor, planetaryNamedGarrison, planetaryNamedGarrisonQuote, reservePlanetaryNamedGarrison, planetaryNamedGarrisonResupplyQuote, resupplyPlanetaryNamedGarrison, planetaryNamedGarrisonReleaseQuote, releasePlanetaryNamedGarrison} from './planetary-metabolism.js';
import {planetaryWarDefeatProof, planetaryWarHarvestAccess, planetaryWarActionQuote, planetaryWarAction, planetaryWarCaptureCapacity, planetaryWarNativePursuitTargets} from './planetary-war.js';
import {livingPlanetDomainEffects} from './living-planet-domain-effects.js';
import {livingPlanetAvailableFeedstock} from './living-planet.js';

export const PLANETARY_HARVEST_REVIEW_SECONDS = 10;
// A proposal margin, not a lower custody requirement or damage exemption.
export const PLANETARY_HARVEST_GUARD_MARGIN_KG = 1250;
export const PLANETARY_CLEANUP_CAPTURE_TARGET_SECONDS = 4;
const EPS=1e-7, MAX_RECEIPTS=16, MAX_REASONS=40;
const n=x=>Number.isFinite(x)?Math.max(0,x):0, rows=x=>Array.isArray(x)?x:[], now=s=>n(s.elapsed);
const sum=xs=>xs.reduce((a,b)=>a+n(b),0), good=x=>({ok:true,reason:'',...x}), bad=reason=>({ok:false,reason,message:reason});
const pendingDecision=s=>s.event||s.lifeStory?.pending||planetaryEngagementPending(s)||s.livingEarthStory?.pending||s.earthPressureStory?.pending;
const garrisonReceipt=(startedAt,theaterId,siteId,reservationId)=>`cleanup-garrison:${startedAt}:${theaterId}:${siteId}:${reservationId}`;
const order=s=>s.planetaryInvasion?.harvestOrder, body=(s,id)=>s.planetaryMetabolism?.nodes?.[id];
const active=o=>['deploying','fighting','custody','returning'].includes(o?.status);
const harvestActive=h=>h?.enabled&&h.processedKg+EPS<h.limitKg;
const processActive=p=>p&&p.processedPeople<p.requestedPeople;
const key=t=>t?`${t.kind}:${t.id}`:'';
const sourceOf=(o,id)=>o?.sourceSiteId?{kind:'named',id:o.sourceSiteId}:o?.sourceDomainId?{kind:'native',id:o.sourceDomainId}:{kind:'theater',id};
const params=t=>t.kind==='named'?{siteId:t.id}:t.kind==='native'?{sourceDomainId:t.id}:{};
const bridge=api=>({planetaryWarHarvestAccess,...api});
const freshNode=()=>({target:null,harvest:null,processing:null,operationId:null,garrisonSiteId:null,lastReason:'',lastAction:null,lastActionAt:null});
const counts=()=>({commands:0,assaults:0,captures:0,processing:0,harvests:0,refuels:0,garrisons:0,resupplies:0,withdrawals:0,policyChanges:0});

export function createPlanetaryHarvestOrder(s={}) {
 return {version:1,enabled:false,stopping:false,startedAt:null,stoppedAt:null,nextReviewAt:now(s),lastReviewAt:null,reviewCount:0,commitment:'expand',nodes:{},counters:counts(),lastReasons:[],lastReceipts:[],lastReason:'World harvest is not authorized.'};
}
function actionKind(action){return ['planetary-invasion-harvest-start','planetary-world-harvest-start','planetary-invasion-cleanup-start'].includes(action)?'start':['planetary-invasion-harvest-stop','planetary-world-harvest-stop'].includes(action)?'stop':null;}
export function planetaryHarvestOrderQuote(s,action,p={},api={}) {return harvestOrderQuote(s,action,p,api);}
function harvestOrderQuote(s,action,p={},api={},warProof=null) {
 const kind=actionKind(action);if(!kind)return null;
 // Cancellation is deliberately independent of story, resistance and ending gates.
 if(kind==='stop')return s.planetaryInvasion?good({name:'Stop world harvest',costKg:0}):bad('No planetary world-harvest order exists.');
 if(!s.planetaryInvasion||!s.planetaryMetabolism||!s.planetaryWar)return bad('Open and supply the planetary invasion first.');
 if(s.ending)return bad('This planetary campaign has already ended.');
 if(pendingDecision(s))return bad('Resolve the current moment before authorizing world harvest.');
 if(order(s)?.enabled)return bad('World harvest is already authorized. Stop it at any time.');
 if(s.planetaryInvasion.footholdIntent?.enabled)return bad('Stop the bounded foothold intent before starting cleanup.');
 const war=warProof||planetaryWarDefeatProof(s);if(action!=='planetary-invasion-cleanup-start'&&!(war.organizedPlanetaryResistanceBroken??war.defeated))return bad(`Break organized planetary resistance first. ${war.reason}`);
 const commitment=p.commitment||'expand';if(!['expand','resupply','defend'].includes(commitment))return bad('Choose expansion, reserve supply or defended feeding.');
 if(action==='planetary-invasion-cleanup-start'){
  if(!planetaryTheaterDefinition(p.theaterId)||!body(s,p.theaterId))return bad('Choose a theater with an actual local body for regional cleanup.');
  const plan=planetaryRegionalCleanupPlan(s,p.theaterId,api),keys=p.sourceKeys??plan.sources.map(x=>x.key);
  if(!Array.isArray(keys)||!keys.length||new Set(keys).size!==keys.length||keys.some(k=>!plan.sources.some(x=>x.key===k)))return bad('Review the currently known unfinished sources before staging this regional cleanup.');
  const access=planetaryRegionalCleanupAccess(s,p.theaterId,api,keys);if(!access.ok)return access;
  const sources=plan.sources.filter(x=>keys.includes(x.key));
  return good({name:'Stage this regional cleanup',costKg:0,commitment,theaterId:p.theaterId,scope:{theaterId:p.theaterId,sourceKeys:keys.slice()},sources,quotedSetupFuelKg:sum(sources.filter(x=>x.feedingQuote?.ok).map(x=>x.feedingQuote.costKg)),reviewSeconds:PLANETARY_HARVEST_REVIEW_SECONDS,description:'Authorize only these listed local sources. Existing native steps handle paid conquest, garrison travel, capture, custody allocation, processing and finite feeding. Faster capture can reserve up to half the currently free guards and a larger carried custody-fuel pack, paid from local fuel upfront. Unused carried fuel returns with the native duty; maintenance and work fuel are burned. The four-second work target is before coordination, not a guaranteed finish. Unaffordable larger forces fall back to the minimum batch. Unknown contacts, protected identities and source-preservation policies remain your decisions. Each later step is freshly validated and paid; staged costs are not an escrow or a completion promise.'});
 }
 return good({name:'Authorize world harvest',costKg:0,commitment,reviewSeconds:PLANETARY_HARVEST_REVIEW_SECONDS,description:'Authorize paid clearance of observed local stragglers, territorial cleanup, finite ecological harvesting, capture and powered processing of eligible residents. Capture may reserve up to half the currently free guards and a larger carried custody-fuel pack, debited from local fuel upfront. Unused carried fuel returns with the native duty; maintenance and work fuel are burned. Its four-second work target is before coordination, not a guaranteed finish; unaffordable larger forces use the minimum batch. Existing supplied routes and actual anatomy are required; unknown contacts, protected identities and missing bodies remain decisions. No new founding, genetic purchases or fleet purchases are authorized.'});
}
function reason(m,text,theaterId=null){if(!text)return;if(m.lastReasons.some(r=>r.reason===text&&r.theaterId===theaterId))return;if(m.lastReasons.length<MAX_REASONS)m.lastReasons.push({theaterId,reason:String(text).slice(0,1000)});}
function receipt(s,id,action,q={},result={},counter=null){const m=order(s);m.counters.commands++;if(counter)m.counters[counter]++;const r={at:now(s),theaterId:id||null,action,operationId:result.operationId||result.reservationId||null,costKg:n(q.costKg??q.fuelKg),people:n(q.people),amountKg:n(q.amountKg??q.maxSourceKg)};m.lastReceipts.push(r);if(m.lastReceipts.length>MAX_RECEIPTS)m.lastReceipts.splice(0,m.lastReceipts.length-MAX_RECEIPTS);const local=m.nodes[id];if(local){local.lastAction=action;local.lastActionAt=now(s);}return result;}
function metabolism(s,id,action,p,api,counter){if(order(s)?.enabled&&order(s)?.scope){const gate=planetaryRegionalCleanupAccess(s,id,api);if(!gate.ok)return gate;}const q=planetaryMetabolismQuote(s,action,{theaterId:id,...p},api);if(!q?.ok)return q||bad('The native metabolism owner is unavailable.');const r=planetaryMetabolismAction(s,action,{theaterId:id,...p},api);if(r?.ok)receipt(s,id,action,q,r,counter);return r;}
function warfare(s,id,action,p,api,counter){if(order(s)?.enabled&&order(s)?.scope){const gate=planetaryRegionalCleanupAccess(s,id,api);if(!gate.ok)return gate;}const q=planetaryWarActionQuote(s,action,p,api);if(!q?.ok)return q||bad('The native war owner is unavailable.');const r=planetaryWarAction(s,action,p,api);if(r?.ok)receipt(s,id,action,q,r,counter);return r;}
function signature(h,type){return h?{startedAt:h.startedAt,sourceSiteId:h.sourceSiteId||null,sourceDomainId:h.sourceDomainId||null,amount:type==='harvest'?h.limitKg:h.requestedPeople}:null;}
const matches=(h,record,type)=>!!h&&!!record&&JSON.stringify(signature(h,type))===JSON.stringify(record);
function cancelNode(s,id,r,api){const b=body(s,id);let pending=false;
 if(b&&matches(b.standingHarvest,r.harvest,'harvest')&&harvestActive(b.standingHarvest)){const q=metabolism(s,id,'planetary-metabolism-hold',{},api);if(!q?.ok){pending=true;reason(order(s),q?.reason||'The feeding line has not stopped.',id);}}
 if(b&&matches(b.processingOrder,r.processing,'processing')&&processActive(b.processingOrder)){const q=metabolism(s,id,'planetary-metabolism-cancel-processing',{},api);if(!q?.ok){pending=true;reason(order(s),q?.reason||'The processing line has not stopped.',id);}}
 const op=rows(s.planetaryWar?.assaults).find(o=>o.id===r.operationId);if(active(op)&&op.status!=='returning'){const q=warfare(s,id,'planetary-withdraw',{id:op.id},api,'withdrawals');if(!q?.ok){pending=true;reason(order(s),q?.reason||'The paid operation has not withdrawn.',id);}}
 if(r.garrisonSiteId){const g=planetaryNamedGarrison(s,r.garrisonSiteId);if(g.reservationId&&(!r.garrisonReservationId||g.reservationId===r.garrisonReservationId)&&g.returnAt===null){const q=planetaryNamedGarrisonReleaseQuote(s,r.garrisonSiteId);if(q.ok){const out=releasePlanetaryNamedGarrison(s,r.garrisonSiteId);if(out.ok)receipt(s,id,'release-garrison',q,out,'withdrawals');else pending=true;}else{pending=true;reason(order(s),q.reason,id);}}}
 if(!pending){r.harvest=null;r.processing=null;}return pending;
}
function stopWork(s,api){const m=order(s);m.lastReasons=[];m.stopping=false;for(const [id,r]of Object.entries(m.nodes))if(cancelNode(s,id,r,api))m.stopping=true;m.lastReason=m.stopping?'World harvest is disabled. A paid cancellation is still pending.':'World harvest is stopped. Already consumed material and deaths cannot be undone; returning tissue still needs its paid journey.';}
export function planetaryHarvestOrderAction(s,action,p={},api={}) {
 const q=planetaryHarvestOrderQuote(s,action,p,api);if(!q?.ok)return q;
 if(actionKind(action)==='stop'){s.planetaryInvasion.harvestOrder??=createPlanetaryHarvestOrder(s);const m=order(s);m.enabled=false;m.stoppedAt=now(s);stopWork(s,bridge(api));return good({message:m.lastReason});}
 if(p.confirm!==true)return bad('Confirm the standing world-harvest order, including irreversible capture and powered processing of eligible people.');
 const m=s.planetaryInvasion.harvestOrder??=createPlanetaryHarvestOrder(s);if(m.stopping)return bad('Finish the pending paid cancellations before restarting world harvest.');m.enabled=true;m.startedAt=now(s);m.stoppedAt=null;m.nextReviewAt=now(s);m.commitment=q.commitment;m.lastReasons=[];m.nodes={};if(q.scope)m.scope=structuredClone(q.scope);else delete m.scope;m.lastReason=q.scope?'Regional cleanup is staged for the listed sources. Each native step is paid separately; new contacts and policy decisions are excluded.':'World harvest is authorized. Actual local owners will review paid work every ten native seconds.';return good({message:m.lastReason});
}
function sourcesFor(s,id){const t=s.planetaryTheaters?.theaters?.[id],d=planetaryTheaterDefinition(id);if(!t||!d)return [];const native=planetaryNativeRemainderView(s,d.domainId);return [
 {kind:'theater',id,name:d.name,stockKg:n(t.stockKg),availableStockKg:Math.min(n(t.stockKg),n(livingPlanetDomainEffects(s,d.domainId).availableStock)),population:n(t.population),availablePopulation:n(t.population),captured:n(t.captured),displaced:n(t.displaced),consumed:n(t.consumed),incorporated:n(t.incorporated),disabledReason:''},
 {kind:'native',id:d.domainId,name:`${d.domainId.replaceAll('_',' ')} retained grounds`,...native},
 ...planetaryTheaterNamedSites(s,id).map(site=>({kind:'named',id:site.siteId,...site,stockKg:site.feedstockKg,availableStockKg:livingPlanetAvailableFeedstock(s,site.siteId),disabledReason:!site.discovered?'Authorize a paid local reconnaissance survey to locate the remaining contact grounds.':!site.controlled?'Secure this known named contact through its paid native conquest before harvesting.':''}))];}
const unfinished=x=>n(x.stockKg)>1||n(x.availablePopulation)+n(x.captured)+n(x.displaced)>0;
const authorized=(s,id,t)=>!order(s)?.scope||(order(s).scope.theaterId===id&&order(s).scope.sourceKeys.includes(key(t)));
const authorizedSources=(s,id)=>sourcesFor(s,id).filter(t=>authorized(s,id,t));
/** A read-only staged plan: costs are current native feeding quotes, not a
 * fabricated combined price for still-unknown future combat or travel. */
/** Regional permission is about this supplied ground, not a distant army. */
export function planetaryRegionalCleanupAccess(s,id,api={},sourceKeys=order(s)?.scope?.sourceKeys??null){
 const b=body(s,id);if(!b||!Object.values(b.roles||{}).some(x=>x>0))return bad('An arrived body must hold this region first.');
 if(!(b.fuelKg>0))return bad('Supply this body before starting more local work.');
 const access=planetaryWarHarvestAccess(s,id,api);
 // Exhausted geographic ecology is not lost territorial control. A known
 // named source has its own conquest, garrison and finite-source owners.
 const namedAccess=sourcesFor(s,id).some(t=>t.kind==='named'&&t.discovered&&unfinished(t)&&(!sourceKeys||sourceKeys.includes(key(t))));
 if((!access.ok&&!namedAccess)||access.clandestine||!(access.securedAreaKm2>0))return bad(access.reason||'Secure local ground before staging cleanup.');
 if(access.hostileMaterielUnits>EPS||access.pressure>EPS)return bad('Local resistance blocks new cleanup commitments. Resolve the fighting here first.');
 return good({access});
}
export function planetaryRegionalCleanupPlan(s,id,api={}){
 const sources=sourcesFor(s,id).filter(t=>(t.kind!=='named'||t.discovered)&&unfinished(t));
 return {theaterId:id,sources:sources.map(t=>{
  const feedingQuote=t.availableStockKg>1?planetaryMetabolismQuote(s,'planetary-metabolism-harvest',{theaterId:id,...params(t),maxSourceKg:t.availableStockKg,commitment:'resupply'},bridge(api)):null;
  return {key:key(t),kind:t.kind,id:t.id,name:t.name,stockKg:t.stockKg,availableStockKg:t.availableStockKg,people:n(t.availablePopulation)+n(t.captured)+n(t.displaced),population:n(t.availablePopulation),captured:n(t.captured),displaced:n(t.displaced),garrison:t.kind==='named'?planetaryNamedGarrison(s,t.id):null,protectedPeople:n(t.protectedPopulation),controlled:t.kind==='named'?!!t.controlled:null,feedingQuote,reason:t.disabledReason||feedingQuote?.reason||''};
 }),unknownContacts:sourcesFor(s,id).filter(t=>t.kind==='named'&&!t.discovered&&unfinished(t)).length};
}

function nativeTargets(s,id){const b=body(s,id),targets=[];if(harvestActive(b?.standingHarvest))targets.push(sourceOf(b.standingHarvest,id));if(processActive(b?.processingOrder))targets.push(sourceOf(b.processingOrder,id));for(const o of rows(s.planetaryWar?.assaults).filter(o=>active(o)&&o.sourceTheaterId===id&&o.kind==='roundup'))targets.push(o.strongholdSiteId?{kind:'named',id:o.strongholdSiteId}:o.sourceDomainId?{kind:'native',id:o.sourceDomainId}:{kind:'theater',id});return targets;}
function chooseTarget(s,id,r,claimed){const sources=authorizedSources(s,id),existing=nativeTargets(s,id);if(existing.some(t=>!authorized(s,id,t)))return {reason:'An existing local order uses a source outside this staged plan. Finish or hold it before regional cleanup can proceed.'};const unique=[...new Set(existing.map(key))];if(unique.length>1)return {reason:'Existing local orders already use different living sources. Finish or hold them before the standing order can coordinate one source.'};
 const forced=existing[0]||(authorized(s,id,r.target)?r.target:null),find=t=>sources.find(x=>key(x)===key(t));let chosen=forced&&find(forced);
 if(chosen&&!unfinished(chosen)&&!existing.length)chosen=null;
 if(chosen?.disabledReason&&!existing.length)chosen=null;
 if(!chosen)chosen=sources.find(x=>unfinished(x)&&!x.disabledReason&&(!claimed.has(key(x))||claimed.get(key(x))===id));
 if(!chosen)return {source:null,reason:sources.find(x=>unfinished(x)&&x.disabledReason)?.disabledReason||''};
 if(claimed.has(key(chosen))&&claimed.get(key(chosen))!==id)return {reason:'Another actual body already has the exclusive work target for this retained source.'};claimed.set(key(chosen),id);return {source:chosen};}
const fullUpkeep=(s,id)=>planetaryLocalFuelMaintenance(s,id).fullHolderFuelKgPerSecond;
export function planetaryHarvestMaintenance(s,id,status={}){
 const bill=planetaryLocalFuelMaintenance(s,id),rate=bill.fullHolderFuelKgPerSecond,processingBufferFuelKg=Math.max(1,n(status.processingCapacityKgPerSecond)*M.processingFuelKgPerRawKg*30);
 return {...bill,triggerFuelKg:rate*180+1,desiredFuelKg:rate*1200+processingBufferFuelKg,processingBufferFuelKg,reviewSeconds:PLANETARY_HARVEST_REVIEW_SECONDS,retainedWorkFuelKg:rate*120,availableReserveKg:n(body(s,id)?.reserveKg)};
}
function localFuel(s,id,status,api){const b=body(s,id),maintenance=planetaryHarvestMaintenance(s,id,status),low=maintenance.triggerFuelKg,target=maintenance.desiredFuelKg;if(b.fuelKg>=low)return good({changed:false});// The protected pack exists to keep this body alive, so maintenance may
 // convert it into fuel. Keeping it untouchable while fuel is empty strands
 // paid anatomy beside its own maintenance material. Non-maintenance orders
 // still respect the ordinary reserve floor.
 const available=Math.max(0,b.reserveKg),amountKg=Math.min(available,Math.max(0,target-b.fuelKg));if(!(amountKg>EPS))return bad('Resupply this actual body with field fuel or local reserve; the standing order cannot create material.');const out=metabolism(s,id,'planetary-metabolism-refuel',{amountKg},api,'refuels');return {...out,changed:!!out?.ok};}
function fundFuel(s,id,requiredKg,status,api){const b=body(s,id);if(b.fuelKg+EPS>=requiredKg)return good();const available=Math.max(0,b.reserveKg-planetaryMetabolismReserveFloor(s,id)),deficit=requiredKg-b.fuelKg;if(available+EPS<deficit)return bad('Resupply actual local material for the quoted work and retained maintenance fuel.');const amountKg=Math.min(available,deficit+Math.max(1,fullUpkeep(s,id)*600));return metabolism(s,id,'planetary-metabolism-refuel',{amountKg},api,'refuels');}
function ensureGarrison(s,id,r,source,status,api){if(source.kind!=='named')return good();let g=planetaryNamedGarrison(s,source.id);if(g.reservationId){if(g.returnAt!==null)return bad('The exact named garrison is returning. Wait for its paid journey before replacing it.');if(g.pendingSupplyKg>0)return g.supplied?good():bad('Actual fuel is still travelling to this named garrison.');if(!g.arrived)return bad('The paid named garrison has not physically arrived yet.');const maintenance=g.defenseKg*M.upkeepFuelKgPerTissueKgSecond*(g.armorFactor>1?1.2:1);if(g.fuelKg<maintenance*300){const amountKg=maintenance*1200-g.fuelKg,funded=fundFuel(s,id,amountKg*1.01+fullUpkeep(s,id)*120,status,api);if(!funded.ok)return funded;const q=planetaryNamedGarrisonResupplyQuote(s,source.id,amountKg);if(!q.ok)return q;const out=resupplyPlanetaryNamedGarrison(s,source.id,amountKg);if(out.ok)receipt(s,id,'resupply-garrison',q,out,'resupplies');if(!out.ok)return out;}return g.supplied?good():bad('The named source waits for its exact garrison to receive actual fuel.');}
 if(r.garrisonSiteId&&r.garrisonSiteId!==source.id){const previous=sourcesFor(s,id).find(t=>t.kind==='named'&&t.id===r.garrisonSiteId);if(previous&&unfinished(previous))return bad('Finish the current named source before committing another policy-support garrison.');const released=releasePreviousGarrison(s,id,r,source,api);if(!released.ok)return released;}
 if(rows(s.planetaryWar?.assaults).some(o=>active(o)&&o.sourceTheaterId===id&&!(o.kind==='assault'&&o.objective==='territory'&&o.strongholdSiteId===source.id)))return bad('Finish the different paid local combat commitment before assigning a named garrison.');
 const b=body(s,id),defenseKg=Math.min(10000,n(b.roles.defense)*.25);if(defenseKg<PLANETARY_HARVEST_GUARD_MARGIN_KG)return bad('Grow at least 5,000 kg of local boundary tissue to station a garrison with an attrition margin while keeping most guards at the body.');const funded=fundFuel(s,id,defenseKg*M.upkeepFuelKgPerTissueKgSecond*1.2*3000+fullUpkeep(s,id)*120,status,api);if(!funded.ok)return funded;const budget=Math.max(0,b.fuelKg-fullUpkeep(s,id)*120),probe=planetaryNamedGarrisonQuote(s,id,{siteId:source.id,defenseKg,fuelKg:budget});if(!probe.ok)return probe;const fuelKg=defenseKg*M.upkeepFuelKgPerTissueKgSecond*(rows(b.expressions).some(x=>x.id==='armored-assault')?1.2:1)*(probe.travelSeconds+1200);if(fuelKg>budget)return bad('Resupply field fuel for this garrison’s real journey and maintained station.');const p={siteId:source.id,defenseKg,fuelKg},q=planetaryNamedGarrisonQuote(s,id,p);if(!q.ok)return q;const out=reservePlanetaryNamedGarrison(s,id,p,garrisonReceipt(order(s).startedAt,id,source.id,`planetary-combat-${s.planetaryMetabolism.serial+1}`));if(out.ok){receipt(s,id,'station-garrison',q,out,'garrisons');r.garrisonSiteId=source.id;r.garrisonReservationId=out.reservationId;}return out.ok?bad('The paid named garrison is travelling; capture and feeding wait for its arrival.'):out;}
function secureGround(s,id,r,source,status,api){if(source.kind==='named')return good();const t=s.planetaryTheaters.theaters[id],unheld=Math.max(0,t.initialAreaKm2-t.controlledAreaKm2);if(unheld<=1e-6)return good();if(rows(s.planetaryWar.assaults).some(o=>active(o)&&o.sourceTheaterId===id))return good({waiting:true});
 const b=body(s,id),assaultKg=n(b.roles.assault)*.5,infiltrationKg=n(b.roles.infiltration)*.5;if(assaultKg+infiltrationKg<1000)return bad('Grow at least 2,000 kg of assault or infiltration tissue to secure more ground while retaining half.');const areaKm2=Math.min(unheld,(assaultKg+infiltrationKg)/W.occupationKgPerKm2),budget=Math.max(0,b.fuelKg-fullUpkeep(s,id)*120),p={sourceTheaterId:id,targetTheaterId:id,assaultKg,infiltrationKg,defenseKg:0,fuelKg:budget,areaKm2,objective:'territory'},first=planetaryWarActionQuote(s,'planetary-assault',p,api);let q=first;if(!q.ok&&n(q.minimumFuel)>0){const funded=fundFuel(s,id,q.minimumFuel*1.25+fullUpkeep(s,id)*120,status,api);if(!funded.ok)return q;p.fuelKg=Math.max(0,b.fuelKg-fullUpkeep(s,id)*120);q=planetaryWarActionQuote(s,'planetary-assault',p,api);}if(!q.ok)return q;p.fuelKg=Math.min(p.fuelKg,q.minimumFuel*1.25);const out=warfare(s,id,'planetary-assault',p,api,'assaults');if(out.ok)r.operationId=out.operationId;return out;}
function captureSource(s,id,r,source,status,api){const ops=rows(s.planetaryWar.assaults).filter(o=>active(o)&&o.sourceTheaterId===id);if(ops.length)return good({waiting:true});if(source.captured>0)return good();const peopleSource=source.availablePopulation>0?'population':'displaced';if(!(n(source[peopleSource==='population'?'availablePopulation':'displaced'])>0))return good();
 const cap=planetaryWarCaptureCapacity(s,id,{...params(source),source:peopleSource});if(!cap.people)return bad(cap.reason);const b=body(s,id),availableDefenseKg=n(b.roles.defense)*.5,minimumDefenseKg=Math.min(availableDefenseKg,Math.max(PLANETARY_HARVEST_GUARD_MARGIN_KG,cap.people*20));if(minimumDefenseKg<PLANETARY_HARVEST_GUARD_MARGIN_KG)return bad('Grow at least 2,500 kg of boundary tissue for capture with an attrition margin while retaining half at the body.');if(!(status.processingCapacityKgPerSecond>0))return bad('Allocate actual feeding, freight and synaptic tissue before capturing residents for powered processing.');
 const people=Math.min(cap.people,Math.floor(minimumDefenseKg/20)),processingSeconds=people*M.personRawKg/status.processingCapacityKgPerSecond,armor=rows(b.expressions).some(x=>x.id==='armored-assault')?1.2:1;
 const fasterDefenseKg=Math.min(availableDefenseKg,Math.max(minimumDefenseKg,people*2400/PLANETARY_CLEANUP_CAPTURE_TARGET_SECONDS));
 // More separately reserved guards shorten native work, at a real custody
 // fuel cost. Four seconds is before coordination, never a completion promise.
 // If that full paid pack is unaffordable, retain the original minimum batch.
 for(const defenseKg of [...new Set([fasterDefenseKg,minimumDefenseKg])]){
  const p={theaterId:id,sourceTheaterId:id,targetTheaterId:id,...params(source),peopleSource,people,defenseKg,fuelKg:0},minimum=planetaryWarActionQuote(s,'planetary-roundup',p,api);
  if(!(Number.isFinite(minimum?.minimumFuel)&&minimum.minimumFuel>0))return minimum||bad('The native capture owner could not quote this actual source.');
  const fuelKg=minimum.minimumFuel+defenseKg*M.upkeepFuelKgPerTissueKgSecond*armor*(processingSeconds+480),funded=fundFuel(s,id,fuelKg+fullUpkeep(s,id)*120,status,api);if(!funded.ok)continue;
  p.fuelKg=fuelKg;const out=warfare(s,id,'planetary-roundup',p,api,'captures');if(out.ok)r.operationId=out.operationId;return out;
 }
 return bad('Resupply enough real field fuel for capture, the complete powered-processing queue and custody maintenance.');}
function clearNativeStragglers(s,id,r,status,api){
 const targets=planetaryWarNativePursuitTargets(s,id,api).filter(t=>!order(s)?.scope||authorized(s,id,{kind:'named',id:t.targetSiteId??t.siteId}));if(!targets.length)return good();
 if(rows(s.planetaryWar?.assaults).some(o=>active(o)&&o.sourceTheaterId===id))return bad('The existing paid operation is resolving before local clearance.');
 const b=body(s,id),target=targets[0],assaultKg=Math.min(n(b.roles.assault)*.5,Math.max(1000,n(target.capitalKg??target.capital)*100)),defenseKg=Math.min(n(b.roles.defense)*.25,assaultKg*.25);
 if(assaultKg<1000)return bad('Retain a supplied assault body for the observed local defenders; the standing order does not erase them.');
 const fuelKg=Math.max(1000,(assaultKg+defenseKg)*.25),funded=fundFuel(s,id,fuelKg+fullUpkeep(s,id)*120,status,api);if(!funded.ok)return funded;
 const out=warfare(s,id,'planetary-assault',{sourceTheaterId:id,targetTheaterId:id,objective:'pursuit',targetNativeGroupId:target.targetNativeGroupId??target.groupId??target.id,targetSiteId:target.targetSiteId??target.siteId,assaultKg,infiltrationKg:0,defenseKg,fuelKg},api,'assaults');if(out.ok){r.operationId=out.operationId;return bad('Paid local clearance is travelling to the observed defenders. Their losses remain in the original force account.');}return out;
}
function secureKnownContact(s,id,r,status,api){
 const b=body(s,id);if(harvestActive(b.standingHarvest)||processActive(b.processingOrder))return good();
 const target=planetaryTheaterNamedSites(s,id).find(t=>t.discovered&&authorized(s,id,{kind:'named',id:t.siteId})&&!t.controlled&&(t.feedstockKg>1||n(t.availablePopulation)+n(t.captured)+n(t.displaced)>0)&&rows(s.sites).some(x=>x.id===t.siteId&&!x.owned&&(!x.owner||HUMAN_AGENDA_ACTORS[x.owner])));if(!target)return good();
 const released=releasePreviousGarrison(s,id,r,{kind:'named',id:target.siteId},api);if(!released.ok)return released;
 const current=rows(s.planetaryWar?.assaults).find(o=>active(o)&&o.sourceTheaterId===id);if(current){if(current.kind==='assault'&&current.objective==='territory'&&current.strongholdSiteId===target.siteId)ensureGarrison(s,id,r,{kind:'named',id:target.siteId},status,api);return bad('The existing paid approach and independently funded garrison are resolving before another contact is secured.');}
 const site=rows(s.sites).find(x=>x.id===target.siteId),initialKg=Math.max(10000,n(earthSiteForState(s,site.id)?.operationalAreaKm2??earthSiteForState(s,site.id)?.areaKm2)*W.occupationKgPerKm2)*1.1;
 const p={sourceTheaterId:id,targetTheaterId:id,strongholdSiteId:site.id,objective:'territory',assaultKg:initialKg,infiltrationKg:0,defenseKg:0,fuelKg:Math.max(0,b.fuelKg-fullUpkeep(s,id)*120)};
 let q=planetaryWarActionQuote(s,'planetary-assault',p,api);if(!q.ok&&n(q.requiredMassKg)>0)p.assaultKg=Math.max(p.assaultKg,q.requiredMassKg*1.1);
 if(p.assaultKg>n(b.roles.assault)*.5)return bad(`Retain enough actual field tissue to secure ${site.name}; the standing order keeps at least half the assault body uncommitted.`);
 const funded=fundFuel(s,id,p.assaultKg*.5+fullUpkeep(s,id)*120,status,api);if(!funded.ok)return funded;p.fuelKg=Math.max(0,b.fuelKg-fullUpkeep(s,id)*120);q=planetaryWarActionQuote(s,'planetary-assault',p,api);if(!q.ok)return q;
 const out=warfare(s,id,'planetary-assault',{...p,fuelKg:Math.min(p.fuelKg,q.minimumFuel*1.1)},api,'assaults');if(out.ok){r.operationId=out.operationId;ensureGarrison(s,id,r,{kind:'named',id:site.id},status,api);return bad(`Paid field tissue is approaching the known unheld ground at ${site.name}. No defenders or deaths were invented.`);}return out;
}
// One old garrison may return while the next exact source receives a distinct
// reservation. The native owner, never this pointer, owns its tissue and fuel.
function releasePreviousGarrison(s,id,r,source,api){
 if(r.returningGarrisonSiteId&&!rows(s.planetaryMetabolism?.reservations).some(g=>g.id===r.returningGarrisonReservationId&&g.status==='reserved')){delete r.returningGarrisonSiteId;delete r.returningGarrisonReservationId;}
 if(!r.garrisonSiteId||r.garrisonSiteId===source.id)return good();
 const policy=api.planetaryHarvestConsumptionPolicyQuote?.(s);
 if(policy&&!policy.ok&&policy.blockedSiteId===r.garrisonSiteId)return bad('The local policy garrison and actual supply journey are still needed before assigning another named source.');
 const g=planetaryNamedGarrison(s,r.garrisonSiteId);
 if(g.reservationId&&(!r.garrisonReservationId||g.reservationId===r.garrisonReservationId)){
  if(r.returningGarrisonSiteId)return bad('The earlier paid garrison must return before a third named assignment.');
  if(g.returnAt===null){const q=planetaryNamedGarrisonReleaseQuote(s,r.garrisonSiteId);if(!q.ok)return q;const out=releasePlanetaryNamedGarrison(s,r.garrisonSiteId);if(!out.ok)return out;receipt(s,id,'release-garrison',q,out,'withdrawals');}
  // Old saves did not record exact ownership. Preserve their original wait
  // until this inherited duty settles; only new marked reservations overlap.
  if(!r.garrisonReservationId)return bad('The inherited paid garrison is returning before another named assignment.');
  r.returningGarrisonSiteId=r.garrisonSiteId;r.returningGarrisonReservationId=g.reservationId;
 }
 r.garrisonSiteId=null;delete r.garrisonReservationId;return good();
}
function runNode(s,id,status,claimed,api){if(order(s)?.scope){const gate=planetaryRegionalCleanupAccess(s,id,api);if(!gate.ok){reason(order(s),gate.reason,id);return;}}const m=order(s),r=m.nodes[id]??=freshNode(),b=body(s,id);r.lastReason='';if(m.scope&&!authorizedSources(s,id).some(unfinished)){r.lastReason='The standing selector has no automatic next step. Inspect the exact remaining sources and outstanding paid duties.';return;}if(m.scope&&nativeTargets(s,id).some(t=>!authorized(s,id,t))){r.lastReason='Finish or hold the existing order outside this staged source list.';reason(m,r.lastReason,id);return;}if(!(status.tissueKg>0)){r.lastReason='Deliver real anatomy to this theater. Cargo alone cannot harvest it.';reason(m,r.lastReason,id);return;}
 const fuel=localFuel(s,id,status,api);if(!fuel.ok){r.lastReason=fuel.reason;reason(m,r.lastReason,id);return;}
 // Resolve the already paid complete custody batch before pursuing another contact.
 // Exact source selection, garrison, disposition and native processing checks below still apply.
 const currentCustody=processActive(b.processingOrder)||rows(s.planetaryWar?.assaults).some(o=>o.kind==='roundup'&&o.sourceTheaterId===id&&o.status==='custody');
 if(!currentCustody){const hasReadySource=authorizedSources(s,id).some(t=>!t.disabledReason&&(n(t.availableStockKg)>1||n(t.availablePopulation)+n(t.captured)+n(t.displaced)>0)),emptyGround=hasReadySource?good():secureKnownContact(s,id,r,status,api);if(!emptyGround.ok){r.lastReason=emptyGround.reason;reason(m,r.lastReason,id);return;}
 const clearance=clearNativeStragglers(s,id,r,status,api);if(!clearance.ok){r.lastReason=clearance.reason;reason(m,r.lastReason,id);return;}}
 if(harvestActive(b.standingHarvest)){const current=sourceOf(b.standingHarvest,id),source=sourcesFor(s,id).find(x=>key(x)===key(current));if(source&&!unfinished(source)){const out=metabolism(s,id,'planetary-metabolism-hold',{},api);if(out.ok)r.harvest=null;else{reason(m,out.reason,id);return;}}}
 const chosen=chooseTarget(s,id,r,claimed);if(!chosen.source){r.lastReason=chosen.reason||'No eligible local source remains. Other protected identities and distant sources are still counted separately.';if(chosen.reason)reason(m,chosen.reason,id);return;}const source=chosen.source;
 const released=releasePreviousGarrison(s,id,r,source,api);if(!released.ok){r.lastReason=released.reason;reason(m,released.reason,id);return;}
 r.target={kind:source.kind,id:source.id};if(source.disabledReason){r.lastReason=source.disabledReason;reason(m,r.lastReason,id);return;}
 const g=ensureGarrison(s,id,r,source,status,api);if(!g.ok){r.lastReason=g.reason;reason(m,r.lastReason,id);return;}
 const ground=secureGround(s,id,r,source,status,api);if(!ground.ok)reason(m,ground.reason,id);
 const processing=processActive(b.processingOrder);const roundup=rows(s.planetaryWar.assaults).find(o=>active(o)&&o.kind==='roundup'&&o.sourceTheaterId===id);
 // A complete paid custody batch is queued once, not a new one-person order
 // every native step while capture credit trickles in.
 if(source.captured>0&&!processing&&(!roundup||roundup.status==='custody')){
  const disposition=planetaryCustodyDisposition(s,id,source,api);
  if(disposition.retainNow>0){const p={theaterId:id,...params(source),people:disposition.retainNow,confirm:true},q=planetaryNeuralHarvestQuote(s,'planetary-neural-harvest',p,api);if(q?.ok){const out=planetaryNeuralHarvestAction(s,'planetary-neural-harvest',p,api);if(out?.ok)receipt(s,id,'planetary-neural-harvest',q,out);else reason(m,out?.reason||'Reserved neural retention is blocked.',id);}else reason(m,q?.reason||'Grow and supply neural support before retaining these captives.',id);}
  if(disposition.holdPeople>0)reason(m,disposition.reason,id);
  if(disposition.digestPeople>0){const out=metabolism(s,id,'planetary-metabolism-process',{...params(source),people:disposition.digestPeople,confirm:true},api,'processing');if(out.ok)r.processing=signature(b.processingOrder,'processing');else reason(m,out.reason,id);}
 }
 if(source.availableStockKg>1&&!harvestActive(b.standingHarvest)){const out=metabolism(s,id,'planetary-metabolism-harvest',{...params(source),commitment:m.commitment,maxSourceKg:source.availableStockKg,confirm:true},api,'harvests');if(out.ok)r.harvest=signature(b.standingHarvest,'harvest');else reason(m,out.reason,id);}
 const capture=captureSource(s,id,r,source,status,api);if(!capture.ok)reason(m,capture.reason,id);
 r.lastReason=m.lastReasons.find(x=>x.theaterId===id)?.reason||(processActive(b.processingOrder)?'Captured people are being processed through the same paid capacity as ecology.':harvestActive(b.standingHarvest)?'The finite source is feeding through supplied local anatomy.':'The local paid operation is advancing.');
}
function policyReview(s,api){if(typeof api.planetaryHarvestConsumptionPolicyQuote!=='function')return;const q=api.planetaryHarvestConsumptionPolicyQuote(s);if(!q?.ok){reason(order(s),q?.reason);const site=rows(s.sites).find(t=>t.id===q?.blockedSiteId&&t.owned&&t.discovered),id=site?PLANETARY_THEATERS.find(d=>planetaryTheaterNamedSites(s,d.id).some(t=>t.siteId===site.id))?.id:null;
 if(site&&id&&body(s,id)&&n(site.biomass)<n(site.reserve)){const m=order(s),r=m.nodes[id]??=freshNode(),status=planetaryMetabolismStatus(s,api).nodes.find(t=>t.theaterId===id),g=ensureGarrison(s,id,r,{kind:'named',id:site.id},status,api);if(!g.ok){reason(m,g.reason,id);return;}const pending=rows(s.planetaryMetabolism.shipments).some(sh=>sh.kind==='native-body-supply'&&sh.siteId===site.id&&sh.status==='travelling');if(pending){reason(m,`Paid local cargo is travelling to ${site.name} before its harvesting policy can change.`,id);return;}const out=metabolism(s,id,'planetary-metabolism-supply-site',{siteId:site.id,amountKg:Math.max(500,n(site.reserve)+500-n(site.biomass))},api,'resupplies');reason(m,out.ok?`Paid local cargo is travelling to ${site.name}; its bank is not credited until arrival.`:out.reason,id);}
 return;}for(const text of rows(q.blockers))reason(order(s),text);if(!rows(q.commands).length&&!rows(q.changes).length)return;if(typeof api.planetaryHarvestConsumptionPolicyAction!=='function'){reason(order(s),'Resolve native preservation and regeneration policies before the remaining world harvest can finish.');return;}const out=api.planetaryHarvestConsumptionPolicyAction(s,{confirm:true});if(out?.ok)receipt(s,null,'consumption-policy',q,out,'policyChanges');else reason(order(s),out?.reason||'The native consumption-policy owner rejected the change.');}
export function planetaryHarvestOrderTick(s,dt,api={}) {
 const m=order(s);if(!m||!(dt>0)||s.ending||(!m.enabled&&!m.stopping))return;const context=bridge(api);if(m.stopping){stopWork(s,context);return;}if(now(s)+EPS<m.nextReviewAt)return;m.nextReviewAt=now(s)+PLANETARY_HARVEST_REVIEW_SECONDS;m.lastReviewAt=now(s);m.reviewCount++;m.lastReasons=[];
 if(pendingDecision(s)){m.lastReason='The standing order is waiting for the current moment to resolve.';return;}
 const proof=planetaryWarDefeatProof(s);if(!m.scope&&!(proof.organizedPlanetaryResistanceBroken??proof.defeated)){m.lastReason=`Organized resistance has returned. No new cleanup commitments: ${proof.reason}`;reason(m,m.lastReason);return;}
 if(!m.scope)policyReview(s,context);const status=planetaryMetabolismStatus(s,context),claimed=new Map();for(const r of status.nodes)for(const t of nativeTargets(s,r.theaterId)){if(!claimed.has(key(t)))claimed.set(key(t),r.theaterId);}
 for(const r of status.nodes)if(!m.scope||r.theaterId===m.scope.theaterId)runNode(s,r.theaterId,r,claimed,context);
 const view=planetaryHarvestOrderView(s,context);m.lastReason=view.regionalProgress?.sourcesExhausted?view.regionalProgress.summary:view.complete&&!m.scope?'The actual Earth harvest is reconciled. Fleet construction and launch remain explicit decisions.':m.lastReasons[0]?.reason||(m.scope?m.nodes[m.scope.theaterId]?.lastReason:null)||'Paid world harvest continues. Missing routes, bodies and protected identity outcomes remain visible decisions.';
}
function outstanding(s,proof){const blockers=[];const add=(reason,theaterId=null)=>{if(blockers.length<MAX_REASONS&&!blockers.some(x=>x.reason===reason&&x.theaterId===theaterId))blockers.push({theaterId,reason});};
 const owners=proof.otherLivingOwners?.totals||{};if(n(owners.protectedIndependentHouseholdPeople)>0)add(`${Math.floor(owners.protectedIndependentHouseholdPeople).toLocaleString('en-US')} named household members remain independent. Choose their explicit local outcome: paid capture followed by powered consumption, or an available incorporation decision. Standing harvest does not choose for you.`);if(n(owners.unresolvedTransitPeople)>0)add('Living passengers are still in transit. Finish their actual journeys before resolving the arrived source.');if(n(owners.unlocatedPeople)>0)add('Living people with unresolved locations remain in their original owners. Locate and resolve them explicitly.');if(n(owners.unresolvedEarthPeople)>0)add('Other independent groups remain on Earth. Choose an available outcome for them.');
 for(const d of PLANETARY_THEATERS){const sources=sourcesFor(s,d.id),any=sources.some(unfinished),b=body(s,d.id);if(any&&!b)add('Establish a real supplied body here through existing paid routes; the world order never founds one automatically.',d.id);for(const source of sources){if(source.kind==='native'&&d.id!==PLANETARY_THEATERS.find(t=>t.domainId===d.domainId)?.id)continue;if(!unfinished(source)&&!(source.protectedPopulation>0))continue;if(source.disabledReason)add(source.disabledReason,source.kind==='named'&&!source.discovered?d.id:d.id);if(source.stockKg>source.availableStockKg+1)add('A preservation floor still protects ecological stock. Change its native consumption policy explicitly.',d.id);if(source.protectedPopulation>0)add(`${source.kind==='named'&&source.discovered?source.name+': ':''}${Math.floor(source.protectedPopulation).toLocaleString('en-US')} residents still belong to protected identity or passenger commitments. Complete their paid native outcome; protection is not consumption.`,d.id);}}

 // A ruined historical branch is not itself unfinished world harvesting.
 // Only an actual surviving journey depends on this particular paid route;
 // missing bodies and unresolved sources keep their separate blockers above.
 for(const l of rows(s.planetaryMetabolism?.links))if(!l.enabled||l.capitalKg<=EPS)for(const sh of rows(s.planetaryMetabolism?.shipments).filter(sh=>sh.linkId===l.id&&sh.status==='travelling'&&sh.amountKg>0))add('A paid artery carrying unfinished cargo is broken or disabled. Repair and maintain its actual route, or recall the surviving shipment.',sh.returning?sh.fromId:sh.toId);return blockers;}
/** Read-only accounting for the exact staged keys. Source exhaustion is strict:
 * any positive recorded kg/person remains visible, independent of the world's
 * separate numerical-source gate or the coordinator's automatic batch size. */
export function planetaryRegionalCleanupProgress(s,api={},warProof=null){
 const m=order(s),scope=m?.scope;if(!scope)return null;
 const id=scope.theaterId,b=body(s,id),record=m.nodes?.[id],known=sourcesFor(s,id),keys=new Set(scope.sourceKeys),issues=[],duties=[];
 const addIssue=(reason,sourceKey=null)=>{if(reason&&!issues.some(x=>x.reason===reason&&x.sourceKey===sourceKey))issues.push({sourceKey,reason});};
 const relevant=t=>keys.has(key(t)),sources=scope.sourceKeys.map(sourceKey=>{
  const t=known.find(t=>key(t)===sourceKey);if(!t){addIssue('A listed source is unavailable in the current native account.',sourceKey);return {key:sourceKey,name:'Unavailable listed source',missing:true,exhausted:false};}
  const stockKg=n(t.stockKg),population=n(t.population),captured=n(t.captured),displaced=n(t.displaced),protectedPeople=n(t.protectedPopulation),remainingPeople=population+captured+displaced;
  const exhausted=stockKg===0&&remainingPeople===0;
  if(!exhausted){addIssue(t.disabledReason,sourceKey);if(stockKg>0&&t.kind!=='named'){const access=planetaryWarHarvestAccess(s,id,api);if(!access.ok)addIssue(access.reason||'Current native ground access does not admit this feeding source.',sourceKey);}if(protectedPeople>0)addIssue('Protected residents stay with their native identity owners. Inspect their existing outcome or separate decision; this plan does not choose for them.',sourceKey);
   if(stockKg>n(t.availableStockKg))addIssue('Some recorded food is out of reach or protected. Inspect access and preservation before another order.',sourceKey);
   if(stockKg>0&&stockKg<=1)addIssue('Positive source below one kilogram remains recorded. Inspect the native feeding review; this is not a cleared source.',sourceKey);
   if(captured>0){const disposition=planetaryCustodyDisposition(s,id,t,api);if(disposition.holdPeople>0)addIssue(disposition.reason,sourceKey);}
  }
  return {key:sourceKey,name:t.name,kind:t.kind,id:t.id,stockKg,availableStockKg:n(t.availableStockKg),population,captured,displaced,protectedPeople,remainingPeople,exhausted};
 });
 const fieldOrder=(o,kind,remaining,owned)=>{const target=sourceOf(o,id);if(!o||!relevant(target)||!(remaining>0))return;duties.push({kind,sourceKey:key(target),status:kind==='feeding'&&!o.enabled?'held':'ordered',pending:kind!=='feeding'||!!o.enabled,owned,remainingKg:kind==='feeding'?remaining:undefined,remainingPeople:kind==='processing'?remaining:undefined,reason:b?.lastReason||''});};
 fieldOrder(b?.standingHarvest,'feeding',Math.max(0,n(b?.standingHarvest?.limitKg)-n(b?.standingHarvest?.processedKg)),matches(b?.standingHarvest,record?.harvest,'harvest'));
 fieldOrder(b?.processingOrder,'processing',Math.max(0,n(b?.processingOrder?.requestedPeople)-n(b?.processingOrder?.processedPeople)),matches(b?.processingOrder,record?.processing,'processing'));
 for(const o of rows(s.planetaryWar?.assaults).filter(active)){
  const target=o.strongholdSiteId||o.targetSiteId?{kind:'named',id:o.strongholdSiteId||o.targetSiteId}:o.sourceDomainId?{kind:'native',id:o.sourceDomainId}:{kind:'theater',id:o.targetTheaterId};
  const owned=o.id===record?.operationId;if(!owned&&!relevant(target))continue;
  duties.push({kind:o.kind==='roundup'?'capture':o.objective==='pursuit'?'pursuit':'assault',id:o.id,sourceKey:relevant(target)?key(target):null,status:o.status,pending:true,owned,remainingTravelSeconds:o.status==='deploying'?Math.max(0,n(o.route?.travelSeconds)-n(o.travelProgressSeconds)):o.status==='returning'?Math.max(0,n(o.returnSeconds)-n(o.travelProgressSeconds)):null,requestedPeople:n(o.requestedPeople),capturedPeople:n(o.capturedPeople),remainingAreaKm2:Math.max(0,n(o.areaKm2)-n(o.progressKm2)),reason:o.reason||''});
 }
 for(const t of sources.filter(t=>t.kind==='named')){
  const g=planetaryNamedGarrison(s,t.id),r=rows(s.planetaryMetabolism?.reservations).find(r=>r.id===g.reservationId&&r.status==='reserved');
  if(r){const status=r.garrisonReturnAt!==null?'returning':now(s)<r.garrisonArrivalAt?'travelling':'stationed';
   duties.push({kind:'garrison',id:r.id,sourceKey:t.key,status,pending:status!=='stationed',owned:(record?.garrisonReservationId?r.id===record.garrisonReservationId:t.id===record?.garrisonSiteId)||r.id===record?.returningGarrisonReservationId||rows(m.lastReceipts).some(x=>x.action==='station-garrison'&&x.operationId===r.id),defenseKg:n(r.defenseKg),fuelKg:n(r.fuelKg),supplied:!!g.supplied,remainingTravelSeconds:status==='returning'?Math.max(0,r.garrisonReturnAt-now(s)):status==='travelling'?Math.max(0,r.garrisonArrivalAt-now(s)):null});
   if(r.garrisonSupply)duties.push({kind:'garrison-supply',id:r.id,sourceKey:t.key,status:'travelling',pending:true,owned:false,amountKg:n(r.garrisonSupply.amountKg),remainingTravelSeconds:Math.max(0,r.garrisonSupply.arrivalAt-now(s))});
  }else if(g.defenseKg>0)duties.push({kind:'fixed-garrison',sourceKey:t.key,status:'stationed',pending:false,owned:false,defenseKg:n(g.defenseKg),supplied:!!g.supplied});
  if(!t.exhausted&&t.stockKg+t.remainingPeople>0&&known.find(x=>key(x)===t.key)?.controlled&&!g.supplied&&(!r||now(s)>=r.garrisonArrivalAt&&r.garrisonReturnAt===null))addIssue('This named source needs an arrived, supplied garrison.',t.key);
 }
 for(const sh of rows(s.planetaryMetabolism?.shipments).filter(sh=>sh.status==='travelling')){
  const siteKey=sh.kind==='native-body-supply'?`named:${sh.siteId}`:null,destination=sh.returning?sh.fromId:sh.toId;
  if(siteKey?!keys.has(siteKey):destination!==id)continue;
  const remainingLoadingKg=Math.max(0,n(sh.amountKg)-n(sh.loadedKg));
  duties.push({kind:'cargo',id:sh.id,sourceKey:siteKey,status:remainingLoadingKg>0?'loading':sh.returning?'returning':'travelling',pending:true,owned:false,relation:siteKey?'listed-source':'local-body-supply',material:sh.kind,amountKg:n(sh.amountKg),remainingLoadingKg,remainingTravelSeconds:n(sh.travelRemainingSeconds),reason:sh.reason||''});
 }
 const sourcesExhausted=sources.length>0&&sources.every(t=>t.exhausted),pendingDuties=duties.filter(d=>d.pending),stationedGarrisons=duties.filter(d=>['garrison','fixed-garrison'].includes(d.kind)&&d.status==='stationed');
 const war=warProof||planetaryWarDefeatProof(s);
 if(!sourcesExhausted&&m.enabled){if(nativeTargets(s,id).some(t=>!relevant(t)))addIssue('An existing local order uses a source outside this staged list. Finish or hold that order first.');if(pendingDecision(s))addIssue('Resolve the current moment before new regional commitments.');const gate=planetaryRegionalCleanupAccess(s,id,api);if(!gate.ok)addIssue(gate.reason);if(!b)addIssue('The selected region no longer has an actual field body.');else if(!(b.fuelKg>0))addIssue('The actual local body has no field fuel. New work needs a real local refill.');}
 const phase=m.stopping?'stopping':sourcesExhausted?(pendingDuties.length?'settling':'sources-exhausted'):!m.enabled?'stopped':issues.length?'blocked':pendingDuties.length?'waiting':'awaiting-review';
 const summaries={stopping:'Stopping issued regional work; paid return journeys and supplies still resolve separately.',settling:'The listed source accounts are empty; paid duties or cargo are still pending.','sources-exhausted':'The listed source accounts are empty. Stationed tissue and other world sources remain separate.',stopped:'Regional authorization is stopped. The exact listed remainder and any paid duties are still shown.',blocked:'The listed sources still have unresolved work or decisions. Inspect current blockers and paid duties.',waiting:'Listed source work remains, with paid native duties underway. Orders are not completed outcomes.','awaiting-review':'Listed source work remains. The next standing review still needs to admit and pay its native steps.'};
 return {theaterId:id,phase,summary:summaries[phase],sourcesExhausted,sources,remainingStockKg:sum(sources.map(t=>t.stockKg)),availableStockKg:sum(sources.map(t=>t.availableStockKg)),remainingPeople:sum(sources.map(t=>t.remainingPeople)),protectedPeople:sum(sources.map(t=>t.protectedPeople)),unresolvedSources:sources.filter(t=>!t.exhausted).length,duties,pendingDutyCount:pendingDuties.length,stationedGarrisonCount:stationedGarrisons.length,issues};
}

export function planetaryHarvestOrderView(s,api={},proofs=null) {
 if(proofs?.state!==s)proofs=null;
 const m=order(s),war=proofs?.war||planetaryWarDefeatProof(s),proof=proofs?.remainder||planetaryWorldRemainderProof(s),blockers=outstanding(s,proof).filter(r=>!m?.scope||r.theaterId===m.scope.theaterId),reasons=[...rows(m?.lastReasons),...blockers].filter((r,i,a)=>a.findIndex(x=>x.theaterId===r.theaterId&&x.reason===r.reason)===i).slice(0,MAX_REASONS),remainingStockKg=n(proof.totals?.nativeStockKg),remainingPeople=n(proof.totals?.independentEarthAndTransitPeople),complete=!!s.planetaryInvasion&&war.defeated&&planetaryWorldSourceExhaustion(s,proof).complete&&remainingPeople===0;
 return {regionalProgress:m?.scope?planetaryRegionalCleanupProgress(s,api,war):null,scope:m?.scope?structuredClone(m.scope):null,available:!!s.planetaryInvasion,enabled:!!m?.enabled,stopping:!!m?.stopping,complete,reviewSeconds:PLANETARY_HARVEST_REVIEW_SECONDS,startedAt:m?.startedAt??null,lastReviewAt:m?.lastReviewAt??null,nextReviewAt:m?.nextReviewAt??null,reviewCount:n(m?.reviewCount),commitment:m?.commitment||'expand',lastReason:m?.lastReason||'World harvest is not authorized.',startReason:harvestOrderQuote(s,'planetary-invasion-harvest-start',{},api,proofs?war:null)?.reason||'',remainingStockKg,remainingPeople,escapedOffworldPeople:n(proof.otherLivingOwners?.totals?.escapedOffworldPeople),counters:structuredClone(m?.counters||counts()),reasons,blockers:reasons,lastReceipts:structuredClone(rows(m?.lastReceipts)),nodes:Object.entries(m?.nodes||{}).map(([theaterId,r])=>({theaterId,...structuredClone(r),targetName:r.target?sourcesFor(s,theaterId).find(x=>key(x)===key(r.target))?.name||'Retained local source':null})),description:m?.scope?'Only the staged known source list in this region is authorized. New contacts, preserved source and protected people remain explicit decisions. Each later native step pays its own bill.':'One local source per actual body. Powered ecology and captured-person processing share native capacity. New routes, founding, mutations, protected identity decisions and invasion vessels are not automated.'};
}
export function restorePlanetaryHarvestOrder(raw,s) {
 if(raw==null)return createPlanetaryHarvestOrder(s);const fail=()=>{throw new Error('Invalid planetary world-harvest standing order.');},obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),shape=(x,keys)=>obj(x)&&Object.keys(x).sort().join('|')===keys.split(' ').sort().join('|'),finite=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1e18,time=x=>x===null||finite(x)&&x<=now(s),id=x=>x===null||typeof x==='string'&&x.length>0&&x.length<=200;
 if(!shape(raw,'version enabled stopping startedAt stoppedAt nextReviewAt lastReviewAt reviewCount commitment nodes counters lastReasons lastReceipts lastReason'+(Object.hasOwn(raw,'scope')?' scope':''))||raw.version!==1||typeof raw.enabled!=='boolean'||typeof raw.stopping!=='boolean'||raw.enabled&&raw.stopping||!time(raw.startedAt)||!time(raw.stoppedAt)||!time(raw.lastReviewAt)||!finite(raw.nextReviewAt)||raw.nextReviewAt>now(s)+PLANETARY_HARVEST_REVIEW_SECONDS+EPS||!Number.isSafeInteger(raw.reviewCount)||raw.reviewCount<0||!['expand','resupply','defend'].includes(raw.commitment)||!obj(raw.nodes)||Object.keys(raw.nodes).length>PLANETARY_THEATERS.length||typeof raw.lastReason!=='string'||raw.lastReason.length>2000)fail();
 if(Object.hasOwn(raw,'scope')){const scope=raw.scope;if(!shape(scope,'theaterId sourceKeys')||!planetaryTheaterDefinition(scope.theaterId)||!body(s,scope.theaterId)||!Array.isArray(scope.sourceKeys)||!scope.sourceKeys.length||new Set(scope.sourceKeys).size!==scope.sourceKeys.length||scope.sourceKeys.some(k=>!sourcesFor(s,scope.theaterId).some(t=>key(t)===k&&(t.kind!=='named'||t.discovered))))fail();if(Object.keys(raw.nodes).some(id=>id!==scope.theaterId))fail();}
 if(raw.enabled&&raw.startedAt===null||raw.startedAt===null&&(raw.reviewCount>0||Object.keys(raw.nodes).length)||raw.lastReviewAt!==null&&raw.lastReviewAt<raw.startedAt&&raw.reviewCount===1)fail();
 if(!shape(raw.counters,Object.keys(counts()).join(' '))||Object.values(raw.counters).some(x=>!Number.isSafeInteger(x)||x<0))fail();
 for(const [theaterId,r]of Object.entries(raw.nodes)){if(!planetaryTheaterDefinition(theaterId)||!body(s,theaterId)||!shape(r,'target harvest processing operationId garrisonSiteId lastReason lastAction lastActionAt'+(Object.hasOwn(r,'returningGarrisonSiteId')?' returningGarrisonSiteId returningGarrisonReservationId':'')+(Object.hasOwn(r,'garrisonReservationId')?' garrisonReservationId':''))||!id(r.operationId)||!id(r.garrisonSiteId)||!id(r.lastAction)||!time(r.lastActionAt)||typeof r.lastReason!=='string'||r.lastReason.length>2000)fail();if(r.target){if(!shape(r.target,'kind id')||!sourcesFor(s,theaterId).some(x=>key(x)===key(r.target))||raw.scope&&!raw.scope.sourceKeys.includes(key(r.target)))fail();}for(const type of ['harvest','processing']){const v=r[type];if(!v)continue;if(!shape(v,'startedAt sourceSiteId sourceDomainId amount')||!time(v.startedAt)||v.startedAt===null||!id(v.sourceSiteId)||!id(v.sourceDomainId)||!finite(v.amount)||v.amount<=0||type==='processing'&&!Number.isSafeInteger(v.amount)||v.sourceSiteId&&v.sourceDomainId)fail();const target=sourceOf(v,theaterId);if(!sourcesFor(s,theaterId).some(x=>key(x)===key(target)))fail();}if(r.garrisonSiteId&&!Object.hasOwn(r,'garrisonReservationId')&&rows(s.planetaryMetabolism?.reservations).some(g=>g.operationId?.startsWith(`cleanup-garrison:${raw.startedAt}:${theaterId}:`)))fail();if(r.garrisonSiteId&&(!planetaryTheaterNamedSites(s,theaterId).some(x=>x.siteId===r.garrisonSiteId)||raw.scope&&!raw.scope.sourceKeys.includes('named:'+r.garrisonSiteId)))fail();if(Object.hasOwn(r,'garrisonReservationId')){const g=rows(s.planetaryMetabolism?.reservations).find(g=>g.id===r.garrisonReservationId);if(!id(r.garrisonReservationId)||!g||!r.garrisonSiteId||g.sourceTheaterId!==theaterId||g.garrisonSiteId!==r.garrisonSiteId||g.startedAt<raw.startedAt||g.operationId!==garrisonReceipt(raw.startedAt,theaterId,r.garrisonSiteId,r.garrisonReservationId))fail();}if(Object.hasOwn(r,'returningGarrisonSiteId')){if(!id(r.returningGarrisonSiteId)||!r.returningGarrisonSiteId||r.returningGarrisonSiteId===r.garrisonSiteId||!planetaryTheaterNamedSites(s,theaterId).some(x=>x.siteId===r.returningGarrisonSiteId)||raw.scope&&!raw.scope.sourceKeys.includes('named:'+r.returningGarrisonSiteId))fail();const g=rows(s.planetaryMetabolism?.reservations).find(g=>g.id===r.returningGarrisonReservationId);if(!id(r.returningGarrisonReservationId)||!g||g.garrisonSiteId!==r.returningGarrisonSiteId||g.sourceTheaterId!==theaterId||g.garrisonReturnAt===null||g.startedAt<raw.startedAt||r.returningGarrisonReservationId===r.garrisonReservationId||g.operationId!==garrisonReceipt(raw.startedAt,theaterId,r.returningGarrisonSiteId,r.returningGarrisonReservationId))fail();}}
 if(!Array.isArray(raw.lastReasons)||raw.lastReasons.length>MAX_REASONS||raw.lastReasons.some(r=>!shape(r,'theaterId reason')||r.theaterId!==null&&!planetaryTheaterDefinition(r.theaterId)||typeof r.reason!=='string'||r.reason.length>1000))fail();
 if(!Array.isArray(raw.lastReceipts)||raw.lastReceipts.length>MAX_RECEIPTS)fail();for(const r of raw.lastReceipts)if(!shape(r,'at theaterId action operationId costKg people amountKg')||!time(r.at)||r.at===null||r.theaterId!==null&&!planetaryTheaterDefinition(r.theaterId)||!id(r.action)||r.action===null||!id(r.operationId)||![r.costKg,r.people,r.amountKg].every(finite)||!Number.isSafeInteger(r.people))fail();return structuredClone(raw);
}
