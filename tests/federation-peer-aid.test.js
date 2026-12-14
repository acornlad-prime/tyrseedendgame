import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,getView,restoreGame} from '../src/engine.js';
import {peerAidTick,proposePeerAid,peerAidFreight,peerAidLostSite,restorePeerAid} from '../src/federation-peer-aid.js';
import {anatomy,site,run,near} from './helpers/governance-fixture.js';
function fixture(){
 const s=createGame();s.campaign.act=4;s.flags={encounter:true,echo:true,pactOffered:true};s.campaign.city.status='aided';s.actors.directorate.defeated=true;s.discoveries=['rooting','language','defense','delegation'];
 for(const id of ['hollow','marsh','reservoir']){Object.assign(site(s,id),{owned:true,discovered:true,biomass:id==='reservoir'?100:1000,reserve:80});anatomy(s,id,{heart:1,collector:3,cortex:1});}
 for(const [i,id]of ['marsh','reservoir'].entries())s.campaign.daughters.push({id:`daughter-${i+1}`,name:i?'Beryl':'Aster',siteId:id,status:'independent',holdings:[id],mandate:'cultivate',loyalty:80,contributed:0,project:null,decisions:0,discoveries:['rooting','defense','ecology','coordination','propagation'],grievance:0,secession:0,earned:0,spent:0,lost:0,history:[]});
 act(s,'speed',{value:1});return s;
}
const physical=s=>getView(s);
test('independent neighboring daughters negotiate and pay aid without taking parent material or command',()=>{
 const s=fixture(),before=site(s,'hollow').biomass,donor=site(s,'marsh').biomass;proposePeerAid(s,physical(s));assert.equal(s.federation.peerAid.length,1);const r=s.federation.peerAid[0];near(site(s,'marsh').biomass,donor-80);near(site(s,'hollow').biomass,before);assert.equal(r.donorId,'daughter-1');assert.equal(r.recipientId,'daughter-2');
 const refused=act(s,'federation-cancel',{id:r.id});assert.equal(refused.ok,false);run(s,110);assert.equal(r.status,'completed');near(r.delivered,80);assert.equal(s.campaign.daughters[0].contributed,80);assert.ok(s.campaign.daughters.every(d=>d.status==='independent'));assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
test('peer shipments obey the same finite edge budget and cannot use parent territory as an unapproved shortcut',()=>{
 const s=fixture();proposePeerAid(s,physical(s));const r=s.federation.peerAid[0],empty=new Map([['marsh:reservoir',0]]);assert.deepEqual(peerAidFreight(s,empty,()=>10,physical(s).siteRates),[]);
 const budget=new Map([['marsh:reservoir',.4]]),moves=peerAidFreight(s,budget,()=>10,physical(s).siteRates,.25);near(moves[0].amount,.1);near(budget.get('marsh:reservoir'),0);peerAidTick(s,{federationFreight:moves});near(r.stock[1],.1);
 const separate=fixture();separate.campaign.daughters[1].holdings=['quarry'];separate.campaign.daughters[1].siteId='quarry';Object.assign(site(separate,'quarry'),{owned:true,discovered:true,biomass:100,reserve:80});anatomy(separate,'quarry',{heart:1,collector:2});site(separate,'reservoir').biomass=1000;proposePeerAid(separate,physical(separate));assert.equal(separate.federation.peerAid.length,0,'marsh and quarry need parent hollow as an intermediary, for which neither daughter has permission');
});
test('a donor protects its own reserve and withdrawal returns only unspent located matter',()=>{
 const s=fixture();site(s,'marsh').biomass=200;proposePeerAid(s,physical(s));assert.equal(s.federation.peerAid.length,0);site(s,'marsh').biomass=1000;proposePeerAid(s,physical(s));const r=s.federation.peerAid[0];run(s,10);assert.ok(r.stock[1]>0);s.campaign.daughters[0].grievance=70;run(s,.25);assert.equal(r.status,'returning');assert.ok(r.stock[1]>0);run(s,12);assert.equal(r.status,'cancelled');near(r.refunded,80);assert.equal(r.delivered,0);assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);
});
test('loss and malformed peer saves cannot refund or duplicate absent material',()=>{
 const s=fixture();proposePeerAid(s,physical(s));const r=s.federation.peerAid[0];peerAidLostSite(s,r.sourceId);peerAidTick(s,{});assert.equal(r.status,'lost');near(r.lost,80);near(r.refunded,0);const raw=structuredClone(s.federation.peerAid);raw[0].stock=[80,80];assert.throws(()=>restorePeerAid(raw,s,s.federation.serial));
});

test('withdrawal cannot move escrow through a third party that took either body',()=>{
 const s=fixture();proposePeerAid(s,physical(s));const r=s.federation.peerAid[0];run(s,10);assert.ok(r.stock[1]>0);s.campaign.daughters[0].grievance=70;peerAidTick(s,{});assert.equal(r.status,'returning');
 const stranded=r.stock[1];s.campaign.daughters[1].holdings=[];assert.deepEqual(peerAidFreight(s,new Map(),()=>10,physical(s).siteRates),[]);near(r.stock[1],stranded);
 s.campaign.daughters[1].holdings=['reservoir'];s.campaign.daughters[1].status='integrated';assert.ok(peerAidFreight(s,new Map(),()=>10,physical(s).siteRates).length,'a lawful integration preserves the agreed return from the same physical body');
});
test('an autonomous donor does not add an aid burden while its existing project needs its decisions',()=>{
 const s=fixture();proposePeerAid(s,physical(s),{daughterPlansMindBusy:()=>true});assert.equal(s.federation.peerAid.length,0);near(site(s,'marsh').biomass,1000);
});
