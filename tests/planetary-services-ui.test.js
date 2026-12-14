import test from 'node:test';
import assert from 'node:assert/strict';
import {planetaryServiceAccount} from '../src/planetary-services-ui.js';
const region={id:'domain:asia',discovered:true,servedPopulation:100000000,civilianServedPopulation:20000000};
const account={serviceReliance:{remainingPeople:80000000,historicalCommissionedPeople:100000000,pendingPeople:1000},substitutions:[{id:'change-1',people:100000000,paid:2000000,progress:120,duration:120,status:'active'}]};
const order={id:'relief-1',targetRegionId:region.id,reserveDebitKg:6000000,constructionKg:2000000,foodStockKg:3000000,foodConsumedKg:1000000,suppliedPopulation:20000000,restoredPeople:20000000,restorationProgress:60,deliveredAt:200};
const view={livingPlanet:{humanServices:{orders:[order],substitutions:[{regionId:region.id,people:100000000,restoredPeople:20000000}]}}};
test('renders current reliance separately from historical contracts and restored food capacity',()=>{
 const html=planetaryServiceAccount(view,region,account);assert.match(html,/Essential reliance/);assert.match(html,/80,000,000/);assert.match(html,/Historically commissioned residents/);assert.match(html,/100,000,000/);assert.match(html,/Domestic food capacity restored for/);assert.match(html,/20,000,000/);assert.match(html,/data-service-reliance-region="domain:asia"/);
});
test('actual human food, construction and current coverage stay separate from alien coverage',()=>{
 const html=planetaryServiceAccount(view,region,account);assert.match(html,/Currently supplied by you/);assert.match(html,/People currently receiving human relief/);assert.match(html,/Food actually consumed/);assert.match(html,/1,000,000 kg/);assert.match(html,/Paid construction goods/);assert.match(html,/2,000,000 kg/);assert.match(html,/data-human-relief-order="relief-1"/);
});
test('commissioning is not commissioned dependence and shows paid duration and resets',()=>{
 const a={serviceReliance:{remainingPeople:0,historicalCommissionedPeople:0,pendingPeople:1000},substitutions:[{id:'pending',status:'commissioning',people:1000,paid:20,progress:30,duration:120}]};
 const html=planetaryServiceAccount({},region,a);assert.match(html,/Changeover being commissioned/);assert.match(html,/20 kg paid/);assert.match(html,/30 \/ 120 continuous seconds/);assert.match(html,/Interrupted replacement supply resets progress/);assert.match(html,/data-service-changeover-id="pending"/);
});
test('in-transit relief cannot appear as delivered coverage or completed restoration',()=>{
 const v={livingPlanet:{humanServices:{orders:[{...order,deliveredAt:null,suppliedPopulation:0,restoredPeople:0,restorationProgress:0,arrivesAt:270,loadingEndsAt:180}],substitutions:[]}}};
 const html=planetaryServiceAccount(v,region,account);assert.match(html,/Awaiting physical delivery/);assert.match(html,/Scheduled arrival: active second 270/);assert.match(html,/Goods in transit cannot feed residents/);assert.doesNotMatch(html,/<h4>Delivered human relief/);
});
test('restoration removes current dependence without erasing the historical contract',()=>{
 const html=planetaryServiceAccount(view,region,{...account,serviceReliance:{...account.serviceReliance,remainingPeople:0,pendingPeople:0}});assert.match(html,/Essential food restored/);assert.match(html,/Historically commissioned residents/);
});
test('unknown regions and unrelated relief receipts do not leak into selected account',()=>{
 assert.equal(planetaryServiceAccount(view,{...region,discovered:false},account),'');assert.equal(planetaryServiceAccount(view,{...region,information:{current:false}},account),'');
 const v={livingPlanet:{humanServices:{orders:[{...order,targetRegionId:'secret',id:'secret-shipment'}],substitutions:[]}}};assert.doesNotMatch(planetaryServiceAccount(v,region,account),/secret-shipment/);
});
test('rendering escapes values and never mutates projected accounts',()=>{
 const v=structuredClone(view);v.livingPlanet.humanServices.orders[0].id='<script>';const before=JSON.stringify(v);const html=planetaryServiceAccount(v,region,account);assert.doesNotMatch(html,/<script>/);assert.match(html,/&lt;script&gt;/);assert.equal(JSON.stringify(v),before);
});

test('recorded alternative relief is not mislabeled as all independent human provision',()=>{
 const html=planetaryServiceAccount(view,region,account);assert.match(html,/Recorded alternative civic relief coverage/);assert.doesNotMatch(html,/Independently supplied people/);
});
