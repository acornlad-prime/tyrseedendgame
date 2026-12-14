/** Native humanitarian allocation, not an alien biomass source. The produced
 * goods reserve remains hungerDomains' sole stock. Receipts below account for
 * its withdrawal, physical delivery, construction, freight and consumption.
 * Existing named-site food coverage can additionally export only output ABOVE
 * residents' full food need; neither census growth nor a treaty creates goods. */
import { earthDomainsForState, earthSiteForState } from './earth-setting.js';
import { DOMAIN_NEIGHBORS } from './planetary-scale-content.js';
import { livingPlanetDomainEffects } from './living-planet-domain-effects.js';
import { LIVING_PLANET_TERMS } from './living-planet-content.js';
const n = x => Number.isFinite(x) ? Math.max(0, x) : 0;
const sum = xs => xs.reduce((a, b) => a + b, 0);
const clamp = x => Math.max(0, Math.min(1, x));
const EPS = 1e-6;
export const HUMAN_REGIONAL_SERVICES = Object.freeze({
  foodRate: LIVING_PLANET_TERMS.foodKgPerResidentDay / LIVING_PLANET_TERMS.daySeconds,
  reserveFraction: .5, packagePeople: 10000000, supplySeconds: 180,
  constructionPerPerson: .1, freightFraction: .1, dispatchInterval: 30,
  localTransitSeconds: 30, neighborTransitSeconds: 90, minimumLoadingSeconds: 30,
  receiptLimit: 128, restorationSeconds: 60,
});
const C = HUMAN_REGIONAL_SERVICES;
const model = s => s.livingPlanet?.humanServices;
const orders = s => model(s)?.orders || [];
const definition = (s, id) => earthDomainsForState(s).find(d => d.id === id);
const regionDomain = (s, id) => id?.startsWith('domain:') ? id.slice(7) : earthDomainsForState(s).find(d => d.continent === earthSiteForState(s, id?.slice(5))?.continent)?.id;
const population = (s,id) => id.startsWith('domain:') ? n(s.hungerDomains?.domains[id.slice(7)]?.population) : n(s.sites?.find(t=>t.id===id.slice(5))?.population);
export function createHumanRegionalServices(s = {}) { return { version: 1, lastTickAt: n(s.elapsed), lastDispatchAt: n(s.elapsed), orders: [], substitutions: [] }; }
export function humanRegionalReserveSpent(s, domainId) { return sum(orders(s).filter(o => o.sourceDomainId === domainId).map(o => o.reserveDebitKg)); }
export function humanRegionalAlternativeCapacity(s, regionId) {
  return sum(orders(s).filter(o => o.targetRegionId === regionId && n(s.elapsed) - o.lastSuppliedAt <= .251).map(o => o.suppliedPopulation));
}
function commitments(s, d) {
  const r = s.hungerDomains?.domains?.[d.id];
  return sum((s.hungerDomains?.jobs || []).filter(j => j.domainId === d.id && ['tribute','steward'].includes(j.mode)).map(j => Math.max(0, (['survey','foothold','working'].includes(j.status) ? j.targetArea : j.affectedArea) / d.areaKm2 * n(r?.initialCivicReserve) - n(j.tributeTaken) - n(j.civicContribution))));
}
export function humanRegionalDonorBudget(s, domainId) {
  const d = definition(s, domainId), r = s.hungerDomains?.domains?.[domainId];
  if (!d?.terrestrial || !r) return { availableKg: 0, protectedKg: 0, committedKg: 0 };
  const protectedKg = n(r.initialCivicReserve) * C.reserveFraction, committedKg = commitments(s, d);
  return { availableKg: Math.max(0, n(r.civicReserve) - protectedKg - committedKg), protectedKg, committedKg };
}
function gateway(s, d) {
  return (d?.gatewaySiteIds || []).map(id => s.sites?.find(t => t.id === id)).find(t => t?.owner && s.campaign?.factions?.[t.owner] && !t.ruined && t.health > .5 && t.population > 0 && t.industry > 0 && t.administration !== 'rule' && !(s.forces?.occupations || []).some(o => o.siteId === t.id));
}
const alienServed = (s,id) => sum((s.planetaryScale?.districts || []).filter(d=>d.regionId===id).map(d=>n(d.servedPopulation)));
const need = (s,id) => Math.max(0, Math.min(population(s,id), humanRegionalObligationPopulation(s,id)) - alienServed(s,id));
/** No user approval is fabricated: this is the existing independent government's
 * autonomous emergency response to its own or a neighboring essential crisis. */
