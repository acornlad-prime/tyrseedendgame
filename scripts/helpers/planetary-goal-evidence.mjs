/** Independent evidence arithmetic, never a replacement for native integration tests.
 * Samples retain native ledgers plus the hash of the complete source checkpoint.
 * An authored service capacity, ownership claim or one-frame peak is not success.
 */
import { createHash } from 'node:crypto';
import {getView} from '../../src/engine.js';
import {settlementHabitatCapacity,settlementResidentPopulation,settlementSupportFraction} from '../../src/settlement.js';
import {operationalIndependence} from '../../src/operational-independence.js';
import {territorialAccess} from '../../src/governance.js';
const sum = values => values.reduce((a, b) => a + b, 0);
const finite = n => Number.isFinite(n) && n >= 0;
const sha = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const PLANETARY_GOAL_THRESHOLDS = Object.freeze({
  servedPopulation: 100_000_000, sustainedSeconds: 120, maxSampleGapSeconds: 30,
  regions: 2, physicalAreaKm2: 1000, densityKgPerKm2: 500_000,
  serviceKgPerPersonSecond: .001, migrationArrivals: 1_000_000,
});
export function capturePlanetaryEvidence(state, regions, forecast = null) {
  if (!Array.isArray(regions)) throw new Error('Supply the native derived regional census.');
  const ps = state.planetaryScale;
  const cohorts=state.settlements?.cohorts||[],stellar=(state.sites||[]).filter(t=>t.act===5&&cohorts.some(c=>c.location==='site'&&c.siteId===t.id));
  const f=stellar.length?(forecast||getView(state,{includePlanning:false})):null;
  const offworld={cohorts:structuredClone(cohorts),fleetHistory:structuredClone(state.fleet?.history||[]),
    earthSiteIds:(state.sites||[]).filter(t=>(t.act||1)<5).map(t=>t.id),
    settlements:stellar.map(t=>{const r=f.siteRates?.[t.id]||{},viability=operationalIndependence(state,t,f);return {
      id:t.id,act:t.act,population:t.population,residents:settlementResidentPopulation(state,t),
      habitatCapacity:settlementHabitatCapacity(state,t),supportFraction:settlementSupportFraction(state,t,r),
      health:t.health,service:r.service,maintenanceFactor:r.maintenanceFactor,viability,
      lawful:!!(t.owned&&!t.ruined&&!t.lineage&&t.administration!=='rule'&&(!t.owner||territorialAccess(state,t))&&!f.authorityReasons?.[t.id]),
    };})};
  return {
    elapsed: state.elapsed, sourceStateSha256: sha(state),
    districts: structuredClone(ps?.districts || []), links: structuredClone(ps?.links || []),
    priming: structuredClone(ps?.priming || []), primingSpentKg: ps?.primingSpentKg || 0,
    domainLedgers: structuredClone(ps?.domains || {}), transfers: structuredClone(ps?.transfers || []),
    regions: regions.map(r => ({ id: r.id, continent:r.continent, population: r.population, servedPopulation: r.servedPopulation })),
    personSeconds: ps?.personSeconds || 0, operatingSeconds: ps?.operatingSeconds || 0,
    transport: structuredClone(state.regionalTransport || null),
    civilization: structuredClone(state.planetaryCivilization || null),
    humanServices: structuredClone(state.livingPlanet?.humanServices || null),
    offworld,
  };
}
export function inspectPlanetarySample(sample, thresholds = PLANETARY_GOAL_THRESHOLDS) {
  const errors = [], districts = sample?.districts || [], regions = sample?.regions || [];
  const check = (ok, why) => { if (!ok) errors.push(why); };
  check(finite(sample?.elapsed), 'Sample elapsed time is invalid.');
  check(/^[a-f0-9]{64}$/.test(sample?.sourceStateSha256 || ''), 'The source state fingerprint is missing.');
  const ids = new Set();
  for (const r of regions) {
    check(typeof r.id === 'string' && !ids.has(r.id), 'Regional census IDs must be unique.'); ids.add(r.id);
    check(Number.isSafeInteger(r.population) && r.population >= 0, `Invalid actual population in ${r.id}.`);
    check(finite(r.servedPopulation) && r.servedPopulation <= r.population, `Service reach exceeds actual residents in ${r.id}.`);
    const nativeServed = sum(districts.filter(d => d.regionId === r.id).map(d => d.servedPopulation));
    check(Math.abs(nativeServed - r.servedPopulation) < .001, `Displayed service reach disagrees with district receipts in ${r.id}.`);
  }
  const districtIds = new Set();
  for (const d of districts) {
    check(!districtIds.has(d.id), 'District IDs must be unique.'); districtIds.add(d.id);
    check(ids.has(d.regionId), `District ${d.id} has no census region.`);
    for (const key of ['areaKm2','capitalKg','biomass','importedKg','exportedKg','producedKg','upkeepKg','serviceKg','wasteKg','workSpentKg','personSeconds','servedPopulation'])
      check(finite(d[key]), `District ${d.id} has invalid ${key}.`);
    check(Math.abs(d.capitalKg - d.areaKm2 * thresholds.densityKgPerKm2) <= Math.max(.001, d.capitalKg * 1e-9), `District ${d.id} claims tissue without matching physical capital.`);
    for (const key of ['adaptationCapitalKg','adaptationStockKg']) check(finite(d[key] ?? 0), `District ${d.id} has invalid ${key}.`);
    const incoming = d.importedKg + d.producedKg;
    const accounted = d.capitalKg + d.biomass + d.exportedKg + d.upkeepKg + d.serviceKg + d.workSpentKg + (d.adaptationCapitalKg ?? 0) + (d.adaptationStockKg ?? 0);
    check(Math.abs(incoming - accounted) <= Math.max(.01, incoming * 1e-8), `District ${d.id} material receipts do not balance.`);
    check(finite(d.primingExportedKg??0)&&finite(d.primingImportedKg??0)&&(d.primingExportedKg??0)<=d.exportedKg+.001&&(d.primingImportedKg??0)<=d.importedKg+.001,`District ${d.id} restart receipts exceed its actual material ledger.`);
    check(d.serviceKg + .001 >= d.personSeconds * thresholds.serviceKgPerPersonSecond, `District ${d.id} claims service time without enough consumed material.`);
    check(d.servedPopulation <= 0 || (d.operating === true && d.health > 0 && d.operatingFactor > 0), `Inactive district ${d.id} still claims current service.`);
  }
  const substitutionIds=new Set();
  for(const r of sample.humanServices?.substitutions||[]){
    check(typeof r.receiptId==='string'&&!substitutionIds.has(r.receiptId)&&ids.has(r.regionId)&&Number.isSafeInteger(r.people)&&r.people>0&&finite(r.restoredPeople)&&r.restoredPeople<=r.people,'Domestic-capacity substitution receipts must identify unique, conserved actual capacity.');substitutionIds.add(r.receiptId);
  }
  const primingExported = sum(districts.map(d=>d.primingExportedKg??0)), primingImported = sum(districts.map(d=>d.primingImportedKg??0));
  const primingAccounted = (sample.primingSpentKg??0)+primingImported+sum((sample.priming||[]).map(p=>p.amount));
  check(Math.abs(primingExported-primingAccounted)<=Math.max(.01,primingExported*1e-8),'Paid restart cargo, delivered reserves and pumping fuel do not conserve source exports.');
  const measured = {
    areaKm2: sum(districts.map(d => d.areaKm2)), capitalKg: sum(districts.map(d => d.capitalKg)),
    servedPopulation: sum(regions.map(r => r.servedPopulation)), population: sum(regions.map(r => r.population)),
    servedRegionCount: regions.filter(r => r.servedPopulation > 0).length,
    serviceKg: sum(districts.map(d => d.serviceKg)), personSeconds: sum(districts.map(d => d.personSeconds)),
    arrivedPopulation: sum((sample?.transport?.orders || []).filter(o => o.kind === 'evacuate').map(o => o.delivered)),
    transitPopulation: sum((sample?.transport?.voyages || []).map(v => v.people)),
  };
  return { valid: !errors.length, errors, measured };
}
export function assessPlanetaryEvidence(samples, { provenance, validationMode, assistanceParent, fixtureParent, thresholds = PLANETARY_GOAL_THRESHOLDS } = {}) {
  const after=(s,b)=>!b||s.elapsed>b.elapsed||s.elapsed===b.elapsed&&s.sourceStateSha256!==b.stateSha256;
  const fixtureMode=validationMode==='fixture-assisted-functional-not-earned',resourceMode=fixtureMode||validationMode==='resource-assisted-functional-not-earned';
  const sampleEvidence=samples.map(s=>({elapsed:s.elapsed,sourceStateSha256:s.sourceStateSha256,kind:fixtureMode&&after(s,fixtureParent)?'fixture-assisted-functional-not-earned':resourceMode&&after(s,assistanceParent)?'resource-assisted-functional-not-earned':provenance?.kind==='independent-fresh-createGame'?'earned-campaign-samples':'prepared-or-unspecified-samples'}));
  const evidenceKinds=new Set(sampleEvidence.map(s=>s.kind));
  const inspected = samples.map(s => inspectPlanetarySample(s, thresholds)), errors = inspected.flatMap((r,i) => r.errors.map(e => `Sample ${i}: ${e}`));
  let runStart = null, sustainedSeconds = 0, bestSustainedSeconds = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i], r = inspected[i], previous = samples[i-1], delta = previous ? s.elapsed - previous.elapsed : 0;
    if (previous && (!(delta > 0) || delta > thresholds.maxSampleGapSeconds)) { runStart = null; sustainedSeconds = 0; }
    const qualifies = r.valid && r.measured.servedPopulation >= thresholds.servedPopulation && r.measured.servedRegionCount >= thresholds.regions && r.measured.areaKm2 >= thresholds.physicalAreaKm2;
    if (!qualifies) { runStart = null; sustainedSeconds = 0; continue; }
    if (runStart === null) runStart = s.elapsed;
    sustainedSeconds = s.elapsed - runStart;
    if (previous && runStart < s.elapsed) {
      const paidService = r.measured.serviceKg - inspected[i-1].measured.serviceKg;
      const observedPeopleTime = r.measured.personSeconds - inspected[i-1].measured.personSeconds;
      if (paidService + .001 < thresholds.servedPopulation * delta * thresholds.serviceKgPerPersonSecond || observedPeopleTime + .001 < thresholds.servedPopulation * delta) {
        errors.push(`Sample ${i}: sustained service is not backed by elapsed native payments.`);
        runStart = s.elapsed; sustainedSeconds = 0;
      }
    }
    bestSustainedSeconds = Math.max(bestSustainedSeconds, sustainedSeconds);
  }
  const final = inspected.at(-1)?.measured || null;
  return {
    evidenceKind:evidenceKinds.size>1?(evidenceKinds.has('fixture-assisted-functional-not-earned')?'mixed-assistance-levels':'mixed-earned-and-resource-assisted-samples'):sampleEvidence[0]?.kind||'prepared-or-unspecified-samples', sampleEvidence,
    valid: !errors.length, errors, sampleCount: samples.length,
    sustainedSeconds: bestSustainedSeconds,
    scaleDemonstrated: !errors.length && bestSustainedSeconds >= thresholds.sustainedSeconds,
    migrationArrivalsDemonstrated: !errors.length && (final?.arrivedPopulation || 0) >= thresholds.migrationArrivals,
    final,
    // These arithmetic checks deliberately cannot pronounce the entire user goal met.
    requiresIndependentChecks: ['causal network disruption', 'connected Earth response', 'strategy-specific consequences', 'endings changed mechanically', 'public desktop/mobile controls'],
  };
}

