import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectPlanetarySample, assessPlanetaryEvidence, assessCooperativeReliance, assessPlanetaryProfile, captureMigrationLandingWitnesses, inspectOffworldMigration, assessCurrentPlanetaryProfile } from '../scripts/helpers/planetary-goal-evidence.mjs';
// Synthetic records test the assessor only. They are NOT native simulation evidence.
function sample(elapsed) {
  const districts = ['a','b'].map(id => ({ id,regionId:id,areaKm2:1000,capitalKg:5e8,biomass:100,
    importedKg:5e8+100,producedKg:5e4*elapsed,exportedKg:0,upkeepKg:0,serviceKg:5e4*elapsed,
    wasteKg:0,workSpentKg:0,personSeconds:5e7*elapsed,servedPopulation:5e7,
    operating:true,health:1,operatingFactor:1 }));
  return { elapsed, sourceStateSha256:'a'.repeat(64),districts,
    regions:['a','b'].map(id=>({id,population:1e8,servedPopulation:5e7})),transport:null };
}
test('synthetic paid sustained records pass arithmetic without claiming native or complete goal evidence',()=>{
  const r=assessPlanetaryEvidence([0,30,60,90,120].map(sample));
  assert.equal(r.scaleDemonstrated,true);assert.equal(r.evidenceKind,'prepared-or-unspecified-samples');
  assert.equal(r.sustainedSeconds,120);assert.equal(r.requiresIndependentChecks.length,5);
});
test('a peak, nominal population and unreadable source do not demonstrate sustained scale',()=>{
  assert.equal(assessPlanetaryEvidence([sample(120)]).scaleDemonstrated,false);
  const s=sample(120);s.districts=[];
  assert.equal(inspectPlanetarySample(s).valid,false);
  s.sourceStateSha256='';assert(inspectPlanetarySample(s).errors.some(e=>e.includes('fingerprint')));
});
test('food and water labels cannot count the same regional residents twice',()=>{
  const s=sample(120);s.regions.push({...s.regions[0]});assert.equal(inspectPlanetarySample(s).valid,false);
  const t=sample(120);t.regions[0].servedPopulation=2e8;assert.equal(inspectPlanetarySample(t).valid,false);
});
test('forged footprint, unpaid services and inactive reach fail the independent arithmetic',()=>{
  for(const mutate of [s=>s.districts[0].areaKm2*=2,s=>s.districts[0].serviceKg=0,s=>s.districts[0].operating=false,s=>s.districts[0].biomass+=1000]) {
    const s=sample(120);mutate(s);assert.equal(inspectPlanetarySample(s).valid,false);
  }
});
test('missing samples and nonmonotonic time cannot silently bridge a sustained interval',()=>{
  assert.equal(assessPlanetaryEvidence([sample(0),sample(120)]).scaleDemonstrated,false);
  assert.equal(assessPlanetaryEvidence([0,30,60,30,60,90,120].map(sample)).scaleDemonstrated,false);
});
test('stationary cumulative counters cannot prove services continue to be delivered',()=>{
  const samples=[0,30,60,90,120].map(t=>({...sample(0),elapsed:t}));
  const r=assessPlanetaryEvidence(samples);assert.equal(r.scaleDemonstrated,false);
  assert(r.errors.some(e=>e.includes('native payments')));
});

