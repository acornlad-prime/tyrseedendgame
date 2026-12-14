import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/engine.js';
import {createHungerDomains,quoteHungerDomainCivicAid,debitHungerDomainCivicAid,returnHungerDomainCivicAid,restoreHungerDomains,validateHungerDomainCivicAidLinks} from '../src/hunger-domains.js';
const api={humanCoalitionAllies:()=>true};
function setup(){const s=createGame();s.elapsed=200;s.campaign.act=4;s.hungerDomains=createHungerDomains(s);const t=s.sites.find(t=>t.id==='foundry');Object.assign(t,{owner:'combine',owned:false,population:5000000,industry:32,health:1,ruined:false});const p={domainId:'europe',gatewaySiteId:'foundry',actorId:'combine',targetActorId:'directorate',coalitionId:'human-coalition-1',shipmentId:'human-shipment-1',amount:200};return{s,t,p};}
function shipment(s,p,r){s.humanCoalitionLogistics={shipments:[{id:p.shipmentId,coalitionId:p.coalitionId,actorId:p.actorId,receivingActorId:p.targetActorId,sourceId:p.gatewaySiteId,targetId:'plateau',fundingKind:'hinterland',fundingId:r.receiptId,fundingDomainId:p.domainId,cost:p.amount,refund:0,startedAt:s.elapsed,endedAt:null}]};}
test('bounded hinterland aid debits existing civic goods, not people or faction treasury, and quotes are pure',()=>{
 const{s,p}=setup(),before=structuredClone(s),initial=s.hungerDomains.domains.europe.civicReserve;
 assert.ok(quoteHungerDomainCivicAid(s,p,api).ok);assert.deepEqual(s,before);
 const r=debitHungerDomainCivicAid(s,p,api);assert.ok(r.ok);assert.equal(s.hungerDomains.domains.europe.civicReserve,initial-200);
 assert.deepEqual(s.campaign.factions,before.campaign.factions);assert.deepEqual(s.sites,before.sites);
 assert.equal(s.hungerDomains.domains.europe.population,before.hungerDomains.domains.europe.population);
 assert.equal(debitHungerDomainCivicAid(s,p,api).ok,false);assert.equal(s.hungerDomains.civicAid.length,1);
 shipment(s,p,r);assert.ok(validateHungerDomainCivicAidLinks(s));assert.deepEqual(restoreHungerDomains(s.hungerDomains,s),s.hungerDomains);
});
test('aid requires exact coalition consent, an independent populated local gateway, capacity and real cadence',()=>{
 for(const change of [x=>x.t.owned=true,x=>x.t.population=0,x=>x.t.industry=0,x=>x.t.ruined=true,x=>x.t.administration='rule',x=>x.p.domainId='asia',x=>x.p.amount=721,x=>x.s.forces.occupations.push({siteId:'foundry'})]){const x=setup();change(x);const before=structuredClone(x.s);assert.equal(debitHungerDomainCivicAid(x.s,x.p,api).ok,false);assert.deepEqual(x.s,before);}
 const{s,p}=setup();assert.equal(debitHungerDomainCivicAid(s,p,{}).ok,false);assert.ok(debitHungerDomainCivicAid(s,p,api).ok);
 const next={...p,shipmentId:'human-shipment-2'};s.elapsed+=179;assert.equal(debitHungerDomainCivicAid(s,next,api).ok,false);s.elapsed++;assert.ok(debitHungerDomainCivicAid(s,next,api).ok);
});
test('only an actual unspent return can restore the source; transport loss never refunds people or cargo twice',()=>{
 const{s,p}=setup(),initial=s.hungerDomains.domains.europe.civicReserve,r=debitHungerDomainCivicAid(s,p,api);shipment(s,p,r);s.elapsed+=100;
 const back={receiptId:r.receiptId,shipmentId:p.shipmentId,amount:150};assert.ok(returnHungerDomainCivicAid(s,back).ok);assert.equal(s.hungerDomains.domains.europe.civicReserve,initial-50);assert.equal(returnHungerDomainCivicAid(s,back).ok,false);
 const j=s.humanCoalitionLogistics.shipments[0];j.refund=150;j.endedAt=s.elapsed;assert.ok(validateHungerDomainCivicAidLinks(s));assert.deepEqual(restoreHungerDomains(s.hungerDomains,s),s.hungerDomains);
});
test('strict source receipts reject forged reserve, duplicated shipments, oversized packages, chronology and missing convoy links',()=>{
 const{s,p}=setup(),r=debitHungerDomainCivicAid(s,p,api);shipment(s,p,r);
 for(const change of [x=>x.domains.europe.civicReserve++,x=>x.civicAid[0].amount=721,x=>x.civicAid.push({...x.civicAid[0],id:'domain-aid-2'}),x=>x.civicAid[0].returned=300,x=>x.civicAid[0].domainId='asia']){const raw=structuredClone(s.hungerDomains);change(raw);assert.throws(()=>restoreHungerDomains(raw,s));}
 for(const change of [x=>x.humanCoalitionLogistics.shipments=[],x=>x.humanCoalitionLogistics.shipments[0].cost++,x=>x.humanCoalitionLogistics.shipments[0].refund++,x=>x.humanCoalitionLogistics.shipments[0].actorId='cities']){const copy=structuredClone(s);change(copy);assert.throws(()=>validateHungerDomainCivicAidLinks(copy));}
 const old=createHungerDomains(s);delete old.civicAid;old.version=2;const restored=restoreHungerDomains(old,s);assert.equal(restored.version,3);assert.deepEqual(restored.civicAid,[]);assert.equal(restored.domains.europe.civicReserve,old.domains.europe.civicReserve);
});
