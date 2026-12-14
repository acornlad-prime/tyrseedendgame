import test from 'node:test';
import assert from 'node:assert/strict';
import {createRegionalTransport,regionalTransportAction as act,regionalTransportTick as tick,regionalTransportTransitPopulation,restoreRegionalTransport} from '../src/regional-transport.js';
// Component stress fixtures. Native engine integration is tested separately.
function fixture(){
 const s={elapsed:0,regionalTransport:createRegionalTransport(),banks:{a:{biomass:1e9,exportedKg:0,importedKg:0},b:{biomass:0,exportedKg:0,importedKg:0}},people:{a:5e6,b:0},housing:1e6,rights:true,route:true,quota:5e6};
 const transfers=[];
 const api={planetaryScaleRegions:()=>Object.entries(s.people).map(([id,population])=>({id,population})),planetaryScaleBank:(_,id)=>s.banks[id],planetaryScalePopulation:(_,id)=>s.people[id],planetaryScaleMovePopulation:(_,id,n,receipt)=>{if(transfers.some(x=>x.id===receipt)||s.people[id]+n<0)return{ok:false,message:'invalid transfer'};s.people[id]+=n;transfers.push({id:receipt,regionId:id,delta:n});return{ok:true};},planetaryScaleHousingCapacity:()=>s.housing,planetaryScaleWorkCapacity:()=>1e9,planetaryScaleTakeWork:(_,id,n)=>n,planetaryScaleRoute:()=>s.route?['a','b']:null,planetaryScaleTakeTransport:(_,a,b,n)=>n,planetaryCivilizationAccess:()=>({allowed:s.rights,reason:'Access withdrawn'}),planetaryCivilizationMigrationConsent:()=>({allowed:s.rights,remainingPeople:s.quota,agreementId:'consent'}),planetaryCivilizationRecordMigration:(_,id,n)=>{s.quota-=n;}};
 function build(){assert(act(s,'regional-fleet-build',{regionId:'a',count:100},api).ok);tick(s,1,api);return s.regionalTransport.batches.at(-1).id;}
 function order(batchId,amount=1e6){return act(s,'regional-order',{batchId,fromId:'a',toId:'b',kind:'evacuate',amount,reserveKg:1000},api);}
 return {s,api,build,order,transfers};
}
test('multiple standing orders cannot overbook the same receiving housing',()=>{
 const f=fixture(),a=f.build(),b=f.build();assert(f.order(a).ok);assert(f.order(b).ok);tick(f.s,1,f.api);
 assert.equal(regionalTransportTransitPopulation(f.s),1e6);assert.equal(f.s.people.a,4e6);
 assert.equal(f.s.regionalTransport.orders[1].status,'blocked');
 tick(f.s,120,f.api);assert.equal(f.s.people.b,1e6);assert.equal(f.s.regionalTransport.orders[1].delivered,0);
});
test('arrival denial, save and cancellation conserve exact living residents and known deaths',()=>{
 const f=fixture();assert(f.order(f.build(),2e6).ok);tick(f.s,1,f.api);f.s.rights=false;
 act(f.s,'regional-order-cancel',{orderId:f.s.regionalTransport.orders[0].id},f.api);tick(f.s,2000,f.api);
 assert(f.s.regionalTransport.lostPopulation>0);
 assert.equal(f.s.people.a+f.s.people.b+regionalTransportTransitPopulation(f.s)+f.s.regionalTransport.lostPopulation,5e6);
 assert.deepEqual(restoreRegionalTransport(f.s.regionalTransport,f.s,f.api),f.s.regionalTransport);
 f.s.rights=true;tick(f.s,1,f.api);tick(f.s,120,f.api);
 assert.equal(f.s.people.a+f.s.people.b+regionalTransportTransitPopulation(f.s)+f.s.regionalTransport.lostPopulation,5e6);
 assert.equal(f.s.regionalTransport.orders[0].status,'cancelled');
});
test('restore refuses invented arrival totals and unbacked casualty totals',()=>{
 const f=fixture();assert(f.order(f.build()).ok);tick(f.s,1,f.api);
 for(const mutate of [t=>t.arrivals.b=1e6,t=>t.lostPopulation=100,t=>t.orders[0].lostPeople=100]) {
  const t=structuredClone(f.s.regionalTransport);mutate(t);assert.throws(()=>restoreRegionalTransport(t,f.s,f.api));
 }
});