test('four acceptance profiles require different real native outcome records',async()=>{
 const {assessPlanetaryProfile}=await import('../scripts/helpers/planetary-goal-evidence.mjs');
 const make=()=>[0,30,60,90,120].map(t=>({...sample(t),transfers:[],civilization:{agreements:[],occupations:[]}}));
 const coop=make();for(const s of coop){s.regions.forEach((r,i)=>r.continent=['asia','africa'][i]);s.regions.push({id:'c',continent:'europe',population:1e8,servedPopulation:5e7});const d={...s.districts[0],id:'c',regionId:'c',areaKm2:8000,capitalKg:4e9,importedKg:4e9+100};s.districts.push(d);s.civilization.agreements=['a','b','c'].map(regionId=>({regionId,kind:'service',status:'active',inspection:true,withdrawal:true}));}
 for(const s of coop){s.civilization.substitutions=['a','b'].map(regionId=>({id:`sub-${regionId}`,regionId,status:'active',people:5000000,paid:100000,progress:120,duration:120}));s.humanServices={substitutions:['a','b'].map(regionId=>({receiptId:`sub-${regionId}`,regionId,people:5000000,restoredPeople:0}))};}
 assert.equal(assessPlanetaryProfile('cultivation-partnership',coop).ready,true);
 const laterLoss=structuredClone(coop);const failed=structuredClone(laterLoss.at(-1));failed.elapsed=150;failed.civilization.agreements=[];laterLoss.push(failed);assert.equal(assessPlanetaryProfile('cultivation-partnership',laterLoss).ready,false,'A historical sustained window cannot conceal withdrawn current rights.');
 const aidOnly=structuredClone(coop);for(const s of aidOnly)s.humanServices.substitutions=[];
 assert.equal(assessPlanetaryProfile('cultivation-partnership',aidOnly).ready,false,'Supplementary delivery is not essential dependence.');
 const restored=structuredClone(coop);for(const s of restored)for(const r of s.humanServices.substitutions)r.restoredPeople=r.people;
 assert.equal(assessPlanetaryProfile('cultivation-partnership',restored).ready,false,'Restored independent capacity is no longer retired.');
 const reliance=assessCooperativeReliance(coop);assert.equal(reliance.ready,true);
 assert.equal(assessPlanetaryProfile('cultivation-partnership',restored,{relianceEvidence:reliance}).ready,true,'Genuine sustained reliance remains historical evidence after paid restoration.');
 const transient=assessCooperativeReliance([coop[0]]);assert.equal(transient.ready,false);
 assert.equal(assessPlanetaryProfile('cultivation-partnership',restored,{relianceEvidence:transient}).ready,false,'A single commissioning tick cannot qualify historical dependence.');
 assert.equal(assessPlanetaryProfile('parasitism-dominion',coop).ready,false);
 const oneContinent=structuredClone(coop);for(const s of oneContinent)for(const r of s.regions)r.continent='asia';assert.equal(assessPlanetaryProfile('cultivation-partnership',oneContinent).ready,false);
 const dominion=make();for(const s of dominion)s.civilization.occupations=['a','b'].map(regionId=>({regionId,status:'active',paid:1000,service:1,control:.5}));
 assert.equal(assessPlanetaryProfile('parasitism-dominion',dominion).ready,true);
 const conversion=make();for(const s of conversion)s.transfers=[{id:'conversion-1',delta:-1e6,outcome:'voluntary',livingPopulation:1e6}];
 assert.equal(assessPlanetaryProfile('conversion-commonwealth',conversion).ready,true);
 for(const s of conversion)s.transfers[0].outcome='forced';assert.equal(assessPlanetaryProfile('conversion-commonwealth',conversion).ready,false);
 const migration=make();for(const s of migration){s.transport={orders:[{kind:'evacuate',delivered:1e6,trips:2}],voyages:[]};s.transfers=[{id:'regional-voyage-1:arrival',delta:1e6}];}
 assert.equal(assessPlanetaryProfile('migratory-unified',migration).ready,false,'Earth relocation is staging, never the offworld outcome.');
 for(const s of migration)s.transfers=[];assert.equal(assessPlanetaryProfile('migratory-unified',migration).ready,false);
});

test('paid adaptation reserves remain conserved and cannot masquerade as tissue',()=>{
 const s=sample(120),d=s.districts[0];d.adaptationStockKg=50;d.adaptationCapitalKg=100;d.importedKg+=150;
 assert.equal(inspectPlanetarySample(s).valid,true);
 assert.equal(inspectPlanetarySample(s).measured.capitalKg,1e9);
 d.adaptationStockKg+=100;assert.equal(inspectPlanetarySample(s).valid,false);
});

test('finite restart cargo cannot inflate between source and receiver ledgers',()=>{
 const s=sample(120);s.districts[0].primingExportedKg=1100;s.districts[0].exportedKg=1100;s.districts[0].importedKg+=1100;s.primingSpentKg=100;s.priming=[{amount:1000}];
 assert.equal(inspectPlanetarySample(s).valid,true);
 s.priming[0].amount=1000000;assert.equal(inspectPlanetarySample(s).valid,false);
});

