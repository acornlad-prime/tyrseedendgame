import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, act, getView, restoreGame} from '../src/engine.js';
import {campaignPanel} from '../src/campaign-ui.js';

// Prepared unit fixture, not an earned campaign reachability claim.
function fixture(amount=10000){
  const s=createGame('hollow',{initializeMicrobial:false}); s.campaign.act=3;
  s.sites.find(x=>x.id==='hollow').biomass=amount;
  act(s,'speed',{value:s.speed}); return s;
}
const home=s=>s.sites.find(x=>x.id==='hollow');
for(const amount of [undefined,60,600,6000,0.5]) test(`native diplomatic grant transfers exactly ${amount??60}`,()=>{
  const s=fixture(), f=s.campaign.factions.cities;
  const before={home:home(s).biomass, reserve:f.biomass, earned:f.earned, spent:s.stats.spent, relation:f.relation};
  assert.equal(act(s,'diplomatic-gift',{id:'cities',...(amount===undefined?{}:{amount})}).ok,true);
  const paid=amount??60;
  assert.equal(home(s).biomass,before.home-paid);
  assert.equal(f.biomass,before.reserve+paid);
  assert.equal(f.earned,before.earned+paid);
  assert.equal(s.stats.spent,before.spent+paid);
  assert.equal(f.relation,before.relation+15); assert.equal(f.giftCooldown,30);
  const snapshot=JSON.stringify(s);
  assert.equal(act(s,'diplomatic-gift',{id:'cities',amount:600}).ok,false);
  assert.equal(JSON.stringify(s),snapshot);
});
for(const amount of [0,-1,NaN,Infinity,-Infinity,'600',null,{},6001]) test(`invalid amount ${String(amount)} refuses atomically`,()=>{
  const s=fixture(), before=JSON.stringify(s);
  assert.equal(act(s,'diplomatic-gift',{id:'cities',amount}).ok,false);
  assert.equal(JSON.stringify(s),before);
});
test('bulk affordability uses only actual commanded primary reserves and retains access checks',()=>{
  for(const configure of [s=>home(s).biomass=5999.999999999,s=>s.campaign.act=2,s=>home(s).owned=false,s=>s.event={id:'pending'},s=>s.projects.push({kind:'delegate',siteId:'hollow'})]){
    const s=fixture(); configure(s); act(s,'speed',{value:s.speed}); const before=JSON.stringify(s);
    assert.equal(act(s,'diplomatic-gift',{id:'cities',amount:6000}).ok,false);
    assert.equal(JSON.stringify(s),before);
  }
  for(const id of ['unknown','__proto__','constructor']){
    const s=fixture(), before=JSON.stringify(s);
    assert.equal(act(s,'diplomatic-gift',{id,amount:6000}).ok,false);
    assert.equal(JSON.stringify(s),before);
  }
});
test('grant quotes and visible buttons expose exact costs and independent affordability',()=>{
  const s=fixture(650), view=getView(s), f=view.campaign.factions.find(x=>x.id==='cities');
  assert.deepEqual(f.giftQuotes.map(q=>q.amount),[60,600,6000]);
  assert.deepEqual(f.giftQuotes.map(q=>q.affordable),[true,true,false]);
  assert.equal(f.giftQuotes[1].reason,''); assert.match(f.giftQuotes[2].reason,/6000/);
  const helpers={escape:x=>String(x),num:(x,p=0)=>x.toFixed(p),icon:()=>'',actionButton:(label,action,id,reason,extra='')=>`<button data-action="${action}" data-id="${id}" ${extra} ${reason?'disabled':''}>${label}</button>`};
  const markup=campaignPanel(s,view,helpers);
  for(const amount of [60,600,6000]) assert.match(markup,new RegExp(`data-action="diplomatic-gift" data-id="cities" data-amount="${amount}"`));
  assert.match(markup,/Cost: 6000 biomass/); assert.match(markup,/Not affordable/); assert.match(markup,/do not increase recurring income/);
});
test('larger grant keeps relation cap and survives existing save schema',()=>{
  const s=fixture(); s.campaign.factions.cities.relation=98;
  assert.equal(act(s,'diplomatic-gift',{id:'cities',amount:6000}).ok,true);
  assert.equal(s.campaign.factions.cities.relation,100);
  const restored=restoreGame(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.campaign.factions.cities.earned,s.campaign.factions.cities.earned);
  assert.equal(restored.campaign.factions.cities.biomass,s.campaign.factions.cities.biomass);
  assert.equal(restored.campaign.factions.cities.giftCooldown,30);
});