export function humanRegionalReliefQuote(s, sourceDomainId, targetRegionId, requestedPeople = C.packagePeople) {
  const d = definition(s, sourceDomainId), targetDomainId = regionDomain(s,targetRegionId), g = gateway(s,d), budget = humanRegionalDonorBudget(s,sourceDomainId);
  const failure = reason => ({ ok:false, reason, ...budget });
  if (!g || !definition(s,targetDomainId)?.terrestrial) return failure('Independent public works and a populated terrestrial recipient are required.');
  if (sourceDomainId !== targetDomainId && !(DOMAIN_NEIGHBORS[sourceDomainId] || []).includes(targetDomainId)) return failure('There is no neighboring humanitarian corridor.');
  if (orders(s).length >= C.receiptLimit) return failure('The bounded relief ledger is full.');
  if (orders(s).some(o=>o.sourceDomainId===sourceDomainId && o.targetRegionId===targetRegionId && o.foodConsumedKg+EPS<o.initialFoodKg+o.productionFoodKg)) return failure('This donor already has a live consignment for this recipient.');
  const planned = sum(orders(s).filter(o=>o.targetRegionId===targetRegionId && o.foodConsumedKg+EPS<o.initialFoodKg+o.productionFoodKg).map(o=>o.people));
  const perPerson = C.foodRate*C.supplySeconds*(1+C.freightFraction)+C.constructionPerPerson;
  const people = Math.floor(Math.min(n(requestedPeople), C.packagePeople, Math.max(0,need(s,targetRegionId)-planned), budget.availableKg/perPerson));
  if (people < 1) return failure('Protected domestic supplies and prior obligations leave no complete relief package.');
  const initialFoodKg = people*C.foodRate*C.supplySeconds, constructionKg=people*C.constructionPerPerson, freightKg=initialFoodKg*C.freightFraction;
  // Handling capacity is a bounded turnover of the EXISTING produced-goods
  // inventory, not a claim that a contact-ground industry index is an economy.
  const infrastructure=clamp(s.regionalDevelopment?.regions?.[g.id]?.infrastructure ?? 1);
  const handlingRate=Math.max(EPS,n(s.hungerDomains.domains[sourceDomainId].initialCivicReserve)*.1/60*infrastructure);
  const lastArrival=Math.max(n(s.elapsed),...orders(s).filter(o=>o.sourceDomainId===sourceDomainId).map(o=>o.loadingEndsAt));
  const loadingStartsAt=lastArrival, loadingEndsAt=lastArrival+Math.max(C.minimumLoadingSeconds,initialFoodKg/handlingRate);
  const arrivesAt=loadingEndsAt+(sourceDomainId===targetDomainId?C.localTransitSeconds:C.neighborTransitSeconds);
  return {ok:true,...budget,sourceDomainId,targetRegionId,gatewaySiteId:g.id,actorId:g.owner,people,initialFoodKg,constructionKg,freightKg,reserveDebitKg:initialFoodKg+constructionKg+freightKg,loadingStartsAt,loadingEndsAt,arrivesAt};
}
export function humanRegionalDispatchRelief(s, sourceDomainId, targetRegionId, requestedPeople) {
  const q=humanRegionalReliefQuote(s,sourceDomainId,targetRegionId,requestedPeople); if(!q.ok)return q;
  const m=model(s); if(!m)return {ok:false,reason:'Native settlement accounts are unavailable.'};
  s.hungerDomains.domains[sourceDomainId].civicReserve-=q.reserveDebitKg;
  const {protectedKg,committedKg,availableKg,ok,...paid}=q;
  const o={id:`human-regional-relief-${m.orders.length+1}`,...paid,startedAt:n(s.elapsed),deliveredAt:null,initialFoodKg:q.initialFoodKg,foodStockKg:q.initialFoodKg,foodConsumedKg:0,productionFoodKg:0,suppliedPopulation:0,lastSuppliedAt:0,personSeconds:0,restorationProgress:0,restoredPeople:0,ongoingFreightKg:0,productionTransit:[]};
  m.orders.push(o); return {ok:true,orderId:o.id,people:o.people,reserveDebitKg:o.reserveDebitKg,arrivesAt:o.arrivesAt};
}
/** This is the very same base settlement production quote, not a second farm.
 * The donor keeps a full normal diet. Exporting surplus cannot improve its own
 * food coverage above 100%, nor credit the alien/contact treasury. */
