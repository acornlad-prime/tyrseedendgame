import {EARTH_LEGACY_CENSUS_PROFILE} from '../../src/earth-setting.js';
// Prepared native-boundary fixtures, not earned campaigns or pacing evidence.
// Initial geography, anatomy and reserves are declared explicitly. All new
// coexistence work, native occupations and civic charters use public commands.
import assert from 'node:assert/strict';
import {createGame,act,step,getView,restoreGame,ORGANS} from '../../src/engine.js';
import {createAccessAgreement,createWaterServiceAgreement} from '../../src/governance.js';
import {paidGroup} from './force-fixtures.js';
import {resolveSupplementalStory} from './story-driver.js';

export const coexistenceSite=(s,id)=>s.sites.find(t=>t.id===id);
export function coexistenceCommand(s,action,p={}){const result=act(s,action,p);assert(result.ok,`${action}: ${result.message||result.reason}`);return result;}
export function advanceCoexistence(s,seconds,{until=null}={}){
  const end=s.elapsed+seconds;
  for(let n=0;s.elapsed+1e-8<end&&n<Math.ceil(seconds/.25)+20;n++){
    if(until?.(s))return s;
    resolveSupplementalStory(s);
    if(s.event){const choice=s.event.choices.find(c=>['listen','consider','continue','wait'].includes(c.id))||s.event.choices[0];coexistenceCommand(s,'choice',{id:choice.id});}
    if(s.earthPressureStory?.pending)coexistenceCommand(s,'earth-pressure-story-defer');
    s.paused=false;step(s,.25);
    if(s.ending)break;
  }
  resolveSupplementalStory(s);
  if(s.event){const choice=s.event.choices.find(c=>['listen','consider','continue','wait'].includes(c.id))||s.event.choices[0];coexistenceCommand(s,'choice',{id:choice.id});}
  return s;
}
// The starting treaty is an explicit legacy fixture, not a newly earned grant.
function existingAccess(s,id){const civic=s.civicPowers;delete s.civicPowers;createAccessAgreement(s,id);s.civicPowers=civic;}
function install(t,counts){for(const[id,n]of Object.entries(counts)){t.organs[id]=n;t.organCosts[id]=Array.from({length:n},(_,i)=>Math.ceil(ORGANS.find(o=>o.id===id).cost*1.25**i));}}
export function preparedCoexistenceBase(){
  const s=createGame('hollow',{initializeMicrobial:false,earthCensusProfile:EARTH_LEGACY_CENSUS_PROFILE});
  s.campaign.act=4;s.event=null;s.lifeStory.pending=null;s.paused=false;s.flags.encounter=true;
  s.discoveries.push(...['rooting','language','symbiosis','defense','sovereignty','continental','mineral_metabolism','alien_digest'].filter(id=>!s.discoveries.includes(id)));
  for(const id of ['hollow','quarry','ridge']){const t=coexistenceSite(s,id);Object.assign(t,{owned:true,discovered:true,biomass:5000,reserve:80});install(t,{heart:id==='hollow'?0:1,collector:6,cortex:3,senses:1,conduit:1,feeder:1});}
  Object.assign(s.hungerSovereignty,{strategy:'conversion',government:'unified',strategyOrigin:'legacy',governmentOrigin:'legacy'});
  s.selectedSite='hollow';coexistenceCommand(s,'speed',{value:1});return s;
}
export function preparedCoexistenceCity(){
  const s=preparedCoexistenceBase();
  for(const id of ['granary','metropolis']){const t=coexistenceSite(s,id);Object.assign(t,{owned:true,discovered:true,health:1,biomass:5000,reserve:80,administration:'negotiated'});install(t,{heart:1,collector:8,cortex:3,senses:1,conduit:1,feeder:1});}
  s.campaign.factions.cities.biomass=3000;s.campaign.factions.cities.relation=50;existingAccess(s,'cities');
  Object.assign(s.hungerSovereignty,{strategy:'cultivation',government:'partnership'});s.selectedSite='granary';
  coexistenceCommand(s,'civic-powers-charter',{siteId:'granary',exitId:'metropolis'});
  const charter=s.civicPowers.charters.find(c=>c.siteId==='granary');
  coexistenceCommand(s,'civic-powers-institution',{id:charter.id,kind:'council'});
  coexistenceCommand(s,'civic-powers-institution',{id:charter.id,kind:'science'});
  advanceCoexistence(s,1);
  assert(charter.funded&&charter.upkeepPaid>0,'The actual charter must be maintained before the city offer.');
  return s;
}
export function preparedCoexistenceBody(){
 const s=preparedCoexistenceBase(),t=coexistenceSite(s,'marsh');
 Object.assign(t,{owned:true,discovered:true,biomass:5000,reserve:80});install(t,{heart:1,collector:4,cortex:2,senses:1,conduit:1,feeder:2});
 s.selectedSite=t.id;coexistenceCommand(s,'speed',{value:1});return s;
}
export function preparedCoexistenceOccupation(){
  const s=preparedCoexistenceBase(),t=coexistenceSite(s,'quarry');
  Object.assign(t,{owner:'cities',population:100,industry:8});
  paidGroup(s,'warden',t.id,{count:3,biomass:120});s.selectedSite=t.id;
  coexistenceCommand(s,'dominion-appropriate',{siteId:t.id,confirm:true});
  advanceCoexistence(s,150,{until:state=>state.forces.occupations.some(o=>o.siteId===t.id&&o.actorId==='player')});
  assert(s.forces.occupations.some(o=>o.siteId===t.id&&o.actorId==='player'),'Actual paid native appropriation must finish.');
  Object.assign(s.hungerSovereignty,{government:'dominion'});coexistenceCommand(s,'speed',{value:1});return s;
}
export function preparedCoexistenceLives(){
 const s=preparedCoexistenceBase(),t=coexistenceSite(s,'city');
 Object.assign(t,{owned:true,discovered:true,health:1,biomass:5000,reserve:80,administration:'negotiated'});install(t,{heart:1,collector:4,cortex:2,senses:1,conduit:1,feeder:1});
 s.campaign.factions.cities.relation=50;existingAccess(s,'cities');createWaterServiceAgreement(s,'hollow');s.selectedSite=t.id;
 coexistenceCommand(s,'life-hunger-service-build',{siteId:t.id,kind:'carbon'});
 advanceCoexistence(s,125,{until:state=>state.hungerServices.jobs.some(j=>j.siteId===t.id&&j.kind==='carbon'&&j.processed>0&&j.paidUpkeep>0)});
 return s;
}
export function snapshotCoexistence(s){
  coexistenceCommand(s,'speed',{value:1});s.paused=true;
  const raw=JSON.parse(JSON.stringify(s));assert.deepEqual(restoreGame(structuredClone(raw)),raw,'Prepared input must round trip through strict native restore.');
  const before=structuredClone(raw);getView(raw,{includePlanning:false});assert.deepEqual(raw,before,'Projected choices cannot mutate the input.');return raw;
}
