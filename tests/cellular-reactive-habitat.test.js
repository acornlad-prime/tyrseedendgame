import test from 'node:test';
import assert from 'node:assert/strict';
import { createCellularEcology, cellularRates, cellularView, restoreCellularEcology } from '../src/cellular-ecology.js';
import { cellularHabitatFeed, cellularHabitatWaste, cellularHabitatConditions, tickCellularHabitat, digestCellularNeighbor, incorporateCellularNeighbor, restoreCellularHabitat } from '../src/cellular-habitat.js';
const fresh = () => ({ stage: 'habitat', surveyed: true, seedLivingMassKg: 1e-14, investedLivingMassKg: .001, automaticGrowthKg: .001, gatheredKg: 0, economy: { allocation: 'reserve' }, jobs: [], cellular: createCellularEcology({reactive:true}) });
const close = (a,b) => assert.ok(Math.abs(a-b) <= Math.max(Math.abs(a), Math.abs(b), 1e-30) * 1e-8, `${a} != ${b}`);
function feed(m, amount, yieldFactor = cellularRates(m,100).yield) {
 m.gatheredKg += amount; m.cellular.consumed[m.cellular.patch] += amount; m.cellular.wasteKg += amount*(1-yieldFactor); cellularHabitatFeed(m,amount,yieldFactor);
}
function step(m, seconds, source = 100, modifiers) {
 let spent = 0, lost = 0;
 for(let i=0;i<seconds;i++) { const r=tickCellularHabitat(m,1,source-spent,m.automaticGrowthKg,modifiers);spent+=r.sourceKg;lost+=r.tissueDamageKg;m.automaticGrowthKg-=r.tissueDamageKg;m.investedLivingMassKg-=r.tissueDamageKg; }
 return {spent,lost};
}
function ledger(m) { assert.deepEqual(restoreCellularHabitat(m.cellular.habitat,m),m.cellular.habitat); }
test('feeding depletes oxygen causally while idle flow restores it without regenerating food', () => {
 const fed=fresh(),idle=fresh();feed(fed,.002);assert.ok(cellularRates(fed,100).oxygen<cellularRates(idle,100).oxygen);
 const before=cellularRates(fed,100).oxygen,used=fed.cellular.consumed.shelter;step(fed,90);assert.ok(cellularRates(fed,100).oxygen>before);assert.equal(fed.cellular.consumed.shelter,used);ledger(fed);
});
test('fermentation leaves persistent waste, lowers future intake, and flow exports accounted material', () => {
 const m=fresh();m.cellular.metabolism='ferment';const before=cellularRates(m,100).intakeMultiplier;feed(m,.01);
 assert.ok(m.cellular.habitat.patches.shelter.wasteKg>0);assert.ok(cellularRates(m,100).intakeMultiplier<before);
 const waste=m.cellular.habitat.patches.shelter.wasteKg;step(m,60,0);assert.ok(m.cellular.habitat.patches.shelter.wasteKg<waste);assert.ok(m.cellular.habitat.exportedWasteKg>0);ledger(m);
});
test('branching physically transports oxygen, waste and chemical traces with bounded capacity', () => {
 const m=fresh();m.cellular.geometry='branch';m.cellular.metabolism='ferment';feed(m,.01);const before=m.cellular.habitat.patches.brine.wasteKg;
 step(m,1,0);assert.ok(m.cellular.habitat.patches.brine.wasteKg>before);assert.ok(m.cellular.habitat.patches.brine.wasteKg<=.05*.0001);assert.ok(m.cellular.habitat.patches.brine.trace>0);
 assert.equal(cellularView(m,100,1).connections.length,2);ledger(m);
 const compact=fresh();compact.cellular.geometry='cluster';assert.equal(cellularView(compact,100,1).connections.length,0);
});
test('neighbors share finite substrate, digest transfers existing material exactly once, incorporation ends identity', () => {
 const m=fresh();const {spent}=step(m,100,.0001);assert.ok(spent>0&&spent<=.0001);assert.ok(m.cellular.habitat.patches.shelter.competitorKg>0);ledger(m);
 const h=m.cellular.habitat,p=h.patches.shelter,source=h.neighborSourceKg,prey=p.preyKg;
 const meal=digestCellularNeighbor(m,1,.72);m.gatheredKg+=meal.takenKg;m.cellular.consumed.shelter+=meal.takenKg;m.cellular.wasteKg+=meal.takenKg*.28;
 close(meal.takenKg,prey);assert.equal(h.neighborSourceKg,source);assert.equal(digestCellularNeighbor(m,1).takenKg,0);ledger(m);
 step(m,50);assert.ok(p.preyKg>0);m.cellular.encounters.shelter='incorporate';incorporateCellularNeighbor(m);assert.equal(p.identity,'incorporated');step(m,50);assert.equal(p.preyKg,0);ledger(m);
});
test('predators warn before actual bounded loss; shelter, compact tissue and protection are counterplay', () => {
 const surface=fresh();surface.cellular.patch='surface';feed(surface,.025);step(surface,60);
 assert.ok(surface.cellular.habitat.patches.surface.threat>0);const p=surface.cellular.habitat.patches.surface;p.trace=1;p.threat=.8;
 const safe=structuredClone(surface),protectedBody=structuredClone(surface);safe.cellular.geometry='cluster';
 const a=step(surface,10),b=step(safe,10),c=step(protectedBody,10,100,{exposureMultiplier:.1});assert.ok(a.lost>0);assert.equal(b.lost,0);assert.ok(c.lost<a.lost);close(surface.cellular.habitat.tissueConsumedKg,a.lost);ledger(surface);
 const shelter=fresh();shelter.cellular.habitat.patches.shelter.trace=1;shelter.cellular.habitat.patches.shelter.threat=1;assert.equal(step(shelter,100).lost,0);
});
test('habitat restoration rejects forged source, waste, prey or identity; state is deterministic', () => {
 const a=fresh(),b=fresh();feed(a,.001);feed(b,.001);step(a,100);step(b,100);assert.deepEqual(a,b);ledger(a);
 for(const edit of [h=>h.neighborSourceKg+=1,h=>h.patches.shelter.preyKg+=1,h=>h.exportedWasteKg+=1,h=>h.patches.shelter.identity='incorporated',h=>h.patches.shelter.oxygen=2]) {const bad=structuredClone(a.cellular.habitat);edit(bad);assert.throws(()=>restoreCellularHabitat(bad,a),/malformed/);}
});
test('fresh schema is opt-in and legacy v1 ecology round trips unchanged', () => {
 const c=createCellularEcology(),m={...fresh(),stage:'frozen',cellular:c,gatheredKg:0,automaticGrowthKg:0,investedLivingMassKg:0};assert.equal(c.version,1);assert.equal(c.habitat,undefined);assert.deepEqual(restoreCellularEcology(c,m,0,0),c);
 const modern=createCellularEcology({reactive:true});m.cellular=modern;assert.deepEqual(restoreCellularEcology(modern,m,0,0),modern);
});
test('upkeep waste persists and unseen populations are not disclosed', () => {
 const m=fresh();m.surveyed=false;cellularHabitatWaste(m,.0001);const v=cellularView(m,100,1);assert.equal(v.neighbors.find(p=>p.patch==='brine').known,false);assert.equal(v.neighbors.find(p=>p.patch==='brine').preyKg,undefined);ledger(m);
});
test('digest does not charge substrate twice and a depleted patch still round trips', () => {
 const m=fresh();step(m,100);const before=cellularHabitatConditions(m).accessibleKg;
 const meal=digestCellularNeighbor(m,1,1);m.gatheredKg+=meal.takenKg;m.cellular.consumed.shelter+=meal.takenKg;
 assert.equal(cellularHabitatConditions(m).accessibleKg,before);
 feed(m,before);assert.equal(cellularHabitatConditions(m).accessibleKg,0);
 assert.ok(m.cellular.consumed.shelter>m.cellular.habitat.patches.shelter.directSourceKg);
 assert.deepEqual(restoreCellularEcology(m.cellular,m,0,100),m.cellular);
 assert.deepEqual(JSON.parse(JSON.stringify(m.cellular)),m.cellular);
});
test('sustained exposed feeding creates warning then damage without authored threat', () => {
 const m=fresh();m.stage='tissue';m.automaticGrowthKg=.2;m.investedLivingMassKg=1.2;m.cellular.patch='surface';let warningAt=null,damageAt=null;
 for(let t=0;t<240;t++) {feed(m,.12);const result=step(m,1);if(cellularView(m,100,1).warnings.some(w=>w.startsWith('Predators'))&&warningAt===null)warningAt=t;if(result.lost>0&&damageAt===null)damageAt=t;}
 assert.ok(warningAt!==null&&damageAt>warningAt);assert.ok(m.cellular.habitat.tissueConsumedKg>0);assert.ok(m.automaticGrowthKg>0);ledger(m);
 const before=m.cellular.habitat.patches.surface.threat;m.economy.allocation='rest';for(let t=0;t<120;t++){feed(m,.03);step(m,1);}assert.ok(m.cellular.habitat.patches.surface.threat<before);ledger(m);
});
test('recorded trends reflect actual feeding and transport, with JSON stable signed zeros', () => {
 const m=fresh();feed(m,.001);step(m,1,0);const p=m.cellular.habitat.patches.shelter;
 assert.ok(p.trends.foodKgPerSecond<0);assert.ok(p.trends.oxygenPerSecond<0);step(m,1,0);assert.equal(p.trends.foodKgPerSecond,0);assert.deepEqual(JSON.parse(JSON.stringify(m.cellular.habitat)),m.cellular.habitat);
});