export const PLANETARY_REPRESENTATIVE_ROWS = Object.freeze([
  'cultivation-partnership','parasitism-dominion','conversion-commonwealth','migratory-unified',
]);
function cooperativeReliance(sample){
  const civic=sample.civilization||{},regions=sample.regions||[];
  const serviceAgreements=(civic.agreements||[]).filter(a=>a.kind==='service'&&a.status==='active'&&a.inspection&&a.withdrawal);
  const dependencyByRegion=new Map();
  for(const receipt of sample.humanServices?.substitutions||[]){
    const commissioning=(civic.substitutions||[]).find(t=>t.id===receipt.receiptId&&t.regionId===receipt.regionId&&t.status==='active'&&t.progress>=120&&t.duration===120&&t.people===receipt.people&&t.paid>=t.people*.02);
    const compact=serviceAgreements.some(a=>a.regionId===receipt.regionId);
    const occupiedHere=(civic.occupations||[]).some(o=>o.regionId===receipt.regionId&&o.status==='active');
    if(commissioning&&compact&&!occupiedHere&&finite(receipt.people)&&finite(receipt.restoredPeople)&&receipt.restoredPeople<=receipt.people)dependencyByRegion.set(receipt.regionId,(dependencyByRegion.get(receipt.regionId)||0)+receipt.people-receipt.restoredPeople);
  }
  for(const [id,people] of dependencyByRegion){const r=regions.find(r=>r.id===id);dependencyByRegion.set(id,Math.min(people,r?.population||0,r?.servedPopulation||0));}
  const essentialDependentPopulation=sum([...dependencyByRegion.values()]),dependentIndependentRegions=[...dependencyByRegion.values()].filter(n=>n>0).length;
  return {essentialDependentPopulation,dependentIndependentRegions,regionIds:[...dependencyByRegion.keys()],historicallyCommissionedPeople:sum((sample.humanServices?.substitutions||[]).map(r=>r.people)),restoredPeople:sum((sample.humanServices?.substitutions||[]).map(r=>r.restoredPeople))};
}
/** Separate historical proof: later paid native restoration is not failure. */
export function assessCooperativeReliance(samples){
  let start=null,best=0,window=[],proof=[];
  for(let i=0;i<samples.length;i++){
    const s=samples[i],r=cooperativeReliance(s),previous=samples[i-1],delta=previous?s.elapsed-previous.elapsed:0;
    let qualifies=inspectPlanetarySample(s).valid&&r.essentialDependentPopulation>=10000000&&r.dependentIndependentRegions>=2;
    if(previous&&(!(delta>0)||delta>30)){start=null;window=[];}
    if(qualifies&&previous&&start!==null){
      const ids=new Set(r.regionIds),total=(sample,key)=>sum((sample.districts||[]).filter(d=>ids.has(d.regionId)).map(d=>d[key]));
      if(total(s,'serviceKg')-total(previous,'serviceKg')+.001<10000000*.001*delta||total(s,'personSeconds')-total(previous,'personSeconds')+.001<10000000*delta)qualifies=false;
    }
    if(!qualifies){start=null;window=[];continue;}
    start??=s.elapsed;window.push({elapsed:s.elapsed,sha256:s.sourceStateSha256});
    if(s.elapsed-start>=best){best=s.elapsed-start;proof=[...window];}
  }
  const final=samples.length?cooperativeReliance(samples.at(-1)):null;
  return {ready:best>=120,sustainedSeconds:best,sourceStates:proof,final};
}

