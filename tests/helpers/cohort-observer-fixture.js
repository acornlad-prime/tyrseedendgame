// Prepared mature transport fixture, not an earned campaign. The tested landing
// is native, paid, and transfers an existing voluntary passenger manifest.
import {createGame} from '../../src/engine.js';
import {restoreMicrobialOrigin} from '../../src/microbial-origin.js';
import {prepareScopedCivicAccess} from './prepared-scoped-access.js';
import {fleetAction} from '../../src/fleet.js';
export const place=(s,id)=>s.sites.find(t=>t.id===id);
export function cohortObserverFixture(count=3){
 const s=createGame();s.microbialOrigin=restoreMicrobialOrigin(undefined,s,true);s.elapsed=10;s.campaign.act=4;s.event=null;s.lifeStory.pending=null;s.flags.encounter=true;s.discoveries.push('language');
 for(const id of ['archipelago','metropolis']){const t=place(s,id);Object.assign(t,{owned:true,owner:'cities',discovered:true,health:1,ruined:false,administration:'negotiated'});t.organs.heart=1;t.organCosts.heart=[100];}
 prepareScopedCivicAccess(s,'cities',['archipelago','metropolis']);s.campaign.factions.cities.relation=70;
 const v=s.fleet.vessels[0];Object.assign(v.body,{built:true,capital:2200,siteId:'coast',location:'archipelago',biomass:1000,passengers:count});v.lots=[{sourceId:'coast',amount:1000,loadedAt:5}];
 s.settlements.serial=1;s.settlements.cohorts=[{id:'passenger-1',count,originId:'coast',civicId:'cities',consent:'voluntary',location:'ark',vesselId:v.id,siteId:null,embarkedAt:5,settledAt:null}];place(s,'coast').population-=count;return s;
}
export function landObserverCohort(s,targetId='archipelago'){return fleetAction(s,'fleet-land-passengers',{vesselId:'vessel-1',targetId},{note(){}});}
