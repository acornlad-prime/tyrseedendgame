import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {lateAction,tickLateVessel,destroyArk} from '../src/late.js';
import {createFleet,emptyVesselBody,withVessel} from '../src/fleet-state.js';
test('prospective departure, arrival and loss name acting vessel, not inspected vessel',()=>{
 const s=createGame();s.elapsed=1;s.late.ark={...emptyVesselBody(),built:true,capital:2200,siteId:'hollow',location:'hollow',biomass:2000};s.fleet=createFleet(s.late.ark);
 const second=structuredClone(s.fleet.vessels[0]);second.id='vessel-2';s.fleet.vessels.push(second);
 for(const id of ['hollow','marsh']){const p=s.sites.find(x=>x.id===id);Object.assign(p,{owned:true,discovered:true,biomass:10000,health:1});p.organs.heart=1;p.organCosts.heart=[100];}
 const api={note:(s,text,tone)=>s.log.push({id:++s.serial,time:s.elapsed,text,tone})};
 assert.equal(withVessel(s,second.id,()=>lateAction(s,'voyage',{id:'marsh'},api)).ok,true);assert.match(s.log.at(-1).text,/vessel-2 departs from/);
 for(let t=0;t<90;t++){s.elapsed++;withVessel(s,second.id,()=>tickLateVessel(s,{},1,api));}
 assert.match(s.log.at(-1).text,/vessel-2 reaches/);assert.equal(second.body.location,'marsh');assert.equal(s.fleet.selectedVesselId,'vessel-1');
 withVessel(s,second.id,()=>destroyArk(s,api));assert.match(s.log.at(-1).text,/vessel-2 exhausts/);assert.equal(s.fleet.vessels[0].body.built,true);
});