// These are deliberately synthetic assessor fixtures, not earned gameplay.
function offworldSample(elapsed){
 const s=sample(elapsed);s.sourceStateSha256=elapsed.toString(16).padStart(64,'0');
 s.transfers=[];s.transport={orders:[],passengerReceipts:[]};s.civilization={agreements:[],migrationReceipts:[]};
 s.offworld={earthSiteIds:['orbital'],cohorts:[],fleetHistory:[],settlements:[{id:'home',act:5,population:1200000,residents:1200000,habitatCapacity:1300000,supportFraction:1,health:1,service:1,maintenanceFactor:1,lawful:true,viability:{operatingSurplus:1,subsidyDependent:false}}]};
 for(let n=1;n<=2;n++){
  const id=`regional-voyage-${n}`,count=600000;
  s.transport.orders.push({id:`order-${n}`,kind:'evacuate',fromId:'asia',toId:'site:orbital',delivered:count});
  s.transport.passengerReceipts.push({id,orderId:`order-${n}`,fromId:'asia',toId:'site:orbital',consentReceiptId:`${id}:consent`,arrivedAt:0,count,remainingPeople:0,arkBoardedPeople:count,regionalDepartedPeople:0});
  s.transfers.push({id:`${id}:arrival`,regionId:'site:orbital',delta:count,at:0});
  s.civilization.agreements.push({id:`agreement-${n}`,regionId:'asia'});s.civilization.migrationReceipts.push({receiptId:`${id}:consent`,agreementId:`agreement-${n}`,count});
  s.offworld.cohorts.push({id:`cohort-${n}`,count,location:'site',siteId:'home',originId:'orbital',regionalPortId:'orbital',regionalArrivalId:id,vesselId:'vessel-1',consent:'voluntary',settledAt:0});
  s.offworld.fleetHistory.push({id:`departure-${n}`,kind:'departed',vesselId:'vessel-1',siteId:'orbital',targetId:'home',time:0},{id:`arrival-${n}`,kind:'arrived',vesselId:'vessel-1',siteId:'home',time:0},{id:`landing-${n}`,kind:'landed-passengers',vesselId:'vessel-1',siteId:'home',time:0,amount:count,detail:JSON.stringify({arrivalEventId:`arrival-${n}`,departureEventId:`departure-${n}`,cohortIds:[`cohort-${n}`]})});
 }
 return s;
}
test('two actual linked offworld waves, current support and distinct native hashes are required',()=>{
 const samples=[0,30,60,90,120].map(offworldSample);
 assert.equal(assessPlanetaryProfile('migratory-unified',samples).ready,true);
 for(const mutation of [
  s=>s.offworld.cohorts[0].location='ark',
  s=>s.offworld.cohorts[0].location='lost',
  s=>s.offworld.cohorts[0].regionalArrivalId=null,
  s=>s.transport.passengerReceipts[0].consentReceiptId=null,
  s=>s.offworld.settlements[0].habitatCapacity=100000,
  s=>s.offworld.settlements[0].supportFraction=.5,
  s=>s.offworld.settlements[0].viability={operatingSurplus:-1,subsidyDependent:true,reserveSeconds:999999},
  s=>s.offworld.settlements[0].lawful=false,
  s=>s.offworld.fleetHistory.find(e=>e.id==='landing-2').detail=JSON.stringify({arrivalEventId:'arrival-1',departureEventId:'departure-1',cohortIds:['cohort-2']}),
  s=>s.offworld.cohorts.push({...s.offworld.cohorts[0]}),
  s=>s.sourceStateSha256='a'.repeat(64),
 ]){const broken=structuredClone(samples);broken.forEach(mutation);assert.equal(assessPlanetaryProfile('migratory-unified',broken).ready,false);}
});
test('witnesses survive bounded history without counting passengers twice or requiring them still ashore on Earth',()=>{
 const first=offworldSample(0),witnesses=captureMigrationLandingWitnesses(first);
 const samples=[0,30,60,90,120].map(offworldSample);for(const s of samples){s.offworld.fleetHistory=[];s.transport.arrivals={'site:orbital':0};}
 assert.equal(assessPlanetaryProfile('migratory-unified',samples,{migrationLandingEvidence:witnesses}).ready,true);
 assert.equal(inspectOffworldMigration(samples[0],[...witnesses,...witnesses]).landedPopulation,1200000);
 samples.at(-1).offworld.cohorts[0].location='ark';assert.equal(assessPlanetaryProfile('migratory-unified',samples,{migrationLandingEvidence:witnesses}).ready,false);
});
test('a lawful partial re-embark keeps the landed remainder, while original unlinked passengers cannot fill a shortfall',()=>{
 const first=offworldSample(0),witnesses=captureMigrationLandingWitnesses(first),s=offworldSample(30);
 const c=s.offworld.cohorts[0];c.count-=100000;s.offworld.cohorts.push({...c,id:'split-aboard',count:100000,location:'ark',siteId:null});
 s.offworld.settlements[0].residents-=100000;s.offworld.settlements[0].population-=100000;s.offworld.fleetHistory=[];
 assert.equal(inspectOffworldMigration(s,witnesses).landedPopulation,1100000);assert.equal(inspectOffworldMigration(s,witnesses).met,true);
 c.count-=200000;s.offworld.cohorts.at(-1).count+=200000;s.offworld.settlements[0].residents-=200000;s.offworld.settlements[0].population-=200000;
 s.offworld.cohorts.push({id:'original-town',count:30000,location:'site',siteId:'home',consent:'voluntary'});s.offworld.settlements[0].residents+=30000;s.offworld.settlements[0].population+=30000;
 assert.equal(inspectOffworldMigration(s,witnesses).landedPopulation,900000);assert.equal(inspectOffworldMigration(s,witnesses).met,false);
});

