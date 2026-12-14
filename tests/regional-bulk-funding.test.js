import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, act, restoreGame} from '../src/engine.js';
import {regionalDevelopmentView, regionalDevelopmentTick} from '../src/regional-development.js';
import {regionalDevelopmentPanel} from '../src/regional-development-ui.js';
import {prepareScopedCivicAccess} from './helpers/prepared-scoped-access.js';
import {anatomy, site} from './helpers/mobility-fixture.js';

// Prepared access/body, not a claim of earned campaign reachability. Every
// transfer, project receipt, cancellation and reload uses the public gateway.
function fixture(){
  const s=createGame('marsh',{initializeMicrobial:false});
  s.campaign.act=4;s.campaign.city.status='aided';
  for(const id of ['granary','metropolis']){
    Object.assign(site(s,id),{owned:true,discovered:true,health:1,biomass:10000,administration:'negotiated'});
    anatomy(s,id,{heart:1,cortex:2,solar:2,feeder:1,conduit:2});
  }
  s.selectedSite='granary';prepareScopedCivicAccess(s,'cities',['granary','metropolis']);
  Object.assign(s.campaign.factions.cities,{relation:60,biomass:120});
  act(s,'speed',{value:s.speed});return s;
}
const offer=s=>regionalDevelopmentView(s).options.find(o=>o.id==='granary_canals');
const fund=(s,amount=offer(s).support.amount)=>act(s,'regional-development-start',{id:'granary_canals',siteId:'granary',amount,reserve:offer(s).support.total});
const roundTrip=s=>assert.deepEqual(restoreGame(JSON.parse(JSON.stringify(s))),s);

test('one bulk delivery funds the scaled canal with real local/civic balances and persistent receipt',()=>{
  const s=fixture(),o=offer(s),t=site(s,'granary'),bank=s.campaign.factions.cities;
  assert.equal(o.playerCost,3060);assert.equal(o.partnerCost,2040);assert.equal(o.support.amount,1920);assert.equal(o.support.total,4980);
  const before={local:t.biomass,home:site(s,'hollow').biomass,spent:s.stats.spent,earned:bank.earned,civicSpent:bank.spent};
  const r=fund(s);assert.equal(r.ok,true,r.message);
  assert.equal(t.biomass,before.local-4980);assert.equal(site(s,'hollow').biomass,before.home);
  assert.equal(s.stats.spent,before.spent+4980);assert.equal(bank.earned,before.earned+1920);assert.equal(bank.spent,before.civicSpent+2040);assert.equal(bank.biomass,0);
  assert.equal(bank.relation,75);assert.equal(bank.giftCooldown,30);
  const blockedGift=act(s,'diplomatic-gift',{id:'cities'});assert.equal(blockedGift.ok,false);assert.match(blockedGift.message,/30 seconds/);
  const p=s.regionalDevelopment.projects.at(-1);assert.equal(p.civicGift,1920);assert.deepEqual(p.paid,{player:3060,institution:2040,playerRefund:0,institutionRefund:0});assert.equal(p.progress,0);roundTrip(s);
  const frozen=structuredClone(s);assert.equal(fund(s,1920).ok,false);assert.deepEqual(s,frozen);
});

test('bulk funding retains access, local budget and diplomatic cooldown; failures never partially gift',()=>{
  const cases=[s=>{site(s,'granary').biomass=4979;},s=>{s.campaign.factions.cities.giftCooldown=1;},s=>{site(s,'granary').administration='rule';},s=>{s.governance.agreements=[];},s=>{site(s,'granary').neighbors=[];}];
  for(const change of cases){const s=fixture();change(s);act(s,'speed',{value:s.speed});const before=structuredClone(s),r=fund(s,1920);assert.equal(r.ok,false);assert.deepEqual(s,before);}
});

test('stale and forged amounts fail atomically, and a full civic bank needs no gift',()=>{
  for(const amount of [undefined,NaN,Infinity,-1,0,1919,1921,'1920']){
    const s=fixture(),before=structuredClone(s);const r=act(s,'regional-development-start',{id:'granary_canals',siteId:'granary',amount,reserve:offer(s).support.total});assert.equal(r.ok,false,String(amount));assert.deepEqual(s,before);
  }
  {const s=fixture(),before=structuredClone(s);assert.equal(act(s,'regional-development-start',{id:'granary_canals',siteId:'granary',amount:1920,reserve:4979}).ok,false);assert.deepEqual(s,before);}
  const s=fixture();s.campaign.factions.cities.biomass+=1;const before=structuredClone(s);assert.equal(fund(s,1920).ok,false);assert.deepEqual(s,before);
  s.campaign.factions.cities.biomass=2040;assert.equal(offer(s).support.amount,0);assert.equal(fund(s,0).ok,false);
  const r=act(s,'regional-development-start',{id:'granary_canals',siteId:'granary'});assert.equal(r.ok,true,r.message);assert.equal(Object.hasOwn(s.regionalDevelopment.projects[0],'civicGift'),false);roundTrip(s);
});

test('cancellation refunds only each owner’s unworked capital, keeping the gifted part civic-owned',()=>{
  const s=fixture();assert.equal(fund(s).ok,true);const p=s.regionalDevelopment.projects[0],t=site(s,'granary'),b=s.campaign.factions.cities;
  s.elapsed+=150;regionalDevelopmentTick(s,{regionalDevelopmentRates:{[p.id]:{rate:1}},siteRates:{}},150);
  const local=t.biomass,bank=b.biomass;assert.equal(act(s,'regional-development-cancel',{id:p.id}).ok,true);
  assert.equal(t.biomass,local+1530);assert.equal(b.biomass,bank+1020);assert.equal(p.civicGift,1920);roundTrip(s);
  const frozen=structuredClone(s);assert.equal(act(s,'regional-development-cancel',{id:p.id}).ok,false);assert.deepEqual(s,frozen);
});

test('quote/UI are pure, show exact combined payment and civic refund ownership; forged gift receipts reject',()=>{
  const s=fixture(),before=structuredClone(s),view={regionalDevelopment:regionalDevelopmentView(s)};
  const html=regionalDevelopmentPanel(s,view,{escape:String,num:String,actionButton:(label,action,id,reason,attrs='')=>`<button data-action="${action}" ${attrs} ${reason?'disabled':''}>${label}</button>`});
  assert.match(html,/missing 1920 kg/);assert.match(html,/4980 kg/);assert.match(html,/data-amount="1920"/);assert.match(html,/data-reserve="4980"/);assert.match(html,/civic refund stays theirs/);assert.deepEqual(s,before);
  assert.equal(fund(s).ok,true);for(const value of [0,-1,2041,Infinity,'1920']){const raw=structuredClone(s);raw.regionalDevelopment.projects[0].civicGift=value;assert.throws(()=>restoreGame(raw));}
});

test('fractional civic income is quoted exactly and a bulk delivery cannot multiply relations',()=>{
  for(const balance of [119.123456789,1e-13,2039.999999]){
    const s=fixture(),bank=s.campaign.factions.cities;bank.biomass=balance;bank.relation=99;
    const r=fund(s);assert.equal(r.ok,true,r.message);assert.equal(bank.relation,100);assert.equal(bank.biomass,0);roundTrip(s);
  }
});
