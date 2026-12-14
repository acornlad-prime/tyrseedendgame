import {loseFoodSourceCondition} from './food-vulnerability.js';
import {planetarySectorTerminalSource,planetarySectorMaterialAvailable,planetarySectorAvailablePeople,planetarySectorSourceLimit,recordPlanetarySectorMaterial,recordPlanetarySectorPeople,planetarySectorControlLimit,recordPlanetarySectorControl} from './planetary-sectors.js';
import {beginHungerDomainAreaArithmetic,addHungerDomainArea} from './hunger-domain-area-arithmetic.js';
import {beginHungerDomainSourceArithmetic,addHungerDomainSourceAmount,hungerDomainSourceArithmeticValid} from './hunger-domain-source-arithmetic.js';
import {beginPlanetarySourceArithmetic,addPlanetarySourceAmount,planetarySourceArithmeticValid} from './planetary-source-arithmetic.js';
import { earthDomainsForState, earthDomainForState, earthSiteForState } from './earth-setting.js';
import { PLANETARY_THEATERS, PLANETARY_THEATER_PROFILE, planetaryTheaterDefinition, PLANETARY_NAMED_SITE_THEATERS } from './planetary-theater-content.js';
import { regionalTransportCapturableArrivals, regionalTransportCaptureArrivals } from './regional-transport.js';
import { recordLifeAccountOutcome } from './life-account.js';
import { settlementPlanetaryCaptureQuote, settlementPlanetaryCaptureCommit } from './settlement-identity.js';
import { daughterAt } from './governance.js';
import { nativeNamedHouseholdPopulation, householdIndependentMembers, namedHouseholdPlanetaryCaptureQuote, namedHouseholdPlanetaryCaptureCommit, namedHouseholdPlanetaryCustodyOutcome } from './named-household-identity.js';
import { hungerIncorporationNativePopulation, hungerIncorporationTransportReserved } from './hunger-incorporation.js';
import { hungerBiosphereRecordHarvest, planetaryAreaTolerance } from './hunger-biosphere.js';
import { livingPlanetAvailableFeedstock, livingPlanetRecordHarvest } from './living-planet.js';
import { livingPlanetDomainEffects } from './living-planet-domain-effects.js';

const EPS=1e-7, sum=xs=>xs.reduce((a,b)=>a+b,0), finite=n=>Number.isFinite(n)&&n>=0;
const good=(extra={})=>({ok:true,message:'',...extra}), bad=message=>({ok:false,message,amountKg:0,people:0});
const density=s=>s.hungerDomains?.stockProfile==='compressed-v040'?1000:2000000;
const safeId=x=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,159}$/.test(x);
const near=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=Math.max(EPS,Math.abs(a)*Number.EPSILON*64,Math.abs(b)*Number.EPSILON*64);
const sourceKinds=['population','captured','displaced'], outcomeKinds=['capture','kill','consume','evacuate','incorporate'];
const flowBlank=()=>Object.fromEntries(sourceKinds.map(k=>[k,Object.fromEntries(outcomeKinds.map(o=>[o,0]))]));
const domainRows=(s,id)=>Object.values(s.planetaryTheaters?.theaters||{}).filter(r=>r.domainId===id);
const kinds=Object.freeze({capture:'captured-living',kill:'destroyed',consume:'consumed',evacuate:'evacuated',incorporate:'unified-living'});
const existingScale=(s,id)=>s.planetaryScale?.domains?.[id]||{withdrawnKg:0,renewedKg:0,populationDelta:0};
function sourceSnapshot(s,d){
 const jobs=(s.hungerDomains.jobs||[]).filter(j=>j.domainId===d.id).map(j=>({id:j.id,affectedArea:j.affectedArea,lockedArea:['survey','foothold','working','returning'].includes(j.status)?j.targetArea:j.affectedArea,materialConsumed:j.materialConsumed,residentsLost:j.residentsLost}));
 const scale={...existingScale(s,d.id),areaKm2:sum((s.planetaryScale?.districts||[]).filter(x=>x.domainId===d.id).map(x=>x.targetAreaKm2))};
 const r=s.hungerDomains.domains[d.id],excludedAreaKm2=Math.min(d.areaKm2,sum(jobs.map(j=>j.lockedArea))+Math.max(scale.areaKm2,Math.max(0,scale.withdrawnKg-scale.renewedKg)/(d.nativeFraction*density(s)))),pastDestroyedArea=sum(jobs.filter(j=>['harvest','convert'].includes(s.hungerDomains.jobs.find(x=>x.id===j.id)?.mode)).map(j=>j.affectedArea));
 const retainedStockKg=Math.min(r.stock,Math.max(0,(excludedAreaKm2-pastDestroyedArea)*d.nativeFraction*density(s)-Math.max(0,scale.withdrawnKg-scale.renewedKg)));
 const protectedPopulationAtPromotion=Math.min(r.population,sum((s.domainUnification?.jobs||[]).filter(j=>j.domainId===d.id&&j.kind==='unify'&&j.status==='building').map(j=>j.count-j.processed))+sum((s.regionalTransport?.orders||[]).filter(o=>o.fromId===`domain:${d.id}`&&o.loading).map(o=>o.loading.people))+(s.regionalTransport?.arrivals?.[`domain:${d.id}`]||0));
 const retainedPopulation=Math.min(r.population,Math.max(protectedPopulationAtPromotion,Math.ceil(r.initialPopulation*excludedAreaKm2/d.areaKm2)-sum(jobs.map(j=>j.residentsLost))+Math.max(0,scale.populationDelta)));
 return {areaKm2:d.areaKm2-excludedAreaKm2,initialStockKg:Math.max(0,r.stock-retainedStockKg),initialPopulation:r.population-retainedPopulation,excludedAreaKm2,retainedStockKg,retainedPopulation,protectedPopulationAtPromotion,jobs,scale};
}
function partition(b,definitions){
 const aw=sum(definitions.map(d=>d.areaWeight)),sw=sum(definitions.map(d=>d.areaWeight*d.ecologicalWeight)),pw=sum(definitions.map(d=>d.populationWeight));let area=0,stock=0,people=0;
 return definitions.map((d,i)=>{const last=i===definitions.length-1,initialAreaKm2=last?b.areaKm2-area:b.areaKm2*d.areaWeight/aw,initialStockKg=last?b.initialStockKg-stock:b.initialStockKg*d.areaWeight*d.ecologicalWeight/sw,initialPopulation=last?b.initialPopulation-people:Math.floor(pw?b.initialPopulation*d.populationWeight/pw:0);area+=initialAreaKm2;stock+=initialStockKg;people+=initialPopulation;return {id:d.id,domainId:d.domainId,initialAreaKm2,initialStockKg,initialPopulation,stockKg:initialStockKg,population:initialPopulation,withdrawnKg:0,harvestedKg:0,convertedKg:0,scorchedKg:0,consumedAreaKm2:0,convertedAreaKm2:0,controlledAreaKm2:0,captured:0,displaced:0,killed:0,consumed:0,incorporated:0,evacuated:0,captureTotal:0,arrivals:0,outcomes:Object.fromEntries(outcomeKinds.map(k=>[k,0])),flows:flowBlank(),evacuationRoutes:{},materialEvents:0,personEvents:0,lastMaterialAt:null,lastPeopleAt:null};});
}
/** Explicit promotion only. Existing fronts, their paid future tracts and
 * named-site administrative populations remain outside these accounts. */
export function ensurePlanetaryTheaters(s){
 if(s.planetaryTheaters)return good({state:s.planetaryTheaters,created:false});
 if(!s.hungerDomains?.domains||!s.lifeAccount||!s.hungerBiosphere?.domains)return bad('Restore the existing Earth source, biosphere and life accounts first.');
 if((s.campaign?.act||1)<4||!s.discoveries?.includes('planetary_metabolism'))return bad('Planetary metabolism and the planetary campaign are not yet available.');
 const domains={},theaters={};
 for(const d of earthDomainsForState(s)){const b=sourceSnapshot(s,d);domains[d.id]=b;for(const r of partition(b,PLANETARY_THEATERS.filter(x=>x.domainId===d.id)))theaters[r.id]=r;}
 const state={version:2,profile:PLANETARY_THEATER_PROFILE,promotedAt:s.elapsed||0,serial:0,domains,theaters,namedSites:{},nativeRemainders:{},history:[]};
 s.planetaryTheaters=state;for(const t of s.sites||[])if(PLANETARY_NAMED_SITE_THEATERS[t.id]&&nativeNamedControl(s,t)){const r=namedBlank(s,t);r.controlled=true;r.controlOrigin='native';r.controlOperationId=`native-control:${t.id}`;state.namedSites[t.id]=r;}return good({state,created:true});
}
/** All returned figures are projections, NOT additional stores. populationDelta
 * and residentsLost are ALREADY reflected live in hungerDomains. Use the former
 * only when reconstructing that native owner's census during save validation. */
export function planetaryTheaterDomainTotals(s,id){
 const rs=domainRows(s,id),native=s.planetaryTheaters?.nativeRemainders?.[id],total=k=>sum(rs.map(r=>r[k]||0));
 return {stockKg:total('stockKg'),withdrawnKg:total('withdrawnKg')+(native?.withdrawnKg||0),theaterWithdrawnKg:total('withdrawnKg'),initialAreaKm2:total('initialAreaKm2'),consumedAreaKm2:total('consumedAreaKm2')+(native?.consumedAreaKm2||0),convertedAreaKm2:total('convertedAreaKm2'),population:total('population'),populationDelta:total('population')-total('initialPopulation')-(native?.populationWithdrawn||0),residentsLost:total('killed')+total('consumed')+(native?.killed||0)+(native?.consumed||0),captured:total('captured')+(native?.captured||0),displaced:total('displaced')+(native?.displaced||0)};
}
function receipt(s,r,kind,extra){const m=s.planetaryTheaters,x={id:`theater-${++m.serial}`,theaterId:r.id,domainId:r.domainId,kind,at:s.elapsed||0,...extra};m.history.push(x);if(m.history.length>96)m.history.splice(0,m.history.length-96);return x;}
function observeDomain(s,id){const r=s.hungerDomains.domains[id],b=s.hungerBiosphere.domains[id];r.surveyedAt??=s.elapsed||0;b.surveyedAt??=r.surveyedAt;}
/** The original exhausted, fully secured surface boundary. Zero stock is
 * also exhausted, but this predicate never supplies material or work. */
