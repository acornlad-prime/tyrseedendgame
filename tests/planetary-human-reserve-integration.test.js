import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, restoreGame, step } from '../src/engine.js';
import { restoreHungerDomains } from '../src/hunger-domains.js';
import { humanRegionalDispatchRelief, humanRegionalSubstitutionCommit, restoreHumanRegionalServices } from '../src/human-regional-services.js';

test('native reserve owner reconciles real relief goods and rejects deletion or refund of a paid receipt',()=>{
 const s=createGame();s.campaign.act=4;
 // Prepared substitution isolates native reserve ownership from social charter authorization.
 assert.equal(humanRegionalSubstitutionCommit(s,'domain:asia',10000000,{receiptId:'prepared-reserve-boundary'}).ok,true);
 const initial=s.hungerDomains.domains.asia.civicReserve,q=humanRegionalDispatchRelief(s,'asia','domain:asia');assert.equal(q.ok,true,q.reason);
 assert.equal(s.hungerDomains.domains.asia.civicReserve,initial-q.reserveDebitKg);
 assert.deepEqual(restoreHumanRegionalServices(s.livingPlanet.humanServices,s),s.livingPlanet.humanServices);
 assert.deepEqual(restoreHungerDomains(s.hungerDomains,s),s.hungerDomains);
 const refunded=structuredClone(s.hungerDomains);refunded.domains.asia.civicReserve=initial;
 assert.throws(()=>restoreHungerDomains(refunded,s));
 const missing=structuredClone(s);missing.livingPlanet.humanServices.orders=[];
 assert.throws(()=>restoreHungerDomains(missing.hungerDomains,missing));
});
test('strict schema32 requires human service accounting; version31 migration adds empty history without new goods',()=>{
 const fresh=createGame();step(fresh,1);assert.deepEqual(restoreGame(fresh),fresh);
 const absent=structuredClone(fresh);delete absent.livingPlanet.humanServices;
 assert.throws(()=>restoreGame(absent));absent.version=31;
 const migrated=restoreGame(absent);assert.deepEqual(migrated.livingPlanet.humanServices.orders,[]);
 for(const [id,d]of Object.entries(fresh.hungerDomains.domains))assert.equal(migrated.hungerDomains.domains[id].civicReserve,d.civicReserve);
});
