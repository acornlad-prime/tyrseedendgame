// Prepared interface scenarios only. Never fresh-playthrough or campaign evidence.
import assert from 'node:assert/strict';
import {createGame,act,getView,restoreGame,DISCOVERIES} from '../../src/engine.js';
import {PLANETARY_DEVELOPMENT_DISCOVERIES} from '../../src/planetary-development-content.js';
import {civicProjectAffordability} from '../../src/civic-finance.js';
import {prepareScopedCivicAccess} from '../../tests/helpers/prepared-scoped-access.js';
import {anatomy,run} from '../../tests/helpers/mobility-fixture.js';
import {nativeHungerSnapshot,hungerCommand} from './hunger-browser-fixtures.mjs';
export const repairSite=(s,id='cinderbelt')=>s.sites.find(t=>t.id===id);
export const repairSupport=s=>getView(s,{includePlanning:false}).settlements.residentSupport.find(r=>r.siteId==='cinderbelt');
export function expectedRepairAction(f){const s=restoreGame(structuredClone(f.state));hungerCommand(s,f.action,f.payload);return nativeHungerSnapshot(s);}
export function prepareResidentRepairFixtures(){
  const s=createGame('marsh',{initializeMicrobial:false});
  s.campaign.act=5;const paid=new Set(PLANETARY_DEVELOPMENT_DISCOVERIES.map(d=>d.id));s.discoveries=DISCOVERIES.filter(d=>!paid.has(d.id)).map(d=>d.id);
  s.flags={encounter:true,echo:true,pactOffered:true};s.event=null;s.lifeStory.pending=null;s.selectedSite='cinderbelt';
  Object.assign(repairSite(s),{owned:true,discovered:true,biomass:10000,population:24});anatomy(s,'cinderbelt',{heart:1,solar:2,cortex:6});
  Object.assign(s.late.ark,{built:true,capital:2200,siteId:'cinderbelt',location:'cinderbelt',biomass:1000,passengers:100000});
  s.settlements.serial=1;s.settlements.cohorts.push({id:'passenger-1',count:100000,originId:'metropolis',civicId:'directorate',consent:'voluntary',location:'ark',vesselId:'vessel-1',siteId:null,embarkedAt:0,settledAt:null});
  repairSite(s,'metropolis').population-=100000;s.campaign.city.population=repairSite(s,'metropolis').population;
  // Canonicalize explicitly prepared geography/fleet, never alter an earned save.
  const state=nativeHungerSnapshot(restoreGame(JSON.parse(JSON.stringify(s))));
  const landing={state,action:'settle-passengers',payload:{},preparedFixture:true,fullCampaign:false};
  const landed=expectedRepairAction(landing);assert.equal(landed.late.ark.biomass,850);assert.equal(repairSite(landed).population,100024);assert.equal(repairSupport(landed).habitatCapacity,0);
  const habitat={state:landed,action:'build',payload:{id:'canopy_organ',siteId:'cinderbelt'},preparedFixture:true,fullCampaign:false};
  const building=restoreGame(expectedRepairAction(habitat));assert.equal(repairSite(building).biomass,repairSite(landed).biomass-400);assert.equal(repairSupport(building).habitatCapacity,0);
  building.paused=false;run(building,145);assert.equal(repairSite(building).organs.canopy_organ,1);assert.equal(repairSupport(building).habitatCapacity,100000);
  const housed=nativeHungerSnapshot(building);assert.equal(repairSupport(housed).unsupportedPopulation,0);
  assert(repairSite(housed).health<repairSite(landed).health,'Unhoused residents impose actual tissue strain before the paid canopy completes');assert.equal(repairSite(housed).population,100024,'Strain does not invent population deaths');
  const shortage=structuredClone(housed);repairSite(shortage).biomass=0;
  const empty=nativeHungerSnapshot(shortage);assert.equal(repairSupport(empty).suppliedBiomass,0);assert.equal(repairSupport(empty).habitatCapacity,100000);
  const supply={state:empty,action:'ark-unload',payload:{},preparedFixture:true,fullCampaign:false};
  const supplied=expectedRepairAction(supply);assert.equal(repairSite(supplied).biomass,200);assert.equal(supplied.late.ark.biomass,empty.late.ark.biomass-200);assert.equal(repairSupport(supplied).unsupportedPopulation,0);
  return {repairLanding:landing,repairHabitat:habitat,repairHoused:{state:housed,preparedFixture:true,fullCampaign:false},repairSupply:supply};
}

export function prepareBulkRepairFixture(){
  const s=createGame('marsh',{initializeMicrobial:false});s.campaign.act=4;s.campaign.city.status='aided';
  for(const id of ['granary','metropolis']){Object.assign(repairSite(s,id),{owned:true,discovered:true,health:1,biomass:10000,administration:'negotiated'});anatomy(s,id,{heart:1,cortex:2,solar:2,feeder:1,conduit:2});}
  s.selectedSite='granary';prepareScopedCivicAccess(s,'cities',['granary','metropolis']);Object.assign(s.campaign.factions.cities,{relation:60,biomass:120});
  const state=nativeHungerSnapshot(s),offer=getView(state,{includePlanning:false}).regionalDevelopment.options.find(o=>o.id==='granary_canals');assert.equal(offer.support.disabledReason,'');
  const fixture={state,action:'regional-development-start',payload:{id:offer.id,siteId:offer.siteId,amount:offer.support.amount,reserve:offer.support.total},quote:offer,preparedFixture:true,fullCampaign:false};
  const budget=civicProjectAffordability(state,offer.partnerId,{cost:offer.partnerCost,upkeep:offer.upkeep||0});
  const treasuryBefore=state.campaign.factions[offer.partnerId].biomass;
  assert.equal(offer.support.amount,Math.max(0,offer.partnerCost+budget.requiredReserve-treasuryBefore));
  assert.equal(offer.support.total,offer.playerCost+offer.support.amount);
  const after=expectedRepairAction(fixture);
  assert.equal(repairSite(state,'granary').biomass-repairSite(after,'granary').biomass,offer.support.total);
  assert.equal(after.regionalDevelopment.projects.at(-1).civicGift,offer.support.amount);
  assert.equal(after.campaign.factions[offer.partnerId].biomass,treasuryBefore+offer.support.amount-offer.partnerCost);
  assert(after.campaign.factions[offer.partnerId].biomass+1e-8>=budget.requiredReserve,'Real civic essential reserves survive the capital payment.');
  const before=structuredClone(after);assert.equal(act(after,fixture.action,fixture.payload).ok,false);assert.deepEqual(after,before,'Repeat must not pay a second gift or capital share');
  return fixture;
}