export function planetaryTheaterTerminalSurface(r){
 if(!r||!(r.initialAreaKm2>0)||!(r.initialStockKg>0)||!finite(r.stockKg))return false;
 const kgPerKm2=r.initialStockKg/r.initialAreaKm2,areaTolerance=planetaryAreaTolerance(r.initialAreaKm2);
 return r.stockKg/kgPerKm2<=areaTolerance&&Math.max(0,r.initialAreaKm2-r.consumedAreaKm2-r.convertedAreaKm2)<=areaTolerance&&r.controlledAreaKm2+areaTolerance>=r.initialAreaKm2;
}
/** A frozen positive stock offset can explain actual remaining kg on an
 * exhausted surface, but cannot supply extra land or a nonexistent native kg.
 * Both owners must still pass their canonical conservation checks. */
export function planetaryTheaterTerminalResidueKg(s,id){
 const r=s.planetaryTheaters?.theaters?.[id];if(!r||!(r.stockKg>0)||!(r.initialAreaKm2>0)||!(r.initialStockKg>0)||!s.hungerDomains?.domains?.[r.domainId]||!s.hungerBiosphere?.domains?.[r.domainId])return 0;
 const tolerance=planetaryAreaTolerance(r.initialAreaKm2),frozen=r.arithmetic?.offsets?.stockKg>0&&r.stockKg<=r.arithmetic.offsets.stockKg&&r.stockKg+r.withdrawnKg-r.initialStockKg===r.arithmetic.offsets.stockKg&&planetarySourceArithmeticValid(r)&&hungerDomainSourceArithmeticValid(s,r.domainId)&&Math.max(0,r.initialAreaKm2-r.consumedAreaKm2-r.convertedAreaKm2)<=tolerance&&r.controlledAreaKm2+tolerance>=r.initialAreaKm2;
 const sectorTerminal=planetarySectorTerminalSource(s,id),sectorProven=sectorTerminal&&r.stockKg<=sectorTerminal.stockKg&&planetarySourceArithmeticValid(r)&&hungerDomainSourceArithmeticValid(s,r.domainId)&&r.controlledAreaKm2+tolerance>=r.initialAreaKm2;
 return planetaryTheaterTerminalSurface(r)||frozen||sectorProven?Math.min(r.stockKg,livingPlanetDomainEffects(s,r.domainId).availableStock):0;
}
/** Stop only unavailable terminal traces already inside the existing ending
 * resolution. This is a read-only classification, not a debit or a correction.
 * Protected/temporarily inaccessible real material must remain resumable. */
export function planetaryTheaterUnavailableTerminalReason(s,id){
 const r=s.planetaryTheaters?.theaters?.[id],native=s.hungerDomains?.domains?.[r?.domainId];
 if(!r||!native||!(r.stockKg>0)||r.stockKg>Math.max(1,64*Number.EPSILON*r.initialStockKg)||!planetaryTheaterTerminalSurface(r)||!planetarySourceArithmeticValid(r)||!hungerDomainSourceArithmeticValid(s,r.domainId))return '';
 const sectors=planetarySectorTerminalSource(s,id);
 return native.stock===0||sectors?.stockKg===0?'Only a recorded rounding residue remains; no executable ecological source is available. No additional material was harvested.':'';
}
/** Exact native-source debit. Yield, military permission, territorial reach and
 * population outcomes belong to their callers and are NEVER inferred here. */
export function withdrawPlanetaryTheaterMaterial(s,id,requestedKg,{kind='harvest',sourceId='planetary',maxAreaKm2=Infinity,sectorIds=null,sectorControlledOnly=false}={}){
 const r=s.planetaryTheaters?.theaters?.[id];if(!r)return bad('Promote an existing geographic account before withdrawing its source.');
 if(!['harvest','convert','scorch'].includes(kind)||!finite(requestedKg)||!safeId(sourceId)||!(maxAreaKm2===Infinity||finite(maxAreaKm2)))return bad('Choose a finite native-source amount, known outcome and valid source receipt.');
 const native=s.hungerDomains?.domains?.[r.domainId],b=s.hungerBiosphere?.domains?.[r.domainId];if(!native||!b)return bad('The original native source owner is unavailable.');
 const kgPerKm2=r.initialAreaKm2>0?r.initialStockKg/r.initialAreaKm2:0;
 const protectedStock=livingPlanetDomainEffects(s,r.domainId).protectedStock;
 const remainingAreaKm2=Math.max(0,r.initialAreaKm2-r.consumedAreaKm2-r.convertedAreaKm2);
 // At a fully secured exhausted surface, rounding may leave real fractional kg
 // in the stock owner. Processing those exact kg is still paid by the caller;
 // no second habitat loss or material reset occurs. Unsecured ground is never
 // unlocked by this terminal tolerance, even when the caller passes a zero cap.
 const terminalResidue=planetaryTheaterTerminalResidueKg(s,id)>0;
 const sourceStockBefore=r.stockKg,amountKg=Math.min(requestedKg,planetarySectorMaterialAvailable(s,id,sectorIds,sectorControlledOnly),r.stockKg,Math.max(0,native.stock-protectedStock),terminalResidue?r.stockKg:kgPerKm2*maxAreaKm2);
 if(!(amountKg>0)||!(kgPerKm2>0))return good({amountKg:0,areaKm2:0,receipt:null});
 if(r.stockKg-amountKg===r.stockKg||native.stock-amountKg===native.stock)return good({amountKg:0,areaKm2:0,receipt:null,message:'Combine this sub-precision request into a representable source debit.'});
 const areaKm2=Math.min(remainingAreaKm2,amountKg/kgPerKm2);
 if(!(areaKm2>0)&&!terminalResidue)return good({amountKg:0,areaKm2:0,receipt:null});
 beginHungerDomainAreaArithmetic(s,r.domainId);beginHungerDomainSourceArithmetic(s,r.domainId);beginPlanetarySourceArithmetic(r);addPlanetarySourceAmount(r,'withdrawnKg',amountKg);addPlanetarySourceAmount(r,`${kind==='harvest'?'harvested':kind==='convert'?'converted':'scorched'}Kg`,amountKg);addPlanetarySourceAmount(r,'stockKg',-amountKg);
 const areaKey=kind==='convert'?'convertedAreaKm2':'consumedAreaKm2',nativeAreaKey=kind==='convert'?'convertedArea':'consumedArea';addPlanetarySourceAmount(r,areaKey,areaKm2);addHungerDomainArea(s,r.domainId,nativeAreaKey,areaKm2);addHungerDomainArea(s,r.domainId,'bio:'+nativeAreaKey,areaKm2);b.lastChangedAt=s.elapsed||0;observeDomain(s,r.domainId);
 // The current balance must debit even below the precision of a huge historic total.
 addHungerDomainSourceAmount(s,r.domainId,'stock',-amountKg);
 const sectorSlices=recordPlanetarySectorMaterial(s,id,sourceId,amountKg,areaKm2,kind,sectorIds,sectorControlledOnly);if(kind==='scorch'||kind==='convert'){if(sectorSlices.length)for(const slice of sectorSlices)loseFoodSourceCondition(s,`theater:${id}:ecology:${slice.sectorId}`,slice.amountKg,slice.stockBeforeKg);else loseFoodSourceCondition(s,`theater:${id}:ecology`,amountKg,sourceStockBefore);}r.materialEvents++;r.lastMaterialAt=s.elapsed||0;return good({amountKg,areaKm2,sectorSlices,receipt:receipt(s,r,kind,{sourceId,amountKg,areaKm2})});
}
/** Conventional crews and passengers are claims on their existing living pool,
 * never another census. Only their exact military owner may debit its claim. */
export function planetaryTheaterAvailablePeople(s,id,{source='population',sourceId=null}={}){
 const r=s.planetaryTheaters?.theaters?.[id];if(!r||!sourceKinds.includes(source))return 0;
 const formations=(s.planetaryWar?.formations||[]).filter(f=>['active','moving'].includes(f.status)&&f.id!==sourceId);
 const reserved=source==='population'?sum(formations.filter(f=>f.populationTheaterId===id&&!(f.transitPeople>0)).map(f=>f.personnel||0)):source==='displaced'?sum(formations.filter(f=>f.status==='moving'&&(f.transitSourceTheaterId||f.populationTheaterId)===id).map(f=>f.transitPeople||0)):0;
 return Math.max(0,r[source]-reserved);
}
/** Captives/displaced people are living pools, not material. Evacuation to an
 * actual target moves the census immediately; without a target it creates one
 * displaced pool and does not also populate another theater or transit owner. */
export function transferPlanetaryTheaterPeople(s,id,count,{kind,source='population',targetId=null,sourceId='planetary'}={}){
 const m=s.planetaryTheaters,r=m?.theaters?.[id],target=targetId?m?.theaters?.[targetId]:null;
 if(!r||!outcomeKinds.includes(kind)||!sourceKinds.includes(source)||!Number.isSafeInteger(count)||count<0||!safeId(sourceId)||kind==='capture'&&source==='captured'||kind==='incorporate'&&source!=='captured'||targetId&&(kind!=='evacuate'||!target||targetId===id&&source==='population')||kind==='evacuate'&&source==='displaced'&&!targetId)return bad('Choose a valid person transfer between distinct, existing geographic pools.');
 const people=Math.min(count,source==='population'?planetarySectorAvailablePeople(s,id,sourceId):Infinity,planetaryTheaterAvailablePeople(s,id,{source,sourceId}));if(!people)return good({people:0,receipt:null});
 const next={...r,outcomes:{...r.outcomes},flows:{...r.flows,[source]:{...r.flows[source]}},evacuationRoutes:{...r.evacuationRoutes}},nextTarget=target===r?next:target?{...target}:null;
 next[source]-=people;next.flows[source][kind]+=people;next.outcomes[kind]+=people;
 if(kind==='capture'){next.captured+=people;next.captureTotal+=people;}
 if(kind==='kill')next.killed+=people;if(kind==='consume')next.consumed+=people;if(kind==='incorporate')next.incorporated+=people;
 if(kind==='evacuate'){next.evacuated+=people;const route=`${source}:${targetId||'displaced'}`;next.evacuationRoutes[route]=(next.evacuationRoutes[route]||0)+people;if(nextTarget){nextTarget.population+=people;nextTarget.arrivals+=people;}else next.displaced+=people;}
 next.personEvents++;next.lastPeopleAt=s.elapsed||0;
 const candidate={...s,planetaryTheaters:{...m,theaters:{...m.theaters,[id]:next,...(target?{[targetId]:nextTarget}:{})}}};
 const event={sourceSystem:'planetary-theaters',sourceId:`${id}.${kind}`,eventId:`${kind}-${next.outcomes[kind]}`,at:s.elapsed||0,siteId:null,domainId:r.domainId,outcome:kinds[kind],people,coercive:kind!=='evacuate',legacyLossRef:null};
 const recorded=recordLifeAccountOutcome(candidate,event);if(!recorded.ok)return bad(recorded.message);
 Object.assign(r,next);if(target)Object.assign(target,nextTarget);s.lifeAccount=candidate.lifeAccount;
 if(source==='population'){s.hungerDomains.domains[r.domainId].population-=people;recordPlanetarySectorPeople(s,id,sourceId,-people);}
 if(target){s.hungerDomains.domains[target.domainId].population+=people;recordPlanetarySectorPeople(s,targetId,sourceId,people);}
 if(['kill','consume'].includes(kind))s.hungerDomains.domains[r.domainId].residentsLost+=people;
 return good({people,receipt:receipt(s,r,kind,{sourceId,source,targetId,people,lifeEventId:event.eventId})});
}
/** Control is a geographic status, not biomass, population, or native damage.
 * Signed changes support real human recapture after defeating the garrison. */
