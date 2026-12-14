import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, getView, step, act, restoreGame } from '../src/engine.js';
import { createAccessAgreement } from '../src/governance.js';

const DT=.25;
const near=(actual,expected,label)=>assert.ok(Math.abs(actual-expected)<1e-8,`${label}: ${actual} versus ${expected}`);
const location=(s,id='hollow')=>s.sites.find(site=>site.id===id);

// Accounting fixtures isolate a single cycle; the journey tests cover earning the ark.
function docked(){
  const s=createGame();
  s.campaign.act=4;s.campaign.path='partnership';s.campaign.city.status='aided';
  s.actors.directorate.defeated=true;s.flags={encounter:true,echo:true,pactOffered:true};
  for(const faction of Object.values(s.campaign.factions))faction.cooldown=10000;
  Object.assign(s.late.ark,{built:true,capital:2200,siteId:'hollow',location:'hollow',biomass:50});
  return s;
}

test('docked ark allocation agrees exactly with execution after fuel and before paid healing',()=>{
  for(const [stock,expectedSupply,expectedHealing] of [[.2025,.01,0],[.23,.02,.1]]){
    const s=docked(),dock=location(s);
    Object.assign(dock,{biomass:stock,health:.5});
    dock.organs.furnace=1;dock.organCosts.furnace=[220];
    dock.organs.feeder=1;dock.organCosts.feeder=[18];
    const forecast=getView(s),rate=forecast.siteRates.hollow;
    near(rate.fuel,.8,'opening-stock furnace fuel');
    near(rate.arkSupply,expectedSupply,'dock allocation after fuel');
    near(rate.healing,expectedHealing,'repair receives only the remainder');
    near(rate.biomassRate,rate.gather-rate.fuel-rate.arkSupply-rate.healing,'local net forecast');
    const cargo=s.late.ark.biomass,spent=s.stats.spent;
    step(s,DT);
    near(dock.biomass,stock+rate.biomassRate*DT,'local closing stock');
    near(s.late.ark.biomass,cargo-(.02-rate.arkSupply)*DT,'cargo pays only unmet ark upkeep');
    near(s.stats.spent-spent,(rate.fuel+rate.healing+.02)*DT,'single paid upkeep ledger');
    near(dock.health,.5+rate.healing/20*DT,'paid repair executed');
    near(s.biomass-stock,forecast.biomassRate*DT,'global local-reserve forecast');
  }
});

test('future gathering and same-cycle incoming freight cannot fund or double-pay dock upkeep',()=>{
  const s=docked(),dock=location(s),donor=location(s,'marsh');
  dock.biomass=0;dock.organs.feeder=1;dock.organCosts.feeder=[18];
  Object.assign(donor,{owned:true,discovered:true,biomass:100,reserve:40});
  const beforeCargo=s.late.ark.biomass,forecast=getView(s),rate=forecast.siteRates.hollow;
  const incoming=forecast.transfers.filter(t=>t.to==='hollow').reduce((sum,t)=>sum+t.rate,0);
  assert.ok(rate.gather>0&&incoming>0,'both future production and incoming freight are present');
  near(rate.arkSupply,0,'no opening stock available to the dock');
  step(s,DT);
  near(dock.biomass,(rate.gather+incoming)*DT,'future matter remains unspent this cycle');
  near(s.late.ark.biomass,beforeCargo-.02*DT,'carried reserve pays current upkeep');
  near(s.stats.spent,.02*DT,'no second dock debit');
  const next=getView(s),opening=dock.biomass,nextIncoming=next.transfers.filter(t=>t.to==='hollow').reduce((sum,t)=>sum+t.rate,0),cargo=s.late.ark.biomass;
  near(next.siteRates.hollow.arkSupply,.02,'newly available matter may fund the following cycle');
  step(s,DT);
  near(dock.biomass,opening+(next.siteRates.hollow.biomassRate+nextIncoming)*DT,'next closing stock reconciles');
  near(s.late.ark.biomass,cargo,'cargo is not debited after full dock payment');
  near(s.stats.spent,.02*DT*2,'each cycle pays exactly one upkeep');
});

test('stellar return uses the same 240-second passage budget in view, action, and save',()=>{
  const s=docked();s.campaign.act=5;s.late.ark.launched=true;
  s.late.ark.location='lunar_refuge';s.late.ark.biomass=184;
  location(s,'orbital').owned=true;createAccessAgreement(s,'directorate');
  assert.ok(getView(s).late.destinations.find(site=>site.id==='orbital').disabledReason);
  assert.equal(act(s,'voyage',{id:'orbital'}).ok,false,'ninety-second fuel is insufficient for the return');
  s.late.ark.biomass=184.8;
  assert.equal(act(s,'voyage',{id:'orbital'}).ok,true);
  assert.equal(s.late.ark.voyage.duration,240);
  assert.deepEqual(restoreGame(structuredClone(s)).late.ark.voyage,s.late.ark.voyage);
  const invalid=structuredClone(s);invalid.late.ark.voyage.duration=90;
  assert.throws(()=>restoreGame(invalid));
});