/** Preserve actual witnessed landings beyond the bounded native event history.
 * Every witness remains tied to its full checkpoint hash; this is evidence, not
 * a simulated passenger registry or permission to fabricate missing events. */
export function captureMigrationLandingWitnesses(sample){
 const x=sample?.offworld;if(!x)return [];
 const events=x.fleetHistory||[],out=[];
 for(const landing of events.filter(e=>e.kind==='landed-passengers')){
  let detail;try{detail=JSON.parse(landing.detail);}catch{continue;}
  const arrival=events.find(e=>e.id===detail.arrivalEventId&&e.kind==='arrived'),departure=events.find(e=>e.id===detail.departureEventId&&e.kind==='departed');
  if(!arrival||!departure||arrival.vesselId!==landing.vesselId||departure.vesselId!==landing.vesselId||arrival.siteId!==landing.siteId||departure.targetId!==landing.siteId||!x.earthSiteIds.includes(departure.siteId)||!(departure.time<=arrival.time&&arrival.time<=landing.time))continue;
  if(!Array.isArray(detail.cohortIds)||new Set(detail.cohortIds).size!==detail.cohortIds.length)continue;
  out.push({id:landing.id,sourceStateSha256:sample.sourceStateSha256,observedAt:sample.elapsed,landing:structuredClone(landing),arrival:structuredClone(arrival),departure:structuredClone(departure),
   cohorts:detail.cohortIds.map(id=>x.cohorts.find(c=>c.id===id)).filter(c=>c?.location==='site'&&c.siteId===landing.siteId&&c.settledAt===landing.time).map(c=>({id:c.id,count:c.count,regionalArrivalId:c.regionalArrivalId,settledAt:c.settledAt}))});
 }
 return out;
}
export function inspectOffworldMigration(sample,witnesses=[]){
 const x=sample.offworld||{},cohorts=x.cohorts||[],receipts=sample.transport?.passengerReceipts||[],civic=sample.civilization||{};
 if(new Set(receipts.map(r=>r.id)).size!==receipts.length)return {met:false,landedPopulation:0,waves:0,reason:'Duplicate regional receipts.'};
 const records=[...witnesses,...captureMigrationLandingWitnesses(sample)],byLanding=new Map(records.map(r=>[r.id,r])),waves=new Map(),seen=new Set();
 let landedPopulation=0,unsupportedPopulation=0;
 for(const c of cohorts){
  if(seen.has(c.id))return {met:false,landedPopulation:0,waves:0,reason:'Duplicate passenger identities.'};seen.add(c.id);
  if(c.location!=='site'||c.consent!=='voluntary'||!Number.isSafeInteger(c.count)||c.count<=0)continue;
  const r=receipts.find(r=>r.id===c.regionalArrivalId),port=c.regionalPortId;
  if(!r||!port||c.originId!==port||!x.earthSiteIds?.includes(port)||r.toId!==`site:${port}`||!r.consentReceiptId)continue;
  const transfer=sample.transfers?.find(t=>t.id===`${r.id}:arrival`);
  if(!transfer||transfer.regionId!==r.toId||transfer.delta!==r.count||transfer.at!==r.arrivedAt)continue;
  const consent=civic.migrationReceipts?.find(a=>a.receiptId===r.consentReceiptId),agreement=civic.agreements?.find(a=>a.id===consent?.agreementId),order=sample.transport?.orders?.find(o=>o.id===r.orderId);
  if(r.consentReceiptId!==`${r.id}:consent`||!consent||consent.count<r.count||agreement?.regionId!==r.fromId||order?.kind!=='evacuate'||order.fromId!==r.fromId||order.toId!==r.toId||order.delivered<sum(receipts.filter(q=>q.orderId===r.orderId).map(q=>q.count)))continue;
  if(![r.count,r.remainingPeople,r.arkBoardedPeople,r.regionalDepartedPeople].every(n=>Number.isSafeInteger(n)&&n>=0)||r.count!==r.remainingPeople+r.arkBoardedPeople+r.regionalDepartedPeople||sum(cohorts.filter(k=>k.regionalArrivalId===r.id).map(k=>k.count))!==r.arkBoardedPeople)continue;
  const host=x.settlements?.find(t=>t.id===c.siteId&&t.act===5);
  if(!host||sum(cohorts.filter(k=>k.location==='site'&&k.siteId===host.id).map(k=>k.count))!==host.residents)continue;
  const witness=[...byLanding.values()].filter(w=>/^[a-f0-9]{64}$/.test(w.sourceStateSha256||'')&&w.observedAt<=sample.elapsed&&w.landing?.kind==='landed-passengers'&&w.arrival?.kind==='arrived'&&w.departure?.kind==='departed'&&w.arrival.vesselId===c.vesselId&&w.departure.vesselId===c.vesselId&&w.arrival.siteId===c.siteId&&w.departure.targetId===c.siteId&&x.earthSiteIds.includes(w.departure.siteId)&&w.departure.time<=w.arrival.time&&w.arrival.time<=w.landing.time&&w.landing.time===c.settledAt&&w.landing?.siteId===c.siteId&&w.landing?.vesselId===c.vesselId&&w.cohorts?.some(k=>k.id===c.id&&k.count>=c.count&&k.regionalArrivalId===r.id)).sort((a,b)=>b.landing.time-a.landing.time)[0];
  if(!witness)continue;
  if(![host.health,host.service,host.maintenanceFactor,host.supportFraction,host.habitatCapacity,host.residents,host.population].every(finite)||!host.lawful||host.health<.8||host.service<.999||host.maintenanceFactor<.999||host.supportFraction<.999||host.habitatCapacity<host.residents||host.population<host.residents||!finite(host.viability?.operatingSurplus)||host.viability.subsidyDependent){unsupportedPopulation+=c.count;continue;}
  landedPopulation+=c.count;const key=witness.arrival.id;waves.set(key,(waves.get(key)||0)+c.count);
 }
 const substantiveWaves=[...waves.values()].filter(n=>n>=100000).length;
 return {met:landedPopulation>=1000000&&substantiveWaves>=2&&unsupportedPopulation===0,landedPopulation,waves:substantiveWaves,unsupportedPopulation};
}