export function controlPlanetaryTheaterArea(s,id,delta,{sourceId='planetary'}={}){
 const r=s.planetaryTheaters?.theaters?.[id];if(!r||!Number.isFinite(delta)||!safeId(sourceId))return bad('Choose a real theater and finite controlled-area change.');
 delta=planetarySectorControlLimit(s,id,sourceId,delta);const before=r.controlledAreaKm2;r.controlledAreaKm2=Math.max(0,Math.min(r.initialAreaKm2,before+delta));const areaKm2=r.controlledAreaKm2-before;
 recordPlanetarySectorControl(s,id,sourceId,areaKm2);return good({areaKm2,controlledAreaKm2:r.controlledAreaKm2,receipt:areaKm2?receipt(s,r,'control',{sourceId,areaKm2}):null});
}
export function planetaryTheaterRecords(s){return PLANETARY_THEATERS.map(d=>{const r=s.planetaryTheaters?.theaters?.[d.id],domain=earthDomainForState(s,d.domainId);return {...d,...(r||{}),continent:domain?.continent,marine:!domain?.terrestrial,gatewaySiteIds:domain?.gatewaySiteIds||[],neighbors:d.neighborIds,areaKm2:r?.initialAreaKm2||0,independentPopulation:r?.population||0,known:!!r&&(s.hungerDomains?.domains?.[d.domainId]?.surveyedAt!=null||r.personEvents>0),nativeIntegrity:r&&r.initialAreaKm2?Math.max(0,1-(r.consumedAreaKm2+r.convertedAreaKm2)/r.initialAreaKm2):1};});}
export function planetaryTheatersView(s){const records=planetaryTheaterRecords(s),rs=Object.values(s.planetaryTheaters?.theaters||{}),total=k=>sum(rs.map(r=>r[k]));return {active:!!s.planetaryTheaters,promotedAt:s.planetaryTheaters?.promotedAt??null,theaters:records,population:total('population'),captured:total('captured'),displaced:total('displaced'),killed:total('killed'),consumed:total('consumed'),incorporated:total('incorporated'),stockKg:total('stockKg'),withdrawnKg:total('withdrawnKg'),areaKm2:total('initialAreaKm2'),consumedAreaKm2:total('consumedAreaKm2'),convertedAreaKm2:total('convertedAreaKm2'),controlledAreaKm2:total('controlledAreaKm2'),nativeRemainders:earthDomainsForState(s).map(d=>planetaryNativeRemainderView(s,d.id)),nativeCaptured:sum(Object.values(s.planetaryTheaters?.nativeRemainders||{}).map(r=>r.captured)),nativeDisplaced:sum(Object.values(s.planetaryTheaters?.nativeRemainders||{}).map(r=>r.displaced)),namedSites:planetaryTheaterNamedSites(s),namedCaptured:sum(Object.values(s.planetaryTheaters?.namedSites||{}).map(r=>r.captured)),namedDisplaced:sum(Object.values(s.planetaryTheaters?.namedSites||{}).map(r=>r.displaced)),history:[...(s.planetaryTheaters?.history||[])],scope:'Partitions of the current uncommitted Earth remainder. Earlier paid fronts, named residents and named contact grounds remain in their original accounts.'};}
export const planetaryTheaterView=planetaryTheatersView;

/** Validation never re-promotes, resets a partition, or grants current-save
 * source changes to a legacy checkpoint. Native owner validation runs as well. */
export function restorePlanetaryTheaters(raw,s){
 if(raw==null)return null;const fail=()=>{throw new Error('Planetary theater memory is malformed or its source conservation proof does not balance.');},num=(n,max=1e15)=>{if(!finite(n)||n>max)fail();},integer=n=>{num(n,1e12);if(!Number.isSafeInteger(n))fail();},eq=(a,b)=>{if(!near(a,b))fail();};
 if(raw.version===1){raw=structuredClone(raw);for(const r of [...Object.values(raw.theaters||{}),...Object.values(raw.namedSites||{}),...Object.values(raw.nativeRemainders||{})]){if(Object.hasOwn(r,'incorporated')||Object.hasOwn(r.outcomes||{},'incorporate')||sourceKinds.some(k=>Object.hasOwn(r.flows?.[k]||{},'incorporate')))fail();r.incorporated=0;r.outcomes.incorporate=0;for(const k of sourceKinds)r.flows[k].incorporate=0;}raw.version=2;}
 if(raw.version!==2||raw.profile!==PLANETARY_THEATER_PROFILE||!finite(raw.promotedAt)||raw.promotedAt>s.elapsed||!Number.isSafeInteger(raw.serial)||raw.serial<0||!Array.isArray(raw.history)||raw.history.length>96||Object.keys(raw.theaters||{}).sort().join()!==PLANETARY_THEATERS.map(d=>d.id).sort().join())fail();
 const shape=(x,keys)=>{if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join()!==[...keys].sort().join())fail();};shape(raw,['version','profile','promotedAt','serial','domains','theaters','namedSites','nativeRemainders','history']);
 const state={...s,planetaryTheaters:raw};
 for(const e of s.lifeAccount?.receipts||[])if(['planetary-theaters','planetary-named','planetary-remainder'].includes(e.sourceSystem))fail();
 for(const a of s.lifeAccount?.sourceRanges||[]){if(!['planetary-theaters','planetary-named','planetary-remainder'].includes(a.sourceSystem))continue;const [id,kind,...extra]=a.sourceId.split('.'),owner=a.sourceSystem==='planetary-theaters'?raw.theaters[id]:a.sourceSystem==='planetary-remainder'?raw.nativeRemainders?.[id]:raw.namedSites?.[id];if(extra.length||!owner||kinds[kind]!==a.outcome||a.kind!==kind||a.coercive!==(kind!=='evacuate')||(a.sourceSystem!=='planetary-named'?a.siteId!==null||a.domainId!==owner.domainId:a.siteId!==id||a.domainId!==null))fail();}

 for(const d of earthDomainsForState(s)){
  const b=raw.domains?.[d.id],owner=s.hungerDomains?.domains?.[d.id];if(!b||!owner||!Array.isArray(b.jobs)||b.jobs.length>1024)fail();shape(b,['areaKm2','initialStockKg','initialPopulation','excludedAreaKm2','retainedStockKg','retainedPopulation','protectedPopulationAtPromotion','jobs','scale']);
  for(const k of ['areaKm2','initialStockKg','initialPopulation','excludedAreaKm2','retainedStockKg','retainedPopulation'])num(b[k]);integer(b.initialPopulation);integer(b.retainedPopulation);integer(b.protectedPopulationAtPromotion);
  const seen=new Set();for(const x of b.jobs){shape(x,['id','affectedArea','lockedArea','materialConsumed','residentsLost']);const j=s.hungerDomains.jobs.find(j=>j.id===x.id);if(!j||j.domainId!==d.id||seen.has(x.id)||j.startedAt>raw.promotedAt)fail();seen.add(x.id);for(const k of ['affectedArea','lockedArea','materialConsumed','residentsLost'])num(x[k]);if(x.affectedArea>j.affectedArea+EPS||x.lockedArea+EPS<x.affectedArea||x.lockedArea>j.targetArea+EPS||x.materialConsumed>j.materialConsumed+Math.max(EPS,j.materialConsumed*1e-13)||x.residentsLost>j.residentsLost)fail();eq(x.materialConsumed,['harvest','convert'].includes(j.mode)?x.affectedArea*d.nativeFraction*density(s):0);eq(x.residentsLost,['harvest','convert'].includes(j.mode)?Math.floor(owner.initialPopulation*x.affectedArea/d.areaKm2):0);}
  if(s.hungerDomains.jobs.some(j=>j.domainId===d.id&&j.startedAt<=raw.promotedAt&&!seen.has(j.id)))fail();
  const sc=b.scale,current=existingScale(s,d.id);if(!sc||!Number.isSafeInteger(sc.populationDelta))fail();shape(sc,['withdrawnKg','renewedKg','populationDelta','areaKm2']);for(const k of ['withdrawnKg','renewedKg','areaKm2'])num(sc[k]);if(sc.withdrawnKg>current.withdrawnKg+EPS||sc.renewedKg>current.renewedKg+EPS)fail();
  eq(b.excludedAreaKm2,Math.min(d.areaKm2,sum(b.jobs.map(j=>j.lockedArea))+Math.max(sc.areaKm2,Math.max(0,sc.withdrawnKg-sc.renewedKg)/(d.nativeFraction*density(s)))));eq(b.areaKm2+b.excludedAreaKm2,d.areaKm2);
  const sourceStock=owner.initialStock+sc.renewedKg-sc.withdrawnKg-sum(b.jobs.map(j=>j.materialConsumed)),sourcePopulation=owner.initialPopulation+sc.populationDelta-sum(b.jobs.map(j=>j.residentsLost));eq(b.initialStockKg+b.retainedStockKg,sourceStock);eq(b.initialPopulation+b.retainedPopulation,sourcePopulation);
  const pastDestroyedArea=sum(b.jobs.filter(j=>['harvest','convert'].includes(s.hungerDomains.jobs.find(x=>x.id===j.id)?.mode)).map(j=>j.affectedArea));eq(b.retainedStockKg,Math.min(sourceStock,Math.max(0,(b.excludedAreaKm2-pastDestroyedArea)*d.nativeFraction*density(s)-Math.max(0,sc.withdrawnKg-sc.renewedKg))));if(b.protectedPopulationAtPromotion>sourcePopulation)fail();eq(b.retainedPopulation,Math.min(sourcePopulation,Math.max(b.protectedPopulationAtPromotion,Math.ceil(owner.initialPopulation*b.excludedAreaKm2/d.areaKm2)-sum(b.jobs.map(j=>j.residentsLost))+Math.max(0,sc.populationDelta))));
  for(const expected of partition(b,PLANETARY_THEATERS.filter(x=>x.domainId===d.id))){const r=raw.theaters[expected.id];shape(r,[...Object.keys(expected),...(r.arithmetic===undefined?[]:['arithmetic'])]);shape(r.flows,sourceKinds);shape(r.outcomes,outcomeKinds);for(const source of sourceKinds)shape(r.flows[source],outcomeKinds);if(r.id!==expected.id||r.domainId!==d.id)fail();for(const k of ['initialAreaKm2','initialStockKg','initialPopulation'])eq(r[k],expected[k]);for(const k of ['stockKg','withdrawnKg','harvestedKg','convertedKg','scorchedKg','consumedAreaKm2','convertedAreaKm2','controlledAreaKm2'])num(r[k]);if((r.withdrawnKg>0)!==(r.materialEvents>0))fail();for(const k of ['population','captured','displaced','killed','consumed','incorporated','evacuated','captureTotal','arrivals','personEvents','materialEvents'])integer(r[k]);if(!planetarySourceArithmeticValid(r))fail();if(r.consumedAreaKm2+r.convertedAreaKm2>r.initialAreaKm2+planetaryAreaTolerance(r.initialAreaKm2)||r.controlledAreaKm2>r.initialAreaKm2+planetaryAreaTolerance(r.initialAreaKm2))fail();
   for(const source of sourceKinds){if(!r.flows?.[source])fail();for(const k of outcomeKinds)integer(r.flows[source][k]);}if(r.flows.population.incorporate||r.flows.displaced.incorporate||r.flows.captured.capture)fail();
   for(const k of outcomeKinds){integer(r.outcomes?.[k]);eq(r.outcomes[k],sum(sourceKinds.map(source=>r.flows[source][k])));const range=(s.lifeAccount?.sourceRanges||[]).find(x=>x.sourceSystem==='planetary-theaters'&&x.sourceId===`${r.id}.${k}`);eq(r.outcomes[k],range?.people||0);}
   eq(r.personEvents,sum((s.lifeAccount?.sourceRanges||[]).filter(a=>a.sourceSystem==='planetary-theaters'&&a.sourceId.startsWith(`${r.id}.`)).map(a=>a.eventCount)));eq(r.captureTotal,r.outcomes.capture);eq(r.killed,r.outcomes.kill);eq(r.consumed,r.outcomes.consume);eq(r.incorporated,r.outcomes.incorporate);eq(r.evacuated,r.outcomes.evacuate);eq(r.population,r.initialPopulation+r.arrivals-sum(Object.values(r.flows.population)));eq(r.captured,r.captureTotal-sum(Object.values(r.flows.captured)));
   let displaced=0;const departures={population:0,captured:0,displaced:0};if(!r.evacuationRoutes||Object.keys(r.evacuationRoutes).length>3*29)fail();for(const [key,n]of Object.entries(r.evacuationRoutes)){integer(n);const [source,target]=key.split(':');if(!sourceKinds.includes(source)||target!=='displaced'&&!raw.theaters[target]||source==='displaced'&&target==='displaced'||target===r.id&&source==='population')fail();departures[source]+=n;if(target==='displaced')displaced+=n;}
   for(const source of sourceKinds)eq(departures[source],r.flows[source].evacuate);eq(r.displaced,displaced-sum(Object.values(r.flows.displaced)));eq(r.arrivals,sum(Object.values(raw.theaters).flatMap(t=>Object.entries(t.evacuationRoutes||{}).filter(([key])=>key.split(':')[1]===r.id).map(([,n])=>n))));
   for(const [events,key]of [[r.materialEvents,'lastMaterialAt'],[r.personEvents,'lastPeopleAt']])if(events===0?r[key]!==null:!finite(r[key])||r[key]<raw.promotedAt||r[key]>s.elapsed)fail();
  }
  const totals=planetaryTheaterDomainTotals(state,d.id);
  // Each remaining stock is a subtraction from a large, independently checked
  // original budget. Bound only this cross-owner comparison by those operands,
  // not by the near-zero remainder. Both independently accumulated accounts use
  // the same 64-ulp bound as their source equations, not a single subtraction.
  // Do not rewrite or credit either balance.
  const cancellationTolerance=Math.max(EPS,64*Number.EPSILON*(owner.initialStock+b.initialStockKg));
  // Compare the already-validated owners after removing their frozen arithmetic
  // discrepancies, not by treating those discrepancies as newly available food.
  const nativeOffset=owner.stockArithmetic?.offset||0,theaterOffset=sum(domainRows(state,d.id).map(r=>r.arithmetic?.offsets.stockKg||0));
  if(owner.stock-nativeOffset+cancellationTolerance<totals.stockKg-theaterOffset||owner.population<totals.population)fail();
 }
 if(Object.keys(raw.domains).sort().join()!==earthDomainsForState(s).map(d=>d.id).sort().join())fail();let last=0;for(const h of raw.history){if(!safeId(h.id)||!raw.theaters[h.theaterId]||h.domainId!==raw.theaters[h.theaterId].domainId||!finite(h.at)||h.at<raw.promotedAt||h.at<last||h.at>s.elapsed)fail();last=h.at;}
 validateNamedSites(raw,s,fail,eq,num,integer,shape);validateNativeRemainders(raw,s,fail,eq,num,integer,shape);return structuredClone(raw);
}