export function humanRegionalFoodSurplus(s, siteId, api={}) {
  const t=s.sites?.find(t=>t.id===siteId), r=s.livingPlanet?.regions?.[siteId], base=t&&api.baseRegionalDevelopmentEffects?.(s,t);
  if(['metropolis','meridian','foundry'].includes(siteId))return 0; // These consume the Granary system; they are not three additional farms.
  if(!t || !base || !r || t.ruined || !(t.health>0) || t.administration==='rule')return 0;
  const multiplier=api.nativeFoodMultiplier?.(s,siteId) ?? (.35+.65*Math.min(1,n(r.pools.producers),n(r.pools.soil)*.8+n(r.pools.animals)*.2));
  const domesticRetired=humanRegionalObligationPopulation(s,`site:${siteId}`);
  const downstreamNeed=siteId==='granary'?sum(['metropolis','meridian','foundry'].map(id=>n(s.sites?.find(x=>x.id===id)?.population))):0;
  return Math.max(0,n(base.food)*multiplier*n(earthSiteForState(s,siteId)?.population)-domesticRetired-n(t.population)-downstreamNeed)*C.foodRate;
}
export function humanRegionalServicesTick(s, dt, api={}) {
  const m=model(s); if(!m||s.ending||!(dt>0)||!Number.isFinite(dt)||n(s.elapsed)<=m.lastTickAt)return;
  const elapsed=Math.min(dt,n(s.elapsed)-m.lastTickAt);m.lastTickAt=n(s.elapsed);
  const assigned=new Map();
  for(const o of orders(s)) {
    o.suppliedPopulation=0;
    const originalGateway=s.sites?.find(t=>t.id===o.gatewaySiteId);
    if(n(s.elapsed)<o.arrivesAt || !originalGateway || originalGateway.owner!==o.actorId || originalGateway.ruined || !(originalGateway.health>.5) || originalGateway.administration==='rule')continue;
    if(o.deliveredAt===null)o.deliveredAt=n(s.elapsed);
    if(o.restoredPeople<o.people && humanRegionalObligationPopulation(s,o.targetRegionId)>0 && gateway(s,definition(s,o.sourceDomainId))) {
      o.restorationProgress=Math.min(C.restorationSeconds,o.restorationProgress+elapsed);
      if(o.restorationProgress>=C.restorationSeconds) {
        let restore=Math.min(o.people-o.restoredPeople,humanRegionalObligationPopulation(s,o.targetRegionId),Math.max(0,humanRegionalNativeFoodCapacity(s,o.targetRegionId,api)-sum(m.substitutions.filter(x=>x.regionId===o.targetRegionId).map(x=>x.restoredPeople))));
        for(const sub of m.substitutions.filter(x=>x.regionId===o.targetRegionId)) {
          const take=Math.min(restore,sub.people-sub.restoredPeople);sub.restoredPeople+=take;o.restoredPeople+=take;restore-=take;
          if(restore<=0)break;
        }
      }
    }
    const availableNeed=Math.max(0,need(s,o.targetRegionId)-(assigned.get(o.targetRegionId)||0));
    const target=Math.min(o.people,availableNeed), demand=target*C.foodRate*elapsed;
    for(const packet of o.productionTransit.filter(p=>p.arrivesAt<=n(s.elapsed)))o.foodStockKg+=packet.foodKg;
    o.productionTransit=o.productionTransit.filter(p=>p.arrivesAt>n(s.elapsed));
    // Continued exports use the same production quote, reserve their own real
    // freight consumables and cross a positive-duration corridor. Nothing is
    // replenished in a treasury, and no remote harvest arrives instantaneously.
    const pipeline=sum(o.productionTransit.map(p=>p.foodKg));
    let desired=Math.min(Math.max(0,target*C.foodRate*C.supplySeconds-o.foodStockKg-pipeline),o.initialFoodKg/C.supplySeconds*elapsed);
    const donorBudget=humanRegionalDonorBudget(s,o.sourceDomainId);
    desired=Math.min(desired,donorBudget.availableKg/C.freightFraction);
    let production=0;
    if(desired>0) {
      const d=definition(s,o.sourceDomainId);
      for(const id of d?.gatewaySiteIds || []) {
        const key=`producer:${id}`, available=Math.max(0,humanRegionalFoodSurplus(s,id,api)*elapsed-(assigned.get(key)||0));
        const take=Math.min(available,desired-production);
        production+=take;assigned.set(key,(assigned.get(key)||0)+take);
        if(production>=desired)break;
      }
      if(production>0) {
        const freight=production*C.freightFraction;
        s.hungerDomains.domains[o.sourceDomainId].civicReserve-=freight;
        o.reserveDebitKg+=freight;o.ongoingFreightKg+=freight;o.productionFoodKg+=production;
        const travel=o.sourceDomainId===regionDomain(s,o.targetRegionId)?C.localTransitSeconds:C.neighborTransitSeconds;
        const arrivesAt=Math.ceil((n(s.elapsed)+travel)/30)*30;
        const existing=o.productionTransit.find(p=>p.arrivesAt===arrivesAt);
        if(existing)existing.foodKg+=production;else o.productionTransit.push({foodKg:production,arrivesAt});
      }
    }
    const consumed=Math.min(o.foodStockKg,demand);o.foodStockKg-=consumed;o.foodConsumedKg+=consumed;
    o.suppliedPopulation=consumed/(C.foodRate*elapsed);o.lastSuppliedAt=n(s.elapsed);o.personSeconds+=o.suppliedPopulation*elapsed;
    assigned.set(o.targetRegionId,(assigned.get(o.targetRegionId)||0)+o.suppliedPopulation);
  }
  if(n(s.elapsed)-m.lastDispatchAt<C.dispatchInterval)return;
  m.lastDispatchAt=n(s.elapsed);
  const observations=Object.entries(s.planetaryCivilization?.observations||{}).filter(([id])=>need(s,id)>=1000000);
  for(const [id]of observations) {
    const targetDomain=regionDomain(s,id);
    for(const did of [targetDomain,...(DOMAIN_NEIGHBORS[targetDomain]||[])]) {
      const q=humanRegionalDispatchRelief(s,did,id);
      if(q.ok)api.note?.(s,`${definition(s,did).name} dispatches food and public-works supplies for ${q.people.toLocaleString('en-US')} people after the service failure. Protected domestic reserves remain at home; delivery is still in transit.`,'story');
    }
  }
}
export function humanRegionalServicesView(s) {
  return {scope:'Independent humanitarian food relief, not alien biomass or restored autonomous industry. Only delivered, consumed food counts as coverage; baseline water and housing must remain available.',orders:structuredClone(orders(s)),reserveSpentKg:sum(orders(s).map(o=>o.reserveDebitKg)),foodInTransitKg:sum(orders(s).filter(o=>o.deliveredAt===null).map(o=>o.foodStockKg))+sum(orders(s).flatMap(o=>o.productionTransit).map(p=>p.foodKg)),deliveredFoodStockKg:sum(orders(s).filter(o=>o.deliveredAt!==null).map(o=>o.foodStockKg)),foodConsumedKg:sum(orders(s).map(o=>o.foodConsumedKg)),productionFoodKg:sum(orders(s).map(o=>o.productionFoodKg)),constructionKg:sum(orders(s).map(o=>o.constructionKg)),freightKg:sum(orders(s).map(o=>o.freightKg+o.ongoingFreightKg)),personSeconds:sum(orders(s).map(o=>o.personSeconds)),suppliedPopulation:sum([...new Set(orders(s).map(o=>o.targetRegionId))].map(id=>humanRegionalAlternativeCapacity(s,id))),restoredPeople:sum(orders(s).map(o=>o.restoredPeople)),substitutions:structuredClone(model(s)?.substitutions||[])};
}
export function restoreHumanRegionalServices(raw,s) {
  if(raw===undefined)return createHumanRegionalServices(s);
  const fail=()=>{throw new Error('Human regional relief accounting is malformed.');};
  const valid=x=>Number.isFinite(x)&&x>=0, close=(a,b)=>Math.abs(a-b)<=1e-10*Math.max(1,a,b);
  if(!raw||raw.version!==1||!valid(raw.lastTickAt)||raw.lastTickAt>n(s.elapsed)||!valid(raw.lastDispatchAt)||raw.lastDispatchAt>n(s.elapsed)||!Array.isArray(raw.orders)||raw.orders.length>C.receiptLimit||!Array.isArray(raw.substitutions)||raw.substitutions.length>C.receiptLimit)fail();
  const shape=(x,keys)=>{if(!x||typeof x!=='object'||Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k)))fail();};
  shape(raw,['version','lastTickAt','lastDispatchAt','orders','substitutions']);
  const ids=new Set();
  for(const [i,o]of raw.orders.entries()) {
    shape(o,'id sourceDomainId targetRegionId gatewaySiteId actorId people initialFoodKg constructionKg freightKg reserveDebitKg loadingStartsAt loadingEndsAt arrivesAt startedAt deliveredAt foodStockKg foodConsumedKg productionFoodKg suppliedPopulation lastSuppliedAt personSeconds restorationProgress restoredPeople ongoingFreightKg productionTransit'.split(' '));
    if(!o||o.id!==`human-regional-relief-${i+1}`||ids.has(o.id)||!definition(s,o.sourceDomainId)?.terrestrial||!regionDomain(s,o.targetRegionId)||!definition(s,o.sourceDomainId).gatewaySiteIds.includes(o.gatewaySiteId)||typeof o.actorId!=='string')fail();ids.add(o.id);
    for(const key of ['people','initialFoodKg','constructionKg','freightKg','reserveDebitKg','loadingStartsAt','loadingEndsAt','arrivesAt','startedAt','foodStockKg','foodConsumedKg','productionFoodKg','suppliedPopulation','lastSuppliedAt','personSeconds','restorationProgress','restoredPeople','ongoingFreightKg'])if(!valid(o[key]))fail();
    if(o.people>C.packagePeople||!Number.isSafeInteger(o.people)||o.people<1||o.startedAt>n(s.elapsed)||o.loadingStartsAt<o.startedAt||o.loadingEndsAt<o.loadingStartsAt+C.minimumLoadingSeconds||o.arrivesAt<o.loadingEndsAt+C.localTransitSeconds||o.lastSuppliedAt>n(s.elapsed)||o.suppliedPopulation>o.people+EPS||o.restoredPeople>o.people||o.restorationProgress>C.restorationSeconds||o.restoredPeople>0&&o.restorationProgress<C.restorationSeconds)fail();
    if(o.deliveredAt!==null&&(!valid(o.deliveredAt)||o.deliveredAt<o.arrivesAt||o.deliveredAt>n(s.elapsed)))fail();
    if(o.deliveredAt===null&&(o.foodConsumedKg>0||o.productionFoodKg>0||o.personSeconds>0||o.restorationProgress>0))fail();
    if(o.deliveredAt!==null&&(o.restorationProgress>n(s.elapsed)-o.deliveredAt+.251||o.personSeconds>o.people*(n(s.elapsed)-o.deliveredAt+.251)+EPS))fail();
    if(!Array.isArray(o.productionTransit)||o.productionTransit.length>16)fail();
    for(const packet of o.productionTransit){shape(packet,['foodKg','arrivesAt']);if(!valid(packet.foodKg)||!valid(packet.arrivesAt)||packet.arrivesAt<o.startedAt+C.localTransitSeconds)fail();}
    if(!close(o.ongoingFreightKg,o.productionFoodKg*C.freightFraction))fail();
    if(!close(o.initialFoodKg,o.people*C.foodRate*C.supplySeconds)||!close(o.constructionKg,o.people*C.constructionPerPerson)||!close(o.freightKg,o.initialFoodKg*C.freightFraction)||!close(o.reserveDebitKg,o.initialFoodKg+o.constructionKg+o.freightKg+o.ongoingFreightKg)||!close(o.initialFoodKg+o.productionFoodKg,o.foodStockKg+o.foodConsumedKg+sum(o.productionTransit.map(p=>p.foodKg)))||!close(o.foodConsumedKg,o.personSeconds*C.foodRate))fail();
  }
  for(const [i,sub] of raw.substitutions.entries()) {
    shape(sub,['receiptId','regionId','people','restoredPeople','committedAt']);
    if(!sub||typeof sub.receiptId!=='string'||!sub.receiptId||raw.substitutions.slice(0,i).some(x=>x.receiptId===sub.receiptId)||!regionDomain(s,sub.regionId)||!Number.isSafeInteger(sub.people)||sub.people<1||!valid(sub.restoredPeople)||sub.restoredPeople>sub.people||!valid(sub.committedAt)||sub.committedAt>n(s.elapsed))fail();
  }
  for(const id of new Set(raw.substitutions.map(x=>x.regionId)))if(!close(sum(raw.substitutions.filter(x=>x.regionId===id).map(x=>x.restoredPeople)),sum(raw.orders.filter(o=>o.targetRegionId===id).map(o=>o.restoredPeople))))fail();
  return structuredClone(raw);
}

