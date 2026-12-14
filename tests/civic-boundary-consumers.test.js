import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {civicPowersBoundaryReason as boundary} from '../src/civic-powers-access.js';
import {fleetQuote,fleetAction,fleetTick} from '../src/fleet.js';
import {createFleet,emptyVesselBody,reconcileLots} from '../src/fleet-state.js';
function fixture(){
 const s=createGame(),t=s.sites.find(t=>t.id==='granary'),from=s.sites.find(t=>t.id==='metropolis');s.campaign.act=4;
 Object.assign(t,{owned:true,discovered:true,health:1,biomass:1000});Object.assign(from,{discovered:true,health:1});
 s.civicPowers.charters=[{id:'civic-test',siteId:t.id,status:'active',funded:true,authority:{owner:t.owner,civicId:t.owner,occupationAt:null},zones:[{kind:'threshold',mode:'public'},{kind:'core',mode:'restricted'},{kind:'passage',mode:'public'}]}];
 s.fleet=createFleet({...emptyVesselBody('carrier'),built:true,capital:1000,siteId:from.id,location:from.id,biomass:1500});const v=s.fleet.vessels[0];Object.assign(v,{role:'carrier',ownerId:'cities',controllerId:'cities'});reconcileLots(v);
 return {s,t,from,v,c:s.civicPowers.charters[0],api:{fleetPortConsent:()=>true}};
}
test('native incoming vessel and unloaded goods recheck body entry without changing reserves on denial',()=>{
 const {s,t,from,v,c,api}=fixture(),p={actorId:'cities',vesselId:v.id,targetId:t.id};
 assert.equal(fleetQuote(s,'fleet-voyage',p,api).reason,'');c.zones[0].mode='closed';const before=structuredClone(s);assert.match(fleetQuote(s,'fleet-voyage',p,api).reason,/closed/);assert.equal(fleetAction(s,'fleet-voyage',p,api).ok,false);assert.deepEqual(s,before);
 v.body.location=t.id;c.zones[0].mode='public';const unload={actorId:'cities',vesselId:v.id,amount:20,reserve:0};assert.equal(fleetQuote(s,'fleet-unload',unload,api).reason,'');c.zones[0].mode='closed';assert.match(fleetQuote(s,'fleet-unload',unload,api).reason,/closed/);
 c.zones[0].mode='public';assert.equal(fleetAction(s,'fleet-unload',unload,api).ok,true);assert.equal(v.body.biomass,1480);
 c.zones[0].mode='closed';assert.equal(fleetQuote(s,'fleet-voyage',{...p,targetId:from.id},api).reason,'','closing a destination cannot block leaving it');
});
test('boundary rules narrow native permission, preserve self upkeep, require real awake escorts and release successor authority',()=>{
 const {s,t,c}=fixture(),p={siteId:t.id,actorId:'cities',purpose:'trade'};c.zones[0].mode='escorted';assert.match(boundary(s,p),/escorted/);
 s.civicPowers.institutions=[{id:'escort',charterId:c.id,kind:'transport'}];t.organs.conduit=1;assert.equal(boundary(s,p),'');s.distributedBody.sleepers=[{siteId:t.id,organId:'conduit',amount:1}];assert.match(boundary(s,p),/awake/);
 c.zones[0].mode='closed';assert.equal(boundary(s,{...p,actorId:'player'}),'');assert.equal(boundary(s,{...p,purpose:'exit'}),'');assert.match(boundary(s,{...p,purpose:'maintenance'}),/vital tissue/);
 t.owned=false;assert.equal(boundary(s,p),'','ending organism control returns the space to its actual civic owner');t.owned=true;
 t.owner='combine';assert.equal(boundary(s,p),'','a prior charter cannot bind a new actual owner');
});

test('a vessel already in passage waits outside a newly closed threshold and resumes on lawful reopening',()=>{
 const {s,t,v,c,api}=fixture();assert.equal(fleetAction(s,'fleet-voyage',{actorId:'cities',vesselId:v.id,targetId:t.id},api).ok,true);c.zones[0].mode='closed';const stock=t.biomass;s.elapsed+=90;fleetTick(s,{},90,api);assert.equal(v.body.voyage.progress,90);assert.notEqual(v.body.location,t.id);assert.equal(t.biomass,stock);assert.match(s.fleet.history.at(-1).detail,/closed/);c.zones[0].mode='public';s.elapsed++;fleetTick(s,{},1,api);assert.equal(v.body.voyage,null);assert.equal(v.body.location,t.id);
});