const namedSite=(s,id)=>s.sites?.find(t=>t.id===id);
export function nativeNamedControl(s,t){return !!t?.owned&&!t.ruined&&t.health>0&&!['mother','sibling'].includes(t.owner)&&!daughterAt(s,t)&&(!t.owner||t.owner==='player'||t.administration==='rule'||(s.forces?.occupations||[]).some(o=>o.siteId===t.id&&o.actorId==='player'));}
/** Original native roots never required a civic occupation. Recover only the
 * historical native receipt that the occupation tick incorrectly invalidated;
 * an explicit conquest/loss receipt or independent authority is not replaced. */
export function reconcilePlanetaryNativeNamedControl(s,siteId){
 const r=s.planetaryTheaters?.namedSites?.[siteId],t=namedSite(s,siteId);
 if(!r||r.siteId!==siteId||r.controlOperationId!==`native-control:${siteId}`||!nativeNamedControl(s,t))return false;
 if(r.controlOrigin==='native')return r.controlled===true;
 if(r.controlOrigin!=='planetary'||r.controlled!==false)return false;
 r.controlled=true;r.controlOrigin='native';
 return true;
}
function namedControl(s,t,r){return r?.controlOrigin==='planetary'?!!r.controlled:nativeNamedControl(s,t);}
function namedAccount(s,t){const m=s.planetaryTheaters;if(!m||!t||!PLANETARY_NAMED_SITE_THEATERS[t.id])return null;const existing=m.namedSites?.[t.id];if(existing){if(existing.controlOrigin!=='planetary'&&nativeNamedControl(s,t)){existing.controlled=true;existing.controlOrigin='native';existing.controlOperationId=`native-control:${t.id}`;}return existing;}if(!nativeNamedControl(s,t))return null;const r=namedBlank(s,t);r.controlled=true;r.controlOrigin='native';r.controlOperationId=`native-control:${t.id}`;m.namedSites??={};m.namedSites[t.id]=r;return r;}
const namedProtected=(s,t)=>nativeNamedHouseholdPopulation(s,t)+hungerIncorporationNativePopulation(s,t)+hungerIncorporationTransportReserved(s,t)+(s.regionalTransport?.arrivals?.[`site:${t.id}`]||0)+sum((s.settlements?.cohorts||[]).filter(c=>c.location==='site'&&c.siteId===t.id).map(c=>c.count));
const eligibleNamedCohorts=(s,t)=>(s.settlements?.cohorts||[]).filter(c=>c.siteId===t.id&&settlementPlanetaryCaptureQuote(s,{cohortId:c.id,siteId:t.id,count:c.count}).ok);
function namedCaptureSources(s,t){
 const cohorts=eligibleNamedCohorts(s,t),eligibleResidentCohortPopulation=sum(cohorts.map(c=>c.count)),eligibleArrivedPopulation=regionalTransportCapturableArrivals(s,`site:${t.id}`),protectedPeople=namedProtected(s,t),loading=hungerIncorporationTransportReserved(s,t),arrivals=s.regionalTransport?.arrivals?.[`site:${t.id}`]||0;
 // Loading claims are one union over the actual census, not another copy of
 // every arrived traveler. Prefer unclaimed native residents, then arrivals.
 const nativeCapturePopulation=Math.max(0,(t.population||0)-protectedPeople+loading),availablePopulation=Math.min(Math.max(0,(t.population||0)-protectedPeople+arrivals+eligibleResidentCohortPopulation),nativeCapturePopulation+eligibleArrivedPopulation+eligibleResidentCohortPopulation);
 return {cohorts,eligibleResidentCohortPopulation,eligibleArrivedPopulation,nativeCapturePopulation,availablePopulation};
}
export function planetaryTheaterForSite(s,id){const theaterId=PLANETARY_NAMED_SITE_THEATERS[typeof id==='string'?id:id?.id];return theaterId?planetaryTheaterDefinition(theaterId):null;}
export function planetaryTheaterForGateway(s,siteId,domainId){const direct=planetaryTheaterForSite(s,siteId);if(direct?.domainId===domainId)return direct;const origin=earthSiteForState(s,siteId),choices=PLANETARY_THEATERS.filter(d=>d.domainId===domainId);if(!origin)return null;const radians=n=>n*Math.PI/180,distance=d=>{const la=radians(d.latitude-origin.latitude),lo=radians(d.longitude-origin.longitude);return Math.sin(la/2)**2+Math.cos(radians(origin.latitude))*Math.cos(radians(d.latitude))*Math.sin(lo/2)**2;};return choices.sort((a,b)=>distance(a)-distance(b))[0]||null;}
export function planetaryTheaterNamedSites(s,theaterId=null){return (s.sites||[]).filter(t=>PLANETARY_NAMED_SITE_THEATERS[t.id]&&(!theaterId||PLANETARY_NAMED_SITE_THEATERS[t.id]===theaterId)).map(t=>{const r=s.planetaryTheaters?.namedSites?.[t.id],{eligibleResidentCohortPopulation,eligibleArrivedPopulation,availablePopulation}=namedCaptureSources(s,t),protectedPopulation=Math.max(0,(t.population||0)-availablePopulation);return {siteId:t.id,theaterId:PLANETARY_NAMED_SITE_THEATERS[t.id],name:t.name,population:t.population||0,availablePopulation:Math.max(0,(t.population||0)-protectedPopulation),protectedPopulation,eligibleResidentCohortPopulation,eligibleArrivedPopulation,feedstockKg:Math.max(0,t.feedstock||0),industry:Math.max(0,t.industry||0),controlled:namedControl(s,t,r),controlOrigin:r?.controlOrigin||(nativeNamedControl(s,t)?'native':null),captured:r?.captured||0,displaced:r?.displaced||0,killed:r?.killed||0,consumed:r?.consumed||0,incorporated:r?.incorporated||0,withdrawnKg:r?.withdrawnKg||0,discovered:!!t.discovered,protectedExplanation:protectedPopulation?'Named households, living incorporated people and already reserved travelers remain with their existing identity owners.':''};});}
function namedBlank(s,t){return {siteId:t.id,theaterId:PLANETARY_NAMED_SITE_THEATERS[t.id],controlled:false,controlOrigin:null,controlOperationId:null,contactAt:s.elapsed||0,captured:0,displaced:0,killed:0,consumed:0,incorporated:0,evacuated:0,captureTotal:0,arrivals:0,populationWithdrawn:0,withdrawnKg:0,outcomes:Object.fromEntries(outcomeKinds.map(k=>[k,0])),flows:flowBlank(),evacuationRoutes:{},materialEvents:0,personEvents:0,lastMaterialAt:null,lastPeopleAt:null};}
/** Caller is the actual supplied battle owner. This is a military-access
 * receipt, never a political annexation or fabricated local force group. */