/** Explicit non-extractable domestic FOOD capacity. Continental remainders use
 * their fixed initial domestic provision, just as named sites have authored
 * base food coverage. Migration creates demand, never additional capacity. */
export function humanRegionalNativeFoodCapacity(s,regionId,api={}) {
  if(regionId.startsWith('domain:')) {
    const id=regionId.slice(7),r=s.hungerDomains?.domains?.[id];
    const e=livingPlanetDomainEffects(s,id),p=s.livingPlanet?.domains?.[id]?.pools;
    const quality=p?Math.min(e.nativeIntegrity,n(p.producers)*.6+n(p.soil)*.2+n(p.water)*.1+n(p.animals)*.1):e.nativeIntegrity;
    return n(r?.initialPopulation)*clamp(quality);
  }
  const id=regionId.slice(5),t=s.sites?.find(t=>t.id===id),last=s.livingPlanet?.settlements?.[id]?.lastCycle;
  const base=t&&api.baseRegionalDevelopmentEffects?.(s,t);
  const coverage=base?n(base.food):n(last?.baseFoodCoverage);
  const multiplier=api.nativeFoodMultiplier?.(s,id) ?? (.35+.65*Math.min(1,n(s.livingPlanet?.regions?.[id]?.pools?.producers),n(s.livingPlanet?.regions?.[id]?.pools?.soil)*.8+n(s.livingPlanet?.regions?.[id]?.pools?.animals)*.2));
  return n(earthSiteForState(s,id)?.population)*coverage*multiplier;
}
export function humanRegionalObligationPopulation(s,regionId) {
  const rows=(model(s)?.substitutions||[]).filter(x=>x.regionId===regionId);
  return Math.max(0,sum(rows.map(x=>x.people))-Math.min(sum(rows.map(x=>x.restoredPeople)),humanRegionalNativeFoodCapacity(s,regionId)));
}
export function humanRegionalSubstitutionQuote(s,regionId,people,api={}) {
  if(!Number.isSafeInteger(people)||people<1)return {ok:false,reason:'Choose an exact positive number of residents.'};
  const remaining=Math.max(0,humanRegionalNativeFoodCapacity(s,regionId,api)-humanRegionalObligationPopulation(s,regionId));
  if(people>remaining+EPS)return {ok:false,reason:'This exceeds actual domestic food capacity available to retire.',availablePeople:Math.floor(remaining)};
  if((model(s)?.substitutions?.length||0)>=C.receiptLimit)return {ok:false,reason:'The bounded domestic-capacity ledger is full.'};
  return {ok:true,availablePeople:Math.floor(remaining),scope:'Retire this much domestic food production only. Existing water and shelter remain independent. Restoring food production requires paid goods, delivery and public works.'};
}
export function humanRegionalSubstitutionCommit(s,regionId,people,{receiptId}={}) {
  const m=model(s);if(!m||typeof receiptId!=='string'||!receiptId)return {ok:false,reason:'A commissioned public contract receipt is required.'};
  const prior=m.substitutions.find(x=>x.receiptId===receiptId);if(prior)return {ok:prior.regionId===regionId&&prior.people===people,alreadyCommitted:true};
  const q=humanRegionalSubstitutionQuote(s,regionId,people);if(!q.ok)return q;
  m.substitutions.push({receiptId,regionId,people,restoredPeople:0,committedAt:n(s.elapsed)});
  return {ok:true,people};
}
export function humanRegionalSubstitutionView(s,regionId,api={}) {
  const baseline=humanRegionalNativeFoodCapacity(s,regionId,api),retired=humanRegionalObligationPopulation(s,regionId);
  return {baselineFoodCapacity:baseline,mothballedFoodCapacity:retired,activeNativeFoodCapacity:Math.max(0,baseline-retired),temporaryFoodRelief:humanRegionalAlternativeCapacity(s,regionId),restoredFoodCapacity:sum((model(s)?.substitutions||[]).filter(x=>x.regionId===regionId).map(x=>x.restoredPeople))};
}

export function humanRegionalUnmetFoodSubstitution(s,regionId) { return Math.max(0,humanRegionalObligationPopulation(s,regionId)-alienServed(s,regionId)-humanRegionalAlternativeCapacity(s,regionId)); }
