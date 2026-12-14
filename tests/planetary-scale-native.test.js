/** Prepared paid regional setup, then real complete-engine observations. Not fresh campaigns. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {step,restoreGame,quotePlanetaryScale} from '../src/engine.js';
import {planetaryScaleRegions,planetaryScaleBank} from '../src/planetary-scale.js';
import {prepareDependentPlanetaryNetwork,preparedPlanetaryCommand as command} from '../scripts/helpers/planetary-mature-fixtures.mjs';
import {humanRegionalObligationPopulation,humanRegionalDonorBudget,HUMAN_REGIONAL_SERVICES} from '../src/human-regional-services.js';
import {capturePlanetaryEvidence,assessPlanetaryEvidence} from '../scripts/helpers/planetary-goal-evidence.mjs';
const region=(s,id)=>planetaryScaleRegions(s).find(r=>r.id===id);
const native=(s,seconds)=>{const before=s.elapsed;step(s,seconds);assert.equal(s.elapsed-before,seconds,'No hidden decision or ending may skip measured world time.');assert.deepEqual(restoreGame(structuredClone(s)),s);};
let cut;
function outage(){
 if(!cut){const s=prepareDependentPlanetaryNetwork(),control=restoreGame(structuredClone(s));
  command(s,'planetary-scale-link-toggle',{linkId:s.planetaryScale.links[0].id,active:false});native(s,60);native(control,60);
  assert(region(s,'domain:asia').servedPopulation<1000000);assert(region(control,'domain:asia').servedPopulation>=99000000);
  assert(region(s,'site:granary').servedPopulation>=99000000);cut=structuredClone(s);
 }
 return restoreGame(structuredClone(cut));
}
test('paid mature network serves two hundred million through sustained whole-engine flows',()=>{
 const s=prepareDependentPlanetaryNetwork(),samples=[capturePlanetaryEvidence(s,planetaryScaleRegions(s))];
 for(let n=0;n<4;n++){native(s,30);samples.push(capturePlanetaryEvidence(s,planetaryScaleRegions(s)));}
 const result=assessPlanetaryEvidence(samples);
 assert.equal(result.scaleDemonstrated,true,JSON.stringify(result));assert.equal(result.evidenceKind,'prepared-or-unspecified-samples');
 assert(result.final.capitalKg>=2050000000);assert(result.final.servedPopulation>=199000000);
 assert.equal(s.planetaryScale.districts.some(d=>d.regionId==='domain:asia'&&d.role==='cultivation'),false,'Receiving region must genuinely depend on imports.');
 console.log('PLANETARY_NATIVE_EVIDENCE '+JSON.stringify({kind:'prepared-native-not-fresh',scenario:'paid-regional-service',...result.final,sustainedSeconds:result.sustainedSeconds,sourceStateSha256:samples.at(-1).sourceStateSha256}));
});
test('closing the paid artery causes a native supply crisis absent in an uncut control',()=>{
 const s=outage();assert.equal(s.planetaryScale.links[0].active,false);assert.equal(s.planetaryScale.links[0].throughput,0);
 const affected=s.planetaryCivilization.events.filter(e=>e.kind==='crisis'&&e.regionId==='domain:asia');
 assert(affected.length>0,'One hundred million lost services must be reflected in actual Earth news.');
 const response=s.planetaryCivilization.responses.find(r=>r.causeRegionId==='domain:asia'&&r.regionId!=='domain:asia'&&r.paid>0);
 assert(response,'A neighboring government must fund a real response to the outage.');
});
test('neighboring human economies deliver meaningful relief and restore real retired capacity',()=>{
 const s=outage(),before=humanRegionalObligationPopulation(s,'domain:asia');
 assert(before>=10000000,'The crisis must concern explicitly entrusted essential capacity, not supplementary aid.');
 const remote=s.livingPlanet.humanServices.orders.filter(o=>o.targetRegionId==='domain:asia'&&o.sourceDomainId!=='asia');
 assert(remote.some(o=>o.people>=1000000&&o.reserveDebitKg>0),'At least a million people need a genuinely funded neighboring consignment.');
 for(const o of remote){assert(o.arrivesAt>=o.loadingEndsAt+90);if(s.elapsed<o.arrivesAt){assert.equal(o.deliveredAt,null);assert.equal(o.foodConsumedKg,0);}}
 native(s,240);
 const received=s.livingPlanet.humanServices.orders.filter(o=>o.targetRegionId==='domain:asia'&&o.sourceDomainId!=='asia'&&o.deliveredAt!==null);
 assert(received.some(o=>o.people>=1000000&&o.personSeconds>=o.people*30),'A million-person-or-larger cohort must actually consume at least thirty seconds of food per person, not just receive a dispatch announcement.');
 assert(received.reduce((n,o)=>n+o.restoredPeople,0)>=1000000,'Paid works must restore meaningful actual native capacity.');
 assert(humanRegionalObligationPopulation(s,'domain:asia')<before);
 console.log('PLANETARY_NATIVE_EVIDENCE '+JSON.stringify({kind:'prepared-native-not-fresh',scenario:'neighbor-food-and-restoration',elapsed:s.elapsed,initialEssentialReliance:before,remainingEssentialReliance:humanRegionalObligationPopulation(s,'domain:asia'),neighbors:received.map(o=>({source:o.sourceDomainId,people:o.people,paidKg:o.reserveDebitKg,consumedKg:o.foodConsumedKg,personSeconds:o.personSeconds,restoredPeople:o.restoredPeople,startedAt:o.startedAt,arrivedAt:o.deliveredAt}))}));
 for(const o of received){
  const incoming=o.reserveDebitKg+o.productionFoodKg,accounted=o.foodStockKg+o.foodConsumedKg+o.constructionKg+o.freightKg+o.ongoingFreightKg+o.productionTransit.reduce((n,p)=>n+p.foodKg,0);
  assert(Math.abs(incoming-accounted)<=Math.max(.01,incoming*1e-8));
  assert(Math.abs(o.foodConsumedKg-o.personSeconds*HUMAN_REGIONAL_SERVICES.foodRate)<.01);
  assert(o.deliveredAt>=o.arrivesAt);assert(o.restoredPeople===0||o.restorationProgress>=60);
  const budget=humanRegionalDonorBudget(s,o.sourceDomainId);
  assert(s.hungerDomains.domains[o.sourceDomainId].civicReserve+1e-5>=budget.protectedKg+budget.committedKg,'Donors must preserve their actual protected domestic supplies.');
 }
});
test('starved receiver recovers only after an actually paid and delivered restart packet',()=>{
 const s=outage(),link=s.planetaryScale.links[0];
 command(s,'planetary-scale-link-toggle',{linkId:link.id,active:true});
 native(s,180);assert(region(s,'domain:asia').servedPopulation<1000000,'Opening an empty artery must not invent receiver fuel.');
 const payload={linkId:link.id,fromId:'site:granary',amount:1000000};
 const quote=quotePlanetaryScale(s,'planetary-scale-prime-link',payload);assert.equal(quote.ok,true,quote.reason);
 const bank=planetaryScaleBank(s,payload.fromId),before=bank.biomass,exported=bank.exportedKg;
 const imported=()=>s.planetaryScale.districts.filter(d=>d.regionId==='domain:asia').reduce((n,d)=>n+d.importedKg,0);
 const receiverBefore=imported();
 command(s,'planetary-scale-prime-link',payload);
 assert.equal(bank.biomass,before-quote.cost);assert.equal(bank.exportedKg,exported+quote.cost);
 assert.equal(imported(),receiverBefore,'Dispatch is not arrival.');
 assert.equal(s.planetaryScale.priming[0].amount,payload.amount);
 assert.deepEqual(restoreGame(structuredClone(s)),s,'The finite in-transit packet must survive an exact save.');
 const forged=structuredClone(s);forged.planetaryScale.priming[0].amount*=1000;
 assert.throws(()=>restoreGame(forged),'A save cannot inflate a purchased restart packet into unpaid material.');
 native(s,Math.ceil(quote.duration)+180);
 assert.equal(s.planetaryScale.priming.length,0);
 assert(imported()-receiverBefore>=payload.amount,'The receiver must record actual delivered restart mass.');
 assert(region(s,'domain:asia').servedPopulation>=90000000,'Recovery must actually resupply residents, not only turn the link icon on.');
 assert(link.throughput>0);
 console.log('PLANETARY_NATIVE_EVIDENCE '+JSON.stringify({kind:'prepared-native-not-fresh',scenario:'paid-restart',paidKg:quote.cost,packetKg:payload.amount,travelSeconds:quote.duration,recoveredSuppliedPopulation:region(s,'domain:asia').servedPopulation}));
});