export function controlPlanetaryNamedSite(s,siteId,{theaterId,operationId,controlled=true}={}){
 const t=namedSite(s,siteId),m=s.planetaryTheaters;if(!m||!t||PLANETARY_NAMED_SITE_THEATERS[siteId]!==theaterId||!safeId(operationId)||typeof controlled!=='boolean')return bad('A supplied named stronghold result must identify its actual theater and operation.');
 m.namedSites??={};const r=m.namedSites[siteId]||(m.namedSites[siteId]=namedBlank(s,t));r.controlled=controlled;r.controlOrigin='planetary';r.controlOperationId=operationId;
 return good({controlled,siteId,theaterId});
}
function syncNamed(s,t){for(const city of (s.campaign?.cities||[]).filter(c=>c.siteId===t.id))city.population=t.population;if(t.id==='metropolis'&&s.campaign?.city)s.campaign.city.population=t.population;}
export function transferPlanetaryNamedPeople(s,siteId,count,{kind,source='population',targetSiteId=null,sourceId='planetary',householdId=null,memberIds=null}={}){
 const m=s.planetaryTheaters,t=namedSite(s,siteId),r=namedAccount(s,t),destination=targetSiteId?namedSite(s,targetSiteId):null;
 if(!r||!t||!outcomeKinds.includes(kind)||!sourceKinds.includes(source)||!Number.isSafeInteger(count)||count<0||!safeId(sourceId)||kind==='capture'&&source==='captured'||kind==='incorporate'&&source!=='captured'||source==='population'&&kind!=='evacuate'&&!namedControl(s,t,r)||targetSiteId&&(kind!=='evacuate'||!destination||!PLANETARY_NAMED_SITE_THEATERS[targetSiteId]||targetSiteId===siteId&&source==='population')||kind==='evacuate'&&source==='displaced'&&!targetSiteId)return bad('Use current military access and an actual eligible named population or custody pool.');
 const selectedHousehold=householdId!==null||memberIds!==null?namedHouseholdPlanetaryCaptureQuote(s,{householdId,siteId,memberIds}):null;
 if(selectedHousehold&&(!selectedHousehold.ok||kind!=='capture'||source!=='population'||count!==selectedHousehold.people))return bad(selectedHousehold.reason||selectedHousehold.message||'Capture the exact selected household through its paid native operation.');
 const capture=source==='population'&&kind==='capture'&&!selectedHousehold?namedCaptureSources(s,t):null,nativeAvailable=selectedHousehold?0:capture?.nativeCapturePopulation??Math.max(0,t.population-namedProtected(s,t)),cohorts=capture?.cohorts||[],eligibleArrivals=capture?.eligibleArrivedPopulation||0,available=selectedHousehold?selectedHousehold.people:source==='population'?(capture?.availablePopulation??nativeAvailable):r[source],people=Math.min(count,available);if(!Number.isSafeInteger(people))return bad('The native named population is not an exact whole-person source.');if(!people)return good({people:0,receipt:null});
 const next={...r,outcomes:{...r.outcomes},flows:{...r.flows,[source]:{...r.flows[source]}},evacuationRoutes:{...r.evacuationRoutes}},nextDestination=destination===t?next:destination?{...(m.namedSites[targetSiteId]||namedBlank(s,destination))}:null;
 if(source==='population')next.populationWithdrawn+=people;else next[source]-=people;
 next.flows[source][kind]+=people;next.outcomes[kind]+=people;
 if(kind==='capture'){next.captured+=people;next.captureTotal+=people;}if(kind==='kill')next.killed+=people;if(kind==='consume')next.consumed+=people;if(kind==='incorporate')next.incorporated+=people;
 if(kind==='evacuate'){next.evacuated+=people;const route=`${source}:${targetSiteId||'displaced'}`;next.evacuationRoutes[route]=(next.evacuationRoutes[route]||0)+people;if(nextDestination)nextDestination.arrivals+=people;else next.displaced+=people;}
 next.personEvents++;next.lastPeopleAt=s.elapsed||0;
 const candidate={...s,planetaryTheaters:{...m,namedSites:{...m.namedSites,[siteId]:next,...(destination?{[targetSiteId]:nextDestination}:{})}}};
 const event={sourceSystem:'planetary-named',sourceId:`${siteId}.${kind}`,eventId:`${kind}-${next.outcomes[kind]}`,at:s.elapsed||0,siteId,domainId:null,outcome:kinds[kind],people,coercive:kind!=='evacuate',legacyLossRef:null};
 const recorded=recordLifeAccountOutcome(candidate,event);if(!recorded.ok)return bad(recorded.message);
 if(selectedHousehold||source==='captured'){candidate.evolutionSociety=structuredClone(s.evolutionSociety);const identity=selectedHousehold?namedHouseholdPlanetaryCaptureCommit(candidate,{householdId,siteId,memberIds,captureTotal:next.outcomes.capture}):namedHouseholdPlanetaryCustodyOutcome(candidate,{siteId,kind,source,count:people,targetSiteId});if(!identity.ok)return bad(identity.reason||identity.message);}
 const arrivalPeople=Math.min(eligibleArrivals,Math.max(0,people-nativeAvailable));
 if(arrivalPeople){candidate.regionalTransport=structuredClone(s.regionalTransport);const moved=regionalTransportCaptureArrivals(candidate,`site:${siteId}`,arrivalPeople,{captureTotal:next.outcomes.capture});if(!moved.ok)return bad(moved.message);}
 let cohortPeople=source==='population'&&kind==='capture'&&!selectedHousehold?Math.max(0,people-nativeAvailable-arrivalPeople):0;
 if(cohortPeople){candidate.settlements=structuredClone(s.settlements);for(const c of cohorts){const take=Math.min(cohortPeople,c.count);if(!take)break;const moved=settlementPlanetaryCaptureCommit(candidate,{cohortId:c.id,siteId,count:take,captureTotal:next.outcomes.capture});if(!moved.ok)return bad(moved.message);cohortPeople-=take;}}
 s.evolutionSociety=candidate.evolutionSociety;s.settlements=candidate.settlements;s.regionalTransport=candidate.regionalTransport;Object.assign(r,next);if(destination)m.namedSites[targetSiteId]=nextDestination;s.lifeAccount=candidate.lifeAccount;if(source==='population'){t.population-=people;syncNamed(s,t);}if(destination){destination.population+=people;syncNamed(s,destination);}
 return good({people,receipt:{sourceSystem:event.sourceSystem,sourceId:event.sourceId,eventId:event.eventId,siteId,theaterId:r.theaterId,kind,people,at:s.elapsed||0}});
}
/** Existing local finite feedstock, including the owner's existing regeneration
 * rules. Nothing is copied into the continental source or awarded as yield. */
export function withdrawPlanetaryNamedMaterial(s,siteId,requestedKg,{sourceId='planetary'}={}){
 const t=namedSite(s,siteId),r=namedAccount(s,t);if(!t||!r||!namedControl(s,t,r)||!finite(requestedKg)||!safeId(sourceId))return bad('Establish actual control of this named source before drawing finite material.');
 const amountKg=Math.min(requestedKg,livingPlanetAvailableFeedstock(s,t));if(!(amountKg>0))return good({amountKg:0,receipt:null});
 t.feedstock-=amountKg;r.withdrawnKg+=amountKg;r.materialEvents++;r.lastMaterialAt=s.elapsed||0;hungerBiosphereRecordHarvest(s,t,amountKg);livingPlanetRecordHarvest(s,t,amountKg);
 return good({amountKg,receipt:{siteId,theaterId:r.theaterId,sourceId,amountKg,at:s.elapsed||0}});
}
function validateNamedSites(raw,s,fail,eq,num,integer,shape){
 if(!raw.namedSites||typeof raw.namedSites!=='object'||Array.isArray(raw.namedSites)||Object.keys(raw.namedSites).length>Object.keys(PLANETARY_NAMED_SITE_THEATERS).length)fail();
 for(const [id,r]of Object.entries(raw.namedSites)){
  const site=namedSite(s,id);if(!site)fail();shape(r,Object.keys(namedBlank(s,site)));shape(r.flows,sourceKinds);shape(r.outcomes,outcomeKinds);for(const source of sourceKinds)shape(r.flows[source],outcomeKinds);if((r.withdrawnKg>0)!==(r.materialEvents>0)||r.withdrawnKg>(s.hungerBiosphere?.regions?.[id]?.harvestedStock||0)+EPS)fail();
  if(!namedSite(s,id)||r.siteId!==id||r.theaterId!==PLANETARY_NAMED_SITE_THEATERS[id]||typeof r.controlled!=='boolean'||![null,'native','planetary'].includes(r.controlOrigin)||r.controlOrigin==='native'&&r.controlOperationId!==`native-control:${id}`||r.controlOperationId!==null&&!safeId(r.controlOperationId))fail();num(r.contactAt,s.elapsed);if(r.contactAt<raw.promotedAt)fail();num(r.withdrawnKg);for(const k of ['captured','displaced','killed','consumed','incorporated','evacuated','captureTotal','arrivals','populationWithdrawn','materialEvents','personEvents'])integer(r[k]);
  for(const source of sourceKinds){if(!r.flows?.[source])fail();for(const k of outcomeKinds)integer(r.flows[source][k]);}if(r.flows.population.incorporate||r.flows.displaced.incorporate||r.flows.captured.capture)fail();
  for(const k of outcomeKinds){integer(r.outcomes?.[k]);eq(r.outcomes[k],sum(sourceKinds.map(source=>r.flows[source][k])));const range=(s.lifeAccount?.sourceRanges||[]).find(x=>x.sourceSystem==='planetary-named'&&x.sourceId===`${id}.${k}`);eq(r.outcomes[k],range?.people||0);}
  eq(r.personEvents,sum((s.lifeAccount?.sourceRanges||[]).filter(a=>a.sourceSystem==='planetary-named'&&a.sourceId.startsWith(`${id}.`)).map(a=>a.eventCount)));eq(r.captureTotal,r.outcomes.capture);eq(r.killed,r.outcomes.kill);eq(r.consumed,r.outcomes.consume);eq(r.incorporated,r.outcomes.incorporate);eq(r.evacuated,r.outcomes.evacuate);eq(r.populationWithdrawn,sum(Object.values(r.flows.population)));eq(r.captured,r.captureTotal-sum(Object.values(r.flows.captured)));
  let displaced=0;const departures={population:0,captured:0,displaced:0};if(!r.evacuationRoutes||Object.keys(r.evacuationRoutes).length>3*25)fail();for(const [key,n]of Object.entries(r.evacuationRoutes)){integer(n);const [source,target]=key.split(':');if(!sourceKinds.includes(source)||target!=='displaced'&&!raw.namedSites[target]||source==='displaced'&&target==='displaced'||target===id&&source==='population')fail();departures[source]+=n;if(target==='displaced')displaced+=n;}for(const source of sourceKinds)eq(departures[source],r.flows[source].evacuate);eq(r.displaced,displaced-sum(Object.values(r.flows.displaced)));eq(r.arrivals,sum(Object.values(raw.namedSites).flatMap(x=>Object.entries(x.evacuationRoutes||{}).filter(([key])=>key.split(':')[1]===id).map(([,n])=>n))));
  for(const [events,key]of [[r.materialEvents,'lastMaterialAt'],[r.personEvents,'lastPeopleAt']])if(events===0?r[key]!==null:!finite(r[key])||r[key]<r.contactAt||r[key]>s.elapsed)fail();
 }
}

