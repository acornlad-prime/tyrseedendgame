import test from 'node:test';import assert from 'node:assert/strict';
import {fixture,seed} from './fixtures/planetary-war-v047/authored.js';
import {planetaryWarAction,planetaryWarActionQuote,planetaryWarTick,planetaryWarHarvestAccess,recordPlanetaryWarObservation,restorePlanetaryWar,planetaryWarArteryAccess,planetaryHumanOperation,planetaryWarObservedTransitTargets} from '../src/planetary-war.js';
import {planetaryMetabolismAction,planetaryMetabolismTick,planetaryMetabolismProof,planetaryCombatReservation} from '../src/planetary-metabolism.js';
import {controlPlanetaryTheaterArea} from '../src/planetary-theaters.js';
import {observedCountermeasure,recordObservedTactic} from '../src/planetary-war-operations.js';
const id='sa_southern',api={planetaryWarHarvestAccess,recordPlanetaryWarObservation,planetaryGeneticCapability:()=>({ok:true})};
const advance=(s,seconds)=>{for(let i=0;i<seconds;i++){s.elapsed++;planetaryWarTick(s,1,api);}};
function order(s,mode,p={}){const x=planetaryWarAction(s,'planetary-assault',{sourceTheaterId:id,targetTheaterId:id,operationMode:mode,assaultKg:10000,infiltrationKg:0,defenseKg:20000,fuelKg:100000,areaKm2:.1,serviceSeconds:60,...p},api);assert.equal(x?.ok,true,x?.reason);return s.planetaryWar.assaults.find(o=>o.id===x.operationId);}
function valid(s){assert.deepEqual(restorePlanetaryWar(s.planetaryWar,s),s.planetaryWar);assert(planetaryMetabolismProof(s,api).conserved);}
test('observed tactic memory is local, bounded, decays, rejects duplicate/old source receipts and cannot see silent tactics',()=>{
 const s=fixture();assert.equal(observedCountermeasure(s,id),null);
 for(const [at,sourceId]of [[0,'a'],[60,'b'],[120,'c']]){s.elapsed=at;assert(recordPlanetaryWarObservation(s,{theaterId:id,kind:'attack',sourceId,swarmMassKg:1e6}).ok);}
 s.elapsed=150;assert.equal(observedCountermeasure(s,id).kind,'defend-refuge');assert.equal(observedCountermeasure(s,'na_us'),null);
 const before=structuredClone(s.planetaryWar.tacticMemory[id]);s.elapsed=180;recordObservedTactic(s,{theaterId:id,kind:'attack',sourceId:'b'});assert.deepEqual(s.planetaryWar.tacticMemory[id],before);
 s.elapsed=1500;assert.equal(observedCountermeasure(s,id),null);valid(s);
});
test('repeated actual observations divert a real formation into delayed paid countermeasure',()=>{
 const s=fixture();seed(s);
 for(let i=0;i<3;i++){recordPlanetaryWarObservation(s,{theaterId:id,kind:'attack',sourceId:'observed-'+i,swarmMassKg:1e6});advance(s,60);}
 const f=s.planetaryWar.formations.find(f=>f.countermeasure);assert(f,'a paid formation must prepare, not conjure a bonus');assert(f.countermeasure.paidSupplyUnits>0);assert(f.countermeasure.paidFuelUnits>0);assert.equal(f.countermeasure.readyAt-f.countermeasure.startedAt,30);assert(s.planetaryWar.events.some(e=>e.kind==='human-countermeasure-preparing'));valid(s);
});
test('real feint reserves tissue and fuel, local investigation exposes it and survivors return without territory',()=>{
 const s=fixture(),b=seed(s),before=b.roles.defense,area=s.planetaryTheaters.theaters[id].controlledAreaKm2,o=order(s,'physical-feint');assert.equal(b.roles.defense,before-20000);advance(s,65);assert.equal(o.status,'won');assert.notEqual(o.feintExposedAt,null);assert(o.fuelSpentKg>0);assert.equal(o.securedAreaKm2,0);assert.equal(s.planetaryTheaters.theaters[id].controlledAreaKm2,area);assert.equal(planetaryCombatReservation(s,o.reservationId).settledTheaterId,id);valid(s);
});
test('guarded feeding pays an exclusive slower column and releases at its finite cap without creating stock',()=>{
 const s=fixture(),b=seed(s);controlPlanetaryTheaterArea(s,id,100,{sourceId:'authored-held-ground'});assert(planetaryMetabolismAction(s,'planetary-metabolism-harvest',{theaterId:id,commitment:'resupply',maxSourceKg:1e8,confirm:true},api).ok);
 const unguarded=structuredClone(s),before=s.planetaryTheaters.theaters[id].stockKg,o=order(s,'guarded-feeding');assert.equal(planetaryWarHarvestAccess(s,id).guardedPace,.75);assert.equal(b.roles.defense,15000000-20000);
 s.elapsed++;unguarded.elapsed++;planetaryMetabolismTick(s,{},1,api);planetaryMetabolismTick(unguarded,{},1,api);assert(s.planetaryTheaters.theaters[id].stockKg<before);assert(s.planetaryTheaters.theaters[id].harvestedKg<unguarded.planetaryTheaters.theaters[id].harvestedKg,'slower protection is an actual harvesting opportunity cost');advance(s,65);assert(['won','withdrawn'].includes(o.status));valid(s);
});
test('extracting raid damages actual industry, pays losses/fuel and returns without occupying its frontage',()=>{
 const s=fixture();seed(s);const a=s.planetaryWar.accounts[id],before=a.industryUnits,o=order(s,'extracting-raid',{assaultKg:1e7,defenseKg:1e6,fuelKg:5e6,areaKm2:.1});advance(s,120);assert.equal(o.status,'won',o.reason);assert(a.industryUnits<before);assert.equal(o.securedAreaKm2,0);assert.equal(s.planetaryTheaters.theaters[id].controlledAreaKm2,0);assert.equal(planetaryCombatReservation(s,o.reservationId).settledTheaterId,id);valid(s);
});
test('phased breach requires actual infiltration and cannot advance before its paid opening',()=>{
 const s=fixture(),b=seed(s);b.roles.assault-=1e6;b.roles.infiltration+=1e6;assert.equal(planetaryWarActionQuote(s,'planetary-assault',{sourceTheaterId:id,operationMode:'phased-breach',assaultKg:10000,infiltrationKg:0,defenseKg:10000,fuelKg:1e6,areaKm2:.1}).ok,false);
 const o=order(s,'phased-breach',{assaultKg:10000,infiltrationKg:10000,defenseKg:10000,fuelKg:1e6,areaKm2:.1});advance(s,10);assert.equal(o.progressKm2,0);assert(o.breachWorkKg>0&&o.lostKg>0&&o.fuelSpentKg>0);advance(s,50);assert.notEqual(o.breachOpenedAt,null);assert(o.progressKm2>0);valid(s);
});
test('corridor hold requires actual route, reserves real defense and releases unfinished work at cap',()=>{
 const s=fixture();seed(s);const link=planetaryMetabolismAction(s,'planetary-metabolism-link',{fromId:id,toId:'sa_amazon',capitalKg:10000},api);assert(link.ok);const o=order(s,'hold-corridor',{corridorId:link.linkId,serviceSeconds:30});const l=s.planetaryMetabolism.links.find(l=>l.id===link.linkId);assert(planetaryWarArteryAccess(s,l).guardPowerKg>=20000);advance(s,31);assert.equal(o.status,'withdrawn');assert.equal(o.resolutionApplied,false);valid(s);
});
test('rescue travels, unloads actual escrow fuel once and returns survivors without free fuel or occupation',()=>{
 const s=fixture();seed(s);const dest=seed(s,1e6,'sa_amazon','orbital');const before=dest.fuelKg,o=order(s,'rescue-body',{targetTheaterId:'sa_amazon',rescueFuelKg:10000,fuelKg:1e6,serviceSeconds:120});assert(o.route.travelSeconds>0);advance(s,Math.ceil(o.route.travelSeconds)+35);assert.equal(o.deliveredFuelKg,10000);assert.equal(dest.fuelKg,before+10000);advance(s,Math.ceil(o.route.travelSeconds)+10);assert.equal(o.status,'won');assert.equal(o.securedAreaKm2,0);const r=planetaryCombatReservation(s,o.reservationId);assert.equal(r.deliveredFuelKg,10000);assert.equal(r.settledTheaterId,id);valid(s);
});