/** A supported settlement must still have an uninterrupted observation window.
 * Historical success remains reportable, but a recovered frame cannot reuse it. */
export function assessMigrationSupport(samples,witnesses=[]){
 let window=[];
 for(const sample of samples){
  const previous=window.at(-1),delta=previous?sample.elapsed-previous.elapsed:0;
  if(previous&&(!(delta>0)||delta>30))window=[];
  if(!inspectPlanetarySample(sample).valid||!inspectOffworldMigration(sample,witnesses).met){window=[];continue;}
  window.push({elapsed:sample.elapsed,sha256:sample.sourceStateSha256});
 }
 const sustainedSeconds=window.length?window.at(-1).elapsed-window[0].elapsed:0;
 return {ready:sustainedSeconds>=120&&new Set(window.map(s=>s.sha256)).size>=5,sustainedSeconds,sourceStates:window};
}

/** Distinct native outcomes. One service benchmark must not erase other approaches. */
export function assessPlanetaryProfile(rowId,samples,{provenance,validationMode,assistanceParent,fixtureParent,relianceEvidence,migrationLandingEvidence=[]}={}){
  if(!PLANETARY_REPRESENTATIVE_ROWS.includes(rowId))throw new Error(`No planetary acceptance profile for ${rowId}.`);
  const arithmetic=assessPlanetaryEvidence(samples,{provenance,validationMode,assistanceParent,fixtureParent});
  const reliance=assessCooperativeReliance(samples);
  const historicalReliance=!!(relianceEvidence?.ready&&relianceEvidence.sustainedSeconds>=120&&relianceEvidence.sourceStates?.length>=5&&relianceEvidence.sourceStates.every(r=>/^[a-f0-9]{64}$/.test(r.sha256)));
  const relianceReady=reliance.ready||historicalReliance;
  const outcome=sample=>{
    const inspected=inspectPlanetarySample(sample),regions=sample.regions||[],civic=sample.civilization||{};
    const occupied=(civic.occupations||[]).filter(o=>o.status==='active'&&o.paid>600&&o.service>=.99&&Math.floor((regions.find(r=>r.id===o.regionId)?.population||0)*o.control)>=10000000);
    const controlledPopulation=sum(occupied.map(o=>Math.floor((regions.find(r=>r.id===o.regionId)?.population||0)*o.control)));
    const voluntary=sum((sample.transfers||[]).filter(t=>t.outcome==='voluntary').map(t=>t.livingPopulation||0));
    const forced=sum((sample.transfers||[]).filter(t=>t.outcome==='forced').map(t=>t.livingPopulation||0));
    const evacuation=(sample.transport?.orders||[]).filter(o=>o.kind==='evacuate');
    const arrivals=sum(evacuation.map(o=>o.delivered)),trips=sum(evacuation.map(o=>o.trips));
    const actualArrivalReceipts=sum((sample.transfers||[]).filter(t=>t.delta>0&&/:arrival$/.test(t.id)).map(t=>t.delta));
    const serviceAgreements=(civic.agreements||[]).filter(a=>a.kind==='service'&&a.status==='active'&&a.inspection&&a.withdrawal);
    const meaningfulContinents=new Set(regions.filter(r=>r.servedPopulation>=10000000&&typeof r.continent==='string').map(r=>r.continent)).size;
    const {essentialDependentPopulation,dependentIndependentRegions,historicallyCommissionedPeople,restoredPeople}=cooperativeReliance(sample);
    const physical=inspected.valid&&inspected.measured.areaKm2>=1000;
    let met=false;
    if(rowId==='cultivation-partnership')met=physical&&inspected.measured.areaKm2>=10000&&meaningfulContinents>=3&&serviceAgreements.length>=3&&relianceReady&&inspected.measured.servedPopulation>=100000000&&inspected.measured.servedRegionCount>=2;
    if(rowId==='parasitism-dominion')met=physical&&occupied.length>=2&&controlledPopulation>=50000000;
    if(rowId==='conversion-commonwealth')met=physical&&voluntary>=1000000&&forced===0;
    const offworld=inspectOffworldMigration(sample,migrationLandingEvidence);
    if(rowId==='migratory-unified')met=physical&&offworld.met;
    return {met,offworld,meaningfulContinents,essentialDependentPopulation,dependentIndependentRegions,historicallyCommissionedPeople,restoredPeople,controlledPopulation,occupiedRegions:occupied.length,voluntaryIncorporated:voluntary,forcedIncorporated:forced,migrationArrivals:arrivals,migrationTrips:trips,actualArrivalReceipts,serviceAgreements:serviceAgreements.length};
  };
  let start=null,best=0,hashes=new Set();
  for(let i=0;i<samples.length;i++){
    const delta=i?samples[i].elapsed-samples[i-1].elapsed:0;
    if(i&&(!(delta>0)||delta>30)){start=null;hashes=new Set();}
    if(!outcome(samples[i]).met){start=null;hashes=new Set();continue;}
    start??=samples[i].elapsed;hashes.add(samples[i].sourceStateSha256);
    if(rowId!=='migratory-unified'||hashes.size>=5)best=Math.max(best,samples[i].elapsed-start);
  }
  const final=samples.length?outcome(samples.at(-1)):null;
  const migrationSupport=rowId==='migratory-unified'?assessMigrationSupport(samples,migrationLandingEvidence):null;
  const trailing=start!==null&&hashes.size>=5?samples.at(-1).elapsed-start:0;
  const sustainedOutcomeSeconds=rowId==='migratory-unified'?trailing:best;
  const ready=arithmetic.valid&&final?.met===true&&sustainedOutcomeSeconds>=120&&(rowId!=='cultivation-partnership'||arithmetic.scaleDemonstrated);
  return {rowId,ready,sustainedOutcomeSeconds,bestSustainedOutcomeSeconds:best,migrationSupport,arithmetic,final,reliance,historicalReliance,
    missing:ready?[]:[rowId==='migratory-unified'&&final?.met!==true?'At least one million receipt-linked people must be currently landed and sustainably supported offworld after two substantive actual Earth-departure waves.':final?.met===true?'The approach-specific paid physical outcome has not been observed for 120 continuous native seconds.':'The current physical outcome, actual services or civic rights no longer meet this approach’s requirements.'],
    fullGoalVerdict:false};
}
/** Replace, rather than append, an observation at the current native timestamp.
 * An ending command can change state without earning another second of proof. */
export function assessCurrentPlanetaryProfile(rowId,history,sample,options={}){
 return assessPlanetaryProfile(rowId,[...history.filter(s=>s.elapsed<sample.elapsed),sample],options);
}