/** Physical living-owner projection. Historic movements, capacity, loading
 * reservations and compatibility ark totals are not additional populations. */
function otherPlanetaryLivingOwners(s){
 const rows=[],sites=new Map((s.sites||[]).map(t=>[t.id,t])),siteLocation=id=>({kind:'site',siteId:id||null}),regionLocation=id=>id?.startsWith('domain:')?{kind:'domain',domainId:id.slice(7)}:siteLocation(id?.startsWith('site:')?id.slice(5):id);
 const offworld=location=>location.kind==='site'&&sites.get(location.siteId)?.act===5;
 const add=(owner,id,count,location,outcome,{alreadyInNativeCensus=false,incorporated=false,originId=null,status=null,description=''}={})=>{
  if(!(Number.isSafeInteger(count)&&count>0))return;
  const classification=incorporated?'incorporated-living':location.kind==='travel'?'unresolved-transit':offworld(location)?'escaped-offworld':location.kind==='unknown'?'unlocated-living':'unresolved-earth';
  rows.push({owner,id,count,location,outcome,classification,alreadyInNativeCensus,originId,status,description});
 };
 for(const r of s.swarmRaids?.records||[])add('swarmRaids',r.id,r.remaining,r.location?{...r.location}:{kind:'unknown'},'living-custody',{originId:r.targetId,status:r.status,description:'Living native raid captives; processing or rescue remains with the raid owner.'});
 for(const r of s.communityHuntLedger?.records||[]){const j=r.returnJourney;add('communityHuntLedger',r.caseId,r.remaining,j?.status==='travelling'?{kind:'travel',from:r.bodySiteId,to:j.destinationId||r.releaseDestinationId||r.communityId}:siteLocation(r.bodySiteId),'living-custody',{originId:r.communityId,status:r.state,description:'Living community captives, including an unfinished return journey; absent from their source census.'});}
 if(s.visitorCustody?.state==='held')add('visitorCustody',s.visitorCustody.sourceId,1,siteLocation(s.visitorCustody.siteId),'living-custody',{description:'Living first visitor; original home was never located in the native Earth census.'});
 for(const p of s.institutions?.passengerManifests||[])if(p.status==='travelling')add('institutions.passengerManifests',p.id,p.count,{kind:'travel',from:p.sourceId,to:p.targetId,transportId:p.transportId},'independent-passengers',{originId:p.sourceId,status:p.status,description:'Departed civic passengers. Embedded cohort provenance and arrived manifests are not counted again.'});
 for(const v of s.regionalTransport?.voyages||[])add('regionalTransport.voyages',v.id,v.people,{kind:'travel',from:v.fromId,to:v.toId},'independent-passengers',{originId:v.originId,status:v.status,description:'Actual departed regional passengers; loading reservations and arrival occupancy are not extra people.'});
 for(const c of s.settlements?.cohorts||[]){
  if(c.location==='site')add('settlements.cohorts',c.id,c.count,siteLocation(c.siteId),'independent-residents',{alreadyInNativeCensus:!!PLANETARY_NAMED_SITE_THEATERS[c.siteId],originId:c.originId,status:c.location,description:'Landed living residents. Earth residents are a subset of their site census, not escaped survivors.'});
  else if(c.location==='ark'){
   const vesselId=c.vesselId||'vessel-1',body=s.fleet?.vessels?.find(v=>v.id===vesselId)?.body||(!s.fleet?.vessels?.length?s.late?.ark:null),voyage=body?.voyage;
   const location=voyage?{kind:'travel',vesselId,from:voyage.from||body.location,to:voyage.to||voyage.targetId}:body?.location?{kind:'site',siteId:body.location,vesselId}:{kind:'unknown',vesselId};
   add('settlements.cohorts',c.id,c.count,location,'independent-ark-passengers',{originId:c.originId,status:c.location,description:'Actual cohort aboard one vessel. Launch is not arrival; the fleet passenger total and late ark alias are not added again.'});
  }
 }
 for(const h of s.evolutionSociety?.households||[])if(!h.cohortId&&!h.journey&&['home','divided'].includes(h.status))add('evolutionSociety.households',h.id,householdIndependentMembers(h).length,siteLocation(h.siteId),'protected-independent-household',{alreadyInNativeCensus:!!PLANETARY_NAMED_SITE_THEATERS[h.siteId],status:h.status,description:'Named independent household members already in their site census. Resolve an explicit native identity outcome or report this surviving enclave; protection is not death or incorporation.'});
 for(const b of s.hungerUnification?.tissues||[])if(b.status!=='lost')add('hungerUnification.tissues',b.id,b.count,siteLocation(b.siteId),'unified-living-tissue',{incorporated:true,status:b.status,description:'Living organism tissue removed from the independent census; neither food nor a death.'});
 for(const b of s.domainUnification?.tissues||[])if(b.status!=='lost')add('domainUnification.tissues',b.id,b.count,{kind:'domain',domainId:b.domainId,districtId:b.districtId},'unified-living-tissue',{incorporated:true,status:b.status,description:'Living regional organism tissue. Its gateway is not its physical location; transfer receipts are not counted again.'});
 for(const r of s.planetaryScale?.transfers||[])if(r.outcome)add('planetaryScale.transfers',r.id,r.livingPopulation,regionLocation(r.regionId),'incorporated-living',{incorporated:true,status:r.outcome,description:'Surviving regional incorporation outside the native census; fatal or already lost portions are excluded.'});
 for(const b of s.hungerIncorporation?.batches||[])if(['supported','suspended'].includes(b.status))add('hungerIncorporation.batches',b.id,b.count,siteLocation(b.siteId),'incorporated-living',{alreadyInNativeCensus:!!PLANETARY_NAMED_SITE_THEATERS[b.siteId],incorporated:true,status:b.status,description:'Living incorporated residents remain included in the named site census. Suspended support is not death.'});
 // Fractional equivalents describe surviving retained tissue, never a new
 // fractional independent person. Original identity outcomes stay whole and
 // permanent in their exact custody source ranges.
 const movedNeural=new Map();for(const h of Object.values(s.planetaryNeuralSupport?.holders||{}))for(const a of h.retained||[])movedNeural.set(a.sourceNodeId,(movedNeural.get(a.sourceNodeId)||0)+a.kg);
 for(const [id,r] of Object.entries(s.planetaryNeuralHarvest?.nodes||{})){const retainedKg=Math.max(0,(r.matureKg||0)-(movedNeural.get(id)||0))+sum((r.broods||[]).map(b=>b.kg||0));if(retainedKg>0)rows.push({owner:'planetaryNeuralHarvest.nodes',id,count:retainedKg/45,countUnit:'retained-person-equivalents',location:r.siteId?{kind:'site',siteId:r.siteId}:{kind:'theater',theaterId:r.theaterId},outcome:'identity-ended-hive-tissue',classification:'incorporated-living',alreadyInNativeCensus:false,originId:null,status:r.matureKg>0?'living-meld':'developing-meld',description:'Retained tissue from exact ended identities. Historical outcomes and current tissue are distinct.'});}
 for(const [id,h]of Object.entries(s.planetaryNeuralSupport?.holders||{})){const kg=sum((h.retained||[]).map(a=>a.kg));if(kg>0)rows.push({owner:'planetaryNeuralSupport.holders',id,count:kg/45,countUnit:'retained-person-equivalents',location:id.startsWith('site:')?{kind:'site',siteId:id.slice(5)}:s.planetaryMetabolism?.nodes?.[id]?{kind:'theater',theaterId:id}:{kind:'neural-holder',holderId:id},outcome:'identity-ended-hive-tissue',classification:'incorporated-living',alreadyInNativeCensus:false,originId:null,status:'living-meld',description:'The same retained neural tissue physically transferred to this holder. Grown cognition creates no people.'});} 
 const count=predicate=>sum(rows.filter(predicate).map(r=>r.count));
 return {rows,totals:{outsideNativeCensusPeople:count(r=>!r.alreadyInNativeCensus),nativeCensusSubsetPeople:count(r=>r.alreadyInNativeCensus),unresolvedEarthPeople:count(r=>r.classification==='unresolved-earth'&&!r.alreadyInNativeCensus),unresolvedTransitPeople:count(r=>r.classification==='unresolved-transit'),unlocatedPeople:count(r=>r.classification==='unlocated-living'),escapedOffworldPeople:count(r=>r.classification==='escaped-offworld'),incorporatedLivingPeople:count(r=>r.classification==='incorporated-living'),incorporatedNativeCensusPeople:count(r=>r.classification==='incorporated-living'&&r.alreadyInNativeCensus),independentResidentCohortPeople:count(r=>r.outcome==='independent-residents'&&r.alreadyInNativeCensus),protectedIndependentHouseholdPeople:count(r=>r.outcome==='protected-independent-household')},scope:'Current located people, once per physical owner. Census subsets must not be added to geographic totals; historic manifests and loading commitments are not living pools.'};
}