test('Migration must regain a trailing uninterrupted120 seconds after observed support failure',()=>{
 const history=[0,30,60,90,120].map(offworldSample),failed=offworldSample(150);failed.offworld.settlements[0].supportFraction=.5;
 history.push(failed,offworldSample(180));
 let result=assessPlanetaryProfile('migratory-unified',history);
 assert.equal(result.ready,false);assert.equal(result.bestSustainedOutcomeSeconds,120);assert.equal(result.sustainedOutcomeSeconds,0);assert.equal(result.migrationSupport.ready,false);
 history.push(...[210,240,270,300].map(offworldSample));result=assessPlanetaryProfile('migratory-unified',history);
 assert.equal(result.ready,true);assert.equal(result.sustainedOutcomeSeconds,120);assert.equal(result.migrationSupport.ready,true);
});
test('exact same-timestamp ending state replaces observation without fabricating time or erasing valid support',()=>{
 const history=[0,30,60,90,120].map(offworldSample),current=offworldSample(120);current.sourceStateSha256='f'.repeat(64);
 const result=assessCurrentPlanetaryProfile('migratory-unified',history,current);
 assert.equal(result.ready,true);assert.equal(result.sustainedOutcomeSeconds,120);assert.equal(result.migrationSupport.sourceStates.length,5);assert.equal(result.migrationSupport.sourceStates.at(-1).sha256,'f'.repeat(64));
 const tooSoon=assessCurrentPlanetaryProfile('migratory-unified',history.slice(0,4),offworldSample(90));assert.equal(tooSoon.ready,false);assert.equal(tooSoon.migrationSupport.sustainedSeconds,90);
 current.offworld.settlements[0].supportFraction=0;assert.equal(assessCurrentPlanetaryProfile('migratory-unified',history,current).migrationSupport.ready,false);
 const relinquished=offworldSample(120);relinquished.districts=[];relinquished.regions=[];
 const after=assessCurrentPlanetaryProfile('migratory-unified',history,relinquished);assert.equal(after.ready,false);assert.equal(after.migrationSupport.ready,true,'Legitimate Earth tissue relinquishment does not erase current supported offworld residents.');
});

test('assisted evidence classification retains earned history without relabeling funded continuation',()=>{
 const provenance={kind:'independent-fresh-createGame'}, samples=[0,30,60].map(sample), parent={elapsed:30,stateSha256:samples[1].sourceStateSha256};
 const options={provenance,validationMode:'resource-assisted-functional-not-earned',assistanceParent:parent};
 const mixed=assessPlanetaryEvidence(samples,options);
 assert.equal(mixed.evidenceKind,'mixed-earned-and-resource-assisted-samples');
 assert.deepEqual(mixed.sampleEvidence.map(s=>s.kind),['earned-campaign-samples','earned-campaign-samples','resource-assisted-functional-not-earned']);
 assert.equal(assessPlanetaryEvidence(samples.slice(2),options).evidenceKind,'resource-assisted-functional-not-earned');
 assert.equal(assessPlanetaryEvidence(samples.slice(0,2),options).evidenceKind,'earned-campaign-samples');
 const fundedSameTime={...samples[1],sourceStateSha256:'f'.repeat(64)};
 assert.equal(assessPlanetaryEvidence([fundedSameTime],options).evidenceKind,'resource-assisted-functional-not-earned');
 assert.equal(assessPlanetaryEvidence(samples,{provenance}).evidenceKind,'earned-campaign-samples');
});

test('mature-infrastructure setup labels only its boundary and later frames as fixture assistance',()=>{
 const provenance={kind:'independent-fresh-createGame'},samples=[0,30,60,90,120].map(sample),assistanceParent={elapsed:30,stateSha256:samples[1].sourceStateSha256},fixtureParent={elapsed:90,stateSha256:samples[3].sourceStateSha256};
 const options={provenance,validationMode:'fixture-assisted-functional-not-earned',assistanceParent,fixtureParent};
 const r=assessPlanetaryEvidence(samples,options);
 assert.equal(r.evidenceKind,'mixed-assistance-levels');
 assert.deepEqual(r.sampleEvidence.map(s=>s.kind),['earned-campaign-samples','earned-campaign-samples','resource-assisted-functional-not-earned','resource-assisted-functional-not-earned','fixture-assisted-functional-not-earned']);
 const sameTime={...samples[3],sourceStateSha256:'f'.repeat(64)};
 assert.equal(assessPlanetaryEvidence([sameTime],options).evidenceKind,'fixture-assisted-functional-not-earned');
 assert.equal(assessPlanetaryEvidence(samples.slice(4),options).evidenceKind,'fixture-assisted-functional-not-earned');
 assert.equal(assessPlanetaryEvidence(samples.slice(0,2),options).evidenceKind,'earned-campaign-samples');
});
