import test from 'node:test';import assert from 'node:assert/strict';
import {fixture,seed} from './fixtures/planetary-war-v047/authored.js';
import {restoreGame,act,step,getView} from '../src/engine.js';
/** Authored initial banks, mature regional anatomy and coastal command core;
 * neither artery completion, cargo status nor learned threats are authored.
 * This proves genuine admission/travel/interruption, NOT completed arrival. */
test('real paid full-engine shipment enters bounded arrival wait and stops on actual new observed operation',()=>{
 let s=fixture();seed(s,1e8);seed(s,1e8,'sa_amazon','orbital');for(const t of s.sites)t.core=t.id==='coast';s=restoreGame(JSON.parse(JSON.stringify(s)));assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
 const r=s.planetaryMetabolism.nodes.sa_southern,before=r.reserveKg,built=act(s,'planetary-metabolism-link',{fromId:'sa_southern',toId:'sa_amazon',capitalKg:1e6});assert(built.ok,built.reason);assert.equal(r.reserveKg,before-1e6);if(s.paused)assert(act(s,'pause').ok);
 for(let i=0;i<1600&&s.planetaryMetabolism.links[0].constructionBroods.length;i++){if(s.event){assert.equal(s.event.id,'echo');assert(act(s,'choice',{id:'listen'}).ok);}if(s.paused)assert(act(s,'pause').ok);step(s,.25);}
 const link=s.planetaryMetabolism.links[0];assert.equal(link.constructionBroods.length,0);assert(link.capitalKg>0);const bank=r.reserveKg,fuel=r.fuelKg,sent=act(s,'planetary-metabolism-ship',{linkId:link.id,fromId:'sa_southern',amountKg:10,kind:'reserve'});assert(sent.ok,sent.reason);assert.equal(r.reserveKg,bank-10);assert(r.fuelKg<fuel);const sh=s.planetaryMetabolism.shipments.find(x=>x.id===sent.shipmentId),ref='shipment:'+sh.id;assert(getView(s).advanceUntil.targets.some(t=>t.ref===ref));assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
 assert(act(s,'advance-until-start',{kind:'arrival',ref,maxSeconds:1000}).ok);const travel=sh.travelRemainingSeconds;let result;for(let i=0;i<2000&&s.advanceUntil.active;i++)result=act(s,'advance-until-step');assert(result&&!s.advanceUntil.active);assert.equal(result.completed,false);assert.equal(result.summary.status,'threat');assert.match(result.message,/observed.*operation/i);assert.equal(sh.status,'travelling');assert.equal(sh.loadedKg,10);assert(sh.travelRemainingSeconds<travel);assert.equal(sh.amountKg,10);assert.equal(sh.lostKg,0);assert.equal(s.paused,true);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