/** Read-only disjoint remainder proof. Detail claims are already INCLUDED in
 * their native census, not additional living people. External cohorts in ark,
 * native civic transit, unified tissue or older custody keep their old owners. */
export function planetaryWorldRemainderProof(s){
 const rows=Object.values(s.planetaryTheaters?.theaters||{}),named=planetaryTheaterNamedSites(s),held=Object.values(s.planetaryTheaters?.namedSites||{}),total=k=>sum(rows.map(r=>r[k]||0));
 const nativeRemainders=earthDomainsForState(s).map(d=>{const a=planetaryTheaterDomainTotals(s,d.id),owner=s.hungerDomains?.domains?.[d.id],activeFronts=(s.hungerDomains?.jobs||[]).filter(j=>j.domainId===d.id&&['survey','foothold','working','returning'].includes(j.status)),identityJobs=(s.domainUnification?.jobs||[]).filter(j=>j.domainId===d.id&&j.kind==='unify'&&j.status==='building'),loading=(s.regionalTransport?.orders||[]).filter(o=>o.fromId===`domain:${d.id}`&&o.loading);return {...planetaryNativeRemainderView(s,d.id),domainId:d.id,name:d.name,stockKg:Math.max(0,(owner?.stock||0)-a.stockKg),population:Math.max(0,(owner?.population||0)-a.population),captured:s.planetaryTheaters?.nativeRemainders?.[d.id]?.captured||0,displaced:s.planetaryTheaters?.nativeRemainders?.[d.id]?.displaced||0,excludedAreaKm2:s.planetaryTheaters?.domains?.[d.id]?.excludedAreaKm2||0,activeFrontIds:activeFronts.map(j=>j.id),identityReserved:sum(identityJobs.map(j=>j.count-j.processed)),loadingPeople:sum(loading.map(o=>o.loading.people)),receivedMigrantPeople:s.regionalTransport?.arrivals?.[`domain:${d.id}`]||0,nativeDistrictIds:(s.planetaryScale?.districts||[]).filter(x=>x.domainId===d.id).map(x=>x.id),completionRoute:activeFronts.length?'Finish or return the already paid native fronts.':'Use an explicit, supplied native-remainder harvest or person operation after its original commitments are resolved.'};});
 const protectedCohorts=[...named.filter(x=>x.protectedPopulation>0).map(x=>({siteId:x.siteId,domainId:null,people:x.protectedPopulation,description:x.protectedExplanation,alreadyInNativeCensus:true})),...nativeRemainders.filter(x=>x.identityReserved+x.loadingPeople+x.receivedMigrantPeople>0).map(x=>({siteId:null,domainId:x.domainId,people:Math.min(x.population,x.identityReserved+x.loadingPeople+x.receivedMigrantPeople),description:'Existing identity work, booked native passengers and received migrant cohorts retain their source owners. Commitment claims can overlap; this protected census bound is not added again.',alreadyInNativeCensus:true}))];
 const result={active:!!s.planetaryTheaters,theaters:{stockKg:total('stockKg'),population:total('population'),captured:total('captured'),displaced:total('displaced'),consumedAreaKm2:total('consumedAreaKm2'),convertedAreaKm2:total('convertedAreaKm2')},named:{sites:named,feedstockKg:sum(named.map(x=>x.feedstockKg)),eligibleFeedstockKg:sum(named.map(x=>livingPlanetAvailableFeedstock(s,namedSite(s,x.siteId)))),population:sum(named.map(x=>x.population)),independentPopulation:sum(named.map(x=>x.availablePopulation)),protectedPopulation:sum(named.map(x=>x.protectedPopulation)),captured:sum(held.map(x=>x.captured)),displaced:sum(held.map(x=>x.displaced))},nativeRemainders,protectedCohorts,otherLivingOwners:otherPlanetaryLivingOwners(s),scope:'Actual current sources, counted once. Captives and displaced people are alive outside their source census. Protected cohort details are subsets, not extra people. Older external living cohorts remain in their native owners.'};
 result.totals={nativeStockKg:result.theaters.stockKg+result.named.feedstockKg+sum(nativeRemainders.map(r=>r.stockKg)),nativePopulation:result.theaters.population+result.named.population+sum(nativeRemainders.map(r=>r.population)),captured:result.theaters.captured+result.named.captured+sum(nativeRemainders.map(r=>r.captured)),displaced:result.theaters.displaced+result.named.displaced+sum(nativeRemainders.map(r=>r.displaced)),nativeRemainderStockKg:sum(nativeRemainders.map(r=>r.stockKg)),nativeRemainderPopulation:sum(nativeRemainders.map(r=>r.population))};
 result.totals.allLocatedLivingPeople=result.totals.nativePopulation+result.totals.captured+result.totals.displaced+result.otherLivingOwners.totals.outsideNativeCensusPeople;
 result.totals.independentEarthAndTransitPeople=result.totals.nativePopulation-result.otherLivingOwners.totals.incorporatedNativeCensusPeople+result.totals.captured+result.totals.displaced+result.otherLivingOwners.totals.unresolvedEarthPeople+result.otherLivingOwners.totals.unresolvedTransitPeople+result.otherLivingOwners.totals.unlocatedPeople;
 result.noRemainingGeographicSource=result.totals.nativeStockKg<=EPS;result.noRemainingGeographicPeople=result.totals.nativePopulation+result.totals.captured+result.totals.displaced===0;return result;
}

function nativeProtectedPeople(s,id){return sum((s.domainUnification?.jobs||[]).filter(j=>j.domainId===id&&j.kind==='unify'&&j.status==='building').map(j=>j.count-j.processed))+sum((s.regionalTransport?.orders||[]).filter(o=>o.fromId===`domain:${id}`&&o.loading).map(o=>o.loading.people))+(s.regionalTransport?.arrivals?.[`domain:${id}`]||0);}
export function planetaryNativeRemainderView(s,domainId){
 const owner=s.hungerDomains?.domains?.[domainId],a=planetaryTheaterDomainTotals(s,domainId),r=s.planetaryTheaters?.nativeRemainders?.[domainId],active=(s.hungerDomains?.jobs||[]).filter(j=>j.domainId===domainId&&(['survey','foothold','working','returning'].includes(j.status)||['tribute','steward'].includes(j.mode)&&j.frontCapital>0&&!['lost','abandoned','retracted'].includes(j.status))),districts=(s.planetaryScale?.districts||[]).filter(d=>d.domainId===domainId&&d.operating&&d.health>0);
 const disabledReason=!s.planetaryTheaters||!owner?'Promote the planetary geographic accounts first.':active.length?'Finish or retract the existing paid native tract commitments before reusing their remainder.':districts.length?'Stop the existing native regional anatomy before feeding from its retained source.':'';
 const stockKg=Math.max(0,(owner?.stock||0)-a.stockKg),population=Math.max(0,(owner?.population||0)-a.population),eligibleArrivedPopulation=regionalTransportCapturableArrivals(s,`domain:${domainId}`),protectedPeople=nativeProtectedPeople(s,domainId),loading=sum((s.regionalTransport?.orders||[]).filter(o=>o.fromId===`domain:${domainId}`&&o.loading).map(o=>o.loading.people)),arrivals=s.regionalTransport?.arrivals?.[`domain:${domainId}`]||0,nativeAvailablePopulation=Math.max(0,population-protectedPeople),nativeCapturePopulation=Math.max(0,population-protectedPeople+loading),captureAvailable=Math.min(Math.max(0,population-protectedPeople+arrivals),nativeCapturePopulation+eligibleArrivedPopulation),protectedPopulation=population-captureAvailable,policyFloor=livingPlanetDomainEffects(s,domainId).protectedStock;
 return {domainId,stockKg,population,captured:r?.captured||0,displaced:r?.displaced||0,protectedPopulation,eligibleArrivedPopulation,nativeCapturePopulation:disabledReason?0:nativeCapturePopulation,nativeAvailablePopulation:disabledReason?0:nativeAvailablePopulation,availableStockKg:disabledReason?0:Math.min(stockKg,Math.max(0,(owner?.stock||0)-policyFloor)),availablePopulation:disabledReason?0:Math.max(0,population-protectedPopulation),disabledReason};
}
function nativeRemainderBlank(s,domainId){return {domainId,contactAt:s.elapsed||0,captured:0,displaced:0,killed:0,consumed:0,incorporated:0,evacuated:0,captureTotal:0,populationWithdrawn:0,withdrawnKg:0,consumedAreaKm2:0,outcomes:Object.fromEntries(outcomeKinds.map(k=>[k,0])),flows:flowBlank(),materialEvents:0,personEvents:0,lastMaterialAt:null,lastPeopleAt:null};}
function nativeRemainderAccount(s,id){s.planetaryTheaters.nativeRemainders??={};return s.planetaryTheaters.nativeRemainders[id]||(s.planetaryTheaters.nativeRemainders[id]=nativeRemainderBlank(s,id));}
/** A prospective debit of the existing native difference, not a second
 * partition. The consuming node must fund processing/control in this domain. */