test('route cut intercepts only a locally witnessed departure and delays that paid journey without deleting geography',()=>{
 const s=fixture();seed(s);recordPlanetaryWarObservation(s,{theaterId:id,kind:'attack',sourceId:'authored-local-contact',swarmMassKg:1e6});advance(s,1);const f=s.planetaryWar.formations.find(f=>f.theaterId===id);assert(f);assert(planetaryHumanOperation(s,f.id,'evacuate',{targetTheaterId:'sa_amazon',people:100},api).ok);
 const known=planetaryWarObservedTransitTargets(s,id);assert(known.some(t=>t.id===f.id));const before=f.arrivesAt,o=order(s,'cut-route',{transitFormationId:f.id,defenseKg:1e6,assaultKg:1e6,fuelKg:1e6,serviceSeconds:30});advance(s,10);assert(o.transitDelayedSeconds>0);assert(f.arrivesAt>before);assert.equal(o.securedAreaKm2,0);advance(s,25);assert.equal(o.status,'won');assert.equal(f.targetTheaterId,'sa_amazon');valid(s);
 const unseen=fixture();seed(unseen);recordPlanetaryWarObservation(unseen,{theaterId:id,kind:'attack',sourceId:'another-observed-contact',swarmMassKg:1e6});advance(unseen,1);const hidden=unseen.planetaryWar.formations.find(f=>f.theaterId===id);assert(planetaryHumanOperation(unseen,hidden.id,'evacuate',{targetTheaterId:'sa_amazon',people:100},api).ok);delete hidden.playerObservedDepartureAt;assert.equal(planetaryWarObservedTransitTargets(unseen,id).length,0);assert.equal(planetaryWarActionQuote(unseen,'planetary-assault',{sourceTheaterId:id,operationMode:'cut-route',transitFormationId:hidden.id}).ok,false);
});
test('evacuation-window feint stops only on an actual paid departure and awards no captured people',()=>{
 const s=fixture();seed(s,1e9);const before=s.planetaryTheaters.theaters[id].captured,o=order(s,'physical-feint',{assaultKg:1e8,defenseKg:5e7,fuelKg:5e7,serviceSeconds:120,feintGoal:'evacuation-window'});advance(s,100);assert(o.observedEvacuationPeople>0,'existing pressure response must actually pay to evacuate');assert.equal(o.status,'won');assert.equal(o.capturedPeople,0);assert.equal(s.planetaryTheaters.theaters[id].captured,before);assert(s.planetaryWar.events.some(e=>e.kind==='human-evacuate'&&e.people===o.observedEvacuationPeople));valid(s);
});
test('a feint without an actual evacuation does not manufacture that goal and forged saved delivery fails',()=>{
 const s=fixture();seed(s);const o=order(s,'physical-feint',{feintGoal:'evacuation-window',serviceSeconds:30});advance(s,31);assert.equal(o.observedEvacuationPeople,0);assert.equal(o.resolutionApplied,false);assert.equal(o.status,'withdrawn');valid(s);
 const corrupt=structuredClone(s.planetaryWar);corrupt.assaults[0].deliveredFuelKg=1;assert.throws(()=>restorePlanetaryWar(corrupt,s),/malformed/);
});
test('immutable earned cortex boundaries release guards from paid work and age, not a stale status label',async()=>{
 const {readFile}=await import('node:fs/promises'),{gunzipSync}=await import('node:zlib'),{createHash}=await import('node:crypto');
 for(const [name,ready]of [['earned-continental-cortex-v1',true],['earned-continental-cortex-complete-v1',true]]){
  const root=new URL('./fixtures/planetary-mind-v045/',import.meta.url),bytes=gunzipSync(Buffer.from(await readFile(new URL(name+'.json.gz.b64',root),'utf8'),'base64')),manifest=JSON.parse(await readFile(new URL(name+'-manifest.json',root),'utf8'));assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.stateSha256);assert.equal(manifest.kind,'earned-unassisted-continuation');const s=JSON.parse(bytes),source='oc_pacific',l=s.planetaryMetabolism.links.find(l=>[l.fromId,l.toId].includes(source));assert(l);
  const q=planetaryWarAction(s,'planetary-assault',{sourceTheaterId:source,targetTheaterId:source,operationMode:'hold-corridor',corridorId:l.id,holdStageId:'cortex',assaultKg:1000,defenseKg:2000,fuelKg:10000,serviceSeconds:30},api);assert(q.ok,q.reason);const o=s.planetaryWar.assaults.find(o=>o.id===q.operationId);s.elapsed+=.25;planetaryWarTick(s,.25,api);assert.equal(o.status,ready?'won':'fighting');assert.equal(o.resolutionApplied,ready);assert.equal(o.securedAreaKm2,0);valid(s);
 }
});
