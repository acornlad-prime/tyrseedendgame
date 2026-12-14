import test from 'node:test';
import assert from 'node:assert/strict';
import {fleetGoalReason,fleetGoalRemaining,fleetSourceReceipt} from '../src/fleet-goals.js';
import {fleetAction,fleetTick} from '../src/fleet.js';
import {restoreFleet} from '../src/fleet-save.js';
import {createGame} from '../src/engine.js';
import {createFleet,emptyVesselBody} from '../src/fleet-state.js';
const site=(s,id)=>s.sites.find(p=>p.id===id);
function fixture(){const s=createGame();s.elapsed=1;s.late.ark={...emptyVesselBody(),built:true,capital:2200,siteId:'hollow',location:'hollow',biomass:10};s.fleet=createFleet(s.late.ark);const v=s.fleet.vessels[0];for(const id of ['hollow','marsh']){Object.assign(site(s,id),{owned:true,discovered:true,biomass:10000,health:1});site(s,id).organs.heart=1;site(s,id).organCosts.heart=[100];}return s;}
test('finite goals count named-origin receipts, not destination or untraced cargo',()=>{assert.equal(fleetSourceReceipt({sourceLots:[{siteId:'a',amount:20},{siteId:'b',amount:80},{siteId:null,amount:50}]},'a'),20);assert.equal(fleetGoalRemaining({goal:'deliver',goalAmount:100,delivered:30}),70);assert.equal(fleetGoalRemaining({goal:'maintain',goalAmount:100},120),0);assert.ok(fleetGoalReason({goal:'deliver',goalAmount:NaN}));});
test('unique vessel finishes a finite goal through physical unloading and returns, with saved receipts',()=>{
 const s=fixture(),v=s.fleet.vessels[0];
 const r=fleetAction(s,'fleet-order',{vesselId:v.id,sourceId:'hollow',targetId:'marsh',amount:300,reserve:0,vesselReserve:500,goal:'deliver',goalAmount:600});assert.equal(r.ok,true,r.message);
 for(let i=0;i<1100&&s.fleet.orders[0].status!=='completed';i++){s.elapsed++;fleetTick(s,{},1);}
 const o=s.fleet.orders[0];assert.equal(o.delivered,600);assert.equal(o.status,'completed');assert.equal(v.body.location,'hollow');assert.equal(v.body.voyage,null);assert.equal(o.trips,2);const raw=structuredClone(s);assert.doesNotThrow(()=>restoreFleet(raw.fleet,raw));
 const before=o.delivered;for(let i=0;i<10;i++){s.elapsed++;fleetTick(s,{},1);}assert.equal(o.delivered,before);assert.equal(v.body.voyage,null);
});
test('destination stock targets wait, resume after depletion, and survive strict saves',()=>{const s=fixture(),v=s.fleet.vessels[0];assert.equal(fleetAction(s,'fleet-order',{vesselId:v.id,sourceId:'hollow',targetId:'marsh',amount:300,reserve:500,vesselReserve:500,goal:'maintain',goalAmount:10000}).ok,true);s.elapsed++;fleetTick(s,{},1);assert.equal(s.fleet.orders[0].status,'waiting');site(s,'marsh').biomass-=400;for(let i=0;i<500&&s.fleet.orders[0].status!=='waiting';i++){s.elapsed++;fleetTick(s,{},1);} // Trigger the waiting order once before the bounded journey loop.
 if(s.fleet.orders[0].delivered===0){s.elapsed++;fleetTick(s,{},1);for(let i=0;i<500&&s.fleet.orders[0].status!=='waiting';i++){s.elapsed++;fleetTick(s,{},1);}}
 assert.equal(s.fleet.orders[0].status,'waiting');assert.equal(site(s,'marsh').biomass,10000);assert.equal(s.fleet.orders[0].delivered,400);const raw=structuredClone(s);assert.doesNotThrow(()=>restoreFleet(raw.fleet,raw));});
