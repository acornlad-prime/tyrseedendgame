import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,getView} from '../src/engine.js';
import {latePanel} from '../src/late-ui.js';
import {mobileBody,site,command,run,near} from './helpers/mobility-fixture.js';
import {paidGroup} from './helpers/force-fixtures.js';

// Isolated accounting fixtures, not evidence of earning a campaign or its ark.
function docked(stock=3000){
  const state=createGame();state.campaign.act=4;
  Object.assign(state.late.ark,{built:true,capital:2200,siteId:'hollow',location:'hollow',biomass:50});
  state.sites.find(s=>s.id==='hollow').biomass=stock;state.biomass=stock;
  return state;
}
const dock=state=>state.sites.find(s=>s.id===state.late.ark.location);

test('ordinary loading retains its 200 default and explicit bulk transfers conserve local matter',()=>{
  const state=docked(),source=dock(state),ark=state.late.ark,total=source.biomass+ark.biomass;
  assert.equal(act(state,'ark-load',{id:'biomass'}).ok,true);
  assert.equal(ark.biomass,250);assert.equal(source.biomass,2800);
  const view=getView(state).late.ark;
  assert.equal(view.loadAvailable,2800);assert.equal(view.localBiomass,2800);
  assert.equal(act(state,'ark-load',{id:'biomass',amount:view.loadAvailable}).ok,true);
  assert.equal(source.biomass,0);assert.equal(ark.biomass,3050);
  assert.equal(source.biomass+ark.biomass,total);
  assert.equal(act(state,'ark-load',{id:'biomass',amount:view.loadAvailable}).ok,false);
});

test('one explicit 2600 load replaces thirteen default loads with identical accounting',()=>{
  const repeated=docked(2600),bulk=structuredClone(repeated);
  for(let i=0;i<13;i++)assert.equal(act(repeated,'ark-load',{id:'biomass'}).ok,true);
  assert.equal(act(bulk,'ark-load',{id:'biomass',amount:getView(bulk).late.ark.loadAvailable}).ok,true);
  assert.deepEqual(bulk.late.ark,repeated.late.ark);assert.deepEqual(bulk.sites,repeated.sites);assert.deepEqual(bulk.stats,repeated.stats);assert.deepEqual(bulk.fleet.vessels[0].totals,repeated.fleet.vessels[0].totals);
  assert.equal(bulk.fleet.history.filter(h=>h.kind==='loaded').length,1);assert.equal(repeated.fleet.history.filter(h=>h.kind==='loaded').length,13);
});

test('a stale bulk amount never takes more than shown, current stock, or current free hold',()=>{
  for(const [stock,cargo,expected] of [[4000,50,3000],[90,50,90],[4000,5900,100]]){
    const state=docked(),amount=getView(state).late.ark.loadAvailable;
    dock(state).biomass=stock;state.late.ark.biomass=cargo;
    assert.equal(act(state,'ark-load',{id:'biomass',amount}).ok,true);
    assert.equal(dock(state).biomass,stock-expected);assert.equal(state.late.ark.biomass,cargo+expected);
  }
});

test('invalid explicit load quantities are rejected without changing the state',()=>{
  for(const amount of [0,-1,NaN,Infinity,-Infinity,'100',null]){
    const state=docked(),before=structuredClone(state);
    assert.equal(act(state,'ark-load',{id:'biomass',amount}).ok,false);
    assert.deepEqual(state,before);
  }
});

test('bulk loading uses existing travel and local authority restrictions',()=>{
  for(const change of [s=>s.late.ark.built=false,s=>s.late.ark.voyage={from:'hollow',to:'marsh',duration:90,progress:0,cost:180},s=>dock(s).owned=false,s=>dock(s).owner='sibling',s=>dock(s).owner='directorate']){
    const state=docked();change(state);const before=structuredClone(state);
    assert.equal(getView(state).late.ark.loadAvailable,0);
    assert.equal(act(state,'ark-load',{id:'biomass',amount:3000}).ok,false);
    assert.deepEqual(state.late.ark,before.late.ark);assert.deepEqual(state.sites,before.sites);assert.deepEqual(state.stats,before.stats);
  }
});

test('bulk loading respects packed anatomy, packing reservations, and embarked formations',()=>{
  const state=mobileBody();
  command(state,'mobility-pack',{organId:'reef',siteId:'orbital'});run(state,100);
  assert.equal(state.mobility.cargo.length,1);
  command(state,'mobility-pack',{organId:'reef',siteId:'orbital'});
  const group=paidGroup(state,'warden','orbital',{biomass:20});
  command(state,'group-embark',{groupId:group.id});
  const view=getView(state),available=view.late.ark.loadAvailable;
  assert.ok(view.mobility.hold.packed>0);assert.ok(view.mobility.hold.reserved>0);assert.ok(view.mobility.hold.groups>0);
  const opening=site(state).biomass;
  command(state,'ark-load',{id:'biomass',amount:available});
  near(site(state).biomass,opening-available);
  near(getView(state).mobility.hold.used,state.late.ark.capacity);
  const before=structuredClone(state);
  assert.equal(act(state,'ark-load',{id:'biomass',amount:available}).ok,false);
  assert.deepEqual(state,before);
});

test('Horizons shows the separate bulk choice, actual quantity, and depletion consequence',()=>{
  const state=docked(),before=structuredClone(state);
  const helpers={escape:v=>String(v??''),num:v=>String(v??0),icon:()=>'',actionButton:(label,action,id,reason,attrs='')=>`<button data-action="${action}" data-id="${id||''}" ${attrs}${reason?' disabled':''}>${label}</button>`};
  const html=latePanel(state,getView(state),helpers);
  assert.match(html,/Load biomass · up to 200 bm/);
  assert.match(html,/data-amount="3000"[^>]*>Fill available cargo · 3000 bm/);
  assert.match(html,/leaving 0 locally/);assert.match(html,/This can empty the port’s reserve/);
  assert.deepEqual(state,before);
});