export function withdrawPlanetaryNativeRemainderMaterial(s,domainId,requestedKg,{sourceId='planetary'}={}){
 const q=planetaryNativeRemainderView(s,domainId),d=earthDomainForState(s,domainId);if(q.disabledReason)return bad(q.disabledReason);if(!d||!finite(requestedKg)||!safeId(sourceId))return bad('Choose a finite retained-source amount and valid processing receipt.');
 const amountKg=Math.min(requestedKg,q.availableStockKg);if(!(amountKg>0))return good({amountKg:0,areaKm2:0,receipt:null});
 if(s.hungerDomains.domains[domainId].stock-amountKg===s.hungerDomains.domains[domainId].stock)return good({amountKg:0,areaKm2:0,receipt:null,message:'Combine this sub-precision request into a representable source debit.'});
 const r=nativeRemainderAccount(s,domainId),owner=s.hungerDomains.domains[domainId],b=s.hungerBiosphere.domains[domainId];
 // Some retained source lies under already scarred regional anatomy. Its
 // remaining material can be depleted, but the same habitat is not lost twice.
 const maxArea=Math.max(0,d.areaKm2-owner.consumedArea-owner.convertedArea),areaKm2=Math.min(maxArea,amountKg/(d.nativeFraction*density(s)));
 beginHungerDomainAreaArithmetic(s,domainId);beginHungerDomainSourceArithmetic(s,domainId);addHungerDomainSourceAmount(s,domainId,'nativeWithdrawnKg',amountKg);addHungerDomainArea(s,domainId,'native:consumedAreaKm2',areaKm2);r.materialEvents++;r.lastMaterialAt=s.elapsed||0;addHungerDomainArea(s,domainId,'consumedArea',areaKm2);addHungerDomainArea(s,domainId,'bio:consumedArea',areaKm2);if(areaKm2>0)b.lastChangedAt=s.elapsed||0;observeDomain(s,domainId);
 addHungerDomainSourceAmount(s,domainId,'stock',-amountKg);
 return good({amountKg,areaKm2,receipt:{domainId,sourceId,amountKg,areaKm2,at:s.elapsed||0}});
}
export function transferPlanetaryNativeRemainderPeople(s,domainId,count,{kind,source='population',sourceId='planetary'}={}){
 const q=planetaryNativeRemainderView(s,domainId);if(q.disabledReason)return bad(q.disabledReason);if(!outcomeKinds.includes(kind)||!sourceKinds.includes(source)||!Number.isSafeInteger(count)||count<0||!safeId(sourceId)||kind==='capture'&&source==='captured'||kind==='incorporate'&&source!=='captured'||kind==='evacuate'&&source==='displaced')return bad('Choose an exact person outcome from the retained native source or its living custody.');
 const available=source==='population'?(kind==='capture'?q.availablePopulation:q.nativeAvailablePopulation):q[source],people=Math.min(count,available);if(!people)return good({people:0,receipt:null});
 const existing=s.planetaryTheaters.nativeRemainders?.[domainId],r=existing||nativeRemainderBlank(s,domainId),next={...r,outcomes:{...r.outcomes},flows:{...r.flows,[source]:{...r.flows[source]}}};
 if(source==='population')next.populationWithdrawn+=people;else next[source]-=people;next.flows[source][kind]+=people;next.outcomes[kind]+=people;
 if(kind==='capture'){next.captured+=people;next.captureTotal+=people;}if(kind==='kill')next.killed+=people;if(kind==='consume')next.consumed+=people;if(kind==='incorporate')next.incorporated+=people;if(kind==='evacuate'){next.evacuated+=people;next.displaced+=people;}next.personEvents++;next.lastPeopleAt=s.elapsed||0;
 const candidate={...s,planetaryTheaters:{...s.planetaryTheaters,nativeRemainders:{...s.planetaryTheaters.nativeRemainders,[domainId]:next}}},event={sourceSystem:'planetary-remainder',sourceId:`${domainId}.${kind}`,eventId:`${kind}-${next.outcomes[kind]}`,at:s.elapsed||0,siteId:null,domainId,outcome:kinds[kind],people,coercive:kind!=='evacuate',legacyLossRef:null};
 const recorded=recordLifeAccountOutcome(candidate,event);if(!recorded.ok)return bad(recorded.message);
 const arrivalPeople=source==='population'&&kind==='capture'?Math.max(0,people-q.nativeCapturePopulation):0;
 if(arrivalPeople){candidate.regionalTransport=structuredClone(s.regionalTransport);const moved=regionalTransportCaptureArrivals(candidate,`domain:${domainId}`,arrivalPeople,{captureTotal:next.outcomes.capture});if(!moved.ok)return bad(moved.message);s.regionalTransport=candidate.regionalTransport;}
 s.planetaryTheaters.nativeRemainders[domainId]=next;s.lifeAccount=candidate.lifeAccount;const owner=s.hungerDomains.domains[domainId];if(source==='population')owner.population-=people;if(['kill','consume'].includes(kind))owner.residentsLost+=people;
 return good({people,receipt:{sourceSystem:event.sourceSystem,sourceId:event.sourceId,eventId:event.eventId,domainId,kind,people,at:s.elapsed||0}});
}
function validateNativeRemainders(raw,s,fail,eq,num,integer,shape){
 if(!raw.nativeRemainders||typeof raw.nativeRemainders!=='object'||Array.isArray(raw.nativeRemainders)||Object.keys(raw.nativeRemainders).length>8)fail();
 for(const [id,r]of Object.entries(raw.nativeRemainders)){
  shape(r,Object.keys(nativeRemainderBlank(s,id)));shape(r.flows,sourceKinds);shape(r.outcomes,outcomeKinds);for(const source of sourceKinds)shape(r.flows[source],outcomeKinds);if((r.withdrawnKg>0)!==(r.materialEvents>0))fail();const d=earthDomainForState(s,id);if(!d||r.domainId!==id)fail();num(r.contactAt,s.elapsed);if(r.contactAt<raw.promotedAt)fail();num(r.withdrawnKg);num(r.consumedAreaKm2,d.areaKm2+planetaryAreaTolerance(d.areaKm2));if(r.consumedAreaKm2>r.withdrawnKg/(d.nativeFraction*density(s))+planetaryAreaTolerance(d.areaKm2))fail();for(const k of ['captured','displaced','killed','consumed','incorporated','evacuated','captureTotal','populationWithdrawn','materialEvents','personEvents'])integer(r[k]);
  for(const source of sourceKinds){if(!r.flows?.[source])fail();for(const k of outcomeKinds)integer(r.flows[source][k]);}if(r.flows.population.incorporate||r.flows.displaced.incorporate||r.flows.captured.capture||r.flows.displaced.evacuate)fail();
  for(const k of outcomeKinds){integer(r.outcomes?.[k]);eq(r.outcomes[k],sum(sourceKinds.map(source=>r.flows[source][k])));const range=(s.lifeAccount?.sourceRanges||[]).find(x=>x.sourceSystem==='planetary-remainder'&&x.sourceId===`${id}.${k}`);eq(r.outcomes[k],range?.people||0);}
  eq(r.personEvents,sum((s.lifeAccount?.sourceRanges||[]).filter(a=>a.sourceSystem==='planetary-remainder'&&a.sourceId.startsWith(`${id}.`)).map(a=>a.eventCount)));eq(r.captureTotal,r.outcomes.capture);eq(r.killed,r.outcomes.kill);eq(r.consumed,r.outcomes.consume);eq(r.incorporated,r.outcomes.incorporate);eq(r.evacuated,r.outcomes.evacuate);eq(r.populationWithdrawn,sum(Object.values(r.flows.population)));eq(r.captured,r.captureTotal-sum(Object.values(r.flows.captured)));eq(r.displaced,r.evacuated-sum(Object.values(r.flows.displaced)));
  for(const [events,key]of [[r.materialEvents,'lastMaterialAt'],[r.personEvents,'lastPeopleAt']])if(events===0?r[key]!==null:!finite(r[key])||r[key]<r.contactAt||r[key]>s.elapsed)fail();
 }
}

/** An already-empty native owner can leave a visible child mirror trace from
 * its frozen pre-compensation error. Only an entirely partitioned, exhausted
 * domain is eligible. The exact fixed-offset budget is not a new epsilon, a
 * debit, a harvest receipt, or permission to disregard available native matter. */
function unavailableTerminalMirror(s,id){
 const owner=s.hungerDomains?.domains?.[id],partition=s.planetaryTheaters?.domains?.[id],rs=domainRows(s,id),scale=existingScale(s,id),retained=s.planetaryTheaters?.nativeRemainders?.[id];
 if(!owner||owner.stock!==0||!owner.stockArithmetic||!(owner.stockArithmetic.offset<0)||!partition||partition.excludedAreaKm2!==0||partition.retainedStockKg!==0||partition.initialStockKg!==owner.initialStock||partition.jobs.length||partition.scale.withdrawnKg!==0||partition.scale.renewedKg!==0||partition.scale.areaKm2!==0||scale.withdrawnKg!==0||scale.renewedKg!==0||(s.hungerDomains.jobs||[]).some(j=>j.domainId===id)||(s.planetaryScale?.districts||[]).some(d=>d.domainId===id)||(retained&&retained.withdrawnKg!==0))return null;
 const expected=PLANETARY_THEATERS.filter(d=>d.domainId===id),exhaustedMirror=r=>{const tolerance=planetaryAreaTolerance(r.initialAreaKm2),density=r.initialStockKg/r.initialAreaKm2;return density>0&&finite(r.stockKg)&&r.controlledAreaKm2+tolerance>=r.initialAreaKm2&&Math.max(0,r.initialAreaKm2-r.consumedAreaKm2-r.convertedAreaKm2)-r.stockKg/density<=tolerance;};
 if(rs.length!==expected.length||!expected.every(d=>rs.some(r=>r.id===d.id))||sum(rs.map(r=>r.initialStockKg))!==owner.initialStock||!hungerDomainSourceArithmeticValid(s,id)||owner.stock-(owner.initialStock-sum(rs.map(r=>r.withdrawnKg)))!==owner.stockArithmetic.offset||rs.some(r=>!r.arithmetic||!planetarySourceArithmeticValid(r)||r.stockKg+r.withdrawnKg-r.initialStockKg!==r.arithmetic.offsets.stockKg||!exhaustedMirror(r)))return null;
 const residualKg=sum(rs.map(r=>r.stockKg)),frozenOffsetBudgetKg=Math.max(0,sum(rs.map(r=>r.arithmetic.offsets.stockKg))-owner.stockArithmetic.offset);
 return residualKg>0&&residualKg<=frozenOffsetBudgetKg?{domainId:id,residualKg,frozenOffsetBudgetKg}:null;
}
// Exhaustion is judged at the original operands' floating-point resolution,
// not by rounding, deleting, or crediting the authoritative residual stores.
export function planetaryWorldSourceExhaustion(s,proof=planetaryWorldRemainderProof(s)){
 const theaters=Object.values(s.planetaryTheaters?.theaters||{}),initial=theaters.reduce((a,t)=>a+t.initialStockKg,0),residualKg=theaters.reduce((a,t)=>a+t.stockKg,0),resolutionKg=Math.max(1,64*Number.EPSILON*initial);
 const unavailableMirrorDomains=[...new Set(theaters.map(t=>t.domainId))].map(id=>unavailableTerminalMirror(s,id)).filter(Boolean),unavailableMirrorResidualKg=sum(unavailableMirrorDomains.map(r=>r.residualKg));
 const theaterComplete=theaters.length>0&&residualKg<=resolutionKg&&theaters.every(t=>t.stockKg<=Math.max(1,64*Number.EPSILON*t.initialStockKg)||unavailableMirrorDomains.some(r=>r.domainId===t.domainId));
 return {theaterComplete,complete:theaterComplete&&proof.named.feedstockKg<=1&&proof.totals.nativeRemainderStockKg<=1,residualKg,resolutionKg,unavailableMirrorResidualKg,unavailableMirrorDomains,namedResidualKg:proof.named.feedstockKg,nativeRemainderResidualKg:proof.totals.nativeRemainderStockKg,reason:'Residual matter remains recorded. Only numerical resolution of the original finite stocks and proven frozen-offset traces of empty native owners are allowed; no material or harvested credit is created.'};
}
